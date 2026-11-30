// Regenerates the RPD regulators' pain points doc from the spreadsheet
// "Painpoints consolidated - RPD Regulators". Every cell is reproduced verbatim.
//
//   node scripts/generate-pain-points.js "<path to .xlsx>"
//
// It rewrites the contents list, the body and the date of the existing page and
// leaves the page chrome and styles alone.
const fs = require('fs')
const path = require('path')
const ExcelJS = require('exceljs')

const DOC = path.join(__dirname, '../app/docs/cdp-across-journeys/research/rpd-regulators-pain-points.html')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Only the Pain points tab has this column; the Ex pain points tab does not
const DATE = 'Date added (if new)'
const paras = (s) => String(s).split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p class="govuk-body">${esc(p)}</p>`).join('\n')

function cellText (cell) {
  const v = cell.value
  if (v === null || v === undefined) return ''
  if (typeof v !== 'object') return String(v).trim()
  if (v instanceof Date) return v.toLocaleDateString('en-GB', { timeZone: 'UTC' })
  if (v.richText) return v.richText.map((r) => r.text).join('').trim()
  if (v.result !== undefined) return String(v.result).trim()
  if (v.formula) return { formula: v.formula }
  return String(v.text || '').trim()
}

// A sheet as an array of rows, each an array of cell values, blank rows dropped
function readSheet (wb, name) {
  const ws = wb.getWorksheet(name)
  if (!ws) throw new Error(`The spreadsheet has no "${name}" tab`)
  const rows = []
  ws.eachRow({ includeEmpty: false }, (row) => {
    const cells = []
    for (let i = 1; i <= ws.columnCount; i++) cells.push(cellText(row.getCell(i)))
    if (cells.some((c) => c !== '')) rows.push(cells)
  })
  return rows
}

// Rows as objects keyed by the header row, so a moved column cannot shift the data
function asObjects (rows) {
  const head = rows[0]
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])))
}

function labelled (pairs) {
  return pairs.filter(([, v]) => v !== '' && v !== undefined)
    .map(([k, v]) => `<p class="govuk-body"><strong>${esc(k)}</strong><br>${esc(v)}</p>`).join('\n')
}

function painPointRow (p, extra, dated) {
  const notes = [
    p.Notes ? paras(p.Notes) : '',
    labelled([
      ['Manage Account team notes', p['Manage Account team notes']],
      ['Notes from review with MO team', p['Notes from review with MO team']]
    ])
  ].filter(Boolean).join('\n')
  return `                  <tr class="govuk-table__row" id="${slug(p.ID)}">
                    <td class="govuk-table__cell">${esc(p.ID)}</td>${dated ? `
                    <td class="govuk-table__cell">${esc(p[DATE])}</td>` : ''}
                    <td class="govuk-table__cell">${esc(p['Full user pain point'])}
                      <details class="govuk-details govuk-!-margin-top-3 govuk-!-margin-bottom-0">
                        <summary class="govuk-details__summary"><span class="govuk-details__summary-text">Original wording</span></summary>
                        <div class="govuk-details__text">
                          <p class="govuk-body"><strong>Sources:</strong> ${esc(p['Source(s)'])}</p>
${paras(p['Original wording (source and location)'])}
                        </div>
                      </details>
                    </td>
                    <td class="govuk-table__cell">${esc(p['User need ref'])}</td>
                    <td class="govuk-table__cell">${esc(p['Evidence strength'])}</td>
                    <td class="govuk-table__cell">${labelled([
    ['Survey statement (main)', p['Survey statement (main)']],
    ['Survey statements (partial)', p['Survey statements (partial)']],
    ['Other measure', p['Other measure']]
  ])}</td>
                    <td class="govuk-table__cell">${notes}</td>${extra ? `
                    <td class="govuk-table__cell">${p[extra] ? paras(p[extra]) : ''}</td>` : ''}
                  </tr>`
}

function painPointTable (caption, points, extra) {
  const dated = points.length > 0 && DATE in points[0]
  const heads = ['ID', ...(dated ? [DATE] : []), 'Full user pain point', 'User need ref', 'Evidence strength', 'Survey statements and other measure', 'Notes']
  if (extra) heads.push(extra)
  return `            <div class="moj-scrollable-pane" role="region" tabindex="0">
              <table class="govuk-table">
                <caption class="govuk-table__caption govuk-table__caption--m">${esc(caption)}</caption>
                <thead class="govuk-table__head">
                  <tr class="govuk-table__row">
${heads.map((h) => `                    <th scope="col" class="govuk-table__header">${esc(h)}</th>`).join('\n')}
                  </tr>
                </thead>
                <tbody class="govuk-table__body">
