/*
 * capture-a-site flow file: pEPR Regulators' Service, rwd-dev9 environment.
 * Run with:  node .claude/skills/capture-a-site/capture.js scripts/site-flows/rwd-dev9-regulators.js
 *
 * Layout: NN-journey / NN-sub-journey / NN-step.png — see the skill's
 * "Naming and organisation". Every action is followed to its confirmation
 * page and NEVER submitted. Where a step needs input to move on, placeholder
 * text is used; the final confirm is never pressed.
 *
 * KNOWN BEHAVIOUR OF THIS SITE (Sep 2026)
 * - Azure B2C sign-in fields are #email, #password, #next. `networkidle`
 *   resolves before the redirect; login.js waits for the host instead.
 * - Six journeys from home: manage account, applications for approved and
 *   delegated people, registration submissions, packaging data submissions,
 *   organisation details submissions, organisations search.
 * - List filters are POSTed and stick in the session: always clear first.
 *   The organisation-details list filters with GET and ?clearFilters=True.
 * - Rows are <button type=submit> styled as links; packaging and org-details
 *   detail pages are session-scoped, so click through from the list. The
 *   first row of the applications list gives the generic error page; use
 *   the second.
 * - Checkbox names collide with hidden `false` inputs: select with
 *   input[type=checkbox][name=...].
 * - Forms outside <main>: the add-team-member pages. Select with `form`.
 *
 * WHICH ACTIONS HAVE A CONFIRMATION STEP (verified 23 Sep 2026)
 *   confirmation page exists — captured, never confirmed:
 *     remove team member; add team member (check invitation details);
 *     grant registration; refuse registration (reason → "Are you sure");
 *     accept resubmitted data; cancel registration (reason → date, the step
 *     after the date is unverified); packaging accept; org-details accept.
 *   NO confirmation — "Continue" on the reason page acts at once:
 *     SITE BUG: applications Reject (rejected the approved-person
 *       application for SOFTWARE QUALITY SOLUTIONS LIMITED on discovery)
 *     SITE BUG: registration "Reject data" on a resubmission (rejected
 *       ELEVATE INVESTMENT GROUP LIMITED's resubmitted data on discovery)
 *     SITE BUG: org-details Reject (rejected AM_Non_CS_5's submission on
 *       discovery)
 *     SITE BUG: registration Query accepts an EMPTY submit and changes the
 *       status (set ZAAFAN FOR TRADING LIMITED to Queried on 23 Sep 2026).
 *   Those four reason pages are therefore the last capture of their branch,
 *   and are never submitted with a placeholder reason.
 *   Not followed, by inference from the above (a reason/choice page whose
 *   "Continue" probably acts at once): applications Accept (POSTs
 *   journeyType=Accept straight from the detail page, no page of its own),
 *   applications Transfer after choosing a regulator, packaging Reject after
 *   the reason and resubmission radio, cancel registration after the date.
 * - Refuse and cancel registration accept an empty reason and advance, so
 *   they are filled with placeholder text and never submitted empty.
 * - SITE BUG: an empty organisation search returns the generic error page.
 *
 * EMPTY SUBMITS (security review, 23 Sep 2026)
 *   Only the two add-team-member forms are submitted empty: their next page
 *   is another form. Removed: the empty submits on the grant, packaging
 *   accept and org-details accept confirmation pages, and on the applications
 *   reject, transfer, packaging reject and org-details reject reason pages.
 *   Each was one step from changing data and relied on the site's
 *   validation, which already failed once (Query).
 * Not included by design: Submit offline payment, Export, Download, Sign out.
 *
 * CHANGES SEEN 28 Sep 2026
 * - /regulators/home now redirects to the CDP host
 *   regulators-waste-proxy.dev.cdp-int.defra.cloud/dashboard/home, so `start`
 *   is the applications list: the session check fails on a host change.
 * - New journey on the CDP host: View certificates and statements of
 *   compliance (08). Accept opens an "Are you sure" page (captured, never
 *   answered). Cancel opens a reason page of radios; the step after it is
 *   unverified, so it is the last capture and is never submitted.
 *   "Download list (CSV)" is not followed. Accept/Cancel are <a role=button>,
 *   so find them with main a + hasText, not getByRole('link').
 * - Cancel registration's reason page now says "Save and continue" (was
 *   "Continue"), so the date step is no longer captured: next step unverified.
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const APPS = '/regulators/applications'
const REG = '/regulators/manage-registration-submissions'
const PKG = '/regulators/manage-packaging-data-submissions'
const ORG = '/regulators/manage-registrations'
const COC = 'https://regulators-waste-proxy.dev.cdp-int.defra.cloud'
const REG_ROW ='main a[href*="registration-submission-details"]'
const PLACEHOLDER = 'capture-a-site test — do not action'

// Search a POSTed filter form by organisation name (sticks in the session like the checkboxes).
async function search (s, listUrl, field, term) {
  await s.clearFilters(listUrl)
  await s.page.locator('input[name=' + field + ']').fill(term)
  await s.nav(function () { return s.page.getByRole('button', { name: 'Apply filters' }).click() })
}
// Empty-submit a form, then prove it stayed put. ONLY on a form whose next page is known not to act (see SKILL.md "The data rule");
// never on a confirmation page or on a reason page whose Continue acts at once or leads somewhere unverified.
async function submitEmptyChecked (s, stayOn, folder, name) {
  await s.submitEmpty()
  const stayed = s.page.url().includes(stayOn)
  await s.shot(folder, stayed ? name : 'acted-on-empty-submit', stayed ? 'Empty submit validation' : 'SITE BUG: an empty submit was accepted and acted on; landed on ' + s.page.url())
  return stayed
}

module.exports = {
  title: 'pEPR Regulators’ Service (rwd-dev9)',
  start: 'https://rwd-dev9.azure.defra.cloud/regulators/applications',
  intro: 'Signed in as the Environment Agency test regulator. Every action is followed as far as its confirmation page and never confirmed. "Empty submit validation" screens show a form submitted with nothing filled in; that is only done on forms known to validate. Reason pages marked SITE BUG act as soon as "Continue" is pressed, with no confirmation step, so they are the last screen of their branch.',

  before: async function (ctx) {
    const b = await chromium.launch(); const p = await b.newPage()
    await p.goto(ctx.ORIGIN + '/regulators/applications', { waitUntil: 'networkidle' })
    const dir = path.join(ctx.OUT, '00-sign-in'); fs.mkdirSync(dir, { recursive: true })
    await p.screenshot({ path: path.join(dir, '01-sign-in.png'), fullPage: true }); await b.close()
    const mf = path.join(ctx.OUT, 'manifest.json'); const m = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : []
    if (!m.some(function (e) { return e.flow === '00-sign-in' })) { m.unshift({ flow: '00-sign-in', journey: '00-sign-in', sub: '', file: '01-sign-in.png', url: 'Azure B2C sign-in', title: 'Sign in - EPR for packaging - GOV.UK', h1: 'Sign in', note: 'Unauthenticated visit redirects here' }); fs.writeFileSync(mf, JSON.stringify(m, null, 1)) }
    console.log('  📸 00-sign-in/01-sign-in.png')
  },

  flows: {
    '00-sign-in': { label: 'Sign in', run: async function () {} },

    '01-home': {
      label: 'Home, cookies and language',
      subs: { '01-browse': 'Home page', '02-cookies': 'Cookie settings', '03-language': 'Switch language' },
      run: async function (s, j) {
        await s.go('/regulators/home'); await s.dismissCookies(); await s.shot(j + '/01-browse', 'home', 'Regulator home after sign-in')
        await s.go('/regulators/cookies'); await s.shot(j + '/02-cookies', 'cookies-page')
        // Home is on the CDP host now; the old /regulators/culture switch no longer reaches it, so use the page's own language links.
        await s.go('/regulators/home'); await s.clickLink('Cymraeg'); await s.shot(j + '/03-language', 'home-welsh', 'Home with Cymraeg selected')
        await s.clickLink('English')
      }
    },

    '02-manage-account': {
      label: 'Manage your account',
      subs: { '01-browse': 'Your team', '02-add': 'Add a team member', '03-remove': 'Remove a team member' },
      run: async function (s, j) {
        await s.go('/regulators/manage-account/manage'); await s.shot(j + '/01-browse', 'your-team')
        await s.go('/regulators/manage-account/team-member-email'); await s.shot(j + '/02-add', 'email')
        await submitEmptyChecked(s, 'team-member-email', j + '/02-add', 'email-error')
        await s.page.locator('form input[name=email]').fill('capture-a-site-test@example.com'); await s.submitEmpty()
        await s.shot(j + '/02-add', 'choose-user-type', 'Reached with a placeholder email address')
        await submitEmptyChecked(s, 'team-member-permissions', j + '/02-add', 'choose-user-type-error')
        await s.page.locator('input[type=radio][name=SelectedUserRole]').first().check(); await s.submitEmpty()
        await s.shot(j + '/02-add', 'check-invitation', 'Confirmation page; invite not sent')
        await s.go('/regulators/manage-account/manage'); await s.clickButton('Remove'); await s.shot(j + '/03-remove', 'confirm', 'Confirmation page; not submitted')
      }
    },

    '03-applications': {
      label: 'Manage applications for approved and delegated people',
      subs: { '01-browse': 'Browse, search and filter applications', '02-view': 'View an application', '03-accept': 'Accept an application', '04-reject': 'Reject an application', '05-transfer': 'Transfer to another regulator' },
      run: async function (s, j) {
        await s.clearFilters(APPS); await s.shot(j + '/01-browse', 'list')
        await s.go(APPS + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.shot(j + '/01-browse', 'list-filtered-approved-person')
        await s.applyFilter(APPS, ['IsDelegatedUserTypeChecked']); await s.shot(j + '/01-browse', 'list-filtered-delegated-person')
        await search(s, APPS, 'SearchOrganisationName', 'LIMITED'); await s.shot(j + '/01-browse', 'list-searched', 'Search term: LIMITED')
        await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.nav(function () { return s.page.getByRole('button', { name: 'View' }).nth(1).click() }); await s.shot(j + '/02-view', 'detail-approved-person', 'The Accept and Reject buttons post straight from this page')
        await s.applyFilter(APPS, ['IsDelegatedUserTypeChecked']); await s.nav(function () { return s.page.getByRole('button', { name: 'View' }).nth(1).click() }); await s.shot(j + '/02-view', 'detail-delegated-person')
        await s.shot(j + '/03-accept', 'detail-accept-button', 'Accept has no page of its own: it posts journeyType=Accept from the detail page. Not pressed — Reject from the same page acts with no confirmation, so Accept is assumed to as well')
        await s.clickButton('Reject'); await s.shot(j + '/04-reject', 'reason', 'Not submitted. SITE BUG: Continue rejects the application at once with no confirmation page (verified 23 Sep 2026)')
        await s.go(APPS); await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.nav(function () { return s.page.getByRole('button', { name: 'View' }).nth(1).click() })
        await s.clickLink('Transfer to another environmental regulator'); await s.shot(j + '/05-transfer', 'choose-regulator', 'Not submitted. Not followed past this step: the step after choosing a regulator is unverified and sibling forms act at once')
        await s.clearFilters(APPS)
      }
    },

    '04-registration-submissions': {
      label: 'Manage registration submissions',
      subs: { '01-browse': 'Browse, search and filter submissions', '02-view': 'View a submission by status', '03-grant': 'Grant a registration', '04-query': 'Query a registration', '05-refuse': 'Refuse a registration', '06-resubmission-accept': 'Accept resubmitted data', '07-resubmission-reject': 'Reject resubmitted data', '08-cancel': 'Cancel a registration' },
      run: async function (s, j) {
        await s.clearFilters(REG); await s.shot(j + '/01-browse', 'list')
        await s.go(REG + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        const statuses = [['IsStatusPendingChecked', 'pending'], ['IsStatusGrantedChecked', 'granted'], ['IsStatusRefusedChecked', 'refused'], ['IsStatusQueriedChecked', 'queried'], ['IsStatusCancelledChecked', 'cancelled'], ['IsOrganisationComplianceChecked', 'compliance-scheme'], ['IsDirectProducerChecked', 'direct-producer'], ['IsOrganisationLargeChecked', 'large-producer'], ['IsOrganisationSmallChecked', 'small-producer'], ['IsResubmissionPendingRegistrationChecked', 'resubmission-pending']]
        for (const st of statuses) { await s.applyFilter(REG, [st[0]]); await s.shot(j + '/01-browse', 'list-filtered-' + st[1]) }
        await search(s, REG, 'OrganisationName', 'LTD'); await s.shot(j + '/01-browse', 'list-searched', 'Search term: LTD')
        for (const st of statuses.slice(0, 5)) { await s.applyFilter(REG, [st[0]]); await s.clickRow(REG_ROW); await s.shot(j + '/02-view', 'detail-' + st[1]) }
        await s.applyFilter(REG, ['IsResubmissionPendingRegistrationChecked']); await s.clickRow(REG_ROW); await s.shot(j + '/02-view', 'detail-granted-resubmission-pending')
        // Every action starts from a freshly opened record: goBack() after an action page lands on the list, not the detail.
        const open = async function (filter) { await s.applyFilter(REG, [filter]); await s.clickRow(REG_ROW) }
        // actions on a pending record
        await open('IsStatusPendingChecked'); await s.clickLink('Grant registration'); await s.shot(j + '/03-grant', 'confirm', 'Not submitted')
        await open('IsStatusPendingChecked'); await s.clickLink('Query registration'); await s.shot(j + '/04-query', 'reason', 'Not submitted. SITE BUG: an empty submit is accepted and changes the status to Queried, so there is no empty-submit capture and no confirmation page')
        await open('IsStatusPendingChecked'); await s.clickLink('Refuse registration'); await s.shot(j + '/05-refuse', 'reason', 'Not submitted. An empty reason is accepted and advances, so no empty-submit capture')
        await s.page.locator('form textarea').first().fill(PLACEHOLDER); await s.submitEmpty(); await s.shot(j + '/05-refuse', 'confirm', 'Reached with a placeholder reason; not confirmed')
        // actions on a granted record with a resubmission pending
        await open('IsResubmissionPendingRegistrationChecked'); await s.clickLink('Accept data'); await s.shot(j + '/06-resubmission-accept', 'confirm', 'Not submitted')
        await open('IsResubmissionPendingRegistrationChecked'); await s.clickLink('Reject data'); await s.shot(j + '/07-resubmission-reject', 'reason', 'Not submitted. SITE BUG: Continue rejects the resubmitted data at once with no confirmation page (verified 23 Sep 2026), unlike Refuse on a pending record')
        await open('IsResubmissionPendingRegistrationChecked'); await s.clickLink('Cancel registration'); await s.shot(j + '/08-cancel', 'reason', 'Not submitted. Not followed: next step unverified. The button changed from Continue to Save and continue by 28 Sep 2026, and on 23 Sep an empty reason was accepted')
        await s.clearFilters(REG)
      }
    },

    '05-packaging-data-submissions': {
      label: 'Manage packaging data submissions',
      subs: { '01-browse': 'Browse, search and filter submissions', '02-view': 'View a submission by status', '03-accept': 'Accept a submission', '04-reject': 'Reject a submission' },
      run: async function (s, j) {
        await s.clearFilters(PKG); await s.shot(j + '/01-browse', 'list')
        await s.go(PKG + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        const statuses = [['IsPendingSubmissionChecked', 'pending'], ['IsAcceptedSubmissionChecked', 'accepted'], ['IsRejectedSubmissionChecked', 'rejected'], ['IsComplianceSchemeChecked', 'compliance-scheme'], ['IsDirectProducerChecked', 'direct-producer']]
        for (const st of statuses) { await s.applyFilter(PKG, [st[0]]); await s.shot(j + '/01-browse', 'list-filtered-' + st[1]) }
        await s.clearFilters(PKG); await s.page.locator('input[type=checkbox][name="searchSubmissionYears[]"][value="2026"]').check(); await s.nav(function () { return s.page.getByRole('button', { name: 'Apply filters' }).click() }); await s.shot(j + '/01-browse', 'list-filtered-year-2026')
        await search(s, PKG, 'SearchOrganisationName', 'LTD'); await s.shot(j + '/01-browse', 'list-searched', 'Search term: LTD')
        for (const st of statuses.slice(0, 4)) { await s.applyFilter(PKG, [st[0]]); await s.clickRow(); await s.shot(j + '/02-view', 'detail-' + st[1]) }
        await s.applyFilter(PKG, ['IsPendingSubmissionChecked']); await s.clickRow()
        await s.clickLink('Accept'); await s.shot(j + '/03-accept', 'confirm', 'Not submitted')
        await s.go(PKG); await s.clickRow(); await s.clickLink('Reject'); await s.shot(j + '/04-reject', 'reason', 'Not submitted. Not followed past this step: whether Continue confirms or rejects at once is unverified, and the org-details Reject form of the same shape rejects at once')
        await s.clearFilters(PKG)
      }
    },

    '06-organisation-details-submissions': {
      label: 'Manage organisation details submissions',
      subs: { '01-browse': 'Browse, search and filter submissions', '02-view': 'View a submission by status', '03-accept': 'Accept a submission', '04-reject': 'Reject a submission' },
      run: async function (s, j) {
        await s.go(ORG + '?clearFilters=True'); await s.shot(j + '/01-browse', 'list')
        await s.go(ORG + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        const statuses = [['IsPendingRegistrationChecked', 'pending'], ['IsAcceptedRegistrationChecked', 'accepted'], ['IsRejectedRegistrationChecked', 'rejected'], ['IsComplianceSchemeChecked', 'compliance-scheme'], ['IsDirectProducerChecked', 'direct-producer']]
        for (const st of statuses) { await s.go(ORG + '?clearFilters=True'); await s.page.locator('input[type=checkbox][name="' + st[0] + '"]').check(); await s.nav(function () { return s.page.getByRole('button', { name: 'Apply filters' }).click() }); await s.shot(j + '/01-browse', 'list-filtered-' + st[1]) }
        await s.go(ORG + '?clearFilters=True'); await s.page.locator('input[name=SearchOrganisationName]').fill('LTD'); await s.nav(function () { return s.page.getByRole('button', { name: 'Apply filters' }).click() }); await s.shot(j + '/01-browse', 'list-searched', 'Search term: LTD')
        for (const st of statuses.slice(0, 3)) { // a status with no rows (Accepted, on dev9) has no detail to open
          await s.go(ORG + '?clearFilters=True'); await s.page.locator('input[type=checkbox][name="' + st[0] + '"]').check(); await s.nav(function () { return s.page.getByRole('button', { name: 'Apply filters' }).click() })
          if (await s.page.locator('main form[method=post] button').count()) { await s.clickRow('main form[method=post] button'); await s.shot(j + '/02-view', 'detail-' + st[1]) } else console.log('  – no ' + st[1] + ' rows, no detail captured')
        }
        await s.go(ORG + '?clearFilters=True'); await s.clickRow('main form[method=post] button')
        await s.clickButton('Accept'); await s.shot(j + '/03-accept', 'confirm', 'Not submitted')
        await s.go('/regulators/organisation-details-submission'); await s.clickButton('Reject'); await s.shot(j + '/04-reject', 'reason', 'Not submitted. SITE BUG: Continue rejects the submission at once with no confirmation page (verified 23 Sep 2026)')
        await s.go(ORG + '?clearFilters=True')
      }
    },

    '07-manage-organisations': {
      label: 'Manage organisations and their approved person',
      subs: { '01-search': 'Search for an organisation', '02-view': 'View an organisation' },
      run: async function (s, j) {
        await s.go('/regulators/regulator-search-page'); await s.shot(j + '/01-search', 'search')
        await s.page.locator('input[name=SearchTerm]').fill('IKEA')
        await Promise.all([s.page.waitForNavigation({ timeout: 150000 }), s.page.locator('#continueButton').click()]); await s.page.waitForLoadState('networkidle'); await s.shot(j + '/01-search', 'results', 'Search term: IKEA')
        await s.page.locator('main a[href*="regulator-company-detail"]').first().click(); await s.page.waitForLoadState('networkidle'); await s.shot(j + '/02-view', 'approved-person-tab')
        for (const t of [['Delegated persons', 'delegated-persons-tab'], ['Admin users', 'admin-users-tab'], ['Basic users', 'basic-users-tab']]) { await s.page.locator('.govuk-tabs__tab', { hasText: t[0] }).click(); await s.page.waitForTimeout(300); await s.shot(j + '/02-view', t[1]) }
        await s.go('/regulators/regulator-search-page'); await Promise.all([s.page.waitForNavigation({ timeout: 150000 }).catch(function () {}), s.page.locator('#continueButton').click()]); await s.shot(j + '/01-search', 'search-empty-submit', 'SITE BUG: an empty search term returns the generic error page instead of a validation message')
      }
    },

    '08-certificates-of-compliance': {
      label: 'View certificates and statements of compliance',
      subs: { '01-browse': 'Browse, search and sort certificates and statements', '02-view': 'View a certificate or statement', '03-accept': 'Accept a certificate', '04-cancel': 'Cancel a certificate or statement' },
      run: async function (s, j) {
        const row = 'main table a[href*="/certificates-of-compliance/"]'
        // count() answers at once; getAttribute on a missing element waits out the 60s default timeout.
        const attr = async function (loc) { return (await loc.count()) ? loc.getAttribute('href') : null }
        const tab = function (type, t) { return COC + '/certificates-of-compliance?type=' + type + '&tab=' + t + '&clearSort=true' }
        await s.go(tab('direct-producers', 'pending')); await s.dismissCookies(); await s.shot(j + '/01-browse', 'list-direct-producers-pending')
        await s.go(tab('direct-producers', 'accepted')); await s.shot(j + '/01-browse', 'list-direct-producers-accepted')
        await s.go(tab('direct-producers', 'not-submitted')); await s.shot(j + '/01-browse', 'list-direct-producers-not-submitted')
        await s.go(COC + '/certificates-of-compliance?type=direct-producers&tab=not-submitted&page=2'); await s.shot(j + '/01-browse', 'list-direct-producers-not-submitted-page-2')
        await s.go(COC + '/certificates-of-compliance?type=direct-producers&tab=not-submitted&page=1&sort=RecyclingObligations[desc]'); await s.shot(j + '/01-browse', 'list-sorted-recycling-obligations', 'Sorted by recycling obligations, descending')
        await s.go(COC + '/certificates-of-compliance?type=direct-producers&tab=not-submitted&search=LIMITED'); await s.shot(j + '/01-browse', 'list-searched', 'Search term: LIMITED')
        await s.go(tab('compliance-schemes', 'pending')); await s.shot(j + '/01-browse', 'list-compliance-schemes-pending')
        await s.go(tab('compliance-schemes', 'accepted')); await s.shot(j + '/01-browse', 'list-compliance-schemes-accepted')
        await s.go(tab('compliance-schemes', 'not-submitted')); await s.shot(j + '/01-browse', 'list-compliance-schemes-not-submitted')
        // Detail pages: first row of each tab that has one.
        const views = [['direct-producers', 'pending', 'detail-certificate-pending'], ['direct-producers', 'accepted', 'detail-certificate-accepted'], ['direct-producers', 'not-submitted', 'detail-direct-producer-not-submitted'], ['compliance-schemes', 'pending', 'detail-statement-pending'], ['compliance-schemes', 'accepted', 'detail-statement-accepted'], ['compliance-schemes', 'not-submitted', 'detail-compliance-scheme-not-submitted']]
        const actions = {}
        for (const v of views) {
          await s.go(tab(v[0], v[1])); const href = await attr(s.page.locator(row).first())
          if (!href) { console.log('  (no rows in ' + v[0] + ' / ' + v[1] + ')'); continue }
          await s.go(COC + href); await s.shot(j + '/02-view', v[2])
          for (const name of ['Accept certificate', 'Accept statement', 'Cancel certificate', 'Cancel statement']) {
            const a = await attr(s.page.locator('main a', { hasText: name }).first())
            if (a && !actions[name]) actions[name] = COC + a
          }
          const sub = await attr(s.page.locator('main a', { hasText: 'View submission' }).nth(1))
          if (sub && v[2] === 'detail-statement-accepted') { await s.go(COC + sub); await s.shot(j + '/02-view', 'detail-statement-earlier-submission', 'Reached from "View submission" on the second row of the submission history') }
        }
        // Accept goes to an "Are you sure" page: the confirmation step, never answered.
        for (const name of ['Accept certificate', 'Accept statement']) if (actions[name]) { await s.go(actions[name]); await s.shot(j + '/03-accept', 'confirm-' + name.split(' ')[1], 'Confirmation page; not submitted') }
        // Cancel reason pages: the step after Continue is unverified, so never submitted, not even empty.
        for (const name of ['Cancel certificate', 'Cancel statement']) if (actions[name]) { await s.go(actions[name]); await s.shot(j + '/04-cancel', 'reason-' + name.split(' ')[1], 'Not submitted. Not followed: next step unverified') }
      }
    }
  }
}
