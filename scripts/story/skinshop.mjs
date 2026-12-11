// Phone-format story for SkinShop (local demo, synthetic data). Needs the app on http://127.0.0.1:5080 (scripts/start.sh in the skinshop repo).
// Usage: node scripts/story/skinshop.mjs [outDir] [skinshopRepo]
import { startStory } from "../record-mobile-lib.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/skinshop";
const REPO = process.argv[3] ?? "/Users/ismailgargouri/Desktop/skinshop";
const BASE = "http://127.0.0.1:5080";
const local = JSON.parse(readFileSync(join(REPO, ".tooling/local-development.json"), "utf8"));

const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll, type } = r;
const setLanguage = async (sel, code) => { await page.selectOption(sel, code); await page.waitForFunction((c) => document.documentElement.lang === c, code); await wait(600); };
const ready = () => page.waitForFunction(() => document.querySelectorAll("#catalog .product").length >= 3 && [...document.querySelectorAll("#catalog img")].every((i) => i.complete && i.naturalWidth > 0));

await page.goto(BASE + "/", { waitUntil: "networkidle" });
await ready();

// 1. First look, in French
chapter("Opening the shop");
await wait(2500);
await scroll(500, 1300); await wait(1800);
await scroll(-500, 1000); await wait(1000);

// 2. Arabic
chapter("Switching to Arabic");
await setLanguage("#language", "ar");
await page.waitForFunction(() => document.documentElement.dir === "rtl");
await wait(2500);
await scroll(450, 1300); await wait(2200);
await scroll(450, 1300); await wait(2200);

// 3. Browse the catalogue (English for readability)
chapter("Browsing the catalogue");
await scroll(-900, 900);
await setLanguage("#language", "en");
await wait(1500);
await page.locator("#catalog").scrollIntoViewIfNeeded();
await page.evaluate(() => document.querySelector("#catalog-heading").scrollIntoView({ block: "start" }));
await wait(2000);
await scroll(380, 1200); await wait(2200);
await scroll(380, 1200); await wait(2200);

// 4. Fill the bag
chapter("Filling the bag");
const cards = page.locator("#catalog .product");
await cards.nth(0).evaluate((el) => el.scrollIntoView({ block: "center" }));
await wait(1500);
await tap(cards.nth(0).locator('[data-quantity-action="increase"]'));
await wait(900);
await tap(cards.nth(0).locator("[data-add-product]"));
await page.waitForFunction(() => document.querySelector("#bag-count")?.textContent === "2");
await wait(1500);
await cards.nth(1).evaluate((el) => el.scrollIntoView({ block: "center" }));
await wait(1200);
await tap(cards.nth(1).locator("[data-add-product]"));
await page.waitForFunction(() => document.querySelector("#bag-count")?.textContent === "3");
await wait(1500);
await page.evaluate(() => window.scrollTo(0, 0)); await wait(1000);
await tap(page.locator("#open-bag"));
await page.locator("#bag-dialog[open]").waitFor();
await wait(2500);

// 5. Delivery cost
chapter("Seeing the delivery cost");
await tap(page.locator("#quote"));
await page.waitForFunction(() => /\S/.test(document.querySelector("#bag-summary-status")?.textContent ?? "") && !document.querySelector("#quote")?.disabled, null, { timeout: 120000 });
await page.locator("#bag-delivery").scrollIntoViewIfNeeded();
await wait(3500);
await scroll(250, 900); await wait(2500);

// 6. Checkout details
chapter("Delivery details");
await tap(page.locator("#continue-checkout"));
await page.locator("#checkout-dialog[open]").waitFor();
await wait(1500);
await type(page.locator("#checkout-first-name"), "Amel"); await wait(300);
await type(page.locator("#checkout-last-name"), "Demo"); await wait(300);
await type(page.locator("#checkout-email"), "demo.guest@example.invalid", 50); await wait(300);
await type(page.locator("#checkout-phone"), "+216 20 123 456", 60); await wait(300);
await type(page.locator("#checkout-address"), "12 demo street", 60); await wait(300);
await type(page.locator("#checkout-city"), "Tunis", 90);
await wait(1200);
await tap(page.locator("#checkout-review"));
await page.locator("#checkout-review-section").waitFor({ state: "visible" });
await wait(1500);

// 7. Cash on delivery and confirm
chapter("Cash on delivery");
await page.locator(".checkout-payment").scrollIntoViewIfNeeded();
await wait(3000);
await tap(page.locator("#confirm-order"));
await page.locator("#checkout-confirmation").waitFor({ state: "visible" });
await wait(3500);
await scroll(300, 900); await wait(2500);

// 8. Staff admin
chapter("Staff see the order");
console.log("goto admin");
await page.goto(BASE + "/admin/", { waitUntil: "networkidle" });
console.log("admin loaded");
await page.selectOption("#admin-language", "en"); await wait(1500);
await type(page.locator("#login-email"), local.adminEmail, 50);
await tap(page.locator("#login-password"), { after: 300 });
await page.locator("#login-password").pressSequentially(local.adminPassword, { delay: 15 }); // masked field
await wait(1000);
console.log("login");
await tap(page.locator("#login-button"));
await page.locator("#workspace").waitFor({ state: "visible" });
await wait(2000);
await tap(page.locator('[data-view="orders"]'));
await page.locator("#content .row-action").first().waitFor();
await wait(3000);
await scroll(300, 900); await wait(2500);
console.log("finish");
await r.finish();
