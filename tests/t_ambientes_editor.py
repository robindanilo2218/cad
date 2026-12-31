import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# El editor de muebles de «Ambientes», las paredes internas con sus áreas, «Enderezar paredes» y el ambiente nuevo arriba, abajo o a un lado.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
M = 75; X0, Y0 = 150, 200

def cuarto(w, h):
    X1, Y1 = X0 + w * M, Y0 + h * M
    return {'nodes': {'n1': {'x': X0 - 6, 'y': Y0 - 6}, 'n2': {'x': X1 + 6, 'y': Y0 - 6}, 'n3': {'x': X1 + 6, 'y': Y1 + 6}, 'n4': {'x': X0 - 6, 'y': Y1 + 6}},
            'walls': [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}],
            'wins': [{'id': 'v1', 'w': 'w3', 'off': w * M * .5, 'len': .9 * M, 'k': 'd'}], 'syms': [], 'txts': [], 'dims': [], 'rooms': [], 'objs': [], 'ppm': M}

def chueco():
    # dos cuartos de 3 × 4 m pegados; el de la derecha inclinado unos 3 cm, con puerta, toma, closet contra la pared de abajo y sus dos medidas
    e = 5.625
    x0, x1, x2 = X0, X0 + 3 * M + 2 * e, X0 + 6 * M + 3 * e
    y0, y1 = Y0, Y0 + 4 * M + 2 * e
    N = {'a': {'x': x0, 'y': y0}, 'b': {'x': x1, 'y': y0}, 'c': {'x': x1, 'y': y1}, 'd': {'x': x0, 'y': y1}, 'f': {'x': x2, 'y': y0 + 2.6}, 'g': {'x': x2 + 1.2, 'y': y1 - 2.2}}
    W = [{'id': 'w1', 'a': 'a', 'b': 'b'}, {'id': 'w2', 'a': 'b', 'b': 'c'}, {'id': 'w3', 'a': 'c', 'b': 'd'}, {'id': 'w4', 'a': 'd', 'b': 'a'},
         {'id': 'w5', 'a': 'b', 'b': 'f'}, {'id': 'w6', 'a': 'f', 'b': 'g'}, {'id': 'w7', 'a': 'g', 'b': 'c'}]
    return {'nodes': N, 'walls': W, 'wins': [{'id': 'v1', 'w': 'w7', 'off': 20, 'len': .8 * M, 'k': 'd'}],
            'syms': [{'id': 's1', 't': 't120', 'x': x2 - 9, 'y': y0 + 180, 'on': 1, 'tg': [14, -13, 'start']}], 'txts': [],
            'dims': [{'id': 'd1', 'x1': x0 + e, 'y1': y0 - 26, 'x2': x1 - e, 'y2': y0 - 26, 's': '3 m', 'sz': 16},
                     {'id': 'd2', 'x1': x1 + e, 'y1': y0 - 23, 'x2': x2 - e, 'y2': y0 - 23, 's': '3 m', 'sz': 16}],
            'rooms': [{'id': 'r1', 'n': 'Baño', 'x': X0 + 1.5 * M, 'y': Y0 + 2 * M}, {'id': 'r2', 'n': 'Dormitorio', 'x': X0 + 4.5 * M, 'y': Y0 + 2 * M}],
            'objs': [{'id': 'o1', 't': 'arm', 'x': x1 + e + 1.2 * M / 2 + .3, 'y': y1 - e - .6 * M / 2 - 1.2, 'w': 1.2 * M, 'h': .6 * M, 'rot': 180}], 'ppm': M, 'par': {'un': 'm'}}

