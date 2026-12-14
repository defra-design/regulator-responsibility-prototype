---
title: Opening a closed case to action
status: done
started: 2026-12-09
area: v4 allocation, every workflow (registration, packaging data, approved people, CSoC)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Opening a closed case to action

## 1. Context and goal

- **Problem and trigger:** A decided case is held by no one (`briefs/2026-12-02-action-only-assigned-cases.md`), and only the holder can action a case. So a case that is closed but still has an action, such as cancelling a granted registration or an accepted CSoC, has no clear way to be taken and actioned. While deciding where Assign to me shows on details pages, the user left completed cases off: "leave off completed cases as we need to create a brief around the concept of opening a closed case to action" (user, 9 Dec 2026, in `briefs/2026-12-09-assign-to-me-on-details-pages.md`).
- **Who:** regulators in their own nation (EA, SEPA, NRW, NIEA). First release: everyone, on the v4 all users pages. Future release: only the admin user takes a closed case; a basic user does not (user, 14 Dec 2026, Q2 and Approach Q4).
- **User needs** (chosen by the user, 14 Dec 2026; quoted from `app/docs/caseworking/research/_user-needs.json`):
  - CWM-10: "to be able to assign and unassign work " / "that I can do the work"
  - CWM-25: "to easily view the details of a submission" / "that I have the information I need to accept or cancel it"
  - CWM-24: "to see an audit trail of actions and comments" / "I take the case history in to consideration in future decisions"
- **Evidence:** User, 9, 13 and 14 Dec 2026, below. Regulation 32 of the EPR regulations (`app/docs/shared/guidance/epr-regs.md`): a granted registration can be cancelled. No research or Grey IT spreadsheet covers reopening (Q9).
  - 13 Dec 2026: v4 now follows the case management backend (`briefs/2026-11-26-case-management-model.md`). In the backend a decided case is final: it cannot be assigned, unassigned or actioned, and a cancellation after acceptance is a second case of its own type, which nothing creates yet (`app/docs/cdp-across-journeys/audits/v4-against-production-code.md` R01, R02). The Completed tab will have no Assign actions for anything accepted. User, verbatim: "i think we need to explore how to re-open and cancel a case based on this".
- **Outcomes** (chosen by the user, 14 Dec 2026):
  - A regulator finds a decided case by search, takes it from its details page and cancels it, without the admin user's help.
  - A cancelled registration shows as one case whose final state is Cancelled, with who, the reason and the date, and its submission history shows it was Granted first. The backend may record the cancellation as a separate record; the regulator does not see two cases. User, verbatim (14 Dec 2026): "this is fine on the backend but in reality the user ants to see the granted state is now cancelled. we record the state changes in the submision history. its congusing to show it as granted then cancelled as 2 different cases. so its fine for backend to record as 2 different things, but front end it needs to be clear that the user has cancelled and the final state is cnacelled with a history of it being granted".
  - A regulator never holds a closed case they cannot act on without being told why, and they can always unassign it.
  - User, verbatim: "cancelled only applies to refgiatration and CSoC". Only registration and CSoC have a closed case that can be taken.
- **Done looks like** (chosen by the user, 14 Dec 2026): in v4 all users, search for a granted registration and an accepted certificate, assign each to me, and cancel it. Each then shows as Cancelled, with who, the reason and the date, and its submission history shows the decision and then the cancellation. Completed offers Assign on nothing that cannot be cancelled.
- **In scope:** v4 all users pages, registration and CSoC.
  - Assign to me and Unassign on the details page of a closed case that can be cancelled (built 14 Dec: `82830e13`, `d37bd40b`, `8d7c7ff8`).
  - Registration: only cases that can be cancelled can be taken from Completed, and a held decided registration stays in Completed, as CSoC already does (S7, S12, S13, S21).
  - Registration: S1, a held granted original whose re-submission opens stays held, with a message and Unassign (Q7).
  - Registration: a cancelled registration is one case, final state Cancelled, with Granted then Cancelled in its submission history (Q1, refined 14 Dec 2026).
  - The "cancelled" activity row with its reason, for registration, unless `2026-12-11-record-assign-and-unassign` brings it first (Q4).
- **Out of scope:**
  - CSoC's cancellation record (case management brief D7) and the CSoC Completed rules (built there, `ad9a3798`): that brief owns them.
  - The "taken" activity row: an ordinary assign row, owned by `2026-12-11-record-assign-and-unassign`.
  - Packaging data and approved people: neither can be cancelled once decided (user, 14 Dec 2026). The approved people transfer stopgap (11 Dec decision) is already built (`f6cf01c5`).
  - The admin user and basic user explorations: the all users pages only, as the case management brief.
  - The Reg 32(3) notice and the Reg 32(5) message, for registration and CSoC: the regulator already sends these by email (user, 14 Dec 2026, Approach Q3).
