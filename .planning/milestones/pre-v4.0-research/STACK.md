# Technology Stack: v3.0 CoC MVP

**Project:** Regulator Responsibility Prototype -- CoC MVP
**Researched:** 2026-03-24
**Scope:** Stack additions/changes for MVP features ONLY. Base stack and existing v3 exploration code are validated and unchanged.

## Executive Summary

The MVP requires **no new npm dependencies**. The existing stack (Prototype Kit 13.18.1, GOV.UK Frontend 5.13.0, MoJ Frontend v8, Express, Nunjucks) and existing shared libraries (`coc-utils.js`, `coc-filtering.js`, `companies-house.js`, `person-validator.js`) cover every MVP feature. The work is:

1. A new route file for the MVP subsection
2. Data model extensions to `certificates.json` (3 new fields)
3. Session data extensions for audit trail (2 new fields per override)
4. One new utility function added to `coc-utils.js`
5. One new Nunjucks filter for timestamp formatting

---

## No New Dependencies Required

Every MVP feature maps to existing capabilities:

| MVP Feature | Covered By | Changes Needed |
|---|---|---|
| Certificate list with met/not met sorting | `coc-utils.js` `getObligationStatus()` + native Array `.sort()` | None |
| Certificate detail with obligation progress | `coc-utils.js` `getMaterialBreakdown()` + `govukTable` | None |
| Contact details and signer info | Existing `cert.contact` and `cert.signer` fields + `govukSummaryList` | None |
| Accept flow (inc. resubmissions) | Existing session override pattern in `coc-status-overrides` | Extend with audit fields |
| Cancel flow (inc. resubmissions) | Existing cancel route pattern with reason/note | Extend with audit fields |
| Cancellation notification | `govukPanel` or notification banner (display only, not sent) | Template only |
| Public register compliance column | `govukTag` in list table | Add field to data |
| Audit trail (regulator ID, timestamp) | Session overrides + activity log | Add 2 fields |

---

## Data Model Extensions

### certificates.json -- 3 New Fields

Add to relevant certificate records (not all -- only those needed for resubmission/public register scenarios):

| New Field | Location | Type | Purpose | Example |
|---|---|---|---|---|
| `publicRegisterStatus` | Certificate root | `string \| null` | Compliance column for public register view | `"compliant"`, `"non-compliant"`, `null` |
| `isResubmission` | Certificate root | `boolean` | Flag for certificates that replace a cancelled one | `true` |
| `previousSubmissionDate` | Certificate root | `string \| null` | Original submission date before resubmission | `"28 Jan 2027"` |

**Why these fields, not session-only:** The list page needs to display public register status and identify resubmissions from seed data without requiring a prior action in the session. Session overrides handle runtime state changes; JSON handles seed state.

**What stays unchanged:** All existing fields (`orgId`, `orgName`, `type`, `submissionStatus`, `submissionDate`, `reviewStatus`, `reviewDate`, `reviewedBy`, `signer`, `materials`, `history`, `contact`, `companyNumber`, `complianceYear`, `assignedTo`). The existing data shape is stable.

**Confidence:** HIGH -- follows established pattern. Existing records already have 15+ fields; adding 3 more is trivial.

### Session Overrides -- 2 New Audit Fields

Extend the existing `coc-status-overrides[orgId]` object:

| Field | Current | New for MVP |
|---|---|---|
| `reviewStatus` | Yes | Unchanged |
| `actionDate` | Yes (human-readable) | Unchanged |
| `reviewedBy` | Yes (display name) | Unchanged |
| `reason` | Yes (cancel reason label) | Unchanged |
| `cancelNote` | Yes | Unchanged |
| `resubmissionRequested` | Yes | Unchanged |
| **`regulatorId`** | -- | **NEW**: Regulator ID string for audit (e.g., `"sarah-sheridan"`) |
| **`actionTimestamp`** | -- | **NEW**: ISO 8601 timestamp for audit (e.g., `"2027-03-24T14:32:00.000Z"`) |

**Source of `regulatorId`:** `req.session.data['currentUser'].id` -- already available in all routes via `team-config.json` seeding.

**Source of `actionTimestamp`:** `new Date().toISOString()` -- native JavaScript, no library needed.

