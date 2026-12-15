// States for the v4 approved people (new applications) audit:
// app/docs/cdp-across-journeys/audits/v4-approved-people-error-and-empty-states.html
// The list is /v4/approved-persons/index; applications are decided on the
// organisation page's new applications view (?view=new). ?persona=basic-user
// moves the list to explorations/, which is expected.
module.exports = (h, add) => {
const { ROOT, go, textIn, cont, errorLocs, emptyIn } = h
const B = '/v4/approved-persons'
const list = (tab, extra = '') => `${B}/index?tab=${tab}${extra}`
const org = (id, extra = '') => `/v4/manage-organisation/organisation-details?id=${id}&view=new${extra}`
const panel = p => p.locator('.govuk-tabs__panel').first()
const assignBtn = p => panel(p).locator('button.govuk-button:not(.govuk-button--secondary)').filter({ hasText: /^\s*Assign\s/ }).first()
const toMeBtn = p => panel(p).locator('button[formaction$="assign-to-me"]').first()
const unassignBtn = p => panel(p).locator('button').filter({ hasText: /Unassign/ }).first()
const boxes = p => panel(p).locator('input[name="selected-orgs"]')
const tick = async (p, n) => { const c = n === 'all' ? await boxes(p).count() : n; for (let i = 0; i < c; i++) await boxes(p).nth(i).check() }
const tickedValues = async (p) => panel(p).locator('input[name="selected-orgs"]:checked').evaluateAll(els => els.map(e => e.value))
const tickValues = async (p, vals) => { for (const v of vals) await panel(p).locator(`input[name="selected-orgs"][value="${v}"]`).check() }
const summary = p => p.locator('.govuk-error-summary__list').first()
// The first unassigned application: its id (app-…) and its organisation ID.
const firstApp = async (p, n = 0) => {
  await go(p, list('unassigned'))
  const box = boxes(p).nth(n)
  const id = await box.getAttribute('value')
  const href = await box.locator('xpath=ancestor::tr').locator('a[href*="organisation-details"]').getAttribute('href')
  return { id, orgId: new URL(href, ROOT).searchParams.get('id') }
}
// The same application, held by the signed-in admin user.
const heldApp = async (p) => { const a = await firstApp(p); await go(p, `${B}/assign-case-to-me?id=${a.id}`); return a }
const search = async (p, term) => {
  await go(p, list('unassigned')); await p.locator('#ap-search').fill(term)
  await p.locator('.v4-search-panel').getByRole('button', { name: 'Search' }).click()
}

// ── Forms and decisions ──
add('accept-no-choice', async (p) => {
  const a = await heldApp(p); await go(p, `${B}/accept-application?id=${a.id}`); await cont(p).click()
  return { hl: errorLocs(p), text: summary(p) }
})
add('reject-no-reason', async (p) => {
  const a = await heldApp(p); await go(p, `${B}/reject-application?id=${a.id}`); await cont(p).click()
  return { hl: errorLocs(p), text: summary(p) }
})
add('reject-other-empty', async (p) => {
  const a = await heldApp(p); await go(p, `${B}/reject-application?id=${a.id}`)
  await p.locator('input[name="rejection-reason"][value="other"]').check(); await cont(p).click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('#rejection-reason-other').locator('xpath=ancestor::div[contains(@class,"govuk-form-group")][1]')], text: summary(p) }
})
add('transfer-no-regulator', async (p) => {
  const a = await heldApp(p); await go(p, `${B}/transfer-organisation?id=${a.id}`); await cont(p).click()
  return { hl: errorLocs(p), text: summary(p) }
})
add('transfer-no-reason', async (p) => {
  const a = await heldApp(p); await go(p, `${B}/transfer-organisation?id=${a.id}`)
  await p.locator('input[name="transfer-regulator"][value="sepa"]').check(); await cont(p).click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('#transfer-reason-sepa').locator('xpath=ancestor::div[contains(@class,"govuk-form-group")][1]')], text: summary(p) }
})
add('search-empty', async (p) => { await search(p, ''); return { hl: errorLocs(p), text: summary(p) } })
add('search-too-short', async (p) => { await search(p, 'ab'); return { hl: errorLocs(p), text: summary(p) } })
add('note-empty', async (p) => {
  const a = await firstApp(p); await go(p, org(a.orgId))
  await p.locator('main').getByRole('button', { name: 'Add note' }).click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('main .govuk-form-group--error').first()], text: summary(p) }
})
add('decision-refused', async (p) => {
  // Accept opened by its address on an application nobody holds.
  const a = await firstApp(p); await go(p, `${B}/accept-application?id=${a.id}`)
  return { hl: [p.locator('.govuk-error-summary').first()], text: h.errorText(p) }
})

