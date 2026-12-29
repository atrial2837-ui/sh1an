/**
 * @file tests/helpers/fake-timestamps.js
 * @description D1TimestampRepository のうち、ユースケースが使うメソッドだけのインメモリ版。
 * SQL と同じ条件 (status を絞る / 絞らない、削除の順序) で動く。
 */

export class FakeTimestamps {
  constructor() {
    this._rows = [];
    this._nextId = 1;
  }

  /** テストの前提データを 1 行足す。 */
  seed({ channelCode = 'new', streamIndex, songIndex, timeSeconds, status = 'approved' }) {
    this._rows.push({
      id: this._nextId++, channelCode, streamIndex, songIndex, timeSeconds, status,
      reviewedAt: null, reviewerNote: null,
    });
  }

  /** 検証用: 1枠ぶんの全行 (審査状態を問わない) を [songIndex, timeSeconds] で返す。 */
  pairs(streamIndex, channelCode = 'new') {
    return this._rows
      .filter(this._of(channelCode, streamIndex))
      .map((r) => [r.songIndex, r.timeSeconds])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  /** 検証用: 全行のコピー。 */
  all() {
    return this._rows.map((r) => ({ ...r }));
  }

  _of(channelCode, streamIndex) {
    return (r) => r.channelCode === channelCode && r.streamIndex === streamIndex;
  }

  async getApproved(channelCode, streamIndex) {
    return this.all()
      .filter(this._of(channelCode, streamIndex))
      .filter((r) => r.status === 'approved')
      .sort((a, b) => a.songIndex - b.songIndex || a.timeSeconds - b.timeSeconds);
  }

  async countApprovedByChannel(channelCode) {
    const counts = new Map();
    for (const r of this._rows) {
      if (r.channelCode !== channelCode || r.status !== 'approved') continue;
      counts.set(r.streamIndex, (counts.get(r.streamIndex) ?? 0) + 1);
    }
    return [...counts].map(([streamIndex, count]) => ({ streamIndex, count }));
  }

  async replaceApproved(channelCode, streamIndex, items, reviewedAt, reviewerNote = null) {
    const match = this._of(channelCode, streamIndex);
    this._rows = this._rows.filter((r) => !(match(r) && r.status === 'approved'));
    for (const { songIndex, timeSeconds } of items) {
      this._rows.push({
        id: this._nextId++, channelCode, streamIndex, songIndex, timeSeconds,
        status: 'approved', reviewedAt, reviewerNote,
      });
    }
    return items.length;
  }

  async remapSongIndexes(channelCode, streamIndex, moves) {
    // 先に対象行を確定してから更新する (入れ替えで二重に動かないように)
    for (const row of this._rows.filter(this._of(channelCode, streamIndex))) {
      const next = moves.get(row.songIndex);
      if (next === undefined || next === row.songIndex) continue;
      if (next === null) this._rows = this._rows.filter((r) => r.id !== row.id);
      else row.songIndex = next;
    }
  }

  async moveStream(channelCode, fromIndex, toIndex) {
    await this.deleteByStream(channelCode, toIndex);
    for (const row of this._rows.filter(this._of(channelCode, fromIndex))) row.streamIndex = toIndex;
  }

  async deleteByStream(channelCode, streamIndex) {
    const match = this._of(channelCode, streamIndex);
    this._rows = this._rows.filter((r) => !match(r));
  }
}
