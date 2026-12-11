// Phone-format story recorder for potato-quality-inspection (synthetic demo data only).
// Needs the app running: in the repo, `python scripts/create_demo_data.py && streamlit run src/app.py --server.port 8601`
// Usage: node scripts/story/potato-quality-inspection.mjs [outDir] [baseUrl] [demoCsv]
import { startStory } from "../record-mobile-lib.mjs";

const OUT = process.argv[2] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/story/potato-quality-inspection";
const BASE = process.argv[3] ?? "http://localhost:8601";
const CSV = process.argv[4] ?? "/private/tmp/claude-501/s/875461159900/scratchpad/potato-repo/demo_data/synthetic_qc.csv";
const r = await startStory(OUT, { colorScheme: "light" });
const { page, wait, chapter, tap } = r;
// touch-style smooth scroll (mouse wheel does not scroll reliably in the mobile emulation)
const scroll = async (dy, ms = 1200) => { const n = Math.round(ms / 30); for (let i = 0; i < n; i++) { await page.evaluate((d) => window.scrollBy(0, d), dy / n); await wait(ms / n); } };

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Potato Batch Quality Intelligence" }).waitFor();
// the folder field of the last tab defaults to a private local path: set a neutral value before anything is shown
await page.getByLabel("Digital Defects Reports folder").evaluate((el) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "demo_reports");
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true }));
  el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
});
await wait(1500);
await page.addStyleTag({ content: '[data-testid="stToolbar"],[data-testid="stDecoration"],[data-testid="stStatusWidget"]{display:none!important}' });
await wait(1500);

// 1 landing
chapter("The defect report");
await wait(3500);
await scroll(260, 1200);
await wait(3500);

// 2 demo mode, pick batch
chapter("Open the demo batch");
await tap(page.getByText("Use synthetic demo files"));
await page.getByText("Synthetic batch").first().waitFor();
await wait(2500);
await scroll(200, 1000);
await wait(2000);

// 3 metadata
chapter("Reading the PDF");
await page.getByRole("heading", { name: "Extracted PDF Metadata" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await wait(3500);
await scroll(150, 1000);
await wait(3000);

// 4 verdict batch 1042
chapter("Rated Good");
await page.getByRole("heading", { name: "Quality Assessment" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await wait(7500);

// 5 matched record
chapter("The matched batch");
await page.getByRole("heading", { name: "Matched Batch Record" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await wait(3500);
await scroll(200, 1200);
await wait(3500);

// 6 batch 1044 poor
chapter("A worse batch");
await page.evaluate(() => window.scrollTo({ top: 0 }));
await wait(1200);
await page.getByText("Synthetic batch").first().scrollIntoViewIfNeeded();
await tap(page.locator('[data-testid="stSelectbox"]').first());
await wait(1200);
await tap(page.getByRole("option", { name: "1044" }));
await wait(2500);
await page.getByRole("heading", { name: "Quality Assessment" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
await wait(5000);

// 7 other tabs
chapter("Farms and images");
await page.evaluate(() => window.scrollTo({ top: 0 }));
await wait(1000);
await tap(page.getByRole("tab", { name: "Farm Appearance Analysis" }));
await wait(2500);
await page.locator('[data-testid="stFileUploaderDropzoneInput"]').last().setInputFiles(CSV);
await wait(3000);
await page.getByRole("heading", { name: "Farm Summary" }).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "smooth" }));
await wait(3000);
await page.getByRole("heading", { name: "Farm-Level Explanation Paragraphs" }).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "smooth" }));
await wait(3500);
await page.evaluate(() => window.scrollTo({ top: 0 }));
await wait(800);
await tap(page.getByRole("tab", { name: "Defect Image Classifier" }));
await wait(3000);

await r.finish();
