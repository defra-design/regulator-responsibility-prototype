const fs = require('fs')
const path = require('path')
const { nextStep } = require('../../scripts/brief-status')

const template = fs.readFileSync(path.join(__dirname, '../../briefs/_template.md'), 'utf8')
const file = '2026-11-09-allocation-search.md'
const brief = (status, edits = []) => edits.reduce((md, [a, b]) => md.replace(a, b), template)
  .replace('status: draft', 'status: ' + status)
  .replace('title: [Title]', 'title: Allocation search')

describe('brief-status nextStep', () => {
  test('a new draft starts at section 1', () => {
    expect(nextStep(file, brief('draft'), template)).toContain('section 1 (Context and goal)')
  })

  test('a draft moves to the first section still matching the template', () => {
    const md = brief('draft', [['- **Problem and trigger:**', '- **Problem and trigger:** Admins cannot find a case']])
    expect(nextStep(file, md, template)).toContain('section 2 (Scenarios)')
  })

  test('agreed asks for the before snapshot named after the brief', () => {
    expect(nextStep(file, brief('agreed'), template)).toContain('before-allocation-search')
  })

  test('building lists the scenarios to walk, then moves to close once verification is recorded', () => {
    const md = brief('building', [['| S1 | | | |', '| S1 | No results | Empty state | CWM-04 |']])
    expect(nextStep(file, md, template)).toContain('walk S1')
    const verified = md.replace('- `npm test`:', '- `npm test`: 174 passed')
    expect(nextStep(file, verified, template)).toContain('close')
  })

  test('done briefs are not reported', () => {
    expect(nextStep(file, brief('done'), template)).toBeNull()
  })
})
