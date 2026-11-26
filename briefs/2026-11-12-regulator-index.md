---
title: Regulator index
status: draft
started: 2026-11-12
area: v4 regulator index
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Regulator index

## 1. Context and goal

- **Problem and trigger:** The v4 regulator index (`/v4/regulator-index`) is a list of five service links with a line each (option 2's index, word for word: `app/views/v4/regulator-index.njk`). It does not tell a regulator what they need to work on, or a team lead where work is building up. (User, 12 Nov 2026)
- **Who:** Two ways of working on one index (User, 12 Nov 2026):
  1. Caseworker — "show me what I need to work on".
  2. Team lead — "show me the progress of processes and where I need to focus my time", with a simple way into each process to allocate.
  Future release: team lead = admin user (Rachel Adams), caseworker = basic user (Sarah Sheridan), Environment Agency, England only (`app/views/v4/VERSION.md`; User, 12 Nov 2026).
- **User needs:**
  - CWM-01 — I need to be notified about new work coming in, so that I can do the work or delegate it to others
  - CWM-04 — I need to assign submissions to myself or others, so that work is prioritised and tracked and done by the right caseworkers with the relevant experience
  - CWM-15 — I need to see the workload across the team, so that work is distributed evenly and nothing is missed
  - CWM-16 — I need to see which submissions are assigned or unassigned, so that I can track ongoing work and allocate new work
  - CWM-20 — I need to see and sort my work in one place, so that I can work efficiently
  (from the user need ref of the Team Leader pain point, PP-23, in `/docs/cdp-across-journeys/research/rpd-regulators-pain-points`)
- **Evidence:**
  - Pain point PP-23, Team Leader: "I find it difficult to see and allocate new work because RPD doesn't alert us to new submissions or queue them, resulting in daily manual checks and work tracked in spreadsheets." Its notes add "caseworkers without a single view of their work". Source: Research Round 1 Nov 2025, slides 8, 25 and 30 (`rpd-regulators-pain-points`).
  - Pain point PP-52, Regulatory Manager: difficult "to direct my team's time to regulatory work" (`rpd-regulators-pain-points`, baseline survey Oct 2026).
  - Design option D, task dashboard (`/docs/cdp-across-journeys/design-options/regulator-index-layout-design-options`, added 20 Oct 2026, not decided): admin user sees a pending count per service; basic user sees their own work as a tab per submission type with To action and Completed tables. Live at `/v4/explorations/regulator-index/dashboard`.
- **Outcomes:**
  - Caseworker: sees their own Pending and Queried cases across workflows, oldest first (User, 12 Nov 2026)
  - Team lead: per workflow, sees counts by status, unassigned vs assigned, the age of open work and new arrivals over time (User, 12 Nov 2026). E.g. sees lots of open Queried registrations and steers the team to producer comms; sees a spike in Pending packaging submissions and moves the team onto it (User, 12 Nov 2026)
- **Done looks like:** (User, 12 Nov 2026)
  - Every number on the index equals the matching list tab's count for that persona.
  - Assigning, granting, querying or accepting on a list changes the index's counts.
  - Each workflow and count links, in one click, to the list tab where the team lead allocates or the caseworker decides.
  - The basic user never sees team counts or other people's cases.
- **In scope:**
  - A new design variant of the regulator index, a fresh page beside options A–D; the live `/v4/regulator-index` does not change (User, 12 Nov 2026)
  - Future release only: one view per persona (User, 12 Nov 2026)
  - Workflows, both views: registration, packaging data, approved and delegated people, certificates and statements of compliance (User, 12 Nov 2026)
  - Team lead view: per workflow, counts by status, unassigned vs assigned, open work in age bands, and new arrivals in the last 7 days against the previous 7; their own cases below the overview, as the caseworker sees theirs (User, 12 Nov 2026)
  - Caseworker view: own Pending and Queried cases, oldest first (User, 12 Nov 2026)
- **Moved out 13 Nov 2026 (User):** the Q8 cancel rule (cancelling a Granted original closes its open re-submission) changes the first-release registration lists, so it goes in its own release brief, not this exploration. Option E follows the lists as they are.
- **Out of scope:** (User, 12 Nov 2026)
  - Allocating on the index: the index links into each list, and assigning stays there (list allocation already exists, `app/lib/v4/allocation-layer.js`).
  - Notifications and alerts: no email or banner for a spike; CWM-01 is met only in part, by the counts.
  - Other nations: Environment Agency, England only, as every v4 pool.
  - Changing the live `/v4/regulator-index` or options A–D.
  - v3 registration journeys: they keep their own cancel behaviour (v3 and v4 are independent, CLAUDE.md). But the decision stores in `app/lib/state/` are shared, so see S6.
  - Seeding mock data to show the examples: counts reflect the data as it is.
  - "Recently completed" on the caseworker view: scrapped (User, 12 Nov 2026). Completed work stays on each list's Completed tab.
- **Constraints:**
  - v4 only; never ported to v3 (CLAUDE.md).
  - Only the admin user allocates (CLAUDE.md, VERSION.md).
  - First release gives every role the same functionality; the role split is a future release (memory, 3 Nov 2026). This brief is the future release (User, 12 Nov 2026).
  - Counts must come from the same rows and shared decisions the lists use (`app/lib/data/`, `app/lib/state/`), within the regulator's own nation.
- **Data:** Registration (Pending, Queried, Granted, Refused, Cancelled; re-submissions Accepted, Rejected), packaging data (Pending, Queried, Accepted, Rejected), approved and delegated people (Pending, Accepted, Rejected), certificates (Pending, Accepted, Cancelled, Not submitted). Allocation state from `app/lib/v4/allocation-layer.js` (`byHolder()`: Unassigned, Assigned to me, Assigned to team). Existing counts: `GET /regulator-index--dashboard` in `app/routes/v4/cdp-migration.js`.
  - Age bands: open work counted in bands of days since submitted. Band edges **Assumption**: under 7 days, 7 to 28 days, over 28 days until a sourced target exists. `app/data/sla-config.json` (from v2: 28 days for approved people, 1 Apr and 1 Oct deadlines for registration and packaging) has no source and is not used.
  - Arrivals: submissions dated in the last 7 days vs the 7 before, per workflow (User, 12 Nov 2026).
  - Counts by status: every status, not only open work (User, 12 Nov 2026). Registration: Pending, Queried, Granted, Refused, Cancelled, and re-submissions Accepted, Rejected. Packaging: Pending, Queried, Accepted, Rejected. People: Pending, Accepted, Rejected. Certificates: Pending, Accepted, Cancelled.
  - Counted per workflow and per lane. Each lane's figure links to its own tab (User, 12 Nov 2026). Registration has 4 lanes, packaging 3 and certificates 2.
  - The prototype's "today" is the real clock and the mock data's dates are fixed, so week-on-week counts would fall to zero as time passes. This page counts age and arrivals against a fixed prototype date instead: the latest submission date in each workflow, worked out separately for each (User, 12 Nov 2026, after S12 showed one global date puts all registration and packaging work over 28 days).
  - Mock data is used as it is, with no seeding (User, 12 Nov 2026).
- **Decisions already made:**
  - Future design (user selected "Both", 26 Nov 2026): one dashboard across case types as the entry point, with the current lists kept as filtered views of it. Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo), whose CM Dashboard has a work queue of unallocated cases ordered by time in queue, team workload with a state breakdown, and assign, reassign and bulk assign, across all case types.
  - New design variant, fresh page; future release; four workflows; team lead sees status, allocation, age and arrivals, then their own cases; caseworker sees own Pending and Queried oldest first plus recently completed; age bands; 7 days vs previous 7; fixed prototype date; no seeding (User, 12 Nov 2026).
  - Index went back to option 2's layout on 19 Oct 2026; options A–C kept as variants; option D not decided (design options doc).
