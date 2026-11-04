#!/usr/bin/env python3
"""Generate the grey IT process flow doc.

One self-contained HTML page: a two-lane process flow showing how a caseworker
takes a submission from RPD (the pEPR Regulators' Service), works it in grey IT
(spreadsheets, Power BI, SharePoint, email) and actions the outcome back in RPD.

    python3 scripts/generate-grey-it-process-flow.py

Writes app/docs/shared/overview/grey-it-process-flow.html. Content, geometry,
CSS and markup all live here; never hand-edit the output.
"""
import html
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'app', 'docs', 'shared', 'overview', 'grey-it-process-flow.html')

def esc(s): return html.escape(s, quote=True)

# ---- sources ------------------------------------------------------------------
NEEDS = '/docs/caseworking/research/regulator-user-needs'
GAPS = '/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS'
CAP = '/docs/caseworking/problem-statements/problem-statement-supporting-regulators#direct-registrants-capability-map'
PMAP = '/docs/shared/overview/regulator-process-map'

SRC = {
    'cm1': (NEEDS, 'CWM-01: notified about new work'),
    'cm2': (NEEDS, 'CWM-04: assign submissions'),
    'cm3': (NEEDS, 'CWM-15: workload across the team'),
    'cm4': (NEEDS, 'CWM-20: my work in one place'),
    'ai-scattered': (NEEDS, 'Active investigation (AI): all information on a producer in one place'),
    'ai-notes': (NEEDS, 'Active investigation (AI): history of activity and notes'),
    'xc-live': (NEEDS, 'Cross-cutting (XC): see live data'),
    'gap1': (GAPS + '#1-workflow-and-case-management', 'Grey IT gaps 1: workflow and case management'),
    'gap2': (GAPS + '#2-dashboard-and-management-reporting', 'Grey IT gaps 2: dashboards'),
    'gap4': (GAPS + '#4-historical-data-retention-and-comparison', 'Grey IT gaps 4: historical data'),
    'gap5': (GAPS + '#5-re-submission-audit-trail', 'Grey IT gaps 5: re-submission audit trail'),
    'gap7': (GAPS + '#7-companies-house-and-fame-data-integration', 'Grey IT gaps 7: Companies House and FAME'),
    'gap8': (GAPS + '#8-live-data-and-single-source-of-truth', 'Grey IT gaps 8: live data'),
    'gap11': (GAPS + '#11-public-register-and-enforcement-reporting', 'Grey IT gaps 11: public register and enforcement'),
    'gap-ea': (GAPS + '#differences-between-ea-and-niea', 'Grey IT gaps: differences between England and Northern Ireland'),
    'cap': (CAP, 'Capability map: direct registrants'),
    'pmap': (PMAP, 'pEPR yearly cycle process map'),
}

# ---- tools ---------------------------------------------------------------------
TOOLS = {
    'rpd': ('RPD', '#D3E3FD', '#041E49'),
    'powerbi': ('Power BI', '#FFE08A', '#3D2E00'),
    'sheet': ('Spreadsheet', '#C4EED0', '#0A3D1E'),
    'sharepoint': ('SharePoint', '#C2E7FF', '#001D35'),
    'email': ('Email', '#C2E7FF', '#001D35'),
    'ch': ('Companies House / FAME', '#EADDFF', '#21005D'),
    'r': ('R scripts', '#FFE08A', '#3D2E00'),
}

# ---- the flow ------------------------------------------------------------------
# (col, lane, title, detail, [tools], [sources])  lane: 'rpd' | 'grey'
STEPS = [
    (0, 'rpd', 'Check RPD for new submissions', 'RPD does not notify, so check by hand.', ['rpd'], ['cm1', 'pmap']),
    (1, 'grey', 'Pull data out of RPD', 'Copies are 2 to 3 days old.', ['powerbi', 'r', 'sheet'], ['gap-ea', 'gap8', 'xc-live']),
    (2, 'grey', 'Add to the workload tracker', 'A spreadsheet that team leaders update by hand.', ['sheet'], ['cm2', 'cm3', 'cm4', 'gap1']),
    (3, 'grey', 'Work through the compliance checklist', 'Compliance checklists are worked through by hand, one per producer.', ['sheet'], ['gap4', 'gap7', 'ai-scattered']),
    (4, 'grey', 'Decide the outcome', 'Accept or reject. Registration: grant or refuse. CSoC: accept or cancel.', ['sheet'], ['pmap']),
    (4, 'rpd', 'Contact the producer', 'Registration: query in RPD. Others: reject with reasons, then email.', ['rpd', 'email'], ['pmap', 'ai-notes']),
    (5, 'rpd', 'Enter the decision in RPD', 'Grant, refuse, accept, reject or cancel, by type.', ['rpd'], ['cap']),
    (6, 'grey', 'Retype the outcome', 'Type it into the workload tracker by hand.', ['sheet', 'email'], ['gap1', 'gap11']),
    (7, 'rpd', 'Spot the packaging data re-submission', 'Packaging data only. RPD does not flag it.', ['rpd'], ['cm1', 'gap5']),
]

