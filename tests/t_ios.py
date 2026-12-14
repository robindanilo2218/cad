import re, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import Ed, URL, CHROME

fails = []
def ok(c, msg):
    print(('PASS ' if c else 'FAIL ') + msg)
    if not c: fails.append(msg)

html = open('index.html', encoding='utf-8').read()
ok('viewport-fit' not in html, 'viewport sin viewport-fit=cover')
ok(not re.search(r'[{;]inset:', html), 'ningún estilo usa "inset" (iOS viejo no lo entiende)')

with sync_playwright() as p:
    # 1) arranque normal en pantalla de iPhone, sin la capacidad "claude" (sitio propio)
    e = Ed(p, mobile=True, stub=False, w=390, h=664).open(900)
    st = e.pg.evaluate("({booted:window.__booted===true,alerts:document.querySelectorAll('[role=alert]').length,sw:document.getElementById('stage').clientWidth,sh:document.getElementById('stage').clientHeight,n:document.querySelectorAll('#stage svg *').length,k:window.__plano.get().view.k})")
    ok(st['booted'], 'arranque terminado (__booted)')
    ok(st['alerts'] == 0, 'sin aviso de falla en un arranque normal')
    ok(st['sw'] > 300 and st['sh'] > 300, 'el lienzo tiene tamaño %sx%s' % (st['sw'], st['sh']))
    ok(st['n'] > 50 and st['k'] > 0, 'el plano se dibuja (%s elementos, zoom %.2f)' % (st['n'], st['k']))
    ok(not e.errs, 'sin errores de consola: %s' % e.errs[:3])

    # 2) un error cualquiera muestra UN aviso con el motivo; "Cerrar" lo quita; no se repite
    e.pg.evaluate("setTimeout(function(){throw new Error('prueba de fallo uno')},0)")
    e.pg.wait_for_timeout(300)
    n = e.pg.evaluate("document.querySelectorAll('[role=alert]').length")
    txt = e.pg.evaluate("(document.querySelector('[role=alert]')||{}).textContent||''")
    ok(n == 1 and 'prueba de fallo uno' in txt and 'Tómale captura' in txt, 'aviso con el motivo del error: %r' % txt[:90])
    box = e.pg.evaluate("(function(){var r=document.querySelector('[role=alert]').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom,innerWidth,innerHeight]})()")
    ok(box[0] >= 0 and box[1] <= box[4] and box[3] <= box[5] + 1, 'el aviso cabe en la pantalla %s' % [round(v) for v in box])
    e.pg.click('[role=alert] button'); e.pg.wait_for_timeout(100)
    ok(e.pg.evaluate("document.querySelectorAll('[role=alert]').length") == 0, '«Cerrar» quita el aviso')
    e.pg.evaluate("setTimeout(function(){throw new Error('prueba de fallo dos')},0)")
    e.pg.wait_for_timeout(300)
    ok(e.pg.evaluate("document.querySelectorAll('[role=alert]').length") == 0, 'no vuelve a salir otro aviso en la misma sesión')
    e.close()

    # 3) el aviso inofensivo de ResizeObserver no asusta
    e = Ed(p, mobile=True, stub=False, w=390, h=664).open(600)
    e.pg.evaluate("window.dispatchEvent(new ErrorEvent('error',{message:'ResizeObserver loop completed with undelivered notifications.'}))")
    e.pg.wait_for_timeout(150)
    ok(e.pg.evaluate("document.querySelectorAll('[role=alert]').length") == 0, 'el error inofensivo de ResizeObserver se ignora')
    e.close()

    # 4) navegador sin ResizeObserver: igual arranca y encuadra el plano
    e = Ed(p, mobile=True, stub=False, w=390, h=664)
    e.pg.add_init_script("window.ResizeObserver=undefined;")
    e.open(1000)
    st = e.pg.evaluate("({booted:window.__booted===true,alerts:document.querySelectorAll('[role=alert]').length,sh:document.getElementById('stage').clientHeight,k:window.__plano.get().view.k})")
    ok(st['booted'] and st['alerts'] == 0 and st['sh'] > 300, 'sin ResizeObserver arranca bien (%s)' % st)
    k0 = st['k']
    e.pg.set_viewport_size({'width': 360, 'height': 560}); e.pg.wait_for_timeout(500)
    k1 = e.pg.evaluate("window.__plano.get().view.k")
    ok(e.pg.evaluate("document.getElementById('stage').clientHeight") > 250, 'sin ResizeObserver sigue bien al girar/cambiar tamaño (k %.2f → %.2f)' % (k0, k1))
    ok(not [x for x in e.errs if 'ResizeObserver' in x[1]], 'sin errores de ResizeObserver')
    e.close()

    # 5) vigilante: si el arranque nunca termina, a los 6 s sale el aviso
    broken = html.replace('window.__booted=true;', '', 1)
    assert broken != html
    open('/tmp/index_nobooted.html', 'w', encoding='utf-8').write(broken)
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 390, 'height': 664}).new_page()
    pg.goto('file:///tmp/index_nobooted.html'); pg.wait_for_timeout(2000)
    ok(pg.evaluate("document.querySelectorAll('[role=alert]').length") == 0, 'el vigilante no salta antes de tiempo')
    pg.wait_for_timeout(5000)
    t = pg.evaluate("(document.querySelector('[role=alert]')||{}).textContent||''")
    ok('no terminó de arrancar' in t, 'el vigilante avisa si el arranque no termina: %r' % t[:70])
    b.close()

print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
