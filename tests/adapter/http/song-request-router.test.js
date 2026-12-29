import test from 'node:test';
import assert from 'node:assert/strict';

import { buildAdminRouter } from '../../../src/adapter/http/admin-router.js';
import { buildSongRequestRouter } from '../../../src/adapter/http/song-request-router.js';

const ITEM = { id: 1, title: '月光', artist: '', status: 'unregistered', voteCount: 1, ownerKeyHash: 'secret' };

/** どの操作が保存層まで届いたかを記録する */
function setup() {
  const calls = [];
  const songRequests = {
    listOpen: async () => [ITEM],
    update: async (id, patch) => { calls.push(['update', id, patch]); return { ...ITEM, ...patch }; },
    delete: async (id) => { calls.push(['delete', id]); return true; },
  };
  const getDeps = () => ({ songRequests });
  return {
    calls,
    publicRouter: buildSongRequestRouter({ getDeps }),
    adminRouter: buildAdminRouter({ getDeps, getAdminToken: () => 'test-token', authStrict: true, staticDataHandler: async () => new Response() }),
  };
}

const request = (method, path, body, headers = {}) => new Request(`http://localhost${path}`, {
  method,
  headers: { 'content-type': 'application/json', ...headers },
  body: body && JSON.stringify(body),
});

/** 応答か、投げられたエラーのステータスを返す */
const statusOf = (promise) => promise.then((res) => res.status, (err) => err.status);

test('公開 API からは変更も削除もできない', async () => {
  const { publicRouter, calls } = setup();
  await statusOf(publicRouter.dispatch(request('POST', '/api/song-requests/1', { title: 'X' }), {}));
  await statusOf(publicRouter.dispatch(request('PATCH', '/api/song-requests/1', { title: 'X' }), {}));
  await statusOf(publicRouter.dispatch(request('DELETE', '/api/song-requests/1'), {}));
  assert.deepEqual(calls, []);
});

test('公開 API の一覧に取り消しキーのハッシュを含めない', async () => {
  const { publicRouter } = setup();
  const res = await publicRouter.dispatch(request('GET', '/api/song-requests'), {});
  assert.doesNotMatch(await res.text(), /secret|ownerKey/);
});

test('管理 API は管理トークンがあるときだけ変更・削除できる', async () => {
  const { adminRouter, calls } = setup();
  for (const headers of [{}, { 'x-admin-token': 'wrong' }]) {
    assert.equal(await statusOf(adminRouter.dispatch(request('GET', '/song-requests', undefined, headers), {})), 401);
    assert.equal(await statusOf(adminRouter.dispatch(request('PATCH', '/song-requests/1', { status: 'singable' }, headers), {})), 401);
    assert.equal(await statusOf(adminRouter.dispatch(request('DELETE', '/song-requests/1', undefined, headers), {})), 401);
  }
  assert.deepEqual(calls, []);

  const headers = { 'x-admin-token': 'test-token' };
  assert.equal(await statusOf(adminRouter.dispatch(request('PATCH', '/song-requests/1', { status: 'singable', voteCount: 99 }, headers), {})), 200);
  assert.equal(await statusOf(adminRouter.dispatch(request('DELETE', '/song-requests/1', undefined, headers), {})), 200);
  assert.deepEqual(calls, [['update', 1, { status: 'singable' }], ['delete', 1]]);
});
