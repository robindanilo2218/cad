import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

def S0(base):
    S = copy.deepcopy(base)
    S['syms'] = [{'id': 'tb', 't': 'tab', 'x': 200, 'y': 200, 'on': 1}] \
        + [{'id': 'to%d' % i, 't': 't120', 'x': 300 + 60 * i, 'y': 300, 'on': 1} for i in range(3)] \
        + [{'id': 'sw%d' % i, 't': 'sw', 'x': 300 + 60 * i, 'y': 400, 'on': 1} for i in range(2)] \
        + [{'id': 'lz%d' % i, 't': 'luz', 'x': 500 + 60 * i, 'y': 300, 'on': 1} for i in range(2)] \
        + [{'id': 'ro', 't': 'cro', 'x': 600, 'y': 400, 'on': 1}, {'id': 'ac1', 't': 'ac', 'x': 700, 'y': 300, 'on': 1}]
    S['dims'] = []
    return S

def altura(pg, id): return pg.evaluate("(i)=>window.__plano.altura(i)", id)
def lista(pg):
    pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMat'); pg.wait_for_timeout(250)
    t = pg.inner_text('#bom'); pg.click('#tabPlan'); pg.wait_for_timeout(200); return t
def campo(pg):
    return pg.locator('#insp input[aria-label^="Altura de la pieza"]').first

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", S0(base)); pg.wait_for_timeout(300)

    # ---- las alturas de siempre
    for id, h in [('to0', .4), ('sw0', 1.2), ('lz0', 2.6), ('tb', 1.5), ('ac1', 2.2), ('ro', 2.6)]:
        a = altura(pg, id)
        ok('altura de siempre de %s = %s m' % (id, h), near(a['h'], h) and a['own'] is None, a)

    # ---- la barra de una toma
    pg.evaluate("window.__plano.selone('sym','to0')"); pg.wait_for_timeout(200)
    ok('la barra de una toma tiene «Altura (m)» con 0.4', campo(pg).count() == 1 and campo(pg).input_value() == '0.4', campo(pg).input_value() if campo(pg).count() else '')
    ok('y no hay «Altura normal» mientras es la de siempre', pg.locator('#insp button', has_text='Altura normal').count() == 0)
    campo(pg).fill('1.1'); campo(pg).dispatch_event('change'); pg.wait_for_timeout(250)
    a = altura(pg, 'to0')
    ok('escribir 1.1 guarda la altura de esa pieza', near(a['h'], 1.1) and near(a['own'], 1.1), a)
    ok('aparece «Altura normal»', pg.locator('#insp button', has_text='Altura normal').count() == 1)
    ok('las otras tomas siguen en 0.4', near(altura(pg, 'to1')['h'], .4) and altura(pg, 'to1')['own'] is None)
    e.shot('altura_barra')

    # ---- la lista
    t = lista(pg)
    i = t.find('Tomacorriente doble')
    ok('la fila de tomas dice «altura 2 a 0.4 m · 1 a 1.1 m»', 'altura 2 a 0.4 m · 1 a 1.1 m' in t[i:i + 200], t[i:i + 200])
    i = t.find('Interruptor sencillo')
    ok('los interruptores: «altura 1.2 m»', 'altura 1.2 m' in t[i:i + 200], t[i:i + 200])
    i = t.find('Luminaria de techo')
    ok('las luces: «altura 2.6 m» (techo)', 'altura 2.6 m' in t[i:i + 200], t[i:i + 200])
    i = t.find('Caja rectangular 2x4')
    ok('la caja rectangular junta tomas e interruptores', 'altura 2 a 0.4 m · 1 a 1.1 m · 2 a 1.2 m' in t[i:i + 260], t[i:i + 260])
    i = t.find('Caja octagonal')
    ok('la caja octagonal (luces y ventiladores): «altura 2.6 m»', 'altura 2.6 m' in t[i:i + 200], t[i:i + 200])
    i = t.find('Centro de carga')
    ok('el centro de carga: «altura 1.5 m»', 'altura 1.5 m' in t[i:i + 200], t[i:i + 200])
    i = t.find('Salida para aire acondicionado')
    ok('el aire acondicionado: «altura 2.2 m»', 'altura 2.2 m' in t[i:i + 260], t[i:i + 260])
    i = t.find('Placa para tomacorriente')
    ok('las placas no llevan altura', 'altura' not in t[i:i + 80], t[i:i + 80])
    e.shot('altura_lista')

    # ---- PDF y texto para compartir
    nH = 1 + len(pg.evaluate("window.__plano.uniPages()"))        # el diagrama unifilar (si hay tablero) va antes de la lista
    st = pg.evaluate("window.__plano.sheetTexts(%d)" % nH)
    al = [x['s'] for x in st['texts'] if x['s'].startswith('altura')]
    ok('la lista en el PDF lleva las alturas', 'altura 2 a 0.4 m · 1 a 1.1 m' in al and 'altura 1.2 m' in al, al[:8])
    lt = pg.evaluate("window.__plano.listaTexto()")
    ok('el texto para compartir también', 'altura 2 a 0.4 m · 1 a 1.1 m' in lt and 'altura 1.5 m' in lt, lt[:400])

    # ---- el recorrido usa la altura
    r0 = pg.evaluate("window.__plano.rec()")
    pg.evaluate("window.__plano.selone('sym','to0')"); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Altura normal').first.click(); pg.wait_for_timeout(250)
    r1 = pg.evaluate("window.__plano.rec()")
    ok('con la toma otra vez a 0.4, la altura propia se quitó', altura(pg, 'to0')['own'] is None)
    if r0.get('ok') and r1.get('ok'):
        ok('la toma a 1.1 m baja menos tubo (0.7 m menos que a 0.4 m)', near(r1['tubo'] - r0['tubo'], .7, .06), (r0['tubo'], r1['tubo']))
    else:
        ok('hay recorrido calculado', False, (r0.get('ok'), r1.get('ok')))

    # ---- varias piezas a la vez
    pg.evaluate("window.__plano.selmulti([{kind:'sym',id:'to0'},{kind:'sym',id:'to1'},{kind:'sym',id:'to2'}])"); pg.wait_for_timeout(250)
    f = pg.locator('#insp input[aria-label^="Altura de los símbolos"]').first
    ok('con varias tomas elegidas sale la altura, y está en 0.4 porque son iguales', f.count() == 1 and f.input_value() == '0.4', f.input_value() if f.count() else '')
    f.fill('0.3'); f.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('se les pone 0.3 m a las tres', all(near(altura(pg, k)['h'], .3) for k in ['to0', 'to1', 'to2']), [altura(pg, k) for k in ['to0', 'to1', 'to2']])
    pg.evaluate("window.__plano.selmulti([{kind:'sym',id:'to0'},{kind:'sym',id:'sw0'}])"); pg.wait_for_timeout(250)
    f = pg.locator('#insp input[aria-label^="Altura de los símbolos"]').first
    ok('si no son iguales el cuadro sale vacío', f.input_value() == '', f.input_value())

    # ---- la tabla de medidas
    pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMed'); pg.wait_for_timeout(300)
    mt = pg.inner_text('#measPage')
    ok('la tabla de medidas de símbolos tiene la columna «Altura»', 'Altura' in mt and 'es a la que se monta' in mt, mt[mt.find('Símbolos'):mt.find('Símbolos') + 200])
    pg.click('#tabPlan'); pg.wait_for_timeout(200)

    # ---- guardar y abrir
    S = json.loads(pg.evaluate("window.__plano.state()"))
    S['syms'][1]['ah'] = 'x'; S['syms'][2]['ah'] = -1; S['syms'][3]['ah'] = 9; S['syms'][4]['ah'] = 1.234
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    sy = {s['id']: s for s in e.S()['syms']}
    ok('al abrir se limpian las alturas malas y se redondea a cm', 'ah' not in sy['to0'] and 'ah' not in sy['to1'] and 'ah' not in sy['to2'] and sy['sw0'].get('ah') == 1.23, {k: sy[k].get('ah') for k in ['to0', 'to1', 'to2', 'sw0']})

    # ---- en pies
    S = json.loads(pg.evaluate("window.__plano.state()")); S['par']['un'] = 'ft'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.selone('sym','to2')"); pg.wait_for_timeout(200)
    ok('en pies la barra dice «Altura (ft)» y 1.31 (0.4 m)', 'Altura (ft)' in pg.inner_text('#insp') and campo(pg).input_value() == '1.31', campo(pg).input_value())
    campo(pg).fill('3 ft'); campo(pg).dispatch_event('change'); pg.wait_for_timeout(250)
    ok('«3 ft» se guarda como 0.91 m', near(altura(pg, 'to2')['own'], .91), altura(pg, 'to2'))
    ok('en la lista sale en pies', 'ft' in lista(pg).split('Tomacorriente doble')[1][:260])

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
