---
name: record-a-change
description: >
  Record a user-facing design change so a Business Analyst can keep
  requirements in step with the prototype without clicking through it. Runs the
  whole process in order: capture the before screenshot (cropped) BEFORE
  editing, build with a Change: trailer on every commit, capture the after,
  write the record at app/data/changes/<slug>.json, check whether it supersedes
  an earlier record, regenerate the changelog.
  Use when starting any user-facing design change, or when the user says
  "record this change", "write a change record", "capture before and after",
  "add this to /changes", or asks what changed on a milestone card. Invoke this
  BEFORE editing the template — step 1 cannot be done later.
---

# record-a-change

A Business Analyst has to keep requirements in step with a prototype doing ~400
commits a month. They should be able to open the most recent change, see what
changed and why, and update the requirement — **without clicking through the
prototype and without GitHub access to the private repo**.

That is what a change record is. It does the job a PR body would, but it is
served by the prototype itself at `/changes/<slug>`.

There are no PRs and no feature branches here — see
`feedback-commit-to-main-no-branches`. **The record IS the PR body.**

## When you need one

**User-facing design changes.** Not docs edits, refactors with no visual
change, or data fixes — those still surface on the milestone cards via their
commit description, which is enough. Don't let the overhead swamp the repo.

If unsure: would a BA have to change a requirement because of this? If yes,
record it.

## The process, in order

**Step 1 is not optional and cannot be done later.**

### 1. Capture the before — FIRST, and CROPPED

```
npm run capture-change -- <slug> before <page-url> "<label>" --section="<heading>"
```

`<page-url>` is a **path starting with `/`** (e.g. `/v3/.../certificates?tab=mine`),
not a full `http://localhost:3000/...` URL — the script rejects the latter with
its usage message.

Once you edit the template the old design is **gone from the working tree**.
Skipping this means reconstructing it from an earlier commit (recovery route
below) — far more work than the 20 seconds it takes now.

Requires the dev server (`npm run dev`, localhost:3000). This machine often
runs several prototype-kit servers at once, including other repos and other
sessions' worktrees — map port→pid→cwd with `lsof` before starting or killing
anything.

**Always crop.** Pass `--section` or `--selector`, and pass the **same flag to
both before and after** so the pair lines up:

- `--section="Team workload"` — a heading and everything under it, down to the
  next rule or heading. Right for GOV.UK pages, whose sections are an `<h2>`
  and an `<hr>` with no wrapper element to aim at.
- `--selector=.v3-allocation-panel` — the first element matching a CSS
  selector, when there is a wrapper.

An uncropped pair is two near-identical full pages with the change buried
somewhere in the middle, and a record several screens tall before it gets to
the point. One record's shots went from 5,602px to ~660px by cropping.

The flag is optional and the script **succeeds silently without it** — which is
exactly why this gets missed. Decide the crop target before you capture.

### 2. Build it

Small, feature-scoped commits as usual — one logical change each. **Every
commit in the piece of work carries a `Change:` trailer.** That trailer is what
groups them into one change; it is the only mandatory addition.

```
feat(allocation): add unassign action to admin search results

Why admin users had no way to reverse a mis-assignment without opening
the case detail page.

Change: unassign-from-admin-search
Needs: ALLOC-14
```

Keep writing bodies well — where no record exists, the commit body **is** what
the milestone card shows.

### 3. Capture the after

```
npm run capture-change -- <slug> after <page-url> "<label>" --section="<heading>"
```

Same flags as step 1. Then **look at both images** (Read them) before writing
the record — a crop that missed, or a shot taken against a stale session, is
obvious in the picture and invisible in the tool output.

### 3b. If the change touches a file download, capture what's in the file

A before/after shows the link, not the columns — and "what's in the file?" is
the first thing anyone asks. Fetch the CSV the prototype actually serves and
render it:

```
npm run capture-csv-preview -- <slug> "<csv-url>" "<label>" [--rows=6]
```

Writes `csv--<label>.png` beside the before/after shots. Add each to `samples`
in the record. One capture per variant where the columns actually differ (per
tab, per user type) — not one per file the route can emit.

**Write the `alt` out in full, naming every column.** The image exists to show
the field list; without that, a screenshot of a table tells a screen-reader user
nothing.

### 4. Write `app/data/changes/<slug>.json`

Fields and the full table: `app/data/changes/README.md`. Canonical example:
`admin-user-in-workload-and-assign.json`. Records are read from disk per
request, so it is live as soon as it is saved — no build, no restart.

- **`title`** — a short, verb-led action, e.g. "Move cancelled submissions to
  their own table". This is what shows on the card and at `/changes`.
- **`type`** — one of `bug` (a data or logic defect), `fix` (a smaller
  correction or consistency tidy-up), `change` (an adjustment to existing
  design) or `new` (new functionality). Renders as a coloured tag
  (red / blue / yellow / green) above the title.
