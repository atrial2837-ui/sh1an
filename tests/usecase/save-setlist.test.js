/**
 * @file tests/usecase/save-setlist.test.js
 * @description saveSetlist UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { saveSetlist } from '../../src/usecase/save-setlist.js';
import { getSetlist } from '../../src/usecase/get-setlist.js';
import { mergeSong } from '../../src/usecase/merge-song.js';
import { saveSongMetadata } from '../../src/usecase/save-song-metadata.js';
import { ValidationError } from '../../src/domain/error/validation-error.js';
import { NotFoundError } from '../../src/domain/error/not-found-error.js';
import { createDeps, seedStream, songByTitle, singCounts, snapshot } from '../helpers/admin-fixture.js';

const LINES = ['曲A / 歌手A', '曲B / 歌手B', '曲C / 歌手C'];

/** 編集画面と同じく、現在のセトリを読み込んで保存用の行にする。 */
async function load(deps, streamId) {
  const { songs } = await getSetlist(deps, { streamId });
  return songs.map(({ id, title, artist, displayKey, genre }) => (
    { rowId: id, title, artist, displayKey, genre }
  ));
}

async function setup(lines = LINES) {
  const deps = createDeps();
  const streamId = await seedStream(deps, lines, { sourceIndex: 10 });
  return { deps, streamId, items: await load(deps, streamId) };
}

const titles = async (deps, streamId) => (await getSetlist(deps, { streamId })).songs.map((s) => s.title);

describe('saveSetlist: 変更のない行', () => {
  test('そのまま保存すると曲の紐付けと歌唱回数が変わらない', async () => {
    const { deps, streamId, items } = await setup();
    const before = await snapshot(deps);
    const result = await saveSetlist(deps, { streamId, items });

    assert.deepEqual(result, { streamId, count: 3, added: 0, removed: 0 });
    const after = await snapshot(deps);
    assert.deepEqual(after.songs, before.songs);
    assert.deepEqual(after.stats, before.stats);
    assert.deepEqual(after.rows.map((r) => r.song_id), before.rows.map((r) => r.song_id));
    assert.deepEqual(after.rows.map((r) => r.raw_text), LINES);
  });

  test('改名された曲は、古いコピーが残っていても同じ曲のままで新規登録されない', async () => {
    const { deps, streamId } = await setup();
    const songA = await songByTitle(deps, '曲A');
    await saveSongMetadata(deps, { songId: songA.id, title: '曲A改', artist: '歌手A改' });

    const items = await load(deps, streamId);
    await saveSetlist(deps, { streamId, items });

    assert.equal((await deps.songs.findAll()).length, 3);
    const { songs } = await getSetlist(deps, { streamId });
    assert.equal(songs[0].songId, songA.id);
    assert.equal(songs[0].title, '曲A改');
    assert.equal((await singCounts(deps))['曲A改'], 1);
  });

  test('統合された曲は、統合元が復活しない', async () => {
    const { deps, streamId } = await setup(['曲A / 歌手A', '曲A(誤) / 歌手A']);
    const target = await songByTitle(deps, '曲A');
    const source = await songByTitle(deps, '曲A(誤)');
    await mergeSong(deps, { fromId: source.id, toId: target.id });

    await saveSetlist(deps, { streamId, items: await load(deps, streamId) });

    assert.equal((await deps.songs.findAll()).length, 1);
    const { songs } = await getSetlist(deps, { streamId });
    assert.deepEqual(songs.map((s) => s.songId), [target.id, target.id]);
    assert.deepEqual(await singCounts(deps), { '曲A': 2 });
  });
});

describe('saveSetlist: 並び替え・挿入・削除', () => {
  test('並び替えると順番だけが変わる', async () => {
    const { deps, streamId, items } = await setup();
    const statsBefore = await deps.stats.findAll();
    const result = await saveSetlist(deps, { streamId, items: [items[2], items[0], items[1]] });

    assert.deepEqual(await titles(deps, streamId), ['曲C', '曲A', '曲B']);
    assert.deepEqual((await deps.streamSongs.findByStreamId(streamId)).map((r) => r.position), [1, 2, 3]);
    assert.deepEqual(await deps.stats.findAll(), statsBefore);
    assert.equal(result.added, 0);
    assert.equal(result.removed, 0);
  });

  test('途中に曲を挿入できる', async () => {
    const { deps, streamId, items } = await setup();
    items.splice(1, 0, { title: '曲D', artist: '歌手D' });
    const result = await saveSetlist(deps, { streamId, items });

    assert.deepEqual(result, { streamId, count: 4, added: 1, removed: 0 });
    assert.deepEqual(await titles(deps, streamId), ['曲A', '曲D', '曲B', '曲C']);
    assert.deepEqual(await singCounts(deps), { '曲A': 1, '曲B': 1, '曲C': 1, '曲D': 1 });
  });

  test('曲を削除すると歌唱回数だけ減り、曲自体は残る', async () => {
    const { deps, streamId, items } = await setup();
    const result = await saveSetlist(deps, { streamId, items: [items[0], items[2]] });

    assert.deepEqual(result, { streamId, count: 2, added: 0, removed: 1 });
    assert.deepEqual(await titles(deps, streamId), ['曲A', '曲C']);
    assert.deepEqual(await singCounts(deps), { '曲A': 1, '曲B': 0, '曲C': 1 });
    assert.ok(await songByTitle(deps, '曲B'));
  });
});

