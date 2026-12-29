/**
 * @module admin/site-compare
 * @description 登録済み（D1）と公開サイトの件数を見比べる純粋関数。
 */

const sum = (items, key) => items.reduce((total, item) => total + (Number(item?.[key]) || 0), 0);

/** Date か日付文字列を YYYY-MM-DD にそろえる。 */
export function toDay(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    return [value.getFullYear(), value.getMonth() + 1, value.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  }
  const m = String(value || '').match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  return m ? [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-') : '';
}

/**
 * @param {{ channels?: object[] }|null} registered - `/api/admin/status` の応答
 * @param {{ stats?: object }[]|null} published - 公開データのチャンネル一覧
 * @returns {{ rows: { label: string, registered: number|string|null, published: number|string|null, same: boolean }[],
 *   matched: boolean|null }} matched は片方でも取得できていなければ null
 */
export function compareSite(registered, published) {
  const d1 = registered?.channels ?? null;
  const site = published?.map((channel) => channel.stats || {}) ?? null;
  const latest = (days) => days.filter(Boolean).sort().at(-1) || '';

  const rows = [
    ['歌枠', d1 && sum(d1, 'streamCount'), site && sum(site, 'streams')],
    ['曲', d1 && sum(d1, 'songCount'), site && sum(site, 'repertoire')],
    ['総歌唱', d1 && sum(d1, 'singCount'), site && sum(site, 'total')],
    ['最新の歌枠', d1 && latest(d1.map((c) => toDay(c.lastStreamedOn))), site && latest(site.map((s) => toDay(s.updateDate)))],
  ].map(([label, a, b]) => ({ label, registered: a, published: b, same: a === null || b === null || a === b }));

  return { rows, matched: d1 && site ? rows.every((row) => row.same) : null };
}
