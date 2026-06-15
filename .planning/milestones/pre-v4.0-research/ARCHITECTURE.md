# Architecture Patterns

**Domain:** CoC MVP integration within existing v3 GOV.UK Prototype Kit version
**Researched:** 2026-03-24
**Overall confidence:** HIGH -- recommendations grounded in existing codebase conventions, file-by-file analysis of v3 routes/views/libs

## Recommended Architecture

The MVP lives as a **parallel subsection within v3**, not a new version. The existing v3 `certificates-of-compliance/` folder contains 7 filter variant explorations and a feature-rich detail page with email, notes, allocation, and activity log. The MVP strips this back to the Increment 1 requirements: list, detail, accept, cancel, cancellation notification, and public register compliance column.

The key architectural decision: **the MVP gets its own route module, view subfolder, and (where needed) its own includes, but reuses the same shared libs and data files.** This avoids duplicating logic while keeping the MVP cleanly separable from exploration work.

### Why a subfolder, not a new version

1. **GOV.UK Prototype Kit v13 auto-serves views as GET routes.** A file at `views/v3/mvp/coc/list.njk` is automatically available at `/v3/mvp/coc/list`. No route registration needed for GET pages.
2. **The v3 router is already mounted at `/v3`** via `govukPrototypeKit.requests.setupRouter("/v3")`. All MVP routes under `/v3/mvp/` inherit this mount automatically.
3. **Session data is shared across the v3 mount.** The MVP can read `certificates.json` via the same data loader, apply the same session override pattern, and use the same `currentUser` middleware already in `routes/v3/index.js`.
4. **Stakeholders get a clean entry point** (`/v3/mvp/coc/`) separate from the exploration variants, without needing a separate version config in `app/config.json`.

### High-level component map

```
NEW FILES                                    REUSED (no changes)
-----------------------------------------    -----------------------------------------
app/routes/v3/mvp-coc.js                     app/lib/coc-utils.js
app/views/v3/mvp/                            app/lib/coc-filtering.js
  coc/                                       app/data/certificates.json
    list.njk                                 app/data/team-config.json
    detail.njk                               app/views/layouts/v3.njk
    accept.njk
    cancel.njk                             MODIFIED FILES
    cancel-notification.njk                -----------------------------------------
    public-register.njk                    app/routes/v3/index.js (add 1 line)
  includes/
    mvp-nav.njk
    mvp-materials-table.njk
    mvp-activity-log.njk

app/assets/sass/_v3-mvp.scss
```

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `mvp-coc.js` (route) | All MVP routes: list with filtering, detail with materials/signer/contact, accept POST, cancel POST, notification page, public register | `certificates.json`, `coc-utils.js`, `coc-filtering.js`, `team-config.json` |
| `coc-utils.js` (lib, existing) | Pure functions: obligation status, auto-accept candidacy, material breakdown, needs-attention flag | Called by MVP routes, no changes needed |
| `coc-filtering.js` (lib, existing) | Filter extraction, application, active-check, clear -- uses `coc-` session prefix | Called by MVP routes; MVP uses `mvp-coc-` session prefix to avoid collision with exploration filters |
| `mvp-nav.njk` (include) | Navigation component to switch between MVP pages and link back to exploration | Rendered in MVP templates |
| `mvp-materials-table.njk` (include) | Simplified per-material obligation table for detail page | Receives `breakdown` array from route |
| `mvp-activity-log.njk` (include) | Audit trail display showing regulator actions with ID and timestamp | Receives `activityLog` array from route |

### Data Flow

```
certificates.json
       |
       v
mvp-coc.js (route handler)
       |
       +-- coc-utils.getObligationStatus() --> enriched cert objects
       +-- coc-utils.getMaterialBreakdown() --> per-material arrays
       +-- coc-filtering.filterCocCertificates() --> filtered list
       |
       +-- session overrides (accept/cancel actions)
       |       stored in req.session.data['mvp-coc-status-overrides']
       |
       +-- activity log entries
       |       stored in req.session.data['mvp-coc-activity-log']
       |
       v
  Nunjucks templates (views/v3/mvp/coc/*.njk)
```

## Integration Points

### 1. Route Registration (1-line change)

