/**
 * @module app/shell
 * @description モバイルメニュー、上へ戻るトースト、ヘルプ、初回の案内。
 */

import { $ } from '../utils.js';
import { createDialog } from '../modals/common.js';

export function updateMobileMenuLabel() {
  const label = $('#mobile-menu-label');
  if (!label) return;
  const audience = $('#audience-switch [data-audience].active')?.textContent?.trim() || 'リスナー';
  label.textContent = audience;
}

// 開いているメニューを閉じる処理。閉じたら true を返す（Esc 用。手前から順）
const _popupClosers = [];

export function closeTopPopup() {
  return _popupClosers.some(close => close());
}

export function initMobileMenu() {
  const toggle = $('#mobile-menu-toggle');
  const checkbox = $('#mobile-menu-state');
  const menu = $('#topbar-actions');
  if (!toggle || !checkbox || !menu) return;
  const setOpen = (open) => {
    checkbox.checked = open;
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  const close = () => {
    setOpen(false);
    toggle.focus();
  };
  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    requestAnimationFrame(() => setOpen(checkbox.checked));
  });
  toggle.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setOpen(!checkbox.checked);
  });
  checkbox.addEventListener('change', () => {
    setOpen(checkbox.checked);
  });
  document.addEventListener('click', (event) => {
    if (!menu.classList.contains('is-open')) return;
    if (event.target.closest('#topbar-actions') || event.target.closest('#mobile-menu-toggle') || event.target.closest('#mobile-menu-state')) return;
    close();
  });
  _popupClosers.push(() => {
    if (!menu.classList.contains('is-open')) return false;
    close();
    return true;
  });
  menu.addEventListener('click', (event) => {
    event.stopPropagation();
  });
  updateMobileMenuLabel();
}

/** ヘッダーのプロフィールメニュー（開閉は index.html 側のスクリプト） */
export function initProfileMenu() {
  _popupClosers.push(() => {
    const menu = $('#db-profile-menu');
    const button = $('#db-profile-button');
    if (!menu || menu.hidden || !button) return false;
    button.click();
    return true;
  });
}

export function initMobileTabNav({ activateTab }) {
  const nav = $('#mobile-tab-nav');
  const toggle = $('#mobile-tab-toggle');
  const panel = $('#mobile-tab-panel');
  if (!nav || !toggle || !panel) return;

  const setOpen = (open) => {
    panel.hidden = !open;
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('has-mobile-tab-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(panel.hidden);
  });

  panel.addEventListener('click', (event) => {
    const item = event.target.closest('[data-mobile-tab]');
    if (!item) return;
    setOpen(false);
    activateTab(item.dataset.mobileTab);
  });

  document.addEventListener('click', (event) => {
    if (panel.hidden) return;
    if (event.target.closest('#mobile-tab-nav')) return;
    setOpen(false);
  });

  _popupClosers.push(() => {
    if (panel.hidden) return false;
    setOpen(false);
    return true;
  });
}

export function initPageTopToast() {
  const button = $('#page-top-toast');
  if (!button) return;
  const image = button.querySelector('img[data-src]');
  let ticking = false;
  const threshold = 420;
  const loadImage = () => {
    if (!image || image.src) return;
    image.src = image.dataset.src || '';
  };
  const update = () => {
    ticking = false;
    const visible = window.scrollY > threshold;
    if (visible) loadImage();
    button.hidden = !visible;
    button.classList.toggle('is-visible', visible);
    button.setAttribute('aria-hidden', String(!visible));
    button.tabIndex = visible ? 0 : -1;
  };
  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  button.hidden = true;
  button.setAttribute('aria-hidden', 'true');
  button.tabIndex = -1;
  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  window.addEventListener('scroll', requestUpdate, { passive: true });
  update();
}

export function initHelpModal() {
  const modal = $('#help-modal');
  const openBtn = $('#help-btn');
  const closeBtn = $('#help-close');
  if (!modal || !openBtn || !closeBtn) return;

  const dialog = createDialog(modal, { closeButtons: [closeBtn] });
  openBtn.addEventListener('click', () => dialog.open(closeBtn));
}

/** ショートカット（?）から開く */
export function openHelp() {
  const modal = $('#help-modal');
  if (modal?.hidden) modal._dialog?.open($('#help-close'));
}

export function initWelcomeTip() {
  const tip = $('#welcome-tip');
  const close = $('#welcome-close');
  if (!tip || !close) return;
  if (window.matchMedia('(max-width: 760px)').matches) return;
  if (localStorage.getItem('sh1an-welcome-tip-dismissed') === '1') return;
  const show = () => { tip.hidden = false; };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(show, { timeout: 5000 });
  } else {
    window.setTimeout(show, 2500);
  }
  close.addEventListener('click', () => {
    tip.hidden = true;
    localStorage.setItem('sh1an-welcome-tip-dismissed', '1');
  });
}
