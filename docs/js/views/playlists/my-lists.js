/**
 * @module playlists/my-lists
 * @description 「マイリスト」サブタブ。
 */

import { escapeHtml, fmtDate, streamKey, youtubeThumb, youtubeVideoId } from '../../utils.js';
import { icon } from '../../icons.js';
import { getPlaylists, savePlaylists, createPlaylist, deletePlaylist, removeStreamFromPlaylist } from './store.js';
import { getVideos, resolveMusicVideoId, mvBadge } from './video-data.js';
import { encodeSharedPlaylist } from './share.js';

export function renderMyPlaylists(allStreams) {
  const lists = getPlaylists();
  if (!lists.length) {
    return `
      <div class="pl-empty-state">
        <p>まだプレイリストがありません</p>
        <p class="pl-empty-hint">タイムラインの配信枠から <strong>栞ボタン</strong> を押して追加できます</p>
      </div>
      <div class="pl-my-actions">
        <button class="pl-new-btn" id="pl-new-btn" type="button">${icon('plus')} 新規作成</button>
      </div>`;
  }

  return `
    <div class="pl-my-actions">
      <span class="pl-my-count">${lists.length}件のプレイリスト</span>
      <button class="pl-new-btn" id="pl-new-btn" type="button">${icon('plus')} 新規作成</button>
    </div>
    <div class="pl-grid">
      ${lists.map(pl => _renderPlaylistCard(pl, allStreams)).join('')}
    </div>`;
}

