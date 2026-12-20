import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)

    # plano de ejemplo del machote (3 tomas, 2 luces, 2 interruptores, 1 tablero)
    ej = api("window.__plano.facilEjemplo()")
    r = api("t=>window.__plano.facil(t)", ej)
    api("t=>window.__plano.load(t)", r['plano'])
    pg.wait_for_timeout(200)

    # ---- 1) la pestaña Precios existe y arranca vacía
    pg.click('#tabList'); pg.wait_for_timeout(200)
    ok('la Lista tiene los cinco botones Materiales, Precios, Cargas, Medidas y Unifilar', [b.inner_text() for b in pg.query_selector_all('#listSeg button')] == ['Materiales', 'Precios', 'Cargas', 'Medidas', 'Unifilar'])
    pg.click('#segPre'); pg.wait_for_timeout(250)
    ok('la pestaña Precios se ve y la de Materiales se oculta', pg.is_visible('#prPage') and not pg.is_visible('#listPage') and 'on' in (pg.get_attribute('#segPre', 'class') or ''))
    txt = pg.inner_text('#prPage')
    ok('trae el título, la moneda y el lugar donde cotizas', 'Precios' in txt and 'de referencia' in txt and pg.is_visible('#prPage input[aria-label="Moneda"]') and pg.is_visible('#prPage input[aria-label="Lugar donde cotizas"]'), txt[:60])
    filas = pg.query_selector_all('#prPage .prrow')
    ok('hay una fila con precio por cada material (salidas, cajas, placas, tubo, cable, tablero…)', len(filas) >= 12, len(filas))
    ok('los circuitos del tablero no llevan precio', not pg.query_selector('#prPage [data-k^="cir"]'))
    ok('la moneda por defecto es Q', pg.input_value('#prPage input[aria-label="Moneda"]') == 'Q')
    ok('sin precios todavía no hay total', 'Escribe el precio' in pg.inner_text('#prPage .prtot'), pg.inner_text('#prPage .prtot')[:50])
    e.shot('precios_vacio')

    # ---- 2) cotizar en un lugar
    def lugar(t):
        pg.fill('#prPage input[aria-label="Lugar donde cotizas"]', t)
        pg.dispatch_event('#prPage input[aria-label="Lugar donde cotizas"]', 'change'); pg.wait_for_timeout(120)
    def precio(k, v):
        sel = '#prPage input[data-k="%s"]' % k
        pg.fill(sel, v); pg.dispatch_event(sel, 'change'); pg.wait_for_timeout(80)
    lugar('Ferretería Norte')
    precio('t120', '18.50'); precio('luz', '45'); precio('sw', '12'); precio('tubo', '22'); precio('c12', '3,5')
    PRs = api("window.__plano.precios()")
    ok('se guarda precio, lugar y fecha', PRs['it']['t120'][0]['p'] == 18.5 and PRs['it']['t120'][0]['l'] == 'Ferretería Norte' and re.match(r'^\d{4}-\d\d-\d\d$', PRs['it']['t120'][0]['f']), PRs['it'].get('t120'))
    ok('la coma decimal se entiende (3,5)', PRs['it']['c12'][0]['p'] == 3.5)
    ok('queda guardado en el aparato (localStorage)', api("()=>Object.keys(localStorage).filter(k=>/-precios$/.test(k)).length") == 1)
    ok('el lugar actual también se recuerda', PRs['lug'] == 'Ferretería Norte')
    po = pg.inner_text('#prPage .prrow[data-k="t120"]')
    ok('la fila enseña el subtotal (cantidad por precio)', '= Q 55.50' in po, po.replace('\n', ' | '))
    tot = pg.inner_text('#prPage .prtot')
    T = api("window.__plano.prTotales()")
    ok('el total suma lo cotizado y dice cuántos faltan', 'Total de referencia: Q' in tot and 'faltan' in tot and T['n'] == 5 and T['faltan'] > 0, (T['n'], T['faltan'], tot[:80]))
    # cuenta a mano con las cantidades de la Lista: tomas, luces, interruptores, tubo y cable #12
    F = api("window.__plano.prFilas()")
    qty = {f['k']: f['q'] for f in F}
    exp = 18.5 * qty['t120'] + 45 * qty['luz'] + 12 * qty['sw'] + 22 * qty['tubo'] + 3.5 * qty['c12']
    ok('el total coincide con cantidad × precio', abs(T['mejor'] - exp) < 0.01 and qty['t120'] == 3 and qty['luz'] == 2, (T['mejor'], exp, qty['tubo'], qty['c12']))
    e.shot('precios_un_lugar')

    # ---- 3) un segundo lugar para comparar
    lugar('Epa')
    ok('al cambiar de lugar los campos quedan vacíos para cotizar ahí', pg.input_value('#prPage input[data-k="t120"]') == '')
    ok('y se ve lo que cuesta en el otro lugar', 'Ferretería Norte Q 18.50' in pg.inner_text('#prPage .prrow[data-k="t120"]'))
    precio('t120', '17'); precio('luz', '49'); precio('sw', '11')
    T = api("window.__plano.prTotales()")
    nombres = [x['l'] for x in T['lugares']]
    ok('el total por lugar compara las dos tiendas', sorted(nombres) == ['Epa', 'Ferretería Norte'], nombres)
    ok('cada lugar dice cuántos materiales le faltan', all(x['faltan'] >= 0 for x in T['lugares']) and any(x['faltan'] > 0 for x in T['lugares']))
    exp2 = 17 * qty['t120'] + 45 * qty['luz'] + 11 * qty['sw'] + 22 * qty['tubo'] + 3.5 * qty['c12']
    ok('el total de referencia toma lo más barato de cada material', abs(T['mejor'] - exp2) < 0.01, (T['mejor'], exp2))
    ok('y el total por lugar enseña lo que cuesta todo en cada uno', 'Todo en Epa' in pg.inner_text('#prPage .prtot') and 'Todo en Ferretería Norte' in pg.inner_text('#prPage .prtot'), pg.inner_text('#prPage .prtot')[:200].replace('\n', ' | '))
    e.shot('precios_dos_lugares')
    # volver al primer lugar: se ven sus precios otra vez
    lugar('ferretería norte')
    ok('el lugar se reconoce sin importar mayúsculas y conserva cómo lo escribiste primero', pg.input_value('#prPage input[data-k="t120"]') == '18.5' and pg.input_value('#prPage input[aria-label="Lugar donde cotizas"]') == 'Ferretería Norte', pg.input_value('#prPage input[aria-label="Lugar donde cotizas"]'))
    # quitar un precio
    precio('luz', '')
    ok('vaciar el campo quita el precio de ese lugar', all(q['l'] != 'Ferretería Norte' for q in api("window.__plano.precios()")['it'].get('luz', [])))

    # ---- 4) la Lista de materiales muestra el precio y el total
    pg.click('#segMat'); pg.wait_for_timeout(250)
    fila = pg.inner_text('#bom .row[data-k="t120"]')
    ok('la fila con precio lo enseña, con lugar y subtotal', 'Q 17.00' in fila and 'Epa' in fila and 'Q 51.00' in fila, fila.replace('\n', ' | '))
    ok('la fila sin precio queda igual', 'Q ' not in pg.inner_text('#bom .row[data-k="plS"]'))
    ok('al pie hay el total de referencia y el aviso de confirmar', 'Total de referencia: Q' in pg.inner_text('#bom') and 'confirma en la tienda' in pg.inner_text('#bom'))
    pg.click('#bom .row[data-k="t120"] .pr'); pg.wait_for_timeout(500)
    ok('tocar el precio lleva a la pestaña Precios, a esa fila', pg.is_visible('#prPage') and pg.evaluate("document.activeElement&&document.activeElement.getAttribute('data-k')") == 't120')
    ok('y no marca ni desmarca la casilla de la fila', json.loads(api("window.__plano.state()"))['ticks'] == {})

    # ---- 5) otros materiales (D) también llevan precio
    pg.click('#segMat'); pg.wait_for_timeout(150)
    pg.fill('#bom input[aria-label="Nuevo material"]', 'Cinta aislante 3M'); pg.click('#bom .add'); pg.wait_for_timeout(250)
    pg.click('#segPre'); pg.wait_for_timeout(250)
    ok('el material que agregas a mano aparece en Precios', pg.query_selector('#prPage .prrow[data-k="x:cinta aislante 3m"]') is not None)
    precio('x:cinta aislante 3m', '15')
    ok('y su precio se guarda por nombre, para otros planos', api("window.__plano.precios()")['it']['x:cinta aislante 3m'][0]['p'] == 15)

    # ---- 6) PDF: los precios solo salen si lo pides
    ck = pg.query_selector('#prPage .prpdf input')
    ok('el interruptor «Poner los precios en el PDF» arranca apagado', ck is not None and not ck.is_checked())

    # ---- 7) la copia del plano lleva los precios y los junta al abrir en otro aparato
    env = json.loads(api("window.__plano.planEnvelope()"))
    ok('la copia del plano trae los precios', env.get('precios') and env['precios']['it']['t120'], list((env.get('precios') or {}).get('it', {}).keys())[:4])
    # aparato nuevo: sin precios
    e2 = Ed(p, mobile=True).open(700); pg2 = e2.pg
    ok('un aparato nuevo no tiene precios', pg2.evaluate("Object.keys(window.__plano.precios().it).length") == 0)
    pg2.click('#bMenu'); pg2.click('#menu button:has-text("Copia del plano")')
    pg2.fill('#dlg textarea.sm:not([readonly])', json.dumps(env)); pg2.click('#dlg .bt:has-text("Abrir copia")'); pg2.wait_for_timeout(300)
    P2 = pg2.evaluate("window.__plano.precios()")
    ok('al abrir la copia, los precios pasan al otro aparato', P2['it']['t120'] and len(P2['it']['t120']) == 2 and P2['mon'] == 'Q', {k: len(v) for k, v in P2['it'].items()})
    pg2.click('#tabList'); pg2.click('#segMat'); pg2.wait_for_timeout(250)
    ok('y se ven en su Lista', 'Q 17.00' in pg2.inner_text('#bom .row[data-k="t120"]'))
    # abrir otra vez no duplica ni pisa precios más nuevos
    n = pg2.evaluate("window.__plano.prMerge(%s)" % json.dumps(env['precios']))
    ok('abrir la misma copia otra vez no cambia nada', n == 0, n)
    nuevo = json.loads(json.dumps(env['precios'])); nuevo['it']['t120'][0]['p'] = 99; nuevo['it']['t120'][0]['f'] = '2099-01-01'
    n = pg2.evaluate("window.__plano.prMerge(%s)" % json.dumps(nuevo))
    ok('un precio con fecha más nueva reemplaza al viejo del mismo lugar', n == 1 and any(q['p'] == 99 for q in pg2.evaluate("window.__plano.precios()")['it']['t120']), n)
    basura = {'mon': 5, 'it': {'a': 'x', 't120': [{'p': 'mucho', 'l': 3}, None, {'p': -4}], 'b': [{'p': 1e12}]}}
    n = pg2.evaluate("window.__plano.prMerge(%s)" % json.dumps(basura))
    ok('datos raros en una copia no rompen nada', n == 0 and not e2.errs, (n, e2.errs[:2]))
    e2.close()

    # ---- 8) PDF con precios (vista de impresión de escritorio)
    api("document.querySelector('#segPre').click()")
    pg.wait_for_timeout(150)
    pg.click('#prPage .prpdf input'); pg.wait_for_timeout(150)
    ok('al activarlo se guarda', api("window.__plano.precios().pdf") == 1)
    pages = api("window.__plano.listPrecios()")
    ok('con el interruptor, las filas con precio lo llevan en el PDF', sum(pages) >= 4, pages)
    api("window.__plano.prPdf(0)")
    pages0 = api("window.__plano.listPrecios()")
    ok('sin el interruptor, el PDF no lleva precios', sum(pages0) == 0, pages0)
    api("window.__plano.prPdf(1)")
    last = api("window.__plano.listTotales()")
    ok('el PDF cierra con el total de referencia', any('Total de referencia' in s for s in last), last)
    # dibuja la hoja sin errores
    ok('la hoja de la lista se dibuja con precios', api("window.__plano.listHoja()") > 20)

    # ---- 9) moneda y robustez
    pg.click('#segPre'); pg.wait_for_timeout(200)
    pg.fill('#prPage input[aria-label="Moneda"]', 'L'); pg.dispatch_event('#prPage input[aria-label="Moneda"]', 'change'); pg.wait_for_timeout(150)
    ok('cambiar la moneda cambia los totales', 'L ' in pg.inner_text('#prPage .prtot'), pg.inner_text('#prPage .prtot')[:40])
    precio('t120', 'abc')
    ok('un precio que no es número quita ese precio sin romper', all(q['l'] != 'Ferretería Norte' for q in api("window.__plano.precios()")['it'].get('t120', [])), api("window.__plano.precios()")['it'].get('t120'))
    precio('t120', '1234567.891')
    ok('los números grandes llevan separador de miles y 2 decimales', api("window.__plano.prMoneda(1234567.891)") == 'L 1,234,567.89' and api("window.__plano.prMoneda(0)") == 'L 0.00' and api("window.__plano.prMoneda(12.5)") == 'L 12.50')
    ok('sin errores de página', errs == [] and not e.errs, (errs[:2], e.errs[:2]))
    e.close()
