// The desk: one case per project, the picked walkthrough plays on the computer screen.
// Scene, interaction and lifecycle live here; builders are in desk-objects.js.
import * as THREE from '/vendor/three.module.min.js';
import { PROJECTS, ROLES, PAPERS, LINKS } from '/site/data.mjs';
import { onContextLost } from './capability.js';
import { setView, openSheet } from './ui.js';
import {
  CASE, SCREEN, buildRoom, buildLamp, buildComputer, buildCase, buildBooks,
  posterCard, comingCard, idleCard, pad,
} from './desk-objects.js';

const FOV = 34;
const OVERVIEW = { pos: new THREE.Vector3(-0.45, 2.95, 9.1), target: new THREE.Vector3(-0.45, 1.05, -0.3) };
const STACK = { x: 2.6, z: -0.3, rot: -0.14 };
const OPEN = { pos: new THREE.Vector3(-1.95, 0, 0.45), rot: 0.2 };
const LID_OPEN = -2.0;
const SHEET_W = 380;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = THREE.MathUtils.lerp;

export async function mountDesk(stage, role) {
  const data = ROLES[role];
  if (!data) throw new Error(`unknown role ${role}`);
  const order = data.order;
  const total = order.length;
  const num = (id) => pad(order.indexOf(id) + 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  try { await Promise.all([document.fonts.load('600 40px Inter'), document.fonts.load('700 40px Inter')]); } catch {}
  await document.fonts.ready;

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.className = 'desk-canvas';
  stage.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#F2F1EE');
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 10, 0.1, 60);

  scene.add(new THREE.HemisphereLight('#FFFFFF', '#8A8A8E', 2.0));
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.2);
  sun.position.set(-3.5, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 20 });
  scene.add(sun);
  const back = new THREE.DirectionalLight('#FFFFFF', 0.5);
  back.position.set(0, 4, -6);
  scene.add(back);

  scene.add(buildRoom());
  const lamp = buildLamp();
  lamp.position.set(-3.55, 0, -1.0);
  scene.add(lamp);
  const computer = buildComputer();
  computer.group.position.set(0.1, 0, -0.35);
  scene.add(computer.group);
  const screen = computer.screen;
  const books = buildBooks(PAPERS.length);
  books.position.set(-3.6, 0, 0.75);
  books.rotation.y = 0.16;
  scene.add(books);

  const cases = new Map();
  order.forEach((id, index) => {
    const p = PROJECTS[id];
    const c = buildCase({ id, num: pad(index + 1), title: p.title, hasVideo: !!p.video, index });
    c.slide = 0;
    c.jitter = { x: Math.sin(index * 12.9) * 0.05, r: Math.sin(index * 7.3) * 0.035 };
    scene.add(c.group);
    cases.set(id, c);
  });

  scene.updateMatrixWorld(true);
  const slotWorld = computer.group.localToWorld(computer.slot.clone());
  const screenWorld = screen.getWorldPosition(new THREE.Vector3());

  // ---------- DOM: case sheet and hint ----------
  const sheet = document.createElement('aside');
  sheet.id = 'case-sheet';
  sheet.className = 'case-sheet';
  sheet.hidden = true;
  sheet.setAttribute('aria-live', 'polite');
  sheet.setAttribute('aria-label', 'Picked case');
  const hint = document.createElement('p');
  hint.className = 'desk-hint';
  hint.textContent = 'Pick a case  ·  ← → to browse  ·  Enter to play  ·  Esc to eject';
  stage.append(sheet, hint);

  // ---------- State ----------
  let current = order[0]; // case on the screen (open on the desk)
  let picked = false; // camera in, sheet open
  let focusIdx = -1;
  let zoom = 0;
  let video = null;
  let videoTex = null;
  let disposed = false;
  let raf = 0;
  const pointer = { x: 0, y: 0, px: 0, py: 0 };
  const tweens = new Set();
  const texCache = new Map();

  function setLabel() {
    const base = `Desk with ${total} project cases.`;
    canvas.setAttribute('aria-label', current
      ? `${base} On the screen: ${PROJECTS[current].title} (case ${num(current)} of ${pad(total)}).`
      : `${base} Use the left and right arrow keys to browse and Enter to play a walkthrough.`);
  }

  // ---------- Render loop: only while something moves ----------
  function kick() { if (!raf && !disposed) raf = requestAnimationFrame(frame); }
  function tween(dur, fn, delay = 0) {
    if (reduce.matches || dur === 0) { fn(1); kick(); return Promise.resolve(); }
    return new Promise((res) => { tweens.add({ start: performance.now() + delay * 1000, dur: dur * 1000, fn, res }); kick(); });
  }
  function frame(now) {
    raf = 0;
    if (disposed || stage.hidden || document.hidden) return;
    for (const t of tweens) {
      const k = Math.min(1, Math.max(0, (now - t.start) / t.dur));
      if (now < t.start) continue;
      t.fn(ease(k));
      if (k >= 1) { tweens.delete(t); t.res(); }
    }
    // Parallax eases toward the pointer; off under reduced motion.
    const aim = reduce.matches ? { x: 0, y: 0 } : pointer;
    pointer.px += (aim.x - pointer.px) * 0.08;
    pointer.py += (aim.y - pointer.py) * 0.08;
    let moving = Math.abs(aim.x - pointer.px) + Math.abs(aim.y - pointer.py) > 0.001;
    // The hovered or focused case slides a little out of the stack.
    for (const c of cases.values()) {
      const want = c.id === hovered || c.ring.visible ? 0.14 : 0;
      c.slide = reduce.matches ? want : c.slide + (want - c.slide) * 0.2;
      if (Math.abs(want - c.slide) < 0.001) c.slide = want;
      else moving = true;
      c.body.position.z = c.slide;
    }
    placeCamera();
    renderer.render(scene, camera);
    if (tweens.size || moving || (video && !video.paused)) kick();
  }

  // ---------- Camera ----------
  const size = { w: 1, h: 1 };
  const closeUp = { pos: new THREE.Vector3(), target: screenWorld.clone(), off: { x: 0, y: 0 } };
  function measure() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    size.w = w;
    size.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Close-up: the screen fills the space left of the sheet, between the top bar and the status line.
    const sheetW = sheetWidth();
    const freeW = w - sheetW - 72;
    const freeH = h - 96 - 56;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const bw = SCREEN.w + 0.3;
    const bh = SCREEN.h + 0.3;
    const d = Math.max(bh / (2 * tan * (freeH / h)), bw / (2 * tan * camera.aspect * (freeW / w)));
    closeUp.pos.copy(screenWorld).add(new THREE.Vector3(0, 0, d));
    closeUp.off.x = sheetW ? (sheetW + 24) / 2 : 0;
    closeUp.off.y = -(96 - 56) / 2;
    kick();
  }
  function sheetWidth() { return size.w < 900 ? 0 : Math.min(SHEET_W, size.w * 0.34); }
  const pos = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  const spherical = new THREE.Spherical();
  function placeCamera() {
    pos.lerpVectors(OVERVIEW.pos, closeUp.pos, zoom);
    tgt.lerpVectors(OVERVIEW.target, closeUp.target, zoom);
    // Parallax: turn around the target by at most ±3°.
    const max = THREE.MathUtils.degToRad(3) * (1 - 0.6 * zoom);
    spherical.setFromVector3(pos.clone().sub(tgt));
    spherical.theta += pointer.px * max;
    spherical.phi -= pointer.py * max;
    camera.position.setFromSpherical(spherical).add(tgt);
    camera.lookAt(tgt);
    const ox = closeUp.off.x * zoom;
    const oy = closeUp.off.y * zoom;
    if (ox || oy) camera.setViewOffset(size.w, size.h, ox, oy, size.w, size.h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  // ---------- Case poses ----------
  function stackPose(id) {
    const inStack = order.filter((k) => k !== current);
    const j = inStack.length - 1 - inStack.indexOf(id);
    const c = cases.get(id);
    return {
      pos: new THREE.Vector3(STACK.x + c.jitter.x, j * (CASE.h + 0.006), STACK.z),
      rot: STACK.rot + c.jitter.r,
    };
  }
  function setPose(c, p) { c.group.position.copy(p.pos); c.group.rotation.y = p.rot; }
  function restack(dur = 0.45, skip) {
    const all = [];
    for (const id of order) {
      if (id === current || id === skip) continue;
      const c = cases.get(id);
      const from = { pos: c.group.position.clone(), rot: c.group.rotation.y };
      const to = stackPose(id);
      if (from.pos.distanceTo(to.pos) < 1e-4) continue;
      all.push(tween(dur, (k) => setPose(c, { pos: from.pos.clone().lerp(to.pos, k), rot: lerp(from.rot, to.rot, k) })));
    }
    return Promise.all(all);
  }
  function fly(c, to, dur, lift = 0.9) {
    const from = { pos: c.group.position.clone(), rot: c.group.rotation.y };
    return tween(dur, (k) => {
      const p = from.pos.clone().lerp(to.pos, k);
      p.y += Math.sin(Math.PI * k) * lift;
      c.group.position.copy(p);
      c.group.rotation.y = lerp(from.rot, to.rot, k);
      c.group.rotation.x = Math.sin(Math.PI * k) * -0.25;
    });
  }
  const lid = (c, to, dur, delay = 0) => { const a = c.lidPivot.rotation.x; return tween(dur, (k) => { c.lidPivot.rotation.x = lerp(a, to, k); }, delay); };
  function discIn(c, dur, delay = 0) {
    const d = c.disc;
    const start = new THREE.Vector3();
    let started = false;
    const mouth = slotWorld.clone().add(new THREE.Vector3(0, 0, 0.55));
    const inside = slotWorld.clone().add(new THREE.Vector3(0, 0, -0.5));
    return tween(dur, (k) => {
      if (!started) { started = true; scene.attach(d); start.copy(d.position); }
      const p = k < 0.6 ? start.clone().lerp(mouth, k / 0.6) : mouth.clone().lerp(inside, (k - 0.6) / 0.4);
      if (k < 0.6) p.y += Math.sin(Math.PI * (k / 0.6)) * 0.6;
      d.position.copy(p);
      d.rotation.set(0, 0, 0);
      if (k >= 1) d.visible = false;
    }, delay);
  }
  function discBack(c) {
    c.body.attach(c.disc);
    c.disc.position.set(0, CASE.tray + 0.007, 0);
    c.disc.rotation.set(0, 0, 0);
    c.disc.visible = true;
  }

  // ---------- Screen ----------
  function showOnScreen(tex) {
    screen.material.map = tex;
    screen.material.color.set('#FFFFFF');
    screen.material.needsUpdate = true;
    kick();
  }
  function loadImage(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  async function screenFor(id) {
    if (texCache.has(id)) return texCache.get(id);
    const p = PROJECTS[id];
    const tex = p.poster ? posterCard(await loadImage(`/${p.poster}`)) : comingCard(num(id), p.title);
    texCache.set(id, tex);
    return tex;
  }
  function blankScreen() {
    screen.material.map = null;
    screen.material.color.set('#19191C');
    screen.material.needsUpdate = true;
    kick();
  }
  function stopVideo() {
    if (!video) return;
    if (screen.material.map === videoTex) blankScreen();
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    videoTex?.dispose();
    video = null;
    videoTex = null;
  }
  async function playVideo(id) {
    const p = PROJECTS[id];
    const playBtn = sheet.querySelector('.play');
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'none', crossOrigin: 'anonymous' });
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.className = 'screen-video';
    v.poster = `/${p.poster}`;
    v.src = `/${p.video}`;
    stage.append(v);
    video = v;
    v.addEventListener('playing', () => {
      if (video !== v) return;
      if (!videoTex) { videoTex = new THREE.VideoTexture(v); videoTex.colorSpace = THREE.SRGBColorSpace; }
      showOnScreen(videoTex);
      if (playBtn) playBtn.hidden = true;
      syncSound();
      kick();
    });
    v.addEventListener('pause', () => { if (video === v && !document.hidden && playBtn) playBtn.hidden = false; });
    try { await v.play(); } catch { if (video === v && playBtn) playBtn.hidden = false; }
  }
  function syncSound() {
    const b = sheet.querySelector('.sound');
    if (!b) return;
    b.hidden = !video;
    b.textContent = video && !video.muted ? 'Sound off' : 'Sound on';
    b.setAttribute('aria-pressed', String(!!video && !video.muted));
  }

  // ---------- Sheet ----------
  function el(tag, attrs = {}, text) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text != null) n.textContent = text;
    return n;
  }
  function fillSheet(id) {
    const p = PROJECTS[id];
    sheet.replaceChildren();
    sheet.append(el('p', { class: 'caption' }, `Case ${num(id)} / ${pad(total)}`), el('h2', {}, p.title), el('p', { class: 'case-text' }, p.text));
    if (p.results) sheet.append(el('p', { class: 'caption' }, 'Results'), el('p', { class: 'results' }, p.results));
    const stack = el('ul', { class: 'stack', 'aria-label': 'Stack' });
    for (const s of p.stack) stack.append(el('li', {}, s));
    sheet.append(el('p', { class: 'caption' }, 'Stack'), stack);
    const media = el('div', { class: 'case-media' });
    if (p.video) {
      const play = el('button', { type: 'button', class: 'play' }, '▶  Play walkthrough');
      play.hidden = true;
      play.addEventListener('click', () => { video ? video.play().catch(() => {}) : playVideo(id); });
      const sound = el('button', { type: 'button', class: 'sound' }, 'Sound on');
      sound.hidden = true;
      sound.addEventListener('click', () => { if (video) { video.muted = !video.muted; syncSound(); } });
      media.append(play, sound);
    } else {
      media.append(el('p', { class: 'case-note' }, 'Walkthrough coming. The code is on GitHub.'));
    }
    sheet.append(media);
    const links = el('div', { class: 'case-links' });
    if (p.live) links.append(el('a', { class: 'key', href: p.live, rel: 'noopener' }, 'Live site'));
    if (p.repo) links.append(el('a', { class: 'btn', href: `${LINKS.github}/${p.repo}`, rel: 'noopener' }, 'Code'));
    if (p.paper) links.append(el('a', { class: 'btn', href: p.paper, rel: 'noopener' }, 'Paper'));
    const ej = el('button', { type: 'button', class: 'btn eject', 'aria-keyshortcuts': 'Escape' }, 'Eject');
    ej.addEventListener('click', () => eject());
    links.append(ej);
    sheet.append(links);
  }
  function showSheet(on) {
    if (on) {
      sheet.hidden = false;
      sheet.classList.remove('is-in');
      void sheet.offsetWidth;
      sheet.classList.add('is-in');
    } else {
      sheet.hidden = true;
      sheet.classList.remove('is-in');
    }
    hint.hidden = on;
  }

  // ---------- Pick / eject ----------
  let busy = Promise.resolve();
  let pending = null;
  function pick(id) {
    if (!cases.has(id)) return Promise.reject(new Error(`no case ${id}`));
    pending = id;
    const run = busy.then(() => { if (pending === null) return; const next = pending; pending = null; return doPick(next); });
    busy = run.catch((err) => console.error('Desk: pick failed', err));
    return run;
  }
  async function doPick(id) {
    if (disposed) return;
    stopVideo();
    const c = cases.get(id);
    const prev = current && current !== id ? cases.get(current) : null;
    fillSheet(id);
    focusIdx = order.indexOf(id);
    showRing();
    current = id;
    picked = true;
    setLabel();
    showSheet(true);
    const steps = [];
    const zoomFrom = zoom;
    if (prev) {
      discBack(prev);
      steps.push(lid(prev, 0, 0.25).then(() => fly(prev, stackPose(prev.id), 0.5, 0.5)));
    }
    if (c.disc.visible) {
      steps.push(fly(c, { pos: OPEN.pos, rot: OPEN.rot }, 0.5), lid(c, LID_OPEN, 0.3, 0.4), discIn(c, 0.5, 0.65));
    }
    steps.push(restack(0.45, prev?.id), tween(0.7, (k) => { zoom = lerp(zoomFrom, 1, k); }, 0.45));
    screenFor(id).then((t) => { if (current === id && !videoTex) showOnScreen(t); }).catch(() => {});
    await Promise.all(steps);
    // Not awaited: a slow play() (preload=none) must not hold up later picks.
    if (PROJECTS[id].video && current === id && picked) void playVideo(id);
  }
  function eject() {
    if (!current) return;
    const c = cases.get(current);
    stopVideo();
    showSheet(false);
    picked = false;
    const id = current;
    current = null;
    pending = null;
    setLabel();
    showOnScreen(idleTex);
    busy = busy.then(async () => {
      const zoomFrom = zoom;
      discBack(c);
      c.disc.visible = true;
      await Promise.all([
        tween(0.6, (k) => { zoom = lerp(zoomFrom, 0, k); }),
        lid(c, 0, 0.25).then(() => fly(c, stackPose(id), 0.5, 0.5)),
        restack(0.45, id),
      ]);
    }).catch((err) => console.error('Desk: eject failed', err));
    focusIdx = order.indexOf(id);
    showRing();
  }

  // ---------- Focus ring, keys, pointer ----------
  function showRing() {
    cases.forEach((c, id) => { c.ring.visible = focusIdx >= 0 && order[focusIdx] === id; });
    kick();
  }
  const deskOn = () => !stage.hidden && !disposed;
  // Keys belong to the desk unless the visitor is in a field, the case sheet or an open dialog.
  const typing = () => {
    const a = document.activeElement;
    return !!a?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], #case-sheet, dialog[open]');
  };
  function onKey(e) {
    if (!deskOn() || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && current && picked) { e.preventDefault(); eject(); return; }
    if (typing()) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      // Browsing takes the focus off a top-bar control, so the next Enter plays the case.
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      if (focusIdx < 0) focusIdx = current ? order.indexOf(current) : 0;
      else focusIdx = (focusIdx + (e.key === 'ArrowRight' ? 1 : -1) + total) % total;
      showRing();
      const id = order[focusIdx];
      canvas.setAttribute('aria-label', `Case ${num(id)} of ${pad(total)}: ${PROJECTS[id].title}. Press Enter to play.`);
    } else if (e.key === 'Enter' && focusIdx >= 0 && (document.activeElement === document.body || !document.activeElement)) {
      e.preventDefault();
      pick(order[focusIdx]);
    }
  }
  const raycaster = new THREE.Raycaster();
  let hovered = null;
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    for (const h of raycaster.intersectObjects(scene.children, true)) {
      let shown = true;
      for (let o = h.object; o; o = o.parent) shown &&= o.visible;
      if (!shown) continue;
      const u = h.object.userData;
      if (u.caseId) return { caseId: u.caseId };
      if (u.hit) return { hit: u.hit };
      return null;
    }
    return null;
  }
  function onMove(e) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    const h = hit(e);
    hovered = h?.caseId && h.caseId !== current ? h.caseId : null;
    canvas.style.cursor = h && (h.caseId || h.hit === 'papers' || (h.hit === 'screen' && current && !picked)) ? 'pointer' : '';
    kick();
  }
  function onClick(e) {
    const h = hit(e);
    if (h?.caseId) pick(h.caseId);
    else if (h?.hit === 'papers') openSheet('papers');
    else if (h?.hit === 'screen' && current) { if (!picked) pick(current); else if (video?.paused) video.play().catch(() => {}); }
  }
  function onLeave() { pointer.x = 0; pointer.y = 0; hovered = null; kick(); }
  function onVisibility() {
    if (video && document.hidden) { video.dataset.resume = String(!video.paused); video.pause(); }
    else if (video?.dataset.resume === 'true') video.play().catch(() => {});
    kick();
  }

  // ---------- Start state: lead case open, its poster on the screen ----------
  const idleTex = idleCard(total);
  for (const id of order) {
    const c = cases.get(id);
    if (id === current) {
      setPose(c, { pos: OPEN.pos, rot: OPEN.rot });
      c.lidPivot.rotation.x = LID_OPEN;
      c.disc.visible = false;
    } else setPose(c, stackPose(id));
  }
  blankScreen();
  screenFor(current).then((t) => { if (current === order[0] && !videoTex) showOnScreen(t); }).catch(() => {});
  setLabel();

  const ro = new ResizeObserver(() => {
    measure();
    if (stage.hidden && video && !video.paused) video.pause();
  });
  ro.observe(stage);
  measure();
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  reduce.addEventListener?.('change', kick);
  onContextLost(canvas, () => {
    dispose();
    document.getElementById('view-toggle')?.setAttribute('hidden', '');
    setView('list', false);
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    stopVideo();
    ro.disconnect();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    reduce.removeEventListener?.('change', kick);
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    });
    texCache.forEach((t) => t.dispose());
    idleTex.dispose();
    renderer.dispose();
    canvas.remove();
    sheet.remove();
    hint.remove();
  }

  kick();
  return { pick, eject, dispose };
}
