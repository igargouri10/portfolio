// Phone-format story recorder for und-curricular-analytics.
// Needs the repo's own server:  PORT=4174 node scripts/serve.mjs   (inside the und-curricular-analytics repo)
// Usage: node scripts/story/und-curricular-analytics.mjs [outDir] [baseUrl]
import { chromium } from "playwright";
import { startStory } from "../record-mobile-lib.mjs";

// Workaround: a screenshot request that is in flight while the page navigates away from about:blank never returns here,
// which stalls the frame pump. Give every CDP call a 3 s limit so the pump drops that call and carries on.
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const browser = await launch(...a);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...b) => {
    const ctx = await newContext(...b);
    const ncs = ctx.newCDPSession.bind(ctx);
    ctx.newCDPSession = async (pg) => {
      const s = await ncs(pg);
      const send = s.send.bind(s);
      // The lib's screenshot clip is in document coordinates, so a scrolled page came out blank: follow the scroll position.
      s.send = async (m, prm, ...c) => {
        if (m === "Page.captureScreenshot" && prm?.clip) prm = { ...prm, clip: { ...prm.clip, y: await pg.evaluate(() => scrollY).catch(() => 0) } };
        return Promise.race([send(m, prm, ...c), new Promise((_, no) => setTimeout(() => no(new Error("cdp timeout")), 3000))]);
      };
      return s;
    };
    return ctx;
  };
  return browser;
};

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/und-curricular-analytics";
const BASE = process.argv[3] ?? "http://127.0.0.1:4174";
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap, scroll } = r;

// A native <select> popup freezes headless screenshots, so the choice is set directly and a tap ripple is faked at the field.
const pick = async (sel, label) => {
  await page.locator(sel).evaluate((el) => { const b = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent("pointerdown", { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2, bubbles: true })); });
  await wait(500); await page.selectOption(sel, { label }); await wait(1300);
};
const pageTo = (y, ms = 1400) => page.evaluate(async ([y]) => { window.scrollTo({ top: y, behavior: "smooth" }); }, [y]).then(() => wait(ms));
const panTo = (left) => page.locator("#graph-viewport").evaluate((el, l) => el.scrollTo({ left: l, behavior: "smooth" }), left);
const course = (code) => page.getByRole("button", { name: code }).first();

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Select a degree program" }).waitFor();

chapter("Open the app");
await wait(3000);
await pageTo(560, 1500);
await wait(2200);
await pageTo(0, 1500);
await wait(1000);

chapter("Pick a program");
await pick("#college-select", "College of Engineering and Mines");
await pick("#department-select", "School of Electrical Engineering & Computer Science");
await pick("#degree-level-select", "Bachelor of Science");
await pick("#program-select", "Computer Science BS");
await course("CSCI 161").waitFor();
await wait(2500);

chapter("Read the map");
await pageTo(290, 1400);
await wait(2000);
await panTo(300); await wait(2600);
await panTo(620); await wait(2600);
await panTo(1000); await wait(2600);
await panTo(1800); await wait(2600);
await panTo(0); await wait(2200);

chapter("Tap a course");
await tap(course("CSCI 161"), { after: 600 });
await wait(3500);
await panTo(450); await wait(3000);
await tap(course("CSCI 363"), { after: 600 });
await wait(3500);
await panTo(1200); await wait(3000);

chapter("Longest chain");
await pageTo(3000, 2200);
await wait(6000);

chapter("Credit summary");
await page.locator("#sidebar-title").scrollIntoViewIfNeeded();
await pageTo(await page.evaluate(() => document.querySelector("#sidebar-title").getBoundingClientRect().top + scrollY - 20), 2400);
await wait(8000);

await r.finish();
