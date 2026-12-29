/**
 * @file tests/usecase/get-setlist.test.js
 * @description getSetlist UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { getSetlist } from '../../src/usecase/get-setlist.js';
import { saveSongMetadata } from '../../src/usecase/save-song-metadata.js';
import { NotFoundError } from '../../src/domain/error/not-found-error.js';
import { createDeps, seedStream, songByTitle } from '../helpers/admin-fixture.js';

describe('getSetlist', () => {
  test('登録時のコピーではなく曲の現在の値を返す', async () => {
    const deps = createDeps();
    const streamId = await seedStream(deps, ['曲A / 歌手A']);
    const song = await songByTitle(deps, '曲A');
    await saveSongMetadata(deps, {
      songId: song.id, title: '曲A改', artist: '歌手A改', displayKey: '+2', genre: 'アニソン',
    });

    const { stream, songs } = await getSetlist(deps, { streamId: String(streamId) });
    assert.equal(stream.id, streamId);
    const [row] = await deps.streamSongs.findByStreamId(streamId);
    assert.deepEqual(songs, [{
      id: row.id, songId: song.id, position: 1,
      title: '曲A改', artist: '歌手A改', displayKey: '+2', genre: 'アニソン',
    }]);
  });

  test("歌手が '(不明)' の曲は歌手を空欄で返す", async () => {
    const deps = createDeps();
    const streamId = await seedStream(deps, ['曲A']);
    const { songs } = await getSetlist(deps, { streamId });
    assert.equal(songs[0].artist, '');
  });

  test('曲に紐付いていない行はコピーの値を返す', async () => {
    const deps = createDeps();
    const streamId = await seedStream(deps, ['曲A / 歌手A']);
    await deps.streamSongs.replaceForStream(streamId, [
      { streamId, songId: null, position: 1, titleSnapshot: '未紐付け', artistSnapshot: '誰か', songKeySnapshot: 'x', createdAt: 'x' },
      { streamId, songId: 9999, position: 2, titleSnapshot: '消えた曲', artistSnapshot: null, songKeySnapshot: 'y', createdAt: 'x' },
      { streamId, songId: null, position: 3, titleSnapshot: '不明曲', artistSnapshot: '(不明)', songKeySnapshot: 'z', createdAt: 'x' },
    ]);

    const { songs } = await getSetlist(deps, { streamId });
    assert.deepEqual(
      songs.map((s) => [s.songId, s.title, s.artist, s.displayKey, s.genre]),
      [[null, '未紐付け', '誰か', '', ''], [null, '消えた曲', '', '', ''], [null, '不明曲', '', '', '']],
    );
  });

  test('存在しない歌枠は NotFoundError', async () => {
    await assert.rejects(() => getSetlist(createDeps(), { streamId: 9999 }), NotFoundError);
  });
});
