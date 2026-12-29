/**
 * @module playlists/store
 * @description マイリストと楽曲リクエストの localStorage 保存層。
 *
 * localStorage データ形式:
 *   sh1an-playlists = [{ id, name, createdAt, streams: [streamKey|"mv:<id>",...] }]
 */

const STORAGE_KEY = 'sh1an-playlists';
const REQUEST_CACHE_KEY = 'sh1an-song-requests-cache-v1';
const REQUEST_LOCAL_KEY = 'sh1an-song-requests-local-v1';

/* ── マイリスト ────────────────────────────────────────────────────────── */

export function getPlaylists() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch (_) { return []; }
}

export function savePlaylists(lists) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lists)); } catch (_) {}
}

export function createPlaylist(name) {
  const lists = getPlaylists();
  const pl = {
    id: String(Date.now()),
    name: name.trim(),
    createdAt: new Date().toISOString(),
    streams: [],
  };
  lists.unshift(pl);
  savePlaylists(lists);
  return pl;
}

export function deletePlaylist(id) {
  savePlaylists(getPlaylists().filter(p => p.id !== id));
}

export function addStreamToPlaylist(playlistId, skey) {
  const lists = getPlaylists();
  const pl = lists.find(p => p.id === playlistId);
  if (!pl) return false;
  if (pl.streams.includes(skey)) return false;
  pl.streams.push(skey);
  savePlaylists(lists);
  return true;
}

export function removeStreamFromPlaylist(playlistId, skey) {
  const lists = getPlaylists();
  const pl = lists.find(p => p.id === playlistId);
  if (!pl) return;
  pl.streams = pl.streams.filter(s => s !== skey);
  savePlaylists(lists);
}

export function isStreamInAnyPlaylist(skey) {
  return getPlaylists().some(p => p.streams.includes(skey));
}

/* ── 楽曲リクエスト ────────────────────────────────────────────────────── */

export function readRequestCache() {
  try {
    const json = JSON.parse(localStorage.getItem(REQUEST_CACHE_KEY) || 'null');
    return Array.isArray(json?.items) ? json.items : [];
  } catch (_) {
    return [];
  }
}

export function writeRequestCache(items) {
  try { localStorage.setItem(REQUEST_CACHE_KEY, JSON.stringify({ items, cachedAt: Date.now() })); } catch (_) {}
}

export function readLocalRequests() {
  try { return JSON.parse(localStorage.getItem(REQUEST_LOCAL_KEY) || '[]'); } catch (_) { return []; }
}

export function writeLocalRequests(items) {
  try { localStorage.setItem(REQUEST_LOCAL_KEY, JSON.stringify(items)); } catch (_) {}
}

export function addLocalRequest(input) {
  const item = {
    id: Date.now(),
    title: input.title,
    artist: input.artist || '',
    note: input.note || null,
    requesterName: input.requesterName || null,
    status: 'unregistered',
    voteCount: 1,
    createdAt: new Date().toISOString(),
  };
  const items = [item, ...readLocalRequests()];
  writeLocalRequests(items);
  return item;
}

function _requestVoteKey(id) {
  return `sh1an-song-request-voted:${id}`;
}

export function hasRequestVote(id) {
  try { return localStorage.getItem(_requestVoteKey(id)) === '1'; } catch (_) { return false; }
}

export function markRequestVoted(id) {
  try { localStorage.setItem(_requestVoteKey(id), '1'); } catch (_) {}
}

/* 自分の投稿を取り消すためのキー。サーバーはハッシュしか持たないので、
   このブラウザから消えると自分では取り消せなくなる。 */

const _ownerKeyName = (id) => `sh1an-song-request-owner:${id}`;

export function readOwnerKey(id) {
  try { return localStorage.getItem(_ownerKeyName(id)) || ''; } catch (_) { return ''; }
}

export function saveOwnerKey(id, key) {
  try { localStorage.setItem(_ownerKeyName(id), key); } catch (_) {}
}

export function forgetOwnerKey(id) {
  try { localStorage.removeItem(_ownerKeyName(id)); } catch (_) {}
}
