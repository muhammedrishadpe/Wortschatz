import { CARDS_PER_ROUND, TOPICS } from '../config.js';
import { fullWord, kindOf } from '../deck.js';
import { el, icon, shape } from '../dom.js';
import { Grade, LAST_STAGE, review } from '../scheduler.js';
import { speak } from '../speech.js';
import { store } from '../store.js';
import { checkAnswer, formatInterval, gapWord, splitMarked, withBreaks } from '../text.js';
import {
  colourPanel,
  markedSentence,
  paperPanel,
  picture,
  showsArabic,
  showsEnglish,
  translations,
  wordSize,
} from './card.js';

const ARTICLES = ['der', 'die', 'das'];

const GRADES = [
  { grade: Grade.AGAIN, label: 'Nochmal' },
  { grade: Grade.HARD, label: 'Schwer' },
  { grade: Grade.GOOD, label: 'Gut' },
  { grade: Grade.EASY, label: 'Leicht' },
];

const topicName = (word) => TOPICS.find((topic) => topic.id === word.topic).name;

/**
 * One card of a round. How it asks depends on the stage the word has reached:
 *   1 Erkennen   German word is shown, the learner recalls the meaning
 *   2 Erinnern   translation is shown, the learner recalls the German word
 *   3 Anwenden   the learner types the missing word into a sentence
 * After the answer the card turns and the learner grades the result.
 */
export class StudyCard {
  constructor(word, { onGraded, onKnown }) {
    this.word = word;
    this.onGraded = onGraded;
    this.onKnown = onKnown;
    this.kind = kindOf(word);
    this.isNoun = word.type === 'noun';
    this.progress = store.progress[word.id];
    this.stage = Math.min((this.progress?.stage ?? 0) + 1, LAST_STAGE);
    this.solution = gapWord(word.example);
    this.wrongAnswers = 0;
    this.isTurned = false;
    this.isFinished = false;
  }

  render() {
    this.front = el('div', { class: 'side front' }, this.renderHeader(), this.renderQuestion());
    this.back = el('div', { class: 'side back', inert: true });
    this.card = el(
      'div',
      { class: 'card', 'data-kind': this.kind },
      el('div', { class: 'card-turner' }, this.front, this.back),
    );
    this.controls = el('div', { class: 'controls' }, this.renderAnswerControls());
    this.status = el('p', { class: 'visually-hidden', role: 'status' });
    return [this.card, this.controls, this.status];
  }

  // Front of the card

  renderHeader() {
    return el(
      'div',
      { class: 'card-header' },
      el('span', { text: topicName(this.word) }),
      el('span', { class: 'card-level' }, this.word.level, this.renderStage()),
    );
  }

  /** Three dots, one for each stage. */
  renderStage() {
    const dots = [1, 2, 3].map((stage) => el('i', { class: stage <= this.stage ? 'is-on' : null }));
    return el(
      'span',
      { class: 'stage-dots', role: 'img', 'aria-label': `Stufe ${this.stage} von ${LAST_STAGE}` },
      dots,
    );
  }

  renderQuestion() {
    if (this.stage === 1) return this.renderRecognise();
    if (this.stage === 2) return this.renderRecall();
    return this.renderGapSentence();
  }

  renderRecognise() {
    const text = withBreaks(this.word);
    const question = this.word.type === 'verb' ? 'Was bedeutet das Verb?' : 'Was bedeutet es?';
    const content = el(
      'div',
      { class: 'question' },
      el('h1', { class: `word ${wordSize(text)}`, tabindex: -1, text }),
      this.word.sense && el('p', { class: 'sense', text: `(${this.word.sense})` }),
      el('p', { class: 'prompt', text: `${question} ${this.instruction()}` }),
    );
    const buttons = [this.renderHintButton(content, () => markedSentence(this.word.example))];
    if (!this.progress) {
      buttons.push(
        el('button', { type: 'button', onclick: () => this.skipKnown() }, 'Kenne ich schon'),
      );
    }
    return [content, el('div', { class: 'hint-buttons' }, buttons)];
  }

  renderRecall() {
    const { en, ar, word } = this.word;
    const content = el(
      'div',
      { class: 'question' },
      showsEnglish() &&
        el('p', {
          class: `word ${en.length > 24 ? 'size-small' : 'size-medium'}`,
          lang: 'en',
          text: en,
        }),
      showsArabic() &&
        el('p', {
          class: `word ${ar.length > 26 ? 'size-small' : 'size-medium'}`,
          lang: 'ar',
          dir: 'rtl',
          text: ar,
        }),
      el('p', { class: 'first-letter', text: `${word[0]} …………` }),
      el('h1', {
        class: 'prompt',
        tabindex: -1,
        text: `Wie heißt das auf Deutsch? ${this.instruction()}`,
      }),
    );
    const hint = this.renderHintButton(content, () => this.sentenceWithGap());
    return [content, el('div', { class: 'hint-buttons' }, hint)];
  }

  renderGapSentence() {
    return [
      picture(this.word),
      el('h1', { class: 'gap-sentence', tabindex: -1 }, this.sentenceWithGap()),
      translations(this.word),
    ];
  }

  instruction() {
    return this.isNoun ? 'Sag es laut und wähl den Artikel.' : 'Sag es laut.';
  }

