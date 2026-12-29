/**
 * @module usecase/song-request/submit-song-request
 * @description 共有楽曲リクエスト投稿ユースケース。
 */

import { cleanSongRequestInput } from './song-request-input.js';

/**
 * @param {object} deps
 * @param {object} deps.songRequests
 * @param {{ issue: () => string, hash: (key: string) => Promise<string> }} deps.ownerKeys
 * @param {object} input
 * @param {string} input.title
 * @param {string} [input.artist]
 * @param {string|null} [input.note]
 * @param {string|null} [input.requesterName]
 * @returns {Promise<{ item: object, ownerKey: string }>} ownerKey は投稿者だけに1度返す取り消しキー
 */
export async function submitSongRequest(deps, { title = '', artist = '', note = null, requesterName = null }) {
  const cleaned = cleanSongRequestInput({ title, artist, note, requesterName });
  const ownerKey = deps.ownerKeys.issue();
  const item = await deps.songRequests.insert({ ...cleaned, ownerKeyHash: await deps.ownerKeys.hash(ownerKey) });
  return { item, ownerKey };
}
