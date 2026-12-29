/**
 * @module playlists/requests
 * @description 「リクエスト」サブタブ（共有楽曲リクエスト）。
 */

import { $, escapeHtml, formatDateRaw } from '../../utils.js';
import { icon } from '../../icons.js';
import {
  readRequestCache, writeRequestCache, readLocalRequests, writeLocalRequests,
  addLocalRequest, hasRequestVote, markRequestVoted,
  readOwnerKey, saveOwnerKey, forgetOwnerKey,
} from './store.js';
import { requestApi, RequestRejected } from './requests-api.js';

/** 管理画面で付けたステータス。未登録は表示しない */
const STATUS_LABELS = { singable: '歌える', practicing: '練習中' };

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
    const status = STATUS_LABELS[item.status];
    const own = readOwnerKey(item.id) || _isLocalRequest(item.id);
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
            ${status ? `<span class="song-request-badge">${status}</span>` : ''}
            ${own ? '<span class="song-request-badge">自分の投稿</span>' : ''}
            <span>${escapeHtml(item.requesterName || '匿名')}</span>
            <span>${escapeHtml(_requestDateText(item.createdAt))}</span>
          </div>
        </div>
        <button class="song-request-vote${voted ? ' is-voted' : ''}" type="button"
          data-song-request-vote="${escapeHtml(String(item.id))}" ${voted ? 'disabled' : ''}>
          ${voted ? '参加済み' : '自分も聴きたい'}
        </button>
        ${own && _canCancel(item) ? `<button class="song-request-cancel" type="button" data-song-request-cancel="${escapeHtml(String(item.id))}">取り消す</button>` : ''}
      </article>`;
  }).join('');
}

/** ほかの人の投票後と対応開始後は取り消せない（最終的な判断はサーバーが行う） */
function _canCancel(item) {
  return Number(item.voteCount || 0) <= 1 && (item.status || 'unregistered') === 'unregistered';
}

/** 共有APIに届かず、この端末だけに残っているリクエストか */
function _isLocalRequest(id) {
  return readLocalRequests().some(item => Number(item.id) === Number(id));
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
  const cancel = e.target.closest('[data-song-request-cancel]');
  if (cancel) {
    await _cancelSongRequest(Number(cancel.dataset.songRequestCancel));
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
    const { item: created, ownerKey } = await _postSongRequest({ title, artist, note, requesterName });
    saveOwnerKey(created.id, ownerKey);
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

/** 自分の投稿を取り消す。取り消せるかどうかはサーバーが判断する */
async function _cancelSongRequest(id) {
  const items = _requestItems || readRequestCache();
  const item = items.find(x => Number(x.id) === id);
  if (!item || !confirm(`「${item.title}」のリクエストを取り消しますか？`)) return;
  const ownerKey = readOwnerKey(id);
  if (ownerKey) {
    try {
      await requestApi(`/api/song-requests/${id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerKey }),
      });
    } catch (err) {
      _requestError = err instanceof RequestRejected
        ? `取り消せませんでした：${err.message}`
        : '通信できないため取り消せませんでした。時間をおいて試してください';
      refreshSongRequests();
      return;
    }
    forgetOwnerKey(id);
  } else {
    writeLocalRequests(readLocalRequests().filter(x => Number(x.id) !== id));
  }
  _requestError = '';
  _requestItems = items.filter(x => Number(x.id) !== id);
  writeRequestCache(_requestItems);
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
  return res.json();
}

async function _postSongRequestVote(id) {
  const res = await requestApi(`/api/song-requests/${encodeURIComponent(id)}/vote`, { method: 'POST' });
  const json = await res.json();
  return json.item;
}
