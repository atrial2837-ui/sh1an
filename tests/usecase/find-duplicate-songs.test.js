/**
 * @file tests/usecase/find-duplicate-songs.test.js
 * @description findDuplicateSongs UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { findDuplicateSongs } from '../../src/usecase/find-duplicate-songs.js';
import { createDeps, seedStream } from '../helpers/admin-fixture.js';

describe('findDuplicateSongs', () => {
  test('重複がなければ空', async () => {
    const deps = createDeps();
    await seedStream(deps, ['曲A / 歌手', '曲B / 歌手']);
    assert.deepEqual(await findDuplicateSongs(deps), { groups: [] });
  });

  test('記号差の曲をまとめ、他の曲でも使われている歌手表記を先頭にする', async () => {
    const deps = createDeps();
    await seedStream(deps, ['スクリ~ム / Singer', 'スクリ〜ム / Singar', '別の曲 / Singer']);
    await seedStream(deps, ['スクリ〜ム / Singar']);

    const { groups } = await findDuplicateSongs(deps);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].confidence, 'safe');
    assert.deepEqual(
      groups[0].songs.map((s) => [s.artist, s.singCount, s.artistSongCount]),
      [['Singer', 1, 2], ['Singar', 2, 1]],
    );
  });

  test('同名異曲は要確認にして、安全な候補より後に並べる', async () => {
    const deps = createDeps();
    await seedStream(deps, ['花 / Guiano', '花! / ORANGE RANGE', '空 / 歌手', '空! / 歌手']);
    const { groups } = await findDuplicateSongs(deps);
    assert.deepEqual(groups.map((g) => [g.key, g.confidence]), [['空', 'safe'], ['花', 'review']]);
  });
});
