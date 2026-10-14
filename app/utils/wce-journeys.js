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

/**
 * The service map extract: touchpoints by id, and the user needs, pain points
 * and features grouped the way the tool links them. "Overarching" needs and
 * pain points attach to a step as a whole (by stepId) rather than to one
 * touchpoint, exactly as the tool's userNeedsByStep and painPointsByStep do.
 */
function serviceMap () {
  const catalogue = readJson(TOUCHPOINTS_FILE) || {};
  function groupBy (rows, key) {
    const out = {};
    (rows || []).forEach(function (r) {
      if (!r[key]) return;
      (out[r[key]] = out[r[key]] || []).push(r);
    });
    return out;
  }
  const byId = {};
  (catalogue.touchpoints || []).forEach(function (t) { byId[t.id] = t; });
  return {
    touchpointById: byId,
    needsByTouchpoint: groupBy(catalogue.userNeeds, 'touchpointId'),
    painsByTouchpoint: groupBy(catalogue.painPoints, 'touchpointId'),
    featuresByTouchpoint: groupBy(catalogue.features, 'touchpointId'),
    needsByStep: groupBy(catalogue.userNeeds, 'stepId'),
    painsByStep: groupBy(catalogue.painPoints, 'stepId')
  };
}

// Tag colour for each person in the Who band; anyone else is grey
const ACTOR_COLOURS = {
  'Rachel, team leader': 'yellow',
  'Sarah, caseworker': 'blue',
  'Dean, producer': 'green',
  'System': 'grey'
};

// The tool's placeholder options name no real team or initiative
const UNTAGGED_TEAM = 'Not assigned';
const UNTAGGED_INITIATIVES = ['None', 'Unknown'];

/** Which features a journey shows: those tagged its team or its initiative. */
function featureTags (journey) {
  const team = journey.team && journey.team !== UNTAGGED_TEAM ? journey.team : null;
  const initiative = journey.initiative && UNTAGGED_INITIATIVES.indexOf(journey.initiative) === -1 ? journey.initiative : null;
  return { team: team, initiative: initiative, label: [team, initiative].filter(Boolean).join(' or ') };
}

/** The whole file as the tool exported it, or null when none has been built. */
function loadFile () {
  const file = readJson(JOURNEYS_FILE);
  if (!file || !Array.isArray(file.journeys)) return null;
  return file;
}

/** Runs of consecutive steps with the same key, each as { first, span }. */
function groupRuns (steps, keyOf) {
  const groups = [];
  steps.forEach(function (s) {
    const key = keyOf(s);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.span += 1;
    } else {
      groups.push({ key: key, first: s, span: 1 });
    }
  });
  return groups;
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
  const map = serviceMap();
  // Step ids follow the step's position, so after a re-export a step can keep
  // its id but change its image; the export time on the URL defeats the cache
  const version = '?v=' + encodeURIComponent(String(file.exportedAt || '').replace(/[^0-9]/g, ''));
  const journeys = file.journeys.map(function (j) {
    const base = '/user-journeys/' + encodeURIComponent(j.id);
    const tags = featureTags(j);
    const steps = stepsOf(j).map(function (s, i) {
      const tp = map.touchpointById[s.touchpointId] || null;
      return {
        id: s.id,
        number: i + 1,
        touchpointId: s.touchpointId,
        touchpoint: tp ? tp.name : null,
        stage: tp ? tp.stage : null,
        stepId: tp ? tp.stepId : null,
        step: tp ? tp.step : null,
        description: s.description,
        offSystem: Boolean(s.offSystem),
        outcome: s.outcome || null,
        actor: s.actor || null,
        hasImage: Boolean(s.image),
        imageHref: s.image ? base + '/steps/' + encodeURIComponent(s.id) + '/image' + version : null,
        imageAlt: s.image ? s.image.alt : null
      };
    });
    return {
      id: j.id,
      name: j.name,
      team: j.team,
      initiative: j.initiative,
      steps: steps,
      // Header bands for the grid, the way the tool draws them: consecutive
      // steps on the same stage, step or touchpoint share one spanning cell.
      // Who does each run of steps, so a handover between people shows as a
      // break in the band
      actorGroups: groupRuns(steps, function (s) { return s.actor; }).map(function (g) {
        g.colour = ACTOR_COLOURS[g.key] || 'grey';
        return g;
      }),
      follows: j.follows || null,
      stageGroups: groupRuns(steps, function (s) { return s.stage; }),
      stepGroups: groupRuns(steps, function (s) { return s.stepId; }).map(function (g) {
        g.userNeeds = map.needsByStep[g.key] || [];
        g.painPoints = map.painsByStep[g.key] || [];
        return g;
      }),
      touchpointGroups: groupRuns(steps, function (s) { return s.touchpointId; }).map(function (g) {
        const linked = map.featuresByTouchpoint[g.key] || [];
        g.userNeeds = map.needsByTouchpoint[g.key] || [];
        g.painPoints = map.painsByTouchpoint[g.key] || [];
        g.features = linked.filter(function (f) {
          return (tags.team !== null && f.team === tags.team) || (tags.initiative !== null && f.initiative === tags.initiative);
        });
        g.featuresLinked = linked.length;
        return g;
      }),
      featureTag: tags.label,
      // The outcomes the journey covers, in the order its steps reach them
      outcomes: steps.reduce(function (list, s) {
        if (s.outcome && list.indexOf(s.outcome) === -1) list.push(s.outcome);
        return list;
      }, []),
      imageCount: steps.filter(function (s) { return s.hasImage; }).length,
      downloadHref: base + '/download'
    };
  });
  // A journey that follows another links to it, and that one lists what it leads to
  const byId = {};
  journeys.forEach(function (j) { byId[j.id] = j; j.leadsTo = []; });
  journeys.forEach(function (j) {
    const before = j.follows && byId[j.follows];
    j.follows = before ? { id: before.id, name: before.name } : null;
    if (before) before.leadsTo.push({ id: j.id, name: j.name });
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
