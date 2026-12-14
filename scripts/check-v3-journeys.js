#!/usr/bin/env node

/**
 * Journey checks for v3: a decision made in one journey must show in every
 * journey that shares it. Page snapshots (scripts/snapshot-v3.js) cannot see
 * this, because each snapshot is a fresh session with no decisions in it.
 *
 * Each check runs in its own session against the running prototype. It posts
 * forms exactly as the pages do, so it changes only that throwaway session.
 *
 * Usage: node scripts/check-v3-journeys.js [--base=http://localhost:3000]
 * Exit code 1 if any check fails.
 */

const BASE = (process.argv.find(a => a.startsWith('--base=')) || '--base=http://localhost:3000').slice(7)

function session () {
  const jar = {}
  return async function go (method, url, body) {
    let target = BASE + url
    let opts = { method, redirect: 'manual', headers: {} }
    if (body) {
      opts.body = new URLSearchParams(body).toString()
      opts.headers['content-type'] = 'application/x-www-form-urlencoded'
    }
    for (let hop = 0; hop < 5; hop++) {
      if (Object.keys(jar).length) opts.headers.cookie = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ')
      // The session is saved to disk after the response; give it a moment so
      // the next request reads what this one wrote.
      await new Promise(resolve => setTimeout(resolve, 400))
      const r = await fetch(target, opts)
      r.headers.getSetCookie().forEach(c => { const kv = c.split(';')[0]; const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1) })
      if (r.status >= 300 && r.status < 400) {
        target = new URL(r.headers.get('location'), target).href
        opts = { method: 'GET', redirect: 'manual', headers: {} }
        continue
      }
      return { status: r.status, html: await r.text() }
    }
  }
}

const text = h => (h.match(/<body[\s\S]*<\/body>/) || [''])[0].replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const tab = (h, label) => { const m = text(h).match(new RegExp(label + ' \\((\\d+)\\)')); return m ? parseInt(m[1], 10) : null }

let failed = 0
function expect (name, ok, detail) {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok || !detail ? '' : '  — ' + detail))
  if (!ok) failed++
}

const MAIN = '/v3/certificates-of-compliance/main'
const ALLOC = '/v3/certificates-of-compliance/allocation/admin-user'
const SCHEMES = ALLOC + '/certificates?producer-type=compliance-scheme&tab=pending'

async function certificates () {
  const go = session()
  let r = await go('GET', SCHEMES)
  // Two pending schemes nobody holds yet, straight from the list.
  const free = [...r.html.matchAll(/name="selected-orgs" id="select-(\d+)-pending"[\s\S]*?<\/tr>/g)]
    .filter(m => /Unassigned/.test(m[0])).map(m => m[1])
  const [x, y] = free
  const assignedBefore = tab(r.html, 'Assigned to me')

  r = await go('POST', ALLOC + '/assign-to-me', { 'selected-orgs': x, 'producer-type': 'compliance-scheme' })
  expect('Certificates: assign to me takes the case', tab(r.html, 'Assigned to me') === assignedBefore + 1)

  await go('POST', MAIN + '/cancel-certificate-confirm', { orgId: x, 'cancel-reason': 'incorrect-signer' })
  r = await go('GET', SCHEMES)
  expect('Certificates: cancelling in main releases the case from allocation', tab(r.html, 'Assigned to me') === assignedBefore,
    'Assigned to me is ' + tab(r.html, 'Assigned to me'))
  r = await go('GET', ALLOC + '/certificate-details?orgId=' + x)
  expect('Certificates: allocation shows a cancel made in main', tagged(r.html, 'Cancelled'))

  await go('POST', ALLOC + '/accept-certificate', { orgId: y, 'confirm-accept': 'yes' })
  r = await go('GET', MAIN + '/certificate-details?orgId=' + y)
  expect('Certificates: main shows an accept made in allocation', /Accepted by/.test(text(r.html)))
}

