# Testing Patterns

**Analysis Date:** 2026-02-23

## Test Framework

**Runner:**
- Not configured (no Jest, Vitest, or Mocha found in project)
- devDependencies only contain Playwright for E2E testing (`"playwright": "^1.57.0"`)

**Assertion Library:**
- Not configured

**Run Commands:**
- No npm test script defined in `package.json`
- Only defined scripts: `dev`, `serve`, `start`, `screenshot`
- Manual testing appears to be the primary testing approach

## Test File Organization

**Location:**
- No test files in app directory (`app/`)
- No `tests/` or `__tests__/` directory in project root
- Testing is not yet implemented in this codebase

**Naming:**
- Not applicable (no test files)

**Structure:**
- Not applicable (no test files)

## Test Structure

**Suite Organization:**
- Not yet implemented
- Observed project structure uses Playwright for screenshot testing only (`scripts/screenshot.js`)

**Patterns:**
- Not yet implemented
- Manual testing workflow: run `npm run dev` and test routes in browser

**Setup/Teardown:**
- Not yet implemented
- Session state in Express is managed through `req.session.data` for temporary state

## Mocking

**Framework:**
- Not configured

**Patterns:**
- No mocking library in use
- Data is loaded from JSON files (`submissions.json`) in memory by `data-loader.js`
- Version-specific data files can override defaults: `submissions-v1.json` used if present, falls back to `submissions.json`

**What to Mock (if testing were implemented):**
- File system operations: Mock `fs.readdirSync()`, `fs.readFileSync()`, `fs.statSync()` for testing data loading logic
- Express request/response objects: Create mock `req` with `session.data` property and `res` with `render()`, `redirect()`, `status()` methods
- Date functions: Mock file modification times for `getVersionDate()` testing
- Data loading: Use fixture JSON files instead of actual submissions.json

**What NOT to Mock (if testing were implemented):**
- Data transformations: Test actual filtering, sorting, pagination logic with real data
- String operations: Test actual formatting (currency, dates) with real values
- Array operations: Test actual filtering, slicing, sorting

## Fixtures and Factories

**Test Data:**
- No test fixtures defined yet
- Could create fixture JSON files: `app/data/fixtures/submissions-test.json`
- Current approach: Edit `submissions.json` directly for manual testing

**Location:**
- Not yet established; would typically go in `app/data/fixtures/` or `tests/fixtures/`

## Coverage

**Requirements:**
- Not enforced
- No coverage tool configured

**View Coverage:**
- Not applicable (no testing framework)

## Test Types

**Unit Tests:**
- Not yet implemented
- Candidates for unit testing:
  - `app/lib/registration-filtering.js`: Pure functions like `filterRegistrationSubmissions()`, `sortRegistrationSubmissions()`, `buildPagination()`
  - `app/utils/date-utils.js`: `getVersionDate()`, `findMostRecentFileTime()`
  - `app/utils/route-utils.js`: `getVersion()`
  - `app/data/data-loader.js`: `loadSubmissions()`, cache management

**Integration Tests:**
- Not yet implemented
- Candidates for integration testing:
  - Route handlers loading data + filtering + rendering (e.g., `/v1/manage-registration/manage-registration`)
  - Session state management (filter state, temporary notifications)
  - Multiple versions with different data files
  - Error handling when data files missing

**E2E Tests:**
- Playwright configured (`playwright@^1.57.0`) but only used for screenshot generation
- No E2E test suite established
- Could test: User journey from regulator-index → manage-registration → details page

## Current Testing Approach

**Manual Testing:**
- Start dev server: `npm run dev`
- Manually navigate routes in browser
- Test with different data scenarios by editing `app/data/submissions.json`
- Test filtering, sorting, pagination by interacting with UI
- Test multiple versions by using baseline and v1 routes

**Screenshot Testing:**
- Script: `scripts/screenshot.js` (uses Playwright)
- Command: `npm run screenshot`
- Captures visual state of routes for documentation/regression detection

**Validation:**
- Form validation done client-side (GOV.UK Frontend components) and server-side (route handlers)
- Defensive checks in route handlers: `if (refNumber) { ... } else { ... redirect }`
- Data structure validation in `data-loader.js`: checks for array type before processing

## Recommended Testing Strategy

**If implementing automated tests:**

