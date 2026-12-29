import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mergeTextRows, parseSetlistText, serializeSetlistRows } from '../../docs/js/admin/setlist-rows.js';

const row = (rowId, title, artist = '', displayKey = '', genre = '') => ({ rowId, title, artist, displayKey, genre });
const ids = (rows) => rows.map((r) => r.rowId);

describe('mergeTextRows', () => {
  const old = [row(1, 'A', 'x', '+2', 'アニソン'), row(2, 'B', 'y'), row(3, 'C', 'z')];

  it('書き出したテキストをそのまま戻すと元の行に戻る', () => {
    assert.deepEqual(mergeTextRows(old, parseSetlistText(serializeSetlistRows(old))), old);
  });

  it('並び替えても行の対応が保たれる', () => {
    assert.deepEqual(ids(mergeTextRows(old, parseSetlistText('C / z\nA / x\nB / y'))), [3, 1, 2]);
  });

  it('途中に足した曲だけが新しい行になる', () => {
    assert.deepEqual(ids(mergeTextRows(old, parseSetlistText('A / x\n新曲 / n\nB / y\nC / z'))), [1, undefined, 2, 3]);
  });

  it('行数が同じなら書き直した行も元の行に対応させる', () => {
    const out = mergeTextRows(old, parseSetlistText('A / x\nB / yy\nC / z'));
    assert.deepEqual(ids(out), [1, 2, 3]);
    assert.equal(out[1].artist, 'yy');
  });

  it('キー・ジャンルを省いたテキストで設定済みの値を消さない', () => {
    const [a] = mergeTextRows(old, parseSetlistText('A / x\nB / y\nC / z'));
    assert.equal(a.displayKey, '+2');
    assert.equal(a.genre, 'アニソン');
  });

  it('同じ曲を2回歌った枠でも行が重複しない', () => {
    const twice = [row(1, 'A', 'x'), row(2, 'A', 'x')];
    assert.deepEqual(ids(mergeTextRows(twice, parseSetlistText('A / x\nA / x\nA / x'))), [1, 2, undefined]);
  });

  it('曲名に区切り文字を含む行も元の曲名のまま残る', () => {
    const slash = [row(1, 'ONE / TWO')];
    assert.equal(mergeTextRows(slash, parseSetlistText('ONE / TWO'))[0].title, 'ONE / TWO');
  });
});
