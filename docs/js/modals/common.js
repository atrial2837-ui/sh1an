/**
 * @module modals/common
 * @description モーダルの開閉とフォーカス復帰の共通処理。
 */

/**
 * @param {HTMLElement} modal  hidden 属性で出し入れする要素
 * @param {object} [options]
 * @param {Array<Element|null>} [options.closeButtons] 押すと閉じる要素
 * @param {() => void} [options.hide] 閉じ方（既定は hidden）
 * @returns {{ open: (focusEl?: Element|null) => void, close: () => void }}
 */
export function createDialog(modal, { closeButtons = [], hide = () => { modal.hidden = true; } } = {}) {
  let returnFocus = null;

  const open = (focusEl) => {
    if (modal.hidden || !returnFocus) returnFocus = document.activeElement;
    modal.hidden = false;
    focusEl?.focus();
  };
  const close = () => {
    if (modal.hidden || !modal.isConnected) return;
    hide();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  };

  closeButtons.forEach(el => el?.addEventListener('click', close));
  // 背景（モーダル自身）のクリックで閉じる
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  modal._dialog = { open, close };
  return modal._dialog;
}

/** 開いていれば閉じて true を返す */
export function closeDialog(modal) {
  if (!modal || modal.hidden || !modal._dialog) return false;
  modal._dialog.close();
  return true;
}
