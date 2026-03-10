# Pitfalls Research

**Domain:** Adding PRN obligation tracking to existing pEPR case management prototype
**Researched:** 2026-03-10
**Confidence:** HIGH (based on direct codebase analysis of existing patterns, data model, and architecture)

## Critical Pitfalls

### Pitfall 1: RAG status collision with existing priority tiers

**What goes wrong:**
The existing system uses a three-tier priority model (`overdue`/red, `approaching`/yellow, `on-track`/blue) derived from SLA age or deadline proximity. PRN obligation RAG status represents something fundamentally different: how close an organisation is to meeting its recycling evidence target by a fixed annual deadline. If PRN RAG uses the same colour scheme and tag patterns, regulators will conflate "this submission is overdue for review" with "this organisation hasn't met its PRN obligation yet." These are different urgency signals requiring different actions (review a submission vs. chase an organisation for evidence).

**Why it happens:**
Both systems use red/amber/green indicators, so the temptation is to reuse `govukTag` with the same `red`/`yellow`/`blue` colour classes and identical visual weight. The existing `priority.tier` and `priority.colour` fields on task objects make it easy to just slot PRN status into the same pattern without thinking about semantic differences.

**How to avoid:**
- Use distinct labels that make the signal type obvious: "PRN overdue" vs "Approaching SLA" -- never just "Overdue" for both
- Consider a different visual pattern for PRN status -- e.g. a summary card with a coloured left border rather than inline tags in a task table, so the two status types are visually distinguishable at a glance
- In the data model, use a separate field name like `obligationStatus` with its own tier vocabulary (e.g. `met`/`at-risk`/`not-met`) rather than reusing `priority.tier`
- In templates, never render PRN status using the same `statusHtml` pattern used for submission review status

**Warning signs:**
- Templates rendering both submission priority tags and PRN obligation tags in the same table column
- User research participants saying "I don't know which red thing to look at first"
- Route handlers merging PRN tasks into the same `buildTaskList()` output without type differentiation

**Phase to address:**
Data model design phase (first) -- establish separate status vocabulary before any UI work

---

### Pitfall 2: Forcing PRN obligations into the submission-based task model

**What goes wrong:**
The entire existing system is built around a `submissions.json` -> `buildTaskList()` -> task pipeline. Every task originates from a submission record with a `refNumber`, `date`, `status`, and an action the regulator takes on that submission (grant, refuse, accept, reject). PRN obligation tracking is not a submission -- it is a derived state calculated from an organisation's packaging data, their material-specific recycling targets, and evidence of PRN acquisition. Trying to make PRN obligations look like submissions creates data model contortions: fake refNumbers, artificial submission dates, status fields that don't map to real submission statuses.

**Why it happens:**
The path of least resistance is to add PRN records to `submissions.json` with `taskType: 'prn-obligation'` and let the existing `buildTaskList()` and `groupTasks()` functions handle them. This avoids touching the dashboard route handler, the template includes, the allocation system, and the search functionality. But it makes PRN data pretend to be something it is not.

**How to avoid:**
- Create a separate data file (`prn-obligations.json`) with its own structure: `orgId`, `year`, `materials` array (each with `type`, `targetTonnage`, `evidenceTonnage`, `percentMet`), `overallStatus`, `deadlineDate`
- Build a separate function (e.g. `buildObligationSummary()`) that reads this data and calculates RAG status per organisation
- Inject obligation summaries into the organisation view alongside -- but separate from -- submission tasks
- For the "Chase PRN evidence" task that appears in caseworker task lists, create a thin adapter that generates task-shaped objects from obligation data, clearly marked with `taskType: 'prn-chase'` and distinct from submission-derived tasks

**Warning signs:**
- Adding fields like `prnTargetTonnage` or `materialBreakdown` to `submissions.json` records
- PRN "tasks" having null or dummy values for `refNumber`, `date`, or `status`
- The `buildTaskList()` function growing special-case branches for PRN records
- Deduplication sets (`seenRegistration`, `seenPackaging`, etc.) getting a `seenPrn` companion that works on different logic

