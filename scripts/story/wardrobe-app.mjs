// Phone-format story recording of the Wardrobe Assistant. Run from the worktree root: node scripts/story/wardrobe-app.mjs [outDir]
import { startStory } from "../record-mobile-lib.mjs";
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/wardrobe-app";
const BASE = "https://wardrobe-drawer-assistant.vercel.app";
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll } = r;
const nav = (name) => page.getByRole("link", { name, exact: true }).first();

// A sample cut-out (shipped with the app) on a plain background, used as the "photo". No personal photo is used.
const makePhoto = () => page.evaluate(async () => {
  const img = new Image(); img.src = "/sample/purple-tee.webp"; await img.decode();
  const c = document.createElement("canvas"); c.width = 900; c.height = 1100;
  const g = c.getContext("2d"); g.fillStyle = "#efece6"; g.fillRect(0, 0, c.width, c.height);
  const k = Math.min(760 / img.width, 900 / img.height);
  g.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
  return c.toDataURL("image/jpeg", 0.92).split(",")[1];
});

// 1. Landing
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.evaluate(() => new Promise((ok) => { const q = indexedDB.deleteDatabase("wardrobe"); q.onsuccess = q.onerror = q.onblocked = () => ok(); }));
await page.reload({ waitUntil: "networkidle" });
chapter("Open the app");
await wait(2500);
await scroll(500, 1500); await wait(1500);
await scroll(-500, 1000); await wait(800);
await tap(page.getByRole("link", { name: "See today's outfit" }), { after: 1500 });

// 2. Today: occasion
await page.getByRole("heading", { name: /^Made for / }).waitFor();
chapter("Pick an occasion");
await wait(1800);
await tap(page.getByRole("radio", { name: "Business" }), { after: 1800 });
await page.getByRole("list", { name: "Pieces in this outfit" }).first().waitFor();
await scroll(420, 1200); await wait(3200);

// 3. Why it works
chapter("Why it works");
await tap(page.getByRole("button", { name: "Why this works" }), { after: 1200 });
const rules = page.getByRole("list", { name: "Rules this outfit follows" });
await rules.getByRole("link").first().waitFor();
await rules.scrollIntoViewIfNeeded();
await wait(2500); await scroll(300, 1200); await wait(2500);

// 4. Missing pieces
chapter("What is missing");
await scroll(-300, 600);
await page.getByRole("radio", { name: "Formal" }).scrollIntoViewIfNeeded();
await tap(page.getByRole("radio", { name: "Formal" }), { after: 1500 });
const missing = page.getByText(/^Missing: /).first();
await missing.waitFor();
await missing.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "smooth" }));
await wait(3500);

// 5. Week (back to a dress code the example wardrobe can fill, so the try-on later shows a full outfit)
await page.evaluate(() => window.scrollTo({ top: 0, left: 0 }));
await wait(800);
await tap(page.getByRole("radio", { name: "Business" }), { after: 1200 });
await page.evaluate(() => window.scrollTo({ top: 0, left: 0 }));
await wait(800);
await tap(nav("This week"), { after: 1500 });
await page.getByRole("heading", { name: "Your week" }).waitFor();
chapter("Plan the week");
await wait(2000);
await scroll(500, 1500); await wait(1200);
await tap(page.getByRole("button", { name: "Lock this day" }), { after: 1500 });
await scroll(500, 1500); await wait(2000);

// 6. Try on
await page.evaluate(() => window.scrollTo({ top: 0 }));
await wait(500);
await tap(nav("Try on"), { after: 1500 });
const mannequin = page.locator('[role="img"][aria-label^="Mannequin wearing"]').first();
await mannequin.waitFor({ timeout: 60000 });
chapter("Try it on");
await page.getByRole("group", { name: /^Mannequin preview/ }).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: "smooth" }));
await wait(2500);
const box = await mannequin.boundingBox();
const y = box.y + box.height / 2, x = box.x + box.width / 2;
await page.touchscreen.tap(x, y);
await page.mouse.move(x - 70, y); await page.mouse.down();
await page.mouse.move(x + 90, y, { steps: 40 }); await page.mouse.up();
await wait(2500);

// 7. Add from photos
await page.evaluate(() => window.scrollTo({ top: 0 }));
await wait(500);
await tap(nav("My wardrobe"), { after: 1500 });
await page.getByText(/pieces are an example/).waitFor();
chapter("Add from a photo");
const tc = Date.now();
await tap(page.getByRole("button", { name: "Add from photos" }), { after: 1200 });
const dlg = page.getByRole("dialog");
const cont = dlg.getByRole("button", { name: "Continue" });
const input = dlg.locator('input[type="file"]');
await cont.or(input).first().waitFor({ state: "attached" });
if (await cont.isVisible().catch(() => false)) { await wait(2500); await tap(cont, { after: 1000 }); }
await input.waitFor({ state: "attached" });
await wait(1500);
const cut0 = Date.now() - tc;
await input.setInputFiles({ name: "tee.jpg", mimeType: "image/jpeg", buffer: Buffer.from(await makePhoto(), "base64") });
const size = dlg.getByLabel("Size on the label");
await size.waitFor({ timeout: 600000 });
const cut1 = Date.now() - tc;
await dlg.getByRole("group", { name: /^Photo 1 of 1/ }).scrollIntoViewIfNeeded();
await wait(3500);
await size.fill("L"); await wait(800);
await tap(dlg.getByRole("button", { name: /^Add 1 to wardrobe$/ }), { after: 1000 });
await dlg.waitFor({ state: "detached" });
await page.getByText("1 piece, saved in this browser.").waitFor();
await wait(2500);

// 8. Privacy
chapter("Stays in your browser");
await page.evaluate(() => window.scrollTo({ top: 0 }));
await page.goto(BASE + "/privacy", { waitUntil: "networkidle" });
await wait(2500);
await scroll(500, 1500); await wait(2500);
await scroll(500, 1500); await wait(3000);
await r.finish();

// The first cut-out downloads the on-device models (about 250 MB), so the wait is long. Cut it out of the final video:
// keep 4 s of "Cutting out...", drop the rest, then shift the later chapters. Offsets are seconds since the chapter start.
const ch = JSON.parse(readFileSync(join(OUT, "chapters.json"), "utf8"));
const add = ch.find((c) => c.title === "Add from a photo");
const a = add.start + cut0 / 1000 + 4, b = add.start + cut1 / 1000 - 0.3, head = ch[0].start;
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(OUT, "raw.mp4"), "-filter_complex",
  `[0:v]trim=${head}:${a},setpts=PTS-STARTPTS[v0];[0:v]trim=${b},setpts=PTS-STARTPTS[v1];[v0][v1]concat=n=2:v=1[v]`,
  "-map", "[v]", "-r", "120", "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(OUT, "story.mp4")]);
const cutLen = b - a;
const fixed = ch.map((c) => ({ title: c.title,
  start: +((c.start > a ? c.start - cutLen : c.start) - head).toFixed(1), end: +((c.end > a ? c.end - cutLen : c.end) - head).toFixed(1) }));
writeFileSync(join(OUT, "story-chapters.json"), JSON.stringify(fixed, null, 1));
console.log("story.mp4", JSON.stringify(fixed));
