// Walking gallery home page. A 3D avatar walks in place in front of a drifting row of project screens.
// Scroll, swipe or arrows make him run and the row speed up; hovering a screen stops him; clicking one
// opens its walkthrough video. Without WebGL, or with reduced motion, the page stays a plain grid.
import { wantsGallery, onContextLost } from './capability.js';
import { initPress } from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (k, dt) => 1 - Math.exp(-k * dt);

root.classList.add('js');
initPress();

// ---------- Theme pill ----------
const themeBtn = $('#theme');
function syncTheme() { themeBtn.setAttribute('aria-checked', String(root.dataset.theme === 'dark')); }
themeBtn.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  $('meta[name=theme-color]')?.setAttribute('content', dark ? '#151414' : '#FFFFFF');
  syncTheme();
});
syncTheme();

async function boot() {
  if (!wantsGallery()) return;
  let teardown = () => {};
  try {
    teardown = await mount();
  } catch {
    teardown();
    root.classList.remove('is-walk');
  } finally {
    root.classList.remove('g-boot');
  }
}

async function mount() {
  const THREE = await import('/vendor/three.module.min.js');
  const { GLTFLoader } = await import('/vendor/three-gltf-loader.js');
  const gltf = await new GLTFLoader().loadAsync('/vendor/models/RobotExpressive.glb');
  try { await document.fonts.load('700 40px Inter'); } catch {}

  const track = $('#g-track');
  const originals = [...track.children];
  const n = originals.length;
  const info = originals.map((li) => ({
    id: li.dataset.id, short: li.dataset.short,
    html: $('.card-info', li).innerHTML,
    title: $('h3', li).textContent,
    text: $('.card-text', li).textContent,
    links: [...$('.card-links', li).children].map((a) => ({ href: a.href, label: a.textContent })),
    video: $('.card-link', li).dataset.video, poster: $('.card-link', li).dataset.poster,
  }));
  originals.forEach((li, i) => li.style.setProperty('--i', i));

  const renderer = new THREE.WebGLRenderer({ canvas: $('#g-avatar'), antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const FOV = 20;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 20000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b4ac, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-0.6, 1.2, 1.4);
  scene.add(sun);

  const model = gltf.scene;
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const modelH = box.max.y - box.min.y;
  model.position.y = -box.min.y;
  const rig = new THREE.Group(); // scale + facing
  const holder = new THREE.Group(); // position
  rig.add(model); holder.add(rig); scene.add(holder);

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const name of ['Idle', 'Walking', 'Running', 'Dance']) {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (clip) actions[name] = mixer.clipAction(clip);
  }
  let current = null;
  function play(name) {
    const next = actions[name] || actions.Idle;
    if (next === current) return;
    next.reset().setEffectiveWeight(1).fadeIn(0.25).play();
    current?.fadeOut(0.25);
    current = next;
  }

  // ---------- Clones for the endless loop ----------
  const mk = (i) => {
    const li = document.createElement('li');
    li.className = 'card clone'; li.dataset.i = i; li.setAttribute('aria-hidden', 'true');
    const d = document.createElement('div'); d.className = 'card-link';
    const img = new Image(); img.src = info[i].poster; img.alt = ''; img.width = 1280; img.height = 720;
    d.append(img); li.append(d); li.style.setProperty('--i', i);
    return li;
  };
  const before = info.map((_, i) => mk(i));
  const after = info.map((_, i) => mk(i));
  track.prepend(...before);
  track.append(...after);

  root.classList.add('is-walk', 'is-intro');
  document.body.style.overflow = 'hidden';

  // ---------- State ----------
  const S = {
    x: 0, boost: 0, drift: 0, hover: -1, focus: -1, descHover: false, dance: false,
    view: -1, paused: false, active: -1, blur: 0,
    ax: -400, targetAx: 0, intro: true, rot: Math.PI / 2, vw: 0, vh: 0, pitch: 1, W: 1, cardW: 1, avatarH: 300,
  };
  const BASE = 46;
  const touchMode = matchMedia('(hover: none)').matches;
  const titleEl = $('#g-title'), descEl = $('#g-desc'), hint = $('#g-hint');
  if (touchMode) hint.textContent = 'Swipe to run \u00b7 tap a project to watch its walkthrough';

  function measure() {
    S.vw = innerWidth; S.vh = innerHeight;
    renderer.setSize(S.vw, S.vh, false);
    camera.aspect = S.vw / S.vh; camera.updateProjectionMatrix();
    camera.position.set(0, 0, (S.vh / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const cards = [...track.children];
    S.pitch = cards[1].offsetLeft - cards[0].offsetLeft;
    S.cardW = cards[0].offsetWidth;
    S.W = S.pitch * n;
    S.avatarH = S.vw < 720 ? clamp(S.vh * 0.26, 150, 230) : clamp(S.vh * 0.42, 220, 460);
    rig.scale.setScalar(S.avatarH / modelH);
    S.feet = S.vw < 720 ? S.vh * 0.03 : S.vh * 0.035;
    S.targetAx = S.view >= 0 && S.vw >= 720 ? S.vw * 0.31 : S.vw * 0.5;
    if (!S.intro) S.ax = S.targetAx;
  }
  measure();
  addEventListener('resize', measure);

  // ---------- Title letters + description ----------
  function setActive(i) {
    if (i === S.active) return;
    S.active = i;
    if (i < 0) {
      titleEl.classList.remove('is-on'); descEl.classList.remove('is-on');
      return;
    }
    titleEl.replaceChildren(...[...info[i].short].map((ch, k) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch; s.style.setProperty('--k', k);
      return s;
    }));
    descEl.innerHTML = info[i].html;
    titleEl.classList.remove('is-on');
    void titleEl.offsetWidth;
    titleEl.classList.add('is-on'); descEl.classList.add('is-on');
  }

  // ---------- Input ----------
  const poke = (d) => { S.boost = clamp(S.boost + d, -2600, 2600); hint.classList.add('is-gone'); };
  addEventListener('wheel', (e) => {
    if (S.view >= 0) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    poke(clamp(d, -200, 200) * 2.2);
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (S.view >= 0) {
      if (e.key === 'Escape') closeView();
      else if (e.key === 'Tab') trap(e);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); poke(520); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); poke(-520); }
  });
  let drag = null, moved = 0;
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || S.view >= 0 || e.target.closest('button, a:not(.card-link), .g-head')) return;
    drag = { x: e.clientX, y: e.clientY }; moved = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY };
    moved += Math.abs(dx) + Math.abs(dy);
    poke(-(Math.abs(dx) >= Math.abs(dy) ? dx : dy) * 5);
  });
  const endDrag = () => { drag = null; setTimeout(() => { moved = 0; }, 80); };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

  let leaveTimer = 0;
  track.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const c = e.target.closest('.card');
    if (!c) return;
    clearTimeout(leaveTimer); S.hover = +c.dataset.i;
  });
  track.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch' || e.relatedTarget?.closest?.('.card')) return;
    leaveTimer = setTimeout(() => { S.hover = -1; }, 260);
  });
  descEl.addEventListener('pointerenter', () => { clearTimeout(leaveTimer); S.descHover = true; });
  descEl.addEventListener('pointerleave', () => { S.descHover = false; leaveTimer = setTimeout(() => { S.hover = -1; }, 260); });
  descEl.addEventListener('focusin', () => { S.descHover = true; });
  descEl.addEventListener('focusout', () => { S.descHover = false; });
  for (const a of document.querySelectorAll('[data-dance]')) {
    a.addEventListener('pointerenter', () => { S.dance = true; });
    a.addEventListener('pointerleave', () => { S.dance = false; });
    a.addEventListener('focus', () => { S.dance = true; });
    a.addEventListener('blur', () => { S.dance = false; });
  }
  track.addEventListener('focusin', (e) => {
    const c = e.target.closest('.card:not(.clone)');
    if (!c) return;
    const i = +c.dataset.i; S.focus = i;
    S.x = i * S.pitch + S.cardW / 2 - S.vw / 2; wrap(); S.boost = 0;
  });
  track.addEventListener('focusout', () => { S.focus = -1; });
  track.addEventListener('click', (e) => {
    const a = e.target.closest('.card');
    if (!a) return;
    e.preventDefault();
    if (moved > 10) return;
    openView(+a.dataset.i, a);
  });

  const pause = $('#g-pause');
  pause.addEventListener('click', () => {
    S.paused = !S.paused;
    pause.setAttribute('aria-pressed', String(S.paused));
    pause.textContent = S.paused ? 'Play' : 'Pause';
  });

  // ---------- Lightbox ----------
  const view = $('#g-view'), scrim = $('#g-scrim'), video = $('#g-video');
  const inertEls = [$('.g-head'), $('#gallery'), hint, pause];
  let opener = null, fromCard = null, closing = 0;
  function openView(i, card) {
    clearTimeout(closing);
    opener = document.activeElement; fromCard = card; S.view = i;
    const d = info[i];
    $('#g-view-title').textContent = d.title;
    $('#g-view-text').textContent = d.text;
    const links = $('#g-view-links'); links.replaceChildren();
    for (const l of [...d.links, { href: d.video, label: 'Download video' }]) {
      const a = document.createElement('a'); a.href = l.href; a.textContent = l.label;
      if (!l.href.startsWith(location.origin)) a.rel = 'noopener';
      links.append(a, ' ');
    }
    video.poster = d.poster; video.src = d.video;
    view.hidden = false; scrim.hidden = false;
    inertEls.forEach((el) => { el.inert = true; });
    measure();
    const to = view.getBoundingClientRect();
    const from = $('img', card).getBoundingClientRect();
    const s = from.width / to.width;
    view.style.transition = 'none';
    view.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`;
    view.style.opacity = '0.4';
    void view.offsetWidth;
    view.style.transition = '';
    view.style.transform = ''; view.style.opacity = '';
    $('#g-close').focus({ preventScroll: true });
    video.play().catch(() => {});
  }
  function closeView() {
    if (S.view < 0) return;
    const card = fromCard;
    video.pause();
    const to = view.getBoundingClientRect();
    const img = card && $('img', card);
    const from = img ? img.getBoundingClientRect() : null;
    const onScreen = from && from.right > 0 && from.left < innerWidth;
    view.style.transform = onScreen
      ? `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` : 'translateY(24px)';
    view.style.opacity = '0';
    S.view = -1; measure();
    inertEls.forEach((el) => { el.inert = false; });
    scrim.hidden = true;
    opener?.focus?.({ preventScroll: true });
    closing = setTimeout(() => {
      view.hidden = true; view.style.transform = ''; view.style.opacity = '';
      video.removeAttribute('src'); video.load();
    }, 520);
  }
  function trap(e) {
    const f = [...view.querySelectorAll('button, a[href], video')].filter((el) => !el.disabled);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  $('#g-close').addEventListener('click', closeView);
  scrim.addEventListener('click', closeView);

  // ---------- Loop ----------
  const wrap = () => {
    if (S.x >= S.W / 2) S.x -= S.W;
    if (S.x < -S.W / 2) S.x += S.W;
  };
  let last = performance.now(), raf = 0, dead = false;
  const feetY = () => -S.vh / 2 + S.feet;

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;

    // gallery motion
    S.boost *= Math.exp(-dt / 0.7);
    if (Math.abs(S.boost) < 4) S.boost = 0;
    const moving = !S.paused && Math.abs(S.boost) > 140;
    const still = S.hover >= 0 || S.view >= 0 || S.descHover;
    const driftTarget = S.paused || (still && !moving) ? 0 : BASE;
    S.drift += (driftTarget - S.drift) * damp(6, dt);
    const vel = S.paused ? 0 : S.drift + S.boost;
    S.x += vel * dt; wrap();
    track.style.transform = `translate3d(${-(S.W + S.x)}px,0,0)`;
    const b = Math.round(Math.min(7, Math.abs(S.boost) / 230) * 4) / 4;
    if (b !== S.blur) { S.blur = b; track.style.setProperty('--blur', b + 'px'); }

    // which project is in focus
    let want = -1;
    if (S.view >= 0) want = S.view;
    else if (moving) want = -1;
    else if (S.descHover && S.active >= 0) want = S.active;
    else if (S.hover >= 0) want = S.hover;
    else if (S.focus >= 0) want = S.focus;
    else if (touchMode && !S.intro) want = ((Math.round((S.x + S.vw / 2 - S.cardW / 2) / S.pitch) % n) + n) % n;
    setActive(want);

    // avatar
    let anim = 'Walking', rot = Math.PI / 2, speed = 1;
    if (S.intro) {
      S.ax += 760 * dt; anim = 'Running'; speed = 1.1;
      if (S.ax >= S.targetAx) { S.ax = S.targetAx; S.intro = false; }
    } else {
      S.targetAx = S.view >= 0 && S.vw >= 720 ? S.vw * 0.31 : S.vw * 0.5;
      const dx = S.targetAx - S.ax;
      S.ax += dx * damp(2.6, dt);
      if (S.dance) { anim = 'Dance'; rot = 0; }
      else if (Math.abs(dx) > 12) { anim = 'Walking'; rot = Math.sign(dx) * Math.PI / 2; speed = 1.3; }
      else if (S.view >= 0) { anim = 'Idle'; rot = 0; }
      else if (moving) { anim = 'Running'; rot = Math.sign(S.boost) * Math.PI / 2; speed = 1 + Math.min(0.5, Math.abs(S.boost) / 3500); }
      else if (S.hover >= 0 || S.descHover || S.focus >= 0) { anim = 'Idle'; rot = 0; }
    }
    play(anim);
    let dr = rot - S.rot;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    S.rot += dr * damp(9, dt);
    rig.rotation.y = S.rot;
    mixer.timeScale = S.paused ? 0 : speed;
    mixer.update(dt);
    holder.position.set(S.ax - S.vw / 2, feetY(), 0);
    renderer.render(scene, camera);
  }
  measure();
  play('Running');
  raf = requestAnimationFrame(frame);
  // Settle the intro class after the screens have landed.
  setTimeout(() => root.classList.remove('is-intro'), 2600);

  const stop = () => {
    dead = true; cancelAnimationFrame(raf);
    root.classList.remove('is-walk', 'is-intro');
    document.body.style.overflow = '';
    for (const el of [...before, ...after]) el.remove();
    track.style.transform = '';
    view.hidden = true; scrim.hidden = true;
    inertEls.forEach((el) => { el.inert = false; });
    renderer.dispose();
  };
  onContextLost(canvas, stop);
  return stop;
}

boot();
