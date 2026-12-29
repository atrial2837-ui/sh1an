import test from 'node:test';
import assert from 'node:assert/strict';

import { submitSongRequest } from '../../src/usecase/song-request/submit-song-request.js';
import { listSongRequests } from '../../src/usecase/song-request/list-song-requests.js';
import { voteSongRequest } from '../../src/usecase/song-request/vote-song-request.js';
import { cancelSongRequest } from '../../src/usecase/song-request/cancel-song-request.js';
import { updateSongRequest } from '../../src/usecase/song-request/update-song-request.js';
import { WebCryptoOwnerKeys } from '../../src/infra/crypto/web-crypto-owner-keys.js';

class MemorySongRequests {
  constructor() {
    this.items = [];
    this.nextId = 1;
  }

  async insert(input) {
    const now = '2026-06-22T00:00:00.000Z';
    const item = {
      id: this.nextId++,
      voteCount: 1,
      status: 'unregistered',
      createdAt: now,
      updatedAt: now,
      ...input,
    };
    this.items.unshift(item);
    return item;
  }

  async listOpen({ limit }) {
    return this.items
      .filter(item => item.status === 'unregistered')
      .sort((a, b) => b.voteCount - a.voteCount || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async incrementVote(id) {
    const item = this.items.find(x => x.id === id && x.status === 'unregistered');
    if (!item) return null;
    item.voteCount += 1;
    return item;
  }

  async findById(id) {
    return this.items.find(x => x.id === id) ?? null;
  }

  async isOwnedBy(id, ownerKeyHash) {
    return this.items.some(x => x.id === id && x.ownerKeyHash === ownerKeyHash);
  }

  async deleteOwned(id, { ownerKeyHash, maxVotes }) {
    const before = this.items.length;
    this.items = this.items.filter(x => !(x.id === id && x.ownerKeyHash === ownerKeyHash
      && x.voteCount <= maxVotes && x.status === 'unregistered'));
    return this.items.length < before;
  }

  async update(id, patch) {
    const item = this.items.find(x => x.id === id);
    return item ? Object.assign(item, patch) : null;
  }
}

const makeDeps = () => ({ songRequests: new MemorySongRequests(), ownerKeys: new WebCryptoOwnerKeys() });

test('submitSongRequest: 曲名だけで作成でき、キーは投稿者に返してハッシュだけを保存する', async () => {
  const deps = makeDeps();
  const { item, ownerKey } = await submitSongRequest(deps, { title: ' 月光 ' });
  assert.equal(item.title, '月光');
  assert.equal(item.artist, '');
  assert.equal(item.voteCount, 1);
  assert.match(ownerKey, /^[0-9a-f]{64}$/);
  assert.equal(item.ownerKeyHash, await deps.ownerKeys.hash(ownerKey));
  assert.notEqual(item.ownerKeyHash, ownerKey);
});

test('submitSongRequest: 曲名が空・長すぎるなら ValidationError', async () => {
  await assert.rejects(() => submitSongRequest(makeDeps(), { title: '   ' }), /曲名を入力してください/);
  await assert.rejects(() => submitSongRequest(makeDeps(), { title: 'あ'.repeat(121) }), /120文字以内/);
});

test('listSongRequests: 得票順で公開リクエストを返す', async () => {
  const deps = makeDeps();
  const { item: a } = await submitSongRequest(deps, { title: 'A' });
  const { item: b } = await submitSongRequest(deps, { title: 'B' });
  await voteSongRequest(deps, { id: b.id });
  const items = await listSongRequests(deps);
  assert.deepEqual(items.map(item => item.id), [b.id, a.id]);
});

test('voteSongRequest: 存在しない id は NotFoundError', async () => {
  await assert.rejects(() => voteSongRequest(makeDeps(), { id: 404 }), /リクエストが見つかりません/);
});

test('cancelSongRequest: 投稿者本人は取り消せる', async () => {
  const deps = makeDeps();
  const { item, ownerKey } = await submitSongRequest(deps, { title: 'A' });
  await cancelSongRequest(deps, { id: item.id, ownerKey });
  assert.equal(await deps.songRequests.findById(item.id), null);
});

test('cancelSongRequest: キーがない・違う・別の投稿のキーなら消えない', async () => {
  const deps = makeDeps();
  const { item } = await submitSongRequest(deps, { title: 'A' });
  const { ownerKey: otherKey } = await submitSongRequest(deps, { title: 'B' });
  for (const [ownerKey, status] of [[undefined, 400], ['', 400], [{}, 400], ['x', 403], [otherKey, 403]]) {
    await assert.rejects(() => cancelSongRequest(deps, { id: item.id, ownerKey }), { status });
  }
  assert.ok(await deps.songRequests.findById(item.id));
});

test('cancelSongRequest: ほかの人の投票後・対応開始後は取り消せない', async () => {
  const deps = makeDeps();
  const voted = await submitSongRequest(deps, { title: 'A' });
  await voteSongRequest(deps, { id: voted.item.id });
  await assert.rejects(() => cancelSongRequest(deps, { id: voted.item.id, ownerKey: voted.ownerKey }), { status: 409 });

  const started = await submitSongRequest(deps, { title: 'B' });
  await updateSongRequest(deps, started.item.id, { status: 'practicing' });
  await assert.rejects(() => cancelSongRequest(deps, { id: started.item.id, ownerKey: started.ownerKey }), { status: 409 });
});

test('updateSongRequest: 渡した項目だけを変え、不正な値は断る', async () => {
  const deps = makeDeps();
  const { item } = await submitSongRequest(deps, { title: 'A', artist: 'B' });
  const updated = await updateSongRequest(deps, item.id, { status: 'singable' });
  assert.deepEqual([updated.title, updated.artist, updated.status], ['A', 'B', 'singable']);
  await assert.rejects(() => updateSongRequest(deps, item.id, { status: 'open' }), { status: 400 });
  await assert.rejects(() => updateSongRequest(deps, item.id, { title: ' ' }), { status: 400 });
  await assert.rejects(() => updateSongRequest(deps, 404, { title: 'X' }), { status: 404 });
});
