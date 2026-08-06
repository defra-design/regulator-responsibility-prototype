// ============================================
// COC PERIOD REPORT — WORKBOOK
// ============================================
//
// The report as an .xlsx with one sheet per tab, so the file opens the same
// shape the page has: four lists, each named, each with its own columns.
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
// Exports: buildReportWorkbook
//
// ============================================

const ExcelJS = require('exceljs')
const cocReport = require('./coc-report')

// One sheet per tab, in the order the tabs appear on the page.
const SHEETS = [
  { section: 'obligations-met', name: 'Obligations met', rows: function (r) { return r.obligationsMetRows } },
  { section: 'obligations-not-met', name: 'Obligations not met', rows: function (r) { return r.obligationsNotMetRows } },
  { section: 'not-submitted', name: 'Not submitted', rows: function (r) { return r.notSubmittedRows } },
  { section: 'cancelled', name: 'Cancelled', rows: function (r) { return r.cancelledRows } }
]

// Excel truncates a column to its set width, so these are generous. Name and
// reason are the two that run long.
const COLUMN_WIDTHS = {
  'Organisation name': 42,
  'Organisation ID': 16,
  'Accepted by': 20,
  'Accepted date': 18,
  'Cancelled by': 20,
  'Cancelled date': 18,
  'Cancelled reason': 38,
  'Re-submitted': 14
}

/**
 * Build the whole report as a workbook.
 *
 * @param {Object} report - the view model from buildReportViewModel
 * @param {Object} opts - { complianceYear, downloadedOn }
 * @returns {Promise<Object>} { filename, body } — body is a Buffer
 */
async function buildReportWorkbook (report, opts) {
  const options = opts || {}
  const complianceYear = options.complianceYear || ''
  const downloadedOn = options.downloadedOn || new Date()

  const workbook = new ExcelJS.Workbook()
  workbook.created = downloadedOn

  SHEETS.forEach(function (sheet) {
    const columns = cocReport.REPORT_COLUMNS[sheet.section]
    const rows = sheet.rows(report) || []
    // The tab label carries its count, as it does on the page, so the shape of
    // the period is readable from the sheet tabs alone.
    const worksheet = workbook.addWorksheet(sheet.name + ' (' + rows.length + ')')

    worksheet.columns = columns.map(function (col) {
      return { header: col.label, key: col.label, width: COLUMN_WIDTHS[col.label] || 20 }
    })

    rows.forEach(function (row) {
      const record = {}
      columns.forEach(function (col) { record[col.label] = col.value(row) })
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

  const pad = function (n) { return String(n).padStart(2, '0') }
  const fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()

  return {
    filename: complianceYear + '-csoc-report-' + fileDate + '.xlsx',
    body: await workbook.xlsx.writeBuffer()
  }
}

module.exports = { buildReportWorkbook }
