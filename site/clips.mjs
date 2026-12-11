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

// ---------- Cinematic clips ----------
// A clip is a time range of a walkthrough plus a virtual camera. The reel page plays the original video inside a
// 4:5 stage and moves the camera over it: each stop is { t (seconds into the clip), cx, cy (source px), w (visible
// source width, px), tilt: [rx, ry] degrees, focus: [x, y] in 0..1 of the stage (kept sharp, the rest is softly blurred) }.
// Source frames are 1280x720; the visible height is w * 1.25, so keep w <= 576. Captions are the walkthrough's own.
export const STAGE_ASPECT = 0.8;
const stop = (t, cx, cy, w, tilt = [0, 0], focus = [0.5, 0.5]) => ({ t, cx, cy, w, tilt, focus });

const CINEMATIC = {
  kitchen: [
    { title: 'Pick your store', start: 10.5, end: 19.5, caption: 'Enter a ZIP code, pick the store you use. Prices are its own, today.',
      stops: [stop(0, 640, 330, 576, [3, -4]), stop(4.5, 640, 380, 430, [-2, 3], [0.5, 0.45])] },
    { title: 'Plan the week', start: 19.5, end: 30, caption: 'A few quick questions: people, nights, budget, mood, diet. Then your week: dinners that fit the budget.',
      stops: [stop(0, 640, 300, 460, [2, 4]), stop(5, 640, 380, 576, [-3, -3])] },
    { title: 'One shopping list', start: 31, end: 37, caption: 'One shopping list, by aisle, with pack sizes and prices. Tick items off as you shop.',
      stops: [stop(0, 400, 300, 520, [3, -3], [0.4, 0.45]), stop(5, 540, 430, 500, [-2, 3], [0.5, 0.55])] },
    { title: 'Cook mode', start: 37, end: 46, caption: 'Read-aloud steps, a 10:00 timer, and every recipe scales to your servings.',
      stops: [stop(0, 800, 420, 560, [2, -4], [0.6, 0.55]), stop(5.5, 880, 470, 440, [-2, 3], [0.65, 0.6])] },
    { title: 'Compare stores', start: 48, end: 57.5, caption: 'Prices come live from the Kroger Public API: compare what each supermarket nearby charges today.',
      stat: { n: 8, label: 'stores compared' },
      stops: [stop(0, 560, 300, 576, [3, 4]), stop(5, 640, 470, 520, [-3, -3], [0.5, 0.6])] },
  ],
  elt: [
    { title: 'The pipeline', start: 3, end: 11, caption: 'Data moves through Airflow, dbt, DuckDB, Snowflake and S3, and tests check it at each layer.',
      stops: [stop(0, 640, 300, 576, [2, -3]), stop(5, 640, 300, 420, [-2, 3], [0.5, 0.4])] },
    { title: 'Lineage graph', start: 11, end: 21.5, caption: 'dbt docs: every table, and the tests attached to it. The lineage graph shows what depends on what.',
      stops: [stop(0, 640, 380, 576, [3, 3]), stop(6, 640, 360, 440, [-3, -3])] },
    { title: 'Tests on every column', start: 21.5, end: 29.5, caption: 'Each column lists its tests, such as not null and unique. Some were written by an AI model.',
      stops: [stop(0, 760, 470, 576, [2, -4], [0.6, 0.6]), stop(4, 820, 520, 440, [-2, 3], [0.65, 0.65])] },
    { title: 'Six injected errors', start: 29.5, end: 41, caption: 'Manual tests pass and the six errors go unnoticed. With AI-generated tests added, the same data is flagged in red.',
      stops: [stop(0, 330, 300, 500, [3, -4], [0.45, 0.5]), stop(6, 920, 300, 500, [-3, 4], [0.55, 0.5])] },
    { title: '16 of 16 caught', start: 41, end: 53, caption: 'Across all 16 injected errors, manual plus AI-generated tests caught all 16.',
      stat: { n: 16, suffix: '/16', label: 'anomalies caught' },
      stops: [stop(0, 640, 300, 576, [2, 3]), stop(6, 700, 330, 420, [-2, -3], [0.5, 0.45])] },
  ],
  dam3a: [
    { title: 'Twelve competitions', start: 12.5, end: 19, caption: 'Twelve competitions: the top five leagues, the Champions League and more.',
      stat: { n: 12, label: 'competitions' }, stops: [stop(0, 640, 330, 576, [3, -3]), stop(3.5, 640, 300, 450, [-2, 3])] },
    { title: 'Predict every match', start: 38, end: 45.5, caption: 'Every match has eight questions, each worth points. Picks lock automatically at kickoff.',
      stat: { n: 8, label: 'questions per match' }, stops: [stop(0, 640, 420, 576, [2, 4]), stop(4, 800, 470, 420, [-2, -3], [0.65, 0.6])] },
    { title: 'Live and leaderboard', start: 45.5, end: 54, caption: 'Live centre: scores, events and statistics. The leaderboard ranks players by points.',
      stops: [stop(0, 640, 420, 576, [3, -3]), stop(5, 640, 500, 520, [-2, 3], [0.5, 0.6])] },
    { title: 'Fantasy squad', start: 55, end: 72.5, caption: 'Fantasy: pick 16 players within a budget. The formation appears on the pitch and a swap updates it.',
      stat: { n: 16, label: 'player squad' }, stops: [stop(0, 520, 400, 576, [2, -4]), stop(8, 640, 400, 520, [-3, 3], [0.5, 0.5]), stop(14, 640, 400, 420, [2, -2])] },
    { title: 'Analytics explorer', start: 91.5, end: 101, caption: 'Analytics: pick competitions, clubs or players and a time range. Standings, results, top scorers.',
      stops: [stop(0, 640, 420, 576, [3, 3]), stop(5, 900, 460, 460, [-3, -3], [0.7, 0.55])] },
    { title: 'Private by design', start: 103.5, end: 110.5, caption: 'Picks, history and profile are private to each account, protected by row-level security.',
      stops: [stop(0, 640, 380, 520, [2, -3]), stop(4, 640, 380, 400, [-2, 3])] },
  ],
};

// Attach cinematic clips (with the same poster and video as the project).
for (const [id, list] of Object.entries(CINEMATIC)) {
  PROJECTS[id].clips = list.map((c, i) => ({ ...c, n: i, video: PROJECTS[id].video, poster: PROJECTS[id].poster, seconds: Math.round(c.end - c.start), thumb: `walkthroughs/clips/${PROJECTS[id].repo}-${i + 1}.jpg`, cinematic: true }));
}
export const isCinematic = (id) => !!PROJECTS[id].clips;
