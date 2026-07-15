---
name: build-a-journey-map
description: >
  Build a swimlane journey map for a regulator team or process: stages across
  the top, frontstage / backstage / pain points / opportunities as lanes, every
  single item provenance-tagged back to a research or guidance source. Output is
  one self-contained HTML artefact in the docs library (viewable at
  /docs/<topic>/flows/<slug>). Use when the user wants to "map the X team's
  journey", "build a journey map", "swimlane the annual cycle", "show how team X
  works today", or wants an as-is map of a process to find pain points and
  opportunities. Not for click-through prototype flows — use userflow-diagram
  for those.
---

# build-a-journey-map

Produce an **as-is swimlane journey map**: what happens, who does it, where it
hurts, and what we could do about it — with every claim traceable to a source
document.

The reference implementation is
`app/docs/caseworking/flows/direct-registration-journey-map.html`. Eight maps
exist; read the closest one before starting a new one.

## What this artefact is for

It is an **evidence instrument, not a design**. Its job is to show a team's
current process well enough that a reader can see where the service fails them
and argue about what to build. Two consequences run through everything below:

- **The map may not know things.** An honest gap beats a confident guess.
- **Nothing is asserted without a source.** If no doc says it, it is tagged,
  not stated.

## Non-negotiable rules

These are the rules the eight existing maps were corrected into. Breaking one
silently invalidates the artefact.

1. **Every item carries provenance.** Each `<li>` ends with either a
   `<span class="jm-src">` source link naming the exact doc *and section*, or a
   provenance tag. No bare items.
2. **Pain points come from primary research only** — user research, the
   user-needs register, the teams research, grey-IT feature gaps. Problem
   statements, analysis docs and product docs are opinion layers built *on* the
   research; they are not valid grounding for a pain point. If a pain point has
   no primary-research source, drop it rather than tag it.
   (Opportunities *may* cite product/analysis docs, since they are proposals.)
3. **Never invent evidence from the prototype.** The prototype is a proposal.
   Describing the real RPD service is fine and is what the backstage lane does.
4. **Reproduce user needs and research findings verbatim.** Don't reword,
   correct or improve a finding when lifting it into a card. Re-IDing is fine
   if traceable.
5. **Sentence case for every heading and stage title.**
6. **Plain, unembellished language.** No selling. Frame consequences as risk
   ("with a risk that important tasks are missed"), not as fact.
7. **Verify each source before citing it.** Open the doc, find the section,
   quote its name in the citation. A citation that doesn't resolve is worse
   than no citation.

## Provenance vocabulary

| Marker | Means | Use on |
|---|---|---|
| `jm-src` link + section name | A doc states this | Anything grounded |
| `govuk-tag--yellow` **Inferred** | Claude filled it in, no doc states it | Frontstage/backstage/opportunity items that make the map readable but aren't evidenced |
| `govuk-tag--purple` **Identified by Claude** | A gap this analysis surfaced, not one the docs record | Evidence-gap items only |
| `govuk-tag--grey` `CC1`, `SPV1–3`, `ALLOC-01–22` | The user need this opportunity meets | Opportunity items |

Cite user-need IDs from `/docs/caseworking/research/regulator-user-needs`
(whole-service: `CC`/`SPV`/`TD`/`CWA`/`PAY`/`SAN`; allocation: `ALLOC-01`…`22`)
on opportunities wherever one applies.

A stage with nothing evidenced gets an empty state, never a filled guess:
- `<p class="jm-empty">No action at this stage</p>` — genuinely nothing happens
- `<p class="jm-empty">No research evidence — see evidence gaps</p>` — something
  happens but nothing is recorded
- `<p class="jm-empty">[Pain points to be added]</p>` — placeholder, still open

## Workflow

### 1. Scope the map — ask before building

Establish, in 1–3 questions if not already clear:
- **Which team or process**, and is it one annual cycle, one case, or one
  process end-to-end?
- **Who is frontstage?** Usually the producer. Name them precisely
  ("producer being audited (mostly a direct registrant)").
- **Does it span multiple submission processes?** If yes it needs phase bands
  (see step 4).

### 2. Gather evidence first, structure second

Read the source docs *before* drawing stages — the stages should fall out of
what the research describes, not out of a shape you picked first. See
`sources.md` for the grounding index and what each doc can legitimately support.

Pull into a scratchpad, per candidate stage: frontstage actions, backstage
actions, pain points, opportunities — each with doc + section + whether it's
stated or inferred. **Spawn parallel subagents to read the sources** — one per
doc — asking each to return only items relevant to this team, quoting the
section name. It is faster and stops one long read from crowding out another.

### 3. Rate the evidence

