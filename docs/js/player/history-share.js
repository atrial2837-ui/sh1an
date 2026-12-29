/**
 * @module player/history-share
 * @description 視聴履歴、ビューワーの URL 同期、共有（リンク・モーダル・?v= / ?pl= の取り込み）。
 */

import { state } from '../store.js';
import { $, youtubeVideoId } from '../utils.js';
import { icon } from '../icons.js';
import { readUrlState, writeUrlState } from '../url-state.js';
import { loadMusicVideos } from '../shared/music-library.js';
import { sv, actions, isDocked } from './state.js';
import { createDialog } from '../modals/common.js';
import { buildShareUrl, decodeSharedPlaylist } from './share-url.js';
import { fmtTs } from './timestamps.js';

// ─── 視聴履歴（続きから見る） ────────────────────────────────────────────────

const WATCH_HISTORY_KEY = 'sh1an-watch-history-v1';
let _lastWatchSave = 0;

function getWatchHistory() {
  try { return JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]'); } catch (_) { return []; }
}

function _saveWatchEntry(stream, t) {
  if (!stream?.url || t < 10) return; // 10秒未満は記録しない
  try {
    const list = getWatchHistory().filter(e => e.url !== stream.url);
    list.unshift({
      url: stream.url,
      title: stream.title || '',
      t: Math.max(0, Math.floor(t)),
      isMv: !!stream.isMv,
      channel: stream.channel ?? null,
      index: stream.index ?? null,
      date: stream.date ?? null,
      updatedAt: Date.now(),
    });
    localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(list.slice(0, 10)));
  } catch (_) {}
}

export function saveWatchEntryThrottled(stream, t) {
  const now = Date.now();
  if (now - _lastWatchSave < 5000) return;
  _lastWatchSave = now;
  _saveWatchEntry(stream, t);
}

// ─── ビューワーの URL 同期 ───────────────────────────────────────────────────

let _svUrlTimer = null; // 視聴中に再生位置を URL へ定期反映するタイマー

function _svCurrentTime(fallback = 0) {
  const players = [sv.player, sv.miniPlayer];
  for (const player of players) {
    try {
      const value = player?.getCurrentTime?.();
      if (Number.isFinite(value)) return Math.max(0, Math.floor(value));
    } catch (_) {}
  }
  return Math.max(0, Math.floor(Number(fallback) || 0));
}

/** ビューワーの表示状態を URL の ?v= / ?t= に反映する。
 *  視聴中は 5 秒ごとに再生位置も更新するため、リロードしても続きから再生できる */
export function svUpdateUrl() {
  const viewer = $('#stream-viewer');
  const open = viewer && !viewer.hidden && !isDocked(viewer);
  const id = open && viewer._currentStream?.url ? youtubeVideoId(viewer._currentStream.url) : '';
  const t = id ? _svCurrentTime(readUrlState().t) : 0;
  writeUrlState({ v: id || '', t: t > 5 ? t : 0 }, { replace: true });
  if (id) _saveWatchEntry(viewer._currentStream, t); // 視聴履歴（続きから見る）
  if (id && !_svUrlTimer) _svUrlTimer = setInterval(svUpdateUrl, 5000);
  if (!id && _svUrlTimer) { clearInterval(_svUrlTimer); _svUrlTimer = null; }
}

export const currentTime = (fallback = readUrlState().t) => _svCurrentTime(fallback);

function _svShareLink(id, t, includeTime = true) {
  return buildShareUrl({
    base: `${location.origin}${location.pathname}`,
    channel: readUrlState().channel || state.channel,
    id, t, includeTime,
  });
}

// ─── 共有モーダル ────────────────────────────────────────────────────────────

