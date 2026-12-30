/** Progress, settings and the current round. Everything is kept in the browser's local storage. */

import { LEVELS } from './config.js';

const STORAGE_KEY = 'wortschatz-b2-c2';
const RESUME_ROUND_FOR = 6 * 60 * 60 * 1000;

const DEFAULT_SETTINGS = {
  translation: 'both', // 'both', 'en' or 'ar'
  levels: LEVELS,
  readAloud: false,
  appearance: 'auto', // 'auto', 'light' or 'dark'
  changedAt: 0,
  resetAt: 0,
};

/** Fills gaps with the defaults and drops levels that no longer exist. */
export function completeSettings(saved) {
  const settings = { ...DEFAULT_SETTINGS, ...saved };
  const levels = settings.levels.filter((level) => LEVELS.includes(level));
  return { ...settings, levels: levels.length > 0 ? levels : LEVELS };
}

/** Fires "review" (detail: word id), "settings" and "reset" so that other modules can react. */
class Store extends EventTarget {
  progress = {};
  settings = { ...DEFAULT_SETTINGS };
  round = null;

  load() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    } catch {
      // Storage can be blocked. The app then simply starts empty.
    }
    this.progress = saved.progress ?? {};
    this.settings = completeSettings(saved.settings);
    const isRecent = saved.round && Date.now() - saved.round.changedAt < RESUME_ROUND_FOR;
    this.round = isRecent ? saved.round : null;
  }

  save() {
    const { progress, settings, round } = this;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, settings, round }));
    } catch {
      // Storage is full or blocked. Learning still works until the page is closed.
    }
  }

  setProgress(wordId, progress) {
    this.progress[wordId] = progress;
    this.save();
    this.dispatchEvent(new CustomEvent('review', { detail: wordId }));
  }

  setRound(round) {
    this.round = round && { ...round, changedAt: Date.now() };
    this.save();
  }

  changeSettings(changes) {
    this.settings = { ...this.settings, ...changes, changedAt: Date.now() };
    this.save();
    this.dispatchEvent(new Event('settings'));
  }

  reset() {
    this.progress = {};
    this.round = null;
    this.changeSettings({ resetAt: Date.now() });
    this.dispatchEvent(new Event('reset'));
  }
}

export const store = new Store();
