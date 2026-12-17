// ============================================
// PERSON VALIDATOR
// ============================================
//
// Compares submitted person data against Companies House officer
// records, producing structured match/mismatch/partial-match results.
//
// Pure function module -- no side effects, no API calls, no session access.
// Takes submission data + CH API responses as inputs and returns
// structured results ready for template rendering.
//
// Exports: parseChName, parseSubmittedName, namesMatch, mapRole,
//          buildCompanyStatus, validatePerson, validateSubmission
//
// ============================================

// ============================================
// CONSTANTS
// ============================================

const TITLES = [
  'mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'professor',
  'sir', 'dame', 'lord', 'lady', 'rev', 'reverend'
]

const SUFFIXES = [
  'obe', 'mbe', 'cbe', 'dbe', 'kbe', 'gbe', 'qc', 'kc',
  'jp', 'mp', 'phd', 'dphil', 'ma', 'msc', 'bsc', 'ba',
  'fca', 'aca', 'esq', 'jr', 'sr', 'ii', 'iii'
]

const ROLE_MAP = {
  'director': 'director',
  'managing director': 'director',
  'operations director': 'director',
  'compliance director': 'director',
  'environmental director': 'director',
  'innovation director': 'director',
  'partnership director': 'director',
  'consulting director': 'director',
  'recovery director': 'director',
  'enterprise director': 'director',
  'solutions director': 'director',
  'specialist director': 'director',
  'alliance director': 'director',
  'group director': 'director',
  'advisory director': 'director',
  'chief executive': 'director',
  'company secretary': 'secretary',
  'head of operations': 'director',
  'head of compliance': 'director',
  'senior manager': 'director',
  'owner': 'director',
  'proprietor': 'director',
  'member': 'llp-member'
}

// ============================================
// NAME PARSING
// ============================================

/**
 * Parse CH officer name "SURNAME, Forename [Middle]" to { forename, surname }.
 * Middle names are ignored -- only the first forename token is kept.
 *
 * @param {string} chName - Officer name in CH format
 * @returns {{ forename: string, surname: string }}
 */
function parseChName (chName) {
  if (!chName || typeof chName !== 'string' || !chName.trim()) {
    return { forename: '', surname: '' }
  }

  const parts = chName.split(',')

  if (parts.length < 2) {
    return { forename: '', surname: parts[0].trim().toLowerCase() }
  }

  const surname = parts[0].trim().toLowerCase()
  const forenameParts = parts[1].trim().toLowerCase().split(/\s+/)
  const forename = forenameParts[0] || ''

  return { forename, surname }
}

/**
 * Parse submitted name "Forename [Middle] Surname" to { forename, surname }.
 * Strips common titles and suffixes. Preserves hyphens.
 * Middle names are ignored -- first remaining token is forename, last is surname.
 *
 * @param {string} name - Submitted person name
 * @returns {{ forename: string, surname: string }}
 */
function parseSubmittedName (name) {
  if (!name || typeof name !== 'string' || !name.trim()) {
    return { forename: '', surname: '' }
  }

  let tokens = name.trim().toLowerCase().split(/\s+/)

  // Strip leading titles
  while (tokens.length > 0 && TITLES.includes(tokens[0])) {
    tokens.shift()
  }

  // Strip trailing suffixes
  while (tokens.length > 0 && SUFFIXES.includes(tokens[tokens.length - 1])) {
    tokens.pop()
  }

  if (tokens.length === 0) return { forename: '', surname: '' }
  if (tokens.length === 1) return { forename: '', surname: tokens[0] }

  return { forename: tokens[0], surname: tokens[tokens.length - 1] }
}

/**
 * Compare a submitted name against a CH officer name for equality
 * after normalisation.
 *
 * @param {string} submittedName - Name from submission
 * @param {string} chOfficerName - Name from CH in "SURNAME, Forename" format
 * @returns {boolean}
 */
function namesMatch (submittedName, chOfficerName) {
  const sub = parseSubmittedName(submittedName)
  const ch = parseChName(chOfficerName)
  if (sub.forename === ch.forename && sub.surname === ch.surname) return true
  // A surname of several words ("VAN DANZIG, Paul", or extra spaces as some
  // Companies House records have): the submitted name ends with all of them.
  const surnameWords = ch.surname.split(/\s+/).filter(Boolean)
  if (surnameWords.length < 2 || typeof submittedName !== 'string') return false
  const words = submittedName.trim().toLowerCase().split(/\s+/).filter(w => !TITLES.includes(w) && !SUFFIXES.includes(w))
  return words.length > surnameWords.length && words[0] === ch.forename &&
    words.slice(-surnameWords.length).join(' ') === surnameWords.join(' ')
}

// ============================================
// ROLE MAPPING
// ============================================

/**
 * Look up the CH equivalent role for a submitted role.
 * Returns null if no mapping exists.
 *
 * @param {string} submittedRole - Role from submission
 * @returns {string|null} CH role or null
 */
function mapRole (submittedRole) {
  if (!submittedRole) return null
  return ROLE_MAP[submittedRole.toLowerCase()] || null
}

// ============================================
// COMPANY STATUS CHECK
// ============================================