# arrows between steps, by step number: left to right, or up and down between two cards in one column
EDGES = [(1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 5), (5, 7), (7, 8), (8, 9)]

# question asked on the arrow between two steps, keyed by (from, to) step numbers
GATES = {(8, 9): 'Is this packaging data?', (5, 6): 'Contact', (6, 5): 'Reply'}

PHASES = [('Get the work', 0, 2), ('Check it', 3, 3), ('Decide', 4, 6), ('Round again', 7, 7)]

# ---- geometry ------------------------------------------------------------------
LBL = 136           # lane label column
CW = 176            # card width
CARD_H = {'rpd': 184, 'grey': 196}   # every card in a lane is this tall, so edges line up
GAP = 36
PH = 40             # phase band height
RET = 52            # return channel below the phase band
LANE_H = {'rpd': 248, 'grey': 260}   # 32px above and below the cards in each lane
TOP = PH + RET + 16 # top of the lanes
NCOL = max(s[0] for s in STEPS) + 1
W = LBL + NCOL * CW + (NCOL - 1) * GAP + 24
H = TOP + LANE_H['rpd'] + LANE_H['grey'] + 4
LANE_Y = {'rpd': TOP + LANE_H['rpd'] / 2, 'grey': TOP + LANE_H['rpd'] + LANE_H['grey'] / 2}
AH = 3  # arrowhead reach past the line end
DOT = 3.5  # start-of-connector port

def cx(col): return LBL + col * (CW + GAP) + CW / 2

def arrow(points, dashed=False):
    d = 'M ' + ' L '.join(f'{x:.1f} {y:.1f}' for x, y in points)
    dash = ' stroke-dasharray="6 6"' if dashed else ''
    x0, y0 = points[0]
    return (f'<path d="{d}" fill="none" stroke="#0B57D0" stroke-width="2.5" stroke-linejoin="round"{dash} marker-end="url(#arr)"/>'
            f'<circle cx="{x0:.1f}" cy="{y0:.1f}" r="{DOT}" fill="#0B57D0"/>')

def gate(x, y, text):
    """A question pill sitting on a connector, centred on (x, y)."""
    w = 7.2 * len(text) + 20
    return (f'<rect x="{x - w / 2:.1f}" y="{y - 13}" width="{w:.1f}" height="26" rx="13" fill="#FFFFFF" stroke="#0B57D0" stroke-width="2"/>'
            f'<text x="{x:.1f}" y="{y + 1}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" fill="#0B57D0">{esc(text)}</text>')

def connect(a, b, label=None):
    """Orthogonal connector from step a's right edge to step b's left edge, or
    between two cards stacked in one column (up and down arrows side by side)."""
    if a[0] == b[0]:
        up = LANE_Y[b[1]] < LANE_Y[a[1]]
        x = cx(a[0]) + (-28 if up else 28)
        y0 = LANE_Y[a[1]] + (-CARD_H[a[1]] / 2 if up else CARD_H[a[1]] / 2)
        y1 = LANE_Y[b[1]] + (CARD_H[b[1]] / 2 + AH if up else -CARD_H[b[1]] / 2 - AH)
        path = arrow([(x, y0), (x, y1)])
        if label:
            path += f'<text x="{x + (-10 if up else 10):.1f}" y="{(y0 + y1) / 2 + 4:.1f}" text-anchor="{"end" if up else "start"}" font-size="12" font-weight="700" fill="#0B57D0">{esc(label)}</text>'
        return path
    ax, ay = cx(a[0]) + CW / 2, LANE_Y[a[1]]
    bx, by = cx(b[0]) - CW / 2 - AH, LANE_Y[b[1]]
    if ay == by:
        return arrow([(ax, ay), (bx, by)]) + (gate((ax + bx) / 2, ay, label) if label else '')
    mx = (ax + bx + AH) / 2
    # the question sits on the vertical run, at the lane boundary where no card can be
    return arrow([(ax, ay), (mx, ay), (mx, by), (bx, by)]) + (gate(mx, TOP + LANE_H['rpd'], label) if label else '')

