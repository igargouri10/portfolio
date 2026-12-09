// Records a ~45 s captioned walkthrough of Elmakina on its live site. Two players are driven from two separate browser contexts;
// only the host's screen is recorded. Player names are generic (Alex, Sam); no accounts or personal data are involved.
// Usage: node scripts/record-elmakina.mjs [outDir] [baseUrl]
import { chromium } from "playwright";
import { startRecording, SIZE } from "./record-lib.mjs";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "https://elmakina-live.onrender.com";

// The free Render instance sleeps; wake it up before recording starts.
for (let i = 0; i < 12; i++) {
  try { const r = await fetch(BASE, { signal: AbortSignal.timeout(30000) }); if (r.ok) break; } catch { /* still waking */ }
}

const { page: host, wait, cap, finish } = await startRecording(OUT);
const otherBrowser = await chromium.launch();
const other = await (await otherBrowser.newContext({ viewport: SIZE })).newPage();
const top = () => host.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
const type = async (page, sel, text) => { await page.locator(sel).click(); await page.keyboard.type(text, { delay: 90 }); };

await host.goto(BASE, { waitUntil: "networkidle" });
await host.getByRole("heading", { name: /TRUST NOBODY/ }).waitFor();
await cap("Elmakina: a real-time multiplayer bluffing card game, running live on the web.");
await wait(3500);

await type(host, "#myname", "Alex");
await cap("Enter a name and create a private room.");
await wait(800);
await host.getByRole("button", { name: "Create room" }).click();
await host.locator(".code").waitFor();
const code = (await host.locator(".code").innerText()).trim();
await cap("The room gets a short code and an invite link to share with friends.");
await wait(3000);

await other.goto(BASE, { waitUntil: "networkidle" });
await other.fill("#myname", "Sam");
await other.fill("#roomcode", code);
await other.getByRole("button", { name: "Join room" }).click();
await other.locator(".code").waitFor();
await host.getByText("Sam").first().waitFor();
await cap("A second player joins from a different browser. Both screens update at once, over WebSockets.");
await wait(3500);

await other.fill("#chat-input", "Hi! Ready when you are.");
await other.getByRole("button", { name: "Send" }).click();
await host.getByText("Ready when you are").waitFor();
await host.locator("#chat-input").scrollIntoViewIfNeeded();
await cap("The room has live chat.");
await wait(1200);
await type(host, "#chat-input", "Good luck!");
await host.keyboard.press("Enter");
await wait(2200);

await top();
await host.getByRole("button", { name: /Roll dice/ }).scrollIntoViewIfNeeded();
await cap("The host starts the game. Dice decide who plays first.");
await wait(1500);
await host.getByRole("button", { name: /Roll dice/ }).click();
await host.getByText(/Dice results/).waitFor();
await host.evaluate(() => document.getElementById("controls").scrollIntoView({ block: "center", behavior: "smooth" }));
await wait(4000);
await host.getByRole("button", { name: "Ready to play" }).click();
await other.getByRole("button", { name: "Ready to play" }).click();
await host.locator("#controls").getByText(/turn|Waiting for the next move/).first().waitFor();
await top();
await wait(800);
await cap("Each player sees only their own cards. The server keeps the deck and everyone else's hands hidden.");
await host.locator(".hand").first().hover().catch(() => {});
await wait(5000);

// Play one real round: whoever starts takes income, the other claims Thief (steals 2 coins), and the claim is allowed.
const isMyTurn = async (p) => (await p.locator("#controls").innerText()).includes("your turn");
const [firstP, secondP] = (await isMyTurn(host)) ? [host, other] : [other, host];
await cap("Turns are server-checked: take coins, or claim a role card to use its power.");
await firstP.getByRole("button", { name: "+1 income" }).click();
await wait(2500);
await secondP.getByRole("button", { name: "Thief", exact: true }).waitFor();
await secondP.getByRole("button", { name: "Thief", exact: true }).click();
await wait(1000);
await cap("Claiming Thief to steal 2 coins could be a bluff. The other player may challenge it or let it pass.");
await (secondP === host ? other : host).getByRole("button", { name: /Allow/ }).waitFor();
await wait(3000);
await (secondP === host ? other : host).getByRole("button", { name: /Allow/ }).click();
await wait(1500);
await host.evaluate(() => document.querySelector(".log")?.scrollIntoView({ block: "center", behavior: "smooth" }));
await cap("Every move is written to a shared game log.");
await wait(4000);

await cap("elmakina-live.onrender.com · Python, FastAPI, WebSockets · live site, no install");
await wait(3000);
await otherBrowser.close();
await finish();
