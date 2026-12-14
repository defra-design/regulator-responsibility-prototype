// ============================================
// CSoC case ids: the production case id for each certificate
// ============================================
//
// Production picks a CSoC case by its case id, a ULID (brief
// 2026-11-26-case-management-model.md, D5). The prototype keeps every
// certificate keyed by orgId inside; the all users pages carry the case id in
// their addresses, forms and checkboxes, and translate at the edge.
//
// The case id is the one stored in certificates.json's case wrapper. A
// certificate with no case (nothing submitted) has no case id. An old orgId
// in the aliases gives the case id of the orgId it moved to.

var raw = require('../data/current-shape').raw.certificates

var caseIdByOrgId = {}
var orgIdByCaseId = {}
Object.keys(raw.certificates).forEach(function (orgId) {
  var c = raw.certificates[orgId].case
  if (!c || !c.id) return
  caseIdByOrgId[orgId] = c.id
  orgIdByCaseId[c.id] = orgId
})

function caseIdFor (orgId) {
  var id = String(orgId || '')
  return caseIdByOrgId[id] || caseIdByOrgId[(raw.aliases || {})[id]] || null
}

function orgIdFor (caseId) {
  return orgIdByCaseId[String(caseId || '')] || null
}

module.exports = { caseIdFor: caseIdFor, orgIdFor: orgIdFor }
