// Browser checks. Each prints "ok: name" or "FAIL: name — reason"; exit 1 on any FAIL.
// Later tasks push more entries onto `checks`.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { PROJECTS, ROLES as ROLE_DATA } from '../site/data.mjs';

const ROLES = ['data-analyst', 'data-engineer', 'football-data'];
const NO_WEBGL = () => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    return /webgl/i.test(t) ? null : orig.call(this, t, ...a);
  };
};

function assert(cond, msg) { if (!cond) throw new Error(msg); }
class Skip extends Error {}
const DESK = { viewport: { width: 1280, height: 800 } };
const label = (page) => page.locator('#stage canvas').getAttribute('aria-label');

// Desk checks need WebGL. Without it they print "skip:", unless REQUIRE_WEBGL=1 makes that a FAIL.
async function needGL(page) {
  const gl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  if (gl) return;
  if (process.env.REQUIRE_WEBGL === '1') throw new Error('WebGL unavailable (REQUIRE_WEBGL=1)');
  throw new Skip('no WebGL');
}
async function openDesk(page, url, role) {
  await page.goto(`${url}/${role}`);
  await needGL(page);
  await page.waitForFunction(() => /On the screen/.test(document.querySelector('#stage canvas')?.getAttribute('aria-label') || ''), null, { timeout: 8000 });
}
function noDesk({ warns, requests }) {
  assert(!requests.some((u) => u.includes('/js/desk.js')), 'desk.js was requested');
  assert(warns.length === 0, `console.warn: ${warns.join(' | ')}`);
}

// Road home page.
const TITLES = ROLES.map((r) => ROLE_DATA[r].title);
async function openRoad(page, url) {
  await page.goto(`${url}/`);
  await needGL(page);
  await page.waitForFunction(() => /forks into three/.test(document.querySelector('#stage canvas')?.getAttribute('aria-label') || ''), null, { timeout: 8000 });
}
function noThree(requests) {
  assert(!requests.some((u) => new URL(u).pathname.startsWith('/vendor/three')), 'three.js was requested');
}
async function noSoftware(page) {
  const text = await page.evaluate(() => document.documentElement.outerHTML);
  assert(!/software/i.test(text), 'road page mentions a software role');
}
async function roadLinksShown(page) {
  const links = page.locator('nav#roads a.road');
  assert((await links.count()) === 3, `${await links.count()} road links`);
  for (let i = 0; i < 3; i++) {
    assert(await links.nth(i).isVisible(), `road link ${i} hidden`);
    assert((await links.nth(i).getAttribute('href')) === `/${ROLES[i]}`, `road link ${i} href`);
  }
}

async function withPage(ctx, options, fn) {
  const context = await ctx.browser.newContext(options.context || {});
  const page = await context.newPage();
  const errors = [];
  const warns = [];
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  page.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  if (options.init) await page.addInitScript(options.init);
  try { return await fn(page, errors, { warns, requests }); } finally { await context.close(); }
}

