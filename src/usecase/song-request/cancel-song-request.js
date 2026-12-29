/**
 * @module usecase/song-request/cancel-song-request
 * @description 投稿者本人による楽曲リクエストの取り消し。
 *
 * ほかの人が投票したあとや、歌唱ステータスが変わったあとは取り消せない。
 */

import { ConflictError } from '../../domain/error/conflict-error.js';
import { ForbiddenError } from '../../domain/error/forbidden-error.js';
import { NotFoundError } from '../../domain/error/not-found-error.js';
import { ValidationError } from '../../domain/error/validation-error.js';

/** 投稿した時点の票数（投稿者の1票） */
const OWN_VOTES = 1;

/**
 * @param {object} deps
 * @param {object} deps.songRequests
 * @param {{ hash: (key: string) => Promise<string> }} deps.ownerKeys
 * @param {{ id: number, ownerKey: string }} input
 */
export async function cancelSongRequest(deps, { id, ownerKey }) {
  if (typeof ownerKey !== 'string' || !ownerKey) {
    throw new ValidationError('取り消しキーがありません');
  }
  const item = await deps.songRequests.findById(id);
  if (!item) throw new NotFoundError('リクエストが見つかりません');

  const ownerKeyHash = await deps.ownerKeys.hash(ownerKey);
  if (!await deps.songRequests.isOwnedBy(id, ownerKeyHash)) {
    throw new ForbiddenError('このリクエストは取り消せません');
  }
  if (item.voteCount > OWN_VOTES) {
    throw new ConflictError('ほかの人が投票しているため取り消せません');
  }
  if (item.status !== 'unregistered') {
    throw new ConflictError('すでに対応が始まっているため取り消せません');
  }
  // 確認から削除までの間に票が入った場合に備え、同じ条件を付けて削除する
  if (!await deps.songRequests.deleteOwned(id, { ownerKeyHash, maxVotes: OWN_VOTES })) {
    throw new ConflictError('状態が変わったため取り消せませんでした');
  }
}