- **Constraints:** v4 only; v3 unchanged. Nothing in `app/lib/state/` or `app/lib/data/` changes, so a v4 cancellation still shows in v3 (`VERSION.md`). No new statuses. Follows the case management backend where it can; taking a decided case to cancel it is ahead of the backend (R01, R02) and goes to the architect with that brief's Q18.
- **Data:** registration originals and re-submissions in `app/data/submissions.json`, with decisions as status overrides in session (`app/lib/state/`); CSoC in `app/data/certificates.json`. Who holds a case: `app/lib/v4/allocation-layer.js` (session). "Can be cancelled": `cancellable()` in `app/routes/v4/cdp-migration.js` (a Granted original with no open re-submission) and Accepted for CSoC. Samples: `R25EP0599503257` (Granted, can be cancelled); `R25EP1011121314` and `R25EP1718192021` (Granted with a Pending re-submission, for S1); CSoC orgId 103030 (Accepted).
- **Decisions already made:** Completed cases show no Assigned to row on details pages until this brief decides otherwise (user, 9 Dec 2026). Changed for certificates and registration: a completed one someone holds shows the row, with no link. Packaging data keeps no row, as an accepted submission cannot be cancelled (user, 11 Dec 2026). As a stopgap, any user can transfer an approved person application to another regulator once it is auto accepted, without taking it first. One that needs manual checks can only be transferred while it is pending, as the checks can be done before accepting. New approved people are released first, and for now are treated as having no other applications, so what a transfer does to a pending delegated person is not covered. The transfer has a check page before it happens, and lands on the approved people list with the existing banner (user, 11 Dec 2026).
  - 14 Dec 2026: the details page of a closed case that can still be cancelled has Assign to me and Unassign in its Assigned to row, as a pending case does. This applies to an accepted certificate and to a granted original registration while it can be cancelled (no open re-submission). Cancelled certificates, refused and cancelled registrations, and re-submissions are unchanged. Packaging data and approved people are not applicable, as neither can be cancelled once decided. User, verbatim: "This is because users will need to search for a submission to then take action if the completed tab is long." and "in effect this is the UI for reopening a case to action". Commits `82830e13`, `d37bd40b`, `8d7c7ff8`. This replaces, for these cases, the 11 Dec rule of a row with no link. It is at odds with the 13 Dec backend evidence above (a decided case cannot be assigned or unassigned): this brief resolves that.
- **Assumptions:** **Assumption:** a held closed case counts in Team workload like any held case (S7, not checked). **Assumption:** the S1 holder keeps the case until they unassign it (Q7 says keep it held; nothing releases it).

**Clarity** (14 Dec 2026):

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓ no research on reopening (Q9)
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From `business-analyst`, 14 Dec 2026. Read from the code only; nothing was walked in the running prototype. "Prototype today" says what the code does now. Lens: IF in flight, LC lifecycle, WHO who and nation, ED edges, DS downstream.

**Complexity: High.** The UI built on 14 Dec and the backend model disagree about a decided case, and Q1 decides about half the scenarios.

