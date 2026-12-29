/**
 * @module player/queue
 * @description マイリスト再生キュー、前後の動画への移動、再生終了の処理と監視。
 */

import { state } from '../store.js';
import { $, escapeHtml, fmtDate, youtubeVideoId } from '../utils.js';
import { icon } from '../icons.js';
import { loadMusicVideos } from '../shared/music-library.js';
import { sv, actions, isDocked } from './state.js';
import { updatePlayToggle } from './yt.js';
import { findCurrentSongIndex } from './timestamps.js';
import { songStarts, highlightCurrentSong } from './setlist.js';

// ─── マイリスト再生キュー（ビューワー内） ────────────────────────────────────
// プレイリストの ▶ から起動し、配信・動画を混在キューとして順に再生する。
// item: { kind: 'stream'|'mv', key, stream?, video? }

const SV_QUEUE_COLLAPSED_KEY = 'sh1anViewerQueueCollapsed';

export function listQueueOpen(idx) {
  const q = sv.listQueue;
  const item = q?.items?.[idx];
  if (!item) return;
  q.idx = idx;
  _openQueueItem(item);
}

function _openQueueItem(item, resumeAt = 0) {
  sv.queueNavigating = true;
  try {
    if (item.kind === 'mv') actions.openStreamViewer({ ...item.video, isMv: true }, resumeAt);
    else actions.openStreamViewer(item.stream, resumeAt);
  } finally {
    sv.queueNavigating = false;
  }
}

function _newQueue(name, items, idx) {
  return {
    name,
    items,
    idx: Math.max(0, Math.min(idx, items.length - 1)),
    repeat: localStorage.getItem('sh1anListRepeat') === '1',
    collapsed: localStorage.getItem(SV_QUEUE_COLLAPSED_KEY) === '1',
  };
}

export function playMyListInViewer(queue) {
  if (!queue?.items?.length) return;
  sv.listQueue = _newQueue(queue.name || 'マイリスト', queue.items, queue.idx || 0);
  listQueueOpen(sv.listQueue.idx);
}

export function openMusicQueueInViewer(videos, idx = 0, resumeAt = 0) {
  if (!videos?.length) return false;
  const items = videos
    .filter(v => v?.url)
    .map((v, i) => {
      if (v._stream) return { kind: 'stream', key: v._stream.url || `stream:${i}`, stream: v._stream };
      return { kind: 'mv', key: `mv:${youtubeVideoId(v.url) || i}`, video: { ...v, isMv: true } };
    });
  if (!items.length) return false;
  sv.listQueue = _newQueue('音楽プレイヤーのキュー', items, idx);
  _openQueueItem(sv.listQueue.items[sv.listQueue.idx], resumeAt);
  return true;
}

/** プレイヤー下に挿入するキューセクションの HTML（キュー非アクティブ時は空文字） */
export function queueSectionHtml() {
  const q = sv.listQueue;
  if (!q?.items?.length) return '';
  const current = q.items[q.idx];
  const currentTitle = current?.kind === 'mv'
    ? (current.video?.title || '動画')
    : (current?.stream?.title || '配信');
  return `
    <div class="sv-bp-section sv-queue-section${q.collapsed ? ' is-collapsed' : ''}">
      <div class="sv-bp-sh sv-queue-head">${icon('playlist')} ${escapeHtml(q.name)}
        <span class="sv-bp-sh-sub">（${q.idx + 1} / ${q.items.length}）</span>
        <span class="sv-queue-current">${escapeHtml(currentTitle)}</span>
        <button class="sv-queue-toggle" type="button"
          data-svq-action="toggle" aria-expanded="${!q.collapsed}"
          title="${q.collapsed ? 'キューを開く' : 'キューを閉じる'}">${q.collapsed ? '開く' : '閉じる'}</button>
        <button class="sv-queue-repeat${q.repeat ? ' is-on' : ''}" type="button"
          data-svq-action="repeat" aria-pressed="${q.repeat}"
          title="リストリピート（ON: 最後まで再生したら先頭へ戻る）">${icon('repeat')} リピート</button>
      </div>
      <div class="sv-queue-list">
        ${q.items.map((it, i) => {
          const title = it.kind === 'mv' ? (it.video?.title || '動画') : (it.stream?.title || '配信');
          // アイコンは SVG 文字列なので escapeHtml せず、テキスト部分だけエスケープする
          const metaIcon = it.kind === 'mv' ? icon('video') : icon('calendar');
          const metaText = it.kind === 'mv'
            ? '動画'
            : `${fmtDate(it.stream?.date)}　第${it.stream?.index}枠`;
          return `<button class="sv-queue-row${i === q.idx ? ' is-current' : ''}" type="button"
            data-svq-action="jump" data-svq-idx="${i}">
            <span class="sv-queue-num">${i + 1}</span>
            <span class="sv-queue-title">${escapeHtml(title)}</span>
            <span class="sv-queue-meta">${metaIcon} ${escapeHtml(metaText)}</span>
          </button>`;
        }).join('')}
      </div>
    </div>`;
}

