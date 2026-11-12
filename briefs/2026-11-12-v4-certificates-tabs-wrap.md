---
title: Tabs fit on one line on the v4 certificates list
status: done
started: 2026-11-12
area: v4 certificates-of-compliance (admin user)
---

<!-- status: done → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Tabs fit on one line on the v4 certificates list

## 1. Context and goal

- **Problem and trigger:** With the Cancelled tab feature flag on (`?a21-cancelled-tab=on`, added 12 Nov 2026), the admin user's certificates list has five tabs: Unassigned, Assigned to me, Assigned to team, Accepted, Cancelled, each with a count. At 960 pixels the fifth tab, Cancelled, wraps to a second line. Measured in the running prototype, 12 Nov 2026:

  | Page width | Flag | Tab widths (px) | Wraps? |
  |---|---|---|---|
  | 960 | on | 190, 199, 226, 158, 164 | Yes: Cancelled on line 2 |
  | 1280 | on | same | No |
  | 960 | off | 190, 199, 226, 171 | No |
  | 1280 | off | same | No |

  The page width is itself a feature flag (`a21-page-width`, default 960).
- **Who:** Admin user (team lead), any nation. First release: everyone has the team lead role (memory: allocation-first-release-vs-future).
- **User needs:** [to confirm] CWM-16 "to see which submissions are assigned or unassigned".
- **Evidence:** User request, 12 Nov 2026: "the tabs wrap as we have too many". The tabs follow who holds the work since 23 Oct 2026 (commit `e0a70bf1`). The admin tabs are one shared definition, `adminTabs()` in `app/lib/v4/allocation-workflows.js`, used by certificates, registration, packaging data and approved people (`app/routes/v4/cdp-migration.js:207`).
- **Options the user wants explored** (12 Nov 2026):
  - a different design pattern
  - shorter tab labels
  - fewer tabs: combine Assigned to me and Assigned to team into one
- **Copy:** the user says wording can change freely, as it is a prototype (12 Nov 2026).
- **Outcomes:** The admin user sees every tab and its count on one line, so the Cancelled tab is not missed below the others.
- **Done looks like:** At 960 pixels with the Cancelled tab flag on, every tab on the admin user's certificates list sits on one line (user, 12 Nov 2026). Checked by measuring each tab's top position in the running prototype, as in the table above.
- **In scope:** The admin user's certificates list only, direct producers and compliance schemes (user, 12 Nov 2026).
- **Out of scope:**
  - Registration, packaging data and approved people admin lists: their four tabs already fit (user, 12 Nov 2026: certificates only).
  - The basic user's list: two tabs, no wrap.
  - v3: independent of v4.
- **Constraints:** v4 only; v3 unchanged. The Cancelled tab and Accepted label stay behind their feature flag.
- **Data:** No data change. Tab counts from `buildListPageData` in `app/routes/v4/certificates-of-compliance.js`.
- **Decisions already made:**
  - Certificates only; done is one line at 960; if the two Assigned tabs combine, the admin user finds their own work by sorting on Assigned to (user, 12 Nov 2026).
  - Admin tabs follow who holds the work (23 Oct 2026, `e0a70bf1`).
  - Every work tab opens oldest first (3 Nov 2026).
  - Cancelled tab back behind a feature flag; Completed becomes Accepted when on (user, 12 Nov 2026).
- **Assumptions:**