| # | Scenario | Expected | Source | Lens | Prototype today |
|---|---|---|---|---|---|
| S1 | A granted original is held for cancelling, then the producer re-submits, so a re-submission is open | It can no longer be cancelled. The holder is told why and has a way out. **Assumption:** the holder keeps it until they unassign it | `cdp-migration.js` `cancellable`; CLAUDE-REFERENCE.md "Domain rules"; user, 14 Dec | IF, LC | **Gap.** The row stays, both links and Cancel go, no message. Unassign only on the list |
| S2 | A holds an accepted certificate or granted registration; B opens it | B sees A's name and the holder message, cannot cancel. B can unassign A in one click, no confirmation | `allocation-layer.js` `registerDetailRoutes`; `briefs/2026-12-09-assign-to-me-on-details-pages.md`; `briefs/2026-12-02-action-only-assigned-cases.md` S4 | IF, WHO | Handled; one-click unassign is a known gap |
| S3 | The case is unassigned or reassigned while the holder is part way through cancelling | Confirm is refused, nothing saved, held reason cleared; the page says who holds it | `briefs/2026-12-02-action-only-assigned-cases.md` S1, S3; `cdp-migration.js` `regMayDecide` | IF | Handled there. **Not checked** for a case taken from Completed (`certificates-of-compliance.js` `canCancel`) |
| S4 | A certificate is held for cancelling; the producer re-submits, or someone else cancels it | No re-submission rule on certificates: cancel stays with the holder. If someone else cancels first, the holder's confirm is refused | `certificates-of-compliance.js` `canCancel`; `csoc-states.model.json` T4 | IF, LC | Handled by the status guard. **Not checked** for two tabs |
| S5 | 31 January passes, or the year rolls over, while a certificate is held | Cancelling an accepted certificate stays allowed after the deadline. The page must not invite a new certificate that cannot follow | `certificates-of-compliance.js` comment "cancelling after the deadline is allowed"; CSA-S-171; Reg 41(2) | IF | **Not checked** on this path |
| S6 | The case is off the Completed tab (registration keeps 12 months, certificates one year) | Found by search, taken from its details page. Search names the holder, no actions | User, 14 Dec; `briefs/2026-11-26-case-management-model.md` R11; CWM-02 | IF, ED | Handled once found. **Not checked** that search reaches every decided case |
| S7 | The case is taken, then never cancelled or released | Stays in Completed, naming the holder, until unassigned: nothing decided sits in a work tab (user, 13 Dec, case management brief Q3). **Not checked** whether it counts in Team workload | `allocation-layer.js` `tabFor`; user, 11 Dec; `briefs/2026-11-26-case-management-model.md` Q3, D2 | IF, DS | CSoC all users: handled, stays in Completed (`ad9a3798`). Registration: still moves to Assigned to me (later iteration there) |
| S8 | The holder cancels it | It is held by no one after. The record flips to Cancelled | `cdp-migration.js` cancel confirm; `certificates-of-compliance.js` cancel confirm; CSA-S-165 | IF, LC | Handled. **Gap against the backend:** one record flips in place; the backend wants a second record (Q1) |
| S9 | A registration is cancelled: obligations, scheme, open packaging data | Producer leaves the register, obligations cancelled; open packaging data stays with its holders; a scheme administrator is told | CLAUDE-REFERENCE.md "Domain rules"; Reg 32(5); PP-12; VAL-S-037 | IF, DS | **Not checked** |
| S10 | Reg 32(3): before cancelling, written notice of the decision, the reasons, and the date it takes effect. That date is no earlier than the appeal time limit (Schedule 11 paragraph 2 or 4) for a cancellation under 32(1) or 32(2)(a), or 5 working days after the notice under 32(2)(b). The notice also gives the right of appeal (Reg 104(1)(b)) and, under 32(1), any offence (Reg 115 or 118). Reg 32(4): no notice when the producer has died | Cancellation is not immediate | `app/docs/shared/guidance/epr-regs.md` lines 486–495 | LC | Out of scope: done by email outside the service (user, 14 Dec, Approach Q3) |
| S11 | A granted original has an Accepted re-submission, which is now the current record | Should the original still be cancellable? | CLAUDE-REFERENCE.md "Domain rules" | IF, LC | **Unclear.** `cancellable` only checks for an open re-submission (Q8) |
| S12 | The list's Completed offers Assign on every decided row; details only on cancellable ones | Refused, Rejected or Cancelled registrations, accepted packaging data and decided applications should not be assignable | VAL-S-071; CSA-S-149, CSA-S-150; `VERSION.md`; `briefs/2026-11-26-case-management-model.md` S8 | LC, ED | CSoC all users: handled, Completed has a checkbox only on Accepted rows (`ad9a3798`). Registration: **Gap**, list POSTs and `bulkPool` take any decided row (Q3) |
| S13 | A stale or typed POST assigns or unassigns a decided case that is not allowed | Refused, nothing changes | `briefs/2026-11-26-case-management-model.md` S7; R02 | IF, ED | CSoC all users: handled for Cancelled (`ad9a3798`). Registration: **Gap** on list POSTs; details routes are guarded |
| S14 | First release, all users | Everyone in their own nation sees Assign to me and Unassign on a case that can be cancelled, then Cancel once held | `briefs/2026-12-09-assign-to-me-on-details-pages.md` | WHO | Handled |
| S15 | Future release, admin user and basic user | Only the admin user takes a closed case. A basic user sees no row. By design | CLAUDE.md "Allocation"; `VERSION.md` | WHO | Handled |
| S16 | Another nation's case, opened by its address, then Assign to me | Not found | R13; `cdp-migration.js` registration find | WHO | Registration handled. CSoC: **Gap**, no nation check on its details routes |
| S17 | Unknown id, or a decided case with no allocation entry | Unknown: not found. No entry: unassigned | `briefs/2026-11-26-case-management-model.md` S20, Q9 | ED | **Gap:** v4 has no not-found view yet |
| S18 | A producer with two or more submissions, one decided one held | Only the clicked case moves | `allocation-layer.js` `save` | IF, ED | Handled for decided rows |
| S19 | A held registration is decided in v3 (shared state) | The v4 holder's Cancel goes as the status moved | `VERSION.md`; `briefs/2026-11-26-case-management-model.md` S29 | IF, DS | Handled |
| S20 | Activity log: taking a decided case, unassigning it, cancelling | A reader can tell "taken to cancel" from ordinary work; the cancellation has a reason on record | CWM-24; CA-14; `briefs/2026-12-11-record-assign-and-unassign.md` S4, S10 | DS | Certificates handled. Registration: **Gap** until that brief is built (Q4) |
| S21 | Completed, search and details for a held closed case | In Completed, as S7. Completed, search and details name the holder. Status stays Granted or Accepted; no new status | User, 11 and 13 Dec; `VERSION.md`; memory "allocation is kept distinct from review status"; `briefs/2026-11-26-case-management-model.md` Q3 | DS, LC | CSoC all users: handled (`ad9a3798`). Registration: in a work tab until its iteration (Q6) |
| S22 | Back link and banner after Assign to me, Unassign and Cancel | Back link to the tab the case is now in; banner once; after Cancel the cancelled state | `allocation-layer.js` `tabFor`; VAL-S-072 | DS | Banner handled. CSoC all users, walked 14 Dec by `?caseId=`: the Back link goes to the last list tab the session saw, Unassigned when there is none, not to Completed. This predates the 14 Dec links |
| S23 | Excel export, Team workload, tab counts, regulator index | Counts move with the case; the export keeps its own shape, no Assigned to column | `briefs/2026-11-26-case-management-model.md` S28 | DS | **Not checked** |
| S24 | Packaging data and approved people | No Assign on a decided case on details. A decided application is only transferred (stopgap) | User, 11 and 14 Dec | LC | Handled on details; the list still offers Assign on Completed (S12) |
| S25 | A granted registration is cancelled; its submission history is read (flag on) | History shows Submitted, then Granted, then Cancelled with who and the reason (C1, user, 14 Dec 2026) | `cdp-migration.js` `registrationActivity`; `app/lib/state/decisions.js` line 69 | DS, LC | **Gap**, walked 14 Dec on `R25EP0599503257`: after the cancel the history shows "Registration submitted" and "Cancelled registration … Reason: Test reason", and "Granted registration by Thomas Ng" is gone. The seeded Granted event is used only when no decision is stored, so the cancel replaces it |

