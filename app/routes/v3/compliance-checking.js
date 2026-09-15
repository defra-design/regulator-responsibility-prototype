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
const { getSubmissionFile, getSubmissionFilePath } = require('../../lib/submission-files');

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
// System checks + RAG flags. Tier model per the spreadsheet landscape analysis
// (category C auto-check binary -> 'rule', category D auto-check RAG -> 'flag'):
//   rule       -> run by the system. Live against Companies House when the check
//                 has a 'ch' field, otherwise from the mocked 'auto' outcome in
//                 the data. Attached as check.result = { outcome, found, reason,
//                 live } with outcome 'pass' | 'fail' | 'na' | 'could-not-check'.
//   flag       -> a system-raised RAG signal (check.rag in the data) a person
//                 reviews and decides on.
//   judgement / admin -> manual to-dos, unchanged.
// ---------------------------------------------------------------------------

async function runAutoChecks (submission, org) {
  var checks = [];
  eachCheck(submission, function (check) { checks.push(check); });
  for (var i = 0; i < checks.length; i++) {
    var check = checks[i];
    if (check.tier !== 'rule') { continue; }
    if (check.ch) {
      var verification = null;
      try { verification = await verifyCompaniesHouse(check, org); } catch (err) { verification = null; }
      if (!verification || !verification.available) {
        check.result = { outcome: 'could-not-check', found: null, reason: verification ? verification.reason : 'Could not contact Companies House.', live: true };
      } else {
        var pass = String(verification.tag.classes || '').indexOf('green') !== -1;
        check.result = { outcome: pass ? 'pass' : 'fail', found: verification.chValue, reason: verification.reason, live: true };
      }
    } else if (check.auto) {
      check.result = { outcome: check.auto.outcome, found: check.auto.found, reason: check.auto.reason, live: false };
    }
  }
  return submission;
}

// Regroup the staged checklist into the three bands the page renders:
// checked by the system (rule), flags to review (flag), checks to do
// (judgement + admin). Each check keeps its stage title for context.
// partId filters to one part of a multi-part submission (stage.part);
// omit it for the whole checklist.
function groupChecks (submission, partId) {
  var groups = { system: [], flags: [], manual: [] };
  (submission.stages || []).forEach(function (stage) {
    if (partId && stage.part !== partId) { return; }
    (stage.checks || []).forEach(function (check) {
      check.stageTitle = stage.title;
      if (check.tier === 'rule') { groups.system.push(check); }
      else if (check.tier === 'flag') { groups.flags.push(check); }
      else { groups.manual.push(check); }
    });
  });
  return groups;
}

// ---------------------------------------------------------------------------
// Progress + RAG (against a fixed demo date — no new Date()).
// Requires runAutoChecks() to have attached check.result first.
// System passes and not-applicables complete themselves; a person must action
// each failed or unverifiable system check, review each flag, and do each
// manual check — so progress.total counts only the checks needing a person.
// ---------------------------------------------------------------------------

// Tally one set of grouped checks into per-band counts.
function countBands (groups, doneMap, type) {
  var counts = {
    system: { total: groups.system.length, pass: 0, na: 0, fail: 0, couldNotCheck: 0, actioned: 0, needsAction: 0 },
    flags: { total: groups.flags.length, reviewed: 0, red: 0, amber: 0, green: 0 },
    manual: { total: groups.manual.length, done: 0 }
  };
  var isDone = function (check) { return !!doneMap[type + ':' + check.id]; };
  groups.system.forEach(function (check) {
    var outcome = check.result ? check.result.outcome : 'could-not-check';
    if (outcome === 'pass') { counts.system.pass += 1; }
    else if (outcome === 'na') { counts.system.na += 1; }
    else {
      if (outcome === 'fail') { counts.system.fail += 1; } else { counts.system.couldNotCheck += 1; }
      if (isDone(check)) { counts.system.actioned += 1; } else { counts.system.needsAction += 1; }
    }
  });
  groups.flags.forEach(function (check) {
    if (check.rag && counts.flags[check.rag.rating] !== undefined) { counts.flags[check.rag.rating] += 1; }
    if (isDone(check)) { counts.flags.reviewed += 1; }
  });
  groups.manual.forEach(function (check) {
    if (isDone(check)) { counts.manual.done += 1; }
  });
  return counts;
}

