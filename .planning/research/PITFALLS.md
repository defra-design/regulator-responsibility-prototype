# Domain Pitfalls

**Domain:** Case management dashboard for GOV.UK regulator prototype (pEPR)
**Researched:** 2026-02-23
**Overall confidence:** MEDIUM (based on codebase analysis + GOV.UK design system knowledge; web search unavailable for external validation)

## Critical Pitfalls

Mistakes that cause rewrites or fundamentally break the user research sessions.

### Pitfall 1: Flat Data Model Pretending to Be Relational

**What goes wrong:** The existing `submissions.json` stores each organisation as a flat object with nested arrays (`largeProducerSubmissions`, `smallProducerSubmissions`, `persons`). Building a dashboard that aggregates tasks across these nested structures without a proper indexing/lookup layer leads to increasingly tangled Nunjucks templates full of nested loops and brittle `find()` chains. Every new view (by priority, by org, by type) requires re-traversing the same data differently.

**Why it happens:** The v1 data model was designed for separate list pages -- each workflow (registration, packaging data, approved persons) queries a different slice of the same objects. A dashboard needs cross-cutting views that the flat structure was never designed for.

**Consequences:** Templates become unreadable. Route files balloon with data transformation logic that belongs in a utility layer. Priority sorting requires parsing date strings ("15 Nov 2025") that aren't machine-sortable. Session state mutations become unpredictable when the same submission appears in multiple dashboard sections.

**Prevention:**
- Build a `dashboard-data.js` utility in `app/lib/` that transforms `submissions.json` into dashboard-ready structures at load time -- a flat array of "tasks" with normalised fields (`taskType`, `orgId`, `orgName`, `submittedDate` as ISO string, `daysOld`, `priorityLevel`)
- Never transform data in Nunjucks templates -- do all aggregation and sorting in routes/lib, pass pre-computed arrays to templates
- Add a `parseDateToISO()` utility immediately -- the existing "15 Nov 2025" format cannot be sorted correctly without conversion

**Detection:** Warning signs include: Nunjucks templates with more than one level of `{% for %}` nesting; route handlers longer than 30 lines of data manipulation; dates being compared as strings.

**Phase:** Must be addressed in Phase 1 (data layer) before any dashboard views are built.

---

### Pitfall 2: Dashboard That Shows Everything, Prioritises Nothing

**What goes wrong:** The dashboard becomes a wall of cards/rows showing all tasks across all types with no visual hierarchy. Users cannot tell what needs attention first. Priority indicators are added as coloured tags but the actual ordering remains alphabetical or by submission date, not by urgency. During user research, participants say "I don't know where to start" -- which is the exact problem v1 already has.

**Why it happens:** Designers add priority labels (red/amber/green tags) but forget that priority must drive the sort order, grouping, and information density. A "High priority" tag on the 15th item in a list is functionally invisible.

**Consequences:** The prototype fails to test its core hypothesis -- that age/SLA-based prioritisation improves regulator efficiency. User research produces no useful signal because the dashboard doesn't actually behave differently from a filtered list.

**Prevention:**
- Sort tasks by priority first, then by age within each priority level -- never alphabetically or by submission date alone
- Group cards by priority band (Overdue / Due soon / On track) with clear visual separation using `govuk-heading-m` group headings, not just tag colours
- Show counts per group so users can see the shape of their workload at a glance ("3 overdue, 12 due this week, 45 on track")
- Limit what's visible on first load -- show overdue and due-soon items; put on-track items behind a "Show all" or separate tab

**Detection:** If the dashboard has a single flat list of cards with no groupings, this pitfall is active. If priority is only expressed through tag colour, this pitfall is active.

**Phase:** Phase 2 (dashboard views). The data layer from Phase 1 must produce priority groupings, not just priority values.

---

### Pitfall 3: Organisation View That Duplicates Rather Than Aggregates

**What goes wrong:** The "organisation-centric view" ends up being a page with separate sections that each look like miniature versions of the existing v1 list pages -- a registration table, a packaging data table, an approved persons table -- all under one org heading. Users still have to mentally aggregate across sections. It's the v1 index page reorganised by org rather than a genuinely unified view.

**Why it happens:** The existing v1 architecture has completely separate routes and templates for each task type. The path of least resistance is to include those same templates/partials on one page. But this produces a page that's long, repetitive, and fails to surface relationships between tasks (e.g., "this org's registration is pending AND their approved person was rejected -- these are related").

**Consequences:** User research shows no improvement over v1. The org page is too long for users to scan. Related tasks that should inform each other are visually separated.

**Prevention:**
- Design the org view as a single unified task list (one `govukSummaryList` or card list) where each row is a task regardless of type, sorted by priority
- Use task type as a secondary label (tag), not as a grouping mechanism
- Surface cross-task signals explicitly: "2 tasks pending for this organisation" with a combined status summary at the top
- Keep the org page to one screen height for the common case (3-5 tasks per org)

**Detection:** If the org page has more than 2 horizontal rules or section headings, it's probably duplicating rather than aggregating.

**Phase:** Phase 3 (organisation view). Requires the unified task data model from Phase 1.

