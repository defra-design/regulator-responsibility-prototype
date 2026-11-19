# One presentation contract for assessment pages and their child pages

**The rule:** the pill says what an item is. The section it sits in says whether it blocks build. Severity is plain text in its own column, never a pill. Every page uses GOV.UK tags (`govuk-tag`), not the `.status` pill style.

I checked this against the working copy, where another session's uncommitted edits to `find-assessments.js` and `assessment.njk` already add per-source tables and a "Not blocking" group. I edited nothing.

## 1. One status vocabulary

**Buckets**
- **Blocks:** "To resolve". This wording already exists on register page D and on the parent.
- **Does not block:** "Not blocking". This already exists on the parent in the working copy.
- **Good to know:** no existing heading fits, so it is `[Placeholder]` (question 2).

**Pills.** Six colours, one meaning each.

| Shared pill (label, colour) | Bucket | Existing labels it replaces (child type) | Wording change |
|---|---|---|---|
| "Met", green | Good to know | "Meets" (side-by-side flag), "What CDP re-platform does" (register group, stays as its heading), "Works" (scenarios), "Pass" (readiness gates, states rules), "Met" (requirements) | Keep "Met", which the user likes. "Meets" → "Met", "Works" → "Met", "Pass" → "Met" (states) |
| "Partial", yellow | Not blocking by default; To resolve when the model or registry sets `blocking` | "Needs changing" (side-by-side, orange), "Partial" (requirements, readiness), "Warning" (states) | Keep "Partial". "Needs changing" → "Partial", "Warning" → "Partial". The register group heading "Needs changing" stays as it is |
| "Not met", red | To resolve if High, Fail — A or Fail — AA. Not blocking if Medium, Low, Risk or Best practice. To resolve for side-by-side and register items | "Missing" (flag), "Gaps" (register group), "Gap" (scenarios result, readiness `status--warn`), "Not met" (requirements, parent default), "Fail" (states) | Keep "Not met". "Missing" → "Not met", "Gap" → "Not met", "Fail" → "Not met" |
| "Open question", purple | To resolve | "Open question" (flag), "Open questions" (group heading, stays), "Open" (states, yellow), scenario gaps of type rule-unclear, the scenarios "Decisions needed" list | Keep "Open question". "Open" → "Open question". A rule-unclear scenario gap takes this pill instead of "Gap" |
| "Left out on purpose: confirm", purple | To resolve | Register group "dropped" (grey pill on the parent in the working copy) | Label unchanged. Colour grey → purple, because it needs a decision |
| "No example", red | Not blocking | States scenarios with no example; scenarios Example "None" | Label unchanged |
| "Changed on purpose", blue | Good to know | Register group "decided", which has no pill today | Label unchanged. It gains a pill |
| "Resolved", blue | Good to know | Register "Resolved" (heading only), "Answered" (states, green), scenarios "Fixed on …", accessibility "Fixed in this pass" | Keep "Resolved". "Answered" → "Resolved". The "Fixed on <date>: …" line stays as detail text |
| "Future release", grey | Good to know | "Future release" (flag, requirements), the "Later" register group with future items, the B journeys titled "Future release: …" | Label unchanged |
| "Design exploration", grey | Good to know (question 1) | "Design exploration" (flag, blue), "Exploration" (requirements, grey) | Keep "Design exploration". Blue → grey. "Exploration" → "Design exploration" |
| "Removed", grey | Good to know | "Removed" (scenarios), "Out of scope" (readiness), "Blocked" (states) | Keep "Removed". The archived readiness docs are not changed (question 3). "Blocked" stays as states detail; I would not rename it |

**No longer pills.** These words stay, as plain text:
- **Severity:** "High", "Medium", "Low" (scenarios), and "Fail — A", "Fail — AA", "Risk", "Best practice" (accessibility). They go in a "Severity" column. This ends the clashes of red with Gap, orange with Needs changing, and grey with Removed.
- **Evidence strength:** "Grounded", "Team decision", "Inferred" (states) become a text Source column, so 93 green pills no longer drown out 3 red ones.
- **Release scope:** "First release" and "Future release" in the requirements doc's "Roles and releases" table are scope, not item status. That table stays as it is.

**Roll-up pills (parent only, never on item rows).** "Ready for build", "Not ready", "Clear", "Re-check", "{n} to resolve", "File missing" and "Not assessed" stay as they are. One clash remains: "Re-check" and "Partial" are both yellow. It is acceptable because the two never appear in the same column.

## 2. One page skeleton for every child page

1. **H1 and caption.** No change.
2. **Count strip.** One `<p>` holding a pill and a count for each status present, in table order, for example `[Not met] 3 [Open question] 2 [Met] 11`. It is generated from the data. It replaces count prose, so no new words are needed.
3. **"To resolve"** (h2, `#resolve`). Table columns: ID | Item | Status | Severity (only when the page has one) | Decide. "None." when empty. No empty sub-headings.
4. **"Not blocking"** (h2, `#not-blocking`). The same table. Left out when empty.
5. **`[Placeholder]` good to know** (h2, `#good-to-know`). The same table, sorted by pill, inside `govukDetails`. "Met" items may show as a count with a link to the supporting detail (question 4).
6. **Supporting detail.** Screen pairs, scenarios by journey, the full requirements grid, the states tables and sources. Every row carries its pill and an `id` equal to its displayed ID, so links from the parent land on the row.

