---
name: ready-for-build
description: >
  Assess whether a prototype feature is ready to hand to engineers to build.
  Runs a page, a feature folder, or a user flow through a build-readiness
  review against four gates — all functionality working (buttons, links,
  flows, POST handlers), all error and empty states captured, all linked
  requirements and user needs met, and accessibility (WCAG 2.2 AA)
  implemented — plus supporting design-coverage dimensions (scope, roles,
  content, feedback). Produces a gap report with an overall Ready /
  Not-ready verdict. Use when the user asks to "get a feature ready for
  build", "is this ready to build", "check this design / folder / flow is
  ready for build", "build-readiness check", "ready for handover", or hands
  a feature over for engineering.
---

# ready-for-build

Decide whether a feature is **ready to hand to engineers**. Run the target
through four gates, back each finding with `file:line`, and give an honest
**Ready / Not ready** verdict with a prioritised gap list.

This replaces the old "Design coverage checklist" doc. That doc asked only
"has it been *considered and documented*". Build-readiness is stronger: the
functionality must actually **work**, the linked requirements must be **met**,
and accessibility must be **done** — not just annotated.

## Input — scope the target first

The target is a **page** (URL or `.njk`), a **feature folder**
(e.g. `app/views/v3/certificates-of-compliance/allocation/`), or a named
**flow** (e.g. "the cancel-certificate journey").

Before reviewing, confirm you know:
- **Which target** and **which version(s)** (`baseline`/`v1`/`v2`/`v3`, and the feature folder). If unclear, ask.
- Read its context: the route file in `app/routes/{version}/`, the views, the folder `README.md`, `app/views/{version}/VERSION.md`, any dated snapshots, and the data it uses.
- Note every place it branches on `currentUser` / team / role / `assignedTo`.

## The four gates (all must pass to be "Ready")

### Gate 1 — All functionality working
Every interactive element does what it should.
- Enumerate **every button, link, form and action** in the target views.
- Confirm each has a real destination: the link resolves, the `govukButton` submits to a route that exists, the POST handler is present in `app/routes/{version}/`, and the redirect includes the version prefix (`'/' + version + '/path'`).
- Walk **every flow end to end**: entry point → each step → completion state. No step strands the user; the back link and cancel path work.
- Exercise it against the running app (`npm run dev`, localhost:3000): load each page (expect 200), follow the primary flow, and check checkbox POST handlers strip the `_unchecked` sentinel.
- **Branching:** every fork is wired or annotated — producer vs scheme, met vs not met, and role-by-role differences (use `persona-journey-tracer`).
- Spawn **`route-checker`** (session, POST/redirect, separation of concerns) and **`persona-journey-tracer`** (what each role sees and can do).

### Gate 2 — All error and empty states captured
The design must show every state, not just the populated happy path.
- **Errors:** for each validation point and lookup — the trigger, the exact message, and the recovery path. Both `govukErrorSummary` at the top **and** the inline `errorMessage` on each field, never one without the other.
- **Empty:** distinguish a normal empty list, a zero-results-after-filter state, and a first-use state — each with its own message and next step.
- **Other real states:** loading/saving, disabled-until-valid, success confirmation, and content overflow / awkward data (very long names, 0 and very large numbers, missing optional fields, special characters).
- Any state a snapshot must keep must be in the DOM (e.g. render every tab panel, hidden ones as `govuk-tabs__panel--hidden`).

### Gate 3 — All linked requirements and user needs met
Trace the feature back to what it is supposed to satisfy.
- Find the linked sources: the feature's **requirements docs** (e.g. `/docs/certificates-of-compliance/requirements/*`, with IDs like `AU-1`, `BU-2`), the **central user needs log** at `/docs/caseworking/research/regulator-user-needs` (IDs `MA` monitoring and auto-flagging, `CM` casework management, `AI` active investigation and comparison, `EC` engagement and contact, `AP` audit preparation and inspection, `XC` cross-cutting; sub-needs use a decimal such as `CM-2.4`), the folder `README.md`, and any `product requirements` doc.
- List **every** linked requirement / user-need ID in scope for this feature.
- For each: is it **met** by the prototype? Point to where (`file:line` / route). Mark **Met / Partial / Not met / Out of scope (with reason)**.
- Spawn **`qa-reviewer`** to verify requirements against the implementation and catch integration gaps.
- Flag any requirement with **no** corresponding UI, and any UI with no backing requirement.

