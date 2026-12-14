// Filtering submissions by area (brief 2026-11-19-allocation-by-region):
// every England producer maps to one of the EA's 10 areas (Q4: fix in mock
// data), and producers in the other nations map to none.
const { areaOf, nationOf, AREA_NAMES } = require('../../app/lib/v4/regulator-nation')
let organisations = require('../../app/lib/data/current-shape').organisations.organisations
organisations = Array.isArray(organisations) ? organisations : Object.values(organisations)

describe('areaOf', () => {
  test('lists the 10 EA areas', () => {
    expect(AREA_NAMES).toHaveLength(10)
    expect(AREA_NAMES).toContain('Yorks and Humber')
  })

  test('every England organisation has an area', () => {
    const missing = organisations
      .filter(o => nationOf(o.orgId) === 'England' && !areaOf(o.orgId))
      .map(o => o.orgId + ' ' + o.registeredAddress)
    expect(missing).toEqual([])
  })

  test('every area has organisations', () => {
    const used = new Set(organisations.map(o => areaOf(o.orgId)).filter(Boolean))
    expect([...used].sort()).toEqual([...AREA_NAMES].sort())
  })

  test('Wales, Scotland and Northern Ireland have no area', () => {
    organisations
      .filter(o => nationOf(o.orgId) !== 'England')
      .forEach(o => expect(areaOf(o.orgId)).toBeNull())
  })
})
