// Merges per-repo diagram files (written by reading each repo's code) into site/verified-diagrams.json.
// Usage: node scripts/merge-diagrams.mjs <dir with <repo>.json files>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = process.argv[2];
const out = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && readFileSync(join(dir, x), 'utf8').trim())) out[f.replace(/\.json$/, '')] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '../site/verified-diagrams.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).join(', '));
