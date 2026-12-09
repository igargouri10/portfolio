// Accessibility check: axe (WCAG 2.1 A/AA) on /, the road scene, and each role page in desk view, list view and with one sheet open.
// Any violation fails (exit 1). Prints each violation's id, impact and target.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROLES = ['data-analyst', 'data-engineer', 'football-data'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page) {
  return (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
}
async function settle(page, ready) {
  await page.waitForFunction(ready, null, { timeout: 10000 });
  await page.waitForTimeout(500);
}

export async function run() {
  const server = await startServer({ port: 0 });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cases = [];
  cases.push(['/ (road)', async (page) => {
    await page.goto(`${server.url}/`);
    await settle(page, () => /forks into three/.test(document.querySelector('#stage canvas')?.getAttribute('aria-label') || ''));
  }]);
  cases.push(['/ (fallback)', async (page) => {
    await page.goto(`${server.url}/`);
    await page.locator('nav#roads a.road').first().waitFor({ timeout: 10000 });
    if (await page.locator('#stage canvas').count()) throw new Error('canvas present in phone fallback');
  }, { viewport: { width: 390, height: 844 } }]);
  cases.push(['/data-analyst (phone)', async (page) => {
    await page.goto(`${server.url}/data-analyst`);
    await settle(page, () => document.readyState === 'complete');
  }, { viewport: { width: 390, height: 844 } }]);
  for (const r of ROLES) {
    cases.push([`/${r} (desk)`, async (page) => {
      await page.goto(`${server.url}/${r}`);
      await settle(page, () => /On the screen/.test(document.querySelector('#stage canvas')?.getAttribute('aria-label') || ''));
    }]);
    cases.push([`/${r} (list)`, async (page) => {
      await page.addInitScript(() => sessionStorage.setItem('view', 'list'));
      await page.goto(`${server.url}/${r}`);
      await settle(page, () => document.readyState === 'complete');
    }]);
    cases.push([`/${r} (desk, projects sheet open)`, async (page) => {
      await page.goto(`${server.url}/${r}`);
      await settle(page, () => /On the screen/.test(document.querySelector('#stage canvas')?.getAttribute('aria-label') || ''));
      await page.locator('[data-sheet="projects"]').click();
      await page.locator('dialog[open]').waitFor({ timeout: 5000 });
      await page.waitForTimeout(500);
    }]);
  }
  let failed = 0;
  for (const [name, setup, opts] of cases) {
    const ctx = await browser.newContext(opts ?? { viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    try {
      await setup(page);
      const v = await scan(page);
      if (v.length === 0) console.log(`ok: ${name}`);
      else {
        failed++;
        console.log(`FAIL: ${name}`);
        for (const x of v) for (const n of x.nodes) console.log(`  ${x.id} (${x.impact}) ${n.target.join(' ')}`);
      }
    } catch (e) {
      failed++;
      console.log(`FAIL: ${name} — ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  await browser.close();
  await server.close();
  return failed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit((await run()) ? 1 : 0);
