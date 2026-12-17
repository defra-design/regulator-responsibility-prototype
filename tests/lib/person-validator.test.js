// ============================================
// PERSON VALIDATOR - UNIT TESTS
// ============================================
//
// Covers all five CHVAL requirements:
//   CHVAL-01: Name matching across formats (forename/surname, titles, suffixes)
//   CHVAL-02: Role mapping via lookup table
//   CHVAL-03: Company status checks (active, dissolved, name mismatch)
//   CHVAL-04: Partial match (amber) — name matches but role differs
//   CHVAL-05: Person type filtering (Admin/Basic users skipped)
//
// RED PHASE: person-validator.js does not exist yet.
// These tests will fail until Plan 08-01 implements the module.
//
// ============================================

let validator
try {
  validator = require('../../app/lib/person-validator')
} catch (e) {
  beforeAll(() => {
    throw new Error('app/lib/person-validator.js does not exist yet. Create it in Plan 08-01.')
  })
}

const {
  parseChName,
  parseSubmittedName,
  namesMatch,
  mapRole,
  buildCompanyStatus,
  validatePerson,
  validateSubmission
} = validator || {}

// ============================================
// HELPER FACTORIES
// ============================================

function makeSubmission (overrides = {}) {
  return {
    orgId: '123456',
    orgName: 'Acme Recycling Ltd',
    companyNumber: '10234567',
    persons: [
      { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Director' },
      { id: 'app-1001', name: 'Rachel Edwards', type: 'Approved person', role: 'Company Secretary' }
    ],
    ...overrides
  }
}

function makeProfileResult (overrides = {}) {
  return {
    success: true,
    data: {
      companyName: 'ACME RECYCLING LTD',
      companyNumber: '10234567',
      companyStatus: 'active',
      ...((overrides.data) || {})
    },
    error: null,
    meta: { source: 'mock', cached: false, responseTime: 5 },
    ...overrides
  }
}

function makeOfficersResult (officers = null) {
  const defaultOfficers = [
    { name: 'KING, Graham', role: 'director', appointedOn: '2020-01-15' },
    { name: 'EDWARDS, Rachel', role: 'secretary', appointedOn: '2021-03-20' }
  ]
  return {
    success: true,
    data: { officers: officers || defaultOfficers, totalResults: (officers || defaultOfficers).length, activeCount: (officers || defaultOfficers).length },
    error: null,
    meta: { source: 'mock', cached: false, responseTime: 5 }
  }
}

// ============================================
// parseChName (CHVAL-01)
// ============================================

describe('parseChName', () => {
  test('parses "SURNAME, Forename" to { forename, surname } in lowercase', () => {
    const result = parseChName('KING, Graham')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('parses "KING, Graham James" extracting only first forename, ignoring middle names', () => {
    const result = parseChName('KING, Graham James')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('handles single-word name (no comma) as surname only', () => {
    const result = parseChName('KING')
    expect(result.forename).toBe('')
    expect(result.surname).toBe('king')
  })

  test('handles empty string gracefully', () => {
    const result = parseChName('')
    expect(result.forename).toBe('')
    expect(result.surname).toBe('')
  })
})

// ============================================
// parseSubmittedName (CHVAL-01)
// ============================================

describe('parseSubmittedName', () => {
  test('parses "Graham King" to { forename: "graham", surname: "king" }', () => {
    const result = parseSubmittedName('Graham King')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('strips leading titles: "Mr Graham King"', () => {
    const result = parseSubmittedName('Mr Graham King')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('strips trailing suffixes: "Graham King OBE"', () => {
    const result = parseSubmittedName('Graham King OBE')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('strips both titles and suffixes: "Dr Sarah Lloyd-Jones MBE"', () => {
    const result = parseSubmittedName('Dr Sarah Lloyd-Jones MBE')
    expect(result.forename).toBe('sarah')
    expect(result.surname).toBe('lloyd-jones')
  })

  test('ignores middle names: "Graham James King"', () => {
    const result = parseSubmittedName('Graham James King')
    expect(result.forename).toBe('graham')
    expect(result.surname).toBe('king')
  })

  test('preserves hyphens: "Anna Lloyd-Jones"', () => {
    const result = parseSubmittedName('Anna Lloyd-Jones')
    expect(result.forename).toBe('anna')
    expect(result.surname).toBe('lloyd-jones')
  })

  test('handles single-word name as surname only', () => {
    const result = parseSubmittedName('King')
    expect(result.forename).toBe('')
    expect(result.surname).toBe('king')
  })

  test('handles empty string gracefully', () => {
    const result = parseSubmittedName('')
    expect(result.forename).toBe('')
    expect(result.surname).toBe('')
  })
})

// ============================================
// namesMatch (CHVAL-01)
// ============================================

describe('namesMatch', () => {
  test('"Graham King" matches "KING, Graham"', () => {
    expect(namesMatch('Graham King', 'KING, Graham')).toBe(true)
  })

  test('"Graham King" matches "KING, Graham James" (middle name ignored)', () => {
    expect(namesMatch('Graham King', 'KING, Graham James')).toBe(true)
  })

  test('"Mr Graham King OBE" matches "KING, Graham" (title/suffix stripped)', () => {
    expect(namesMatch('Mr Graham King OBE', 'KING, Graham')).toBe(true)
  })

  test('"Dr Sarah Lloyd-Jones MBE" matches "LLOYD-JONES, Sarah"', () => {
    expect(namesMatch('Dr Sarah Lloyd-Jones MBE', 'LLOYD-JONES, Sarah')).toBe(true)
  })

  test('"Graham King" does NOT match "EDWARDS, Rachel"', () => {
    expect(namesMatch('Graham King', 'EDWARDS, Rachel')).toBe(false)
  })

  test('"Lloyd-Jones" does NOT match "JONES, Anna" (hyphen preserved)', () => {
    expect(namesMatch('Lloyd-Jones', 'JONES, Anna')).toBe(false)
  })

  test('case insensitive: "graham king" matches "KING, GRAHAM"', () => {
    expect(namesMatch('graham king', 'KING, GRAHAM')).toBe(true)
  })

  test('surname of two words: "Paul Van Danzig" matches "VAN DANZIG, Paul Barry"', () => {
    expect(namesMatch('Paul Van Danzig', 'VAN DANZIG, Paul Barry')).toBe(true)
  })

  test('extra spaces in a Companies House surname: "Kenny Adeoje Adeoje" matches "ADEOJE   ADEOJE, Kenny"', () => {
    expect(namesMatch('Kenny Adeoje Adeoje', 'ADEOJE   ADEOJE, Kenny')).toBe(true)
  })

  test('"Paul Danzig" does NOT match "VAN DANZIG, Paul"', () => {
    expect(namesMatch('Paul Danzig', 'VAN DANZIG, Paul')).toBe(false)
  })
})

describe('LLP members', () => {
  test('a Member matches an LLP designated member', () => {
    const result = validatePerson({ id: 'p1', name: 'Stephen Gillies', type: 'Approved person', role: 'Member' }, [{ name: 'GILLIES, Stephen', role: 'llp-designated-member' }])
    expect(result.status).toBe('green')
  })

  test('a Member matches an LLP member', () => {
    const result = validatePerson({ id: 'p1', name: 'Stephen Gillies', type: 'Approved person', role: 'Member' }, [{ name: 'GILLIES, Stephen', role: 'llp-member' }])
    expect(result.status).toBe('green')
  })

  test('a Member does NOT match a director', () => {
    const result = validatePerson({ id: 'p1', name: 'Stephen Gillies', type: 'Approved person', role: 'Member' }, [{ name: 'GILLIES, Stephen', role: 'director' }])
    expect(result.status).toBe('amber')
  })
})

// ============================================
// mapRole (CHVAL-02)
// ============================================

describe('mapRole', () => {
  test('maps "Director" to "director"', () => {
    expect(mapRole('Director')).toBe('director')
  })

  test('maps "Company Secretary" to "secretary"', () => {
    expect(mapRole('Company Secretary')).toBe('secretary')
  })

  test('maps "Managing Director" to "director"', () => {
    expect(mapRole('Managing Director')).toBe('director')
  })

  test('maps "Chief Executive" to "director"', () => {
    expect(mapRole('Chief Executive')).toBe('director')
  })

  test('returns null for unmapped role like "Environmental Officer"', () => {
    expect(mapRole('Environmental Officer')).toBeNull()
  })

  test('returns null for null/undefined input', () => {
    expect(mapRole(null)).toBeNull()
    expect(mapRole(undefined)).toBeNull()
  })

  test('case insensitive: "DIRECTOR" maps to "director"', () => {
    expect(mapRole('DIRECTOR')).toBe('director')
  })
})

// ============================================
// buildCompanyStatus (CHVAL-03)
// ============================================

describe('buildCompanyStatus', () => {
  test('returns status "ok" when company is active and names match', () => {
    const result = buildCompanyStatus(
      makeProfileResult(),
      'Acme Recycling Ltd'
    )
    expect(result.status).toBe('ok')
  })

  test('returns status "warning" when company is dissolved', () => {
    const result = buildCompanyStatus(
      makeProfileResult({ data: { companyName: 'ACME RECYCLING LTD', companyNumber: '10234567', companyStatus: 'dissolved' } }),
      'Acme Recycling Ltd'
    )
    expect(result.status).toBe('warning')
  })

  test('returns status "warning" when company is in liquidation', () => {
    const result = buildCompanyStatus(
      makeProfileResult({ data: { companyName: 'ACME RECYCLING LTD', companyNumber: '10234567', companyStatus: 'liquidation' } }),
      'Acme Recycling Ltd'
    )
    expect(result.status).toBe('warning')
  })

  test('case-insensitive name comparison: "Acme Recycling Ltd" vs "ACME RECYCLING LTD" is NOT a mismatch', () => {
    const result = buildCompanyStatus(
      makeProfileResult(),
      'Acme Recycling Ltd'
    )
    expect(result.status).toBe('ok')
  })

  test('returns status "warning" when submitted name genuinely differs from CH name', () => {
    const result = buildCompanyStatus(
      makeProfileResult(),
      'Completely Different Company Ltd'
    )
    expect(result.status).toBe('warning')
    expect(result.reason).toBeDefined()
  })

  test('returns status "warning" when profileResult.success is false (API error)', () => {
    const result = buildCompanyStatus(
      { success: false, data: null, error: { code: 'not_found' }, meta: {} },
      'Acme Recycling Ltd'
    )
    expect(result.status).toBe('warning')
  })

  test('includes reason text explaining the warning', () => {
    const result = buildCompanyStatus(
      makeProfileResult({ data: { companyName: 'ACME RECYCLING LTD', companyNumber: '10234567', companyStatus: 'dissolved' } }),
      'Acme Recycling Ltd'
    )
    expect(result.reason).toBeDefined()
    expect(typeof result.reason).toBe('string')
    expect(result.reason.length).toBeGreaterThan(0)
  })

  test('stores both companyName (from CH) and submittedName (from submission)', () => {
    const result = buildCompanyStatus(
      makeProfileResult(),
      'Acme Recycling Ltd'
    )
    expect(result.companyName).toBe('ACME RECYCLING LTD')
    expect(result.submittedName).toBe('Acme Recycling Ltd')
  })
})

// ============================================
// validatePerson (CHVAL-04, CHVAL-05)
// ============================================

describe('validatePerson', () => {
  const officers = [
    { name: 'KING, Graham', role: 'director', appointedOn: '2020-01-15' },
    { name: 'EDWARDS, Rachel', role: 'secretary', appointedOn: '2021-03-20' }
  ]

  test('returns "green" when name AND role match', () => {
    const person = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Director' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('green')
  })

  test('returns "amber" when name matches but role differs (CHVAL-04)', () => {
    const person = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Company Secretary' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('amber')
  })

  test('returns "amber" with reason text including both submitted and CH role', () => {
    const person = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Company Secretary' }
    const result = validatePerson(person, officers)
    expect(result.reason).toBeDefined()
    expect(typeof result.reason).toBe('string')
  })

  test('returns "red" when no matching name found among officers', () => {
    const person = { id: 'app-1002', name: 'John Smith', type: 'Approved person', role: 'Director' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('red')
  })

  test('returns "not-checked" for Admin user type (CHVAL-05)', () => {
    const person = { id: 'app-1003', name: 'Jane Admin', type: 'Admin user', role: 'Director' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('not-checked')
  })

  test('returns "not-checked" for Basic user type (CHVAL-05)', () => {
    const person = { id: 'app-1004', name: 'Bob Basic', type: 'Basic user', role: 'Director' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('not-checked')
  })

  test('returns "amber" when name matches but submitted role has no CH mapping (unmapped role)', () => {
    const person = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Environmental Officer' }
    const result = validatePerson(person, officers)
    expect(result.status).toBe('amber')
  })

  test('includes matchedOfficer data for green and amber results', () => {
    const greenPerson = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Director' }
    const greenResult = validatePerson(greenPerson, officers)
    expect(greenResult.matchedOfficer).toBeDefined()
    expect(greenResult.matchedOfficer.name).toBe('KING, Graham')

    const amberPerson = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Company Secretary' }
    const amberResult = validatePerson(amberPerson, officers)
    expect(amberResult.matchedOfficer).toBeDefined()
  })

  test('matchedOfficer is null for red and not-checked results', () => {
    const redPerson = { id: 'app-1002', name: 'John Smith', type: 'Approved person', role: 'Director' }
    const redResult = validatePerson(redPerson, officers)
    expect(redResult.matchedOfficer).toBeNull()

    const skipPerson = { id: 'app-1003', name: 'Jane Admin', type: 'Admin user', role: 'Director' }
    const skipResult = validatePerson(skipPerson, officers)
    expect(skipResult.matchedOfficer).toBeNull()
  })

  test('includes personId, personName, personType, submittedRole in all results', () => {
    const person = { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Director' }
    const result = validatePerson(person, officers)
    expect(result.personId).toBe('app-1000')
    expect(result.personName).toBe('Graham King')
    expect(result.personType).toBe('Approved person')
    expect(result.submittedRole).toBe('Director')
  })
})

// ============================================
// validateSubmission (all requirements)
// ============================================

describe('validateSubmission', () => {
  test('returns structured result with submissionId, companyNumber, timestamp, companyStatus, personResults, summary', () => {
    const submission = makeSubmission()
    const profileResult = makeProfileResult()
    const officersResult = makeOfficersResult()

    const result = validateSubmission(submission, profileResult, officersResult)
    expect(result.submissionId).toBe('123456')
    expect(result.companyNumber).toBe('10234567')
    expect(result.timestamp).toBeDefined()
    expect(result.companyStatus).toBeDefined()
    expect(result.personResults).toBeDefined()
    expect(result.summary).toBeDefined()
  })

  test('summary counts match person results (correct green/amber/red/notChecked tallies)', () => {
    const submission = makeSubmission()
    const profileResult = makeProfileResult()
    const officersResult = makeOfficersResult()

    const result = validateSubmission(submission, profileResult, officersResult)
    const { summary, personResults } = result

    const greenCount = personResults.filter(r => r.status === 'green').length
    const amberCount = personResults.filter(r => r.status === 'amber').length
    const redCount = personResults.filter(r => r.status === 'red').length
    const notCheckedCount = personResults.filter(r => r.status === 'not-checked').length

    expect(summary.green).toBe(greenCount)
    expect(summary.amber).toBe(amberCount)
    expect(summary.red).toBe(redCount)
    expect(summary.notChecked).toBe(notCheckedCount)
  })

  test('handles submission with no persons array gracefully (empty personResults)', () => {
    const submission = makeSubmission({ persons: [] })
    const profileResult = makeProfileResult()
    const officersResult = makeOfficersResult()

    const result = validateSubmission(submission, profileResult, officersResult)
    expect(result.personResults).toEqual([])
    expect(result.summary.green).toBe(0)
    expect(result.summary.amber).toBe(0)
    expect(result.summary.red).toBe(0)
    expect(result.summary.notChecked).toBe(0)
  })

  test('handles failed officers API result (all validated persons get appropriate status)', () => {
    const submission = makeSubmission()
    const profileResult = makeProfileResult()
    const officersResult = { success: false, data: null, error: { code: 'not_found' }, meta: {} }

    const result = validateSubmission(submission, profileResult, officersResult)
    expect(result.personResults).toBeDefined()
    expect(result.personResults.length).toBe(2)
  })

  test('correctly processes mix of Approved person, Delegated person, Admin user, Basic user', () => {
    const submission = makeSubmission({
      persons: [
        { id: 'app-1000', name: 'Graham King', type: 'Approved person', role: 'Director' },
        { id: 'app-1001', name: 'Rachel Edwards', type: 'Delegated person', role: 'Company Secretary' },
        { id: 'app-1002', name: 'Jane Admin', type: 'Admin user', role: 'Director' },
        { id: 'app-1003', name: 'Bob Basic', type: 'Basic user', role: 'Director' }
      ]
    })
    const profileResult = makeProfileResult()
    const officersResult = makeOfficersResult()

    const result = validateSubmission(submission, profileResult, officersResult)

    // Approved person and Delegated person are validated
    const approved = result.personResults.find(r => r.personId === 'app-1000')
    expect(['green', 'amber', 'red']).toContain(approved.status)

    const delegated = result.personResults.find(r => r.personId === 'app-1001')
    expect(['green', 'amber', 'red']).toContain(delegated.status)

    // Admin user and Basic user are skipped
    const admin = result.personResults.find(r => r.personId === 'app-1002')
    expect(admin.status).toBe('not-checked')

    const basic = result.personResults.find(r => r.personId === 'app-1003')
    expect(basic.status).toBe('not-checked')
  })

  test('person type "Delegated person" IS validated (not skipped)', () => {
    const submission = makeSubmission({
      persons: [
        { id: 'app-1001', name: 'Rachel Edwards', type: 'Delegated person', role: 'Company Secretary' }
      ]
    })
    const profileResult = makeProfileResult()
    const officersResult = makeOfficersResult()

    const result = validateSubmission(submission, profileResult, officersResult)
    const delegated = result.personResults[0]
    expect(delegated.status).not.toBe('not-checked')
  })
})
