# Release 17 (v1)

Initial changes to registration submissions and the beginnings of small UI and content improvements.

## What this version explores

- Full submission management across 4 data types (registration, packaging data, approved person, org details)
- Accept/reject/grant flows for each submission type
- Multi-step workflow for changing organisations and approved persons
- Team member management with account type selection
- Experimental filter variants for the registration list

## Key pages

| Page | Path | Purpose |
|---|---|---|
| Regulator index | /v1/regulator-index | Landing page |
| Registration list | /v1/manage-registration/manage-registration | Filterable registration submissions |
| Registration details | /v1/manage-registration/org-registration-details | Organisation detail with file downloads |
| Grant registration | /v1/manage-registration/grant-reg | Grant registration confirmation |
| Refuse registration | /v1/manage-registration/refuse-reg | Refuse registration with reason |
| Packaging data list | /v1/packaging-data/packaging-data-submissions | Packaging data submissions |
| Packaging data details | /v1/packaging-data/packaging-data-details | Detail view with accept/reject |
| Approved person list | /v1/approved-person-applications/approved-person-submissions | AP application list |
| Approved person details | /v1/approved-person-applications/approved-person-details | AP detail with accept/reject |
| Org details list | /v1/manage-organisation-details/manage-organisation-details | Organisation detail submissions |
| Search organisation | /v1/change-org-and-approved-persons/search-organisation | Search for orgs to modify |
| Manage account | /v1/manage-account/manage-account | Team management with role types |

## Route files

- `app/routes/v1/index.js` — Router setup, registers all feature modules
- `app/routes/v1/manage-registration.js` — Registration list, filtering, grant/refuse flows
- `app/routes/v1/packaging-data.js` — Packaging data list, filtering, accept/reject
- `app/routes/v1/approved-person-applications.js` — AP applications, filtering, accept/reject
- `app/routes/v1/manage-organisation-details.js` — Org details list, filtering, accept/reject
- `app/routes/v1/change-org-and-approved-persons.js` — Multi-step org/person change workflow
- `app/routes/v1/manage-account.js` — Team member add flow with account types

## Data dependencies

- `submissions.json` — All submission types (registration, packaging data, AP, org details)

## Design variants

- `manage-registration_experiment.njk` — Experimental registration list layout
- `filter_experiment.njk` — Experimental filter panel

## Change log

| Date | Change |
|---|---|
| Feb 2026 | Initial version created from baseline |
| Feb 2026 | Added packaging data, approved person, and org details submission flows |
| Feb 2026 | Added change organisation and approved persons multi-step workflow |
