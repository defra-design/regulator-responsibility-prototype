# Change records

One file per piece of work. A record is what a Business Analyst reads at
`/changes/<slug>` to understand what changed and why, without clicking through
the prototype — it does the job a pull request body would, except it is served
by the prototype itself, so it needs no GitHub access to the private repo.

Records are read from disk on every request by `app/utils/find-changes.js`, so
a new one is live as soon as it is saved. No build step, no restart.

## When you need one

For **user-facing design changes**. Not for docs edits, refactors with no
visual change, or data fixes — those still appear on the milestone cards via
their commit description, which is enough.

## Writing one

See `app/data/changes/admin-user-in-workload-and-assign.json` for a real
example, and the "Recording changes" section of `CLAUDE.md` for the full
process.

```json
{
  "slug": "unassign-from-admin-search",
  "title": "Admin users can unassign a case from search results",
  "type": "new",
  "categories": ["logic"],
  "date": "2026-07-16",
  "why": "One plain sentence saying what was wrong.\n\n**The problem**\n\n- A short bullet per problem.\n\n**What changed**\n\n- A short bullet per change.",
  "milestones": ["coc-iteration-2"],
  "needs": ["CWM-08"],
  "pages": [
    { "label": "Admin user search results", "url": "/v3/.../search" }
  ],
  "beforeAfter": [
    {
      "label": "Search results",
      "before": "changes/unassign-from-admin-search/before--search-results.png",
      "after": "changes/unassign-from-admin-search/after--search-results.png"
    }
  ]
}
```

| Field | Notes |
|---|---|
| `slug` | Must match the filename, and the `Change:` trailer on each commit in the piece of work. That trailer is what groups the commits together. |
| `title` | Short, verb-led action describing what changed — e.g. "Move cancelled submissions to their own table". This is what shows on the card. |
| `type` | One of `bug` (a data or logic defect), `fix` (a smaller correction or consistency tidy-up), `change` (an adjustment to existing design) or `new` (new functionality). Renders as a coloured tag (red / blue / yellow / green) above the title on the card and at `/changes`. |
| `categories` | Optional array of design-type categories — the *nature* of the change, a separate axis from `type`. Any of `visual` (how it looks), `logic` (how it behaves) or `content` (the words). A change can carry several — e.g. `["logic", "visual"]`. Renders as grey 14px tags next to the type tag. Omit if none apply. |
| `date` | `YYYY-MM-DD`. Write it when you create the record, then leave it alone. What the card and `/changes` show is the date of the **newest commit** carrying this `Change:` trailer, so the date moves as the work does; this field is only the fallback for a record written before its first commit is in the changelog. |
| `why` | Markdown, rendered through the `markdown` filter. The bit that matters — a BA can read the diff, they cannot read your reasoning. **Short, simple language and bullet points** — see "Writing the why" below. |
| `milestones` | Optional. Leave it out and the milestones are inferred from the folders the commits touched. Set it to override — useful when a shared include change touches three folders but is really about one. `[]` means the change belongs to no card and shows only at `/changes`. |
| `needs` | Optional. User-need IDs from `/docs/caseworking/research/regulator-user-needs`. Omit if the change meets none — don't invent one. |
| `requirements` | **Always optional — an addition, never a gate.** Where the ask came from: `{ label, url }` each, e.g. a Jira ticket or a Confluence page. The rest of the record says what was built; this says who asked for it, so a BA can open the ticket instead of reconstructing the ask from the design. Renders under "Where it changed", opening in a new tab. Most changes here start from a design decision rather than a ticket, and those records are complete without one — add it if a ticket is in hand, otherwise leave the field out. Never chase one. |
| `summary` | Optional. One or two sentences under the title saying what the feature is, for a reader who has not seen it. |
| `comparison` | Optional. `{ title, description, groups: [{ title, note, items: [{ label, url, image, alt }] }] }`: one group per change under the why, each a two-column table of labelled screenshots, e.g. production now against the prototype. A group with only a `note` says why there is no picture. |
| `pagesHeading` | Optional. Replaces the "Where it changed" heading, e.g. "Scenarios" when `pages` lists one example per scenario. |
| `docLayout` | Optional `true`. Lays the page out like a docs page: wider, with the contents list outside a narrower reading column that holds the title. |
| `hideSections` | Optional. Leaves sections off this record's page: any of `userflow` (the link under the summary stays), `where-it-changed`, `before-and-after`, `milestones`, `commits`, `technical-detail`. The data stays, so the milestone cards still pick the record up. |
| `whyHeading` | Optional. Replaces the "Why" heading, e.g. "What needs to change in production" when the record hands a change over to build. |
| `userStories` | Optional array of plain sentences, e.g. "As a regulator, I want … so that …". Renders under "User stories" after the why. |
| `businessRules` | Optional markdown: the logic the change follows, for a BA to check against requirements. `###` subheadings, bullets and tables render in GOV.UK style. Renders under "Business rules". Not counted in the why's word limit. |
| `processDiagrams` | Optional. Business process diagrams, `{ title, description, mermaid }` each, where `mermaid` is a Mermaid flowchart. Give `screens` (`[{ label, image, alt }]`, images relative to `app/assets/images`) in place of `mermaid` to show cropped page shots instead, for a worked example. Renders under "How it works", before the business rules. |
| `pages` | Deep links to what changed, so a BA can go straight there. A page can also carry `image` (relative to `app/assets/images`) and `alt`, shown under its link. |
| `beforeAfter` | Paths relative to `app/assets/images`, produced by `npm run capture-change`. **Always crop** — see "Capturing the shots" below. |
| `samples` | Optional. Pictures of what the change *produces*, where a before/after of the page cannot show it — the columns in a CSV export being the case it was built for. `{ label, image, caption, alt, url }` each; `image` is relative to `app/assets/images`. Renders under "What you get". Add `url` where the sample pictures a page a reader should be able to open — the label becomes a link to it, which is what makes a record showing two design options usable. Produce the images with `npm run capture-csv-preview` — see below. Set `fit: true` where the sample is a picture of a page rather than a wide export: it then scales to the width it sits in instead of scrolling, which is what a page shot needs. |

