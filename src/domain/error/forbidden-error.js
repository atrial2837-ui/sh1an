/**
 * @module domain/error/forbidden-error
 * @description 操作する権限がない場合を表すエラークラス。HTTP 403 相当。
 *
 * @副作用 なし
 */

/** @extends {Error} */
export class ForbiddenError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'ForbiddenError';
    /** @type {403} */
    this.status = 403;
  }
}
