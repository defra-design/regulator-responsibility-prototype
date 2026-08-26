// ============================================
// COC PERIOD REPORT — THE CHARTS SHEET
// ============================================
//
// The report's rings and a bar chart, as NATIVE Excel charts on a sheet of
// their own, first in the workbook.
//
// WHY THE XML IS HAND-WRITTEN. ExcelJS builds every other sheet in this
// workbook and has no chart support at all — it can place an IMAGE on a sheet
// and nothing more. A picture of a ring is not a chart: it cannot be resized
// without pixelating, recoloured, clicked into, changed to another chart type
// or pointed at a different range, which is most of the reason someone wants
// the report as a spreadsheet rather than as a screenshot.
//
// An .xlsx is a zip of XML parts, so the charts are written as the OOXML parts
// Excel expects and added to the file ExcelJS produced. Nothing here rewrites
// what ExcelJS wrote, apart from one `<drawing>` element on the charts sheet
// and the content-type entries the new parts need.
//
// WHY THE FIGURES ARE ON THE SHEET. Every chart points at cells, not at
// numbers baked into it. A reader can change a figure and watch the chart
// move, sort the block, or point the chart somewhere else — and the numbers
// behind the picture are legible without opening it. The blocks are the same
// figures tables the report page puts beside each ring, in the same order,
// under the same headings.
//
// Exports: buildChartSheet, buildSchemeChartSheet, injectCharts
//
// ============================================

const JSZip = require('jszip')

// The page's chart colours, as hex. Taken from _report-chart.scss, which takes
// them from the GOV.UK palette — met is green and not met is red because
// meeting a recycling obligation or missing it is a pass and a fail, and the
// absence of a submission is grey.
//
// They are repeated here rather than read from the stylesheet because Sass is
// not available to a Node process building a download. If the ring's colours
// change, these change with them.
const COLOURS = {
  green: '00703C',
  red: 'D4351C',
  darkGrey: '505A5F',
  blue: '1D70B8',
  white: 'FFFFFF'
}

// The cancellation reasons take a plain categorical set — they are reasons,
// not a pass and a fail, so the colours mean nothing and only have to be told
// apart. Same list, same order as $app-report-reason-colours in
// _report-chart.scss, so a reason is the same colour in the file as on the
// page: it is keyed by the group's RANK, largest first, in both places.
const REASON_COLOURS = [
  '1D70B8', // blue
  '28A197', // turquoise
  '4C2C92', // purple
  'F47738', // orange
  'D53880', // pink
  'B58840', // brown
  '6F72AF', // light-purple
  '003078' // dark-blue
]

const CHART_SHEET_NAME = 'Charts'

// Where each chart sits on the sheet: to the right of the figures, one under
// another, each the height of its block plus room to breathe. Columns and rows
// are zero-based, as the drawing schema counts them.
const CHART_WIDTH_COLS = 10
const CHART_HEIGHT_ROWS = 20
const CHART_FIRST_COL = 4

