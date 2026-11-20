---
title: v4 has no "Not submitted"
status: done
started: 2026-11-20
area: v4 (all of it: certificates of compliance, organisation view, regulator index)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# v4 has no "Not submitted"

## 1. Context and goal

- **Problem and trigger:** v4 still shows a certificate or statement of compliance that no one has submitted, with the status "Not submitted". With case management, a case exists only once something has been submitted, so v4 cannot show it. Trigger: the user saw a "Not submitted" row in the v4 CSoC search (20 Nov 2026).
- **Who:** admin user and basic user, all nations, in v4.
- **User needs:** None linked. The user needs log has nothing on "not submitted" (searched 20 Nov 2026).
- **Evidence:** User, chat, 20 Nov 2026: "for v4 - across all of it the concept of not submitted is not a thing. We can only view casses once something has been submitted. only apply to v4". And: "When we intropduce case manaegement we dont have the concept of not submitted. we can only show cases when they have submitted".
- **Outcomes:** A regulator in v4 only ever sees submissions that exist. Nothing in v4 lists, counts, allocates or opens a certificate or statement that has not been submitted.
- **Done looks like:** No v4 page shows the status "Not submitted" for a current case, and no v4 link opens a details page for one. v3 pages are unchanged in the snapshot compare.
- **In scope:** where v4 shows it today (checked in the running prototype, 20 Nov 2026):
  - CSoC search results. Done in commit `5b1cd02e`.
  - Basic user "Assigned to me": one seeded not-submitted scheme (REPIC, 363738). Four not-submitted direct producers are also seeded onto other team members.
  - Certificate details for a not-submitted certificate (for example `certificate-details?orgId=100049`): the "is not submitted so the information will update" line and the "Not submitted" status.
  - The re-submission a cancellation leaves behind: the link from a cancelled submission opens details with `resubmissionView=not-submitted`.
  - Organisation view: a not-submitted certificate is added to the open cases (`app/routes/v4/explorations/organisation-view.js:119`).
  - CSoC Excel export: rows with status "Not submitted".
  - Dead code that only serves these (tab keys, counts, sort ranks).
- **Out of scope:**
  - v3, all of it. The user said v4 only.
  - Registration, packaging data and approved people in v4. They already leave "Not submitted" out (`app/routes/v4/cdp-migration.js:120`, `:450`).
  - `app/data/certificates.json` and `app/lib/data/`. v3 shares them, so v4 filters and the data stays.
- **Constraints:** v3 and v4 are independent. Shared data loaders must not change behaviour for v3. v4 CSoC search, lists and details must keep working for Pending, Accepted and Cancelled.
- **Data:** `enrichCertificates` gives 28 certificates with `submissionStatus` "Not submitted" (27 direct producers, 1 scheme) and 3 with `reviewStatus` "Cancelled". No "Late" rows today, but v4 code treats "Late" as "Not submitted".
- **Decisions already made:** (user, chat, 20 Nov 2026)
  - No "Not submitted" in v4; a case exists only once submitted. This replaces, for v4 only, the 3 Aug 2026 decision that "Not submitted" means every producer without a final submission.
  - After a cancellation, nothing shows until the producer re-submits. Only the Cancelled record shows.
  - The previous years table keeps its "Not submitted" row: "this is importanrt because if not subumitted, then they are not compliant."
  - The Excel export keeps its "Not submitted" rows.
