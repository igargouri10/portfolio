// Records a ~50 s captioned walkthrough of SkinShop (local demo, synthetic data) for the portfolio.
// Usage: node scripts/record-skinshop.mjs [outDir] [baseUrl] [skinshopRepo]
// Needs SkinShop running locally (scripts/start.sh in the skinshop repo) with the synthetic demo customer seeded.
// The admin password is read from <repo>/.tooling/local-development.json and typed into the masked field; it is never shown or captioned.
// Output: <outDir>/raw.webm. Convert: ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart skinshop.mp4
import { chromium } from "playwright";
import { mkdirSync, readdirSync, readFileSync, renameSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "http://127.0.0.1:5080";
const REPO = process.argv[4] ?? "/Users/ismailgargouri/Desktop/skinshop";
const SIZE = { width: 1280, height: 720 };
mkdirSync(OUT, { recursive: true });
const local = JSON.parse(readFileSync(join(REPO, ".tooling/local-development.json"), "utf8"));
const demo = JSON.parse(readFileSync(join(REPO, ".tooling/demo-customer.json"), "utf8"));

// Caption bar drawn into the page for the recording only. pos: "bottom" (default) or "left" (clear of the right-hand bag drawer).
const captionScript = () => {
  window.__cap = (text, pos = "bottom") => {
    let el = document.getElementById("__cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__cap";
      el.popover = "manual";
      document.body.appendChild(el);
    }
    Object.assign(el.style, {
      position: "fixed", padding: "14px 22px", borderRadius: "14px", zIndex: 2147483647,
      background: "rgba(17,17,17,0.88)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
      textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
      pointerEvents: "none", margin: "0", border: "0", right: "auto", top: "auto", width: "max-content",
      ...(pos === "left"
        ? { left: "28px", bottom: "28px", transform: "none", maxWidth: "440px" }
        : { left: "50%", bottom: "28px", transform: "translateX(-50%)", maxWidth: "80%" }),
    });
    el.dir = "ltr";
    // Modal dialogs live in the top layer; re-showing the popover puts the caption above them.
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "skinshop-profile-")), {
  viewport: SIZE, deviceScaleFactor: 1, colorScheme: "light", locale: "en-US",
  recordVideo: { dir: OUT, size: SIZE },
});
await context.addInitScript(captionScript);
const page = context.pages()[0] ?? (await context.newPage());
const wait = (ms) => page.waitForTimeout(ms);
const T0 = Date.now();
const cap = (t, pos) => { console.log(((Date.now() - T0) / 1000).toFixed(1), t.slice(0, 60)); return page.evaluate(([x, p]) => window.__cap(x, p), [t, pos]); };
const glide = async (y, steps = 25) => { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(30); } };
const setLanguage = async (code) => {
  await page.selectOption("#language", code);
  await page.waitForFunction((c) => document.documentElement.lang === c, code);
};

// 1. Storefront in French (the default)
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForFunction(() => document.documentElement.lang === "fr" && document.querySelectorAll("#catalog .product").length >= 3
  && [...document.querySelectorAll("#catalog img")].every((i) => i.complete && i.naturalWidth > 0));
await cap("SkinShop: a Tunisian beauty storefront. French is the default, prices are in dinars (TND).");
await wait(3000);
await glide(420);
await cap("Demo products with brand, type and how long sourcing takes.");
await wait(3000);
await page.mouse.wheel(0, -600);

// 2. Arabic (right-to-left), then English
await setLanguage("ar");
await page.waitForFunction(() => document.documentElement.dir === "rtl");
await cap("Switch to Arabic and the whole page flips to right-to-left.");
await wait(3000);
await setLanguage("en");
await page.waitForFunction(() => document.documentElement.dir === "ltr");
await cap("English is one click away too.");
await wait(2000);

// 3. Add to bag, with quantities
const cards = page.locator("#catalog .product");
await cards.nth(0).evaluate((el) => el.scrollIntoView({ block: "start" }));
await cards.nth(0).locator('[data-quantity-action="increase"]').click();
await cap("Pick a quantity, then add to bag.", "bottom");
await wait(1000);
await cards.nth(0).locator("[data-add-product]").click();
await page.waitForFunction(() => document.querySelector("#bag-count")?.textContent === "2");
await cards.nth(1).locator("[data-add-product]").click();
await page.waitForFunction(() => document.querySelector("#bag-count")?.textContent === "3");
await wait(1000);
await page.click("#open-bag");
await page.locator("#bag-dialog[open]").waitFor();
await cap("The bag keeps each line's quantity. Plus and minus change it.", "left");
await wait(2500);

