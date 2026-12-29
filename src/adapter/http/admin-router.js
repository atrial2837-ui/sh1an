/**
 * @module adapter/http/admin-router
 * @description Admin API ルート定義の共有ビルダー。
 *
 * Cloudflare Pages Functions と admin-server が同じルート定義を使う。
 * 差分は pathPrefix と static-data ハンドラのみ。
 */

import { Router } from './router.js';
import { wrapWithAdminAuth } from './admin-auth-middleware.js';
import { jsonResponse } from './json-presenter.js';
import { readJsonBody } from './read-json-body.js';

import { previewStream } from '../../usecase/preview-stream.js';
import { addStream } from '../../usecase/add-stream.js';
import { searchSongs } from '../../usecase/search-songs.js';
import { saveSongMetadata } from '../../usecase/save-song-metadata.js';
import { updateStreamMetadata } from '../../usecase/update-stream-metadata.js';
import { syncKeyReferenceCsv } from '../../usecase/sync-key-reference-csv.js';
import { syncKeyReferenceUrl } from '../../usecase/sync-key-reference-url.js';
import { loadAdminStatus } from '../../usecase/load-admin-status.js';
import { listTimestampSubmissions } from '../../usecase/timestamp/list-timestamp-submissions.js';
import { reviewTimestamp } from '../../usecase/timestamp/review-timestamp.js';
import { getApprovedTimestamps } from '../../usecase/timestamp/get-approved-timestamps.js';
import { getTimestampCoverage } from '../../usecase/timestamp/get-timestamp-coverage.js';
import { saveApprovedTimestamps } from '../../usecase/timestamp/save-approved-timestamps.js';
import { updateTimestampTime } from '../../usecase/timestamp/update-timestamp-time.js';
import { mergeSong } from '../../usecase/merge-song.js';
import { getSetlist } from '../../usecase/get-setlist.js';
import { saveSetlist } from '../../usecase/save-setlist.js';
import { listIncompleteSongs } from '../../usecase/list-incomplete-songs.js';
import { deleteStream } from '../../usecase/delete-stream.js';
import { findDuplicateSongs } from '../../usecase/find-duplicate-songs.js';
import { listSongRequests } from '../../usecase/song-request/list-song-requests.js';
import { updateSongRequest } from '../../usecase/song-request/update-song-request.js';
import { NotFoundError } from '../../domain/error/not-found-error.js';
import { songRequestToJson } from './song-request-presenter.js';

/**
 * @typedef {import('./router.js').RouteContext} RouteContext
 * @typedef {import('../../usecase/add-stream.js').AddStreamDeps} AdminDeps
 */

/**
 * @typedef {object} BuildAdminRouterOptions
 * @property {string} [pathPrefix=''] - ルート prefix ('' = CF, '/api' = admin-server)
 * @property {(ctx: RouteContext) => AdminDeps} getDeps
 * @property {(env: object) => string|null|undefined} getAdminToken
 * @property {boolean} [authStrict=false]
 * @property {(ctx: RouteContext) => Promise<Response>|Response} staticDataHandler
 * @property {boolean} [includeIndexPage=false]
 * @property {() => string} [renderIndexPage]
 */

/**
 * Admin API Router を構築する。
 *
 * @param {BuildAdminRouterOptions} options
 * @returns {Router}
 */
