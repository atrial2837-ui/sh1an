import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computePeriodData, buildPeriodRanking, availableMonths,
} from '../../../src/domain/analytics/period-ranking.js';

const stream = (date, ...keys) => ({ date, songs: keys.map(key => ({ key })) });
const streams = [
  stream(new Date(2026, 4, 20), 'a', 'b'),
  stream(new Date(2026, 5, 1), 'a'),
  stream(new Date(2026, 5, 14), 'a', 'c'),
  stream(new Date(2026, 0, 3), 'b'),
];
const now = new Date(2026, 5, 15, 12);

test('computePeriodData: 今月と先月の比較', () => {
  const data = computePeriodData(streams, 'month', { now });
  assert.equal(data.label, '2026年6月');
  assert.equal(data.prevLabel, '2026年5月');
  assert.deepEqual([...data.counts], [['a', 2], ['c', 1]]);
  assert.deepEqual([...data.prevCounts], [['a', 1], ['b', 1]]);
  assert.equal(data.totalSongs, 3);
});

test('computePeriodData: 直近7日', () => {
  const data = computePeriodData(streams, 'week', { now });
  assert.deepEqual([...data.counts], [['a', 1], ['c', 1]]);
  assert.equal(data.prevLabel, '前の7日');
});

test('computePeriodData: 指定月と比較月', () => {
  const data = computePeriodData(streams, 'month-select', { now, month: '2026-05', compareMonth: '2026-01' });
  assert.equal(data.label, '2026年5月');
  assert.equal(data.prevLabel, '2026年1月');
  assert.deepEqual([...data.prevCounts], [['b', 1]]);
});

test('computePeriodData: 対象外は null', () => {
  assert.equal(computePeriodData(streams, 'all', { now }), null);
  assert.equal(computePeriodData(streams, 'month-select', { now }), null);
});

test('buildPeriodRanking: 回数順に順位と増減を付ける', () => {
  const songs = [{ key: 'a', title: 'あ' }, { key: 'c', title: 'う' }];
  const rows = buildPeriodRanking(songs, computePeriodData(streams, 'month', { now }));
  assert.deepEqual(rows.map(r => [r.key, r.periodRank, r.periodCount, r.delta, r.isNew]), [
    ['a', 1, 2, 1, false],
    ['c', 2, 1, 1, true],
  ]);
});

test('availableMonths: 新しい順で重複なし', () => {
  assert.deepEqual(availableMonths(streams), ['2026-06', '2026-05', '2026-01']);
});

test('computePeriodData: 1月と2月でも、比較先の年を取り違えない', () => {
  const at = (month) => new Date(2027, month - 1, 10);
  assert.equal(computePeriodData(streams, 'month', { now: at(1) }).prevLabel, '2026年12月');
  assert.equal(computePeriodData(streams, 'prev-month', { now: at(1) }).prevLabel, '2026年11月');
  assert.equal(computePeriodData(streams, 'prev-month', { now: at(2) }).prevLabel, '2026年12月');
  assert.equal(computePeriodData(streams, 'month-select', { now: at(2), month: '2027-01' }).prevLabel, '2026年12月');
});
