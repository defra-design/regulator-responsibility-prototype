// CSoC Iteration 2 is a stable copy of the all users CSoC: assign to self only,
// no previous years, and no feature flags (briefs/2026-12-14-stable-iterations.md).
const express = require(require.resolve('express', { paths: [require.resolve('govuk-prototype-kit')] }))
const fs = require('fs')
const path = require('path')
const csoc = require('../../app/routes/v4/certificates-of-compliance')
const allocationLayer = require('../../app/lib/v4/allocation-layer')
const raw = require('../../app/lib/data/current-shape').raw.certificates

const certs = raw.certificates
const caseOf = orgId => certs[orgId].case || {}
const english = Object.keys(certs).filter(id => caseOf(id).nation === 'ENGLAND')
const pending = english.filter(id => caseOf(id).stateId === 'SUBMITTED')
const VIEWS = path.join(__dirname, '../../app/views')

let server, base, data

beforeAll(done => {
  const app = express()
  // Renders nothing: the view's name is the body, so a test can see which page.
  app.engine('njk', (file, opts, cb) => cb(null, path.relative(VIEWS, file)))
  app.set('view engine', 'njk')
  app.set('views', VIEWS)
  app.use(express.urlencoded({ extended: true }))
  app.use((req, res, next) => { req.session = { data }; next() })
  app.use('/v4', allocationLayer.personaMiddleware('/v4'))
  const router = express.Router()
  const root = '/certificates-of-compliance'
  csoc.createCsocAllocation({
    routeRoot: root, viewRoot: root, admin: 'all-users', keyPrefix: 'test-', statusOverridesKey: 'test-overrides',
    routeFilter: p => /^\/certificates-of-compliance\/(all-users|distribute-settings|distribute-review)(\/|$)/.test(p)
  }).register(router)
  // As cdp-migration.js: after all users, whose root guards it relies on.
  csoc.createCsocAllocation({
    routeRoot: root, viewRoot: root, admin: 'iteration-2', keyPrefix: 'test-', statusOverridesKey: 'test-overrides', stable: true,
    routeFilter: p => /^\/certificates-of-compliance\/iteration-2(\/|$)/.test(p)
  }).register(router)
  app.use('/v4', router)
  server = app.listen(0, () => { base = 'http://localhost:' + server.address().port + '/v4'; done() })
})
afterAll(() => new Promise(resolve => { server.closeAllConnections(); server.close(() => resolve()) }))
beforeEach(() => { data = {} })

const IT2 = '/certificates-of-compliance/iteration-2'
const ALL = '/certificates-of-compliance/all-users'
const get = url => fetch(base + url, { redirect: 'manual' })
const post = (url, fields) => fetch(base + url, {
  method: 'POST',
  redirect: 'manual',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams(fields).toString()
})

describe('own pages', () => {
  test('the list and details render the iteration-2 templates', async () => {
    const list = await get(IT2 + '/certificates')
    expect([list.status, await list.text()]).toEqual([200, 'v4/certificates-of-compliance/iteration-2/certificates.njk'])
    const details = await get(IT2 + '/certificate-details?caseId=' + caseOf(pending[0]).id)
    expect([details.status, await details.text()]).toEqual([200, 'v4/certificates-of-compliance/iteration-2/certificate-details.njk'])
  })

  test('all users still renders its own list', async () => {
    const res = await get(ALL + '/certificates')
    expect(await res.text()).toBe('v4/certificates-of-compliance/all-users/certificates.njk')
  })
})

describe('no assign to others, no producer certificate (Q2)', () => {
  test.each(['assign-count', 'distribute-settings', 'distribute-review', 'producer-certificate'])('GET %s is not found', async page => {
    expect((await get(IT2 + '/' + page)).status).toBe(404)
  })

  test('POST assign-to-basic-user is not found and assigns nothing', async () => {
    await get(IT2 + '/certificates')
    const before = Object.assign({}, data['test-allocations'])
    const res = await post(IT2 + '/assign-to-basic-user', [['selected-orgs', caseOf(pending[0]).id], ['basic-user', 'x']])
    expect(res.status).toBe(404)
    expect(data['test-allocations']).toEqual(before)
  })

  test('all users keeps assign count', async () => {
    expect((await get(ALL + '/assign-count')).status).not.toBe(404)
  })
})

describe('assign to me stays inside iteration-2', () => {
  test('assigns the case and redirects to the iteration-2 list', async () => {
    await get(IT2 + '/certificates')
    const bag = data['test-allocations']
    const free = pending.find(id => !bag[id])
    const res = await post(IT2 + '/assign-to-me', [['selected-orgs', caseOf(free).id], ['tab', 'unassigned']])
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toContain(IT2 + '/')
    expect(bag[free]).toBe(data.currentUser.id)
  })
})

describe('case model guards (D3, D4)', () => {
  test('an unknown case is not found', async () => {
    const res = await get(IT2 + '/certificate-details?caseId=NOPE')
    expect([res.status, await res.text()]).toEqual([404, 'v4/not-found.njk'])
  })

  test('no nation opens nothing', async () => {
    expect((await get(IT2 + '/certificates?persona=no-nation')).status).toBe(403)
  })
})

describe('flags are ignored', () => {
  test('the Cancelled tab flag and the future view do not reach iteration-2', async () => {
    data['a21-cancelled-tab'] = 'on'
    expect((await get(IT2 + '/certificates?tab=cancelled')).status).toBe(200)
    expect((await get(IT2 + '/certificates?view=future')).status).toBe(200)
    expect(data['a21-cancelled-tab']).toBe('on')
  })
})

describe('templates', () => {
  const read = f => fs.readFileSync(path.join(VIEWS, 'v4/certificates-of-compliance', f), 'utf8')

  test('details empties Previous years and activity', () => {
    const t = read('iteration-2/certificate-details.njk')
    expect(t).toMatch(/{% block previousYears %}{% endblock %}/)
    expect(t).toMatch(/{% block activity %}{% endblock %}/)
  })

  test('the list offers only Assign to me', () => {
    expect(read('iteration-2/certificates.njk')).toMatch(/selfAssignOnly\s*=\s*true/)
  })
})
