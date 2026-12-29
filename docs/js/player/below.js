/**
 * @module player/below
 * @description プレイヤー下の操作バー・前後ナビ・関連配信（MV は関連歌枠とほかの動画）。
 */

import { state } from '../store.js';
import { $, escapeHtml, fmtDate, streamKey, youtubeVideoId, youtubeThumb } from '../utils.js';
import { icon } from '../icons.js';
import { loadMusicVideos, videoTypeLabel } from '../shared/music-library.js';
import { sv, actions } from './state.js';
import { youtubeThumbTiny, togglePlayback, updatePlayToggle } from './yt.js';
import { normForMatch, mvSongTitleGuess } from './timestamps.js';
import {
  queueSectionHtml, handleQueueClick, queueAfterRender, listQueueOpen,
  playNextStream, playPrevStream, playNextMv, playPrevMv,
} from './queue.js';

function _getPlaylists() {
  try { return JSON.parse(localStorage.getItem('sh1an-playlists') || 'null') || []; }
  catch (_) { return []; }
}

function _svBookmarkSvg() {
  return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>';
}

function _svIsSavedInAnyPlaylist(skey) {
  return _getPlaylists().some(pl => (pl.streams || []).includes(skey));
}

function _svOpenPlaylistModal(skey, title, button) {
  import('../views/playlists.js').then(m => {
    m.showAddToPlaylistModal(skey, title, {
      onChange: (saved) => {
        button?.classList.toggle('is-saved', !!saved);
        button?.setAttribute('aria-pressed', String(!!saved));
        if (button) button.title = saved ? 'プレイリストに保存済み' : 'プレイリストに保存';
      },
    });
  }).catch(() => {});
}

