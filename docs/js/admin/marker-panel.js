/**
 * @module admin/marker-panel
 * @description 「タイムスタンプ打刻」パネル。画面とプレイヤーの操作を受け持つ。
 * 時刻の計算は timestamp-marker.js、固定コメントの照合は timestamp-matcher.js に置く。
 */

import { CHANNELS, DEFAULT_CHANNEL } from '../config.js';
import { $, escapeHtml, adminApi, errorText, showConfirm } from './ui.js';
import {
  COMMENT_TEMPLATES,
  DEFAULT_META_ROWS,
  formatSeconds,
  parseTimeInput,
  createMarks,
  setMark,
  nextUnmarkedIndex,
  endTargetIndex,
  findMarkIssues,
  predictSeek,
  coverageState,
  streamOptionLabel,
  buildCommentText,
  buildSavePayload,
  marksFromItems,
} from './timestamp-marker.js';
import { matchSetlist, findInversions } from './timestamp-matcher.js';

const SEEK_STEPS = { normal: 5, shift: 30, ctrl: 300 };
const PLAYER_API_TIMEOUT = 10000;
const NO_PLAYER_NOTE = '時刻の直接入力と固定コメントの取り込みは使えます。';

const emptyMeta = () => ({ start: null, voice: null });

const state = {
  streams: [],
  coverage: {},
  listChannel: '',
  listToken: 0,
  openToken: 0,
  stream: null,        // { sourceIndex, channelCode, title, streamedOn }
  songs: [],
  marks: [],
  meta: emptyMeta(),
  target: 0,
  revision: 0,         // 打刻を変えるたびに増やす。savedRevision と違えば未保存
  savedRevision: 0,
  commentDirty: false, // プレビューを手直ししたら自動で作り直さない
  pasteMatched: null,
  player: null,
  playerReady: false,
  ticker: null,
  pendingSeek: null,
  pendingTimer: null,
};

let onSavedCallback;
let playerApiPromise = null;

const setText = (selector, text) => { $(selector).textContent = text; };
const videoIdOf = (url) => (String(url || '').match(/(?:live\/|v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/) || [])[1] || '';
const hasUnsaved = () => !!state.stream && state.revision !== state.savedRevision;

/* ─── プレイヤー ─────────────────────────────────────────────────────────── */

const duration = () => (state.playerReady ? Math.floor(state.player.getDuration() || 0) : 0);

// seekTo の直後は getCurrentTime() がしばらく前の値を返すため、
// 指示した位置を覚えておき、キー連打でシークが積み上がるようにする。
function currentTime() {
  if (state.pendingSeek != null) return state.pendingSeek;
  return state.playerReady ? Math.floor(state.player.getCurrentTime() || 0) : 0;
}

function renderNow(seconds = currentTime()) {
  setText('#marker-current', formatSeconds(seconds));
}

function seek(seconds) {
  if (!state.playerReady) return;
  const total = duration();
  const to = Math.max(0, total ? Math.min(seconds, total) : seconds);
  state.pendingSeek = to;
  state.player.seekTo(to, true);
  renderNow(to);
  clearTimeout(state.pendingTimer);
  state.pendingTimer = setTimeout(() => { state.pendingSeek = null; }, 700);
}

function togglePlay() {
  if (!state.playerReady) return;
  if (state.player.getPlayerState() === 1) state.player.pauseVideo();
  else state.player.playVideo();
}

/** プレイヤーが無い状態で打刻すると 0:00 が入ってしまうので止める。 */
function requirePlayer() {
  if (state.playerReady) return true;
  setText('#marker-status', `プレイヤーが使えないため、現在位置を取れません。${NO_PLAYER_NOTE}`);
  return false;
}

function loadPlayerApi() {
  if (window.YT?.Player) return Promise.resolve();
  playerApiPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      playerApiPromise = null;
      script.remove();
      reject(new Error('YouTube のプレイヤーを読み込めませんでした'));
    };
    const timer = setTimeout(fail, PLAYER_API_TIMEOUT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previous?.(); clearTimeout(timer); resolve(); };
    script.onerror = fail;
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });
  return playerApiPromise;
}

