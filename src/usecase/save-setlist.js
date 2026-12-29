/**
 * @module usecase/save-setlist
 * @description 1枠ぶんのセトリを、渡された並びに置き換える。
 *
 * - 曲名・歌手が変わっていない行は、紐付く曲をそのまま引き継ぐ。
 *   曲名から引き直すと、表記の正規化しだいで別の曲に付け替わりうるため。
 * - 歌唱回数は増減した曲だけ更新する。
 * - タイムスタンプは曲順 (song_index) に紐付くので、並び替えに追従させる。
 */

import { NotFoundError } from '../domain/error/not-found-error.js';
import { ValidationError } from '../domain/error/validation-error.js';
import { normalize } from '../domain/shared/text.js';
import { parseDisplayKeys, formatDisplayKeys } from '../domain/song/display-key.js';
import { parseGenre } from '../domain/song/genre.js';
import { toSetlistItem } from './get-setlist.js';
import { upsertSong } from './upsert-song.js';

const MAX_ITEMS = 300;

/**
 * @typedef {object} SaveSetlistItem
 * @property {number|null} [rowId] - 既存行なら stream_songs.id。新しい行は省略
 * @property {string} title
 * @property {string} [artist]
 * @property {string} [displayKey] - 省略すると変更しない。空文字は未設定に戻す
 * @property {string} [genre] - 同上
 */

/**
 * @param {import('./add-stream.js').AddStreamDeps & { timestamps?: object }} deps
 * @param {{ streamId: number|string, items: SaveSetlistItem[] }} input
 * @returns {Promise<{ streamId: number, count: number, added: number, removed: number }>}
 */
export async function saveSetlist(deps, { streamId, items }) {
  if (!Array.isArray(items) || !items.length) throw new ValidationError('曲リストが空です');
  if (items.length > MAX_ITEMS) throw new ValidationError(`セトリは ${MAX_ITEMS} 曲以内にしてください`);

  const stream = await deps.streams.findById(Number(streamId));
  if (!stream) throw new NotFoundError('指定した歌枠が見つかりません');
  const channel = (await deps.channels.findAll()).find((c) => c.id === stream.channel_id);
  if (!channel) throw new NotFoundError('歌枠のチャンネルが見つかりません');

  const oldRows = await deps.streamSongs.findByStreamId(stream.id);
  const songsById = new Map((await deps.songs.findAll()).map((song) => [song.id, song]));
  const oldById = new Map(oldRows.map((row, index) => [
    row.id, { row, index, item: toSetlistItem(row, songsById.get(row.song_id)) },
  ]));

  // 途中で失敗して半端に書き込まないよう、入力の検査を全行ぶん先に済ませる
  const usedRows = new Set();
  const plans = items.map((item, i) => planRow(item, i, oldById, usedRows));

  const now = deps.clock.now().toISOString();
  const rows = [];
  for (const [i, plan] of plans.entries()) {
    rows.push({ ...(await resolveRow(deps, plan, now)), streamId: stream.id, position: i + 1 });
  }

  await deps.streamSongs.replaceForStream(stream.id, rows);
  const { added, removed } = await applyStats(deps, oldRows, rows, channel.id, now);

  if (deps.timestamps && stream.source_index != null && !(await sharesIndex(deps, stream))) {
    /** @type {Map<number, number|null>} 旧 song_index → 新 song_index (null は削除) */
    const moves = new Map(oldRows.map((_, index) => [index, null]));
    plans.forEach((plan, i) => { if (plan.old) moves.set(plan.old.index, i); });
    await deps.timestamps.remapSongIndexes(channel.code, stream.source_index, moves);
  }

  return { streamId: stream.id, count: rows.length, added, removed };
}

/** 同じ枠番号の歌枠がほかにあるか。あるとタイムスタンプがどちらの物か区別できない。 */
async function sharesIndex(deps, stream) {
  return (await deps.streams.findAll()).some((s) => s.id !== stream.id
    && s.channel_id === stream.channel_id && s.source_index === stream.source_index);
}

/** 1行ぶんの入力を検査し、既存行と突き合わせる。 */
function planRow(item, i, oldById, usedRows) {
  const label = `${i + 1}曲目`;
  const title = normalize(item?.title);
  const artist = normalize(item?.artist);
  if (!title) throw new ValidationError(`${label}: 曲名を入力してください`);

  let old = null;
  if (item.rowId != null) {
    old = oldById.get(Number(item.rowId));
    if (!old || usedRows.has(old.row.id)) {
      throw new ValidationError('セトリが別の操作で変更されています。歌枠を読み込み直してください');
    }
    usedRows.add(old.row.id);
  }

  // キー・ジャンルは曲の共通設定なので、この行で編集されたときだけ書き換える
  const metadata = {};
  if (item.displayKey !== undefined && normalize(item.displayKey) !== normalize(old?.item.displayKey)) {
    const keys = parseDisplayKeys(normalize(item.displayKey));
    metadata.displayKey = formatDisplayKeys(keys);
    if (keys.length !== normalize(item.displayKey).split(',').filter((k) => k.trim()).length) {
      throw new ValidationError(`${label}: キー「${item.displayKey}」は使えません（原キー、+2、-3 など）`);
    }
  }
  if (item.genre !== undefined && normalize(item.genre) !== normalize(old?.item.genre)) {
    metadata.genre = parseGenre(item.genre);
    if (item.genre && !metadata.genre) {
      throw new ValidationError(`${label}: ジャンル「${item.genre}」は一覧にありません`);
    }
  }

  const sameSong = !!old && normalize(old.item.title) === title && normalize(old.item.artist) === artist;
  return { title, artist, old, sameSong, metadata };
}

/** 保存する行を組み立てる。必要なら曲を登録・更新する。 */
async function resolveRow(deps, { title, artist, old, sameSong, metadata }, now) {
  const edited = Object.keys(metadata).length > 0;
  // 曲と紐付いていない行は、キー・ジャンルの保存先が要るので曲として登録する
  if (sameSong && (old.item.songId != null || !edited)) {
    const { row, item } = old;
    if (edited) await deps.songs.updateMetadata(item.songId, metadata);
    return {
      songId: item.songId,
      rawText: row.raw_text,
      titleSnapshot: row.title_snapshot,
      artistSnapshot: row.artist_snapshot,
      songKeySnapshot: row.song_key_snapshot,
      createdAt: row.created_at,
    };
  }

  const song = await upsertSong(deps, {
    title,
    artist,
    // 空欄は「未指定」。既に登録済みの曲の設定を消さない
    displayKey: metadata.displayKey || undefined,
    genre: metadata.genre || undefined,
  });
  return {
    songId: song.id,
    rawText: artist ? `${title} / ${artist}` : title,
    titleSnapshot: title,
    artistSnapshot: artist || null,
    songKeySnapshot: song.songKey,
    createdAt: now,
  };
}

/** 旧セトリとの差分だけ歌唱回数を増減する。 */
async function applyStats(deps, oldRows, newRows, channelId, now) {
  const delta = new Map();
  const bump = (songId, n) => { if (songId != null) delta.set(songId, (delta.get(songId) ?? 0) + n); };
  oldRows.forEach((row) => bump(row.song_id, -1));
  newRows.forEach((row) => bump(row.songId, 1));

  const removed = [];
  const added = [];
  for (const [songId, n] of delta) {
    for (let k = 0; k < Math.abs(n); k++) (n < 0 ? removed : added).push(songId);
  }
  await deps.stats.decrementBySongIds(removed, channelId, now);
  for (const songId of added) await deps.stats.upsertIncrement(songId, channelId, now);
  return { added: added.length, removed: removed.length };
}
