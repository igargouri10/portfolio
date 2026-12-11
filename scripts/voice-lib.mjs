// Shared by the voice studio and the synthesiser: encode a raw take and keep site/audio.mjs in step.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const RAW = join(ROOT, 'walkthroughs/audio/raw'), OUT = join(ROOT, 'walkthroughs/audio'), REG = join(ROOT, 'site/audio.mjs');
export const readReg = () => { const m = /AUDIO = (\{[\s\S]*?\});/.exec(readFileSync(REG, 'utf8')); return m ? JSON.parse(m[1]) : {}; };
export const writeReg = (o) => writeFileSync(REG, `// Voice-over takes: clip key (<repo>-<n>) to duration in seconds. Written by scripts/voice-studio.mjs and scripts/voice-synth.mjs.\nexport const AUDIO = ${JSON.stringify(o, null, 1)};\n`);
// Trim leading/trailing silence, even out loudness, AAC mono. Returns the duration in seconds.
export function encode(raw, out) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2,areverse,loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', out]);
  return Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' })) * 10) / 10;
}