---

### Pitfall 4: Session State Collisions Between Dashboard and Detail Views

**What goes wrong:** The v1 pattern of using session flags for temporary UI state (`justGrantedRef`, `justRefusedRef`, filter values) collides when the dashboard introduces new navigation paths. A user grants a registration from the dashboard, gets redirected to the detail page with a success banner, clicks "Back to dashboard", and now the dashboard's filter state has been silently modified by the detail page interaction. Or worse: two tasks for the same org get their session flags confused.

**Why it happens:** The Prototype Kit stores everything in a flat `req.session.data` namespace. v1 works because each workflow is isolated -- you enter registrations, do things, leave. A dashboard creates cross-cutting navigation paths where session keys from different workflows coexist and can interfere.

**Consequences:** Banners appear on wrong pages. Filters reset unexpectedly. "Back" navigation shows stale data. Users during research sessions hit confusing states that waste research time.

**Prevention:**
- Namespace all v2 session keys with a prefix: `v2-dashboard-` for dashboard state, `v2-task-` for task interaction state
- Clear task-specific session state when returning to dashboard, not when showing the detail page
- Use query parameters instead of session for one-time display flags (e.g., `?granted=REF123`) -- parse on the detail page, show banner, no cleanup needed
- Test the full loop: dashboard -> detail -> action -> detail (with banner) -> back to dashboard -> detail again (no banner)

**Detection:** Any session key that doesn't have a `v2-` prefix is a collision risk. Any "back" navigation that shows unexpected banners or filter states.

**Phase:** Phase 1 (route architecture). Must be established before any v2 routes are written.

---

### Pitfall 5: Dates That Cannot Be Sorted or Calculated Against

**What goes wrong:** The existing data uses human-readable date strings ("15 Nov 2025") which cannot be sorted, compared, or used to calculate age/SLA proximity without parsing. Priority calculation requires knowing "how many days since submission" and "how many days until SLA deadline" -- neither is possible with the current date format.

**Why it happens:** In v1, dates are display-only. They appear in tables and detail pages but are never compared or calculated against. The format was chosen for readability, not computation.

**Consequences:** Priority sorting produces wrong results (string sort puts "9 Jan" after "15 Nov"). SLA calculations require fragile date parsing. Prototype shows incorrect priority ordering during user research, undermining the hypothesis being tested.

**Prevention:**
- Add ISO date fields to submissions data (`submittedDateISO: "2025-11-15"`) alongside existing display dates -- do not replace the human-readable format as v1 depends on it
- Build a `calculatePriority(submittedDateISO, taskType)` function in `app/lib/` that returns a priority object: `{ level: "overdue"|"due-soon"|"on-track", daysOld: 42, slaDaysRemaining: -5 }`
- Define SLA thresholds per task type in a config object, not hardcoded in route logic
- Use the data-loader to compute priority at load time, so templates and routes never do date arithmetic

**Detection:** Any code that calls `new Date("15 Nov 2025")` or tries to sort on the existing `date` field. Any priority display that doesn't match expected ordering.

**Phase:** Phase 1 (data layer). Blocks all priority features.

## Moderate Pitfalls

### Pitfall 6: Overbuilt Dashboard That Cannot Be Changed Between Research Rounds

**What goes wrong:** The dashboard is built with complex, tightly coupled templates that make it hard to change the layout, grouping, or information shown on cards between user research sessions. The designer runs a round of research, learns that users want different information on the cards, and it takes days to restructure because the template logic is tangled.

**Prevention:**
- Build dashboard cards as a single Nunjucks include (`includes/task-card.njk`) that accepts a flat task object -- changing what's displayed means editing one file
- Keep card content minimal: org name, task type tag, submission date, priority indicator, action link. Resist adding detail fields to cards
- Use the GOV.UK summary card pattern (`govukSummaryList` with card headings) rather than custom HTML -- it's designed for exactly this use case
- Structure routes so swapping between card layout and table layout is a template change, not a data change

**Detection:** If changing what appears on a dashboard card requires editing more than 2 files, the coupling is too tight.

**Phase:** Phase 2 (dashboard views). Architectural decision that affects iteration speed.

---

### Pitfall 7: Not Testing With Realistic Data Volumes

**What goes wrong:** The prototype is built and tested with 5-10 submissions. During user research, the facilitator says "imagine there are 200 items here" but the participant can only see 8 neatly fitting on screen. The dashboard's value proposition (prioritisation, grouping) is invisible at small data volumes. Priority grouping with 2 items per group looks pointless.

**Prevention:**
- Populate `submissions.json` with at least 40-60 entries across different task types, statuses, and date ranges before user research
- Include realistic distribution: mostly on-track (70%), some due-soon (20%), a few overdue (10%)
- Include multiple tasks per organisation for the org-centric view to be meaningful (at least 5 orgs with 3+ tasks each)
- Build a simple data generation script or manually duplicate/vary existing entries

**Detection:** If `submissions.json` has fewer than 30 entries, data volume is too low for meaningful dashboard testing.

**Phase:** Phase 1 (data layer) for structure; Phase 2 (pre-research) for volume.

