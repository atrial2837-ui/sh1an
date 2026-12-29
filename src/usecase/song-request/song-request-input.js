/**
 * @module usecase/song-request/song-request-input
 * @description 楽曲リクエストの入力値の整形と検証（投稿と変更で共通）。
 */

import { ValidationError } from '../../domain/error/validation-error.js';

const FIELDS = {
  title:         { label: '曲名', max: 120 },
  artist:        { label: 'アーティスト名', max: 120 },
  note:          { label: 'メモ', max: 240, nullable: true },
  requesterName: { label: '名前', max: 40, nullable: true },
};

/**
 * 渡された項目だけを整形して返す。
 *
 * @param {Record<string, unknown>} input
 * @returns {{ title?: string, artist?: string, note?: string|null, requesterName?: string|null }}
 */
export function cleanSongRequestInput(input) {
  const cleaned = {};
  for (const [name, { label, max, nullable }] of Object.entries(FIELDS)) {
    if (input[name] === undefined) continue;
    const value = String(input[name] ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
    if (name === 'title' && !value) throw new ValidationError('曲名を入力してください');
    if (value.length > max) throw new ValidationError(`${label}は${max}文字以内にしてください`);
    cleaned[name] = value || (nullable ? null : '');
  }
  return cleaned;
}
