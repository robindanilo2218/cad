import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
FALLAS = 0
def ok(name, cond, extra=''):
    global FALLAS
    if not cond: FALLAS += 1
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True, tienda=True).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    r = api("t=>window.__plano.facil(t)", api("window.__plano.facilEjemplo()"))
    pl = r['plano'] if isinstance(r['plano'], dict) else json.loads(r['plano'])
    pl.setdefault('par', {})['tl'] = 2          # piezas de 2 m para probar la proporción y «Contar tubos de 3 m» (lo normal es 3)
    api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(200)
    of = lambda k: api("k=>window.__plano.prOfertas(k)", k)
    PR = lambda: api("window.__plano.precios()")

    # ---- 1) sin escribir nada ya hay precios de tienda
    for k, n in (('t120', 3), ('luz', 3), ('sw', 3), ('c12', 3), ('c14', 3), ('cc', 3)):
        o = of(k)
        ok('%s trae precio de al menos %d tiendas' % (k, n), o and len(o['o']) >= n and all(x['p'] > 0 for x in o['o']), o and [(x['l'], x['p']) for x in o['o']])
    T = api("window.__plano.prTotales()")
    ok('el total sale solo, con lo más barato de cada cosa', T['mejor'] > 0 and T['n'] >= 8, (T['n'], T['faltan'], round(T['mejor'], 2)))
    o = of('t120')
    ok('sin elegir nada usa el más barato', abs(o['p'] - min(x['p'] for x in o['o'])) < .001, (o['usa'], o['p']))
    # tubo: la tienda vende 3 m y la lista cuenta 2 m
    o = of('tubo')
    ce = [x for x in o['o'] if x['l'] == 'CELASA'][0]
    ok('el tubo va en proporción al largo que cuentas (2 de 3 m)', abs(ce['p'] - round(9.36 * 2 / 3, 2)) < .001, ce)
    # el tablero: panel + un flipón por circuito, a mano
    o = of('cc')
    epa = [x for x in o['o'] if x['l'] == 'EPA']
    m = re.match(r'1 tablero de 16 espacios \+ (\d+) flipones?', epa[0]['n']) if epa else None
    ok('el renglón del tablero dice qué incluye', bool(m), epa[0]['n'] if epa else o['o'])

    # ---- 2) la pestaña Precios
    pg.click('#tabList'); pg.wait_for_timeout(150); pg.click('#segPre'); pg.wait_for_timeout(250)
    txt = pg.inner_text('#prPage')
    ok('dice de qué tiendas son y de qué fecha', 'CELASA, EPA, Cemaco y Novex' in txt and '29/12/2026' in txt)
    ok('hay botones de proveedor', pg.locator('#prPage .prchips.prov button').count() >= 5, pg.locator('#prPage .prchips.prov button').all_inner_texts())
    ok('cada fila trae un botón por tienda', pg.locator('#prPage .prrow[data-k="t120"] .prchips button').count() >= 3, pg.locator('#prPage .prrow[data-k="t120"] .prchips button').all_inner_texts())
    ok('el puntito marca la que se usa', pg.locator('#prPage .prrow[data-k="t120"] .prchips button.on').count() == 1)
    ok('y se ve qué producto es', 'Tomacorriente' in pg.inner_text('#prPage .prrow[data-k="t120"] .np'), pg.inner_text('#prPage .prrow[data-k="t120"] .np'))
    ancho = api("()=>[document.querySelector('#prPage').scrollWidth,document.querySelector('#prPage').clientWidth]")
    ok('en el teléfono nada se sale por el lado', ancho[0] <= ancho[1] + 1, ancho)
    e.shot('prov_1')

    # ---- 3) elegir proveedor
    pg.click('#prPage .prchips.prov button[data-prov="EPA"]'); pg.wait_for_timeout(200)
    ok('proveedor EPA: cada fila que EPA tiene usa EPA', all(of(k)['usa'] == 'EPA' for k in ('t120', 'luz', 'sw', 'c12', 'c14', 'cc', 'tubo')), [of(k)['usa'] for k in ('t120', 'luz', 'sw', 'c12', 'c14', 'cc', 'tubo')])
    T2 = api("window.__plano.prTotales()")
    ok('el total cambia y lo explica', T2['mejor'] >= T['mejor'] and 'Todo de EPA' in pg.inner_text('#prPage .prtot'), pg.inner_text('#prPage .prtot').split('\n')[:2])
    pg.click('#prPage .prrow[data-k="t120"] .prchips button[data-l="CELASA"]'); pg.wait_for_timeout(150)
    ok('en una fila puedes elegir otra tienda', of('t120')['usa'] == 'CELASA' and of('luz')['usa'] == 'EPA', PR()['sel'])
    pg.click('#prPage .prrow[data-k="t120"] .prchips button[data-l="CELASA"]'); pg.wait_for_timeout(150)
    ok('tocarla otra vez la suelta', of('t120')['usa'] == 'EPA' and PR()['sel'] == {}, PR()['sel'])
    pg.click('#prPage .prchips.prov button[data-prov=""]'); pg.wait_for_timeout(200)
    ok('«Lo más barato» vuelve al principio', abs(api("window.__plano.prTotales()")['mejor'] - T['mejor']) < .001 and PR()['prov'] == '')

    # ---- 4) lo que escribes le gana a la tienda
    lug = '#prPage input[aria-label="Lugar donde cotizas"]'
    pg.fill(lug, 'epa'); pg.dispatch_event(lug, 'change'); pg.wait_for_timeout(120)
    inp = '#prPage input[data-k="t120"]'
    pg.fill(inp, '5'); pg.dispatch_event(inp, 'change'); pg.wait_for_timeout(150)
    o = of('t120')
    ok('mi precio de EPA reemplaza al del catálogo (no sale dos veces)', sorted(x['l'].lower() for x in o['o']).count('epa') == 1 and o['p'] == 5 and o['usa'].lower() == 'epa', o)

    # ---- 5) la Lista, el envío y la cotización llevan los precios
    pg.click('#segMat'); pg.wait_for_timeout(250)
    lista = pg.inner_text('#listPage')
    ok('la Lista muestra precio por renglón y el total', 'Total de referencia: Q' in lista and 'CELASA' in lista and lista.count('Q ') >= 8, lista.count('Q '))
    e.shot('prov_2')
    q = api("window.__plano.cot?window.__plano.cot():null")
    if q:
        ok('la cotización ya sale con materiales con precio', q['sMat'] > 0 and q['sin'] <= 4, (q['sMat'], q['sin']))

    # ---- 6) apagar, otra moneda
    pg.click('#segPre'); pg.wait_for_timeout(200)
    pg.click('#prPage button.prsw:has-text("Precios de tienda")'); pg.wait_for_timeout(200)
    ok('apagado: solo lo que escribiste', len(of('luz')['o']) == 0 and len(of('t120')['o']) == 1 and pg.locator('#prPage .prrow[data-k="luz"] .prchips button').count() == 0, of('t120'))
    pg.click('#prPage button.prsw:has-text("Precios de tienda")'); pg.wait_for_timeout(200)
    mon = '#prPage input[aria-label="Moneda"]'
    pg.fill(mon, 'L'); pg.dispatch_event(mon, 'change'); pg.wait_for_timeout(200)
    ok('en otra moneda no mete quetzales', len(of('luz')['o']) == 0)
    pg.fill(mon, 'Q'); pg.dispatch_event(mon, 'change'); pg.wait_for_timeout(200)

    # ---- 7) tubos de 3 m
    pg.click('#tabPlano') if pg.locator('#tabPlano').count() else None; pg.wait_for_timeout(100)
    pg.click('#tabList'); pg.wait_for_timeout(150); pg.click('#segPre'); pg.wait_for_timeout(200)
    b = pg.locator('#prPage button:has-text("Contar tubos de 3 m")')
    ok('ofrece contar tubos de 3 m', b.count() == 1)
    if b.count():
        b.click(); pg.wait_for_timeout(250)
        ce = [x for x in of('tubo')['o'] if x['l'] == 'CELASA'][0]
        ok('con tubos de 3 m el precio es el de la tienda', abs(ce['p'] - 9.36) < .001 and e.S()['par']['tl'] == 3 and pg.locator('#prPage button:has-text("Contar tubos de 3 m")').count() == 0, ce)

    # ---- 8) un catálogo tuyo con «para» manda
    api("""()=>{var C=window.__plano.catApi,r=C.parse(JSON.stringify({catalogo:1,tienda:'CELASA',moneda:'Q',fecha:'2026-12-30',items:[{nombre:'Toma de prueba',precio:4,para:'t120'}]}),'x.json');return C.put(r.cat)}""")
    ce = [x for x in of('t120')['o'] if x['l'] == 'CELASA'][0]
    ok('tu catálogo con «para» le gana al de la app', ce['p'] == 4 and ce['n'] == 'Toma de prueba', ce)
    ok('y «para» se conserva al guardarlo y exportarlo', '"para": "t120"' in api("window.__plano.catApi.json('celasa')"))
    pg.wait_for_timeout(1200); pg.reload(); pg.wait_for_function("window.__booted===true"); pg.wait_for_timeout(300)   # con file:// Chromium tarda en guardar
    ce = [x for x in of('t120')['o'] if x['l'] == 'CELASA'][0]
    ok('y sigue después de recargar', ce['p'] == 4, ce)
    ok('sin errores en la página', not errs, errs[:3])
    print('FALLAS:', FALLAS)

