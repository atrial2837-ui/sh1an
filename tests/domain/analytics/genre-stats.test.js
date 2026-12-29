import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genreLabel, genreCounts, genreDistribution } from '../../../src/domain/analytics/genre-stats.js';

const songs = [
  { genre: 'ボカロ' },
  { genre: 'ボカロ' },
  { genre: 'アニソン' },
  { genre: '', genreText: 'J-POP' },
  { genre: '  ' },
  {},
];

test('genreLabel: 空や空白は未分類', () => {
  assert.equal(genreLabel({}), '未分類');
  assert.equal(genreLabel({ genre: '  ' }), '未分類');
  assert.equal(genreLabel({ genre: ' ボカロ ' }), 'ボカロ');
});

test('genreCounts: 未分類を含めて多い順', () => {
  assert.deepEqual(genreCounts(songs), [['未分類', 3], ['ボカロ', 2], ['アニソン', 1]]);
  assert.deepEqual(genreCounts(undefined), []);
});

test('genreDistribution: 未分類は内訳から除いて件数だけ返す', () => {
  const { rows, classified, unclassified } = genreDistribution(songs);
  assert.deepEqual(rows.slice(0, 1), [['ボカロ', 2]]);
  assert.ok(rows.some(([g]) => g === 'J-POP'));
  assert.ok(!rows.some(([g]) => g === '未分類'));
  assert.equal(classified + unclassified, songs.length);
});
