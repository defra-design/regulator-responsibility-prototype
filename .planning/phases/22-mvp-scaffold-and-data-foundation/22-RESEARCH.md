# Phase 22: MVP scaffold and data foundation - Research

**Researched:** 2026-03-24
**Domain:** GOV.UK Prototype Kit -- route isolation, view scaffolding, session namespacing
**Confidence:** HIGH

## Summary

This phase creates the infrastructure for an MVP section within the existing v3 prototype. The work is entirely within established project patterns -- no new libraries, no new technologies, no external dependencies. The existing v3 codebase has a clear, well-documented route module registration pattern (`registerXxxRoutes(router)` in `routes/v3/index.js`), a view folder convention, and session-based state management.

The critical constraint is **isolation**: MVP pages must not pollute exploration prototype session state or cause URL collisions. The `mvp-coc-` session key prefix (D-08) and `/mvp/coc/` URL namespace achieve this. The full `certificates.json` dataset is used as-is (D-04/D-05), and `coc-utils.js` pure functions work directly on certificate data without modification.

**Primary recommendation:** Follow the exact pattern of `certificates-of-compliance.js` for route module structure, create a parallel `views/v3/mvp/coc/` folder, and add a single link section to `regulator-index.njk`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** MVP is accessed via a link on the v3 regulator-index page -- no standalone landing page
- **D-02:** MVP section appears at the TOP of regulator-index, before exploration links. Stakeholders see the deliverable first.
- **D-03:** MVP section has a heading, brief description, and link to the certificate list page
- **D-04:** Use all 25 organisations from certificates.json -- no whitelist filtering
- **D-05:** MVP loads the full dataset directly, same as exploration
- **D-06:** No visual distinction -- MVP uses the exact same v3 layout as exploration. Looks like a real service.
- **D-07:** No captions, banners, or service name changes to mark pages as MVP
- **D-08:** All MVP session keys use the `mvp-coc-` prefix to prevent state leaking to/from exploration
- **D-09:** MVP shares the v3 `currentUser` from existing middleware -- no MVP-specific user

### Claude's Discretion
- Route file internal structure and helper organisation
- Session key naming conventions beyond the `mvp-coc-` prefix
- Any data loading helper patterns

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

## Architecture Patterns

### Recommended Project Structure

```
app/
├── routes/v3/
│   ├── index.js                        # ADD: registerMvpCocRoutes(router) call
│   └── mvp-coc.js                      # NEW: MVP CoC route module
├── views/v3/
│   ├── regulator-index.njk             # MODIFY: Add MVP section at top
│   └── mvp/
│       └── coc/
│           └── certificates.njk        # NEW: Placeholder list page
```

### Pattern 1: Route Module Registration

**What:** Each feature area exports a `registerXxxRoutes(router)` function called from `index.js`.
**When to use:** Always -- this is the established v3 pattern.
**Example:**

```javascript
// app/routes/v3/mvp-coc.js
const certificatesData = require('../../data/certificates.json')
const { getObligationStatus, getMaterialBreakdown } = require('../../lib/coc-utils')

const version = 'v3'

// ============================================
// SESSION KEY CONSTANTS
// ============================================
const SESSION_KEYS = {
  // Define all mvp-coc-* session keys here as constants
  // e.g., FILTER_STATUS: 'mvp-coc-filter-status'
}

function registerMvpCocRoutes (router) {
  // GET /v3/mvp/coc/certificates
  router.get('/mvp/coc/certificates', function (req, res) {
    const certs = certificatesData.certificates
    // Process data...
    res.render(version + '/mvp/coc/certificates', { /* data */ })
  })
}

module.exports = { registerMvpCocRoutes }
```

```javascript
// app/routes/v3/index.js -- addition
const { registerMvpCocRoutes } = require('./mvp-coc');
// ... after other registrations:
registerMvpCocRoutes(router);
```

### Pattern 2: Session Key Namespacing

**What:** All MVP session keys use the `mvp-coc-` prefix, defined as constants at the top of the route file.
**Why:** Prevents state leaking between exploration and MVP. The exploration CoC routes use `coc-` prefixed keys (e.g., `coc-filter-status`, `coc-tab`). MVP must never read or write those keys.