# ---- mano de obra sugerida en la cotización
with sync_playwright() as p:
    e = Ed(p, mobile=True, tienda=True).open(700)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    r = pg.evaluate("t=>window.__plano.facil(t)", pg.evaluate("window.__plano.facilEjemplo()"))
    pg.evaluate("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(200)
    pg.click('#tabList'); pg.wait_for_timeout(200)
    pg.click('button:has-text("Cotización para el cliente")'); pg.wait_for_timeout(400)
    niv = pg.locator('.cqniv button')
    ok('la cotización sugiere tres niveles de mano de obra con su total', niv.count() == 3 and all('Q ' in x for x in niv.all_inner_texts()), niv.all_inner_texts())
    n = pg.evaluate("window.__plano.cot().n")
    niv.nth(1).click(); pg.wait_for_timeout(250)
    q = pg.evaluate("window.__plano.cot()")
    exp = sum(n.get(k, 0) * v for k, v in {'luz': 150, 'toma': 150, 'int': 150, 'esp': 250, 'dat': 150, 'tab': 1000, 'reg': 250}.items())
    ok('tocar «Medio» llena los precios y la mano de obra sale de los puntos del plano', q['sMO'] == exp and niv.nth(1).get_attribute('aria-pressed') == 'true', (q['sMO'], exp, n))
    ok('los campos muestran lo que se puso', pg.input_value('input[aria-label="Precio por Punto de luz"]') == '150')
    pg.fill('input[aria-label="Precio por Punto de luz"]', '175'); pg.wait_for_timeout(200)
    ok('si cambias uno, ya no marca ningún nivel', pg.locator('.cqniv button.on').count() == 0)
    niv.nth(2).click(); pg.wait_for_timeout(200)
    ok('con precios tuyos pide un segundo toque antes de cambiarlos', pg.input_value('input[aria-label="Precio por Punto de luz"]') == '175')
    niv.nth(2).click(); pg.wait_for_timeout(200)
    ok('y al segundo toque los cambia', pg.input_value('input[aria-label="Precio por Punto de luz"]') == '250')
    q = pg.evaluate("window.__plano.cot()")
    ok('la cotización trae mano de obra y materiales con precio', q['sMO'] > 0 and q['sMat'] > 0 and q['total'] > 0, (q['sMO'], q['sMat'], q['sin'], q['total']))
    pg.locator('.cqniv').scroll_into_view_if_needed(); pg.wait_for_timeout(150)
    e.shot('prov_3')
    ok('sin errores en la cotización', not errs, errs[:3])
    print('FALLAS:', FALLAS)