def torcidas(S):
    out = []
    for w in S['walls']:
        A, B = S['nodes'][w['a']], S['nodes'][w['b']]
        if min(abs(B['x'] - A['x']), abs(B['y'] - A['y'])) > .3: out.append(w['id'])
    return out

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, full=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def wait(ms=300): pg.wait_for_timeout(ms)
    def objs(): return e.S().get('objs', [])

    # ---------- muebles dentro del ambiente ----------
    api("j=>window.__plano.load(j)", json.dumps(cuarto(6, 4.5))); wait()
    api("window.__plano.roomsAuto()"); wait(150)
    api("window.__plano.ambOpen(null,'planta')"); wait(500)
    pg.click('#sdg button:has-text("+ Agregar muebles")'); wait(250)
    pg.fill('#sdg input.mpi', 'sofá 3'); wait(150)
    pg.locator('#sdg .pal .pb').first.click(); wait()
    O = objs()
    ok('buscar «sofá 3» y tocarlo lo pone contra una pared', len(O) == 1 and O[0]['t'] == 'sofa' and (abs(O[0]['y'] - Y0 - O[0]['h'] / 2) < 8 or abs(O[0]['y'] + O[0]['h'] / 2 - Y0 - 4.5 * M) < 8 or O[0].get('rot', 0) % 180 == 90), O)
    ok('queda elegido con sus botones', pg.locator('#sdg .ambselh b').count() == 1 and pg.locator('#sdg .ambnud').count() == 1)
    y = objs()[0]['y']; x = objs()[0]['x']
    pg.click('#sdg .ambnud button[aria-label^="Mover 10 cm a la derecha"]'); wait(200)
    ok('la flecha lo corre 10 cm', abs(objs()[0]['x'] - x - .1 * M) < .6 or abs(objs()[0]['y'] - y) > .6, (x, objs()[0]['x']))
    pg.click('#sdg .ambsel button:has-text("Duplicar")'); wait(200)
    O = objs()
    ok('«Duplicar» pone la copia al lado, sin montarse', len(O) == 2 and (abs(O[0]['x'] - O[1]['x']) > 10 or abs(O[0]['y'] - O[1]['y']) > 10), [(o['x'], o['y']) for o in O])
    pg.click('#sdg .ambsel button:has-text("Borrar")'); wait(200)
    ok('«Borrar» quita la elegida', len(objs()) == 1)

    # ---------- pared interna: divide en dos cuartos con sus áreas ----------
    pg.click('#sdg button:has-text("+ Pared interna")'); wait(350)
    pg.click('#sdg .sdbox button:has-text("Ponerla")'); wait(500)
    S = e.S()
    zonas = sorted((r.get('n'), r.get('zona')) for r in S.get('rooms', []))
    ok('la pared de block parte el cuarto en dos, uno común y otro privado, con puerta', len(S['walls']) == 7 and sorted(z for _, z in zonas) == ['c', 'p'] and sum(1 for v in S['wins'] if v.get('k') == 'd') == 2, (len(S['walls']), zonas, S['wins']))
    ok('las paredes quedan derechas', torcidas(S) == [] and api("window.__plano.endCuenta()") == 0, (torcidas(S), api("window.__plano.endCuenta()")))
    pg.click('#sdg button:has-text("+ Pared interna")'); wait(300)
    pg.click('#sdg .sdbox [data-tipo="dlistones"]'); wait(150)
    pg.click('#sdg .sdbox button:has-text("Con paso")'); wait(150)
    n = len(objs())
    pg.click('#sdg .sdbox button:has-text("Ponerla")'); wait(500)
    ok('un divisor de listones con paso son dos tramos', len(objs()) == n + 2, (n, len(objs())))
    api("window.__plano.sdClose()"); wait(300)

    # ---------- enderezar ----------
    api("j=>window.__plano.load(j)", json.dumps(chueco())); wait()
    antes = e.S()
    ok('un plano chueco se nota: 3 paredes', api("window.__plano.endCuenta()") == 3 and len(torcidas(antes)) == 3, (api("window.__plano.endCuenta()"), torcidas(antes)))
    rv = [x for x in api("window.__plano.revisar()") if x['c'] == 'chueca']
    ok('y «Revisar» lo dice y ofrece arreglarlo', len(rv) == 1 and rv[0]['fix'] and '3 paredes' in rv[0]['t'], rv)
    api("window.__plano.roomDlg('r2')"); wait(300)
    pg.click('#dlg button:has-text("Enderezar paredes")'); wait(500)
    S = e.S(); N = S['nodes']
    ok('quedan derechas y los dos cuartos en la misma línea', torcidas(S) == [] and api("window.__plano.endCuenta()") == 0 and abs(N['a']['y'] - N['f']['y']) < .1 and abs(N['d']['y'] - N['g']['y']) < .1 and len(S['walls']) == 7, (torcidas(S), N))
    d1, d2 = S['dims']
    ok('las dos medidas quedan derechas y a la misma altura', d1['y1'] == d1['y2'] == d2['y1'] == d2['y2'], (d1, d2))
    ok('la toma sigue a su pared y la puerta sigue en la suya', abs((S['syms'][0]['x'] - N['g']['x']) - (antes['syms'][0]['x'] - antes['nodes']['g']['x'])) < 1 and S['wins'][0]['w'] == 'w7', (S['syms'], S['wins']))
    ok('avisa y deja deshacer', 'Enderecé' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#toast button:has-text("Deshacer")'); wait(300)
    ok('«Deshacer» lo regresa como estaba', e.S()['nodes'] == antes['nodes'], e.S()['nodes'])

    # ---------- ambiente nuevo arriba, abajo o a un lado ----------
    api("window.__plano.roomDlg('r2')"); wait(300)
    lados = pg.eval_on_selector_all('#dlg .ambcruz button', 'els=>els.map(b=>b.dataset.lado)')
    ok('la tarjeta del cuarto trae los cuatro lados en cruz', sorted(lados) == ['abajo', 'arriba', 'derecha', 'izquierda'], lados)
    pg.click('#dlg .ambcruz [data-lado=abajo]'); wait(500)
    ok('«Abajo» abre el armador pegado abajo de ese cuarto', (api("window.__plano.arm()").get('pega') or {}).get('lado') == 'd' and api("window.__plano.arm()")['pega']['id'] == 'r2', api("window.__plano.arm()").get('pega'))
    pg.click('#sdg .seg.armlado button:has-text("Derecha")'); wait(300)
    ok('ahí mismo se cambia a la derecha', api("window.__plano.arm()")['pega']['lado'] == 'r', api("window.__plano.arm()")['pega'])
    n = len(e.S()['rooms'])
    pg.click('#sdg .dbfoot button:has-text("Poner en el plano")'); wait(700)
    S = e.S()
    ok('queda el cuarto nuevo pegado; como el de al lado estaba chueco, primero lo endereza y lo dice', len(S['rooms']) == n + 1 and torcidas(S) == [] and 'enderecé' in pg.inner_text('#toast'), (len(S['rooms']), torcidas(S), pg.inner_text('#toast')))
    pg.click('#toast button:has-text("Deshacer")'); wait(400)
    ok('un solo «Deshacer» quita el cuarto nuevo y deja el plano como estaba', e.S()['nodes'] == antes['nodes'] and len(e.S()['rooms']) == n, (len(e.S()['rooms']), e.S()['nodes']))

    # ---------- los tipos de ambiente nuevos ----------
    def poner(tipo, medidas=None):
        api("window.__plano.sdClose()"); wait(120); api("window.__plano.blank()"); wait(150)
        api("window.__plano.armOpen({})"); wait(250)
        pg.click('#sdg .sdchip:text-is("%s")' % tipo); wait(150)
        if medidas:
            pg.fill('#sdg input[aria-label="Ancho por dentro"]', medidas); pg.press('#sdg input[aria-label="Ancho por dentro"]', 'Enter'); wait(200)
        pg.click('#sdg .dbfoot button:has-text("Poner en el plano")'); wait(500)
        return e.S()
    def muebles(S): return sorted(o['t'] for o in S.get('objs', []))
    def sims(S): return sorted(s['t'] for s in S['syms'])

    for tipo, esperados in [('Gradas', ['gra']), ('Cochera', ['bici', 'carro']), ('Estudio', ['escr', 'librero', 'sillaof']), ('Bodega', ['librero', 'librero']),
                            ('Vestidor', ['arm', 'arm', 'espejo']), ('Sala-comedor', ['mesa', 'muetv', 'silla', 'silla', 'silla', 'silla', 'sofa']),
                            ('Porche', ['bancaj', 'planta']), ('Terraza', ['jardinera', 'jardinera', 'mesajar']), ('Patio', ['jardinera', 'pila', 'tende']),
                            ('Local', ['librero', 'mostrador', 'vitrina'])]:
        S = poner(tipo)
        ok('«%s» queda con sus cuatro paredes, su entrada y sus muebles' % tipo, len(S['walls']) == 4 and len(S['wins']) >= 1 and muebles(S) == esperados and 'luz' in sims(S), (len(S['walls']), muebles(S), sims(S)))
        ok('«%s» sin montarse en sí mismo: sale como %s' % (tipo, 'exterior' if tipo in ('Porche', 'Terraza', 'Patio') else 'interior'), bool(S['rooms'][0].get('ex')) == (tipo in ('Porche', 'Terraza', 'Patio')), S['rooms'])
    S = poner('Gradas')
    ok('las gradas traen interruptor de 3 vías arriba y abajo', sims(S) == ['luz', 'sw3', 'sw3'] and S['objs'][0].get('n') == 'Sube', (sims(S), S['objs']))
    ys = sorted(s['y'] for s in S['syms'] if s['t'] == 'sw3')
    ok('uno en cada punta', ys[1] - ys[0] > 2.5 * M, ys)
    S = poner('Pasillo')
    ok('el pasillo largo trae dos de 3 vías y una toma', sims(S) == ['luz', 'sw3', 'sw3', 't120'], sims(S))
    S = poner('Pasillo', '3 x 1.2')
    A = [S['walls'][[w['id'] for w in S['walls']].index(v['w'])] for v in S['wins']]
    vertical = all(abs(S['nodes'][w['a']]['x'] - S['nodes'][w['b']]['x']) < 1 for w in A)
    ok('un pasillo acostado queda abierto en sus puntas, no en los lados largos', len(A) == 2 and vertical, (S['wins'], S['nodes']))

    ok('sin errores en la página', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs)
    e.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
