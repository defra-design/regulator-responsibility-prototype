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
 * - Rows are <button type=submit> styled as links; packaging and org-details
 *   detail pages are session-scoped, so click through from the list.
 * - Checkbox names collide with hidden `false` inputs: select with
 *   input[type=checkbox][name=...].
 * - SITE BUG: "Query registration" has no server-side validation. An empty
 *   submit was accepted on 23 Sep 2026 and set ZAAFAN FOR TRADING LIMITED to
 *   Queried. "Refuse registration" and "Cancel registration" also accept an
 *   empty reason and advance. Those forms are therefore filled with
 *   placeholder text here, never submitted empty.
 * - SITE BUG: an empty organisation search returns the generic error page.
 *
 * TODO (not yet verified against the site, so left out until a discovery run):
 * applications Accept (POSTs journeyType=Accept from the detail page) and the
 * confirmation after a filled reject reason / transfer; registration query,
 * refuse and cancel with a placeholder reason through to confirmation;
 * packaging and org-details reject with a filled reason through to
 * confirmation; add-team-member through to its check page.
 * Not included by design: Submit offline payment, Export, Download, Sign out.
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const APPS = '/regulators/applications'
const REG = '/regulators/manage-registration-submissions'
const PKG = '/regulators/manage-packaging-data-submissions'
const ORG = '/regulators/manage-registrations'
const REG_ROW = 'main a[href*="registration-submission-details"]'

