// Records a ~45 s captioned walkthrough of the Wardrobe Assistant for the portfolio.
// Usage: node scripts/record-wardrobe.mjs [outDir] [baseUrl]
// Output: <outDir>/raw.webm. Convert: ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart out.mp4
import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "https://wardrobe-drawer-assistant.vercel.app";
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

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light",
  recordVideo: { dir: OUT, size: SIZE },
});
await context.addInitScript(captionScript);
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const cap = (t) => page.evaluate((x) => window.__cap(x), t);
const glide = async (y, steps = 25) => {
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(30); }
};

// 1. Wardrobe (0–8 s)
await page.goto(BASE + "/wardrobe", { waitUntil: "networkidle" });
await page.getByText("These 15 pieces are an example").waitFor();
await cap("Wardrobe Assistant: your clothes, sizes and outfits, kept in your own browser.");
await wait(3500);
await glide(250);
await cap("Each piece knows its brand, size, color and whether it's clean.");
await wait(3500);

// 2. Size at other brands (8–20 s)
await page.getByRole("button", { name: /^Indigo denim jeans/ }).focus();
await page.keyboard.press("Enter");
const fit = page.getByRole("region", { name: "Your size at other brands" });
await fit.getByText("Levi's: 30").waitFor();
await cap("Open a piece to see your size at other brands…");
await wait(2500);
await fit.scrollIntoViewIfNeeded();
await page.mouse.move(700, 420, { steps: 15 });
await cap("…with a fit confidence and a link to each brand's own size guide.");
await wait(5000);

// 3. Replacement (20–26 s)
await page.getByRole("button", { name: "Find a replacement" }).click();
const rep = page.getByRole("region", { name: "Replacements in your size" });
await rep.getByText(/Listings from eBay|not switched on|did not answer/).first().waitFor();
await rep.scrollIntoViewIfNeeded();
await cap("Worn out? Find it again in your size. You check out on the seller's own site.");
await wait(4500);
await page.keyboard.press("Escape");

// 4. Photo (26–33 s)
const png = await page.evaluate(() => {
  const c = document.createElement("canvas"); c.width = 400; c.height = 300;
  const g = c.getContext("2d"); g.fillStyle = "#fafafa"; g.fillRect(0, 0, 400, 300);
  g.fillStyle = "#1f2a4d"; g.fillRect(110, 70, 180, 160);
  return c.toDataURL("image/png").split(",")[1];
});
await page.getByRole("button", { name: "Add an item" }).first().click();
const form = page.getByRole("dialog");
await cap("Add a photo: it never leaves your device…");
await wait(1500);
await form.locator('input[type="file"]').setInputFiles({ name: "jacket.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
await form.getByText(/Color set to Navy from your photo/).first().waitFor();
await form.getByText(/Color set to Navy from your photo/).first().scrollIntoViewIfNeeded();
await cap("…and its main color fills in the form for you.");
await wait(3500);
await page.keyboard.press("Escape");

// 5. Today (33–39 s)
await page.goto(BASE + "/today", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /^Made for / }).waitFor();
await cap("Today: an outfit from what's clean, for the weather and your style.");
await wait(2500);
await page.getByRole("radio", { name: "Old money" }).or(page.getByRole("button", { name: "Old money", exact: true })).first().click();
await wait(3000);

// 6. Week (39–47 s)
await page.goto(BASE + "/week", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Your week" }).waitFor();
await cap("Plan the week: lock the days you like, and laundry day brings pieces back.");
await wait(1500);
await page.getByRole("button", { name: "Lock this day" }).first().click();
await glide(220);
await wait(2500);
await cap("wardrobe-drawer-assistant.vercel.app · Next.js, TypeScript, dbt + DuckDB, eBay Browse API");
await wait(3500);

await context.close();
await browser.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm"));
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