**Clarity:** (round 1, 12 Nov 2026)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ user need to confirm
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.9 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 12 Nov 2026. Complexity: about 5 tabs x 2 producer types x 6 triggers. The hard part is not the wrap: the tab ids `mine` and `team` are relied on in 8 places, and merging them removes the only "my work" view.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Admin presses Assign to me on Unassigned | Stays on Unassigned; the row moves to the admin's held work; banner says it was assigned to them; counts update | `allocation-layer.js:613-637`; catalogue CSA-S-091 |
| S2 | Admin unassigns on the held-work tab(s) | Returns to the same tab. The button posts `tab=<id>`, so a renamed id must be accepted by `validTab` or it falls to Unassigned | `allocation-layer.js:561-610`; `submissions-tabs.njk:121-154` |
| S3 | Bulk assign (future view) lands on a tab | Lands on the admin's own or the team tab. The target is hard-coded `mine` / `team` in the shared allocation layer, used by all four lists | `allocation-layer.js:691, 815-838` |
| S4 | Admin opens a case, then Back | Returns to the tab they were on. Details reads the remembered tab without checking it, so a stale id lands on Unassigned | `certificates-of-compliance.js:1608, 1733` |
| S5 | Old links with `?tab=mine` or `?tab=team` | Open a sensible tab. 141 deep links in 29 files (docs, flows, scenario catalogue) name these ids | grep, 12 Nov 2026 |
| S6 | Accept or cancel from details | Row leaves held work; goes to Accepted or Cancelled; the new submission goes to Unassigned | `csoc-admin-list-refinement.md`; TL-11 |
| S7 | Merged tab: rows held by the admin and by the team | Unassign only, as both tabs today. Select all selects every row across pages, so it would also release the admin's own work | Team decision 2 Nov 2026 (select all across pages); TL-06 |
| S8 | Merged tab: columns | Assigned to and Submission status show. Column rules name tab ids, so a new id loses Submission status; reusing `team` keeps them | `allocation-workflows.js:348-352` |
| S9 | Merged tab: admin finds their own rows | Sorts on Assigned to. Default order is oldest first, so their rows are mixed in until they sort. Their name may not sort first | User, 12 Nov 2026; team decision 3 Nov 2026 (oldest first). **Assumption**: name not first |
| S10 | Admin holds nothing, team holds rows | Today: "You have no submissions assigned to you." Merged: no signal | `allocation-workflows.js:124`; CSA-S-006 |
| S11 | Empty held-work tab | Empty text, no table, buttons or download | Scenario catalogue |
| S12 | Larger counts, e.g. Unassigned (1,244) | Still one line at 960 | Seed counts measured 12 Nov 2026; `numComma` rule. **Assumption**: real counts are larger |
| S13 | Unassign button's hidden text on a merged tab | Names what it acts on | `submissions-tabs.njk:90` |
| S14 | Download on a merged tab | Includes the admin's own rows; the download route accepts the tab id | `allocation-workflows.js:127`. Not checked |
| S15 | Flag off | Four tabs, fit at 960. Unchanged unless decided otherwise | Brief section 1 |
| S16 | Flag toggled between visits | A flag-only tab id falls back to Unassigned when the flag is off, as `cancelled` does | `certificates-of-compliance.js:213` |
| S17 | Registration, packaging data, approved people | Unchanged: change sits in a certificates-only override like `CANCELLED_TAB_SPECS`, not in `adminTabs()` | Brief section 1 (out of scope) |
| S18 | Direct producers / Compliance schemes sub nav | Keeps the active tab, so the ids exist on both | `sub-nav.njk:19` |
| S19 | Search | Carries the active tab; unaffected unless the id changes | `search-panel.njk:27` |
| S20 | Future allocation view (`?view=future`) | Panel reads counts, not tab ids; tabs under it behave the same | `list-body.njk:64-73`. Not checked |
| S21 | Mobile (320px) and 200% zoom | Tabs stack as GOV.UK tabs do; wrapping at zoom is acceptable reflow | GOV.UK tabs; WCAG 1.4.10 |
| S22 | Basic user | Unaffected: own tabs To action and Completed | `certificates-of-compliance.js:1895-1910` |
| S23 | Nation | Every tab and count is the admin's own nation only | Team decision 21 Oct 2026 |

**Gotchas:**
- The template picks "my work" behaviour from `tab.id == 'mine'`, not `tab.kind` (`submissions-tabs.njk:79`).
- `validTab` reads ids from `WF.tabs`, not the flag-aware specs.
- The bulk assign redirects are in the shared allocation layer and hard-code `mine` / `team`.
- The remembered sort key includes the tab id, so a renamed tab loses its remembered sort.
- Tab widths were measured with seed counts.

**Questions for the team:**
- Q1: Does TL-08 ("view all cases assigned to them", 11 Nov set) / CWM-21 need a dedicated "my work" tab, or is sorting on Assigned to enough? **Answered:** sorting is enough (user, 12 Nov 2026).
- Q2: Does the change apply only with the Cancelled tab flag on, or always? **Answered:** only with the flag on (user, 12 Nov 2026).
- Q3: On a merged tab, should Select all also release the admin's own cases? **Answered:** acceptable, as on any tab (user, 12 Nov 2026).

## 3. Approach

- **Existing component or pattern to reuse:** GOV.UK tabs through `submissions-tabs.njk`, with a certificates-only tab override like `CANCELLED_TAB_SPECS` (`app/routes/v4/certificates-of-compliance.js`).
- **Reuse across journeys or keep isolated:** Isolated: certificates admin list, flag on only (user, 12 Nov 2026).
- **Note on a different pattern:** every horizontal GOV.UK or MoJ navigation (tabs, MoJ sub navigation, MoJ button menu) wraps the same way once the labels are wider than the page, so a pattern change alone does not fix the wrap. It only helps if it holds fewer items in a row.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **Merge the two Assigned tabs.** One tab, reusing the `team` id so its columns, Unassign-only buttons and download carry over. Four tabs: Unassigned, [Merged tab label], Accepted, Cancelled. `?tab=mine` opens the merged tab. About 700px at 960. | Yes: fewest tabs, room for bigger counts, and Q1–Q3 are settled | Yes (user, 12 Nov 2026) |
| B | **Shorter labels, five tabs.** Keep every tab and id; shorten Assigned to me and Assigned to team. Nothing else changes. Fits now, but has least room for bigger counts (S12) | | |
| C | **Accepted and Cancelled under Completed.** Keep Completed as the fourth tab; inside it, a second level (MoJ sub navigation or radios) switches Accepted and Cancelled. Four tabs; a second navigation row on the page beside the producer type sub navigation | | |