- **`categories`** — optional array describing the *nature* of the change, a
  separate axis from `type`: any of `visual` (how it looks), `logic` (how it
  behaves), `content` (the words) or `data` (the underlying values). A change
  can carry several, e.g. `["logic", "data"]`. Renders as grey tags next to the
  type tag. Omit if none apply — don't force one.

**The `why` is the bit that matters.** A BA can read the diff; they cannot read
your reasoning. House style is **short, simple language and bullet points**:

- **Open with one plain sentence** saying what was wrong. It must stand alone —
  `/changes` renders the first paragraph as the row summary through the
  `firstParagraph` filter, which strips markdown. Lead with a bullet or a bold
  heading and it shows as literal markup in the list.
- **Then bullets**, grouped under bold labels: `**The problem**`,
  `**What changed**`, `**Also**` for supporting fixes that came along.
- **One point per bullet.** Short sentences. Break a long one in two.
- **Give the numbers** — "The Pending total said 60. The Assigned figure said
  65." beats "the totals did not reconcile".
- **No jargon, no function names, no file paths.** The reader does not read the
  code. Say "the assign list", not `getAssignableMembers`.
- **Flag placeholders** so nobody writes a requirement around `[My name]`.

Prose paragraphs are the old style. Bullets replaced them because a BA scans a
record, spots what moves a requirement, and gets out.

**Keep it to a scan — roughly 250–300 words, at most four bold-labelled
sections.** Records grow without anyone deciding to grow them: a change gets
built over several turns, each turn adds its bit, and the record ends up an
essay nobody reads. One reached eight sections and 700 words before it was cut
back to 275 with no loss a reader would notice. If you are over, you are almost
certainly carrying one of these:

- **Verification evidence.** That you checked row counts against the screen, or
  re-sorted and re-downloaded to prove the order held, is how *you* got
  confident. It is not something the reader acts on. Say the behaviour, not the
  proof.
- **Superseded designs.** An option that was built and replaced within the same
  piece of work never reached anyone. The record describes the current state.
  Mention an earlier design only where someone might still run into it.
- **Exhaustive field and column lists.** State the rule that generates them plus
  the exceptions — "the tab's on-screen columns, then contact name, email and
  phone; Accepted carries no contacts" — not three near-identical lists. Anyone
  needing the exact set can open the thing.
- **The problem said twice.** The opening sentence already carries it. A
  `**The problem**` section that restates it earns nothing.

What always earns its place: what changed, what the user now gets, anything that
departs from a written requirement and why, and open questions that belong to
someone else. Sort each point into the section a reader would look for it in —
a fact about the output goes under what it produces, not under a list of
deviations.

Cite `needs` IDs from `/docs/caseworking/research/regulator-user-needs` where
the change meets one. Omit if it meets none — **don't invent one**.

**`requirements` is always optional — an addition, never a gate.** Where a
written requirement drove the change, link it:
`[{ "label": "AMCR-215 — Download the current tab's list as a CSV", "url":
"https://eaflood.atlassian.net/browse/AMCR-215" }]`. A Jira ticket or a
Confluence page. The rest of the record says what was built; this says who asked
for it, so a BA lands on the ticket instead of reconstructing the ask from the
design. Label it with the ticket ID and its title, so the list reads without
opening anything.

Most changes here start from a design decision, not a ticket, and those records
are complete without one. **Never hold up or chase a record for a missing
ticket, and never ask the user to find one** — add it if a ticket is already in
hand, otherwise leave the field out.

### 5. Check whether this supersedes an earlier record

A change often revises something already recorded — the same page, the same
panel, a pattern an earlier record described. Two records then describe the
same area and the older one describes a state that no longer exists. That is
exactly what confuses a BA reading the history.

Before regenerating the changelog, scan `app/data/changes/` for a record
covering the same ground: start with records that share a `pages` url, then
read any whose `why` describes the behaviour you just changed.

If one is now out of date, **do not silently edit or delete it — ask the
user** (an `AskUserQuestion` with these options) what to do with the older
record:

- **Update** — reword it so it describes the current state; its slug and URL
  stay.
- **Merge** — fold its point into the new record, then remove the old one.
- **Remove** — delete it outright when the new record fully covers it.
- **Leave** — the two are genuinely separate changes.

Acting on the choice:

- **Remove / merge** — `git rm` the old `app/data/changes/<slug>.json` and its
  `app/assets/images/changes/<slug>/` folder, and reword the surviving record
  so it stands alone (drop any "this revises …" cross-reference). A
  `/changes/<slug>` URL for a removed record 404s on its own — the route only
  serves a slug that still has a record.
- **Update** — edit the older record's `title` / `why` in place.

**When the new change reverses an earlier one** (not just refines it), two
things bite that are easy to miss:

- **Screenshots go stale, not just text.** An `Update` means re-capturing the
  old record's `after` shots to the current state so the picture and the words
  agree — editing the `why` alone leaves a record whose screenshot contradicts
  it. Re-capture by passing the **same label** as the original shot (see the
  filename gotcha below), or re-point the record's path to the new file.
