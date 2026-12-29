/**
 * @module main
 * @description 公開サイトの起動処理。各モジュールを初期化してつなぐ。
 */

import { initTheme } from './theme.js';
import { actions } from './player/state.js';
import { initStreamViewer, openStreamViewer } from './player/viewer.js';
import { initMiniPlayer, closeStreamMiniPlayer } from './player/mini.js';
import { playMyListInViewer, openMusicQueueInViewer } from './player/queue.js';
import { initSongModal } from './modals/song.js';
import { initChannelModal } from './modals/channel.js';
import { initRouter, init, activateTab, switchAudience, ensureFullData, syncActiveTabUi } from './app/router.js';
import {
  initHelpModal, initMobileMenu, initProfileMenu, initMobileTabNav, initPageTopToast, initWelcomeTip,
} from './app/shell.js';
import { initEvents } from './app/events.js';
import { initShortcuts } from './app/shortcuts.js';
import { state } from './store.js';
import { INITIAL_SEARCH } from './utils.js';

Object.assign(actions, {
  activateTab,
  ensureFullData,
  openStreamViewer,
});

// プレイリスト・音楽プレイヤーから呼べるようにグローバル公開
window.__openStreamViewer = openStreamViewer;
window.__closeStreamMiniPlayer = closeStreamMiniPlayer;
window.__playMyListInViewer = playMyListInViewer;
window.__openMusicQueueInViewer = openMusicQueueInViewer;

initTheme();
initRouter();
initEvents();
initHelpModal();
initChannelModal();
initMiniPlayer();
initStreamViewer();
initSongModal();
initMobileMenu();
initMobileTabNav({ activateTab });
initProfileMenu();
initPageTopToast();
initWelcomeTip();
initShortcuts();
syncActiveTabUi(state.activeTab || 'dashboard');

init().then(() => {
  // 共有されたセトリは配信者モードの画面にしか出ないので、開いた状態で見せる
  if (!state.data || !new URLSearchParams(INITIAL_SEARCH).has('setlist')) return;
  state.setlistExpanded = true;
  switchAudience('singer');
});
