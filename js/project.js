// Project profile: tabs and a vertical player for the reel tiles (cinematic clips play through the virtual camera).
import { PROJECTS } from '/site/data.mjs';
import { clipsFor } from '/site/clips.mjs';
import { stageHtml, createStage } from '/js/cinema.js';
import { initPress, spotlight, reduced } from '/js/motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tabs = [...document.querySelectorAll('[role=tab]')];
const panels = tabs.map((t) => $('#' + t.getAttribute('aria-controls')));
document.documentElement.classList.add('js');
// The panels sit side by side on one track, so a later tab comes in from the right and an earlier one from the left. The
// position on the track is read from the screen each time: pressing another tab half way carries on from there.
const tablist = $('[role=tablist]'), pager = $('.panels');
let active = 0;
function settle() {
  panels.forEach((p, k) => { p.hidden = k !== active; p.inert = false; p.style.transform = ''; p.style.transition = ''; });
}
function placeInk() { // one underline, moved and resized to the label of the selected tab
  const r = document.createRange(); r.selectNodeContents(tabs[active]);
  const a = r.getBoundingClientRect(), b = tablist.getBoundingClientRect();
  if (!b.width) return;
  tablist.style.setProperty('--ink-x', `${a.left - b.left}px`);
  tablist.style.setProperty('--ink-w', String(a.width / b.width));
}
function select(i) {
  const from = active; active = i;
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
  placeInk();
  const W = pager.clientWidth, at = from - new DOMMatrix(getComputedStyle(panels[from]).transform).e / (W || 1);
  if (reduced() || Math.abs(at - i) < 0.001) { settle(); return; }
  const lo = Math.min(Math.floor(at), i), hi = Math.max(Math.ceil(at), i);
  panels.forEach((p, k) => {
    p.hidden = k < lo || k > hi; p.inert = k !== i;
    p.style.transition = 'none'; p.style.transform = `translateX(${(k - at) * 100}%)`;
  });
  void pager.offsetWidth;
  panels.forEach((p, k) => { p.style.transition = ''; p.style.transform = `translateX(${(k - i) * 100}%)`; });
}
pager.addEventListener('transitionend', (e) => { if (e.target === panels[active] && e.propertyName === 'transform') settle(); });
tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
tablist.addEventListener('keydown', (e) => {
  const to = { ArrowRight: (active + 1) % tabs.length, ArrowLeft: (active + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); select(to); tabs[to].focus();
});
select(0);
document.fonts?.ready.then(placeInk);
addEventListener('resize', placeInk);
requestAnimationFrame(() => requestAnimationFrame(() => tablist.classList.add('is-ready'))); // the first placement does not slide
initPress();
spotlight($('.p-head'));

const player = $('#player'), holder = $('#p-stage');
let opener = null, items = [], io = null, cur = -1, muted = false;
function slideHtml(clip, i) {
  if (clip.phone) return `<section class="pslide story" data-i="${i}" aria-label="${clip.title}">${stageHtml(clip)}</section>`;
  const body = clip.cinematic ? stageHtml(clip) : `<video class="plain" playsinline loop controls preload="none" poster="/${clip.poster}" data-src="/${clip.video}"></video>`;
  return `<section class="pslide" data-i="${i}" aria-label="${clip.title}"><div class="ptitle">${clip.title}<span>${i + 1} / ${'{N}'}</span></div>${body}</section>`;
}
function setCur(i) {
  if (i === cur) return;
  items.forEach((it, k) => { if (k !== i) it.stage ? it.stage.deactivate() : it.video?.pause(); });
  cur = i;
  const it = items[i]; if (!it) return;
  $('#p-title').textContent = it.clip.title;
  if (it.stage) it.stage.activate(muted);
  else { if (!it.video.src) it.video.src = it.video.dataset.src; it.video.currentTime = it.clip.start || 0; it.video.play().catch(() => {}); }
  // warm the next slide
  const nx = items[i + 1]; if (nx?.stage) nx.stage.preload();
}
function open(tile) {
  opener = tile;
  const id = tile.dataset.id, start = +tile.dataset.n, clips = clipsFor(id);
  holder.innerHTML = `<div class="pfeed" id="pfeed" tabindex="0">${clips.map((c, i) => slideHtml(c, i).replace('{N}', clips.length)).join('')}</div>`;
  const feed = $('#pfeed');
  items = clips.map((clip, i) => {
    const el = $$('.pslide', feed)[i], cine = $('.cine', el);
    return { clip, el, stage: cine ? createStage(cine, clip, { onEnd: () => i + 1 < clips.length ? (items[i + 1].el.scrollIntoView({ behavior: 'smooth' }), true) : false }) : null, video: cine ? null : $('video', el) };
  });
  player.hidden = false; $('#page').inert = true; cur = -1;
  io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && e.intersectionRatio > 0.6) setCur(+e.target.dataset.i); }, { root: feed, threshold: [0.6] });
  items.forEach((it) => io.observe(it.el));
  feed.addEventListener('click', (e) => { const it = items[cur]; if (e.target.closest('.cine') && it?.stage) it.stage.toggle(); });
  feed.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); items[Math.min(cur + 1, items.length - 1)].el.scrollIntoView({ behavior: 'smooth' }); }
    if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); items[Math.max(cur - 1, 0)].el.scrollIntoView({ behavior: 'smooth' }); }
  });
  items[start].el.scrollIntoView(); setCur(start);
  feed.focus({ preventScroll: true });
}
function close() {
  io?.disconnect(); items.forEach((it) => { it.stage?.deactivate(); it.video?.pause(); }); items = []; cur = -1;
  holder.innerHTML = '';
  player.hidden = true; $('#page').inert = false; opener?.focus();
}
for (const t of document.querySelectorAll('.tile')) t.addEventListener('click', (e) => { e.preventDefault(); open(t); });
if (location.hash === '#story') { const t = document.querySelector('.tile'); if (t) open(t); } // arrive from "Watch the story"
$('#p-close').addEventListener('click', close);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) close(); });
addEventListener('resize', () => items.forEach((it) => it.stage?.resize()));

