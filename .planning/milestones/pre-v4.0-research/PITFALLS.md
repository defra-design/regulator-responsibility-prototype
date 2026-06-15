# Domain Pitfalls: Adding CoC MVP Alongside Existing v3 Exploration

**Domain:** MVP prototype subsection added within an existing GOV.UK Prototype Kit exploration version
**Researched:** 2026-03-24
**Confidence:** HIGH (based on codebase analysis of existing v3 routes, session patterns, data model, and Prototype Kit v13 auto-serving behaviour)

---

## Critical Pitfalls

Mistakes that cause broken routes, corrupted session state, or an MVP that cannot be demonstrated independently.

### Pitfall 1: URL and route collisions between exploration and MVP

**What goes wrong:** The MVP pages are placed in `views/v3/certificates-of-compliance/` alongside the 7 existing filter variants and action pages. Prototype Kit v13 auto-serves any `.njk` file as a GET route. If the MVP uses a filename that clashes with an existing exploration page (e.g., a new `certificate-details.njk` for the MVP), it silently overwrites the exploration page. Worse, if the MVP list page is named `certificates-of-compliance.njk`, it replaces the main exploration variant.

**Why it happens:** The exploration folder already has 15 `.njk` files. The developer names the MVP version of a page without checking what already exists. Prototype Kit does not warn about file overwrites -- whoever is last in the filesystem wins.

**Consequences:** Stakeholder demos break because navigating to the exploration version loads the MVP version (or vice versa). The 7 filter variants that represent weeks of design exploration become inaccessible. Rollback is messy because git history shows the file was replaced, not that two versions coexist.

**Prevention:**
- Place all MVP pages in a dedicated subfolder: `views/v3/certificates-of-compliance/mvp/` -- this gives them the URL prefix `/v3/certificates-of-compliance/mvp/` which cannot collide with exploration URLs
- Alternatively, use a clear naming convention like `mvp-certificate-list.njk`, `mvp-certificate-details.njk` -- but the subfolder approach is stronger because it creates a namespace boundary
- Before creating any MVP page, run `ls app/views/v3/certificates-of-compliance/` and verify no name collision
- Document the URL scheme in VERSION.md so both exploration and MVP URLs are discoverable

**Detection:** If any MVP page filename matches an existing exploration page filename in the same directory, this pitfall has occurred.

**Phase to address:** Phase 1 (project setup) -- establish the MVP folder/naming convention before writing any templates.

---

### Pitfall 2: Session state pollution between exploration and MVP routes

**What goes wrong:** The exploration routes use session keys like `coc-status-overrides`, `coc-just-accepted`, `coc-just-cancelled`, `coc-activity-log`, and 6 filter dimension keys prefixed with `coc-`. The MVP routes reuse these same session keys because the developer copies the action pattern from the exploration code. Now accepting a certificate in the MVP flow changes the certificate's status in the exploration view too -- or worse, a filter applied in the exploration list contaminates the MVP list.

**Why it happens:** All v3 routes share a single `req.session.data` object (Express session is global per browser session). The exploration code has established session key conventions (`coc-*`), and the natural instinct is to follow them. The existing `coc-status-overrides` pattern is keyed by `orgId`, not by "which prototype section originated the override."

**Consequences:** During a stakeholder walkthrough of the MVP, the facilitator first demos the exploration prototype to show design rationale. When they navigate to the MVP, certificates already show as "Accepted" because the exploration session overrides leaked through. The demo is ruined, or the facilitator must clear session data between views (which also clears the MVP state). This is the single most likely bug to hit during a live demo.

