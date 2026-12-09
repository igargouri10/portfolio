// Generates index.html and the three role pages from site/data.mjs.
// Output is committed (Vercel serves static files), so it must be byte-stable.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS, ROLES, LINKS, STATUS, PAPERS } from '../site/data.mjs';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://ismail-gargouri.vercel.app';
const GH = 'https://github.com/igargouri10';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// {{{x}}} inserts raw html, {{x}} inserts escaped text.
function fill(tpl, vars) {
  return tpl
    .replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => vars[k] ?? '')
    .replace(/\{\{(\w+)\}\}/g, (_, k) => esc(vars[k] ?? ''));
}

const ICONS = {
  linkedin: ['LinkedIn', LINKS.linkedin, '<path d="M4.5 9.5h3v10h-3zM6 4.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zM10 9.5h2.9v1.4c.5-.9 1.6-1.6 3.1-1.6 3 0 3.5 2 3.5 4.4v5.8h-3v-5.1c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6v5.2h-3z"/>'],
  youtube: ['YouTube', LINKS.youtube, '<path d="M21 8.2c-.2-1-.9-1.6-1.8-1.8C17.6 6 12 6 12 6s-5.6 0-7.2.4C3.900 6.600 3.200 7.200 3 8.200 2.700 9.700 2.700 12 2.700 12s0 2.300.3 3.800c.2 1 .9 1.600 1.800 1.800C6.400 18 12 18 12 18s5.600 0 7.200-.4c.9-.2 1.600-.8 1.800-1.800.3-1.500.3-3.800.3-3.800s0-2.300-.3-3.800zM10.300 14.700V9.300L15 12z"/>'],
  github: ['GitHub', LINKS.github, '<path d="M12 3a9 9 0 0 0-2.850 17.540c.45.080.62-.2.62-.43v-1.500c-2.500.54-3.030-1.200-3.030-1.200-.41-1.040-1-1.320-1-1.320-.82-.56.06-.55.06-.55.900.06 1.380.93 1.380.93.800 1.380 2.100.98 2.620.75.080-.58.310-.98.570-1.200-2-.23-4.100-1-4.100-4.450 0-.98.350-1.790.930-2.420-.09-.23-.4-1.150.09-2.390 0 0 .76-.24 2.480.93a8.600 8.600 0 0 1 4.520 0c1.720-1.170 2.480-.93 2.480-.93.490 1.240.18 2.160.09 2.390.58.630.930 1.440.930 2.420 0 3.460-2.110 4.220-4.120 4.440.32.280.610.830.610 1.670v2.480c0 .24.160.52.620.43A9 9 0 0 0 12 3z"/>'],
};

const icons = () => Object.values(ICONS).map(([name, href, path]) =>
  `    <a class="icon" href="${esc(href)}" rel="me noopener" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">${path}</svg></a>`).join('\n');

const chips = (stack) => `<ul class="stack">${stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;

function projectHtml(id, n) {
  const p = PROJECTS[id];
  const links = [];
  if (p.live) links.push(`<a class="btn" href="${esc(p.live)}" rel="noopener">Live site</a>`);
  if (p.repo) links.push(`<a class="btn" href="${GH}/${esc(p.repo)}" rel="noopener">Code</a>`);
  if (p.paper) links.push(`<a class="btn" href="${esc(p.paper)}" rel="noopener">Paper</a>`);
  if (p.video) links.push(`<a class="btn" href="/${esc(p.video)}">Play walkthrough</a>`);
  const img = p.poster
    ? `      <img class="poster" src="/${esc(p.poster)}" alt="Walkthrough poster for ${esc(p.title)}" width="1280" height="720" loading="lazy" decoding="async">\n`
    : '';
  return `    <article class="project" data-id="${esc(id)}">
${img}      <div class="body">
        <p class="caption num">${String(n).padStart(2, '0')}</p>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.text)}</p>
${p.results ? `        <p class="results">${esc(p.results)}</p>\n` : ''}        ${chips(p.stack)}
        <p class="links">${links.join(' ')}</p>
      </div>
    </article>`;
}

const papersHtml = () => `    <ul class="papers">
${PAPERS.map((p) => `      <li><span class="paper-title">${p.href ? `<a href="${esc(p.href)}" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</span><span class="caption">${esc(p.venue)}</span></li>`).join('\n')}
    </ul>`;

const skillsHtml = (skills) => skills.map((s) =>
  `      <div><dt class="caption">${esc(s.group)}</dt><dd>${s.items.map(esc).join(', ')}</dd></div>`).join('\n');

async function must(path) {
  try { await access(path); } catch { throw new Error(`Missing resume file: ${path}`); }
}

async function write(file, html) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  return file;
}

export async function buildPages({ root = HERE, out = root, roles = ROLES } = {}) {
  const [roleTpl, roadTpl] = await Promise.all([
    readFile(join(HERE, 'templates/role.html'), 'utf8'),
    readFile(join(HERE, 'templates/road.html'), 'utf8'),
  ]);
  for (const r of Object.values(roles)) await must(join(root, r.resume));

  const written = [];
  const roadLinks = Object.entries(roles).map(([slug, r], i) =>
    `    <a class="road" href="/${slug}"><span class="caption num">${String(i + 1).padStart(2, '0')}</span><span class="road-title">${esc(r.title)}</span><span class="road-text">${esc(r.lede)}</span></a>`).join('\n');
  written.push(await write(join(out, 'index.html'), fill(roadTpl, {
    description: 'Ismail Gargouri: data quality, data engineering and football data. Pick the path that matches the role.',
    url: `${SITE}/`, image: `${SITE}/og/home.png`, icons: icons(), roads: roadLinks,
  })));

  for (const [slug, r] of Object.entries(roles)) {
    const html = fill(roleTpl, {
      slug, title: r.title, lede: r.lede, resume: r.resume, status: STATUS,
      description: r.lede, url: `${SITE}/${slug}`, image: `${SITE}/og/${slug}.png`,
      linkedin: LINKS.linkedin, youtube: LINKS.youtube, github: LINKS.github,
      icons: icons(),
      extra: r.extra ? `    <p class="extra">${esc(r.extra)}</p>\n` : '',
      projects: r.order.map((id, i) => projectHtml(id, i + 1)).join('\n'),
      papers: papersHtml(),
      skills: skillsHtml(r.skills),
    });
    written.push(await write(join(out, slug, 'index.html'), html));
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = await buildPages();
  console.log(files.map((f) => f.replace(HERE + '/', '')).join('\n'));
}
