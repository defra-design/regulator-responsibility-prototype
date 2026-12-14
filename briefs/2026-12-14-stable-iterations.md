---
title: Stable iterations for each journey, starting with CSoC Iteration 2
status: done
started: 2026-12-14
area: home page (Caseworking in CDP card) and v4 CSoC
---

<!-- status: building → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Stable iterations for each journey, starting with CSoC Iteration 2

## 1. Context and goal

- **Problem and trigger:** The v4 all users CSoC pages (`/v4/certificates-of-compliance/all-users/certificates`) keep changing as new work lands, for example `briefs/2026-12-09-reopen-closed-case.md`. Nobody can point at one version and say "this is Iteration 2". The user wants a stable version for each journey: "we need to stablise versions for each journey. so iteration 1, 2,3 etc for each. the first one will be iteration 2 for CSoC, which includes allocation but not previous years" (user, 14 Dec 2026).
- **Who:** Engineers building CSoC Iteration 2, user research participants, and stakeholders at demos. It must match what is released to regulators (user, 14 Dec 2026). The pages show the first release's all users persona: every regulator in their own nation has the same rights.
- **User needs:** Not applicable: this is a change to how the prototype is organised, not a new user-facing feature. The Iteration 2 pages keep the user needs of v4 CSoC.
- **Evidence:**
  - User, 14 Dec 2026 (this conversation), quoted above and in Decisions.
  - CSoC Iteration 2 is case management Phase 1: `briefs/2026-11-26-case-management-model.md` (done, 14 Dec 2026). Scope from "W&CE Case Management - Phase 1 (CSoC Iteration 2)(Proposal)", copy at `app/docs/cdp-across-journeys/requirements/case-management-phase-1-csoc-iteration-2-proposal.md`: create, assign, add notes, accept or cancel.
- **Outcomes:**
  - Someone opening the prototype home page can find a stable version of each journey, by iteration, in one place.
  - CSoC Iteration 2 does not pick up new features built on the all users pages later. It can still pick up shared bug fixes (user, 14 Dec 2026).
  - In CSoC Iteration 2, a regulator can take work for themselves but cannot give it to someone else, and sees no previous years.
- **Done looks like:** On the home page's Caseworking in CDP card, above Design exploration, a "Stable versions for build" area has a details for CSoC and for Registration. CSoC's opens to an Iteration 2 link to `/v4/certificates-of-compliance/iteration-2/certificates`. There, the all users CSoC journey works with Assign to me and Unassign but no Assign to someone else, and certificate details have no Previous years section. The Registration details is empty.
- **In scope:**
  - Home page: a Stable versions area above Design exploration on the Caseworking in CDP card, with one details per journey: CSoC and Registration. Only CSoC has content: Iteration 2. Registration opens to nothing (user, 14 Dec 2026). Packaging data and approved people: "not needed now" (user, 14 Dec 2026).
  - CSoC Iteration 2, its own folder at `/v4/certificates-of-compliance/iteration-2/` (user, 14 Dec 2026), outside the all users pages. Starting point: the committed all users CSoC (Phase 1: case IDs, nation scoping, search, report download, accept, cancel), plus the assign and unassign record (user, 14 Dec 2026).
  - **Baseline:** the all users CSoC at commit `447214f1` (14 Dec 2026), which includes the assign and unassign record (`26fe7918`) and one Cancelled row for an accepted then cancelled certificate (`a7693f4c`).
  - Allocation, assign to self only. Kept (user, 14 Dec 2026): Assign to me on Unassigned; Assign to me on Completed, to take an accepted certificate so it can be cancelled; Unassign; ticking rows and Assign to me.
  - The back link goes to the v4 regulator index, as today (user, 14 Dec 2026).
