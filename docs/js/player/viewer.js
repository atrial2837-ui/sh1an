/**
 * @module player/viewer
 * @description 配信ビューワー本体（生成・開く・閉じる・全画面）。
 */

import { $, escapeHtml, fmtDate, youtubeVideoId } from '../utils.js';
import { icon } from '../icons.js';
import { sv, isDocked } from './state.js';
import {
  loadYtApi, onYtReady, loadMusicPlayerModule, isMusicPlayerRequested, isResponsivePlaybackDisabled,
  youtubeExternalUrl, storedVol, applyVol, bindVolume, updatePlayToggle,
} from './yt.js';
import { svUpdateUrl, openShareModal } from './history-share.js';
import {
  showPlayerPanel, hidePlayerPanel, playYouTubeInline, miniDestroyPlayer,
  svMinify, svUnminify, svRestoreFromMusicBar, svDiscardMini, svMoveToMusicBar,
} from './mini.js';
import {
  refreshSetlist, loadCommunityTs, setSetlistCollapsed, applySetlistCollapsed, showBulkProposeModal,
} from './setlist.js';
import { handleEnded, startEndedWatch, stopEndedWatch } from './queue.js';
import { isVerticalStream, renderBelowPlayer, renderBelowPlayerMv, openRelatedFromClick } from './below.js';

export function initStreamViewer() {
  if ($('#stream-viewer')) return;
  const panel = $('#panel-player');
  if (!panel) return;
  const el = document.createElement('div');
  el.id = 'stream-viewer';
  el.hidden = true;
  el.setAttribute('aria-label', '配信プレイヤー');
  // 開いた直後のフォーカス先。ボタンに置くと Space がそのボタンの操作になるため、本体で受ける
  el.tabIndex = -1;
  el.style.outline = 'none';
  el.innerHTML = `
    <div class="sv-container">
      <div class="sv-header">
        <button class="sv-close-btn" id="sv-close" type="button" title="ミニプレイヤーで再生を続けながら戻ります（Esc）">
          ← <span class="sv-close-label">戻る</span><span class="sv-esc-hint">Esc</span>
        </button>
        <div class="sv-title-area">
          <nav class="sv-breadcrumb" aria-label="現在地">
            <button class="sv-bc-btn" type="button" data-bc-tab="dashboard">ホーム</button>
            <span class="sv-bc-sep" aria-hidden="true">/</span>
            <button class="sv-bc-btn" type="button" data-bc-tab="timeline">タイムライン</button>
            <span class="sv-bc-sep" aria-hidden="true">/</span>
            <span class="sv-bc-current" id="sv-bc-title"></span>
          </nav>
          <div class="sv-stream-meta" id="sv-stream-meta"></div>
        </div>
        <button class="sv-fullscreen-btn" id="sv-fullscreen-btn" type="button"
          title="大画面で再生" aria-pressed="false">${icon('external')}</button>
        <div class="sv-volume-wrap">
          <button class="vol-btn" id="sv-vol-btn" type="button" aria-label="音量">${icon('volume')}</button>
          <input class="vol-slider" id="sv-vol-slider" type="range" min="0" max="100" value="100" aria-label="音量">
        </div>
        <button class="sv-music-btn" id="sv-music-btn" type="button" title="現在位置から音楽プレイヤーで聴く">
          <span class="sv-music-icon">${icon('music')}</span><span class="sv-music-label">音楽プレイヤーで聴く</span>
        </button>
        <button class="sv-share-btn" id="sv-share-btn" type="button" title="この動画の共有リンクをコピー">
          <span class="sv-share-icon">${icon('link')}</span><span class="sv-share-label">共有</span>
        </button>
        <a class="sv-yt-link" id="sv-yt-link" href="#" target="_blank" rel="noopener" title="YouTubeで開く">
          <span class="sv-yt-icon">${icon('external')}</span><span class="sv-yt-label">YouTubeで開く</span>
        </a>
      </div>
      <div class="sv-body">
        <div class="sv-player-section">
          <div class="sv-player-wrap" id="sv-player-wrap">
            <div class="sv-player-loading">読み込み中…</div>
          </div>
          <div class="sv-below-player" id="sv-below-player"></div>
        </div>
        <div class="sv-panel">
          <div class="sv-panel-head">
            <span>セットリスト</span>
            <div class="sv-panel-head-right">
              <button class="sv-setlist-toggle" id="sv-setlist-toggle" type="button" aria-expanded="true">畳む</button>
              <button class="sv-cts-bulk-btn" id="sv-cts-bulk-btn" type="button" hidden>修正申請</button>
              <span class="sv-song-count" id="sv-song-count"></span>
            </div>
          </div>
      <div class="sv-panel-hint">${icon('time')} 時刻バッジをタップで移動 ／ ズレは「修正申請」から</div>
          <div class="sv-setlist" id="sv-setlist"></div>
          <div class="sv-side-related" id="sv-side-related"></div>
        </div>
      </div>
    </div>
  `;
  panel.appendChild(el);

  $('#sv-close').addEventListener('click', () => closeStreamViewer());

  $('#sv-share-btn').addEventListener('click', openShareModal);
  $('#sv-music-btn').addEventListener('click', svMoveToMusicBar);

  // 全画面ボタン
  $('#sv-fullscreen-btn').addEventListener('click', enterStreamFullscreen);
  $('#sv-setlist-toggle')?.addEventListener('click', () => setSetlistCollapsed(!sv.setlistCollapsed));
  $('#sv-side-related')?.addEventListener('click', openRelatedFromClick);

  // 音量
  bindVolume($('#sv-vol-slider'), $('#sv-vol-btn'), () => sv.player);

  // パンくずナビゲーション
  el.querySelectorAll('[data-bc-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      sv.prevTab = btn.dataset.bcTab;
      closeStreamViewer();
    });
  });

  // 個人メモ用の一括インポートは廃止（タイムスタンプは管理者登録＋修正申請のみ）。
  $('#sv-cts-bulk-btn').addEventListener('click', () => {
    const stream = el._currentStream;
    if (stream) showBulkProposeModal(stream);
  });

  $('#sv-setlist').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="seek"]');
    if (!btn || !el._currentStream) return;
    // 公式（承認済み）タイムスタンプへ移動
    const sec = Number(btn.dataset.seconds);
    if (!isNaN(sec) && sv.player?.seekTo) {
      sv.player.seekTo(sec, true);
      try { sv.player.playVideo(); } catch (_) {}
    }
  });
}

