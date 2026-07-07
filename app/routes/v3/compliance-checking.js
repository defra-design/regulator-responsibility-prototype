// ============================================
// COMPLIANCE CHECKING FLOW — PROOF OF CONCEPT
// ============================================
// Self-contained POC for working through compliance checks before a regulator
// caseworker accepts/submits a producer's submission.
// ISOLATED: own route, own views folder (views/v3/caseworking/compliance-checking/),
// own mock data file (data/compliance-checking.json). It does NOT read or modify
// any shared dataset or other route/view. It DOES reuse two shared, side-effect-free
// libraries to verify data against Companies House (see verifyCompaniesHouse).
//
// One demo direct registrant, two submissions (registration + packaging data).
// Each submission has a grouped, tiered checklist (Rule / Flag / Judgement / Admin).
// Checks are marked DONE (binary). Progress + a RAG status are derived from
// completion and the submission deadline. The decision panel is GATED until every
// check is done. A team-lead overview lists the cases with progress + RAG.
//
// URL: /v3/caseworking/compliance-checking
//   (no params)                -> team-lead overview
//   ?type=registration|packaging               -> submission checklist
//   ?type=...&check=<id>                        -> single check detail
//   ?view=producer&section=...                  -> producer record
//   ?view=data&dataset=<id>                      -> in-system file viewer (data.dataViewers)
// ============================================

const path = require('path');
const fs = require('fs');
const { getVersion } = require('../../utils/route-utils');
const { getCompanyProfile, getCompanyOfficers } = require('../../lib/companies-house');
const { buildCompanyStatus, validatePerson } = require('../../lib/person-validator');

const DATA_PATH = path.join(__dirname, '../../data/compliance-checking.json');
const BASE = '/caseworking/compliance-checking';
const VIEW = 'caseworking/compliance-checking/index';

// Session keys — namespaced cc-* so they never collide with osv-poc-* / cw-* and
// reset cleanly when the prototype's "Clear data" wipes the whole session.
const SK = { checks: 'cc-checks', decisions: 'cc-decisions', flash: 'cc-flash' };

// ---------------------------------------------------------------------------
// Data + session helpers
// ---------------------------------------------------------------------------

// Read the mock fresh per request so edits show on refresh and each request
// works on a pristine, un-mutated copy that session state is overlaid onto.
function loadData () {
  return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
}

function sessionData (req) {
  req.session.data = req.session.data || {};
  return req.session.data;
}

function findSubmission (data, type) {
  return (data.submissions || []).find(function (s) { return s.type === type; }) || null;
}

function eachCheck (submission, fn) {
  (submission.stages || []).forEach(function (stage) {
    (stage.checks || []).forEach(function (check) { fn(check, stage); });
  });
}

function findCheck (submission, checkId) {
  var found = null;
  eachCheck(submission, function (check) { if (check.id === checkId) found = check; });
  return found;
}

// ---------------------------------------------------------------------------
// Progress + RAG (binary completion against a fixed demo date — no new Date())
// ---------------------------------------------------------------------------

function computeProgress (submission, doneMap) {
  var total = 0;
  var done = 0;
  eachCheck(submission, function (check) {
    total += 1;
    if (doneMap[submission.type + ':' + check.id]) { done += 1; }
  });
  return {
    total: total,
    done: done,
    remaining: total - done,
    percent: total ? Math.round((done / total) * 100) : 0,
    allDone: total > 0 && done === total
  };
}

// Green = all done. Red = not started, or overdue with checks remaining.
// Amber = in progress and within the deadline.
function computeRag (progress, deadline, demoDate) {
  if (progress.allDone) {
    return { tone: 'green', label: 'Checks complete' };
  }
  var overdue = deadline && demoDate && demoDate > deadline; // ISO dates compare lexicographically
  if (overdue) {
    return { tone: 'red', label: 'Overdue' };
  }
  if (progress.done === 0) {
    return { tone: 'red', label: 'Not started' };
  }
  return { tone: 'amber', label: 'In progress' };
}