- **Assumptions:**
  - Age band edges: under 7, 7 to 28, over 28 days. No sourced target. (User agreed, 12 Nov 2026)

**Clarity:** (12 Nov 2026, after 3 rounds)

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓ age bands and fixed date are Assumptions
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

Complexity: **High** (`business-analyst`, 12 Nov 2026). Four workflows, two personas and four measures, each of which must agree with lists that define "open" differently. The existing option D counts and basic user queues use different rules from the list tabs, so they cannot be extended as they are.

Lens: IF = in flight, LC = lifecycle, WHO = who, ED = edge, DS = downstream. "Today" is what the prototype does now, from reading the code.

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S1 | The admin user has the index open, and someone decides a counted case (grant, refuse, accept, reject, cancel) (IF) | On the next load, the case leaves its open status, holder and age band counts, and Completed goes up by one | Brief "Done looks like"; `app/lib/state/decisions.js:44` | Status: handled. Holder and age: gap |
| S2 | A case is assigned, unassigned or reassigned while the index is open (IF) | The Unassigned and Assigned counts each move by one, and the open total does not change. The linked tab shows the same number | `allocation-layer.js:849-855` `byHolder`; VAL-S-028/029 | Gap. The index must stamp allocation, or a new session reads everything as Unassigned (`allocation-layer.js:252`) |
| S3 | A basic user's open case is reassigned away from them (IF, WHO) | It leaves their list and count on the next load. Opening it by its address still lets them decide it, and the decision is logged against them | VERSION.md "Who you are"; `allocation-layer.js:494`; VAL-S-045 | List: handled. Stale detail page: not checked |
| S4 | Packaging: a producer re-submits to answer a Queried submission (IF, LC) | The Queried original leaves open work (Completed, still tagged Queried). The re-submission is open and Pending, with the same holder. Arrivals go up by one, and the re-submission's age starts from its own date | `case-status-changes.md`; `cdp-migration.js:668`, `:921-931`; VAL-S-036 | Gap. The basic user queue still counts the answered original (`:1601`) |
| S5 | Registration: a re-submission arrives after a Granted or Refused original (IF) | It gets its own row: Pending, one more open case and one more arrival. The original stays in Completed. It goes to whoever holds the producer, or to Unassigned | CLAUDE-REFERENCE.md Domain rules; `allocation-layer.js:321-333`; VAL-S-034 | Lists: handled. Option D count ignores allocation |
| S6 | Registration: an original is Cancelled while its re-submission is open (IF, LC) | The Cancelled original is in Completed. The re-submission stays open, as the lists keep it, so the index and the tab agree. The decision that it should close (Q8) moves to a separate release brief | Q8; `case-status-changes.md:260`; VAL-S-037 | Handled: the index follows the lists |
| S7 | A certificate is cancelled (IF, LC) | It moves to Completed as Cancelled. The new Not submitted obligation is Unassigned, and is neither open review work nor an arrival until the producer submits | CLAUDE-REFERENCE.md; `certificates-of-compliance.js:117` | List: handled. The basic user queue counts Not submitted as open (`:2753`) |
| S8 | A decision is made in v3 while the v4 index is open (IF, DS) | The v4 index shows it on the next load. Allocation does not cross versions (`a21-*` keys) | VERSION.md; `decisions.js` | Handled |
| S9 | Someone else decides a case after the basic user has opened it (IF, WHO) | They are not blocked. The last decision wins and is logged against whoever made it | VERSION.md; VAL-S-044/045 | Not checked |
| S10 | Real time passes between two loads (IF) | Age bands and week-on-week counts use only the fixed prototype date | Brief "Data" | Gap. There is no prototype date yet |
| S11 | A case decided in the demo appears under "recently completed" (IF) | A case just decided shows as recently completed | `decisions.js:50` (real clock) | Gap. The real clock (Nov 2026) is behind certificate data (Dec 2026) and ahead of registration data (Oct 2026). See Q3 and Q5 |
| S12 | The fixed date is the latest submission date in the data (ED) | Every workflow has arrivals and some recent open work | Brief Assumption | **Breaks.** Certificates run to 15 Dec 2026, but registration and packaging stop in October (`certificates.json`, `submissions.json`, checked). One global date puts all registration and packaging work over 28 days, with 0 arrivals. See Q3 |
| S13 | A packaging re-submission has a synthetic date, up to 62 days after its original (ED) | Arrivals and age use the row's own date | `packaging-submissions.js:47-60,85` | Not checked |
| S14 | A Queried case is aged (LC) | Age is measured from one agreed point, the same on the admin bands and in the basic user's oldest-first order | CWM-13; `v4-allocation-refinement.md` R4 | Gap. No query date is held. See Q4 |
| S15 | A re-submission is aged (LC) | From its own submission date, the same field as the list's Date column. Approved people use their latest application's date | `registrations.js:67-75`; `cdp-migration.js:1109-1138` | Handled by the row dates |
| S16 | Counting Queried (LC) | A Queried registration or packaging submission is open. Pending + Queried = Unassigned + Assigned to team + Assigned to me, for each section | VERSION.md; VAL-S-015/024; `allocation-layer.js:194-197` | Gap. Option D counts Pending only |
| S17 | Registration's four lanes (Large, Small, schemes Large, schemes Small) (LC) | The workflow total is the sum of the lane tabs. Each count links to one named tab. See Q2 | `cdp-migration.js:73-78,360-365` | Gap. Option D combines all lanes, and the basic user queue covers direct producers only |
| S18 | Packaging's three lanes (Large, Small, Compliance schemes) (LC) | Same as S17 | `cdp-migration.js:371-375` `PD_LANES` | Gap |
| S19 | Certificates: direct producers and compliance schemes, each with its own team of four (LC, WHO) | The workflow count is the sum of the lanes. The basic user sees schemes only if they are on that team. See Q7 | `certificates-of-compliance.js:727-748` | Gap |
| S20 | Certificates Not submitted and Late (LC) | Not counted as open or pending review. See Q9 | CLAUDE-REFERENCE.md; `certificates-of-compliance.js:116-118` | Admin: handled. Basic queue: gap |
| S21 | Approved people counted per request, not per person (LC) | One request can hold several people, and stays Pending until all are decided | `cdp-migration.js:1055-1060,1117-1146`; VAL-S-019 | Handled through `loadRequests` |
| S22 | Approved people list cap of 30 (`AP_PENDING_LIMIT`) (ED) | The index counts the same capped set as the list | `cdp-migration.js:1079,1153-1160`; VAL-S-021 | Handled through the same loader |
| S23 | A delegated person request is held back by a pending approved person (LC) | It is part of the same request, not a second open case | `case-status-changes.md` | Not checked |
| S24 | An approved person is transferred to another regulator (IF) | They leave open work and the list, and do not go to Completed | `cdp-migration.js:1076-1078,1089` | Handled |
| S25 | A record from another nation (WHO) | It is never counted, linked to or included in arrivals | VERSION.md; `regulator-nation.js:45` | Handled through the existing loaders |
| S26 | A workflow with nothing open, no arrivals or no cases (ED) | Shows a zero, not a blank or an error. A zero still links to its tab. A basic user with no open work sees an empty state | Brief "Done looks like" | Gap. The only empty state is a placeholder |
| S27 | A basic user tries to reach the admin view (WHO) | They see only their own cases and no team counts. `?persona=` is the prototype's persona switcher, not a permission gap | `allocation-layer.js:101,128` | Handled through `isAdmin(req)` |
| S28 | The basic user's Completed on the index compared with the list (WHO, DS) | One rule for both. See Q6 | VERSION.md; `allocation-layer.js:443`; `cdp-migration.js:1585`; VAL-S-040 | Gap. The list counts what they decided; the queue counts what is allocated to them |
| S29 | The basic user's order (LC) | Oldest first; Completed newest first | Memory (3 Nov 2026); CWM-13 | Gap. The queue sorts newest first |
| S30 | The certificates Cancelled tab flag is on (DS) | Links land on a tab that exists whether the flag is on or off. Any Completed count is tied to a named tab | `certificates-of-compliance.js:210-234` | Handled (`validTab`). Completed differs by flag |
| S31 | The index agrees with the tab counts and Team workload (DS) | The same figure appears in every place | `allocation-layer.js:446-469` | Not checked |
| S32 | A stale `tab` or lane link (ED) | Opens Unassigned (admin user) or To action (basic user), never a blank panel | `cdp-migration.js:285`; VAL-S-010 | Handled |