const playerFrame = () => $('#marker-workspace .marker-player-frame');

function destroyPlayer() {
  clearInterval(state.ticker);
  clearTimeout(state.pendingTimer);
  state.ticker = null;
  state.pendingSeek = null;
  state.playerReady = false;
  state.player?.destroy?.();
  state.player = null;
  // YT.Player は対象の要素を iframe に置き換えるので、次に備えて作り直す
  playerFrame().innerHTML = '<div id="marker-player"></div>';
  setText('#marker-duration', '');
  renderNow(0);
}

async function startPlayer(videoId, token, baseStatus) {
  const unavailable = (reason) => {
    playerFrame().hidden = true;
    setText('#marker-status', `${baseStatus}　⚠ ${reason}。${NO_PLAYER_NOTE}`);
  };
  if (!videoId) { unavailable('この歌枠のURLに YouTube の動画IDがありません'); return; }

  playerFrame().hidden = false;
  try {
    await loadPlayerApi();
    if (token !== state.openToken) return;
    state.player = new window.YT.Player($('#marker-player'), {
      videoId,
      playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      events: {
        onReady: () => {
          if (token !== state.openToken) return;
          state.playerReady = true;
          const total = duration();
          setText('#marker-duration', total ? `/ 全体 ${formatSeconds(total)}` : '');
          renderNow(0);
          clearInterval(state.ticker);
          state.ticker = setInterval(() => renderNow(), 250);
        },
        onError: () => {
          if (token !== state.openToken) return;
          setText('#marker-status', `${baseStatus}　⚠ この動画は再生できません。${NO_PLAYER_NOTE}`);
        },
      },
    });
  } catch (error) {
    if (token === state.openToken) unavailable(error.message || String(error));
  }
}

/* ─── 打刻表 ─────────────────────────────────────────────────────────────── */

function rowHtml(song, i) {
  return `
    <tr data-row="${i}">
      <td class="marker-pos">${i + 1}</td>
      <td class="marker-song">
        <div class="marker-title">${escapeHtml(song.title)}</div>
        ${song.artist ? `<div class="marker-artist">${escapeHtml(song.artist)}</div>` : ''}
      </td>
      <td><input class="marker-time" data-field="start" data-index="${i}" placeholder="開始" inputmode="numeric"></td>
      <td><input class="marker-time" data-field="end" data-index="${i}" placeholder="終了" inputmode="numeric"></td>
      <td class="marker-ops">
        <button class="btn ghost" type="button" data-goto="${i}" title="この時刻へ移動">▶</button>
        <button class="btn ghost" type="button" data-clear="${i}" title="この曲の打刻を消す">✕</button>
      </td>
    </tr>`;
}

