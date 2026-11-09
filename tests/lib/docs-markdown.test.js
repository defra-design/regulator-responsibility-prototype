const { render } = require('../../app/lib/docs-markdown')
const { marked } = require('marked')

describe('docs-markdown', () => {
  test('wraps a table in the scrollable pane with GOV.UK classes', () => {
    const { html } = render('| A | B |\n|---|--:|\n| x | 1 |')
    expect(html).toContain('<div class="moj-scrollable-pane" role="region" tabindex="0"><table class="govuk-table">')
    expect(html).toContain('<th scope="col" class="govuk-table__header">A</th>')
    expect(html).toContain('<td class="govuk-table__cell govuk-table__cell--numeric">1</td>')
  })

  test('a table with an empty header row has row headers and no head', () => {
    const { html } = render('| | |\n|---|---|\n| Status | Draft |')
    expect(html).not.toContain('<thead')
    expect(html).toContain('<th scope="row" class="govuk-table__header">Status</th>')
  })

  test('repeated headings get unique ids, and h2s become contents', () => {
    const { html, contents } = render('## Notes\n\n### Sub\n\n## Notes\n\n## [Link](/x) `code`')
    expect(html).toContain('<h2 id="notes">')
    expect(html).toContain('<h2 id="notes-2">')
    expect(contents.map(c => c.id)).toEqual(['notes', 'notes-2', 'link-code'])
    expect(contents[2].text).toBe('Link code')
  })

  test('an image on its own becomes a linked figure with its title as caption', () => {
    const { html } = render('![Alt text](/a.png "The caption")')
    expect(html).toBe('<figure class="app-doc-figure"><a class="govuk-link" href="/a.png"><img src="/a.png" alt="Alt text"></a><figcaption class="app-doc-figure__caption">The caption</figcaption></figure>\n')
  })

  test('does not change the global marked used by the markdown filter', () => {
    render('| A |\n|---|\n| x |')
    expect(marked.parse('| A |\n|---|\n| x |')).not.toContain('moj-scrollable-pane')
  })
})