def build_svg():
    out = [f'<svg class="flow__svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" aria-hidden="true">',
           '<defs><marker id="arr" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M 0 0.5 L 12 6 L 0 11.5 z" fill="#0B57D0" stroke="#0B57D0" stroke-linejoin="round"/></marker></defs>']
    # lanes
    for key, y0, fill, stroke in (('rpd', TOP, '#EAF1FD', '#C4D6F4'), ('grey', TOP + LANE_H['rpd'], '#F0F1F3', '#D5D8DD')):
        out.append(f'<rect x="0" y="{y0}" width="{W}" height="{LANE_H[key]}" rx="16" fill="{fill}" stroke="{stroke}"/>')
    # phase band
    for label, c0, c1 in PHASES:
        x0, x1 = cx(c0) - CW / 2, cx(c1) + CW / 2
        out.append(f'<rect x="{x0}" y="0" width="{x1 - x0}" height="{PH - 8}" rx="8" fill="#DDE3EA"/>')
        out.append(f'<text x="{(x0 + x1) / 2}" y="{PH / 2 - 2}" text-anchor="middle" dominant-baseline="middle" font-size="13" font-weight="700" fill="#444746" letter-spacing=".06em" style="text-transform:uppercase">{esc(label)}</text>')
        # phase edge → lanes
        out.append(f'<line x1="{x0}" y1="{TOP + 12}" x2="{x0}" y2="{H - 16}" stroke="#C4C7C5" stroke-dasharray="2 6"/>')
    # connectors: steps in column order; a column with two cards branches from and to its neighbours
    bycol = {}
    for s in STEPS: bycol.setdefault(s[0], []).append(s)
    cols = sorted(bycol)
    for a, b in EDGES:
        out.append(connect(STEPS[a - 1], STEPS[b - 1], GATES.get((a, b))))
    # return: last step back to the first, along the channel above the lanes
    last, first = STEPS[-1], STEPS[0]
    ry = PH + RET / 2
    lx, ly = cx(last[0]), LANE_Y[last[1]] - CARD_H[last[1]] / 2
    fx, fy = cx(first[0]), LANE_Y[first[1]] - CARD_H[first[1]] / 2 - AH
    out.append(arrow([(lx, ly), (lx, ry), (fx, ry), (fx, fy)], dashed=True))
    out.append(f'<text x="{(lx + fx) / 2}" y="{ry - 9}" text-anchor="middle" font-size="12" font-weight="700" fill="#0B57D0">Packaging data is re-submitted. Nothing tells the team.</text>')
    out.append('</svg>')
    return '\n'.join(out)

def chip(key):
    label, bg, fg = TOOLS[key]
    return f'<span class="tool" style="background:{bg};color:{fg}">{esc(label)}</span>'

def src_links(keys):
    return ', '.join(f'<a class="govuk-link" href="{SRC[k][0]}">{esc(SRC[k][1])}</a>' for k in keys)

def build_cards():
    out = []
    for n, (col, lane, title, detail, tools, srcs) in enumerate(STEPS, 1):
        x, y = cx(col), LANE_Y[lane]
        out.append(f'<div class="card card--{lane}" style="left:{x}px;top:{y}px"><div class="card__tools">{"".join(chip(t) for t in tools)}</div><div class="card__head"><span class="card__num">{n}</span><p class="card__title">{esc(title)}</p></div><p class="card__detail">{esc(detail)}</p></div>')
    for key, label, sub in (('rpd', 'RPD', 'pEPR Regulators’ Service'), ('grey', 'Grey IT', 'Spreadsheets, Power BI, SharePoint, email')):
        out.append(f'<div class="lane lane--{key}" style="top:{LANE_Y[key]}px"><p class="lane__title">{esc(label)}</p><p class="lane__sub">{esc(sub)}</p></div>')
    return '\n'.join(out)

