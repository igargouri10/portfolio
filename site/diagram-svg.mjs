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
