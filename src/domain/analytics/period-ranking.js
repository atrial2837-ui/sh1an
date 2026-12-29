/**
 * @module domain/analytics/period-ranking
 * @description ランキングの期間集計（直近7日・今月・先月・指定月と、比較期間との増減）。
 *
 * @副作用 なし (now を引数化)
 */

/** @param {{ date?: Date|string }} stream */
function streamDate(stream) {
  return stream.date instanceof Date ? stream.date : new Date(stream.date || 0);
}

/** 指定月の初日 0:00 〜 末日 23:59:59（monthIndex は 0 始まり。範囲外は年をまたぐ） */
function monthRange(year, monthIndex) {
  return [new Date(year, monthIndex, 1), new Date(year, monthIndex + 1, 0, 23, 59, 59)];
}

const monthLabel = (date) => `${date.getFullYear()}年${date.getMonth() + 1}月`;

/**
 * 期間内の曲ごとの歌唱回数。
 *
 * @param {ReadonlyArray<object>} streams
 * @param {Date} start
 * @param {Date} end
 * @returns {Map<string, number>}
 */
export function countSongsInRange(streams, start, end) {
  const counts = new Map();
  for (const stream of streams) {
    const d = streamDate(stream);
    if (d >= start && d <= end) {
      for (const song of stream.songs || []) {
        counts.set(song.key, (counts.get(song.key) || 0) + 1);
      }
    }
  }
  return counts;
}

/**
 * 期間と比較期間の集計。'all' や月未指定など対象外の場合は null。
 *
 * @param {ReadonlyArray<object>} streams
 * @param {string} period - 'week' | 'month' | 'prev-month' | 'month-select'
 * @param {{ now: Date, month?: string, compareMonth?: string }} options - month / compareMonth は 'YYYY-MM'
 */
export function computePeriodData(streams, period, { now, month = '', compareMonth = '' }) {
  let start, end, prevStart, prevEnd, label, prevLabel;

  if (period === 'week') {
    end = new Date(now);
    start = new Date(now);
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    prevEnd   = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1);
    prevStart = new Date(prevEnd); prevStart.setDate(prevEnd.getDate() - 6);
    prevStart.setHours(0, 0, 0, 0);
    label = '直近7日';
    prevLabel = '前の7日';

  } else if (period === 'month') {
    const y = now.getFullYear(), m = now.getMonth();
    [start, end] = monthRange(y, m);
    [prevStart, prevEnd] = monthRange(y, m - 1);
    label     = `${y}年${m + 1}月`;
    prevLabel = monthLabel(prevStart);

  } else if (period === 'prev-month') {
    const y = now.getFullYear(), rawM = now.getMonth() - 1;
    const adjY = rawM < 0 ? y - 1 : y;
    const adjM = ((rawM % 12) + 12) % 12;
    [start, end] = monthRange(adjY, adjM);
    [prevStart, prevEnd] = monthRange(adjY, adjM - 1);
    label     = `${adjY}年${adjM + 1}月（先月）`;
    prevLabel = monthLabel(prevStart);

  } else if (period === 'month-select' && month) {
    const [y, mo] = month.split('-').map(Number);
    [start, end] = monthRange(y, mo - 1);
    [prevStart, prevEnd] = monthRange(y, mo - 2);
    label     = `${y}年${mo}月`;
    prevLabel = monthLabel(prevStart);

  } else {
    return null;
  }

  // 比較先を自由に指定（未指定なら直前の期間と自動比較）
  if (compareMonth) {
    const [cy, cm] = compareMonth.split('-').map(Number);
    if (cy && cm) {
      [prevStart, prevEnd] = monthRange(cy, cm - 1);
      prevLabel = `${cy}年${cm}月`;
    }
  }

  const counts     = countSongsInRange(streams, start, end);
  const prevCounts = countSongsInRange(streams, prevStart, prevEnd);
  const totalSongs = [...counts.values()].reduce((s, n) => s + n, 0);

  return { label, prevLabel, start, end, counts, prevCounts, totalSongs };
}

/**
 * 期間内に歌われた曲の順位表（periodCount / delta / isNew / periodRank を付与）。
 *
 * @param {ReadonlyArray<object>} songs
 * @param {{ counts: Map<string, number>, prevCounts: Map<string, number> }} periodData
 */
export function buildPeriodRanking(songs, { counts, prevCounts }) {
  const songMap = new Map(songs.map(s => [s.key, s]));
  const result = [];
  for (const [key, count] of counts) {
    const song = songMap.get(key);
    if (!song) continue;
    const prev = prevCounts.get(key) || 0;
    result.push({ ...song, periodCount: count, delta: count - prev, isNew: prev === 0 });
  }
  result.sort((a, b) => b.periodCount - a.periodCount || a.title.localeCompare(b.title, 'ja'));
  result.forEach((s, i) => { s.periodRank = i + 1; });
  return result;
}

/**
 * 配信がある月の一覧（'YYYY-MM'、新しい順）。
 *
 * @param {ReadonlyArray<object>} streams
 * @returns {string[]}
 */
export function availableMonths(streams) {
  const months = new Set();
  for (const stream of streams) {
    const d = streamDate(stream);
    if (!isNaN(d)) {
      months.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
  }
  return [...months].sort().reverse();
}
