/**
 * @module player/share-url
 * @description 共有 URL の組み立てと、共有プレイリスト（?pl=）の復号。DOM に触れない。
 */

/** 動画の共有 URL。base は origin + pathname */
export function buildShareUrl({ base, id, channel, t = 0, includeTime = true }) {
  if (!id) return '';
  const params = new URLSearchParams();
  if (channel && channel !== 'new') params.set('ch', channel);
  params.set('v', id);
  if (includeTime && t > 5) params.set('t', String(Math.floor(t)));
  return `${base}?${params}`;
}

/** ?pl= の値（URL 安全な base64 の JSON）を { name, items } にする。壊れていれば null */
export function decodeSharedPlaylist(param) {
  let payload = null;
  try {
    const b64 = String(param || '').replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch (_) { return null; }
  if (!payload || typeof payload.n !== 'string' || !Array.isArray(payload.s)) return null;
  const name = payload.n.slice(0, 60) || '共有プレイリスト';
  const items = payload.s.filter(k => typeof k === 'string' && k.length < 100).slice(0, 300);
  return items.length ? { name, items } : null;
}
