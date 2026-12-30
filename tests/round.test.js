import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickAhead, pickNewWords, pickRound } from '../js/round.js';

const NOW = Date.now();
const LEVELS = ['B2', 'C1', 'C2'];

const word = (id, changes) => ({ id, word: id, topic: 'programming', level: 'B2', ...changes });
const due = (minutes) => ({ due: NOW + minutes * 60 * 1000 });
const ids = (words) => words.map(({ id }) => id);

test('due cards come first, the longest waiting one at the top', () => {
  const words = [word('new'), word('later'), word('earlier')];
  const progress = { later: due(-1), earlier: due(-60) };
  const round = pickRound({ words, progress, levels: LEVELS, now: NOW });
  assert.deepEqual(ids(round), ['earlier', 'later', 'new']);
});

test('a round has at most five cards', () => {
  const words = Array.from({ length: 12 }, (_, i) => word(`word-${i}`));
  const progress = Object.fromEntries(words.slice(0, 7).map(({ id }) => [id, due(-5)]));
  assert.equal(pickRound({ words, progress, levels: LEVELS, now: NOW }).length, 5);
});

test('cards that are not due stay out of the round', () => {
  const words = [word('tomorrow')];
  const progress = { tomorrow: due(24 * 60) };
  assert.deepEqual(pickRound({ words, progress, levels: LEVELS, now: NOW }), []);
  assert.deepEqual(ids(pickAhead({ words, progress })), ['tomorrow']);
});

test('new words come from different topics', () => {
  const words = [
    word('a1'),
    word('a2'),
    word('b1', { topic: 'politics' }),
    word('b2', { topic: 'politics' }),
    word('c1', { topic: 'colloquial' }),
  ];
  const picked = pickNewWords({ words, progress: {}, levels: LEVELS, count: 3 });
  assert.equal(new Set(picked.map(({ topic }) => topic)).size, 3);
});

test('new words respect the chosen levels', () => {
  const words = [word('b2'), word('c1', { level: 'C1' })];
  const picked = pickNewWords({ words, progress: {}, levels: ['C1'], count: 5 });
  assert.deepEqual(ids(picked), ['c1']);
});

test('two words with the same spelling never share a round', () => {
  const words = [
    word('umfahren-1', { word: 'umfahren' }),
    word('umfahren-2', { word: 'umfahren' }),
  ];
  const picked = pickNewWords({ words, progress: {}, levels: LEVELS, count: 5 });
  assert.equal(picked.length, 1);
});
