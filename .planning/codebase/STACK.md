# Technology Stack

**Analysis Date:** 2026-02-23

## Languages

**Primary:**
- JavaScript (Node.js) - All backend routes, utilities, and scripts
- Nunjucks - Template language for all views (`.njk` files)
- SCSS - Styling across all versions

**Secondary:**
- HTML - Generated from Nunjucks templates
- JSON - Data storage (submissions.json) and configuration

## Runtime

**Environment:**
- Node.js (LTS compatible) - Backend execution

**Package Manager:**
- npm - Dependency management
- Lockfile: `package-lock.json` (present)

## Frameworks

**Core:**
- GOV.UK Prototype Kit 13.18.1 - Full-stack prototyping framework with Express.js
  - Provides routing, session management, and template rendering
  - Includes automatic page discovery

**Frontend Components:**
- GOV.UK Frontend 5.13.0 - Accessible UI components library
  - Nunjucks macros for buttons, tables, forms, banners, tags, pagination
  - Pre-built responsive, accessible components

**Utilities:**
- govuk-prototype-kit/common-templates 2.0.1 - Additional reusable templates
- govuk-prototype-kit/step-by-step 2.2.4 - Step-by-step navigation component
- govuk-prototype-kit/task-list 2.0.0 - Task list component
- marked 17.0.1 - Markdown to HTML conversion
- jQuery 3.7.1 - DOM manipulation (minimal use in this codebase)

**Development/Scripting:**
- Playwright 1.57.0 - Browser automation for screenshot generation

## Key Dependencies

**Critical:**
- `govuk-prototype-kit` - Provides Express.js server, request/response handling, session management, and automatic route/page discovery
  - Dependencies: Express.js (included)
  - Used by: All routes, main `app/routes.js`

- `govuk-frontend` - Provides Nunjucks macros for all UI components
  - Used by: All templates in `app/views/`
  - Provides: `govukButton`, `govukTable`, `govukNotificationBanner`, `govukErrorMessage`, `govukSummaryList`, `govukTag`, etc.

- `marked` - Markdown rendering
  - Used by: `app/routes.js` for rendering documentation markdown to HTML
  - Usage: `const { marked } = require('marked')`

**Infrastructure:**
- `notifications-node-client` 8.2.1 - Listed in dependencies but not currently imported or used
  - Intended for: GOV.UK Notify email/SMS delivery (not activated in current implementation)

## Configuration

**Environment:**
- Version metadata: `app/config.json`
  - Defines available versions (baseline, v1)
  - Version display names, descriptions, and ordering
  - GOV.UK Frontend rebrand setting

- Usage data: `usage-data-config.json`
  - `collectUsageData: true`
  - `clientId`: UUID for usage analytics

**Build:**
- No build step - Prototype Kit handles Sass compilation and asset serving
- Procfile: `web: npm start`
- npm scripts:
  - `dev`: `govuk-prototype-kit dev` - Development mode with hot reload
  - `serve`: `govuk-prototype-kit serve` - Production-like serving
  - `start`: `govuk-prototype-kit start` - Default startup
  - `screenshot`: `node scripts/screenshot.js` - Browser automation for screenshots

## Data Storage

**Primary:**
- File-based JSON: `app/data/submissions.json` (~217KB)
  - Contains submission and application data
  - Loaded and cached in memory via `app/data/data-loader.js`
  - Flattened by data loader to expand compliance schemes with nested submissions

- Version-specific data support:
  - Optional: `app/data/submissions-v1.json`, `app/data/submissions-v2.json`
  - Loader falls back to shared `submissions.json` if version-specific file missing

**Session Storage:**
- Express.js session management (in-memory default)
  - Form data stored in `req.session.data`
  - Temporary UI flags (e.g., banner display states)
  - Session data accessible in templates via `data` object

## Platform Requirements

**Development:**
- Node.js (LTS recommended)
- npm
- bash (for scripts)
- Optional: Playwright for screenshot automation

**Production:**
- Deployment target: Heroku (indicated by Procfile)
- Node.js runtime on hosting platform
- Environment variables:
  - `NODE_ENV` (handled by GOV.UK Prototype Kit)
  - Optional: Custom env vars for usage data, version config

**Optional Features:**
- `notifications-node-client` 8.2.1 available if email notifications needed
  - Would require: GOV.UK Notify API key in environment
  - Not currently integrated

---

*Stack analysis: 2026-02-23*
