# Portfolio redesign: the road and the desk — design

Status: draft for the user's approval (2026-12-09).

## 1. Intent

Recruiters should enjoy browsing the portfolio and still find what they need fast: who Ismail is, his CV, his projects and how to reach him.

Ismail applies with three resumes, one per job title. A recruiter who gets one resume should land on a site that matches it, and must never be misled into thinking it is a different site. The design and the projects are the same everywhere; the title, the resume and which walkthroughs come first change.

The look fuses two references the user chose:
- **Nightdesk** (navigation): a 3D desk scene with a computer and a stack of cases, one case per project. Picking a case plays the project on the computer's screen.
- **Ferro** (look): strictly monochrome, dark-glass panels with a top-lit rim, one white key per screen for the main action, Inter with small uppercase captions and tabular numbers.

Both are paid templates on uberdesigner.ai. We take the ideas only; nothing is copied from their prompts, code or files.

## 2. Goals, non-goals, anti-goals

**Goals**
- A home page at `ismail-gargouri.vercel.app`: a road that forks into the three job titles.
- Three role sites, each a daylight 3D desk with every project as a case.
- Every walkthrough video plays on the desk's screen, including the Wardrobe Assistant (missing from today's default view).
- The CV, LinkedIn, YouTube and GitHub one click away on every role site.
- A plain list view one click away, and used automatically where 3D isn't a good fit.

**Non-goals**
- A Software engineer site (dropped by the user).
- Sound, a CMS, a blog, analytics.
- New walkthrough videos (separate work).

**Anti-goals** (a failure even if it works)
- A recruiter on one role site can reach another role site, or the fork, by clicking anything.
- Information only reachable through animation.
- Any paid asset or service; anything copied from the reference templates.
- A slow first view: the desk must show its top bar at once, before the 3D finishes loading.

## 3. Constraints

- $0. Static site on the existing Vercel project `ismail-gargouri` (push to `main` deploys; changes go through a branch and PR).
- Monochrome only (Ferro palette): `#09090A #19191C #202023 #4C4C50 #8A8A8E #DCDAD6 #F2F1EE`, plus white. No hue anywhere except inside the videos.
- Inter (free). three.js, pinned and served from the site itself (no CDN at runtime).
- 3D models are built in code or come from CC0 sources, recorded in a licences file.
- Keyboard first; text alternatives for the 3D; `prefers-reduced-motion` honoured.

## 4. Approaches considered (picked: full 3D desk)

- **Full 3D desk (picked).** A real three.js scene; most memorable. Heavier, so it needs the list view as a fallback and an instant top bar.
- **2.5D case shelf.** CSS-3D cases and a video panel. Lighter, less memorable.
- **Ferro styling on today's layout.** Quick, drops the Nightdesk navigation the user wanted.

Mood: **daylight desk** (Ferro paper: warm whites and greys, black objects) chosen over the night desk.
First view: **desk first**, with the top bar and the list view one click away.
Addresses: **paths on one site** chosen over three Vercel projects.
Home: **standing at the fork** (first-person road) chosen over a top-down road map.

## 5. Addresses and isolation (decided)

| Path | What it is |
|---|---|
| `/` | The road home page |
| `/data-analyst` | Data Analyst & BI site |
| `/data-engineer` | Data Engineer site |
| `/football-data` | Football Data site |

- A role site has **no link** to `/`, to the other roles, or a role switcher. Its name mark in the top bar links to its own top.
- The old `?role=` query is retired; `?role=engineer` redirects to `/data-engineer`, `?role=analyst` to `/data-analyst`, `?role=software` to `/` (no software site).
- Each role page has its own `<title>`, description and social preview image, so a shared link previews the right title.

## 6. The home page: the road (decided)

- A first-person view down a daylight country road to a fork with three signposts: **Data Analyst & BI**, **Data Engineer**, **Football Data**.
- A glass caption: "You're here to get to know **Ismail Gargouri** as a…".
- Click a sign, or use ← ↑ →  then Enter: the camera drives down that branch and the browser goes to the role's path.
- Under the scene, the same three choices as plain links (for keyboard, screen readers, reduced motion and no-WebGL).

## 7. A role site: the desk (decided)