${points.map((p) => painPointRow(p, extra, dated)).join('\n')}
                </tbody>
              </table>
            </div>`
}

// A tab that is a plain table followed by one-cell footnotes
function plainTable (caption, rows, countFallback) {
  const head = rows[0]
  // A footnote is one value, alone or repeated across merged cells
  const isNote = (r) => new Set(r.filter((c) => c !== '')).size === 1
  const body = rows.slice(1).filter((r) => !isNote(r))
  const notes = rows.slice(1).filter(isNote).map((r) => r.find((c) => c !== ''))
  const cell = (c, r) => esc(typeof c === 'object' ? countFallback(r) : c)
  return `            <div class="moj-scrollable-pane" role="region" tabindex="0">
              <table class="govuk-table">
                <caption class="govuk-table__caption govuk-table__caption--m">${esc(caption)}</caption>
                <thead class="govuk-table__head">
                  <tr class="govuk-table__row">
${head.map((h) => `                    <th scope="col" class="govuk-table__header">${esc(h)}</th>`).join('\n')}
                  </tr>
                </thead>
                <tbody class="govuk-table__body">
${body.map((r) => `                  <tr class="govuk-table__row">
${r.map((c) => `                    <td class="govuk-table__cell">${cell(c, r)}</td>`).join('\n')}
                  </tr>`).join('\n')}
                </tbody>
              </table>
            </div>
${[...new Set(notes)].map((n) => `            <p class="govuk-body">${esc(n)}</p>`).join('\n')}`
}

async function main () {
  const file = process.argv[2]
  if (!file) throw new Error('Usage: node scripts/generate-pain-points.js "<path to .xlsx>"')
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(file)

  const points = asObjects(readSheet(wb, 'Pain points'))
  const ex = asObjects(readSheet(wb, 'Ex pain points'))
  const themeRows = readSheet(wb, 'Activity themes')
  const themes = asObjects(themeRows).filter((t) => /^[A-Z]{3}$/.test(t.Code))
  const survey = readSheet(wb, 'Survey statements')
  const key = readSheet(wb, 'Key + rules').map((r) => r[0])

  const unknown = points.filter((p) => !themes.some((t) => t['Activity theme'] === p['Activity theme']))
  if (unknown.length) throw new Error(`No activity theme on the Activity themes tab for: ${unknown.map((p) => p.ID).join(', ')}`)

  const sections = themes.map((t) => {
    const mine = points.filter((p) => p['Activity theme'] === t['Activity theme'])
    return { id: slug(t['Activity theme']), title: t['Activity theme'], html: `            <p class="govuk-body">${esc(t['What it covers'])}</p>
${painPointTable(`${t['Activity theme']}: ${mine.length} pain point${mine.length === 1 ? '' : 's'}`, mine)}` }
  })
  sections.push({ id: 'ex-pain-points', title: 'Ex pain points', html: painPointTable(`Ex pain points: ${ex.length}`, ex, 'Final comment') })
  sections.push({ id: 'activity-themes', title: 'Activity themes', html: plainTable('Activity themes', themeRows) })
  // The "main" count for one statement is an uncached formula: COUNTIF of the statement in the main column
  sections.push({ id: 'survey-statements', title: 'Survey statements', html: plainTable('Survey statements', survey,
    (r) => points.filter((p) => p['Survey statement (main)'].includes(r[1])).length) })
  // Key + rules: a title, then short one-line subheadings followed by their paragraphs
  sections.push({ id: 'key', title: 'Key + rules', html: key.slice(1).map((line) =>
    /[.:–]/.test(line) ? `            <p class="govuk-body">${esc(line)}</p>` : `            <h3 class="govuk-heading-m">${esc(line)}</h3>`).join('\n') })

  const name = path.basename(file, path.extname(file))
  const body = `<p class="govuk-body-l">${points.length} pain points from the spreadsheet "${esc(name)}", reproduced as written.</p>

          <div class="govuk-inset-text">The user need refs are as written in the spreadsheet. Some, such as ACC-01, FEE-04 and DAT-02, are not in the <a class="govuk-link" href="/docs/caseworking/research/regulator-user-needs">user needs log</a> in this prototype, and some IDs point to a different need there.</div>

${sections.map((s) => `          <section id="${s.id}">
            <h2 class="govuk-heading-l">${esc(s.title)}</h2>
${s.html}
          </section>`).join('\n\n')}`
  const nav = sections.map((s) => `              <li class="moj-side-navigation__item"><a href="#${s.id}">${esc(s.title)}</a></li>`).join('\n')

  let html = fs.readFileSync(DOC, 'utf8')
  const swap = (re, to) => {
    if (!re.test(html)) throw new Error(`The page no longer has the part matched by ${re}`)
    html = html.replace(re, () => to)
  }
  swap(/(<ol class="moj-side-navigation__list">\n)[\s\S]*?(\n\s*<\/ol>)/, `<ol class="moj-side-navigation__list">\n${nav}\n            </ol>`)
  swap(/<p class="govuk-body-l">[\s\S]*<\/section>/, body)
  swap(/(<meta name="artifact-date" content=")[^"]*"/, `<meta name="artifact-date" content="${new Date().toISOString().slice(0, 10)}"`)
  fs.writeFileSync(DOC, html)
  console.log(`${points.length} pain points, ${ex.length} ex pain points, ${themes.length} themes -> ${path.relative(process.cwd(), DOC)}`)
}

main().catch((e) => { console.error(e.message); process.exit(1) })
