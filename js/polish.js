// Micro-interactions layer. Loads on every page; each behaviour is feature-detected
// against the elements present, so the same module serves role pages, the gallery,
// project pages and the home road. Progressive enhancement: with no JS the site is
// unchanged; with reduced motion we keep the functional behaviours (sort, drag, undo)
// but skip the decorative motion.

const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
const motionOk = () => !reduceMQ.matches;
const EASE = 'cubic-bezier(.2,.8,.2,1)';

if (motionOk()) document.documentElement.classList.add('motion-ok');
reduceMQ.addEventListener?.('change', () => {
  document.documentElement.classList.toggle('motion-ok', motionOk());
});

const raf = (fn) => requestAnimationFrame(fn);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- 2. Tab indicator ------------------------------------------------------ */
function tabIndicator() {
  const nav = document.querySelector('.topnav');
  if (!nav) return;
  const buttons = [...nav.querySelectorAll('button')].filter((b) => !b.hidden);
  if (!buttons.length) return;
  const ind = document.createElement('span');
  ind.className = 'tab-ind';
  ind.setAttribute('aria-hidden', 'true');
  nav.prepend(ind);
  const moveTo = (btn) => {
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.transform = `translateX(${btn.offsetLeft}px)`;
    ind.style.opacity = '1';
  };
  const hide = () => { ind.style.opacity = '0'; };
  buttons.forEach((b) => {
    b.addEventListener('mouseenter', () => moveTo(b));
    b.addEventListener('focus', () => moveTo(b));
  });
  nav.addEventListener('mouseleave', hide);
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) hide(); });
}

/* ---- 3. Number counter ----------------------------------------------------- */
function numberCounters() {
  const targets = [...document.querySelectorAll('.caption.num, .card-num, [data-count]')];
  if (!targets.length) return;
  const run = (el) => {
    const text = el.textContent;
    const m = text.match(/\d+/);
    if (!m) return;
    const end = parseInt(m[0], 10);
    const pad = m[0].length;
    const prefix = text.slice(0, m.index);
    const suffix = text.slice(m.index + m[0].length);
    if (!motionOk() || end === 0) return; // leave the real value in place
    const dur = clamp(end * 60 + 240, 350, 1100);
    const t0 = performance.now();
    const step = (t) => {
      const u = clamp((t - t0) / dur, 0, 1);
      const val = Math.round((1 - Math.pow(1 - u, 3)) * end);
      el.textContent = `${prefix}${String(val).padStart(pad, '0')}${suffix}`;
      if (u < 1) raf(step);
    };
    el.textContent = `${prefix}${'0'.padStart(pad, '0')}${suffix}`;
    raf(step);
  };
  const io = new IntersectionObserver((entries, obs) => {
    for (const e of entries) if (e.isIntersecting) { run(e.target); obs.unobserve(e.target); }
  }, { threshold: 0.9 });
  targets.forEach((t) => io.observe(t));
}

/* ---- 4 + 12. Expanding cards (interruptible FLIP) -------------------------- */
function expandingCards() {
  const list = document.getElementById('projects');
  if (!list) return;
  const cards = [...list.querySelectorAll('.project')];
  const toggle = (card) => {
    const opening = !card.classList.contains('is-open');
    cards.forEach((c) => { if (c !== card) c.classList.remove('is-open'); });
    card.classList.toggle('is-open', opening);
    list.classList.toggle('has-open', opening);
    if (!motionOk()) return;
    // Interruptible emphasis: cancel any running animation and re-aim.
    card._emph?.cancel();
    card._emph = card.animate(
      opening
        ? [{ transform: 'scale(1)' }, { transform: 'scale(1.015)' }]
        : [{ transform: card.style.transform || 'scale(1.015)' }, { transform: 'scale(1)' }],
      { duration: 300, easing: EASE, fill: 'forwards' },
    );
  };
  cards.forEach((card) => {
    const hit = card.querySelectorAll('.poster, h3');
    hit.forEach((h) => h.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      toggle(card);
    }));
  });
}

