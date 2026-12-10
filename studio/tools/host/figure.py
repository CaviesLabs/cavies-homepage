"""Puts one pose together as SVG. Layer order: far parts, body, rump patch, outline and inner
lines, near parts, ear, eyes, face, whiskers, the thing it holds.

Round 2 splits the ink into classes, so a page can restyle it without a second drawing:
  k  the outline (the body, the far and near parts, the ear's edge). Lime on a dark ground.
  i  the inner lines that carry the form (shoulder, haunch, crease, nose, mouth).
  d  the fine lines (toes, the ear's fold, effort ticks). Left out below about 72 px.
  w  the whiskers (a stroke).
Below about 72 px a page sets --hw (a stroke in screen pixels, vector-effect non-scaling) on k
and i, so the line carries at 48 px. Above that the drawing is the ribbons alone.

anim=True adds the draw-in: the outline and inner lines sit under a mask of their centre lines,
and the other layers (class fl) fade in after it. The still files carry none of that."""
from geom import path as _path, ink as _ink, fmt, scaled, compact

def path(spec, closed=True):
    return compact(_path(spec, closed))

def ink(spec, closed=False, scale=1.0):
    d, cl = _ink(spec, closed, scale)
    return compact(d), cl

INK, PAPER, WINE, LIME, STAGE = '#39292d', '#f7f7f2', '#69313e', '#dcf59b', '#060507'

def render(p, uid, anim=False):
    fl = ' class="fl"' if anim else ''
    o = []
    sil = path(p['sil'])
    o.append(f'<defs><path id="{uid}s" d="{sil}"/><clipPath id="{uid}c"><use href="#{uid}s"/></clipPath></defs>')
    far = ([p['ear2']] if p.get('ear2') else []) + p.get('behind', [])
    for spec in far:
        o.append(f'<g{fl}><path class="b" d="{path(spec)}" fill="{PAPER}"/><path class="k" d="{ink(spec, True)[0]}" fill="{INK}"/></g>')
    o.append(f'<use class="b{" fl" if anim else ""}" href="#{uid}s" fill="{PAPER}"/>')
    if p.get('patch'):
        o.append(f'<path{fl} d="{path(p["patch"])}" fill="{INK}" clip-path="url(#{uid}c)"/>')
    outline = ink(p['sil'], True)
    inner = [ink(s) for s in p.get('inner', [])]
    o.append(_inkgroup(outline, inner, uid + 'm', anim))
    if p.get('fine'):
        o.append(f'<path class="d{" fl" if anim else ""}" d="{"".join(ink(s)[0] for s in p["fine"])}" fill="{INK}"/>')
    near = []
    for spec in p.get('front', []):
        near.append(f'<path class="b" d="{path(spec)}" fill="{PAPER}"/><path class="k" d="{ink(spec, True)[0]}" fill="{INK}"/>')
    if p.get('front_lines'):
        near.append(f'<path class="d" d="{"".join(ink(s)[0] for s in p["front_lines"])}" fill="{INK}"/>')
    if near:
        o.append(f'<g{fl}>' + ''.join(near) + '</g>')
    if p.get('ear'):
        shape, fold, (px, py) = p['ear']
        es = p.get('ear_scale', .86)
        shape, fold = scaled(shape, px, py, es), scaled(fold, px, py, es)
        o.append(f'<g{fl}><g class="ear" style="transform-origin:{fmt(px)}px {fmt(py)}px">'
                 f'<path d="{path(shape)}" fill="{WINE}"/>'
                 f'<path class="k" d="{ink(shape, True)[0]}" fill="{INK}"/><path class="d" d="{ink(fold)[0]}" fill="{INK}"/></g></g>')
    for e in p.get('eyes', []):
        cx, cy, rx, ry, rot = e[:5]
        hl = e[5] if len(e) > 5 else 0.3
        o.append(f'<g{fl}><g class="gz"><g class="eye" style="transform-origin:{fmt(cx)}px {fmt(cy)}px">'
                 f'<ellipse cx="{fmt(cx)}" cy="{fmt(cy)}" rx="{fmt(rx)}" ry="{fmt(ry)}" transform="rotate({rot} {fmt(cx)} {fmt(cy)})" fill="{INK}"/>'
                 f'<circle cx="{fmt(cx + rx * 0.3)}" cy="{fmt(cy - ry * 0.38)}" r="{fmt(max(rx * hl, 0.6))}" fill="{PAPER}"/></g></g></g>')
    if p.get('face'):
        o.append(f'<path class="i{" fl" if anim else ""}" d="{"".join(ink(s)[0] for s in p["face"])}" fill="{INK}"/>')
    if p.get('whisk'):
        d = ''.join('M' + w for w in p['whisk'])
        o.append(f'<path class="w{" fl" if anim else ""}" d="{d}" fill="none" stroke="{INK}" stroke-width=".55" stroke-linecap="round"/>')
    if p.get('prop'):
        o.append(f'<g{fl}>{p["prop"]}</g>')
    return ''.join(o)

def _inkgroup(outline, inner, mid, anim):
    k = f'<path class="k" d="{outline[0]}" fill="{INK}"/>'
    i = f'<path class="i" d="{"".join(x[0] for x in inner)}" fill="{INK}"/>' if inner else ''
    if not anim:
        return k + i
    cls, n = [], 0
    for _, cl in [outline] + inner:
        for c in cl:
            cls.append(f'<path class="dl" style="--i:{n}" d="{c}" pathLength="1"/>')
            n += 1
    return (f'<mask id="{mid}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="400" height="300">'
            f'<g fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round">' + ''.join(cls) +
            f'</g></mask><g mask="url(#{mid})">{k}{i}</g>')

def svg(p, uid, anim=False, cls='host', extra='', before=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{p["vb"]}" class="{cls}" aria-hidden="true" focusable="false">'
            + before + render(p, uid, anim) + extra + '</svg>')
