// Geometry, materials and canvas textures for the desk scene. Monochrome only: the eight greys of site/palette.mjs.
import * as THREE from '/vendor/three.module.min.js';
import { RoundedBoxGeometry } from '/vendor/three-rounded-box.js';

export const C = { ink: '#09090A', ink1: '#19191C', ink2: '#202023', muted: '#4C4C50', mid: '#8A8A8E', rule: '#DCDAD6', paper: '#F2F1EE', white: '#FFFFFF' };
const FONT = 'Inter, system-ui, sans-serif';

// Case sizes (world units). The spine faces +z.
export const CASE = { w: 1.5, tray: 0.125, lid: 0.024, d: 1.05 };
CASE.h = CASE.tray + CASE.lid;
export const SCREEN = { w: 1.84, h: 1.035 };

// Spine colours cycle down the stack; text is the opposite end of the scale.
const SPINES = [C.ink, C.white, C.muted, C.rule, C.ink2, C.mid];
const dark = (c) => [C.ink, C.ink1, C.ink2, C.muted].includes(c);

// Long titles get the short name the mockup used; the full title is in the sheet and the canvas label.
const SPINE_LABELS = {
  elt: 'ELT data quality', lifestyle: 'Safe RL planner', potato: 'Potato traceability',
  curriculum: 'UND degree plans', youtube: 'YouTube ETL', gradcam: 'AI-face detectors',
};
export const spineLabel = (id, title) => SPINE_LABELS[id] || title;
export const pad = (n) => String(n).padStart(2, '0');

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
const basic = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
const box = (w, h, d, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d));

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function fitText(ctx, text, weight, size, maxW, min = 10) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; } while (ctx.measureText(text).width > maxW && --s > min);
  return s;
}

function wrap(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------- Room ----------
function windowTexture() {
  return canvasTexture(2048, 900, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, C.white);
    sky.addColorStop(1, C.paper);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const city = (alpha, base, seed, minH, maxH) => {
      g.globalAlpha = alpha;
      g.fillStyle = C.rule;
      let x = -20;
      let s = seed;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      while (x < w) {
        const bw = 70 + rnd() * 150;
        const bh = minH + rnd() * (maxH - minH);
        g.fillRect(x, base - bh, bw, bh + 4);
        x += bw + rnd() * 30;
      }
      g.globalAlpha = 1;
    };
    city(0.45, h, 7, 220, 560);
    city(1, h, 3, 120, 380);
  });
}

export function buildRoom() {
  const g = new THREE.Group();
  const wall = mesh(new THREE.PlaneGeometry(30, 14), std(C.paper, { roughness: 1, emissive: C.paper, emissiveIntensity: 0.4 }), { cast: false });
  wall.position.set(0, 3, -1.75);
  g.add(wall);
  // Window: unlit daylight picture in a pale frame, with a rolled blind at the top.
  const win = { w: 6.4, h: 2.8, y: 2.9 };
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(win.w, win.h), basic(windowTexture()));
  pane.position.set(0, win.y, -1.74);
  g.add(pane);
  const frameMat = std(C.white, { roughness: 0.6 });
  const bar = (w, h, x, y, d = 0.12) => { const b = mesh(box(w, h, d), frameMat, { cast: false }); b.position.set(x, y, -1.7); g.add(b); };
  bar(win.w + 0.24, 0.12, 0, win.y + win.h / 2);
  bar(win.w + 0.24, 0.16, 0, win.y - win.h / 2, 0.3);
  bar(0.12, win.h, -win.w / 2, win.y);
  bar(0.12, win.h, win.w / 2, win.y);
  bar(0.06, win.h, 0, win.y, 0.06);
  const blind = mesh(new THREE.CylinderGeometry(0.07, 0.07, win.w + 0.1, 24), std(C.rule), { cast: false });
  blind.rotation.z = Math.PI / 2;
  blind.position.set(0, win.y + win.h / 2 - 0.16, -1.6);
  g.add(blind);
  for (let i = 0; i < 2; i++) {
    const slat = mesh(box(win.w - 0.1, 0.03, 0.05), std(C.rule), { cast: false });
    slat.position.set(0, win.y + win.h / 2 - 0.34 - i * 0.16, -1.62);
    g.add(slat);
  }
  // Desk: one long top; its front edge runs off the bottom of the view.
  const top = mesh(box(12, 0.14, 6, 0.03), std(C.rule, { roughness: 0.9 }));
  top.position.set(0, -0.07, 1.25);
  g.add(top);
  const floor = mesh(new THREE.PlaneGeometry(30, 12), std(C.mid, { roughness: 1 }), { cast: false });
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.4;
  g.add(floor);
  return g;
}