**Phase to address:**
Data model design phase (first) -- separate data structure before any route or template work

---

### Pitfall 3: Timeline logic that breaks with prototype date simulation

**What goes wrong:**
PRN obligations have fixed annual deadlines (evidence must be obtained by a specific date each year). The existing system uses `new Date()` as the "now" reference for SLA calculations, which works because SLA urgency is relative (days since submission). PRN RAG thresholds are absolute: "it is March 2026, the deadline is 31 January 2027, the organisation has met 23% of its target." If mock data uses hardcoded dates from 2025 and the prototype is demoed in mid-2026, RAG calculations will show everything as either "plenty of time" or "already past deadline" depending on how dates are set, making the prototype feel unrealistic during user research.

**Why it happens:**
Mock data is written with specific dates that make sense at authoring time. PRN deadlines are annual, so the window between "on track" and "overdue" is large. Without a way to simulate "today's date" relative to the obligation cycle, the prototype shows a single static snapshot rather than demonstrating the progression from green to amber to red that makes the feature valuable to users.

**How to avoid:**
- Pin the prototype's "current date" for PRN calculations using a configurable value (e.g. `req.session.data['simulated-date']` or a config constant), not `new Date()`
- Design mock data around a specific simulated date (e.g. "today is 15 September 2026") and document this assumption
- Create obligation data that spans the RAG spectrum: some orgs at 95% (green), some at 40% (amber), some at 5% (red), some at 100% (met) -- so all states are visible regardless of the simulated date
- Use percentage-of-target-met as the primary RAG driver rather than time-remaining, since percentage is date-independent and easier to mock convincingly

**Warning signs:**
- All PRN obligation cards showing the same RAG colour during a demo
- Mock data with deadlines that have already passed or are years away
- RAG calculation using `new Date()` directly instead of an injectable date parameter
- No documented "simulation date" in the prototype config

**Phase to address:**
Data model design phase -- define RAG calculation approach and simulation strategy before creating mock data

---

### Pitfall 4: Compliance scheme vs direct producer obligation confusion

**What goes wrong:**
Under pEPR regulations (Reg 40-41, Part 4), compliance schemes obtain PRNs on behalf of their members. Direct producers obtain PRNs themselves. The obligation sits at the scheme level for scheme members and at the producer level for direct producers. If the prototype shows PRN obligation status at the organisation level without distinguishing these two models, regulators will see confusing data: a compliance scheme with hundreds of tonnes of obligation (aggregated across all members) next to a direct producer with 50 tonnes, displayed in the same table with the same RAG thresholds.

**Why it happens:**
The existing system already distinguishes compliance schemes from direct producers using `typeLabel` and `orgTypeFilter` in team config. It is tempting to assume this existing distinction is sufficient and just add PRN data to all organisations equally. But PRN obligations have fundamentally different scales and regulatory implications for schemes vs producers.

**How to avoid:**
- Include an `obligationType` field in PRN data: `'scheme-aggregate'` vs `'producer-direct'`
- Use different RAG threshold logic for schemes (which may have partial fulfilment across many materials at large volumes) vs producers (which have simpler, smaller obligations)
- In the organisation view, label PRN sections differently: "Scheme PRN obligations (on behalf of X members)" vs "Producer PRN obligations"
- Ensure mock data includes both types with realistic tonnage ranges: schemes in hundreds/thousands of tonnes, producers in tens of tonnes
- Consider whether the "Chase PRN evidence" task should route to different teams (compliance-schemes team vs direct-producers team) following the existing team routing model

**Warning signs:**
- Single PRN data structure that does not distinguish scheme vs producer obligations
- RAG thresholds that make sense for producers (e.g. 50 tonnes) but are meaningless for schemes (e.g. 5,000 tonnes)
- Mock data where all organisations have similar tonnage ranges
- PRN chase tasks not filtered by team in the same way existing tasks are

