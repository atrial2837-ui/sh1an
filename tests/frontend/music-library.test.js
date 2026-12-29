// 歌みた・オリ曲ライブラリの取得・表示名・検索のテスト。
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  loadMusicVideos,
  videoTypeLabel,
  searchTokens,
  searchMusicVideos,
} from '../../docs/js/shared/music-library.js';

const videos = [
  { id: 'a', title: 'Repray - sh1an(Official Music Video)', type: 'original' },
  { id: 'b', title: 'ONE/DUSTCELL - sh1an(cover)', type: 'cover', originalArtist: 'DUSTCELL' },
  { id: 'c', title: 'キャラの歌', type: 'character', character: 'テスト子' },
  { id: 'd', title: 'コーヒー', type: 'office' },
];
const ids = (query) => searchMusicVideos(videos, query).map(v => v.id);

describe('videoTypeLabel', () => {
  it('種別ごとの表示名を返し、不明な種別はオリジナルにする', () => {
    assert.deepEqual(['cover', 'office', 'character', 'original', undefined].map(type => videoTypeLabel({ type })),
      ['カバー', 'Re:AcT', 'キャラ', 'オリジナル', 'オリジナル']);
  });
});

describe('searchMusicVideos', () => {
  it('空の検索語は全件を返す', () => {
    assert.deepEqual(ids(''), ['a', 'b', 'c', 'd']);
    assert.deepEqual(searchTokens(' / '), []);
  });

  it('全角・大文字小文字を区別しない', () => {
    assert.deepEqual(ids('ＤＵＳＴＣＥＬＬ'), ['b']);
  });

  it('区切られた語はすべて含むものに絞る', () => {
    assert.deepEqual(ids('one／dustcell'), ['b']);
    assert.deepEqual(ids('one repray'), []);
  });

  it('長音とハイフンを同じ扱いにする', () => {
    assert.deepEqual(ids('コ-ヒ-'), ['d']);
  });

  it('表示名と別の呼び方のどちらでも種別を検索できる', () => {
    assert.deepEqual(ids('カバー'), ['b']);
    assert.deepEqual(ids('歌みた'), ['b']);
    assert.deepEqual(ids('テスト子 キャラソン'), ['c']);
    assert.deepEqual(ids('オリ曲'), ['a', 'd']);
  });
});

describe('loadMusicVideos', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });

  it('失敗はキャッシュせず、成功した結果は使い回す', async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      if (calls === 1) throw new TypeError('offline');
      return { ok: true, json: async () => ({ videos }) };
    };
    assert.deepEqual(await loadMusicVideos(), []);
    assert.equal(await loadMusicVideos(), videos);
    assert.equal(await loadMusicVideos(), videos);
    assert.equal(calls, 2);
  });
});
