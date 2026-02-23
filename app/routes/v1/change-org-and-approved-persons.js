// ============================================
// CHANGE ORG AND APPROVED PERSONS ROUTES
// ============================================
// Handles the flow for searching an organisation, viewing its
// approved person, removing them, and nominating a replacement.
// ============================================

const path = require('path');
const fs = require('fs');
const { getVersion } = require('../../utils/route-utils');

/**
 * Load raw (non-flattened) submissions data for org-level searches.
 * We need the top-level orgs, not the flattened compliance scheme entries.
 */
function loadRawSubmissions() {
  const dataPath = path.join(__dirname, '../../data/submissions.json');
  const raw = fs.readFileSync(dataPath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Register all change-org-and-approved-persons routes on the router
 *
 * @param {object} router - Express router instance
 */
function registerChangeOrgAndApprovedPersonsRoutes(router) {

  // --------------------------------------------------
  // Screen 1: Search for an organisation
  // --------------------------------------------------
  router.post('/change-org-and-approved-persons/search-organisation', function (req, res) {
    const version = getVersion(req);
    res.redirect(`/${version}/change-org-and-approved-persons/search-results`);
  });

  // --------------------------------------------------
  // Screen 2: Search results
  // --------------------------------------------------
  router.get('/change-org-and-approved-persons/search-results', function (req, res) {
    const version = getVersion(req);
    const searchTerm = (req.session.data['manage-org-search'] || '').trim().toLowerCase();

    const allSubmissions = loadRawSubmissions();

    // Filter by name or ID
    let results = allSubmissions;
    if (searchTerm) {
      results = allSubmissions.filter(function (s) {
        const nameMatch = s.orgName && s.orgName.toLowerCase().includes(searchTerm);
        const idMatch = s.orgId && s.orgId.includes(searchTerm);
        return nameMatch || idMatch;
      });
    }

    res.render(version + '/change-org-and-approved-persons/search-results', {
      version: version,
      results: results
    });
  });

  // --------------------------------------------------
  // Screen 3: Organisation details (with tabs)
  // --------------------------------------------------
  router.get('/change-org-and-approved-persons/organisation-details', function (req, res) {
    const version = getVersion(req);
    const orgId = req.query.id;

    if (!orgId) {
      return res.redirect('/' + version + '/change-org-and-approved-persons/search-organisation');
    }

    const allSubmissions = loadRawSubmissions();
    const submission = allSubmissions.find(function (s) {
      return s.orgId === orgId;
    });

    if (!submission) {
      return res.redirect('/' + version + '/change-org-and-approved-persons/search-organisation');
    }

    // Store the selected org in session for later use in the flow
    req.session.data['selected-org-id'] = orgId;
    req.session.data['selected-org-name'] = submission.orgName;

    // Find the approved person from the persons array
    const persons = submission.persons || [];
    const approvedPerson = persons.find(function (p) {
      return p.type === 'Approved person';
    });

    res.render(version + '/change-org-and-approved-persons/organisation-details', {
      version: version,
      submission: submission,
      approvedPerson: approvedPerson || null
    });
  });

  // --------------------------------------------------
  // Screen 4: Confirm removal of approved person
  // --------------------------------------------------
  router.get('/change-org-and-approved-persons/confirm-remove', function (req, res) {
    const version = getVersion(req);
    const orgId = req.query.id;
    const personId = req.query.personId;

    if (!orgId) {
      return res.redirect('/' + version + '/change-org-and-approved-persons/search-organisation');
    }

    const allSubmissions = loadRawSubmissions();
    const submission = allSubmissions.find(function (s) {
      return s.orgId === orgId;
    });

    if (!submission) {
      return res.redirect('/' + version + '/change-org-and-approved-persons/search-organisation');
    }

    const persons = submission.persons || [];
    const person = persons.find(function (p) {
      return p.id === personId;
    }) || persons.find(function (p) {
      return p.type === 'Approved person';
    });

    // Store the selected person in session
    if (person) {
      req.session.data['selected-person-id'] = person.id;
      req.session.data['selected-person-name'] = person.name;
    }

    res.render(version + '/change-org-and-approved-persons/confirm-remove', {
      version: version,
      submission: submission,
      person: person || { name: 'Unknown', id: '' }
    });
  });

  router.post('/change-org-and-approved-persons/confirm-remove', function (req, res) {
    const version = getVersion(req);
    res.redirect('/' + version + '/change-org-and-approved-persons/nominated-new-ap');
  });

  // --------------------------------------------------
  // Screen 5: Has the organisation nominated a new AP?
  // --------------------------------------------------
  router.post('/change-org-and-approved-persons/nominated-new-ap', function (req, res) {
    const version = getVersion(req);
    const answer = req.session.data['nominated-new-ap'];

    if (answer === 'yes') {
      res.redirect('/' + version + '/change-org-and-approved-persons/select-new-ap');
    } else {
      // For now, just redirect back — the "No" path can be built later
      res.redirect('/' + version + '/change-org-and-approved-persons/nominated-new-ap');
    }
  });

  // --------------------------------------------------
  // Screen 6: Who has been nominated as the new AP?
  // --------------------------------------------------
  router.get('/change-org-and-approved-persons/select-new-ap', function (req, res) {
    const version = getVersion(req);
    const orgId = req.session.data['selected-org-id'];

    // Build radio items from existing members (excluding the removed AP)
    let radioItems = [];

    if (orgId) {
      const allSubmissions = loadRawSubmissions();
      const submission = allSubmissions.find(function (s) {
        return s.orgId === orgId;
      });

      if (submission && submission.persons) {
        const removedPersonId = req.session.data['selected-person-id'];

        submission.persons.forEach(function (person) {
          // Exclude the person being removed
          if (person.id !== removedPersonId) {
            radioItems.push({
              value: person.id,
              text: person.name,
              checked: req.session.data['new-ap-selection'] === person.id
            });
          }
        });
      }
    }

    // Always add "Someone new" as the last option
    radioItems.push({
      value: 'someone-new',
      text: 'Someone new',
      checked: req.session.data['new-ap-selection'] === 'someone-new'
    });

    res.render(version + '/change-org-and-approved-persons/select-new-ap', {
      version: version,
      radioItems: radioItems
    });
  });

  router.post('/change-org-and-approved-persons/select-new-ap', function (req, res) {
    const version = getVersion(req);
    const selection = req.session.data['new-ap-selection'];

    if (selection === 'someone-new') {
      res.redirect('/' + version + '/change-org-and-approved-persons/new-ap-name');
    } else {
      // Existing member selected — look up their details and skip to check answers
      const orgId = req.session.data['selected-org-id'];
      const allSubmissions = loadRawSubmissions();
      const submission = allSubmissions.find(function (s) {
        return s.orgId === orgId;
      });

      if (submission && submission.persons) {
        const selectedPerson = submission.persons.find(function (p) {
          return p.id === selection;
        });

        if (selectedPerson) {
          // Split name into first/last for the check answers page
          const nameParts = selectedPerson.name.split(' ');
          req.session.data['new-ap-first-name'] = nameParts[0] || '';
          req.session.data['new-ap-last-name'] = nameParts.slice(1).join(' ') || '';
          req.session.data['new-ap-email'] = selectedPerson.email || '';
        }
      }

      res.redirect('/' + version + '/change-org-and-approved-persons/check-answers');
    }
  });

  // --------------------------------------------------
  // Screen 7: Name of the nominated AP
  // --------------------------------------------------
  router.post('/change-org-and-approved-persons/new-ap-name', function (req, res) {
    const version = getVersion(req);

    // Support change links from check-answers
    if (req.query.change === 'true' || req.session.data['change']) {
      delete req.session.data['change'];
      res.redirect('/' + version + '/change-org-and-approved-persons/check-answers');
    } else {
      res.redirect('/' + version + '/change-org-and-approved-persons/new-ap-email');
    }
  });

  // --------------------------------------------------
  // Screen 8: Email address of the nominated AP
  // --------------------------------------------------
  router.post('/change-org-and-approved-persons/new-ap-email', function (req, res) {
    const version = getVersion(req);

    // Support change links from check-answers
    if (req.query.change === 'true' || req.session.data['change']) {
      delete req.session.data['change'];
      res.redirect('/' + version + '/change-org-and-approved-persons/check-answers');
    } else {
      res.redirect('/' + version + '/change-org-and-approved-persons/check-answers');
    }
  });

  // --------------------------------------------------
  // Screen 9: Check your answers
  // --------------------------------------------------
  router.post('/change-org-and-approved-persons/check-answers', function (req, res) {
    const version = getVersion(req);
    res.redirect('/' + version + '/change-org-and-approved-persons/confirmation');
  });

  // --------------------------------------------------
  // Clear session data for this flow and redirect home
  // --------------------------------------------------
  router.get('/change-org-and-approved-persons/clear', function (req, res) {
    const version = getVersion(req);

    const keysToDelete = [
      'manage-org-search',
      'selected-org-id',
      'selected-org-name',
      'selected-person-id',
      'selected-person-name',
      'nominated-new-ap',
      'new-ap-selection',
      'new-ap-first-name',
      'new-ap-last-name',
      'new-ap-email'
    ];

    keysToDelete.forEach(function (key) {
      delete req.session.data[key];
    });

    res.redirect('/' + version + '/regulator-index');
  });
}

module.exports = {
  registerChangeOrgAndApprovedPersonsRoutes
};
