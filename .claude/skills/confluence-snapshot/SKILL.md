---
name: confluence-snapshot
description: >
  For GOV.UK Prototype Kit prototypes only. Capture prototype pages, journeys
  or states as screenshots and assemble them into one Word document (and a
  local HTML preview): a summary table plus every screenshot embedded inline,
  so the work goes into Confluence with one "Import Word document", with no
  API, token or connector. Use when the user wants to "put this in
  Confluence", "document this journey for the team", "export screenshots to
  Confluence/Mural", or hand a set of screen states to colleagues. Output goes
  to a dated folder in ~/Downloads so it is easy to find and upload.
---

# Confluence snapshot

Turn a set of prototype screens (a page, a journey, or scripted interactive
states) into one **`confluence.docx`** the user imports into Confluence, with a
matching `confluence.html` to preview locally. Table and images together, no
credentials.

## Why a Word document

Confluence Cloud's editor strips embedded (`data:`) images out of pasted HTML,
so pasting HTML brings the table and text and silently drops every screenshot.
Its **Import Word document** action embeds the images inline. So the `.docx`
is the deliverable; the HTML is only for checking it before import. The loose
PNGs stay in the same folder as a drag-in fallback, which also suits Mural and
older Confluence Server/Data Center sites where Word import is turned off.

`<skill>` below means this skill's folder<!-- repo-only --> — `.claude/skills/confluence-snapshot` in this repo<!-- /repo-only -->.

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`, and there is an `app/views/`
   folder. If not, stop: the capture script works out page addresses the way
   the kit serves them.
2. **Playwright is installed in the project.** `node -e "require('playwright')"`
   from the project root succeeds. If not, offer to run
   `npm install --save-dev playwright@1 && npx playwright install chromium`,
   and wait for a yes. The scripts load Playwright from the project, never
   from the skill's folder.
3. **The prototype is running.** Only capture the user's own prototype on
   this computer, never a live service. Load `http://localhost:3000` (or the
   local address the user gives, passed as `PROTOTYPE_URL`). If nothing
   answers, ask the user to run `npm run dev`.

The scripts read the prototype. They write only to the output folder,
outside the project, and the builders refuse to write inside it. Both
capture scripts accept only an address on this computer. They stop any page,
link or form submission that would leave it before it is sent. A redirect
from a prototype route to another site is caught as the browser follows it:
the other site receives that one request, with whatever the redirect address
carries, then the capture fails and nothing is screenshotted. Only the page
itself is checked: an embedded frame, image or script request to another site
would still load, which a kit page rarely has.

## Workflow

Keep everything in one dated folder: `~/Downloads/<name>-<YYYY-MM-DD>/`.

### 1. Agree the capture set

Ask the user what to capture if unclear: a single page, a journey, or a set of
states including errors and success banners. Confirm scope in one short
question only if genuinely ambiguous.

### 2. Capture screenshots into the folder

- **Pages reached by a plain visit:** write a `pages.json`
  (`[{ "name": "01-start", "url": "/apply/start" }]`, paths only) and run
  `node <skill>/capture-pages.js <pages.json> <outDir>`. Routes that set up a
  persona or journey on GET need nothing more. A page that shows one record
  takes its id in the query string: take a real one from the list page first.
<!-- repo-only -->
  For a single page, `node scripts/screenshot-page.js <path> "<outDir>/<NN-name>.png"` also works.