def build_table():
    rows = []
    for n, (col, lane, title, detail, tools, srcs) in enumerate(STEPS, 1):
        where = 'RPD' if lane == 'rpd' else 'Grey IT'
        rows.append(f'<tr class="govuk-table__row"><td class="govuk-table__cell">{n}</td><td class="govuk-table__cell">{esc(title)}</td><td class="govuk-table__cell">{where}</td><td class="govuk-table__cell">{"".join(chip(t) for t in tools)}</td><td class="govuk-table__cell">{src_links(srcs)}</td></tr>')
    return '\n'.join(rows)

CSS = '''
    :root {
      --primary: #0B57D0; --on-primary: #FFFFFF; --primary-container: #D3E3FD; --on-primary-container: #041E49;
      --surface: #F8FAFD; --surface-lowest: #FFFFFF; --surface-low: #F0F4F9; --surface-container: #E9EEF6; --surface-high: #DDE3EA; --surface-highest: #D3DBE5;
      --on-surface: #1F1F1F; --on-surface-variant: #444746; --outline: #747775; --outline-variant: #C4C7C5;
      --shadow-1: 0 1px 2px rgba(0,0,0,.30), 0 1px 3px 1px rgba(0,0,0,.15);
      --shadow-2: 0 1px 2px rgba(0,0,0,.30), 0 2px 6px 2px rgba(0,0,0,.15);
      --r-m: 12px; --r-l: 16px;
    }
    body, body * { font-family: arial, sans-serif; }
    body { background: var(--surface); }
    .govuk-main-wrapper { color: var(--on-surface); }
    .govuk-heading-xl { font-size: 45px; line-height: 52px; font-weight: 400; letter-spacing: 0; color: var(--on-surface); margin-bottom: 20px; }
    .headline-s { font-size: 24px; line-height: 32px; font-weight: 400; color: var(--on-surface); margin: 48px 0 12px; }
    .lede { font-size: 18px; line-height: 28px; color: var(--on-surface-variant); max-width: 44em; margin: 0 0 20px; }
    .govuk-body, .govuk-list { font-size: 16px; line-height: 24px; color: var(--on-surface); }
    .prose { max-width: 40em; }
    .govuk-link { color: var(--primary); }

    .key { display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; margin: 8px 0 20px; font-size: 14px; line-height: 20px; color: var(--on-surface-variant); }
    .key__item { display: flex; align-items: center; gap: 8px; }
    .key__sw { width: 22px; height: 16px; border-radius: 5px; display: inline-block; }
    .key__sw--rpd { background: #EAF1FD; border: 1px solid #C4D6F4; }
    .key__sw--grey { background: #F0F1F3; border: 1px solid #D5D8DD; }
    .key__sw--arrow { width: 26px; height: 0; border-top: 2.5px solid var(--primary); border-radius: 0; }
    .key__sw--dash { width: 26px; height: 0; border-top: 2.5px dashed var(--primary); border-radius: 0; }

    /* the flow is a fixed-size drawing; it scrolls sideways rather than scaling */
    .flow-wrap { position: relative; left: 50%; width: calc(100vw - 48px); margin-left: calc(24px - 50vw); box-sizing: border-box; background: var(--surface-low); border-radius: 28px; overflow-x: auto; padding: 28px 24px 28px; }
    .flow { position: relative; margin: 0 auto; }
    .flow__svg { display: block; }
    .card { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; width: 176px; background: var(--surface-lowest); border-radius: var(--r-l); box-shadow: var(--shadow-2); padding: 12px 14px 14px; }
    .card--rpd { border-top: 4px solid var(--primary); height: 184px; }
    .card--grey { border-top: 4px solid var(--outline); height: 196px; }
    .card__head { display: flex; align-items: flex-start; gap: 8px; margin: 0 0 6px; }
    .card__num { flex: 0 0 auto; width: 24px; height: 24px; border-radius: 50%; background: var(--primary); color: var(--on-primary); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
    .card--grey .card__num { background: var(--on-surface-variant); }
    .card__tools { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .tool { display: inline-block; font-size: 10px; line-height: 14px; font-weight: 700; padding: 2px 7px; border-radius: 6px; max-width: 100%; box-sizing: border-box; }
    .card__title { font-size: 15px; line-height: 20px; font-weight: 700; margin: 2px 0 0; color: var(--on-surface); }
    .card__detail { font-size: 12px; line-height: 16px; color: var(--on-surface-variant); margin: 0; }
    .lane { position: absolute; left: 12px; width: 112px; transform: translateY(-50%); }
    .lane__title { font-size: 20px; line-height: 24px; font-weight: 700; margin: 0 0 4px; color: var(--on-surface); }
    .lane--rpd .lane__title { color: var(--primary); }
    .lane__sub { font-size: 12px; line-height: 16px; color: var(--on-surface-variant); margin: 0; }

    .table-wrap { border: 1px solid var(--outline-variant); border-radius: var(--r-l); overflow: hidden; background: var(--surface-lowest); }
    .govuk-table { margin: 0; }
    .govuk-table__head .govuk-table__row { background: #f3f2f1; }
    .govuk-table__header, .govuk-table__cell { padding: 10px; font-size: 14px; line-height: 20px; vertical-align: top; }
    .govuk-table__cell .tool { margin: 0 4px 4px 0; }
    @media print { .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer { display: none; } }
'''

