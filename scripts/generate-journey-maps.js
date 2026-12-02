// Generates one journey-map HTML doc per team from the workflow's JSON models,
// using the same framework as app/docs/caseworking/flows/direct-registration-journey-map.html
// Usage: node generate-journey-maps.js <models.json> <output-dir>

const fs = require('fs')
const path = require('path')

const [, , modelsPath, outDir] = process.argv
const teams = JSON.parse(fs.readFileSync(modelsPath, 'utf8'))

function esc (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// A source whose doc was deleted keeps its label, unlinked
function link (href, text) {
  return href ? '<a class="govuk-link" href="' + esc(href) + '">' + esc(text) + '</a>' : esc(text)
}

const STAGE_ICON_RULES = [
  [/enrol|regist|applic|nominat/i, 'jm-i-clipboard'],
  [/receiv|alloc|submit|feed|request|refer|trigger|land/i, 'jm-i-inbox'],
  [/check|review|valid|verif|assess|investigat|analys/i, 'jm-i-check-square'],
  [/query|contact|chase|decision|respond|notif|guid|support/i, 'jm-i-message'],
  [/data|report|profile|monitor|score|rag|compar|maintain|build/i, 'jm-i-package'],
  [/sanction|enforc|audit|visit|outcome|certif|fine|escalat|close/i, 'jm-i-award'],
]
const ICON_CYCLE = ['jm-i-clipboard', 'jm-i-inbox', 'jm-i-check-square', 'jm-i-message', 'jm-i-package', 'jm-i-award']

function stageIcon (name, i) {
  for (const [re, icon] of STAGE_ICON_RULES) if (re.test(name)) return icon
  return ICON_CYCLE[i % ICON_CYCLE.length]
}

const EVIDENCE_TAG = {
  good: ['govuk-tag--green', 'Evidence: good'],
  partial: ['govuk-tag--yellow', 'Evidence: partial'],
  thin: ['govuk-tag--red', 'Evidence: thin'],
}

function itemLi (item) {
  let out = '              <li>' + esc(item.text)
  if (item.source || item.sourceLabel) {
    // Section names are quoted. One item on the direct registration map cites
    // "— introduction" unquoted; sourceSectionQuoted: false preserves that
    // rather than silently repunctuating someone's copy.
    const q = item.sourceSectionQuoted === false ? '' : '\''
    const section = item.sourceSection ? ' &mdash; ' + q + esc(item.sourceSection) + q : ''
    out += '\n                <span class="jm-src">' + link(item.source, item.sourceLabel || item.source) + section + '</span>'
  }
  const tags = []
  if (item.provenance === 'inferred') tags.push('<strong class="govuk-tag govuk-tag--yellow">Inferred</strong>')
  if (item.provenance === 'claude') tags.push('<strong class="govuk-tag govuk-tag--purple">Identified by Claude</strong>')
  for (const id of item.userNeedIds || []) tags.push('<strong class="govuk-tag govuk-tag--grey">' + esc(id) + '</strong>')
  if (tags.length) out += '\n                <span class="jm-tags">' + tags.join('') + '</span>'
  return out + '</li>'
}

// A cross-cutting band: one cell spanning every stage column, inside the lane.
function crossBand (laneClass, items, n) {
  if (!items || !items.length) return ''
  return '\n          <div class="jm-cell jm-lane-label jm-lane-label--cross">Across all stages</div>\n' +
    '          <div class="jm-cell ' + laneClass + ' jm-cross-band jm-cell--last" style="grid-column: span ' + n + ';">\n' +
    '            <ul class="jm-items jm-items--row">\n' +
    items.map(itemLi).join('\n') +
    '\n            </ul>\n          </div>'
}

function laneCell (laneClass, items, extraClass, emptyText) {
  const cls = 'jm-cell ' + laneClass + (extraClass ? ' ' + extraClass : '')
  if (!items || !items.length) {
    // An empty string means render nothing at all, not the word "None" —
    // the frontstage lane on the direct registration map leaves gaps blank.
    if (!emptyText) return '          <div class="' + cls + '"></div>'
    return '          <div class="' + cls + '"><p class="jm-empty">' + esc(emptyText) + '</p></div>'
  }
  return '          <div class="' + cls + '">\n            <ul class="jm-items">\n' +
    items.map(i => typeof i === 'string' ? '              <li>' + esc(i) + '</li>' : itemLi(i)).join('\n') +
    '\n            </ul>\n          </div>'
}

function crossItems (items) {
  return items.map(itemLi).join('\n')
}

for (const t of teams) {
  // An archived map's HTML lives in the topic's archive folder, not here.
  // Regenerating it would write a second copy back into the live flows folder
  // and un-archive it, so skip it. Drop the flag to bring the map back.
  if (t.archived) {
    console.log('Skipped ' + t.key + ' (archived)')
    continue
  }
  const m = t.model
  const n = m.stages.length
  const gridStyle = 'grid-template-columns: 130px repeat(' + n + ', minmax(280px, 1fr)); min-width: ' + (130 + n * 280) + 'px;'
  // Every framing element below is optional, because the direct registration
  // map carries none of them: no evidence rating, no scope or summary line, no
  // companion sentence, no gaps. Omit the field and the block is not emitted.
  const evidenceTag = m.evidenceLevel ? (EVIDENCE_TAG[m.evidenceLevel] || EVIDENCE_TAG.partial) : null
  const hasStageGaps = m.stages.some(s => s.gaps && s.gaps.length)
  const title = m.title || (t.name + ' — pEPR journey map')
  const metaDescription = m.metaDescription ||
    ('High-level swimlane journey map of the ' + t.name + '\'s pEPR work: frontstage, backstage, pain points, opportunities and evidence gaps')
  const artifactDate = m.artifactDate || '2026-07-14'
  // Lane empty states. DR is not uniform — its frontstage empties are blank
  // while the others carry text — so each lane's text comes from the model.
  const EMPTY_DEFAULT = {
    frontstage: 'No action at this stage',
    backstage: 'No action at this stage',
    painPoints: 'No research evidence — see evidence gaps',
    opportunities: 'None identified',
    gaps: 'None'
  }
  const emptyFor = lane => (m.emptyText && lane in m.emptyText) ? m.emptyText[lane] : EMPTY_DEFAULT[lane]

  const last = i => (i === n - 1 ? ' jm-cell--last' : '')

  // Optional phase band. Spans must total the stage count or the grid shears
  // sideways with no error, so fail loudly instead.
  const phases = m.phases || []
  if (phases.length) {
    const span = phases.reduce((a, p) => a + p.span, 0)
    if (span !== m.stages.length) {
      throw new Error(t.key + ': phase spans total ' + span + ' but there are ' +
        m.stages.length + ' stages — they must match')
    }
  }
  const phaseRow = phases.length
    ? '          <div class="jm-cell jm-corner"></div>\n' +
      phases.map(p =>
        '          <div class="jm-cell jm-phase-head" style="grid-column: span ' + p.span + ';">' +
        esc(p.label) + '</div>').join('\n') + '\n'
    : ''

  const headerRow = m.stages.map((s, i) =>
    '          <div class="jm-cell jm-stage-head' + last(i) + '">\n' +
    '            <h3 class="govuk-heading-s"><svg class="jm-icon" aria-hidden="true"><use href="#' + stageIcon(s.name, i) + '"/></svg>' + (i + 1) + '. ' + esc(s.name) + '</h3>\n' +
    '            <span class="jm-stage-timing">' + esc(s.timing) + '</span>\n' +
    '            <p class="jm-stage-summary">' + esc(s.summary) + '</p>\n' +
    '          </div>').join('\n')

  const hasPainBand = !!(m.crossCutting.painPoints || []).length
  const hasOppBand = !!(m.crossCutting.opportunities || []).length

  const frontRow = m.stages.map((s, i) => laneCell('jm-lane--frontstage', s.frontstage, last(i).trim() || null, emptyFor('frontstage'))).join('\n')
  const backRow = m.stages.map((s, i) => laneCell('jm-lane--backstage', s.backstage, 'jm-visibility' + last(i), emptyFor('backstage'))).join('\n')
  const painRow = m.stages.map((s, i) => laneCell('jm-lane--pain', s.painPoints, (hasPainBand ? '' : last(i).trim()) || null, emptyFor('painPoints'))).join('\n') +
    crossBand('jm-lane--pain', m.crossCutting.painPoints, n)
  const oppRow = m.stages.map((s, i) => laneCell('jm-lane--opportunity', s.opportunities, (hasOppBand ? '' : last(i).trim()) || null, emptyFor('opportunities'))).join('\n') +
    crossBand('jm-lane--opportunity', m.crossCutting.opportunities, n)
  const gapsRow = hasStageGaps ? m.stages.map((s, i) => laneCell('jm-lane--gap', s.gaps, last(i).trim() || null, emptyFor('gaps'))).join('\n') : ''

  const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>${esc(title)}</title>
  <meta name="description" content="${esc(metaDescription)}">
  <meta name="artifact-type" content="flow-map">
  <meta name="artifact-date" content="${esc(artifactDate)}">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    body { font-family: "GDS Transport", arial, sans-serif; }

    /* Scrolls horizontally only. Deliberately NOT height-capped: the map runs the
       full length of the page so the page's own scrollbar moves it — one scrollbar,
       not a nested one. Don't reintroduce max-height; the header still pins, via
       the script at the foot of the page. */
    .jm-scroll { overflow-x: auto; padding-bottom: 10px; margin-bottom: 30px; }
    .jm-grid {
      display: grid;
      gap: 0;
      border: 1px solid #b1b4b6;
    }
    .jm-cell { padding: 12px; border-right: 1px solid #b1b4b6; border-bottom: 1px solid #b1b4b6; }
    .jm-cell--last { border-right: none; }

    /* Phase grouping band — only rendered when the model declares "phases".
       Groups stages into distinct processes: direct registration groups
       Registration / H2 packaging data / Certificates of compliance. The other
       seven declare none, because each covers a single process and no research
       states a grouping — they get a blue rule above each stage head instead. */
    .jm-phase-head {
      background: #1d70b8;
      color: #ffffff;
      font-weight: 700;
      font-size: 16px;
      border-right: 2px solid #ffffff;
      border-bottom: none;
      position: relative;
      z-index: 3;
      box-sizing: border-box;
      height: 44px;
      padding: 10px 12px;
      line-height: 24px;
    }
    .jm-phase-head:last-child { border-right: none; }

    /* Cross-cutting band — spans every stage column inside a lane */
    .jm-lane-label--cross {
      font-weight: 400;
      font-size: 13px;
      font-style: italic;
      color: #505a5f;
      display: flex;
      align-items: center;
    }
    .jm-cross-band { border-top: 2px dashed #b1b4b6; }
    .jm-items--row {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: 8px;
    }
    .jm-items--row li { flex: 1 1 240px; margin-bottom: 0; }

    /* Corners pin left, so they stay put over the sticky lane labels */
    .jm-corner { background: #ffffff; position: sticky; left: 0; z-index: 4; }

    /* The header block pins to the PAGE as you scroll down, via translateY in the
       script at the foot of the page — CSS sticky can't reach the viewport from
       inside a horizontal scroll container. position/z-index so they paint over
       the lanes they slide across; without JS they simply scroll away. */
    .jm-stage-head { background: #ffffff;${phases.length ? '' : ' border-top: 5px solid #1d70b8;'} position: relative; z-index: 2; }
    .jm-stage-head h3 { margin: 0 0 4px; font-size: 17px; line-height: 1.2; }

    .jm-icon {
      width: 20px; height: 20px;
      vertical-align: -4px;
      margin-right: 6px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      flex-shrink: 0;
    }
    .jm-stage-head .jm-icon { width: 18px; height: 18px; vertical-align: -3px; color: #1d70b8; }
    .jm-icon--frontstage { color: #1d70b8; }
    .jm-icon--backstage { color: #505a5f; }
    .jm-icon--pain { color: #d4351c; }
    .jm-icon--opportunity { color: #00703c; }
    .jm-icon--gap { color: #b35900; }
    .jm-stage-timing { display: block; font-size: 14px; color: #505a5f; margin-bottom: 6px; }
    .jm-stage-summary { font-size: 14px; color: #0b0c0c; margin: 0; line-height: 1.35; }

    .jm-lane-label {
      background: #ffffff;
      font-weight: 700;
      font-size: 15px;
      position: sticky;
      left: 0;
      z-index: 1;
      border-right: 1px solid #b1b4b6;
    }
    .jm-lane-label .jm-lane-sub { display: block; font-weight: 400; font-size: 13px; color: #505a5f; margin-top: 2px; }

    .jm-lane--frontstage { background: #eef4fa; }
    .jm-lane--backstage { background: #f3f2f1; }
    .jm-lane--pain { background: #fbeceb; }
    .jm-lane--opportunity { background: #e9f4ee; }
    .jm-lane--gap { background: #fdf3e8; }

    .jm-visibility { border-top: 3px dashed #505a5f; }

    .jm-items { list-style: none; margin: 0; padding: 0; }
    .jm-items li {
      background: #ffffff;
      border: 1px solid #b1b4b6;
      border-left-width: 4px;
      padding: 8px 10px;
      margin-bottom: 8px;
      font-size: 14px;
      line-height: 1.35;
    }
    .jm-items li:last-child { margin-bottom: 0; }
    .jm-lane--frontstage .jm-items li { border-left-color: #1d70b8; }
    .jm-lane--backstage .jm-items li { border-left-color: #505a5f; }
    .jm-lane--pain .jm-items li { border-left-color: #d4351c; }
    .jm-lane--opportunity .jm-items li { border-left-color: #00703c; }
    .jm-lane--gap .jm-items li { border-left-color: #b35900; }

    .jm-empty { font-size: 14px; color: #505a5f; margin: 0; }

    .jm-src { display: block; font-size: 13px; color: #505a5f; margin-top: 5px; }
    .jm-src a { font-size: 13px; }
    .jm-tags { margin-top: 5px; }
    .jm-tags .govuk-tag { font-size: 12px; padding: 1px 6px; margin-right: 4px; }

    .jm-legend { display: flex; flex-wrap: wrap; gap: 18px; margin-bottom: 10px; }
    .jm-legend span { font-size: 15px; }
    .jm-key { color: #505a5f; margin-bottom: 15px; }
    .jm-key .govuk-tag { font-size: 12px; padding: 1px 6px; }
    .jm-swatch { display: inline-block; width: 14px; height: 14px; margin-right: 6px; vertical-align: -1px; border: 1px solid #b1b4b6; }

    .jm-cross { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .jm-cross .jm-items li { border: 1px solid #b1b4b6; border-left-width: 4px; }
    .jm-cross-pain .jm-items li { border-left-color: #d4351c; }
    .jm-cross-opp .jm-items li { border-left-color: #00703c; }
    @media (max-width: 800px) { .jm-cross { grid-template-columns: 1fr; } }

    /* Evidence gaps read as a plain bullet list — cards are for the swimlane */
    .jm-would { display: block; font-size: 14px; color: #505a5f; margin-top: 4px; }

    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer { display: none; }
      .jm-scroll { overflow-x: visible; }
      .jm-corner, .jm-lane-label { position: static; }
      .jm-corner, .jm-stage-head, .jm-phase-head { transform: none !important; }
    }
  </style>
</head>
<body class="govuk-template__body">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <svg xmlns="http://www.w3.org/2000/svg" style="display: none;" aria-hidden="true">
    <symbol id="jm-i-clipboard" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="1"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6M9 18h4"/></symbol>
    <symbol id="jm-i-inbox" viewBox="0 0 24 24"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></symbol>
    <symbol id="jm-i-check-square" viewBox="0 0 24 24"><path d="m9 11 3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></symbol>
    <symbol id="jm-i-message" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></symbol>
    <symbol id="jm-i-package" viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></symbol>
    <symbol id="jm-i-award" viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></symbol>
    <symbol id="jm-i-user" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></symbol>
    <symbol id="jm-i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></symbol>
    <symbol id="jm-i-alert" viewBox="0 0 24 24"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></symbol>
    <symbol id="jm-i-bulb" viewBox="0 0 24 24"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5"/></symbol>
    <symbol id="jm-i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></symbol>
  </svg>

  <!-- docs-chrome -->

  <div class="govuk-width-container" style="max-width: none; margin-left: 30px; margin-right: 30px;">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          Notes and thinking
        </strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All docs</a>

    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-two-thirds">
          <h1 class="govuk-heading-xl">${esc(title)}</h1>${evidenceTag ? `
          <p class="govuk-body"><strong class="govuk-tag ${evidenceTag[0]}">${evidenceTag[1]}</strong></p>` : ''}${m.scope ? `
          <p class="govuk-body-l">${esc(m.scope)}</p>` : ''}${m.evidenceSummary ? `
          <p class="govuk-body">${esc(m.evidenceSummary)}</p>` : ''}${m.companionMap ? `
          <p class="govuk-body">Pain points are grounded only in user research and the user-needs register. Companion map: <a class="govuk-link" href="${esc(m.companionMap.href)}">${esc(m.companionMap.label)}</a>.</p>` : ''}
        </div>
      </div>

${!(m.scope || m.evidenceSummary) ? '' : `      <h2 class="govuk-heading-l">The journey</h2>
`}

      <div class="jm-legend">
        <span><span class="jm-swatch" style="background: #eef4fa; border-left: 4px solid #1d70b8;"></span>Frontstage &mdash; ${esc(m.frontstageActor.toLowerCase())}</span>
        <span><span class="jm-swatch" style="background: #f3f2f1; border-left: 4px solid #505a5f;"></span>Backstage &mdash; regulator team</span>
        <span><span class="jm-swatch" style="background: #fbeceb; border-left: 4px solid #d4351c;"></span>Pain points</span>
        <span><span class="jm-swatch" style="background: #e9f4ee; border-left: 4px solid #00703c;"></span>Opportunities</span>${hasStageGaps ? '\n        <span><span class="jm-swatch" style="background: #fdf3e8; border-left: 4px solid #b35900;"></span>Evidence gaps</span>' : ''}
      </div>

      <p class="govuk-body-s jm-key">Provenance: a <strong>source link</strong> means a doc states it &mdash; <strong class="govuk-tag govuk-tag--yellow">Inferred</strong> means Claude filled it in and no doc states it${hasStageGaps ? ' &mdash; <strong class="govuk-tag govuk-tag--purple">Identified by Claude</strong> marks a gap this analysis surfaced rather than one the docs record.' : '.'}</p>

      <button type="button" class="govuk-button govuk-button--secondary" data-copy-mural>Copy to Mural</button>

      <div class="jm-scroll" tabindex="0" role="region" aria-label="Journey map swimlane diagram &mdash; scrolls horizontally">
        <div class="jm-grid" style="${gridStyle}">
${phases.length ? '\n          <!-- Phase grouping row -->\n' + phaseRow : ''}
          <!-- Header row -->
          <div class="jm-cell jm-corner"></div>
${headerRow}

          <!-- Frontstage lane -->
          <div class="jm-cell jm-lane-label"><svg class="jm-icon jm-icon--frontstage" aria-hidden="true"><use href="#jm-i-user"/></svg>Frontstage<span class="jm-lane-sub">${esc(m.frontstageActor)}</span></div>
${frontRow}

          <!-- Backstage lane (line of visibility above) -->
          <div class="jm-cell jm-lane-label jm-visibility"><svg class="jm-icon jm-icon--backstage" aria-hidden="true"><use href="#jm-i-settings"/></svg>Backstage<span class="jm-lane-sub">${esc(m.backstageActor || t.name)}</span></div>
${backRow}

          <!-- Pain points lane -->
          <div class="jm-cell jm-lane-label"><svg class="jm-icon jm-icon--pain" aria-hidden="true"><use href="#jm-i-alert"/></svg>Pain points</div>
${painRow}

          <!-- Opportunities lane -->
          <div class="jm-cell jm-lane-label"><svg class="jm-icon jm-icon--opportunity" aria-hidden="true"><use href="#jm-i-bulb"/></svg>Opportunities</div>
${oppRow}
${hasStageGaps ? `
          <!-- Evidence gaps lane -->
          <div class="jm-cell jm-lane-label"><svg class="jm-icon jm-icon--gap" aria-hidden="true"><use href="#jm-i-help"/></svg>Evidence gaps</div>
${gapsRow}
` : ''}
        </div>
      </div>
${!(m.gaps || []).length ? '' : `
      <h2 class="govuk-heading-l govuk-!-margin-top-8">Evidence gaps</h2>
      <p class="govuk-body">What the research does not tell us about this team. A source link means the docs record the limitation; <strong class="govuk-tag govuk-tag--purple" style="font-size: 12px; padding: 1px 6px;">Identified by Claude</strong> means this analysis surfaced it and no one has validated it with users.</p>
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-two-thirds">
          <ul class="govuk-list govuk-list--bullet">
${m.gaps.map(g => {
    let li = '            <li>' + esc(g.text)
    if (g.origin === 'documented' && (g.source || g.sourceLabel)) {
      li += '\n              <span class="jm-src">' + link(g.source, g.sourceLabel || g.source) + (g.sourceSection ? ' &mdash; \'' + esc(g.sourceSection) + '\'' : '') + '</span>'
    } else {
      li += '\n              <span class="jm-tags"><strong class="govuk-tag govuk-tag--purple">Identified by Claude</strong></span>'
    }
    if (g.wouldInform) li += '<span class="jm-would">Would inform: ' + esc(g.wouldInform) + '</span>'
    return li + '</li>'
  }).join('\n')}
          </ul>
        </div>
      </div>
`}
      <h2 class="govuk-heading-l govuk-!-margin-top-8">Sources</h2>
      <ul class="govuk-list govuk-list--bullet">
${m.sources.map(s => '        <li>' + link(s.path, s.label) + '</li>').join('\n')}
      </ul>

    </main>
  </div>

  <script src="/public/javascripts/journey-map.js"></script>

</body>
</html>
`

  const outPath = path.join(outDir, t.key + '-journey-map.html')
  fs.writeFileSync(outPath, html)
  console.log('Wrote ' + outPath + ' (' + m.evidenceLevel + ', ' + n + ' stages, ' + m.gaps.length + ' gaps)')
}
