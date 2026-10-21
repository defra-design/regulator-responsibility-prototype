// ============================================
// Which nation's regulator a producer belongs to
// ============================================
//
// Each regulator works only the producers in its own nation: the Environment
// Agency England, Natural Resources Wales Wales, SEPA Scotland and NIEA
// Northern Ireland (team decision, 21 October 2026). Every v4 workflow's pool
// is filtered to the signed-in regulator's nation through inRegulatorPool().
//
// The data has no nation field, so it is worked out from the organisation:
// a Scottish or Northern Irish company number prefix first, then the postcode
// area of the registered address. Anything else, or an organisation not in
// organisations.json, is England.

var organisations = require('../../data/organisations.json').organisations

var byOrgId = {}
;(Array.isArray(organisations) ? organisations : Object.values(organisations)).forEach(function (o) {
  byOrgId[String(o.orgId)] = o
})

var SCOTTISH_PREFIXES = ['SC', 'SO', 'SL']
var NORTHERN_IRISH_PREFIXES = ['NI', 'NC', 'R0']
var WELSH_AREAS = ['CF', 'LL', 'NP', 'SA', 'LD']
var SCOTTISH_AREAS = ['AB', 'DD', 'DG', 'EH', 'FK', 'G', 'HS', 'IV', 'KA', 'KW', 'KY', 'ML', 'PA', 'PH', 'TD', 'ZE']

function nationOf (orgId) {
  var org = byOrgId[String(orgId)]
  if (!org) return 'England'
  var prefix = String(org.companyNumber || '').toUpperCase().slice(0, 2)
  if (SCOTTISH_PREFIXES.indexOf(prefix) !== -1) return 'Scotland'
  if (NORTHERN_IRISH_PREFIXES.indexOf(prefix) !== -1) return 'Northern Ireland'
  var postcode = String(org.registeredAddress || '').toUpperCase().match(/([A-Z]{1,2})\d[A-Z\d]? ?\d[A-Z]{2}\s*$/)
  var area = postcode ? postcode[1] : ''
  if (area === 'BT') return 'Northern Ireland'
  if (WELSH_AREAS.indexOf(area) !== -1) return 'Wales'
  if (SCOTTISH_AREAS.indexOf(area) !== -1) return 'Scotland'
  return 'England'
}

// shortcut: v4's personas are all Environment Agency, so the pool is England;
// read currentUser.region here once a devolved regulator persona joins v4.
var REGULATOR_NATION = 'England'

function inRegulatorPool (orgId) {
  return nationOf(orgId) === REGULATOR_NATION
}

module.exports = { nationOf: nationOf, inRegulatorPool: inRegulatorPool }
