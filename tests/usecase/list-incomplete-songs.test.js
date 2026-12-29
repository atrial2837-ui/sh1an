/**
 * @file tests/usecase/list-incomplete-songs.test.js
 * @description listIncompleteSongs UseCase のテスト。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { listIncompleteSongs } from '../../src/usecase/list-incomplete-songs.js';
import { ValidationError } from '../../src/domain/error/validation-error.js';
import { createDeps } from '../helpers/admin-fixture.js';

async function setup(extra = 0) {
  const { songs } = createDeps();
  const add = (title, displayKey, genre) => songs.insert({
    title, normalizedTitle: title, artistId: null, songKey: `${title}__`,
    displayKey, genre, createdAt: 'x',
  });
  await add('e 完全', '原キー', 'J-POP');
  await add('d キーなし', '', 'J-POP');
  await add('c ジャンルなし', '-1', '');
  await add('b 未分類', '+2', '未分類');
  await add('a 両方なし', '', '');
  for (let i = 0; i < extra; i++) await add(`z${String(i).padStart(4, '0')}`, '', '');
  return { songs };
}

const titles = async (deps, input) => (await listIncompleteSongs(deps, input)).songs.map((s) => s.title);

describe('listIncompleteSongs', () => {
  test('missing 省略と all はキーかジャンルが未設定の曲をタイトル順で返す', async () => {
    const deps = await setup();
    const expected = ['a 両方なし', 'b 未分類', 'c ジャンルなし', 'd キーなし'];
    assert.deepEqual(await titles(deps), expected);
    assert.deepEqual(await titles(deps, { missing: 'all' }), expected);
  });

  test("missing=genre は空と '未分類' を返す", async () => {
    assert.deepEqual(await titles(await setup(), { missing: 'genre' }), ['a 両方なし', 'b 未分類', 'c ジャンルなし']);
  });

  test('missing=key はキー未設定を返す', async () => {
    assert.deepEqual(await titles(await setup(), { missing: 'key' }), ['a 両方なし', 'd キーなし']);
  });

  test('不正な missing は ValidationError', async () => {
    const deps = await setup();
    await assert.rejects(() => listIncompleteSongs(deps, { missing: 'xxx' }), ValidationError);
  });

  test('limit は既定 200、上限 500、0 以下や数値でない値は既定になる', async () => {
    const deps = await setup(600);
    const count = async (limit) => (await titles(deps, { limit })).length;
    assert.equal(await count(2), 2);
    assert.equal(await count(undefined), 200);
    assert.equal(await count(0), 200);
    assert.equal(await count(-5), 200);
    assert.equal(await count('abc'), 200);
    assert.equal(await count(10_000), 500);
  });
});
