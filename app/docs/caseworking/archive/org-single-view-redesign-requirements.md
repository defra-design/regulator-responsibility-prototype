# [Requirements] Single producer view redesign

<!-- description: The agreed model for the single producer view redesign, signed off on 10 June 2026 and ready to build. -->

**Type:** Requirements · **Date:** 10 June 2026 · **Status:** agreed model, ready to build

A redesign of the regulator [single producer view](/v3/caseworking/producer-view/version-1?orgId=100332) so a caseworker can see **where a producer is at and what needs doing**, then drill into a process for the detail. The model below was agreed with the team on 10 June 2026 and supersedes the earlier draft.

The visual record is in the companion [design‑options doc](/docs/caseworking/archive/org-single-view-design-options). Both are grounded in the prototype's [caseworking pattern research](/docs/caseworking/archive/caseworking-patterns-across-govuk-design-systems) and [industry best‑practice research](/docs/caseworking/archive/caseworking-patterns-industry-best-practice).

> **Build as an isolated proof of concept.** The design and its mock data are self‑contained: their own route, views folder and mock data file. Do **not** modify or enrich the shared datasets (`submissions.json`, `certificates.json`, `previous-submissions.json`, `prn-obligations.json`) or the existing org‑single‑view files. Mirror the v3 feature‑folder pattern so it can be demoed on its own.

---

## 1. Goals

1. A producer overview that shows **what needs actioning** and a record of the producer's activity.
2. A breakdown of **each process** with its historical data, to support compliance and auditing.
3. **Data comparison** inside the data‑bearing processes, flagging anything at risk.

## 2. The two‑level model

The single guiding principle:

> **Full detail on the process page. High‑level actionable insight on the overview.**

- **Level 1 — the Overview: _where is the producer at, and do I need to do anything?_** About submission progress and engagement, not data quality. Two panels: a dynamic **task list** ("Things to action") and a static **activity timeline**.
- **Level 2 — a process tab: _what does this process's data show?_** The full historical record, the year‑on‑year comparison, and the data flags. The detail lives here; the overview only surfaces what needs acting on.

## 3. Users and user stories

| Persona | Story |
|---|---|
| Compliance caseworker | I want one overview that lists what I need to do for a producer, so I can act without hunting across six separate logs. |
| Compliance caseworker | I want each task to carry its action (review, contact, record outreach, add a note, flag for support), so I can deal with it from the overview. |
| Compliance caseworker | I want a static timeline of the producer's activity, so I stay informed of their history without it cluttering my task list. |
| Data analyst | I want each process tab to hold the full submission history, so I can audit it and reconstruct an obligation. |
| Data analyst | I want packaging data compared year on year (tonnage and turnover), flagging swings beyond ±20%, so I can spot reporting changes worth checking. |
| Compliance officer | I want to monitor PRN purchase through the compliance year, so I can see if a producer is on track to meet its obligation and support them before the deadline. |
| Compliance officer | I want late or missing submissions surfaced as tasks tied to their deadlines, so I can chase the producer and evidence that we identified the gap. |
| Team lead | I want a resubmission to supersede the original it corrects, and to flag a certificate that may need re‑checking, so the audit trail stays honest. |
| Caseworker | I want structural changes (company structure, approved or delegated people) shown as changes, not issues, so I notice them without false alarm. |

## 4. Level 1 — the Overview

Light, identity‑focused header (no compliance or at‑risk badge). It shows who the producer is and **whether they're a member of a compliance scheme**. Below it, two panels.

### 4.1 Panel 1 — Things to action (dynamic)
A producer‑specific task list, generated from the tasks the regulator needs to do and the scheme's deadlines. It changes as the producer's situation changes.

