const {
  applyAssignment,
  applyUnassign,
  validCaseworker,
  filterKnownKeys,
  stripUnchecked,
  pickerLocalsFor
} = require('../../app/lib/casework-allocation')

// Fixtures — mirror the MOCK_CASEWORKERS shape from casework.js
var MOCK_CASEWORKERS = [
  { id: 'cs-cw-01', name: 'Sarah Sheridan' },
  { id: 'cs-cw-02', name: 'James Okafor' },
  { id: 'cs-cw-03', name: 'Priya Nair' }
]

// Known case keys following the <process>-<orgId>-<period> format
var KNOWN_KEYS = [
  'packaging-123456-2024',
  'registration-123456-2024',
  'packaging-789012-2024',
  'approved-person-123456-2024'
]

// ============================================
// applyAssignment
// ============================================

describe('applyAssignment', function () {
  test('assigns a case to a caseworker', function () {
    var assignments = {}
    var result = applyAssignment(assignments, ['packaging-123456-2024'], MOCK_CASEWORKERS[0])
    expect(result['packaging-123456-2024']).toEqual({
      caseworkerId: 'cs-cw-01',
      caseworkerName: 'Sarah Sheridan'
    })
  })

  test('does not mutate the input map (ALLOC-01)', function () {
    var assignments = {}
    applyAssignment(assignments, ['packaging-123456-2024'], MOCK_CASEWORKERS[0])
    expect(assignments['packaging-123456-2024']).toBeUndefined()
  })

  test('reassign — overwrites an existing entry for a key (ALLOC-02)', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' }
    }
    var result = applyAssignment(assignments, ['packaging-123456-2024'], MOCK_CASEWORKERS[1])
    expect(result['packaging-123456-2024']).toEqual({
      caseworkerId: 'cs-cw-02',
      caseworkerName: 'James Okafor'
    })
  })

  test('assignee separate from status — value object has exactly caseworkerId and caseworkerName (ALLOC-03)', function () {
    var result = applyAssignment({}, ['packaging-123456-2024'], MOCK_CASEWORKERS[0])
    var value = result['packaging-123456-2024']
    expect(Object.keys(value).sort()).toEqual(['caseworkerId', 'caseworkerName'])
  })

  test('batch assign — applies one caseworker to all pending keys (ALLOC-04)', function () {
    var keys = ['packaging-123456-2024', 'registration-123456-2024', 'packaging-789012-2024']
    var result = applyAssignment({}, keys, MOCK_CASEWORKERS[2])
    expect(result['packaging-123456-2024'].caseworkerId).toBe('cs-cw-03')
    expect(result['registration-123456-2024'].caseworkerId).toBe('cs-cw-03')
    expect(result['packaging-789012-2024'].caseworkerId).toBe('cs-cw-03')
  })

  test('preserves existing assignments for untouched keys', function () {
    var assignments = {
      'packaging-789012-2024': { caseworkerId: 'cs-cw-02', caseworkerName: 'James Okafor' }
    }
    var result = applyAssignment(assignments, ['packaging-123456-2024'], MOCK_CASEWORKERS[0])
    expect(result['packaging-789012-2024']).toEqual({
      caseworkerId: 'cs-cw-02',
      caseworkerName: 'James Okafor'
    })
  })
})

// ============================================
// applyUnassign
// ============================================

describe('applyUnassign', function () {
  test('unassign — deletes the case key from the map (ALLOC-02)', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' }
    }
    var result = applyUnassign(assignments, ['packaging-123456-2024'])
    expect(result['packaging-123456-2024']).toBeUndefined()
  })

  test('unassign — no-op for keys not present in the map', function () {
    var assignments = {}
    var result = applyUnassign(assignments, ['packaging-123456-2024'])
    expect(result).toEqual({})
  })

  test('does not mutate the input map on unassign', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' }
    }
    applyUnassign(assignments, ['packaging-123456-2024'])
    // Original must still have the key
    expect(assignments['packaging-123456-2024']).toBeDefined()
  })

  test('unassigns multiple keys in one call', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
      'registration-123456-2024': { caseworkerId: 'cs-cw-02', caseworkerName: 'James Okafor' }
    }
    var result = applyUnassign(assignments, ['packaging-123456-2024', 'registration-123456-2024'])
    expect(result['packaging-123456-2024']).toBeUndefined()
    expect(result['registration-123456-2024']).toBeUndefined()
  })
})

