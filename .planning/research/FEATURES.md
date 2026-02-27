# Feature Landscape: Companies House Validation

**Domain:** Automated external data validation for UK regulator case management
**Researched:** 2026-02-27
**Mode:** Ecosystem research for Companies House API integration features
**Milestone:** v1.1 -- Companies House validation for approved/delegated person reviews

## Companies House API: Available Data

The Companies House public REST API (free, no authentication required for read-only public data) provides two key endpoints relevant to this milestone:

### Company Profile (`/company/{company_number}`)
Returns: `company_name`, `company_number`, `company_status` (active/dissolved/liquidation/etc.), `type` (ltd/plc/llp/etc.), `registered_office_address`, `date_of_creation`, `sic_codes`, `has_been_liquidated`, `has_charges`, `has_insolvency_history`.

### Company Officers (`/company/{company_number}/officers`)
Returns a list of officers with: `name` (formatted as "SURNAME, Forename Middlename"), `officer_role` (director/secretary/llp-member/etc.), `appointed_on`, `resigned_on` (null if current), `date_of_birth` (month/year only -- no day), `nationality`, `country_of_residence`, `occupation`, `links`.

**Key matching fields:**
- `name`: Always uppercase surname first, e.g. "KING, Graham". This format difference from submitted data ("Graham King") is the primary matching challenge.
- `officer_role`: Values like `director`, `secretary`, `corporate-director`, `llp-member`, `corporate-llp-member`, `judicial-factor`. These do NOT map 1:1 to the roles in submissions (e.g. "Company Secretary" vs `secretary`, "Director" vs `director`).
- `resigned_on`: If present, officer is no longer active. Must check this to avoid matching against resigned officers.

### Officer Search (`/search/officers?q={name}`)
Free-text search across all officers. Less useful than the company-specific endpoint because it searches globally rather than within a specific company. The company-specific officer list is the correct endpoint for validation.

**Confidence:** MEDIUM -- based on established knowledge of Companies House API structure. The API has been stable for years but exact field names should be verified against current documentation during implementation.

## Matchable Fields: Submitted vs Companies House

| Submitted Field | CH Field | Match Type | Difficulty |
|----------------|----------|------------|------------|
| `person.name` ("Graham King") | `officers[].name` ("KING, Graham") | Name parsing -- split/reverse/case-normalize | Medium |
| `person.role` ("Director") | `officers[].officer_role` ("director") | Role mapping via lookup table | Low |
| `orgName` ("Acme Recycling Ltd") | `company_name` | String comparison (fuzzy -- "Ltd" vs "Limited") | Low |
| `companiesHouseNumber` | `company_number` | Exact match (used as lookup key) | None |
| (not submitted) | `officers[].resigned_on` | Check officer is current | Low |
| (not submitted) | `company_status` | Check company is active | Low |

## Table Stakes

Features that are the minimum viable implementation for this milestone. Without these, the validation adds no value to the regulator workflow.

| Feature | Why Expected | Complexity | Dependencies |
|---------|--------------|------------|--------------|
| **Company profile lookup by number** | The foundation -- use `companiesHouseNumber` (already in data) to fetch company details. Without this, nothing else works. Exact match means no ambiguity. | Low | Existing `companiesHouseNumber` field on all 125 submissions |
| **Officer list fetch for company** | Fetch all current officers for the company. This is the data source for person validation. Filter out resigned officers (where `resigned_on` is set). | Low | Company profile lookup |
| **Name matching logic** | Parse CH name format ("SURNAME, Forename") and compare against submitted name ("Forename Surname"). Must handle: case normalization, name order reversal, common variations (hyphenated names, middle names). Use fuzzy matching -- exact string match will miss too many valid matches. | Medium | Officer list fetch |
| **Role matching logic** | Map submitted roles ("Director", "Company Secretary") to CH officer roles ("director", "secretary"). Build a lookup table. Flag when submitted role has no CH equivalent (e.g. "Compliance Manager" is not a CH officer role -- that is fine, not all persons need to be CH officers). | Low | Officer list fetch |
| **Match result: person found as officer** | When the submitted person matches a current CH officer by name and role, show a success confirmation. This is the happy path -- regulator sees "Validated against Companies House" and can approve with confidence. | Low | Name matching, role matching |
| **Mismatch result: person not found** | When no matching officer is found, show a warning. This is the key value -- flags submissions that need closer scrutiny. Regulator still makes the decision, but is alerted to investigate. | Low | Name matching, role matching |
| **Side-by-side comparison on mismatch** | Show submitted data alongside Companies House data so the regulator can visually compare and make an informed decision. Use a two-column layout or GOV.UK summary list with "Submitted" vs "Companies House" columns. | Medium | Mismatch detection, existing detail page |
| **Company status check** | Verify the company is active (not dissolved/liquidated). Flag if inactive -- a person cannot be approved for a dissolved company. | Low | Company profile lookup |
| **Validation on approved person detail page** | Display validation results on the existing `approved-person/details.njk` page. This is where regulators already review person applications. The validation results appear above the action buttons. | Medium | All matching logic, existing detail page layout |
| **Validation on add-person requests** | Same validation logic applies when reviewing "add person" requests (new persons being added to an existing organisation). Uses the same detail page pattern. | Low | Validation on detail page (same code, different trigger) |

