/** Three quick games of one minute each. Words that went wrong can be practised afterwards. */

import { deck, fullWord, kindOf } from '../deck.js';
import { el, icon, shape } from '../dom.js';
import { gapQuestion, hasClearArticle, hasSynonyms, pairBoard, shuffle } from '../games.js';
import { handleKeysWith, navigate, onViewChange, showCurrentView } from '../router.js';
import { store } from '../store.js';
import { splitMarked, withBreaks } from '../text.js';
import { showsEnglish, wordSize } from './card.js';
import { startRoundWith } from './round.js';

const GAME_LENGTH = 60 * 1000;
const PAUSE_AFTER_RIGHT = 350;
const PAUSE_AFTER_WRONG = 1400;
const MAX_WORDS_TO_PRACTISE = 5;

const GAMES = [
  {
    id: 'articles',
    name: 'Artikel-Blitz',
    text: 'der, die oder das? Wie viele schaffst du?',
    kind: 'der',
    canUse: hasClearArticle,
    render: renderArticleQuestion,
  },
  {
    id: 'pairs',
    name: 'Synonym-Paare',
    text: 'Finde die Wörter, die dasselbe bedeuten.',
    kind: 'die',
    canUse: hasSynonyms,
    render: renderPairs,
  },
  {
    id: 'gaps',
    name: 'Lücken-Jagd',
    text: 'Welches Wort fehlt im Satz?',
    kind: 'das',
    canUse: () => true,
    render: renderGapQuestion,
  },
];

/** The running or just finished game. */
let game = null;

export const hasGame = () => game !== null;

export function renderPlay() {
  return [
    el('h1', { class: 'title', text: 'Spielen' }),
    el('p', { class: 'hint', text: 'Eine Minute, so viele Treffer wie möglich.' }),
    el('div', { class: 'games' }, GAMES.map(renderGameTile)),
  ];
}

function renderGameTile(type) {
  const record = store.records[type.id];
  return el(
    'button',
    { type: 'button', class: 'game', 'data-kind': type.kind, onclick: () => startGame(type) },
    shape(type.kind),
    el('span', {}, el('b', { text: type.name }), el('span', { text: type.text })),
    el('small', { text: record ? `Rekord ${record}` : 'Noch kein Rekord' }),
  );
}

function startGame(type) {
  const words = deck.words.filter(
    (word) => store.settings.levels.includes(word.level) && type.canUse(word),
  );
  game = { type, words, queue: [], score: 0, streak: 0, missed: new Set(), endsAt: null };
  navigate('spiel');
}

/** Every word comes up once before the first one is repeated. */
function nextWord() {
  if (game.queue.length === 0) game.queue = shuffle(game.words);
  return game.queue.pop();
}

export function renderGame() {
  if (game.isOver) return renderResult();

  const current = game;
  current.endsAt = Date.now() + GAME_LENGTH;
  current.time = el('i');
  current.scoreLabel = el('b', { role: 'status', text: '0' });
  current.board = el('div', { class: 'game-board' });
  current.timer = setInterval(() => updateTime(current), 100);
  current.type.render();
  return [
    el(
      'div',
      { class: 'round-header' },
      el(
        'button',
        {
          type: 'button',
          class: 'icon-button',
          'aria-label': 'Spiel beenden',
          onclick: () => navigate('spielen'),
        },
        icon('x'),
      ),
      el('div', { class: 'time-bar', 'aria-hidden': 'true' }, current.time),
      current.scoreLabel,
    ),
    current.board,
  ];
}

function updateTime(current) {
  const left = Math.max(0, current.endsAt - Date.now());
  current.time.style.width = `${(100 * left) / GAME_LENGTH}%`;
  if (left > 0) return;
  clearInterval(current.timer);
  current.isOver = true;
  current.isRecord = store.saveRecord(current.type.id, current.score);
  showCurrentView();
  document.querySelector('h1').focus({ preventScroll: true });
}

function stopGame(view) {
  if (view === 'spiel' || !game) return;
  clearInterval(game.timer);
  game = null;
}

onViewChange(stopGame);

function countAnswer(isRight, word) {
  if (isRight) {
    game.score += 1;
    game.streak += 1;
  } else {
    game.streak = 0;
    game.missed.add(word.id);
  }
  const { score, streak } = game;
  game.scoreLabel.textContent = streak >= 5 ? `${score} · ${streak} in Folge` : String(score);
}

/** Shows the next question after a short pause, unless the game has ended by then. */
function continueAfter(pause) {
  const current = game;
  setTimeout(() => {
    if (game === current && !current.isOver) current.type.render();
  }, pause);
}

