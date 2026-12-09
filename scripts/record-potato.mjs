// Records a ~45 s captioned walkthrough of potato-quality-inspection using ONLY its synthetic demo data
// (scripts/create_demo_data.py in that repo; no employer data).
// Usage: node scripts/record-potato.mjs [outDir] [baseUrl]
// Needs: python scripts/create_demo_data.py && streamlit run src/app.py --server.port 8601 (in the potato repo).
import { startRecording } from "./record-lib.mjs";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "http://localhost:8601";
const { page, wait, cap, glide, finish } = await startRecording(OUT);

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Potato Batch Quality Intelligence" }).waitFor();
await cap("Potato quality inspection: links a defect-report PDF to its batch record and rates the batch.");
await wait(3200);
await cap("Demo mode with synthetic files. No company data is used.");
await page.getByText("Use synthetic demo files").click();
await page.getByText("Synthetic batch").first().waitFor();
await wait(2800);

const pick = async (batch) => {
  const input = page.locator('[data-testid="stSelectbox"] input').first();
  await input.click();
  await wait(700);
  await page.keyboard.type(batch, { delay: 90 });
  await wait(500);
  await page.keyboard.press("Enter");
  await wait(2200);
};

const showResult = async () => {
  await page.getByRole("heading", { name: "Quality Assessment" }).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "smooth" }));
  await wait(1200);
};
const toTop = async () => { await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" })); await wait(1000); };

await cap("Pick batch 1042. The app reads its PDF, finds the matching QC row and applies its rules.");
await pick("1042");
await showResult();
await wait(3000);
await cap("Result: Good, with the reason shown so a person can check it.");
await wait(3500);

await toTop();
await cap("Batch 1043: more defects, so the rating changes.");
await pick("1043");
await showResult();
await wait(3500);

await toTop();
await cap("Batch 1044: the most defects and the lowest score.");
await pick("1044");
await showResult();
await wait(2000);
await cap("Result: Poor, with the reasons listed. The match is by batch, PO, line and plant.");
await wait(4000);

await toTop();
await page.getByRole("tab", { name: "Farm Appearance Analysis" }).click();
await cap("Other tabs compare farms and classify defect images from uploaded files.");
await wait(2800);

await cap("potato-quality-inspection · Python, pandas, PDF extraction, Streamlit · synthetic demo data");
await wait(3000);
await finish();