<!-- /repo-only -->
- **Interactive states** (errors, success banners reached only through a
  POST and redirect with a session flag): a plain visit cannot reach these.
  Write short scenarios and run them with
  `node <skill>/capture-scenario.js <scenarios.js> <outDir>`. The file
  exports a list of `{ name, run }`; each `run` gets `{ page, base, shot }`,
  runs **in a fresh browser context** (a clean session) that can only reach
  the prototype on this computer, and saves a full-page PNG with
  `await shot('02-name')`. The header comment in `capture-scenario.js` shows
  the shape. Patterns that matter:
  - One scenario per state; chain steps inside one `run` only when a state
    depends on an earlier one.
  - Submit forms the way a user would (`page.fill`, `page.check`,
    `page.click`). Where a checkbox has no bounding box, such as in a
    paginated row, set `checked = true` with `page.evaluate` and click the
    submit button. Never change a form's `action`, and never call `route`,
    `unroute`, `newContext`, `newPage`, `page.screenshot` or `page.pdf` in a
    scenario: always save through `shot()`, which checks the page is still
    on the prototype. The capture script stops a submission or redirect that
    would leave the prototype, and the scenario fails.
  - Wait for the navigation with
    `Promise.all([ page.waitForNavigation({ waitUntil: 'domcontentloaded' }), trigger() ])`.
    A bare `waitForLoadState('load')` resolves at once against the *old*
    page and the next navigation aborts.
  - Number screenshot names in journey order (`01-…`, `02-…`).
  - Write the scenarios file in a temporary folder outside the project.
    Offer to save it into the project only if the journey will be captured
    again.
<!-- repo-only -->
  `<skill>/examples/team-lead-allocation.capture.js` is a worked example of this kind of scenario.
<!-- /repo-only -->
- After capturing, **look at the key images** to confirm each shows the
  intended state, and check every file the manifest will name exists.

### 3. Write the manifest

Create `<outDir>/manifest.json`:

```json
{
  "title": "Apply for a licence: screen states",
  "intro": "One line of context: what, which user, capture date.",
  "rows": [
    { "image": "01-start.png", "state": "Short label", "description": "What this screen shows and how it was reached.", "status": "Baseline | Success | Error | Gap | Info" }
  ]
}
```

- Order rows for reading: group by action, success before its errors, or
  whatever tells the story.
- Status colours: Success, Done, Pass and Baseline are green; Error, Fail,
  Warn, Gap and Broken are red; Info and Note are blue; anything else grey.
  The text always carries the meaning.
- A row may leave out `image` to make a heading-only row.
- Have the `intro`, `description` and `state` text reviewed: it is new copy.
  Use the `content-designer` agent if the project has one (the
  prototype-checks plugin ships it). Do **not** change the prototype's own copy.

### 4. Build the documents

```
node <skill>/build-confluence-docx.js <outDir>/manifest.json   # the deliverable: images embed
node <skill>/build-confluence-doc.js  <outDir>/manifest.json   # local HTML preview
```

Both read the same manifest and print how many images embedded and any that
are missing. **Resolve every "MISSING images" before handing over**: capture
again, then rebuild.

### 5. Hand over

Tell the user:

1. In Confluence, open or create the page, then **More actions (•••) →
   Import Word document** and choose `<outDir>/confluence.docx`. The table
   and every screenshot import inline. No token, no manual upload.
2. `confluence.html` in the same folder is a local preview: open it to check
   the document before importing.
3. Fallback, and for Mural: drag the numbered PNGs from the folder onto the
   page or board. Each is named in both documents by its filename.

Do **not** suggest pasting the HTML to carry the images: Confluence strips
them on paste. That is the whole reason the `.docx` exists.

## Notes

- **Both builders are plain Node with no dependencies.** The `.docx` builder
  has its own small ZIP writer, so nothing else needs installing.
- **Writing to `~/Downloads` from a sandbox.** Claude Code's sandbox can
  block some writes to `~/Downloads`. Node writes are often allowed when
  `cp` or `python3` writes are not, so keep every capture and build step in
  Node. If a write is still blocked, say so and ask the user before running
  that one step outside the sandbox. Never do that routinely. **List the
  folder and re-check the embedded-image count right before handing over.**
  If PNGs have gone, capture and build again.
- Full-page retina PNGs are large: a long journey's `.docx` can reach about
  20MB. Fine to import, just not instant.
- On Confluence Server/Data Center, Word import is the Office Connector
  import; if a site has it turned off, fall back to dragging in the PNGs.
