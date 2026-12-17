// Brief: briefs/2026-12-16-companies-house-data-consistency.md
// Accepted approved people are current officers at Companies House, as
// app/data/companies-house.json (fetched by scripts/sync-companies-house.js) records.
// To refresh after Companies House changes: run the script's fetch, then rewrite --write.

const view = require('../../app/lib/data/current-shape')
const { validatePerson } = require('../../app/lib/person-validator')
const ch = require('../../app/data/companies-house.json').companies
const enrolments = require('../../app/data/enrolments.json').enrolments
const { COMPANIES_HOUSE_TYPES } = require('../../app/routes/v4/cdp-migration')

// Kept as they are (user, 16 Dec 2026; brief S4): the company is not active,
// or has no officer who is a person, so no officer can be the approved person.
const EXCEPTIONS = {
  'app-5067': 'NI699658 dissolved',
  'app-007': 'NI699658 dissolved',
  'app-5337': 'NI699658 dissolved',
  'app-1028': 'SC201867 in administration',
  'app-022': '02923024 dissolved',
  'app-045': 'SC589172 dissolved',
  'app-046': 'SC459941 dissolved',
  'app-5367': 'NI034862 dissolved',
  'app-048': '11301837 dissolved',
  'app-050': '07310060 in liquidation',
  'app-9196': '02674152 in administration',
  'app-20108': '04078537 in administration',
  'app-20332': 'Packcare: placeholder number, not on Companies House',
  'app-20333': 'Northpak: placeholder number, dissolved',
  'app-1021': 'BR015235 UK establishment, no officers',
  'app-9182': 'OC331910 LLP, corporate members only',
  'app-9266': 'SP2059RS registered society, no officers',
  'app-20016': 'OC380622 LLP, corporate members only'
}

const records = view.fresh('submissions').concat(enrolments)

test('every Companies House type has a Companies House number', () => {
  const missing = records
    .filter(s => COMPANIES_HOUSE_TYPES.includes(s.organisationType) && !s.companiesHouseNumber)
    .map(s => s.orgId + ' ' + s.orgName)
  expect([...new Set(missing)]).toEqual([])
})

test('every organisation number is in companies-house.json', () => {
  const orgs = Object.values(view.fresh('organisations').organisations)
  expect(orgs.filter(o => o.companyNumber && !ch[o.companyNumber]).map(o => o.orgId)).toEqual([])
})

test('every accepted approved person is a current officer of their company, in that role, as the pages check it', () => {
  const wrong = []
  records.forEach(s => (s.persons || []).forEach(p => {
    if (p.type !== 'Approved person' || p.applicationStatus !== 'Accepted' || !s.companiesHouseNumber || EXCEPTIONS[p.id]) return
    const c = ch[s.companiesHouseNumber]
    const active = c && c.profile && ['active', 'open'].includes(c.profile.company_status)
    // Same officers, in Companies House order, as app/lib/companies-house.js gives the pages.
    const officers = active ? c.officers.filter(o => !o.resigned_on).map(o => ({ name: o.name, role: o.officer_role })) : []
    if (validatePerson(p, officers).status !== 'green') wrong.push(p.id + ' ' + p.name + ' (' + p.role + ') at ' + s.orgId + ' ' + s.companiesHouseNumber)
  }))
  expect([...new Set(wrong)]).toEqual([])
})

test('no auto-approved person is an exception (user, 16 Dec 2026)', () => {
  const verified = require('../../app/data/v4-companies-house-checks.json').new
  expect(Object.keys(EXCEPTIONS).filter(id => verified[id] && verified[id].check === 'verified')).toEqual([])
})

test('every organisation name is its Companies House name (case, punctuation and Ltd/Limited aside)', () => {
  const norm = s => s.toUpperCase().replace(/\bLTD\b/g, 'LIMITED').replace(/\bPLC\b/g, 'PUBLIC LIMITED COMPANY').replace(/[^A-Z0-9]/g, '')
  const orgs = Object.values(view.fresh('organisations').organisations)
  const differ = orgs.filter(o => ch[o.companyNumber] && ch[o.companyNumber].profile && norm(ch[o.companyNumber].profile.company_name) !== norm(o.orgName))
  expect(differ.map(o => o.orgId + ' ' + o.orgName)).toEqual([])
})
