"""Generate app/docs/shared/overview/regulator-process-map.html.

The three producer-cycle rings are laid out from the node lists below: each
ring places N producer cards round a circle and a regulator card beyond each
one, then sizes the canvas to fit. Edit the content here and run:

    python3 scripts/generate-regulator-process-map.py
"""
import os
import math, html, json

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app', 'docs', 'shared', 'overview', 'regulator-process-map.html')

# Theme chips: Material 3 tonal containers, one per activity
THEMES = {
    'enrolment':  ('Managing people applications', '#EADDFF', '#21005D'),
    'registration': ('Registration', '#D3E3FD', '#041E49'),
    'packaging':  ('Packaging data', '#C4EED0', '#072711'),
    'obligation': ('Recycling obligation', '#FFDCC2', '#341100'),
    'certificate': ('Certificate of compliance', '#FFD8E4', '#31111D'),
    'statement':  ('Statement of compliance', '#FFD8E4', '#31111D'),
    'approval':   ('Scheme approval', '#F9DEDC', '#410E0B'),
    'support':    ('Support', '#DDE3EA', '#444746'),
    'changes':    ('Changes', '#FFF0C2', '#3D2E00'),
    'internal':   ('Internal', '#0B57D0', '#FFFFFF'),
}

# Where the producer's side of an activity is named differently from the regulator's
PRODUCER_LABEL = {'enrolment': 'Adding an approved/delegated person'}
def producer_chip(key): return chip(key, PRODUCER_LABEL.get(key))
# the RPD workflow a dialog step is done in, by theme key, as the live service names them
WORKFLOWS = {
    'registration': 'RPD: Registration submissions',
    'packaging': 'RPD: Packaging data submissions',
    'certificate': 'RPD: Certificates and statements of compliance',
}

def chip(key, label=None):
    name, bg, fg = THEMES[key]
    return f'<span class="chip" style="background:{bg};color:{fg}">{html.escape(label or name)}</span>'

def esc(s): return html.escape(s, quote=False)

