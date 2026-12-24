// Reels home: profile header, project highlights, one snap page per project, then a call to action.
import { PROJECTS, PROJECT_COUNT, LINKS, STATUS } from '/site/data.mjs';
import { DIAGRAMS } from '/site/diagrams.mjs';
import { diagramSvg } from '/site/diagram-svg.mjs';
import { slug, initials, clipsFor, mmss, isCinematic } from '/site/clips.mjs';
import { stageHtml, createStage } from '/js/cinema.js';
import { initPress, countTo, magnetic, spotlight } from '/js/motion.js';

const $ = (s, r = document) => r.querySelector(s);
const ids = Object.keys(PROJECTS);
const GH = 'https://github.com/igargouri10/';
const feed = $('#feed'), island = $('#island'), side = $('#diagram'), sheet = $('#sheet');
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const hue = (id) => (ids.indexOf(id) * 47 + 20) % 360;
const avatar = (id, cls = '') => `<span class="av ${cls}" style="--h:${hue(id)}" aria-hidden="true">${initials(id)}</span>`;
let muted = true, cur = -1;

function diagramHtml(i) {
  const p = PROJECTS[ids[i]], d = DIAGRAMS[ids[i]];
  if (!d) return '';
  return `<p class="eyebrow">${d.kind} · draft</p><h2>${esc(p.title)}</h2>${diagramSvg(d)}<p class="note">Drawn from the project's stack and description. To be verified against the code.</p>`;
}

const RESUMES = [['Data Analyst & BI', 'resumes/Ismail_Gargouri_Resume_Data_Analyst_BI.pdf'], ['Data Engineer', 'resumes/Ismail_Gargouri_Resume_Data_Engineer.pdf'], ['Football Data', 'resumes/Ismail_Gargouri_Resume_Football_Data.pdf']];
const resumeLinks = (cls) => RESUMES.map(([t, f]) => `<a class="${cls}" href="/${f}" download>${esc(t)}</a>`).join('');

const profile = `<section class="profile" id="profile" aria-label="Profile">
  <div class="p-top">
    <span class="av av-me" style="--h:38">IG</span>
    <ul class="stats"><li><b>${ids.length}</b>projects</li><li><b>${ids.length}</b>reels</li><li><b>2</b>papers</li></ul>
  </div>
  <h1>Ismail Gargouri</h1>
  <p class="role">Data quality · Data engineering · Football data</p>
  <p class="bio">I test data before anyone sees it. ${PROJECT_COUNT} projects, each with a walkthrough: scroll to watch, tap a project name for its profile.</p>
  <p class="status">${esc(STATUS)}</p>
  <div class="p-btns">
    <details class="menu"><summary>Resume</summary><div>${resumeLinks('')}</div></details>
    <a class="btn" href="${LINKS.linkedin}" target="_blank" rel="me noopener">LinkedIn</a>
    <a class="btn" href="${LINKS.github}" target="_blank" rel="me noopener">GitHub</a>
  </div>
  <ul class="hl" aria-label="Projects">${ids.map((id, i) => `<li><button type="button" data-go="${i}" title="${esc(PROJECTS[id].title)}">${avatar(id, 'av-ring')}<span>${esc(PROJECTS[id].short || PROJECTS[id].title)}</span></button></li>`).join('')}</ul>
</section>`;

