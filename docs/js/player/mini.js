/**
 * @module player/mini
 * @description ミニプレイヤー（ドック中のビューワー・インライン再生）と、埋め込みパネルの出し入れ。
 */

import { state } from '../store.js';
import { $, $$, fmtDate, youtubeVideoId } from '../utils.js';
import { icon } from '../icons.js';
import { sv, actions, isDocked } from './state.js';
import {
  loadYtApi, onYtReady, loadMusicPlayerModule, isResponsivePlaybackDisabled, youtubeExternalUrl,
  storedVol, applyVol, bindVolume,
} from './yt.js';
import { svUpdateUrl, saveWatchEntryThrottled, currentTime } from './history-share.js';
import { stopEndedWatch } from './queue.js';

// ─── 埋め込みパネル ──────────────────────────────────────────────────────────

/** 埋め込みプレイヤーパネルを表示（タブバーの active はリセット） */
export function showPlayerPanel() {
  // ビューワー内で別の動画へ移った場合は、最初に開いた時の戻り先を保つ
  if (state.activeTab !== 'player') sv.prevTab = state.activeTab || 'timeline';
  state.activeTab = 'player';
  $$('.tab-btn').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-selected', 'false');
  });
  $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'panel-player'));
  document.body.dataset.activeTab = 'player'; // 集中表示（ヒーロー/タブを隠す）
  document.body.classList.add('nav-top'); // 動画ビュアーは上部横並びナビ
}

/** 前のタブに戻る */
export function hidePlayerPanel() {
  const opts = sv.pendingTabOptions;
  sv.pendingTabOptions = {};
  actions.activateTab(sv.prevTab || 'timeline', opts);
}

// ─── ミニプレイヤー 進捗バー ──────────────────────────────────────────────────

function _miniStopProgress() {
  if (sv.miniProgressInterval) { clearInterval(sv.miniProgressInterval); sv.miniProgressInterval = null; }
}

function _miniStartProgress() {
  _miniStopProgress();
  sv.miniProgressInterval = setInterval(() => {
    _syncMiniPos(); // ミニ化中の座標ずれを常時補正（非ミニ化時は no-op）
    if (!sv.miniPlayer) return;
    try {
      const dur = sv.miniPlayer.getDuration?.() || 0;
      const cur = sv.miniPlayer.getCurrentTime?.() || 0;
      if (sv.lastStream) saveWatchEntryThrottled(sv.lastStream, cur); // 視聴履歴
      const pct = dur > 0 ? Math.min((cur / dur) * 100, 100) : 0;
      const fill = $('#yt-mini-progress-fill');
      if (fill) fill.style.width = `${pct}%`;
      const st = sv.miniPlayer.getPlayerState?.();
      const isPlaying = st === window.YT?.PlayerState?.PLAYING;
      const playBtn = $('#yt-mini-play');
      if (playBtn) playBtn.setAttribute('data-playing', isPlaying ? '1' : '0');
    } catch (_) {}
  }, 400);
}

export function miniDestroyPlayer() {
  _miniStopProgress();
  if (sv.miniPlayer) { try { sv.miniPlayer.destroy(); } catch (_) {} sv.miniPlayer = null; }
  const container = $('#yt-player-container');
  if (container) container.innerHTML = '';
}

// ─── ミニプレイヤー 復帰 ─────────────────────────────────────────────────────

function _miniResumeAt() {
  if (sv.miniPlayer?.getCurrentTime) {
    try { return sv.miniPlayer.getCurrentTime(); } catch (_) {}
  }
  return Math.max(0, sv.miniStartAt + (Date.now() - sv.miniStartWallTime) / 1000);
}

// ─── ストリームビューワーのミニ化 ────────────────────────────────────────────
// iframe を作り直すと読み込み+バッファで数秒のラグが出るため、プレイヤーは
// 破棄せず CSS でミニパネルの動画エリア位置に固定表示する（全画面と同じ
// DOM 非移動テクニック）。音声・映像ともに一切途切れない。

/** ミニ化中の動画ラップをミニパネルの動画エリアに重ねる（座標同期） */
function _syncMiniPos() {
  const viewer = $('#stream-viewer');
  if (!isDocked(viewer)) return;
  const wrap = $('#sv-player-wrap');
  const target = viewer.classList.contains('sv-music-minified')
    ? document.querySelector('#music-bar .mbar-video-wrap')
    : document.querySelector('#yt-player-panel .yt-mini-video-wrap');
  if (!wrap || !target) return;
  const r = target.getBoundingClientRect();
  wrap.style.left = `${r.left}px`;
  wrap.style.top = `${r.top}px`;
  wrap.style.width = `${r.width}px`;
  wrap.style.height = `${r.height}px`;
}

