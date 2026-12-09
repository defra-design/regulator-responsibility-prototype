// The first release's all-users persona is the admin user under another name.
// On CSoC pages the address sets the persona: /all-users/ is first release,
// the exploration's /admin-user/ and /basic-user/ the future roles
// (briefs/2026-12-09-v4-csoc-all-users.md).
const layer = require('../../app/lib/v4/allocation-layer')

test('all-users acts as the admin user; a CSoC address sets the persona', () => {
  const mw = layer.personaMiddleware('/v4')
  const req = { session: { data: {} }, query: { persona: 'all-users' }, path: '/regulator-index' }
  const res = { locals: {} }
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'all-users', csocBase: '/v4/certificates-of-compliance/all-users', isAdmin: true })
  expect(req.session.data.currentUser.id).toBe(layer.PERSONAS['admin-user'].id)

  // S1: a basic user session opening first release runs as all-users
  Object.assign(req, { query: {}, path: '/certificates-of-compliance/basic-user/certificates' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'basic-user', isAdmin: false })
  Object.assign(req, { path: '/certificates-of-compliance/all-users/certificates' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'all-users', isAdmin: true })

  // S2: all-users opening the exploration's admin user becomes the admin user
  Object.assign(req, { path: '/explorations/certificates-of-compliance/admin-user/certificates' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'admin-user', csocBase: '/v4/explorations/certificates-of-compliance/admin-user' })

  // Another area's address with admin-user in it does not change the persona
  Object.assign(req, { query: { persona: 'all-users' }, path: '/regulator-index' })
  mw(req, res, () => {})
  Object.assign(req, { query: {}, path: '/registration/admin-user/assign-count' })
  mw(req, res, () => {})
  expect(res.locals.a21.persona).toBe('all-users')
})

// Registration, packaging data and approved people: first release is all-users
// whatever the session held; the exploration names its role
// (briefs/2026-12-09-v4-reg-packaging-all-users.md S1-S3)
test('registration, packaging data and approved people addresses set the persona', () => {
  const mw = layer.personaMiddleware('/v4')
  const req = { session: { data: {} }, query: { persona: 'basic-user' }, path: '/regulator-index' }
  const res = { locals: {} }
  mw(req, res, () => {})
  expect(res.locals.a21.areas.registration).toBe('/v4/explorations/registration/basic-user')

  for (const path of ['/registration/index', '/packaging-data/submission-details', '/approved-persons/index', '/manage-organisation/organisation-details']) {
    req.session.data['a21-persona'] = 'basic-user'
    Object.assign(req, { query: {}, path })
    mw(req, res, () => {})
    expect(res.locals.a21).toMatchObject({ persona: 'all-users', isAdmin: true })
    expect(res.locals.a21.areas['packaging-data']).toBe('/v4/packaging-data')
  }

  Object.assign(req, { path: '/explorations/packaging-data/basic-user/index' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'basic-user', isAdmin: false })
  Object.assign(req, { path: '/explorations/approved-persons/admin-user/index' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'admin-user', isAdmin: true })
})
