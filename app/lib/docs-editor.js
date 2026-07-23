'use strict'

/**
 * In-browser doc editor — LOCAL ONLY.
 *
 * Lets you edit hand-authored HTML docs in place (click the text, type, Save)
 * and writes the change straight back to the source .html file with a surgical
 * diff: only the inner HTML of the elements you actually edited changes; the
 * rest of the file stays byte-for-byte identical.
 *
 * No HTML-parser dependency. A small tokenizer (`scanEditable`) finds the byte
 * range of each top-most editable element's inner content. The SAME walk tags
 * elements on serve (`injectEditable`) and locates them on save (`applyEdits`),
 * so element N always maps to the same place as long as the file is unchanged.
 *
 * The route layer is responsible for the local-only gate (`!process.env.DYNO`)
 * and for only ever calling this on editable docs (`isEditableDoc`).
 */

// Block-level text containers the user may edit. Editing one edits its inline
// children (a, strong, em, span…) as part of its innerHTML. We only tag the
// TOP-MOST eligible element, so ranges never overlap and never nest.
const ELIGIBLE = new Set([
  'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'td', 'th', 'caption', 'figcaption', 'dt', 'dd', 'blockquote', 'summary'
])

// Contents of these are opaque — never scan or tag inside them.
const OPAQUE = new Set(['script', 'style', 'head', 'svg', 'pre', 'textarea', 'code'])

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
])

/**
 * Walk raw HTML and return the ordered byte ranges of each top-most editable
 * element's inner content: [{ tag, innerStart, innerEnd }, …].
 * Attributes are ignored, so the result is identical whether or not the html
 * has already had `data-de` markers injected.
 */
function scanEditable (html) {
  const ranges = []
  // Matches an HTML comment OR a start/end tag, capturing name and trailing slash.
  const tagRe = /<(!--[\s\S]*?--)>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g
  let m
  let opaque = null // tag name whose contents we're skipping, or null
  let open = null   // { tag, depth, innerStart } of the element we're capturing

  while ((m = tagRe.exec(html)) !== null) {
    if (m[1] !== undefined) continue // comment
    const isClose = m[2] === '/'
    const tag = m[3].toLowerCase()
    const selfClose = m[4] === '/' || VOID.has(tag)
    const tagStart = m.index
    const tagEnd = tagRe.lastIndex

    if (opaque) {
      if (isClose && tag === opaque) opaque = null
      continue
    }

    if (open) {
      // Only the captured element's own tag nesting matters for finding its close.
      if (tag === open.tag && !isClose && !selfClose) {
        open.depth++
      } else if (tag === open.tag && isClose) {
        open.depth--
        if (open.depth === 0) {
          ranges.push({ tag: open.tag, innerStart: open.innerStart, innerEnd: tagStart })
          open = null
        }
      }
      continue
    }

    // Top level.
    if (!isClose && OPAQUE.has(tag) && !selfClose) { opaque = tag; continue }
    if (!isClose && ELIGIBLE.has(tag) && !selfClose) {
      open = { tag: tag, depth: 1, innerStart: tagEnd }
    }
  }

  return ranges
}

/**
 * Should this doc be editable in the browser?
 * Excludes: partials/templates (_foo.html), generated visual artefacts
 * (journey maps, userflow diagrams — meta artifact-type="flow-map"), and any
 * doc that opts out with <!-- docs-editor:off -->.
 */
