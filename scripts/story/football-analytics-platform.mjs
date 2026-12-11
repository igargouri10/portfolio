// Phone-format story recorder for football-analytics-platform (data-quality testing for an ELT pipeline).
// Usage: node scripts/story/football-analytics-platform.mjs [outDir]
// Needs the locally generated dbt docs served at DOCS_URL (default http://127.0.0.1:8089), e.g.
//   cd <dir with index.html, catalog.json, manifest.json from `dbt docs generate`> && python3 -m http.server 8089 --bind 127.0.0.1
// Real artifacts only: the architecture figure, the dbt docs site, the committed dbt test logs for batch B, the coverage chart.
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { startStory } from "../record-mobile-lib.mjs";

const OUT = resolve(process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/football-analytics-platform");
const DOCS = process.env.DOCS_URL ?? "http://127.0.0.1:8089";
const REPO = "/Users/ismailgargouri/Desktop/football-analytics-platform";
const PAGES = join(OUT, "..", "football-analytics-platform-pages"); // outside OUT: startStory wipes OUT
mkdirSync(PAGES, { recursive: true });
const MODEL = DOCS + "/index.html#!/model/model.football_analytics.fct_matches";

// ---- pages rendered from the repo's real files, at phone width --------------------------------------------
const figPage = (title, sub, img, bg) => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#0f172a;overflow:hidden;font-family:-apple-system,system-ui,sans-serif}
#h{position:fixed;top:0;left:0;right:0;height:112px;box-sizing:border-box;padding:14px 18px 0;color:#fff;z-index:2;background:#0f172a}
#h b{display:block;font:700 21px/1.2 system-ui}#h i{display:block;font:14px/1.3 system-ui;font-style:normal;color:#93c5fd;margin-top:6px}
#v{position:fixed;top:112px;left:0;right:0;bottom:0;background:${bg};overflow:hidden}
#v img{position:absolute;left:0;top:0;width:390px;transform-origin:0 0;transition:transform 1.4s cubic-bezier(.45,.05,.25,1)}</style>
<div id=h><b>${title}</b><i>${sub}</i></div><div id=v><img id=im src="file://${REPO}/${img}"></div>
<script>
const im=document.getElementById('im'),v=document.getElementById('v');
// zoom(fx,fy,s): put the point (fx,fy), as fractions of the image, in the middle of the view at scale s
window.zoom=(fx,fy,s)=>{const W=390,H=im.naturalHeight/im.naturalWidth*W,vh=v.clientHeight;
 const tx=195-fx*W*s,ty=Math.min(0,Math.max(vh-H*s,vh/2-fy*H*s));im.style.transform='translate('+tx+'px,'+ty+'px) scale('+s+')';};
window.ready=new Promise(r=>{const f=()=>{const H=im.naturalHeight/im.naturalWidth*390;im.style.transform='translate(0,'+Math.max(0,(v.clientHeight-H)/2)+'px) scale(1)';r()};im.complete?f():im.onload=f});
</script>`;
writeFileSync(join(PAGES, "arch.html"), figPage("Would my pipeline notice bad data?", "Football analytics ELT pipeline: four layers of tests", "fig1_multilayer_architecture.png", "#fff"));
writeFileSync(join(PAGES, "cov.html"), figPage("Did the tests catch the errors?", "16 injected errors across three batches", "fig_detection_coverage_updated.png", "#fff"));

const LOGS = join(REPO, "experiments/multibatch_anomaly_results");
const parse = (f) => readFileSync(join(LOGS, f), "utf8").split("\n").flatMap((l) => {
  const m = l.match(/^\S+\s+(\d+) of (\d+) (PASS|FAIL)(?: \d+)? (\S+?)(?: \.{3,}.*|\s+\[.*)?$/);
  if (m) return [{ n: +m[1], of: m[2], st: m[3], name: m[4].replace(/(accepted_values_fct_matches_match_status)__.*/, "$1") }];
  const d = l.match(/Done\. .*$/); return d ? [{ done: d[0] }] : [];
}).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.n ?? 0) - (b.n ?? 0));
const rows = (id, arr) => arr.map((r) => r.done ? `<div class="r d" style="visibility:hidden">${r.done}</div>` : `<div class="r ${r.st === "FAIL" ? "f" : "k"}" style="visibility:hidden"><span>${r.n} of ${r.of}</span> <b>${r.st}</b> ${r.name}</div>`).join("");
const injected = [
  ["team name missing", "dim_teams"], ["match status missing", "fct_matches"], ["match status not a valid value", "fct_matches"],
  ["home team id missing", "fct_matches"], ["away team id missing", "fct_matches"], ["match date missing", "fct_matches"],
];
writeFileSync(join(PAGES, "terminal.html"), `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:#0d1117;color:#c9d1d9;font-family:ui-monospace,Menlo,monospace}body{padding:0 14px 120px;width:362px}
h1{font:700 21px/1.25 system-ui;color:#fff;margin:22px 0 6px}h2{font:13px/1.4 system-ui;color:#8b949e;margin:0 0 16px;font-weight:400}
h3{font:600 15px system-ui;color:#e6edf3;margin:20px 0 8px}
.inj{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:4px 12px}.inj div{display:flex;justify-content:space-between;font:14px system-ui;padding:8px 0;border-bottom:1px solid #21262d}.inj div:last-child{border:0}.inj em{font-style:normal;color:#8b949e;font-family:ui-monospace,Menlo,monospace;font-size:12px}
.p{background:#010409;border:1px solid #30363d;border-radius:10px;overflow:hidden;margin-top:6px}.t{background:#161b22;padding:9px 12px;font:600 14px system-ui;color:#e6edf3;border-bottom:1px solid #30363d}
.b{padding:8px 12px}.r{font-size:10.2px;line-height:1.55;word-break:break-all}.r span{color:#8b949e}.k b{color:#3fb950}.f{color:#ff7b72}.f b{color:#ff7b72}.d{margin-top:8px;padding-top:8px;border-top:1px solid #30363d;color:#e6edf3}</style>
<h1>dbt test with six injected errors</h1><h2>Real dbt output committed in the repo (batch B), replayed here, not re-run.</h2>
<h3>The six errors put into the data</h3><div class=inj>${injected.map(([a, b]) => `<div><span>${a}</span><em>${b}</em></div>`).join("")}</div>
<h3>Manual tests only</h3><div class=p><div class=t>$ dbt test &nbsp;(4 tests)</div><div class=b id=a>${rows("a", parse("batch_B_semantic_domain__manual_only_dbt_test.log"))}</div></div>
<h3>Manual plus AI-generated tests</h3><div class=p><div class=t>$ dbt test &nbsp;(16 tests)</div><div class=b id=b>${rows("b", parse("batch_B_semantic_domain__manual_plus_llm_dbt_test.log"))}</div></div>`);
writeFileSync(join(PAGES, "end.html"), `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh;background:#0f172a;color:#fff;font-family:system-ui;display:flex;flex-direction:column;justify-content:center;padding:0 30px;box-sizing:border-box">
<div style="font:600 17px system-ui;color:#93c5fd">Injected errors caught</div>
<div style="margin-top:22px;font:700 20px system-ui;color:#fca5a5">Manual tests only</div><div style="font:800 64px/1.1 system-ui">7 of 16</div>
<div style="margin-top:26px;font:700 20px system-ui;color:#86efac">Manual plus AI-generated tests</div><div style="font:800 64px/1.1 system-ui;color:#4ade80">16 of 16</div>
<div style="margin-top:44px;font:600 17px/1.4 system-ui;color:#93c5fd">github.com/igargouri10/football-analytics-platform</div>
<div style="font:15px/1.5 system-ui;margin-top:8px;color:#cbd5e1">Airflow, dbt, DuckDB, Snowflake, S3, GPT-4.1-mini. Paper: arXiv 2605.20500</div></body>`);

// ---- recording ---------------------------------------------------------------------------------------------
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll } = r;
// the dbt docs site is a desktop layout (960 px minimum): hide its left menu so the model page fits a phone
await r.context.addInitScript(() => addEventListener("DOMContentLoaded", () => {
  if (!location.port) return;
  const s = document.createElement("style");
  s.textContent = "html,body,.app{width:100vw!important;min-width:0!important}.app-menu{display:none!important}.app-content{width:100vw!important;min-width:0!important;left:0!important}.app-frame{padding-left:14px!important;padding-right:14px!important}.table-responsive th:nth-child(2),.table-responsive th:nth-child(3),.table-responsive th:nth-child(4),.table-responsive td:nth-child(2),.table-responsive td:nth-child(3),.table-responsive td:nth-child(4){display:none!important}";
  document.head.appendChild(s);
}));
const open = (f) => page.goto("file://" + join(PAGES, f), { waitUntil: "load" });
const zoom = (fx, fy, s) => page.evaluate(([a, b, c]) => window.zoom(a, b, c), [fx, fy, s]);

// warm the browser cache for the docs so the later navigation is quick
const warm = await r.context.newPage(); await warm.goto(MODEL, { waitUntil: "load" }); await warm.waitForFunction(() => document.querySelector(".app-content")?.innerText.includes("Columns")); await warm.close();

// 1. the question and the whole architecture
await open("arch.html"); await page.evaluate(() => window.ready); await wait(500);
chapter("The question");
await wait(6500);
await zoom(0.5, 0.3, 1.45); await wait(5000);

// 2. layer by layer
chapter("Four layers of tests");
await zoom(0.5, 0.28, 1.9); await wait(3800);
await zoom(0.5, 0.46, 1.0); await wait(3600);
await zoom(0.233, 0.82, 2.4); await wait(4200);
await zoom(0.767, 0.82, 2.4); await wait(4200);

// 3. dbt docs: the model and its lineage
await page.goto(MODEL, { waitUntil: "load" });
await page.waitForFunction(() => document.querySelector(".app-content")?.innerText.includes("Columns")); await wait(700);
chapter("Tables and lineage");
await wait(3200);
await tap(page.locator("a[ng-click='onLauncherClick()']"), { after: 2500 });
await page.mouse.move(195, 400); await wait(5500);
await tap(page.locator("button[ng-click='closeGraph()']").last(), { after: 1500 });

// 4. the tests on each column (real dbt docs; the Data Tests column sits at the right end of the table)
chapter("Tests on every column");
await page.mouse.move(200, 500);
const tb = await page.locator(".table-responsive").first().boundingBox();
await scroll(tb.y - 215, 1800); await wait(5500);
await scroll(300, 1800); await wait(4500);

// 5. six injected errors, manual tests only
await open("terminal.html"); await wait(400);
chapter("Six injected errors");
await wait(4500);
await page.evaluate(() => window.scrollTo(0, 250));
await scroll(250, 1200); await wait(500);
const reveal = async (id, step) => { const n = await page.locator(`#${id} .r`).count(); for (let i = 0; i < n; i++) { await page.locator(`#${id} .r`).nth(i).evaluate((e) => (e.style.visibility = "visible")); await wait(step); } };
await reveal("a", 380); await wait(4500);

// 6. the same data with the AI-generated tests
chapter("AI-generated tests flag them");
await scroll(480, 1500); await wait(1200);
await reveal("b", 330); await wait(2500);
await scroll(120, 800); await wait(3800);

// 7. the final coverage result
await open("cov.html"); await page.evaluate(() => window.ready); await wait(500);
chapter("16 of 16");
await wait(3500);
await zoom(0.22, 0.52, 2.1); await wait(2800);
await zoom(0.52, 0.52, 2.1); await wait(3000);
await zoom(0.83, 0.52, 2.1); await wait(2800);
await zoom(0.5, 0.3, 1.1); await wait(3200);
await open("end.html"); await wait(5500);
await r.finish();
