import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LEVELS, TOPICS } from '../js/config.js';
import { gapWord } from '../js/text.js';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const words = readJson('../data/words.json');
const icons = readJson('../data/icons.json');

/** Lists the ids of all words that break a rule, so that a failing test names them. */
const breaking = (rule) => words.filter((word) => !rule(word)).map((word) => word.id);

test('every word has a unique id', () => {
  const ids = words.map((word) => word.id);
  const repeated = ids.filter((id, position) => ids.indexOf(id) !== position);
  assert.deepEqual(repeated, []);
});

test('no word is listed twice with the same meaning', () => {
  const entries = words.map((word) => `${word.article ?? ''} ${word.word}: ${word.en}`);
  const repeated = entries.filter((entry, position) => entries.indexOf(entry) !== position);
  assert.deepEqual(repeated, []);
});

test('topic and level are known', () => {
  const topics = TOPICS.map((topic) => topic.id);
  assert.deepEqual(
    breaking((word) => topics.includes(word.topic) && LEVELS.includes(word.level)),
    [],
  );
});

test('every word has a translation and an example in both languages', () => {
  const fields = ['word', 'en', 'ar', 'example', 'exampleEn'];
  assert.deepEqual(
    breaking((word) => fields.every((field) => word[field]?.trim())),
    [],
  );
});

test('nouns have an article, verbs have forms, other words have a word class', () => {
  const rules = {
    noun: (word) => ['der', 'die', 'das'].includes(word.article),
    verb: (word) => / (hat|ist) /.test(word.forms),
    other: (word) => Boolean(word.wordClass),
  };
  assert.deepEqual(
    breaking((word) => rules[word.type]?.(word)),
    [],
  );
});

test('every example marks the word that is asked for', () => {
  assert.deepEqual(
    breaking((word) => word.example.split('*').length % 2 === 1 && gapWord(word.example) !== ''),
    [],
  );
});

test('line breaks do not change the spelling', () => {
  assert.deepEqual(
    breaking((word) => !word.split || word.split.replaceAll('|', '') === word.word),
    [],
  );
});

test('every icon exists', () => {
  const used = [...words, ...TOPICS].map((entry) => entry.icon).filter(Boolean);
  assert.deepEqual(
    used.filter((name) => !icons[name]),
    [],
  );
});

test('every word has a recording', () => {
  const hasRecording = ({ id }) => existsSync(new URL(`../data/audio/${id}.mp3`, import.meta.url));
  assert.deepEqual(
    words.filter((word) => !hasRecording(word)).map(({ id }) => id),
    [],
  );
});

test('synonyms are listed once and differ from the word', () => {
  for (const { id, word, synonyms = [] } of words) {
    assert.equal(new Set(synonyms).size, synonyms.length, id);
    assert.ok(!synonyms.includes(word), id);
  }
});
