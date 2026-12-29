/**
 * @module domain/error/conflict-error
 * @description 対象の今の状態では操作できない場合を表すエラークラス。HTTP 409 相当。
 *
 * @副作用 なし
 */

/** @extends {Error} */
export class ConflictError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'ConflictError';
    /** @type {409} */
    this.status = 409;
  }
}