/** キューセクション内クリックを処理。処理した場合 true を返す */
export function handleQueueClick(e) {
  const btn = e.target.closest('[data-svq-action]');
  if (!btn || !sv.listQueue) return false;
  if (btn.dataset.svqAction === 'jump') {
    const i = parseInt(btn.dataset.svqIdx, 10);
    if (!Number.isNaN(i) && i !== sv.listQueue.idx) listQueueOpen(i);
    return true;
  }
  if (btn.dataset.svqAction === 'repeat') {
    sv.listQueue.repeat = !sv.listQueue.repeat;
    try { localStorage.setItem('sh1anListRepeat', sv.listQueue.repeat ? '1' : '0'); } catch (_) {}
    btn.classList.toggle('is-on', sv.listQueue.repeat);
    btn.setAttribute('aria-pressed', String(sv.listQueue.repeat));
    return true;
  }
  if (btn.dataset.svqAction === 'toggle') {
    sv.listQueue.collapsed = !sv.listQueue.collapsed;
    try { localStorage.setItem(SV_QUEUE_COLLAPSED_KEY, sv.listQueue.collapsed ? '1' : '0'); } catch (_) {}
    const section = btn.closest('.sv-queue-section');
    if (section) section.outerHTML = queueSectionHtml();
    queueAfterRender($('#sv-below-player'));
    return true;
  }
  return false;
}

/** キュー描画後の後処理: 現在の行をリスト内スクロールで中央へ（ページはスクロールさせない） */
export function queueAfterRender(el) {
  if (sv.listQueue?.collapsed) return;
  const listEl = el?.querySelector?.('.sv-queue-list');
  const cur = listEl?.querySelector('.sv-queue-row.is-current');
  if (listEl && cur) listEl.scrollTop = Math.max(0, cur.offsetTop - listEl.clientHeight / 2);
}

// ─── 前後の移動 ──────────────────────────────────────────────────────────────

/** 配列で offset 個ずれた配信を開く（配列は新しい順） */
function _playStreamAt(offset) {
  const streams = state.data?.streams || [];
  const stream = $('#stream-viewer')?._currentStream;
  if (!stream) return;
  const idx = streams.findIndex(s => s.channel === stream.channel && s.index === stream.index);
  if (idx < 0) return;
  const next = streams[idx + offset];
  if (next) actions.openStreamViewer(next);
}

/** 連続再生: 現在より1つ古い配信を開く */
export const playNextStream = () => _playStreamAt(1);
export const playPrevStream = () => _playStreamAt(-1);

async function _playMvAt(stream, offset) {
  const videos = await loadMusicVideos();
  const curId = youtubeVideoId(stream?.url);
  if (!curId || !videos.length) return;
  // 取得中に別の動画へ切り替わっていたら何もしない
  if ($('#stream-viewer')?._currentStream !== stream) return;
  const idx = videos.findIndex(v => youtubeVideoId(v.url) === curId);
  if (idx < 0) return;
  const next = videos[idx + offset];
  if (next) actions.openStreamViewer({ ...next, isMv: true });
}

export const playNextMv = (stream) => _playMvAt(stream, 1);
export const playPrevMv = (stream) => _playMvAt(stream, -1);

// ─── 再生終了と監視 ──────────────────────────────────────────────────────────

export function handleEnded(viewer) {
  if (!viewer || isDocked(viewer)) return;
  const player = sv.player || sv.miniPlayer;
  if (sv.repeat && player) {
    try { player.seekTo(0, true); player.playVideo(); } catch (_) {}
    return;
  }
  // マイリストキュー再生中 → 次のアイテムへ（リピート ON なら末尾から先頭へ）
  if (sv.listQueue?.items?.length) {
    const q = sv.listQueue;
    if (q.idx < q.items.length - 1) listQueueOpen(q.idx + 1);
    else if (q.repeat) listQueueOpen(0);
    return;
  }
  if (!sv.autoPlay) return;
  const stream = viewer._currentStream;
  if (stream?.isMv) playNextMv(stream);
  else playNextStream();
}

let _watchInterval = null;

export function stopEndedWatch() {
  if (_watchInterval) {
    clearInterval(_watchInterval);
    _watchInterval = null;
  }
}

/**
 * 再生中の曲のハイライトを追従させる。ミニ化中は待機し、復帰後に再開する。
 * detectEnded は、音楽バーから引き継いだプレイヤー（onStateChange がビューワーに届かない）用。
 */
export function startEndedWatch(gen, viewer, { detectEnded = false } = {}) {
  stopEndedWatch();
  let seenEnded = false;
  let wasPlaying = null;
  _watchInterval = setInterval(() => {
    if (gen !== sv.gen || viewer.hidden) {
      stopEndedWatch();
      return;
    }
    if (!sv.player) return;
    try {
      if (detectEnded) {
        const st = sv.player.getPlayerState?.();
        const playing = st === window.YT?.PlayerState?.PLAYING;
        if (playing !== wasPlaying) updatePlayToggle(playing);
        wasPlaying = playing;
        if (st === window.YT?.PlayerState?.ENDED) {
          if (!seenEnded) handleEnded(viewer);
          seenEnded = true;
        } else if (playing) {
          seenEnded = false;
        }
        if (gen !== sv.gen) return;
      }
      // 現在再生中の曲インデックスを更新
      const curTime = sv.player.getCurrentTime?.() ?? 0;
      const stream = viewer._currentStream;
      if (stream?.songs?.length) {
        const found = findCurrentSongIndex(songStarts(stream), curTime);
        if (found !== sv.curSongIdx) {
          sv.curSongIdx = found;
          highlightCurrentSong(found);
        }
      }
    } catch (_) {}
  }, 700);
}
