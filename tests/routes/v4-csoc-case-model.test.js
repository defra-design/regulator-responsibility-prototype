// The all users CSoC pages follow the case management backend: a case that is
// not there or is another nation's is not found (D3), a user with no nation
// opens nothing (D4), a bulk assign acts on the free cases and reports the rest
// (R06), and a note stops at 4,000 characters (R14). The exploration's admin
// user keeps its old behaviour (briefs/2026-11-26-case-management-model.md).
const express = require(require.resolve('express', { paths: [require.resolve('govuk-prototype-kit')] }))
const path = require('path')
const csoc = require('../../app/routes/v4/certificates-of-compliance')
const allocationLayer = require('../../app/lib/v4/allocation-layer')
const raw = require('../../app/lib/data/current-shape').raw.certificates

const certs = raw.certificates
const caseOf = orgId => certs[orgId].case || {}
const english = Object.keys(certs).filter(id => caseOf(id).nation === 'ENGLAND')
const pending = english.filter(id => caseOf(id).stateId === 'SUBMITTED')
const cancelled = english.find(id => caseOf(id).stateId === 'CANCELLED')
const welsh = Object.keys(certs).find(id => caseOf(id).nation === 'WALES' && caseOf(id).id)

let server, base, data

beforeAll(done => {
  const app = express()
  // Renders nothing: the view's name is the body, so a test can see which page.
  app.engine('njk', (file, opts, cb) => cb(null, path.relative(path.join(__dirname, '../../app/views'), file)))
  app.set('view engine', 'njk')
  app.set('views', path.join(__dirname, '../../app/views'))
  app.use(express.urlencoded({ extended: true }))
  app.use((req, res, next) => { req.session = { data }; next() })
  app.use('/v4', allocationLayer.personaMiddleware('/v4'))
  const router = express.Router()
  const mount = (routeRoot, admin) => csoc.createCsocAllocation({
    routeRoot,
    viewRoot: '/certificates-of-compliance',
    admin,
    keyPrefix: 'test-',
    statusOverridesKey: 'test-overrides',
    routeFilter: p => new RegExp('^' + routeRoot + '/(' + admin + '|distribute-settings|distribute-review)(/|$)').test(p)
  }).register(router)
  mount('/certificates-of-compliance', 'all-users')
  mount('/explorations/certificates-of-compliance', 'admin-user')
  app.use('/v4', router)
  server = app.listen(0, () => { base = 'http://localhost:' + server.address().port + '/v4'; done() })
})
afterAll(() => new Promise(resolve => { server.closeAllConnections(); server.close(() => resolve()) }))
beforeEach(() => { data = {} })

const ALL = '/certificates-of-compliance/all-users'
const get = url => fetch(base + url, { redirect: 'manual' })
const post = (url, fields) => fetch(base + url, {
  method: 'POST',
  redirect: 'manual',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(fields).toString()
})

describe('not found (D3)', () => {
  test.each([
    ['an unknown case id', 'NOPE'],
    ["another nation's case", () => caseOf(welsh).id]
  ])('%s gives the not-found page on details, accept and cancel', async (label, id) => {
    const caseId = typeof id === 'function' ? id() : id
    for (const page of ['certificate-details', 'accept-certificate', 'cancel-certificate']) {
      const res = await get(ALL + '/' + page + '?caseId=' + caseId)
      expect([page, res.status, await res.text()]).toEqual([page, 404, 'v4/not-found.njk'])
    }
  })

  test('a note on an unknown case saves nothing', async () => {
    const res = await post(ALL + '/add-comment', [['caseId', 'NOPE'], ['comment-text', 'A note']])
    expect(res.status).toBe(404)
    expect(data['test-case-comments']).toBeUndefined()
  })

  test("an old orgId address redirects for an own-nation case, not for another nation's", async () => {
    expect((await get(ALL + '/certificate-details?orgId=' + pending[0])).status).toBe(301)
    const res = await get(ALL + '/certificate-details?orgId=' + welsh)
    expect([res.status, await res.text()]).toEqual([404, 'v4/not-found.njk'])
  })

  test('the exploration still sends an unknown case to the list', async () => {
    const res = await get('/explorations/certificates-of-compliance/admin-user/certificate-details?orgId=NOPE')
    expect(res.status).toBe(302)
  })
})

describe('no nation (D4)', () => {
  test('opens no list, details or assignment', async () => {
    expect((await get(ALL + '/certificates?persona=no-nation')).status).toBe(403)
    expect((await get(ALL + '/certificate-details?caseId=' + caseOf(pending[0]).id)).status).toBe(403)
    expect((await post(ALL + '/assign-to-me', [['selected-orgs', caseOf(pending[0]).id]])).status).toBe(403)
    expect(data['test-allocations'] && data['test-allocations'][pending[0]]).toBeFalsy()
  })

  test('choosing the all users persona again opens the list', async () => {
    await get(ALL + '/certificates?persona=no-nation')
    expect((await get(ALL + '/certificates?persona=all-users')).status).toBe(200)
  })

  test('the exploration is not affected', async () => {
    expect((await get('/explorations/certificates-of-compliance/admin-user/certificates?persona=no-nation')).status).toBe(200)
  })
})

describe('assign to me partly succeeds (R06)', () => {
  // An Accepted case can still be taken, to cancel it (interim); a Cancelled one cannot.
  test('assigns the free case and reports the held, cancelled and unknown ones', async () => {
    await get(ALL + '/certificates')
    const bag = data['test-allocations']
    const free = pending.find(id => !bag[id])
    const held = pending.find(id => bag[id] && bag[id] !== data.currentUser.id)
    const heldBy = bag[held]
    await post(ALL + '/assign-to-me', [
      ['selected-orgs', '_unchecked'],
      ['selected-orgs', caseOf(free).id],
      ['selected-orgs', caseOf(held).id],
      ['selected-orgs', caseOf(cancelled).id],
      ['selected-orgs', 'NOPE'],
      ['tab', 'unassigned']
    ])
    expect(bag[free]).toBe(data.currentUser.id)
    expect(bag[held]).toBe(heldBy)
    expect(data['test-assign-error'].parts.length).toBe(3)
  })

  test('nothing free gives only the error', async () => {
    await get(ALL + '/certificates')
    const before = Object.assign({}, data['test-allocations'])
    await post(ALL + '/assign-to-me', [['selected-orgs', 'NOPE'], ['tab', 'unassigned']])
    expect(data['test-allocations']).toEqual(before)
    expect(data['test-assign-error']).toBeTruthy()
    expect(data['test-allocation-success']).toBeFalsy()
  })
})

describe('a note stops at 4,000 characters (R14)', () => {
  const note = text => post(ALL + '/add-comment', [['caseId', caseOf(pending[0]).id], ['comment-text', text]])
  const saved = () => ((data['test-case-comments'] || {})[pending[0]] || []).length

  test('4,001 is refused and the text kept for the field', async () => {
    await note('a'.repeat(4001))
    expect(saved()).toBe(0)
    expect(data['test-comment-error']).toBe('tooLong')
    expect(data['test-comment-text']).toHaveLength(4001)
  })

  test('4,000 saves, counting a line break once and leaving out the spaces around it', async () => {
    await note('  ' + Array(5).fill('a'.repeat(799)).join('\r\n') + 'a  ')
    expect(saved()).toBe(1)
    expect(data['test-comment-error']).toBeUndefined()
  })

  test('the exploration has no limit', async () => {
    await post('/explorations/certificates-of-compliance/admin-user/add-comment', [['orgId', pending[0]], ['comment-text', 'a'.repeat(4001)]])
    expect(saved()).toBe(1)
  })
})
