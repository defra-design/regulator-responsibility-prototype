# v4 certificates admin user list: refinement pack

<!-- date: 2026-11-13 -->

<!-- description: What the prototype covers for the v4 certificates and statements of compliance admin user list in the first release, what is still open, and the questions for the refinement session. -->

| | |
|---|---|
| Status | Prepared 11 November 2026, updated 13 November 2026. Not yet refined. |
| Readiness | Ready to discuss. Not ready for development until the team answers the medium-severity questions (Q1 to Q3, Q6, Q7). |
| Session | [Date and time], 60 minutes: items 1 and 2. Items 3 and 4 need a second session, or can be parked. |
| In the room | Business: product manager and business analyst. Development: developer. Test: tester. Also: interaction designer and content designer. |
| Requirements as of | 13 November 2026 ([allocation roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#requirements), CA-01 to CA-14, one role) |
| See it | [/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user) |

Tags: `grounded` = a source shows it · `team-stated` = someone said it, with the date · `assumption` = not yet evidenced · `prototype-only` = only the prototype shows it, to confirm.

## What this is

The first-release list where a regulator sees every certificate and statement of compliance in their own nation, split by who holds the work, and assigns, takes or releases it. In the first release everyone in a regulator team has the same role (`team-stated`, 3 November 2026; the 13 November requirements have one role). The basic user's list and the allocation panel (`?view=future`) are a future release and are not covered here.

User needs ([needs log](/docs/caseworking/research/regulator-user-needs)), `grounded`:

- CWM-16: "to see which submissions are assigned or unassigned" so "that I can track ongoing work and allocate new work"
- CWM-04: "to asign submissions to myself or others" so "work is prioritised and tracked and done by the right caseworkers with the relevant experience"
- CWM-07: "to assign a number of submissions at once across my team" so "I can assign large numbers of submissions easily"
- CWM-08: "to unassign submissions from caseworkers and myself" so "that I can re-assign them if needed"
- CWM-21: "to see what's assigned to me" so "that I can work on it"
- CWM-23: "to see submissions I've completed" so "I can return to them if needed"
- CWM-13: "to see the oldest submissions first" so "that I work on them in the right order"
- CWM-15: "to see the workload across the team" so "work is distributed evenly and nothing is missed"

## Ready for development at a glance

Each line says where the evidence is and how old it is. The evidence lives there; this pack does not repeat it.

| Goal | Status | Evidence |
|---|---|---|
| Requirements present and met | All 14 met for certificates. Submission history and case notes (CA-03, CA-14) show only with the Submission history feature flag on: Q24 | [Allocation roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#requirements), 13 November 2026 |
| Empty, error and edge cases | 155 scenarios, 126 work, 29 gaps (7 medium, none high). The medium ones are the questions in items 1 and 2 | [Allocation prototype gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#gaps), tested 13 November 2026 |
| Data states | Every status, holder and producer type checked. 6 combinations have no example record, and the empty Completed tab cannot be shown | [Data states](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-data-states), 13 November 2026 |
| Assets for this conversation | This pack, the [sitemap](/docs/certificates-of-compliance/audits/allocation-sitemap-csoc) and the [user flows](/docs/certificates-of-compliance/flows/allocation-user-flows-csoc), captured 13 November 2026 | — |
| Accessibility | Partly. Last tested 2 November 2026, before the list changed. Not re-run | [Archived build readiness](/docs/certificates-of-compliance/archive/allocation-build-readiness-csoc) |
| Users, data, security, operations, success | Not covered by the prototype: Q14 to Q19 | Open questions below |

## Since the last pack

- **Requirements were replaced on 13 November 2026.** Business analysis sent CA-01 to CA-14, for one role. Every ID below is from that set. The 11 November TL and CW IDs, and the 6 July ones, mean something else.
- **The scenarios were re-tested on 13 November 2026**, after the list changed: oldest first with 20 rows a page, green Accepted tags, Actioned by on Completed, 1280-pixel pages behind a flag. Data states, refinement questions and wording were added as scenarios.
- **Build readiness is archived.** Its verdict now sits at the top of the [prototype gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#summary).
- **Workload is no longer a gap.** CA-04 drops "so they can ensure an even workload", so the old item 3 and Q11 are closed.
- **Two feature flags are not in this pack:** the Cancelled tab (Accepted and Cancelled tabs, one Assigned tab) and 1280-pixel pages. They need a team decision first. The Submission history flag is Q24.
- **Stories and example maps are not in this pack.** They belong to the team.

## Running order

| Item | Open | Blocking questions | Readiness |
|---|---|---|---|
| 1. A case changes while someone has the list open: decided by someone else, taken by someone else, two people at once | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=team), signed in as Rachel Adams (Environment Agency), fresh session. Then [Completed](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=completed) | Q1, Q2, Q3, Q4, Q5 | Ready to discuss |
| 2. What the list holds: the Completed tab, certificates not yet submitted, the 31 January deadline, which team works schemes, search scope | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned), then the footer's "Advance past deadline" | Q6, Q7, Q8, Q9, Q10 | Ready to discuss |
| 3. Wording, and what the first release shows: words on bulk assign, Submission history, Actioned by | [Bulk assign](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned): tick 2 rows and select Assign | Q20, Q23, Q24 | Ready to discuss. Second session |
| 4. Cases the admin user cannot open: another nation's producer, an unknown ID | [WEPA UK Ltd, Wales](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=100330) and [an unknown ID](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=NOPE) | Q12, Q13 | Answer Q12 first. Second session |

About 25 minutes an item, so 60 minutes takes items 1 and 2.

## Rules the prototype follows

The team's decisions are listed in [allocation roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#scope). Each one has a working scenario in the [prototype gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#scenarios): tabs by who holds the work, Unassign only on Assigned to team, search shows who holds a case but has no assign actions, a cancellation leads to a new certificate from Unassigned, Select all covers every page, work tabs oldest first, and a regulator sees only its own nation.

## Open questions

| # | Question | Gap | Who can answer | When | Blocks | Answer |
|---|---|---|---|---|---|---|
| Q1 | Should a decided case keep its holder? An accepted case keeps its holder and counts in that person's Workload on bulk assign, though it is on no work tab, so Workload overstates the open work. A cancelled case is released — `prototype-only` | [CSA-S-166](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-166) | Business | In the room | Item 1 | — |
| Q2 | The team decided on 21 October 2026 that decided cases can be assigned and unassigned. Does that still stand? If a case is decided while someone has the list open, Assign to me still says "1 submission assigned to you", but the case is on no work tab | [CSA-S-019](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-019) | Business | In the room | Item 1 | — |
| Q3 | What does the admin user see when some of their selection was decided or taken since the list loaded? Assign refuses the whole selection without naming the row. Bulk assign drops rows without saying so, and calls a decided case "assigned to someone else". Wording: [Placeholder] | [CSA-S-084](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-084), [CSA-S-168](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-168) | Content designer, with business | In the room | Item 1 | — |
| Q4 | Two admin users act on the same case at once: both assign it, or one accepts while the other cancels. Which wins, and what does the other see? The prototype cannot show two people at once | — | Development | In the room | Item 1 | — |
| Q5 | With held and unheld rows ticked together, Assign and Assign to me refuse the whole selection, but Unassign acts on the held rows only and says nothing about the rest. Should they behave the same way? — `prototype-only` | [CSA-S-024](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-024) | Business | In the room | Item 1 | — |
| Q6 | A certificate not yet submitted is on no tab; only search finds it. Some are held by someone (REPIC, 363738, by Sarah Sheridan), and nothing on the list can release them. Can a not-submitted certificate be held, and where does the admin user see who has not submitted, including after a cancellation? | [CSA-S-124](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-124), [CSA-S-045](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-045), [CSA-S-057](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-057) | Business | In the room | Item 2 | — |
| Q7 | After 31 January, pending certificates can still be assigned and decided, and a cancellation still leaves a "Not submitted" row as if a new submission could follow. A certificate can be cancelled after 31 January, and then no new submission can follow (`team-stated`, 1 October 2026). What should the list show? In the prototype the deadline is switched on by hand | [CSA-S-171](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-171) | Business | In the room | Item 2 | — |
| Q8 | What order should Completed show? Business analysis confirmed on 13 November 2026 that a cancelled submission stays in Completed, so the tab stays. The prototype shows the newest first, for one relevant year — `prototype-only` | — | Business analyst | In the room | Item 2 | Partly: the tab stays (business analysis, 13 November 2026) |
| Q9 | Compliance schemes go to their own team of four. Is that how regulators split the work? Sarah Sheridan, who works direct producers, holds 5 schemes but is not offered when assigning them — `prototype-only` | [CSA-S-129](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-129), [CSA-S-172](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-172) | Business | In the room | Item 2 | — |
| Q10 | Search covers only the producer type on screen, so a scheme searched on Direct producers is not found. Should it search both? | [CSA-S-173](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-173) | Interaction designer, with business | In the room | Item 2 | — |
| Q11 | What does the first release need to even out workload? | — | Business | — | — | Closed: CA-04 (13 November 2026) drops "even workload" |
| Q12 | Can a regulator open another nation's case by its address? Today the admin user is sent back to the list, for example for WEPA UK Ltd (100330, Wales) | [CSA-S-092](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-092) | Business analyst, with policy | Before | Item 4 | — |
| Q13 | What does the admin user see for a case they cannot open, or one that does not exist? Today they land back on the list with no message. A permission problem gets its own page, not an error message. Wording: [Placeholder] | [CSA-S-092](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-092) | Content designer, interaction designer | In the room | Item 4 | — |
| Q14 | Has this list been tested with regulators, and what replaces the Grey IT tracking they use today? | — | User researcher | Before | Nothing | — |
| Q15 | What happens if saving an assignment fails, or the session times out during a bulk assign? In the prototype, opening the list in another tab during a bulk assign quietly cancels it | [CSA-S-039](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-039) | Development | In the room | Nothing | — |
| Q16 | Where do the certificates, their statuses, the team list and each producer's nation come from in the live service, and who owns each? | — | Data architect or technical lead | Before | Nothing | — |
| Q17 | How do people sign in, and who is given the role? Who may see and act on the list, and how long is the history of assignments kept? CA-14 asks for role and regulator to be recorded; in the prototype both are implied | — | Technical lead, and security and information assurance lead, with business analyst | Before | Nothing | — |
| Q18 | How many certificates arrive and are pending at peak, before 31 January, for each regulator? | — | Service owner or performance analyst | Before | Nothing | — |
| Q19 | How will we know allocation worked? CA-14 makes the activity reportable, but no measure is agreed | — | Service owner or performance analyst | Before | Nothing | — |
| Q20 | Completed shows Actioned by, the person who accepted or cancelled. For a certificate accepted and later cancelled, should it show only the latest decision? — `prototype-only` | — | Business | In the room | Item 3 | — |
| Q21 | Must someone assign a case to themselves before deciding it? | — | Business analyst | — | — | Closed: the 13 November requirements have one role, and CA-13 lets anyone decide any case |
| Q22 | Someone leaves the team while cases are assigned to them. What happens to those cases, and to the name in Assigned to? | — | Business | Park | Nothing | — |
| Q23 | Bulk assign and its errors say "Team member", "basic user", "case" and "distribute"; the list says "Assigned to", "submission" and "assign". "5 assigned to you" has no noun, and the bulk assign titles say "pEPR case management". Which words? | [Content](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-content), [CSA-S-081](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-081) | Content designer | In the room | Item 3 | — |
| Q24 | Is Submission history (the activity record and case notes on certificate details) in the first release? Since 13 November 2026 it shows only with a feature flag, off by default. CA-03 and CA-14 rest on it | — | Business analyst, with product manager | In the room | Item 3 | — |

## What the prototype needs to change

To decide after the session. Already known:

- The home page links to the list with a Pending tab, which no longer exists, so it always opens Unassigned ([CSA-S-176](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-176)).
- No example records for 6 data states, such as a compliance scheme held by the admin user, and the empty Completed tab cannot be shown ([Data states](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-data-states)).
- The activity record dates assignments today but submissions in December 2026, so a case looks assigned before it was submitted ([CSA-S-076](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-076)).

## Assumptions

| # | Assumption | How we'll check |
|---|---|---|
| A1 | Admin users act on a list that can be out of date: they keep the page open while others decide cases | Ask regulators how long a list stays open, and how many people work one queue at once (Q14, Q18) |
| A2 | The regulators' teams are small enough that one shared list, with no workload counts, is workable in the first release | Team sizes per regulator from business (Q18) |

<!-- After the session, add: Decisions, Split off, What the prototype needs to change -->
