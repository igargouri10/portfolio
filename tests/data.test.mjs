import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PROJECTS, ROLES, LINKS, STATUS } from '../site/data.mjs';
import { PALETTE } from '../site/palette.mjs';

test('every role orders every project exactly once', () => {
  for (const [name, role] of Object.entries(ROLES)) {
    assert.deepEqual([...role.order].sort(), Object.keys(PROJECTS).sort(), name);
  }
});

test('lead projects match the spec', () => {
  assert.equal(ROLES['data-analyst'].order[0], 'kitchen');
  assert.equal(ROLES['data-engineer'].order[0], 'kitchen');
  assert.equal(ROLES['football-data'].order[0], 'elt');
});

test('next projects match the spec', () => {
  assert.deepEqual(ROLES['data-analyst'].order.slice(1, 5), ['potato', 'elt', 'curriculum', 'lifestyle']);
  assert.deepEqual(ROLES['data-engineer'].order.slice(1, 5), ['elt', 'youtube', 'potato', 'lifestyle']);
  assert.deepEqual(ROLES['football-data'].order.slice(1, 4), ['dam3a', 'kitchen', 'youtube']);
});

test('video projects point at existing files', () => {
  for (const [id, p] of Object.entries(PROJECTS)) {
    if (p.video) assert.ok(fs.existsSync(p.video) && fs.existsSync(p.poster), id);
  }
});

test('resume files exist', () => {
  for (const [name, r] of Object.entries(ROLES)) assert.ok(fs.existsSync(r.resume), name);
});

test('links are the spec\'s', () => {
  assert.equal(LINKS.linkedin, 'https://www.linkedin.com/in/ismail-gargouri/');
  assert.equal(LINKS.youtube, 'https://www.youtube.com/@ismail.gargouri');
});

test('monochrome', () => {
  assert.deepEqual(PALETTE, ['#09090A', '#19191C', '#202023', '#4C4C50', '#8A8A8E', '#DCDAD6', '#F2F1EE', '#FFFFFF']);
});

test('status line is the plan\'s', () => {
  assert.equal(STATUS, 'Open to relocation. Available February 2027; F-1 OPT, eligible for the 24-month STEM OPT extension.');
});
