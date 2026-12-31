/** Progress, settings and the current round. Everything is kept in the browser's local storage. */

import { LEVELS } from './config.js';

const STORAGE_KEY = 'wortschatz-b2-c2';
const RESUME_ROUND_FOR = 6 * 60 * 60 * 1000;
const APPEARANCES = ['light', 'dark', 'system'];

const DEFAULT_SETTINGS = {
  translation: 'en', // 'both', 'en' or 'ar'
  levels: LEVELS,
  readAloud: false,
  appearance: 'light', // one of APPEARANCES
  changedAt: 0,
  resetAt: 0,
};

/** Fills gaps with the defaults and drops values that no longer exist. */
export function completeSettings(saved) {
  // Settings that were never changed follow the current defaults.
  const settings = { ...DEFAULT_SETTINGS, ...(saved?.changedAt ? saved : {}) };
  settings.levels = settings.levels.filter((level) => LEVELS.includes(level));
  if (settings.levels.length === 0) settings.levels = LEVELS;
  if (!APPEARANCES.includes(settings.appearance)) settings.appearance = DEFAULT_SETTINGS.appearance;
  return settings;
}

/** Fires "review" (detail: word id), "settings" and "reset" so that other modules can react. */
class Store extends EventTarget {
  progress = {};
  settings = { ...DEFAULT_SETTINGS };
  round = null;
  records = {};

  load() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    } catch {
      // Storage can be blocked. The app then simply starts empty.
    }
    this.progress = saved.progress ?? {};
    this.settings = completeSettings(saved.settings);
    this.records = saved.records ?? {};
    const isRecent = saved.round && Date.now() - saved.round.changedAt < RESUME_ROUND_FOR;
    this.round = isRecent ? saved.round : null;
  }

  save() {
    const { progress, settings, round, records } = this;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ progress, settings, round, records }));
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

  /** Keeps the best score of a game. Returns true if this one is the new best. */
  saveRecord(gameId, score) {
    if (score <= (this.records[gameId] ?? 0)) return false;
    this.records[gameId] = score;
    this.save();
    return true;
  }

  changeSettings(changes) {
    this.settings = { ...this.settings, ...changes, changedAt: Date.now() };
    this.save();
    this.dispatchEvent(new Event('settings'));
  }

  reset() {
    this.progress = {};
    this.records = {};
    this.round = null;
    this.changeSettings({ resetAt: Date.now() });
    this.dispatchEvent(new Event('reset'));
  }
}

export const store = new Store();
