// The data files are stored in the production shape, and every reader gets
// today's records through app/lib/data/current-shape.js
// (brief briefs/2026-12-13-production-data-shape.md).
const view = require('../../app/lib/data/current-shape')
const convert = require('../../scripts/production-shape/convert')
const { nationOf } = require('../../app/lib/v4/regulator-nation')

const NAMES = ['certificates', 'organisations', 'submissions']

describe('production shape round trip', () => {
  const today = { certificates: view.certificates, organisations: view.organisations, submissions: view.submissions }
  const converted = convert.convertAll(JSON.parse(JSON.stringify(today)))

  // Values, not key order: a second run lists notInProduction's fields in the
  // order the view rebuilds them, which pages never see.
  test.each(NAMES)('converting today\'s %s gives the stored file', name => {
    expect(converted[name]).toStrictEqual(view.raw[name])
  })

  test.each(NAMES)('the view rebuilds today\'s %s from the stored file', name => {
    expect(() => convert.sameAsToday(name, view.build[name](JSON.parse(JSON.stringify(view.raw[name]))), today[name])).not.toThrow()
  })

  test('a CSoC that was never submitted has no case and no declaration', () => {
    const neverSubmitted = Object.keys(view.certificates.certificates)
      .filter(id => view.certificates.certificates[id].submissionStatus === 'Not submitted')
    expect(neverSubmitted.length).toBeGreaterThan(0)
    neverSubmitted.forEach(id => {
      expect(view.raw.certificates.certificates[id].case).toBeUndefined()
      expect(view.raw.certificates.certificates[id].declaration).toBeUndefined()
    })
  })

  test('an organisation has the same UUID in every file', () => {
    const ids = {}
    Object.values(view.raw.organisations.organisations).forEach(o => { ids[o.organisation.referenceNumber] = o.organisation.id })
    Object.values(view.raw.certificates.certificates).forEach(c => {
      expect(c.organisation.id).toBe(ids[c.organisation.referenceNumber])
    })
    view.raw.submissions.submissions.forEach((s, i) => {
      expect(s.case.orgId).toBe(ids[view.submissions[i].orgId])
    })
  })
})

describe('stored nation', () => {
  // The rule regulator-nation.js used before the nation was stored.
  test('matches the company number and postcode rule for every organisation', () => {
    const differ = Object.values(view.organisations.organisations)
      .filter(o => nationOf(o.orgId) !== convert.nationRule(o))
      .map(o => o.orgId)
    expect(differ).toEqual([])
  })

  test('an organisation not in organisations.json is England', () => {
    expect(nationOf('999999')).toBe('England')
  })

  test('each case\'s nation is its organisation\'s', () => {
    Object.values(view.raw.certificates.certificates).filter(c => c.case).forEach(c => {
      expect(convert.CASE_NATION[nationOf(c.organisation.referenceNumber)]).toBe(c.case.nation)
    })
  })
})