function _renderPlaylistCard(pl, allStreams) {
  const entries = pl.streams.map(skey => {
    const isMv = skey.startsWith('mv:');
    const mv   = isMv ? resolveMusicVideoId(skey) : null;
    return { skey, isMv, mv, stream: isMv ? null : allStreams.find(s => streamKey(s) === skey) };
  });

  const firstUrl = entries.find(({ stream, mv }) => stream?.url || mv?.url)?.stream?.url
    || entries.find(({ mv }) => mv?.url)?.mv?.url;
  const coverThumbs = firstUrl
    ? `<img class="pl-card-cover" src="${escapeHtml(youtubeThumb(firstUrl))}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : '';

  const items = entries.map(({ skey, isMv, mv, stream }) => {
    const moveKey = escapeHtml(pl.id + '|:|' + skey);
    const dragHandle = `<span class="pl-drag-handle" aria-hidden="true" title="ドラッグして並び替え">⠿</span>`;
    const rmBtn = `<button class="pl-rm-btn" data-pl-rm-stream="${moveKey}" type="button" title="削除">${icon('close')}</button>`;

    if (isMv) {
      if (!mv) return `
        <div class="pl-stream-row pl-stream-missing" data-pl-skey="${escapeHtml(skey)}" data-pl-id="${escapeHtml(pl.id)}">${dragHandle}
          <div class="pl-stream-info"><span class="pl-stream-title">（動画データなし）</span></div>
          <div class="pl-stream-actions">${rmBtn}</div>
        </div>`;
      const { label: badge, sub } = mvBadge(mv);
      const mvTypeKey = mv.type || 'original';
      const mvIdx = getVideos().indexOf(mv);
      return `
        <div class="pl-stream-row" data-pl-skey="${escapeHtml(skey)}" data-pl-id="${escapeHtml(pl.id)}">
          ${dragHandle}
          <div class="pl-stream-info">
            <span class="pl-stream-date"><span class="mv-badge-inline mv-type-${escapeHtml(mvTypeKey)}">${badge}</span></span>
            <span class="pl-stream-title">${escapeHtml(mv.title || '—')}</span>
            <span class="pl-stream-meta">${escapeHtml(sub)}</span>
          </div>
          <div class="pl-stream-actions">
            ${mvIdx >= 0
              ? `<button class="pl-play-stream-btn" data-play-music-pl="${mvIdx}" type="button" title="再生">${icon('play')}</button>`
              : ''}
            ${rmBtn}
          </div>
        </div>`;
    }

    if (!stream) return `
      <div class="pl-stream-row pl-stream-missing" data-pl-skey="${escapeHtml(skey)}" data-pl-id="${escapeHtml(pl.id)}">${dragHandle}
        <div class="pl-stream-info"><span class="pl-stream-title">（配信データなし）</span></div>
        <div class="pl-stream-actions">${rmBtn}</div>
      </div>`;
    return `
      <div class="pl-stream-row" data-pl-skey="${escapeHtml(skey)}" data-pl-id="${escapeHtml(pl.id)}">
        ${dragHandle}
        <div class="pl-stream-info">
          <span class="pl-stream-date">${fmtDate(stream.date)}</span>
          <span class="pl-stream-title">${escapeHtml(stream.title || '配信')}</span>
          <span class="pl-stream-meta">第${stream.index}枠 · ${stream.songs?.length ?? 0}曲</span>
        </div>
        <div class="pl-stream-actions">
          ${stream.url
            ? `<button class="pl-play-stream-btn" data-pl-play-stream="${escapeHtml(skey)}"
                type="button" title="再生">${icon('play')}</button>`
            : ''}
          ${rmBtn}
        </div>
      </div>`;
  }).join('');

  // YouTube共有可能な動画IDを収集（stream + mv: 両方を含む）
  const videoIds = _playlistVideoIds(pl, allStreams);

  return `
    <div class="pl-card">
      <div class="pl-card-head">
        ${coverThumbs ? `<div class="pl-card-cover-wrap">${coverThumbs}</div>` : ''}
        <div class="pl-card-head-info">
          <button class="pl-card-name" data-pl-rename="${escapeHtml(pl.id)}"
            type="button" title="クリックで名前変更">${escapeHtml(pl.name)}</button>
          <span class="pl-card-count">${pl.streams.length}件</span>
        </div>
        <button class="pl-del-btn" data-pl-del="${escapeHtml(pl.id)}"
          type="button" title="プレイリストを削除">🗑</button>
      </div>
      <div class="pl-stream-list">
        ${items || '<div class="pl-stream-empty">配信が追加されていません</div>'}
      </div>
      ${(videoIds.length || pl.streams.length) ? `
      <div class="pl-card-footer">
        ${videoIds.length ? `
        <button class="pl-yt-share-btn" data-pl-yt-share="${escapeHtml(pl.id)}"
          type="button" title="YouTubeで連続再生（一時的なプレイリストとして開きます）">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>
          YouTubeで連続再生 (${videoIds.length}本)
        </button>` : ''}
        ${pl.streams.length ? `
        <button class="pl-yt-share-btn" data-pl-share="${escapeHtml(pl.id)}"
          type="button" title="このプレイリストの共有リンクをコピー">${icon('link')} リンクを共有</button>` : ''}
      </div>` : ''}
    </div>`;
}

/**
 * プレイリストの YouTube 動画 ID を収集する共有ヘルパー。
 * mv: キーは resolveMusicVideoId で解決し、それ以外は allStreams で解決する。
 * 解決できた URL から youtubeVideoId で ID を抽出し、falsy を除いた配列を返す。
 */
function _playlistVideoIds(pl, allStreams) {
  return (pl.streams || [])
    .map(skey => {
      if (skey.startsWith('mv:')) {
        const mv = resolveMusicVideoId(skey);
        return mv?.url ? youtubeVideoId(mv.url) : '';
      }
      const s = allStreams.find(st => streamKey(st) === skey);
      return s?.url ? youtubeVideoId(s.url) : '';
    })
    .filter(Boolean);
}

/**
 * 動画 ID 配列から YouTube 再生 URL を開く（Task A / B 共通ロジック）。
 * - 0 本: alert
 * - 1 本: watch?v=ID
 * - 2 本以上: watch_videos?video_ids= (先頭 50 本)
 */
function _openYouTubePlaylist(videoIds) {
  if (!videoIds.length) {
    alert('YouTubeで再生できる動画がありません');
    return;
  }
  let url;
  if (videoIds.length === 1) {
    url = `https://www.youtube.com/watch?v=${videoIds[0]}`;
  } else {
    const ids = videoIds.slice(0, 50);
    if (videoIds.length > 50) {
      alert(`動画が${videoIds.length}本あります。先頭50本で連続再生します。`);
    }
    url = `https://www.youtube.com/watch_videos?video_ids=${ids.join(',')}`;
  }
  window.open(url, '_blank', 'noopener noreferrer');
}

/** マイリストの行 ▶ から、リスト全体をビューワーのキューとして再生する。
 *  解決できた項目（配信 + 動画）だけをキューに積み、クリック行から開始する。 */
