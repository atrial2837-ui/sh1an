import { state } from '../store.js';
import { TIMELINE_INITIAL, TIMELINE_STEP } from '../config.js';
import { $, escapeHtml, fmtDate, streamKey } from '../utils.js';
import { isStreamInAnyPlaylist } from './playlists.js';
import { icon } from '../icons.js';
import { formatStreamSetlist, groupByMonth, sortTimelineStreams } from './timeline/grouping.js';

const TIMELINE_COPY_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 4H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/></svg>';
const TIMELINE_EXTERNAL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

export function renderTimeline() {
  const { streams } = state.data;
  const filter = state.timelineFilter;
  const filtered = filter
    ? streams.filter(s => s.songs.some(sg => sg.key === filter.key))
    : streams;
  const visible = sortTimelineStreams(filtered, state.timelineSort);

  // 日付順のときだけ月ごとにまとめる。曲数順などでは月をまたいで並ぶため、続けて並べる
  const groups = state.timelineSort.startsWith('date-') ? groupByMonth(visible) : null;

  const panel = $('#panel-timeline');
  panel.innerHTML = `
    <div class="section-header">
      <h2>${icon('calendar')} 配信タイムライン</h2>
      <span class="count-pill">${visible.length}枠</span>
    </div>
    <div class="timeline-tools">
      <label class="timeline-sort-field" for="timeline-sort">
        <span>並び替え</span>
        <select id="timeline-sort" class="select-input">
          <option value="date-desc"${state.timelineSort === 'date-desc' ? ' selected' : ''}>配信日（新しい順）</option>
          <option value="date-asc"${state.timelineSort === 'date-asc' ? ' selected' : ''}>配信日（古い順）</option>
          <option value="songs-desc"${state.timelineSort === 'songs-desc' ? ' selected' : ''}>曲数（多い順）</option>
          <option value="songs-asc"${state.timelineSort === 'songs-asc' ? ' selected' : ''}>曲数（少ない順）</option>
          <option value="index-desc"${state.timelineSort === 'index-desc' ? ' selected' : ''}>枠番号（大きい順）</option>
          <option value="index-asc"${state.timelineSort === 'index-asc' ? ' selected' : ''}>枠番号（小さい順）</option>
          <option value="title"${state.timelineSort === 'title' ? ' selected' : ''}>タイトル順</option>
        </select>
      </label>
      ${groups?.length > 1 ? `<label class="timeline-sort-field" for="timeline-month-jump">
        <span>月へ移動</span>
        <select id="timeline-month-jump" class="select-input">
          <option value="">選択</option>
          ${groups.map((g) => `<option value="${g.key}">${g.label}（${g.streams.length}枠）</option>`).join('')}
        </select>
      </label>` : ''}
    </div>
    <div id="timeline-filter-banner"></div>
    <div id="timeline" class="timeline"></div>
    <div class="timeline-controls" id="timeline-controls"></div>
  `;

  $('#timeline-sort')?.addEventListener('change', (event) => {
    state.timelineSort = event.target.value || 'date-desc';
    state.timelineLimit = TIMELINE_INITIAL;
    renderTimeline();
  });

  const banner = $('#timeline-filter-banner');
  if (filter) {
    const totalCount = visible.reduce(
      (n, s) => n + s.songs.filter(sg => sg.key === filter.key).length, 0);
    banner.innerHTML = `
      <div class="filter-banner">
        <span class="filter-icon">${icon('search')}</span>
        <div class="filter-text">
          <strong>${escapeHtml(filter.title)}</strong>
          <span style="color:var(--ink-mute);"> / ${escapeHtml(filter.artist)}</span>
          <span class="meta">この曲を歌った配信のみ表示中（${visible.length}枠 / ${totalCount}回歌唱）</span>
        </div>
        <button class="clear-btn" id="clear-filter">${icon('close')} 絞り込みを解除</button>
      </div>
    `;
    $('#clear-filter').addEventListener('click', () => {
      state.timelineFilter = null;
      state.timelineLimit = TIMELINE_INITIAL;
      renderTimeline();
    });
  }

  if (!visible.length) {
    $('#timeline').innerHTML = `<div class="empty-state">該当する配信がありません 🐠</div>`;
    return;
  }

  const limited = groups ? visible : visible.slice(0, state.timelineLimit);
  $('#timeline').innerHTML = groups
    ? groups.map((g, i) => renderMonth(g, filter, i === 0)).join('')
    : limited.map((s) => renderItem(s, filter)).join('');

  $('#timeline-month-jump')?.addEventListener('change', (event) => {
    const month = document.getElementById(`tl-month-${event.target.value}`);
    event.target.value = '';
    if (!month) return;
    month.open = true;
    month.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (state.timelineFocus) {
    const focus = document.querySelector(`[data-streamkey="${CSS.escape(state.timelineFocus)}"]`);
    const item = focus?.closest('.timeline-item');
    item?.closest('.timeline-month')?.setAttribute('open', '');
    item?.classList.add('focus');
    item?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    state.timelineFocus = null;
  }
  $('#timeline').onclick = async (event) => {
    const btn = event.target.closest('[data-copy-key]');
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    const stream = visible.find((s) => streamKey(s) === btn.dataset.copyKey);
    if (!stream) return;
    try {
      await navigator.clipboard.writeText(formatStreamSetlist(stream));
      btn.classList.add('is-copied');
      btn.setAttribute('aria-label', 'コピー済み');
      btn.title = 'コピー済み';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.setAttribute('aria-label', 'セトリをコピー');
        btn.title = 'セトリをコピー';
      }, 1200);
    } catch (_) {
      btn.classList.add('is-error');
      btn.setAttribute('aria-label', 'コピーに失敗');
      btn.title = 'コピーに失敗';
      setTimeout(() => {
        btn.classList.remove('is-error');
        btn.setAttribute('aria-label', 'セトリをコピー');
        btn.title = 'セトリをコピー';
      }, 1200);
    }
  };

  const ctrl = $('#timeline-controls');
  if (limited.length < visible.length) {
    ctrl.innerHTML = `<button class="load-more-btn" id="load-more">もっと見る（残り${visible.length - limited.length}枠）</button>`;
    $('#load-more').addEventListener('click', () => {
      state.timelineLimit += TIMELINE_STEP;
      renderTimeline();
    });
  }
}