# ---------------------------------------------------------------- ring geometry
def ring(key, nodes, regs, centre_title, centre_sub, r=270, start=-90, reg_min=540, strands=None, once=0, centre_dx=0):
    # once: how many leading steps happen one time only; the yearly loop returns to the step after them
    n = len(nodes)
    strands = strands or {}
    SW, SH = 100, 44   # re-submission strand card half-size
    PW, PH = 120, 85   # producer card half-size (tall enough for a wrapped chip and a three-line title)
    RW, RH = 160, 100  # regulator card half-size
    GAP = 56
    LIFT = 150         # how far a one-off step sits outside the ring
    pts = []
    for i in range(n):
        a = math.radians(start + i * 360 / n)
        dx, dy = math.cos(a), math.sin(a)
        def inner(w, h):
            cands = []
            if abs(dx) > 1e-6: cands.append(w / abs(dx))
            if abs(dy) > 1e-6: cands.append(h / abs(dy))
            return min(cands)
        # the regulator card sits squarely above, below, left or right of its producer card
        # (whichever way the step faces) so the connector is a short straight line between facing edges
        rad = r + LIFT if i < once else r   # one-off steps sit above the ring, out of the yearly loop
        P = (rad*dx, rad*dy)
        if abs(dx) >= abs(dy): e = (1 if dx > 0 else -1, 0); dist = PW + GAP + RW
        else: e = (0, 1 if dy > 0 else -1); dist = PH + GAP + RH
        pts.append(dict(a=a, dx=dx, dy=dy, rad=rad, P=P, e=e, R=(P[0] + e[0]*dist, P[1] + e[1]*dist)))
    # regulator cards on the same side must not overlap: spread any pair that would
    for i in range(n):
        for j in range(i + 1, n):
            pi, pj = pts[i], pts[j]
            if pi['e'] != pj['e']: continue
            k = 1 if pi['e'][0] else 0   # the axis the two cards sit along
            need = (2*RW if k == 0 else 2*RH) + 24
            d = pj['R'][k] - pi['R'][k]
            if abs(d) < need:
                push = (need - abs(d)) / 2 * (1 if d >= 0 else -1)
                for pt, sgn in ((pi, -1), (pj, 1)):
                    R = list(pt['R']); R[k] += sgn * push; pt['R'] = tuple(R)
    # strands sit just before their step along the ring, pushed outside the circle so the
    # dashed link to the card does not run along the arc
    for i, p in enumerate(pts):
        if i not in strands: continue
        tx, ty = math.sin(p['a']), -math.cos(p['a'])   # anticlockwise tangent: "before" the step
        cands = []
        if abs(tx) > 1e-6: cands.append((PW + SW + 60) / abs(tx))
        if abs(ty) > 1e-6: cands.append((PH + SH + 60) / abs(ty))
        d = min(cands)   # far enough along the tangent to clear the producer card
        if once and i == once:   # the "First year" join passes here: sit to the right of it instead
            p['S'] = (p['P'][0] + tx*d + 190, p['P'][1] + ty*d)
        else:
            p['S'] = (p['P'][0] + tx*d + p['dx']*80, p['P'][1] + ty*d + p['dy']*80)
    # extents
    xs, ys = [-r - 10, r + 10], [-r - 10, r + 10]
    for p in pts:
        if 'S' in p: xs += [p['S'][0]-SW, p['S'][0]+SW]; ys += [p['S'][1]-SH, p['S'][1]+SH]
    for p in pts:
        xs += [p['P'][0]-PW, p['P'][0]+PW, p['R'][0]-RW, p['R'][0]+RW]
        ys += [p['P'][1]-PH, p['P'][1]+PH, p['R'][1]-RH, p['R'][1]+RH]
    M = 24
    ox, oy = -min(xs) + M, -min(ys) + M
    W, H = int(max(xs) - min(xs) + 2*M), int(max(ys) - min(ys) + 2*M)
    cx, cy = ox, oy
    def T(pt): return (round(pt[0]+ox, 1), round(pt[1]+oy, 1))

    def rect_dist(w, h, dx, dy):
        # distance from a rect's centre to its edge along (dx, dy)
        cands = []
        if abs(dx) > 1e-6: cands.append(w / abs(dx))
        if abs(dy) > 1e-6: cands.append(h / abs(dy))
        return min(cands)
    def arc_clear(i, sign):
        # angle from node i's centre at which its circle leaves its card, plus a small gap
        px, py = pts[i]['P']; rad = pts[i]['rad']
        t = 0.0
        while t < 90:
            a = pts[i]['a'] + sign * math.radians(t)
            x, y = rad * math.cos(a), rad * math.sin(a)
            if abs(x - px) > PW or abs(y - py) > PH: break
            t += 0.25
        return math.radians(t) + 12 / rad
    LABEL = 'font-size="12" font-weight="700" fill="#0B57D0" font-family="arial, sans-serif"'
    def label(path_id, text, dy=-8):
        return f'<text {LABEL} dy="{dy}"><textPath href="#{path_id}" startOffset="50%" text-anchor="middle">{esc(text)}</textPath></text>'
    def arc(i, j, rad, pid, text=None):
        a0 = pts[i]['a'] + arc_clear(i, +1)
        a1 = pts[j]['a'] + (2 * math.pi if j <= i else 0) - arc_clear(j, -1) - AH / rad
        if a1 <= a0: return
        s0 = T((rad * math.cos(a0), rad * math.sin(a0))); s1 = T((rad * math.cos(a1), rad * math.sin(a1)))
        large = 1 if (a1 - a0) > math.pi else 0
        svg.append(f'<path id="{pid}" d="M{s0[0]},{s0[1]} A{rad},{rad} 0 {large} 1 {s1[0]},{s1[1]}" fill="none" stroke="#0B57D0" stroke-width="3" stroke-linecap="round" marker-end="url(#ah-{key})"/>')
        if text: svg.append(label(pid, text))
    def join(i, j, pid, text):
        # a one-off step joining the ring: a near-straight curve from card i to card j, bowing slightly
        # away from the centre. When the two sit opposite each other it goes round the left instead
        pi_, pj = pts[i]['P'], pts[j]['P']
        delta = (pts[j]['a'] - pts[i]['a']) % (2 * math.pi)
        if abs(delta - math.pi) < 1e-6:
            # the two cards face each other across the centre: a straight line, offset to one side
            vx, vy = pj[0] - pi_[0], pj[1] - pi_[1]; L = math.hypot(vx, vy); ux, uy = vx / L, vy / L
            nx, ny = math.sin(pts[i]['a']), -math.cos(pts[i]['a'])   # anticlockwise side
            e = rect_dist(PW, PH, ux, uy)
            a = (pi_[0] + nx*70 + ux*(e + 6), pi_[1] + ny*70 + uy*(e + 6))
            b = (pj[0] + nx*70 - ux*(e + AH), pj[1] + ny*70 - uy*(e + AH))
            c1, c2 = a, b
        else:
            # leave card i towards card j; arrive square-on at the middle of the edge of card j that faces it
            vx, vy = pj[0] - pi_[0], pj[1] - pi_[1]; L = math.hypot(vx, vy); ux, uy = vx / L, vy / L
            e0 = rect_dist(PW, PH, ux, uy) + 6
            a = (pi_[0] + ux*e0, pi_[1] + uy*e0)
            if abs(uy) >= abs(ux): sy = 1 if uy > 0 else -1; b = (pj[0], pj[1] - sy*(PH + AH)); ein = (0, sy)
            else: sx = 1 if ux > 0 else -1; b = (pj[0] - sx*(PW + AH), pj[1]); ein = (sx, 0)
            k = 0.35 * L
            c1 = (a[0] + ux*k, a[1] + uy*k); c2 = (b[0] - ein[0]*k, b[1] - ein[1]*k)
        # label: upright text beside the curve, a third of the way along, on the side away from the centre
        t = 0.35
        def bez(p0, p1, p2, p3): return (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t**2*p2 + t**3*p3
        lx, ly = bez(a[0], c1[0], c2[0], b[0]), bez(a[1], c1[1], c2[1], b[1])
        dxl = 3*(1-t)**2*(c1[0]-a[0]) + 6*(1-t)*t*(c2[0]-c1[0]) + 3*t**2*(b[0]-c2[0])
        dyl = 3*(1-t)**2*(c1[1]-a[1]) + 6*(1-t)*t*(c2[1]-c1[1]) + 3*t**2*(b[1]-c2[1])
        if abs(dxl) + abs(dyl) < 1e-6: dxl, dyl = b[0]-a[0], b[1]-a[1]
        nl = math.hypot(dxl, dyl); nx, ny = -dyl/nl, dxl/nl
        if nx*lx + ny*ly < 0: nx, ny = -nx, -ny
        if abs(nx) >= abs(ny): tx, ty, anchor = lx + nx*12, ly + 4, ('end' if nx < 0 else 'start')
        else: tx, ty, anchor = lx, ly + (-10 if ny < 0 else 20), 'middle'
        tx, ty = T((tx, ty))
        c1, c2, a, b = T(c1), T(c2), T(a), T(b)
        svg.append(f'<path id="{pid}" d="M{a[0]},{a[1]} C{c1[0]},{c1[1]} {c2[0]},{c2[1]} {b[0]},{b[1]}" fill="none" stroke="#0B57D0" stroke-width="3" stroke-linecap="round" marker-end="url(#ah-{key})"/>')
        svg.append(f'<text {LABEL} x="{tx}" y="{ty}" text-anchor="{anchor}">{esc(text)}</text>')
    AH = 4  # keep the path this far short of the card so the arrowhead tip meets its edge
    svg = [f'<svg class="ring__svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">',
           f'<defs><marker id="ah-{key}" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto">'
           '<path d="M0,0 L10,5 L0,10 z" fill="#0B57D0"/></marker></defs>']
    # the cycle: one arc per step. One-off leading steps sit above the ring and join it once ("First year");
    # the yearly loop then runs round the circle from the last step back to the first repeating one
    for i in range(n):
        j = (i + 1) % n
        if once and j == 0: continue
        if i < once and j < once: arc(i, j, r + LIFT, f'arc-{key}-{i}')
        elif i < once: join(i, j, f'arc-{key}-{i}', 'First year')
        else: arc(i, j, r, f'arc-{key}-{i}')
    if once: arc(n - 1, once, r, f'ret-{key}', 'Every year after the first')
    # connectors: straight and square-on, from the producer card's edge to the regulator card's edge
    for p in pts:
        ex, ey = p['e']; px, py = p['P']; rx, ry = p['R']
        if ex:  # horizontal: leave the side of the producer card at the regulator card's height
            y = min(max(ry, py - PH + 24), py + PH - 24)
            a = T((px + ex*(PW + 4), y)); b = T((rx - ex*(RW + AH), y))
        else:   # vertical: leave the top or bottom at the regulator card's x
            x = min(max(rx, px - PW + 24), px + PW - 24)
            a = T((x, py + ey*(PH + 4))); b = T((x, ry - ey*(RH + AH)))
        svg.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="#0B57D0" stroke-width="3" stroke-linecap="round" marker-end="url(#ah-{key})"/>')
    # strand links: a plain dashed line between the strand card's edge and its step's card, no arrowheads
    for p in pts:
        if 'S' not in p: continue
        sx, sy = p['S']; px, py = p['P']
        vx, vy = px - sx, py - sy; L = math.hypot(vx, vy); ux, uy = vx / L, vy / L
        d0 = rect_dist(SW, SH, ux, uy); d1 = rect_dist(PW, PH, ux, uy)
        a = T((sx + ux*d0, sy + uy*d0)); b = T((px - ux*d1, py - uy*d1))
        svg.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="#747775" stroke-width="2" stroke-dasharray="6 6"/>')
    svg.append('</svg>')

    out = [f'<div class="ring" style="width:{W}px;height:{H}px">', '\n'.join(svg)]
    ccx, ccy = T((centre_dx, 0))
    out.append(f'<div class="ring__centre" style="left:{ccx}px;top:{ccy}px"><p class="ring__title">{esc(centre_title)}</p><p class="ring__sub">{esc(centre_sub)}</p></div>')
    for i, p in enumerate(pts):
        t, title, when = nodes[i]
        x, y = T(p['P'])
        out.append(f'<div class="node" style="left:{x}px;top:{y}px"><div class="node__head"><span class="node__num" aria-hidden="true">{i+1}</span>{producer_chip(t)}</div>{node_title(title)}<p class="node__when">{esc(when)}</p></div>')
    for i, p in enumerate(pts):
        if 'S' not in p: continue
        # (label, when) with the default "Re-submission" chip, or (chip, label, when)
        chip_text, label, when = ('Re-submission', *strands[i]) if len(strands[i]) == 2 else strands[i]
        x, y = T(p['S'])
        out.append(f'<div class="strand" style="left:{x}px;top:{y}px"><span class="strand__chip">{esc(chip_text)}</span><p class="strand__title">{esc(label)}</p><p class="strand__when">{esc(when)}</p></div>')
    for i, p in enumerate(pts):
        t, text, team, inferred = regs[i]
        x, y = T(p['R'])
        inf = ' <span class="inferred">Inferred</span>' if inferred else ''
        out.append(f'<div class="reg" role="button" tabindex="0" data-flow="{t}" style="left:{x}px;top:{y}px"><div class="reg__head"><span class="kicker">Regulator</span>{chip(t)}</div><p>{esc(text)}</p><span class="reg__team">{esc(team)}{inf}</span><span class="reg__open" aria-hidden="true">View the flow →</span></div>')
    out.append('</div>')
    return '\n'.join(out)

# ---------------------------------------------------------------- content
LARGE = dict(
    key='large',
    label='Large direct producer',
    centre=('pEPR', 'Report packaging data yearly cycle'),
    nodes=[
        ('enrolment', 'Creates an account, adds approved/delegated person', 'Once, before registering. Again after a change'),
        ('registration', ('Register for the year:', ['Org details', 'Reg fee', 'Packaging data']), 'By 1 October, for next year'),
        ('packaging', 'Submits second-half packaging data', 'By 1 April, for July to December of last year'),
        ('obligation', 'Buys recycling evidence: PRNs and PERNs', 'All year, to meet this year’s recycling obligation'),
        ('certificate', 'Submits a certificate of compliance', 'By 31 January, for last year'),
    ],
    regs=[
        ('enrolment', 'Checks the approved person against Companies House, then accepts or rejects, within 28 days', 'Enrolments team', False),
        ('registration', 'Checks org, reg fee and packaging data together once all are in, then grants, queries or refuses', 'Direct registrants team', False),
        ('packaging', 'Validates against last year and the first half, then accepts or rejects. Once both halves are accepted, the obligation is calculated', 'Direct registrants team', False),
        ('obligation', 'Monitors purchases against the obligation and contacts producers at risk before 31 January', 'Direct registrants team · Data and risk profiling team', False),
        ('certificate', 'Checks the obligation, PRN and PERN evidence and the signatory, then accepts or cancels. Chases non-submissions', 'Direct registrants team', False),
    ],
    r=290, start=-90, reg_min=560,
    once=1,
    strands={
        0: ('Add/remove people', 'Change approved people on the account.', 'Happens anytime'),
        1: ('Re-submit packaging or registration data', 'Within 28 days of change or due to audits'),
        2: ('Re-submits corrected packaging data after a rejection', 'Until accepted'),
        4: ('Re-submits the certificate after it is cancelled', 'Until accepted'),
    },
)
SMALL = dict(
    key='small',
    label='Small direct producer',
    centre=('pEPR', 'Report packaging data yearly cycle'),
    nodes=[
        ('enrolment', 'Creates an account, adds approved/delegated person', 'Once, before registering. Again after a change'),
        ('registration', ('Register for the year:', ['Org details', 'Reg fee', 'Packaging data']), 'By 1 April, for this year'),
    ],
    regs=[
        ('enrolment', 'Checks the approved person against Companies House, then accepts or rejects, within 28 days', 'Enrolments team', False),
        ('registration', 'Checks org, reg fee and packaging data together once all are in, then grants, queries or refuses', 'Direct registrants team', False),
    ],
    r=330, start=-90, reg_min=480, centre_dx=90,
    once=1,
    strands={
        0: ('Add/remove people', 'Change approved people on the account.', 'Happens anytime'),
        1: ('Re-submit packaging or registration data', 'Within 28 days of change or due to audits'),
    },
)
SCHEME = dict(
    key='scheme',
    label='Compliance scheme',
    centre=('pEPR', 'Report packaging data yearly cycle'),
    nodes=[
        ('approval', 'Applies for approval as a compliance scheme', 'Once, before it first registers'),
        ('enrolment', 'Creates an account, adds approved/delegated person', 'Once, before registering. Again after a change'),
        ('registration', ('Register itself and its members for the year:', ['Org details', 'Reg fees', 'Packaging data']), 'Scheme and large members by 1 October, for next year. Small members by 1 April, for this year'),
        ('packaging', 'Submits second-half packaging data for large members', 'By 1 April, for July to December of last year'),
        ('obligation', 'Buys recycling evidence, PRNs and PERNs, for its members’ obligations', 'All year, to meet this year’s recycling obligations'),
        ('statement', 'Submits a statement of compliance and annual report', 'By 31 January, for last year'),
    ],
    regs=[
        ('approval', 'Runs the fit-and-proper test, approves the operational plan and decides within 12 weeks', 'Schemes team', True),
        ('enrolment', 'Checks the approved person against Companies House, then accepts or rejects, within 28 days', 'Enrolments team', False),
        ('registration', 'Checks org, reg fee and packaging data together once all are in, then grants, queries or refuses', 'Schemes team', False),
        ('packaging', 'Validates against last year and the first half, then accepts or rejects. Once both halves are accepted, members’ obligations are calculated', 'Schemes team', False),
        ('obligation', 'Monitors purchases against members’ obligations and contacts the scheme if at risk before 31 January', 'Schemes team · Data and risk profiling team', False),
        ('statement', 'Checks the obligation, PRN and PERN evidence and the signatory, then accepts or cancels. Approval lapses if the statement declares non-compliance', 'Schemes team', False),
    ],
    r=340, start=-90, reg_min=640,
    once=2,
    strands={
        1: ('Add/remove people', 'Change approved people on the account.', 'Happens anytime'),
        2: ('Re-submit packaging or registration data', 'Within 28 days of change or due to audits'),
        3: ('Re-submits corrected packaging data after a rejection', 'Until accepted'),
        5: ('Re-submits the statement after it is cancelled', 'Until accepted'),
    },
)
CYCLES = [LARGE, SMALL, SCHEME]


# ---------------------------------------------------------------- regulator flows (shown in the dialog)
FLOWS = {
    'enrolment': dict(
        title='Managing people applications',
        trigger='A producer or scheme enrols on the service and names an approved person, or applies to add a delegated person',
        steps=[
            ('Submissions appear in RPD', 'Applications arrive all year; no deadline drives it'),
            ('Submission data pulled from Power BI', 'The team pulls the application data from the Power BI report. Grey IT, so there is no screen for this'),
            ('Added to the workload tracker', 'Copied into the team’s tracker spreadsheet by hand. Grey IT, so there is no screen for this'),
            ('Compliance checks carried out', 'The approved person is checked against Companies House by hand, on the Companies House website or in FAME (Financial Analysis Made Easy)'),
            ('Accept or reject', 'The only step done in the service. Up to 28 days to accept the approved person; delegated-person applications are decided within 28 days'),
        ],
        source=('/docs/caseworking/reference/CW_REGULATOR_TEAMS', 'Regulator teams research, Enrolments'),
    ),
    'registration': dict(
        title='Registration review',
        trigger='A producer or scheme registers for the year. Organisation details and the registration fee come in one submission and packaging data in another; the regulator reviews them together as one registration',
        note='Two RPD workflows are worked together for one registration: registration submissions and packaging data submissions. Each step says which one it is in.',
        # third item: which RPD workflow the step is done in (a theme key), or none for work outside the service
        steps=[
            ('Submissions arrive for registration', 'Team leaders check RPD for new work. Large teams pull from a shared queue; devolved caseworkers manage their own producers', 'registration'),
            ('Check all three parts are in', 'Organisation details, the registration fee and packaging data. The application is not reviewed until all three have been submitted', 'registration+packaging'),
            ('Added to the workload tracker', 'Copied into the team’s tracker spreadsheet by hand. Grey IT, so there is no screen for this'),
            ('Work through the compliance checks', 'Compliance checklists created that caseworkers complete per producer'),
            ('Query the producer if needed', 'Registration only: packaging data has no query function. The producer responds or re-submits corrected data', 'registration'),
            ('Accept or reject the packaging data', 'Recorded in RPD and in the team spreadsheet', 'packaging'),
            ('Grant, query or refuse the registration', 'The outcome is recorded and the task status updated. Refused producers can apply again', 'registration'),
        ],
        source=('/docs/caseworking/flows/direct-registration-journey-map', 'Direct registration journey map'),
    ),
    'packaging': dict(
        title='Packaging data review',
        trigger='A large producer or scheme submits second-half packaging data for July to December of last year',
        steps=[
            ('Submissions arrive for packaging data', 'Team leaders check RPD for new work. Large teams pull from a shared queue; devolved caseworkers manage their own producers', 'packaging'),
            ('Added to the workload tracker', 'Copied into the team’s tracker spreadsheet by hand. Grey IT, so there is no screen for this'),
            ('Work through the compliance checks', 'Compliance checklists created that caseworkers complete per producer, using RPD, Power BI reports and the submitted files. The same rules as the first half, plus continuity: year-on-year and first-half to second-half comparisons'),
            ('Reject with reasons and ask for a re-submission', 'There is no query function for packaging data, so a query means rejecting it with reasons. The producer re-submits. This is a gap in the service', 'packaging'),
            ('Accept or reject the packaging data', 'Recorded in RPD and in the team spreadsheet', 'packaging'),
        ],
        source=('/docs/caseworking/flows/direct-registration-journey-map', 'Direct registration journey map'),
    ),
    'obligation': dict(
        title='Recycling obligation monitoring',
        trigger='A large producer or scheme buys PRNs and PERNs through the year to meet its recycling obligation',
        steps=[
            ('Obligation becomes visible', 'Shown once registration and both packaging data submissions are accepted; "no data" until then', 'certificate'),
            ('Check who has not submitted or has not met the obligation', 'The Not submitted tab, and the percentage met for those who have', 'certificate'),
            ('Contact producers when needed', 'Before the 31 January deadline. Chasing peaks in December and January'),
        ],
        source=('/docs/certificates-of-compliance/overview/COC_OVERVIEW', 'Certificates of compliance overview, review approach'),
    ),
    'certificate': dict(
        title='Certificate of compliance review',
        trigger='A large producer submits a certificate of compliance for last year',
        steps=[
            ('Certificates arrive for review', 'All certificates arrive around 31 January', 'certificate'),
            ('Added to the workload tracker', 'Copied into the team’s tracker spreadsheet by hand, where the work is allocated. Grey IT, so there is no screen for this'),
            ('Work through the compliance checks', 'Check the certificate submitted: the signatory must be a valid approved or delegated person, and where the obligation is not met, whether the producer still has time to meet it', 'certificate'),
            ('Accept or cancel the certificate', 'Accept whether the obligation is met or not met. Cancel returns it with a reason so the producer can re-submit', 'certificate'),
            ('Record and chase', 'The outcome goes onto the public register. Producers that have not complied or not submitted are passed to the Enforcement team', 'certificate'),
        ],
        source=('/docs/certificates-of-compliance/overview/COC_OVERVIEW', 'Certificates of compliance overview, regulator review process'),
    ),
    'statement': dict(
        title='Statement of compliance review',
        trigger='A compliance scheme submits a statement of compliance and annual report for last year',
        steps=[
            ('Statements arrive for review', 'Around 31 January, with the producer certificates', 'certificate'),
            ('Added to the workload tracker', 'Copied into the team’s tracker spreadsheet by hand, where the work is allocated. Grey IT, so there is no screen for this'),
            ('Work through the compliance checks', 'Check the statement submitted: the signatory must be the scheme’s approved person, and where the obligation is not met, whether the scheme still has time to meet it', 'certificate'),
            ('Accept or cancel the statement', 'Accept whether the obligation is met or not met. A statement declaring non-compliance means the scheme’s approval lapses, unless the scheme applies again within 14 days', 'certificate'),
            ('Record and chase', 'The outcome goes onto the public register. Schemes that have not complied or not submitted are passed to the Enforcement team', 'certificate'),
        ],
        source=('/docs/certificates-of-compliance/overview/COC_OVERVIEW', 'Certificates of compliance overview, scheme statement'),
    ),
    'approval': dict(
        title='Compliance scheme approval',
        trigger='An operator applies for approval as a compliance scheme, with an operational plan and fee',
        steps=[
            ('Application arrives', 'With the operational plan and the application fee'),
            ('Run the fit and proper person test', 'On the operator'),
            ('Assess the operational plan', 'Revised plans must be approved before any material change'),
            ('Decide within 12 weeks', 'Notice of the decision served within 28 days'),
            ('Approval stands until withdrawn or lapsed', 'A scheme may request withdrawal by 9 July. Approval also lapses if its statement declares non-compliance'),
        ],
        source=('/docs/shared/guidance/epr-regs', 'Regulations 47 to 50'),
        inferred='No research maps a team to this; the Schemes team is assumed',
    ),
    'support': dict(
        title='Supporting producers off the service',
        trigger='A producer or scheme asks for help with the service',
        steps=[
            ('Producer contacts the team', 'By email or phone: how to submit data, buying PRNs, account problems'),
            ('Caseworker helps off the service', 'Where most of the Direct registrants team’s time goes, according to the research'),
            ('Team tracks queries in spreadsheets', 'Queries and outcomes are handled in email and SharePoint'),
        ],
        source=('/docs/caseworking/reference/CW_REGULATOR_TEAMS', 'Regulator teams research, Direct registrants'),
    ),
    'changes': dict(
        title='Scheme membership changes and ceasing',
        trigger='A producer joins or leaves a compliance scheme, or ceases to be a producer',
        steps=[
            ('Notification arrives', 'Producers must report the change within 28 days'),
            ('Confirm the change', 'A scheme joiner is now registered by the scheme operator; a leaver must register directly within 28 days'),
            ('Cancel or update the registration', 'Cancellation needs written notice. The cancelled registration stays as a historical record'),
        ],
        source=('/docs/shared/guidance/epr-regs', 'Regulations 31 and 32'),
    ),
}

# ---------------------------------------------------------------- screens per flow step
# One prototype page per step where one exists. Captured to IMG_DIR by
# scripts/capture-process-map-screens.js, which reads the manifest written below.
IMG_WEB = '/public/images/docs/regulator-process-map'
IMG_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'app', 'assets', 'images', 'docs', 'regulator-process-map')
# Live pEPR Regulators' Service (rwd-dev9) screens, captured by user flow on
# 28 September 2026 with the capture-a-site skill into ~/Desktop/rwd-dev9-screens
# (LIVE_SCREENS_DIR for the capture script). Each entry is (capture file, URL).
# The certificates journey sits behind the regulators-waste-proxy host.
DEV9 = 'https://rwd-dev9.azure.defra.cloud/regulators'
PROXY = 'https://regulators-waste-proxy.dev.cdp-int.defra.cloud/certificates-of-compliance'
LIVE = {
    'enrolment': {
        0: ('03-applications/01-browse/01-list.png', f'{DEV9}/applications'),
        4: ('03-applications/02-view/01-detail-approved-person.png', f'{DEV9}/enrolment-requests'),
    },
    'registration': {
        0: ('04-registration-submissions/01-browse/01-list.png', f'{DEV9}/manage-registration-submissions'),
        1: [('04-registration-submissions/02-view/01-detail-pending.png', f'{DEV9}/registration-submission-details/1fe1f8c8-5d3e-4f2a-8021-8f169ed0acd4', 'Registration submission'),
            ('05-packaging-data-submissions/01-browse/01-list.png', f'{DEV9}/manage-packaging-data-submissions', 'Packaging data submissions')],
        4: ('04-registration-submissions/04-query/01-reason.png', f'{DEV9}/manage-registration-submissions-query/1fe1f8c8-5d3e-4f2a-8021-8f169ed0acd4'),
        5: ('05-packaging-data-submissions/03-accept/01-confirm.png', f'{DEV9}/packaging-data-submission-confirm?submissionHash=1014715657'),
        6: ('04-registration-submissions/03-grant/01-confirm.png', f'{DEV9}/manage-registration-submissions-grant/1fe1f8c8-5d3e-4f2a-8021-8f169ed0acd4'),
    },
    'packaging': {
        0: ('05-packaging-data-submissions/01-browse/01-list.png', f'{DEV9}/manage-packaging-data-submissions'),
        3: ('05-packaging-data-submissions/04-reject/01-reason.png', f'{DEV9}/packaging-data-submission-reject?submissionHash=1014715657'),
        4: ('05-packaging-data-submissions/03-accept/01-confirm.png', f'{DEV9}/packaging-data-submission-confirm?submissionHash=1014715657'),
    },
    'obligation': {
        0: ('08-certificates-of-compliance/02-view/01-detail-certificate-pending.png', f'{PROXY}/5896652a-6339-4a8e-86a6-27165349c439/certificate/6aa94f27db078c117ec9e37b?type=direct-producers&tab=pending'),
        1: ('08-certificates-of-compliance/01-browse/03-list-direct-producers-not-submitted.png', f'{PROXY}?type=direct-producers&tab=not-submitted&clearSort=true'),
    },
    'certificate': {
        0: ('08-certificates-of-compliance/01-browse/01-list-direct-producers-pending.png', f'{PROXY}?type=direct-producers&tab=pending&clearSort=true'),
        2: ('08-certificates-of-compliance/02-view/01-detail-certificate-pending.png', f'{PROXY}/5896652a-6339-4a8e-86a6-27165349c439/certificate/6aa94f27db078c117ec9e37b?type=direct-producers&tab=pending'),
        3: ('08-certificates-of-compliance/03-accept/01-confirm-certificate.png', f'{PROXY}/5896652a-6339-4a8e-86a6-27165349c439/certificate/6aa94f27db078c117ec9e37b/accept?type=direct-producers&tab=pending'),
        4: ('08-certificates-of-compliance/01-browse/02-list-direct-producers-accepted.png', f'{PROXY}?type=direct-producers&tab=accepted&clearSort=true'),
    },
    'statement': {
        0: ('08-certificates-of-compliance/01-browse/07-list-compliance-schemes-pending.png', f'{PROXY}?type=compliance-schemes&tab=pending&clearSort=true'),
        2: ('08-certificates-of-compliance/02-view/03-detail-statement-accepted.png', f'{PROXY}/d3d56c3e-b372-4f0b-960a-01c8ae7cf929/statement/6aba39b05530131495f54af4?type=compliance-schemes&tab=accepted'),
        3: ('08-certificates-of-compliance/04-cancel/02-reason-statement.png', f'{PROXY}/d3d56c3e-b372-4f0b-960a-01c8ae7cf929/statement/6aba39b05530131495f54af4/cancel/reason?type=compliance-schemes&tab=accepted'),
        4: ('08-certificates-of-compliance/02-view/03-detail-statement-accepted.png', f'{PROXY}/d3d56c3e-b372-4f0b-960a-01c8ae7cf929/statement/6aba39b05530131495f54af4?type=compliance-schemes&tab=accepted'),
    },
    'changes': {
        0: ('06-organisation-details-submissions/01-browse/01-list.png', f'{DEV9}/manage-registrations?clearFilters=True'),
        1: ('06-organisation-details-submissions/03-accept/01-confirm.png', f'{DEV9}/organisation-details-submission-confirm?'),
        2: ('04-registration-submissions/08-cancel/01-reason.png', f'{DEV9}/manage-registration-submissions-cancel/e828ab59-910d-40ca-a714-3213fb110290'),
    },
}
def live_file(flow, i, k=0): return f'live/{flow}-{i + 1}{"" if k == 0 else chr(97 + k)}.jpg'
def shots_for(flow):
    # each step maps to one (file, url[, label]) or a list of them
    out = {}
    for i, v in LIVE.get(flow, {}).items():
        items = v if isinstance(v, list) else [v]
        out[i] = [(it[0], it[1], it[2] if len(it) > 2 else None) for it in items]
    return out
