import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# «Editar o mover» un ambiente, el techo con sus láminas (1, 2, 4 aguas y terraza) y el mini mapa.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
M = 75; X0, Y0 = 150, 200; HALF = 5.5

def plano(rects, extra=None):
    """cuartos sueltos o pegados dados por su interior (x, y, ancho, largo en metros desde X0, Y0)"""
    N, W, R = {}, [], []
    def node(x, y):
        for k, n in N.items():
            if abs(n['x'] - x) < .5 and abs(n['y'] - y) < .5: return k
        k = 'n%d' % (len(N) + 1); N[k] = {'x': x, 'y': y}; return k
    for i, (n, x, y, w, l) in enumerate(rects):
        a, b = X0 + x * M - HALF, Y0 + y * M - HALF
        c, d = a + w * M + 2 * HALF, b + l * M + 2 * HALF
        q = [node(a, b), node(c, b), node(c, d), node(a, d)]
        for j in range(4): W.append({'id': 'w%d' % (len(W) + 1), 'a': q[j], 'b': q[(j + 1) % 4]})
        R.append({'id': 'r%d' % (i + 1), 'n': n, 'x': (a + c) / 2, 'y': (b + d) / 2})
    S = {'nodes': N, 'walls': W, 'wins': [], 'syms': [], 'txts': [], 'dims': [], 'rooms': R, 'objs': [], 'ppm': M, 'seq': 900}
    S.update(extra or {})
    return S

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, full=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def wait(ms=300): pg.wait_for_timeout(ms)
    def rooms(): return {r['n']: r for r in api("window.__plano.rooms()")}
    def caja(n):
        S = e.S(); r = [q for q in S['rooms'] if q['n'] == n][0]
        x, y = r['x'], r['y']
        xs = sorted({round(N['x'], 1) for N in S['nodes'].values()}); ys = sorted({round(N['y'], 1) for N in S['nodes'].values()})
        def vertical(v):   # hay pared vertical en x=v a la altura y
            return any(abs(S['nodes'][w['a']]['x'] - v) < 1 and abs(S['nodes'][w['b']]['x'] - v) < 1 and min(S['nodes'][w['a']]['y'], S['nodes'][w['b']]['y']) - 1 <= y <= max(S['nodes'][w['a']]['y'], S['nodes'][w['b']]['y']) + 1 for w in S['walls'])
        def horizontal(v):
            return any(abs(S['nodes'][w['a']]['y'] - v) < 1 and abs(S['nodes'][w['b']]['y'] - v) < 1 and min(S['nodes'][w['a']]['x'], S['nodes'][w['b']]['x']) - 1 <= x <= max(S['nodes'][w['a']]['x'], S['nodes'][w['b']]['x']) + 1 for w in S['walls'])
        return (max(v for v in xs if v < x and vertical(v)), max(v for v in ys if v < y and horizontal(v)),
                min(v for v in xs if v > x and vertical(v)), min(v for v in ys if v > y and horizontal(v)))
    def dentro(o, b, m=8): return b[0] - m < o['x'] < b[2] + m and b[1] - m < o['y'] < b[3] + m
    def poner(tipo, o='{}'):
        api("window.__plano.armOpen(%s)" % o); wait()
        pg.click('#sdg .sdchip:text-is("%s")' % tipo); wait(150)
        pg.click('#sdg .dbfoot button:has-text("Poner en el plano")'); wait(600)
    def guardar(): pg.click('#sdg .dbfoot button:has-text("Guardar cambios")'); wait(700)
    def editar(n):
        api("window.__plano.sdClose()"); wait(100)
        api("window.__plano.armOpen({edit:'%s'})" % rooms()[n]['id']); wait(350)

    # ---------- editar o mover ----------
    api("window.__plano.blank()"); wait()
    poner('Dormitorio')
    poner('Baño', "{from:'%s',side:'derecha'}" % rooms()['Dormitorio']['id'])
    api("window.__plano.sdClose()"); wait(150)
    S0 = e.S(); bid = rooms()['Baño']['id']; a_dorm = rooms()['Dormitorio']['area']; a_bano = rooms()['Baño']['area']
    api("window.__plano.roomDlg('%s')" % bid); wait(400)
    ok('la tarjeta del cuarto trae «Editar o mover»', pg.locator('#dlg button:text-is("Editar o mover")').count() == 1)
    pg.click('#dlg button:text-is("Editar o mover")'); wait(400)
    A = api("window.__plano.arm()")
    ok('abre con sus medidas, su puerta y su ventana', A['edit'] and abs(A['w'] - 1.8) < .01 and abs(A['l'] - 2.4) < .01 and sorted(o['k'] for o in A['ops']) == ['d', 'v'], (A.get('w'), A.get('l'), A.get('ops')))
    ok('sin fichas de tipo ni «Con muebles», y con «Guardar cambios»', pg.locator('#sdg .sdchip').count() == 0 and pg.locator('#sdg button:has-text("Con muebles")').count() == 0 and pg.locator('#sdg button:has-text("Guardar cambios")').count() == 1)
    ok('dice junto a cuál está', 'Dormitorio' in pg.inner_text('#sdg .armpega'))
    guardar()
    S1 = e.S()
    ok('guardar sin cambiar nada deja todo igual', len(S1['walls']) == len(S0['walls']) and len(S1['wins']) == len(S0['wins']) and len(S1['objs']) == len(S0['objs']) and len(S1['syms']) == len(S0['syms']) and len(S1['dims']) == len(S0['dims']),
       [(len(S0[k]), len(S1[k])) for k in ('walls', 'wins', 'objs', 'syms', 'dims')])
    mov = max(math.hypot(a['x'] - b['x'], a['y'] - b['y']) for a in S0['objs'] for b in S1['objs'] if a['id'] == b['id'])
    ok('los muebles no se mueven', mov < 1.5, mov)

    editar('Baño')
    pg.fill('#sdg input[aria-label="Ancho por dentro"]', '2.2'); pg.press('#sdg input[aria-label="Ancho por dentro"]', 'Enter'); wait(300)
    guardar()
    R = rooms()
    ok('más ancho: cambia el área y el de al lado no', abs(R['Baño']['area'] - 2.2 * 2.4) < .05 and abs(R['Dormitorio']['area'] - a_dorm) < .05 and R['Baño']['ok'], (R['Baño']['area'], R['Dormitorio']['area']))
    b = caja('Baño'); bn = [o for o in e.S()['objs'] if o['t'] in ('inod', 'duch', 'lava')]
    ok('sus muebles siguen adentro', len(bn) == 3 and all(dentro(o, b) for o in bn), (b, [(o['t'], o['x'], o['y']) for o in bn]))
    ok('su nombre y número de cuarto se conservan', rooms()['Baño']['id'] == bid)

    antes = e.S()
    editar('Baño')
    pg.click('#sdg .edjunta button:text-is("Dormitorio")'); wait(300)
    pr = api("window.__plano.arm().pega")
    ok('al elegir a cuál pegarlo propone otro lado, sin tapar nada', pr['lado'] != 'r' and pr['id'] != bid and 'quedaría dando' not in pg.inner_text('#sdg .armpega') and 'se monta' not in pg.inner_text('#sdg .armpega'), (pr, pg.inner_text('#sdg .armpega')))
    pg.click('#sdg .armlado button:text-is("Abajo")'); wait(300)
    pg.click('#sdg .armpega .seg:not(.armlado) button:text-is("Derecha")'); wait(300)
    ok('avisa que ninguna puerta daría al otro y ofrece pasarla', pg.locator('#sdg button:has-text("Pasar la puerta")').count() == 1)
    pg.click('#sdg button:has-text("Pasar la puerta")'); wait(300)
    ok('la puerta pasa a la pared compartida', [o for o in api("window.__plano.arm().ops") if o['k'] == 'd'][0]['lado'] == 'u')
    guardar()
    R = rooms(); S2 = e.S()
    bd, bb = caja('Dormitorio'), caja('Baño')
    ok('el baño queda abajo del dormitorio', R['Baño']['ok'] and R['Dormitorio']['ok'] and abs(bb[1] - bd[3]) < 2, (bd, bb))
    ok('las áreas no cambian', abs(R['Baño']['area'] - 2.2 * 2.4) < .05 and abs(R['Dormitorio']['area'] - a_dorm) < .05)
    ok('siguen las mismas puertas y ventanas', len(S2['wins']) == len(antes['wins']), (len(antes['wins']), len(S2['wins'])))
    bn = [o for o in S2['objs'] if o['t'] in ('inod', 'duch', 'lava')]
    ok('los muebles se fueron con él', len(S2['objs']) == len(antes['objs']) and all(dentro(o, bb) for o in bn), [(o['t'], o['x'], o['y']) for o in bn])
    ok('la toma del baño también', all(dentro(s, bb, 14) for s in S2['syms'] if s['t'] == 'gfci'))
    ok('no quedan paredes del lugar viejo', not any(S2['nodes'][w['a']]['x'] > bd[2] + 3 or S2['nodes'][w['b']]['x'] > bd[2] + 3 for w in S2['walls']), bd)
    pg.evaluate("document.getElementById('bUndo').click()"); wait(400)
    S3 = e.S()
    ok('«Atrás» lo regresa', json.dumps(S3['walls'], sort_keys=True) == json.dumps(antes['walls'], sort_keys=True) and json.dumps(S3['objs'], sort_keys=True) == json.dumps(antes['objs'], sort_keys=True))

    # paredes internas: se van con su cuarto
    S = plano([('Uno', 0, 0, 3, 3), ('Dos', 4, 0, 3, 3)])
    y = Y0 + 1.5 * M
    S['nodes']['ma'] = {'x': X0 + 4 * M - HALF, 'y': y}; S['nodes']['mb'] = {'x': X0 + 5.5 * M, 'y': y}
    S['walls'].append({'id': 'w50', 'a': 'ma', 'b': 'mb', 'mat': 'yeso'})
    S['rooms'][1]['y'] = Y0 + 2.4 * M
    api("window.__plano.load(%s)" % json.dumps(S)); wait(300)
    editar('Dos')
    pg.click('#sdg .edjunta button:text-is("Uno")'); wait(300)
    guardar()
    S2 = e.S(); b1, b2 = caja('Uno'), caja('Dos')
    mid = [(S2['nodes'][w['a']], S2['nodes'][w['b']], w) for w in S2['walls']]
    inter = [(a, c, w) for a, c, w in mid if b2[0] + 3 < (a['x'] + c['x']) / 2 < b2[2] - 3 and b2[1] + 3 < (a['y'] + c['y']) / 2 < b2[3] - 3]
    ok('la pared interna se movió con su cuarto, con su material', len(inter) == 1 and inter[0][2].get('mat') == 'yeso' and abs(b2[1] - b1[3]) < 2, (b1, b2, len(inter)))

    # un cuarto que no es rectángulo no se edita aquí
    L = {'nodes': {k: {'x': X0 + x * M, 'y': Y0 + y * M} for k, (x, y) in {'a': (0, 0), 'b': (4, 0), 'c': (4, 2), 'd': (2, 2), 'e': (2, 4), 'f': (0, 4)}.items()},
         'walls': [{'id': 'w%d' % i, 'a': a, 'b': b} for i, (a, b) in enumerate([('a', 'b'), ('b', 'c'), ('c', 'd'), ('d', 'e'), ('e', 'f'), ('f', 'a')])],
         'wins': [], 'syms': [], 'txts': [], 'dims': [], 'rooms': [{'id': 'r1', 'n': 'Ele', 'x': X0 + M, 'y': Y0 + M}], 'objs': [], 'ppm': M}
    api("window.__plano.load(%s)" % json.dumps(L)); wait(300)
    api("window.__plano.sdClose()"); api("window.__plano.armOpen({edit:'r1'})"); wait(300)
    ok('con forma de L avisa y no abre el editor', 'rectángulo' in pg.inner_text('#toast') and not api("window.__plano.arm().edit"))
    api("window.__plano.armOpen({})"); wait(300)
    ok('armar uno nuevo después sigue normal', pg.locator('#sdg button:has-text("Poner en el plano")').count() == 1 and pg.locator('#sdg .sdchip').count() > 10)
    api("window.__plano.sdClose()"); wait(100)

    # ---------- techo ----------
    api("window.__plano.load(%s)" % json.dumps(plano([('Sala', 0, 0, 6, 4)]))); wait(300)
    api("window.__plano.ambOpen('r1','techo')"); wait(500)
    def cab(): return pg.inner_text('#sdg .techon').replace('\n', ' | ')
    def tabla(i=0): return dict(x.split('\t') for x in pg.inner_text('#sdg .obrat >> nth=%d' % i).split('\n') if '\t' in x)
    def forma(t): pg.click('#sdg .thseg button:text-is("%s")' % t); wait(300)
    W = 6 + 4 * HALF / M; Lr = 4 + 4 * HALF / M; A, B = W + .8, Lr + .8; f = math.sqrt(1.04)
    ok('«Techo» está en Ambientes y en la fila cabe', pg.locator('#sdg .ambtabs button:text-is("Techo")').count() == 1 and len({round(x['y']) for x in [pg.locator('#sdg .ambtabs button').nth(i).bounding_box() for i in range(7)]}) == 1)
    ok('mide por fuera', abs(float(pg.input_value('#sdg input[aria-label="Ancho por fuera"]')) - W) < .006 and abs(float(pg.input_value('#sdg input[aria-label="Largo por fuera"]')) - Lr) < .006)
    # 2 aguas: columnas a lo largo del alero, el agua baja la mitad del ancho corto
    col = math.ceil(A / .7); s = B / 2 * f; t = tabla()
    ok('2 aguas: láminas de 10 pies', cab().startswith('%d láminas' % (2 * col)) and t.get('Láminas de 10 pies (3.05 m)') == str(2 * col), (cab(), col, s))
    lineas = math.ceil(s - 1e-6) + 1
    ok('2 aguas: capote, costaneras y tornillos', t.get('Capote de 8 pies (cumbrera)') == str(math.ceil(A / 2.29)) and t.get('Costaneras de 6 m') == str(math.ceil(2 * lineas * A * 1.05 / 6)) and t.get('Tornillos con empaque') == '≈ %d' % (math.ceil((2 * lineas * col * 5 + math.ceil(A / 2.29) * 8) / 10) * 10), t)
    forma('1 agua'); s1 = B * f; t = tabla()
    ok('1 agua: cada columna lleva dos láminas traslapadas', s1 > 3.66 and cab().startswith('%d láminas' % (2 * col)) and not any(k.startswith('Capote') for k in t), (cab(), s1))
    forma('4 aguas'); t = tabla(); run = B / 2
    limas = abs(A - B) + 4 * math.sqrt(2 * run * run + (run * .2) ** 2)
    ok('4 aguas: capote de cumbrera y limatones', t.get('Capote de 8 pies (cumbrera y limatones)') == str(math.ceil(limas / 2.29)), (t, limas))
    n4 = int(cab().split()[0]); area = A * B * f
    largos = {'6 pies (1.83 m)': 1.83, '8 pies (2.44 m)': 2.44, '10 pies (3.05 m)': 3.05, '12 pies (3.66 m)': 3.66}
    comprado = sum(float(v) * largos[k.replace('Láminas de ', '')] * .7 for k, v in t.items() if k.startswith('Láminas de'))
    ok('4 aguas: alcanza y no se pasa de desperdicio', area < comprado < area * 1.4, (area, comprado, n4))
    forma('Terraza'); t = tabla(); at = (W + .2) * (Lr + .2)
    ok('terraza: losa, cemento y varillas', cab().startswith('%d sacos' % math.ceil(at * .1 * 1.05 * 8.5)) and t.get('Losa', '').startswith('%.2f' % at) and t.get('Varillas 3/8" de 6 m, cada 20 cm', '').startswith('≈'), (cab(), at, t))
    forma('2 aguas')
    pg.click('#sdg .thseg button:text-is("Troquelada")'); wait(300)
    ok('troquelada: menos columnas, más anchas', cab().startswith('%d láminas' % (2 * math.ceil(A / 1.01))), cab())
    pg.click('#sdg .thseg button:text-is("Ondulada")'); wait(300)
    pg.click('#sdg button:has-text("10 pies")'); wait(300)
    ok('sin las de 10 pies usa otro largo', 'de 10 pies' not in cab() and e.S()['techo']['lg'] == [6, 8, 12], (cab(), e.S().get('techo')))
    pg.click('#sdg button:has-text("10 pies")'); wait(300)
    pg.click('#sdg button:has-text("A la medida")'); wait(300)
    ok('a la medida: del largo justo', 'a la medida, de %s m' % ('%g' % (math.ceil(s * 20) / 20)) in pg.inner_text('#sdg .obrat >> nth=0'), pg.inner_text('#sdg .obrat >> nth=0'))
    pg.click('#sdg button:has-text("A la medida")'); wait(300)
    pg.select_option('#sdg select[aria-label="Precio de referencia"]', 'epa28'); wait(300)
    ok('precio de referencia con el total', tabla(1).get('Láminas') == 'Q %.2f' % (2 * col * 59.10), tabla(1))
    pg.click('#sdg button:has-text("Sumar este techo a la Lista")'); wait(300)
    bom = api("window.__plano.obraBOM()")
    ok('las láminas entran en la Lista', any(r['d'].startswith('Lámina ondulada 10 pies') and r['q'] == str(2 * col) for r in bom) and any('Costanera' in r['d'] for r in bom), [r['d'] for r in bom])
    pg.click('#sdg button:has-text("Sumar este techo a la Lista")'); wait(300)
    ok('y salen al apagarlo', not any('Lámina' in r['d'] for r in api("window.__plano.obraBOM()")))
    pg.fill('#sdg input[aria-label="Ancho por fuera"]', '8'); pg.press('#sdg input[aria-label="Ancho por fuera"]', 'Enter'); wait(300)
    ok('se puede escribir otra medida', cab().startswith('%d láminas' % (2 * math.ceil(8.8 / .7))), cab())
    pg.click('#sdg button:has-text("Usar las medidas del plano")'); wait(300)
    ok('y volver a las del plano', cab().startswith('%d láminas' % (2 * col)), cab())
    # solo este ambiente: la forma es la del cuarto
    pg.click('#sdg .thseg button:has-text("Solo")'); wait(300)
    ok('un cuarto sin techo inclinado sale como terraza', 'sacos' in cab(), cab())
    forma('4 aguas'); r = e.S()['rooms'][0]
    ok('elegir 4 aguas cambia el techo del cuarto', r.get('tk') == 3 and r.get('hb', 0) > r.get('ht', 2.6) and 'láminas' in cab(), r)
    pg.fill('#sdg input[aria-label="Pendiente (%)"]', '30'); pg.press('#sdg input[aria-label="Pendiente (%)"]', 'Enter'); wait(300)
    hb = e.S()['rooms'][0]['hb']
    ok('la pendiente cambia el alto de la cumbrera', abs(hb - (2.6 + (4 + 2 * HALF / M) / 2 * .3)) < .006, hb)
    guardado = e.S()
    api("window.__plano.sdClose()"); api("window.__plano.load(%s)" % json.dumps(guardado)); wait(300)
    ok('4 aguas y lo elegido se guardan con el plano', e.S()['rooms'][0]['tk'] == 3 and e.S()['techo']['pr'] == 'epa28', e.S().get('techo'))
    malo = dict(guardado); malo['techo'] = {'f': 'x', 'al': 99, 'lg': [7], 'lam': 'zzz', 'cosa': 1}
    api("window.__plano.load(%s)" % json.dumps(malo)); wait(300)
    ok('un dato de techo dañado se descarta', e.S().get('techo') in (None, {'lg': []}), e.S().get('techo'))
    api("window.__plano.load(%s)" % json.dumps(guardado)); wait(300)
    api("window.__plano.roomDlg('r1')"); wait(400)
    ok('la tarjeta dice que tiene techo aparte y lleva a «Cumbrera y láminas»', pg.locator('#dlg button:text-is("Aparte").on').count() == 1 and pg.locator('#dlg button:text-is("Cumbrera y láminas ›")').count() == 1)
    pg.click('#dlg button:text-is("Corrido con la casa")'); wait(400)
    ok('«Corrido con la casa» quita las cuatro aguas', 'tk' not in e.S()['rooms'][0])
    api("document.getElementById('dlg').hidden=true")
    ok('buscar «láminas» lo encuentra', any('Techo y láminas' in x for x in api("window.__plano.bq('laminas')")), api("window.__plano.bq('laminas')"))
    ok('buscar «mover cuarto» lo encuentra', any('Editar o mover' in x for x in api("window.__plano.bq('mover cuarto')")), api("window.__plano.bq('mover cuarto')"))

    # ---------- mini mapa ----------
    api("window.__plano.load(%s)" % json.dumps(plano([('Uno', 0, 0, 3, 3), ('Dos', 3 + 2 * HALF / M, 0, 3, 3)]))); wait(300)
    pg.click('#zFit'); wait(300)
    ok('con todo a la vista no estorba', not pg.locator('#mini').is_visible())
    for i in range(6): pg.click('#zIn'); wait(60)
    wait(300)
    ok('al acercar sale', pg.locator('#mini').is_visible())
    vb = lambda: [float(v) for v in api("document.getElementById('svg').getAttribute('viewBox')").split()]
    c = pg.locator('#mini svg').bounding_box(); a = vb()
    pg.mouse.click(c['x'] + c['width'] * .8, c['y'] + c['height'] * .5); wait(300); z = vb()
    ok('al tocarlo va a ese lado', z[0] > a[0] + 40 and abs(z[2] - a[2]) < .1, (a, z))
    pg.mouse.move(c['x'] + c['width'] * .8, c['y'] + c['height'] * .5); pg.mouse.down(); pg.mouse.move(c['x'] + c['width'] * .2, c['y'] + c['height'] * .5, steps=6); pg.mouse.up(); wait(300)
    ok('y se puede arrastrar', vb()[0] < z[0] - 40, (z, vb()))
    ok('no trae × (se esconde solo)', pg.locator('#mini .mnx').count() == 0)
    wait(2300)
    ok('con el ratón encima no se va', pg.locator('#mini').is_visible())
    pg.mouse.move(300, 600); wait(2300)
    ok('al quedarse quieto se esconde', not pg.locator('#mini').is_visible())
    api("window.__plano.load(%s)" % json.dumps(e.S())); wait(400)
    ok('editar o redibujar no lo saca', not pg.locator('#mini').is_visible())
    pg.click('#zIn'); wait(300)
    ok('al hacer zoom vuelve a salir', pg.locator('#mini').is_visible())
    wait(2300); a = vb()
    st = pg.locator('#stage').bounding_box(); mx, my = st['x'] + st['width'] * .5, st['y'] + st['height'] * .6
    pg.mouse.move(mx, my); pg.mouse.down(); pg.mouse.move(mx - 90, my - 40, steps=8); wait(250)
    ok('y al correr el plano, mientras se mueve', pg.locator('#mini').is_visible() and vb()[0] > a[0] + 8 and float(pg.evaluate("getComputedStyle(document.getElementById('mini')).opacity")) > .9, (a, vb(), pg.evaluate("getComputedStyle(document.getElementById('mini')).opacity")))
    pg.mouse.up(); wait(2300)
    ok('y se vuelve a ir', not pg.locator('#mini').is_visible())
    def apaga():
        api("window.__plano.buscar('mini mapa')"); wait(200); pg.locator('#dlg .bqi').first.click(); wait(200)
    apaga(); pg.click('#zIn'); wait(300)
    ok('apagado desde la lupa o Ajustes no sale', not pg.locator('#mini').is_visible() and api("localStorage.getItem('plano_mini2')") == '0')
    apaga(); wait(200)
    ok('al prenderlo sale de una vez', pg.locator('#mini').is_visible())
    api("window.__plano.ambOpen('r1','planta')"); wait(400)
    ok('en Ambientes marca el cuarto', pg.locator('#sdg .ambmini polygon.on').count() == 1 and pg.locator('#sdg .ambmini polygon').count() == 2)
    pg.locator('#sdg .ambmini polygon:not(.on)').click(); wait(400)
    ok('al tocar el otro pasa a él', api("window.__plano.amb().id") == 'r2', api("window.__plano.amb()"))
    api("window.__plano.sdClose()"); wait(100)

    malos = [x for x in e.errs if 'google' not in x and 'redirector' not in x]
    ok('sin errores en la página', not malos, malos[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
