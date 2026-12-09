# Portfolio road and desks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one-page portfolio with a road home page (`/`) that forks into three role sites (`/data-analyst`, `/data-engineer`, `/football-data`). Each role site is a daylight 3D desk where every project is a case and its walkthrough plays on the screen, with a plain list view one click away.

**Architecture:** One data module (`site/data.mjs`) holds every project, role, link and skill. A Node generator (`scripts/build-pages.mjs`) writes one real HTML file per path from two templates. Each file contains the full list view as static HTML, plus that role's title, meta and preview tags, and no link to another role or to `/`. Generated files are committed, because Vercel serves the repo as static files with no build step. Client modules add the top bar behaviour, the sheets and the 3D scenes (three.js, vendored). Phones, `prefers-reduced-motion` and no-WebGL keep the list view.

**Tech Stack:** Static HTML/CSS, ES modules, three.js r160+ (vendored from npm, pinned), Inter (vendored from `@fontsource/inter`), Node 20 (`node:test`), Playwright + `@axe-core/playwright`, GitHub Actions, Vercel (`vercel.json` redirects).

**Spec:** `docs/superpowers/specs/2026-12-09-portfolio-desk-design.md`

## Global Constraints

- $0. No new Vercel project, no paid assets, nothing copied from the uberdesigner templates (ideas only).
- Monochrome only: `#09090A #19191C #202023 #4C4C50 #8A8A8E #DCDAD6 #F2F1EE` and `#FFFFFF`. No hue except inside videos.
- Inter only, served from the site. three.js served from the site; no CDN at runtime.
- Paths: `/`, `/data-analyst`, `/data-engineer`, `/football-data`. A role page has no link to `/`, to another role path, or a role switcher. Its name mark links to `#top`.
- `?role=analyst` → `/data-analyst`, `?role=engineer` → `/data-engineer`, `?role=software` → `/` (permanent: false).
- Shared links: LinkedIn `https://www.linkedin.com/in/ismail-gargouri/`, YouTube `https://www.youtube.com/@ismail.gargouri`, GitHub `https://github.com/igargouri10`, paper `https://arxiv.org/abs/2605.20500`.
- Status line, verbatim on every role page: "Open to relocation. Available February 2027; F-1 OPT, eligible for the 24-month STEM OPT extension."
- Resumes: `resumes/Ismail_Gargouri_Resume_Data_Analyst_BI.pdf`, `resumes/Ismail_Gargouri_Resume_Data_Engineer.pdf`, `resumes/Ismail_Gargouri_Resume_Football_Data.pdf`. The build fails if one is missing; never a placeholder.
- The top bar and the "Get CV" link are in the static HTML, visible before any script runs.
- 3D assets (models, textures; not videos) under 3 MB total. Each page interactive within 3 s on a mid laptop. A video loads only when its case is picked.
- Keyboard first: ← → browse, Enter plays, Esc ejects. Text alternative for every canvas. `prefers-reduced-motion` gets the list view and no camera moves.
- Never push to `main`; branch `desk-redesign` + PR. Merge only with the user's OK.

## Review Focus

1. **Phone widths (≤ 720 px):** a recruiter on a phone gets the list view with CV, links and every project readable; no horizontal scroll. Owned by Task 3 (`list view on a 390 px viewport` check).
2. **Video playback rules:** browsers block unmuted autoplay. A picked case plays muted, with `playsinline` and a visible unmute control; a play failure falls back to the poster and a play button. Owned by Task 4 (`picked case plays or shows play button`).
3. **No WebGL, or a WebGL context that's lost mid-visit:** the list view shows, and a lost context switches to it instead of a frozen canvas. Owned by Task 3 (stubbed `getContext`) and Task 4 (`webglcontextlost` handler test).
4. **Slow network:** the top bar, Get CV and the list toggle work before three.js arrives. Owned by Task 3 (`static chrome works with scripts blocked`).
5. **Isolation:** no generated role page contains an `href` to `/`, to another role path, or the strings of the other role titles in links. Owned by Task 2 (`isolation` test).

---

### Task 1: Tooling, vendored assets and the data module

**Files:**
- Create: `package.json`, `.gitignore` additions (`node_modules/`, `test-results/`)
- Create: `vendor/three.module.min.js`, `vendor/inter/` (Inter 400/600/700 woff2 + `LICENSE`), `scripts/vendor.mjs`
- Create: `site/data.mjs`
- Test: `tests/data.test.mjs`

