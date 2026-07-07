const {
  filterAssignedTo,
  excludeActioned,
  sortSeverityFirst,
  filterByProcess,
  taskLabelFor,
  reviewSectionFor,
  buildQueue
} = require('../../app/lib/casework-queue')

// Fixtures — mirror the case shape from casework-engine.buildAllCases()
// (<process>-<orgId>-<period>, process, orgName, severity, signals[]).
var MOCK_CASES = [
  { key: 'packaging-123456-2025', process: 'packaging', orgName: 'Acme Ltd', severity: 'amber', signals: [{ href: '/x' }] },
  { key: 'registration-123456-2025', process: 'registration', orgName: 'Acme Ltd', severity: 'red', signals: [{ href: '/y' }] },
  { key: 'approved-person-123456-2025', process: 'approved-person', orgName: 'Acme Ltd', severity: 'amber', signals: [{ href: '/z' }] },
  { key: 'certificate-789012-2025', process: 'certificate', orgName: 'Beta Co', severity: 'red', signals: [{ href: '/w' }] },
  // Non-flagged case (no signals) — still allocated to cs-cw-01.
  { key: 'packaging-789012-2025', process: 'packaging', orgName: 'Beta Co', severity: null, signals: [] },
  // Assigned to a DIFFERENT caseworker — must never appear in cs-cw-01's queue.
  { key: 'registration-345678-2025', process: 'registration', orgName: 'Gamma Plc', severity: 'red', signals: [{ href: '/g' }] },
  // Unassigned (pool) case — must never appear either.
  { key: 'certificate-345678-2025', process: 'certificate', orgName: 'Gamma Plc', severity: 'amber', signals: [{ href: '/gg' }] }
]

// Process display order (packaging -> registration -> approved-person -> certificate).
var PROCESS_ORDER = ['packaging', 'registration', 'approved-person', 'certificate']

// Assignment map fixture — five cases to cs-cw-01, one to cs-cw-02, one unassigned.
var ASSIGNMENTS = {
  'packaging-123456-2025': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  'registration-123456-2025': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  'approved-person-123456-2025': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  'certificate-789012-2025': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  'packaging-789012-2025': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  'registration-345678-2025': { caseworkerId: 'cs-cw-02', caseworkerName: 'James Okafor' }
}

// ============================================
// QUEUE-01 — allocated-to-me filter + severity-first order
// ============================================

describe('QUEUE-01 filterAssignedTo / sortSeverityFirst', function () {
  test('allocated only — returns only the current caseworker\'s cases', function () {
    var result = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01')
    var keys = result.map(function (c) { return c.key })
    expect(keys).toEqual([
      'packaging-123456-2025',
      'registration-123456-2025',
      'approved-person-123456-2025',
      'certificate-789012-2025',
      'packaging-789012-2025'
    ])
    // The cs-cw-02 case and the unassigned case are absent.
    expect(keys).not.toContain('registration-345678-2025')
    expect(keys).not.toContain('certificate-345678-2025')
  })

  test('severity-first order — red before amber, ties broken by process order', function () {
    var mine = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01')
    var sorted = sortSeverityFirst(mine, PROCESS_ORDER)
    var keys = sorted.map(function (c) { return c.key })
    // Reds first: registration (red) then certificate (red); then ambers by
    // process order: packaging (amber), approved-person (amber); then null last.
    expect(keys).toEqual([
      'registration-123456-2025',
      'certificate-789012-2025',
      'packaging-123456-2025',
      'approved-person-123456-2025',
      'packaging-789012-2025'
    ])
  })

  test('severity-first order does not mutate the input array', function () {
    var mine = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01')
    var before = mine.map(function (c) { return c.key })
    sortSeverityFirst(mine, PROCESS_ORDER)
    var after = mine.map(function (c) { return c.key })
    expect(after).toEqual(before)
  })

  test('accepts a processOrder of objects with a .key for the tie-break', function () {
    var meta = [
      { key: 'packaging' }, { key: 'registration' },
      { key: 'approved-person' }, { key: 'certificate' }
    ]
    var mine = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01')
    var sorted = sortSeverityFirst(mine, meta)
    expect(sorted[0].key).toBe('registration-123456-2025')
  })
})

// ============================================
// QUEUE-02 — task-type label per process
// ============================================