Already covered in `_v4-allocation-lists-scenarios.json`: VAL-S-001–005, 008, 010, 015, 024, 032, 034–041, 045, 049, 054. The index must match them.

**Gotchas:**
- The option D counts (`cdp-migration.js:1662-1679`) and basic user queues (`:1568-1607`) don't follow the list rules: they count Pending only, combine lanes, ignore allocation and sort newest first. Counts must come from each section's own config (`activeStatuses` or `isActive`), which differs for registration, packaging, people and certificates.
- Allocation seeds lazily. The index must call each section's `stamp()`, or a new session shows everything Unassigned.
- One assignment can move several rows. Registration is allocated by producer, and packaging H1 follows it.
- Three clocks: registration and packaging data (to Oct 2026), certificate data (to Dec 2026), and decisions stamped with the real clock.
- Sarah's seeded Completed cases (`cdp-migration.js:728-741`) are old, so a short "recent" window would leave her Completed empty in a new session.
- The certificates Completed tab depends on the Cancelled tab flag.
- `GET /regulator-index` resets the list view to first release; a variant page does not. Decide whether its links carry `?view=future`.

**Questions for the team** (business-analyst; answered by the user, 12 Nov 2026):

| # | Question | Answer |
|---|---|---|
| Q1 | Which statuses does "counts by status" cover? | Every status (User) |
| Q2 | Count per workflow or per lane? | Per workflow and per lane, each lane linking to its own tab (User) |
| Q3 | Which date is the fixed prototype date? | The latest submission date in each workflow (User) |
| Q4 | What is a Queried case's age measured from? | Its submission date, as the list's Date column shows. A re-submission's age starts from its own date (User) |
| Q5 | How recent is "recently completed"? | Scrapped (User) |
| Q6 | Does recently completed mean decided by the basic user, or allocated to them? | Not needed now that Q5 is scrapped |
| Q7 | Does the caseworker view include compliance schemes? | Yes, all lanes: whatever is assigned to them (User) |
| Q8 | Does a Cancelled original close its open re-submission? | Yes (User, 12 Nov 2026), and the closed re-submission keeps its tag and moves to Completed (User, 13 Nov 2026). This changes the first-release lists, so it moves to a separate release brief (User, 13 Nov 2026). Option E follows the lists as they are |
| Q9 | Should Not submitted certificates appear as a figure? | No (User) |
| Q10 | Is an arrival the submission date, or the date it reached this regulator? | **Assumption:** the submission date. The data holds no date for when it reached the regulator |
| Q11 | Age band edges | Under 7, 7 to 28, over 28 days (User agreed, 12 Nov 2026) |

