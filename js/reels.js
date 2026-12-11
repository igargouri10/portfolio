// Reels prototype: each project is one full-height snap page inside a phone frame.
import { PROJECTS } from '/site/data.mjs';
import { DIAGRAMS } from '/site/diagrams.mjs';

const $ = (s, r = document) => r.querySelector(s);
const ids = Object.keys(PROJECTS);
const GH = 'https://github.com/igargouri10/';
const feed = $('#feed'), island = $('#island'), side = $('#diagram'), sheet = $('#sheet');
const pad = (n) => String(n).padStart(2, '0');
let muted = true, cur = -1;

// ---------- diagram renderer (SVG, themed by CSS variables) ----------
function wrapText(t, max) {
  const words = t.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max && line) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  lines.push(line);
  return lines.slice(0, 3);
}
function diagramSvg(d) {
  const W = 340, rowH = 76, nodeH = 44, top = 8;
  const rows = d.layers;
  let out = '';
  rows.forEach(([label, nodes], r) => {
    const y = top + r * rowH;
    const w = (W - 16 - (nodes.length - 1) * 10) / nodes.length;
    out += `<text class="d-label" x="8" y="${y + 9}">${label.toUpperCase()}</text>`;
    nodes.forEach((n, i) => {
      const x = 8 + i * (w + 10), cx = x + w / 2;
      const lines = wrapText(n, Math.max(10, Math.floor(w / 6.2)));
      out += `<rect class="d-node" x="${x}" y="${y + 16}" width="${w}" height="${nodeH}" rx="10"/>`;
      lines.forEach((l, k) => { out += `<text class="d-text" x="${cx}" y="${y + 16 + nodeH / 2 + (k - (lines.length - 1) / 2) * 12 + 4}" text-anchor="middle">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`; });
      if (r < rows.length - 1) out += `<path class="d-arrow" d="M${cx} ${y + 16 + nodeH} V${y + rowH + 12}" marker-end="url(#ah)"/>`;
    });
  });
  const H = top + rows.length * rowH;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.kind} diagram"><defs><marker id="ah" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="d-head"/></marker></defs>${out}</svg>`;
}
function diagramHtml(i) {
  const p = PROJECTS[ids[i]], d = DIAGRAMS[ids[i]];
  if (!d) return '';
  return `<p class="eyebrow">${d.kind} · draft</p><h2>${p.title}</h2>${diagramSvg(d)}<p class="note">Drawn from the project's stack and description. To be verified against the code.</p>`;
}

// ---------- reels ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
feed.innerHTML = ids.map((id, i) => {
  const p = PROJECTS[id];
  const links = [];
  if (p.live) links.push(`<a href="${esc(p.live)}" rel="noopener">Live</a>`);
  if (p.repo) links.push(`<a href="${GH}${esc(p.repo)}" rel="noopener">Code</a>`);
  if (p.paper) links.push(`<a href="${esc(p.paper)}" rel="noopener">Paper</a>`);
  return `<section class="reel" data-i="${i}" aria-label="${esc(p.title)}">
    <div class="bg" style="background-image:url(/${esc(p.poster)})"></div>
    <div class="clip"><video playsinline muted loop preload="none" poster="/${esc(p.poster)}" data-src="/${esc(p.video)}" aria-label="Walkthrough video of ${esc(p.title)}"></video><span class="bar"><i></i></span><span class="paused" aria-hidden="true">▶</span></div>
    <div class="rail">
      <button type="button" class="r-btn mute" aria-label="Sound" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="off" d="M17 9l5 6M22 9l-5 6"/></svg><span>Sound</span></button>
      <button type="button" class="r-btn dia" aria-label="Diagram"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/><path d="M6.5 9v3.5h11V15"/></svg><span>Diagram</span></button>
    </div>
    <div class="info">
      <p class="num">${pad(i + 1)} / ${pad(ids.length)}</p>
      <h2>${esc(p.title)}</h2>
      <p class="text">${esc(p.text)}</p>
      <ul class="chips">${p.stack.slice(0, 5).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      <p class="acts">${links.join('')}</p>
    </div>
  </section>`;
}).join('');
const reels = [...feed.querySelectorAll('.reel')];
const videos = reels.map((r) => $('video', r));
$('#tot').textContent = pad(ids.length);
$('#index').innerHTML = ids.map((id, i) => `<li><button type="button" data-go="${i}"><b>${pad(i + 1)}</b> ${esc(PROJECTS[id].short || PROJECTS[id].title)}</button></li>`).join('');