---

### Pitfall 8: Ignoring the "Back to Dashboard" Navigation Problem

**What goes wrong:** Users drill into a task detail page from the dashboard, complete an action (grant/refuse), and the back link takes them to `javascript:window.history.back()` which goes to the confirmation page, not the dashboard. Or the back link goes to the v1-style list page instead of the v2 dashboard. Navigation loops form.

**Prevention:**
- Never use `javascript:window.history.back()` for back links from detail pages reached via the dashboard -- always use explicit URLs
- Pass a `returnTo` query parameter when navigating from dashboard to detail: `?ref=REF123&returnTo=dashboard`
- After completing an action (grant/refuse), redirect to the detail page with success banner, and set that page's back link to the dashboard
- Test the full navigation cycle: dashboard -> detail -> action confirmation -> detail (with banner) -> back to dashboard

**Detection:** Any back link using `window.history.back()` on a page reachable from multiple entry points (dashboard AND list page).

**Phase:** Phase 2 (dashboard views) and Phase 3 (action flows).

---

### Pitfall 9: Custom CSS That Fights GOV.UK Frontend

**What goes wrong:** Dashboard layouts require card grids, priority colour coding, and information density that doesn't exist in standard GOV.UK components. The developer writes custom CSS that breaks responsive behaviour, conflicts with GOV.UK spacing scale, or introduces non-standard colour usage that confuses research participants about what's "real" GOV.UK.

**Prevention:**
- Use GOV.UK grid classes (`govuk-grid-column-one-third`) for card layouts, not CSS grid or flexbox
- Use only GOV.UK tag colours for priority: `govuk-tag--red` (overdue), `govuk-tag--yellow` (due soon), `govuk-tag--blue` (on track) -- these are established conventions
- Wrap all v2 custom styles in `.v2 { }` scope in a `_v2.scss` file
- Test at mobile viewport -- if cards stack badly, the custom CSS is fighting the grid

**Detection:** Any CSS that uses `display: grid`, `display: flex`, or colour values not from the GOV.UK colour palette.

**Phase:** Phase 2 (dashboard views). CSS decisions that are hard to undo later.

## Minor Pitfalls

### Pitfall 10: Count Badges That Don't Update After Actions

**What goes wrong:** The dashboard shows "Registration submissions (12)" but after granting one, the count still shows 12 because the session data hasn't actually changed the submission status in the underlying data array.

**Prevention:** In the dashboard route, always recount from the current session data state, never cache counts. Accept that in a prototype, counts may be approximate -- document this for research facilitators.

**Phase:** Phase 2 (dashboard views).

---

### Pitfall 11: Filter State Leaking Between v1 and v2

**What goes wrong:** v1 filter session keys (`registration-type`, `submission-status`) are the same keys that v2 might use, causing filters set in v1 to appear active in v2 or vice versa.

**Prevention:** Prefix all v2 filter keys: `v2-registration-type`, `v2-submission-status`. Or use a nested object: `req.session.data.v2Filters = {}`.

**Phase:** Phase 1 (route architecture).

---

### Pitfall 12: Accessibility Gaps in Priority Indicators

**What goes wrong:** Priority is conveyed only through colour (red/amber/green tags). Screen reader users and colour-blind users get no priority information. This is a WCAG 2.2 AA failure and will be flagged in any accessibility review.

**Prevention:** Always include text in priority tags ("Overdue", "Due soon", "On track") -- never colour-only. Use `govukTag` macro which handles this correctly. Add visually hidden text if additional context is needed: "Overdue -- submitted 42 days ago".

**Phase:** Phase 2 (dashboard views). Must be correct from the start.

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Data layer (Phase 1) | Date format prevents sorting (Pitfall 5) | Add ISO dates and priority calculator before any views |
| Data layer (Phase 1) | Session namespace collisions (Pitfall 4) | Establish v2 key prefix convention before writing routes |
| Dashboard views (Phase 2) | Flat list with no visual hierarchy (Pitfall 2) | Group by priority band, not just sort |
| Dashboard views (Phase 2) | Custom CSS breaking GOV.UK patterns (Pitfall 9) | Use only GOV.UK grid and tag components |
| Dashboard views (Phase 2) | Low data volume hides dashboard value (Pitfall 7) | Populate 40+ submissions before research |
| Organisation view (Phase 3) | Duplicated sections not unified view (Pitfall 3) | Single task list per org, type as label not grouping |
| Action flows (Phase 3) | Navigation loops after grant/refuse (Pitfall 8) | Explicit returnTo parameter, never history.back() |
| Iteration (ongoing) | Tightly coupled templates slow changes (Pitfall 6) | Single card include, minimal card content |

## Sources

- Direct analysis of existing codebase: `app/data/submissions.json`, `app/routes/v1/manage-registration.js`, `app/views/v1/regulator-index.njk`
- GOV.UK Design System component guidance (training data, MEDIUM confidence)
- GOV.UK Prototype Kit v13 session management patterns (observed in codebase, HIGH confidence)
- Case management dashboard anti-patterns from government digital service community (training data, MEDIUM confidence)
