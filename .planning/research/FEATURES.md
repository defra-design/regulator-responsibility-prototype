# Feature Research

**Domain:** Unified casework orchestration for a UK regulator (pEPR) — cross-process work queue, scheme-wide team-lead dashboard, risk-flagging-to-allocation pipeline, and exception-based (auto-approval) review.
**Researched:** 2026-06-15
**Confidence:** MEDIUM-HIGH (existing internal casework research is HIGH and authoritative; new external patterns for cross-process queues, oversight dashboards and auto-approval are MEDIUM — drawn from enterprise/STP/HITL practice and verified across multiple sources, but adapted to a prototype not a production engine.)

---

## How this builds on existing research (read first)

Two internal research artefacts already cover the **component** patterns and must not be repeated here:

- `caseworking-patterns-across-govuk-design-systems.html` — worklists, filtering, status/flags, case record page, audit trail, case notes, staff-tool chrome, multi-step decisions.
- `caseworking-patterns-industry-best-practice.html` — triage & allocation (Pega worklist/workbasket), case list (IBM Carbon/Polaris), master-detail case page, bulk actions, SLA pressure, audit log, filtering/saved views, empty states, keyboard, lifecycle. It already grades each as Must-have/High-value/Situational/Skip and names accessibility watch-outs (colour-only status, focus management, dense tables under zoom, touch targets, aria-live).

Those reports answer "what does a single case list / case page look like?" **This report answers the v4.0 orchestration question they do not cover:** how four separate processes become *one* queue, what a *scheme-wide* team-lead sees (the older `CW_PROTOTYPE-OVERVIEW.md` explicitly scoped reporting/oversight dashboards *out*), and how an **exception-based auto-approval model** is presented so caseworkers trust it and hidden errors don't accumulate. The existing reports flag this gap explicitly: "Gaps no external pattern covers well … case relationships and appeals/resubmission chains, multi-year producer history linked into the current case." The auto-approval split and the cross-process aggregation are the new frontier.

**Three external patterns this report surfaces that the internal research does not already cover:**
1. **Confidence-ascending review queues + spot-check sampling** (document-extraction / STP practice) — the operating model for "the system handled the clean ones."
2. **Automation bias / rubber-stamping mitigations** (HITL government research) — the dominant *anti-feature risk* for auto-approval, not present in the existing reports.
3. **The "cases nearing breach = the do-this-next list" oversight dashboard pattern** and the **cherry-picking problem of pull queues** — the orchestration-layer mechanics above the single case list.

---

## Roles (two only, per PROJECT.md)

| Role | Owns | Primary surface in v4.0 |
|---|---|---|
| **Team lead** | Scheme oversight + allocation | Scheme-wide dashboard + auto-approved log |
| **Caseworker** | Compliance / submission work | Cross-process work queue + the case (org single view) |

Everything below is mapped to one or both roles.

---

## Feature Landscape

### Table Stakes (Users Expect These)

Missing any of these makes the orchestration feel incomplete — a regulator would fall back to a spreadsheet.