- **Out of scope:**
  - Assign to someone else, including bulk assign to named people: not in Iteration 2 (user, 14 Dec 2026).
  - The Previous years section on certificate details: not in Iteration 2 (user, 14 Dec 2026).
  - Feature flags as a way to switch Iteration 2 on or off: "lets not use feature flag just have it as an iteration 2 folder thats stable and out od the main section" (user, 14 Dec 2026).
  - Iterations for Registration: none yet (user, 14 Dec 2026). Packaging data and approved people sections: "not needed now" (user, 14 Dec 2026).
  - Its own session data: decisions and assignments are shared with the all users pages (user, 14 Dec 2026).
  - Its own regulator index: the back link uses the v4 one (user, 14 Dec 2026). The index's CSoC link still opens the all users pages, not Iteration 2.
  - Iteration 1 of CSoC: not asked for.
  - What v3 main certificates has that the v4 baseline does not (out of scope, user, 14 Dec 2026, Q7): the Pending, Accepted and Not submitted status tabs (v4 has tabs by who holds the work, and no Not submitted: memory `project-case-management-no-not-submitted`); the Cancelled tab (a flag in v4, off here); the reporting pages (`v3/.../main/report.njk`, `reporting.njk`, `dp-report.njk`).
- **Constraints:**
  - Shared bug fixes and chrome changes may reach Iteration 2. New features must not (user, 14 Dec 2026: "Fixes only").
  - v4 only; v3 is independent and does not change.
  - The all users pages and the admin user and basic user explorations must keep working as they are.
  - Cancel after accept stays (regulation; `briefs/2026-11-26-case-management-model.md`, constraint).
- **Data:** No data changes. CSoC rows from `app/data/certificates.json`, decisions through the shared status overrides (`mvp-coc-status-overrides`) and allocations in the `a21-csoc-` session keys, shared with the all users pages.
- **Decisions already made:** User, 14 Dec 2026, in this conversation: the home page feature flags (1280 width, Cancelled tab, case notes and activity) are ignored on Iteration 2, so it always looks the same; the activity history and case notes stay hidden there, so the assign and unassign record is kept but not shown; who it is for; "Fixes only"; the four allocation actions kept; four journey sections, empty ones with no content; baseline is committed all users plus the assign and unassign record; no feature flag, its own `iteration-2` folder after `certificates-of-compliance/`; back link to the v4 index; shared session.
- **Assumptions:**
  - "Iteration 2" is the link text inside the CSoC details. **Assumption**; wording goes in section 4.

**Clarity:** (14 Dec 2026)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓  feature flags ignored (user)
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent (14 Dec 2026), read from code, not run. Iteration 2 does not exist yet, so "today" means the all users behaviour it starts from. Catalogue IDs (CSA-S, V4C-S) were walked at all users addresses and need walking again at the Iteration 2 address.