// Overlay session done-state onto a fresh submission copy and attach progress + RAG.
function decorateSubmission (submission, doneMap, demoDate) {
  (submission.stages || []).forEach(function (stage) {
    var stageDone = 0;
    (stage.checks || []).forEach(function (check) {
      check.done = !!doneMap[submission.type + ':' + check.id];
      if (check.done) { stageDone += 1; }
    });
    stage.doneCount = stageDone;
    stage.total = (stage.checks || []).length;
  });
  submission.progress = computeProgress(submission, doneMap);
  submission.rag = computeRag(submission.progress, submission.deadline, demoDate);
  return submission;
}

// Flags surfaced on the producer overview — one group per open submission.
// Collects the submission-level `flags` array plus any row-level `flag`s on the
// packaging data, joins each to its checklist check for the title, and sorts
// red (investigate / action needed) above amber (check).
function buildFlagGroups (data) {
  return (data.producer.openSubmissions || []).map(function (open) {
    var sub = findSubmission(data, open.type);
    var items = [];
    if (sub) {
      (sub.flags || []).forEach(function (f) { items.push({ flag: f, row: null }); });
      (sub.packagingData || []).forEach(function (row) {
        if (row.flag) { items.push({ flag: row.flag, row: row }); }
      });
    }
    var flags = items.map(function (item) {
      var check = (sub && item.flag.checkId) ? findCheck(sub, item.flag.checkId) : null;
      return {
        checkId: item.flag.checkId,
        checkTitle: check ? check.title : null,
        tone: item.flag.tone,
        tagText: item.flag.text,
        reason: item.flag.reason,
        row: item.row
      };
    });
    flags.sort(function (a, b) {
      return (a.tone === 'red' ? 0 : 1) - (b.tone === 'red' ? 0 : 1);
    });
    return {
      type: open.type,
      typeLabel: sub ? sub.typeLabel : open.typeLabel,
      period: sub ? sub.period : null,
      refNumber: open.refNumber,
      date: open.date,
      flags: flags
    };
  });
}

function summariseCase (submission, doneMap, demoDate) {
  var progress = computeProgress(submission, doneMap);
  return {
    type: submission.type,
    typeLabel: submission.typeLabel,
    period: submission.period,
    deadlineLabel: submission.deadlineLabel,
    progress: progress,
    rag: computeRag(progress, submission.deadline, demoDate)
  };
}

// ---------------------------------------------------------------------------
// Companies House verification — reuse the shared API client + comparison layer.
// Returns a uniform result the template renders as a "declared vs Companies House"
// panel. Falls back gracefully when the API (or mock) cannot return data.
// ---------------------------------------------------------------------------

function formatChAddress (addr) {
  if (!addr) { return ''; }
  return [addr.addressLine1, addr.addressLine2, addr.locality, addr.postalCode, addr.country]
    .filter(Boolean).join(', ');
}

