/**
 * @module admin/stream-panel
 * @description 「歌枠・セトリ編集」パネル。配信情報とセトリの編集、歌枠の削除。
 */

import { CHANNELS, DEFAULT_CHANNEL } from '../config.js';
import { GENRE_LIST } from '../domain-compat.js';
import { $, adminApi, errorText, escapeHtml, showConfirm } from './ui.js';
import { streamOptionLabel } from './timestamp-marker.js';
import {
  insertSetlistRow,
  mergeTextRows,
  moveSetlistRow,
  parseSetlistText,
  removeSetlistRow,
  serializeSetlistRows,
  updateSetlistRow,
} from './setlist-rows.js';

const REGENERATE_NOTE = '公開サイトに出すには、概要の「静的データ生成を開始」を押してください。';
const EMPTY_OPTION = '<option value="">先に読み込んでください</option>';

/** 編集中の歌枠。未選択なら null */
let stream = null;
/** @type {(import('./setlist-rows.js').SetlistRow & { rowId?: number })[]} */
let rows = [];
let savedRows = [];
/** 読み込みの世代。古い応答が後から届いても捨てられるようにする */
let loadSeq = 0;
let onChanged = () => {};

const infoFields = () => ({
  streamedOn: $('#edit-streamed-on').value,
  sourceIndex: $('#edit-source-index').value,
  title: $('#edit-stream-title').value,
  url: $('#edit-stream-url').value,
});
let savedInfo = '';

const setlistDirty = () => JSON.stringify(rows) !== JSON.stringify(savedRows);
const isDirty = () => !!stream && (setlistDirty() || JSON.stringify(infoFields()) !== savedInfo);
const streamName = () => `第${stream.source_index ?? '-'}枠「${stream.title || 'タイトルなし'}」`;

/* ─── 歌枠の選択 ─────────────────────────────────────────────────────────── */

function closeEditor() {
  loadSeq++;
  stream = null;
  rows = savedRows = [];
  $('#stream-edit-wrap').hidden = true;
  $('#stream-edit-badge').textContent = '選択中なし';
}

function resetSelect() {
  closeEditor();
  $('#stream-select').innerHTML = EMPTY_OPTION;
  $('#stream-select').disabled = true;
}

/** 歌枠の一覧を読み込む。selectId があればその枠を選んだ状態にする。 */
async function loadStreams(selectId) {
  const channelCode = $('#edit-channel').value;
  const { streams } = await adminApi(`streams?channelCode=${encodeURIComponent(channelCode)}`);
  if (channelCode !== $('#edit-channel').value) return;
  const select = $('#stream-select');
  select.innerHTML = streams.length
    ? `<option value="">歌枠を選んでください（${streams.length}件）</option>` + streams.map((s) =>
      `<option value="${s.id}">${escapeHtml(streamOptionLabel(s, null))}</option>`).join('')
    : '<option value="">歌枠がありません</option>';
  select.disabled = !streams.length;
  if (selectId) select.value = String(selectId);
}

async function openStream(id) {
  const seq = ++loadSeq;
  $('#stream-edit-status').textContent = '読み込み中…';
  const data = await adminApi(`streams/${id}/songs`);
  if (seq !== loadSeq) return;

  stream = data.stream;
  $('#edit-streamed-on').value = stream.streamed_on || '';
  $('#edit-source-index').value = stream.source_index ?? '';
  $('#edit-stream-title').value = stream.title || '';
  $('#edit-stream-url').value = stream.url || '';
  savedInfo = JSON.stringify(infoFields());

  rows = data.songs.map(({ id: rowId, title, artist, displayKey, genre }) => ({ rowId, title, artist, displayKey, genre }));
  savedRows = rows;
  closeTextBox();
  renderRows();

  for (const status of ['#stream-edit-status', '#stream-meta-status', '#setlist-status']) $(status).textContent = '';
  $('#stream-edit-badge').textContent = `編集中: #${stream.source_index ?? '-'}`;
  $('#stream-edit-wrap').hidden = false;
}

/** 編集中の枠を閉じ、一覧を読み直す。 */
async function reloadList() {
  const status = $('#stream-edit-status');
  resetSelect();
  status.textContent = '読み込み中…';
  try {
    await loadStreams();
    status.textContent = '';
  } catch (error) {
    status.textContent = errorText(error);
  }
}

