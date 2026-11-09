---
title: Compliance schemes show their scheme name
status: done
started: 2026-11-09
area: shared data (v3 and v4)
---

<!-- status: done → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Compliance schemes show their scheme name

## 1. Context and goal

- **Problem:** The Organisation name column shows a mix for compliance schemes: mostly the operator's Companies House name ("VALPAK LIMITED"), with two scheme names ("Packcare", "Scotpak (SEPA)"). The team expects to see scheme names.
- **Who:** Regulator caseworkers (admin and basic users) working CSoC, registration and packaging lists and details.
- **User needs:** None found in `app/docs/caseworking/research/_user-needs.json` for scheme vs operator name. **Assumption.**
- **Evidence:**
  - User request in chat, 9 Nov 2026: "update the prototype to use scheme names for now. update the data so that it is applied everywhere".
  - The live service shows the operator name, not the scheme name: `waste-packaging-regulators-fe` at `a7ecb0c` (2 Nov 2026), `src/server/routes/certificatesOfCompliance/common/organisation.js:28-37` (`mapOrganisationName` returns `schemeOperatorName`) and `list/list.service.js:68`. So this differs from production on purpose, "for now".
  - Real scheme names: the "Name of compliance scheme" column of `app/assets/Public_Register_Producers_23_March_2026.csv` (17 names).
- **Done looks like:** Every compliance scheme shows its scheme name wherever the prototype shows the organisation's name, in v3 and v4, from one change to the data.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | v3 CSoC list, Compliance schemes, every tab | Organisation name column shows scheme names | User, 9 Nov 2026 |
| S2 | v4 CSoC list, Compliance schemes | Scheme names | User, 9 Nov 2026 |
| S3 | CSoC detail page for a scheme (v3, v4) | Heading and summary show the scheme name | User, 9 Nov 2026 ("everywhere") |
| S4 | Registration list and details, large and small rows for one scheme (v3, v4) | Both rows show the same scheme name | `project-compliance-scheme-model` memory: a scheme registers twice |
| S5 | Packaging data list and details for a scheme | Scheme name | User, 9 Nov 2026 |
| S6 | Search by the new scheme name (e.g. "Valpak") | Finds the scheme | **Assumption** |
| S7 | Sort the list by organisation name | Scheme names sort A–Z in with the upper-case direct producer names | **Assumption** |
| S8 | Direct producers | Unchanged | User, 9 Nov 2026 (schemes only) |
| S11 | Every scheme name is an EA scheme operating in England | No (SEPA) or (NIEA) names | User, 9 Nov 2026 |
| S9 | Companies House number, address, orgId | Unchanged | `project-organisation-data-sources` memory: never renumber orgId |
| S10 | CDP migration packaging file names (`POM_CS_<NAME>_…`), which are built from `orgName` | Still a valid name for each file | `app/routes/v3/cdp-migration.js:611-613`, `app/routes/v4/cdp-migration.js:858-860` |

## 3. Approach

- **Existing component or pattern to reuse:** `orgName` on each record, which every list and detail page already shows. `organisations.json` is the one place for organisation data (`project-organisation-data-sources` memory).
- **Reuse across journeys or keep isolated:** Shared data, so it changes every journey in v3 and v4 that reads these records.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Replace `orgName` with the scheme name for the 24 scheme orgIds in `organisations.json`, `certificates.json` and `submissions.json`. No template or route changes. | Yes: one data change, applies everywhere | Yes (user, 9 Nov 2026) |
| B | Add a `schemeName` field and change every Organisation name column and heading to show it for schemes. Keeps the operator name in the data. | No: touches many templates in v3 and v4 | |

## 4. Content

The new names are data shown as organisation names. "Register CSV" names are copied character for character from the "Name of compliance scheme" column of `app/assets/Public_Register_Producers_23_March_2026.csv`. The user asked for the rest to be made up (9 Nov 2026), and for every scheme to be an EA scheme operating in England, so register names ending (SEPA) or (NIEA) are not used. Register names without a suffix are taken to be EA: **Assumption**.