export const checks = [
  ['static chrome works with scripts blocked', async (ctx) => {
    await withPage(ctx, { context: { javaScriptEnabled: false } }, async (page) => {
      for (const role of ROLES) {
        await page.goto(`${ctx.url}/${role}`);
        assert(await page.locator('#cv').isVisible(), `${role}: #cv hidden`);
        const n = await page.locator('article.project').count();
        assert(n > 0, `${role}: no projects`);
        for (let i = 0; i < n; i++) assert(await page.locator('article.project').nth(i).isVisible(), `${role}: project ${i} hidden`);
      }
    });
  }],
  ['no WebGL keeps the list', async (ctx) => {
    await withPage(ctx, { init: NO_WEBGL }, async (page, errors, spy) => {
      await page.goto(`${ctx.url}/data-engineer`, { waitUntil: 'networkidle' });
      assert(await page.locator('#list').isVisible(), '#list hidden');
      assert(!(await page.locator('#stage').isVisible()), '#stage visible');
      assert(!(await page.locator('#view-toggle').isVisible()), 'view toggle offered without WebGL');
      assert(await page.locator('[data-sheet="skills"]').isVisible(), 'nav not unhidden');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
      noDesk(spy);
    });
  }],
  ['list view on a 390 px viewport', async (ctx) => {
    await withPage(ctx, { context: { viewport: { width: 390, height: 844 } } }, async (page, errors, spy) => {
      for (const role of ROLES) {
        await page.goto(`${ctx.url}/${role}`, { waitUntil: 'networkidle' });
        const w = await page.evaluate(() => document.documentElement.scrollWidth);
        assert(w <= 390, `${role}: scrollWidth ${w}`);
        assert(await page.locator('#cv').isVisible(), `${role}: CV hidden`);
        assert(await page.locator('#list').isVisible(), `${role}: list hidden`);
      }
      noDesk(spy);
    });
  }],
  ['reduced motion keeps the list', async (ctx) => {
    await withPage(ctx, { context: { reducedMotion: 'reduce' } }, async (page, errors, spy) => {
      await page.goto(`${ctx.url}/data-analyst`, { waitUntil: 'networkidle' });
      noDesk(spy);
      assert(await page.locator('#list').isVisible(), '#list hidden');
      assert(!(await page.locator('#stage').isVisible()), '#stage visible');
    });
  }],
  ['sheets open and close by keyboard', async (ctx) => {
    await withPage(ctx, { init: NO_WEBGL }, async (page) => {
      await page.goto(`${ctx.url}/data-analyst`, { waitUntil: 'networkidle' });
      await page.locator('[data-sheet="skills"]').focus();
      await page.keyboard.press('Enter');
      const dlg = page.locator('dialog[role=dialog][open]');
      await dlg.waitFor({ state: 'visible', timeout: 2000 });
      assert((await dlg.locator('dd').count()) > 0, 'skills sheet empty');
      assert(await dlg.getByRole('button', { name: /close/i }).isVisible(), 'no visible close button');
      await page.keyboard.press('Escape');
      assert((await page.locator('dialog[open]').count()) === 0, 'dialog still open');
      const ds = await page.evaluate(() => document.activeElement?.dataset?.sheet);
      assert(ds === 'skills', `focus not returned (got ${ds})`);
      // projects sheet via click, close via button
      await page.locator('[data-sheet="projects"]').click();
      assert((await page.locator('dialog[open] article.project').count()) > 0, 'projects sheet empty');
      await page.locator('dialog[open]').getByRole('button', { name: /close/i }).click();
      assert((await page.locator('dialog[open]').count()) === 0, 'close button failed');
    });
  }],
  ['status line stays visible in desk view', async (ctx) => {
    await withPage(ctx, { init: NO_WEBGL }, async (page) => {
      await page.goto(`${ctx.url}/data-analyst`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.documentElement.classList.add('is-desk'));
      const st = page.locator('footer .status');
      assert(await st.isVisible(), 'status hidden in desk view');
      assert(/relocation/i.test(await st.innerText()), 'status text missing');
    });
  }],
  ['?role= redirects', async (ctx) => {
    await withPage(ctx, {}, async (page) => {
      for (const [q, dest] of [['engineer', '/data-engineer'], ['analyst', '/data-analyst']]) {
        await page.goto(`${ctx.url}/?role=${q}`);
        assert(new URL(page.url()).pathname === dest, `?role=${q} landed on ${page.url()}`);
      }
    });
  }],
  ['desk mounts with lead case', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      for (const role of ROLES) {
        await openDesk(page, ctx.url, role);
        const lead = PROJECTS[ROLE_DATA[role].order[0]].title;
        const l = await label(page);
        assert(l.includes(lead), `${role}: label "${l}" does not name ${lead}`);
        assert(await page.locator('#list').isHidden(), `${role}: list still visible`);
        assert(await page.locator('footer .status').isVisible(), `${role}: status line hidden`);
      }
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['picked case plays or shows play button', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      for (const role of ROLES) {
        await openDesk(page, ctx.url, role);
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');
        const sheet = page.locator('#case-sheet');
        await sheet.waitFor({ state: 'visible', timeout: 3000 });
        assert(await sheet.getAttribute('aria-live') === 'polite', 'sheet not aria-live');
        await page.waitForFunction(() => {
          const v = document.querySelector('video');
          const play = document.querySelector('#case-sheet .play');
          return (v && v.currentTime > 0) || (play && !play.hidden && play.offsetParent);
        }, null, { timeout: 5000 });
        assert(await sheet.getByRole('button', { name: /eject/i }).isVisible(), `${role}: no Eject button`);
      }
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['eject returns to the stack', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openDesk(page, ctx.url, 'data-engineer');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await page.locator('#case-sheet').waitFor({ state: 'visible', timeout: 3000 });
      await page.keyboard.press('Escape');
      await page.locator('#case-sheet').waitFor({ state: 'hidden', timeout: 3000 });
      const l = await label(page);
      assert(/project cases/.test(l) && !/On the screen/.test(l), `label not back to the stack: "${l}"`);
      assert((await page.locator('video').count()) === 0, 'video not disposed');
    });
  }],
  ['a second pick replaces the first', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      const order = ROLE_DATA['data-engineer'].order;
      await openDesk(page, ctx.url, 'data-engineer');
      // Keyboard users reach the scene by focusing its canvas.
      await page.locator('#stage canvas').focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await page.locator('#case-sheet').waitFor({ state: 'visible', timeout: 3000 });
      assert((await page.locator('#case-sheet h2').innerText()) === PROJECTS[order[0]].title, 'first pick is not the lead case');
      assert(await page.locator('#stage').isVisible(), 'Enter after → toggled the view instead of picking');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Enter');
      const b = PROJECTS[order[1]].title;
      await page.waitForFunction((t) => document.querySelector('#case-sheet h2')?.textContent === t, b, { timeout: 3000 });
      await page.waitForTimeout(2000);
      const l = await label(page);
      assert(l.includes(`On the screen: ${b}`), `label "${l}" does not name ${b}`);
      const n = await page.evaluate(() => document.querySelectorAll('video').length);
      assert(n <= 1, `${n} video elements`);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['context loss falls back', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openDesk(page, ctx.url, 'data-analyst');
      await page.evaluate(() => {
        const c = document.querySelector('#stage canvas');
        (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext();
      });
      await page.locator('#list').waitFor({ state: 'visible', timeout: 3000 });
      assert(await page.locator('#stage').isHidden(), '#stage still visible');
    });
  }],
  ['3D assets budget', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      const pending = [];
      page.on('response', (r) => {
        const u = new URL(r.url()).pathname;
        if (/\.mp4$/.test(u)) return;
        if (/^\/vendor\/three|^\/js\/desk|\.(jpe?g|png|webp|ktx2|glb|gltf|hdr)$/.test(u)) {
          pending.push(r.body().then((b) => [u, b.length], () => [u, 0]));
        }
      });
      await openDesk(page, ctx.url, 'football-data');
      await page.waitForLoadState('networkidle');
      const sizes = await Promise.all(pending);
      const total = sizes.reduce((a, [, n]) => a + n, 0);
      console.log(`  3D assets: ${(total / 1e6).toFixed(2)} MB over ${sizes.length} files`);
      assert(sizes.some(([u]) => u.includes('three')), 'three.js not counted');
      assert(total < 3e6, `3D assets ${total} bytes`);
    });
  }],
  ['road shows three choices', async (ctx) => {
    // Without WebGL the three links are the page.
    await withPage(ctx, { init: NO_WEBGL }, async (page, errors, { warns, requests }) => {
      await page.goto(`${ctx.url}/`, { waitUntil: 'networkidle' });
      await roadLinksShown(page);
      assert(await page.locator('#stage').isHidden(), '#stage visible without WebGL');
      noThree(requests);
      await noSoftware(page);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
      assert(warns.length === 0, `console.warn: ${warns.join(' | ')}`);
    });
    // With WebGL the signs name all three roles; the links stay on screen and reachable by Tab.
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      await openRoad(page, ctx.url);
      const l = await label(page);
      for (const t of TITLES) assert(l.includes(t), `scene label "${l}" does not name ${t}`);
      assert(await page.locator('#stage').isVisible(), '#stage hidden');
      const h1 = page.locator('#fork h1');
      assert(await h1.isVisible(), 'caption hidden');
      assert(/get to know Ismail Gargouri as a/.test((await h1.textContent()).replace(/\s+/g, ' ')), 'caption text');
      await roadLinksShown(page);
      const reached = new Set();
      for (let i = 0; i < 10 && reached.size < 3; i++) {
        await page.keyboard.press('Tab');
        const h = await page.evaluate(() => document.activeElement?.closest?.('a.road')?.getAttribute('href'));
        if (h) reached.add(h);
      }
      assert(reached.size === 3, `Tab reached ${[...reached].join(', ') || 'no road links'}`);
      await noSoftware(page);
      assert((await page.locator('header.topbar a').count()) === 4, 'road top bar is not name + three icons');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['Enter on the middle sign lands on /data-engineer', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      await openRoad(page, ctx.url);
      await page.keyboard.press('ArrowUp');
      const l = await label(page);
      assert(/Highlighted: Data Engineer/.test(l), `ArrowUp did not highlight the middle sign: "${l}"`);
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await page.waitForURL((u) => new URL(u).pathname === '/data-engineer', { timeout: 4000 });
      const ms = Date.now() - t0;
      assert(ms >= 500, `no drive before leaving (${ms} ms)`);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['no-WebGL road links work', async (ctx) => {
    const cases = [
      ['no WebGL', { init: NO_WEBGL }, 1, 'click'],
      ['reduced motion', { context: { ...DESK, reducedMotion: 'reduce' } }, 2, 'enter'],
      ['390 px', { context: { viewport: { width: 390, height: 844 } } }, 0, 'click'],
    ];
    for (const [name, opts, i, how] of cases) {
      await withPage(ctx, opts, async (page, errors, { requests }) => {
        await page.goto(`${ctx.url}/`, { waitUntil: 'networkidle' });
        await roadLinksShown(page);
        assert(await page.locator('#stage').isHidden(), `${name}: #stage visible`);
        const w = await page.evaluate(() => document.documentElement.scrollWidth);
        const vw = await page.evaluate(() => innerWidth);
        assert(w <= vw, `${name}: scrollWidth ${w} > ${vw}`);
        noThree(requests);
        const link = page.locator('nav#roads a.road').nth(i);
        if (how === 'enter') { await link.focus(); await page.keyboard.press('Enter'); } else await link.click();
        await page.waitForURL((u) => new URL(u).pathname === `/${ROLES[i]}`, { timeout: 3000 });
        assert(errors.length === 0, `${name}: console errors: ${errors.join(' | ')}`);
      });
    }
  }],
  ['road context loss shows the links', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openRoad(page, ctx.url);
      await page.evaluate(() => {
        const c = document.querySelector('#stage canvas');
        (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext();
      });
      await page.locator('#stage').waitFor({ state: 'hidden', timeout: 3000 });
      await roadLinksShown(page);
      assert(!(await page.evaluate(() => document.documentElement.classList.contains('is-road'))), 'still in road view');
    });
  }],
  ['arrows leave a focused top-bar link alone (desk)', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openDesk(page, ctx.url, 'data-analyst');
      const li = page.locator('header.topbar a[href*="linkedin"]');
      await li.focus();
      await page.keyboard.press('ArrowRight');
      assert(await li.evaluate((a) => a === document.activeElement), 'ArrowRight moved focus off the LinkedIn link');
    });
  }],
  ['arrows leave a focused top-bar link alone (road)', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openRoad(page, ctx.url);
      const li = page.locator('header.topbar a[href*="linkedin"]');
      await li.focus();
      await page.keyboard.press('ArrowRight');
      assert(await li.evaluate((a) => a === document.activeElement), 'ArrowRight moved focus off the LinkedIn link');
    });
  }],
  ['desk preloads three.js only when the desk loads', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openDesk(page, ctx.url, 'data-analyst');
      assert((await page.locator('link[rel="modulepreload"][href="/vendor/three.module.min.js"]').count()) === 1, 'no modulepreload after desk start');
    });
    const html = await (await fetch(`${ctx.url}/data-analyst`)).text();
    assert(!/modulepreload/.test(html), 'modulepreload in static HTML');
  }],
  ['trailing slash redirects like Vercel', async (ctx) => {
    const r = await fetch(`${ctx.url}/data-analyst/`, { redirect: 'manual' });
    assert(r.status === 308 && r.headers.get('location') === '/data-analyst', `got ${r.status} ${r.headers.get('location')}`);
    assert((await fetch(`${ctx.url}/data-analyst`)).status === 200, '/data-analyst not served');
  }],
];

export async function run(list = checks) {
  const server = await startServer({ port: 0 });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let failed = 0;
  for (const [name, fn] of list) {
    try { await fn({ url: server.url, browser }); console.log(`ok: ${name}`); }
    catch (e) {
      if (e instanceof Skip) { console.log(`skip: ${name} — ${e.message}`); continue; }
      failed++;
      console.log(`FAIL: ${name} — ${e.message.split('\n')[0]}`);
    }
  }
  await browser.close();
  await server.close();
  return failed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit((await run()) ? 1 : 0);
