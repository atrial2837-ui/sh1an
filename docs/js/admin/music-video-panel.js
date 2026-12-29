/**
 * @module admin/music-video-panel
 * @description 管理画面の「歌みた・オリ曲 動画管理」パネル。
 *
 * サーバーAPIはなく、docs/data/music.json を読み込んで編集し、
 * 「music.json をダウンロード」で書き出す。リポジトリに上書きしてコミットして反映する。
 */

import { $, escapeHtml, showConfirm } from './ui.js';
import { youtubeVideoId } from '../utils.js';
import {
  defaultMusicVideoId,
  filterMusicVideos,
  nextAvailableId,
  validateMusicVideo,
} from './music-video-form.js';

const MV_TYPE_LABEL = { original: 'オリ曲', cover: 'カバー' };

/**
 * 読み込んだ music.json 全体。videos 以外のキー（sourcePlaylists など）も
 * 書き出すときに残すため、丸ごと持っておく。
 */
let _doc = null;
/** @type {object[]} */
let _videos = [];
/** 'loading' | 'ready' | 'error'。ready 以外では保存できないようにする */
let _loadState = 'loading';

function _typeLabel(type) {
  // 未知の種別は生の文字列をそのまま見せる（既存データを消さず、気づけるように）
  if (Object.prototype.hasOwnProperty.call(MV_TYPE_LABEL, type)) return MV_TYPE_LABEL[type];
  return type || '—';
}

function _thumbUrl(url) {
  const id = youtubeVideoId(url);
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : '';
}

function _setStatus(message) {
  const status = $('#mv-status');
  if (status) status.textContent = message;
}

/** 読み込めていないときに追加・書き出しをすると、空の一覧で既存データを上書きしてしまう */
function _setWriteEnabled(enabled) {
  for (const id of ['#mv-add-btn', '#mv-download-btn']) {
    const el = $(id);
    if (el) el.disabled = !enabled;
  }
}

/**
 * 一覧を1行ずつのコンパクトな表示にする。
 * 既定はサムネ無しで、高さが際限なく伸びないようにしている。
 */