function buildTable() {
  $('#marker-rows-wrap').innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table marker-table">
        <thead><tr><th>#</th><th>曲</th><th>開始</th><th>終了</th><th></th></tr></thead>
        <tbody>${state.songs.map(rowHtml).join('')}</tbody>
      </table>
    </div>`;
  $('#marker-meta').innerHTML = DEFAULT_META_ROWS.map((row) => `
    <label class="marker-meta-item">${escapeHtml(row.label)}
      <input class="marker-time" data-meta="${escapeHtml(row.key)}" placeholder="—">
      <button class="btn ghost" type="button" data-meta-set="${escapeHtml(row.key)}" title="現在位置を入れる">打刻</button>
    </label>`).join('');
  syncTable();
}

// 値が変わった欄だけ書き換える。表を作り直すと入力中の欄がフォーカスを失う。
function syncInput(input, seconds) {
  const text = formatSeconds(seconds);
  if (input.dataset.synced === text) return;
  input.dataset.synced = text;
  input.value = text;
  input.classList.remove('is-invalid');
}

function syncTable() {
  for (const row of $('#marker-rows-wrap').querySelectorAll('[data-row]')) {
    const i = Number(row.dataset.row);
    const mark = state.marks[i];
    row.classList.toggle('is-target', i === state.target);
    for (const input of row.querySelectorAll('[data-field]')) syncInput(input, mark[input.dataset.field]);
    row.querySelector('[data-goto]').disabled = mark.start == null;
  }
  for (const input of $('#marker-meta').querySelectorAll('[data-meta]')) {
    syncInput(input, state.meta[input.dataset.meta]);
  }

  const issues = findMarkIssues(state.marks);
  const done = state.marks.filter((m) => m.start != null).length;
  const issueElement = $('#marker-issues');
  issueElement.textContent = issues.length
    ? `⚠ ${issues.map((x) => `${x.index + 1}曲目: ${x.reason}`).join(' / ')}`
    : `${done}/${state.songs.length}曲を打刻済み`;
  issueElement.classList.toggle('is-warn', issues.length > 0);
  renderComment();
}

function updateMarks(marks) {
  const changed = marks.some((m, i) => m.start !== state.marks[i].start || m.end !== state.marks[i].end);
  if (changed) state.revision++;
  state.marks = marks;
  syncTable();
}

function updateMeta(key, seconds) {
  if (state.meta[key] !== seconds) state.revision++;
  state.meta = { ...state.meta, [key]: seconds };
  syncTable();
}

function renderComment(force = false) {
  if (state.commentDirty && !force) return;
  $('#marker-comment').value = buildCommentText(state.songs, state.marks, {
    template: COMMENT_TEMPLATES[$('#marker-template').value]?.template,
    timeFormat: $('#marker-time-format').value || 'auto',
    meta: state.meta,
    footer: $('#marker-footer').value,
  });
  state.commentDirty = false;
}

function setTarget(index, { scroll = false } = {}) {
  if (!state.songs.length) return;
  state.target = Math.max(0, Math.min(index, state.songs.length - 1));
  syncTable();
  if (scroll) $('#marker-rows-wrap').querySelector(`[data-row="${state.target}"]`)?.scrollIntoView({ block: 'nearest' });
}

/** 開始は対象を動かさない。押し間違えたら同じ行で押し直せる。 */
function mark(field) {
  if (!state.songs.length || !requirePlayer()) return;
  const at = field === 'end' ? endTargetIndex(state.marks, state.target) : state.target;
  if (at < 0) return;
  updateMarks(setMark(state.marks, at, field, currentTime()));
}

function clearSong(index) {
  for (const input of $('#marker-rows-wrap').querySelectorAll(`[data-index="${index}"]`)) delete input.dataset.synced;
  updateMarks(setMark(setMark(state.marks, index, 'start', null), index, 'end', null));
}

// 打刻しただけでは対象が進まないので、次の曲の位置を予測する
function jump() {
  if (!state.songs.length || !requirePlayer()) return;
  const next = Math.min(state.target + 1, state.songs.length - 1);
  const seconds = predictSeek(state.marks, next, duration());
  if (seconds == null) {
    setText('#marker-status', '移動先を決められませんでした（配信の長さが取れません）。');
    return;
  }
  seek(seconds);
  setText('#marker-status', `${next + 1}曲目の目安 ${formatSeconds(seconds)} へ移動しました。ズレていたら矢印キーで調整してください。`);
}

function handleKeydown(event) {
  if (!state.stream || $('#marker-workspace').hidden) return;
  if (event.metaKey || event.altKey || event.isComposing) return;
  if (event.ctrlKey && !event.key.startsWith('Arrow')) return;
  if (event.target?.isContentEditable || event.target?.closest?.('input, textarea, select, button, [contenteditable]:not([contenteditable="false"])')) return;
  if (document.querySelector('dialog[open]')) return;
  // ほかの画面を開いているときまでキーを奪わない
  if ($('#marker-section').closest('[hidden]')) return;

  const step = event.ctrlKey ? SEEK_STEPS.ctrl : event.shiftKey ? SEEK_STEPS.shift : SEEK_STEPS.normal;
  const handlers = {
    ' ': () => mark('start'),
    e: () => mark('end'),
    ArrowRight: () => seek(currentTime() + step),
    ArrowLeft: () => seek(currentTime() - step),
    ArrowDown: () => setTarget(state.target + 1, { scroll: true }),
    ArrowUp: () => setTarget(state.target - 1, { scroll: true }),
    j: jump,
    k: togglePlay,
    Backspace: () => clearSong(state.target),
  };
  const handler = handlers[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (!handler) return;
  event.preventDefault();
  handler();
}

/* ─── 固定コメントの取り込み ─────────────────────────────────────────────── */

function resetPaste() {
  state.pasteMatched = null;
  $('#marker-paste-apply-btn').disabled = true;
  $('#marker-paste-preview').innerHTML = '';
  setText('#marker-paste-status', '');
}

const timeCell = (seconds) => (seconds == null ? '—' : escapeHtml(formatSeconds(seconds)));

/** 照合結果を表で見せる。この時点では打刻表を変えない。 */
function matchPaste() {
  resetPaste();
  if (!state.songs.length) { setText('#marker-paste-status', '先に歌枠を開いてください。'); return; }
  const comment = $('#marker-paste').value;
  if (!comment.trim()) { setText('#marker-paste-status', '固定コメントを貼り付けてください。'); return; }

  const matched = matchSetlist(state.songs, comment);
  state.pasteMatched = matched;
  const inversions = new Set(findInversions(matched).map((v) => v.index));
  const count = matched.filter((m) => m.seconds != null).length;

  $('#marker-paste-preview').innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>#</th><th>曲名</th><th>アーティスト</th><th>現在の開始</th><th>開始</th><th>終了</th><th>方法</th></tr></thead>
        <tbody>${state.songs.map((song, i) => {
          const m = matched[i];
          const now = state.marks[i].start;
          const warn = inversions.has(i);
          const changed = m.seconds != null && now != null && m.seconds !== now;
          return `
          <tr${warn ? ' class="is-warn"' : ''}>
            <td>${i + 1}</td>
            <td>${escapeHtml(song.title)}</td>
            <td>${escapeHtml(song.artist || '')}</td>
            <td>${timeCell(now)}</td>
            <td><strong>${timeCell(m.seconds)}</strong>${changed ? ' <small>(変更)</small>' : ''}</td>
            <td>${timeCell(m.endSeconds)}</td>
            <td>${warn ? '⚠️ 時刻が前後している' : escapeHtml(m.how || '未割当')}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>`;

  const warning = inversions.size
    ? `　⚠️ 時刻の逆転が${inversions.size}件あります（コメントの誤記か、セトリの並びが実際の歌唱順とずれている可能性）。`
    : '';
  setText('#marker-paste-status', `${count} / ${state.songs.length}曲に割り当てました。${warning}`);
  $('#marker-paste-apply-btn').disabled = count === 0;
}

function applyPaste() {
  if (!state.pasteMatched) return;
  let marks = state.marks;
  let applied = 0;
  state.pasteMatched.forEach((m, i) => {
    if (m.seconds == null) return;
    marks = setMark(marks, i, 'start', m.seconds);
    if (m.endSeconds != null) marks = setMark(marks, i, 'end', m.endSeconds);
    applied++;
  });
  state.target = Math.max(0, nextUnmarkedIndex(marks, 0));
  state.commentDirty = false;
  updateMarks(marks);
  setText('#marker-paste-status',
    `${applied}曲を打刻表に反映しました。内容を確認して「サイトに開始時刻を保存」を押すと保存されます。`);
}

/* ─── 歌枠の一覧と読み込み ───────────────────────────────────────────────── */

function resetStreamList() {
  state.listToken++;
  state.streams = [];
  state.coverage = {};
  state.listChannel = '';
  $('#marker-stream').innerHTML = '<option value="">先に読み込んでください</option>';
  $('#marker-stream').disabled = true;
  $('#marker-open-btn').disabled = true;
  setText('#marker-status', '');
}

/** 「隠す」にチェックがあれば、全曲そろっている枠を一覧から外す。 */
function renderStreamOptions() {
  if (!state.listChannel) return;
  const select = $('#marker-stream');
  const counts = { done: 0, partial: 0, none: 0 };
  const rows = state.streams.map((stream) => {
    const covered = state.coverage[stream.source_index] ?? 0;
    const status = coverageState(stream.song_count, covered).state;
    counts[status]++;
    return { stream, covered, status };
  });
  const shown = $('#marker-unregistered-only').checked ? rows.filter((r) => r.status !== 'done') : rows;

  const keep = select.value;
  select.innerHTML = shown.length
    ? shown.map((r) => `<option value="${escapeHtml(r.stream.id)}">${escapeHtml(streamOptionLabel(r.stream, r.covered))}</option>`).join('')
    : '<option value="">該当する歌枠がありません</option>';
  if (shown.some((r) => String(r.stream.id) === keep)) select.value = keep;
  select.disabled = !shown.length;
  $('#marker-open-btn').disabled = !shown.length;

  const summary = `✓済み ${counts.done} / △一部 ${counts.partial} / 未 ${counts.none}`;
  if (!state.streams.length) {
    setText('#marker-status', '歌枠がありません。');
  } else if (!shown.length) {
    setText('#marker-status', `全${state.streams.length}件すべて登録済みです（${summary}）。打ち直すにはチェックを外してください。`);
  } else {
    setText('#marker-status', `${shown.length}件を表示中（全${state.streams.length}件: ${summary}）。打刻する枠を選んで「この枠を開く」を押してください。`);
  }
}

async function loadStreams() {
  const channelCode = $('#marker-channel').value;
  const token = ++state.listToken;
  setText('#marker-status', '読み込み中…');
  try {
    const query = `channelCode=${encodeURIComponent(channelCode)}`;
    const [data, coverage] = await Promise.all([
      adminApi(`streams?${query}`),
      adminApi(`timestamps/coverage?${query}`).catch(() => null),
    ]);
    if (token !== state.listToken) return;
    state.streams = data.streams || [];
    state.coverage = coverage?.coverage || {};
    state.listChannel = channelCode;
    renderStreamOptions();
    if (!coverage) $('#marker-status').textContent += '（登録状況は取得できませんでした）';
  } catch (error) {
    if (token === state.listToken) setText('#marker-status', errorText(error));
  }
}

function closeWorkspace() {
  destroyPlayer();
  state.stream = null;
  state.songs = [];
  state.marks = [];
  state.meta = emptyMeta();
  state.target = 0;
  state.revision = 0;
  state.savedRevision = 0;
  state.commentDirty = false;
  $('#marker-workspace').hidden = true;
  setText('#marker-badge', '選択中なし');
  setText('#marker-save-status', '');
  setText('#marker-copy-status', '');
  $('#marker-save-btn').disabled = false;
  $('#marker-paste').value = '';
  resetPaste();
}

const NO_INDEX_MESSAGE = 'この歌枠には枠番号が無いため、タイムスタンプを登録できません。';

async function openStream() {
  const id = $('#marker-stream').value;
  const listed = state.streams.find((s) => String(s.id) === id);
  if (!listed) { setText('#marker-status', '先に歌枠一覧を読み込んで選択してください。'); return; }
  if (listed.source_index == null) { setText('#marker-status', NO_INDEX_MESSAGE); return; }
  const channelCode = state.listChannel;
  if (hasUnsaved() && !(await showConfirm('保存していない打刻があります。破棄して歌枠を開きますか？'))) return;

  const token = ++state.openToken;
  // 読み込み中に前の枠へ打刻できると、その内容が黙って消えるので先に閉じる
  closeWorkspace();
  setText('#marker-status', '読み込み中…');
  try {
    const data = await adminApi(`streams/${encodeURIComponent(id)}/songs`);
    if (token !== state.openToken) return;
    const stream = data.stream;
    if (stream.source_index == null) { setText('#marker-status', NO_INDEX_MESSAGE); return; }
    const songs = (data.songs || []).map((s) => ({ title: s.title, artist: s.artist }));
    if (!songs.length) throw new Error('セトリが空です。先にセトリを登録してください');

    // 保存は全置き換えなので、読めないまま進むと既存の時刻を消してしまう
    const approved = await adminApi(
      `timestamps/approved?channelCode=${encodeURIComponent(channelCode)}&streamIndex=${encodeURIComponent(stream.source_index)}`);
    if (token !== state.openToken) return;
    if (!Array.isArray(approved.items)) throw new Error('保存済みの時刻を読み取れませんでした');

    state.stream = { sourceIndex: stream.source_index, channelCode, title: stream.title, streamedOn: stream.streamed_on };
    state.songs = songs;
    state.marks = marksFromItems(approved.items, songs.length);
    state.target = Math.max(0, nextUnmarkedIndex(state.marks, 0));
    buildTable();

    $('#marker-workspace').hidden = false;
    setText('#marker-badge', `${CHANNELS[channelCode]?.label ?? channelCode} #${stream.source_index}`);
    const loaded = approved.items.length ? `（保存済み ${approved.items.length}曲を読み込みました）` : '';
    const message = `${stream.streamed_on ?? ''} ${stream.title || ''}${loaded}`;
    setText('#marker-status', message);
    // ボタンにフォーカスが残るとキー操作が効かない
    $('#marker-open-btn').blur();
    await startPlayer(videoIdOf(stream.url), token, message);
  } catch (error) {
    if (token === state.openToken) setText('#marker-status', errorText(error));
  }
}

