/**
 * @module app/hero
 * @description ヒーロー（タイトル・統計）と、画面全体の読み込み中 / エラー表示。
 */

import { state } from '../store.js';
import { $, escapeHtml, fmtDate, daysSince, formatNumber } from '../utils.js';

export function renderHero() {
  if (!state.data) return;
  const { stats, streams = [] } = state.data;
  const latest = streams[0]?.date || null;
  const dSinceLatest = daysSince(latest);
  const dataGeneratedDate = stats.dataGeneratedDate || state.channelData?.dataGeneratedDate || null;
  const dSinceUpdate = daysSince(dataGeneratedDate);
  const chLabel = stats.channelLabel || stats.channelId || '';
  const chBadge = chLabel ? `<span class="badge accent" style="margin-right:8px;">${escapeHtml(chLabel)}</span>` : '';

  $('#updated-info').innerHTML =
    chBadge +
    `データ更新日：<strong>${fmtDate(dataGeneratedDate) || '—'}</strong>` +
    (dSinceUpdate != null ? ` <span class="badge">${dSinceUpdate}日前</span>` : '');

  const statsGrid = $('#stats-grid');
  const cards = [
    ['総歌唱', formatNumber(stats.total), '回'],
    ['曲数', formatNumber(stats.repertoire), '曲'],
    ['歌枠', formatNumber(stats.streams), '枠'],
    ['1枠の平均', stats.avgPerStream, '曲'],
    ['最新の歌枠', dSinceLatest == null ? '—' : dSinceLatest === 0 ? '今日' : dSinceLatest, dSinceLatest > 0 ? '日前' : ''],
  ];
  statsGrid.innerHTML = cards.map(([label, value, unit]) => `
    <div class="stat-card">
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}<span class="stat-note">${unit}</span></div>
    </div>`).join('');
}

export function showLoading() { $('#loading').hidden = false; $('#error').hidden = true; }
export function hideLoading() { $('#loading').hidden = true; }
export function showError(err) {
  const loading = $('#loading');
  const error = $('#error');
  const errDetail = $('#err-detail');
  if (loading) loading.hidden = true;
  if (error) error.hidden = false;
  if (errDetail) errDetail.textContent = err && err.message ? err.message : String(err);
}

export function updatePageTitle(mode) {
  const el = document.getElementById('page-title');
  if (!el) return;

  el.innerHTML = '<img class="hero-title-icon" src="assets/site-icon.png" alt="" width="32" height="32" fetchpriority="high" decoding="sync">sh1an 歌唱データベース';
  document.title = 'sh1an 歌唱データベース';

  // ヒーロー背景ウォーターマーク切替
  const bg = document.getElementById('hero-ch-bg');
  if (bg) bg.dataset.mode = mode || 'all';
}