Already covered elsewhere, not repeated: `briefs/2026-11-26-case-management-model.md` S7–S13, S17–S21, S30 (this brief resolves its S8 and S9); `briefs/2026-12-02-action-only-assigned-cases.md`; `briefs/2026-12-09-assign-to-me-on-details-pages.md`; `briefs/2026-12-11-record-assign-and-unassign.md`; catalogue VAL-S-005, VAL-S-037, VAL-S-071 to 074, CSA-S-149, 150, 165, 168, 171.

### Gotchas

- Reopen, as built, is "assign a decided case", which the backend does not allow. There a cancellation after acceptance is a second, already-final record that nothing creates yet (audit R01, R02, both inferred). A holder for a cancellation may not exist at all.
- Two different gates: the list's Completed lets you take any decided case; the details page only one that can be cancelled. Anything else taken from the list sits in Assigned to me with nothing to do.
- S1 is a trap: take a granted registration to cancel, a re-submission opens, and the holder's links and Cancel go with no reason given.
- `cancellable` means "no open re-submission", not "is the current record" (S11).
- A held decided case leaves Completed, so it is no longer where someone looking in Completed expects it.
- CSoC's details routes have no nation or admin check (S16).
- A held decided case counts as an active hold in workload and Assigned to me, which is not the same as awaiting review (S7).
- Reg 32(3): cancellation is not immediate in law; in the prototype it is.
- Allocation is session state; the decision is in `app/lib/state/`, shared with v3. A cancellation record there would change v3: keep it in v4's case management wrapper.
- CSoC is keyed by `orgId`, so a second record per certificate has no identity until case IDs land (T01, T02).

### Questions

1. **How does cancelling fit the backend?** (Blocking.) (A) Keep it as built: take the decided case, the same record flips to Cancelled. (B) Cancel on the decided case's page makes a separate, already-final cancellation record with reason and who; no take, no hold, so Assign to me would go from those pages. (C) Cancel makes a cancellation case held by its creator only while they fill the form. The analyst's likely answer is B (audit R01, R02); B needs an exception to "only the holder can action" (2 Dec).
2. **Who can take and cancel?** First release: everyone in their nation. Future release: admin user only. Confirm this covers cancelling, and that a basic user who accepted a case cannot cancel it.
3. **Which decided cases can be taken?** Only accepted certificates and cancellable granted registrations (as details does), or any decided case (as the list does)? If the first, the list's Completed Assign narrows (S12, S13).
4. **What goes in the activity log?** A row for "taken" and one for "cancelled with reason", or only the cancellation? Wording is the content designer's.
5. **Reg 32(3) (policy):** immediate cancellation, or a notice date and effective date, and the Reg 32(5) message to a scheme administrator?
6. **Should a held closed case look different** on Completed, search or details, or just name the holder, as now?
7. **A re-submission opens while a granted original is held (S1):** release it automatically, keep it held and say why, or leave it as now?
8. **Policy:** can a granted original be cancelled when an Accepted re-submission is the current record (S11)?
9. **Grey IT spreadsheets:** the EA DR tracker and small producer tracker are the only related ones, with no tab summary for reopen or cancel. Not blocking; add a summary if wanted.

