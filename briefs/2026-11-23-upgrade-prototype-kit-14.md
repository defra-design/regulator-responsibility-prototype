---
title: Upgrade to Prototype Kit 14
status: done
started: 2026-11-23
area: the whole prototype: package.json, the route files Express 5 breaks (v1, v3, v4), and the docs that name the versions
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Upgrade to Prototype Kit 14

## 1. Context and goal

- **Problem and trigger:** The prototype is a major version behind on the kit, and behind on GOV.UK Frontend and DWP Frontend. Kit 13.20.5 is the last 13.x release, so it gets no more fixes. Trigger: user, 23 Nov 2026: "are these most recent, do they need updating?" then "can we update all of them, would this impact anything?" and, to the two-step recommendation, "yes please".
- **Who:** The interaction designer and anyone who runs or opens the prototype. No regulator persona: nothing a user sees is meant to change.
- **User needs:** Not applicable (this is about how the prototype is built).
- **Evidence:**
  - npm, 23 Nov 2026: `govuk-prototype-kit` 14.0.3, `govuk-frontend` 6.6.0, `@dwp/dwp-frontend` 5.1.1, `@ministryofjustice/frontend` 12.0.1 are the latest.
  - Release notes read on 23 Nov 2026: kit v14.0.0 to v14.0.3, GOV.UK Frontend v6.6.0, MoJ Frontend v12.0.0 and v12.0.1 (GitHub), and the DWP Frontend changelog in its 5.1.1 package.
  - Trial in a separate copy on Node 22.23.4, 23 Nov 2026:
    - With MoJ Frontend 12.0.1 the kit cannot compile the styles ("Can't find stylesheet to import": MoJ 12 needs `node_modules` on the Sass load path).
    - With MoJ Frontend 11.1.0 the styles compile, and the server then crashes on a route pattern: Express 5 rejects `'/direct-registrants/registration/*'`.
    - With three route patterns patched, the server starts, `npm test` passes (270 tests and the journey checks), and 1,109 of 1,142 pages are identical to the current prototype.
    - 16 v3 CSoC pages return 500 when opened with no `orgId`: `req.query.orgId || req.body.orgId` fails because a GET has no `req.body` in Express 5.
    - The other 17 changed pages are not regressions: 13 already showed the kit's error page (its text changed), 3 differed because the trial copy had no `.env`, and 1 is a v3 archive page that was not looked at.
- **Outcomes:**
  - The prototype runs on a supported kit and a supported Node.
  - Every page a regulator journey reaches looks and behaves as it did.
- **Done looks like:**
  - `package.json` names kit 14.0.3, GOV.UK Frontend 6.6.0 and DWP Frontend 5.1.1, and says which Node it needs.
  - On Node 22, `npm run dev` starts, `npm test` passes, and the snapshot compare shows no page changed except the kit's own error page.
- **In scope:**
  - `package.json` and `package-lock.json`: kit 14.0.3, GOV.UK Frontend 6.6.0, DWP Frontend 5.1.1, and an `engines` field for Node.
  - The route code Express 5 breaks: three route patterns (`app/routes/v3/index.js:137`, `:148`; `app/routes/v4/cdp-migration.js:1757`) and `req.body` on GET requests.
  - The docs that name the versions: `CLAUDE.md:69`, `CLAUDE-REFERENCE.md` (lines 33, 593, 654 to 669), `README.md:26`, `app/docs/shared/reference/DWP_FRONTEND.md`.
- **Out of scope:**
  - MoJ Frontend 12. It does not compile under the kit. It is step 2, once there is a way to set the Sass load path.
  - The `defra-internal-frontend` package. It is pinned to its own release (`v0.2.1`) and is being worked on in other sessions.
  - `@govuk-prototype-kit/task-list` 2.0.0, which npm marks unsupported. Removing it needs a check of what uses it; it still installs and compiles.
  - The 12 `npm audit` advisories, beyond what this upgrade clears by itself.
  - Using any new feature (for example `countType` on the character count).
  - Any wording.
- **Constraints:**
  - v3 and v4 are independent: a route fix in one is not ported to the other. The `req.body` fix is in shared code, in one place.
  - Parallel sessions share this folder and its `node_modules`. After `npm install`, each one must run on Node 22.
  - The hosted site runs `npm start` from the `Procfile`. `package.json` has no `engines` field today, so its Node version is not stated anywhere.
  - No prototype wording changes.
- **Data:** None. No records, fields or statuses change.
- **Decisions already made (user, 23 Nov 2026):** Do the upgrade in two steps. Step 1 is Node 22, kit 14.0.3, GOV.UK Frontend 6.6.0 and DWP Frontend 5.1.1, with the route fixes. Step 2, MoJ Frontend 12, is later.
- **Assumptions:**
  - **Assumption:** the hosted site can run Node 22 or later. With `>=22` it may pick a newer Node than the 22.23.4 the trial ran on.
  - **Assumption:** DWP Frontend 5's breaking changes (header class names and the `actionItem` option) do not affect this prototype. A search of `app/views` and `app/assets` on 23 Nov 2026 found none of them.

