/**
 * @module app/router
 * @description タブ切替・URL との同期・データの読み込みと描画。
 */

import { state } from '../store.js';
import { loadAll, loadInitial } from '../data.js';
import { buildIndex } from '../search.js';
import { onRerenderNeeded, destroyAllCharts } from '../charts.js';
import { $, $$, escapeHtml, streamKey } from '../utils.js';
import { DEFAULT_CHANNEL } from '../config.js';
import { readUrlState, writeUrlState } from '../url-state.js';
import { sv, isDocked } from '../player/state.js';
import { closeStreamViewer } from '../player/viewer.js';
import { maybeOpenSharedVideo, maybeImportSharedPlaylist } from '../player/history-share.js';
import { renderHero, showLoading, hideLoading, showError, updatePageTitle } from './hero.js';
import { updateMobileMenuLabel } from './shell.js';

const VIEW_LOADERS = {
  dashboard: () => import('../views/dashboard.js').then(m => m.renderDashboard),
  ranking:   () => import('../views/ranking.js').then(m => m.renderRanking),
  songs:     () => import('../views/songs.js').then(m => m.renderSongs),
  timeline:  () => import('../views/timeline.js').then(m => m.renderTimeline),
  analytics: () => import('../views/analytics.js').then(m => m.renderAnalytics),
  playlists: () => import('../views/playlists.js').then(m => m.renderPlaylists),
};
const rendererCache = new Map();
let renderToken = 0;
let fullDataPromise = null;
let loadGeneration = 0; // データを取り直すたびに増やし、古い読み込みの結果を捨てる

function isValidTab(tab) {
  return Object.prototype.hasOwnProperty.call(VIEW_LOADERS, tab);
}

async function getRenderer(tab) {
  if (!rendererCache.has(tab)) rendererCache.set(tab, VIEW_LOADERS[tab]());
  try {
    return await rendererCache.get(tab);
  } catch (error) {
    rendererCache.delete(tab);
    throw error;
  }
}

// ストリームデータが必要なタブ（dashboard/timeline/analytics）
// ranking/songs は songs.json だけで描画できる
function needsStreams(tab) {
  return ['dashboard', 'timeline', 'analytics'].includes(tab);
}

function renderDeferredPanel(tab, options = {}) {
  const panel = $(`#panel-${tab}`);
  if (!panel) return;
  const labels = {
    dashboard: 'ダッシュボード詳細',
    ranking: 'ランキング',
    songs: '曲リスト',
    timeline: '配信タイムライン',
    analytics: 'アナリティクス',
  };
  panel.innerHTML = `
    <div class="state-card">
      <div class="msg">${escapeHtml(labels[tab] || '詳細データ')}</div>
      <div class="err-detail">読み込み中です。</div>
    </div>
  `;
}

function renderPanelLoading(tab) {
  const panel = $(`#panel-${tab}`);
  if (!panel) return;
  panel.innerHTML = `
    <div class="state-card">
      <div class="msg">詳細データを読み込んでいます</div>
    </div>
  `;
}

// songs.json が届いた時点で ranking/songs を早期描画
function applyPartialData(partial) {
  if (state.channelData?.fullLoaded) return;
  state.channelData = partial; // partialLoaded: true, fullLoaded: false
  // state.data を常に最新の channelData に合わせる（タブ問わず）
  const ch = getDataset(state.channel) ? state.channel : DEFAULT_CHANNEL;
  const newData = getDataset(ch);
  if (newData) state.data = newData;
  // streams 不要なタブのみ即時描画（dashboard 等は full 待ち）
  if (!needsStreams(state.activeTab) && state.data) {
    renderTab(state.activeTab, { autoLoad: false });
  }
}

// streams.json まで揃ったときに全タブを更新（利用者の絞り込みは保つ）
function applyFullData(fullData) {
  state.channelData = fullData;
  state.channelData.fullLoaded = true;
  const ch = getDataset(state.channel) ? state.channel : DEFAULT_CHANNEL;
  applyChannel(ch);
  renderTab(state.activeTab, { autoLoad: false });
}

