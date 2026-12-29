/**
 * @module adapter/http/song-request-router
 * @description 共有楽曲リクエスト公開 API のルート定義。
 *
 * エンドポイント:
 *   GET  /api/song-requests            → 共有リクエスト一覧
 *   POST /api/song-requests            → リクエスト投稿
 *   POST /api/song-requests/:id/vote   → 「自分も聴きたい」投票
 *   POST /api/song-requests/:id/cancel → 投稿者本人の取り消し
 */

import { Router } from './router.js';
import { jsonResponse } from './json-presenter.js';
import { readJsonBody } from './read-json-body.js';
import { listSongRequests } from '../../usecase/song-request/list-song-requests.js';
import { submitSongRequest } from '../../usecase/song-request/submit-song-request.js';
import { voteSongRequest } from '../../usecase/song-request/vote-song-request.js';
import { cancelSongRequest } from '../../usecase/song-request/cancel-song-request.js';
import { songRequestToJson } from './song-request-presenter.js';

const ROOT_RE = /^\/api\/song-requests\/?$/;
const VOTE_RE = /^\/api\/song-requests\/(\d+)\/vote\/?$/;
const CANCEL_RE = /^\/api\/song-requests\/(\d+)\/cancel\/?$/;

/**
 * @param {object} options
 * @param {(ctx: import('./router.js').RouteContext) => object} options.getDeps
 * @returns {Router}
 */
export function buildSongRequestRouter({ getDeps }) {
  const router = new Router();

  router.get(ROOT_RE, async (ctx) => {
    const deps = getDeps(ctx);
    const items = await listSongRequests(deps, {
      limit: Number(ctx.query.get('limit')) || 80,
    });
    return jsonResponse({ items: items.map(songRequestToJson) });
  });

  router.post(ROOT_RE, async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const deps = getDeps(ctx);
    const { item, ownerKey } = await submitSongRequest(deps, {
      title: body.title,
      artist: body.artist,
      note: body.note,
      requesterName: body.requesterName,
    });
    return jsonResponse({ ok: true, item: songRequestToJson(item), ownerKey }, 201);
  });

  router.post(VOTE_RE, async (ctx) => {
    const url = new URL(ctx.request.url);
    const m = VOTE_RE.exec(url.pathname);
    const deps = getDeps(ctx);
    const item = await voteSongRequest(deps, { id: Number(m[1]) });
    return jsonResponse({ ok: true, item: songRequestToJson(item) });
  });

  /** 投稿者本人の取り消し。変更と、ほかの人の投稿の削除は管理 API だけが行う */
  router.post(CANCEL_RE, async (ctx) => {
    const id = Number(CANCEL_RE.exec(new URL(ctx.request.url).pathname)[1]);
    const body = (await readJsonBody(ctx.request)) || {};
    await cancelSongRequest(getDeps(ctx), { id, ownerKey: body.ownerKey });
    return jsonResponse({ ok: true });
  });

  return router;
}