/** 画面を開いたとき、まだ一覧が無ければ読み込む。 */
export function openStreamPanel() {
  if ($('#stream-select').disabled) reloadList();
}

/** 未保存の変更を捨ててよいか確かめる。 */
const confirmDiscard = async () => !isDirty() || showConfirm(`${streamName()}に未保存の変更があります。破棄しますか？`);

function initSelection() {
  const channel = $('#edit-channel');
  const select = $('#stream-select');
  let lastChannel = channel.value;

  $('#load-streams').addEventListener('click', async () => {
    if (await confirmDiscard()) await reloadList();
  });

  channel.addEventListener('change', async () => {
    const next = channel.value;
    channel.value = lastChannel;
    if (!await confirmDiscard()) return;
    channel.value = lastChannel = next;
    await reloadList();
  });

  select.addEventListener('change', async () => {
    const id = Number(select.value);
    if (!await confirmDiscard()) {
      select.value = String(stream.id);
      return;
    }
    closeEditor();
    if (!id) return;
    try {
      await openStream(id);
    } catch (error) {
      select.value = '';
      $('#stream-edit-status').textContent = errorText(error);
    }
  });

  const tabs = [...document.querySelectorAll('[data-stab]')];
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      $('#stab-info').hidden = tab.dataset.stab !== 'info';
      $('#stab-setlist').hidden = tab.dataset.stab !== 'setlist';
    });
  }

  window.addEventListener('beforeunload', (event) => { if (isDirty()) event.preventDefault(); });
}

/* ─── 配信情報 ───────────────────────────────────────────────────────────── */

function initInfo() {
  const status = $('#stream-meta-status');

  $('#save-stream-meta').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!stream || !await showConfirm(`${streamName()}の配信情報を更新します。よろしいですか？`)) return;
    const { id } = stream;
    button.disabled = true;
    status.textContent = '保存中…';
    try {
      const fields = infoFields();
      const data = await adminApi('streams/metadata', { streamId: id, ...fields });
      if (stream?.id !== id) return;
      stream = data.stream;
      savedInfo = JSON.stringify(fields);
      $('#stream-edit-badge').textContent = `編集中: #${stream.source_index ?? '-'}`;
      status.textContent = `保存しました。${REGENERATE_NOTE}`;
      onChanged();
      await loadStreams(id);
    } catch (error) {
      status.textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  });

  $('#delete-stream').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!stream) return;
    const message = `${streamName()}を削除します。\n`
      + `セトリ ${savedRows.length}曲と、この枠のタイムスタンプも一緒に消えます。\n`
      + 'この操作は取り消せません。よろしいですか？';
    if (!await showConfirm(message)) return;
    button.disabled = true;
    status.textContent = '削除中…';
    try {
      const { deleted } = await adminApi('streams/delete', { streamId: stream.id });
      resetSelect();
      $('#stream-edit-status').textContent = `第${deleted.sourceIndex ?? '-'}枠（${deleted.songCount}曲）を削除しました。${REGENERATE_NOTE}`;
      onChanged();
      await loadStreams();
    } catch (error) {
      (stream ? status : $('#stream-edit-status')).textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  });
}

/* ─── セトリ ─────────────────────────────────────────────────────────────── */

function rowHtml(row, i) {
  const n = i + 1;
  const cell = (field, label, extra = '') => `
    <td><input class="admin-compact-input" data-setlist-field="${field}" data-setlist-index="${i}"
      value="${escapeHtml(row[field])}" aria-label="${n}曲目の${label}" ${extra}></td>`;
  return `
    <tr data-setlist-row="${i}">
      <td class="setlist-handle" draggable="true" title="ドラッグで並び替え" aria-hidden="true">⠿</td>
      <td class="setlist-pos">${n}</td>
      ${cell('title', '曲名')}
      ${cell('artist', 'アーティスト')}
      ${cell('displayKey', 'キー', 'placeholder="原キー / +2"')}
      ${cell('genre', 'ジャンル', 'list="setlist-genre-list"')}
      <td class="setlist-ops">
        <button class="btn ghost" type="button" data-setlist-move="-1" data-setlist-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="${n}曲目を上へ">↑</button>
        <button class="btn ghost" type="button" data-setlist-move="1" data-setlist-index="${i}" ${n === rows.length ? 'disabled' : ''} aria-label="${n}曲目を下へ">↓</button>
        <button class="btn ghost" type="button" data-setlist-insert="${n}" aria-label="${n}曲目の下に追加" title="この下に追加">＋</button>
        <button class="btn ghost setlist-remove" type="button" data-setlist-remove="${i}" aria-label="${n}曲目を外す" title="外す">✕</button>
      </td>
    </tr>`;
}

