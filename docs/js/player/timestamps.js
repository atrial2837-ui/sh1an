/**
 * @module player/timestamps
 * @description タイムスタンプと配信コメントの解析。DOM に触れない純粋関数だけを置く。
 */

export function fmtTs(sec) {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
    : `${m}:${String(ss).padStart(2, '0')}`;
}

/** 曲ごとの開始秒（不明は null）から、curTime の時点で歌っている曲の番号を返す。なければ -1 */
export function findCurrentSongIndex(starts, curTime) {
  let found = -1;
  let best = -1;
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i];
    if (start == null || curTime < start || start < best) continue;
    best = start;
    found = i;
  }
  return found;
}

const TS_TOKEN_RE = /\b\d{1,2}:\d{2}(?::\d{2})?\b/g;

// タイムスタンプ文字列（MM:SS or H:MM:SS）を秒数に変換
export function parseTs(str) {
  const m = String(str || '').match(/(\d+):(\d{2}):(\d{2})|(\d+):(\d{2})/);
  if (!m) return null;
  if (m[1] !== undefined) return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseInt(m[3]);
  return parseInt(m[4]) * 60 + parseInt(m[5]);
}

// 配信タイムスタンプコメントの1行をパース
// 形式ゆれを広めに受ける:
// "MM:SS 曲名 / アーティスト MM:SS", "1. 曲名 - アーティスト 12:34",
// "[12:34] 曲名／アーティスト", "曲名 by アーティスト 12:34" など。
export function parseTsCommentLine(line) {
  const source = String(line || '').trim();
  if (!source) return null;

  const timestamps = source.match(TS_TOKEN_RE) || [];
  if (!timestamps.length) return null;

  const body = _cleanTsCommentBody(source);
  if (!body) return null;

  const { title, artist } = _splitTsCommentSong(body);
  if (!title) return null;
  return {
    start: timestamps[0].trim(),
    title,
    artist,
    end: timestamps.length > 1 ? timestamps[timestamps.length - 1].trim() : '',
    raw: body,
  };
}

function _cleanTsCommentBody(line) {
  return String(line || '')
    .replace(TS_TOKEN_RE, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/^\s*(?:\d+[\).．、:]|[#＃]\d+|[・\-*＊•▶▷♪♫🎵🎶]+)\s*/u, '')
    .replace(/^[\s　\[\]【】()（）<>＜＞「」『』"'`]+|[\s　\[\]【】()（）<>＜＞「」『』"'`]+$/g, '')
    .replace(/\s*(?:[-–—~〜→⇒>|｜]{2,}|[|｜])\s*$/g, '')
    .replace(/[ \t　]+/g, ' ')
    .trim();
}

function _stripSongEdgeDecor(s) {
  return String(s || '')
    .replace(/^[\s　\[\]【】()（）<>＜＞「」『』"'`・\-*＊•▶▷♪♫🎵🎶]+/u, '')
    .replace(/[\s　\[\]【】()（）<>＜＞「」『』"'`]+$/g, '')
    .trim();
}

function _splitTsCommentSong(body) {
  const text = _stripSongEdgeDecor(body);
  if (!text) return { title: '', artist: '' };

  const patterns = [
    /^(.+?)\s*(?:\/|／)\s*(.+)$/,
    /^(.+?)\s+(?:by|BY|By)\s+(.+)$/,
    /^(.+?)\s*(?:-|－|–|—|~|〜|｜|\|)\s*(.+)$/,
    /^(.+?)\s+(?:covered\s+by|cover\s+by|歌[:：])\s+(.+)$/i,
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const title = _stripSongEdgeDecor(m[1]);
    const artist = _stripSongEdgeDecor(m[2]);
    if (title && artist) return { title, artist };
  }

  return { title: text, artist: '' };
}

// 文字列を正規化（大文字小文字・空白・記号を統一）してマッチングに使う
export function normForMatch(s) {
  return (s || '').toLowerCase()
    .replace(/[\s　]/g, '')
    .replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[・｡。、，,．.！!？?「」『』【】（）()]/g, '');
}

// パースした曲名・アーティストでセトリ内のインデックスを探す
export function matchSongIdx(title, artist, songs) {
  const nt = normForMatch(title);
  const na = normForMatch(artist);
  let bestIdx = -1, bestScore = 0;
  for (let i = 0; i < songs.length; i++) {
    const st = normForMatch(songs[i].title);
    const sa = normForMatch(songs[i].artist);
    let score = 0;
    if (st === nt) score += 80;
    else if (nt.length > 1 && (st.includes(nt) || nt.includes(st))) score += 40;
    if (na && sa === na) score += 20;
    else if (na && na.length > 1 && (sa.includes(na) || na.includes(sa))) score += 10;
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  }
  if (bestScore < 40 && na) {
    for (let i = 0; i < songs.length; i++) {
      const st = normForMatch(songs[i].title);
      const sa = normForMatch(songs[i].artist);
      let score = 0;
      if (st === na) score += 70;
      else if (na.length > 1 && (st.includes(na) || na.includes(st))) score += 35;
      if (sa && sa === nt) score += 20;
      else if (nt.length > 1 && (sa.includes(nt) || nt.includes(sa))) score += 10;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
  }
  return bestScore >= 40 ? bestIdx : -1;
}

/** MV タイトルから曲名部分を推定（「MV⌇曲名/歌い手」「【歌ってみた】曲名 / …」等） */
export function mvSongTitleGuess(title) {
  let t = String(title || '');
  t = t.replace(/【[^】]*】/g, ' ');               // 【歌ってみた】等の角括弧
  t = t.replace(/^\s*MV[⌇|｜♪♬:：\-\s]*/i, ' ');  // 先頭の MV⌇
  t = t.split(/[\/／|｜]/)[0];                     // 区切り以降（歌い手名など）を捨てる
  t = t.replace(/歌ってみた|covered?\s*(by.*)?$/gi, ' ');
  return t.trim();
}
