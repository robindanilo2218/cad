#!/usr/bin/env python3
"""Dibuja el ícono de la app (hoja de cuaderno, paredes azules y una toma roja)
y saca los PNG con el tamaño exacto en icons/.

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

INK, RED, PAPER, RULE, MARGIN = '#1f2fc2', '#d3202f', '#fffefb', '#c3d5ea', '#e8a1a8'


def svg(scale=1.0):
    """scale < 1 deja aire alrededor (para los íconos que el teléfono recorta en círculo o esquinas)"""
    rules = ''.join('<line x1="0" y1="%d" x2="512" y2="%d"/>' % (y, y) for y in range(64, 512, 48))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="{PAPER}"/>
<g transform="translate(256 256) scale({scale}) translate(-256 -256)">
<g stroke="{RULE}" stroke-width="4">{rules}</g>
<line x1="84" y1="0" x2="84" y2="512" stroke="{MARGIN}" stroke-width="5"/>
<path d="M128 136H400V376H128Z" fill="none" stroke="{INK}" stroke-width="30" stroke-linejoin="miter"/>
<path d="M128 136H400V376H128Z" fill="none" stroke="{PAPER}" stroke-width="18" stroke-linejoin="miter"/>
<g transform="translate(264 256)" fill="none" stroke="{RED}" stroke-linecap="round">
<circle r="58" stroke-width="14"/>
<g transform="rotate(-60)"><line x1="-96" y1="-22" x2="96" y2="-22" stroke-width="12"/><line x1="-96" y1="22" x2="96" y2="22" stroke-width="12"/></g>
</g>
</g>
</svg>
'''


# nombre, tamaño final en píxeles, escala del dibujo
SALIDAS = [
    ('icon-192.png', 192, 1.0),
    ('icon-512.png', 512, 1.0),
    ('icon-maskable-512.png', 512, 0.78),   # el dibujo queda dentro del 80 % central
    ('apple-touch-icon.png', 180, 0.92),    # iPhone: cuadrado sin transparencia
    ('favicon-32.png', 32, 0.96),
]

(OUT / 'icon.svg').write_text(svg(1.0), encoding='utf-8')
SS = 4  # se dibuja 4 veces más grande y se achica: bordes más suaves
with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if CHROME:
        kw['executable_path'] = CHROME
    b = p.chromium.launch(**kw)
    for name, size, scale in SALIDAS:
        big = size * SS
        pg = b.new_page(viewport={'width': big, 'height': big})
        pg.set_content('<html><body style="margin:0;background:#fff"><div style="width:%dpx;height:%dpx">%s</div>'
                       '<style>svg{width:100%%;height:100%%;display:block}</style></body></html>' % (big, big, svg(scale)))
        png = pg.screenshot(type='png', clip={'x': 0, 'y': 0, 'width': big, 'height': big})
        pg.close()
        im = Image.open(io.BytesIO(png)).convert('RGB').resize((size, size), Image.LANCZOS)
        im.save(OUT / name, optimize=True)
        print(name, im.size)
    b.close()
