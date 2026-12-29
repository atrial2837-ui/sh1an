/**
 * @module playlists/requests
 * @description 「リクエスト」サブタブ（共有楽曲リクエスト）。
 */

import { $, escapeHtml, formatDateRaw } from '../../utils.js';
import { icon } from '../../icons.js';
import {
  readRequestCache, writeRequestCache, readLocalRequests, writeLocalRequests,
  addLocalRequest, hasRequestVote, markRequestVoted,
} from './store.js';
import { requestApi, RequestRejected } from './requests-api.js';

let _requestItems = null;
let _requestLoading = false;
let _requestError = '';

/** サブタブの件数表示。未取得なら空 */
export function getRequestCount() {
  return _requestItems?.length ?? '';
}

export function renderSongRequests() {
  const items = _requestItems || readRequestCache();
  return `
    <section class="song-request-board" aria-label="共有楽曲リクエスト">
      <div class="song-request-head">
        <div>
          <p class="song-request-kicker">みんなのリクエスト</p>
          <h3>歌ってほしい曲</h3>
        </div>
        <p class="song-request-copy">曲名だけでも追加できます。ほかの人のリクエストには「自分も聴きたい」で参加できます。</p>
      </div>
      <form class="song-request-form" id="song-request-form">
        <label>
          <span>曲名</span>
          <input id="song-request-title" name="title" maxlength="120" required placeholder="例：月光">
        </label>
        <label>
          <span>アーティスト</span>
          <input id="song-request-artist" name="artist" maxlength="120" placeholder="例：キタニタツヤ × はるまきごはん">
        </label>
        <label>
          <span>メモ</span>
          <textarea id="song-request-note" name="note" maxlength="240" rows="3" placeholder="おすすめ理由・聴きたい雰囲気など"></textarea>
        </label>
        <label>
          <span>名前</span>
          <input id="song-request-name" name="requesterName" maxlength="40" placeholder="任意">
        </label>
        <button class="song-request-submit" type="button" data-song-request-submit>
          ${icon('plus')} リクエストを追加
        </button>
      </form>
      ${_renderStatusMessage()}
      <div class="song-request-list" id="song-request-list">
        ${_renderSongRequestList(items)}
      </div>
    </section>`;
}

/** 入力中の内容とフォーカスを保つため、フォームには触れず状態表示と一覧だけを描き直す。
 *  別のサブタブを表示中（フォームがない）なら何もしない。 */
export function refreshSongRequests() {
  const form = $('#song-request-form');
  const list = $('#song-request-list');
  if (!form || !list) return;
  form.parentElement.querySelector('.song-request-status')?.remove();
  list.insertAdjacentHTML('beforebegin', _renderStatusMessage());
  list.innerHTML = _renderSongRequestList(_requestItems || readRequestCache());
}

function _renderStatusMessage() {
  if (_requestError) return `<p class="song-request-status is-error">${escapeHtml(_requestError)}</p>`;
  return _requestLoading ? `<p class="song-request-status">共有リストを読み込んでいます…</p>` : '';
}