function escapeXml (value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * One block of figures on the sheet: a heading, a header row, a row per part,
 * and the whole those parts are shares of.
 *
 * The heading, the column headings and the total's label are the page's own —
 * the ring's heading, its figures table's columns, and the label in the ring's
 * hole — so the sheet and the page name the same figures the same way.
 *
 * @param {Object} block - { heading, statusLabel, countLabel, parts, total }
 * @param {number} startRow - the 1-based row the heading goes on
 * @returns {Object} { rows, catFirst, catLast, seriesNameRow, nextRow }
 */
function buildBlock (block, startRow) {
  const rows = []
  rows.push([block.heading, '', ''])
  rows.push([block.statusLabel, block.countLabel, 'Percentage'])

  const headerRow = startRow + 1
  const firstPartRow = startRow + 2

  block.parts.forEach(function (part) {
    rows.push([part.label, part.count, part.percent + '%'])
  })

  // The whole, on the row under its parts and OUTSIDE the range the chart
  // draws — the ring states it in its hole rather than as a segment, and a
  // fourth arc for the total would be the same producers drawn twice.
  rows.push([block.total.label, block.total.count, '100%'])

  return {
    rows: rows,
    // The heading, the column names and the whole. Bold is the only formatting
    // on this sheet: it is what separates three blocks in one column of cells.
    boldRows: [startRow, headerRow, startRow + rows.length - 1],
    catFirst: firstPartRow,
    catLast: firstPartRow + block.parts.length - 1,
    seriesNameRow: headerRow
  }
}

/**
 * What a population calls its figures.
 *
 * The two reports count different things against different tests — a producer
 * is measured against a recycling obligation, a scheme under Regulation 43 —
 * so each names its count column and its whole in its own words. Everything
 * else about the sheet is the same, which is why there is one builder and two
 * of these rather than two builders.
 *
 * The words are the report page's own, so a figure is called the same thing on
 * the page and in the file.
 */
const PRODUCERS = {
  countLabel: 'Producers',
  totalLabel: 'Total producers',
  totalOf: function (report) { return report.totals.totalProducers }
}

const SCHEMES = {
  countLabel: 'Schemes',
  totalLabel: 'Total schemes',
  totalOf: function (report) { return report.totals.totalSchemes }
}

// Accepted as ONE figure, and what was never sent, taken from the ring's own
// segments rather than counted again.
//
// The first chart is a re-cut of the second, not a separate count: its two bars
// are the ring's three arcs with the two accepted ones added together. Built
// from those segments the two cannot disagree — the counts are the same counts
// and the percentages are the ring's, which are rounded to total 100. Counting
// the population a second time here is how a bar ends up one off a ring drawn
// from the same data.
//
// Accepted is every segment whose key says so, so a population that splits its
// accepted states differently — a scheme is Regulation 43 compliant or not, a
// producer met its recycling obligation or did not — needs nothing added here.
function acceptedAndOutstanding (segments) {
  const sum = function (parts, field) {
    return parts.reduce(function (total, part) { return total + part[field] }, 0)
  }
  const accepted = segments.filter(function (segment) {
    return segment.key.indexOf('accepted') === 0
  })
  const outstanding = segments.filter(function (segment) {
    return segment.key === 'not-submitted'
  })

  return [
    { key: 'accepted', label: 'Accepted', count: sum(accepted, 'count'), percent: sum(accepted, 'percent') },
    { key: 'not-submitted', label: 'Not submitted', count: sum(outstanding, 'count'), percent: sum(outstanding, 'percent') }
  ]
}

/**
 * The charts sheet: the figures, and the charts that point at them.
 *
 * Returns the same { section, name, tabName, count, headers, rows } shape
 * report-workbook.js builds every other sheet in, plus the chart definitions
 * the injection step needs.
 *
 * `headers` is three empty strings rather than column names: this sheet's
 * first row is a block heading, not a header row, so naming columns here would
 * put a header band above a sheet that has three of its own further down.
 *
 * ORDER. Widest first, then narrower. The sheet answers "did it arrive?", then
 * "and was it any good?", then "what did we send back?" — so the two bars open
 * it, the three-state ring follows, and the reasons ring, which is of
 * cancellations rather than of organisations, comes last.
 *
 * @param {Object} report - a producer or scheme view model
 * @param {Object} population - PRODUCERS or SCHEMES
 * @returns {Object} the sheet, with a `charts` array
 */
function buildSheet (report, population) {
  const rows = []
  const charts = []
  const boldRows = []

  function addChart (block, chartSpec) {
    // A blank row BETWEEN blocks, so each reads as its own table. Before the
    // block rather than after, so the sheet does not end on an empty row.
    if (rows.length) rows.push(['', '', ''])

    const built = buildBlock(block, rows.length + 1)
    built.rows.forEach(function (row) { rows.push(row) })
    built.boldRows.forEach(function (row) { boldRows.push(row) })

    const at = charts.length
    charts.push(Object.assign({
      title: block.heading,
      seriesName: block.countLabel,
      seriesNameRef: 'B' + built.seriesNameRow,
      catRef: 'A' + built.catFirst + ':A' + built.catLast,
      valRef: 'B' + built.catFirst + ':B' + built.catLast,
      cats: block.parts.map(function (part) { return part.label }),
      vals: block.parts.map(function (part) { return part.count }),
      anchor: {
        fromCol: CHART_FIRST_COL,
        fromRow: at * (CHART_HEIGHT_ROWS + 2),
        toCol: CHART_FIRST_COL + CHART_WIDTH_COLS,
        toRow: at * (CHART_HEIGHT_ROWS + 2) + CHART_HEIGHT_ROWS
      }
    }, chartSpec))
  }

  const whole = { label: population.totalLabel, count: population.totalOf(report) }

  // The ring colours, keyed by what a segment MEANS rather than by where it
  // sits: accepted and meeting the test is a pass and accepted without meeting
  // it is a fail, on both populations, and the absence of a submission is grey.
  const stateColour = function (segment) {
    return {
      'accepted-met': COLOURS.green,
      'accepted-not-met': COLOURS.red,
      'not-submitted': COLOURS.darkGrey
    }[segment.key] || COLOURS.darkGrey
  }

  // 1. DID IT ARRIVE. Two bars over the whole population — everything that was
  //    accepted, against everything that was never sent.
  addChart({
    heading: 'Total submissions',
    statusLabel: 'Status',
    countLabel: population.countLabel,
    parts: acceptedAndOutstanding(report.segments),
    total: whole
  }, {
    type: 'bar',
    // Blue for accepted because it is neither the pass nor the fail — it is
    // both of them added together, and the ring below splits it into the two.
    colours: [COLOURS.blue, COLOURS.darkGrey]
  })

  // 2. AND WAS IT ANY GOOD. The same whole, split three ways. Every
  //    organisation ends the period in exactly one of these states, so the
  //    three tile the population and the ring cannot misstate the proportion.
  addChart({
    heading: 'Submissions by status',
    statusLabel: 'Status',
    countLabel: population.countLabel,
    parts: report.segments,
    total: whole
  }, {
    type: 'doughnut',
    colours: report.segments.map(stateColour)
  })

  // 3. WHAT DID WE SEND BACK. A ring of CANCELLATIONS, not of organisations: a
  //    reason belongs to a decision, and an organisation cancelled twice for
  //    two reasons appears under both. It is read against its own whole, which
  //    is why this block carries its own total rather than sharing the one
  //    above.
  addChart({
    heading: 'Cancelled submissions',
    statusLabel: 'Reason',
    countLabel: 'Submissions',
    parts: report.cancellationReasonSegments,
    total: {
      label: 'Cancelled submissions',
      count: report.cancelledBreakdown.cancellations
    }
  }, {
    type: 'doughnut',
    // The colours mean nothing here. These are reasons, not a pass and a fail,
    // so they take the page's plain categorical set, keyed by the group's rank.
    colours: report.cancellationReasonSegments.map(function (segment, at) {
      return REASON_COLOURS[at % REASON_COLOURS.length]
    })
  })

  return {
    section: 'charts',
    name: CHART_SHEET_NAME,
    tabName: CHART_SHEET_NAME,
    count: rows.length,
    headers: ['', '', ''],
    rows: rows,
    boldRows: boldRows,
    // Wide enough for the longest state and reason the report has; the counts
    // and the percentages need nothing like as much.
    columnWidths: [46, 14, 14],
    charts: charts
  }
}

/**
 * The direct producers' charts sheet.
 *
 * @param {Object} report - the view model from buildReportViewModel
 * @returns {Object} the sheet, with a `charts` array
 */
function buildChartSheet (report) {
  return buildSheet(report, PRODUCERS)
}

/**
 * The compliance schemes' charts sheet — the same three charts over the
 * population that is judged under Regulation 43 rather than against a
 * recycling obligation.
 *
 * @param {Object} schemeReport - the view model from buildSchemeReportViewModel
 * @returns {Object} the sheet, with a `charts` array
 */
function buildSchemeChartSheet (schemeReport) {
  return buildSheet(schemeReport, SCHEMES)
}

// ============================================
// THE OOXML PARTS
// ============================================
//
// Element ORDER matters in every one of these. The chart schema is a sequence,
// not a set: Excel does not reorder what it is given, it refuses the file and
// offers to repair it. Each builder below is written in schema order and the
// comments say where that order is not obvious.

const NS_CHART = 'http://schemas.openxmlformats.org/drawingml/2006/chart'
const NS_DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const NS_SS_DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing'
const NS_PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'

const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'

// A fill and a white edge on one segment or one bar. The edge is what stops
// two adjacent arcs meeting with no visible seam — the chart colours were
// chosen to contrast with white rather than with each other, which is the same
// reason the ring on the page draws a divider on every boundary.
function pointFill (hex) {
  return '<c:spPr><a:solidFill><a:srgbClr val="' + hex + '"/></a:solidFill>' +
    '<a:ln w="19050"><a:solidFill><a:srgbClr val="' + COLOURS.white + '"/></a:solidFill></a:ln></c:spPr>'
}

// CT_DPt: idx, invertIfNegative, marker, bubble3D, explosion, spPr, ...
function dataPoints (colours, opts) {
  const options = opts || {}
  return colours.map(function (hex, at) {
    return '<c:dPt><c:idx val="' + at + '"/>' +
      (options.invertIfNegative ? '<c:invertIfNegative val="0"/>' : '') +
      (options.bubble3D ? '<c:bubble3D val="0"/>' : '') +
      pointFill(hex) +
      '</c:dPt>'
  }).join('')
}

// The category names and the values, each as a reference to the cells on the
// sheet WITH a cache of what is in them. The reference is what makes the chart
// live — edit a figure and the chart moves. The cache is what a reader sees
// before Excel recalculates, and what a viewer that does not recalculate at
// all shows. Both, always: a reference with no cache opens as an empty chart.
function categoryRef (chart) {
  return '<c:cat><c:strRef><c:f>' + escapeXml(CHART_SHEET_NAME) + '!' +
    absoluteRef(chart.catRef) + '</c:f><c:strCache><c:ptCount val="' +
    chart.cats.length + '"/>' +
    chart.cats.map(function (label, at) {
      return '<c:pt idx="' + at + '"><c:v>' + escapeXml(label) + '</c:v></c:pt>'
    }).join('') +
    '</c:strCache></c:strRef></c:cat>'
}

function valueRef (chart) {
  return '<c:val><c:numRef><c:f>' + escapeXml(CHART_SHEET_NAME) + '!' +
    absoluteRef(chart.valRef) + '</c:f><c:numCache><c:formatCode>General</c:formatCode>' +
    '<c:ptCount val="' + chart.vals.length + '"/>' +
    chart.vals.map(function (value, at) {
      return '<c:pt idx="' + at + '"><c:v>' + value + '</c:v></c:pt>'
    }).join('') +
    '</c:numCache></c:numRef></c:val>'
}

function seriesName (chart) {
  return '<c:tx><c:strRef><c:f>' + escapeXml(CHART_SHEET_NAME) + '!' +
    absoluteRef(chart.seriesNameRef) + '</c:f><c:strCache><c:ptCount val="1"/>' +
    '<c:pt idx="0"><c:v>' + escapeXml(chart.seriesName) + '</c:v></c:pt>' +
    '</c:strCache></c:strRef></c:tx>'
}

// A1:A3 as $A$1:$A$3. Absolute, so a chart does not follow a cell that is
// dragged somewhere else.
function absoluteRef (ref) {
  return ref.split(':').map(function (cell) {
    return cell.replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2')
  }).join(':')
}

function chartTitle (text) {
  return '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p>' +
    '<a:pPr><a:defRPr sz="1400" b="1"/></a:pPr>' +
    '<a:r><a:rPr lang="en-GB" sz="1400" b="1"/><a:t>' + escapeXml(text) + '</a:t></a:r>' +
    '</a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>'
}

/**
 * A ring, as the page draws it.
 *
 * NO DATA LABELS on the arcs. The figures block sits beside the chart and the
 * legend names every group, so a label on each arc is the third copy of the
 * same number; and a label printed on an arc has to be readable against eight
 * different fills, which white is not and black is not either.
 *
 * `holeSize` 55 is the page's ring: a 24px stroke on a 76px radius.
 */
function doughnutChartXml (chart) {
  return XML_DECL +
    '<c:chartSpace xmlns:c="' + NS_CHART + '" xmlns:a="' + NS_DRAWING + '" xmlns:r="' + NS_REL + '">' +
    '<c:roundedCorners val="0"/>' +
    '<c:chart>' +
    chartTitle(chart.title) +
    '<c:plotArea><c:layout/>' +
    '<c:doughnutChart>' +
    '<c:varyColors val="1"/>' +
    '<c:ser>' +
    '<c:idx val="0"/><c:order val="0"/>' +
    seriesName(chart) +
    dataPoints(chart.colours, { bubble3D: true }) +
    categoryRef(chart) +
    valueRef(chart) +
    '</c:ser>' +
    '<c:firstSliceAng val="0"/>' +
    '<c:holeSize val="55"/>' +
    '</c:doughnutChart>' +
    '</c:plotArea>' +
    '<c:legend><c:legendPos val="r"/><c:overlay val="0"/></c:legend>' +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/>' +
    '</c:chart></c:chartSpace>'
}

/**
 * The two-bar chart.
 *
 * Data labels ON here, and off on the rings, because a bar chart puts them
 * outside the bar on the sheet's white background — where one text colour is
 * readable against every fill.
 *
 * No legend: one series, and the two bars are named on the axis underneath.
 */
function barChartXml (chart) {
  const catAxId = 111111111
  const valAxId = 222222222
  return XML_DECL +
    '<c:chartSpace xmlns:c="' + NS_CHART + '" xmlns:a="' + NS_DRAWING + '" xmlns:r="' + NS_REL + '">' +
    '<c:roundedCorners val="0"/>' +
    '<c:chart>' +
    chartTitle(chart.title) +
    '<c:plotArea><c:layout/>' +
    '<c:barChart>' +
    '<c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' +
    '<c:ser>' +
    '<c:idx val="0"/><c:order val="0"/>' +
    seriesName(chart) +
    dataPoints(chart.colours, { invertIfNegative: true }) +
    // CT_DLbls order: numFmt, spPr, txPr, dLblPos, showLegendKey, showVal,
    // showCatName, showSerName, showPercent, showBubbleSize.
    '<c:dLbls><c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/>' +
    '<c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/>' +
    '<c:showBubbleSize val="0"/></c:dLbls>' +
    categoryRef(chart) +
    valueRef(chart) +
    '</c:ser>' +
    '<c:gapWidth val="80"/>' +
    '<c:axId val="' + catAxId + '"/><c:axId val="' + valAxId + '"/>' +
    '</c:barChart>' +
    // Both axes are required and each has to name the other in crossAx, or the
    // chart group has no plot to sit in and the file will not open.
    '<c:catAx><c:axId val="' + catAxId + '"/>' +
    '<c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/>' +
    '<c:tickLblPos val="nextTo"/><c:crossAx val="' + valAxId + '"/><c:crosses val="autoZero"/>' +
    '<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/>' +
    '</c:catAx>' +
    '<c:valAx><c:axId val="' + valAxId + '"/>' +
    '<c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/>' +
    '<c:majorGridlines/><c:numFmt formatCode="General" sourceLinked="1"/>' +
    '<c:tickLblPos val="nextTo"/><c:crossAx val="' + catAxId + '"/><c:crosses val="autoZero"/>' +
    '<c:crossBetween val="between"/>' +
    '</c:valAx>' +
    '</c:plotArea>' +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/>' +
    '</c:chart></c:chartSpace>'
}

function chartXml (chart) {
  return chart.type === 'bar' ? barChartXml(chart) : doughnutChartXml(chart)
}

// The drawing part is the layer between a sheet and the charts on it: it says
// WHERE each one sits, in cells, and points at the chart part by relationship
// id. `editAs="oneCell"` moves a chart with the cells under it but does not
// stretch it when a column is widened.
function drawingXml (charts) {
  return XML_DECL +
    '<xdr:wsDr xmlns:xdr="' + NS_SS_DRAWING + '" xmlns:a="' + NS_DRAWING + '">' +
    charts.map(function (chart, at) {
      const anchor = chart.anchor
      return '<xdr:twoCellAnchor editAs="oneCell">' +
        '<xdr:from><xdr:col>' + anchor.fromCol + '</xdr:col><xdr:colOff>0</xdr:colOff>' +
        '<xdr:row>' + anchor.fromRow + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>' +
        '<xdr:to><xdr:col>' + anchor.toCol + '</xdr:col><xdr:colOff>0</xdr:colOff>' +
        '<xdr:row>' + anchor.toRow + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>' +
        '<xdr:graphicFrame macro="">' +
        '<xdr:nvGraphicFramePr>' +
        '<xdr:cNvPr id="' + (at + 2) + '" name="Chart ' + (at + 1) + '"/>' +
        '<xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>' +
        '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>' +
        '<a:graphic><a:graphicData uri="' + NS_CHART + '">' +
        '<c:chart xmlns:c="' + NS_CHART + '" xmlns:r="' + NS_REL + '" r:id="rId' + (at + 1) + '"/>' +
        '</a:graphicData></a:graphic>' +
        '</xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>'
    }).join('') +
    '</xdr:wsDr>'
}

function drawingRelsXml (charts) {
  return XML_DECL +
    '<Relationships xmlns="' + NS_PKG_REL + '">' +
    charts.map(function (unused, at) {
      return '<Relationship Id="rId' + (at + 1) + '" Type="' + NS_REL + '/chart"' +
        ' Target="../charts/chart' + (at + 1) + '.xml"/>'
    }).join('') +
    '</Relationships>'
}

function sheetRelsXml (drawingFile) {
  return XML_DECL +
    '<Relationships xmlns="' + NS_PKG_REL + '">' +
    '<Relationship Id="rIdDrawing1" Type="' + NS_REL + '/drawing"' +
    ' Target="../drawings/' + drawingFile + '"/>' +
    '</Relationships>'
}

/**
 * Add the charts to the workbook ExcelJS produced.
 *
 * @param {Buffer} buffer - the .xlsx as written by ExcelJS
 * @param {Object} opts - { sheetIndex, charts } — sheetIndex is 1-based and is
 *                        the position the charts sheet was ADDED in, which is
 *                        how ExcelJS names the part (the first sheet added is
 *                        xl/worksheets/sheet1.xml)
 * @returns {Promise<Buffer>} the same workbook with the chart parts in it
 */
async function injectCharts (buffer, opts) {
  const options = opts || {}
  const charts = options.charts || []
  if (!charts.length) return buffer

  const zip = await JSZip.loadAsync(buffer)
  const sheetPath = 'xl/worksheets/sheet' + (options.sheetIndex || 1) + '.xml'
  const sheetFile = zip.file(sheetPath)
  if (!sheetFile) throw new Error('Charts sheet not found at ' + sheetPath)

  const drawingFile = 'drawing1.xml'

  charts.forEach(function (chart, at) {
    zip.file('xl/charts/chart' + (at + 1) + '.xml', chartXml(chart))
  })
  zip.file('xl/drawings/' + drawingFile, drawingXml(charts))
  zip.file('xl/drawings/_rels/' + drawingFile + '.rels', drawingRelsXml(charts))

  // The charts sheet has no hyperlinks and no images, so ExcelJS writes it no
  // relationships file at all — but a sheet that carries a drawing needs one.
  // Merged rather than replaced in case that ever stops being true.
  const relsPath = 'xl/worksheets/_rels/sheet' + (options.sheetIndex || 1) + '.xml.rels'
  const existingRels = zip.file(relsPath)
  if (existingRels) {
    const rels = await existingRels.async('string')
    zip.file(relsPath, rels.replace('</Relationships>',
      '<Relationship Id="rIdDrawing1" Type="' + NS_REL + '/drawing"' +
      ' Target="../drawings/' + drawingFile + '"/></Relationships>'))
  } else {
    zip.file(relsPath, sheetRelsXml(drawingFile))
  }

  // `<drawing>` is near the END of the worksheet sequence — after pageSetup,
  // which is the last thing ExcelJS writes — so appending it immediately
  // before the closing tag puts it in a valid position.
  const sheetXml = await sheetFile.async('string')
  zip.file(sheetPath, sheetXml.replace('</worksheet>',
    '<drawing r:id="rIdDrawing1"/></worksheet>'))

  // Every part in the package has to declare what it is, or Excel does not
  // know how to read it and reports the file as damaged.
  const typesPath = '[Content_Types].xml'
  const types = await zip.file(typesPath).async('string')
  const overrides = charts.map(function (unused, at) {
    return '<Override PartName="/xl/charts/chart' + (at + 1) + '.xml"' +
      ' ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'
  }).join('') +
    '<Override PartName="/xl/drawings/' + drawingFile + '"' +
    ' ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'
  zip.file(typesPath, types.replace('</Types>', overrides + '</Types>'))

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}

module.exports = {
  buildChartSheet,
  buildSchemeChartSheet,
  injectCharts,
  CHART_SHEET_NAME,
  COLOURS,
  REASON_COLOURS,
  escapeXml
}
