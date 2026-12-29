/**
 * @file tests/adapter/http/admin-router-setlist.test.js
 * @description セトリ・未設定曲・打刻の Admin ルートのテスト。
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminRouter } from '../../../src/adapter/http/admin-router.js';
import { jsonResponse } from '../../../src/adapter/http/json-presenter.js';
import { createDeps, seedStream, snapshot } from '../../helpers/admin-fixture.js';

async function setup(prefix, token = null) {
  const deps = createDeps();
  const streamId = await seedStream(deps, ['曲A / 歌手A', '曲B / 歌手B'], { sourceIndex: 10 });
  deps.timestamps.seed({ streamIndex: 10, songIndex: 0, timeSeconds: 100 });
  const router = buildAdminRouter({
    pathPrefix: prefix,
    getDeps: () => deps,
    getAdminToken: () => token,
    staticDataHandler: async () => jsonResponse({ ok: true }),
  });
  const call = async (method, path, body, headers = {}) => {
    const response = await router.dispatch(new Request(`http://localhost${prefix}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }), {});
    return { status: response.status, body: await response.json() };
  };
  return { deps, streamId, call };
}

/** 認可の確認に使う全ルート (書き込み系は成功すればデータが変わる本文にする)。 */
const routes = (streamId) => [
  ['GET', `/streams/${streamId}/songs`],
  ['POST', `/streams/${streamId}/songs`, { items: [{ title: '新曲' }] }],
  ['GET', '/songs/incomplete'],
  ['GET', '/timestamps/coverage?channelCode=new'],
  ['GET', '/timestamps/approved?channelCode=new&streamIndex=10'],
  ['POST', '/timestamps/bulk', { channelCode: 'new', streamIndex: 10, items: [] }],
];

for (const prefix of ['', '/api']) {
  describe(`Admin ルート (pathPrefix='${prefix}')`, () => {
    test('GET /streams/:id/songs はセトリを返す', async () => {
      const { streamId, call } = await setup(prefix);
      const { status, body } = await call('GET', `/streams/${streamId}/songs`);
      assert.equal(status, 200);
      assert.equal(body.stream.id, streamId);
      assert.deepEqual(body.songs.map((s) => s.title), ['曲A', '曲B']);
    });

    test('POST /streams/:id/songs はセトリを保存する', async () => {
      const { streamId, call } = await setup(prefix);
      const { status, body } = await call('POST', `/streams/${streamId}/songs`, { items: [{ title: '新曲' }] });
      assert.equal(status, 200);
      assert.deepEqual(body, { ok: true, streamId, count: 1, added: 1, removed: 2 });
      const after = await call('GET', `/streams/${streamId}/songs`);
      assert.deepEqual(after.body.songs.map((s) => s.title), ['新曲']);
    });

    test('セトリの入力エラーは 400、存在しない歌枠は 404', async () => {
      const { streamId, call } = await setup(prefix);
      assert.equal((await call('POST', `/streams/${streamId}/songs`, { items: [] })).status, 400);
      assert.equal((await call('GET', '/streams/9999/songs')).status, 404);
    });

    test('GET /songs/incomplete はクエリを反映する', async () => {
      const { call } = await setup(prefix);
      const { status, body } = await call('GET', '/songs/incomplete?missing=key&limit=1');
      assert.equal(status, 200);
      assert.deepEqual(body.songs.map((s) => s.title), ['曲A']);
      assert.equal((await call('GET', '/songs/incomplete?missing=xxx')).status, 400);
    });

    test('GET /timestamps/coverage は枠ごとの件数を返す', async () => {
      const { call } = await setup(prefix);
      const { status, body } = await call('GET', '/timestamps/coverage?channelCode=new');
      assert.equal(status, 200);
      assert.deepEqual(body, { coverage: { 10: 1 } });
    });

    test('GET /timestamps/approved は曲順と秒だけを返す', async () => {
      const { call } = await setup(prefix);
      const { status, body } = await call('GET', '/timestamps/approved?channelCode=new&streamIndex=10');
      assert.equal(status, 200);
      assert.deepEqual(body, { items: [{ songIndex: 0, timeSeconds: 100 }] });
    });

    test('POST /timestamps/bulk は承認済みを置き換える', async () => {
      const { deps, call } = await setup(prefix);
      const { status, body } = await call('POST', '/timestamps/bulk', {
        channelCode: 'new', streamIndex: 10, items: [{ songIndex: 1, timeSeconds: 55 }],
      });
      assert.equal(status, 200);
      assert.deepEqual(body, { ok: true, count: 1 });
      assert.deepEqual(deps.timestamps.pairs(10), [[1, 55]]);
    });

    test('トークン設定時、x-admin-token がなければ 401 で何も変わらない', async () => {
      const { deps, streamId, call } = await setup(prefix, 'test-token');
      const before = await snapshot(deps);
      for (const [method, path, body] of routes(streamId)) {
        assert.equal((await call(method, path, body)).status, 401, `${method} ${path}`);
      }
      assert.deepEqual(await snapshot(deps), before);
    });

    test('正しい x-admin-token があれば通る', async () => {
      const { streamId, call } = await setup(prefix, 'test-token');
      for (const [method, path, body] of routes(streamId)) {
        const res = await call(method, path, body, { 'x-admin-token': 'test-token' });
        assert.equal(res.status, 200, `${method} ${path}`);
      }
    });
  });
}