- Build as a **compact table or summary list — not a card per item** — so the whole worklist scans at a glance.
- Each task shows: a short title, the reason/when (deadline or trigger), and its relevant actions.
- **Actions** (only the ones that fit a task): **Review submission · Contact producer · Record outreach · Add note · Flag for support**. "Add a note" is also available at panel level.
- **Task triggers:**
  - **Data submitted or resubmitted needs checking** → a "Review" task (opens the process at Level 2).
  - **Late or non‑submission** → a "Contact producer" task (chase), tied to the deadline.
  - **Producer has an issue and needs support** → a "Support" task.
  - **Certificate / PRN insight, when actionable** → a task, e.g. "deadline near and not submitted", "no PRNs purchased yet", or "market shortage may affect them". (The detail lives in the CoC tab; only the actionable insight surfaces here.)
- Ordered by urgency (overdue/now first, then upcoming). An empty list reads as "nothing to action — up to date".

### 4.2 Panel 2 — Activity timeline (static)
A read‑only, newest‑first chronological record of the producer's activity, to keep the regulator informed. **No actions live here** — actioning happens in panel 1. System events are immutable; case notes added via panel 1 appear here.

## 5. Level 2 — the process tabs

One tab per process, reusing the sub‑nav convention. Each tab holds the **full historical record** (audit‑grade: who submitted, who actioned, dates, status, reason) and, where it applies, the comparison and flags.

### 5.1 Packaging data — the year‑on‑year comparison
- Compare the current data year against the previous one and **flag any figure that is ±20% bigger or smaller**.
- The two figures that matter: **packaging tonnage placed on market** and **annual turnover**.
- Show prior value, current value, change in absolute terms and percentage, and a flag where the threshold is crossed (text + tag, never colour alone). Ignore swings below a small absolute floor so tiny materials don't cry wolf.
- A **resubmission** appears here, linked to the original it supersedes (kept for audit).

