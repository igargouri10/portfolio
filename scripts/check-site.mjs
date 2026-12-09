// Browser checks. Each prints "ok: name" or "FAIL: name — reason"; exit 1 on any FAIL.
// Later tasks push more entries onto `checks`.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROLES = ['data-analyst', 'data-engineer', 'football-data'];
const NO_WEBGL = () => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) {
    return /webgl/i.test(t) ? null : orig.call(this, t, ...a);
  };
};

function assert(cond, msg) { if (!cond) throw new Error(msg); }
function noDesk({ warns, requests }) {
  assert(!requests.some((u) => u.includes('/js/desk.js')), 'desk.js was requested');
  assert(warns.length === 0, `console.warn: ${warns.join(' | ')}`);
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
];

export async function run(list = checks) {
  const server = await startServer({ port: 0 });
  const browser = await chromium.launch();
  let failed = 0;
  for (const [name, fn] of list) {
    try { await fn({ url: server.url, browser }); console.log(`ok: ${name}`); }
    catch (e) { failed++; console.log(`FAIL: ${name} — ${e.message.split('\n')[0]}`); }
  }
  await browser.close();
  await server.close();
  return failed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit((await run()) ? 1 : 0);