| Feature | Role | Why Expected | Complexity | Notes |
|---|---|---|---|---|
| **Cross-process work queue (one list, all four processes)** | Caseworker | The whole point of v4.0: one priority-ordered list instead of four per-process lists. The existing tools already prove the single-list hypothesis per process; users now expect it unified. | MEDIUM | A merge of the existing per-process allocation queues into one view. Each row must carry a **task-type column** so packaging-data, registration, approved-person and CoC work are distinguishable at a glance. Reuse existing `govukTable` listing conventions. |
| **Task typing on every row** | Both | A unified queue is unusable if you can't tell a CoC review from a registration chase. NN/g data-table guidance: the table is for *scanning*, so the type cue must be a column, not buried. | LOW | Use `govukTag` per process (text + colour, never colour alone). Distinct from *status* (submitted/under review) — keep type and status as separate columns (your own memory note: keep allocation state distinct from review status). |
| **Priority / SLA ordering (age and deadline driven)** | Both | Already a validated decision in this project ("Age/SLA-based priority … ✓ Good"). Across processes the queue must order by urgency, not by process. The 31 Jan CoC statutory deadline and packaging-data H1/H2 deadlines are hard. | MEDIUM | Derive priority from age + deadline proximity (reuse the existing SLA/age logic). Show a per-row "days left / overdue" flag as **text + RAG tag**. Do **not** add manual priority assignment (already Out of Scope). |
| **"My work" vs unallocated pool** | Both | The Pega worklist-vs-workbasket model the internal research rates Must-have, and already built per-process. A caseworker expects to see only their cases plus a pool they can pull from. | LOW-MEDIUM | Already exists per process; v4.0 just unifies it. The pool must be visible immediately on claim to avoid duplication (existing research). |
| **Open a case = the org single view, in context** | Caseworker | Validated decision: "Single org page … users want to see everything for an org at once." A queue item must open the producer's single view with everything in one place, then deep-link to the specific review journey. | LOW (reuse) | **Hard dependency on the already-built org single view + its deep links.** Do not rebuild per-process detail. The org single view's "Things to action" panel is the per-producer mirror of the scheme queue. |
| **Team-lead allocation actions (assign, reassign, return to pool, auto-distribute)** | Team lead | Already validated ("Personal workqueues, task allocation, and auto-distribute … ✓"). At scheme scale the lead still needs to assign flagged work and rebalance. | LOW-MEDIUM | Reuse the existing MoJ multi-select allocation pattern. Bulk-assign a filtered tranche of flagged work is the high-value action near deadlines. |
| **Scheme-wide volume + at-risk counts by process** | Team lead | A lead can't allocate well without "how much is there, where are the issues?" Industry helpdesk dashboards treat backlog + unassigned + at-risk counts as the daily standup baseline. | MEDIUM | Stat cards per process: total in queue, unallocated, flagged/at-risk, SLA-breaching. Aggregate of the same signals the org single view computes per producer. Keep it operational (allocate-the-work), not analytical reporting (which is Out of Scope). |
| **"Nearing SLA breach" list = the do-this-next list** | Team lead | The single most-cited operational-dashboard pattern: a table of cases about to breach turns SLA from retrospective reporting into prioritised work. | LOW-MEDIUM | One ranked list of soonest-breaching cases with assignee + "days left". This is the lead's allocation worklist, not a chart. |
| **Auto-approved vs flagged split, visible** | Both | If the system "does the heavy lifting" silently, users won't trust it. The split must be shown: "X clean, auto-approved; Y flagged, needs you." This is the headline of the whole model. | MEDIUM | A prominent count/ratio on both surfaces. The flagged set *is* the queue; the clean set is kept out of it but never hidden. |
| **Auto-approved log (openable for spot-check)** | Team lead | Auto-approval without a record is unauditable — and regulated casework is legally required to be auditable (existing research: immutable audit trail is Must-have). The lead must be able to open what was auto-approved and why. | MEDIUM | A read-only, time-ordered log of auto-approved items, each showing the producer, process, the rule that cleared it, and timestamp. Sortable; supports spot-check (see differentiators). Reuse `mojTimeline` / audit-row conventions. |
| **Reason / rule shown for every flag and every auto-approval** | Both | A flag with no reason can't be actioned; an auto-approval with no reason can't be trusted or challenged. HITL government research: decision logic must be "inspected, explained, and challenged." | MEDIUM | "Flagged because tonnage +34% vs last year" / "Auto-approved: within ±20%, no late submission, no resubmission." Plain language, text not jargon. Reuses the org single view's flag logic (±20% variance, PRN pace, late/missing) at scheme scale. |
| **Audit trail spanning the orchestration** | Both | Assignment, auto-approval, flag-raised, claimed-from-pool, actioned — all must be logged, not just the final accept/cancel. Legal requirement; existing research grades it Must-have. | LOW (reuse) | Extend existing audit-row pattern to log orchestration events. Append-only, newest-first. |

### Differentiators (Competitive Advantage)

These set v4.0 apart from "four lists glued together" and directly serve the Core Value ("see everything you need to do, in priority order"). Several are the *trust* mechanisms that make auto-approval safe.

