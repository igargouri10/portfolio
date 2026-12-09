// Records a ~45 s captioned walkthrough of und-curricular-analytics (public degree-plan data bundled in the repo).
// Usage: node scripts/record-und-curricular.mjs [outDir] [baseUrl]
// Needs: `node scripts/serve.mjs` in the und-curricular-analytics repo (serves http://127.0.0.1:4173).
import { startRecording } from "./record-lib.mjs";

const OUT = process.argv[2] ?? "walkthrough-out";
const BASE = process.argv[3] ?? "http://127.0.0.1:4173";
const { page, wait, cap, finish } = await startRecording(OUT, { capLeft: "36%", capMax: "64%" });

const hover = async (code) => {
  const box = await page.getByRole("button", { name: code }).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 12, { steps: 18 });
};
const viewport = page.locator("#graph-viewport");

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Select a degree program" }).waitFor();
await cap("UND Curricular Analytics: an interactive map of university degree plans.");
await wait(3500);

await cap("Pick a college, department and degree level, then a program.");
await page.selectOption("#college-select", { label: "College of Engineering and Mines" });
await wait(900);
await page.selectOption("#department-select", { label: "School of Electrical Engineering & Computer Science" });
await wait(900);
await page.selectOption("#degree-level-select", { label: "Bachelor of Science" });
await wait(900);
await page.selectOption("#program-select", { label: "Computer Science BS" });
await page.getByRole("button", { name: "CSCI 161" }).first().waitFor();
await wait(2500);

await cap("Each column is a semester. Each circle is a course; lines are prerequisites.");
await wait(4500);

await cap("Hover a course to see what it requires (red) and what it blocks (blue).");
await hover("CSCI 363");
await wait(4500);

await hover("CSCI 161");
await cap("An early course like CSCI 161 sits behind many later ones.");
await wait(4000);

await page.mouse.move(640, 300, { steps: 10 });
await cap("The green line is the longest prerequisite chain in the plan.");
await wait(3500);

await cap("Scroll across to the later semesters.");
await viewport.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "smooth" }));
await wait(4000);
await cap("Credits, courses, terms and the longest path are summarised in the side panel.");
await wait(3500);

await page.evaluate(() => document.querySelector("#longest-path")?.scrollIntoView({ block: "center", behavior: "smooth" }));
await wait(500);
await cap("The side panel lists the longest chain, course by course.");
await wait(3500);

await cap("und-curricular-analytics · JavaScript, JSON data model · UND degree plans");
await wait(3000);
await finish();
