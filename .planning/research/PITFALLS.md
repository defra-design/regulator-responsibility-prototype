# Pitfalls Research

**Domain:** Unified casework workflow (cross-process work queue + team-lead triage dashboard + risk-led flagging + auto-approval/exception review) added to an existing GOV.UK Prototype Kit pEPR regulator prototype
**Researched:** 2026-06-15
**Confidence:** HIGH (codebase analysis of the v3 signal engine, allocation tools, session-key namespaces, and the project's own prior lessons; corroborated by the casework evidence-base and best-practice research and external automation-bias literature)

---

## Critical Pitfalls

Mistakes that break the existing prototype, mislead stakeholders about what the system can do, or design a casework model that would fail in operation.

### Pitfall 1: Overclaiming the auto-approval — making the demo look like a working decision engine

**What goes wrong:**
The prototype auto-approves "clean" submissions and shows a confident "X auto-approved, Y flagged" split. Because the analysis and auto-approval are mocked, the numbers are hard-coded scenario data, but the UI presents them as if real logic decided each one. Stakeholders (and later, real regulators in research) conclude the system already makes accept/reject decisions reliably. The conversation shifts from "is this the right operating model?" to "can we trust the algorithm?" — a question the prototype cannot answer because there is no algorithm.

**Why it happens:**
A design concept is most persuasive when it looks finished. Faking intelligence convincingly is the explicit goal, but the line between "convincing concept" and "implied production capability" is easy to cross. The signal engine (`buildSignals` in `org-single-view-poc.js`) is genuinely good — transparent, evidence-led, no opaque scores — which makes the mock feel more real than it is.

**How to avoid:**
- Frame auto-approval as a *routing* decision, not a *correctness* decision: the system routes clean-looking items out of the human queue, it does not certify them correct. Use language like "kept out of the queue" / "needs a person" rather than "approved correct".
- Keep the existing signal-engine discipline: every flag states *what was noticed and why* with a link to verify (the code already does this — "No scores: every flag states what was noticed and why"). Apply the same to auto-approval — the auto-approved log must show *why* each item was considered clean, not just that it was.
- Make the spot-check route (team lead opens the auto-approved log) first-class, not an afterthought — it is the honest counterweight that says "the system can be wrong, here is how you catch it".
- In research framing and any on-screen helper text, state that analysis is illustrative. Do not invent precision (no "97% accuracy", no fake confidence percentages).

**Warning signs:**
- The auto-approved count is presented with no way to see *why* each item was cleared.
- Stakeholders ask "how accurate is it?" instead of "is this the right way to work?"
- Helper copy uses production-sounding claims the mock cannot back up.

**Phase to address:** Auto-approval / exception-review phase (and the research-framing notes that ship with the build).

---

### Pitfall 2: No audit trail for the auto-approval — the system clears work with nobody accountable

**What goes wrong:**
Flagged items get the full audit treatment (who flagged, who allocated, who decided, when) because they pass through humans. Auto-approved items get none — they were never touched, so there is no record of *when* they were cleared, *on what basis*, or *who is accountable* if one was cleared wrongly. When a regulator asks "the system auto-approved this and it turned out to be non-compliant — who is responsible and how do we prove what the system saw?", the prototype has no answer. In a regulatory context this is the difference between a tool and a liability.

**Why it happens:**
Auto-approval is modelled as an *absence* of work rather than an *event*. Developers instrument the human actions and forget that "the system decided not to involve a human" is itself a decision that needs a record. The project's own evidence base is explicit that audit trails are not optional here: Civil sanctions "use the output as evidence in proceedings, so accuracy and an intact audit trail are not optional" and "RPD lacks critical audit trails, data is overwritten, which undermines our compliance work."

**How to avoid:**
- Treat every auto-approval as a logged event: `{ action: 'auto-approved', submissionRef, process, basis: [which checks passed], timestamp, system: true }`. Mirror the existing audit-entry shape used for human actions so the timeline reads consistently.
- The auto-approved log (the team lead's spot-check view) reads from this event record, so what the team lead spot-checks is the same record that would be evidential.
- Record the *basis* — which signals were absent / which checks passed — so "why was this cleared?" is answerable per item, matching the transparency the flagging side already has.
- Make auto-approval reversible in the model: a spot-check that finds a problem must be able to pull the item back into the human queue, and that reversal is itself a logged event.

**Warning signs:**
- The auto-approved log shows status but not basis or timestamp.
- There is no way to reverse an auto-approval from the spot-check view.
- The activity timeline on a case has a gap where the system cleared something.

**Phase to address:** Auto-approval / exception-review phase (audit-event shape defined before the auto-approve flow is built).

---

### Pitfall 3: Caseworkers lose situational awareness of the "clean" majority (over-trust / automation bias)

**What goes wrong:**
Exception-based review only surfaces flagged work, so caseworkers never see the clean majority. Two failure modes follow. First, automation bias / rubber-stamping: because the system "already handled" the clean ones, caseworkers defer to it and under-scrutinise even the flagged items, assuming the system has done the hard part. Second, loss of portfolio awareness: a caseworker can no longer answer "how is this scheme doing overall?" because 90% of it is invisible to them. The team optimises for clearing flags and loses the bigger compliance picture.

**Why it happens:**
The whole point of the design is to surface only what needs attention — but "only show exceptions" taken literally hides the denominator. The external literature is consistent: people "defer to automated systems, reducing the amount of independent scrutiny," and an "auto-approve culture is a silent leak." The more trustworthy the mock looks (Pitfall 1), the stronger this effect.

**How to avoid:**
- On the team-lead dashboard, always show the split *with the denominator*: "Y flagged of N total — Z auto-approved" so the clean majority is visible as a number even when its items are not in the queue.
- Provide a route into the auto-approved log from the dashboard (the spot-check path) so "clean" is browsable, not a black hole. Spot-checking is the designed antidote to rubber-stamping — make sampling easy and obvious.
- Keep the org single view as the place a caseworker sees the *whole* organisation (clean and flagged together), so deep-diving a case restores full context. The existing single view already shows the complete picture per org — lean on it rather than letting the queue become the only lens.
- Resist framing auto-approval as "done" — frame it as "not yet looked at by a person", which keeps the door open for spot-checks without implying the work is finished.

**Warning signs:**
- The dashboard shows flagged counts but never the total population.
- There is no way to browse or sample auto-approved items.
- Research participants describe their job as "clearing flags" with no sense of overall scheme health.

**Phase to address:** Team-lead dashboard phase (denominator + spot-check entry) and auto-approval phase (the log itself).

---

### Pitfall 4: Mixing allocation state with review status in the same UI (this project's known prior mistake)

**What goes wrong:**
The dashboard or queue collapses two orthogonal dimensions into one column or one tag — "who owns this" (allocation: unallocated / assigned to X / mine) and "where it is in the process" (review status: flagged / in review / decided / auto-approved). A single "status" column that mixes "Assigned to Sam" with "Awaiting review" with "Not met" forces the user to mentally untangle ownership from progress, and makes it impossible to answer the two distinct questions a team lead actually asks: "what is unallocated?" and "what is undecided?".

**Why it happens:**
Both feel like "status", so they get merged for compactness. This project has already hit and removed exactly this: a team-overview panel that mixed allocation state with submission/review status was removed, and the recorded lesson is to **keep allocation state distinct from submission/review status in the UI**.

**How to avoid:**
- Two separate columns on every list and dashboard table: one for allocation/assignee, one for review status. Never a single merged tag.
- The team-lead view answers "what's my load, what's unallocated, what's mine?" via the allocation column; the review-status column answers "where is each case in the process". Best-practice research confirms both belong on every row: "status, assignee and decision on every row."
- Store the two in separate session structures (allocation map vs status-override map) — the existing tools already do this (`v2-allocations` is separate from status overrides; the CoC main keeps `mvp-coc-status-overrides` separate from allocation). Mirror that separation in the new area.
- When building the dashboard, sanity-check against the removed panel: if a single cell ever needs to express both "who" and "what stage", split it.

**Warning signs:**
- A "status" column whose values are a mix of people's names and process states.
- A filter labelled "status" that returns both "assigned to me" and "not met".
- You cannot produce an "unallocated" count without also filtering on review stage.

**Phase to address:** Team-lead dashboard phase and cross-process queue phase (column model defined up front).

---

### Pitfall 5: Coupling to or breaking the existing CoC main / allocation tools (isolation failure)

**What goes wrong:**
The new casework area reaches into `certificates-of-compliance/main/`, `certificates-of-compliance/allocation/`, or the per-process allocation tools — importing their includes, reusing their session keys, or registering routes that shadow theirs. A change made for v4.0 then breaks a stakeholder-ready deliverable that is already validated and demoed. Prototype Kit v13 auto-serves every `.njk` as a GET route and Express matches the first route registered, so a filename clash or a path without the new namespace silently overwrites or shadows existing pages with no warning.

**Why it happens:**
Reuse looks efficient and the existing code is good. The CoC main folder, the allocation tools, and the org single view POC all solve adjacent problems, so the temptation is to extend them in place. The project's own milestone brief is emphatic: the new area must have its **own route namespace, views, and mock data/session keys** and **must not modify or break** `main/`, `allocation/`, or the per-process allocation tools.

**How to avoid:**
- Dedicated route file(s) and a dedicated view subfolder for v4.0, with every route path carrying a unique namespace segment (e.g. `/v3/casework/...`). Before creating any template, list the target directory and confirm no filename collision (the prior v3 MVP research hit and documented exactly this overwrite risk).
- Register the new route module *after* existing modules in `index.js`; since paths differ by namespace, later registration cannot shadow earlier routes.
- **Reuse by deep-linking, not by importing.** The brief says deep case detail reuses the org single view and deep-links to existing review journeys — link out to them by URL, do not pull their templates/includes into the new area. Deep links keep the dependency one-directional and breakable-safe.
- If the new area needs the signal engine, treat `buildSignals` / `buildCompareRows` logic as a shared read-only function — extract to a lib if reused, but do not modify the POC route's behaviour.
- After building, grep all new route files for references to `main/`, `allocation/`, and existing `coc-`/`mvp-coc-`/`m3-`/`mr3-` keys; there should be none except deep-link URLs.

**Warning signs:**
- A new template `{% include %}`s a file from `main/` or `allocation/`.
- A new route path lacks the v4.0 namespace segment.
- Navigating to an existing CoC main or allocation page loads the wrong template.

**Phase to address:** Foundation / scaffold phase (namespace, folder, route-registration convention locked before any feature work).

---

### Pitfall 6: Session-state leakage between the new casework model and the existing allocation models

**What goes wrong:**
The new area reuses existing session keys — `v2-allocations`, `mvp-coc-status-overrides`, `m3-*`, `mr3-*`, or `coc-*` — because the allocation/status logic is similar. Now allocating a case in the new casework queue changes assignment in the CoC allocation tool, or a status override set in the new flow leaks into the org single view POC or the registration/packaging allocation tools. During a live demo, the facilitator shows the existing tool first and the new tool inherits its state (or vice versa). This is the single most likely demo-breaking bug — the project has hit the exact pattern before with `coc-*` vs `mvp-coc-*`.

**Why it happens:**
All v3 routes share one `req.session.data` object. There are already at least five distinct allocation/status namespaces in play (`v2-allocations`, `mvp-coc-*`, `m3-*`, `mr3-*`, `coc-*`). Copying an action handler from an existing tool brings its session keys along by default.

**How to avoid:**
- Define a single distinct prefix for *all* v4.0 casework state (e.g. `cw-` or `casework-`) as a constants block at the top of the new route file, before writing any handler.
- Never read or write an existing key (`coc-`, `mvp-coc-`, `m3-`, `mr3-`, `v2-allocations`) from the new area. Grep the new route files for those prefixes — should be zero matches.
- Keep allocation and status in *separate* keyed structures within the new namespace (per Pitfall 4): e.g. `cw-allocations` (who owns it) and `cw-status-overrides` (where it is). Do not conflate.
- Auto-approval state is its own structure again: `cw-auto-approved-log` as an append-only event list, keyed independently of allocation and status.
- Clean up any auto-stored form fields after each POST (Prototype Kit auto-stores every named input; the project has been bitten by stale `cancel-reason` style fields before) and namespace form field names too.

**Warning signs:**
- A new handler references `mvp-coc-`, `m3-`, `mr3-`, `coc-`, or `v2-allocations`.
- Assigning a case in the new queue changes an assignment in an existing tool.
- A status set in the new flow appears in the org single view POC.

**Phase to address:** Foundation / scaffold phase (session namespace defined before action handlers).

---

### Pitfall 7: Risk flags that erode trust — false positives and opaque "why was this flagged"

**What goes wrong:**
The flagging pipeline raises flags caseworkers consistently judge as nothing (a routine ±20% swing on a tiny material; a producer who is "behind" on PRN pace but always buys late). After a few of these, caseworkers learn to ignore flags — alert fatigue — and the system's whole value (surfacing what matters) collapses. Worse, if a flag does not explain *why* it fired, the caseworker cannot judge whether it is a real concern, so they either over-investigate or dismiss it.

**Why it happens:**
Naive thresholds fire on noise. A pure percentage threshold flags a 10-tonne material that moved a few tonnes; a pure pace check flags every producer mid-cycle. The existing signal engine already guards against the obvious cases (the ±20% packaging flag has a **10-tonne absolute floor** "so tiny materials don't trip on a meaningless few tonnes", and severity escalates only past 50%); the risk is that scaling to scheme-wide flagging across four processes loses these guards or stacks low-value flags into a noisy queue.

**How to avoid:**
- Carry the existing engine's discipline through to scale: keep the absolute-change floor, keep red/amber severity tiers, and keep the rule that **every flag states what was noticed and why, with a link to verify** — the code's existing principle. Never show a bare flag without its evidence sentence.
- Prefer fewer, higher-signal flags over many low-signal ones. When in doubt, amber ("Check", informs a review) not red ("Investigate", needs looking at now) — the engine already distinguishes these.
- De-duplicate before queueing: one organisation with five small flags should not generate five queue items. Aggregate to one case with its reasons listed (the engine already collapses multiple packaging swings into a single "sharp year-on-year movement" signal — preserve that).
- Make "why flagged" inseparable from the flag in the UI: the reason and the verify-link travel with the flag into the dashboard and queue, not just on the deep case page.

**Warning signs:**
- A flag with a tag/severity but no plain-English reason.
- Caseworkers in research routinely dismiss flags as "that's normal".
- One organisation generating many separate queue items for related signals.

**Phase to address:** Risk-flagging pipeline phase.

---

## Moderate Pitfalls

### Pitfall 8: Treating the ±20% / PRN-pace thresholds as facts rather than provisional design choices

**What goes wrong:**
The prototype hard-presents ±20% (and the ~50% PRN pace point) as *the* compliance thresholds, and stakeholders read them as agreed policy. They are not. The project's own evidence base is explicit: "The ±20% threshold is a design choice, not a research finding. Regulators confirmed they compare and flag 'deviances' — they did not specify the figure… marked as provisional and for the regulator to sign off." Baking the number in as settled forecloses a decision that belongs to the regulator and risks the prototype being treated as a spec.

**How to avoid:**
- Frame thresholds in the UI and research notes as illustrative/provisional ("flagging swings beyond a threshold the regulator will set") rather than fixed policy.
- Keep the threshold in one place in code (it already lives in `buildCompareRows`) so it reads as a tunable knob, not scattered magic numbers.
- Use research to *ask* what the right thresholds are, rather than presenting the prototype's numbers as the answer.

**Phase to address:** Risk-flagging pipeline phase (and the research-framing notes).

---

### Pitfall 9: Queue priority that does not match how caseworkers actually prioritise

**What goes wrong:**
The cross-process queue sorts by a single derived priority (e.g. age/SLA, the project's existing model) that does not reflect real prioritisation — a near-deadline CoC, a failed automated check, and a months-old registration all need different urgency, and a flat "oldest first" buries the urgent under the merely old. The project deliberately derives priority from age/SLA and excludes manual priority assignment (Out of Scope) — fine, but the derivation must still encode the things that actually drive urgency (statutory deadlines, severity of flag).

**How to avoid:**
- Make priority a function of the signals already available: red ("Investigate") above amber ("Check"); statutory deadline proximity (the 31 January CoC deadline is a hard date the best-practice research says must be "impossible to miss"); then age/SLA.
- Show *why* an item is high priority (its driving signal/deadline), not just a rank — consistent with the "always show the reason" principle.
- Make the sort visible and re-sortable so a caseworker can re-order by deadline, process, or flag severity (best-practice: a "scannable, sortable, selectable table" is the core of triage).

**Phase to address:** Cross-process queue phase.

---

### Pitfall 10: Task-type confusion in a single cross-process queue

**What goes wrong:**
One queue mixes four process types (packaging data, registration, approved/delegated person, certificate of compliance) plus task types (review, support, contact). Rows look alike, so a caseworker cannot tell at a glance whether a row needs a compliance review, a phone call, or a registration decision — and "starting" a task lands them on the wrong kind of page. The org single view POC already models task types with distinct tags (`Review` blue, `Support`/`Contact` amber, `Action` grey) — losing that distinction in the scheme-wide queue would be a regression.

**How to avoid:**
- Carry the process and task-type tags onto every queue row (the POC's `taskTag` pattern), so process and required action are scannable.
- Group or filter by process and by task type (best-practice: role-based saved views and filters ordered by frequency of use).
- Ensure "open this task" deep-links to the *right* destination for that task type — the POC already routes "Review" to the place a decision can be recorded and "Contact" to an outreach action; replicate that mapping at scale rather than dumping everything on one generic detail page.

**Phase to address:** Cross-process queue phase.

---

### Pitfall 11: Cherry-picking and WIP overload in the self-assign pool

**What goes wrong:**
If caseworkers self-assign from an unallocated pool, two failure modes appear. Cherry-picking: people pick the easy, fast cases and leave the hard ones to rot at the bottom of the queue. WIP overload: a caseworker assigns themselves twenty cases "to hold them" and works none, while the pool looks empty to everyone else. The project's allocation model already includes self-assignment ("caseworker self-assigns from an unallocated pool, visible immediately to avoid duplication"), so these are live risks.

**How to avoid:**
- Make assignment immediately visible to the whole team (the existing model already does this "to avoid duplication") so hoarding is socially visible.
- Show the team lead a workload-by-person view (how many open cases each caseworker holds) so cherry-picking and hoarding surface — without mixing that into review status (Pitfall 4).
- Surface the hard/aged cases rather than letting them sink: priority (Pitfall 9) should float aged and high-severity cases up regardless of how attractive they are to self-assign.

**Phase to address:** Cross-process queue phase and team-lead dashboard phase.

---

### Pitfall 12: Vanity metrics on the team-lead dashboard

**What goes wrong:**
The dashboard fills with impressive-looking totals — "1,240 submissions processed", "98% auto-approved" — that look like oversight but do not help a team lead *do* their job (allocate work, spot risk, hit the deadline). The project's own scope warns against this: reporting/analytics dashboards are Out of Scope — "this is about task completion, not oversight." The dashboard's job is operational (what needs actioning, where the issues are, who to assign to), not analytical.

**How to avoid:**
- Every dashboard number must answer an operational question: "what's flagged and unallocated?", "what's at risk for the deadline?", "who has capacity?". If a metric does not drive an action, cut it.
- Pair counts with a route into the work (drill-down) — a "12 flagged" stat that is not clickable is a vanity metric (see Pitfall 13).
- Show the auto-approved/flagged split *because it drives the allocation decision and the spot-check* (Pitfall 3), not as a headline accuracy boast.

**Phase to address:** Team-lead dashboard phase.

---

### Pitfall 13: Drill-down dead-ends from the dashboard

**What goes wrong:**
The dashboard shows "8 packaging-data flags, 3 registration flags" but the numbers are not clickable, or clicking them lands on a generic list with no filter applied. The team lead sees the problem but cannot get to the work — the dashboard becomes a wall to read, not a control surface to act from.

**How to avoid:**
- Every stat and breakdown on the dashboard links through to the *filtered* queue for exactly that slice (this process, this severity, unallocated).
- The drill-down lands on the cross-process queue pre-filtered, not a fresh unfiltered list (best-practice: role-based saved views; don't make people rebuild filters).
- Verify each dashboard figure has a working destination before calling the dashboard done (see "Looks done but isn't").

**Phase to address:** Team-lead dashboard phase (after the queue exists, so drill-downs have a real target).

---

### Pitfall 14: Queue staleness and missing empty/loading states

**What goes wrong:**
A queue that does not reflect actions taken elsewhere goes stale — a caseworker decides a case in the org single view (deep-linked out), returns to the queue, and it still shows the case as open. Or the queue has no design for its real states: nothing assigned, no filter matches, an action just completed. Best-practice research flags these as "foundational, not polish" because a queue "spends real time in these states."

**How to avoid:**
- After a deep-linked action completes, the queue must re-derive from current state on next render (the POC already models "a review-type task is complete once its process has nothing left pending" — `taskStillOpen` — reuse that idea so completed work leaves the queue).
- Design the empty states explicitly: empty queue ("nothing assigned to you"), no-filter-match, just-actioned confirmation. These are part of the build, not extras.
- Because state is shared across the new area and the deep-linked existing journeys, decide which is the source of truth for "is this case still open" and derive the queue from it.

**Phase to address:** Cross-process queue phase.

---

### Pitfall 15: Losing context when "starting" / opening a case

**What goes wrong:**
The caseworker clicks a flagged item in the queue and lands somewhere that strips the context that made it worth their attention — the flag reason, the year-on-year comparison, the related signals — forcing them to reconstruct why they are there. The whole value of risk-led triage is that the *reason* travels with the work.

**How to avoid:**
- Opening a case deep-links to the org single view (the brief's design: "open case → org single view + deep links to existing review journeys"), which already carries the full picture and the signals — so context is preserved by design.
- Carry the flag reason / signal that surfaced the item through into the case view, so the caseworker sees "you're here because of X" rather than a context-free page.
- Do not open straight into a bare review form that lacks the surrounding signals; route through the single view so the caseworker can verify the flag before acting.

**Phase to address:** End-to-end journey phase (risk → flag → allocate → queue → open case).

---

### Pitfall 16: Content drift — inventing or altering copy while assembling the new area

**What goes wrong:**
While mirroring tasks, signals, and statuses from the existing tools into the new casework area, copy gets reworded, "improved", or invented — flag titles, task labels, status tags, button text — diverging from the validated wording in the CoC main, allocation tools, and the signal engine. This violates a hard project rule ("NEVER change content without explicit permission") and quietly fragments the prototype's voice across two areas that are meant to feel like one system.

**How to avoid:**
- Carry existing wording across verbatim, character-for-character (signal titles, task tags, status labels) when reusing patterns from the POC/allocation tools.
- For genuinely new pages with no source of truth, use bracketed placeholder tokens (`[Heading]`, `[Button label]`) rather than inventing copy, and run the content-designer agent over any new prose.
- Do not "fix" apparent typos or inconsistencies in carried-over copy — flag them, leave them.

**Phase to address:** Every phase that adds UI (carried as a standing constraint, enforced at scaffold time).

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Reuse existing `coc-`/`mvp-coc-`/`m3-`/`mr3-` session keys in the new area | No new constants; copy handler as-is | State leakage across tools; demo-breaking cross-contamination (Pitfall 6) | Never |
| Import `main/` or `allocation/` includes into the new area | Faster templates, looks consistent | Couples v4.0 to a validated deliverable; a v4.0 change breaks main (Pitfall 5) | Never — deep-link instead |
| Auto-approval as "no record" rather than a logged event | Less code; matches "nothing happened" mental model | No accountability/audit; "who cleared this?" unanswerable (Pitfall 2) | Never — it is a regulatory tool |
| Single merged "status" column (allocation + review) | Compact table | Re-creates the removed team-overview mistake (Pitfall 4) | Never |
| Hard-code the flagged/auto-approved counts as scenario data | Convincing demo numbers fast | Implies a working engine; fuels over-trust (Pitfall 1) | OK *if* the auto-approved log shows per-item basis and framing says illustrative |
| Bare flags without the reason sentence | Cleaner-looking tables | Alert fatigue; caseworkers can't judge flags (Pitfall 7) | Never — reason must travel with the flag |
| Hard-present ±20% as the threshold | Simple, decisive UI | Reads as agreed policy; forecloses regulator decision (Pitfall 8) | OK *only* if framed as provisional |

## Integration Gotchas

Connecting the new casework area to the existing prototype (the only "external services" here are the existing tools and Prototype Kit's conventions).

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Prototype Kit v13 auto-routing | New `.njk` filename clashes with an existing page and silently overwrites it | Dedicated view subfolder with a unique namespace path segment; `ls` the target dir before creating any file |
| Express route registration | New route path without the v4.0 namespace shadows an existing route (first match wins) | Every new path carries the namespace segment; register the new module after existing ones |
| Org single view POC (signal engine) | Modifying the POC route to serve the new area's needs | Extract `buildSignals`/`buildCompareRows` to a read-only shared lib if reused; deep-link to the POC, don't fork its behaviour |
| Existing review journeys (deep case detail) | Rebuilding per-process review pages inside the new area | Deep-link out to the existing review journeys (one-directional dependency, breakable-safe) |
| Prototype Kit auto-store-data | Stale form values (e.g. a previous reason) leak into the next action; `_unchecked` sentinel counted as a real value | Namespace form field names; delete form keys after POST; filter out `_unchecked` before counting checkboxes |
| Shared `req.session.data` | New keys collide with the five existing allocation/status namespaces | One distinct `cw-`/`casework-` prefix, declared as constants, grepped to confirm no overlap |

## Performance Traps

This is a session-based prototype for user research, not a production system. "Scale" means *demo realism and template render cost*, not real load.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Rendering the whole scheme population in the queue | Sluggish page, stakeholders read individual rows instead of evaluating the workflow | Limit displayed items (the project's own rule: 15–25 items, `.slice()` in the route); the queue is meant to show *exceptions*, so it should be short by design | When mock data grows past a couple dozen flagged items |
| Recomputing all signals for all orgs on every dashboard render | Slow dashboard as mock org count grows | Compute the scheme-wide split from pre-shaped scenario data; don't run the full per-org signal engine across the whole population on each request unless needed | At a few dozen orgs with full signal computation |
| Building table-row HTML in route files / using Nunjucks array filters | Render errors (`merge`/`concat`/`filter` don't exist in Nunjucks); HTML in routes violates separation of concerns | Pass raw data to templates; build rows with the `.push()` pattern in the route, render in Nunjucks | Immediately — these are hard project rules |

## Security Mistakes

Domain-specific (regulatory casework), beyond general web security. Note: the prototype has no real auth (Out of Scope) — these are *modelling* concerns that matter for research credibility and any future productionisation.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Auto-approval with no accountable record | In production this is a compliance/liability gap — non-compliant items cleared with nobody answerable and no evidence of what the system saw | Model auto-approval as a logged, reversible event with basis recorded (Pitfall 2), so the *model* carries accountability even though the prototype is mocked |
| No reversal path for a wrong auto-approval | A surfaced error has no remediation route; the model implies the system is infallible | Spot-check must be able to pull an item back into the human queue, logged as a reversal (Pitfall 2/3) |
| Real producer/scheme data in mock files | Sensitive data committed to the repo | Use real-*looking* synthetic data only (project rule: "never commit sensitive data"; "use real-looking data") |
| Cross-tool state leakage exposing one persona's actions in another context | Misleading demo; in production, a confidentiality/role-boundary concern (regulators don't share across nations) | Session namespace isolation (Pitfall 6); honour the one-nation-per-prototype, no-cross-nation-sharing domain rule |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Exception-only view with no denominator | Caseworker loses sense of scheme health; rubber-stamps flagged work (automation bias) | Always show flagged-of-total and Z auto-approved; make the clean majority browsable via spot-check (Pitfall 3) |
| Merged allocation+status column | Can't answer "what's unallocated?" vs "what's undecided?" | Separate assignee and review-status columns on every row (Pitfall 4) |
| Flags without reasons | Over- or under-investigation; alert fatigue | Reason sentence + verify-link travels with every flag (Pitfall 7) |
| Vanity metrics / non-clickable stats | Dashboard reads like a report, not a control surface | Operational metrics only, each drilling into the filtered queue (Pitfall 12/13) |
| Context-stripping case open | Caseworker reconstructs why they're there | Open into the org single view carrying the flag reason (Pitfall 15) |
| No empty/loading/just-actioned states | Confusing dead screens; stale queue | Design queue empty states and re-derivation as core, not polish (Pitfall 14) |
| Select/dropdown for filters; card layouts for the queue | Slower for power users; lists belong in tables | Radios/filters per project rules; `govukTable` for the queue with a caption (project UI defaults) |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Auto-approval:** Often missing the *per-item basis* and *reversal path* — verify the auto-approved log shows *why* each item was cleared and that a spot-check can pull one back into the queue.
- [ ] **Auto-approval:** Often missing the *audit event* — verify each auto-approval is a logged event with timestamp and basis, not an absence of work.
- [ ] **Team-lead dashboard:** Often missing *working drill-downs* — verify every stat links to the correctly *filtered* queue, not a generic list.
- [ ] **Team-lead dashboard:** Often missing the *denominator* — verify it shows flagged-of-total and the auto-approved count, not just flag counts.
- [ ] **Allocation vs status:** Often *merged* — verify two separate columns (assignee, review status) on every list/table.
- [ ] **Cross-process queue:** Often missing *task-type/process distinction* — verify each row tags its process and task type and opens the *right* destination.
- [ ] **Cross-process queue:** Often missing *empty/just-actioned states* and *re-derivation* — verify a deep-linked decision removes the case from the queue on return.
- [ ] **Risk flags:** Often *bare* — verify every flag carries its plain-English reason and a verify-link into the dashboard and queue, not just the deep case page.
- [ ] **Risk flags:** Often *not de-duplicated* — verify one org's related signals collapse to one case, not many queue items.
- [ ] **Isolation:** Often *coupled* — grep new route files for `main/`/`allocation/` includes and for `coc-`/`mvp-coc-`/`m3-`/`mr3-`/`v2-allocations` keys; expect zero (except deep-link URLs).
- [ ] **Session namespace:** Often *leaking* — verify all new state uses one distinct `cw-`/`casework-` prefix and form fields are namespaced and cleaned up after POST.
- [ ] **Thresholds:** Often *presented as policy* — verify ±20%/PRN-pace are framed as provisional/illustrative.
- [ ] **Content:** Often *drifted* — verify carried-over copy is verbatim and new copy uses placeholders run past content-designer.

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Session-state leakage (Pitfall 6) | LOW | Grep for the offending key, replace with `cw-`-prefixed key, clear session, retest both tools |
| Coupled include from main/ (Pitfall 5) | LOW–MEDIUM | Replace the import with a deep-link or a fresh purpose-built include; re-test the main deliverable is untouched |
| Route shadowing an existing page (Pitfall 5) | LOW | Re-namespace the new path; confirm the existing page renders again |
| Merged allocation+status column (Pitfall 4) | MEDIUM | Split into two columns/structures; re-derive both filters — touches the dashboard and every list table |
| Auto-approval with no audit/reversal (Pitfall 2) | MEDIUM | Retrofit the logged-event shape and the reversal path; rebuild the auto-approved log to read from events — easier if the event shape was defined before the flow was built |
| Overclaiming the engine (Pitfall 1) | MEDIUM | Reframe copy to routing-not-correctness, add per-item basis to the auto-approved log, add provisional/illustrative framing |
| Alert fatigue from noisy flags (Pitfall 7) | MEDIUM | Reintroduce the absolute-change floor and severity tiers; de-duplicate per org; add reason sentences |

## Pitfall-to-Phase Mapping

Indicative phases (final names set by the roadmap). The dependency order is: scaffold/isolation → flagging pipeline → dashboard → queue → auto-approval → end-to-end wiring.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1. Overclaiming auto-approval | Auto-approval / exception-review | Auto-approved log shows per-item basis; copy is routing-not-correctness; framing says illustrative |
| 2. No audit trail for auto-approval | Auto-approval / exception-review | Each auto-approval is a logged event with timestamp + basis; reversal is logged |
| 3. Lost situational awareness / over-trust | Team-lead dashboard + Auto-approval | Denominator shown; auto-approved log browsable/sampleable; case open uses full single view |
| 4. Mixing allocation with review status | Team-lead dashboard + Cross-process queue | Two separate columns/structures; "unallocated" count derivable independently of stage |
| 5. Breaking/coupling to main & allocation | Foundation / scaffold | No `main/`/`allocation/` includes in new area; all new paths namespaced; existing pages still render |
| 6. Session-state leakage | Foundation / scaffold | All new state uses one `cw-` prefix; zero references to existing keys; no cross-tool bleed |
| 7. Risk flags eroding trust | Risk-flagging pipeline | Every flag has a reason + verify-link; absolute-change floor + severity tiers retained; per-org de-dup |
| 8. Thresholds as facts | Risk-flagging pipeline | ±20%/pace framed provisional; threshold in one place in code |
| 9. Priority mismatch | Cross-process queue | Priority encodes severity + deadline + age; reason for rank visible; re-sortable |
| 10. Task-type confusion | Cross-process queue | Process + task-type tags on every row; correct deep-link destination per type |
| 11. Cherry-picking / WIP overload | Cross-process queue + Team-lead dashboard | Assignment visible team-wide; per-person workload view; aged/severe cases float up |
| 12. Vanity metrics | Team-lead dashboard | Every metric drives an action; no analytical headline stats |
| 13. Drill-down dead-ends | Team-lead dashboard | Every stat links to the correctly filtered queue |
| 14. Queue staleness / missing states | Cross-process queue | Completed work leaves the queue on return; empty/just-actioned states designed |
| 15. Lost context on case open | End-to-end journey | Case opens into single view carrying the flag reason |
| 16. Content drift | All UI phases (standing) | Carried copy verbatim; new copy placeholdered + content-designer reviewed |

## Sources

### Primary — codebase (HIGH confidence)
- `app/routes/v3/org-single-view-poc.js` — the signal engine reused at scale: `buildSignals` (transparent, no-score, evidence-led flags with verify-links; red "Investigate" / amber "Check"), `buildCompareRows` (±20% with a 10-tonne absolute floor, ≥50% escalates to red), `buildPrnRows` (PRN pace tiers), `taskTag`/`buildDeepLinks`/`taskStillOpen` (task-type tags, deep-link routing, queue re-derivation)
- `app/lib/allocation.js` — allocation kept in `v2-allocations`, separate from status overrides (the allocation-vs-status separation pattern)
- `app/routes/v3/main-coc.js`, `manage-registration-allocation.js`, `manage-packaging-data-allocation.js`, `certificates-of-compliance.js` — existing session-key namespaces (`mvp-coc-`, `mr3-`, `m3-`, `coc-`) that the new area must not collide with
- `.planning/milestones/pre-v4.0-research/PITFALLS.md` — the v3 CoC MVP pitfalls documenting the exact session-pollution / URL-collision / route-shadowing / form-cleanup failure modes in this codebase

### Primary — project context (HIGH confidence)
- `.planning/PROJECT.md` — v4.0 scope, isolation mandate (own namespace/views/keys; must not break main/allocation), Out of Scope (no analytics/oversight dashboards; no manual priority; age/SLA-derived priority), two-role model
- `CLAUDE.md` — hard rules (routes vs templates, `_unchecked` filtering, no Nunjucks array filters, session namespacing, content rules, isolation), allocation-vs-status lesson via memory
- Auto-memory: `feedback-allocation-vs-status.md` (team-overview panel mixing allocation and status was removed), `feedback-checkbox-unchecked-sentinel.md`, `project-coc-allocation-preassigned.md` (no cross-nation sharing; pool reads pre-submission)

### Domain research (HIGH confidence)
- `app/docs/caseworking/research/data-comparison-compliance-evidence-base.html` — "The ±20% threshold is a design choice, not a research finding… marked as provisional and for the regulator to sign off"; audit trail "not optional" for enforcement evidence; "RPD lacks critical audit trails, data is overwritten"
- `app/docs/caseworking/research/caseworking-patterns-industry-best-practice.html` — Pega worklist/workbasket (team vs personal queue), scannable/sortable/selectable case list, immutable audit trail as a legal requirement, queue empty/error states "foundational not polish", role-based saved views, deadline countdown + "N at risk" metric, self-assign-from-pool visible-to-avoid-duplication, "skip AI recommendation engines (revisit later)"
- `app/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS.md` — workflow/case-management and dashboard needs (operational vs analytical), org overview, historical comparison, resubmission audit trail

### External (MEDIUM–HIGH confidence — corroborates auto-approval risks)
- Automation bias literature — people defer to automated systems, reducing independent scrutiny ("rubber-stamping"); explainability is the antidote: [Automation bias (Wikipedia)](https://en.wikipedia.org/wiki/Automation_bias), [The Flaws of Policies Requiring Human Oversight of Government Algorithms (arXiv)](https://arxiv.org/pdf/2109.05067), [AI Explainability: How to Avoid Rubber-Stamping Recommendations (MIT Sloan)](https://sloanreview.mit.edu/article/ai-explainability-how-to-avoid-rubber-stamping-recommendations/), [HR Compliance Automation: stop "rubber stamping"](https://www.gaiacloud.com/hr-compliance-automation-rubber-stamping/)

---
*Pitfalls research for: unified casework workflow (auto-approval, cross-process queue, triage dashboard, risk flagging) added to the pEPR regulator prototype*
*Researched: 2026-06-15*
