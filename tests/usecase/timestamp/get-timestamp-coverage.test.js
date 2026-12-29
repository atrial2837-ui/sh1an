/**
 * @file tests/usecase/timestamp/get-timestamp-coverage.test.js
 * @description getTimestampCoverage UseCase のテスト。
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getTimestampCoverage } from '../../../src/usecase/timestamp/get-timestamp-coverage.js';
import { ValidationError } from '../../../src/domain/error/validation-error.js';
import { createDeps } from '../../helpers/admin-fixture.js';

describe('getTimestampCoverage', () => {
  test('指定チャンネルの承認済みだけを枠番号ごとに数える', async () => {
    const deps = createDeps();
    deps.timestamps.seed({ streamIndex: 1, songIndex: 0, timeSeconds: 1 });
    deps.timestamps.seed({ streamIndex: 1, songIndex: 1, timeSeconds: 2 });
    deps.timestamps.seed({ streamIndex: 2, songIndex: 0, timeSeconds: 3 });
    deps.timestamps.seed({ streamIndex: 3, songIndex: 0, timeSeconds: 4, status: 'pending' });
    deps.timestamps.seed({ channelCode: 'old', streamIndex: 4, songIndex: 0, timeSeconds: 5 });

    assert.deepEqual(await getTimestampCoverage(deps, { channelCode: 'new' }), { 1: 2, 2: 1 });
    assert.deepEqual(await getTimestampCoverage(deps, { channelCode: 'old' }), { 4: 1 });
  });

  test('1 件もなければ空オブジェクト', async () => {
    assert.deepEqual(await getTimestampCoverage(createDeps(), { channelCode: 'new' }), {});
  });

  test('枠番号が整数でない行は捨て、null の結果でも壊れない', async () => {
    const repo = (rows) => ({ timestamps: { countApprovedByChannel: async () => rows } });
    const rows = [{ streamIndex: NaN, count: 3 }, { streamIndex: 1, count: '2' }];
    assert.deepEqual(await getTimestampCoverage(repo(rows), { channelCode: 'new' }), { 1: 2 });
    assert.deepEqual(await getTimestampCoverage(repo(null), { channelCode: 'new' }), {});
  });

  test('new / old 以外のチャンネルは ValidationError', async () => {
    for (const channelCode of ['other', undefined, null]) {
      await assert.rejects(() => getTimestampCoverage(createDeps(), { channelCode }), ValidationError);
    }
  });
});
