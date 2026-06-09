/*
 * Capture every TEAM-LEAD allocation state (assign / unassign / bulk-assign +
 * all error and success states) as full-page PNGs. Allocation only — no
 * accept/cancel. Each scenario runs in a FRESH browser context (new session →
 * default seeded allocations). Run from repo root so playwright resolves:
 *   NODE_PATH=./node_modules node /tmp/capture-team-lead-allocation.js
 */
const path = require('path')
const fs = require('fs')
const os = require('os')
const { chromium } = require('playwright')

const BASE = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const TL = '/v3/certificates-of-compliance/allocation/team-lead'
const ALLOC = '/v3/certificates-of-compliance/allocation'
const UNASSIGN_ACTION = TL + '/unassign'
const ASSIGN_ME_ACTION = TL + '/assign-to-me'
const OUT = path.join(os.homedir(), 'Downloads', 'team-lead-allocation-2026-06-09')
const VIEWPORT = { width: 1280, height: 900 }
const SCALE = 2

fs.mkdirSync(OUT, { recursive: true })
const results = []
function ok (n) { results.push('  ✓ ' + n) }
function bad (n, why) { results.push('  ✗ ' + n + '  (' + why + ')') }

async function shot (page, name) {
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true })
}

// Warm up: apply the team-lead persona + seed the default allocation map.
async function warm (page) {
  await page.goto(BASE + TL + '/certificates', { waitUntil: 'load', timeout: 20000 })
  await page.waitForTimeout(400)
}

// Read the pending panel: { unassigned:[orgId], assigned:[{orgId,name}] } —
// reads ALL rows (incl. paginated/hidden ones) since we only need ids/text.
async function scanPending (page) {
  return page.evaluate(() => {
    const panel = document.querySelector('#pending')
    const out = { unassigned: [], assigned: [] }
    if (!panel) return out
    panel.querySelectorAll('tbody tr').forEach(function (r) {
      const cb = r.querySelector('input[name="selected-orgs"]')
      if (!cb) return
      const cells = r.querySelectorAll('td')
      const txt = cells[cells.length - 1].textContent.trim()
      if (/Unassigned/i.test(txt)) out.unassigned.push(cb.value)
      else out.assigned.push({ orgId: cb.value, name: txt })
    })
    return out
  })
}

// Run an action that triggers a navigation and wait for that navigation
// (set up the wait BEFORE the trigger so we don't race the in-flight load).
async function withNav (page, fn) {
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
    fn()
  ])
  await page.waitForTimeout(300)
}

