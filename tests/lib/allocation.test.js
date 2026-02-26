let allocation
try {
  allocation = require('../../app/lib/allocation')
} catch (e) {
  // Module doesn't exist yet — all tests will fail with clear message
  beforeAll(() => {
    throw new Error('app/lib/allocation.js does not exist yet. Create it in Plan 05-01.')
  })
}

const {
  allocationKey,
  getAllocation,
  setAllocation,
  removeAllocation,
  getMemberWorkload,
  initSeedAllocations,
  autoDistribute
} = allocation || {}

// Helper factories

function makeTask (overrides = {}) {
  return {
    refNumber: 'R25EP1111111111',
    taskType: 'registration',
    orgName: 'Test Org',
    orgId: '111111',
    ...overrides
  }
}

function makeTaskWithPerson (overrides = {}) {
  return makeTask({
    taskType: 'approved-person',
    personId: 'app-1000',
    ...overrides
  })
}

const teamMembers = [
  { name: 'Sarah Sheridan', id: 'cs-cw-01' },
  { name: 'James Cooper', id: 'cs-cw-02' }
]

// ============================================
// allocationKey
// ============================================

describe('allocationKey', () => {
  test('returns refNumber:taskType for task without personId', () => {
    const task = makeTask()
    expect(allocationKey(task)).toBe('R25EP1111111111:registration')
  })

  test('returns refNumber:taskType:personId for task with personId', () => {
    const task = makeTaskWithPerson()
    expect(allocationKey(task)).toBe('R25EP1111111111:approved-person:app-1000')
  })

  test('different tasks produce different keys', () => {
    const taskA = makeTask({ refNumber: 'R25EP0000000001', taskType: 'registration' })
    const taskB = makeTask({ refNumber: 'R25EP0000000002', taskType: 'packaging-data' })
    expect(allocationKey(taskA)).not.toBe(allocationKey(taskB))
  })
})

// ============================================
// getAllocation
// ============================================

describe('getAllocation', () => {
  test('returns null when v2-allocations is undefined', () => {
    const sessionData = {}
    const task = makeTask()
    expect(getAllocation(sessionData, task)).toBeNull()
  })

  test('returns null when task is not in allocations', () => {
    const sessionData = { 'v2-allocations': {} }
    const task = makeTask()
    expect(getAllocation(sessionData, task)).toBeNull()
  })

  test('returns memberId when task is allocated', () => {
    const task = makeTask()
    const sessionData = {
      'v2-allocations': {
        'R25EP1111111111:registration': 'cs-cw-01'
      }
    }
    expect(getAllocation(sessionData, task)).toBe('cs-cw-01')
  })

  test('works with personId composite keys', () => {
    const task = makeTaskWithPerson()
    const sessionData = {
      'v2-allocations': {
        'R25EP1111111111:approved-person:app-1000': 'cs-cw-02'
      }
    }
    expect(getAllocation(sessionData, task)).toBe('cs-cw-02')
  })
})

// ============================================
// setAllocation
// ============================================

describe('setAllocation', () => {
  test('creates v2-allocations if undefined and sets entry', () => {
    const sessionData = {}
    setAllocation(sessionData, 'R25EP1111111111:registration', 'cs-cw-01')
    expect(sessionData['v2-allocations']).toEqual({
      'R25EP1111111111:registration': 'cs-cw-01'
    })
  })

  test('adds to existing allocations', () => {
    const sessionData = {
      'v2-allocations': {
        'R25EP0000000001:registration': 'cs-cw-01'
      }
    }
    setAllocation(sessionData, 'R25EP0000000002:packaging-data', 'cs-cw-02')
    expect(sessionData['v2-allocations']).toEqual({
      'R25EP0000000001:registration': 'cs-cw-01',
      'R25EP0000000002:packaging-data': 'cs-cw-02'
    })
  })

  test('overwrites existing allocation for same key', () => {
    const sessionData = {
      'v2-allocations': {
        'R25EP1111111111:registration': 'cs-cw-01'
      }
    }
    setAllocation(sessionData, 'R25EP1111111111:registration', 'cs-cw-02')
    expect(sessionData['v2-allocations']['R25EP1111111111:registration']).toBe('cs-cw-02')
  })
})

