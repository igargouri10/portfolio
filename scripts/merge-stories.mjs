// Merges site/stories/<repo>.json (written by the story recorders' authors) into site/stories.mjs, which the reels import.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), dir = join(ROOT, 'site/stories');
const out = {};
if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const s = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const repo = f.replace(/\.json$/, '');
  if (!s.parts?.length) throw new Error(`${f}: no parts`);
  s.parts.forEach((p, i) => { if (!(p.end > p.start) || !p.caption || !p.title) throw new Error(`${f}: part ${i + 1} incomplete`); });
  out[repo] = { premise: s.premise, parts: s.parts.map((p) => ({ title: p.title, start: p.start, end: p.end, caption: p.caption })) };
}
writeFileSync(join(ROOT, 'site/stories.mjs'), `// Story parts per project (phone-format recordings), merged from site/stories/*.json by scripts/merge-stories.mjs.\nexport const STORIES = ${JSON.stringify(out, null, 1)};\n`);
console.log('stories:', Object.keys(out).join(', ') || 'none');
