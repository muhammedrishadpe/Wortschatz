import { NEW_WORDS_PER_DAY } from '../config.js';
import { deck, fullWord, kindOf } from '../deck.js';
import { el, icon } from '../dom.js';
import { pickAhead, pickNewWords, pickRound } from '../round.js';
import { handleKeysWith, navigate, showCurrentView } from '../router.js';
import { markKnown, startOfDay } from '../scheduler.js';
import { store } from '../store.js';
import { formatReturn, plural } from '../text.js';
import { StudyCard } from './study-card.js';

const DAY = 24 * 60 * 60 * 1000;

/** What the picker functions need to know. Without a topic the round mixes all of them. */
function selection(topicId) {
  return { words: deck.inTopic(topicId), progress: store.progress, levels: store.settings.levels };
}

function openRound(words, topicId) {
  store.setRound({ cards: words.map((word) => word.id), intervals: [], topicId });
  navigate('runde');
}

export function startRound(topicId = null) {
  openRound(pickRound(selection(topicId)), topicId);
}

/** A round with words that were chosen before, for example after a game. */
export function startRoundWith(words) {
  openRound(words, null);
}

export function renderRound() {
  const { cards, intervals, topicId } = store.round;
  if (cards.length === 0) return renderNothingDue(topicId);
  if (intervals.length === cards.length) return renderSummary();

  const word = deck.get(cards[intervals.length]);
  const card = new StudyCard(word, {
    onGraded: (progress) => saveGrade(word, progress),
    onKnown: () => replaceKnownWord(word),
  });
  handleKeysWith((event) => card.handleKey(event));
  return [renderProgressBar(), ...card.render()];
}

function saveGrade(word, progress) {
  store.setProgress(word.id, progress);
  store.setRound({ ...store.round, intervals: [...store.round.intervals, progress.interval] });
  showNextCard();
}

/** The learner knows the word already, so another new word takes its place in the round. */
function replaceKnownWord(word) {
  const { round } = store;
  store.setProgress(word.id, markKnown());
  const exclude = round.cards.map((id) => deck.get(id));
  const [replacement] = pickNewWords({ ...selection(round.topicId), count: 1, exclude });
  const cards = round.cards.flatMap((id) => {
    if (id !== word.id) return id;
    return replacement ? replacement.id : [];
  });
  store.setRound({ ...round, cards });
  showNextCard();
}

function showNextCard() {
  showCurrentView();
  document.querySelector('h1')?.focus({ preventScroll: true });
}

function renderProgressBar() {
  const { cards, intervals } = store.round;
  const segments = cards.map((id, position) => {
    const isDone = position < intervals.length;
    const isCurrent = position === intervals.length;
    return el('span', {
      class: isCurrent ? 'is-current' : null,
      'data-kind': isDone ? kindOf(deck.get(id)) : null,
    });
  });
  return el(
    'div',
    { class: 'round-header' },
    el(
      'button',
      {
        type: 'button',
        class: 'icon-button',
        'aria-label': 'Runde schließen',
        onclick: () => navigate('start'),
      },
      icon('x'),
    ),
    el(
      'div',
      {
        class: 'segments',
        role: 'img',
        'aria-label': `${intervals.length} von ${cards.length} Karten fertig`,
      },
      segments,
    ),
  );
}

function finishRound() {
  store.setRound(null);
  navigate('start');
}

function renderSummary() {
  const { cards, intervals, topicId } = store.round;
  const today = startOfDay(Date.now());
  const newToday = Object.values(store.progress).filter(
    (progress) => progress.started >= today,
  ).length;
  const items = cards.map((id, position) => {
    const word = deck.get(id);
    return el(
      'li',
      { 'data-kind': kindOf(word), style: `animation-delay: ${position * 70}ms` },
      el('b', { text: fullWord(word) }),
      el('span', { text: formatReturn(intervals[position]) }),
    );
  });
  return [
    el(
      'div',
      { class: 'round-end' },
      el('h1', { tabindex: -1, text: `${plural(cards.length, 'Wort ist', 'Wörter sind')} drin.` }),
      el('ul', {}, items),
      newToday >= NEW_WORDS_PER_DAY &&
        el('p', {
          text: `Heute waren das schon ${newToday} neue Wörter. Nach einer Pause bleibt mehr hängen.`,
        }),
    ),
    el(
      'div',
      { class: 'round-actions' },
      el(
        'button',
        { type: 'button', class: 'button', onclick: () => startRound(topicId) },
        'Noch eine Runde',
      ),
      el('button', { type: 'button', class: 'button quiet', onclick: finishRound }, 'Fertig'),
    ),
  ];
}

/** Shown when no card is due and there are no new words at the chosen levels. */
function renderNothingDue(topicId) {
  const started = pickAhead(selection(topicId));
  const daysLeft = started.length
    ? Math.max(1, Math.round((store.progress[started[0].id].due - startOfDay(Date.now())) / DAY))
    : null;
  return [
    el(
      'div',
      { class: 'round-end' },
      el('h1', { tabindex: -1, text: 'Hier ist alles geschafft.' }),
      el('p', {
        text: daysLeft
          ? `Das nächste Wort kommt ${formatReturn(daysLeft)} zurück.`
          : 'Wähl auf der Startseite ein weiteres Niveau dazu.',
      }),
    ),
    el(
      'div',
      { class: 'round-actions' },
      started.length > 0 &&
        el(
          'button',
          { type: 'button', class: 'button', onclick: () => openRound(started, topicId) },
          'Trotzdem üben',
        ),
      el('button', { type: 'button', class: 'button quiet', onclick: finishRound }, 'Zum Start'),
    ),
  ];
}
