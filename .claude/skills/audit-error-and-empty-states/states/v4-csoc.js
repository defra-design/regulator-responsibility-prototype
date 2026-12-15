// States for the v4 certificates and statements of compliance (CSoC) audit:
// app/docs/certificates-of-compliance/audits/v4-csoc-error-and-empty-states.html
// The worked example for this skill. Old admin-user and basic-user addresses
// redirect to all-users and explorations; that is expected.
module.exports = (h, add) => {
const { ROOT, go, textIn, cont, errorLocs, emptyIn } = h
const B = '/v4/certificates-of-compliance'
const list = (persona, type, tab, extra = '') => `${B}/${persona}-user/certificates?producer-type=${type}&tab=${tab}${extra}`
const firstOrg = async (p, persona, type, tab) => {
  await go(p, list(persona, type, tab))
  // Rows link by caseId; returns the link's query, such as caseId=…
  const href = await p.locator('main a[href*="certificate-details?"]').first().getAttribute('href')
  return href.split('?')[1]
}
const panel = p => p.locator('.govuk-tabs__panel').first()
const assignBtn = p => panel(p).locator('button.govuk-button:not(.govuk-button--secondary)').filter({ hasText: /^\s*Assign/ }).first()
const toMeBtn = p => panel(p).locator('button[formaction$="assign-to-me"]').first()
const unassignBtn = p => panel(p).locator('button').filter({ hasText: /Unassign/ }).first()
const tick = async (p, n) => { const boxes = panel(p).locator('input[name="selected-orgs"]'); const c = n === 'all' ? await boxes.count() : n; for (let i = 0; i < c; i++) await boxes.nth(i).check() }
const tickedValues = async (p) => panel(p).locator('input[name="selected-orgs"]:checked').evaluateAll(els => els.map(e => e.value))
const tickValues = async (p, vals) => { for (const v of vals) await panel(p).locator(`input[name="selected-orgs"][value="${v}"]`).check() }


// ── Decision and form errors ──
add('accept-no-choice', async (p) => {
  const org = await firstOrg(p, 'admin', 'direct-producer', 'mine')
  await go(p, `${B}/admin-user/accept-certificate?${org}`); await cont(p).click()
  return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') }
})
add('cancel-certificate-no-reason', async (p) => {
  const org = await firstOrg(p, 'admin', 'direct-producer', 'mine')
  await go(p, `${B}/admin-user/cancel-certificate?${org}`); await cont(p).click()
  return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') }
})
add('cancel-statement-no-reason', async (p) => {
  const org = await firstOrg(p, 'basic', 'compliance-scheme', 'to-action')
  await go(p, `${B}/basic-user/cancel-certificate?${org}`); await cont(p).click()
  return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') }
})
add('search-empty', async (p) => {
  await go(p, list('admin', 'direct-producer', 'unassigned'))
  await p.locator('input[name="mvp-coc-search"]').fill(''); await p.locator('.moj-search__button').first().click()
  return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') }
})
add('search-too-short', async (p) => {
  await go(p, list('admin', 'direct-producer', 'unassigned'))
  await p.locator('input[name="mvp-coc-search"]').fill('ab'); await p.locator('.moj-search__button').first().click()
  return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') }
})
add('note-empty', async (p) => {
  const org = await firstOrg(p, 'admin', 'direct-producer', 'mine')
  await go(p, `${B}/admin-user/certificate-details?${org}&a21-previous-submissions=on`)
  await p.locator('main').getByRole('button', { name: 'Add note' }).click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('main .govuk-form-group--error').first()], text: p.locator('.govuk-error-summary__list') }
})
add('decision-not-saved', async (p) => {
  await go(p, list('admin', 'direct-producer', 'mine', '&v4-save-fails=yes'))
  const org = await firstOrg(p, 'admin', 'direct-producer', 'mine')
  await go(p, `${B}/admin-user/accept-certificate?${org}`)
  await p.locator('main input[type="radio"][value="yes"]').check(); await cont(p).click()
  return { hl: [p.locator('.govuk-error-summary').first()], text: p.locator('.govuk-error-summary__list') }
})
add('decision-refused', async (p) => {
  // A submission held by someone else: the decision is refused and details shows why.
  await go(p, `${B}/admin-user/accept-certificate?orgId=100036`)
  return { hl: [p.locator('.govuk-error-summary').first()], text: h.errorText(p) }
})

