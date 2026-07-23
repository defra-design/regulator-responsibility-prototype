'use strict'

/**
 * Flow recorder — LOCAL ONLY.
 *
 * Record a userflow by demonstration: hit "Record flow", click through the
 * real prototype, hit "Stop". The recorder writes a `<slug>.flow.json` manifest
 * — the exact input the existing userflow pipeline already consumes:
 *
 *   capture-flow.js  <slug>.flow.json  <scratch>   (Playwright: screenshots + button rects)
 *   build-flow-diagram.js  <scratch>/flow-capture.json   ->  /docs/<topic>/flows/<slug>
 *
 * So the only new thing here is auto-writing the manifest; downstream capture
 * and build are unchanged and stay button-aware with faithful screenshots.
 *
 * State lives in the prototype-kit session (`flow-recording`) because every
 * click reloads the page and wipes the injected script. The client beacons one
 * event per page: `visit` on load, `click` when a link/button advances the
 * journey (carrying a snapshot of the form fields filled on that page, so
 * capture can reproduce POST state via `setup`).
 *
 * The route layer owns the local-only gate (`!process.env.DYNO`).
 */

// Topics the manifest may be written under (matches the docs library tree).
const TOPICS = ['certificates-of-compliance', 'caseworking', 'shared']

function isValidTopic (t) { return TOPICS.indexOf(t) !== -1 }

/**
 * Assemble a flow.json manifest object from a session recording.
 * recording.events is an ordered list of { t:'visit', url, label } and
 * { t:'click', selector, text, setup:[…] }. meta = { title, topic, slug, date }.
 */
function buildManifest (recording, meta) {
  const events = (recording && recording.events) || []
  const steps = []
  const used = {}

  events.forEach(function (ev) {
    if (ev.t === 'visit') {
      // Skip a reload of the same page with no click in between.
      const prev = steps[steps.length - 1]
      if (prev && prev.url === ev.url && !prev.next) return
      steps.push({ id: uniqueId(ev.url, used), url: ev.url, label: ev.label || '[Screen label]' })
    } else if (ev.t === 'click' && steps.length) {
      const last = steps[steps.length - 1]
      if (Array.isArray(ev.setup) && ev.setup.length) last.setup = ev.setup
      last.next = [{ click: ev.selector, label: ev.text || '[Action]' }]
    }
  })

  // The final step has no destination, so drop any dangling drive click.
  if (steps.length && steps[steps.length - 1].next) delete steps[steps.length - 1].next

  return {
    title: meta.title || '[Flow title]',
    description: meta.description || '',
    topic: meta.topic,
    slug: meta.slug,
    date: meta.date,
    scenarios: [
      { name: meta.title || '[Scenario name]', steps: steps }
    ]
  }
}

function uniqueId (url, used) {
  let base = String(url || '').split('?')[0].replace(/^\/+|\/+$/g, '').split('/').pop() || 'step'
  base = base.replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'step'
  let id = base
  let n = 2
  while (used[id]) { id = base + '-' + n; n++ }
  used[id] = true
  return id
}

/**
 * Inject the recorder control, styles and script before </body>.
 * state = { active, count } from the session; the client renders the right
 * control state and continues an in-progress recording across page loads.
 */
function injectRecorder (html, state) {
  const cfg = JSON.stringify({ active: !!state.active, count: state.count || 0 })
  const widget =
    CONTROL_HTML +
    '<style>' + RECORDER_CSS + '</style>' +
    '<script>window.__FLOW_REC__=' + cfg + ';\n' + CLIENT_JS + '</script>'
  const idx = html.lastIndexOf('</body>')
  return idx === -1 ? html + widget : html.slice(0, idx) + widget + html.slice(idx)
}

const CONTROL_HTML =
  '<div id="fr-bar" data-nosnippet>' +
  '<button type="button" id="fr-rec"><span class="fr-dot"></span>Record flow</button>' +
  '<span id="fr-live" hidden><span class="fr-dot fr-pulse"></span><span id="fr-count">0</span> steps</span>' +
  '<button type="button" id="fr-stop" hidden>Stop &amp; save</button>' +
  '<button type="button" id="fr-cancel" hidden>Cancel</button>' +
  '<span id="fr-msg"></span>' +
  '</div>' +
  '<div id="fr-dialog" hidden><div id="fr-dialog-inner">' +
  '<h2>Save recorded flow</h2>' +
  '<label>Title<br><input id="fr-title" type="text" autocomplete="off"></label>' +
  '<label>Topic<br><select id="fr-topic">' +
  '<option value="certificates-of-compliance">certificates-of-compliance</option>' +
  '<option value="caseworking">caseworking</option>' +
  '<option value="shared">shared</option>' +
  '</select></label>' +
  '<label>Slug<br><input id="fr-slug" type="text" autocomplete="off"></label>' +
  '<div id="fr-dialog-actions"><button type="button" id="fr-save">Save manifest</button>' +
  '<button type="button" id="fr-close">Close</button></div>' +
  '<div id="fr-result"></div>' +
  '</div></div>'

