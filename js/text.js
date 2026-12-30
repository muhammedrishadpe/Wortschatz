/** Text helpers. Marked words in example sentences are written as *word*. */

const SOFT_HYPHEN = '\u00ad';

/** "Das *Band* läuft." becomes [{ text: 'Das ' }, { text: 'Band', marked: true }, { text: ' läuft.' }] */
export function splitMarked(sentence) {
  return sentence
    .split('*')
    .map((text, index) => ({ text, marked: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}

/** The part of the sentence the learner has to type in stage 3: the longest marked one. */
export function gapWord(sentence) {
  return splitMarked(sentence)
    .filter((part) => part.marked)
    .reduce((longest, { text }) => (text.length > longest.length ? text : longest), '');
}

/** Lets long compounds wrap at a sensible place: "Schnitt|stelle". */
export function withBreaks(word) {
  return word.split ? word.split.replaceAll('|', SOFT_HYPHEN) : word.word;
}

/** Ignores case, punctuation and the spelling of umlauts (ä or ae). */
function normalise(answer) {
  return answer
    .toLowerCase()
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Levenshtein distance: how many letters have to change to turn a into b. */
export function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const replace = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, replace);
    }
    previous = current;
  }
  return previous[b.length];
}

/** Compares a typed answer with the solution: 'right', 'close' (a typo) or 'wrong'. */
export function checkAnswer(answer, solution) {
  const typed = normalise(answer);
  const expected = normalise(solution);
  if (typed === expected) return 'right';
  const allowedTypos = expected.length > 6 ? 2 : 1;
  return editDistance(typed, expected) <= allowedTypos ? 'close' : 'wrong';
}

/** Makes search independent of case, accents, Arabic vowel signs and the different alif forms. */
export function searchKey(text) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replaceAll('ى', 'ي')
    .toLowerCase();
}

export const formatNumber = (number) => number.toLocaleString('de-DE');

export function plural(number, one, many) {
  return `${formatNumber(number)} ${number === 1 ? one : many}`;
}

/** Label for the grade buttons, for example "10 Min.", "3 Tage" or "2 Wochen". */
export function formatInterval(days) {
  if (days === 0) return '10 Min.';
  if (days < 14) return plural(days, 'Tag', 'Tage');
  if (days < 60) return plural(Math.round(days / 7), 'Woche', 'Wochen');
  if (days < 350) return plural(Math.round(days / 30), 'Monat', 'Monate');
  return '1 Jahr';
}

/** Tells when a card comes back, for example "morgen" or "in 3 Tagen". */
export function formatReturn(days) {
  if (days === 1) return 'morgen';
  return `in ${formatInterval(days).replace(/(Tage|Monate)$/, '$1n')}`;
}
