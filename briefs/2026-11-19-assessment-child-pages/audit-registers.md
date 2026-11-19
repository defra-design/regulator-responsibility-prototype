## Scope: findings registers and side-by-side pages (all from `scripts/build-side-by-side.js`)

Pages audited. All four are generated, and the HTML matches the models (tag counts checked against the JSON):
- A: `/docs/cdp-across-journeys/audits/cdp-option-2-1-registration-side-by-side`: 13 pairs, 35 pair flags, 32 summary rows
- B: `…/cdp-option-2-1-packaging-data-side-by-side`: 11 pairs, 28 flags, 25 summary rows
- C: `…/cdp-option-2-1-approved-people-side-by-side`: 6 pairs, 10 flags, 14 summary rows
- D: `/docs/cdp-across-journeys/archive/csoc-option-2-1-needs-and-gaps`: 39 findings, 12 pairs, 0 pair flags

One correction to the brief: A and B have no findings list either. All three side-by-side pages (A, B, C) use the "no findings" layout. Only D has a findings register. The generator has two layouts, chosen by whether `model.findings` exists (`build-side-by-side.js:279-298`).

---

### 1. Structure

**A, B and C (flag layout)**
- Order: H1, then one `govuk-body-l` line, then `Summary` (h2), then `What we found` (h2, one table), then one h2 per area with an h3 per screen pair. Each pair has a flags table under its screenshots.
- Where "needs action" and "good to know" sit: they are mixed in one table. `What we found` takes rows in the fixed order missing, change, question, explore, meets, future (`:182`). Action rows come first, but there is no sub-heading, count or divider between action and good to know. In A that is 32 rows to scan.
- Under each pair, the flags table again mixes Meets with Open question in whatever order the model gives. A carries 67 pills in total.
- Split obvious in 5 seconds? **No.** The body-l line counts screens, not actions: "13 screens side by side, 0 of them with no equivalent in the current service." (`:289`). Nothing at the top says how many things need doing.

**D (register layout)**
- Order: H1, body-l count line, then `Summary` (h2) with intro, a count sentence and `Sources` (h3).
- Then `To resolve (4)` (h2). Under it, h3s: `Gaps (0)`, `Needs changing (0)`, `Open questions (4)`, `Left out on purpose: confirm (0)`, `Resolved (8)`.
- Then the h2s `Later (9)`, `Changed on purpose (7)`, `What CDP re-platform does (11)`, `Screens side by side`, and the pairs (`:118-133`).
- Where "needs action" and "good to know" sit: the split is by heading. Action comes first, good to know after. Two weak spots:
  - `Resolved` (good to know) sits inside the `To resolve` h2 (`:126`).
  - Empty groups still render a heading plus "None." (`:96`). So 3 of the 5 h3s under To resolve are "(0) None.".
- Split obvious in 5 seconds? **Mostly yes**, from the headings and the count line. But the rows carry **no pill at all**: the page has 0 `govuk-tag`s. Status comes only from the heading a row sits under.

### 2. Status vocabulary

**Pair flags (A, B and C; D has none)**, from `FLAG` at `build-side-by-side.js:31-41`, rendered as `<strong class="govuk-tag …">` at `:146`:

| Label | Class | Meaning (comment or note in code) |
|---|---|---|
| `Meets` | `govuk-tag--green` | meets the need |
| `Missing` | `govuk-tag--red` | (no comment; header comment `:8-10`: "is missing it") |
| `Needs changing` | `govuk-tag--orange` | (header `:9`) |
| `Design exploration` | `govuk-tag--blue` | "A gap the team will explore as a design option rather than build as is." (`:35`) |
| `Open question` | `govuk-tag--purple` | "A need the team has not yet agreed exists, so it is neither met nor missing." (`:37`) |
| `Future release` | `govuk-tag--grey` | "Comes with the team lead and caseworker roles, after the first release." (`:39`) |

Labels in use: A uses all of them except Missing. B and C use only Meets, Open question and Future release.

**Register groups (D)**, from `GROUP` at `:79-87`. These are h2/h3 titles plus a note, with no pill:

| Title | Note (quoted) | In To resolve? |
|---|---|---|
| `Gaps` | "CDP re-platform does not do it, and nobody has decided to leave it out." | yes |
| `Needs changing` | "CDP re-platform does it, but loses something." | yes |
| `Open questions` | "Needs a team decision before build." | yes |
| `Left out on purpose: confirm` | "Decided, but it leaves needs or requirements unmet. Confirm the decision still stands." | yes |
| `Later` | "Design exploration or a future release. Not in the first release." | no |
| `Changed on purpose` | "Different from the current service by decision. No action needed." | no |
| `What CDP re-platform does` | "Like the current service, or better." | no |
| `Resolved` | "Findings the team has decided, with the decision." (`:127`) | h3 inside To resolve |

The column headers differ between the two table types:
- Flag table: `Flag | Finding | Source` (`:144`)
- Register: `ID | Finding | Affects` plus `To decide` or `Decision` (`:99-100`, `:124`, `:127`)

### 3. IDs and anchors

- **A, B and C:**
  - No item IDs.
  - Each pair has the anchor `#<section.id>--<pair.id>`, for example `#filters--filter-name` (`:168`). The anchor belongs to the pair, not to the flag. A pair with 2 open flags (A: `filter-name`, `basic-to-action`) gives two parent items with the same id and anchor.
  - `What we found` rows have no anchor and no link to their pair.
  - The parent shows `p.id` (for example `filter-name`) as the ID (`find-assessments.js:72`).
