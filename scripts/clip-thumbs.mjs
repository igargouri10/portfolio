// Makes one 9:16 thumbnail per cinematic clip: the first camera stop cropped from the source frame, on graphite.
// Output: walkthroughs/clips/<repo>-<n>.jpg (committed). Needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../site/data.mjs';
import { STAGE_ASPECT } from '../site/clips.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(ROOT, 'walkthroughs/clips'), { recursive: true });
for (const [id, p] of Object.entries(PROJECTS)) {
  for (const c of p.clips || []) {
    if (c.phone) { // phone-format story part: a frame two seconds in, scaled to 360 px wide
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(c.start + Math.min(2, (c.end - c.start) / 2)), '-i', join(ROOT, c.video), '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', join(ROOT, c.thumb)]);
      continue;
    }
    const s = c.stops[0], w = Math.round(s.w), h = Math.min(720, Math.round(s.w / STAGE_ASPECT));
    const x = Math.max(0, Math.min(1280 - w, Math.round(s.cx - w / 2))), y = Math.max(0, Math.min(720 - h, Math.round(s.cy - h / 2)));
    const at = c.start + Math.min(2.5, (c.end - c.start) / 2);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(at), '-i', join(ROOT, p.video), '-frames:v', '1',
      '-vf', `crop=${w}:${h}:${x}:${y},scale=360:-2,pad=360:640:0:(640-ih)/2:color=0x0C0D11`, '-q:v', '4', join(ROOT, c.thumb)]);
  }
  if (p.clips) console.log(id, p.clips.length, 'thumbs');
}
