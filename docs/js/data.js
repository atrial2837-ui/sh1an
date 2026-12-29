import { daysSince } from './utils.js';
import {
  deriveArtists,
  formatDateRaw,
  inferAllTags,
  inferMoodTags,
  inferSeasonTags,
  parseDateIso,
  singerTags,
  trendLabel,
  withDenseRank,
} from './domain-compat.js';
import { ensureSongsTags } from './tagging.js';

function dataVersion() {
  try {
    const moduleVersion = new URL(import.meta.url).searchParams.get('v');
    if (moduleVersion) return moduleVersion;
  } catch (_) {}
  try {
    const mainScript = document.querySelector('script[type="module"][src*="main.js"]')?.src || '';
    const scriptVersion = new URL(mainScript, location.href).searchParams.get('v');
    if (scriptVersion) return scriptVersion;
  } catch (_) {}
  return 'dev';
}

const DATA_VERSION = dataVersion();
const dataUrl = (path) => `${path}?v=${encodeURIComponent(DATA_VERSION)}`;

const STATIC_URLS = {
  meta: dataUrl('/data/meta.json'),
  songs: dataUrl('/data/songs.json'),
  streams: dataUrl('/data/streams.json'),
};
const FALLBACK_URL = '/api/data';

function parseApiDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const text = String(value).trim().replaceAll('/', '-');
  const m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  const date = new Date(+m[1], +m[2] - 1, +m[3]);
  date.setHours(0, 0, 0, 0);
  return date;
}

function parseGeneratedAt(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const date = new Date(value);
  if (!Number.isNaN(date.getTime())) {
    date.setHours(0, 0, 0, 0);
    return date;
  }
  return parseDateIso(value);
}

function withGeneratedAt(stats, generatedAt) {
  const source = stats || {};
  return {
    ...source,
    dataGeneratedAt: generatedAt || source.dataGeneratedAt || null,
    dataGeneratedDate: parseGeneratedAt(generatedAt || source.dataGeneratedAt),
  };
}

function mergeChannels(datasets, baseStats = {}) {
  const songMap = new Map();
  const streams = [];
  for (const dataset of datasets) {
    for (const song of dataset.songs || []) {
      const existing = songMap.get(song.key);
      if (existing) {
        existing.count += song.count;
        existing.channels = Array.from(new Set([...existing.channels, ...song.channels]));
        if (!existing.displayKey && song.displayKey) {
          existing.displayKey = song.displayKey;
          existing.keyText = song.displayKey;
        }
        if (!existing.genre || existing.genre === '未分類') {
          existing.genre = song.genre || existing.genre;
          existing.genreText = existing.genre;
        }
      } else {
        songMap.set(song.key, {
          ...song,
          channels: [...song.channels],
          dates: [],
          streamRefs: [],
        });
      }
    }
    streams.push(...(dataset.streams || []));
  }

  streams.sort((a, b) => (b.date || 0) - (a.date || 0));
  const refsBySongKey = new Map();
  for (const stream of streams) {
    for (const song of stream.songs || []) {
      if (!refsBySongKey.has(song.key)) refsBySongKey.set(song.key, []);
      // song.t（承認済みタイムスタンプ秒数）があれば、その曲固有の参照に付与する。
      // 曲詳細サムネの YouTube 遷移でこの秒数へジャンプする。
      refsBySongKey.get(song.key).push(song.t != null ? { ...stream, t: song.t } : stream);
    }
  }

  for (const song of songMap.values()) {
    const refs = refsBySongKey.get(song.key) || [];
    const dates = refs.map((stream) => stream.date).filter(Boolean).sort((a, b) => b - a);
    song.streamRefs = refs;
    song.dates = dates;
    song.lastSung = dates[0] || null;
    song.firstSung = dates[dates.length - 1] || null;
    song.daysSinceLast = daysSince(song.lastSung);
  }

  const songs = withDenseRank(Array.from(songMap.values()));
  const total = datasets.reduce((sum, dataset) => sum + (dataset.stats?.total || 0), 0);
  const newestStream = streams[0]?.date || null;
  const stats = {
    title: '全期間',
    updateText: newestStream ? formatDateRaw(parseDateIso(newestStream)) : '',
    updateDate: newestStream,
    total,
    repertoire: songs.length,
    streams: datasets.reduce((sum, dataset) => sum + (dataset.stats?.streams || 0), 0),
    avgPerStream: streams.length ? Math.round((total / streams.length) * 10) / 10 : 0,
    channelId: 'all',
    channelLabel: '全期間',
    keyPublished: datasets.some((dataset) => dataset.stats?.keyPublished),
    ...baseStats,
  };
  if (typeof stats.updateDate === 'string') stats.updateDate = parseDateIso(stats.updateDate);
  return { stats, songs, streams, orphans: [], artists: deriveArtists(songs) };
}

function fmtApiDate(date) {
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
}