/** ドック直後はタブ切替のリフローやアニメーションで座標がずれるため多段同期する */
function _syncMiniPosSoon() {
  _syncMiniPos();
  requestAnimationFrame(_syncMiniPos);
  setTimeout(_syncMiniPos, 120);
  setTimeout(_syncMiniPos, 400);
}

/** ドック表示を解いて、ビューワーの動画ラップを元の位置へ戻す */
function _undock(viewer) {
  window.removeEventListener('resize', _syncMiniPos);
  viewer.classList.remove('sv-minified', 'sv-music-minified');
  document.body.classList.remove('has-sv-mini', 'has-sv-music');
  const wrap = $('#sv-player-wrap');
  if (wrap) wrap.style.cssText = '';
}

/** ビューワー → ミニ化（プレイヤーをそのままミニ側コントロールに引き継ぐ） */
export function svMinify() {
  const viewer = $('#stream-viewer');
  const stream = viewer?._currentStream;
  if (!viewer || !stream || !sv.player) return false;
  initMiniPlayer();
  const panel = $('#yt-player-panel');
  if (!panel) return false;

  sv.lastStream = stream;
  try { sv.miniStartAt = Math.floor(sv.player.getCurrentTime?.() ?? 0); } catch (_) { sv.miniStartAt = 0; }
  sv.miniStartWallTime = Date.now();

  const titleEl = $('#yt-mini-title');
  if (titleEl) titleEl.textContent = stream.title || '';
  const hintEl = $('#yt-mini-hint');
  if (hintEl) hintEl.textContent = '▲ タップして配信ビューワーへ戻る';
  panel.classList.add('has-stream');
  panel.hidden = false;

  // プレイヤーインスタンスごと引き継ぐ（iframe は DOM 移動しない＝リロードなし）
  sv.miniPlayer = sv.player;
  sv.player = null;

  viewer.classList.add('sv-minified');
  document.body.classList.add('has-sv-mini');
  document.body.style.overflow = '';

  hidePlayerPanel();
  svUpdateUrl();

  _syncMiniPosSoon();
  window.addEventListener('resize', _syncMiniPos);
  _miniStartProgress();
  try {
    const st = sv.miniPlayer.getPlayerState?.();
    $('#yt-mini-play')?.setAttribute('data-playing', st === window.YT?.PlayerState?.PLAYING ? '1' : '0');
  } catch (_) {}
  applyVol($('#yt-mini-vol-slider'), $('#yt-mini-vol-btn'), null, storedVol());
  return true;
}

/** ドック中のプレイヤーをビューワーへ戻す（リロードなし） */
function _returnToViewer(viewer) {
  _undock(viewer);
  _miniStopProgress();
  sv.player = sv.miniPlayer;
  sv.miniPlayer = null;
  const panel = $('#yt-player-panel');
  if (panel) panel.hidden = true;
  showPlayerPanel();
  svUpdateUrl();
  setTimeout(() => { viewer.focus({ preventScroll: true }); }, 50);
  return true;
}

/** ミニ化 → ビューワー復帰 */
export function svUnminify() {
  const viewer = $('#stream-viewer');
  if (!viewer?.classList.contains('sv-minified')) return false;
  return _returnToViewer(viewer);
}

export function svRestoreFromMusicBar() {
  const viewer = $('#stream-viewer');
  if (!viewer?.classList.contains('sv-music-minified')) return false;
  return _returnToViewer(viewer);
}

/** ドック中のビューワーを完全に破棄する */
function _discardDocked(viewer) {
  stopEndedWatch();
  ++sv.gen;
  _undock(viewer);
  viewer.hidden = true;
  viewer._currentStream = null;
  const wrap = $('#sv-player-wrap');
  if (wrap) wrap.innerHTML = '';
  miniDestroyPlayer();
  const panel = $('#yt-player-panel');
  if (panel) panel.hidden = true;
  sv.lastStream = null;
  svUpdateUrl();
  return true;
}

function _svDiscardMusicBar() {
  const viewer = $('#stream-viewer');
  if (!viewer?.classList.contains('sv-music-minified')) return false;
  return _discardDocked(viewer);
}

