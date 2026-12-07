# Live behaviour spec: approved and delegated people (regulator service)

Source: `epr-regulator-service` working copy on this machine, read 7 Dec 2026. Read-only.

**Path keys used below**
- `W/` = `epr-regulator-service/src/EPR.RegulatorService.Frontend.Web/`
- `C/` = `epr-regulator-service/src/EPR.RegulatorService.Frontend.Core/`
- `R/` = `W/Resources/Views/` (resx files; `.en.resx` unless stated). `SR` = `W/Resources/SharedResources.resx`.
- `P/` = `regulator-responsibility-prototype/app/`

All routes sit under the path base `/regulators` (`W/appsettings.json:234`, `:237`). Wording in quotes is the exact resx value. Where a value holds `{0}`, the fill is given.

**What the code cannot settle.** The facade/backend repo is not on this machine. Search matching, list order, list contents (statuses) and nation scoping all happen in the backend. The front end only sends parameters (`C/Services/FacadeService.cs:98-127`, `:323-332`). These are listed under Open questions, not stated as fact.

---

## Journey A: Manage applications for approved and delegated people

Entry: the landing page link "Manage applications for approved and delegated people" (`R/Home/LandingPage.en.resx:129`, key `LandingPage.ManageApplications`). It goes to `/regulators/applications` (`W/appsettings.json:234`, `W/Views/Home/LandingPage.cshtml:39-46`). The link has no feature flag and no role check.

### A1. Pages in order

