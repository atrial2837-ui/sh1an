/**
 * @module playlists/drag
 * @description マイリストのドラッグ並び替え（Pointer Events ベース）。
 */

import { getPlaylists, savePlaylists } from './store.js';

/* ── ドラッグ並び替え ──────────────────────────────────────────────────────
 * ドラッグ中の行は transform でポインタに追従し、他の行は CSS トランジションで
 * 滑らかにシフト表示する。DOM の並び替えと保存はドロップ確定時に一度だけ行う。 */

export function initDragSort(panel, onReorder) {
  _onReorder = onReorder;
  panel.querySelectorAll('.pl-stream-list').forEach(list => {
    list.addEventListener('pointerdown', _onDragStart, { passive: false });
  });
}

let _dragState = null;
let _onReorder = null;

function _onDragStart(e) {
  if (_dragState) return; // 多重ドラッグ防止
  const handle = e.target.closest('.pl-drag-handle');
  if (!handle) return;
  const row = handle.closest('.pl-stream-row');
  const list = handle.closest('.pl-stream-list');
  if (!row || !list) return;

  e.preventDefault();

  const rows = Array.from(list.querySelectorAll('.pl-stream-row'));
  const startIdx = rows.indexOf(row);
  if (startIdx < 0) return;

  // ドラッグ開始時点の各行の中心 Y（固定値として使う — レイアウトは動かさないので不変）
  const mids = rows.map(r => {
    const rc = r.getBoundingClientRect();
    return rc.top + rc.height / 2;
  });
  const rowRect = row.getBoundingClientRect();

  _dragState = {
    list, row, rows, mids, startIdx,
    targetIdx: startIdx,
    startY: e.clientY,
    rowH: rowRect.height + (parseFloat(getComputedStyle(list).rowGap || getComputedStyle(list).gap) || 0),
    plId: row.dataset.plId,
    moved: false,
  };

  row.classList.add('is-dragging');
  list.classList.add('is-drag-active');
  try { row.setPointerCapture(e.pointerId); } catch (_) { /* 合成イベント等 */ }

  row.addEventListener('pointermove', _onDragMove, { passive: false });
  row.addEventListener('pointerup', _onDragEnd);
  row.addEventListener('pointercancel', _onDragCancel);
}

function _onDragMove(e) {
  const st = _dragState;
  if (!st) return;
  e.preventDefault();

  const dy = e.clientY - st.startY;
  if (!st.moved && Math.abs(dy) < 3) return; // 微小移動はクリック扱い
  st.moved = true;
  st.row.style.transform = `translateY(${dy}px)`;

  // ドラッグ中の行の中心位置から挿入先インデックスを決定
  const centerY = st.mids[st.startIdx] + dy;
  let target = 0;
  for (let i = 0; i < st.mids.length; i++) {
    if (i === st.startIdx) continue;
    if (centerY > st.mids[i]) target++;
  }

  if (target !== st.targetIdx) {
    st.targetIdx = target;
    // 間にある行をシフト表示（CSS transition で滑らかに動く）
    st.rows.forEach((r, i) => {
      if (i === st.startIdx) return;
      let shift = 0;
      if (st.startIdx < target && i > st.startIdx && i <= target) shift = -st.rowH;
      else if (st.startIdx > target && i >= target && i < st.startIdx) shift = st.rowH;
      r.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  }
}

function _onDragEnd() {
  const st = _dragState;
  if (!st) return;
  const { plId, startIdx, targetIdx, moved } = st;
  _cleanupDrag();
  if (!moved || targetIdx === startIdx) return;

  const lists = getPlaylists();
  const pl = lists.find(p => p.id === plId);
  if (pl && startIdx < pl.streams.length) {
    const arr = pl.streams.slice();
    const [item] = arr.splice(startIdx, 1);
    arr.splice(targetIdx, 0, item);
    pl.streams = arr;
    savePlaylists(lists);
  }
  _onReorder?.();
}

function _onDragCancel() {
  _cleanupDrag();
}

function _cleanupDrag() {
  const st = _dragState;
  if (!st) return;
  st.rows.forEach(r => { r.style.transform = ''; });
  st.row.classList.remove('is-dragging');
  st.list.classList.remove('is-drag-active');
  st.row.removeEventListener('pointermove', _onDragMove);
  st.row.removeEventListener('pointerup', _onDragEnd);
  st.row.removeEventListener('pointercancel', _onDragCancel);
  _dragState = null;
}