// The status tag a details page shows for the record.
const tagged = (h, status) => new RegExp('govuk-tag[^"]*"[^>]*>\\s*' + status + '\\s*<').test(h)

const submissions = require('../app/lib/data/current-shape').submissions
const live = submissions.filter(r => r.registrationStatus !== 'Cancelled')

async function packaging () {
  const go = session()
  const [a, b] = live.filter(r => r.packagingStatus === 'Pending' && r.typeLabel === 'Large producer').map(r => r.refNumber)
  const CW = '/v3/caseworking/manage-packaging-data/allocation/admin-user'
  const O2 = '/v3/cdp-migration/packaging-data'

  await go('GET', CW + '/submissions')
  await go('POST', CW + '/accept-submission', { ref: a, 'confirm-accept': 'yes' })
  let r = await go('GET', O2 + '/submission-details?ref=' + a)
  expect('Packaging data: option 2 shows an accept made in caseworking', tagged(r.html, 'Accepted'))

  await go('POST', O2 + '/accept-submission', { ref: b, 'confirm-accept': 'yes' })
  r = await go('GET', CW + '/submission-details?ref=' + b)
  expect('Packaging data: caseworking shows an accept made in option 2', tagged(r.html, 'Accepted'))
}

async function applications () {
  const go = session()
  const pending = []
  live.forEach(rec => (rec.persons || []).forEach(p => { if (p.type === 'Approved person' && p.applicationStatus === 'Pending') pending.push(p.id) }))
  const [a, b] = pending
  const CW = '/v3/caseworking/manage-enrolment/allocation/admin-user'
  const O2 = '/v3/cdp-migration/approved-persons'

  await go('GET', CW + '/applications')
  await go('POST', CW + '/accept-application?id=' + a, { id: a, action: 'accept' })
  let r = await go('GET', O2 + '/application-details?id=' + a)
  expect('Approved people: option 2 shows an accept made in caseworking', tagged(r.html, 'Accepted'))

  await go('POST', O2 + '/application-details', { id: b })
  r = await go('GET', CW + '/application-details?id=' + b)
  expect('Approved people: caseworking shows an accept made in option 2', tagged(r.html, 'Accepted'))
}

async function sharedEverywhere () {
  const go = session()
  // v4 (Option 2.1): a packaging accept shows in v3 caseworking.
  const ref = live.filter(r => r.packagingStatus === 'Pending' && r.typeLabel === 'Large producer').map(r => r.refNumber)[2]
  await go('GET', '/v4/packaging-data/index')
  // Only the person a case is assigned to can action it (brief
  // 2026-12-02-action-only-assigned-cases), so the admin user takes it first,
  // unassigning whoever the seed gave it to.
  await go('POST', '/v4/packaging-data/unassign', { 'selected-orgs': ref, tab: 'team' })
  await go('POST', '/v4/packaging-data/assign-to-me', { 'selected-orgs': ref, tab: 'unassigned' })
  await go('POST', '/v4/packaging-data/accept-submission', { ref: ref, 'confirm-accept': 'yes' })
  let r = await go('GET', '/v3/caseworking/manage-packaging-data/allocation/admin-user/submission-details?ref=' + ref)
  expect('v4: v3 caseworking shows a packaging accept made in v4', tagged(r.html, 'Accepted'))

  // v4: a decided registration someone takes (to cancel it, say) names them on
  // its page, and a decided one nobody holds has no Assigned to row.
  const granted = live.filter(r => r.typeLabel === 'Large producer' && r.registrationStatus === 'Granted')[0].refNumber
  const regPage = '/v4/registration/registration-details?ref=' + encodeURIComponent(granted)
  const before = text((await go('GET', regPage)).html)
  await go('POST', '/v4/registration/assign-to-me', { 'selected-orgs': granted, tab: 'completed' })
  const after = text((await go('GET', regPage)).html)
  // It can still be cancelled, so it offers Assign to me, as a pending one does (user, 14 Dec 2026).
  expect('v4: a granted registration offers Assign to me, then names who holds it',
    /Assigned to Unassigned Assign to me/.test(before) && /Assigned to Rachel Adams/.test(after))

  // Auto-accept: a cancel shows in main.
  const certs = require('../app/lib/data/current-shape').certificates.certificates
  const orgId = Object.values(certs).filter(c => c.reviewStatus === 'Pending' && c.type === 'direct-producer').map(c => c.orgId).sort()[5]
  await go('POST', '/v3/certificates-of-compliance/exploration/auto-accept/cancel-certificate-confirm', { orgId: orgId, 'cancel-reason': 'incorrect-signer' })
  r = await go('GET', MAIN + '/certificate-details?orgId=' + orgId)
  expect('Auto-accept: main shows a cancel made in auto-accept', tagged(r.html, 'Cancelled'))
}

