// ============================================
// COC PERIOD REPORT — WORKBOOK
// ============================================
//
// The report as an .xlsx with one sheet per tab, so the file opens the same
// shape the page has: five lists, each named, each with its own columns.
//
// A CSV cannot do this. It is one table of plain text — no sheets, no column
// widths, no header formatting — so the whole report in one CSV meant stacking
// four differently-shaped lists under a union of their columns and a Status
// column to tell them apart, with a third of every row blank. The workbook
// drops all of that: each sheet carries only the columns its list actually has.
//
// Columns come from REPORT_COLUMNS in coc-report.js, the same definitions the
// CSV uses, so the two exports cannot describe the same list differently.
//
// The file opens on its data. Both workbooks used to open on a Charts sheet
// carrying the report page's three rings as native Excel charts, which meant
// hand-writing the OOXML chart parts — ExcelJS has no chart support — and
// grafting them onto the file it produced. That is not something a team would
// carry, so the sheet and the code behind it are gone. The figures it held are
// on the report page, which is where they are read.
//
// A file per population, because the page is a tab per population and the two
// are never added together. One file holding both would need a sheet set for
// each and a reader would have to know which half of it to look at.
//
// Exports: buildReportWorkbook, buildSchemeReportWorkbook
//
// ============================================

const ExcelJS = require('exceljs')
const cocReport = require('./coc-report')

// One sheet per tab, in the order the tabs appear on the page.
//
// The two accepted sheets are named for the state they hold, as the page names
// it — with a dash where the page has a colon. That is not a style choice:
// exceljs rejects a colon in a sheet name outright and the download 500s
// rather than producing an odd-looking file.
const SHEETS = [
  { section: 'obligations-met', name: 'Accepted - Met', rows: function (r) { return r.obligationsMetRows } },
  { section: 'obligations-not-met', name: 'Accepted - Not met', rows: function (r) { return r.obligationsNotMetRows } },
  { section: 'not-submitted', name: 'Not submitted', rows: function (r) { return r.notSubmittedRows } },
  // Last, and the only sheet that cuts across the others rather than holding a
  // population of its own. The three above are one row per organisation and
  // between them hold every obligated producer exactly once, so each sheet's
  // length is the figure the ring shows.
  //
  // This one is a subset of those three, not a fourth alongside them: every
  // organisation on it is also on one of them, under the state its cancellation
  // left it in. It carries each producer's decisions in the order they happened
  // and the state it ended in, so the sheet reconciles to the Cancelled column
  // on the page.
  {
    section: 'cancelled',
    name: 'Cancelled (by producer)',
    rows: function (r) { return r.cancelledRows },
    columns: cocReport.submissionHistoryColumns
  },
  // The same cancellations counted the other way: one row per CANCELLATION,
  // not per organisation, so it is never shorter than the sheet above and is
  // longer wherever a producer was cancelled more than once.
  //
  // It is the sheet the reasons ring on the page is a picture of. The sheet
  // above cannot answer "why" — a producer with three cancellations has three
  // reasons and one row there — so the reason lives here, one per row, with
  // nothing summarised away.
  {
    section: 'cancellations',
    name: 'Cancelled (by submission)',
    rows: function (r) { return r.cancellationEvents }
  }
]

// The schemes file, sheet for sheet the same as the producers' above. A scheme
// is judged under Regulation 43 rather than against recycling obligations, so
// only the two outcome sheets are named differently — what they hold is the
// same shape, including the two ways of counting a cancellation.
const SCHEME_SHEETS = [
  { section: 'obligations-met', name: 'Regulation 43 compliant', rows: function (r) { return r.reg43CompliantRows } },
  { section: 'obligations-not-met', name: 'Regulation 43 not compliant', rows: function (r) { return r.reg43NotCompliantRows } },
  { section: 'not-submitted', name: 'Not submitted', rows: function (r) { return r.notSubmittedRows } },
  {
    section: 'cancelled',
    name: 'Cancelled (by scheme)',
    rows: function (r) { return r.cancelledRows },
    columns: cocReport.submissionHistoryColumns
  },
  {
    section: 'cancellations',
    name: 'Cancelled (by submission)',
    rows: function (r) { return r.cancellationEvents }
  }
]

// Excel rejects a sheet name over 31 characters outright — the file will not
// open. "Regulation 43 not compliant" plus a four-figure count is over it.
const MAX_SHEET_NAME = 31

