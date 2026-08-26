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
// A file per population, because the page is a tab per population and the two
// are never added together. One file holding both would need a sheet set for
// each and a reader would have to know which half of it to look at.
//
// Exports: buildReportWorkbook, buildSchemeReportWorkbook
//
// ============================================

const ExcelJS = require('exceljs')
const cocReport = require('./coc-report')
const reportCharts = require('./report-charts')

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

  // FIRST, where a workbook is opened: the period at a glance, before the five
  // lists behind it. A reader who wants the shape of the year never has to
  // find it, and a reader who wants the organisations is one tab away.
  //
  // The charts themselves are not ExcelJS's to draw — see report-charts.js —
  // so the sheet is built here with its figures and the charts are added to
  // the finished file below.
  const chartSheet = options.chartSheetFor ? options.chartSheetFor(report) : null
  if (chartSheet) buildChartWorksheet(workbook, chartSheet)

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

  const body = await workbook.xlsx.writeBuffer()

  return {
    filename: workbookFilename(options),
    // The charts sheet was added first, so ExcelJS wrote it as sheet1.xml —
    // which is how the injection finds the sheet to hang the drawing on.
    body: chartSheet
      ? await reportCharts.injectCharts(body, { sheetIndex: 1, charts: chartSheet.charts })
      : body
  }
}

/**
 * The charts sheet's cells.
 *
 * Not built through the loop above: that one is a table under a header row,
 * and this sheet is three blocks of figures with a heading over each. It gets
 * no autofilter and no frozen row for the same reason — there is no single
 * header row here to filter on or to freeze.
 *
 * @param {Object} workbook - the ExcelJS workbook
 * @param {Object} chartSheet - from buildChartSheet
 */
function buildChartWorksheet (workbook, chartSheet) {
  const worksheet = workbook.addWorksheet(chartSheet.tabName)

  worksheet.columns = chartSheet.columnWidths.map(function (width) {
    return { width: width }
  })

  chartSheet.rows.forEach(function (cells) { worksheet.addRow(cells) })
  chartSheet.boldRows.forEach(function (row) {
    worksheet.getRow(row).font = { bold: true }
  })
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
    population: 'direct-producers',
    chartSheetFor: reportCharts.buildChartSheet
  }))
}

/**
 * A population's OTHER file: the whole period on one sheet, one row per
 * organisation, behind the same charts sheet.
 *
 * It was a CSV, which is the right shape for one table of plain text and the
 * wrong one for a chart — a CSV has no sheets to put a chart on and no way to
 * hold a drawing at all. The charts belong on both downloads, so this one is a
 * workbook too: the charts sheet, then the single sheet it has always been.
 *
 * The sheet itself is unchanged — same columns, same order, same rows, built
 * by the same function the CSV was built from.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Array} outcomeRows - from buildCombinedReportRows or ...SchemeRows
 * @param {Object} opts - { complianceYear, downloadedOn, filePrefix,
 *                          chartSheetFor }
 * @returns {Promise<Object>} { filename, body }
 */
async function buildFlatReportWorkbook (report, outcomeRows, opts) {
  const options = opts || {}
  const downloadedOn = options.downloadedOn || new Date()
  const table = cocReport.buildFlatReportTable(report, outcomeRows, options)

  const workbook = new ExcelJS.Workbook()
  workbook.created = downloadedOn

  const chartSheet = (options.chartSheetFor || reportCharts.buildChartSheet)(report)
  buildChartWorksheet(workbook, chartSheet)

  const worksheet = workbook.addWorksheet(FLAT_SHEET_NAME)
  worksheet.columns = table.headers.map(function (label) {
    return { header: label, key: label, width: widthFor(label) }
  })
  table.rows.forEach(function (cells) { worksheet.addRow(cells) })
  worksheet.getRow(1).font = { bold: true }
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: table.headers.length }
  }

  const body = await workbook.xlsx.writeBuffer()

  return {
    // One definition of what this download is called, in coc-report.js, with
    // the extension corrected here — the file is the same report under the
    // same name, and only its format changed.
    filename: cocReport.flatReportFilename(options).replace(/\.csv$/, '.xlsx'),
    body: await reportCharts.injectCharts(body, { sheetIndex: 1, charts: chartSheet.charts })
  }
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
    population: 'compliance-schemes',
    chartSheetFor: reportCharts.buildSchemeChartSheet
  }))
}

module.exports = {
  buildReportWorkbook,
  buildFlatReportWorkbook,
  buildSchemeReportWorkbook
}
