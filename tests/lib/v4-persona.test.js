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
