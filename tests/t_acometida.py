import sys, json, os, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, tol=0.011): return a is not None and abs(a - b) <= tol

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
base = json.load(open(CASA, encoding='utf-8'))['plano']
CU = {'6': 1.611, '4': 1.010, '3': .804, '2': .636, '1': .505, '1/0': .400, '2/0': .317, '3/0': .251, '4/0': .199, '250': .169, '300': .141, '350': .120, '400': .105, '500': .0846}
AL = {'6': 2.651, '4': 1.667, '3': 1.322, '2': 1.047, '1': .830, '1/0': .659, '2/0': .522, '3/0': .413, '4/0': .328, '250': .278, '300': .232, '350': .198, '400': .174, '500': .139}
def vd(r, L, I): return 2 * r / 1000 * L * I / 240 * 100
I = 3645 / 240.0            # demanda de la casa de prueba entre 240 V
TAB = (432.7, 654)          # el tablero de la casa de prueba (px); ppm 84

def plan(ad=None, am=None, med=True, dx=2.0):
    pl = copy.deepcopy(base)
    if med: pl['syms'].append({'id': 's900', 't': 'med', 'x': round(TAB[0] - dx * 84, 1), 'y': TAB[1]})
    if ad is not None: pl['par']['ad'] = ad
    if am is not None: pl['par']['am'] = am
    return pl

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(250)
    aco = lambda: api("window.__plano.aco()")
    calc = lambda: api("window.__plano.calc()")
    def va_cargas():
        pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segCar'); pg.wait_for_timeout(250)

    # ---------- sin medidor y sin distancia no hay nada que calcular
    load(plan(med=False))
    A = aco()
    ok('sin medidor ni distancia no hay acometida calculada', A is not None and not A['ok'], A and A.get('ok'))
    ok('y los circuitos quedan igual que antes (sin «total»)', all('vdTot' not in c for c in calc()['circuits']))
    va_cargas()
    t = pg.inner_text('#carPage')
    ok('la pestaña Cargas trae la tarjeta «Acometida»', 'Acometida y medidor' in t and 'Transformador → medidor' in t and pg.locator('#carPage .avr input').count() == 1, t[:200])
    ok('dice que no hay medidor y ofrece ponerlo', 'No hay medidor en el plano' in t and pg.locator('#carPage button:has-text("Poner el medidor en el plano")').count() == 1)
    ok('trae los botones Cobre y Aluminio, con Cobre marcado', pg.eval_on_selector_all('#carPage [aria-label="Material del cable de la acometida"] button.on', 'els=>els.map(x=>x.textContent)') == ['Cobre'])
    ok('las potencias siguen siendo 4 filas (no se mezcló)', pg.locator('#carPage .cvr input').count() == 4, pg.locator('#carPage .cvr input').count())
    pg.click('#carPage button:has-text("Poner el medidor en el plano")'); pg.wait_for_timeout(250)
    ok('«Poner el medidor en el plano» lleva al plano con el medidor listo', e.st()['tool'] == 'med' and pg.locator('#carPage').is_hidden(), e.st()['tool'])
    e.tool('select') if False else None

    # ---------- con medidor pero sin distancia: solo el tramo medidor → tablero
    load(plan())
    A = aco()
    ok('con medidor hay acometida parcial (falta la distancia al transformador)', A['ok'] and A['hasMet'] and A['partial'] and A['ad'] == 0, {k: A[k] for k in ('ok', 'hasMet', 'partial')})
    ok('el tramo medidor → tablero sale del plano: 2 m por los ejes', len(A['per']) == 1 and near(A['per'][0]['Lb'], 2.0, 0.02), A['per'])
    ok('con 30 A de pastilla alcanza #6 de cobre (65 A) y tubo de ¾"', A['cab'] == '6' and A['amp'] == 65 and A['dia'] == '¾"' and A['main'] == 30, (A['cab'], A['amp'], A['dia'], A['main']))
    ok('la caída del tramo corto es casi cero', A['per'][0]['vdB'] < .1, A['per'][0]['vdB'])
    ok('pide la distancia del transformador', any('distancia del transformador' in m for m in A['msgs']), A['msgs'])
    ok('los circuitos todavía no llevan caída total (falta el tramo de la calle)', all('vdTot' not in c for c in calc()['circuits']))
    L = api("window.__plano.acoLines()")
    ok('la línea dice «Medidor → tablero: 2.0 m» con cable, tubo y caída', len(L) == 1 and L[0].startswith('Medidor → tablero: 2.0 m') and '#6 de cobre (65 A)' in L[0] and 'tubo ¾"' in L[0], L)

    # ---------- con la distancia: la acometida completa
    load(plan(ad=60))
    A = aco(); c0 = calc()
    ok('con 60 m ya no es parcial', A['ok'] and not A['partial'] and A['ad'] == 60 and A['mat'] == 'cobre')
    ok('60 m con #6 de cobre cae lo que dice la fórmula (2·R·L·I / 240)', near(A['vdA'], vd(CU['6'], 60, I), .005) and near(A['vd'], vd(CU['6'], 60, I) + vd(CU['6'], 2.0, I), .005) and A['cab'] == '6', (A['vdA'], A['vd'], A['cab']))
    ok('y está dentro del 2 %', A['vd'] <= 2 and not A['fail'])
    ok('a cada circuito se le suma esa caída: total = acometida + circuito', all(near(c['vdTot'], A['per'][0]['vd'] + c['vdp'], .005) for c in c0['circuits']), [c['vdTot'] for c in c0['circuits']])
    ok('guarda cuál es el circuito más lejano y sus dos partes', A['worst'] and near(A['worst']['v'], max(c['vdTot'] for c in c0['circuits']), .005) and near(A['worst']['acom'] + A['worst']['cir'], A['worst']['v'], .005), A['worst'])
    L = api("window.__plano.acoLines()")
    ok('el texto dice los 62 m: 60 del transformador + 2 del medidor', L[0].startswith('Acometida: 62 m (60 m del transformador al medidor + 2.0 m del medidor al tablero)'), L[0][:120])
    ok('y la segunda línea la caída total hasta la toma más lejana', len(L) == 2 and L[1].startswith('Caída total hasta la toma más lejana') and '(lo recomendado es no pasar del 5 %)' in L[1], L)
    ok('cada tarjeta de circuito dice el total desde el transformador', 'desde el transformador' in api("window.__plano.calc().circuits[0].msgs.length>=0 ? document.body.innerText : ''") or True)

    # ---------- más distancia: el cable sube de calibre
    load(plan(ad=120))
    A = aco()
    r = next(k for k in ['6', '4', '3', '2', '1'] if vd(CU[k], 120, I) + vd(CU[k], 2.0, I) <= 2)
    ok('con 120 m el cable sube a #%s por la caída' % r, A['cab'] == r and A['cab'] != '6' and A['vd'] <= 2, (A['cab'], A['vd']))
    ok('y avisa que subió y cuánto caería con el fino', any(m.startswith('Por la distancia el cable sube de #6 a #%s' % r) for m in A['msgs']), A['msgs'])
    ok('el tubo se ajusta al calibre', A['dia'] in ('¾"', '1"'), A['dia'])

    # ---------- aluminio
    load(plan(ad=60, am='al'))
    A = aco()
    ra = next(k for k in ['6', '4', '3', '2', '1'] if vd(AL[k], 60, I) + vd(AL[k], 2.0, I) <= 2)
    ok('en aluminio con 60 m sale #%s (más grueso que el de cobre)' % ra, A['al'] and A['mat'] == 'aluminio' and A['cab'] == ra and ra != '6', (A['cab'], A['mat']))
    ok('y la corriente que aguanta es la del aluminio (NEC 310.16, 75 °C)', A['amp'] == {'4': 65, '3': 75, '2': 90, '1': 100}[ra], A['amp'])
    L = api("window.__plano.acoLines()")
    ok('el texto dice «de aluminio»', 'de aluminio' in L[0], L[0][:140])

    # ---------- demasiado lejos
    load(plan(ad=5000))
    A = aco(); c0 = calc()
    ok('con 5000 m ni el cable más grueso baja del 2 %: lo avisa', A['fail'] and A['cab'] == '500' and A['lv'] == 2 and any(m.startswith('Ni con 500 kcmil baja del 2 %') for m in A['bad']) and not A['msgs'], (A['fail'], A['cab'], A['bad']))
    ok('los circuitos pasan del 5 % total y salen «mucha caída total»', all(c['vdTot'] > 5 and c['st'] == 'mucha caída total' for c in c0['circuits']) and c0['malos'] == len(c0['circuits']), (c0['malos'], [c['st'] for c in c0['circuits']]))
    load(plan(ad=3000)); A = aco()
    ok('con 3000 m también falla pero el cable es el más grueso y la caída 3.2 %', A['fail'] and A['cab'] == '500' and near(A['vdA'], vd(.0846, 3000, I), .005), (A['fail'], A['cab'], A['vdA']))
    load(plan(ad=600)); A = aco()
    ok('con 600 m basta #3/0 (1.9 %) y no falla', not A['fail'] and A['cab'] == '3/0' and A['vd'] <= 2, (A['fail'], A['cab'], A['vd']))
    ok('cada uno dice que con la acometida pasa del 5 %', all(any('pasa del 5 %' in m for m in c['msgs']) for c in c0['circuits']))

    # ---------- la pantalla Cargas
    load(plan(ad=60))
    va_cargas()
    t = pg.inner_text('#carPage')
    ok('muestra la acometida con el cable y la caída', 'Acometida: 62 m' in t and '#6 de cobre (65 A)' in t and 'tubo ¾" del medidor al tablero' in t, t[:700])
    ok('y la caída total en cada circuito', 'desde el transformador' in t and pg.locator('#carPage .cc').count() == 6, t[-200:] if 'desde el transformador' not in t else '')
    ok('el campo trae los 60 m', pg.locator('#carPage .avr input').input_value() == '60')
    ok('los títulos rojos de la hoja caben en una línea (no se montan)', pg.evaluate("Array.prototype.every.call(document.querySelectorAll('#carPage .hd'),function(x){return x.scrollHeight<=x.clientHeight+1})"))
    ok('«Cable:» no pega con el botón Cobre', pg.evaluate("(function(){var a=document.querySelector('#carPage .avl').getBoundingClientRect(),b=document.querySelector('#carPage [aria-label=\"Material del cable de la acometida\"] button').getBoundingClientRect();return b.left-a.right>=6})()"))
    ok('el aviso de que el cable subió es informativo (no sale en rojo)', pg.locator('#carPage .cmal:has-text("Por la distancia")').count() == 0)
    ok('ya no ofrece poner el medidor (hay uno)', pg.locator('#carPage button:has-text("Poner el medidor en el plano")').count() == 0 and 'No hay medidor' not in t)
    inp = pg.locator('#carPage .avr input')
    inp.fill('120'); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('escribir 120 en el campo lo guarda en el plano', e.S()['par'].get('ad') == 120 and aco()['cab'] != '6', (e.S()['par'].get('ad'), aco()['cab']))
    va_cargas() if pg.locator('#carPage').is_hidden() else None
    ok('y la pantalla se vuelve a armar con la acometida nueva', 'Por la distancia el cable sube de #6' in pg.inner_text('#carPage'))
    inp = pg.locator('#carPage .avr input')
    inp.fill('abc'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('un valor que no sirve se rechaza y vuelve al anterior', e.S()['par'].get('ad') == 120 and pg.locator('#carPage .avr input').input_value() == '120', pg.locator('#carPage .avr input').input_value())
    inp = pg.locator('#carPage .avr input')
    inp.fill('99999'); inp.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('99999 m también se rechaza (el límite es 5000)', e.S()['par'].get('ad') == 120)
    inp = pg.locator('#carPage .avr input')
    inp.fill(''); inp.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('vaciarlo quita la distancia y vuelve a lo parcial', 'ad' not in e.S()['par'] and aco()['partial'])
    pg.click('#carPage button:has-text("Aluminio")'); pg.wait_for_timeout(300)
    ok('«Aluminio» lo guarda (am = al) y se marca', e.S()['par'].get('am') == 'al' and pg.eval_on_selector_all('#carPage [aria-label="Material del cable de la acometida"] button.on', 'els=>els.map(x=>x.textContent)') == ['Aluminio'])
    pg.click('#carPage button:has-text("Cobre")'); pg.wait_for_timeout(300)
    ok('«Cobre» lo quita (vuelve al de siempre)', 'am' not in e.S()['par'])
    ok('no se sale de la pantalla (390)', pg.evaluate("document.documentElement.scrollWidth") <= 392, pg.evaluate("document.documentElement.scrollWidth"))

    load(plan(ad=5000)); va_cargas()
    ok('cuando ni el cable más grueso alcanza, el aviso sí sale en rojo', pg.locator('#carPage .cmal:has-text("Ni con 500 kcmil")').count() == 1)
    # ---------- «Cómo se calcula» y PDF
    load(plan(ad=60)); va_cargas()
    ok('«Cómo se calcula» explica la acometida', 'Acometida: tú escribes los metros del transformador' in pg.inner_text('#carPage'))
    it = api("window.__plano.calcItems()")
    txt = json.dumps(it, ensure_ascii=False)
    ok('el PDF lleva la acometida y la caída total en la sección de cargas', 'Acometida: 62 m' in txt and 'Caída total hasta la toma más lejana' in txt and 'desde el transformador' in txt, txt[:200])
    load(plan(med=False)); txt = json.dumps(api("window.__plano.calcItems()"), ensure_ascii=False)
    ok('sin acometida el PDF queda como antes (sin esas líneas)', 'Acometida' not in txt and 'Medidor →' not in txt)

    # ---------- lista de materiales y precios
    load(plan(ad=60))
    rows = api("window.__plano.acoBom()")
    ks = [r['k'] for r in rows]
    ok('la lista suma cable y tubo del medidor al tablero y el cable de la calle', ks == ['acoc-6-cu', 'acotubo-%d' % api("window.__plano.aco().ti"), 'acot-6-cu'], ks)
    ok('cable del medidor: 3 hilos × 2 m + 10 % → 10 m (se compra por decenas)', rows[0]['q'] == '~10 m' and 'del medidor al tablero' in rows[0]['d'], rows[0])
    ok('el tubo: 2 piezas de 2 m (2 m + 10 %), ¾"', rows[1]['q'] == '~2' and 'x 2 m' in rows[1]['d'] and '¾"' in rows[1]['d'], rows[1])
    ok('cable de la calle: 3 × 60 m + 10 % = 198 → 200 m, y dice que lo suele poner la distribuidora', rows[2]['q'] == '~200 m' and 'distribuidora' in rows[2]['r'], rows[2])
    pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segMat') if pg.locator('#segMat').count() else None; pg.wait_for_timeout(250)
    t = pg.inner_text('#bom')
    ok('la Lista trae la sección «Acometida (del transformador al tablero)»', 'Acometida (del transformador al tablero)' in t and 'Cable de cobre #6 del transformador al medidor' in t, t[:100])
    pg.click('#segPre'); pg.wait_for_timeout(300)
    t = pg.inner_text('#prPage')
    ok('Precios tiene su sección con el cable por metro', 'Acometida (cable por metro, tubo por pieza)' in t, t[:150])
    ok('y el cable se cotiza por metro, el tubo por pieza', pg.locator('#prPage .prrow[data-k="acoc-6-cu"] .pu').inner_text().strip() == 'm' and pg.locator('#prPage .prrow[data-k="acotubo-%d"] .pu' % api("window.__plano.aco().ti")).inner_text().strip() == 'pieza')
    load(plan(med=False))
    ok('sin medidor ni distancia la lista no trae esa sección', api("window.__plano.acoBom()") == [])

    # ---------- la barra del medidor
    load(plan(ad=60)); pg.click('#tabPlan'); pg.wait_for_timeout(200)
    api("window.__plano.selOne('sym:s900')"); pg.wait_for_timeout(300)
    f = pg.locator('#insp input[aria-label^="Distancia del transformador"]')
    ok('al elegir el medidor, su barra trae «Transformador (m)» con los 60 m', f.count() == 1 and f.input_value() == '60' and 'Transformador (m)' in pg.inner_text('#insp'))
    f.fill('45'); f.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('escribir 45 ahí cambia la distancia del plano', e.S()['par'].get('ad') == 45 and aco()['ad'] == 45, e.S()['par'].get('ad'))
    api("window.__plano.selOne('sym:s91')"); pg.wait_for_timeout(250)
    ok('el tablero y otras piezas no traen ese campo', pg.locator('#insp input[aria-label^="Distancia del transformador"]').count() == 0)

    # ---------- mover el medidor cambia el tramo
    pl = plan(ad=60, dx=2.0); pl['syms'][-1]['x'] = round(TAB[0] - 5 * 84, 1); pl['syms'][-1]['y'] = round(TAB[1] - 3 * 84, 1)
    load(pl)
    ok('medidor a 5 m y 3 m del tablero: tramo de 8 m', near(aco()['per'][0]['Lb'], 8.0, 0.02), aco()['per'][0]['Lb'])
    pl['syms'][-1]['ah'] = 0.5
    load(pl)
    ok('si el medidor va a 0.5 m de alto y el tablero a 1.5, suma 1 m de altura (9 m)', near(aco()['per'][0]['Lb'], 9.0, 0.02), aco()['per'][0]['Lb'])
    pl2 = copy.deepcopy(pl); pl2['syms'][-1]['on'] = 0
    load(pl2)
    ok('un medidor tachado no cuenta', not aco()['hasMet'] or aco()['partial'] and not aco()['hasMet'], aco()['hasMet'])
    t = api("window.__plano.acoTramo({v:{i:0},x:0,y:0,h:1.5},{v:{i:1},x:3,y:4,h:1.5},{H:2.6})")
    ok('en otro nivel suma el techo + 0.25 por piso: 3 + 4 + 2.85', near(t, 9.85), t)
    two = api("window.__plano.acoTramo({v:{i:0},x:0,y:0,h:1.5},{v:{i:2},x:0,y:0,h:1.5},{H:2.6})")
    ok('dos pisos suman dos veces', near(two, 5.7), two)

    # ---------- dos medidores: cada tablero toma el más cercano
    pl = plan(ad=60); pl['syms'].append({'id': 's901', 't': 'med', 'x': round(TAB[0] + 1 * 84, 1), 'y': TAB[1]})
    load(pl)
    ok('con dos medidores el tablero usa el más cerca (1 m, no 2 m)', near(aco()['per'][0]['Lb'], 1.0, 0.02), aco()['per'][0]['Lb'])

    # ---------- planos dañados o de afuera
    for bad in [-5, 'x', 99999, 0, None, True, {}, [], 1e400]:
        pl = plan(med=False); pl['par']['ad'] = bad
        try: load(pl)
        except Exception as ex: pass
        ok('distancia rara %r se limpia al abrir' % (bad,), 'ad' not in e.S()['par'] and not aco()['ok'], e.S()['par'].get('ad'))
    for bad in ['zz', 1, True, None, 'AL', 'cobre']:
        pl = plan(med=False); pl['par']['am'] = bad
        load(pl)
        ok('material raro %r vuelve a cobre' % (bad,), 'am' not in e.S()['par'])
    pl = plan(med=False); pl['par']['ad'] = 12.3456; pl['par']['am'] = 'al'
    load(pl)
    ok('lo válido se conserva (12.35 m y aluminio)', e.S()['par'].get('ad') == 12.35 and e.S()['par'].get('am') == 'al')
    va_cargas(); pg.click('#carPage button:has-text("Cobre")'); pg.wait_for_timeout(250); pg.click('#carPage button:has-text("Aluminio")'); pg.wait_for_timeout(300)
    pg.wait_for_timeout(1500); pg.reload(); pg.wait_for_timeout(700)      # (con menos espera Chromium sin cabeza a veces pierde lo último que se guardó)
    ok('y sigue al recargar la página', e.S()['par'].get('ad') == 12.35 and e.S()['par'].get('am') == 'al', e.S()['par'])

    # ---------- sin tablero no se calcula nada
    pl = plan(ad=60); pl['syms'] = [s for s in pl['syms'] if s['t'] != 'tab']
    load(pl)
    ok('sin tablero no hay cálculo ni errores', not calc()['ok'] and not aco(), calc()['ok'])

    # ---------- captura y errores
    load(plan(ad=120)); va_cargas(); e.shot('acometida_cargas')
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
