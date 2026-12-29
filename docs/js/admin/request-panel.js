/**
 * @module admin/request-panel
 * @description 「タイムスタンプ申請」パネル。閲覧者から届いた時刻の承認・却下・修正。
 */

import { $, adminApi, adminFetch, errorText, escapeHtml, showConfirm, showPrompt } from './ui.js';
import { fmtDate } from '../utils.js';
import { CHANNELS } from '../config.js';
import { setNavCount } from './nav.js';
import { formatSeconds, parseTimeInput } from './timestamp-marker.js';

let _tsFilter  = 'pending';
/** 公開データ。配信名と曲名を引くために使う */
let _tsData    = null;
let _tsItems   = [];
let _tsBusy    = false;
let _tsLoaded  = false;

function resolveTs(item) {
  const ch     = _tsData?.channels?.[item.channelCode];
  const stream = ch?.streams?.find(s => Number(s.index) === Number(item.streamIndex));
  const song   = stream?.songs?.[item.songIndex];
  return {
    streamTitle: stream?.title || `第${item.streamIndex}枠`,
    songTitle:   song ? `${song.title} / ${song.artist || ''}` : `曲${item.songIndex + 1}`,
    date:        stream?.date || '',
  };
}

function renderTimestamps(items) {
  const wrap = $('#ts-table-wrap');
  _tsItems = Array.isArray(items) ? items : [];
  $('#ts-count').textContent = `${items.length}件`;
  const approveAllBtn = $('#ts-approve-all');
  if (approveAllBtn) {
    approveAllBtn.hidden = _tsFilter !== 'pending';
    approveAllBtn.disabled = _tsBusy || _tsFilter !== 'pending' || !_tsItems.length;
    approveAllBtn.textContent = _tsItems.length ? `表示中${_tsItems.length}件を一括承認` : '表示中を一括承認';
  }
  if (!items.length) {
    wrap.innerHTML = '<p class="admin-note">該当する申請はありません</p>';
    return;
  }
  wrap.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>ch</th><th>配信</th><th>曲</th><th>時間</th><th>コメント</th><th>申請日</th>
          ${_tsFilter === 'pending' ? '<th>操作</th>' : '<th>審査日</th>'}
        </tr>
      </thead>
      <tbody>
        ${items.map(item => {
          const { streamTitle, songTitle, date } = resolveTs(item);
          const chLabel = escapeHtml(CHANNELS[item.channelCode]?.label || item.channelCode);
          const createdAt  = item.createdAt  ? fmtDate(new Date(item.createdAt))  : '—';
          const reviewedAt = item.reviewedAt ? fmtDate(new Date(item.reviewedAt)) : '—';
          const actionCell = _tsFilter === 'pending'
            ? `<td>
                <button class="btn ghost" data-ts-approve="${item.id}" type="button">承認</button>
                <button class="btn ghost" data-ts-reject="${item.id}"  type="button">却下</button>
               </td>`
            : `<td>${reviewedAt}<br><button class="btn ghost" data-ts-edit-time="${item.id}" data-ts-current-seconds="${item.timeSeconds}" type="button">時刻修正</button></td>`;
          return `
            <tr>
              <td>${chLabel}</td>
              <td title="${escapeHtml(streamTitle)}">${escapeHtml(streamTitle.length > 20 ? streamTitle.slice(0, 20) + '…' : streamTitle)}<br><small>${escapeHtml(date)}</small></td>
              <td>${escapeHtml(songTitle)}</td>
              <td><strong>${formatSeconds(item.timeSeconds)}</strong></td>
              <td>${escapeHtml(item.submitterNote || '—')}</td>
              <td>${createdAt}</td>
              ${actionCell}
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

export async function loadRequests() {
  $('#ts-status').textContent = '読み込み中…';
  $('#ts-table-wrap').innerHTML = '<p class="admin-note">読み込み中…</p>';
  const approveAllBtn = $('#ts-approve-all');
  if (approveAllBtn) approveAllBtn.disabled = true;
  try {
    const data = await adminApi(`timestamps?status=${_tsFilter}&limit=100`);
    $('#ts-status').textContent = '';
    _tsLoaded = true;
    if (_tsFilter === 'pending') setNavCount('nav-requests', (data.items || []).length);
    renderTimestamps(data.items || []);
  } catch (err) {
    $('#ts-status').textContent = errorText(err);
    $('#ts-table-wrap').innerHTML = '';
  }
}

/** 公開データが届いたら、番号の代わりに配信名と曲名で表示する。 */
export function setRequestData(data) {
  _tsData = data;
  if (_tsLoaded) renderTimestamps(_tsItems);
}

export function initRequestPanel() {
  loadRequests();

  document.querySelectorAll('.ts-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (_tsBusy) return;
      document.querySelectorAll('.ts-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      _tsFilter = btn.dataset.tsFilter;
      loadRequests();
    });
  });

  $('#ts-approve-all').addEventListener('click', async () => {
    const pending = _tsFilter === 'pending' ? _tsItems.slice() : [];
    if (!pending.length || _tsBusy) return;
    if (!await showConfirm(`表示中の${pending.length}件をすべて承認しますか？`)) return;

    _tsBusy = true;
    const approveAllBtn = $('#ts-approve-all');
    const rowButtons = $('#ts-table-wrap')?.querySelectorAll('button');
    if (approveAllBtn) {
      approveAllBtn.disabled = true;
      approveAllBtn.textContent = '一括承認中…';
    }
    rowButtons?.forEach(btn => { btn.disabled = true; });

    let succeeded = 0;
    const failed = [];
    for (let i = 0; i < pending.length; i++) {
      const item = pending[i];
      $('#ts-status').textContent = `一括承認中… ${i + 1}/${pending.length}`;
      try {
        await adminApi(`timestamps/${item.id}/approve`, {});
        succeeded++;
      } catch (err) {
        failed.push({ item, error: err });
      }
    }

    _tsBusy = false;
    if (failed.length) {
      $('#ts-status').textContent = `${succeeded}件を承認しました。${failed.length}件は失敗しました。`;
    } else {
      $('#ts-status').textContent = `${succeeded}件を一括承認しました`;
    }
    loadRequests();
  });

  $('#ts-table-wrap').addEventListener('click', async (e) => {
    if (_tsBusy) return;
    const approveBtn  = e.target.closest('[data-ts-approve]');
    const rejectBtn   = e.target.closest('[data-ts-reject]');
    const editTimeBtn = e.target.closest('[data-ts-edit-time]');

    if (approveBtn || rejectBtn) {
      const id     = approveBtn ? approveBtn.dataset.tsApprove : rejectBtn.dataset.tsReject;
      const action = approveBtn ? 'approve' : 'reject';
      const label  = approveBtn ? '承認' : '却下';

      if (!await showConfirm(`この申請を${label}しますか？`)) return;
      $('#ts-status').textContent = `${label}中…`;
      try {
        await adminApi(`timestamps/${id}/${action}`, {});
        $('#ts-status').textContent = `${label}しました`;
        loadRequests();
      } catch (err) {
        $('#ts-status').textContent = errorText(err);
      }
      return;
    }

    if (editTimeBtn) {
      const id      = editTimeBtn.dataset.tsEditTime;
      const current = formatSeconds(Number(editTimeBtn.dataset.tsCurrentSeconds));
      const input   = await showPrompt(`id=${id} の新しい時刻を入力してください（例: 1:23）`, current);
      if (input === null) return;
      const timeSeconds = parseTimeInput(input);
      if (timeSeconds === null) {
        $('#ts-status').textContent = '時刻の形式が不正です（例: 1:23 または 1:02:34）';
        return;
      }
      $('#ts-status').textContent = '時刻修正中…';
      try {
        await adminFetch('PATCH', `timestamps/${id}`, { timeSeconds });
        $('#ts-status').textContent = `時刻を ${formatSeconds(timeSeconds)} に修正しました`;
        loadRequests();
      } catch (err) {
        $('#ts-status').textContent = errorText(err);
      }
    }
  });

}
