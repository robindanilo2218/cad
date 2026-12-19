#!/usr/bin/env python3
"""Dibuja el ícono de la app y saca los PNG con el tamaño exacto en icons/.

El ícono es una hoja de cuaderno (líneas azules y margen rojo) con un plano de verdad: paredes de doble raya,
una ventana (verde), una puerta con su arco, y los tres símbolos eléctricos de siempre en tinta roja:
el interruptor «S», la luminaria y la toma.  Las versiones chicas (pestaña del navegador) llevan menos detalle.

Uso, desde la carpeta del repo:   python3 tools/make_icons.py
Necesita Playwright (con Chromium) y Pillow.  Con otro Chrome:  CHROME=/ruta/a/chrome python3 tools/make_icons.py
"""
import io, os, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'icons'
OUT.mkdir(exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)

INK, RED, GREEN, PAPER, RULE = '#1f2fc2', '#d3202f', '#2fa84a', '#fffefb', '#a9c4ea'


def seg(x1, y1, x2, y2, w, col, extra=''):
    return '<line x1="%s" y1="%s" x2="%s" y2="%s" stroke="%s" stroke-width="%s" %s/>' % (x1, y1, x2, y2, col, w, extra)


def spline(pts):
    """curva suave que pasa por los puntos (Catmull-Rom pasada a Bézier)"""
    d = 'M%.1f %.1f' % pts[0]
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    return d


def interruptor(cx, cy, f, w):
    """la «S» con su raya, igual que el interruptor del plano de la app"""
    pts = [(5, -8), (1, -11), (-4, -9), (-5, -4), (-1, -.5), (3, 2), (5, 6), (2, 10), (-3, 10), (-6, 7)]
    pts = [(cx + x * f, cy + y * f) for x, y in pts]
    return ('<g fill="none" stroke="%s" stroke-linecap="round" stroke-linejoin="round" stroke-width="%s"><path d="%s"/>'
            '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f"/></g>' % (RED, w, spline(pts), cx + .5 * f, cy - 15 * f, cx - .5 * f, cy + 15 * f))


def toma(cx, cy, r, w):
    L, o = r * 1.5, r * .36
    return ('<g transform="translate(%s %s)" fill="none" stroke="%s" stroke-linecap="round"><circle r="%s" stroke-width="%s"/>'
            '<g transform="rotate(-60)"><line x1="-%s" y1="-%s" x2="%s" y2="-%s" stroke-width="%s"/><line x1="-%s" y1="%s" x2="%s" y2="%s" stroke-width="%s"/></g></g>'
            % (cx, cy, RED, r, w, L, o, L, o, w * .9, L, o, L, o, w * .9))


def luz(cx, cy, r, w):
    k = r * .72
    return ('<g transform="translate(%s %s)" fill="none" stroke="%s" stroke-linecap="round"><circle r="%s" stroke-width="%s"/>'
            '<path d="M-%.1f -%.1fL%.1f %.1fM%.1f -%.1fL-%.1f %.1f" stroke-width="%s"/></g>' % (cx, cy, RED, r, w, k, k, k, k, k, k, k, k, w * .85))


