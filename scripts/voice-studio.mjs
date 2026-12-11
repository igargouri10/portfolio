// Local voice-over studio. Records your voice per clip in the browser, converts each take to AAC with ffmpeg and
// registers it in site/audio.mjs. Nothing leaves your machine until you commit the files.
// Usage: node scripts/voice-studio.mjs   then open http://127.0.0.1:4180/studio  (needs ffmpeg/ffprobe)
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'walkthroughs/audio/raw'), OUT = join(ROOT, 'walkthroughs/audio'), REG = join(ROOT, 'site/audio.mjs');
mkdirSync(RAW, { recursive: true });

const readReg = () => { const m = /AUDIO = (\{[\s\S]*?\});/.exec(readFileSync(REG, 'utf8')); return m ? JSON.parse(m[1]) : {}; };
const writeReg = (o) => writeFileSync(REG, `// Voice-over takes: clip key (<repo>-<n>) to duration in seconds. Written by scripts/voice-studio.mjs; empty until recorded.\nexport const AUDIO = ${JSON.stringify(o, null, 1)};\n`);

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
    // trim leading/trailing silence, even out loudness, AAC mono
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2,areverse,loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', out]);
    const sec = Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' })) * 10) / 10;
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