- **Assumptions:**
  - "Late": there is no late submission for a CSoC. User, 20 Nov 2026: "you cant submit late for csoc, it just becomes not submitted and obligations not met". The code's "Late" checks stay and follow "Not submitted".
  - **Assumption:** a v4 details address for a not-submitted certificate, typed by hand, redirects to the list.
  - **Assumption:** `resubmissionView=not-submitted` on an old link is ignored and the Cancelled details show.
  - Confirmed by the user, 20 Nov 2026: the Excel export does not change at all. A producer whose latest submission was cancelled still reads "Not submitted" there.
  - Confirmed by the user, 20 Nov 2026: organisation view drops the current-year certificate row when nothing is submitted. Past years stay, as on certificate details.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ evidence is the user's decision; no user need linked
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` run, 20 Nov 2026. `CSA-` and `V4C-` IDs are in `app/docs/certificates-of-compliance/audits/_v4-csoc-allocation-scenarios.json` and `_v4-csoc-scenarios.json`. Complexity: medium. The work is the cancellation path, which runs through helpers v3 shares.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | The admin user cancels a pending case a basic user holds. | It leaves the basic user's To action. It is in the admin user's Completed, tagged Cancelled. No new row appears on any tab. | User 20 Nov; CSA-S-066, CSA-S-067 |
| S2 | The basic user cancels their own case. | To action is one fewer. Their Completed gains the Cancelled record. Nothing is added to Unassigned or to search. | User 20 Nov; CSA-S-052, CSA-S-054 |
| S3 | After the cancel is confirmed, the regulator lands on details. | Details show Cancelled. No link on the page uses `resubmissionView=not-submitted`. | User 20 Nov |
| S4 | A second regulator confirms a cancel after the first cancelled. | Refused as today. Details show Cancelled, with no placeholder. | V4C-S-036, V4C-S-037 |
| S5 | A cancelled producer has re-submitted (seeded: 100172, 100167). | A Pending case is on Unassigned. The Cancelled record stays on Completed. Unchanged. | CSA-S-165, V4C-S-049 |
| S6 | A cancellation is made after 31 January. | Cancelled, and nothing shows beyond it. | CSA-S-171; User 20 Nov |
| S7 | A producer never submits. | No case. Not listed, counted, allocated or opened. It shows only in the previous years table (past years) and the Excel export. | User 20 Nov |
| S8 | `certificate-details?orgId=100049` typed by hand, admin user and basic user. Same for scheme 363738. | Redirects to that persona's list. | **Assumption** |
| S9 | `certificate-details?orgId=105300&resubmissionView=not-submitted` (old link). | The parameter is ignored. Cancelled details show. | **Assumption** |
| S10 | Admin list, every tab, both producer types. | Only submitted cases. Unassigned + Assigned to me + Assigned to team = Pending. | `app/lib/v4/allocation-workflows.js:382` |
| S11 | Basic user To action, both producer types, fresh session. | No "Not submitted" row. REPIC (363738) is gone. | User 20 Nov; CSA-S-124 |
| S12 | Basic user holds a certificate that is then cancelled and still allocated to them. | It never becomes an active row. It shows in Completed only. | User 20 Nov |
| S13 | Team workload figures. | Assigned counts Pending only. No figure includes a not-submitted case. | CSA-S-044 |
| S14 | Search for a cancelled producer (canon). | The Cancelled submission only, with no Assign. | Commit `5b1cd02e`; V4C-S-060 |
| S15 | Search for a producer with nothing submitted (100049). | No results. | Commit `5b1cd02e` |
| S16 | Previous years table on details (105300, year 2024). | Keeps its "Not submitted" row. | User 20 Nov |
| S17 | Excel export. | Unchanged. | User 20 Nov; **Assumption** for the cancelled producer's row |
| S18 | Organisation view, open cases, for 100049. | No certificate case. | User 20 Nov |
| S19 | Regulator index dashboard, basic user. | No not-submitted item in To action. | User 20 Nov |
| S20 | A form posted by hand to assign a not-submitted orgId. | Refused. | **Assumption** |
| S21 | v3, all pages. | Unchanged. v3 still shows the owed submission and its Not submitted tab. | Brief constraint |

**Gotchas:**
- `cocUtils.buildCurrentYearSubmissions` (`app/lib/coc-utils.js:422`) adds the placeholder and v3 needs it. `buildCancellationRows` drops the latest cancellation without it. So v4 filters at its own call sites and the shared helper does not change.
- `seedAllocationsIfEmpty` runs once per session. A session started before this change keeps its old allocations. Check in a fresh session.
- These catalogue rows assert the old behaviour and go stale: V4C-S-015, -016, -031, -048; CSA-S-004, -044, -045, -052, -054, -057, -066, -067, -069, -073, -124, -135, -151 to -156, -171. They are assessment children and are not re-run in this brief.
- `briefs/2026-11-12-organisation-view.md` (building) and `briefs/2026-11-12-regulator-index.md` (draft) have rows that expect a "Not submitted" certificate.
- `CLAUDE-REFERENCE.md:614` says a cancelled certificate leaves a re-submission in the pot. That is v3 only now.

**Questions for the team:**
- Q1. Cancelled tab (behind the `a21-cancelled-tab` flag), Re-submission status column: what shows for a cancellation with no re-submission yet? **Deferred by the user, 20 Nov 2026: "Leave it for now". The tab keeps its "Not submitted" tag.**
- Q2. Where does a regulator see who has not submitted in v4? Today's answer is the Excel export and, for past years, the previous years table. Is that enough for chasing? **Deferred: policy question, does not change this build.**

## 3. Approach

- **Existing component or pattern to reuse:** `isSubmitted(cert)` in `app/routes/v4/certificates-of-compliance.js:189`. Every v4 filter uses it.
- **Reuse across journeys or keep isolated:** v4 only. Shared helpers in `app/lib/coc-utils.js` and `app/lib/data/` do not change.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Stop it at the v4 routes, and delete the code that becomes dead. | | |
| B | A, and also delete the `isMonitoring` branches and their wording from the v4 detail includes. | | |
| C | Keep all the code. Hide it behind one switch per route file, off by default. | | Yes |

User, 20 Nov 2026: "can we keep the code for now but dont display it and update project memory? Its jsut we may add abck in based on client feedback but in principlce this should not happen".

So nothing is deleted. `SHOW_NOT_SUBMITTED = false` in `app/routes/v4/certificates-of-compliance.js` and in `app/routes/v4/explorations/organisation-view.js` turns the behaviour off. Setting it to `true` brings it back.

## 4. Content

No wording is added, changed or removed. The code and its wording stay; no page shows them.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| None | | | |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| None | |

**Content designer check:** Not needed. No wording changes.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/certificates-of-compliance.js`, all behind `SHOW_NOT_SUBMITTED`:
    - the two not-submitted seeds do not run
    - a cancelled certificate still allocated to a basic user does not become an active row
    - activity links and details ignore `resubmissionView=not-submitted`
    - details for a not-submitted certificate redirect to the list
    - a not-submitted certificate cannot be assigned (`knownRows`)
    - search keeps the skip added in `5b1cd02e`, now behind the switch
  - `app/routes/v4/explorations/organisation-view.js`, behind its own `SHOW_NOT_SUBMITTED`: no not-submitted certificate in open cases; no current-year history row when nothing is submitted.
  - Pages: v4 CSoC basic user list, certificate details (both personas), organisation view.
  - Not touched: templates, `app/lib/v4/allocation-workflows.js`, the Cancelled tab (Q1 deferred), `CLAUDE-REFERENCE.md`.
