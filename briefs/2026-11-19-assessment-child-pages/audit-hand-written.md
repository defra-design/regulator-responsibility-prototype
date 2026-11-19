# Hand-written and other child pages: consistency audit (read only)

**Note before reading:** another session is changing `app/utils/find-assessments.js` right now (uncommitted, about 88 lines). It removes `toDo` and `notBlocking`, and adds `pill`, `passes` and `LATER_FLAGS`. The template `app/views/assessment.njk` still reads `feature.todo`, so the running pages show "To do / Nothing to do" next to "3 to resolve" and "Not ready". That mismatch comes from the change in progress, not from the design. I analysed the committed HEAD (57c364cb) and also looked at the new diff. I took no screenshots, so the 5-second test below is judged from the markup.

---

## 1. Parent: /assessments/v4-allocation and /assessments/v4-registration
Files: `app/views/assessment.njk`, `app/views/macros/assessment-tag/template.njk`, `app/utils/find-assessments.js`

**Structure (HEAD):**
- H1, then the verdict pill.
- H2 "To do": a numbered list of Resolve, Re-check, File missing and Assess items.
- H2 "Not blocking": inside a details component.
- H2 "Doing the right thing": a table with the columns Assessment / Status / Assessed.
- H2 "Built the right way": the same table.
- H2 "Evidence".

The split between needing action and good to know is obvious (To do vs Not blocking). Nothing on the page says what passed.

**Vocabulary (all `govuk-tag`):**

| Where | Label | Tag colour |
|---|---|---|
| Verdict, `assessment-tag/template.njk:13-27` | "Ready for build" | green |
| | "Not ready" | red |
| | "Clear" | green |
| | "Re-check" | yellow |
| | "{n} to resolve" | orange |
| | "File missing" | grey |
| | "Not assessed" | grey |
| To do list, `assessment.njk:36,42,64,67` | "Resolve" | orange |
| | "Re-check" | yellow |
| | "File missing" | grey |
| | "Assess" | grey |
| Not blocking, `assessment.njk:90` | "Medium" | orange |
| | "Low" | grey |

- In the new diff (`find-assessments.js` FLAG/FINDING/SEVERITY), each item copies its child's own pill: "Meets", "Missing", "Needs changing", "Design exploration", "Open question", "Future release", "Left out on purpose: confirm", "Later", "High", "Medium", "Low" and "Works".
- For hand-written children the default is `{ label: 'Not met', colour: 'red' }`.

**IDs and anchors:** each item links to `child.href#anchor`. The registry `items` carry `anchor`. Every requirements item points at `#gaps-first-release`, not at its own row.

**Summary:** one pill per lens and one per child, for example "3 to resolve" and "Re-check". There is no count of what passes yet; the new diff adds `passes`.

---

## 2. Requirements status: /docs/certificates-of-compliance/requirements/allocation-roles-and-requirements
Hand-written HTML, 408 lines.

**Structure:**
- Lead paragraph (line 101): "Across the four sections, 12 of 14 are met everywhere; CA-03 and CA-14 are not met in every section."
- H2 "Functional requirements" (107). It holds the main table at 128-141, then these H3s:
  - "Notes and open questions" (146): Question / Answer / In the prototype. The status sits in prose: "Certificates: met… Registration and packaging data: not met."
  - "Gaps in the first release" (163): a bullet list, the needs-action items.
  - "In the prototype but not in the requirements" (170)
  - "Changes from earlier decisions" (185)
  - Two details components with the superseded 11 Nov and 6 Jul tables
  - "What an allocation is" (274)
- Then the H2s: "Roles and releases" (284), "User needs" (309), "Decisions" (337), "Deferred needs" (350), "Accessibility" (360), "See it in the prototype" (370).

**Split:** needs-action items sit in an unlabelled H3 below a 14-row table and the open questions. The good-to-know sections are mixed in at the same heading level. It fails the 5-second test: the reader has to scan 56 cells for the yellow and red pills.

**Vocabulary (`govuk-tag`):**

| Label | Tag colour | Where |
|---|---|---|
| "Met" | green | 86 in total, including 128-141 |
| "Partial" | yellow | 130, 141 ×3 |
| "Not met" | red | 130, plus DF-01/02 in the old table |
| "First release" | green | 293, 372, old table |
| "Future release" | grey | 294, 379 |
| "Exploration" | grey | 295-296, 389 |

- "Single role" column: a raw emoji `&#9989;` (✅), or the text "System" (CA-14 row, 141).
- Open-question status words are plain text: "met" and "not met".
- Gaps are not pills: each gap is `<strong>CA-03</strong> &mdash;`.

