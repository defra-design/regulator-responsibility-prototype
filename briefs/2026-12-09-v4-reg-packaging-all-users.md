---
title: v4 registration, packaging data and approved people first release as all-users; the role split moves to explorations
status: done
started: 2026-12-09
area: v4 registration, packaging data and approved people (app/views/v4/registration/, app/views/v4/packaging-data/, app/views/v4/approved-persons/, app/routes/v4/cdp-migration.js); v4 explorations
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# v4 registration, packaging data and approved people first release as all-users; the role split moves to explorations

Follows `briefs/2026-12-09-v4-csoc-all-users.md` (done, commit 2041e8d7), which did this for CSoC and added registration and packaging data to its scope without planning them. A new brief, because that one is closed.

## 1. Context and goal

- **Problem and trigger:** First release gives every regulator the same functionality, but registration, packaging data and approved people still switch between the all-users, admin user and basic user with `?persona=` on the same pages (`app/lib/v4/allocation-layer.js:130-141`). So a first release address can show the future basic user's view, depending on what the session last held. CSoC already separates them: first release at `/certificates-of-compliance/all-users/`, the role split under `/v4/explorations/certificates-of-compliance/` (2041e8d7).
- **Who:** The design team and anyone reading the prototype or its docs. The regulator persona is the first release's all-users (the admin user's person and rights under another name). England samples.
- **User needs:** Not needed: no change to what a first release regulator sees or does.
- **Evidence:** User, 9 Dec 2026: "All users for reg and packagaing first release and admin and bassic user moves to exploration" (answered in `briefs/2026-12-09-assign-to-me-on-details-pages.md`), and "Add to the all-users brief". First release vs future iteration: `allocation-layer.js:25-37`, `VERSION.md:18-23`. Explorations: `VERSION.md:33-49`.
- **What the basic user changes on these pages today** (`app/routes/v4/cdp-migration.js`):
  - Tabs: own work only (To action, Completed), not the admin tabs (:216-223).
  - Completed: not capped at 12 months (:207-212).
  - Search: only own cases (:257-262).
  - Area filter flag: hidden (:285-287).
  - Details: no Assigned to row (:2492, :3405; approved people `manage-organisation/organisation-details.njk:221`).
  - Approved people: auto-approved applications join the own Completed tab (:2850).
- **Outcomes:** A first release registration, packaging data or approved people address always shows first release, whoever the session last was. The admin user and basic user views of these three are only under `/v4/explorations/`. Old links that ask for a role still open that role's view.
- **Done looks like:** `/v4/registration/index`, `/v4/packaging-data/index` and `/v4/approved-persons/index`, and every page they lead to, run as all-users. `/v4/explorations/{registration,packaging-data,approved-persons}/{admin-user,basic-user}/…` show the role split, with working actions. `?persona=admin-user` or `?persona=basic-user` on a first release page redirects to the same page in the exploration. Tests pass.
- **In scope:**
  - First release addresses stay as they are (`/v4/registration/…`, `/v4/packaging-data/…`, `/v4/approved-persons/…`) and always run as all-users (user, 9 Dec 2026).
  - The admin user and basic user views move to `/v4/explorations/<area>/{admin-user,basic-user}/…`, with the persona in the address, as CSoC's exploration (user, 9 Dec 2026).
  - `?persona=admin-user|basic-user` on a first release page redirects to the exploration page (user, 9 Dec 2026).
  - Approved people too (user, 9 Dec 2026), reversing its exclusion in the CSoC brief.
  - Links that open a role: the home page's Allocation roles, the regulator index for admin-user and basic-user, the exploration dashboard's queues.
- **Out of scope:**
  - v3: independent.
  - CSoC: done in the earlier brief.
  - Doc links: first release addresses do not change, so they keep working.
- **Constraints:** v4 only. Copy does not change. Session keys and data stay. `v4-persona.test.js` must pass with new expectations.
- **Data:** No data change.
- **Decisions already made:** First release is all-users (user, 9 Dec 2026, 21d69e93). Admin and basic user roles are exploration (user, 9 Dec 2026). CSoC's shape: path decides the persona, old addresses redirect (2041e8d7).
- **Assumptions:** **Assumption:** the exploration shares session state with first release (holds, decisions), as CSoC does.

**Clarity:** passes. The three open questions are answered in section 2 (user, 9 Dec 2026).

## 2. Scenarios