/** 埋め込み → 全画面に切り替え
 *  DOM を移動すると iframe がリロードされ再生位置がリセットされるため、
 *  DOM は動かさず body クラスで .container の stacking context を解除して
 *  position:fixed が root レベルで機能するようにする */
function enterStreamFullscreen() {
  sv.fullscreen = true;
  const viewer = $('#stream-viewer');
  if (!viewer) return;
  viewer.classList.add('sv-fullscreen');
  document.body.classList.add('has-sv-fullscreen');
  document.body.style.overflow = 'hidden';
  const closeBtn = $('#sv-close');
  if (closeBtn) closeBtn.title = '通常表示に戻る（Esc）';
  const fsBtn = $('#sv-fullscreen-btn');
  if (fsBtn) fsBtn.setAttribute('aria-pressed', 'true');
}

export function openStreamViewer(stream, resumeAt = 0) {
  if (!stream?.url) return;
  const id = youtubeVideoId(stream.url);
  if (!id) { playYouTubeInline(stream.url); return; }
  if (isResponsivePlaybackDisabled()) {
    window.open(youtubeExternalUrl(stream.url, resumeAt), '_blank', 'noopener');
    return;
  }

  initStreamViewer();
  loadYtApi();
  stopEndedWatch();

  // キュー外から動画を開いた場合はマイリストキューを解除
  if (!sv.queueNavigating) sv.listQueue = null;

  // 退避中で同じ動画 → そのまま復帰（リロードなし）
  const curViewer = $('#stream-viewer');
  if (isDocked(curViewer)) {
    if (curViewer._currentStream?.url === stream.url) {
      if (!svUnminify() && !window.__restoreMusicExternalPlayer?.()) svRestoreFromMusicBar();
      if (resumeAt > 0) {
        try { sv.player?.seekTo(Math.floor(resumeAt), true); sv.player?.playVideo(); } catch (_) {}
      }
      // 復帰したプレイヤーの監視を再開する
      startEndedWatch(sv.gen, curViewer);
      return;
    }
    svDiscardMini(); // 別の動画 → 退避中のプレイヤーを破棄して通常オープン
  }

  const musicHandoff = window.__takeOverMusicPlayerVideo?.(stream.url) || null;
  if (!musicHandoff) {
    // 同一動画の2プレイヤー競合で再生が壊れるのを防ぐ。
    if (isMusicPlayerRequested()) {
      loadMusicPlayerModule({ init: false }).then(m => (m.releaseMusicPlayerVideo || m.pauseMusicPlayer)()).catch(() => {});
    }
  }

  // ミニプレイヤーが表示中なら即時破棄（同一ページで2プレイヤー競合を防ぐ）
  const miniPanel = $('#yt-player-panel');
  if (miniPanel && !miniPanel.hidden) {
    try { sv.miniPlayer?.pauseVideo(); } catch (_) {}
    miniPanel.hidden = true;
    miniDestroyPlayer();
  }
  sv.lastStream = null;

  // 全画面中なら埋め込みに戻してから開く
  if (sv.fullscreen) {
    sv.fullscreen = false;
    const existingViewer = $('#stream-viewer');
    if (existingViewer) existingViewer.classList.remove('sv-fullscreen');
    document.body.classList.remove('has-sv-fullscreen');
    document.body.style.overflow = '';
  }

  // 埋め込みプレイヤーパネルを表示
  showPlayerPanel();

  const viewer = $('#stream-viewer');
  viewer.classList.remove('sv-fullscreen');
  viewer.classList.toggle('sv-mv-mode', !!stream.isMv);
  // 縦型配信/ショートはタイトル・URL から判定し、縦長プレイヤーで黒帯を抑える
  const _vertical = isVerticalStream(stream);
  viewer.classList.toggle('sv-portrait', _vertical);
  viewer._currentStream = stream;
  applySetlistCollapsed();
  const gen = ++sv.gen;

  // パンくずリンクを用途に合わせて切り替え（MV: プレイリスト / 配信: タイムライン）
  const bcBtns = viewer.querySelectorAll('[data-bc-tab]');
  if (bcBtns[1]) {
    if (stream.isMv) {
      bcBtns[1].dataset.bcTab = 'playlists';
      bcBtns[1].textContent = 'プレイリスト';
    } else {
      bcBtns[1].dataset.bcTab = 'timeline';
      bcBtns[1].textContent = 'タイムライン';
    }
  }

  // パンくずタイトルを更新
  const bcTitleEl = $('#sv-bc-title');
  if (bcTitleEl) bcTitleEl.textContent = stream.title || '配信';
  const metaEl = $('#sv-stream-meta');
  if (metaEl) metaEl.innerHTML = stream.isMv ? '' : `${fmtDate(stream.date)}　第${stream.index}枠　${icon('mic')} ${stream.songs.length}曲`;
  const ytLink = $('#sv-yt-link');
  if (ytLink) ytLink.href = stream.url;
  const songCount = $('#sv-song-count');
  if (songCount) songCount.textContent = stream.isMv ? '' : `${stream.songs.length}曲`;

  sv.communityTs = {};
  sv.curSongIdx = -1;
  if (stream.isMv) {
    // MV モード: セットリスト不要。プレイヤー下は関連歌枠+ほかの動画で埋める
    const setlist = $('#sv-setlist');
    if (setlist) setlist.innerHTML = '';
    const belowPlayer = $('#sv-below-player');
    if (belowPlayer) belowPlayer.innerHTML = '';
    const sideRelated = $('#sv-side-related');
    if (sideRelated) sideRelated.innerHTML = '';
    renderBelowPlayerMv(stream);
  } else {
    refreshSetlist(stream);
    loadCommunityTs(stream);
    renderBelowPlayer(stream);
  }

  viewer.hidden = false;
  document.body.style.overflow = ''; // 埋め込みモードではスクロールロックしない
  svUpdateUrl();
  // 集中表示: ヒーロー/タブは CSS で隠れるので、プレイヤーを画面上部に出す
  window.scrollTo({ top: 0, behavior: 'auto' });
  // フォーカス先: 埋め込み時はスクロールを引き起こさないよう遅延
  setTimeout(() => { viewer.focus({ preventScroll: true }); }, 50);

  sv.player = null;
  const wrap = $('#sv-player-wrap');
  wrap.innerHTML = '<div class="sv-player-loading">読み込み中…</div>';

  const startSec = Math.floor(resumeAt || musicHandoff?.currentTime || 0);

  if (musicHandoff?.player) {
    wrap.innerHTML = '';
    if (musicHandoff.iframe) {
      musicHandoff.iframe.style.width = '100%';
      musicHandoff.iframe.style.height = '100%';
      wrap.appendChild(musicHandoff.iframe);
    } else {
      wrap.innerHTML = `<div class="sv-player-loading">再生を引き継ぎました</div>`;
    }
    sv.player = musicHandoff.player;
    try {
      sv.player.setVolume?.(storedVol());
      if (startSec > 1) sv.player.seekTo?.(startSec, true);
      sv.player.playVideo?.();
    } catch (_) {}
    applyVol($('#sv-vol-slider'), $('#sv-vol-btn'), null, storedVol());
    updatePlayToggle(true);
    startEndedWatch(gen, viewer, { detectEnded: true });
    return;
  }

  onYtReady(() => {
    if (gen !== sv.gen || viewer.hidden) return;
    wrap.innerHTML = '';
    const playerDiv = document.createElement('div');
    wrap.appendChild(playerDiv);
    try {
      sv.player = new window.YT.Player(playerDiv, {
        videoId: id,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          origin: location.origin,
          rel: 0,
          modestbranding: 1,
          ...(startSec > 0 ? { start: startSec } : {}),
        },
        events: {
          onReady: (event) => {
            const v = storedVol();
            try { event.target.setVolume(v); } catch (_) {}
            applyVol($('#sv-vol-slider'), $('#sv-vol-btn'), null, v);
            try { event.target.setPlaybackQuality('hd1080'); } catch (_) {}
            try { event.target.setPlaybackQualityRange('hd720', 'hd1080'); } catch (_) {}
            if (startSec > 5) {
              try { event.target.seekTo(startSec, true); } catch (_) {}
            }
          },
          onStateChange: (event) => {
            if (gen !== sv.gen) return;
            updatePlayToggle(event.data === window.YT.PlayerState.PLAYING);
            if (event.data === window.YT.PlayerState.PLAYING) {
              try { event.target.setPlaybackQuality('hd1080'); } catch (_) {}
            }
            if (event.data === window.YT.PlayerState.ENDED) handleEnded(viewer);
          },
          onError: () => {
            if (gen !== sv.gen) return;
            wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${escapeHtml(id)}?autoplay=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}${startSec > 0 ? `&start=${startSec}` : ''}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
          },
        },
      });
      startEndedWatch(gen, viewer);
    } catch (_) {
      wrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${escapeHtml(id)}?autoplay=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}${startSec > 0 ? `&start=${startSec}` : ''}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    }
  });
}