**IDs and anchors:** `CA-01`…`CA-14` are `<th scope="row">` with no `id`, so rows cannot be linked. Section ids: `requirements`, `open-questions`, `gaps-first-release`, `compare`, `user-needs`, `scope`, `gaps`, `accessibility`, `prototype`. There are also empty anchor spans: `agreed`, `coverage`, `releases`, `roles` and others (105-106, 283). Open questions have no ID; the gaps list calls one "Open question 1".

**Summary:** one prose sentence (101). No pill counts.

---

## 3. Old readiness docs used as accessibility children (#gates)
- `app/docs/cdp-across-journeys/archive/allocation-build-readiness-registration-packaging-approved-people.html` (232 lines)
- `app/docs/certificates-of-compliance/archive/allocation-build-readiness-csoc.html` (293 lines)

**Structure (both):** sections with ids
- Verdict (`#verdict`)
- Gate results (`#gates`): Gate / Result / Findings, 4 gates
- Requirements trace (`#requirements`)
- Prioritised gaps (`#gaps`). CSoC has the H3s "Blockers", "Should fix" and "Nice to have", each answered "None."
- Supporting coverage (`#supporting`)
- Fit to the live front end (`#live-fit`)
- Decisions needed (`#decisions`)

Needs-action items sit in "Prioritised gaps" and "Decisions needed", and both say "None". Good-to-know items ("Settled by the team…", "Fixed the same day:") sit inside Verdict.

**Vocabulary:** a custom `.status` class, not `govuk-tag`.
- Defined inline in each file (lines 24-27) and again in `app/assets/sass/_docs.scss:845-858`. The shared rule wins on shape; the colours are the same.

| Label | Class | Where |
|---|---|---|
| "Pass" | `status--good` | gates 128/140/152/157; CSoC supporting/live-fit |
| "Met" | `status--good` | trace rows |
| "Partial" | `status--warn` | CSoC 190 |
| "Not met" | `status--bad` | CSoC 199 |
| "Out of scope" | `status--warn` | registration 191, 194 |
| "Gap" | `status--warn` | CSoC 245, 247, 267-272 |

- Verdict is bold prose: "Ready for build."
- `_docs.scss` comment (839-843): `.status` is for "audits, readiness docs and refinement packs", and `govuk-tag` is for "copies of the prototype's own status tags".

**IDs:** section ids only. The trace uses the superseded TL-/CW-/DR-/DF- IDs (6 July set), not CA-01..14. Scenario refs (S015 and others) appear in text but don't link.

**Summary:** a Verdict paragraph, plus CSoC gate 3 prose: "17 of 19 agreed requirements are met."

**Problems specific to these two:**
- CSoC gate 3 shows "Pass" while its own trace shows "Partial" (TL-05) and "Not met" (DF-01, DF-02).
- CSoC's "Gap" uses `status--warn` (orange), but the scenarios doc's "Gap" is `govuk-tag--red`.
- The CSoC doc carries "Archived 13 November 2026… out of date" (line 88). The registration doc sits in `archive/` with no archive notice and still says "Ready for build."
- The parent links both as "accessibility" children, but they are titled "build readiness". `#gates` covers all four gates, and accessibility is only gate 4.

---

## 4. States model: /docs/certificates-of-compliance/reference/csoc-states
Generated by `.claude/skills/model-data-states/data-states.js`.

**Structure:** sections, all H2 — `#summary`, `#states`, `#transitions`, `#rules`, `#cases` (heading "Scenarios"), `#questions`, `#sources` ("Sources and views"). Inside Summary there is an H3 "Not covered by this model".
- Needs-action items: "No example" scenarios (3, shown red in rows C21-C23), "Fail" and "Warning" rules, and "Open" questions. They are spread through long tables in model order, with no grouping. You learn only from the summary bullet that 3 exist.

**Vocabulary (`govuk-tag`):**

| Label | Tag colour | Defined at | Meaning |
|---|---|---|---|
| "Pass" | green | :250 | rule result |
| "Fail" | red | :251 | rule result |
| "Warning" | yellow | :252 | rule result |
| "No example" | red | :261 | scenario has no example |
| "Blocked" | grey | :260 | scenario blocked |
| "Answered" | green | :272 | question |
| "Open" | yellow | :273 | question |
| "Grounded" | green | :189 | how well a source is evidenced, 93 times |
| "Team decision" | purple | :188 | how well a source is evidenced |
| "Inferred" | orange | :184 | how well a source is evidenced |
| Actor ("Regulator", "Organisation", "System") | grey, `ds-actor`, own colour at :304 | :247 | who triggers a transition |

The 93 green "Grounded" pills drown out the 3 red "No example" ones.

**IDs:** R1… and C1… are bold text, with no row `id`, so they cannot be linked.