/** ミニ化状態を完全破棄（別動画を開く・ミニを閉じる時） */
export function svDiscardMini() {
  const viewer = $('#stream-viewer');
  if (!isDocked(viewer)) return false;
  return _discardDocked(viewer);
}

/** ビューワー → 音楽プレイヤーバーへ移動（現在位置を引き継ぐ） */
export function svMoveToMusicBar() {
  const viewer = $('#stream-viewer');
  const stream = viewer?._currentStream;
  if (!viewer || viewer.hidden || !stream?.url) return;
  const t = currentTime();
  const musicTrack = {
    ...stream,
    title: stream.title || (stream.isMv ? '動画' : '歌枠'),
    type: stream.isMv ? (stream.type || 'original') : 'stream',
    sub: stream.isMv
      ? (stream.originalArtist || stream.character || stream.sub || '')
      : `${fmtDate(stream.date)} 第${stream.index}枠`,
    _stream: stream,
  };

  if (!sv.player) {
    loadMusicPlayerModule()
      .then(m => m.playMusicBarVideo?.(musicTrack, t))
      .catch(() => {});
    return;
  }

  try { sv.miniStartAt = Math.floor(sv.player.getCurrentTime?.() ?? t); } catch (_) { sv.miniStartAt = t; }
  sv.miniStartWallTime = Date.now();
  sv.miniPlayer = sv.player;
  sv.player = null;
  sv.lastStream = null;
  sv.fullscreen = false;
  viewer.classList.remove('sv-fullscreen', 'sv-minified');
  viewer.classList.add('sv-music-minified');
  document.body.classList.remove('has-sv-fullscreen', 'has-sv-mini');
  document.body.classList.add('has-sv-music');
  document.body.style.overflow = '';
  viewer.hidden = false;

  const panel = $('#yt-player-panel');
  if (panel) panel.hidden = true;
  hidePlayerPanel();
  svUpdateUrl();
  _syncMiniPosSoon();
  window.addEventListener('resize', _syncMiniPos);
  _miniStartProgress();

  loadMusicPlayerModule()
    .then(m => {
      m.adoptExternalPlayer?.(musicTrack, sv.miniPlayer, {
        restore: svRestoreFromMusicBar,
        close: _svDiscardMusicBar,
      });
      _syncMiniPosSoon();
    })
    .catch(() => {});
}

/** yt-player-panel にドック中、またはインライン再生中のミニプレイヤーを閉じる */
export function closeStreamMiniPlayer() {
  const viewer = $('#stream-viewer');
  if (isDocked(viewer)) { svDiscardMini(); return true; }
  const panel = $('#yt-player-panel');
  if (panel && !panel.hidden) {
    panel.hidden = true;
    miniDestroyPlayer();
    sv.lastStream = null;
    return true;
  }
  return false;
}

// ─── インライン再生 ───────────────────────────────────────────────────────────

