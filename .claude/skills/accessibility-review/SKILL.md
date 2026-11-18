---
name: accessibility-review
description: >
  For GOV.UK Prototype Kit prototypes only. Review the front end against
  WCAG 2.2 AA and GDS accessibility guidance, then fix what it finds. Runs
  axe-core over the running prototype, does the manual checks automation
  cannot do (keyboard, 400% zoom, reflow, focus order, semantics, colour),
  reviews the Nunjucks and Sass behind each finding, applies the fixes, and
  writes an audit report.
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
> composes them, what it puts in them, and what custom Sass does to them are
> not covered by that guarantee.

Work through the stages in order. Stage 5 (fix) needs the user's agreement
first — see the rules there, particularly on copy.

`<skill>` below means this skill's folder<!-- repo-only --> — `.claude/skills/accessibility-review` in this repo, also run as `npm run a11y`<!-- /repo-only -->.

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`). Fix what fails with the user, then carry on.

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`. If it doesn't, stop: this skill
   reads the kit's views, routes and Sass, and runs against the kit's own
   pages.
2. **Playwright and axe are installed.** Check with
   `node -e "require.resolve('playwright'); require.resolve('@axe-core/playwright')"`.
   If it fails, ask before installing, then run
   `npm install --save-dev playwright@1 @axe-core/playwright@4 && npx playwright install chromium`.
   Say that the last step downloads a browser.
3. **The prototype is running.** Load `http://localhost:3000` (or the
   local address the user gives — pass it as `PROTOTYPE_URL`). If nothing
   answers, ask the user to run `npm run dev`. For a prototype hosted online,
   also set `HOSTED_PROTOTYPE` to the same address; the script refuses any
   other address that is not on this computer.

`a11y-check.js` only loads pages: it never clicks a button or submits a form.
The manual checks do click and submit, so they follow this rule:

**Prototypes only.** Only load, click or submit on an address on this
computer (`localhost`, `127.0.0.1` or `[::1]`), or one the user has said is a
prototype hosted online. Never point this skill at a live service. Never
follow a link or form to another address. Ask before submitting any form,
and before following any link or button that signs out, deletes, resets,
clears data or sends a message.

---

## 1. Scope the target

The target is a **page** (URL or `.njk`), a **folder** of pages, or a
**flow**.

Establish, and ask if unclear:

- **Which target.**<!-- repo-only --> Also which version (`baseline`/`v1`/`v2`/`v3`) and feature folder: read `app/views/{version}/VERSION.md` and the folder `README.md`.<!-- /repo-only -->
- **Which URLs exercise it.** A flow needs every step; a list page needs its
  populated *and* empty state; a form needs its error state, which is where
  most accessibility failures live and which axe will never reach on its own.
  <!-- repo-only -->`npm run discover-routes` enumerates candidates.<!-- /repo-only -->
- **Which users see it.** Pages that branch on who is signed in, or on
  session data, render different markup per branch — test each branch, or say
  which you did not.

Then read the views in `app/views/`, any routes in `app/routes.js` (and any
files it loads), and the custom Sass in `app/assets/sass/` that touches the
target.<!-- repo-only --> Here: routes in `app/routes/{version}/`, Sass in `app/assets/sass/_v{n}.scss`.<!-- /repo-only -->

## 2. Automated pass — axe-core

The prototype must be running (see first-time setup).

```bash
node <skill>/a11y-check.js /apply-for-a-licence/your-details /apply-for-a-licence/check-answers
node <skill>/a11y-check.js /apply-for-a-licence/your-details --width=320     # reflow
node <skill>/a11y-check.js /apply-for-a-licence/your-details --json=accessibility-reviews/a11y.json
```

URLs given in one command share a browser context, so session state carries
across a journey the way it does for a real user. The `--json` results
include snippets of each page, so keep that file out of git. Read the flags in the script
header — `--include=#main-content` narrows a page to its own content when a
shared header or footer is repeating the same finding on every page.

Three things to do with the output, not one:

- **Violations** — real failures. Each names the WCAG criterion.
- **Incomplete** — axe could not decide. These are *manual checks you now
  have to do*, not passes. Say what you did with each one.
- **Everything axe never tested** — the whole of stage 3. Keyboard order,
  focus management, whether a label describes the right thing, whether the
  heading structure means anything. axe cannot see any of it.

## 3. Manual checks

`references/manual-checks.md` has the full procedure — GDS's basic
accessibility check and the manual half of GDS's own monitoring method. The
headline checks:

- **Keyboard only** — tab through the page. Every interactive element
  reachable, focus always visible, order matches the visual order, nothing
  traps focus, skip link present and working. Sortable table headers, tabs,
  multi-select checkboxes and any custom control must operate from the keyboard.
- **400% zoom and 320px reflow** — content reflows to one column, nothing is
  lost, and there is no two-dimensional scrolling. Wide tables are the usual
  failure here.
- **Focus management after an action** — the error summary takes focus on
  submit; after an action that reloads the page, focus lands somewhere
  sensible, not back at the top of the document with no announcement.
- **Semantics** — one `<h1>`, heading levels that do not skip, table headers
  with `scope`, a caption on every table, lists marked up as lists, and a
  `pageTitle` that says what the page is.
