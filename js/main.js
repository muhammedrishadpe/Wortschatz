import { deck } from './deck.js';
import { el, setIcons } from './dom.js';
import { addView, onViewChange, startRouter } from './router.js';
import { store } from './store.js';
import { renderHome } from './views/home.js';
import { renderOptions } from './views/options.js';
import { renderRound } from './views/round.js';
import { renderWords } from './views/words.js';

addView('start', renderHome);
addView('runde', renderRound, () => store.round !== null);
addView('woerter', renderWords);
addView('optionen', renderOptions);

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

function markOpenView(view) {
  for (const link of document.querySelectorAll('.menu a')) {
    if (link.hash === `#${view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

/** The style sheet follows the system setting unless the learner chose light or dark. */
function applyAppearance() {
  document.body.dataset.appearance = store.settings.appearance;
}

function setUpDialog() {
  const dialog = document.querySelector('dialog');
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  onViewChange(() => dialog.close());
}

function showLoadingError() {
  document
    .querySelector('main')
    .replaceChildren(
      el('p', { role: 'alert', text: 'Die Wörter konnten nicht geladen werden.' }),
      el('button', { type: 'button', class: 'button', onclick: start }, 'Noch einmal laden'),
    );
}

async function start() {
  try {
    const [words, icons] = await Promise.all([
      loadJson('data/words.json'),
      loadJson('data/icons.json'),
    ]);
    deck.load(words);
    setIcons(icons);
  } catch (error) {
    console.error(error);
    showLoadingError();
    return;
  }

  store.load();
  if (store.round?.cards.some((id) => !deck.get(id))) store.setRound(null);
  store.addEventListener('settings', applyAppearance);
  onViewChange(applyAppearance);
  onViewChange(markOpenView);
  setUpDialog();
  startRouter();
}

/** Resolves when the words are loaded and the first view is visible. */
export const ready = start();
