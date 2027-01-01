import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const page = readFileSync(new URL('index.html', root), 'utf8');

test('the page loads every script in advance', () => {
  const scripts = ['js/', 'js/views/'].flatMap((folder) =>
    readdirSync(new URL(folder, root))
      .filter((file) => file.endsWith('.js'))
      .map((file) => folder + file),
  );
  const missing = scripts.filter((script) => !page.includes(`modulepreload" href="${script}"`));
  assert.deepEqual(missing, []);
});
