---
name: ready-for-build
description: >
  For GOV.UK Prototype Kit prototypes only. Assess whether a prototype
  feature is ready to hand to engineers to build. Runs a page, a folder of
  pages, or a user flow through a build-readiness review against four gates —
  all functionality working (buttons, links, flows, POST handlers), all error
  and empty states captured, all linked requirements and user needs met, and
  accessibility (WCAG 2.2 AA) implemented — plus supporting design-coverage
  dimensions (scope, users, content, feedback). Produces a gap report with an
  overall Ready / Not ready verdict, then writes a short, visual build guide
  for developers: what changes, what each feature must do, and its scenarios.
  Use when the user asks to "get a feature ready for build", "is this ready
  to build", "check this design / folder / flow is ready for build",
  "build-readiness check", "ready for handover", "write a build guide", or
  hands a feature over for engineering.
---

# ready-for-build

Decide whether a feature is **ready to hand to engineers**. Run the target
through four gates, back each finding with `file:line`, and give an honest
**Ready / Not ready** verdict with a prioritised gap list.

Then, once the prototype is prepared, write a **build guide**: the short,
visual document developers build from (see "The build guide" below).

Build-readiness is stronger than "has it been considered and documented". The
functionality must actually **work**, the linked requirements must be
**met**, and accessibility must be **done** — not just annotated.
<!-- repo-only -->
This replaces the old "Design coverage checklist" doc.
<!-- /repo-only -->

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`). Fix what fails with the user, then carry on.

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If it doesn't, stop: this skill
   reads the kit's views and routes, and loads the kit's own pages.
2. **The prototype is running.** Load `http://localhost:3000` (or the
   local address the user gives). If nothing answers, ask the user to run
   `npm run dev`.
3. **The accessibility-review skill is available.** Gate 4 uses it. It comes
   in the same plugin as this skill; its own first-time setup installs what
   it needs.

**Prototypes only.** Only load, click or submit on an address on this
computer (`localhost`, `127.0.0.1` or `[::1]`), or one the user has said is a
prototype hosted online. Never point this skill at a live service. Never
follow a link or form to another address. Ask before submitting any form,
and before following any link or button that signs out, deletes, resets,
clears data or sends a message.

"Every button, link and flow" below means within the prototype: list links
to other addresses as findings, don't follow them.

## Input — scope the target first

The target is a **page** (URL or `.njk`), a **folder** of pages
(e.g. `app/views/apply-for-a-licence/`), or a named **flow**
(e.g. "the cancel application journey").

Before reviewing, confirm you know:
- **Which target.** If unclear, ask.<!-- repo-only --> Also which version(s) (`baseline`/`v1`/`v2`/`v3`) and feature folder (e.g. `app/views/v3/certificates-of-compliance/allocation/`).<!-- /repo-only -->
- Read its context: the views, the routes in `app/routes.js` (and any files it loads), any `README.md` beside the views, and the data it uses.<!-- repo-only --> Here also `app/routes/{version}/`, `app/views/{version}/VERSION.md` and any dated snapshots.<!-- /repo-only -->
- Note every place it branches on who is signed in, their role, or session data.<!-- repo-only --> Here: `currentUser` / team / role / `assignedTo`.<!-- /repo-only -->

## The four gates (all must pass to be "Ready")

### Gate 1 — All functionality working
Every interactive element does what it should.
- Enumerate **every button, link, form and action** in the target views.
- Confirm each has a real destination: the link resolves, the `govukButton` submits to a route that exists, the POST handler is present in the routes, and the redirect goes where the flow expects.<!-- repo-only --> Here the redirect must include the version prefix (`'/' + version + '/path'`).<!-- /repo-only -->
- Walk **every flow end to end**: entry point → each step → completion state. No step strands the user; the back link and cancel path work.
- Exercise it against the running prototype: load each page (expect 200), follow the primary flow, and check checkbox POST handlers ignore the `_unchecked` value the kit adds to every checkbox group.
- **Branching:** every fork is wired or annotated, including what each type of user sees and can do.
- Spawn the **`route-checker`** agent (session, POST/redirect, separation of concerns).
<!-- repo-only -->
- Spawn **`persona-journey-tracer`** (what each role sees and can do).
<!-- /repo-only -->

### Gate 2 — All error and empty states captured
The design must show every state, not just the populated happy path.
- **Errors:** for each validation point and lookup — the trigger, the exact message, and the recovery path. Both `govukErrorSummary` at the top **and** the inline `errorMessage` on each field, never one without the other.
- **Empty:** distinguish a normal empty list, a zero-results-after-filter state, and a first-use state — each with its own message and next step.
- **Other real states:** loading/saving, disabled-until-valid, success confirmation, and content overflow / awkward data (very long names, 0 and very large numbers, missing optional fields, special characters).
- Any state that needs to show without JavaScript must be in the DOM (e.g. render every tab panel, hidden ones as `govuk-tabs__panel--hidden`).

