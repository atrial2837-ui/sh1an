/**
 * @module admin/song-panel
 * @description 「曲の管理」パネル。曲情報の編集、同期、未設定曲、重複の統合。
 */

import { GENRE_LIST } from '../domain-compat.js';
import { $, adminApi, errorText, escapeHtml, showConfirm } from './ui.js';

const KEY_PRESETS = ['原キー', ...[-9, -8, -7, -6, -5, -4, -3, -2, -1].map(String), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `+${n}`)];
const REGENERATE_NOTE = '公開サイトに出すには、概要の「静的データ生成を開始」を押してください。';

const songLabel = (song) => `${song.title}${song.artist ? ` / ${song.artist}` : ''}`;
const splitKeys = (value) => String(value || '').split(',').map((k) => k.trim()).filter(Boolean);

/* ─── 曲情報の編集表 ─────────────────────────────────────────────────────── */

const keyChips = (keys) => keys.map((k) => `
  <span class="key-chip">${escapeHtml(k)}<button type="button" class="key-chip-remove" data-toggle-key="${escapeHtml(k)}" aria-label="${escapeHtml(k)}を外す">×</button></span>`).join('');

function keyPicker(displayKey) {
  const keys = splitKeys(displayKey);
  return `
    <div class="key-picker">
      <input type="hidden" data-field="displayKey" value="${escapeHtml(keys.join(','))}">
      <span class="key-chips">${keyChips(keys)}</span>
      <button type="button" class="key-add-btn" data-key-menu aria-expanded="false">＋ キー</button>
      <div class="key-add-menu">
        ${KEY_PRESETS.map((k) => `<button type="button" data-toggle-key="${k}" class="${keys.includes(k) ? 'is-selected' : ''}">${k}</button>`).join('')}
      </div>
    </div>`;
}