export function ensureSongTags(song) {
  if (!song || song.__tagsReady) return song;

  // 個別タグ（表示用に分離）
  song.seasonTags = inferSeasonTags(song);
  song.seasonText = song.seasonTags.join(' ');
  song.moodTags = inferMoodTags(song);
  song.moodText = song.moodTags.join(' ');
  song.trend = trendLabel(song);
  song.singerTags = singerTags(song);
  song.singerTagText = song.singerTags.join(' ');
  song.moodTagText = song.moodTags.join(' ');

  // 統合タグ（統計 + ジャンル + 複合タグを含む全タグ）
  const allTags = inferAllTags(song);
  song.compositeTags = allTags.filter(t =>
    !song.seasonTags.includes(t) &&
    !song.moodTags.includes(t) &&
    !song.singerTags.includes(t) &&
    t !== song.trend
  );
  song.compositeTagText = song.compositeTags.join(' ');

  // 検索用タグテキスト（全タグを結合）
  song.tagText = [
    song.seasonText,
    song.moodText,
    song.singerTagText,
    song.trend,
    song.moodTagText,
    song.compositeTagText,
  ].filter(Boolean).join(' ');

  song.allTags = allTags;
  song.__tagsReady = true;
  return song;
}

export { ensureSongsTags } from './tagging.js';

function hydrateDataset(dataset) {
  if (!dataset) return null;

  dataset.stats = dataset.stats || {};
  dataset.stats.updateDate = parseApiDate(dataset.stats.updateDate);
  dataset.stats.keyPublished = !!dataset.stats.keyPublished;
  dataset.songs = dataset.songs || [];
  dataset.streams = dataset.streams || [];
  dataset.orphans = dataset.orphans || [];
  if (!Array.isArray(dataset.artists)) dataset.artists = [];

  for (const stream of dataset.streams) {
    stream.date = parseApiDate(stream.date);
    stream.monthKey = stream.monthKey || (
      stream.date
        ? `${stream.date.getFullYear()}-${String(stream.date.getMonth() + 1).padStart(2, '0')}`
        : ''
    );
    stream.year = stream.year || stream.date?.getFullYear() || null;
    stream.month = stream.month || (stream.date ? stream.date.getMonth() + 1 : null);
    stream.dayOfWeek = stream.dayOfWeek ?? (stream.date ? stream.date.getDay() : null);
    stream.songs = stream.songs || [];
  }
  dataset.streams.sort((a, b) => (b.date || 0) - (a.date || 0));

  const songByKey = new Map();
  for (const song of dataset.songs) {
    song.displayKey = song.displayKey || '';
    song.keyText = song.keyText || song.displayKey;
    song.genre = song.genre || '未分類';
    song.genreText = song.genreText || song.genre;
    song.channels = Array.isArray(song.channels) ? song.channels : Array.from(song.channels || []);
    song.count = Number(song.count || 0);
    songByKey.set(song.key, song);
  }

  for (const stream of dataset.streams) {
    stream.songs = (stream.songs || []).map((item) => {
      const song = songByKey.get(item.key);
      const mapped = {
        title: item.title || song?.title || '',
        artist: item.artist || song?.artist || '',
        key: item.key || song?.key || '',
        raw: item.raw || '',
      };
      // t（承認済みタイムスタンプ秒数）を保持（曲詳細サムネの YouTube 遷移用）
      if (item.t != null) mapped.t = item.t;
      return mapped;
    });
  }

  const refsBySongKey = new Map();
  for (const stream of dataset.streams) {
    for (const song of stream.songs) {
      if (!refsBySongKey.has(song.key)) refsBySongKey.set(song.key, []);
      // 曲固有の t があれば付与した stream 参照を push する。
      refsBySongKey.get(song.key).push(song.t != null ? { ...stream, t: song.t } : stream);
    }
  }

  for (const song of dataset.songs) {
    const refs = refsBySongKey.get(song.key) || [];
    const dates = refs.map((stream) => stream.date).filter(Boolean).sort((a, b) => b - a);
    song.streamRefs = refs;
    song.dates = dates;
    song.lastSung = dates[0] || null;
    song.firstSung = dates[dates.length - 1] || null;
    song.daysSinceLast = daysSince(song.lastSung);
    song.seasonTags = [];
    song.seasonText = '';
    song.moodTags = [];
    song.moodText = '';
    song.singerTags = [];
    song.tagText = '';
    song.trend = '';
    song.__tagsReady = false;
  }
  dataset.songs = withDenseRank(dataset.songs);
  if (!dataset.artists.length) {
    dataset.artists = deriveArtists(dataset.songs);
  }

  return dataset;
}

function hydratePayload(payload) {
  const channels = payload.channels || {};
  for (const key of Object.keys(channels)) {
    channels[key] = hydrateDataset(channels[key]);
  }
  const combined = payload.combined?.songs
    ? hydrateDataset(payload.combined)
    : mergeChannels(Object.values(channels), payload.combined?.stats || {});
  return {
    channels,
    combined,
    fullLoaded: true,
  };
}

