// Records a ~45 s captioned walkthrough of the Healthy Lifestyle RL demo for the portfolio.
// Needs Playwright (npm i playwright). Usage: node scripts/record-healthy-lifestyle.mjs [outDir]
// Output: <outDir>/raw.webm. Convert: ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://igargouri10.github.io/healthy-lifestyle-rl/";
const OUT = process.argv[2] ?? "walkthrough-out";
const SIZE = { width: 1280, height: 720 };
mkdirSync(OUT, { recursive: true });

// Caption bar drawn into the page for the recording only.
const captionScript = () => {
  window.__cap = (text) => {
    let el = document.getElementById("__cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__cap";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)",
        maxWidth: "80%", padding: "14px 22px", borderRadius: "14px", zIndex: 99999,
        background: "rgba(17,17,17,0.88)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
        textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
      });
      document.body.appendChild(el);
    }
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light", recordVideo: { dir: OUT, size: SIZE } });
await context.addInitScript(captionScript);
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const cap = (t) => page.evaluate((x) => window.__cap(x), t);
const glideTo = async (locator, block = "start") => {
  await locator.first().evaluate((e, b) => e.scrollIntoView({ behavior: "smooth", block: b }), block);
  await wait(1100);
};

// 1. Intro (0–8 s)
await page.goto(BASE + "?seed=0", { waitUntil: "networkidle" });
await cap("A reinforcement-learning agent plans 60 days of calories, sleep, activity and protein, in a simulation.");
await wait(4500);
await cap("Pick a goal and a profile, then run it. The trained policy runs right in the browser.");
await wait(2500);

// 2. Run (8–18 s)
await page.getByRole("button", { name: "Run 60-day simulation" }).click();
await page.getByText("Done.", { exact: false }).waitFor({ timeout: 30000 });
await glideTo(page.getByText("Total reward"), "center");
await cap("The PPO agent (blue) against a hand-written rule-based baseline (orange), on the same random seed.");
await wait(5000);

// 3. Charts (18–28 s)
const weight = page.locator("svg.chart-svg").first();
await glideTo(weight, "center");
await cap("Hover a chart: one crosshair follows the same day across weight, sleep, steps and adherence.");
const box = await weight.boundingBox();
for (let i = 0; i <= 30; i++) { await page.mouse.move(box.x + box.width * (0.1 + 0.8 * i / 30), box.y + box.height / 2); await wait(60); }
await wait(2500);

// 4. Daily decisions and table (28–39 s)
await glideTo(page.getByText("Daily decisions"));
await cap("Each square is one day. A safety layer checks every adjustment and clips anything unsafe before it reaches the simulator.");
await wait(4500);
await page.getByText("Day-by-day table").click();
await wait(600);
await cap("Every decision, day by day.");
await glideTo(page.locator("table#log"));
await wait(3000);

// 5. Honest result (39–47 s)
await glideTo(page.getByText("How it works"));
await cap("Honest result: the simple baseline still edges out PPO (207.1 vs 203.6 average reward).");
await wait(4500);
await cap("igargouri10.github.io/healthy-lifestyle-rl · Python, PyTorch, Stable-Baselines3, ONNX");
await wait(3000);

await context.close();
await browser.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm"));
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
