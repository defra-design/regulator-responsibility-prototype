# Scenarios and gaps docs: audit (read only)

All three pages come from one generator, `.claude/skills/ready-for-build/build-scenarios-doc.js` (G below). I rebuilt each page from its catalogue into scratch and diffed it against the committed HTML. There was no drift, so everything below applies to all three pages. I took no screenshots because the dev server was not running at localhost:3000. The findings come from the HTML, the catalogues and the generator.

| Page | Catalogue | idPrefix | Scenarios (pass / gap / removed) | Gaps by severity (High / Medium / Low) |
|---|---|---|---|---|
| A `/docs/cdp-across-journeys/audits/allocation-prototype-gaps-registration-packaging-approved-people` | `_v4-allocation-lists-scenarios.json` | `VAL-` | 62 / 0 / 0 | 0 / 0 / 0 |
| B `/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc` | `_v4-csoc-allocation-scenarios.json` | `CSA-` | 126 / 29 / 2 | 0 / 7 / 22 |
| C `/docs/certificates-of-compliance/audits/csoc-scenarios-and-gaps` | `_csoc-scenarios.json` | `CSOC-` | 108 / 6 / 6 | 0 / 4 / 2 |

## 1. Structure (the same on all three pages, G:186 nav, G:265-299)

**Order of sections:**
- Left rail "Contents" (MoJ side nav): Summary, Gaps, Decisions needed, Scenarios, and User flows (C only).
- H1, then caption.
- **h2 Summary**
  - `doc.summary` paragraphs, written by hand
  - Totals table
  - h3 "How the list was made"
- **h2 Gaps**: the gaps table, or "No gaps."
- **h2 Decisions needed**: a numbered list, or "No open questions."
- **h2 Scenarios**: one h3 per journey, each with a scenarios table.
- **h2 User flows**: C only.

**Where the "needs action" items sit:** under Gaps and Decisions needed, near the top. That part is clear.

**Where the "good to know" items sit:** they are not separated out.
- Passes, removed scenarios, fixed scenarios and team decisions are all mixed into the per-journey Scenarios tables.
- **Fixed:** shown only as a muted line, "Fixed on <date>: …" (G:176).
- **Decided:** `sourceKind: "team-decision"` is never rendered (A 20, B 38, C 8). Neither are `notAGap`, `resolvedGap`, `observed`, `source`, `requirementId` or `lenses`.
- **Later:** B puts future-release scenarios in ordinary journeys, "Future release: basic user" and "Future release: allocation panel". One of them is a Medium gap, ranked in the Gaps table next to first-release gaps.

**Can you tell the split in 5 seconds?**
- **A:** yes. It has 0 gaps. But the H1/title says "Allocation prototype gaps" and the page has none, which is confusing.
- **C:** mostly. There are 6 gaps and a short Decisions list.
- **B:** no.
  - 29 gaps sit in one table, and 22 of them are Low.
  - Decisions needed has 22 items, several of them repeated (Q5 ×2, Q6 ×3).
  - 4 hand-written summary paragraphs with **bold** labels "1. Requirements." through "4. For the team conversation." sit above the totals.

## 2. Status vocabulary

Every pill is `<strong class="govuk-tag govuk-tag--{colour}">` (G:21). No custom classes are used.

| Label (exact) | Class | Meaning | Defined |
|---|---|---|---|
| `Works` | `govuk-tag--green` | Scenario result: works in the prototype | G:14 `pass` |
| `Gap` | `govuk-tag--red` | Scenario result: fails, and survived a second review | G:14 `gap` |
| `Removed` | `govuk-tag--grey` | Scenario no longer applies (feature removed) | G:14 `removed` |
| `High` | `govuk-tag--red` | Gap severity | G:15 |
| `Medium` | `govuk-tag--orange` | Gap severity | G:15 |
| `Low` | `govuk-tag--grey` | Gap severity | G:15 |
| `Notes and thinking` | `govuk-tag--blue` + phase-banner tag | Phase banner | G:244, `doc.chrome.phaseTag` |

**Words shown without a pill:**
- **Gap type** is plain text in the "Type" column, from `label()` (G:22, G:138): "Rule unclear", "Behaviour missing", "Contradicts rule", "No example data". The same types appear in prose from TYPE_CLAUSE (G:85-90): "is/are missing behaviour", "needs/need a decision", "breaks/break a rule", "has/have no example to open".
- **Fix line:** `Fix: …` in muted `govuk-body-s app-muted` (G:137).
- **Fixed line:** `Fixed on <date>: <how>`, also muted (G:176).
- **Missing example:** `None` with `app-empty-state` in the Example column (G:178). Only C uses it, once.
- **Journey line:** "N scenarios, N working[, N removed]." (G:157).
- **Fixed copy:** "No gaps." (G:144), "No open questions." (G:151), "These need a decision before they can be built." (G:147), "Highest severity first." (G:125), "Grouped by journey. Example links open a record that shows the scenario." (G:296).
- **Column headers:**
  - Totals: "Scenarios | Working in the prototype | Gaps | High | Medium | Low" (G:114)
  - Gaps: "Scenario | Gap | Type | Severity" (G:131)
  - Journey: "ID | Situation | What should happen | Result | Example" (G:169)

**Collisions within these pages:**
- Grey means both `Removed` (no longer applies) and `Low` (still a gap).
- Red means both `Gap` (result) and `High` (severity).

