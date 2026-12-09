// Renders og/<role>.png (1200x630) and og/home.png from a small HTML card.
import { readFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ROLES } from '../site/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = async (w) => (await readFile(join(ROOT, `vendor/inter/inter-latin-${w}-normal.woff2`))).toString('base64');

const card = (caption, big, fonts) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:400;src:url(data:font/woff2;base64,${fonts[400]})}
@font-face{font-family:Inter;font-weight:600;src:url(data:font/woff2;base64,${fonts[600]})}
html,body{margin:0}body{width:1200px;height:630px;background:#F2F1EE;font-family:Inter;color:#09090A;position:relative}
.rule{position:absolute;left:80px;right:80px;top:80px;border-top:1px solid #DCDAD6}
.cap{position:absolute;left:80px;top:108px;font-size:22px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#4C4C50}
.name{position:absolute;left:80px;bottom:200px;font-size:60px;font-weight:600;letter-spacing:-.02em;color:#4C4C50}
.big{position:absolute;left:80px;bottom:80px;right:80px;font-size:96px;font-weight:600;letter-spacing:-.03em;line-height:1.05}
.dot{position:absolute;right:80px;top:100px;width:36px;height:36px;border-radius:50%;background:#09090A}
</style><div class="rule"></div><div class="cap">${caption}</div><div class="dot"></div><div class="name">Ismail Gargouri</div><div class="big">${big}</div>`;

const esc = (s) => s.replace(/&/g, '&amp;');
const fonts = { 400: await font(400), 600: await font(600) };
await mkdir(join(ROOT, 'og'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const jobs = [['home', 'Portfolio', 'Data, engineering<br>and football'],
  ...Object.entries(ROLES).map(([slug, r]) => [slug, 'Portfolio', esc(r.title)])];
for (const [slug, cap, big] of jobs) {
  await page.setContent(card(cap, big, fonts));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(ROOT, 'og', `${slug}.png`) });
  console.log(`og/${slug}.png`);
}
await browser.close();
