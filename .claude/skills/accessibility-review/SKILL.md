---
name: accessibility-review
description: >
  Review the front end against WCAG 2.2 AA and GDS accessibility guidance, then
  fix what it finds. Runs axe-core over the running prototype, does the manual
  checks automation cannot do (keyboard, 400% zoom, reflow, focus order,
  semantics, colour), reviews the Nunjucks and SCSS behind each finding, applies
  the fixes, and writes an audit artefact to the docs library.
  Use when the user asks to "check accessibility", "is this accessible", "run an
  accessibility review / audit", "WCAG check", "a11y", "make this page
  accessible", "will this pass an accessibility audit", "keyboard test this",
  "check colour contrast", or before handing a feature to engineers.
---

# Accessibility review

Public sector services must meet **WCAG 2.2 level AA** — the Public Sector
Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations
2018, enforced by the EHRC, monitored annually by GDS. This is a legal floor,
not a nice-to-have.

Two things decide how this skill behaves:

> **Automated testing finds roughly a third of accessibility issues.** An axe
> pass with no violations proves almost nothing on its own. Never report a page
> as accessible on the strength of a clean axe run.

> **Using the Design System does not make a service accessible.** The Design
> System says so itself. The components are accessible; how this prototype
> composes them, what it puts in them, and what custom SCSS does to them are
> not covered by that guarantee.

Work through the stages in order. Stage 5 (fix) needs the user's agreement
first — see the rules there, particularly on copy.

---

## 1. Scope the target

The target is a **page** (URL or `.njk`), a **feature folder**, or a **flow**.

Establish, and ask if unclear:

- **Which target and which version** (`baseline`/`v1`/`v2`/`v3`, and the feature
  folder). Read `app/views/{version}/VERSION.md` and the folder `README.md`.
- **Which URLs exercise it.** A flow needs every step; a list page needs its
  populated *and* empty state; a form needs its error state, which is where
  most accessibility failures live and which axe will never reach on its own.
  `npm run discover-routes` enumerates candidates.
- **Which roles see it.** Pages that branch on `currentUser` render different
  markup per role — test each branch, or say which you did not.

Then read the views, the route in `app/routes/{version}/`, and any custom rules
in `app/assets/sass/_v{n}.scss` that touch the target.

## 2. Automated pass — axe-core

The dev server must be running (`npm run dev`).

```bash
node scripts/a11y-check.js /v3/.../certificates /v3/.../certificate-details?orgId=100061
node scripts/a11y-check.js /v3/.../certificates --width=320     # reflow
node scripts/a11y-check.js /v3/.../certificates --json=/tmp/a11y.json
```

URLs given in one command share a browser context, so session state carries
across a journey the way it does for a real user. Read the flags in the script
header — `--include=#main-content` narrows a page to its own content when the
shared Defra chrome is repeating the same finding on every page.

Three things to do with the output, not one:

- **Violations** — real failures. Each names the WCAG criterion.
- **Incomplete** — axe could not decide. These are *manual checks you now owe*,
  not passes. Say what you did with each one.
- **Everything axe never tested** — the whole of stage 3. Keyboard order,
  focus management, whether a label describes the right thing, whether the
  heading structure means anything. axe cannot see any of it.

## 3. Manual checks

`references/manual-checks.md` has the full procedure — GDS's basic
accessibility check and the manual half of GDS's own monitoring method, written
against this prototype. The headline checks:

- **Keyboard only** — tab through the page. Every interactive element
  reachable, focus always visible, order matches the visual order, nothing
  traps focus, skip link present and working. Sortable table headers, tabs,
  multi-select checkboxes and any custom control must operate from the keyboard.
- **400% zoom and 320px reflow** — content reflows to one column, nothing is
  lost, and there is no two-dimensional scrolling. Wide tables are the usual
  failure here.
- **Focus management after an action** — the error summary takes focus on
  submit; after an accept/cancel action the focus lands somewhere sensible, not
  back at the top of the document with no announcement.
- **Semantics** — one `<h1>`, heading levels that do not skip, table headers
  with `scope`, a caption on every table, lists marked up as lists, and a
  `pageTitle` that says what the page is.
- **Content that carries meaning** — link text that makes sense read alone,
  labels that say what to enter, error messages that say how to fix the
  problem, and alt text that carries the information the image carries.
- **Colour** — never the only signal. Status must be readable as text.

## 4. Code review

Read the templates and SCSS against `references/prototype-traps.md` — the
accessibility traps this codebase actually has, with the pattern that fixes
each. Check `references/wcag-2-2-aa.md` for any criterion you are unsure how to
apply here.