**Interfaces:**
- Produces: `site/data.mjs` exports
  - `PROJECTS: Record<ProjectId, { title, repo?, live?, paper?, video?, poster?, text, results?, stack: string[] }>` with ids `kitchen elt lifestyle wardrobe dam3a skinshop potato curriculum youtube gradcam elmakina` (text and stack copied from today's `index.html`; `stack` becomes an array).
  - `ROLES: Record<'data-analyst'|'data-engineer'|'football-data', { title, lede, resume, order: ProjectId[], skills: {group: string, items: string[]}[], extra?: string }>`
  - `LINKS = { linkedin, youtube, github, paper }`, `STATUS: string`, `PAPERS: {title, venue, href?}[]`
- `order` is the full case order for that role (lead first).

- [ ] **Step 1: Write the failing tests** in `tests/data.test.mjs` (`node:test` + `node:assert/strict`):
  - `every role orders every project exactly once`: for each role, `[...order].sort()` deep-equals `Object.keys(PROJECTS).sort()`.
  - `lead projects match the spec`: `ROLES['data-analyst'].order[0] === 'kitchen'`, `ROLES['data-engineer'].order[0] === 'kitchen'`, `ROLES['football-data'].order[0] === 'elt'`.
  - `next projects match the spec`: analyst `order.slice(1,5)` = `['potato','elt','curriculum','lifestyle']`; engineer `order.slice(1,5)` = `['elt','youtube','potato','lifestyle']`; football `order.slice(1,4)` = `['dam3a','kitchen','youtube']`.
  - `video projects point at existing files`: for each project with `video`, `fs.existsSync(video) && fs.existsSync(poster)`.
  - `resume files exist`: each `ROLES[r].resume` exists on disk.
  - `links are the spec's`: `LINKS.linkedin === 'https://www.linkedin.com/in/ismail-gargouri/'`, `LINKS.youtube === 'https://www.youtube.com/@ismail.gargouri'`.
  - `monochrome`: `site/palette.mjs` exports `PALETTE` equal to the eight Global Constraints values.
- [ ] **Step 2: Run** `node --test tests/` → FAIL (`Cannot find module`).
- [ ] **Step 3: Add `package.json`** (`"type": "module"`, scripts `test: node --test tests/`, `build: node scripts/build-pages.mjs`, `vendor: node scripts/vendor.mjs`, `check: node scripts/check-site.mjs`; devDependencies `three` (exact, ≥0.160), `@fontsource/inter` (exact), `playwright`, `@axe-core/playwright`). `scripts/vendor.mjs` copies `node_modules/three/build/three.module.min.js` and the three Inter woff2 weights + licence into `vendor/`. Run `npm install && npm run vendor`.
- [ ] **Step 4: Copy the resumes**: add `scripts/sync-resumes.sh` (copies the three named PDFs from `~/Desktop` into `resumes/`, exits non-zero naming any missing file) and run it.
- [ ] **Step 5: Write `site/data.mjs` and `site/palette.mjs`** from the spec §7–8 and the three resumes (skills groups as in spec §8; football `extra` names the thesis and the 19-video series).
- [ ] **Step 6: Run** `npm test` → PASS.
- [ ] **Step 7: Commit** `git add package.json package-lock.json .gitignore vendor scripts/vendor.mjs scripts/sync-resumes.sh resumes site tests && git commit -m "Add the site data module, vendored three.js and Inter, and the resumes"`

### Task 2: Page generator, static list view and redirects

**Files:**
- Create: `templates/role.html`, `templates/road.html`, `scripts/build-pages.mjs`, `css/site.css`, `vercel.json`
- Generated (committed): `index.html` (road), `data-analyst/index.html`, `data-engineer/index.html`, `football-data/index.html`, `og/<role>.png` (preview images, see Step 4)
- Test: `tests/pages.test.mjs`

**Interfaces:**
- Consumes: `site/data.mjs` (Task 1).
- Produces: `buildPages({ root }): Promise<string[]>` in `scripts/build-pages.mjs` (returns written paths; also runnable as `npm run build`). Role pages carry this DOM contract for Tasks 3–5:
  - `<header class="topbar" id="top">` with `a.mark[href="#top"]`, role title, nav buttons `[data-sheet="projects|papers|skills"]`, `button#view-toggle`, icon links (LinkedIn, YouTube, GitHub, `rel="me noopener"`), `a.key#cv[href="/resumes/…pdf"][download]`.
  - `<main id="list">`: lede, status, `section#projects > article.project[data-id]` (poster `<img>` or none, title, text, results, stack chips, links), `section#papers`, `section#skills`, `footer#contact`.
  - `<div id="stage" hidden>` for the canvas; `<script type="module" src="/js/role.js" data-role="…">`.
  - Road page: three `a.road[href="/data-analyst|/data-engineer|/football-data"]` in `nav#roads`, `<div id="stage" hidden>`, `<script type="module" src="/js/road.js">`.

- [ ] **Step 1: Write the failing tests** in `tests/pages.test.mjs` (run `buildPages` into a temp dir):
  - `writes four pages`: returns the four paths.
  - `isolation`: for each role page, no `href` equals `/`, `/index.html`, or any other role path, and the page contains no other role's title.
  - `own title and preview`: `<title>` contains the role title; `og:title`, `og:description`, `og:image` present and role-specific.
  - `static chrome`: each role page has `a#cv` pointing at that role's resume and the three icon links.
  - `every project listed in order`: `article.project` `data-id`s equal `ROLES[r].order`.
  - `road links`: the road page has exactly the three role links.
  - `committed output is fresh`: building into a temp dir gives byte-identical files to the committed ones.
  - `missing resume fails`: with a role's resume path pointed at a missing file, `buildPages` rejects naming the file.
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** the templates (plain string templates with `{{…}}` slots, escaped), `css/site.css` (Ferro paper palette, Inter, top bar as a glass pill: `backdrop-filter: blur(14px)`, 1px top rim `#FFFFFF` at 70%; one white key per screen; small uppercase captions with `letter-spacing: .08em`; tabular numbers; list layout one column ≤ 720 px) and `buildPages`.
- [ ] **Step 4: Preview images:** `scripts/build-og.mjs` renders `og/<role>.png` (1200×630, name + role title on the daylight palette) with Playwright from a small HTML card; run once and commit the PNGs.
- [ ] **Step 5: `vercel.json`:** three `redirects` with `"source": "/"`, `"has": [{"type":"query","key":"role","value":"analyst|engineer|software"}]`, destinations per Global Constraints, `"permanent": false`; `cleanUrls: true`.
- [ ] **Step 6: Run** `npm run build && npm test` → PASS.
- [ ] **Step 7: Commit** generated pages, templates, css, `og/`, `vercel.json`, tests: `git commit -m "Generate the road page and three role pages with a static list view"`.

### Task 3: Top bar, sheets, view switching and fallbacks

**Files:**
- Create: `js/role.js`, `js/ui.js`, `js/capability.js`
- Create: `scripts/check-site.mjs` (Playwright against `npx serve`-free static server: `node scripts/serve.mjs` on a free port)
- Create: `scripts/serve.mjs` (tiny static server honouring `cleanUrls` and the `vercel.json` redirects, for tests only)

**Interfaces:**
- Consumes: Task 2 DOM contract.
- Produces:
  - `capability.js`: `wants3D(win = window): boolean` (false if width ≤ 720, `prefers-reduced-motion: reduce`, or no WebGL context); `onContextLost(canvas, fallback: () => void): void`.
  - `ui.js`: `initTopbar(root)`, `openSheet(name: 'projects'|'papers'|'skills')`, `closeSheet()`, `setView('desk'|'list')` (toggles `#stage`/`#list`, saves choice in `sessionStorage['view']`, updates `#view-toggle` label "List view"/"Desk view").
  - `role.js`: reads `data-role`; if `wants3D()` and no saved `'list'`, dynamically `import('./desk.js')` and calls `mountDesk(stage, role)` (Task 4); otherwise stays on the list. A failed import or mount keeps the list and logs one `console.warn` (no error), so Task 3 passes before `desk.js` exists.

- [ ] **Step 1: Write the failing checks** in `scripts/check-site.mjs` (each prints `ok:`/`FAIL:`; non-zero exit on any FAIL):
  - `static chrome works with scripts blocked`: with `javaScriptEnabled: false`, each role page shows `#cv` and every `article.project`.
  - `no WebGL keeps the list`: `getContext` stubbed to return null for webgl; `#list` visible, `#stage` hidden, no console errors.
  - `list view on a 390 px viewport`: `document.documentElement.scrollWidth <= 390`, CV visible.
  - `reduced motion keeps the list`: `reducedMotion: 'reduce'` → list.
  - `sheets open and close by keyboard`: Tab to Skills, Enter opens a `[role=dialog]`, Esc closes and focus returns.
  - `?role= redirects`: `/?role=engineer` lands on `/data-engineer`.
- [ ] **Step 2: Run** `npm run check` → FAIL.
- [ ] **Step 3: Implement** `capability.js`, `ui.js`, `role.js` (sheets are `<dialog>` with the same content as the list sections, cloned; focus trap via `dialog.showModal()`).
- [ ] **Step 4: Run** `npm test && npm run check` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add the top bar, sheets and list/desk switching with fallbacks"`.

### Task 4: The desk scene

**Files:**
- Create: `js/desk.js`, `js/desk-objects.js`
- Modify: `scripts/check-site.mjs` (desk checks)
- Create: `LICENSES.md` (three.js MIT, Inter OFL, any CC0 asset)

**Interfaces:**
- Consumes: `site/data.mjs`, `ui.js` (`setView`, `openSheet`), Task 2 DOM.
- Produces: `mountDesk(stage: HTMLElement, role: RoleId): { pick(id: ProjectId): Promise<void>, eject(): void, dispose(): void }`.
  - Builds in code: desk, window with daylight and soft city shapes, lamp, a beige-grey computer with a screen plane, a stack of cases (one per `ROLES[role].order`, spine text drawn to a canvas texture), a book for Papers.
  - Lead case open on start, its poster on the screen.
  - `pick(id)`: case flies up, opens, disc into drive (≤ 1.2 s total; instant under reduced motion), camera dollies to the screen, `<video muted playsinline preload="none">` of that project becomes a `VideoTexture`; if `play()` rejects, the poster stays with a play button. Projects without video show the poster or a generated "Walkthrough coming" card.
  - The glass info sheet is DOM (`aside#case-sheet`, `aria-live="polite"`) beside the canvas: "Case NN / NN", title, text, results, stack chips, Live site (white key), Code, Paper, Eject.
  - ← → move a focus ring along the case spines; Enter → `pick`; Esc → `eject`. The canvas has `role="img"` and an `aria-label` naming the case on screen.
  - Mouse parallax ±3°, off under reduced motion. `onContextLost` → `setView('list')`.

- [ ] **Step 1: Write the failing checks** (run only when WebGL is available; `REQUIRE_WEBGL=1` makes absence a FAIL):
  - `desk mounts with lead case`: on each role page at 1280×800, canvas `aria-label` names the lead project.
  - `picked case plays or shows play button`: press → then Enter; within 5 s either the video element's `currentTime > 0` or `#case-sheet .play` is visible.
  - `eject returns to the stack`: Esc → sheet closes, label back to the stack.
  - `context loss falls back`: `WEBGL_lose_context.loseContext()` → `#list` visible.
  - `3D assets budget`: sum of transfer sizes for `vendor/three*`, textures and models < 3 MB (videos excluded).
- [ ] **Step 2: Run** `REQUIRE_WEBGL=1 npm run check` → FAIL.
- [ ] **Step 3: Implement** `desk-objects.js` (geometry/material builders, monochrome only) and `desk.js`.
- [ ] **Step 4: Run** `npm test && REQUIRE_WEBGL=1 npm run check` → PASS. Take screenshots of each role page into `test-results/` and look at them.
- [ ] **Step 5: Commit** `git commit -m "Add the daylight desk scene with playable project cases"`.

### Task 5: The road home page

**Files:**
- Create: `js/road.js`
- Modify: `scripts/check-site.mjs`

**Interfaces:**
- Consumes: `capability.js`, Task 2 road DOM (`nav#roads a.road`).
- Produces: `mountRoad(stage): { go(path: string): void, dispose(): void }`. First-person daylight road to a fork; three signposts with the role titles; glass caption "You're here to get to know Ismail Gargouri as a…". Hover or ← ↑ → highlights a sign; click or Enter drives the camera down that branch (≤ 1.5 s) then `location.href = path`. Under reduced motion or without WebGL, `nav#roads` is the page.

- [ ] **Step 1: Write the failing checks**: `road shows three choices` (with and without WebGL); `Enter on the middle sign lands on /data-engineer`; `no-WebGL road links work`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `road.js`.
- [ ] **Step 4: Run** `npm test && REQUIRE_WEBGL=1 npm run check` → PASS; screenshot and look.
- [ ] **Step 5: Commit** `git commit -m "Add the road home page that forks into the three role sites"`.

### Task 6: CI, accessibility, docs and the resume note

**Files:**
- Create: `.github/workflows/ci.yml`, `scripts/axe-check.mjs`
- Modify: `README.md`, `scripts/record-*.mjs` (only the default base URL path if a script records the old `?role=` URL)
- Create: `docs/resume-links-note.md`

- [ ] **Step 1: Write `scripts/axe-check.mjs`**: axe on `/` and the three role pages, desk view and list view; any violation fails.
- [ ] **Step 2: Add CI**: on pull requests, `npm ci`, `npm test`, `npx playwright install --with-deps chromium`, `REQUIRE_WEBGL=1 npm run check`, `node scripts/axe-check.mjs`. Run all locally first → PASS.
- [ ] **Step 3: README**: paths, how to edit `site/data.mjs`, `npm run build`, `scripts/sync-resumes.sh`.
- [ ] **Step 4: `docs/resume-links-note.md`**: a paste-ready note for the user's "Resume builder and job search tool" chat: replace `ismail-gargouri-portfolio.vercel.app` with `ismail-gargouri.vercel.app/data-analyst`, `/data-engineer` and `/football-data` on the matching resume; add `youtube.com/@ismail.gargouri` to the Data Analyst & BI and Data Engineer resumes.
- [ ] **Step 5: Commit** `git commit -m "Add CI, accessibility checks, README and the resume links note"`; push `desk-redesign` and open the PR (do not merge).