```javascript
const SESSION_KEYS = {
  FILTER_STATUS: 'mvp-coc-filter-status',
  SORT_BY: 'mvp-coc-sort-by',
  SUCCESS_BANNER: 'mvp-coc-success-banner'
}
```

### Pattern 3: Regulator Index MVP Section

**What:** Add MVP link section at the TOP of `regulator-index.njk`, before existing exploration links.
**Key constraint:** D-06/D-07 -- no visual distinction, no banners, no captions. Same GOV.UK link pattern as existing items.

```nunjucks
{# MVP section -- appears first per D-02 #}
<h2 class="govuk-heading-m">Certificates and statements of compliance</h2>
<p class="govuk-body">Review and manage annual compliance submissions.</p>
<ul class="govuk-list">
  <li>
    <a class="govuk-link govuk-body-l govuk-!-font-weight-bold govuk-link--no-visited-state"
       href="mvp/coc/certificates">Certificates and statements of compliance</a>
    <p class="govuk-body govuk-!-margin-top-2">Review and accept annual compliance submissions from producers and schemes</p>
  </li>
</ul>

<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">

<h2 class="govuk-heading-m">Exploration prototypes</h2>
{# Existing exploration links below #}
```

### Pattern 4: View Template Scaffold

**What:** MVP views extend the same v3 layout and use the same page structure.

```nunjucks
{# app/views/v3/mvp/coc/certificates.njk #}
{% extends "layouts/" + version + ".html" %}

{% block pageTitle %}
  Certificates and statements of compliance – pEPR – GOV.UK
{% endblock %}

{% block beforeContent %}
  {% set showBackLink = false %}
  {% include version ~ "/includes/before-content.njk" %}
{% endblock %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-full">
    <h1 class="govuk-heading-l">Certificates and statements of compliance</h1>
    {# Placeholder -- subsequent phases build the table here #}
    <p class="govuk-body">{{ certificates | length }} organisations</p>
  </div>
</div>
{% endblock %}
```

### Anti-Patterns to Avoid

- **Sharing session keys with exploration:** Never read/write `coc-*` session keys from MVP routes. Always use `mvp-coc-*`.
- **Duplicating utility code:** `coc-utils.js` functions are pure and take data as parameters. Import and use them directly -- do not copy.
- **Filtering certificates.json:** D-04 says use all 25 orgs. Do not create a whitelist or subset.
- **Building HTML in routes:** Per CLAUDE.md hard rule, never construct HTML in route files.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Obligation status calculation | Custom met/not-met logic | `coc-utils.getObligationStatus()` | Already handles edge cases (empty materials, partial) |
| Material breakdown | Custom iteration | `coc-utils.getMaterialBreakdown()` | Consistent formatting |
| Auto-accept detection | Custom threshold logic | `coc-utils.isAutoAcceptCandidate()` | Business logic already encoded |
| Needs-attention flag | Custom status checks | `coc-utils.needsAttention()` | Consistent with exploration |

## Common Pitfalls

### Pitfall 1: Layout extension path
**What goes wrong:** Using `.njk` extension in `{% extends %}` when the project uses `.html` extension for layout references.
**Why it happens:** Layout files are named `v3.njk` but Prototype Kit v13 resolves `.html` references to `.njk` files.
**How to avoid:** Always use `{% extends "layouts/" + version + ".html" %}` -- matching the existing pattern in `regulator-index.njk`.
**Warning signs:** Template render error mentioning layout not found.

### Pitfall 2: Session key collision
**What goes wrong:** MVP filters/state affect exploration pages or vice versa.
**Why it happens:** Both MVP and exploration load `certificates.json` and could accidentally share session keys like `coc-tab` or `coc-filter-status`.
**How to avoid:** Define all session keys in a `SESSION_KEYS` constant block with `mvp-coc-` prefix. Never use string literals for session keys in route handlers.
**Warning signs:** Filtering on one page changes state on the other.

### Pitfall 3: Missing version prefix in redirects
**What goes wrong:** POST redirects go to `/mvp/coc/...` instead of `/v3/mvp/coc/...`, causing 404.
**Why it happens:** `res.redirect()` uses absolute paths by default. The router is mounted at `/v3` but redirect paths must include the prefix.
**How to avoid:** Always use `res.redirect('/' + version + '/mvp/coc/...')` per CLAUDE.md.
**Warning signs:** 404 after form submission.

