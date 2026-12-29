/**
 * @module infra/crypto/web-crypto-owner-keys
 * @description 投稿者本人を確かめる「取り消しキー」の発行とハッシュ化。
 *
 * キーは投稿した人のブラウザだけが持ち、DB にはハッシュだけを保存する。
 */

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

export class WebCryptoOwnerKeys {
  /** @returns {string} 新しい取り消しキー（256bit の乱数） */
  issue() {
    return toHex(crypto.getRandomValues(new Uint8Array(32)));
  }

  /**
   * @param {string} key
   * @returns {Promise<string>} SHA-256
   */
  async hash(key) {
    return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))));
  }
}
