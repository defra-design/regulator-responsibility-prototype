---
title: v4 people picker: A-Z, 90 people and a search
status: done
started: 2026-11-17
area: v4 allocation (all four sections)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# v4 people picker: A-Z, 90 people and a search

## 1. Context and goal

- **Problem and trigger:** The admin user picks people from a short list in roster order, with no search (`app/views/v4/includes/allocation/distribute-settings.njk`, `assign-to-basic-user.njk`). The user asked (17 Nov 2026) for an A-Z order, 90 people and a search to find people to allocate to. No source for team size: names are made up, with a variety of names (user, 17 Nov 2026).
- **Who:** Admin user (Rachel Adams), Environment Agency, England. Only the admin user allocates.
- **User needs:** CWM-07 (assign a number of submissions at once across my team), CWM-17 (see the workload by individual team member).
- **Evidence:** User request, 17 Nov 2026. No research on team size; 90 is the user's figure, not a measured one.
- **Outcomes:** With a realistic team, the admin user finds a person by name rather than scanning a long list, and the list reads A-Z.
- **Done looks like:** On Bulk assign and Assign to others, in every v4 section, people are listed A-Z, 90 are listed, and typing in the search narrows the list on the page to matching names.
- **In scope:** Bulk assign (`distribute-settings`) and Assign to others (`assign-to-basic-user`) in registration, packaging data, approved people and certificates; a v4-only roster of 90 basic users; A-Z order; a search that filters only the people listed on the page (user, 17 Nov 2026).
- **Out of scope:** v2 and v3 (v3 allocation is frozen; v4 never ports to v3); `app/data/team-config.json` (shared with v2 and v3); a server-side people search; wording (placeholders until agreed).
- **Constraints:** v4 only. Allocation stays within the regulator's own nation. Bulk assign's counts, errors and the review step must keep working, including counts for people hidden by the search.
- **Data:** A v4 roster of 90 basic users in total, with a variety of made-up names and unique ids, keeping the ids the seeded allocations already use. One roster for every v4 allocation section and both certificates lanes, replacing `team-config.json`'s `compliance-schemes` caseworkers and `COMPLIANCE_SCHEME_CASEWORKERS` in v4 (user, 17 Nov 2026; read "v3 everywhere" as v4, to confirm). The seeded starting state spreads some work across the roster so Workload varies (user, 17 Nov 2026).
- **Decisions already made:** v4-only roster; all four sections; both pages; placeholder wording; search filters only the people on the page; 90 in total; one roster for all v4 allocation; seeded work spread across the roster; made-up names (all user, 17 Nov 2026).
- **Assumptions:** "Rachel Adams (you)" stays pinned first, the rest A-Z. Without JavaScript the full A-Z list shows.