- **Content that carries meaning** — link text that makes sense read alone,
  labels that say what to enter, error messages that say how to fix the
  problem, and alt text that carries the information the image carries.
- **Colour** — never the only signal. Status must be readable as text.

## 4. Code review

Read the templates and Sass against `references/prototype-traps.md` — the
accessibility traps prototypes commonly fall into, with the pattern that fixes
each. Check `references/wcag-2-2-aa.md` for any criterion you are unsure how to
apply here.

Each finding needs **`file:line`**, the **WCAG criterion**, and the **fix**.
A finding without a location is a guess.

## 5. Fix

Only after the user has agreed the findings. These rules are not optional:

- **Do not change user-facing copy.** Rewording a label, heading, button or
  error message needs explicit permission, even when the current wording is the
  accessibility problem. Flag it, propose the wording, wait.
- **New copy is still copy.** `visuallyHiddenText`, an `aria-label`, an
  `alt` string and a table caption are all read aloud to somebody. Propose the
  wording rather than inventing it, and run the `content-designer` agent on
  anything agreed.
- **Semantic HTML before ARIA.** If a GOV.UK macro does the job, use the macro.
  An `aria-label` bolted onto a native element that already has a visible label
  usually makes things worse — it overrides what the user can see.
<!-- repo-only -->
- **Offer a change record at the end** where the fixes changed anything
  visible (focus styles, contrast, spacing, added text), with
  `record-a-change`. Fixes that only add ARIA or `scope` attributes change no
  pixels and need no record.
<!-- /repo-only -->
- **Re-run stage 2 and the relevant stage 3 checks** after fixing. State what
  was re-tested and what the result was.
- Spawn the **`design-reviewer`** and **`front-end-engineer`** agents to
  review (not change) the changed templates.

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

**A full review is written to a file.** Ask the user where to save it. If they
have no preference, use `accessibility-reviews/<feature>-accessibility.md` in
the project. Use plain headings and tables, and give every claim its source
(the WCAG criterion, the axe rule, or the `file:line`).
<!-- repo-only -->
Here it goes in the docs library instead: copy `app/docs/_template.html` to
`app/docs/<topic>/audits/<feature>-accessibility.html`, set
`<meta name="artifact-type" content="audit">` and the date, and give the user
the `/docs/<topic>/audits/<feature>-accessibility` URL. No `.callout` boxes.
The report is the feature's accessibility child at `/assessments/<feature>`
(CLAUDE-AGENTS.md "Feature assessments"). If the feature already lists one,
update that file rather than writing another. Then in
`app/docs/_assessments.json` add or update the child (`lens: "way"`,
`type: "accessibility"`), list each Fail — A and Fail — AA finding in its
`items` (`id` such as the criterion, `title` quoted from the report, `anchor`;
empty when it meets AA), and set its `assessed` to today and the short sha
of HEAD. They show on the feature's To do list.
<!-- /repo-only -->

Structure it as:

- **Verdict** — meets WCAG 2.2 AA / does not, with the failures in one line each.
- **What was tested** — the URLs, the users, the states (populated, empty,
  error), the viewport widths, and **what was not tested** (no screen-reader
  run, no user testing — say so plainly).
- **Findings** — a row per finding: criterion, level, severity, `file:line`,
  what happens to the user, the fix.
- **Fixed in this pass** — what changed, and what was re-tested to prove it.
- **Still open** — with an owner and a reason.

A short check can stay in chat. The report is for anything a business
analyst or engineer will act on later.

---

## Guardrails

- **Never claim a criterion passes without checking it.** "Not tested" is an
  honest and useful finding; a false pass is worse than no audit.
- **Don't audit the Design System.** A finding against stock `govukTable` or
  `govukButton` output is almost always this prototype's composition of it, or
  a false positive. Check the component's own accessibility notes before
  reporting it.
- **Dense pages are not a finding in themselves.** Some services, such as
  internal tools for expert users, deliberately put several questions on one
  page. The finding is when the grouping is not conveyed programmatically
  (fieldsets, legends, headings).
- **Colour contrast is measured, not judged.** Get the computed values from axe
  or the browser; never eyeball a ratio.
- **Say what automation could not reach.** Every report ends with the gap: no
  assistive-technology run, no disabled-user testing. GDS's own method treats
  those as the real test.

## References

- `references/wcag-2-2-aa.md` — every level A and AA criterion, what it means in
  a prototype, and how to check it.
- `references/manual-checks.md` — the keyboard, zoom, reflow, semantics and
  colour procedures, step by step.
- `references/prototype-traps.md` — the accessibility traps prototypes commonly
  fall into, each with the fix.

Sources: [WCAG 2.2 AA is the legal standard](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps),
[GDS monitoring method](https://www.gov.uk/guidance/accessibility-monitoring-how-we-test),
[Design System accessibility](https://design-system.service.gov.uk/accessibility/),
[guidance and tools](https://www.gov.uk/guidance/guidance-and-tools-for-digital-accessibility),
[Guide to WCAG](https://alphagov.github.io/guide-to-wcag/).