PAGE = '''<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <!-- Index metadata — read by the /docs listing. Keep these accurate. -->
  <title>How grey IT fits around RPD: process flow</title>
  <meta name="description" content="A two-lane process flow: a submission arrives in RPD, is worked in spreadsheets, Power BI and email, and the decision is entered back in RPD.">
  <meta name="artifact-type" content="flow-map">
  <meta name="artifact-date" content="2026-10-09">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>{css}
  </style>
</head>
<body class="govuk-template__body">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <!-- docs-chrome -->

  <div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          Notes and thinking
        </strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All notes and thinking</a>

    <main class="govuk-main-wrapper" id="main-content">
      <span class="govuk-caption-l">Regulator casework</span>
      <h1 class="govuk-heading-xl">How grey IT fits around RPD: process flow</h1>
      <p class="lede">Top lane: RPD, the pEPR Regulators’ Service. Bottom lane: grey IT, the spreadsheets, Power BI, SharePoint and email that teams built where RPD falls short.</p>
      <p class="govuk-body prose">The flow covers all four submission types: packaging data, registration, approved people and certificates of compliance (CSoC). Where a step differs by type, its card says which.</p>

      <div class="key">
        <span class="key__item"><span class="key__sw key__sw--rpd"></span>Done in RPD</span>
        <span class="key__item"><span class="key__sw key__sw--grey"></span>Done in grey IT</span>
        <span class="key__item"><span class="key__sw key__sw--arrow"></span>Next step</span>
        <span class="key__item"><span class="key__sw key__sw--dash"></span>Round again</span>
        <span class="key__item">Tags show the tools used</span>
      </div>

      <div class="flow-wrap">
        <div class="flow" style="width:{w}px;height:{h}px">
{svg}
{cards}
        </div>
      </div>

      <h2 class="headline-s">Where each step comes from</h2>
      <p class="govuk-body prose">Each step links to its source.</p>
      <div class="table-wrap">
        <table class="govuk-table">
          <caption class="govuk-visually-hidden">Steps, where they happen, the tools used and their sources</caption>
          <thead class="govuk-table__head"><tr class="govuk-table__row"><th class="govuk-table__header" scope="col">#</th><th class="govuk-table__header" scope="col">Step</th><th class="govuk-table__header" scope="col">Where</th><th class="govuk-table__header" scope="col">Tools</th><th class="govuk-table__header" scope="col">Source</th></tr></thead>
          <tbody class="govuk-table__body">
{table}
          </tbody>
        </table>
      </div>

      <p class="govuk-body prose govuk-!-margin-top-6">This is a working picture of the hand-offs, not an agreed deliverable. The <a class="govuk-link" href="{cap}">capability map</a> shows which steps the service already covers.</p>
    </main>
  </div>
</body>
</html>
'''

def main():
    page = PAGE.replace('{css}', CSS).replace('{w}', str(W)).replace('{h}', str(H)) \
        .replace('{svg}', build_svg()).replace('{cards}', build_cards()).replace('{table}', build_table()) \
        .replace('{pmap}', PMAP).replace('{cap}', CAP)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(page)
    print('wrote', os.path.abspath(OUT), len(page))

if __name__ == '__main__':
    main()
