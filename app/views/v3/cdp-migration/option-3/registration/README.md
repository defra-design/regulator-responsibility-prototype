# Registration

**Status:** Taken out, placeholder only

**Entry point:**
- `/v3/cdp-migration/option-3/registration/index` — `[Content to go here]`,
  the same placeholder shape option 4's unbuilt sections use.

**Route file:** none. `app/routes/v3/registration.js` was removed with the
pages; the placeholder is auto-served.

## Why the pages went

Option 2 is where registration is being designed. Option 3 held a second,
separately-maintained registration design, so every change to option 2 had to
be mirrored here or the two drifted — and they had: option 3's list carried a
Relevant year column and a Resubmission status column that option 2 did not.

The pages come back once option 2's design is settled, ported in with
allocation on top, rather than being kept in step in the meantime.

To read what was here, see the commit that removed it — the whole allocation
journey is in git history: admin-user and basic-user lists, registration
details, grant and refuse, the two-step assign picker, bulk distribute and
allocate-by-count, and the `dr3-*` session keys.

## What stayed

- **`file-download.njk`** — the "Your file is downloading" interstitial. It is
  a utility page, not a registration design, and four things link to it: the
  compliance-checks exploration (organisation, brand and partner details), the
  option 2 packaging data list, and the legacy
  `/v3/manage-registration/file-download` redirect.

## What moved

- The regulator index item **Manage registration submissions** points at the
  placeholder, for both roles.
- The legacy `/v3/registration/*` and `/v3/direct-registrants/registration/*`
  redirects land on the placeholder rather than a page that no longer exists.
- The **compliance-checks** explorations
  (`app/views/v3/compliance-checks/`) now read option 2's registration: their
  back links open option 2's list, and Grant and Refuse open option 2's
  decision pages. Option 2 keys a decision by reference number, not
  organisation ID.
