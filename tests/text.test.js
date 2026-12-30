import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  checkAnswer,
  formatInterval,
  formatReturn,
  gapWord,
  searchKey,
  splitMarked,
} from '../js/text.js';

test('marked words are split from the rest of the sentence', () => {
  assert.deepEqual(splitMarked('Das *Band* läuft.'), [
    { text: 'Das ', marked: false },
    { text: 'Band', marked: true },
    { text: ' läuft.', marked: false },
  ]);
});

test('the longest marked part becomes the gap', () => {
  assert.equal(gapWord('Wir *treiben* das Projekt *voran*.'), 'treiben');
});

test('answers may differ in case and in the spelling of umlauts', () => {
  assert.equal(checkAnswer('förderband', 'Förderband'), 'right');
  assert.equal(checkAnswer(' Foerderband ', 'Förderband'), 'right');
  assert.equal(checkAnswer('auf den arm', 'auf den Arm'), 'right');
});

test('a typo is close, another word is wrong', () => {
  assert.equal(checkAnswer('Förderbant', 'Förderband'), 'close');
  assert.equal(checkAnswer('Laufband', 'Förderband'), 'wrong');
  assert.equal(checkAnswer('Zoll', 'Zoff'), 'wrong');
});

test('intervals are written the way people say them', () => {
  assert.deepEqual([0, 1, 3, 21, 90, 365].map(formatInterval), [
    '10 Min.',
    '1 Tag',
    '3 Tage',
    '3 Wochen',
    '3 Monate',
    '1 Jahr',
  ]);
  assert.deepEqual([0, 1, 3, 90].map(formatReturn), [
    'in 10 Min.',
    'morgen',
    'in 3 Tagen',
    'in 3 Monaten',
  ]);
});

test('search ignores accents and Arabic vowel signs', () => {
  assert.equal(searchKey('Übergabe'), 'ubergabe');
  assert.equal(searchKey('يُشفِّر'), searchKey('يشفر'));
  assert.equal(searchKey('أمر'), searchKey('امر'));
});