/** @param {string} [focus] - 描画後にフォーカスする要素（描き直しで操作位置を見失わないため） */
function renderRows(focus) {
  const wrap = $('#setlist-rows-wrap');
  wrap.innerHTML = rows.length ? `
    <div class="admin-table-wrap">
      <table class="admin-table setlist-table">
        <thead><tr><th></th><th>#</th><th>曲名</th><th>アーティスト</th><th>キー</th><th>ジャンル</th><th></th></tr></thead>
        <tbody>${rows.map(rowHtml).join('')}</tbody>
      </table>
    </div>
    <datalist id="setlist-genre-list">${GENRE_LIST.map((g) => `<option value="${escapeHtml(g)}"></option>`).join('')}</datalist>`
    : '<p class="admin-note">曲がありません。「＋ 曲を追加」か「テキストで一括編集」から追加してください。</p>';
  $('#setlist-count').textContent = `${rows.length}曲`;
  if (focus) wrap.querySelector(focus)?.focus();
}

function showDirtyState() {
  $('#setlist-status').textContent = setlistDirty() ? '未保存の変更があります。「セトリを保存」で確定します。' : '';
}

function setRows(next, focus) {
  rows = next;
  renderRows(focus);
  showDirtyState();
}

function closeTextBox() {
  const toggle = $('#toggle-setlist-text-btn');
  $('#setlist-text-box').hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'テキストで一括編集';
}

function initRowEvents() {
  const wrap = $('#setlist-rows-wrap');
  const titleAt = (i) => `[data-setlist-field="title"][data-setlist-index="${i}"]`;

  wrap.addEventListener('input', (event) => {
    const { setlistField: field, setlistIndex: index } = event.target.dataset;
    if (!field) return;
    // 描き直すと入力中のフォーカスが飛ぶため、値だけ更新する
    rows = updateSetlistRow(rows, Number(index), field, event.target.value);
    showDirtyState();
  });

  wrap.addEventListener('click', (event) => {
    const data = event.target.closest('button')?.dataset;
    if (!data) return;
    if (data.setlistMove) {
      const from = Number(data.setlistIndex);
      const to = from + Number(data.setlistMove);
      setRows(moveSetlistRow(rows, from, to), `[data-setlist-move="${data.setlistMove}"][data-setlist-index="${to}"]`);
    } else if (data.setlistInsert) {
      const at = Number(data.setlistInsert);
      setRows(insertSetlistRow(rows, at), titleAt(at));
    } else if (data.setlistRemove) {
      setRows(removeSetlistRow(rows, Number(data.setlistRemove)));
    }
  });

  let dragFrom = null;
  const targetRow = (event) => event.target.closest?.('[data-setlist-row]');
  const clearMarks = () => wrap.querySelectorAll('.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));

  wrap.addEventListener('dragstart', (event) => {
    if (!event.target.closest?.('.setlist-handle')) return;
    dragFrom = Number(targetRow(event).dataset.setlistRow);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(dragFrom)); // Firefox はデータが無いとドラッグが始まらない
  });
  wrap.addEventListener('dragover', (event) => {
    const tr = targetRow(event);
    if (dragFrom === null || !tr) return;
    event.preventDefault();
    if (!tr.classList.contains('is-drop-target')) { clearMarks(); tr.classList.add('is-drop-target'); }
  });
  wrap.addEventListener('drop', (event) => {
    const tr = targetRow(event);
    if (dragFrom === null || !tr) return;
    event.preventDefault();
    setRows(moveSetlistRow(rows, dragFrom, Number(tr.dataset.setlistRow)));
  });
  wrap.addEventListener('dragend', () => { dragFrom = null; clearMarks(); });

  $('#add-setlist-row-btn').addEventListener('click', () => {
    setRows(insertSetlistRow(rows), titleAt(rows.length));
  });
}

