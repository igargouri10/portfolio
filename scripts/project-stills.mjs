// One still per story part for the profile "Photos" tab: a frame 60% into the part, 540 px wide, from the real recording.
// Output: walkthroughs/stills/<repo>-<n>.jpg (committed). Needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../site/data.mjs';
import '../site/clips.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(ROOT, 'walkthroughs/stills'), { recursive: true });
let n = 0;
for (const p of Object.values(PROJECTS)) {
  for (const c of p.clips || []) {
    if (!c.phone) continue;
    const at = c.start + (c.end - c.start) * 0.6;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', at.toFixed(2), '-i', join(ROOT, c.video), '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '5', join(ROOT, `walkthroughs/stills/${p.repo}-${c.part}.jpg`)]);
    n++;
  }
}
console.log(n, 'stills');
