/**
 * @file tests/usecase/timestamp/save-approved-timestamps.test.js
 * @description saveApprovedTimestamps UseCase のテスト。
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { saveApprovedTimestamps } from '../../../src/usecase/timestamp/save-approved-timestamps.js';
import { ValidationError } from '../../../src/domain/error/validation-error.js';
import { createDeps } from '../../helpers/admin-fixture.js';

const input = (over = {}) => ({
  channelCode: 'new',
  streamIndex: 7,
  items: [{ songIndex: 1, timeSeconds: 200 }, { songIndex: 0, timeSeconds: 100 }],
  ...over,
});

const approved = (deps) => deps.timestamps.getApproved('new', 7);

describe('saveApprovedTimestamps', () => {
  test('承認済みとして保存し、件数を返す', async () => {
    const deps = createDeps();
    assert.deepEqual(await saveApprovedTimestamps(deps, input()), { count: 2 });
    const rows = await approved(deps);
    assert.deepEqual(rows.map((r) => [r.songIndex, r.timeSeconds]), [[0, 100], [1, 200]]);
    assert.ok(rows.every((r) => r.reviewedAt === deps.clock.now().toISOString()));
  });

  test('同じ枠の承認済みは置き換え、審査待ちと他の枠は残す', async () => {
    const deps = createDeps();
    deps.timestamps.seed({ streamIndex: 7, songIndex: 5, timeSeconds: 500 });
    deps.timestamps.seed({ streamIndex: 7, songIndex: 6, timeSeconds: 600, status: 'pending' });
    deps.timestamps.seed({ streamIndex: 8, songIndex: 0, timeSeconds: 800 });
    await saveApprovedTimestamps(deps, input());

    assert.deepEqual(deps.timestamps.pairs(7), [[0, 100], [1, 200], [6, 600]]);
    assert.deepEqual(deps.timestamps.pairs(8), [[0, 800]]);
  });

  test('空配列は承認済みを全消しする', async () => {
    const deps = createDeps();
    await saveApprovedTimestamps(deps, input());
    assert.deepEqual(await saveApprovedTimestamps(deps, input({ items: [] })), { count: 0 });
    assert.deepEqual(await approved(deps), []);
  });

  test('reviewerNote は前後の空白を落とし、空なら null', async () => {
    const deps = createDeps();
    await saveApprovedTimestamps(deps, input({ reviewerNote: '  管理者打刻  ' }));
    assert.equal((await approved(deps))[0].reviewerNote, '管理者打刻');
    await saveApprovedTimestamps(deps, input({ reviewerNote: '   ' }));
    assert.equal((await approved(deps))[0].reviewerNote, null);
  });

  test('境界値 0 と 86400 秒は保存できる', async () => {
    const deps = createDeps();
    const items = [{ songIndex: 0, timeSeconds: 0 }, { songIndex: 1, timeSeconds: 86400 }];
    assert.deepEqual(await saveApprovedTimestamps(deps, input({ items })), { count: 2 });
  });

  const invalid = [
    ['未知のチャンネル', { channelCode: 'other' }],
    ['負の枠番号', { streamIndex: -1 }],
    ['整数でない枠番号', { streamIndex: 1.5 }],
    ['文字列の枠番号', { streamIndex: '7' }],
    ['配列でない items', { items: null }],
    ['負の songIndex', { items: [{ songIndex: -1, timeSeconds: 1 }] }],
    ['重複した songIndex', { items: [{ songIndex: 0, timeSeconds: 1 }, { songIndex: 0, timeSeconds: 2 }] }],
    ['負の時刻', { items: [{ songIndex: 0, timeSeconds: -1 }] }],
    ['大きすぎる時刻', { items: [{ songIndex: 0, timeSeconds: 86401 }] }],
    ['小数の時刻', { items: [{ songIndex: 0, timeSeconds: 1.5 }] }],
    ['時刻の欠落', { items: [{ songIndex: 0 }] }],
    ['301 件', { items: Array.from({ length: 301 }, (_, i) => ({ songIndex: i, timeSeconds: i })) }],
  ];
  for (const [name, over] of invalid) {
    test(`${name}は ValidationError で既存の時刻を消さない`, async () => {
      const deps = createDeps();
      deps.timestamps.seed({ streamIndex: 7, songIndex: 0, timeSeconds: 100 });
      await assert.rejects(() => saveApprovedTimestamps(deps, input(over)), ValidationError);
      assert.deepEqual(deps.timestamps.pairs(7), [[0, 100]]);
    });
  }
});

describe('saveApprovedTimestamps: 空の値', () => {
  for (const item of [{ songIndex: null, timeSeconds: 10 }, { songIndex: 0, timeSeconds: null }, { songIndex: 0, timeSeconds: '' }]) {
    test(`${JSON.stringify(item)} を 0 として保存しない`, async () => {
      const deps = createDeps();
      await assert.rejects(
        () => saveApprovedTimestamps(deps, { channelCode: 'new', streamIndex: 1, items: [item] }),
        ValidationError,
      );
    });
  }
});
