/**
 * @module player/yt
 * @description YouTube IFrame API・音楽プレイヤーモジュールの読み込みと、再生まわりの小さな共通処理。
 */

import { $$, youtubeVideoId } from '../utils.js';
import { icon } from '../icons.js';
import { sv } from './state.js';

export function isResponsivePlaybackDisabled() {
  return window.matchMedia('(max-width: 700px)').matches;
}

export function youtubeExternalUrl(url, startAt = 0) {
  const raw = String(url || '');
  const id = youtubeVideoId(raw);
  if (!id) return raw;
  const t = Math.max(0, Math.floor(Number(startAt) || 0));
  return `https://www.youtube.com/watch?v=${id}${t > 0 ? `&t=${t}s` : ''}`;
}

export function youtubeThumbTiny(url) {
  const id = youtubeVideoId(url);
  return id ? `https://i.ytimg.com/vi/${id}/default.jpg` : '';
}

// ─── YouTube IFrame API ───────────────────────────────────────────────────────

let _ytApiReady = false;
const _ytApiQueue = [];
let _musicPlayerModulePromise = null;
let _musicPlayer = null; // 読み込み済みの music-player モジュール

window.onYouTubeIframeAPIReady = () => {
  _ytApiReady = true;
  _ytApiQueue.splice(0).forEach(fn => fn());
  // 音楽プレイヤーモジュールに YT API 準備完了を通知
  if (_musicPlayerModulePromise) {
    loadMusicPlayerModule({ init: false }).then(m => m.notifyYtReady()).catch(() => {});
  }
};

export function loadMusicPlayerModule(options = {}) {
  const shouldInit = options.init !== false;
  if (!_musicPlayerModulePromise) {
    _musicPlayerModulePromise = import('../music-player.js')
      .then(m => {
        m.setApiLoader?.(loadYtApi);
        _musicPlayer = m;
        return m;
      });
  }
  return _musicPlayerModulePromise.then(m => {
    if (shouldInit) m.initMusicPlayer?.();
    return m;
  });
}

/** 音楽プレイヤーをまだ読み込んでいなければ null */
export const loadedMusicPlayer = () => _musicPlayer;
export const isMusicPlayerRequested = () => !!_musicPlayerModulePromise;

export function loadYtApi() {
  if (document.getElementById('yt-iframe-api-script')) return;
  const s = document.createElement('script');
  s.id = 'yt-iframe-api-script';
  s.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(s);
}

export function onYtReady(fn) {
  if (_ytApiReady && window.YT?.Player) { fn(); return; }
  _ytApiQueue.push(fn);
}

// ─── 音量 ─────────────────────────────────────────────────────────────────────

export const storedVol = () => Math.max(0, Math.min(100, parseInt(localStorage.getItem('kanaVol') ?? '100') || 100));
export const saveVol   = v  => localStorage.setItem('kanaVol', String(v));
export const volIcon   = () => icon('volume');

export function applyVol(slider, btn, player, v) {
  if (slider) { slider.value = v; slider.style.setProperty('--pct', `${v}%`); }
  if (btn) btn.innerHTML = volIcon(v);
  if (player) try { player.setVolume(v); } catch (_) {}
}

/** 音量スライダーとミュートボタンを、player() が返すプレイヤーにつなぐ */
export function bindVolume(slider, btn, player) {
  if (slider) {
    const v0 = storedVol();
    slider.value = v0;
    slider.style.setProperty('--pct', `${v0}%`);
    if (btn) btn.innerHTML = volIcon(v0);
    slider.addEventListener('input', e => {
      const v = parseInt(e.target.value);
      e.target.style.setProperty('--pct', `${v}%`);
      saveVol(v);
      if (btn) btn.innerHTML = volIcon(v);
      const p = player();
      if (p) try { p.setVolume(v); } catch (_) {}
    });
  }
  if (btn) {
    let preMute = 80;
    btn.addEventListener('click', () => {
      if (!slider) return;
      const cur = parseInt(slider.value);
      const newV = cur > 0 ? 0 : (preMute || 80);
      if (cur > 0) preMute = cur;
      applyVol(slider, btn, player(), newV);
      saveVol(newV);
    });
  }
}

// ─── 再生 / 一時停止 ─────────────────────────────────────────────────────────

export function togglePlayback(player = sv.player || sv.miniPlayer) {
  if (!player) return;
  try {
    const stateCode = player.getPlayerState?.();
    if (stateCode === window.YT?.PlayerState?.PLAYING) player.pauseVideo?.();
    else player.playVideo?.();
  } catch (_) {}
}

export function updatePlayToggle(isPlaying) {
  $$('.sv-bp-control-btn[data-bp-action="toggle-play"], .sv-bp-control-btn[data-mv-action="toggle-play"]').forEach(btn => {
    btn.innerHTML = isPlaying ? icon('pause') : icon('play');
    btn.title = isPlaying ? '一時停止' : '再生';
    btn.setAttribute('aria-label', isPlaying ? '一時停止' : '再生');
    btn.setAttribute('aria-pressed', String(isPlaying));
  });
}
