// ============================================
// SUBMISSION FILES VIEWER — PROOF OF CONCEPT
// ============================================
// In-system viewer for the GOV.UK example packaging-data submission files.
// Lets a regulator view a producer's full CSV submission as a scrollable table
// without downloading it. Demonstrates the shared data-table component
// (app/views/includes/data-table.njk) which any other POC can reuse.
//
// ISOLATED: own route + own view (views/v3/caseworking/submission-files/).
// Data comes from the shared loader (lib/submission-files.js), which parses the
// CSVs in app/assets/submission-files/ (see that folder's README).
//
// URL: /v3/caseworking/submission-files
//   (no params)     -> list of available example files
//   ?file=<id>      -> the selected file rendered as a scrollable table
// ============================================

const { getVersion } = require('../../utils/route-utils');
const { listSubmissionFiles, getSubmissionFile } = require('../../lib/submission-files');

const BASE = '/caseworking/submission-files';
const VIEW = 'caseworking/submission-files/index';

function registerSubmissionFilesRoutes (router) {
  router.get(BASE, function (req, res) {
    const version = getVersion(req);
    const base = '/' + version + BASE;
    const fileId = req.query.file;

    if (fileId) {
      const file = getSubmissionFile(fileId);
      if (file) {
        return res.render(version + '/' + VIEW, { mode: 'file', base: base, file: file });
      }
    }

    res.render(version + '/' + VIEW, { mode: 'list', base: base, files: listSubmissionFiles() });
  });
}

module.exports = { registerSubmissionFilesRoutes };