**Phase to address:**
Data model design and mock data creation phases -- must be established before dashboard integration

---

### Pitfall 5: Breaking the existing task count and dashboard summary stats

**What goes wrong:**
The dashboard renders summary statistics using `typeCounts` (tasks per type) and `totalCount` (all pending tasks). The management view shows `teamWorkload` with allocated/unallocated counts per team. Adding PRN chase tasks inflates these counts, making the dashboard suddenly show "47 tasks" instead of "35 tasks" without users understanding that 12 of those are a new category they have never seen before. If PRN tasks are mixed into the existing type groups or appear alongside registration/packaging tasks in stat cards, the dashboard feels broken rather than enhanced.

**Why it happens:**
The `groupTasks()` function in `dashboard.js` groups by `taskType` and builds `typeCounts`. If PRN chase tasks flow through `buildTaskList()`, they automatically appear in these counts. The `TYPE_LABELS` object and `typeOrder` array in templates control rendering order. Adding a new type without updating every reference point creates orphan data or UI gaps.

**How to avoid:**
- Add `'prn-chase'` to `TYPE_LABELS` in both `dashboard.js` and `management.js`
- Add `'prn-chase'` to `typeOrder` in `org-tasks-table.njk`
- Add `'prn-chase'` to `DETAIL_URLS` in `management.js`
- Add `'prn-chase'` to the `detailTypes` array in the detail page route setup
- Consider rendering PRN tasks in a visually separate section of the dashboard (e.g. below the existing task groups, with its own heading) rather than as a fifth tab alongside registration, packaging, approved person, and org details
- Update `team-config.json` to include `'prn-chase'` in the appropriate team's `taskTypes` array
- Update the `getTaskTeam()` function in `management.js` if PRN tasks have different team routing rules

**Warning signs:**
- Dashboard total count jumping unexpectedly after adding PRN data
- "undefined" appearing as a task type label in the dashboard
- PRN tasks not appearing in search results
- PRN tasks not respecting team filtering
- Allocation/self-assign not working for PRN chase tasks because the task key format differs

**Phase to address:**
Dashboard integration phase -- after data model and mock data are stable

---

### Pitfall 6: Allocation system not handling PRN chase tasks

**What goes wrong:**
The allocation system uses composite keys (`refNumber:taskType:personId`) stored in `req.session.data['v2-allocations']`. PRN chase tasks will not have a `refNumber` in the traditional sense (they are derived from obligation data, not from a submission). If the allocation key format is not adapted, self-assign, unassign, team-lead allocation, and auto-distribute will silently fail or create orphan allocations for PRN tasks.

**Why it happens:**
The `allocationKey()` function in `app/lib/allocation.js` expects a task with `refNumber` and `taskType`. The `setAllocation()`, `getAllocation()`, and `removeAllocation()` functions all depend on this key format. PRN chase tasks need a different identifier (e.g. `orgId:prn-chase:2026` for "chase PRN evidence for org X for year 2026").

**How to avoid:**
- Give PRN chase task objects a synthetic `refNumber` that follows a predictable pattern (e.g. `PRN-{orgId}-{year}`) so the allocation system works without modification
- Alternatively, modify `allocationKey()` to handle the new format, but this is riskier since it touches all existing allocation logic
- Test self-assign, unassign, and auto-distribute with PRN chase tasks specifically
- Ensure the `taskKey()` function in `dashboard.js` (which mirrors `allocationKey()`) also handles PRN tasks

**Warning signs:**
- "Assign to me" button on a PRN chase task doing nothing
- PRN tasks disappearing from the unallocated list after assignment but not appearing in "My tasks"
- `v2-allocations` session object containing keys with `undefined` segments

**Phase to address:**
Task generation phase -- when building the adapter that creates task objects from obligation data

---

### Pitfall 7: Material-level detail overwhelming the organisation view

