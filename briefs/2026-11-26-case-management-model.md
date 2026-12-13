---
title: Update v4 to the case management model
status: draft
started: 2026-11-26
area: v4 (registration, packaging data, CSoC, approved people, allocation)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Update v4 to the case management model

## 1. Context and goal

- **Problem and trigger:** (user, 26 Nov 2026, verbatim — saved for later, not yet scoped)
  - lets do 3 with a brief to update the design to reflect the technical solution. most still works form a UI view,  its just the code may need chaanging. all context to brief and we can work througb it in more detail another time
  - ("3" was the option to replace the CLAUDE.md rules with the new model now. Done on 26 Nov 2026: see Decisions already made.)
  - Trigger: the review of v4 against "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md`.
  - Goal (user, 12 Dec 2026, verbatim): "work this audit into the brief as the goal is to ensure the prototype behaves in a way that the back end beheaves around case management"
  - Trigger (12 Dec 2026): the audit "v4 against the production code", `app/docs/cdp-across-journeys/audits/v4-against-production-code.md` (served at `/docs/cdp-across-journeys/audits/v4-against-production-code`). It is a running doc kept in another session: this brief links to its row IDs and does not copy its text.
- **Who:** regulators working on v4 cases in their own nation. In the first release everyone has the same rights (team decision, 3 Nov 2026; the backend checks nothing beyond nation, audit G05). The admin user and basic user split is a future release (audit N05).
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). The four review reports of 26 Nov 2026 (case and task model; allocation and dashboard; notes, decisions and audit; planned work) are summarised below and in the related briefs. [More to add. Mark anything without a source **Assumption**.]
  - The audit "v4 against the production code" (12 Dec 2026), `app/docs/cdp-across-journeys/audits/v4-against-production-code.md`. It checked the front end `waste-packaging-regulators-fe` at `7618fed` and the backend `waste-regulator-case-management` at `54bb02d` (both 11 Dec 2026) against the prototype at `fec6a5f0`. Its limits: nobody ran the front end or the backend; the backend's decision records were not read; nothing in it is signed off; the architect has not confirmed its "What the code answers" section. Rows it marks "(inferred)" are treated as **Assumption** here: R01, R03, R04, R05, R12, R16, N02, N06, G14.
  - How the audit's 61 rows sort for this brief (by ID; the audit holds the detail):
    - **Needs changing**, candidates for In scope: R06 (bulk assign partly succeeds), R13 (another nation's case is not found; a user with no nation), R14 (4,000-character note limit), T01–T07. T01 (rows picked by organisation, not case) and T02 (details page addresses) are tied to R04.
    - **Open question**, for the team, the architect or the backend to decide, not prototype changes until decided: R01–R05, R07–R12, R15–R17, N01–N04, T08–T11.
    - **Future release** and **Design exploration**, candidates for Out of scope: N05–N08.
    - **Met**, must keep working: G01–G25.
  - Note on the list below (12 Dec 2026): the audit found that one row per submission, as built, fits the backend, where each submission is its own case (R04).
  - What the built v4 does that differs from the model (from the review; check each before scoping):
    - Every submission is its own row with its own status. Packaging re-submissions are separate rows keyed `-R1`, and the newest supersedes (`app/lib/v4/packaging-submissions.js`; `briefs/2026-11-11-v4-resubmission-tree-rows.md`, done).
    - Registration and packaging data are allocated by producer; H1 packaging follows registration (`familyKeyOf` / `familyOwners` in `app/lib/v4/allocation-layer.js`; `app/views/v4/VERSION.md`).
    - On CSoC, a cancellation leads to a new certificate, allocated from Unassigned (`app/views/v4/VERSION.md`).
    - One roster for each nation, no teams; nation is derived in `app/lib/v4/regulator-nation.js`.
    - Pages do not stop a user who opens a case by its address (memory `project-allocation-workload-and-decided-cases`).
  - Related briefs, one for each part: `2026-11-26-one-case-with-re-submissions.md`, `2026-11-16-queried-submissions.md`, `2026-11-16-compare-previous-submissions.md`, `2026-11-19-registration-task-list.md`, `2026-11-16-compliance-checks.md`, `2026-11-19-allocation-by-region.md`, `2026-11-12-regulator-index.md`, `2026-11-26-in-review-status.md`, `2026-11-26-attachments.md`, `2026-11-26-caseworker-notifications.md`, `2026-11-26-withdrawn-by-producer.md`, `2026-11-23-tracking-non-submissions-and-comms.md`, `2026-11-26-auto-approve.md`, `2026-12-09-reopen-closed-case.md` (depends on R02), `2026-12-11-record-assign-and-unassign.md` (G09, N07).
- **Outcomes:** (agreed by the user, 13 Dec 2026: "this sounds good")
  - A re-submission arrives in Unassigned, not with the caseworker who held the original (R05).
  - Assigning one case moves only that case, not the producer's other cases (R05).
  - A cancelled certificate shows as its own row beside the accepted one (R01).
  - The Completed tab has no Assign actions. User, verbatim: "the Completed tab has no Assign actions - for anything accepted" (R02).
  - A bulk assign where some cases are already taken assigns the rest and says which failed (R06).
  - Another nation's case is not found, and a user with no nation sees a state of its own (R13).
  - A case note stops at 4,000 characters, with a count and an error (R14).
- **Done looks like:** In v4, a new re-submission sits in Unassigned, assigning a registration leaves the producer's packaging data where it was, Completed shows no Assign on an accepted case, and an accepted certificate that is cancelled shows two rows. **Assumption** until the reopen exploration below settles how the cancellation is made.
- **Reopen and cancel:** with no Assign on a decided case, how someone reopens and cancels an accepted case still has to be explored. User, verbatim: "i think we need to explore how to re-open and cancel a case based on this" (13 Dec 2026). That exploration belongs to `briefs/2026-12-09-reopen-closed-case.md`, which this brief depends on for the cancellation outcome. Backend limits it must fit: a decided case is final, and a cancellation after acceptance is a second case of its own type that nothing creates yet (R01, R02).
- **In scope:** [To scope.] Requirements the user has given so far (26 Nov 2026):
  - A re-submission belongs to the same case as the original submission; every submission stays on record.
  - Assignment is for each case and each task. Registration, packaging data and CSoC are separate cases. H1 packaging links to registration and is assigned automatically to whoever holds the registration case.
  - Roles and teams are set in Entra ID; several teams in a nation.
  - Access to a case outside the user's pool, verbatim: "design it this way in a futrue state when we have lead and caseworker rjles. add to this breif as part of the requirement". So in the future state with lead and caseworker roles, a caseworker sees only the cases in their own pool, as the architect's overview says.
  - From the audit, following the backend (user, 13 Dec 2026): R01 and R02 (a cancellation is its own record; no assign or action on a decided case), R05 (each case assigned on its own; new work arrives Unassigned), R06 (bulk assign partly succeeds), R13 (another nation's case is not found; a user with no nation), R14 (4,000-character note limit). Still to confirm: R03, T01, T02.
  - R07–R11 (oldest first, column sorts, search by part of a name or reference, Assigned to others, one relevant year): v4 keeps them as the design, and each goes to the backend as a request; the prototype does not change for them (user, 13 Dec 2026).
  - The 26 Nov requirements above that clash with the backend (one case with re-submissions, H1 packaging following registration) are on hold as questions for the architect.
- **Out of scope:** T03–T07, a separate small change (user, 13 Dec 2026). N05–N08, future release or design exploration (audit). **Future enhancements** (user, 13 Dec 2026), on hold with the architect: one case with re-submissions (R04), and a re-submission going back to the caseworker who held the original, which v4 does today through producer-level allocation (R05). Following the backend, a re-submission arrives Unassigned. [Others to add.]
- **Constraints:** Granted and Accepted can be cancelled: "regulations say granted and accepted can be cancelled so this is a regaultion requirement, proposal isnt true" (user, 26 Nov 2026). v3 and v4 stay independent; this brief is v4 only. The user expects most of the UI to stay and the code to change. [Others to add.]
- **Data:** no new statuses. Registration (`app/data/submissions.json`), packaging data (`app/lib/v4/packaging-submissions.js`), CSoC (`app/data/certificates.json`) and approved people (`app/lib/data/applications.js`) keep their vocabularies. Who holds what: `app/lib/v4/allocation-layer.js`, where the producer family (`familyKeyOf`, `familyOwners`) is what goes (R05). Nation: `app/lib/v4/regulator-nation.js` (R13). Notes: `app/views/v4/includes/allocation/activity.njk` (R14). How a cancellation after acceptance sits in the data, as its own record: **Assumption**, waits on the reopen exploration.
- **Decisions already made:** (user, 26 Nov 2026)
  - The rule "Every submission is its own row in the UI" in `CLAUDE.md` and `CLAUDE-REFERENCE.md` was replaced with the one case with re-submissions model on 26 Nov 2026. The built v4 pages do not follow it yet; this brief is the work to bring them in line.
  - Open: whether a re-submission keeps its own status (today it has Pending, Queried, Accepted, Rejected), and whether H1 packaging shows as a task on the registration page or only as a link.
  - Case history stays behind the `a21-previous-submissions` flag. The "notified by email" wording stays. No cross-nation view for senior roles.
  - Clashes with the audit (12 Dec 2026). The user's decision (13 Dec 2026): **follow the backend now**. The 26 Nov decisions below are not deleted; they become questions for the architect.
    - "A re-submission belongs to the same case as the original" (26 Nov) against R04: the backend has one case per submission and no way to add a submission to a case. **Now:** one case per submission, as v4 is built.
    - "Granted and Accepted can be cancelled" (26 Nov, regulation) against R01 and R02: in the backend a decided case is final; a cancellation after acceptance is a second case of its own type, which nothing creates yet. **Now:** cancellation stays, because the regulations require it, but it is shown as its own record beside the decided one, and a decided case cannot be assigned or acted on.
    - "H1 packaging is assigned automatically to whoever holds the registration case" (26 Nov) against R05: the backend has no link between cases and no assignment at intake. **Now:** each case is assigned on its own, and new work arrives Unassigned.
  - T03–T07 (small Nunjucks fixes) are a separate small change, not this brief (user, 13 Dec 2026).
- **Assumptions:**

**Clarity:** (13 Dec 2026) Goal and outcomes 0.8 / 0.8 · Users and evidence 0.7 / 0.7 (user need IDs not given) · Scope 0.8 / 0.7 (R03, T01, T02 to confirm) · Data and rules 0.7 / 0.7 (cancellation record is an Assumption) · Done 0.7 / 0.7 (cancellation part waits on the reopen brief).

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

## 3. Approach

- **Existing component or pattern to reuse:**
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| | [H1, label, hint, button, error, column…] | | [Existing: file:line · User, date · Placeholder] |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:** [consistency findings for the user to decide]

## 5. Plan

- **Pages and files that change:**
- **Must not change:**
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare:
  - Pages to open:
  - Scenarios to walk:

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
