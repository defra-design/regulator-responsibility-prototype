// Error messages show only on the page a failed form POST renders, so edit
// mode must reach POST responses too (app/lib/words-edit.js middleware).
jest.mock('../../app/lib/words-edit-local', () => ({ atThisComputer: () => true }))
const { middleware } = require('../../app/lib/words-edit')
const pageContent = require('../../app/lib/page-content')

const run = method => {
  const res = { locals: {}, render: () => {} }
  let editing
  pageContent.middleware({ path: '/v4/x' }, {}, () => {
    middleware({ method, path: '/v4/x', originalUrl: '/v4/x', session: { data: { 'words-edit': 'on' } } }, res, () => {
      editing = pageContent.store().editing
    })
  })
  return { wordsEdit: res.locals.wordsEdit, editing }
}

describe('words edit: POST responses', () => {
  test('a POST that renders a page (an error) is in edit mode', () => {
    expect(run('POST')).toEqual({ wordsEdit: { on: true, returnTo: '/v4/x' }, editing: true })
  })
  test('other methods are not', () => {
    expect(run('PUT')).toEqual({ wordsEdit: undefined, editing: false })
  })
})
