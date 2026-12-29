// 全曲リストの 1 行分の HTML
import { state, isFavorite } from '../../store.js';
import { escapeHtml, fmtDate, daysClass, highlightText } from '../../utils.js';
import { matchReasons } from '../../search.js';
import { genreLabel } from '../../domain-compat.js';
import { icon } from '../../icons.js';

export function rowHtml(song, tokens) {
  const lastHtml = song.lastSung
    ? `<span class="last-date">${fmtDate(song.lastSung)}</span><span class="badge ${daysClass(song.daysSinceLast)}">${song.daysSinceLast}日前</span><span class="song-count-inline">${song.count}回</span>`
    : `<span class="last-date">履歴未確認</span><span class="badge never">要確認</span><span class="song-count-inline">${song.count}回</span>`;
  const titleHtml = highlightText(song.title, tokens);
  const artistHtml = highlightText(song.artist, tokens);
  const reasons = matchReasons(song, state.songsQuery);
  const favActive = isFavorite(song.key);
  const tagsHtml = `
    <span class="genre-badge">${escapeHtml(genreLabel(song))}</span>
    ${tagBadges(song)}
    ${reasons.map(reason => `<span class="match-badge">${escapeHtml(reason)}一致</span>`).join('')}
  `;
  return `
    <div class="song-row" data-songkey="${escapeHtml(song.key)}" data-songtitle="${escapeHtml(song.title)}" data-songartist="${escapeHtml(song.artist)}" title="クリックで曲詳細を表示">
      <div class="info song-details-cell">
        <div class="title song-title-line"><span class="song-title-text">${titleHtml}</span><button class="fav-btn ${favActive ? 'is-active' : ''}" type="button" data-fav-toggle="${escapeHtml(song.key)}" aria-label="お気に入り" aria-pressed="${favActive ? 'true' : 'false'}" title="お気に入り">${icon('heart')}</button></div>
      </div>
      <div class="song-artist-cell">
        <button class="artist artist-search-btn" type="button" data-artist-search="${escapeHtml(song.artist)}">${artistHtml}</button>
      </div>
      <div class="song-history-cell">${lastHtml}</div>
      <div class="song-tags-cell">${tagsHtml}</div>
      ${keyHtml(song)}
    </div>
  `;
}

function tagBadges(song) {
  const tags = [
    ...(song.seasonTags || []).map(tag => ({ tag, type: 'season' })),
    ...(song.moodTags || []).map(tag => ({ tag, type: 'mood' })),
    ...(state.singerMode ? (song.singerTags || []).map(tag => ({ tag, type: 'tag' })) : []),
  ].slice(0, state.songsView === 'compact' ? 2 : 5);
  return tags.map(({ tag, type }) => `
    <button class="tag-badge tag-click" type="button" data-tag-type="${type}" data-tag-search="${escapeHtml(tag)}">${escapeHtml(tag)}</button>
  `).join('');
}

function keyHtml(song) {
  if (!state.singerMode) return '';
  const addButton = `<button class="setlist-add-btn" type="button" data-setlist-action="add" data-songkey="${escapeHtml(song.key)}">${icon('plus')} セトリ</button>`;
  return `<div class="song-key-line song-key-actions">${addButton}</div>`;
}