MANIFEST = [dict(flow=f, step=i, url=u, source=src, file=live_file(f, i, k))
            for f in LIVE for i, items in shots_for(f).items() for k, (src, u, _) in enumerate(items)]

def card_pair(t, when, who, ptext, rtext, team, inferred=False, then=None):
    inf = ' <span class="inferred">Inferred</span>' if inferred else ''
    then_html = f'<p class="then"><strong>Then</strong> {esc(then)}</p>' if then else ''
    return f'''<div class="col">
  <p class="col__when">{esc(when)}</p>
  <p class="col__who">{esc(who)}</p>
  <div class="node node--static"><div class="node__head"><span class="kicker kicker--primary">Producer or scheme</span>{producer_chip(t)}</div><p class="node__title">{esc(ptext)}</p></div>
  <div class="down" aria-hidden="true"></div>
  <div class="reg reg--static" role="button" tabindex="0" data-flow="{t}"><div class="reg__head"><span class="kicker">Regulator</span>{chip(t)}</div><p>{esc(rtext)}</p><span class="reg__team">{esc(team)}{inf}</span><span class="reg__open" aria-hidden="true">View the flow →</span></div>
  {then_html}
</div>'''

ANY_TIME = [
    card_pair('support', 'Any time', 'All producers and schemes. Where most of the Direct registrants team’s time goes',
              'Asks for help with the service: how to submit data, buying PRNs, account problems',
              'Supports the producer by email and phone, off the service', 'Direct registrants team · Schemes team'),
    card_pair('changes', 'Within 28 days of the change', 'All producers and schemes',
              'Joins or leaves a compliance scheme, or ceases to be a producer',
              'Cancels the registration with written notice, or updates it',
              'Direct registrants team · Schemes team',
              then='a producer joining a scheme has its direct registration cancelled; one leaving a scheme must register directly within 28 days'),
]

