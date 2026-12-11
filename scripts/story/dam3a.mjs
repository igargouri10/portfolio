// Phone-format story for Dam3a: a football fan opens the site, picks a club, explores, predicts (not saved), checks live/leaderboard, fantasy, analytics, sign-in gate.
// Signed out, nothing saved or submitted. Usage: node scripts/story/dam3a.mjs [outDir] [baseUrl]
import { startStory } from "../record-mobile-lib.mjs";

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/dam3a";
const BASE = process.argv[3] ?? "https://football-prediction-platform-live.vercel.app";
const r = await startStory(OUT, { colorScheme: "dark" });
const { page, wait, chapter, tap, scroll, type, finish } = r;

const go = async (path, ready) => {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await ready.first().waitFor();
  await wait(1800);
};
const bring = async (locator, offset = -120) => {
  await locator.first().evaluate((el, o) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + o, behavior: "smooth" }), offset);
  await wait(1400);
};

// 1. Landing
await go("/", page.getByRole("heading", { name: /Your club/ }));
chapter("Open the site");
await wait(3500);
await scroll(260, 1400);
await wait(2500);

// 2. Follow a club
chapter("Find my club");
await scroll(-400, 800);
await wait(600);
const search = page.getByPlaceholder("Search your favourite club");
await type(search, "Liverpool", 120);
await wait(2000);
await search.fill("");
await wait(500);
await scroll(500, 1600);
await wait(2800);
await bring(page.getByText("Competitions", { exact: true }));
await wait(2800);

// 3. Competition
chapter("Explore a competition");
await go("/competitions/premier-league", page.getByRole("heading", { name: "Premier League" }));
await wait(1500);
await bring(page.getByText("Season predictions"), -90);
await wait(3500);
await scroll(450, 1500);
await wait(2500);
await bring(page.getByText("Current standings"), -90);
await wait(3000);

// 4. Predict a match (not saved)
chapter("Predict a match");
await go("/", page.getByRole("heading", { name: /Your club/ }));
const picks = page.locator(".match-card", { hasText: "Make picks" });
await picks.first().scrollIntoViewIfNeeded();
await wait(1200);
await tap(picks.first(), { after: 300 });
await page.getByText("Match winner").first().waitFor();
await page.waitForLoadState("networkidle");
await wait(2500);
await tap(page.locator(".prediction-card", { hasText: "Match winner" }).locator(".choice").nth(0));
await wait(1000);
const home = page.getByLabel("Home score"), away = page.getByLabel("Away score");
await type(home, "2", 150);
await type(away, "1", 150);
await wait(1000);
await page.keyboard.press("Enter").catch(() => {});
await scroll(300, 1200);
await wait(2500);

// 5. Live and leaderboard
chapter("Live and leaderboard");
await go("/live", page.getByRole("heading", { name: /Live football/i }));
await wait(3000);
await scroll(350, 1400);
await wait(2000);
await go("/leaderboard", page.getByRole("heading", { name: /Leaderboard/i }));
await wait(3500);

// 6. Fantasy
chapter("Fantasy squad");
await go("/fantasy", page.getByText("Build your DAM3A squad"));
await wait(2000);
await bring(page.locator(".fantasy-test"), -60);
await wait(1500);
const pos = page.getByLabel("Filter by position");
const sort = page.getByLabel("Sort players");
await pos.selectOption({ label: "GK" });
await sort.selectOption({ label: "Price: Low to high" });
await wait(800);
for (let i = 0; i < 2; i++) { await tap(page.locator(".fantasy-player").nth(i), { after: 600 }); }
await pos.selectOption({ label: "FWD" });
await sort.selectOption({ label: "Price: Low to high" });
await wait(600);
for (let i = 0; i < 2; i++) { await tap(page.locator(".fantasy-player").nth(i), { after: 600 }); }
await wait(1800);
await bring(page.getByText("Fantasy leaderboard"), -90);
await wait(3000);

// 7. Analytics
chapter("Analytics view");
await go("/analytics", page.getByText("Build your football view"));
await wait(2500);
await page.getByRole("button", { name: "Apply analytics view" }).tap().catch(() => {});
await page.waitForLoadState("networkidle");
await bring(page.getByText("Current standings"), -90);
await wait(3000);
await scroll(700, 1800);
await wait(2500);

// 8. Private gate
chapter("Private accounts");
await go("/my-predictions", page.getByText(/Your predictions are private/i));
await wait(3500);
await go("/auth/sign-in", page.getByRole("button", { name: /Sign in/i }));
await wait(3500);
await finish();