Set an honest overall rating below the H1 and say what's missing in prose:

```html
<p class="govuk-body"><strong class="govuk-tag govuk-tag--yellow">Evidence: partial</strong></p>
```

- **Evidence: partial** (yellow) — research names the team and some pain points
  but not its process steps, volumes, timings or criteria. This is the honest
  rating for most teams; seven of the eight maps use it.
- **Evidence: good** (green) — research describes the process steps themselves.

Follow the tag with one paragraph naming exactly what the research does and
does not cover, then a `govuk-body-l` summary of the journey.

### 4. Build the grid

Copy `template.html`. It merges the newest layout (phase bands, pinned headers)
with the evidence framework (gap lane, gaps section) — the eight live maps each
have only one half, so **template.html is canonical, not any single map**.

#### Scrolling and pinned headers — don't redesign this

The map is **never height-capped**. It runs the full length of the page, so the
page's own scrollbar moves it vertically and only the horizontal scroll is
nested. A `max-height` on `.jm-scroll` gives a scrollbar inside a scrollbar,
which is harder to scroll. Don't add one back.

Both headers pin, but by different mechanisms, and the reason matters:

- **Lane labels pin left** via `position: sticky; left: 0` — plain CSS, because
  `.jm-scroll` *is* the horizontal scrollport they pin against.
- **The phase + stage header block pins to the top of the page** via the
  `translateY` in `journey-map.js`. **CSS sticky cannot do this.** `.jm-scroll`
  has `overflow-x: auto`, which per spec forces `overflow-y` to compute from
  `visible` to `auto` — so it is the nearest scrollport on *both* axes, and
  `top: 0` resolves against it rather than the viewport. With no height cap it
  has no vertical scroll range, so a sticky header would never move.

The old direct-registration map bought vertical stickiness with `max-height:
85vh`, which is exactly what caused the nested scrollbar. It is one or the other
in pure CSS. Keep the script; don't reach for `position: sticky` to replace it.

`.jm-stage-head` and `.jm-phase-head` need `position: relative` + `z-index` so
they paint over the lane cards sliding under them.

The grid is one flat CSS grid; **cells are emitted in DOM order, row by row**.
Every row must have exactly the right number of cells or the whole grid shears
sideways. Set both together:

```css
grid-template-columns: 130px repeat(N, minmax(280px, 1fr));
min-width: <130 + N*280>px;   /* 11 stages → 3210px; 6 → 1810px; 5 → 1530px */
```

Row order: phase band (optional) → stage heads → frontstage → backstage →
pain → opportunities → evidence gaps (optional). Each lane row is a
`jm-lane-label` cell followed by N lane cells.

**Phase bands** group stages into processes (e.g. Registration / H2 packaging
data / Certificates of compliance). `<div class="jm-cell jm-phase-head"
style="grid-column: span 4;">` — **the spans must total N**, or the grid shears
sideways with no error.

Only add them when the map spans genuinely distinct processes, and only when a
source states the grouping. Direct registration has them; none of the other
seven do, because each covers a single process and no research states phases for
those teams. A band that just restates the page title is noise. In the generator
they are driven by an optional `"phases": [{"label": "...", "span": n}]` on the
model, which throws if the spans don't total the stage count.

**The line of visibility** sits between frontstage and backstage: add
`jm-visibility` to every cell of the backstage row, including its label.

**Cross-cutting bands** carry items that apply to every stage rather than one.
They come *after* the lane's N cells, as a `jm-lane-label--cross` label plus one
cell spanning all N:

```html
<div class="jm-cell jm-lane-label jm-lane-label--cross">Across all stages</div>
<div class="jm-cell jm-lane--pain jm-cross-band" style="grid-column: span 11;">
  <ul class="jm-items jm-items--row"> … </ul>
</div>
```

Use them for anything true of the whole journey — grey IT, no single producer
view, stale data. Don't repeat a cross-cutting item in individual stages.

### 5. Write the stage heads

Each stage head is a numbered sentence-case title with an icon, a timing line
and a one-sentence summary that **names the friction**, not just the activity:

> "The submission arrives in RPD and the team allocates it to a caseworker in
> spreadsheets, because RPD has no case allocation support."

Where timing isn't evidenced, say so in the timing line: "duration not
evidenced". Icons available: `clipboard` `inbox` `check-square` `message`
`package` `award` `user` `settings` `alert` `bulb` `help`.

### 6. Write the lane cards to the house style

The two kinds of lane read differently, and mixing them is the most common
drift:

| | Frontstage / backstage | Pain points / opportunities / gaps |
|---|---|---|
| Form | Verb-led, third person, ~10 words | Full sentence |
| Full stop | **No** trailing full stop | **Yes** |
| Content | Only what the actor *does* | The problem or proposal, with its consequence |

