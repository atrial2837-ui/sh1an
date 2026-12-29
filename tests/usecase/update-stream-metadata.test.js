/**
 * @file tests/usecase/update-stream-metadata.test.js
 * @description updateStreamMetadata UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { updateStreamMetadata } from '../../src/usecase/update-stream-metadata.js';
import { ValidationError } from '../../src/domain/error/validation-error.js';
import { NotFoundError } from '../../src/domain/error/not-found-error.js';
import { createDeps, seedStream } from '../helpers/admin-fixture.js';

const URL_A = 'https://example.com/a';

async function setup() {
  const deps = createDeps();
  const streamId = await seedStream(deps, ['曲A'], { title: '元タイトル', url: URL_A, sourceIndex: 5 });
  return { deps, streamId };
}

const update = (deps, streamId, patch) => updateStreamMetadata(deps, { streamId, ...patch });

/** 枠番号を持たない歌枠を作る。 */
async function seedUnnumbered(deps) {
  const { id } = await deps.streams.insert({
    channelId: 1, sourceIndex: null, streamedOn: '2026-02-01', title: '番号なし',
    url: null, urlKey: 'new:2026-02-01:番号なし', songCount: 0, createdAt: 'x',
  });
  return id;
}

describe('updateStreamMetadata', () => {
  test('指定した項目だけ変わる', async () => {
    const { deps, streamId } = await setup();
    const before = await deps.streams.findById(streamId);
    const { stream } = await update(deps, streamId, { title: ' 新タイトル ' });

    assert.deepEqual(stream, { ...before, title: '新タイトル' });
    assert.deepEqual(await deps.streams.findById(streamId), stream);
  });

  test('配信日は YYYY-MM-DD 以外を拒否する', async () => {
    const { deps, streamId } = await setup();
    await assert.rejects(() => update(deps, streamId, { streamedOn: '2026/01/20' }), ValidationError);
    const { stream } = await update(deps, streamId, { streamedOn: '2026-01-20' });
    assert.equal(stream.streamed_on, '2026-01-20');
    assert.equal(stream.url_key, URL_A);
  });

  test('使用中の枠番号への変更は拒否する', async () => {
    const { deps, streamId } = await setup();
    await seedStream(deps, ['曲B'], { sourceIndex: 6 });
    await assert.rejects(() => update(deps, streamId, { sourceIndex: 6 }), ValidationError);
    assert.equal((await deps.streams.findById(streamId)).source_index, 5);
  });

  test('別チャンネルの同じ枠番号は衝突しない', async () => {
    const { deps, streamId } = await setup();
    await seedStream(deps, ['曲B'], { channelCode: 'old', sourceIndex: 6 });
    const { stream } = await update(deps, streamId, { sourceIndex: '6' });
    assert.equal(stream.source_index, 6);
  });

  test('番号がある歌枠の枠番号は空欄や不正値にできない', async () => {
    const { deps, streamId } = await setup();
    for (const sourceIndex of ['', 0, -1, 1.5, 'abc', null]) {
      await assert.rejects(() => update(deps, streamId, { sourceIndex }), ValidationError, String(sourceIndex));
    }
  });

  test('もともと番号がない歌枠は空欄のまま保存できる', async () => {
    const deps = createDeps();
    const id = await seedUnnumbered(deps);
    const { stream } = await update(deps, id, { sourceIndex: '', title: '改' });
    assert.equal(stream.source_index, null);
    assert.equal(stream.title, '改');
  });

  test('URL を変えると url_key も変わる', async () => {
    const { deps, streamId } = await setup();
    const { stream } = await update(deps, streamId, { url: 'https://example.com/b' });
    assert.equal(stream.url_key, 'https://example.com/b');
  });

  test('URL を消すと配信日とタイトルから url_key を作り、以後の変更にも追従する', async () => {
    const { deps, streamId } = await setup();
    let { stream } = await update(deps, streamId, { url: '' });
    assert.equal(stream.url, null);
    assert.equal(stream.url_key, 'new:2026-01-15:元タイトル');

    ({ stream } = await update(deps, streamId, { title: '改' }));
    assert.equal(stream.url_key, 'new:2026-01-15:改');
  });

  test('同じ配信日・URL の歌枠があれば拒否する', async () => {
    const { deps, streamId } = await setup();
    await seedStream(deps, ['曲B'], { url: 'https://example.com/b' });
    await assert.rejects(() => update(deps, streamId, { url: 'https://example.com/b' }), ValidationError);
    assert.equal((await deps.streams.findById(streamId)).url, URL_A);
  });

  test('http(s) 以外の URL は拒否する', async () => {
    const { deps, streamId } = await setup();
    for (const url of ['javascript:alert(1)', 'ftp://example.com/x', 'example.com/x']) {
      await assert.rejects(() => update(deps, streamId, { url }), ValidationError, url);
    }
  });

  test('存在しない歌枠は NotFoundError', async () => {
    const { deps } = await setup();
    await assert.rejects(() => update(deps, 9999, { title: 'x' }), NotFoundError);
  });
});

describe('updateStreamMetadata: タイムスタンプ', () => {
  async function setupWithTimes() {
    const ctx = await setup();
    ctx.deps.timestamps.seed({ streamIndex: 5, songIndex: 0, timeSeconds: 100 });
    ctx.deps.timestamps.seed({ streamIndex: 5, songIndex: 1, timeSeconds: 200, status: 'pending' });
    ctx.deps.timestamps.seed({ channelCode: 'old', streamIndex: 5, songIndex: 0, timeSeconds: 888 });
    return ctx;
  }

  test('枠番号を変えると時刻も移る (移動先の残骸は消える)', async () => {
    const { deps, streamId } = await setupWithTimes();
    deps.timestamps.seed({ streamIndex: 8, songIndex: 0, timeSeconds: 999 });
    await update(deps, streamId, { sourceIndex: 8 });

    assert.deepEqual(deps.timestamps.pairs(8), [[0, 100], [1, 200]]);
    assert.deepEqual(deps.timestamps.pairs(5), []);
    assert.deepEqual(deps.timestamps.pairs(5, 'old'), [[0, 888]]);
  });

  test('旧番号の歌枠がほかに残っていれば時刻は動かさない', async () => {
    const { deps, streamId } = await setupWithTimes();
    await seedStream(deps, ['曲B'], { sourceIndex: 5 });
    await update(deps, streamId, { sourceIndex: 8 });

    assert.deepEqual(deps.timestamps.pairs(5), [[0, 100], [1, 200]]);
    assert.deepEqual(deps.timestamps.pairs(8), []);
  });

  test('枠番号を変えない更新では時刻は動かない', async () => {
    const { deps, streamId } = await setupWithTimes();
    const before = deps.timestamps.all();
    await update(deps, streamId, { sourceIndex: 5, title: '改' });
    assert.deepEqual(deps.timestamps.all(), before);
  });
});
