/**
 * @module player/setlist
 * @description ビューワー右側のセットリストと、タイムスタンプの修正申請。
 */

import { $, escapeHtml } from '../utils.js';
import { icon } from '../icons.js';
import { createDialog } from '../modals/common.js';
import { sv } from './state.js';
import { fmtTs, parseTs, parseTsCommentLine, matchSongIdx } from './timestamps.js';

const SV_SETLIST_COLLAPSED_KEY = 'sh1anViewerSetlistCollapsed';

function _svTsKey(stream) {
  return `sh1an-ts-${stream.channel || ''}-${stream.index || ''}`;
}

function _svLoadTs(stream) {
  try { return JSON.parse(localStorage.getItem(_svTsKey(stream)) || 'null') || {}; }
  catch (_) { return {}; }
}

/** 曲ごとの開始秒（公式 → 静的データ → 保存済みの順）。不明は null */
export function songStarts(stream) {
  const saved = _svLoadTs(stream);
  return (stream?.songs || []).map((song, i) => {
    const t = sv.communityTs[i]?.[0]?.timeSeconds ?? song.t ?? saved[i];
    return t == null || !Number.isFinite(Number(t)) ? null : Number(t);
  });
}

function _svSongRow(song, i) {
  const isCurrent = i === sv.curSongIdx;
  // 公式タイムスタンプ = 管理者登録（承認済み）の先頭。個人メモ編集は廃止し、
  // 表示は公式のみ。ズレている場合はユーザーは「修正申請」のみ行える。
  const official = (sv.communityTs[i] || [])[0];
  const seek = official != null
    ? `<button class="sv-ts-badge" data-idx="${i}" data-action="seek" data-seconds="${official.timeSeconds}" title="${escapeHtml(fmtTs(official.timeSeconds))} に移動">${escapeHtml(fmtTs(official.timeSeconds))}</button>`
    : '<span class="sv-ts-none" aria-hidden="true">--:--</span>';
  return `<div class="sv-song${isCurrent ? ' is-current' : ''}" data-idx="${i}">
    <span class="sv-song-num">${i + 1}</span>
    <div class="sv-song-info">
      <span class="sv-song-title">${escapeHtml(song.title)}</span>
      <span class="sv-song-artist">${escapeHtml(song.artist)}</span>
    </div>
    <div class="sv-song-actions">
      ${seek}
    </div>
  </div>`;
}

export function refreshSetlist(stream) {
  const setlistEl = $('#sv-setlist');
  if (setlistEl) setlistEl.innerHTML = stream.songs.map((s, i) => _svSongRow(s, i)).join('');
}

/** セットリスト内で現在再生中の曲をハイライト（DOM更新なし） */
export function highlightCurrentSong(idx) {
  const setlistEl = $('#sv-setlist');
  if (!setlistEl) return;
  const songs = setlistEl.querySelectorAll('.sv-song');
  songs.forEach((el, i) => el.classList.toggle('is-current', i === idx));
}

export function setSetlistCollapsed(collapsed) {
  sv.setlistCollapsed = !!collapsed;
  try { localStorage.setItem(SV_SETLIST_COLLAPSED_KEY, sv.setlistCollapsed ? '1' : '0'); } catch (_) {}
  const panel = $('#stream-viewer .sv-panel');
  const btn = $('#sv-setlist-toggle');
  if (panel) panel.classList.toggle('is-setlist-collapsed', sv.setlistCollapsed);
  if (btn) {
    btn.textContent = sv.setlistCollapsed ? '開く' : '畳む';
    btn.title = sv.setlistCollapsed ? 'セットリストを開く' : 'セットリストを折りたたむ';
    btn.setAttribute('aria-expanded', String(!sv.setlistCollapsed));
  }
}

export function applySetlistCollapsed() {
  try { sv.setlistCollapsed = localStorage.getItem(SV_SETLIST_COLLAPSED_KEY) === '1'; } catch (_) {}
  setSetlistCollapsed(sv.setlistCollapsed);
}

const _svCommunityTsCache = new Map();

/**
 * 特定の配信枠の承認済みコミュニティタイムスタンプを取得し sv.communityTs に格納する。
 * 取得後に sv-setlist を再描画する。
 *
 * @param {object} stream
 */
