// Generates the gallery home page and the three role pages from site/data.mjs.
// Output is committed (Vercel serves static files), so it must be byte-stable.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS, PROJECT_COUNT, ROLES, LINKS, STATUS, PAPERS } from '../site/data.mjs';
import { DIAGRAMS } from '../site/diagrams.mjs';
import { diagramSvg, sequenceSvg, erSvg, classSvg } from '../site/diagram-svg.mjs';
import { slug, initials, clipsFor, mmss } from '../site/clips.mjs';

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
  if (p.live) links.push(`<a class="btn" href="${esc(p.live)}" target="_blank" rel="noopener">Live site</a>`);
  if (p.repo) links.push(`<a class="btn" href="${GH}/${esc(p.repo)}" target="_blank" rel="noopener">Code</a>`);
  if (p.paper) links.push(`<a class="btn" href="${esc(p.paper)}" target="_blank" rel="noopener">Paper</a>`);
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


const socialLinks = () => Object.values(ICONS).map(([name, href]) =>
  `      <a href="${esc(href)}" rel="me noopener" data-dance>${name}</a>`).join('\n');

// One gallery card. Without JS (or with reduced motion / no WebGL) these render as a plain grid
// with the text visible; the walking gallery reads the .card-info block for its side panel.
function cardHtml(id, i, total) {
  const p = PROJECTS[id];
  const links = [];
  if (p.live) links.push(`<a href="${esc(p.live)}" target="_blank" rel="noopener">Live site</a>`);
  if (p.repo) links.push(`<a href="${GH}/${esc(p.repo)}" target="_blank" rel="noopener">Code</a>`);
  if (p.paper) links.push(`<a href="${esc(p.paper)}" target="_blank" rel="noopener">Paper</a>`);
  return `    <li class="card" data-id="${esc(id)}" data-i="${i}" data-short="${esc(p.short)}">
      <a class="card-link" href="/${esc(p.video)}" data-video="/${esc(p.video)}" data-poster="/${esc(p.poster)}"><img src="/${esc(p.poster)}" alt="Walkthrough of ${esc(p.title)}" width="1280" height="720" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async"></a>
      <div class="card-info">
        <p class="card-num">${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</p>
        <h3>${esc(p.title)}</h3>
        <p class="card-text">${esc(p.text)}</p>
${p.results ? `        <p class="card-results">${esc(p.results)}</p>\n` : ''}        ${chips(p.stack)}
        <p class="card-links">${links.join(' ')}</p>
      </div>
    </li>`;
}

