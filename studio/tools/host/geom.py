"""Line tools for the host. Points are typed by hand in poses.py; this turns them into smooth
curves (Catmull-Rom to cubic Bezier) and the ink line into filled ribbons of uneven weight."""
import math

def fmt(v):
    s = f'{v:.1f}'
    if s.endswith('.0'):
        s = s[:-2]
    if s == '-0':
        s = '0'
    return s

def parse(spec):
    """'x y [w] [c], ...' -> list of (x, y, w, corner)."""
    out = []
    for item in spec.replace('\n', ' ').split(','):
        t = item.split()
        if not t:
            continue
        if len(t) == 1:      # a lone 0: the line runs on half a step and tapers out
            (ax, ay, _, _), (bx, by, _, _) = out[-2], out[-1]
            out.append((bx + (bx - ax) * .5, by + (by - ay) * .5, 0.0, False))
            continue
        x, y = float(t[0]), float(t[1])
        w = float(t[2]) if len(t) > 2 and t[2] != 'c' else None
        out.append((x, y, w, 'c' in t[2:]))
    return out

def segments(pts, closed):
    n = len(pts)
    segs = []
    last = n if closed else n - 1
    for i in range(last):
        p1 = pts[i]; p2 = pts[(i + 1) % n]
        if closed or i > 0:
            p0 = pts[(i - 1) % n]
        else:
            p0 = p1
        if closed or i + 2 < n:
            p3 = pts[(i + 2) % n]
        else:
            p3 = p2
        if p1[3]:
            p0 = p1
        if p2[3]:
            p3 = p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        segs.append(((p1[0], p1[1]), c1, c2, (p2[0], p2[1])))
    return segs

def d_of(segs, closed):
    if not segs:
        return ''
    o = [f'M{fmt(segs[0][0][0])} {fmt(segs[0][0][1])}']
    for s in segs:
        o.append('C' + ' '.join(f'{fmt(p[0])} {fmt(p[1])}' for p in s[1:]))
    if closed:
        o.append('Z')
    return ''.join(o)

def path(spec, closed=True):
    return d_of(segments(parse(spec), closed), closed)

def _unit(dx, dy):
    n = math.hypot(dx, dy)
    return (dx / n, dy / n) if n > 1e-6 else None

def _tan_out(s):
    return _unit(s[1][0] - s[0][0], s[1][1] - s[0][1]) or _unit(s[2][0] - s[0][0], s[2][1] - s[0][1]) or _unit(s[3][0] - s[0][0], s[3][1] - s[0][1])

def _tan_in(s):
    return _unit(s[3][0] - s[2][0], s[3][1] - s[2][1]) or _unit(s[3][0] - s[1][0], s[3][1] - s[1][1]) or _unit(s[3][0] - s[0][0], s[3][1] - s[0][1])

def _ribbon(segs, ws):
    """One run of cubics with a width at each node -> a closed outline."""
    m = len(segs)
    N = []
    for i in range(m + 1):
        if i == 0:
            t = _tan_out(segs[0])
        elif i == m:
            t = _tan_in(segs[-1])
        else:
            a, b = _tan_in(segs[i - 1]), _tan_out(segs[i])
            t = _unit(a[0] + b[0], a[1] + b[1]) or a
        N.append((-t[1], t[0]))
    L, R = [], []
    for k, s in enumerate(segs):
        n0, n3 = N[k], N[k + 1]
        h0, h3 = ws[k] / 2, ws[k + 1] / 2
        L.append([(s[0][0] + n0[0] * h0, s[0][1] + n0[1] * h0), (s[1][0] + n0[0] * h0, s[1][1] + n0[1] * h0),
                  (s[2][0] + n3[0] * h3, s[2][1] + n3[1] * h3), (s[3][0] + n3[0] * h3, s[3][1] + n3[1] * h3)])
        R.append([(s[0][0] - n0[0] * h0, s[0][1] - n0[1] * h0), (s[1][0] - n0[0] * h0, s[1][1] - n0[1] * h0),
                  (s[2][0] - n3[0] * h3, s[2][1] - n3[1] * h3), (s[3][0] - n3[0] * h3, s[3][1] - n3[1] * h3)])
    o = [f'M{fmt(L[0][0][0])} {fmt(L[0][0][1])}']
    for s in L:
        o.append('C' + ' '.join(f'{fmt(p[0])} {fmt(p[1])}' for p in s[1:]))
    e = R[-1][3]
    o.append(f'L{fmt(e[0])} {fmt(e[1])}')
    for s in reversed(R):
        o.append('C' + ' '.join(f'{fmt(p[0])} {fmt(p[1])}' for p in (s[2], s[1], s[0])))
    o.append('Z')
    return ''.join(o)

