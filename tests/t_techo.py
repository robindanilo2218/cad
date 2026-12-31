import sys, json, copy, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.006): return a is not None and abs(a - b) <= t

# Techo a una agua y a dos aguas: el alto del techo en cada punto del cuarto y todo lo que lo usa
# (volumen, pintura, ventanas, bajadas del recorrido, altura de las luces, «¿cabe el tablero?»).
PPM = 75.0
X0, Y0, X1, Y1 = 200, 200, 500, 450          # centros de las paredes
def caja(base):
    S = copy.deepcopy(base)
    S['nodes'] = {'n1': {'x': X0, 'y': Y0}, 'n2': {'x': X1, 'y': Y0}, 'n3': {'x': X1, 'y': Y1}, 'n4': {'x': X0, 'y': Y1}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = []; S['syms'] = []; S['txts'] = []; S['dims'] = []
    S['ppm'] = PPM
    S['rooms'] = []
    return S
def una(td, lo, hi, x, y):
    w, l = X1 - X0, Y1 - Y0
    t = {0: (y - Y0) / l, 1: (X1 - x) / w, 2: (Y1 - y) / l, 3: (x - X0) / w}[td]
    t = min(1, max(0, t)); return lo + (hi - lo) * t
def dos(td, lo, hi, x, y):
    t = abs(x - (X0 + X1) / 2) / ((X1 - X0) / 2) if td == 1 else abs(y - (Y0 + Y1) / 2) / ((Y1 - Y0) / 2)
    t = min(1, max(0, t)); return hi - (hi - lo) * t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    def load(S): pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    R = lambda: pg.evaluate("window.__plano.rooms()")
    at = lambda x, y, i=0: pg.evaluate("([i,x,y])=>window.__plano.techoEn(i,x,y)", [i, x, y])
    def sala(**kw):
        r = {'id': 'r1', 'n': 'Sala', 'x': 350, 'y': 320}; r.update(kw); return r
    def con(rm, ex=None):
        S = caja(base); S['rooms'] = [rm]
        if ex: ex(S)
        return S

    # ---------- 1) el alto en cada punto
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6)))
    ok('el cuarto con techo a una agua se marca como inclinado', R()[0]['roof'] is True, R()[0])
    for td, nom in [(0, 'arriba'), (1, 'derecha'), (2, 'abajo'), (3, 'izquierda')]:
        load(con(sala(ht=2.4, tk=1, td=td, hb=3.6)))
        pts = [(350, 325), (260, 240), (440, 410), (480, 300), (230, 430)]
        bien = all(near(at(x, y), una(td, 2.4, 3.6, x, y)) for x, y in pts)
        ok('una agua, borde bajo %s: 2.4 m en el borde bajo, 3.6 m en el alto, y parejo en medio' % nom, bien, [(x, y, at(x, y), round(una(td, 2.4, 3.6, x, y), 3)) for x, y in pts])
        ok('   y en el centro vale el promedio, 3.0 m', near(at(350, 325), 3.0))
    for td, nom in [(0, 'horizontal'), (1, 'vertical')]:
        load(con(sala(ht=2.4, tk=2, td=td, hb=3.6)))
        pts = [(350, 325), (260, 240), (440, 410), (480, 300), (230, 430), (350, 210)]
        bien = all(near(at(x, y), dos(td, 2.4, 3.6, x, y)) for x, y in pts)
        ok('dos aguas, cumbrera %s: 3.6 m en la cumbrera y 2.4 m en los aleros' % nom, bien, [(x, y, at(x, y), round(dos(td, 2.4, 3.6, x, y), 3)) for x, y in pts])
    load(con(sala(ht=2.4, tk=2, td=0, hb=3.6)))
    ok('dos aguas: justo en la cumbrera vale 3.6 m', near(at(350, 325), 3.6))
    ok('una pieza pegada al centro de una pared cuenta como del cuarto', near(at(350, 196), 2.4) and near(at(496, 325), 3.6), (at(350, 196), at(496, 325)))
    ok('fuera del cuarto vale el alto de toda la casa (nada)', at(700, 700) is None and at(350, 160) is None, (at(700, 700), at(350, 160)))
    load(con(sala(ht=2.4)))
    ok('techo plano: el alto de la casa en todos lados (nada)', at(350, 325) is None and at(260, 240) is None)
    ok('techo plano: el cuarto no es inclinado', R()[0]['roof'] is False)
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6, ex=1)))
    ok('un cuarto exterior (sin techo) ignora la inclinación', at(350, 325) is None and R()[0]['roof'] is False, R()[0])

    # ---------- 2) las cuentas del cuarto
    W, L = 289.0, 239.0                         # por dentro: 300 - 11 y 250 - 11 px
    ai = W * L / PPM / PPM; per = 2 * (W + L) / PPM
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6)))
    r = R()[0]
    ok('el área no cambia: %.3f m²' % ai, near(r['area'], ai, .002), r['area'])
    ok('volumen = área × alto promedio (3.0 m)', near(r['vol'], ai * 3.0, .01), (r['vol'], ai * 3.0))
    gr = (2 * W * 3.0 + 2 * L * 3.0) / PPM      # arriba y abajo promedian 3.0 (2.43 y 3.57); izquierda y derecha, 3.0
    ok('paredes brutas = perímetro × alto promedio de cada cara', near(r['gross'], gr, .02), (r['gross'], gr))
    ok('alto promedio de las paredes = 3.0 m', near(r['hav'], 3.0, .005), r['hav'])
    run = (Y1 - Y0) / PPM; K = math.sqrt(1 + (1.2 / run) ** 2)
    ok('el techo inclinado es más grande que su planta (×%.4f)' % K, near(r['ceil'], ai * K, .01), (r['ceil'], ai * K))
    ok('pintura = paredes netas + techo inclinado', near(r['paint'], r['net'] + r['ceil'], .001), r)
    load(con(sala(ht=2.6, tk=1, td=1, hb=2.6)))
    r = R()[0]
    ok('con los dos altos iguales todo da igual que un techo plano', near(r['vol'], ai * 2.6, .01) and near(r['gross'], per * 2.6, .01) and near(r['ceil'], ai, .001), r)
    load(con(sala(ht=2.6)))
    rf = R()[0]
    ok('techo plano de siempre: volumen y paredes del alto de la casa', near(rf['vol'], ai * 2.6, .01) and near(rf['gross'], per * 2.6, .01) and near(rf['ceil'], ai, .001), rf)
    # ventana alta en la pared baja (arriba, techo de 2.4 m): el techo corta la ventana
    vent = lambda S: S.__setitem__('wins', [{'id': 'v1', 'w': 'w1', 'off': 100, 'len': 75, 'k': 'v', 'an': 0.9, 'al': 2.0}])
    load(con(sala(ht=2.6), vent))
    flat_open = R()[0]['open']
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6), vent))
    p_open = R()[0]['open']
    ok('ventana de 2 m en el borde bajo: la plana la corta a 2.6 m (1.7 m de alto), la inclinada a ~2.4 m (1.5 m)', near(flat_open, 1.7, .02) and near(p_open, 1.5, .03), (flat_open, p_open))
    load(con(sala(ht=2.4, tk=1, td=2, hb=3.6), vent))
    ok('la misma ventana en el borde alto entra completa (2 m de alto)', near(R()[0]['open'], 2.0, .03), R()[0]['open'])

    # ---------- 3) altura de las piezas de techo
    def piezas(S):
        S['syms'] = [{'id': 'lz', 't': 'luz', 'x': 300, 'y': 300, 'on': 1}, {'id': 'lz2', 't': 'luz', 'x': 700, 'y': 300, 'on': 1},
                     {'id': 'to', 't': 't120', 'x': 300, 'y': 300, 'on': 1}, {'id': 'cj', 't': 'caja', 'x': 420, 'y': 410, 'on': 1},
                     {'id': 'lz3', 't': 'luz', 'x': 420, 'y': 410, 'on': 1, 'ah': 2.0}]
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6), piezas))
    alt = lambda i: pg.evaluate("(i)=>window.__plano.altura(i)", i)
    a = alt('lz')
    ok('una luz en el cuarto inclinado va pegada al techo de ahí (2.88 m)', near(a['h'], una(0, 2.4, 3.6, 300, 300)) and near(a['def'], a['h']) and a['own'] is None, a)
    ok('la misma luz fuera del cuarto: 2.6 m', near(alt('lz2')['h'], 2.6), alt('lz2'))
    ok('una toma sigue a 0.4 m aunque el techo sea inclinado', near(alt('to')['h'], .4), alt('to'))
    ok('una caja de paso va al techo de su punto (3.48 m)', near(alt('cj')['h'], una(0, 2.4, 3.6, 420, 410)), alt('cj'))
    a3 = alt('lz3')
    ok('la altura escrita a mano se respeta (2.0 m) y «de siempre» es la del techo de ahí', near(a3['h'], 2.0) and near(a3['own'], 2.0) and near(a3['def'], una(0, 2.4, 3.6, 420, 410)), a3)

    # la Lista no se llena de alturas: con más de tres distintas dice «5 entre 2.5 m y 3.36 m»
    def cinco(S):
        S['syms'] = [{'id': 'lz%d' % i, 't': 'luz', 'x': 300, 'y': y, 'on': 1} for i, y in enumerate([220, 260, 300, 340, 400])]
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6), cinco))
    at5 = pg.evaluate("(l)=>window.__plano.alturaTxt(l)", ['lz%d' % i for i in range(5)])
    ok('cinco luces a cinco alturas: «5 entre 2.5 m y 3.36 m»', at5.startswith('5 entre') and '3.36' in at5 and at5.count('·') == 0, at5)
    pg.click('#tabList'); pg.wait_for_timeout(300); pg.click('#segMat'); pg.wait_for_timeout(300)
    lt = pg.inner_text('#bom'); i = lt.find('Luminaria de techo')
    ok('la Lista de materiales dice lo mismo en la fila de las luces', '5 entre' in lt[i:i + 260], lt[i:i + 260].replace('\n', ' | '))
    pg.click('#tabPlan'); pg.wait_for_timeout(250)

    # ---------- 4) bajadas y tubo del recorrido
    def rec(): return pg.evaluate("window.__plano.rec()")
    def circ(S):
        S['syms'] = [{'id': 'tb', 't': 'tab', 'x': 230, 'y': 420, 'on': 1},
                     {'id': 'sw', 't': 'sw', 'x': 300, 'y': 230, 'on': 1},
                     {'id': 'lz', 't': 'luz', 'x': 300, 'y': 400, 'on': 1}]
    load(con(sala(ht=2.6), circ))
    R0 = rec()
    c0 = [c for c in R0['circuits'] if c['kind'] == 'luz'][0]
    ok('plano plano: hay un circuito de luz con su recorrido', R0['ok'] and c0['sal'] >= 1, (R0['ok'], R0['noPanel']))
    ok('plano plano: no hay tubo extra por pendiente', all(not q.get('sl') for q in c0['segs']), [q.get('sl') for q in c0['segs']])
    load(con(sala(ht=2.6, tk=1, td=0, hb=2.6), circ))
    Re = rec(); ce = [c for c in Re['circuits'] if c['kind'] == 'luz'][0]
    ok('con los dos altos iguales el recorrido da lo mismo que el plano', near(ce['tubo'], c0['tubo'], .0005) and near(ce['drops'], c0['drops'], .0005) and near(ce['pd'], c0['pd'], .0005), (ce['tubo'], c0['tubo'], ce['drops'], c0['drops']))
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6), circ))
    R1 = rec(); c1 = [c for c in R1['circuits'] if c['kind'] == 'luz'][0]
    ch_tb = una(0, 2.4, 3.6, 230, 420); ch_sw = una(0, 2.4, 3.6, 300, 230)
    ok('la bajada del tablero usa el techo de su punto: %.3f - 1.5 m' % ch_tb, near(c1['pd'], ch_tb - 1.5, .005) and near(c0['pd'], 2.6 - 1.5, .005), (c1['pd'], c0['pd'], ch_tb - 1.5))
    ok('la bajada del interruptor usa el techo de su punto (cambia %.3f m)' % (ch_sw - 2.6), near(c1['drops'] - c0['drops'], ch_sw - 2.6, .005), (c1['drops'], c0['drops'], ch_sw - 2.6))
    sl = sum(q.get('sl') or 0 for q in c1['segs'])
    ok('el tubo que sube con el techo suma metros por la pendiente', sl > 0.05, sl)
    ok('tubo = recorrido + bajadas + tablero (también con techo inclinado)', near(c1['tubo'], c1['m'] + c1['drops'] + c1['pd'] + c1['rz'], 1e-6), (c1['tubo'], c1['m'], c1['drops'], c1['pd']))
    ok('cada tramo: metros = plano + verticales + pendiente', all(near(q['m'], q['hz'] + q['vz'] + (q.get('sl') or 0), 1e-6) for q in c1['segs']), [(q['m'], q['hz'], q['vz'], q.get('sl')) for q in c1['segs']])
    # un tramo recto de 170 px sobre la pendiente: largo 2.2667 m, sube 0.816 m
    L1 = 170 / PPM; dh = 1.2 * 170 / 250
    esp = math.hypot(L1, dh) - L1
    s1 = [q for q in c1['segs'] if (q['a'] == 'sw' and q['b'] == 'lz') or (q['a'] == 'lz' and q['b'] == 'sw')]
    ok('el tramo recto interruptor-luz sobre la pendiente suma %.4f m' % esp, len(s1) == 1 and near(s1[0].get('sl'), esp, .003), s1)
    # la lista de tubos lo cuenta
    ok('el tubo del circuito inclinado es más largo que el del plano plano', c1['tubo'] > c0['tubo'] + 0.5, (c1['tubo'], c0['tubo']))

    # ---------- 5) «¿cabe el tablero?» con el techo de ese punto
    def tab(S):
        S['syms'] = [{'id': 'tb', 't': 'tab', 'x': 230, 'y': 420, 'on': 1, 'tw': .4, 'th': .6, 'td': .12}]
    load(con(sala(ht=2.6), tab))
    fp = pg.evaluate("window.__plano.tabFit('tb')")
    tp = ' | '.join(q['t'] for q in fp['rows'])
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6), tab))
    fi = pg.evaluate("window.__plano.tabFit('tb')")
    ti = ' | '.join(q['t'] for q in fi['rows'])
    ok('techo plano: «el techo está a 2.6 m»', 'el techo está a 2.6' in tp, tp)
    ok('techo inclinado: «el techo está a 3.46 m» en el punto del tablero', 'el techo está a 3.4' in ti or 'el techo está a 3.5' in ti, ti)

    # ---------- 6) la ventana del cuarto
    load(con(sala(ht=2.6)))
    pg.evaluate("window.__plano.roomDlg('r1')"); pg.wait_for_timeout(300)
    btn = lambda t: pg.locator('#dlg button:not([data-lado]):has-text("%s")' % t)          # sin los de «poner otro ambiente»
    ok('la ventana trae «Forma del techo» con Plano, A una agua y A dos aguas', 'Forma del techo' in pg.inner_text('#dlg') and btn('Plano').count() == 1 and btn('A una agua').count() == 1 and btn('A dos aguas').count() == 1)
    ok('techo plano: solo «Alto del techo», sin altos inclinados', pg.locator('#dlg input[aria-label^="Alto del techo"]').count() == 1 and pg.locator('#dlg input[aria-label^="Alto en el borde alto"]').count() == 0)
    btn('A una agua').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('«A una agua» guarda tk=1 y el alto del borde alto 1 m más arriba', s.get('tk') == 1 and near(s.get('hb'), 3.6, .001), s)
    tx = pg.inner_text('#dlg')
    ok('salen las preguntas: borde bajo, alto en el borde bajo y alto en el borde alto', '¿Cuál es el borde bajo?' in tx and 'Alto en el borde bajo' in tx and 'Alto en el borde alto' in tx, tx[:400])
    ok('salen los cuatro bordes: Arriba, Derecha, Abajo, Izquierda', all(btn(t).count() == 1 for t in ['Arriba', 'Derecha', 'Abajo', 'Izquierda']))
    fig = lambda: pg.locator('#dlg svg[role="img"]')
    ok('sale el dibujito del cuarto visto desde arriba, con los altos escritos', fig().count() == 1 and '2.6' in fig().text_content() and '3.6' in fig().text_content(), fig().text_content() if fig().count() else '')
    ok('«Arriba» está marcado (borde bajo de siempre)', 'on' in (btn('Arriba').first.get_attribute('class') or '').split())
    btn('Derecha').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('«Derecha» guarda td=1', s.get('td') == 1, s)
    ok('y se marca «Derecha», ya no «Arriba»', 'on' in (btn('Derecha').first.get_attribute('class') or '').split() and 'on' not in (btn('Arriba').first.get_attribute('class') or '').split())
    hbf = pg.locator('#dlg input[aria-label^="Alto en el borde alto"]')
    hbf.fill('3.9'); hbf.dispatch_event('change'); pg.wait_for_timeout(450)
    s = e.S()['rooms'][0]
    ok('escribir 3.9 en el borde alto lo guarda', near(s.get('hb'), 3.9, .001), s)
    lof = pg.locator('#dlg input[aria-label^="Alto en el borde bajo"], #dlg input[aria-label^="Alto del techo"]').first
    lof.fill('2.5'); lof.dispatch_event('change'); pg.wait_for_timeout(450)
    s = e.S()['rooms'][0]
    ok('escribir 2.5 en el borde bajo lo guarda en el alto del cuarto', near(s.get('ht'), 2.5, .001), s)
    ok('el cuarto ya calcula con 2.5 a 3.9 m (derecha baja)', near(at(480, 325), una(1, 2.5, 3.9, 480, 325)) and near(at(230, 325), una(1, 2.5, 3.9, 230, 325)), (at(480, 325), at(230, 325)))
    pg.evaluate("window.__plano.roomDlg('r1')"); pg.wait_for_timeout(300)
    ok('la ventana dice de 2.5 a 3.9', '2.5' in pg.inner_text('#dlg') and '3.9' in pg.inner_text('#dlg'))
    e.shot('techo_una_agua')
    ok('el dibujito cambia al mover el borde bajo: «(bajo)» queda del lado derecho', fig().count() == 1 and '2.5' in fig().text_content() and '3.9' in fig().text_content())
    btn('A dos aguas').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('«A dos aguas» guarda tk=2 y mantiene los altos', s.get('tk') == 2 and near(s.get('hb'), 3.9, .001) and near(s.get('ht'), 2.5, .001), s)
    tx = pg.inner_text('#dlg')
    ok('dos aguas: «Alto en los bordes, los aleros» y «Alto en el centro, la cumbrera»', 'Alto en los bordes' in tx and 'Alto en el centro' in tx, tx[:400])
    ok('la pregunta es hacia dónde corre la cumbrera, con Horizontal y Vertical', '¿Hacia dónde corre la cumbrera?' in tx and btn('Horizontal').count() == 1 and btn('Vertical').count() == 1)
    ok('ya no salen los cuatro bordes', btn('Izquierda').count() == 0)
    btn('Horizontal').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('«Horizontal» deja la cumbrera horizontal (sin td)', s.get('td') is None and near(at(350, 325), 3.9), (s, at(350, 325)))
    btn('Vertical').click(); pg.wait_for_timeout(350)
    ok('«Vertical» guarda td=1: la cumbrera pasa por x=350', e.S()['rooms'][0].get('td') == 1 and near(at(350, 240), 3.9) and near(at(230, 325), dos(1, 2.5, 3.9, 230, 325)))
    e.shot('techo_dos_aguas')
    ok('dos aguas: el dibujito dice «(cumbrera)» con 3.9', fig().count() == 1 and 'cumbrera' in fig().text_content() and '3.9' in fig().text_content(), fig().text_content() if fig().count() else '')
    btn('A una agua').click(); pg.wait_for_timeout(350)
    btn('Izquierda').click(); pg.wait_for_timeout(350)
    btn('A dos aguas').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('de una agua con borde «Izquierda» a dos aguas: la cumbrera vuelve a horizontal', s.get('tk') == 2 and s.get('td') is None, s)
    btn('Plano').click(); pg.wait_for_timeout(350)
    s = e.S()['rooms'][0]
    ok('«Plano» quita tk, td y hb', 'tk' not in s and 'td' not in s and 'hb' not in s and near(s.get('ht'), 2.5, .001), s)
    ok('y el techo vuelve a valer el de toda la casa', at(350, 325) is None and fig().count() == 0)
    # el cuarto exterior no ofrece forma de techo
    pg.click('#dlg button:has-text("Exterior")'); pg.wait_for_timeout(350)
    ok('un cuarto exterior no ofrece «Forma del techo»', 'Forma del techo' not in pg.inner_text('#dlg') and btn('A una agua').count() == 0)
    pg.click('#dlg button:has-text("Interior")'); pg.wait_for_timeout(350)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(250)

    # ---------- 7) deshacer, rehacer, guardado y datos malos
    load(con(sala(ht=2.6)))
    pg.evaluate("window.__plano.roomDlg('r1')"); pg.wait_for_timeout(300)
    btn('A una agua').click(); pg.wait_for_timeout(350)
    ok('antes de deshacer: una agua', e.S()['rooms'][0].get('tk') == 1)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(250)
    pg.click('#bUndo'); pg.wait_for_timeout(300)
    ok('«Deshacer» vuelve al techo plano', 'tk' not in e.S()['rooms'][0] and at(350, 325) is None, e.S()['rooms'][0])
    pg.click('#bRedo'); pg.wait_for_timeout(300)
    ok('«Rehacer» trae de vuelta la inclinación', e.S()['rooms'][0].get('tk') == 1 and at(350, 325) is not None, e.S()['rooms'][0])
    st = pg.evaluate("window.__plano.state()")
    load(json.loads(st))
    ok('al guardar y abrir el plano la inclinación sigue', e.S()['rooms'][0].get('tk') == 1 and near(e.S()['rooms'][0].get('hb'), 3.6, .001) and at(350, 325) is not None, e.S()['rooms'][0])
    for bad, esp in [(dict(tk=4, td=2, hb=3.6), {}), (dict(tk=3, td=1, hb=3.6), {'tk': 3, 'hb': 3.6}), (dict(tk=1, hb=50), {'tk': 1}), (dict(tk=1, hb='x', td=3), {'tk': 1, 'td': 3}),
                     (dict(tk=2, td=2, hb=3.6), {'tk': 2, 'hb': 3.6}), (dict(tk=2, td=1, hb=0.5), {'tk': 2, 'td': 1}), (dict(td=1, hb=3.6), {}),
                     (dict(tk=1, td=1.5, hb=3.123456), {'tk': 1, 'hb': 3.123}), (dict(tk=1, ex=1, hb=3.6), {'ex': 1})]:
        load(con(sala(ht=2.4, **bad)))
        s = e.S()['rooms'][0]
        got = {k: s[k] for k in ('tk', 'td', 'hb', 'ex') if k in s}
        ok('datos malos %s quedan limpios: %s' % (bad, esp), all(got.get(k) == v for k, v in esp.items()) and set(got) == set(esp), got)

    # ---------- 7b) girar y duplicar el cuarto con sus paredes: el borde bajo gira con él
    def girar_todo():
        s = e.S()
        pg.evaluate("(l)=>window.__plano.selmulti(l)", [{'kind': 'wall', 'id': w['id']} for w in s['walls']]); pg.wait_for_timeout(150)
        pg.click('#insp .bt:has-text("Girar")'); pg.wait_for_timeout(250)
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6)))
    girar_todo()
    r1 = e.S()['rooms'][0]
    ok('girar el cuarto 90°: el borde bajo de arriba pasa a la derecha (td=1)', r1.get('tk') == 1 and r1.get('td') == 1, r1)
    ok('y el cuarto sigue calculando con su pendiente (3.0 m en el centro)', near(R()[0]['vol'] / R()[0]['area'], 3.0, .01), R()[0])
    girar_todo(); girar_todo(); girar_todo()
    ok('cuatro giros de 90° lo dejan como estaba (borde bajo arriba)', e.S()['rooms'][0].get('td') is None, e.S()['rooms'][0])
    load(con(sala(ht=2.4, tk=2, td=0, hb=3.6)))
    girar_todo()
    ok('dos aguas: la cumbrera horizontal pasa a vertical al girar 90°', e.S()['rooms'][0].get('td') == 1, e.S()['rooms'][0])
    girar_todo()
    ok('y vuelve a horizontal con otro giro', e.S()['rooms'][0].get('td') is None, e.S()['rooms'][0])
    load(con(sala(ht=2.4, tk=1, td=3, hb=3.6)))
    n0 = len(e.S()['rooms'])
    pg.evaluate("(l)=>window.__plano.selmulti(l)", [{'kind': 'wall', 'id': w['id']} for w in e.S()['walls']]); pg.wait_for_timeout(150)
    pg.click('#insp .bt:has-text("Duplicar")'); pg.wait_for_timeout(300)
    rr = e.S()['rooms']
    ok('al duplicar el cuarto, la copia lleva la misma inclinación', len(rr) == n0 + 1 and all(q.get('tk') == 1 and q.get('td') == 3 and near(q.get('hb'), 3.6, .001) for q in rr), rr)

    # ---------- 8) el nombre del cuarto lleva la línea del techo
    load(con(sala(ht=2.4, tk=1, td=0, hb=3.6)))
    tt = pg.evaluate("Array.from(document.querySelectorAll('svg text')).map(t=>t.textContent).join('|')")
    ok('el dibujo del cuarto dice «techo 2.4 a 3.6 m»', 'techo 2.4 a 3.6' in tt or 'techo 2.40 a 3.60' in tt, tt[:300])
    e.shot('techo_plano')
    ok('sin errores en la página', e.errs == [], e.errs)
    print('FIN')
