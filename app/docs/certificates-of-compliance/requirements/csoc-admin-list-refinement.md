# v4 certificates admin user list: refinement pack

<!-- date: 2026-11-11 -->

<!-- description: What the prototype covers for the v4 certificates and statements of compliance admin user list in the first release, what is still open, and the questions for the refinement session. -->

| | |
|---|---|
| Status | Prepared 11 November 2026. Not yet refined. |
| Readiness | Ready to discuss: items 1 and 2 are ready. Item 4 needs Q12 answered first. Rules and accessibility need testing again before ready-for-build, because the list changed after the last test run. |
| Session | [Date and time], 60 minutes: about two items. Items 3 and 4 need a second session, or can be parked. |
| In the room | Business: product manager and business analyst. Development: developer. Test: tester. Also: interaction designer and content designer. |
| Requirements as of | 11 November 2026 ([allocation roles and requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements#requirements), TL-01 to TL-11 and CW-01 to CW-09) |
| See it | [/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user) |

Tags: `grounded` = a source shows it · `team-stated` = someone said it, with the date · `assumption` = not yet evidenced · `prototype-only` = only the prototype shows it, to confirm.

## What this is

The first-release list where a regulator's admin user sees every certificate and statement of compliance in their own nation, split by who holds the work, and assigns, takes or releases it. In the first release everyone in a regulator team has this role (`team-stated`, 3 November 2026). The basic user's list and the allocation panel (`?view=future`) are a future release and are not covered here.

User needs ([needs log](/docs/caseworking/research/regulator-user-needs)), `grounded`:

- CWM-16: "to see which submissions are assigned or unassigned" so "that I can track ongoing work and allocate new work"
- CWM-04: "to asign submissions to myself or others" so "work is prioritised and tracked and done by the right caseworkers with the relevant experience"
- CWM-07: "to assign a number of submissions at once across my team" so "I can assign large numbers of submissions easily"
- CWM-08: "to unassign submissions from caseworkers and myself" so "that I can re-assign them if needed"
- CWM-21: "to see what's assigned to me" so "that I can work on it"
- CWM-23: "to see submissions I've completed" so "I can return to them if needed"
- CWM-13: "to see the oldest submissions first" so "that I work on them in the right order"
- CWM-15: "to see the workload across the team" so "work is distributed evenly and nothing is missed"

Evidence: [allocation scenarios and gaps](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc) (117 scenarios, all passing, 3 November 2026) · [build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc) (2 November 2026) · [RPD pain points](/docs/cdp-across-journeys/research/rpd-regulators-pain-points).

## Since the last pack

The last pack, [v4 allocation, first release](/docs/cdp-across-journeys/requirements/v4-allocation-refinement) (9 November 2026), covers all four sections and stays as it is. For certificates:

- **Requirement IDs have moved.** Business analysis replaced the 6 July set on 11 November 2026. The last pack and the build readiness doc cite the old IDs (for example, old TL-04 was add a comment; new TL-04 is assign a case). Every ID below is from the 11 November set. DR-01, DF-01 and DF-02 were dropped; DF-01 and DF-02 became CW-09.
- **The list changed after the last test run.** Since 3 November: oldest first with 20 rows a page (9 November), Accepted tags turned green (9 November), Completed got cancellation detail (10 November), then the cancellation columns came off and the name column became Actioned by (11 November), and list pages went 1280 pixels wide (11 November). The 117 scenarios and the accessibility checks ran before all of this, so the areas they back are Partly (not tested) below.
- **The last pack's TL-05 gap is now TL-03.** The 11 November review gives TL-03 as Partial, so evening out workload is still the one gap (`team-stated`, 11 November 2026).
- **Stories and example maps are not in this pack.** They belong to the team.

## Running order

| Item | Open | Blocking questions | Readiness |
|---|---|---|---|
| 1. A case changes while someone holds it: decided by someone else, stale selections, two people at once | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=team), signed in as the admin user (Rachel Adams, Environment Agency), fresh session. Then [Completed](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=completed) | Q1, Q2, Q3, Q4, Q5 | Ready to discuss |
| 2. What the list holds: the Completed tab, certificates not yet submitted, the 31 January deadline, which team works schemes, search scope | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=unassigned), then the footer's "Advance past deadline" (`app/views/v4/includes/footer.njk:13`) | Q6, Q7, Q8, Q9, Q10 | Ready to discuss |
| 3. Evening out workload (TL-03, Partial) | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&producer-type=direct-producer&tab=team), sorted by Assigned to | Q11 | Ready to discuss. Second session |
| 4. Cases the admin user cannot open: another nation's producer, an unknown ID | [WEPA UK Ltd, Wales](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=100330) and [an unknown ID](/v4/certificates-of-compliance/admin-user/certificate-details?orgId=NOPE) | Q12, Q13 | Answer the Before questions first (Q12). Second session |

