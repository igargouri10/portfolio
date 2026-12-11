// Draft architecture diagrams as SVG strings, themed by CSS variables. Shared by the browser and the page build.
function wrapText(t, max) {
  const words = t.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max && line) { lines.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  lines.push(line);
  return lines.slice(0, 3);
}
export function diagramSvg(d) {
  const W = 340, rowH = 76, nodeH = 44, top = 8;
  const rows = d.layers;
  let out = '';
  rows.forEach(([label, nodes], r) => {
    const y = top + r * rowH;
    const w = (W - 16 - (nodes.length - 1) * 10) / nodes.length;
    out += `<text class="d-label" x="8" y="${y + 9}">${label.toUpperCase()}</text>`;
    nodes.forEach((n, i) => {
      const x = 8 + i * (w + 10), cx = x + w / 2;
      const lines = wrapText(n, Math.max(10, Math.floor(w / 6.2)));
      out += `<rect class="d-node" x="${x}" y="${y + 16}" width="${w}" height="${nodeH}" rx="10"/>`;
      lines.forEach((l, k) => { out += `<text class="d-text" x="${cx}" y="${y + 16 + nodeH / 2 + (k - (lines.length - 1) / 2) * 12 + 4}" text-anchor="middle">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`; });
      if (r < rows.length - 1) out += `<path class="d-arrow" d="M${cx} ${y + 16 + nodeH} V${y + rowH + 12}" marker-end="url(#ah)"/>`;
    });
  });
  const H = top + rows.length * rowH;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${d.kind} diagram"><defs><marker id="ah" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="d-head"/></marker></defs>${out}</svg>`;
}

// ---------- Verified diagrams: sequence, entity-relationship, class ----------
const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DEFS = (id) => `<defs><marker id="${id}" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="d-head"/></marker></defs>`;
let uid = 0;

export function sequenceSvg(d) {
  const id = 'sq' + uid++, W = 400, n = d.actors.length, colW = (W - 16) / n, cx = (i) => 8 + colW * (i + 0.5);
  const idx = Object.fromEntries(d.actors.map((a, i) => [a, i]));
  let y = 46, body = '';
  const rows = d.steps.map((s) => {
    const a = cx(idx[s.from]), b = cx(idx[s.to]), span = Math.max(Math.abs(b - a), colW);
    const lines = wrapText(s.label, Math.max(14, Math.floor(span / 5.4)));
    const row = { s, a, b, lines, y };
    y += 18 + lines.length * 11;
    return row;
  });
  const H = y + 6;
  d.actors.forEach((name, i) => {
    const w = colW - 6, lines = wrapText(name, Math.floor(w / 5.6));
    body += `<line class="d-life" x1="${cx(i)}" y1="34" x2="${cx(i)}" y2="${H}"/><rect class="d-node" x="${cx(i) - w / 2}" y="6" width="${w}" height="28" rx="8"/>`;
    lines.slice(0, 2).forEach((l, k) => { body += `<text class="d-text" x="${cx(i)}" y="${20 + (k - (Math.min(lines.length, 2) - 1) / 2) * 10}" text-anchor="middle">${X(l)}</text>`; });
  });
  rows.forEach(({ s, a, b, lines, y: ry }, k) => {
    const ay = ry + lines.length * 11 + 4, self = a === b, mid = (a + b) / 2;
    lines.forEach((l, j) => { body += `<text class="d-msg" x="${self ? a + 8 : mid}" y="${ry + 8 + j * 11}" text-anchor="${self ? 'start' : 'middle'}">${j ? '' : `${k + 1}. `}${X(l)}</text>`; });
    body += self
      ? `<path class="d-arrow" d="M${a} ${ay - 6} h22 v12 h-20" marker-end="url(#${id})"/>`
      : `<path class="d-arrow${s.reply ? ' d-dash' : ''}" d="M${a} ${ay} H${b + (b > a ? -3 : 3)}" marker-end="url(#${id})"/>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${X(d.title)}">${DEFS(id)}${body}</svg>`;
}

// Boxes laid out in two columns, joined by straight lines clipped to the box edges. Used for ER and class diagrams.
function boxesSvg(title, boxes, rels) {
  const id = 'bx' + uid++, W = 400, cols = boxes.length <= 2 ? 1 : 2, gap = 44, bw = (W - 16 - (cols - 1) * gap) / cols;
  const sized = boxes.map((b) => ({ ...b, h: 26 + Math.max(1, b.rows.length) * 13 + 6 }));
  const pos = {}, colY = Array(cols).fill(8);
  sized.forEach((b, i) => {
    const c = i % cols; // fill row by row so related boxes sit near each other in the listed order
    b.x = 8 + c * (bw + gap); b.y = colY[c]; colY[c] += b.h + 30; pos[b.key || b.name] = b;
  });
  const H = Math.max(...colY) - 22;
  const edge = (p, q) => { // point on p's border toward q's centre
    const pc = [p.x + bw / 2, p.y + p.h / 2], qc = [q.x + bw / 2, q.y + q.h / 2], dx = qc[0] - pc[0], dy = qc[1] - pc[1];
    const t = Math.min(dx ? (bw / 2) / Math.abs(dx) : Infinity, dy ? (p.h / 2) / Math.abs(dy) : Infinity);
    return [pc[0] + dx * t, pc[1] + dy * t];
  };
  let out = '';
  for (const r of rels) {
    const p = pos[r.from], q = pos[r.to];
    if (!p || !q) continue;
    const [x1, y1] = edge(p, q), [x2, y2] = edge(q, p), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, lab = [r.card, r.label].filter(Boolean).join(' ');
    out += `<path class="d-arrow" d="M${x1} ${y1} L${x2} ${y2}" marker-end="url(#${id})"/><text class="d-rel" x="${mx}" y="${my - 3}" text-anchor="middle">${X(lab)}</text>`;
  }
  for (const b of sized) {
    out += `<rect class="d-node" x="${b.x}" y="${b.y}" width="${bw}" height="${b.h}" rx="8"/><text class="d-title" x="${b.x + 8}" y="${b.y + 16}">${X(b.name)}</text><line class="d-life" x1="${b.x}" y1="${b.y + 22}" x2="${b.x + bw}" y2="${b.y + 22}"/>`;
    b.rows.forEach((r, k) => { out += `<text class="d-field" x="${b.x + 8}" y="${b.y + 36 + k * 13}">${X(r.length > 34 ? r.slice(0, 33) + '…' : r)}</text>`; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${X(title)}">${DEFS(id)}${out}</svg>`;
}
export const erSvg = (d) => boxesSvg(d.title, d.entities.map((e) => ({ name: e.name, rows: e.fields })), d.relations);
export const classSvg = (d) => boxesSvg(d.title, d.classes.map((c) => ({ key: c.name, name: c.kind && c.kind !== 'class' ? `«${c.kind}» ${c.name}` : c.name, rows: c.members })), d.relations);
