# Merge allocation/ into main/ — migration plan

**Status:** Not started. Written 15 Jul 2026.
**Goal:** One `main/` folder holding all certificate-of-compliance work including allocation. `allocation/` deleted. Current main's superseded templates archived.
**Direction agreed:** Swap — allocation becomes main, current main is archived.

---

## How the swap actually works

A literal `rm -rf main && git mv allocation main` would lose real work, because **allocation is not a superset of main**. It is bigger (50 templates vs 19; a 154KB route file vs 77KB) but each folder is ahead in different places.

So the swap runs in this order:

1. **Bring main's superior content into `allocation/` first**, while both folders still exist.
2. Only once `allocation/` is genuinely a superset, **swap the folders**.
3. Archive what main had that is genuinely retired.

`main/snapshots/` (31 dated folders, Apr–Jul 2026) stays put throughout — it is the design history of the `/main/` URL space and survives the swap untouched.

### What allocation is ahead on — these win

| Asset | Why |
|---|---|
| `includes/submissions-tabs--allocation.njk` (438 ln) | Strict superset of main's `submissions-tabs.njk` (194 ln). Adds `renderRowsTable` macro, status column, sort keys, multi-select. |
| `includes/search-panel.njk` (185 ln) | Extracted generalisation of the search block still inlined at `main/certificates.njk:31–127`. |
| `includes/producer-type-sub-nav.njk` | Same — inlined at `main/certificates.njk:133–146`. |
| `includes/team-lead-list-body.njk` | The parameterised list page. `admin-user/certificates.njk` is 30 lines because of it. |
| `includes/activity.njk` | Timeline + case notes. No main equivalent. |
| `applyAcceptOverride` / `applyCancelOverride` (`allocation.js:129–190`) | Factored out; main-coc inlines the same logic in its handlers. |
| `buildPreviousCertificates` (`allocation.js:419–478`) | Same output as main's, but `_orgHash`/`_historicalDate`/`_historicalRef` replace three copy-pasted hash loops. |

### What main is ahead on — these must be ported in before the swap

| Asset | Why it cannot be dropped |
|---|---|
| **`cancel-certificate.njk`** | Main parameterises `producerType`/`producerTypeLower`/`docType`/`notMet`, swapping "Producer"→"Compliance scheme" and "PRNs"→"PRNs or PERNs". Allocation dropped those `{% set %}`s and hardcoded direct-producer wording — **it already shows "Producer…" and "PRNs" to compliance-scheme users.** Promoting allocation's copy ships that bug. **Keep main's file wholesale.** |
| **`enrichCertificates`** (`main-coc.js:114–219`) | Strict superset of allocation's (`:484–541`). Adds cancellation synthesis (151–175), `historyEntries` merge (139–141), `submissionTime` generation (191–201). |
| Accept/cancel **validation** (`main-coc.js:1404–1419`) | Error re-render logic allocation lacks. Combine with allocation's factoring — each file has half. |
| Sticky-footer variant (`main/certificate-details.njk:340–370`) | `?layout=sticky-footer` + `v3-sticky-actions`. No allocation equivalent. |
| `includes/detail-submission-history.njk` + `<h2>Current year</h2>` | Absent from all four allocation detail pages. |
| **`scenarios.json`** (5,901 B, populated) | `allocation/scenarios.json` is a 939 B stub — every `title`/`purpose` empty, `scenarios: []`. |
| `main/scenario.njk` (data-driven) | Delegates to `includes/scenario-panel.njk` + reads `scenarios.json`. Allocation's two `scenario.njk` hand-inline the whole panel. |
| Pages with no allocation counterpart | `regulator-index.njk` (the entry point), root `certificates.njk`, `historical-certificate-details.njk`, `cancelled-submission.njk`, `email-cancelled.njk`, `certificates--five-tabs.njk`, `certificates--sub-nav.njk`, `certificates--task-filters.njk` |
| `.snapshot.json` (16 pages / 11 entryPages) | Zero overlap with allocation's 10. Both sets must end up in the merged manifest. |

Note `allocation.js:421` already hardcodes `detailBase` to main's `/main/historical-certificate-details` — allocation routes users *into* main today.

---

## Phase 0 — Pre-flight