// ============================================
// validCaseworker
// ============================================

describe('validCaseworker', function () {
  test('returns the matching roster object for a known id', function () {
    var result = validCaseworker('cs-cw-02', MOCK_CASEWORKERS)
    expect(result).toEqual({ id: 'cs-cw-02', name: 'James Okafor' })
  })

  test('returns null for an unknown id (T-32-01 whitelist)', function () {
    var result = validCaseworker('not-a-real-id', MOCK_CASEWORKERS)
    expect(result).toBeNull()
  })

  test('returns null for empty string id', function () {
    var result = validCaseworker('', MOCK_CASEWORKERS)
    expect(result).toBeNull()
  })
})

// ============================================
// filterKnownKeys
// ============================================

describe('filterKnownKeys', function () {
  test('returns only keys present in knownKeys (T-32-02)', function () {
    var result = filterKnownKeys(['packaging-123456-2024', 'garbage-key'], KNOWN_KEYS)
    expect(result).toEqual(['packaging-123456-2024'])
  })

  test('drops unknown/garbage keys entirely', function () {
    var result = filterKnownKeys(['garbage-key', 'another-garbage-key-999'], KNOWN_KEYS)
    expect(result).toEqual([])
  })

  test('returns all keys when all are known', function () {
    var result = filterKnownKeys(['packaging-123456-2024', 'registration-123456-2024'], KNOWN_KEYS)
    expect(result).toEqual(['packaging-123456-2024', 'registration-123456-2024'])
  })
})

// ============================================
// stripUnchecked
// ============================================

describe('stripUnchecked', function () {
  test('normalises a single string value to an array', function () {
    var result = stripUnchecked('packaging-123456-2024')
    expect(result).toEqual(['packaging-123456-2024'])
  })

  test('removes _unchecked sentinel from array (ALLOC-04)', function () {
    var result = stripUnchecked(['packaging-123456-2024', '_unchecked'])
    expect(result).toEqual(['packaging-123456-2024'])
  })

  test('handles undefined input (returns empty array)', function () {
    var result = stripUnchecked(undefined)
    expect(result).toEqual([])
  })

  test('filters out falsy values', function () {
    var result = stripUnchecked(['packaging-123456-2024', '', null])
    expect(result).toEqual(['packaging-123456-2024'])
  })

  test('batch assign — filters _unchecked and returns remaining keys', function () {
    var raw = ['packaging-123456-2024', 'registration-123456-2024', '_unchecked']
    var result = stripUnchecked(raw)
    expect(result).toEqual(['packaging-123456-2024', 'registration-123456-2024'])
    expect(result).not.toContain('_unchecked')
  })

  test('returns empty array when only _unchecked is present', function () {
    var result = stripUnchecked(['_unchecked'])
    expect(result).toEqual([])
  })
})

// ============================================
// pickerLocalsFor
// ============================================

describe('pickerLocalsFor', function () {
  test('returns isReassign true and currentCaseworkerId for a single assigned case (D-06)', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' }
    }
    var result = pickerLocalsFor(assignments, ['packaging-123456-2024'])
    expect(result.isReassign).toBe(true)
    expect(result.currentCaseworkerId).toBe('cs-cw-01')
    expect(result.pendingCount).toBe(1)
  })

  test('returns isReassign false and null currentCaseworkerId for a single unassigned case', function () {
    var result = pickerLocalsFor({}, ['packaging-123456-2024'])
    expect(result.isReassign).toBe(false)
    expect(result.currentCaseworkerId).toBeNull()
    expect(result.pendingCount).toBe(1)
  })

  test('returns isReassign false and null for a batch (Pitfall 6 — no pre-select on batches)', function () {
    var assignments = {
      'packaging-123456-2024': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
      'registration-123456-2024': { caseworkerId: 'cs-cw-02', caseworkerName: 'James Okafor' }
    }
    var result = pickerLocalsFor(assignments, ['packaging-123456-2024', 'registration-123456-2024'])
    expect(result.isReassign).toBe(false)
    expect(result.currentCaseworkerId).toBeNull()
    expect(result.pendingCount).toBe(2)
  })
})