function songTable(songs) {
  if (!songs.length) return '';
  return `
    <div class="admin-table-wrap">
      <table class="admin-table song-meta-table">
        <thead><tr><th>ID</th><th>曲</th><th>歌手</th><th>キー</th><th>ジャンル</th><th></th></tr></thead>
        <tbody>
          ${songs.map((song) => `
            <tr data-song-id="${song.id}">
              <td class="admin-cell-id">${song.id}</td>
              <td><input class="admin-compact-input" data-field="title" aria-label="曲名" value="${escapeHtml(song.title || '')}"></td>
              <td><input class="admin-compact-input" data-field="artist" aria-label="歌手" value="${escapeHtml(song.artist || '')}"></td>
              <td>${keyPicker(song.display_key)}</td>
              <td><select class="admin-compact-input" data-field="genre" aria-label="ジャンル">
                <option value="">未設定</option>
                ${GENRE_LIST.map((g) => `<option${g === song.genre ? ' selected' : ''}>${escapeHtml(g)}</option>`).join('')}
              </select></td>
              <td><button class="btn ghost" type="button" data-save-meta>保存</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function closeKeyMenus() {
  document.querySelectorAll('.key-add-menu.is-open').forEach((menu) => menu.classList.remove('is-open'));
  document.querySelectorAll('[data-key-menu][aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
}

function openKeyMenu(button) {
  const menu = button.nextElementSibling;
  menu.classList.add('is-open');
  button.setAttribute('aria-expanded', 'true');
  // 表の横スクロールで切れないよう画面基準で置き、端からはみ出す分は内側へ寄せる
  const anchor = button.getBoundingClientRect();
  const below = anchor.bottom + 4;
  menu.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${below + menu.offsetHeight > window.innerHeight ? Math.max(8, anchor.top - menu.offsetHeight - 4) : below}px`;
}

function toggleKey(picker, key) {
  const input = picker.querySelector('[data-field="displayKey"]');
  const current = splitKeys(input.value);
  const keys = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
  input.value = keys.join(',');
  picker.querySelector('.key-chips').innerHTML = keyChips(keys);
  picker.querySelectorAll('.key-add-menu button').forEach((b) => b.classList.toggle('is-selected', keys.includes(b.dataset.toggleKey)));
}

/** 編集表のクリックをまとめて受ける。保存・統合できたら onSaved(row, 統合先ID) を呼ぶ。 */
function bindSongTable(box, status, onSaved) {
  box.addEventListener('click', async (event) => {
    const menuButton = event.target.closest('[data-key-menu]');
    if (menuButton) {
      const wasOpen = menuButton.getAttribute('aria-expanded') === 'true';
      closeKeyMenus();
      if (!wasOpen) openKeyMenu(menuButton);
      return;
    }
    const keyButton = event.target.closest('[data-toggle-key]');
    if (keyButton) {
      toggleKey(keyButton.closest('.key-picker'), keyButton.dataset.toggleKey);
      return;
    }
    const saveButton = event.target.closest('[data-save-meta]');
    if (!saveButton) return;

    const tr = saveButton.closest('[data-song-id]');
    const value = (field) => tr.querySelector(`[data-field="${field}"]`).value;
    const song = {
      id: Number(tr.dataset.songId),
      title: value('title'),
      artist: value('artist'),
      display_key: value('displayKey'),
      genre: value('genre'),
    };
    saveButton.disabled = true;
    status.textContent = '保存中…';
    try {
      const mergedInto = await saveSong(song);
      if (mergedInto === null) { status.textContent = '保存していません（同じ曲名・歌手の曲が既にあります）。'; return; }
      status.textContent = `${mergedInto ? `ID ${mergedInto} の曲に統合しました` : `「${song.title}」を保存しました`}。${REGENERATE_NOTE}`;
      await onSaved(song, mergedInto);
    } catch (error) {
      status.textContent = errorText(error);
    } finally {
      saveButton.disabled = false;
    }
  });
}

/**
 * 曲情報を保存する。同じ曲名・歌手の曲が既にあれば統合を提案する。
 * @returns {Promise<number|undefined|null>} 統合先のID。普通に保存したら undefined、取りやめたら null
 */
async function saveSong(song) {
  try {
    await adminApi('songs/metadata', {
      songId: song.id, title: song.title, artist: song.artist, displayKey: song.display_key, genre: song.genre,
    });
    return undefined;
  } catch (error) {
    const existingId = error.data?.existingSongId;
    if (!existingId) throw error;
    const ok = await showConfirm(`「${songLabel(song)}」は既に登録されています（ID ${existingId}）。\n\n`
      + `編集中の曲（ID ${song.id}）を既存の曲に統合しますか？\n`
      + '編集中の曲は削除され、セトリと歌唱回数は既存の曲に移ります。この操作は取り消せません。');
    if (!ok) return null;
    await adminApi('songs/merge', { fromId: song.id, toId: existingId });
    return existingId;
  }
}

/* ─── 検索と同期 ─────────────────────────────────────────────────────────── */

const searchSongs = async (query) => (await adminApi(`songs/search?q=${encodeURIComponent(query)}`)).songs;

/** 入力欄の Enter でもボタンと同じ動作をさせる。 */
function onSubmit(input, button, run) {
  button.addEventListener('click', run);
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.isComposing) run(); });
}

function initSearch() {
  const status = $('#meta-status');
  const box = $('#song-meta-box');
  const search = async () => {
    status.textContent = '検索中…';
    try {
      const songs = await searchSongs($('#song-query').value);
      box.innerHTML = songTable(songs);
      status.textContent = `${songs.length}件${songs.length >= 80 ? '（80件まで表示しています。曲名で絞り込んでください）' : ''}`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  };
  $('#song-search-form').addEventListener('submit', (event) => { event.preventDefault(); search(); });
  bindSongTable(box, status, (song, mergedInto) => {
    if (mergedInto) box.querySelector(`[data-song-id="${song.id}"]`)?.remove();
  });

  const sync = async (message, path, body) => {
    if (!await showConfirm(message)) return;
    status.textContent = '同期中…';
    try {
      const data = await adminApi(path, body);
      status.textContent = `同期しました（更新 ${data.updated}件 / 対象外 ${data.skipped}件）。${REGENERATE_NOTE}`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  };
  $('#sync-keys').addEventListener('click', () => sync(
    'Spreadsheetの内容で、曲のキー・ジャンルを更新します。よろしいですか？',
    'key-reference/sync-url', { url: $('#key-sheet-url').value },
  ));
  $('#sync-key-csv').addEventListener('click', async () => {
    const file = $('#key-csv-file').files[0];
    if (!file) { status.textContent = 'CSVファイルを選んでください'; return; }
    await sync(`「${file.name}」の内容で、曲のキー・ジャンルを更新します。よろしいですか？`,
      'key-reference/import-csv', { csvText: await file.text() });
  });
}

/* ─── 未設定のキー・ジャンル ─────────────────────────────────────────────── */

function initIncomplete() {
  const LIMIT = 500;
  const status = $('#incomplete-status');
  const select = $('#incomplete-song-select');
  const box = $('#incomplete-song-box');
  let songs = [];
  let filter = 'all';

  const noKey = (song) => !song.display_key;
  const noGenre = (song) => !song.genre || song.genre === '未分類';
  const missing = (song) => [noKey(song) && 'キー', noGenre(song) && 'ジャンル'].filter(Boolean).join('・');
  const isTarget = (song) => (filter !== 'genre' && noKey(song)) || (filter !== 'key' && noGenre(song));

  const renderOptions = (selectedId = '') => {
    select.innerHTML = `<option value="">${songs.length ? '編集する曲を選んでください' : '未設定の曲はありません'}</option>`
      + songs.map((song) => `<option value="${song.id}">${escapeHtml(songLabel(song))}（${missing(song)}）</option>`).join('');
    select.disabled = !songs.length;
    select.value = String(selectedId);
  };
  const open = (song) => { box.innerHTML = song ? songTable([song]) : ''; };

  $('#load-incomplete').addEventListener('click', async () => {
    status.textContent = '読み込み中…';
    try {
      const wanted = $('#incomplete-filter').value;
      songs = (await adminApi(`songs/incomplete?missing=${wanted}&limit=${LIMIT}`)).songs;
      filter = wanted;
      renderOptions();
      open(null);
      status.textContent = `${songs.length}件${songs.length >= LIMIT ? '（上限に達したため、続きは設定後に読み込み直してください）' : ''}`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  });

  select.addEventListener('change', () => open(songs.find((song) => String(song.id) === select.value)));

  // 保存できたら、続けて入力できるよう次の曲を開く
  bindSongTable(box, status, (saved, mergedInto) => {
    const index = songs.findIndex((song) => song.id === saved.id);
    if (index < 0) return;
    const stillMissing = !mergedInto && isTarget(saved);
    songs.splice(index, 1, ...(stillMissing ? [saved] : []));
    const next = songs[index];
    renderOptions(next?.id);
    open(next);
    status.textContent = `${status.textContent} 残り${songs.length}件`;
  });
}

/* ─── 重複の検出と統合 ───────────────────────────────────────────────────── */

function duplicateGroupHtml(group, groupIndex) {
  const safe = group.confidence === 'safe';
  const songs = group.songs.map((song, i) => {
    const details = [
      `ID ${song.id}`,
      song.artist || 'アーティスト未設定',
      `${song.singCount}回歌唱`,
      song.artistSongCount > 1 ? `この名義で${song.artistSongCount}曲` : 'この名義はこの1曲だけ',
      song.displayKey && `キー ${song.displayKey}`,
      song.genre,
    ].filter(Boolean).join(' ・ ');
    // 要判断のグループは既定で選ばない。別の曲を誤って統合させないため
    return `
      <label class="dup-song">
        <input type="radio" name="dup-${groupIndex}" value="${song.id}" data-label="${escapeHtml(songLabel(song))}" ${safe && i === 0 ? 'checked' : ''}>
        <span><span class="dup-title">${escapeHtml(song.title)}</span><span class="dup-detail">${escapeHtml(details)}</span></span>
      </label>`;
  }).join('');
  return `
    <div class="dup-group${safe ? '' : ' is-review'}" data-dup-group>
      <div class="dup-head">
        <span class="badge${safe ? ' accent' : ''}">${safe ? '表記揺れ' : '要判断'}</span>
        <span class="dup-detail">${group.songs.length}件 ・ ${escapeHtml((group.reasons || []).join(' / '))}</span>
      </div>
      <p class="dup-detail">${safe
        ? '残す曲を選んで統合してください（正しいと思われる表記を選択済みです）'
        : '<strong>別アーティストの同名曲かもしれません。</strong>同じ曲だと確認できた場合だけ統合してください'}</p>
      ${songs}
      <div class="admin-actions"><button class="btn danger" data-dup-merge type="button">このグループを統合</button></div>
    </div>`;
}

function initDuplicates() {
  const status = $('#dup-status');
  const box = $('#dup-box');

  const reload = async () => {
    const { groups } = await adminApi('songs/duplicates');
    const safe = groups.filter((g) => g.confidence === 'safe').length;
    box.innerHTML = groups.map(duplicateGroupHtml).join('');
    return groups.length ? `重複候補 ${groups.length}グループ（表記揺れ ${safe} / 要判断 ${groups.length - safe}）` : '重複候補はありません';
  };

  $('#find-duplicates').addEventListener('click', async () => {
    status.textContent = '検出中…';
    try {
      status.textContent = await reload();
    } catch (error) {
      status.textContent = errorText(error);
    }
  });

  box.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-dup-merge]');
    if (!button) return;
    const radios = [...button.closest('[data-dup-group]').querySelectorAll('input[type="radio"]')];
    const keep = radios.find((radio) => radio.checked);
    if (!keep) { status.textContent = '残す曲を選んでください'; return; }
    const others = radios.filter((radio) => radio !== keep);
    if (!await showConfirm(`残す曲:\n・${keep.dataset.label}\n\n統合して消す曲:\n${others.map((r) => `・${r.dataset.label}（ID ${r.value}）`).join('\n')}\n\n`
      + 'セトリと歌唱回数は残す曲に移ります。この操作は取り消せません。よろしいですか？')) return;

    button.disabled = true;
    const failed = [];
    for (const [i, other] of others.entries()) {
      status.textContent = `統合中… ${i + 1}/${others.length}`;
      try {
        await adminApi('songs/merge', { fromId: Number(other.value), toId: Number(keep.value) });
      } catch (error) {
        failed.push(`${other.dataset.label}: ${error.message}`);
      }
    }
    const done = others.length - failed.length;
    const result = `${done}件を統合しました。${failed.length ? `失敗 ${failed.length}件（${failed.join(' / ')}）。` : ''}${REGENERATE_NOTE}`;
    try {
      status.textContent = `${result} ${await reload()}`;
    } catch (_) {
      button.closest('[data-dup-group]').remove();
      status.textContent = result;
    }
  });
}

function initMerge() {
  const status = $('#merge-status');
  const source = $('#merge-source-select');
  const target = $('#merge-target-select');
  let candidates = [];

  const find = (select) => candidates.find((song) => String(song.id) === select.value);
  const describe = (song) => (song
    ? `${songLabel(song)}（ID ${song.id}・キー ${song.display_key || '未設定'}・ジャンル ${song.genre || '未設定'}）`
    : '未選択');
  const renderDetail = () => {
    $('#merge-detail').textContent = source.value || target.value ? `${describe(find(source))} → ${describe(find(target))}` : '';
  };
  const renderOptions = () => {
    for (const select of [source, target]) {
      const current = select.value;
      select.innerHTML = `<option value="">${candidates.length ? '選んでください' : '候補がありません'}</option>`
        + candidates.map((song) => `<option value="${song.id}">${escapeHtml(songLabel(song))}（ID ${song.id}）</option>`).join('');
      select.value = candidates.some((song) => String(song.id) === current) ? current : '';
      select.disabled = !candidates.length;
    }
    renderDetail();
  };

  onSubmit($('#merge-query'), $('#merge-search-btn'), async () => {
    status.textContent = '検索中…';
    try {
      const found = await searchSongs($('#merge-query').value);
      // 表記が違う2曲は一度の検索で揃わないことがあるため、選択済みの曲は残す
      const picked = [find(source), find(target)].filter(Boolean);
      candidates = [...new Map([...picked, ...found].map((song) => [song.id, song])).values()];
      renderOptions();
      status.textContent = `${found.length}件`;
    } catch (error) {
      status.textContent = errorText(error);
    }
  });
  source.addEventListener('change', renderDetail);
  target.addEventListener('change', renderDetail);

  $('#merge-run').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const from = find(source);
    const to = find(target);
    if (!from || !to) { status.textContent = '統合元と統合先を選んでください'; return; }
    if (from === to) { status.textContent = '同じ曲同士は統合できません'; return; }
    if (!await showConfirm(`消える曲:\n・${describe(from)}\n\n残る曲:\n・${describe(to)}\n\n`
      + 'セトリと歌唱回数は残る曲に移ります。この操作は取り消せません。よろしいですか？')) return;
    button.disabled = true;
    status.textContent = '統合中…';
    try {
      const data = await adminApi('songs/merge', { fromId: from.id, toId: to.id });
      candidates = candidates.filter((song) => song !== from);
      renderOptions();
      status.textContent = `統合しました（セトリ ${data.movedRows}か所を付け替え）。${REGENERATE_NOTE}`;
    } catch (error) {
      status.textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  });
}

export function initSongPanel() {
  initSearch();
  initIncomplete();
  initDuplicates();
  initMerge();

  document.addEventListener('click', (event) => { if (!event.target.closest('.key-picker')) closeKeyMenus(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeKeyMenus(); });
  // メニューは画面に固定表示なので、スクロールすると元のボタンから離れてしまう
  document.addEventListener('scroll', closeKeyMenus, { capture: true, passive: true });
}