function load(i) {
  const v = videos[i];
  if (v && !v.src && v.dataset.src) { v.src = v.dataset.src; v.preload = 'metadata'; }
}
function show(i) {
  if (i === cur) return;
  cur = i;
  videos.forEach((v, k) => { if (k !== i) { v.pause(); reels[k].classList.remove('is-on'); } });
  for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < ids.length) load(k);
  const v = videos[i];
  v.muted = muted; v.currentTime = 0;
  v.play().then(() => reels[i].classList.remove('is-paused')).catch(() => reels[i].classList.add('is-paused'));
  reels[i].classList.add('is-on');
  $('#cur').textContent = pad(i + 1);
  const html = diagramHtml(i);
  side.innerHTML = html; side.classList.toggle('empty', !html);
  if (!sheet.hidden) fillSheet();
  history.replaceState(null, '', '#' + ids[i]);
}
reels.forEach((r) => new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) show(+r.dataset.i);
}, { root: feed, threshold: 0.6 }).observe(r));

for (const v of videos) {
  v.addEventListener('timeupdate', () => { const b = $('.bar i', v.parentElement); if (b && v.duration) b.style.width = (v.currentTime / v.duration * 100) + '%'; });
}
feed.addEventListener('click', (e) => {
  const r = e.target.closest('.reel');
  if (!r) return;
  const i = +r.dataset.i, v = videos[i];
  if (e.target.closest('.mute')) { setMuted(!muted); return; }
  if (e.target.closest('.dia')) { openSheet(); return; }
  if (e.target.closest('a')) return;
  if (e.target.closest('.clip')) {
    if (v.paused) { v.play(); r.classList.remove('is-paused'); } else { v.pause(); r.classList.add('is-paused'); }
  }
});
function setMuted(m) {
  muted = m;
  videos.forEach((v) => { v.muted = m; });
  for (const b of feed.querySelectorAll('.mute')) { b.setAttribute('aria-pressed', String(!m)); b.classList.toggle('is-sound', !m); }
}

// ---------- island index, sheet, keys ----------
const goto = (i) => reels[Math.max(0, Math.min(ids.length - 1, i))].scrollIntoView({ behavior: 'smooth' });
function toggleIsland(open = !island.classList.contains('is-open')) {
  island.classList.toggle('is-open', open); island.setAttribute('aria-expanded', String(open));
}
island.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { goto(+g.dataset.go); toggleIsland(false); return; }
  toggleIsland();
});
island.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { if (!e.target.closest('[data-go]')) { e.preventDefault(); toggleIsland(); } } });
function fillSheet() { $('#sheet-title').textContent = PROJECTS[ids[cur]].title; $('#sheet-body').innerHTML = diagramHtml(cur) || '<p class="note">No diagram yet.</p>'; }
function openSheet() { fillSheet(); sheet.hidden = false; $('#sheet-close').focus(); }
function closeSheet() { sheet.hidden = true; }
$('#sheet-close').addEventListener('click', closeSheet);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { closeSheet(); toggleIsland(false); }
  else if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); goto(cur + 1); }
  else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); goto(cur - 1); }
  else if (e.key === 'm') setMuted(!muted);
  else if (e.key === 'd' && matchMedia('(max-width: 1000px)').matches) (sheet.hidden ? openSheet() : closeSheet());
});
feed.addEventListener('scroll', () => { $('#hint').classList.add('gone'); }, { once: true });

const start = ids.indexOf(location.hash.slice(1));
if (start > 0) reels[start].scrollIntoView(); else show(0);
