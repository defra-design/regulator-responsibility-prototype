import csv, re, html, difflib, unicodedata, io

D = "app/assets/compliance-checklist/dp-large/"
F1 = "[REG]packaging-data-pom-checklist-2026.csv"
F2 = "[H2] DR H2 2026 checklist (2)(Packaging Checklist H2).csv"
OUT = "app/docs/caseworking/compliance-checks/pom-h1-h2-comparison.html"

SKIP = {'comments', 'questions', 'links'}

def load(f):
    rows = list(csv.reader(open(D + f, encoding='cp1252')))
    out, sec = [], None
    for r in rows:
        c = [x.strip() for x in r]
        c0 = c[0] if c else ''
        c1 = c[1] if len(c) > 1 else ''
        c2 = c[2] if len(c) > 2 else ''
        c5 = c[5] if len(c) > 5 else ''
        if c0 and not re.fullmatch(r'\d+', c0) and c0.lower() not in SKIP:
            sec = c0
        if re.fullmatch(r'\d+', c0) and c1:
            out.append({'sec': sec, 'n': c0, 'q': c1, 'g': c2, 'link': c5})
    return out

H1, H2 = load(F1), load(F2)

def norm(t):
    t = unicodedata.normalize('NFKD', t)
    for a, b in [('’', "'"), ('\xa0', ' ')]:
        t = t.replace(a, b)
    return re.sub(r'\s+', ' ', t).strip().lower()

# --- global best-pair-first matching (same method as the verification) ---
cand = sorted(((difflib.SequenceMatcher(None, norm(a['q']), norm(b['q'])).ratio(), i, j)
               for i, a in enumerate(H1) for j, b in enumerate(H2)), reverse=True)
ui, uj, pair = set(), set(), {}
for r, i, j in cand:
    if r < 0.50 or i in ui or j in uj:
        continue
    ui.add(i); uj.add(j); pair[i] = (j, r)

# --- merged display order: H1 order, with H2-only rows inserted by H2 position ---
rows = [(i, pair[i][0] if i in pair else None) for i in range(len(H1))]
for j in [x for x in range(len(H2)) if x not in uj]:
    pos = len(rows)
    for k, (a, b) in enumerate(rows):
        if b is not None and b > j:
            pos = k; break
    rows.insert(pos, (None, j))

# --- word-level diff highlighting, preserving every character ---
def tok(t):
    return re.findall(r'\s+|\S+', t)

def marked(a, b, side):
    """Return `side`'s text with changed words wrapped. Text itself is unaltered."""
    ta, tb = tok(a), tok(b)
    sm = difflib.SequenceMatcher(None, [norm(x) for x in ta], [norm(x) for x in tb])
    out = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        src = ta[i1:i2] if side == 'a' else tb[j1:j2]
        seg = html.escape("".join(src)).replace("\n", "<br>")
        if tag == 'equal' or not seg.strip():
            out.append(seg)
        else:
            cls = 'del' if side == 'a' else 'ins'
            out.append('<span class="%s">%s</span>' % (cls, seg))
    return "".join(out)

def plain(t):
    return html.escape(t).replace("\n", "<br>")

TAG = {'same': ('match--same', 'Identical'),
       'reworded': ('match--similar', 'Reworded'),
       'h1': ('match--large', 'H1 only'),
       'h2': ('match--small', 'H2 only')}