**Complexity:** a third mount of one route factory (`createCsocAllocation`) on a shared session, templates and words. 1 persona, 4 tabs, 2 producer types, 3 holders (nobody, me, someone else), 3 statuses (Pending, Accepted, Cancelled), crossed with 4 switches that must stay off (3 home page flags and `?view=future`) and about 25 addresses that are hard-coded or derived. The hard parts: the case model, persona and nation logic key off the string `all-users`; the routes that assign to others are not under a persona path; "Fixes only" cannot be held by structure alone.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A case assigned to another person in all users shows in Iteration 2 (shared session). About half the seeded pending cases start like this | Assigned to others, with the holder's name and Unassign only. Details name the holder and show no Accept or Cancel. The user can Unassign, then Assign to me. Assign to me straight onto a held case is refused | Brief 1 (shared session); `briefs/2026-12-02-action-only-assigned-cases.md`; CWM-08, CWM-10; CSA-S-096, CSA-S-026, CSA-S-133; `allocation-layer.js` seed |
| S2 | Someone unassigns the case in all users while the Iteration 2 holder is part way through accepting or cancelling | Confirm refused, nothing saved, the page says it is no longer theirs | `briefs/2026-12-02-action-only-assigned-cases.md` S1, S3; CSA-S-186; V4C-S-062 |
| S3 | A decision made in Iteration 2 shows in all users and v3, and the other way round | One record everywhere (`mvp-coc-status-overrides`). A cancel returns the owed re-submission to Unassigned in both | Brief 1; `VERSION.md` "What v4 shares with v3"; CSA-S-063, CSA-S-165 |
| S4 | Take an Accepted certificate from Completed, or from search and details, to cancel it | Assign to me works on an Accepted row only. A Cancelled row has no checkbox and no assign. Cancelling an accepted certificate leaves one Cancelled row, as all users does at `a7693f4c` | Brief 1; `briefs/2026-12-09-reopen-closed-case.md` Q3, Q6; case management brief R02, D2; CSA-S-149, CSA-S-150 |
| S5 | 31 January passes while a certificate is held | Cancelling an accepted certificate is still allowed. The deadline notice shows as on all users | Reg 41(2); CSA-S-171; `csoc-states.model.json` T9 |
| S6 | The producer re-submits, or the certificate is cancelled elsewhere, while an Iteration 2 list is open | The owed re-submission is Unassigned; the one Cancelled row stays in Completed (`a7693f4c`). An Assign to me for the cancelled row is refused | `csoc-states.model.json` T4, T5; case management brief R01, D7; CSA-S-165, CSA-S-019 |
| S7 | The home page flags are on (1280 width, Cancelled tab, case notes and activity) | Iteration 2 looks the same as with flags off: 960 wide, four tabs, no Cancelled tab, no activity or notes. It reads none of the flags, so a flag added later does not reach it | Brief 1 (user, 14 Dec 2026); `VERSION.md` "Feature flags". Today the flags are read in `layouts/v4.njk:8`, `certificates-of-compliance.js:1969`, `certificate-details.njk:199,221` |
| S8 | `?view=future` was used earlier in the session | No allocation panel, Team workload, bulk Assign or assign by count | Brief 1. Today `futureView` comes from the session (`allocation-layer.js:190-193`) |
| S9 | The session still holds the basic user (`?persona=basic-user` or the exploration) when Iteration 2 opens | It runs as all users, with every tab, Assign to me and Unassign | `briefs/2026-12-09-v4-csoc-all-users.md` S1 (same trap); CSA-S-072. Today the path check knows only `all-users`, `admin-user`, `basic-user` (`allocation-layer.js:143`) |
| S10 | A user with no nation (`?persona=no-nation`) opens Iteration 2 | The no-nation state, not not-found. Nothing opens | Case management brief S21, D4, R13 |
| S11 | Another nation's case, or an unknown case ID, typed into any Iteration 2 case address | The one not-found page (404). Old `?orgId=` addresses redirect to `?caseId=` inside Iteration 2 | Case management brief S17, S18, S20, D3, D5, R13; CSA-S-077, CSA-S-092, V4C-S-057. Today this depends on `ADMIN === 'all-users'` (`certificates-of-compliance.js:86`) |
| S12 | Assign to me with nothing ticked, only held rows ticked, or a stale ID | Error summary and inline error; nothing changes; the user stays on the same tab and producer type inside Iteration 2 | CSA-S-088 to CSA-S-091, CSA-S-023. Today every redirect uses `listUrl` from the mount's `urlBase` (`allocation-layer.js:336-341`) |
| S13 | A mix of rows ticked: some free, some held, some decided | Free rows are taken; the rest are reported by reason. Unassign acts on held rows and reports the rest | Case management brief R06; CSA-S-024, CSA-S-084, CSA-S-168 |
| S14 | Empty tabs: no Unassigned, Assigned to me, Assigned to others or Completed rows, for both producer types | Empty text, no table, no buttons, no download. Counts agree | CSA-S-157 to CSA-S-164, CSA-S-101; V4C-S-067, V4C-S-070 |
| S15 | Where Assign (to someone else) appears in the list | Gone on every tab. Assign to me is the primary (green) button on Unassigned and Completed (user, 14 Dec 2026, Q3). Unassigned keeps Assign to me (with ticking rows and select all). Assigned to me and Assigned to others keep Unassign only. Completed keeps Assign to me, on Accepted rows | Brief 1. Today: `list-content.njk:79,82`, `list-tabs.njk:134`, `allocation-workflows.js:152-160` |
| S16 | Someone types an address that assigns to others under Iteration 2: `assign-count`, a POST to `assign-to-basic-user`, `distribute-settings`, `distribute-review` | Not found (404); nothing is assigned (user, 14 Dec 2026, Q2) | Brief 1. Today `alloc.register` adds these routes outside `routeFilter` (`certificates-of-compliance.js:3400`; `allocation-layer.js:848, 962-996, 1023-1171`) |
| S17 | A bulk assign started and left in all users, then Iteration 2 opens | No leftover selection or counts | CSA-S-125 to CSA-S-127, CSA-S-136; `certificates-of-compliance.js:1961` |
| S18 | Every link, redirect and form target in the journey | Each stays under `/v4/certificates-of-compliance/iteration-2/`: list, search and Clear search, tabs, producer types, sort and paging, details, Assign to me and Unassign, accept, cancel, check, email preview, confirm, cancelled submission, email cancelled, banners, errors and old-address redirects | Brief 1; CSA-S-176; V4C-S-045. Hard-coded today: `certificates-of-compliance.js:2140-2141, 2196-2203`, `listUrl`, guard redirect `:791` |
| S19 | A second case-model mount on the same route root | The no-nation check and case ID translation run once. Twice would redirect-loop every case page, all users included | `certificates-of-compliance.js:3383, 3420-3436` |
| S20 | Accept and cancel under Iteration 2 | Only the holder can accept or cancel, at every step | `briefs/2026-12-02-action-only-assigned-cases.md`. Today `holderOnly` checks the mount name (`certificates-of-compliance.js:330`) |
| S21 | Certificate details in Iteration 2 | No Previous years section. Current year history shows. No activity, no notes. Assigned to row has Assign to me or Unassign only. Accept and Cancel for the holder only | Brief 1; V4C-S-017, V4C-S-019, V4C-S-056; `certificate-details.njk:207-217` |
| S22 | The producer certificate page (a Previous years link target) typed under Iteration 2 | Not found (404) (user, 14 Dec 2026, Q2) | V4C-S-058; `certificates-of-compliance.js:480-488` |
| S23 | Search in Iteration 2 | Results link to Iteration 2 details; Assigned to names, no allocation actions; own nation only. Download report unchanged | V4C-S-001 to V4C-S-006, V4C-S-054; CSA-S-105, CSA-S-173 |
| S24 | Assign to me and Unassign in Iteration 2 | Recorded exactly as in all users, but not shown in Iteration 2. The rows show in all users with its flag on | Brief 1 (user, 14 Dec 2026); `briefs/2026-12-11-record-assign-and-unassign.md`; CWM-24, CA-14 |
| S25 | Back links | The list goes back to `/v4/regulator-index`. Details go back to the last tab; a tab saved in all users that Iteration 2 has not got (`cancelled`) falls back to Unassigned | Brief 1; CSA-S-176. Today details use the raw session tab (`certificates-of-compliance.js:2158`) |
| S26 | The v4 regulator index and the Excel export | Index CSoC link still opens all users; counts and export unchanged | Brief 1 (out of scope: own index) |
| S27 | Home page Stable versions area | Above Design exploration on the Caseworking in CDP card. Heading "Stable versions for build". One details each for CSoC and Registration. CSoC has the Iteration 2 link, with no `?persona=`. Registration opens to nothing | Brief 1 (user, 14 Dec 2026). Card `index.njk:336-560`, Design exploration heading `:531` |
| S29 | An accepted certificate is cancelled, then the producer re-submits and the re-submission is accepted (CSoC only) | The cancel leaves one Cancelled row. After the re-submission is accepted there are two rows: the old submission, Cancelled, and the new one, Accepted | User, 14 Dec 2026 (Q8); `a7693f4c` |
| S28 | A later all users change reaches Iteration 2 through shared code | Code bug fixes and wording changes reach Iteration 2. New features (buttons, sections, tabs, actions) do not: each is switched off for Iteration 2 when it is built (user, 14 Dec 2026, Q1) | Brief 1 constraint ("Fixes only") |

