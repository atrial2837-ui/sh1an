/**
 * プレイリスト管理ビュー（入口）
 *
 * Sub-tabs:
 *   「歌枠一覧」  — 全配信枠をサムネグリッド表示        (playlists/streams.js)
 *   「歌みた・オリ曲」— music.json の動画ライブラリ     (playlists/videos.js)
 *   「マイリスト」 — localStorage 保存のプレイリスト    (playlists/my-lists.js)
 *   「リクエスト」 — 共有楽曲リクエスト                 (playlists/requests.js)
 */

import { state } from '../store.js';
import { $ } from '../utils.js';
import { getPlaylists } from './playlists/store.js';
import { requestVideos, retryVideos } from './playlists/video-data.js';
import { renderAllStreams, resetStreamPage, handleStreamsClick, handleStreamsChange } from './playlists/streams.js';
import {
  renderMusicLibrary, refreshMusicLibrary, setMusicQuery,
  handleMusicClick, handleMusicInput, handleMusicCompositionEnd,
} from './playlists/videos.js';
import { renderMyPlaylists, handleMyPlaylistsClick } from './playlists/my-lists.js';
import {
  renderSongRequests, refreshSongRequests, loadSongRequests,
  handleSongRequestsClick, getRequestCount,
} from './playlists/requests.js';
import { initDragSort } from './playlists/drag.js';

export { createPlaylist, addStreamToPlaylist, isStreamInAnyPlaylist } from './playlists/store.js';
export { showAddToPlaylistModal } from './playlists/add-modal.js';

let _activeSubTab = 'all-streams';
const _errorBoundPanels = new WeakSet();

/* ── メイン描画 ────────────────────────────────────────────────────────── */

export function renderPlaylists() {
  const panel = $('#panel-playlists');
  if (!panel) return;

  const allStreams = state.data?.streams || [];

  // リクエストのフォームを表示中は作り直さない（入力内容・フォーカス・IME 変換を保つ）
  if (_activeSubTab === 'requests' && panel.querySelector('#song-request-form')) {
    _updateSubtabCounts(panel);
    refreshSongRequests();
  } else {
    _renderPanel(panel, allStreams);
  }

  if (_activeSubTab === 'music') {
    requestVideos(_onVideosLoaded);
    refreshMusicLibrary();
  }
  // マイリストの mv: 項目が「動画データなし」にならないよう、ここでも取得する
  if (_activeSubTab === 'my-playlists') requestVideos(_onVideosLoaded);
  if (_activeSubTab === 'requests') loadSongRequests();

  _bindPanel(panel, allStreams);
}

function _onVideosLoaded() {
  if (_activeSubTab === 'music') refreshMusicLibrary();
  if (_activeSubTab === 'my-playlists') renderPlaylists();
}

function _renderPanel(panel, allStreams) {
  // データ更新などによる全再描画で検索欄のフォーカスが失われないよう退避
  const searchHadFocus = document.activeElement?.id === 'pl-music-search';
  let searchSel = null;
  if (searchHadFocus) {
    try { searchSel = document.activeElement.selectionStart; } catch (_) {}
    setMusicQuery(document.activeElement.value || '');
  }

  panel.innerHTML = `
    <div class="pl-wrap">
      <nav class="pl-subtabs" role="tablist" aria-label="プレイリストサブタブ">
        <button class="pl-subtab${_activeSubTab === 'all-streams'  ? ' active' : ''}"
          data-pl-subtab="all-streams"  role="tab"
          aria-selected="${_activeSubTab === 'all-streams'}">歌枠一覧</button>
        <button class="pl-subtab${_activeSubTab === 'music' ? ' active' : ''}"
          data-pl-subtab="music" role="tab"
          aria-selected="${_activeSubTab === 'music'}">歌みた・オリ曲</button>
        <button class="pl-subtab${_activeSubTab === 'my-playlists' ? ' active' : ''}"
          data-pl-subtab="my-playlists" role="tab"
          aria-selected="${_activeSubTab === 'my-playlists'}">
          マイリスト
          <span class="pl-subtab-count">${getPlaylists().length}</span>
        </button>
        <button class="pl-subtab${_activeSubTab === 'requests' ? ' active' : ''}"
          data-pl-subtab="requests" role="tab"
          aria-selected="${_activeSubTab === 'requests'}">
          リクエスト
          <span class="pl-subtab-count">${getRequestCount()}</span>
        </button>
      </nav>
      <div class="pl-subtab-body" id="pl-subtab-body">
        ${_renderSubtabBody(allStreams)}
      </div>
    </div>
  `;

  // 検索欄のフォーカス・カーソル位置を復元
  if (searchHadFocus) {
    const inp = $('#pl-music-search');
    if (inp) {
      inp.focus();
      if (searchSel !== null) { try { inp.setSelectionRange(searchSel, searchSel); } catch (_) {} }
    }
  }

  // マイリストのドラッグ並び替えを初期化
  if (_activeSubTab === 'my-playlists') initDragSort(panel, renderPlaylists);
}

function _renderSubtabBody(allStreams) {
  switch (_activeSubTab) {
    case 'all-streams':  return renderAllStreams(allStreams);
    case 'music':        return renderMusicLibrary();
    case 'my-playlists': return renderMyPlaylists(allStreams);
    default:             return renderSongRequests();
  }
}

function _updateSubtabCounts(panel) {
  const set = (tab, value) => {
    const el = panel.querySelector(`[data-pl-subtab="${tab}"] .pl-subtab-count`);
    if (el) el.textContent = value;
  };
  set('my-playlists', getPlaylists().length);
  set('requests', getRequestCount());
}

/* ── イベント ──────────────────────────────────────────────────────────── */

function _bindPanel(panel, allStreams) {
  // on* への代入なので、毎回上書きしてもリスナーは重複しない
  panel.onclick = (e) => {
    const subtabBtn = e.target.closest('[data-pl-subtab]');
    if (subtabBtn) {
      _activeSubTab = subtabBtn.dataset.plSubtab;
      if (_activeSubTab === 'all-streams') resetStreamPage();
      retryVideos(); // 前回の取得に失敗していれば取り直す
      renderPlaylists();
      return;
    }

    switch (_activeSubTab) {
      case 'all-streams':  handleStreamsClick(e, allStreams); break;
      case 'music':        handleMusicClick(e); break;
      case 'my-playlists': handleMyPlaylistsClick(e, allStreams, renderPlaylists); break;
      case 'requests':     handleSongRequestsClick(e); break;
    }
  };
  panel.oninput = handleMusicInput;
  panel.oncompositionend = handleMusicCompositionEnd;
  panel.onchange = (e) => handleStreamsChange(e, allStreams);

  // サムネ 404 フォールバック（error はバブルしないので capture。登録は1度だけ）
  if (!_errorBoundPanels.has(panel)) {
    _errorBoundPanels.add(panel);
    panel.addEventListener('error', (e) => {
      const img = e.target;
      if (!img.classList.contains('pl-sg-thumb')) return;
      const fb = img.dataset.fallback;
      if (fb && img.src !== fb) { img.src = fb; delete img.dataset.fallback; }
    }, true);
  }
}