// ============================================
// removeAllocation
// ============================================

describe('removeAllocation', () => {
  test('removes allocation entry by key', () => {
    const sessionData = {
      'v2-allocations': {
        'R25EP1111111111:registration': 'cs-cw-01',
        'R25EP0000000002:packaging-data': 'cs-cw-02'
      }
    }
    removeAllocation(sessionData, 'R25EP1111111111:registration')
    expect(sessionData['v2-allocations']).toEqual({
      'R25EP0000000002:packaging-data': 'cs-cw-02'
    })
  })

  test('no-ops gracefully when key does not exist', () => {
    const sessionData = {
      'v2-allocations': {
        'R25EP1111111111:registration': 'cs-cw-01'
      }
    }
    removeAllocation(sessionData, 'nonexistent:key')
    expect(sessionData['v2-allocations']).toEqual({
      'R25EP1111111111:registration': 'cs-cw-01'
    })
  })

  test('no-ops gracefully when v2-allocations is undefined', () => {
    const sessionData = {}
    expect(() => removeAllocation(sessionData, 'R25EP1111111111:registration')).not.toThrow()
  })
})

// ============================================
// getMemberWorkload
// ============================================

describe('getMemberWorkload', () => {
  test('returns zero counts when no allocations exist', () => {
    const sessionData = {}
    const tasks = [makeTask()]
    const result = getMemberWorkload(sessionData, tasks)
    expect(result).toEqual({})
  })

  test('counts tasks per member correctly', () => {
    const tasks = [
      makeTask({ refNumber: 'R25EP0000000001' }),
      makeTask({ refNumber: 'R25EP0000000002' }),
      makeTask({ refNumber: 'R25EP0000000003' })
    ]
    const sessionData = {
      'v2-allocations': {
        'R25EP0000000001:registration': 'cs-cw-01',
        'R25EP0000000002:registration': 'cs-cw-01',
        'R25EP0000000003:registration': 'cs-cw-02'
      }
    }
    const result = getMemberWorkload(sessionData, tasks)
    expect(result['cs-cw-01']).toBe(2)
    expect(result['cs-cw-02']).toBe(1)
  })

  test('ignores allocations for members not in the provided tasks', () => {
    const tasks = [makeTask({ refNumber: 'R25EP0000000001' })]
    const sessionData = {
      'v2-allocations': {
        'R25EP0000000001:registration': 'cs-cw-01',
        'R25EP9999999999:registration': 'cs-cw-99'
      }
    }
    const result = getMemberWorkload(sessionData, tasks)
    expect(result['cs-cw-01']).toBe(1)
    expect(result['cs-cw-99']).toBeUndefined()
  })
})

// ============================================
// initSeedAllocations
// ============================================

describe('initSeedAllocations', () => {
  test('seeds allocations deterministically (round-robin by index)', () => {
    const sessionData = {}
    const tasks = [
      makeTask({ refNumber: 'R25EP0000000001' }),
      makeTask({ refNumber: 'R25EP0000000002' }),
      makeTask({ refNumber: 'R25EP0000000003' }),
      makeTask({ refNumber: 'R25EP0000000004' }),
      makeTask({ refNumber: 'R25EP0000000005' }),
      makeTask({ refNumber: 'R25EP0000000006' })
    ]
    initSeedAllocations(sessionData, tasks, teamMembers)

    const allocs = sessionData['v2-allocations']
    // Index 0, 2, 4 => cs-cw-01; Index 1, 3, 5 => cs-cw-02
    expect(allocs['R25EP0000000001:registration']).toBe('cs-cw-01')
    expect(allocs['R25EP0000000002:registration']).toBe('cs-cw-02')
    expect(allocs['R25EP0000000003:registration']).toBe('cs-cw-01')
    expect(allocs['R25EP0000000004:registration']).toBe('cs-cw-02')
    expect(allocs['R25EP0000000005:registration']).toBe('cs-cw-01')
    expect(allocs['R25EP0000000006:registration']).toBe('cs-cw-02')
  })

  test('only seeds when v2-allocations is undefined (does NOT re-seed when empty object)', () => {
    const sessionData = { 'v2-allocations': {} }
    const tasks = [makeTask()]
    initSeedAllocations(sessionData, tasks, teamMembers)
    // Should not have added anything since v2-allocations already exists (even if empty)
    expect(sessionData['v2-allocations']).toEqual({})
  })

  test('stores result in sessionData v2-allocations', () => {
    const sessionData = {}
    const tasks = [makeTask()]
    initSeedAllocations(sessionData, tasks, teamMembers)
    expect(sessionData['v2-allocations']).toBeDefined()
    expect(typeof sessionData['v2-allocations']).toBe('object')
  })
})