**Prevention:**
- Use a distinct session key prefix for all MVP state: `mvp-coc-status-overrides`, `mvp-coc-just-accepted`, `mvp-coc-activity-log`, `mvp-coc-filter-*`
- Never reuse existing `coc-*` session keys in MVP routes, even if the logic is identical
- Create a constants object at the top of the MVP route file that defines all session keys, making the prefix explicit and searchable
- The MVP enrichment function (equivalent to `buildCertList`) must read from `mvp-coc-status-overrides`, not `coc-status-overrides`
- If the MVP data model is simpler than exploration (see Pitfall 4), the session override shapes will differ anyway -- sharing keys would cause type mismatches

**Detection:** If any MVP route handler reads or writes a session key that starts with `coc-` (without `mvp-` prefix), this pitfall has occurred. Grep the MVP route file for `req.session.data['coc-` and it should return zero matches.

**Phase to address:** Phase 1 (route setup) -- define the session key namespace before writing any action handlers.

---

### Pitfall 3: Express route registration order conflicts

**What goes wrong:** The MVP route module is registered in `routes/v3/index.js` alongside `registerCocRoutes(router)`. Both modules define routes under the `/certificates-of-compliance/` path prefix. Express matches the first registered route, so if the exploration module registers `GET /certificates-of-compliance/certificate-details` before the MVP module registers `GET /certificates-of-compliance/mvp/certificate-details`, there is no collision. But if the MVP accidentally registers a catch-all or a route without the `mvp/` prefix, it shadows the exploration route (or vice versa).

**Why it happens:** The exploration route file (`certificates-of-compliance.js`) is 1,435 lines and registers ~20 routes. The developer adds MVP routes to the same file "to keep CoC together" or registers them in a new file but uses paths without the `mvp/` segment.

**Consequences:** GET requests to exploration pages return 404 or render the wrong template. POST handlers for accept/cancel fire the wrong logic. The bug is silent -- Express does not warn about shadowed routes.

**Prevention:**
- Create a separate route file: `routes/v3/coc-mvp.js` with its own `registerCocMvpRoutes(router)` export
- All MVP route paths must include the `/certificates-of-compliance/mvp/` prefix segment
- Register the MVP module in `index.js` after the exploration module (order matters for Express, later registration cannot shadow earlier ones if paths differ)
- Do NOT add MVP routes to the existing `certificates-of-compliance.js` file -- it is already 1,435 lines and mixing concerns will make both unmaintainable
- Add a comment block at the top of the MVP route file documenting the path namespace: "All routes in this file are prefixed with /certificates-of-compliance/mvp/"

**Detection:** If the MVP route file defines any path that does not contain `/mvp/` (or equivalent namespace segment), this pitfall has occurred.

**Phase to address:** Phase 1 (route file creation).

---

### Pitfall 4: MVP data model diverges silently from exploration data

**What goes wrong:** The MVP needs a simpler, stakeholder-focused subset of the certificate data. The developer creates a new JSON file (`mvp-certificates.json`) with a different shape -- maybe fewer materials, no history array, different field names. The shared libs (`coc-utils.js`, `coc-filtering.js`) expect the exploration data shape and crash when passed MVP data. Or the developer avoids the new file and modifies `certificates.json` to suit the MVP, breaking the exploration views.

**Why it happens:** The exploration `certificates.json` has 25 organisations with complex scenario coverage (partial compliance, late submissions, non-submitters, cancelled certificates, resubmissions). The MVP may only need 8-10 records with focused scenarios. The temptation is to either simplify the shared data (breaking exploration) or fork the data (losing library compatibility).

**Consequences:** Shared utility functions throw errors because `cert.materials` is structured differently in MVP data. Or the exploration prototype loses edge-case coverage because the developer "cleaned up" `certificates.json`. Either way, one prototype breaks to serve the other.