const papersHtml = () => `    <ul class="papers">
${PAPERS.map((p) => `      <li><span class="paper-title">${p.href ? `<a href="${esc(p.href)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</span><span class="caption">${esc(p.venue)}</span></li>`).join('\n')}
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
  const [roleTpl, galleryTpl] = await Promise.all([
    readFile(join(HERE, 'templates/role.html'), 'utf8'),
    readFile(join(HERE, 'templates/gallery.html'), 'utf8'),
  ]);
  for (const r of Object.values(roles)) await must(join(root, r.resume));

  const written = [];
  const roleLinks = Object.entries(roles).map(([slug, r]) =>
    `      <a href="/${slug}">${esc(r.title)}</a>`).join('\n');
  const ids = Object.keys(PROJECTS);
  written.push(await write(join(out, 'gallery', 'index.html'), fill(galleryTpl, {
    description: 'Ismail Gargouri: data quality, data engineering and football data. Walk the gallery and watch a walkthrough of each project.',
    url: `${SITE}/gallery`, image: `${SITE}/og/home.png`,
    bio: `Data quality and data engineering, with a football-data thesis behind it. ${PROJECT_COUNT} projects, each with a recorded walkthrough.`,
    social: socialLinks(), roles: roleLinks, count: String(ids.length).padStart(2, '0'),
    cards: ids.map((id, i) => cardHtml(id, i, ids.length)).join('\n'),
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

// One profile page per project: p/<repo>/index.html. Each project is an "account" with reels and diagrams.
const VERIFIED = JSON.parse(await readFile(join(HERE, 'site/verified-diagrams.json'), 'utf8').catch(() => '{}'));

export async function buildProjectPages({ out = HERE } = {}) {
  const tpl = await readFile(join(HERE, 'templates/project.html'), 'utf8');
  const written = [];
  const ids = Object.keys(PROJECTS);
  for (const id of ids) {
    const p = PROJECTS[id], clips = clipsFor(id), d = DIAGRAMS[id];
    const links = [];
    if (p.live) links.push(`<a class="btn" href="${esc(p.live)}" target="_blank" rel="noopener">Live site</a>`);
    links.push(`<a class="btn" href="${GH}/${esc(p.repo)}" target="_blank" rel="noopener">Code</a>`);
    if (p.paper) links.push(`<a class="btn" href="${esc(p.paper)}" target="_blank" rel="noopener">Paper</a>`);
    const tiles = clips.map((c, i) => `            <li><a class="tile" href="/${esc(c.video)}" data-id="${id}" data-n="${i}" data-video="/${esc(c.video)}" data-poster="/${esc(c.poster)}" data-title="${esc(c.title)}"><img src="/${esc(c.thumb || c.poster)}" alt="" width="360" height="${c.thumb ? 640 : 202}" loading="lazy"><span class="dur">${mmss(c.seconds)}</span><span class="cap">${c.part ? `Part ${c.part} · ` : ''}${esc(c.title)}</span></a></li>`).join('\n');
    // Slides of the Diagrams carousel: the draft architecture, then the diagrams verified against the code (site/verified-diagrams.json).
    const v = VERIFIED[p.repo] || {};
    const slides = [];
    const fig = (kind, title, svg, note) => `            <figure class="slide" role="group" aria-roledescription="slide"><figcaption class="caption">${esc(kind)}</figcaption>${svg}<p class="note">${note}</p></figure>`;
    const src = (x) => { // group file:line pairs by file
      const by = new Map();
      for (const q of x.sources) { const m = /^(.*?)(?::(\d+(?:-\d+)?))?$/.exec(q); by.set(m[1], [...(by.get(m[1]) || []), m[2]].filter(Boolean)); }
      return `Verified against the code: ${[...by].map(([f, l]) => `<code>${esc(f)}${l.length ? ':' + esc(l.join(',')) : ''}</code>`).join(', ')}.`;
    };
    if (v.sequence) slides.push(fig('Sequence · ' + v.sequence.title, v.sequence.title, sequenceSvg(v.sequence), src(v.sequence)));
    if (v.er) slides.push(fig('Data model · ' + v.er.title, v.er.title, erSvg(v.er), src(v.er)));
    if (v.class) slides.push(fig('Classes · ' + v.class.title, v.class.title, classSvg(v.class), src(v.class)));
    if (d) slides.push(fig(`${d.kind} · draft`, d.kind, diagramSvg(d), "Drawn from the project's stack and description. Not yet checked against the code."));
    const photos = clips.filter((c) => c.phone).map((c) => `            <li><figure><img src="/walkthroughs/stills/${slug(id)}-${c.part}.jpg" alt="${esc(p.title)}: ${esc(c.title)}" width="540" height="1169" loading="lazy"><figcaption>Part ${c.part} · ${esc(c.title)}</figcaption></figure></li>`).join('\n');
    const diagrams = slides.length
      ? `          <div class="carousel" role="region" aria-roledescription="carousel" aria-label="Diagrams of ${esc(p.title)}" tabindex="0">\n${slides.join('\n')}\n          </div>`
      : '          <p class="note">No diagram yet.</p>';
    written.push(await write(join(out, 'p', slug(id), 'index.html'), fill(tpl, {
      handle: slug(id), title: p.title, text: p.text, description: p.text.slice(0, 200), hue: String((ids.indexOf(id) * 47 + 20) % 360),
      url: `${SITE}/p/${slug(id)}`, image: `${SITE}/${p.poster}`, initials: initials(id),
      clipCount: String(clips.length), diagramCount: String(slides.length), stackCount: String(p.stack.length),
      results: p.results ? `          <p class="results">${esc(p.results)}</p>\n` : '',
      stack: p.stack.map((x) => `<li>${esc(x)}</li>`).join(''), links: links.join(' '), tiles, diagrams, photos,
    })));
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = [...await buildPages(), ...await buildProjectPages()];
  console.log(files.map((f) => f.replace(HERE + '/', '')).join('\n'));
}
