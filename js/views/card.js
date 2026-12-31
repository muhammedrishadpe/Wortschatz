/** Parts of a flashcard that are used both in a round and in the word list. */

import { fullWord, grammarOf, kindOf } from '../deck.js';
import { el, icon, shape } from '../dom.js';
import { canSpeak, speak } from '../speech.js';
import { store } from '../store.js';
import { splitMarked, withBreaks } from '../text.js';

const LONG_TRANSLATION = 44;

export const showsEnglish = () => store.settings.translation !== 'ar';
export const showsArabic = () => store.settings.translation !== 'en';

/** Longer words get a smaller font so that they fit on one or two lines. */
export function wordSize(text) {
  const longestPart = Math.max(...text.split(/[\s\u00ad]/).map((part) => part.length));
  if (longestPart > 17 || text.length > 34) return 'size-small';
  if (longestPart > 13 || text.length > 22) return 'size-medium';
  return 'size-large';
}

export function markedSentence(sentence) {
  return splitMarked(sentence).map(({ text, marked }) => (marked ? el('strong', { text }) : text));
}

export function picture(word, className = '') {
  return word.icon
    ? icon(word.icon, `picture ${className}`)
    : shape(kindOf(word), `picture ${className}`);
}

export function speakButton(word) {
  if (!canSpeak()) return null;
  const button = el(
    'button',
    { type: 'button', class: 'icon-button', 'aria-label': 'Wort anhören' },
    icon('volume'),
  );
  button.addEventListener('click', async () => {
    button.classList.add('is-speaking');
    await speak(word);
    button.classList.remove('is-speaking');
  });
  return button;
}

export function translations(word, { withLabels = false } = {}) {
  const isLong = word.en.length + word.ar.length > LONG_TRANSLATION;
  return el(
    'div',
    { class: `translations ${isLong ? 'is-long' : ''}` },
    showsEnglish() &&
      el(
        'div',
        {},
        withLabels && el('h3', { text: 'Englisch' }),
        el('p', { lang: 'en', text: word.en }),
      ),
    showsArabic() &&
      el(
        'div',
        { class: 'arabic' },
        withLabels && el('h3', { text: 'Arabisch' }),
        el('p', { lang: 'ar', dir: 'rtl', text: word.ar }),
      ),
  );
}

/** Coloured part of the answer: verdict, picture, word and grammar. */
export function colourPanel(word, verdict, ...buttons) {
  const text = word.article ? `${word.article} ${withBreaks(word)}` : withBreaks(word);
  const grammar = [grammarOf(word), word.sense && `(${word.sense})`].filter(Boolean).join(' ');
  return el(
    'div',
    { class: 'colour-panel' },
    el(
      'div',
      { class: 'verdict' },
      el('span', { text: verdict }),
      el('div', { class: 'button-row' }, speakButton(word), buttons),
    ),
    picture(word),
    el(
      'div',
      {},
      el('p', { class: `word ${wordSize(text)}`, text }),
      grammar && el('p', { class: 'grammar', text: grammar }),
    ),
  );
}

/** White part of the answer: translations, example sentence and note. */
export function paperPanel(word, ...extra) {
  return el(
    'div',
    { class: 'paper-panel' },
    translations(word, { withLabels: true }),
    el(
      'div',
      {},
      el('p', { class: 'example' }, markedSentence(word.example)),
      showsEnglish() && el('p', { class: 'example-translation', lang: 'en', text: word.exampleEn }),
    ),
    word.synonyms &&
      el('p', { class: 'synonyms' }, el('b', { text: 'Synonym: ' }), word.synonyms.join(', ')),
    word.note && el('p', { class: 'hint', text: word.note }),
    extra,
  );
}