export function buildAdminRouter(options) {
  const {
    pathPrefix = '',
    getDeps,
    getAdminToken,
    authStrict = false,
    staticDataHandler,
    includeIndexPage = false,
    renderIndexPage,
  } = options;

  const router = new Router();
  const p = (path) => `${pathPrefix}${path}`;
  const auth = (handler) => wrapWithAdminAuth(handler, getAdminToken, { strict: authStrict });

  router.get(p('/health'), auth(async (ctx) => {
    const hasDb = !!ctx.env?.DB;
    return jsonResponse({ ok: true, ...(pathPrefix ? {} : { db: hasDb }) });
  }));

  router.get(p('/status'), auth(async (ctx) => {
    const deps = getDeps(ctx);
    const result = await loadAdminStatus(deps);
    return jsonResponse(result);
  }));

  router.get(p('/channels'), auth(async (ctx) => {
    const deps = getDeps(ctx);
    const channels = await deps.channels.findAll();
    return jsonResponse({ channels });
  }));

  router.get(p('/songs/search'), auth(async (ctx) => {
    const deps = getDeps(ctx);
    const result = await searchSongs(deps, {
      query: ctx.query.get('q') || '',
      limit: 80,
    });
    return jsonResponse(result);
  }));

  router.post(p('/preview-stream'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await previewStream(getDeps(ctx), body);
    return jsonResponse(result);
  }));

  router.post(p('/streams'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await addStream(getDeps(ctx), body);
    return jsonResponse(result);
  }));

  router.post(p('/streams/metadata'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await updateStreamMetadata(getDeps(ctx), body);
    return jsonResponse({ ok: true, stream: result.stream });
  }));

  router.post(p('/streams/delete'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await deleteStream(getDeps(ctx), body);
    return jsonResponse(result);
  }));

  router.post(p('/songs/metadata'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    try {
      await saveSongMetadata(getDeps(ctx), body);
      return jsonResponse({ ok: true });
    } catch (err) {
      if (err.existingSongId) {
        return jsonResponse({ error: err.message, existingSongId: err.existingSongId }, 400);
      }
      throw err;
    }
  }));

  router.post(p('/songs/merge'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await mergeSong(getDeps(ctx), body);
    return jsonResponse(result);
  }));

  router.get(p('/songs/duplicates'), auth(async (ctx) => {
    const result = await findDuplicateSongs(getDeps(ctx));
    return jsonResponse(result);
  }));

  /** キー / ジャンル未設定の曲一覧 */
  router.get(p('/songs/incomplete'), auth(async (ctx) => {
    const result = await listIncompleteSongs(getDeps(ctx), {
      missing: ctx.query.get('missing') || 'all',
      limit: Number(ctx.query.get('limit')) || undefined,
    });
    return jsonResponse(result);
  }));

  router.post(p('/key-reference/import-csv'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await syncKeyReferenceCsv(getDeps(ctx), body);
    return jsonResponse(result);
  }));

  router.post(p('/key-reference/sync-url'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const url = body.url || ctx.env?.KEY_REFERENCE_CSV_URL || '';
    const result = await syncKeyReferenceUrl(getDeps(ctx), { url });
    return jsonResponse(result);
  }));

  router.post(p('/static-data/generate'), auth(staticDataHandler));

  // ─── セトリ管理 ──────────────────────────────────────────────────────────

  router.get(p('/streams'), auth(async (ctx) => {
    const channelCode = ctx.query?.get('channelCode') || '';
    const deps = getDeps(ctx);
    if (!channelCode) return jsonResponse({ streams: [] });
    const channel = await deps.channels.findByCode(channelCode);
    if (!channel) return jsonResponse({ streams: [] });
    const streams = await deps.streams.findAllByChannel(channel.id);
    return jsonResponse({ streams });
  }));

  const SETLIST_RE = /^(?:.*\/)?streams\/(\d+)\/songs$/;
  const setlistStreamId = (ctx) => Number(new URL(ctx.request.url).pathname.match(SETLIST_RE)[1]);

  router.get(SETLIST_RE, auth(async (ctx) => {
    return jsonResponse(await getSetlist(getDeps(ctx), { streamId: setlistStreamId(ctx) }));
  }));

  /** セトリ全体を保存 (本文: items) */
  router.post(SETLIST_RE, auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const result = await saveSetlist(getDeps(ctx), { streamId: setlistStreamId(ctx), items: body.items });
    return jsonResponse({ ok: true, ...result });
  }));

  // ─── コミュニティタイムスタンプ管理 ──────────────────────────────────────

  /** 一覧取得 (status クエリ: pending|approved|rejected|省略=全件) */
  router.get(p('/timestamps'), auth(async (ctx) => {
    const deps = getDeps(ctx);
    const status = ctx.query.get('status') || null;
    const page   = Number(ctx.query.get('page'))  || 1;
    const limit  = Number(ctx.query.get('limit'))  || 50;
    const result = await listTimestampSubmissions(deps, { status, page, limit });
    return jsonResponse({
      items: result.items.map(tsToJson),
      total: result.total,
      page:  result.page,
      limit: result.limit,
    });
  }));

  /** 承認 / 却下 — path は Pages Function により書き換え済み: /timestamps/:id/approve */
  router.post(/^(?:.*\/)?timestamps\/(\d+)\/(approve|reject)$/, auth(async (ctx) => {
    const deps = getDeps(ctx);
    const url = new URL(ctx.request.url);
    const m = url.pathname.match(/\/timestamps\/(\d+)\/(approve|reject)$/);
    const id     = Number(m[1]);
    const action = m[2] === 'approve' ? 'approved' : 'rejected';
    const body   = (await readJsonBody(ctx.request)) || {};
    const updated = await reviewTimestamp(deps, {
      id,
      action,
      reviewerNote: body.reviewerNote ?? null,
    });
    return jsonResponse({ ok: true, item: tsToJson(updated) });
  }));

  /** 削除 — path は Pages Function により書き換え済み: /timestamps/:id */
  router.delete(/^(?:.*\/)?timestamps\/(\d+)$/, auth(async (ctx) => {
    const deps = getDeps(ctx);
    const url = new URL(ctx.request.url);
    const m = url.pathname.match(/\/timestamps\/(\d+)$/);
    const id = Number(m[1]);
    await deps.timestamps.delete(id);
    return jsonResponse({ ok: true });
  }));

  /** 打刻: 枠番号ごとの登録済み曲数 */
  router.get(p('/timestamps/coverage'), auth(async (ctx) => {
    const coverage = await getTimestampCoverage(getDeps(ctx), { channelCode: ctx.query.get('channelCode') });
    return jsonResponse({ coverage });
  }));

  /** 打刻: 1枠ぶんの承認済みを読み戻す */
  router.get(p('/timestamps/approved'), auth(async (ctx) => {
    const items = await getApprovedTimestamps(getDeps(ctx), {
      channelCode: ctx.query.get('channelCode'),
      streamIndex: Number(ctx.query.get('streamIndex')),
    });
    return jsonResponse({ items: items.map(({ songIndex, timeSeconds }) => ({ songIndex, timeSeconds })) });
  }));

  /** 打刻: 1枠ぶんの承認済みをまとめて置き換える */
  router.post(p('/timestamps/bulk'), auth(async (ctx) => {
    const body = (await readJsonBody(ctx.request)) || {};
    const { count } = await saveApprovedTimestamps(getDeps(ctx), {
      channelCode:  body.channelCode,
      streamIndex:  body.streamIndex,
      items:        body.items,
      reviewerNote: body.reviewerNote ?? null,
    });
    return jsonResponse({ ok: true, count });
  }));

  /** 時刻修正 — PATCH /timestamps/:id (本文: timeSeconds) */
  router.patch(/^(?:.*\/)?timestamps\/(\d+)$/, auth(async (ctx) => {
    const deps = getDeps(ctx);
    const url = new URL(ctx.request.url);
    const m = url.pathname.match(/\/timestamps\/(\d+)$/);
    const id   = Number(m[1]);
    const body = (await readJsonBody(ctx.request)) || {};
    const updated = await updateTimestampTime(deps, { id, timeSeconds: body.timeSeconds });
    return jsonResponse({ ok: true, item: tsToJson(updated) });
  }));

  // ─── 楽曲リクエスト管理 ──────────────────────────────────────────────────

  const SONG_REQUEST_RE = /^(?:.*\/)?song-requests\/(\d+)$/;
  const songRequestId = (ctx) => Number(SONG_REQUEST_RE.exec(new URL(ctx.request.url).pathname)[1]);

  router.get(p('/song-requests'), auth(async (ctx) => {
    const items = await listSongRequests(getDeps(ctx), { limit: Number(ctx.query.get('limit')) || 100 });
    return jsonResponse({ items: items.map(songRequestToJson) });
  }));

  /** 変更 — 本文: title / artist / status のうち変えるもの */
  router.patch(SONG_REQUEST_RE, auth(async (ctx) => {
    const { title, artist, status } = (await readJsonBody(ctx.request)) || {};
    const item = await updateSongRequest(getDeps(ctx), songRequestId(ctx), { title, artist, status });
    return jsonResponse({ ok: true, item: songRequestToJson(item) });
  }));

  router.delete(SONG_REQUEST_RE, auth(async (ctx) => {
    if (!await getDeps(ctx).songRequests.delete(songRequestId(ctx))) {
      throw new NotFoundError('リクエストが見つかりません');
    }
    return jsonResponse({ ok: true });
  }));

  if (includeIndexPage && renderIndexPage) {
    router.get('/', async () =>
      new Response(renderIndexPage(), {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }),
    );
  }

  return router;
}

/**
 * @param {import('../../domain/timestamp/timestamp-submission.js').TimestampSubmission} ts
 */
function tsToJson(ts) {
  return {
    id:            ts.id,
    channelCode:   ts.channelCode,
    streamIndex:   ts.streamIndex,
    songIndex:     ts.songIndex,
    timeSeconds:   ts.timeSeconds,
    status:        ts.status,
    submitterNote: ts.submitterNote,
    createdAt:     ts.createdAt,
    reviewedAt:    ts.reviewedAt,
    reviewerNote:  ts.reviewerNote,
  };
}