function startFullDataLoad() {
  const generation = loadGeneration;
  const isCurrent = () => generation === loadGeneration;
  fullDataPromise = loadAll({
    onSongsReady: (partial) => { if (isCurrent()) applyPartialData(partial); },
  })
    .then((fullData) => { if (isCurrent()) applyFullData(fullData); })
    .finally(() => { if (isCurrent()) fullDataPromise = null; });
  return fullDataPromise;
}

export async function ensureFullData() {
  if (state.channelData?.fullLoaded) return;
  if (!fullDataPromise) startFullDataLoad();
  await fullDataPromise;
}

async function renderTab(tab = state.activeTab, options = {}) {
  // playlists は localStorage のみで動作するため state.data 不要
  if (tab !== 'playlists' && (!state.data || !isValidTab(tab))) return;
  if (!isValidTab(tab)) return;
  const hasPartial = state.channelData?.partialLoaded || state.channelData?.fullLoaded;
  const hasFull    = state.channelData?.fullLoaded;
  // playlists は常にすぐ描画（データ待ち不要）
  const waitNeeded = tab === 'playlists' ? false : (needsStreams(tab) ? !hasFull : !hasPartial);

  if (waitNeeded) {
    if (options.autoLoad) {
      renderPanelLoading(tab);
      try {
        await ensureFullData();
      } catch (error) {
        console.error('[data] full load failed', error);
        const panel = $(`#panel-${tab}`);
        if (panel) {
          panel.innerHTML = `
            <div class="state-card">
              <div class="msg">詳細データの読み込みに失敗しました</div>
              <div class="err-detail">${escapeHtml(error?.message || String(error))}</div>
              <button class="btn primary" type="button" data-load-full-data="${escapeHtml(tab)}">再読み込み</button>
            </div>
          `;
          panel.querySelector('[data-load-full-data]')?.addEventListener('click', () => {
            renderTab(tab, { autoLoad: true });
          });
        }
        return;
      }
    } else {
      renderDeferredPanel(tab, { initial: options.initial });
      return;
    }
  }
  const token = ++renderToken;
  try {
    const renderer = await getRenderer(tab);
    if (token !== renderToken || tab !== state.activeTab || !state.data) return;
    if (tab === 'songs') buildIndex(state.data.songs || []);
    renderer();
  } catch (error) {
    console.error(`[${tab}] render failed`, error);
    const panel = $(`#panel-${tab}`);
    if (panel) {
      panel.innerHTML = `
        <div class="state-card">
          <div class="msg">表示に失敗しました</div>
          <div class="err-detail">${escapeHtml(error?.message || String(error))}</div>
        </div>
      `;
    }
  }
}

/** 戻るで前の画面に戻れるよう、今の URL を残して新しい URL を1回だけ積む */
function pushUrl(patch) {
  // 今の履歴に残った ?v= は、戻った時に意味を持たないので先に外す
  if (readUrlState().v) writeUrlState({ v: '', t: 0 }, { replace: true });
  writeUrlState(patch);
}

/**
 * @param {string} tab
 * @param {{ updateUrl?: boolean, fromHistory?: boolean, autoLoad?: boolean, initial?: boolean }} [options]
 */
export function activateTab(tab, options = {}) {
  if (!isValidTab(tab)) tab = 'dashboard';

  // ビューワーを開いたままタブ切替が来た場合、ミニプレイヤーへ引き継いでから移る
  const streamViewer = $('#stream-viewer');
  if (streamViewer && !streamViewer.hidden && !isDocked(streamViewer)) {
    if (sv.fullscreen && options.fromHistory) closeStreamViewer(); // 先に全画面を解除
    if (!sv.fullscreen) {
      sv.prevTab = tab;
      sv.pendingTabOptions = options;
      closeStreamViewer(); // 中の hidePlayerPanel がこのタブへ遷移する
      return;
    }
  }

  const changed = state.activeTab !== tab;
  if (!options.fromHistory && options.updateUrl !== false) pushUrl({ tab });
  state.activeTab = tab;
  syncActiveTabUi(tab);
  // 別のタブは先頭から見せる（戻る・進むの位置はブラウザの復元に任せる）
  if (changed && !options.fromHistory && !options.initial) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  renderTab(tab, {
    autoLoad: options.autoLoad !== false,
    initial: !!options.initial,
  });
}

