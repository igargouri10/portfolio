// Records a ~2 min captioned walkthrough of Dam3a covering every main page: home, competitions with
// season table predictions, match predictions, live centre, leaderboard, fantasy (squad, starting XI,
// fantasy leaderboard, a public team), analytics, and the sign-in gate for private pages.
// Signed out throughout: nothing is saved, no form is submitted, no account is used.
// Usage: node scripts/record-dam3a.mjs [outDir] [baseUrl]   -> <outDir>/raw.webm
import { startRecording } from "./record-lib.mjs";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "https://football-prediction-platform-live.vercel.app";
const { page, wait, cap, glide, finish } = await startRecording(OUT, { colorScheme: "dark" });

const go = async (path, ready) => {
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await ready.first().waitFor();
};
const scrollTo = async (locator, offset = -150) => {
  await locator.first().evaluate((el, o) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + o, behavior: "smooth" }), offset);
  await wait(900);
};

// 1. Home: club search, standings, results, competitions
await go("/", page.getByRole("heading", { name: /Your club/ }));
await cap("DAM3A: a football prediction game with fantasy, live scores and analytics.");
await wait(2600);
const search = page.getByPlaceholder("Search your favourite club");
await search.click();
await search.pressSequentially("Liverpool", { delay: 110 });
await wait(1600);
await search.fill("");
await page.mouse.move(640, 600, { steps: 6 });
await cap("Search a club to open its league table and latest results.");
await glide(420);
await wait(2200);
await scrollTo(page.getByText("Competitions", { exact: true }));
await cap("Twelve competitions: the top five leagues, the Champions League and six domestic cups.");
await wait(3000);

// 2. Competition page: season table predictions, standings
await go("/competitions/premier-league", page.getByRole("heading", { name: "Premier League" }));
await cap("Each competition has its own page, table and fixtures by matchweek.");
await wait(2400);
await scrollTo(page.getByText("Season predictions"), -110);
await cap("Season predictions: order the final table, then pick the winner, top scorer and top assister.");
await wait(3200);
await glide(380);
await cap("Season picks lock before the first match. This season's are already locked.");
await wait(2600);
await scrollTo(page.getByText("Current standings"), -110);
await cap("The standings are computed from synced results.");
await wait(2600);

// 3. Season picks hub
await go("/season-picks", page.getByRole("heading", { name: /Season predictions/i }));
await cap("The Season picks page lists every competition that takes season predictions.");
await wait(2800);

// 4. Match predictions (chosen on screen only, never saved)
await go("/", page.getByRole("heading", { name: /Your club/ }));
const picks = page.locator(".match-card", { hasText: "Make picks" });
await picks.first().scrollIntoViewIfNeeded();
await picks.first().click();
await page.getByText("Match winner").first().waitFor();
await page.waitForLoadState("networkidle");
await cap("Every match has eight questions, each worth points: winner, exact score, scorers, corners, cards.");
await wait(1800);
await page.locator(".prediction-card", { hasText: "Match winner" }).locator(".choice").nth(0).click();
await wait(700);
const home = page.getByLabel("Home score"), away = page.getByLabel("Away score");
await home.click(); await home.pressSequentially("2", { delay: 150 });
await away.click(); await away.pressSequentially("1", { delay: 150 });
await wait(800);
await page.locator(".prediction-card", { hasText: "Both teams to score" }).locator(".choice").nth(0).click();
await cap("Picks lock automatically at kickoff. Saving them needs an account.");
await wait(3000);

// 5. Live centre
await go("/live", page.getByRole("heading", { name: /Live football/i }));
await cap("Live centre: scores, match events and statistics, refreshed every 30 seconds.");
await wait(3600);

// 6. Leaderboard
await go("/leaderboard", page.getByRole("heading", { name: /Leaderboard/i }));
await cap("The leaderboard ranks players by points and shows how many calls were right.");
await wait(3200);

// 7. Fantasy: build a squad and set the starting XI (not saved), then the fantasy leaderboard
await go("/fantasy", page.getByText("Build your DAM3A squad"));
await cap("Fantasy: pick 16 players across Europe's top five leagues within a €1bn budget.");
await wait(2400);
await scrollTo(page.locator(".fantasy-test"), -100);
const pos = page.getByLabel("Filter by position");
const sort = page.getByLabel("Sort players");
await cap("Filter by league, club or position and sort by price. Each click adds a player.");
for (const [label, n] of [["GK", 1], ["DEF", 5], ["MID", 6], ["FWD", 4]]) {
  await pos.selectOption({ label });
  await sort.selectOption({ label: "Price: Low to high" });
  await wait(350);
  for (let i = 0; i < n; i++) { await page.locator(".fantasy-player").nth(i).click(); await wait(170); }
}
await wait(900);
await cap("Squad complete: 1 goalkeeper, 5 defenders, 6 midfielders and 4 forwards.");
await wait(2400);
await page.getByText("Starting XI", { exact: true }).first().click();
await wait(900);
await scrollTo(page.locator(".fantasy-pitch"), -170);
await cap("Starting XI: the formation appears on the pitch. The other five start on the bench.");
await wait(2400);
const starters = page.locator(".fantasy-test .lineup-toggle", { hasText: /^XI$/ });
const bench = page.locator(".fantasy-test .lineup-toggle", { hasText: /^Bench$/i });
if (await starters.count() > 10 && await bench.count() > 1) {
  await cap("Swap a midfielder for a forward and the formation updates.");
  await starters.nth(10).click(); await wait(700);
  await bench.last().click(); await wait(700);
  await scrollTo(page.locator(".fantasy-pitch"), -170);
  await wait(2400);
}
const captain = page.locator(".fantasy-test select").filter({ hasText: "Choose captain" });
if (await captain.count()) {
  await scrollTo(captain, -360);
  await captain.selectOption({ index: 1 });
  await cap("Pick a captain for double points and a vice-captain as cover.");
  await wait(2600);
}
await scrollTo(page.getByText("Fantasy leaderboard"), -120);
await cap("Confirmed squads go on the fantasy leaderboard. Any manager's team can be opened.");
await wait(2400);
const manager = page.locator(".fantasy-manager-link").first();
if (await manager.count()) {
  await manager.click();
  await page.waitForLoadState("networkidle");
  await wait(800);
  await cap("A public team page: starting XI, captain, bench and points.");
  await wait(2400);
  await glide(360);
  await wait(1800);
}

// 8. Analytics explorer
await go("/analytics", page.getByText("Build your football view"));
await cap("Analytics: pick competitions, clubs or players and a time window.");
await wait(2400);
await page.getByRole("button", { name: "Apply analytics view" }).click().catch(() => {});
await page.waitForLoadState("networkidle");
await wait(600);
await scrollTo(page.getByText("Current standings"), -110);
await cap("Standings, recent results, top scorers and assisters, and the best-rated players.");
await wait(2800);
await glide(700, 60);
await wait(1800);

// 9. Private pages and sign-in
await go("/my-predictions", page.getByText(/Your predictions are private/i));
await cap("My picks, history and profile are private to each account, protected by row-level security.");
await wait(2800);
await go("/auth/sign-in", page.getByRole("button", { name: /Sign in/i }));
await cap("Accounts use Supabase Auth. No account is used in this video.");
await wait(2600);

// 10. End card
await go("/", page.getByRole("heading", { name: /Your club/ }));
await cap("football-prediction-platform-live.vercel.app · Next.js, TypeScript, Supabase (Postgres, row-level security), API-Football");
await wait(4200);
await finish();