// 4. Checkout quote: delivery fee, free-delivery threshold, cash on delivery
await page.click("#quote");
await page.waitForFunction(() => /\S/.test(document.querySelector("#bag-summary-status")?.textContent ?? ""));
await cap("Delivery is a flat 8.000 TND per order, added to the total.", "left");
await wait(3500);
const plus = page.locator('#cart [data-quantity-action="increase"]');
await plus.nth(1).click(); await wait(400);
await plus.nth(1).click();
await page.waitForFunction(() => document.querySelector("#bag-count")?.textContent === "5");
await cap("From 100.000 TND of products, delivery is free.", "left");
await wait(1000);
await page.click("#quote");
await page.waitForFunction(() => /^0[,.]000/.test(document.querySelector("#bag-delivery")?.textContent?.trim() ?? "") || /free|gratuit/i.test(document.querySelector("#bag-delivery")?.textContent ?? ""));
await wait(3000);
await page.click("#continue-checkout");
await page.locator("#checkout-dialog[open]").waitFor();
await page.fill("#checkout-first-name", "Amel");
await page.fill("#checkout-last-name", "Demo");
await page.fill("#checkout-email", "demo.guest@example.invalid");
await page.fill("#checkout-phone", "+216 20 123 456");
await page.fill("#checkout-address", "12 demo street (synthetic data)");
await page.fill("#checkout-city", "Tunis");
await cap("");
await wait(1500);
await page.click("#checkout-review");
await page.locator("#checkout-review-section").waitFor({ state: "visible" });
await page.locator(".checkout-payment").scrollIntoViewIfNeeded();
await cap("Payment is cash on delivery only. This is a pilot: no online payments.");
await wait(3500);
await page.click("#close-checkout");
await page.locator("#checkout-dialog[open]").waitFor({ state: "detached" });
if (await page.locator("#bag-dialog[open]").count()) await page.click("#close-bag");

// 5. Account with reward points (briefly)
await page.click("#open-account");
await page.fill("#account-email", demo.email);
await page.fill("#account-password", demo.password);
await page.click("#account-submit");
await page.locator("#account-member-content").waitFor({ state: "visible" });
await page.locator("#wallet-title").scrollIntoViewIfNeeded();
await cap("A member account keeps order history and reward points, earned after delivery and payment.");
await wait(4000);
await page.click("#account-logout");
await page.click("#close-account").catch(() => {});

// 6. Admin: login, orders, sourcing and refunds
await page.goto(BASE + "/admin/", { waitUntil: "networkidle" });
await page.selectOption("#admin-language", "en");
await page.fill("#login-email", local.adminEmail);
await cap("Staff sign in to a separate admin area.");
await page.fill("#login-password", local.adminPassword); // masked field; the value is never revealed
await wait(1500);
await page.click("#login-button");
await page.locator("#workspace").waitFor({ state: "visible" });
await page.click('[data-view="orders"]');
await page.locator("#content .row-action").first().waitFor();
await cap("The orders list: customer, total, status and payment state. Cash is collected on delivery.");
await wait(3500);
await page.locator("#content .row-action").first().click();
await page.locator("#fulfillment-dialog[open]").waitFor();
await page.locator("#fulfillment-content select").first().waitFor();
await cap("One order's sourcing and refund panel: staff track each item and record refunds made outside the site.");
await wait(2500);
await page.locator("#fulfillment-content").evaluate((el) => el.scrollBy({ top: 330, behavior: "smooth" }));
await wait(3500);

// 7. End card
await page.evaluate(() => {
  const card = document.createElement("div");
  Object.assign(card.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", margin: "0", border: "0", maxWidth: "none", zIndex: 2147483646, background: "#16110f", color: "#fff", display: "flex",
    alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 80px", font: "600 34px/1.4 system-ui, sans-serif" });
  card.textContent = "SkinShop · ASP.NET Core, TypeScript, PostgreSQL, Docker · local demo with synthetic data";
  card.popover = "manual"; document.body.appendChild(card); card.showPopover();
  window.__cap("");
});
await wait(3000);

await context.close();
const file = readdirSync(OUT).find((f) => f.endsWith(".webm") && f !== "raw.webm");
renameSync(join(OUT, file), join(OUT, "raw.webm"));
console.log(join(OUT, "raw.webm"));
