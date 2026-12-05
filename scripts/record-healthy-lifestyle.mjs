// Records a ~60 s captioned walkthrough of the redesigned Healthy Lifestyle RL demo for the portfolio.
// Needs Playwright (npm i playwright). Usage: node scripts/record-healthy-lifestyle.mjs [outDir] [baseUrl]
// baseUrl defaults to the live site; pass http://localhost:5180/ to record a local build of web/dist.
// Output: <outDir>/raw.webm. Convert: ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "https://igargouri10.github.io/healthy-lifestyle-rl/";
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
// The page scrolls inside .astryx-layout-content, so scroll elements into view rather than the window.
const glideTo = async (locator, block = "start") => {
  await locator.first().evaluate((e, b) => e.scrollIntoView({ behavior: "smooth", block: b }), block);
  await wait(1200);
};
const btn = (name) => page.getByRole("button", { name, exact: true });
const tap = async (name, times = 1) => { for (let i = 0; i < times; i++) { await btn(name).click(); await wait(180); } };

// 1. Intro (0–9 s)
await page.goto(BASE, { waitUntil: "networkidle" });
await wait(800);
await cap("A reinforcement-learning agent plans 60 days of small diet, sleep and activity changes for a simulated person.");
await wait(4500);
await cap("Three steps: describe a person, press Run, then compare the agent with hand-written rules.");
await wait(3500);

// 2. Describe a person (9–19 s)
await glideTo(btn("Decrease age by 1"), "center");
await cap("Each card is one attribute. Type a value or use − and +, and the 3D object updates.");
await tap("Increase age by 1", 4);
await tap("Increase weight by 0.5", 8);
await wait(1200);
await glideTo(btn("Roll a new scenario"), "center");
await tap("Increase daily steps by 100", 6);
await tap("Decrease sleep by 0.1", 4);
await wait(1500);

// 3. Run (19–33 s)
await glideTo(page.getByRole("heading", { name: "60-day replay" }));
await cap("Press Run. The trained PPO policy runs in the browser through ONNX, with no server.");
await btn("Run 60-day simulation").click();
await btn("Pause replay").waitFor({ timeout: 30000 });
await glideTo(page.getByRole("radio", { name: "PPO agent" }));
await cap("The replay steps through every day: the agent's choice, today's state, and any safety-layer clip.");
await wait(6500);

// 4. Compare policies (33–40 s)
await page.getByRole("radio", { name: "Rule-based" }).click();
await cap("Switch to the rule-based baseline: same person, same random seed.");
await wait(3500);
await page.getByRole("radio", { name: "PPO agent" }).click();
await cap("");
await wait(1500);

// 5. Results and charts (40–52 s)
await glideTo(page.getByText("Total reward").first(), "center");
await cap("Reward, safety interventions, weight change and adherence, side by side for both policies.");
await wait(4000);
await glideTo(btn("Day-by-day table"), "end");
await cap("Blue is PPO, orange is the rule-based policy, across weight, sleep, steps and adherence.");
await wait(4000);

// 6. Table and honest result (52–64 s)
await btn("Day-by-day table").click();
await wait(500);
await glideTo(btn("Day-by-day table"));
await cap("Every decision, day by day.");
await wait(2500);
await glideTo(page.getByRole("heading", { name: "How it works" }));
await cap("Honest result: the simple rules still edge out PPO (207.1 vs 203.6 average reward).");
await wait(4500);
await cap("Healthy Lifestyle RL · Python, PyTorch, Stable-Baselines3, ONNX, React");
await wait(3000);

await context.close();
await browser.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm"));
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