Do these before touching structure. Each is independently committable.

- [ ] **Commit the 4 dirty `certificate-details.njk`** (admin-user, basic-user, preassigned, self-organising) — currently `M` in the working tree.
- [ ] **Fix the live 500.** `allocation/self-organising/certificates.njk:27` reads `href="' + _mineHref + '">View ' submission' + (...)` — missing a `+`, stray quote. Broken by commit `3965697` ("case to submission etc") on 2026-07-07; a find/replace mangled the concatenation. Nunjucks compiles the whole template on first render, so the page 500s outright. It is linked live from `index.njk:210`. Verified: `parseAggregate: expected comma after expression`.
- [ ] **Delete 5 orphan includes** (199 lines, zero live references):
  `includes/compliance-progress-stats.njk`, `includes/email-preview.njk` (dup of main's; its own docblock admits it), `includes/view-toggle.njk`, `includes/allocation-panel-block.njk` (only reachable as the `or` default at `team-lead-list-body.njk:98`, and both callers pass an explicit `allocationPanelInclude`), `includes/allocation-stats.njk` (only included by `allocation-panel-block.njk:11`).
  The README bills `allocation-panel-block.njk` as "Panel region (live)" and `view-toggle.njk` as active — both wrong.
- [ ] **SCSS sweep** after the deletions: `v3-view-switch` belonged to `view-toggle.njk`; `v3-copy-row-btn` belongs to `archive/`.

---

## Phase 1 — Reconcile content inside allocation/

Make `allocation/` a true superset while both folders exist. This is the bulk of the work.

- [ ] **Collapse 4 → 1 on `certificate-details.njk`.** The four persona copies differ by only 34–56 diff lines (back-link href, docblock, copy nits) — they are not four independent files. Merge to one parameterised page driven by `journeyBase`.
- [ ] **Reconcile that one against main's 370-line version.** The differences are additive, not conflicting: take main's structure + sticky-footer block + `detail-submission-history`, and add allocation's `activity.njk`. Gate on a flag.
- [ ] **Keep main's `cancel-certificate.njk` wholesale.** See regression note above.
- [ ] **Collapse the easy root pairs via `journeyBase`.** Single structural driver across all of them: main hardcodes `"/" + version + "/certificates-of-compliance/main/..."`, allocation uses a route-supplied `journeyBase`. No persona branching in any.
  - `accept-certificate.njk` (36 diff lines / 5 hunks)
  - `cancel-certificate-email-preview.njk` (8 diff lines — **header comment only**, body byte-identical)
  - `includes/detail-action-buttons.njk` (33 / 6)
  - `cancel-certificate-check.njk` (47 / 10) — **blocked on a content decision, see below**
- [ ] **Point `main/certificates.njk` at `search-panel.njk` + `producer-type-sub-nav.njk`.** 151 → ~40 lines. Low-risk: `search-panel.njk`'s docblock says it *mirrors* main's panel — it was extracted *from* this code. Same `moj-search`, same JSON dataset block, same `data-results` container, same no-JS fallback.
- [ ] **Reconcile the tabs macros** — `main/includes/submissions-tabs.njk` (194) vs `submissions-tabs--allocation.njk` (438). 574 diff lines / 28 hunks, different macro signatures. **The one real rewrite in the job.** Allocation's macros win; main's callers pass the extra args.
- [ ] **Route basic-user + self-organising through `team-lead-list-body.njk`.** Both already set most of the params. self-organising's extra 45 lines are a success banner (L21–35 — *contains the parse bug*) and an `assignError` summary (L37–59) whose own comment says it "Mirrors the team-lead validation messages (team-lead-list-body.njk)". Hoisting both into the body include kills the duplicate and the bug together.
- [ ] **Data-drive the scenarios.** Populate `scenarios.json` from main's; delete the two hand-rolled `admin-user/scenario.njk` + `basic-user/scenario.njk`. Note `allocation/scenarios.json` carries `"assign": {"_status": "page-removed"}` — a tombstone for a page that no longer exists.
- [ ] **Merge `preassigned/` in** (agreed). 714 lines, 7 pages + 1 include, own domain (producers not certificates), own session bag (`m3-pa-allocations`), own two personas, shares zero includes. Goes into main/ as-is — it has no main counterpart to reconcile against.
- [ ] **Carry `examples/` across.** Not optional: `_pattern-allocation.html`, `_pattern-workload-overview.html` and `_pattern-submission-history.html` embed these four templates in **live iframes** (10 refs). Deleting them blanks three pattern-library pages silently — no 404. They're the only templates that extend `govuk-prototype-kit/layouts/govuk-branded.njk` and override `header`/`footer`/`skipLink` to strip chrome for iframing. Update the 10 iframe `src` paths in the same commit as the move.

### Content decisions — do not decide these alone

| Conflict | main | allocation |
|---|---|---|
| `cancel-certificate-check.njk` inset text | "…we'll cancel the {docTypeLower} and email the person who submitted it." | "…and email the person who submitted it **from the report packaging data service**." |
| Reg 43 summary key | *(h2 says "Regulation 43")* | admin-user: "Regulation 43 **requirements**"; other three: "Regulation 43" |
| Accepted/cancelled banner | — | admin-user has no trailing full stop; other three do |
| **Pending tab default sort** | **newest first** (`main-coc.js:387`) | **oldest first** (`allocation.js:846`) — README defends it: "clear the most overdue work first" |
| **`notSubmitted` predicate** | includes `|| cert.reviewStatus === 'Cancelled'` (`:399`) | does **not** (`:855–856`) — cancelled certs land in a different tab |

The last two are behaviour, not just wording, and **both READMEs document their version as deliberate**. Neither list builder is a superset of the other. This is the one genuine design decision in the merge.

Also: four copies of the status→tag mapping disagree *today* — `main-coc.js:309–328` (pending → "Submitted"/blue), `:427–443` (pending → "Pending"/blue, **no Cancelled branch**), `:460–481` (Cancelled → grey), `allocation.js:1140–1153`. Merging surfaces this rather than causing it. Fix deliberately.

---

## Phase 2 — Routes

Both files register on **one shared router** (`app/routes/v3/index.js:17`, `setupRouter("/v3")`) — no prefix isolation. main-coc registers at `:114`, allocation at `:117`. This is a merge of two flat path namespaces, not two mounted sub-apps. `main-coc.js` already owns four `/allocation/` paths (`:1194–1247`), so the split is already broken.

- [ ] **Rehome `getCaseworkerActiveItems`** (`allocation.js:3249–3285`, exported `:3286`). `app/routes/v3/basic-user-homepage.js:28` does a **top-level** `require('./allocation')` destructure. Delete the module without rehoming this and the app **fails at require-time — a hard startup crash**, not a silent degradation.
- [ ] **Collapse `mvp-cancel-reason` / `m3-cancel-reason` to one key. Highest-consequence item in the plan.** Two identical 5-step cancel wizards (`main-coc.js:1515→1608`; `allocation.js:1540→1589` and again `:2290→2344`) write the same value to different keys. Collapse the routes without collapsing the key and a cancellation started in one flow and finished in the other **silently falls back to the `'incorrect-signer'` default — a wrong cancellation reason emailed to a producer.**
- [ ] **Session key policy.** Recommended split, since other folders (dashboard, auto-accept, historical-certificates, notifications) already read the `mvp-coc-*` family:
  - `mvp-coc-*` = certificate review state, shared across folders. **`mvp-coc-status-overrides` must keep its name** — it is the designed crossover, declared in both SESSION_KEYS maps (`main-coc.js:42`, `allocation.js:34`).
  - `m3-*` = allocation state (`m3-allocations`, `m3-dn-allocations`, `m3-pa-allocations`, `m3-case-comments`, …).
  - Collapse the parallel one-time banners — `mvp-coc-accept-success`/`m3-accept-success` and `mvp-coc-cancel-success`/`m3-cancel-success` — or a merged accept handler fires **two banners**.
  - Make `mvp-coc-deadline-passed` explicit: allocation reads it as a **raw string literal** at `:1433, 2048, 2435, 2969` without declaring it; only main-coc writes it (`:1707`). The merge should improve this, not preserve it.
- [ ] **Adopt main's `enrichCertificates`** wholesale; delete allocation's.
- [ ] **Delete one copy of `CANCEL_REASON_TEMPLATES` + `fillReasonTokens`** — `main-coc.js:54–83` and `allocation.js:85–114` are **byte-identical**. `allocation.js:74–81` says so outright: *"Duplicated from mvp-coc.js … If you edit either copy, edit both."*
- [ ] **Take allocation's `applyAcceptOverride`/`applyCancelOverride` factoring + main's validation.**
- [ ] **Decide `currentUser` stamping explicitly.** `allocation.js` calls `applyPersonaForJourney` (`:1267–1278`) **38 times**, overwriting the single global `currentUser` slot set by the middleware at `index.js:89–99`. `main-coc.js` only *reads* it (`:1425`, `:1577`) to stamp `reviewedBy`. **This coupling already exists**: visit `/allocation/admin-user/certificates` then accept on `/main/certificate-details`, and the acceptance records as Rachel Adams, not the default Sarah Sheridan. Merging doesn't create it — it makes it easy to lose track of, because every `applyPersonaForJourney` call becomes an invisible input to the audit trail. Treat "which persona stamps `reviewedBy`" as a decision, not a side effect.
- [ ] **Watch the wildcard.** `main-coc.js:946` (`GET /certificates-of-compliance/:capability/:iteration/:page`) structurally matches allocation list paths and registers *first*. It is defused only by the guard at `:951` (`next()` unless a `.iteration.json` marker exists — and **zero exist** anywhere under CoC views) plus registration order. Both conditions are easy to disturb in a merge that reorders registration.

---

## Phase 3 — The swap

- [ ] Move allocation's reconciled content into `main/`.
- [ ] Archive main's genuinely-retired templates.
- [ ] **`main/snapshots/` stays** — 31 dated folders, Apr–Jul 2026, the design-history evidence.
- [ ] Merge `.snapshot.json`: allocation's 10 pages + labels into main's 16 pages / 11 entryPages, plus main's `tabFallbacks`/`pathFallbacks`/`formTransitions`/`deadHrefs` and allocation's 4 `deadHrefs`.
- [ ] `main/.capability.json` is **0 bytes**; allocation's pins `baseSha: 1ce782c4…`, `baseDate: 2026-05-28`. **Nothing in the repo reads either** — dead metadata from the retired workspace tool. Fill main's or delete both.
- [ ] `allocation/snapshots/` — 20 dated bundles, 228 HTML files. Surfaced at `GET /snapshots` via `findSnapshotBundles()` (`app/routes.js:815–819`), discovery is dynamic. Decide: carry across or drop. Older bundles (05-07 → 06-09) still use pre-rename `team-lead-*`/`caseworker-*` filenames.
- [ ] `archive/` — **leave as-is** (agreed). 1,157 lines, already routed from `main-coc.js:1194–1222` and linked from `index.njk:303/307/311` as options A/B/C. Arguably already "in main".

---

## Phase 4 — Reference sweep

**38 files reference allocation from outside the folder.** Ranked by risk:

- [ ] **`app/routes/v3/allocation.js`** — 197 occurrences; 71 route registrations, 38 `res.render` calls.
- [ ] **`app/views/v3/caseworking/compliance-checking/includes/producer-section-coc.njk:13`** — a **live link from a different capability** into `allocation/admin-user/certificate-details`. Nothing in caseworking advertises this dependency.
- [ ] **`app/docs/shared/reference/_pattern-{allocation,workload-overview,submission-history}.html`** — 10 live iframes into `allocation/examples/*`. Break silently.
- [ ] **`app/views/index.njk`** — 9 links across 3 cards (the front door): `:195/196/197` (admin-user, basic-user, activity-timeline), `:210/211` (self-organising, preassigned queue), `:303/307/311` (archive A/B/C), `:487` (preassigned). The index is **hand-authored Nunjucks** — there is no `iterations.js`.
- [ ] **`app/routes/v3/main-coc.js:1194–1222`** — the four `allocation/archive/*` routes.
- [ ] **`scripts/capture-allocation-sitemaps.js:34–36`** — one constant, but regenerates the two sitemap docs linked from `index.njk:200–201`.
- [ ] **Docs library (9 files):** `flows/allocation.flow.json` (15 refs) + `flows/allocation.html` (14), `audits/{admin,basic}-user-allocation-sitemap.html` (8 each), `design-options/allocation-panel-design-options.html` (3 — each says "Now live"), `requirements/allocation-roles-and-requirements.html` (4), `reference/V3_SCENARIOS_EDIT_GUIDE.md:23`.
- [ ] **Docs describing the structure:** `CLAUDE.md:97` (folder list) and `:158` (cites `submissions-tabs--allocation.njk` as the working MoJ reference and `allocation/assign.njk` as broken — **`assign.njk` doesn't exist**), `CLAUDE-AGENTS.md:24/48/65/69/204`, `app/views/v3/VERSION.md:3/17/29/47/60` (`:47` is already stale — links `/allocation/dashboard`, which never existed).
- [ ] **`.claude/agents/cross-folder-consistency-checker.md`** — the most folder-coupled file; names `allocation/` at 14 lines and **still treats `mvp/` as canonical** (`:36/44/45`) though the folder is now `main/`. Already stale.

**Self-healing — no action:** `scenarios.js` + `scaffold-scenarios.js` (dir-scan, `SKIP_FEATURES` only excludes `exploration`), `scripts/snapshot/registry.js:93` (auto-discovers manifests), `app/routes.js:818`.
**Already dead:** `.capability.json`, `scripts/snapshot/.hash-cache.json`, `.claude/skills/confluence-snapshot/examples/team-lead-allocation.capture.js` (pre-rename paths).
**Unaffected:** `manage-registration-allocation.js`, `manage-enrolment-allocation.js`, `manage-packaging-data-allocation.js` — they mirror allocation **by convention only**, zero code sharing, each defines its own `getCaseworkerActiveItems`. `app/lib/allocation.js` is a red herring — v2-only, neither v3 file imports it. Same for `app/lib/rbac.js`.

---

## Phase 5 — Docs

- [ ] Fold `allocation/README.md` into `main/README.md`. **Its folder tree (L42–68) is stale**: claims `assign.njk` (doesn't exist), bills `allocation-panel-block.njk` as live (unreachable) and `view-toggle.njk`/`compliance-progress-stats.njk` as active (orphans); omits `preassigned/`, `examples/`, `certificates-hybrid-panel.njk`, `cancel-certificate-email-preview.njk`.
- [ ] Fix two doc/code contradictions found en route:
  - README L85 says allocation accept/cancel lives only under `/allocation/basic-user/...`. In fact **all three** personas have full route sets (`allocation.js:1466`, `:2215`, `:2546`) — 9 routes, 3 templates.
  - `admin-user/certificate-details.njk`'s docblock says *"Team lead doesn't accept/cancel — links to basic user view to act"*, but it includes `detail-action-buttons.njk` at L215 with `journeyBase` pointing at admin-user's **own** accept/cancel routes.
  - README names the preassigned coordinator **Owen Davies**; `allocation.js:1254` says **Mark Reynolds**.
- [ ] `main/scenarios.json:45` says *"Case allocation - This will be done via tracking spreadsheets, but will form part of the next iteration"* — contradicted by this merge.
- [ ] Update `CLAUDE.md:97` folder list and `:158` MoJ reference path.

---

## Sequencing summary

```
Phase 0  Pre-flight        commit dirty · fix the 500 · delete 5 orphans · SCSS sweep
Phase 1  Reconcile         4→1 details · vs main · collapse pairs · tabs rewrite · list body · scenarios · preassigned · examples
Phase 2  Routes            rehome getCaseworkerActiveItems · collapse cancel-reason · session keys · dedupe
Phase 3  Swap              move · archive · merge manifests
Phase 4  References        38 files
Phase 5  Docs              READMEs · CLAUDE.md · agent defs
```

Commit in small feature-scoped increments throughout — one logical change per commit, direct to main, no feature branch.

---

## Open decisions

1. The 5 content conflicts in Phase 1 (inset text, Reg 43 key, banner full stops, **pending sort direction**, **notSubmitted predicate**).
2. Which persona stamps `reviewedBy` after the merge.
3. Whether `allocation/snapshots/` (20 bundles) carries across.
4. `certificates-hybrid-panel.njk` (27 ln, routed, linked only from the design-options doc, which says "Now live") — keep, or delete and repoint the doc.
