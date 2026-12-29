/**
 * @module domain/analytics/genre-stats
 * @description ジャンル集計の純粋関数群。
 *
 * @副作用 なし
 */

/**
 * 曲一覧で使うジャンル名（空なら「未分類」）。
 *
 * @param {object} song
 * @returns {string}
 */
export function genreLabel(song) {
  return String(song.genre || '未分類').trim() || '未分類';
}

/**
 * ジャンルごとの曲数（未分類を含む。多い順、同数はジャンル名順）。
 *
 * @param {ReadonlyArray<object>} songs
 * @returns {Array<[string, number]>}
 */
export function genreCounts(songs) {
  const counts = new Map();
  for (const song of songs || []) {
    const genre = genreLabel(song);
    counts.set(genre, (counts.get(genre) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'));
}

/**
 * ダッシュボードのジャンル分布（未分類は内訳から除き、件数だけ返す）。
 *
 * @param {ReadonlyArray<object>} songs
 * @returns {{ rows: Array<[string, number]>, classified: number, unclassified: number }}
 */
export function genreDistribution(songs) {
  const counts = new Map();
  for (const song of songs) {
    const genre = song.genre || song.genreText || '未分類';
    if (genre === '未分類') continue;
    counts.set(genre, (counts.get(genre) || 0) + 1);
  }
  const rows = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const classified = rows.reduce((sum, [, count]) => sum + count, 0);
  return { rows, classified, unclassified: Math.max(0, songs.length - classified) };
}