function normalise (s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function matchTag (matched) {
  return matched
    ? { text: 'Matches Companies House', classes: 'govuk-tag--green' }
    : { text: 'Check this', classes: 'govuk-tag--yellow' };
}

async function verifyCompaniesHouse (check, org) {
  var profileResult = await getCompanyProfile(org.companyNumber);

  // Could not retrieve the company at all.
  if (!profileResult.success) {
    return {
      ran: true,
      available: false,
      label: 'Companies House',
      reason: profileResult.error ? (profileResult.error.message || profileResult.error.code) : 'Could not retrieve company data',
      tag: { text: 'Could not check', classes: 'govuk-tag--grey' },
      source: profileResult.meta ? profileResult.meta.source : 'unknown'
    };
  }

  var profile = profileResult.data;
  var source = profileResult.meta ? profileResult.meta.source : 'unknown';
  var matched;
  var declared;
  var chValue;
  var label;
  var reason;

  switch (check.ch) {
    case 'companyName': {
      var status = buildCompanyStatus(profileResult, org.orgName);
      matched = status.nameMatch;
      label = 'Company name';
      declared = org.orgName;
      chValue = profile.companyName;
      reason = status.reason;
      break;
    }
    case 'companyNumber': {
      matched = normalise(org.companyNumber) === normalise(profile.companyNumber);
      label = 'Companies House number';
      declared = org.companyNumber;
      chValue = profile.companyNumber;
      reason = matched ? 'Number matches Companies House.' : 'Submitted number does not match Companies House.';
      break;
    }
    case 'companyType': {
      matched = normalise(org.organisationType).indexOf(normalise(profile.type)) !== -1;
      label = 'Organisation type';
      declared = org.organisationType;
      chValue = profile.type;
      reason = matched ? 'Type matches Companies House.' : 'Submitted type does not match the Companies House company type.';
      break;
    }
    case 'registeredAddress': {
      var chAddr = formatChAddress(profile.registeredAddress);
      matched = normalise(org.registeredAddress) === normalise(chAddr);
      label = 'Registered office address';
      declared = org.registeredAddress;
      chValue = chAddr;
      reason = matched ? 'Address matches Companies House.' : 'Registered office address does not match Companies House — confirm with the producer.';
      break;
    }
    case 'approvedPerson': {
      var officersResult = await getCompanyOfficers(org.companyNumber);
      var officers = officersResult.success ? officersResult.data.officers : [];
      var person = { id: 'ap', type: 'Approved person', name: org.approvedPerson.name, role: org.approvedPerson.role };
      var result = validatePerson(person, officers);
      matched = result.status === 'green';
      label = 'Approved person';
      declared = org.approvedPerson.name + ' (' + org.approvedPerson.role + ')';
      chValue = result.matchedOfficer ? (result.matchedOfficer.name + ' (' + result.matchedOfficer.role + ')') : 'No matching current officer';
      reason = result.reason;
      // Amber if name matched but role differs; red if no match at all.
      if (!matched) {
        return {
          ran: true, available: true, label: label, declared: declared, chValue: chValue, reason: reason,
          tag: result.status === 'red'
            ? { text: 'Not found', classes: 'govuk-tag--red' }
            : { text: 'Check this', classes: 'govuk-tag--yellow' },
          source: source
        };
      }
      break;
    }
    default:
      return null;
  }

  return {
    ran: true,
    available: true,
    label: label,
    declared: declared,
    chValue: chValue,
    reason: reason,
    tag: matchTag(matched),
    source: source
  };
}

// ---------------------------------------------------------------------------
// Flash (one-shot, consumed on read)
// ---------------------------------------------------------------------------

function setFlash (sd, text, type) { sd[SK.flash] = { text: text, type: type || 'success' }; }
function takeFlash (sd) {
  var msg = sd[SK.flash] || null;
  if (msg) { delete sd[SK.flash]; }
  return msg;
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

function registerComplianceCheckingRoutes (router) {
  // Main page — branches on query into overview / checklist / check detail.
  router.get(BASE, async function (req, res) {
    var version = getVersion(req);
    var base = '/' + version + BASE;
    var data = loadData();
    var sd = sessionData(req);
    var doneMap = sd[SK.checks] || {};
    var decisions = sd[SK.decisions] || {};
    var flash = takeFlash(sd);

    var type = req.query.type;
    var checkId = req.query.check;
    var submission = type ? findSubmission(data, type) : null;

    // 1. Single check detail
    if (submission && checkId) {
      var check = findCheck(submission, checkId);
      if (!check) { return res.redirect(base + '?type=' + encodeURIComponent(type)); }

      var verification = null;
      if (check.ch) {
        try { verification = await verifyCompaniesHouse(check, data.org); }
        catch (err) {
          verification = { ran: true, available: false, label: 'Companies House', reason: 'Could not contact Companies House: ' + err.message, tag: { text: 'Could not check', classes: 'govuk-tag--grey' } };
        }
      }

      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'check',
        org: data.org,
        submission: submission,
        check: check,
        checkDone: !!doneMap[type + ':' + checkId],
        verification: verification
      });
    }

    // 2. Submission checklist
    if (submission) {
      var decorated = decorateSubmission(submission, doneMap, data.demoDate);
      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'submission',
        org: data.org,
        submission: decorated,
        decision: decisions[type] || null,
        flash: flash
      });
    }

    // 3. Data viewer — a registration supporting file, or a historical packaging
    //    submission, shown in-system instead of via CSV download.
    if (req.query.view === 'data') {
      var viewer = (data.dataViewers || {})[req.query.dataset];
      if (!viewer) { return res.redirect(base + '?view=producer&section=overview'); }
      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'data',
        org: data.org,
        viewer: viewer,
        backHref: base + '?view=producer&section=' + (viewer.backSection || 'overview')
      });
    }

    // 4. Producer view — the org single view, copied into this folder, as the entry
    //    point into the checks. Full section set so it looks like the real producer page.
    if (req.query.view === 'producer') {
      var allowed = ['overview', 'coc', 'packaging', 'registrations', 'people'];
      var pSection = allowed.indexOf(req.query.section) !== -1 ? req.query.section : 'overview';

      // Compliance-check progress only applies to a current submission (packaging/registration).
      var pSubType = null;
      var pProgress = null;
      var pRag = null;
      if (pSection === 'packaging' || pSection === 'registrations') {
        pSubType = pSection === 'registrations' ? 'registration' : 'packaging';
        var pSub = findSubmission(data, pSubType);
        pProgress = pSub ? computeProgress(pSub, doneMap) : { done: 0, total: 0 };
        pRag = pSub ? computeRag(pProgress, pSub.deadline, data.demoDate) : { tone: 'red', label: 'Not started' };
      }

      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'producer',
        org: data.org,
        producer: data.producer,
        section: pSection,
        subType: pSubType,
        checkProgress: pProgress,
        checkRag: pRag,
        flagGroups: buildFlagGroups(data),
        flash: flash
      });
    }

    // 5. Team-lead overview (default landing)
    var cases = (data.submissions || []).map(function (s) {
      return summariseCase(s, doneMap, data.demoDate);
    });
    return res.render(version + '/' + VIEW, {
      version: version,
      base: base,
      mode: 'team-lead',
      org: data.org,
      cases: cases,
      demoDateLabel: data.demoDateLabel,
      flash: flash
    });
  });

  // Toggle a single check done/not-done, then return to the checklist.
  router.post(BASE + '/toggle-check', function (req, res) {
    var version = getVersion(req);
    var base = '/' + version + BASE;
    var sd = sessionData(req);
    var type = req.body['submission-type'];
    var checkId = req.body['check-id'];

    if (type && checkId) {
      var key = type + ':' + checkId;
      sd[SK.checks] = sd[SK.checks] || {};
      if (sd[SK.checks][key]) { delete sd[SK.checks][key]; }
      else { sd[SK.checks][key] = true; }
    }
    res.redirect(base + '?type=' + encodeURIComponent(type || ''));
  });

  // Record the accept/reject decision — gated server-side on all checks done.
  router.post(BASE + '/submit-decision', function (req, res) {
    var version = getVersion(req);
    var base = '/' + version + BASE;
    var data = loadData();
    var sd = sessionData(req);
    var type = req.body['submission-type'];
    var submission = findSubmission(data, type);
    if (!submission) { return res.redirect(base); }

    var progress = computeProgress(submission, sd[SK.checks] || {});
    if (progress.remaining > 0) {
      setFlash(sd, 'Complete all ' + progress.total + ' checks before recording a decision.', 'important');
      return res.redirect(base + '?type=' + encodeURIComponent(type));
    }

    sd[SK.decisions] = sd[SK.decisions] || {};
    sd[SK.decisions][type] = {
      decision: req.body['decision'],
      reason: req.body['decision-reason'] || '',
      actionedBy: (sd.currentUser && sd.currentUser.name) || 'You',
      actioned: data.demoDateLabel
    };
    setFlash(sd, 'Decision recorded for the ' + submission.typeLabel.toLowerCase() + '.');
    res.redirect(base + '?type=' + encodeURIComponent(type));
  });
}

module.exports = { registerComplianceCheckingRoutes };