// ── Allocation errors on the list ──
const listErr = p => ({ hl: [p.locator('.govuk-error-summary').first(), p.locator('main .govuk-form-group--error, main .govuk-error-message').first()], text: p.locator('.govuk-error-summary__list') })
add('assign-none', async (p) => { await go(p, list('admin', 'compliance-scheme', 'unassigned')); await assignBtn(p).click(); return listErr(p) })
add('assign-to-me-none', async (p) => { await go(p, list('admin', 'compliance-scheme', 'unassigned')); await toMeBtn(p).click(); return listErr(p) })
add('unassign-none', async (p) => { await go(p, list('admin', 'compliance-scheme', 'team')); await unassignBtn(p).click(); return listErr(p) })
// Stale list: tick in tab 1, change the same cases in tab 2, then act in tab 1.
const stale = (n, action, change) => async (p, ctx) => {
  const tab = action === 'unassign' ? 'team' : 'unassigned'
  await go(p, list('admin', 'compliance-scheme', tab)); await tick(p, n); const vals = await tickedValues(p)
  const q = await ctx.newPage(); await go(q, list('admin', 'compliance-scheme', tab)); await tickValues(q, vals); await change(q, vals); await q.close()
  await (action === 'assign' ? assignBtn(p) : action === 'to-me' ? toMeBtn(p) : unassignBtn(p)).click()
  return listErr(p)
}
const takeToMe = async (q) => { await toMeBtn(q).click() }
const unassign = async (q) => { await unassignBtn(q).click() }
const giveToOther = async (q, vals) => {
  await assignBtn(q).click()
  const inputs = q.locator('main input[type="text"], main input[inputmode="numeric"]')
  await inputs.nth(1).fill(String(vals.length)); await q.locator('main').getByRole('button', { name: /Continue/ }).first().click()
  await q.locator('main').getByRole('button').filter({ hasText: /Assign|Confirm/ }).first().click()
}
add('assign-stale-one', stale(1, 'assign', takeToMe))
add('assign-stale-many', stale(2, 'assign', takeToMe))
add('to-me-already-mine-one', stale(1, 'to-me', takeToMe))
add('to-me-already-mine-many', stale(2, 'to-me', takeToMe))
add('to-me-held-by-other', stale(1, 'to-me', giveToOther))
add('unassign-stale-one', stale(1, 'unassign', unassign))
add('unassign-stale-many', stale(2, 'unassign', unassign))