export function buildLamp() {
  const g = new THREE.Group();
  const metal = std(C.muted, { roughness: 0.45, metalness: 0.2 });
  const black = std(C.ink2, { roughness: 0.5 });
  const base = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 40), black);
  base.position.y = 0.03;
  g.add(base);
  const rod = (a, b) => {
    const len = a.distanceTo(b);
    const m = mesh(new THREE.CylinderGeometry(0.028, 0.028, len, 12), metal);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(m);
  };
  const p0 = new THREE.Vector3(0, 0.06, 0);
  const p1 = new THREE.Vector3(0.25, 1.35, 0);
  const p2 = new THREE.Vector3(0.95, 1.75, 0);
  rod(p0, p1);
  rod(p1, p2);
  const joint = mesh(new THREE.SphereGeometry(0.05, 16, 12), black);
  joint.position.copy(p1);
  g.add(joint);
  // Shade: a cone whose open end points down and toward the desk.
  const head = new THREE.Group();
  head.position.copy(p2);
  head.rotation.z = 0.4;
  const shade = mesh(new THREE.ConeGeometry(0.3, 0.42, 40, 1, true), std(C.ink2, { roughness: 0.4, side: THREE.DoubleSide }));
  shade.position.y = -0.12;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: C.white }));
  bulb.position.y = -0.3;
  head.add(shade, bulb);
  g.add(head);
  return g;
}

// ---------- Computer ----------
export function buildComputer() {
  const g = new THREE.Group();
  const shell = std(C.rule, { roughness: 0.55 });
  const black = std(C.ink, { roughness: 0.4 });
  const base = mesh(box(2.5, 0.3, 1.5, 0.04), shell);
  base.position.set(0, 0.15, -0.45);
  g.add(base);
  const slot = mesh(box(0.95, 0.035, 0.02), black, { cast: false });
  slot.position.set(0.55, 0.16, 0.3);
  g.add(slot);
  const led = new THREE.Mesh(box(0.05, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: C.muted }));
  led.position.set(-0.95, 0.16, 0.3);
  g.add(led);
  const housing = mesh(box(2.2, 1.5, 1.05, 0.08), shell);
  housing.position.set(0, 1.08, -0.6);
  g.add(housing);
  const front = -0.6 + 0.525;
  const bezel = mesh(box(2.0, 1.2, 0.02, 0.008), std(C.ink2, { roughness: 0.3 }), { cast: false });
  bezel.position.set(0, 1.1, front + 0.005);
  g.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ color: C.white, toneMapped: false }));
  screen.position.set(0, 1.1, front + 0.017);
  screen.userData.hit = 'screen';
  g.add(screen);
  // Keyboard in front.
  const kb = mesh(box(1.9, 0.07, 0.6, 0.02), std(C.ink2, { roughness: 0.6 }));
  kb.position.set(0, 0.035, 0.75);
  g.add(kb);
  const keys = canvasTexture(1024, 320, (c, w, h) => {
    c.fillStyle = C.ink2;
    c.fillRect(0, 0, w, h);
    c.fillStyle = C.muted;
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) c.fillRect(20 + k * 66.5, 18 + r * 60, 58, 50);
  });
  const keyTop = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.52), std(C.white, { map: keys, roughness: 0.7 }));
  keyTop.rotation.x = -Math.PI / 2;
  keyTop.position.set(0, 0.072, 0.75);
  keyTop.receiveShadow = true;
  g.add(keyTop);
  return { group: g, screen, slot: new THREE.Vector3(0.55, 0.16, 0.3) };
}

// ---------- Screen cards ----------
const SW = 1280;
const SH = 720;