## 3. Approach

- **Existing component or pattern to reuse:**
  - Option D's task card: `app-task-card`, the `tasks` layout in `app/views/v4/explorations/regulator-index/includes/service-links.njk:43`. It is extended with a parameter for the new variant, not copied (CLAUDE.md, variants rule). Option D must render exactly as it does now.
  - Counts come from each list's own allocation config: `byHolder()` and `stamp()` in `app/lib/v4/allocation-layer.js`, `adminTabs()` and `ownWorkTabs()` in `allocation-workflows.js`, and each section's `activeStatuses` or `isActive`. They do not come from option D's `taskCounts` or `basicUserQueues`, which use different rules (Gotchas).
  - `govukDetails` and `govukTable`, inside `moj-scrollable-pane`, for the per-lane breakdown and for "your cases".
- **Reuse across journeys or keep isolated:** the counting is reusable. One module in `app/lib/v4/` gives any page a section's counts, so the lists and the index cannot drift apart (User, 13 Nov 2026). The page is a new isolated variant, `app/views/v4/explorations/regulator-index/option-e.njk`.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | A `govukTable` for each workflow: a row per lane, a column per measure | Yes | |
| B | A card for each workflow (option D's task card), showing headline figures: open, unassigned, over 28 days, and new in the last 7 days against the 7 before. A `govukDetails` opens the per-lane table: every status, holder, age band and arrivals, each figure linking to that lane's tab | | **Yes** (User, 13 Nov 2026) |
| C | Tabs, one per workflow, each holding that workflow's lane table | | |

**The caseworker's cases, and the team lead's own cases below the cards:** one table covering all workflows and lanes, with a workflow column, oldest first. Each row links to its case (User, 13 Nov 2026; CWM-20).

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder. "Index" below means the new variant page, `app/views/v4/explorations/regulator-index/option-e.njk`.

**Both views**

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Index | Page title | pEPR: Regulators' Service – pEPR – GOV.UK | Existing: `app/views/v4/regulator-index.njk:13` |
| Index | H1 (visually hidden) | pEPR: Regulators' Service | Existing: `app/views/v4/regulator-index.njk:26` |
| Index | "Your cases" section H2 | [Heading] | Placeholder |
| Index | "Your cases" table caption | [Table caption] | Placeholder |
| Index | "Your cases" column: organisation | Organisation name | Existing: `app/lib/v4/allocation-workflows.js:49` (the `nameColumn` default) |
| Index | "Your cases" column: ID | Organisation ID | Existing: `app/lib/v4/allocation-workflows.js:170`. People rows show — (User, 13 Nov 2026) |
| Index | "Your cases" column: workflow | [Column 1] | Placeholder |
| Index | "Your cases" column: lane | [Column 2] | Placeholder |
| Index | "Your cases" column: date | Date submitted | Existing: `app/lib/v4/allocation-workflows.js:174` |
| Index | "Your cases" column: status | Status | Existing: `app/lib/v4/allocation-workflows.js:64` (list default; User chose, 13 Nov 2026) |
| Index | "Your cases" empty state, caseworker | You have no submissions to action. | Existing: `app/lib/v4/allocation-workflows.js:99` |
| Index | "Your cases" empty state, team lead | You have no submissions assigned to you. | Existing: `app/lib/v4/allocation-workflows.js:124` (built as 'You have no ' + noun + 's assigned to you.') |
| Index | Workflow name: registration (card heading and "Your cases" value) | Registration | Existing: `app/views/v4/explorations/regulator-index/includes/service-links.njk:37` |
| Index | Workflow name: packaging | Packaging data submissions | User, 13 Nov 2026 |
| Index | Workflow name: people | Approved and delegated people | Existing: `app/views/v4/explorations/regulator-index/includes/service-links.njk:36` |
| Index | Workflow name: certificates | Certificates and statements of compliance | Existing: `app/views/v4/explorations/regulator-index/includes/service-links.njk:40` |
| Index | Lane: registration and packaging | Direct producers: Large | Existing: `app/lib/data/registrations.js:29` (shown via `cdp-migration.js:361`) |
| Index | Lane: registration and packaging | Direct producers: Small | Existing: `app/lib/data/registrations.js:30` (shown via `cdp-migration.js:362`) |
| Index | Lane: registration | Compliance schemes: Large | Existing: `app/lib/data/registrations.js:31` |
| Index | Lane: registration | Compliance schemes: Small | Existing: `app/lib/data/registrations.js:32` |
| Index | Lane: packaging | Compliance schemes | Existing: `app/routes/v4/cdp-migration.js:374` (`PD_LANES`) |
| Index | Lane: certificates | Direct producers | Existing: `app/lib/v4/allocation-workflows.js:137` |
| Index | Lane: certificates | Compliance schemes | Existing: `app/lib/v4/allocation-workflows.js:138` |
| Index | Lane: people | Approved people | Existing: `app/lib/v4/allocation-workflows.js:531` (two lanes, User, 13 Nov 2026) |
| Index | Lane: people | Delegated people | Existing: `app/lib/v4/allocation-workflows.js:532` |
| Index | Status tags (the existing tag text and colours) | Pending · Queried · Granted · Refused · Cancelled · Accepted · Rejected | Existing: `app/routes/v4/cdp-migration.js:104-125`, `:120` |

**Team lead view only (admin user)**

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Index | Overview section H2 | Pending submissions | Existing: `app/lib/v4/allocation-workflows.js:217` (User chose, 13 Nov 2026) |
| Index | Card headline: open count | [Label] | Placeholder |
| Index | Card headline: unassigned count | [Label] | Placeholder |
| Index | Card headline: over 28 days count | [Label] | Placeholder |
| Index | Card headline: new in the last 7 days | [Label] | Placeholder |
| Index | Card headline: the 7 days before | [Label] | Placeholder |
| Index | Card link to the list | Review current submissions | Existing: `app/views/v4/explorations/regulator-index/includes/service-links.njk:36-40`, with the visually hidden ": {card title}" from `:56` |
| Index | Details summary | [Details summary] | Placeholder |
| Index | Lane table caption | Caseload by basic user and submission status | Existing: `app/lib/v4/allocation-workflows.js:225` (User chose, 13 Nov 2026) |
| Index | Lane table column: lane | [Column 1] | Placeholder |
| Index | Lane table columns: statuses | Pending · Queried · Granted · Refused · Cancelled · Accepted · Rejected (as each workflow has them) | Existing: as the status tags |
| Index | Lane table column: unassigned | Unassigned | Existing: `app/lib/v4/allocation-workflows.js:123` |
| Index | Lane table column: assigned to team | Assigned to team | Existing: `app/lib/v4/allocation-workflows.js:127` |
| Index | Lane table column: assigned to me | Assigned to me | Existing: `app/lib/v4/allocation-workflows.js:124` |
| Index | Lane table columns: age bands (under 7, 7 to 28, over 28 days) | [Column 2] · [Column 3] · [Column 4] | Placeholder |
| Index | Lane table columns: arrivals (last 7 days, the 7 before) | [Column 5] · [Column 6] | Placeholder |
| Index | Lane table total row | Total | Existing: `app/views/v4/includes/allocation/allocation-panel--allocation-first.njk:106` (User chose, 13 Nov 2026) |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | The live index and options A–D don't change |

**Content designer check** (13 Nov 2026). Line citations corrected. Every quote matches its source character for character. Findings for the user to decide:

- **B1–B2. People rows in "Your cases".** People lists use "Name", "Organisation" and "Application date" (`allocation-workflows.js:541,542,547`), with no ID column. "Organisation ID" and "Date submitted" don't fit them.
- **B3. Status column.** "Submission status" is used for registration search and certificates (`allocation-workflows.js:201,348`; VERSION.md). The list default is "Status" (`allocation-workflows.js:64`), and people search uses "Application status" (`:561`).
- **B4. Packaging name.** The card uses "Packaging" (`service-links.njk:38`). The list heading is "Manage packaging data submissions" (`allocation-workflows.js:435`), and VERSION.md says "Packaging data".
- **B5. Empty states.** The caseworker has "You have no submissions to action." (`:99`). The team lead's own cases match "You have no submissions assigned to you." (`:124`). For people, the noun is "applications" (`:513,566`).
- **B6. Lane labels.** These differ between workflows. Recommendation: each lane label follows the list it links to.
- **B7. People lanes.** People has two lanes, "Approved people" and "Delegated people" (`allocation-workflows.js:531-532`), not one. That affects per-lane counts.
- **B8. Accepted tag colour.** It is teal for people (`cdp-migration.js:124`) and green elsewhere.
- **B9. People card link.** The people card says "Review current submissions" (`service-links.njk:36`), but the list is "Applications for approved and delegated people" (`allocation-workflows.js:522`).
- **B10. Page title.** The index title repeats the service name; other v4 pages use "… – pEPR: Regulators' Service – GOV.UK". This is existing copy and is left as it is unless the user decides otherwise.
- **C1. Count links** need visually hidden text. Existing options: "pending submission{n_s}" (`:210`), "unassigned … {n_s}" (`:123`), "assigned to you" (`:124`), "queried submission{n_s}" (`:209`).
- **C2–C3, C5. Zero states.** No wording exists for a zero figure, no arrivals, or a team lead with no open work. The linked tabs have "No pending submissions." and similar.
- **Decided 13 Nov 2026 (User):** B7: two people lanes. B1–B3: shared columns, with "Status" and a dash for a person's ID. B4: "Packaging data submissions". C4: all three existing options used. Still open, so they stay as they are or as placeholders: B5 (existing empty states kept for each persona), B6 (lane labels follow their own list), B8 (tag colours as each list has them), B9 (people card link kept), B10 (title unchanged), C1 (visually hidden link text, built from the existing summary text), C2, C3 and C5 (zero figures show "0", with no new wording).
- **C4. Existing options for placeholders:** lane table caption "Caseload by basic user and submission status" (`:225`); total row "Total" (`allocation-panel--allocation-first.njk:106`); overview heading "Pending submissions" (`:217`).

## 5. Plan

- **Pages and files that change:**
  - `app/lib/v4/allocation-layer.js`: add `summary(req, userId)` to what `createAllocation()` returns. It counts per lane: every status, holder (`byHolder`), age band and arrivals against the section's own latest submission date. It is built from `config.allRows`, `stamp` and `isActive`, so it uses the lists' own rules and seeds allocation as a list visit does. It has no side effects: unlike `listLocals`, it doesn't clear bulk-assign state or banners. This keeps the reusable counting inside the existing allocation module, not a new file (section 3).
  - `app/routes/v4/cdp-migration.js`:
    - a `GET` handler for the new variant page. It calls `summary()` for the four sections, builds the "your cases" rows from each section's `mine` (oldest first), and picks the view from `isAdmin(req)`.
  - `app/routes/v4/certificates-of-compliance.js`: expose the certificates allocation's `summary()` to the index route, if it isn't reachable already.
  - `app/views/v4/explorations/regulator-index/includes/service-links.njk`: extend the `tasks` card with a parameter for the headline figures and the details slot. Option D must render exactly as it does now.
  - `app/views/v4/explorations/regulator-index/option-e.njk`: new, in the explorations folder (User, 13 Nov 2026). Waits for `briefs/2026-11-13-v4-explorations-folder.md`.
  - `app/assets/sass/_v4.scss`: only if the card's headline figures need spacing that GOV.UK utility classes can't give.
  - `tests/lib/`: a test that each lane's `summary()` counts equal that lane's `listLocals()` tab counts, for both personas. A test that a cancelled original's open re-submission is not active.
  - `app/views/v4/VERSION.md`: one paragraph on the variant.
- **Must not change:**
  - The live `/v4/regulator-index`, and options A–D in `explorations/regulator-index/`.
  - v3, including its registration cancel behaviour.
  - Every v4 list, its tab counts and the registration detail page. This brief adds no release behaviour.
  - `app/lib/state/` and the data files.
- **How we check it:**
  - `npm test` passes, including the new tests.
  - Pages expected to change in the snapshot compare: the new option E page only.
  - `node scripts/check-copy.js` passes.
  - Pages to open: `/v4/explorations/regulator-index/option-e?persona=admin-user`, `/v4/explorations/regulator-index/option-e?persona=basic-user`, `/v4/explorations/regulator-index/dashboard` (unchanged), and each lane's list tab linked from the index.
  - Scenarios to walk: S1–S5, S7, S16–S19, S21, S26, S27, S29, S32 in the browser. For S6, cancel a Granted original that has a re-submission, and check the index and list still agree. The rest are covered by the tests or marked not applicable in Verify.

## 6. Verification

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