From the `business-analyst` agent, 9 Dec 2026 (code read only, nothing run). Complexity: three areas, three personas, two mounts. These areas carry no persona in their path today, and about 110 route and redirect sites build their links from fixed bases (`REG_DETAILS_BASE`, `PD_DETAILS_BASE`, `AP_DETAILS_BASE`, `MO_BASE`, `BASE + '/registration'`, each allocation's `urlBase`). CSoC had a route factory to mount twice; these three do not.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Session holds basic-user; regulator opens `/v4/registration/index`, `/v4/packaging-data/index` or `/v4/approved-persons/index` | Runs as all-users. Today the session decides (`allocation-layer.js:164-166`); the path decides only for CSoC (:137) | User, 9 Dec 2026 (section 1) |
| S2 | Session holds admin-user; opens a first release page | Runs as all-users: same rights, but the account menu and `a21.persona` say all-users | Section 1; `allocation-layer.js:140-158` |
| S3 | An exploration page `/v4/explorations/<area>/basic-user/…` | The path sets basic-user: tabs, search, details and holds follow it | **Assumption**, from CSoC (`allocation-layer.js:137`) |
| S4 | `GET /v4/registration/index?persona=basic-user&tab=completed&reg-search=x` | 301 to `/v4/explorations/registration/basic-user/index?tab=completed&reg-search=x`: other params kept, `persona` dropped | User, 9 Dec 2026; pattern `cdp-migration.js:2000-2003` |
| S5 | Details addresses with `?persona=`: `registration-details?ref=…&size=…`, `submission-details?ref=…`, `manage-organisation/organisation-details?id=…` | Redirect to the exploration's details, `ref`, `id` and `size` kept. Change records carry such links (`app/data/changes/action-only-assigned-cases.json:16-19`) | Section 1; **Assumption** |
| S6 | A POST to a first release address with `?persona=` | Not redirected: runs as all-users, `persona` ignored | **Assumption** |
| S7 | `?persona=all-users` or an unknown value | As today: no redirect | `allocation-layer.js:133` |
| S8 | No persona chosen | all-users (already so); a persona left by a CSoC exploration page does not leak onto these pages | `allocation-layer.js:139-140` |
| S9 | Tabs | First release and exploration admin user: admin tabs (`adminOmitTabs` still applies). Exploration basic user: To action and Completed | `cdp-migration.js:216-223` |
| S10 | Completed 12-month cap | First release and exploration admin user: capped. Exploration basic user: not capped | `cdp-migration.js:207-212` |
| S11 | Search scope | First release: all cases. Exploration basic user: own held or decided only | `cdp-migration.js:259-263,2315,3228` |
| S12 | Area filter flag `on` | Shows on first release lists, export columns and details; hidden for the exploration basic user. The same flag drives CSoC | `cdp-migration.js:285-301,2373,2510,3278,3426`; CSoC brief S12, S13 |
| S13 | Assigned to row on details | All-users and exploration admin user: shown. Basic user: hidden. Approved people's row is on `manage-organisation/organisation-details` | `cdp-migration.js:2492,3405,3736`; `allocation-layer.js:1043-1054` |
| S14 | Approved people auto-approved applications | Join the basic user's own Completed tab only; first release already has them in Completed | `cdp-migration.js:2847-2857` |
| S15 | Holder-only decisions: grant, refuse, query, cancel, accept, reject, transfer | Unchanged on every mount: only the holder decides, by `currentUser.id` | `allocation-layer.js:483-487`; `cdp-migration.js:2661-2670,2878-2884,3343` |
| S16 | Assign, unassign, assign to me, assign count, bulk assign | Work on both mounts; the basic user guard's redirect goes to the exploration list. Today each allocation has one `urlBase` (`listUrl`, `allocActionBase`, `distributeHref`) | **Assumption**; `allocation-layer.js:307,587,617,672,702-706` |
| S17 | Redirects after every POST, `historical-submissions`, `export-all` | Stay in their own mount | `cdp-migration.js:657-658,980-981,1164-1165,2647-3165`; CSoC S9 |
| S18 | Back links, and the Compare data and historical submissions links on details | Return to the list in the same mount | `registration-details.njk`; `cdp-migration.js:2523` |
| S19 | Regulator index | all-users: first release links. admin-user and basic-user: the exploration lists. Today `{{ base }}/…` with no persona (`regulator-index.njk:40,52,56`) | Section 1 |
| S20 | Home page Allocation roles (`?persona=admin-user&view=future`, `?persona=basic-user`) | Still reach the exploration, through the release index | `index.njk:362-363`; section 1 |
| S21 | Exploration dashboard basic user queues | Open the exploration basic user's details | `dashboard.njk:77,102`; `cdp-migration.js:1916`; section 1 |
| S22 | Organisation view links to registration and packaging details | First release | `organisation-view.js:74,80` |
| S23 | Exploration service-links include, screen wall, docs | Service-links builds `base + '/registration/index'`, right for all-users only; screen wall and doc links keep working | `service-links.njk:42-44`; section 1 out of scope |
| S24 | A hold or decision made on the exploration | Shows on the first release list: `a21-reg-*`, `a21-pd-*`, `a21-ap-*` keys shared | Section 1 assumption |
| S25 | A bad `ref` or `id` under the exploration | Back to the exploration list, never first release | CSoC S15 |
| S26 | Tests | `v4-persona.test.js:28-33` pins that `/registration/admin-user/…` does not change the persona: new expectation. `v4-action-only-assigned.test.js:111-121` sets the session persona | Tests |

**Gotchas:**

- CSoC shares `createAllocation`, `isAdmin`, the register guard, `registerDetailRoutes`, `tabFor` and the session persona with these three. A path rule that misses CSoC's paths breaks CSoC.
- `a21-persona` is one session value. A visit to an exploration page changes it for every page without a persona in its path (account menu, regulator index).
- Approved people's details are under `manage-organisation/`, which also serves the current service's search, remove and nominate flows.
- Each allocation's `listUrl` is bound to one `urlBase`.
- `allocationListLocals` and `ownSearch` read `isAdmin(req)`, not the path.

**Questions for the team:**

1. ~~Approved people details live at `/v4/manage-organisation/…`: in the exploration too, or shared?~~ `manage-organisation` runs as all-users too (user, 9 Dec 2026: "can we use all useer for this as well"). It gets no exploration address, so an approved people case opened from the exploration list opens the all-users details (S13: the Assigned to row always shows there).
2. ~~`?persona=`: redirect on GET only?~~ GET only; POSTs to first release addresses run as all-users (user, 9 Dec 2026).
3. ~~Dashboard, organisation view, service-links: follow the persona?~~ Dashboard queues only; organisation view and service-links stay first release, as CSoC (user, 9 Dec 2026).

## 3. Approach

- **Existing pattern to reuse:** CSoC's split (2041e8d7): the path sets the session persona in `personaMiddleware` (`allocation-layer.js:137`), so `isAdmin(req)` and its callers stay as they are; old addresses redirect (`cdp-migration.js:1997-2003`).
- **Persona, either option:** the first release paths (`/v4/registration/`, `/v4/packaging-data/`, `/v4/approved-persons/`, anchored so they never match `/v4/explorations/…`) set all-users; the exploration paths set admin-user or basic-user. `?persona=admin-user|basic-user` on a first release GET redirects to the exploration (S4, S5).
- **Reuse across journeys or keep isolated:** reused, as CSoC. One set of routes and templates; session keys shared (S24).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **One layer in front of the existing routes.** A middleware takes `/v4/explorations/<area>/<persona>/…`, sets the persona from that path, and serves the page from the first release route (`req.url` rewritten after the persona is read). On the way out, in the same place, it maps `/v4/<area>/` back to the exploration address in `res.redirect` and in the rendered HTML (links, form actions, `data-` URLs such as assign count). Exports are files and are not touched. Routes, allocation configs and templates do not change. About 60 lines in one new file. | Yes. Covers S16–S18 and S25 in one place; nothing CSoC uses changes | Chosen (user, 9 Dec 2026) |
| B | **Per-request bases, as CSoC's factory.** Each of the ~110 fixed bases in `cdp-migration.js` (`REG_DETAILS_BASE`, `PD_DETAILS_BASE`, `AP_DETAILS_BASE`, `MO_BASE`, `BASE + '/registration'`, …) and each allocation's `urlBase` (`listUrl`, `allocActionBase`, `distributeHref`, the guard) becomes a function of the request, and the routes are registered on both bases. | No. Real links with no rewriting, but a large change across a 4,000-line routes file and the allocation layer CSoC shares | |

Cost of A: links are remapped as text in the rendered page, so a reader of a route sees `/v4/registration/…` while the exploration page shows `/v4/explorations/registration/basic-user/…`. A comment at the layer and a line in `VERSION.md` say so.

## 4. Content

No wording is added, changed or removed. Templates and words files do not move. Only `href` values change, on the release index and the exploration dashboard.

**Wording to remove**

None.

## 5. Plan

**Files that change**

| File | Change |
|---|---|
| `app/lib/v4/exploration-areas.js` (new) | The layer (option A). For `/v4/explorations/{registration,packaging-data,approved-persons}/{admin-user,basic-user}/…`: serve from the first release route (`req.url` rewritten), and map `/v4/{registration,packaging-data,approved-persons}/` back to the exploration base in `res.redirect` and in rendered HTML. `manage-organisation` links are left alone (question 1). A GET to a first release page with `?persona=admin-user\|basic-user` redirects 301 to the exploration page, other params kept, `persona` dropped (S4, S5); POSTs are not redirected (S6) |
| `app/lib/v4/allocation-layer.js` (`personaMiddleware`) | The path sets the persona, as for CSoC: first release `/registration/`, `/packaging-data/`, `/approved-persons/`, `/manage-organisation/` (anchored, never `/explorations/…`) → all-users; the exploration paths → admin-user or basic-user (S1–S3, S8). `a21` gains the exploration base for the release index |
| `app/routes/v4/cdp-migration.js` | Mount the layer after `personaMiddleware`, before the area routes (one line) |
| `app/views/v4/regulator-index.njk` (:40, :52, :56) | Approved people, registration and packaging data links: all-users → first release, admin-user and basic-user → the exploration (S19, S20) |
| `app/views/v4/explorations/regulator-index/dashboard.njk` (:77–:102) | Registration and packaging data queue links → the exploration basic user (S21). People links stay on `manage-organisation` |
| `app/views/v4/VERSION.md` | Addresses, and how the layer serves them |
| `tests/lib/v4-persona.test.js` | New expectations: first release area paths are all-users whatever the session held (S1, S2); exploration paths set their persona (S3). The existing `/registration/admin-user/assign-count` → all-users expectation still holds |
| `tests/lib/v4-exploration-areas.test.js` (new) | The layer: inbound rewrite, outbound link and redirect mapping, `manage-organisation` untouched, `?persona=` GET redirect, POST not redirected |

**Must not change**

- Any wording (`scripts/check-copy.js`).
- v3; CSoC routes, addresses and behaviour.
- `cdp-migration.js` area routes, allocation configs and templates (option A).
- Session keys (`a21-persona`, `a21-reg-*`, `a21-pd-*`, `a21-ap-*`) and all data.
- Organisation view and the exploration service-links include (question 3).

**Proof**

- `npm test` green.
- `npm run snapshot` capture before the build, compare after: only the release index (admin-user and basic-user variants) and the exploration dashboard change, in `href` values only.
- Walk S1–S26 in the running prototype, in an agent that returns pass or fail per scenario (`feedback-verify-with-an-agent`); re-run `app/docs/cdp-across-journeys/audits/_v4-allocation-lists-scenarios.json` against first release and the exploration basic user.
- Open `/v4/registration/index`, `/v4/packaging-data/index`, `/v4/approved-persons/index` with the session on basic-user; the three exploration lists for admin-user and basic-user, a details page, a decision and an assign on each.
- `/assessments`: say which children of v4 registration, packaging data, approved people and allocation go stale.

## 6. Verification

Verified 9 Dec 2026.

- `npm test`: 30 suites, 731 tests pass.
- Copy check: `node scripts/check-copy.js` exits 0; no wording added or removed.
- Snapshot compare (`before-v4-reg-pd-ap-all-users` → `after-v4-reg-pd-ap-all-users`): 1287 pages, 3 changed, 0 status changed, 0 not reached, 247 new (the exploration addresses). The 3 changed pages differ only in `href` values: `/v4/regulator-index?persona=admin-user&view=future`, `/v4/regulator-index?persona=basic-user` and the exploration dashboard for the basic user. As planned.
- Scenarios walked by an agent against the running prototype: S1–S26 pass, plus a CSoC regression check (first release and exploration lists 200, right tabs). Not reached: the Compare data link on details (S18, behind a flag), and the screen wall (S23; it covers CSoC only).
- By the agreed answers: an approved people case opened from the exploration opens all-users `manage-organisation` details, whose back link returns to the first release list (question 1). The admin user's exploration dashboard links to first release lists (question 3).
- Assessments: v4 registration, packaging data, approved people and allocation were already "changed since last assessed"; this change adds to that. Their scenario catalogues need a re-run against the exploration addresses.
