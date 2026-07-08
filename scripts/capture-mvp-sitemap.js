#!/usr/bin/env node
/*
 * Regenerate the CoC MVP (main/) screen sitemap screenshots used by:
 *   /docs/certificates-of-compliance/audits/mvp-screen-sitemap
 *
 * The MVP is the single-reviewer core review journey in
 * app/views/v3/certificates-of-compliance/main/ (no allocation). This captures
 * the whole journey — lists, certificate details, accepting, cancelling — plus
 * every empty state and error state (the two things the old COC_MVP_EMPTY_STATES
 * and COC_MVP_ERROR_AUDIT docs used to cover).
 *
 * Re-run this whenever the MVP journey's content or layout changes so the
 * sitemap gallery stays current. A fresh browser context per shot means the
 * server's deterministic seeding gives the same state every time, and each shot
 * asserts a piece of on-page copy before capturing so a wrong state fails loudly.
 *
 * Hero producer through the journey: HERO UK FOODS LIMITED (orgId 100167).
 * Empty states use Howco Group plc (orgId 101411) with the ?showEmpty= deep-links
 * wired into the certificate-details and certificates routes.
 *
 * Full-page PNGs at 1280px wide (device scale 1), written into
 * app/assets/images/sitemap-coc-mvp/.
 *
 * Requires: npm run dev (server at http://localhost:3000) + playwright installed.
 * Usage:
 *   node scripts/capture-mvp-sitemap.js            # all 20
 *   node scripts/capture-mvp-sitemap.js 06,09      # just those shots
 */
const { chromium } = require('playwright')
const path = require('path')

const BASE = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const OUT = path.join(__dirname, '..', 'app/assets/images/sitemap-coc-mvp')
const M = '/v3/certificates-of-compliance/main'
const HERO = '100167' // HERO UK FOODS LIMITED — pending, fully populated
const EMPTY = '101411' // Howco Group plc — used for the ?showEmpty= states
const PREV_NA = '100032' // Previous years "Date submitted" = Not applicable

const VIEWPORT = { width: 1280, height: 900 }
const results = []

async function settle (page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(400) // let govuk-tabs synthetic click activate a panel
}
async function assertText (page, str) {
  await page.getByText(str, { exact: false }).first().waitFor({ timeout: 8000 })
}
async function shoot (page, file) {
  await page.screenshot({ path: path.join(OUT, file), fullPage: true })
}
async function clickTab (page, id) {
  await page.locator('#tab-' + id + ', a[href="#' + id + '"]').first().click()
  await page.waitForTimeout(300)
}

async function boot (ctx) {
  const page = await ctx.newPage()
  await page.goto(BASE + M + '/certificates')
  await settle(page)
  return page
}