In `app/routes/v3/index.js`, add:

```javascript
const { registerMvpCocRoutes } = require('./mvp-coc');
// ... after other registrations
registerMvpCocRoutes(router);
```

This follows the exact pattern used by all existing v3 route modules (`registerCocRoutes`, `registerManageRegistrationRoutes`, etc.).

### 2. Session Key Namespacing

The exploration prototype uses session keys prefixed with `coc-` (e.g., `coc-organisation-name`, `coc-submission-status`) and `v3-coc-` (e.g., `v3-coc-allocations`, `coc-status-overrides`). The MVP must use a different prefix to prevent filter/state collision.

| Purpose | Exploration Key | MVP Key |
|---------|----------------|---------|
| Filter: org name | `coc-organisation-name` | `mvp-coc-organisation-name` |
| Filter: submission status | `coc-submission-status` | `mvp-coc-submission-status` |
| Status overrides | `coc-status-overrides` | `mvp-coc-status-overrides` |
| Activity log | `v3-coc-activity-log` | `mvp-coc-activity-log` |
| Allocations | `v3-coc-allocations` | Not needed (MVP has no allocation) |
| Banner flags | `coc-accept-banner` | `mvp-coc-accept-banner` |

This means the MVP cannot directly reuse `getCocFilterValues()` from `coc-filtering.js` without modification. Two options:

**Option A (recommended): Wrapper function in the route file.** Write a small `getMvpFilterValues(sessionData)` that reads from `mvp-coc-*` keys and returns the same shape object that `filterCocCertificates()` expects. This avoids modifying the shared lib.

**Option B: Add prefix parameter to coc-filtering.js.** Add an optional `prefix` parameter to `getCocFilterValues()`. This is cleaner long-term but modifies shared code that exploration depends on.

Use Option A. It is two lines of code and zero risk to the existing exploration.

### 3. Shared vs MVP-Specific Code

| Code | Reuse? | Why |
|------|--------|-----|
| `coc-utils.js` (all 4 functions) | YES, directly | Pure functions, no session state, no side effects |
| `coc-filtering.filterCocCertificates()` | YES, directly | Takes any array + filter object, no session coupling |
| `coc-filtering.getCocFilterValues()` | NO, wrap it | Hardcoded `coc-` session key prefix |
| `coc-filtering.clearCocFilters()` | NO, write MVP version | Hardcoded `coc-` session key prefix |
| `getAllCertificates()` (in route file) | EXTRACT to lib | Currently a local function in `certificates-of-compliance.js`, needed by MVP too |
| `buildSeedActivityLog()` | NO, write MVP version | Exploration seeds are too detailed; MVP needs simpler audit trail data |
| `getAllRegulators()` | EXTRACT to lib | Currently local to route file, useful for MVP audit trail display |
| `buildListPageContext()` | NO | Too coupled to exploration variants (7 filter paths, scenario mode, tab-specific logic) |
| Exploration includes (`detail-materials.njk`, etc.) | NO, write simpler versions | Exploration includes have variant-specific logic and styling |

**Extraction recommendation:** Move `getAllCertificates()` and `getAllRegulators()` from `certificates-of-compliance.js` into `coc-utils.js` as shared functions. Both are pure (or near-pure) and useful to both exploration and MVP. This is a safe refactor -- the exploration route file would import them instead of defining them locally.

### 4. Layout and Navigation

The MVP uses the same `v3.njk` layout (which extends `main.html`). No new layout file needed. The `bodyClasses = version` setting means CSS scoped with `.v3 { }` applies to both exploration and MVP pages.

For navigation between exploration and MVP, add a simple `mvp-nav.njk` include that renders a GOV.UK back link or breadcrumb. The index page at `/v3/mvp/coc/` should link to the list. The exploration's regulator index (`/v3/regulator-index`) should gain a link to `/v3/mvp/coc/list` labelled "CoC MVP".

### 5. Data: Same Source, Different Presentation

Both exploration and MVP read from `certificates.json`. The MVP does not need new data fields. The existing data structure already contains everything needed for Increment 1:

- `submissionStatus`, `reviewStatus` -- list page status columns
- `materials` object -- per-material obligation breakdown
- `signer` object -- signer name, role, signed date
- `contact` object -- contact details
- `history` array -- prior year outcomes

