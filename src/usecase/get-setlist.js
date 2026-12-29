/**
 * @module usecase/get-setlist
 * @description 管理画面のセトリ編集・打刻用に、1枠ぶんのセトリを取得する。
 *
 * 曲名などは登録時のコピー (snapshot / raw_text) ではなく、紐付いた曲の
 * 現在の値を返す。コピーは改名・統合しても更新されないため、それを編集画面に
 * 出して保存すると、統合で消したはずの曲が復活してしまう。
 */

import { NotFoundError } from '../domain/error/not-found-error.js';
import { UNKNOWN_ARTIST_NAME } from '../domain/song/song-key.js';

/**
 * @typedef {object} SetlistItem
 * @property {number} id - stream_songs.id
 * @property {number|null} songId
 * @property {number} position
 * @property {string} title
 * @property {string} artist
 * @property {string} displayKey
 * @property {string} genre
 */

/**
 * @param {import('./add-stream.js').AddStreamDeps} deps
 * @param {{ streamId: number|string }} input
 * @returns {Promise<{ stream: object, songs: SetlistItem[] }>}
 */
export async function getSetlist(deps, { streamId }) {
  const stream = await deps.streams.findById(Number(streamId));
  if (!stream) throw new NotFoundError('指定した歌枠が見つかりません');

  const [rows, allSongs] = await Promise.all([
    deps.streamSongs.findByStreamId(stream.id),
    deps.songs.findAll(),
  ]);
  const songsById = new Map(allSongs.map((song) => [song.id, song]));
  return { stream, songs: rows.map((row) => toSetlistItem(row, songsById.get(row.song_id))) };
}

/** @returns {SetlistItem} */
export function toSetlistItem(row, song) {
  const artist = (song ? song.artist : row.artist_snapshot) ?? '';
  return {
    id: row.id,
    songId: song?.id ?? null,
    position: row.position,
    title: song?.title ?? row.title_snapshot,
    artist: artist === UNKNOWN_ARTIST_NAME ? '' : artist,
    displayKey: song?.display_key ?? '',
    genre: song?.genre ?? '',
  };
}
