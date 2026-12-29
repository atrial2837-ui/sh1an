/**
 * @file tests/usecase/delete-stream.test.js
 * @description deleteStream UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { deleteStream } from '../../src/usecase/delete-stream.js';
import { NotFoundError } from '../../src/domain/error/not-found-error.js';
import { createDeps, seedStream, singCounts, snapshot } from '../helpers/admin-fixture.js';

async function setup() {
  const deps = createDeps();
  const streamId = await seedStream(deps, ['曲A', '曲B', '曲A'], { title: '消す枠', sourceIndex: 3 });
  const keptId = await seedStream(deps, ['曲A'], { sourceIndex: 4 });
  deps.timestamps.seed({ streamIndex: 3, songIndex: 0, timeSeconds: 10 });
  deps.timestamps.seed({ streamIndex: 3, songIndex: 1, timeSeconds: 20, status: 'pending' });
  deps.timestamps.seed({ streamIndex: 4, songIndex: 0, timeSeconds: 30 });
  deps.timestamps.seed({ channelCode: 'old', streamIndex: 3, songIndex: 0, timeSeconds: 40 });
  return { deps, streamId, keptId };
}

describe('deleteStream', () => {
  test('歌枠・セトリ・歌唱回数・タイムスタンプをまとめて消す', async () => {
    const { deps, streamId, keptId } = await setup();
    const result = await deleteStream(deps, { streamId: String(streamId) });

    assert.deepEqual(result, {
      ok: true,
      deleted: { id: streamId, sourceIndex: 3, title: '消す枠', songCount: 3 },
    });
    assert.equal(await deps.streams.findById(streamId), null);
    assert.deepEqual(await deps.streamSongs.findByStreamId(streamId), []);
    assert.equal((await deps.streamSongs.findByStreamId(keptId)).length, 1);
    assert.deepEqual(await singCounts(deps), { '曲A': 1, '曲B': 0 });
    assert.deepEqual(deps.timestamps.pairs(3), []);
    assert.deepEqual(deps.timestamps.pairs(4), [[0, 30]]);
    assert.deepEqual(deps.timestamps.pairs(3, 'old'), [[0, 40]]);
  });

  test('曲のない歌枠も削除できる', async () => {
    const { deps, streamId } = await setup();
    await deps.streamSongs.deleteByStreamId(streamId);
    const statsBefore = await deps.stats.findAll();
    const result = await deleteStream(deps, { streamId });

    assert.equal(result.deleted.songCount, 0);
    assert.equal(await deps.streams.findById(streamId), null);
    assert.deepEqual(await deps.stats.findAll(), statsBefore);
  });

  test('同じ枠番号の歌枠が残っていればタイムスタンプは消さない', async () => {
    const { deps, streamId } = await setup();
    await seedStream(deps, ['曲C'], { sourceIndex: 3 });
    await deleteStream(deps, { streamId });
    assert.deepEqual(deps.timestamps.pairs(3), [[0, 10], [1, 20]]);
  });

  test('存在しない歌枠は NotFoundError で何も消えない', async () => {
    const { deps } = await setup();
    const before = await snapshot(deps);
    await assert.rejects(() => deleteStream(deps, { streamId: 9999 }), NotFoundError);
    assert.deepEqual(await snapshot(deps), before);
  });
});
