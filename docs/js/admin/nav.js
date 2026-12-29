/**
 * @module admin/nav
 * @description 管理画面の画面切り替え。URL の # 以降で開く画面が決まる。
 */

const DEFAULT_VIEW = 'overview';

/**
 * @param {Record<string, () => void>} [onOpen] - 画面名ごとに、開くたびに呼ぶ処理
 */
export function initNav(onOpen = {}) {
  const views = [...document.querySelectorAll('[data-view]')];
  const links = [...document.querySelectorAll('.admin-nav a')];
  const siteTitle = document.title;

  const open = () => {
    const wanted = location.hash.slice(1);
    const name = views.some((view) => view.dataset.view === wanted) ? wanted : DEFAULT_VIEW;
    for (const view of views) view.hidden = view.dataset.view !== name;
    for (const link of links) {
      const current = link.hash === `#${name}`;
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      if (current) {
        document.title = `${link.dataset.label} | ${siteTitle}`;
        // 狭い画面ではメニューが横に流れるため、開いた項目を見える位置へ寄せる
        const nav = link.parentElement;
        nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    onOpen[name]?.();
  };

  window.addEventListener('hashchange', open);
  open();
}

/** `[data-subtabs]` の中のボタンで、同じパネルの `[data-subpane]` を切り替える。 */
export function initSubtabs() {
  for (const bar of document.querySelectorAll('[data-subtabs]')) {
    const buttons = [...bar.querySelectorAll('[data-subtab]')];
    const panes = [...bar.parentElement.querySelectorAll(':scope > [data-subpane]')];
    bar.addEventListener('click', (event) => {
      const name = event.target.closest('[data-subtab]')?.dataset.subtab;
      if (!name) return;
      for (const button of buttons) {
        button.classList.toggle('is-active', button.dataset.subtab === name);
        button.setAttribute('aria-pressed', String(button.dataset.subtab === name));
      }
      for (const pane of panes) pane.hidden = pane.dataset.subpane !== name;
    });
  }
}

/** メニュー横の件数。0件なら隠す。 */
export function setNavCount(id, count) {
  const badge = document.getElementById(id);
  if (!badge) return;
  badge.hidden = !count;
  badge.textContent = count > 99 ? '99+' : String(count);
}
