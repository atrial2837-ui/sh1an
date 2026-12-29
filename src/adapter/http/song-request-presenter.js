/**
 * @module adapter/http/song-request-presenter
 * @description 楽曲リクエストの JSON 表現（公開 API と管理 API で共通）。
 */

/** @param {import('../../domain/song-request/song-request.js').SongRequest} item */
export function songRequestToJson(item) {
  return {
    id:            item.id,
    title:         item.title,
    artist:        item.artist,
    note:          item.note,
    requesterName: item.requesterName,
    status:        item.status,
    voteCount:     item.voteCount,
    createdAt:     item.createdAt,
  };
}
