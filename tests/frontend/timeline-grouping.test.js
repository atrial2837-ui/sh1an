import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { formatStreamSetlist, groupByMonth, sortTimelineStreams } from '../../docs/js/views/timeline/grouping.js';

const stream = (index, date, songs = 1) => ({
  index, title: `枠${index}`, date: date && new Date(`${date}T00:00:00`),
  songs: Array.from({ length: songs }, (_, i) => ({ title: `曲${i + 1}`, artist: '' })),
});

describe('groupByMonth', () => {
  it('並び順を保って月ごとにまとめ、枠数と曲数を数える', () => {
    const groups = groupByMonth([stream(4, '2026-12-27', 24), stream(3, '2026-12-01', 6), stream(2, '2025-12-31', 2)]);
    assert.deepEqual(groups.map((g) => [g.key, g.label, g.streams.length, g.songCount]), [
      ['2026-12', '2026年12月', 2, 30],
      ['2025-12', '2025年12月', 1, 2],
    ]);
  });

  it('日付の無い配信も落とさない', () => {
    const groups = groupByMonth([stream(1, null)]);
    assert.deepEqual(groups.map((g) => [g.key, g.label]), [['unknown', '日付なし']]);
  });
});

describe('sortTimelineStreams', () => {
  const list = [stream(1, '2026-01-01', 5), stream(3, '2026-03-01', 2), stream(2, '2026-02-01', 5)];
  const order = (sort) => sortTimelineStreams(list, sort).map((s) => s.index);

  it('条件ごとに並べ、同点なら新しい配信を先にする', () => {
    assert.deepEqual(order('date-desc'), [3, 2, 1]);
    assert.deepEqual(order('date-asc'), [1, 2, 3]);
    assert.deepEqual(order('songs-desc'), [2, 1, 3]);
    assert.deepEqual(list.map((s) => s.index), [1, 3, 2], '元の配列は変えない');
  });
});

describe('formatStreamSetlist', () => {
  it('アーティストが無ければ曲名だけにする', () => {
    assert.equal(formatStreamSetlist({ songs: [{ title: 'A', artist: 'B' }, { title: 'C' }, {}] }), 'A / B\nC');
  });
});