**Confidence:** HIGH -- the override object is already written and read in the existing accept/cancel POST handlers. Adding two properties is a one-line change per handler.

---

## Route Architecture for MVP Subsection

### Decision: New Route File, Separate Views Folder

| Aspect | Choice | Rationale |
|---|---|---|
| Route file | `app/routes/v3/mvp-certificates.js` | Keeps MVP routes distinct from the 1,435-line exploration file |
| View folder | `app/views/v3/mvp/` | Clear separation; stakeholders navigate to `/v3/mvp/` for the deliverable |
| URL prefix | `/v3/mvp/certificates` | Distinct URL space; no collision with `/v3/certificates-of-compliance/` |
| Session key prefix | `mvp-coc-` | Prevents session state bleed between exploration and MVP |
| Registration in index | One `require()` line in `app/routes/v3/index.js` | Follows established pattern |

### Route Map

```
app/routes/v3/mvp-certificates.js

GET  /mvp/certificates                     -- List page (met/not met sorting)
POST /mvp/certificates                     -- Filter form submission

GET  /mvp/certificates/details             -- Detail page (?orgId=)
GET  /mvp/certificates/accept              -- Accept confirmation page
POST /mvp/certificates/accept              -- Accept action
GET  /mvp/certificates/cancel              -- Cancel form page
POST /mvp/certificates/cancel              -- Cancel action + audit
GET  /mvp/certificates/cancel-notification -- Notification content preview
```

**Why not extend the existing route file:** The existing `certificates-of-compliance.js` is 1,435 lines containing 7 filter design variants, 3-tab logic, email template flows, and allocation seeding. The MVP is deliberately simpler (single list, no tabs, no email flow). A separate file keeps both prototypes independently navigable and avoids accidentally breaking exploration routes during MVP development.

**Confidence:** HIGH -- `app/routes/v3/index.js` already aggregates multiple route modules. Adding one more follows the exact same pattern.

---

## Shared Library Changes

### Extend: `app/lib/coc-utils.js` -- Add `recordAuditEntry`

One new exported function:

```javascript
/**
 * Record an audit entry for a certificate action.
 * Writes regulatorId and timestamp to status overrides,
 * and appends to the activity log.
 *
 * @param {object} sessionData - req.session.data
 * @param {string} orgId - Certificate org ID
 * @param {string} action - Action type ('Accepted', 'Cancelled')
 * @param {object} details - { reviewedBy, reason, cancelNote, resubmissionRequested }
 * @param {object} currentUser - { id, name } from session
 */
function recordAuditEntry(sessionData, orgId, action, details, currentUser) { ... }
```

**Why here, not a new file:** Both exploration and MVP routes perform accept/cancel actions that should record audit data. Centralising in the existing `coc-utils.js` avoids duplication. The function is pure (takes session data as parameter, returns nothing, mutates session) -- consistent with the module's existing style.

**No other library changes needed.** `coc-filtering.js`, `companies-house.js`, `person-validator.js`, `registration-filtering.js` are all consumed as-is.

**Confidence:** HIGH -- follows the module's pattern of pure utility functions.

### No Change: All Other Libraries

| Library | MVP Usage | Changes |
|---|---|---|
| `coc-filtering.js` | MVP uses simpler sorting (met/not met), may not use full filter panel | None -- MVP can use a subset or inline sorting |
| `companies-house.js` | Signer validation on detail page | None |
| `person-validator.js` | Signer CH match/mismatch display | None |
| `registration-filtering.js` | `buildPagination` if list exceeds page size | None |
| `allocation.js` | Not used in MVP (no allocation feature in scope) | None |
| `prn-obligations.js` | Not directly used in MVP (obligations come from `certificates.json` materials) | None |

---

## Nunjucks Filter Addition

### `formatDateTime` in `app/filters.js`

| Filter | Input | Output | Purpose |
|---|---|---|---|
| `formatDateTime` | ISO timestamp string | `"14:32 on 24 March 2027"` | Audit trail display |

**Implementation:** ~5 lines using native `Date` methods and `toLocaleDateString('en-GB', ...)`. No date library needed.

**Why a filter:** Timestamps appear in audit trail rows, detail page headers, and activity log entries. A filter keeps templates clean: `{{ entry.actionTimestamp | formatDateTime }}`.

