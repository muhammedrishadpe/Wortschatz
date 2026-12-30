import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Grade, isDue, markKnown, review, startOfDay } from '../js/scheduler.js';

const NOW = new Date(2027, 2, 10, 18, 30).getTime();
const MINUTE = 60 * 1000;

test('a new card comes back after ten minutes, 1, 3 or 7 days', () => {
  const intervals = Object.values(Grade).map((grade) => review(undefined, grade, NOW).interval);
  assert.deepEqual(intervals, [0, 1, 3, 7]);
});

test('"again" repeats the card after ten minutes and goes back one stage', () => {
  const progress = { ...review(undefined, Grade.GOOD, NOW), stage: 2 };
  const next = review(progress, Grade.AGAIN, NOW);
  assert.equal(next.due, NOW + 10 * MINUTE);
  assert.equal(next.stage, 1);
});

test('intervals grow with every good review', () => {
  let progress;
  const intervals = [];
  for (let i = 0; i < 4; i++) {
    progress = review(progress, Grade.GOOD, NOW);
    intervals.push(progress.interval);
  }
  assert.deepEqual(intervals, [3, 8, 20, 50]);
});

test('no interval is longer than a year', () => {
  const progress = { ...review(undefined, Grade.EASY, NOW), interval: 300 };
  assert.equal(review(progress, Grade.EASY, NOW).interval, 365);
});

test('a harder grade never gives a longer interval than an easier one', () => {
  for (const interval of [0, 1, 3, 10, 60]) {
    const progress = { ...review(undefined, Grade.GOOD, NOW), interval, ease: 1.3 };
    const next = Object.values(Grade).map((grade) => review(progress, grade, NOW).interval);
    assert.deepEqual(
      next,
      [...next].sort((a, b) => a - b),
    );
  }
});

test('the stage stays between 0 and 3', () => {
  const lowest = review(undefined, Grade.AGAIN, NOW);
  const highest = review({ ...lowest, stage: 3 }, Grade.EASY, NOW);
  assert.equal(lowest.stage, 0);
  assert.equal(highest.stage, 3);
});

test('a card is due at the start of the day, not at the hour of the last review', () => {
  const { due } = review(undefined, Grade.HARD, NOW);
  assert.equal(due, new Date(2027, 2, 11).getTime());
});

test('days are counted correctly when the clocks change', () => {
  const beforeChange = new Date(2027, 2, 27, 12).getTime();
  assert.equal(startOfDay(beforeChange, 2), new Date(2027, 2, 29).getTime());
});

test('a review does not change the old progress', () => {
  const progress = Object.freeze(review(undefined, Grade.GOOD, NOW));
  assert.doesNotThrow(() => review(progress, Grade.GOOD, NOW));
});

test('known words skip the stages and come back later', () => {
  const progress = markKnown(NOW);
  assert.equal(progress.stage, 3);
  assert.equal(progress.interval, 60);
  assert.equal(isDue(progress, NOW), false);
});

test('a word without progress is not due', () => {
  assert.equal(isDue(undefined, NOW), false);
});