**What the MVP adds that the exploration did not model:**

1. **Audit trail with regulator ID and timestamp.** The exploration's activity log uses name strings (`"Sarah Sheridan"`). The MVP should store the `currentUser.id` alongside the name and capture `new Date().toISOString()` for timestamp precision. The seed activity log function should generate entries with both fields.

2. **Public register compliance column.** This is a new page showing a simplified table of all orgs with a compliance status column. No new data needed -- derived from `submissionStatus` + `reviewStatus` + `obligationStatus`.

3. **Cancellation notification content.** When a cert is cancelled, the MVP needs to display a "notification sent" confirmation page showing the cancellation reason. This is session state only -- store the reason in `mvp-coc-cancel-reason-{orgId}` and display it on the confirmation page.

## Patterns to Follow

### Pattern 1: Route Module Registration

**What:** Each feature area exports a `register*Routes(router)` function that receives the shared v3 router.

**When:** Always. This is the established v3 convention.

**Example:**
```javascript
// app/routes/v3/mvp-coc.js
function registerMvpCocRoutes (router) {
  const basePath = '/mvp/coc'

  router.get(basePath + '/list', function (req, res) {
    // ... build context
    res.render('v3/mvp/coc/list', context)
  })

  // ... other routes
}

module.exports = { registerMvpCocRoutes }
```

### Pattern 2: Session Override for Actions

**What:** Store action outcomes (accept/cancel) as session overrides keyed by `orgId`, rather than modifying `certificates.json`. The list/detail pages merge these overrides onto the base data before rendering.

**When:** For all accept and cancel actions.

**Example:**
```javascript
router.post(basePath + '/accept', function (req, res) {
  var orgId = req.body['orgId']
  var overrides = req.session.data['mvp-coc-status-overrides'] || {}
  overrides[orgId] = {
    reviewStatus: 'Accepted',
    reviewedBy: req.session.data['currentUser'].name,
    reviewedById: req.session.data['currentUser'].id,
    actionDate: todayFormatted(),
    actionTimestamp: new Date().toISOString()
  }
  req.session.data['mvp-coc-status-overrides'] = overrides

  // Add audit trail entry
  var log = req.session.data['mvp-coc-activity-log'] || {}
  var entries = log[orgId] || []
  entries.push({
    date: todayFormatted(),
    timestamp: new Date().toISOString(),
    userId: req.session.data['currentUser'].id,
    user: req.session.data['currentUser'].name,
    type: 'Accept',
    subject: 'Certificate accepted'
  })
  log[orgId] = entries
  req.session.data['mvp-coc-activity-log'] = log

  req.session.data['mvp-coc-accept-banner'] = orgId
  res.redirect('/' + version + basePath + '/detail?orgId=' + orgId)
})
```

### Pattern 3: Temporary Banner Flags

**What:** Set a session flag before redirect, display a success/notification banner on the target page, then clear the flag so it only shows once.

**When:** After accept, cancel, or any state-changing action.

**Example:**
```javascript
// In route handler (after action):
req.session.data['mvp-coc-accept-banner'] = orgId

// In subsequent GET handler:
var bannerOrgId = req.session.data['mvp-coc-accept-banner']
if (bannerOrgId) {
  context.showAcceptBanner = true
  delete req.session.data['mvp-coc-accept-banner']
}
```

### Pattern 4: Resubmission Handling

**What:** When a cancelled cert is resubmitted, reset its override to `Pending` so it re-enters the review queue. The activity log retains the full history (original accept/cancel plus resubmission).

**When:** For the "accept resubmission" and "cancel resubmission" user stories.

**Example:** Use a "resubmit" action route that clears the override for a given orgId and adds a "Resubmitted" entry to the activity log. In the prototype, this is triggered by a link/button on the detail page (available when status is "Cancelled").

## Anti-Patterns to Avoid

### Anti-Pattern 1: Sharing Template Includes Between Exploration and MVP

**What:** Importing exploration includes (e.g., `detail-materials.njk`) into MVP templates.