**What goes wrong:**
PRN obligations are per-material: glass, paper/card, plastic, aluminium, steel, wood. Each material has its own target tonnage, evidence acquired, and percentage met. Showing all six materials with full detail on the organisation page creates a data-heavy section that dwarfs the existing task table and person list. The organisation view becomes a PRN obligations page with some task information attached, rather than a balanced overview.

**Why it happens:**
PRN data is inherently tabular and multi-dimensional. The instinct is to show everything because "regulators need the detail." But the organisation page already contains: tasks table (assigned + unallocated tabs), people list, previous submissions, notes, and validation results. Adding a full material breakdown table pushes the page past usable length.

**How to avoid:**
- Show a single summary row on the organisation page: overall obligation percentage, overall RAG status, and a "View PRN details" link
- Use progressive disclosure: the GOV.UK Details component or a dedicated sub-page for the full material breakdown
- Design the material breakdown as a separate include (`org-prn-obligations.njk`) that can be iterated on independently
- Start with the summary view and test with users whether they need the material detail inline or are happy to click through

**Warning signs:**
- Organisation page requiring vertical scrolling past 3 screen heights
- Six-column material tables appearing inline between the tasks table and the people section
- User research participants scrolling past PRN data to find the information they came for
- Template file for the organisation page exceeding 300 lines

**Phase to address:**
UI design phase -- after data model is stable but before building organisation view integration

---

### Pitfall 8: Mock data that does not tell a coherent story

**What goes wrong:**
PRN mock data requires internally consistent relationships: an organisation's packaging data submission (already in `submissions.json`) declares material tonnages, and those tonnages drive the PRN obligation targets. If mock PRN data shows an organisation with a 500-tonne plastic obligation but their packaging data submission shows 50 tonnes of plastic, regulators will spot the inconsistency immediately during user research and lose trust in the prototype.

**Why it happens:**
Mock data is typically created in isolation: packaging data was authored for the existing prototype, PRN data is authored for the new feature. Nobody cross-references the two because they live in different files and were created at different times.

**How to avoid:**
- Select 5-8 organisations from the existing `submissions.json` and create PRN obligation data that is proportional to their implied size (compliance schemes get larger obligations, direct producers get smaller ones)
- Document the tonnage assumptions in comments or a data dictionary
- Use the existing `type` field (`compliance-scheme` vs `producer`) to set appropriate tonnage ranges
- Include at least one organisation with obligations fully met, one partially met, one barely started, and one with no evidence at all -- covering all RAG states
- Include at least one compliance scheme and one direct producer in each RAG state

**Warning signs:**
- All organisations having identical tonnage values
- PRN data for organisations that do not exist in `submissions.json`
- Tonnage values that do not vary between compliance schemes and direct producers
- No organisation showing the "obligation met" state (all showing chase-needed)

