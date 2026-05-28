#!/usr/bin/env node
/*
 * Claude Code PostToolUse hook for auto-snapshot.
 *
 * Registered in .claude/settings.local.json against Edit|Write|MultiEdit.
 * Claude Code pipes the tool event as JSON on stdin; we pull the edited
 * file_path, and if it's a watched UI file (extension in watch.config.json),
 * fire scripts/snapshot/on-change.js *detached* and return immediately, so
 * snapshotting never adds latency to an edit. All real work and logging
 * happens in the background process.
 *
 * This hook always exits 0 — it must never interrupt or fail an edit.
 */

const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')

function readStdin () {
  try {
    return fs.readFileSync(0, 'utf8')
  } catch (e) {
    return ''
  }
}

function main () {
  const raw = readStdin()
  if (!raw) process.exit(0)

  let event
  try {
    event = JSON.parse(raw)
  } catch (e) {
    process.exit(0)
  }

  const input = event.tool_input || event.toolInput || {}
  const filePath = input.file_path || input.filePath
  if (!filePath) process.exit(0)

  let config
  try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, 'watch.config.json'), 'utf8'))
  } catch (e) {
    process.exit(0)
  }
  const exts = config.extensions || ['.njk']
  if (!exts.some(function (ext) { return filePath.endsWith(ext) })) {
    process.exit(0)
  }

  const onChange = path.join(__dirname, 'on-change.js')
  const child = spawn('node', [onChange, filePath], {
    cwd: path.resolve(__dirname, '..', '..'),
    detached: true,
    stdio: 'ignore'
  })
  child.unref()
  process.exit(0)
}

main()
