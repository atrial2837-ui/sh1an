/**
 * @module playlists/streams
 * @description 「歌枠一覧」サブタブ。
 */

import { $, escapeHtml, fmtDate, streamKey, youtubeThumb, youtubeThumbFallback } from '../../utils.js';
import { isStreamInAnyPlaylist } from './store.js';
import { PL_BOOKMARK_SVG } from './common.js';

const PER_PAGE = 24; // 4列 × 6行

let _streamPage = 1;
let _streamSort = 'newest';

const SORT_OPTIONS = [
  { key: 'newest',      label: '新しい順' },
  { key: 'oldest',      label: '古い順'   },
  { key: 'most-songs',  label: '曲数↓'    },
  { key: 'fewest-songs',label: '曲数↑'    },
];

function _sortStreams(streams, sort) {
  const s = streams.slice();
  if (sort === 'oldest')       return s.reverse();
  if (sort === 'most-songs')   return s.sort((a, b) => (b.songs?.length ?? 0) - (a.songs?.length ?? 0));
  if (sort === 'fewest-songs') return s.sort((a, b) => (a.songs?.length ?? 0) - (b.songs?.length ?? 0));
  return s; // newest (default — already sorted newest-first in store)
}

export function renderAllStreams(streams) {
  if (!streams.length) {
    return `
      <div class="pl-empty-state">
        <p>配信データを読み込んでいます…</p>
        <p class="pl-empty-hint">先にタイムラインタブを開くとすぐに表示されます</p>
      </div>`;
  }

  const sorted     = _sortStreams(streams, _streamSort);
  const total      = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage   = Math.min(Math.max(1, _streamPage), totalPages);
  const start      = (safePage - 1) * PER_PAGE;
  const slice      = sorted.slice(start, start + PER_PAGE);

  const cards = slice.map(s => {
    const skey = streamKey(s);
    const thumb = youtubeThumb(s.url);
    const thumbFb = youtubeThumbFallback(s.url);
    const songCount = s.songs?.length ?? 0;
    return `
      <button class="pl-sg-card" type="button" data-stream-play="${escapeHtml(skey)}"
        title="${escapeHtml(s.title || '配信')}">
        <div class="pl-sg-thumb-wrap">
          ${thumb
            ? `<img class="pl-sg-thumb" src="${escapeHtml(thumb)}"
                data-fallback="${escapeHtml(thumbFb)}"
                alt="" loading="lazy" referrerpolicy="no-referrer">`
            : '<div class="pl-sg-thumb-placeholder"></div>'}
          <span class="pl-sg-song-badge">${songCount}<span class="pl-sg-badge-unit">曲</span></span>
          <span class="pl-sg-add${isStreamInAnyPlaylist(skey) ? ' is-saved' : ''}" role="button" tabindex="0"
            aria-label="プレイリストに追加"
            data-playlist-add="${escapeHtml(skey)}" data-stream-title="${escapeHtml(s.title || '配信')}"
            title="プレイリストに追加">${PL_BOOKMARK_SVG}</span>
        </div>
        <div class="pl-sg-info">
          <span class="pl-sg-title">${escapeHtml(s.title || '配信')}</span>
          <span class="pl-sg-date">${escapeHtml(fmtDate(s.date) || '')}</span>
        </div>
      </button>`;
  }).join('');

  const pagination = totalPages > 1 ? `
    <div class="pl-pagination">
      <button class="pl-page-btn" data-pl-page="${safePage - 1}"
        ${safePage <= 1 ? 'disabled' : ''} type="button" aria-label="前のページ">前へ</button>
      <span class="pl-page-info">${safePage} / ${totalPages}</span>
      <button class="pl-page-btn" data-pl-page="${safePage + 1}"
        ${safePage >= totalPages ? 'disabled' : ''} type="button" aria-label="次のページ">次へ</button>
    </div>` : '';

  const sortBar = `
    <div class="pl-sort-bar">
      <label class="pl-sort-field">
        <span class="pl-sort-label">並び替え</span>
        <select class="select-input" id="pl-stream-sort">
          ${SORT_OPTIONS.map(o => `<option value="${o.key}"${_streamSort === o.key ? ' selected' : ''}>${o.label}</option>`).join('')}
        </select>
      </label>
    </div>`;

  return `${sortBar}<div class="pl-stream-grid" id="pl-stream-grid">${cards}</div>${pagination}`;
}

export function resetStreamPage() {
  _streamPage = 1;
}

/** ページ切替時はグリッド部分だけ差し替えてスクロールを戻す */
function _renderPageInPlace(allStreams) {
  const body = $('#pl-subtab-body');
  if (!body) return;
  body.innerHTML = renderAllStreams(allStreams);
  body.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function handleStreamsClick(e, allStreams) {
  const pageBtn = e.target.closest('[data-pl-page]');
  if (pageBtn && !pageBtn.disabled) {
    _streamPage = Number(pageBtn.dataset.plPage);
    _renderPageInPlace(allStreams);
  }
}

/** 並び替えプルダウン */
export function handleStreamsChange(e, allStreams) {
  const sortSel = e.target.closest('#pl-stream-sort');
  if (!sortSel) return;
  _streamSort = sortSel.value;
  _streamPage = 1;
  _renderPageInPlace(allStreams);
}
