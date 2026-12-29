/**
 * @module player/state
 * @description 配信ビューワーとミニプレイヤーが共有する状態。
 */

import { $ } from '../utils.js';

export const sv = {
  player: null,            // ビューワーの YT.Player
  miniPlayer: null,        // ミニプレイヤーの YT.Player
  miniProgressInterval: null,
  gen: 0,                  // ビューワーを開き直すたびに増やし、古い非同期処理を捨てる
  lastStream: null,        // ミニプレイヤーに載せた配信
  miniStartAt: 0,          // ミニ化した時点の再生位置（秒）
  miniStartWallTime: 0,    // ミニ化した時刻（Date.now()）
  fullscreen: false,       // ビューワーが全画面モードか
  prevTab: 'timeline',     // ビューワーを開く前のタブ
  pendingTabOptions: {},   // activateTab → closeStreamViewer → hidePlayerPanel に引き継ぐ options
  /** @type {Object<number, Array<{timeSeconds: number, note: string|null}>>} */
  communityTs: {},         // songIndex → 承認済みコミュニティタイムスタンプ
  curSongIdx: -1,          // 現在再生中の曲
  autoPlay: false,         // 連続再生
  repeat: false,           // リピート再生
  setlistCollapsed: false,
  listQueue: null,         // { name, items, idx, repeat, collapsed }
  queueNavigating: false,  // キュー内の移動中はキューを解除しない
};

/** 上位モジュールの操作。循環 import を避けるため、起動時に main.js が登録する */
export const actions = {
  activateTab: () => {},
  ensureFullData: async () => {},
  openStreamViewer: () => {},
};

export function isDocked(viewer = $('#stream-viewer')) {
  return !!viewer && (
    viewer.classList.contains('sv-minified') ||
    viewer.classList.contains('sv-music-minified')
  );
}