// ============================================
// autoDistribute
// ============================================

describe('autoDistribute', () => {
  test('distributes tasks to lowest-workload member first', () => {
    const unallocated = [
      makeTask({ refNumber: 'R25EP0000000010' })
    ]
    const currentWorkload = { 'cs-cw-01': 5, 'cs-cw-02': 3 }
    const result = autoDistribute(unallocated, currentWorkload, teamMembers, 10)
    // cs-cw-02 has lower workload, so gets the task
    expect(result['R25EP0000000010:registration']).toBe('cs-cw-02')
  })

  test('respects maxCap — skips members at cap', () => {
    const unallocated = [
      makeTask({ refNumber: 'R25EP0000000010' })
    ]
    const currentWorkload = { 'cs-cw-01': 10, 'cs-cw-02': 3 }
    const result = autoDistribute(unallocated, currentWorkload, teamMembers, 10)
    // cs-cw-01 is at cap, so cs-cw-02 gets it
    expect(result['R25EP0000000010:registration']).toBe('cs-cw-02')
  })

  test('returns empty object when all members are at cap', () => {
    const unallocated = [
      makeTask({ refNumber: 'R25EP0000000010' })
    ]
    const currentWorkload = { 'cs-cw-01': 10, 'cs-cw-02': 10 }
    const result = autoDistribute(unallocated, currentWorkload, teamMembers, 10)
    expect(result).toEqual({})
  })

  test('returns empty object when no unallocated tasks', () => {
    const currentWorkload = { 'cs-cw-01': 2, 'cs-cw-02': 3 }
    const result = autoDistribute([], currentWorkload, teamMembers, 10)
    expect(result).toEqual({})
  })

  test('distributes evenly across members with equal workload', () => {
    const unallocated = [
      makeTask({ refNumber: 'R25EP0000000010' }),
      makeTask({ refNumber: 'R25EP0000000011' }),
      makeTask({ refNumber: 'R25EP0000000012' }),
      makeTask({ refNumber: 'R25EP0000000013' })
    ]
    const currentWorkload = { 'cs-cw-01': 0, 'cs-cw-02': 0 }
    const result = autoDistribute(unallocated, currentWorkload, teamMembers, 10)

    // Count allocations per member
    const counts = {}
    Object.values(result).forEach(memberId => {
      counts[memberId] = (counts[memberId] || 0) + 1
    })
    expect(counts['cs-cw-01']).toBe(2)
    expect(counts['cs-cw-02']).toBe(2)
  })

  test('does not mutate input currentWorkload object', () => {
    const unallocated = [
      makeTask({ refNumber: 'R25EP0000000010' }),
      makeTask({ refNumber: 'R25EP0000000011' })
    ]
    const currentWorkload = { 'cs-cw-01': 2, 'cs-cw-02': 3 }
    const originalWorkload = { ...currentWorkload }
    autoDistribute(unallocated, currentWorkload, teamMembers, 10)
    expect(currentWorkload).toEqual(originalWorkload)
  })
})
