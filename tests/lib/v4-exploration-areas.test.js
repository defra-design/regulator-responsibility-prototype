// The layer that serves registration, packaging data and approved people's
// exploration addresses from the first release routes
// (briefs/2026-12-09-v4-reg-packaging-all-users.md)
const { explorationAreas, mapper } = require('../../app/lib/v4/exploration-areas')

const run = (method, url) => {
  const mw = explorationAreas('v4')
  const [path] = url.split('?')
  const req = { method, url, path, originalUrl: '/v4' + url, query: Object.fromEntries(new URL(url, 'http://x').searchParams) }
  const out = {}
  const res = {
    redirect: (...a) => { out.redirect = a },
    render: (view, opts, cb) => cb(null, '<a href="/v4/registration/registration-details?ref=1">x</a><a href="/v4/manage-organisation/organisation-details?id=2">y</a>'),
    send: html => { out.html = html }
  }
  mw(req, res, () => { out.next = true })
  return { req, res, out }
}

test('an exploration address is served by the first release route, links kept in the exploration', () => {
  const { req, res, out } = run('GET', '/explorations/registration/basic-user/index?tab=completed')
  expect(out.next).toBe(true)
  expect(req.url).toBe('/registration/index?tab=completed')
  res.render('v4/registration/index', {})
  expect(out.html).toContain('href="/v4/explorations/registration/basic-user/registration-details?ref=1"')
  // Approved people's details stay all-users
  expect(out.html).toContain('href="/v4/manage-organisation/organisation-details?id=2"')
  res.redirect('/v4/packaging-data/index?tab=mine')
  expect(out.redirect).toEqual(['/v4/explorations/packaging-data/basic-user/index?tab=mine'])
  res.redirect(302, '/v4/approved-persons/index')
  expect(out.redirect).toEqual([302, '/v4/explorations/approved-persons/basic-user/index'])
})

test('?persona= on a first release GET opens the exploration; a POST and other pages are left alone', () => {
  expect(run('GET', '/registration/registration-details?ref=R1&persona=admin-user&size=L').out.redirect)
    .toEqual([301, '/v4/explorations/registration/admin-user/registration-details?ref=R1&size=L'])
  expect(run('POST', '/registration/grant-registration?persona=basic-user').out.next).toBe(true)
  expect(run('GET', '/registration/index?persona=all-users').out.next).toBe(true)
  expect(run('GET', '/regulator-index?persona=basic-user').out.next).toBe(true)
  expect(run('GET', '/manage-organisation/organisation-details?persona=basic-user').out.next).toBe(true)
})

test('only first release links to the three areas are mapped', () => {
  const map = mapper('v4', 'admin-user')
  expect(map('"/v4/packaging-data"')).toBe('"/v4/explorations/packaging-data/admin-user"')
  expect(map('/words/v4/registration/index')).toBe('/words/v4/registration/index')
  expect(map('/v4/explorations/registration/admin-user/index')).toBe('/v4/explorations/registration/admin-user/index')
  expect(map('/v4/registration-guide')).toBe('/v4/registration-guide')
  expect(map('/v4/certificates-of-compliance/all-users/certificates')).toBe('/v4/certificates-of-compliance/all-users/certificates')
})