**Phase to address:**
Mock data creation phase -- must be done carefully with reference to existing data

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcoding RAG thresholds in route handlers | Quick to implement, easy to demo | Cannot adjust thresholds without code changes; different stakeholders may want different thresholds | Acceptable in prototype if thresholds are extracted to a config file (like `sla-config.json`) |
| Calculating PRN status on every page load | No caching complexity | Slow page loads with many organisations; recalculates identical data on navigation | Acceptable in prototype -- session caching like the CH validation pattern can be added later if needed |
| Mixing PRN tasks into `buildTaskList()` | Reuses all existing sorting, filtering, grouping | Couples obligation logic to submission logic; makes both harder to change independently | Never -- use a separate function even if it means duplicating some sorting logic |
| Storing PRN data in `submissions.json` | Single data file, familiar loading pattern | Conflates two different data domains; makes data auditing harder; breaks DATA_AUDIT.md conventions | Never -- separate file is trivial to create and dramatically clearer |
| Using `new Date()` for PRN deadline calculations | No config needed | Demo dates drift; all RAG statuses show same state after a few months | Never for PRN -- use injectable simulated date from the start |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Team config (`team-config.json`) | Forgetting to add `'prn-chase'` to team `taskTypes` arrays | Add to both `compliance-schemes` and `direct-producers` teams; enrolment team should NOT see PRN tasks |
| RBAC filtering (`rbac.js`) | PRN chase tasks not filtered by team because `orgTypeFilter` matching fails on new task type | Ensure PRN chase task objects include `typeLabel` matching scheme/producer distinction so `filterTasksForTeam()` works |
| Search functionality (dashboard route) | Search not finding organisations by PRN status because search only checks `orgName`, `orgId`, and `refNumber` | Either extend search to include obligation status, or accept that PRN tasks appear via org name search only |
| Actioned refs tracking | `v2-actioned-refs` not clearing PRN chase tasks because the composite key format differs | Verify key format matches between task generation, allocation, and actioning |
| Detail page routing | `detailTypes` array in dashboard route missing `'prn-chase'`, causing redirect loop or 404 on task click | Add entry and decide whether PRN tasks redirect to org page (like other types) or to a dedicated PRN detail page |
| `groupTasks()` category logic | The `submissionCategory` assignment only handles `registration` and `packaging-data` task types | PRN chase tasks need their own category logic or they will not appear in `byCategory` sub-groups |
| Management view `getTaskTeam()` | Function only checks existing task types against team config | Must handle `'prn-chase'` type or tasks will return `null` team, breaking the management workload summary |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Showing PRN obligations for all organisations regardless of registration status | Regulators see PRN data for organisations whose registration is still pending -- confusing because unregistered orgs should not have obligations yet | Only show PRN obligation data for organisations with `registrationStatus: 'Accepted'` |
| Using the same "Pending" tag for PRN chase tasks | Regulators cannot distinguish "pending review" from "pending evidence" at a glance | Use a distinct tag: "Chase needed" (orange) or "Evidence outstanding" rather than reusing "Pending" (blue) |
| Placing the PRN section at the bottom of the organisation page | Regulators who are specifically chasing PRN evidence have to scroll past submissions, people, and notes to find it | Place PRN obligations in the sub-navigation as a tab or as the second section after summary info |
| Not showing the deadline date alongside RAG status | Regulators see "at risk" but do not know how much time remains to act | Always show "Evidence due by [date]" next to the RAG indicator |
| Showing percentage-met as the only metric | 40% met sounds bad, but if 8 months remain before the deadline it might be fine | Show both percentage met AND time remaining to give regulators context for the RAG assessment |
| Creating a separate "PRN obligations" top-level dashboard section | Regulators lose context when switching between reviewing submissions and checking PRN status for the same org | Surface PRN status within the existing organisation view, not in a separate top-level section |
| Not differentiating PRN chase tasks visually in the task table | New task type blends in with existing types; regulators do not notice it | Use a distinct task type label and consider a different tag colour to visually separate PRN chase from other task types |

## "Looks Done But Isn't" Checklist

