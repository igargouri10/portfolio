// Records a ~70 s captioned walkthrough of the Wardrobe Assistant for the portfolio.
// Usage: node scripts/record-wardrobe.mjs [outDir] [baseUrl] [userDataDir]
// The live site runs the real on-device models (about 250 MB). Run once with WARM=1 to download and cache them in
// userDataDir (no video), then run again without WARM so the recording shows no long download.
// Output: <outDir>/raw.webm. The real cut-out takes ~11 s on screen; the published video speeds that wait up 4x
// (ffmpeg trim + setpts=PTS/4 on that span). Convert: ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "https://wardrobe-drawer-assistant.vercel.app";
const PROFILE = process.argv[4] ?? join(OUT, "profile");
const WARM = process.env.WARM === "1";
// ONLY=tryon records just the try-on scene (to splice into an earlier recording; no model download needed).
const ONLY = process.env.ONLY;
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
        maxWidth: "80%", padding: "14px 22px", borderRadius: "14px", zIndex: 2147483647,
        background: "rgba(17,17,17,0.88)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
        textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
        pointerEvents: "none", margin: "0", border: "0", inset: "auto auto 28px 50%",
      });
      el.popover = "manual";
      document.body.appendChild(el);
    }
    // Modal dialogs live in the top layer; re-showing the popover puts the caption above them.
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

const context = await chromium.launchPersistentContext(PROFILE, {
  viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light",
  ...(WARM ? {} : { recordVideo: { dir: OUT, size: SIZE } }),
});
await context.addInitScript(captionScript);
const page = context.pages()[0] ?? (await context.newPage());
const wait = (ms) => page.waitForTimeout(ms);
const T0 = Date.now();
const cap = (t) => { console.log(((Date.now() - T0) / 1000).toFixed(1), t.slice(0, 50)); return page.evaluate((x) => window.__cap(x), t); };
const glide = async (y, steps = 25) => {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(30); }
};

// A sample cut-out on a plain light background, drawn in the page and uploaded as if it were a photo.
// Not a personal photo: the cut-out ships with the app.
const makePhoto = () => page.evaluate(async () => {
  const img = new Image();
  img.src = "/sample/purple-tee.webp";
  await img.decode();
  const c = document.createElement("canvas"); c.width = 900; c.height = 1100;
  const g = c.getContext("2d");
  g.fillStyle = "#efece6"; g.fillRect(0, 0, c.width, c.height);
  const k = Math.min(760 / img.width, 900 / img.height);
  g.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
  return c.toDataURL("image/jpeg", 0.92).split(",")[1];
});
const photoFile = async () => ({ name: "tee.jpg", mimeType: "image/jpeg", buffer: Buffer.from(await makePhoto(), "base64") });

const openAddFromPhotos = async () => {
  await page.getByRole("button", { name: "Add from photos" }).click();
  const dlg = page.getByRole("dialog");
  // First visit only: a notice about the one-time model download.
  const cont = dlg.getByRole("button", { name: "Continue" });
  const input = dlg.locator('input[type="file"]');
  await cont.or(input).first().waitFor({ state: "attached" });
  if (await cont.isVisible().catch(() => false)) await cont.click();
  await input.waitFor({ state: "attached" });
  return dlg;
};

if (WARM) {
  await page.goto(BASE + "/wardrobe", { waitUntil: "networkidle" });
  await page.getByText(/pieces are an example/).waitFor();
  const dlg = await openAddFromPhotos();
  await dlg.locator('input[type="file"]').setInputFiles(await photoFile());
  await dlg.getByLabel("Size on the label").waitFor({ timeout: 600000 });
  console.log("models cached in", PROFILE);
  await context.close();
  process.exit(0);
}

// Start from the example wardrobe even if this profile saved a piece earlier (only the model cache is kept).
await page.goto(BASE + "/privacy", { waitUntil: "load" });
await page.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("wardrobe"); q.onsuccess = q.onerror = q.onblocked = () => r(); }));