const RECORDER_CSS = [
  '#fr-bar{position:fixed;bottom:16px;left:16px;z-index:99999;display:flex;align-items:center;gap:8px;',
  'background:#0b0c0c;color:#fff;padding:8px 12px;border-radius:6px;font-family:"GDS Transport",arial,sans-serif;',
  'font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,.3)}',
  '#fr-bar button{font:inherit;cursor:pointer;border:0;border-radius:4px;padding:6px 12px;background:#fff;color:#0b0c0c}',
  '#fr-bar #fr-rec{display:flex;align-items:center;gap:8px}',
  '#fr-bar #fr-stop{background:#d4351c;color:#fff}',
  '#fr-bar #fr-cancel{background:transparent;color:#fff;text-decoration:underline;padding:6px 4px}',
  '#fr-live{display:flex;align-items:center;gap:8px}',
  '.fr-dot{width:10px;height:10px;border-radius:50%;background:#d4351c;display:inline-block}',
  '.fr-pulse{animation:fr-blink 1s steps(2,start) infinite}',
  '@keyframes fr-blink{to{visibility:hidden}}',
  '#fr-msg{opacity:.85;font-size:14px;max-width:240px}',
  '#fr-dialog{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}',
  '#fr-dialog-inner{background:#fff;color:#0b0c0c;padding:24px;border-radius:8px;max-width:560px;width:92%;',
  'font-family:"GDS Transport",arial,sans-serif;box-shadow:0 4px 20px rgba(0,0,0,.3)}',
  '#fr-dialog-inner h2{margin:0 0 16px;font-size:22px}',
  '#fr-dialog-inner label{display:block;margin-bottom:12px;font-size:16px}',
  '#fr-dialog-inner input,#fr-dialog-inner select{font:inherit;padding:6px 8px;width:100%;border:2px solid #0b0c0c;margin-top:4px}',
  '#fr-dialog-actions{display:flex;gap:12px;margin-top:8px}',
  '#fr-dialog-actions #fr-save{background:#00703c;color:#fff;border:0;border-radius:4px;padding:8px 14px;cursor:pointer;font:inherit}',
  '#fr-dialog-actions #fr-close{background:transparent;border:0;text-decoration:underline;cursor:pointer;font:inherit}',
  '#fr-result{margin-top:16px;font-size:15px}',
  '#fr-result pre{background:#f3f2f1;padding:10px;overflow:auto;font-size:13px;white-space:pre-wrap}',
  // The `hidden` attribute must win: the id-specificity display rules above
  // (e.g. #fr-dialog{display:flex}) otherwise override [hidden]{display:none},
  // leaving the save dialog and control states permanently visible and unclosable.
  '#fr-rec[hidden],#fr-live[hidden],#fr-stop[hidden],#fr-cancel[hidden],#fr-dialog[hidden]{display:none!important}'
].join('')

