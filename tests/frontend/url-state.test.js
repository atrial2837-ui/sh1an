// URL と画面の状態の読み書き。window は最小限の代役を置く。
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { readUrlState, writeUrlState } from '../../docs/js/url-state.js';

let history;

function setUrl(url) {
  const u = new URL(url, 'https://example.test');
  globalThis.window.location = { pathname: u.pathname, search: u.search };
}

beforeEach(() => {
  history = [];
  const record = (method) => (_state, _title, url) => { history.push([method, url]); setUrl(url); };
  globalThis.window = { history: { pushState: record('push'), replaceState: record('replace') } };
  setUrl('/');
});

describe('readUrlState', () => {
  it('不正な値は既定値にする', () => {
    setUrl('/?tab=player&ch=x&v=short&t=-5');
    assert.deepEqual(readUrlState(), { tab: 'dashboard', channel: 'new', q: '', v: '', t: 0 });
  });

  it('指定された値を読む', () => {
    setUrl('/?tab=songs&ch=old&q=abc&v=abcdefghijk&t=30');
    assert.deepEqual(readUrlState(), { tab: 'songs', channel: 'old', q: 'abc', v: 'abcdefghijk', t: 30 });
  });
});

describe('writeUrlState', () => {
  it('タブ切替は新しい URL を1回積む', () => {
    writeUrlState({ tab: 'ranking' });
    assert.deepEqual(history, [['push', '/?tab=ranking']]);
  });

  it('同じ URL は積まない', () => {
    setUrl('/?tab=ranking');
    writeUrlState({ tab: 'ranking' });
    assert.deepEqual(history, []);
  });

  it('既定値は URL に残さない', () => {
    setUrl('/?tab=songs&ch=old&v=abcdefghijk&t=30');
    writeUrlState({ tab: 'dashboard', channel: 'new', v: '' }, { replace: true });
    assert.deepEqual(history, [['replace', '/']]);
  });
});
