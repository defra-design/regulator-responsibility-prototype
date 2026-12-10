// States for the CDP production (waste-packaging-regulators-fe) error and empty
// states audit: app/docs/cdp-across-journeys/audits/cdp-production-error-and-empty-states.html
// Not the prototype: run the live front end locally on its mock API, one copy
// per setting, and point PROTOTYPE_URL at the plain copy:
//   3210 plain   3211 MOCK_ERROR_STATUS=500   3212 MOCK_ERROR_STATUS=503
//   3213 MAINTENANCE_MODE=true   3214 MOCK_ERROR_STATUS=404
//   3215 MOCK_AUTH_USER=nir   3216 MOCK_ERROR_STATUS=403
// Every copy also needs MOCK_API=true MOCK_AUTH=true.
module.exports = (h, add) => {
const { ROOT, textIn } = h
const port = n => ROOT.replace(/:\d+$/, ':' + n)
// Reject analytics cookies first, so the cookie banner never covers a shot.
const go = async (p, u, base = ROOT) => {
  await p.context().addCookies([{ name: 'cookies_policy', value: '{"essential":true,"usage":false}', url: base }])
  return p.goto(base + u, { waitUntil: 'domcontentloaded' })
}
const submit = p => p.locator('main form button[type="submit"][data-prevent-double-click]').first()
const errorLocs = h.errorLocs
const errorText = h.errorText
const cell = (p, label) => p.locator('main .govuk-summary-list__row').filter({ has: p.locator('.govuk-summary-list__key', { hasText: label }) }).first().locator('.govuk-summary-list__value')
const h1 = p => p.locator('main h1').first()
const page = p => ({ hl: [p.locator('main').first()], text: h1(p) })

const PENDING_DP = '/b1e2c3d4-e5f6-7890-abcd-ef1234567890/certificate/decl-204872'
const PENDING_CS = '/f3a2b1c0-d9e8-47f6-a5b4-c3d2e1f0a9b8/statement/decl-cs-002'

// ── Forms ──
add('search-empty', async (p) => {
  await go(p, '/?type=direct-producers&tab=pending'); await p.locator('#search').fill(''); await p.locator('.moj-search__button').click()
  return { hl: errorLocs(p), text: errorText(p) }
})
add('search-too-short', async (p) => {
  await go(p, '/?type=direct-producers&tab=pending'); await p.locator('#search').fill('ab'); await p.locator('.moj-search__button').click()
  return { hl: errorLocs(p), text: errorText(p) }
})
add('accept-no-choice', async (p) => {
  await go(p, PENDING_DP + '/accept'); await submit(p).click()
  return { hl: errorLocs(p), text: errorText(p) }
})
add('cancel-certificate-no-reason', async (p) => {
  await go(p, PENDING_DP + '/cancel/reason'); await submit(p).click()
  return { hl: errorLocs(p), text: errorText(p) }
})
add('cancel-statement-no-reason', async (p) => {
  await go(p, PENDING_CS + '/cancel/reason'); await submit(p).click()
  return { hl: errorLocs(p), text: errorText(p) }
})

// ── Empty lists (Northern Ireland persona: no compliance schemes) ──
for (const tab of ['pending', 'accepted', 'not-submitted']) {
  add(`list-empty-${tab}`, async (p) => {
    await go(p, `/?type=compliance-schemes&tab=${tab}`, port(3215))
    const t = p.locator('main .govuk-tabs__panel p.govuk-body').first()
    return { hl: [t], text: t }
  })
}
add('search-no-results', async (p) => {
  await go(p, '/?type=direct-producers&tab=pending'); await p.locator('#search').fill('zzzzzz'); await p.locator('.moj-search__button').click()
  const t = textIn(p, 'Check the spelling')
  return { hl: [t], text: t }
})

// ── Detail page empty values ──
const detailEmpty = (id, url, label) => add(id, async (p) => {
  await go(p, url); const c = cell(p, label)
  return { hl: [c.locator('xpath=..')], text: c }
})
detailEmpty('detail-contact-no-data', '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/6a3d04ae8c0a98574648b001?type=direct-producers&tab=accepted', 'Email address')
detailEmpty('detail-company-number-no-data', '/e2f3a4b5-c6d7-8901-bcde-f23456789012?obligationYear=2026&type=direct-producers&tab=not-submitted', 'Company number')
detailEmpty('detail-org-id-no-data', '/c0c1c2c3-c4c5-c6c7-c8c9-cacbcccdcecf?obligationYear=2026&type=direct-producers&tab=not-submitted', 'Organisation ID')
detailEmpty('detail-accepted-by-no-data', '/6d9a1e77-1b3f-4c22-8a41-8f5c1e9d2b34/statement/decl-cs-102?type=compliance-schemes&tab=accepted', 'Accepted by')
detailEmpty('detail-reg43-no-data', '/a9b8c7d6-e5f4-3210-abcd-ef9876543210?obligationYear=2026&type=compliance-schemes&tab=not-submitted', 'Regulation 43')
add('detail-not-submitted-inset', async (p) => {
  await go(p, '/d4e5f6a7-b8c9-0123-defa-456789012345?obligationYear=2026&type=direct-producers&tab=not-submitted')
  const t = p.locator('main .govuk-inset-text').first()
  return { hl: [t], text: t }
})
add('detail-obligations-no-data', async (p) => {
  await go(p, '/f3b4c5d6-e7a8-9012-cdef-123456789abc/certificate/decl-no-obligations?type=direct-producers&tab=pending')
  const t = p.locator('[data-testid="obligations-no-data"]')
  return { hl: [t], text: t }
})
add('detail-material-status-no-data', async (p) => {
  await go(p, PENDING_DP + '?type=direct-producers&tab=pending')
  const tag = p.locator('main tr').filter({ has: p.locator('th, td', { hasText: /^Wood$/ }) }).first().locator('.govuk-tag')
  return { hl: [tag], text: tag }
})
add('detail-no-previous-submissions', async (p) => {
  await go(p, PENDING_DP + '?type=direct-producers&tab=pending')
  const t = textIn(p, 'No previous submissions')
  return { hl: [t], text: t }
})
add('detail-history-reason-na', async (p) => {
  await go(p, '/a1b2c3d4-e5f6-7890-abcd-ef1234567890/certificate/decl-309145?type=direct-producers&tab=accepted')
  const t = p.locator('main td').filter({ hasText: /^Not applicable$/ }).first()
  return { hl: [t], text: t }
})
add('detail-history-by-no-data', async (p) => {
  await go(p, '/923fa611-571c-4948-ab7d-fbb75e75ed65/statement/decl-cs-001?type=compliance-schemes&tab=pending')
  const t = p.locator('main td').filter({ hasText: /^\s*No data\s*$/ }).first()
  return { hl: [t], text: t }
})

// ── List rows and odd addresses ──
add('list-page-out-of-range', async (p) => {
  await go(p, '/?type=direct-producers&tab=pending&page=99')
  const t = p.locator('main .govuk-tabs__panel p.govuk-body').first()
  return { hl: [t, p.locator('main .govuk-tabs__tab[aria-current]').first()], text: t }
})
add('list-row-obligations-no-data', async (p) => {
  await go(p, '/?type=direct-producers&tab=not-submitted')
  const t = p.locator('main tbody td').filter({ hasText: /^\s*No data\s*$/ }).first()
  return { hl: [t], text: t }
})
add('list-row-reg43-no-data', async (p) => {
  await go(p, '/?type=compliance-schemes&tab=not-submitted')
  const t = p.locator('main tbody td').filter({ hasText: /^\s*No data\s*$/ }).first()
  return { hl: [t], text: t }
})
add('list-row-not-met-without-obligations', async (p) => {
  await go(p, '/?type=direct-producers&tab=pending')
  const row = p.locator('main tbody tr').filter({ hasText: 'Sterling Packaging Ltd' }).first()
  const tag = row.locator('.govuk-tag').first()
  return { hl: [tag], text: row }
})
add('detail-unknown-declaration', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/does-not-exist')
  return { hl: [h1(p)], text: h1(p) }
})

