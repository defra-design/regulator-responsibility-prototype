// ============================================
// GENERATED-SUBMISSIONS TEST SUITE
// ============================================
// Brief 2026-11-19-generated-submission-files: the proof in section 5.
// Count basis: distinct orgIds on top-level producer records in submissions.json.

const fs = require('fs')
const path = require('path')
const generated = require('../../app/lib/generated-submissions')
const submissions = require('../../app/lib/data/current-shape').submissions

const FILES = path.join(__dirname, '../../app/assets/submission-files')
const ids = generated.producerIds()
const models = ids.map(generated.build)
// A producer with no final submission in any year has no files (ST14).
const withFiles = models.filter(m => m.registrations.length)
const col = name => generated.PACKAGING_HEADER.indexOf(name)

function exampleRows (file) {
  return fs.readFileSync(path.join(FILES, 'packaging-data', file), 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
}

describe('every producer', () => {
  test('is covered, on the stated count basis', () => {
    const expected = new Set(submissions.filter(s => ['Compliance scheme', 'Large producer', 'Small producer'].includes(s.typeLabel)).map(s => s.orgId))
    expect(ids.length).toBe(expected.size)
    expect(models.every(Boolean)).toBe(true)
    // Only a producer whose one registration is Not submitted has no files.
    expect(models.length - withFiles.length).toBeLessThanOrEqual(5)
  })

  test('has a registration file and packaging file(s) for each year, from 2024 (small: 2025)', () => {
    // The hand-set producers keep their own years (2021 to 2025).
    withFiles.filter(m => !m.pinned).forEach(m => {
      m.registrations.forEach(reg => {
        expect(reg.year).toBeGreaterThanOrEqual(2024)
        expect(generated.registrationFile(m.orgId, reg.year).rowCount).toBeGreaterThan(0)
        const periods = m.packaging.filter(s => s.year === reg.year - 1)
        expect(periods.length).toBeGreaterThan(0)
        periods.forEach(s => expect(generated.packagingFile(m.orgId, s.year, s.half).rowCount).toBeGreaterThan(0))
        // Small producers report once a year and first registered in 2025.
        if (reg.rows[0].organisation_size === 'S' && m.typeLabel !== 'Compliance scheme') {
          expect(reg.year).toBeGreaterThanOrEqual(2025)
          expect(periods.map(s => s.half)).toEqual(['P0'])
        }
      })
    })
  })

  test('has at least one planted deviation', () => {
    withFiles.filter(m => !m.pinned).forEach(m => expect(m.deviations.length).toBeGreaterThan(0))
  })
})

describe('files match the example files', () => {
  test('headers are the example files\' headers', () => {
    const first = f => fs.readFileSync(path.join(FILES, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/)[0]
    const large = models.find(m => m.typeLabel === 'Large producer')
    expect(generated.toCsv(generated.packagingFile(large.orgId, large.packaging[0].year, large.packaging[0].half)).split('\n')[0])
      .toBe(first('packaging-data/example-2025-large-producer.csv'))
    expect(generated.toCsv(generated.registrationFile(large.orgId, large.registrations[0].year)).split('\n')[0])
      .toBe(first('organisation-details/sample-registration.csv'))
  })

  test('every code is one the example files or the GOV.UK specification allow', () => {
    const examples = ['example-2025-large-producer.csv', 'example-2025-small-producer.csv', 'example-2025-compliance-scheme.csv', 'example-2023-2024.csv', 'sample-2025-h2.csv']
      .reduce((all, f) => all.concat(exampleRows(f)), [])
    const allowed = name => new Set(examples.map(r => r[col(name)]))
    const activities = allowed('packaging_activity')
    const materials = allowed('packaging_material')
    const ratings = new Set(['', 'R', 'A', 'G'])
    // Type and class pairs: GOV.UK Table 8 (large) and Table 4b (small), read 19 Nov 2026.
    const pairs = new Set(['HH|P1', 'HH|P3', 'NH|P1', 'NH|P2', 'NH|P3', 'NH|P4', 'PB|B1', 'HDC|', 'SP|P1', 'SP|P3'])
    // 2024 and 2025 codes: GOV.UK. 2023: P3 from example-2023-2024.csv; P1 is an assumption (user, 19 Nov 2026).
    const period = /^(2023-P[13]|2024-P[014]|202[5-9]-(H1|H2|P0))$/
    withFiles.filter(m => !m.pinned).forEach(m => m.packaging.forEach(s => s.rows.forEach(r => {
      expect(activities.has(r.packaging_activity)).toBe(true)
      expect(materials.has(r.packaging_material)).toBe(true)
      expect(pairs.has(r.packaging_type + '|' + r.packaging_class)).toBe(true)
      expect(ratings.has(r.ram_rag_rating)).toBe(true)
      expect(r.submission_period).toMatch(period)
      // Kilograms, whole numbers (GOV.UK).
      expect(Number.isInteger(r.packaging_material_weight) && r.packaging_material_weight > 0).toBe(true)
      // A small organisation never reports large-only types, and the reverse.
      expect(r.packaging_type === 'SP').toBe(r.organisation_size === 'S')
    })))
  })
})

describe('references and scheme members', () => {
  test('every reference is unique within registration and within packaging data', () => {
    ;['registrations', 'packaging'].forEach(list => {
      const refs = [].concat.apply([], withFiles.map(m => m[list].map(s => s.ref)))
      expect(new Set(refs).size).toBe(refs.length)
    })
  })

  test('the latest registration keeps the real reference', () => {
    const real = new Set(submissions.map(s => s.refNumber))
    const latestYear = id => Math.max.apply(null, submissions.filter(s => s.orgId === id).map(s => parseInt(s.year, 10)))
    // A latest year that is Not submitted has no file, so the last registration is an earlier, generated one.
    withFiles.filter(m => !m.pinned && m.registrations[m.registrations.length - 1].year === latestYear(m.orgId))
      .forEach(m => expect(real.has(m.registrations[m.registrations.length - 1].ref)).toBe(true))
  })

  test('a scheme file holds 20 to 40 members, none a direct producer, none in two schemes', () => {
    const direct = new Set(submissions.map(s => String(s.orgId)))
    const seen = {}
    models.filter(m => m.typeLabel === 'Compliance scheme' && !m.pinned).forEach(m => {
      const members = new Set([].concat.apply([], m.registrations.map(r => r.rows.map(x => x.organisation_id))))
      expect(members.size).toBeGreaterThanOrEqual(20)
      expect(members.size).toBeLessThanOrEqual(40)
      members.forEach(id => {
        expect(direct.has(id)).toBe(false)
        expect(seen[id] || m.orgId).toBe(m.orgId)
        seen[id] = m.orgId
      })
      // One packaging file, many members.
      const latest = m.packaging[m.packaging.length - 1]
      expect(new Set(latest.rows.map(r => r.organisation_id)).size).toBeGreaterThan(5)
    })
  })
})

describe('deviations', () => {
  const yoy = [].concat.apply([], models.map(m => m.deviations.filter(d => d.yearOnYear).map(d => ({ m, d }))))

  test('every year on year band has producers', () => {
    const keys = new Set(yoy.map(x => x.d.yearOnYear))
    ;['under20', '20to25', 'over25', 'over50', 'householdDrop', 'removed', 'added'].forEach(k => expect(keys.has(k)).toBe(true))
  })

  test('a material\'s year on year change is the band it says', () => {
    const range = { under20: [1.1, 1.2], '20to25': [1.2, 1.25], over50: [1.5, 2.2] }
    yoy.filter(x => x.d.material && x.d.factor).forEach(({ m, d }) => {
      m.packaging.filter(s => s.year === d.year).forEach(now => {
        const before = m.packaging.find(s => s.year === d.year - 1 && s.half === now.half)
        const sum = s => s.rows.filter(r => r.packaging_material === d.material).reduce((a, r) => a + r.packaging_material_weight, 0)
        const change = sum(now) / sum(before)
        expect(Math.abs(change - d.factor)).toBeLessThan(0.01)
        if (d.yearOnYear === 'over25') expect(Math.abs(change - 1)).toBeGreaterThan(0.25)
        else expect(change > range[d.yearOnYear][0] && change < range[d.yearOnYear][1]).toBe(true)
      })
    })
  })

  test('small and large deviations are both planted, from the registration and the packaging checks', () => {
    const all = [].concat.apply([], models.map(m => m.deviations))
    expect(all.some(d => d.band === 'small')).toBe(true)
    expect(all.some(d => d.band === 'large')).toBe(true)
    expect(new Set(all.map(d => d.id)).size).toBeGreaterThanOrEqual(20)
  })

  test('a re-submitted submission keeps its first file beside the current one', () => {
    const m = models.find(x => x.deviations.some(d => d.id === 'D31'))
    const d = m.deviations.find(x => x.id === 'D31')
    const first = generated.packagingFile(m.orgId, d.year, d.period, { version: 1 })
    const current = generated.packagingFile(m.orgId, d.year, d.period)
    expect(first.rowCount).toBe(current.rowCount - 1)
    const kg = f => f.rows.reduce((a, r) => a + Number(r[col('packaging_material_weight')]), 0)
    expect(kg(first)).toBe(kg(current))
  })
})

describe('the same output on every run, and one conversion', () => {
  test('a fresh load gives the same files', () => {
    const before = ids.slice(0, 40).map(id => JSON.stringify(generated.build(id)))
    jest.resetModules()
    const again = require('../../app/lib/generated-submissions')
    expect(ids.slice(0, 40).map(id => JSON.stringify(again.build(id)))).toEqual(before)
  })

  test('comparison tonnes are the file\'s kilograms', () => {
    const m = models.find(x => x.typeLabel === 'Large producer' && x.packaging.length > 2)
    const c = generated.comparison(m.orgId)
    m.packaging.forEach((s, i) => {
      const kg = s.rows.reduce((a, r) => a + r.packaging_material_weight, 0)
      expect(Math.abs(c.packaging[i].totalTonnage - kg / 1000)).toBeLessThan(1)
    })
    expect(c.registration[0].fields['Annual turnover'].value).toBe(Math.round(parseFloat(m.registrations[0].rows[0].turnover) * 1e6))
  })

  test('a hand-set producer\'s file adds up to its comparison figure', () => {
    const c = generated.comparison('123456')
    const s = c.packaging[c.packaging.length - 1]
    const file = generated.packagingFile('123456', s.year, s.period)
    const kg = file.rows.reduce((a, r) => a + Number(r[col('packaging_material_weight')]), 0)
    expect(kg).toBe(Math.round(s.rows.reduce((a, r) => a + r.tonnage, 0) * 1000))
  })

  test('an unknown organisation or period has no file', () => {
    expect(generated.fileByKey('packaging', '999999999', '2025-H1')).toBeNull()
    expect(generated.fileByKey('registration', ids[0], '1999')).toBeNull()
    expect(generated.fileByKey('other', ids[0], '2025')).toBeNull()
  })
})