export function playYouTubeInline(url, startAt = 0, streamTitle = '') {
  const id = youtubeVideoId(url);
  if (!id) return;
  if (isResponsivePlaybackDisabled()) {
    window.open(youtubeExternalUrl(url, startAt), '_blank', 'noopener');
    return;
  }

  // 埋め込みモードでビューワーが開いていたら、ミニプレイヤーへの引き継ぎなしで閉じる
  {
    const svViewer = $('#stream-viewer');
    if (svViewer && !svViewer.hidden && !sv.fullscreen) {
      if (isDocked(svViewer)) {
        svDiscardMini();
      } else {
        ++sv.gen;
        svViewer.hidden = true;
        svViewer._currentStream = null;
        sv.player = null;
        const wrap = $('#sv-player-wrap');
        if (wrap) wrap.innerHTML = '';
        document.body.style.overflow = '';
        sv.lastStream = null;
        sv.pendingTabOptions = {};
        hidePlayerPanel();
        svUpdateUrl();
      }
    }
  }

  loadYtApi();
  initMiniPlayer();
  const container = $('#yt-player-container');
  const panel = $('#yt-player-panel');
  if (!container || !panel) return;

  // 前のミニプレイヤーを破棄
  miniDestroyPlayer();

  // UI 更新
  const titleEl = $('#yt-mini-title');
  if (titleEl) titleEl.textContent = streamTitle || 'インライン再生';
  const hintEl = $('#yt-mini-hint');
  if (hintEl) hintEl.textContent = sv.lastStream ? '▲ タップして配信ビューワーへ戻る' : '';
  panel.classList.toggle('has-stream', !!sv.lastStream);
  panel.hidden = false;

  // YT.Player を生成（API 準備完了後）
  onYtReady(() => {
    const playerDiv = document.createElement('div');
    container.appendChild(playerDiv);
    try {
      sv.miniPlayer = new window.YT.Player(playerDiv, {
        videoId: id,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          controls: 0,
          disablekb: 1,
          modestbranding: 1,
          ...(startAt > 0 ? { start: Math.floor(startAt) } : {}),
        },
        events: {
          onReady: (event) => {
            const v = storedVol();
            try { event.target.setVolume(v); } catch (_) {}
            applyVol($('#yt-mini-vol-slider'), $('#yt-mini-vol-btn'), null, v);
            if (startAt > 5) { try { event.target.seekTo(startAt, true); } catch (_) {} }
            _miniStartProgress();
          },
          onStateChange: (event) => {
            const isPlaying = event.data === window.YT.PlayerState.PLAYING;
            const playBtn = $('#yt-mini-play');
            if (playBtn) playBtn.setAttribute('data-playing', isPlaying ? '1' : '0');
          },
        },
      });
    } catch (_) {
      // フォールバック: iframe
      const startParam = startAt > 0 ? `&start=${Math.floor(startAt)}` : '';
      container.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1${startParam}" frameborder="0" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture"></iframe>`;
    }
  });
}

export function initMiniPlayer() {
  if ($('#yt-player-panel')) return;
  const panel = document.createElement('div');
  panel.id = 'yt-player-panel';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="yt-mini-video-wrap">
      <div id="yt-player-container"></div>
    </div>
    <div class="yt-mini-progress-wrap">
      <div class="yt-mini-progress-bar" id="yt-mini-progress-bar" title="クリックでシーク">
        <div class="yt-mini-progress-fill" id="yt-mini-progress-fill"></div>
      </div>
    </div>
    <div class="yt-mini-bar">
      <button class="yt-mini-play-btn" id="yt-mini-play" type="button" data-playing="0" aria-label="再生/停止"></button>
      <button class="yt-mini-info yt-mini-restore" id="yt-mini-restore" type="button" aria-label="配信ビューワーへ戻る">
        <span class="yt-mini-stream-title" id="yt-mini-title">インライン再生</span>
        <span class="yt-mini-hint" id="yt-mini-hint"></span>
      </button>
      <div class="yt-mini-vol-wrap">
        <button class="vol-btn" id="yt-mini-vol-btn" type="button" aria-label="音量">${icon('volume')}</button>
        <input class="vol-slider" id="yt-mini-vol-slider" type="range" min="0" max="100" value="100" aria-label="音量">
      </div>
      <button id="yt-player-close" type="button" class="yt-mini-close-btn" aria-label="閉じる">${icon('close')}</button>
    </div>
  `;
  document.body.appendChild(panel);

  // 閉じる
  $('#yt-player-close').addEventListener('click', () => {
    panel.hidden = true;
    if (svDiscardMini()) return;
    miniDestroyPlayer();
    sv.lastStream = null;
  });

  // 再生 / 停止トグル
  $('#yt-mini-play').addEventListener('click', () => {
    if (!sv.miniPlayer) return;
    try {
      const st = sv.miniPlayer.getPlayerState?.();
      if (st === window.YT?.PlayerState?.PLAYING) { sv.miniPlayer.pauseVideo(); }
      else { sv.miniPlayer.playVideo(); }
    } catch (_) {}
  });

  // タイトルバークリック → 配信ビューワーへ戻る
  $('#yt-mini-restore').addEventListener('click', () => {
    if (svUnminify()) return; // ミニ化中 → そのまま復帰（リロードなし）
    if (!sv.lastStream) return;
    actions.openStreamViewer(sv.lastStream, _miniResumeAt());
  });

  // プログレスバークリック → シーク
  $('#yt-mini-progress-bar').addEventListener('click', (e) => {
    if (!sv.miniPlayer) return;
    const bar = e.currentTarget;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    try {
      const dur = sv.miniPlayer.getDuration?.() || 0;
      if (dur > 0) sv.miniPlayer.seekTo(pct * dur, true);
    } catch (_) {}
  });

  // 音量
  bindVolume($('#yt-mini-vol-slider'), $('#yt-mini-vol-btn'), () => sv.miniPlayer);
}