### Answers (user, 14 Dec 2026)

- **Q1:** B. Cancelling an accepted certificate or granted registration makes a separate, final cancellation record (who, reason). The decided case stays final.
  - **Refined at Content (user, 14 Dec 2026):** that is the backend. On screen a registration is one case: final state Cancelled, with a history of it being Granted. User, verbatim (14 Dec 2026): "this is fine on the backend but in reality the user ants to see the granted state is now cancelled. we record the state changes in the submision history. its congusing to show it as granted then cancelled as 2 different cases. so its fine for backend to record as 2 different things, but front end it needs to be clear that the user has cancelled and the final state is cnacelled with a history of it being granted".
- **Q3:** only decided cases that can be cancelled: accepted certificates, and granted originals with no open re-submission.
- **Q6:** no. A held closed case shows only the holder's name, as now.
- **Q7:** keep it held and say why, with Unassign.
- **Cancelled cases:** user, verbatim: "if a case has been cancelled, there is no further action and no need to assign".
- **Today's links stay:** Assign to me and Unassign on an accepted certificate or a granted original that can be cancelled. A regulator takes the case, then cancels it, and cancelling makes its own record (Q1). User, verbatim: "keep todays links".
- **Q2:** anyone, once they take it, in the first release: any regulator in the nation can take the case and then cancel it. Only the holder sees Cancel, as now. User, verbatim: "anyone can cancel". In the future release only the admin user takes a closed case, as for all other work, so S15 stands (user, 14 Dec 2026, Approach Q4: "First release only").
- **Q4:** two activity rows: one when someone takes the case, as any assign, and one when it is cancelled, with the reason. Wording is the content designer's: placeholders until then.
- **Q5:** ~~yes, in this brief~~. Replaced at Approach (user, 14 Dec 2026, verbatim): "we dont neeed to do this for csoc or for registration as we already do this my emailing them - not need for further work". The cancel flows stay as they are.
- **Q8:** yes. User, verbatim: "yes the original is the one to cancel. re=submissiona are just data submissions". So `cancellable` stays as it is: an Accepted re-submission does not stop the original being cancelled.
- **Q9:** not asked; not blocking.
- **CSoC keeps two rows** (user, 14 Dec 2026): one case on screen is for registration only. A cancelled certificate still shows as its own row beside the accepted one (case management brief R01, D7).
- **History behind the flag** (user, 14 Dec 2026): "Fine behind the flag". Without `a21-previous-submissions`, a cancelled registration shows Cancelled, who, the date and the reason, and nothing says it was Granted first. The history comes when the flag comes off.

## 3. Approach

Drafted 14 Dec 2026. **Chosen (user, 14 Dec 2026):** 1A, 2A, 4 and 5 as recommended. Option 3 is dropped: no Reg 32 work (see Q5). Basic user: first release only (see Q2).

**Ground since section 2.** `briefs/2026-11-26-case-management-model.md` (agreed, building in a parallel session) is Phase 1, CSoC all users pages only; registration is a later iteration there. Its slice 1 (`24a6eccb`) moved the CSoC case pages to `?caseId=`. Its slice 2 (`ad9a3798`) keeps a held decided certificate in Completed and keeps a Completed checkbox only on Accepted rows. Today's links still work there: walked 14 Dec on `?caseId=K8XNH61H606MY1A80BQ05S4DG0` (orgId 103030): Assign to me, then Rachel Adams, Unassign and Cancel certificate.

**Clash with that brief.** Its S8, S9 and Q1, and the comment in `ad9a3798`, say Assign on an Accepted certificate and a Granted registration goes "when the reopen design lands". This brief's later answer (user, 14 Dec: "keep todays links") makes Assign to me on the details page the reopen design. So that Assign stays, and those lines are stale. The other brief is not edited here without asking.

**Already owned elsewhere: dependencies, not options**