function isEditableDoc (html, relPath) {
  const base = relPath.split(/[\\/]/).pop()
  if (base.charAt(0) === '_') return false
  if (/artifact-type"\s+content="flow-map"/.test(html)) return false
  if (/<!--\s*docs-editor:off\s*-->/.test(html)) return false
  return true
}

/**
 * Return the html with `data-de="N"` markers on every editable element plus the
 * editor toolbar, styles and client script injected before </body>.
 * `meta` = { topic, type, file } identifies the file for the save endpoint.
 */
function injectEditable (html, meta) {
  const ranges = scanEditable(html)

  // Insert markers right-to-left so earlier offsets stay valid.
  let out = html
  for (let i = ranges.length - 1; i >= 0; i--) {
    const gt = ranges[i].innerStart - 1 // the '>' that closes the opening tag
    out = out.slice(0, gt) + ' data-de="' + i + '"' + out.slice(gt)
  }

  const cfg = JSON.stringify({
    topic: meta.topic, type: meta.type, file: meta.file, sig: ranges.length
  })
  const widget =
    TOOLBAR_HTML +
    '<style>' + EDITOR_CSS + '</style>' +
    '<script>window.__DOCS_EDIT__=' + cfg + ';\n' + CLIENT_JS + '</script>'

  const idx = out.lastIndexOf('</body>')
  return idx === -1 ? out + widget : out.slice(0, idx) + widget + out.slice(idx)
}

/**
 * Apply edits [{ index, next }] to raw html, replacing each element's inner
 * content. Returns { html, applied, count }. Right-to-left so offsets stay valid.
 */
function applyEdits (html, edits) {
  const ranges = scanEditable(html)
  const valid = (Array.isArray(edits) ? edits : [])
    .filter(function (e) {
      return e && Number.isInteger(e.index) && e.index >= 0 &&
        e.index < ranges.length && typeof e.next === 'string'
    })
    .sort(function (a, b) { return ranges[b.index].innerStart - ranges[a.index].innerStart })

  let out = html
  let applied = 0
  valid.forEach(function (e) {
    const r = ranges[e.index]
    out = out.slice(0, r.innerStart) + e.next + out.slice(r.innerEnd)
    applied++
  })
  return { html: out, applied: applied, count: ranges.length }
}

const TOOLBAR_HTML =
  '<div id="de-bar" data-nosnippet>' +
  '<span id="de-mark" title="Local doc editor">✎</span>' +
  '<button type="button" id="de-edit">Edit page</button>' +
  '<button type="button" id="de-save" hidden>Save</button>' +
  '<button type="button" id="de-cancel" hidden>Cancel</button>' +
  '<span id="de-status"></span>' +
  '</div>'

const EDITOR_CSS = [
  '#de-bar{position:fixed;bottom:16px;right:16px;z-index:99999;display:flex;align-items:center;',
  'gap:8px;background:#0b0c0c;color:#fff;padding:8px 12px;border-radius:6px;',
  'font-family:"GDS Transport",arial,sans-serif;font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
  '#de-mark{opacity:.7}',
  '#de-bar button{font:inherit;cursor:pointer;border:0;border-radius:4px;padding:6px 12px;background:#fff;color:#0b0c0c}',
  '#de-bar #de-save{background:#00703c;color:#fff}',
  '#de-bar #de-cancel{background:transparent;color:#fff;text-decoration:underline;padding:6px 4px}',
  '#de-status{opacity:.85;font-size:14px;max-width:220px}',
  'body.de-editing [data-de]{outline:1px dashed #b1b4b6;outline-offset:2px}',
  'body.de-editing [data-de]:hover{outline-color:#1d70b8}',
  'body.de-editing [data-de]:focus{outline:2px solid #ffdd00;background:#fff7bf}'
].join('')

// Kept ES5-ish and self-contained; runs inline in every editable doc (local only).
const CLIENT_JS = [
  '(function(){',
  'var cfg=window.__DOCS_EDIT__;if(!cfg)return;',
  // Automated browsers (Playwright screenshot tooling) set navigator.webdriver
  // — remove the toolbar so it never appears in captured doc screenshots.
  'if(navigator.webdriver){var b0=document.getElementById("de-bar");if(b0)b0.remove();return;}',
  'var bar=document.getElementById("de-bar"),bEdit=document.getElementById("de-edit"),',
  'bSave=document.getElementById("de-save"),bCancel=document.getElementById("de-cancel"),',
  'st=document.getElementById("de-status");',
  'var els=[].slice.call(document.querySelectorAll("[data-de]"));',
  'var orig={};function set(t){st.textContent=t||"";}',
  'function enter(){document.body.classList.add("de-editing");',
  'els.forEach(function(el){orig[el.getAttribute("data-de")]=el.innerHTML;el.setAttribute("contenteditable","true");});',
  'bEdit.hidden=true;bSave.hidden=false;bCancel.hidden=false;set(els.length+" editable regions");}',
  'function exit(){document.body.classList.remove("de-editing");',
  'els.forEach(function(el){el.removeAttribute("contenteditable");});',
  'bEdit.hidden=false;bSave.hidden=true;bCancel.hidden=true;}',
  'function cancel(){els.forEach(function(el){el.innerHTML=orig[el.getAttribute("data-de")];});exit();set("");}',
  'function save(){var edits=[];els.forEach(function(el){var id=el.getAttribute("data-de");',
  'if(el.innerHTML!==orig[id])edits.push({index:parseInt(id,10),next:el.innerHTML});});',
  'if(!edits.length){exit();set("No changes");return;}set("Saving "+edits.length+"…");',
  'var body="payload="+encodeURIComponent(JSON.stringify({topic:cfg.topic,type:cfg.type,file:cfg.file,sig:cfg.sig,edits:edits}));',
  'fetch("/docs-editor/save",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body})',
  '.then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})',
  '.then(function(res){if(!res.ok){set("Error: "+((res.j&&res.j.error)||"save failed"));return;}',
  'els.forEach(function(el){orig[el.getAttribute("data-de")]=el.innerHTML;});exit();set("Saved "+res.j.applied+" change(s)");})',
  '.catch(function(e){set("Error: "+e.message);});}',
  'bEdit.addEventListener("click",enter);bSave.addEventListener("click",save);bCancel.addEventListener("click",cancel);',
  '})();'
].join('')

module.exports = { scanEditable: scanEditable, isEditableDoc: isEditableDoc, injectEditable: injectEditable, applyEdits: applyEdits }
