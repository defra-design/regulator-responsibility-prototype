const { groupTasks } = require('../../app/routes/v2/dashboard')

// Helper to create a minimal task object
function makeTask (overrides = {}) {
  return {
    taskType: 'registration',
    orgName: 'Test Org',
    refNumber: 'R25EP1111111111',
    submissionDate: new Date(2025, 10, 15), // 15 Nov 2025
    daysWaiting: 100,
    priority: { tier: 'on-track', colour: 'blue', label: 'On track' },
    ...overrides
  }
}

describe('groupTasks', () => {
  test('groups tasks by taskType with correct labels (DASH-01)', () => {
    const tasks = [
      makeTask({ taskType: 'registration', orgName: 'Org A' }),
      makeTask({ taskType: 'packaging-data', orgName: 'Org B' }),
      makeTask({ taskType: 'registration', orgName: 'Org C' }),
      makeTask({ taskType: 'approved-person', orgName: 'Org D' }),
      makeTask({ taskType: 'org-details', orgName: 'Org E' })
    ]

    const result = groupTasks(tasks)

    expect(result.grouped['registration'].label).toBe('Registration submissions')
    expect(result.grouped['registration'].tasks).toHaveLength(2)
    expect(result.grouped['packaging-data'].label).toBe('Packaging data submissions')
    expect(result.grouped['packaging-data'].tasks).toHaveLength(1)
    expect(result.grouped['approved-person'].label).toBe('Approved and delegated person applications')
    expect(result.grouped['approved-person'].tasks).toHaveLength(1)
    expect(result.grouped['org-details'].label).toBe('Manage organisation details')
    expect(result.grouped['org-details'].tasks).toHaveLength(1)

    // Each group only contains tasks of that type
    for (const task of result.grouped['registration'].tasks) {
      expect(task.taskType).toBe('registration')
    }
  })

  test('preserves priority sort order within each group (DASH-02)', () => {
    const tasks = [
      makeTask({ taskType: 'registration', orgName: 'Overdue', priority: { tier: 'overdue', colour: 'red', label: 'Overdue' } }),
      makeTask({ taskType: 'registration', orgName: 'Approaching', priority: { tier: 'approaching', colour: 'yellow', label: 'Approaching SLA' } }),
      makeTask({ taskType: 'registration', orgName: 'On track', priority: { tier: 'on-track', colour: 'blue', label: 'On track' } })
    ]

    const result = groupTasks(tasks)
    const regTasks = result.grouped['registration'].tasks

    expect(regTasks[0].priority.tier).toBe('overdue')
    expect(regTasks[1].priority.tier).toBe('approaching')
    expect(regTasks[2].priority.tier).toBe('on-track')
  })

  test('sub-groups tasks by priority tier in byTier', () => {
    const tasks = [
      makeTask({ taskType: 'registration', orgName: 'Overdue 1', priority: { tier: 'overdue', colour: 'red', label: 'Overdue' } }),
      makeTask({ taskType: 'registration', orgName: 'Overdue 2', priority: { tier: 'overdue', colour: 'red', label: 'Overdue' } }),
      makeTask({ taskType: 'registration', orgName: 'On track', priority: { tier: 'on-track', colour: 'blue', label: 'On track' } })
    ]

    const result = groupTasks(tasks)
    const byTier = result.grouped['registration'].byTier

    expect(byTier['overdue']).toHaveLength(2)
    expect(byTier['on-track']).toHaveLength(1)
    expect(byTier['approaching']).toBeUndefined()
  })

  test('returns correct summary counts (DASH-04)', () => {
    const tasks = [
      makeTask({ taskType: 'registration' }),
      makeTask({ taskType: 'registration' }),
      makeTask({ taskType: 'packaging-data' }),
      makeTask({ taskType: 'approved-person' })
    ]

    const result = groupTasks(tasks)

    expect(result.totalCount).toBe(4)
    expect(result.typeCounts).toEqual({
      'registration': 2,
      'packaging-data': 1,
      'approved-person': 1
    })
    expect(result.groupCount).toBe(3)
  })

  test('returns empty structure for empty input', () => {
    const result = groupTasks([])

    expect(result).toEqual({
      grouped: {},
      totalCount: 0,
      typeCounts: {},
      groupCount: 0
    })
  })

  test('formats submissionDate as display string', () => {
    const tasks = [
      makeTask({ submissionDate: new Date(2025, 10, 15) }) // November is month 10
    ]

    const result = groupTasks(tasks)
    const formattedDate = result.grouped['registration'].tasks[0].submissionDateFormatted

    expect(formattedDate).toContain('Nov')
    expect(formattedDate).toContain('2025')
  })

  test('sets fallback text when submissionDate is null', () => {
    const tasks = [
      makeTask({ submissionDate: null })
    ]

    const result = groupTasks(tasks)
    const formattedDate = result.grouped['registration'].tasks[0].submissionDateFormatted

    expect(formattedDate).toBe('Date not available')
  })
})