CHAIN = [
    ('Risk profiling', 'Regulator', 'Builds reports and risk profiles, gives each producer a red, amber or green (RAG) risk score', 'Data and risk profiling team'),
    ('Audit', 'Regulator', 'Selects producers from the RAG scores, books and conducts inspections', 'Audit team'),
    ('pEPR regime compliance', 'Regulator', 'Investigates drop-offs (producers that stop registering) and free riders (liable producers that never registered)', 'Compliance team'),
    ('Enforcement', 'Regulator', 'Takes confirmed non-compliance to civil sanctions or prosecution', 'Civil sanctions team'),
]

def node_title(title):
    # a plain string, or (heading, [items]) rendered as a heading plus a bullet list
    if isinstance(title, tuple):
        head, items = title
        return f'<p class="node__title">{esc(head)}</p><ul class="node__list">' + ''.join(f'<li>{esc(i)}</li>' for i in items) + '</ul>'
    return f'<p class="node__title">{esc(title)}</p>'

def chain_html():
    parts = []
    for tag, kick, text, team in CHAIN:
        team_html = f'<span class="internal__team">{esc(team)}</span>' if team else ''
        parts.append(f'<div class="internal">{chip("internal", tag)}<p>{esc(text)}</p>{team_html}</div>')
    return '\n'.join(parts)

