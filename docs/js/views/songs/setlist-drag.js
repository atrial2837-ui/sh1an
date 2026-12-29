import { state } from '../../store.js';

let _dragCleanup = null;

// ──────────────────────────────────────────────────────────────────────────────
// セトリ ドラッグ＆ドロップ並び替え（Pointer Events API）
// ──────────────────────────────────────────────────────────────────────────────

// セトリの並び替え（マイリストと同じ transform 追従方式）。
// ドラッグ中の行はポインタに追従し、他の行は CSS トランジションでシフト、
// 確定時に配列を並び替えて保存・再描画する。
export function initSetlistDrag(onReorder) {
  if (_dragCleanup) { _dragCleanup(); _dragCleanup = null; }

  const listEl = document.querySelector('.setlist-items');
  if (!listEl) return;

  let st = null;

  const cleanup = () => {
    if (!st) return;
    st.rows.forEach(r => { r.style.transform = ''; });
    st.row.classList.remove('is-dragging');
    listEl.classList.remove('is-drag-active');
    st.row.removeEventListener('pointermove', onMove);
    st.row.removeEventListener('pointerup', onEnd);
    st.row.removeEventListener('pointercancel', onCancel);
    st = null;
  };

  function onMove(e) {
    if (!st) return;
    e.preventDefault();
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.abs(dy) < 3) return; // 微小移動はクリック扱い
    st.moved = true;
    st.row.style.transform = `translateY(${dy}px)`;

    const centerY = st.mids[st.startIdx] + dy;
    let target = 0;
    for (let i = 0; i < st.mids.length; i++) {
      if (i === st.startIdx) continue;
      if (centerY > st.mids[i]) target++;
    }
    if (target !== st.targetIdx) {
      st.targetIdx = target;
      st.rows.forEach((r, i) => {
        if (i === st.startIdx) return;
        let shift = 0;
        if (st.startIdx < target && i > st.startIdx && i <= target) shift = -st.rowH;
        else if (st.startIdx > target && i >= target && i < st.startIdx) shift = st.rowH;
        r.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    }
  }

  function onEnd() {
    if (!st) return;
    const { startIdx, targetIdx, moved } = st;
    cleanup();
    if (!moved || targetIdx === startIdx) return;
    const items = state.setlist.items;
    if (startIdx < items.length) {
      const [moved2] = items.splice(startIdx, 1);
      items.splice(targetIdx, 0, moved2);
      onReorder();
    }
  }

  function onCancel() { cleanup(); }

  listEl.addEventListener('pointerdown', (e) => {
    if (st) return;
    if (e.button != null && e.button !== 0) return; // 左ボタンのみ
    // タッチは縦スクロール優先でハンドル限定、マウス等は行のどこからでも開始
    const fromHandle = !!e.target.closest('.setlist-drag-handle');
    if (e.pointerType === 'touch' && !fromHandle) return;
    // 操作ボタン・入力の上では開始しない
    if (e.target.closest('button, a, input, select, textarea')) return;
    const row = e.target.closest('.setlist-item');
    if (!row) return;
    e.preventDefault();

    const rows = Array.from(listEl.querySelectorAll('.setlist-item'));
    const startIdx = rows.indexOf(row);
    if (startIdx < 0) return;
    const mids = rows.map(r => { const rc = r.getBoundingClientRect(); return rc.top + rc.height / 2; });
    const rect = row.getBoundingClientRect();

    st = {
      rows, mids, startIdx, targetIdx: startIdx,
      startY: e.clientY,
      rowH: rect.height + (parseFloat(getComputedStyle(listEl).rowGap || getComputedStyle(listEl).gap) || 0),
      row, moved: false,
    };
    row.classList.add('is-dragging');
    listEl.classList.add('is-drag-active');
    try { row.setPointerCapture(e.pointerId); } catch (_) {}
    row.addEventListener('pointermove', onMove, { passive: false });
    row.addEventListener('pointerup', onEnd);
    row.addEventListener('pointercancel', onCancel);
  });

  _dragCleanup = cleanup;
}
