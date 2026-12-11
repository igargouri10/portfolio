// Synthesises the voice-over for every cinematic clip with a local VoiceStudio (OmniVoice) voice profile, then
// encodes each take like the recording studio does. Nothing leaves the machine.
// Usage: node scripts/voice-synth.mjs --profile <id> [--seed 7] [--only kitchen-guide-1,dam3a-2] [--force]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PROJECTS } from '../site/data.mjs';
import { clipsFor } from '../site/clips.mjs';
import { RAW, OUT, readReg, writeReg, encode } from './voice-lib.mjs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const profile = arg('profile'), seed = Number(arg('seed', 7)), only = arg('only')?.split(','), force = process.argv.includes('--force');
const base = process.env.VOICESTUDIO || 'http://localhost:3900';
if (!profile) { console.error('need --profile <VoiceStudio profile id>'); process.exit(1); }

// Say what a reader would say: expand a few written forms the voice would otherwise stumble on.
const SPOKEN = [[/\bTND\b/g, 'Tunisian dinars'], [/\bEfficientNet-B0\b/g, 'EfficientNet B zero'], [/\bGrad-CAM\b/g, 'Grad CAM'], [/\bdbt\b/g, 'D B T'],
  [/\bELT\b/g, 'E L T'], [/\bAPI\b/g, 'A P I'], [/\bZIP\b/g, 'zip'], [/\b10:00\b/g, 'ten minute'], [/\bQC\b/g, 'Q C'], [/\bPDF\b/g, 'P D F'], [/\bTypeScript\b/g, 'TypeScript'],
  [/\b(\d+)\.000\b/g, '$1'], [/\bSQL\b/g, 'S Q L'], [/\bUI\b/g, 'U I'], [/\bAI\b/g, 'A I'], [/\bCSV\b/g, 'C S V'], [/\brho\b/g, 'row']];
const speak = (t) => SPOKEN.reduce((s, [r, v]) => s.replace(r, v), t).replace(/-/g, ' ');

mkdirSync(RAW, { recursive: true });
const reg = readReg();
let done = 0;
for (const id of Object.keys(PROJECTS)) {
  for (const c of clipsFor(id).filter((x) => x.cinematic)) {
    if ((only && !only.includes(c.key)) || (!force && !only && reg[c.key] && existsSync(join(OUT, c.key + '.m4a')))) continue;
    const text = speak(c.caption), t0 = Date.now();
    const res = await fetch(`${base}/v1/audio/speech`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'tts-1', voice: profile, input: text, response_format: 'wav', language: 'en', seed }) });
    if (!res.ok) { console.error(c.key, 'failed', res.status, await res.text()); continue; }
    const raw = join(RAW, c.key + '.wav');
    writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    reg[c.key] = encode(raw, join(OUT, c.key + '.m4a'));
    writeReg(reg); done++;
    console.log(`${c.key}  ${reg[c.key]}s (clip ${(c.end - c.start).toFixed(0)}s)  ${((Date.now() - t0) / 1000).toFixed(0)}s to make`);
  }
}
console.log('done,', done, 'takes');
