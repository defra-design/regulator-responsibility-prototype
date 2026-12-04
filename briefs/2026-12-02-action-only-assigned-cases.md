---
title: View any case, action only your own
status: done
started: 2026-12-02
area: v4, every workflow (registration, packaging data, approved people, CSoC)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# View any case, action only your own

## 1. Context and goal

- **Problem and trigger:** New requirement (user, 2 Dec 2026): "the new requirement is that caseworkers can view other cases but can only make decisions on a record thats assigned to them." And: "All users can only view cases unassigned to them. They can only action a case that is assigned to them." Trigger: a Business Analysis requirement (user, 2 Dec 2026). No requirement ID yet (user, 2 Dec 2026).
- **Who:** every v4 user: admin user and basic user, Environment Agency (both v4 personas). The admin user is included: "Admin can unassign then assign to themselves" (user, 2 Dec 2026).
- **User needs:** [to add, if the BA requirement cites any]
- **Evidence:** BA requirement, given by the user on 2 Dec 2026 (no ID yet). Today's EA Grey IT trackers let a colleague change a row someone else is assessing, which is "prone to human error" (user, 2 Dec 2026). Reverses the team decision of 22 Oct 2026 that anyone who can open a case can decide it ("everything is logged anyway"; `canDecide: true` in `app/lib/v4/allocation-layer.js:510`). The case management alignment (user, 26 Nov 2026) already lists "pool-only access" as a future-state requirement.
- **Outcomes:** A regulator can still open a case someone else holds, or an unassigned one, to read it, but cannot grant, query, refuse, accept, reject or cancel it. Only the person it is assigned to can.
- **Done looks like:** On every v4 detail page, the decision buttons show only when the case is assigned to the signed-in user. Otherwise they are hidden and a message says who it is assigned to, or that it is unassigned (user, 2 Dec 2026).
- **In scope:** v4 registration, packaging data, approved people and CSoC detail pages: the decision actions (grant, query, refuse, cancel, accept, reject).
- **Out of scope:** v3 (v3 and v4 are independent). Basic users' lists and search: they stay as they are, showing only cases the user holds or decided (user, 2 Dec 2026). An Assign to me button on the detail page: not wanted (user chose "buttons hidden + message", 2 Dec 2026). Allocation itself (who can assign) does not change.
- **Constraints:** v4 only. Allocation stays within the regulator's own nation. Producer-level allocation (registration and H1 packaging follow one holder) stays as built.
- **Data:** Allocation state per case (`allocations(req)` in `app/lib/v4/allocation-layer.js`; `cert.allocatedTo` for CSoC). Mock data needs cases assigned to the signed-in user, to someone else, and unassigned, in each action state (Pending, Queried; Granted for cancel).
- **Decisions already made:** This requirement replaces the 22 Oct 2026 decision that anyone who can open a case can decide it (user, 2 Dec 2026). The admin user follows the same rule and takes a case by assigning it to themselves (user, 2 Dec 2026). **Once a case is actioned it is held by no one** (user, 2 Dec 2026): "once a case is complete, allow it to stay in the list of whoever actioned it, but its no longer assigned to them. its just a list of what has been actioned by them. This then means anyone else can then assign it to them and then cancel it if needed. So the completed tab now is driven by the actioned by state." Mock data keeps decided cases held by nobody (user, 2 Dec 2026). Transfer organisation, Nominate and Remove approved person are gated like decisions (user, 2 Dec 2026). The admin's Completed tab lists every decided case, with Assign and search, so someone can take a case to cancel it: "normally the user is cancelling for a reason so understands who needs cancelling and details on how to find it" (user, 2 Dec 2026). Only the decided submission loses its holder; the producer's other open work stays with them (user, 2 Dec 2026). Query is not a final decision: a queried case stays with its holder (user, 2 Dec 2026, confirming the existing team decision). The packaging warning "cannot resubmit until this submission has been actioned" shows to everyone (user, 2 Dec 2026). Only the admin user allocates; basic users never assign themselves work (CLAUDE.md), though the first release gives every role the same functionality, including Assign to me (3 Nov 2026).
- **Assumptions:** "View cases unassigned to them" means cases not assigned to them, read only. **Assumption** (from the user's two sentences together). An unassigned case can't be actioned by anyone until it is assigned. **Assumption** (follows from the rule).

**Clarity (round 1, 2 Dec 2026):**

```
Goal and outcomes   0.85 / 0.8  ✓
Users and evidence  0.7  / 0.7  ✓  BA requirement has no ID yet
Scope               0.8  / 0.7  ✓
Data and rules      0.75 / 0.7  ✓
Done                0.8  / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 2 Dec 2026 (code read, prototype not run). "Today" is what the prototype does now: no v4 decision is gated by who holds the case.

**Complexity:** 4 workflows × 3 holder states (me, someone else, nobody) × action states × 2 personas. About 14 decision routes and 4 detail templates. The hard parts are not the hidden buttons: every decision GET and POST must refuse someone who doesn't hold the case (S1–S3), and Cancel on an already decided case has no clear holder (S12, S13).

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S1 | Case is unassigned or reassigned while someone has a decision page open (grant, query, refuse, cancel, accept, reject); they then press Confirm | POST refused, nothing saved, back to the case page, which says who holds it now or that it is unassigned; any reason typed is dropped | **Assumption** (follows from the rule); status-staleness pattern `app/routes/v4/cdp-migration.js:2325,2332` | Gap: routes check status only (`decidable` `cdp-migration.js:2307`, `pdDecidable` `:2830`, `canAccept`/`canCancel` `certificates-of-compliance.js:199-204`) |
| S2 | Decision reached by typing the URL or posting the form without the button | Same refusal as S1, on GET and POST. Hiding buttons is not the control | User, 2 Dec 2026; route-gate precedent `cdp-migration.js:2507-2510` | Gap for registration, packaging data, CSoC; approved people routes check `canDecide`, but it is always true |
| S3 | CSoC cancel is several steps (cancel, check, confirm) with the reason held in session; the holder changes between steps | Every step re-checks the holder, including the final confirm; refusal clears the held reason | **Assumption** (follows from S1); `certificates-of-compliance.js:328-392` | Gap |
| S4 | Admin takes a case someone else holds | Two steps: Unassign, then Assign to me. In between, nobody can decide it. No one-step "take" | User, 2 Dec 2026; `app/lib/v4/allocation-layer.js:608-654` | Handled on the lists |
| S5 | Admin opens a case a basic user holds, or an unassigned one | Reads it; no decision buttons; message names the holder or says unassigned | User, 2 Dec 2026; `allocation-layer.js:510` | Gap: admin sees all buttons |
| S6 | Basic user opens a case that isn't theirs by URL (their lists and search show only their own) | Reads it; no buttons; message. Lists and search unchanged | User, 2 Dec 2026; `app/views/v4/VERSION.md:94` | Gap |
| S7 | Message in each holder state | Held by someone else: names them. Unassigned: says so. Held by me: no message, buttons shown. Shown whatever the status | User, 2 Dec 2026; existing "Assigned to" `v4/includes/detail-status-block.njk:114`, "Unassigned" `:111` | Gap: registration and packaging details show no holder; CSoC admin shows "Assigned to" only while open; CSoC basic page has none |
| S8 | Queried case | Stays with its holder; only they can act | Team decision (queried stays with holder); `allocation-layer.js:408` | Gap, as S5 |
| S9 | Re-submission or H1 packaging row arrives for a producer someone holds | Arrives assigned to that holder, so only they can decide. If nobody holds the producer, it arrives unassigned with the message | Team decision (producer-level allocation); `allocation-layer.js:335-347` | Allocation handled; gating is the gap |
| S10 | Registration reassigned while someone has that producer's H1 packaging page open (or the reverse) | H1 follows registration, so S1 applies to packaging decisions. H2 unaffected | `cdp-migration.js:689,731,735` | Gating is the gap |
| S11 | Admin reassigns a producer while the holder has a sibling row's decision page open | Whole family moves; S1 applies to every sibling | `allocation-layer.js:350-366` | Gating is the gap |
| S12 | Cancel on a Granted registration or Accepted CSoC | The decision left it held by no one. Someone assigns it to themselves (or the admin assigns it), then only they can cancel. It stays in the decider's Completed tab, which lists what each person actioned | User, 2 Dec 2026 (answer to question 1); team decision (cancel after Granted/Accepted is a regulation requirement) | Gap: Cancel shown to anyone (`registration-details.njk:359-365`, `detail-action-buttons.njk:36-43`) |
| S13 | Mock data: decided cases | Stay held by nobody: once actioned, no one holds a case. Seeded cases a basic user holds today after a decision (6 accepted certificates) lose their holder | User, 2 Dec 2026 (answer to question 2);  `allocation-layer.js:279-301`; `cdp-migration.js:797-801`; `certificates-of-compliance.js:1041-1061` | Gap in mock data |
| S14 | Cancel on a Granted registration with an open re-submission | Unchanged: not offered. Holder check added on top | `cdp-migration.js:2408-2413` | Cancel rule handled |
| S15 | CSoC Cancel returns the case to Unassigned | After confirm, the canceller no longer holds it: success banner shows, then the unassigned message and no buttons | `certificates-of-compliance.js:386-388` | Page state untested |
| S16 | Approved people: one organisation page shows several requests, each with its own holder | Accept and Reject per request only for its holder; the message per request | `cdp-migration.js:3138-3151`; `manage-organisation/organisation-details.njk:314-327` | Structure ready, rule always true |
| S17 | Approved people: Transfer organisation, Nominate, Remove on the organisation page | Gated like decisions: only the person holding the request can use them | User, 2 Dec 2026 (answer to question 3); `cdp-migration.js:3171` | Not checked |
| S18 | Admin's own tabs: Assigned to me vs Assigned to team | Assigned to me: buttons, no message. Assigned to team: read only with the message. Back link unchanged | `allocation-layer.js:893-899` | Detail gating is the gap |
| S19 | Admin unassigns a case in another tab, then returns to the page they had open | Old page still shows buttons; the next click is refused (S1); on reload, the unassigned message | **Assumption** (follows from S1) | Gap |
| S20 | Success banners after a decision | Holder sees the banner as today; a refused attempt never sets a success banner | `cdp-migration.js:2344-2346,3001,3057`; `certificates-of-compliance.js:321-325,388-391` | Handled; check refusals |
| S21 | A v3 user decides a CSoC case a v4 user holds (shared decisions) | Intended; the v4 holder's buttons go because the status moved. v3 not gated | `cdp-migration.js:1707-1708` | Handled |
| S22 | Persona switched mid-flow, or a stale tab from the other persona | Check uses the signed-in user at POST time; a page rendered as one persona and posted as the other is refused | `VERSION.md:87-89`; `allocation-layer.js:501` | Gap |
| S23 | CSoC admin and basic detail pages differ: admin passes no `isMine`; buttons come from status only | One holder rule for both, including the sticky footer variant | `certificates-of-compliance.js:1956-1978,2197-2215`; `v4/includes/detail-body.njk:244` | Gap |
| S24 | CSoC self-organising and preassigned personas exist in code but are not mounted in v4 | Leave them alone | `cdp-migration.js:1712-1714` | Not checked |
| S25 | Another nation's case opened by URL | Nation rules first, unchanged | `VERSION.md:109-117`; team decision (nation pools, 21 Oct 2026) | Not checked |
| S26 | Unknown reference, or a case with no allocation record | Unknown: back to the list as today. No allocation record: treated as unassigned, not an error | `cdp-migration.js:2323-2324`; `allocation-layer.js:502` | Handled |
| S27 | Packaging warning "cannot resubmit until this submission has been actioned" sits inside the decision block | Shows to everyone; only the buttons are hidden | User, 2 Dec 2026 (answer to question 4);  `packaging-data/submission-details.njk:261-276` | Gap |
| S29 | A case is granted, refused, accepted or rejected | The decision leaves it held by no one; it moves to the decider's Completed tab, which lists cases by who actioned them | User, 2 Dec 2026 | Gap: the decider stays the holder; basic user's Completed already lists by who actioned (`allocation-layer.js:459`), admin's does not |
| S30 | Admin wants to cancel a Granted or Accepted case | Finds it in their Completed tab (every decided case) or by search, assigns it to themselves there, then cancels | User, 2 Dec 2026 | Gap: admin's Completed is read only (`VERSION.md:148`) |
| S31 | Registration granted for a producer whose H1 packaging is still pending | Only the granted submission loses its holder; H1 packaging and any later re-submission stay with the producer's holder | User, 2 Dec 2026; `allocation-layer.js:350-366` (save moves the whole family today) | Gap: assignment is per producer, so the decision needs to clear one submission only |
| S32 | Case is queried | Stays with its holder; only a final decision (grant, refuse, accept, reject, cancel) leaves it held by no one | User, 2 Dec 2026; team decision (queried stays with holder) | Handled |
| S28 | Assignment changes are not recorded for registration, packaging data or approved people; a refused attempt leaves no trace | No new recording in this brief. CA-14 stays partial | `allocation-roles-and-requirements.html:143` | Not checked |

**Already covered elsewhere, and will invert:** `VAL-S-044`, `VAL-S-045` (`app/docs/cdp-across-journeys/audits/_v4-allocation-lists-scenarios.json`); `CSA-S-062`, `CSA-S-069` (`app/docs/certificates-of-compliance/audits/_v4-csoc-allocation-scenarios.json`). Requirement CA-13 ("Make a decision on any case … or assigned to someone else", `allocation-roles-and-requirements.html:141-142`) is reversed, and Q21 in `csoc-admin-list-refinement.md:133` reopens.

**Gotchas:**
- Changing `canDecide` in `detailLocals` alone only hides buttons and gates approved people. Registration, packaging data and CSoC decision routes don't read it, so each needs the check.
- The old rule is written in `VERSION.md:94,123`, `CLAUDE-REFERENCE.md:615`, `registration-details.njk:15`, `organisation-details.njk:314` and `allocation-layer.js:506-510`, and in memory. All go stale.
- Packaging accept and reject land on the list, not the case page.
- The admin's Completed tab is read only, so a decided case can't be assigned from the UI, yet the unassign route accepts decided cases (S12).
- The basic user's Completed tab lists cases by who decided them, not who holds them, so someone can see a Granted case there that they can no longer cancel.
- CSoC Accepted and Cancelled cases hide the "Assigned to" row, so the message needs its own place there.

**Questions for the team:**
1. ~~How does anyone Cancel a decided case?~~ Answered: a decision leaves the case held by no one; anyone assigns it to themselves, then cancels (user, 2 Dec 2026).
2. ~~Who holds decided cases in the mock data?~~ Answered: nobody (user, 2 Dec 2026).
3. ~~Are Transfer, Nominate and Remove gated?~~ Answered: yes (user, 2 Dec 2026).
4. ~~Packaging warning for non-holders?~~ Answered: shows to everyone (user, 2 Dec 2026).
9. ~~Where is a decided case found to cancel?~~ Answered: admin's Completed tab (all decided cases) and search (user, 2 Dec 2026).
10. ~~What loses its holder on a decision?~~ Answered: just that submission (user, 2 Dec 2026).
11. ~~Does Query unassign?~~ Answered: no (user, 2 Dec 2026).
5. ~~For an Accepted CSoC, holder or acceptor?~~ Answered: not applicable; once accepted no one holds it, and who actioned it drives Completed (user, 2 Dec 2026).
6. On an approved-people request where a delegated person is held back and the case is held by someone else, which message shows, or both? **Deferred** to stage 4 (user, 2 Dec 2026). Principle: "give clear messaging during these scenarios if unable to action something".
7. ~~Grey IT trackers: can a colleague change a row someone else is assessing?~~ Answered: yes, "because its a spreadsheet so risk is its prone to human error" (user, 2 Dec 2026). Evidence for the requirement: the trackers allow it, and that is the risk this removes.
8. Requirement ID and user needs: none yet (user, 2 Dec 2026).

## 3. Approach

- **Existing component or pattern to reuse:**
  - The v4 allocation layer (`app/lib/v4/allocation-layer.js`), used by every v4 list. `detailLocals` already gives each detail page `isMine`, `allocatedToName` and `canDecide`. Today `canDecide` is always true.
  - The status guard on each decision route: `decidable` (`app/routes/v4/cdp-migration.js:2307`), `pdDecidable` (`:2830`), `canAccept` and `canCancel` (`app/routes/v4/certificates-of-compliance.js:199-204`). If the guard fails, the user is sent back to the case page.
  - The approved people route gate `cannotDecide` (`cdp-migration.js:2507-2510`), which already reads `canDecide`.
  - For the message: `govukInsetText`, as used for the held-back delegated person (`app/views/v4/manage-organisation/organisation-details.njk:297-299`).
  - An empty string in the allocations record already means "deliberately unassigned", and a family holder doesn't fill it back in (`allocation-layer.js:333-347`).
- **Reuse across journeys or keep isolated:** Reuse. One rule for every v4 workflow (user, 2 Dec 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **One holder rule, enforced in the layer.** <br>• `detailLocals.canDecide` becomes "assigned to the signed-in user". <br>• One shared check sits beside each status guard on every decision GET and POST: registration, packaging data, approved people (accept, reject, transfer, nominate, remove) and CSoC (accept, and every cancel step). It reads the holder at the time of the request. <br>• A refused request goes back to the case page with no save. <br>• One shared include shows the message on all four detail pages. <br>• A final decision clears the holder of that submission only (empty string). <br>• The admin's Completed tab gets row selection with Assign and Assign to me. | Yes (user, 2 Dec 2026) |
| B | **Pages only.** Hide the buttons and show the message on the four detail pages, and leave the routes open. Clearing the holder and assigning from Completed stay as in A. | No: a stale page or a typed URL still makes a decision, so S1–S3, S19 and S22 fail, and there is nowhere to give a clear message when that happens | |

**Notes on option A:**
- **Re-submission after a decision.** S31 says a later re-submission goes back to the producer's holder. Today a new row takes its holder from another row of the same producer. If every row of that producer has been decided and cleared, the re-submission arrives unassigned. So the layer keeps a record of each producer's last holder beside the allocations, and a re-submission goes to them (user, 2 Dec 2026).
- **CSoC.** CSoC holds its holder on the certificate (`cert.allocatedTo`), not in the layer's record. So its routes use the same check through their own loader, and accept and cancel clear `allocatedTo`. CSoC cancel already returns the case to Unassigned (S15).
- **Docs and rules that state the old rule are updated in the same change:**
  - `CLAUDE-REFERENCE.md:615`
  - `app/views/v4/VERSION.md:94,123,148`
  - the comments in `registration-details.njk:15` and `organisation-details.njk:314`
  - memory `project-allocation-workload-and-decided-cases`
  - the scenarios VAL-S-044, VAL-S-045, CSA-S-062 and CSA-S-069, whose expected results invert
  - requirement CA-13: its BA wording stays verbatim, with a note that the new requirement replaces it

## 4. Content

Principle (user, 2 Dec 2026): "give clear messaging during these scenarios if unable to action something".

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| v4 registration, packaging data, approved people and CSoC detail pages | Inset text: case assigned to someone else (names them). `<noun>` is the page's own word: application (approved people), submission (registration, packaging data), certificate or statement (CSoC, `docTypeLower`) | This <noun> is assigned to <name>. Only they can action it. | User's wording ("this application is assigned to XX."), polished by `content-designer`, confirmed by the user 3 Dec 2026 |
| Same four pages | Inset text: case unassigned, admin user | This <noun> is unassigned. Assign it to yourself from the Unassigned tab to action it. | User's wording ("this case is unassigned, Assign to yourself to action."), polished by `content-designer`, confirmed by the user 3 Dec 2026 |
| Same four pages | Inset text: case unassigned, basic user (cannot assign): first sentence, then what to do | This <noun> is unassigned. / [Inset text] | First sentence as above; the rest Placeholder (user, 3 Dec 2026) |
| Same four pages (template fragments of the rows above) | Pieces the template joins with the noun and name | This / is assigned to / . Only they can action it. / is unassigned. Assign it to yourself from the Unassigned tab to action it. / is unassigned. | As above |
| Same four pages | Notification banner after a refused decision (the case changed holder, or a typed URL) | [Notification banner text] | Placeholder |
| Approved people organisation page | Message when the request is held by someone else and the delegated person is held back | [Inset text] | Placeholder; which message shows is deferred (question 6) |
| Registration and packaging data detail pages | Holder row key, if the inset reuses existing words | Assigned to | Existing: `app/views/v4/includes/detail-status-block.njk:114` |
| Same | Holder value when nobody holds it | Unassigned | Existing: `app/views/v4/includes/detail-status-block.njk:111` |
| Admin user's Completed tab, every v4 list | Assign button | No new wording: the existing button, built from the tab's caption, reads "Assign selected completed submissions" | Existing: `v4/includes/allocation/submissions-tabs.njk:93` |
| Same | Assign to me button | No new wording: the existing button reads "Assign selected completed submissions to me" | Existing: same macro |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | No wording is removed. Decision buttons are hidden from people who don't hold the case; their text is unchanged |

**Content designer check** (`content-designer`, 2 Dec 2026). Findings for the content designer to decide:
- **Similar messages already in v4:**
  - inset "You must accept or reject the approved person first." (`manage-organisation/organisation-details.njk:297-299`)
  - warning text "[Org name] cannot resubmit until this submission has been actioned." (`packaging-data/submission-details.njk:271-274`)
  - list errors such as "You must unassign a submission before you can assign it to yourself." (`includes/allocation/assign-error-text.njk:11-27`)
  - success banner "This case is now assigned to you." (`includes/detail-body.njk:62-66`)

  So "cannot act" messages already appear as both inset and warning text.
- **Noun per workflow:** pages say "submission" (registration, packaging data), "application" (approved people) and "certificate" (CSoC). "Case" appears on one v4 detail page only. A message saying "this case" would be new wording on the others.
- **One verb:** the brief uses "actioned" and "decided". The UI uses "Actioned by", "Accepted by" and "Cancelled by", and the tab is "Completed". Messages should name the same verb as the button.
- **Refused banner:** no refusal banner exists today. The GOV.UK notification banner has only "success" and the default "important" types, so whether a refused attempt needs a banner, or the inset alone is enough, is open. Note that `registration-details.njk:99` uses type "error", which renders as the default banner.
- **Not hint text only:** the grey "Unassigned" hint (`detail-status-block.njk:111`) is not enough on its own. The holder message belongs in the main content.
- **Existing inconsistency:** "already assigned" ends with a full stop in two workflows and without one in a third (`allocation-workflows.js:28-29,262-263,608-609`).

## 5. Plan

- **Pages and files that change:**
  1. `app/lib/v4/allocation-layer.js`:
     - `detailLocals.canDecide` becomes "assigned to the signed-in user", worked out from the record at the time of the request.
     - New helpers: one checks the holder (used by every decision route); one clears a single submission's holder after a final decision (empty string, no family move).
     - New record of each producer's last holder, so a later re-submission goes back to them (S31, user 2 Dec 2026).
     - The seed stops giving decided cases a holder.
  2. `app/lib/v4/allocation-workflows.js`: the admin user's Completed tab is no longer read only, and offers Assign and Assign to me. The basic user's Completed stays read only, listed by who actioned.
  3. `app/routes/v4/cdp-migration.js`:
     - Registration grant, query, refuse and cancel (GET and POST); packaging data accept, query and reject; approved people accept, reject, transfer, nominate and remove: each adds the holder check beside its status guard. A refused request goes back to the case page with the banner and no save.
     - Final decisions clear that submission's holder. Query does not.
  4. `app/routes/v4/certificates-of-compliance.js`:
     - Admin and basic detail pages get the same holder locals.
     - Accept and every cancel step add the holder check.
     - Accept clears `allocatedTo`. Cancel already returns the case to Unassigned.
     - The seed's accepted certificates lose their holder.
  5. New include `app/views/v4/includes/allocation/holder-message.njk`: the inset (held by someone else, or unassigned) and the refused banner, with the section 4 wording.
  6. Detail templates show the include in place of the buttons when `canDecide` is false:
     - `app/views/v4/registration/registration-details.njk`
     - `app/views/v4/packaging-data/submission-details.njk`, where the "cannot resubmit" warning moves outside the decision block so everyone sees it
     - `app/views/v4/manage-organisation/organisation-details.njk`
     - the CSoC detail (`app/views/v4/includes/detail-body.njk`, `detail-action-buttons.njk`), including the sticky footer
  7. Docs and rules that state the old rule:
     - `CLAUDE-REFERENCE.md:615`
     - `app/views/v4/VERSION.md:94,123,148`
     - the comments in the templates and in `allocation-layer.js:506-510`
     - memory `project-allocation-workload-and-decided-cases`
     - scenarios VAL-S-044, VAL-S-045 (`_v4-allocation-lists-scenarios.json`) and CSA-S-062, CSA-S-069 (`_v4-csoc-allocation-scenarios.json`): expected results updated
     - CA-13 in `allocation-roles-and-requirements.html`: a note that the new requirement replaces it, with the BA wording left verbatim
- **Must not change:**
  - v3, including the shared decisions in `app/lib/state/`. Holders are cleared only in v4's allocation records.
  - Basic users' lists and search.
  - Nation pools.
  - The status rules: which statuses can be granted, queried, refused, accepted, rejected or cancelled.
  - Existing button and page wording.
  - The Unassigned, Assigned to me and Assigned to team tabs.
- **How we check it:**
  - `npm test` passes. Add a test for the layer's holder check and for clearing one submission's holder (family siblings keep theirs).
  - Pages expected to change in the snapshot compare:
    - v4 detail pages (registration, packaging data, approved people organisation pages, CSoC admin and basic) where the signed-in user doesn't hold the case: buttons replaced by the inset
    - every v4 list where the admin's Completed tab gains Assign
    - CSoC list counts and the tabs of the accepted certificates that lose their seeded holder
    - Nothing in v3.
  - Pages to open:
    - for each workflow, a case held by me, by someone else and by nobody, as admin and as basic user
    - the admin's Completed tab on each list
  - Scenarios to walk: S1, S2, S3 (stale page and typed URL, including the CSoC cancel steps), S4, S5, S6, S12, S16, S17, S22, S27, S29, S30, S31, S32.
  - `/assessments`: say which children of v4 allocation, CSoC, registration, packaging data and approved people go stale.

## 6. Verification

Built and checked 2–3 Dec 2026.

- `npm test`: 21 suites, 281 tests pass (6 new in `tests/lib/v4-action-only-assigned.test.js`). Data checks 17 of 17 and journey checks pass.
  - One journey check changed (`scripts/check-v3-journeys.js`): the admin user now assigns the packaging case to themselves before accepting it. Under the new rule an accept on a case someone else holds is refused. Agreed by the user, 3 Dec 2026.
- Copy check: `node scripts/check-copy.js` passes. The Completed tab's Assign buttons reuse the existing wording, built from the tab caption.
- Snapshot compare (`before-action-only-assigned`, from commit c585cd3c in a worktree, against `after-action-only-assigned`): 1142 pages, 47 changed, all in v4, none in v3.
  - As expected: detail pages for registration (11), packaging data (11), approved people organisations (11), and CSoC admin (11) and basic (1), with buttons replaced by the message where the user does not hold the case. The action pages behind those buttons are "not reached" (132) because their links are gone.
  - Not expected: `/v4/explorations/regulator-index/dashboard?persona=basic-user`. Its Completed lists were empty because it found completed work by who holds it. Fixed 3 Dec 2026 (user agreed).
  - Already broken before this change: `/v4/historical-submissions` gives a template error both before and after.
- Scenarios walked (Playwright, running prototype):
  - S1 a stale refuse POST saved nothing.
  - S2 a typed grant URL was refused, with a banner shown once.
  - S3 a typed CSoC cancel URL was refused, and a non-holder's cancel confirm POST saved nothing.
  - S4 Assign to me, then Grant shows.
  - S5 admin user on an unassigned case and on a team case: no buttons, message shown.
  - S6 basic user on their own case and on someone else's.
  - S12 and S30: assign a granted case from Completed, then Cancel shows (registration and CSoC).
  - S16 and S17: approved people team request has no Accept and no Transfer. A non-holder's accept and transfer POSTs were refused.
  - S18 admin user's own case.
  - S27 the packaging warning shows to everyone. A non-holder's packaging accept POST saved nothing.
  - S29 after a grant: held by no one, and the decision is in the decider's Completed. CSoC: a basic user's accept shows in their Completed, with no Cancel afterwards.
  - S31 and S32 are covered by the layer tests.
- Not built:
  - Nominate and Remove are not gated (S17). They are offered on an organisation with no open application, so there is no holder to check. Raised with the user.
  - Gap: a decided case assigned for cancelling but not then cancelled cannot be unassigned, because Completed has no Unassign. Logged as ALC-Q13.
- Requirements: ALC-R01 to ALC-R15 and ALC-Q09 to ALC-Q22 are added to the CDP requirements log (`#allocation-action-only-own`). They are user stories with Given/When/Then acceptance criteria (GOV.UK Service Manual), drafted by a workflow and checked by an adversarial reviewer. CA-13 is marked replaced there and in `allocation-roles-and-requirements.html`, with its BA wording left verbatim. ALC-Q04 is answered.
- Follow-up, 3 Dec 2026 (user's answers):
  - Nominate and Remove stay open to every caseworker: an organisation asks caseworkers to do them, and in future they will be self-service. Not gated.
  - A decided case someone holds (taken to cancel it) is also listed in Assigned to me or Assigned to team, and a basic user's To action, and can be unassigned there. It counts in their workload. Built in `allocation-layer.js` `listLocals` and CSoC's `buildListPageData`.
  - The basic user's exploration dashboard lists completed work by who actioned it, and to-do work by who holds it, decided cases taken to cancel included.
  - The journey check change in `scripts/check-v3-journeys.js` is agreed.
  - Walked (Playwright): registration and CSoC, assign a granted or accepted case from Completed to me, then it is in Assigned to me and still in Completed. Unassign removes it from Assigned to me; it is not in Unassigned, and Cancel no longer shows. The basic user's dashboard Completed lists are filled again.
  - Requirements log: split into existing (ALC-R01, R02) and additional (ALC-R03 to R15) requirements, renumbered to read in order. ALC-Q13, ALC-Q14 and ALC-Q16 are answered.
- `/assessments` children now stale: v4 allocation, v4 CSoC, v4 registration, v4 packaging data, v4 approved people.
- Commits: 879dca40 (build), 98f3c135 (decided case can be unassigned), 2f7afdcf (holder message wording). Closed 4 Dec 2026.
