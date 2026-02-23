# Codebase Concerns

**Analysis Date:** 2026-02-23

## Tech Debt

**Debug Logging Left in Production Code:**
- Issue: Multiple console.log() and console.warn() debug statements remain in route handlers
- Files: `app/routes/v1/packaging-data.js` (lines 51-122), `app/routes/v1/approved-person-applications.js` (lines 98-122)
- Impact: Pollutes server logs, makes debugging harder, reveals implementation details, reduces performance slightly
- Fix approach: Remove all debug console.log() statements before production. Use structured logging library (Winston, Pino) if needed in future.

**Duplicated Filtering Logic Across Multiple Files:**
- Issue: Nearly identical filtering, sorting, and pagination logic exists in three separate files instead of being centralized
- Files: `app/routes/v1/manage-registration.js` (510 lines), `app/routes/v1/packaging-data.js` (472 lines), `app/routes/v1/manage-organisation-details.js` (444 lines)
- Impact: Risk of inconsistent filtering behavior, maintainability issues, code drift between versions, high regression risk when changing filter logic
- Fix approach: Consolidate all filtering logic into shared library functions in `app/lib/`. Already partially addressed by `app/lib/registration-filtering.js` but not fully utilized - extend and standardize usage across all routes.

**Experimental Version Code Not Removed:**
- Issue: Unused experimental variant files persist in codebase without clear purpose
- Files: `app/views/v1/manage-registration/manage-registration_experiment.njk`, `app/views/v1/includes/manage-registration/filter_experiment.njk`
- Impact: Increases confusion about which code is active, maintenance burden, storage overhead
- Fix approach: Archive experimental files to separate branch or remove after confirming v1 is stable.

**Inconsistent Error Handling in Routes:**
- Issue: Most POST routes lack proper error handling and validation, some GET routes have try-catch but most don't
- Files: `app/routes/v1/manage-registration.js` (selective error handling), `app/routes/v1/packaging-data.js` (no POST error handling), `app/routes/v1/approved-person-applications.js` (no error handling)
- Impact: Unhandled errors crash the application, users get blank responses, no error logging for debugging
- Fix approach: Implement consistent error handling pattern for all routes - wrap async operations in try-catch, validate input, log errors, return appropriate HTTP status codes.

---

## Data Consistency Issues

**Inconsistent Status Field Names:**
- Issue: Different submission types use different field names for status: `status`, `registrationStatus`, `packagingStatus`
- Files: `app/data/submissions.json`, `app/routes/v1/manage-registration.js` (line 214), `app/routes/v1/packaging-data.js` (line 100)
- Impact: Routes must implement fallback logic to handle all three fields, errors if wrong field is accessed, hard to predict what data looks like
- Fix approach: Standardize on single status field name in data structure, or clearly document the precedence rule. Update all routes to use consistent accessor function.

**Missing Null/Undefined Checks on Nested Arrays:**
- Issue: Code accesses `submission.persons[0]` without checking if persons array exists or is populated
- Files: `app/routes/v1/manage-registration.js` (line 135-136): `submission.persons[0].telephone` - has length check but could still fail if persons exists but [0] has no telephone property
- Impact: Runtime error if persons array is empty or missing telephone, application crash
- Fix approach: Add defensive checks: `submission.persons?.length > 0 && submission.persons[0].telephone`

**Incomplete Field Defaults:**
- Issue: Routes manually build objects with fallbacks instead of centralized data normalization
- Files: `app/routes/v1/manage-registration.js` (lines 145-165 have manual defaults for 20+ fields)
- Impact: When new fields added to data, must update multiple places, risk of inconsistency, boilerplate code
- Fix approach: Create data normalization function in `app/lib/` that accepts raw submission and returns normalized object with all defaults applied.

---

## Known Issues

**Session Flag Clearing Race Condition:**
- Issue: Session flags like `justGrantedRef` are checked then deleted in render path, but flag persistence not guaranteed if page refreshes
- Files: `app/routes/v1/manage-registration.js` (lines 72-108), `app/routes/v1/packaging-data.js` (line 27)
- Symptoms: Notification banner may not appear on first load, or persists longer than expected
- Trigger: User clicks accept/grant, gets redirected, then refreshes the page before flag is read
- Workaround: Banner shown based on URL query parameter `?justGranted=true` would be more reliable
- Root cause: Flag is cleared after rendering, so if page reloads it won't exist

