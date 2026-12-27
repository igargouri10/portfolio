// Reel clips per project. Until feature clips are cut, each project has its full walkthrough as one clip.
import { AUDIO } from './audio.mjs';
import { STORIES } from './stories.mjs';
import { PROJECTS } from './data.mjs';

const SECONDS = { kitchen: 58, elt: 57, lifestyle: 64, wardrobe: 70, dam3a: 117, skinshop: 50, potato: 51, curriculum: 45, youtube: 43, gradcam: 46, elmakina: 52, lakehouse: 21 };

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
    { title: '16 of 16 caught', start: 41, end: 53, caption: 'Across all 16 injected errors, manual plus AI-generated tests caught all 16. So did an expanded set of manual tests.',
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


// A two-stop move: drift from (x1,y1) at width w1 to (x2,y2) at width w2 over the clip, with opposite small tilts.
const move = (x1, y1, w1, x2, y2, w2, d = 6) => [stop(0, x1, y1, w1, [2, -3], [x1 / 1280, y1 / 720]), stop(d, x2, y2, w2, [-2, 3], [x2 / 1280, y2 / 720])];
const clip = (title, start, end, caption, stops, stat) => ({ title, start, end, caption, stops, ...(stat ? { stat } : {}) });
Object.assign(CINEMATIC, {
  lifestyle: [
    clip('Describe a person', 6.5, 16, 'Three steps: describe a person, press Run, watch the two policies side by side.', move(400, 330, 576, 640, 400, 440)),
    clip('A 60-day replay', 21, 36, "The replay steps through every day: the agent's choice, today's state, and any safety-layer clip.", move(640, 330, 576, 500, 300, 440, 8)),
    clip('Against a baseline', 36, 43, 'Switch to the rule-based baseline: same person, same seed.', move(640, 330, 520, 760, 330, 440, 4)),
    clip('Side by side', 43.5, 52, 'Reward, safety interventions, weight change and adherence, side by side for both policies.', move(500, 300, 576, 900, 330, 460), { n: 20, label: 'evaluation episodes' }),
  ],
  wardrobe: [
    clip('Outfit for today', 10, 20.5, "Today: an outfit from what's clean. Pick an occasion, for menswear or womenswear.", move(640, 360, 576, 640, 400, 440)),
    clip('Why this works', 20.5, 27.5, "Formal needs pieces the example doesn't have, so it says what's missing and why.", move(560, 360, 520, 760, 400, 440, 5)),
    clip('3D try-on', 35, 50.5, 'Try on: the outfit on a plain 3D mannequin shaped from your measurements. Drag to turn it.', move(560, 340, 576, 900, 360, 480, 10)),
    clip('Add from photos', 51, 62, 'Add clothes from photos. The cut-out runs on your device, so photos stay on it.', move(640, 380, 576, 640, 400, 440)),
  ],
  skinshop: [
    clip('Right-to-left', 8, 13, 'Switch to Arabic and the whole page flips to right-to-left.', move(900, 360, 576, 500, 360, 440, 4)),
    clip('Bag and delivery', 15, 25.5, 'The bag keeps each line\'s quantity. Delivery is a flat 8.000 TND, free from 100.000 TND of products.', move(940, 360, 440, 940, 420, 520, 7), { n: 8, suffix: '.000 TND', label: 'flat delivery' }),
    clip('Checkout', 27, 32, 'Payment is cash on delivery only.', move(640, 360, 576, 640, 400, 440, 4)),
    clip('Admin area', 35.5, 47, 'Staff sign in to a separate admin area to see the orders list: customer, total, status.', move(640, 360, 576, 780, 400, 440, 7)),
  ],
  potato: [
    clip('Link PDF to batch', 1, 7, 'Potato quality inspection: links a defect-report PDF to its batch record and rates the batch.', move(420, 380, 576, 520, 420, 460, 5)),
    clip('Pick a batch', 7, 16, 'Pick batch 1042. The app reads its PDF, finds the matching QC row and applies its rules.', move(420, 360, 576, 520, 400, 440)),
    clip('A good batch', 16, 24.5, 'Result: Good, with the reason shown so a person can check it.', move(520, 360, 576, 520, 400, 440)),
    clip('A poor batch', 35, 43, 'Batch 1044: the most defects and the lowest score. Result: Poor, with the reasons listed.', move(520, 360, 576, 520, 420, 440, 5)),
  ],
  curriculum: [
    clip('Pick a program', 0, 7, 'Choose a college, department, degree level, and degree/program from the dropdowns.', move(400, 360, 576, 400, 400, 440, 5)),
    clip('The course map', 7, 23.5, 'Each column is a semester. Each circle is a course; lines are prerequisites.', move(420, 380, 576, 880, 380, 460, 12)),
    clip('Longest path', 31, 44.5, 'The side panel lists the longest chain, course by course.', move(640, 360, 576, 1000, 360, 440, 9)),
  ],
  youtube: [
    clip('Offline demo', 3.5, 14, "Offline demo mode: synthetic records and no API key. This is the project's real output.", move(420, 360, 576, 520, 380, 440)),
    clip('Transform step', 14, 22, 'Each video gets its publish day worked out during the Transform step.', move(420, 360, 576, 560, 340, 440, 5)),
    clip('The dashboard', 23, 37.5, 'A Streamlit dashboard reads the database. A chart counts videos by publishing day.', move(640, 360, 576, 640, 440, 440, 9)),
  ],
  gradcam: [
    clip('Worse than chance', 6.5, 14.5, 'EfficientNet-B0 drops from 0.799 to 0.394, worse than chance, on the new images.', move(520, 360, 576, 520, 380, 440, 5)),
    clip('Heatmaps shift', 14.5, 21, 'Average Grad-CAM heatmaps (darker = more influence on the decision). They shift on the new data.', move(640, 360, 576, 800, 400, 440, 5)),
    clip('Errors and drift', 21, 28.5, 'How far a heatmap moves relates to errors in opposite directions.', move(500, 360, 576, 900, 360, 440, 5)),
    clip('Retraining varies', 35.5, 41.5, 'Retrained CustomCNN runs range from 0.37 to 0.80 on the same new data.', move(640, 360, 576, 640, 380, 440, 4)),
  ],
  elmakina: [
    clip('Rooms and invites', 7.5, 21, 'The room gets a short code and an invite link. A second player joins from a different browser.', move(500, 400, 576, 900, 400, 460, 9)),
    clip('Hidden hands', 28.5, 33.5, 'Each player sees only their own cards. The server keeps the deck and everyone else\'s hands hidden.', move(500, 500, 576, 500, 520, 440, 4)),
    clip('Server-checked turns', 33.5, 41.5, 'Turns are server-checked: claiming Thief to steal 2 coins could be a bluff.', move(640, 420, 576, 640, 460, 440, 6)),
    clip('One shared log', 42, 51.5, 'Every move is written to a shared game log.', move(640, 420, 576, 1000, 440, 440, 7)),
  ],
});

// Attach cinematic clips (with the same poster and video as the project).
for (const [id, list] of Object.entries(CINEMATIC)) {
  PROJECTS[id].clips = list.map((c, i) => ({ ...c, n: i, video: PROJECTS[id].video, poster: PROJECTS[id].poster, seconds: Math.round(c.end - c.start), thumb: `walkthroughs/clips/${PROJECTS[id].repo}-${i + 1}.jpg`, cinematic: true, mark: initials(id), key: `${PROJECTS[id].repo}-${i + 1}`, ...(AUDIO[`${PROJECTS[id].repo}-${i + 1}`] ? { audio: `walkthroughs/audio/${PROJECTS[id].repo}-${i + 1}.m4a`, audioSeconds: AUDIO[`${PROJECTS[id].repo}-${i + 1}`] } : {}) }));
}
// Projects with a phone-format story (walkthroughs/story/<repo>.mp4 + site/stories/<repo>.json): every part is one reel and
// the parts play in order as one connected story. These replace the cropped desktop clips above.
for (const [id, p] of Object.entries(PROJECTS)) {
  const st = STORIES[p.repo];
  if (!st) continue;
  const video = `walkthroughs/story/${p.repo}.mp4`;
  p.premise = st.premise;
  p.clips = st.parts.map((c, i) => {
    const key = `${p.repo}-s${i + 1}`;
    return { ...c, n: i, video, poster: `walkthroughs/clips/${p.repo}-s${i + 1}.jpg`, thumb: `walkthroughs/clips/${p.repo}-s${i + 1}.jpg`, seconds: Math.round(c.end - c.start),
      cinematic: true, phone: true, part: i + 1, parts: st.parts.length, next: st.parts[i + 1]?.title || null, mark: initials(id), key,
      ...(AUDIO[key] ? { audio: `walkthroughs/audio/${key}.m4a`, audioSeconds: AUDIO[key] } : {}) };
  });
}
export const isCinematic = (id) => !!PROJECTS[id].clips;