| orgId | Now (`orgName`) | New (exact) | Source |
|---|---|---|---|
| 123456 | VALPAK LIMITED | Valpak | Register CSV |
| 363738 | REPIC LIMITED | REPIC | Register CSV |
| 394041 | ECOSURETY LIMITED | Ecosurety (EA) | Register CSV |
| 454647 | BEYONDLY LTD | Beyondly | Register CSV |
| 515253 | CLARITY ENVIRONMENTAL LIMITED | Comply with Clarity | Register CSV |
| 545556 | ERP UK LIMITED | ERP UK Ltd | Register CSV |
| 575859 | KITE ENVIRONMENTAL SOLUTIONS LIMITED | Kite Environmental Solutions | Register CSV |
| 606162 | PAPERPAK LIMITED | Paperpak | Register CSV |
| 636465 | SMART COMPLY LTD | Smart Comply (EA) | Register CSV |
| 666768 | RECYCLING LIVES COMPLIANCE SERVICES LIMITED | Recycling Lives Compliance Services | Register CSV |
| 901234 | VEOLIA ENVIRONMENTAL SERVICES GROUP (UK) LIMITED | Veolia (EA) | Register CSV |
| 778899 | BIFFA WASTE SERVICES LIMITED | Biffpack | Register CSV |
| 900011 | Packcare | Packcare (no change) | Register CSV |
| 787980 | BIFFA WASTE LIMITED | Biffpack Plus | Made up: user, 9 Nov 2026 |
| 757677 | THE WASTEPACK GROUP LIMITED | Wastepack Group | Made up: user, 9 Nov 2026 |
| 242526 | VALPAK BATTERIES LIMITED | Valpak Retail | Made up: user, 9 Nov 2026 |
| 343536 | VALPAK HOLDINGS LIMITED | Valpak Direct | Made up: user, 9 Nov 2026 |
| 424344 | ECOSURETY SCOTLAND LIMITED | Ecosurety Exchange | Made up: user, 9 Nov 2026 |
| 456789 | BEYONDLY GLOBAL LIMITED | Beyondly Global | Made up: user, 9 Nov 2026 |
| 484950 | COMPLY DIRECT LIMITED | Comply Direct | Made up: user, 9 Nov 2026 |
| 131415 | VALPAK SCOTLAND LIMITED | Valpak Select | Made up: user, 9 Nov 2026 (EA only; register name is SEPA) |
| 900014 | Scotpak (SEPA) | Northpak | Made up: user, 9 Nov 2026 (EA only; register name is SEPA) |
| 697071 | WASTEPACK LIMITED | Wastepack | Made up: user, 9 Nov 2026 (EA only; register name is SEPA) |
| 727374 | WASTEPACK COMPLIANCE LIMITED | Wastepack Compliance | Made up: user, 9 Nov 2026 (EA only; register name is NIEA) |

**Wording to remove:** the "Now" names above, wherever they show as the organisation name.

**Content designer check:** Not needed: these are organisation names (data), agreed name by name by the user on 9 Nov 2026.

## 5. Plan

- **Pages and files that change:** `app/data/organisations.json`, `app/data/certificates.json`, `app/data/submissions.json`: `orgName` on the 24 scheme orgIds only. Added during build: `app/data/data-comparison-poc.json`, because the data check "Data comparison organisations match organisations.json" requires its names to match (user asked for the names to change everywhere). Every v3 and v4 page that shows a scheme's name.
- **Must not change:** orgId, companyNumber, registeredAddress; direct producers; change records in `app/data/changes/` (published history); `app/data/mock/companies-house-mock.js` (Companies House holds company names, not scheme names); `prn-obligations.json` (different organisations); v1 and v2. Note: `scripts/join-organisation-data.js` and `scripts/update-ch-data.js` rebuild names from Companies House and would undo this if re-run.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: only pages that show a compliance scheme's name
  - Pages to open: v3 and v4 CSoC lists (Compliance schemes), one scheme's CSoC detail, registration list and details, packaging list and details
  - Scenarios to walk: S1–S10

## 6. Verification

- `npm test`: passes. 193 unit tests, 15 of 15 data checks, all journey checks. The first run failed one data check (data comparison POC names); fixed by renaming that file too.
- Copy check: no template or labelled-key wording changed; the names are `orgName` data.
- Data check: all 24 scheme orgIds renamed in all four files; no other records renamed; no old name left in any of them.
- Snapshot compare (`before-scheme-names` vs `after-scheme-names`): 1,117 pages, 80 changed, 0 status changes. 37 differ only by the names; 18 by the names plus row order (A–Z sort); 25 because seeded allocation sorts pending cases by name (`app/lib/v4/allocation-layer.js:252-269`, v3 homepage and enrolment seeds), so a few cases move between Unassigned and Assigned (totals unchanged, e.g. v4 registration 32/31 becomes 31/32). 25 "not reached" and 26 "new" are the crawl following different rows after the reorder. No other differences.
- Scenarios walked: S1–S5 and S8–S9 through the snapshot pages; S11 by the name list (no SEPA or NIEA names). S6 (search) and S7 (sort) not walked by hand. S10: CDP migration file names still build from `orgName`; not opened.
- Commit: see git log.
