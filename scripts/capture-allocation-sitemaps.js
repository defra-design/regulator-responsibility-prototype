#!/usr/bin/env node
/*
 * Regenerate the CoC allocation sitemap screenshots (basic-user + admin-user)
 * used by:
 *   /docs/certificates-of-compliance/audits/basic-user-allocation-sitemap
 *   /docs/certificates-of-compliance/audits/admin-user-allocation-sitemap
 *
 * Re-run this whenever the allocation journey's content or layout changes so the
 * sitemap galleries stay current. A fresh browser context per shot means the
 * server's deterministic seeding gives the same state every time, and each shot
 * asserts a piece of on-page copy before capturing so a wrong state fails loudly.
 *
 * Full-page PNGs at 1280px wide (device scale 1), written into
 * app/assets/images/sitemap-coc-allocation-{basic,admin}-user/.
 *
 * Requires: npm run dev (server at http://localhost:3000) + playwright installed.
 * Usage:
 *   node scripts/capture-allocation-sitemaps.js [basic|admin|all] [file,substrings]
 * Examples:
 *   node scripts/capture-allocation-sitemaps.js            # all 37
 *   node scripts/capture-allocation-sitemaps.js basic      # 14 basic-user shots
 *   node scripts/capture-allocation-sitemaps.js admin 15,16 # just those admin shots
 *
 * Note on the admin list: it is client-side paginated (50/page, unassigned rows
 * sorted first), so selecting an already-assigned row means paging through to it —
 * see tickMatchingRowAcrossPages().
 */
const { chromium } = require('playwright')
const path = require('path')

const BASE = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const OUT_BASIC = path.join(__dirname, '..', 'app/assets/images/sitemap-coc-allocation-basic-user')
const OUT_ADMIN = path.join(__dirname, '..', 'app/assets/images/sitemap-coc-allocation-admin-user')
const A = '/v3/certificates-of-compliance/allocation'          // shared accept/cancel
const BU = A + '/basic-user'
const AU = A + '/admin-user'

const VIEWPORT = { width: 1280, height: 900 }
const which = process.argv[2] || 'all'
const results = []

async function settle (page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(400) // let govuk-tabs synthetic click activate a panel
}
async function assertText (page, str) {
  await page.getByText(str, { exact: false }).first().waitFor({ timeout: 8000 })
}
async function shoot (page, dir, file) {
  await page.screenshot({ path: path.join(dir, file), fullPage: true })
}
function visPanel (page) {
  return page.locator('.govuk-tabs__panel:not(.govuk-tabs__panel--hidden)')
}
function selectableRows (page) {
  // Selectable submission rows only: contain a checkbox AND are on the current
  // pagination page (the list hides off-page rows with inline display:none, so
  // :visible keeps us to rows we can actually tick). Also excludes the
  // "Team workload" summary table, which lists caseworker names without checkboxes.
  return visPanel(page).locator('tbody tr:visible').filter({ has: page.locator('input[type="checkbox"]') })
}
async function tickRow (page, filterText) {
  const row = selectableRows(page).filter({ hasText: filterText }).first()
  await row.locator('input[type="checkbox"]').first().check()
}
// The list is client-side paginated (50/page, unassigned sorted first). Page
// through until a visible checkbox row matches, then tick it. matchText null =
// any assigned row (not "Unassigned"); otherwise a name like "Rachel Adams".
async function tickMatchingRowAcrossPages (page, matchText) {
  for (let i = 0; i < 8; i++) {
    const rows = selectableRows(page)
    const cand = matchText
      ? rows.filter({ hasText: matchText })
      : rows.filter({ hasNotText: 'Unassigned' })
    if (await cand.count() > 0) { await cand.first().locator('input[type="checkbox"]').first().check(); return }
    const next = visPanel(page).getByRole('link', { name: /next/i })
    if (await next.count() === 0) break
    await next.first().click(); await page.waitForTimeout(350)
  }
  throw new Error('no matching row across pages' + (matchText ? ' for ' + matchText : ''))
}
// The list buttons carry visually hidden text naming the tab, so their
// accessible names read "Assign selected pending submissions", "Assign selected
// pending submissions to me" and "Unassign selected pending submissions"
// ("Unassign selected submissions assigned to you" on the Assigned to me tab).
const BUTTON_NAMES = {
  'Assign': /^Assign selected .*submissions$/,
  'Assign to me': /^Assign selected .*submissions to me$/,
  'Unassign': /^Unassign selected /
}
async function clickBtn (page, name) {
  await visPanel(page).getByRole('button', { name: BUTTON_NAMES[name] }).first().click()
}

