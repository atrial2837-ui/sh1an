/**
 * @module app/shortcuts
 * @description キーボードショートカット。
 *
 *   /  または Ctrl+K / Cmd+K → グローバル検索を開く
 *   T                         → テーマ切替
 *   ?                         → ヘルプモーダルを開く
 *   Space / ← →               → ビューワーの再生停止・10秒シーク
 *   Esc                       → 一番手前の1つだけを閉じる
 */

import { $ } from '../utils.js';
import { cycleTheme } from '../theme.js';
import { openSearchPalette, closeSearchPalette, isSearchPaletteOpen } from '../views/search-palette.js';
import { closeDialog } from '../modals/common.js';
import { sv, isDocked } from '../player/state.js';
import { togglePlayback, loadedMusicPlayer } from '../player/yt.js';
import { closeStreamViewer } from '../player/viewer.js';
import { closeTopPopup, openHelp } from './shell.js';

const isFormField = (el) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName);

/** 一番手前にあるものを1つ閉じる。閉じた場合 true */
function closeTopLayer(target) {
  if (closeDialog($('#sv-share-modal')) || closeDialog($('#sv-bulk-modal'))) return true;

  // 検索パレット
  if (isSearchPaletteOpen()) { closeSearchPalette(); return true; }

  // 曲詳細 → チャンネル情報 → ヘルプ
  if (['#song-modal', '#ch-modal', '#help-modal'].some(sel => closeDialog($(sel)))) return true;

  // 音楽プレイヤーのキュー、各メニュー
  const music = loadedMusicPlayer();
  if (music?.closeQueuePopup()) return true;
  if (closeTopPopup()) return true;

  // 配信ビューワー（全画面 or プレイヤーパネル表示中）
  const viewer = $('#stream-viewer');
  if (viewer && !viewer.hidden && (sv.fullscreen || $('#panel-player.active'))) {
    closeStreamViewer();
    return true;
  }

  // 曲リスト検索クリア
  const searchEl = $('#songs-search');
  if (searchEl && target === searchEl && searchEl.value) {
    searchEl.value = '';
    searchEl.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  // 音楽バー（入力中は入力欄側の Esc を優先し、ビューワーがある間は閉じない）
  if (!isFormField(target) && (!viewer || viewer.hidden) && $('#music-bar')?.hidden === false) {
    music?.closeMusicPlayer();
    return true;
  }
  return false;
}

export function initShortcuts() {
  // Esc は capture で先取りし、他の Esc 処理が同時に動かないようにする
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.metaKey || e.ctrlKey || e.isComposing) return;
    // プレイリスト追加モーダルは views/playlists.js 側が閉じる
    const playlistModal = $('#pl-add-modal');
    if (playlistModal && !playlistModal.hidden) return;
    if (!closeTopLayer(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true });

  document.addEventListener('keydown', (e) => {
    const inInput = isFormField(document.activeElement);

    // ── ビューワー再生操作: Space 再生/停止、←→ 10秒シーク ──
    if (!inInput && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const viewer = $('#stream-viewer');
      const viewerActive = viewer && !viewer.hidden && !isDocked(viewer)
        && $('#sv-share-modal')?.hidden !== false
        && sv.player;
      if (viewerActive) {
        if (e.key === ' ') {
          // ボタンやリンクにフォーカスがある時は、その操作を優先する
          if (document.activeElement?.closest?.('button, a, summary, [role="button"]')) return;
          e.preventDefault();
          togglePlayback(sv.player);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          try {
            const cur = sv.player.getCurrentTime?.() ?? 0;
            const next = Math.max(0, cur + (e.key === 'ArrowRight' ? 10 : -10));
            sv.player.seekTo(next, true);
          } catch (_) {}
          return;
        }
      }
    }

    // グローバル検索を開く: / (非入力中) または Ctrl+K / Cmd+K
    const openSearch =
      (e.key === '/' && !inInput && !e.metaKey && !e.ctrlKey) ||
      (e.key === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey);
    if (openSearch) {
      e.preventDefault();
      openSearchPalette();
      return;
    }

    // テーマ切替: T
    if (e.key === 't' && !inInput && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      cycleTheme();
      return;
    }

    // ヘルプ: ?
    if (e.key === '?' && !inInput && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      openHelp();
    }
  });
}
