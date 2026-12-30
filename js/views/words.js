import { LEVELS, TOPICS } from '../config.js';
import { deck, fullWord, kindOf } from '../deck.js';
import { el, icon, shape } from '../dom.js';
import { startOfDay } from '../scheduler.js';
import { store } from '../store.js';
import { formatReturn, plural, searchKey } from '../text.js';
import { colourPanel, paperPanel, showsArabic, showsEnglish } from './card.js';

const PAGE_SIZE = 60;
const DAY = 24 * 60 * 60 * 1000;

/** Stays the same while the app is open, so that the learner can leave the list and come back. */
const search = { query: '', topic: '', level: '', onlyStarted: false };

function findWords() {
  const query = searchKey(search.query.trim());
  const found = deck.words.filter(
    (word) =>
      (!search.topic || word.topic === search.topic) &&
      (!search.level || word.level === search.level) &&
      (!search.onlyStarted || store.progress[word.id]) &&
      word.searchKey.includes(query),
  );
  // Words that start with the search text are more likely what the learner is looking for.
  const startsWithQuery = (word) => Number(searchKey(word.word).startsWith(query));
  return found.sort(
    (a, b) => startsWithQuery(b) - startsWithQuery(a) || a.word.localeCompare(b.word, 'de'),
  );
}

export function renderWords() {
  const list = el('div', { class: 'word-list' });
  const summary = el('p', { class: 'hint', role: 'status' });
  const listEnd = el('div', { class: 'list-end' });
  let found = [];

  const showMore = () => {
    const shown = list.childElementCount;
    list.append(...found.slice(shown, shown + PAGE_SIZE).map(renderRow));
  };
  const update = () => {
    found = findWords();
    list.replaceChildren();
    showMore();
    summary.textContent = found.length
      ? plural(found.length, 'Wort', 'Wörter')
      : 'Kein Wort gefunden.';
  };

  // The list grows while the learner scrolls, which keeps the page fast.
  const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && showMore(), {
    rootMargin: '600px',
  });
  observer.observe(listEnd);
  update();

  return [
    el('h1', { class: 'title', tabindex: -1, text: 'Wörter' }),
    renderSearchField(update),
    el(
      'div',
      { class: 'filters' },
      renderSelect(
        'Thema',
        'topic',
        [['', 'Alle Themen'], ...TOPICS.map(({ id, name }) => [id, name])],
        update,
      ),
      renderSelect(
        'Niveau',
        'level',
        [['', 'Alle'], ...LEVELS.map((level) => [level, level])],
        update,
      ),
    ),
    el('div', { class: 'list-header' }, summary, renderStartedButton(update)),
    list,
    listEnd,
  ];
}

function renderSearchField(update) {
  const field = el('input', {
    type: 'search',
    id: 'search',
    'aria-label': 'Wort suchen, auf Deutsch, Englisch oder Arabisch',
    placeholder: 'Deutsch, Englisch, Arabisch',
    autocomplete: 'off',
    value: search.query,
    oninput: (event) => {
      search.query = event.target.value;
      update();
    },
  });
  return el('div', { class: 'search' }, icon('search'), field);
}

function renderSelect(label, key, options, update) {
  const select = el(
    'select',
    {
      'aria-label': label,
      onchange: (event) => {
        search[key] = event.target.value;
        update();
      },
    },
    options.map(([value, text]) => el('option', { value, selected: search[key] === value }, text)),
  );
  return select;
}

function renderStartedButton(update) {
  const button = el(
    'button',
    { type: 'button', 'aria-pressed': String(search.onlyStarted) },
    'Nur geübte',
  );
  button.addEventListener('click', () => {
    search.onlyStarted = !search.onlyStarted;
    button.setAttribute('aria-pressed', String(search.onlyStarted));
    update();
  });
  return button;
}

function renderRow(word) {
  const title = word.sense ? `${fullWord(word)} (${word.sense})` : fullWord(word);
  return el(
    'button',
    {
      type: 'button',
      class: 'word-row',
      'data-kind': kindOf(word),
      onclick: () => openDetails(word),
    },
    shape(kindOf(word)),
    el(
      'span',
      {},
      el('b', { text: title }),
      showsEnglish() && el('span', { lang: 'en', text: word.en }),
      showsArabic() && el('span', {}, el('bdi', { lang: 'ar', text: word.ar })),
    ),
    el('span', { class: 'level', text: word.level }),
  );
}

function openDetails(word) {
  const dialog = document.querySelector('dialog');
  const closeButton = el(
    'button',
    {
      type: 'button',
      class: 'icon-button',
      'aria-label': 'Schließen',
      onclick: () => dialog.close(),
    },
    icon('x'),
  );
  const heading = word.article ?? (word.type === 'verb' ? 'Verb' : word.wordClass);
  const returnDate = nextReview(word);
  dialog.replaceChildren(
    el(
      'div',
      { class: 'details', 'data-kind': kindOf(word) },
      colourPanel(word, heading, closeButton),
      paperPanel(word, returnDate && el('p', { class: 'hint', text: returnDate })),
    ),
  );
  dialog.showModal();
  dialog.scrollTop = 0;
}

function nextReview(word) {
  const progress = store.progress[word.id];
  if (!progress) return null;
  if (progress.due <= Date.now()) return 'Jetzt wieder dran';
  const days = Math.max(1, Math.round((progress.due - startOfDay(Date.now())) / DAY));
  return `Wieder dran: ${formatReturn(days)}`;
}
