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

// Boxes in one or two columns. Lines are routed through the gutter between columns (or the outer margin for boxes in the
// same column) so they never cross a box, and each line carries a numbered badge; the text of every relation is listed
// below the diagram so no label is ever drawn over a box. Used for ER and class diagrams.
function boxesSvg(title, boxes, rels) {
  const id = 'bx' + uid++, W = 400, cols = boxes.length <= 2 ? 1 : 2, M = cols === 1 ? 30 : 26, gap = 60, bw = (W - 2 * M - (cols - 1) * gap) / cols;
  const sized = boxes.map((b) => ({ ...b, h: 26 + Math.max(1, b.rows.length) * 13 + 6, ports: { L: 0, R: 0 } }));
  const pos = {}, colY = Array(cols).fill(10);
  sized.forEach((b, i) => {
    const c = i % cols; // fill row by row so related boxes sit near each other in the listed order
    b.c = c; b.x = M + c * (bw + gap); b.y = colY[c]; colY[c] += b.h + 26; pos[b.key || b.name] = b;
  });
  const boxH = Math.max(...colY) - 16;
  const portY = (b, side) => b.y + Math.min(b.h - 8, 30 + b.ports[side]++ * 10); // spread attach points down a side
  let lines = '', badges = '', legend = [], n = 0;
  const laneL = [], laneR = [];
  for (const r of rels) {
    const p = pos[r.from], q = pos[r.to];
    if (!p || !q || p === q) continue;
    n++;
    let d, bx, by;
    if (p.c !== q.c) { // between columns: leave the facing side, run down a lane in the gutter, enter the facing side
      const right = p.c < q.c, x1 = right ? p.x + bw : p.x, x2 = right ? q.x : q.x + bw, y1 = portY(p, right ? 'R' : 'L'), y2 = portY(q, right ? 'L' : 'R');
      const gx = M + bw + gap / 2 + ((n % 5) - 2) * 8;
      d = `M${x1} ${y1} L${gx} ${y1} L${gx} ${y2} L${x2} ${y2}`; bx = gx; by = (y1 + y2) / 2;
    } else { // same column: loop out through the outer margin
      const left = p.c === 0, x1 = left ? p.x : p.x + bw, y1 = portY(p, left ? 'L' : 'R'), y2 = portY(q, left ? 'L' : 'R');
      const lane = (left ? laneL : laneR); lane.push(1);
      const off = 6 + (lane.length % 3) * 6, lx = left ? x1 - off : x1 + off;
      d = `M${x1} ${y1} L${lx} ${y1} L${lx} ${y2} L${x1} ${y2}`; bx = lx; by = (y1 + y2) / 2;
    }
    lines += `<path class="d-arrow" d="${d}" marker-end="url(#${id})"/>`;
    badges += `<circle class="d-badge" cx="${bx}" cy="${by}" r="6.5"/><text class="d-badge-t" x="${bx}" y="${by + 3}" text-anchor="middle">${n}</text>`;
    const txt = [r.card, r.label].filter(Boolean).join(' ');
    legend.push([n, `${p.key || p.name} → ${q.key || q.name}${txt ? ': ' + txt : ''}`]);
  }
  let out = lines;
  for (const b of sized) {
    out += `<rect class="d-node" x="${b.x}" y="${b.y}" width="${bw}" height="${b.h}" rx="8"/><text class="d-title" x="${b.x + 8}" y="${b.y + 16}">${X(b.name.length > 30 ? b.name.slice(0, 29) + '…' : b.name)}</text><line class="d-life" x1="${b.x}" y1="${b.y + 22}" x2="${b.x + bw}" y2="${b.y + 22}"/>`;
    b.rows.forEach((r, k) => { out += `<text class="d-field" x="${b.x + 8}" y="${b.y + 36 + k * 13}">${X(r.length > 30 ? r.slice(0, 29) + '…' : r)}</text>`; });
  }
  out += badges;
  let y = boxH + 14;
  for (const [i, t] of legend) {
    const ls = wrapText(t, 66);
    out += `<circle class="d-badge" cx="14" cy="${y - 3}" r="6.5"/><text class="d-badge-t" x="14" y="${y}" text-anchor="middle">${i}</text>`;
    ls.forEach((l, k) => { out += `<text class="d-rel" x="26" y="${y + k * 11}">${X(l)}</text>`; });
    y += ls.length * 11 + 5;
  }
  const H = legend.length ? y + 2 : boxH;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${X(title)}">${DEFS(id)}${out}</svg>`;
}
export const erSvg = (d) => boxesSvg(d.title, d.entities.map((e) => ({ name: e.name, rows: e.fields })), d.relations);
export const classSvg = (d) => boxesSvg(d.title, d.classes.map((c) => ({ key: c.name, name: c.kind && c.kind !== 'class' ? `«${c.kind}» ${c.name}` : c.name, rows: c.members })), d.relations);