**Type Field Contains Array Instead of Single Value:**
- Issue: `submission.type` is stored as array (e.g., `["compliance-scheme", "large-producer"]`) but filters and routes treat it as single value in places
- Files: `app/data/submissions.json` (line 4-6), filtering logic throughout
- Symptoms: Complex conditional logic in filters to handle array membership checks
- Workaround: Multiple `.includes()` checks throughout codebase
- Root cause: Data structure doesn't match how UI treats it (as single type)

**Reference Number Parameter Name Inconsistency:**
- Issue: Routes use different parameter names for same concept: `?ref=`, `?refNumber=`, `submissionId`
- Files: `app/routes/v1/manage-registration.js` (lines 391, 423, 455), `app/routes/v1/packaging-data.js` (line 244), `app/routes/v1/manage-organisation-details.js` (line 243)
- Impact: Hard to predict which parameter is used where, increases error surface area
- Trigger: Developer uses wrong parameter name when linking between pages

---

## Performance Bottlenecks

**Full File Read on Every Request:**
- Issue: Routes read entire `submissions.json` from disk for every GET request instead of caching
- Files: `app/routes/v1/packaging-data.js` (line 31), `app/routes/v1/approved-person-applications.js` (line 48), `app/routes/v1/manage-organisation-details.js` (line 29)
- Problem: What's slow: Synchronous JSON parsing of entire submissions file multiple times per user session
- Where: Every GET request to filter pages triggers this
- Cause: No caching layer between routes and file system
- Improvement path: Use `app/data/data-loader.js` which has caching built in - update all routes to use centralized loader instead of reading directly from disk

**Unoptimized Array Filtering:**
- Issue: Filters create intermediate arrays at each step instead of single-pass filter
- Files: `app/routes/v1/packaging-data.js` (lines 74-120 has 7 sequential filter operations creating intermediate arrays)
- Cause: Multiple `.filter()` calls chained instead of single pass
- Improvement path: Combine all filter conditions into single `.filter()` call, especially for pagination scenarios

**Manual Array Reconstruction on Every Request:**
- Issue: `approved-person-applications.js` reconstructs flat applications array from nested submissions on every GET request
- Files: `app/routes/v1/approved-person-applications.js` (lines 51-73)
- Impact: For 100+ submissions with 5+ persons each = 500+ objects created and filtered every request
- Improvement path: Flatten data structure once during load/cache, or use more efficient iteration

---

## Fragile Areas

**Filter Extraction Logic:**
- Files: `app/lib/registration-filtering.js` (lines 55-65, 122-130)
- Why fragile: Relies on exact session data key names matching form input names. If a form changes a field name, filter silently breaks without error.
- Safe modification: Add validation function that checks session keys exist before using them, log warnings if expected keys are missing
- Test coverage: No unit tests for filter value extraction - difficult to verify behavior changes safely

**Page Discovery and URL Generation:**
- Files: `app/routes.js` (lines 76-150+, page discovery logic)
- Why fragile: Complex string parsing and path manipulation to identify experimental pages and build URLs. Capitalization and naming convention changes break discovery.
- Safe modification: Add comprehensive tests for page name cleaning, experimental detection, and URL generation
- Test coverage: No automated tests, relies on manual verification

**Reference Number Lookup:**
- Files: `app/lib/registration-filtering.js` (line 368)
- Why fragile: Assumes refNumber is unique across all submissions, no validation that lookup succeeded
- Safe modification: Always check return value - return undefined from function is inconsistently handled
- Test coverage: No tests for edge cases like duplicate ref numbers or missing submissions

**Nested Data Transformations:**
- Files: `app/routes/v1/manage-registration.js` (lines 145-165 object construction)
- Why fragile: Manual mapping of 20+ fields from submission to display object with many fallbacks
- Safe modification: Create unit tests for data transformation before refactoring, separate data transformation from route logic
- Test coverage: No unit tests, transformation logic is embedded in route handler

---

## Test Coverage Gaps

**No Automated Tests for Filtering Logic:**
- What's not tested: Filter value extraction, filtering with multiple conditions, edge cases (empty arrays, null values)
- Files: `app/lib/registration-filtering.js` (730 lines of filtering/sorting code)
- Risk: Filter behavior changes could break without being caught
- Priority: High

**No Tests for Route Handlers:**
- What's not tested: POST handlers, error paths, session management, redirects
- Files: All files in `app/routes/v1/*.js`
- Risk: Silent failures in form submission, acceptance/rejection flows broken
- Priority: High

**No Tests for Data Transformation:**
- What's not tested: Null/undefined handling, fallback logic, field mappings
- Files: `app/routes/v1/manage-registration.js` (lines 145-165), similar logic in other routes
- Risk: Missing or incorrect data rendered to users without detection
- Priority: Medium