**Top bar** (dark-glass pill, present before the 3D loads):
- Left: "Ismail Gargouri" and the role's title.
- Right: Projects, Papers, Skills, List view, LinkedIn, YouTube, GitHub icons, and the white key **Get CV** (downloads that role's PDF).

**The scene** (daylight, Ferro paper palette):
- A desk by a window, a lamp, a computer with a screen, and a stack of cases with the project names on their spines.
- The role's lead project is already on the screen with its poster; the case it came from sits open.
- A book on the desk is "Papers" (the ICSEng 2026 paper; the thesis).
- The camera turns slightly with the mouse.

**Picking a case:** it flies up and opens, the disc goes into the drive, the camera moves in so the screen fills most of the view, and the walkthrough plays. A dark-glass sheet slides in beside it with: case number, title, what it does, results, stack chips, and the buttons Live site (white key), Code, Paper (when there is one) and Eject.
- Projects without a video still have a case: the screen shows the poster or a diagram with "Walkthrough coming".
- ← → browse the cases, Enter plays, Esc ejects.

**List view:** the same content as a plain, fast page: headline, status line, CV and links, then every project (video poster, text, stack, links), papers, skills, contact. Used automatically on phones, with `prefers-reduced-motion`, and without WebGL; a toggle switches between desk and list.

**Skills and Papers** open as glass sheets over the desk (and are sections in the list view).

## 8. The three role sites (decided)

All three show every project; only the order of the cases (top of the stack first) and the lead project change. Content comes from the matching resume.

| | Data Analyst & BI | Data Engineer | Football Data |
|---|---|---|---|
| Path | `/data-analyst` | `/data-engineer` | `/football-data` |
| Resume | `Ismail_Gargouri_Resume_Data_Analyst_BI.pdf` | `Ismail_Gargouri_Resume_Data_Engineer.pdf` | `Ismail_Gargouri_Resume_Football_Data.pdf` |
| Lead project | Kitchen Guide | Kitchen Guide | ELT data-quality (football) |
| Next | Potato traceability, ELT data quality, UND curriculum, Safe RL | ELT data quality, YouTube ETL, Potato, Safe RL | Dam3a, Kitchen Guide, YouTube ETL |
| Skills sheet | Analysis & BI, Data quality, Systems, Statistics (from the resume) | Languages, Pipelines, Storage, Data quality, Tools | Languages, Football data, Data engineering, Analytics |

The rest follow in today's order: Wardrobe, SkinShop, Dam3a (where not already listed), Elmakina, Grad-CAM.

- **Shared on every site:** LinkedIn `https://www.linkedin.com/in/ismail-gargouri/`, YouTube `https://www.youtube.com/@ismail.gargouri`, GitHub `https://github.com/igargouri10`, the status line (open to relocation, available February 2027, F-1 OPT and STEM OPT eligible), the ICSEng 2026 paper.
- **Football Data only:** the thesis and the football video series (19 videos, YouTube) are named in the headline area, as on that resume.

**Project inventory** (from today's `PROJECTS` in `index.html`; videos in `walkthroughs/`, MP4 with a JPG poster):

| id | Title | Walkthrough | Links |
|---|---|---|---|
| `kitchen` | Kitchen Guide | `kitchen-guide.mp4` (1.9 MB) | live, code |
| `elt` | Data-quality testing for an ELT pipeline (football data) | `football-elt.mp4` (0.7 MB) | code, paper |
| `lifestyle` | Safe recommendations with reinforcement learning | `healthy-lifestyle-rl.mp4` (2.3 MB) | live, code |
| `wardrobe` | Wardrobe Assistant | `wardrobe-assistant.mp4` (1.8 MB) | live, code |
| `dam3a` | Dam3a | `dam3a.mp4` (1.4 MB) | live, code |
| `skinshop` | SkinShop | `skinshop.mp4` (1.5 MB) | code |
| `potato` | Batch quality traceability | none | code |
| `curriculum` | Degree-plan analytics for UND | none | code |
| `youtube` | YouTube channel ETL and dashboard | none | code |
| `gradcam` | Do AI-face detectors generalise? | none | code |
| `elmakina` | Elmakina | none | code |

The thesis has no public link yet: it appears in the Papers book as a title and abstract line only. The football video series is the YouTube link, not a case.

## 9. Resumes

- The three PDFs are served from `resumes/` with stable names.
- `scripts/sync-resumes.sh` copies them from `~/Desktop` into `resumes/`, so new versions from the user's "Resume builder and job search tool" chat are one command away.
- The resumes still print the old address `ismail-gargouri-portfolio.vercel.app`. The user updates each header in that chat to its role path; two resumes also gain the YouTube link. A paste-ready note for that chat is part of the delivery.
- The PDFs include phone and email; publishing them is the user's choice (accepted with this design).

## 10. Left to the builder

- Modelling the desk, road and objects in code (or CC0 assets), lighting and camera paths, within a budget: the home page and each role page interactive within 3 s on a mid laptop, 3D assets under 3 MB total.
- Exact page structure (one HTML per path or one shell with routing), as long as each path serves its own `<title>` and preview.
- The social preview images.
- Tests: a Playwright check per path (top bar and CV link present before the canvas, no link to other roles, list view works without WebGL, every video case plays) and an axe check.

## 10a. Calls made after the builder check (designer's calls, the user may overrule)

- **One real HTML file per path** (`index.html`, `data-analyst/index.html`, `data-engineer/index.html`, `football-data/index.html`) sharing one script and one data file. Link previews and the no-cross-link rule then hold without JavaScript.
- **Back button:** a normal navigation from the fork. Going Back from a role site to `/` is the visitor's own history, not a link, so it is allowed.
- **Videos** stay in the repo (same origin) and play on the screen as a video texture; the 3 MB budget covers the 3D only. Each video loads only when its case is picked; the lead project shows its poster until played.
- **`?role=` redirects** live in `vercel.json` (`has: query` rules).
- **The road home page** has the same non-3D fallback rule as the desk: phones, reduced motion and no WebGL get the three choices as a plain page.
- **Resumes** are the three PDFs now on the Desktop. The build fails if one is missing from `resumes/`; never a placeholder.

## 11. Decisions log

- 2026-12-08: full 3D desk (A) chosen over 2.5D shelf and restyle.
- 2026-12-08: daylight desk chosen over night desk.
- 2026-12-08: desk first, list view one click away.
- 2026-12-09: three role sites (Data Analyst & BI, Data Engineer, Football Data); Software engineer dropped.
- 2026-12-09: paths on one site; `/` is a road that forks into the three roles; role sites never link to each other or to `/`.
- 2026-12-09: home view "standing at the fork" chosen over the road map.
