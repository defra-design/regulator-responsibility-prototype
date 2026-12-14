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
  - The Completed tab has no Assign actions. User, verbatim: "the Completed tab has no Assign actions - for anything accepted" (R02). This covers every Completed row; until the reopen design lands, Assign stays on a Granted registration and an Accepted CSoC so they can still be cancelled (user, 13 Dec 2026).
  - A bulk assign where some cases are already taken assigns the rest and says which failed (R06).
  - Another nation's case is not found, and a user with no nation sees a state of its own (R13).
  - A case note stops at 4,000 characters, with a count and an error (R14).
- **Done looks like:** In v4, a new re-submission sits in Unassigned, assigning a registration leaves the producer's packaging data where it was, Completed shows no Assign except on a Granted registration or an Accepted CSoC (interim), a decided case is never in a work tab, and an accepted certificate that is cancelled shows two rows.
- **Reopen and cancel:** with no Assign on a decided case, how someone reopens and cancels an accepted case still has to be explored. User, verbatim: "i think we need to explore how to re-open and cancel a case based on this" (13 Dec 2026). That exploration belongs to `briefs/2026-12-09-reopen-closed-case.md`, which this brief depends on for the cancellation outcome. Backend limits it must fit: a decided case is final, and a cancellation after acceptance is a second case of its own type that nothing creates yet (R01, R02).
- **In scope:** [To scope.] Requirements the user has given so far (26 Nov 2026):
  - A re-submission belongs to the same case as the original submission; every submission stays on record.
  - Assignment is for each case and each task. Registration, packaging data and CSoC are separate cases. H1 packaging links to registration and is assigned automatically to whoever holds the registration case.
  - Roles and teams are set in Entra ID; several teams in a nation.
  - Access to a case outside the user's pool, verbatim: "design it this way in a futrue state when we have lead and caseworker rjles. add to this breif as part of the requirement". So in the future state with lead and caseworker roles, a caseworker sees only the cases in their own pool, as the architect's overview says.
  - From the audit, following the backend (user, 13 Dec 2026): R01 and R02 (a cancellation is its own record; no assign or action on a decided case), R05 (each case assigned on its own; new work arrives Unassigned), R06 (bulk assign partly succeeds), R13 (another nation's case is not found; a user with no nation), R14 (4,000-character note limit). R03 (follow the backend: the assignee stays on the record after a decision, as history; the case is no longer actively assigned), T01 and T02 (case IDs everywhere) (user, 14 Dec 2026).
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
    - "A re-submission belongs to the same case as the original" (26 Nov) against R04: the backend has one case per submission and no way to add a submission to a case. **Now:** one case per submission, as v4 is built. Refined (user, 14 Dec 2026; Q4): while a case is open, a new file goes into the same case and the case stays open, in registration and packaging data; a re-submission after a decision is a new case for the same submission period. The open-case part is ahead of the backend and goes to it as a request.
    - "Granted and Accepted can be cancelled" (26 Nov, regulation) against R01 and R02: in the backend a decided case is final; a cancellation after acceptance is a second case of its own type, which nothing creates yet. **Now:** cancellation stays, because the regulations require it, but it is shown as its own record beside the decided one, and a decided case cannot be assigned or acted on.
    - "H1 packaging is assigned automatically to whoever holds the registration case" (26 Nov) against R05: the backend has no link between cases and no assignment at intake. **Now:** each case is assigned on its own, and new work arrives Unassigned.
  - T03–T07 (small Nunjucks fixes) are a separate small change, not this brief (user, 13 Dec 2026).
- **Assumptions:**

**Clarity:** (13 Dec 2026) Goal and outcomes 0.8 / 0.8 · Users and evidence 0.7 / 0.7 (user need IDs not given) · Scope 0.8 / 0.7 (R03, T01, T02 to confirm) · Data and rules 0.7 / 0.7 (cancellation record is an Assumption) · Done 0.7 / 0.7 (cancellation part waits on the reopen brief).

## 2. Scenarios

From the `business-analyst` agent, 13 Dec 2026. R, G, N and T IDs are rows in the audit `app/docs/cdp-across-journeys/audits/v4-against-production-code.md`. The audit's "(inferred)" rows (R01, R03, R04, R05) are **Assumption** here, so S1, S10 and S30 may move once the architect confirms. The agent did not run the prototype: "Prototype today" comes from reading the code.

**Complexity:** High. About 5 triggers (a re-submission arrives, a decided case is held, a case is decided after the page loaded, another nation's case, an over-long note) across 4 sections and 2 personas. The hard parts: R02 makes Cancel unreachable, so R01's two rows cannot be walked until the reopen brief decides how a cancellation is made; CSoC is keyed by `orgId`, so a second record per certificate has no identity of its own (R01 depends on T01 and T02); and two open drafts change the same code and data.

| # | Scenario | Expected | Source | Prototype today |
|---|---|---|---|---|
| S1 | A re-submission arrives (registration after a Granted or Refused original; packaging data answering a query; a scheme's other-size submission) for a producer whose earlier case is held, or was held before | It arrives in Unassigned. Nobody is given it. The original's holder and status do not change. | User, 13 Dec 2026; R05 (**Assumption**, inferred) | Gap. A new row takes its producer's holder or last holder (`allocation-layer.js:405-439, 476-490`); packaging takes registration's holder (`cdp-migration.js:783`). |
| S2 | A held Pending or Queried case, registration or packaging data, is superseded or answered by a newer submission (packaging `answeredByResubmission`) | While the case is open, the new file supersedes the old one and the case stays open with its holder; the regulator sees and compares both files (Q4 answer). A Queried case stays with its caseworker (G10). Built in v4 ahead of the backend; a request to the backend and architect for a path that adds a file to an open case (R04; user, 14 Dec 2026). Presenting both files: `2026-11-16-compare-previous-submissions`. | R04, G10; `briefs/2026-11-11-v4-resubmission-tree-rows.md` | Gap. `isActive` is false once answered (`cdp-migration.js:782`), but a held row still goes to a work tab (`allocation-layer.js:591`). |
| S3 | The admin user assigns one case (list Assign, Assign to me, bulk, or a details page) for a producer with other open cases | Only that case moves. Counts, banners and history record only that case. | User, 13 Dec 2026; R05; CWM-04 | Gap. `save()` moves every active sibling and calls `afterSave` (`allocation-layer.js:444-471`; `cdp-migration.js:735`). |
| S4 | The admin user unassigns one case from a producer's set | Only that case goes back to Unassigned. | R05; CWM-08 | Gap, same code as S3 (`allocation-layer.js:768-786`). |
| S5 | Work already assigned under producer-level allocation when the rule goes (sample data, and a session started earlier) | No holder changes because the rule changed. The sample data's starting state is redecided: re-submissions start Unassigned; `seedFamilyHolders` no longer makes the Assigned to me demo rows. Old sessions are not migrated (**Assumption**: a prototype session is disposable). The `last-holders` session key goes. | R05; user, 13 Dec 2026 | Gap. Seeding gives a producer one holder (`allocation-layer.js:372-381`; `cdp-migration.js:730-787`). `seedUnassignedRow` exists (`allocation-layer.js:336`). |
| S6 | A decided case someone already holds when R02 lands, or one taken under the interim exception (S8) to cancel it | Drops to Completed (Q3 answer). No decided case sits in Assigned to me, Assigned to others or To action. **Assumption:** under the interim, whoever takes a Granted or Accepted case reaches Cancel from its details page while the case stays in Completed. | R02; `briefs/2026-12-02-action-only-assigned-cases.md` (3 Dec follow-up) | Gap. A held decided case goes to a work tab (`allocation-layer.js:591`); `VERSION.md:171-180` says this is intended. |
| S7 | A stale or typed POST assigns, assigns to me or unassigns a decided case | Refused for that case, nothing changes. | R02; G04 | Gap. Only details-page routes check `isActive` (`allocation-layer.js:1097`); list POSTs check only that the id exists and is not held (`:731-735, 756, 777-783, 799-808`). |
| S8 | The Completed tab, every section, both personas | No Assign or Assign to me and no checkboxes. Rows still show Actioned by. User, verbatim: "the Completed tab has no Assign actions - for anything accepted". Every Completed row (Q2 answer). Interim, until the reopen design lands: Assign stays on decided cases that can still be cancelled, a Granted registration and an Accepted CSoC, so Cancel keeps working (Q1 answer). **Assumption:** packaging data and approved people have no such exception, as an accepted packaging submission cannot be cancelled. | User, 13 Dec 2026; R02 | Gap. Completed offers Assign (`allocation-workflows.js:160`; `allocation-layer.js:565-567, 1022, 1035`). |
| S9 | Cancel needs a holder, and under S8 nobody can hold a decided case | Interim (Q1 answer): Assign stays on a Granted registration and an Accepted CSoC, so Cancel keeps working and R01's two rows can be made through the real cancel journey. When the reopen design lands, that Assign goes. | R01, R02; `briefs/2026-12-09-reopen-closed-case.md` | Gap. Cancel is gated on holding (`allocation-layer.js:493-497`; `cdp-migration.js:2721`; `certificates-of-compliance.js:312-316`). |
| S10 | A Granted registration or an Accepted CSoC is cancelled after the decision | The decided case keeps its status. A separate cancellation record sits beside it: its own id, status Cancelled, who, when and reason. It starts final, so it is never work. A new certificate after a cancellation arrives Unassigned. | R01 (**Assumption**, inferred); user, 13 Dec 2026; Reg 32 (`epr-regs.md:475-493`); user, 26 Nov 2026; CSA-S-165 | Gap. The decided record flips to Cancelled, one row (`certificates-of-compliance.js:1257-1264`; `coc-utils.js:671-712`). |
| S11 | Where the cancellation record shows, and whether it counts as work | In Completed, tagged Cancelled, with Actioned by. Never in Unassigned or the work tabs; adds nothing to Team workload. The decided case beside it keeps its status and no Assign. **Assumption** (from R01's "starts as Cancelled"). | R01 | Not checked. Workload counts Accepted and Cancelled as one column (`allocation-workflows.js:463-466`). |
| S12 | CSoC: an organisation has an accepted certificate and a cancellation record | Each has its own id. Ticking, assigning, details addresses and notes act on one record, not the organisation. Depends on T01 and T02. | R01; T01; T02 | Gap. CSoC is keyed by `orgId` (`certificates-of-compliance.js:123, 307, 2043`). Registration and packaging use `refNumber`; approved people use `id`. |
| S13 | Registration: the sample data has Cancelled originals | Each becomes a Granted original plus a separate cancellation record (Q10 answer). | R01; `CLAUDE-REFERENCE.md` statuses; brief Data (no new statuses) | Not checked. `familyKeyOf` treats Cancelled as no producer (`cdp-migration.js:727`); VAL-S-037. |
| S14 | Assign or Assign to me with several ticked cases: some held by someone else, some by the user, some free | The free ones are assigned. A success message and a failure message show together; the failure names which cases failed and why (held by someone else, already yours, decided since the page loaded, not found). All failed: only the failure. | R06; CWM-07; G06 | Gap. Assign refuses all if any is held (`allocation-layer.js:756-760`); Assign to me refuses all with one reason (`:799-808`); Unassign skips silently (`:777-783`). |
| S15 | Bulk assign review and Confirm: another admin took some cases after the review loaded | As built, the review shows the shortfall and Confirm needs repeating. R06 adds the per-case reasons. **Assumption:** bulk keeps its own shortfall wording. | R06; VAL-S-025 | Partly handled (`allocation-layer.js:877-894, 1036-1044`); failed cases not named. |
| S16 | Two regulators act on the same case (assign, unassign or decide) | The second gets the per-case failure (S14). A decision is checked again before saving (G04). Allocation is per browser session, so walk it with two tabs on one session. | G04; `v4-allocation-refinement.md` Q14 | Not checked. |
| S17 | Another nation's case opened by its address: registration or packaging details, their history pages, and the note POST | Not found, exactly like an unknown case. The page says nothing about the case. The note POST saves nothing. | R13; G16; user, 13 Dec 2026 | Gap. No nation check on `registrationCase`, `packagingCase` or the note POST (`cdp-migration.js:2458-2460, 3502-3504, 2621-2635`). |
| S18 | Another nation's case on CSoC details, and its accept and cancel steps | Not found, as S17. | R13 | Gap. CSoC details find by `orgId` with no nation check (`certificates-of-compliance.js:305-318, 2034-2050`). |
| S19 | Approved people: another nation's organisation or request opened by address | Not found, as S17. | R13 | Partly handled. Redirects to the index (`cdp-migration.js:2990, 3802`). |
| S20 | An unknown reference, or an id that never existed | The same state as another nation's case, so the page does not reveal which (user, 14 Dec 2026; Q9). | R13 | Gap. Redirects to the list (`cdp-migration.js:2519-2520`; `certificates-of-compliance.js:308`). v4 has no not-found view; v3's must not be reused. |
| S21 | A user with no nation | A state of its own, not the not-found state. No list, count, search, assignment or details opens. Reached for testing with a "no nation" persona in the user switcher (user, 14 Dec 2026; Q8). | R13; user, 13 Dec 2026 | Gap. The nation is a constant, England (`regulator-nation.js:34, 47`); personas carry no region. |
| S22 | A producer's address moves to another nation while a regulator holds its case | **Assumption:** the case keeps the nation it arrived with, because the backend sets nation at intake and cannot change it. The held case does not vanish from the holder's list. | R13, R16; `v4-allocation-refinement.md` Q11 | Not checked. v4 derives nation live from organisation data (`regulator-nation.js:32-43`); the data is static. |
| S23 | A note over 4,000 characters | Nothing saved. An error and a character count show at the field, and the same error in the error summary. The typed text is kept. | R14; CWM-24 | Gap. Only the empty check exists (`cdp-migration.js:2627`); the redirect drops the text; plain textarea (`activity.njk:45-54`). |
| S24 | A note of exactly 4,000 and of 4,001, with line breaks and leading or trailing spaces | 4,000 saves, 4,001 is refused. A line break counts once. Counted after trimming, as the save trims. **Assumption:** the backend counts the same way (Q11). | R14 | Not checked. The route trims before saving (`cdp-migration.js:2624`). |
| S25 | Every route that takes a note: registration, packaging data, approved people, CSoC all users, CSoC basic user | One limit and one behaviour on every route, through the shared `activity.njk`. The organisation view exploration is out of scope. | R14; G20 | Gap. Each route validates for itself; none has a limit (`cdp-migration.js:2642-2643, 3910`; `certificates-of-compliance.js:2107, 2387`). |
| S26 | A note on a decided case, and on a case the user does not hold | Still allowed, with the same limit. Another nation's case: S17. | G20; R14 | Handled. |
| S27 | A queried case; approved people (one row per application); CSoC (a cancellation leads to a new Unassigned certificate) | Unchanged by this brief. | G10; `VERSION.md:307-363`; CSA-S-165 | Handled. |
| S28 | Team workload, tab counts, search (Assigned to), Download report, the regulator index, the details back link | All count per case after S3, S4 and S8. Re-submissions count as Unassigned. Search keeps Assigned to and no actions. The export keeps its own row shape. | R05, R02; `VERSION.md:165-185` | Not checked. Anything counting by producer (`allocation-layer.js:507-527`) changes; `tabFor` (`:1119-1125`) needs a decided-row check. |
| S29 | A case decided or cancelled in v3 through shared decisions (`app/lib/state/`) while a v4 user holds it | Unchanged. The v4 holder's buttons go because the status moved. Who decided may differ from who holds (R03). v3 sees no new record shape (Q12). | `VERSION.md:89-96`; R03 | Handled for the decision. Cancellation record shape in shared state is open. |
| S30 | A case is decided | The assignee stays on the record as history, and the case is no longer actively assigned: it sits in Completed, not a work tab (Q5 answer, S6). Actioned by follows the backend, from the assignee. Gotcha: a case decided in v3 or auto-approved may name someone who did not decide. | R03 (inferred); user, 14 Dec 2026 | Gap if confirmed. v4 releases the holder on a decision (`allocation-layer.js:476-490`). |
| S31 | Rows picked by case (Q6 answer) | The ticked value is a case id in every section. Registration, packaging and approved people already send a case id under the name `selected-orgs`, so only the name and tab ids change; CSoC changes from `orgId`. | T01; user, 14 Dec 2026 | Not checked. |
| S32 | Details addresses by case (Q7 answer) | Every link to a details page still works: lists, search, history, back links, notes. Old `?orgId=` and `?ref=` addresses resolve or redirect. Overlaps with `2026-12-13-production-data-shape` (IDs). | T02; user, 14 Dec 2026 | Not checked. |

**Already covered elsewhere** (the agent matched catalogue IDs by position: confirm each before editing; change the catalogue JSON and regenerate, never the generated pages):
- `_v4-allocation-lists-scenarios.json`: VAL-S-034, 035, 036, 059 (producer-level rule) and VAL-S-005, 071 (Completed assign) invert. VAL-S-037 and 074: re-check. VAL-S-022, 023, 062, 030, 033: extend for S14 and S15.
- `_v4-csoc-allocation-scenarios.json`: CSA-S-062, 069 re-check; CSA-S-165 kept.
- `briefs/2026-12-02-action-only-assigned-cases.md` S9–S12, S29–S32 and its 3 Dec follow-up invert. Requirements log ALC-R13, REG-01, REG-02, PKG-01 invert. `v4-allocation-refinement.md` Q1, Q6, Q7, Q8 answered by this brief; Q11, Q12 stay open.

**Gotchas:**
- **Cancel becomes unreachable (S9).** The brief's Done ("two rows") cannot be walked without seeded cancellation records or the reopen design, and the reopen brief has no Scenarios or Approach yet.
- **Two earlier decisions invert:** 3 Dec (a held decided case sits in the work tabs and can be unassigned) and 11 Dec (Assigned to row on a held decided case). `VERSION.md:171-180` still states them.
- **R02 covers unassign too.** The Unassign path on held decided cases (`allocation-layer.js:777-783`) goes.
- **Hiding the buttons is not the control.** List POSTs do not check `isActive` (S7).
- **CSoC two rows is not yet true.** `coc-utils.js:687-688` makes a cancelled row only when a replacement exists, and `orgId` keying gives a cancellation record no id.
- **R06 has three entry points** with three behaviours today; one reasons list is needed.
- **R13 is uneven** across sections, and v4 has no not-found view.
- **No nation cannot be shown today:** the nation is a constant.
- **R14 line breaks:** a browser sends two characters, a character count counts one. The error redirect drops the typed text.
- **Docs and rules that state the old rule go stale:** `CLAUDE-REFERENCE.md:607` ("a later re-submission goes back to the producer's last holder"), `VERSION.md:171-180` and `:234-241`, comments in `allocation-layer.js:214-228`, the `afterSave` and `familyOwners` wiring, memory on producer-level allocation.
- **Tests encode the old rule:** `tests/lib/v4-action-only-assigned.test.js`. Change them only with the user's agreement.
- **Overlap with two open drafts:**
  - `2026-12-11-record-assign-and-unassign`: its S5–S8, S11 and first three gotchas depend on the family moves in `save()`; its Option A edits the same `save()`.
  - `2026-12-13-production-data-shape`: renames fields this code reads (`refNumber`, `registrationStatus`, `packagingStatus`, `orgId`, `SubmissionPeriod`, `answeredByResubmission`, `allocatedTo`). Its proof is "no page changed", which this brief breaks on purpose. R01's cancellation record is production's cancelled-after-acceptance shape, which that brief would define.
  - The agent's suggested order (the user decides, Q13): remove the family code (R05, R02) first; then the data-shape rename with its clean snapshot compare; then the 11 Dec recording; then R01's cancellation record in the new shape.

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]
1. **User, blocking.** R02 makes Cancel unreachable (S9). Until the reopen brief decides how a cancellation is made, are the two rows shown with seeded cancellation records, or does that part wait? **Answer (user, 13 Dec 2026):** keep Assign until then. Assign stays on decided cases that can still be cancelled, so Cancel keeps working, and it goes when the reopen design lands.
2. **User.** "for anything accepted": only Granted and Accepted rows, or every Completed row (Refused, Rejected, Cancelled too)? (S8) **Answer (user, 13 Dec 2026):** every Completed row. Until the reopen design lands, the exception in answer 1 applies.
3. **User.** A decided case someone already holds when R02 lands: drop to Completed, or stay in the work tabs with no action? (S6) **Answer (user, 13 Dec 2026):** drop to Completed. Nothing decided sits in a work tab.
4. **User, BA.** A held Pending or Queried case superseded by a re-submission: release it, or keep it open as the backend does? (S2) **Answer (user, 14 Dec 2026, verbatim):** "I think a new submission file superceeds the previous submission file but the case stays open? only quesiotn is we need to be able to see both the old file current file to compare, so we need a way of presenting the re-submissions. It could also be a case is completed, then a resubmission happens. I think this is semantics for a user they re-submitr their data but in the system its a new case for the same submission period, son the user needs to see bhoth bits of information but they are different cses. a qwueried submission howebver is the same open case with an updated file upload so we do need tod both fils and compare" Read as: while a case is open, a new file supersedes the old file and the case stays open, and the regulator needs to see and compare both files; a re-submission after a case is completed is a new case for the same submission period, and the regulator needs to see both cases' information. **Clash with the backend** (R04): no endpoint adds a file to a case and case data cannot change after intake, so a queried case taking an updated file is a backend request. **Confirmed (user, 14 Dec 2026):** build it in v4 and send it to the backend and architect as a request. It applies to registration and packaging data. How both files, and both cases after a completed case is re-submitted, are presented belongs to `briefs/2026-11-16-compare-previous-submissions.md`; this brief only keeps both files and both cases, linked by submission period.
5. **User (R03).** After a decision, does the holder stay, as the backend does, and is Actioned by the assignee or the decider? (S30) **Answer (user, 14 Dec 2026, verbatim):** "Follow the backend - the audit trail is useful to see who it was assigned to, but it is no longer actively assigned".
6. **User (T01).** Rows picked by case id in every section? (S31) **Answer (user, 14 Dec 2026):** case IDs everywhere.
7. **User (T02).** Change details page addresses now, or later? (S32) **Answer (user, 14 Dec 2026):** now, with T01.
8. **User and designer.** How does a tester reach "a user with no nation": a persona, a flag or a query? (S21) **Answer (user, 14 Dec 2026):** a "no nation" persona in the prototype's user switcher.
9. **User.** Does an unknown reference get the same not-found state as another nation's case? (S20) **Answer (user, 14 Dec 2026):** yes, one not-found state for both.
10. **User.** Do the sample Cancelled registration originals become a Granted original plus a cancellation record? (S13) **Answer (user, 14 Dec 2026):** yes, split them.
11. **Backend or architect.** How is the 4,000 limit counted (characters or bytes, line breaks)? What creates the cancelled-after-acceptance case (R01)? (S24, S10)
12. **User and BA.** What shape does a cancellation record take in shared decisions (`app/lib/state/`) so v3 is unaffected? Ties to the data-shape brief. (S29) **Moved to Approach (14 Dec 2026):** `2026-12-13-production-data-shape` is done (c7ac8f0a), so the record goes in its case management wrapper; how is a build choice.
13. **User.** Build order of this brief against the 11 Dec and 13 Dec drafts (see Gotchas). **Answer (user, 13 Dec 2026):** the analyst's order: this brief's family removal (R05) and Completed changes (R02) first; then `2026-12-13-production-data-shape` (done 14 Dec 2026, c7ac8f0a); then `2026-12-11-record-assign-and-unassign`; then R01's cancellation record in the new data shape.
14. **Content designer** (not a user decision): wording for the partial-success and failure messages, the character count, the over-limit error, the not-found state and the no-nation state.
15. **Evidence.** The EA allocation trackers (`app/assets/spreadsheets/Grey IT spreadsheets/EA/26_02_18_2026 DR Tracker blank - Allocations.xlsx`, `26_02_05_New 2026 Small producer tracker - Allocations.xlsx`) look, from memory `reference-ea-dr-tracker-allocations`, like one row per submission with its own assessor and date of allocation, which supports one case per submission. Not opened in this run; confirm before the brief relies on it.

## 3. Approach

From a Plan agent's read of the code (14 Dec 2026). Line numbers are from that read; check them again before building.

- **Existing component or pattern to reuse:** `govukCharacterCount` for the note limit (`activity.njk:44-53`); the list messages include, which already shows success and error together (`list-messages.njk:21, 58`), for bulk assign; the address alias middleware (`app/routes/v4/index.js:48-56`) for redirects from old addresses; `buildCancellationRows` (`coc-utils.js:671-712`) for the cancellation record. v4 has no not-found page, and the components package has none: a new v4 template extending `layouts/v4.njk`, with placeholder wording. v3's error pages are not reused.
- **Reuse across journeys or keep isolated:** v4 only, shared across CSoC, registration, packaging data and approved people. Nothing in `app/lib/state/` or `app/lib/data/` changes, so v3 is not affected.

| # | Decision | Options | Chosen |
|---|---|---|---|
| D1 | Producer-level allocation (R05) | A delete it; B drop only the config; C keep it behind a flag | **C, keep behind a flag, off by default** (user, 14 Dec 2026), so it can come back as the future enhancement. With the flag off, whether the admin user's Assigned to me keeps registration and packaging sample rows (seeded per case) is open for the plan. The 5 tests that check producer-level allocation (`tests/lib/v4-action-only-assigned.test.js`) run with the flag on, or change with the user's agreement. |
| D2 | Assignee after a decision (R03) | A the allocation keeps active holders only, history from `actionedBy` and `reviewedBy`; B a v4 key keeps the last assignee | **A** (recommended). The shared release (`app/lib/state/certificates.js:116-124`, also called by v3) would remove a kept holder anyway. Nothing decided sits in a work tab; Completed has no Assign except Granted and Accepted (Q1). |
| D3 | Not found (R13, S17-S20) | A lookups return nothing for another nation, and one helper renders a v4 not-found page; B middleware that parses ids | **A** (recommended). CSoC is already filtered by nation; only its redirect changes. |
| D4 | No nation (S21) | A a session flag set by `?persona=no-nation`, checked first; B a nation per user inside the pool check | **A** (recommended). There is no user switcher: personas are `?persona=` links on the index (`app/views/index.njk:363-364`), and the page address resets the persona (`allocation-layer.js:137-145`). |
| D5 | Case IDs (T01, T02) | A translate at the edge: checkboxes and addresses carry the case id, everything inside stays keyed as now; B re-key the v4 allocation; C production paths | **A, with the production case id (ULID) in every section** (user, 14 Dec 2026). Old addresses redirect. Most v4 details addresses change in the snapshot. |
| D6 | New file on an open case (S2) | A one row per open case, the newest file shown, the older file linked; B two rows with the holder copied | **A** (recommended). The case keeps its status: a Queried case stays Queried (user, 14 Dec 2026). Registration has no sample of this (every re-submission follows a decision), so the second file is modelled on the case. Packaging samples: `R26EP7845704704`, `R25EP7071727374`. |
| D7 | Cancellation record (R01, S13) | A worked out in v4's read layer, no stored change; B a new wrapper in `submissions.json` | **A** (recommended). v3 keeps reading the `-Cn` records as Cancelled. |

**Build slices** (each its own commit): 1. D1, D2 and the Completed rules (R02, S7). 2. D5. 3. D6. 4. D3, D4, R06 and R14, once section 4 has their wording. 5. D7, after `2026-12-11-record-assign-and-unassign`.

**Found in the code:** R03 on CSoC needs D5 first, because a new certificate after a cancellation has the same orgId. S13's producers have three rows each (a `-Cn` record beside a later submission); `-C2` and `-C5` are Not submitted.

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