export function posterCard(img) {
  return canvasTexture(SW, SH, (c, w, h) => {
    c.drawImage(img, 0, 0, w, h);
    c.fillStyle = 'rgba(9,9,10,.55)';
    c.beginPath();
    c.arc(w / 2, h / 2, 64, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = C.white;
    c.beginPath();
    c.moveTo(w / 2 - 18, h / 2 - 28);
    c.lineTo(w / 2 + 30, h / 2);
    c.lineTo(w / 2 - 18, h / 2 + 28);
    c.fill();
  });
}

function card(caption, title, note) {
  return canvasTexture(SW, SH, (c, w, h) => {
    c.fillStyle = C.ink1;
    c.fillRect(0, 0, w, h);
    c.fillStyle = C.mid;
    c.font = `600 30px ${FONT}`;
    c.letterSpacing = '4px';
    c.fillText(caption.toUpperCase(), 96, 150);
    c.letterSpacing = '0px';
    c.fillStyle = C.paper;
    c.font = `600 72px ${FONT}`;
    const lines = wrap(c, title, w - 192).slice(0, 3);
    lines.forEach((l, i) => c.fillText(l, 96, 270 + i * 88));
    c.fillStyle = C.rule;
    c.font = `400 34px ${FONT}`;
    c.fillText(note, 96, h - 110);
  });
}
export const comingCard = (num, title) => card(`Case ${num}`, title, 'Walkthrough coming. The code is on GitHub.');
export const idleCard = (n) => card('Pick a case', `${n} projects on the desk`, '← → to browse  ·  Enter to play');

// ---------- Cases ----------
function spineTexture(num, label, bg) {
  return canvasTexture(2048, Math.round(2048 * CASE.tray / CASE.w), (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const fg = dark(bg) ? C.paper : C.ink;
    c.textBaseline = 'middle';
    c.fillStyle = dark(bg) ? C.mid : C.muted;
    c.font = `600 ${Math.round(h * 0.42)}px ${FONT}`;
    c.fillText(num, 56, h / 2 + 2);
    c.fillStyle = fg;
    c.letterSpacing = '4px';
    const text = label.toUpperCase();
    fitText(c, text, 700, Math.round(h * 0.56), w - 260);
    c.fillText(text, 200, h / 2 + 2);
    c.letterSpacing = '0px';
  });
}

function coverTexture(num, title, bg, hasVideo) {
  return canvasTexture(1024, Math.round(1024 * CASE.d / CASE.w), (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const fg = dark(bg) ? C.paper : C.ink;
    c.strokeStyle = dark(bg) ? C.muted : C.rule;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(w - 150, h - 150, 230, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(w - 150, h - 150, 60, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = dark(bg) ? C.mid : C.muted;
    c.font = `600 30px ${FONT}`;
    c.letterSpacing = '4px';
    c.fillText(`CASE ${num}`, 64, 100);
    c.letterSpacing = '0px';
    c.fillStyle = fg;
    c.font = `600 64px ${FONT}`;
    wrap(c, title, w - 140).slice(0, 4).forEach((l, i) => c.fillText(l, 64, 200 + i * 78));
    c.fillStyle = dark(bg) ? C.rule : C.muted;
    c.font = `400 30px ${FONT}`;
    c.fillText(hasVideo ? 'Walkthrough on the screen' : 'Walkthrough coming', 64, h - 64);
  });
}

function holderTexture(bg) {
  return canvasTexture(512, Math.round(512 * CASE.d / CASE.w), (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark(bg) ? C.muted : C.mid;
    c.lineWidth = 3;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.beginPath(); c.arc(w / 2, h / 2, h * 0.42, 0, Math.PI * 2); c.stroke();
    c.fillStyle = dark(bg) ? C.muted : C.mid;
    c.beginPath(); c.arc(w / 2, h / 2, 26, 0, Math.PI * 2); c.fill();
  });
}

function discTexture(num) {
  return canvasTexture(512, 512, (c, w) => {
    const r = w / 2;
    const grad = c.createRadialGradient(r, r, 40, r, r, r);
    grad.addColorStop(0, C.rule);
    grad.addColorStop(0.5, C.white);
    grad.addColorStop(1, C.rule);
    c.fillStyle = grad;
    c.fillRect(0, 0, w, w);
    c.strokeStyle = C.mid;
    c.lineWidth = 2;
    for (const k of [70, 120, 250]) { c.beginPath(); c.arc(r, r, k, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = C.muted;
    c.beginPath();
    c.arc(r, r, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = C.ink2;
    c.font = `600 34px ${FONT}`;
    c.textAlign = 'center';
    c.fillText(num, r, r + 180);
  });
}

// A two-tone frame so the focus ring shows on black and white spines alike.
function ringGeometry(w, h, t) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  const hole = new THREE.Path();
  hole.moveTo(-w / 2 + t, -h / 2 + t); hole.lineTo(-w / 2 + t, h / 2 - t); hole.lineTo(w / 2 - t, h / 2 - t); hole.lineTo(w / 2 - t, -h / 2 + t); hole.lineTo(-w / 2 + t, -h / 2 + t);
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s);
}

export function buildCase({ id, num, title, hasVideo, index }) {
  const bg = SPINES[index % SPINES.length];
  const shell = std(bg, { roughness: 0.35 });
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const spine = basicLit(spineTexture(num, spineLabel(id, title), bg));
  const tray = mesh(new THREE.BoxGeometry(CASE.w, CASE.tray, CASE.d), [shell, shell, shell, shell, spine, shell]);
  tray.position.y = CASE.tray / 2;
  body.add(tray);
  const holder = new THREE.Mesh(new THREE.PlaneGeometry(CASE.w - 0.06, CASE.d - 0.06), std(C.white, { map: holderTexture(bg), roughness: 0.5 }));
  holder.rotation.x = -Math.PI / 2;
  holder.position.y = CASE.tray + 0.001;
  holder.receiveShadow = true;
  body.add(holder);
  const disc = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.012, 64), [
    std(C.rule, { roughness: 0.3, metalness: 0.3 }),
    std(C.white, { map: discTexture(num), roughness: 0.25, metalness: 0.15 }),
    std(C.rule),
  ], { cast: false });
  disc.position.set(0, CASE.tray + 0.007, 0);
  body.add(disc);
  // The lid hinges on the back edge; its inside carries the cover.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, CASE.tray, -CASE.d / 2);
  body.add(lidPivot);
  const lid = mesh(new THREE.BoxGeometry(CASE.w, CASE.lid, CASE.d), shell);
  lid.position.set(0, CASE.lid / 2, CASE.d / 2);
  lidPivot.add(lid);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(CASE.w - 0.04, CASE.d - 0.04), std(C.white, { map: coverTexture(num, title, bg, hasVideo), roughness: 0.6 }));
  cover.rotation.x = Math.PI / 2;
  cover.position.set(0, -0.001, CASE.d / 2);
  lidPivot.add(cover);
  const ring = new THREE.Group();
  const outer = new THREE.Mesh(ringGeometry(CASE.w + 0.05, CASE.h + 0.04, 0.022), new THREE.MeshBasicMaterial({ color: C.ink }));
  const inner = new THREE.Mesh(ringGeometry(CASE.w + 0.01, CASE.h + 0.0, 0.012), new THREE.MeshBasicMaterial({ color: C.white }));
  ring.add(outer, inner);
  ring.position.set(0, CASE.h / 2, CASE.d / 2 + 0.004);
  ring.visible = false;
  body.add(ring);
  group.traverse((o) => { o.userData.caseId = id; });
  return { id, group, body, tray, lidPivot, disc, ring };
}

// Spine text stays readable whatever the light: lit like the shell, but never darker than ~80 %.
function basicLit(map) {
  return new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: C.white, emissiveMap: map, emissiveIntensity: 0.45 });
}

// ---------- Papers ----------
function bookSpine(text, bg) {
  return canvasTexture(1024, 140, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = dark(bg) ? C.paper : C.ink;
    c.textBaseline = 'middle';
    c.letterSpacing = '5px';
    fitText(c, text, 700, 56, w - 80);
    c.fillText(text, 40, h / 2 + 2);
  });
}

export function buildBooks(count) {
  const g = new THREE.Group();
  const book = (w, h, d, bg, text) => {
    const shell = std(bg, { roughness: 0.7 });
    const pages = std(C.white, { roughness: 0.9 });
    const m = mesh(new THREE.BoxGeometry(w, h, d), [pages, shell, shell, shell, basicLit(bookSpine(text, bg)), pages]);
    return m;
  };
  const a = book(1.2, 0.2, 0.9, C.ink2, `PAPERS · ${count}`);
  a.position.y = 0.1;
  const b = book(1.1, 0.16, 0.84, C.white, 'ICSENG 2026 · THESIS');
  b.position.set(0.05, 0.28, -0.02);
  b.rotation.y = 0.07;
  g.add(a, b);
  g.traverse((o) => { o.userData.hit = 'papers'; });
  return g;
}
