import * as esbuild from 'esbuild';
import { readFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { stampAssets } from './scripts/stamp-assets.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, 'docs', 'dist');

if (!existsSync(OUT_DIR)) {
  mkdirSync(OUT_DIR, { recursive: true });
}

const common = {
  bundle: true,
  platform: 'browser',
  format: 'esm',
  target: ['es2020'],
  minify: true,
  sourcemap: false,
  treeShaking: true,
  external: ['chart.js'],
};

async function buildMain() {
  await esbuild.build({
    ...common,
    entryPoints: [{ in: join(__dirname, 'docs', 'js', 'main.js'), out: 'main' }],
    outdir: OUT_DIR,
    splitting: true,          // 動的importをチャンクに分離してunused JSを削減
    chunkNames: 'chunk-[hash]',
    metafile: true,
  });
  console.log('built docs/dist/main.js');
}

async function buildAdmin() {
  await esbuild.build({
    ...common,
    entryPoints: [join(__dirname, 'docs', 'js', 'admin.js')],
    outfile: join(OUT_DIR, 'admin.js'),
    metafile: true,
  });
  console.log('built docs/dist/admin.js');
}

/**
 * main.js / admin.js から（推移的に）参照されていない古いチャンクを削除する。
 * チャンク名は内容ハッシュ付きなので、ビルドのたびに旧世代が溜まり続けるのを防ぐ。
 */
function cleanStaleChunks() {
  const keep = new Set();
  const queue = [join(OUT_DIR, 'main.js'), join(OUT_DIR, 'admin.js')];
  while (queue.length) {
    const file = queue.pop();
    if (!existsSync(file)) continue;
    const src = readFileSync(file, 'utf-8');
    for (const m of src.matchAll(/chunk-[A-Z0-9]+\.js/g)) {
      const p = join(OUT_DIR, m[0]);
      if (!keep.has(p)) { keep.add(p); queue.push(p); }
    }
  }
  let removed = 0;
  for (const name of readdirSync(OUT_DIR)) {
    if (!/^chunk-[A-Z0-9]+\.js$/.test(name)) continue;
    const p = join(OUT_DIR, name);
    if (!keep.has(p)) { unlinkSync(p); removed++; }
  }
  if (removed) console.log(`cleaned ${removed} stale chunk(s)`);
}

async function main() {
  const mode = process.argv[2];
  if (mode === 'admin') {
    await buildAdmin();
  } else if (mode === 'main') {
    await buildMain();
  } else {
    await Promise.all([buildMain(), buildAdmin()]);
  }
  cleanStaleChunks();
  stampAssets();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