About 25 minutes an item, so 60 minutes takes items 1 and 2. Items 3 and 4 need a second session of about 50 minutes.

## Coverage

| Area | Status | Where to see it, or what is open |
|---|---|---|
| Users and needs | Partly | Needs are `grounded` (above). No research has tested this list with regulators: Q14 |
| Journey | Partly | Before: a producer submits in RPD. After: the holder decides on the certificate details page. Holders are not told when work is assigned to them: a deferred need, CWM-01 (`grounded`, roles and requirements, Deferred needs). Where the work is tracked off screen today (Grey IT, CWM-15 pain point) is `grounded`; what replaces it is Q14 |
| Rules | Partly (not tested) | Tested 3 November 2026 ([scenarios](/docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc)); the list has changed since. Re-run ready-for-build |
| States | Partly | Tested: every tab's empty state, nothing selected, an assigned row ticked, a stale bulk assign review, an unknown ID posted. Open: Q1, Q2, Q3, Q4, Q5, Q6, Q7, Q12, Q13, Q15, Q22 |
| Data | Gap | Where rows, statuses, the team list and each producer's nation come from in the live service: Q16 |
| Content | Partly | Wording exists for every tab, empty state and error tested on 3 November. No wording yet for a case decided since the list loaded (Q3) or a case the admin user cannot open (Q13) |
| Accessibility | Partly (not tested) | axe found no failures on 2 November 2026 ([build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc#gates)), before the 9 to 11 November changes. No screen reader run. Riskiest: Select all across 20-row pages, sortable headers with a checkbox column, the success banner after an assign. Offer: accessibility-review |
| Security and privacy | Gap | Who can see and do what, and what is kept: Q17 |
| Operations | Gap | Volumes, peaks before 31 January, what happens when a save fails: Q15, Q18 |
| Success | Gap | How we will know it worked: Q19 |

Not relevant: assisted digital: a service used only by regulator staff · whether a queried case stays assigned (open in the requirements): certificates have no Queried status.

## Rules the prototype follows

| Rule | Source | Start here |
|---|---|---|
| The list shows every pending certificate, assigned and unassigned, in three work tabs: Unassigned, Assigned to me, Assigned to team. The Completed tab is Q8 | `grounded`: TL-01, TL-08 | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=unassigned) |
| Unassigned is the new work | `team-stated`, 6 July 2026 (TL-01 note) | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=unassigned) |
| Unassigned offers Assign and Assign to me. Assigned to me and Assigned to team offer Unassign only. Completed offers nothing | `team-stated`, 2 November 2026 ([build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc#verdict) for Assigned to team; v4's notes, `app/views/v4/VERSION.md:115`, for the rest) | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=team) |
| The admin user can assign one case or many to one person, or split many across several people, including themselves | `grounded`: TL-04, TL-05, TL-07, TL-09 | Tick rows on Unassigned, then Assign |
| The admin user can unassign a case from anyone, themselves included | `grounded`: TL-06, CWM-08 | [Assigned to team](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=team) |
| The admin user can decide any case, held or not | `grounded`: TL-11 | Any row's certificate details |
| Work tabs show the oldest first. Completed's order is Q8 | `grounded`: CWM-13 | [Unassigned](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=unassigned) |
| Select all selects every pending row on the tab, across every page | `team-stated`, 2 November 2026 ([build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc#verdict)) | Select all on Unassigned |
| A cancelled certificate stays in Completed. What the producer sends next is a new submission, and goes to Unassigned | `team-stated`, 2 November 2026 ([build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc#verdict)); confirmed in the requirements' open questions, undated | [Completed](/v4/certificates-of-compliance/admin-user/certificates?persona=admin-user&tab=completed) |
| Search keeps Assigned to but has no allocation actions | `team-stated`, 2 November 2026 ([build readiness](/docs/certificates-of-compliance/audits/allocation-build-readiness-csoc#verdict)) | Search on the list |
| A regulator sees and allocates only producers in its own nation | `team-stated`, 21 October 2026 | Every tab |
| Every assignment, unassignment and decision is recorded with the date, time and who did it | `grounded`: CW-09. Met for the first release: `team-stated`, 11 November 2026 | Any row's certificate details, Submission history |
| There is no Late status: a certificate is submitted or not submitted | `team-stated`, 1 October 2026 ([CSoC states](/docs/certificates-of-compliance/reference/csoc-states)) | Not on the list |

## Open questions

| # | Question | Who can answer | When | Blocks | Answer |
|---|---|---|---|---|---|
| Q1 | Should a decided case keep its holder? The prototype keeps the holder on an accepted case but clears it on a cancelled one (`app/lib/state/certificates.js:100`, only cancel releases) — `prototype-only` | Business | In the room | Item 1 | — |
| Q2 | The team decided on 21 October 2026 that decided cases can be assigned and unassigned (CSA-S-019). Does that still stand? Tested 11 November 2026 (fresh session, admin user, Environment Agency): Assign to me posted for FOUR CROSSES NURSERY LTD (115087), already Accepted, shows "1 submission assigned to you" (`app/views/v4/includes/allocation/list-messages.njk:32`), but the case is on no tab, and its details say it is assigned to Rachel Adams. Unassign has no status check either (`app/lib/v4/allocation-layer.js:589`) | Business, then development | In the room | Item 1 | — |
| Q3 | What does the admin user see when some or all of their selection was decided or taken since the list loaded? Bulk assign drops those rows without saying so, and can show "You can only assign 0 submissions total" (`app/lib/v4/allocation-layer.js:765`, not tested). Wording: [Placeholder] | Content designer, with business | In the room | Item 1 | — |
| Q4 | Two admin users act on the same case at once: both assign it, or one accepts while the other cancels. Which wins, and what does the other see? The prototype holds allocation and decisions in one browser session, so it cannot show this | Development | In the room | Item 1 | — |
| Q5 | With a mix of held and unheld rows ticked, Assign and Assign to me refuse the whole selection (`app/lib/v4/allocation-layer.js:568`, `:612`), but Unassign acts on the held rows only, and says nothing about the rows it skipped (`:589`–`:596`). Should they behave the same way, and should skipped rows be mentioned? — `prototype-only` | Business | In the room | Item 1 | — |
| Q6 | A certificate not yet submitted is on no tab; only search finds it (CSA-S-124). The prototype still gives some of them a holder (`app/routes/v4/certificates-of-compliance.js:776`). Nothing on the admin list can release such a case, because search has no allocation actions. Can a not-submitted certificate be held, and where does the admin user see who has not submitted? | Business | In the room | Item 2 | — |
| Q7 | After 31 January the list shows a deadline notice, and pending certificates can still be assigned and decided. Is that right? A certificate can still be cancelled after 31 January, and then no new submission can follow (`team-stated`, 1 October 2026): what does the list show for it? In the prototype the notice is switched on by hand, not by the date (`app/routes/v4/certificates-of-compliance.js:1600`) | Business | In the room | Item 2 | — |
| Q8 | Does the Completed tab stay, and in what order? The 11 November requirements dropped "completed cases shown separately", so the tab now rests on CWM-23 alone. The prototype shows the newest first (`app/lib/v4/allocation-workflows.js:129`) — `prototype-only` | Business analyst | In the room | Item 2 | — |
| Q9 | Compliance schemes are worked by their own team of four, separate from direct producers (`app/routes/v4/certificates-of-compliance.js:712`). Is that how the regulators split the work? — `prototype-only` | Business | In the room | Item 2 | — |
| Q10 | Search covers only the lane on screen, so a scheme searched on Direct producers is not found (`app/routes/v4/certificates-of-compliance.js:1563`). Should it search both lanes? | Interaction designer, with business | In the room | Item 2 | — |
| Q11 | TL-03 is Partial: counting each person's cases means scrolling Assigned to team. What does the first release need to even out workload, if anything? | Business | In the room | Item 3 | — |
| Q12 | Can a regulator open another nation's case by its address? v4's notes say detail pages still open by address (`app/views/v4/VERSION.md:89`); the code sends the admin user back to the list (`app/routes/v4/certificates-of-compliance.js:1673`), for example for WEPA UK Ltd (100330, Wales) | Business analyst, with policy | Before | Item 4 | — |
| Q13 | What does the admin user see for a case they cannot open, or one that does not exist? Today they land back on the list with no message (CSA-S-092). A permission problem gets its own page, not an error message. Wording: [Placeholder] | Content designer, interaction designer | In the room | Item 4 | — |
| Q14 | Has this list been tested with regulators, and what replaces the Grey IT tracking they use today? | User researcher | Before | Nothing | — |
| Q15 | What happens if saving an assignment fails, or the session times out during a bulk assign? | Development | In the room | Nothing | — |
| Q16 | Where do the certificates, their statuses, the team list and each producer's nation come from in the live service, and who owns each? The prototype works out nation from company number and postcode (`app/lib/v4/regulator-nation.js`) | Data architect or technical lead | Before | Nothing | — |
| Q17 | How do people sign in, and who is given the admin user role? Who may see and act on the list, how long the history of assignments is kept, and does it need to record role and regulator as fields? CW-09 is Met with both left implicit | Technical lead, and security and information assurance lead, with business analyst | Before | Nothing | — |
| Q18 | How many certificates arrive and are pending at peak, before 31 January, for each regulator? | Service owner or performance analyst | Before | Nothing | — |
| Q19 | How will we know allocation worked? DF-01 and DF-02 (usage measures) were dropped into CW-09 | Service owner or performance analyst | Before | Nothing | — |
| Q20 | Completed shows Actioned by, the person who accepted or cancelled. For a certificate accepted and later cancelled, should it show only the latest decision? — `prototype-only` | Business | Park | Nothing | — |
| Q21 | The requirements note cites "CW-09, CWe-10" for "a caseworker must assign an unassigned case to themselves before making a decision on it". There is no CWe-10, and the note, CW-05 and CW-06 contradict the domain rule that basic users never assign themselves work. Which holds for the future release? | Business analyst | Before | Nothing (future release) | — |
| Q22 | Someone leaves the team, or is taken off the team list, while cases are assigned to them. What happens to those cases, and to the name in Assigned to? | Business | Park | Nothing | — |

Prototype issues:

- The home page links to the list with `?tab=pending` (`app/views/v4/regulator-index.njk:49`, `app/views/v4/includes/service-links.njk:40`). The admin list has no Pending tab, so the link opens Unassigned.
- About 20 checks for a "Late" status remain in `app/routes/v4/certificates-of-compliance.js` (for example `:117`). There is no Late status (team, 1 October 2026) and no certificate in the data has one, so the code never runs.

## Assumptions

| # | Assumption | How we'll check |
|---|---|---|
| A1 | Admin users act on a list that can be out of date: they keep the page open while others decide cases | Ask regulators how long a list stays open, and how many people work one queue at once (Q14, Q18) |
| A2 | The regulators' teams are small enough that one shared list, with no workload counts, is workable in the first release | Team sizes per regulator from business (Q11, Q18) |

<!-- After the session, add: Decisions, Split off, What the prototype needs to change -->