REGS = '/docs/shared/guidance/epr-regs'
GOV_REG = 'https://www.gov.uk/guidance/register-with-the-environmental-regulator-extended-producer-responsibility-for-packaging'
GOV_DATA = 'https://www.gov.uk/guidance/packaging-data-check-reporting-periods-and-submission-deadlines'
TEAMS = '/docs/caseworking/reference/CW_REGULATOR_TEAMS'
DRJM = '/docs/caseworking/flows/direct-registration-journey-map'
COC = '/docs/certificates-of-compliance/overview/COC_OVERVIEW'
TL = '/docs/shared/reference/pepr-submission-timeline'

def a(href, text): return f'<a class="govuk-link" href="{href}">{esc(text)}</a>'

ROWS = [
    ('enrolment', 'Once, then on change', 'All', 'Managing people applications: approved and delegated people, including re-applications',
     'Check the approved person against Companies House, accept or reject within 28 days (GOV.UK). Decide delegated-person applications within 28 days',
     [a(REGS, 'Regs 132 to 134'), a(GOV_REG, 'GOV.UK register'), a(TEAMS, 'regulator teams')]),
    ('registration', '1 October (large, for next year); 1 April (small, for this year)', 'All, every year',
     'Organisation details, registration fee and packaging data (January to June for large; last year for small), in one submission',
     'Check the three parts together once all are in. Grant, query or refuse. Pass details of producers liable for disposal fees to the scheme administrator (PackUK)',
     [a(REGS, 'Regs 28(1)(b), 30, 35(2)(a) and 36(2)'), a(GOV_REG, 'GOV.UK register')]),
    ('packaging', '1 April', 'Large producers, schemes for large members',
     'Second-half packaging data for July to December of last year, nation data and plastic and paper bag data',
     'Validate, run year-on-year and first-half checks, accept or reject. Obligation calculated once both halves are accepted',
     [a(REGS, 'Regs 35(2)(b), 38 and 43'), a(GOV_DATA, 'GOV.UK deadlines'), a(DRJM, 'direct registration journey map')]),
    ('obligation', 'All year, by 31 January', 'Large producers, compliance schemes',
     'Buy PRNs and PERNs to meet the year’s recycling obligation',
     'Monitor purchases, assess risk, contact producers at risk before 31 January',
     [a(REGS, 'Regs 40 and 43'), a('/docs/shared/guidance/PRN_OBLIGATIONS', 'PRN obligations'), a(TEAMS, 'regulator teams')]),
    ('certificate', '31 January', 'Large producers, compliance schemes',
     'Certificate (producer) or statement (scheme) of compliance for last year',
     'Check the obligation and PRN and PERN evidence per material, check the signatory, accept or cancel. Chase non-submissions',
     [a(REGS, 'Regs 41(2), 55 and 56'), a(COC, 'Certificates of compliance overview'), a(TL, 'submission timeline')]),
    ('approval', 'Once', 'Compliance schemes',
     'Application for approval as a scheme, with operational plan and fee',
     'Fit-and-proper test, approve the operational plan, decide within 12 weeks. Team <span class="inferred">Inferred</span>',
     [a(REGS, 'Regs 47 to 50'), a('/docs/shared/guidance/PEPR_REGULATIONS', 'pEPR regulations summary')]),
    ('support', 'Any time', 'All', 'Help requests about the service', 'Support by email and phone, off the service',
     [a(TEAMS, 'regulator teams'), a(DRJM, 'direct registration journey map')]),
    ('changes', 'Within 28 days', 'All', 'Re-submissions after a query, refusal or rejection; approved-person changes; joining or leaving a scheme; ceasing to be a producer',
     'Re-run the same review as the original step. Update, re-grant or cancel the registration',
     [a(REGS, 'Regs 31 and 32'), a(TEAMS, 'regulator teams')]),
]

def table_html():
    rows = []
    for t, when, who, p, r, src in ROWS:
        rows.append(f'<tr class="govuk-table__row"><td class="govuk-table__cell">{chip(t)}</td><td class="govuk-table__cell">{esc(when)}</td><td class="govuk-table__cell">{esc(who)}</td><td class="govuk-table__cell">{esc(p)}</td><td class="govuk-table__cell">{r}</td><td class="govuk-table__cell"><span class="src">{"; ".join(src)}</span></td></tr>')
    return '\n'.join(rows)

# ---------------------------------------------------------------- page
tabs_buttons = '\n'.join(
    f'<button type="button" class="seg__btn" role="tab" id="tab-{c["key"]}" aria-controls="panel-{c["key"]}" aria-selected="{"true" if i == 0 else "false"}" data-tab="{c["key"]}"><span class="seg__tick" aria-hidden="true">✓</span>{esc(c["label"])}</button>'
    for i, c in enumerate(CYCLES))
tabs_panels = '\n'.join(
    f'<div class="panel" role="tabpanel" id="panel-{c["key"]}" aria-labelledby="tab-{c["key"]}"{"" if i == 0 else " hidden"}>\n<div class="panel__scroll">\n'
    + ring(c['key'], c['nodes'], c['regs'], c['centre'][0], c['centre'][1], r=c['r'], start=c['start'], reg_min=c['reg_min'], strands=c.get('strands'), once=c.get('once', 0), centre_dx=c.get('centre_dx', 0))
    + '\n<div class="teams"><p class="teams__title">Compliance work done outside of Report Packaging Data</p>\n' + chain_html() + '\n</div>\n</div>\n</div>'
    for i, c in enumerate(CYCLES))