function _renderSongRequestList(items) {
  if (!items.length) {
    return `
      <div class="pl-empty-state song-request-empty">
        <p>まだ共有リクエストがありません</p>
        <p class="pl-empty-hint">最初の1曲を追加して、歌ってほしい曲リストを育てられます</p>
      </div>`;
  }
  return items.map(item => {
    const voted = hasRequestVote(item.id);
    const status = item.status || 'unregistered';
    return `
      <article class="song-request-item">
        <div class="song-request-rank">
          <span>${Number(item.voteCount || 0)}</span>
          <small>votes</small>
        </div>
        <div class="song-request-main">
          <h4>${escapeHtml(item.title || '—')}</h4>
          <p>${escapeHtml(item.artist || 'アーティスト未指定')}</p>
          ${item.note ? `<blockquote>${escapeHtml(item.note)}</blockquote>` : ''}
          <div class="song-request-meta">
            <span>${escapeHtml(item.requesterName || '匿名')}</span>
            <span>${escapeHtml(_requestDateText(item.createdAt))}</span>
          </div>
        </div>
        <button class="song-request-vote${voted ? ' is-voted' : ''}" type="button"
          data-song-request-vote="${escapeHtml(String(item.id))}" ${voted ? 'disabled' : ''}>
          ${voted ? '参加済み' : '自分も聴きたい'}
        </button>
        <div class="song-request-tools">
          <div class="song-request-status-tabs" aria-label="歌唱ステータス">
            ${_requestStatusButton(item.id, status, 'singable', '歌える')}
            ${_requestStatusButton(item.id, status, 'practicing', '練習中')}
            ${_requestStatusButton(item.id, status, 'unregistered', '未登録')}
          </div>
          <button class="song-request-mini" type="button" data-song-request-edit="${escapeHtml(String(item.id))}">編集</button>
          <button class="song-request-mini danger" type="button" data-song-request-delete="${escapeHtml(String(item.id))}">削除</button>
        </div>
      </article>`;
  }).join('');
}

function _requestStatusButton(id, current, value, label) {
  return `<button class="song-request-status-btn${current === value ? ' active' : ''}" type="button"
    data-song-request-status="${escapeHtml(String(id))}" data-status="${value}">${label}</button>`;
}

function _requestDateText(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value).slice(0, 10) : formatDateRaw(d);
}

export async function loadSongRequests() {
  if (_requestLoading) return;
  _requestLoading = true;
  _requestError = '';
  refreshSongRequests();
  try {
    const items = await _fetchSongRequests();
    _requestItems = items;
    writeRequestCache(items);
  } catch (err) {
    if (err instanceof RequestRejected) {
      _requestError = `共有リストを読み込めませんでした：${err.message}`;
    } else {
      _requestItems = readLocalRequests();
      _requestError = _requestItems.length
        ? '共有APIに接続できないため、この端末の仮リクエストを表示しています'
        : '共有APIに接続できません。デプロイ環境またはD1設定を確認してください';
    }
  } finally {
    _requestLoading = false;
    refreshSongRequests();
  }
}

export async function handleSongRequestsClick(e) {
  const submit = e.target.closest('[data-song-request-submit]');
  if (submit) {
    await _submitSongRequest(submit);
    return;
  }
  const vote = e.target.closest('[data-song-request-vote]');
  if (vote && !vote.disabled) {
    await _voteSongRequest(vote);
    return;
  }
  const status = e.target.closest('[data-song-request-status]');
  if (status) {
    await _updateSongRequest(status.dataset.songRequestStatus, { status: status.dataset.status });
    return;
  }
  const edit = e.target.closest('[data-song-request-edit]');
  if (edit) {
    await _editSongRequest(Number(edit.dataset.songRequestEdit));
    return;
  }
  const del = e.target.closest('[data-song-request-delete]');
  if (del) {
    await _deleteSongRequest(Number(del.dataset.songRequestDelete));
  }
}