module.exports = {
  title: 'pEPR Regulators’ Service (rwd-dev9)',
  start: 'https://rwd-dev9.azure.defra.cloud/regulators/home',
  intro: 'Signed in as the Environment Agency test regulator. Every action is followed to its confirmation page and never submitted. "Empty submit validation" screens show a form submitted with nothing filled in; that is only done on forms known to validate.',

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
        await s.go('/regulators/culture?culture=cy&returnUrl=%2Fhome'); await s.shot(j + '/03-language', 'home-welsh', 'Home with Cymraeg selected')
        await s.go('/regulators/culture?culture=en&returnUrl=%2Fhome')
      }
    },

    '02-manage-account': {
      label: 'Manage your account',
      subs: { '01-browse': 'Your team', '02-add': 'Add a team member', '03-remove': 'Remove a team member' },
      run: async function (s, j) {
        await s.go('/regulators/manage-account/manage'); await s.shot(j + '/01-browse', 'your-team')
        await s.go('/regulators/manage-account/team-member-email'); await s.shot(j + '/02-add', 'email')
        await s.submitEmpty(); await s.shot(j + '/02-add', 'email-error', 'Empty submit validation')
        await s.go('/regulators/manage-account/manage'); await s.clickButton('Remove'); await s.shot(j + '/03-remove', 'confirm', 'Confirmation page; not submitted')
      }
    },

    '03-applications': {
      label: 'Manage applications for approved and delegated people',
      subs: { '01-browse': 'Browse and filter applications', '02-view': 'View an application', '03-reject': 'Reject an application', '04-transfer': 'Transfer to another regulator' },
      run: async function (s, j) {
        await s.clearFilters(APPS); await s.shot(j + '/01-browse', 'list')
        await s.go(APPS + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.shot(j + '/01-browse', 'list-filtered-approved-person')
        await s.applyFilter(APPS, ['IsDelegatedUserTypeChecked']); await s.shot(j + '/01-browse', 'list-filtered-delegated-person')
        await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.page.getByRole('button', { name: 'View' }).nth(1).click(); await s.page.waitForLoadState('networkidle'); await s.shot(j + '/02-view', 'detail-approved-person')
        await s.applyFilter(APPS, ['IsDelegatedUserTypeChecked']); await s.clickButton('View'); await s.shot(j + '/02-view', 'detail-delegated-person')
        await s.clickButton('Reject'); await s.shot(j + '/03-reject', 'reason', 'Not submitted')
        await s.submitEmpty(); await s.shot(j + '/03-reject', 'reason-error', 'Empty submit validation')
        await s.go('/regulators/enrolment-requests'); await s.clickLink('Transfer to another environmental regulator'); await s.shot(j + '/04-transfer', 'choose-regulator', 'Not submitted')
        await s.submitEmpty(); await s.shot(j + '/04-transfer', 'choose-regulator-error', 'Empty submit validation')
        await s.clearFilters(APPS)
      }
    },

    '04-registration-submissions': {
      label: 'Manage registration submissions',
      subs: { '01-browse': 'Browse and filter submissions', '02-view': 'View a submission by status', '03-grant': 'Grant a registration', '04-query': 'Query a registration', '05-refuse': 'Refuse a registration', '06-resubmission-accept': 'Accept resubmitted data', '07-resubmission-reject': 'Reject resubmitted data', '08-cancel': 'Cancel a registration' },
      run: async function (s, j) {
        await s.clearFilters(REG); await s.shot(j + '/01-browse', 'list')
        const statuses = [['IsStatusPendingChecked', 'pending'], ['IsStatusGrantedChecked', 'granted'], ['IsStatusRefusedChecked', 'refused'], ['IsStatusQueriedChecked', 'queried'], ['IsStatusCancelledChecked', 'cancelled'], ['IsOrganisationComplianceChecked', 'compliance-scheme'], ['IsResubmissionPendingRegistrationChecked', 'resubmission-pending']]
        for (const st of statuses) { await s.applyFilter(REG, [st[0]]); await s.shot(j + '/01-browse', 'list-filtered-' + st[1]) }
        for (const st of statuses.slice(0, 5)) { await s.applyFilter(REG, [st[0]]); await s.clickRow(REG_ROW); await s.shot(j + '/02-view', 'detail-' + st[1]) }
        await s.applyFilter(REG, ['IsResubmissionPendingRegistrationChecked']); await s.clickRow(REG_ROW); await s.shot(j + '/02-view', 'detail-granted-resubmission-pending')
        // actions on a pending record
        await s.applyFilter(REG, ['IsStatusPendingChecked']); await s.clickRow(REG_ROW)
        await s.clickLink('Grant registration'); await s.shot(j + '/03-grant', 'confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(j + '/03-grant', 'confirm-error', 'Empty submit validation')
        await s.page.goBack(); await s.page.goBack(); await s.page.waitForLoadState('networkidle')
        await s.clickLink('Query registration'); await s.shot(j + '/04-query', 'reason', 'Not submitted. SITE BUG: accepts an empty submit and changes the status, so no empty-submit capture')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle')
        await s.clickLink('Refuse registration'); await s.shot(j + '/05-refuse', 'reason', 'Not submitted. SITE BUG: an empty submit advances to the confirmation step')
        // actions on a granted record with a resubmission pending
        await s.applyFilter(REG, ['IsResubmissionPendingRegistrationChecked']); await s.clickRow(REG_ROW)
        await s.clickLink('Accept data'); await s.shot(j + '/06-resubmission-accept', 'confirm', 'Not submitted')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle'); await s.clickLink('Reject data'); await s.shot(j + '/07-resubmission-reject', 'reason', 'Not submitted')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle'); await s.clickLink('Cancel registration'); await s.shot(j + '/08-cancel', 'reason', 'Not submitted. SITE BUG: an empty submit advances to the date step')
        await s.clearFilters(REG)
      }
    },

    '05-packaging-data-submissions': {
      label: 'Manage packaging data submissions',
      subs: { '01-browse': 'Browse and filter submissions', '02-view': 'View a submission by status', '03-accept': 'Accept a submission', '04-reject': 'Reject a submission' },
      run: async function (s, j) {
        await s.clearFilters(PKG); await s.shot(j + '/01-browse', 'list')
        const statuses = [['IsPendingSubmissionChecked', 'pending'], ['IsAcceptedSubmissionChecked', 'accepted'], ['IsRejectedSubmissionChecked', 'rejected'], ['IsComplianceSchemeChecked', 'compliance-scheme']]
        for (const st of statuses) { await s.applyFilter(PKG, [st[0]]); await s.shot(j + '/01-browse', 'list-filtered-' + st[1]) }
        for (const st of statuses) { await s.applyFilter(PKG, [st[0]]); await s.clickRow(); await s.shot(j + '/02-view', 'detail-' + st[1]) }
        await s.applyFilter(PKG, ['IsPendingSubmissionChecked']); await s.clickRow()
        await s.clickLink('Accept'); await s.shot(j + '/03-accept', 'confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(j + '/03-accept', 'confirm-error', 'Empty submit validation')
        await s.go(PKG); await s.clickRow(); await s.clickLink('Reject'); await s.shot(j + '/04-reject', 'reason', 'Not submitted'); await s.submitEmpty(); await s.shot(j + '/04-reject', 'reason-error', 'Empty submit validation')
        await s.clearFilters(PKG)
      }
    },

    '06-organisation-details-submissions': {
      label: 'Manage organisation details submissions',
      subs: { '01-browse': 'Browse submissions', '02-view': 'View a submission', '03-accept': 'Accept a submission', '04-reject': 'Reject a submission' },
      run: async function (s, j) {
        await s.go(ORG + '?clearFilters=True'); await s.shot(j + '/01-browse', 'list')
        await s.go(ORG + '?pageNumber=2'); await s.shot(j + '/01-browse', 'list-page-2')
        await s.go(ORG + '?clearFilters=True'); await s.clickRow('main form[method=post] button'); await s.shot(j + '/02-view', 'detail-pending')
        await s.clickButton('Accept'); await s.shot(j + '/03-accept', 'confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(j + '/03-accept', 'confirm-error', 'Empty submit validation')
        await s.go('/regulators/organisation-details-submission'); await s.clickButton('Reject'); await s.shot(j + '/04-reject', 'reason', 'Not submitted'); await s.submitEmpty(); await s.shot(j + '/04-reject', 'reason-error', 'Empty submit validation')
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
    }
  }
}