def svg(scale=1.0, fav=False):
    """scale < 1 deja aire alrededor (para los íconos que el teléfono recorta en círculo o esquinas); fav = versión simple para 16-32 px"""
    T, B = (50, 13) if fav else (44, 11)         # grosor de la pared y de cada raya
    x0, y0, x1, y1 = 112, 92, 478, 424            # paredes de afuera (por el centro)
    xp, ys = 310, 240                             # pared del medio y pared de la derecha
    yd0, yd1 = 306, 372                           # hueco de la puerta
    sp = 96 if fav else 44
    rules = ''.join('<line x1="0" y1="%d" x2="512" y2="%d"/>' % (y, y) for y in range(54, 512, sp))
    ink = ['<path d="M%d %dH%dV%dH%dZ" fill="none" stroke="%s" stroke-width="%d" stroke-linejoin="miter"/>' % (x0, y0, x1, y1, x0, INK, T),
           seg(xp, ys, xp, y0, T, INK), seg(xp, y1, xp, ys, T, INK) if fav else seg(xp, yd1, xp, y1, T, INK), seg(xp, ys, x1, ys, T, INK)]
    pap = ['<path d="M%d %dH%dV%dH%dZ" fill="none" stroke="%s" stroke-width="%d" stroke-linejoin="miter"/>' % (x0, y0, x1, y1, x0, PAPER, T - 2 * B),
           seg(xp, ys, xp, y0, T - 2 * B, PAPER), seg(xp, y1, xp, ys, T - 2 * B, PAPER) if fav else seg(xp, yd1 + B, xp, y1, T - 2 * B, PAPER), seg(xp, ys, x1, ys, T - 2 * B, PAPER)]
    if not fav:
        ink.append(seg(xp, y0, xp, yd0, T, INK)); pap.append(seg(xp, y0, xp, yd0 - B, T - 2 * B, PAPER))
    extra = ''
    if not fav:
        wx0, wx1 = 160, 262                       # ventana (verde) en la pared de arriba
        extra += ('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (wx0, y0 - T // 2 - 2, wx1 - wx0, T + 4, PAPER) +
                  seg(wx0, y0 - T // 2, wx0, y0 + T // 2, B, INK) + seg(wx1, y0 - T // 2, wx1, y0 + T // 2, B, INK) +
                  '<rect x="%d" y="%d" width="%d" height="24" fill="%s"/>' % (wx0, y0 - 12, wx1 - wx0, GREEN))
        r = yd1 - yd0                             # puerta abierta hacia el cuarto grande, con su arco
        extra += ('<path d="M%d %dA%d %d 0 0 0 %d %d" fill="none" stroke="%s" stroke-width="7" stroke-linecap="round"/>' % (xp, yd0, r, r, xp - r, yd1, INK) +
                  seg(xp, yd1, xp - r, yd1, 12, INK, 'stroke-linecap="round"'))
        sym = interruptor(206, 222, 5.9, 14) + luz(394, 164, 37, 14) + toma(394, 332, 31, 14)
    else:
        sym = interruptor(210, 258, 6.3, 18) + luz(394, 166, 36, 17) + toma(394, 332, 30, 17)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="{PAPER}"/>
<g transform="translate(256 256) scale({scale}) translate(-256 -256)">
<g stroke="{RULE}" stroke-width="{5 if fav else 5}">{rules}</g>
<rect x="58" y="0" width="{14 if fav else 12}" height="512" fill="{RED}"/>
{''.join(ink)}{''.join(pap)}{extra}{sym}
</g>
</svg>
'''


# nombre, tamaño final en píxeles, escala del dibujo, ¿versión simple?
SALIDAS = [
    ('icon-192.png', 192, 1.0, False),
    ('icon-512.png', 512, 1.0, False),
    ('icon-maskable-512.png', 512, 0.8, False),   # el dibujo queda dentro del 80 % central
    ('apple-touch-icon.png', 180, 0.94, False),   # iPhone: cuadrado sin transparencia
    ('favicon-32.png', 32, 0.98, True),
]

(OUT / 'icon.svg').write_text(svg(1.0, True), encoding='utf-8')
SS = 4  # se dibuja 4 veces más grande y se achica: bordes más suaves
with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if CHROME:
        kw['executable_path'] = CHROME
    b = p.chromium.launch(**kw)
    for name, size, scale, fav in SALIDAS:
        big = size * SS
        pg = b.new_page(viewport={'width': big, 'height': big})
        pg.set_content('<html><body style="margin:0;background:#fff"><div style="width:%dpx;height:%dpx">%s</div>'
                       '<style>svg{width:100%%;height:100%%;display:block}</style></body></html>' % (big, big, svg(scale, fav)))
        png = pg.screenshot(type='png', clip={'x': 0, 'y': 0, 'width': big, 'height': big})
        pg.close()
        im = Image.open(io.BytesIO(png)).convert('RGB').resize((size, size), Image.LANCZOS)
        im.save(OUT / name, optimize=True)
        print(name, im.size)
    b.close()