export function closeStreamViewer() {
  const viewer = $('#stream-viewer');
  if (!viewer || viewer.hidden || isDocked(viewer)) return;

  // ── 全画面モードの場合 → 埋め込みに戻るだけ（ミニプレイヤーは起動しない）──
  if (sv.fullscreen) {
    sv.fullscreen = false;
    viewer.classList.remove('sv-fullscreen');
    document.body.classList.remove('has-sv-fullscreen');
    document.body.style.overflow = '';
    const closeBtn = $('#sv-close');
    if (closeBtn) closeBtn.title = 'ミニプレイヤーで再生を続けながら戻ります（Esc）';
    const fsBtn = $('#sv-fullscreen-btn');
    if (fsBtn) fsBtn.setAttribute('aria-pressed', 'false');
    return; // 動画はそのまま継続再生
  }

  // ── 埋め込み → ミニ化: 同じ iframe を CSS で縮小表示（リロードなし・ゼロラグ）──
  if (svMinify()) return;

  // プレイヤー未生成など → 通常クローズ
  ++sv.gen;
  viewer.hidden = true;
  viewer._currentStream = null;
  stopEndedWatch();
  sv.player = null;
  const wrap = $('#sv-player-wrap');
  if (wrap) wrap.innerHTML = '';
  document.body.style.overflow = '';
  hidePlayerPanel();
  svUpdateUrl();
}