// ── Assigning from the list ──
const listErr = p => ({ hl: [p.locator('.govuk-error-summary').first(), p.locator('main .govuk-form-group--error, main .govuk-error-message').first()], text: summary(p) })
const takeAllToMe = async (p, n) => { await go(p, list('unassigned')); await tick(p, n); await toMeBtn(p).click() }
add('assign-none', async (p) => { await go(p, list('unassigned')); await assignBtn(p).click(); return listErr(p) })
add('assign-to-me-none', async (p) => { await go(p, list('unassigned')); await toMeBtn(p).click(); return listErr(p) })
add('unassign-none', async (p) => { await takeAllToMe(p, 2); await go(p, list('mine')); await unassignBtn(p).click(); return listErr(p) })
// Stale list: tick in tab 1, change the same cases in tab 2, then act in tab 1.
const stale = (n, action, change) => async (p, ctx) => {
  let tab = 'unassigned'
  if (action === 'unassign') { await takeAllToMe(p, n); tab = 'mine' }
  await go(p, list(tab)); await tick(p, n); const vals = await tickedValues(p)
  const q = await ctx.newPage(); await go(q, list(tab)); await tickValues(q, vals); await change(q, vals); await q.close()
  await (action === 'assign' ? assignBtn(p) : action === 'to-me' ? toMeBtn(p) : unassignBtn(p)).click()
  return listErr(p)
}
const takeToMe = async (q) => { await toMeBtn(q).click() }
const unassign = async (q) => { await unassignBtn(q).click() }
const giveToOther = async (q, vals) => {
  await assignBtn(q).click()
  await counts(q).nth(1).fill(String(vals.length)); await cont(q).click()
  await q.locator('main').getByRole('button', { name: 'Confirm' }).click()
}
add('assign-stale-one', stale(1, 'assign', takeToMe))
add('assign-stale-many', stale(2, 'assign', takeToMe))
add('to-me-already-mine-one', stale(1, 'to-me', takeToMe))
add('to-me-already-mine-many', stale(2, 'to-me', takeToMe))
add('to-me-held-by-other', stale(1, 'to-me', giveToOther))
add('unassign-stale-one', stale(1, 'unassign', unassign))
add('unassign-stale-many', stale(2, 'unassign', unassign))

// ── Assign applications pages ──
const counts = p => p.locator('main input[name^="count-"]')
const toDistribute = async (p, n = 1) => { await go(p, list('unassigned')); await tick(p, n); await assignBtn(p).click() }
add('distribute-none', async (p) => { await toDistribute(p); await cont(p).click(); return { hl: errorLocs(p), text: summary(p) } })
add('distribute-not-whole', async (p) => { await toDistribute(p); await counts(p).nth(1).fill('2.5'); await cont(p).click(); return { hl: errorLocs(p), text: summary(p) } })
add('distribute-too-many', async (p) => { await toDistribute(p); await counts(p).nth(1).fill('3'); await cont(p).click(); return { hl: errorLocs(p), text: summary(p) } })
add('distribute-stale', async (p, ctx) => {
  await go(p, list('unassigned')); await tick(p, 2); const vals = await tickedValues(p); await assignBtn(p).click()
  await counts(p).nth(1).fill('2'); await cont(p).click()
  // Someone takes one of them without opening the list (opening it clears the selection).
  await ctx.request.post(ROOT + B + '/assign-to-me', { form: { 'selected-orgs': vals[0], tab: 'unassigned' }, maxRedirects: 0 })
  await p.locator('main').getByRole('button', { name: 'Confirm' }).click()
  return { hl: [p.locator('.govuk-error-summary').first()], text: summary(p) }
})
add('people-search-error', async (p) => {
  await toDistribute(p); await p.locator('#people-search-input').fill(''); await p.locator('[data-people-search] button').first().click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('[data-people-search]')], text: summary(p) }
})

// ── Who can act on the application (organisation page) ──
const inset = p => p.locator('main .govuk-inset-text').filter({ hasText: /Placeholder text|is unassigned/ }).first()
// The Assigned to row too: both insets are placeholders, so the row shows who holds it.
const holderRow = p => p.locator('main .govuk-summary-list__row').filter({ hasText: 'Assigned to' }).first()
add('holder-admin-unassigned', async (p) => { const a = await firstApp(p); await go(p, org(a.orgId)); return { hl: [holderRow(p), inset(p)], text: inset(p) } })
add('holder-admin-other', async (p) => {
  const a = await firstApp(p); await toDistribute(p, 1)
  await counts(p).nth(1).fill('1'); await cont(p).click(); await p.locator('main').getByRole('button', { name: 'Confirm' }).click()
  await go(p, org(a.orgId)); return { hl: [holderRow(p), inset(p)], text: inset(p) }
})

// ── Empty states ──
add('unassigned-empty', async (p) => { await takeAllToMe(p, 'all'); await go(p, list('unassigned')); return emptyIn(p, 'No unassigned applications.') })
add('mine-empty', async (p) => { await go(p, list('mine')); return emptyIn(p, 'You have no applications assigned to you.') })
add('team-empty', async (p) => { await go(p, list('team')); return emptyIn(p, 'No applications assigned to the team.') })
add('to-action-empty', async (p) => { await go(p, list('to-action', '&persona=basic-user')); return emptyIn(p, 'You have no applications to action.') })
add('search-no-results', async (p) => {
  await search(p, 'zzzz')
  const t = textIn(p, 'Check the spelling'); return { hl: [t.locator('xpath=..')], text: t }
})
add('search-results-na', async (p) => {
  await search(p, 'LIMITED')
  const t = p.locator('main [data-results] td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t }
})
add('completed-actioned-by-na', async (p) => {
  await go(p, list('completed'))
  const t = panel(p).locator('td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t }
})
add('people-search-none', async (p) => {
  await toDistribute(p); await p.locator('#people-search-input').fill('zzzz')
  const t = p.locator('[data-people-search-empty]'); return { hl: [p.locator('[data-people-search]')], text: t }
})
add('distribute-nothing-to-distribute', async (p) => {
  await takeAllToMe(p, 'all'); await go(p, `${B}/distribute-settings`); return emptyIn(p, 'There are no unassigned')
})
add('distribute-review-nothing', async (p) => { await go(p, `${B}/distribute-review`); const t = textIn(p, 'Nothing to assign yet'); return { hl: [t], text: t } })
add('org-ch-not-applicable', async (p) => {
  const a = await firstApp(p); await go(p, org(a.orgId))
  const row = p.locator('main .govuk-summary-list__row').filter({ hasText: 'Companies House number' }).first(); return { hl: [row], text: row.locator('dd').first() }
})

}
