/**
 * @module admin/ui
 * @description 管理画面の各パネルが共有する DOM / 通信ヘルパー。
 */

import { $, escapeHtml } from '../utils.js';

export { $, escapeHtml };

const tokenInput = () => /** @type {HTMLInputElement|null} */ ($('#admin-token'));

/** 管理トークン欄を localStorage と同期する。 */
export function initAdminToken() {
  const input = tokenInput();
  if (!input) return;
  input.value = localStorage.getItem('adminToken') || '';
  input.addEventListener('input', () => localStorage.setItem('adminToken', input.value));
}

/**
 * Admin API を呼ぶ。失敗時は Error を投げ、応答本文を error.data に載せる。
 *
 * @param {string} method
 * @param {string} path - `/api/admin/` 以降
 * @param {object} [body]
 */
export async function adminFetch(method, path, body) {
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-admin-token': tokenInput()?.value || '',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data;
  try {
    data = await res.json();
  } catch (_) {
    throw new Error(`APIの応答を読み取れませんでした（HTTP ${res.status}）`);
  }
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { data, status: res.status });
  return data;
}

/** body があれば POST、なければ GET。 */
export const adminApi = (path, body) => adminFetch(body ? 'POST' : 'GET', path, body);

/** エラーを表示用の文字列にする。 */
export const errorText = (error) => `エラー: ${error?.message || error}`;

/**
 * 確認ダイアログ。window.confirm はブラウザ側で抑止されることがあるため使わない。
 *
 * @param {string} message
 * @returns {Promise<boolean>}
 */
export function showConfirm(message) {
  $('#confirm-dialog-input').hidden = true;
  return openDialog(message);
}

/**
 * 1行の入力ダイアログ。
 *
 * @param {string} message
 * @param {string} value - 初期値
 * @returns {Promise<string|null>} キャンセルなら null
 */
export async function showPrompt(message, value) {
  const input = /** @type {HTMLInputElement} */ ($('#confirm-dialog-input'));
  input.hidden = false;
  input.value = value;
  return await openDialog(message) ? input.value : null;
}

/** @param {string} message @returns {Promise<boolean>} */
function openDialog(message) {
  const dialog = /** @type {HTMLDialogElement} */ ($('#confirm-dialog'));
  $('#confirm-dialog-msg').textContent = message;
  $('#confirm-dialog-cancel').onclick = () => dialog.close();
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
  });
}

/** 状態一覧の1行。 */
export function statusRow(label, value, tone = '') {
  return `<div class="admin-status-row ${tone}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
}
