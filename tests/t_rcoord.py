import sys, json, copy, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.006): return a is not None and abs(a - b) <= t

# Coordenadas del recorrido: cada punto del tubo (tablero, cajas, vueltas, registros) con X, Y, altura y por dónde llega.
PPM = 75.0
X0, Y0, X1, Y1 = 200, 200, 500, 450
def caja(base):
    S = copy.deepcopy(base)
    S['nodes'] = {'n1': {'x': X0, 'y': Y0}, 'n2': {'x': X1, 'y': Y0}, 'n3': {'x': X1, 'y': Y1}, 'n4': {'x': X0, 'y': Y1}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = []; S['syms'] = []; S['txts'] = []; S['dims'] = []; S['rooms'] = []
    S['ppm'] = PPM
    return S
def cx(px): return (px - X0) / PPM            # X de las medidas: desde la esquina de abajo a la izquierda
def cy(py): return (Y1 - py) / PPM            # Y hacia arriba

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    def load(S): pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    def rc(): return pg.evaluate("window.__plano.rcoords()")
    def luz(S, room=None):
        S['syms'] = [{'id': 'tb', 't': 'tab', 'x': 230, 'y': 420, 'on': 1}, {'id': 'sw', 't': 'sw', 'x': 300, 'y': 230, 'on': 1}, {'id': 'lz', 't': 'luz', 'x': 300, 'y': 400, 'on': 1}]
        if room: S['rooms'] = [room]
        return S
    def tomas(S, par=None, tr=None):
        S['syms'] = [{'id': 'tb', 't': 'tab', 'x': 230, 'y': 420, 'on': 1}] + [{'id': 't%d' % i, 't': 't120', 'x': 300 + 60 * i, 'y': 300, 'on': 1} for i in range(3)]
        if par: S['par'] = dict(S.get('par') or {}, **par)
        if tr: S['tr'] = tr
        return S
    def fila(rows, k, p=None, i=0):
        l = [r for r in rows if r['k'] == k and (p is None or r['p'].startswith(p))]
        return l[i] if len(l) > i else None

    # ---------- 1) sin tablero no hay coordenadas
    load(caja(base))
    r0 = rc()
    ok('sin tablero no hay filas ni tabla de coordenadas', r0['rows'] == [] and all(q['k'] != 'rec' for q in r0['sections']), r0['rows'])

    # ---------- 2) un circuito de luz en techo plano
    load(luz(caja(base)))
    r = rc(); rows = r['rows']
    ok('hay 4 puntos: tablero, vuelta, luz e interruptor', [q['k'] for q in rows] == ['tab', 'vu', 'pz', 'pz'], [(q['k'], q['p']) for q in rows])
    t = fila(rows, 'tab')
    ok('el tablero: X %.3f, Y %.3f (desde la esquina de abajo a la izquierda), a 1.5 m' % (cx(230), cy(420)), near(t['x'], cx(230)) and near(t['y'], cy(420)) and near(t['z'], 1.5), t)
    ok('del tablero el tubo sube 1.1 m hasta el techo (2.6 - 1.5): por arriba', t['vt'] == 't' and near(t['vd'], 1.1) and t['up'] is True, t)
    v = fila(rows, 'vu')
    ok('la vuelta V1 está en el cruce del tubo y al alto del techo (2.6 m)', v['p'] == 'V1' and near(v['x'], cx(300)) and near(v['y'], cy(420)) and near(v['z'], 2.6) and v['vt'] == 't', v)
    lz = fila(rows, 'pz', 'L')
    ok('la luz: va pegada al techo, sin bajada', lz and near(lz['x'], cx(300)) and near(lz['y'], cy(400)) and near(lz['z'], 2.6) and lz['vt'] == 't' and near(lz['vd'], 0), lz)
    sw = fila(rows, 'pz', 'S')
    ok('el interruptor: a 1.2 m, baja 1.4 m desde el techo', sw and near(sw['x'], cx(300)) and near(sw['y'], cy(230)) and near(sw['z'], 1.2) and near(sw['vd'], 1.4) and sw['up'] is False, sw)
    ok('cada punto trae el color y el circuito', all(q['c'] == 'C1' and q['col'] for q in rows), rows[0])
    sec = [q for q in r['sections'] if q['k'] == 'rec']
    ok('sale la tabla «Recorrido: coordenadas (4)» con sus columnas', len(sec) == 1 and sec[0]['title'] == 'Recorrido: coordenadas (4)' and sec[0]['head'] == ['Circ.', 'Punto', 'X', 'Y', 'Altura', 'Va por'], sec[0] if sec else None)
    vias = [q[5] for q in sec[0]['rows']]
    ok('«Va por» dice Techo con la flecha de lo que sube o baja', vias[0] == 'Techo \u21911.10' and vias[1] == 'Techo' and vias[3] == 'Techo \u21931.40', vias)
    sy = [q for q in r['sections'] if q['k'] == 'syms'][0]['rows']
    ref = {q[0]: q for q in sy}
    bien = all(ref.get(q['p']) and ref[q['p']][1] == '%.2f' % q['x'] and ref[q['p']][2] == '%.2f' % q['y'] for q in rows if q['k'] == 'pz')
    ok('las coordenadas de cada caja son las mismas que en la tabla de Símbolos', bien, [(q['p'], q['x'], q['y']) for q in rows if q['k'] == 'pz'])
    ok('el CSV lleva el título, las columnas y las filas', 'Recorrido: coordenadas (4)' in r['csv'] and 'Circ.,Punto,X,Y,Altura,Va por' in r['csv'] and 'C1,V1,1.33,0.40,2.60,Techo' in r['csv'], r['csv'][-420:])

    # ---------- 3) con techo inclinado, cada punto a su techo
    ro = {'id': 'r1', 'n': 'Sala', 'x': 350, 'y': 320, 'ht': 2.4, 'tk': 1, 'td': 0, 'hb': 3.6}
    ch = lambda y: 2.4 + 1.2 * (y - Y0) / (Y1 - Y0)
    load(luz(caja(base), ro))
    rows = rc()['rows']
    t = fila(rows, 'tab'); v = fila(rows, 'vu'); lz = fila(rows, 'pz', 'L'); sw = fila(rows, 'pz', 'S')
    ok('techo inclinado: el tablero sube hasta el techo de su punto (%.3f - 1.5)' % ch(420), near(t['vd'], ch(420) - 1.5), t)
    ok('la vuelta queda al alto del techo de ahí (%.3f)' % ch(420), near(v['z'], ch(420)), v)
    ok('la luz queda a su techo (%.3f) y el interruptor baja %.3f' % (ch(400), ch(230) - 1.2), near(lz['z'], ch(400)) and near(sw['vd'], ch(230) - 1.2), (lz, sw))

    # ---------- 4) tomas: por el techo, por el piso y a mano
    load(tomas(caja(base)))
    rows = rc()['rows']
    ok('tomas por techo: tablero, vuelta y 3 tomas', [q['k'] for q in rows] == ['tab', 'vu', 'pz', 'pz', 'pz'], [(q['k'], q['p']) for q in rows])
    t0 = fila(rows, 'pz', 'T')
    ok('cada toma baja 2.2 m desde el techo y está a 0.4 m', near(t0['z'], .4) and near(t0['vd'], 2.2) and t0['up'] is False and t0['vt'] == 't', t0)
    load(tomas(caja(base), par={'pt': 'p'}))
    r = rc(); rows = r['rows']
    t = fila(rows, 'tab'); v = fila(rows, 'vu'); t0 = fila(rows, 'pz', 'T')
    ok('tomas por el piso: el tubo baja 1.5 m del tablero hasta el piso', t['vt'] == 's' and near(t['vd'], 1.5) and t['up'] is False, t)
    ok('por el piso: la vuelta está a 0 m y cada toma sube 0.4 m', near(v['z'], 0) and v['vt'] == 's' and t0['vt'] == 's' and near(t0['vd'], .4) and t0['up'] is True, (v, t0))
    sec = [q for q in r['sections'] if q['k'] == 'rec'][0]
    ok('«Va por»: Piso con la flecha hacia abajo (tablero) y hacia arriba (toma)', sec['rows'][0][5] == 'Piso \u21931.50' and sec['rows'][2][5] == 'Piso \u21910.40', [q[5] for q in sec['rows']])
    load(tomas(caja(base), tr={'t1': {'f': 'p', 'v': 'p', 'z': 1.8}}))
    rows = rc()['rows']
    t1 = [q for q in rows if q['k'] == 'pz' and abs(q['x'] - cx(360)) < .01][0]
    ok('tubo a mano por la pared: la toma dice «Pared a 1.8» y sigue a 0.4 m', t1['vt'] == 'p' and near(t1['vz'], 1.8) and near(t1['z'], .4), t1)
    vp = [q for q in rows if q['k'] == 'vu' and q['vt'] == 'p']
    ok('y sus vueltas van al alto de la pared (1.8 m)', len(vp) >= 1 and all(near(q['z'], 1.8) for q in vp), [(q['p'], q['z'], q['vt']) for q in rows if q['k'] == 'vu'])
    load(tomas(caja(base), tr={'t1': {'f': 'p', 'v': 's'}}))
    rows = rc()['rows']
    t1 = [q for q in rows if q['k'] == 'pz' and abs(q['x'] - cx(360)) < .01][0]
    ok('tubo a mano por el piso: la toma sube 0.4 m desde el piso', t1['vt'] == 's' and near(t1['vd'], .4) and t1['up'] is True, t1)

    # ---------- 5) la pantalla de Medidas, el dibujo y los números del plano
    load(tomas(caja(base), par={'rv': 1}))
    pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMed'); pg.wait_for_timeout(450)
    h2 = pg.locator('#measPage h2#ms-rec')
    ok('Medidas trae el título «Recorrido: coordenadas (5) · m»', h2.count() == 1 and h2.inner_text().startswith('Recorrido: coordenadas (5)'), h2.inner_text() if h2.count() else '')
    tb = pg.locator('#measPage h2#ms-rec + .mt-wrap table tbody tr')
    ok('la tabla tiene 5 filas y la última toma dice «Techo ↓2.20»', tb.count() == 5 and 'Techo \u21932.20' in tb.nth(4).inner_text(), tb.nth(tb.count() - 1).inner_text() if tb.count() else '')
    ok('el dibujito de arriba lleva el recorrido y el número V1', pg.locator('#measPage svg.mini polyline').count() >= 1 and 'V1' in pg.locator('#measPage svg.mini').first.text_content(), pg.locator('#measPage svg.mini polyline').count())
    ok('hay una nota que explica la tabla', 'Recorrido: coordenadas» lista por circuito' in pg.inner_text('#measPage'))
    e.shot('rcoord_medidas')
    pg.click('#tabPlan'); pg.wait_for_timeout(250)
    pg.click('#layBtn'); pg.wait_for_timeout(100)
    n0 = pg.locator('#svg rect[rx="5"]').count()
    pg.click('#layers .lr:has-text("Números") .bt'); pg.wait_for_timeout(200)
    tt = pg.evaluate("Array.from(document.querySelectorAll('#svg text')).map(t=>t.textContent).join('|')")
    n1 = pg.locator('#svg rect[rx="5"]').count()
    ok('con «Números» el plano marca la vuelta V1 (solo si el recorrido se ve)', 'V1' in tt or n1 > n0, (n0, n1, tt[:200]))
    pg.click('#layers .lr:has-text("Números") .bt'); pg.wait_for_timeout(150)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)

    # ---------- 6) el botón «Coordenadas» del Recorrido lleva a la tabla
    pg.evaluate("window.__plano.openRec()"); pg.wait_for_timeout(300)
    b = pg.locator('#dlg button:has-text("Coordenadas")')
    ok('el Recorrido tiene el botón «Coordenadas»', b.count() == 1)
    b.click(); pg.wait_for_timeout(500)
    ok('lleva a Lista › Medidas, con la tabla a la vista', pg.evaluate("document.getElementById('dlg').hidden") and not pg.evaluate("document.getElementById('measPage').hidden") and pg.locator('#measPage h2#ms-rec').count() == 1)
    ok('la tabla de coordenadas quedó en pantalla', pg.evaluate("(()=>{const r=document.getElementById('ms-rec').getBoundingClientRect();return r.top<window.innerHeight&&r.bottom>0})()"))
    pg.click('#tabPlan'); pg.wait_for_timeout(250)

    ok('sin errores en la página', e.errs == [], e.errs)

    # ---------- 7) el plano de ejemplo: cada hoja solo trae los circuitos de su nivel
    e2 = Ed(p, mobile=False, w=1100, h=860, croquis=False).open(900)
    pg2 = e2.pg
    R2 = pg2.evaluate("window.__plano.rec()")
    n_h = len(pg2.evaluate("window.__plano.hv()"))
    todo = True; detalle = []
    for i in range(n_h):
        pg2.evaluate("(i)=>window.__plano.goHoja(i)", i); pg2.wait_for_timeout(350)
        rr = pg2.evaluate("window.__plano.rcoords()")
        circ = sorted(set(c['name'] for c in R2['circuits'] if c['h'] == i))
        filas = sorted(set(q['c'] for q in rr['rows']))
        detalle.append((i, circ, filas, len(rr['rows'])))
        if circ != filas: todo = False
    ok('en cada hoja salen los circuitos de ese nivel y solo esos', todo and any(d[3] > 0 for d in detalle), detalle)
    ok('el ejemplo no da errores', e2.errs == [], e2.errs)
    print('FIN')