Each finding needs **`file:line`**, the **WCAG criterion**, and the **fix**.
A finding without a location is a guess.

## 5. Fix

Only after the findings are agreed. These rules are not optional:

- **Do not change user-facing copy.** Rewording a label, heading, button or
  error message needs explicit permission, even when the current wording is the
  accessibility problem. Flag it, propose the wording, wait.
- **New copy is still copy.** `visuallyHiddenText`, an `aria-label`, an
  `alt` string and a table caption are all read aloud to somebody. Propose the
  wording rather than inventing it, and run `content-designer` on anything
  agreed.
- **Semantic HTML before ARIA.** If a GOV.UK macro does the job, use the macro.
  An `aria-label` bolted onto a native element that already has a visible label
  usually makes things worse — it overrides what the user can see.
- **Capture the before screenshot first** where the fix changes anything
  visible (focus styles, contrast, spacing, added text): invoke
  **`record-a-change`** *before* editing. A fix that only adds ARIA or `scope`
  attributes changes no pixels and needs no record.
- **Re-run stage 2 and the relevant stage 3 checks** after fixing. State what
  was re-tested and what the result was.
- Spawn **`design-reviewer`** and **`front-end-engineer`** on the changed
  templates.

## 6. Report

Classify every finding:

| Severity | Means |
|---|---|
| **Fail — A** | Breaches a level A criterion. Blocks build. |
| **Fail — AA** | Breaches a level AA criterion. Blocks build; this is the legal standard. |
| **Risk** | Cannot be confirmed without a real screen-reader or user test, or axe returned it as incomplete. |
| **Best practice** | Not a WCAG failure. Worth doing; never presented as a legal requirement. |

Do not inflate best practice into a failure, and do not quietly demote a real
failure. Name the criterion — "2.4.7 Focus Visible", not "focus issue".

**Full review → an audit artefact in the docs library.** Copy
`app/docs/_template.html` to
`app/docs/<topic>/audits/<feature>-accessibility.html`, set
`<meta name="artifact-type" content="audit">` and the date, and give the user
the `/docs/<topic>/audits/<feature>-accessibility` URL. House style: plain
headings and tables, **no `.callout` boxes**, every claim carrying its source
(the WCAG criterion, the axe rule, or the `file:line`).

Structure it as:

- **Verdict** — meets WCAG 2.2 AA / does not, with the failures in one line each.
- **What was tested** — the URLs, the roles, the states (populated, empty,
  error), the viewport widths, and **what was not tested** (no screen-reader
  run, no user testing — say so plainly).
- **Findings** — a row per finding: criterion, level, severity, `file:line`,
  what happens to the user, the fix.
- **Fixed in this pass** — what changed, and what was re-tested to prove it.
- **Still open** — with an owner and a reason.

A short check can stay in chat. The artefact is for anything a BA or engineer
will act on later.

---

## Guardrails

- **Never claim a criterion passes without checking it.** "Not tested" is an
  honest and useful finding; a false pass is worse than no audit.
- **Don't audit the Design System.** A finding against stock `govukTable` or
  `govukButton` output is almost always this prototype's composition of it, or
  a false positive. Check the component's own accessibility notes before
  reporting it.
- **The prototype is an internal tool for power users.** It deliberately breaks
  one-thing-per-page (see CLAUDE.md). Dense multi-field pages are not an
  accessibility finding in themselves — the finding is when the grouping is not
  conveyed programmatically (fieldsets, legends, headings).
- **Colour contrast is measured, not judged.** Get the computed values from axe
  or the browser; never eyeball a ratio.
- **Say what automation could not reach.** Every report ends with the gap: no
  assistive-technology run, no disabled-user testing. GDS's own method treats
  those as the real test.

## References

- `references/wcag-2-2-aa.md` — every level A and AA criterion, what it means in
  this prototype, and how to check it.
- `references/manual-checks.md` — the keyboard, zoom, reflow, semantics and
  colour procedures, step by step.
- `references/prototype-traps.md` — the accessibility traps in this codebase,
  each with the fix.

Sources: [WCAG 2.2 AA is the legal standard](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps),
[GDS monitoring method](https://www.gov.uk/guidance/accessibility-monitoring-how-we-test),
[Design System accessibility](https://design-system.service.gov.uk/accessibility/),
[guidance and tools](https://www.gov.uk/guidance/guidance-and-tools-for-digital-accessibility),
[Guide to WCAG](https://alphagov.github.io/guide-to-wcag/).