**Gotchas:**
- A new mount name silently loses the case model: case IDs, not-found, partial assign, Completed rules, the note limit and no-nation hang on `ADMIN === 'all-users'` (`certificates-of-compliance.js:86`).
- The persona comes from the path with a fixed list (`allocation-layer.js:143`); `onPersona` in `cdp-migration.js` must return `all-users` for the new mount.
- Assign to others lives in routes that ignore the persona segment. Hiding the button does not remove the feature (S16).
- Every banner, error and list redirect goes to the mount's `urlBase`, so Iteration 2 needs its own allocation instance or a base parameter, or users bounce to all users on the first Assign to me (S12).
- Registering the case ID translation twice on one root loops (S19).
- The layout reads the width flag for every v4 page (`layouts/v4.njk:8`), not just CSoC.
- "Ignore three flags" fails on the next flag: the rule is "reads no session flags", plus `?view=future` and the `?a21-…=` address toggles.
- Shared session means shared half-states: a banner or error raised in all users can show once in Iteration 2.
- Words files are shared: a content designer change to a CSoC `.content.md` reaches Iteration 2.
- Tests expected to change: `v4-persona`, `v4-template-paths`, `v4-words-only`, `v4-csoc-case-model`, `v4-csoc-completed-rules`, `v4-csoc-search-holder`, `v4-exploration-areas`.
- Other sessions are still changing all users behaviour that Iteration 2 shares. Example: `a7693f4c` (14 Dec 2026) made an accepted then cancelled certificate one Cancelled row. Under Q1 a change like that reaches Iteration 2 unless it is switched off.
- `npm run snapshot` compare shows when an Iteration 2 page changes after a shared file moves. That shows a leak; it does not stop one.

