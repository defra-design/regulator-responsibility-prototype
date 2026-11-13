# v4 certificates admin user list: refinement pack

<!-- date: 2026-11-13 -->

<!-- description: What the prototype covers for the v4 CSoC admin user list in the first release, what is still open, and the questions for the refinement session. -->

| | |
|---|---|
| Verdict | <strong class="govuk-tag govuk-tag--yellow">Needs team decisions</strong> Everything the requirements ask for works. Five rules need the team to decide before development: items 1 and 2 below. |
| Updated | 13 November 2026. Prepared 11 November 2026. Not yet refined |
| Session | [Date and time], 60 minutes: items 1 and 2. Items 3 and 4 need a second session |
| In the room | Product manager, business analyst, developer, tester, interaction designer, content designer |
| Requirements | [CA-01 to CA-14](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#requirements), 13 November 2026, one role |
| See it | [Certificates list, admin user](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user) |
| Key | <strong class="govuk-tag govuk-tag--green">Met</strong> in place and tested<br><strong class="govuk-tag govuk-tag--yellow">Needs a decision</strong> the team decides<br><strong class="govuk-tag govuk-tag--red">Missing</strong> not covered yet<br><strong class="govuk-tag govuk-tag--grey">Not tested</strong> not checked recently<br><strong class="govuk-tag govuk-tag--blue">Closed</strong> answered |

## Where it stands

| Goal | Status | In short | Evidence |
|---|---|---|---|
| Requirements met | <strong class="govuk-tag govuk-tag--green">Met</strong> | All 14 met. History and case notes (CA-03, CA-14) need the Submission history flag on: Q24 | [Requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#requirements) |
| User needs met | <strong class="govuk-tag govuk-tag--green">Met</strong> | 7 of 8 met, 1 partly | [User needs](#user-needs) below |
| Edge and error cases | <strong class="govuk-tag govuk-tag--yellow">Needs a decision</strong> | 155 scenarios: 126 work, 29 gaps. None high, 7 medium | [Prototype gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#gaps) |
| Data states | <strong class="govuk-tag govuk-tag--yellow">Needs a decision</strong> | Every status, holder and producer type checked. 6 have no example record | [Data states](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-data-states) |
| Wording | <strong class="govuk-tag govuk-tag--yellow">Needs a decision</strong> | Bulk assign uses different words from the list: Q23 | [Content](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-content) |
| Pictures for the session | <strong class="govuk-tag govuk-tag--green">Met</strong> | Every page, captured 13 November 2026 | [Sitemap](/docs/certificates-of-compliance/audits/allocation-sitemap-csoc) · [User flows](/docs/certificates-of-compliance/flows/allocation-user-flows-csoc) |
| Accessibility | <strong class="govuk-tag govuk-tag--grey">Not tested</strong> | Last tested 2 November 2026, before the list changed | [Archived check](/docs/certificates-of-compliance/archive/allocation-build-readiness-csoc) |
| Research with regulators | <strong class="govuk-tag govuk-tag--red">Missing</strong> | Not tested with users yet: Q14 | — |
| Live data, sign-in, volumes, success measure | <strong class="govuk-tag govuk-tag--red">Missing</strong> | The prototype cannot show these: Q16 to Q19 | — |

## What this is

The first-release list where a regulator sees every CSoC in their own nation, split by who holds the work, and assigns, takes or releases it. Everyone in a regulator team has the same role in the first release. The basic user's list and the allocation panel are a future release.

## User needs

From the [user needs log](/docs/caseworking/research/regulator-user-needs), quoted exactly.

| ID | Users need | So that | Status | See it |
|---|---|---|---|---|
| CWM-16 | "to see which submissions are assigned or unassigned" | "that I can track ongoing work and allocate new work" | <strong class="govuk-tag govuk-tag--green">Met</strong> | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned) and [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=team) tabs |
| CWM-04 | "to asign submissions to myself or others" | "work is prioritised and tracked and done by the right caseworkers with the relevant experience" | <strong class="govuk-tag govuk-tag--green">Met</strong> | Assign and Assign to me on Unassigned |
| CWM-07 | "to assign a number of submissions at once across my team" | "I can assign large numbers of submissions easily" | <strong class="govuk-tag govuk-tag--green">Met</strong> | Tick rows, then Assign: say how many each person gets |
| CWM-08 | "to unassign submissions from caseworkers and myself" | "that I can re-assign them if needed" | <strong class="govuk-tag govuk-tag--green">Met</strong> | Unassign on Assigned to me and Assigned to team |
| CWM-21 | "to see what's assigned to me" | "that I can work on it" | <strong class="govuk-tag govuk-tag--green">Met</strong> | [Assigned to me](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=mine) |
| CWM-23 | "to see submissions I've completed" | "I can return to them if needed" | <strong class="govuk-tag govuk-tag--green">Met</strong> | [Completed](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=completed), with Actioned by |
| CWM-13 | "to see the oldest submissions first" | "that I work on them in the right order" | <strong class="govuk-tag govuk-tag--green">Met</strong> | Every work tab opens oldest first |
| CWM-15 | "to see the workload across the team" | "work is distributed evenly and nothing is missed" | <strong class="govuk-tag govuk-tag--yellow">Partly</strong> | Assigned to team, sorted by Assigned to, and Workload on bulk assign. A team workload view is a future release |

## Rules the prototype follows

Team decisions, listed in [allocation roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#scope). Each was tested on 13 November 2026.

| Rule | Status | Evidence |
|---|---|---|
| Tabs follow who holds the work: Unassigned, Assigned to me, Assigned to team, Completed | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-104](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-104) |
| New work is the unassigned work | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-008](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-008) |
| Unassigned offers Assign and Assign to me; Assigned to team offers Unassign only | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-095](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-095), [CSA-S-096](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-096) |
| Work tabs open oldest first | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-115](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-115) |
| Select all selects every row on the tab, across every page | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-132](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-132) |
| Search shows who holds a case but has no assign actions | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-105](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-105) |
| A cancellation leads to a new certificate, allocated from Unassigned | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-165](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-165) |
| A regulator sees and allocates only its own nation | <strong class="govuk-tag govuk-tag--green">Works</strong> | [CSA-S-077](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-077) |
| Every assignment, unassignment and decision is recorded with date, time and who | <strong class="govuk-tag govuk-tag--yellow">Needs a decision</strong> | [CSA-S-060](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-060). Shown only with the Submission history flag on: Q24 |

