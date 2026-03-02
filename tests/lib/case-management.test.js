const { buildTaskList, groupTasksByOrg } = require('../../app/lib/case-management')

// Fixed date for deterministic testing
const NOW = new Date('2026-02-23T12:00:00Z')

// Helper to create a minimal submission
function makeSubmission (overrides = {}) {
  return {
    orgName: 'Test Org',
    orgId: '111111',
    refNumber: 'R25EP1111111111',
    date: '15 Nov 2025',
    status: 'Pending',
    registrationStatus: 'Pending',
    packagingStatus: 'Pending',
    type: ['large-producer'],
    typeLabel: 'Large producer',
    producerType: 'large',
    persons: [
      {
        id: 'app-1000',
        name: 'Jane Smith',
        type: 'Approved person',
        role: 'Director',
        applicationDate: '15 Nov 2025',
        applicationStatus: 'Pending'
      }
    ],
    ...overrides
  }
}

describe('buildTaskList', () => {
  // --- Edge cases ---

  test('returns empty array when given empty submissions', () => {
    const result = buildTaskList([], NOW)
    expect(result).toEqual([])
  })

  test('returns empty array when no submissions have pending tasks', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    expect(result).toEqual([])
  })

  // --- Registration task extraction ---

  test('extracts a registration task when registrationStatus is Pending', () => {
    const submissions = [
      makeSubmission({
        packagingStatus: 'Accepted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const regTasks = result.filter(t => t.taskType === 'registration')
    expect(regTasks).toHaveLength(1)
    expect(regTasks[0].orgName).toBe('Test Org')
    expect(regTasks[0].orgId).toBe('111111')
    expect(regTasks[0].refNumber).toBe('R25EP1111111111')
  })

  test('does not extract registration task when registrationStatus is not Pending', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const regTasks = result.filter(t => t.taskType === 'registration')
    expect(regTasks).toHaveLength(0)
  })

  test('deduplicates registration tasks by orgId', () => {
    const submissions = [
      makeSubmission({ orgId: '111111', packagingStatus: 'Accepted', persons: [] }),
      makeSubmission({ orgId: '111111', packagingStatus: 'Accepted', persons: [] })
    ]
    const result = buildTaskList(submissions, NOW)
    const regTasks = result.filter(t => t.taskType === 'registration')
    expect(regTasks).toHaveLength(1)
  })

  // --- Packaging data task extraction ---

  test('extracts a packaging-data task when packagingStatus is Pending', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const pkgTasks = result.filter(t => t.taskType === 'packaging-data')
    expect(pkgTasks).toHaveLength(1)
    expect(pkgTasks[0].orgName).toBe('Test Org')
  })

  test('does not extract packaging-data task when packagingStatus is not Pending', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const pkgTasks = result.filter(t => t.taskType === 'packaging-data')
    expect(pkgTasks).toHaveLength(0)
  })

  test('deduplicates packaging-data tasks by orgId', () => {
    const submissions = [
      makeSubmission({ orgId: '222222', registrationStatus: 'Granted', persons: [] }),
      makeSubmission({ orgId: '222222', registrationStatus: 'Granted', persons: [] })
    ]
    const result = buildTaskList(submissions, NOW)
    const pkgTasks = result.filter(t => t.taskType === 'packaging-data')
    expect(pkgTasks).toHaveLength(1)
  })

  // --- Approved person task extraction ---

  test('extracts one approved-person task per person in persons array', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        persons: [
          { id: 'app-1000', name: 'Jane Smith', type: 'Approved person', applicationDate: '15 Nov 2025', applicationStatus: 'Pending' },
          { id: 'app-1001', name: 'John Doe', type: 'Delegated person', applicationDate: '20 Nov 2025', applicationStatus: 'Pending' }
        ]
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const personTasks = result.filter(t => t.taskType === 'approved-person')
    expect(personTasks).toHaveLength(2)
    expect(personTasks.map(t => t.personName).sort()).toEqual(['Jane Smith', 'John Doe'])
  })

  test('approved-person task includes personName and personId', () => {
    const submissions = [
      makeSubmission({
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        persons: [
          { id: 'app-5000', name: 'Alice Brown', type: 'Approved person', applicationDate: '1 Dec 2025', applicationStatus: 'Pending' }
        ]
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const personTask = result.find(t => t.taskType === 'approved-person')
    expect(personTask.personName).toBe('Alice Brown')
    expect(personTask.personId).toBe('app-5000')
  })

  // --- Org details task extraction ---

  test('extracts org-details task when resubmissionStatus is Pending', () => {
    const submissions = [
      makeSubmission({
        status: 'Granted',
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        resubmissionStatus: 'Pending',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const orgTasks = result.filter(t => t.taskType === 'org-details')
    expect(orgTasks).toHaveLength(1)
    expect(orgTasks[0].orgName).toBe('Test Org')
  })

  test('does not extract org-details task when resubmissionStatus is not Pending', () => {
    const submissions = [
      makeSubmission({
        status: 'Granted',
        registrationStatus: 'Granted',
        packagingStatus: 'Accepted',
        resubmissionStatus: 'Accepted',
        persons: []
      })
    ]
    const result = buildTaskList(submissions, NOW)
    const orgTasks = result.filter(t => t.taskType === 'org-details')
    expect(orgTasks).toHaveLength(0)
  })

  // --- Normalised output shape ---

  test('all tasks have normalised fields', () => {
    const submissions = [
      makeSubmission({
        resubmissionStatus: 'Pending',
        status: 'Granted'
      })
    ]
    const result = buildTaskList(submissions, NOW)
    expect(result.length).toBeGreaterThan(0)

    result.forEach(task => {
      expect(task).toHaveProperty('taskType')
      expect(task).toHaveProperty('orgName')
      expect(task).toHaveProperty('orgId')
      expect(task).toHaveProperty('refNumber')
      expect(task).toHaveProperty('submissionDate')
      expect(task).toHaveProperty('daysWaiting')
      expect(task).toHaveProperty('priority')
      expect(task.priority).toHaveProperty('tier')
      expect(task.priority).toHaveProperty('colour')
      expect(task.priority).toHaveProperty('label')
      expect(task).toHaveProperty('personName')
      expect(task).toHaveProperty('personId')
      expect(task).toHaveProperty('typeLabel')
    })
  })

  // --- Age-based urgency (approved-person, org-details) ---

  describe('age-based urgency', () => {
    test('blue (on-track) when age is under 75% of SLA', () => {
      // 15 days old with 28-day SLA => 53.6% => blue
      const now = new Date('2025-11-30T12:00:00Z')
      const submissions = [
        makeSubmission({
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-1000', name: 'Jane Smith', type: 'Approved person', applicationDate: '15 Nov 2025', applicationStatus: 'Pending' }
          ]
        })
      ]
      const result = buildTaskList(submissions, now)
      const task = result.find(t => t.taskType === 'approved-person')
      expect(task.priority.tier).toBe('on-track')
      expect(task.priority.colour).toBe('blue')
    })

    test('yellow (approaching) when age is >= 75% and < 100% of SLA', () => {
      // 22 days old with 28-day SLA => 78.6% => yellow
      const now = new Date('2025-12-07T12:00:00Z')
      const submissions = [
        makeSubmission({
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-1000', name: 'Jane Smith', type: 'Approved person', applicationDate: '15 Nov 2025', applicationStatus: 'Pending' }
          ]
        })
      ]
      const result = buildTaskList(submissions, now)
      const task = result.find(t => t.taskType === 'approved-person')
      expect(task.priority.tier).toBe('approaching')
      expect(task.priority.colour).toBe('yellow')
    })

    test('red (overdue) when age is >= 100% of SLA', () => {
      // 30 days old with 28-day SLA => 107% => red
      const now = new Date('2025-12-15T12:00:00Z')
      const submissions = [
        makeSubmission({
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-1000', name: 'Jane Smith', type: 'Approved person', applicationDate: '15 Nov 2025', applicationStatus: 'Pending' }
          ]
        })
      ]
      const result = buildTaskList(submissions, now)
      const task = result.find(t => t.taskType === 'approved-person')
      expect(task.priority.tier).toBe('overdue')
      expect(task.priority.colour).toBe('red')
    })
  })

  // --- Deadline-based urgency (registration, packaging-data) ---

  describe('deadline-based urgency', () => {
    test('blue (on-track) when well before deadline', () => {
      // Submitted 15 Nov 2025, deadline 1 Apr 2026, now 23 Feb 2026
      // Total window ~137 days, elapsed ~100 days, 73% => blue
      const submissions = [
        makeSubmission({
          packagingStatus: 'Accepted',
          persons: []
        })
      ]
      const result = buildTaskList(submissions, NOW)
      const task = result.find(t => t.taskType === 'registration')
      expect(task.priority.tier).toBe('on-track')
      expect(task.priority.colour).toBe('blue')
    })

    test('yellow (approaching) when close to deadline', () => {
      // Submitted 15 Nov 2025, deadline 1 Apr 2026
      // now=2026-03-15 => elapsed ~120 days, total ~137 days, 87.6% => yellow
      const now = new Date('2026-03-15T12:00:00Z')
      const submissions = [
        makeSubmission({
          packagingStatus: 'Accepted',
          persons: []
        })
      ]
      const result = buildTaskList(submissions, now)
      const task = result.find(t => t.taskType === 'registration')
      expect(task.priority.tier).toBe('approaching')
      expect(task.priority.colour).toBe('yellow')
    })

    test('red (overdue) when past deadline', () => {
      // Submitted 15 Nov 2025, deadline 1 Apr 2026
      // now=2026-04-05 => past deadline => red
      const now = new Date('2026-04-05T12:00:00Z')
      const submissions = [
        makeSubmission({
          packagingStatus: 'Accepted',
          persons: []
        })
      ]
      const result = buildTaskList(submissions, now)
      const task = result.find(t => t.taskType === 'registration')
      expect(task.priority.tier).toBe('overdue')
      expect(task.priority.colour).toBe('red')
    })
  })

  // --- Sorting ---

  describe('sorting', () => {
    test('sorts overdue before approaching before on-track', () => {
      const submissions = [
        // on-track: submitted recently, 28-day SLA
        makeSubmission({
          orgId: '001',
          date: '20 Feb 2026',
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-a', name: 'Person A', type: 'Approved person', applicationDate: '20 Feb 2026', applicationStatus: 'Pending' }
          ]
        }),
        // overdue: submitted long ago, 28-day SLA
        makeSubmission({
          orgId: '002',
          date: '1 Jan 2026',
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-b', name: 'Person B', type: 'Approved person', applicationDate: '1 Jan 2026', applicationStatus: 'Pending' }
          ]
        }),
        // approaching: submitted 22 days ago, 28-day SLA
        makeSubmission({
          orgId: '003',
          date: '1 Feb 2026',
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-c', name: 'Person C', type: 'Approved person', applicationDate: '1 Feb 2026', applicationStatus: 'Pending' }
          ]
        })
      ]
      const result = buildTaskList(submissions, NOW)

      // All are approved-person tasks
      expect(result[0].priority.tier).toBe('overdue')
      expect(result[1].priority.tier).toBe('approaching')
      expect(result[2].priority.tier).toBe('on-track')
    })

    test('within same tier, older tasks come first (daysWaiting descending)', () => {
      const submissions = [
        // Both will be on-track (recent submissions with 28-day SLA)
        makeSubmission({
          orgId: '001',
          date: '18 Feb 2026',
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-a', name: 'Newer Person', type: 'Approved person', applicationDate: '18 Feb 2026', applicationStatus: 'Pending' }
          ]
        }),
        makeSubmission({
          orgId: '002',
          date: '10 Feb 2026',
          registrationStatus: 'Granted',
          packagingStatus: 'Accepted',
          persons: [
            { id: 'app-b', name: 'Older Person', type: 'Approved person', applicationDate: '10 Feb 2026', applicationStatus: 'Pending' }
          ]
        })
      ]
      const result = buildTaskList(submissions, NOW)

      // Both on-track, but older should come first
      expect(result[0].personName).toBe('Older Person')
      expect(result[1].personName).toBe('Newer Person')
      expect(result[0].daysWaiting).toBeGreaterThan(result[1].daysWaiting)
    })
  })
})