/**
 * Build company-level status result.
 *
 * @param {object} profileResult - Result from getCompanyProfile()
 * @param {string} submittedName - Organisation name from submission
 * @returns {{ status: string, companyName: string|null, submittedName: string, nameMatch: boolean, chStatus: string|null, reason: string }}
 */
function buildCompanyStatus (profileResult, submittedName) {
  if (!profileResult.success) {
    return {
      status: 'warning',
      companyName: null,
      submittedName: submittedName,
      nameMatch: false,
      chStatus: null,
      reason: 'Could not retrieve company data from Companies House: ' +
        (profileResult.error ? profileResult.error.message || profileResult.error.code : 'Unknown error')
    }
  }

  const profile = profileResult.data
  const isActive = profile.companyStatus === 'active'
  const nameMatch = submittedName.toLowerCase().replace(/\s+/g, ' ').trim() ===
    profile.companyName.toLowerCase().replace(/\s+/g, ' ').trim()

  const warnings = []
  if (!isActive) {
    warnings.push('Company status is \'' + profile.companyStatus + '\' (not active)')
  }
  if (!nameMatch) {
    warnings.push('Company name mismatch: submitted \'' + submittedName + '\' vs Companies House \'' + profile.companyName + '\'')
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    companyName: profile.companyName,
    submittedName: submittedName,
    nameMatch: nameMatch,
    chStatus: profile.companyStatus,
    reason: warnings.length > 0 ? warnings.join('; ') : 'Company is active on Companies House'
  }
}

// ============================================
// PERSON VALIDATION
// ============================================

/**
 * Find a matching CH officer for a submitted person name.
 * Returns the matched officer object or null.
 *
 * @param {string} personName - Submitted person name
 * @param {Array} officers - Array of CH officer objects
 * @returns {object|null} Matched officer or null
 */
function findMatchingOfficer (personName, officers) {
  for (const officer of officers) {
    if (namesMatch(personName, officer.name)) {
      return officer
    }
  }
  return null
}

/**
 * Validate a single person against CH officers.
 * Returns a structured result with status, reason, and matched officer data.
 *
 * @param {object} person - Person object from submission
 * @param {Array} officers - Array of CH officer objects
 * @returns {{ personId: string, personName: string, personType: string, submittedRole: string, status: string, reason: string, matchedOfficer: object|null }}
 */
function validatePerson (person, officers) {
  // Skip non-validated person types
  if (person.type !== 'Approved person' && person.type !== 'Delegated person') {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'not-checked',
      reason: person.type + ' — not checked against Companies House',
      matchedOfficer: null
    }
  }

  // Find name match
  const matchedOfficer = findMatchingOfficer(person.name, officers)

  if (!matchedOfficer) {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'red',
      reason: 'No matching name found among Companies House officers',
      matchedOfficer: null
    }
  }

  // Name matched -- check role
  const mappedRole = mapRole(person.role)

  // An LLP's designated members are members too.
  const sameRole = mappedRole === matchedOfficer.role || (mappedRole === 'llp-member' && matchedOfficer.role === 'llp-designated-member')
  if (mappedRole && sameRole) {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'green',
      reason: 'Name and role match Companies House records',
      matchedOfficer: { name: matchedOfficer.name, role: matchedOfficer.role }
    }
  }

  // Name matched but role differs or unmapped
  const reason = mappedRole === null
    ? 'Submitted role \'' + person.role + '\' has no Companies House equivalent — cannot verify'
    : 'Name matched but role differs: submitted \'' + person.role + '\' vs Companies House \'' + matchedOfficer.role + '\''

  return {
    personId: person.id,
    personName: person.name,
    personType: person.type,
    submittedRole: person.role,
    status: 'amber',
    reason: reason,
    matchedOfficer: { name: matchedOfficer.name, role: matchedOfficer.role }
  }
}

// ============================================
// MAIN ENTRY POINT
// ============================================

/**
 * Validate all persons in a submission against Companies House data.
 *
 * @param {object} submission - Submission object from session data
 * @param {object} profileResult - Result from getCompanyProfile()
 * @param {object} officersResult - Result from getCompanyOfficers()
 * @returns {object} Structured validation result
 */
function validateSubmission (submission, profileResult, officersResult) {
  const companyStatus = buildCompanyStatus(profileResult, submission.orgName)

  const persons = submission.persons || []
  const officers = officersResult.success ? officersResult.data.officers : []

  const personResults = []
  const summary = { green: 0, amber: 0, red: 0, notChecked: 0 }

  for (const person of persons) {
    const personResult = validatePerson(person, officers)
    personResults.push(personResult)

    if (personResult.status === 'not-checked') {
      summary.notChecked++
    } else {
      summary[personResult.status]++
    }
  }

  return {
    submissionId: submission.orgId,
    companyNumber: submission.companyNumber,
    timestamp: new Date().toISOString(),
    companyStatus: companyStatus,
    personResults: personResults,
    summary: summary
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  parseChName,
  parseSubmittedName,
  namesMatch,
  mapRole,
  buildCompanyStatus,
  validatePerson,
  validateSubmission
}
