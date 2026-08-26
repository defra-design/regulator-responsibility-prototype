// ============================================
// COC PERIOD REPORT — THE FILES, IN THE BROWSER
// ============================================
//
// The report's two downloads shown as pages rather than handed over as files.
// A regulator reviewing the prototype cannot open an .xlsx from it, and would
// not want to open one to answer "what is actually in this?" — so the same
// sheets are rendered with the shared data-table component and the download
// sits on the page as a button.
//
// Nothing here decides what is in a file. The sheets come from
// report-workbook.js and the single sheet from coc-report.js — the same
// functions the downloads themselves go through — so the page cannot show a
// column the file does not carry.
//
// Exports: buildWorkbookFileView, buildFlatFileView
//
// ============================================

/**
 * The workbook as a page: one sheet shown at a time, the rest behind a
 * sub-navigation, as the sheet tabs in a spreadsheet are.
 *
 * @param {Object} preview - from buildReportWorkbookPreview
 * @param {Object} opts - { sheet, downloadUrl, backUrl, populationLabel, sheetUrlFor }
 * @returns {Object} the view model report-file-viewer.njk reads
 */
function buildWorkbookFileView (preview, opts) {
  const options = opts || {}
  const sheets = preview.sheets.map(function (sheet) {
    return {
      id: sheet.section,
      name: sheet.tabName,
      count: sheet.count,
      headers: sheet.headers,
      rows: sheet.rows,
      // Only the charts sheet has these: the figures its charts are drawn
      // from, so the page can draw them too. Every other sheet is cells only.
      blocks: sheet.blocks || null,
      url: options.sheetUrlFor ? options.sheetUrlFor(sheet.section) : null
    }
  })

  // Validated against the sheets themselves rather than trusted from the
  // query — a sheet name off a url is a lookup that can miss.
  const asked = sheets.filter(function (sheet) { return sheet.id === options.sheet })
  const active = asked.length ? asked[0] : sheets[0]

  return {
    filename: preview.filename,
    populationLabel: options.populationLabel,
    downloadUrl: options.downloadUrl,
    backUrl: options.backUrl,
    sheets: sheets,
    activeSheetId: active ? active.id : null,
    sheet: active
  }
}

/**
 * The single sheet as a page. One table, so no sub-navigation.
 *
 * @param {Object} table - from buildFlatReportTable
 * @param {string} filename - from flatReportFilename
 * @param {Object} opts - { downloadUrl, backUrl, populationLabel }
 * @returns {Object} the view model report-file-viewer.njk reads
 */
function buildFlatFileView (table, filename, opts) {
  const options = opts || {}
  return {
    filename: filename,
    populationLabel: options.populationLabel,
    downloadUrl: options.downloadUrl,
    backUrl: options.backUrl,
    sheets: [],
    activeSheetId: null,
    sheet: {
      id: 'single-sheet',
      name: filename,
      count: table.rows.length,
      headers: table.headers,
      rows: table.rows
    }
  }
}

module.exports = { buildWorkbookFileView, buildFlatFileView }