CSS = r'''
    /* ---- Material 3 baseline tokens, applied over the GOV.UK base ---- */
    :root {
      --primary: #0B57D0; --on-primary: #FFFFFF; --primary-container: #D3E3FD; --on-primary-container: #041E49;
      --secondary-container: #C2E7FF; --on-secondary-container: #001D35;
      --surface: #F8FAFD; --surface-lowest: #FFFFFF; --surface-low: #F0F4F9; --surface-container: #E9EEF6; --surface-high: #DDE3EA; --surface-highest: #D3DBE5;
      --on-surface: #1F1F1F; --on-surface-variant: #444746; --outline: #747775; --outline-variant: #C4C7C5;
      --shadow-1: 0 1px 2px rgba(0,0,0,.30), 0 1px 3px 1px rgba(0,0,0,.15);
      --shadow-2: 0 1px 2px rgba(0,0,0,.30), 0 2px 6px 2px rgba(0,0,0,.15);
      --r-m: 12px; --r-l: 16px; --r-xl: 28px;
    }
    body, body * { font-family: arial, sans-serif; }
    body { background: var(--surface); }
    .govuk-main-wrapper { color: var(--on-surface); }

    /* Type scale: display, headline, body */
    .govuk-heading-xl { font-size: 45px; line-height: 52px; font-weight: 400; letter-spacing: 0; color: var(--on-surface); margin-bottom: 20px; }
    .headline { font-size: 32px; line-height: 40px; font-weight: 400; color: var(--on-surface); margin: 0 0 8px; }
    .headline-s { font-size: 24px; line-height: 32px; font-weight: 400; color: var(--on-surface); margin: 48px 0 12px; }
    .lede { font-size: 18px; line-height: 28px; color: var(--on-surface-variant); max-width: 44em; margin: 0 0 20px; }
    .govuk-body, .govuk-body-l, .govuk-list { font-size: 16px; line-height: 24px; color: var(--on-surface); }
    .govuk-body-l { font-size: 20px; line-height: 30px; }
    .prose { max-width: 40em; }
    .govuk-link { color: var(--primary); }

    /* Chips: tonal, 8px corners */
    .chip { display: inline-block; font-size: 13px; line-height: 16px; font-weight: 700; padding: 6px 12px; border-radius: 8px; }
    .kicker { font-size: 11px; line-height: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--on-surface-variant); }
    .kicker--primary { color: var(--primary); }
    .inferred { display: inline-block; font-size: 11px; line-height: 16px; font-weight: 700; padding: 2px 8px; border-radius: 8px; background: #FFF0C2; color: #3D2E00; vertical-align: middle; }

    /* Key */
    .key { display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; margin: 8px 0 0; font-size: 14px; line-height: 20px; color: var(--on-surface-variant); }
    .key__item { display: flex; align-items: center; gap: 8px; }
    .key__sw { width: 22px; height: 16px; border-radius: 5px; display: inline-block; }
    .key__sw--producer { background: var(--surface-lowest); box-shadow: var(--shadow-1); }
    .key__sw--regulator { background: var(--primary); }
    .key__sw--internal { background: var(--surface-highest); }

    /* Sections, well apart */
    .section { margin-top: 96px; }
    .section:first-of-type { margin-top: 56px; }

    /* Segmented buttons (tabs) */
    .seg { display: inline-flex; border: 1px solid var(--outline); border-radius: 999px; overflow: hidden; margin: 8px 0 24px; }
    .seg__btn { appearance: none; background: transparent; border: 0; border-left: 1px solid var(--outline); color: var(--on-surface); cursor: pointer; font-size: 14px; line-height: 20px; font-weight: 700; padding: 10px 20px; display: flex; align-items: center; gap: 8px; }
    .seg__btn:first-child { border-left: 0; }
    .seg__btn:hover { background: var(--surface-high); }
    .seg__btn:focus-visible { outline: 3px solid var(--primary); outline-offset: -3px; }
    .seg__btn[aria-selected="true"] { background: var(--secondary-container); color: var(--on-secondary-container); }
    .seg__tick { display: none; font-size: 14px; }
    .seg__btn[aria-selected="true"] .seg__tick { display: inline; }

    /* Panels: tonal surface, extra-large corners, full viewport width, scroll sideways */
    .panel { position: relative; left: 50%; width: calc(100vw - 48px); margin-left: calc(24px - 50vw); box-sizing: border-box; background: var(--surface-low); border-radius: var(--r-xl); }
    .panel__scroll { overflow-x: auto; padding: 32px 32px 28px; }
    .teams { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; margin-top: 40px; padding-top: 28px; border-top: 1px solid var(--outline-variant); }
    .teams__title { width: 100%; text-align: center; }
    .teams__title { font-size: 11px; line-height: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--on-surface-variant); margin: 0 0 4px; }
    .panel__scroll > * { margin-left: auto; margin-right: auto; }

    /* Ring */
    .ring { position: relative; flex: 0 0 auto; }
    .ring__svg { position: absolute; left: 0; top: 0; pointer-events: none; }
    .ring__centre { position: absolute; transform: translate(-50%, -50%); width: 320px; text-align: center; }
    .ring__title { font-size: 32px; line-height: 40px; font-weight: 400; color: var(--on-surface); margin: 0 0 6px; }
    .ring__sub { font-size: 14px; line-height: 20px; color: var(--on-surface-variant); margin: 0; }

    /* Producer card: elevated surface */
    .node { min-height: 170px; position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; width: 240px; min-height: 124px; background: var(--surface-lowest); border-radius: var(--r-l); box-shadow: var(--shadow-2); padding: 14px 16px 14px; }
    .node__head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
    .node__num { flex: 0 0 auto; width: 28px; height: 28px; border-radius: 50%; background: var(--primary); color: var(--on-primary); font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .node__title { font-size: 16px; line-height: 22px; font-weight: 700; margin: 0 0 4px; color: var(--on-surface); }
    .node__when { font-size: 13px; line-height: 18px; color: var(--on-surface-variant); margin: 0; }
    .node__list { margin: 0 0 6px; padding-left: 18px; font-size: 15px; line-height: 20px; color: var(--on-surface); }
    .node__list li { margin: 0; }

    /* Re-submission strand: small dashed card looping back into its step */
    .strand { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; width: 200px; min-height: 88px; background: #E8EAED; border: 2px dashed var(--outline); border-radius: var(--r-m); padding: 10px 12px; }
    .strand__chip { display: inline-block; font-size: 11px; line-height: 14px; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: var(--surface-lowest); color: var(--on-surface-variant); margin-bottom: 6px; }
    .strand__title { font-size: 13px; line-height: 17px; font-weight: 700; color: var(--on-surface); margin: 0 0 3px; }
    .strand__when { font-size: 12px; line-height: 16px; color: var(--on-surface-variant); margin: 0; }
    .key__sw--strand { background: #E8EAED; border: 2px dashed var(--outline); box-sizing: border-box; }

    /* Regulator card: filled primary */
    .reg { min-height: 200px; position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; width: 320px; min-height: 152px; background: var(--primary); color: var(--on-primary); border-radius: var(--r-l); padding: 14px 18px 14px; }
    .reg__head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
    .reg .kicker { color: #A8C7FA; }
    .reg p { margin: 0; font-size: 14px; line-height: 20px; color: var(--on-primary); }
    .reg__team { display: block; margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.28); font-size: 12px; line-height: 16px; color: #D3E3FD; }

    .reg { cursor: pointer; transition: box-shadow .15s, transform .15s; }
    .reg:hover { box-shadow: var(--shadow-2); }
    .reg:focus-visible { outline: 3px solid #041E49; outline-offset: 3px; }
    .reg__open { display: block; margin-top: 10px; font-size: 12px; line-height: 16px; font-weight: 700; color: #A8C7FA; }

    /* Dialog: Material basic dialog */
    .dlg { border: 0; padding: 0; background: transparent; max-width: none; }
    .dlg::backdrop { background: rgba(29, 27, 32, .45); }
    .dlg__box { width: min(1240px, calc(100vw - 48px)); max-height: calc(100vh - 48px); overflow: auto; box-sizing: border-box; background: var(--surface-high); color: var(--on-surface); border-radius: var(--r-xl); padding: 24px 24px 20px; box-shadow: 0 8px 12px 6px rgba(0,0,0,.15), 0 4px 4px rgba(0,0,0,.30); }
    .dlg__chip { margin-bottom: 12px; }
    .dlg__title { font-size: 24px; line-height: 32px; font-weight: 400; margin: 0 0 8px; color: var(--on-surface); }
    .dlg__trigger { font-size: 14px; line-height: 20px; color: var(--on-surface-variant); margin: 0 0 20px; }
    .dlg__trigger strong { color: var(--on-surface); }
    .dlg__note { font-size: 14px; line-height: 20px; color: var(--on-surface); margin: -8px 0 20px; max-width: 60em; }
    .screen__wf { display: inline-block; font-size: 11px; line-height: 14px; font-weight: 700; padding: 3px 8px; border-radius: 6px; margin: 4px 0 6px; }
    .screens { display: flex; gap: 20px; overflow-x: auto; padding: 4px 4px 16px; margin: 20px 0 12px; }
    .dlg__capture { font-size: 13px; line-height: 18px; color: var(--on-surface-variant); margin: 0 0 12px; }
    .screen { flex: 0 0 auto; display: flex; flex-direction: column; }
    .screen__text { max-width: 320px; }
    .screen__shots { display: flex; gap: 16px; }
    .screen__shot { flex: 0 0 360px; }
    .screen__label { font-size: 12px; line-height: 16px; font-weight: 700; color: var(--on-surface-variant); margin: 0 0 6px; }
    .screen__head { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; flex: 1; }
    .screen__text { min-width: 0; }
    .screen__note { font-size: 14px; line-height: 20px; color: var(--on-surface-variant); margin: 4px 0 0; }
    .screen__num { flex: 0 0 auto; width: 28px; height: 28px; border-radius: 50%; background: var(--primary); color: var(--on-primary); font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .screen__title { font-size: 14px; line-height: 20px; font-weight: 700; color: var(--on-surface); margin: 4px 0 0; }
    .screen__img { display: block; width: 360px; height: 253px; object-fit: cover; object-position: top; border-radius: var(--r-m); border: 1px solid var(--outline-variant); background: var(--surface-lowest); }
    .screen__none { width: 360px; height: 253px; box-sizing: border-box; border-radius: var(--r-m); border: 2px dashed var(--outline-variant); display: flex; align-items: center; justify-content: center; text-align: center; padding: 20px; font-size: 13px; line-height: 18px; color: var(--on-surface-variant); }
    .screen__link { display: inline-block; margin-top: 8px; font-size: 13px; line-height: 18px; }
    .dlg__source { font-size: 13px; line-height: 18px; color: var(--on-surface-variant); margin: 0; }
    .dlg__inferred { font-size: 13px; line-height: 18px; color: var(--on-surface-variant); margin: 0 0 8px; }
    .dlg__actions { display: flex; justify-content: flex-end; margin-top: 16px; }
    .dlg__close { appearance: none; border: 0; background: transparent; color: var(--primary); font-size: 14px; font-weight: 700; padding: 10px 12px; border-radius: 999px; cursor: pointer; }
    .dlg__close:hover { background: rgba(103, 80, 164, .08); }
    .dlg__close:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }

    /* Static column layout for sections 2 and 3 */
    .row { display: flex; align-items: stretch; width: max-content; gap: 32px; }
    .col { width: 340px; display: flex; flex-direction: column; }
    .col__when { font-size: 18px; line-height: 24px; font-weight: 700; color: var(--on-surface); margin: 0 0 4px; }
    .col__who { font-size: 14px; line-height: 20px; color: var(--on-surface-variant); margin: 0 0 16px; min-height: 40px; }
    .node--static, .reg--static { position: static; transform: none; width: auto; }
    .node--static { min-height: 0; flex: 0 0 auto; }
    .node--static .node__title { font-weight: 400; }
    .reg--static { min-height: 0; flex: 1 1 auto; }
    .down { height: 30px; position: relative; flex: 0 0 auto; }
    .down::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 9px; width: 3px; background: var(--primary); transform: translateX(-50%); }
    .down::after { content: ""; position: absolute; left: 50%; bottom: 0; border: 8px solid transparent; border-top: 11px solid var(--primary); border-bottom: 0; transform: translateX(-50%); }
    .then { font-size: 13px !important; line-height: 18px; color: var(--on-surface-variant) !important; margin: 12px 0 0; padding-left: 12px; border-left: 3px solid var(--outline-variant); }
    .then strong { color: var(--on-surface); }

    /* Internal chain */
    .internal { width: 280px; background: var(--surface-lowest); box-shadow: var(--shadow-1); border-radius: var(--r-l); padding: 16px 18px 16px; box-sizing: border-box; }
    .internal__kicker { font-size: 11px; line-height: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--on-surface-variant); margin: 12px 0 4px; }
    .internal p { margin: 12px 0 0; font-size: 14px; line-height: 20px; color: var(--on-surface); }
    .internal__team { display: block; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--outline-variant); font-size: 12px; line-height: 16px; color: var(--on-surface-variant); }

    /* Table in a rounded container */
    .table-wrap { border: 1px solid var(--outline-variant); border-radius: var(--r-l); overflow: hidden; background: var(--surface-lowest); }
    .table-wrap .govuk-table { margin: 0; }
    .govuk-table__head .govuk-table__row { background: var(--surface-container); }
    .govuk-table__header { font-size: 14px; line-height: 20px; color: var(--on-surface); padding: 12px 10px; }
    .govuk-table__cell { font-size: 14px; line-height: 20px; color: var(--on-surface); padding: 12px 10px; border-bottom-color: var(--outline-variant); }
    .govuk-table__body .govuk-table__row:last-child .govuk-table__cell { border-bottom: 0; }
    .govuk-table__cell .src { font-size: 13px; }

    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer, .seg { display: none; }
      .panel__scroll { overflow: visible; }
      .panel[hidden] { display: block !important; }
    }
'''

