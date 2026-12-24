// Interaction motion shared by the pages. No library: CSS transitions do most of the work because they retarget from wherever
// they are, and the few scripted motions below read the current visual state before they start again.
// Importing this file touches no DOM, so the pure parts are unit tested in Node.
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const easeOut = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
export const countAt = (from, to, t) => Math.round(from + (to - from) * easeOut(t));
// How far a magnetic control leans: a fifth of the pointer's distance from its centre, never more than `max` pixels.
export const lean = (delta, max = 5) => clamp(delta * 0.2, -max, max);

// ---------- press: compress on pointer or key, spring back on release (the .is-pressed rules are in the stylesheets) ----------
const PRESSABLE = 'button, summary, a, [role=button]';
const HOLD = 90; // a quick tap still shows
export function initPress(root = document) {
  let el = null, since = 0;
  const down = (target) => {
    const next = target.closest?.(PRESSABLE);
    if (!next || next.disabled) return;
    if (el && el !== next) el.classList.remove('is-pressed');
    el = next; since = performance.now(); el.classList.add('is-pressed');
  };
  const up = () => {
    if (!el) return;
    const was = el, stamp = since; el = null;
    setTimeout(() => { if (el !== was || since === stamp) was.classList.remove('is-pressed'); }, Math.max(0, HOLD - (performance.now() - stamp)));
  };
  root.addEventListener('pointerdown', (e) => { if (e.button === 0) down(e.target); }, { passive: true });
  for (const ev of ['pointerup', 'pointercancel', 'dragend']) addEventListener(ev, up, { passive: true });
  root.addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || (e.key === ' ' && !e.target.closest?.('a')))) down(e.target); });
  root.addEventListener('keyup', up);
  for (const ev of ['blur', 'pagehide']) addEventListener(ev, up);
}

// ---------- counter ----------
// The visible figure counts; assistive technology gets only the final value. Calling it again mid-count goes on from the
// figure on screen. When nothing animates the final value is plain text at once.
const counts = new WeakMap();
export function countTo(el, to, { from, pad = 0, duration = 350 } = {}) {
  const fmt = (n) => String(n).padStart(pad, '0');
  const running = counts.get(el);
  const start = running ? running.value : (from ?? (parseInt(el.textContent, 10) || 0));
  if (running) { if (running.to === to) return; cancelAnimationFrame(running.raf); counts.delete(el); }
  if (start === to || reduced() || document.hidden) { el.textContent = fmt(to); return; }
  const doc = el.ownerDocument, real = doc.createElement('span'), shown = doc.createElement('span');
  real.className = 'sr'; real.textContent = fmt(to);
  shown.setAttribute('aria-hidden', 'true'); shown.textContent = fmt(start);
  el.replaceChildren(real, shown);
  const state = { value: start, to, raf: 0 }, t0 = performance.now();
  const step = (now) => {
    const t = (now - t0) / duration;
    if (t >= 1) { counts.delete(el); el.textContent = fmt(to); return; }
    state.value = countAt(start, to, t); shown.textContent = fmt(state.value);
    state.raf = requestAnimationFrame(step);
  };
  state.raf = requestAnimationFrame(step);
  counts.set(el, state);
}

// ---------- magnetic calls to action and spotlight: mouse only, off with reduced motion ----------
export function magnetic(el) {
  if (!el || !finePointer() || reduced()) return;
  el.classList.add('is-magnetic');
  el.addEventListener('pointermove', (e) => {
    if (reduced()) return;
    const r = el.getBoundingClientRect();
    const now = getComputedStyle(el).translate.split(' ').map(parseFloat); // the lean in progress is part of the box
    const x = lean(e.clientX - (r.left - (now[0] || 0) + r.width / 2)), y = lean(e.clientY - (r.top - (now[1] || 0) + r.height / 2), 3);
    el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  });
  el.addEventListener('pointerleave', () => { el.style.translate = ''; });
}
export function spotlight(el) {
  if (!el || !finePointer() || reduced()) return;
  el.classList.add('has-spot');
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
    el.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
  }, { passive: true });
}

// ---------- FLIP for a filtered list ----------
// `keep(el)` says which items stay. Stayers glide, newcomers fade in, leavers fade out in place. Every start value is read
// from the screen before the running animations are cancelled, so changing the filter half way does not jump.
const flips = new WeakMap();
export function filterList(list, items, keep, { duration = 320 } = {}) {
  const still = reduced();
  const before = new Map(items.map((el) => {
    if (el.hidden) return [el, null];
    const r = el.getBoundingClientRect();
    return [el, { x: r.left, y: r.top, w: r.width, o: +getComputedStyle(el).opacity }];
  }));
  const base = list.getBoundingClientRect(), baseX = base.left + list.clientLeft, baseY = base.top + list.clientTop;
  for (const el of items) {
    flips.get(el)?.cancel(); flips.delete(el);
    el.style.cssText = ''; el.inert = false;
    el.hidden = !keep(el);
  }
  if (still) return;
  const run = (el, frames, done) => {
    const a = el.animate(frames, { duration, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    flips.set(el, a);
    a.onfinish = () => { if (flips.get(el) === a) { flips.delete(el); done?.(); } };
  };
  const after = new Map(items.filter((el) => !el.hidden).map((el) => [el, el.getBoundingClientRect()]));
  for (const el of items) {
    const b = before.get(el), a = after.get(el);
    if (a && b) {
      const dx = b.x - a.left, dy = b.y - a.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || b.o < 1) run(el, [{ transform: `translate(${dx}px, ${dy}px)`, opacity: b.o }, { transform: 'none', opacity: 1 }]);
    } else if (a) run(el, [{ transform: 'scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
    else if (b) {
      el.hidden = false; el.inert = true;
      Object.assign(el.style, { position: 'absolute', margin: '0', zIndex: '-1', left: `${b.x - baseX}px`, top: `${b.y - baseY}px`, width: `${b.w}px`, opacity: '0' });
      run(el, [{ opacity: b.o }, { opacity: 0 }], () => { el.hidden = true; el.inert = false; el.style.cssText = ''; });
    }
  }
}
