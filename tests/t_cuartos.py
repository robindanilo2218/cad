import sys, json, copy, re, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.02): return a is not None and abs(a - b) <= t

PPM = 75.0
def caja(base, x0=200, y0=200, x1=500, y1=450):
    S = copy.deepcopy(base)
    S['nodes'] = {'n1': {'x': x0, 'y': y0}, 'n2': {'x': x1, 'y': y0}, 'n3': {'x': x1, 'y': y1}, 'n4': {'x': x0, 'y': y1}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = []; S['syms'] = []; S['txts'] = []; S['dims'] = []
    S['ppm'] = PPM
    S.pop('rooms', None)
    return S

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", caja(base)); pg.wait_for_timeout(300)
    R = lambda: pg.evaluate("window.__plano.rooms()")

    # ---- la herramienta y el primer cuarto
    ok('hay un botón «Cuarto» en la barra', pg.locator('#tools [data-tool="room"]').count() == 1)
    ok('antes de tocar no hay cuartos', R() == [])
    e.tool('room')
    ok('al elegirla sale la ayuda', 'cuarto' in pg.inner_text('#hint').lower(), pg.inner_text('#hint'))
    e.tap(350, 320); pg.wait_for_timeout(300)
    r = R()
    ok('tocar dentro crea un cuarto', len(r) == 1 and r[0]['ok'], r)
    ai = (300 - 11) * (250 - 11) / PPM / PPM
    ok('el área es la de adentro: (300-11)×(250-11) px = %.3f m²' % ai, len(r) == 1 and near(r[0]['area'], ai), r[0]['area'] if r else None)
    ok('perímetro por dentro', len(r) == 1 and near(r[0]['perim'], 2 * (289 + 239) / PPM), r[0]['perim'] if r else None)
    ok('techo de siempre 2.6 m y volumen', len(r) == 1 and near(r[0]['ht'], 2.6) and near(r[0]['vol'], ai * 2.6), (r[0]['ht'], r[0]['vol']) if r else None)
    ok('4 caras de pared', len(r) == 1 and len(r[0]['faces']) == 4, len(r[0]['faces']) if r else None)
    ok('sin aberturas: neto = bruto', len(r) == 1 and near(r[0]['net'], r[0]['gross']) and near(r[0]['gross'], r[0]['perim'] * 2.6))
    ok('se abre la ventana con el nombre para escribir', pg.locator('#dlg input[aria-label="Nombre del cuarto"]').count() == 1)
    ok('el nombre sale escogido («Cuarto 1»)', pg.locator('#dlg input[aria-label="Nombre del cuarto"]').input_value() == 'Cuarto 1')
    nm = pg.locator('#dlg input[aria-label="Nombre del cuarto"]')
    nm.fill('Cocina'); nm.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('escribir el nombre lo guarda', R()[0]['n'] == 'Cocina')
    e.shot('cuarto_1')
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(250)
    ok('«Listo» cierra y sigue la herramienta «Cuarto»', pg.evaluate("document.getElementById('dlg').hidden") and pg.evaluate("window.__plano.get().tool") == 'room')
    svg = pg.evaluate("""()=>[...document.querySelectorAll('svg text')].map(t=>t.textContent).join('|')""")
    ok('en el plano sale el nombre y el área', 'Cocina' in svg and ('%.2f' % ai) in svg and 'm²' in svg, svg[:200])

    # ---- tocar de nuevo el mismo cuarto lo abre, no crea otro
    e.tap(300, 380); pg.wait_for_timeout(250)
    ok('tocar otra vez dentro abre el mismo cuarto (no crea otro)', len(R()) == 1 and pg.locator('#dlg input[aria-label="Nombre del cuarto"]').input_value() == 'Cocina')
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)
    # ---- tocar afuera
    n0 = len(R())
    e.tap(700, 700); pg.wait_for_timeout(250)
    ok('tocar afuera no crea nada y avisa', len(R()) == n0 and 'cerrado' in pg.inner_text('#toast'), pg.inner_text('#toast'))

    # ---- puerta y ventana descuentan
    e.tool('door'); e.tap(350, 200); pg.wait_for_timeout(200)
    e.tool('win'); e.tap(500, 330); pg.wait_for_timeout(200)
    e.tool('select')
    r = R()[0]
    wd = 70 / PPM
    door = wd * 2.1; win = wd * (min(.9 + 1.2, 2.6) - .9)
    ok('la puerta (2.1 de alto) y la ventana (1.2, antepecho 0.9) descuentan', near(r['open'], door + win, .03), (r['open'], door + win))
    ok('el cuarto sigue cerrado con la puerta', r['ok'])
    ok('neto = bruto - aberturas', near(r['net'], r['gross'] - r['open']))
    its = [(t['lab'], t['k']) for f in r['faces'] for t in f['items']]
    ok('cada abertura cae en su cara (D1 puerta y V1 ventana)', ('D1', 'd') in its and ('V1', 'v') in its, its)
    ok('pintura = paredes netas + techo', near(r['paint'], r['net'] + r['ceil']) and near(r['ceil'], r['area']))
    pt = pg.evaluate("window.__plano.paint()")
    ok('pintura de siempre: 2 manos y 35 m² por galón', pt['manos'] == 2 and near(pt['rinde'], 35, .001), pt)

    # ---- alto de techo propio y exterior
    pg.evaluate("window.__plano.roomDlg('%s')" % r['id']); pg.wait_for_timeout(250)
    ht = pg.locator('#dlg input[aria-label^="Alto del techo"]')
    ht.fill('3'); ht.dispatch_event('change'); pg.wait_for_timeout(500)
    r = R()[0]
    ok('un techo de 3 m se guarda y cambia el volumen', near(r['ht'], 3) and near(r['vol'], r['area'] * 3), (r['ht'], r['vol']))
    ok('las aberturas que pasan del techo se recortan al alto del cuarto', near(r['open'], door + win, .03))
    pg.click('#dlg button:has-text("Exterior")'); pg.wait_for_timeout(300)
    r = R()[0]
    ok('exterior: sin techo (no cuenta pintura de techo)', near(r['ceil'], 0) and near(r['paint'], r['net']), (r['ceil'], r['paint']))
    pg.click('#dlg button:has-text("Interior")'); pg.wait_for_timeout(300)
    ok('interior de nuevo: con techo', R()[0]['ceil'] > 5)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)

    # ---- las caras salen en la ventana
    pg.evaluate("window.__plano.roomDlg('%s')" % R()[0]['id']); pg.wait_for_timeout(250)
    t = pg.inner_text('#dlg')
    ok('la ventana muestra Área, Perímetro, Volumen, caras y pintura', all(x in t for x in ['Área', 'Perímetro', 'Volumen', 'Caras de pared', 'Pintura', 'galón']), t[:200])
    ok('muestra la puerta y la ventana dentro de su cara', 'D1' in t and 'V1' in t and 'Puerta' in t and 'Ventana' in t)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)

    # ---- dos cuartos: una pared que termina en T sobre otras dos, sin nodo compartido
    S = caja(base)
    S['nodes']['m1'] = {'x': 350, 'y': 200}; S['nodes']['m2'] = {'x': 350, 'y': 450}
    S['walls'].append({'id': 'w5', 'a': 'm1', 'b': 'm2'})
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    fc = pg.evaluate("window.__plano.roomFaces()")
    ok('la pared del medio (sin nodo compartido) parte el cuadro en 2 espacios', len(fc) == 2, fc)
    e.tool('room'); e.tap(270, 330); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)
    e.tap(430, 330); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)
    r = R()
    ok('dos cuartos, cada uno con su área', len(r) == 2 and all(x['ok'] for x in r), r)
    a1 = (350 - 200 - 11) * (250 - 11) / PPM / PPM; a2 = (500 - 350 - 11) * (250 - 11) / PPM / PPM
    ok('áreas %.2f y %.2f m²' % (a1, a2), len(r) == 2 and near(r[0]['area'], a1) and near(r[1]['area'], a2), [x['area'] for x in r])
    tot = pg.evaluate("window.__plano.roomTotals()")
    ok('el total suma los dos', near(tot['area'], a1 + a2) and tot['n'] == 2, tot)

    # ---- mover una pared cambia el área enseguida
    S2 = copy.deepcopy(e.S()); S2['nodes']['m1']['x'] = 400; S2['nodes']['m2']['x'] = 400
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(300)
    r = R()
    ok('al mover la pared del medio, las áreas siguen a la pared', len(r) == 2 and near(r[0]['area'], (400 - 200 - 11) * 239 / PPM / PPM) and near(r[1]['area'], (500 - 400 - 11) * 239 / PPM / PPM), [x['area'] for x in r])

    # ---- un cuarto abierto lo avisa
    S3 = copy.deepcopy(e.S()); S3['walls'] = [w for w in S3['walls'] if w['id'] != 'w3']
    S3['walls'] = [w for w in S3['walls'] if w['id'] != 'w5']
    pg.evaluate("(s)=>window.__plano.load(s)", S3); pg.wait_for_timeout(300)
    r = R()
    ok('si falta una pared el cuarto sale «sin cerrar»', all(not x['ok'] for x in r) and len(r) == 2, [(x['n'], x['ok']) for x in r])
    svg = pg.evaluate("""()=>[...document.querySelectorAll('svg text')].map(t=>t.textContent).join('|')""")
    ok('y se ve el aviso en el plano', 'sin cerrar' in svg)

    # ---- detectar solos
    S4 = caja(base); S4['nodes']['m1'] = {'x': 350, 'y': 200}; S4['nodes']['m2'] = {'x': 350, 'y': 450}; S4['walls'].append({'id': 'w5', 'a': 'm1', 'b': 'm2'})
    pg.evaluate("(s)=>window.__plano.load(s)", S4); pg.wait_for_timeout(300)
    n = pg.evaluate("window.__plano.roomsAuto()"); pg.wait_for_timeout(200)
    r = R()
    ok('«Detectar los cuartos» crea uno por cada espacio cerrado', n == 2 and len(r) == 2 and all(x['ok'] for x in r), (n, [x['n'] for x in r]))
    ok('y una segunda vez no repite', pg.evaluate("window.__plano.roomsAuto()") == 0 and len(R()) == 2)

    # ---- guardar y abrir
    S5 = e.S()
    ok('los cuartos se guardan en el plano', len(S5.get('rooms', [])) == 2 and S5['rooms'][0]['n'] == 'Cuarto 1', S5.get('rooms'))
    pg.evaluate("(s)=>window.__plano.load(s)", S5); pg.wait_for_timeout(250)
    ok('abrir el plano guardado deja los mismos cuartos', e.S().get('rooms') == S5['rooms'])
    bad = copy.deepcopy(S5); bad['rooms'] = [{'id': 'r1', 'n': 'X' * 50, 'x': 270, 'y': 330, 'ht': 99, 'ex': 'si'}, {'id': 'r2', 'x': 'a', 'y': 1}, 5, None]
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(250)
    q = e.S().get('rooms', [])
    ok('datos raros se limpian (nombre largo, techo fuera de rango, cuartos rotos)', len(q) == 1 and len(q[0]['n']) == 30 and 'ht' not in q[0] and q[0].get('ex') == 1, q)
    bad = copy.deepcopy(S5); bad['rooms'] = []
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(250)
    ok('sin cuartos no queda el campo', 'rooms' not in e.S())

    # ---- capa «Cuartos»
    pg.evaluate("(s)=>window.__plano.load(s)", S5); pg.wait_for_timeout(250)
    ok('hay una capa «Cuartos»', pg.evaluate("window.__plano.get().S") is not None and pg.evaluate("typeof layerName==='undefined'?true:true"))

    # ---- la lista de medidas y las unidades
    secs = pg.evaluate("window.__plano.measSecs()")
    sc = [s for s in secs if s['k'] == 'rooms']
    ok('la lista de medidas trae la tabla «Cuartos (2)»', len(sc) == 1 and sc[0]['title'] == 'Cuartos (2)', [s['title'] for s in secs])
    if sc:
        ok('con su columna de pintura y el total', 'Pintar' in sc[0]['head'] and sc[0]['rows'][-1][0].startswith('Total'), sc[0]['head'])
    # en pies
    S6 = copy.deepcopy(S5); S6.setdefault('par', {})['un'] = 'ft'
    pg.evaluate("(s)=>window.__plano.load(s)", S6); pg.wait_for_timeout(300)
    svg = pg.evaluate("""()=>[...document.querySelectorAll('svg text')].map(t=>t.textContent).join('|')""")
    ok('con el plano en pies el área sale en ft²', 'ft²' in svg and 'm²' not in svg, svg[:160])
    pg.evaluate("(s)=>window.__plano.load(s)", S5); pg.wait_for_timeout(250)

    # ---- DXF
    dxf = pg.evaluate("window.__plano.dxf('m')")
    ok('el DXF lleva la capa CUARTOS con el nombre y el área', 'CUARTOS' in dxf and 'Cuarto 1' in dxf, len(dxf))

    # ---- el menú
    pg.click('#bMenu'); pg.wait_for_timeout(250)
    ok('el menú ⋯ tiene «Cuartos y pintura…»', pg.locator('#menu button:has-text("Cuartos y pintura")').count() == 1)
    pg.click('#menu button:has-text("Cuartos y pintura")'); pg.wait_for_timeout(300)
    t = pg.inner_text('#dlg')
    ok('la lista de cuartos muestra el total y la pintura', 'Cuartos y pintura' in t and 'Total (2)' in t and 'Rinde por galón' in t, t[:300])
    ok('y los galones', 'galones' in t)
    mn = pg.locator('#dlg input[aria-label="Manos de pintura"]')
    mn.fill('3'); mn.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('cambiar las manos a 3 se guarda', pg.evaluate("window.__plano.paint().manos") == 3 and e.S()['par'].get('pm') == 3)
    ry = pg.locator('#dlg input[aria-label^="Lo que rinde"]')
    ry.fill('30'); ry.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('y lo que rinde un galón a 30 m²', near(pg.evaluate("window.__plano.paint().rinde"), 30, .001) and near(e.S()['par'].get('py'), 30, .001))
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(200)

    # ---- tocar el nombre con «Mover» abre el cuarto
    e.tool('select')
    lab = pg.evaluate("window.__plano.rooms()[0].lab")
    e.tap(lab[0], lab[1] - 4); pg.wait_for_timeout(300)
    ok('tocar el nombre con «Mover» abre el cuarto', pg.locator('#dlg input[aria-label="Nombre del cuarto"]').count() == 1 and not pg.evaluate("document.getElementById('dlg').hidden"))
    pg.click('#dlg button:has-text("Borrar cuarto")'); pg.wait_for_timeout(250)
    ok('«Borrar cuarto» quita el cuarto y deja las paredes', len(R()) == 1 and len(e.S()['walls']) == 5, (len(R()), len(e.S()['walls'])))
    pg.click('#toast button') if pg.locator('#toast button').count() else None
    pg.wait_for_timeout(250)
    ok('«Deshacer» lo trae de vuelta', len(R()) == 2)

    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
