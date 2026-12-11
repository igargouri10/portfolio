// Local voice-over studio. Records your voice per clip in the browser, converts each take to AAC with ffmpeg and
// registers it in site/audio.mjs. Nothing leaves your machine until you commit the files.
// Usage: node scripts/voice-studio.mjs   then open http://127.0.0.1:4180/studio  (needs ffmpeg/ffprobe)
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.mjs';
import { ROOT, RAW, OUT, readReg, writeReg, encode } from './voice-lib.mjs';

mkdirSync(RAW, { recursive: true });

async function extra(req, res, u) {
  if (u.pathname === '/studio') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(join(ROOT, 'scripts/studio.html'), 'utf8')); return true;
  }
  if (u.pathname === '/api/audio' && req.method === 'POST') {
    const key = u.searchParams.get('key') || '';
    if (!/^[a-z0-9-]+-\d+$/.test(key)) { res.writeHead(400); res.end('bad key'); return true; }
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = join(RAW, key + '.webm'), out = join(OUT, key + '.m4a');
    writeFileSync(raw, Buffer.concat(chunks));
    const sec = encode(raw, out);
    const reg = readReg(); reg[key] = sec; writeReg(reg);
    res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ key, seconds: sec })); return true;
  }
  if (u.pathname === '/api/audio' && req.method === 'DELETE') {
    const key = u.searchParams.get('key') || '';
    if (!/^[a-z0-9-]+-\d+$/.test(key)) { res.writeHead(400); res.end('bad key'); return true; }
    const reg = readReg(); delete reg[key]; writeReg(reg);
    rmSync(join(OUT, key + '.m4a'), { force: true });
    res.writeHead(200); res.end('ok'); return true;
  }
  if (u.pathname === '/api/registry') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(readReg())); return true; }
  return false;
}

const s = await startServer({ port: Number(process.env.PORT) || 4180, extra });
console.log(`Voice studio: ${s.url}/studio`);