// Checks needing a person within a set of band counts.
function humanOf (counts) {
  return {
    total: counts.system.fail + counts.system.couldNotCheck + counts.flags.total + counts.manual.total,
    done: counts.system.actioned + counts.flags.reviewed + counts.manual.done
  };
}

function computeProgress (submission, doneMap) {
  var counts = countBands(groupChecks(submission), doneMap, submission.type);
  var human = humanOf(counts);
  var parts = {};
  (submission.parts || []).forEach(function (part) {
    var partCounts = countBands(groupChecks(submission, part.id), doneMap, submission.type);
    var partHuman = humanOf(partCounts);
    parts[part.id] = {
      total: partHuman.total,
      done: partHuman.done,
      remaining: partHuman.total - partHuman.done,
      counts: partCounts
    };
  });
  return {
    total: human.total,
    done: human.done,
    remaining: human.total - human.done,
    percent: human.total ? Math.round((human.done / human.total) * 100) : 0,
    allDone: human.total > 0 && human.done === human.total,
    counts: counts,
    parts: parts,
    checksTotal: counts.system.total + counts.flags.total + counts.manual.total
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

// Overlay session done-state onto a fresh submission copy and attach the
// part views (one per checklist part, or a single anonymous one), each with
// its three-band groups and band counts, plus overall progress and RAG.
// Parts can be worked in any order — the decision gate is what requires
// every part to be complete. Requires runAutoChecks() first.
function decorateSubmission (submission, doneMap, demoDate) {
  eachCheck(submission, function (check) {
    check.done = !!doneMap[submission.type + ':' + check.id];
  });
  submission.progress = computeProgress(submission, doneMap);
  submission.rag = computeRag(submission.progress, submission.deadline, demoDate);
  var defs = submission.parts || [{ id: null, label: null }];
  submission.partViews = defs.map(function (part) {
    return {
      id: part.id,
      label: part.label,
      groups: groupChecks(submission, part.id),
      counts: part.id ? submission.progress.parts[part.id].counts : submission.progress.counts,
      remaining: part.id ? submission.progress.parts[part.id].remaining : submission.progress.remaining
    };
  });
  return submission;
}

// Resolve a check's 'evidence' (see the data file _note) into a render-ready
// object for the check detail page — the data the system read for the check:
//   fields -> label/value pairs (a field with a 'dataset' gets an href into
//             that data viewer)
//   rows   -> the referenced rows, looked up by index from dataViewers[dataset]
//             or the packaging submission's own packagingData
//   fees   -> the registration fee breakdown (kind 'fees')
//   source -> where to see the full data ({ label, href })
// Returns null when the check carries no evidence.
function resolveEvidence (check, data, submission, base) {
  var ev = check.evidence;
  if (!ev) { return null; }
  var resolved = { fields: null, rows: null, fees: null, source: null, periodLabel: null };
  if (ev.fields) {
    resolved.fields = ev.fields.map(function (f) {
      return { label: f.label, value: f.value, href: f.dataset ? base + '?view=data&dataset=' + f.dataset : null };
    });
  }
  if (ev.rows) {
    var viewer = (data.dataViewers || {})[ev.rows.dataset] || {};
    var sourceRows = ev.rows.packagingData ? (submission.packagingData || []) : (viewer.rows || []);
    resolved.rows = (ev.rows.indexes || []).map(function (i) { return sourceRows[i]; }).filter(Boolean);
    resolved.periodLabel = ev.rows.packagingData ? (submission.period || null) : (viewer.periodLabel || null);
  }
  if (ev.kind === 'fees') {
    resolved.fees = (data.producer && data.producer.currentRegistration && data.producer.currentRegistration.registrationFees) || null;
  }
  if (ev.source) {
    resolved.source = {
      label: ev.source.label,
      href: ev.source.dataset ? base + '?view=data&dataset=' + ev.source.dataset : base + ev.source.href
    };
  }
  return resolved;
}

// Flags surfaced on the producer overview — one group per open submission,
// derived from the same checklist state the task list renders: failed or
// unverifiable system checks (tier 'rule') and non-green RAG flags (tier
// 'flag'). Row-level packaging `flag`s are joined on for the data detail.
// Items a person has already actioned/reviewed carry done + doneLabel so the
// overview stays in step with the task list. Sorted red above amber, done last.
async function buildFlagGroups (data, doneMap) {
  var groups = [];
  var opens = data.producer.openSubmissions || [];
  for (var i = 0; i < opens.length; i++) {
    var open = opens[i];
    var sub = findSubmission(data, open.type);
    var flags = [];
    if (sub) {
      await runAutoChecks(sub, data.org);
      eachCheck(sub, function (check) {
        var item = null;
        if (check.tier === 'rule' && check.result && (check.result.outcome === 'fail' || check.result.outcome === 'could-not-check')) {
          item = {
            tone: check.result.outcome === 'fail' ? 'red' : 'grey',
            tagText: check.result.outcome === 'fail' ? 'Needs action' : 'Could not check',
            reason: check.result.reason,
            doneLabel: 'Actioned'
          };
        } else if (check.tier === 'flag' && check.rag && check.rag.rating !== 'green') {
          item = {
            tone: check.rag.rating,
            tagText: check.rag.rating === 'red' ? 'Red' : 'Amber',
            reason: check.rag.reason,
            doneLabel: 'Reviewed'
          };
        }
        if (!item) { return; }
        item.checkId = check.id;
        item.checkTitle = check.title;
        item.done = !!doneMap[sub.type + ':' + check.id];
        item.rows = (sub.packagingData || []).filter(function (row) {
          return row.flag && row.flag.checkId === check.id;
        });
        flags.push(item);
      });
      flags.sort(function (a, b) {
        var rank = function (f) { return (f.done ? 10 : 0) + (f.tone === 'red' ? 0 : 1); };
        return rank(a) - rank(b);
      });
    }
    groups.push({
      type: open.type,
      typeLabel: sub ? sub.typeLabel : open.typeLabel,
      period: sub ? sub.period : null,
      refNumber: open.refNumber,
      date: open.date,
      flags: flags
    });
  }
  return groups;
}

function summariseCase (submission, doneMap, demoDate) {
  var progress = computeProgress(submission, doneMap);
  return {
    type: submission.type,
    typeLabel: submission.typeLabel,
    period: submission.period,
    deadlineLabel: submission.deadlineLabel,
    detail: (submission.parts && submission.parts.length > 1)
      ? 'Includes ' + submission.parts.slice(1).map(function (p) { return p.label; }).join(' and ')
      : null,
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
// Download — the data behind a viewer as a CSV attachment. File-backed viewers
// stream the original submission CSV; inline record/table viewers are rebuilt
// into a CSV from the same rows the page renders.
// ---------------------------------------------------------------------------

function csvCell (value) {
  var s = (value === null || value === undefined) ? '' : String(value);
  if (/[",\n\r]/.test(s)) { s = '"' + s.replace(/"/g, '""') + '"'; }
  return s;
}

function buildViewerCsv (viewer) {
  var lines = [];
  if (viewer.kind === 'table') {
    var cols = viewer.columns || [];
    lines.push(cols.map(function (c) { return csvCell(c.label); }).join(','));
    (viewer.rows || []).forEach(function (row) {
      lines.push(cols.map(function (c) { return csvCell(row[c.key]); }).join(','));
    });
  } else if (viewer.kind === 'record') {
    (viewer.rows || []).forEach(function (r) {
      lines.push(csvCell(r.label) + ',' + csvCell(r.value));
    });
  }
  return lines.join('\n');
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
      await runAutoChecks(submission, data.org);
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
        verification: verification,
        evidence: resolveEvidence(check, data, submission, base)
      });
    }

    // 2. Submission checklist
    if (submission) {
      await runAutoChecks(submission, data.org);
      // The H1 data for the registration's H1 part — the full GOV.UK example
      // large-producer submission file, rendered with the shared data-table
      // component (app/views/includes/data-table.njk).
      if (submission.parts) {
        submission.h1File = getSubmissionFile('2025-lp');
        submission.h1PeriodLabel = (data.dataViewers && data.dataViewers['packaging-h1']) ? data.dataViewers['packaging-h1'].periodLabel : null;
      }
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

    // 3. Full-width viewer for the packaging data file submitted with the
    //    registration — opened in a new tab from the checklist so the whole
    //    spreadsheet is visible.
    if (req.query.view === 'file') {
      var file = getSubmissionFile('2025-lp');
      if (!file) { return res.redirect(base + '?type=registration'); }
      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'file',
        org: data.org,
        file: file,
        periodLabel: (data.dataViewers && data.dataViewers['packaging-h1']) ? data.dataViewers['packaging-h1'].periodLabel : null
      });
    }

    // 4. Data viewer — a registration supporting file, or a historical packaging
    //    submission, shown in-system instead of via CSV download.
    if (req.query.view === 'data') {
      var viewer = (data.dataViewers || {})[req.query.dataset];
      if (!viewer) { return res.redirect(base + '?view=producer&section=overview'); }
      // Some viewers show a real example submission file rendered with the
      // shared data-table component. `viewer.fileId` names the file to load
      // (see app/lib/submission-files.js); packaging viewers default to the
      // GOV.UK large-producer example — same source as the checklist's H1 part.
      var viewerFile = viewer.fileId
        ? getSubmissionFile(viewer.fileId)
        : (viewer.kind === 'packaging' ? getSubmissionFile('2025-lp') : null);
      return res.render(version + '/' + VIEW, {
        version: version,
        base: base,
        mode: 'data',
        org: data.org,
        viewer: viewer,
        dataset: req.query.dataset,
        file: viewerFile,
        backHref: base + '?view=producer&section=' + (viewer.backSection || 'overview')
      });
    }

    // 4. Producer view — the single producer view, copied into this folder, as the entry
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
        if (pSub) { await runAutoChecks(pSub, data.org); }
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
        flagGroups: await buildFlagGroups(data, doneMap),
        flash: flash,
        // "Compare submissions" tables (packaging + registrations) submit to the
        // data comparison journey, same as producer-view/version-1, and come
        // back to this section.
        compareActionUrl: '/' + version + '/caseworking/data-comparison/from-single-view',
        compareOrgId: data.org.orgId,
        compareReturnUrl: base + '?view=producer&section=' + pSection
      });
    }

    // 5. Team-lead overview (default landing)
    var cases = [];
    for (var i = 0; i < (data.submissions || []).length; i++) {
      var s = data.submissions[i];
      await runAutoChecks(s, data.org);
      cases.push(summariseCase(s, doneMap, data.demoDate));
    }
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
  // Any check can be worked at any time — the decision gate is what requires
  // every part to be complete.
  // Download the data behind a viewer as a CSV. File-backed viewers stream the
  // original submission file; inline record/table viewers are rebuilt into a CSV.
  router.get(BASE + '/download', function (req, res) {
    var version = getVersion(req);
    var base = '/' + version + BASE;
    var data = loadData();
    var viewer = (data.dataViewers || {})[req.query.dataset];
    if (!viewer) { return res.redirect(base + '?view=producer&section=overview'); }

    var fileId = viewer.fileId || (viewer.kind === 'packaging' ? '2025-lp' : null);
    if (fileId) {
      var filePath = getSubmissionFilePath(fileId);
      if (filePath) { return res.download(filePath, viewer.filename || path.basename(filePath)); }
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="' + (viewer.filename || 'data.csv') + '"');
    res.send(buildViewerCsv(viewer));
  });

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

  // Record the accept/reject decision — gated server-side on every failed
  // system check actioned, every flag reviewed and every manual check done.
  router.post(BASE + '/submit-decision', async function (req, res) {
    var version = getVersion(req);
    var base = '/' + version + BASE;
    var data = loadData();
    var sd = sessionData(req);
    var type = req.body['submission-type'];
    var submission = findSubmission(data, type);
    if (!submission) { return res.redirect(base); }

    await runAutoChecks(submission, data.org);
    var progress = computeProgress(submission, sd[SK.checks] || {});
    if (progress.remaining > 0) {
      setFlash(sd, 'Action, review or complete all ' + progress.total + ' checks that need a person before recording a decision.', 'important');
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