// ── Out-of-date actions: the record was already decided ──
const statusRow = p => cell(p, 'Submission status').locator('xpath=..')
add('accept-already-decided', async (p) => {
  await go(p, '/a1b2c3d4-e5f6-7890-abcd-ef1234567890/certificate/decl-309145/accept')
  return { hl: [statusRow(p)], text: statusRow(p) }
})
add('cancel-already-cancelled', async (p) => {
  await go(p, '/a5f1e2d3-c4b5-4697-8899-aabbccddeeff/certificate/decl-dp-cancelled/cancel/reason')
  return { hl: [statusRow(p)], text: statusRow(p) }
})
// Two regulators on the same record: the form was opened before the other decided.
add('accept-post-already-accepted', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/decl-101411/accept')
  await p.locator('main form[method="post"]').first().evaluate(f => { f.action = '/a1b2c3d4-e5f6-7890-abcd-ef1234567890/certificate/decl-309145/accept' })
  await p.locator('#confirm-accept').check(); await submit(p).click(); await p.waitForURL(/decl-309145(?!\/accept)/)
  const b = p.locator('.govuk-notification-banner').first()
  return { hl: [b], text: b }
})
add('cancel-post-already-cancelled', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/decl-101411/cancel/check?reason=producer-request')
  await p.locator('main form[method="post"]').first().evaluate(f => { f.action = '/a5f1e2d3-c4b5-4697-8899-aabbccddeeff/certificate/decl-dp-cancelled/cancel?reason=producer-request' })
  await submit(p).click(); await p.waitForURL(/decl-dp-cancelled(?!\/cancel)/)
  const b = p.locator('.govuk-notification-banner').first()
  return { hl: [b], text: b }
})
add('cancel-check-no-reason', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/decl-101411/cancel/check')
  const f = p.locator('main fieldset').first()
  return { hl: [f], text: p.locator('main h1').first() }
})

