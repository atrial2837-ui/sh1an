import { state } from '../store.js';
import { $, escapeHtml, fmtDate, fmtMonth, daysSince, youtubeThumb } from '../utils.js';
import { periodHits, buildHeatmap, heatLevel, genreDistribution } from '../domain-compat.js';
import { getToday } from '../store.js';
import { icon } from '../icons.js';

export function renderDashboard() {
  const { songs, streams } = state.data;
  const recent = streams.slice(0, 5);
  const today = getToday();
  const panel = $('#panel-dashboard');
  const heatmap = buildHeatmap(streams, today);

  panel.innerHTML = `
    <div class="dashboard-grid" id="dashboard-grid">
      <div class="dashboard-overview-grid">
        ${renderLatestStreamLog(streams[0])}
        <div class="card dashboard-card dashboard-genre-card">
          <div class="card-title">ジャンル分布</div>
          ${renderGenreChart(songs)}
        </div>
        <div class="card dashboard-card dashboard-heatmap-card">
          <div class="card-title">配信ヒートマップ</div>
          ${renderHeatmap(heatmap)}
        </div>
      </div>
      ${renderResumeSection()}
      ${deferredDashboardHtml(streams, songs, recent)}
    </div>
  `;
  bindResumeSection();
}

/* ── 続きから見る（視聴履歴） ──────────────────────────────────────────── */

const WATCH_HISTORY_KEY = 'sh1an-watch-history-v1';

function _watchHistory() {
  try { return JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]'); } catch (_) { return []; }
}

