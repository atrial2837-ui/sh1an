// 配信コメントの解析と、再生位置から今の曲を割り出す処理のテスト。
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  findCurrentSongIndex,
  fmtTs,
  matchSongIdx,
  mvSongTitleGuess,
  normForMatch,
  parseTs,
  parseTsCommentLine,
} from '../../docs/js/player/timestamps.js';

describe('fmtTs / parseTs', () => {
  it('1時間未満は m:ss、以上は h:mm:ss', () => {
    assert.equal(fmtTs(75.9), '1:15');
    assert.equal(fmtTs(3725), '1:02:05');
  });

  it('秒に戻せる', () => {
    assert.equal(parseTs('1:15'), 75);
    assert.equal(parseTs('1:02:05'), 3725);
    assert.equal(parseTs('なし'), null);
    assert.equal(parseTs(''), null);
  });
});

describe('parseTsCommentLine', () => {
  it('開始・曲名・アーティスト・終了を分ける', () => {
    const r = parseTsCommentLine('23:16　微かなカオリ / Perfume　27:58');
    assert.equal(r.start, '23:16');
    assert.equal(r.title, '微かなカオリ');
    assert.equal(r.artist, 'Perfume');
    assert.equal(r.end, '27:58');
  });

  it('行頭の番号と括弧を外す', () => {
    const r = parseTsCommentLine('1. 炎 - LiSA 12:34');
    assert.equal(r.title, '炎');
    assert.equal(r.artist, 'LiSA');
  });

  it('時刻が無い行は null', () => {
    assert.equal(parseTsCommentLine('炎 / LiSA'), null);
    assert.equal(parseTsCommentLine(''), null);
  });
});

describe('matchSongIdx', () => {
  const songs = [
    { title: '炎', artist: 'LiSA' },
    { title: '花に亡霊', artist: 'ヨルシカ' },
  ];

  it('全角半角・大文字小文字の違いは同じとみなす', () => {
    assert.equal(normForMatch('Ｌｉ ＳＡ！'), 'lisa');
    assert.equal(matchSongIdx('炎', 'lisa', songs), 0);
  });

  it('曲名とアーティストが逆でも当てる', () => {
    assert.equal(matchSongIdx('ヨルシカ', '花に亡霊', songs), 1);
  });

  it('該当が無ければ -1', () => {
    assert.equal(matchSongIdx('知らない曲', '', songs), -1);
  });
});

describe('mvSongTitleGuess', () => {
  it('角括弧と MV 表記と歌い手名を落とす', () => {
    assert.equal(mvSongTitleGuess('【歌ってみた】炎 / LiSA'), '炎');
    assert.equal(mvSongTitleGuess('MV⌇花に亡霊/sh1an'), '花に亡霊');
  });
});

describe('findCurrentSongIndex', () => {
  it('開始を過ぎた中で一番新しい曲', () => {
    assert.equal(findCurrentSongIndex([10, 200, 400], 250), 1);
    assert.equal(findCurrentSongIndex([10, 200, 400], 9), -1);
  });

  it('時刻が分からない曲は飛ばす', () => {
    assert.equal(findCurrentSongIndex([10, null, 400], 500), 2);
    assert.equal(findCurrentSongIndex([null, null], 500), -1);
  });
});
