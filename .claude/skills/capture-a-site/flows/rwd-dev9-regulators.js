/*
 * Capture plan for the pEPR Regulators' Service (rwd-dev9). One entry per user
 * flow from the regulator home page. Every action is captured up to and
 * including its confirmation step and NEVER submitted.
 *
 * Empty-submit validation captures are limited to forms proven to validate
 * server-side. NOT included, because on 23 Sep 2026 they did not validate:
 *   - registration "Query registration" (an empty submit was ACCEPTED and changed
 *     the record from Pending to Queried),
 *   - registration "Refuse registration" (advances to an "Are you sure" step),
 *   - registration "Cancel registration" (advances to a "What date" step).
 * TODO (threshold raised 23 Sep 2026 — see SKILL.md "The capture threshold"):
 * follow every action to its confirmation page, filling required fields with
 * placeholder text and never pressing the final confirm. Not yet done here:
 * applications Accept and filled Reject/Transfer; registration Query/Refuse/
 * Cancel with a placeholder reason; packaging and org-details Reject with a
 * filled reason; add-team-member through to its check page.
 * Also not included: Submit offline payment, Export, Download, Sign out.
 */
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const APPS = '/regulators/applications'
const REG = '/regulators/manage-registration-submissions'
const PKG = '/regulators/manage-packaging-data-submissions'
const ORG = '/regulators/manage-registrations'