function _fmtPos(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`;
}

function renderResumeSection() {
  const entries = _watchHistory().slice(0, 6);
  return `
    <div class="card dashboard-card dashboard-resume-card">
      <div class="card-title">続きから見る
        <span class="dashboard-resume-actions">
          <button class="dashboard-resume-clear dashboard-resume-queue" id="dashboard-resume-queue" type="button" title="履歴をキューとして再生">キュー再生</button>
          <button class="dashboard-resume-clear" id="dashboard-resume-clear" type="button" title="履歴を消去">消去</button>
        </span>
      </div>
      <div class="dashboard-resume-list" id="dashboard-resume-list">
        ${entries.length ? entries.map((e, i) => {
          const thumb = youtubeThumb(e.url);
          const days = Math.floor((Date.now() - (e.updatedAt || 0)) / 86400000);
          const ago = days <= 0 ? '今日' : `${days}日前`;
          return `
          <button class="dashboard-resume-item" type="button" data-resume-idx="${i}" title="${escapeHtml(e.title || '')}">
            ${thumb ? `<img class="dashboard-resume-thumb" src="${escapeHtml(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="dashboard-resume-thumb"></div>'}
            <span class="dashboard-resume-title">${escapeHtml(e.title || '動画')}</span>
            <span class="dashboard-resume-meta">${icon('time')} ${_fmtPos(e.t)} から ・ ${ago}</span>
          </button>`;
        }).join('') : '<div class="empty-state">再生履歴はまだありません</div>'}
      </div>
    </div>`;
}

/** renderDashboard 後に呼ぶ: 続きから見るのクリック処理 */
function bindResumeSection() {
  const list = $('#dashboard-resume-list');
  if (list) {
    list.onclick = (e) => {
      const btn = e.target.closest('[data-resume-idx]');
      if (!btn) return;
      const entry = _watchHistory()[Number(btn.dataset.resumeIdx)];
      if (!entry?.url) return;
      let target = null;
      if (entry.channel != null && entry.index != null) {
        const all = state.channelData?.combined?.streams || state.data?.streams || [];
        target = all.find(s => s.channel === entry.channel && s.index === entry.index) || null;
      }
      window.__openStreamViewer?.(target || { url: entry.url, title: entry.title, isMv: !!entry.isMv }, entry.t);
    };
  }
  const clear = $('#dashboard-resume-clear');
  if (clear) {
    clear.onclick = () => {
      // 再生履歴をクリアする。パネルは残し、空状態を表示する。
      try { localStorage.removeItem(WATCH_HISTORY_KEY); } catch (_) {}
      const list = $('#dashboard-resume-list');
      if (list) list.innerHTML = '<div class="empty-state">再生履歴はまだありません</div>';
    };
  }
  const queueBtn = $('#dashboard-resume-queue');
  if (queueBtn) {
    queueBtn.onclick = () => {
      const entries = _watchHistory();
      const streams = state.channelData?.combined?.streams || state.data?.streams || [];
      const items = entries.map((entry, i) => {
        const stream = entry.channel != null && entry.index != null
          ? streams.find(s => s.channel === entry.channel && s.index === entry.index)
          : null;
        if (stream?.url) return { kind: 'stream', key: `${stream.channel}:${stream.index}`, stream };
        if (entry.url) return { kind: 'mv', key: `history:${i}`, video: { url: entry.url, title: entry.title || '動画', isMv: !!entry.isMv } };
        return null;
      }).filter(Boolean);
      if (!items.length) return;
      window.__playMyListInViewer?.({ name: '視聴履歴', items, idx: 0 });
    };
  }
}

function deferredDashboardHtml(streams, songs, recent) {
  const stalePicks = songs.filter(s => s.daysSinceLast >= 180).sort((a, b) => b.count - a.count).slice(0, 5);
  const recentPicks = songs.filter(s => s.daysSinceLast != null && s.daysSinceLast <= 30).sort((a, b) => b.count - a.count).slice(0, 5);
  const monthlyHits = periodHits(streams, 'month', getToday());
  const yearlyHits = periodHits(streams, 'year', getToday());
  return `
    <div class="card dashboard-card dashboard-list-card dashboard-list-month">
      <div class="card-title">今月のよく歌われた曲</div>
      <div class="bar-list">
        ${monthlyHits.length ? monthlyHits.slice(0, 5).map((s, i) => topBarRow(s, i, monthlyHits[0].count)).join('') : '<div class="empty-state">今月の歌唱履歴なし</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-year">
      <div class="card-title">今年のよく歌われた曲</div>
      <div class="bar-list">
        ${yearlyHits.length ? yearlyHits.slice(0, 5).map((s, i) => topBarRow(s, i, yearlyHits[0].count)).join('') : '<div class="empty-state">今年の歌唱履歴なし</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-stale">
      <div class="card-title">久しぶり候補</div>
      <div class="bar-list">
        ${stalePicks.length ? stalePicks.map((s, i) => topBarRow(s, i, stalePicks[0].count)).join('') : '<div class="empty-state">候補なし</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-recent">
      <div class="card-title">最近歌った定番</div>
      <div class="bar-list">
        ${recentPicks.length ? recentPicks.map((s, i) => topBarRow(s, i, recentPicks[0].count)).join('') : '<div class="empty-state">候補なし</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-recent-card">
      <div class="card-title">直近の歌枠</div>
      ${recent.map(s => `
        <div class="activity-row">
          <span class="a-date">${fmtDate(s.date)}</span>
          <span class="a-title">${s.url ? `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title || '配信')}</a>` : escapeHtml(s.title)}</span>
          <span class="a-meta">${icon('mic')} ${s.songs.length}曲</span>
        </div>
      `).join('')}
    </div>
  `;
}

function topBarRow(s, i, max) {
  const pct = Math.round((s.count / max) * 100);
  return `
    <div class="bar-row clickable" data-songkey="${escapeHtml(s.key)}" data-songtitle="${escapeHtml(s.title)}" data-songartist="${escapeHtml(s.artist)}" title="クリックで曲詳細を表示">
      <div class="bar-rank">${i + 1}</div>
      <div class="bar-content">
        <div class="bar-label">${escapeHtml(s.title)} <span style="color:var(--ink-mute);font-size:11px;">/ ${escapeHtml(s.artist)}</span></div>
        <div class="bar-bar" style="width:${pct}%;"></div>
      </div>
      <div class="bar-value">${s.count}</div>
    </div>
  `;
}

function renderLatestStreamLog(stream) {
  if (!stream) {
    return `
      <div class="card dashboard-card dashboard-latest-card">
        <div class="card-title">最新の歌枠</div>
        <div class="empty-state">直近の歌枠はまだありません</div>
      </div>
    `;
  }
  const thumb = stream.url ? youtubeThumb(stream.url) : '';
  const songs = stream.songs || [];

  // 1 カラムになるモバイルで全曲を積むとカードだけで 900px を超えるため、
  // 先頭 5 曲だけ出して残りは折りたたむ。
  const HEAD_COUNT = 5;
  const setlistItem = (s, i) => {
    const titleEl = s.key
      ? `<span class="latest-sl-title is-link" role="button" tabindex="0" data-songkey="${escapeHtml(s.key)}">${escapeHtml(s.title || '—')}</span>`
      : `<span class="latest-sl-title">${escapeHtml(s.title || '—')}</span>`;
    const artistEl = s.artist
      ? `<button class="latest-sl-artist" type="button" data-artist-search="${escapeHtml(s.artist)}">${escapeHtml(s.artist)}</button>`
      : '';
    return `<div class="latest-setlist-item"><strong class="latest-sl-num">${i + 1}</strong><div class="latest-sl-info">${titleEl}${artistEl}</div></div>`;
  };
  const head = songs.slice(0, HEAD_COUNT);
  const rest = songs.slice(HEAD_COUNT);
  const restHtml = rest.length
    ? `<details class="latest-setlist-more">
         <summary>残り${rest.length}曲を表示</summary>
         <div class="latest-setlist-rest">${rest.map((s, i) => setlistItem(s, i + HEAD_COUNT)).join('')}</div>
       </details>`
    : '';

  return `
    <div class="card dashboard-card dashboard-latest-card">
      <div class="card-title">最新の歌枠</div>
      <div class="latest-stream-log">
        <a class="latest-stream-thumb" href="${escapeHtml(stream.url || '#')}" target="_blank" rel="noopener" aria-label="YouTubeで開く">
          ${thumb ? `<img src="${escapeHtml(thumb)}" alt="" width="1280" height="720" loading="eager" fetchpriority="high" decoding="async" referrerpolicy="no-referrer">` : ''}
        </a>
        <div class="latest-stream-body">
          <h3>${escapeHtml(stream.title || '配信')}</h3>
          <p>${icon('mic')} ${(stream.songs || []).length}曲 ・ ${daysSince(stream.date)}日前</p>
          <div class="latest-setlist">
            ${head.length ? head.map(setlistItem).join('') + restHtml : '<span>セットリスト未登録</span>'}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderGenreChart(songs) {
  const { rows, classified: total, unclassified } = genreDistribution(songs);
  if (!rows.length) return '<div class="empty-state">ジャンルデータなし</div>';
  const totalSongs = songs.length || 0;
  const topGenre = rows[0];
  const topShare = totalSongs ? Math.round((topGenre[1] / totalSongs) * 100) : 0;
  return `
    <div class="genre-meter" aria-label="ジャンル分布">
      <div class="genre-meter-track">
        ${rows.map(([genre, count], index) => `
          <span class="genre-meter-segment g${index % 8}" style="width:${Math.max(3, (count / total) * 100)}%" title="${escapeHtml(genre)}: ${count}曲"></span>
        `).join('')}
      </div>
      <div class="genre-breakdown">
        ${rows.slice(0, 8).map(([genre, count], index) => `
          <div class="genre-row">
            <span class="genre-dot g${index % 8}"></span>
            <span class="genre-name">${escapeHtml(genre)}</span>
            <strong>${count}</strong>
          </div>
        `).join('')}
      </div>
      <div class="genre-insights" aria-label="ジャンル集計">
        <div class="genre-insight">
          <span>分類済み</span>
          <strong>${total}<small>曲</small></strong>
        </div>
        <div class="genre-insight">
          <span>未分類</span>
          <strong>${unclassified}<small>曲</small></strong>
        </div>
        <div class="genre-insight">
          <span>ジャンル数</span>
          <strong>${rows.length}<small>種</small></strong>
        </div>
        <div class="genre-insight">
          <span>${escapeHtml(topGenre[0])}</span>
          <strong>${topShare}<small>%</small></strong>
        </div>
      </div>
    </div>
  `;
}

function renderHeatmap(cells) {
  const inRange = cells.filter(c => c.inRange);
  const activeDays = inRange.filter(c => c.value > 0);
  const totalSongs = inRange.reduce((sum, c) => sum + c.value, 0);
  const maxDay = Math.max(0, ...inRange.map(c => c.value));
  const first = inRange[0]?.date;
  const last = inRange[inRange.length - 1]?.date;
  const period = first && last ? `${fmtMonth(first)} - ${fmtMonth(last)}` : '—';
  const months = [];
  const monthMap = new Map();
  for (const cell of inRange) {
    const key = `${cell.date.getFullYear()}-${String(cell.date.getMonth() + 1).padStart(2, '0')}`;
    if (!monthMap.has(key)) {
      const month = { key, date: cell.date, cells: [] };
      monthMap.set(key, month);
      months.push(month);
    }
    monthMap.get(key).cells.push(cell);
  }

  const monthCards = months.map(month => {
    const monthSongs = month.cells.reduce((sum, c) => sum + c.value, 0);
    const monthActive = month.cells.filter(c => c.value > 0).length;
    const monthMax = Math.max(0, ...month.cells.map(c => c.value));
    const days = [...month.cells];
    while (days.length < 31) days.push(null);
    const daysHtml = days.map(c => c ? `
      <span class="heatmap-day ${heatLevel(c.value)}" title="${c.iso}: ${c.value}曲">
        <span>${c.date.getDate()}</span>
      </span>
    ` : '<span class="heatmap-day is-empty" aria-hidden="true"></span>').join('');
    return `
      <section class="heatmap-month-card" aria-label="${fmtMonth(month.date)} ${monthSongs}曲 ${monthActive}日配信">
        <div class="heatmap-month-head">
          <span>${month.date.getMonth() + 1}月</span>
          <strong>${monthSongs}</strong>
        </div>
        <div class="heatmap-month-meta">
          <span>配信 ${monthActive}日</span>
          <span>最多 ${monthMax}曲</span>
        </div>
        <div class="heatmap-days" aria-hidden="true">${daysHtml}</div>
      </section>
    `;
  }).join('');

  return `
    <div class="heatmap-summary">
      <div><span>表示期間</span><strong>${period}</strong></div>
      <div><span>配信日</span><strong>${activeDays.length}日</strong></div>
      <div><span>歌唱曲数</span><strong>${totalSongs}曲</strong></div>
      <div><span>最多</span><strong>${maxDay}曲/日</strong></div>
    </div>
    <div class="heatmap-month-grid">${monthCards}</div>
    <div class="heatmap-legend">
      <span>日ごとの歌唱曲数</span>
      <div class="scale">
        <div class="heatmap-cell"></div>
        <div class="heatmap-cell l1"></div>
        <div class="heatmap-cell l2"></div>
        <div class="heatmap-cell l3"></div>
        <div class="heatmap-cell l4"></div>
      </div>
      <span>多いほど明るい</span>
    </div>
  `;
}
