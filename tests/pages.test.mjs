import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages, buildProjectPages } from '../scripts/build-pages.mjs';
import { ROLES, LINKS, PROJECTS } from '../site/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://ismail-gargouri.vercel.app';
const slugs = Object.keys(ROLES);
const esc = (s) => s.replace(/&/g, '&amp;');

async function built() {
  const out = await mkdtemp(join(tmpdir(), 'pages-'));
  const files = await buildPages({ root: ROOT, out });
  return { out, files };
}
const hrefs = (html) => [...html.matchAll(/\shref="([^"]*)"/g)].map((m) => m[1]);
const meta = (html, prop) => html.match(new RegExp(`<meta property="${prop}" content="([^"]*)"`))?.[1];

test('writes four pages', async () => {
  const { out, files } = await built();
  assert.equal(files.length, 4);
  for (const p of ['gallery/index.html', ...slugs.map((s) => `${s}/index.html`)]) {
    assert.ok(files.includes(join(out, p)), p);
  }
});

test('isolation', async () => {
  const { out } = await built();
  for (const slug of slugs) {
    const html = await readFile(join(out, slug, 'index.html'), 'utf8');
    const others = slugs.filter((s) => s !== slug);
    const banned = ['/', '/index.html', SITE, `${SITE}/`, ...others.flatMap((o) => [`/${o}`, `/${o}/`, `${SITE}/${o}`, `${SITE}/${o}/`])];
    for (const h of hrefs(html)) assert.ok(!banned.includes(h), `${slug} links to ${h}`);
    for (const o of others) {
      assert.ok(!html.includes(ROLES[o].title) && !html.includes(esc(ROLES[o].title)), `${slug} names ${ROLES[o].title}`);
    }
  }
});

test('own title and preview', async () => {
  const { out } = await built();
  for (const slug of slugs) {
    const html = await readFile(join(out, slug, 'index.html'), 'utf8');
    const t = esc(ROLES[slug].title);
    assert.match(html, new RegExp(`<title>[^<]*${t.replace(/[&]/g, '\\&')}[^<]*</title>`));
    assert.ok(meta(html, 'og:title').includes(t));
    assert.ok(meta(html, 'og:description').length > 20);
    assert.equal(meta(html, 'og:image'), `${SITE}/og/${slug}.png`);
    assert.equal(meta(html, 'og:url'), `${SITE}/${slug}`);
  }
});

test('static chrome', async () => {
  const { out } = await built();
  for (const slug of slugs) {
    const html = await readFile(join(out, slug, 'index.html'), 'utf8');
    const cv = html.match(/<a[^>]*id="cv"[^>]*>/)[0];
    assert.ok(cv.includes(`href="/${ROLES[slug].resume}"`));
    assert.ok(cv.includes('download'));
    for (const url of [LINKS.linkedin, LINKS.youtube, LINKS.github]) {
      assert.match(html, new RegExp(`<a[^>]*href="${url.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"[^>]*rel="me noopener"`));
    }
    assert.match(html, /<header class="topbar" id="top">/);
    assert.match(html, /<div id="stage" hidden>/);
    assert.match(html, new RegExp(`<script type="module" src="/js/role.js" data-role="${slug}">`));
  }
});

