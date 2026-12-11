// Phone-format story for youtube-etl-project (offline --demo mode, synthetic data, no API key).
// Usage: node scripts/story/youtube-etl-project.mjs [outDir] [repoDir] [dashboardUrl]
// Needs the repo cloned with a .venv (pandas, streamlit) and `streamlit run dashboard/youtube_dashboard.py --server.port 8602`.
// The ETL and the SQLite query are really run here; their actual output is rendered into a phone-width terminal page.
import { startStory } from "../record-mobile-lib.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:http";

const SCR = "/private/tmp/claude-501/s/875461159900/scratchpad/story";
const OUT = resolve(process.argv[2] ?? join(SCR, "youtube-etl-project"));
const REPO = resolve(process.argv[3] ?? join(SCR, "yt-repo"));
const DASH = process.argv[4] ?? "http://localhost:8602";
const PY = join(REPO, ".venv/bin/python");

const run = (cmd, args) => execFileSync(cmd, args, { cwd: REPO, encoding: "utf8", env: { ...process.env, PYTHONWARNINGS: "ignore" } }).split("\n").filter(Boolean);
const etl = run(PY, ["main_etl_pipeline.py", "--demo"]);
const csv = readFileSync(join(REPO, "data/youtube_videos_cleaned.csv"), "utf8").split("\n").filter(Boolean);
const SQL = "SELECT video_id, published_day_of_week FROM youtube_videos;";
const sql = run("sqlite3", ["-header", "-column", "data/youtube_etl.db", SQL]);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const block = (cls, lines, extra = "") => lines.map((l) => `<div class="${cls} ${extra}" style="display:none">${esc(l)}</div>`).join("");
const file = join(mkdtempSync(join(tmpdir(), "yt-etl-")), "terminal.html");
writeFileSync(file, `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>
body{margin:0;background:#0d1117;color:#c9d1d9;font:13px/1.55 ui-monospace,Menlo,monospace;min-height:100vh}
h1{font:700 22px/1.2 system-ui;margin:0;padding:54px 18px 6px;color:#fff}
h2{font:14px/1.4 system-ui;margin:0;padding:0 18px 18px;color:#8b949e}
.t{margin:0 12px;background:#010409;border:1px solid #30363d;border-radius:10px;padding:14px;word-break:break-all}
.k{color:#3fb950}.p{color:#58a6ff;margin-top:12px}.csv{font-size:11px;margin-top:3px;white-space:pre-wrap}.hl{color:#e3b341}
</style><h1>YouTube ETL pipeline</h1>
<h2>Extract (fetch), Transform (clean), Load (save). Offline demo mode: synthetic records, no API key.</h2>
<div class=t><div><span class=p style="margin:0">$</span> <span id=cmd></span></div>
${etl.map((l) => `<div class="a ${/^OK|completed/.test(l) ? "k" : ""}" style="display:none">${esc(l)}</div>`).join("")}
<div class="b p" style="display:none">$ cat data/youtube_videos_cleaned.csv</div>
${block("b csv", csv)}
<div class="c p" style="display:none">$ sqlite3 data/youtube_etl.db "${esc(SQL)}"</div>
${block("c csv", sql)}</div>`);

// file:// pages stall the screenshot-based recorder, so the terminal page is served over local http
const srv = createServer((q, res) => { res.setHeader("content-type", "text/html"); res.end(readFileSync(file)); }).listen(0, "127.0.0.1");
await new Promise((ok) => srv.once("listening", ok));
const termUrl = `http://127.0.0.1:${srv.address().port}/`;
const r = await startStory(OUT, { colorScheme: "dark" });
const { page, wait, chapter, scroll } = r;
const show = async (sel, gap = 800) => { const n = await page.locator(sel).count(); for (let i = 0; i < n; i++) { await page.locator(sel).nth(i).evaluate((e) => { e.style.display = "block"; e.scrollIntoView({ block: "end" }); }); await wait(gap); } };

await page.goto(termUrl);
await chapter("The problem");
await wait(6000);
for (const ch of "python main_etl_pipeline.py --demo") { await page.evaluate((c) => (document.getElementById("cmd").textContent += c), ch); await wait(60); }
await wait(800);

await chapter("Run the pipeline");
await show(".a", 1300);
await wait(4000);

await chapter("The cleaned CSV");
await show(".b", 1100);
await wait(3500);

await chapter("Loaded into SQLite");
await show(".c", 1000);
await wait(3500);

await page.goto(DASH, { waitUntil: "networkidle" });
await page.getByText("Total Videos").waitFor();
await wait(1500);
await chapter("Open the dashboard");
await wait(8500);

await chapter("The video table");
await wait(1500);
await r.tap([200, 481], { after: 1200 }); // tap a cell, then move right to reveal the date columns
for (let i = 0; i < 2; i++) { await page.keyboard.press("ArrowRight"); await wait(500); }
await wait(2800);
for (let i = 0; i < 2; i++) { await page.keyboard.press("ArrowRight"); await wait(500); }
await wait(4000);

await chapter("Videos by day");
await page.getByText("Video Publishing Days").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "smooth" }));
await wait(1800);
await scroll(120, 900);
await wait(7000);
await r.finish();
srv.close();