## 4. Content

The user said wording can change freely, as it is a prototype (12 Nov 2026). Drafted by Claude on that basis; the user agrees it with the brief. All on `/v4/certificates-of-compliance/admin-user/certificates`, flag on only.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page feature flags | Checkbox label | Cancelled tab on the certificates list | Drafted, user permission 12 Nov 2026 (Cancelled tab flag, built before this brief) |
| Home page feature flags | Checkbox hint | Admin user only. Completed becomes Accepted. | Drafted, user permission 12 Nov 2026 |
| Certificates list | Tab label (flag on) | Accepted | User, 12 Nov 2026 ("completed is now accepted") |
| Certificates list | Accepted tab summary, caption, empty | accepted submission{n_s} · Accepted submissions · No accepted submissions. | Existing: `app/lib/allocation-workflows.js:358` |
| Certificates list | Accepted tab description | These are accepted submissions for the 2026 relevant year. | Drafted, user permission 12 Nov 2026 |
| Certificates list | Completed tab description (flag off, unchanged; the string is now built from parts) | These are completed submissions for the | Existing: `app/routes/v4/certificates-of-compliance.js` |
| Certificates list | Tab label (flag on) | Cancelled | Existing: removed v4 Cancelled tab, commit `e0a70bf1` |
| Home page feature flags | Checkbox label (v2) | Assigned tab as two tables | Drafted, user permission 12 Nov 2026 |
| Home page feature flags | Checkbox hint (v2) | With the Cancelled tab flag on. Assigned to me, then Assigned to others. | Drafted, user permission 12 Nov 2026 |
| Certificates list | v2 headings | Assigned to me · Assigned to others | User, 12 Nov 2026 |
| Certificates list | v2 empty text | You have no submissions assigned to you. · No submissions assigned to others. | Existing (`allocation-workflows.js:124`) · drafted, user permission 12 Nov 2026 |
| Certificates list | v2 Unassign hidden text | submissions assigned to you · submissions assigned to others | Existing (`submissions-tabs.njk:90`) · drafted, user permission 12 Nov 2026 |
| Certificates list | Download link (unchanged; now in the template twice, once above split tables) | Download list (CSV) | Existing: `app/views/v4/includes/allocation/submissions-tabs.njk` |
| Certificates list | Tab label | Assigned | Existing: workload column label, `app/lib/v4/allocation-workflows.js` (`label: 'Assigned'`) |
| Certificates list | Summary line after the count | assigned submission{n_s} | Content designer suggestion, chosen by user 12 Nov 2026 |
| Certificates list | Table caption | Assigned submissions | Drafted, user permission 12 Nov 2026 |
| Certificates list | Empty text | No assigned submissions. | Drafted, user permission 12 Nov 2026 |
| Certificates list | Unassign button hidden text object | submissions assigned | Content designer suggestion, chosen by user 12 Nov 2026 |

**Wording to remove** (flag on only; unchanged with the flag off)

| Page | Wording (exact) |
|---|---|
| Certificates list | Assigned to me |
| Certificates list | Assigned to team |
| Certificates list | You have no submissions assigned to you. |
| Certificates list | No submissions assigned to the team. |

**Unchanged** (still true with the merge): the self-assign banner "submission(s) assigned to you" and its link "View submissions assigned to you" (`list-messages.njk:32-36`; its `?tab=mine` opens the merged tab).