## Running order

| Item | Open | Questions | Readiness |
|---|---|---|---|
| 1. A case changes while someone has the list open | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=team), signed in as Rachel Adams (Environment Agency), fresh session | Q1 to Q5 | <strong class="govuk-tag govuk-tag--green">Ready to discuss</strong> |
| 2. What the list holds: Completed, certificates not yet submitted, 31 January, scheme team, search | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned), then the footer's "Advance past deadline" | Q6 to Q10 | <strong class="govuk-tag govuk-tag--green">Ready to discuss</strong> |
| 3. Wording, Submission history and Actioned by | Tick 2 rows on [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned) and select Assign | Q20, Q23, Q24 | <strong class="govuk-tag govuk-tag--green">Ready to discuss</strong> |
| 4. Cases the admin user cannot open | [WEPA UK Ltd, Wales](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=100330) and [an unknown ID](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=NOPE) | Q12, Q13 | <strong class="govuk-tag govuk-tag--yellow">Answer Q12 first</strong> |

About 25 minutes an item.

## Open questions

Severity comes from the matching gap: <strong class="govuk-tag govuk-tag--orange">Medium</strong> needs an answer before development, <strong class="govuk-tag govuk-tag--grey">Low</strong> can follow. `prototype-only` means only the prototype shows it so far.

### Item 1: a case changes while someone has the list open

| # | Question | Gap | Who answers | Status |
|---|---|---|---|---|
| Q1 | Should a decided case keep its holder? An accepted case keeps its holder and counts in their Workload on bulk assign, though it is on no work tab, so Workload overstates the open work — `prototype-only` | [CSA-S-166](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-166) <strong class="govuk-tag govuk-tag--orange">Medium</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q2 | Can a decided case still be assigned (team decision, 21 October 2026)? If a case is decided while someone has the list open, Assign to me says "1 submission assigned to you", but the case is on no work tab | [CSA-S-019](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-019) <strong class="govuk-tag govuk-tag--orange">Medium</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q3 | What does the admin user see when some of their selection was decided or taken since the list loaded? Assign refuses everything without naming the row; bulk assign drops rows silently. Wording: [Placeholder] | [CSA-S-084](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-084) <strong class="govuk-tag govuk-tag--orange">Medium</strong>, [CSA-S-168](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-168) <strong class="govuk-tag govuk-tag--orange">Medium</strong> | Content designer, with business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q4 | Two people act on the same case at once. Which wins, and what does the other see? The prototype cannot show two people at once | — | Development | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q5 | With held and unheld rows ticked together, Assign refuses the whole selection but Unassign acts on the held rows and says nothing. Should they match? — `prototype-only` | [CSA-S-024](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-024) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |

### Item 2: what the list holds

| # | Question | Gap | Who answers | Status |
|---|---|---|---|---|
| Q6 | Can a certificate not yet submitted be held? Some are (REPIC, 363738, by Sarah Sheridan), they are on no tab, and nothing can release them. Where does the admin user see who has not submitted, including after a cancellation? | [CSA-S-124](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-124) <strong class="govuk-tag govuk-tag--orange">Medium</strong>, [CSA-S-045](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-045) <strong class="govuk-tag govuk-tag--orange">Medium</strong>, [CSA-S-057](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-057) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q7 | What changes after 31 January? Today assigning and deciding carry on, and a cancellation still leaves a "Not submitted" row although no new submission can follow (team, 1 October 2026) | [CSA-S-171](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-171) <strong class="govuk-tag govuk-tag--orange">Medium</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q8 | What order should Completed show? The prototype shows newest first, for one relevant year — `prototype-only` | — | Business analyst | <strong class="govuk-tag govuk-tag--blue">Partly answered</strong> the tab stays (business analysis, 13 November 2026) |
| Q9 | Do schemes go to their own team of four? Sarah Sheridan, who works direct producers, holds 5 schemes but is not offered when assigning them — `prototype-only` | [CSA-S-129](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-129) <strong class="govuk-tag govuk-tag--grey">Low</strong>, [CSA-S-172](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-172) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q10 | Should search cover both producer types? A scheme searched on Direct producers is not found | [CSA-S-173](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-173) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Interaction designer, with business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |

