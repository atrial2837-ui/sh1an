import { state } from '../store.js';
import { $, escapeHtml, fmtDate, daysClass } from '../utils.js';
import { RANKING_LIST_LIMIT } from '../config.js';
import { icon } from '../icons.js';
import { computePeriodData, buildPeriodRanking, availableMonths } from '../domain-compat.js';

// ──────────────────────────────────────────────────────────────────────────────
// メインレンダー
// ──────────────────────────────────────────────────────────────────────────────

export function renderRanking() {
  const { songs, streams = [] } = state.data;
  const period = state.rankingPeriod || 'all';

  const panel = $('#panel-ranking');
  if (!panel) return;

  // 期間データ計算（期間指定時のみ）
  const periodData = period === 'all' ? null : computePeriodData(streams, period, {
    now: new Date(),
    month: state.rankingMonth,
    compareMonth: state.rankingCompareMonth,
  });

  // ソート済みリスト
  const sorted = periodData
    ? buildPeriodRanking(songs, periodData)
    : [...songs].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'ja'));

  const limit = state.rankingLimit;
  const visible = sorted.slice(0, limit);
  const streamsLoaded = !!state.channelData?.fullLoaded;

  panel.innerHTML = `
    <div class="section-header">
      <h2>${icon('rank')} ランキング</h2>
      <span class="count-pill">${songs.length}曲中</span>
    </div>
    <div class="ranking-toolbar">
      ${renderPeriodSelector(streams, period, streamsLoaded)}
      ${renderRankingSummary(sorted, periodData)}
    </div>
    ${periodData ? renderPeriodHeader(periodData) : ''}
    ${periodData?.counts.size === 0 ? `
      <div class="empty-state">この期間に歌唱記録がありません</div>
    ` : ''}
    ${periodData?.counts.size !== 0 || !periodData ? `
      <div class="ranking-table-head${periodData ? ' has-delta' : ''}">
        <span>順位</span>
        <span>曲名</span>
        <span>アーティスト</span>
        <span>${periodData ? '回数・増減' : '回数'}</span>
        <span>${periodData ? 'タグ' : '最後に歌った日'}</span>
      </div>
      <div class="song-list ranking-list${periodData ? ' has-delta' : ''}">
        ${visible.map((song, i) => rowHtml(song, i + 1, periodData)).join('')}
      </div>
      ${limit < sorted.length ? `
        <div class="timeline-controls">
          <button class="load-more-btn" id="rank-more">MORE (${sorted.length - limit})</button>
        </div>` : ''}
    ` : ''}
  `;

  // 期間ボタン（panel は描画し直しても残るので、代入で 1 つだけにする）
  panel.onclick = (e) => {
    const periodBtn = e.target.closest('[data-ranking-period]');
    if (!periodBtn) return;
    const newPeriod = periodBtn.dataset.rankingPeriod;
    if (newPeriod !== (state.rankingPeriod || 'all')) {
      state.rankingPeriod = newPeriod;
      state.rankingLimit = RANKING_LIST_LIMIT;
      renderRanking();
    }
  };

  // 月セレクト
  const monthSelect = document.getElementById('ranking-month-select');
  if (monthSelect) {
    monthSelect.addEventListener('change', (e) => {
      if (!e.target.value) return;
      state.rankingMonth = e.target.value;
      state.rankingPeriod = 'month-select';
      state.rankingLimit = RANKING_LIST_LIMIT;
      renderRanking();
    });
  }

  // 比較先セレクト（期間 vs 任意の月で自由に比較）
  const compareSelect = document.getElementById('ranking-compare-select');
  if (compareSelect) {
    compareSelect.addEventListener('change', (e) => {
      state.rankingCompareMonth = e.target.value;
      renderRanking();
    });
  }

  const swapCompare = document.getElementById('ranking-swap-compare');
  if (swapCompare) {
    swapCompare.addEventListener('click', () => {
      const current = state.rankingMonth || '';
      const compare = state.rankingCompareMonth || '';
      if (!current || !compare) return;
      state.rankingMonth = compare;
      state.rankingCompareMonth = current;
      state.rankingPeriod = 'month-select';
      state.rankingLimit = RANKING_LIST_LIMIT;
      renderRanking();
    });
  }

  const more = document.getElementById('rank-more');
  if (more) {
    more.addEventListener('click', () => {
      state.rankingLimit += 50;
      renderRanking();
    });
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// 期間セレクター UI
// ──────────────────────────────────────────────────────────────────────────────

function renderPeriodSelector(streams, currentPeriod, streamsLoaded) {
  const periods = [
    { key: 'all',        label: '全期間' },
    { key: 'month',      label: '今月' },
    { key: 'prev-month', label: '先月' },
    { key: 'week',       label: '直近7日' },
  ];
  const months = availableMonths(streams);
  const currentMonth = state.rankingMonth || '';

  return `
    <div class="ranking-period-selector">
      <div class="period-seg" role="tablist">
        ${periods.map(p => `
          <button
            class="period-btn${currentPeriod === p.key ? ' active' : ''}"
            type="button"
            role="tab"
            aria-selected="${currentPeriod === p.key}"
            data-ranking-period="${p.key}"
            ${(!streamsLoaded && p.key !== 'all') ? 'disabled title="配信データ読み込み中"' : ''}
          >${p.key === 'all' ? p.label : (streamsLoaded ? p.label : p.label + ' ...')}</button>
        `).join('')}
      </div>
      ${months.length && streamsLoaded ? `
        <select id="ranking-month-select" class="select-input period-month-select" title="月を指定">
          <option value="">月を選ぶ</option>
          ${months.map(m => {
            const [y, mo] = m.split('-');
            const label = `${y}年${Number(mo)}月`;
            return `<option value="${m}"${currentPeriod === 'month-select' && currentMonth === m ? ' selected' : ''}>${label}</option>`;
          }).join('')}
        </select>
      ` : ''}
      ${currentPeriod !== 'all' && months.length && streamsLoaded ? `
        <select id="ranking-compare-select" class="select-input period-month-select" title="増減（↑↓）の比較先を選ぶ">
          <option value="">比較: 自動</option>
          ${months.map(m => {
            const [y, mo] = m.split('-');
            const label = `比較: ${y}年${Number(mo)}月`;
            return `<option value="${m}"${(state.rankingCompareMonth || '') === m ? ' selected' : ''}>${label}</option>`;
          }).join('')}
        </select>
        ${currentPeriod === 'month-select' && currentMonth && state.rankingCompareMonth ? `
          <button id="ranking-swap-compare" class="period-btn ranking-swap-btn" type="button" title="表示月と比較月を入れ替える">SWAP</button>
        ` : ''}
      ` : ''}
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────────────────────
// 期間ヘッダー
// ──────────────────────────────────────────────────────────────────────────────

function renderRankingSummary(sorted, periodData) {
  const leader = sorted[0];
  const total = sorted.reduce((sum, song) => sum + (periodData ? (song.periodCount || 0) : (song.count || 0)), 0);
  const leaderCount = leader ? (periodData ? leader.periodCount : leader.count) : 0;
  return `
    <div class="ranking-summary">
      <div class="ranking-summary-item">
        <span>曲数</span>
        <strong>${sorted.length}</strong>
      </div>
      <div class="ranking-summary-item">
        <span>総歌唱</span>
        <strong>${total}</strong>
      </div>
      <div class="ranking-summary-item ranking-summary-leader">
        <span>1位の曲</span>
        <strong>${leader ? escapeHtml(leader.title) : '-'}</strong>
        <small>${leaderCount}回</small>
      </div>
    </div>
  `;
}

function renderPeriodHeader(periodData) {
  const { label, prevLabel, counts, totalSongs } = periodData;
  return `
    <div class="ranking-period-header">
      <span class="ranking-period-label">${escapeHtml(label)}</span>
      <span class="ranking-period-meta">${counts.size}曲・合計${totalSongs}回歌唱
        ${prevLabel ? `<span class="ranking-prev-label">（前：${escapeHtml(prevLabel)}比）</span>` : ''}
      </span>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────────────────────
// HTML 生成
// ──────────────────────────────────────────────────────────────────────────────

function rowHtml(song, displayRank, periodData) {
  const count     = periodData ? song.periodCount : song.count;
  const rank      = periodData ? song.periodRank  : (song.rank ?? displayRank);
  const rankClass = rank === 1 ? 'r1' : rank === 2 ? 'r2' : rank === 3 ? 'r3' : '';

  const countContent = periodData
    ? `<div class="count">${count}<small>回</small></div>
       <div class="rank-delta ${deltaClass(song)}">${deltaLabel(song)}</div>`
    : `<div class="count">${count}<small>回</small></div>`;
  const historyContent = periodData
    ? tagsHtml(song)
    : (song.lastSung
      ? `<span class="last-date">${fmtDate(song.lastSung)}</span><span class="badge ${daysClass(song.daysSinceLast)}">${song.daysSinceLast}日前</span>`
      : '<span class="last-date">未披露</span><span class="badge never">-</span>');

  return `
    <div class="song-row ranking-row" data-songkey="${escapeHtml(song.key)}" data-songtitle="${escapeHtml(song.title)}" data-songartist="${escapeHtml(song.artist)}" title="クリックで詳細を表示">
      <div class="rank ${rankClass}">${rank}</div>
      <div class="info">
        <div class="title">${escapeHtml(song.title)}</div>
      </div>
      <div class="ranking-artist-cell">
        <button class="artist artist-search-btn" type="button" data-artist-search="${escapeHtml(song.artist)}">${escapeHtml(song.artist)}</button>
      </div>
      <div class="song-row-side ranking-count-cell">
        ${countContent}
      </div>
      <div class="ranking-history-cell">
        ${historyContent}
      </div>
    </div>
  `;
}

function tagsHtml(song) {
  const tags = [];
  if (song.genre) tags.push(`<span class="genre-badge">${escapeHtml(song.genre)}</span>`);
  for (const tag of (song.tags || []).slice(0, 2)) {
    tags.push(`<span class="tag-badge">${escapeHtml(tag)}</span>`);
  }
  return tags.length ? tags.join('') : '<span class="muted">-</span>';
}

function deltaClass(song) {
  if (song.isNew)       return 'new';
  if (song.delta > 0)   return 'up';
  if (song.delta < 0)   return 'down';
  return 'same';
}

function deltaLabel(song) {
  if (song.isNew)       return 'NEW';
  if (song.delta > 0)   return `▲${song.delta}`;
  if (song.delta < 0)   return `▼${Math.abs(song.delta)}`;
  return '—';
}