// The single-sheet file's one list. Named from the words the report page uses
// for the download — "all data in one tab" — so the tab a reader lands next to
// is called what the link that got them there called it.
const FLAT_SHEET_NAME = 'All data'

// Excel truncates a column to its set width, so these are generous. Name and
// reason are the two that run long.
const COLUMN_WIDTHS = {
  'Organisation name': 42,
  'Organisation ID': 16,
  'Accepted by': 20,
  'Accepted date': 18,
  'Cancelled by': 20,
  'Cancelled date': 18,
  'Most recent cancellation': 26,
  Cancellation: 14,
  'Cancelled reason': 38,
  'Re-submitted': 14,
  'Contact name': 24,
  'Contact email': 36,
  Journey: 34,
  'Ended on': 20,
  Decisions: 12
}

// The per-decision columns are numbered, so they cannot be listed by name.
// Reason is the one that runs long.
function widthFor (label) {
  if (COLUMN_WIDTHS[label]) return COLUMN_WIDTHS[label]
  if (/^Decision \d+ reason$/.test(label)) return 38
  if (/^Decision \d+ (date|by)$/.test(label)) return 18
  if (/^Decision \d+$/.test(label)) return 14
  return 20
}

/**
 * The workbook's sheets as plain tables — the same rows under the same
 * columns, without Excel.
 *
 * @param {Array} sheets - SHEETS or SCHEME_SHEETS
 * @param {Object} report - the matching view model
 * @returns {Array} [{ section, name, tabName, count, columns, headers, rows }]
 */
function buildSheetTables (sheets, report) {
  return sheets.map(function (sheet) {
    const rows = sheet.rows(report) || []
    // A sheet whose columns depend on its rows builds its own; the rest take
    // the shared definitions the CSV uses.
    const columns = sheet.columns ? sheet.columns(rows) : cocReport.REPORT_COLUMNS[sheet.section]
    return {
      section: sheet.section,
      name: sheet.name,
      count: rows.length,
      columns: columns,
      headers: columns.map(function (col) { return col.label }),
      // The tab label carries its count, as it does on the page, so the shape
      // of the period is readable from the sheet tabs alone.
      tabName: (sheet.name + ' (' + rows.length + ')').slice(0, MAX_SHEET_NAME),
      rows: rows.map(function (row) {
        return columns.map(function (col) { return col.value(row) })
      })
    }
  })
}

/**
 * Build one population's lists as a workbook.
 *
 * @param {Array} sheets - SHEETS or SCHEME_SHEETS
 * @param {Object} report - the matching view model
 * @param {Object} opts - { complianceYear, downloadedOn, population }
 * @returns {Promise<Object>} { filename, body } — body is a Buffer
 */
async function buildWorkbook (sheets, report, opts) {
  const options = opts || {}
  const downloadedOn = options.downloadedOn || new Date()

  const workbook = new ExcelJS.Workbook()
  workbook.created = downloadedOn

  buildSheetTables(sheets, report).forEach(function (sheet) {
    const columns = sheet.columns
    const worksheet = workbook.addWorksheet(sheet.tabName)

    worksheet.columns = columns.map(function (col) {
      return { header: col.label, key: col.label, width: widthFor(col.label) }
    })

    sheet.rows.forEach(function (cells) {
      const record = {}
      columns.forEach(function (col, at) { record[col.label] = cells[at] })
      worksheet.addRow(record)
    })

    // The header row is the only formatting here. It is what makes the sheet
    // usable — bold so it reads as headers, and frozen so it stays put when
    // someone scrolls 295 rows.
    worksheet.getRow(1).font = { bold: true }
    worksheet.views = [{ state: 'frozen', ySplit: 1 }]
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length }
    }
  })

  return {
    filename: workbookFilename(options),
    body: await workbook.xlsx.writeBuffer()
  }
}

/**
 * What the workbook download is called, so the page previewing it can name the
 * file the reader is about to get.
 *
 * The population is in the filename because both files land in the same
 * downloads folder, and "csoc-report" twice tells the reader nothing about
 * which one holds the schemes.
 *
 * @param {Object} opts - { complianceYear, downloadedOn, population }
 * @returns {string}
 */
function workbookFilename (opts) {
  const options = opts || {}
  const downloadedOn = options.downloadedOn || new Date()
  const pad = function (n) { return String(n).padStart(2, '0') }
  const fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()
  return (options.complianceYear || '') + '-csoc-report-' +
    options.population + '-' + fileDate + '.xlsx'
}

