---
phase: 30-risk-flagging-pipeline-at-scheme-scale
reviewed: 2026-06-15T00:00:00Z
depth: standard
files_reviewed: 3
files_reviewed_list:
  - app/lib/casework-engine.js
  - app/routes/v3/casework.js
  - scripts/gen-casework-poc.js
findings:
  critical: 0
  warning: 2
  info: 5
  total: 7
status: issues_found
---

# Phase 30: Code Review Report

**Reviewed:** 2026-06-15
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found

## Summary

Reviewed the Phase 30 risk-flagging pipeline: the scheme-scale signal engine
(`app/lib/casework-engine.js`), the casework route (`app/routes/v3/casework.js`),
and the deterministic fixture generator (`scripts/gen-casework-poc.js`).

The pipeline is well-isolated and behaves correctly against its generated
fixture. I verified the key project constraints directly:

- **Isolation (D-11 / E2E-03) holds.** `casework-engine.js` requires only
  `../data/casework-poc.json`; `casework.js` requires only the casework-engine
  lib. Neither file imports CoC main, CoC allocation, or per-process allocation
  tools, and neither reads/writes `coc-`/`mvp-coc-`/`m3-`/`mr3-`/`v2-allocations`
  session keys (grep-confirmed).
- **Copied-verbatim claim is accurate.** `buildSignals`, `buildCompareRows`,
  `parseUkDate`, `monthsBetween`, `TAG_CLASS`, `formatTonnes`, `formatMoney`
  match the originals in `org-single-view-poc.js` line-for-line, with only the
  documented additions (a `process` key on each signal, the new CH-mismatch
  signal).
- **Signal contract preserved.** Signals carry `{ severity, title, detail, href,
  linkText, process }` plus the decorated `.tag` — no opaque numeric score.
- **Engine output is correct.** 160 case units (40 producers x 4 processes),
  zero duplicate keys, 30/40 clean producers stay clean, exactly 10 flagged
  producers (75/25 producer split, matching D-02), all eight signal types fire.
- **Generator is deterministic** (re-run produces an identical file) and the
  `?debug=cases` branch returns `res.json(...)` of computed data, not HTML.

No blockers. Two warnings concern a data-correctness bug in the generator's
`chMismatch` recipe (mislabelled `replaces`/`submittedBy` due to an index shift
after `unshift`) and a latent null-safety gap in `buildCompareRows`. The rest
are low-severity quality notes.

## Warnings

### WR-01: `chMismatch` recipe mislabels `replaces` and `submittedBy` after `unshift` shifts the array

**File:** `scripts/gen-casework-poc.js:252-258`

**Issue:** The recipe `unshift`s the new non-matching nominee onto
`p.approvedPersons.people` at index 0, then builds `pendingChange` using
`p.approvedPersons.people[1].name` for both `replaces` and `submittedBy`. Because
the `unshift` has already shifted every element down by one, `people[1]` is no
longer the original delegated person — it is now the original **approved
person**. The clean producer starts with `people = [AP, DP]`; after `unshift` it
is `[nominee, AP, DP]`, so `people[1]` is the AP, not the DP.

Verified output for producer 38 (Verwood Ventures): the nominee "Hannah Wilson"
(type **Approved person**) is recorded as replacing "Roger Wilson" (also an
**Approved person**) and submitted by "Roger Wilson" — i.e. an approved person
nominating their own replacement. The intent (per the surrounding comments and
the clean-producer shape) was: the nominee replaces the existing **approved
person**, and the change is submitted by the **delegated person** (`people[2]`
after the unshift). The result is two "Approved person" entries and an
incoherent change record.

The Phase 30 engine itself is unaffected — it reads only `chMatch`, `name`, and
`type`, so the live CH-mismatch signal is correct. But `pendingChange` /
`changes` are latent data that a Phase 31 UI is likely to surface, where the
mislabelling will read as a self-nomination / duplicate-AP inconsistency.

**Fix:** Capture the references before mutating the array, so the index shift
cannot corrupt them:

```javascript
chMismatch: function (p) {
  p.approvedPersons._note = '...';
  const originalAp = p.approvedPersons.people[0].name; // AP being replaced
  const delegated = p.approvedPersons.people[1].name;  // DP submitting the change
  const nominee = pick(CONTACT_FIRST) + ' ' + pick(CONTACT_LAST);
  p.approvedPersons.people.unshift({ name: nominee, type: 'Approved person', role: 'Director', status: 'Awaiting verification', since: '—', chMatch: false });
  p.approvedPersons.pendingChange = { id: 'ch-mismatch', nominee: nominee, replaces: originalAp, submitted: '21 May 2026', submittedBy: delegated };
  p.approvedPersons.changes = [ { date: '21 May 2026', change: 'Change submitted — ' + nominee + ' nominated as approved person.' } ];
}
```

### WR-02: `buildCompareRows` calls the formatters and computes `absChange` without guarding a null/zero `previous`

**File:** `app/lib/casework-engine.js:104-128` (and the verbatim original it was copied from)

**Issue:** When a compare row has a falsy `previous` (0 or `null`), the function
correctly sets `change = null`, but it still:
- computes `absChange = Math.abs(r.current - r.previous)` — which is `NaN` when
  `previous` is `null`, and
