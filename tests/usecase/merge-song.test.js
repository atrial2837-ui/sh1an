/**
 * @file tests/usecase/merge-song.test.js
 * @description mergeSong UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSong } from '../../src/usecase/merge-song.js';
import { ValidationError } from '../../src/domain/error/validation-error.js';
import { NotFoundError } from '../../src/domain/error/not-found-error.js';
import { createDeps, seedStream, songByTitle, singCounts, snapshot } from '../helpers/admin-fixture.js';

async function setup() {
  const deps = createDeps();
  await seedStream(deps, ['正しい曲 / 正しい歌手', '誤記の曲 / 誤記の歌手']);
  await seedStream(deps, ['誤記の曲 / 誤記の歌手']);
  await seedStream(deps, ['誤記の曲 / 誤記の歌手'], { channelCode: 'old' });
  const target = await songByTitle(deps, '正しい曲');
  const source = await songByTitle(deps, '誤記の曲');
  return { deps, target, source };
}

const artistNames = async (deps) => (await deps.artists.findAll()).map((a) => a.name).sort();

describe('mergeSong', () => {
  test('セトリの参照と song_key_snapshot を統合先へ付け替える', async () => {
    const { deps, source, target } = await setup();
    const result = await mergeSong(deps, { fromId: String(source.id), toId: String(target.id) });

    assert.equal(result.movedRows, 3);
    const rows = await deps.streamSongs.findAll();
    assert.ok(rows.every((r) => r.song_id === target.id));
    assert.ok(rows.every((r) => r.song_key_snapshot === target.song_key));
    assert.equal(await deps.songs.findById(source.id), null);
    assert.deepEqual(result.from, { id: source.id, title: '誤記の曲', artist: '誤記の歌手' });
    assert.deepEqual(result.into, { id: target.id, title: '正しい曲', artist: '正しい歌手' });
  });

  test('歌唱回数はチャンネルごとに合算する', async () => {
    const { deps, source, target } = await setup();
    await mergeSong(deps, { fromId: source.id, toId: target.id });

    assert.deepEqual(await singCounts(deps, 1), { '正しい曲': 3 });
    assert.deepEqual(await singCounts(deps, 2), { '正しい曲': 1 });
  });

  test('使う曲がなくなったアーティストは削除する', async () => {
    const { deps, source, target } = await setup();
    const result = await mergeSong(deps, { fromId: source.id, toId: target.id });

    assert.equal(result.deletedArtist, '誤記の歌手');
    assert.deepEqual(await artistNames(deps), ['正しい歌手']);
  });

  test('他の曲が使うアーティストは残す', async () => {
    const { deps, source, target } = await setup();
    await seedStream(deps, ['別の曲 / 誤記の歌手']);
    const result = await mergeSong(deps, { fromId: source.id, toId: target.id });

    assert.equal(result.deletedArtist, null);
    assert.deepEqual(await artistNames(deps), ['正しい歌手', '誤記の歌手']);
  });

  test('同じアーティストの曲どうしの統合ではアーティストを残す', async () => {
    const deps = createDeps();
    await seedStream(deps, ['曲A / 歌手', '曲A! / 歌手']);
    const a = await songByTitle(deps, '曲A');
    const b = await songByTitle(deps, '曲A!');
    const result = await mergeSong(deps, { fromId: b.id, toId: a.id });

    assert.equal(result.deletedArtist, null);
    assert.deepEqual(await artistNames(deps), ['歌手']);
  });

  test('同一 id・id 欠落は ValidationError、存在しない id は NotFoundError で何も変わらない', async () => {
    const { deps, source, target } = await setup();
    const before = await snapshot(deps);
    const cases = [
      [{ fromId: target.id, toId: target.id }, ValidationError],
      [{ toId: target.id }, ValidationError],
      [{ fromId: source.id }, ValidationError],
      [{ fromId: 'abc', toId: target.id }, ValidationError],
      [{ fromId: 9999, toId: target.id }, NotFoundError],
      [{ fromId: source.id, toId: 9999 }, NotFoundError],
    ];
    for (const [input, type] of cases) {
      await assert.rejects(() => mergeSong(deps, input), type, JSON.stringify(input));
    }
    assert.deepEqual(await snapshot(deps), before);
  });
});

describe('mergeSong: キー・ジャンルの引き継ぎ', () => {
  test('残す曲で未設定の項目だけ、消す曲の設定を引き継ぐ', async () => {
    const deps = createDeps();
    await seedStream(deps, ['曲A / 歌手A', '曲B / 歌手B']);
    const from = await songByTitle(deps, '曲A');
    const to = await songByTitle(deps, '曲B');
    await deps.songs.updateMetadata(from.id, { displayKey: '+2', genre: 'アニソン' });
    await deps.songs.updateMetadata(to.id, { displayKey: '', genre: 'J-POP' });
    await mergeSong(deps, { fromId: from.id, toId: to.id });
    const merged = await deps.songs.findById(to.id);
    assert.equal(merged.display_key, '+2');
    assert.equal(merged.genre, 'J-POP');
  });
});