- **Must not change:** every v3 page. `app/lib/coc-utils.js`, `app/lib/data/`, `app/lib/state/`, `app/data/`. The previous years table. The Excel export. v4 registration, packaging data and approved people.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: v4 CSoC basic user list (scheme), v4 certificate details for not-submitted and cancelled certificates, v4 organisation view for an organisation with nothing submitted. No v3 page.
  - Pages to open: admin user list, basic user list (both producer types), details for 105300, details for 100049 (expect the list), organisation view for 100049, regulator index dashboard.
  - Scenarios to walk: S1 to S21, in a fresh session.

## 6. Verification

20 Nov 2026, fresh sessions against the running prototype.

- `npm test`: 247 tests pass, 17 of 17 data checks pass, all journey checks pass.
- Copy check: `node scripts/check-copy.js` passes. No wording changed.
- Snapshot compare (`before-v4-no-not-submitted` to `after-v4-no-not-submitted`): 1155 pages, 0 changed. No v3 page changed. The crawl does not reach the pages this change affects (the basic user's scheme list, details for a not-submitted certificate, search results), so those were walked by hand below.
- Scenarios walked:
  - S1, S2, S12: a basic user cancelled their own case (900128). It left To action and shows once, in Completed. On the admin list it is on Completed only, not on Unassigned, Assigned to me or Assigned to team.
  - S3: details after the cancel show Cancelled, with no `resubmissionView` link.
  - S8: details for 100049 (admin user) and 363738 (basic user) redirect to the list.
  - S9: details for 105300 with `resubmissionView=not-submitted` show Cancelled.
  - S10, S11: admin and basic user lists, both producer types, show no "Not submitted". REPIC is gone from the basic user's list.
  - S14, S15: search "canon" gives 1 result, Cancelled. Search "100049" gives 0 results.
  - S16: details for 105300 keep the past-year "Not submitted" row.
  - S17: the export route still returns the report. Its contents were not opened.
  - S18: organisation view for 100049 has no not-submitted case. Its certificates section keeps the past-year row.
  - S19: regulator index dashboard shows no "Not submitted".
  - S20: a hand-made post to assign 100049 is refused with the list's own error.
  - S21: covered by the snapshot compare.
  - Not walked: S4 (second regulator), S5 and S6 (no code changed for them), S13 (workload figures; the seeds that fed them no longer run).
- Commit: see `git log` for "v4 hides Not submitted".
