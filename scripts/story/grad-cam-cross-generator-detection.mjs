// Phone-format story for grad-cam-cross-generator-detection. Research repo, no UI: builds a local phone page from the repo's real figures and
// committed result JSON (numbers read at record time). Usage: node scripts/story/grad-cam-cross-generator-detection.mjs [outDir] [repoDir]
import { startStory } from "../record-mobile-lib.mjs";
import { readFileSync, writeFileSync, mkdtempSync, copyFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const OUT = resolve(process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/grad-cam-cross-generator-detection");
const REPO = resolve(process.argv[3] ?? "/Users/ismailgargouri/Desktop/research/SUBMISSIONS/GradCAM_Paper/_public_repo");
const J = (f) => JSON.parse(readFileSync(join(REPO, f), "utf8"));
const stats = J("revision/runs/verified_statistics.json");
const extra = J("analysis/results/extra_analyses.json");
const seedsC = J("analysis/results/images/exp_f_seeds_CustomCNN.json");
const seedsE = J("analysis/results/images/exp_f_seeds_EfficientNetB0.json");
const f3 = (x) => x.toFixed(3), sg = (x) => (x > 0 ? "+" : "−") + Math.abs(x).toFixed(3);
const C = stats.CustomCNN, E = stats.EfficientNetB0;
const cv = Object.values(seedsC).map((r) => r.ood_auc), cLo = Math.min(...cv), cHi = Math.max(...cv);
const eS = Object.keys(seedsE).sort().map((k) => seedsE[k].ood_auc);
const cal = extra.EfficientNetB0.calibration;
const img = (f) => `file://${REPO}/figures/${f}`;

const html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#111;font-family:-apple-system,system-ui,sans-serif}
section{height:844px;padding:56px 24px 40px;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid #eee}
.k{font:600 13px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#2563eb;margin-bottom:14px}
h1{font:700 29px/1.2 system-ui;margin:0 0 18px}h2{font:700 25px/1.2 system-ui;margin:0 0 20px}
p{font:17px/1.5 system-ui;color:#444;margin:14px 0 0}
table{border-collapse:collapse;width:100%;font:600 22px system-ui}th{font:600 13px system-ui;color:#666;text-align:left;padding:8px 6px;border-bottom:2px solid #ddd}
td{padding:16px 6px;border-bottom:1px solid #e5e5e5}.bad{color:#c0392b}
.big{font:700 64px/1 system-ui;color:#c0392b}.row{display:flex;gap:12px}.card{flex:1;border:1px solid #ddd;border-radius:14px;padding:16px}
.card b{display:block;font:700 34px system-ui}.card span{font:14px system-ui;color:#666}
.pan{overflow-x:auto;border:1px solid #ddd;border-radius:10px;scrollbar-width:none}.pan::-webkit-scrollbar{display:none}
.pan img{display:block;width:760px}
.hint{font:600 13px system-ui;color:#2563eb;margin-top:10px}
</style>
<section id=s1><div class=k>Research paper</div><h1>Can a classifier's heatmaps tell me when to stop trusting it?</h1>
<p>Two face classifiers are trained on real photos and expert Photoshop edits, then tested on new Stable Diffusion and FFHQ faces. The heatmaps are Grad-CAM.</p></section>
<section id=s2><h2>Accuracy on new data (ROC-AUC)</h2>
<table><tr><th></th><th>Original test</th><th>New data</th></tr>
<tr><td>EfficientNet-B0</td><td>${f3(E.test.auc)}</td><td class=bad>${f3(E.ood.auc)}</td></tr>
<tr><td>CustomCNN</td><td>${f3(C.test.auc)}</td><td>${f3(C.ood.auc)}</td></tr></table>
<p>New data: ${C.ood.n.toLocaleString("en-US")} images. Below 0.5 is worse than guessing.</p></section>
<section id=s3><h2>CustomCNN looks better, but is it?</h2>
<div class=row><div class=card><b>${f3(C.ood.auc)}</b><span>ROC-AUC on new data</span></div><div class=card><b class=bad>${C.ood.balanced_accuracy.toFixed(3)}</b><span>balanced accuracy</span></div></div>
<p>At the 0.5 threshold it labels every image real. All ${C.drift_error["1"].n.toLocaleString("en-US")} Stable Diffusion images are errors; all ${C.drift_error["0"].n} FFHQ images are correct.</p></section>
<section id=s4><h2>Average heatmaps, original data versus new data</h2>
<div class=pan id=p1><img src="${img("fig1_mean_gradcam.png")}"></div><div class=hint>Swipe sideways. Darker blue means more influence on the decision.</div></section>
<section id=s5><h2>Heatmap shift versus errors</h2>
<div class=pan id=p2><img src="${img("fig3_drift_by_class.png")}"></div><div class=hint>Swipe sideways. Centroid drift is how far the heatmap moved.</div>
<div class=row style="margin-top:18px"><div class=card><b>${sg(E.drift_error["0"].rho)}</b><span>EfficientNet-B0, images labeled real</span></div><div class=card><b>${sg(E.drift_error["1"].rho)}</b><span>images labeled synthetic</span></div></div></section>
<section id=s6><h2>Confidence stops matching reality</h2>
<div class=pan id=p3><img src="${img("fig6_reliability.png")}" style="width:640px"></div><div class=hint>Swipe sideways.</div>
<p>EfficientNet-B0 calibration error: ${f3(cal.test.ece15)} on the original test set, ${f3(cal.ood.ece15)} on new data.</p></section>
<section id=s7><h2>Retrain it and the answer moves</h2>
<table><tr><th>Model</th><th>Runs</th><th>AUC, new data</th></tr>
<tr><td>CustomCNN</td><td>5 seeds</td><td>${cLo.toFixed(2)} to ${cHi.toFixed(2)}</td></tr>
<tr><td>EfficientNet-B0</td><td>2 seeds</td><td>${eS.map((v) => v.toFixed(2)).join(" and ")}</td></tr></table>
<p>Same data, same code, different random start.</p></section>
<section id=s8><h1>Saliency agreement is not a reliability guarantee</h1>
<p>One heatmap or one model is not enough evidence. Check several measures, methods, layers, training runs and a confidence baseline.</p>
<p style="color:#2563eb;font-weight:600">github.com/igargouri10/grad-cam-cross-generator-detection</p></section>`;
const file = join(mkdtempSync(join(tmpdir(), "gradcam-m-")), "p.html");
writeFileSync(file, html);

if (process.env.DUMP) { copyFileSync(file, process.env.DUMP); process.exit(0); }
const r = await startStory(OUT);
const { page, wait, chapter, scroll } = r;
await page.goto("file://" + file, { waitUntil: "load" });
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
const to = async (id, ms = 1100) => { const dy = await page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id); await scroll(dy, ms); };
const pan = async (id, dx, ms = 2500) => { const b = await page.locator("#" + id).boundingBox(); await page.mouse.move(b.x + 100, b.y + 50); const n = Math.round(ms / 30); for (let i = 0; i < n; i++) { await page.evaluate(([i2, d]) => document.getElementById(i2).scrollLeft += d, [id, dx / n]); await wait(ms / n); } };

await wait(300);
chapter("The question"); await wait(9000);
chapter("Accuracy collapses"); await to("s2"); await wait(8000);
chapter("The deceptive model"); await to("s3"); await wait(9000);
chapter("Heatmaps shift"); await to("s4"); await wait(2500); await pan("p1", 380, 3000); await wait(5500);
chapter("Shift versus errors"); await to("s5"); await wait(2500); await pan("p2", 40, 1500); await wait(8000); // stays on the EfficientNet-B0 panel
chapter("Confidence drifts"); await page.evaluate(() => { const e = document.getElementById("p3"); e.scrollLeft = e.scrollWidth; }); await to("s6"); await wait(2000); await pan("p3", -90, 2500); await wait(5500);
chapter("Retraining varies"); await to("s7"); await wait(9000);
chapter("The verdict"); await to("s8"); await wait(9500);
await r.finish();
mkdirSync(resolve("walkthroughs/story"), { recursive: true });
copyFileSync(join(OUT, "raw.mp4"), resolve("walkthroughs/story/grad-cam-cross-generator-detection.mp4"));