/**
 * The direct producers file — four sheets, one per tab on the report.
 *
 * @param {Object} report - the view model from buildReportViewModel
 * @param {Object} opts - { complianceYear, downloadedOn }
 * @returns {Promise<Object>} { filename, body }
 */
function buildReportWorkbook (report, opts) {
  return buildWorkbook(SHEETS, report, Object.assign({}, opts, {
    population: 'direct-producers'
  }))
}

/**
 * One table as a one-sheet workbook.
 *
 * The Excel plumbing every single-sheet download needs — a width per column, a
 * bold frozen header row, an autofilter across the whole header — with the
 * table itself handed in. Shared, so the report's single sheet and the
 * certificate list's Download all cannot format themselves differently.
 *
 * `numericHeaders` names the columns to write as NUMBERS rather than as text.
 * An organisation ID stored as text has to be converted before a formula will
 * touch it, which is a step someone was doing by hand on every download.
 *
 * @param {Object} opts - { sheetName, headers, rows, numericHeaders, filename,
 *                          downloadedOn }. rows are arrays of cells, in the
 *                          order headers gives.
 * @returns {Promise<Object>} { filename, body }
 */
async function buildSingleSheetWorkbook (opts) {
  const options = opts || {}
  const headers = options.headers || []
  const numeric = {}
  ;(options.numericHeaders || []).forEach(function (label) { numeric[label] = true })

  const workbook = new ExcelJS.Workbook()
  workbook.created = options.downloadedOn || new Date()

  const worksheet = workbook.addWorksheet(options.sheetName)
  worksheet.columns = headers.map(function (label) {
    return { header: label, key: label, width: widthFor(label) }
  })

  ;(options.rows || []).forEach(function (cells) {
    worksheet.addRow(cells.map(function (cell, at) {
      // Only where the column asked for it, and only where the cell actually
      // holds a number — a blank stays blank rather than becoming a zero, which
      // would read as a real figure in a column anyone sums.
      if (!numeric[headers[at]]) return cell
      if (cell === null || cell === undefined || cell === '') return cell
      const asNumber = Number(cell)
      return isNaN(asNumber) ? cell : asNumber
    }))
  })

  // Plain integers. Without this Excel is free to show a six-figure ID in
  // scientific notation once the column is narrowed.
  headers.forEach(function (label, at) {
    if (numeric[label]) worksheet.getColumn(at + 1).numFmt = '0'
  })

  worksheet.getRow(1).font = { bold: true }
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headers.length }
  }

  return {
    filename: options.filename,
    body: await workbook.xlsx.writeBuffer()
  }
}

/**
 * A population's OTHER file: the whole period on one sheet, one row per
 * organisation.
 *
 * It was a CSV, and the sheet is the same table it always was — same columns,
 * same order, same rows, built by the same function. It stays a workbook so
 * both downloads off the report page are the same kind of file.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Array} outcomeRows - from buildCombinedReportRows or ...SchemeRows
 * @param {Object} opts - { complianceYear, downloadedOn, filePrefix }
 * @returns {Promise<Object>} { filename, body }
 */
function buildFlatReportWorkbook (report, outcomeRows, opts) {
  const options = opts || {}
  const table = cocReport.buildFlatReportTable(report, outcomeRows, options)

  return buildSingleSheetWorkbook({
    sheetName: FLAT_SHEET_NAME,
    headers: table.headers,
    rows: table.rows,
    downloadedOn: options.downloadedOn,
    // One definition of what this download is called, in coc-report.js, with
    // the extension corrected here — the file is the same report under the
    // same name, and only its format changed.
    filename: cocReport.flatReportFilename(options).replace(/\.csv$/, '.xlsx')
  })
}

/**
 * The compliance schemes file, on the same four sheets.
 *
 * @param {Object} schemeReport - the view model from buildSchemeReportViewModel
 * @param {Object} opts - { complianceYear, downloadedOn }
 * @returns {Promise<Object>} { filename, body }
 */
function buildSchemeReportWorkbook (schemeReport, opts) {
  return buildWorkbook(SCHEME_SHEETS, schemeReport, Object.assign({}, opts, {
    population: 'compliance-schemes'
  }))
}

module.exports = {
  buildReportWorkbook,
  buildFlatReportWorkbook,
  buildSchemeReportWorkbook,
  buildSingleSheetWorkbook
}