describe('saveSetlist: 曲名・歌手の編集', () => {
  test('既存の曲の表記にするとその曲に紐付き、歌唱回数が移る', async () => {
    const { deps, streamId, items } = await setup();
    await seedStream(deps, ['別の曲 / 別の歌手']);
    const other = await songByTitle(deps, '別の曲');
    items[1] = { ...items[1], title: '別の曲', artist: '別の歌手' };
    const result = await saveSetlist(deps, { streamId, items });

    assert.equal((await getSetlist(deps, { streamId })).songs[1].songId, other.id);
    assert.equal((await deps.songs.findAll()).length, 4);
    assert.deepEqual(await singCounts(deps), { '曲A': 1, '曲B': 0, '曲C': 1, '別の曲': 2 });
    assert.equal(result.added, 1);
    assert.equal(result.removed, 1);
  });

  test('未登録の表記にすると曲が作られ、変更していない曲の統計は触らない', async () => {
    const { deps, streamId, items } = await setup();
    const untouched = (await deps.stats.findAll()).filter((r) => r.song_id !== items[1].rowId);
    const songA = await songByTitle(deps, '曲A');
    deps.clock.advance(60_000);
    items[1] = { ...items[1], artist: '別の歌手' };
    await saveSetlist(deps, { streamId, items });

    assert.equal((await deps.songs.findAll()).length, 4);
    const { songs } = await getSetlist(deps, { streamId });
    assert.equal(songs[1].artist, '別の歌手');
    const stats = await deps.stats.findAll();
    assert.deepEqual(
      stats.find((r) => r.song_id === songA.id),
      untouched.find((r) => r.song_id === songA.id),
    );
    const row = (await deps.streamSongs.findByStreamId(streamId))[1];
    assert.equal(row.raw_text, '曲B / 別の歌手');
    assert.equal(row.song_key_snapshot, '曲b__別の歌手');
  });

  test('同じ曲を 1 枠で 2 回歌うと 2 回数える', async () => {
    const { deps, streamId, items } = await setup();
    items.push({ title: '曲A', artist: '歌手A' });
    await saveSetlist(deps, { streamId, items });
    assert.equal((await singCounts(deps))['曲A'], 2);
    assert.equal((await deps.songs.findAll()).length, 3);

    await saveSetlist(deps, { streamId, items: (await load(deps, streamId)).slice(1) });
    assert.equal((await singCounts(deps))['曲A'], 1);
  });

  test('キー・ジャンルを触らずに曲名を変えても、元の曲の値は新しい曲に写らない', async () => {
    const { deps, streamId } = await setup();
    const songB = await songByTitle(deps, '曲B');
    await saveSongMetadata(deps, { songId: songB.id, displayKey: '+2', genre: 'アニソン' });
    const items = await load(deps, streamId);
    items[1].title = '曲E';
    await saveSetlist(deps, { streamId, items });

    const created = await songByTitle(deps, '曲E');
    assert.equal(created.display_key, '');
    assert.equal(created.genre, '');
    const original = await songByTitle(deps, '曲B');
    assert.equal(original.display_key, '+2');
    assert.equal(original.genre, 'アニソン');
  });

  test('空欄のまま既存の曲に付け替えても、その曲のキー・ジャンルは消えない', async () => {
    const { deps, streamId, items } = await setup();
    await seedStream(deps, ['別の曲 / 別の歌手']);
    const other = await songByTitle(deps, '別の曲');
    await saveSongMetadata(deps, { songId: other.id, displayKey: '-1', genre: 'ボカロ' });
    items[0] = { ...items[0], title: '別の曲', artist: '別の歌手' };
    await saveSetlist(deps, { streamId, items });

    const after = await songByTitle(deps, '別の曲');
    assert.equal(after.display_key, '-1');
    assert.equal(after.genre, 'ボカロ');
  });
});