| Child page type | Existing section → skeleton slot |
|---|---|
| Register page D | body-l count line → 2. "To resolve" → 3, with each finding gaining a pill and the empty "(0) None." h3s dropped. "Resolved" moves out of To resolve → 5. "Later", "Changed on purpose" and "What CDP re-platform does" → 5, with their headings kept as h3s inside it. "Screens side by side" → 6 |
| Side-by-side pages A, B and C | Move to D's layout. The hand-written `model.summary` rows become `model.findings`, with the text carried across verbatim (missing → gap, change → change, question → question, explore and future → later, meets → meets). "What we found" goes, because the register layout replaces it. Pair flags stay under their screens in 6 and each points to its finding by ID. The body-l "N screens side by side…" line → stays below the count strip in 2 |
| Scenarios and gaps | Summary prose and totals table → 6 ("How the list was made" stays). Gaps table → 3 and 4, split by severity. "Decisions needed" folds into the Decide column and the h2 goes (wording removal). Journeys → 6. Scenarios marked future → 5 |
| Requirements (hand-written) | New 3 placed before "Functional requirements", holding the CA-03, CA-14 and Open question 1 bullets verbatim. The "Gaps in the first release" h3 goes. The CA grid, open questions and other h2s → 6, with row ids added |
| States | Summary bullets → 2. Rules that fail or warn, scenarios with "No example", and open questions → 4. The full tables → 6 |
| Accessibility (skill output) | Verdict → 2. "Findings" splits into 3 (Fail — A, Fail — AA) and 4 (Risk, Best practice). "Fixed in this pass" → 5. "What was tested" → 6 |

## 3. The parent page, /assessments/<feature>

The working copy already has this shape: the verdict, a "What needs looking at" table with one row per source page, then one section per source with its own tables. The contract adds the following.

- **Status column of "What needs looking at".** The roll-up pill plus the child's count strip, as in step 2 of the skeleton.
- **Per-source tables.** "To resolve", then "Not blocking" (inside `govukDetails`, as now). Columns: ID | Item | Status | Severity | Decide. The pills come from the shared vocabulary, so parent and child match. The ID links to `child#<row id>`.
- **Good-to-know items.** Counts only, never rows: `[Met] 11 [Changed on purpose] 7 [Future release] 3`, each linking to the child's `#good-to-know`. This answers "does it become a duplicate?": yes, listing the passes would duplicate the child, so the parent shows the count and a link.
- **Change from the working copy.** `LATER_FLAGS` items (Design exploration, Future release) and register `later` move from "Not blocking" rows into these counts.
- **Scenario rows.** The pill becomes the status ("Not met" or "Open question") instead of the severity pill. Severity moves to its own column.

## 4. Changes per file

**New file `.claude/skills/_shared/status-pills.json`**
- `{ key: [label, colour] }` for the 11 pills in section 1.
- The precedent is `_shared/doc-export-client.js`, which `build-side-by-side.js` already reads.
- Read by the three generators and by `find-assessments.js`, so labels cannot drift.

**`scripts/build-side-by-side.js`**
- `FLAG` and `GROUP` take their labels from the shared JSON. The `GROUP` titles and notes stay as they are.
- `findingsTable`: add a Status column with the pill and give each row its `id` (already there). Wrap the table in `moj-scrollable-pane`.
- Drop empty groups instead of printing "None.". Move `Resolved` out of `To resolve` and into the good-to-know section.
- Add the count strip.
- Pair flags: each non-"meets" flag gets a `finding` ID linking to `#<id>`. The build warns when an open flag has none.
- Remove the dead "What we found" layout once A, B and C have findings.
- The raw-path Source column: out of scope here (question 3 covers archives only).

**Models A, B and C (`_cdp-option-2-1-*-side-by-side.json`)**
- Turn `summary.*` into `findings[]` with IDs. The prefixes are new identifiers for the user to approve, for example `RG-`, `PD-`, `AP-`.
- Set `group` from each flag type. Copy text verbatim.
- Reconcile the cases where the summary and the pairs disagree before building: A has 1 vs 2 change and 4 vs 3 question; C has 3 vs 1 question. This is a user decision.

**`.claude/skills/ready-for-build/build-scenarios-doc.js`** (generic)
- `RESULTS` comes from the shared JSON.
- Gap rows: pill is "Open question" when the type is rule-unclear, otherwise "Not met". Severity becomes a text column.
- Split into "To resolve" (high) and "Not blocking" (medium and low).
- A catalogue flag `later: true` (per scenario or per journey) puts scenarios in good to know.
- Remove the "Decisions needed" section. Its content moves into the Decide column.
- Show the full ID and drop `shortId`. Add the count strip.
- A scenario with `fixed` must have `result: "pass"`. The build warns otherwise. CSA-S-019 and CSA-S-039 are re-tested, not edited.