if (!ONLY) {
// 1. Wardrobe, example pieces (real photos)
await page.goto(BASE + "/wardrobe", { waitUntil: "networkidle" });
await page.getByText(/pieces are an example/).waitFor();
await cap("Wardrobe Assistant: your clothes, kept in your own browser. These are example pieces.");
await wait(3500);
await glide(300);
await cap("Each piece has its brand, size, color and whether it's clean.");
await wait(3500);
await page.mouse.wheel(0, -600);

// 2. Today: occasion, then why it works
await page.goto(BASE + "/today", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /^Made for / }).waitFor();
await page.getByRole("radio", { name: "Casual" }).click();
await cap("Today: an outfit from what's clean. Pick an occasion, for menswear or womenswear.");
await wait(2500);
await page.getByRole("radio", { name: "Business" }).click();
await page.getByRole("list", { name: "Pieces in this outfit" }).first().waitFor();
await page.mouse.wheel(0, 140);
await cap("Switch Casual to Business and the pieces change to fit the dress code.");
await wait(3000);
await page.getByRole("button", { name: "Why this works" }).click();
const rules = page.getByRole("list", { name: "Rules this outfit follows" });
await rules.getByRole("link").first().waitFor();
await rules.scrollIntoViewIfNeeded();
await page.mouse.move(900, 300, { steps: 10 });
await cap("\"Why this works\" lists the style rules behind it, each with a link to its source.");
await wait(5000);

// 3. Missing piece
await page.getByRole("radio", { name: "Formal" }).click();
const missing = page.getByText(/^Missing: /).first();
await missing.waitFor();
await missing.evaluate((el) => el.scrollIntoView({ block: "start" }));
await page.mouse.wheel(0, -140);
await cap("Formal needs pieces the example doesn't have, so it says what's missing and why.");
await wait(3500);
const find = page.getByRole("button", { name: /^Find .* in your size$/ }).first();
if (await find.isVisible().catch(() => false)) {
  await find.click();
  const rep = page.getByRole("region", { name: "Replacements in your size" });
  await rep.getByText(/Listings from eBay|not switched on|did not answer|Search eBay/).first().waitFor({ timeout: 15000 }).catch(() => {});
  await cap("It can look for the missing piece in your size. You check out on the seller's own site.");
  await wait(3000);
}

// 4. Week
await page.goto(BASE + "/week", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Your week" }).waitFor();
await cap("Week: seven days planned, and you can lock the days you like.");
await wait(1500);
await page.getByRole("button", { name: "Lock this day" }).first().click();
await glide(120);
await wait(2000);

}
if (!ONLY || ONLY === "tryon") {
// 5. Try on: the outfit in 3D, and a jacket layered over another top
await page.goto(BASE + "/try-on", { waitUntil: "networkidle" });
const mannequin = page.locator('[role="img"][aria-label^="Mannequin wearing"]').first();
await mannequin.waitFor({ timeout: 60000 });
// At 720 px the mannequin sits below the pickers: keep it in view, clear of the caption bar.
const showMannequin = () => page.getByRole("group", { name: /^Mannequin preview/ })
  .evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: "smooth" }));
await showMannequin();
await wait(1500);
await cap("Try on: the outfit on a plain 3D mannequin shaped from your measurements.");
await wait(2500);
const box = await mannequin.boundingBox();
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
await page.mouse.move(cx - 80, cy);
await page.mouse.down();
await page.mouse.move(cx + 120, cy, { steps: 40 });
await page.mouse.up();
await cap("Drag to turn it. Your own photo sits on the front of each top.");
await wait(2500);
await page.getByRole("button", { name: "Front" }).click();
await page.getByRole("group", { name: "Top" }).getByRole("checkbox", { name: "Burgundy hoodie" }).click({ force: true });
await showMannequin();
await wait(1500);
await cap("Swap any piece from your wardrobe. The jacket stays layered over the hoodie.");
await wait(4000);
await cap("Each slot can also show pieces from eBay in your size, before you buy.");
await wait(3000);

}
if (!ONLY) {
// 6. Add from photos (last: the first piece you add replaces the example wardrobe)
await page.goto(BASE + "/wardrobe", { waitUntil: "networkidle" });
await page.getByText(/pieces are an example/).waitFor();
const dlg = await openAddFromPhotos();
await cap("Add clothes from photos. The cut-out runs on your device, so photos stay on it.");
await wait(2000);
await dlg.locator('input[type="file"]').setInputFiles(await photoFile());
await cap("Cutting the item out on your device. This takes a few seconds…");
const size = dlg.getByLabel("Size on the label");
await size.waitFor({ timeout: 120000 });
await dlg.getByRole("group", { name: /^Photo 1 of 1/ }).scrollIntoViewIfNeeded();
await cap("The background is removed and the item and color are detected. You add the size.");
await wait(4500);
await size.fill("L");
await dlg.getByRole("button", { name: /^Add 1 to wardrobe$/ }).click();
await dlg.waitFor({ state: "detached" });
await page.getByText("1 piece, saved in this browser.").waitFor();
await cap("Saved to your wardrobe in this browser.");
await wait(2500);
await cap("wardrobe-drawer-assistant.vercel.app · Next.js, TypeScript, on-device ML (transformers.js), three.js, eBay Browse API");
await wait(3500);

}
await context.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm"));
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
