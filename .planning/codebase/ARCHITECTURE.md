# Architecture

**Analysis Date:** 2026-02-23

## Pattern Overview

**Overall:** Versioned Prototype Kit with Feature-Based Layered Architecture

**Key Characteristics:**
- Multiple parallel versions (baseline, v1) sharing core libraries and data
- Separation of concerns: routing, views, data loading, filtering logic, and utilities
- GOV.UK Design System compliance enforced at template layer
- Session-based state management for temporary UI flags and form data
- Feature-based route organization with shared business logic

## Layers

**Routing Layer:**
- Purpose: Handle HTTP requests, version detection, page discovery, middleware
- Location: `app/routes.js`, `app/routes/{version}/`
- Contains: Main router setup, version middleware, dynamic page listing, documentation routes
- Depends on: Express.js, GOV.UK Prototype Kit, version-specific route modules
- Used by: All incoming HTTP requests

**Version-Specific Routes:**
- Purpose: Implement version-specific business logic for features like registration management
- Location: `app/routes/{version}/{feature-name}.js` (e.g., `app/routes/v1/manage-registration.js`)
- Contains: GET/POST handlers, form submission logic, filtering, status updates
- Depends on: Data loader, registration filtering library, route utilities
- Used by: The routing layer loads these modules based on version

**Business Logic Layer:**
- Purpose: Reusable, version-agnostic filtering, sorting, searching, and data transformations
- Location: `app/lib/registration-filtering.js`
- Contains: Filter extraction, submission filtering (AND/OR logic), pagination, status mapping
- Depends on: Nothing (pure logic)
- Used by: All version-specific route handlers

**Data Layer:**
- Purpose: Load, cache, and transform submission data with version-specific overrides
- Location: `app/data/`
- Contains: JSON data files (`submissions.json`), data loader with flattening logic
- Depends on: Node.js fs module for reading JSON files
- Used by: Route handlers for accessing submissions

**View Layer:**
- Purpose: Render HTML using GOV.UK components and macros
- Location: `app/views/{version}/`, `app/views/layouts/`
- Contains: Nunjucks templates (.njk), GOV.UK component usage, reusable includes
- Depends on: Nunjucks, GOV.UK Frontend macros, route-provided context
- Used by: Route handlers via `res.render()`

**Utilities Layer:**
- Purpose: Helper functions for date formatting, version extraction, custom filters
- Location: `app/utils/`, `app/filters.js`
- Contains: Version extraction, date formatting, custom Nunjucks filters
- Depends on: Node.js fs module
- Used by: Routes, templates, data layer

## Data Flow

**Page Request Flow:**

1. HTTP request arrives → Routing middleware detects version from URL path
2. Version detection middleware stores version in `res.locals.version`
3. Version-specific route handler executes (e.g., `manage-registration.js`)
4. Route handler calls `loadSubmissions(version)` to fetch data
5. Route handler applies filters using `registration-filtering.js` functions
6. Route handler prepares context object (submissions, pagination, filters, banners)
7. Route handler calls `res.render()` with template path and context
8. Nunjucks template renders using GOV.UK components and includes
9. Response sent to client

**Submission Data Flow:**

```
submissions.json (raw data)
    ↓
loadSubmissions(version)
    ↓
Data flattening (expand compliance schemes with nested submissions)
    ↓
In-memory cache storage
    ↓
Route handler receives array of submissions
    ↓
getRegistrationFilterValues() extracts session filters
    ↓
filterRegistrationSubmissions() applies AND/OR logic
    ↓
Sorted results passed to template
```

**Form Submission Flow (Session-Based):**

1. User submits form → POST handler receives request
2. Validate required fields
3. Store data in `req.session.data` for persistence
4. Set temporary flags (e.g., `justGrantedRef`, `rejectionReason`)
5. Redirect to GET handler with query parameter (e.g., `?ref=...`)
6. GET handler checks for flags, displays notification banner
7. Clear flags immediately after reading to prevent persistence

