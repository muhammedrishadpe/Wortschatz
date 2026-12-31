import { searchKey } from './text.js';

/** All words of the app. They are loaded from data/words.json. */
class Deck {
  words = [];
  #byId = new Map();

  load(words) {
    this.words = words.map((word) => ({
      ...word,
      searchKey: searchKey(
        [fullWord(word), word.en, word.ar, word.plural, word.forms, word.synonyms?.join(' ')].join(
          ' ',
        ),
      ),
    }));
    this.#byId = new Map(this.words.map((word) => [word.id, word]));
  }

  get(id) {
    return this.#byId.get(id);
  }

  inTopic(topicId) {
    return topicId ? this.words.filter((word) => word.topic === topicId) : this.words;
  }
}

export const deck = new Deck();

/** "die Schleife" for nouns, "ausführen" for everything else. */
export function fullWord(word) {
  return word.article ? `${word.article} ${word.word}` : word.word;
}

/** Decides about colour and shape of a card: der, die, das, verb or other. */
export function kindOf(word) {
  return word.type === 'noun' ? word.article : word.type;
}

/** The line below the word: plural or verb forms, and a note for colloquial words. */
export function grammarOf(word) {
  const parts = [];
  if (word.type === 'noun') {
    if (word.pluralOnly) parts.push('nur im Plural');
    else parts.push(word.plural ? `Plural: die ${word.plural}` : 'Plural nicht üblich');
  } else if (word.type === 'verb') {
    parts.push(word.forms);
    if (word.separable !== undefined) parts.push(word.separable ? 'trennbar' : 'untrennbar');
  }
  if (word.colloquial) parts.push('umgangssprachlich');
  return parts.join(' · ');
}
