/**
 * @module admin/issue-panel
 * @description 管理画面の「データ品質」「確認が必要な項目」パネル。
 *
 * 指摘は公開用の静的データから計算する。確認済みの鍵だけをブラウザに保存する。
 */

import { $, escapeHtml, showConfirm, statusRow } from './ui.js';
import { formatNumber } from '../utils.js';
import { collectDatasetIssues } from '../domain-compat.js';
import {
  issueKey,
  partitionIssues,
  pruneIgnored,
  summarizeIssues,
  toggleIgnored,
} from './issue-review.js';

const IGNORED_ISSUES_KEY = 'adminIgnoredIssues';
/** 一覧に一度に描く行数。多すぎると表が重くなるため上限を設ける */
const ROW_LIMIT = 100;

/** 直近の指摘。確認済みを付け外ししたときに再描画するため持っておく */
let _qualityIssues = [];

function _loadIgnoredIssues() {
  try {
    const raw = JSON.parse(localStorage.getItem(IGNORED_ISSUES_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((k) => typeof k === 'string') : [];
  } catch (_) {
    return [];
  }
}

function _saveIgnoredIssues(keys) {
  try { localStorage.setItem(IGNORED_ISSUES_KEY, JSON.stringify(keys)); } catch (_) { /* 保存できなくても表示は続ける */ }
}

function _issueRowHtml(issue, isIgnored) {
  const key = issueKey(issue);
  return `
    <tr${isIgnored ? ' class="is-ignored"' : ''}>
      <td>${escapeHtml(issue.type)}</td>
      <td>${escapeHtml(issue.place)}</td>
      <td>${escapeHtml(issue.detail)}</td>
      <td><button class="btn ghost issue-ack" type="button" data-issue-key="${escapeHtml(key)}">${isIgnored ? '戻す' : '確認済み'}</button></td>
    </tr>`;
}

/**
 * データ品質の要約と指摘の表を描き直す。
 * @param {object|null} data - 公開データ。null なら直前の指摘を使って再描画する
 */
export function renderQuality(data) {
  if (data) _qualityIssues = collectDatasetIssues(data);
  const issues = _qualityIssues;

  // 直った指摘の鍵は捨てる。残すと、同じ内容が再発したときに黙って隠れてしまう
  const ignoredKeys = pruneIgnored(_loadIgnoredIssues(), issues);
  _saveIgnoredIssues(ignoredKeys);

  const { active, ignored } = partitionIssues(issues, ignoredKeys);
  const summary = summarizeIssues(active);
  const severe = active.filter((issue) => ['履歴未確認', '曲数不一致'].includes(issue.type)).length;

  $('#quality-summary').innerHTML = [
    statusRow('履歴未確認', formatNumber(summary['履歴未確認'] || 0), (summary['履歴未確認'] || 0) ? 'warn' : 'ok'),
    statusRow('曲数不一致', formatNumber(summary['曲数不一致'] || 0), (summary['曲数不一致'] || 0) ? 'warn' : 'ok'),
    statusRow('ジャンル未分類', formatNumber(summary['ジャンル未分類'] || 0), (summary['ジャンル未分類'] || 0) ? 'warn' : 'ok'),
    statusRow('同一枠内重複', formatNumber(summary['同一枠内重複'] || 0), 'ok'),
  ].join('');
  $('#quality-badge').textContent = severe ? '要確認' : '良好';
  $('#quality-badge').classList.toggle('accent', !severe);
  $('#issue-count').textContent = `${active.length}件`;

  const countEl = $('#issue-ignored-count');
  if (countEl) countEl.textContent = ignored.length ? `確認済み ${ignored.length}件` : '';

  const showIgnored = !!$('#issue-show-ignored')?.checked;
  const hidden = active.length - ROW_LIMIT;
  const rows = [
    ...active.slice(0, ROW_LIMIT).map((issue) => _issueRowHtml(issue, false)),
    ...(hidden > 0 ? [`<tr class="issue-more"><td colspan="4">ほか ${formatNumber(hidden)}件</td></tr>`] : []),
    ...(showIgnored ? ignored.map((issue) => _issueRowHtml(issue, true)) : []),
  ];
  $('#quality-rows').innerHTML = rows.join('')
    || `<tr><td colspan="4">${ignored.length ? 'すべて確認済みです' : '大きな問題は見つかりませんでした'}</td></tr>`;
}

/** 確認済みの付け外しと表示切り替えなど、パネルのイベントを結びつける。 */
export function initIssuePanel() {
  $('#quality-rows')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-issue-key]');
    if (!btn) return;
    _saveIgnoredIssues(toggleIgnored(_loadIgnoredIssues(), btn.dataset.issueKey));
    renderQuality(null);
  });

  $('#issue-show-ignored')?.addEventListener('change', () => renderQuality(null));

  $('#issue-reset-btn')?.addEventListener('click', async () => {
    if (!_loadIgnoredIssues().length) return;
    if (!(await showConfirm('確認済みをすべて戻します。よろしいですか？'))) return;
    _saveIgnoredIssues([]);
    renderQuality(null);
  });
}
