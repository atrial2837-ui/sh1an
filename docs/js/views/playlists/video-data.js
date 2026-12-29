/**
 * @module playlists/video-data
 * @description 画面で使う動画一覧の状態（前回取得分を先に出し、最新を取得して差し替える）。
 */

import { loadMusicVideos, readCachedMusicVideos, videoTypeLabel } from '../../shared/music-library.js';

let _videos = null;
let _loading = false;
let _requested = false;

export function getVideos() {
  if (_videos === null) {
    const cached = readCachedMusicVideos();
    if (cached.length) _videos = cached;
  }
  return _videos || [];
}

export function isVideosLoading() {
  return _loading;
}

/** 最新の一覧を取得する。取得を始めた場合だけ、完了後に onLoaded を呼ぶ */
export function requestVideos(onLoaded) {
  if (_requested) return;
  _requested = true;
  _loading = true;
  loadMusicVideos().then(videos => {
    _videos = videos;
    _loading = false;
    onLoaded();
  });
}

/** 次の requestVideos で取り直せるようにする（成功済みなら通信は起きない） */
export function retryVideos() {
  if (!_loading) _requested = false;
}

/** 音楽 playlist item ("mv:<id>") から動画オブジェクトを解決 */
export function resolveMusicVideoId(mvKey) {
  if (!mvKey?.startsWith('mv:')) return null;
  const id = mvKey.slice(3);
  return getVideos().find(v => v.id === id) || null;
}

/** 動画の種別バッジと副題 */
export function mvBadge(video) {
  const label = videoTypeLabel(video);
  switch (video.type) {
    case 'cover':     return { label, cls: 'mv-badge-cover',     sub: video.originalArtist || 'カバー曲' };
    case 'office':    return { label, cls: 'mv-badge-office',    sub: 'Re:AcT' };
    case 'character': return { label, cls: 'mv-badge-character', sub: video.character || 'キャラソン' };
    default:          return { label, cls: 'mv-badge-original',  sub: 'sh1an' };
  }
}