- **Some shots can't be saved.** If a record's whole point *is* the behaviour
  you reversed, its `after` cannot be both current and still illustrate that
  point (e.g. a "show all submissions to basic users" shot, once the
  re-submission is hidden again, drops to one row and undercuts its own claim).
  Remove those `beforeAfter` entries and `git rm` their images — the current
  behaviour lives in the new record, not a re-captured contradiction.

**If the change belongs to a change theme** (`app/data/change-themes/*.json`),
update the theme too — its stages narrate the *current* process, so a reversed
step leaves a stage describing behaviour that no longer happens. Rename the
stage, rewrite its description, and swap its shot refs (record slug +
`beforeAfter` label) to the new record's shots. Each stage links to the records
it draws on, so a stale ref shows up as a wrong "Full change" link.

### 6. Regenerate the changelog

```
npm run changelog
```

Then commit `app/data/changelog.json`. `.git` is absent from the Heroku slug,
so the changelog cannot be read from git at runtime — it must be committed.

## Verify before you call it done

- `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/changes/<slug>` → 200
- The record appears at `/changes` with your opening sentence as its summary —
  not raw markdown.
- `git status --short` is clean.

## Gotchas that have bitten before

**`CLAUDE.md` is tracked lower-case as `claude.md`.** On this case-insensitive
Mac, `git add CLAUDE.md` silently stages **nothing**. Always stage `claude.md`.
This once left a whole "Recording changes" section uncommitted for several
commits.

**`capture-change` names the file from the label.** It writes
`<before|after>--<slug-of-label>.png`. To **overwrite** an existing shot, pass
the *exact* label that produces its filename. A record whose `beforeAfter` uses
a custom filename that differs from its label-slug will NOT be overwritten by a
re-capture — the new PNG lands at a different name and the record keeps pointing
at the stale one. Either match the filename, or re-point the record's `after`
path to the new file and `git rm` the old one.

**Recapturing a before after the fact.** The old design is gone from the
working tree. If the change is **still uncommitted** (HEAD *is* the before),
stash just the changed file, capture, and pop — this preserves your work
(checkout would discard it) and needs no sha:

```
git stash push <the files you changed>
npm run capture-change -- <slug> before <page-url> "<label>" --selector="..."
git stash pop
```

If it's already committed, check the old versions over the top of a **clean**
tree instead, and restore immediately:

```
git checkout <pre-change-sha> -- <the files you changed>
npm run capture-change -- <slug> before <page-url> "<label>" --section="..."
git checkout HEAD -- <the files you changed>
```

Nodemon takes ~5 seconds to reload, so wait and **confirm** the page actually
serves the old design before capturing (poll for a marker string — foreground
`sleep` is blocked, so loop with `curl` or run the whole stash→capture→pop
sequence as one background command). The dev server serves the old design to
anyone looking meanwhile, so keep the window short. Never do this with other
uncommitted work in the tree.

**Session state skews screenshots.** Many pages seed data once per session and
short-circuit if the session already has it, so an old browser session shows
stale figures. `capture-change` uses a fresh context each run, so it is
unaffected — but if *you* are eyeballing a page and the data looks wrong, clear
session data at `/manage-prototype/clear-data` before concluding it's a bug.

**Renamed or moved a folder?** Add its old path to that milestone's
`historicalPaths` in `app/data/milestones.json` and never delete one. Git
reports paths as they were at the time, so without this the history before the
rename silently vanishes from the card.

## How it fits together

- `app/data/milestones.json` — maps each index card to its folder `paths`
  (+ `historicalPaths`). Commits are matched to milestones by **path prefix,
  not commit scope** — about half the history predates the scope convention.
- `scripts/generate-changelog.js` (`npm run changelog`) — git log → committed
  `app/data/changelog.json`. Groups commits by `Change:` trailer.
- `app/utils/find-changes.js` — reads `app/data/changes/*.json` per request and
  merges over the changelog by slug; **the record wins**. No record → falls back
  to the commit subject and body.
- `app/data/change-themes/*.json` — a theme bundles related records into a
  process narrative at `/changes/theme/<slug>`; each stage's shots reference a
  record slug + `beforeAfter` label (the image is defined once in its record and
  composed here). Keep a theme in step when a change it covers is reversed.
- `scripts/capture-change.js` → wraps `scripts/screenshot-page.js` (honours
  `SCREENSHOT_SCALE` and `PROTOTYPE_URL`). PNGs at scale 1 into
  `app/assets/images/changes/<slug>/`.
- `scripts/capture-csv-preview.js` (`npm run capture-csv-preview`) — fetches a
  CSV the prototype serves and screenshots it as a table, into the same folder.
  Sizes the viewport to the content first, because these tables run past a
  default viewport and anything past the edge is silently cropped out.
- Views: `/changes` (list, `?milestone=` filter), `/changes/<slug>` (record),
  `includes/milestone-changes.njk` (last 3 per card).