  /** Shows the picture as a hint, or a sentence if the word has no picture. */
  renderHintButton(content, renderSentence) {
    const label = this.word.icon ? 'Bild als Tipp' : 'Satz als Tipp';
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', () => {
      content.prepend(
        this.word.icon
          ? icon(this.word.icon, 'picture')
          : el('p', { class: 'hint-sentence' }, renderSentence()),
      );
      button.disabled = true;
    });
    return button;
  }

  sentenceWithGap() {
    let hasGap = false;
    return splitMarked(this.word.example).map(({ text, marked }) => {
      if (!marked) return text;
      if (hasGap || text !== this.solution) return el('strong', { text });
      hasGap = true;
      return el('span', { class: 'gap', text: `${text[0]} …………` });
    });
  }

  // Controls below the card

  renderAnswerControls() {
    if (this.stage === LAST_STAGE) return this.renderAnswerForm();
    if (this.isNoun) return this.renderArticleButtons();
    return el(
      'div',
      { class: 'choices' },
      el(
        'button',
        { type: 'button', 'data-kind': this.kind, onclick: () => this.turnWithoutAnswer() },
        'Umdrehen',
      ),
    );
  }

  renderArticleButtons() {
    const buttons = ARTICLES.map((article) =>
      el(
        'button',
        { type: 'button', 'data-kind': article, onclick: () => this.answerArticle(article) },
        shape(article),
        article,
      ),
    );
    return el('div', { class: 'choices', role: 'group', 'aria-label': 'Artikel wählen' }, buttons);
  }

  renderAnswerForm() {
    this.message = el('label', { for: 'answer', role: 'status', text: 'Welches Wort fehlt?' });
    this.input = el('input', {
      id: 'answer',
      type: 'text',
      placeholder: 'Wort eintippen',
      autocomplete: 'off',
      autocapitalize: 'none',
      spellcheck: 'false',
      enterkeyhint: 'done',
    });
    const giveUp = () => this.turn(`Es heißt: ${this.solution}`);
    const submit = (event) => {
      event.preventDefault();
      this.answerGap();
    };
    return el(
      'form',
      { class: 'answer-form', onsubmit: submit },
      this.message,
      this.input,
      el(
        'div',
        { class: 'button-row' },
        el('button', { type: 'button', class: 'button quiet', onclick: giveUp }, 'Auflösen'),
        el('button', { type: 'submit', class: 'button' }, 'Prüfen'),
      ),
    );
  }

  renderGradeButtons() {
    const buttons = GRADES.map(({ grade, label }) => {
      const { interval } = review(this.progress, grade);
      return el(
        'button',
        { type: 'button', onclick: () => this.grade(grade) },
        label,
        el('small', { text: formatInterval(interval) }),
      );
    });
    const question = 'Wie gut wusstest du es?';
    const isBeginner = Object.keys(store.progress).length < CARDS_PER_ROUND;
    return [
      isBeginner && el('p', { class: 'grade-question', text: question }),
      el('div', { class: 'choices', role: 'group', 'aria-label': question }, buttons),
    ];
  }

  // Answers

  answerArticle(article) {
    const isRight = article === this.word.article || article === this.word.secondArticle;
    this.turn(isRight ? `Richtig: ${article}` : `Es heißt: ${this.word.article}`);
  }

  turnWithoutAnswer() {
    this.turn(this.word.type === 'verb' ? 'Verb' : this.word.wordClass);
  }

  /** Two attempts: after the first mistake there is a hint, after the second the solution. */
  answerGap() {
    if (this.input.value.trim() === '') {
      this.input.focus();
      return;
    }
    const result = checkAnswer(this.input.value, this.solution);
    if (result === 'right') {
      this.turn(`Richtig: ${this.isNoun ? fullWord(this.word) : this.solution}`);
      return;
    }
    this.wrongAnswers += 1;
    if (this.wrongAnswers === 2) {
      this.turn(`Es heißt: ${this.solution}`);
      return;
    }
    const start = this.solution.slice(0, Math.max(2, Math.ceil(this.solution.length / 3)));
    this.message.textContent =
      result === 'close'
        ? 'Fast. Schau noch mal auf die Schreibweise.'
        : `Noch nicht. Es beginnt mit „${start}“.`;
    this.input.select();
  }

  turn(verdict) {
    if (this.isTurned) return;
    this.isTurned = true;
    this.back.replaceChildren(colourPanel(this.word, verdict), paperPanel(this.word));
    this.back.inert = false;
    this.front.inert = true;
    this.card.classList.add('is-turned');
    this.controls.replaceChildren(...this.renderGradeButtons().filter(Boolean));
    this.status.textContent = verdict;
    if (store.settings.readAloud) speak(fullWord(this.word));
  }

  grade(grade) {
    this.finish(() => this.onGraded(review(this.progress, grade)));
  }

  skipKnown() {
    this.finish(() => this.onKnown());
  }

  /** Lets the card slide away before the next one appears. */
  finish(callback) {
    if (this.isFinished) return;
    this.isFinished = true;
    this.card.classList.add('is-leaving');
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(callback, isCalm ? 0 : 200);
  }

  /** Keys 1 to 4 press the buttons in order. Space and Enter turn a card with a single button. */
  handleKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('input')) return;
    const buttons = [...this.controls.querySelectorAll('.choices button')];
    if (buttons.length === 1) {
      if ([' ', 'Enter'].includes(event.key) && !event.target.closest?.('button, a')) {
        event.preventDefault();
        buttons[0].click();
      }
      return;
    }
    buttons[Number(event.key) - 1]?.click();
  }
}