**Catalogues**
- `_v4-csoc-allocation-scenarios.json`: set `later: true` on the two "Future release: …" journeys.

**`.claude/skills/model-data-states/data-states.js`** (generic)
- Pill labels come from the shared JSON.
- Evidence strength becomes plain text.
- Add a "Not blocking" table and the count strip.
- Add row ids R1 and C1.

**`.claude/skills/accessibility-review/SKILL.md`** (lines 175–221)
- State the pill, severity column, bucket and row-id rules.
- Registry `items` include Risk and Best practice with `blocking: false`.

**`.claude/skills/refine-a-feature/SKILL.md`** (lines 82–93) **and the `_docs.scss` comment** (lines 839–843)
- Replace the `.status` rule with "use `govuk-tag` from `_shared/status-pills.json`".
- The `.status` CSS stays, for the archived docs.

**`app/utils/find-assessments.js`**
- Use the shared pills. Scenario pill = status, with severity as a field.
- `later`, `explore` and `future` become counts, not items. `states` returns its Not blocking items.
- `passesOf` returns a strip of counts.

**`app/views/assessment.njk`**
- Add a Severity column. Render the counts as a strip linking to `#good-to-know`.

**`app/docs/_assessments.json`**
- `items[].pill` for CA-14 stays "Partial"; it now matches the shared pill.
- Anchors move from `gaps-first-release` to the row ids `ca-03`, `ca-14` and `resolve`.

**`allocation-roles-and-requirements.html`** (hand-written)
- Add the "To resolve" table, with item text copied from lines 163–168 verbatim.
- Add `id`s to the CA rows.
- Add the count strip, with values from the registry `passes` and `items`.

**Wording changes for the user to approve (old → new)**
- Labels: "Meets" → "Met"; "Works" → "Met"; "Pass" → "Met" (states); "Needs changing" → "Partial" (pill only); "Missing" → "Not met"; "Gap" → "Not met"; "Fail" → "Not met"; "Warning" → "Partial"; "Open" → "Open question"; "Answered" → "Resolved"; "Exploration" → "Design exploration".
- Table headers:
  - Register "ID | Finding | Affects | To decide" → "ID | Item | Status | Affects | Decide".
  - Scenarios gaps "Scenario | Gap | Type | Severity" → "ID | Item | Status | Severity | Decide".
  - Side-by-side flag table "Flag | Finding | Source" → "Status | Item | Source".
- Headings:
  - "Gaps in the first release" → "To resolve".
  - "Decisions needed", "These need a decision before they can be built." and "No open questions." → removed.
  - "What we found" → removed (A, B, C).
  - "None." under empty groups → removed.
  - New good-to-know h2 → `[Placeholder]`.
- Hand-written summary prose that repeats a count: B's "20 need a decision", C's "each waiting on a decision", B's "All 14 requirements… are met". Ask whether to delete each.

## 5. Order of work (smallest safe first)

1. **Shared pills JSON**, read by `find-assessments.js`. Check: `npm test`, and the parent shows the same labels.
2. **`build-side-by-side.js` on page D:** pills on findings, empty groups dropped, Resolved moved, count strip. Check: rebuild D, compare the snapshot, and confirm the tag count equals the number of findings.
3. **A, B and C onto findings** (after the user reconciles the disagreeing counts). Check: rebuild, parent counts equal the child's strip, "What we found" gone.
4. **`build-scenarios-doc.js`:** split by severity, status pill, full IDs, `later`. Check: rebuild the three pages, B's blocking count equals the parent's, nothing shows a red pill and "Fixed" together.
5. **Parent `assessment.njk`:** Severity column, good-to-know counts. Check: open `/assessments/v4-registration` and `/assessments/v4-allocation`.
6. **Hand-written requirements doc:** "To resolve" table and row ids. Check: links from the parent land on the rows.
7. **`data-states.js` and the two SKILL.md rule changes.** Check: rebuild csoc-states. Its "Not blocking" lists 3 "No example" items.

Run steps 1 and 5 only after the other session's `find-assessments.js` and `assessment.njk` work is committed.

## 6. Questions for the user

1. **Design exploration:** good to know (as the register's "Later" defines it) or not blocking? It moves the registration parent count from 12 to 5.
2. **Good-to-know heading:** what should it say? No existing heading fits ("Later", "Resolved" and "What CDP re-platform does" each cover only part).
3. **The two archived build-readiness docs** used as accessibility child pages: rework them to this contract, or drop them so accessibility shows "Not assessed" until accessibility-review runs? Dropping them changes v4 allocation's verdict.
4. **On the parent, should passes stay a count with a link, as recommended,** or should a collapsed list also show? That would duplicate the child.

---

**Not checked:** I took no screenshots and did not check the side-by-side source-path column or the mobile layout. Scenarios `team-decision` items stay hidden; nothing in the audits says they are "changed on purpose". **Risk:** `find-assessments.js` and `assessment.njk` have about 300 uncommitted lines from another session, so this plan is written against that working copy.