| Feature | Role | Value Proposition | Complexity | Notes |
|---|---|---|---|---|
| **Confidence-tiered triage (auto-approve / flag / hard-stop), not binary** | System → both | Mature STP/extraction systems don't do clean-vs-not; they tier by confidence: high → auto-approve, medium → review-normal, low → review-priority. This is the realistic, defensible model and orders the queue by *uncertainty*. | MEDIUM | Mock tiers, e.g. clear-pass → auto-approve; borderline (variance near threshold, structural change, first-time submitter) → normal review; multiple/severe flags → top of queue. Queue sorts uncertain-first. Prototype: the tiers are mocked rules, not ML. |
| **Spot-check sampling of auto-approved items** | Team lead | The defining trust mechanism: randomly surface a small % of auto-approved cases for the lead to verify, so silent errors are caught and the model earns trust over time. Directly answers "avoiding hidden errors." | MEDIUM | A "spot-check" action that pulls a sample from the auto-approved log into a lightweight review. In the prototype, mock a sampled subset flagged "selected for spot-check." Pairs with the auto-approved log. |
| **Risk-flag → routed-to-lead pipeline, wired end to end** | System → team lead | The narrative spine of v4.0: submission analysed → compared to prior years → flagged → appears on the lead's dashboard → lead allocates → caseworker queue → open case → action. Demonstrating the *flow* is the research value. | MEDIUM-HIGH | Reuses the org single view "signal engine" (±20% variance, PRN pace, late/missing, resubmission re-check) at scheme scale. The pipeline is the integration, not new analysis. Deep-links into existing review journeys. |
| **Workload-balance signal (per-caseworker load + capacity)** | Team lead | "Who's overloaded, who has capacity?" lets the lead allocate well and rebalance — the operational reason a lead opens the dashboard. | MEDIUM | Per-caseworker open-case count + flagged-case count; a simple "balance" read. Pairs with auto-distribute and caps (caps already validated). Keep it a balancing aid, not a performance-surveillance scoreboard. |
| **"Start next" (pull the top item) alongside "pick"** | Caseworker | A pull/"next case" button enforces priority order and prevents cherry-picking the easy cases (a documented queue failure mode where hard cases stagnate). Differentiator vs the current pick-any list. | LOW-MEDIUM | Offer both: a primary "Start next" that serves the highest-priority unallocated case, plus the browsable list for judgement calls. The default should pull the priority item. |
| **Ageing visualisation in the queue (how long has this waited?)** | Both | Beyond a sort: an explicit age/"waiting since" cue per row makes stagnation visible and is the input to priority. Helpdesk backlog-aging is a standard daily metric. | LOW | A "waiting N days" column or contextual-date treatment. Already partly present via SLA flags; make ageing first-class. |
| **Filter the queue by process / flag-type / assignee (role-based saved views)** | Both | A unified queue is large; a caseworker lands on "Assigned to me", a lead on "Flagged, unallocated". Internal research rates saved views High-value. | LOW-MEDIUM | Reuse existing filter conventions + tab-specific filter session keys (your project already does this to stop filter leakage between tabs). |
| **Bulk action on a flagged tranche** | Team lead | Mass-assign or mass-clear a filtered set of flagged work is "minutes vs hours" near a deadline (internal research, Must-have for the single list). At scheme scale it's the lead's lever. | MEDIUM | Reuse MoJ multi-select. One `data-module` per behaviour (your hard rule — sortable + multi-select need separate wrappers). |
| **Trend hint on the split (is the model drifting?)** | Team lead | A lightweight "auto-approval rate this cycle vs last" tells the lead whether the model is behaving — the prototype-appropriate echo of calibration-drift monitoring. | LOW (mocked) | A single comparison line, not a charting suite. Keeps oversight honest without becoming the analytics dashboard that's Out of Scope. |

### Anti-Features (Commonly Requested, Often Problematic)

These will be asked for — name them so v4.0 doesn't drift. Several are *trust failures* specific to auto-approval that the literature flags as actively harmful.

