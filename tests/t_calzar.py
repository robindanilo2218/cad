"""Que los ambientes calcen: el nuevo se pega a las paredes que hay y ocupa solo el espacio libre; cambiar una medida
de uno ya puesto corre la pared entera; y las paredes chuecas o de sobra se enderezan."""
import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
K = 60          # puntos por metro del plano de prueba
G = 11          # grosor de pared dibujada (px)
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def S(pg): return json.loads(pg.evaluate("window.__plano.state()"))
def rooms(pg): return pg.evaluate("window.__plano.rooms()")
def ids(pg): return {r['n']: r['id'] for r in rooms(pg)}
def arm(pg): return pg.evaluate("window.__plano.arm()")
def wait(pg, t=350): pg.wait_for_timeout(t)
def load(pg, st): pg.evaluate("(s)=>window.__plano.load(s)", st); wait(pg, 300)
def esc(pg):
    pg.evaluate("window.__plano.sdClose && window.__plano.sdClose()"); wait(pg, 200)

def campo(pg, nombre, v):
    c = pg.locator('#sdg input[aria-label="%s"]' % nombre); c.fill(v); c.press('Enter'); wait(pg, 300)
def boton(pg, texto, t=800):
    pg.locator('#sdg button:text-is("%s")' % texto).first.click(); wait(pg, t)

def cajas(pg):
    """el rectángulo por dentro (px) de cada cuarto, y cuántas esquinas tiene"""
    o = {}
    for q in pg.evaluate("window.__plano.rmPolys()"):
        xs = [p[0] for p in q['p']]; ys = [p[1] for p in q['p']]
        o[q['n']] = {'x0': min(xs), 'y0': min(ys), 'x1': max(xs), 'y1': max(ys), 'n': len(q['p'])}
    return o

def dobles(st):
    N = st['nodes']; n = 0
    for i, a in enumerate(st['walls']):
        for b in st['walls'][i + 1:]:
            A, B, C, D = N[a['a']], N[a['b']], N[b['a']], N[b['b']]
            for k, o in (('x', 'y'), ('y', 'x')):
                if abs(A[k] - B[k]) < 2 and abs(C[k] - D[k]) < 2 and abs(A[k] - C[k]) < .9 * G:
                    if min(max(A[o], B[o]), max(C[o], D[o])) - max(min(A[o], B[o]), min(C[o], D[o])) > 4: n += 1
    return n

def chuecas(st):
    N = st['nodes']
    return [w['id'] for w in st['walls'] if min(abs(N[w['a']]['x'] - N[w['b']]['x']), abs(N[w['a']]['y'] - N[w['b']]['y'])) > .4]

def dim(rc, k='w'):
    return round((rc['x1'] - rc['x0']) / K if k == 'w' else (rc['y1'] - rc['y0']) / K, 2)

def nuevo(pg, tipo, w, l):
    if pg.locator('#sdg .armb').count() == 0:      # después de poner uno queda abierta su vista: «+ Ambiente»
        pg.locator('#sdg button', has_text='+ Ambiente').first.click(); wait(pg, 500)
    pg.locator('#sdg .sdchip:text-is("%s")' % tipo).click(); wait(pg, 250)
    campo(pg, 'Ancho por dentro', w); campo(pg, 'Largo por dentro', l)

def poner(pg): boton(pg, 'Poner en el plano')