test('every project listed in order', async () => {
  const { out } = await built();
  for (const slug of slugs) {
    const html = await readFile(join(out, slug, 'index.html'), 'utf8');
    const ids = [...html.matchAll(/<article class="project" data-id="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids, ROLES[slug].order);
  }
});

test('gallery lists every project and role link', async () => {
  const { out } = await built();
  const html = await readFile(join(out, 'gallery', 'index.html'), 'utf8');
  const ids = [...html.matchAll(/<li class="card" data-id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, Object.keys(PROJECTS));
  for (const id of ids) assert.ok(html.includes(`href="/${PROJECTS[id].video}"`), `${id} walkthrough link`);
  const roles = [...html.matchAll(/<nav[^>]*id="roles"[^>]*>([\s\S]*?)<\/nav>/g)][0][1];
  assert.deepEqual([...roles.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), slugs.map((s) => `/${s}`));
  assert.match(html, /<script type="module" src="\/js\/gallery.js">/);
  assert.equal(meta(html, 'og:image'), `${SITE}/og/home.png`);
});

test('committed output is fresh', async () => {
  const { out, files } = await built();
  for (const f of files) {
    const rel = f.slice(out.length + 1);
    const committed = await readFile(join(ROOT, rel), 'utf8');
    assert.equal(await readFile(f, 'utf8'), committed, `${rel} is stale: run npm run pages`);
  }
});

test('missing resume fails', async () => {
  const out = await mkdtemp(join(tmpdir(), 'pages-'));
  const roles = structuredClone(ROLES);
  roles['data-engineer'].resume = 'resumes/Nope_Missing.pdf';
  await assert.rejects(buildPages({ root: ROOT, out, roles }), /Nope_Missing\.pdf/);
});

test('vercel redirects are sane', async () => {
  const cfg = JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf8'));
  for (const r of cfg.redirects) assert.notEqual(r.destination, r.source, 'self-redirect');
  const to = (v) => cfg.redirects.find((r) => r.has?.[0]?.value === v)?.destination;
  assert.equal(to('analyst'), '/data-analyst');
  assert.equal(to('engineer'), '/data-engineer');
});

test('live links carry noopener', async () => {
  const { out } = await built();
  const html = await readFile(join(out, 'data-analyst', 'index.html'), 'utf8');
  assert.match(html, /<a class="btn" href="https:\/\/kitchen-guide\.vercel\.app" target="_blank" rel="noopener">Live site/);
});

test('.vercelignore hides internals but keeps every runtime path', async () => {
  const ign = (await readFile(join(ROOT, '.vercelignore'), 'utf8')).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const hidden = (path) => ign.some((p) => p.endsWith('/') ? (path + '/').startsWith(p) || path.startsWith(p) : path === p);
  for (const p of ['docs/', 'scripts/', 'tests/', 'templates/', '.github/', 'package.json', 'package-lock.json']) assert.ok(hidden(p), `${p} should be ignored`);
  const runtime = new Set(['site/', 'vendor/', 'js/', 'css/', 'og/', 'resumes/', 'walkthroughs/', 'index.html', 'gallery/index.html', 'LICENSES.md', ...slugs.map((s) => `${s}/index.html`)]);
  const { out, files } = await built();
  const refs = (txt) => [...txt.matchAll(/(?:href|src|from|import\()\s*=?\s*["'`]\/([A-Za-z0-9._-]+)\//g)].map((m) => `${m[1]}/`);
  for (const f of files) for (const r of refs(await readFile(f, 'utf8'))) runtime.add(r);
  const { readdir } = await import('node:fs/promises');
  for (const f of await readdir(join(ROOT, 'js'))) if (/\.m?js$/.test(f)) for (const r of refs(await readFile(join(ROOT, 'js', f), 'utf8'))) runtime.add(r);
  for (const p of runtime) assert.ok(!hidden(p), `${p} is needed at runtime but ignored`);
  assert.ok(out);
});

test('every project has a profile page with its clips and diagram', async () => {
  const out = await mkdtemp(join(tmpdir(), 'proj-'));
  const files = await buildProjectPages({ out });
  assert.equal(files.length, Object.keys(PROJECTS).length);
  for (const [id, p] of Object.entries(PROJECTS)) {
    const html = await readFile(join(out, 'p', p.repo, 'index.html'), 'utf8');
    assert.ok(html.includes(`href="/${(p.clips && p.clips[0].video) || p.video}"`), `${id} reel tile`);
    assert.ok(html.includes(`href="https://github.com/igargouri10/${p.repo}"`), `${id} code link`);
    assert.match(html, /<svg viewBox/, `${id} diagram`);
    assert.ok(html.includes(`href="/#${p.repo}"`), `${id} back link`);
    const committed = await readFile(join(ROOT, 'p', p.repo, 'index.html'), 'utf8');
    assert.equal(html, committed, `p/${p.repo} is stale: run npm run pages`);
  }
});