**Prevention:**
- Keep `certificates.json` untouched -- it serves the exploration prototype
- For the MVP, use the SAME data file but load a filtered/transformed subset in the MVP route handler (e.g., `Object.values(certificatesData.certificates).filter(c => mvpOrgIds.includes(c.orgId))`)
- Define the MVP org ID whitelist as a constant array in the MVP route file
- If the MVP needs additional fields not in exploration data (e.g., `publicRegisterStatus`), add them to the source `certificates.json` for the whitelisted orgs -- this enriches exploration without breaking it
- Keep shared lib functions (`getObligationStatus`, `getMaterialBreakdown`) working on the same data shape -- they are pure functions and will work correctly on any subset of the same-shaped data
- If the MVP truly needs a different data shape, create an adapter function in the MVP route file that transforms exploration-shaped data into MVP-shaped data, rather than maintaining two data files

**Detection:** If a file named `mvp-certificates.json` exists with a different object shape than `certificates.json`, or if `certificates.json` has been modified in ways that remove existing edge cases, this pitfall has occurred.

**Phase to address:** Phase 1 (data strategy decision).

---

## Moderate Pitfalls

### Pitfall 5: Shared includes break when MVP simplifies the page structure

**What goes wrong:** The exploration certificate detail page uses 4 Nunjucks includes (`detail-materials.njk`, `detail-signer.njk`, `detail-history.njk`, `activity-log.njk`) with MoJ sub-navigation. The MVP detail page is simpler (maybe no history tab, no sub-nav). The developer imports the exploration includes into the MVP template, but the MVP context object does not pass all required variables (e.g., `signer`, `history`, `activityLog`). The include renders with blank sections or throws an error.

**Why it happens:** Reuse feels efficient. The exploration includes are well-tested and look right. But they were designed for the exploration's richer context object.

**Prevention:**
- Build fresh includes for the MVP in `views/v3/certificates-of-compliance/mvp/includes/` -- they will be simpler and purpose-built
- If an exploration include is genuinely reusable (e.g., `detail-materials.njk` which takes a `breakdown` array), verify it works by checking every variable reference in the include against the MVP route's `res.render()` context
- Prefer duplication over fragile sharing -- the MVP is a stakeholder deliverable, not a refactoring exercise
- If sharing, add defensive checks in the include: `{% if history %}...{% endif %}` so missing data renders nothing rather than erroring

**Detection:** If an MVP template includes a file from the exploration `includes/` directory without verifying all variables are provided, this pitfall has occurred.

**Phase to address:** Phase 2 (template creation).

---

### Pitfall 6: MVP action flows missing audit trail fields

**What goes wrong:** The exploration accept/cancel flows record `reviewedBy`, `actionDate`, and activity log entries. The MVP copies the flow but omits the regulator ID (just records the name) or forgets to push to the activity log. The stakeholder requirements explicitly call for "regulator ID and timestamp audit trail" but the MVP session override only stores `{ reviewStatus: 'Accepted' }`.

**Why it happens:** The developer focuses on the happy path (status changes, success banner) and treats the audit trail as a detail to add later. The exploration code does record audit data, but the developer may simplify when copying to avoid "over-engineering the MVP."

**Consequences:** During stakeholder review, someone asks "who accepted this and when?" and the prototype cannot answer. This is a stated requirement for Increment 1.

**Prevention:**
- Define the audit record shape before building any action handler: `{ action, regulatorId, regulatorName, timestamp, reason (if cancel), orgId }`
- The `currentUser` session object already provides `id` and `name` -- use both
- Write the activity log push FIRST in the POST handler, before the redirect -- it is the most important side-effect
- The timestamp should include time of day, not just date -- use `new Date().toLocaleString('en-GB', { ... })` with hours and minutes
- Test by accepting a certificate and immediately checking the detail page for the audit entry

**Detection:** If the MVP accept/cancel POST handler does not write to an activity log with both regulator ID and timestamp, this pitfall has occurred.

**Phase to address:** Phase 3 (action flows).

---

### Pitfall 7: Public register built as a separate data silo

**What goes wrong:** The public register page is built with its own data source or its own session state, disconnected from the certificate review data. Accepting a certificate in the MVP does not update the public register view. The developer has to manually keep two data representations in sync.