const reelsHtml = ids.map((id, i) => {
  const p = PROJECTS[id], clip = clipsFor(id)[0], cine = isCinematic(id);
  const links = [];
  if (p.live) links.push(`<a href="${esc(p.live)}" target="_blank" rel="noopener">Live</a>`);
  if (p.repo) links.push(`<a href="${GH}${esc(p.repo)}" target="_blank" rel="noopener">Code</a>`);
  if (p.paper) links.push(`<a href="${esc(p.paper)}" target="_blank" rel="noopener">Paper</a>`);
  const story = !!clip.phone;
  return `<section class="reel${story ? ' is-story' : ''}" data-i="${i}" aria-label="${esc(p.title)}">
    <div class="bg" style="background-image:url(/${esc(clip.poster)})"></div>
    <a class="acct" href="/p/${slug(id)}"><span class="acct-l">${avatar(id)}<span><b>@${esc(slug(id))}</b><i>${esc(p.short || '')}</i></span></span><span class="acct-r">View profile</span></a>
    ${cine ? `<div class="cine-wrap">${stageHtml(clip)}</div>` : `<div class="clip"><video playsinline muted loop preload="none" poster="/${esc(clip.poster)}" data-src="/${esc(clip.video)}" aria-label="Walkthrough video of ${esc(p.title)}"></video><span class="bar"><i></i></span><span class="paused" aria-hidden="true"></span></div>`}
    <div class="rail">
      <button type="button" class="r-btn mute" aria-label="Sound" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 9a4 4 0 0 1 0 6"/><path class="on far" d="M18.5 6.5a8 8 0 0 1 0 11"/><path class="off" d="M17 9l5 6M22 9l-5 6"/></svg><span>Sound</span></button>
      <button type="button" class="r-btn dia" aria-label="Diagram"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="6" rx="1.5"/><rect x="14" y="15" width="7" height="6" rx="1.5"/><path d="M6.5 9v3.5h11V15"/></svg><span>Diagram</span></button>
    </div>
    <div class="info">
      <p class="num">${story ? `Part 1 of ${clip.parts} · next: ${esc(clip.next || '')}` : `${pad(i + 1)} / ${pad(ids.length)} · ${mmss(clip.seconds)}${cine ? ` · ${esc(clip.title)}` : ''}`}</p>
      <div class="info-head"><h2>${esc(p.title)}</h2><button type="button" class="more" aria-expanded="false" aria-controls="more-${i}" aria-label="Details of ${esc(p.title)}"><i aria-hidden="true"></i></button></div>
      <div class="more-box" id="more-${i}"><div class="more-in"><p>${esc(p.text)}</p>${story && p.results ? `<p class="more-res">${esc(p.results)}</p>` : ''}<p class="more-tools">${(story ? p.stack : p.stack.slice(4)).map(esc).join(' · ')}</p></div></div>
      <p class="text">${esc(story ? p.premise : (p.results || p.text))}</p>
      <ul class="chips">${p.stack.slice(0, 4).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      <p class="acts">${story ? `<a class="story-btn" href="/p/${slug(id)}#story">Watch the story</a>` : ''}${links.join('')}</p>
    </div>
  </section>`;
}).join('');

const cta = `<section class="cta" id="cta" aria-label="Contact and resumes">
  <p class="eyebrow">That's all ${ids.length} projects</p>
  <h2>Open to data quality and data engineering roles</h2>
  <p class="bio">Open to relocation. ${esc(STATUS.replace('Open to relocation. ', ''))}</p>
  <div class="cta-links">
    <a class="big" href="${LINKS.linkedin}" target="_blank" rel="me noopener">LinkedIn</a>
    <a class="big" href="${LINKS.youtube}" target="_blank" rel="me noopener">YouTube</a>
    <a class="big" href="${LINKS.github}" target="_blank" rel="me noopener">GitHub</a>
  </div>
  <p class="eyebrow">Resume, by role</p>
  <div class="cta-links">${resumeLinks('big ghost')}</div>
  <button type="button" class="top" id="to-top">Back to the top</button>
</section>`;

feed.innerHTML = profile + reelsHtml + cta;
const reels = [...feed.querySelectorAll('.reel')];
const videos = reels.map((r) => $('video', r));
const stages = reels.map((r, i) => { const el = $('.cine', r); return el ? createStage(el, clipsFor(ids[i])[0]) : null; });
$('#tot').textContent = pad(ids.length);
$('#index').innerHTML = ids.map((id, i) => `<li><button type="button" data-go="${i}"><b>${pad(i + 1)}</b> ${esc(PROJECTS[id].short || PROJECTS[id].title)}</button></li>`).join('');

