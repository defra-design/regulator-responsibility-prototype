// ============================================
// ORG SINGLE VIEW ROUTES
// ============================================
// A "single view" of an organisation. Consolidates:
// - Org overview (metadata + headline counts)
// - Certificates of compliance (from certificates.json)
// - Packaging data submission history (previous-submissions.json)
// - Registration submission history (previous-submissions.json)
// - People on the account (from submissions.json persons[])
// - Open submissions (live submissions.json entries not yet actioned)
//
// Entry point: regulator-index--single-org.njk (search box below H1)
// View page: /v3/org-single-view?orgId=...&section=...
// ============================================

const path = require('path');
const fs = require('fs');
const { getVersion } = require('../../utils/route-utils');

const certificatesData = require('../../data/certificates.json');
const previousSubmissions = require('../../data/previous-submissions.json');
const notesData = require('../../data/notes.json');

/**
 * Load raw (non-flattened) submissions data so we match on top-level orgs
 * rather than on flattened compliance scheme member entries.
 */
function loadRawSubmissions () {
  const dataPath = path.join(__dirname, '../../data/submissions.json');
  const raw = fs.readFileSync(dataPath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Build a unified list of searchable orgs by merging submissions.json and
 * certificates.json. These two datasets don't overlap by orgId in this
 * prototype, so we combine them into one pool with an internal _source marker
 * so the viewer knows which primary source to use for the header.
 */
function loadAllOrgs () {
  const submissions = loadRawSubmissions();
  const subsById = {};
  submissions.forEach(function (s) { subsById[s.orgId] = s; });

  const merged = submissions.map(function (s) {
    return Object.assign({ _source: 'submissions' }, s);
  });

  const certs = (certificatesData && certificatesData.certificates) || {};
  Object.keys(certs).forEach(function (id) {
    if (!subsById[id]) {
      const c = certs[id];
      merged.push({
        _source: 'certificates',
        orgId: c.orgId,
        orgName: c.orgName,
        type: c.type,
        typeLabel: c.typeLabel,
        companyNumber: c.companyNumber,
        companiesHouseNumber: c.companyNumber,
        registeredAddress: (c.contact && c.contact.address) || null,
        email: c.contact && c.contact.email,
        telephone: c.contact && c.contact.telephone,
        refNumber: null,
        persons: c.signer ? [Object.assign({ name: c.signer.name, type: c.signer.personType || 'Signer', role: c.signer.role }, c.signer)] : []
      });
    }
  });

  return merged;
}

/**
 * Filter a list of orgs by a free-text search term. Matches against
 * orgName, orgId, companyNumber, and refNumber.
 */
function matchOrgs (orgs, term) {
  const needle = (term || '').trim().toLowerCase();
  if (!needle) return [];
  return orgs.filter(function (o) {
    if (!o) return false;
    const name = (o.orgName || '').toLowerCase();
    const id = (o.orgId || '').toString().toLowerCase();
    const ch = (o.companyNumber || o.companiesHouseNumber || '').toString().toLowerCase();
    const ref = (o.refNumber || '').toString().toLowerCase();
    return name.includes(needle) || id.includes(needle) || ch.includes(needle) || ref.includes(needle);
  });
}

function registerOrgSingleViewRoutes (router) {

  // --------------------------------------------------
  // Search (POST): handle the search box from the regulator-index variant
  // --------------------------------------------------
  router.post('/org-single-view/search', function (req, res) {
    const version = getVersion(req);
    const searchTerm = (req.session.data['manage-org-search'] || '').trim();

    if (!searchTerm) {
      req.session.data['org-search-error'] = 'empty';
      return res.redirect('/' + version + '/org-single-view/regulator-index--single-org');
    }

    const allOrgs = loadAllOrgs();
    const matches = matchOrgs(allOrgs, searchTerm);

    if (matches.length === 0) {
      req.session.data['org-search-error'] = 'no-match';
      return res.redirect('/' + version + '/org-single-view/regulator-index--single-org');
    }

    if (matches.length === 1) {
      delete req.session.data['org-search-error'];
      return res.redirect('/' + version + '/org-single-view?orgId=' + encodeURIComponent(matches[0].orgId));
    }

    delete req.session.data['org-search-error'];
    return res.redirect('/' + version + '/org-single-view/search-results');
  });

  // --------------------------------------------------
  // Regulator index variant (GET): show search box + errors
  // --------------------------------------------------
  router.get('/org-single-view/regulator-index--single-org', function (req, res) {
    const version = getVersion(req);
    var errors = null;
    var errorSummary = null;

    var errorType = req.session.data['org-search-error'];
    if (errorType) {
      delete req.session.data['org-search-error'];
      if (errorType === 'empty') {
        errors = { 'manage-org-search': { text: 'Enter an organisation name or ID' } };
        errorSummary = [{ text: 'Enter an organisation name or ID', href: '#manage-org-search' }];
      } else if (errorType === 'no-match') {
        errors = { 'manage-org-search': { text: 'No organisations match that name or ID' } };
        errorSummary = [{ text: 'No organisations match that name or ID', href: '#manage-org-search' }];
      } else if (errorType === 'not-found') {
        errors = { 'manage-org-search': { text: 'Organisation not found' } };
        errorSummary = [{ text: 'Organisation not found', href: '#manage-org-search' }];
      }
    }

    res.render(version + '/org-single-view/regulator-index--single-org', {
      version: version,
      errors: errors,
      errorSummary: errorSummary
    });
  });

  // --------------------------------------------------
  // Search results (GET): disambiguation list
  // --------------------------------------------------
  router.get('/org-single-view/search-results', function (req, res) {
    const version = getVersion(req);
    const searchTerm = (req.session.data['manage-org-search'] || '').trim();
    const allOrgs = loadAllOrgs();
    const results = matchOrgs(allOrgs, searchTerm);

    res.render(version + '/org-single-view/search-results', {
      version: version,
      searchTerm: searchTerm,
      results: results
    });
  });

  // --------------------------------------------------
  // Single org view (GET)
  // --------------------------------------------------
  router.get('/org-single-view', function (req, res) {
    const version = getVersion(req);
    const orgId = (req.query.orgId || '').toString();
    const activeSection = (req.query.section || 'overview').toString();

    if (!orgId) {
      return res.redirect('/' + version + '/org-single-view/regulator-index--single-org');
    }

    const allOrgs = loadAllOrgs();
    const org = allOrgs.find(function (o) { return o.orgId === orgId; });

    if (!org) {
      req.session.data['org-search-error'] = 'not-found';
      return res.redirect('/' + version + '/org-single-view/regulator-index--single-org');
    }

    // Certificates of compliance — certificates.json is keyed by orgId
    // under a top-level "certificates" object. Currently one entry per org.
    const certificate = (certificatesData.certificates || {})[orgId] || null;
    const certificateHistory = certificate ? [certificate] : [];

    // Previous submissions — split by type for POM vs Registration history
    const orgPreviousSubmissions = previousSubmissions[orgId] || [];
    const packagingDataHistory = orgPreviousSubmissions.filter(function (s) {
      return (s.type || '').toLowerCase() === 'packaging data';
    });
    const registrationHistory = orgPreviousSubmissions.filter(function (s) {
      return (s.type || '').toLowerCase() === 'registration';
    });

    // Open submissions — live submissions for this org that haven't been
    // actioned yet. Uses the v3 session keys (distinct from v2's keys).
    const actionedRefs = req.session.data['v3-actioned-refs'] || [];
    const queriedRefs = req.session.data['v3-queried-refs'] || [];
    const openSubmissions = allOrgs
      .filter(function (s) { return s.orgId === orgId; })
      .filter(function (s) {
        const ref = s.refNumber;
        if (!ref) return true;
        return actionedRefs.indexOf(ref) === -1 && queriedRefs.indexOf(ref) === -1;
      });

    // People — from the submission record directly
    const persons = Array.isArray(org.persons) ? org.persons : [];

    // Notes — used as a badge on the overview tab
    const orgNotes = notesData[orgId] || [];

    // Counts used by the overview summary
    const counts = {
      certificates: certificateHistory.length,
      packagingData: packagingDataHistory.length,
      registrations: registrationHistory.length,
      people: persons.length,
      open: openSubmissions.length,
      notes: Array.isArray(orgNotes) ? orgNotes.length : 0
    };

    res.render(version + '/org-single-view/org-single-view', {
      version: version,
      org: org,
      activeSection: activeSection,
      certificate: certificate,
      certificateHistory: certificateHistory,
      packagingDataHistory: packagingDataHistory,
      registrationHistory: registrationHistory,
      openSubmissions: openSubmissions,
      persons: persons,
      orgNotes: orgNotes,
      counts: counts
    });
  });

}

module.exports = {
  registerOrgSingleViewRoutes: registerOrgSingleViewRoutes
};