**Clarity:** round 1, 23 Nov 2026

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 23 Nov 2026, which read the route code. Nothing a regulator sees is meant to change, so these are the ways the upgrade could change behaviour without anyone noticing. Complexity (agent): low change surface, but the risk is in POST journeys that no test submits and in the session store patch, which fails silently.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A GET reads `req.query.x \|\| req.body.x` with no query value: 12 places in 7 files (v1 `approved-person-applications.js:233,305`, `manage-organisation-details.js:301,356`, `packaging-data.js:352,410`; v3 `auto-accept-coc.js:73`, `main-coc.js:85,919`, `manage-enrolment-allocation.js:841,863`, `notifications.js:99`) | No error. The page behaves as it does today | Trial, 23 Nov 2026: 16 v3 pages returned 500 |
| S2 | A POST reads `req.body`: about 300 reads in 22 files | Form posts still parse and save as today | Agent: `allocation-layer.js:573,588,688`, `dashboard.js:379`, `allocation.js:1762` |
| S3 | Body reads that are already guarded (`v3/allocation.js:1595`, `allocation-layer.js:561`) | Keep working | Code |
| S4 | The three route patterns Express 5 rejects (`v3/index.js:137`, `:148`; `v4/cdp-migration.js:1757`) | The old registration addresses still redirect (301) to `/v3/cdp-migration/registration/index`. `/v4/explorations/regulator-index/dashboard` and `/summary` open. Any other layout name is a 404 | Trial, 23 Nov 2026 |
| S5 | Routes written as regular expressions (`v3/index.js:174,177,184`; `v4/cdp-migration.js:1693,1696`) | Still match and redirect | Code |
| S6 | The wrapped `res.redirect` (saves the session first, `routes.js:291-299`) and wrapped `res.send` (`routes.js:690`) | A decision made in a POST is there on the page it redirects to | Code |
| S7 | `session-store-reaper.js` patches the kit's own session file store (`lib/session-file-store`, `set(sessionId, session, cb)`) | The module still exists in kit 14 with that signature, and sessions still save. If not, nothing throws and data is silently lost | `app/lib/session-store-reaper.js:8,29`; the kit bumped express-session |
| S8 | Redirects that keep the query string (`urlSuffix`, `v3/index.js:190`, `v4/index.js:72`) | The query string is still on the redirect | Code |
| S9 | Downloads: `res.download` (`v3/compliance-checking.js:681`), `res.sendFile` (`v2/index.js:16`, `v3/index.js:43`), the Excel reports (`lib/report-workbook.js`), generated submission files (`routes.js:1534`) | Same file name, type and content | Code |
| S10 | Reads of `req.query` (read only in Express 5) | No write to `req.query` exists, so nothing to change | Agent's search |
| S11 | Query strings with repeated or bracketed keys | Parse as today: the allocation filter and search addresses give the same pages | Kit 14.0.2 release note |
| S12 | `.env`: `companies-house.js:20` and `scripts/enrich-certificates-ch.js:18` call the project's own `dotenv` | The Companies House key still loads. `dotenv` stays a dependency | Trial: 3 pages differed only because the copy had no `.env` |
| S13 | Async handlers with no try/catch (`compliance-checking.js:507,707`, `registration-details-tasklist.js:568,605`, `dashboard.js:651`) | A failure now shows the kit's error page instead of hanging. Accepted | Express 5 notes |
| S14 | Scripts and tests that start or call the server (`snapshot-v3.js`, `check-v3-journeys.js`, `check-main.js`, `screenshot*.js`, `discover-routes.js`) | Run on Node 22 | `package.json` |
| S15 | Routes with plain `:param` names (`/docs/:topic/:type/:file`, `/assessments/:feature`, `/changes/:slug`) | Unchanged. One of each opens | `routes.js:1156-1534` |
| S16 | DWP Frontend 5 renames `.dwp-header-navigation__menu-button`, `--action` and the `actionItem` option | No effect: none is used. **Assumption**, from a search on 23 Nov 2026 | DWP Frontend changelog, 5.0.0 |

**Gotchas:**
- `npm test` and the page snapshot never submit a form. A POST that breaks shows only when someone uses it, so the proof below submits forms by hand.
- The `req.body` error shows only when the query value is missing, which a page opened from a good link never does.
- The session store patch fails silently.
- The 13 pages that already show the kit's error page will show as changed in the snapshot compare, because the kit's own text changed. That is expected.

**Questions for the team:**
1. Guard only the 12 GET reads, or every `req.body` read? Answered by the approach: one guard in shared code covers every read.
2. Add a POST check to the proof? Answered: yes, see the plan.
3. Which Node does the hosted site run? Answered (user, 23 Nov 2026): `package.json` asks for Node 22 or later.

## 3. Approach

