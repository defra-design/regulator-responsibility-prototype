# Codebase Structure

**Analysis Date:** 2026-02-23

## Directory Layout

```
regulator-responsibility-prototype/
├── app/                                    # Main application directory
│   ├── config.json                         # Version configuration and metadata
│   ├── filters.js                          # Custom Nunjucks filter definitions
│   ├── routes.js                           # Main router setup, middleware, page discovery
│   ├── routes/
│   │   ├── baseline/                       # Baseline version routes
│   │   │   └── index.js                    # Baseline version entry point (loads all baseline routes)
│   │   └── v1/                             # Release 17 version routes
│   │       ├── index.js                    # V1 version entry point
│   │       ├── manage-registration.js      # Registration submission management
│   │       ├── manage-account.js           # Account and team member management
│   │       ├── manage-organisation-details.js # Organisation data management
│   │       ├── approved-person-applications.js # Approved person application flows
│   │       └── packaging-data.js           # Packaging data submission handling
│   ├── views/
│   │   ├── layouts/
│   │   │   ├── main.html                   # Base layout template (GOV.UK wrapper)
│   │   │   ├── baseline.njk                # Baseline version layout
│   │   │   └── v1.njk                      # V1 version layout
│   │   ├── index.njk                       # Application home page
│   │   ├── docs-index.njk                  # Documentation index listing
│   │   ├── docs.njk                        # Documentation page renderer
│   │   ├── baseline/                       # Baseline version templates
│   │   │   ├── regulator-index.njk         # Baseline dashboard
│   │   │   ├── manage-registration/        # Baseline registration templates
│   │   │   ├── manage-account/             # Baseline account templates
│   │   │   └── includes/                   # Baseline reusable includes
│   │   └── v1/                             # V1 version templates
│   │       ├── regulator-index.njk         # V1 dashboard
│   │       ├── manage-registration/        # Registration pages and forms
│   │       ├── manage-account/             # Account management pages
│   │       ├── manage-organisation-details/ # Organisation detail pages
│   │       ├── approved-person-applications/ # Approved person flows
│   │       ├── packaging-data/             # Packaging data pages
│   │       └── includes/                   # V1 reusable includes by feature
│   ├── lib/
│   │   └── registration-filtering.js       # Shared filtering, sorting, pagination logic
│   ├── utils/
│   │   ├── route-utils.js                  # Version extraction helper
│   │   └── date-utils.js                   # Date formatting for version metadata
│   ├── data/
│   │   ├── submissions.json                # Primary submission data (shared across versions)
│   │   └── data-loader.js                  # Data loading, caching, flattening logic
│   ├── assets/
│   │   ├── sass/                           # SCSS stylesheets
│   │   │   ├── application.scss            # Main stylesheet imports
│   │   │   ├── _baseline.scss              # Baseline version styles
│   │   │   └── _v1.scss                    # V1 version styles
│   │   └── javascripts/
│   │       └── application.js              # Client-side JavaScript
│   └── docs/                               # Markdown documentation files
├── docs/                                   # Documentation (root level)
│   └── *.md                                # Markdown documentation files
├── package.json                            # Project dependencies and scripts
├── .planning/
│   └── codebase/                           # GSD planning documents
└── node_modules/                           # Installed dependencies (not committed)
```

## Directory Purposes

**app/:**
- Purpose: Complete application code
- Contains: Routes, views, data, utilities, configuration
- Key files: `routes.js` (main entry), `config.json` (version metadata)

**app/routes/:**
- Purpose: HTTP request handling organized by version
- Contains: Express route handlers for each feature area
- Key files: `baseline/index.js`, `v1/index.js` (version routers), feature-specific files

**app/routes/{version}/:**
- Purpose: Version-specific route handlers
- Contains: GET/POST handlers for managing registrations, accounts, organisations, approved persons, packaging data
- Key files: `index.js` (version entry point), feature files like `manage-registration.js`

**app/views/:**
- Purpose: Nunjucks template files for rendering HTML
- Contains: Layout files, version-specific page templates, reusable includes
- Key files: `layouts/main.html` (GOV.UK base), `layouts/{version}.njk` (version-specific wrapper)

**app/views/{version}/:**
- Purpose: Version-specific page templates
- Contains: Feature-based subdirectories, includes for components, layout for version
- Key files: `regulator-index.njk` (dashboard), feature folders like `manage-registration/`

**app/views/{version}/includes/:**
- Purpose: Reusable Nunjucks components and partials
- Contains: Filters, navigation, feature-specific components like tables and modals
- Structure: Organized by feature (e.g., `manage-registration/`, `approved-person-applications/`)
- Example: `manage-registration/submission-table-rows.njk` - builds table rows dynamically

**app/lib/:**
- Purpose: Shared business logic (filtering, sorting, pagination)
- Contains: Version-agnostic logic that multiple versions can use
- Key files: `registration-filtering.js` (submission filtering, search, sort, pagination)

**app/utils/:**
- Purpose: Utility helper functions
- Contains: Version extraction, date formatting, custom filters
- Key files: `route-utils.js` (getVersion), `date-utils.js` (getVersionDate)

**app/data/:**
- Purpose: Submission data and data loading
- Contains: JSON data files, data loading logic with caching and flattening
- Key files: `submissions.json` (raw data), `data-loader.js` (loader with flattening)