**State Management:**

- Form data: Stored in `req.session.data` (persists across requests)
- Temporary flags: Set by POST handlers, read and cleared by GET handlers
- Example: `req.session.data["justGrantedRef"]` signals that a submission was just granted
- Banner display: Check flag → Display banner → Clear flag pattern

## Key Abstractions

**Versioned Routes:**
- Purpose: Allow parallel versions with different business logic while sharing data
- Examples: `app/routes/baseline/index.js`, `app/routes/v1/index.js`
- Pattern: Each version has its own router with version-scoped routes (e.g., `/v1/manage-registration`)

**Submission Flattening:**
- Purpose: Transform nested compliance scheme data into flat submission records
- Examples: In `app/data/data-loader.js`, `loadSubmissions()` function
- Pattern: Compliance schemes with `largeProducerSubmissions` and `smallProducerSubmissions` arrays are expanded into individual records with merged parent and child properties

**Filter Extraction & Application:**
- Purpose: Decouple filter form structure from business logic
- Examples: `getRegistrationFilterValues()` extracts checkboxes from session, `filterRegistrationSubmissions()` applies logic
- Pattern: AND logic between filter groups (must match all active groups), OR logic within groups (match any value)

**Page Discovery:**
- Purpose: Auto-generate page listings without manual configuration
- Examples: `getPageList()` in `app/routes.js` scans directory structure
- Pattern: Separates stable pages from experimental pages, organizes by section, generates URLs and display names

**Dynamic Includes:**
- Purpose: Reuse template components across versions
- Examples: `app/views/v1/includes/manage-registration/submission-table-rows.njk`
- Pattern: Included via string interpolation with version variable: `{% include version ~ "/includes/..." %}`

## Entry Points

**Main Application:**
- Location: `app/routes.js`
- Triggers: Application startup via GOV.UK Prototype Kit
- Responsibilities: Load version config, set up main router, register version middleware, attach version-specific routers, serve documentation

**Version Start Pages:**
- Location: `app/routes/{version}/index.js`, renders `app/views/{version}/regulator-index.njk`
- Triggers: Navigation to `/{version}/regulator-index`
- Responsibilities: Display main dashboard/menu for regulators, show submission counts by status

**Feature Entry Points:**
- Location: `app/routes/{version}/{feature}/` (e.g., `manage-registration.js`)
- Triggers: Navigation to `/{version}/{feature}/page-name`
- Responsibilities: Render feature-specific pages, handle form submissions, apply business logic

**Documentation Routes:**
- Location: Routes at `/docs` and `/docs/:filename` in `app/routes.js`
- Triggers: Navigation to documentation pages
- Responsibilities: Render markdown documentation as formatted HTML

## Error Handling

**Strategy:** Graceful fallbacks with logging, minimal crashes

**Patterns:**
- Route handlers use try-catch blocks to gracefully handle errors
- Page discovery silently skips unreadable directories/files
- Missing data files logged but don't crash application (checked in `data-loader.js`)
- Redirect on invalid ref parameters instead of erroring
- Version detection falls back to null if version not in URL
- Error pages rendered with helpful messages (`res.status(500).render('error')`)

## Cross-Cutting Concerns

**Logging:** Console.log statements in data loader (`✓ Loaded data`, `✗ Warning`) and error handlers

**Validation:**
- Required fields checked before processing (e.g., ref number validation in route handlers)
- Filename validation in documentation routes using regex `/^[a-zA-Z0-9_-]+$/`
- Data structure validation in `loadSubmissions()` (ensures array)

**Authentication:** Not implemented in prototype; session-based state only

**Version Management:**
- Versions defined in `app/config.json` with displayName, description, order
- Version detection via middleware reads first segment of URL path
- Version passed to templates via `res.locals.version`
- Views directory structure mirrors routes: `app/views/{version}/`

---

*Architecture analysis: 2026-02-23*
