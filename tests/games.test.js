import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { areSimilar, gapQuestion, hasClearArticle, pairBoard, shuffle } from '../js/games.js';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url), 'utf8'));
const byId = (id) => words.find((word) => word.id === id);

test('shuffle keeps every item', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test('words with a shared synonym are similar', () => {
  assert.equal(areSimilar(byId('verschwenden'), byId('vergeuden')), true);
  assert.equal(areSimilar(byId('verschwenden'), byId('die-demut')), false);
});

test('a gap question has four different answers with one solution', () => {
  for (const word of words) {
    const { answers } = gapQuestion(words, word);
    assert.equal(new Set(answers).size, 4);
    assert.ok(answers.includes(word));
    const others = answers.filter((answer) => answer !== word);
    assert.ok(others.every((other) => other.type === word.type && !areSimilar(other, word)));
  }
});

test('every synonym on a board belongs to exactly one word', () => {
  for (let round = 0; round < 300; round += 1) {
    const { left, right } = pairBoard(words);
    assert.equal(left.length, 5);
    for (const { id, text } of right) {
      const matches = left.filter((item) => byId(item.id).synonyms.includes(text));
      assert.deepEqual(
        matches.map((match) => match.id),
        [id],
      );
    }
  }
});

test('the article game only uses nouns with one article', () => {
  const nouns = words.filter(hasClearArticle);
  assert.ok(nouns.length > 500);
  assert.ok(nouns.every((word) => ['der', 'die', 'das'].includes(word.article)));
});
