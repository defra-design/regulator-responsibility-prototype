// ============================================
// CASEWORK ALLOCATION PURE FUNCTIONS (Phase 32)
// ============================================
//
// Pure data-in, data-out utilities for the casework allocation
// feature. No Express, no session, no CoC / allocation module
// imports — pure Node.js only.
//
// Called by:  app/routes/v3/casework.js
// Tested by:  tests/lib/casework-allocation.test.js
//
// Exports: applyAssignment, applyUnassign, validCaseworker,
//          filterKnownKeys, stripUnchecked, pickerLocalsFor
// ============================================

/**
 * Returns a NEW assignments map with each key in keys set to
 * { caseworkerId: caseworker.id, caseworkerName: caseworker.name }.
 * Does not mutate the input map — callers control persistence.
 * (ALLOC-01, ALLOC-04)
 *
 * @param {Object} assignments  Current assignment map (case.key → {caseworkerId, caseworkerName})
 * @param {string[]} keys       Case keys to assign
 * @param {{ id: string, name: string }} caseworker  Caseworker to assign
 * @returns {Object}            New assignment map
 */
function applyAssignment (assignments, keys, caseworker) {
  var result = Object.assign({}, assignments)
  keys.forEach(function (key) {
    result[key] = { caseworkerId: caseworker.id, caseworkerName: caseworker.name }
  })
  return result
}

/**
 * Returns a NEW assignments map with each key in keys deleted.
 * Keys not present in the map are a no-op. Does not mutate the
 * input map — callers control persistence. (ALLOC-02)
 *
 * @param {Object} assignments  Current assignment map
 * @param {string[]} keys       Case keys to unassign
 * @returns {Object}            New assignment map
 */
function applyUnassign (assignments, keys) {
  var result = Object.assign({}, assignments)
  keys.forEach(function (key) {
    delete result[key]
  })
  return result
}

/**
 * Returns the matching roster object for a known caseworker id,
 * or null for an unknown / empty id.
 * Used to whitelist the assign-to field before writing to the map
 * (T-32-01 threat mitigation).
 *
 * @param {string} id           Caseworker id to look up
 * @param {Array<{id: string, name: string}>} roster  Known caseworkers
 * @returns {{ id: string, name: string } | null}
 */
function validCaseworker (id, roster) {
  var found = roster.filter(function (cw) { return cw.id === id })[0]
  return found || null
}

/**
 * Returns only the entries from keys that are present in knownKeys.
 * Unknown / injected keys are silently dropped before any map write
 * (T-32-02 threat mitigation).
 *
 * @param {string[]} keys       Incoming case keys
 * @param {string[]} knownKeys  Whitelist of valid keys (from buildAllCases())
 * @returns {string[]}
 */
function filterKnownKeys (keys, knownKeys) {
  return keys.filter(function (key) { return knownKeys.indexOf(key) !== -1 })
}

/**
 * Normalises a raw checkbox value (string, array, or undefined)
 * to a plain array with falsy values and the Prototype Kit
 * '_unchecked' sentinel removed. (ALLOC-04, CLAUDE.md hard rule)
 *
 * @param {string | string[] | undefined} raw  req.body checkbox value
 * @returns {string[]}
 */
function stripUnchecked (raw) {
  var arr = Array.isArray(raw) ? raw : (raw ? [raw] : [])
  return arr.filter(function (v) { return v && v !== '_unchecked' })
}

/**
 * Returns the locals the picker page needs to decide pre-selection
 * and whether to show the 'Unassign' option.
 *
 * When pending.length === 1 and that case is currently assigned,
 * returns { isReassign: true, currentCaseworkerId: <id>, pendingCount: 1 }.
 *
 * For batches or unassigned single cases, returns
 * { isReassign: false, currentCaseworkerId: null, pendingCount: N }.
 *
 * Keeps batches unchecked (Pitfall 6 — no pre-select on batches,
 * D-06 single-reassign intent only).
 *
 * @param {Object} assignments  Current assignment map
 * @param {string[]} pending    Case keys being assigned
 * @returns {{ currentCaseworkerId: string|null, isReassign: boolean, pendingCount: number }}
 */
function pickerLocalsFor (assignments, pending) {
  var currentCaseworkerId = null
  var isReassign = false
  if (pending.length === 1 && assignments && assignments[pending[0]]) {
    currentCaseworkerId = assignments[pending[0]].caseworkerId
    isReassign = true
  }
  return {
    currentCaseworkerId: currentCaseworkerId,
    isReassign: isReassign,
    pendingCount: pending.length
  }
}

module.exports = {
  applyAssignment: applyAssignment,
  applyUnassign: applyUnassign,
  validCaseworker: validCaseworker,
  filterKnownKeys: filterKnownKeys,
  stripUnchecked: stripUnchecked,
  pickerLocalsFor: pickerLocalsFor
}