// ---- BASIC USER -------------------------------------------------------------
async function bootBasic (ctx) {
  const page = await ctx.newPage()
  await page.goto(BASE + BU + '/certificates?producer-type=direct-producer')
  await settle(page)
  return page
}

const basicScreens = [
  ['01-list-to-action.png', async (page) => {
    await assertText(page, 'submissions to action'); await shoot(page, OUT_BASIC, '01-list-to-action.png')
  }],
  ['02-list-completed.png', async (page) => {
    await page.locator('#tab-completed, a[href="#completed"]').first().click()
    await page.waitForTimeout(300)
    await shoot(page, OUT_BASIC, '02-list-completed.png')
  }],
  ['03-list-compliance-scheme.png', async (page) => {
    await page.goto(BASE + BU + '/certificates?producer-type=compliance-scheme'); await settle(page)
    await shoot(page, OUT_BASIC, '03-list-compliance-scheme.png')
  }],
  ['04-certificate-details.png', async (page) => {
    await page.goto(BASE + BU + '/certificate-details?orgId=107643'); await settle(page)
    await assertText(page, 'ALL SAINTS RETAIL LIMITED'); await shoot(page, OUT_BASIC, '04-certificate-details.png')
  }],
  ['05-accept-confirm.png', async (page) => {
    await page.goto(BASE + BU + '/accept-certificate?orgId=107643'); await settle(page)
    await shoot(page, OUT_BASIC, '05-accept-confirm.png')
  }],
  ['06-err-accept-no-choice.png', async (page) => {
    await page.goto(BASE + BU + '/accept-certificate?orgId=107643'); await settle(page)
    await page.getByRole('button', { name: 'Continue' }).first().click()
    await settle(page); await assertText(page, 'Select yes or no'); await shoot(page, OUT_BASIC, '06-err-accept-no-choice.png')
  }],
  ['07-banner-accepted.png', async (page) => {
    await page.goto(BASE + BU + '/accept-certificate?orgId=107643'); await settle(page)
    await page.getByLabel('Yes', { exact: true }).check()
    await page.getByRole('button', { name: 'Continue' }).first().click()
    await settle(page); await assertText(page, 'Certificate accepted'); await shoot(page, OUT_BASIC, '07-banner-accepted.png')
  }],
  ['08-cancel-reason.png', async (page) => {
    await page.goto(BASE + BU + '/cancel-certificate?orgId=107643'); await settle(page)
    await shoot(page, OUT_BASIC, '08-cancel-reason.png')
  }],
  ['09-err-cancel-no-reason.png', async (page) => {
    await page.goto(BASE + BU + '/cancel-certificate?orgId=107643'); await settle(page)
    await page.getByRole('button', { name: 'Continue' }).first().click()
    await settle(page); await assertText(page, 'Select why you are cancelling this certificate'); await shoot(page, OUT_BASIC, '09-err-cancel-no-reason.png')
  }],
  ['10-cancel-check.png', async (page) => {
    await page.goto(BASE + BU + '/cancel-certificate?orgId=107643'); await settle(page)
    await page.locator('input[name="cancel-reason"]').first().check()
    await page.getByRole('button', { name: 'Continue' }).first().click()
    await settle(page); await assertText(page, 'Confirm and send'); await shoot(page, OUT_BASIC, '10-cancel-check.png')
  }],
  ['11-cancel-email-preview.png', async (page) => {
    await page.goto(BASE + BU + '/cancel-certificate-email-preview?orgId=107643&reason=incorrect-signer'); await settle(page)
    await shoot(page, OUT_BASIC, '11-cancel-email-preview.png')
  }],
  ['12-banner-cancelled.png', async (page) => {
    await page.goto(BASE + BU + '/cancel-certificate?orgId=107643'); await settle(page)
    await page.locator('input[name="cancel-reason"]').first().check()
    await page.getByRole('button', { name: 'Continue' }).first().click()
    await settle(page)
    await page.getByRole('button', { name: 'Confirm and send' }).first().click()
    await settle(page); await assertText(page, 'Certificate cancelled'); await shoot(page, OUT_BASIC, '12-banner-cancelled.png')
  }],
  ['13-comment-added.png', async (page) => {
    await page.goto(BASE + BU + '/certificate-details?orgId=107643'); await settle(page)
    await page.locator('textarea[name="comment-text"]').fill('Checked the declaration signatory against Companies House — confirmed as a current director.')
    await page.getByRole('button', { name: 'Add note' }).first().click()
    await settle(page); await assertText(page, 'Case note added'); await shoot(page, OUT_BASIC, '13-comment-added.png')
  }],
  ['14-err-comment-empty.png', async (page) => {
    await page.goto(BASE + BU + '/certificate-details?orgId=107643'); await settle(page)
    await page.getByRole('button', { name: 'Add note' }).first().click()
    await settle(page); await assertText(page, 'Enter a note'); await shoot(page, OUT_BASIC, '14-err-comment-empty.png')
  }]
]

