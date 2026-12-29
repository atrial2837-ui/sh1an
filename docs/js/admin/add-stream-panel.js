/**
 * @module admin/add-stream-panel
 * @description 「歌枠を追加」パネル。曲リストの確認と D1 への登録。
 */

import { $, adminApi, errorText, escapeHtml, showConfirm } from './ui.js';
import { CHANNELS, DEFAULT_CHANNEL } from '../config.js';
import { toDay } from './site-compare.js';

const MATCH_LABELS = { exact: '登録済みの曲', title: '曲名が一致', ambiguous: '候補が複数', new: '新しい曲' };

function streamFormData() {
  return {
    channelCode: $('#channel').value,
    streamedOn: $('#streamed-on').value,
    sourceIndex: $('#source-index').value,
    title: $('#stream-title').value,
    url: $('#stream-url').value,
    songsText: $('#songs-text').value,
  };
}

function renderPreview(rows) {
  $('#preview-box').innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>#</th><th>曲</th><th>歌手</th><th>キー</th><th>ジャンル</th><th>判定</th></tr></thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${row.position}</td>
              <td>${escapeHtml(row.title)}</td>
              <td>${escapeHtml(row.artist || '')}</td>
              <td>${escapeHtml(row.displayKey || '')}</td>
              <td>${escapeHtml(row.genre || '')}</td>
              <td>${escapeHtml(MATCH_LABELS[row.match] || row.match)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

/** @param {{ onAdded?: () => void }} [options] - 登録できたあとに呼ぶ */
export function initAddStreamPanel({ onAdded } = {}) {
  const status = $('#stream-status');
  // valueAsDate は UTC の日付になり、日本の朝は前日が入る
  $('#streamed-on').value = toDay(new Date());
  $('#channel').innerHTML = Object.values(CHANNELS)
    .map((channel) => `<option value="${escapeHtml(channel.id)}">${escapeHtml(channel.label)}</option>`).join('');
  $('#channel').value = DEFAULT_CHANNEL;

  $('#preview-stream').addEventListener('click', async () => {
    status.textContent = '確認中…';
    try {
      const data = await adminApi('preview-stream', streamFormData());
      renderPreview(data.songs);
      status.textContent = `${data.songs.length}曲を確認しました。`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  });

  $('#submit-stream').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!await showConfirm('この歌枠をD1に登録します。よろしいですか？')) return;
    button.disabled = true;
    status.textContent = '登録中…';
    try {
      const data = await adminApi('streams', streamFormData());
      status.textContent = `登録しました（${data.count}曲）。公開サイトに出すには、概要の「静的データ生成を開始」を押してください。`;
      $('#preview-box').innerHTML = '';
      onAdded?.();
    } catch (error) {
      status.textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  });
}