**Content designer check** (12 Nov 2026), for the user to decide:
1. Summary line: siblings are state-first ("unassigned submission{n_s}", "accepted submission{n_s}", "cancelled submission"). Suggests "assigned submission{n_s}". **Chosen** (user, 12 Nov 2026).
2. Unassign hidden text: with no buttonObject it reads "Unassign selected assigned submissions". Suggests buttonObject "submissions assigned", matching the team tab's noun-first pattern. **Chosen** (user, 12 Nov 2026).
3. Future view (`?view=future`): the allocation panel has a row "Assigned to me" (`allocation-panel--allocation-first.njk:97`) beside the merged tab. **Leave it** (user, 12 Nov 2026).
4. Self-assign banner: listed as unchanged above. Done.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/certificates-of-compliance.js`: `CANCELLED_TAB_SPECS` drops `mine` and relabels `team` (copy above), with `buttonObject`. With the flag on, the team tab's data is mine + team, oldest first; `validTab` maps `mine` to `team` (covers S2–S5, S16).
  - Nothing else. The shared allocation layer's `mine` redirect (S3) is mapped by `validTab`, so `allocation-layer.js` does not change.
- **Must not change:** flag off (four tabs as today); registration, packaging data and approved people lists; the basic user list; v3; `adminTabs()`.
- **How we check it:**
  - `npm test` passes
  - Snapshot: v3 only, so no v3 pages change. v4 checked by hand.
  - Measure tab tops at 960 and 1280, flag on and off, both producer types (done looks like).
  - Pages to open: the certificates list with `?a21-cancelled-tab=on&tab=team`, and with the flag off.
  - Scenarios to walk: S1, S2, S4, S5 (`?tab=mine`), S8, S10, S15, S16, S17, S18.

## 6. Verification

- `npm test`: all journey checks pass (12 Nov 2026).
- Copy check: passes on the staged commit.
- Snapshot compare (pages changed vs expected): not run. The snapshot script covers v3 only and no v3 file changed.
- Tab tops measured with Playwright, flag on: one line at 960 and 1280, both producer types (Unassigned (244) 190px, Assigned (65) 157px, Accepted (46) 158px, Cancelled (10) 164px). Flag off: unchanged four tabs.
- Scenarios walked: S1 (assign to me: stays on Unassigned, Assigned 64 → 65, banner), S2 (unassign from Assigned: back to `tab=team`, count 65 → 64), S4 (details back link `tab=team`), S5 (`?tab=mine` opens Assigned), S8 (columns: Organisation name, Organisation ID, Date submitted, Submission status, Assigned to; Unassign only), S9 (the admin's 5 rows sit in the merged tab, oldest first), S15 and S16 (flag off: four tabs, `?tab=cancelled` opens Unassigned, `?tab=mine` opens Assigned to me), S18 (compliance schemes: Unassigned (4), Assigned (9), Accepted (4), Cancelled (3)). Not walked: S3 bulk assign (future view), S14 download, S20 future view, S21 zoom.
- Commit: this one.

## Follow-up, 12 Nov 2026

- User: "when its assigned, the default sort should be assigned by the person, then A-Z underneath. click the sort will then reset to A-Z then Z-A". The Assigned tab opens grouped by Assigned to, A to Z, with organisations A to Z within each person. No header claims that order, so the first click on Assigned to sorts A to Z and the next Z to A, ties A to Z by organisation name. Checked in Playwright: default, first and second click; `npm test` passes. This replaces the oldest-first default (3 Nov 2026) on this tab only.
- User, 12 Nov 2026: "user is rachel adams so they should be at top of the list by default", "the secondary sort for each person should then be oldest first", "ensure all of this is only under the feature flag for the assigned tab". The Assigned tab now opens with the signed-in admin user's cases first, then everyone else A to Z, oldest first under each person. Clicking Assigned to sorts A to Z, then Z to A, each person's cases staying oldest first (no A to Z tiebreak on this tab). The tab no longer remembers a clicked sort, which had been hiding the default. Flag off: the four tabs, their sort and remembered sort are unchanged. Checked in Playwright; `npm test` passes.
- User, 12 Nov 2026: "Can we try a v2 where we have 2 tables in the tab. Assigned to me, and then assigned to others. then we dont need the custom sorting". Kept beside v1 behind a toggle (user's choice): `?a21-assigned-view=split`, or "Assigned tab as two tables" on the home page feature flags; default stays v1. v2: Assigned to me (no Assigned to column) then Assigned to others, each oldest first with the normal tiebreak and remembered sort, each with its own Unassign button acting on that table's ticked rows only (user's choice: one per table). Wording drafted with the user's permission: headings "Assigned to me", "Assigned to others"; empty "You have no submissions assigned to you.", "No submissions assigned to others."; hidden button text "submissions assigned to you", "submissions assigned to others"; flag "Assigned tab as two tables", hint "With the Cancelled tab flag on. Assigned to me, then Assigned to others." Checked in Playwright: rows 5 and 60, oldest first, per-table unassign, error link to the table's select all, v1 and flag off unchanged.
- User, 12 Nov 2026: "lets make v2 the option and remove v1". With the Cancelled tab flag on, the Assigned tab is always two tables. Removed: v1's custom sort, `noSortTiebreak`, the `a21-assigned-view` toggle and its feature flag checkbox ("Assigned tab as two tables"), and the merged tab's unused caption, empty text and button text. Checked in Playwright: two tables (5 and 60 rows), oldest first, per-table unassign, error link; flag off unchanged. `npm test` passes.