| # | Route | Action (file:line) | View | View model fields used |
|---|---|---|---|---|
| A1 | GET `/regulators/applications?pageNumber=N` (also served at `/regulators/`) | `ApplicationsController.Applications(int?)` `W/Controllers/Applications/ApplicationsController.cs:43-89` | `W/Views/Applications/Applications.cshtml`, plus view component `ApplicationsList` (`W/ViewComponents/ApplicationsListViewComponent.cs`, `W/Views/Shared/Components/ApplicationsList/Default.cshtml`) and the filter partial `W/Views/Shared/Partials/_RegulatorApplicationFilters.cshtml` | `ApplicationsViewModel`: PageNumber, SearchOrganisationName, IsApprovedUserTypeChecked, IsDelegatedUserTypeChecked, TransferNationResult, TransferredOrganisationName, TransferredOrganisationAgency, RejectedUserName, RejectionStatus, RejectedServiceRole, NationId (`:71-84`). Rows: `OrganisationApplications` {OrganisationId, OrganisationName, LastUpdate, Enrolments.HasApprovedPending, HasDelegatePending} (`C/Models/OrganisationApplications.cs`) |
| A1-post | POST `/regulators/applications` (filter, or a row's View) | `ApplicationsController.cs:91-135` | redirect | `ApplicationsRequestViewModel` (`W/ViewModels/Applications/ApplicationsRequestViewModel.cs:8-13`), `filterType`, `organisationId` |
| A2 | GET `/regulators/enrolment-requests` (no id in URL, organisation comes from session) | `ApplicationsController.cs:137-162` | `W/Views/Applications/EnrolmentRequests.cshtml`, plus view component `EnrolmentRequestDetails` (`W/Views/Shared/Components/EnrolmentRequestDetails/Default.cshtml`), partials `_EnrolmentRequestApprovedUser.cshtml`, `_EnrolmentRequestDelegatedUser.cshtml`, `Govuk/_ApplicationAccept.cshtml` | `EnrolmentRequestsViewModel` built at `:481-522`: OrganisationName, OrganisationType, BusinessAddress, CompaniesHouseNumber, IsComplianceScheme, RegisteredNation, IsApprovedUserAccepted, ApprovedUser, DelegatedUsers, Transfer; plus banner fields `:150-156` |
| A2-post | POST `/regulators/enrolment-requests` with `journeyType=Accept` or `Reject` | `ApplicationsController.cs:164-187` | Accept: runs `AcceptApplication` in the same request. Reject: redirect to A3 | `UserEnrolment` (hidden User.FirstName, LastName, Email, Enrolment.ServiceRole, IsApprovedUserAccepted) |
| (accept) | GET `/regulators/Applications/AcceptApplication` is also exposed as a route | `ApplicationsController.cs:396-479` | redirect to A2, or A2 view with an error | — |
| A3 | GET `/regulators/enrolment-decision` | `ApplicationsController.cs:247-285` | `W/Views/Applications/EnrolmentDecision.cshtml` | `EnrolmentDecisionViewModel`: RejectedUserFirstName/LastName, ApprovedUserFirstName/LastName, OrganisationId, Comments (`W/ViewModels/Applications/EnrolmentDecisionViewModel.cs`) |
| A3-post | POST `/regulators/enrolment-decision` | `ApplicationsController.cs:287-394` | redirect to A1 (approved person) or A2 (delegated person) | same |
| A4 | GET `/regulators/transfer-application` | `ApplicationsController.cs:189-209` | `W/Views/Applications/TransferApplication.cshtml` | `TransferApplicationViewModel`: UserNation, OrganisationName, RegulatorOrganisations, AgencyIndex, TransferNotes[] (`W/ViewModels/Applications/TransferApplicationViewModel.cs`) |
| A4-post | POST `/regulators/transfer-application` | `ApplicationsController.cs:211-245` | redirect to A1 | same |

### A2. What each page shows

#### A1 Applications list (`Applications.cshtml`)
- Browser title: "Environment Agency" (`Applications.Title`, `R/Applications/Applications.en.resx:136`). It is the same for every nation (see Live quirks).
- Back link: "Back to home" (`Custom.BackToHome`, `SR:168`) to `/regulators/home` (`ApplicationsController.cs:65`, `W/Views/Shared/Partials/_CustomBackLink.cshtml:3`).
- `<h1 class="govuk-caption-xl">`: the regulator's name, from the **signed-in user's** organisation nation (`Applications.cshtml:41-43`, `ApplicationsController.cs:83`, `W/Helpers/RegulatorHelpers.cs:5-11`):
  - 1 or other: "Environment Agency" (`SR:189`)
  - 2: "Northern Ireland Environment Agency" (`SR:192`)
  - 3: "Scottish Environment Protection Agency" (`SR:195`)
  - 4: "Natural Resources Wales" (`SR:198`)
- `<h2 class="govuk-heading-xl">`: "Applications for approved and delegated people" (`Subtitle.ApplicationsForApprovedDelegated`, `R/Applications/Applications.en.resx:127`).
- Banners, shown above the caption (`Applications.cshtml:29-37`). Each is a success notification banner with title "Success" (`SR:210`; `W/Views/Shared/Partials/Govuk/_SuccessBanner.cshtml:6`, `W/Views/Shared/Partials/_SuccessBanner.cshtml:6`):
  - After rejecting an **approved person**: "You rejected {0} as an approved person. The organisation cannot submit data." (`RejectedApprovedPerson`, `Applications.en.resx:133`). {0} = "{FirstName} {LastName}" of the rejected person (`ApplicationsController.cs:383`).
  - After a transfer: "You’ve transferred {0} to the {1}" (curly apostrophe; `Success.NationTransferred`, `Applications.en.resx:130`). {0} = organisation name, {1} = agency `KeyValue` from config, for example "Scottish Environment Protection Agency" (`ApplicationsController.cs:236-237`, `W/appsettings.json:230`).
- Filter panel (`_RegulatorApplicationFilters.cshtml`), a POST form:
  - H2 "Filter options" (`FilterOptions.Title`, `R/Shared/Partials/_RegulatorApplicationFilters.en.resx:120`).
  - Text input, label (m) "Organisation name" (`SubTitle.OrganisationName`, `:123`). The `gov-for` tag helper overwrites id and name to `SearchOrganisationName` (`W/TagHelpers/InputTagHelper.cs:39-40`). It is pre-filled from session.
  - Checkbox fieldset, legend "Application type" (`SubTitle.ApplicationType`, `:126`). Checkboxes "Approved person" (`:129`) and "Delegated person" (`:132`), shown inline.
  - Buttons: "Apply filters" (`SR:204`, green button, `filterType=SubmitFilters`) and "Clear filters" (`SR:207`, a submit button styled as a link, `filterType=ClearFilters`). A hidden `isFilteredSearch=true` is sent with both (`_RegulatorApplicationFilters.cshtml:53-55`).
- Table (`Components/ApplicationsList/Default.cshtml`). It has `aria-label="Organisation Application Listing"` and no caption. Column headers:
  - "Organisation" (`Table.Header.Company`, `R/Shared/Components/ApplicationsList/Default.en.resx:14`)
  - "Application date" (`:17`)
  - "Type" (`:20`)
  - "Action" (`:23`)
- Row content:
  - Organisation: the name in bold. It is **not a link** (`:24-26`).
  - Application date: `LastUpdate` formatted "d MMMM yyyy" (`:31`).
  - Type: "Approved person" if `HasApprovedPending`, and/or "Delegated person" if `HasDelegatePending`, stacked with `<br/>` (`:37-46`; resx `:26`, `:29`). **One row per organisation**, not per person.
  - Action: a "View" button styled as a link (`SR:150`). It sits in a per-row POST form with `?organisationId={guid}` (`:19`, `:52`).
- Pagination (`W/Views/Shared/Partials/_PaginationNavigation.cshtml`):
  - Hidden when there is only one page (`:7`).
  - Shows "Previous" (`R/Shared/Partials/_PaginationNavigation.en.resx:21`) when page > 1.
  - Shows page 1, "⋯" if page > 3, page−1, the current page, page+1, "⋯" if page < last−2, and the last page.
  - Shows "Next" (`:24`) when not on the last page.
  - Links are GET `/regulators/applications?pageNumber=N`.
- Empty state: **none**. With no rows, the table header renders over an empty body (`Default.cshtml:17-58`).

#### A2 Organisation's enrolment requests (`EnrolmentRequests.cshtml`)
- Browser title: "Enrolment Requests" (`Page.Title`, `R/Applications/EnrolmentRequests.en.resx:21`).
- Back link: "Back" (`SR:123`) to `applications`.
- Banners, in this order (`:30-61`):
  - Error summary if the model state is invalid. Accept failure gives "Update failed" (literal, `ApplicationsController.cs:475`). The summary title "There is a problem" comes from `R/Shared/Partials/Govuk/_ErrorSummary.en.resx:21`.
  - After rejecting a **delegated person**: success banner "Success", text "You rejected {0} as a delegated person" (`RejectedDelegatedPerson`, `EnrolmentRequests.en.resx:60`). {0} = "{First} {Last}".
  - After accepting: banner title "Accepted" (`Banner.Title`, `R/Shared/Partials/Govuk/_ApplicationAccept.en.resx:21`). Heading text: "{First} {Last} is now accepted as {role}" (`is_now_accepted_as`, `:24`). {role} is `Localizer[AcceptedRole]`, where the role key is "Packaging.ApprovedPerson", which gives "Approved person" (`:27`), or "Packaging.DelegatedPerson", which gives "Delegated person" (`:30`). Capital A or D, no full stop. Confirmed by the capture `P/assets/images/docs/cdp-option-2-sitemap/current-service--approved-persons-accepted.png`: "test test is now accepted as Approved person".
  - If the organisation has `TransferDetails`: notification banner title "Important" (`Page.Important`, `:30`). Content: "Transferred from {old regulator} to {new regulator}:" then `<br/>` then the date as "d MMMM yyyy" (`Page.TransferredFrom` `:24`, `Page.To` `:33`; `EnrolmentRequests.cshtml:54-58`). Regulator names are config `KeyValue`s (`ApplicationsController.cs:511-519`).
- H1 (govuk-heading-l): organisation name. There is no caption.
- H3 "Organisation type" (`:36`), then the raw `OrganisationType` string, for example "Companies House Company".
- H3 "Registered address" (`:39`), then four lines (`EnrolmentRequests.cshtml:72-75`):
  - "{BuildingNumber} {BuildingName}"
  - Street
  - County
  - PostCode

  Town is not shown.
- H3 "Companies House number" (`:42`). If there is a number: the number, then the link "View on Companies House register" (`link.CompaniesHouseRegister`, `:51`). Otherwise "Not listed" (`Text.NotListed`, `:48`).
- Divider.
- **Only if not a compliance scheme** (`EnrolmentRequests.cshtml:99-120`):
  - Bold "Registered nation: " (trailing space, `:45`), then "England", "Scotland", "Wales" or "Northern Ireland" (`SR:177-186`). Any nation name the switch does not match shows "England" (`EnrolmentRequests.cshtml:17-22`).
  - Right-aligned link "Transfer to another environmental regulator" (`:54`) to A4.
  - Divider.
- H2 "Applications" (`Heading.Applications`, `R/Shared/Components/EnrolmentRequestDetails/Default.en.resx:14`).
- H3 "Approved person" (`:17`), then the approved person summary card (`_EnrolmentRequestApprovedUser.cshtml`):
  - Title: "{First} {Last}". Green tag "Accepted" (`SR:159`) when the enrolment status is "Approved".
  - Rows:
    - "Company role" (`Summary.CompanyRole`, `R/Shared/Partials/_EnrolmentRequestApprovedUser.en.resx:21`) = JobTitle
    - "Telephone" (`:24`)
    - "Email" (`:27`)
    - "Transfer Comments" (`:33`), only when TransferComments is not null
  - If the approved person is **not** accepted:
    - Inset text, verbatim with its `<br />`s rendered as line breaks, confirmed by the capture `P/assets/images/docs/cdp-option-2-approved-persons-details-gaps/before--current-service-pending.png` (`Summary.RejectionMessage`, `:30`): "If you reject the approved person, the organisation will not be able to submit data.<br />It could also result in the deletion of an entire organisation if the request is coming from a CSO with Compliance Schemes in different Nations.<br />Before Rejecting, please check with regulators in all impacted Nations so that they are aware of this application."
    - Buttons "Accept" (`SR:153`) and "Reject" (`SR:156`, warning).
- H3 "Delegated person" (`:20`), only if there are delegated users. One card per delegated user (`_EnrolmentRequestDelegatedUser.cshtml`):
  - Title: "{First} {Last}". Green "Accepted" tag if Approved.
  - Rows:
    - "Telephone" (`R/Shared/Partials/_EnrolmentRequestDelegatedUser.en.resx:21`)
    - "Email" (`:24`)
    - "Employee of organisation" (`:27`) = "Yes" or "No". These are hard-coded English (`_EnrolmentRequestDelegatedUser.cshtml:43`).
    - "Job title" (`:30`)
  - If the approved person is not accepted: inset "You must accept or reject the approved person first." (`Summary.Information`, `:33`) and no buttons.
  - If the approved person is accepted and this delegated person is not Approved: "Accept" and "Reject" buttons.
- Link: "Go back to all applications" (`link.BackToAllApplications`, `:57`) to A1.
- A loading spinner is attached to the approved person's Accept button (`EnrolmentRequests.cshtml:141-150`).

#### A3 Reason for rejecting (`EnrolmentDecision.cshtml`)
- Browser title: "Enrolment Rejection" (`R/Applications/EnrolmentDecision.en.resx:21`).
- Back link: "Back" to `enrolment-requests`.
- Label as H1 (l): "Why are you rejecting {0} {1}?" (`Reject.WhyAreYouRejecting`, `:24`). {0} {1} = the rejected person's first and last name.
- Hint: "We use this information in an email to {0} {1}" (`:27`, no full stop). {0} {1} = the **approved person's** name: the rejected person if an approved person is being rejected, otherwise the organisation's approved person (`ApplicationsController.cs:257-269`).
- Character count textarea `Comments`, 5 rows, maxlength 200.
- Button "Continue" (`SR:126`). Link "Cancel" (`SR:132`) to `enrolment-requests`.

#### A4 Transfer (`TransferApplication.cshtml`)
- Browser title and legend H1 (l): "Transfer {0}?" (`R/Applications/TransferApplication.en.resx:21`). {0} = organisation name.
- Hint: "You can transfer this application to another agency if you need to." (`:24`).
- Radios: one per regulator **in config order**, which is EA (1), NIEA (2), SEPA (3), NRW (4) (`W/appsettings.json:230`; loop `TransferApplication.cshtml:55-57`). The one whose NationId equals `UserNation` is left out. In practice `UserNation` is the organisation's own nation (`ApplicationsController.cs:147`, `:200`), so an English organisation sees NIEA, SEPA, NRW. Labels:
  - "Environment Agency (EA)" (`TransferApplication.en.resx:39`)
  - "Northern Ireland Environment (NIEA)" (`:42`, word "Agency" missing)
  - "Scottish Environment Protection Agency (SEPA)" (`:48`)
  - "Natural Resources Wales (NRW)" (`:45`)
- Each radio reveals a character count textarea labelled "Tell us why you’re transferring this application" (`:27`, curly apostrophe). It has maxlength 200 and a hard-coded hint "You can enter up to 200 characters" (`TransferApplication.cshtml:100`, not in resx).
- Button "Continue". Link "Cancel" to `enrolment-requests`.

### A3. Behaviour: filters, search, sort, paging, scope

- **Filter combination** (`ApplicationsListViewComponent.cs:53-66`):
  - Only "Approved person" ticked: `applicationType=ApprovedPerson`.
  - Only "Delegated person" ticked: `DelegatedPerson`.
  - Both or neither: no type filter (all).
  - The name and the type filter are both sent to the backend (`FacadeService.cs:111-119`), so they combine there. How the backend combines them is unknown.
- **Name search**: sent as `organisationName` when not empty. The front end sets no minimum length, does no trimming and does no matching (`FacadeService.cs:111-114`). The backend decides partial or exact.
- **Apply filters**: because `isFilteredSearch` is always true, the three values are always written to session (even all empty) and the page resets to 1 (`ApplicationsController.cs:557-566`). Redirect to GET A1.
- **Clear filters**: empties the name, unticks both boxes, page = 1 (`:524-530`, `:117-120`).
- **Filters persist** in session across A2, A3 and A4 and back to A1. Only Clear filters or a new Apply changes them.
- **Page size**: `Pagination:PageSize` = 20 in `W/appsettings.json:220-221`. The deployed value may differ (Open question). The current page is held in session (`CurrentPageNumber`). A1 with no `pageNumber` returns to the last page viewed (`ApplicationsController.cs:56-63`).
- **Sort**: none in the front end. The order comes from the backend. The capture `P/assets/images/docs/cdp-option-2-approved-persons-gaps/before--current-service.png` shows **oldest Application date first**, with ties apparently A–Z by name. That is evidence from the capture, not from code.
- **Scope** (statuses, nation): not filtered in the front end. The pending-applications call sends no nation (`FacadeService.cs:105-122`). The mock facade shows only organisations with a pending approved or delegated person (`src/MockRegulatorFacade/Responses/FacadeApi/pending-applications.json:8`). Its per-organisation detail includes the already-accepted approved person (`src/MockRegulatorFacade/Responses/FacadeApi/OrganisationEnrolments/155812e4-dad3-4990-859c-281938bc1c80.json:30`). This is mock data, not the backend.

### A4. Branches and states

**View (row)**
- POST A1 with `organisationId`, stored in session (`ApplicationsController.cs:98-114`). Redirect to A2.
- If `organisationId` is missing: Error page (`:100-104`).

**Accept** (A2 POST, `journeyType=Accept`, `:170-174`, then `:396-479`)
1. Read the organisation's enrolments again.
2. Build the email request (`:405-443`):
   - Accepting the **approved person**: delegated recipients are emptied (`:412-415`).
   - Accepting a **delegated person**: only that delegated person by email (`:416-419`).
3. **Send emails first** (`:443`).
4. Only if the email call returns 200: update the enrolment to "Approved" (`:445-454`).
5. On success: TempData AcceptResult/FirstName/LastName/Role, then redirect to A2 with the "Accepted" banner (`:455-467`).
6. On any failure (the email call is not 200, the update fails, or an exception): A2 re-renders with the error "Update failed" (literal, `:475-478`).

**Reject** (A2 POST, `journeyType=Reject`)
- Stores `RejectUserJourneyData` (name, email, role, Decision="Rejected") in session (`:176-183`). Redirect to A3.

**Reject submit** (A3 POST, `:287-394`)
1. Validation (`EnrolmentDecisionViewModel.cs:15-17`):
   - Empty: the framework message "The Comments field is required." is swapped for `Reject.CommentsRequiredError` = "Enter your reason for rejecting {0}" (`R/Applications/EnrolmentDecision.en.resx:30`). {0} = "{First} {Last}" of the rejected person (`ApplicationsController.cs:297-309`). See Live quirks: the code reads the neutral `.resx`, whose values are empty.
   - Over 200 characters: "Your summary must be 200 characters or less" (`:33`).
   - On error: A3 is re-rendered.
2. **Update the enrolment first** (`:350-358`). Then, only on success, send emails (`:360-376`):
   - Rejecting an **approved person**: the approved user (the rejected person) plus **every delegated user** of the organisation are emailed (`:331-339`).
   - Rejecting a **delegated person**: the organisation's approved person and that delegated person (`:340-348`).
3. Redirect:
   - Approved person rejected: to **A1** with the "You rejected … as an approved person…" banner (`:386-390`).
   - Delegated person rejected: back to **A2** with the "You rejected … as a delegated person" banner (`:392-393`).
   - If the update fails, the redirect still happens, but **no banner** shows (`:377-380`, banners need Success).

**Transfer** (A4 POST, `:211-245`)

| Case | Error message | Source |
|---|---|---|
| No radio chosen | "Select which agency you want to transfer this application to" | `TransferApplication.en.resx:30`; `TransferApplicationViewModel.cs:14` |
| Chosen, notes empty | "Enter why you’re transferring this application" | `TransferApplication.en.resx:33`; `W/Attributes/TransferNationDetailsAttribute.cs:54-57` |
| Notes over 200 | "Your summary must be 200 characters or less" | `TransferApplication.en.resx:36`; `TransferNationDetailsAttribute.cs:59-62` |

- When valid: calls transfer-nation. A non-204 response **throws**, giving the Error page (`FacadeService.cs:155-164`). On success, redirect to A1 with the "You’ve transferred…" banner.
- What happens to the organisation in the list afterwards is a backend matter. It most likely leaves this regulator's list, but this is unverified.

**Special cases**
- *Delegated person waiting for an approved person in the same request.* Delegated cards show the inset "You must accept or reject the approved person first." and no buttons until the approved person's enrolment status is "Approved" (`_EnrolmentRequestDelegatedUser.cshtml:55-58`; `IsApprovedUserAccepted` at `ApplicationsController.cs:487`).
- *Approved person already accepted, delegated pending.* The approved person card shows "Accepted" and no buttons. The delegated person gets Accept and Reject.
- *Rejecting an approved person who is a change, not new.* The front end has **no branch** for this. The model has no "change" flag (`C/Models/User.cs:3-17`, `C/Models/Enrolment.cs:3-8`). The only visible difference is the "Transfer Comments" row. The same inset, emails and redirect apply. What the backend does to the existing approved person is an Open question.
- *Compliance scheme.* No Registered nation row and no transfer link (`EnrolmentRequests.cshtml:99`).
- *No approved person on the request.* `?? new()` gives a user with a null `Enrolment`, then `.Enrolment.EnrolmentStatus` is read. This probably throws, giving the Error page (Live quirk).

### A5. Session state and back links
- `RegulatorSession` (`C/Sessions/RegulatorSession.cs:11-31`) holds:
  - OrganisationId, OrganisationName, ReferenceNumber, RegulatorNation (set at A2, `:145-147`)
  - SearchOrganisationName, IsApprovedUserTypeChecked, IsDelegatedUserTypeChecked, CurrentPageNumber
  - RejectUserJourneyData
  - RegulatorOrganisations (set at A4)
  - Journey (list of page paths)
- A1 GET clears OrganisationId, OrganisationName and RegulatorOrganisations (`ApplicationsController.cs:52-54`).
- Banners are one-time TempData (`:67-82`, `:150-156`).
- Back links:
  - A1: "Back to home" to `/regulators/home`.
  - Other pages: "Back" to the previous entry in `Journey` (`W/Controllers/RegulatorSessionBaseController.cs:69-71`): A2 to `applications`, A3 and A4 to `enrolment-requests`.
  - If there is no previous entry, the back link still renders with `href=""` (`_Layout.cshtml:88-95`).

### A6. Permissions
- `[Authorize(Policy = RegulatorBasicPolicy)]` on the controller (`ApplicationsController.cs:18`).
- That policy passes **both** "Regulator Basic" and "Regulator Admin" (`epr-common/.../Helpers/ClaimsPrincipleHelper.cs:86-89`).
- Nothing in the journey differs by role. Basic and admin see and do the same.

---

## Journey B: Manage organisation and their approved person

Entry:
- Landing page link "Manage organisations and their approved person". The description is "Remove or invite approved persons" (`R/Home/LandingPage.en.resx:150`, `:153`).
- It goes to `/regulators/regulator-search-page` (`W/appsettings.json:237`).
- Behind feature flag `ManageApprovedUsers` (true in `W/appsettings.json:244`; `LandingPage.cshtml:81`). All three controllers are also `[FeatureGate(ManageApprovedUsers)]`.

### B1. Pages in order

| # | Route | Action (file:line) | View | Model |
|---|---|---|---|---|
| B1 | GET/POST `/regulators/regulator-search-page` | `SearchManageApproversController.cs:35-64` | `W/Views/SearchManageApprovers/RegulatorSearchPage.cshtml` | `SearchTermViewModel.SearchTerm` |
| B2 | GET `/regulators/regulator-search-results?pageNumber=N` | `:66-98` | `RegulatorSearchResult.cshtml` + `_OrganisationSearchResultList.cshtml` / `_NoOrganisationSearchResults.cshtml` | `OrganisationSearchResult` {OrganisationName, OrganisationType, OrganisationId, ExternalId, CompanyHouseNumber, IsComplianceScheme, MemberOfComplianceSchemeName} |
| B3 | GET `/regulators/regulator-company-detail?organisationId={guid}` | `:100-126` (+ `ReshapeData` `:135-153`, model `:155-192`) | `RegulatorCompanyDetail.cshtml` + `Partials/ManageApprovedUser/_ApprovedPerson`, `_DelegatedPersons`, `_AdminUsers`, `_BasicUsers` | `RegulatorCompanyDetailViewModel`: OrganisationName, OrganisationId (6-digit ID), OrganisationType, IsComplianceScheme, CompaniesHouseNumber, BusinessAddress, ApprovedUsersInformation, DelegatedUsers, AdminUsers, BasicUsers |
| B4 | GET `/regulators/confirm-remove-user?userName&organisationName&connExternalId&organisationId` | `RemoveApprovedUserController.cs:25-51` | `W/Views/RemoveApprovedUser/Confirm.cshtml` | `AddRemoveApprovedUserSession` |
| B5 | GET/POST `/regulators/approve-confirmation` | GET `:53-64`, POST `Nomination` `:66-89` | `NominationDecision.cshtml` | session; POST `ApprovedUserToRemoveViewModel.NominationDecision` |
| B6 | GET/POST `/regulators/approved-person-list-page` | `:185-244` | `ApprovedPersonListPage.cshtml` | `OrganisationUsersModel` {ExternalOrganisationId, OrganisationUsers[], NewApprovedUserId} |
| B7a | GET `/regulators/approve-decision-confirmation` | `ConfirmNominationDecision` `:91-102` | `NominateApprovedUserConfirmation.cshtml` | session |
| B7a-post | POST `/regulators/approve-decision-confirmation` | `Submit` `:104-144` | `RemovedConfirmation` view, or redirect to B8a or B8b | ConnExternalId, OrganisationId, PromotedPersonExternalId (hidden), NominationDecision (query string) |
| B8a | GET `/regulators/email-nominated-approved-person?PromotedUserName&OrganisationName` | `:174-177` | `RemoveApprovedUser/EmailSentToNominatedApprovedPerson.cshtml` | `RemovedNominatedUserViewModel` from the query string |
| B8b | GET `/regulators/account-permissions-changed?PromotedUserName&RemovedUserName&OrganisationName` | `:179-182` | `RemoveApprovedUser/AccountPermissionsHaveChanged.cshtml` | same |
| B8c | (rendered by B7a-post, URL stays `approve-decision-confirmation`) | `:141` | `RemoveApprovedUser/RemovedConfirmation.cshtml` | session |
| B9 | GET/POST `/regulators/invite-new-approved-person/invite-new-approved-person-name` | `InviteNewApprovedPersonController.cs:28-71` | `InviteNewApprovedPerson/EnterPersonName.cshtml` | `EnterPersonNameModel` |
| B10 | GET/POST `/regulators/invite-new-approved-person/invite-new-approved-person-email` | `:73-101` | `EnterPersonEmail.cshtml` | `EnterPersonEmailModel` |
| B11 | GET `/regulators/invite-new-approved-person/invite-new-approved-person-confirm` | `:103-119` | `InviteNewApprovedPerson/Confirmation.cshtml` | `ConfirmationModel` |
| B11-submit | **GET or POST** `/regulators/invite-new-approved-person/invite-new-approved-person-submit` (form is GET) | `:121-177` | `InviteNewApprovedPerson/EmailSentToNominatedApprovedPerson` or `AccountPermissionHaveChanged` view, or `EnterPersonEmail` with an error | session |

`Views/Organisation/Details.cshtml` is **not** used by this journey. No controller in these flows returns it.

### B2. What each page shows

#### B1 Search
- Title and H1 (l): "What is the name or ID of the organisation you want to manage?" (`R/SearchManageApprovers/RegulatorSearchPage.en.resx:76`).
- Hint (a div, not a label): "For example, Acme Org Ltd or 123 456" (`:79`).
- One text input, `id/name=SearchTerm`. It uses `aria-labelledby` the hint and has **no `<label>`** (`RegulatorSearchPage.cshtml:39-44`).
- Button "Continue".
- Back link "Back" to `/regulators/home` (`SearchManageApproversController.cs:39`).
- The GET always renders an **empty** box. It is not pre-filled from session (`:40`).

#### B2 Results
- Browser title: "Results" (`R/SearchManageApprovers/RegulatorSearchResult.en.resx:20`), or "No results found" (`:23`).
- With results (`_OrganisationSearchResultList.cshtml`):
  - H1 (xl): "Results" (`R/Shared/Partials/_OrganisationSearchResultList.en.resx:120`).
  - Table with `aria-label="Organisation Application Listing"` and no caption. Headers: "Organisation" (`:123`), "Organisation ID" (`:126`), "Companies House number" (`:129`).
  - Organisation cell: the name as a link to B3 `?organisationId={ExternalId}`, then `<br/>`, then the type:
    - "Compliance scheme" (`:132`) if IsComplianceScheme.
    - Otherwise, if OrganisationType contains "InDirectProducer": "Member of {0} compliance scheme" (`:141`, {0} = MemberOfComplianceSchemeName) when flag `ShowComplianceSchemeMembership` is on, or else "Indirect producer" (`:138`).
    - Otherwise "Direct producer" (`:135`).
  - Organisation ID: the 6-digit reference.
  - Companies House number: raw, blank if none.
  - Pagination: as in A1, links to `regulator-search-results?pageNumber=N`.
- No results (`_NoOrganisationSearchResults.cshtml`):
  - H1 (xl): "No results found" (`R/Shared/Partials/_NoOrganisationSearchResults.en.resx:20`).
  - Paragraph: "Check the organisation name or ID is correct and try again." (`:23`).
- Back link "Back" to `regulator-search-page`.

#### B3 Organisation
- Browser title: "Organisation Details" (`R/SearchManageApprovers/RegulatorCompanyDetail.en.resx:180`).
- H1 (l): organisation name.
- H3 "Organisation ID" (`:120`), then the 6-digit ID.
- H3 "Organisation type" (`:123`):
  - "Compliance scheme" (`:171`) if IsComplianceScheme
  - "Indirect producer" (`:177`) if the type contains "InDirectProducer"
  - otherwise "Direct producer" (`:174`)
- H3 "Registered address" (`:126`): the same four lines as A2 (no Town).
- H3 "Companies House number" (`:129`): the number and the link "View on Companies House register" (`:135`), or "Not listed" (`:132`).
- **No Registered nation row and no transfer link** on this page.
- Tabs: title "Contents" (`:138`). Tabs: "Approved person" (`:141`, selected), "Delegated persons" (`:144`), "Admin users" (`:147`), "Basic users" (`:150`).
- **Approved person tab** (`RegulatorCompanyDetail.cshtml:87-109`):
  - If there is any user with an approved person enrolment (`SearchManageApproversController.cs:186-188`, any status), one card per user (`_ApprovedPerson.cshtml`):
    - Title: "{First} {Last}".
    - Yellow tag "APPLICATION PENDING" (`R/Shared/Partials/ManageApprovedUser/_ApprovedPerson.en.resx:20`) if any enrolment is Invited or Nominated.
    - Yellow tag "APPLICATION AWAITING APPROVAL" (`:23`) if any enrolment is Pending.
    - Action link "Remove" (`SR:240`) on **every** approved person card, whatever its status. It links to B4 with `connExternalId`, `userName`, `organisationName` and `organisationId` in the query.
    - Rows: "Company role" (`SR:237`) = JobTitle, "Telephone" (`SR:231`), "Email" (`SR:234`).
  - If there is none:
    - Warning text "There is currently no approved person for this organisation" (`:156`, assistive "Warning" `:153`).
    - Button "Nominate new approved person" (`:168`). It is a GET form to **B6**, skipping B4 and B5.
- **Delegated persons tab** (`W/Views/Shared/Partials/ManageApprovedUser/_DelegatedPersons.cshtml:4-62`):
  - Cards: title, the same two yellow tags, then rows "Telephone", "Email", "Employee of organisation" (`SR:243`; "Yes" or "No" from `SR:141`/`:138`), "Job title" (`SR:246`). There is no Remove link.
  - Empty: "There are no delegated persons for this organisation" (`:159`).
- **Admin users tab** (`_AdminUsers.cshtml:3-25`, Email row `:15`):
  - Cards with title and one row "Email".
  - Empty: "There are no admin users for this organisation" (`:162`).
- **Basic users tab** (`_BasicUsers.cshtml:3-24`, Email row `:15`):
  - Cards with title and one row "Email".
  - Empty: "There are no basic users for this organisation" (`:165`).
- Who goes in which tab (`SearchManageApproversController.cs:172-188`):
  - Admin: PersonRole Admin, with a ProducerOther enrolment, and no Nominated enrolment.
  - Basic: PersonRole Employee, with a ProducerOther enrolment.
  - Delegated: any DelegatedPerson enrolment.
  - Approved: any ApprovedPerson enrolment.
  - A person can appear in more than one tab. Records are merged by email first (`:135-153`).
- Back link "Back" to `regulator-search-results`.

#### B4 Confirm remove (`Confirm.cshtml`)
- Title and H1 (l): "You have selected {0} to be removed from {1} account" (`R/RemoveApprovedUser/Confirm.en.resx:21`). {0} = userName, {1} = organisation name.
- One warning-text block (regular weight) holds **both** sentences, separated by two `<br/>`s (`Confirm.cshtml:18-27`). Confirmed by the capture `P/assets/images/docs/cdp-option-2-manage-organisation-gaps/before--confirm-remove.png`:
  - "The organisation will not be able to submit packaging data until it has a new approved person." (`:24`)
  - "Any delegated persons linked to the organisation will receive an email telling them they are basic users and unable to submit data." (`:27`)
- Button "Continue": a GET form to B5.
- Back link "Back" to `regulator-company-detail`.

#### B5 Nominated? (`NominationDecision.cshtml`)
- Title and legend H1 (l): "Has the organisation nominated a new approved person?" (`R/RemoveApprovedUser/NominationDecision.en.resx:21`).
- Stacked radios "Yes" and "No". There is no hint.
- Button "Continue".
- Back link "Back" to `confirm-remove-user`.

#### B6 Who was nominated (`ApprovedPersonListPage.cshtml`)
- Title and H1 (**xl**, inside the legend): "Who has been nominated to apply as the new approved person?" (`R/RemoveApprovedUser/ApprovedPersonListPage.en.resx:20`).
- Hint: "Select an existing member of this account, or someone new." (`:23`).
- One radio per organisation user returned by `users-by-organisation-external-id`, **excluding** the user whose email equals the current approved person's email (`RemoveApprovedUserController.cs:191-198`). Each label shows the name, then `<br/>`, then the email as hint text.
- Last radio: "Someone new" (`:26`, value `Guid.Empty`).
- Button "Continue".
- Back link "Back":
  - From B5: to `approve-confirmation`.
  - From B3 (no approved person): to `regulator-company-detail`.

#### B7a Check answers, existing member or No (`NominateApprovedUserConfirmation.cshtml`)
- Title and legend H1 (l): "Check your answers before confirming nominated approved person" (`R/RemoveApprovedUser/NominateApprovedUserConfirmation.en.resx:21`).
- Summary list rows:
  - If NominationDecision is not null: "Has a new approved person been nominated?" (`:24`) = "Yes" or "No", with a "Change" link (`SR:144`) to B5. It has no visually hidden text.
  - If NominationDecision is not false and a member was chosen: "Name" (`:27`) = "{First} {Last}", `<br/>`, then the email. Its "Change" link goes to B6.
- Button "Confirm" (`SR:129`).

#### B8 Confirmation pages
Each one has a green panel, then body text, an H2, an inset with two paragraphs, and a "Go to home" link (`SR:171`) to `Home/LandingPage`. None has a back link.

| Page | Panel H1 | Body | H2 | Inset |
|---|---|---|---|---|
| B8c Remove only (No) `RemovedConfirmation.cshtml` | "Approved person removed" (`R/RemoveApprovedUser/RemovedConfirmation.en.resx:21`) | "You have selected {0} to be removed from {1} account" (`:27`; {0} removed name, {1} organisation) | "What happens next" (`:24`) | "The organisation has not nominated a new approved person. They cannot submit packaging data." (`:30`) / "You need to ask the organisation to contact the service desk to nominate a new approved person." (`:33`) |
| B8a Nominate existing member, nobody removed | "Email sent to nominated approved person" (`R/RemoveApprovedUser/EmailSentToNominatedApprovedPerson.en.resx:19`) | "We've sent an email to {0} asking them to apply to be an approved person for {1}." (`:22`; straight apostrophe; {0} nominee, {1} organisation) | "What you need to do next" (`:25`) | "Once {0} has made the application to change their account permissions to submit data, you will need to accept or reject the request." (`:28`) / "If {0} does not apply to be an approved user, you will need to contact them." (`:31`) |
| B8b Remove + existing member | "Account permissions have changed" (`R/RemoveApprovedUser/AccountPermissionsHaveChanged.en.resx:21`) | "You have removed {0} from {1}. We've sent an email to {2} asking them to apply to be an approved person." (`:24`; {0} removed, {1} organisation, {2} nominee) | "What you need to do next" (`:27`) | "Once {0} has made an application to change their account permissions to submit data, you will need to accept or reject the request." (`:31`; "an application", not "the application" as in B8a) / "If {0} does not apply to be an approved user, you will need to contact them." (`:34`) |
| B12a Nominate someone new, nobody removed `InviteNewApprovedPerson/EmailSentToNominatedApprovedPerson.cshtml` | "Email sent to nominated approved person" (`R/InviteNewApprovedPerson/EmailSentToNominatedApprovedPerson.en.resx:21`) | "We've sent an email to {0} asking them to apply to be an approved user by creating an account." (`Page.Heading` `:27`; {0} invitee) | "What you need to do next" (`Page.Title` `:24`) | "Once {0} has created an account, you need to accept or reject it. " (`:30`, **trailing space**) / "If {0} does not apply to be an approved user, you will need to contact them." (`:33`) |
| B12b Remove + someone new `InviteNewApprovedPerson/AccountPermissionHaveChanged.cshtml` | "Account permissions have changed" (`R/InviteNewApprovedPerson/AccountPermissionHaveChanged.en.resx:21`) | "You have removed {0} from {1}. We've sent and email to {2} asking them to apply to be an approved person by creating an account." (`:24`; typo "sent and email"; {0} removed, {1} organisation, {2} invitee) | "What you need to do next" (`:27`) | "Once {0} has created an account, you need to accept or reject it." (`:30`) / "If {0} does not apply to be an approved user, you will need to contact them." (`:33`) |

#### B9 Name (`EnterPersonName.cshtml`)
- Title and H1 (l, a plain H1, not a legend): "What is the name of the nominated approved person?" (`R/InviteNewApprovedPerson/EnterPersonName.en.resx:21`).
- Inputs "First name" (`:24`) and "Last name" (`:27`).
- Button "Continue".
- Back link "Back" to `approved-person-list-page` (`InviteNewApprovedPersonController.cs:47`).

#### B10 Email (`EnterPersonEmail.cshtml`)
- Title and H1 (l): "What is their email address?" (`R/InviteNewApprovedPerson/EnterPersonEmail.en.resx:21`).
- Hint: "An email will be sent to them telling them how to apply to be a nominated person. You will need to accept or reject their application." (`:24`).
- One text input with **no label**, `aria-labelledby` the hint, `type=text`.
- Button "Continue".
- Back link "Back" to the name page.

#### B11 Check answers, someone new (`InviteNewApprovedPerson/Confirmation.cshtml`)
- Title and legend H1 (l): "Check the details of the nominated approved person before confirming" (`R/InviteNewApprovedPerson/Confirmation.en.resx:21`).
- Rows:
  - "Has a new approved person been nominated?" (`:24`), only if the value is set (that is, the remove flow), = "Yes" or "No". Its "Change" link (`:27`) is hard-coded to `/regulators/approve-confirmation`.
  - "Name" (`:30`). "Change" links to the name page.
  - "Email address" (`:33`). "Change" links to the email page.
- Button "Continue". The form submits by **GET** to `invite-new-approved-person-submit`.
- Back link "Back" to the email page.

### B3. Behaviour: search, sort, paging, scope
- **Validation** (`W/ViewModels/RegulatorSearchPage/SearchTermViewModel.cs`). Error summary title "There is a problem". Every message shows in both the summary and inline (`_ErrorSummary.cshtml:12-18`, `_FormItemError.cshtml`).

  | Input | Message(s) | Source |
  |---|---|---|
  | Empty | "Enter the name or ID of the organisation" | `RegulatorSearchPage.en.resx:73` |
  | Under 3 characters (no trim) | **Two** messages: "Organisation name must be 3 characters or more" and "Organisation ID must be 3 digits or more" | `:67`, `:70` |
  | Over 254 | **Two** messages: "Organisation name must be 254 characters or less" and "Organisation ID must be 6 digits" | `:61`, `:64` |

- **Matching**: the term is sent as-is to `search-organisations?searchTerm=` (`FacadeService.cs:323-332`). Partial or exact, name or ID, and how spaces in "123 456" are treated are all decided by the backend (Open question).
- **Sort and order**: backend. **Page size**: 20 (config). The page number is held in `SearchManageApproversSession.CurrentPageNumber`. A new search resets it, because the session object is replaced (`SearchManageApproversController.cs:49-52`).
- **Nation scope**: no nation sent. Backend (Open question).

### B4. Branches and states

**Remove flow**: B3 "Remove", then B4 (stores UserNameToRemove, ConnExternalId, OrganisationName, ExternalOrganisationId, NominationDecision=null; keeps CurrentApprovedUserEmail; `RemoveApprovedUserController.cs:31-45`), then B5.
- B5 POST with nothing selected: error "Select whether a new approved person has been nominated or not" (`NominationDecision.en.resx:30`; `RemoveApprovedUserController.cs:75-79`). This is suspected to crash, see Live quirks.
- **No**: B5, then B7a (one row, "No"), then Confirm.
  - Calls `remove-approved-users` with ConnExternalId, OrganisationId and an empty PromotedPersonExternalId (`:116-123`).
  - Shows **B8c** "Approved person removed". The URL stays on `approve-decision-confirmation`.
- **Yes, existing member**: B5, then B6, choose a person (`:223-230`), then B7a (two rows: "Yes", and Name with email), then Confirm.
  - Calls `remove-approved-users` with PromotedPersonExternalId.
  - Redirects to **B8b** "Account permissions have changed" (`:134-138`, `:160-171`).
- **Yes, someone new**: B5, then B6 "Someone new" (`:216-221`; InviteNewApprovedPersonSession reset), then B9, then B10, then B11, then Continue.
  - Calls `add-remove-approved-users` with OrganisationId, RemovedConnectionExternalId, the trimmed InvitedPersonEmail, and first and last name (`InviteNewApprovedPersonController.cs:128-137`).
  - Shows **B12b** (`:153-161`).

**Nominate without removing** (no approved person on B3): "Nominate new approved person" goes straight to B6 (ConnExternalId = empty, NominationDecision = null).
- Existing member: B7a shows **only** the Name row. Confirm calls `remove-approved-users` with an empty ConnExternalId. It takes the `NominationDecision == null` branch and redirects to **B8a** (`RemoveApprovedUserController.cs:128-132`, `:146-158`).
- Someone new: B9, B10, then B11 (no "nominated" row). Submit gives **B12a** (`InviteNewApprovedPersonController.cs:142-151`).

**Validation, name** (`W/ViewModels/InviteNewApprovedPerson/EnterPersonNameModel.cs`). The Required check runs first. The digit and length checks run only when both fields are present (MVC skips model-level `Validate` when a property fails).

| Case | Message | Source |
|---|---|---|
| Empty first name | "Enter their first name" | `EnterPersonName.en.resx:33` |
| Empty last name | "Enter their last name" | `:42` |
| Digit in first name | "First name must not include numbers" | `:36` |
| Digit in last name | "Last name must not include numbers" | `:45` |
| First name too long | "First name must be 35 characters or less" | `:39`; **fires at over 34**, see quirks |
| Last name too long | "Last name must be 35 characters or less" | `:48`; **fires at over 34** |

**Validation, email** (`EnterPersonEmailModel.cs`)

| Case | Message | Source |
|---|---|---|
| Empty | "Enter their email address" | `PersonEmail.MissingError`, `EnterPersonEmail.en.resx:45` |
| No ".", no "@", or leading/trailing spaces | "Enter an email in the correct format, like name@example.com" | `:51` |
| Over 254 | "Email address must be 254 characters or less" | `:48` |
| Backend returns 409 on submit | "Email address already exists" | `ErrorTitle.EmailAlreadyExists`, `:36`; `InviteNewApprovedPersonController.cs:164-174`. B10 is re-rendered at the submit URL. |

**Validation, B6**
- Nothing chosen: "Select who has been nominated to be an approved person" (`ApprovedPersonListPage.en.resx:29`; `W/ViewModels/ApprovedPersonListPage/OrganisationUsersModel.cs:13`).

**API failures**
- Remove or invite call fails (not 409): redirect to the Error page (`RemoveApprovedUserController.cs:143`; `InviteNewApprovedPersonController.cs:176`).

**Special cases**
- *What happens to delegated people when the approved person is removed.* The front end only **says** they will be emailed that they are basic users (B4 text). The removal call carries no delegated data. What actually changes is backend (Open question).
- *Nominate someone already in the organisation, or someone new.*
  - Existing: the `remove-approved-users` endpoint with PromotedPersonExternalId. The check page is "Check your answers before confirming nominated approved person", the button is "Confirm", and the confirmation says "apply to be an approved person".
  - New: the `add-remove-approved-users` endpoint with name and email. The check page is "Check the details of the nominated approved person before confirming", the button is "Continue", the confirmation says "apply to be an approved user by creating an account", and an email clash is possible (409).
- *No approved person at all.* B3 shows the warning and the Nominate button. A user whose approved person enrolment is Invited, Nominated or Pending **counts** as an approved person, so the button is hidden and that person gets a "Remove" link.
- *Nation or transfer.* There is no nation row and no transfer on B3. Transfer exists only in Journey A.

### B5. Session state and back links
- `SearchManageApproversSession` {SearchTerm, CurrentPageNumber} (`C/Sessions/SearchManageApproversSession.cs`; held at `C/Sessions/JourneySession.cs:18`).
- `RegulatorSession.OrganisationId` is set at B3 (`SearchManageApproversController.cs:106-109`). B3 with no id uses the session value.
- `AddRemoveApprovedUserSession` {UserNameToRemove, ConnExternalId, NominationDecision, OrganisationName, ExternalOrganisationId, ResponseStatus, NewApprovedUser, CurrentApprovedUserEmail} (`C/Sessions/AddRemoveApprovedUserSession.cs:5-16`; `JourneySession.cs:19`). B3 rebuilds it each visit, with CurrentApprovedUserEmail = the first approved user's email (`:114-121`).
- `InviteNewApprovedPersonSession` {UserNameToRemove, RemovedConnectionExternalId, HasANewApprovedPersonBeenNominated, OrganisationName, ExternalOrganisationId, InvitedPersonFirstname/Lastname/Email} is copied from the remove session at B9 GET (`InviteNewApprovedPersonController.cs:33-43`; `JourneySession.cs:21`).
- All session objects default to non-null (`C/Sessions/JourneySession.cs:13-23`).
- Back links follow the `Journey` list (previous page). The exceptions:
  - B1 goes to home.
  - B9 GET goes to the list page explicitly.
  - B8 and B12 pages have none.
- Change links behave as normal forward journeys. There is **no "return to check page" shortcut**. Change name on B11 goes to name, then email, then B11 again.

### B6. Permissions
- `SearchManageApproversController`: `RegulatorBasicPolicy` (`:21`), so Basic and Admin.
- `RemoveApprovedUserController` and `InviteNewApprovedPersonController` have **no policy attribute**. Only the global fallback (signed in) applies (`epr-common/.../Extensions/ServiceCollectionExtensions.cs:86-89`).
- The landing link shows for every regulator when the flag is on.
- Policy lines are from the local `epr-common` checkout, which may not be the package version the service builds with. The conclusion is unlikely to change.
- No admin-only action anywhere in Journey B. (Only "Manage your account" on the landing page is admin-only, `LandingPage.cshtml:27`.)

---

## Live quirks

Listed so the copy can reproduce or consciously drop them. None are fixed.

| # | Quirk | Where |
|---|---|---|
| Q1 | B5 "nothing selected" returns `View(nameof(NominationDecision))` **with no model**. The view reads `Model.NominationDecision`. This is **suspected** to throw and show the Error page instead of the message. The unit test checks only ModelState, not rendering. | `RemoveApprovedUserController.cs:75-79`; `NominationDecision.cshtml:42`, `:60`; test `RemoveApprovedUserControllerTests.cs:133-147` |
| Q2 | The reject-reason required message is read with `ResourceManager(...).GetString(..., InvariantCulture)`. The neutral `EnrolmentDecision.resx` has **empty** values, so the error may show as a blank line. **Suspected**: the test only checks the error count. | `ApplicationsController.cs:306-308`; `R/Applications/EnrolmentDecision.resx:27-28`; test `ApplicationsControllerTests.cs:747-783` |
| Q3 | No approved person on the request: `?? new()` and then `.Enrolment.EnrolmentStatus` gives a NullReferenceException. | `ApplicationsController.cs:483-487` |
| Q4 | Accept sends the notification **emails before** the enrolment update. If the update fails, people are told they were accepted. The failure text is the literal "Update failed", with href `#Update failed`. | `ApplicationsController.cs:443-454`, `:475` |
| Q5 | Accept is also exposed as an unprotected-by-form **GET** route `/regulators/Applications/AcceptApplication?...`. | `ApplicationsController.cs:396-398` |
| Q6 | A failed reject redirects normally and shows **no** banner and no error. | `ApplicationsController.cs:377-393` |
| Q7 | The reject hint names the approved person, not the person being rejected, when a delegated person is rejected: "We use this information in an email to {approved person}". | `ApplicationsController.cs:262-268`; `EnrolmentDecision.cshtml:39` |
| Q8 | Transfer excludes `UserNation`, which is set from the **organisation's** nation, not the user's. The NIEA label lacks "Agency": "Northern Ireland Environment (NIEA)". The textarea hint is hard-coded English. | `ApplicationsController.cs:147`, `:200`; `TransferApplication.en.resx:42`; `TransferApplication.cshtml:100` |
| Q9 | On A1 the H1 is the caption (regulator name) and the page title is an H2. The browser title is always "Environment Agency". The error summary is rendered twice. | `Applications.cshtml:10`, `:18-27`, `:41-47` |
| Q10 | The A1 list has no empty state. Organisation names are not links: the action is a "View" POST button. | `Components/ApplicationsList/Default.cshtml` |
| Q11 | The registered address omits Town (A2 and B3). "Yes"/"No" on A2 delegated cards are hard-coded English. | `EnrolmentRequests.cshtml:72-75`; `_EnrolmentRequestDelegatedUser.cshtml:43`; `RegulatorCompanyDetail.cshtml:34-37` |
| Q12 | A2 nation switch: any unmatched nation name shows "England". | `EnrolmentRequests.cshtml:17-22` |
| Q13 | A too-short or too-long search term produces **two** error messages at once. | `SearchTermViewModel.cs:9-35` |
| Q14 | The name length limit is 34 (`> 34` fails), but the message says "35 characters or less". | `EnterPersonNameModel.cs:7`, `:44-53` |
| Q15 | B11: the visually hidden text on each Change link prints `@Model`, which is the class name `EPR.RegulatorService.Frontend.Web.ViewModels.InviteNewApprovedPerson.ConfirmationModel`. There are duplicate ids. The nominated Change link is hard-coded to `/regulators/approve-confirmation`. | `InviteNewApprovedPerson/Confirmation.cshtml:34-37`, `:44-54`, `:60-70` |
| Q16 | Invite submit accepts **GET** and the form submits by GET, so a refresh or back-and-forward can resend the invite. | `InviteNewApprovedPersonController.cs:121-124`; `Confirmation.cshtml:9-10` |
| Q17 | B8c "Approved person removed" reuses the pre-removal sentence "You have selected {0} to be removed from {1} account". B8c is rendered from a POST, so a refresh reposts the removal. | `RemovedConfirmation.en.resx:27`; `RemoveApprovedUserController.cs:141` |
| Q18 | B12b typo: "We've sent and email to {2}…". B12a has a trailing space. B8a says "the application" while B8b says "an application". | `R/InviteNewApprovedPerson/AccountPermissionHaveChanged.en.resx:24`; `EmailSentToNominatedApprovedPerson.en.resx:30`; `R/RemoveApprovedUser/*.en.resx` |
| Q19 | On the B6 error re-render the list is rebuilt **without** excluding the current approved person, so the person being removed becomes selectable. | `RemoveApprovedUserController.cs:233-239` vs `:196` |
| Q20 | The session save is not awaited at two points. | `RemoveApprovedUserController.cs:82`, `:227` |
| Q21 | `RedirectToAction(..., session)` serialises the session object into the query string (B7a URL). The B8a and B8b names travel in the query string, so the URL can be edited to change the page text. | `RemoveApprovedUserController.cs:157`, `:170`, `:229`; `NominateApprovedUserConfirmation.cshtml:9` |
| Q22 | (Read from the local `epr-common` checkout.) Remove and Invite controllers have no regulator policy, only "signed in". Separately, in `IsRegulator` the `||` and `&&` precedence means a Regulator Basic user passes whatever their enrolment status. Only Admin is status-checked. | `RemoveApprovedUserController.cs:14-15`; `InviteNewApprovedPersonController.cs:13-15`; `epr-common/.../ClaimsPrincipleHelper.cs:86-89` |
| Q23 | "Remove" shows on approved person cards that are only Invited, Nominated or Pending, and those users also suppress the "Nominate new approved person" button. | `_ApprovedPerson.cshtml:24-43`; `SearchManageApproversController.cs:186-188`; `RegulatorCompanyDetail.cshtml:88` |
| Q24 | The B1 and B10 inputs have no `<label>`, only `aria-labelledby` the hint. The B10 input is `type=text`. | `RegulatorSearchPage.cshtml:39-44`; `EnterPersonEmail.cshtml:37-42` |
| Q25 | The search results table reuses `aria-label="Organisation Application Listing"`. There is an unclosed `<p>` in the organisation cell. | `_OrganisationSearchResultList.cshtml:9`, `:28-55` |
| Q26 | When there is no previous journey page, a "Back" link renders with `href=""`. | `RegulatorSessionBaseController.cs:69-71`; `_Layout.cshtml:88-95` |
| Q28 | Path: Yes, pick an existing member, then Change the answer to No. The B5 POST changes only `NominationDecision` (`RemoveApprovedUserController.cs:81`), so `NewApprovedUser` stays in session. B7a hides the Name row but still posts the old nominee as hidden `PromotedPersonExternalId` (`NominateApprovedUserConfirmation.cshtml:13`, `:43`). Submit sends it to `remove-approved-users` (`RemoveApprovedUserController.cs:116-121`). The regulator sees "No", but a promotion id is sent. What the backend does with it is unknown. | as cited |
| Q27 | The B3 "pending" tags use `govuk-summary-card__title govuk-tag--yellow` without the `govuk-tag` class. The wording is in capitals in the resx. | `_ApprovedPerson.cshtml:13-21`; `_ApprovedPerson.en.resx:20-23` |

---

## Differences from the prototype copies

### The flow doc's "current service" view disagrees with the code

`P/docs/cdp-across-journeys/flows/regulator-journeys.flow.json`, view `current`, has two end steps with no screenshot:
- **Remove journeys** ("none nominated" and "someone new nominated") end on step `done` "Organisation", noted "Approved person removed". The code ends on a **confirmation panel page**: B8c "Approved person removed" for No, and B12b "Account permissions have changed" for someone new. Each has "Go to home". It never returns to the organisation page (`RemoveApprovedUserController.cs:141`; `InviteNewApprovedPersonController.cs:153-161`).
- **Reject an application** ends on step `rejected` "Application details". The code sends an **approved person** rejection back to the **list** (A1) with the "Success" banner. Only a delegated person rejection returns to the organisation's page (`ApplicationsController.cs:386-393`).
- The v4 "no confirmation page, return to the organisation page" design (`P/routes/v4/cdp-migration.js:3356-3358`) rests on the first of these, so it is a design change, not a copy of live.

### v1 copy of Journey A: `P/views/v1/approved-person-applications/`, routes `P/routes/v1/approved-person-applications.js`, filter `P/views/v1/includes/approved-person-applications/filter.njk`

| Area | Live | v1 prototype |
|---|---|---|
| Unit of the list | One row per **organisation**. Type cell lists "Approved person" and/or "Delegated person" | One row per **person** (`approved-person-applications.js:51-73`) |
| Columns | Organisation (bold, not a link) / Application date / Type / Action ("View" button) | Organisation (link) / Application date / Type. No Action column (`approved-person-submissions.njk:35-58`) |
| Date | Organisation `LastUpdate`, "d MMMM yyyy" | `person.applicationDate` or `submission.date`, raw |
| Heading | Caption = user's regulator (by nation), H2 title, browser title "Environment Agency" | Caption "Environment Agency" hard-coded, H1 title (`:14-15`) |
| Extra heading | none | H2 "Applications" above the table (`:29`), not live |
| Table label | `aria-label="Organisation Application Listing"`, no caption | Visually hidden caption "Applications" |
| Filter input | name `SearchOrganisationName`, label "Organisation name" | name `organisation-name` (`filter.njk:9-17`). Same wording |
| Filter logic | Both or neither ticked = all. Backend search | Same OR logic. Local case-insensitive substring (`:87-113`) |
| Clear filters | Submit button styled as a link (`filterType=ClearFilters`), resets page to 1 | `govukButton` inverse, GET `…-clear` (`filter.njk:48-53`) |
| Empty state | none (empty table) | "No applications match your filters. Try adjusting or clearing your filters." (`:61`), not live |
| Pagination | Real, 20 per page, page held in session | Hard-coded fake 1, 2, …, 483 (`:65-87`) |
| Details page heading | H1 (l) org name, no caption, H3 blocks per field | Caption "Applications for approved and delegated people" + H1 (xl) + summary list (`approved-person-details.njk:44-83`) |
| Companies House | Number, then the link "View on Companies House register". "Not listed" if none | Number as a link, opens a new tab. No "Not listed" |
| Registered nation | Separate row "Registered nation: England" + right-hand transfer link. Hidden for compliance schemes | Inside the summary list. The transfer link is `href="#"`. Shown for all (`:74-81`) |
| Transfer | Full page A4 with radios, notes, validation, banner | Not built |
| Cards | Approved person card and **all** delegated cards for the organisation, with "Approved person" and "Delegated person" H3s | One card for the chosen person only |
| Card rows | Approved: Company role, Telephone, Email (+ Transfer Comments). Delegated: Telephone, Email, Employee of organisation, Job title | "Status" (after a decision), "Application type", Company role, Telephone, Email (`:95-112`) |
| Approved person warning | Inset with the three-line `Summary.RejectionMessage` | Paragraph "An organisation cannot submit data without an approved person." + warning text "Sometimes rejecting an approved person can delete the organisation. Check with other nation regulators first." (`:119-124`), not live wording |
| Delegated hold | "You must accept or reject the approved person first." with no buttons | Not modelled. Every person can be accepted at once |
| Accept result | Banner title "Accepted", text "{name} is now accepted as Approved person". Stays on A2. Tag "Accepted" on the card | Title "Application has been accepted", "{name} is now an approved person" + "The person has been notified by email." (`:14-25`). Status row tag |
| Reject page | H1 "Why are you rejecting {first} {last}?", hint names the **approved person**, button "Continue", Cancel link, required + 200 validation | Same H1 pattern. Hint names the applicant. Button "Reject application" (warning). **No validation** (`reject-person-details.njk:18-38`; route `:304-352`) |
| Reject result | Approved person: back to the **list** with "Success" banner "You rejected {name} as an approved person. The organisation cannot submit data." Delegated person: back to A2 with "You rejected {name} as a delegated person" | Back to the person page, information banner "Application has been rejected" / "{name} has been rejected as an approved person for {org}" + "The organisation cannot submit data. An email has been sent to the applicant with the reason for rejection." (`approved-person-details.njk:28-41`), not live |
| Accept failure | "Update failed" error | none |
| Back links | List: "Back to home". Details: "Back" to the list. Decision: "Back" to details | Same targets |

### v4 copy of Journey B: `P/views/v4/manage-organisation/`, routes `P/routes/v4/cdp-migration.js:3346-3750`, helpers `:1440-1828`

**Search (index.njk, route `:3371-3394`)**
- The label is the H1 (`govukInput` with `isPageHeading`). Live has a plain H1, a hint div and an unlabelled input. The wording matches.
- Error messages differ:
  - Empty: prototype "Enter an organisation name or ID". Live "Enter the name or ID of the organisation".
  - Too short: prototype "Enter at least 3 characters" (`P/lib/v4/search-term.js:9`). Live gives **two** messages: "Organisation name must be 3 characters or more" and "Organisation ID must be 3 digits or more".
  - Over 254: live gives two messages. The prototype has no maximum.
- The prototype trims the term. Live does not trim.
- The prototype pre-fills the box. Live is always empty.

**Results (search-results.njk, route `:3396-3402`, `searchOrganisations` `:1526-1534`)**
- H1 is "Results" in both, but live is govuk-heading-xl and the prototype is govuk-heading-l.
- Live no-results page:
  - Browser title and H1 "No results found", with the paragraph "Check the organisation name or ID is correct and try again."
  - The prototype keeps the H1 "Results" with the paragraph "No results found.".
- Type under the name: live has "Indirect producer" and "Member of {0} compliance scheme". The prototype has only "Compliance scheme" or "Direct producer" (`liveOrgType` `:1452-1455`).
- Missing Companies House number: live leaves the cell blank. The prototype shows "Not available".
- The prototype has a table caption placeholder "[Table caption]". Live has no caption and uses an aria-label.
- No pagination in the prototype. Live pages at 20.
- Matching: the prototype is a local substring on name or ID, limited to the user's nation (`inRegulatorPool`). Live matching and scope are backend (Open question).

**Organisation (organisation-details.njk, route `:3405-3493`)**

Parts that are **not live**, because they come from Journey A or are new design:
- Status row and tags (Pending, Accepted, Rejected, "Auto accepted" + "Verified on Companies House").
- Accept and Reject buttons and the approved person inset on this page. In live these sit only on A2.
- Delegated hold inset on this page. In live it is A2 only.
- Allocation holder messages and the refused banner.
- MoJ notification badges on tabs.
- "Accepted/Rejected by" and "date" rows, and the "Reason for rejection" row.
- "Registered nation" row and the "Transfer to another environmental regulator" link. In live these are A2 only, never on B3.
- Application history and case notes ("Enter a note" error).
- The nomination card with a "Pending" tag.
- All success banners: removed, nominated, accepted, rejected.
- The `[Nominate a new approved person]` placeholder link.
- The remove-reason textarea for auto-approved people (on confirm-remove).

Wording and field differences on the parts that *are* live:
- Live H1 is govuk-heading-l. The prototype uses xl.
- Live uses H3 + paragraph blocks. The prototype uses a summary list.
- Organisation type: live shows "Compliance scheme", "Indirect producer" or "Direct producer". The prototype shows the record's `organisationType` (for example "Companies House Company"). That is A2's behaviour, not B3's.
- Companies House:
  - Live always shows the row, with "Not listed" if there is no number. The prototype hides it for non-Companies House companies and shows "Not available" otherwise.
  - Live link text is the same, but live renders the number and the link separately, not at font size 16.
- Missing address: live shows blank lines. The prototype shows "Not provided".
- Empty states:
  - Live approved tab: warning "There is currently no approved person for this organisation" + button "Nominate new approved person". The prototype has "No approved person found." + a placeholder link, shown only when nobody holds or is applying for the role and nothing was nominated this session.
  - Delegated: live "There are no delegated persons for this organisation". Prototype "No delegated persons.".
  - Admin: live "There are no admin users for this organisation". Prototype "No admin users.".
  - Basic: live "There are no basic users for this organisation". Prototype "No basic users.".
- Card rows:

  | Card | Live rows | Prototype rows |
  |---|---|---|
  | Approved person | Company role, Telephone, Email | (Status) + Company role, Telephone, Email |
  | Delegated person | Telephone, Email, Employee of organisation, **Job title** | Company role, Employee of organisation, Telephone, Email. No Job title |
  | Admin and basic | **Email only** | Company role, Telephone, Email |

- Live pending tags on approved and delegated cards: "APPLICATION PENDING" (Invited or Nominated) and "APPLICATION AWAITING APPROVAL" (Pending). The prototype uses a Status row instead.
- Remove link:
  - Live shows "Remove" on **every** approved person card, whatever the status.
  - The prototype shows it only for accepted people or people with no application, and adds visually hidden "({name})".
- People in tabs:
  - Live groups by enrolment role and person role. One person can be in several tabs.
  - The prototype moves delegated people to "Basic users" after a removal or rejection in the session (`peopleFor` `:1584-1602`). Live does not do this on the page; it depends on backend data.
- Back link: live goes to results. The prototype goes to `AP_LIST_URL`, the approved-persons list.

**Confirm remove (confirm-remove.njk, route `:3500-3562`)**
- Live puts both sentences inside **one** warning-text block. The prototype has warning text with the first sentence and a body paragraph with the second.
- The textarea (`[Label]`/`[Hint]`/`[Error message]`) is not live.
- Live "Continue" is a GET form. The prototype uses POST.

**Nominated? (nominated-new-ap.njk, route `:3570-3594`)**
- Error: prototype "Select yes if the organisation has nominated a new approved person". Live "Select whether a new approved person has been nominated or not", and the live page is suspected to crash (Q1).

**Select (select-new-ap.njk, route `:3622-3662`, `nominationItems` `:1629-1672`)**
- Live H1 is xl. The prototype uses l.
- Live labels show name and **email**. The prototype shows the name only.
- Error: prototype "Select who has been nominated as the new approved person". Live "Select who has been nominated to be an approved person".
- Live list = all users from `users-by-organisation-external-id` minus the current approved person's email.
- The prototype list = people on the record, minus the removed person by id **and** name, minus rejected applicants, de-duplicated by name.
- **The existing-member route differs.**
  - Live goes to **B7a** "Check your answers before confirming nominated approved person". It has a "Has a new approved person been nominated?" row and a single "Name" row (name, line break, email). Its Change link goes to the list. The button is **Confirm**.
  - The prototype goes to `check-answers` ("Check the details…", three rows, Continue) (`:3657-3661`).

**Name (new-ap-name.njk, route `:3668-3697`)**
- The prototype uses a fieldset legend as the H1. Live has a plain H1 and two labelled inputs.
- Errors: prototype "Enter a first name" and "Enter a last name". Live "Enter their first name" and "Enter their last name".
- The prototype has no digit rule and no length rule.
- The prototype trims. Live does not.

**Email (new-ap-email.njk, route `:3700-3725`)**
- The prototype label is the H1, `type=email`. Live has an H1 + hint div + an input with no label, `type=text`. The hint wording matches.
- Errors:
  - Empty: prototype "Enter an email address". Live "Enter their email address".
  - Format: prototype "Enter an email address in the correct format, like name@example.com". Live "Enter an email in the correct format, like name@example.com".
  - Live also rejects leading and trailing spaces, over 254 characters, and a backend clash ("Email address already exists"). The prototype trims and has none of these.

**Check pages (check-answers.njk, check-answers-not-nominated.njk, routes `:3730-3745`)**
- Headings and buttons match live for "someone new" (Continue) and "No" (Confirm).
- The prototype uses `check-answers` for existing members too (see Select).
- Change links:
  - The prototype returns to the check page (`a21org-change`). Live re-runs the journey forward.
  - The prototype adds visually hidden text. Live has none on B7a, and prints the class name on B11 (Q15).
- The prototype hides the nominated row in nominate-only mode. Live does the same (the row appears only when the value is set).

**End of journey**
- **Live ends on one of five confirmation panel pages** (B8a, B8b, B8c, B12a, B12b), each with "Go to home".
- **The prototype returns to the organisation page with a banner** (`completeRemoval` `:1677-1702`, `completeNomination` `:1770-1777`). The banner wording "{name} has been removed." / "The organisation has been notified by email." and "{name} has been nominated as the approved person." / "The nomination is awaiting verification." is not live. The route comment at `:3356-3358` states this choice.

**Nominate without removing**
- Live: the button "Nominate new approved person" appears **only when no user has any approved person enrolment**, and goes straight to the list page (B6).
- The prototype has route `/nominate` (`:3600-3612`). It presets "yes", then goes to select-new-ap. It is offered when no non-rejected approved person and no session nomination exist.

**Delegated people on removal**
- The prototype demotes them to "Basic users" in the session (`demoteDelegates` `:1717-1721`). Live only states it in the B4 text; the effect is backend.

**History and notifications**
- The prototype records removal and notification events (`recordApEvent`). Live shows no history on these pages.

---

## Open questions (the front-end code does not settle these)

1. **Applications list scope**: which enrolment statuses count as "pending" and when an organisation leaves the list. Backend `organisations/pending-applications`.
2. **Applications list order**: the capture shows oldest first with ties A–Z. Is that a backend sort on `LastUpdate`, and what is `LastUpdate` (the newest application, the organisation's last change)?
3. **Nation scoping** of both lists: the front end sends no nation. Does the backend limit to the signed-in regulator's nation? (Very likely, not provable here.)
4. **Search matching** (B1/B2): partial or exact, name and ID together, case, the space in "123 456", how a compliance scheme member appears.
5. **Deployed page size**: config says 20 (`W/appsettings.json:221`). The capture shows 255 pages, which fits 20 per page.
6. **Delegated people on removal**: does the backend demote them to basic, and does it email them as the B4 text says?
7. **Remove + nominate**: is the old approved person removed at once, or only when the nominee is accepted? Does the nominee's enrolment become "Nominated" or "Invited", and so show "APPLICATION PENDING" on B3?
8. **Rejecting an approved person**: does the backend also reject or demote that request's pending delegated people (they are emailed, `ApplicationsController.cs:331-339`)? Is a **change** of approved person treated differently from a new one? The front end has no flag for it.
9. **Transfer**: does the organisation leave the sending regulator's list straight away, and do transfer comments appear only on the receiving side ("Transfer Comments" row)?
10. **Q1 and Q2 rendering**: does the B5 empty submit really crash, and is the reject "required" message really blank? A live check on dev9 would settle both (read-only, submit empty forms only).
11. **`users-by-organisation-external-id` contents** (B6 list): does it include invited or pending users, delegated, admin and basic users, and people from other enrolments?
12. **Who can use Journey B**: is it intended that only "signed in" protects remove and invite, or does the gateway limit it further?
