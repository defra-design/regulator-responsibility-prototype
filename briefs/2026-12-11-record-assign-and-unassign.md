---
title: Record assign and unassign on every v4 section
status: agreed
started: 2026-12-11
area: v4 allocation on registration, packaging data and approved people
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Record assign and unassign on every v4 section

## 1. Context and goal

- **Problem and trigger:** Certificates record each assign, unassign and decision with who, date and time. Registration, packaging data and approved people record decisions only. Found again in the v4 allocation assessment, 10 December 2026, by clicking through each section (CA-14, Partial). In triage the user chose "Agree a fix now" (11 December 2026): record assign and unassign on the other three sections like certificates.
- **Who:** In the first release, every regulator in their own nation (all users).
- **User needs:** CWM-24, "to see an audit trail of actions and comments" so that "I take the case history in to consideration in future decisions".
- **Evidence:** CA-14: "Every assignment, unassignment and decision is recorded with the date and time, the user, their role and their regulator, so case allocation activity can be reported on across EA, NRW, SEPA and NIEA" (`app/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements.html`). Assessment: `/assessments/v4-allocation`.
- **Outcomes:** A regulator who opens a registration, packaging data submission or approved people application can see who assigned or unassigned it, to whom, and when.
- **Done looks like:** Assign, Assign to me, bulk assign and Unassign, from the list or the details page, each add one row to the case's history on the three sections, as on certificates. CA-14's assign and unassign part is Met in every section.
- **In scope:** Registration, packaging data and approved people in v4: the list's buttons, bulk assign, and the Assigned to row's links on details pages.
- **Out of scope:** v3 (independent of v4). Certificates (already recorded). A report on allocation activity across regulators (CA-14's purpose, not asked for here).
- **Constraints:** v4 only. The approved people transfer work in `app/routes/v4/cdp-migration.js` is committed (`f6cf01c5`), so nothing holds up the build.
  - `briefs/2026-11-26-case-management-model.md` (Phase 1 done, 14 Dec 2026) puts producer-level allocation behind a flag, off by default, in a later iteration (D1). Until then the producer's other cases still move with the one clicked, so S5 to S8 apply as written. When D1 is built, those rows stop, because nothing moves with the producer. That brief's R02 (nothing decided sits in a work tab) is built for certificates only; S6 here does the same for packaging data. Its slice 3 changed `allocation-layer.js` (`partialAssign`, certificates all users only), so the line numbers below need checking again before the build.
- **Data:** Session only, as on certificates. No mock data changes. Assigned by, assigned to, date and time.
- **Decisions already made:**
  - Fix CA-14 on the three sections, like certificates (user, 11 December 2026).
  - Show assign and unassign in the history on the three sections (user, 11 December 2026). This replaces the 22 October 2026 choice to leave assignment out of registration history (commit `656537ae`, and the comment above `registrationActivity`).
  - Every case that moves with its producer gets its own row: "yes but in theory they will only have one open at a time." (user, 11 December 2026).
  - The user's role and regulator on each record: future release (user, 11 December 2026).
  - "add decision for closing a close, transferring to another regultor" (user, 11 December 2026). A decision that closes a case shows in the history (it does today, so the build proves it on every closing decision), and an approved people transfer gets a new row.
- **Assumptions:**
  - On registration and packaging data the history shows only with the "Showing previous submissions on the current submission" feature flag on, as it does today and as certificates do. The flag is off by default, so on those two sections a viewer turns it on to see the rows. Approved people history always shows. **Assumption**
  - Cases that the sample data starts with someone holding get no made-up assign event. **Assumption**
  - A re-submission that goes to the producer's holder by itself gets no row: nobody acted. **Assumption**
  - Approved people rows do not name the applicant. No organisation has more than one open new application in the data (checked 11 December 2026). **Assumption**

**Clarity:** 9/10. Goal, users, scope and the three open questions are settled; the assumptions above are agreed with the brief.

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Assign cases to a person (Assign, then Confirm), on each section | One row per case: "Assigned to {name} by {name}", date and time | CA-14; certificates |
| S2 | Assign to me from the list | One row per case, to the user | CA-14; `allocation-layer.js:807` |
| S3 | Unassign from the list | One "Unassigned by {name}" row per case that was held; none for a case nobody held | `allocation-layer.js:774` |
| S4 | Assign to me, then Unassign, on a details page | One row each; a reload adds no more | `allocation-layer.js:1063` to `:1081` |
| S5 | Assign or unassign a registration whose producer has other open cases | Each open case that moves gets one row, in its own history: other registrations, and January to June packaging data | User, 11 December 2026; `allocation-layer.js:440`, `cdp-migration.js:724` |
| S6 | The producer also has decided packaging data | No row, and the decided submission stays held by no one | User, 2 December 2026; today `assignFamilies` gives it a holder, so it leaves Completed (checked 11 December 2026: assigning 20 registrations took one decided submission out, 322 to 321) |
| S7 | Two cases of one producer are ticked and given to two people | One row per case, naming who holds it at the end | `allocation-layer.js:440` |
| S8 | July to December packaging data is assigned | One row; registration and January to June do not move | Team decision, 3 November 2026 |
| S9 | A stale or refused click: already held, already unassigned, closed, or another nation's | No row | `allocation-layer.js:753`, `:796`, `:1066` |
| S10 | A decision closes the case: registration granted, refused or cancelled; re-submission accepted or rejected; packaging data accepted or rejected; application accepted or rejected | One row: the decision, who took it, when, and the reason where one is given. No second row to say it is unassigned | User, 11 December 2026; certificates |
| S11 | A re-submission goes to its producer's holder by itself | No row | Assumption |
| S12 | Assign, unassign and a decision inside one minute | Newest first, in the order they happened | Certificates |
| S13 | An original and its re-submissions | The rows show in the one shared history, with no View submission link | `activity.njk`; certificates |
| S14 | A case with a decision in the sample data is assigned to someone | The decision row stays in the history | `cdp-migration.js` `registrationActivity` |
| S15 | The history flag is off, then on | The rows are kept, and show when it is on | Assumption |
| S16 | An approved people application is transferred to another regulator | One row on the organisation's page: the regulator it went to, who transferred it, when, and the reason. The same for an auto accepted application | User, 11 December 2026; today there is no row (checked 11 December 2026) |
| S17 | A transfer is left on its check page, or sent twice | No row, or one row | `cdp-migration.js`, `transfer-organisation-confirm` |

**Gotchas:**

- The layer records only the case that was clicked. The producer's other cases move silently in `save()` and `assignFamilies()`.
- `assignFamilies()` also gives decided submissions a holder (S6). The same line must skip them, or they get a false row.
- Assign events must not go in `historyEntries`: that hides the sample data's decision (S14).
- Reading the allocations also fills in a re-submission's holder. Comparing before and after a read would invent rows (S11).

**Questions for the team:** all answered by the user, 11 December 2026. See Decisions already made.

**Agreed (user, 14 Dec 2026):** the brief, with Option A.

## 3. Approach

- **Existing component or pattern to reuse:** the allocation layer already calls `onAllocate` on every assign and unassign (`app/lib/v4/allocation-layer.js:739`, `:1068`, `:1078`); only certificates pass it. The shared history table already draws an assigned event (`app/views/v4/includes/allocation/activity.njk`).
- **Reuse across journeys or keep isolated:** the recording is shared by every v4 allocation section, certificates included.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A. Record where the assignment is saved | One change in the shared allocation layer. Every way to assign goes through it, so no route can miss one, and cases that move with the producer are covered. Certificates use the same code and must not change. | Yes | **Chosen** (user, 14 Dec 2026) |
| B. Record in each section's own routes | The shared layer does not change. Each section repeats the same code, and the cases that move with the producer still need a change in the layer. | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Registration details, history | Event | Unassigned | Existing: `app/views/v4/includes/allocation/activity.content.md`, `approvedPeopleEvents.unassigned` |
| Packaging data details, history | Event | Unassigned | Existing: the same line |
| Organisation details, history | Transfer event | `[Body]`, then the regulator's name | Placeholder, as the other approved people events there. The name is existing: `transfer-organisation.content.md`, `regulators` |
| Organisation details, history | Transfer reason | Reason: {reason} | Existing, no change: `activity.content.md`, `reason` |
| All three, history | Event | Assigned to {name} | Existing, no change: `activity.content.md`, `assignedTo` |
| All three, history | Who | by {name} | Existing, no change: `activity.content.md`, `by` |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not needed: every word is reused verbatim, or is a placeholder.

## 5. Plan

- **Pages and files that change:**
  - `app/lib/v4/allocation-layer.js`: record once, where an assignment is saved, for every open case that moved; stop giving decided cases a holder (S6).
  - `app/routes/v4/cdp-migration.js`: the three sections keep their events in the session, and their histories show them.
  - `app/views/v4/registration/registration-details.content.md` and `app/views/v4/packaging-data/submission-details.content.md`: one "Unassigned" event line each.
  - `app/views/v4/includes/allocation/activity.content.md`: one line for the transfer event.
  - `tests/lib/v4-action-only-assigned.test.js`: tests for S1, S3, S5, S6, S7, S10 and S11.
  - After the build: the v4 allocation assessment (CA-14, the scenarios, and the transfer and Completed changes of 10 and 11 December 2026).
- **Must not change:** certificates (rows, order and wording), v3, `/v4/explorations/`, who holds which case, any banner, and the history flag's default (off).
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: none. The snapshot covers v3 and v4, but it opens each page in a new session, with nothing assigned and the history flag off, so no new row shows.
  - Pages to open: registration details, packaging data details and organisation details, each after an assign and an unassign; certificate details, to show no change.
  - Scenarios to walk: S1 to S17.

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
