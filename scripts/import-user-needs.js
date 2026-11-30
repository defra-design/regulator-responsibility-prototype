// Refreshes the regulator user needs model from a CSV export of the
// "(NEW) User needs by activity" sheet of "User needs log_RPD Regulators".
//
// Usage: node scripts/import-user-needs.js <export.csv>
//        node scripts/generate-user-needs.js
//
// Row 1 of the export holds the column-group labels (USER NEEDS, BUSINESS
// REQUIREMENTS), row 2 the column headings, then one row per need. Cells are
// kept exactly as exported. Each need keeps the prototype status, note, basis
// and older IDs the model already holds for its ID; a new ID is marked
// "Not assessed" for someone to check against the prototype. The source export
// is copied to app/assets/user-needs so the page can offer it for download.
//
// A renumbering of the log (as in October 2026) is not handled here: it needs a
// hand-made mapping from old to new IDs, and the crosswalk kept in the model.

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const modelPath = path.join(root, 'app/docs/caseworking/research/_user-needs.json')
const assetsDir = path.join(root, 'app/assets/user-needs')

const src = process.argv[2]
if (!src) { console.error('Usage: node scripts/import-user-needs.js <export.csv>'); process.exit(1) }

function parseCsv (text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false } else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'))
const rows = parseCsv(fs.readFileSync(src, 'utf8'))
const groupRow = rows[0]
const headRow = rows[1]

// Trailing empty columns are the sheet's padding, not columns
let width = headRow.length
while (width > 0 && headRow[width - 1] === '' && groupRow[width - 1] === '') width--
const columns = headRow.slice(0, width)
columns[0] = 'ID' // the sheet leaves the ID heading cell blank

// A group label spans up to the next label or the role columns
const activityCol = columns.indexOf('Activity')
if (activityCol === -1) { console.error('The sheet has no "Activity" column'); process.exit(1) }
const firstRole = columns.findIndex(function (h) { return /^(Team Leader|Case Worker|RO|STO)\b/.test(h) })
const groups = []
let i = 0
while (i < width) {
  const label = groupRow[i]
  let j = i + 1
  while (j < width && groupRow[j] === '' && !(label && j === firstRole)) j++
  groups.push({ title: label, span: j - i })
  i = j
}

const data = rows.slice(2).filter(function (r) { return r.some(function (c) { return c.trim() }) })
const existing = {}
model.needs.forEach(function (n) { existing[n.id] = n })

const activities = []
const seen = {}
const needs = data.map(function (r, idx) {
  const id = r[0].trim()
  if (!/^[A-Z]+-\d+$/.test(id)) { console.error('Row ' + (idx + 3) + ' has no ID of the form CWM-04: ' + JSON.stringify(r[0])); process.exit(1) }
  if (seen[id]) { console.error('Row ' + (idx + 3) + ' repeats ID ' + id); process.exit(1) }
  seen[id] = true
  const key = id.split('-')[0]
  if (!activities.some(function (a) { return a.key === key })) activities.push({ key: key, title: r[activityCol] })
  const was = existing[id]
  return {
    id: id,
    activityKey: key,
    sourceRow: idx + 3,
    cells: r.slice(0, width),
    supersedes: was ? was.supersedes : [],
    status: was ? was.status : 'Not assessed',
    statusNote: was ? was.statusNote : '',
    statusBasis: was ? was.statusBasis : 'New in the ' + new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + ' log; not yet assessed against the prototype'
  }
})

const gone = model.needs.filter(function (n) { return !seen[n.id] }).map(function (n) { return n.id })
if (gone.length) console.log('Rows no longer in the sheet (dropped from the model): ' + gone.join(', '))
const added = needs.filter(function (n) { return !existing[n.id] }).map(function (n) { return n.id })
if (added.length) console.log('New rows, marked Not assessed: ' + added.join(', '))

const today = new Date().toISOString().slice(0, 10)
const sourceFile = 'user-needs-log-rpd-regulators-new-user-needs-by-activity.csv'
fs.copyFileSync(src, path.join(assetsDir, sourceFile))

model.meta.sourceFile = sourceFile
model.meta.imported = today
model.meta.updated = today
model.columns = columns
model.columnGroups = groups
model.activities = activities
model.needs = needs
fs.writeFileSync(modelPath, JSON.stringify(model, null, 2) + '\n')
console.log('Wrote ' + modelPath + ': ' + needs.length + ' needs, ' + columns.length + ' columns')
console.log('Now run: node scripts/generate-user-needs.js')
