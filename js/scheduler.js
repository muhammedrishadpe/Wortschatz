/**
 * Spaced repetition, a small variant of the SM-2 algorithm.
 *
 * Progress of one card:
 *   stage     how many of the three stages are done (0 to 3)
 *   ease      growth factor for the interval
 *   interval  days until the next review, 0 means "again in ten minutes"
 *   due       time of the next review (ms)
 *   reviewed  time of the last review (ms)
 *   started   time of the first review (ms)
 */

const RETRY_AFTER = 10 * 60 * 1000;
const MIN_EASE = 1.3;
const MAX_EASE = 3;
const MAX_INTERVAL = 365;
const KNOWN_INTERVAL = 60;

export const LAST_STAGE = 3;

export const Grade = Object.freeze({ AGAIN: 0, HARD: 1, GOOD: 2, EASY: 3 });

/** Midnight (local time) of the day that is `days` after `now`. */
export function startOfDay(now, days = 0) {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

function newProgress(now) {
  return { stage: 0, ease: 2.5, interval: 0, due: now, reviewed: now, started: now };
}

function nextInterval({ interval, ease }, grade) {
  const isShort = interval < 1;
  switch (grade) {
    case Grade.HARD:
      return isShort ? 1 : Math.max(interval + 1, Math.round(interval * 1.2));
    case Grade.GOOD:
      return isShort ? 3 : Math.max(interval + 2, Math.round(interval * ease));
    case Grade.EASY:
      return isShort ? 7 : Math.max(interval + 4, Math.round(interval * ease * 1.3));
    default:
      return 0;
  }
}

const EASE_CHANGE = {
  [Grade.AGAIN]: -0.2,
  [Grade.HARD]: -0.15,
  [Grade.GOOD]: 0,
  [Grade.EASY]: 0.15,
};
const STAGE_CHANGE = { [Grade.AGAIN]: -1, [Grade.HARD]: 0, [Grade.GOOD]: 1, [Grade.EASY]: 1 };

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Returns the progress after a review. The object passed in stays unchanged. */
export function review(progress, grade, now = Date.now()) {
  const current = progress ?? newProgress(now);
  const interval = Math.min(nextInterval(current, grade), MAX_INTERVAL);
  const ease = clamp(current.ease + EASE_CHANGE[grade], MIN_EASE, MAX_EASE);

  return {
    ...current,
    stage: clamp(current.stage + STAGE_CHANGE[grade], 0, LAST_STAGE),
    ease: Math.round(ease * 100) / 100,
    interval,
    due: interval === 0 ? now + RETRY_AFTER : startOfDay(now, interval),
    reviewed: now,
  };
}

/** For words the learner already knows: skip the stages and ask again in two months. */
export function markKnown(now = Date.now()) {
  return {
    ...newProgress(now),
    stage: LAST_STAGE,
    interval: KNOWN_INTERVAL,
    due: startOfDay(now, KNOWN_INTERVAL),
  };
}

export function isDue(progress, now = Date.now()) {
  return progress !== undefined && progress.due <= now;
}
