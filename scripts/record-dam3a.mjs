// Records a ~50 s captioned walkthrough of Dam3a (public pages only, no sign-in, no forms submitted).
// Usage: node record-dam3a.mjs [outDir] [baseUrl]   -> <outDir>/raw.webm
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "out";
const BASE = process.argv[3] ?? "https://football-prediction-platform-live.vercel.app";
const SIZE = { width: 1280, height: 720 };
mkdirSync(OUT, { recursive: true });

const captionScript = () => {
  window.__cap = (text) => {
    let el = document.getElementById("__cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__cap";
      Object.assign(el.style, {
        position: "fixed", left: "50%", bottom: "28px", transform: "translateX(-50%)",
        maxWidth: "80%", padding: "14px 22px", borderRadius: "14px", zIndex: 2147483647,
        background: "rgba(17,17,17,0.88)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
        textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
        pointerEvents: "none", margin: "0", border: "0", inset: "auto auto 28px 50%",
      });
      el.popover = "manual";
      document.body.appendChild(el);
    }
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light",
  recordVideo: { dir: OUT, size: SIZE },
});
await context.addInitScript(captionScript);
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const T0 = Date.now();
const cap = (t) => { console.log(((Date.now() - T0) / 1000).toFixed(1), t.slice(0, 60)); return page.evaluate((x) => window.__cap(x), t); };
const glide = async (y, steps = 40) => {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(25); }
};
const go = async (path, ready) => {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await ready.first().waitFor();
};

// 1. Home: club search, standings, recent results
await go("/", page.getByRole("heading", { name: /Your club/ }));
await cap("DAM3A: a football prediction app. Search a club to open its league overview.");
await wait(1200);
const search = page.getByPlaceholder("Search your favourite club");
await search.click();
await search.pressSequentially("Liverpool", { delay: 120 });
await page.getByText("Premier League", { exact: true }).first().waitFor();
await wait(1500);
await search.fill("");
await page.mouse.move(640, 500, { steps: 8 });
await cap("The home page shows current standings and recent results.");
await glide(330);
await wait(2500);

// 2. Match page
await go("/matches/1552760", page.getByText("Match winner"));
await cap("Each match has prediction questions: winner, exact score, both teams to score, scorers.");
await wait(1000);
await glide(260);
await wait(1800);
await page.getByText("Picks lock automatically at kickoff").first().scrollIntoViewIfNeeded();
await page.mouse.wheel(0, -120);
await cap("Predictions lock automatically at kickoff. You need an account to save picks.");
await wait(3500);

// 3. Competition page with standings
await go("/competitions/premier-league", page.getByRole("heading", { name: "Premier League" }));
await cap("Competition pages cover each league and cup, with fixtures by matchweek.");
await wait(2200);
await page.getByText("Table", { exact: true }).first().click();
await page.getByText("Current standings").first().waitFor();
await wait(800);
await cap("Standings table for the Premier League.");
await wait(3000);

// 4. Fantasy and prices
await go("/fantasy", page.getByText("Build your DAM3A squad"));
await cap("Fantasy: build a 16-player squad within a €1bn budget.");
await wait(2500);
await page.evaluate(() => window.scrollTo({ top: 480, behavior: "smooth" }));
await wait(1200);
await cap("Every player has a price. Filter by league, position or club.");
await page.getByLabel("Filter by league").selectOption({ label: "Premier League" });
await wait(1500);
await page.getByLabel("Sort players").selectOption({ label: "Price: High to low" });
await wait(1200);
await page.mouse.move(470, 450, { steps: 8 });
await cap("Sorted by price, highest first, for the Premier League.");
await wait(3500);

// 5. Analytics explorer
await go("/analytics", page.getByText("Build your football view"));
await cap("Analytics explorer: pick competitions, teams and a time window.");
await wait(2500);
await glide(500);
await cap("League standings built from synced match data.");
await wait(3000);

// 6. End card
await cap("football-prediction-platform-live.vercel.app · Next.js, TypeScript, Supabase (Postgres, row-level security), API-Football");
await wait(4000);

await context.close();
await browser.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm") && f !== "raw.webm");
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