## Differentiators

Features that improve the experience beyond basic validation. Not strictly required for the milestone but valuable for user research.

| Feature | Value Proposition | Complexity | Dependencies |
|---------|-------------------|------------|--------------|
| **Expandable match details** | On successful match, show a "Details" expandable section with full CH officer data (appointment date, nationality, date of birth month/year). Lets regulators verify without leaving the page. PROJECT.md specifies "expandable details" for matches. | Low | Match result display |
| **Partial match handling** | Name matches but role does not (e.g. person submitted as "Compliance Manager" but is listed as "Director" on CH). Show as amber/yellow -- not a failure, but worth noting. Many submitted roles are operational titles, not CH officer roles. | Medium | Name matching, role matching |
| **Officer list display** | Show the full list of current CH officers for the company, so the regulator can manually check if the person appears under a different name or role. Useful when automated matching fails. | Low | Officer list fetch |
| **Match confidence indicator** | Show whether the match is exact ("Graham King" = "KING, Graham") or fuzzy ("G. King" partially matches "KING, Graham James"). Helps regulators assess trust in the automated result. | Medium | Name matching logic |
| **Validation timestamp** | Show when the CH data was last fetched. Since this is a prototype, data may be stubbed -- but showing "Checked: 27 Feb 2026 at 14:32" establishes the pattern that validation is point-in-time, not live. | Low | Validation execution |
| **Link to Companies House register** | Already partially implemented (the detail page has a link to `find-and-update.company-information.service.gov.uk`). Ensure it works consistently and opens in a new tab for reference. | Low | Company number field |
| **Bulk validation status on dashboard** | Show a validation indicator on dashboard task cards -- green tick for validated, amber warning for mismatch, grey dash for not yet checked. Lets regulators prioritise which person reviews to look at first. | Medium | Dashboard task cards, validation results stored in session |

## Anti-Features

Features to explicitly NOT build. These add complexity without testing the milestone hypothesis.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Auto-reject on mismatch** | PROJECT.md explicitly rules this out. The regulator retains final decision authority. Automation supports human judgment, does not replace it. | Show mismatch as a warning. Keep approve/reject buttons available regardless of validation result. |
| **Real-time API calls to Companies House** | The prototype should stub the API responses using local JSON data that mimics CH format. Real API calls add network dependencies, rate limiting concerns, and API key management to a prototype. | Create a `lib/companies-house.js` module that returns stubbed data matching the CH API response format. If time allows, add a config toggle for real API calls. |
| **Person validation for removal requests** | PROJECT.md explicitly out of scope. Removing a person does not need external verification -- the org is reducing access, not granting it. | Only validate on approved/delegated person reviews and add-person requests. |
| **Validation for admin users and basic users** | Admin and basic users are internal operational roles, not statutory officer positions. They would never appear on the Companies House register. Validating them would produce 100% false mismatches. | Only validate "Approved person" and "Delegated person" types. Skip validation entirely for "Admin user" and "Basic user". |
| **Fuzzy company name matching** | The `companiesHouseNumber` field provides exact lookup. There is no need to search by company name. Name-based search introduces ambiguity ("Acme Ltd" vs "Acme Limited" vs "ACME Recycling Limited"). | Always use company number for lookup. Display the CH company name alongside the submitted org name as a secondary confirmation. |
| **Date of birth matching** | CH only provides month/year of birth, and the submission data does not include DOB at all. Adding DOB collection to submissions is a data model change outside this milestone. | Rely on name + role matching. Note DOB as a potential future enhancement if false positive matches become a concern. |
| **Historical officer search** | Searching through resigned officers to check if someone was previously an officer is a production concern, not a prototype need. | Only match against current officers (where `resigned_on` is null). |
| **Companies House webhook/streaming integration** | CH offers a streaming API for change notifications. Completely inappropriate for a prototype. | Point-in-time lookup only. |

