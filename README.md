# Ismail Gargouri: portfolio

Static site served by Vercel straight from the repo. Pages are generated from `templates/` and `site/data.mjs`.

## Paths

- `/` is a walking gallery: a 3D avatar walks in place in front of a drifting row of the 11 project screens. Scroll, swipe or the arrow keys make him run; hover stops him; a click opens that project's walkthrough video. The header links to the three role sites.
- `/data-analyst` is the Data Analyst & BI site.
- `/data-engineer` is the Data Engineer site.
- `/football-data` is the Football Data site.

The home page falls back to a plain grid of projects (every walkthrough is a normal link) without WebGL, without JavaScript and with reduced motion. Each role page opens as a 3D desk on capable desktops and as a plain list everywhere else (the toggle in the page switches between them).

## Isolation rule

Role pages never link to `/` or to each other. A recruiter arrives from one resume and should see only that role. Only the gallery home page links to all three.

## Editing

1. Change content in `site/data.mjs`.
2. Run `npm run pages` to regenerate the pages.
3. Commit the generated files too.

## Resumes

Export the three PDFs to the Desktop, then run `scripts/sync-resumes.sh`. It copies them into `resumes/` and names any file it cannot find. Run `npm run pages` afterwards.

## Checks

- `npm test` runs the unit tests.
- `npm run check` runs the browser checks (needs WebGL; `REQUIRE_WEBGL=1` makes a missing WebGL a failure).
- `npm run axe` runs axe accessibility checks (WCAG 2.1 A/AA) on every page and view.

CI runs all three on each pull request.

## Walkthrough recordings

`scripts/record-*.mjs` record the project walkthrough videos into `walkthroughs/`.

## Voice-over

Reels play a voice-over when the viewer taps Sound, if a take exists for the clip. To record them in your own voice:

```bash
node scripts/voice-studio.mjs   # then open http://127.0.0.1:4180/studio
```

Each clip shows its caption as the script (editable). Press Record, read while the clip plays, and the take is trimmed,
loudness-normalised and saved to `walkthroughs/audio/<repo>-<n>.m4a`; `site/audio.mjs` lists the takes. Commit both.
Raw recordings stay in `walkthroughs/audio/raw/` (ignored by git). Needs ffmpeg and a microphone.
