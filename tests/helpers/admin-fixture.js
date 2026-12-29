/**
 * @file tests/helpers/admin-fixture.js
 * @description 管理系ユースケースのテストで共有するインメモリ依存とデータ投入。
 */

import { addStream } from '../../src/usecase/add-stream.js';
import {
  InMemoryArtistRepository,
  InMemorySongRepository,
  InMemoryStreamRepository,
  InMemoryStreamSongRepository,
  InMemorySongChannelStatsRepository,
  InMemoryChannelRepository,
  FakeClock,
} from '../../src/infra/in-memory/index.js';
import { FakeTimestamps } from './fake-timestamps.js';

const CREATED = '2026-01-01T00:00:00.000Z';

export function createDeps() {
  const artists = new InMemoryArtistRepository();
  return {
    artists,
    songs: new InMemorySongRepository(artists),
    streams: new InMemoryStreamRepository(),
    streamSongs: new InMemoryStreamSongRepository(),
    stats: new InMemorySongChannelStatsRepository(),
    channels: new InMemoryChannelRepository([
      { id: 1, code: 'new', name: '新ch', sort_order: 1, created_at: CREATED },
      { id: 2, code: 'old', name: '旧ch', sort_order: 2, created_at: CREATED },
    ]),
    timestamps: new FakeTimestamps(),
    clock: new FakeClock(new Date(CREATED)),
  };
}

let serial = 0;

/** 歌枠を 1 件登録して streamId を返す。lines は「曲名 / 歌手」の配列。 */
export async function seedStream(deps, lines, over = {}) {
  serial += 1;
  const { streamId } = await addStream(deps, {
    channelCode: 'new',
    streamedOn: '2026-01-15',
    title: `歌枠${serial}`,
    url: `https://example.com/stream/${serial}`,
    songsText: lines.join('\n'),
    ...over,
  });
  return streamId;
}

export async function songByTitle(deps, title) {
  return (await deps.songs.findAll()).find((s) => s.title === title);
}

/** 曲名 → 歌唱回数 (指定チャンネル)。 */
export async function singCounts(deps, channelId = 1) {
  const titles = new Map((await deps.songs.findAll()).map((s) => [s.id, s.title]));
  return Object.fromEntries(
    (await deps.stats.findByChannelId(channelId)).map((r) => [titles.get(r.song_id), r.sing_count]),
  );
}

/** 「何も書き換わっていない」を確かめるための全データの写し。 */
export async function snapshot(deps) {
  return {
    artists: await deps.artists.findAll(),
    songs: await deps.songs.findAll(),
    streams: await deps.streams.findAll(),
    rows: await deps.streamSongs.findAll(),
    stats: await deps.stats.findAll(),
    timestamps: deps.timestamps.all(),
  };
}