describe('QUEUE-02 taskLabelFor', function () {
  test('task-type label per process — returns the bracketed placeholder + fallback', function () {
    expect(taskLabelFor('packaging')).toBe('[Task label: Review packaging data]')
    expect(taskLabelFor('registration')).toBe('[Task label: Review registration]')
    expect(taskLabelFor('approved-person')).toBe('[Task label: Verify approved person]')
    expect(taskLabelFor('certificate')).toBe('[Task label: Check PRN purchases]')
    // Unknown process falls back to the generic placeholder.
    expect(taskLabelFor('not-a-process')).toBe('[Task label: Review]')
    // Every label is a bracketed placeholder (never final copy).
    expect(taskLabelFor('packaging')).toMatch(/^\[.*\]$/)
  })
})

// ============================================
// QUEUE-03 — no pool / unassigned cases
// ============================================

describe('QUEUE-03 no pool cases', function () {
  test('no pool cases — cases assigned to others or unassigned never appear', function () {
    var queue = buildQueue(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01', [], PROCESS_ORDER)
    var keys = queue.map(function (c) { return c.key })
    // cs-cw-02's case is excluded.
    expect(keys).not.toContain('registration-345678-2025')
    // The unassigned pool case is excluded.
    expect(keys).not.toContain('certificate-345678-2025')
    // Only cs-cw-01's five cases remain.
    expect(queue).toHaveLength(5)
  })
})

// ============================================
// QUEUE-04 — deep-link section map
// ============================================

describe('QUEUE-04 reviewSectionFor', function () {
  test('deep-link section map — maps each process, approved-person plural, certificate view-only', function () {
    expect(reviewSectionFor('packaging')).toBe('packaging')
    expect(reviewSectionFor('registration')).toBe('registration')
    expect(reviewSectionFor('approved-person')).toBe('approved-persons')
    expect(reviewSectionFor('certificate')).toBe('certificate')
    // Unknown process falls back to overview.
    expect(reviewSectionFor('mystery')).toBe('overview')
  })
})

// ============================================
// QUEUE-05 — process filter
// ============================================

describe('QUEUE-05 filterByProcess', function () {
  test('process filter — narrows to the chosen process, falsy returns all, unknown returns none', function () {
    var packaging = filterByProcess(MOCK_CASES, 'packaging')
    expect(packaging.map(function (c) { return c.key })).toEqual([
      'packaging-123456-2025',
      'packaging-789012-2025'
    ])
    // Falsy value returns all cases.
    expect(filterByProcess(MOCK_CASES, undefined)).toHaveLength(MOCK_CASES.length)
    expect(filterByProcess(MOCK_CASES, '')).toHaveLength(MOCK_CASES.length)
    // Unknown value returns an empty set (safe rejection).
    expect(filterByProcess(MOCK_CASES, 'not-a-process')).toEqual([])
  })

  test('does not mutate the input array', function () {
    var before = MOCK_CASES.length
    filterByProcess(MOCK_CASES, 'packaging')
    expect(MOCK_CASES).toHaveLength(before)
  })
})

// ============================================
// QUEUE-06 — actioned exclusion + empty state
// ============================================

describe('QUEUE-06 excludeActioned / buildQueue', function () {
  test('actioned drops out — an actioned key is excluded from the queue', function () {
    var actioned = ['registration-123456-2025']
    var viaExclude = excludeActioned(
      filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01'),
      actioned
    )
    expect(viaExclude.map(function (c) { return c.key })).not.toContain('registration-123456-2025')

    var queue = buildQueue(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01', actioned, PROCESS_ORDER)
    expect(queue.map(function (c) { return c.key })).not.toContain('registration-123456-2025')
    expect(queue).toHaveLength(4)
  })

  test('excludeActioned does not mutate the input array', function () {
    var mine = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01')
    var before = mine.length
    excludeActioned(mine, ['registration-123456-2025'])
    expect(mine).toHaveLength(before)
  })

  test('empty state — an empty allocation set yields an empty queue', function () {
    var queue = buildQueue(MOCK_CASES, {}, 'cs-cw-01', [], PROCESS_ORDER)
    expect(queue).toEqual([])
  })

  test('empty state — all cases actioned yields an empty queue', function () {
    var allKeys = filterAssignedTo(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01').map(function (c) { return c.key })
    var queue = buildQueue(MOCK_CASES, ASSIGNMENTS, 'cs-cw-01', allKeys, PROCESS_ORDER)
    expect(queue).toEqual([])
  })
})