## 3. IDs and anchors

- **Full ID:** `{prefix}S-NNN` (VAL-S-001, CSA-S-019, CSOC-S-012). It is the row's `id` (G:173), so `#CSA-S-019` deep-links, and the row turns yellow on `:target` (G:229).
- **Displayed ID:** a short form from `shortId()` (G:69), which strips the prefix and the first hyphen, so every page shows "S012"-style IDs. These collide across pages: B and C both have an "S039". The assessment page uses the full IDs (`find-assessments.js:50`), so the IDs shown on the assessment page and on the child page do not match.
- **Other anchors:** journey h3s get `j-<slug>` (G:162). Sections are `#summary`, `#gaps`, `#questions`, `#scenarios` and `#user-flows`.
- **Gap rows and Decisions items** link to the scenario row (G:70).
- **`requirementId` is never shown,** although it exists on A (14 rows) and B (136 matches in the JSON). There is no link from a scenario to the requirements status doc.

## 4. Summary and counts

- **Totals table** (G:110-122): one row with 6 numbers and no pills. The caption is visually hidden.
- **Removed scenarios** are left out of "Scenarios": B shows 155, not 157, and C shows 114, not 120.
- **The table does not show:** fixed count, decided count, how many need a decision, or how many block.
- **Prose added by hand** in `doc.summary` repeats or contradicts the table:
  - **C:** "6 remain, each waiting on a decision or new wording". The gap intro says "4 are missing behaviour and 2 need a decision", and Decisions needed lists **5**.
  - **B:** the gap intro says "20 need a decision" while Decisions needed lists **22**. G:77 also adds every gap that has a `gap.question`, not only rule-unclear ones.
  - **B:** the summary says "All 14 requirements (CA-01 to CA-14) are met". This is a requirements verdict written in prose with no pill.
- **No Ready / Not ready verdict** on any page. This is deliberate: SKILL.md:471 and :497 say the verdict lives on `/assessments` in this repo.

## 5. How the wording and pills differ from the other child types

- **Result word:** these pages say `Works`, where the brief calls the scenario result "Pass" and build-readiness uses "Pass" with `status--good`. Requirements docs use "Met", side-by-side uses "Meets".
- **Failure word:** `Gap` here, against "Missing" on side-by-side and "Not met" or "Partial" on requirements docs.
- **Severity:** only these pages grade High, Medium and Low. The other types have no severity.
- **What blocks:** the assessment treats only `high` as blocking (`find-assessments.js:9`, `:50` `blocking: s.gap.severity === 'high'`). Every open register flag counts as blocking (`:56`, `:63`). These pages give every gap a red `Gap` pill whatever its severity, and never say which gaps block. All 35 gaps across B and C are Medium or Low, so none block on `/assessments`, but they look like action items here.
- **Decided items:** "Design exploration" and "Decision" style flags on side-by-side and register docs have no equivalent here. Team decisions are hidden in `sourceKind`.
- **Gap type:** plain text here, where side-by-side flags are pills.
- **Pill classes:** these pages use only standard `govuk-tag--*` classes. Build-readiness uses the custom `status--good`.

## 6. Problems for a reader asking "what do I need to do?" (worst first)

1. **Red pill on every gap, but only High blocks.** Every gap gets a red `Gap` pill, while the assessment counts only High gaps as blocking. A Low gap looks as urgent as a High one, and the page never says what blocks build (B: 22 Low items sit among 29 "Gaps").
2. **"Later" work is listed as current gaps.** On B, future-release scenarios are ranked in the same Gaps table as first-release ones; for example, the Medium gap under "Future release: basic user".
3. **Counts disagree.** Gap intro, Decisions list and summary prose give different numbers: B says 20 and lists 22, C says 2 and lists 5, and C's prose says "each waiting on a decision".
4. **Decisions needed repeats the Gaps table.** It is a second list of the same items, with near-duplicate entries (B: Q5 on S024 and S027; Q6 on S045, S057 and S124). It has no severity pill and does not say who answers.
5. **Grey pill means two things.** `Removed` and `Low` share `govuk-tag--grey`.
6. **Fixed gaps look open.** On B, CSA-S-019 and CSA-S-039 carry a red `Gap` pill and also a "Fixed on …" line.
7. **Good-to-know items are hidden or shown faintly.** Decided, fixed, not-a-gap and resolved items have no pill or section. Team decisions are not shown at all.
8. **IDs don't match.** Short IDs ("S039") clash between docs and differ from the full IDs on `/assessments`. `requirementId` is not shown, so a reader cannot cross-reference the requirements doc.
9. **Titles don't match content.** A's H1/title "Allocation prototype gaps…" sits on a page with 0 gaps. C's H1/title "CSoC prototype gaps" differs from its slug and nav name "scenarios and gaps".
10. **Hand-written summaries vary by page.** B's numbered bold paragraphs, A's "fixed or settled" paragraph and C's re-check line follow no shared pattern.

Files: `/Users/alexcolbeck/Github/regulator-responsibility-prototype/.claude/skills/ready-for-build/build-scenarios-doc.js`, `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/utils/find-assessments.js`, and the catalogues and HTML under `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/{cdp-across-journeys,certificates-of-compliance}/audits/`.

Not checked: how the pages look on screen (no screenshots, dev server down), and the HTML of the other child types. Their labels above come from the task text, not from their files.