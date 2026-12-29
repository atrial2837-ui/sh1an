import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';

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

/**
 * アセット内容のハッシュを index.html の ?v= に自動反映する。
 * sw.js が /dist/ /css/ を cache-first で配信するため、バージョン文字列を
 * 上げ忘れるとデプロイ後も全ユーザーに古い JS/CSS が配られ続ける。
 * 手動バンプは事故るので、ビルドのたびに内容ハッシュでスタンプする。
 */
function stampAssetVersions() {
  const hashed = [
    join(__dirname, 'docs', 'dist', 'main.js'),
    join(__dirname, 'docs', 'css', 'theme.css'),
    join(__dirname, 'docs', 'css', 'components.css'),
    join(__dirname, 'docs', 'css', 'views.css'),
    join(__dirname, 'docs', 'data', 'meta.json'),
    join(__dirname, 'docs', 'data', 'songs.json'),
    join(__dirname, 'docs', 'data', 'streams.json'),
    join(__dirname, 'docs', 'data', 'music.json'),
  ];
  const h = createHash('sha1');
  for (const f of hashed) {
    if (existsSync(f)) {
      // CRLF→LF 正規化してからハッシュ (Windows/CI 間でバイト差異が出ないよう)
      h.update(readFileSync(f).toString().replace(/\r\n/g, '\n'));
    }
  }
  stampPage('index.html', h);
}

/**
 * admin.html の版を付ける。公開ページと別のハッシュにして、
 * 管理画面だけの変更で公開側のキャッシュまで無効化しないようにする。
 */
function stampAdminVersions() {
  const h = createHash('sha1');
  for (const f of ['dist/admin.js', 'css/theme.css', 'css/components.css', 'css/views.css', 'css/admin.css']) {
    h.update(readFileSync(join(__dirname, 'docs', f), 'utf-8').replace(/\r\n/g, '\n'));
  }
  stampPage('admin.html', h);
}

/** ローカルアセットの ?v= だけを置換する（YouTube 等の ?v= は触らない） */
function stampPage(name, hash) {
  const ver = hash.digest('hex').slice(0, 10);
  const page = join(__dirname, 'docs', name);
  const src = readFileSync(page, 'utf-8');
  const out = src.replace(/(\.(?:css|js)\?v=)[A-Za-z0-9_-]+/g, `$1${ver}`);
  if (out !== src) {
    writeFileSync(page, out);
    console.log(`stamped ${name} assets ?v=${ver}`);
  }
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
  stampAssetVersions();
  stampAdminVersions();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