### 5.2 Certificate of compliance — the PRN purchase monitor
- **Not** a year‑on‑year compliance compare (producers should comply every year; "complied last year, not this year" doesn't help support them).
- Instead, a **PRN purchase monitor** for the compliance year: per material, the **obligation vs PRNs/PERNs acquired so far**, **time‑of‑year aware** (e.g. "as at June, ~6 months left — acquired 45%, behind"), with a clear on‑track / behind read. Include **PRN‑market‑shortage context** where relevant.
- Where the producer is a **scheme member**, note that the **connected compliance scheme reports the certificate** on its behalf.
- Only the actionable insight (behind on purchases, deadline near and nothing submitted, market shortage) surfaces as a Level‑1 task.

### 5.3 Registration
- Show the producer's registration history and **changes year on year** (status, fees).

### 5.4 Approved persons and company structure
- Show as **"changed" markers — information, not issues** (e.g. "approved person changed", "company structure changed"). They don't raise risk flags.

### 5.5 Enrolment
- Context only — there is no review journey. Surfaced via the header (scheme membership) and the CoC‑tab note.

## 6. At‑risk flags (Level 2)

Provisional — thresholds to be confirmed by the regulator. All render as text + tag, never colour alone.

| Flag | Where | Trigger (provisional) |
|---|---|---|
| Year‑on‑year swing | Packaging data | A figure (tonnage or turnover) moves ±20% vs the previous year, above a small absolute floor |
| Behind on PRN purchase | Certificate of compliance | Acquired well below the pace needed for the time of year to meet the obligation |
| Late / missing submission | Any deadline‑bearing process | Due soon (~30 days, amber), overdue (red), not submitted for a closed cycle (red) |
| Certificate needs re‑check | Certificate of compliance | A resubmission changed a figure a certificate was already assessed on |
| Market shortage (context) | Certificate of compliance | A wider PRN‑market shortage may affect the producer (lightweight context in this iteration) |

Structural/people changes are **"changed" markers**, not risk flags.

## 7. Logic rules

- Overall obligation "Met" requires every material Met (`acquired >= obligation`); "Not met" if any is short. *(Existing `getObligationStatus`/`getMaterialBreakdown` in `app/lib/coc-utils.js` model this — reuse the logic in the isolated POC rather than recomputing inline.)*
- The pEPR cycle spans three years: year Y obligation uses Y‑1 packaging data, certified by 31 Jan of Y+1. Mock events sit on the correct year‑rail.
- A producer may have multiple cycles in flight; the timeline and tabs keep each year legible.
- A task exists only while there's something to do; once actioned it leaves the task list and the event records in the activity timeline.
- The activity timeline is read‑only and append‑only (system events immutable; notes added via panel 1).
- A resubmission supersedes the submission it corrects; both stay visible and linked; a resubmission that moves a certified figure flags the certificate for re‑check.
- Per‑material obligations can't be cross‑substituted; only PRNs/PERNs count.
- A scheme member's certificate is reported by the scheme, not chased from the producer.
- All flags render as text + tag; deadlines use a contextual‑date treatment.

## 8. Build approach — isolated proof of concept

- **Own route + views folder + mock data file.** Nothing in the shared datasets or the existing org‑single‑view is modified. The POC can be demoed on its own.
- **Demo date:** set a fixed demo "today" and arrange the mock dates around it so the timeline, tasks and PRN monitor are coherent (avoids the cert's Dec 2026 date showing as a future event against the real date of 10 June 2026).
- **Mock data scope (~two prior data years):** packaging data for two prior years (tonnage + turnover, to drive the ±20% compare); one resubmission/supersession pair; registration history; approved/delegated‑person history with a change; certificate + PRN‑purchase data for the compliance year; compliance‑scheme membership; 2–3 case notes; the demo task list.
- Deep‑link "Review" actions may point at the existing v3 review journeys (manage‑registration, packaging‑data, approved‑person‑applications, certificates‑of‑compliance/main) or isolated stubs — decide at build so the POC stays self‑contained.
- Honour the engineering guardrails: strip `_unchecked` in checkbox POSTs; version‑prefix POST redirects; all HTML in templates, routes pass raw data; `mojTimeline` + MoJ filters are already registered app‑wide (PK13).

## 9. Decisions

**Agreed (10 June 2026):**
- Architecture: evolve the current page, keep the sub‑nav; Overview is the landing page.
- Header: light, identity‑only + compliance‑scheme membership; no compliance/at‑risk badge.
- Overview: Panel 1 "Things to action" (dynamic task list, compact table/summary list, actions Review/Contact/Record outreach/Add note/Flag for support) + Panel 2 "Activity timeline" (static, information only).
- Compare: packaging data ±20% on tonnage + turnover; certificate = PRN purchase monitor (not a YoY compliance compare); registration = changes; approved persons/structure = "changed" markers.
- Resubmission: within its process, linked to the superseded original, with a "needs checking" task and a "certificate needs re‑check" flag.
- Enrolment: context only (header + CoC note).
- Demo date: fixed demo "today".
- Build: isolated proof of concept; mock ~two prior years.

**Still to confirm:**
- At‑risk thresholds (±20% swing, absolute floor, PRN‑pace and deadline windows) — provisional, for the regulator to sign off.
- Exact modelling of org 100332 as a scheme member vs standalone, so the mock stays internally consistent (a scheme member's CoC is reported by the scheme).
- Final wording — all copy here is illustrative placeholder; finalise task titles, flag labels and empty‑state text with the content designer.

## 10. Future concepts (recorded, not built)

- **PRN‑market monitoring** — tracking wider PRN/PERN market shortfalls and how they affect producers' ability to meet obligations. Surfaced lightly here as a context flag only.

---

*Numbers, names and dates in examples are illustrative. Sources: prototype [caseworking pattern research](/docs/caseworking/archive/caseworking-patterns-across-govuk-design-systems) · [industry best‑practice research](/docs/caseworking/archive/caseworking-patterns-industry-best-practice) · live page [`/v3/caseworking/producer-view/version-1?orgId=100332`](/v3/caseworking/producer-view/version-1?orgId=100332).*