module.exports = {
  title: 'pEPR Regulators’ Service (rwd-dev9)',
  start: 'https://rwd-dev9.azure.defra.cloud/regulators/home', // the URL the session must have been created for (LIVE_SERVICE_URL overrides)
  intro: 'Signed in as the Environment Agency test regulator. Every action flow stops at its confirmation step; nothing is submitted. Screens marked "Empty submit validation" show the error state of a form submitted with nothing filled in.',

  // Unauthenticated sign-in page, captured with a fresh context before the session opens.
  before: async function (ctx) {
    const b = await chromium.launch(); const p = await b.newPage()
    await p.goto(ctx.ORIGIN + '/regulators/applications', { waitUntil: 'networkidle' })
    const dir = path.join(ctx.OUT, '00-sign-in'); fs.mkdirSync(dir, { recursive: true })
    await p.screenshot({ path: path.join(dir, '01-sign-in.png'), fullPage: true }); await b.close()
    const mf = path.join(ctx.OUT, 'manifest.json'); const m = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : []
    if (!m.some(function (e) { return e.flow === '00-sign-in' })) { m.unshift({ flow: '00-sign-in', file: '01-sign-in.png', url: 'Azure B2C sign-in', title: 'Sign in - EPR for packaging - GOV.UK', h1: 'Sign in', note: 'Unauthenticated visit redirects here' }); fs.writeFileSync(mf, JSON.stringify(m, null, 1)) }
    console.log('  📸 00-sign-in/01-sign-in.png')
  },

  flows: {
    '00-sign-in': { label: 'Sign in', run: async function () {} },

    '01-home': {
      label: 'Home, cookies and language',
      run: async function (s, f) {
        await s.go('/regulators/home'); await s.dismissCookies(); await s.shot(f, 'home', 'Regulator home after sign-in')
        await s.go('/regulators/cookies'); await s.shot(f, 'cookies-page')
        await s.go('/regulators/culture?culture=cy&returnUrl=%2Fhome'); await s.shot(f, 'home-welsh', 'Home with Cymraeg selected')
        await s.go('/regulators/culture?culture=en&returnUrl=%2Fhome')
      }
    },

    '02-manage-account': {
      label: 'Manage your account (team members)',
      run: async function (s, f) {
        await s.go('/regulators/manage-account/manage'); await s.shot(f, 'manage-account-your-team')
        await s.go('/regulators/manage-account/team-member-email'); await s.shot(f, 'add-team-member-email')
        await s.submitEmpty(); await s.shot(f, 'add-team-member-email-error', 'Empty submit validation')
        await s.go('/regulators/manage-account/manage'); await s.clickButton('Remove'); await s.shot(f, 'remove-team-member-confirm', 'Confirmation step, not submitted')
      }
    },

    '03-applications': {
      label: 'Manage applications for approved and delegated people',
      run: async function (s, f) {
        await s.clearFilters(APPS); await s.shot(f, 'list')
        await s.go(APPS + '?pageNumber=2'); await s.shot(f, 'list-page-2')
        await s.applyFilter(APPS, ['IsApprovedUserTypeChecked']); await s.shot(f, 'list-filtered-approved-person')
        await s.page.getByRole('button', { name: 'View' }).nth(1).click(); await s.page.waitForLoadState('networkidle'); await s.shot(f, 'detail-approved-person')
        await s.clickLink('Transfer to another environmental regulator'); await s.shot(f, 'transfer-to-another-regulator', 'Not submitted')
        await s.submitEmpty(); await s.shot(f, 'transfer-to-another-regulator-error', 'Empty submit validation')
        await s.applyFilter(APPS, ['IsDelegatedUserTypeChecked']); await s.shot(f, 'list-filtered-delegated-person')
        await s.clickButton('View'); await s.shot(f, 'detail-delegated-person')
        await s.clickButton('Reject'); await s.shot(f, 'reject-reason', 'Not submitted')
        await s.submitEmpty(); await s.shot(f, 'reject-reason-error', 'Empty submit validation')
        await s.clearFilters(APPS)
      }
    },

    '04-registration-submissions': {
      label: 'Manage registration submissions',
      run: async function (s, f) {
        await s.clearFilters(REG); await s.shot(f, 'list')
        const statuses = [['IsStatusPendingChecked', 'pending'], ['IsStatusGrantedChecked', 'granted'], ['IsStatusRefusedChecked', 'refused'], ['IsStatusQueriedChecked', 'queried'], ['IsStatusCancelledChecked', 'cancelled'], ['IsOrganisationComplianceChecked', 'compliance-scheme'], ['IsResubmissionPendingRegistrationChecked', 'resubmission-pending']]
        for (const st of statuses) { await s.applyFilter(REG, [st[0]]); await s.shot(f, 'list-filtered-' + st[1]) }
        // one detail page per status, first row of each filtered list
        for (const st of statuses.slice(0, 5)) { await s.applyFilter(REG, [st[0]]); await s.clickRow('main a[href*="registration-submission-details"]'); await s.shot(f, 'detail-' + st[1]) }
        // actions from a pending record (grant validates; query and refuse do not — capture the page only)
        await s.applyFilter(REG, ['IsStatusPendingChecked']); await s.clickRow('main a[href*="registration-submission-details"]')
        await s.clickLink('Grant registration'); await s.shot(f, 'grant-confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(f, 'grant-confirm-error', 'Empty submit validation')
        await s.page.goBack(); await s.page.goBack(); await s.page.waitForLoadState('networkidle')
        await s.clickLink('Query registration'); await s.shot(f, 'query-reason', 'Not submitted. SITE BUG: this form accepts an empty submit and changes the status, so no validation capture')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle')
        await s.clickLink('Refuse registration'); await s.shot(f, 'refuse-reason', 'Not submitted. SITE BUG: an empty submit advances to an "Are you sure" step, so no validation capture')
        // actions from a granted record with a resubmission pending
        await s.applyFilter(REG, ['IsResubmissionPendingRegistrationChecked']); await s.clickRow('main a[href*="registration-submission-details"]'); await s.shot(f, 'detail-granted-resubmission-pending')
        await s.clickLink('Accept data'); await s.shot(f, 'resubmission-accept-data', 'Not submitted')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle'); await s.clickLink('Reject data'); await s.shot(f, 'resubmission-reject-data', 'Not submitted')
        await s.page.goBack(); await s.page.waitForLoadState('networkidle'); await s.clickLink('Cancel registration'); await s.shot(f, 'cancel-registration-reason', 'Not submitted. SITE BUG: an empty submit advances to a "What date" step, so no validation capture')
        await s.clearFilters(REG)
      }
    },

    '05-packaging-data-submissions': {
      label: 'Manage packaging data submissions',
      run: async function (s, f) {
        await s.clearFilters(PKG); await s.shot(f, 'list')
        const statuses = [['IsPendingSubmissionChecked', 'pending'], ['IsAcceptedSubmissionChecked', 'accepted'], ['IsRejectedSubmissionChecked', 'rejected'], ['IsComplianceSchemeChecked', 'compliance-scheme']]
        for (const st of statuses) { await s.applyFilter(PKG, [st[0]]); await s.shot(f, 'list-filtered-' + st[1]) }
        await s.applyFilter(PKG, ['IsPendingSubmissionChecked']); await s.clickRow(); await s.shot(f, 'detail-pending')
        await s.clickLink('Accept'); await s.shot(f, 'accept-confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(f, 'accept-confirm-error', 'Empty submit validation')
        await s.go(PKG); await s.clickRow(); await s.clickLink('Reject'); await s.shot(f, 'reject-reason', 'Not submitted'); await s.submitEmpty(); await s.shot(f, 'reject-reason-error', 'Empty submit validation')
        for (const st of statuses.slice(1)) { await s.applyFilter(PKG, [st[0]]); await s.clickRow(); await s.shot(f, 'detail-' + st[1]) }
        await s.clearFilters(PKG)
      }
    },

    '06-organisation-details-submissions': {
      label: 'Manage organisation details submissions',
      run: async function (s, f) {
        await s.go(ORG + '?clearFilters=True'); await s.shot(f, 'list')
        await s.go(ORG + '?pageNumber=2'); await s.shot(f, 'list-page-2')
        await s.go(ORG + '?clearFilters=True'); await s.clickRow('main form[method=post] button'); await s.shot(f, 'detail-pending')
        await s.clickButton('Accept'); await s.shot(f, 'accept-confirm', 'Not submitted'); await s.submitEmpty(); await s.shot(f, 'accept-confirm-error', 'Empty submit validation')
        await s.go('/regulators/organisation-details-submission'); await s.clickButton('Reject'); await s.shot(f, 'reject-reason', 'Not submitted'); await s.submitEmpty(); await s.shot(f, 'reject-reason-error', 'Empty submit validation')
      }
    },

    '07-manage-organisations': {
      label: 'Manage organisations and their approved person',
      run: async function (s, f) {
        await s.go('/regulators/regulator-search-page'); await s.shot(f, 'search')
        await s.page.locator('input[name=SearchTerm]').fill('IKEA')
        await Promise.all([s.page.waitForNavigation({ timeout: 150000 }), s.page.locator('#continueButton').click()]); await s.page.waitForLoadState('networkidle'); await s.shot(f, 'search-results', 'Search term: IKEA')
        await s.page.locator('main a[href*="regulator-company-detail"]').first().click(); await s.page.waitForLoadState('networkidle'); await s.shot(f, 'organisation-detail-approved-person-tab')
        for (const t of [['Delegated persons', 'delegated-persons-tab'], ['Admin users', 'admin-users-tab'], ['Basic users', 'basic-users-tab']]) { await s.page.locator('.govuk-tabs__tab', { hasText: t[0] }).click(); await s.page.waitForTimeout(300); await s.shot(f, 'organisation-detail-' + t[1]) }
        await s.go('/regulators/regulator-search-page'); await Promise.all([s.page.waitForNavigation({ timeout: 150000 }).catch(function () {}), s.page.locator('#continueButton').click()]); await s.shot(f, 'search-empty-submit', 'SITE BUG: an empty search term returns the generic error page instead of a validation message')
      }
    }
  }
}
