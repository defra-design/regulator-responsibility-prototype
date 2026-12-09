---
title: v4 CSoC first release as all-users; the role split moves to explorations
status: done
started: 2026-12-09
area: v4 CSoC (app/views/v4/certificates-of-compliance/, app/routes/v4/certificates-of-compliance.js); v4 explorations
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# v4 CSoC first release as all-users; the role split moves to explorations

## 1. Context and goal

- **Problem and trigger:** First release gives every regulator the same functionality, but its CSoC pages sit at `/admin-user/` addresses and in an `admin-user/` folder, beside a `basic-user/` folder for a role split that is now out of scope. That makes the release hard to understand (user, 9 Dec 2026: "itll make it much simpler to understand"). Today first release is the `all-users` persona on `/admin-user/` paths (`app/lib/v4/allocation-layer.js:77-81,137`, commit 21d69e93).
- **Who:** The design team and anyone reading the prototype or its docs. The regulator persona is the first release's all-users (the admin user's person and rights under another name). England samples.
- **User needs:** Not needed: no change to what a regulator sees or does.
- **Evidence:** User, 9 Dec 2026, in chat: the role split is out of scope and goes to explorations; first release uses all-users "including folder structures"; "keep admin-user for future exploration". First release vs future iteration: `allocation-layer.js:31-37` and `VERSION.md:18-23`. Explorations hold design explorations that no release page links to (`VERSION.md:33-49`); the folder move pattern is `briefs/2026-11-13-v4-explorations-folder.md`.
- **Outcomes:** First release CSoC addresses and folders say `all-users`. The admin user and basic user CSoC screens are only under `/v4/explorations/`. Every old address still opens the right page.
- **Done looks like:** `/v4/certificates-of-compliance/all-users/certificates` and its details, accept and cancel pages work for the first release. `/v4/explorations/certificates-of-compliance/admin-user/…` and `/basic-user/…` show the future iteration. Old `/admin-user/` and `/basic-user/` CSoC addresses redirect. Tests pass.
- **In scope:**
  - v4 CSoC addresses and template folders: `admin-user/` becomes `all-users/` for first release (user, 9 Dec 2026).
  - The future iteration's CSoC admin user and basic user screens move to `/v4/explorations/certificates-of-compliance/` (user, 9 Dec 2026).
  - Redirects from the old addresses.
  - Links in code and on the home page (Allocation roles, Activity timeline example) point to the new addresses.
  - The screen wall table (`app/data/screen-wall/v4-csoc.json`) and `VERSION.md`.
  - The two home page feature flags marked "Admin user only": "Re-introduce the cancelled tab for CSoC" (`cancelled-tab`) and the Area filter (`area-filter`). They stay as feature flags and work on the all-users first release (user, 9 Dec 2026). Their hints say "Admin user only": see section 4.
  - **Added 9 Dec 2026 (user):** registration and packaging data too. Their first release is all users, and their admin user and basic user views move to explorations ("All users for reg and packagaing first release and admin and bassic user moves to exploration", answered in `briefs/2026-12-09-assign-to-me-on-details-pages.md`). Today they switch with `?persona=` on the same pages. Their scenarios, approach and plan still need adding to this brief.
- **Out of scope:**
  - The 599 doc links in 22 docs: old addresses redirect, so they keep working; they update when each doc is next regenerated (user, 9 Dec 2026).
  - Change records in `app/data/changes/`: history.
  - Approved people: its basic user is `?persona=basic-user` on the same pages, with no `/basic-user/` addresses.
  - v3 `allocation/basic-user` paths: v3 is independent.
  - The exploration include that builds `/all-users/certificates` from `a21.persona` (`explorations/regulator-index/includes/service-links.njk:45`): it starts to work once all-users is a real address; no change planned.
- **Constraints:** v4 only. Copy does not change. Internal persona keys stay (`a21-persona`, `caseworker`). `v4-persona.test.js` and `v4-template-paths.test.js` must pass. Nothing runs on Heroku differently.
- **Data:** No data change. Sample records as today.
- **Decisions already made:** First release is all-users (user, 9 Dec 2026, commit 21d69e93). Admin and basic user roles are exploration (user, 9 Dec 2026, home page Allocation roles, ecb16c48). Screen wall shows first release only (09019d35).
- **Decisions on this brief (user, 9 Dec 2026):** addresses and folders change, not only labels; both future roles go to `/v4/explorations/certificates-of-compliance/{admin-user,basic-user}/…`; doc links stay, behind redirects; the cancelled tab and area filter stay as feature flags on all-users; old `/admin-user/` addresses redirect to `/all-users/`, old `/basic-user/` to the exploration; the exploration admin user and basic user keep working actions; the `?view=future` switch is not the flag meant.
- **Assumptions:** **Assumption:** the exploration admin user shows the two flags too, as it runs the same list code.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

