import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stampAssets } from '../../scripts/stamp-assets.mjs';

const YOUTUBE = '<a href="https://www.youtube.com/watch?v=abc123">';

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'stamp-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const d of ['dist', 'css', 'data']) mkdirSync(join(dir, d));
  writeFileSync(join(dir, 'data', 'songs.json'), '{\n"a":1}');
  writeFileSync(join(dir, 'index.html'), `<link href="css/theme.css?v=old"><script src="dist/main.js?v=old"></script>${YOUTUBE}`);
  writeFileSync(join(dir, 'admin.html'), '<script src="dist/admin.js?v=old"></script>');
  const run = () => {
    stampAssets(dir);
    return { index: readFileSync(join(dir, 'index.html'), 'utf-8'), admin: readFileSync(join(dir, 'admin.html'), 'utf-8') };
  };
  return { dir, run };
}

test('データが変わると index.html の番号だけが変わる', (t) => {
  const { dir, run } = setup(t);
  const before = run();
  writeFileSync(join(dir, 'data', 'songs.json'), '{\n"a":2}');
  const after = run();
  assert.notEqual(after.index, before.index);
  assert.equal(after.admin, before.admin);
});

test('ページ内の番号は全部揃い、YouTube の ?v= は触らない', (t) => {
  const { index } = setup(t).run();
  const versions = [...index.matchAll(/\.(?:css|js)\?v=([0-9a-f]+)/g)].map((m) => m[1]);
  assert.equal(versions.length, 2);
  assert.equal(new Set(versions).size, 1);
  assert.ok(index.includes(YOUTUBE));
});

test('改行コードの違いでは番号が変わらない', (t) => {
  const { dir, run } = setup(t);
  const before = run();
  writeFileSync(join(dir, 'data', 'songs.json'), '{\r\n"a":1}');
  assert.deepEqual(run(), before);
});