| Part | Where it is decided | State |
|---|---|---|
| CSoC cancellation as its own record (Q1 B) | Case management brief D7, option A: worked out in v4's read layer from `buildCancellationRows` | Slice 4 there, after `2026-12-11-record-assign-and-unassign` |
| Activity rows: taken (an assign row) and cancelled with reason (Q4) | `briefs/2026-12-11-record-assign-and-unassign.md` | Draft. This brief adds only what that one lacks |
| Only cases that can be cancelled can be taken from Completed; stale posts refused (Q3, S12, S13) | Case management brief S7, S8 | CSoC all users done (`ad9a3798`). Registration: later iteration there |
| A held decided case stays in Completed (S7, S21) | Case management brief Q3, D2 | CSoC all users done. Registration: later iteration there |

**Options for what this brief owns**

1. **When the registration part is built**
   - A. Now, in this brief: the Completed rules for registration (as CSoC), S1, the cancellation record and the Reg 32 flow. CSoC parts land through the case management brief's slices. **Recommended:** the 14 Dec links are already on registration, and Q5 put Reg 32 in this brief.
   - B. Design now, build with registration's later iteration: this brief stops at an agreed design for registration.
   - C. This brief builds everything, including CSoC's D7, and the case management brief points here.
2. **A registration cancellation as its own record (Q1 B)**
   - **Superseded at Content (user, 14 Dec 2026, Q1 refined):** on screen there is one case, final state Cancelled, so no second record is shown. This is what the prototype does today; the history shows Granted then Cancelled.
   - A. Read layer, as D7 for CSoC. Cancel still writes Cancelled to the shared state, so v3 sees it as now (`VERSION.md`: "A grant, accept or cancel in v4 shows in v3"). v4 shows the Granted original as it was, plus a Cancelled record with who, reason and date. Nothing in `app/lib/state/` or `app/lib/data/` changes. **Recommended.**
   - B. A stored record in the shape of the 10 `-Cn` rows in `app/data/submissions.json`, kept in v4's session. The shared state is not written, so v3 no longer sees a v4 cancellation.
3. **Dropped (user, 14 Dec 2026, Q5).** The Reg 32(3) and 32(5) cancel flow (registration only; wording all placeholders; no date picker)
   - A. Mirror the CSoC cancel flow: the reason page as now (`cancel-registration.njk`), then a new check page (reason, the date it takes effect, the right of appeal, whether the scheme administrator is told), then a notice preview modelled on `cancel-certificate-email-preview.njk`, then cancelled. **Recommended:** one pattern for both cancel flows, and the reason page does not change.
   - B. Add the extra parts to the one reason page, with no check page.
   - Open either way, for policy: is the effective date worked out from the ground (appeal limit, or 5 working days) or entered? Until it takes effect, does the registration stay Granted with the date shown? No new status either way.
4. **S1: a re-submission opens while a granted original is held (Q7)**
   - One option: extend `app/views/v4/includes/allocation/holder-message.njk` with a variant for "held, but can no longer be cancelled", shown with Unassign. Wording is a placeholder. Not a new include (CLAUDE.md: variants extend the existing macro).
5. **Reuse or isolated.** **Recommended:** v4 only. The "can it be taken" gate is the `takeable` mark in the shared allocation layer (`app/lib/v4/allocation-layer.js`), used by each section that can cancel. v3 is not touched.

## 4. Content

### Reopen and cancel, registration (14 Dec 2026)

Each line is reused word for word from the named file, or is a placeholder. Nothing here is new wording written by Claude. CSoC wording is the case management brief's.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Registration details, a held granted original whose re-submission has opened (S1) | Message in place of the decision buttons | [Placeholder text] | Placeholder: a new variant in `app/views/v4/includes/allocation/holder-message.content.md` |
| Registration details, same case (S1) | Assigned to row: holder and link | Assigned to / Unassign | Existing: `app/views/v4/includes/allocation/assigned-to.content.md` `assignedTo`, `unassign`, unchanged |
| Registration details, a cancelled registration | Submission status row | Cancelled | Existing: the status value, as today |
| Registration details, a cancelled registration | Rows: who, when, why | {verb} by / {verb} date / Reason, with {verb} Cancelled | Existing: `app/views/v4/registration/registration-details.content.md` `submissionDetails.rows` |
| Registration details, a cancelled registration | Browser tab title | {orgName} - Registration submission details - GOV.UK | Existing: `registration-details.content.md` `pageTitle` (C2, user, 14 Dec 2026: "Same as details page") |
| Registration details, the same case, after cancelling | Banner | Registration has been cancelled / {orgName}'s registration has been cancelled / The organisation has been notified by email. | Existing: `registration-details.content.md` `banners.cancel` |
| Registration list, Completed | The case's one row: status tag | Cancelled | Existing: the status value, as today (its colour is keyed in `app/routes/v4/cdp-migration.js` line 119; no words file) |
| Registration list, Completed | Who cancelled it | Actioned by | Existing: `app/views/v4/includes/allocation/table-cells.content.md` `columns.actionedBy` |
| Registration details, Submission history (feature flag only) | Granted event, then the cancelled event with who and the reason | Granted registration / Cancelled registration / by {name} / Reason: {reason} | Existing: `registration-details.content.md` `historyFlag.activityEvents.granted`, `.cancelled`; `app/views/v4/includes/allocation/activity.content.md` `by`, `reason` |

