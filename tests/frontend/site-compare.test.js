import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { compareSite, toDay } from '../../docs/js/admin/site-compare.js';

const registered = { channels: [{ streamCount: 65, songCount: 766, singCount: 2242, lastStreamedOn: '2026-12-27' }] };
const site = (streams, updateDate = new Date(2026, 11, 27)) => [{ stats: { streams, repertoire: 766, total: 2242, updateDate } }];

describe('compareSite', () => {
  it('件数と最新日が同じなら一致', () => {
    const { rows, matched } = compareSite(registered, site(65));
    assert.equal(matched, true);
    assert.ok(rows.every((row) => row.same));
  });

  it('公開サイトの枠数が古ければ、歌枠の行だけ不一致になる', () => {
    const { rows, matched } = compareSite(registered, site(30));
    assert.equal(matched, false);
    assert.deepEqual(rows.filter((row) => !row.same).map((row) => row.label), ['歌枠']);
  });

  it('片方が取得できていなければ、判定しない', () => {
    assert.equal(compareSite(null, site(65)).matched, null);
    const { rows, matched } = compareSite(registered, null);
    assert.equal(matched, null);
    assert.ok(rows.every((row) => row.published === null && row.same));
  });

  it('複数チャンネルは合計し、最新日は新しい方を使う', () => {
    const { rows } = compareSite({ channels: [
      { streamCount: 2, songCount: 3, singCount: 4, lastStreamedOn: '2026-01-05' },
      { streamCount: 1, songCount: 1, singCount: 1, lastStreamedOn: '2026-02-01' },
      { streamCount: 0, songCount: 0, singCount: 0, lastStreamedOn: null },
    ] }, []);
    assert.deepEqual(rows.map((row) => row.registered), [3, 4, 5, '2026-02-01']);
  });
});

describe('toDay', () => {
  it('Date と文字列を同じ形にそろえる', () => {
    assert.equal(toDay(new Date(2026, 0, 5)), '2026-01-05');
    assert.equal(toDay('2026/1/5'), '2026-01-05');
    assert.equal(toDay(null), '');
    assert.equal(toDay(new Date('')), '');
  });
});