- **D:**
  - Stable IDs `CS-01…`, with the row anchor set to the lowercase ID, `#cs-02` (`:103`).
  - Group anchors: `#resolve #gap #change #question #dropped #resolved #later #decided #meets #screens`.
  - `Affects` IDs (for example `CWM-11`) are plain text, not links.
  - Findings do not link to the screen pairs, and the pairs carry no flags.

### 4. Summary at the top

- **A, B and C:** "N screens side by side, N of them with no equivalent in the current service." (`:289`). There is no count of flags by type.
  - Only `intro[1]` is rendered (`:292`). The models hold three intro paragraphs, so `intro[0]` ("The main job of this page is…") and `intro[2]` (the flag key, "Flags say whether CDP re-platform meets…") are dropped silently.
  - The flag meanings therefore never appear on the page.
- **D:** "4 findings to resolve: 0 gaps, 0 needs changing, 4 open questions, 0 left out on purpose to confirm. 8 resolved." (`:280`, `groupCounts` at `:136`). The Summary section adds "11 things CDP re-platform does like the current service or better, 7 changed on purpose, and 9 for later." (`:284`). This is a clear count, but text only, with no pills.

### 5. How this differs from the other child types

**Same idea, different word:**
- Missing (flag) / Gaps (register group) / `Gap` red (scenarios, `ready-for-build/build-scenarios-doc.js:14`) / `Not met` red (requirements; parent default pill in `find-assessments.js` itemsOf).
- Meets (flag) / What CDP re-platform does (group) / `Works` green (scenarios; it is not "Pass") / Met (requirements).
- Design exploration + Future release (two flags) / Later (one group).
- Open question (flag, singular) / Open questions (group).

**Exists only in the register:** Changed on purpose, Left out on purpose: confirm, Resolved. There is no flag for "changed on purpose".

**Pill system:**
- These pages use `govuk-tag--*` on flags and nothing on findings.
- `refine-a-feature/SKILL.md:82-93`, which owns this generator (`SKILL.md:310`), says the opposite: "Show every status as a status pill … (`<strong class="status status--good|warn|bad|neutral|info">`) … Not GOV.UK tags: those are for copies of the service's own statuses." Its colours: good = Met, Works; warn = Needs a decision, Partly, Medium; bad = Missing, High; neutral = Not tested, Low; info = Closed.
- The build-readiness doc uses `status--good`.

**Colour meanings clash across types:**
- Orange = Needs changing here, but Medium severity in scenarios (`assessment.njk:90`), and `Resolve` on the parent (`assessment.njk:36`).
- Grey = Future release here, Low or Removed in scenarios, and `Assess` or `File missing` on the parent.
- Purple (Open question) and blue (Design exploration) appear on no other child type.

**Is Design exploration an action?** The definitions disagree:
- At HEAD, `find-assessments.js:23` counts `explore` as open (`OPEN_FLAGS = ['missing','change','question','explore']`).
- In the register, design exploration is `Later` (good to know).
- The uncommitted working copy (`find-assessments.js:23-24`, being edited by another session right now) moves `explore` to `LATER_FLAGS`. A's parent count changes 12 to 5 depending on which version wins.

**Severity:** scenarios carry High/Medium/Low. Neither register nor flags have severity.

**Source:**
- Flag table: its own column of raw file paths, for example `~/Desktop/rwd-dev9-screens/04-registration-submissions/…png; app/docs/…`, plus "(inferred)" (`:148`).
- Register: grey `.src` text under the finding (`:104`).
- Both break the refine-a-feature rule "No file paths, line numbers or code fixes in the pack."

**Table wrapping:** flag tables are wrapped in `moj-scrollable-pane` (`:142`). Register tables are not (`:97`).

### 6. Problems for a reader asking "what do I need to do", ranked

1. **A, B and C have no action count and no action section.** The top line counts screens. The action items are spread across a 25–32 row mixed table and up to 13 pairs further down.
2. **`What we found` and the pair flags are two separate hand-written lists, and they disagree.**
   - A: the summary has 1 Needs changing and 4 Open question; the pairs have 2 and 3.
   - C: the summary has 3 Open question; the pairs have 1.
   - The parent `/assessments` reads only the pair flags, so the parent and the child's own summary name different items.
3. **D's findings carry no pill.** Status is implied by the heading, so a row linked from the parent (`#cs-02`) lands with no visible status.
4. **"Design exploration" is undecided between action and later** (see section 5). The same item reads as blocking on one page and deferred on another.
5. **The flag key is never shown.** `intro[2]` is dropped (`:292`), and purple and blue have no meaning elsewhere in the library.
6. **Pair-level anchors and duplicate parent IDs** (`filter-name` ×2). Summary rows cannot be linked to.
7. **Five vocabularies for one idea** (Missing / Gaps / Gap / Not met; Meets / What CDP re-platform does / Works / Met), and govuk-tag here against `status--*` in the owning skill's rule.
8. **D: empty "(0) None." groups pad To resolve, and `Resolved` sits inside it.**
9. **Raw file paths in the Source column** crowd the finding text for design and product readers.

---

I did not edit any repo files. Scratch screenshots: `/private/tmp/claude-501/-Users-alexcolbeck-Github-regulator-responsibility-prototype/c3dd8216-caf9-4833-b94f-739249b31c3d/scratchpad/cdp-option-2-1-registration-side-by-side.png`, `…/cdp-option-2-1-approved-people-side-by-side.png` and `…/csoc-option-2-1-needs-and-gaps.png`. The top crops came out mid-page, so the structure above comes from the generated HTML and the models, not from the images.

**Not checked:**
- Packaging page: not screenshotted (HTML parsed only).
- Mobile layout.
- Risk: `app/utils/find-assessments.js` has uncommitted changes from another session, so parent counts may shift while this work goes on.