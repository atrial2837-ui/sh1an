/**
 * @module app/events
 * @description ヘッダー・タブ・本文のクリックと、検索パレットの結果を各操作につなぐ。
 */

import { state } from '../store.js';
import { $, $$, isLink, streamKey } from '../utils.js';
import { icon } from '../icons.js';
import { initSearchPalette } from '../views/search-palette.js';
import { openStreamViewer } from '../player/viewer.js';
import { openSongDetail } from '../modals/song.js';
import { activateTab, switchChannel, switchAudience, searchArtistName, init } from './router.js';

export function initEvents() {
  // Tab buttons（ビューワー表示中なら activateTab がミニプレイヤーへ引き継ぐ）
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  // Channel switch
  $$('.ch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!btn.dataset.channel) return;
      if (btn.disabled) return;
      switchChannel(btn.dataset.channel);
    });
  });

  // Audience switch
  $$('[data-audience]').forEach(btn => {
    btn.addEventListener('click', () => switchAudience(btn.dataset.audience));
  });

  // Global click → filter timeline by song
  document.body.addEventListener('click', (e) => {
    const timelineSong = e.target.closest('.timeline-setlist .setlist-title[data-songkey]');
    if (timelineSong) {
      e.preventDefault();
      e.stopPropagation();
      openSongDetail(timelineSong.dataset.songkey);
      return;
    }
    const artist = e.target.closest('[data-artist-search]');
    if (artist) {
      e.preventDefault();
      e.stopPropagation();
      searchArtistName(artist.dataset.artistSearch || artist.textContent || '');
      return;
    }
    // プレイリストに追加ボタン
    const plAddEl = e.target.closest('[data-playlist-add]');
    if (plAddEl) {
      e.preventDefault();
      e.stopPropagation();
      const skey = plAddEl.dataset.playlistAdd;
      const title = plAddEl.dataset.streamTitle || '';
      // 追加/削除の瞬間に呼び出し元ボタンの保存済み表示を切り替える
      const onChange = (saved) => {
        plAddEl.classList.toggle('is-saved', saved);
        if (plAddEl.classList.contains('timeline-save-btn')) plAddEl.innerHTML = icon('bookmark');
        plAddEl.title = saved ? 'プレイリストに保存済み' : 'プレイリストに保存';
      };
      import('../views/playlists.js').then(m => m.showAddToPlaylistModal(skey, title, { onChange }));
      return;
    }

    const streamPlayEl = e.target.closest('[data-stream-play]');
    if (streamPlayEl) {
      e.preventDefault();
      e.stopPropagation();
      const skey = streamPlayEl.dataset.streamPlay;
      const foundStream = (state.data?.streams || []).find(s => streamKey(s) === skey);
      if (foundStream?.url) {
        openStreamViewer(foundStream);
      }
      return;
    }
    if (isLink(e.target)) return;
    const target = e.target.closest('[data-songkey]');
    if (!target) return;
    openSongDetail(target.dataset.songkey);
  });

  $('#retry-btn').addEventListener('click', () => init());
  $('#reload-btn').addEventListener('click', () => init({ fresh: true }));

  // グローバル検索パレット初期化
  initSearchPalette((result) => {
    if (result.type === 'song') {
      openSongDetail(result.song.key);
    } else if (result.type === 'artist') {
      searchArtistName(result.artist);
    } else if (result.type === 'stream') {
      openStreamViewer(result.stream);
    } else if (result.type === 'music-video') {
      openStreamViewer({ ...result.video, isMv: true });
    }
  });
}
