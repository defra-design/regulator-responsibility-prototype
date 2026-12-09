// The first release's all-users persona is the admin user under another name,
// and a CSoC /admin-user/ path does not switch it back (user, 9 Dec 2026).
const layer = require('../../app/lib/v4/allocation-layer')

test('all-users acts as the admin user and survives a CSoC admin-user path', () => {
  const mw = layer.personaMiddleware('/v4')
  const req = { session: { data: {} }, query: { persona: 'all-users' }, path: '/regulator-index' }
  const res = { locals: {} }
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'all-users', pathPersona: 'admin-user', isAdmin: true })
  expect(req.session.data.currentUser.id).toBe(layer.PERSONAS['admin-user'].id)

  Object.assign(req, { query: {}, path: '/certificates-of-compliance/admin-user/certificates' })
  mw(req, res, () => {})
  expect(res.locals.a21.persona).toBe('all-users')

  Object.assign(req, { path: '/certificates-of-compliance/basic-user/certificates' })
  mw(req, res, () => {})
  expect(res.locals.a21).toMatchObject({ persona: 'basic-user', isAdmin: false })
})