| Feature | Why Requested | Why Problematic | Alternative |
|---|---|---|---|
| **Auto-reject / auto-decline of flagged cases** | "If the system can auto-approve clean ones, it can auto-reject bad ones." | Already Out of Scope project-wide ("regulator always makes the final decision"). Auto-rejecting a producer's submission is a high-stakes statutory decision; getting it wrong is far costlier than a missed auto-approval. | System *flags and routes* only. The caseworker decides. Auto-approval is the only automated *decision*, and only for the clean tail. |
| **Confirmation step on every auto-approval ("review and confirm each clean one")** | "We should still eyeball each one to be safe." | This recreates the very rubber-stamping the model removes, breeds alert/verification fatigue, and the literature shows fatigued reviewers detect *fewer* errors, not more — defeating the purpose. | **Spot-check sampling** of a small % instead of 100% confirmation. The whole value is *not* reviewing the clean ones. |
| **An "approve all flagged" / one-click clear-the-queue button** | Power users near a deadline want speed. | Automation bias: humans defer to the system and stop scrutinising. A blanket "approve all flagged" turns review into rubber-stamping and lets hidden errors through silently — the dominant documented failure of HITL systems. | Bulk-*assign* is fine; bulk-*decision* on flagged cases is not. Each flagged case keeps a genuine decision. Bulk-accept only within a tightly-filtered, low-risk subset, with the count and an undo. |
| **Opaque single "risk score" with no reasons** | A tidy 0–100 number looks decisive and sortable. | A blended opaque score can't be inspected, explained or challenged — fails the government transparency bar and produces over-trust ("the computer can't be wrong"). Calibration research warns a raw "95%" may be 70% accurate. | Show the **component reasons** (variance, PRN pace, late/missing, resubmission), text-first. Tier (auto/flag/priority), don't pretend to a false-precision score. |
| **Hiding auto-approved cases entirely (out of sight)** | "Keep the queue clean — caseworkers only see what they must." | "Out of the queue" must not mean "out of the record." Hidden auto-approvals are unauditable and corrode trust — users assume the worst about what they can't see. | Keep them **out of the queue but in an openable log**, with reasons and spot-check. Show the split prominently. |
| **Manual priority override by team leads** | "Let the lead bump a case to the top." | Already Out of Scope ("priority is derived from age/SLA"). Manual overrides erode the trust that the ordering is fair and consistent, and invite gaming. | Priority stays derived. The lead's lever is *allocation* (who works it), not *priority* (what's next). A genuine escalation can be a flag-type, not a priority knob. |
| **Real-time everything (live-updating dashboard, push notifications)** | Modern dashboards feel live. | Out of Scope (no notifications) and over-engineered for a research prototype; live updates add complexity with no learning value and can cause the queue to shift under a caseworker mid-task. | Static/session-driven state, refreshed on navigation. The research question is the *model*, not real-time plumbing. |
| **A configurable dashboard builder / drag-drop widgets** | "Let each lead build their own view." | The internal research explicitly says Skip drag-and-drop workflow builders; it's a productisation cost with no research payoff. NIEA's small-team need is a *fixed* sensible default, not a builder. | One well-chosen default dashboard for the lead, with a couple of role-based saved views. |
| **Per-caseworker performance scoreboard / league table** | "Show who's fastest." | Turns a workload-balance aid into surveillance; damages trust and the research relationship, and the project's own steer is task completion, not oversight of individuals. | Show *workload balance* (capacity, open count) to aid allocation — framed as load, not ranking. |
| **3-column case console** | Enterprise consoles look powerful. | Internal research: over-engineered for GOV.UK — use 2-column master-detail. The org single view already is the case page. | Queue → open → org single view (2-level, already the agreed model). |

---

## Feature Dependencies

```
[Risk-flagging pipeline (signal engine at scheme scale)]
    └──requires──> [Org single view signal engine: ±20% variance, PRN pace, late/missing, resubmission]   (ALREADY BUILT)
    └──feeds──────> [Auto-approve / flag / priority triage tiers]
                          ├──feeds──> [Cross-process work queue]  (the flagged set)
                          │               └──requires──> [Task typing] + [Priority/SLA ordering] + [My-work/pool]
                          │               └──opens─────> [Org single view + deep links]   (ALREADY BUILT)
                          └──feeds──> [Auto-approved log]  (the clean set)
                                          └──enables──> [Spot-check sampling]

[Scheme-wide team-lead dashboard]
    └──aggregates──> [Auto-approve/flag split] + [volume + at-risk counts by process] + [nearing-breach list]
    └──requires────> [Allocation actions]   (ALREADY BUILT per-process; unify)
    └──requires────> [Workload-balance signal]

[Audit trail] ──spans──> every orchestration event (flag, auto-approve, assign, claim, action)   (extend ALREADY-BUILT pattern)

[Auto-reject] ──conflicts──> [Regulator makes final decision]   (anti-feature; never build)
[Manual priority override] ──conflicts──> [Age/SLA-derived priority]   (anti-feature; never build)
```

### Dependency Notes

- **Pipeline requires the existing org single view signal engine.** v4.0 does not invent new analysis; it runs the *already-built* per-producer signals (±20% packaging variance, PRN purchase pace, late/missing, resubmission-needs-recheck) across the whole scheme and routes the output. This is integration, not new compliance logic. The org-single-view requirements doc already defines these flags and their thresholds.
- **The queue *is* the flagged set; the log *is* the clean set.** They are two views of one triage decision. Build the triage tiering once; render it twice.
- **Open-case depends entirely on the org single view + its deep links.** The two-level model (overview → process tab → existing review journey) is already agreed and built. v4.0 must not rebuild detail per process — it links.
- **Allocation already exists per process.** v4.0's job is to *unify* it (one queue, scheme-wide assignment), reusing the MoJ multi-select pattern — not to re-design allocation.
- **Spot-check enhances the auto-approved log.** The log is table stakes (auditability); sampling is the differentiator that turns the log from passive record into active trust-building.
- **Auto-reject and manual-priority conflict with validated project decisions** — they are listed only to be explicitly excluded.

