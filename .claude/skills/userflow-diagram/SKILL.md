---
name: userflow-diagram
description: >
  For GOV.UK Prototype Kit prototypes only. Userflow diagrams show each
  scenario as a lane of screenshots, with an arrow from the button that was
  clicked to the next screen. Each screen has a label above it. Output is one self-contained
  HTML page served by the prototype. Its "Download as PNG", "Copy to Mural"
  and "Copy to FigJam" buttons drop the diagram into slides, Confluence, or
  a Mural or FigJam board as editable objects. Starts by asking whether to map every user flow as a sitemap or a
  single user journey, and which URL to start from. Use when the user wants
  to "show the userflow", "map the scenarios of a journey", "diagram how
  these screens link together", "map all the user flows", or share a
  journey's paths with the team in a simple visual way.
---

# userflow-diagram

Turn a journey in the prototype into a **userflow diagram**: screens laid out
left-to-right per scenario, orange highlight on the button that was clicked,
blue arrow from that button to the next screen, label above every screen.
Viewable in the browser from the prototype; downloadable as PNG and
copyable into Mural per scenario, with no external libraries.

## Project settings

The scripts find the project from the current directory (the nearest folder
with a `package.json`) and read an optional `userflow-diagram.config.json`
from its root. Without one, the defaults suit any GOV.UK Prototype Kit:

| Setting | Default | What it sets |
|---|---|---|
| `baseUrl` | `http://localhost:3000` | Where the prototype runs (`PROTOTYPE_URL` overrides) |
| `hostedPrototype` | none | The address of a prototype hosted online, for example `"https://my-prototype.example.com"`, to allow capturing it. A capture clicks and submits forms, so it refuses any other address that isn't on this computer |
| `out` | `app/assets/flows/{slug}.html` | Where a built diagram is written; `{topic}` and `{slug}` come from the manifest |
| `url` | `/public/flows/{slug}.html` | Where the prototype serves it |
| `serviceName` | `Userflow diagrams` | Header of the diagram page |
| `homeHref`, `homeLabel` | `/`, `Prototype` | Header, back and footer links |
| `userflow` | none | `{ "bodyClass", "chrome" }`: a class for the page's `<body>`, and HTML to use in place of the page header, for a project whose own router adds one. The HTML is used as it is, so only use HTML you trust |
| `images`, `imagesUrl` | `app/assets/images/docs/{slug}`, `/public/images/docs/{slug}` | Where screenshot files are written, and where the prototype serves them. A rebuild deletes the screenshot files in that folder the diagram no longer links to |
| `mural` | built-in | `{ "owner", "muralId", "canvasLink" }` stamped on Mural pastes |

Below, **`<out>`** and **`<url>`** mean those settings filled in for the flow,
and **`<skill>`** is this skill's folder.

<!-- repo-only -->
In this repo, `userflow-diagram.config.json` writes flows into the docs
library: `out` is `app/docs/{topic}/flows/{slug}.html`, served at
`/docs/{topic}/flows/{slug}`, and `<skill>` is `.claude/skills/userflow-diagram`.
Title a flow `<Area> user flows` (for example `CSoC user flows`); where an area
has several, put what it covers after a colon (`Allocation user flows: CSoC`).
Set `slug` from the title (`allocation-user-flows-csoc`).
<!-- /repo-only -->

## First-time setup: connect the skill to the project

