/**
 * The user journeys built for the WCE service mapping tool.
 *
 * scripts/wce-journeys/export.js writes app/data/wce-user-journeys.json, the
 * same file the tool imports: journeys of steps, each step keyed to one of the
 * tool's touchpoints (app/data/wce-touchpoints.json) with a screenshot as a
 * data URL. This reads both, names each step's stage, step and touchpoint,
 * and serves the file, a single journey, or one step's image.
 *
 * The journeys file is several megabytes of base64, so it is parsed once and
 * re-read only when it changes on disk.
 */
const fs = require('fs');
const path = require('path');

const JOURNEYS_FILE = path.join(__dirname, '..', 'data', 'wce-user-journeys.json');
const TOUCHPOINTS_FILE = path.join(__dirname, '..', 'data', 'wce-touchpoints.json');

const cache = {};

function readJson (file) {
  let mtime;
  try {
    mtime = fs.statSync(file).mtimeMs;
  } catch (e) {
    return null;
  }
  const hit = cache[file];
  if (hit && hit.mtime === mtime) return hit.data;
  let data = null;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.error('wce-journeys: could not parse ' + file + ': ' + e.message);
  }
  cache[file] = { mtime: mtime, data: data };
  return data;
}

function touchpointIndex () {
  const catalogue = readJson(TOUCHPOINTS_FILE);
  const byId = {};
  ((catalogue && catalogue.touchpoints) || []).forEach(function (t) { byId[t.id] = t; });
  return byId;
}

/** The whole file as the tool exported it, or null when none has been built. */
function loadFile () {
  const file = readJson(JOURNEYS_FILE);
  if (!file || !Array.isArray(file.journeys)) return null;
  return file;
}

function stepsOf (journey) {
  return Array.isArray(journey.steps) ? journey.steps : [];
}

/**
 * Journeys for display: each step carries its touchpoint's name, step and
 * stage, whether it has an image, and the image's URL on the prototype. The
 * data URLs themselves stay out, so the page is light.
 */
function listJourneys () {
  const file = loadFile();
  if (!file) return { exportedAt: null, journeys: [] };
  const byId = touchpointIndex();
  const journeys = file.journeys.map(function (j) {
    const base = '/user-journeys/' + encodeURIComponent(j.id);
    const steps = stepsOf(j).map(function (s, i) {
      const tp = byId[s.touchpointId] || null;
      return {
        id: s.id,
        number: i + 1,
        touchpointId: s.touchpointId,
        touchpoint: tp ? tp.name : null,
        stage: tp ? tp.stage : null,
        step: tp ? tp.step : null,
        description: s.description,
        hasImage: Boolean(s.image),
        imageHref: s.image ? base + '/steps/' + encodeURIComponent(s.id) + '/image' : null,
        imageAlt: s.image ? s.image.alt : null
      };
    });
    return {
      id: j.id,
      name: j.name,
      team: j.team,
      initiative: j.initiative,
      steps: steps,
      imageCount: steps.filter(function (s) { return s.hasImage; }).length,
      downloadHref: base + '/download'
    };
  });
  return { exportedAt: file.exportedAt, journeys: journeys };
}

function findJourney (id) {
  const file = loadFile();
  if (!file) return null;
  return file.journeys.find(function (j) { return j.id === id; }) || null;
}

/** A file holding one journey, in the tool's format, or null when no file exists. */
function serialiseJourney (journey) {
  const file = loadFile();
  if (!file) return null;
  return JSON.stringify({ format: file.format, version: file.version, exportedAt: file.exportedAt, journeys: [journey] }, null, 2) + '\n';
}

/** The file name the tool itself would give an export made on the export date. */
function fileName (exportedAt) {
  const date = String(exportedAt || new Date().toISOString()).slice(0, 10);
  return 'wce-user-journeys-' + date + '.json';
}

/** A file name for one journey, from its name, falling back to its id. */
function journeyFileName (journey) {
  const slug = String(journey.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return 'wce-user-journey-' + (slug || journey.id) + '.json';
}

/** One step's image as { mime, buffer }, or null. */
function stepImage (journeyId, stepId) {
  const journey = findJourney(journeyId);
  if (!journey) return null;
  const step = stepsOf(journey).find(function (s) { return s.id === stepId; });
  if (!step || !step.image) return null;
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(step.image.url);
  if (!m) return null;
  return { mime: m[1], buffer: Buffer.from(m[2], 'base64') };
}

module.exports = {
  JOURNEYS_FILE: JOURNEYS_FILE,
  loadFile: loadFile,
  listJourneys: listJourneys,
  findJourney: findJourney,
  serialiseJourney: serialiseJourney,
  fileName: fileName,
  journeyFileName: journeyFileName,
  stepImage: stepImage
};