/** Buttons for one question. After the choice, the right answer is always marked. */
function answerButtons(answers, isRight, word) {
  let isAnswered = false;
  const buttons = answers.map(({ value, kind, content }) => {
    const button = el(
      'button',
      { type: 'button', 'data-kind': kind, 'data-right': isRight(value) },
      content,
    );
    button.addEventListener('click', () => {
      if (isAnswered) return;
      isAnswered = true;
      button.classList.add(isRight(value) ? 'is-right' : 'is-wrong');
      buttons.find((other) => other.dataset.right !== undefined).classList.add('is-right');
      buttons.forEach((other) => other.classList.add('is-done'));
      countAnswer(isRight(value), word);
      continueAfter(isRight(value) ? PAUSE_AFTER_RIGHT : PAUSE_AFTER_WRONG);
    });
    return button;
  });
  handleKeysWith((event) => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey) buttons[Number(event.key) - 1]?.click();
  });
  return buttons;
}

function renderArticleQuestion() {
  const word = nextWord();
  const text = withBreaks(word);
  const answers = ['der', 'die', 'das'].map((article) => ({
    value: article,
    kind: article,
    content: [shape(article), article],
  }));
  game.board.replaceChildren(
    el(
      'div',
      { class: 'game-question' },
      el('h1', { class: `word ${wordSize(text)}`, text }),
      el('p', { lang: showsEnglish() ? 'en' : 'ar', text: showsEnglish() ? word.en : word.ar }),
    ),
    el(
      'div',
      { class: 'choices' },
      answerButtons(answers, (article) => article === word.article, word),
    ),
  );
}

function renderGapQuestion() {
  const { word, answers } = gapQuestion(game.words, nextWord());
  const sentence = splitMarked(word.example).map(({ text, marked }) =>
    marked ? el('span', { class: 'gap', text: '…………' }) : text,
  );
  const options = answers.map((answer) => ({ value: answer.id, content: fullWord(answer) }));
  game.board.replaceChildren(
    el(
      'div',
      { class: 'game-question' },
      el('h1', { class: 'gap-sentence' }, sentence),
      el('p', {
        lang: showsEnglish() ? 'en' : 'ar',
        text: showsEnglish() ? word.exampleEn : word.ar,
      }),
    ),
    el(
      'div',
      { class: 'answers' },
      answerButtons(options, (id) => id === word.id, word),
    ),
  );
}

function renderPairs() {
  const { left, right } = pairBoard(game.words);
  let selected = null;
  let open = left.length;

  const select = (button, item, column) => {
    if (button.classList.contains('is-right')) return;
    if (!selected || selected.column === column) {
      selected?.button.setAttribute('aria-pressed', 'false');
      selected = { button, item, column };
      button.setAttribute('aria-pressed', 'true');
      return;
    }
    const pair = [selected.button, button];
    const isRight = selected.item.id === item.id;
    pair.forEach((one) => one.setAttribute('aria-pressed', 'false'));
    countAnswer(isRight, deck.get(selected.column === 'left' ? selected.item.id : item.id));
    selected = null;
    if (isRight) {
      pair.forEach((one) => one.classList.add('is-right'));
      open -= 1;
      if (open === 0) continueAfter(PAUSE_AFTER_RIGHT);
    } else {
      pair.forEach((one) => {
        one.classList.add('is-wrong');
        setTimeout(() => one.classList.remove('is-wrong'), 500);
      });
    }
  };

  const renderColumn = (items, column) =>
    el(
      'div',
      {},
      items.map((item) => {
        const button = el('button', { type: 'button', 'aria-pressed': 'false', text: item.text });
        button.addEventListener('click', () => select(button, item, column));
        return button;
      }),
    );

  game.board.replaceChildren(
    el('h1', { class: 'prompt', text: 'Was gehört zusammen?' }),
    el('div', { class: 'pairs' }, renderColumn(left, 'left'), renderColumn(right, 'right')),
  );
}

function renderResult() {
  const { type, score, isRecord, missed } = game;
  const words = [...missed].slice(0, MAX_WORDS_TO_PRACTISE).map((id) => deck.get(id));
  const record = isRecord ? 'Das ist dein neuer Rekord.' : `Dein Rekord: ${store.records[type.id]}`;
  return [
    el(
      'div',
      { class: 'round-end' },
      el('h1', { tabindex: -1, text: `${score} Treffer` }),
      el('p', { text: score > 0 ? record : 'Beim nächsten Mal klappt es.' }),
      words.length > 0 &&
        el(
          'ul',
          {},
          words.map((word) =>
            el(
              'li',
              { 'data-kind': kindOf(word) },
              el('b', { text: fullWord(word) }),
              el('span', { text: type.id === 'pairs' ? word.synonyms[0] : '' }),
            ),
          ),
        ),
    ),
    el(
      'div',
      { class: 'round-actions' },
      el(
        'button',
        {
          type: 'button',
          class: 'button',
          onclick: () => startGame(type),
        },
        'Noch mal spielen',
      ),
      words.length > 0 &&
        el(
          'button',
          { type: 'button', class: 'button quiet', onclick: () => startRoundWith(words) },
          'Diese Wörter üben',
        ),
      el(
        'button',
        { type: 'button', class: 'button quiet', onclick: () => navigate('spielen') },
        'Anderes Spiel',
      ),
    ),
  ];
}
