import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { countAt, lean } from '../js/motion.js';
import { sharedTools, toolName } from '../js/filter.js';
import { PROJECTS, PROJECT_COUNT } from '../site/data.mjs';

test('counter starts and ends on the exact figures and stays between them', () => {
  assert.equal(countAt(0, 12, 0), 0);
  assert.equal(countAt(0, 12, 1), 12);
  assert.equal(countAt(12, 3, 1), 3);
  assert.equal(countAt(0, 12, 7), 12);
  for (let t = 0; t <= 1; t += 0.1) { const n = countAt(12, 3, t); assert.ok(n <= 12 && n >= 3, `${n} at ${t}`); }
});

test('a magnetic control leans towards the pointer and never far', () => {
  assert.equal(lean(0), 0);
  assert.equal(lean(10), 2);
  assert.equal(lean(-400), -5);
  assert.equal(lean(400, 3), 3);
});

test('tool filter offers only tools that at least two projects use', () => {
  assert.equal(toolName('PostgreSQL (Supabase)'), 'PostgreSQL');
  assert.deepEqual(sharedTools([['B', 'A (x)'], ['A', 'A (y)'], ['B', 'A'], ['C']]), ['A', 'B']);
  const stacks = Object.values(PROJECTS).map((p) => p.stack);
  for (const t of sharedTools(stacks)) assert.ok(stacks.filter((s) => s.map(toolName).includes(t)).length > 1, t);
});

test('the project count in running text comes from the data', async () => {
  assert.equal(Object.keys(PROJECTS).length, 12);
  assert.equal(PROJECT_COUNT, 'Twelve');
  for (const f of ['js/reels.js', 'scripts/build-pages.mjs']) assert.doesNotMatch(await readFile(new URL(`../${f}`, import.meta.url), 'utf8'), /\b(eleven|twelve)\b/i, f);
  assert.match(await readFile(new URL('../gallery/index.html', import.meta.url), 'utf8'), /Twelve projects, each/);
});

test('every stylesheet with motion switches it off for reduced motion', async () => {
  for (const f of ['reels', 'site', 'gallery']) {
    const css = await readFile(new URL(`../css/${f}.css`, import.meta.url), 'utf8');
    assert.match(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)')), /transition: none/, f);
  }
});
