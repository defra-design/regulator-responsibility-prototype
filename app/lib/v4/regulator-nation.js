// ============================================
// Which nation's regulator a producer belongs to
// ============================================
//
// Each regulator works only the producers in its own nation: the Environment
// Agency England, Natural Resources Wales Wales, SEPA Scotland and NIEA
// Northern Ireland (team decision, 21 October 2026). Every v4 workflow's pool
// is filtered to the signed-in regulator's nation through inRegulatorPool().
//
// The nation is stored on each organisation in organisations.json, as
// Waste Organisations' businessCountry (brief 2026-12-13-production-data-shape).
// It was filled from the rule this file used before: a Scottish or Northern
// Irish company number prefix first, then the postcode area of the registered
// address (tests/lib/production-shape.test.js keeps that rule). An
// organisation not in organisations.json is England.

var currentShape = require('../data/current-shape')
var organisations = currentShape.organisations.organisations
var stored = currentShape.raw.organisations.organisations

var byOrgId = {}
;(Array.isArray(organisations) ? organisations : Object.values(organisations)).forEach(function (o) {
  byOrgId[String(o.orgId)] = o
})

var NATIONS = { 'GB-ENG': 'England', 'GB-WLS': 'Wales', 'GB-SCT': 'Scotland', 'GB-NIR': 'Northern Ireland' }

function postcodeArea (org) {
  var postcode = String(org.registeredAddress || '').toUpperCase().match(/([A-Z]{1,2})\d[A-Z\d]? ?\d[A-Z]{2}\s*$/)
  return postcode ? postcode[1] : ''
}

function nationOf (orgId) {
  var org = stored[String(orgId)]
  return (org && NATIONS[org.organisation.businessCountry]) || 'England'
}

// shortcut: v4's personas are all Environment Agency, so the pool is England;
// read currentUser.region here once a devolved regulator persona joins v4.
var REGULATOR_NATION = 'England'

function inRegulatorPool (orgId) {
  return nationOf(orgId) === REGULATOR_NATION
}

// The Environment Agency's 10 areas, as its direct registrant tracker names
// them (Background tab K1:K10), with "and" for "&" (user, 30 Nov 2026).
// The data has no area, so it is worked out from the registered postcode
// area (brief 2026-11-19-allocation-by-region). The mapping is ours, not
// the EA's: Assumption in the brief.
var AREAS = {
  'East Anglia': ['CB', 'CM', 'CO', 'IP', 'NR', 'PE', 'SS'],
  'East Midlands': ['DE', 'LE', 'LN', 'NG', 'NN'],
  North: ['DH', 'DL', 'NE', 'SR', 'TS'],
  'North West': ['BB', 'BL', 'CA', 'CH', 'CW', 'FY', 'L', 'LA', 'M', 'OL', 'PR', 'SK', 'WA', 'WN'],
  'SE - Central East': ['AL', 'E', 'EC', 'EN', 'IG', 'LU', 'N', 'NW', 'RM', 'SG', 'WC', 'WD'],
  'SE - Central West': ['HA', 'HP', 'KT', 'MK', 'OX', 'RG', 'SL', 'SW', 'TW', 'UB', 'W'],
  'SE - South': ['BN', 'BR', 'CR', 'CT', 'DA', 'GU', 'ME', 'PO', 'RH', 'SE', 'SM', 'SO', 'TN'],
  'South West': ['BA', 'BH', 'BS', 'DT', 'EX', 'GL', 'PL', 'SN', 'SP', 'TA', 'TQ', 'TR'],
  'West Midlands': ['B', 'CV', 'DY', 'HR', 'ST', 'SY', 'TF', 'WR', 'WS', 'WV'],
  'Yorks and Humber': ['BD', 'DN', 'HD', 'HG', 'HU', 'HX', 'LS', 'S', 'WF', 'YO']
}
var AREA_NAMES = Object.keys(AREAS)
var AREA_BY_POSTCODE = {}
AREA_NAMES.forEach(function (name) {
  AREAS[name].forEach(function (pc) { AREA_BY_POSTCODE[pc] = name })
})

// The producer's EA area, or null outside England or for an unknown postcode.
function areaOf (orgId) {
  var org = byOrgId[String(orgId)]
  if (!org || nationOf(orgId) !== 'England') return null
  return AREA_BY_POSTCODE[postcodeArea(org)] || null
}

module.exports = { nationOf: nationOf, inRegulatorPool: inRegulatorPool, areaOf: areaOf, AREA_NAMES: AREA_NAMES }
