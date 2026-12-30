import { AREAS, LEVELS, TOPICS } from '../config.js';
import { deck } from '../deck.js';
import { el, icon, svg } from '../dom.js';
import { showCurrentView } from '../router.js';
import { isDue } from '../scheduler.js';
import { store } from '../store.js';
import { formatNumber, plural } from '../text.js';
import { startRound } from './round.js';

let openArea = AREAS[0];

export function renderHome() {
  return [
    renderHero(),
    el('section', {}, el('h2', { text: 'Niveau' }), renderLevelButtons()),
    el('section', {}, el('h2', { text: 'Themen' }), renderTopics()),
  ];
}

function renderHero() {
  const waiting = deck.words.filter((word) => isDue(store.progress[word.id])).length;
  return el(
    'section',
    { class: 'hero' },
    renderMascots(),
    el(
      'div',
      {},
      el('h1', {}, '5 Karten.', el('br'), 'Dann bist du durch.'),
      el('button', { type: 'button', class: 'button', onclick: () => startRound() }, 'Los geht’s'),
      waiting > 0 &&
        el('p', { text: `${plural(waiting, 'Wort wartet', 'Wörter warten')} auf Wiederholung.` }),
    ),
  );
}

function renderMascots() {
  const eyes = (left, right, y) => [
    svg('circle', { cx: left, cy: y, r: 6 }),
    svg('circle', { cx: right, cy: y, r: 6 }),
  ];
  return svg(
    'svg',
    { viewBox: '0 0 300 104', 'aria-hidden': 'true' },
    svg('g', { 'data-kind': 'der' }, svg('path', { d: 'M22 28H84V90H22Z' }), eyes(44, 66, 56)),
    svg(
      'g',
      { 'data-kind': 'die' },
      svg('path', { d: 'M150 28A31 31 0 1 0 150.1 28Z' }),
      eyes(139, 161, 56),
    ),
    svg('g', { 'data-kind': 'das' }, svg('path', { d: 'M246 30L284 90H208Z' }), eyes(235, 257, 68)),
  );
}

/** New words only come from the levels that are switched on. */
function renderLevelButtons() {
  const buttons = LEVELS.map((level) =>
    el(
      'button',
      {
        type: 'button',
        id: `level-${level}`,
        'aria-pressed': String(store.settings.levels.includes(level)),
        onclick: () => toggleLevel(level),
      },
      level,
      el('small', { text: formatNumber(deck.words.filter((word) => word.level === level).length) }),
    ),
  );
  return el('div', { class: 'levels', role: 'group', 'aria-label': 'Niveau' }, buttons);
}

/** At least one level always stays selected. */
function toggleLevel(level) {
  const { levels } = store.settings;
  const isOn = levels.includes(level);
  if (isOn && levels.length === 1) return;

  const next = isOn ? levels.filter((other) => other !== level) : [...levels, level];
  store.changeSettings({ levels: next });
  showCurrentView({ keepScroll: true });
  document.getElementById(`level-${level}`).focus();
}

function renderTopics() {
  const tiles = el('div', { class: 'tiles' });
  const tabs = AREAS.map((area) =>
    el('button', { type: 'button', onclick: () => showArea(area) }, area),
  );
  const showArea = (area) => {
    openArea = area;
    tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(AREAS[index] === area)));
    tiles.replaceChildren(...TOPICS.filter((topic) => topic.area === area).map(renderTopic));
  };
  showArea(openArea);
  return [el('div', { class: 'areas', role: 'group', 'aria-label': 'Bereich' }, tabs), tiles];
}

function renderTopic(topic) {
  const words = deck
    .inTopic(topic.id)
    .filter((word) => store.settings.levels.includes(word.level) || store.progress[word.id]);
  const started = words.filter((word) => store.progress[word.id]);
  const bars = [1, 2, 3].map((stage) => {
    const reached = started.filter((word) => store.progress[word.id].stage >= stage).length;
    const width = words.length ? (100 * reached) / words.length : 0;
    return el('span', {}, el('i', { style: `width: ${width}%` }));
  });
  return el(
    'button',
    {
      type: 'button',
      class: 'tile',
      disabled: words.length === 0,
      onclick: () => startRound(topic.id),
    },
    el(
      'span',
      { class: 'tile-top' },
      icon(topic.icon),
      el('span', { class: 'stage-bars', 'aria-hidden': 'true' }, bars),
    ),
    el(
      'span',
      {},
      el('b', { text: topic.name }),
      el('small', { text: `${started.length} von ${words.length}` }),
    ),
  );
}