// ============================================
// groupTasksByOrg tests
// ============================================

// Helper to create a minimal task object (not a submission)
function makeTask (overrides = {}) {
  return {
    taskType: 'registration',
    orgName: 'Test Org',
    orgId: '111111',
    refNumber: 'R25EP1111111111',
    submissionDate: new Date('2025-11-15'),
    daysWaiting: 100,
    priority: { tier: 'on-track', colour: 'blue', label: 'On track' },
    personName: null,
    personId: null,
    producerType: 'large',
    typeLabel: 'Large producer',
    ...overrides
  }
}

describe('groupTasksByOrg', () => {
  test('returns empty object for empty array', () => {
    const result = groupTasksByOrg([])
    expect(result).toEqual({})
  })

  test('groups tasks by orgId correctly', () => {
    const tasks = [
      makeTask({ orgId: '111111', orgName: 'Org A' }),
      makeTask({ orgId: '222222', orgName: 'Org B' }),
      makeTask({ orgId: '111111', orgName: 'Org A', taskType: 'packaging-data' })
    ]
    const result = groupTasksByOrg(tasks)

    expect(Object.keys(result)).toHaveLength(2)
    expect(result['111111'].orgName).toBe('Org A')
    expect(result['111111'].tasks).toHaveLength(2)
    expect(result['222222'].orgName).toBe('Org B')
    expect(result['222222'].tasks).toHaveLength(1)
  })

  test('creates byType sub-groups', () => {
    const tasks = [
      makeTask({ orgId: '111111', taskType: 'registration' }),
      makeTask({ orgId: '111111', taskType: 'packaging-data' }),
      makeTask({ orgId: '111111', taskType: 'registration' })
    ]
    const result = groupTasksByOrg(tasks)

    expect(result['111111'].byType['registration']).toHaveLength(2)
    expect(result['111111'].byType['packaging-data']).toHaveLength(1)
  })

  test('preserves all tasks (no tasks lost)', () => {
    const tasks = [
      makeTask({ orgId: '111111' }),
      makeTask({ orgId: '222222' }),
      makeTask({ orgId: '111111', taskType: 'approved-person' }),
      makeTask({ orgId: '333333' }),
      makeTask({ orgId: '222222', taskType: 'org-details' })
    ]
    const result = groupTasksByOrg(tasks)

    const totalTasks = Object.values(result).reduce((sum, org) => sum + org.tasks.length, 0)
    expect(totalTasks).toBe(5)
  })

  test('multiple task types for same org appear in correct byType keys', () => {
    const tasks = [
      makeTask({ orgId: '111111', taskType: 'registration' }),
      makeTask({ orgId: '111111', taskType: 'packaging-data' }),
      makeTask({ orgId: '111111', taskType: 'approved-person' }),
      makeTask({ orgId: '111111', taskType: 'org-details' })
    ]
    const result = groupTasksByOrg(tasks)

    const org = result['111111']
    expect(Object.keys(org.byType)).toHaveLength(4)
    expect(org.byType['registration']).toHaveLength(1)
    expect(org.byType['packaging-data']).toHaveLength(1)
    expect(org.byType['approved-person']).toHaveLength(1)
    expect(org.byType['org-details']).toHaveLength(1)
  })

  test('stores orgId, orgName, and typeLabel from first task', () => {
    const tasks = [
      makeTask({ orgId: '111111', orgName: 'First Org', typeLabel: 'Large producer' })
    ]
    const result = groupTasksByOrg(tasks)

    expect(result['111111'].orgId).toBe('111111')
    expect(result['111111'].orgName).toBe('First Org')
    expect(result['111111'].typeLabel).toBe('Large producer')
  })
})
