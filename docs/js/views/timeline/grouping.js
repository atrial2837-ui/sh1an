/**
 * @module views/timeline/grouping
 * @description 配信タイムラインの並べ替え・月ごとのまとめ・セトリの文字列化。DOM には触れない。
 */

/**
 * 並び順を保ったまま、配信を月ごとにまとめる。日付の無い配信は「日付なし」に入れる。
 *
 * @param {{ date: Date|string|null, songs?: object[] }[]} streams
 * @returns {{ key: string, label: string, streams: object[], songCount: number }[]}
 */
export function groupByMonth(streams) {
  const groups = new Map();
  for (const stream of streams) {
    const date = stream.date instanceof Date ? stream.date : new Date(stream.date || NaN);
    const known = !Number.isNaN(date.getTime());
    const key = known ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` : 'unknown';
    if (!groups.has(key)) {
      groups.set(key, { key, label: known ? `${date.getFullYear()}年${date.getMonth() + 1}月` : '日付なし', streams: [], songCount: 0 });
    }
    const group = groups.get(key);
    group.streams.push(stream);
    group.songCount += stream.songs?.length || 0;
  }
  return [...groups.values()];
}

/** 配信を並べ替える。元の配列は変えない。 */
export function sortTimelineStreams(streams, sort) {
  const list = [...streams];
  const dateTime = (stream) => stream.date instanceof Date
    ? stream.date.getTime()
    : new Date(stream.date || 0).getTime();
  const streamIndex = (stream) => Number(stream.index) || 0;
  const songCount = (stream) => stream.songs?.length || 0;
  const byDateDesc = (a, b) => dateTime(b) - dateTime(a) || streamIndex(b) - streamIndex(a);

  switch (sort) {
    case 'date-asc':
      list.sort((a, b) => dateTime(a) - dateTime(b) || streamIndex(a) - streamIndex(b));
      break;
    case 'songs-desc':
      list.sort((a, b) => songCount(b) - songCount(a) || byDateDesc(a, b));
      break;
    case 'songs-asc':
      list.sort((a, b) => songCount(a) - songCount(b) || byDateDesc(a, b));
      break;
    case 'index-desc':
      list.sort((a, b) => streamIndex(b) - streamIndex(a) || byDateDesc(a, b));
      break;
    case 'index-asc':
      list.sort((a, b) => streamIndex(a) - streamIndex(b) || byDateDesc(a, b));
      break;
    case 'title':
      list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ja') || byDateDesc(a, b));
      break;
    case 'date-desc':
    default:
      list.sort(byDateDesc);
      break;
  }
  return list;
}

/** セトリを「曲名 / アーティスト」の行にする。 */
export function formatStreamSetlist(stream) {
  return (stream.songs || [])
    .map((song) => {
      const title = String(song?.title || '').trim();
      const artist = String(song?.artist || '').trim();
      return artist ? `${title} / ${artist}` : title;
    })
    .filter(Boolean)
    .join('\n');
}