- **Existing component or pattern to reuse:** `app/routes.js` already has shared middleware that runs before every route (`router.use`, line 291). The `req.body` fix goes there, once.
- **Reuse across journeys or keep isolated:** shared. It applies to every version, which is right for a platform change; it does not port any behaviour between v3 and v4.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One line of shared middleware gives a request with no body an empty one, as Express 4 did. The 12 reads, and the 300 others, need no edit | Yes: one fix at the cause, and it also protects reads the search may have missed | Yes (user, 23 Nov 2026) |
| B | Guard each of the 12 reads in the 7 files | No: 12 edits in v1 and v3, and it leaves any read the search missed | |

The three route patterns:
- `'/direct-registrants/registration/*'` and `'/registration/*'` become `'/direct-registrants/registration/*splat'` and `'/registration/*splat'` (Express 5's named wildcard). Neither handler reads the matched part.
- `':layout(dashboard|summary)'` becomes two literal paths in an array, so any other name stays a 404. If the handler reads `req.params.layout`, it takes the name from the path instead.

## 4. Content

Not needed: no prototype wording is added, changed or removed. The docs lines that name versions are listed in the plan.

**Content designer check:** Not needed.

## 5. Plan

- **Pages and files that change:**
  - `package.json`, `package-lock.json`: `govuk-prototype-kit` `^14.0.3`, `govuk-frontend` `6.6.0`, `@dwp/dwp-frontend` `^5.1.1`; `"engines": { "node": ">=22" }` (user, 23 Nov 2026); `@ministryofjustice/frontend` pinned to `11.1.0` so a later install cannot pull 12.
  - `.nvmrc`: new, `22`. The user changes this computer's default Node themselves (`nvm alias default 22`) and restarts the running prototype (user, 23 Nov 2026). Nothing on the machine is changed for them.
  - `app/routes.js`: the one-line body guard, with a comment saying why.
  - `app/routes/v3/index.js` (2 patterns), `app/routes/v4/cdp-migration.js` (1 pattern).
  - `app/lib/session-store-reaper.js`: only if S7 fails.
  - Docs that name the versions: `CLAUDE.md:69`, `CLAUDE-REFERENCE.md` (33, 593, 654 to 669), `README.md:26`, `app/docs/shared/reference/DWP_FRONTEND.md`.
- **Must not change:**
  - Any prototype wording, template or stylesheet in `app/`.
  - MoJ Frontend (stays 11.1.0), `defra-internal-frontend`, `dotenv`.
  - What any journey does, in v1, v2, v3 or v4.
- **How we check it:**
  - `npm test` passes on Node 22
  - Pages expected to change in the snapshot compare: none, except the pages that already show the kit's error page
  - S7 first, before anything else: confirm the kit's session file store module and its `set` signature, then make a decision in one tab and reload to see it kept
  - Forms submitted by hand, because no test does: accept a v4 certificate, cancel one, assign and unassign on a v4 list (a checkbox post), bulk assign, a v3 main accept, a v3 registration decision, and one v1 form
  - Pages to open: the v4 CSoC list and details, a v3 main CSoC list, `/assessments`, `/docs`, `/changes`, one download (Excel report), the three patched routes, and the 16 addresses with no `orgId`
  - Scenarios to walk: S1 to S16
  - Roll back if anything fails: `git checkout package.json package-lock.json` and `npm install` on Node 20

## 6. Verification

All on Node 22.23.4, 23 Nov 2026, with the upgraded prototype on a spare port.

- `npm test`: 270 tests passed and all journey checks pass.
- Copy check: no prototype wording changed.
- Snapshot compare (pages changed vs expected): 1,142 pages, 14 changed, 0 status changed. All 14 are pages that already showed the kit's error page (12 old v3 certificate addresses that are 404, `/v4/historical-submissions` and one v3 archive page); only the kit's support link differs. As expected.
- Scenarios walked:
  - S1: the 16 addresses with no `orgId` open (200) instead of failing.
  - S2, S6, S7: the kit's session file store module and its `set(sessionId, session, callback)` are unchanged. Forms submitted by hand kept their result on the next page: v4 accept (Completed 56 to 57), v4 cancel with a reason, check and confirm, assign to me with two checkboxes (Assigned to me 5 to 7), unassign (7 to 6), bulk assign through settings, review and confirm (Assigned to team 60 to 62), a v3 main accept, a v4 registration grant, and a v1 form whose answer the kit stores (shown on the check page; a second session did not see it).
  - Accept with nothing selected shows the error summary.
  - S4: the old registration addresses redirect (301) to `/v3/cdp-migration/registration/index`; the regulator index `dashboard` and `summary` open; another layout name is a 404.
  - S9: the Excel report downloads as a spreadsheet (45 KB).
  - S12: `dotenv` is still a dependency and `.env` was in place.
  - S15: `/assessments/v4-csoc`, `/docs` and `/changes` open.
- Not checked: S5 and S8 (the regular expression redirects) beyond the snapshot, S11 beyond the list pages in the snapshot, S13, S14 beyond `npm test` and the snapshot script, the v2 routes, how pages look (the stylesheet is about 9 KB bigger), and the hosted site.
- One error in the server log, `template not found: v4/undefined/includes/organisation-summary.njk`, is from a page that already failed before the upgrade.
- Commit: this one.