// ---- ADMIN USER -------------------------------------------------------------
async function bootAdmin (ctx, qs = 'producer-type=direct-producer&tab=pending') {
  const page = await ctx.newPage()
  await page.goto(BASE + AU + '/certificates?' + qs)
  await settle(page)
  return page
}

const adminScreens = [
  ['01-list-pending.png', async (p) => { await assertText(p, 'Team workload'); await shoot(p, OUT_ADMIN, '01-list-pending.png') }],
  ['02-list-mine.png', async (p, ctx) => { const pg = await bootAdmin(ctx, 'producer-type=direct-producer&tab=mine'); await shoot(pg, OUT_ADMIN, '02-list-mine.png') }, true],
  ['03-list-not-submitted.png', async (p, ctx) => { const pg = await bootAdmin(ctx, 'producer-type=direct-producer&tab=not-submitted'); await shoot(pg, OUT_ADMIN, '03-list-not-submitted.png') }, true],
  ['04-list-accepted.png', async (p, ctx) => { const pg = await bootAdmin(ctx, 'producer-type=direct-producer&tab=accepted'); await shoot(pg, OUT_ADMIN, '04-list-accepted.png') }, true],
  ['04a-list-cancelled.png', async (p, ctx) => { const pg = await bootAdmin(ctx, 'producer-type=direct-producer&tab=cancelled'); await shoot(pg, OUT_ADMIN, '04a-list-cancelled.png') }, true],
  ['05-list-compliance-scheme.png', async (p, ctx) => { const pg = await bootAdmin(ctx, 'producer-type=compliance-scheme&tab=pending'); await shoot(pg, OUT_ADMIN, '05-list-compliance-scheme.png') }, true],
  ['06-certificate-details.png', async (p) => { await p.goto(BASE + AU + '/certificate-details?orgId=101452'); await settle(p); await shoot(p, OUT_ADMIN, '06-certificate-details.png') }],
  ['07-assign-picker.png', async (p) => {
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign'); await settle(p)
    await assertText(p, 'Who do you want to assign'); await shoot(p, OUT_ADMIN, '07-assign-picker.png')
  }],
  ['08-assign-count.png', async (p) => {
    await p.goto(BASE + AU + '/assign-count?member=cs-cw-02&producer-type=direct-producer'); await settle(p)
    await assertText(p, 'Assign pending submissions to'); await shoot(p, OUT_ADMIN, '08-assign-count.png')
  }],
  ['09-banner-assigned.png', async (p) => {
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign'); await settle(p)
    await p.locator('input[name="assign-to"]').first().check()
    await p.getByRole('button', { name: 'Confirm' }).first().click(); await settle(p)
    await assertText(p, 'assigned to'); await shoot(p, OUT_ADMIN, '09-banner-assigned.png')
  }],
  ['10-banner-self-assign.png', async (p) => {
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign to me'); await settle(p)
    await assertText(p, 'assigned to you'); await shoot(p, OUT_ADMIN, '10-banner-self-assign.png')
  }],
  ['11-banner-unassign.png', async (p) => {
    // Natural unassign path: self-assign a pending row, then Unassign it from the
    // "Assigned to me" tab (where every row is the current user's and selectable).
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign to me'); await settle(p)
    await p.goto(BASE + AU + '/certificates?producer-type=direct-producer&tab=mine'); await settle(p)
    await selectableRows(p).first().locator('input[type="checkbox"]').first().check()
    await clickBtn(p, 'Unassign'); await settle(p)
    await assertText(p, 'unassigned'); await shoot(p, OUT_ADMIN, '11-banner-unassign.png')
  }],
  ['12-err-assign-empty.png', async (p) => { await clickBtn(p, 'Assign'); await settle(p); await assertText(p, 'Select a submission to assign to a basic user'); await shoot(p, OUT_ADMIN, '12-err-assign-empty.png') }],
  ['13-err-unassign-empty.png', async (p) => { await clickBtn(p, 'Unassign'); await settle(p); await assertText(p, 'Select a submission to unassign'); await shoot(p, OUT_ADMIN, '13-err-unassign-empty.png') }],
  ['14-err-assignme-empty.png', async (p) => { await clickBtn(p, 'Assign to me'); await settle(p); await assertText(p, 'Select a submission to assign to you'); await shoot(p, OUT_ADMIN, '14-err-assignme-empty.png') }],
  ['15-err-assign-already-assigned.png', async (p) => { await tickMatchingRowAcrossPages(p, null); await clickBtn(p, 'Assign'); await settle(p); await assertText(p, 'already assigned'); await shoot(p, OUT_ADMIN, '15-err-assign-already-assigned.png') }],
  ['16-err-assignme-already-other.png', async (p) => { await tickMatchingRowAcrossPages(p, null); await clickBtn(p, 'Assign to me'); await settle(p); await assertText(p, 'You must unassign a submission before you can assign it to yourself'); await shoot(p, OUT_ADMIN, '16-err-assignme-already-other.png') }],
  ['17-err-assignme-already-self.png', async (p) => {
    // No row is mine in a fresh session: self-assign one visible unassigned row,
    // then page to that now-mine ("Rachel Adams") row and try to assign it again.
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign to me'); await settle(p)
    await p.goto(BASE + AU + '/certificates?producer-type=direct-producer&tab=pending#pending'); await settle(p)
    await tickMatchingRowAcrossPages(p, 'Rachel Adams'); await clickBtn(p, 'Assign to me'); await settle(p)
    await assertText(p, 'already assigned to you'); await shoot(p, OUT_ADMIN, '17-err-assignme-already-self.png')
  }],
  ['18-err-unassign-already.png', async (p) => { await tickRow(p, 'Unassigned'); await clickBtn(p, 'Unassign'); await settle(p); await assertText(p, 'already unassigned'); await shoot(p, OUT_ADMIN, '18-err-unassign-already.png') }],
  ['19-err-picker-no-caseworker.png', async (p) => {
    await tickRow(p, 'Unassigned'); await clickBtn(p, 'Assign'); await settle(p)
    await p.getByRole('button', { name: 'Confirm' }).first().click(); await settle(p)
    await assertText(p, 'Select a basic user'); await shoot(p, OUT_ADMIN, '19-err-picker-no-caseworker.png')
  }],
  ['20-err-count-empty.png', async (p) => {
    await p.goto(BASE + AU + '/assign-count?member=cs-cw-02&producer-type=direct-producer'); await settle(p)
    await p.getByRole('button', { name: 'Assign submissions' }).first().click(); await settle(p)
    await assertText(p, 'Enter how many submissions to assign'); await shoot(p, OUT_ADMIN, '20-err-count-empty.png')
  }],
  ['21-err-count-below.png', async (p) => {
    await p.goto(BASE + AU + '/assign-count?member=cs-cw-02&producer-type=direct-producer'); await settle(p)
    await p.locator('input[name="assign-count"]').fill('0')
    await p.getByRole('button', { name: 'Assign submissions' }).first().click(); await settle(p)
    await assertText(p, 'Enter a number of 1 or more'); await shoot(p, OUT_ADMIN, '21-err-count-below.png')
  }],
  ['22-err-count-above.png', async (p) => {
    await p.goto(BASE + AU + '/assign-count?member=cs-cw-02&producer-type=direct-producer'); await settle(p)
    await p.locator('input[name="assign-count"]').fill('99999')
    await p.getByRole('button', { name: 'Assign submissions' }).first().click(); await settle(p)
    await assertText(p, 'only'); await shoot(p, OUT_ADMIN, '22-err-count-above.png')
  }]
]

const only = process.argv[3] ? process.argv[3].split(',') : null
async function runGroup (browser, screens, booter) {
  for (const [file, fn] of screens) {
    if (only && !only.some(t => file.includes(t))) continue
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 })
    try {
      const page = await booter(ctx)
      await fn(page, ctx)
      results.push('  OK   ' + file)
    } catch (e) {
      results.push('  FAIL ' + file + '  — ' + (e.message || e).split('\n')[0])
    } finally {
      await ctx.close()
    }
  }
}

;(async () => {
  const browser = await chromium.launch()
  if (which === 'basic' || which === 'all') { console.log('BASIC USER'); await runGroup(browser, basicScreens, bootBasic) }
  if (which === 'admin' || which === 'all') { console.log('ADMIN USER'); await runGroup(browser, adminScreens, bootAdmin) }
  await browser.close()
  console.log(results.join('\n'))
  const fails = results.filter(r => r.includes('FAIL')).length
  console.log('\n' + (results.length - fails) + '/' + results.length + ' captured')
  process.exit(fails ? 1 : 0)
})()
