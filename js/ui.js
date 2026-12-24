// Top bar, sheets and list/desk view switching.
const SHEETS = { projects: 'Projects', papers: 'Papers', skills: 'Skills' };
let dialog = null;
let opener = null;

function stripIds(node) {
  node.removeAttribute?.('id');
  node.querySelectorAll?.('[id]').forEach((n) => n.removeAttribute('id'));
}

function build(name) {
  const src = document.getElementById(name);
  if (!src) return null;
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-label', SHEETS[name]);
  const head = document.createElement('div');
  head.className = 'sheet-head';
  const h = document.createElement('h2');
  h.className = 'caption';
  h.textContent = SHEETS[name];
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'sheet-close';
  close.textContent = 'Close';
  close.addEventListener('click', closeSheet);
  head.append(h, close);
  const body = document.createElement('div');
  body.className = 'sheet-body';
  for (const child of src.children) {
    if (child.matches('h2, .filters')) continue;
    const c = child.cloneNode(true);
    if (c.matches('.project')) { c.hidden = false; c.inert = false; c.style.cssText = ''; } // the sheet always lists every project
    stripIds(c);
    body.append(c);
  }
  d.append(head, body);
  d.addEventListener('click', (e) => { if (e.target === d) closeSheet(); });
  d.addEventListener('close', () => {
    d.remove();
    if (dialog === d) dialog = null;
    opener?.focus?.();
    opener = null;
  });
  return d;
}

export function openSheet(name) {
  closeSheet();
  const d = build(name);
  if (!d) return;
  opener = document.activeElement;
  document.body.append(d);
  dialog = d;
  d.showModal();
  d.querySelector('.sheet-close').focus();
}

export function closeSheet() {
  if (dialog?.open) dialog.close();
}

export function setView(view, persist = true) {
  const stage = document.getElementById('stage');
  const list = document.getElementById('list');
  const desk = view === 'desk';
  if (stage) stage.hidden = !desk;
  if (list) list.hidden = desk;
  document.documentElement.classList.toggle('is-desk', desk);
  const t = document.getElementById('view-toggle');
  if (t) t.textContent = desk ? 'List view' : 'Desk view';
  if (persist) { try { sessionStorage.setItem('view', view); } catch {} }
}

export function initTopbar(root = document) {
  root.querySelectorAll('[data-sheet]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => openSheet(b.dataset.sheet));
  });
}
