// Reel clips per project. Until feature clips are cut, each project has its full walkthrough as one clip.
import { PROJECTS } from './data.mjs';

const SECONDS = { kitchen: 58, elt: 57, lifestyle: 64, wardrobe: 70, dam3a: 117, skinshop: 50, potato: 51, curriculum: 45, youtube: 43, gradcam: 46, elmakina: 52 };

export const slug = (id) => PROJECTS[id].repo;
export const idBySlug = (s) => Object.keys(PROJECTS).find((id) => PROJECTS[id].repo === s);
export const initials = (id) => (PROJECTS[id].short || PROJECTS[id].title).split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export function clipsFor(id) {
  const p = PROJECTS[id];
  return p.clips || [{ title: 'Full walkthrough', video: p.video, poster: p.poster, seconds: SECONDS[id] }];
}
export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