// ES5-ish, self-contained. Runs inline on every prototype page (local only).
const CLIENT_JS = [
  '(function(){',
  // Automated browsers (Playwright capture/screenshot tooling) set
  // navigator.webdriver — remove the control so it never appears in generated
  // screenshots or flow diagrams.
  'if(navigator.webdriver){var b0=document.getElementById("fr-bar");if(b0)b0.remove();var d0=document.getElementById("fr-dialog");if(d0)d0.remove();return;}',
  'var S=window.__FLOW_REC__||{active:false,count:0};',
  'var bar=document.getElementById("fr-bar");if(!bar)return;',
  'var bRec=document.getElementById("fr-rec"),live=document.getElementById("fr-live"),',
  'cnt=document.getElementById("fr-count"),bStop=document.getElementById("fr-stop"),',
  'bCancel=document.getElementById("fr-cancel"),msg=document.getElementById("fr-msg"),',
  'dlg=document.getElementById("fr-dialog"),elTitle=document.getElementById("fr-title"),',
  'elTopic=document.getElementById("fr-topic"),elSlug=document.getElementById("fr-slug"),',
  'bSave=document.getElementById("fr-save"),bClose=document.getElementById("fr-close"),',
  'result=document.getElementById("fr-result");',
  'function set(t){msg.textContent=t||"";}',
  'function paint(){bRec.hidden=S.active;live.hidden=!S.active;bStop.hidden=!S.active;bCancel.hidden=!S.active;cnt.textContent=S.count;}',
  // ---- selector + form helpers ----
  'function cssEsc(s){return String(s).replace(/(["\\\\])/g,"\\\\$1");}',
  'function labelOf(){var h=document.querySelector("main h1,h1");return (h&&h.textContent.trim())||document.title||location.pathname;}',
  'function selForNav(el){',
  'if(el.tagName==="A"&&el.getAttribute("href"))return "a[href=\\""+cssEsc(el.getAttribute("href"))+"\\"]";',
  'var txt=(el.tagName==="INPUT")?el.value:el.textContent;txt=(txt||"").replace(/\\s+/g," ").trim();',
  'if(txt&&txt.length<=60)return "text=\\""+txt.replace(/"/g,"")+"\\"";',
  'if(el.id)return "#"+cssEsc(el.id);',
  'if(el.getAttribute("name"))return el.tagName.toLowerCase()+"[name=\\""+cssEsc(el.getAttribute("name"))+"\\"]";',
  'return el.tagName.toLowerCase();}',
  'function fieldSel(el){if(el.id)return "#"+cssEsc(el.id);',
  'if(el.name){var b=el.tagName.toLowerCase()+"[name=\\""+cssEsc(el.name)+"\\"]";',
  'if(el.type==="checkbox"||el.type==="radio")return b+"[value=\\""+cssEsc(el.value)+"\\"]";return b;}return null;}',
  'function formSetup(){var out=[],seen={};',
  'var fields=document.querySelectorAll("input,textarea");',
  '[].forEach.call(fields,function(el){',
  'var ty=(el.type||"text").toLowerCase();',
  'if(ty==="hidden"||ty==="submit"||ty==="button"||ty==="password"||ty==="file"||ty==="reset")return;',
  'if(el.name==="_csrf")return;var sel=fieldSel(el);if(!sel)return;',
  'if(ty==="checkbox"||ty==="radio"){if(el.checked)out.push({check:sel});}',
  'else{var v=el.value;if(v!==""&&v!=null){out.push({fill:[sel,v]});}}',
  '});return out;}',
  // ---- beacons ----
  'function beacon(obj){try{var body="payload="+encodeURIComponent(JSON.stringify(obj));',
  'navigator.sendBeacon("/flow-recorder/event",new Blob([body],{type:"application/x-www-form-urlencoded"}));}catch(e){}}',
  'function visit(){beacon({t:"visit",url:location.pathname+location.search,label:labelOf()});}',
  // ---- click capture ----
  'document.addEventListener("click",function(e){',
  'if(!window.__FLOW_REC__||!window.__FLOW_REC__.active)return;',
  'var t=e.target;if(t.closest("#fr-bar")||t.closest("#fr-dialog"))return;',
  'var el=t.closest(\'a[href],button,input[type="submit"],input[type="image"],[role="button"]\');if(!el)return;',
  'if(el.tagName==="A"){var href=el.getAttribute("href")||"";if(!href||href.charAt(0)==="#"||href.indexOf("javascript:")===0||el.target==="_blank")return;}',
  'if(el.tagName==="BUTTON"&&el.type==="button")return;',
  'S.count++;cnt.textContent=S.count;',
  'beacon({t:"click",selector:selForNav(el),text:((el.tagName==="INPUT"?el.value:el.textContent)||"").replace(/\\s+/g," ").trim(),setup:formSetup()});',
  '},true);',
  // ---- control actions ----
  'function api(path,obj){return fetch("/flow-recorder/"+path,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},',
  'body:"payload="+encodeURIComponent(JSON.stringify(obj||{}))}).then(function(r){return r.json();});}',
  'bRec.addEventListener("click",function(){api("start",{url:location.pathname+location.search,label:labelOf()}).then(function(){S.active=true;S.count=1;paint();set("Recording — click through the journey");});});',
  'bCancel.addEventListener("click",function(){api("cancel",{}).then(function(){S.active=false;S.count=0;paint();set("Recording cancelled");});});',
  'bStop.addEventListener("click",function(){elTitle.value="";elSlug.value="";result.innerHTML="";dlg.hidden=false;elTitle.focus();});',
  'bClose.addEventListener("click",function(){dlg.hidden=true;});',
  'elTitle.addEventListener("input",function(){elSlug.value=elTitle.value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");});',
  'bSave.addEventListener("click",function(){var meta={title:elTitle.value.trim(),topic:elTopic.value,slug:elSlug.value.trim()};',
  'if(!meta.title||!meta.slug){result.textContent="Enter a title and slug.";return;}',
  'result.textContent="Saving…";',
  'api("stop",meta).then(function(j){if(!j.ok){result.textContent="Error: "+(j.error||"save failed");return;}',
  'S.active=false;S.count=0;paint();',
  'result.innerHTML="<p>Manifest written to <code>"+j.path+"</code></p><p>Now run:</p><pre>"+j.commands.join("\\n")+"</pre>";});});',
  'paint();if(S.active)visit();',
  '})();'
].join('')

module.exports = {
  TOPICS: TOPICS,
  isValidTopic: isValidTopic,
  buildManifest: buildManifest,
  injectRecorder: injectRecorder
}