**C1, answered (user, 14 Dec 2026):** one case, so no link between two records. The regulator lands on the registration they cancelled, now Cancelled; its submission history shows it was Granted and is now Cancelled. User, verbatim: "they land on the oriignal which is now cancelled. submission history shows it eas granted and now canclled". The submission history shows only with the `a21-previous-submissions` flag on (open: see Plan).

**Content designer's findings** (14 Dec 2026; for the user to decide, not decisions):

1. The reason row is "Reason" on registration (`registration-details.content.md` line 72) and "Reason for cancellation" on CSoC (`certificate-details.content.md` line 71). "Cancelled by" and "Cancelled date" match.
2. The cancel banner differs from CSoC's: "Registration has been cancelled" / "The organisation has been notified by email." against "{Document} cancelled" / "{Document} has been cancelled and an email sent to the {producer}." The registration title's noun also differs from its other banners, which say "Submission has been…".
3. *(Resolved by C1.)* The cancel route lands on the original's details page (`cdp-migration.js` around line 2876). With the original kept Granted, "Registration has been cancelled" there clashes with the status. The banner belongs on the cancellation record, or the route lands there (Plan).
4. Without the flag, the reason shows only on the cancellation record, not in a history. "Reason: {reason}" in the history differs from CSoC's "Reason" column.
5. *(Moot: no link, C1.)* C1: choose between the shared "View submission from {date} (opens in new tab)" and CSoC's "View submission"; the new-tab words fit only if the link opens a new tab.

### Transfer stopgap, approved people (user, 11 Dec 2026)

Built in `f6cf01c5`.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Transfer check page (new) | Browser tab title | [Heading] - {orgName} - GOV.UK | Placeholder, in the shape of `reject-application-check.content.md` pageTitle |
| Transfer check page | Back link | Back | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | H1 | [Heading] | Placeholder |
| Transfer check page | Row: organisation | Organisation | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | Row: the regulator | [Label] | Placeholder |
| Transfer check page | Row: the reason | [Label] | Placeholder |
| Transfer check page | Change links on the regulator and reason rows | Change | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | Change links' hidden text | [Hidden text] | Placeholder |
| Transfer check page | Button | [Button label] | Placeholder |
| Transfer check page | Link beside the button, to the organisation page | Cancel | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |

## 5. Plan

Registration only, v4. Drafted 14 Dec 2026, for the user to agree. Line numbers checked 14 Dec; check again before building.

**Agreed:** user, 14 Dec 2026, verbatim: "continue", in reply to "Do you agree the reopen brief as written, so I can start the build?"

**Built beyond the letter of the plan, same scenarios:** P3's Unassign link shows for any decided registration someone holds, not only S1, as such a case has no checkbox in Completed after P1 ("never stuck"). P4 also keeps a seeded Queried decision when the case is decided again in the session. `cancellable` moved, unchanged, from inside the routes function to module level, so `regAllocation` can use it.

**Files that change**