**Questions for the team:**
1. **User.** "Fixes only": does a changed words file or a new label on the all users pages also reach Iteration 2 (a fix), or not (a feature)? Settles S28. **Answer (user, 14 Dec 2026):** "Yes: wording follows". Wording changes reach Iteration 2; only new features are kept out.
2. **User.** Should typing an assign-to-others address (S16) or the producer certificate page (S22) under Iteration 2 be refused with not found, or is hiding the buttons enough? **Answer (user, 14 Dec 2026):** "Not found (404)".
3. **User.** With the only Assign gone, is Assign to me the primary (green) button on Unassigned and Completed? (S15) **Answer (user, 14 Dec 2026):** "Yes, primary".
4. **User.** The Phase 1 proposal has a team leader assigning to a caseworker, and has notes and case history in scope. Iteration 2 is self-assign only with notes hidden, and must "match what is released". Is this a deliberate difference from the proposal? **Answer (user, 14 Dec 2026):** "Yes, deliberate". Iteration 2 is what is released; the proposal's team leader assigning and notes come later.
5. **Deferred (BA).** Can a regulator unassign a case another regulator holds, with no confirmation? Today's all users behaviour; not checked against policy.
6. **Content designer.** "Stable versions", "Iteration 2" and the section names go in section 4.
7. **User.** v3 main certificates has status tabs (Pending, Accepted, Not submitted, Cancelled) and reporting pages that the v4 baseline does not. Are these out of scope for Iteration 2? **Answer (user, 14 Dec 2026):** "Out of scope".
8. **User.** Is `a7693f4c` (one Cancelled row for an accepted then cancelled certificate) a fix that Iteration 2 keeps, or a feature to switch off? **Answer (user, 14 Dec 2026, verbatim):** "one row. But if the user then submits agaain and accepts, it then has a cancelledolf submission and the current new accepted one. this is only applicable for CSoC". See S29.

## 3. Approach

- **Existing component or pattern to reuse:** the CSoC route factory `createCsocAllocation` in `app/routes/v4/certificates-of-compliance.js`, already mounted twice in `app/routes/v4/cdp-migration.js` (all users, and the explorations). The list page pattern `all-users/certificates.njk` (41 lines of settings around `includes/list-content.njk`). The details sections as macros (`macros/details-*`, `briefs/2026-12-08-csoc-details-sections-as-macros.md`). Home page: the `govukDetails` loop already on the card (`index.njk`, "Design exploration").
- **Read in the code (14 Dec 2026, at `447214f1`):** the mount name does three jobs: the URL folder, the persona (`allocation-layer.js:143`) and the case model (`CASE_MODEL = ADMIN === 'all-users'`, `certificates-of-compliance.js:86`; `holderOnly`, `:330`). The case ID and no-nation guard is registered on the route root (`:3383`), so a second case-model mount must not register it again (S19). `alloc.register` (`:3400`) adds the assign-to-others routes outside `routeFilter` (S16). Every option below gives the factory one new option that names the folder apart from the rights and the case model, instead of patching each `'all-users'` check.
- **Flags off:** worked out per request from the address, never by writing or clearing session keys, because the session is shared with all users (S7, S8).
- **Reuse across journeys or keep isolated:** v4 CSoC only. Registration, packaging data and approved people get no iteration yet.