function initTextEdit() {
  $('#toggle-setlist-text-btn').addEventListener('click', (event) => {
    if (!$('#setlist-text-box').hidden) { closeTextBox(); return; }
    $('#edit-songs-text').value = serializeSetlistRows(rows);
    $('#setlist-text-box').hidden = false;
    event.currentTarget.setAttribute('aria-expanded', 'true');
    event.currentTarget.textContent = 'テキスト編集を閉じる';
  });

  $('#apply-setlist-text-btn').addEventListener('click', () => {
    setRows(mergeTextRows(rows, parseSetlistText($('#edit-songs-text').value)));
    closeTextBox();
  });
}

function initSetlistSave() {
  const status = $('#setlist-status');

  $('#reset-setlist-btn').addEventListener('click', async () => {
    if (!setlistDirty() || !await showConfirm('セトリの未保存の変更を取り消します。よろしいですか？')) return;
    setRows(savedRows);
  });

  $('#save-setlist-btn').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!stream) return;
    if (!setlistDirty()) { status.textContent = '変更はありません。'; return; }

    const items = rows.filter((row) => row.title.trim() || row.artist.trim());
    if (!items.length) { status.textContent = '曲が1件もありません。枠ごと消す場合は「配信情報」の削除を使ってください。'; return; }
    const kept = new Set(items.map((row) => row.rowId));
    const dropped = savedRows.filter((row) => !kept.has(row.rowId));
    const message = [
      `${streamName()}のセトリを ${items.length}曲で保存します。よろしいですか？`,
      dropped.length ? `\n外す曲（タイムスタンプも消えます）:\n${dropped.slice(0, 10).map((row) => `・${row.title}`).join('\n')}` : '',
      dropped.length > 10 ? `ほか${dropped.length - 10}曲` : '',
    ].filter(Boolean).join('\n');
    if (!await showConfirm(message)) return;

    const { id } = stream;
    button.disabled = true;
    status.textContent = '保存中…';
    try {
      const { count } = await adminApi(`streams/${id}/songs`, { items });
      if (stream?.id !== id) return;
      // 保存すると行の id が変わるので読み直す
      savedRows = rows;
      const info = infoFields();
      await openStream(id);
      restoreInfo(info);
      // 大文字小文字や記号だけの違いは既存の曲とみなされ、その曲の表記になる
      const unified = rows.filter((row, i) => row.title !== items[i]?.title.trim() || row.artist !== items[i]?.artist.trim());
      status.textContent = [
        `${count}曲で保存しました。${REGENERATE_NOTE}`,
        unified.length && `登録済みの曲と同じと判定し、表記をそろえた行: ${unified.map((row) => `「${row.title}${row.artist ? ` / ${row.artist}` : ''}」`).join('、')}。表記を直す場合は「曲の管理」で曲を編集してください。`,
      ].filter(Boolean).join(' ');
      onChanged();
      await loadStreams(id);
    } catch (error) {
      status.textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  });
}

/** セトリの保存で読み直しても、書きかけの配信情報は残す。 */
function restoreInfo(info) {
  $('#edit-streamed-on').value = info.streamedOn;
  $('#edit-source-index').value = info.sourceIndex;
  $('#edit-stream-title').value = info.title;
  $('#edit-stream-url').value = info.url;
}

/** @param {{ onChanged?: () => void }} [options] - 歌枠を保存・削除したあとに呼ぶ */
export function initStreamPanel(options = {}) {
  if (options.onChanged) onChanged = options.onChanged;
  $('#edit-channel').innerHTML = Object.values(CHANNELS)
    .map((ch) => `<option value="${escapeHtml(ch.id)}">${escapeHtml(ch.label)}</option>`).join('');
  $('#edit-channel').value = DEFAULT_CHANNEL;
  initSelection();
  initInfo();
  initRowEvents();
  initTextEdit();
  initSetlistSave();
}