**Clarity:**
```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ (team size has no source, stated)
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 17 Nov 2026. Source key: AL `app/lib/v4/allocation-layer.js`, DS `app/views/v4/includes/allocation/distribute-settings.njk`, DR `distribute-review.njk`, AB `assign-to-basic-user.njk`, CC `app/routes/v4/certificates-of-compliance.js`, CM `app/routes/v4/cdp-migration.js`, VM `app/views/v4/VERSION.md`, RP `app/docs/cdp-across-journeys/requirements/v4-allocation-refinement.md`.

**Complexity:** a data and ordering change with a small UI addition: one roster (91 rows with "(you)") read by 4 sections, 2 picker pages and 2 certificates lanes, for the admin user. The risk is not the search box: code uses roster position as meaning (`people[0]` is the persona, round-robin seeding), matches people by display name, and the search hides inputs in a form that must still post them.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | The admin user searches, then enters counts for people the search hides, then continues | Hidden counts are kept and posted; the "left to assign" counter and Continue use every count | Brief §1 Constraints; DS:83, DS:111-126 |
| S2 | An invalid count on a person the search hides | After the error the page reloads with the search cleared, so the error row and its summary link are visible | AL:773, 783-786. **Assumption** |
| S3 | The group error ("none" or "too many") anchors on the first row | The link goes to a visible field (first row is "(you)" when pinned) | AL:784. **Assumption** |
| S4 | A search with no matches | An empty state in place of rows ([Placeholder]); counter, Continue and entered counts unaffected; result announced | Brief §1; DS:47 (`aria-live`). **Assumption** for the announcement |
| S5 | JavaScript off | Full A-Z list, no search control (added by script); bulk assign works | Brief §1 Assumptions |
| S6 | Matching: case, partial words, apostrophes, spaces, "you" | Case-insensitive partial match on name, spaces trimmed; "Rachel" finds "Rachel Adams (you)" | **Assumption** |
| S7 | The admin user's own row | "<name> (you)" pinned first, rest A-Z; searchable; its count kept | Brief §1 Assumptions; AL:533-536 (appended last today) |
| S8 | Where the A-Z sort is applied | At display only; roster file and `basicUsers()` order unchanged (position carries meaning); ties by id | AL:179, 268-289; CM:743; CC:782-788, 816 |
| S9 | Seeded allocations with 90 people | The persona (`cs-cw-01`) keeps her 10; the rest spread so Workload varies | Brief §1 Data; AL:271-289; CC:760-834 (50 cases after the persona's 10) |
| S10 | Approved people's `teamSize: 4` | Decision needed: keep 4, or take the 90 | CM:696-700; RP R4, Q2 |
| S11 | Persona ids | Sarah Sheridan stays `cs-cw-01`; Rachel Adams `cs-tl-01` still resolves to her name where she holds work | AL:48-81; `app/routes/v4/index.js:27`; CC:1420, 1430 |
| S12 | A holder from the old rosters (`cs-cw-02..10`, `cocs-cw-01..04`) in an existing session | The 14 existing ids stay in the new roster, so nothing dangles | Brief §1 Data; CC:1547-1561 |
| S13 | Names in static data from the old roster (Ben Taylor and others in `app/data/certificates.json`; SEEDED_DECIDERS) | Those names stay in the roster, so Actioned by and Workload still match | CC:888-893; CM:732-735 |
| S14 | Duplicate names | All 90 names and ids unique (code matches on name) | CC:889; AL:445; CM:227 |
| S15 | Completed and Actioned by | More names vary across rows; Sarah's fixed deciders stay. Every Completed list changes in the snapshot — expected | VM; CM:732-752 |
| S16 | Certificates: one roster for both lanes | Both lanes offer the same 90 + "(you)"; team lead (CC:793) and devolved nations (CC:1130) still read team-config | Brief §1 Data; CC:729-750 |
| S17 | Nation | All 90 are England / Environment Agency, with `region: England` | VM "Each regulator's own nation"; AB:49 |
| S18 | Another admin user takes cases while this one is on settings or review | Existing shortfall rules hold; top-up order follows A-Z | AL:702-719, 820-843; RP R5, Q9 |
| S19 | Which cases each person gets | Cases are handed out in members' order, so the first name A-Z gets the first rows. Decision needed | AL:788-792; RP Q9 |
| S20 | Review page and its Change link | Review lists people with a count above 0, in picker order; Change restores every count, search cleared | AL:732-735, 806; DR:29-40 |
| S21 | No basic users, or nothing to assign | Existing empty states; no search control | DS:97-107. **Assumption** for no control |
| S22 | Assign to others with 91 radios | A-Z with search; a hidden checked radio still posts; search sits outside the fieldset so the legend stays the H1; "Select a basic user" error unchanged | AB:57-68; `app/routes/v4/explorations/organisation-view.js:399-407` |
| S23 | Where Assign to others is reached | Only from the organisation view exploration; the lists' Assign goes into bulk assign | AL:573-591; organisation-view.js:390, 403; VM |
| S24 | Team workload panel (future view) | 90 rows, heaviest first, most zero. Not in scope unless decided | AL:452-458; `allocation-panel--allocation-first.njk:79` |
| S25 | Assigned to, Actioned by, search results, Submission history, org view | Same names as before, from the new roster; sort by Assigned to works | `allocation-cells.njk:123-136`; `_table-cells.njk:71-73` |
| S26 | Assign to me, Unassign and decisions | Unchanged | AL:593-640; VAL-S-022..062, CSA-S-036..040 |
| S27 | A basic user reaches a picker by address | Redirected to their own list | AL:544-551 |
| S28 | 91 rows at phone width and with a screen reader | Usable; each input keeps its own label | DS:83. **Assumption** |

**Gotchas:**
- `people[0]` is the persona and position drives seeding: sort at display only, keep Sarah first in the roster file.
- Approved people use `teamSize: 4` (CM:698): `slice(0, 4)` of a 90 roster is a different four.
- Names are keys (CC:889, AL:445, CM:227): duplicates break Completed, Workload and basic user search.
- A hidden input still posts (wanted, S1), but an error on it has no visible link (S2, S3).
- Members' order decides who gets which cases (AL:788-792): A-Z changes the split.
- `assignable()` puts "(you)" last today: pinning first moves the group error anchor and the review order.
- `app/data/certificates.json` carries decider names from the old roster: keep them.
- Certificates still reads team-config for the team lead (CC:793) and devolved nations (CC:1130): don't repoint.
- `rbac.js` `findMemberById` reads team-config: new ids return null there. Fine while only the two personas sign in.
- Snapshot compare will show every list with a seeded holder or decider as changed: expected.

**Questions for the team:** all answered by the user, 17 Nov 2026.
1. A-Z by first name.
2. Approved people take all 90; the team of 4 (`teamSize: 4`, CM:698) goes.
3. Seeded work: today's case numbers spread across more people; some show 0.
4. Assign to others stays in scope (A-Z and search).
5. Bulk assign hands out the selected cases oldest first, in this change (answers RP Q9 for v4).
6. Team workload panel (future view): no search, unchanged.
7. After an error or Change from review: counts kept, search cleared.
8. v4 everywhere; v2, v3 and `team-config.json` unchanged.

## 3. Approach

- **Existing component or pattern to reuse:** the v4 lists' MoJ search (`app/views/v4/includes/allocation/search-panel.njk`: `moj-search`, button flush against the input).
- **Reuse across journeys or keep isolated:** Reused: one include for both pickers, in all four sections.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One shared include styled as the MoJ search, added by script above the table or radios; filters the people on the page as you type and on the button; hidden without JavaScript | Yes | Yes (user, 17 Nov 2026) |
| B | A plain labelled text input that filters as you type, no button | No | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Bulk assign | Search label | Search by team member name | content-designer, chosen by the user 17 Nov 2026 (user proposed "Search for a team member") |
| Assign to others | Search label | Search by basic user name | content-designer, chosen by the user 17 Nov 2026 |
| Bulk assign, Assign to others | Search button | Search | User, 17 Nov 2026; same as the v4 list search |
| Bulk assign, Assign to others | No matches | Check the spelling, or search for part of the name. | content-designer, chosen by the user 17 Nov 2026; mirrors the v4 lists' no-results text |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** 17 Nov 2026. Existing search labels start "Search by"; Assign to others says "basic user" in its title and heading, so its label uses the page's own term. The user chose the content designer's wording.

## 5. Plan

- **Pages and files that change:**
  - New `app/data/v4-basic-users.json`: 90 basic users, England, unique names and ids. Sarah Sheridan `cs-cw-01` first; the 13 other existing ids and names (`cs-cw-02..10`, `cocs-cw-01..04`) kept; 76 new, a variety of made-up names.
  - `app/lib/v4/allocation-layer.js`: `basicUsers()`, `everyone()`, `nameFor()` read the v4 roster (plus the team lead from team-config); `assignable()` lists "(you)" first, then A-Z by first name; bulk assign hands out the selected cases oldest first.
  - `app/routes/v4/certificates-of-compliance.js`: both lanes read the v4 roster; `COMPLIANCE_SCHEME_CASEWORKERS` goes; team lead and devolved nations still read team-config.
  - `app/routes/v4/cdp-migration.js`: approved people lose `teamSize: 4`.
  - `app/routes/v4/explorations/organisation-view.js`: Assign to others lists "(you)" first, then A-Z.
  - New `app/views/v4/includes/allocation/people-search.njk` and a small script; used by `distribute-settings.njk` and `assign-to-basic-user.njk`.
  - A test: roster has 90 unique names and ids, Sarah first; picker order is "(you)" then A-Z.
  - `app/views/v4/VERSION.md`: one line on the roster and the search.
- **Must not change:** v2, v3, `app/data/team-config.json`, persona ids (`cs-cw-01`, `cs-tl-01`), the wording on either picker page, the Team workload panel.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: v4 Bulk assign and its review, Assign to others, and v4 lists, Completed tabs and details pages whose seeded holder or decider changes (all four sections). No v2 or v3 page.
  - Pages to open: `/v4/certificates-of-compliance/distribute-settings?producer-type=direct-producer`, the same for `compliance-scheme`, bulk assign in registration, packaging data and approved people, Assign to others from the organisation view.
  - Scenarios to walk: S1–S7, S9, S12, S16, S19, S20–S22, S27.

## 6. Verification

- `npm test`: passed, 14 suites, 207 tests (4 new in `tests/lib/v4-people-picker.test.js`), 17 of 17 data checks, all journey checks.
- Copy check: `node scripts/check-copy.js` passed.
- Snapshot compare (pages changed vs expected): 1,138 pages compared, 19 changed, all `/v4/`; no v2 or v3 page. The changes are seeded holder and decider names on registration, packaging data and certificates lists, details and decision pages, as planned. Bulk assign and Assign to others need a selection in the session, so the snapshot does not reach them; walked in the browser instead.
- Scenarios walked (Playwright, 17 Nov 2026): Bulk assign in all four sections lists 91 people, "(you)" first then A-Z, with the search (S7, S8). "sar" finds Sarah Sheridan, "OBRIEN" finds Michael O'Brien, "you" finds Rachel Adams (you) (S6). A count entered for a person the search then hides is kept in the counter and reaches the review (S1, S20). No matches shows [Body] (S4). Enter does not submit (S1). Without JavaScript the search is not shown and all 91 rows are (S5). Assign to others lists 91 radios, "(you)" first then A-Z, legend still the H1; a checked person stays visible while searching; submitting with nothing chosen shows "Select a basic user" (S22). Bulk assign of 2 certificates to one person gave the two oldest unassigned (S19). Seeded Workload varies, some people at 0 (S9). Not walked: S2 and S3 (field and group errors with a search typed); they reload the page, which clears the search.
- Commit: this commit.
