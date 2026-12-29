/**
 * index.html / admin.html の ?v= に、アセット内容のハッシュを反映する。
 *
 * ビルド (build.mjs) と静的データの自動生成 (.github/workflows/update-static-data.yml)
 * の両方から使う。後者は npm ci をしないので、外部パッケージに依存させないこと。
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DOCS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');

/**
 * sw.js が /dist/ /css/ を cache-first で配信するため、バージョン文字列を
 * 上げ忘れるとデプロイ後も全ユーザーに古い JS/CSS が配られ続ける。
 * 手動バンプは事故るので、内容ハッシュでスタンプする。
 */
const INDEX_ASSETS = [
  'dist/main.js',
  'css/theme.css', 'css/components.css', 'css/views.css',
  'data/meta.json', 'data/songs.json', 'data/streams.json', 'data/music.json',
];

/** 公開ページと別のハッシュにして、管理画面だけの変更で公開側のキャッシュまで無効化しない。 */
const ADMIN_ASSETS = [
  'dist/admin.js',
  'css/theme.css', 'css/components.css', 'css/views.css', 'css/admin.css',
];

export function stampAssets(docsDir = DOCS_DIR) {
  stampPage(docsDir, 'index.html', INDEX_ASSETS);
  stampPage(docsDir, 'admin.html', ADMIN_ASSETS);
}

/** ローカルアセットの ?v= だけを置換する（YouTube 等の ?v= は触らない） */
function stampPage(docsDir, name, assets) {
  const hash = createHash('sha1');
  for (const asset of assets) {
    const file = join(docsDir, asset);
    // CRLF→LF 正規化してからハッシュ (Windows/CI 間でバイト差異が出ないよう)
    if (existsSync(file)) hash.update(readFileSync(file, 'utf-8').replace(/\r\n/g, '\n'));
  }
  const ver = hash.digest('hex').slice(0, 10);
  const page = join(docsDir, name);
  const src = readFileSync(page, 'utf-8');
  const out = src.replace(/(\.(?:css|js)\?v=)[A-Za-z0-9_-]+/g, `$1${ver}`);
  if (out !== src) {
    writeFileSync(page, out);
    console.log(`stamped ${name} assets ?v=${ver}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) stampAssets();
