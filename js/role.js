import { wants3D } from './capability.js';
import { initTopbar, setView } from './ui.js';

const role = document.currentScript?.dataset.role
  || document.querySelector('script[data-role]')?.dataset.role;
const stage = document.getElementById('stage');
const toggle = document.getElementById('view-toggle');

initTopbar(document);

let saved = null;
try { saved = sessionStorage.getItem('view'); } catch {}

let mounting = null;
async function showDesk() {
  try {
    if (!document.querySelector('link[rel="modulepreload"]')) {
      const l = document.createElement('link');
      l.rel = 'modulepreload';
      l.href = '/vendor/three.module.min.js';
      document.head.append(l);
    }
    mounting ||= import('./desk.js').then(({ mountDesk }) => mountDesk(stage, role));
    await mounting;
    setView('desk');
  } catch (err) {
    mounting = null;
    console.warn('Desk view unavailable, keeping the list.', err);
    setView('list', false);
  }
}

if (wants3D()) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (stage.hidden) showDesk(); else setView('list');
  });
  if (saved !== 'list') showDesk();
}