export async function loadCommunityTs(stream) {
  sv.communityTs = {};
  if (!stream?.channel || stream?.index == null) return;
  const cacheKey = `${stream.channel}:${stream.index}`;
  let items = _svCommunityTsCache.get(cacheKey);
  if (!items) {
    try {
      const url = `/api/timestamps/${encodeURIComponent(stream.channel)}/${stream.index}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      // 応答は配信ごとの入れ物に集める（後から開いた配信に混ざらないように）
      items = {};
      for (const item of (data.items || [])) {
        if (!items[item.songIndex]) items[item.songIndex] = [];
        items[item.songIndex].push({ timeSeconds: item.timeSeconds, note: item.note ?? null });
      }
      _svCommunityTsCache.set(cacheKey, items);
    } catch (_) { return; /* ネットワークエラーは無視 */ }
  }
  // stream-viewer が同じ配信のままの場合のみ反映
  if ($('#stream-viewer')?._currentStream !== stream) return;
  sv.communityTs = items;
  refreshSetlist(stream);
  updateBulkBtn(stream);
}

// ─── 修正申請 ────────────────────────────────────────────────────────────────

/** 修正申請ボタンの表示状態を更新する（曲があれば常に表示・常に「修正申請」） */
function updateBulkBtn(stream) {
  const btn = $('#sv-cts-bulk-btn');
  if (!btn || !stream?.songs?.length) return;
  btn.textContent = '修正申請';
  btn.hidden = false;
}

/** 全曲まとめてタイムスタンプを申請するモーダルを表示する */
export function showBulkProposeModal(stream) {
  $('#sv-bulk-modal')?.remove();

  const localTs = _svLoadTs(stream); // 一括入力で保存済みのタイムスタンプ

  // 曲選択プルダウン（個別申請用のジャンプ）。「全曲をまとめて」が既定。
  const songOptions = stream.songs.map((song, idx) =>
    `<option value="${idx}">${idx + 1}. ${escapeHtml(song.title)}${song.artist ? ' / ' + escapeHtml(song.artist) : ''}</option>`
  ).join('');

  const rows = stream.songs.map((song, idx) => {
    const localVal = localTs[idx] != null ? fmtTs(localTs[idx]) : '';
    const communityVal = sv.communityTs[idx]?.[0]?.timeSeconds != null
      ? fmtTs(sv.communityTs[idx][0].timeSeconds) : '';
    const prefill = localVal || communityVal;
    return `
      <div class="sv-bulk-row" data-idx="${idx}">
        <span class="sv-bulk-num">${idx + 1}</span>
        <span class="sv-bulk-title" title="${escapeHtml(song.title)}">${escapeHtml(song.title)}</span>
        <input class="sv-bulk-ts-input" type="text" value="${escapeHtml(prefill)}"
          placeholder="0:00" autocomplete="off" data-bulk-ts-idx="${idx}">
        <button class="sv-bulk-ts-now" type="button" title="現在時刻を入力" data-bulk-now="${idx}">${icon('time')}</button>
      </div>`;
  }).join('');

  const modal = document.createElement('div');
  modal.id = 'sv-bulk-modal';
  modal.className = 'sv-cts-modal-overlay';
  modal.innerHTML = `
    <div class="sv-cts-modal-box sv-bulk-modal-box" role="dialog" aria-modal="true"
      aria-label="修正申請">
      <div class="sv-cts-modal-head">
        <span class="sv-cts-modal-title">修正申請</span>
        <button class="sv-cts-modal-close" type="button" aria-label="閉じる">${icon('close')}</button>
      </div>
      <label class="sv-cts-modal-label">
        曲を選ぶ（個別申請）／そのまま全曲まとめて申請も可
        <select class="sv-cts-modal-input" id="sv-bulk-song-jump">
          <option value="">全曲をまとめて</option>
          ${songOptions}
        </select>
      </label>
      <details class="sv-paste-area">
        <summary class="sv-paste-summary">配信コメントから一括入力</summary>
        <textarea class="sv-paste-textarea" placeholder="配信のタイムスタンプコメントを貼り付け&#10;例: 23:16　微かなカオリ / Perfume　27:58"></textarea>
        <div class="sv-paste-btns">
          <button class="sv-paste-apply btn ghost" type="button">解析して入力</button>
          <span class="sv-paste-result" hidden></span>
        </div>
      </details>
      <p class="sv-bulk-hint">タイムスタンプを入力して一括申請できます。空欄の曲はスキップされます。</p>
      <div class="sv-bulk-rows">${rows}</div>
      <label class="sv-cts-modal-label" style="margin-top:10px">
        共通コメント（任意・200文字以内）
        <input class="sv-cts-modal-input" id="sv-bulk-note" type="text" maxlength="200" placeholder="">
      </label>
      <p class="sv-cts-modal-hint">提案は管理者の審査後に公開されます。</p>
      <div class="sv-cts-modal-btns">
        <button class="sv-cts-modal-submit" id="sv-bulk-submit" type="button">一括申請する</button>
        <button class="sv-cts-modal-cancel" type="button">キャンセル</button>
      </div>
      <p class="sv-cts-modal-status" id="sv-bulk-status" hidden></p>
    </div>
  `;
  document.body.appendChild(modal);

  const dialog = createDialog(modal, {
    closeButtons: [modal.querySelector('.sv-cts-modal-close'), modal.querySelector('.sv-cts-modal-cancel')],
    hide: () => modal.remove(),
  });
  dialog.open();


  // 曲選択プルダウン: 選んだ曲の入力欄へスクロール＆フォーカス（個別申請）
  modal.querySelector('#sv-bulk-song-jump')?.addEventListener('change', (e) => {
    modal.querySelectorAll('.sv-bulk-row.is-target').forEach(el => el.classList.remove('is-target'));
    const v = e.target.value;
    if (v === '') return;
    const row = modal.querySelector(`.sv-bulk-row[data-idx="${v}"]`);
    if (row) {
      row.classList.add('is-target');
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
      row.querySelector('.sv-bulk-ts-input')?.focus();
    }
  });

  // 配信コメント貼り付け → タイムスタンプ一括入力
  modal.querySelector('.sv-paste-apply').addEventListener('click', () => {
    const text = modal.querySelector('.sv-paste-textarea')?.value || '';
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    let matched = 0;
    for (const line of lines) {
      const parsed = parseTsCommentLine(line);
      if (!parsed) continue;
      const idx = matchSongIdx(parsed.title, parsed.artist, stream.songs);
      if (idx >= 0) {
        const input = modal.querySelector(`[data-bulk-ts-idx="${idx}"]`);
        if (input) { input.value = parsed.start; matched++; }
      }
    }
    const result = modal.querySelector('.sv-paste-result');
    if (result) {
      result.textContent = matched > 0
        ? `${lines.length}行を解析 → ${matched}曲に入力しました`
        : '一致する曲が見つかりませんでした';
      result.hidden = false;
    }
  });

  // ⏱ ボタン：現在時刻を入力欄にセット
  modal.querySelector('.sv-bulk-rows').addEventListener('click', e => {
    const btn = e.target.closest('[data-bulk-now]');
    if (!btn) return;
    const idx = parseInt(btn.dataset.bulkNow, 10);
    const time = sv.player?.getCurrentTime?.();
    if (time != null) {
      const input = modal.querySelector(`[data-bulk-ts-idx="${idx}"]`);
      if (input) input.value = fmtTs(Math.floor(time));
    }
  });

  modal.querySelector('#sv-bulk-submit').addEventListener('click', async () => {
    const note = modal.querySelector('#sv-bulk-note').value.trim() || null;
    const statusEl = modal.querySelector('#sv-bulk-status');
    const submitBtn = modal.querySelector('#sv-bulk-submit');

    // 入力値を収集
    const entries = [];
    modal.querySelectorAll('[data-bulk-ts-idx]').forEach(input => {
      const idx = parseInt(input.dataset.bulkTsIdx, 10);
      const sec = parseTs(input.value.trim());
      if (sec !== null) entries.push({ songIndex: idx, timeSeconds: sec });
    });

    if (!entries.length) {
      statusEl.textContent = 'タイムスタンプが1つも入力されていません';
      statusEl.className = 'sv-cts-modal-status error';
      statusEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = `申請中… (0/${entries.length})`;
    statusEl.hidden = true;

    let succeeded = 0;
    let failed = 0;
    await Promise.all(entries.map(async entry => {
      try {
        const res = await fetch(
          `/api/timestamps/${encodeURIComponent(stream.channel)}/${stream.index}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ songIndex: entry.songIndex, timeSeconds: entry.timeSeconds, submitterNote: note }),
          }
        );
        if (res.ok) succeeded++; else failed++;
      } catch (_) { failed++; }
      submitBtn.textContent = `申請中… (${succeeded + failed}/${entries.length})`;
    }));

    if (failed === 0) {
      statusEl.textContent = `${succeeded}曲分のタイムスタンプを申請しました！審査後に公開されます。`;
      statusEl.className = 'sv-cts-modal-status success';
      submitBtn.hidden = true;
      modal.querySelector('.sv-cts-modal-cancel').textContent = '閉じる';
    } else {
      statusEl.textContent = `${succeeded}件成功 / ${failed}件失敗。失敗分を再試行してください。`;
      statusEl.className = 'sv-cts-modal-status error';
      submitBtn.disabled = false;
      submitBtn.textContent = '一括申請する';
    }
    statusEl.hidden = false;
  });
}
