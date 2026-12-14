// v4 lists sort like the live service, oldest first on work tabs: by date and
// time, organisation name A–Z only on an exact tie, in either direction.
const { byKeyThenName } = require('../../app/routes/v4/certificates-of-compliance')
const { newestFirst, toIsoDateTime } = require('../../app/routes/v4/cdp-migration')
const submissions = require('../../app/lib/data/current-shape').submissions

const names = (rows, sort) => rows.slice().sort(sort).map(r => r.orgName)
const rows = [
  { orgName: 'Zenith', dateSortKey: '2026-12-15T09:10', at: '2026-12-15T09:10:00' },
  { orgName: 'Acme', dateSortKey: '2026-12-15T09:10', at: '2026-12-15T09:10:00' },
  { orgName: 'Bramble', dateSortKey: '2026-12-15T14:32', at: '2026-12-15T14:32:00' }
]

test('certificates: oldest first by time, exact ties A–Z', () => {
  expect(names(rows, byKeyThenName('dateSortKey'))).toEqual(['Acme', 'Zenith', 'Bramble'])
})

test('certificates: newest first keeps exact ties A–Z', () => {
  expect(names(rows, byKeyThenName('dateSortKey', true))).toEqual(['Bramble', 'Acme', 'Zenith'])
})

test('registration, packaging, approved persons: same rule both ways', () => {
  expect(names(rows, newestFirst('at', 'orgName', true))).toEqual(['Acme', 'Zenith', 'Bramble'])
  expect(names(rows, newestFirst('at', 'orgName'))).toEqual(['Bramble', 'Acme', 'Zenith'])
})

test('date and time make one sortable value; the day alone without a time', () => {
  expect(toIsoDateTime('16 June 2026', '14:32:00')).toBe('2026-06-16T14:32:00')
  expect(toIsoDateTime('16 June 2026')).toBe('2026-06-16')
})

test('every approved or delegated person application has a time, distinct within its day', () => {
  const seen = {}
  submissions.forEach(r => (r.persons || []).forEach(p => {
    if (!/^(Approved|Delegated) person$/.test(p.type)) return
    expect(p.applicationTime).toMatch(/^(0[89]|1[0-7]):[0-5]\d$/)
    const key = p.applicationDate + ' ' + p.applicationTime
    if (seen[key]) expect(seen[key]).toBe(p.id)
    seen[key] = p.id
  }))
})
