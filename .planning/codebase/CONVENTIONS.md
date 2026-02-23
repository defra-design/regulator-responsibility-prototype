# Coding Conventions

**Analysis Date:** 2026-02-23

## Naming Patterns

**Files:**
- JavaScript route files: kebab-case with descriptive names (e.g., `manage-registration.js`, `approved-person-applications.js`)
- Nunjucks templates: kebab-case matching their route or purpose (e.g., `manage-registration.njk`, `submission-table-rows.njk`)
- SCSS files: underscore prefix for partials (e.g., `_v1.scss`, `_baseline.scss`)
- Data files: kebab-case with descriptive names (e.g., `submissions.json`, `data-loader.js`)
- Utility files: descriptive names in kebab-case (e.g., `route-utils.js`, `date-utils.js`)

**Functions:**
- Use camelCase for all function names
- Use verb-first naming for action functions: `handleOrgRegistrationDetails()`, `filterRegistrationSubmissions()`, `clearRegistrationFilters()`
- Use getter pattern for functions that retrieve/calculate values: `getVersion()`, `getVersionDate()`, `getRegistrationFilterValues()`, `getStatusUrls()`
- Prefix boolean check functions with `has` or `is`: `hasActiveRegistrationFilters()`, `isExperimental()`
- Private/internal functions: No naming convention enforced, but document them with JSDoc

**Variables:**
- camelCase for all variable names
- Boolean variables start with verb-like prefixes: `isJustGranted`, `showBanner`, `hasActiveFilters`, `filtersActive`
- Array variables use plural nouns: `submissions`, `filterValues`, `paginatedSubmissions`, `statusUrls`
- Configuration/data objects use descriptive camelCase: `filterValues`, `pagination`, `statusUrls`, `displayStatus`
- Template variables in Nunjucks: camelCase for data passed from routes; set variables with `{% set variableName = value %}`

**Types/Data Structures:**
- Object properties use camelCase: `orgName`, `refNumber`, `registrationStatus`, `statusColour`
- Session data keys use kebab-case: `registration-type`, `submission-status`, `organisation-name`, `justGrantedRef`
- No explicit type definitions (not using TypeScript); rely on JSDoc comments for type hints

## Code Style

**Formatting:**
- No linter enforced (no ESLint or Prettier configuration found)
- Indentation: 2 spaces (observed in all source files)
- Line length: No enforced limit (files have lines up to 100+ characters)
- Semicolons: Consistently used at end of statements
- String quotes: Single quotes for JavaScript and data, double quotes for HTML attributes in templates

**Linting:**
- No linter configured
- No formatter configured
- Style enforced through manual review and code examples in CLAUDE.md

## Import Organization

**Order in JavaScript files:**
1. External dependencies (`require('govuk-prototype-kit')`, `require('express')`)
2. Core Node.js modules (`require('fs')`, `require('path')`)
3. Local utility imports (`require('../../utils/route-utils')`)
4. Local library imports (`require('../../lib/registration-filtering')`)
5. Data loaders (`require('../../data/data-loader')`)
6. Configuration imports (`require('./config.json')`)

**Pattern in routes:**
```javascript
// External dependencies first
const { getVersion } = require('../../utils/route-utils');
const { loadSubmissions } = require("../../data/data-loader");
const {
  findSubmissionByRef,
  clearRegistrationFilters,
  getStatusUrls,
  handleManageRegistrationGet
} = require("../../lib/registration-filtering");

// Load version configuration
const version = "v1";
const allSubmissions = loadSubmissions(version);
```

**Path aliases:** None used; relative paths with `../../` pattern used throughout

**Module exports:** Use CommonJS `module.exports` with named exports:
```javascript
module.exports = {
  getVersion,
  functionName
};
```

## Error Handling

**Patterns:**
- Try-catch blocks wrap all major operations in route handlers
- Error logging to console: `console.error('Error message:', error)` and `console.error(error.stack)`
- User-facing errors: Return 500 status with simple message or redirect to safe fallback
- Data validation: Check if arrays/objects exist and have expected structure before processing

**Examples:**
- In `routes.js` (lines 224-227): Silently skip folder read errors in page discovery
- In `routes.js` (lines 492-497): Catch documentation loading errors and render error template
- In `registration-filtering.js` (lines 114-117): Warn to console if submissions isn't array, return empty array
- In `data-loader.js` (lines 60-67): Try/catch version-specific loads, fall back to shared data gracefully

**Defensive coding patterns:**
- Check field existence before accessing: `submission.orgName || 'Unknown'`
- Validate array types: `Array.isArray(submissions)` before processing
- Provide fallback values: `submission.registrationStatus || submission.status || 'Unknown'`
- Normalize inputs: `Array.isArray(selectedRegistrationTypes) ? selectedRegistrationTypes : [selectedRegistrationTypes]`

## Logging

**Framework:** Native `console` object (no logging library)

**Patterns:**
- Info/success logs: `console.log('✓ Message:', details)` with checkmark emoji for clarity
- Warning logs: `console.warn('Warning: Message:', details)`
- Error logs: `console.error('Error message:', error)` and optionally `console.error(error.stack)`
- Location: Primary logging in data-loader.js and routes.js for initialization/loading events

**When to log:**
- Data loading events: "✓ Loaded version-specific data: submissions-v1.json"
- Fallback paths: "✓ Using shared data for v1 (version-specific file not found)"
- Cache operations: "✓ Cleared all data cache"
- Errors: Always log errors with context before returning error response
- Do NOT log sensitive data (API keys, passwords, user information)