describe('saveSetlist: キー・ジャンルの編集', () => {
  test('変更のない曲のキー・ジャンルを更新でき、空欄にすると消える', async () => {
    const { deps, streamId, items } = await setup();
    Object.assign(items[0], { displayKey: '原キー,+2', genre: 'J-POP' });
    await saveSetlist(deps, { streamId, items });
    let song = await songByTitle(deps, '曲A');
    assert.equal(song.display_key, '原キー,+2');
    assert.equal(song.genre, 'J-POP');

    const reloaded = await load(deps, streamId);
    Object.assign(reloaded[0], { displayKey: '', genre: '' });
    await saveSetlist(deps, { streamId, items: reloaded });
    song = await songByTitle(deps, '曲A');
    assert.equal(song.display_key, '');
    assert.equal(song.genre, '');
    assert.equal((await deps.songs.findAll()).length, 3);
  });

  test('片方だけ編集しても、もう片方は残る', async () => {
    const { deps, streamId } = await setup();
    const songA = await songByTitle(deps, '曲A');
    await saveSongMetadata(deps, { songId: songA.id, displayKey: '+2', genre: 'アニソン' });
    const items = await load(deps, streamId);
    items[0].displayKey = '-3';
    await saveSetlist(deps, { streamId, items });

    const after = await songByTitle(deps, '曲A');
    assert.equal(after.display_key, '-3');
    assert.equal(after.genre, 'アニソン');
  });

  test('新しい行のキー・ジャンルは作られる曲に入る', async () => {
    const { deps, streamId, items } = await setup();
    items.push({ title: '曲D', artist: '歌手D', displayKey: '+1', genre: 'アイドル' });
    await saveSetlist(deps, { streamId, items });

    const song = await songByTitle(deps, '曲D');
    assert.equal(song.display_key, '+1');
    assert.equal(song.genre, 'アイドル');
  });

  for (const [name, patch] of [
    ['使えないキー', { displayKey: 'F#' }],
    ['一覧にないジャンル', { genre: '演歌' }],
  ]) {
    test(`${name}は ValidationError`, async () => {
      const { deps, streamId, items } = await setup();
      Object.assign(items[0], patch);
      await assert.rejects(() => saveSetlist(deps, { streamId, items }), ValidationError);
    });
  }
});

describe('saveSetlist: 入力エラー', () => {
  test('後ろの行が不正なら、曲・統計・セトリ・打刻のどれも変わらない', async () => {
    const { deps, streamId, items } = await setup();
    deps.timestamps.seed({ streamIndex: 10, songIndex: 0, timeSeconds: 100 });
    const before = await snapshot(deps);
    const bad = [
      { title: '新曲', artist: '新しい歌手', genre: 'J-POP' },
      { ...items[0], displayKey: '+2' },
      { ...items[1], genre: '演歌' },
    ];
    await assert.rejects(() => saveSetlist(deps, { streamId, items: bad }), ValidationError);
    assert.deepEqual(await snapshot(deps), before);
  });

  const cases = [
    ['存在しない rowId', (items) => [{ ...items[0], rowId: 9999 }]],
    ['rowId の重複', (items) => [items[0], { ...items[0] }]],
    ['空の配列', () => []],
    ['配列でない items', () => ({ title: '曲A' })],
    ['items 省略', () => undefined],
    ['空白だけの曲名', (items) => [{ ...items[0], title: '  　 ' }]],
    ['null の行', () => [null]],
    ['300 曲超', () => Array.from({ length: 301 }, (_, i) => ({ title: `曲${i}` }))],
  ];
  for (const [name, build] of cases) {
    test(`${name}は ValidationError で何も書き換えない`, async () => {
      const { deps, streamId, items } = await setup();
      const before = await snapshot(deps);
      await assert.rejects(() => saveSetlist(deps, { streamId, items: build(items) }), ValidationError);
      assert.deepEqual(await snapshot(deps), before);
    });
  }

  test('他の歌枠の rowId は使えない', async () => {
    const { deps, streamId } = await setup();
    const otherId = await seedStream(deps, ['別の曲 / 別の歌手']);
    const foreign = await load(deps, otherId);
    await assert.rejects(() => saveSetlist(deps, { streamId, items: foreign }), ValidationError);
  });

  test('存在しない歌枠は NotFoundError', async () => {
    const { deps, items } = await setup();
    await assert.rejects(() => saveSetlist(deps, { streamId: 9999, items }), NotFoundError);
  });
});

