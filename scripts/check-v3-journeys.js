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
  expect('Certificates: allocation shows a cancel made in main', /Cancelled/.test(text(r.html)))

  await go('POST', ALLOC + '/accept-certificate', { orgId: y, 'confirm-accept': 'yes' })
  r = await go('GET', MAIN + '/certificate-details?orgId=' + y)
  expect('Certificates: main shows an accept made in allocation', /Accepted by/.test(text(r.html)))
}

;(async () => {
  await certificates()
  console.log(failed ? `\n${failed} check(s) failed` : '\nAll journey checks pass')
  process.exitCode = failed ? 1 : 0
})()