### Pitfall 4: Nested view path resolution
**What goes wrong:** `res.render('v3/mvp/coc/certificates')` fails to find the template.
**Why it happens:** Prototype Kit resolves views relative to `app/views/`. The full path `v3/mvp/coc/certificates` must match the folder structure exactly.
**How to avoid:** Verify `app/views/v3/mvp/coc/` directory exists before creating templates. Use `version + '/mvp/coc/certificates'` in render calls.
**Warning signs:** Template not found error.

## Code Examples

### Certificate data loading pattern (from existing routes)

```javascript
// Source: app/routes/v3/certificates-of-compliance.js lines 10-11
const certificatesData = require('../../data/certificates.json')
// Access: certificatesData.certificates['123456'], certificatesData.certificates['131415'], etc.

// Convert to array for iteration:
const allCerts = Object.values(certificatesData.certificates)
```

### Obligation status enrichment (from existing routes)

```javascript
// Source: app/lib/coc-utils.js
const { getObligationStatus } = require('../../lib/coc-utils')

// Usage in route handler:
const certs = Object.values(certificatesData.certificates).map(cert => ({
  ...cert,
  obligationStatus: getObligationStatus(cert.materials)
}))
```

### currentUser availability (from v3 index.js middleware)

```javascript
// Source: app/routes/v3/index.js lines 28-38
// currentUser is set in middleware, available via req.session.data['currentUser']
// In templates: {{ data.currentUser.name }}, {{ data.currentUser.role }}
// No MVP-specific user setup needed (D-09)
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (GOV.UK Prototype Kit has no automated test setup) |
| Config file | none |
| Quick run command | `npm run dev` then navigate to pages |
| Full suite command | Manual walkthrough of success criteria |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SC-1 | `/v3/mvp/coc/` renders without errors and without affecting exploration | manual | Navigate to both pages, verify independence | N/A |
| SC-2 | MVP route module registered in `routes/v3/index.js`, all paths contain `/mvp/coc/` | manual | Inspect route file, grep for path pattern | N/A |
| SC-3 | All MVP session keys use `mvp-coc-` prefix in constants block | manual | Inspect `SESSION_KEYS` constant in route file | N/A |
| SC-4 | Curated subset of orgs loads with mixed statuses and outcomes | manual | Check page renders org count and varied data | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` and navigate to `/v3/mvp/coc/certificates`
- **Per wave merge:** Navigate exploration CoC pages to verify no regression
- **Phase gate:** All 4 success criteria verified manually

### Wave 0 Gaps
None -- this is a GOV.UK Prototype Kit project with no automated testing infrastructure. All validation is manual browser testing.

## Project Constraints (from CLAUDE.md)

Key directives the planner must enforce:

- **Routes handle data, templates handle HTML** -- never build HTML strings in route files
- **Always include version prefix in `res.redirect()` URLs** -- use `'/' + version + '/path'`
- **Use GOV.UK macros** -- never write raw HTML for components
- **Macros are globally available** -- no `{% from %}` imports needed in Prototype Kit v13+
- **Use `orgName` for organisations** -- not `name`
- **Sentence case for headings** -- only capitalise first letter and proper nouns
- **Input naming:** `lowercase-with-hyphens`
- **Run quality agents after work:** design-reviewer for `.njk`, route-checker for routes, qa-reviewer for feature completion
- **Read `VERSION.md` before working on a version**
- **Update `VERSION.md` after adding significant features**

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/index.js` -- Route registration pattern, middleware setup
- `app/routes/v3/certificates-of-compliance.js` -- Existing CoC route module (reference pattern)
- `app/views/v3/regulator-index.njk` -- Current dashboard page structure
- `app/data/certificates.json` -- Data structure and field names
- `app/lib/coc-utils.js` -- Pure utility function signatures
- `CLAUDE.md` -- Project conventions and hard rules

### Secondary (MEDIUM confidence)
- None needed -- all patterns are directly observable in the codebase

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all existing project libraries
- Architecture: HIGH -- directly following established v3 patterns visible in codebase
- Pitfalls: HIGH -- derived from project conventions documented in CLAUDE.md and observed in existing code

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable -- no external dependencies or version changes)