// Diagram carousel: swipe on touch, drag with a mouse, arrow buttons, clickable dots, arrow keys.
const car = $('.carousel');
if (car) {
  const slides = [...car.children], n = slides.length;
  if (n > 1) {
    const wrap = document.createElement('div'); wrap.className = 'car-wrap';
    car.before(wrap); wrap.append(car);
    const mk = (cls, label, txt) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'car-btn ' + cls; b.setAttribute('aria-label', label); b.textContent = txt; wrap.append(b); return b; };
    const prev = mk('prev', 'Previous diagram', '‹'), next = mk('next', 'Next diagram', '›');
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('role', 'group'); dots.setAttribute('aria-label', 'Choose a diagram');
    dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Diagram ${i + 1} of ${n}"${i ? '' : ' class="on"'}></button>`).join('');
    wrap.after(dots);
    const idx = () => Math.round(car.scrollLeft / car.clientWidth);
    const go = (i) => car.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * car.clientWidth, behavior: 'smooth' });
    const sync = () => { const k = idx(); [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k)); prev.disabled = k === 0; next.disabled = k === n - 1; };
    prev.onclick = () => go(idx() - 1); next.onclick = () => go(idx() + 1);
    [...dots.children].forEach((d, i) => { d.onclick = () => go(i); });
    car.addEventListener('scroll', sync, { passive: true });
    car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(idx() + (e.key === 'ArrowRight' ? 1 : -1)); } });
    // mouse drag (touch already swipes natively)
    let down = null;
    car.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) down = { x: e.clientX, left: car.scrollLeft, moved: false }; });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) { down.moved = true; car.classList.add('drag'); } if (down.moved) car.scrollLeft = down.left - dx; });
    addEventListener('pointerup', () => { if (!down) return; const moved = down.moved; down = null; car.classList.remove('drag'); if (moved) go(idx()); });
    sync();
  }
}

// Swipe sideways on the profile to go back to the feed (either direction). Ignored on the diagram carousel, which scrolls
// sideways itself, and while the reel player is open.
{
  const page = $('#page'), back = $('.back'), player = $('#player');
  let t0 = null;
  page.addEventListener('touchstart', (e) => {
    t0 = e.touches.length === 1 && !e.target.closest('.carousel') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  page.addEventListener('touchend', (e) => {
    if (!t0 || !back || (player && !player.hidden)) return;
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
    t0 = null;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) { back.classList.add('swiped'); location.href = back.href; }
  }, { passive: true });
}