**Summary (`:233-236`):** "19 rules: 19 passing, 0 failing, 0 warnings", "34 scenarios: 31 with a working example, 3 with none", "0 open questions, 0 answered". The page says "with none" where the pill says "No example".

**Wiring:** `find-assessments.js:70` returns `[]` for `states`, so "No example" items never reach the parent. The page also uses `.ds-scroll` rather than the shared pane. That is fine for docs (memory `feedback-doc-tables-full-width`).

---

## 5. Accessibility-review report shape (future children)
`.claude/skills/accessibility-review/SKILL.md:175-221`

- **Severity words:** "Fail — A", "Fail — AA", "Risk", "Best practice" (table at 179-184).
- **Sections:** Verdict ("meets WCAG 2.2 AA / does not"), What was tested, Findings (criterion, level, severity, `file:line`, effect, fix), Fixed in this pass, Still open.
- **Pills:** the skill specifies no tag class or colour, so each run will choose its own.
- **Items:** only Fail — A and Fail — AA go to the registry `items` (lines 202-204). "Risk" and "Best practice" never reach the parent. The skill also says nothing about which is good to know and which needs action.
- **Anchors:** "`anchor`" is required, but the skill doesn't say each finding row needs an `id`.
- **Default pill:** under the new diff, items with no `pill` show red "Not met", which is not a WCAG word.

---

## 6. Where wording and pills differ across child types

| Meaning | Side-by-side (`build-side-by-side.js:31-40,79-86`) | Scenarios (`build-scenarios-doc.js:14-15`) | Requirements doc | Readiness docs | States | Parent |
|---|---|---|---|---|---|---|
| Good | "Meets" green | "Works" green (not "Pass") | "Met" green | "Pass" / "Met" `status--good` | "Pass" green, "Grounded" green | "Clear" green |
| Partly | "Needs changing" orange | — | "Partial" yellow | "Partial" `status--warn` (orange) | "Warning" yellow | — |
| Bad | "Missing" red | "Gap" red | "Not met" red | "Not met" `status--bad`, "Gap" `status--warn` | "Fail" red, "No example" red | "Not met" red (diff default) |
| Undecided | "Open question" purple | — | prose | "Decisions needed" prose | "Open" yellow | — |
| Later | "Future release" grey, "Design exploration" blue, group "Later" | "Removed" grey | "Future release" grey, "Exploration" grey | "Out of scope" `status--warn` | "Blocked" grey | "Later" grey (diff) |
| Severity | — | "High" red, "Medium" orange, "Low" grey | none | "Blockers" / "Should fix" / "Nice to have" (headings) | rule `severity` hidden | "Medium" orange, "Low" grey |

Collisions to note:
- Yellow means "Partial" on one page, "Warning" or "Open" on another, and "Re-check" on the parent.
- Orange means "Needs changing", "Medium", "Inferred", "Resolve" and "{n} to resolve".
- "Exploration" is grey here but "Design exploration" is blue on the side-by-side.

---

## 7. Problems for a reader asking "what do I need to do?", ranked
1. **The requirements doc has no section for things to do.** The 3 blocking items sit in an unlabelled bullet list below a 14×4 grid of pills. They are bold IDs, not pills. The grid also calls CA-14 "Partial", while the parent (under the new default) would call it "Not met".
2. **There is no shared label for "good" or "bad".** Meets / Works / Met / Pass / Clear all mean good; Missing / Gap / Not met / Fail / No example all mean bad. The same colour means different things (yellow, orange).
3. **The readiness children contradict themselves and the parent.** Gate 3 says "Pass" beside "Partial" and "Not met". Both say "Ready for build" while the parent says "Re-check". One has no archive notice. Both use old TL/CW IDs where the requirements child uses CA IDs.
4. **Two pill systems.** Readiness docs use the custom `.status` (and the `_docs.scss` comment endorses it for audits). Every other child, and the parent, uses `govuk-tag`.
5. **Items can't be linked one by one.** Requirements rows, states rules and scenarios, and readiness gates have no row ids. Parent links land on a section, not the item.
6. **States and accessibility items never reach the parent.** States are hard-coded to `[]`. Accessibility "Risk" and "Best practice" are dropped, and its pill colours are unspecified.
7. **Good-to-know items are hidden or scattered.** Readiness puts "Settled" and "Fixed" inside Verdict. Requirements spreads them across six H2s. States has no grouping, and 93 "Grounded" pills drown out 3 "No example".
8. **Summaries differ.** Requirements and readiness summarise in prose. States uses a count list with words ("with none") that differ from its pills. The parent shows only the open count.

---

I did not cover the side-by-side and scenarios pages in depth; they are out of scope and I cite only their label maps. Before relying on the parent's behaviour, re-check the uncommitted `find-assessments.js` change.