const screens = [
  // ---- Main pages ----
  ['01-list-pending.png', async (p) => {
    await assertText(p, 'View certificates and statements of compliance')
    await shoot(p, '01-list-pending.png')
  }],
  ['02-list-accepted.png', async (p) => {
    await clickTab(p, 'accepted'); await shoot(p, '02-list-accepted.png')
  }],
  ['03-list-not-submitted.png', async (p) => {
    await clickTab(p, 'not-submitted'); await shoot(p, '03-list-not-submitted.png')
  }],
  ['04-certificate-details.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + HERO); await settle(p)
    await assertText(p, 'HERO UK FOODS LIMITED'); await shoot(p, '04-certificate-details.png')
  }],

  // ---- Accepting ----
  ['05-accept-confirm.png', async (p) => {
    await p.goto(BASE + M + '/accept-certificate?orgId=' + HERO); await settle(p)
    await assertText(p, 'Are you sure you want to accept'); await shoot(p, '05-accept-confirm.png')
  }],
  ['06-err-accept-no-choice.png', async (p) => {
    await p.goto(BASE + M + '/accept-certificate?orgId=' + HERO); await settle(p)
    await p.getByRole('button', { name: 'Continue' }).first().click()
    await settle(p); await assertText(p, 'Select yes or no'); await shoot(p, '06-err-accept-no-choice.png')
  }],
  ['07-banner-accepted.png', async (p) => {
    await p.goto(BASE + M + '/accept-certificate?orgId=' + HERO); await settle(p)
    await p.getByLabel('Yes', { exact: true }).check()
    await p.getByRole('button', { name: 'Continue' }).first().click()
    await settle(p); await assertText(p, 'Certificate accepted'); await shoot(p, '07-banner-accepted.png')
  }],

  // ---- Cancelling ----
  ['08-cancel-reason.png', async (p) => {
    await p.goto(BASE + M + '/cancel-certificate?orgId=' + HERO); await settle(p)
    await assertText(p, 'Why are you cancelling'); await shoot(p, '08-cancel-reason.png')
  }],
  ['09-err-cancel-no-reason.png', async (p) => {
    await p.goto(BASE + M + '/cancel-certificate?orgId=' + HERO); await settle(p)
    await p.getByRole('button', { name: 'Continue' }).first().click()
    await settle(p); await assertText(p, 'Select why you are cancelling this certificate'); await shoot(p, '09-err-cancel-no-reason.png')
  }],
  ['10-cancel-check.png', async (p) => {
    await p.goto(BASE + M + '/cancel-certificate?orgId=' + HERO); await settle(p)
    await p.locator('input[name="cancel-reason"]').first().check()
    await p.getByRole('button', { name: 'Continue' }).first().click()
    await settle(p); await assertText(p, 'Confirm and send cancellation email'); await shoot(p, '10-cancel-check.png')
  }],
  ['11-cancel-email-preview.png', async (p) => {
    await p.goto(BASE + M + '/cancel-certificate-email-preview?orgId=' + HERO + '&reason=incorrect-signer'); await settle(p)
    await assertText(p, 'Dear'); await shoot(p, '11-cancel-email-preview.png')
  }],
  ['12-banner-cancelled.png', async (p) => {
    await p.goto(BASE + M + '/cancel-certificate?orgId=' + HERO); await settle(p)
    await p.locator('input[name="cancel-reason"]').first().check()
    await p.getByRole('button', { name: 'Continue' }).first().click()
    await settle(p)
    await p.getByRole('button', { name: 'Confirm and send' }).first().click()
    await settle(p); await assertText(p, 'Certificate cancelled'); await shoot(p, '12-banner-cancelled.png')
  }],

  // ---- Empty states (a whole list, tab or section is empty) ----
  ['13-empty-pending.png', async (p) => {
    await p.goto(BASE + M + '/certificates?showEmpty=pending#pending'); await settle(p)
    await clickTab(p, 'pending'); await assertText(p, 'pending submissions'); await shoot(p, '13-empty-pending.png')
  }],
  ['14-empty-accepted.png', async (p) => {
    await p.goto(BASE + M + '/certificates?showEmpty=accepted#accepted'); await settle(p)
    await clickTab(p, 'accepted'); await shoot(p, '14-empty-accepted.png')
  }],
  ['15-empty-not-submitted.png', async (p) => {
    await p.goto(BASE + M + '/certificates?showEmpty=not-submitted#not-submitted'); await settle(p)
    await clickTab(p, 'not-submitted'); await shoot(p, '15-empty-not-submitted.png')
  }],
  ['16-empty-materials.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + EMPTY + '&showEmpty=materials'); await settle(p)
    await assertText(p, 'No data'); await shoot(p, '16-empty-materials.png')
  }],
  ['17-empty-current-year.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + EMPTY + '&showEmpty=submission-history'); await settle(p)
    await assertText(p, 'No data'); await shoot(p, '17-empty-current-year.png')
  }],
  ['18-empty-previous-years.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + EMPTY + '&showEmpty=previous-certificates'); await settle(p)
    await assertText(p, 'No data'); await shoot(p, '18-empty-previous-years.png')
  }],

  // ---- Empty table cells (a single cell has no value) ----
  ['19-cell-previous-years-na.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + PREV_NA); await settle(p)
    await assertText(p, 'Not applicable'); await shoot(p, '19-cell-previous-years-na.png')
  }],
  ['20-cell-current-year-na.png', async (p) => {
    await p.goto(BASE + M + '/certificate-details?orgId=' + HERO); await settle(p)
    await assertText(p, 'Not applicable'); await shoot(p, '20-cell-current-year-na.png')
  }]
]

const only = process.argv[2] ? process.argv[2].split(',') : null
;(async () => {
  const browser = await chromium.launch()
  for (const [file, fn] of screens) {
    if (only && !only.some(t => file.includes(t))) continue
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 })
    try {
      const page = await boot(ctx)
      await fn(page, ctx)
      results.push('  OK   ' + file)
    } catch (e) {
      results.push('  FAIL ' + file + '  — ' + (e.message || e).split('\n')[0])
    } finally {
      await ctx.close()
    }
  }
  await browser.close()
  console.log(results.join('\n'))
  const fails = results.filter(r => r.includes('FAIL')).length
  console.log('\n' + (results.length - fails) + '/' + results.length + ' captured')
  process.exit(fails ? 1 : 0)
})()
