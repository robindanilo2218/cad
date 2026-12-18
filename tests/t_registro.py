import sys, json, os, re, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, tol=0.02): return a is not None and abs(a - b) <= tol

def mini(syms, ppm=30, par=None, pw=None):
    """un plano mínimo: solo piezas (px) y la escala; el tablero siempre es s1"""
    pl = {'v': 1, 'seq': 1000, 'ppm': ppm, 'nodes': {}, 'walls': [], 'wins': [], 'syms': syms, 'txts': [], 'dims': [],
          'extras': [], 'ticks': {}, 'par': dict({'m': 6, 'mar': 10}, **(par or {})), 'listNotes': ''}
    if pw: pl['pw'] = pw
    return pl
def S(i, t, mx, my, ppm=30): return {'id': 's%d' % i, 't': t, 'x': round(mx * ppm, 1), 'y': round(my * ppm, 1)}

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
    regs = lambda: api("window.__plano.regs()")
    def lista(): return api("window.__plano.listaTexto()")
    def toma(R):
        c = [c for c in R['cs'] if c['kind'] == 'toma']
        return c[0] if c else None

    # el tablero en (2, 2) m y una toma a 25 m en línea recta: el tubo mide 25 + 2,2 + 1,1 = 28,3 m → un registro en el tramo
    TAB = S(1, 'tab', 2, 2); FAR = S(2, 't120', 27, 2)

    # ---------- 1) sin luz cerca: una caja de registro nueva
    load(mini([TAB, FAR]))
    R = regs(); c = toma(R)
    ok('de entrada se calculan registros cada 15 m', R['rg'] == 15, R['rg'])
    ok('un tramo de 28 m necesita 1 registro y no hay luces: es una caja nueva', R['nuevos'] == 1 and R['luz'] == {} and len(c['reg']) == 1 and c['reg'][0]['luz'] == '', (R['nuevos'], c['reg']))
    T = c['m'] + c['drops'] + c['pd']
    r0 = c['reg'][0]
    ok('cae en la mitad del tubo: a ~13 m del tablero y sobre la línea del tubo', near((r0['px'] - 60) / 30, T / 2 - c['pd'], .05) and near(r0['py'], 60, .5), (r0, T))
    ok('el tubo del circuito no cambia (la caja nueva no suma tubo)', near(c['tubo'], T, .01), (c['tubo'], T))
    L = lista()
    ok('la Lista suma «Caja de registro octagonal 4" con tapa ciega» (1)', re.search(r'• 1 · Caja de registro octagonal 4" con tapa ciega \(tramos de tubo largos\)', L) is not None, [l for l in L.split('\n') if 'egistro' in l])

    # ---------- 2) una luz de techo que pasa cerca: su caja sirve de registro
    LUZ = S(3, 'luz', 15, 2.5)       # a 0,5 m del tubo y a ~14 m del tablero: dentro de lo que aguantan los dos pedazos
    load(mini([TAB, FAR, LUZ]))
    R = regs(); c = toma(R)
    ok('con una luz a 0,5 m del tubo ya no hace falta caja nueva: la caja de la luz es el registro', R['nuevos'] == 0 and list(R['luz']) == ['s3'] and c['reg'][0]['luz'] == 's3', (R['nuevos'], R['luz'], c['reg']))
    ok('el registro dice qué luz es (L1…) y a cuántos metros pasa', re.match(r'L\d', R['luz']['s3']['ref']) and near(c['reg'][0]['d'], .5, .01), (R['luz'], c['reg'][0]))
    T = c['m'] + c['drops'] + c['pd']
    ok('el tubo suma el desvío de ida y vuelta a la luz (2 × 0,5 m)', near(c['tubo'], T + 1.0, .01), (c['tubo'], T))
    L = lista()
    ok('la Lista ya no trae caja de registro nueva', 'Caja de registro octagonal' not in L, [l for l in L.split('\n') if 'egistro' in l])
    ok('y las cajas octagonales dicen qué luz sirve de registro (con caja honda)', re.search(r'Caja octagonal 4".*sirven de registro: L\d \(usa caja honda\)', L, re.S) is not None, [l for l in L.split('\n') if 'octagonal' in l])
    api("window.__plano.openRec()"); pg.wait_for_timeout(250)
    t = pg.inner_text('#dlg')
    ok('el Recorrido lo resume: un registro en la caja de la luz', 'Registros (tramos de más de 15 m): 1 en la caja de la luz L1' in t, t[t.find('Registros') - 20:t.find('Registros') + 140])
    ok('y trae el campo «Registro cada» con 15', pg.locator('#dlg input[aria-label^="Registro cada"]').count() == 1 and pg.locator('#dlg input[aria-label^="Registro cada"]').input_value() == '15')
    pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---------- 3) una luz que no sirve: lejos del tubo, o en un punto donde un pedazo pasaría de 15 m
    load(mini([TAB, FAR, S(3, 'luz', 15, 5.5)]))      # a 3,5 m del tubo
    R = regs()
    ok('una luz a 3,5 m del tubo no sirve (pasa cerca = 1,5 m o menos): la toma lleva caja nueva', toma(R)['reg'][0]['luz'] == '' and 's3' not in R['luz'], (toma(R)['reg'], R['luz']))
    load(mini([TAB, FAR, S(3, 'luz', 6, 2.3)]))       # cerca del tubo pero a 5 m del tablero: el otro pedazo pasaría de 15 m
    R = regs()
    ok('una luz cerca del tubo pero muy atrás tampoco: el otro pedazo pasaría de 15 m', R['nuevos'] == 1 and R['luz'] == {}, (R['nuevos'], R['luz']))
    load(mini([TAB, FAR, S(3, 'apl', 15, 2.5)]))
    R = regs()
    ok('una luz de pared (aplique) no sirve de registro: solo las luces de techo', toma(R)['reg'][0]['luz'] == '' and R['luz'] == {}, (toma(R)['reg'], R['luz']))
    # la luz apagada (tachada) no cuenta
    pl = mini([TAB, FAR, S(3, 'luz', 15, 2.5)]); pl['syms'][2]['on'] = 0
    load(pl)
    R = regs()
    ok('una luz tachada tampoco sirve', toma(R)['reg'][0]['luz'] == '' and R['luz'] == {}, (toma(R)['reg'], R['luz']))

    # ---------- 4) un tramo corto no lleva registro
    load(mini([TAB, S(2, 't120', 10, 2)]))
    R = regs()
    ok('un tubo de 8 m + bajadas (menos de 15 m) no lleva registro', R['nuevos'] == 0 and R['luz'] == {} and toma(R)['reg'] == [], (R['nuevos'], toma(R)['reg']))
    api("window.__plano.openRec()"); pg.wait_for_timeout(250)
    ok('y el Recorrido dice que ningún tramo pasa de 15 m', 'Registros: ningún tramo de tubo pasa de 15 m.' in pg.inner_text('#dlg'))
    pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(150)

    # ---------- 5) varios registros en un tubo muy largo (54 m a escala 15 px/m): 3 en total, uno en una luz que pasa cerca
    ppm = 15
    TAB5 = S(1, 'tab', 2, 2, ppm); FAR5 = S(2, 't120', 56, 2, ppm)
    load(mini([TAB5, FAR5], ppm=ppm))
    R = regs(); c = toma(R)
    ok('un tubo de ~57 m necesita 3 registros (uno cada ~14 m)', R['nuevos'] == 3 and len(c['reg']) == 3, (R['nuevos'], len(c['reg'])))
    xs = sorted(r['px'] for r in c['reg'])
    gaps = [xs[0] - 2 * ppm] + [b - a for a, b in zip(xs, xs[1:])] + [56 * ppm - xs[-1]]
    ok('y los pedazos que quedan no pasan de 15 m', all(g / ppm <= 15 + .01 for g in gaps), [round(g / ppm, 1) for g in gaps])
    T = c['m'] + c['drops'] + c['pd']; gap = T / 4
    ux = 2 + (gap * 2 - c['pd'])                      # donde cae el segundo registro (m)
    load(mini([TAB5, FAR5, S(3, 'luz', ux, 2.5, ppm)], ppm=ppm))
    R = regs(); c = toma(R)
    ok('con una luz junto al punto del segundo registro: en la toma, 2 cajas nuevas y 1 en la luz', sum(1 for r in c['reg'] if r['luz'] == '') == 2 and [r['luz'] for r in c['reg']].count('s3') == 1 and len(c['reg']) == 3, c['reg'])
    ok('la luz es la que queda en medio de los otros dos registros', [r['luz'] for r in sorted(c['reg'], key=lambda r: r['px'])] == ['', 's3', ''], [r['luz'] for r in c['reg']])

    # ---------- 6) «Registro cada»: 0 los apaga, otro número los mueve, y se guarda en el plano
    load(mini([TAB, FAR, LUZ]))
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segMat'); pg.wait_for_timeout(300)
    inp = pg.locator('#bom input[aria-label="Registro cada"]')
    ok('la Lista (sección B) trae «Registro cada» con 15', inp.count() == 1 and inp.input_value() == '15')
    pg.locator('#bom .par').first.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
    e.shot('registro_lista')
    inp.fill('40'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('con 40 m el tubo de 28 m ya no necesita registro y se guarda rg = 40', regs()['nuevos'] == 0 and regs()['luz'] == {} and e.S()['par'].get('rg') == 40, (regs()['rg'], e.S()['par'].get('rg')))
    inp = pg.locator('#bom input[aria-label="Registro cada"]')
    inp.fill('abc'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('un texto no vale: el campo vuelve a 40', pg.locator('#bom input[aria-label="Registro cada"]').input_value() == '40' and e.S()['par'].get('rg') == 40)
    inp = pg.locator('#bom input[aria-label="Registro cada"]')
    inp.fill('1'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('menos de 3 m tampoco (no tiene sentido)', pg.locator('#bom input[aria-label="Registro cada"]').input_value() == '40' and e.S()['par'].get('rg') == 40)
    inp = pg.locator('#bom input[aria-label="Registro cada"]')
    inp.fill('0'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    R = regs()
    ok('0 = no calcular registros: ninguno y el tubo sin desvío', R['rg'] == 0 and R['nuevos'] == 0 and R['luz'] == {} and toma(R)['reg'] == [] and e.S()['par'].get('rg') == 0, (R['rg'], e.S()['par'].get('rg')))
    ok('y la Lista ya no trae filas de registro', 'Caja de registro octagonal' not in lista() and 'sirven de registro' not in lista())
    inp = pg.locator('#bom input[aria-label="Registro cada"]')
    inp.fill('15'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('volver a 15 es lo normal: ya no se guarda y vuelve el registro de la luz', 'rg' not in e.S()['par'] and list(regs()['luz']) == ['s3'], (e.S()['par'], regs()['luz']))

    # ---------- 7) el plano guardado: valores raros se limpian al abrir
    for raro, esp in ((99999, None), (-5, None), (1, None), ('x', None), (0, 0), (20, 20), (15, None)):
        load(mini([TAB, FAR], par={'rg': raro}))
        ok('al abrir un plano con rg = %r queda %r' % (raro, esp), e.S()['par'].get('rg') == esp, e.S()['par'].get('rg'))

    # ---------- 8) largo de cada tubo: 2 m de entrada, se cambia en la Lista
    load(mini([TAB, FAR]))
    R = regs(); c = toma(R)
    pl = e.S()
    ok('de entrada cada tubo mide 2 m y no se guarda nada', 'tl' not in pl['par'])
    L = lista()
    m1 = re.search(r'• ~(\d+) · Tubo conduit PVC ½" x 2 m', L)
    mar = 1 + pl['par']['mar'] / 100
    ok('la Lista cuenta piezas de 2 m: ceil(metros × margen ÷ 2)', m1 is not None and int(m1.group(1)) == math.ceil(c['tubo'] * mar / 2 - 1e-9), (m1 and m1.group(0), c['tubo'] * mar / 2))
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segMat'); pg.wait_for_timeout(300)
    tl = pg.locator('#bom input[aria-label="Largo de cada tubo"]')
    ok('la Lista (sección B) trae «Largo de cada tubo» con 2', tl.count() == 1 and tl.input_value() == '2')
    tl.fill('3'); tl.dispatch_event('change'); pg.wait_for_timeout(300)
    L = lista()
    m3 = re.search(r'• ~(\d+) · Tubo conduit PVC ½" x 3 m', L)
    ok('con 3 m: piezas de 3 m, cambian la cuenta y el nombre, y se guarda tl = 3', m3 is not None and int(m3.group(1)) == math.ceil(c['tubo'] * mar / 3 - 1e-9) and e.S()['par'].get('tl') == 3 and 'x 2 m' not in L, (m3 and m3.group(0), e.S()['par'].get('tl')))
    tl = pg.locator('#bom input[aria-label="Largo de cada tubo"]')
    tl.fill('2,5'); tl.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('«2,5» (con coma) vale: piezas de 2,5 m', 'x 2,5 m' in lista() and e.S()['par'].get('tl') == 2.5, (e.S()['par'].get('tl'), [l for l in lista().split('\n') if 'Tubo conduit' in l][:1]))
    for malo in ('0', '13', 'abc', '-2'):
        tl = pg.locator('#bom input[aria-label="Largo de cada tubo"]')
        tl.fill(malo); tl.dispatch_event('change'); pg.wait_for_timeout(250)
        ok('«%s» no vale: se queda en 2,5' % malo, pg.locator('#bom input[aria-label="Largo de cada tubo"]').input_value() == '2,5' and e.S()['par'].get('tl') == 2.5, (malo, e.S()['par'].get('tl')))
    tl = pg.locator('#bom input[aria-label="Largo de cada tubo"]')
    tl.fill('2'); tl.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('volver a 2 es lo normal: ya no se guarda', 'tl' not in e.S()['par'] and 'x 2 m' in lista())
    for raro, esp in ((99, None), (0, None), (-1, None), ('x', None), (3, 3), (2.555, 2.56), (2, None)):
        load(mini([TAB, FAR], par={'tl': raro}))
        ok('al abrir un plano con tl = %r queda %r' % (raro, esp), e.S()['par'].get('tl') == esp, e.S()['par'].get('tl'))
    pg.click('#tabList'); pg.wait_for_timeout(100)

    # ---------- 9) también el tubo del medidor al tablero y el de la granja
    pl = mini([TAB, FAR, {'id': 's4', 't': 'med', 'x': round(2 * 30 - 6 * 30 / 1, 1) if False else 60, 'y': 120}], par={'tl': 3})
    load(pl)
    rows = api("window.__plano.acoBom()")
    ok('el tubo del medidor al tablero sigue el largo elegido (3 m)', rows and any('x 3 m (del medidor al tablero)' in r['d'] for r in rows), [r['d'] for r in rows])
    pl['par']['tl'] = 2; load(pl); rows = api("window.__plano.acoBom()")
    Lb = [r for r in rows if r['k'].startswith('acotubo')]
    ok('con 2 m dice «x 2 m» y cuenta piezas de 2 m', Lb and 'x 2 m (del medidor al tablero)' in Lb[0]['d'] and int(re.search(r'~(\d+)', Lb[0]['q']).group(1)) >= 1, Lb)

    # ---------- 10) los planos nuevos heredan el largo de tubo y los registros
    load(mini([TAB, FAR], par={'tl': 3, 'rg': 20}))
    api("window.__plano.blank()")
    pg.wait_for_timeout(400)
    ok('un plano en blanco nuevo conserva tl = 3 y rg = 20', e.S()['par'].get('tl') == 3 and e.S()['par'].get('rg') == 20, e.S()['par'])

    # ---------- 11) se ve en el plano
    load(mini([TAB, FAR, LUZ], par={'rv': 1}))
    e.shot('registro_luz')
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    print('FAIL=%d' % len(fails))
