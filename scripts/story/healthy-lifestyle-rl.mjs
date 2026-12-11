// Phone-format story: describe a simulated person, run the 60-day PPO replay, compare with rules, read the results.
// Usage: node scripts/story/healthy-lifestyle-rl.mjs [outDir]
import { startStory } from "../record-mobile-lib.mjs";
const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/healthy-lifestyle-rl";
const BASE = "https://igargouni10.github.io/healthy-lifestyle-rl/".replace("igargouni10", "igargouri10");
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll } = r;
const btn = (n) => page.getByRole("button", { name: n, exact: true });
const taps = async (n, times, gap = 150) => { for (let i = 0; i < times; i++) { await tap(btn(n), { after: gap }); } };
await page.goto(BASE, { waitUntil: "networkidle" });
await wait(1500);
await page.mouse.move(200, 400);

chapter("The problem");
await wait(3500);
await scroll(450, 1500);
await wait(3500);
await tap(btn("What am I looking at?"), { after: 1500 });
await wait(3500);
await tap(btn("What am I looking at?"), { after: 800 });

chapter("Describe a person");
await scroll(500, 1400);
await wait(1500);
await taps("Increase age by 1", 5);
await wait(1200);
await scroll(450, 1200);
await wait(800);
await taps("Increase weight by 0.5", 8);
await wait(1500);
await scroll(450, 1200);
await wait(800);
await taps("Increase daily steps by 100", 6);
await taps("Decrease sleep by 0.1", 4);
await wait(2000);

chapter("Run and watch");
await page.getByRole("heading", { name: "60-day replay" }).scrollIntoViewIfNeeded();
await wait(1500);
await tap(btn("Run 60-day simulation"), { after: 500 });
await btn("Pause replay").waitFor({ timeout: 30000 });
await wait(2500);

await wait(5000);
await scroll(350, 1200);
await wait(5000);

chapter("Rule-based baseline");
await tap(page.getByRole("radio", { name: "Rule-based" }), { after: 1500 });
await wait(5000);
await tap(page.getByRole("radio", { name: "PPO agent" }), { after: 1500 });
await wait(2000);

chapter("Compare results");
await page.getByText("Total reward").first().scrollIntoViewIfNeeded();
await wait(3000);
await scroll(350, 1200);
await wait(4000);

chapter("The honest result");
await page.getByRole("heading", { name: "How it works" }).scrollIntoViewIfNeeded();
await wait(4000);
await scroll(300, 1400);
await wait(5000);
await r.finish();