### Gate 4 — Accessibility done (WCAG 2.2 AA)
Public-sector services must meet WCAG 2.2 AA by law. Verify it is **implemented**, not just noted.
- Focus management: error summary receives focus on load; focus moves sensibly after an action.
- Screen-reader: status changes / live regions announced (`aria-live` on dynamic counters); sortable tables set `aria-sort`; icon-only controls have `visuallyHiddenText`.
- Keyboard-only operation of sortable tables and multi-select; visible focus.
- **Colour is never the only signal** — status tags carry text.
- Every input has a visible label/legend; change links have `visuallyHiddenText`.
- Spawn **`design-reviewer`** for GDS-pattern and accessibility conformance.

## Supporting coverage (fold in — from the old checklist)

Check these as they apply; gaps here are usually Gate 1–4 gaps in disguise.

- **A · Scope & decisions** — out-of-scope items each with a reason; non-obvious design decisions (what/why/who agreed) and open questions with an owner + date.
- **C · Who uses it** — each role's view spelled out: hidden buttons, read-only fields, reachable records; what a user sees if they open a record they should not (a hidden link is not a blocked page).
- **E · Content** — a copy inventory per page (headings, labels, hints, buttons, errors, banners, empty-state messages, status tags, email subject+body), each marked final or placeholder; a terminology glossary (one canonical word per term); canonical date/number formats; table/column definitions. Spawn **`content-designer`** for copy you have permission to change.
- **F · Feedback & messages** — on-screen confirmation after each action (banner / updated tag / redirect) and which other screens reflect the change; for actions that send a message, who receives it, what it says, preview, and the no-recipient case.
- **G · Cross-cutting** — outputs/exports/print; browser/device/responsive behaviour of wide tables; in-service help and first-use state; change control (which snapshot/version the review is against).

## Process

1. **Scope** the target and read its context (routes, views, README, VERSION.md, snapshots, data, `currentUser` branches).
2. **List the linked requirements / user needs** (Gate 3 sources) as concrete IDs.
3. **Run the checks** — spawn the relevant quality agents **in parallel** (`route-checker`, `persona-journey-tracer`, `design-reviewer`, `content-designer`, `qa-reviewer`), and do the direct functional checks against the running app yourself.
4. **Score** each gate and supporting dimension: **PASS** / **GAP** (with `file:line` + the fix) / **N/A**.
5. **Report** with an overall verdict.

## Output

- **Full review** → write a self-contained audit artefact into the docs library: copy `app/docs/_template.html` to `app/docs/<topic>/audits/<feature>-build-readiness.html`, and give the user the `/docs/<topic>/audits/<feature>-build-readiness` URL. (Follows the project's "human-facing deliverables → docs library" rule; obey the docs house style — no callout boxes, plain headings, a bold statement block for the verdict.)
- **Quick check** → a short chat summary is fine.

Structure the report as:

- **Verdict** — Ready / Not ready. If not ready, the blockers in one line each.
- **Gate results** — a row per gate: PASS / GAP, with the specific findings and `file:line`.
- **Requirements trace** — a table of every linked requirement / user-need ID → Met / Partial / Not met / Out of scope, with where.
- **Prioritised gaps** — Blocker (stops build) / Should-fix / Nice-to-have, each with the fix.

A gap is not a failure — it is a decision to make and record before build. Be
specific and honest: if a flow is broken or a requirement is unmet, say so with
the evidence; do not pass a gate you have not actually checked.