function _sortByVotes(items) {
  return items.sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function _submitSongRequest(button) {
  const form = $('#song-request-form');
  const title = $('#song-request-title')?.value?.trim() || '';
  const artist = $('#song-request-artist')?.value?.trim() || '';
  const note = $('#song-request-note')?.value?.trim() || '';
  const requesterName = $('#song-request-name')?.value?.trim() || '';
  if (!title) {
    _requestError = '曲名を入力してください';
    refreshSongRequests();
    $('#song-request-title')?.focus();
    return;
  }
  const buttonHtml = button.innerHTML;
  button.disabled = true;
  button.textContent = '追加中…';
  try {
    const created = await _postSongRequest({ title, artist, note, requesterName });
    _requestItems = _sortByVotes([created, ...(_requestItems || readRequestCache())]);
    writeRequestCache(_requestItems);
    _requestError = '';
    form?.reset();
  } catch (err) {
    if (err instanceof RequestRejected) {
      // 直して送り直せるよう、入力内容は残す
      _requestError = `リクエストを追加できませんでした：${err.message}`;
    } else {
      const local = addLocalRequest({ title, artist, note, requesterName });
      _requestItems = [local, ...readLocalRequests().filter(item => item.id !== local.id)];
      _requestError = '共有APIに接続できないため、この端末の仮リクエストとして保存しました';
      form?.reset();
    }
  } finally {
    button.disabled = false;
    button.innerHTML = buttonHtml;
    refreshSongRequests();
  }
}

async function _voteSongRequest(button) {
  const id = Number(button.dataset.songRequestVote);
  if (!id || hasRequestVote(id)) return;
  button.disabled = true;
  button.textContent = '反映中…';
  try {
    const updated = await _postSongRequestVote(id);
    markRequestVoted(id);
    _requestItems = _sortByVotes((_requestItems || readRequestCache()).map(item => item.id === id ? updated : item));
    writeRequestCache(_requestItems);
    _requestError = '';
  } catch (err) {
    if (err instanceof RequestRejected) {
      _requestError = `投票できませんでした：${err.message}`;
    } else {
      markRequestVoted(id);
      _requestItems = (_requestItems || readLocalRequests()).map(item =>
        item.id === id ? { ...item, voteCount: Number(item.voteCount || 0) + 1 } : item);
      writeLocalRequests(_requestItems);
      _requestError = '共有APIに接続できないため、この端末上で投票を反映しました';
    }
  } finally {
    refreshSongRequests();
  }
}

async function _editSongRequest(id) {
  const item = (_requestItems || readRequestCache()).find(x => Number(x.id) === Number(id));
  if (!item) return;
  const title = prompt('リクエスト曲', item.title || '');
  if (title === null) return;
  const artist = prompt('アーティスト名', item.artist || '');
  if (artist === null) return;
  await _updateSongRequest(id, { title, artist });
}

async function _deleteSongRequest(id) {
  const item = (_requestItems || readRequestCache()).find(x => Number(x.id) === Number(id));
  if (!item || !confirm(`「${item.title}」を削除しますか？`)) return;
  try {
    await requestApi(`/api/song-requests/${encodeURIComponent(id)}`, { method: 'DELETE' });
    _requestError = '';
  } catch (err) {
    if (err instanceof RequestRejected) {
      _requestError = `削除できませんでした：${err.message}`;
      refreshSongRequests();
      return;
    }
    writeLocalRequests(readLocalRequests().filter(x => Number(x.id) !== Number(id)));
    _requestError = '共有APIに接続できないため、この端末上で削除しました';
  }
  _requestItems = (_requestItems || readRequestCache()).filter(x => Number(x.id) !== Number(id));
  writeRequestCache(_requestItems);
  refreshSongRequests();
}

async function _updateSongRequest(id, patch) {
  try {
    const res = await requestApi(`/api/song-requests/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    _requestItems = (_requestItems || readRequestCache()).map(item =>
      Number(item.id) === Number(id) ? json.item : item);
    writeRequestCache(_requestItems);
    _requestError = '';
  } catch (err) {
    if (err instanceof RequestRejected) {
      _requestError = `変更できませんでした：${err.message}`;
    } else {
      _requestItems = (_requestItems || readLocalRequests()).map(item =>
        Number(item.id) === Number(id) ? { ...item, ...patch } : item);
      writeLocalRequests(_requestItems);
      _requestError = '共有APIに接続できないため、この端末上で変更しました';
    }
  }
  refreshSongRequests();
}

async function _fetchSongRequests() {
  const res = await requestApi('/api/song-requests?limit=80', { cache: 'no-store' });
  const json = await res.json();
  return Array.isArray(json?.items) ? json.items : [];
}

async function _postSongRequest(input) {
  const res = await requestApi('/api/song-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  return json.item;
}

async function _postSongRequestVote(id) {
  const res = await requestApi(`/api/song-requests/${encodeURIComponent(id)}/vote`, { method: 'POST' });
  const json = await res.json();
  return json.item;
}
