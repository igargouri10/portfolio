// Role pages: filter the project list by tool. Built from the tools already printed on each card, so it exists only with
// JavaScript and the plain list stays complete without it.
import { countTo, filterList } from './motion.js';

export const toolName = (s) => s.replace(/\s*\(.*\)$/, '').trim(); // "PostgreSQL (Supabase)" filters as PostgreSQL
// Tools used by at least two projects, most used first, then by name.
export function sharedTools(stacks) {
  const n = new Map();
  for (const stack of stacks) for (const t of new Set(stack.map(toolName))) n.set(t, (n.get(t) || 0) + 1);
  return [...n].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}

export function initFilter(section) {
  const cards = [...section.querySelectorAll('.project')];
  const stacks = new Map(cards.map((c) => [c, [...c.querySelectorAll('.stack li')].map((li) => toolName(li.textContent))]));
  const tools = sharedTools([...stacks.values()]);
  if (!tools.length) return;
  const bar = document.createElement('div');
  bar.className = 'filters';
  const group = document.createElement('div');
  group.className = 'filter-row'; group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Filter projects by tool');
  const buttons = ['All', ...tools].map((name, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', String(i === 0));
    group.append(b);
    return b;
  });
  const note = document.createElement('p'), shown = document.createElement('b'), status = document.createElement('p');
  note.className = 'filter-note'; note.setAttribute('aria-hidden', 'true'); shown.textContent = cards.length;
  note.append(shown, ` of ${cards.length} projects`);
  status.className = 'sr'; status.setAttribute('role', 'status');
  bar.append(group, note, status);
  cards[0].before(bar);
  let current = 0;
  group.addEventListener('click', (e) => {
    let i = buttons.indexOf(e.target.closest('button'));
    if (i < 0) return;
    if (i === current) i = 0; // the active tool again: back to all
    current = i;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    const has = (c) => i === 0 || stacks.get(c).includes(tools[i - 1]);
    const n = cards.filter(has).length;
    filterList(section, cards, has);
    countTo(shown, n);
    status.textContent = i ? `${n} of ${cards.length} projects use ${tools[i - 1]}` : `All ${cards.length} projects`;
  });
}