**Why it happens:** "Public register as a separate page concept" suggests it is independent. The developer builds it as a standalone page with a static data snapshot rather than deriving it from the same enriched certificate data used by the list and detail pages.

**Consequences:** A certificate is accepted in the MVP, the success banner shows, but navigating to the public register still shows the old status. This inconsistency is immediately visible to stakeholders.

**Prevention:**
- The public register page must read from the same data source as the certificate list, including session overrides
- Reuse the same enrichment function (the MVP's equivalent of `buildCertList`) to generate the public register data
- The public register is a VIEW of the certificate data with columns filtered for public display, not a separate data entity
- It only needs: org name, type, compliance year, compliance status (derived from `reviewStatus` and `obligationStatus`)
- Build it as the last page, after accept/cancel flows work, so the data pipeline is proven

**Detection:** If the public register page loads data without applying `mvp-coc-status-overrides`, this pitfall has occurred.

**Phase to address:** Phase 4 (public register).

---

### Pitfall 8: Cancellation notification flow creates orphaned session state

**What goes wrong:** The cancel flow captures a reason, optional note, and resubmission flag across form fields. After the POST redirect, these form values remain in `req.session.data` (Prototype Kit auto-stores all form inputs in session). If the user then cancels a different certificate, the form pre-populates with the previous certificate's cancellation reason. Or the "cancellation notification" page reads stale session data from a previous cancellation.

**Why it happens:** Prototype Kit auto-stores every `<input name="...">` value in session. The exploration code explicitly deletes form keys after POST (`delete req.session.data['cancel-reason']`). If the MVP developer does not copy this cleanup step, form data persists.

**Consequences:** The cancellation notification shows the wrong reason or the wrong organisation name. During a demo, this looks like a data integrity bug.

**Prevention:**
- After every MVP POST handler that processes form data, explicitly delete all form field keys from session
- Use MVP-namespaced form field names (e.g., `mvp-cancel-reason` instead of `cancel-reason`) to prevent collision with exploration form fields that use the same names
- The cancellation notification page should read from the session override object (where the reason was stored during POST), not from the raw form field keys
- Add a cleanup checklist comment in the POST handler: "// Clean up form fields from session"

**Detection:** If form field `name` attributes in MVP templates match those in exploration templates without a distinct prefix, this pitfall has occurred.

**Phase to address:** Phase 3 (cancel action flow).

---

### Pitfall 9: Version navigation breaks when MVP is not linked from v3 index

**What goes wrong:** The v3 index page (`regulator-index.njk`) links to the exploration CoC pages but not to the MVP. Stakeholders cannot find the MVP without a direct URL. Or worse, the MVP has no back links to the v3 index, so once inside the MVP there is no way to navigate out without using the browser back button.

**Why it happens:** The v3 index was built for the exploration phase and nobody updates it when the MVP is added. The developer tests via direct URL and forgets that stakeholders need a discoverable entry point.

**Consequences:** Stakeholder review sessions waste time as the facilitator searches for the right URL or shares a link. The MVP feels disconnected from the prototype.

**Prevention:**
- Add an "MVP" section to the v3 index page with a clear link to the MVP certificate list
- Visually distinguish exploration links from MVP links (e.g., a heading "Stakeholder MVP" above the MVP link, "Design exploration" above the exploration links)
- Every MVP page should have a back link that works within the MVP flow (not `javascript:window.history.back()` which might navigate to exploration pages)
- The MVP list page should link back to the v3 index

**Detection:** If `regulator-index.njk` has no link containing `/mvp/`, this pitfall has occurred.

**Phase to address:** Phase 1 (project setup) -- add the link immediately when creating the MVP folder.

---

## Minor Pitfalls

### Pitfall 10: SCSS scope collision between exploration and MVP styles

**What goes wrong:** The existing `_v3.scss` contains styles scoped to `.v3 { ... }`. MVP pages inherit these styles, which is usually fine. But if the MVP needs different table density, tag colours, or layout widths, adding overrides to `_v3.scss` affects exploration pages too.

**Prevention:**
- Add MVP-specific styles inside a nested scope: `.v3 .mvp-coc { ... }`
- Add a wrapper class to the MVP layout or page templates: `<div class="mvp-coc">...</div>`
- Keep MVP styling minimal -- use GOV.UK utility classes wherever possible
- Do not modify existing `.v3` styles that affect exploration pages

**Phase to address:** Phase 2 (when building MVP templates).

---

### Pitfall 11: Forgetting to handle resubmission state in the MVP

**What goes wrong:** The MVP requirements include "accept action for resubmissions" but the developer builds accept as a one-shot action. After accepting, if a certificate is cancelled and the producer resubmits, the session override still shows "Accepted" from the first action. There is no way to re-process a certificate.

**Prevention:**
- The cancel action must clear any existing accept override for that orgId before writing the cancel override
- After cancellation with `resubmissionRequested: true`, the certificate should appear in the review list again (not in the completed list)
- The activity log must show the full sequence: Accepted -> Cancelled (reason) -> Resubmitted -> Accepted
- Test the full cycle: accept, cancel with resubmission, verify it returns to reviewable state

**Phase to address:** Phase 3 (action flows) -- test the resubmission cycle explicitly.

---

### Pitfall 12: Building the MVP with the exploration's full data complexity

**What goes wrong:** The MVP loads all 25 organisations with their full material breakdowns, history arrays, signer data, and contact details. The MVP list page is overwhelmed with data that distracts from the core flows. Stakeholders spend time reading individual records instead of evaluating the workflow.

**Prevention:**
- Whitelist 8-12 organisations for the MVP with a curated distribution: 4 submitted+met, 2 submitted+not-met, 2 not-submitted, 1 late, 1 compliance scheme
- Each org needs just enough data to demonstrate the flow, not every edge case
- Use the filtering approach (Pitfall 4 prevention) rather than a separate data file
- The MVP is about demonstrating the workflow, not stress-testing the data model

**Phase to address:** Phase 1 (data strategy).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|---|---|---|
| Project setup (folder structure, routing) | URL collisions (Pitfall 1), route conflicts (Pitfall 3), missing v3 index link (Pitfall 9) | Create `mvp/` subfolder, separate route file with namespaced paths, update index immediately |
| Data strategy | Data model divergence (Pitfall 4), excessive data complexity (Pitfall 12) | Filter same data file by org ID whitelist, curate 8-12 focused records |
| Template creation | Include compatibility (Pitfall 5), SCSS collision (Pitfall 10) | Build fresh MVP includes, use `.mvp-coc` scope for custom styles |
| Action flows (accept/cancel) | Session pollution (Pitfall 2), missing audit trail (Pitfall 6), orphaned form state (Pitfall 8), resubmission cycle (Pitfall 11) | Namespace all session keys with `mvp-` prefix, write audit log first, clean up form fields, test full resubmission cycle |
| Public register | Data silo (Pitfall 7) | Derive from same enriched data with session overrides applied |

---

## Sources

- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/routes/v3/index.js` -- v3 route registration showing shared router and module pattern
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/routes/v3/certificates-of-compliance.js` -- 1,435-line exploration route file with session override pattern, filter keys, and action handlers
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/lib/coc-utils.js` -- shared utility functions expecting `certificates.json` data shape
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/lib/coc-filtering.js` -- filter library with `coc-` prefixed session key convention
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/data/certificates.json` -- exploration data model with 25 organisations, per-material objects, history arrays
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/views/v3/certificates-of-compliance/` -- 15 existing exploration templates including 7 filter variants
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/views/v3/VERSION.md` -- v3 version documentation listing all pages and includes
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/.planning/PROJECT.md` -- milestone scope confirming MVP requirements (audit trail, public register, resubmission)
