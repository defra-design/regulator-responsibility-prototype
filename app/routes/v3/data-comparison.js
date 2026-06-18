// ============================================
// DATA COMPARISON — PROOF OF CONCEPT (caseworking)
// ============================================
// Self-contained milestone for the "Compare data across reporting periods"
// problem. ISOLATED: own route, own views (views/v3/data-comparison/), own mock
// data file (data/data-comparison-poc.json), own engine lib
// (lib/data-comparison-engine.js). Reads/writes no shared dataset or session
// state — every page is render-only and driven by query params, so each
// comparison has a shareable URL (good for a demo).
//
// The comparison data is keyed to the REAL producers in submissions.json, so the
// compare flow is reached from two entry points:
//   A. The existing caseworker submission detail pages (a "Compare data" button,
//      added in the allocation routes) link straight to /compare.
//   B. This milestone's own producer search → single producer view.
//
// Journey (Option B + the shared compare flow):
//   /v3/data-comparison              standard regulator index (modelled on the
//                                    canonical regulator-index) with a
//                                    "Compare historical data" link at the bottom
//   /v3/data-comparison/find         find a producer (search)
//   /v3/data-comparison/producer     single producer view + "Compare" actions
//   /v3/data-comparison/compare      pick what to compare (year-on-year, H1 v H2,
//                                    resubmission, reconcile)
//   /v3/data-comparison/results      summary of issues + side-by-side diff
//
// /compare and /results take orgId + type (+ optional ref); the engine resolves
// the current submission when no ref is given, so Option A can link in with just
// orgId + type.
//
// All HTML lives in the templates; this route only computes data objects via
// the engine and hands them to res.render.
// ============================================

const engine = require('../../lib/data-comparison-engine');

const version = 'v3';
const BASE = '/' + version + '/caseworking/data-comparison';
const VIEW = version + '/caseworking/data-comparison/';

// Build an encoded ?orgId=&type=&ref= query string from a request's query
// (ref omitted when absent). Keeps URL building consistent and safe (DRY).
function qstr (q) {
  let s = '?orgId=' + encodeURIComponent(q.orgId || '') + '&type=' + encodeURIComponent(q.type || '');
  if (q.ref) { s += '&ref=' + encodeURIComponent(q.ref); }
  return s;
}

