// Finds the caption changes in each walkthrough (the burned-in pill) with ffmpeg + tesseract and writes
// a scratch chapters.json (not committed): per video, a list of { start, end, caption } in seconds. Local tools only, $0.
// Usage: node scripts/chapters.mjs [id ...]   (needs ffmpeg and tesseract on PATH)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../site/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = process.env.CHAPTER_TMP || join(ROOT, 'node_modules/.cache/chapters');
const OUT = join(TMP, 'chapters.json'); // scratch candidates for authoring clips; OCR text is noisy, so site/clips.mjs is hand-curated
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PROJECTS);
mkdirSync(TMP, { recursive: true });
const result = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const norm = (s) => s.replace(/\s+/g, ' ').replace(/[|_]/g, '').trim();
const sim = (a, b) => {
  const A = new Set(a.toLowerCase().split(' ')), B = new Set(b.toLowerCase().split(' '));
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.max(A.size, B.size, 1);
};

for (const id of ids) {
  const dir = join(TMP, id);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  // The caption pill sits near the bottom of the frame; crop it, upscale, invert for tesseract.
  execFileSync('ffmpeg', ['-v', 'error', '-i', join(ROOT, PROJECTS[id].video), '-vf', 'fps=2,crop=1280:170:0:550,scale=2560:-1,format=gray,negate', join(dir, 'f%04d.png')]);
  const frames = readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  const reads = frames.map((f, i) => {
    let t = '';
    try { t = norm(execFileSync('tesseract', [join(dir, f), '-', '--psm', '6', '-l', 'eng'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch {}
    return { t: i / 2, text: t.length >= 12 ? t : '' };
  });
  // group consecutive frames whose text is alike
  const chapters = [];
  for (const r of reads) {
    const last = chapters[chapters.length - 1];
    if (!r.text) continue;
    if (last && sim(last.caption, r.text) >= 0.6 && r.t - last.end <= 1.5) { last.end = r.t + 0.5; if (r.text.length > last.caption.length) last.caption = r.text; }
    else chapters.push({ start: r.t, end: r.t + 0.5, caption: r.text });
  }
  result[id] = chapters.filter((c) => c.end - c.start >= 1.5);
  console.log(id, result[id].length, 'chapters');
}
writeFileSync(OUT, JSON.stringify(result, null, 1) + '\n');