## Feature Dependencies

```
companiesHouseNumber on submissions (ALREADY EXISTS) → Company profile lookup
Company profile lookup → Company status check
Company profile lookup → Officer list fetch
Officer list fetch → Name matching logic
Officer list fetch → Role matching logic
Name matching logic + Role matching logic → Match/mismatch determination
Match/mismatch determination → Match result display (success confirmation)
Match/mismatch determination → Mismatch result display (warning + side-by-side)
Match result display → Expandable match details (differentiator)
Mismatch result display → Officer list display (differentiator)
Match/mismatch determination → Validation on approved person detail page
Validation on detail page → Validation on add-person requests (same pattern)
Validation on detail page → Bulk validation status on dashboard (differentiator)
```

**Critical path:** The Companies House data module (stubbed or real) is the foundational dependency. Name parsing/matching is the highest-complexity piece. Everything else flows from having matchable data.

## UI Pattern Recommendations

Based on GOV.UK Design System patterns and government service conventions for presenting validation results:

### Match (success)
Use `govukNotificationBanner` with type `"success"` at the top of the detail page:
> "This person's details match the Companies House register"
Followed by a `govukDetails` expandable section showing CH officer data.

### Mismatch (warning)
Use `govukWarningText` or a notification banner (no `type`, which renders as the blue "Important" banner -- or use the orange pattern the user prefers per MEMORY.md):
> "This person was not found on the Companies House register for this company"
Followed by a two-row `govukSummaryList` comparing "Submitted" vs "Companies House" values.

### Company inactive
Use `govukWarningText` with the warning icon:
> "This company is shown as [dissolved/liquidated] on the Companies House register"

### Not applicable
For admin users and basic users, show nothing -- no validation section at all. Do not show "Validation skipped" as that implies something should have happened.

## MVP Recommendation

**Build in this order:**

### Phase 1: Data layer and matching logic
1. **Companies House data module** (`app/lib/companies-house.js`) -- stubbed responses matching CH API format, keyed by company number
2. **Name matching utility** (`app/utils/name-matcher.js`) -- parse "SURNAME, Forename" format, normalize, compare with fuzzy tolerance
3. **Role mapping table** -- lookup from submitted roles to CH officer roles
4. **Add stub CH data** to match existing submissions.json companies (at least 5-10 companies with officers that match/mismatch submitted persons)

### Phase 2: UI integration
5. **Validation result on approved person detail page** -- call CH module, run matching, display result banner
6. **Side-by-side comparison for mismatches** -- summary list with submitted vs CH data
7. **Expandable details for matches** -- GOV.UK Details component with full CH officer info
8. **Company status warning** -- check and display if company is inactive

### Phase 3: Polish (if time allows)
9. **Partial match handling** -- amber state for name-match-but-role-differs
10. **Full officer list display** -- show all CH officers on mismatch for manual checking
11. **Validation status on dashboard task cards** -- visual indicator in task list
12. **Validation timestamp** -- "Checked on [date]" display

**Defer entirely:** Real API integration (keep stubbed), DOB matching, historical officer search, auto-reject logic.

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Table stakes features | HIGH | Directly derived from PROJECT.md requirements and existing codebase analysis |
| CH API data structure | MEDIUM | Based on established knowledge of the API; field names and format should be verified against current docs during implementation |
| Name matching complexity | HIGH | The "SURNAME, Forename" format is well-documented and the parsing challenge is straightforward but must account for edge cases |
| UI patterns | HIGH | GOV.UK notification banner, warning text, summary list, and details components are standard patterns already used in v2 |
| Differentiators | MEDIUM | Value assumptions based on regulator workflow analysis; user research will validate |
| Anti-features | HIGH | Directly aligned with PROJECT.md out-of-scope list |

## Sources

- PROJECT.md milestone requirements and out-of-scope list
- Existing `submissions.json` data analysis: 125 submissions, all with `companiesHouseNumber`, 692 persons (192 pending), 4 person types
- Existing `app/views/v2/approved-person/details.njk` -- current detail page structure
- Companies House API documentation (developer.company-information.service.gov.uk) -- MEDIUM confidence, based on established API knowledge
- GOV.UK Design System component patterns (notification banner, warning text, summary list, details)
- MEMORY.md user preferences (orange for warnings, blue for informational)