async function fetchJson(url, cache = 'force-cache') {
  const res = await fetch(url, { cache });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

function channelStatsFromMeta(meta, code) {
  const item = meta.channels?.[code] || {};
  return withGeneratedAt(item.stats || item, meta.generatedAt);
}

function combinedStatsFromMeta(meta) {
  const item = meta.combined || {};
  return withGeneratedAt(item.stats || item, meta.generatedAt);
}

async function loadStaticSplit(metaPayload = null, onSongsReady = null, cache = undefined) {
  let meta = metaPayload;

  // songs と streams を並行取得（streams が大きいので songs の方が先に届く）
  const songsPromise   = fetchJson(STATIC_URLS.songs, cache);
  const streamsPromise = fetchJson(STATIC_URLS.streams, cache);
  // 先に別のファイルで失敗したとき、待たれなくなった通信のエラーを放置しない
  songsPromise.catch(() => {});
  streamsPromise.catch(() => {});

  if (!meta) {
    meta = await fetchJson(STATIC_URLS.meta, cache);
  }

  const songs = await songsPromise;

  // songs が届いた時点で部分データをコールバック通知（streams はまだ待機中）
  if (onSongsReady) {
    const partialChannels = {};
    for (const [code, channelSongs] of Object.entries(songs.channels || {})) {
      const mapped = channelSongs.map(s => {
        if (!Array.isArray(s.channels)) s.channels = [code];
        return s;
      });
      partialChannels[code] = {
        stats: channelStatsFromMeta(meta, code),
        songs: mapped,
        streams: [],
        orphans: [],
        artists: [],
      };
    }
    const partial = hydratePayload({
      channels: partialChannels,
      combined: { stats: combinedStatsFromMeta(meta) },
      generatedAt: meta.generatedAt || null,
      dataGeneratedDate: parseGeneratedAt(meta.generatedAt),
    });
    partial.fullLoaded = false;
    partial.partialLoaded = true;
    try { onSongsReady(partial); } catch (_) {}
  }

  const streams = await streamsPromise;

  const channels = {};
  const codes = new Set([
    ...Object.keys(meta.channels || {}),
    ...Object.keys(songs.channels || {}),
    ...Object.keys(streams.channels || {}),
  ]);
  for (const code of codes) {
    const channelSongs = songs.channels?.[code] || [];
    for (const song of channelSongs) {
      if (!Array.isArray(song.channels)) song.channels = [code];
    }
    channels[code] = {
      stats: channelStatsFromMeta(meta, code),
      songs: channelSongs,
      streams: streams.channels?.[code] || [],
      orphans: [],
      artists: [],
    };
  }
  return hydratePayload({
    channels,
    combined: { stats: combinedStatsFromMeta(meta) },
    generatedAt: meta.generatedAt || null,
    dataGeneratedDate: parseGeneratedAt(meta.generatedAt),
  });
}

async function loadStaticMeta() {
  const meta = await fetchJson(STATIC_URLS.meta);
  const channels = {};
  for (const [code, stats] of Object.entries(meta.channels || {})) {
    channels[code] = hydrateDataset({
      stats: withGeneratedAt(stats, meta.generatedAt),
      songs: [],
      streams: [],
      orphans: [],
      artists: [],
    });
  }
  const combined = hydrateDataset({
    stats: withGeneratedAt(meta.combined || {}, meta.generatedAt),
    songs: [],
    streams: [],
    orphans: [],
    artists: [],
  });
  return {
    channels,
    combined,
    generatedAt: meta.generatedAt || null,
    dataGeneratedDate: parseGeneratedAt(meta.generatedAt),
    fullLoaded: false,
  };
}

async function loadFallbackApi() {
  const res = await fetch(FALLBACK_URL, { cache: 'no-store' });
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body.error ? `: ${body.error}` : '';
    } catch (_) {
      detail = `: HTTP ${res.status}`;
    }
    throw new Error(`${FALLBACK_URL}${detail}`);
  }
  return hydratePayload(await res.json());
}

/**
 * 公開用の静的データをすべて読み込む。
 *
 * @param {{ meta?: object, onSongsReady?: (data: object) => void, fresh?: boolean }} [options]
 *   fresh はブラウザに残った写しを使わず取り直す。管理画面で反映状況を確かめるときに使う
 */
export async function loadAll(options = {}) {
  try {
    return await loadStaticSplit(options.meta || null, options.onSongsReady || null, options.fresh ? 'no-store' : undefined);
  } catch (staticError) {
    try {
      return await loadFallbackApi();
    } catch (fallbackError) {
      throw new Error(`APIからデータを取得できませんでした: ${staticError.message}; ${fallbackError.message}`);
    }
  }
}

export async function loadInitial() {
  try {
    return await loadStaticMeta();
  } catch (staticError) {
    try {
      return await loadFallbackApi();
    } catch (fallbackError) {
      throw new Error(`APIからデータを取得できませんでした: ${staticError.message}; ${fallbackError.message}`);
    }
  }
}