**No Tests for Page Discovery:**
- What's not tested: Experimental page identification, URL generation, directory scanning
- Files: `app/routes.js` (page discovery functions)
- Risk: Pages not discovered or displayed with wrong URLs
- Priority: Medium

---

## Security Considerations

**No Input Validation on Form Submissions:**
- Risk: Users could submit malicious content in form fields (rejection reasons, comments)
- Files: `app/routes/v1/manage-registration.js` (line 494 `rejectionReason` used without sanitization)
- Current mitigation: Nunjucks templates auto-escape HTML by default
- Recommendations: Implement explicit validation for all form inputs, sanitize before storing in session, validate length/format requirements

**Session Data Not Validated:**
- Risk: If session data becomes corrupt, routes fail with unclear errors
- Files: All routes access `req.session.data` assuming expected structure
- Current mitigation: Try-catch in some handlers
- Recommendations: Add session validation middleware that checks expected fields exist, log/alert on corruption

**File Paths Constructed Without Sanitization:**
- Risk: If submission data contains path traversal characters, could read wrong files
- Files: `app/routes/v1/packaging-data.js` (line 283 `packagingDataFile` constructed from `submission.SubmissionPeriod` and `submission.year`)
- Current mitigation: Data comes from controlled JSON file, not user input
- Recommendations: Validate SubmissionPeriod and year are safe format (e.g., regex whitelist), use path.join() for safe path construction

---

## Missing Critical Features

**No Audit Trail for Actions:**
- Problem: When registration is granted/refused, no record of who made the decision or when
- Blocks: Cannot track regulatory decisions, no audit compliance
- Implementation: Store decision events to separate audit log, track user identity, timestamp

**No Pagination for Large Datasets:**
- Problem: If submissions exceed a few hundred, filters return entire dataset and render all at once
- Current state: Pagination code exists but only shows page UI, doesn't limit API data transfer
- Blocks: Performance degrades with large datasets, UI becomes unusable
- Implementation: Ensure pagination limits query results, implement server-side limit/offset

**No Input Validation Framework:**
- Problem: Form validation scattered across routes, no consistent pattern
- Blocks: Cannot ensure data quality, hard to add validation to new forms
- Implementation: Create validation middleware/utility, define validation schemas for each form

**No Search/Filter History:**
- Problem: Users must re-enter complex filter combinations every time
- Blocks: Poor user experience for returning users
- Implementation: Save filter presets to session/user profile, provide "load filter" UI

---

## Dependencies at Risk

**GOV.UK Prototype Kit v13.18.1:**
- Risk: Old version, may have security vulnerabilities, will be difficult to upgrade without significant rework
- Impact: Security patches not available, new GOV.UK components not available
- Migration plan: Plan major upgrade to latest kit version, testing required on all pages

**Manual JSON File as Database:**
- Risk: No schema validation, concurrent access issues, no transactions, limited query capability
- Impact: Data corruption if multiple requests modify simultaneously, hard to add features like permissions/roles
- Migration plan: Move to proper database (PostgreSQL/MongoDB) when scaling beyond prototype

**No Environment Variable Management:**
- Risk: Production config mixed with code
- Impact: Hard to deploy to different environments, secrets risk
- Current mitigation: GOV.UK kit handles some config
- Recommendations: Use dotenv for development, environment-based config for production

---

## Known Workarounds

**Type Array vs Single Type Confusion:**
- Workaround used everywhere: Check `submission.type.includes('compliance-scheme')` instead of direct equality
- Better approach: Normalize type to single value during data load

**Three Status Field Names:**
- Workaround: `submission.registrationStatus || submission.status || submission.packagingStatus`
- Better approach: Single status field with clear naming convention

**Reference Number Parameter Names:**
- Workaround: Check multiple parameters in sequence `req.query.ref || req.body.ref || extract from referer`
- Better approach: Standardize on single parameter name everywhere

---

## Scaling Limits

**Current Capacity:**
- Submissions data: ~20-30 records (currently testing with this)
- Filter performance: Acceptable for <500 submissions
- Session storage: Limited by server memory

**Where it Breaks:**
- At 500+ submissions: Full file read + parsing becomes noticeably slow
- At 5000+ submissions: Page load times >2 seconds, memory usage spikes
- With 100+ concurrent users: Session memory exhausted, requests start failing

**Scaling Path:**
- Move from JSON file to database (PostgreSQL recommended for GOV.UK services)
- Implement pagination at API level, not just UI
- Add caching layer (Redis) for frequently accessed data
- Separate read replicas for filtering operations

---

*Concerns audit: 2026-02-23*
