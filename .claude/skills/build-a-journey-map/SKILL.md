---
name: build-a-journey-map
description: >
  Build a swimlane journey map for a regulator team or process: stages across
  the top, frontstage / backstage / pain points / opportunities as lanes, every
  single item provenance-tagged back to a research or guidance source. Output is
  one HTML artefact in the docs library, generated from a JSON model (viewable
  at /docs/caseworking/flows/<key>-journey-map). Use when the user wants to "map the X team's
  journey", "build a journey map", "swimlane the annual cycle", "show how team X
  works today", or wants an as-is map of a process to find pain points and
  opportunities. Not for click-through prototype flows — use userflow-diagram
  for those.
---

# build-a-journey-map

Produce an **as-is swimlane journey map**: what happens, who does it, where it
hurts, and what we could do about it — with every claim traceable to a source
document.

## How a map gets built

**Every map is generated. You write a model, not HTML.**

```bash
node scripts/generate-journey-maps.js \
  app/docs/caseworking/flows/_models.json \
  app/docs/caseworking/flows/
```

| | |
|---|---|
| **Models** | `app/docs/caseworking/flows/_models.json` — one entry per team, all eight |
| **Framework** | `scripts/generate-journey-maps.js` — the only copy of the HTML/CSS |
| **Behaviour** | `app/assets/javascripts/journey-map.js` — header pinning, Copy to Mural |
| **Output** | `app/docs/caseworking/flows/<key>-journey-map.html` — **all eight generated, never hand-edited** |

So:

- **Adding a map** = add a model to `_models.json`, run the generator. Nothing else.
- **Changing one map's content** = edit its model, regenerate.
- **Changing the framework** (layout, CSS, a lane) = edit the generator, regenerate all eight. They cannot drift.
- **`reference-markup.html`** in this folder is an annotated read of the emitted
  markup, for understanding the structure. **Never hand-build from it.**

Read the closest existing model before starting a new one. Your job is almost
entirely steps 1–3 below — the evidence. The generator does the rest.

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
| `govuk-tag--grey` `MON-01`, `INV-01`, `CWM-02` | The user need this opportunity meets | Opportunity items |

Cite user-need IDs from `/docs/caseworking/research/regulator-user-needs`
(`MON` monitoring and auto-flagging, `CWM` casework management, `INV` active investigation and comparison, `ENG` engagement and contact, `AUD` audit inspection, `NFR` cross-cutting and non-functional; two-digit numbers such as `CWM-04`)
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

Write the model, not markup. Add an entry to `_models.json` and run the
generator; it lays out the grid, picks the icons, and emits every lane.
`sources.md` documents the full model shape.

The rest of this section is what the generator is doing on your behalf — read it
when changing the framework or debugging a map that looks wrong, not when
writing a model.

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
sideways. The generator derives both of these from the stage count — you only
touch them if you're changing the framework:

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
- Cards keep their lane colour, so a card loose on a board still reads as
  frontstage/backstage/pain/opportunity/gap.

**`murally.widget.TextWidget` with `textType: 'stickyNote'`.** Both halves are
load-bearing and were established by pasting into a real board:

| textType | What Mural does with it |
|---|---|
| `stickyNote` | Renders the `<html v="1">` markup, honours opaque colour and arbitrary width. **Correct.** |
| `realNote` | Pastes, but prints the raw `<html…>` as literal text — its `text` is a plain string |
| `text` | Never arrives |

> **You cannot verify this from here.** A successful `navigator.clipboard.write`
> proves nothing: `text: 'text'` wrote 108 valid widgets and pasted as nothing at
> all, and `realNote` pasted as visible tag soup. Both passed every check short of
> a real board. If you change the widget config, paste
> `/public/journey-map-mural-test.html` into Mural and read the result — it
> labels each variant with its own config. Treat "unverified" as "broken".

### 7. Close the map

- **Evidence gaps section** (if the map has a gap lane) — each gap gets a
  `jm-would` line: "Would inform: …". A gap nobody would act on isn't worth
  listing.
- **Sources section** — every doc cited anywhere in the map, once.
- **Companion links** to sibling maps where journeys hand off.

### 8. Review before you commit

Run these; each has caught a real defect:

- **`git diff` shows only what you meant to change.** The single best check.
  A framework change should touch all eight; a content change, exactly one.
- Every `source` resolves to a real doc (`ls app/docs/<path>.*`) and the
  `sourceSection` exists in it.
- No pain point cites a product, problem-statement or analysis doc.
- Read it at `/docs/<topic>/flows/<slug>` and scroll both axes: the header block
  should hold at the top of the page while the map is in view and release at its
  foot, the lane labels should hold at the left, and neither should be painted
  over by the lane cards sliding under them.
- Spawn `content-designer` on the copy you wrote (all copy here is new, so the
  "never change existing copy" rule doesn't bite — but everything lifted from
  research stays verbatim).

Then commit in one feature-scoped commit.

## Editing an existing map

**Never edit the HTML — all eight files are generated output and your change
will be overwritten.** Edit the model in `_models.json` and regenerate.

After regenerating, check `git diff` touches only what you intended. The maps
are content-heavy and a framework change can move a card you never meant to
touch. If you changed the framework, expect all eight to change and read one
diff in full before committing.

### Optional framing — the model turns each block on

Direct registration carries none of the evidence framing the other seven do, so
every one of these is optional. Omit the field, and the block isn't emitted:

| Model field | Controls |
|---|---|
| `evidenceLevel` | the Evidence: partial/good tag |
| `scope` | the `govuk-body-l` summary line |
| `evidenceSummary` | the "what research does and doesn't cover" paragraph |
| `scope` or `evidenceSummary` | the "The journey" heading above the map |
| `companionMap: {href, label}` | the "Pain points are grounded only…" paragraph |
| `gaps: []` | the whole Evidence gaps section |
| any stage `gaps` | the Evidence gaps lane, and the "Identified by Claude" clause in the provenance key |
| `phases` | the phase band — and suppresses the blue rule above each stage head |
| `emptyText.<lane>` | that lane's empty-cell text; `""` renders a blank cell |
| `backstageActor` | the Backstage lane sub-label (defaults to the team name) |
| `title`, `metaDescription`, `artifactDate` | the obvious; all have defaults |

## Output location

The generator writes `app/docs/caseworking/flows/<key>-journey-map.html` from
the model's `key`, served at `/docs/caseworking/flows/<key>-journey-map`. The
docs route rebuilds its tree per request, so a new map appears with no restart
and no index to update. Set `artifactDate` on the model to the build date.

Tell the user the URL when done.