JS = r'''
    (function () {
      var tabs = document.querySelectorAll('.seg__btn');
      function show(key) {
        tabs.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === key ? 'true' : 'false'); });
        document.querySelectorAll('#producer-cycle .panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + key; });
      }
      tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.tab); }); });

      // Regulator cards open the flow dialog
      var dlg = document.getElementById('flow-dialog');
      if (!dlg || typeof dlg.showModal !== 'function') return;
      var lastFocus = null;
      function text(id, v) { document.getElementById(id).textContent = v; }
      function openFlow(key, from) {
        var f = FLOWS[key]; if (!f) return;
        var th = THEMES[key] || THEMES.internal;
        var chipEl = document.getElementById('flow-dialog-chip');
        chipEl.innerHTML = '';
        var c = document.createElement('span'); c.className = 'chip'; c.style.background = th[1]; c.style.color = th[2]; c.textContent = th[0]; chipEl.appendChild(c);
        text('flow-dialog-title', f.title);
        var trig = document.getElementById('flow-dialog-trigger'); trig.innerHTML = '';
        var st = document.createElement('strong'); st.textContent = 'Starts when: '; trig.appendChild(st); trig.appendChild(document.createTextNode(f.trigger));
        buildStrip(f);
        var nt = document.getElementById('flow-dialog-note');
        if (f.note) { nt.textContent = f.note; nt.hidden = false; } else { nt.hidden = true; }
        var inf = document.getElementById('flow-dialog-inferred');
        if (f.inferred) { inf.textContent = f.inferred; inf.hidden = false; } else { inf.hidden = true; }
        var src = document.getElementById('flow-dialog-source'); src.innerHTML = '';
        src.appendChild(document.createTextNode('Source: '));
        var sa = document.createElement('a'); sa.className = 'govuk-link'; sa.href = f.source[0]; sa.textContent = f.source[1]; src.appendChild(sa);
        lastFocus = from; dlg.showModal(); document.getElementById('flow-dialog-close').focus();
      }
      var words = { open: 'Open this page in the live service', none: 'No screen in the live service for this step', alt: 'Live service screen for: ' };
      function buildStrip(f) {
        var strip = document.getElementById('flow-dialog-screens'); strip.innerHTML = '';
        f.steps.forEach(function (s, i) {
          var scs = ((f.screens || {})[String(i)] || []).filter(function (x) { return x.ok; });
          var card = document.createElement('div'); card.className = 'screen';
          var head = document.createElement('div'); head.className = 'screen__head';
          var num = document.createElement('span'); num.className = 'screen__num'; num.textContent = i + 1;
          var txt = document.createElement('div'); txt.className = 'screen__text';
          (s[2] ? s[2].split('+') : []).forEach(function (k) {
            if (!THEMES[k]) return;
            var wf = document.createElement('span'); wf.className = 'screen__wf'; wf.style.background = THEMES[k][1]; wf.style.color = THEMES[k][2];
            wf.textContent = WORKFLOWS[k] || ('RPD: ' + THEMES[k][0]); txt.appendChild(wf);
          });
          var ttl = document.createElement('p'); ttl.className = 'screen__title'; ttl.textContent = s[0];
          var nt = document.createElement('p'); nt.className = 'screen__note'; nt.textContent = s[1];
          txt.appendChild(ttl); txt.appendChild(nt);
          head.appendChild(num); head.appendChild(txt); card.appendChild(head);
          if (scs.length) {
            var row = document.createElement('div'); row.className = 'screen__shots';
            scs.forEach(function (sc) {
              var one = document.createElement('div'); one.className = 'screen__shot';
              if (sc.label) { var lb = document.createElement('p'); lb.className = 'screen__label'; lb.textContent = sc.label; one.appendChild(lb); }
              var img = document.createElement('img'); img.className = 'screen__img'; img.src = sc.img; img.alt = words.alt + s[0] + (sc.label ? ' (' + sc.label + ')' : ''); img.loading = 'lazy';
              var a = document.createElement('a'); a.href = sc.url; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(img); one.appendChild(a);
              var open = document.createElement('a'); open.className = 'govuk-link screen__link'; open.href = sc.url; open.target = '_blank'; open.rel = 'noopener'; open.textContent = words.open; one.appendChild(open);
              row.appendChild(one);
            });
            card.appendChild(row);
          } else {
            var none = document.createElement('div'); none.className = 'screen__none'; none.textContent = words.none; card.appendChild(none);
          }
          strip.appendChild(card);
        });
      }
      document.querySelectorAll('.reg[data-flow]').forEach(function (card) {
        card.addEventListener('click', function () { openFlow(card.dataset.flow, card); });
        card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFlow(card.dataset.flow, card); } });
      });
      document.getElementById('flow-dialog-close').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { if (lastFocus) lastFocus.focus(); });
    })();
'''