function _svRelatedHtml(related) {
  if (!related.length) {
    return '<div class="sv-side-empty">同じ曲を歌った配信はまだありません</div>';
  }
  return related.map(r => {
    const rthumb = youtubeThumbTiny(r.stream.url) || youtubeThumb(r.stream.url);
    return `<button class="sv-side-rel-card" type="button" data-bp-action="open-stream" data-bp-channel="${escapeHtml(r.stream.channel)}" data-bp-index="${r.stream.index}">
      ${rthumb ? `<img class="sv-side-rel-thumb" src="${escapeHtml(rthumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="sv-side-rel-thumb sv-side-rel-thumb--empty"></span>'}
      <span class="sv-side-rel-body">
        <span class="sv-side-rel-title">${escapeHtml(r.stream.title || '配信')}</span>
        <span class="sv-side-rel-meta">${fmtDate(r.stream.date)} / ${r.overlap}曲一致</span>
        <span class="sv-side-rel-songs">${r.sharedSongs.map(t => escapeHtml(t)).join('、')}</span>
      </span>
    </button>`;
  }).join('');
}

function _svRenderSideRelated(related) {
  const el = $('#sv-side-related');
  if (!el) return;
  el.innerHTML = `
    <div class="sv-side-related-head">
      <span>関連配信</span>
      <span>${related.length ? `${related.length}件` : ''}</span>
    </div>
    <div class="sv-side-related-list">${_svRelatedHtml(related)}</div>
  `;
}

export function isVerticalStream(stream) {
  return /縦型|たて配信|タテ|#?shorts|ショート|vertical/i.test(stream?.title || '')
    || /\/shorts\//.test(stream?.url || '');
}

function _svNavCard(s, dir) {
  if (!s) {
    const label = dir === 'newer' ? '最新配信' : '最初の配信';
    return `<div class="sv-bp-nav-card sv-bp-nav-empty">${escapeHtml(label)}</div>`;
  }
  const thumb = youtubeThumb(s.url);
  const label = dir === 'newer' ? '新しい配信 →' : '← 古い配信';
  const layoutClass = isVerticalStream(s) ? 'sv-bp-nav-card--portrait' : 'sv-bp-nav-card--landscape';
  return `<button class="sv-bp-nav-card ${layoutClass}" type="button" data-bp-action="open-stream" data-bp-channel="${escapeHtml(s.channel)}" data-bp-index="${s.index}">
    <div class="sv-bp-nav-dir">${escapeHtml(label)}</div>
    ${thumb ? `<img class="sv-bp-nav-thumb" src="${escapeHtml(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="sv-bp-nav-thumb sv-bp-nav-thumb--empty"></div>'}
    <div class="sv-bp-nav-info">
      <div class="sv-bp-nav-title">${escapeHtml(s.title || '配信')}</div>
      <div class="sv-bp-nav-meta">${fmtDate(s.date)}　${s.songs.length}曲</div>
    </div>
  </button>`;
}

// ─── 操作バー（歌枠・MV 共通） ───────────────────────────────────────────────

function _switchHtml(id, checked, label) {
  return `<label class="sv-bp-ap-label" for="${id}">
            <span class="sv-bp-ap-switch${checked ? ' sv-bp-ap-switch--on' : ''}">
              <input type="checkbox" id="${id}" class="sv-bp-ap-check"${checked ? ' checked' : ''}>
              <span class="sv-bp-ap-knob"></span>
            </span>
            ${label}
          </label>`;
}

/**
 * 前へ / 再生停止 / 次へ / 連続再生 / リピート / 栞。
 * attr は操作ボタンの data 属性名、unit は前後ボタンの呼び名、extra は栞ボタンに足す属性。
 */
function _controlBarHtml({ attr, prevAction, nextAction, unit, canPrev, canNext, bookmarkAction, saved, extra = '' }) {
  const savedLabel = saved ? 'プレイリストに保存済み' : 'プレイリストに保存';
  return `<div class="sv-bp-control-bar">
          <button class="sv-bp-control-btn" type="button" ${attr}="${prevAction}"
            ${canPrev ? '' : 'disabled'} title="前の${unit}" aria-label="前の${unit}">${icon('previous')}</button>
          <button class="sv-bp-control-btn sv-bp-control-btn--play" type="button" ${attr}="toggle-play"
            title="再生 / 一時停止" aria-label="再生 / 一時停止">${icon('play')}</button>
          <button class="sv-bp-control-btn" type="button" ${attr}="${nextAction}"
            ${canNext ? '' : 'disabled'} title="次の${unit}" aria-label="次の${unit}">${icon('next')}</button>
          ${_switchHtml('sv-ap-check', sv.autoPlay, '連続再生')}
          ${_switchHtml('sv-repeat-check', sv.repeat, 'リピート')}
          <button class="sv-bp-control-btn sv-bp-bookmark-btn${saved ? ' is-saved' : ''}" type="button"
            ${attr}="${bookmarkAction}" ${extra} aria-pressed="${saved}"
            title="${savedLabel}" aria-label="${savedLabel}">${_svBookmarkSvg()}</button>
        </div>`;
}

/** 描画後の共通処理。el.onXxx で上書きして重複登録を防ぐ */
function _wireBelow(el, attr, datasetKey, onAction) {
  el.onchange = (e) => {
    const apCheck = e.target.closest('#sv-ap-check');
    const repeatCheck = e.target.closest('#sv-repeat-check');
    const check = apCheck || repeatCheck;
    if (!check) return;
    if (apCheck) sv.autoPlay = check.checked;
    else sv.repeat = check.checked;
    check.closest('.sv-bp-ap-switch')?.classList.toggle('sv-bp-ap-switch--on', check.checked);
  };

  el.onclick = (e) => {
    if (handleQueueClick(e)) return;
    const btn = e.target.closest(`[${attr}]`);
    if (!btn) return;
    const action = btn.dataset[datasetKey];
    if (action === 'toggle-play') togglePlayback();
    else onAction(action, btn);
  };

  queueAfterRender(el);
  try {
    const isPlaying = (sv.player || sv.miniPlayer)?.getPlayerState?.() === window.YT?.PlayerState?.PLAYING;
    updatePlayToggle(isPlaying);
  } catch (_) {}
}

/** data-*-channel / data-*-index から配信を開く */
function _openStreamBy(streams, channel, index) {
  const targetIdx = parseInt(index, 10);
  const target = (streams || []).find(s => s.channel === channel && s.index === targetIdx);
  if (target) actions.openStreamViewer(target);
}

/** 右カラムの関連配信カードのクリック */
export function openRelatedFromClick(e) {
  const btn = e.target.closest('[data-bp-action="open-stream"]');
  if (btn) _openStreamBy(state.data?.streams, btn.dataset.bpChannel, btn.dataset.bpIndex);
}

/**
 * プレイヤー下エリアを描画する。
 * 前後ナビ / 連続再生トグル / 配信統計 / 関連配信 / プレイリスト追加
 *
 * @param {object} stream
 */
export function renderBelowPlayer(stream) {
  const el = $('#sv-below-player');
  if (!el) return;

  const streams = state.data?.streams || [];
  const idx = streams.findIndex(s => s.channel === stream.channel && s.index === stream.index);

  // streams[0] = 最新, streams[n] = 最古
  // "古い" = idx+1, "新しい" = idx-1
  const olderStream = idx >= 0 && idx < streams.length - 1 ? streams[idx + 1] : null;
  const newerStream = idx > 0 ? streams[idx - 1] : null;

  // 関連配信: 曲かぶりが多い順
  const songTitles = new Set(stream.songs.map(s => s.title));
  const related = streams
    .filter((_, i) => i !== idx)
    .map(s => {
      const shared = s.songs.filter(sg => songTitles.has(sg.title));
      return { stream: s, overlap: shared.length, sharedSongs: shared.slice(0, 3).map(sg => sg.title) };
    })
    .filter(r => r.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 8);

  const skey = streamKey(stream);
  const saved = _svIsSavedInAnyPlaylist(skey);

  el.innerHTML = `
    <div class="sv-bp-wrap">
      ${queueSectionHtml()}

      <!-- 操作 + 前後ナビ -->
      <div class="sv-bp-section sv-bp-section--nav">
        ${_controlBarHtml({
          attr: 'data-bp-action', prevAction: 'prev-stream', nextAction: 'next-stream', unit: '配信',
          canPrev: !!newerStream, canNext: !!olderStream, bookmarkAction: 'bookmark-stream', saved,
        })}
        <div class="sv-bp-next-hint">
          ${olderStream
            ? `次：${escapeHtml(olderStream.title || '次の配信')}`
            : '最後の配信です'}
        </div>
        <div class="sv-bp-nav-cards">
          ${_svNavCard(newerStream, 'newer')}
          ${_svNavCard(olderStream, 'older')}
        </div>
        <div class="sv-bp-info-compact">
          <span>${fmtDate(stream.date)}</span>
          <span>第${stream.index}枠</span>
          <span>${stream.songs.length}曲</span>
        </div>
      </div>

    </div>
  `;
  _svRenderSideRelated(related);

  _wireBelow(el, 'data-bp-action', 'bpAction', (action, btn) => {
    if (action === 'open-stream') _openStreamBy(state.data?.streams, btn.dataset.bpChannel, btn.dataset.bpIndex);
    else if (action === 'prev-stream') playPrevStream();
    else if (action === 'next-stream') playNextStream();
    else if (action === 'bookmark-stream') _svOpenPlaylistModal(skey, stream.title || '配信', btn);
  });
}

// ─── MV モード: プレイヤー下コンテンツ ──────────────────────────────────────

/** MV モードのプレイヤー下: 関連歌枠 + ほかの動画 */
export async function renderBelowPlayerMv(stream) {
  const el = $('#sv-below-player');
  if (!el) return;

  try { await actions.ensureFullData(); } catch (_) {}
  const videos = await loadMusicVideos();
  // 描画前に別の動画へ切り替わっていたら何もしない
  if ($('#stream-viewer')?._currentStream !== stream) return;

  // ── 関連歌枠: タイトルから曲名を推定して歌枠を検索 ──
  const streams = state.channelData?.combined?.streams || state.data?.streams || [];
  const guess = normForMatch(mvSongTitleGuess(stream.title));
  const related = [];
  if (guess.length > 1) {
    for (const s of streams) {
      const hit = (s.songs || []).find(sg => {
        const n = normForMatch(sg.title);
        return n === guess || (n.length > 1 && (n.includes(guess) || guess.includes(n)));
      });
      if (hit) related.push({ stream: s, songTitle: hit.title });
    }
  }
  const relatedShown = related.slice(0, 8);

  // ── ほかの動画: 同タイプ優先で最大12件 ──
  // ── ほかの動画: 同タイプ優先で最大12件 ──
  const typeLabels = { original: 'オリジナル', office: 'Re:AcT', character: 'キャラソン', cover: 'カバー' };
  const cur = videos.find(v => v.url === stream.url);
  const others = videos
    .filter(v => v.url !== stream.url)
    .sort((a, b) => {
      const sameA = cur && a.type === cur.type ? 1 : 0;
      const sameB = cur && b.type === cur.type ? 1 : 0;
      if (sameA !== sameB) return sameB - sameA;
      return (b.publishedAt || '').localeCompare(a.publishedAt || '');
    })
    .slice(0, 12);
  const curIdx = videos.findIndex(v => youtubeVideoId(v.url) === youtubeVideoId(stream.url));
  const nextVideo = curIdx >= 0 && curIdx < videos.length - 1 ? videos[curIdx + 1] : null;
  const prevVideo = curIdx > 0 ? videos[curIdx - 1] : null;
  // 現在の動画のプレイリストキー（保存済み判定・栞用）
  const curVidObj = cur || videos.find(v => youtubeVideoId(v.url) === youtubeVideoId(stream.url));
  const mvKey = curVidObj ? 'mv:' + curVidObj.id : '';
  const mvSaved = mvKey ? _svIsSavedInAnyPlaylist(mvKey) : false;
  // キュー再生中はキューの前後を優先
  const q = sv.listQueue;
  const qActive = !!q?.items?.length;
  const canPrev = (qActive && q.idx > 0) || !!prevVideo;
  const canNext = (qActive && q.idx < q.items.length - 1) || !!nextVideo;

  el.innerHTML = `
    <div class="sv-bp-wrap">
      ${queueSectionHtml()}
      <!-- 操作（歌枠ビューワーと同じ）-->
      <div class="sv-bp-section sv-bp-section--nav">
        ${_controlBarHtml({
          attr: 'data-mv-action', prevAction: 'mv-prev', nextAction: 'mv-next', unit: '動画',
          canPrev, canNext, bookmarkAction: 'bookmark-mv', saved: mvSaved,
          extra: `data-mv-key="${escapeHtml(mvKey)}"`,
        })}
        <div class="sv-bp-next-hint">
          ${nextVideo
            ? `次：${escapeHtml(nextVideo.title || '次の動画')}`
            : `<span class="sv-bp-ap-hint--end">（最後の動画）</span>`}
        </div>
      </div>
      ${relatedShown.length ? `
      <div class="sv-bp-section">
        <div class="sv-bp-sh">${icon('mic')} この曲が歌われた歌枠 <span class="sv-bp-sh-sub">（全${related.length}回）</span></div>
        <div class="sv-bp-related-list">
          ${relatedShown.map(r => {
            const rthumb = youtubeThumb(r.stream.url);
            return `<button class="sv-bp-rel-card" type="button" data-mv-action="open-stream" data-mv-channel="${escapeHtml(r.stream.channel)}" data-mv-index="${r.stream.index}">
              ${rthumb ? `<img class="sv-bp-rel-thumb" src="${escapeHtml(rthumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="sv-bp-rel-thumb sv-bp-rel-thumb--empty"></div>'}
              <div class="sv-bp-rel-info">
                <div class="sv-bp-rel-title">${escapeHtml(r.stream.title || '配信')}</div>
                <div class="sv-bp-rel-meta">${fmtDate(r.stream.date)}　第${r.stream.index}枠</div>
                <div class="sv-bp-rel-songs">${icon('music')} ${escapeHtml(r.songTitle)}</div>
              </div>
            </button>`;
          }).join('')}
        </div>
      </div>
      ` : ''}

      ${others.length ? `
      <div class="sv-bp-section">
        <div class="sv-bp-sh">${icon('video')} ほかの動画 <button class="sv-mv-all-btn" type="button" data-mv-action="all-videos">すべて見る →</button></div>
        <div class="sv-mv-grid">
          ${others.map(v => {
            const thumb = youtubeThumb(v.url);
            return `<button class="sv-mv-card" type="button" data-mv-action="open-mv" data-mv-url="${escapeHtml(v.url)}" data-mv-title="${escapeHtml(v.title)}">
              ${thumb ? `<img class="sv-mv-card-thumb" src="${escapeHtml(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div class="sv-mv-card-thumb"></div>'}
              <div class="sv-mv-card-body">
                <div class="sv-mv-card-title">${escapeHtml(v.title)}</div>
                <div class="sv-mv-card-type">${escapeHtml(videoTypeLabel(v))}</div>
              </div>
            </button>`;
          }).join('')}
        </div>
      </div>
      ` : ''}
    </div>
  `;

  _wireBelow(el, 'data-mv-action', 'mvAction', (action, btn) => {
    if (action === 'open-stream') {
      const all = state.channelData?.combined?.streams || state.data?.streams || [];
      _openStreamBy(all, btn.dataset.mvChannel, btn.dataset.mvIndex);
    } else if (action === 'open-mv') {
      actions.openStreamViewer({ url: btn.dataset.mvUrl, title: btn.dataset.mvTitle, isMv: true });
    } else if (action === 'all-videos') {
      actions.activateTab('playlists');
    } else if (action === 'mv-prev') {
      if (qActive && q.idx > 0) listQueueOpen(q.idx - 1);
      else playPrevMv(stream);
    } else if (action === 'mv-next') {
      if (qActive && q.idx < q.items.length - 1) listQueueOpen(q.idx + 1);
      else playNextMv(stream);
    } else if (action === 'bookmark-mv') {
      _svOpenPlaylistModal(btn.dataset.mvKey, stream.title || '動画', btn);
    }
  });
}