async function save() {
  const stream = state.stream;
  if (!stream) return;
  if ($('#marker-rows-wrap').querySelector('.is-invalid')) {
    setText('#marker-save-status', '読み取れない時刻があります。直してから保存してください。');
    return;
  }
  const items = buildSavePayload(state.marks);
  const issues = findMarkIssues(state.marks);
  const warning = issues.length ? `\n\n⚠ ${issues.map((x) => `${x.index + 1}曲目: ${x.reason}`).join('\n')}` : '';
  const message = items.length
    ? `${items.length}曲の開始時刻をサイトに保存します（この枠の保存済みの時刻は置き換わります）。${warning}`
    : `打刻が1件もありません。保存すると、この枠の保存済みの開始時刻がすべて削除されます。よろしいですか？`;
  if (!(await showConfirm(message)) || state.stream !== stream) return;

  const revision = state.revision;
  $('#marker-save-btn').disabled = true;
  setText('#marker-save-status', '保存中…');
  try {
    const result = await adminApi('timestamps/bulk', {
      channelCode: stream.channelCode,
      streamIndex: stream.sourceIndex,
      items,
      reviewerNote: '管理画面の打刻ツール',
    });
    if (state.stream === stream) {
      state.savedRevision = revision;
      setText('#marker-save-status', `保存しました: ${result.count}曲。`);
    }
    if (state.listChannel === stream.channelCode) {
      state.coverage[stream.sourceIndex] = result.count;
      renderStreamOptions();
    }
  } catch (error) {
    if (state.stream === stream) setText('#marker-save-status', errorText(error));
    else setText('#marker-status', `#${stream.sourceIndex} の保存に失敗しました。${errorText(error)}`);
    return;
  } finally {
    if (state.stream === stream) $('#marker-save-btn').disabled = false;
  }
  onSavedCallback?.();
}

