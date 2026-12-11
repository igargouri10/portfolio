// Phone story: a home cook plans a week of dinners on a budget at her own supermarket.  Run from the worktree root: node scripts/story/kitchen-guide.mjs
import { startStory } from "../record-mobile-lib.mjs";
import { execFileSync } from "node:child_process";

const OUT = "/private/tmp/claude-501/s/875461159900/scratchpad/story/kitchen-guide";
const BASE = "https://kitchen-guide.vercel.app";
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll } = r;
const btn = (name) => page.getByRole("button", { name });
const link = (name) => page.getByRole("link", { name });
const settle = async (ms = 1800) => { await page.waitForLoadState("networkidle").catch(() => {}); await wait(ms); };

// 1. landing
await page.goto(BASE, { waitUntil: "networkidle" });
await wait(2200);
chapter("The problem");
await scroll(560, 1600); await wait(1800);
await scroll(620, 1600); await wait(2200);
await scroll(560, 1500); await wait(1800);

// 2. ZIP and store
chapter("My ZIP and store");
await scroll(-1700, 1500); await wait(900);
await tap(link("PLAN MY WEEK").first(), { after: 1500 });
await page.waitForURL(/plan\/setup/); await settle(1800);
const zip = page.locator("input").first();
await tap(zip, { after: 400 }); await zip.pressSequentially("85004", { delay: 160 }); await wait(900);
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("WHERE DO YOU SHOP?").waitFor(); await page.getByText("Fry's · 30th St Thomas").waitFor(); await settle(2200);
await tap(page.getByText("Fry's · 30th St Thomas"), { after: 1600 });
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("HOW MANY ARE YOU COOKING FOR?").waitFor(); await settle(1500);

// 3. the questions
chapter("Budget and tastes");
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("WHICH NIGHTS WILL YOU COOK?").waitFor(); await wait(1800);
await tap(btn("SAT"), { after: 1000 }); await wait(800);
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("WEEKLY GROCERY BUDGET").waitFor(); await wait(1500);
const budget = page.getByLabel("Budget in dollars").first();
await tap(page.locator("input").first(), { after: 300 }); await page.keyboard.press("ControlOrMeta+A"); await page.keyboard.type("70", { delay: 200 }); await wait(1800);
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("WHAT ARE YOU IN THE MOOD FOR?").waitFor(); await wait(1500);
await tap(page.getByText("Budget friendly"), { after: 1000 });
await tap(page.getByText("Comfort food"), { after: 1400 });
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("ANY DIETARY NEEDS?").waitFor(); await wait(2000);
await tap(btn("CONTINUE"), { after: 500 }); await page.getByText("WHAT’S IN YOUR KITCHEN?").waitFor(); await wait(2000);
await tap(btn("BUILD MY WEEK"), { after: 800 });
await page.waitForURL(/\/plan$/, { timeout: 30000 }); await page.getByText("THIS WEEK’S DINNERS").waitFor(); await settle(2200);

// 4. the weekly plan
chapter("My week, priced");
await scroll(300, 1200); await wait(2200);
await scroll(560, 1500); await wait(2200);
await scroll(560, 1500); await wait(2200);
await scroll(560, 1500); await wait(1800);
await scroll(-1800, 1400); await wait(1200);

// 5. cook mode
chapter("Cooking for more");
await tap(link("COOK THIS").first(), { after: 1500 });
await page.getByText("INGREDIENTS").first().waitFor(); await settle(2000);
await scroll(380, 1200); await wait(1500);
const more = btn("One serving more");
await more.first().scrollIntoViewIfNeeded(); await wait(1500);
await tap(more, { after: 1300 }); await tap(more, { after: 1300 }); await tap(more, { after: 1800 });
await scroll(520, 1400); await wait(1800);
await btn("NEXT STEP").first().scrollIntoViewIfNeeded(); await wait(1000);
await tap(btn("NEXT STEP"), { after: 2000 });

// 6. the shopping list
chapter("One shopping list");
await tap(link("My week").first(), { after: 1500 }); await page.getByText("THIS WEEK’S DINNERS").waitFor(); await settle(1500);
await tap(link("Open your shopping list"), { after: 1500 });
await page.waitForURL(/groceries/); await page.getByText("FRUIT & VEG").waitFor(); await settle(2200);
await scroll(520, 1500); await wait(2000);
const boxes = page.locator("input[type=checkbox]");
await tap(boxes.nth(0), { after: 1200 }); await tap(boxes.nth(1), { after: 1400 });
await scroll(560, 1500); await wait(2200);
await scroll(560, 1500); await wait(2200);

// 7. price comparison
chapter("Prices down the street");
await tap(link("Grocery prices").first(), { after: 1500 });
await page.waitForURL(/prices/); await settle(2000);
const pz = page.locator("input[placeholder='e.g. 85004']");
const stores = page.getByRole("heading", { name: /stores near/i });
if (!(await stores.count())) { await tap(pz, { after: 300 }); await pz.pressSequentially("85004", { delay: 150 }); await tap(btn("FIND STORES"), { after: 600 }); await stores.waitFor({ timeout: 30000 }); }
await settle(1800);
await scroll(520, 1400); await wait(1800);
const item = page.locator("input[placeholder*='eggs']");
await tap(item, { after: 300 }); await item.pressSequentially("eggs", { delay: 170 }); await wait(700);
await tap(btn("COMPARE PRICES"), { after: 600 });
await page.getByText(/\$\d+\.\d\d/).first().waitFor({ timeout: 40000 }); await settle(2500);
await scroll(500, 1500); await wait(2500);
await scroll(500, 1500); await wait(2500);

await r.finish();
// trim the blank head (before chapter 1) and cap the last part at 22 s; chapter times in site/stories/kitchen-guide.json are relative to the trimmed file
import { readFileSync } from "node:fs";
const ch = JSON.parse(readFileSync(OUT + "/chapters.json", "utf8"));
const head = ch[0].start, last = ch[ch.length - 1], endT = Math.min(last.end, last.start + 22);
execFileSync("mkdir", ["-p", "walkthroughs/story"]);
execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(head), "-i", OUT + "/raw.mp4", "-t", String(endT - head), "-c:v", "libx264", "-crf", "24", "-preset", "medium", "-r", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "walkthroughs/story/kitchen-guide.mp4"]);
