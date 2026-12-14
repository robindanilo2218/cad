import sys, json
from playwright.sync_api import sync_playwright
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html')
# Chrome: la variable CHROME, o /usr/bin/google-chrome si existe; si no, el Chromium de Playwright
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
os.makedirs(os.path.join(ROOT, 'shots'), exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(('console.'+m.type, m.text)) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror', str(e))))
    pg.goto(URL)
    pg.wait_for_timeout(900)
    print('errors:', errs)
    st = pg.evaluate("window.__plano && window.__plano.get().S && {syms: window.__plano.get().S.syms.length, walls: window.__plano.get().S.walls.length, wins: window.__plano.get().S.wins.length, nodes: Object.keys(window.__plano.get().S.nodes).length, txts: window.__plano.get().S.txts.length, dims: window.__plano.get().S.dims.length}")
    print('state:', st)
    print('badge:', pg.inner_text('#badge'))
    pg.screenshot(path='shots/s1_mobile.png')
    b.close()