### Item 3: wording and what the first release shows

| # | Question | Gap | Who answers | Status |
|---|---|---|---|---|
| Q20 | For a certificate accepted and later cancelled, should Actioned by show only the latest decision? — `prototype-only` | — | Business | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q23 | Which words? Bulk assign and its errors say "Team member", "basic user", "case" and "distribute"; the list says "Assigned to", "submission" and "assign". "5 assigned to you" has no noun. Bulk assign titles say "pEPR case management" | [Content](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-content) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Content designer | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q24 | Is Submission history (the activity record and case notes) in the first release? Since 13 November 2026 it shows only with a feature flag, off by default. CA-03 and CA-14 rest on it | — | Business analyst, with product manager | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |

### Item 4: cases the admin user cannot open

| # | Question | Gap | Who answers | Status |
|---|---|---|---|---|
| Q12 | Can a regulator open another nation's case by its address? Today they are sent back to the list | [CSA-S-092](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-092) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Business analyst, with policy. Before the session | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q13 | What does the admin user see for a case they cannot open, or one that does not exist? Today: the list, with no message. Wording: [Placeholder] | [CSA-S-092](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-092) <strong class="govuk-tag govuk-tag--grey">Low</strong> | Content designer, interaction designer | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |

### For people outside the room

| # | Question | Who answers | Status |
|---|---|---|---|
| Q14 | Has this list been tested with regulators, and what replaces the Grey IT tracking they use today? | User researcher | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q15 | What happens if saving an assignment fails, or the session times out during a bulk assign? In the prototype, opening the list in another tab quietly cancels a bulk assign ([CSA-S-039](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-039)) | Development | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q16 | Where do certificates, statuses, the team list and each producer's nation come from in the live service, and who owns each? | Data architect or technical lead | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q17 | How do people sign in, and who gets the role? How long is the history of assignments kept? CA-14 asks for role and regulator to be recorded | Technical lead, security lead, business analyst | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q18 | How many certificates arrive and are pending at peak, before 31 January, for each regulator? | Service owner or performance analyst | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q19 | How will we know allocation worked? | Service owner or performance analyst | <strong class="govuk-tag govuk-tag--yellow">Open</strong> |
| Q22 | Someone leaves the team while cases are assigned to them. What happens to those cases? | Business | <strong class="govuk-tag govuk-tag--grey">Parked</strong> |

### Closed

| # | Question | Answer |
|---|---|---|
| Q11 | What does the first release need to even out workload? | <strong class="govuk-tag govuk-tag--blue">Closed</strong> CA-04 (13 November 2026) drops "even workload" |
| Q21 | Must someone assign a case to themselves before deciding it? | <strong class="govuk-tag govuk-tag--blue">Closed</strong> one role, and CA-13 lets anyone decide any case (13 November 2026) |

## What the prototype needs to change

| Change | Status | Gap |
|---|---|---|
| The home page links to a Pending tab that no longer exists, so it always opens Unassigned | <strong class="govuk-tag govuk-tag--red">Missing</strong> | [CSA-S-176](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-176) |
| Example records for 6 data states, such as a compliance scheme held by the admin user | <strong class="govuk-tag govuk-tag--red">Missing</strong> | [Data states](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#j-data-states) |
| The activity record dates assignments today but submissions in December 2026, so a case looks assigned before it was submitted | <strong class="govuk-tag govuk-tag--red">Missing</strong> | [CSA-S-076](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#CSA-S-076) |

## Since the last pack

- **Requirements were replaced on 13 November 2026.** CA-01 to CA-14, one role. Older TL and CW IDs mean something else.
- **Every scenario was re-tested on 13 November 2026,** after the list changed: oldest first, 20 rows a page, green Accepted tags, Actioned by.
- **Build readiness is archived.** Its verdict is now at the top of the [prototype gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc#summary).
- **Not in this pack:** the Cancelled tab and 1280-pixel page feature flags, until the team decides on them. Stories and example maps belong to the team.

## Assumptions

| # | Assumption | Status | How we'll check |
|---|---|---|---|
| A1 | People keep the list open while others decide cases, so it can be out of date | <strong class="govuk-tag govuk-tag--grey">Not tested</strong> | Ask regulators how long a list stays open, and how many people work one queue (Q14, Q18) |
| A2 | Teams are small enough that one shared list, with no workload counts, works in the first release | <strong class="govuk-tag govuk-tag--grey">Not tested</strong> | Team sizes per regulator (Q18) |

<!-- After the session, add: Decisions, Split off, What the prototype needs to change -->
