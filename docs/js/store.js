/**
 * @module store
 * @description 画面をまたいで共有するメモリ上の状態。
 *
 * URL との同期はここでは行わない。読み書きは url-state.js、
 * タブやチャンネルの切替に伴う URL の更新は app/router.js が受け持つ。
 */

import { readUrlState } from './url-state.js';

const FAVORITES_KEY = 'sh1an-favorites-v1';
const _initialUrl = readUrlState();

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (_) {
    return new Set();
  }
}

function saveFavorites(favorites) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  } catch (e) {
    console.warn('Failed to save favorites:', e);
  }
}

export const state = {
  activeTab: _initialUrl.tab,
  channel: _initialUrl.channel,
  channelData: null,   // API/静的データから取得したチャンネルデータ
  data: null,          // 現在選択中のチャンネルのデータセット
  fullLoaded: false,
  audience: 'listener',
  singerMode: false,
  singerPreset: 'all', // 'all'|'keyed'|'classic'|'stale'|'rare'
  timelineLimit: 12,
  timelineFilter: null,
  timelineFocus: null,
  timelineSort: 'date-desc',
  songsQuery: '',
  songsSort: 'count-desc', // 'count-desc'|'count-asc'|'recent'|'oldest'|'title'|'artist'
  songsLimit: 100,
  songsFilter: 'all',
  songsGenre: 'all',
  songsSeason: 'all',
  songsView: 'comfortable', // 'comfortable'|'compact'
  setlist: { theme: '', copyFormat: 'simple', items: [] },
  setlistExpanded: false,
  rankingLimit: 50,
  rankingPeriod: 'all',
  rankingMonth: '',
  rankingCompareMonth: '', // 期間ランキングの比較先（'' = 直前の期間と自動比較）
  favorites: loadFavorites(),
  favoritesFilter: false,
};

export function toggleFavorite(key) {
  const favorites = loadFavorites();
  if (favorites.has(key)) {
    favorites.delete(key);
  } else {
    favorites.add(key);
  }
  saveFavorites(favorites);
  state.favorites = favorites;
  return favorites;
}

export function isFavorite(key) {
  return state.favorites.has(key);
}

export function getToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