What each option does by default when someone later adds a feature to the all users pages:

| Option | What it means | New all users feature reaches Iteration 2? | Recommended | Chosen |
|---|---|---|---|---|
| A | A third mount of the same routes and the same page templates, with switches: no assign to others, no Previous years, no flags | **Yes**, until someone remembers to switch it off for Iteration 2. Smallest build | | |
| B | A third mount of the same routes, but Iteration 2 has its own two page templates in `iteration-2/`: the list (settings around the shared `list-content.njk`, like `all-users/certificates.njk`) and certificate details (built from the shared `details-*` macros, without Previous years or activity). Accept, cancel and email pages are shared | **Only if** it is added inside a shared macro, include, words file or route. A section or button added to the all users page templates does not reach it. Bug fixes and wording in shared parts do | Yes | **Chosen** (user, 14 Dec 2026) |
| C | A full copy: own routes, templates and words | **No**, but neither do bug fixes or wording changes, which goes against Q1 | | |

**Worked example for the choice:** `a7693f4c` changed how an accepted then cancelled certificate shows (one Cancelled row, not two). That lives in the shared route, so it reaches Iteration 2 under A and B. Under the user's rule, is that a fix (keep) or a feature (switch off)? Q8.

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

The Iteration 2 pages reuse the all users CSoC words files as they are (Q1), so they add no wording. Only the home page adds wording.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page, Caseworking in CDP card | Heading above the details (h5, like "Design exploration") | Stable versions for build | User, 14 Dec 2026 |
| Home page | Details summary, CSoC | CSoC | Existing: `app/views/index.njk:369` |
| Home page | Details summary, registration | Registration | Existing: `app/views/index.njk:674` |
| Home page | Link inside the CSoC details, to `/v4/certificates-of-compliance/iteration-2/certificates` | Iteration 2 | User, 14 Dec 2026 |

**Wording to remove**

None. Iteration 2 leaves out the Assign button, the Previous years heading and section, and the activity history, but the all users pages keep that wording.

