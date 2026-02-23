# External Integrations

**Analysis Date:** 2026-02-23

## APIs & External Services

**GOV.UK Services:**
- GOV.UK Frontend API (CSS/JavaScript components)
  - SDK/Client: `govuk-frontend` 5.13.0
  - Integration: Nunjucks macros (govukButton, govukTable, etc.)
  - Used in: All templates in `app/views/`

**Notifications (Not Active):**
- GOV.UK Notify - Email/SMS delivery
  - SDK/Client: `notifications-node-client` 8.2.1 (installed but not imported)
  - Status: Available but not currently integrated
  - Usage: Would be used in route handlers for email notifications (rejected applications, team invitations)
  - References in code:
    - `app/routes/v1/approved-person-applications.js` - Comment: "Send an email to the applicant with the rejection reason"
    - `app/routes/v1/manage-account.js` - Comment: "In a real application, this would send the invitation email"

## Data Storage

**Databases:**
- None - Prototype uses file-based JSON only

**File Storage:**
- Local filesystem only (`app/data/submissions.json`)
  - No external storage services (S3, Cloud Storage, etc.)
  - Data is persistent only in repository or runtime memory

**Caching:**
- In-memory cache (process memory)
  - Implementation: `app/data/data-loader.js`
  - Cache functions: `loadSubmissions()`, `clearCache()`, `getCacheStats()`
  - Strategy: Data cached after first load, accessible via `req.session.data`
  - No external cache service (Redis, Memcached, etc.)

## Authentication & Identity

**Auth Provider:**
- None - No authentication system
- Access control: Prototype kit provides basic password protection (if configured via environment)
- Status: Not implemented in current routes
- Future integration point: Would require authentication middleware in `app/routes.js`

## Monitoring & Observability

**Error Tracking:**
- None - No error tracking service integrated
- Error handling: Console logging in data-loader and route handlers

**Logs:**
- Console output only
  - Server logs via `console.log()` and `console.warn()`
  - No centralized logging service
  - Log statements:
    - `app/data/data-loader.js` - Data loading status
    - `app/routes.js` - Route/page discovery

**Usage Data:**
- GOV.UK Prototype Kit usage analytics
  - Configuration: `usage-data-config.json`
  - `collectUsageData: true`
  - Anonymous usage tracking via prototype kit framework

## CI/CD & Deployment

**Hosting:**
- Heroku (indicated by Procfile)
- Deployment address: `https://regulator-responsibility-app-359d82a07820.herokuapp.com/`
- Access: Basic password protection (`Password: regulator`)

**CI Pipeline:**
- None detected - No GitHub Actions, Travis CI, or other CI configuration found

## Environment Configuration

**Required env vars:**
- None strictly required for basic functionality
- Optional:
  - `NODE_ENV` - Handled by GOV.UK Prototype Kit
  - `PORT` - Server port (default 3000)
  - `PROTOTYPE_URL` - For screenshot automation (`http://localhost:3000`)

**Secrets location:**
- No secrets file committed to repository
- `.env` files listed in `.gitignore` (not present in current state)
- Password protection configured externally on Heroku

## Webhooks & Callbacks

**Incoming:**
- None - Prototype is read-only for external systems

**Outgoing:**
- None active
- Future capability: GOV.UK Notify would send outgoing emails/SMS when activated
- Comment references in code suggest planned webhooks/callbacks for:
  - Approved person application rejections
  - Team member invitations

## Form Submission & Data Flow

**Form Handling:**
- Express.js POST routes in `app/routes/{version}/`
- Data storage: Session-based (`req.session.data`)
- No external form submission services
- No API form integration

**Data Processing:**
- Client-side: Minimal (jQuery for form enhancement)
- Server-side: Data flattening in `app/data/data-loader.js`
  - Expands compliance scheme nested submissions into individual entries
  - Merges person data from persons[] arrays

## Third-Party Integrations Summary

**Active:**
- GOV.UK Frontend (UI components)
- GOV.UK Prototype Kit (framework and dev server)

**Installed but Not Active:**
- notifications-node-client (email/SMS - not integrated)
- jQuery (minimal DOM manipulation)
- Playwright (screenshot automation only)

**Not Used:**
- No payment processors (Stripe, PayPal, etc.)
- No cloud services (AWS, Azure, Google Cloud)
- No databases (SQL, NoSQL, managed services)
- No authentication services (Auth0, Okta, Firebase)
- No analytics services (Google Analytics, Mixpanel)
- No error tracking (Sentry, Rollbar)

---

*Integration audit: 2026-02-23*