From the `business-analyst` agent, 9 Dec 2026. Complexity: two personas (first-release all-users; future admin-user and basic-user) on three mounts (`/all-users`, exploration `/admin-user`, exploration `/basic-user`) through two routing layers (the routes file's `ROUTE_ROOT`/`journeyBaseFor`, and the persona-from-path middleware). The risk is persona state, not the page moves.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | The session holds `basic-user` (from `?persona=basic-user` elsewhere) and the regulator opens `/all-users/certificates` | The page runs as all-users, whatever the session held | **Assumption**, from "first release = same functionality for all". Today the path regex reads only `admin-user\|basic-user` (`allocation-layer.js:136-138`) |
| S2 | `all-users` in session, regulator opens an exploration `admin-user` page | Shows the future admin user, not all-users | **Assumption**. The `allocation-layer.js:137` exception keeps all-users on admin-user paths and goes; `v4-persona.test.js:5-19` pins it |
| S3 | An old address with a query, from a bookmark or doc: `/v4/certificates-of-compliance/admin-user/certificate-details?orgId=X&tab=team` | 301 to the new page, query kept | User, 9 Dec 2026 (doc links stay behind redirects); pattern `cdp-migration.js:1993-2002` |
| S4 | A form opened before the move posts to an old address: accept, cancel, comment, assign, unassign, bulk assign, cancel confirm | Not lost: the post is redirected with 307/308 or still handled; no half-made decision | **Assumption**, from "old addresses redirect". Forms post to `journeyBase` (`certificates.njk:25`, `list-content.njk:79`) |
| S5 | Which release an old `/admin-user/` address opens | The all-users first release (`/all-users/…`), query kept | User, 9 Dec 2026 (question 1) |
| S6 | An old `/basic-user/` address, and the basic user queues on the exploration dashboard | Open the exploration basic user, persona to match | User, 9 Dec 2026. `detailHref` is hardcoded to `/basic-user/` (`certificates-of-compliance.js:3146`) |
| S7 | A case held by Rachel Adams; the regulator moves between `/all-users/` and the exploration admin user | Holds and allocations stay: keyed by user id, `a21-csoc-*` keys shared | `certificates-of-compliance.js:305`, `allocation-layer.js:81,140`. **Assumption**: shared state across mounts is intended |
| S8 | The allocation layer and the unassign filter are bound to one path (`certificates-of-compliance.js:3288,3298`) | Allocation routes work under `/all-users/` and the exploration admin user | **Assumption**. `routeFilter` admits only `admin-user\|basic-user\|distribute-*` (`cdp-migration.js:1985`) |
| S9 | Redirects and links after a post, and the details back link (`certificate-details.njk:34,48`) | Each stays in its own mount | `certificates-of-compliance.js:2007-2096,2380`; 16 such addresses in `app/` |
| S10 | The release index's CSoC link (`regulator-index.njk:60`, `pathPersona` at `allocation-layer.js:155`) | Goes to `/all-users/certificates`; the exploration `service-links.njk:45` then works too | Brief section 1 |
| S11 | Screen wall cards | Open `/all-users/…` | `app/data/screen-wall/v4-csoc.json` |
| S12 | Area filter or cancelled tab flag `on`, regulator on `/all-users/certificates` | The flag shows on the first release list, as today on `/admin-user/` | User, 9 Dec 2026 (question 2). Read at `cdp-migration.js:285-286,2086-2090`; `isAdmin` is true for all-users (`allocation-layer.js:162`) |
| S13 | Area filter `on`, persona basic-user on the registration or packaging list | No area filter, as today: the persona check is unchanged | `cdp-migration.js:285-286`. Registration and packaging are out of scope |
| S14 | Excel export-all, `/scenario`, `/regulator-index` | Unchanged: no persona in the address | `routeFilter`, `cdp-migration.js:1984` |
| S15 | A bad `orgId` or unknown address under `/all-users/` | Back to `/all-users/certificates`, never an exploration | `certificates-of-compliance.js:301,2007` |
| S16 | A decision made on an exploration page, read on the first release list | Same status: overrides are shared | `cdp-migration.js:1977` |
| S17 | Someone opens a case they do not hold and tries to decide it | Holder-only check still applies on `/all-users/` | `holderOnly` compares the strings `admin-user` and `basic-user` (`certificates-of-compliance.js:289`): a new `all-users` mount skips it unless changed |

Re-run the existing catalogues (`app/docs/certificates-of-compliance/audits/_v4-csoc-allocation-scenarios.json`, `_v4-csoc-scenarios.json`) against the new addresses, rather than listing them again.

**Gotchas:**

- `holderOnly` and `registerDecisionRoutes`' persona argument compare persona strings (S17).
- After the move the session, not the path, decides the persona on `/all-users/` unless the middleware learns `all-users` (S1).
- The `onPersona` guard (`cdp-migration.js:1980`) is keyed to the same exception as `allocation-layer.js:137`.
- `v4-persona.test.js` and `v4-template-paths.test.js:24` need new expectations, not only new paths.
- Words files are read by path (`pageContent("v4/certificates-of-compliance/admin-user/certificates")`): the `.content.md` moves with its template.

**Questions for the team:**

1. ~~Old `/admin-user/` addresses: redirect where?~~ To `/all-users/` (user, 9 Dec 2026). The 599 doc links follow the same rule.
2. ~~Area filter and cancelled tab: delete, or exploration only?~~ Keep them as feature flags on all-users (user, 9 Dec 2026).
3. ~~Exploration actions working, or pages only?~~ Keep them working (user, 9 Dec 2026).

## 3. Approach

- **Existing component or pattern to reuse:** the CSoC route factory `createCsocAllocation` (`certificates-of-compliance.js:69`), already mounted once with a `routeRoot` and a `routeFilter` (`cdp-migration.js:1973-1988`); the explorations redirect pattern (`cdp-migration.js:1993-2002`); the explorations folder (`briefs/2026-11-13-v4-explorations-folder.md`).
- **Reuse across journeys or keep isolated:** reused (user, 9 Dec 2026). One set of route code and list templates serves first release and the exploration, with shared session keys, so a decision or hold made in one shows in the other (S7, S16).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | **Mount the factory twice.** The factory takes the admin folder name as an option (today `admin-user` is written into 89 paths). First mount: `routeRoot` `/certificates-of-compliance`, folder `all-users`, basic user routes filtered out. Second mount: `routeRoot` `/explorations/certificates-of-compliance`, folders `admin-user` and `basic-user`. Same `keyPrefix`, so state is shared. The path-to-persona middleware learns `all-users`. Templates: `admin-user/certificates.njk` moves to `all-users/`; `basic-user/certificates.njk` moves to `v4/explorations/certificates-of-compliance/basic-user/`; the exploration admin user renders the all-users list (no copy). Old addresses redirect (GET 301, POST 308). | Yes. Real addresses, links built from one base, no rewrite to trace | Chosen (user, 9 Dec 2026) |
| B | **Rewrite addresses.** Keep today's routes. A middleware rewrites `/all-users/…` and the exploration addresses to the old `/admin-user/` and `/basic-user/` routes inside the server. Templates move as in A. | No. Smaller diff, but every link the code builds still says `/admin-user/` (16 places), so pages link to addresses that redirect, and the persona comes from the hidden old address | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

No wording is added, changed or removed (user, 9 Dec 2026). Words files move with their templates, unchanged. These lines name the admin user and stay verbatim:

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| All-users list, exploration admin user list | Browser tab title | Certificates and statements of compliance — Admin user — pEPR – GOV.UK | `app/views/v4/certificates-of-compliance/admin-user/certificates.content.md:10`, kept verbatim (user, 9 Dec 2026) |
| Home page, feature flags | Cancelled tab hint | Admin user only. Completed becomes Accepted. | `app/views/index.njk:492`, kept verbatim (user, 9 Dec 2026) |
| Home page, feature flags | Area filter hint | Admin user only. Adds an Area filter and column to registration and packaging data lists. | `app/views/index.njk:503`, kept verbatim (user, 9 Dec 2026) |

Link text on the home page does not change; only `href` values do.

**Wording to remove**

None.

## 5. Plan

**Files that change**

| File | Change |
|---|---|
| `app/routes/v4/certificates-of-compliance.js` | The admin folder name becomes an option (default `admin-user`), used in every route path, `journeyBaseFor` and the list's `assignCountBase`. Template paths follow the moves. The basic user's `detailHref` (:3146) uses the mount's own base |
| `app/routes/v4/cdp-migration.js` | First mount: `/certificates-of-compliance`, folder `all-users`, basic user routes filtered out. Second mount: `/explorations/certificates-of-compliance`, folders `admin-user` and `basic-user`. Same `keyPrefix` and `statusOverridesKey`. `onPersona` and `routeFilter` follow. Redirects: `/certificates-of-compliance/admin-user/…` → `/all-users/…`, `/certificates-of-compliance/basic-user/…` → `/explorations/certificates-of-compliance/basic-user/…`; GET 301, POST 308, query kept |
| `app/lib/v4/allocation-layer.js` | The path sets the persona: `/all-users/` → all-users, `/admin-user/` → admin-user, `/basic-user/` → basic-user. The :137 exception goes. `pathPersona` (:155) gives the release index the right base |
| `app/lib/v4/allocation-layer.js` (default) | With no persona chosen, the default is all-users, not admin-user, so a bare `/v4/regulator-index` opens first release (user, 9 Dec 2026, added during build) |
| `app/lib/v4/allocation-list-view.js` | Only if the CSoC list reaches `assignCountBase` through it: take the folder name, not a fixed `/admin-user` |
| `app/views/v4/certificates-of-compliance/admin-user/certificates.{njk,content.md}` | Move to `all-users/`. `pageContent` path and `journeyBase` from the route, so the exploration admin user renders the same file |
| `app/views/v4/certificates-of-compliance/basic-user/certificates.{njk,content.md}` | Move to `app/views/v4/explorations/certificates-of-compliance/basic-user/`; `pageContent` path and `journeyBase` follow |
| `app/views/v4/certificates-of-compliance/certificate-details.njk` (:48), `includes/list-content.njk` (comment) | Back link built from `journeyBase`, not a fixed `/admin-user/` |
| `app/views/v4/regulator-index.njk` (:60) | CSoC link: all-users → `/certificates-of-compliance/all-users/…`; admin-user and basic-user → the exploration |
| `app/routes/v4/explorations/organisation-view.js` (:93) | Details link → `/all-users/` |
| `app/views/index.njk` (:369) | Activity timeline example `href` → exploration basic user. Allocation roles links stay (`/v4/regulator-index?persona=…`) and reach the exploration through the release index |
| `app/data/screen-wall/v4-csoc.json` | Persona `admin-user` → `all-users` |
| `app/views/v4/VERSION.md` | Addresses and folders |
| `app/data/milestones.json` | Not needed: the v4 milestone already holds all of `app/views/v4/` |
| `tests/lib/v4-persona.test.js`, `tests/lib/v4-template-paths.test.js` | New expectations for S1, S2 (the persona rule changes, agreed in this brief) |

**Must not change**

- Any wording (`scripts/check-copy.js`).
- v3; registration, packaging data and approved people addresses and lists.
- Session keys (`a21-csoc-*`, `a21-persona`, `mvp-coc-status-overrides`) and all data.
- The shared detail, accept and cancel templates: they stay in `v4/certificates-of-compliance/` and both mounts render them.
- Docs and change records (redirects keep their links working).

**Proof**

- `npm test` green.
- `npm run snapshot` compare: the two list pages appear at their new paths; other changed pages differ only in `href` values.
- Walk S1–S17 in the running prototype, in an agent that returns pass or fail per scenario (`feedback-verify-with-an-agent`). Re-run `_v4-csoc-allocation-scenarios.json` and `_v4-csoc-scenarios.json` against the new addresses.
- `curl` each old address (GET and POST) and check the status and `Location`.
- Open `/v4/certificates-of-compliance/all-users/certificates`, a details page, accept and cancel; `/v4/explorations/certificates-of-compliance/admin-user/certificates` and `/basic-user/certificates`; `/screen-wall/v4-csoc`.
- `/assessments/v4-csoc`: say which children go stale.

## 6. Verification

Verified 9 Dec 2026.

- `npm test`: 28 suites, 722 tests pass (after the default persona change too).
- Copy check: `node scripts/check-copy.js` exits 0; no wording added or removed.
- Snapshot compare (`before-v4-csoc-all-users` → `after-v4-csoc-all-users`): 1178 pages, 8 changed, 0 status changed, 123 not reached (the old `/admin-user/` and `/basic-user/` addresses, now redirects), 197 new (the `/all-users/` and exploration addresses). The 8 changed pages differ only in `href` and form `action` values: `/`, `/v4/regulator-index` (four persona variants), `/v4/current-service/confirmation-page` (the release index inside it), the exploration dashboard, and the old pending list (reached through its redirect). As planned.
- Scenarios walked: S1–S17 all pass, walked by an agent against the running prototype (status codes, `Location` headers, `href` and `action` values; S7 and S16 across both mounts; S17 holder-only on `/all-users/`). 50 screen wall card URLs return 200.
- Found during build: a session with no persona chosen was the admin user, so a bare `/v4/regulator-index` linked to the exploration. Default is now all-users (user, 9 Dec 2026).
- Not changed, by scope: the exploration regulator index include (`explorations/regulator-index/includes/service-links.njk:45`) builds `/certificates-of-compliance/<persona>/…`; for admin-user that address now redirects to first release. Only all-users gets the right page there, so S10's note on it holds for all-users only.
- Assessments: `/assessments/v4-csoc` shows 4 children "Changed since 9 December 2026"; v4 CSoC was already changed since assessed before this work.
- Commit: this commit.