Run these checks at the start of every use; they take seconds, and after
the first time they all pass. Fix what fails with the user, then carry on.
Work from the project root (the folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If it doesn't, stop: tell the user
   this skill is for GOV.UK Prototype Kit prototypes only, and why (it relies
   on how the kit serves `app/assets/` at `/public/` and on its GOV.UK
   Frontend styles).
2. **Playwright is installed.** Check with
   `node -e "require.resolve('playwright')"`. If it fails, ask before
   installing, then run
   `npm install --save-dev playwright && npx playwright install chromium`.
   It is a development tool only; it is never part of the prototype itself.
3. **The prototype is running.** `curl -s -o /dev/null -w "%{http_code}" <baseUrl>/`
   should give `200`. If not, ask the user to start it with `npm run dev` in
   another terminal (it keeps running, so don't start it yourself). If it
   runs on a port other than 3000, set `baseUrl` (step 4).
4. **Settings, only if needed.** The defaults suit most prototypes: diagrams
   are saved to `app/assets/flows/` and open at `/public/flows/<slug>.html`.
   Only when the user wants something different (another port, another
   folder, their service name in the diagram header), copy
   `<skill>/userflow-diagram.config.example.json` to the project root as
   `userflow-diagram.config.json` and change just those settings. Commit it,
   so colleagues get the same setup.

**Mural is optional.** Copy to Mural needs no setup and no Mural account on
the prototype's side: the button copies to the clipboard and the user
pastes into any board they can edit. Each paste carries 3 blank IDs (owner,
board ID, board link), which Mural accepts. Only if the user asks for
pastes to carry their own Mural details:

1. Ask them to add one empty sticky note to their Mural board, then select
   it and copy it (Cmd+C or Ctrl+C). The copy carries whatever is selected,
   so an empty note keeps their board's content out of it.
2. Open `<skill>/tools/clipboard-inspector.html` in their browser (it works
   straight from the file), paste into it, click **Download JSON**, and give
   you the file's full path.
3. Read the file, then ask them to delete it. Its `mly://` value is base64 JSON: take `muralId`,
   `canvasLink` and any widget's `owner`, and put them in the settings as
   `"mural": { "owner": "<user id>", "muralId": "<board id>", "canvasLink": "<board link>" }`. Use empty
   strings, never `null`, for any left blank: `null` stops the paste working.
4. Rebuild the diagram and ask the user to paste one scenario into a board.
   Only a real paste proves it works.

These details identify the user and their board, so they belong in the
project's settings file, never in the skill's own files. Before adding them,
tell the user they're built into every diagram page, which the project
commits and may host online where others can read them. Blank IDs work, so
only add them if the user is happy with that.

## Start here: all user flows or a single journey?

Before anything else, ask two things. Skip a question only when the user's
request already answers it.

1. **Scope** — use `AskUserQuestion` (header `Flow scope`) with two options:
   - **All user flows (sitemap)** — every page in an area on one map, grouped
     into a band per workflow that fans out from a root page.
   - **A single user journey** — one journey drawn as lanes of screenshots,
     one lane per scenario (happy path, error path, cancel path…).
2. **Start URL** — ask in plain text (a URL can't be a fixed option):
   - Sitemap: "What's the URL of the root page the map starts from?" — e.g. a
     service's start page. It becomes the sitemap's `hub`.
   - Single journey: "What's the URL of the page the journey starts from?" —
     it becomes the first step of every scenario.

Accept a full URL or a path, and store it as a path. Check it responds
before going on: `curl -s -o /dev/null -w "%{http_code}" <baseUrl><path>`.

Then branch:
<!-- repo-only -->
- **All user flows** → follow the `sitemap-diagram` skill
  (`.claude/skills/sitemap-diagram/SKILL.md`) from its step 1, with the root
  URL as the hub. Work out the workflows (bands) by following the links out
  of the root page. The sitemap reuses this skill's `capture-flow.js` for its
  screenshot view. Reference build:
  `/docs/certificates-of-compliance/audits/allocation-sitemap-csoc`.
<!-- /repo-only -->
- **All user flows**, where no sitemap skill is installed → one flow with a
  `group` per workflow (see manifest rules), each workflow's paths as its
  scenarios.
- **A single user journey** → carry on below.

## Mental model

- **A scenario is one linear path** (happy path, error path, cancel path…).
  Branches in a journey = separate scenarios, one lane each.
- **A lane follows the clicks a user makes, not a set of states.** Each step is the
  screen the user reaches by clicking or submitting on the step before it.
  Never fill a lane with the same page in different data states (pending,
  accepted, 0% met…) opened by URL: that is a gallery, not a flow, and those
  states belong in a states or scenarios document. Aim to cover every
  route (each button, link and branch a user can take) once, not every data
  variation. A validation error the user hits on the way can sit inline in
  the lane. Edge cases reached only by typing a URL (unknown IDs, bad
  query values) are not flows: leave them out.
- Capture **drives the real journey**: it clicks the actual button/link to get
  to the next screen, so POST → redirect states (success banners, validation
  errors) are captured exactly as a user reaches them. Each scenario gets a
  fresh browser session.
- Screens shared by several scenarios are captured per scenario, so
  session-dependent state (answers, banners) is always accurate.

## Workflow

Work in a scratch folder for intermediates; only the final HTML and the flow
manifest land in the project.

### 1. Agree the flow
Start from the URL the user gave. Establish: which journey, which
persona/context, and which scenarios (paths) to show. List the routes between
screens, then add one scenario (lane) per path until every route is
covered. Read the relevant routes/templates to find real URLs and the
selectors of the buttons that link the screens. If a page needs data (e.g.
`?id=`), pull a valid id from the relevant list/data file first. Confirm
scope with the user only if genuinely ambiguous.

### 2. Record the flow, or write the manifest

For a single journey, the quickest way is often to record it: the user
clicks through the prototype and the recorder writes the manifest.

```bash
node <skill>/record-flow.js <start page path>
```

It opens a browser window on the running prototype with a "Record flow" bar
at the bottom of every page. Tell the user to:

1. select **Record flow**
2. click through the journey as a user would, filling in forms with made-up
   answers
3. select **Stop and save** and give the flow a title

Each page visited becomes a step, the link or button selected becomes its
`next`, and the answers in the form sent become its `setup`. Passwords,
files, card details and one-time codes are never recorded. Everything else
typed is saved in the `.flow.json`, which gets committed, so tell the user to
use only made-up answers. Step addresses are saved without their query: add
back a query a page needs to load (like `?id=`), never a code or token.
A page left by a link records no answers, so if a page saves answers by
script and moves on by a link, add its `setup` by hand. The window closes once the flow is saved,
and the script prints where the manifest is. It records one scenario: for
more paths, record each one and copy its steps into one manifest as extra
scenarios.

Nothing is added to the prototype: the bar exists only in that browser
window. Like capture, it only opens a prototype on this computer or the
`hostedPrototype`. Read the saved manifest and tidy the screen labels before
capturing; they default to each page's `h1`. If the window leaves the
prototype, nothing is recorded there.

<!-- repo-only -->
This repo also has an in-app recorder (`app/lib/flow-recorder.js` and the
`/flow-recorder` routes in `app/routes.js`): a "Record flow" bar on every
local page in your own browser, saving to `app/docs/<topic>/flows/`. Both
write the same manifest. `record-flow.js` is the one other teams get.
<!-- /repo-only -->

To write the manifest by hand instead, save it beside the built page, as `<out>` with `.flow.json` in place of
`.html` (committed, so the flow can be re-captured after design changes):

```json
{
  "title": "Apply for a licence",
  "description": "One-line summary.",
  "topic": "apply",
  "slug": "apply-for-a-licence",
  "date": "YYYY-MM-DD",
  "scenarios": [
    {
      "name": "Happy path — applicant sends their application",
      "description": "Optional context line.",
      "steps": [
        {
          "id": "start",
          "url": "/start",
          "label": "Start page",
          "note": "Optional short line under the label",
          "setup": [ { "goto": "/..." }, { "check": "#chk" }, { "fill": ["#field", "value"] }, { "click": "text=Continue" } ],
          "next": [ { "click": "text=Start now", "to": "name", "label": "Start now" } ]
        },
        { "id": "name", "url": "/name", "label": "Your name", "next": [ { "click": "text=Continue", "label": "Continue" } ] },
        { "id": "check", "url": "/check-answers", "label": "Check your answers", "next": [ { "click": "text=Accept and send", "label": "Accept and send" } ] },
        { "id": "confirmation", "label": "Application complete" }
      ]
    }
  ]
}
```

Manifest rules:
- `next[0].click` **drives** the journey to the following step. Omit `click`
  (or use `"style": "dashed"`) for system redirects — the arrow renders dashed
  and capture falls back to `goto` the next step's url.
- `to` is optional for the natural next step; use it for **backward arrows**
  (e.g. "Cancel returns to list") — they route below the lane. Extra `next`
  entries beyond the first draw arrows only, they don't drive.
- `url` on a click-reached step is optional but recommended — capture warns if
  the click landed somewhere else (catches wrong selectors).
- Prefer robust selectors: `text="Start now"`, `a[href*="..."]`,
  `main .govuk-button` — not nth-child chains.
- `group` (optional, on a scenario) sections the page: consecutive scenarios
  with the same `group` sit under one large heading with a heavy section break
  before it, and the contents list nests them. Use it when a flow covers
  several workflows; give scenarios short names that make sense under the
  group heading. Flows without groups render as before.
- `views` (optional, in place of top-level `scenarios`) puts several
  services in one doc — e.g. `[{ "id": "current", "label": "Current service",
  "scenarios": [...] }, { "id": "redesign", "label": "Redesign", "scenarios": [...] }]`.
  Radios at the top switch views (`viewsLegend` is their legend,
  `defaultView` the first shown; the choice is remembered per browser).
  <!-- repo-only -->A sitemap model that captures a views manifest names the view it uses with
  `captureView`. Example: `app/docs/cdp-across-journeys/flows/regulator-journeys.flow.json`.<!-- /repo-only -->
- **Fixed screens** for a service the script can't drive (the live service).
  The PNG must be inside the project, and it is built into a page the
  project commits, so only use screens that show test or made-up data.
  Check each one by eye for real people's names, emails, addresses or
  references first:
  give a step `"screenshot": "<repo path to PNG>"` (2× by default,
  `screenshotScale` to override) and each `next` a `"rect": {x,y,w,h}` in
  CSS px of that screenshot, found by eye. They are cropped to what the
  diagram shows and resampled to the capture scale. A step with `"missing":
  "<text>"` and no screenshot draws a dashed placeholder tile carrying that
  text — for outcomes nobody captured. Capture and refresh multi-view flows
  with `CAPTURE_SCALE=1`, or the doc passes 60MB.
- `stage` (optional, on a step) names the stage of the process the screen
  belongs to. Copy to FigJam draws a box above each run of consecutive
  screens with the same stage. Each screen's label and note go in a header
  box across its top. The diagram page and Copy to Mural don't show stages.
- `maxHeight` (CSS px) on a step crops very tall pages in the diagram; the
  crop auto-extends to keep the arrow's source button visible and renders a
  "Page continues" note.
- `setup` `fill` values are test data: use made-up details, never a real
  person's name, email or reference.
- `label`/`note`/arrow `label`s are **new copy you are writing** — keep them
  short and plain<!-- repo-only -->, and run the `content-designer` agent over them<!-- /repo-only -->. Do not touch
  prototype copy.
- **No meta-copy.** Omit `intro` (supported but off by default) — never use it
  to explain what the document is or how to read it; the title, scenario
  headings and diagram carry that. Same goes for notes: state what the screen
  shows, not how the diagram works.

### 3. Capture
The prototype must be running (`npm run dev`; check with `curl -s -o /dev/null -w "%{http_code}" <baseUrl>/`).

```
node <skill>/capture-flow.js <flow.json> <scratchDir>
```

Exit code 2 = captured with warnings. **Resolve warnings before building** —
a missing selector means an arrow will float from the tile edge; a
"clicked through to X but manifest says Y" means the selector hit the wrong
element. Spot-check one or two PNGs (Read them) to confirm the intended state.

### 4. Build the diagram
```
node <skill>/build-flow-diagram.js <scratchDir>/flow-capture.json
```
Writes `<out>` and prints `<url>`. Screenshots are written as files to the
`images` setting (default `app/assets/images/docs/<slug>/`, named by content
so an unchanged screen keeps its file) and linked, never inlined.

### 5. Verify visually
Screenshot the served doc and **read the image**: check arrows start at the
highlighted buttons, labels aren't truncated badly, lanes read left-to-right.

```
node -e "require('playwright').chromium.launch().then(async b => { const p = await b.newPage({ viewport: { width: 1400, height: 1000 } }); await p.goto(process.argv[1]); await p.screenshot({ path: process.argv[2] }); await b.close() })" <baseUrl><url> <scratchDir>/verify.png
```

Iterate on the manifest + re-run capture/build until it reads well.

### 6. Hand over and commit
Tell the user:
- View: `<baseUrl><url>`
- Download: per-scenario "Download scenario as PNG" buttons; screenshots in the
  diagram are clickable links to the live pages.
- Navigate: multi-scenario flows show a Contents list, and each scenario has a
  "Back to contents" link so readers can jump back to the top.

Commit the `.flow.json` + `.html` together as one small commit.

### 7. Keeping a flow current
The prototype UI keeps moving, so a flow's screenshots go stale. To check a
built flow against the **live** prototype and refresh it if anything changed:

```
node <skill>/refresh-flow.js <slug|flow.json|.html>
node <skill>/refresh-flow.js <slug> --check   # report only, no write
node <skill>/refresh-flow.js --all            # every flow
```

How it works: `build-flow-diagram.js` embeds a per-page **content fingerprint**
into the `.html` (a signature of each page's visible text, with dynamic dates
and times masked, plus its dimensions). `refresh-flow.js` re-captures the flow
and diffs the fresh signatures against that baseline, printing per-page
`CHANGED` / `NEW` / `GONE` / `resized` / unchanged. By default it rebuilds the
`.html` in place **only when a page actually changed** (so an unchanged flow
isn't churned just because a cancellation is stamped with today's date);
`--check` reports without writing and exits non-zero if anything changed;
`--force` always rebuilds. Requires the dev server running. After a refresh,
Read the served doc to confirm it still reads well, then commit the updated
`.html`. Signatures compare visible text, so a same-size copy tweak is caught,
but a purely visual change with identical text (e.g. a colour) is not — verify
visually when in doubt.

## Copy to Mural

Each scenario has a **Copy to Mural** button that writes Mural's own clipboard
format — pasting into a Mural board recreates the scenario as native objects:
screens as images, labels as editable text, arrows as real Mural connectors
bound to the screens (they stay attached when dragged), with arrow labels.

How it works (reverse-engineered 9 Jul 2026 by copying a mixed selection out
of Mural and inspecting the clipboard with the clipboard inspector —
<!-- repo-only -->`app/assets/clipboard-inspector.html`, <!-- /repo-only -->`tools/clipboard-inspector.html` in a shared copy of this skill):
Mural pastes by reading `text/html` containing
`<murally hiddenContent="mly://<base64 widget JSON>">`. Verified live:
text widgets arrive editable, `startRefId`/`endRefId` bind arrows to widgets,
and `PhotoWidget.photoURL` accepts **data URIs** and external URLs — so the
button reads each screenshot file into a data URI and the paste is
self-contained. Screenshots are cut to the tile's shape
(Mural doesn't crop a PhotoWidget, so a full-length page would be squashed)
and downscaled to 1280px wide at copy time to keep payloads sensible
(~2–3MB per scenario). A heading above the screens carries the journey
(group) and sub-journey (scenario) names. Everything arrives inside one Mural
area (light grey, black border), so the scenario moves as one.

The browser code for Copy to Mural and Download as PNG lives in
`doc-export-client.js`<!-- repo-only --> (`.claude/skills/_shared/`, shared with sitemap-diagram)<!-- /repo-only -->.
The builder inlines it, so a fix there reaches a diagram when it is next built
(`refresh-flow.js <flow> --force`, with the `CAPTURE_SCALE` it was captured at).

Caveats:
- **Undocumented format** — Mural could change it without notice. If pasting
  stops working, re-run the inspector against a fresh Mural copy and diff
  (`mural-paste-test.html`, beside the inspector, is the minimal synthesis test).
- The arrowHEAD renders at the `points[0]`/`startRefId` end — `startRefId`
  is the TARGET screen, `endRefId` the source.
- Payload carries provenance constants (owner/muralId/canvasLink), set by
  the `mural` setting. Mural accepted the built-in ones pasting into other
  boards, but they may need refreshing if Mural tightens validation.
- A **successful copy proves nothing**: a malformed widget still copies
  cleanly and then silently fails to arrive. Only a paste into a real board
  proves a change to the payload.

## Copy to FigJam

Each scenario also has a **Copy to FigJam** button. Pasting into a FigJam
board recreates the scenario as FigJam objects: screenshots, editable text,
the orange highlights, and connectors joined to the screens, with their
labels. Nothing to set up, and no Figma account needed on the page's side.

How it works (`figjam-client.js`<!-- repo-only -->, in `_shared/`<!-- /repo-only -->): FigJam reads Figma's own
clipboard format, a kiwi-encoded message inside text/html. Each object is
cloned from a real FigJam copy kept in the file, and only the parts that
tests showed are safe to change are changed. Tested by pasting into real
boards on 4 December 2026:

- a copy made outside Figma pastes, deflate-compressed by the browser
- a screenshot pastes only when its PNG travels in the copy (`dataBlob`);
  FigJam's own copies link to pictures on Figma's servers instead
- text shows only with its layout data removed and its layer name matching
  the words; FigJam doesn't re-size it, so the page estimates the height
- connectors stay joined to the nodes they name, labelled and coloured
- the copy goes through the page's copy event, because
  `navigator.clipboard.write` rewrites the `<!--` markers FigJam looks for
  as `&lt;!--`. That needs a recent click, so
  the button prepares when the pointer reaches it, and asks for a second
  click if a big scenario wasn't ready in time

If a FigJam update breaks pasting, remake the template: copy a pasted
screenshot, a text box and two shapes joined by a connector out of a
throwaway board, paste into `tools/clipboard-inspector.html`, download the
JSON, and run `node make-figjam-template.js <that file>` (Node 22.15+). The
copy names the board it came from; the script keeps none of that. Delete
the download after. As with Mural, only a paste into a real board proves a
change.

## Notes & caveats

- **PNG export is client-side, zero-dependency**: the inline SVG is serialised
  and rasterised at up to 4× onto a canvas. Each screenshot file is read into
  a data URI first, because an SVG drawn as an image can't load files. The
  files are same-origin, so the canvas never taints. Don't add html2canvas or CDN scripts. The export
  automatically lowers its scale when a diagram would exceed the browser's
  ~32k px canvas side limit, so downloads degrade gracefully instead of
  failing — but split very long flows into more scenarios anyway for
  readability.
- Tiles are 550px wide by default (screen body text readable without zooming,
  at the cost of horizontal scrolling). Set `"tileWidth"` in the manifest to
  override — smaller for a compact overview, larger for detail.
- Capture runs at `deviceScaleFactor: 2` by default so exported tiles stay
  oversampled. Set `CAPTURE_SCALE=1` to halve the HTML file size for very
  long journeys where PNG close-ups matter less.
- Long journeys make big HTML files (base64 screenshots) — keep scenarios to
  ~4–8 screens for readability.
- Element positions are recorded with the page scrolled to the top; below-fold
  buttons work because full-page screenshots share the same coordinate space.
- Needs `playwright` in the project (`npm install --save-dev playwright &&
  npx playwright install chromium`). The scripts load it from the project,
  so they work wherever the skill is installed; run them from the project
  root.
- In-page interactions that don't navigate (tabs, accordions) can't be a
  `next` step — use `setup` actions to put a screen into the wanted state
  instead.