**Content designer check** (14 Dec 2026, the content designer's findings, for the user to decide):
1. "CSoC" is already a details summary on the same card, under Design exploration (`index.njk:369`). Two details with the same summary on one card, for different purposes.
2. "Registration" at `index.njk:674` is a tab label in the allocation block, not a details summary.
3. The card already has a "First release" group heading (`index.njk:346`), whose link opens the all users pages. "Stable versions for build" is a second name for a release state on the same card.
4. No other home page link is only a version number; the CSoC exploration links have a hint (`index.njk:371-373`). "Iteration 2" could take a hint, or stay short because the CSoC summary gives context.
No issue: the heading style matches "Design exploration" (`index.njk:531`).

## 5. Plan

Approach B (user, 14 Dec 2026). Line numbers at `447214f1`; check again before building.

- **Pages and files that change:**
  1. `app/routes/v4/cdp-migration.js`: a third `csocMount` at `/certificates-of-compliance`, folder `iteration-2`, persona always `all-users`, with one new option, `stable: true`.
  2. `app/routes/v4/certificates-of-compliance.js`, `createCsocAllocation`, read `opts.stable`:
     - case model on (`CASE_MODEL` true), and `holderOnly` true for the folder (S11, S20);
     - its own list and details templates under `iteration-2/` (B);
     - the root guards (`noNation`, `translateCaseIds`, wall state, `export-all`) are not registered a second time: the all users mount already covers every address under the root, `iteration-2` included (S10, S19);
     - no `producer-certificate` route (S22: not found);
     - the Cancelled tab, `?view=future` and the saved tab read per request as off or Unassigned, never by changing the shared session (S7, S8, S25);
     - `alloc.register` told to leave out `assign-to-basic-user`, `assign-count`, `distribute-settings` and `distribute-review` for this folder, so those addresses under `iteration-2` are not found (S16).
  3. `app/lib/v4/allocation-layer.js`: the path check (`:143`) knows `iteration-2` and sets the persona to `all-users` (S9). `register()` takes the option that leaves out the assign-to-others routes.
  4. `app/views/layouts/v4.njk:8`: the page width flag is not read on Iteration 2 pages (S7).
  5. `app/views/v4/certificates-of-compliance/includes/list-content.njk:79-87`: a `selfAssignOnly` setting. The form posts to `assign-to-me`, Assign to me is the primary button and there is no Assign button (S15). Off by default, so all users and the explorations do not change.
  6. New `app/views/v4/certificates-of-compliance/iteration-2/certificates.njk`: settings around `list-content.njk`, like `all-users/certificates.njk`, using the all users words file. No allocation panel, no Cancelled tab, `selfAssignOnly` on.
  7. New `app/views/v4/certificates-of-compliance/iteration-2/certificate-details.njk`: extends the all users details page and leaves the Previous years and activity blocks empty (S21, Q9: B2). `certificate-details.njk` gets those two named blocks, with no other change.
  8. `app/views/index.njk`: "Stable versions for build" (h5) above Design exploration on the Caseworking in CDP card, with a CSoC details holding the "Iteration 2" link and an empty Registration details (S27).
  9. New `tests/lib/v4-csoc-iteration-2.test.js`: no Previous years; no Assign button; not found for the four assign-to-others addresses and `producer-certificate` under `iteration-2`; the same page with the flags on and off; links and redirects stay under `iteration-2`; the all users list still has Assign. Existing tests that list the CSoC folders (`v4-persona`, `v4-template-paths`, `v4-words-only`) updated only if they enumerate folders.
  10. `app/views/v4/VERSION.md`: one paragraph on Iteration 2 and what it leaves out.
- **Must not change:** the all users CSoC pages; the admin user and basic user explorations; registration, packaging data and approved people; v3; the session keys and data; any words file.
- **How we check it:**
  - `npm test` passes
  - `node scripts/check-copy.js` passes
  - Pages expected to change in the snapshot compare: the home page only. The Iteration 2 pages are new.
  - Pages to open: `/`, `/v4/certificates-of-compliance/iteration-2/certificates` (each tab, both producer types), an Iteration 2 certificate details page (pending, accepted, cancelled), accept and cancel through to confirmation, `/v4/certificates-of-compliance/all-users/certificates` to show it is unchanged.
  - Scenarios to walk: S1 to S29, by a verify agent at the Iteration 2 addresses, with the flags on and off.

**Q9 (user).** The all users details page has about 150 lines of its own markup (banners, the Assigned to row, the heading, the cancelled view) around the shared section macros. For Iteration 2's details page:
- **B1, own page:** copy that markup into `iteration-2/certificate-details.njk` and leave out Previous years and activity. New sections on the all users details page never reach it, but neither do fixes to that markup.
- **B2, extend the shared page:** Iteration 2's page extends the all users page, with Previous years and activity in named blocks that it leaves empty. Fixes reach it. A new section added to the all users details page also reaches it, unless it is put in a block.

**Answer (user, 14 Dec 2026):** B2, extend the shared page. Wording: "Keep as given" for all four content designer findings. **Agreed (user, 14 Dec 2026):** the brief.

## 6. Verification

- `npm test`: 38 suites, 829 tests passed, the new `tests/routes/v4-csoc-iteration-2.test.js` (14 tests) included. The test sits in `tests/routes/`, beside the case model test it follows, not `tests/lib/` as plan item 9 says.
- Copy check: `node scripts/check-copy.js` passed.
- Snapshot compare (pages changed vs expected): 1,540 pages compared. 1 changed (`/`, as expected), 0 status changed, 58 new, all under `/v4/certificates-of-compliance/iteration-2/`. None of the 58 holds "Previous years", `assign-to-basic-user` or `app-page--wide`. The all users pages did not change.
- Scenarios walked (verify agent, localhost:3000, flags on and off, 14 Dec 2026): S1, S2, S4, S5, S7 to S27 and S29 pass. S3 and S14 partly: what could be walked passes, and the rest matches all users. S6 partly: a producer re-submitting cannot be triggered. S28 not walkable (a future change; built as agreed, B2). No fails. Notes, all the same as all users: a POST to an unregistered address redirects to itself, then 404 (S16); some messages show `[Placeholder text]`; a non-holder can open the cancellation email preview; typed `?a21-…` toggles still write to the shared session, which Iteration 2 ignores.
- Commit: this one.