async function clearAll() {
  const stream = state.stream;
  if (!stream) return;
  if (!(await showConfirm('この枠の打刻をすべて消します（保存はまだ行いません）。よろしいですか？'))) return;
  if (state.stream !== stream) return;
  if (Object.values(state.meta).some((v) => v != null)) state.revision++;
  state.meta = emptyMeta();
  state.target = 0;
  state.commentDirty = false;
  for (const input of $('#marker-workspace').querySelectorAll('.marker-time')) delete input.dataset.synced;
  updateMarks(createMarks(state.songs.length));
}

async function copyComment() {
  const box = $('#marker-comment');
  try {
    await navigator.clipboard.writeText(box.value);
    setText('#marker-copy-status', `コピーしました（${box.value.split('\n').length}行）。`);
  } catch (_) {
    box.select();
    setText('#marker-copy-status', 'コピーできなかったので選択しました。Ctrl+C を押してください。');
  }
}

/* ─── 配線 ───────────────────────────────────────────────────────────────── */

export function initMarkerPanel({ onSaved } = {}) {
  const channelSelect = $('#marker-channel');
  if (!channelSelect) return;
  onSavedCallback = onSaved;

  channelSelect.innerHTML = Object.values(CHANNELS)
    .map((ch) => `<option value="${escapeHtml(ch.id)}">${escapeHtml(ch.label)}</option>`).join('');
  channelSelect.value = DEFAULT_CHANNEL;
  $('#marker-template').innerHTML = Object.entries(COMMENT_TEMPLATES)
    .map(([key, t]) => `<option value="${escapeHtml(key)}">${escapeHtml(t.label)}</option>`).join('');

  channelSelect.addEventListener('change', () => { resetStreamList(); loadStreams(); });
  $('#marker-load-streams-btn').addEventListener('click', loadStreams);
  $('#marker-unregistered-only').addEventListener('change', renderStreamOptions);
  $('#marker-open-btn').addEventListener('click', openStream);

  // タップ後にフォーカスが残るとキー操作が効かなくなる。キーボードで押した場合（detail 0）は残す
  const onTap = (selector, action) => $(selector).addEventListener('click', (event) => {
    if (event.detail > 0) event.currentTarget.blur();
    action();
  });
  onTap('#marker-mark-start-btn', () => mark('start'));
  onTap('#marker-mark-end-btn', () => mark('end'));
  onTap('#marker-jump-btn', jump);

  $('#marker-rows-wrap').addEventListener('change', (event) => {
    const input = event.target.closest('[data-field]');
    if (!input) return;
    const seconds = parseTimeInput(input.value);
    const invalid = !!input.value.trim() && seconds == null;
    input.classList.toggle('is-invalid', invalid);
    if (!invalid) updateMarks(setMark(state.marks, Number(input.dataset.index), input.dataset.field, seconds));
  });
  $('#marker-rows-wrap').addEventListener('click', (event) => {
    const goto = event.target.closest('[data-goto]');
    if (goto) {
      const start = state.marks[Number(goto.dataset.goto)]?.start;
      if (start != null && requirePlayer()) seek(start);
      if (event.detail > 0) goto.blur();
      return;
    }
    const clear = event.target.closest('[data-clear]');
    if (clear) {
      clearSong(Number(clear.dataset.clear));
      if (event.detail > 0) clear.blur();
      return;
    }
    if (event.target.closest('[data-field]')) return;
    const row = event.target.closest('[data-row]');
    if (row) setTarget(Number(row.dataset.row));
  });

  $('#marker-meta').addEventListener('click', (event) => {
    const button = event.target.closest('[data-meta-set]');
    if (!button) return;
    if (event.detail > 0) button.blur();
    if (requirePlayer()) updateMeta(button.dataset.metaSet, currentTime());
  });
  $('#marker-meta').addEventListener('change', (event) => {
    const input = event.target.closest('[data-meta]');
    if (!input) return;
    const seconds = parseTimeInput(input.value);
    const invalid = !!input.value.trim() && seconds == null;
    input.classList.toggle('is-invalid', invalid);
    if (!invalid) updateMeta(input.dataset.meta, seconds);
  });

  $('#marker-save-btn').addEventListener('click', save);
  $('#marker-clear-btn').addEventListener('click', clearAll);

  $('#marker-paste').addEventListener('input', resetPaste);
  $('#marker-paste-match-btn').addEventListener('click', matchPaste);
  $('#marker-paste-apply-btn').addEventListener('click', applyPaste);

  for (const selector of ['#marker-template', '#marker-time-format', '#marker-footer']) {
    $(selector).addEventListener('change', () => renderComment(true));
  }
  $('#marker-comment').addEventListener('input', () => { state.commentDirty = true; });
  $('#marker-regen-btn').addEventListener('click', () => {
    renderComment(true);
    setText('#marker-copy-status', '打刻内容から作り直しました。');
  });
  $('#marker-copy-btn').addEventListener('click', copyComment);

  document.addEventListener('keydown', handleKeydown);
  window.addEventListener('beforeunload', (event) => { if (hasUnsaved()) event.preventDefault(); });
}

/** 画面を開いたとき、まだ一覧が無ければ読み込む。 */
export function openMarkerPanel() {
  if (!state.listChannel) loadStreams();
}
