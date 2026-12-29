/**
 * @module usecase/delete-stream
 * @description 歌枠を、セトリ・歌唱回数・タイムスタンプごと削除する。
 */

import { NotFoundError } from '../domain/error/not-found-error.js';

/**
 * @param {import('./add-stream.js').AddStreamDeps & { timestamps?: object }} deps
 * @param {{ streamId: number|string }} input
 */
export async function deleteStream(deps, { streamId }) {
  const stream = await deps.streams.findById(Number(streamId));
  if (!stream) throw new NotFoundError('指定した歌枠が見つかりません');
  const channel = (await deps.channels.findAll()).find((c) => c.id === stream.channel_id);
  if (!channel) throw new NotFoundError('歌枠のチャンネルが見つかりません');

  const songs = await deps.streamSongs.findByStreamId(stream.id);
  const songIds = songs.map((s) => s.song_id).filter((id) => id != null);
  await deps.stats.decrementBySongIds(songIds, channel.id, deps.clock.now().toISOString());
  await deps.streamSongs.deleteByStreamId(stream.id);
  await deps.streams.deleteById(stream.id);

  // 残すと、次に同じ枠番号で登録した歌枠に古い時刻が付いてしまう
  if (deps.timestamps && stream.source_index != null
      && !(await deps.streams.findByChannelSourceIndex(channel.id, stream.source_index))) {
    await deps.timestamps.deleteByStream(channel.code, stream.source_index);
  }

  return {
    ok: true,
    deleted: { id: stream.id, sourceIndex: stream.source_index, title: stream.title, songCount: songs.length },
  };
}