> Frontstage: "Submits registration data, first set of packaging data and registration fee"
> Backstage: "Team leaders check RPD manually for new work to allocate"
> Pain: "RPD does not surface what needs actioning, so team leaders manually check it to find new work, with a risk that important tasks are missed."

Keep the *why*, the *where* and the system's behaviour out of the action lanes —
they belong in the stage summary or the pain lane. No meta-copy anywhere
explaining how to read the map.

#### Copy to Mural

Every map carries a **Copy to Mural** button — workshops run on Mural, and a
map nobody can pull onto a board gets redrawn by hand.

```html
<button type="button" class="govuk-button govuk-button--secondary" data-copy-mural>Copy to Mural</button>
<script src="/public/javascripts/journey-map.js"></script>
```

That is the whole integration; the script finds the button and the grid. How it
works, in case it breaks:

- It writes **Mural's own clipboard format** — `text/html` containing
  `<murally hiddenContent="mly://<base64 widget JSON>">` — reverse-engineered
  for the userflow diagrams (see `.claude/skills/userflow-diagram/SKILL.md`, and
  `app/assets/clipboard-inspector.html` to re-derive it against a fresh copy).
  **Undocumented — Mural can change it without notice.**
- It builds widgets from the map's **rendered geometry**, reading each cell's
  bounding rect, so the paste matches what's on screen and can't drift from it.
  This is why it works for the hand-written DR map and the generated seven alike
  with no model.
- **`murally.widget.TextWidget` only** — the one type proven to paste as
  editable text. Don't introduce widget types you haven't verified against a
  live board.
- Cards keep their lane colour, so a card loose on a board still reads as
  frontstage/backstage/pain/opportunity/gap.

### 7. Close the map

- **Evidence gaps section** (if the map has a gap lane) — each gap gets a
  `jm-would` line: "Would inform: …". A gap nobody would act on isn't worth
  listing.
- **Sources section** — every doc cited anywhere in the map, once.
- **Companion links** to sibling maps where journeys hand off.

### 8. Review before you commit

Run these; each has caught a real defect:

- **Count the cells.** `grep -o 'class="jm-cell' file.html | wc -l`. Every row
  must consume exactly N+1 columns, so the total is fixed:
  - full lane row (frontstage / backstage / pain / opportunity / gap) = `1 + N`
  - stage-head row = `1 + N`
  - phase row = `1 +` (number of phase heads, whose spans total N)
  - cross-cutting band = `1 + 1` (label + one cell spanning N)

  Direct registration: phase 4, heads 12, frontstage 12, backstage 12,
  pain 12+2, opportunities 12+2 = **68**. A row one cell short doesn't error —
  it silently shears every row below it sideways.
- Every `jm-src` href resolves to a real doc (`ls app/docs/<path>.*`) and the
  quoted section exists in it.
- No pain point cites a product, problem-statement or analysis doc.
- Read it at `/docs/<topic>/flows/<slug>` and scroll both axes: the header block
  should hold at the top of the page while the map is in view and release at its
  foot, the lane labels should hold at the left, and neither should be painted
  over by the lane cards sliding under them.
- Spawn `content-designer` on the copy you wrote (all copy here is new, so the
  "never change existing copy" rule doesn't bite — but everything lifted from
  research stays verbatim).

Then commit in one feature-scoped commit.

## Editing an existing map — know which half you're in

The eight maps have **two different sources of truth**. Get this wrong and your
work is silently reverted.

| Map | Source of truth | How to edit |
|---|---|---|
| `direct-registration` | The HTML itself | Edit the HTML directly |
| The other seven | `app/docs/caseworking/flows/_models.json` | Edit the model, then regenerate |

```bash
node scripts/generate-journey-maps.js \
  app/docs/caseworking/flows/_models.json \
  app/docs/caseworking/flows/
```

Hand-edit one of the seven and the next regeneration overwrites it. The
generator does not emit the direct registration map, so it is safe to run.

**Shared behaviour lives in one place:** `app/assets/javascripts/journey-map.js`
(served at `/public/javascripts/journey-map.js`) holds the header pinning and
the Copy to Mural export for all eight. Fix it there, not in a map.

After changing the generator, regenerate and check `git diff` touches only what
you intended — the seven maps are content-heavy and it is easy to move a card
you didn't mean to.

## Output location

`app/docs/caseworking/flows/<team>-journey-map.html`, served at
`/docs/caseworking/flows/<team>-journey-map` — the docs route auto-discovers
files, so there is no index to update. Set `<meta name="artifact-type"
content="flow-map">` and `artifact-date` to the build date.

Tell the user the URL when done.
