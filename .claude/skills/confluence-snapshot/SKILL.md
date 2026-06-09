---
name: confluence-snapshot
description: >
  Capture prototype pages/journeys/states as screenshots and assemble a
  paste-ready Confluence HTML doc — a summary table plus every screenshot
  embedded inline — so work transfers into Confluence in a single copy-paste,
  with no API, token, or connector. Use when the user wants to "put this in
  Confluence", "document this journey for the team", "export screenshots to
  Confluence/Mural", or hand a set of screen states to colleagues. Output goes
  to ~/Downloads so it is easy to find and upload.
---

# confluence-snapshot

Turn a set of prototype screens (a page, a journey folder, or scripted
interactive states) into one **self-contained `confluence.html`** the user can
paste straight into Confluence — table and images together, no credentials.

## Why this works (the paste trick)

There is no Confluence connector in this environment. The lowest-friction
transfer is: **open the HTML in a browser → ⌘A → ⌘C → ⌘V into Confluence.**
When you copy *rendered* HTML from a browser, the clipboard carries the real
image bitmaps, so Confluence Cloud re-uploads each as an attachment and rebuilds
the table around it. The builder embeds images as base64 data URIs so the file
is self-contained and copies cleanly. The loose PNGs stay in the same folder as
a drag-in fallback (important for older Confluence Server/Data Center, where
image paste is less reliable).

## Workflow

Run these steps. Keep everything in one dated Downloads folder:
`~/Downloads/<name>-<YYYY-MM-DD>/`.

### 1. Agree the capture set
Ask the user what to capture if unclear: a single page, a journey folder, or a
set of states including errors/success banners. Confirm scope in one short
question only if genuinely ambiguous.

### 2. Capture screenshots → the Downloads folder
- **Dev server must be running** (`npm run dev`). Check with a quick `curl -s -o /dev/null -w "%{http_code}"` on one URL.
- **Single page:** `node scripts/screenshot-page.js <path> "<outDir>/<NN-name>.png"`
- **Several GET pages:** write a `pages.json` (`[{ "name": "01-x", "url": "/v3/..." }]`) and run
  `node .claude/skills/confluence-snapshot/capture-pages.js <pages.json> <outDir>`.
  Journey/persona routes apply their context on GET, so a plain navigation is enough.
  Pages needing data (e.g. `certificate-details`) take a real `?orgId=` — pull a valid id from the relevant list first.
- **Interactive states** (errors, success banners reached only via POST→redirect with a session flag): a plain GET cannot reach these. Write a short Playwright scenario that, **in one fresh browser context per state**, drives the real form and screenshots the result. Key patterns that matter:
  - One fresh `browser.newContext()` per scenario → clean session/seed; chain steps only when a state depends on a prior one (e.g. "already assigned to self").
  - Tick checkboxes and submit via `page.evaluate` (set `checked = true`, set the form `action`, `form.submit()`) — robust even past row pagination where hidden checkboxes have no bounding box.
  - Wait for the submit/click navigation with `Promise.all([ page.waitForNavigation({waitUntil:'domcontentloaded'}), trigger() ])` — a bare `waitForLoadState('load')` resolves instantly against the *old* page and the next nav aborts.
  - Number filenames in journey order (`01-…`, `02-…`).
  - Run with `NODE_PATH="$(pwd)/node_modules" node <script>` if the script lives outside the repo.
- Prefer writing scenario scripts to `/tmp` (don't commit throwaway capture scripts). Offer to save a reusable one into `scripts/` if the journey will be re-captured.
- After capture, **verify** key images actually show the intended state (read a few PNGs), and confirm every referenced file exists on disk before building.

### 3. Write the manifest
Create `<outDir>/manifest.json`:
```json
{
  "title": "…",
  "intro": "One-line context (what, which persona, capture date).",
  "rows": [
    { "image": "01-name.png", "state": "Short label", "description": "What this screen shows / how it was reached.", "status": "Baseline | Success | Error | Gap | Info" }
  ]
}
```
- Order rows for reading (group by action; success before its errors, or whatever tells the story).
- Status colours: Success → green, Error/Gap/Broken → red, Info/Note → blue, anything else → grey. The text always carries the meaning.
- A row may omit `image` to render a section heading only.
- Run the `content-designer` agent over the `intro`/`description`/`state` text — it is new copy you are writing. Do **not** touch prototype copy.

### 4. Build the deliverables — `.docx` is primary
```
node .claude/skills/confluence-snapshot/build-confluence-docx.js <outDir>/manifest.json   # PRIMARY — images embed
node .claude/skills/confluence-snapshot/build-confluence-doc.js  <outDir>/manifest.json   # local HTML preview
```
The `.docx` is what carries the images into Confluence. Both read the same manifest and print how many images embedded + any missing — **resolve every "MISSING images" before handing over** (re-run capture; see the Downloads caveat below). Confirm the docx is sound: `unzip -t <outDir>/confluence.docx` should report all CRCs valid.

### 5. Hand over — tell the user exactly this
1. In Confluence, create or open the target page → **••• (More actions) → Import Word document** → choose `<outDir>/confluence.docx`. The table and every screenshot import embedded inline. No token, no manual upload.
2. `confluence.html` in the same folder is a local preview (double-click to open) — handy for checking before import.
3. Fallback / Mural: drag the numbered PNGs from the folder straight onto the page/board — each is labelled with its filename in both docs.

**Do NOT tell the user to paste the HTML for images** — Confluence strips base64 images on paste, so HTML paste brings the table and text only. That is the whole reason the `.docx` exists.

## Notes & caveats

- **Why `.docx` not HTML paste:** Confluence Cloud's editor sanitises `data:` (base64) images out of pasted HTML, so HTML paste silently drops every screenshot. The `.docx` import path embeds them properly. This was confirmed the hard way — don't regress to "just paste the HTML".
- **Both builders are Node, zero-dependency.** The docx builder includes its own tiny ZIP writer (no jszip/docx/pandoc needed). It is Node, not Python, deliberately — see the sandbox caveat.
- **macOS Downloads + sandbox caveat (important):** the Bash sandbox grants **Node** durable write access to `~/Downloads` but **not** `python3` or `cp` (TCC denies them → "Operation not permitted"). Sandboxed writes to `~/Downloads` have also been seen to silently disappear between steps. So: (a) keep all capture/build steps in **Node**; (b) run the capture and the build with the sandbox disabled when writing to `~/Downloads`; (c) **always re-list the folder and re-check the embedded-image count right before handing over** — if PNGs vanished, re-capture and rebuild.
- Full-page retina PNGs are large (a long journey docx can be ~20MB). Fine for import, just not instant.
- **Server/Data Center:** Word import is the "Office Connector" import; if a site has it disabled, fall back to dragging the PNGs.
- Mural takes the loose PNGs directly (drag the folder in).
- `capture-pages.js` and scenario scripts need `playwright` (already a devDependency) and the dev server running.
