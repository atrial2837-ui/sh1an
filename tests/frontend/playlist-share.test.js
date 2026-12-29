// 共有リンクの符号化と、楽曲リクエスト API の失敗の区別のテスト。
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { encodeSharedPlaylist } from '../../docs/js/views/playlists/share.js';
import { requestApi, RequestRejected } from '../../docs/js/views/playlists/requests-api.js';

describe('encodeSharedPlaylist', () => {
  it('URL に使える文字だけになり、名前と項目を復元できる', () => {
    const pl = { id: '1', name: '夜に聴く曲>>??', streams: ['mv:mv_abc', 'new:2026-01-01:https://youtu.be/x'] };
    const encoded = encodeSharedPlaylist(pl);
    assert.match(encoded, /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')),
      { n: pl.name, s: pl.streams });
  });
});

describe('requestApi', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  const respond = (status, body) => {
    globalThis.fetch = async () => new Response(body, { status });
  };

  it('4xx は応答の理由を持つ RequestRejected', async () => {
    respond(404, JSON.stringify({ error: 'リクエストが見つかりません' }));
    await assert.rejects(requestApi('/x'),
      err => err instanceof RequestRejected && err.message === 'リクエストが見つかりません');
  });

  it('理由が読めない 4xx はステータスを示す', async () => {
    respond(429, 'too many');
    await assert.rejects(requestApi('/x'),
      err => err instanceof RequestRejected && err.message === 'HTTP 429');
  });

  it('5xx と通信失敗は RequestRejected にしない', async () => {
    respond(500, '{}');
    await assert.rejects(requestApi('/x'), err => !(err instanceof RequestRejected));
    globalThis.fetch = async () => { throw new TypeError('offline'); };
    await assert.rejects(requestApi('/x'), err => err instanceof TypeError);
  });
});