1. **Start with unit tests for pure functions:**
   - `filterRegistrationSubmissions()` - test AND/OR logic, search matching
   - `sortRegistrationSubmissions()` - test Pending-first sorting
   - `buildPagination()` - test page range calculation, ellipsis placement

2. **Test data loading:**
   - Mock file system for `loadSubmissions()`
   - Test version-specific file precedence
   - Test data flattening (compliance schemes with nested submissions)
   - Test cache behavior

3. **Test route handlers:**
   - Mock `req` with session data
   - Mock `res.render()` and `res.redirect()`
   - Test filtering with various filter combinations
   - Test pagination edge cases (page 1, last page, invalid page)
   - Test session state management (temporary flags cleared after display)

4. **Test templates (if using template testing):**
   - Mock template context data
   - Verify correct HTML output for different data states
   - Test conditional rendering (banners, empty states)

**Testing structure example (if implemented):**

```javascript
// tests/lib/registration-filtering.test.js
const {
  filterRegistrationSubmissions,
  getRegistrationFilterValues,
  sortRegistrationSubmissions
} = require('../../app/lib/registration-filtering');

describe('filterRegistrationSubmissions', () => {
  const mockSubmissions = [
    {
      orgName: 'Acme Corp',
      status: 'Pending',
      type: ['compliance-scheme'],
      orgId: '12345',
      refNumber: 'REF001'
    },
    {
      orgName: 'Other Ltd',
      status: 'Granted',
      type: ['direct-producer', 'large-producer'],
      orgId: '67890',
      refNumber: 'REF002'
    }
  ];

  it('should filter by status (OR logic within group)', () => {
    const filterValues = {
      selectedStatuses: ['Pending', 'Granted'],
      selectedRegistrationTypes: [],
      selectedProducerSizes: [],
      selectedYears: [],
      selectedResubmissionStatuses: [],
      searchName: '',
      searchIdRef: ''
    };

    const result = filterRegistrationSubmissions(mockSubmissions, filterValues);
    expect(result.length).toBe(2); // Both submissions match
  });

  it('should apply AND logic between filter groups', () => {
    const filterValues = {
      selectedStatuses: ['Pending'],
      selectedRegistrationTypes: ['compliance-scheme'],
      selectedProducerSizes: [],
      selectedYears: [],
      selectedResubmissionStatuses: [],
      searchName: '',
      searchIdRef: ''
    };

    const result = filterRegistrationSubmissions(mockSubmissions, filterValues);
    expect(result.length).toBe(1); // Only Acme Corp (Pending + compliance-scheme)
  });

  it('should perform case-insensitive name search', () => {
    const filterValues = {
      selectedStatuses: [],
      selectedRegistrationTypes: [],
      selectedProducerSizes: [],
      selectedYears: [],
      selectedResubmissionStatuses: [],
      searchName: 'acme',
      searchIdRef: ''
    };

    const result = filterRegistrationSubmissions(mockSubmissions, filterValues);
    expect(result.length).toBe(1);
    expect(result[0].orgName).toBe('Acme Corp');
  });
});
```

## Browser/Manual Testing Checklist

For manual testing before deployment:

**Filtering:**
- Single filter applied: Shows correct count, correct submissions
- Multiple filters (AND logic): Narrows results correctly
- Search by name, ID, reference: Case-insensitive partial match works
- Clear filters: Returns to full list

**Pagination:**
- 24 items per page displayed
- Page numbers show correctly (5 visible around current)
- Ellipsis appears when pages skipped
- Next/Previous links work
- Current page highlighted
- Invalid page number redirects to valid page

**Status flows:**
- Pending submission shows Pending status/color
- Grant submission: Shows success banner, status changes to Granted/green
- Refuse submission: Shows rejection banner with reason, status changes to Refused/red
- Banners clear on refresh (session flags deleted)

**Data display:**
- Organisation name, type, ID, reference show correctly
- Dates/times format correctly
- Resubmission status shows with correct color/tag
- Nested person data displays (names, types)

**Responsive:**
- Filter checkboxes wrap on mobile
- Tables scroll horizontally on mobile
- Pagination readable on mobile

**Session state:**
- Filters persist when navigating back
- Temporary flags (just granted/refused) clear after display
- New session doesn't have previous filters

---

*Testing analysis: 2026-02-23*