---

## MVP Definition (prototype-appropriate — design concept, mocked analysis)

### Launch With (the v4.0 demo spine)

The end-to-end story must be walkable: **risk → flag → team lead → allocate → caseworker queue → open case → action.**

- [ ] **Cross-process work queue** — one priority-ordered list, task-typed, my-work/pool, "Start next" + pick — *the caseworker spine.*
- [ ] **Open case = org single view + deep link** — reuse, don't rebuild — *closes the loop.*
- [ ] **Risk-flag → routed-to-lead pipeline (mocked)** — runs the existing signals at scheme scale, with a plain-language reason per flag — *the narrative.*
- [ ] **Auto-approve / flag triage with a visible split** — "X clean, auto-approved · Y flagged, needs you" on both surfaces — *the headline of the model.*
- [ ] **Auto-approved log, openable, with reasons** — auditability is non-negotiable — *the trust floor.*
- [ ] **Scheme-wide team-lead dashboard** — volume + at-risk by process, nearing-breach list, allocate/reassign/auto-distribute — *the team-lead spine.*
- [ ] **Orchestration audit trail** — flag/auto-approve/assign/claim/action logged — *legal + trust.*

### Add After Validation (once the spine tests well)

- [ ] **Spot-check sampling** — surface a % of auto-approved cases for the lead to verify — *the trust differentiator; test appetite for it first.*
- [ ] **Confidence tiers beyond clean/flagged** (normal vs priority review, uncertain-first ordering) — *only if users want gradations.*
- [ ] **Workload-balance signal** — per-caseworker load to aid allocation — *if leads ask "who has capacity?".*
- [ ] **Role-based saved views + richer queue filters** — *once the default view is validated.*
- [ ] **Bulk-assign a flagged tranche** — *if deadline-crunch allocation is a tested pain.*

### Future Consideration (record, don't build)

- [ ] **Calibration / drift monitoring** of the auto-approval rate — beyond a single "rate vs last cycle" hint; real monitoring is production engineering.
- [ ] **PRN-market-shortage monitoring** as a live signal feeding flags — already recorded as a future concept in the org-single-view requirements.
- [ ] **Cross-team / cross-nation orchestration** — devolved personas deliberately not mirrored (your memory note); one nation per prototype.
- [ ] **Appeals / resubmission-chain handling** in the queue — internal research flags this as a bespoke gap; defer until the spine is proven.

---

## Feature Prioritization Matrix

| Feature | Role | User Value | Implementation Cost | Priority |
|---|---|---|---|---|
| Cross-process work queue | Caseworker | HIGH | MEDIUM | P1 |
| Open case = org single view + deep link | Caseworker | HIGH | LOW (reuse) | P1 |
| Risk-flag → routed-to-lead pipeline (mocked) | System→lead | HIGH | MEDIUM-HIGH | P1 |
| Auto-approve/flag triage + visible split | Both | HIGH | MEDIUM | P1 |
| Auto-approved log with reasons | Team lead | HIGH | MEDIUM | P1 |
| Scheme-wide team-lead dashboard | Team lead | HIGH | MEDIUM | P1 |
| Orchestration audit trail | Both | HIGH | LOW (reuse) | P1 |
| Task typing + priority/SLA ordering | Both | HIGH | LOW-MEDIUM | P1 |
| Nearing-breach "do-this-next" list | Team lead | HIGH | LOW-MEDIUM | P1/P2 |
| Spot-check sampling of auto-approved | Team lead | HIGH | MEDIUM | P2 |
| "Start next" (pull) vs pick | Caseworker | MEDIUM | LOW-MEDIUM | P2 |
| Workload-balance signal | Team lead | MEDIUM | MEDIUM | P2 |
| Confidence tiers (normal vs priority review) | System→both | MEDIUM | MEDIUM | P2 |
| Role-based saved views + queue filters | Both | MEDIUM | LOW-MEDIUM | P2 |
| Bulk-assign flagged tranche | Team lead | MEDIUM | MEDIUM | P2 |
| Auto-approval rate trend hint | Team lead | LOW-MEDIUM | LOW (mocked) | P3 |
| Ageing visualisation | Both | MEDIUM | LOW | P2/P3 |

