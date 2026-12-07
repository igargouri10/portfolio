// Records a ~55 s captioned walkthrough of football-analytics-platform (offline, $0).
// Usage: node record-elt.mjs [outDir]   (needs dbt docs served at DOCS_URL, default http://127.0.0.1:8089)
// Output: <outDir>/s1..s6.webm + list.txt; concat+convert command is printed at the end.
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.argv[2] ?? join(HERE, "out"));
const DOCS = process.env.DOCS_URL ?? "http://127.0.0.1:8089";
const REPO = "/Users/ismailgargouri/Desktop/football-analytics-platform";
const SIZE = { width: 1280, height: 720 };
mkdirSync(OUT, { recursive: true });

// ---- local pages -----------------------------------------------------------
const fig = (file, bg = "#ffffff") => `<!doctype html><body style="margin:0;background:${bg};height:100vh;display:flex;align-items:flex-start;justify-content:center;overflow:hidden"><img src="file://${REPO}/${file}" style="margin-top:8px;max-height:${file.includes("fig1") ? 610 : 600}px;max-width:94vw;object-fit:contain"></body>`;
const figPoster = (file) => `<!doctype html><body style="margin:0;background:#fff;height:100vh;display:flex;align-items:center;justify-content:center"><img src="file://${REPO}/${file}" style="max-height:720px;max-width:1280px"></body>`;

