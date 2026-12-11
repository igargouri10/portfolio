// Phone-format story: Alex creates a room, Sam joins, they play one round. Host (Alex) is recorded; Sam is an unrecorded desktop context.
// Usage: node scripts/story/elmakina.mjs [outDir] [baseUrl]
import { chromium } from "playwright";
import { startStory } from "../record-mobile-lib.mjs";

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/elmakina";
const BASE = process.argv[3] ?? "https://elmakina-live.onrender.com";
for (let i = 0; i < 12; i++) { try { const r = await fetch(BASE, { signal: AbortSignal.timeout(30000) }); if (r.ok) break; } catch { /* waking */ } }

const r = await startStory(OUT, { colorScheme: "light" });
const { page: host, wait, chapter, tap, scroll, type } = r;
const otherBrowser = await chromium.launch();
const other = await (await otherBrowser.newContext({ viewport: { width: 1000, height: 800 } })).newPage();
// The frame grabber clips in document coordinates, which paints black bands once the window is scrolled. Scrolling the body instead keeps window.scrollY at 0.
await r.context.addInitScript(() => { addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "html{height:100%;overflow:hidden}body{height:100%;overflow-y:auto;overflow-x:hidden}"; document.head.appendChild(st); }); });
const top = () => host.evaluate(() => document.body.scrollTo({ top: 0, behavior: "smooth" }));
const center = (sel) => host.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: "center", behavior: "smooth" }), sel);

await host.goto(BASE, { waitUntil: "networkidle" });
await host.getByRole("heading", { name: /TRUST NOBODY/ }).waitFor();
await wait(1500);

chapter("The landing page");
await wait(2500);
await scroll(300, 1400);
await wait(1800);
await top();
await wait(1500);

chapter("Create a room");
await type(host.locator("#myname"), "Alex");
await wait(800);
await tap(host.getByRole("button", { name: "Create room" }), { after: 500 });
await host.locator(".code").waitFor();
await wait(500);
await center(".code");
const code = (await host.locator(".code").innerText()).trim();
await wait(3500);

chapter("A friend joins");
await other.goto(BASE, { waitUntil: "networkidle" });
await other.fill("#myname", "Sam");
await other.fill("#roomcode", code);
await other.getByRole("button", { name: "Join room" }).click();
await other.locator(".code").waitFor();
await host.getByText("Sam").first().waitFor();
await wait(3500);
await other.fill("#chat-input", "Hi! Ready when you are.");
await other.getByRole("button", { name: "Send" }).click();
await host.getByText("Ready when you are").waitFor();
await center("#chat-input");
await wait(3000);

chapter("Dice decide the order");
await top();
await wait(800);
await host.getByRole("button", { name: /Roll dice/ }).scrollIntoViewIfNeeded();
await wait(1500);
await tap(host.getByRole("button", { name: /Roll dice/ }), { after: 500 });
await host.getByText(/Dice results/).waitFor();
await center("#controls");
await wait(4500);

chapter("Only my own cards");
await tap(host.getByRole("button", { name: "Ready to play" }), { after: 300 });
await other.getByRole("button", { name: "Ready to play" }).click();
await host.locator("#controls").getByText(/turn|Waiting for the next move/).first().waitFor();
await top();
await wait(2500);
await scroll(250, 1200);
await wait(3500);

chapter("A claim and a bluff");
const isMyTurn = async (p) => (await p.locator("#controls").innerText()).includes("your turn");
const hostFirst = (await host.locator("#controls").innerText()).includes("your turn");
await center("#controls");
await wait(1500);
if (!hostFirst) { await other.getByRole("button", { name: "+1 income" }).click(); await wait(1500); }
const thief = host.locator("#controls").getByRole("button", { name: "Thief", exact: true });
await thief.waitFor();
await wait(1500);
await tap(thief, { after: 800 });
const allow = other.getByRole("button", { name: /Allow/ });
await allow.waitFor();
await wait(3500);
await allow.click();
await wait(2000);

chapter("The shared log");
await center(".log");
await wait(4500);
await scroll(150, 800);
await wait(2500);

await otherBrowser.close();
await r.finish();