function load(i) {
  if (stages[i]) { stages[i].preload(); return; }
  const v = videos[i];
  if (v && !v.src && v.dataset.src) { v.src = v.dataset.src; v.preload = 'metadata'; }
}
function show(i) {
  if (i === cur) return;
  if (cur >= 0) setMore(cur, false);
  cur = i;
  videos.forEach((v, k) => { if (k !== i) { if (stages[k]) stages[k].deactivate(); else v.pause(); } reels[k].classList.toggle('is-on', k === i); });
  for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < ids.length) load(k);
  const v = videos[i];
  if (stages[i]) stages[i].activate(muted);
  else { v.muted = muted; v.currentTime = 0; v.play().then(() => reels[i].classList.remove('is-paused')).catch(() => reels[i].classList.add('is-paused')); }
  countTo($('#cur'), i + 1, { pad: 2 });
  const html = diagramHtml(i);
  side.innerHTML = html; side.classList.toggle('empty', !html);
  if (!sheet.hidden) fillSheet();
}
reels.forEach((r) => new IntersectionObserver((es) => {
  for (const e of es) if (e.isIntersecting) show(+r.dataset.i);
}, { root: feed, threshold: 0.6 }).observe(r));

videos.forEach((v, i) => {
  if (stages[i]) return;
  v.addEventListener('timeupdate', () => { const b = $('.bar i', v.parentElement); if (b && v.duration) b.style.width = (v.currentTime / v.duration * 100) + '%'; });
});
addEventListener('resize', () => stages.forEach((st) => st && st.resize()));
feed.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { goto(+g.dataset.go); return; }
  if (e.target.closest('#to-top')) { feed.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const r = e.target.closest('.reel');
  if (!r) return;
  const v = videos[+r.dataset.i];
  if (e.target.closest('.mute')) { setMuted(!muted); return; }
  if (e.target.closest('.dia')) { openSheet(); return; }
  if (e.target.closest('.more')) { setMore(+r.dataset.i); return; }
  if (e.target.closest('a')) return;
  if (e.target.closest('.cine')) { stages[+r.dataset.i].toggle(); return; }
  if (e.target.closest('.clip')) {
    if (v.paused) { v.play(); r.classList.remove('is-paused'); } else { v.pause(); r.classList.add('is-paused'); }
  }
});
// The info card of a reel grows into the project's description, result and tools.
function setMore(i, open = !reels[i].classList.contains('is-more')) {
  reels[i].classList.toggle('is-more', open);
  $('.more', reels[i]).setAttribute('aria-expanded', String(open));
}
function setMuted(m) {
  muted = m;
  videos.forEach((v) => { v.muted = m; });
  stages.forEach((st) => st && st.setMuted(m));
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
island.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('[data-go]')) { e.preventDefault(); toggleIsland(); } });
function fillSheet() { $('#sheet-title').textContent = PROJECTS[ids[cur]].title; $('#sheet-body').innerHTML = diagramHtml(cur) || '<p class="note">No diagram yet.</p>'; }
function openSheet() { fillSheet(); sheet.hidden = false; $('#sheet-close').focus(); }
function closeSheet() { sheet.hidden = true; }
$('#sheet-close').addEventListener('click', closeSheet);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('summary')) return;
  if (e.key === 'Escape') { closeSheet(); toggleIsland(false); if (cur >= 0) setMore(cur, false); }
  else if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); goto(Math.max(cur, 0) + (feed.scrollTop < reels[0].offsetTop - 40 ? 0 : 1)); }
  else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); if (cur <= 0) feed.scrollTo({ top: 0, behavior: 'smooth' }); else goto(cur - 1); }
  else if (e.key === 'm') setMuted(!muted);
  else if (e.key === 'd' && matchMedia('(max-width: 1100px)').matches) (sheet.hidden ? openSheet() : closeSheet());
});
feed.addEventListener('scroll', () => { $('#hint').classList.add('gone'); }, { once: true });

initPress();
for (const b of feed.querySelectorAll('.stats b')) countTo(b, +b.textContent, { from: 0 });
magnetic($('#profile .menu summary')); magnetic($('#profile a.btn'));
spotlight($('#profile'));

const start = ids.findIndex((id) => slug(id) === location.hash.slice(1));
if (start >= 0) reels[start].scrollIntoView(); else show(0);