/* ---- 5. Magnetic buttons --------------------------------------------------- */
function magnetic() {
  if (!motionOk() || !matchMedia('(pointer:fine)').matches) return;
  const els = [...document.querySelectorAll('.key, .icon')];
  els.forEach((el) => {
    el.classList.add('magnetic');
    const pull = (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${clamp(dx * 0.3, -10, 10)}px, ${clamp(dy * 0.3, -8, 8)}px)`;
    };
    const reset = () => { el.style.transform = ''; };
    el.addEventListener('pointermove', pull);
    el.addEventListener('pointerleave', reset);
  });
}

/* ---- 6. Mouse spotlight ---------------------------------------------------- */
function spotlight() {
  const intro = document.querySelector('.intro');
  if (!intro || !matchMedia('(pointer:fine)').matches) return;
  const glow = document.createElement('div');
  glow.className = 'spotlight';
  glow.setAttribute('aria-hidden', 'true');
  intro.prepend(glow);
  intro.addEventListener('pointermove', (e) => {
    const r = intro.getBoundingClientRect();
    glow.style.setProperty('--sx', `${((e.clientX - r.left) / r.width) * 100}%`);
    glow.style.setProperty('--sy', `${((e.clientY - r.top) / r.height) * 100}%`);
  });
}

/* ---- 7. Icon morphing (download glyph on the CV button) -------------------- */
function morphCvIcon() {
  document.querySelectorAll('.key[download], a.key[href$=".pdf"]').forEach((key) => {
    if (key.querySelector('.morph')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'morph');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<path class="arm" d="M12 3v11"/><path class="arm" d="M7 10l5 5 5-5"/><line class="tray" x1="5" y1="20" x2="19" y2="20"/>';
    key.appendChild(svg);
  });
}

/* ---- 9. Slide direction for sheets ---------------------------------------- */
function sheetSlideDirection() {
  const dir = { projects: 'left', papers: 'up', skills: 'right' };
  document.querySelectorAll('[data-sheet]').forEach((btn) => {
    // Capture phase so the attribute is set before ui.js opens the dialog.
    btn.addEventListener('click', () => {
      document.documentElement.dataset.sheetFrom = dir[btn.dataset.sheet] || 'up';
    }, true);
  });
}

/* ---- 10 + 11 + 13. Sort, drag-and-drop reorder, animated undo ------------- */
function sortAndReorder() {
  const list = document.getElementById('projects');
  if (!list) return;
  const heading = list.querySelector('.caption');
  const cards = () => [...list.querySelectorAll('.project')];
  if (cards().length < 2) return;

  const origin = cards(); // DOM order == curated "01→" order
  let prevOrder = null;   // snapshot for undo

  // FLIP: record positions, reorder, then animate from old to new.
  const flip = (mutate) => {
    const items = cards();
    const first = new Map(items.map((c) => [c, c.getBoundingClientRect()]));
    mutate();
    if (!motionOk()) return;
    for (const c of cards()) {
      const a = first.get(c); if (!a) continue;
      const b = c.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) continue;
      c._flip?.cancel(); // interruptible
      c._flip = c.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 320, easing: EASE },
      );
    }
  };

  const applyOrder = (order) => flip(() => order.forEach((c) => list.appendChild(c)));

  // Controls
  const bar = document.createElement('div');
  bar.className = 'polish-bar';
  bar.innerHTML = '<span class="polish-label">Sort</span>';
  const mkChip = (label, pressed) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'polish-chip'; b.textContent = label;
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    bar.appendChild(b); return b;
  };
  const chipCurated = mkChip('01 \u2192', true);
  const chipAZ = mkChip('A \u2013 Z', false);
  (heading || list.firstChild).after(bar);

  const press = (active) => {
    chipCurated.setAttribute('aria-pressed', String(active === chipCurated));
    chipAZ.setAttribute('aria-pressed', String(active === chipAZ));
  };
  const snapshot = (next) => {
    const before = cards();
    next();
    prevOrder = before;
    showUndo();
  };
  chipCurated.addEventListener('click', () => snapshot(() => { applyOrder(origin); press(chipCurated); }));
  chipAZ.addEventListener('click', () => snapshot(() => {
    const sorted = cards().sort((a, b) => {
      const ta = a.querySelector('h3')?.textContent || '';
      const tb = b.querySelector('h3')?.textContent || '';
      return ta.localeCompare(tb);
    });
    applyOrder(sorted); press(chipAZ);
  }));

  // Drag-and-drop reorder (HTML5 DnD; works with mouse and keyboardless pointers)
  list.classList.add('dnd-on');
  let dragged = null;
  cards().forEach((card) => {
    card.setAttribute('draggable', 'true');
    card.setAttribute('data-draggable', '');
    card.addEventListener('dragstart', (e) => {
      dragged = card; card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      prevOrder = cards();
    });
    card.addEventListener('dragend', () => { card.classList.remove('dragging'); dragged = null; });
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!dragged || dragged === card) return;
      const r = card.getBoundingClientRect();
      const after = (e.clientY - r.top) / r.height > 0.5;
      flip(() => card[after ? 'after' : 'before'](dragged));
    });
    card.addEventListener('drop', (e) => { e.preventDefault(); press(null); showUndo(); });
  });

  // Animated undo
  let undoEl = null, undoTimer = null;
  function showUndo() {
    if (!prevOrder) return;
    if (!undoEl) {
      undoEl = document.createElement('div');
      undoEl.className = 'polish-undo'; undoEl.setAttribute('role', 'status');
      undoEl.innerHTML = '<span>Order changed</span><button type="button">Undo</button>';
      document.body.appendChild(undoEl);
      undoEl.querySelector('button').addEventListener('click', () => {
        if (prevOrder) { applyOrder(prevOrder); prevOrder = null; press(chipCurated); }
        hideUndo();
      });
    }
    raf(() => undoEl.classList.add('show'));
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndo, 6000);
  }
  function hideUndo() { undoEl?.classList.remove('show'); }
}

/* ---- boot ------------------------------------------------------------------ */
function init() {
  tabIndicator();
  numberCounters();
  expandingCards();
  magnetic();
  spotlight();
  morphCvIcon();
  sheetSlideDirection();
  sortAndReorder();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
