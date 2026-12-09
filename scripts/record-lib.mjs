// Shared helpers for the record-*.mjs walkthrough scripts (same caption bar as the earlier recorders).
import { chromium } from "playwright";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

export const SIZE = { width: 1280, height: 720 };

export const captionScript = () => {
  window.__cap = (text) => {
    let el = document.getElementById("__cap");
    if (!el) {
      el = document.createElement("div");
      el.id = "__cap";
      Object.assign(el.style, {
        position: "fixed", left: window.__capLeft ?? "50%", bottom: "28px", transform: "translateX(-50%)",
        maxWidth: window.__capMax ?? "80%", padding: "14px 22px", borderRadius: "14px", zIndex: 2147483647,
        background: "rgba(17,17,17,0.88)", color: "#fff", font: "600 22px/1.35 system-ui, sans-serif",
        textAlign: "center", boxShadow: "0 6px 24px rgba(0,0,0,0.25)", transition: "opacity .3s",
        pointerEvents: "none", margin: "0", border: "0", inset: `auto auto 28px ${window.__capLeft ?? "50%"}`,
      });
      el.popover = "manual";
      (document.body ?? document.documentElement).appendChild(el);
    }
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
    el.style.opacity = text ? "1" : "0";
    if (text) el.textContent = text;
  };
};

// Starts a recorded browser context. Call finish() at the end; it writes <out>/raw.webm.
// capLeft/capMax move the caption bar (e.g. clear of a right-hand sidebar).
export async function startRecording(out, { colorScheme = "light", capLeft, capMax } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: SIZE, deviceScaleFactor: 1, colorScheme, locale: "en-US",
    recordVideo: { dir: out, size: SIZE },
  });
  if (capLeft) await context.addInitScript(([l, m]) => { window.__capLeft = l; window.__capMax = m; }, [capLeft, capMax ?? "60%"]);
  await context.addInitScript(captionScript);
  const page = await context.newPage();
  const T0 = Date.now();
  const wait = (ms) => page.waitForTimeout(ms);
  const cap = (t) => { console.log(((Date.now() - T0) / 1000).toFixed(1), t.slice(0, 60)); return page.evaluate((x) => window.__cap(x), t); };
  const glide = async (y, steps = 40) => { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, y / steps); await wait(25); } };
  const finish = async () => {
    const file = await page.video().path();
    await context.close();
    await browser.close();
    renameSync(file, join(out, "raw.webm"));
    console.log(join(out, "raw.webm"), "-> ffmpeg -i raw.webm -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart <slug>.mp4");
  };
  return { page, wait, cap, glide, finish, context };
}