**Confidence:** HIGH -- `filters.js` already has `numComma` following the same pattern.

---

## What NOT to Add

| Suggestion | Why Not |
|---|---|
| New JSON data file for MVP | Reuse `certificates.json`. MVP and exploration share the same source data -- they differ in presentation and route logic, not data. Adding `publicRegisterStatus`, `isResubmission`, `previousSubmissionDate` to existing records is cleaner than a parallel file. |
| Separate audit trail JSON file | The activity log already lives in session at `coc-activity-log`. Adding a static JSON seed file would duplicate data. Use the existing `buildSeedActivityLog()` function pattern for MVP-specific seeds. |
| `notifications-node-client` usage | Already in `package.json` but MVP cancellation notification is display-only (show what would be sent). RPD has no notification infrastructure. The template renders on screen; no email is actually sent. |
| State management library | Session storage is the Prototype Kit way. The existing `coc-status-overrides` + `coc-activity-log` pattern handles all state transitions. |
| Database (SQLite, etc.) | Prototype for user research. JSON + session is the convention. No persistence needed beyond the session. |
| Additional CSS or charting libraries | GOV.UK Frontend utility classes + existing `_v3.scss` handle all layout. Obligation progress is shown as tables and tags, not charts. |
| `moment.js` / `luxon` / `date-fns` | One ISO timestamp format operation does not justify a dependency. `new Date().toISOString()` and `toLocaleDateString()` cover everything. |
| New MoJ components | Already using `mojSubNavigation`, `mojFilter`, `mojSortableTable` in exploration. MVP may use fewer components (simpler UI). No new MoJ patterns needed. |

---

## Integration Points

### Route Registration

```javascript
// app/routes/v3/index.js -- add one line:
require('./mvp-certificates.js')(router)
```

### Layout Inheritance

MVP views extend the same layout as exploration views:
```nunjucks
{% extends "layouts/v3.njk" %}
```
No layout changes needed.

### Navigation

Add MVP link to `app/views/v3/regulator-index.njk` (the v3 landing page) so stakeholders can navigate to the MVP section alongside existing exploration prototypes.

### Shared Data Flow

```
certificates.json (static seed)
  --> getAllCertificates() enrichment (coc-utils functions)
    --> Session overrides (coc-status-overrides) with audit fields
      --> Template rendering
```

MVP reuses the same data pipeline as exploration. The only difference is the route file that calls it and the templates that display it.

---

## File Structure Summary

```
Changes (new or modified):

app/
├── routes/v3/
│   ├── index.js                    # MODIFY: add require for mvp-certificates
│   └── mvp-certificates.js         # NEW: MVP route handlers
├── views/v3/
│   └── mvp/
│       ├── certificates.njk        # NEW: MVP list page
│       ├── certificate-details.njk # NEW: MVP detail page
│       ├── accept-certificate.njk  # NEW: Accept confirmation
│       ├── cancel-certificate.njk  # NEW: Cancel form
│       └── cancel-notification.njk # NEW: Notification preview
├── lib/
│   └── coc-utils.js                # MODIFY: add recordAuditEntry function
├── data/
│   └── certificates.json           # MODIFY: add 3 fields to relevant records
├── filters.js                      # MODIFY: add formatDateTime filter
└── assets/sass/
    └── _v3.scss                    # MODIFY: add MVP-specific styles if needed
```

**No new files in `app/lib/`, `app/utils/`, or `app/data/` beyond what's listed.**

---

## Sources

- Existing codebase analysis: `app/routes/v3/certificates-of-compliance.js` (1,435 lines), `app/lib/coc-utils.js`, `app/lib/coc-filtering.js`, `app/data/certificates.json` -- HIGH confidence (direct code inspection)
- `CLAUDE.md` architecture principles and coding conventions -- HIGH confidence (project documentation)
- `.planning/PROJECT.md` constraints: "no changes to the stack" -- HIGH confidence (project constraint)
- `package.json` current dependency versions -- HIGH confidence (codebase)
- Session override pattern analysis from existing accept/cancel POST handlers -- HIGH confidence (working code)

---

*Stack research for v3.0 CoC MVP milestone: 2026-03-24*
