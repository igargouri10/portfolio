// Virtual camera over a walkthrough video, after the haelith reel: the video plays inside a 4:5 stage, the camera
// glides between stops (pan, zoom, small 3D tilt), a masked blur fakes shallow depth of field, a vignette frames it,
// the caption resolves word by word and a stat counts up. Camera state is a pure function of the video's time.
import { STAGE_ASPECT } from '/site/clips.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// One shared <audio> element speaks for whichever reel is in view. A single element is unlocked once by the first tap or key
// press and stays unlocked (phones unlock per element, which made a fresh Audio per reel fall silent while scrolling).
const SHARED = new Audio();
SHARED.preload = 'auto';
let owner = null;
SHARED.addEventListener('ended', () => owner?.onEnded?.());
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
export function unlockVoice() {
  if (unlockVoice.done) return;
  unlockVoice.done = true;
  if (owner) return; // already playing something: the element is unlocked
  SHARED.src = SILENT; SHARED.play().catch(() => { unlockVoice.done = false; });
}
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, unlockVoice, { once: false, passive: true });
function makeVoice(path) {
  const src = new URL('/' + path, location.href).href;
  const me = {
    onEnded: null,
    play(t = 0) {
      owner = me;
      const go = () => {
        if (owner !== me) return;
        try { SHARED.currentTime = t; } catch { /* metadata not ready */ }
        const p = SHARED.play();
        if (p) p.catch((e) => { if (owner === me && e.name !== 'NotAllowedError') setTimeout(go, 150); });
      };
      if (SHARED.src !== src) { SHARED.src = src; SHARED.addEventListener('loadedmetadata', go, { once: true }); SHARED.load(); }
      else if (SHARED.readyState >= 1) go();
      else SHARED.addEventListener('loadedmetadata', go, { once: true });
    },
    pause() { if (owner === me) SHARED.pause(); },
    get playing() { return owner === me && !SHARED.paused && !SHARED.ended; },
  };
  return me;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export function stageHtml(clip) {
  if (clip.phone) return phoneHtml(clip);
  const words = clip.caption.split(' ').map((w, i) => `<span style="--d:${i * 55}ms">${esc(w)}</span>`).join(' ');
  return `<div class="cine" data-n="${clip.n}">
    <div class="cam"><div class="tilt"><div class="plate"><video playsinline muted preload="none" poster="/${esc(clip.poster)}" data-src="/${esc(clip.video)}" aria-label="${esc(clip.title)}"></video></div></div></div>
    <div class="dof" aria-hidden="true"></div><div class="vig" aria-hidden="true"></div>
    <div class="logo" aria-hidden="true"><i>${esc(clip.mark || "")}</i></div>
    <div class="ptr" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 2l17 8-7 2-3 7z" fill="#fff" stroke="#04100a" stroke-width="1.4" stroke-linejoin="round"/></svg><b></b></div>
    ${clip.stat ? `<div class="stat" aria-hidden="true"><b data-n="${clip.stat.n}" data-suffix="${esc(clip.stat.suffix || '')}">0${esc(clip.stat.suffix || '')}</b><span>${esc(clip.stat.label)}</span></div>` : ''}
    <p class="cine-cap">${words}</p>
    <span class="bar"><i></i></span><span class="paused" aria-hidden="true">▶</span>
  </div>`;
}

// Phone-format story part: the recorded phone browser fills the stage, with story-style progress segments on top and the
// narration caption in glass at the bottom. No camera moves: the viewer sees the whole screen, as on their own phone.
function phoneHtml(clip) {
  const words = clip.caption.split(' ').map((w, i) => `<span style="--d:${i * 45}ms">${esc(w)}</span>`).join(' ');
  const segs = Array.from({ length: clip.parts }, (_, i) => `<i class="${i < clip.part - 1 ? 'full' : ''}"><b></b></i>`).join('');
  return `<div class="cine phone" data-n="${clip.n}">
    <video playsinline muted preload="none" poster="/${esc(clip.poster)}" data-src="/${esc(clip.video)}" aria-label="${esc(clip.title)}"></video>
    <div class="logo" aria-hidden="true"><i>${esc(clip.mark || '')}</i></div>
    <div class="segs" aria-hidden="true">${segs}</div>
    <div class="partchip" aria-hidden="true"><b>Part ${clip.part} of ${clip.parts}</b> ${esc(clip.title)}</div>
    <p class="cine-cap">${words}</p>
    <span class="paused" aria-hidden="true">▶</span>
  </div>`;
}

export function createStage(root, clip, opts = {}) {
  if (clip.phone) return createPhoneStage(root, clip, opts);
  const video = root.querySelector('video'), plate = root.querySelector('.plate'), tilt = root.querySelector('.tilt');
  const ptr = root.querySelector('.ptr'), dof = root.querySelector('.dof'), bar = root.querySelector('.bar i'), statB = root.querySelector('.stat b');
  let lastStop = -1, active = false, raf = 0, t0 = 0, ready = false, muted = true, holding = false;
  const voice = clip.audio ? makeVoice(clip.audio) : null; // optional voice-over, recorded with scripts/voice-studio.mjs
  if (voice) voice.onEnded = () => { if (holding) restart(); };
  const playVoice = () => { if (voice && !muted && active) voice.play(0); };
  function restart() { holding = false; video.currentTime = clip.start; restartText(); playVoice(); if (active) video.play().catch(() => {}); }

  function camera(t) {
    const S = clip.stops;
    let a = S[0], b = S[0], k = 0;
    for (let i = 0; i < S.length; i++) {
      if (t >= S[i].t) { a = S[i]; b = S[i + 1] || S[i]; }
    }
    if (b !== a) k = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
    const W = root.clientWidth, H = W / STAGE_ASPECT;
    const w = lerp(a.w, b.w, k), cx = lerp(a.cx, b.cx, k), cy = lerp(a.cy, b.cy, k);
    const s = W / w, hw = w / 2, hh = hw / STAGE_ASPECT / 1; // keep the view inside the 1280x720 frame
    const ccx = Math.min(1280 - hw, Math.max(hw, cx)), ccy = Math.min(720 - hh, Math.max(hh, cy));
    plate.style.transform = `translate(${W / 2 - ccx * s}px, ${H / 2 - ccy * s}px) scale(${s})`;
    tilt.style.transform = `rotateX(${lerp(a.tilt[0], b.tilt[0], k)}deg) rotateY(${lerp(a.tilt[1], b.tilt[1], k)}deg) scale(1.05)`;
    const fx = lerp(a.focus[0], b.focus[0], k) * 100, fy = lerp(a.focus[1], b.focus[1], k) * 100;
    dof.style.setProperty('--fx', fx + '%'); dof.style.setProperty('--fy', fy + '%');
    ptr.style.setProperty('--px', Math.min(88, Math.max(12, fx + 6)) + '%'); ptr.style.setProperty('--py', Math.min(70, Math.max(18, fy + 6)) + '%');
    const si = S.indexOf(a);
    if (si !== lastStop) { lastStop = si; if (si > 0 || t > 0.1) { ptr.classList.remove('click'); void ptr.offsetWidth; setTimeout(() => ptr.classList.add('click'), 700); } }
  }
  function restartText() {
    root.classList.remove('go'); void root.offsetWidth; root.classList.add('go'); lastStop = -1;
    t0 = performance.now();
  }
  function frame(now) {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    if (!ready) return;
    if (!holding && video.currentTime >= clip.end - 0.05) {
      if (voice && !muted && voice.playing) { holding = true; video.pause(); } // let the voice finish
      else restart();
    }
    const t = Math.max(0, video.currentTime - clip.start);
    camera(t);
    bar.style.width = Math.min(100, t / (clip.end - clip.start) * 100) + '%';
    if (statB) {
      const e = calm.matches ? 1 : Math.min(1, (now - t0) / 1100), n = +statB.dataset.n;
      statB.textContent = Math.round(n * (1 - (1 - e) ** 3)) + statB.dataset.suffix;
    }
  }
  function onMeta() {
    ready = true; video.currentTime = clip.start; camera(0); restartText();
    if (active) video.play().then(() => root.classList.remove('is-paused')).catch(() => root.classList.add('is-paused'));
  }
  camera(0);
  return {
    video, root,
    activate(m = true) {
      active = true; muted = m; video.muted = true; holding = false; playVoice();
      if (!video.src) { video.src = video.dataset.src; video.preload = 'auto'; }
      if (video.readyState >= 1) { ready = true; video.currentTime = clip.start; restartText(); video.play().then(() => root.classList.remove('is-paused')).catch(() => root.classList.add('is-paused')); }
      else video.addEventListener('loadedmetadata', onMeta, { once: true });
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    },
    preload() { if (!video.src) { video.src = video.dataset.src; video.preload = 'metadata'; } },
    deactivate() { active = false; holding = false; cancelAnimationFrame(raf); video.pause(); voice?.pause(); },
    setMuted(m) { muted = m; video.muted = true; if (!voice) return; if (m || !active) voice.pause(); else restart(); },
    hasVoice: !!voice,
    toggle() { if (video.paused) { video.play(); root.classList.remove('is-paused'); } else { video.pause(); root.classList.add('is-paused'); } },
    resize() { camera(Math.max(0, video.currentTime - clip.start)); },
  };
}

function createPhoneStage(root, clip, { onEnd } = {}) {
  const video = root.querySelector('video'), cur = root.querySelectorAll('.segs i')[clip.part - 1]?.querySelector('b');
  let active = false, raf = 0, ready = false, muted = true, holding = false, ended = false;
  const voice = clip.audio ? makeVoice(clip.audio) : null;
  const playVoice = () => { if (voice && !muted && active) voice.play(0); };
  const words = () => { root.classList.remove('go'); void root.offsetWidth; root.classList.add('go'); };
  const finish = () => { // the picture ended and the voice (if any) is done
    holding = false;
    if (onEnd && onEnd() !== false) { ended = true; video.pause(); return; }
    video.currentTime = clip.start; words(); playVoice(); if (active) video.play().catch(() => {});
  };
  if (voice) voice.onEnded = () => { if (holding) finish(); };
  function frame() {
    if (!active) return;
    raf = requestAnimationFrame(frame);
    if (!ready || ended) return;
    if (!holding && video.currentTime >= clip.end - 0.05) {
      if (voice && !muted && voice.playing) { holding = true; video.pause(); } else finish();
    }
    if (cur) cur.style.width = Math.min(100, Math.max(0, (video.currentTime - clip.start) / (clip.end - clip.start) * 100)) + '%';
  }
  const begin = () => { ready = true; ended = false; video.currentTime = clip.start; words(); video.play().then(() => root.classList.remove('is-paused')).catch(() => root.classList.add('is-paused')); };
  return {
    video, root, hasVoice: !!voice,
    activate(m = true) {
      active = true; muted = m; video.muted = true; holding = false; ended = false; playVoice();
      if (!video.src) { video.src = video.dataset.src; video.preload = 'auto'; }
      if (video.readyState >= 1) begin(); else video.addEventListener('loadedmetadata', begin, { once: true });
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    },
    preload() { if (!video.src) { video.src = video.dataset.src; video.preload = 'metadata'; } },
    deactivate() { active = false; holding = false; cancelAnimationFrame(raf); video.pause(); voice?.pause(); },
    setMuted(m) { muted = m; if (!voice) return; if (m || !active) voice.pause(); else voice.play(Math.max(0, video.currentTime - clip.start)); }, // only the reel in view speaks
    toggle() { if (video.paused) { video.play(); if (voice && !muted) voice.play(Math.max(0, video.currentTime - clip.start)); root.classList.remove('is-paused'); } else { video.pause(); voice?.pause(); root.classList.add('is-paused'); } },
    resize() {},
  };
}