// Tick the given checkboxes (by value) in the wrapping form, point the form at
// `action`, and submit — bypasses pagination visibility issues entirely.
async function submitForm (page, orgIds, action) {
  await withNav(page, function () {
    return page.evaluate(function (args) {
      var form = document.querySelector('form[action="' + args.unassign + '"]')
      args.orgIds.forEach(function (id) {
        var cb = form.querySelector('input[name="selected-orgs"][value="' + id + '"]')
        if (cb) cb.checked = true
      })
      form.setAttribute('action', args.action)
      form.submit()
    }, { orgIds: orgIds, action: action, unassign: UNASSIGN_ACTION })
  })
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const newCtx = () => browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE })

  try {
    // 1. Clean pending list ------------------------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage()
      await warm(page); await shot(page, '01-list-pending'); ok('01-list-pending'); await ctx.close() }

    // 2. Assign to me — error: nothing selected ----------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage()
      await warm(page); await submitForm(page, [], ASSIGN_ME_ACTION)
      await shot(page, '02-assign-to-me--error-empty'); ok('02-assign-to-me--error-empty'); await ctx.close() }

    // 3. Assign to me — success (2 unassigned rows) ------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      const s = await scanPending(page)
      if (s.unassigned.length >= 2) {
        await submitForm(page, [s.unassigned[0], s.unassigned[1]], ASSIGN_ME_ACTION)
        await shot(page, '03-assign-to-me--success'); ok('03-assign-to-me--success')
      } else bad('03-assign-to-me--success', 'fewer than 2 unassigned rows')
      await ctx.close() }

    // 4. Assign to me — error: already assigned to another caseworker ------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      const s = await scanPending(page)
      if (s.assigned.length >= 1) {
        await submitForm(page, [s.assigned[0].orgId], ASSIGN_ME_ACTION)
        await shot(page, '04-assign-to-me--error-already-other')
        ok('04-assign-to-me--error-already-other (' + s.assigned[0].name + ')')
      } else bad('04-assign-to-me--error-already-other', 'no assigned-to-caseworker rows')
      await ctx.close() }

    // 5. Assign to me — error: already assigned to self --------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      const s = await scanPending(page)
      if (s.unassigned.length >= 1) {
        const org = s.unassigned[0]
        await submitForm(page, [org], ASSIGN_ME_ACTION)   // assign to me
        await warm(page)                                   // reload, clears banner
        await submitForm(page, [org], ASSIGN_ME_ACTION)   // -> already-assigned self
        await shot(page, '05-assign-to-me--error-already-self')
        ok('05-assign-to-me--error-already-self (org ' + org + ')')
      } else bad('05-assign-to-me--error-already-self', 'no unassigned rows')
      await ctx.close() }

    // 6. Unassign — error: nothing selected --------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage()
      await warm(page); await submitForm(page, [], UNASSIGN_ACTION)
      await shot(page, '06-unassign--error-empty'); ok('06-unassign--error-empty'); await ctx.close() }

    // 7. Unassign — success (a row assigned to a caseworker) ---------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      const s = await scanPending(page)
      if (s.assigned.length >= 1) {
        await submitForm(page, [s.assigned[0].orgId], UNASSIGN_ACTION)
        await shot(page, '07-unassign--success'); ok('07-unassign--success (' + s.assigned[0].name + ')')
      } else bad('07-unassign--success', 'no assigned rows')
      await ctx.close() }

    // 8. Unassign — error: already unassigned ------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      const s = await scanPending(page)
      if (s.unassigned.length >= 1) {
        await submitForm(page, [s.unassigned[0]], UNASSIGN_ACTION)
        await shot(page, '08-unassign--error-already-unassigned'); ok('08-unassign--error-already-unassigned')
      } else bad('08-unassign--error-already-unassigned', 'no unassigned rows')
      await ctx.close() }

    // 9. Distribute settings — pending pool --------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/distribute-settings?status=pending', { waitUntil: 'load' })
      await shot(page, '09-distribute-settings--pending'); ok('09-distribute-settings--pending'); await ctx.close() }

    // 10. Distribute settings — not-submitted pool -------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/distribute-settings?status=not-submitted', { waitUntil: 'load' })
      await shot(page, '10-distribute-settings--not-submitted'); ok('10-distribute-settings--not-submitted'); await ctx.close() }

    // 11 + 12. Distribute review (valid) then confirm -> success -----------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/distribute-settings?status=pending', { waitUntil: 'load' })
      const inputs = page.locator('input[data-m3-count-input]')
      const n = await inputs.count()
      if (n >= 2) { await inputs.nth(0).fill('3'); await inputs.nth(1).fill('2') }
      else if (n === 1) await inputs.nth(0).fill('4')
      await withNav(page, function () { return page.getByRole('button', { name: 'Continue' }).click() })
      await shot(page, '11-distribute-review--valid'); ok('11-distribute-review--valid')
      await withNav(page, function () { return page.getByRole('button', { name: /Confirm|Assign|Continue/ }).first().click() })
      await shot(page, '12-distribute--success'); ok('12-distribute--success'); await ctx.close() }

    // 13. Distribute review — nothing to assign (all 0) --------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/distribute-settings?status=pending', { waitUntil: 'load' })
      await withNav(page, function () { return page.getByRole('button', { name: 'Continue' }).click() })
      await shot(page, '13-distribute-review--nothing-to-assign'); ok('13-distribute-review--nothing-to-assign'); await ctx.close() }

    // 14. Assign-to-caseworker page ----------------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/assign', { waitUntil: 'load' })
      await shot(page, '14-assign-page'); ok('14-assign-page'); await ctx.close() }

    // 15. Assign-to-caseworker — success -----------------------------------
    { const ctx = await newCtx(); const page = await ctx.newPage(); await warm(page)
      await page.goto(BASE + ALLOC + '/assign', { waitUntil: 'load' })
      const probe = await page.evaluate(function () {
        var sel = document.querySelector('select[name="m3-assign-to"]')
        var boxes = document.querySelectorAll('input[name="m3-selected-orgs"]')
        if (!sel || !boxes.length) return { okk: false, boxes: boxes.length }
        var opt = Array.prototype.find.call(sel.options, function (o) { return o.value })
        return { okk: !!opt, boxes: boxes.length }
      })
      if (probe.okk) {
        await withNav(page, function () {
          return page.evaluate(function () {
            var sel = document.querySelector('select[name="m3-assign-to"]')
            var boxes = document.querySelectorAll('input[name="m3-selected-orgs"]')
            var opt = Array.prototype.find.call(sel.options, function (o) { return o.value })
            sel.value = opt.value
            boxes[0].checked = true
            if (boxes[1]) boxes[1].checked = true
            sel.form.submit()
          })
        })
        await shot(page, '15-assign-page--success'); ok('15-assign-page--success')
      } else bad('15-assign-page--success', 'no caseworker options or no cases (boxes=' + probe.boxes + ')')
      await ctx.close() }
  } catch (err) {
    console.error('FATAL:', err.message)
  } finally {
    await browser.close()
  }
  console.log('\n=== team-lead allocation captures -> ' + OUT + ' ===')
  console.log(results.join('\n'))
})()
