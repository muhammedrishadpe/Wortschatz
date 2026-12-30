/** Switches the page between light and dark. The colours for both are in the style sheet. */

import { store } from './store.js';

const systemIsDark = matchMedia('(prefers-color-scheme: dark)');

export function applyAppearance() {
  const { appearance } = store.settings;
  const isDark = appearance === 'dark' || (appearance === 'system' && systemIsDark.matches);
  const page = document.documentElement;
  page.dataset.appearance = isDark ? 'dark' : 'light';

  // Phones colour the bar around the page with this value.
  const ground = getComputedStyle(page).getPropertyValue('--ground').trim();
  document.querySelector('meta[name="theme-color"]').content = ground;
}

store.addEventListener('settings', applyAppearance);
systemIsDark.addEventListener('change', applyAppearance);
