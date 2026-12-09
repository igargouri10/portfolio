import { wants3D } from './capability.js';
import { initTopbar, setView } from './ui.js';

const role = document.currentScript?.dataset.role
  || document.querySelector('script[data-role]')?.dataset.role;
const stage = document.getElementById('stage');
const toggle = document.getElementById('view-toggle');

initTopbar(document);

let saved = null;
try { saved = sessionStorage.getItem('view'); } catch {}

let mounted = false;
async function showDesk() {
  try {
    if (!mounted) {
      const { mountDesk } = await import('./desk.js');
      await mountDesk(stage, role);
      mounted = true;
    }
    setView('desk');
  } catch (err) {
    console.warn('Desk view unavailable, keeping the list.', err);
    setView('list');
  }
}

if (wants3D()) {
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (stage.hidden) showDesk(); else setView('list');
  });
  if (saved !== 'list') showDesk();
}