**app/assets/:**
- Purpose: Static assets (styles, scripts)
- Contains: SCSS stylesheets with version-specific overrides, JavaScript
- Key files: `sass/application.scss`, `sass/_v1.scss`, `sass/_baseline.scss`

**docs/:**
- Purpose: Markdown documentation visible via `/docs` routes
- Contains: Markdown files documenting processes, data structures, versioning
- Files rendered by `app/routes.js` documentation routes

## Key File Locations

**Entry Points:**
- `app/routes.js`: Main application router, version middleware, page discovery, documentation routes
- `app/routes/{version}/index.js`: Version-specific router setup (e.g., `app/routes/v1/index.js`)
- `package.json`: Build and start commands for GOV.UK Prototype Kit

**Configuration:**
- `app/config.json`: Version metadata (displayName, description, order)
- `package.json`: Dependencies and npm scripts

**Core Logic:**
- `app/routes/{version}/{feature}.js`: Feature-specific route handlers (e.g., `manage-registration.js`)
- `app/lib/registration-filtering.js`: Shared filtering, sorting, pagination logic
- `app/data/data-loader.js`: Data loading with caching and submission flattening

**Data:**
- `app/data/submissions.json`: Primary submission data (raw, with nested compliance schemes)

**Templates:**
- `app/views/layouts/main.html`: Base GOV.UK layout
- `app/views/layouts/{version}.njk`: Version-specific layout wrapper
- `app/views/{version}/regulator-index.njk`: Version dashboard/home page
- `app/views/{version}/{feature}/{page}.njk`: Feature-specific pages

## Naming Conventions

**Files:**
- Route files: kebab-case.js (e.g., `manage-registration.js`, `approved-person-applications.js`)
- Template files: kebab-case.njk (e.g., `submission-details.njk`, `add-team-member.njk`)
- Data files: kebab-case.json (e.g., `submissions.json`, `submissions-v1.json`)
- Utility files: kebab-case.js (e.g., `route-utils.js`, `date-utils.js`)
- Style files: underscore for partials `_version.scss` (imported into main)

**Directories:**
- Version directories: lowercase (baseline, v1, v2, etc.)
- Feature directories: kebab-case (manage-registration, manage-account, approved-person-applications)
- Include subdirectories: match feature name (e.g., `includes/manage-registration/`)

**Template Naming:**
- Main pages: descriptive-name.njk (e.g., `manage-registration.njk`, `add-team-member.njk`)
- Detail/alternate views: base-name-variant.njk (e.g., `submission-details.njk`, `org-registration-details.njk`)
- Includes: descriptive, typically feature-specific (e.g., `filter.njk`, `submission-table-rows.njk`)

## Where to Add New Code

**New Feature (e.g., new submission type):**
- Primary code:
  - Route handler: `app/routes/v1/{feature-name}.js` (register in `app/routes/v1/index.js`)
  - Main page: `app/views/v1/{feature-name}/{feature-name}.njk`
  - Includes: `app/views/v1/includes/{feature-name}/`
- Tests: Not yet implemented; add to new `app/tests/` directory

**New Page in Existing Feature:**
- Route: Add GET/POST handler in `app/routes/v1/{feature}.js`
- Template: `app/views/v1/{feature}/{page-name}.njk`
- Includes: Reusable components in `app/views/v1/includes/{feature}/`

**New Filter Logic:**
- Shared logic: Add function to `app/lib/registration-filtering.js`
- Feature-specific: Add to route handler file (e.g., in `manage-registration.js`)

**Utilities & Helpers:**
- General utilities: `app/utils/{utility-name}.js`
- Route helpers: `app/utils/route-utils.js`
- Date/time helpers: `app/utils/date-utils.js`
- Custom Nunjucks filters: `app/filters.js`

**New Version:**
- Copy structure from existing version (e.g., `v1/` → `v2/`)
- Add routes: `app/routes/v2/index.js`, register modules
- Add views: `app/views/v2/`, layout, includes, pages
- Add styles: `app/assets/sass/_v2.scss`, import in `application.scss`
- Register in `app/config.json` with displayName, description, order
- Update version lists in `app/routes.js` (validVersions array)

**Reusable Components:**
- Location: `app/views/{version}/includes/{feature}/`
- Pattern: Use Nunjucks includes: `{% include version ~ "/includes/component.njk" %}`
- Example: `app/views/v1/includes/manage-registration/submission-table-rows.njk`

## Special Directories

**node_modules/:**
- Purpose: Installed npm dependencies
- Generated: Yes (via npm install)
- Committed: No (listed in .gitignore)
- Contains: GOV.UK Prototype Kit, GOV.UK Frontend, marked, notifications-node-client

**app/assets/sass/:**
- Purpose: SCSS stylesheets with version-specific overrides
- Generated: No
- Committed: Yes
- Structure: `application.scss` imports version partials (`_baseline.scss`, `_v1.scss`)
- Pattern: `.{version}` class wraps version-specific styles

**docs/:**
- Purpose: Markdown documentation files
- Generated: No (hand-written)
- Committed: Yes
- Accessible: Via `/docs` and `/docs/:filename` routes
- Examples: `DATA_AUDIT.md`, `CREATING_NEW_VERSION.md`

---

*Structure analysis: 2026-02-23*