def ink(spec, closed=False, scale=1.0):
    """Ink ribbons along a hand-typed line. A width of 0 tapers the line to a point there;
    two 0s in a row leave a gap. A corner point ('c') starts a new stroke.
    Returns (ribbon d, [centre-line d per stroke])."""
    pts = parse(spec)
    segs = segments(pts, closed)
    ws = [(p[2] if p[2] is not None else 1.0) * scale for p in pts]
    if closed:
        ws = ws + [ws[0]]
    runs, cur, curw = [], [], []
    for k, s in enumerate(segs):
        w0, w1 = ws[k], ws[k + 1]
        if w0 <= 0 and w1 <= 0:
            if cur:
                runs.append((cur, curw)); cur, curw = [], []
            continue
        if not cur:
            curw = [max(w0, 0.12)]
        cur.append(s); curw.append(max(w1, 0.12))
        nxt = (k + 1) % len(pts)
        if w1 <= 0 or pts[nxt][3]:
            runs.append((cur, curw)); cur, curw = [], []
    if cur:
        runs.append((cur, curw))
    return ''.join(_ribbon(r, w) for r, w in runs), [d_of(r, False) for r, w in runs]

def scaled(spec, cx, cy, s):
    """The same hand-typed points, scaled about (cx, cy). Widths and corners kept."""
    out = []
    for item in spec.replace('\n', ' ').split(','):
        t = item.split()
        if len(t) < 2:
            out.append(item); continue
        x, y = float(t[0]), float(t[1])
        out.append(' '.join([fmt(cx + (x - cx) * s), fmt(cy + (y - cy) * s)] + t[2:]))
    return ','.join(out)

def _num(v):
    s = f'{v:.1f}'
    if s.endswith('.0'):
        s = s[:-2]
    if s in ('-0', ''):
        s = '0'
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return s

def _join(nums):
    out = ''
    for n in nums:
        if out and not n.startswith('-') and not (n.startswith('.') and ('.' in out.rsplit(' ', 1)[-1].split('-')[-1])):
            out += ' '
        out += n
    return out

def compact(d):
    """Absolute M/C/L/Z path -> relative, with repeated commands and spare spaces dropped.
    Works in rounded coordinates so the error never builds up along the path."""
    import re
    toks = re.findall(r'[MCLZ]|-?\d*\.?\d+', d)
    o, i, cx, cy, sx, sy, last = [], 0, 0.0, 0.0, 0.0, 0.0, ''
    while i < len(toks):
        t = toks[i]
        if t == 'M':
            x, y = float(toks[i + 1]), float(toks[i + 2]); i += 3
            nx, ny = round(x - cx, 1), round(y - cy, 1)
            o.append(('M' if not o else 'm') + _join([_num(nx), _num(ny)])); cx, cy = cx + nx, cy + ny; sx, sy = cx, cy; last = 'm'
        elif t == 'C':
            v = [float(x) for x in toks[i + 1:i + 7]]; i += 7
            r = [round(v[k] - (cx if k % 2 == 0 else cy), 1) for k in range(6)]
            o.append(('' if last == 'c' else 'c') + ('' if last != 'c' else ' ') + _join([_num(x) for x in r]))
            cx, cy = cx + r[4], cy + r[5]; last = 'c'
        elif t == 'L':
            x, y = float(toks[i + 1]), float(toks[i + 2]); i += 3
            nx, ny = round(x - cx, 1), round(y - cy, 1)
            o.append('l' + _join([_num(nx), _num(ny)])); cx, cy = cx + nx, cy + ny; last = 'l'
        elif t == 'Z':
            o.append('z'); cx, cy = sx, sy; last = 'z'; i += 1
        else:
            i += 1
    s = ''.join(o)
    return re.sub(r' (-)', r'\1', s)
