/** Questions for the quick games. Nothing here touches the page, so all of it can be tested. */

import { fullWord } from './deck.js';

export const PAIRS_PER_BOARD = 5;
const ANSWERS_PER_GAP = 4;

export function shuffle(items) {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(Math.random() * (last + 1));
    [result[last], result[other]] = [result[other], result[last]];
  }
  return result;
}

const pickOne = (items) => items[Math.floor(Math.random() * items.length)];

function meanings(word) {
  const english = word.en.toLowerCase().replace(/\([^)]*\)/g, '');
  return [word.word, ...(word.synonyms ?? []), ...english.split(/[,;]/).map((part) => part.trim())];
}

/** Two words are too close for one question when both could be the right answer. */
export function areSimilar(word, other) {
  const known = new Set(meanings(word));
  return meanings(other).some((meaning) => known.has(meaning));
}

export const hasClearArticle = (word) =>
  word.type === 'noun' && !word.secondArticle && !word.pluralOnly && !word.word.includes(' ');

export const hasSynonyms = (word) => word.synonyms?.length > 0;

/** Takes words in random order and leaves out every word that is similar to an earlier one. */
function pickDistinct(words, count, chosen = []) {
  const result = [...chosen];
  for (const word of shuffle(words)) {
    if (result.length === count) break;
    if (!result.some((other) => areSimilar(word, other))) result.push(word);
  }
  return result;
}

/** A sentence with a gap and four words of the same type to choose from. */
export function gapQuestion(words, word) {
  const sameType = words.filter((other) => other.type === word.type);
  const answers = pickDistinct(sameType, ANSWERS_PER_GAP, [word]);
  return { word, answers: shuffle(answers) };
}

/** Words on the left, one synonym of each on the right. */
export function pairBoard(words) {
  const chosen = pickDistinct(words.filter(hasSynonyms), PAIRS_PER_BOARD);
  const pairs = chosen.map((word) => ({ word, synonym: pickOne(word.synonyms) }));
  return {
    left: pairs.map(({ word }) => ({ id: word.id, text: fullWord(word) })),
    right: shuffle(pairs.map(({ word, synonym }) => ({ id: word.id, text: synonym }))),
  };
}