### Gate 3 — All linked requirements and user needs met
Trace the feature back to what it is supposed to satisfy.
- Find the linked sources: requirements documents, the user needs log, acceptance criteria on tickets, and any `README.md` beside the views. Ask the user where they live if the project does not make it obvious.
<!-- repo-only -->
- Here: the feature's **requirements docs** (e.g. `/docs/certificates-of-compliance/requirements/*`, with IDs like `AU-1`, `BU-2`), the **central user needs log** at `/docs/caseworking/research/regulator-user-needs` (IDs `MON` monitoring and auto-flagging, `CWM` casework management, `INV` active investigation and comparison, `ENG` engagement and contact, `AUD` audit inspection, `NFR` cross-cutting and non-functional; two-digit numbers such as `CWM-04`), the folder `README.md`, and any `product requirements` doc.
<!-- /repo-only -->
- List **every** linked requirement / user-need ID in scope for this feature.
- For each: is it **met** by the prototype? Point to where (`file:line` / route). Mark **Met / Partial / Not met / Out of scope (with reason)**.
- Spawn the **`qa-reviewer`** agent to verify requirements against the implementation and catch integration gaps. Ask it to report only: this review changes nothing.
- Flag any requirement with **no** corresponding UI, and any UI with no backing requirement.

### Gate 4 — Accessibility done (WCAG 2.2 AA)
Public-sector services must meet WCAG 2.2 AA by law. Verify it is **implemented**, not just noted.
- Run the **accessibility-review** skill on the target and use its verdict. Any Fail — A or Fail — AA finding is a blocker.
- Whatever that review covered, confirm these, which are where features most often fall short:
  - Focus management: error summary receives focus on load; focus moves sensibly after an action.
  - Screen-reader: status changes / live regions announced (`aria-live` on dynamic counters); sortable tables set `aria-sort`; icon-only controls have `visuallyHiddenText`.
  - Keyboard-only operation of sortable tables and multi-select; visible focus.
  - **Colour is never the only signal** — status tags carry text.
  - Every input has a visible label/legend; change links have `visuallyHiddenText`.
- Spawn the **`design-reviewer`** agent for GDS-pattern and accessibility conformance.

## Supporting coverage

Check these as they apply; gaps here are usually Gate 1–4 gaps in disguise.

- **A · Scope & decisions** — out-of-scope items each with a reason; non-obvious design decisions (what/why/who agreed) and open questions with an owner + date.
- **C · Who uses it** — each type of user's view spelled out: hidden buttons, read-only fields, reachable records; what a user sees if they open a record they should not (a hidden link is not a blocked page).
- **E · Content** — a copy inventory per page (headings, labels, hints, buttons, errors, banners, empty-state messages, status tags, email subject+body), each marked final or placeholder; a terminology glossary (one canonical word per term); canonical date/number formats; table/column definitions. Spawn the **`content-designer`** agent to review the copy; it suggests changes and never makes them.
- **F · Feedback & messages** — on-screen confirmation after each action (banner / updated tag / redirect) and which other screens reflect the change; for actions that send a message, who receives it, what it says, preview, and the no-recipient case.
- **G · Cross-cutting** — outputs/exports/print; browser/device/responsive behaviour of wide tables; in-service help and first-use state; change control (which version of the prototype the review is against).

## Process

1. **Scope** the target and read its context (routes, views, README, data, the places it branches by user).
2. **List the linked requirements / user needs** (Gate 3 sources) as concrete IDs.
3. **Run the checks** — do the functional checks against the running prototype, and run the accessibility-review skill for Gate 4. Spawn the relevant quality agents **in parallel** (`route-checker`, `design-reviewer`, `content-designer`, `qa-reviewer`), and ask each to report only.<!-- repo-only --> Here also `persona-journey-tracer`.<!-- /repo-only -->
4. **Score** each gate and supporting dimension: **PASS** / **GAP** (with `file:line` + the fix) / **N/A**.
5. **Report** with an overall verdict.
6. **Prepare the prototype** for build: fix the gaps the user wants fixed. Show each code change and get a yes before making it.
7. **Write the build guide** (below), once the prototype is in the state developers will build from.

## Output

