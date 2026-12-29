/**
 * @module playlists/share
 * @description 共有リンク（?pl=）の符号化。復号は main.js 側。
 */

/** プレイリスト名と項目キーを URL-safe な Base64 にする */
export function encodeSharedPlaylist(pl) {
  const payload = JSON.stringify({ n: pl.name, s: pl.streams });
  return btoa(String.fromCharCode(...new TextEncoder().encode(payload)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
