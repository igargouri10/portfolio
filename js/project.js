// Project profile: tabs and a vertical player for the reel tiles (cinematic clips play through the virtual camera).
import { PROJECTS } from '/site/data.mjs';
import { clipsFor } from '/site/clips.mjs';
import { stageHtml, createStage } from '/js/cinema.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tabs = [...document.querySelectorAll('[role=tab]')];
const panels = tabs.map((t) => $('#' + t.getAttribute('aria-controls')));
document.documentElement.classList.add('js');
function select(i) {
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); panels[k].hidden = k !== i; });
}
tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
select(0);

const player = $('#player'), holder = $('#p-stage');
let opener = null, items = [], io = null, cur = -1, muted = false;
function slideHtml(clip, i) {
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
    return { clip, el, stage: cine ? createStage(cine, clip) : null, video: cine ? null : $('video', el) };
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
$('#p-close').addEventListener('click', close);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) close(); });
addEventListener('resize', () => items.forEach((it) => it.stage?.resize()));

// Diagram carousel: dots follow the scroll position.
const car = $('.carousel');
if (car) {
  const slides = [...car.children];
  if (slides.length > 1) {
    const dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = slides.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('');
    car.after(dots);
    car.addEventListener('scroll', () => { const k = Math.round(car.scrollLeft / car.clientWidth); [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k)); }, { passive: true });
    car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') car.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * car.clientWidth, behavior: 'smooth' }); });
  }
}
