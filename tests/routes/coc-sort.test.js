// The certificates list sorts Date submitted like the live service: newest date
// and time first, organisation name A–Z only on an exact tie.
const { byNewestThenName } = require('../../app/routes/v3/main-coc')
const { enrichCertificates } = require('../../app/lib/data/certificates')

const names = rows => rows.slice().sort(byNewestThenName).map(r => r.orgName)

test('a later time on the same day comes first, whatever the name', () => {
  expect(names([
    { orgName: 'Acme', submittedAt: '2026-12-15T14:30' },
    { orgName: 'Zenith', submittedAt: '2026-12-15T14:32' },
    { orgName: 'Bramble', submittedAt: '2026-12-15T09:10' }
  ])).toEqual(['Zenith', 'Acme', 'Bramble'])
})

test('an exact tie goes A–Z by organisation name', () => {
  expect(names([
    { orgName: 'Zenith', submittedAt: '2026-12-15T14:30' },
    { orgName: 'Acme', submittedAt: '2026-12-15T14:30' }
  ])).toEqual(['Acme', 'Zenith'])
})

test('a row with no submission goes last', () => {
  expect(names([
    { orgName: 'Acme', submittedAt: null },
    { orgName: 'Zenith', submittedAt: '2026-12-15T14:30' }
  ])).toEqual(['Zenith', 'Acme'])
})

test('every submitted certificate has a time on its own day, and no two share a minute', () => {
  const dated = enrichCertificates({}).filter(c => c.submissionDate)
  const seen = new Set()
  dated.forEach(c => {
    const d = new Date(c.submissionDate)
    const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    expect(c.submittedAt).toMatch(new RegExp('^' + day + 'T\\d{2}:\\d{2}$'))
    expect(seen.has(c.submittedAt)).toBe(false)
    seen.add(c.submittedAt)
  })
})