- calls `formatTonnes(r.previous)` / `formatMoney(r.previous)`
  unconditionally (line 122). `formatTonnes(null)` throws
  `TypeError: Cannot read properties of null (reading 'toLocaleString')`,
  crashing `buildAllCases()` / `getSplit()` and, transitively, the
  `?debug=cases` route.

The current `casework-poc.json` fixture never has a null/non-numeric `previous`
(verified: 0 rows), so this does not fire today. It is a copied-verbatim defect
inherited from `org-single-view-poc.js`, but the casework engine now runs it
across 40 producers x 6 rows = 240 rows of generated data, widening the blast
radius if a future fixture revision (or a `previous: null` "new this year" row)
introduces one.

**Fix:** Guard the formatter and `absChange` for a missing previous value:

```javascript
const hasPrev = r.previous != null;
const change = hasPrev && r.previous ? ((r.current - r.previous) / r.previous) * 100 : null;
const absChange = hasPrev ? Math.abs(r.current - r.previous) : 0;
// ...
previous: !hasPrev ? '—' : (isMoney ? formatMoney(r.previous) : formatTonnes(r.previous)),
```

(If this is intentionally kept byte-identical to the source per the verbatim-copy
constraint, add a `previous` non-null invariant to the generator instead, and
note the coupling.)

## Info

### IN-01: `?debug=cases` "stateless" comment is imprecise — the persona is still written

**File:** `app/routes/v3/casework.js:24-27, 96-109`

**Issue:** The SESSION_KEYS comment states "the `?debug=cases` dump is stateless
... and writes no session state." The engine computation is indeed stateless,
but `applyPersonaForJourney(req, view)` runs on line 98 *before* the debug
branch and writes `req.session.data['currentUser']`. So `GET
/casework?debug=cases` does mutate session (it applies the team-lead persona).
Harmless and intended, but the comment overstates the statelessness.

**Fix:** Soften the comment, e.g. "the `?debug=cases` dump reads computed data
and writes no `cw-` feature state (the standard per-route persona is still
applied)."

### IN-02: Engine over-exports — only 3 of 12 exports are consumed externally

**File:** `app/lib/casework-engine.js:404-417`

**Issue:** Only `THRESHOLDS`, `buildAllCases`, and `getSplit` are referenced
outside the lib (by `casework.js`). The other nine exports (`PROCESS`,
`TAG_CLASS`, `parseUkDate`, `monthsBetween`, `buildCompareRows`, `buildSignals`,
`buildProducerSignals`, `periodFor`, `buildCaseItem`) are unused externally.
The module header lists a deliberately broad public surface for Phase 31, so
this is intentional rather than dead code — flagging only so the surface is a
conscious choice. Consider trimming to the consumed set (plus anything a unit
test needs) when Phase 31 lands.

**Fix:** No change required now; revisit the export list when Phase 31 confirms
which helpers it actually consumes.

### IN-03: `getSplit()` recomputes the entire case model, and `?debug=cases` builds it twice

**File:** `app/lib/casework-engine.js:389-402`; `app/routes/v3/casework.js:104-108`

**Issue:** `getSplit()` calls `buildAllCases()` internally. The `?debug=cases`
handler then calls both `engine.buildAllCases()` and `engine.getSplit()`,
running the full 40-producer engine pass twice per request. (Performance is out
of v1 review scope; noting only as a maintainability/clarity point, since the
two calls return overlapping data.)

**Fix:** Compute once and derive the split from it, e.g. have the route call
`buildAllCases()` once and pass the result into a `splitOf(cases)` helper, or
have `getSplit` accept an optional pre-built `cases` argument.

### IN-04: `failedFileCheck` recipe leaves the superseded original H1 2025 as `status: 'Accepted'`

**File:** `scripts/gen-casework-poc.js:186-199` (and `resubmitted`, 217-230)

**Issue:** Both recipes `unshift` a "Resubmitted — awaiting review" H1 2025 entry
whose `supersedes` points at the original H1 2025 ref, but they leave the
original entry's `status` as `'Accepted'` rather than `'Superseded'`. The
fixture therefore shows two H1 2025 entries, one "Accepted" and one
"Resubmitted — awaiting review", with no `'Superseded'` marker. The engine
output is still correct (the late check skips on `due`/date logic, and the
behaviour signal keys off `supersedes`), but the data does not exercise the
engine's `if (s.status === 'Superseded') return;` branch, and a UI listing the
history would show a stale "Accepted" row that has actually been superseded.

**Fix:** Set the original entry's `status` to `'Superseded'` when unshifting the
resubmission, so the fixture is internally consistent and exercises the
supersede branch.

### IN-05: `monthsBetween` over-counts elapsed time by up to ~1 month (inherited)

**File:** `app/lib/casework-engine.js:80-82`

**Issue:** `monthsBetween` is a pure calendar-month subtraction that ignores
day-of-month — e.g. 31 March -> 10 June reports `3` even though only ~2 months
10 days have elapsed. With `registrationMonthsWaiting: 3`, a registration
submitted near a month-end can flag a few days early. This is copied verbatim
from the source engine by design (D-11), so it is a pre-existing trait, not a
Phase 30 regression. Noted for awareness only; do not "fix" the copy in
isolation, or the engine diverges from its source.

**Fix:** None recommended in this lib (keep the verbatim copy). If the
over-count ever matters for sign-off, change it at the source engine and
re-copy.

---

_Reviewed: 2026-06-15_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