body, counts, cur = [], {'same': 0, 'reworded': 0, 'h1': 0, 'h2': 0}, None
for i, j in rows:
    sec = H1[i]['sec'] if i is not None else H2[j]['sec']
    if sec != cur:
        if cur is not None:
            body.append('</tbody></table>')
        cur = sec
        body.append('<h3 class="govuk-heading-m">%s</h3>' % html.escape(sec))
        body.append('<table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--s">'
                    'Section &ldquo;%s&rdquo;, questions verbatim</caption>'
                    '<thead class="govuk-table__head"><tr class="govuk-table__row">'
                    '<th scope="col" class="govuk-table__header" style="width:8%%">Match</th>'
                    '<th scope="col" class="govuk-table__header" style="width:46%%">H1 &mdash; POM Application Checklist</th>'
                    '<th scope="col" class="govuk-table__header" style="width:46%%">H2 &mdash; Packaging Checklist H2</th>'
                    '</tr></thead><tbody class="govuk-table__body">' % html.escape(sec))
    if i is not None and j is not None:
        kind = 'same' if pair[i][1] >= 0.999 else 'reworded'
        if kind == 'same':
            c1, c2 = plain(H1[i]['q']), plain(H2[j]['q'])
        else:
            c1, c2 = marked(H1[i]['q'], H2[j]['q'], 'a'), marked(H1[i]['q'], H2[j]['q'], 'b')
        n1, n2 = H1[i]['n'], H2[j]['n']
    elif i is not None:
        kind, c1, c2, n1, n2 = 'h1', plain(H1[i]['q']), '<span class="none">No equivalent question</span>', H1[i]['n'], None
    else:
        kind, c1, c2, n1, n2 = 'h2', '<span class="none">No equivalent question</span>', plain(H2[j]['q']), None, H2[j]['n']
    counts[kind] += 1
    cls, lbl = TAG[kind]
    body.append('<tr class="govuk-table__row">'
                '<td class="govuk-table__cell"><span class="match %s">%s</span></td>'
                '<td class="govuk-table__cell">%s%s</td>'
                '<td class="govuk-table__cell">%s%s</td></tr>'
                % (cls, lbl,
                   ('<span class="qn">Q%s</span>' % n1) if n1 else '', c1,
                   ('<span class="qn">Q%s</span>' % n2) if n2 else '', c2))
body.append('</tbody></table>')

# --- guidance-column differences ---
gdiff = []
for i, j in rows:
    if i is None or j is None:
        continue
    a, b = H1[i]['g'], H2[j]['g']
    la, lb = H1[i]['link'], H2[j]['link']
    if norm(a) != norm(b) or norm(la) != norm(lb):
        gdiff.append((i, j, a, b, la, lb))

grows = []
for i, j, a, b, la, lb in gdiff:
    grows.append('<tr class="govuk-table__row">'
                 '<td class="govuk-table__cell">%s</td><td class="govuk-table__cell">%s%s</td>'
                 '<td class="govuk-table__cell">%s%s</td></tr>'
                 % (plain(H1[i]['q'][:110]) + ('&hellip;' if len(H1[i]['q']) > 110 else ''),
                    marked(a, b, 'a') if norm(a) != norm(b) else plain(a),
                    ('<br><span class="lnk">Link: %s</span>' % plain(la)) if la.strip() else '',
                    marked(a, b, 'b') if norm(a) != norm(b) else plain(b),
                    ('<br><span class="lnk">Link: %s</span>' % plain(lb)) if lb.strip() else ''))

open('/private/tmp/claude-501/-Users-alexcolbeck-Github-regulator-responsibility-prototype/521e2033-d0d6-4b0b-8eb9-d2d10b416efa/scratchpad/parts.py','w').write(repr({'body':"".join(body),'grows':"".join(grows),'counts':counts,'n1':len(H1),'n2':len(H2),'ngd':len(gdiff)}))
print(counts, len(H1), len(H2), 'guidance diffs:', len(gdiff))

HEADER = open('app/docs/caseworking/compliance-checks/checklist-cross-analysis.html', encoding='utf-8').read()
# Borrowed from a sibling doc so this stays in step with them. The docs no
# longer carry their own header and footer markup — they carry a
# <!-- docs-chrome --> marker, and app/lib/docs-chrome.js injects the real
# chrome when the doc is served. So head_boiler picks the marker up with the
# rest of the opening boilerplate, and there is no footer left to borrow.
head_boiler = HEADER[HEADER.index('<body class="govuk-template__body">'):HEADER.index('<div class="govuk-width-container">')]
footer = '</body>\n</html>\n'

