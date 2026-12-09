// Geometry and canvas textures for the road home page. Same monochrome palette as the desk.
import * as THREE from '/vendor/three.module.min.js';
import { C, canvasTexture } from './desk-objects.js';

const FONT = 'Inter, system-ui, sans-serif';
export const FORK = new THREE.Vector3(0, 0, -6);
export const ROAD_W = 2.8;
const SPREAD = THREE.MathUtils.degToRad(38);

// The road runs from behind the camera to the fork, then three branches bend off it and run to the horizon.
export const mainCurve = () => new THREE.LineCurve3(new THREE.Vector3(0, 0, 40), FORK.clone());
export function branchCurve(dir) { // -1 left, 0 straight on, 1 right
  const a = dir * SPREAD;
  const p1 = new THREE.Vector3(0, 0, FORK.z - 3);
  const p2 = p1.clone().add(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(130));
  return new THREE.QuadraticBezierCurve3(FORK.clone(), p1, p2);
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
function shadowed(m, cast = true) { m.castShadow = cast; m.receiveShadow = true; return m; }

export function skyTexture() {
  return canvasTexture(4, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, C.white);
    s.addColorStop(0.55, C.white);
    s.addColorStop(1, C.paper);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  });
}

// A flat strip of width w along a curve, facing up.
function ribbon(curve, w, y, segs) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const d = curve.getTangentAt(t);
    const nx = -d.z * (w / 2);
    const nz = d.x * (w / 2);
    pos.push(p.x + nx, y, p.z + nz, p.x - nx, y, p.z - nz);
    if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Points along a curve every `step` units, from `from` units in, as [position, heading].
function along(curve, step, from = 0, to = Infinity) {
  const len = curve.getLength();
  const out = [];
  for (let s = from; s < Math.min(len, to); s += step) {
    const t = s / len;
    const d = curve.getTangentAt(t);
    out.push([curve.getPointAt(t), Math.atan2(d.x, d.z)]);
  }
  return out;
}

function instanced(geo, mat, items, place) {
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  const o = new THREE.Object3D();
  items.forEach((it, i) => { place(o, it, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function buildWorld() {
  const g = new THREE.Group();
  const ground = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(700, 700), std(C.rule, { roughness: 1 })), false);
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);

  const curves = [mainCurve(), branchCurve(-1), branchCurve(0), branchCurve(1)];
  const asphalt = std(C.muted, { roughness: 0.95 });
  curves.forEach((c, i) => {
    const r = shadowed(new THREE.Mesh(ribbon(c, ROAD_W, 0.01 + i * 0.002, i ? 140 : 8), asphalt), false);
    g.add(r);
  });
  // A soft shoulder either side, a shade lighter than the asphalt.
  const verge = std(C.mid, { roughness: 1 });
  curves.forEach((c, i) => g.add(shadowed(new THREE.Mesh(ribbon(c, ROAD_W + 0.7, 0.005, i ? 140 : 8), verge), false)));

  // Centre dashes; none in the junction itself.
  const dashes = [...along(curves[0], 3, 0, 33), ...curves.slice(1).flatMap((c) => along(c, 3, 6))];
  const dashGeo = new THREE.PlaneGeometry(0.13, 1.3).rotateX(-Math.PI / 2);
  g.add(instanced(dashGeo, std(C.paper, { roughness: 0.7 }), dashes, (o, [p, h]) => {
    o.position.set(p.x, 0.02, p.z);
    o.rotation.set(0, h, 0);
  }));

  // White marker posts with a black band, a little off the road edge.
  const posts = [];
  const edge = ROAD_W / 2 + 0.75;
  for (const [c, from, to] of [[curves[0], 43, 46], [curves[1], 9, 70], [curves[2], 9, 70], [curves[3], 9, 70]]) {
    for (const [p, h] of along(c, 7, from, to)) {
      for (const side of [-1, 1]) posts.push(new THREE.Vector3(p.x + Math.cos(h) * edge * side, 0, p.z - Math.sin(h) * edge * side));
    }
  }
  const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12).translate(0, 0.45, 0);
  const bandGeo = new THREE.BoxGeometry(0.125, 0.14, 0.125).translate(0, 0.72, 0);
  g.add(instanced(postGeo, std(C.white, { roughness: 0.6 }), posts, (o, p) => o.position.copy(p)));
  g.add(instanced(bandGeo, std(C.ink, { roughness: 0.6 }), posts, (o, p) => o.position.copy(p)));

  // Trees: seeded, kept clear of every road.
  const samples = curves.flatMap((c) => along(c, 2, 0, 140).map(([p]) => p));
  const clear = (x, z) => samples.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > 16);
  let s = 11;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const trees = [];
  while (trees.length < 90) {
    const x = (rnd() * 2 - 1) * 60;
    const z = 6 - rnd() * 95;
    if (Math.abs(x) < 6 && z > -4) continue;
    if (clear(x, z)) trees.push({ x, z, k: 0.7 + rnd() * 0.9, tone: rnd() });
  }
  const crown = instanced(new THREE.ConeGeometry(0.9, 2.8, 7).translate(0, 2.4, 0), std(C.white, { roughness: 0.85, flatShading: true }), trees, (o, t) => {
    o.position.set(t.x, 0, t.z);
    o.scale.setScalar(t.k);
    o.rotation.set(0, t.tone * 6, 0);
  });
  const tones = [new THREE.Color(C.mid), new THREE.Color(C.muted), new THREE.Color(C.ink2)];
  trees.forEach((t, i) => crown.setColorAt(i, tones[Math.floor(t.tone * 2.4)]));
  g.add(crown);
  g.add(instanced(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 6).translate(0, 0.55, 0), std(C.ink2), trees, (o, t) => {
    o.position.set(t.x, 0, t.z);
    o.scale.setScalar(t.k);
  }));

  // Low hills on the horizon; the fog turns them pale.
  const hill = std(C.mid, { roughness: 1 });
  for (const [x, z, sx, sy] of [[-120, -150, 90, 16], [-10, -175, 110, 13], [120, -150, 95, 18], [210, -110, 70, 14], [-210, -110, 70, 12]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), hill);
    m.scale.set(sx, sy, 30);
    m.position.set(x, -2, z);
    g.add(m);
  }
  return g;
}