**Why bad:** Exploration includes contain variant-specific conditional logic, MoJ sub-nav wiring, and styling that does not apply to the MVP. Changes to exploration includes during ongoing design work would break the MVP.

**Instead:** Write simpler MVP-specific includes. They will be shorter (the exploration `detail-materials.njk` has allocation UI, scenario toggles, and 7 filter variant hooks that the MVP does not need).

### Anti-Pattern 2: Modifying the Exploration Route File for MVP

**What:** Adding MVP routes inside `certificates-of-compliance.js`.

**Why bad:** That file is already 1,435 lines. Adding MVP routes would make it unmaintainable and create merge conflicts if exploration work continues in parallel.

**Instead:** Create `mvp-coc.js` as a separate route module. Extract any shared helpers (like `getAllCertificates`) into `coc-utils.js`.

### Anti-Pattern 3: Using the Same Session Keys

**What:** Having the MVP read/write the same `coc-*` session keys as the exploration.

**Why bad:** Filtering a list in the MVP would change filters in the exploration, and vice versa. Accepting a cert in the MVP would change its status in the exploration. Session state would leak between the two, creating confusing behaviour during demos.

**Instead:** Use `mvp-coc-*` prefix for all MVP session keys. The only shared session state should be `currentUser` (set by the v3 middleware).

### Anti-Pattern 4: Building a Separate Data File for MVP

**What:** Creating `mvp-certificates.json` with a subset of data.

**Why bad:** Two data sources drift apart. Updates to certificate records need to happen in two places. The exploration and MVP should show the same organisations.

**Instead:** Both read from `certificates.json`. The MVP just presents fewer columns and simpler interactions.

## MVP Route Structure

```
GET  /v3/mvp/coc/list                    -- Certificate/statement list
POST /v3/mvp/coc/list                    -- Apply filters
GET  /v3/mvp/coc/list-clear              -- Clear filters
GET  /v3/mvp/coc/detail?orgId=           -- Certificate detail (materials, contact, signer, audit trail)
GET  /v3/mvp/coc/accept?orgId=           -- Accept confirmation page
POST /v3/mvp/coc/accept                  -- Process accept action
GET  /v3/mvp/coc/cancel?orgId=           -- Cancel with reason page
POST /v3/mvp/coc/cancel                  -- Process cancel action
GET  /v3/mvp/coc/cancel-notification     -- Cancellation notification confirmation
GET  /v3/mvp/coc/public-register         -- Public register with compliance column
```

10 routes total. This is intentionally minimal compared to the exploration's 30+ routes.

## Build Order (Dependency-Aware)

Build in this order because each step depends on the previous:

1. **Scaffold and shared code extraction** -- Create `views/v3/mvp/coc/` folder, create `routes/v3/mvp-coc.js` skeleton, register in `index.js`. Extract `getAllCertificates()` and `getAllRegulators()` to `coc-utils.js`.

2. **List page** -- Build the list with filtering. Depends on: scaffold, `getAllCertificates()`, `filterCocCertificates()`, MVP filter wrapper.

3. **Detail page** -- Build the certificate detail view with materials table, signer info, contact details, and audit trail. Depends on: list page (for navigation), `getMaterialBreakdown()`.

4. **Accept action** -- Accept confirmation page and POST handler. Depends on: detail page (entry point), session override pattern, audit trail.

5. **Cancel action + notification** -- Cancel with reason page, POST handler, and cancellation notification confirmation. Depends on: detail page, session override pattern, audit trail.

6. **Public register** -- Standalone page showing compliance column. Depends on: `getAllCertificates()` (for status derivation).

7. **Styling and polish** -- `_v3-mvp.scss`, banner notifications, responsive adjustments.

## Sources

- Direct codebase analysis of `app/routes/v3/index.js`, `app/routes/v3/certificates-of-compliance.js`, `app/lib/coc-utils.js`, `app/lib/coc-filtering.js`, `app/data/certificates.json`, `app/views/v3/VERSION.md`
- GOV.UK Prototype Kit v13 auto-routing convention (views served as GET routes)
- Project `CLAUDE.md` coding conventions (versioned architecture, session override pattern, route module registration)
- Product requirements from `app/docs/coc_context/atos_product_doc.md` (Increment 1 scope)
