// Records a ~45 s captioned slideshow for grad-cam-cross-generator-detection. The repo is research code with no UI, so this builds a
// local slide page from the repo's own figures and result files. Every number is read from the committed JSON at record time.
// Usage: node scripts/record-gradcam.mjs [outDir] [repoDir]
import { startRecording } from "./record-lib.mjs";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const OUT = resolve(process.argv[2] ?? "walkthrough-out");
const REPO = resolve(process.argv[3] ?? "grad-cam-cross-generator-detection");
const J = (f) => JSON.parse(readFileSync(join(REPO, f), "utf8"));
const stats = J("revision/runs/verified_statistics.json");
const extra = J("analysis/results/extra_analyses.json");
const seedsC = J("analysis/results/images/exp_f_seeds_CustomCNN.json");
const seedsE = J("analysis/results/images/exp_f_seeds_EfficientNetB0.json");
const f3 = (x) => x.toFixed(3);
const sg = (x) => (x > 0 ? "+" : "") + x.toFixed(3);
const C = stats.CustomCNN, E = stats.EfficientNetB0;
const seedRange = (s) => { const v = Object.values(s).map((r) => r.ood_auc); return [Math.min(...v), Math.max(...v)]; };
const [cLo, cHi] = seedRange(seedsC);
const eSeeds = Object.keys(seedsE).sort().map((k) => seedsE[k].ood_auc);
const cal = (m) => ({ t: extra[m].calibration.test.ece15, o: extra[m].calibration.ood.ece15 });

const img = (f) => `file://${REPO}/figures/${f}`;
const slides = [
  { // 0 title
    html: `<div class=c><div class=k>Research paper · code and results</div><h1>Grad-CAM Spatial Consistency and Error Association Under Face Dataset Shift</h1>
    <p class=s>Do saliency maps tell you whether an image classifier is reliable? Two fixed face classifiers are trained on real photos and expert Photoshop edits, then tested on a new set of Stable Diffusion and FFHQ faces.</p></div>`,
    cap: ["Research paper: when a face classifier meets new data, can its heatmaps show whether to trust it?"],
  },
  { // 1 AUC table
    html: `<div class=c><h2>Accuracy under dataset shift (ROC-AUC)</h2>
    <table><tr><th></th><th>Original test set (n=${C.test.n})</th><th>New data (n=${C.ood.n.toLocaleString("en-US")})</th></tr>
    <tr><td>EfficientNet-B0</td><td>${f3(E.test.auc)}</td><td class=bad>${f3(E.ood.auc)}</td></tr>
    <tr><td>CustomCNN</td><td>${f3(C.test.auc)}</td><td>${f3(C.ood.auc)}</td></tr></table>
    <p class=s>Below 0.5 is worse than guessing. CustomCNN's balanced accuracy is ${C.ood.balanced_accuracy.toFixed(3)}: at the 0.5 threshold it labels every image real.</p></div>`,
    cap: [`EfficientNet-B0 drops from ${f3(E.test.auc)} to ${f3(E.ood.auc)}, worse than chance, on the new images.`, `CustomCNN's ${f3(C.ood.auc)} looks better, but it calls every image real.`],
  },
  { // 2 fig1
    html: `<img class=fig src="${img("fig1_mean_gradcam.png")}">`,
    cap: ["Average Grad-CAM heatmaps (darker = more influence on the decision). They shift on the new data."],
  },
  { // 3 fig3
    html: `<img class=fig src="${img("fig3_drift_by_class.png")}">`,
    cap: [`How far a heatmap moves relates to errors in opposite directions: rho ${sg(E.drift_error["0"].rho)} for real-labeled, ${sg(E.drift_error["1"].rho)} for synthetic-labeled images.`],
  },
  { // 4 fig6
    html: `<img class=fig src="${img("fig6_reliability.png")}">`,
    cap: [`EfficientNet-B0's confidence also stops matching reality: calibration error goes from ${f3(cal("EfficientNetB0").t)} to ${f3(cal("EfficientNetB0").o)}.`],
  },
  { // 5 seeds
    html: `<div class=c><h2>Retraining: results depend on the run</h2>
    <table><tr><th>Model</th><th>Runs</th><th>ROC-AUC on new data</th></tr>
    <tr><td>CustomCNN</td><td>5 seeds</td><td>${cLo.toFixed(2)} to ${cHi.toFixed(2)}</td></tr>
    <tr><td>EfficientNet-B0</td><td>2 seeds</td><td>${eSeeds.map((v) => v.toFixed(2)).join(" and ")}</td></tr></table>
    <p class=s>A single heatmap or a single trained model is not enough evidence of reliability.</p></div>`,
    cap: [`Retrained CustomCNN runs range from ${cLo.toFixed(2)} to ${cHi.toFixed(2)} on the same new data.`],
  },
  { // 6 end
    html: `<div class=c style="text-align:center"><h1 style="font-size:40px">Saliency agreement is not a reliability guarantee</h1>
    <p class=s style="font-size:24px">Check several agreement measures, methods, layers, training runs and a confidence baseline.</p>
    <p class=r>github.com/igargouri10/grad-cam-cross-generator-detection</p>
    <p class=s>Python, TensorFlow, Grad-CAM · no face images are included in the repository · Zenodo DOI 10.5281/zenodo.24957759</p></div>`,
    cap: [],
  },
];

const page_html = `<!doctype html><meta charset=utf-8><style>
body{margin:0;height:100vh;background:#fff;color:#111;font-family:system-ui,sans-serif;overflow:hidden}
.sl{position:absolute;inset:0;opacity:0;transition:opacity .5s;display:flex;align-items:center;justify-content:center;padding-bottom:110px;box-sizing:border-box}
.sl.on{opacity:1}
.c{width:1040px}
.k{font:600 18px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#2563eb;margin-bottom:16px}
h1{font:700 44px/1.2 system-ui;margin:0 0 22px} h2{font:700 36px system-ui;margin:0 0 28px}
.s{font:22px/1.5 system-ui;color:#444;margin:22px 0 0}.r{font:600 26px system-ui;color:#2563eb;margin:30px 0 8px}
table{border-collapse:collapse;font:600 28px system-ui;width:100%} th{font:600 20px system-ui;color:#666;text-align:left;padding:10px 16px;border-bottom:2px solid #ddd}
td{padding:16px;border-bottom:1px solid #e5e5e5}.bad{color:#c0392b}
.fig{max-width:1160px;max-height:540px;object-fit:contain}
</style>${slides.map((s, i) => `<div class=sl id=s${i}>${s.html}</div>`).join("")}`;
const file = join(mkdtempSync(join(tmpdir(), "gradcam-")), "slides.html");
writeFileSync(file, page_html);

const { page, wait, cap, finish } = await startRecording(OUT);
await page.goto("file://" + file, { waitUntil: "load" });
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
const show = (i) => page.evaluate((n) => document.querySelectorAll(".sl").forEach((e, j) => e.classList.toggle("on", j === n)), i);
const holds = [6500, 8000, 6500, 7500, 6500, 6000, 5000];
for (let i = 0; i < slides.length; i++) {
  await show(i);
  const caps = slides[i].cap;
  if (!caps.length) await cap("");
  for (const c of caps) { await cap(c); await wait(Math.round(holds[i] / caps.length)); }
  if (!caps.length) await wait(holds[i]);
}
await finish();
