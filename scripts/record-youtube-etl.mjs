// Records a ~45 s captioned walkthrough of youtube-etl-project in offline --demo mode (synthetic records, no API key).
// Usage: node scripts/record-youtube-etl.mjs [outDir] [repoDir] [pythonBin] [dashboardUrl]
// Needs: the repo's dependencies installed in a venv and `streamlit run dashboard/youtube_dashboard.py --server.port 8602`.
// The ETL command is really run here and its actual output is replayed line by line in a terminal-style page.
import { startRecording } from "./record-lib.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const OUT = resolve(process.argv[2] ?? "walkthrough-out");
const REPO = resolve(process.argv[3] ?? "youtube-etl-project");
const PY = process.argv[4] ?? join(REPO, ".venv/bin/python");
const DASH = process.argv[5] ?? "http://localhost:8602";

const output = execFileSync(PY, ["main_etl_pipeline.py", "--demo"], { cwd: REPO, encoding: "utf8", env: { ...process.env, PYTHONWARNINGS: "ignore" } })
  .split("\n").filter(Boolean);
const csv = readFileSync(join(REPO, "data/youtube_videos_cleaned.csv"), "utf8").split("\n").filter(Boolean);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const termFile = join(mkdtempSync(join(tmpdir(), "yt-etl-")), "terminal.html");
writeFileSync(termFile, `<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#0d1117;color:#c9d1d9;font:20px/1.6 ui-monospace,Menlo,monospace;height:100vh;overflow:hidden}
h1{font:700 34px system-ui;margin:0;padding:34px 60px 4px;color:#fff}
h2{font:22px system-ui;margin:0;padding:0 60px 22px;color:#8b949e}
.t{margin:0 60px;background:#010409;border:1px solid #30363d;border-radius:12px;padding:22px 28px;height:330px}
.k{color:#3fb950}.p{color:#58a6ff}.l{display:none}
</style><h1>YouTube ETL pipeline: offline demo</h1>
<h2>Extract (fetch data), Transform (clean it), Load (save it to a database)</h2>
<div class=t><div><span class=p>$</span> <span id=cmd></span></div>
${output.map((l) => `<div class="l ${/^OK|completed/.test(l) ? "k" : ""}">${esc(l)}</div>`).join("")}
<div class="l2 p" style="display:none;margin-top:14px">$ head data/youtube_videos_cleaned.csv</div>
${csv.map((l) => `<div class="l2" style="display:none;font-size:16px">${esc(l)}</div>`).join("")}</div>`);

const { page, wait, cap, finish } = await startRecording(OUT);

await page.goto("file://" + termFile);
await cap("YouTube ETL project: a pipeline that fetches, cleans and stores channel video data.");
await wait(3500);
await cap("Offline demo mode: synthetic records and no API key. This is the project's real output.");
for (const ch of "python main_etl_pipeline.py --demo") { await page.evaluate((c) => (document.getElementById("cmd").textContent += c), ch); await wait(55); }
await wait(600);
const n = await page.locator(".l").count();
for (let i = 0; i < n; i++) { await page.locator(".l").nth(i).evaluate((e) => (e.style.display = "block")); await wait(900); }
await wait(1500);
await cap("The cleaned data is written to a CSV file and loaded into a SQLite database.");
await wait(2500);
await cap("Here is that CSV: each video gets its publish day worked out during the Transform step.");
const m = await page.locator(".l2").count();
for (let i = 0; i < m; i++) { await page.locator(".l2").nth(i).evaluate((e) => (e.style.display = "block")); await wait(i === 0 ? 700 : 900); }
await wait(3500);

await page.goto(DASH, { waitUntil: "networkidle" });
await page.getByText("Total Videos").waitFor();
await cap("A Streamlit dashboard reads the database and shows the videos.");
await wait(3500);
await page.mouse.move(640, 430, { steps: 12 });
await cap("Each row has an ID, title, publish time and the day of the week it was published.");
await wait(4000);
await page.getByText("Video Publishing Days").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "smooth" }));
await wait(1000);
await cap("A chart counts videos by publishing day. The demo has three, one each on Monday, Wednesday and Friday.");
await wait(5000);
await cap("youtube-etl-project · Python, pandas, SQLite, Streamlit · synthetic demo data");
await wait(3000);
await finish();
