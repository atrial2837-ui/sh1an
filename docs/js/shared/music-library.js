/**
 * @module shared/music-library
 * @description 歌みた・オリ曲ライブラリ（/data/music.json）の取得・表示名・検索。
 */

import { normalize } from '../domain-compat.js';

const MUSIC_CACHE_KEY = 'sh1an-music-videos-cache-v3';

let _loadPromise = null;

/** localStorage に残っている前回取得分。なければ空配列 */
export function readCachedMusicVideos() {
  try {
    const json = JSON.parse(localStorage.getItem(MUSIC_CACHE_KEY) || 'null');
    return Array.isArray(json?.videos) ? json.videos : [];
  } catch (_) {
    return [];
  }
}

function _writeCache(videos) {
  try {
    localStorage.setItem(MUSIC_CACHE_KEY, JSON.stringify({ videos, cachedAt: Date.now() }));
  } catch (_) {}
}

/** music.json の videos を返す。成功した結果はページ内で使い回す。
 *  失敗時は前回取得分（なければ空配列）を返し、次の呼び出しで取り直す。 */
export function loadMusicVideos() {
  if (!_loadPromise) {
    _loadPromise = fetch('/data/music.json', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : Promise.reject(new Error(`music.json ${res.status}`)))
      .then(json => {
        const videos = Array.isArray(json?.videos) ? json.videos : [];
        _writeCache(videos);
        return videos;
      })
      .catch(() => {
        _loadPromise = null;
        return readCachedMusicVideos();
      });
  }
  return _loadPromise;
}

/** 動画の種別の表示名 */
export function videoTypeLabel(video) {
  switch (video?.type) {
    case 'cover':     return 'カバー';
    case 'office':    return 'Re:AcT';
    case 'character': return 'キャラ';
    default:          return 'オリジナル';
  }
}

// 表示名のほかに、この呼び方でも検索できるようにする
function _typeAlias(video) {
  switch (video.type) {
    case 'cover':     return '歌みた';
    case 'office':    return 'Re:AcTオリ曲';
    case 'character': return 'キャラソン';
    default:          return 'オリ曲';
  }
}

function _normSearch(text) {
  return normalize(text)
    .toLowerCase()
    .replace(/[‐-‒–—―ー]/g, '-');
}

/** 検索語を空白・スラッシュ・縦棒で区切る */
export function searchTokens(query) {
  return _normSearch(query)
    .split(/[\/／|｜\s]+/)
    .filter(Boolean);
}

function _searchText(video) {
  const title = video.title || '';
  const slashParts = title.split(/[\/／|｜]/).map(s => s.trim()).filter(Boolean);
  return _normSearch([
    title,
    ...slashParts,
    video.originalArtist,
    video.character,
    video.type,
    videoTypeLabel(video),
    _typeAlias(video),
  ].filter(Boolean).join(' '));
}

/** 全トークンを含む動画を元の順で返す。検索語が空なら全件 */
export function searchMusicVideos(videos, query) {
  const tokens = searchTokens(query);
  if (!tokens.length) return videos.slice();
  return videos.filter(video => {
    const haystack = _searchText(video);
    return tokens.every(token => haystack.includes(token));
  });
}