const logLines = (f) => readFileSync(join(REPO, "experiments/multibatch_anomaly_results", f), "utf8")
  .split("\n").filter((l) => /\d+ of \d+ (PASS|FAIL)|Done\.|Found \d+ models/.test(l))
  .map((l) => l.replace(/^\S+\s+/, "").replace(/\s*\.{3,}\s*/, " ").replace(/accepted_values_fct_matches_match_status__.*?(\s\[)/, "accepted_values_fct_matches_match_status$1").replace(/ in \d\.\d+s/, ""));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const panel = (id, title, lines) => `<div class="p"><div class="t">${title}</div><pre id="${id}">${lines.map((l) => `<span class="l ${/FAIL|ERROR/.test(l) ? "f" : /PASS/.test(l) ? "k" : ""}" style="display:none">${esc(l)}</span>`).join("\n")}</pre></div>`;
const terminalHtml = `<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#0d1117;color:#c9d1d9;font:15px/1.45 ui-monospace,Menlo,monospace;height:100vh;overflow:hidden}
h1{font:600 20px system-ui;margin:0;padding:16px 24px 6px;color:#fff}
h2{font:14px system-ui;margin:0;padding:0 24px 10px;color:#8b949e}
.w{display:flex;gap:16px;padding:0 24px}.p{flex:1;background:#010409;border:1px solid #30363d;border-radius:10px;overflow:hidden;height:470px}
.t{background:#161b22;padding:8px 14px;font:600 14px system-ui;color:#e6edf3;border-bottom:1px solid #30363d}
pre{margin:0;padding:10px 14px;font-size:14px;line-height:1.5;white-space:pre}
.k{color:#3fb950}.f{color:#ff7b72;font-weight:700}
</style><h1>dbt test on Batch B: six injected semantic anomalies</h1>
<h2>Real dbt output committed in experiments/multibatch_anomaly_results (replayed here, not re-run)</h2>
<div class="w">${panel("a", "$ dbt test   [manual tests only: 4 tests]", logLines("batch_B_semantic_domain__manual_only_dbt_test.log"))}${panel("b", "$ dbt test   [manual + LLM-generated: 16 tests]", logLines("batch_B_semantic_domain__manual_plus_llm_dbt_test.log"))}</div>`;
writeFileSync(join(OUT, "terminal.html"), terminalHtml);
writeFileSync(join(OUT, "fig1.html"), fig("fig1_multilayer_architecture.png"));
writeFileSync(join(OUT, "fig_det.html"), fig("fig_detection_coverage_updated.png"));
writeFileSync(join(OUT, "poster_fig1.html"), figPoster("fig1_multilayer_architecture.png"));
writeFileSync(join(OUT, "end.html"), `<!doctype html><meta charset=utf-8><body style="margin:0;height:100vh;background:#0f172a;color:#fff;font-family:system-ui;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:0 90px;box-sizing:border-box">
<div style="font:700 44px/1.2 system-ui">Football Analytics Platform</div>
<div style="font:600 34px/1.3 system-ui;color:#4ade80;margin-top:26px">Manual tests alone: 7 of 16 anomalies. With LLM tests: 16 of 16.</div>
<div style="font:600 26px system-ui;margin-top:46px;color:#93c5fd">github.com/igargouri10/football-analytics-platform</div>
<div style="font:22px/1.5 system-ui;margin-top:14px;color:#cbd5e1">Airflow, dbt, DuckDB, Snowflake, S3, GPT-4.1-mini &middot; paper: arXiv 2605.20500</div></body>`);

// ---- caption bar (from record-wardrobe.mjs) ---------------------------------
const captionScript = () => {
  window.__cap = (text) => {
    let el = document.getElementById("__cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__cap";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "24px", transform: "translateX(-50%)",
        maxWidth: "82%", padding: "13px 22px", borderRadius: "14px", zIndex: 2147483647,
        background: "rgba(17,17,17,0.9)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
        textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
        pointerEvents: "none", margin: "0", border: "0", inset: "auto auto 24px 50%",
      });
      el.popover = "manual";
      (document.body ?? document.documentElement).appendChild(el);
    }
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

// One recorded context per scene (long single recordings stalled at close); scenes are concatenated by ffmpeg afterwards.
const T0 = Date.now();
const scenes = [];
async function scene(name, fn) {
  const dir = join(OUT, "seg_" + name);
  mkdirSync(dir, { recursive: true });
  const context = await chromium.launchPersistentContext(join(OUT, "profile_" + name), {
    viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light", recordVideo: { dir, size: SIZE },
  });
  await context.addInitScript(captionScript);
  const page = context.pages()[0] ?? (await context.newPage());
  const wait = (ms) => page.waitForTimeout(ms);
  const cap = (t) => { console.log(((Date.now() - T0) / 1000).toFixed(1), name, t.slice(0, 40)); return page.evaluate((x) => window.__cap(x), t); };
  await fn({ page, wait, cap });
  await context.close();
  const f = readdirSync(dir).find((x) => x.endsWith(".webm"));
  renameSync(join(dir, f), join(OUT, name + ".webm"));
  scenes.push(name);
}
const open = (page, f) => page.goto("file://" + join(OUT, f), { waitUntil: "load" });
const MODEL = DOCS + "/index.html#!/model/model.football_analytics.fct_matches";

await scene("s1", async ({ page, wait, cap }) => {
  await open(page, "fig1.html");
  await cap("A research project on catching bad data in football analytics pipelines.");
  await wait(4000);
  await cap("Data moves through Airflow, dbt, DuckDB, Snowflake and S3, and tests check it at each layer.");
  await wait(5500);
});
await scene("s2", async ({ page, wait, cap }) => {
  await page.goto(MODEL, { waitUntil: "load" });
  await page.waitForSelector("text=fct_matches", { timeout: 20000 });
  await cap("dbt docs, generated locally: every table and the tests attached to it.");
  await wait(3000);
  await page.locator("a[ng-click='onLauncherClick()']").click({ timeout: 5000 });
  await wait(1500);
  await page.locator(".fa-expand, .fa-arrows-alt, [ng-click*='fullscreen' i], [ng-click*='expand' i]").first().click({ timeout: 3000 }).catch(() => console.log("no expand btn"));
  await wait(1200);
  await cap("The lineage graph shows where each table comes from and what depends on it.");
  await wait(5000);
});
await scene("s3", async ({ page, wait, cap }) => {
  await page.goto(MODEL, { waitUntil: "load" });
  await page.waitForSelector("text=Columns");
  await wait(800);
  await page.mouse.wheel(0, 360);
  await cap("Each column lists its tests, such as 'not null' and 'unique'. Some were written by an AI model.");
  await wait(5500);
});
await scene("s4", async ({ page, wait, cap }) => {
  await open(page, "terminal.html");
  await cap("Test run on six injected errors in match data. Left: manual tests only.");
  const reveal = async (id, step) => {
    const n = await page.locator(`#${id} .l`).count();
    for (let i = 0; i < n; i++) { await page.locator(`#${id} .l`).nth(i).evaluate((e) => (e.style.display = "inline")); await wait(step); }
  };
  await reveal("a", 220);
  await wait(800);
  await cap("All 4 manual tests pass. The six errors go unnoticed.");
  await wait(2500);
  await cap("Right: with AI-generated tests added, the same data is flagged in red.");
  await reveal("b", 170);
  await wait(3000);
});
await scene("s5", async ({ page, wait, cap }) => {
  await open(page, "fig_det.html");
  await cap("Across all 16 injected errors, manual tests alone caught 7.");
  await wait(4500);
  await cap("Manual plus AI-generated tests caught all 16. So did an expanded set of manual tests.");
  await wait(5500);
});
await scene("s6", async ({ page, wait }) => {
  await open(page, "end.html");
  await wait(6000);
});

writeFileSync(join(OUT, "list.txt"), scenes.map((n) => `file '${join(OUT, n + ".webm")}'`).join("\n"));
console.log("scenes:", scenes.join(","), "-> ffmpeg -f concat -safe 0 -i list.txt -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart elt.mp4");
process.exit(0);
