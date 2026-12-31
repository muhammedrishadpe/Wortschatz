import { applyAppearance } from './appearance.js';
import { deck } from './deck.js';
import { el, setIcons } from './dom.js';
import { addView, onViewChange, startRouter } from './router.js';
import { store } from './store.js';
import { renderHome } from './views/home.js';
import { renderOptions } from './views/options.js';
import { hasGame, renderGame, renderPlay } from './views/play.js';
import { renderRound } from './views/round.js';
import { renderWords } from './views/words.js';

addView('start', renderHome);
addView('runde', renderRound, () => store.round !== null);
addView('spielen', renderPlay);
addView('spiel', renderGame, hasGame);
addView('woerter', renderWords);
addView('optionen', renderOptions);

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

/** Marks the open view in the menu. During a round or a game there is no menu. */
function updateMenu(view) {
  const menu = document.querySelector('.menu');
  menu.hidden = ['runde', 'spiel'].includes(view);
  for (const link of menu.querySelectorAll('a')) {
    if (link.hash === `#${view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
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
  store.load();
  applyAppearance();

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

  if (store.round?.cards.some((id) => !deck.get(id))) store.setRound(null);
  onViewChange(updateMenu);
  setUpDialog();
  startRouter();
}

/** Resolves when the words are loaded and the first view is visible. */
export const ready = start();