- **Full review** → write it to a file. Ask the user where to save it. If they have no preference, use `build-readiness/<feature>-build-readiness.md` in the project. Use plain headings, with the verdict in bold at the top.
<!-- repo-only -->
  Here it goes in the docs library instead: copy `app/docs/_template.html` to `app/docs/<topic>/audits/<feature>-build-readiness.html`, and give the user the `/docs/<topic>/audits/<feature>-build-readiness` URL. (Follows the project's "human-facing deliverables → docs library" rule; obey the docs house style — no callout boxes, plain headings, a bold statement block for the verdict.)
<!-- /repo-only -->
- **Quick check** → a short chat summary is fine.

Structure the report as:

- **Verdict** — Ready / Not ready. If not ready, the blockers in one line each.
- **Gate results** — a row per gate: PASS / GAP, with the specific findings and `file:line`.
- **Requirements trace** — a table of every linked requirement / user-need ID → Met / Partial / Not met / Out of scope, with where.
- **Prioritised gaps** — Blocker (stops build) / Should-fix / Nice-to-have, each with the fix.

A gap is not a failure — it is a decision to make and record before build. Be
specific and honest: if a flow is broken or a requirement is unmet, say so with
the evidence; do not pass a gate you have not actually checked.

## The build guide

The review says whether a feature is ready. The build guide is what
developers build from. It is a **high-level, visual** document: what changes,
what each feature must do, and the situations it must handle. Screenshots and
tables carry the meaning; words only fill the gaps.

### Where it goes

Write one self-contained HTML page per piece of work, named
`<feature>-build-guide.html`, and give the user its address. Ask where to save
it if the project has no docs area.
<!-- repo-only -->
Here: `app/docs/<topic>/requirements/<feature>-build-guide.html`, built from
`app/docs/_template.html`, with `<meta name="artifact-date" content="YYYY-MM-DD">`.
Any file with that name is listed automatically on **Build guides**
(`/build-guides`, next to Bugs in the docs navigation;
`app/utils/find-build-guides.js`). Copy the styles from the reference guide,
`app/docs/certificates-of-compliance/requirements/csoc-reporting-build-guide.html`
(`.shot`, `.compare`).
<!-- /repo-only -->

### Structure

1. **Summary**: a numbered list, one item per feature: its name
   (linking to its section), then one sentence on the next line. Open
   with one line naming the workflow the changes belong to ("Two changes
   to the licence application workflow. Both apply to …"), not a page name. When the
   guide changes one existing component rather than adding features, put
   a cropped screenshot of just the new component under that opening
   line instead of the list. Then a **Changes required** table with two
   columns headed **Existing** and **Proposed**:
   - Existing says what is wrong today in a plain sentence ("Start date is
     left blank"). Proposed says the fix (Change to
     "Not applicable").
   - Where the difference is visual (tag colours, sizes), show the live
     version as a small cropped image in Existing and the real component
     in Proposed, each with its sentence on the line below.
   - Put exact on-screen text in quotation marks ("Not applicable",
     "No data").
2. **One section per feature**, numbered ("1. [Feature]"). Name each
   feature with a verb that says what the change does ("Add a search
   results tab", "Create a downloadable report"), never a bare noun ("Search
   results tab"). Use the same name in the side navigation, the summary and the
   section heading; keep the service's own button and tab labels as they
   are in the body. This rule covers the guide's headings only. It never
   changes the prototype's pages or copy.
   - A before-and-after table of screenshots, headed **Existing** (the
     current service) and **Proposed** (the prototype). Hide its caption
     visually, because the column headings already show which side is which.
     Leave it out when the summary already shows the component and the
     Changes required table covers what changes.
   - **What it needs to do**: short bullets, one behaviour each.
   - **Scenarios**: a table of each situation and what the feature shows.
     Only where behaviour changes with the situation.
   - For a download or export that holds all the data, list its **Fields**
     (field and what it holds) instead of scenarios. Check every field and
     value against a real download from the prototype.
3. **User flows**, its own section, if user flows exist for the feature:
   a link to each scenario.
4. **Try it in the prototype**: a table of each situation and an example
   record that shows it, linked by its name. Then one line saying where the
   screenshots came from and any demo-only limits.

Put a contents side navigation (one link per section) in a quarter-width
column on the left, with the guide in the three-quarter column beside it.

Put an extra-large section break between sections
(`govuk-section-break--xl`, not visible).

### Leave out

- Code, routes and implementation detail.
- Data specifications built from mock data.
- User needs and requirement IDs. They belong in the review, not the guide.
- A list of open decisions. Raise them with the user instead.
- Pages the service already has. Say in one bullet that the feature
  links to the existing page; don't screenshot or re-specify it.
- Diagrams that repeat a table, intros that explain the document, and
  callout boxes.

### Screenshots

- Compare against the current service where the feature changes an existing
  page, not against an earlier version of the prototype. Take
  those screenshots with the user's own signed-in session, and keep them
  outside the project.
- **Like for like**: the same kind of record, in the same state, on both
  sides. If the live examples are all of one kind, use that kind in the
  prototype too.
- Crop to the part that matters. Put each screenshot inside a 1px light grey
  border, with about 20px of white space between the border and the image, so
  no text touches the border. Put its caption below. Do not put a grey
  container around it. Leave 30px above and 40px below a screenshot that
  stands alone. Inside a comparison table, leave no space.
- Retake them after any change to the pages or their styles.
<!-- repo-only -->
- Live screenshots here: the capture-a-site output, for example
  `~/Desktop/rwd-dev9-screens/`.
<!-- /repo-only -->

### Style

- Plain English, sentence case, as few words as possible. Say each thing once.
- Use one font<!-- repo-only --> (Arial)<!-- /repo-only --> for the whole guide, for headings and body text alike.
- Show status tags with the same colours as the prototype.
- Run the **`content-designer`** agent with a brief to cut words, apply what
  is right, then run it again as a final check.

