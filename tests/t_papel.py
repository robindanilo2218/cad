import sys, json, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    P = lambda: pg.evaluate("window.__plano.paper()")
    a = P()
    ok('por defecto: renglones y margen rojo, como siempre', a['lines'] == 34 and a['margin'] == 1 and a['paths'] == 0 and a['kind'] == '', a)

    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(200)
    ok('Ajustes trae «Papel de la hoja» con los tres botones', pg.locator('#dlg .sec', has_text='Papel de la hoja').count() == 1 and
       all(pg.locator('#dlg .box button', has_text=t).count() >= 1 for t in ('Renglones', 'Cuadros', 'Blanco')))
    pg.locator('#dlg .box button', has_text='Cuadros').first.click(); pg.wait_for_timeout(250)
    a = P()
    ok('Cuadros: una sola trama de líneas, sin renglones ni margen', a['lines'] == 0 and a['margin'] == 0 and a['paths'] == 1 and a['d'] > 500 and a['kind'] == 'c', a)
    ok('queda guardado en el plano', e.S()['par'].get('pp') == 'c')
    ok('el botón elegido se ve marcado', 'on' in (pg.locator('#dlg .box button', has_text='Cuadros').first.get_attribute('class') or ''))
    e.shot('papel_cuadros')
    pg.locator('#dlg .box button', has_text='Blanco').first.click(); pg.wait_for_timeout(250)
    a = P()
    ok('Blanco: sin ninguna línea', a['lines'] == 0 and a['margin'] == 0 and a['paths'] == 0 and a['kind'] == 'b', a)
    ok('y se guarda', e.S()['par'].get('pp') == 'b')
    pg.locator('#dlg .box button', has_text='Renglones').first.click(); pg.wait_for_timeout(250)
    a = P()
    ok('Renglones de nuevo: vuelve a lo de antes y no queda rastro en el plano', a['lines'] == 34 and a['margin'] == 1 and 'pp' not in e.S()['par'], a)

    # en la pantalla de verdad (no solo la función)
    pg.evaluate("window.__plano.paperSet('c')"); pg.wait_for_timeout(250)
    n = pg.evaluate("""()=>{var n=0;document.querySelectorAll('svg path').forEach(function(p){if((p.getAttribute('d')||'').length>500&&p.getAttribute('fill')==='none')n++});return n}""")
    ok('en el lienzo se dibuja la trama de cuadros', n >= 1, n)

    # sale igual en lo que se imprime
    pg.evaluate("window.__plano.buildPrint()")
    html = pg.evaluate("document.getElementById('printRoot').innerHTML")
    ok('la vista de impresión también usa los cuadros', 'M0 30H850' in html and 'x1="80" y1="0" x2="80" y2="1100"' not in html, len(html))
    pg.evaluate("window.__plano.paperSet('b')"); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.buildPrint()")
    html = pg.evaluate("document.getElementById('printRoot').innerHTML")
    ok('y en blanco no lleva ni renglones ni cuadros', len(html) > 100 and 'M0 30H850' not in html and 'x1="80" y1="0" x2="80" y2="1100"' not in html and 'y1="90"' not in html, len(html))
    pg.evaluate("window.__plano.paperSet('')"); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.buildPrint()")
    html = pg.evaluate("document.getElementById('printRoot').innerHTML")
    ok('con renglones lleva los renglones y el margen', 'x1="80" y1="0" x2="80" y2="1100"' in html and 'y1="90"' in html and 'M0 30H850' not in html)

    # datos raros al abrir
    S = e.S(); S['par']['pp'] = 'x'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    ok('un papel que no existe se limpia', 'pp' not in e.S()['par'])
    S = e.S(); S['par']['pp'] = 'c'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    ok('abrir un plano guardado con cuadros los conserva', e.S()['par'].get('pp') == 'c' and P()['kind'] == 'c')

    # cada nivel puede tener el mismo papel (es del plano): al agregar nivel sigue igual
    pg.evaluate("window.__plano.addLevel ? window.__plano.addLevel() : 0")
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
