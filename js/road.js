// The road home page: a daylight road forks into three signposted roads, one per role site.
// Phones, reduced motion and no WebGL keep nav#roads as the page; three.js is never requested then.
import { wants3D, onContextLost } from './capability.js';

const FOV = 46;
const EYE = 1.7;
const DRIVE = 1.35; // seconds from the fork to the role site
const KEYS = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export async function mountRoad(stage) {
  const THREE = await import('/vendor/three.module.min.js');
  const { FORK, branchCurve, buildWorld, buildSign, skyTexture } = await import('./road-objects.js');
  const root = document.documentElement;
  const links = [...document.querySelectorAll('#roads a.road')];
  const roads = links.map((a, i) => ({
    a, i, dir: i - 1, path: a.getAttribute('href'),
    title: a.querySelector('.road-title')?.textContent.trim() || a.textContent.trim(),
  }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  try { await document.fonts.load('700 40px Inter'); } catch {}
  await document.fonts.ready;

  // ---------- Renderer and scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'road-canvas';
  canvas.setAttribute('role', 'img');
  canvas.tabIndex = 0;
  const fade = document.createElement('div');
  fade.className = 'road-fade';
  stage.append(canvas, fade);
  const hint = document.createElement('p');
  hint.className = 'road-hint';
  hint.textContent = 'Pick a road  ·  ← ↑ →  ·  or click a sign';
  document.getElementById('roads')?.before(hint);

  const scene = new THREE.Scene();
  const sky = skyTexture();
  scene.background = sky;
  scene.fog = new THREE.Fog('#F2F1EE', 22, 165);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 10, 0.1, 400);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#8A8A8E', 2.1));
  const sun = new THREE.DirectionalLight('#FFFFFF', 1.25);
  sun.position.set(-9, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -18, near: 1, far: 50 });
  sun.target.position.set(0, 0, -6);
  scene.add(sun, sun.target);
  scene.add(buildWorld());

  const START = { pos: new THREE.Vector3(0, EYE, 9), target: new THREE.Vector3(0, 2.15, -14) };
  const signs = roads.map((r) => {
    const s = buildSign({ title: r.title, dir: r.dir, index: r.i });
    // The gantry stands past the junction, clear of the side branches, and is scaled up to read the same size.
    if (r.dir === 0) { s.group.position.set(0, 0, -16); s.group.scale.setScalar(1.35); }
    else s.group.position.set(r.dir * 4.3, 0, FORK.z - 0.4);
    // Side signs turn a little toward the visitor.
    s.group.rotation.y = r.dir ? Math.atan2(START.pos.x - s.group.position.x, START.pos.z - s.group.position.z) * 0.7 : 0;
    s.scale = 1;
    scene.add(s.group);
    return s;
  });

  // ---------- State ----------
  let active = -1;
  let hovered = -1;
  let drive = null; // { curve, start }
  let disposed = false;
  let raf = 0;
  let leaveTimer = 0;
  const pointer = { x: 0, y: 0, px: 0, py: 0 };
  const intro = `A daylight road forks into three. Signs: ${roads.map((r) => r.title).join(', ')}.`;

  function setLabel(text) { canvas.setAttribute('aria-label', text ? `${intro} ${text}` : intro); }
  function setActive(i) {
    active = i;
    signs.forEach((s, k) => s.setActive(k === i));
    links.forEach((a, k) => a.classList.toggle('is-on', k === i));
    setLabel(i >= 0 ? `Highlighted: ${roads[i].title}. Press Enter to go.` : '');
    kick();
  }

  // ---------- Render loop: only while something moves ----------
  function kick() { if (!raf && !disposed) raf = requestAnimationFrame(frame); }
  const pos = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  function frame(now) {
    raf = 0;
    if (disposed || document.hidden) return;
    let moving = false;
    pointer.px += (pointer.x - pointer.px) * 0.08;
    pointer.py += (pointer.y - pointer.py) * 0.08;
    if (Math.abs(pointer.x - pointer.px) + Math.abs(pointer.y - pointer.py) > 0.001) moving = true;
    signs.forEach((s, k) => {
      const want = k === active ? 1.07 : 1;
      s.scale += (want - s.scale) * 0.2;
      if (Math.abs(want - s.scale) < 0.001) s.scale = want; else moving = true;
      s.board.scale.setScalar(s.scale);
    });
    if (drive) {
      const k = Math.min(1, Math.max(0, (now - drive.start) / (DRIVE * 1000)));
      const u = ease(k);
      drive.curve.getPointAt(u, pos);
      drive.curve.getPointAt(Math.min(1, u + 0.12), tgt);
      tgt.y = EYE * 0.95;
      tgt.lerpVectors(START.target, tgt, Math.min(1, k * 2.5));
      if (k < 1) moving = true;
    } else {
      pos.copy(START.pos);
      tgt.copy(START.target);
      // Parallax: the view turns a little toward the pointer.
      tgt.x += pointer.px * 0.9;
      tgt.y -= pointer.py * 0.35;
    }
    camera.position.copy(pos);
    camera.lookAt(tgt);
    renderer.render(scene, camera);
    if (moving) kick();
  }

  function measure() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow windows widen the view so both side signs stay in frame (half-width 0.53 of the depth).
    camera.fov = Math.max(FOV, THREE.MathUtils.radToDeg(2 * Math.atan(0.53 / camera.aspect)));
    camera.updateProjectionMatrix();
    kick();
  }

  // ---------- Go: drive down the branch, then load the role site ----------
  function go(i) {
    if (drive || disposed || !roads[i]) return;
    const r = roads[i];
    setActive(i);
    setLabel(`Driving to ${r.title}.`);
    if (reduce.matches) { location.href = r.path; return; }
    const b = branchCurve(r.dir);
    const pts = [START.pos.clone(), new THREE.Vector3(0, EYE, FORK.z + 4), new THREE.Vector3(0, EYE, FORK.z - 1)];
    for (const t of [0.12, 0.22, 0.32]) pts.push(b.getPoint(t).setY(EYE));
    drive = { curve: new THREE.CatmullRomCurve3(pts), start: performance.now() };
    root.classList.add('is-driving');
    setTimeout(() => fade.classList.add('is-on'), (DRIVE - 0.45) * 1000);
    leaveTimer = setTimeout(() => { location.href = r.path; }, DRIVE * 1000);
    kick();
  }
  // Back from a role site may restore this page from the cache: stand at the fork again.
  function onPageShow(e) {
    if (!e.persisted) return;
    clearTimeout(leaveTimer);
    drive = null;
    root.classList.remove('is-driving');
    fade.classList.remove('is-on');
    setActive(-1);
  }

  // ---------- Pointer, keys, links ----------
  const raycaster = new THREE.Raycaster();
  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const h = raycaster.intersectObjects(signs.map((s) => s.group), true)[0];
    return h ? h.object.userData.sign : -1;
  }
  function onMove(e) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    if (drive) return;
    const i = hit(e);
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
    if (i !== hovered) {
      hovered = i;
      const focused = links.indexOf(document.activeElement);
      setActive(i >= 0 ? i : focused);
    }
    kick();
  }
  function onLeave() { pointer.x = 0; pointer.y = 0; if (hovered >= 0 && !drive) { hovered = -1; setActive(links.indexOf(document.activeElement)); } kick(); }
  function onClick(e) { const i = hit(e); if (i >= 0) go(i); }
  function onKey(e) {
    if (drive || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
    const a = document.activeElement;
    const onScene = !a || a === document.body || a === canvas || links.includes(a);
    if (!onScene) return;
    if (e.key in KEYS) {
      e.preventDefault();
      links[KEYS[e.key]].focus(); // focus handler highlights the sign
    } else if (e.key === 'Enter' && active >= 0 && !links.includes(a)) {
      e.preventDefault();
      go(active);
    }
  }
  const linkOn = links.map((a, i) => {
    const on = () => { if (!drive) setActive(i); };
    const off = () => { if (!drive) setActive(links.indexOf(document.activeElement)); };
    const click = (e) => {
      if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      go(i);
    };
    a.addEventListener('focus', on);
    a.addEventListener('mouseenter', on);
    a.addEventListener('blur', off);
    a.addEventListener('mouseleave', off);
    a.addEventListener('click', click);
    return { a, on, off, click };
  });

  // ---------- Lifecycle ----------
  const ro = new ResizeObserver(() => { if (innerWidth <= 720) fallback(); else measure(); });
  ro.observe(stage);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', kick);
  addEventListener('pageshow', onPageShow);
  onContextLost(canvas, fallback);

  function fallback() {
    dispose();
    root.classList.remove('is-road', 'is-driving');
    stage.hidden = true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    clearTimeout(leaveTimer);
    ro.disconnect();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', kick);
    removeEventListener('pageshow', onPageShow);
    for (const { a, on, off, click } of linkOn) {
      a.removeEventListener('focus', on);
      a.removeEventListener('mouseenter', on);
      a.removeEventListener('blur', off);
      a.removeEventListener('mouseleave', off);
      a.removeEventListener('click', click);
      a.classList.remove('is-on');
    }
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) m.dispose();
    });
    signs.forEach((s) => s.dispose());
    sky.dispose();
    renderer.dispose();
    canvas.remove();
    fade.remove();
    hint.remove();
  }

  setLabel('');
  measure();
  frame(performance.now());
  canvas.classList.add('is-ready');
  return { go: (path) => go(roads.findIndex((r) => r.path === path)), dispose };
}

const stage = document.getElementById('stage');
if (stage && document.querySelector('#roads a.road') && wants3D()) {
  // Switch the layout now so the links don't jump when the scene arrives.
  document.documentElement.classList.add('is-road');
  stage.hidden = false;
  mountRoad(stage).catch((err) => {
    console.warn('Road scene unavailable, keeping the links.', err);
    document.documentElement.classList.remove('is-road');
    stage.hidden = true;
  });
}