export function syncActiveTabUi(tab) {
  $$('.tab-btn').forEach(b => {
    const isActive = b.dataset.tab === tab;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  $$('.mobile-tab-item').forEach(b => {
    const isActive = b.dataset.mobileTab === tab;
    b.classList.toggle('is-active', isActive);
    b.setAttribute('aria-current', isActive ? 'page' : 'false');
  });
  const current = $('#mobile-tab-current');
  const activeLabel = $(`.tab-btn[data-tab="${tab}"] span:last-child`)?.textContent?.trim();
  if (current && activeLabel) current.textContent = activeLabel;
  $$('.panel').forEach(p => p.classList.toggle('active', p.id === `panel-${tab}`));
  document.body.dataset.activeTab = tab; // ヒーロー圧縮・ビューワー集中表示の CSS フック
  // プレイリスト/動画ビュアーは上部横並びナビ（本文フルワイド）、他は左サイドバー。
  document.body.classList.toggle('nav-top', tab === 'playlists' || tab === 'player');
}

function getDataset(channelId) {
  if (!state.channelData) return null;
  if (channelId === 'all') return state.channelData.combined;
  return state.channelData.channels[channelId] || null;
}

/** チャンネルのデータを画面に反映する（絞り込みには触れない） */
function applyChannel(channelId) {
  const ds = getDataset(channelId);
  if (!ds) return false;
  state.channel = channelId;
  updatePageTitle(channelId);
  state.data = ds;
  destroyAllCharts();
  $$('#channel-switch [data-channel]').forEach(b => b.classList.toggle('active', b.dataset.channel === channelId));
  updateMobileMenuLabel();
  renderHero();
  return true;
}

export function switchChannel(channelId, options = {}) {
  if (!getDataset(channelId)) return;
  state.timelineFilter = null;
  state.timelineFocus = null;
  state.timelineLimit = 12;
  state.songsLimit = 100;
  if (options.resetSearch !== false) {
    state.songsQuery = '';
    state.songsGenre = 'all';
  }
  applyChannel(channelId);
  if (options.updateUrl !== false) {
    const patch = { channel: channelId, q: state.songsQuery };
    if (state.activeTab !== 'player') patch.tab = state.activeTab;
    writeUrlState(patch);
  }
  if (options.render !== false) {
    renderTab(state.activeTab, {
      autoLoad: options.autoLoad !== false,
      initial: !!options.initial,
    });
  }
}

export function switchAudience(audience, options = {}) {
  state.audience = audience === 'singer' ? 'singer' : 'listener';
  state.singerMode = state.audience === 'singer';
  if (!state.singerMode) state.singerPreset = 'all';
  $$('.audience-switch [data-audience]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.audience === state.audience);
  });
  document.body.dataset.audience = state.audience;
  updateMobileMenuLabel();
  if (state.audience === 'singer') {
    state.songsLimit = 100;
    activateTab('songs', { autoLoad: options.autoLoad !== false });
  } else if (state.data) {
    renderTab(state.activeTab, {
      autoLoad: options.autoLoad !== false,
      initial: !!options.initial,
    });
  }
}

function refreshChannelButtons() {
  if (!state.channelData) return;
  for (const btn of $$('#channel-switch [data-channel]')) {
    const ch = btn.dataset.channel;
    const available = ch === 'all'
      ? !!state.channelData.combined
      : !!(state.channelData.channels && state.channelData.channels[ch]);
    btn.disabled = !available;
    if (!available) {
      btn.title = 'データを取得できませんでした';
    } else {
      btn.removeAttribute('title');
    }
  }
}

export function filterTimelineBySong({ key, title, artist }) {
  const sameFilter = state.timelineFilter && state.timelineFilter.key === key;
  if (sameFilter && state.activeTab === 'timeline') {
    state.timelineFilter = null;
  } else {
    state.timelineFilter = { key, title, artist };
  }
  state.timelineFocus = null;
  state.timelineLimit = 12;
  activateTab('timeline');
  $('#panel-timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function jumpToStreamFromDetail(song, ref) {
  state.timelineFilter = { key: song.key, title: song.title, artist: song.artist };
  state.timelineFocus = streamKey(ref);
  state.timelineLimit = 9999;
  activateTab('timeline');
  $('#panel-timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function searchArtistName(artist) {
  const name = String(artist || '').replace(/"/g, '');
  state.songsQuery = name ? `artist:"${name}"` : '';
  state.songsLimit = 100;
  pushUrl({ tab: 'songs', q: state.songsQuery });
  activateTab('songs', { updateUrl: false });
}

export function findSong(key) {
  return (state.data?.songs || []).find(song => song.key === key) || null;
}

/** 起動と再読み込み。fresh はブラウザに残った写しを使わず取り直す */
export async function init({ fresh = false } = {}) {
  showLoading();
  try {
    let channelData;
    if (fresh) {
      loadGeneration++;
      fullDataPromise = null;
      channelData = await loadAll({ fresh: true });
      channelData.fullLoaded = true;
    } else {
      channelData = await loadInitial();
    }
    state.channelData = channelData;
    // meta.json 完了直後に songs/streams の fetch を開始（ヒーロー描画処理を待たない）
    if (!fullDataPromise && !channelData.fullLoaded) {
      // 失敗は該当タブの「再読み込み」で扱う
      startFullDataLoad().catch(error => console.warn('[data] full load failed', error));
    }
    const url = readUrlState();
    const hasSharedVideo = !!url.v;
    state.songsQuery = url.q;
    if (hasSharedVideo) sv.prevTab = url.tab; // ビューワーの「戻る」の行き先
    state.activeTab = hasSharedVideo ? 'player' : (isValidTab(url.tab) ? url.tab : 'dashboard');
    syncActiveTabUi(state.activeTab);
    let initialChannel = url.channel || state.channel || DEFAULT_CHANNEL;
    if (!getDataset(initialChannel)) initialChannel = DEFAULT_CHANNEL;
    if (!getDataset(initialChannel)) {
      const fallback = Object.keys(channelData.channels)[0];
      if (fallback) initialChannel = fallback;
    }
    if (!getDataset(initialChannel)) throw new Error('No channel data could be loaded');
    refreshChannelButtons();
    switchChannel(initialChannel, {
      resetSearch: false,
      updateUrl: false,
      autoLoad: true,
      initial: true,
      render: !hasSharedVideo,
    });
    // ?v= 付き URL → 該当の配信/MV をビューワーで開く（共有リンク）
    if (hasSharedVideo) {
      const opened = await maybeOpenSharedVideo();
      if (!opened) activateTab(url.tab, { updateUrl: false, initial: true });
    }
    hideLoading();
    // ?pl= 付き URL → 共有プレイリストの取り込み確認
    maybeImportSharedPlaylist();
  } catch (e) {
    console.error('[init] failed:', e);
    showError(e);
  }
}

function applyUrlState() {
  if (!state.channelData) return;
  const url = readUrlState();
  state.songsQuery = url.q;
  if (url.channel !== state.channel && getDataset(url.channel)) {
    switchChannel(url.channel, { resetSearch: false, updateUrl: false, render: false });
  }
  activateTab(url.tab, { fromHistory: true });
}

export function initRouter() {
  window.addEventListener('popstate', applyUrlState);

  // Re-render charts on theme change
  onRerenderNeeded(() => {
    if (!state.data) return;
    destroyAllCharts();
    if (state.activeTab === 'dashboard' || state.activeTab === 'analytics') renderTab();
  });
}