// ---------- Signs ----------
export const BOARD = { w: 3.7, h: 0.78, d: 0.08 };

function arrow(g, dir, x, y, s) {
  g.beginPath();
  if (dir === 0) { g.moveTo(x, y - s * 0.55); g.lineTo(x + s * 0.5, y + s * 0.35); g.lineTo(x - s * 0.5, y + s * 0.35); }
  else { const f = dir; g.moveTo(x + f * s * 0.55, y); g.lineTo(x - f * s * 0.35, y - s * 0.5); g.lineTo(x - f * s * 0.35, y + s * 0.5); }
  g.closePath();
  g.fill();
}

function boardTexture(title, dir, on) {
  return canvasTexture(1024, Math.round((1024 * BOARD.h) / BOARD.w), (g, w, h) => {
    const bg = on ? C.white : C.ink;
    const fg = on ? C.ink : C.paper;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    // Lit, the board gets a solid ink edge so it still reads against the white sky.
    if (on) { g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); }
    g.lineWidth = 5;
    g.strokeRect(on ? 26 : 14, on ? 26 : 14, w - (on ? 52 : 28), h - (on ? 52 : 28));
    const text = title.toUpperCase();
    const a = 46;
    const gap = 30;
    let size = 78;
    const set = () => { g.font = `700 ${size}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = `${Math.round(size * 0.06)}px`; };
    set();
    while (g.measureText(text).width + a + gap > w - 120 && size > 30) { size -= 2; set(); }
    const tw = g.measureText(text).width;
    const total = tw + a + gap;
    const x0 = (w - total) / 2;
    g.fillStyle = fg;
    g.textBaseline = 'middle';
    // The arrow leads for left and straight on, and trails for right.
    const ax = dir === 1 ? x0 + tw + gap + a / 2 : x0 + a / 2;
    const tx = dir === 1 ? x0 : x0 + a + gap;
    arrow(g, dir, ax, h / 2, a);
    g.fillText(text, tx, h / 2 + size * 0.04);
  });
}

// One signpost. Left and right stand on a single post beside the fork; straight on hangs from a gantry.
export function buildSign({ title, dir, index }) {
  const g = new THREE.Group();
  const idle = boardTexture(title, dir, false);
  const lit = boardTexture(title, dir, true);
  const face = new THREE.MeshBasicMaterial({ map: idle, toneMapped: false });
  const back = std(C.ink2, { roughness: 0.6 });
  const board = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BOARD.w, BOARD.h, BOARD.d), [back, back, back, back, face, back]));
  const metal = std(C.ink2, { roughness: 0.5 });
  const post = (x, h) => {
    const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, h, 14), metal));
    m.position.set(x, h / 2, -0.08);
    return m;
  };
  const parts = [board];
  if (dir === 0) {
    const span = ROAD_W / 2 + 0.75;
    board.position.set(0, 4.15, 0);
    const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 0.3, 0.12, 0.12), metal));
    beam.position.set(0, 4.62, -0.08);
    parts.push(post(-span, 4.7), post(span, 4.7), beam);
  } else {
    board.position.set(dir * 0.95, 3.0, 0);
    parts.push(post(0, 3.45));
  }
  for (const p of parts) { p.userData.sign = index; g.add(p); }
  return {
    group: g,
    board,
    setActive(on) { face.map = on ? lit : idle; face.needsUpdate = true; },
    dispose() { idle.dispose(); lit.dispose(); },
  };
}
