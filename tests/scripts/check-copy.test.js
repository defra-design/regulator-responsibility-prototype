const { fragments, netChanges, unagreed } = require('../../scripts/check-copy')

describe('check-copy fragments', () => {
  test('pulls wording from tags and macro params, not markup or code', () => {
    expect(fragments('<h1 class="govuk-heading-l">Assign submissions</h1>')).toEqual(['Assign submissions'])
    expect(fragments('  text: "Save and continue",')).toEqual(['Save and continue'])
    expect(fragments('  hint: { text: "Select all that apply" },')).toEqual(['Select all that apply'])
    expect(fragments('<p>Note: this is a test</p>')).toEqual(['Note: this is a test'])
    expect(fragments('  classes: "govuk-button--secondary",')).toEqual([])
    expect(fragments('{% set rows = [] %}')).toEqual([])
    expect(fragments('<p>{{ org.orgName }}</p>')).toEqual([])
    expect(fragments('  text: "[Button label]",')).toEqual([])
    expect(fragments('    t.captionText,')).toEqual([])
  })
})

describe('check-copy netChanges', () => {
  test('wording that only moved cancels out', () => {
    const diff = ['-<p>Moved text</p>', '+  <p>Moved text</p>'].join('\n')
    expect(netChanges(diff)).toEqual({ added: [], removed: [] })
  })

  test('reworded copy shows as one added and one removed', () => {
    const diff = ['-  text: "Assign to me",', '+  text: "Take this case",'].join('\n')
    expect(netChanges(diff)).toEqual({ added: ['Take this case'], removed: ['Assign to me'] })
  })
})

describe('check-copy unagreed', () => {
  test('wording in an open brief passes, anything else is reported', () => {
    const diff = ['+<h1>Assign submissions</h1>', '+<p>Something nobody asked for</p>'].join('\n')
    const agreed = '| /v4/assign | H1 | Assign submissions | User, 9 Nov |'
    expect(unagreed(diff, agreed)).toEqual({ added: ['Something nobody asked for'], removed: [] })
  })
})

describe('check-copy comments and scripts', () => {
  test('wording inside a multi-line comment or script is ignored', () => {
    const diff = [
      ' {#',
      '+  Explains the layout to the next developer',
      ' #}',
      '+<script>',
      '+  Something here',
      '+</script>',
      '+<p>Real wording</p>'
    ].join('\n')
    expect(netChanges(diff)).toEqual({ added: ['Real wording'], removed: [] })
  })
})
