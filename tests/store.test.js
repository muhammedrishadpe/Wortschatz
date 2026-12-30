import assert from 'node:assert/strict';
import { test } from 'node:test';

import { completeSettings } from '../js/store.js';

test('missing settings get the default value', () => {
  const settings = completeSettings({ translation: 'ar' });
  assert.equal(settings.translation, 'ar');
  assert.equal(settings.appearance, 'light');
  assert.deepEqual(settings.levels, ['B2', 'C1', 'C2']);
});

test('levels that no longer exist are dropped', () => {
  assert.deepEqual(completeSettings({ levels: ['B1', 'C1'] }).levels, ['C1']);
  assert.deepEqual(completeSettings({ levels: ['B1'] }).levels, ['B2', 'C1', 'C2']);
});

test('an unknown appearance becomes light', () => {
  assert.equal(completeSettings({ appearance: 'auto' }).appearance, 'light');
  assert.equal(completeSettings({ appearance: 'dark' }).appearance, 'dark');
  assert.equal(completeSettings({ appearance: 'system' }).appearance, 'system');
});
