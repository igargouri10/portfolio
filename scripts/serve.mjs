// Tiny static server for tests only. Honours vercel.json cleanUrls and query redirects.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4',
};

async function isFile(p) { try { return (await stat(p)).isFile(); } catch { return false; } }

export async function startServer({ port = 0, extra } = {}) {
  const cfg = JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf8'));
  const server = createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://localhost');
      if (extra && (await extra(req, res, u)) === true) return;
      for (const r of cfg.redirects || []) {
        if (r.source !== u.pathname) continue;
        const ok = (r.has || []).every((h) => h.type !== 'query' || u.searchParams.get(h.key) === h.value);
        if (ok) { res.writeHead(r.permanent ? 308 : 307, { location: r.destination }); return res.end(); }
      }
      if (cfg.trailingSlash === false && u.pathname.length > 1 && u.pathname.endsWith('/')) {
        res.writeHead(308, { location: u.pathname.replace(/\/+$/, '') + u.search }); return res.end();
      }
      let path = decodeURIComponent(u.pathname);
      let file = normalize(join(ROOT, path));
      if (file !== ROOT && !file.startsWith(ROOT + sep)) { res.writeHead(403); return res.end(); }
      if (path.endsWith('/')) file = join(file, 'index.html');
      else if (cfg.cleanUrls && !extname(file)) file = (await isFile(file + '.html')) ? file + '.html' : join(file, 'index.html');
      if (!(await isFile(file))) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
      const type = TYPES[extname(file)] || 'application/octet-stream';
      const body = await readFile(file);
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (range) { // Vercel serves byte ranges; video seeking needs them
        const start = range[1] === '' ? body.length - Number(range[2]) : Number(range[1]);
        const end = range[1] === '' || range[2] === '' ? body.length - 1 : Math.min(Number(range[2]), body.length - 1);
        res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${body.length}`, 'content-length': end - start + 1 });
        return res.end(body.subarray(start, end + 1));
      }
      res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes' });
      res.end(body);
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  const { port: p } = server.address();
  return { url: `http://127.0.0.1:${p}`, close: () => new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); }) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await startServer({ port: Number(process.env.PORT) || 0 });
  console.log(s.url);
}
