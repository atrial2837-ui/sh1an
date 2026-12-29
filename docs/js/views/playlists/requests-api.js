/**
 * @module playlists/requests-api
 * @description 共有楽曲リクエスト API の呼び出し。
 */

/** サーバーに届いたうえで断られた（4xx）。通信できない場合と区別する */
export class RequestRejected extends Error {}

/** 成功した応答を返す。4xx は応答の理由を持つ RequestRejected、
 *  通信失敗と 5xx はそれ以外の例外になる。 */
export async function requestApi(url, options) {
  const res = await fetch(url, options);
  if (res.ok) return res;
  if (res.status >= 400 && res.status < 500) {
    const json = await res.json().catch(() => null);
    throw new RequestRejected(json?.error || `HTTP ${res.status}`);
  }
  throw new Error(`${url} ${res.status}`);
}