function _renderMvList() {
  const wrap = $('#mv-list-wrap');
  const badge = $('#mv-count');
  if (!wrap) return;
  if (badge) badge.textContent = String(_videos.length);

  if (_loadState !== 'ready') {
    wrap.innerHTML = `<p class="admin-note">${_loadState === 'error' ? 'music.json を読み込めていないため一覧を表示できません' : '読み込み中'}</p>`;
    return;
  }

  if (!_videos.length) {
    wrap.innerHTML = '<p class="admin-note">動画が登録されていません</p>';
    return;
  }

  const showThumbs = !!$('#mv-show-thumbs')?.checked;
  const shown = filterMusicVideos(_videos, {
    query: $('#mv-search')?.value || '',
    type: $('#mv-filter-type')?.value || '',
  });

  if (!shown.length) {
    wrap.innerHTML = `<p class="admin-note">条件に合う動画がありません（全${_videos.length}件）。</p>`;
    return;
  }

  wrap.innerHTML = `
    <ul class="mv-list${showThumbs ? ' has-thumbs' : ''}">
      ${shown.map((v) => {
        const i = _videos.indexOf(v);
        const thumb = showThumbs ? _thumbUrl(v.url) : '';
        const extra = v.type === 'cover' ? v.originalArtist : '';
        return `
        <li class="mv-row">
          ${thumb ? `<img class="mv-thumb" src="${escapeHtml(thumb)}" width="64" height="36" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
          <span class="mv-type" data-mv-type="${escapeHtml(v.type || '')}">${escapeHtml(_typeLabel(v.type))}</span>
          <span class="mv-title" title="${escapeHtml(v.id || '')}">${escapeHtml(v.title || '—')}${extra ? ` <small>／ ${escapeHtml(extra)}</small>` : ''}</span>
          <span class="mv-date">${escapeHtml(v.publishedAt || '')}</span>
          <button class="btn ghost mv-del" data-mv-del="${i}" type="button">削除</button>
        </li>`;
      }).join('')}
    </ul>
    <p class="admin-note">${shown.length === _videos.length ? `${_videos.length}件` : `${shown.length} / ${_videos.length}件を表示中`}</p>`;

  wrap.querySelectorAll('[data-mv-del]').forEach((btn) => {
    btn.addEventListener('click', () => _deleteVideo(_videos[Number(btn.dataset.mvDel)]));
  });
}

async function _deleteVideo(video) {
  if (!video) return;
  const label = video.title || video.id || '';
  if (!(await showConfirm(`「${label}」を削除しますか？`))) return;
  // 確認中に一覧が変わっているかもしれないので、今の位置を探し直す
  const i = _videos.indexOf(video);
  if (i < 0) return;
  _videos.splice(i, 1);
  _setStatus(`「${label}」を一覧から外しました。準備ができたら「music.json をダウンロード」してください。`);
  _renderMvList();
}

function _downloadMusicJson() {
  if (_loadState !== 'ready') return;
  // 読み込んだ全体に videos を差し替えて書く。videos 以外のキーを落とさないため
  const json = JSON.stringify({ ..._doc, videos: _videos }, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'music.json';
  a.click();
  URL.revokeObjectURL(url);
  _setStatus('music.json をダウンロードしました。docs/data/ に上書きしてコミットしてください。');
}

async function _loadMusicJson() {
  _loadState = 'loading';
  _setWriteEnabled(false);
  _setStatus('music.json を読み込んでいます…');
  try {
    const res = await fetch('/data/music.json', { cache: 'no-store' }); // Service Worker の古い控えも避ける
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = await res.json();
    if (!doc || typeof doc !== 'object' || !Array.isArray(doc.videos)) {
      throw new Error('videos が配列ではありません');
    }
    _doc = doc;
    _videos = doc.videos;
    _loadState = 'ready';
    _setWriteEnabled(true);
    _setStatus('');
  } catch (error) {
    _doc = null;
    _videos = [];
    _loadState = 'error';
    _setWriteEnabled(false);
    _setStatus(`music.json を読み込めませんでした（${error?.message || error}）。このまま保存すると既存の動画がすべて消えるため、追加と書き出しを止めています。ページを再読み込みしてください。`);
  }
  _renderMvList();
}

/** 入力欄の現在値を1件ぶんの形にまとめる */
function _mvFormEntry() {
  return {
    url: $('#mv-url')?.value.trim() || '',
    title: $('#mv-title')?.value.trim() || '',
    type: $('#mv-type')?.value || 'original',
    originalArtist: $('#mv-artist')?.value.trim() || null,
    publishedAt: $('#mv-date')?.value || null,
    id: $('#mv-id')?.value.trim() || '',
  };
}

function _mvClearIssues() {
  const box = $('#mv-issues');
  if (!box) return;
  box.hidden = true;
  box.innerHTML = '';
}

/**
 * 検査結果を出す。errors は直さないと進めない。
 * warnings は中身を見せたうえで「このまま追加」で押し切れるようにする。
 */
function _mvShowIssues({ errors, warnings }, onForce) {
  const box = $('#mv-issues');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = `
    <div class="mv-issue-box${errors.length ? ' is-error' : ' is-warn'}">
      <ul>
        ${errors.map((m) => `<li class="is-error">${escapeHtml(m)}</li>`).join('')}
        ${warnings.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
      </ul>
      ${errors.length ? '' : '<div class="admin-actions"><button class="btn primary" id="mv-force-add" type="button">このまま追加する</button><button class="btn ghost" id="mv-cancel-add" type="button">やめる</button></div>'}
    </div>`;
  if (!errors.length) {
    $('#mv-force-add')?.addEventListener('click', () => { _mvClearIssues(); onForce(); });
    $('#mv-cancel-add')?.addEventListener('click', _mvClearIssues);
  }
}

function _mvAppend(entry) {
  const id = nextAvailableId(entry.id || defaultMusicVideoId(entry.url), _videos);
  _videos.push({
    id,
    title: entry.title,
    type: entry.type,
    ...(entry.type === 'cover' ? { originalArtist: entry.originalArtist } : {}),
    url: entry.url,
    publishedAt: entry.publishedAt,
  });

  ['mv-url', 'mv-title', 'mv-artist', 'mv-date', 'mv-id'].forEach((field) => {
    const el = $(`#${field}`);
    if (el) el.value = '';
  });

  _renderMvList();
  const renamed = entry.id && entry.id !== id ? `（IDは "${id}" に振り直しました）` : '';
  _setStatus(`「${entry.title}」を追加しました${renamed}。準備ができたら「music.json をダウンロード」してください。`);
}

/** 動画管理パネルを初期化する。music.json の読み込みもここで始める。 */
export function initMusicVideoPanel() {
  const addBtn = $('#mv-add-btn');
  if (!addBtn) return;

  _loadMusicJson();

  $('#mv-download-btn')?.addEventListener('click', _downloadMusicJson);

  $('#mv-search')?.addEventListener('input', _renderMvList);
  $('#mv-filter-type')?.addEventListener('change', _renderMvList);
  $('#mv-show-thumbs')?.addEventListener('change', _renderMvList);

  addBtn.addEventListener('click', () => {
    if (_loadState !== 'ready') return;
    _mvClearIssues();
    const entry = _mvFormEntry();
    const result = validateMusicVideo(entry, _videos);

    if (result.errors.length || result.warnings.length) {
      _setStatus('');
      _mvShowIssues(result, () => _mvAppend(entry));
      return;
    }
    _mvAppend(entry);
  });
}
