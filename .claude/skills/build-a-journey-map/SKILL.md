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

Both headers still pin, but by different mechanisms, and the reason matters:

- **Lane labels pin left** via `position: sticky; left: 0` — plain CSS, because
  `.jm-scroll` *is* the horizontal scrollport they pin against.
- **The phase + stage header block pins to the top of the page** via the
  `translateY` script at the foot of the template. **CSS sticky cannot do this.**
  `.jm-scroll` has `overflow-x: auto`, which per spec forces `overflow-y` to
  compute from `visible` to `auto` — so it is the nearest scrollport on *both*
  axes, and `top: 0` resolves against it rather than the viewport. With no height
  cap it has no vertical scroll range, so sticky headers would never move.

The old direct-registration map bought vertical stickiness with `max-height:
85vh`, which is exactly what caused the nested scrollbar. Copy the script; don't
reach for `position: sticky` to replace it.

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
data / Certificates of compliance). Only add them when the map spans genuinely
distinct processes. `<div class="jm-cell jm-phase-head" style="grid-column: span 4;">`
— the spans must total N.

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

## Editing an existing map

The seven non-direct-registration maps were **generated** from a JSON model by
`generate-journey-maps.js`, which lives in a session scratchpad, not the repo:
`/private/tmp/claude-501/-Users-alexcolbeck-Github-regulator-responsibility-prototype/b4a6cecb-*/scratchpad/`
(`models-final.json` = 7 team models, `tightened.json` = all 8 lanes with
provenance). Direct registration is hand-written HTML and is **not** emitted by
that generator.

So before editing:

- **Direct registration** — edit the HTML directly. It is the source of truth.
- **Any of the other seven** — check whether the scratchpad still exists.
  `/tmp` is ephemeral and will be cleared eventually. If the generator is still
  there, edit the model and re-run, or a hand-edit gets silently reverted on the
  next regeneration. If it's gone, the HTML has become the source of truth —
  edit it directly, and say so to the user, because the eight files will then
  drift apart.

## Output location

`app/docs/caseworking/flows/<team>-journey-map.html`, served at
`/docs/caseworking/flows/<team>-journey-map` — the docs route auto-discovers
files, so there is no index to update. Set `<meta name="artifact-type"
content="flow-map">` and `artifact-date` to the build date.

Tell the user the URL when done.