**Priority key:** P1 = the demo spine (must walk end-to-end); P2 = adds once spine validates; P3 = nice-to-have / mocked.

---

## Competitor / source feature analysis (orchestration layer only)

| Pattern | Enterprise / external practice | Government HITL practice | Our prototype approach |
|---|---|---|---|
| Auto-approve vs review split | STP / doc-extraction: tier by confidence (95%+ auto, 85–95% auto+sample, 70–85% review, <70% priority) | "Auto-approve high-confidence, flag low-confidence for manual review"; keep humans visibly in charge | Mocked rule tiers (clean → auto; borderline → review; severe → priority). Show the split; never hide the clean set. |
| Catching silent errors | Random spot-check of auto-accepted items; watch confidence-distribution shift | Spot-check + explainability so decisions can be challenged | Spot-check sample from the auto-approved log + a "rate vs last cycle" hint (mocked). |
| Review queue ordering | Confidence-ascending — most uncertain first; one-click accept above threshold | Route uncertain to human; reserve human effort for the genuinely doubtful | Queue ordered by urgency + uncertainty; clean ones aren't in it at all. |
| Avoiding rubber-stamping | Multi-factor reasons, not a single opaque score; reviewer skepticism improves error detection | Show reasoning; over-reliance on a tidy score causes automation bias | Component reasons in plain text; no opaque 0–100 score; no "approve all" on flagged. |
| Team-lead oversight | Backlog + unassigned + nearing-breach + workload-balance as the daily operational view | Operational control of queues/SLA, humans allocating | Stat cards by process + nearing-breach list + workload balance; operational, not analytics. |
| Queue pull mechanics | "Next case" pull prevents cherry-picking; WIP limits keep flow | — | "Start next" default + browsable pool; WIP/caps reused from existing auto-distribute caps. |

---

## Sources

**Internal (authoritative — build on, do not repeat):**
- `app/docs/caseworking/research/caseworking-patterns-across-govuk-design-systems.html` — GOV.UK/MoJ casework component patterns. HIGH.
- `app/docs/caseworking/research/caseworking-patterns-industry-best-practice.html` — enterprise/case-mgmt patterns, graded; names the orchestration *gaps*. HIGH.
- `app/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS.md` — regulator pain points (workflow/case mgmt, team-lead dashboards, org overview). HIGH.
- `app/docs/caseworking/overview/CW_PROTOTYPE-OVERVIEW.md` — roles, validated single-list hypothesis (note: scoped reporting dashboards out — v4.0 reopens an *operational* dashboard, not analytics). HIGH.
- `app/docs/caseworking/requirements/org-single-view-redesign-requirements.md` — the signal engine (±20% variance, PRN pace, late/missing, resubmission re-check) the pipeline reuses. HIGH.
- `.planning/PROJECT.md` — validated decisions, Out of Scope (auto-reject, manual priority, real-time, analytics). HIGH.

**External (new patterns, MEDIUM — verified across multiple sources):**
- Confidence-scoring thresholds + spot-check sampling + avoiding silent errors — runpulse.com "Confidence Scoring for Downstream Automation"; box.com Extract confidence scores. MEDIUM.
- Straight-through processing / exception-based workflows — Wikipedia "Straight-through processing"; limina.com STP for investment management; flowable.com adaptive case management. MEDIUM.
- Human-in-the-loop government / automation bias / rubber-stamping — MIT Sloan "AI Explainability: avoid rubber-stamping"; arxiv.org "Flaws of Policies Requiring Human Oversight of Government Algorithms"; Springer "automation complacency"; LSE PPR "Automated Public Decision Making". MEDIUM (academic + practitioner).
- Pull queues / WIP / cherry-picking — getnave.com queue states; less.works queueing theory; ortooapps.com Salesforce high-volume case handling (cherry-picking). MEDIUM.
- Team-lead operational dashboards (nearing-breach = do-this-next, backlog aging, unassigned, workload balance) — geckoboard.com ITSM SLA/backlog; cobbai.com SLA dashboards; happyfox.com support-leader dashboards. MEDIUM.

---
*Feature research for: unified regulator casework orchestration (v4.0)*
*Researched: 2026-06-15*