/** 1か月ぶん。最新の月だけ開いておき、曲で絞り込んでいるときは全部開く。 */
function renderMonth(group, filter, isFirst) {
  return `
    <details class="timeline-month" id="tl-month-${group.key}"${isFirst || filter ? ' open' : ''}>
      <summary class="timeline-month-summary">
        <span class="timeline-month-label">${group.label}</span>
        <span class="timeline-month-count">${group.streams.length}枠・${group.songCount}曲</span>
      </summary>
      <div class="timeline-month-items">${group.streams.map((s) => renderItem(s, filter)).join('')}</div>
    </details>`;
}

function renderItem(s, filter) {
  const setlistHtml = s.songs.map((song, i) => {
    const hit = filter && song.key === filter.key ? ' hit' : '';
    return `
      <li class="setlist-item${hit}">
        <span class="setlist-num">${i + 1}.</span>
        <button class="setlist-title" type="button"
          data-songkey="${escapeHtml(song.key)}"
          data-songtitle="${escapeHtml(song.title)}"
          data-songartist="${escapeHtml(song.artist)}"
          title="曲詳細を表示">${escapeHtml(song.title)}</button>
        <span class="setlist-separator">/</span>
        <button class="setlist-artist" type="button"
          data-artist-search="${escapeHtml(song.artist)}"
          title="全曲リストで絞り込み">${escapeHtml(song.artist)}</button>
      </li>`;
  }).join('');
  const titleHtml = s.url
    ? `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title || '配信')}</a>`
    : escapeHtml(s.title || '配信');
  const watchHtml = s.url
    ? `<span class="watch-actions"><a class="watch-open-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener" aria-label="YouTubeで開く" title="YouTubeで開く">${TIMELINE_EXTERNAL_ICON}</a></span>`
    : '';
  const skey = streamKey(s);
  const saved = isStreamInAnyPlaylist(skey);
  const saveHtml = `<button class="timeline-save-btn${saved ? ' is-saved' : ''}" type="button" data-playlist-add="${escapeHtml(skey)}" data-stream-title="${escapeHtml(s.title || '配信')}" title="${saved ? 'プレイリストに保存済み' : 'プレイリストに保存'}">${icon('bookmark')}</button>`;
  const copyHtml = `<button class="timeline-copy-btn" type="button" data-copy-key="${escapeHtml(skey)}" aria-label="セトリをコピー" title="セトリをコピー">${TIMELINE_COPY_ICON}</button>`;
  const open = filter ? ' open' : '';
  return `
    <details class="timeline-item"${open}>
      <span class="stream-anchor" data-streamkey="${escapeHtml(streamKey(s))}"></span>
      <summary class="timeline-summary">
        <span class="timeline-date-badge">${fmtDate(s.date).replace(/^\d{4}\//, '')}</span>
        <span class="timeline-summary-main">
          <span class="timeline-head">
            <span class="timeline-stream-no">第${s.index}枠</span>
            <span class="timeline-songcount">${icon('check')} ${s.songs.length}曲</span>
          </span>
          <span class="timeline-title">${titleHtml}</span>
        </span>
        <span class="timeline-actions">
          ${saveHtml}
          ${copyHtml}
          ${watchHtml}
        </span>
      </summary>
      <div class="timeline-setlist"><ol class="setlist-list">${setlistHtml}</ol></div>
    </details>
  `;
}