function _svInitShareModal() {
  if ($('#sv-share-modal')) return;
  const modal = document.createElement('div');
  modal.id = 'sv-share-modal';
  modal.hidden = true;
  modal.innerHTML = `
    <div class="sv-share-backdrop"></div>
    <div class="sv-share-dialog" role="dialog" aria-modal="true" aria-label="動画を共有">
      <div class="sv-share-head">
        <span class="sv-share-head-icon">${icon('heart')}</span>
        <span class="sv-share-head-title">この歌枠をおすそわけ</span>
        <button class="sv-share-close" id="sv-share-close" type="button" aria-label="閉じる">${icon('close')}</button>
      </div>
      <div class="sv-share-charm" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
      <div class="sv-share-video">
        <span class="sv-share-video-icon">♪</span>
        <span class="sv-share-video-title" id="sv-share-video-title"></span>
      </div>
      <label class="sv-share-ts" id="sv-share-ts-row">
        <input type="checkbox" id="sv-share-ts-check">
        <span class="sv-share-ts-toggle" aria-hidden="true"></span>
        <span class="sv-share-ts-text"><strong id="sv-share-ts-label">0:00</strong> から聴いてもらう</span>
      </label>
      <div class="sv-share-url-row">
        <input class="sv-share-url" id="sv-share-url" type="text" readonly aria-label="共有リンク">
        <button class="sv-share-copy" id="sv-share-copy" type="button">リンクをコピー</button>
      </div>
      <div class="sv-share-sns">
        <a class="sv-share-sns-btn sv-share-x" id="sv-share-x" href="#" target="_blank" rel="noopener">Xにのせる</a>
        <a class="sv-share-sns-btn sv-share-line" id="sv-share-line" href="#" target="_blank" rel="noopener">LINEで送る</a>
        <button class="sv-share-sns-btn sv-share-native" id="sv-share-native" type="button" hidden>ほかにも共有</button>
      </div>
      <div class="sv-share-foot">好きなところから、そっと届けられます</div>
    </div>`;
  document.body.appendChild(modal);

  const dialog = createDialog(modal, {
    closeButtons: [$('#sv-share-close'), modal.querySelector('.sv-share-backdrop')],
  });
  modal._open = dialog.open;

  const rebuild = () => {
    const st = modal._shareState;
    if (!st) return;
    const useT = $('#sv-share-ts-check')?.checked && st.t > 0;
    const url = _svShareLink(st.id, st.t, useT);
    const input = $('#sv-share-url');
    if (input) input.value = url;
    const text = st.title ? `${st.title}` : 'sh1an 歌唱データベース';
    const x = $('#sv-share-x');
    if (x) x.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    const line = $('#sv-share-line');
    if (line) line.href = `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${url}`)}`;
    return url;
  };
  $('#sv-share-ts-check').addEventListener('change', rebuild);
  modal._rebuild = rebuild;

  $('#sv-share-url').addEventListener('focus', (e) => e.target.select());

  $('#sv-share-copy').addEventListener('click', async () => {
    const url = $('#sv-share-url')?.value;
    if (!url) return;
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; }
    catch (_) {
      try {
        const input = $('#sv-share-url');
        input.select();
        ok = document.execCommand('copy');
      } catch (_) {}
    }
    const btn = $('#sv-share-copy');
    if (btn) {
      btn.textContent = ok ? 'コピーできました' : 'コピーできません';
      btn.classList.add('copied');
      setTimeout(() => { btn.textContent = 'リンクをコピー'; btn.classList.remove('copied'); }, 1600);
    }
  });

  const nativeBtn = $('#sv-share-native');
  if (navigator.share && nativeBtn) {
    nativeBtn.hidden = false;
    nativeBtn.addEventListener('click', async () => {
      const st = modal._shareState;
      const url = $('#sv-share-url')?.value;
      if (!url) return;
      try { await navigator.share({ title: st?.title || '', url }); } catch (_) {}
    });
  }
}

/** 共有モーダルを開く */
export function openShareModal() {
  const viewer = $('#stream-viewer');
  const stream = viewer?._currentStream;
  if (!stream?.url) return;
  const id = youtubeVideoId(stream.url);
  if (!id) return;
  _svInitShareModal();
  const modal = $('#sv-share-modal');
  const t = _svCurrentTime(readUrlState().t);
  modal._shareState = { id, t, title: stream.title || '' };

  const titleEl = $('#sv-share-video-title');
  if (titleEl) titleEl.textContent = stream.title || '(タイトルなし)';
  const tsRow = $('#sv-share-ts-row');
  const tsCheck = $('#sv-share-ts-check');
  const tsLabel = $('#sv-share-ts-label');
  if (tsRow) tsRow.hidden = t <= 5;
  if (tsCheck) tsCheck.checked = t > 5;
  if (tsLabel) tsLabel.textContent = fmtTs(t);

  modal._rebuild?.();
  modal._open();
}

// ─── 共有リンクの取り込み ────────────────────────────────────────────────────

// モジュール読み込み時に共有プレイリストパラメータを退避（URL 正規化で消える前に）
const _sharedPlParam = new URLSearchParams(location.search).get('pl');

/** URL の ?pl= から共有プレイリストを取り込む */
export async function maybeImportSharedPlaylist() {
  if (!_sharedPlParam) return;
  const shared = decodeSharedPlaylist(_sharedPlParam);
  if (!shared) return;
  const { name, items } = shared;
  if (!confirm(`共有されたプレイリスト「${name}」（${items.length}件）を取り込みますか？`)) {
    writeUrlState({}, { replace: true }); // pl パラメータを除去
    return;
  }
  try {
    const m = await import('../views/playlists.js');
    const pl = m.createPlaylist(name);
    for (const k of items) m.addStreamToPlaylist(pl.id, k);
    writeUrlState({ tab: 'playlists' }, { replace: true });
    actions.activateTab('playlists', { updateUrl: false });
  } catch (_) {}
}

/** URL の ?v= から配信/MV を探して開く（初回ロード時のディープリンク） */
export async function maybeOpenSharedVideo() {
  const url = readUrlState();
  if (!url.v) return false;
  const v = url.v;
  const t = url.t;

  // 配信データから探す（全チャンネル横断）
  try { await actions.ensureFullData(); } catch (_) {}
  const dsets = [];
  if (state.channelData?.combined) dsets.push(state.channelData.combined);
  Object.values(state.channelData?.channels || {}).forEach(d => { if (d) dsets.push(d); });
  for (const ds of dsets) {
    const found = (ds.streams || []).find(s => youtubeVideoId(s.url) === v);
    if (found) { actions.openStreamViewer(found, t); return true; }
  }

  // MV（music.json）から探す
  const mv = (await loadMusicVideos()).find(m => youtubeVideoId(m.url) === v);
  if (mv) { actions.openStreamViewer({ url: mv.url, title: mv.title, isMv: true }, t); return true; }

  // データに無い動画でも MV モードで再生
  actions.openStreamViewer({ url: `https://www.youtube.com/watch?v=${v}`, title: '', isMv: true }, t);
  return true;
}
