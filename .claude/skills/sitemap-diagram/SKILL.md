---
name: sitemap-diagram
description: >
  For GOV.UK Prototype Kit prototypes only. Build a sitemap of a prototype
  area: every page on one map, grouped into bands (one per workflow) that fan
  out from a start page, with an arrow for each button or link and its label.
  Readers switch between boxes, prototype screenshots and, optionally, the
  equivalent screens of the current live service, so each prototype page can
  be set against the one it replaces. Output is one self-contained HTML page
  served by the prototype, with "Download as PNG", "Copy to Mural" and
  "Copy to FigJam" buttons, generated from a committed JSON model. Use when the user wants to
  "make a sitemap", "map every page in option X", "show all the pages and
  how they link", "one map of the whole service", or wants the prototype's
  pages set against the current service's screens. For scenario-by-scenario
  screen lanes use userflow-diagram.
---

# sitemap-diagram

One map of a whole prototype area. A **hub** (the start page, such as a
service's home page) sits on the left. Each workflow is a grey **band** to its
right, laid out on a column/row grid, with arrows labelled with the button
that leads to the next page.

This skill works alongside **userflow-diagram**, in the same folder of
skills: it uses that skill's screen capture, settings and page header. Below,
**`<skill>`** is this skill's folder and **`<userflow>`** is
`<skill>/../userflow-diagram`.

<!-- repo-only -->
Reference build: `/docs/certificates-of-compliance/audits/allocation-sitemap-csoc`. Its model,
`app/docs/certificates-of-compliance/audits/allocation-sitemap-csoc.sitemap.json`, is the worked
example. Copy its shape.
<!-- /repo-only -->

## First-time setup: connect the skill to the project

Run the userflow-diagram skill's first-time setup (in `<userflow>/SKILL.md`):
it checks the project is a GOV.UK Prototype Kit, that Playwright is installed
and that the prototype is running. The sitemap uses the same settings file,
`userflow-diagram.config.json`. Without one, sitemaps are saved to
`app/assets/flows/` and open at `/public/flows/<slug>.html`, like userflow
diagrams.

A `sitemap` block in the settings changes only the sitemap page:
`{ "tag": "…", "backHref": "…", "backLabel": "…", "bodyClass": "…", "chrome": "…" }`.
`tag` is the phase banner tag (default `Sitemap`). The back link defaults to
`homeHref` and `homeLabel`. `chrome` is HTML to use in place of the page
header, for a project whose own router adds one. The HTML is used as it is,
so only use HTML you trust.

Mural needs no setup, as for userflow diagrams. The same `mural` setting
applies.

## Views

| id | Shows | Needs |
|---|---|---|
| `diagram` | A box per page, styled by node type | Nothing, only the model |
| `shots` | The top 1000px of each prototype page | A userflow capture that reaches every page |
| `live` | The equivalent screen from another service, such as the live service | A PNG in the project per node (`live`), or `liveNote` where none exists |

The model's `views` array sets which views are drawn, what their radio
labels say and what order they come in. `defaultView` sets the one shown
first. A diagram-only sitemap needs no captures, and no running prototype.

A **Download as PNG** button beside the legend saves whichever view is
showing as `<slug>-<view>.png`, at up to 2× (lower on very large maps, to keep
within browser canvas limits). **Copy to Mural** copies the view on show,
with the map title, band titles, page titles and subs, frames or
screenshots, and arrows, all inside one Mural area. **Copy to FigJam**
copies the same view as FigJam objects: boxes or screenshots, text, and
connectors joined to them. All are client-side and need no libraries.
Copy to Mural and Copy to FigJam on the `live` view put screenshots of the
live service on that board: only copy it when those screens show test data.

## Workflow

Keep intermediates in a scratch folder. Only the model, any extra capture
manifest, `live` PNGs and the built HTML go into the project.

### 1. Agree the scope
If the user hasn't given one, ask for the URL of the root page the map starts
from. That page is the hub. (The `userflow-diagram` skill asks this up front
and hands over here when the user picks "All user flows".) Establish which
workflows become bands, and whether a current-service comparison (`live`) is
wanted. Read the routes and templates to find each page's real URL and the
button that leads on from it. Only ask the user if the scope is genuinely
unclear.

### 2. Write the model
Save it beside where the page is built, with `.sitemap.json` in place of
`.html` (by default `app/assets/flows/<slug>.sitemap.json`):

```json
{
  "title": "[Heading]",
  "description": "[One-line summary]",
  "topic": "<topic>",
  "slug": "<slug>",
  "date": "YYYY-MM-DD",
  "intro": "{pageCount} [Body]",
  "links": [ { "text": "[Link text]", "href": "/..." } ],
  "mapLabel": "[Accessible name of the map]",
  "views": [
    { "id": "diagram", "label": "[Boxes]" },
    { "id": "shots", "label": "[Prototype screenshots]", "labelSuffix": ", shown as screenshots" },
    { "id": "live", "label": "[Current service screenshots]", "labelSuffix": ", ..." }
  ],
  "defaultView": "diagram",
  "legend": { "hub": "...", "page": "...", "decision": "...", "outcome": "...", "external": "..." },
  "footnote": "[Body]",
  "captures": [ "<journeys>.flow.json" ],
  "hub": { "id": "index", "title": "...", "sub": "...", "url": "/...", "shot": "<group>|<scenario>|<step>", "live": "app/assets/images/<slug>/current-service--home.png" },
  "bands": [
    {
      "id": "workflow-a", "title": "[Workflow name]",
      "nodes": [
        { "id": "list", "type": "hub", "col": 0, "row": 0, "title": "...", "sub": "...", "url": "/...", "shot": "...", "live": "..." },
        { "id": "done", "type": "outcome", "col": 1, "row": 0, "title": "...", "liveNote": "Not captured on the current service" }
      ],
      "edges": [ { "from": "list", "to": "done", "label": "[Button text]" } ]
    }
  ]
}
```

Model rules:
- **Node `type`**: `hub` (where a workflow starts, blue frame), `page`,
  `decision` (a question or confirmation, orange left edge), `outcome` (the
  result of a decision, a green pill), `external` (outside the area, dashed).
- **Layout**: `col` and `row` place a node on its band's grid. The band's
  first node is where the hub's arrow lands, so list it first. Branches go on
  new rows.
- **Edges**: curve left to right by default. `"route": "down"` draws a
  vertical arrow to a node in the row below. `"route": "under"` loops under
  the band, for going back to an earlier page. `"style": "dashed"` is a
  system redirect with no click.
- **`url`** makes the node a link to the prototype page. Omit it on
  outcomes that are only reached through a POST.
- **`shot`** is `"<group>|<scenario name>|<step id>"` from a userflow capture
  (see step 3). **`live`** is a project path to a PNG, of any width or pixel
  ratio. Every image is cropped to the same proportion.
- **Copy**: `intro` (`{pageCount}` counts every node that is not an outcome),
  `links`, `legend`, view labels, `footnote`, and every node and edge label
  are **new copy you are writing**. For a new sitemap, use bracketed
  placeholders or copy the prototype's own button text verbatim<!-- repo-only -->, and run the
  `content-designer` agent over them<!-- /repo-only -->. Leave out any `legend` entries whose
  node types are not used.
- **No meta-copy**: state what the map shows, not how to read the document.
- `storageKey` (optional) is where the browser remembers the chosen view.
  It defaults to `sm-view-<slug>`.

### 3. Capture (for the `shots` view only)
Reuse the userflow-diagram capture. Write or reuse a `.flow.json` whose
scenarios drive every page the map shows. Driving each journey for real
means result pages come with their success banners. Pages that no journey
reaches (the hub, a workflow with no decision) go in a small
`-extra.flow.json`. The prototype must be running.

```
CAPTURE_SCALE=1 node <userflow>/capture-flow.js <journeys>.flow.json <scratch>/shots
CAPTURE_SCALE=1 node <userflow>/capture-flow.js <slug>-extra.flow.json <scratch>/shots-extra
```

Each captured step is keyed `group|name|id`. Copy these keys into the
nodes' `shot` values exactly.

For the `live` view, save a screenshot of each equivalent live screen in the
project, for example `app/assets/images/<slug>/current-service--<page>.png`.
These are committed with the project, so only use screens that show test or
made-up data. Check each one by eye for real people's names, emails,
addresses or references before saving it.
Screens of a live service that needs a login come from the `capture-a-site`
skill. Never ask for or handle login details.
<!-- repo-only -->
In this repo, reuse the "before" screenshots the gap audits already hold,
and add new ones under `app/assets/images/docs/<slug>/current-service--<page>.png`.
<!-- /repo-only -->

### 4. Build
```
node <skill>/build-sitemap.js <slug>.sitemap.json [<scratch>/shots <scratch>/shots-extra]
```
Writes `<slug>.html` next to the model and prints its address.
`! no screen for "<key>"` means a `shot` key matches no capture, or a `live`
path is missing. The node then shows "Not captured". Fix the key before
you hand over, unless that gap is intended.

### 5. Verify visually
Screenshot the served page and read the image:

```
node -e "require('playwright').chromium.launch().then(async b => { const p = await b.newPage({ viewport: { width: 1400, height: 1000 } }); await p.goto(process.argv[1]); await p.screenshot({ path: process.argv[2] }); await b.close() })" <baseUrl><url> <scratch>/verify.png
```

Check that no node overlaps another, that arrow labels do not sit on top of
each other, and that bands read left to right. Move `col`/`row` or change an
edge's `route` to fix clashes, then rebuild.

### 6. Hand over and commit
Give the user the page's address. Commit the model, any extra flow manifest,
new `live` PNGs and the `.html` together.
<!-- repo-only -->
This is a docs change, so it needs no change record.
<!-- /repo-only -->

## Keeping it current
Pages change, so re-run steps 3 and 4 after a design change. If only the
model changed (labels, layout, `live` paths), the diagram view rebuilds
without captures. Rebuilding the image views still needs the captures,
because the builder embeds every tile — unless the screens themselves have
not changed: then `--reuse-images <slug>.html` (copy the current page to a
scratch folder first) takes the tiles from the previous build, matched by
position, so a change to the page code or copy rebuilds with no capture.

The browser code for Copy to Mural, Copy to FigJam and Download as PNG is
shared with userflow-diagram, whose SKILL.md documents both clipboard
formats.

## Notes
- Geometry lives in the `VIEWS` constant in `build-sitemap.js`. Tiles are 260px
  wide, cropped to the top 1000 CSS px of a 1280px-wide page.
- Every tile is written as a PNG file, downscaled to twice the tile width, to
  the `images` setting (default `app/assets/images/docs/<slug>/`, named by
  content so an unchanged screen keeps its file) and linked from the page —
  never inlined. A rebuild deletes the tile files the page no longer links to.
- Needs `playwright` in the project, loaded from there wherever the skill is
  installed. Run the script from the project root.
