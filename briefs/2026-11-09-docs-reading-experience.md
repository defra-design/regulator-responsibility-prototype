---
title: Docs reading experience
status: done
started: 2026-11-09
area: Notes and thinking library (/docs) — shared styles, Markdown and HTML doc templates
---

<!-- status: draft → agreed → building → done. The copy check reads every brief that is not done. -->

# Docs reading experience

## 1. Context and goal

- **Problem:** Long analysis docs are hard to read. Prose runs at 99 to 147 characters per line at 1440px. Markdown tables push the whole page sideways on a phone (the refinement pack is 588px wide at 390px), which fails WCAG 2.2 SC 1.4.10 Reflow. Below 1020px no table cell wraps, so a sentence becomes one line you scroll sideways to read (up to 7,127px on the pain points doc). Markdown docs have no contents list. The two templates use four different table styles, and `_template.html` still teaches the tinted callouts and inline CSS the house rules ban. Source: audit in the docs reading-experience workflow, 9 Nov 2026 (`scratchpad/docs-workflow-result.json`, audit findings 1, 5–8, 10, 13).
- **Who:** Everyone who reads the library: business analysts, engineers, designers, product managers. Some paste docs into Confluence.
- **User needs:** None in the regulator user needs log: this is the team's own tooling. **Assumption** that readers need to read long docs comfortably on a laptop and occasionally a phone.
- **Evidence:**
  - GOV.UK Design System, Layout: "no more than 75 characters per line" (https://design-system.service.gov.uk/styles/layout/).
  - Bringhurst via webtypography.net: 66 characters ideal, 45–75 acceptable (http://webtypography.net/2.1.2); Baymard 50–75 (https://baymard.com/blog/line-length-readability).
  - WCAG 2.2 SC 1.4.10 Reflow; SC 1.4.12 Text spacing.
  - MoJ Scrollable pane: "for content, usually a table, which unavoidably overflows the page".
  - GOV.UK Table: always a caption.
  - The Guardian and Medium: a narrow text column inside a wider grid, with wide items alongside.
  - House rules (memory): Arial throughout; no tinted callout boxes; table head `#f3f2f1`, 10px cell padding; 60px between sections; screenshot frame; every table in `.moj-scrollable-pane`.
  - User decisions, 9 Nov 2026: prose stays 16px; change the shared styles and both templates only; no separate write-up.
- **Done looks like:** Prose in both templates is capped at about 66 characters per line while tables and screenshots keep the full width; no Markdown doc scrolls sideways at 390px; table cells wrap; both templates share one table style, one section rhythm and one screenshot frame; Markdown docs with four or more sections get the same contents rail as HTML docs; the template is free of callouts and inline CSS.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A Markdown doc with 4 or more h2 sections | Contents rail on the left, sticky, highlights the section being read (existing `docs-contents-spy.js`) | `_template.html:78-89` (rail rule: delete on docs of two or three sections) |
| S2 | A Markdown doc with fewer than 4 h2 sections | No rail; content in the full-width column | `_template.html:87-88` |
| S3 | A Markdown doc with a wide table, at 390px | The page does not scroll sideways; the table scrolls inside its pane | WCAG 1.4.10; house rule |
| S4 | A Markdown table whose header row is empty (key and value table, e.g. the refinement pack's top table) | No empty grey header band; first column reads as row headers | Audit finding 13; critique of P2 |
| S5 | A Markdown image | Framed as a figure: white, ~20px padding, `#b1b4b6` keyline, caption below if the image has a title, links to the full-size image; not capped by the prose width | House rule (screenshot frames) |
| S6 | Two h2s with the same text in one Markdown doc | Each gets a unique id; contents links go to the right section | `routes.js:42-55`; critique missing item |
| S7 | An HTML doc with its own inline table CSS | Still renders; the shared rule gives `#f3f2f1` head and 10px padding unless the doc overrides it | House rule; P4 |
| S8 | An HTML doc table with prose cells, at 1000px | Cells wrap; the pane scrolls only when there are too many columns | P3 |
| S9 | Prototype pages that render Markdown through the `markdown` filter (`change.njk`, `bug.njk`) | Unchanged: the new renderer is used only for docs | `app/filters.js:44` |
| S10 | JavaScript turned off | Rail links still jump to sections | Progressive enhancement |
| S11 | Print a doc | Header, navigation and footer hidden | `_docs.scss:568-576`, `_template.html:43-45` |
| S12 | A Markdown doc at 320px and 400% zoom | No sideways page scroll except inside table panes | WCAG 1.4.10 |
| S13 | A Markdown doc with a Mermaid diagram | Still renders, from an exact, pinned Mermaid version | Project rule: scripts name an exact version |

## 3. Approach

- **Existing component or pattern to reuse:** MoJ scrollable pane, GOV.UK table classes, the existing MoJ side navigation rail and `docs-contents-spy.js`, `govuk-spacing()`, `.value-prop` for a bold key statement. No new components.
- **Reuse across journeys or keep isolated:** Shared: one set of reading styles in `_docs.scss`, scoped to `.docs-content`, `.app-doc` and `.docs-page`, used by both templates. Nothing reaches `/v3` or `/v4` pages.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Shared styles and both templates now; old inline CSS in existing HTML docs is cleaned up as each doc is next edited | Yes | Yes (user, 9 Nov 2026) |
| B | As A, plus wrap tables in the scrollable pane in the 19 HTML docs that still overflow | | |

What changes, from the workflow's proposals (P numbers) and the critic's fixes:

1. **Measure (P1).** Cap direct-child prose (`p`, `ul`, `ol`, `dl`, `blockquote`, h2–h4, inset text) at `60ch` (built at `66ch` first; Arial's `ch` measured 76–83 characters a line, over the 75 target, so tightened). Leave panes, figures, `pre` and Mermaid uncapped. Paragraphs that only hold an image are not capped.
2. **Markdown tables (P2).** A docs-only marked instance (not the global one) renders tables inside `<div class="moj-scrollable-pane" role="region" tabindex="0">` with GOV.UK table classes, cells parsed with `parseInline`, `align: right` as `govuk-table__cell--numeric`. A table with an empty header row renders without a `thead`, its first column as `th scope="row"`. Delete the Markdown-only table rules (`_docs.scss:158-176`).
3. **Wrapping (P3).** In docs only: table cells `white-space: normal; overflow-wrap: break-word`; `word-break: break-word` on `code`.
4. **One table style (P4).** `#f3f2f1` head row, 10px padding on headers and cells, for `.docs-content` and `.app-doc`.
5. **Markdown layout (P5).** `docs.njk` uses the same body classes, grid and rail as HTML docs. The route builds the rail from the h2s (marked lexer, same slug function) when there are 4 or more. Duplicate slugs get `-2`, `-3`.
6. **Template clean-up (P6, P11).** `_template.html` loses the callouts, the inline `<style>` and the old `/artifacts` back link; gains a `[Summary]` slot and a table caption placeholder, with the table in a pane. Status pills, `pre` and print rules move to `_docs.scss`, and the print block gains the Defra chrome class names.
7. **Line height (P7 fallback).** Prose stays 16px; line height 24px (1.5) for paragraphs and list items in both templates. Markdown h2 and h3 match the HTML docs: h2 at `govuk-heading-l` size, no blue underline; h3 at `govuk-heading-m` size, block, not inline.
8. **Section rhythm (P8).** 60px between sections: `.docs-content h2` keeps `govuk-spacing(9)`; `.app-doc section + section` gets `govuk-spacing(9)`; the h2/h3 spacing from the house rule moves into `_docs.scss`.
9. **Screenshots (P10).** A docs-only marked image renderer outputs a figure with a link to the full image and a caption from the title; one `.app-doc-figure` style for both templates.
10. **Mermaid.** Pin the exact version (`mermaid@11.4.1`).

Not in this change: "Back to top" links and heading link icons (need wording from the content designer, and P12 was rejected for screen readers); 19px prose (user kept 16px); fixing the 19 HTML docs without panes (option B); removing per-doc inline CSS; a style for provenance tags shown as code.

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Every Markdown doc with 4+ sections (`docs.njk`) | Contents rail title | Contents | Existing: `app/docs/_template.html:92` |
| Every Markdown doc with 4+ sections (`docs.njk`) | Contents rail `aria-label` | Contents | Existing: `app/docs/_template.html:91` |
| `app/docs/_template.html` | Summary slot | [Summary] | Placeholder (CLAUDE.md general token rule; `[Summary]` is not yet in its list) |
| `app/docs/_template.html` | Existing tokens: [Artifact title], [Section heading], [Body], [Column], [Cell], meta description | Unchanged | Existing: `_template.html:9-10, 94-95, 102, 105-106, 124-131` |
| `app/docs/_template.html` | Table caption | [Table caption] | Placeholder (CLAUDE.md placeholder list) |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| `app/docs/_template.html` | Decision |
| `app/docs/_template.html` | [State a decision and why — so intentions are explicit.] |
| `app/docs/_template.html` | Open question |
| `app/docs/_template.html` | [Anything that needs the user's input before building.] |
| `app/docs/_template.html` | &larr; All artifacts |

**Content designer check (9 Nov 2026), for the user to decide:**
- "Contents" matches every existing contents rail (title and `aria-label`) across about 70 HTML docs. Two docs title an in-page list "On this page" (`regulator-user-needs.html:170`, archived epics doc); they are not rails, so "Contents" stands unless you want them aligned.
- `[Summary]` is a new token, not in CLAUDE.md's placeholder list.
- The template's own tokens (`[Column]`, `[Cell]`) differ from the list's `[Column 1]`, and its comment and meta description still say "artifacts list" while the banner says "Notes and thinking". Left unchanged here; out of scope.
- `artifact-type` and `artifact-date` metadata stay.

## 5. Plan

- **Pages and files that change:**
  - `app/lib/docs-markdown.js` (new) — docs-only marked instance: unique heading ids, tables in the pane, image-only paragraphs as figures, the h2 contents list. Moved out of `routes.js` during the build because CLAUDE.md forbids building HTML in route files. Test: `tests/lib/docs-markdown.test.js`.
  - `app/routes.js` — the Markdown docs route uses it and passes `contents` (4 or more h2s).
  - `app/views/docs.njk` — body classes, grid and rail; pinned Mermaid.
  - `app/assets/sass/_docs.scss` — measure, table style, wrapping, line height, section rhythm, figure, status pills, `pre`, print; remove Markdown-only table rules.
  - `app/docs/_template.html` — strip callouts and inline CSS; summary and caption placeholders; table in a pane.
  - Rendered effect: all 15 Markdown docs and all 60 HTML docs under `/docs`.
- **Must not change:**
  - Any `/v3` or `/v4` page, or any prototype page using the `markdown` filter.
  - The docs index (`/docs`) layout and section map.
  - Any doc's content or wording.
  - Body text size (16px).
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: none (the snapshot crawls `/v3` and `/v4` only, so it proves prototype pages are untouched)
  - Docs check (throwaway script in the scratchpad, before and after): for every doc under `/docs`, page width at 390px and characters per line of the first long paragraph at 1440px. Expected after: no Markdown doc wider than the viewport at 390px; prose at or under about 75 characters per line.
  - Screenshots before and after, at 1440px and 390px: the refinement pack, the pain points doc, `allocation-roles-and-requirements`, the CSoC reporting build guide.
  - Pages to open: those four, plus a short Markdown doc and a Markdown doc with a Mermaid diagram.
  - Scenarios to walk: S1–S13

## 6. Verification

Filled in during the Verify step.

- `npm test`: passes (jest including 5 new `docs-markdown` tests, `check:data`, `check:journeys`).
- Copy check: `node scripts/check-copy.js` exit 0.
- Snapshot compare (pages changed vs expected): `before-docs-reading` vs `after-docs-reading`, 1,117 `/v3` and `/v4` pages, 0 changed — as expected.
- Docs check (66 docs):

  | Measure | Before | After |
  |---|---|---|
  | Markdown docs wider than 390px | 8 of 15 | 0 of 15 |
  | Markdown docs wider than 320px | not measured | 0 of 15 |
  | HTML docs wider than 390px | 19 | 12 (their tables have no pane: option B, not chosen) |
  | Docs over 75 characters a line at 1440px | 48 | 7 (each has its own layout or inline CSS) |
  | Longest line at 1440px | 166 | 140 (`component-audit-prototype`, own layout) |

- Found and fixed in the build: at 320px every doc was 10px too wide, because `.app-doc .govuk-width-container` added 15px padding on top of GOV.UK's margins and squeezed the 300px Defra logo. The padding now applies from 1020px, where GOV.UK switches to auto margins. HTML docs had the same overflow before this change.
- Scenarios walked: S1 (refinement pack: rail, sticky, highlight), S2 (`epr-regs`, no h2s: no rail, full column), S3 and S12 (all Markdown docs at 390px and 320px), S4 (pack's key and value table: row headers, no head), S5 and S6 (unit tests; no Markdown doc has an image today), S7 (`allocation-roles-and-requirements` screenshot), S9 (snapshot, and a unit test that the global marked is unchanged), S10 (rail items are plain anchor links), S11 (print media: Defra header, service navigation and footer hidden), S13 (pinned Mermaid URL returns 200; no Markdown doc has a diagram today). S8 seen in the after screenshots.
- Commit: this commit.
