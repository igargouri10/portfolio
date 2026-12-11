// Shared helpers for the phone-format story recorders (scripts/story/<project>.mjs).
// Records the real site in a phone-sized browser (390x844 at 2x, touch), written to <out>/raw.mp4 (780x1688), shows a tap ripple on every touch, and writes the
// story chapters with exact timestamps. No captions are burned in: the reel page draws captions and plays the voice-over.
import { chromium } from "playwright";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
export const VIEW = { width: 390, height: 844 };
export const REC = { width: 780, height: 1688 }; // the screencast is captured at 2x device pixels

const rippleScript = () => {
  addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "@keyframes __rp{0%{opacity:.85;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}.__rp{position:fixed;z-index:2147483647;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(40,40,40,.35);pointer-events:none;animation:__rp .55s ease-out forwards}";
    document.head.appendChild(st);
  });
  const show = (x, y) => { const d = document.createElement("div"); d.className = "__rp"; d.style.left = x + "px"; d.style.top = y + "px"; (document.body || document.documentElement).appendChild(d); setTimeout(() => d.remove(), 650); };
  addEventListener("pointerdown", (e) => show(e.clientX, e.clientY), true);
};

// Usage: const r = await startStory("out/dir", { colorScheme: "light" });
//   await r.chapter("Title of the part");  ...drive the page...   (a chapter lasts until the next chapter() or finish())
//   await r.finish()  -> out/dir/raw.mp4 and out/dir/chapters.json ([{title, start, end}] in seconds)
export async function startStory(out, { colorScheme = "light", locale = "en-US" } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEW, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme, locale,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  });
  await context.addInitScript(rippleScript);
  const page = await context.newPage();
  // Playwright's recordVideo captures CSS pixels (blurry on a phone), and the CDP screencast does too, so frames are taken
  // with Page.captureScreenshot instead: true 2x pixels at about 25 fps, written to disk as they arrive.
  const cdp = await context.newCDPSession(page);
  const framesDir = join(out, "frames");
  mkdirSync(framesDir, { recursive: true });
  const T0 = Date.now(), chapters = [], stamps = [], writes = [];
  let running = true;
  const pump = (async () => {
    let i = 0;
    while (running) {
      const t = Date.now();
      try {
        // clip is in document coordinates: follow the scroll position, and never wait forever on a stalled capture
        const m = await withTimeout(cdp.send("Page.getLayoutMetrics"), 3000);
        const vv = m.cssVisualViewport || { pageX: 0, pageY: 0 };
        const r = await withTimeout(cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88, optimizeForSpeed: true, clip: { x: vv.pageX, y: vv.pageY, width: VIEW.width, height: VIEW.height, scale: 2 } }), 3000);
        const n = i++;
        stamps.push((t - T0) / 1000);
        writes.push(writeFile(join(framesDir, `f${String(n).padStart(6, "0")}.jpg`), Buffer.from(r.data, "base64")));
      } catch { /* page navigating */ }
      const spent = Date.now() - t;
      if (spent < 40) await new Promise((ok) => setTimeout(ok, 40 - spent));
    }
  })();
  const now = () => (Date.now() - T0) / 1000;
  const wait = (ms) => page.waitForTimeout(ms);
  const chapter = (title) => { const t = now(); if (chapters.length) chapters[chapters.length - 1].end = t; chapters.push({ title, start: t, end: null }); console.log(t.toFixed(1), title); };
  const tap = async (target, opts = {}) => { // target: locator or [x, y]
    if (Array.isArray(target)) await page.touchscreen.tap(target[0], target[1]);
    else { await target.first().scrollIntoViewIfNeeded(); const b = await target.first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
    await wait(opts.after ?? 700);
  };
  const scroll = async (dy, ms = 1200) => { const n = Math.max(8, Math.round(ms / 30)); for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await wait(ms / n); } };
  const type = async (locator, text, delay = 90) => { await tap(locator, { after: 300 }); await locator.first().pressSequentially(text, { delay }); };
  const finish = async () => {
    if (chapters.length) chapters[chapters.length - 1].end = now();
    const total = now();
    running = false; await pump; await Promise.all(writes);
    await context.close(); await browser.close();
    // each frame is held until the next one; a constant 25 fps H.264 file comes out
    const list = [];
    stamps.forEach((st, i) => {
      const start = i === 0 ? 0 : st, end = i + 1 < stamps.length ? stamps[i + 1] : total;
      list.push(`file 'frames/f${String(i).padStart(6, "0")}.jpg'`, `duration ${Math.max(0.001, end - start).toFixed(4)}`);
    });
    list.push(`file 'frames/f${String(stamps.length - 1).padStart(6, "0")}.jpg'`);
    writeFileSync(join(out, "frames.txt"), list.join("\n"));
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(out, "frames.txt"), "-vf", "fps=25,format=yuv420p", "-c:v", "libx264", "-crf", "22", "-preset", "medium", "-movflags", "+faststart", join(out, "raw.mp4")]);
    rmSync(framesDir, { recursive: true, force: true });
    writeFileSync(join(out, "chapters.json"), JSON.stringify(chapters.map((c) => ({ ...c, start: +c.start.toFixed(2), end: +c.end.toFixed(2) })), null, 1));
    console.log("wrote", join(out, "raw.mp4"), `(${stamps.length} frames, ${total.toFixed(1)} s)`);
  };
  return { page, wait, chapter, tap, scroll, type, finish, context };
}
