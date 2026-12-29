/**
 * @module admin/status-panel
 * @description 「概要」画面。登録済み（D1）と公開サイトを見比べ、静的データの生成を起動する。
 */

import { $, adminApi, errorText, escapeHtml, showConfirm } from './ui.js';
import { fmtDate, formatNumber } from '../utils.js';
import { loadAll } from '../data.js';
import { compareSite, toDay } from './site-compare.js';

/** 直近の取得結果。片方だけ取り直したときに、もう片方を使って描き直す */
let registered = null;
let published = null;
let registeredError = null;
let publishedError = null;

const day = (value) => fmtDate(toDay(value) ? new Date(`${toDay(value)}T00:00:00`) : null);
const cell = (value) => (typeof value === 'number' ? formatNumber(value) : day(value));

function setBadge(text, tone) {
  const badge = $('#api-badge');
  badge.textContent = text;
  badge.classList.toggle('accent', tone === 'ok');
  badge.classList.toggle('stale', tone === 'warn');
}

function generatedText() {
  const at = new Date(published?.combined?.stats?.dataGeneratedAt || '');
  return Number.isNaN(at.getTime()) ? '' : `公開データの生成日時: ${at.toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })}`;
}

function render() {
  const channels = published && Object.values(published.channels || {});
  const { rows, matched } = compareSite(registered, channels);

  $('#site-compare-rows').innerHTML = rows.map((row) => `
    <tr${row.same ? '' : ' class="is-diff"'}>
      <td>${row.label}</td>
      <td>${row.registered === null ? '—' : cell(row.registered)}</td>
      <td>${row.published === null ? '—' : cell(row.published)}</td>
    </tr>`).join('');

  $('#nav-unpublished').hidden = matched !== false;
  if (matched === null) setBadge(registeredError || publishedError ? '取得できません' : '確認中', registeredError || publishedError ? 'warn' : '');
  else setBadge(matched ? '件数一致' : '未反映あり', matched ? 'ok' : 'warn');

  $('#api-detail').textContent = [
    registeredError && `登録済みの件数を取得できませんでした（${errorText(registeredError)}）`,
    publishedError && `公開データを取得できませんでした（${errorText(publishedError)}）`,
    matched === false && '登録内容がまだ公開サイトに出ていません。静的データの生成を開始してください。',
    matched && '件数は一致しています。曲名・キー・時刻だけの変更は件数に表れないため、直したあとは生成してください。',
    generatedText(),
  ].filter(Boolean).join('\n');

  // チャンネルが1つだけなら上の表と同じ内容になる
  $('#channel-panel').hidden = !channels || channels.length < 2;
  $('#channel-rows').innerHTML = (channels || []).map(({ stats = {} }) => `
    <tr>
      <td>${escapeHtml(stats.channelLabel || stats.channelId || '-')}</td>
      <td>${formatNumber(stats.repertoire)}</td>
      <td>${formatNumber(stats.streams)}</td>
      <td>${formatNumber(stats.total)}</td>
      <td>${day(stats.updateDate)}</td>
    </tr>`).join('');
}

/** 登録済み（D1）の件数だけを取り直す。 */
export async function refreshRegistered() {
  try {
    registered = await adminApi('status');
    registeredError = null;
  } catch (error) {
    registered = null;
    registeredError = error;
    if (error.status === 401 || error.status === 403) $('#connection-settings').open = true;
  }
  render();
}

/**
 * 公開サイトの静的データを、ブラウザに残った写しを使わずに取り直す。
 * @returns {Promise<object|null>} 取得できなければ null
 */
export async function refreshPublished() {
  try {
    published = await loadAll({ fresh: true });
    publishedError = null;
  } catch (error) {
    published = null;
    publishedError = error;
  }
  render();
  return published;
}

/** @param {{ onRecheck: () => Promise<unknown> }} options - 「再チェック」で行う処理 */
export function initStatusPanel({ onRecheck }) {
  $('#refresh-status').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    setBadge('確認中', '');
    try { await onRecheck(); } finally { button.disabled = false; }
  });

  $('#generate-static-data').addEventListener('click', async () => {
    if (!await showConfirm('GitHub Actionsで静的データ生成を開始します。よろしいですか？')) return;
    const status = $('#static-status');
    status.textContent = 'GitHub Actionsを起動中…';
    try {
      const data = await adminApi('static-data/generate', {});
      status.textContent = `起動しました（${data.owner}/${data.repo} / ${data.workflow}）。数分後に「再チェック」を押すと、反映されたか確かめられます。`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  });
}