function _playMyListFromRow(row, allStreams) {
  const pl = getPlaylists().find(p => p.id === row.dataset.plId);
  if (!pl || !window.__playMyListInViewer) return false;
  const items = [];
  for (const k of pl.streams) {
    if (k.startsWith('mv:')) {
      const mv = resolveMusicVideoId(k);
      if (mv?.url) items.push({ kind: 'mv', key: k, video: mv });
    } else {
      const s = allStreams.find(st => streamKey(st) === k);
      if (s?.url) items.push({ kind: 'stream', key: k, stream: s });
    }
  }
  if (!items.length) return false;
  let idx = items.findIndex(it => it.key === row.dataset.plSkey);
  if (idx < 0) idx = 0;
  window.__playMyListInViewer({ name: pl.name || 'マイリスト', items, idx });
  return true;
}

export function handleMyPlaylistsClick(e, allStreams, rerender) {
  // 新規作成
  if (e.target.closest('#pl-new-btn')) {
    _promptCreate(rerender);
    return;
  }
  // プレイリスト共有リンクをコピー
  const shareBtn = e.target.closest('[data-pl-share]');
  if (shareBtn) {
    const pl = getPlaylists().find(p => p.id === shareBtn.dataset.plShare);
    if (!pl) return;
    const url = `${location.origin}${location.pathname}?pl=${encodeSharedPlaylist(pl)}`;
    const done = (ok) => {
      shareBtn.innerHTML = ok ? `${icon('check')} コピーしました` : 'コピーできません';
      setTimeout(() => { shareBtn.innerHTML = `${icon('link')} リンクを共有`; }, 1600);
    };
    navigator.clipboard?.writeText(url).then(() => done(true)).catch(() => {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        done(ok);
      } catch (_) { done(false); }
    });
    return;
  }
  // プレイリスト削除
  const delBtn = e.target.closest('[data-pl-del]');
  if (delBtn) {
    const id = delBtn.dataset.plDel;
    const pl = getPlaylists().find(p => p.id === id);
    if (pl && confirm(`「${pl.name}」を削除しますか？`)) {
      deletePlaylist(id);
      rerender();
    }
    return;
  }
  // 配信削除
  const rmBtn = e.target.closest('[data-pl-rm-stream]');
  if (rmBtn) {
    const [plId, skey] = rmBtn.dataset.plRmStream.split('|:|');
    removeStreamFromPlaylist(plId, skey);
    rerender();
    return;
  }
  // 再生（プレイリスト内の配信）→ マイリストをキューとしてビューワーで再生
  const playBtn = e.target.closest('[data-pl-play-stream]');
  if (playBtn) {
    const row = playBtn.closest('.pl-stream-row');
    if (row && _playMyListFromRow(row, allStreams)) return;
    const skey = playBtn.dataset.plPlayStream;
    const found = allStreams.find(s => streamKey(s) === skey);
    if (found?.url) window.__openStreamViewer?.(found);
    return;
  }
  // 再生（プレイリスト内の音楽動画）→ 同上
  const playMvBtn = e.target.closest('[data-play-music-pl]');
  if (playMvBtn) {
    const row = playMvBtn.closest('.pl-stream-row');
    if (row && _playMyListFromRow(row, allStreams)) return;
    if (getVideos().length) {
      const idx = Number(playMvBtn.dataset.playMusicPl);
      import('../../music-player.js').then(m => m.playMusicQueue(getVideos(), idx));
    }
    return;
  }
  // プレイリスト名変更
  const nameEl = e.target.closest('[data-pl-rename]');
  if (nameEl) {
    const id = nameEl.dataset.plRename;
    const pl = getPlaylists().find(p => p.id === id);
    if (!pl) return;
    const newName = prompt('プレイリスト名', pl.name)?.trim();
    if (newName) {
      const lists = getPlaylists();
      const target = lists.find(p => p.id === id);
      if (target) { target.name = newName; savePlaylists(lists); rerender(); }
    }
    return;
  }

  // YouTubeで連続再生
  const ytShareBtn = e.target.closest('[data-pl-yt-share]');
  if (ytShareBtn) {
    const plId = ytShareBtn.dataset.plYtShare;
    const pl = getPlaylists().find(p => p.id === plId);
    if (!pl) return;
    _openYouTubePlaylist(_playlistVideoIds(pl, allStreams));
    return;
  }
}

function _promptCreate(rerender) {
  const name = prompt('プレイリスト名を入力してください')?.trim();
  if (!name) return;
  createPlaylist(name);
  rerender();
}
