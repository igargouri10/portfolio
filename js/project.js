// Project profile: tabs and a vertical player for the reel tiles.
const $ = (s, r = document) => r.querySelector(s);
const tabs = [...document.querySelectorAll('[role=tab]')];
const panels = tabs.map((t) => $('#' + t.getAttribute('aria-controls')));
document.documentElement.classList.add('js');
function select(i) {
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); panels[k].hidden = k !== i; });
}
tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
select(0);

const player = $('#player'), video = $('#p-video');
let opener = null;
function open(tile) {
  opener = tile;
  $('#p-title').textContent = tile.dataset.title;
  video.poster = tile.dataset.poster; video.src = tile.dataset.video;
  player.hidden = false; $('#page').inert = true;
  video.play().catch(() => {});
  $('#p-close').focus();
}
function close() {
  video.pause(); video.removeAttribute('src'); video.load();
  player.hidden = true; $('#page').inert = false; opener?.focus();
}
for (const t of document.querySelectorAll('.tile')) t.addEventListener('click', (e) => { e.preventDefault(); open(t); });
$('#p-close').addEventListener('click', close);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !player.hidden) close(); });