// ── Assign submissions (distribute) page ──
const toDistribute = async (p, n = 1) => { await go(p, list('admin', 'compliance-scheme', 'unassigned')); await tick(p, n); await assignBtn(p).click() }
const counts = p => p.locator('main input[type="text"], main input[inputmode="numeric"]')
add('distribute-none', async (p) => { await toDistribute(p); await cont(p).click(); return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') } })
add('distribute-not-whole', async (p) => { await toDistribute(p); await counts(p).nth(1).fill('2.5'); await cont(p).click(); return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') } })
add('distribute-too-many', async (p) => { await toDistribute(p); await counts(p).nth(1).fill('3'); await cont(p).click(); return { hl: errorLocs(p), text: p.locator('.govuk-error-summary__list') } })
add('distribute-stale', async (p, ctx) => {
  await go(p, list('admin', 'compliance-scheme', 'unassigned')); await tick(p, 2); const vals = await tickedValues(p); await assignBtn(p).click()
  await counts(p).nth(1).fill('2'); await cont(p).click()
  // Someone takes one of them without opening the list (opening it clears the selection).
  await ctx.request.post(ROOT + B + '/all-users/assign-to-me', { form: { 'selected-orgs': vals[0], tab: 'unassigned', 'producer-type': 'compliance-scheme' }, maxRedirects: 0 })
  await p.locator('main').getByRole('button', { name: 'Confirm' }).click()
  return { hl: [p.locator('.govuk-error-summary').first()], text: p.locator('.govuk-error-summary__list') }
})
add('people-search-none', async (p) => {
  await toDistribute(p); await p.locator('#people-search-input').fill('zzzz')
  const t = p.locator('[data-people-search-empty]'); return { hl: [p.locator('[data-people-search]')], text: t }
})
add('people-search-error', async (p) => {
  await toDistribute(p); await p.locator('#people-search-input').fill(''); await p.locator('[data-people-search] button').first().click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('[data-people-search]')], text: p.locator('.govuk-error-summary__list').first() }
})

// ── Empty states ──
add('mine-empty', async (p) => { await go(p, list('admin', 'compliance-scheme', 'mine')); return emptyIn(p, 'You have no submissions assigned to you.') })
add('unassigned-empty', async (p) => {
  await go(p, list('admin', 'compliance-scheme', 'unassigned')); await tick(p, 'all'); await toMeBtn(p).click()
  await go(p, list('admin', 'compliance-scheme', 'unassigned')); return emptyIn(p, 'No unassigned submissions.')
})
add('team-empty', async (p) => {
  await go(p, list('admin', 'compliance-scheme', 'team')); await tick(p, 'all'); await unassignBtn(p).click()
  await go(p, list('admin', 'compliance-scheme', 'team')); return emptyIn(p, 'No submissions assigned to the team.')
})
add('to-action-empty', async (p) => {
  await go(p, list('admin', 'compliance-scheme', 'team')); await tick(p, 'all'); await unassignBtn(p).click()
  await go(p, list('basic', 'compliance-scheme', 'to-action')); return emptyIn(p, 'You have no submissions to action.')
})
add('completed-empty', async (p) => { await go(p, list('admin', 'compliance-scheme', 'completed')); return emptyIn(p, 'No completed submissions.') })
add('accepted-empty', async (p) => { await go(p, list('admin', 'compliance-scheme', 'accepted', '&a21-cancelled-tab=on')); return emptyIn(p, 'No accepted submissions.') })
add('search-no-results', async (p) => {
  await go(p, list('admin', 'direct-producer', 'unassigned'))
  await p.locator('input[name="mvp-coc-search"]').fill('zzzz'); await p.locator('.moj-search__button').first().click()
  const t = textIn(p, 'Check the spelling'); return { hl: [t.locator('xpath=..')], text: t }
})
add('distribute-nothing-to-distribute', async (p) => {
  await go(p, list('admin', 'compliance-scheme', 'unassigned')); await tick(p, 'all'); await toMeBtn(p).click()
  await go(p, `${B}/distribute-settings?producer-type=compliance-scheme`); return emptyIn(p, 'There are no unassigned')
})
add('distribute-review-nothing', async (p) => { await go(p, `${B}/distribute-review?producer-type=compliance-scheme`); const t = textIn(p, 'Nothing to assign yet'); return { hl: [t], text: t } })
add('list-cell-not-applicable', async (p) => { await go(p, list('admin', 'direct-producer', 'completed')); const t = p.locator('main td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t } })
add('list-cell-no-data', async (p) => { await go(p, list('admin', 'direct-producer', 'unassigned')); const t = p.locator('main td').filter({ hasText: /^\s*No data\s*$/ }).first(); return { hl: [t], text: t } })
add('cancelled-table-no-data', async (p) => { await go(p, list('admin', 'direct-producer', 'cancelled', '&a21-cancelled-tab=on')); const t = p.locator('main td').filter({ hasText: /^\s*No data\s*$/ }).first(); return { hl: [t], text: t } })
const details = (persona, org) => `${B}/${persona}-user/certificate-details?${/=/.test(org) ? org : 'orgId=' + org}`
add('details-no-history', async (p) => { await go(p, details('admin', '106635')); const t = textIn(p, 'No previous submissions'); return { hl: [t], text: t } })
add('details-company-no-data', async (p) => { await go(p, details('admin', '106635')); const row = p.locator('main .govuk-summary-list__row').filter({ hasText: 'Company number' }).first(); return { hl: [row], text: row.locator('dd').first() } })
add('details-history-reason-na', async (p) => { await go(p, details('admin', '100632')); const t = p.locator('main td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t } })
add('details-previous-years-na', async (p) => { await go(p, details('admin', '100105')); const t = p.locator('main td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t } })
add('details-case-notes-no-data', async (p) => { await go(p, details('admin', '106635') + '&a21-previous-submissions=on'); const t = p.locator('main').getByText('No data', { exact: true }).last(); return { hl: [t], text: t } })
add('search-results-na', async (p) => {
  await go(p, list('admin', 'direct-producer', 'completed')); const name = (await p.locator('main a[href*="certificate-details"]').first().innerText()).trim()
  await p.locator('input[name="mvp-coc-search"]').fill(name.slice(0, 12)); await p.locator('.moj-search__button').first().click()
  const t = p.locator('main td').filter({ hasText: /^\s*Not applicable\s*$/ }).first(); return { hl: [t], text: t }
})

// ── Who can act on the case ──
const inset = p => p.locator('main .govuk-inset-text').filter({ hasText: /Placeholder text|is unassigned/ }).first()
add('holder-admin-unassigned', async (p) => { const org = await firstOrg(p, 'admin', 'direct-producer', 'unassigned'); await go(p, details('admin', org)); return { hl: [inset(p)], text: inset(p) } })
add('holder-admin-other', async (p) => { const org = await firstOrg(p, 'admin', 'direct-producer', 'team'); await go(p, details('admin', org)); return { hl: [inset(p)], text: inset(p) } })
add('holder-basic-unassigned', async (p) => { const org = await firstOrg(p, 'admin', 'direct-producer', 'unassigned'); await go(p, details('basic', org)); return { hl: [inset(p)], text: inset(p) } })

}