describe('saveSetlist: タイムスタンプ', () => {
  async function setupWithTimes() {
    const ctx = await setup();
    [100, 200, 300].forEach((timeSeconds, songIndex) => {
      ctx.deps.timestamps.seed({ streamIndex: 10, songIndex, timeSeconds });
    });
    ctx.deps.timestamps.seed({ streamIndex: 11, songIndex: 0, timeSeconds: 999 });
    ctx.deps.timestamps.seed({ channelCode: 'old', streamIndex: 10, songIndex: 0, timeSeconds: 888 });
    return ctx;
  }

  test('並び替えに追従し、他の歌枠の分は変わらない', async () => {
    const { deps, streamId, items } = await setupWithTimes();
    await saveSetlist(deps, { streamId, items: [items[2], items[0], items[1]] });

    assert.deepEqual(deps.timestamps.pairs(10), [[0, 300], [1, 100], [2, 200]]);
    assert.deepEqual(deps.timestamps.pairs(11), [[0, 999]]);
    assert.deepEqual(deps.timestamps.pairs(10, 'old'), [[0, 888]]);
  });

  test('2 曲の入れ替えで時刻が入れ替わる', async () => {
    const { deps, streamId, items } = await setupWithTimes();
    await saveSetlist(deps, { streamId, items: [items[1], items[0], items[2]] });
    assert.deepEqual(deps.timestamps.pairs(10), [[0, 200], [1, 100], [2, 300]]);
  });

  test('削除した曲の時刻は消え、後ろの曲は詰まる', async () => {
    const { deps, streamId, items } = await setupWithTimes();
    await saveSetlist(deps, { streamId, items: [items[0], items[2]] });
    assert.deepEqual(deps.timestamps.pairs(10), [[0, 100], [1, 300]]);
  });

  test('挿入した曲には時刻が付かず、後ろがずれる', async () => {
    const { deps, streamId, items } = await setupWithTimes();
    items.splice(1, 0, { title: '曲D' });
    await saveSetlist(deps, { streamId, items });
    assert.deepEqual(deps.timestamps.pairs(10), [[0, 100], [2, 200], [3, 300]]);
  });

  test('曲名を編集した行の時刻はそのまま残る', async () => {
    const { deps, streamId, items } = await setupWithTimes();
    items[1].title = '曲E';
    await saveSetlist(deps, { streamId, items });
    assert.deepEqual(deps.timestamps.pairs(10), [[0, 100], [1, 200], [2, 300]]);
  });
});

describe('saveSetlist: 同じ曲・同じ枠番号が重なる場合', () => {
  test('同じ曲の2行でキーとジャンルを別々に編集しても、両方反映される', async () => {
    const { deps, streamId, items } = await setup(['曲A / 歌手A', '曲A / 歌手A']);
    items[0].displayKey = '-1';
    items[1].genre = 'J-POP';
    await saveSetlist(deps, { streamId, items });
    const song = await songByTitle(deps, '曲A');
    assert.equal(song.display_key, '-1');
    assert.equal(song.genre, 'J-POP');
  });

  test('キー・ジャンルを省略した行では設定が変わらない', async () => {
    const { deps, streamId, items } = await setup();
    items[0].displayKey = '+2';
    items[0].genre = 'アニソン';
    await saveSetlist(deps, { streamId, items });
    const rows = (await load(deps, streamId)).map(({ rowId, title, artist }) => ({ rowId, title, artist }));
    await saveSetlist(deps, { streamId, items: rows });
    const song = await songByTitle(deps, '曲A');
    assert.equal(song.display_key, '+2');
    assert.equal(song.genre, 'アニソン');
  });

  test('一部だけ不正なキーも黙って捨てずにエラーにする', async () => {
    const { deps, streamId, items } = await setup();
    items[0].displayKey = 'F#,-1';
    await assert.rejects(() => saveSetlist(deps, { streamId, items }), ValidationError);
  });

  test('同じ枠番号の歌枠がほかにあるとき、タイムスタンプには触れない', async () => {
    const { deps, streamId, items } = await setup();
    await seedStream(deps, ['曲X / 歌手X'], { sourceIndex: 10 });
    const stamps = [{ songIndex: 0, timeSeconds: 100 }, { songIndex: 1, timeSeconds: 200 }];
    await deps.timestamps.replaceApproved('new', 10, stamps, '2026-01-01T00:00:00.000Z');
    const before = deps.timestamps.all();
    await saveSetlist(deps, { streamId, items: items.slice(1) });
    assert.deepEqual(deps.timestamps.all(), before);
  });
});