async function registration () {
  const go = session()
  const CW = '/v3/caseworking/manage-registration/allocation/admin-user'
  const O2 = '/v3/cdp-migration/registration'
  // A scheme's large-producer submission, and two direct producers, all pending.
  const schemeRef = live.filter(r => r.typeLabel === 'Compliance scheme')
    .flatMap(r => r.largeProducerSubmissions || []).filter(n => n.registrationStatus === 'Pending').map(n => n.refNumber)[0]
  const direct = live.filter(r => r.typeLabel === 'Large producer' && r.registrationStatus === 'Pending' &&
    live.filter(x => x.orgId === r.orgId).length === 1)
  const [d1, d2] = direct

  await go('GET', CW + '/registrations')
  await go('POST', CW + '/grant-registration', { ref: schemeRef, 'confirm-grant': 'yes' })
  let r = await go('GET', O2 + '/registration-details?ref=' + schemeRef + '&size=large')
  expect('Registration: option 2 shows a scheme grant made in caseworking', tagged(r.html, 'Granted'))

  await go('POST', O2 + '/refuse-registration', { ref: d1.refNumber, 'refuse-reason': 'Journey check' })
  r = await go('GET', CW + '/registration-details?ref=' + d1.refNumber)
  expect('Registration: caseworking shows a refusal made in option 2', tagged(r.html, 'Refused'))

  await go('POST', O2 + '/grant-registration', { ref: d2.refNumber, 'confirm-grant': 'yes' })
  r = await go('GET', '/v3/compliance-checks/registration-details--tabs?orgId=' + d2.orgId)
  expect('Registration: registration details shows a grant made in option 2', tagged(r.html, 'Granted'))
}

async function resubmissions () {
  const go = session()
  const CW = '/v3/caseworking/manage-registration/allocation/admin-user'
  const O2 = '/v3/cdp-migration/registration'
  const original = live.find(r => (r.resubmissions || []).some(x => x.registrationStatus === 'Pending'))
  const resub = original.resubmissions.find(x => x.registrationStatus === 'Pending').refNumber

  let r = await go('GET', O2 + '/registration-details?ref=' + resub)
  expect('Re-submission: opens as its own submission, Pending', tagged(r.html, 'Pending'))

  await go('GET', CW + '/registrations')
  await go('POST', CW + '/grant-registration', { ref: resub, 'confirm-grant': 'yes' })
  r = await go('GET', O2 + '/registration-details?ref=' + resub)
  expect('Re-submission: granting it in caseworking records Accepted, shown in option 2', tagged(r.html, 'Accepted'))
  r = await go('GET', O2 + '/registration-details?ref=' + original.refNumber)
  expect('Re-submission: its original stays Granted and shows the re-submission Accepted',
    tagged(r.html, 'Granted') && tagged(r.html, 'Accepted'))
}

;(async () => {
  await certificates()
  await packaging()
  await applications()
  await sharedEverywhere()
  await registration()
  await resubmissions()
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll journey checks pass')
  process.exitCode = failed ? 1 : 0
})()
