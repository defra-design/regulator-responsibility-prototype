---
title: Docs index as section cards
status: done
started: 2026-11-10
area: Notes and thinking (/docs index)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Docs index as section cards

## 1. Context and goal

- **Problem:** The docs index shows one section at a time in tabs that scroll sideways, so you cannot see every section at once or tell where a doc might be without opening each tab. (User, 10 Nov 2026)
- **Who:** The team using Notes and thinking (designers, BAs, engineers, product).
- **User needs:** Not applicable: an internal tool, not a regulator journey.
- **Evidence:** User request, 10 Nov 2026: "cards for each section, that has a show more button which reveals all related to that section … we can see all the sections then drill into them if needed." Approach chosen in chat the same day: cards with Details.
- **Done looks like:** /docs shows every section as a stacked card with its title, description and key docs; "show more" opens the rest of that section's docs inside the card; /docs#<section> still lands on that section.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Open /docs | Every section is a card, in `DOCS_SECTIONS` order, then Archive last. No tabs. | User, 10 Nov |
| S2 | A section with key docs and more docs | Card lists its key docs as links; a Details control reveals the section's full table (titles and descriptions). | User, 10 Nov |
| S3 | A section whose docs are all key docs | No Details control: there is nothing more to show. | Assumption |
| S4 | A section with no key docs (Archive, 57 docs) | Card shows title and Details only. | `buildDocsIndex` in app/routes.js |
| S5 | A section with `groups` (Allocation: CSoC, General) | Inside Details, one h3 and table per group, as now. | Commit 38be6933 |
| S6 | /docs#allocation (breadcrumbs, ?topic= redirect, old links) | Page scrolls to the Allocation card. | `docBreadcrumbs`, `?topic=` redirect in app/routes.js |
| S7 | JavaScript off | Every card and Details works (native `<details>`). | GOV.UK Details component |
| S8 | 320px wide | No sideways scroll; cards stack full width. | WCAG 1.4.10 |
| S9 | Keyboard | Tab reaches each key doc link and each Details summary in reading order; Enter opens it. | WCAG 2.1.1 |
| S10 | A section with no docs | Not shown (already filtered out). | `buildDocsIndex` |

## 3. Approach

- **Existing component or pattern to reuse:** `govukDetails` for "show more"; the existing `docTable` macro for the revealed table; card look from `app-card` in `_v4.scss` (border, padding, white background), restyled for docs because that card is one whole-card link and these hold several links.
- **Reuse across journeys or keep isolated:** Isolated to the docs index.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Stacked cards, key docs visible, Details reveals the full section table | Yes | Yes (User, 10 Nov) |
| B | GOV.UK Accordion, one section per area | | |
| C | Card grid, each card links to its own section page | | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| /docs | Card heading (h2) | Each section `title`, unchanged | Existing: app/routes.js `DOCS_SECTIONS` |
| /docs | Card description | Each section `description`, unchanged | Existing: app/routes.js `DOCS_SECTIONS` |
| /docs | Archive card heading | Archive | Existing: app/views/docs-index.njk (tab label) |
| /docs | Key doc links | Each doc's title, unchanged | Existing: each doc's `<title>` or H1 |
| /docs | Details summary | Show all | User, 10 Nov 2026 |
| /docs | Group headings inside Details | CSoC, General | Existing: app/routes.js `groups` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| /docs | None: tab labels become card headings with the same wording. |

**Content designer check** (10 Nov 2026), for the user to decide:
- No existing Details summary says "Show all". The nearest are "Show N commit(s)" (app/views/change.njk:330) and "Latest changes (N)" (app/views/includes/milestone-changes.njk:38).
- A count in the summary needs a singular form for 1, as change.njk:330 has.
- The other rows match their sources.
- Inherited: the section title "CDP move & improve" (app/routes.js:806) uses "&", and the style guide says "and". User, 10 Nov 2026: leave it.

## 5. Plan

- **Pages and files that change:**
  - `app/views/docs-index.njk`: tabs replaced by one card per section (`<section id="<slug>">`), key docs list, `govukDetails` wrapping the existing table (or grouped tables).
  - `app/routes.js` `buildDocsIndex`: each section also returns `keyDocs` (the `key` docs found) so the card can list them. No HTML in routes.
  - `app/assets/sass/_docs.scss`: add a docs card block; remove the now unused `app-docs-tabs` rules.
  - `app/assets/javascripts/docs-tabs.js`: deleted; it only drove the tab row's scroll buttons (added during build).
- **Must not change:** which docs each section lists and their order; doc titles and descriptions; doc URLs; breadcrumbs; every prototype page under /v3 and /v4.
- **How we check it:**
  - `npm test` passes; `node scripts/check-copy.js` passes.
  - Snapshot compare: 0 pages change (the snapshot covers /v3 and /v4 only).
  - Every doc listed in the old tabs is still listed on the new page (count before and after: 110).
  - Pages to open: /docs, /docs#allocation, /docs#archive.
  - Scenarios to walk: S1–S10, including 320px and keyboard.

## 6. Verification

Filled in during the Verify step.

- `npm test`: 193 passed; data and journey checks pass.
- Copy check: passes.
- Snapshot compare: 1,118 pages, 0 changed (expected 0).
- Scenarios walked:
  - S1: 7 cards in order, Archive last, no tabs left.
  - S2: each card lists its key docs (5, 5, 3, 4, 3, 1) and "Show all" opens the full table. 110 unique docs are listed, the same as before.
  - S3: not hit today, because every section has more docs than key docs. The template only shows Details when there are more.
  - S4: Archive shows only "Show all", which opens 57 docs.
  - S5: Allocation's "Show all" shows the CSoC and General groups.
  - S6: `/docs#allocation` puts the card at the top of the screen, and `?topic=allocation` redirects to `/docs#allocation`.
  - S7: works without JavaScript because `<details>` is native. The tab script has been removed.
  - S8: no sideways scroll at 320px, open or closed. At 1440px also 0.
  - S9: Tab goes through each card's key doc links, then its "Show all", card by card.
  - S10: unchanged (empty sections are filtered out in `buildDocsIndex`).
- Commit: this one.