doc = '''<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <!-- Index metadata — read by the /docs listing. Keep these accurate. -->
  <title>Large direct registrants: packaging data (POM) checklist, H1 vs H2</title>
  <meta name="description" content="Every question on the large direct registrant packaging data (POM) checklist, H1 against H2, verbatim from the source spreadsheets, with the differences highlighted. Large producers only.">
  <meta name="artifact-type" content="research">
  <meta name="artifact-date" content="2026-08-03">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    body { font-family: "GDS Transport", arial, sans-serif; }
    .match { display: inline-block; font-size: 13px; font-weight: 700; padding: 1px 6px; border-radius: 3px; white-space: nowrap; }
    .match--same { background: #cce2d8; color: #00703c; }
    .match--similar { background: #fcd7b3; color: #b35900; }
    .match--small { background: #ece7f6; color: #4c2c92; }
    .match--large { background: #d2e2f1; color: #144e81; }
    .del { background: #f6d7d2; color: #942514; text-decoration: line-through; }
    .ins { background: #cce2d8; color: #005a30; font-weight: 700; }
    .none { color: #6f777b; font-style: italic; }
    .qn { display: inline-block; background: #f3f2f1; color: #383f43; font-size: 12px; font-weight: 700;
          padding: 0 5px; border-radius: 3px; margin-right: 6px; vertical-align: 1px; }
    .lnk { color: #505a5f; font-size: 14px; word-break: break-all; }
    .govuk-table .govuk-table__cell { vertical-align: top; font-size: 15px; line-height: 1.4; }
    .govuk-table .govuk-table__header { font-size: 15px; }
    .num { text-align: right; }
    .value-prop { font-size: 1.25rem; line-height: 1.45; font-weight: 700; border-left: 6px solid #1d70b8; padding-left: 18px; margin: 24px 0; }
    .scroller { overflow-x: auto; }
    @media print { .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer { display: none; } }
    .govuk-grid-column-full > section > p, .govuk-grid-column-full > section > ul { max-width: 46em; }
  </style>
</head>
''' + head_boiler + '''<div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Notes and thinking</strong>
        <span class="govuk-phase-banner__text">Compliance checks</span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All notes and thinking</a>

    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-two-thirds">
          <span class="govuk-caption-xl">Caseworking</span>
          <h1 class="govuk-heading-xl">Large direct registrants: packaging data (POM) checklist, H1 vs H2</h1>
          <p class="govuk-body">This page covers <strong>large direct registrants only</strong>. Small direct registrants have no packaging data checklist &mdash; they get a single combined checklist with one packaging question in it, decoded at <a class="govuk-link" href="/docs/caseworking/compliance-checks/regulator-checklist-small-direct-registrants">compliance checks: small direct registrants</a>. Compliance schemes, reprocessors and exporters have separate checklists, not covered here.</p>
          <p class="govuk-body">Every question on the large direct registrant packaging data checklist, H1 against H2, in the checklist&rsquo;s own section order. The question text is reproduced <strong>verbatim from the source spreadsheets</strong> &mdash; this page is generated from those files, not retyped.</p>
          <p class="govuk-body">Where a question was reworded, the changed words are highlighted: <span class="del">removed in H2</span> and <span class="ins">added in H2</span>. Everything else is unmarked and identical.</p>

          <nav aria-label="Contents">
            <h2 class="govuk-heading-s govuk-!-margin-bottom-2">Contents</h2>
            <ul class="govuk-list govuk-list--bullet govuk-body-s">
              <li><a class="govuk-link" href="#summary">Summary</a></li>
              <li><a class="govuk-link" href="#changes">The differences at a glance</a></li>
              <li><a class="govuk-link" href="#side-by-side">Side by side, question by question</a></li>
              <li><a class="govuk-link" href="#guidance">Where the guidance column differs</a></li>
              <li><a class="govuk-link" href="#method">How this page was produced</a></li>
            </ul>
          </nav>
        </div>
      </div>

      <div class="govuk-grid-row">
        <div class="govuk-grid-column-full">
          <hr class="govuk-section-break govuk-section-break--l">

          <section id="summary">
            <h2 class="govuk-heading-l">Summary</h2>
            <p class="value-prop">H1 and H2 are the same checklist run twice. 28 of H1&rsquo;s 30 questions have an H2 counterpart, and 20 of those are identical word for word. Only one rewording changes what a caseworker should do.</p>
            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-table__caption--m">H1 ({N1} questions) against H2 ({N2} questions)</caption>
              <thead class="govuk-table__head"><tr class="govuk-table__row">
                <th scope="col" class="govuk-table__header">Match</th>
                <th scope="col" class="govuk-table__header num">Questions</th>
                <th scope="col" class="govuk-table__header">Meaning</th>
              </tr></thead>
              <tbody class="govuk-table__body">
                <tr class="govuk-table__row"><td class="govuk-table__cell"><span class="match match--same">Identical</span></td><td class="govuk-table__cell num">{SAME}</td><td class="govuk-table__cell">Character-for-character the same question in both checklists.</td></tr>
                <tr class="govuk-table__row"><td class="govuk-table__cell"><span class="match match--similar">Reworded</span></td><td class="govuk-table__cell num">{REW}</td><td class="govuk-table__cell">The same check, with a clause added or a reference renamed.</td></tr>
                <tr class="govuk-table__row"><td class="govuk-table__cell"><span class="match match--large">H1 only</span></td><td class="govuk-table__cell num">{H1O}</td><td class="govuk-table__cell">On the H1 checklist with no H2 equivalent.</td></tr>
                <tr class="govuk-table__row"><td class="govuk-table__cell"><span class="match match--small">H2 only</span></td><td class="govuk-table__cell num">{H2O}</td><td class="govuk-table__cell">On the H2 checklist with no H1 equivalent.</td></tr>
                <tr class="govuk-table__row"><td class="govuk-table__cell"><strong>Overlap</strong></td><td class="govuk-table__cell num"><strong>28</strong></td><td class="govuk-table__cell"><strong>93% of H1&rsquo;s questions reappear in H2; 67% are unchanged.</strong></td></tr>
              </tbody>
            </table>
          </section>

          <hr class="govuk-section-break govuk-section-break--l">

          <section id="changes">
            <h2 class="govuk-heading-l">The differences at a glance</h2>
            <p class="govuk-body">Eleven questions differ in some way. Five of them only rename a document or swap one word.</p>
            <ol class="govuk-list govuk-list--number">
              <li><strong>Recyclability (RAM) assessment</strong> &mdash; the only rewording that changes the outcome. H1 requires a rating for all household packaging or none; H2 permits accepting the data with the rating missing, treating anything absent as red.</li>
              <li><strong>Period comparison</strong> &mdash; H2 adds a resubmission check: compare the new data against what it replaced and confirm the change is explained.</li>
              <li><strong>Unlikely RAM ratings</strong> &mdash; H2 drops H1&rsquo;s note that no validations exist, and adds a check of last half&rsquo;s checklist before re-querying.</li>
              <li><strong>Reusable packaging</strong> &mdash; H2 adds that the producer should already have been warned in H1.</li>
              <li><strong>Closing correspondence</strong> &mdash; a registration letter in H1, a cover email in H2.</li>
              <li><strong>Prior-checklist review</strong> &mdash; &ldquo;last years checklist&rdquo; becomes &ldquo;last half&rsquo;s checklist&rdquo;.</li>
              <li><strong>Tonnages against declared activities</strong> &mdash; &ldquo;org details CSV&rdquo; becomes &ldquo;registration details CSV&rdquo;.</li>
              <li><strong>Highest weight vs main activity</strong> &mdash; &ldquo;the general information&rdquo; becomes &ldquo;the registration file&rdquo;.</li>
              <li><strong>Payment and fee</strong> &mdash; H1 only. That year&rsquo;s registration is the chargeable event.</li>
              <li><strong>Accept or reject the registration file on RPD</strong> &mdash; H1 only. The registration is decided in H1.</li>
              <li><strong>Online marketplace methodology</strong> &mdash; H2 only. Methodologies are due each April.</li>
            </ol>
          </section>

          <hr class="govuk-section-break govuk-section-break--l">

          <section id="side-by-side">
            <h2 class="govuk-heading-l">Side by side, question by question</h2>
            <p class="govuk-body">In the checklist&rsquo;s own section order. <span class="qn">Q1</span> markers are the question numbers as they appear in the source spreadsheets &mdash; note that both files repeat some numbers, which is how they were authored.</p>
            <div class="scroller">
{BODY}
            </div>
          </section>

          <hr class="govuk-section-break govuk-section-break--l">

          <section id="guidance">
            <h2 class="govuk-heading-l">Where the guidance column differs</h2>
            <p class="govuk-body">The checklists also carry a &ldquo;Notes &amp; Guidance&rdquo; column telling the caseworker where to look. It differs on {NGD} questions &mdash; including one where the <em>question</em> is identical but H2 adds a supporting link.</p>
            <div class="scroller">
            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-table__caption--s">Notes &amp; Guidance, verbatim, where H1 and H2 differ</caption>
              <thead class="govuk-table__head"><tr class="govuk-table__row">
                <th scope="col" class="govuk-table__header" style="width:22%">Question</th>
                <th scope="col" class="govuk-table__header" style="width:39%">H1 guidance</th>
                <th scope="col" class="govuk-table__header" style="width:39%">H2 guidance</th>
              </tr></thead>
              <tbody class="govuk-table__body">
{GROWS}
              </tbody>
            </table>
            </div>
          </section>

          <hr class="govuk-section-break govuk-section-break--l">

          <section id="method">
            <h2 class="govuk-heading-l">How this page was produced</h2>
            <ul class="govuk-list govuk-list--bullet">
              <li>Generated directly from the two source spreadsheets in <code>app/assets/compliance-checklist/dp-large/</code>: <code>[REG]packaging-data-pom-checklist-2026.csv</code> (H1) and <code>[H2] DR H2 2026 checklist (2)(Packaging Checklist H2).csv</code> (H2). No question was retyped, so the text is verbatim including the source&rsquo;s own spelling and punctuation.</li>
              <li>Only the checklist question tabs are included. The <em>Reg POM Standard Responses</em> tab is excluded &mdash; it is suggested wording for replying to a producer, not a check.</li>
              <li>Questions were paired by text similarity, taking the strongest available match first so that no question could be mispaired by processing order. A pair is <span class="match match--same">Identical</span> only at 100% similarity after normalising whitespace and curly quotes; anything from 50% to 99% is <span class="match match--similar">Reworded</span>. Nothing fell between 50% and the nearest genuine pair.</li>
              <li>Highlighting is a word-level diff. It marks which words changed; it does not alter the text of either column.</li>
              <li>Counts reconcile: {SAME} identical + {REW} reworded + {H1O} H1-only = {N1} H1 questions; {SAME} + {REW} + {H2O} H2-only = {N2} H2 questions.</li>
            </ul>
          </section>

        </div>
      </div>
    </main>
  </div>

''' + footer

P = eval(open('/private/tmp/claude-501/-Users-alexcolbeck-Github-regulator-responsibility-prototype/521e2033-d0d6-4b0b-8eb9-d2d10b416efa/scratchpad/parts.py').read())
doc = (doc.replace('{BODY}', P['body']).replace('{GROWS}', P['grows'])
          .replace('{SAME}', str(P['counts']['same'])).replace('{REW}', str(P['counts']['reworded']))
          .replace('{H1O}', str(P['counts']['h1'])).replace('{H2O}', str(P['counts']['h2']))
          .replace('{N1}', str(P['n1'])).replace('{N2}', str(P['n2'])).replace('{NGD}', str(P['ngd'])))
open(OUT, 'w', encoding='utf-8').write(doc)
print("written", OUT, len(doc), "bytes")
