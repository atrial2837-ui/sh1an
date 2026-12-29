/**
 * @module usecase/update-stream-metadata
 * @description 歌枠の配信情報 (配信日・枠番号・タイトル・URL) を更新する。
 */

import { ValidationError } from '../domain/error/validation-error.js';
import { NotFoundError } from '../domain/error/not-found-error.js';
import { normalize } from '../domain/shared/text.js';
import { buildUrlKey } from './add-stream.js';

/**
 * 省略した項目は変更しない。
 *
 * @param {import('./add-stream.js').AddStreamDeps & { timestamps?: object }} deps
 * @param {{ streamId: number|string, streamedOn?: string, sourceIndex?: number|string,
 *           title?: string, url?: string }} input
 */
export async function updateStreamMetadata(deps, input) {
  const stream = await deps.streams.findById(Number(input.streamId));
  if (!stream) throw new NotFoundError('指定した歌枠が見つかりません');
  const channel = (await deps.channels.findAll()).find((c) => c.id === stream.channel_id);
  if (!channel) throw new NotFoundError('歌枠のチャンネルが見つかりません');

  const streamedOn = input.streamedOn === undefined ? stream.streamed_on : String(input.streamedOn).trim();
  const date = new Date(`${streamedOn}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== streamedOn) {
    throw new ValidationError('配信日は実在する日付を YYYY-MM-DD 形式で入力してください');
  }
  const title = input.title === undefined ? (stream.title ?? '') : normalize(input.title);
  const url = input.url === undefined ? (stream.url ?? '') : normalize(input.url);
  if (url && !/^https?:\/\//i.test(url)) {
    throw new ValidationError('URL は http:// か https:// から入力してください');
  }

  const oldIndex = stream.source_index ?? null;
  let sourceIndex = oldIndex;
  if (input.sourceIndex !== undefined && !(input.sourceIndex === '' && oldIndex === null)) {
    sourceIndex = Number(input.sourceIndex);
    if (!Number.isInteger(sourceIndex) || sourceIndex < 1) {
      throw new ValidationError('枠番号は 1 以上の整数で入力してください');
    }
  }
  if (sourceIndex !== oldIndex) {
    const conflict = await deps.streams.findByChannelSourceIndex(channel.id, sourceIndex);
    if (conflict) {
      throw new ValidationError(`枠番号 ${sourceIndex} は既に使われています（${conflict.streamed_on} ${conflict.title || 'タイトルなし'}）`);
    }
  }

  // url_key は重複登録の判定に使う。元になる値が変わったときだけ作り直す
  const urlChanged = url !== (stream.url ?? '');
  const fallbackChanged = !url && (streamedOn !== stream.streamed_on || title !== (stream.title ?? ''));
  const urlKey = urlChanged || fallbackChanged
    ? buildUrlKey(url, channel.code, streamedOn, title)
    : stream.url_key;
  const same = await deps.streams.findByChannelDateUrlKey(channel.id, streamedOn, urlKey);
  if (same && same.id !== stream.id) {
    throw new ValidationError(`同じ配信日・URLの歌枠が既にあります（第${same.source_index ?? '-'}枠）`);
  }

  const updated = await deps.streams.updateMetadata(stream.id, {
    streamedOn, sourceIndex, title: title || null, url: url || null, urlKey,
  });

  // タイムスタンプは枠番号に紐付くので一緒に移す。
  // 同じ番号の枠がほかに残っていると、どちらの物か区別できないため動かさない
  if (deps.timestamps && oldIndex !== null && sourceIndex !== oldIndex
      && !(await deps.streams.findByChannelSourceIndex(channel.id, oldIndex))) {
    await deps.timestamps.moveStream(channel.code, oldIndex, sourceIndex);
  }
  return { stream: updated };
}
