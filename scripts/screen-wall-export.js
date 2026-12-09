#!/usr/bin/env node
/**
 * Export every screen wall card as a JPG (briefs/2026-12-08-screen-wall.md,
 * S28): each card, and each error state its menu can show, at 1000px wide.
 * A script, not a button, because Playwright is a devDependency only.
 *
 * Reads the wall page of the running prototype, so it exports what the wall
 * shows. Each card runs on its own throwaway session (?_wall), so edit mode
 * is off and nothing is saved. A card that failed, redirected or landed on
 * another page is listed at the end, not exported.
 *
 * Usage:
 *   node scripts/screen-wall-export.js [--area=v4-csoc] [--base=http://localhost:3000] [--out=<folder>]
 * Default folder: ~/Downloads/screen-wall-<area>-<YYYY-MM-DD>
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { chromium } = require('playwright')

const flags = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')))
const AREA = flags.area || 'v4-csoc'
const BASE = flags.base || 'http://localhost:3000'
const OUT = flags.out || path.join(os.homedir(), 'Downloads', 'screen-wall-' + AREA + '-' + new Date().toISOString().slice(0, 10))

const unescape = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")

// Each card on the wall: its anchor, the path it should show, its page and
// its error states (the menu's options that can be picked)
function cardsOf (html) {
  const parts = html.split(/(?=<div class="wall-card[ "][^>]*id="screen-)/).slice(1)
  return parts.map(part => {
    const head = /id="screen-([^"]+)" data-path="([^"]+)"/.exec(part)
    const frame = /<iframe src="([^"]+)"/.exec(part)
    const errors = [...part.matchAll(/data-url="([^"]+)"[^>]*data-label="([^"]+)"/g)]
      .filter(m => m[2]).map(m => ({ url: unescape(m[1]), key: m[2] }))
    const seen = new Set()
    return {
      anchor: head[1],
      path: head[2],
      url: frame ? unescape(frame[1]) : null,
      errors: errors.filter(e => !seen.has(e.key) && seen.add(e.key))
    }
  })
}

;(async () => {
  const wall = await fetch(BASE + '/screen-wall/' + AREA)
  if (!wall.ok) throw new Error('The wall did not load (' + wall.status + '). Is the prototype running?')
  const cards = cardsOf(await wall.text())
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1000, height: 760 } })
  const failed = []
  let saved = 0
  const shoot = async (name, url, expected) => {
    const res = await page.goto(BASE + url, { waitUntil: 'networkidle' })
    const landed = new URL(page.url()).pathname
    if (!res || !res.ok() || landed !== expected) {
      failed.push(name + ' (' + (res ? res.status() : 'no response') + (landed !== expected ? ', ' + landed : '') + ')')
      return
    }
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 85, fullPage: true })
    saved++
  }
  for (const card of cards) {
    if (!card.url) { failed.push(card.anchor + ' (not shown on the wall)'); continue }
    await shoot(card.anchor, card.url, card.path)
    for (const e of card.errors) await shoot(card.anchor + '--' + e.key.split('#')[1].replace(/[^a-z0-9]+/gi, '-'), e.url, card.path)
  }
  await browser.close()
  console.log(saved + ' screens saved to ' + OUT)
  if (failed.length) console.log('Not exported:\n  ' + failed.join('\n  '))
})().catch(err => { console.error(err.message); process.exit(1) })