## Capturing the shots

**Always crop to the part that changed.** Pass `--section` or `--selector` to
`capture-change`, and pass the *same* flag to both `before` and `after` so the
pair lines up:

```
npm run capture-change -- <slug> before <page-url> "<label>" --section="Team workload"
npm run capture-change -- <slug> after  <page-url> "<label>" --section="Team workload"
```

- `--section="Team workload"` — a heading and its content, down to the next
  rule or heading. Right for GOV.UK pages, whose sections are an `<h2>` and an
  `<hr>` with nothing wrapping them.
- `--selector=.v3-allocation-panel` — the first element matching a CSS
  selector, when there is a wrapper to aim at.

An uncropped pair is two near-identical full pages with the change buried
somewhere in the middle, and a record several screens tall before it gets to
the point. Cropping took one record's shots from 5,602px to ~660px.

### Showing what a download contains

When a change adds or alters a file export, the question everyone asks is
"what's in the file?" — and a before/after of the page shows the link, not the
columns. `capture-csv-preview` fetches the CSV the prototype actually serves and
renders it as a table, so the picture cannot drift from the route:

```
npm run capture-csv-preview -- <slug> "<csv-url>" "<label>" [--rows=6]
```

It writes `csv--<label>.png` next to the before/after shots. Add each to
`samples`, and **write the `alt` out in full, naming every column** — the whole
point of the image is the field list, and a screenshot of a table is otherwise a
dead end for anyone not looking at it. One capture per variant where the columns
differ (per tab, per user type), not one per file the route can emit.

The before shot comes from git once the work is done: `--from=<commit>` puts the
files under `app/` that changed since that commit back as they were, captures,
and puts every file back. It refuses if any of those files has uncommitted
changes, so nothing is lost:

```
npm run capture-change -- <slug> before <page-url> "<label>" --section="..." --from=<pre-change-sha>
```

The dev server serves the old design to anyone looking for those few seconds.

## Writing the why

Short, simple language and bullet points. A BA is scanning this to update
requirements, not reading an essay.

- **Open with one plain sentence** saying what was wrong. It has to work alone:
  `/changes` shows the first paragraph as the summary, via the `firstParagraph`
  filter, so a bullet or a bold heading first renders as literal markdown there.
- **Then bullets**, grouped under bold labels — `**The problem**`,
  `**What changed**`, and `**Also**` for supporting fixes that came along.
- **One point per bullet.** Short sentences. Break a long one in two.
- **Give the numbers.** "The Pending total said 60. The Assigned figure said
  65." beats "the totals did not reconcile".
- **No jargon, no function names, no file paths.** The reader does not read the
  code. Say "the assign list", not `getAssignableMembers`.
- **Say what is a placeholder** and what is real, so nobody writes a
  requirement around `[My name]`.

Prose paragraphs are the old house style — bullets replaced them because a BA
has to scan a record, spot what moves a requirement, and get out.

**Length: roughly 250–300 words, at most four bold-labelled sections.** Records
grow without anyone deciding to grow them — a change gets built over several
turns and each turn adds its bit. One reached eight sections and 700 words
before it was cut to 275 with no loss a reader would notice. Over budget
usually means one of these has crept in:

- **Verification evidence** — that row counts were checked against the screen,
  or a sort was re-run to prove it held. That is how the writer got confident,
  not something the reader acts on. Say the behaviour, not the proof.
- **Superseded designs** — an option built and replaced inside the same piece of
  work never reached anyone. Mention it only where someone might still meet it.
- **Exhaustive field lists** — give the rule plus the exceptions, not three
  near-identical lists. Anyone needing the exact set can open the thing.
- **The problem twice** — the opening sentence already carries it, so a
  `**The problem**` section that restates it earns nothing.

What always earns its place: what changed, what the user now gets, anything
departing from a written requirement and why, and open questions owned by
someone else. Put each point in the section a reader would look for it in.

Files starting with `_` and anything that is not `.json` are ignored, so this
README is safe here.
