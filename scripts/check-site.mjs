// Browser checks. Each prints "ok: name" or "FAIL: name — reason"; exit 1 on any FAIL.
// Later tasks push more entries onto `checks`.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { PROJECTS, ROLES as ROLE_DATA } from '../site/data.mjs';
import '../site/clips.mjs'; // attaches the story clips to PROJECTS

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

// Walking gallery home page.
const IDS = Object.keys(PROJECTS);
const VIDEOS = IDS.map((id) => `/${PROJECTS[id].video}`);
const REEL_VIDEOS = IDS.map((id) => `/${(PROJECTS[id].clips && PROJECTS[id].clips[0].video) || PROJECTS[id].video}`);
async function openGallery(page, url) {
  await page.goto(`${url}/gallery`);
  await needGL(page);
  await page.waitForFunction(() => document.documentElement.classList.contains('is-walk') && !document.documentElement.classList.contains('g-boot'), null, { timeout: 15000 });
}
function noThree(requests) {
  assert(!requests.some((u) => new URL(u).pathname.startsWith('/vendor/three')), 'three.js was requested');
}
async function plainGallery(page) {
  const links = page.locator('.card-link');
  assert((await links.count()) === IDS.length, `${await links.count()} walkthrough links`);
  for (let i = 0; i < IDS.length; i++) {
    assert(await links.nth(i).isVisible(), `card ${i} hidden`);
    assert((await links.nth(i).getAttribute('href')) === VIDEOS[i], `card ${i} href`);
  }
  const roles = page.locator('nav#roles a');
  assert((await roles.count()) === 3, 'role links');
  for (let i = 0; i < 3; i++) assert((await roles.nth(i).getAttribute('href')) === `/${ROLES[i]}`, `role link ${i}`);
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

// Reads a value on every frame for `ms`, running `act` first and `again` (optional) at `at` ms. `again` is applied between
// two reads, so the pair around it shows whether the motion jumped.
const SAMPLE = async ({ read, act, again, at = 110, ms = 500 }) => {
  const get = new Function(`return (${read})`), run = (c) => c && new Function(c)();
  const out = [get()]; let turned = null;
  run(act);
  const t0 = performance.now();
  await new Promise((done) => {
    const f = () => {
      const t = performance.now() - t0;
      if (again && turned === null && t >= at) { const before = get(); run(again); turned = { before, after: get() }; }
      out.push(get());
      if (t < ms) requestAnimationFrame(f); else done();
    };
    requestAnimationFrame(f);
  });
  return { out, turned, first: out[0], last: out.at(-1) };
};
const between = (r) => r.out.some((v) => v > Math.min(r.first, r.last) + 0.5 && v < Math.max(r.first, r.last) - 0.5);
const PHONE = { viewport: { width: 390, height: 844 } };
const sizes = [DESK, PHONE];
async function noOverflow(page) {
  const [w, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert(w <= vw, `scrollWidth ${w} > ${vw}`);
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
  ['gallery is a plain list without WebGL', async (ctx) => {
    await withPage(ctx, { init: NO_WEBGL }, async (page, errors, { warns, requests }) => {
      await page.goto(`${ctx.url}/gallery`, { waitUntil: 'networkidle' });
      await plainGallery(page);
      assert(!(await page.evaluate(() => document.documentElement.classList.contains('is-walk'))), 'walk view without WebGL');
      assert(await page.locator('.card-text').first().isVisible(), 'card text hidden in plain list');
      noThree(requests);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
      assert(warns.length === 0, `console.warn: ${warns.join(' | ')}`);
    });
  }],
  ['gallery without scripts still lists every walkthrough', async (ctx) => {
    await withPage(ctx, { context: { javaScriptEnabled: false } }, async (page) => {
      await page.goto(`${ctx.url}/gallery`);
      await plainGallery(page);
    });
  }],
  ['reduced motion keeps the plain list', async (ctx) => {
    await withPage(ctx, { context: { ...DESK, reducedMotion: 'reduce' } }, async (page, errors, { requests }) => {
      await page.goto(`${ctx.url}/gallery`, { waitUntil: 'networkidle' });
      await plainGallery(page);
      noThree(requests);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['walking gallery: hover, open, close, every walkthrough reachable', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page, errors) => {
      await openGallery(page, ctx.url);
      assert((await page.locator('.g-track .card').count()) === IDS.length * 3, 'loop clones missing');
      assert(await page.locator('#g-avatar').isVisible(), 'avatar canvas hidden');
      // hover shows the title and description
      await page.locator('.card:not(.clone)').nth(2).scrollIntoViewIfNeeded().catch(() => {});
      await page.evaluate(() => { document.querySelector('#g-track .card:not(.clone)[data-i="2"] .card-link').focus(); });
      await page.waitForFunction(() => document.querySelector('#g-desc.is-on h3'), null, { timeout: 3000 });
      assert((await page.locator('#g-desc h3').textContent()) === PROJECTS[IDS[2]].title, 'description does not match focused card');
      assert((await page.locator('#g-title span').count()) === PROJECTS[IDS[2]].short.length, 'giant title');
      // every project opens its own walkthrough
      for (let i = 0; i < IDS.length; i++) {
        await page.evaluate((k) => { document.querySelector(`#g-track .card:not(.clone)[data-i="${k}"] .card-link`).focus(); }, i);
        await page.keyboard.press('Enter');
        await page.locator('#g-view').waitFor({ state: 'visible', timeout: 3000 });
        assert((await page.locator('#g-video').getAttribute('src')) === VIDEOS[i], `card ${i} opened ${await page.locator('#g-video').getAttribute('src')}`);
        assert((await page.locator('#g-view-title').textContent()) === PROJECTS[IDS[i]].title, `card ${i} title`);
        if (i % 2) await page.getByRole('button', { name: 'Close' }).click(); else await page.keyboard.press('Escape');
        await page.locator('#g-view').waitFor({ state: 'hidden', timeout: 3000 });
      }
      // scroll makes him run
      await page.mouse.move(640, 100);
      const before = await page.locator('#g-track').evaluate((t) => t.style.transform);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(400);
      assert(before !== (await page.locator('#g-track').evaluate((t) => t.style.transform)), 'gallery did not move');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['walking gallery: click outside closes the view', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openGallery(page, ctx.url);
      await page.evaluate(() => { document.querySelector('#g-track .card:not(.clone)[data-i="0"] .card-link').focus(); });
      await page.keyboard.press('Enter');
      await page.locator('#g-view').waitFor({ state: 'visible', timeout: 3000 });
      await page.mouse.click(30, 300);
      await page.locator('#g-view').waitFor({ state: 'hidden', timeout: 3000 });
    });
  }],
  ['walking gallery on a 390 px phone', async (ctx) => {
    await withPage(ctx, { context: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }, async (page, errors) => {
      await openGallery(page, ctx.url);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      assert(w <= 390, `scrollWidth ${w}`);
      await page.evaluate(() => { document.querySelector('#g-track .card:not(.clone)[data-i="4"] .card-link').focus(); });
      await page.keyboard.press('Enter');
      await page.locator('#g-view').waitFor({ state: 'visible', timeout: 3000 });
      await page.waitForTimeout(900);
      const box = await page.locator('#g-view').boundingBox();
      assert(box.x >= 0 && box.x + box.width <= 390, 'view overflows the phone');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['gallery context loss falls back to the list', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await openGallery(page, ctx.url);
      await page.evaluate(() => {
        const c = document.querySelector('#g-avatar');
        (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext();
      });
      await page.waitForFunction(() => !document.documentElement.classList.contains('is-walk'), null, { timeout: 3000 });
      await plainGallery(page);
    });
  }],
  ['role links on the gallery reach each role site', async (ctx) => {
    for (let i = 0; i < 3; i++) {
      await withPage(ctx, { init: NO_WEBGL }, async (page) => {
        await page.goto(`${ctx.url}/gallery`, { waitUntil: 'networkidle' });
        await page.locator('nav#roles a').nth(i).click();
        await page.waitForURL((u) => new URL(u).pathname === `/${ROLES[i]}`, { timeout: 3000 });
      });
    }
  }],
  ['reels: profile, every project reel, profile page, player', async (ctx) => {
    await withPage(ctx, { context: { viewport: { width: 1280, height: 900 } } }, async (page, errors) => {
      await page.goto(`${ctx.url}/`);
      await page.locator('.reel').first().waitFor({ timeout: 10000 });
      assert((await page.locator('#profile h1').textContent()) === 'Ismail Gargouri', 'profile header');
      assert((await page.locator('.hl button').count()) === IDS.length, 'highlight circles');
      assert((await page.locator('.reel').count()) === IDS.length, 'reel count');
      for (let i = 0; i < IDS.length; i++) {
        const acct = page.locator('.reel').nth(i).locator('a.acct');
        assert((await acct.getAttribute('href')) === `/p/${PROJECTS[IDS[i]].repo}`, `reel ${i} profile link`);
        assert((await page.locator('.reel video').nth(i).getAttribute('data-src')) === REEL_VIDEOS[i], `reel ${i} video`);
      }
      assert(await page.locator('#cta a[href*="linkedin"]').count() === 1, 'CTA LinkedIn');
      assert(await page.locator('#cta a[href$=".pdf"]').count() === 3, 'CTA resumes');
      // first reel autoplays once in view
      await page.locator('.hl button').first().click();
      await page.waitForFunction(() => { const v = document.querySelector('.reel video'); return v && !v.paused && v.currentTime > 0; }, null, { timeout: 8000 });
      await page.locator('.reel').first().locator('a.acct').click();
      await page.waitForURL((u) => new URL(u).pathname === `/p/${PROJECTS[IDS[0]].repo}`, { timeout: 3000 });
      await page.locator('a.tile').first().click();
      await page.locator('#player').waitFor({ state: 'visible', timeout: 3000 });
      await page.waitForFunction(() => { const v = document.querySelector('#p-stage video'); return v && !v.paused && v.currentTime > 0; }, null, { timeout: 8000 });
      await page.keyboard.press('Escape');
      await page.locator('#player').waitFor({ state: 'hidden', timeout: 3000 });
      await page.getByRole('tab', { name: 'Diagrams' }).click();
      assert(await page.locator('#tab-diagrams svg').first().isVisible(), 'diagram hidden');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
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
  ['motion: profile tabs slide by direction, share one underline and turn back without a jump', async (ctx) => {
    for (const context of sizes) await withPage(ctx, { context }, async (page, errors) => {
      await page.goto(`${ctx.url}/p/kitchen-guide`, { waitUntil: 'networkidle' });
      const x = (id) => `document.getElementById('${id}').hidden ? null : document.getElementById('${id}').getBoundingClientRect().left - document.querySelector('.panels').getBoundingClientRect().left`;
      const click = (id) => `document.getElementById('${id}').click()`;
      const ink = "new DOMMatrix(getComputedStyle(document.querySelector('.tabs'), '::after').transform).e";
      const go = await page.evaluate(SAMPLE, { read: x('tab-diagrams'), act: click('t-diagrams') });
      assert(go.out.some((v) => v > 5), 'forward panel does not enter from the right');
      assert(Math.abs(go.last) < 0.5, `panel rests at ${go.last}`);
      const back = await page.evaluate(SAMPLE, { read: x('tab-reels'), act: click('t-reels') });
      assert(back.out.some((v) => v !== null && v < -5), 'backward panel does not enter from the left');
      const line = await page.evaluate(SAMPLE, { read: ink, act: click('t-photos') });
      assert(between(line), 'underline does not slide');
      await page.evaluate(SAMPLE, { read: ink, act: click('t-reels') });
      const turn = await page.evaluate(SAMPLE, { read: x('tab-reels'), act: click('t-diagrams'), again: click('t-reels') });
      assert(turn.turned.before < -5, 'not under way when reversed');
      assert(Math.abs(turn.turned.before - turn.turned.after) < 1, `jumped from ${turn.turned.before} to ${turn.turned.after}`);
      assert(Math.abs(turn.last) < 0.5 && await page.locator('#tab-diagrams').isHidden(), 'did not settle on the first tab');
      await page.locator('#t-reels').focus(); await page.keyboard.press('ArrowRight');
      assert(await page.locator('#t-diagrams').evaluate((t) => t === document.activeElement && t.getAttribute('aria-selected') === 'true'), 'arrow key does not move the tab');
      await noOverflow(page);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['motion: reel details grow and collapse, sound icon morphs, index expands', async (ctx) => {
    for (const context of sizes) await withPage(ctx, { context }, async (page, errors) => {
      await page.goto(`${ctx.url}/`, { waitUntil: 'load' });
      await page.locator('.hl button').first().click();
      await page.waitForFunction(() => Math.abs(document.querySelector('.reel').getBoundingClientRect().top - document.querySelector('#feed').getBoundingClientRect().top) < 1);
      assert(/^I test data .* Twelve projects,/.test(await page.locator('#profile .bio').textContent()), 'project count in the bio');
      const h = "document.querySelector('.more-box').getBoundingClientRect().height", act = "document.querySelector('.reel .more').click()";
      const open = await page.evaluate(SAMPLE, { read: h, act });
      assert(open.first === 0 && open.last > 40 && between(open), `details went ${open.first} to ${open.last}`);
      assert(await page.locator('.more').first().getAttribute('aria-expanded') === 'true', 'aria-expanded');
      const turn = await page.evaluate(SAMPLE, { read: h, act, again: act });
      assert(Math.abs(turn.turned.before - turn.turned.after) < 1 && turn.last > 40, 'details jumped when reversed');
      assert(await page.locator('.reel .acts a').first().isVisible(), 'project links hidden by the details');
      await page.keyboard.press('Escape');
      const op = "+getComputedStyle(document.querySelector('.reel .r-btn .on')).opacity * 100";
      const icon = await page.evaluate(SAMPLE, { read: op, act: "document.querySelector('.reel .mute').click()" });
      assert(icon.first === 0 && icon.last === 100 && between(icon), 'sound icon does not morph');
      const w = await page.evaluate(SAMPLE, { read: "document.querySelector('#island').getBoundingClientRect().height", act: "document.querySelector('#island').click()" });
      assert(w.first === 32 && w.last > 200 && between(w), `index went ${w.first} to ${w.last}`);
      await noOverflow(page);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['motion: filtering projects by tool glides, reverses in place and keeps every link', async (ctx) => {
    for (const context of sizes) await withPage(ctx, { context, init: NO_WEBGL }, async (page, errors) => {
      await page.goto(`${ctx.url}/data-analyst`, { waitUntil: 'networkidle' });
      const total = await page.locator('article.project').count();
      const last = await page.evaluate(() => { document.querySelectorAll('.filters button')[2].click(); const c = [...document.querySelectorAll('article.project')].filter((x) => !x.hidden && !x.inert); return c.at(-1).dataset.id; });
      await page.waitForTimeout(500);
      const some = await page.locator('article.project:visible').count();
      assert(some > 1 && some < total, `${some} of ${total} left`);
      assert(await page.locator('.filter-note b').textContent() === String(some), 'visible count');
      assert((await page.locator('.filters [role=status]').textContent()).startsWith(`${some} of ${total}`), 'announced count');
      const read = `document.querySelector('article[data-id="${last}"]').getBoundingClientRect().top + scrollY`;
      const all = "document.querySelectorAll('.filters button')[0].click()", tool = "document.querySelectorAll('.filters button')[2].click()";
      const turn = await page.evaluate(SAMPLE, { read, act: all, again: tool, ms: 600 });
      assert(Math.abs(turn.turned.before - turn.first) > 5, 'card did not move');
      assert(Math.abs(turn.turned.before - turn.turned.after) < 2, `card jumped ${turn.turned.before} to ${turn.turned.after}`);
      assert(Math.abs(turn.last - turn.first) < 1, 'card did not return');
      await page.locator('[data-sheet="projects"]').click();
      assert(await page.locator('dialog[open] article.project:visible').count() === total, 'sheet misses filtered projects');
      assert(await page.locator('dialog[open] .filters').count() === 0, 'dead filter in the sheet');
      await noOverflow(page);
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
  ['motion: press by pointer and key, magnetic calls to action, spotlight', async (ctx) => {
    await withPage(ctx, { context: DESK }, async (page) => {
      await page.goto(`${ctx.url}/`, { waitUntil: 'load' });
      const btn = page.locator('#profile a.btn').first();
      const scale = () => btn.evaluate((b) => parseFloat(getComputedStyle(b).scale) || 1);
      await btn.hover(); await page.mouse.down(); await page.waitForTimeout(200);
      assert(Math.abs(await scale() - 0.96) < 0.001, `pressed scale ${await scale()}`);
      await page.mouse.move(5, 5); await page.mouse.up(); await page.waitForTimeout(450);
      assert(await scale() === 1, 'does not spring back');
      const resume = page.locator('#profile summary');
      await resume.focus(); await page.keyboard.down('Enter');
      assert(await resume.evaluate((b) => b.classList.contains('is-pressed')), 'no press from the keyboard');
      await page.keyboard.up('Enter'); await page.waitForTimeout(150);
      assert(!(await resume.evaluate((b) => b.classList.contains('is-pressed'))), 'stays pressed');
      assert(await page.locator('#profile .menu a').first().isVisible(), 'resume menu did not open');
      const box = await btn.boundingBox();
      await page.mouse.move(box.x + box.width - 3, box.y + box.height / 2); await page.waitForTimeout(450);
      const tx = await btn.evaluate((b) => parseFloat(getComputedStyle(b).translate));
      assert(tx > 1 && tx <= 5, `lean ${tx}`);
      assert(await page.evaluate(() => getComputedStyle(document.querySelector('#profile'), '::before').opacity) === '1', 'no spotlight');
    });
  }],
  ['motion: none with reduced motion, everything still works', async (ctx) => {
    for (const context of sizes) await withPage(ctx, { context: { ...context, reducedMotion: 'reduce' } }, async (page, errors) => {
      const steps = async (read, act) => { const r = await page.evaluate(SAMPLE, { read, act, ms: 350 }); return new Set(r.out.slice(1)).size; };
      await page.goto(`${ctx.url}/`, { waitUntil: 'load' });
      assert(await page.locator('#profile .stats b').first().textContent() === String(IDS.length), 'count not shown at once');
      assert(await page.locator('.is-magnetic, .has-spot').count() === 0, 'pointer effects are on');
      await page.locator('.hl button').first().click(); await page.waitForTimeout(900);
      assert(await steps("document.querySelector('.more-box').getBoundingClientRect().height", "document.querySelector('.reel .more').click()") === 1, 'details move');
      assert(await steps("document.querySelector('#island').getBoundingClientRect().height", "document.querySelector('#island').click()") === 1, 'index moves');
      await page.goto(`${ctx.url}/p/kitchen-guide`, { waitUntil: 'load' }); await page.waitForTimeout(200);
      assert(await steps("document.getElementById('tab-diagrams').getBoundingClientRect().left", "document.getElementById('t-diagrams').click()") === 1, 'panel moves');
      assert(await steps("getComputedStyle(document.querySelector('.tabs'), '::after').transform", "document.getElementById('t-photos').click()") === 1, 'underline moves');
      await page.goto(`${ctx.url}/data-engineer`, { waitUntil: 'load' });
      assert(await steps("[...document.querySelectorAll('article.project')].map((c) => c.hidden ? '' : c.getBoundingClientRect().top).join()", "document.querySelectorAll('.filters button')[2].click()") === 1, 'filtered cards move');
      assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    });
  }],
];

// CHECK=motion runs only the checks whose name contains it.
export async function run(list = checks.filter(([name]) => name.includes(process.env.CHECK || ''))) {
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