| # | Change | Files | Scenarios |
|---|---|---|---|
| P1 | Completed takes only what can be cancelled: a per-workflow `takeable(req, row)` option on `createAllocation`. Registration passes `cancellable()`. It gates the Completed checkbox (a row without it gets an empty cell, as CSoC's `noSelect`), the list POSTs (`knownRows`) and the Completed selection in `bulkPool`. A workflow without the option behaves as now | `app/lib/v4/allocation-layer.js` (`bulkPool` ~606, list POST checks ~779–789), `app/views/v4/includes/allocation/table-cells.njk` `rowLead` (~113), `app/routes/v4/cdp-migration.js` (`regAllocation` ~720) | S12, S13, S24 |
| P2 | A held decided registration stays in Completed, naming its holder, not in a work tab: a per-workflow option, set by registration only. `tabFor` returns Completed for it, so the Back link and banner follow | `app/lib/v4/allocation-layer.js` (tab split ~631–653, `tabFor` ~1221) and `cdp-migration.js` | S7, S21, S22 |
| P3 | S1: a held granted original whose re-submission has opened shows a new holder message variant in place of Cancel, with Unassign in its Assigned to row | `app/views/v4/includes/allocation/holder-message.njk` and `.content.md` (new key, `[Placeholder text]`), `app/views/v4/registration/registration-details.njk`, the registration-details route in `cdp-migration.js` (~2540) | S1 |
| P4 | S25: the history keeps the seeded decision (Granted) when a later decision is stored, so it reads Submitted, Granted, Cancelled. In v4's history builder, not in `app/lib/state/` | `cdp-migration.js` `registrationActivity` (~2651) | S25 |
| P5 | Tests: one for P1 and P2 (what Completed can take; a held decided registration's tab), one for P4 | new `tests/lib/v4-reopen-registration.test.js` | — |
| P6 | Docs | `app/views/v4/VERSION.md` (allocation section, ~179) | — |

**Must not change:** v3; `app/lib/state/` and `app/lib/data/` (a v4 cancellation still shows in v3); CSoC (the case management brief's); packaging data and approved people (no `takeable` or tab option, so they behave as now); the cancel flow and its pages; the details page's Assign to me and Unassign from 14 Dec; every existing word.

**Proof**

- `npm test` green, including the new tests.
- Snapshot `before-reopen-closed-case` → `after-reopen-closed-case`. Expected to change: the registration list's Completed tab pages in each lane, where Refused, Cancelled and re-submission rows lose their checkbox. Nothing else; held and cancelled cases are not in a fresh session, so P2–P4 are walked, not snapshotted.
- `node scripts/check-copy.js` passes; the only new words are the P3 placeholder.
- Walk, with the flag on for S25: Done (search `R25EP0599503257`, Assign to me, Cancel, see Cancelled with who, date and reason, history Submitted, Granted, Cancelled); S1 on `R25EP1011121314` or `R25EP1718192021` (assign before the re-submission is open: **Assumption** that a seeded case can be set up for it, else set by session); S12 and S13 (no checkbox on a Refused row; a typed POST for it changes nothing); S7 (a held Granted original stays in Completed); S22 (Back link).
- Open each changed page and give the user the URLs. `/assessments`: say which v4 registration and v4 allocation children turn stale.

## 6. Verification

14 Dec 2026.

- `npm test`: 37 suites, 811 tests pass, including the new `tests/lib/v4-reopen-registration.test.js` (6 tests: P1 checkbox and typed POST, P2 tab and holder, list Unassign, S25 history through registration's own routes, S1 through registration's own routes).
- Copy check: runs on the staged diff at commit. The only new words are `inset.heldNoAction: "[Placeholder text]"` (section 4).
- Snapshot compare `before-reopen-closed-case` → `after-reopen-closed-case`: 1,540 pages, 1 changed, `/`, whose "latest changes" list gained another session's change record (`v4-record-assign-and-unassign`). Not this build. The crawler does not reach the registration Completed tab, so P1 was walked instead.
- Scenarios walked on http://localhost:3000, curl, fresh session:
  - S12: Completed (large producers, page 1) has 20 rows, 4 with a checkbox, all Granted originals with no open re-submission. Refused, Cancelled, Accepted and Rejected re-submissions, and Granted rows with a Pending re-submission (`R25EP1011121314`, `R25EP1718192021`) have an empty cell. Pass.
  - S13: POST assign-to-me for Refused `R25EP3210987654`: "Select a submission to assign", in no work tab. Pass.
  - Done, S7, S22: `R25EP0599503257` Assign to me: "Submission assigned to you", Rachel Adams with Unassign, Cancel shows. It stays in Completed naming Rachel Adams, no checkbox, in no work tab. Back link `tab=completed` before and after. Cancel with "Test reason": banner "PLATINUM STAIRLIFTS LIMITED's registration has been cancelled", Submission status Cancelled, Cancelled by Rachel Adams, Cancelled date 14 December 2026 at 17:08, Reason Test reason. One Completed row, Cancelled. Pass.
  - S25 (flag on): history reads Cancelled registration by Rachel Adams Reason: Test reason; Assigned to Rachel Adams; Granted registration by Thomas Ng; Registration submitted. Pass.
  - S1: `R25EP1011121314` held by Rachel Adams through the session (the Assumption): the inset shows, with Unassign, no Cancel, no empty button group. Unassign clears it; Completed names Martin Sutherland again. Pass.
  - Unchanged: packaging data Completed, 20 of 20 rows keep a checkbox. Approved people Completed had none before and has none now.
  - Registration list load: 0.14 s for Completed and Unassigned.
- Pre-existing, not changed: a decided registration nobody holds shows the `unassignedAdmin` inset (`[Placeholder text]`) on its details page.
- `/assessments`: v4 registration and v4 allocation were already "changed since last assessed"; this adds to both.
- Commit: this one.