function registerDataComparisonRoutes (router) {

  // ------------------------------------------
  // GET /data-comparison — standard regulator index (Option B entry).
  // Modelled on the canonical regulator-index page; "Compare historical data"
  // is a link at the bottom that opens the producer search.
  // ------------------------------------------
  router.get('/caseworking/data-comparison', function (req, res) {
    res.render(VIEW + 'index', {
      base: BASE,
      backLinkHref: '/?tab=caseworking',
      backLinkText: 'Back to caseworking'
    });
  });

  // ------------------------------------------
  // GET /data-comparison/find — find a producer (search).
  // ------------------------------------------
  router.get('/caseworking/data-comparison/find', function (req, res) {
    const q = (req.query.q || '').trim();
    res.render(VIEW + 'find', {
      query: q,
      producers: engine.searchProducers(q),
      base: BASE,
      findUrl: BASE + '/find',
      backLinkHref: BASE,
      backLinkText: 'Back to index'
    });
  });

  // ------------------------------------------
  // GET /data-comparison/producer — single producer view + "Compare" actions.
  // ------------------------------------------
  router.get('/caseworking/data-comparison/producer', function (req, res) {
    const view = engine.getProducerView(req.query.orgId);
    if (!view) { return res.redirect(BASE); }
    res.render(VIEW + 'producer', {
      p: view,
      compare: engine.getProducerCompareDefaults(req.query.orgId),
      resultsUrl: BASE + '/results',
      base: BASE,
      backLinkHref: BASE + '/find',
      backLinkText: 'Back to search'
    });
  });

  // ------------------------------------------
  // GET /data-comparison/compare — "select what to compare".
  // Accepts orgId + type (+ optional ref); resolves the current submission.
  // ------------------------------------------
  router.get('/caseworking/data-comparison/compare', function (req, res) {
    const q = req.query;
    const found = engine.resolve(q.orgId, q.type, q.ref);
    if (!found) { return res.redirect(BASE); }
    res.render(VIEW + 'compare', {
      producer: found.producer,
      submission: found.submission,
      type: q.type,
      options: engine.getCompareOptions(q.orgId, q.type, q.ref),
      yearsAvailable: engine.yearsAvailable(q.orgId, q.type, q.ref),
      resultsUrl: BASE + '/results',
      base: BASE,
      backLinkHref: BASE + '/producer?orgId=' + encodeURIComponent(q.orgId || ''),
      backLinkText: 'Back to producer'
    });
  });

  // ------------------------------------------
  // GET /data-comparison/from-single-view — entry point C: the multi-select
  // "Compare submissions" actions on the organisation single view. Reads the
  // ticked refs + the action, works out the right comparison, and redirects to
  // the canonical /results URL (so the result stays shareable). `return` is the
  // single-view URL to come back to.
  // ------------------------------------------
  router.get('/caseworking/data-comparison/from-single-view', function (req, res) {
    const q = req.query;
    const orgId = (q.orgId || '').toString();
    const type = (q.type || '').toString();
    let refs = q.refs || [];
    if (!Array.isArray(refs)) { refs = [refs]; }
    refs = refs.filter(Boolean);

    const ret = q.return || '';
    const head = '?orgId=' + encodeURIComponent(orgId) + '&type=' + encodeURIComponent(type);
    const tail = ret ? '&return=' + encodeURIComponent(ret) : '';

    // Reconcile against the other process — uses the year of a ticked row when
    // given, otherwise the engine falls back to the current submission.
    if (q.action === 'reconcile') {
      const ref = refs[0] ? '&ref=' + encodeURIComponent(refs[0]) : '';
      return res.redirect(BASE + '/results' + head + ref + '&mode=reconcile' + tail);
    }

    // Compare submissions.
    if (refs.length >= 2) {
      const refParams = refs.map(function (r) { return '&refs=' + encodeURIComponent(r); }).join('');
      return res.redirect(BASE + '/results' + head + '&mode=selected' + refParams + tail);
    }
    if (refs.length === 1) {
      // One row: show what changed on resubmission if it was resubmitted,
      // otherwise compare it year on year.
      const found = engine.getSubmission(orgId, type, refs[0]);
      const mode = (found && found.submission.resubmission) ? 'resubmission' : 'year-on-year';
      return res.redirect(BASE + '/results' + head + '&ref=' + encodeURIComponent(refs[0]) + '&mode=' + mode + tail);
    }
    // Nothing selected — go back to where we came from.
    return res.redirect(ret || BASE);
  });

  // ------------------------------------------
  // GET /data-comparison/results — summary + side-by-side diff.
  // Driven by query params (orgId, type, ref?, mode, yearsBack). mode=selected
  // takes a list of refs (the single-view multi-select) instead of a single ref.
  // ------------------------------------------
  router.get('/caseworking/data-comparison/results', function (req, res) {
    const q = req.query;
    let comparison;
    if (q.mode === 'selected') {
      let refs = q.refs || [];
      if (!Array.isArray(refs)) { refs = [refs]; }
      comparison = engine.buildSelectedComparison({
        orgId: q.orgId,
        type: q.type,
        refs: refs.filter(Boolean)
      });
    } else {
      comparison = engine.buildComparison({
        orgId: q.orgId,
        type: q.type,
        ref: q.ref,
        mode: q.mode || 'year-on-year',
        yearsBack: q.yearsBack
      });
    }
    if (!comparison || comparison.notFound) { return res.redirect(BASE); }
    const returnUrl = q.return ? decodeURIComponent(q.return) : null;
    res.render(VIEW + 'results', {
      c: comparison,
      yearsBack: q.yearsBack,
      base: BASE,
      returnUrl: returnUrl,
      compareAgainUrl: BASE + '/compare' + qstr(q),
      backLinkHref: returnUrl || (BASE + '/compare' + qstr(q)),
      backLinkText: returnUrl ? 'Back to the organisation' : 'Back to comparison options'
    });
  });

}

module.exports = { registerDataComparisonRoutes };