## Comments

**When to comment:**
- Above function definitions: Always include JSDoc-style comment explaining purpose, parameters, return value
- Complex logic sections: Comment major steps in processing (e.g., "FILTER 1: Organisation Name (Text Search)")
- Non-obvious conditionals: Explain why a condition exists if not immediately clear
- Workarounds: Document temporary fixes or technical debt with explanatory comments
- Do NOT comment obvious code: `let filtered = [...submissions]` doesn't need "copy the array" comment

**JSDoc/TSDoc:**
- Use JSDoc for all exported functions and major internal functions
- Format: `/** comment block */` with `@param`, `@returns`, `@example` tags
- Include type hints in `@param` and `@returns`: `@param {array} submissions` or `@param {object} filterValues`
- Include practical examples in `@example` tags
- Document filtering logic with clear explanation of AND/OR behavior

**Example (from registration-filtering.js):**
```javascript
/**
 * Filter registration submissions based on all active filters
 *
 * This function applies all active filters to the submissions array.
 *
 * FILTERING LOGIC:
 * - AND logic BETWEEN filter groups: A submission must match ALL active filter groups
 * - OR logic WITHIN filter groups: A submission can match ANY value within a group
 *
 * @param {array} submissions - Array of all submission objects
 * @param {object} filterValues - Filter values object from getRegistrationFilterValues()
 * @returns {array} Filtered array of submissions
 *
 * @example
 * const filtered = filterRegistrationSubmissions(allSubmissions, filterValues)
 */
```

## Function Design

**Size:** Functions range from 5 lines (small helpers) to 150+ lines (main request handlers)
- Small utility functions: 5-20 lines (e.g., `getVersion()`, `isExperimental()`)
- Processing functions: 50-150 lines (e.g., `filterRegistrationSubmissions()`, `handleManageRegistrationGet()`)
- Handler functions: 100-200 lines (route handlers in routes.js)
- Long functions are acceptable if logic is well-commented with section headers

**Parameters:**
- Most functions take 1-3 parameters
- Request handlers take `(req, res)` or `(req, res, templatePath, ...otherParams)`
- Destructure objects in function body for clarity: `const { selectedStatuses, searchName } = filterValues`
- Don't use default parameters (except in `handleManageRegistrationGet` which uses `itemsPerPage = 24`)

**Return values:**
- Functions return single values: arrays, objects, strings, booleans, or null
- Avoid returning multiple values via object destructuring (not used in codebase)
- Route handlers don't return; they call `res.render()` or `res.redirect()`
- Processing functions return modified data: filtered arrays, formatted objects, boolean checks

**Side effects:**
- Route handlers modify `req.session.data` to persist state across requests
- Data loaders use module-level `dataCache` object for memoization
- Functions that clear/delete data are named explicitly: `clearRegistrationFilters()`, `clearCache()`
- Document side effects in JSDoc: "Modifies req.session.data by deleting filter keys"

## Module Design

**Exports:**
- Use explicit `module.exports = { function1, function2 }` pattern
- Export only public functions; keep internal helpers in same file
- Version-specific route files export nothing (they register routes with `router`)
- Utility modules export multiple related functions: `route-utils.js` exports `{ getVersion }`
- Library modules export main handler plus helpers: `registration-filtering.js` exports 9 related functions

**Barrel files:**
- Not used; no index files that re-export from subdirectories
- Each route file directly imports from utils/lib/data

**File organization in modules:**
- Helper functions grouped by purpose with section headers: `// FILTER VALUE EXTRACTION`, `// SORTING LOGIC`
- Exports section at end: `// ============================================` / `// EXPORTS` / `// ============================================`
- Utility functions organized top-to-bottom in logical order (filters first, then sorting, then pagination)

**Example structure (registration-filtering.js):**
```javascript
// Header comment explaining module purpose

// ============================================
// FILTER VALUE EXTRACTION
// ============================================
function getRegistrationFilterValues() { ... }

// ============================================
// FILTERING LOGIC
// ============================================
function filterRegistrationSubmissions() { ... }

// ============================================
// EXPORTS
// ============================================
module.exports = { ... };
```

## Nunjucks Template Conventions

**Template structure:**
- Inherit from layout: `{% extends "layouts/" + version + ".html" %}`
- Use block structure: `{% block content %}`, `{% block beforeContent %}`
- Include partials: `{% include version ~ "/includes/filename.njk" %}`

**Variable patterns:**
- Access passed data: `{{ submission.orgName }}`
- Set local variables: `{% set displayName = item | upper %}`
- Use filters: `{{ submission.refNumber | urlencode }}`
- Boolean checks: `{% if showBanner %}`
- Loops: `{% for item in items %}...{% endfor %}`

**GOV.UK components:**
- Always use macro form: `{{ govukButton({ text: "Click me", href: "url" }) }}`
- Import macros at top if needed
- Use utility classes for styling: `class="govuk-!-font-size-16 govuk-!-margin-bottom-3"`
- Never use inline styles; use utility classes or SCSS

**Data access:**
- Use `data` for form inputs: `data['organisation-name']`
- Use dot notation for submitted objects: `submission.orgName`, `submission.persons[0].name`
- Provide fallback with `or`: `submission.registrationStatus or submission.status`
- HTML escaping automatic; use `| safe` only for trusted content

---

*Convention analysis: 2026-02-23*