// ── Cancellation email preview ──
const preview = p => { const t = p.locator('p').filter({ hasText: /preview is unavailable|could not find/ }).first(); return { hl: [t], text: t } }
add('email-preview-notify-off', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/decl-101411/cancel/email-preview?reason=producer-request'); return preview(p)
})
add('email-preview-no-recipients', async (p) => {
  await go(p, PENDING_DP + '/cancel/email-preview?reason=incorrect-signer'); return preview(p)
})

// ── Cases (CASE_MANAGEMENT_ENABLED=true: 3217 England, 3218 Northern Ireland) ──
const casePanel = p => { const t = p.locator('main .govuk-tabs__panel p.govuk-body').last(); return { hl: [t], text: t } }
add('cases-empty-assigned-to-me', async (p) => { await go(p, '/cases?type=direct-producers&tab=assigned-to-me', port(3218)); return casePanel(p) })
add('cases-empty-assigned-to-team', async (p) => { await go(p, '/cases?type=direct-producers&tab=assigned-to-team', port(3217)); return casePanel(p) })
add('cases-empty-completed', async (p) => { await go(p, '/cases?type=direct-producers&tab=completed', port(3217)); return casePanel(p) })
const assignToMe = p => p.locator('main').getByRole('button', { name: 'Assign to me' }).first()
add('cases-assign-none', async (p) => {
  await go(p, '/cases', port(3217)); await assignToMe(p).click()
  return { hl: [p.locator('.govuk-error-summary').first(), p.locator('#case-selection-error')], text: errorText(p) }
})
// The mock does not save, so a case taken by someone else is set up by changing a ticked box's value.
const assignFails = (id, caseId) => add(id, async (p) => {
  await go(p, '/cases', port(3217))
  const box = p.locator('main input[name="caseIds"]').first()
  await box.check(); await box.evaluate((e, v) => { e.value = v }, caseId)
  await assignToMe(p).click()
  const b = p.locator('.govuk-notification-banner').first()
  return { hl: [b], text: b }
})
assignFails('cases-assign-already-assigned', '01JBR0ASSIGNEDDP02')
assignFails('cases-assign-could-not', 'bogus')
add('cases-detail-unavailable', async (p) => {
  await go(p, '/cases/CSoC/01JBR0UNASSIGNEDDP06', port(3217))
  const t = p.locator('[data-testid="submission-unavailable"]')
  return { hl: [t], text: t }
})
add('cases-detail-unassigned', async (p) => {
  await go(p, '/cases/CSoC/01JBR0UNASSIGNEDDP03', port(3217))
  const c = cell(p, 'Assigned to')
  return { hl: [c.locator('xpath=..')], text: c }
})
add('cases-detail-no-previous', async (p) => {
  await go(p, '/cases/CSoC/01JBR0UNASSIGNEDDP03', port(3217))
  const t = textIn(p, 'No previous submissions')
  return { hl: [t], text: t }
})
add('cases-detail-not-found', async (p) => { await go(p, '/cases/CSoC/nope', port(3217)); return page(p) })

// ── Sign-in and access ──
add('sign-in-failed', async (p) => { await go(p, '/sign-in-failed'); return page(p) })
add('csrf-rejected', async (p) => {
  await go(p, '/497f6eca-6276-4993-bfeb-53cbbbba6f08/certificate/decl-101411/accept')
  await p.locator('main input[name="CSRFToken"]').first().evaluate(e => { e.value = 'expired' })
  await p.locator('#confirm-accept').check(); await submit(p).click(); await p.waitForLoadState('domcontentloaded')
  return page(p)
})

// ── Service error pages ──
add('bad-address-query', async (p) => { await go(p, '/?type=direct-producers&tab=bogus'); return page(p) })
add('page-not-found', async (p) => { await go(p, '/this/page/does/not/exist/at-all'); return page(p) })
// One path segment matches the organisation route, so the backend 404s.
add('unknown-organisation-address', async (p) => { await go(p, '/this-page-does-not-exist'); return page(p) })
add('backend-500', async (p) => { await go(p, '/?type=direct-producers&tab=pending', port(3211)); return page(p) })
add('backend-503', async (p) => { await go(p, '/?type=direct-producers&tab=pending', port(3212)); return page(p) })
add('maintenance', async (p) => { await go(p, '/', port(3213)); return page(p) })
}