with sync_playwright() as p:
    e = Ed(p, croquis=False).open(900); pg = e.pg
    pg.evaluate("window.__plano.blank()"); wait(pg, 200)
    base = S(pg); base['par']['un'] = 'm'; base['par']['ht'] = 2.6; base['ppm'] = K
    load(pg, base)

    # ================================================== 1. el vecino mide 4 y se pide 4.05: se empareja
    pg.evaluate("window.__plano.armOpen({})"); wait(pg, 500)
    nuevo(pg, 'Baño', '3', '4'); poner(pg)
    nuevo(pg, 'Dormitorio', '3', '4.05')
    a = arm(pg)
    ok('al pedir 4.05 junto a uno de 4, la vista avisa que queda de 4 para calzar', pg.locator('#sdg .armcalza').count() == 1 and '4 m' in pg.locator('#sdg .armcalza').inner_text(), pg.locator('#sdg .armcalza').all_inner_texts())
    ok('y lo pedido no se pierde (sigue 4.05 en la casilla)', a['l'] == 4.05 and a['pega']['lado'] == 'r', [a['l'], a['pega']])
    poner(pg)
    st = S(pg); c = cajas(pg)
    ok('los dos quedan de cuatro esquinas y del mismo largo', c['Baño']['n'] == 4 and c['Dormitorio']['n'] == 4 and abs(c['Baño']['y1'] - c['Dormitorio']['y1']) < 1, c)
    ok('ninguna pared doble ni chueca', dobles(st) == 0 and not chuecas(st) and pg.evaluate("window.__plano.endCuenta()") == 0, [dobles(st), chuecas(st), pg.evaluate("window.__plano.endCuenta()")])
    ok('las medidas dicen lo que miden', sorted(q['s'] for q in st['dims']) == ['3 m', '3 m', '4 m', '4 m'], [q['s'] for q in st['dims']])
    dos = st

    # ================================================== 2. solo el espacio libre
    load(pg, base)
    pg.evaluate("window.__plano.armOpen({})"); wait(pg, 500)
    nuevo(pg, 'Sala', '3', '3'); poner(pg)
    nuevo(pg, 'Dormitorio', '2', '4'); poner(pg)
    R = ids(pg)
    pg.evaluate("(i)=>window.__plano.armOpen({from:i,side:'abajo'})", R['Sala']); wait(pg, 500)
    nuevo(pg, 'Cocina', '6', '2')
    nota = pg.locator('#sdg .armcalza').all_inner_texts()
    ok('pide 6 de ancho bajo la sala y el dormitorio estorba: avisa que se recorta', nota and 'recort' in nota[0] and 'Dormitorio' in nota[0], nota)
    poner(pg)
    st = S(pg); c = cajas(pg)
    ok('la cocina ocupa solo su parte, sin montarse', 'Cocina' in c and c['Cocina']['n'] == 4 and abs(c['Cocina']['x1'] - c['Sala']['x1']) < 1 and abs(c['Cocina']['x0'] - c['Sala']['x0']) < 1, c)
    ok('el dormitorio sigue como estaba', c['Dormitorio']['n'] == 4 and dim(c['Dormitorio']) == 2 and dim(c['Dormitorio'], 'l') == 4, c['Dormitorio'])
    ok('ninguna pared doble ni chueca', dobles(st) == 0 and not chuecas(st), [dobles(st), chuecas(st)])

    # ---- sin lugar por ese lado
    pg.evaluate("(i)=>window.__plano.armOpen({from:i,side:'derecha'})", R['Sala']); wait(pg, 500)
    n0 = len(rooms(pg)); poner(pg)
    ok('por un lado ocupado no pone nada y lo dice', len(rooms(pg)) == n0 and 'no queda espacio' in pg.locator('#toast').inner_text(), [len(rooms(pg)), pg.locator('#toast').inner_text()])

    # ================================================== 3. cambiar medidas de uno ya puesto
    load(pg, dos)
    R = ids(pg)
    n_ab = len(dos['wins'])
    pg.evaluate("(i)=>window.__plano.armOpen({edit:i})", R['Baño']); wait(pg, 500)
    campo(pg, 'Ancho por dentro', '3.5')
    crece = pg.locator('#sdg .armcrece button.on').all_inner_texts()
    ok('al cambiar el ancho ofrece qué pared se corre, y de entrada la que no comparte', crece == ['La izquierda'], crece)
    boton(pg, 'Guardar cambios')
    st = S(pg); c = cajas(pg)
    ok('el baño queda de 3.50 hacia la izquierda y el dormitorio no cambia', dim(c['Baño']) == 3.5 and dim(c['Dormitorio']) == 3, c)
    ok('conserva sus puertas y ventanas y nada queda doble', len(st['wins']) == n_ab and dobles(st) == 0 and not chuecas(st), [len(st['wins']), n_ab, dobles(st), chuecas(st)])
    ok('los muebles siguen dentro de su cuarto', all(c['Baño']['x0'] - 2 <= o['x'] <= c['Baño']['x1'] + 2 or c['Dormitorio']['x0'] - 2 <= o['x'] <= c['Dormitorio']['x1'] + 2 for o in st['objs']))

    # ---- la pared compartida
    pg.evaluate("(i)=>window.__plano.armOpen({edit:i})", R['Baño']); wait(pg, 500)
    campo(pg, 'Ancho por dentro', '4')
    pg.locator('#sdg .armcrece button:text-is("La derecha")').click(); wait(pg, 300)
    nota = pg.locator('#sdg .armpega .armcalza').all_inner_texts()
    ok('corriendo la pared compartida avisa que también cambia el dormitorio', nota and 'Dormitorio' in nota[0], nota)
    boton(pg, 'Guardar cambios')
    st = S(pg); c = cajas(pg)
    ok('baño 4, dormitorio 2.50, siguen pegados', dim(c['Baño']) == 4 and dim(c['Dormitorio']) == 2.5 and abs(c['Dormitorio']['x0'] - c['Baño']['x1'] - G) < 1.5, c)
    ok('nada doble ni chueco y las aberturas siguen', dobles(st) == 0 and not chuecas(st) and len(st['wins']) == n_ab, [dobles(st), chuecas(st), len(st['wins'])])

    # ---- no deja aplastar al vecino
    pg.evaluate("(i)=>window.__plano.armOpen({edit:i})", R['Baño']); wait(pg, 500)
    campo(pg, 'Ancho por dentro', '8')
    pg.locator('#sdg .armcrece button:text-is("La derecha")').click(); wait(pg, 300)
    nota = pg.locator('#sdg .armpega .armwarn').all_inner_texts()
    ok('si el vecino quedaría demasiado angosto, lo dice', nota and 'Dormitorio' in nota[0], nota)
    boton(pg, 'Guardar cambios')
    c = cajas(pg)
    ok('y el dormitorio se queda en 0.60', dim(c['Dormitorio']) == .6, c)
    pg.locator('#toast button', has_text='Deshacer').click(); wait(pg, 500)
    ok('«Deshacer» regresa todo', dim(cajas(pg)['Baño']) == 4 and dim(cajas(pg)['Dormitorio']) == 2.5, cajas(pg))

    # ---- el largo, desde una medida del plano
    esc(pg); load(pg, dos)
    d = [q for q in dos['dims'] if abs(q['x1'] - q['x2']) < 1]
    ok('hay una medida parada en el plano', bool(d))
    pg.evaluate("(i)=>window.__plano.selDim(i)", d[0]['id']); wait(pg, 400)
    f = pg.locator('#insp label.dimcuarto input')
    ok('al elegir la medida sale el «Largo» del cuarto', f.count() == 1 and 'Largo de «' in pg.locator('#insp label.dimcuarto').inner_text(), f.count())
    if f.count():
        f.fill('4.5'); f.press('Enter'); wait(pg, 600)
        c = cajas(pg); st = S(pg)
        ok('el cuarto queda de 4.50 y la medida lo dice', 4.5 in (dim(c['Baño'], 'l'), dim(c['Dormitorio'], 'l')) and any(q['s'] == '4.5 m' for q in st['dims']), [c, [q['s'] for q in st['dims']]])
        ok('nada doble ni chueco', dobles(st) == 0 and not chuecas(st), [dobles(st), chuecas(st)])
    ok('sin errores en la consola', not e.errs, e.errs)

    # ================================================== 4. un plano que ya está chueco
    mal = json.loads(json.dumps(dos)); N = mal['nodes']
    c = None
    load(pg, dos); c = cajas(pg)
    # el dormitorio baja 9 cm su pared de abajo (con su escaloncito) y queda una puntita suelta
    yb = c['Baño']['y1'] + G / 2; xm = c['Baño']['x1'] + G / 2
    abajo = [w for w in mal['walls'] if abs(N[w['a']]['y'] - yb) < 2 and abs(N[w['b']]['y'] - yb) < 2 and min(N[w['a']]['x'], N[w['b']]['x']) > xm - 2]
    ok('(la prueba encontró la pared de abajo del dormitorio)', len(abajo) == 1, len(abajo))
    w = abajo[0]
    k = w['a'] if abs(N[w['a']]['x'] - xm) < 2 else w['b']
    otro = w['b'] if w['a'] == k else w['a']
    jy = .09 * K; med = (N[k]['x'] + N[otro]['x']) / 2
    N['j1'] = {'x': med, 'y': N[k]['y']}
    N['j2'] = {'x': med, 'y': N[k]['y'] + jy}
    N[otro]['y'] += jy
    mal['walls'] = [q for q in mal['walls'] if q['id'] != w['id']] + [{'id': w['id'], 'a': k, 'b': 'j1'}, {'id': 'wj', 'a': 'j1', 'b': 'j2'}, {'id': 'wk', 'a': 'j2', 'b': otro}]
    N['cola'] = {'x': N[otro]['x'] + .18 * K, 'y': N[otro]['y']}
    mal['walls'].append({'id': 'wc', 'a': otro, 'b': 'cola'})
    for v in mal['wins']:      # la puerta de esa pared queda en el primer tramo
        if v['w'] == w['id']: v['off'] = 4; v['len'] = min(v['len'], abs(med - N[k]['x']) - 8)
    load(pg, mal)
    m = cajas(pg)
    ok('el plano chueco: el dormitorio ya no es de cuatro esquinas', m['Dormitorio']['n'] > 4 and pg.evaluate("window.__plano.endCuenta()") > 0, [m['Dormitorio']['n'], pg.evaluate("window.__plano.endCuenta()")])
    pg.evaluate("window.__plano.endBoton()"); wait(pg, 500)
    st = S(pg); c = cajas(pg)
    ok('«Enderezar paredes» quita el escalón y la puntita', c['Dormitorio']['n'] == 4 and c['Baño']['n'] == 4 and not any(w['id'] in ('wj', 'wc') for w in st['walls']) and pg.evaluate("window.__plano.endCuenta()") == 0, [c, pg.evaluate("window.__plano.endCuenta()")])
    ok('nada doble ni chueco', dobles(st) == 0 and not chuecas(st), [dobles(st), chuecas(st)])
    # ---- y «Editar» lo endereza solo
    load(pg, mal)
    pg.evaluate("(i)=>window.__plano.armOpen({edit:i})", ids(pg)['Dormitorio']); wait(pg, 700)
    ok('«Editar» abre el cuarto chueco (lo endereza primero)', arm(pg)['edit'] == ids(pg)['Dormitorio'] and abs(arm(pg)['w'] - 3) < .02 and cajas(pg)['Dormitorio']['n'] == 4 and pg.locator('#sdg input[aria-label="Ancho por dentro"]').count() == 1, arm(pg))
    esc(pg)
    ok('sin errores en la consola (chuecas)', not e.errs, e.errs)

    # ================================================== 5. en la casa de ejemplo: cambiar medidas no rompe nada
    e.b.close()
    e = Ed(p, croquis=False).open(1500); pg = e.pg
    casa = S(pg); probados = 0; rotos = []
    for hoja in range(3):
        load(pg, casa)
        pg.evaluate("(i)=>window.__plano.goHoja(i)", hoja); wait(pg, 300)
        base_h = S(pg)
        nombres = [r['n'] for r in rooms(pg) if r.get('ok')]
        for r in [r for r in rooms(pg) if r.get('ok')]:
            for campo_n, delta in (('Ancho por dentro', .2), ('Largo por dentro', -.2)):
                load(pg, base_h)
                pg.evaluate("(i)=>window.__plano.armOpen({edit:i})", r['id']); wait(pg, 120)
                a = arm(pg)
                if a.get('edit') != r['id']:
                    esc(pg); continue
                v = (a['w'] if campo_n.startswith('Ancho') else a['l']) + delta
                if v < .8: esc(pg); continue
                c_in = pg.locator('#sdg input[aria-label="%s"]' % campo_n); c_in.fill('%.2f' % v); c_in.press('Enter'); wait(pg, 80)
                pg.locator('#sdg button:text-is("Guardar cambios")').click(); wait(pg, 250)
                probados += 1
                despues = [q['n'] for q in rooms(pg) if q.get('ok')]
                if sorted(despues) != sorted(nombres): rotos.append([hoja, r['n'], campo_n, sorted(set(nombres) - set(despues))])
                esc(pg)
    ok('en la casa de ejemplo se cambiaron medidas y ningún cuarto se perdió', probados >= 8 and not rotos, [probados, rotos])
    ok('sin errores en la consola (ejemplo)', not e.errs, e.errs)
    e.b.close()
