// ============================================
// DATA-COMPARISON-ENGINE TEST SUITE
// ============================================
// Brief 2026-11-12-organisation-view: S19 (missing period), S21 (10 t floor on
// total tonnage), S24 (000114 has comparison data).

const engine = require('../../app/lib/data-comparison-engine')

const ORG = '000114'
const producer = engine.getProducer(ORG)
// The engine caches the fixture, so tests edit 000114 in place and restore it.
const original = JSON.parse(JSON.stringify(producer))
afterEach(() => {
  producer.packaging = JSON.parse(JSON.stringify(original.packaging))
  producer.registration = JSON.parse(JSON.stringify(original.registration))
})

function sub (year, period) {
  return producer.packaging.find(s => s.year === year && s.period === period)
}
function totalIssues (c) {
  return c.issues.filter(i => i.title.indexOf('Total tonnage') === 0)
}

describe('000114 comparison data', () => {
  test('covers 2021 to 2025 with year on year and H1 against H2', () => {
    expect(producer).not.toBeNull()
    expect([...new Set(producer.packaging.map(s => s.year))]).toEqual(['2021', '2022', '2023', '2024', '2025'])
    const modes = engine.getCompareOptions(ORG, 'packaging').map(o => o.value)
    expect(modes).toEqual(expect.arrayContaining(['year-on-year', 'h1-h2']))
  })

  test('year on year has a red and an amber material finding', () => {
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'year-on-year' })
    const materials = c.diffRows.filter(r => r.flag)
    expect(materials.some(r => r.flag === 'red')).toBe(true)
    expect(materials.some(r => r.flag === 'amber')).toBe(true)
  })

  test('H1 against H2 has findings', () => {
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'h1-h2' })
    expect(c.issues.length).toBeGreaterThan(0)
  })
})

describe('total tonnage uses the 10 t floor', () => {
  function setTotals (baseT, currentT) {
    sub('2024', 'H2').rows = [{ material: 'Glass', packagingType: 'Household', tonnage: baseT }]
    sub('2025', 'H2').rows = [{ material: 'Glass', packagingType: 'Household', tonnage: currentT }]
  }

  test('a 40% change of 8 t is not flagged', () => {
    setTotals(20, 28)
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'year-on-year' })
    expect(totalIssues(c)).toEqual([])
    const s = engine.buildSelectedComparison({ orgId: ORG, type: 'packaging', refs: [sub('2024', 'H2').ref, sub('2025', 'H2').ref] })
    expect(totalIssues(s)).toEqual([])
  })

  test('a 100% change of 20 t is flagged red', () => {
    setTotals(20, 40)
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'year-on-year' })
    expect(totalIssues(c).map(i => i.severity)).toEqual(['red'])
    const s = engine.buildSelectedComparison({ orgId: ORG, type: 'packaging', refs: [sub('2024', 'H2').ref, sub('2025', 'H2').ref] })
    expect(totalIssues(s).map(i => i.severity)).toEqual(['red'])
  })
})

describe('a missing period is reported, never treated as zero', () => {
  test('H1 against H2 with no H2 does not crash', () => {
    producer.packaging = producer.packaging.filter(s => !(s.year === '2025' && s.period === 'H2'))
    const ref = sub('2025', 'H1').ref
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', ref: ref, mode: 'h1-h2' })
    expect(c.notFound).toBe(true)
    expect(c.missingPeriod).toEqual({ label: '2025 H2' })
    expect(c.diffRows).toEqual([])
    expect(c.issues).toEqual([])
  })

  test('H1 against H2 with no H1', () => {
    producer.packaging = producer.packaging.filter(s => !(s.year === '2025' && s.period === 'H1'))
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'h1-h2' })
    expect(c.missingPeriod).toEqual({ label: '2025 H1' })
  })

  test('year on year with a gap year', () => {
    producer.packaging = producer.packaging.filter(s => !(s.year === '2024' && s.period === 'H2'))
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'year-on-year' })
    expect(c.missingPeriod).toEqual({ label: '2024 H2' })
    expect(c.diffRows).toEqual([])
    expect(c.issues).toEqual([])
  })

  test('reconcile with no registration for the year', () => {
    producer.registration = producer.registration.filter(s => s.year !== '2025')
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'reconcile' })
    expect(c.missingPeriod).toEqual({ label: 'Registration 2025' })
    expect(c.reconcile).toBeNull()
  })

  test('a present period has no missingPeriod', () => {
    const c = engine.buildComparison({ orgId: ORG, type: 'packaging', mode: 'h1-h2' })
    expect(c.notFound).toBe(false)
    expect(c.missingPeriod).toBeNull()
  })
})