PAGE = f'''<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <!-- Index metadata — read by the /docs listing. Keep these accurate. -->
  <title>Regulator work triggers across the pEPR year: process map</title>
  <meta name="description" content="A one-page process map: the yearly cycle of a large producer, a small producer and a compliance scheme, and the regulator workflow each step starts.">
  <meta name="artifact-type" content="flow-map">
  <meta name="artifact-date" content="2026-10-08">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <!--
    Generated page. Generated by scripts/generate-regulator-process-map.py. The ring
    positions are fixed pixels, so edit the generator and rerun it rather than
    nudging coordinates here.
  -->
  <style>{CSS}  </style>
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
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-full">

          <h1 class="govuk-heading-xl">Regulator work triggers across the pEPR year: process map</h1>

          <div class="prose">
            <p class="govuk-body-l">Every regulator workflow starts with something a producer or compliance scheme does. This map shows each producer type's yearly cycle, step by step, and the regulator work each step starts. Recycling evidence means packaging recycling notes (PRNs) and packaging export recycling notes (PERNs).</p>
          </div>

          <div class="key" aria-label="Key">
            <span class="key__item"><span class="key__sw key__sw--producer"></span> Producer or scheme does</span>
            <span class="key__item"><span class="key__sw key__sw--regulator"></span> Regulator workflow it starts</span>
            <span class="key__item"><span class="key__sw key__sw--strand"></span> Re-submission, back into the same step</span>
            <span class="key__item"><span class="key__sw key__sw--internal"></span> Internal, not producer-triggered</span>
            <span class="key__item"><span class="inferred">Inferred</span> No document states it</span>
          </div>

          <section class="section" id="producer-cycle">
            <h2 class="headline">pEPR yearly cycle</h2>

            <div class="seg" role="tablist" aria-label="Producer type">
{tabs_buttons}
            </div>

{tabs_panels}
          </section>

          <section class="section" id="any-time">
            <h2 class="headline">At any time</h2>
            <p class="lede">Two things that sit outside the cycle. Re-submissions are on the rings above, hanging off the step they repeat.</p>
            <div class="panel">
              <div class="panel__scroll">
                <div class="row">
{chr(10).join(ANY_TIME)}
                </div>
              </div>
            </div>
          </section>


          <section class="section" id="sources">
            <h2 class="headline">Dates and sources</h2>
            <p class="lede">Every step on the map, with the regulation or guidance it comes from.</p>
            <div class="table-wrap">
              <div class="moj-scrollable-pane" role="region" tabindex="0">
                <table class="govuk-table">
                  <caption class="govuk-table__caption govuk-visually-hidden">Each step on the map, with where it comes from</caption>
                  <thead class="govuk-table__head">
                    <tr class="govuk-table__row">
                      <th scope="col" class="govuk-table__header">Activity</th>
                      <th scope="col" class="govuk-table__header">When</th>
                      <th scope="col" class="govuk-table__header">Who</th>
                      <th scope="col" class="govuk-table__header">Producer or scheme does</th>
                      <th scope="col" class="govuk-table__header">Regulator does</th>
                      <th scope="col" class="govuk-table__header">Source</th>
                    </tr>
                  </thead>
                  <tbody class="govuk-table__body">
{table_html()}
                  </tbody>
                </table>
              </div>
            </div>

            <h3 class="headline-s">Not on the map</h3>
            <ul class="govuk-list govuk-list--bullet prose">
              <li><strong>Disposal fees.</strong> The scheme administrator (PackUK), not the regulator, invoices and collects them. The regulator's part is passing on details of producers liable for the fee when a registration is granted or cancelled ({a(REGS, 'Regs 30(2)(b), 60, 67 and 68')}).</li>
              <li><strong>In-year registrations.</strong> A producer that becomes obligated, is refused, or leaves a scheme must apply within 28 days of the event, outside the two deadlines ({a(REGS, 'Reg 28(2) to (4)')}).</li>
              <li><strong>Scheme withdrawal.</strong> A scheme may request withdrawal of its approval by 9 July. It still submits its report and statement for its last year by the following 31 January (Reg 50(1)(a) and (3)).</li>
              <li><strong>The regulator's own fixed dates.</strong> Monitoring plan to the appropriate authority by 1 December, annual monitoring and enforcement report by 31 May ({a(REGS, 'Reg 111')}).</li>
            </ul>

            <h3 class="headline-s">What is grounded and what is inferred</h3>
            <div class="prose">
              <p class="govuk-body">Deadlines and producer duties come from the {a(REGS, 'regulations')} and {a('https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-who-is-affected-and-what-to-do', 'GOV.UK guidance')}, with GOV.UK taken as correct where the in-app guidance differs (nation data is due 1 April, not 1 October). Which team does what comes from the {a(TEAMS, 'regulator teams research')} and the {a(DRJM, 'direct registration journey map')}. The team journey maps for the other seven teams are archived and rated partial evidence, so every team attribution that rests on them alone, and the internal chain, should be read as indicative.</p>
              <p class="govuk-body">No document names a team for certificate review or PRN monitoring. The map follows the journey maps in giving them to Direct registrants and Schemes. How heavy the certificate review is remains unmeasured: the {a(TL, 'submission timeline')} rates it light, the {a(COC, 'Certificates of compliance overview')} calls it a concentrated spike.</p>
            </div>
          </section>

        </div>
      </div>
    </main>
  </div>

  <dialog class="dlg" id="flow-dialog" aria-labelledby="flow-dialog-title">
    <div class="dlg__box">
      <div class="dlg__chip" id="flow-dialog-chip"></div>
      <h2 class="dlg__title" id="flow-dialog-title"></h2>
      <p class="dlg__trigger" id="flow-dialog-trigger"></p>
      <p class="dlg__note" id="flow-dialog-note" hidden></p>
      <div class="screens" id="flow-dialog-screens"></div>
      <p class="dlg__capture" id="flow-dialog-capture">Live screens were captured from the pEPR Regulators’ Service dev environment on 28 September 2026. Opening one needs a regulator sign-in.</p>
      <p class="dlg__inferred" id="flow-dialog-inferred" hidden></p>
      <p class="dlg__source" id="flow-dialog-source"></p>
      <div class="dlg__actions"><button type="button" class="dlg__close" id="flow-dialog-close">Close</button></div>
    </div>
  </dialog>

  <script>
    var FLOWS = {{flows_json}};
    var THEMES = {{themes_json}};
    var WORKFLOWS = {{workflows_json}};
  </script>
  <script>{JS}  </script>
</body>
</html>
'''

def shot(fn, url, label): return dict(url=url, label=label, img=IMG_WEB + '/' + fn, ok=os.path.exists(os.path.join(IMG_DIR, fn)))
for f in FLOWS:
    FLOWS[f]['screens'] = {str(i): [shot(live_file(f, i, k), u, lab) for k, (_, u, lab) in enumerate(items)] for i, items in shots_for(f).items()}
os.makedirs(os.path.join(IMG_DIR, 'live'), exist_ok=True)
with open(os.path.join(IMG_DIR, 'screens.json'), 'w') as mf:
    json.dump(MANIFEST, mf, indent=1)
PAGE = PAGE.replace('{flows_json}', json.dumps(FLOWS, ensure_ascii=False)).replace('{themes_json}', json.dumps(THEMES, ensure_ascii=False)).replace('{workflows_json}', json.dumps(WORKFLOWS, ensure_ascii=False))
open(OUT, 'w').write(PAGE)
print('wrote', OUT, len(PAGE))