- [ ] **PRN chase tasks in allocation:** Verify self-assign, unassign, and auto-distribute all work with PRN task objects -- test the full assign-then-unassign cycle, not just "does the task appear in the list"
- [ ] **Team filtering:** Verify PRN chase tasks appear only for the correct team (compliance-schemes team sees scheme PRN tasks, direct-producers team sees producer PRN tasks, enrolment team sees neither)
- [ ] **Actioning PRN tasks:** Verify that marking a PRN chase task as "actioned" (contacted org) correctly removes it from the dashboard and does not reappear on page reload
- [ ] **Search:** Verify organisations with PRN obligations appear in dashboard search results when searching by org name
- [ ] **Organisation view counts:** Verify the task count badge on the organisation page tabs includes PRN chase tasks in the correct tab
- [ ] **Management view:** Verify PRN chase tasks appear in the team lead management overview with correct allocated/unallocated counts per team
- [ ] **Mock data coverage:** Verify at least one organisation exists in each RAG state (met, on-track, at-risk, not-met) and both org types (scheme and producer) are represented
- [ ] **Date simulation:** Verify changing the simulated date changes RAG statuses -- not everything stuck at one colour
- [ ] **TYPE_LABELS completeness:** Verify `'prn-chase'` has entries in TYPE_LABELS in `dashboard.js`, `management.js`, and `typeLabels` in `org-tasks-table.njk`
- [ ] **typeOrder completeness:** Verify `'prn-chase'` is in the `typeOrder` array in `org-tasks-table.njk` so tasks render in the correct position

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| RAG status collision | LOW | Rename PRN tag labels, change colour classes, add prefix text -- template-only changes |
| Forcing PRN into submissions.json | MEDIUM | Extract PRN data to separate file, create new loader function, update route handlers -- templates may not need changing if data shape stays similar |
| Timeline/date simulation issues | LOW | Add simulated date config, update RAG calculation to use it -- isolated change in one utility function |
| Scheme vs producer confusion | MEDIUM | Add `obligationType` field to PRN data, update RAG calculation, update templates to show different labels -- touches data + routes + templates |
| Dashboard count inflation | LOW | Add PRN section separator in dashboard template, update `TYPE_LABELS` and `typeOrder` -- template changes only |
| Material detail overwhelming org page | LOW | Wrap detail in `govukDetails` component or move to sub-page -- template refactor only |
| Allocation system failure | MEDIUM | Generate synthetic `refNumber` for PRN tasks or modify `allocationKey()` -- requires testing all allocation flows end-to-end |
| Incoherent mock data | LOW | Cross-reference existing submissions data, adjust tonnage values -- data file editing only |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| RAG status collision | Phase 1: Data model design | PRN status fields use distinct vocabulary from `priority.tier`; no reuse of `overdue`/`approaching`/`on-track` |
| Forcing PRN into submissions | Phase 1: Data model design | Separate `prn-obligations.json` file exists; `buildTaskList()` is not modified |
| Timeline/date issues | Phase 1: Data model design | RAG calculation function accepts injectable date parameter; config file documents simulated date |
| Scheme vs producer confusion | Phase 2: Mock data creation | PRN data includes `obligationType` field; tonnage ranges differ between schemes and producers |
| Incoherent mock data | Phase 2: Mock data creation | PRN org IDs match existing `submissions.json` org IDs; tonnages are proportional to org size |
| Dashboard count inflation | Phase 3: Dashboard integration | PRN tasks render in a distinct section; `TYPE_LABELS` and `typeOrder` updated; stat cards show PRN count separately |
| Material detail overload | Phase 3: Dashboard/org view integration | Organisation page uses progressive disclosure for material breakdown; page height remains reasonable |
| Allocation system failure | Phase 3: Dashboard integration | Self-assign, unassign, auto-distribute tested with PRN chase tasks; allocation keys verified with no `undefined` segments |

## Sources

- Direct analysis of existing codebase: `app/lib/case-management.js` (task pipeline, urgency calculations, deduplication logic), `app/routes/v2/dashboard.js` (grouping, TYPE_LABELS, taskKey format, search, allocation integration), `app/routes/v2/management.js` (team lead view, getTaskTeam function, workload summary), `app/data/sla-config.json` (urgency thresholds and tier vocabulary), `app/data/team-config.json` (team routing, taskTypes arrays, orgTypeFilter)
- `docs/PEPR_REGULATIONS.md` -- Regulations 40-41 (recycling obligations by material category), Part 4 Regulations 42-56 (compliance scheme obligations on behalf of members)
- `docs/PEPR_GUIDANCE.md` -- PRN/PERN obligations section, compliance scheme vs direct producer distinction
- `app/views/v2/includes/org-tasks-table.njk` -- existing task rendering patterns, typeOrder array, status tag HTML patterns
- `app/lib/allocation.js` -- allocation key format (referenced via usage in dashboard.js and management.js)

---
*Pitfalls research for: PRN obligation tracking integration into pEPR case management prototype*
*Researched: 2026-03-10*
