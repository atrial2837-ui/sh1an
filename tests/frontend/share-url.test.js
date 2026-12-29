// 共有リンクの組み立てと、共有プレイリストの復号。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildShareUrl, decodeSharedPlaylist } from '../../docs/js/player/share-url.js';

const base = 'https://example.test/';
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('buildShareUrl', () => {
  it('5秒を超える再生位置だけ付ける', () => {
    assert.equal(buildShareUrl({ base, id: 'abcdefghijk', t: 90.7 }), `${base}?v=abcdefghijk&t=90`);
    assert.equal(buildShareUrl({ base, id: 'abcdefghijk', t: 5 }), `${base}?v=abcdefghijk`);
    assert.equal(buildShareUrl({ base, id: 'abcdefghijk', t: 90, includeTime: false }), `${base}?v=abcdefghijk`);
  });

  it('既定以外のチャンネルは ch を付ける', () => {
    assert.equal(buildShareUrl({ base, id: 'abcdefghijk', channel: 'old' }), `${base}?ch=old&v=abcdefghijk`);
  });

  it('ID が無ければ空', () => {
    assert.equal(buildShareUrl({ base, id: '' }), '');
  });
});

describe('decodeSharedPlaylist', () => {
  it('日本語の名前を復元する', () => {
    const r = decodeSharedPlaylist(encode({ n: 'お気に入り', s: ['a', 'b'] }));
    assert.deepEqual(r, { name: 'お気に入り', items: ['a', 'b'] });
  });

  it('文字列でない項目は捨てる', () => {
    assert.deepEqual(decodeSharedPlaylist(encode({ n: '', s: ['a', 1, null] })), { name: '共有プレイリスト', items: ['a'] });
  });

  it('壊れた値・空の一覧は null', () => {
    assert.equal(decodeSharedPlaylist('%%%'), null);
    assert.equal(decodeSharedPlaylist(encode({ n: 'x', s: [] })), null);
    assert.equal(decodeSharedPlaylist(encode({ s: ['a'] })), null);
  });
});
