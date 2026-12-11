// Project profile: tabs and a vertical player for the reel tiles (cinematic clips play through the virtual camera).
import { PROJECTS } from '/site/data.mjs';
import { clipsFor } from '/site/clips.mjs';
import { stageHtml, createStage } from '/js/cinema.js';

const $ = (s, r = document) => r.querySelector(s);
const tabs = [...document.querySelectorAll('[role=tab]')];
const panels = tabs.map((t) => $('#' + t.getAttribute('aria-controls')));
document.documentElement.classList.add('js');
function select(i) {
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); panels[k].hidden = k !== i; });
}
tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
select(0);

const player = $('#player'), holder = $('#p-stage');
let opener = null, stage = null, plain = null;
function open(tile) {
  opener = tile;
  const clip = clipsFor(tile.dataset.id)[+tile.dataset.n];
  $('#p-title').textContent = tile.dataset.title;
  player.hidden = false; $('#page').inert = true;
  if (clip.cinematic) {
    holder.innerHTML = stageHtml(clip);
    stage = createStage($('.cine', holder), clip);
    stage.activate(false);
    holder.onclick = () => stage.toggle();
  } else {
    holder.innerHTML = `<video class="plain" playsinline loop controls poster="${tile.dataset.poster}" src="${tile.dataset.video}"></video>`;
    plain = $('video', holder); plain.play().catch(() => {});
  }
  $('#p-close').focus();
}
function close() {
  stage?.deactivate(); stage = null; plain?.pause(); plain = null;
  holder.innerHTML = '';
  player.hidden = true; $('#page').inert = false; opener?.focus();
}
for (const t of document.querySelectorAll('.tile')) t.addEventListener('click', (e) => { e.preventDefault(); open(t); });
$('#p-close').addEventListener('click', close);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) close(); });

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
