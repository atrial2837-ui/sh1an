/**
 * @module admin/song-request-panel
 * @description 「曲リクエスト」パネル。閲覧者から届いた曲のステータス変更・修正・削除。
 */

import { $, adminApi, adminFetch, errorText, escapeHtml, showConfirm } from './ui.js';
import { setNavCount } from './nav.js';

const STATUS_LABELS = { unregistered: '未登録', practicing: '練習中', singable: '歌える' };

let _items = [];

const setStatus = (text) => { $('#song-request-status').textContent = text; };

function render() {
  $('#song-request-count').textContent = `${_items.length}件`;
  setNavCount('nav-song-requests', _items.filter((item) => item.status === 'unregistered').length);
  $('#song-request-table').innerHTML = !_items.length
    ? '<p class="admin-note">届いているリクエストはありません</p>'
    : `
    <table class="admin-table song-request-table">
      <thead><tr><th>票</th><th>曲名</th><th>アーティスト</th><th>ステータス</th><th>メモ・名前</th><th>操作</th></tr></thead>
      <tbody>${_items.map(renderRow).join('')}</tbody>
    </table>`;
}

function renderRow(item) {
  const options = Object.entries(STATUS_LABELS).map(([value, label]) =>
    `<option value="${value}"${value === item.status ? ' selected' : ''}>${label}</option>`).join('');
  return `
    <tr data-song-request="${item.id}">
      <td>${Number(item.voteCount)}</td>
      <td><input data-field="title" aria-label="曲名" maxlength="120" value="${escapeHtml(item.title)}"></td>
      <td><input data-field="artist" aria-label="アーティスト" maxlength="120" value="${escapeHtml(item.artist || '')}"></td>
      <td><select data-field="status" aria-label="ステータス">${options}</select></td>
      <td>${escapeHtml(item.note || '—')}<br><small>${escapeHtml(item.requesterName || '匿名')}・${escapeHtml(String(item.createdAt || '').slice(0, 10))}</small></td>
      <td>
        <button class="btn primary" data-action="save" type="button">保存</button>
        <button class="btn ghost" data-action="delete" type="button">削除</button>
      </td>
    </tr>`;
}

export async function loadSongRequests() {
  setStatus('読み込み中…');
  try {
    _items = (await adminApi('song-requests')).items;
    render();
    setStatus('');
  } catch (err) {
    setStatus(errorText(err));
  }
}

async function save(row, item) {
  const patch = Object.fromEntries([...row.querySelectorAll('[data-field]')].map((el) => [el.dataset.field, el.value]));
  setStatus('保存中…');
  const saved = (await adminFetch('PATCH', `song-requests/${item.id}`, patch)).item;
  // ほかの行の入力中の内容を消さないよう、一覧は描き直さない
  _items = _items.map((other) => (other.id === saved.id ? saved : other));
  row.outerHTML = renderRow(saved);
  setNavCount('nav-song-requests', _items.filter((other) => other.status === 'unregistered').length);
  setStatus(`「${saved.title}」を保存しました`);
}

async function remove(row, item) {
  if (!await showConfirm(`「${item.title}」のリクエストを削除しますか？元に戻せません。`)) return;
  setStatus('削除中…');
  await adminFetch('DELETE', `song-requests/${item.id}`);
  _items = _items.filter((other) => other.id !== item.id);
  if (_items.length) row.remove();
  else render();
  $('#song-request-count').textContent = `${_items.length}件`;
  setNavCount('nav-song-requests', _items.filter((other) => other.status === 'unregistered').length);
  setStatus(`「${item.title}」を削除しました`);
}

export function initSongRequestPanel() {
  loadSongRequests();
  $('#song-request-table').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const row = button.closest('[data-song-request]');
    const item = _items.find((other) => other.id === Number(row.dataset.songRequest));
    button.disabled = true;
    try {
      await (button.dataset.action === 'save' ? save(row, item) : remove(row, item));
    } catch (err) {
      setStatus(errorText(err));
    } finally {
      button.disabled = false;
    }
  });
}
