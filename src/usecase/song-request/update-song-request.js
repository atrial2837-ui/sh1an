/**
 * @module usecase/song-request/update-song-request
 * @description 管理者による楽曲リクエストの変更。
 */

import { NotFoundError } from '../../domain/error/not-found-error.js';
import { ValidationError } from '../../domain/error/validation-error.js';
import { cleanSongRequestInput } from './song-request-input.js';

const STATUSES = new Set(['singable', 'practicing', 'unregistered']);

/**
 * @param {object} deps
 * @param {object} deps.songRequests
 * @param {number} id
 * @param {{ title?: string, artist?: string, status?: string }} input - 変える項目だけ
 */
export async function updateSongRequest(deps, id, input) {
  const patch = cleanSongRequestInput(input);
  if (input.status !== undefined) {
    if (!STATUSES.has(input.status)) throw new ValidationError('status が不正です');
    patch.status = input.status;
  }
  const item = await deps.songRequests.update(id, patch);
  if (!item) throw new NotFoundError('リクエストが見つかりません');
  return item;
}
