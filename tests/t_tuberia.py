import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=6): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1000, h=900).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    pipes = lambda: api("window.__plano.pipes()")
    stats = lambda: api("window.__plano.pipeStats()")
    sel = lambda: e.st()['sel']
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S(); ppm = S['ppm']
    xs = sorted(n['x'] for n in S['nodes'].values()); ys = sorted(n['y'] for n in S['nodes'].values())
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    ok('cuarto de 4 x 3 m en el plano y sin tubería al empezar', near(x1 - x0, 4 * ppm, 2) and not pipes(), (x0, x1, y0, y1, pipes()))

    # ---------- la paleta «Más» trae la tubería
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(150)
    t = pg.inner_text('#dlg')
    ok('la paleta «Más» tiene la sección «Tubería de agua y drenaje»', 'Tubería de agua y drenaje' in t, t[:120])
    names = [b.inner_text().strip() for b in pg.query_selector_all('#dlg .acts.l button')]
    ok('con los cinco tipos y «Metros de tubería…»', all(n in names for n in ['Agua fría', 'Agua caliente', 'Drenaje (WC y aguas grises)', 'Drenaje pluvial', 'Ventilación', 'Metros de tubería…']), names[:12])
    pg.click('#dlg .acts.l button:has-text("Agua fría")'); pg.wait_for_timeout(200)
    ok('elegir «Agua fría» arma la herramienta', e.st()['tool'] == 'pipe:af', e.st()['tool'])
    ok('el botón Más pasa a decir «Tubo»', 'Tubo' in pg.inner_text('#tools [data-tool="mas"]'), pg.inner_text('#tools [data-tool="mas"]'))
    ok('la barra de abajo dice Tubería y ofrece diámetros y Listo', pg.is_visible('#insp') and 'Tubería' in pg.inner_text('#insp') and '1/2"' in pg.inner_text('#insp') and 'Listo' in pg.inner_text('#insp'), pg.inner_text('#insp')[:160])
    ok('el aviso dice cómo trazar', 'punta a punta' in pg.inner_text('#hint'), pg.inner_text('#hint'))

    # ---------- trazar tramos
    ax, ay = x0 + 50, y0 + 50
    e.drag(ax, ay, ax + 200, ay); pg.wait_for_timeout(120)
    P = pipes()
    ok('arrastrar traza un tubo de agua fría de 1/2" (largo 200)', len(P) == 1 and P[0]['k'] == 'af' and P[0]['d'] == 0.5 and near(abs(P[0]['x2'] - P[0]['x1']), 200) and P[0]['y1'] == P[0]['y2'], P)
    ok('sigue armada la herramienta para el siguiente tramo', e.st()['tool'] == 'pipe:af')
    ok('avisa «Tubo agregado» con el largo y el diámetro', 'Tubo agregado' in pg.inner_text('#toast') and '1/2"' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ex, ey = P[0]['x2'], P[0]['y2']
    e.drag(ex, ey, ex, ey + 120); pg.wait_for_timeout(120)
    P = pipes()
    ok('el segundo tramo empieza justo en la punta del primero (se pega)', len(P) == 2 and P[1]['x1'] == ex and P[1]['y1'] == ey, P[1:])
    mx = (P[0]['x1'] + P[0]['x2']) / 2
    e.drag(mx, ay, mx, ay + 70); pg.wait_for_timeout(120)
    P = pipes()
    ok('un tramo que sale por el medio de otro cae justo sobre él (derivación)', len(P) == 3 and P[2]['y1'] == P[0]['y1'] and near(P[2]['x1'], mx, 8), P[2:])
    e.drag(x0 + 20, y0 + 150, x0 + 22, y0 + 151); pg.wait_for_timeout(100)
    ok('un arrastre diminuto no deja un tubo', len(pipes()) == 3, len(pipes()))

    # ---------- elegir tocando
    pm = ((P[1]['x1'] + P[1]['x2']) / 2, (P[1]['y1'] + P[1]['y2']) / 2)
    e.tap(*pm); pg.wait_for_timeout(200)
    ok('con la herramienta armada, tocar un tubo lo elige', sel() and sel()['kind'] == 'pipe' and sel()['id'] == P[1]['id'] and e.st()['tool'] == 'select', (sel(), e.st()['tool']))
    t = pg.inner_text('#insp')
    ok('la tarjeta dice «Tubería · Agua fría» con largo y diámetro', 'Tubería · Agua fría' in t and '1/2"' in t, t[:160])
    ok('trae diámetros del tipo (1/2", 3/4", 1", 1 1/4", 1 1/2", 2")', all(x in t for x in ['3/4"', '1"', '1 1/4"', '1 1/2"', '2"']), t)
    ok('y no trae pendiente (el agua de presión no la lleva)', 'Pendiente' not in t, t[:200])

    # ---------- editar
    pg.click('#insp button:has-text("3/4")'); pg.wait_for_timeout(150)
    ok('elegir 3/4" cambia el diámetro del tubo', pipes()[1]['d'] == 0.75, pipes()[1])
    pg.click('#insp button:has-text("Atrás")'); pg.wait_for_timeout(150)
    ok('«Atrás» de la pieza vuelve a 1/2"', pipes()[1]['d'] == 0.5, pipes()[1])
    campo = pg.locator('#insp input[aria-label^="Largo del tubo"]')
    campo.first.fill('1'); campo.first.dispatch_event('change'); pg.wait_for_timeout(150)
    P = pipes()
    L = ((P[1]['x2'] - P[1]['x1']) ** 2 + (P[1]['y2'] - P[1]['y1']) ** 2) ** .5
    ok('escribir 1 en el largo deja el tubo en 1 m (la punta de arriba no se mueve)', near(L, ppm, 1) and P[1]['x1'] == ex and P[1]['y1'] == ey, (L, P[1]))
    pg.click('#insp button:has-text("Invertir")'); pg.wait_for_timeout(150)
    P2 = pipes()
    ok('«Invertir» cambia hacia dónde corre', P2[1]['x1'] == P[1]['x2'] and P2[1]['y1'] == P[1]['y2'] and P2[1]['x2'] == P[1]['x1'], P2[1])
    pg.click('#insp button:has-text("Duplicar")'); pg.wait_for_timeout(150)
    P3 = pipes()
    ok('«Duplicar» saca otro tubo igual, un poco corrido, y lo elige', len(P3) == 4 and P3[3]['d'] == P3[1]['d'] and near(P3[3]['x1'] - P3[1]['x1'], 14, 0.2) and sel()['id'] == P3[3]['id'], (len(P3), sel()))
    pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(150)
    ok('«Borrar» lo quita', len(pipes()) == 3 and not sel(), (len(pipes()), sel()))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    ok('Deshacer lo trae de vuelta', len(pipes()) == 4, len(pipes()))
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    ok('y otra vez quita el duplicado', len(pipes()) == 3, len(pipes()))

    # ---------- estirar de las puntas y mover
    api("window.__plano.selOne('pipe:%s')" % pipes()[0]['id']); pg.wait_for_timeout(200)
    P = pipes(); o = P[0]; orig = dict(o)
    e.drag(o['x2'], o['y2'], o['x2'] + 30, o['y2']); pg.wait_for_timeout(150)
    P4 = pipes()
    ok('arrastrar la punta estira el tubo (30 más)', near(P4[0]['x2'] - o['x2'], 30, 6) and P4[0]['x1'] == o['x1'], (o, P4[0]))
    P = pipes(); o = P[0]
    mid = ((o['x1'] + o['x2']) / 2 - 30, o['y1'])
    e.drag(mid[0], mid[1], mid[0], mid[1] + 25); pg.wait_for_timeout(150)
    P5 = pipes()
    ok('arrastrar el cuerpo mueve el tubo entero (25 abajo)', near(P5[0]['y1'] - o['y1'], 25, 6) and near(P5[0]['y2'] - o['y2'], 25, 6) and near(P5[0]['x1'], o['x1'], 0.01), (o, P5[0]))
    pg.click('#bUndo'); pg.wait_for_timeout(120); pg.click('#bUndo'); pg.wait_for_timeout(120)
    ok('Deshacer (dos veces) deja el tubo como estaba', pipes()[0] == orig, (orig, pipes()[0]))

    # ---------- drenaje: pendiente y flecha
    api("window.__plano.pipeArm('ds')"); pg.wait_for_timeout(150)
    t = pg.inner_text('#insp')
    ok('el drenaje trae su diámetro (4") y su pendiente (2 %)', 'Pendiente' in t and '2 %' in t and '4"' in t and '6"' in t, t[:200])
    pg.click('#insp button:has-text("3 %")'); pg.wait_for_timeout(120)
    dx0, dy0 = x0 + 20, y0 + 200
    e.drag(dx0, dy0, dx0 + 225, dy0); pg.wait_for_timeout(150)
    P = pipes(); D = [q for q in P if q['k'] == 'ds']
    ok('traza un drenaje de 4" con pendiente 3 % (guardada porque no es la de siempre)', len(D) == 1 and D[0]['d'] == 4 and D[0]['pd'] == 3, D)
    api("window.__plano.pipeArm('dp')"); pg.wait_for_timeout(120)
    e.drag(dx0, dy0 + 20, dx0 + 150, dy0 + 20); pg.wait_for_timeout(150)
    Dp = [q for q in pipes() if q['k'] == 'dp']
    ok('el pluvial sale de 3" y su pendiente de siempre (1 %) no se guarda', len(Dp) == 1 and Dp[0]['d'] == 3 and 'pd' not in Dp[0], Dp)
    e.tap(dx0 + 100, dy0); pg.wait_for_timeout(200)
    ok('se elige el drenaje tocándolo', sel() and sel()['id'] == D[0]['id'], sel())
    t = pg.inner_text('#insp')
    Ld = ((D[0]['x2'] - D[0]['x1']) ** 2 + (D[0]['y2'] - D[0]['y1']) ** 2) ** .5
    drop = '%g' % round(Ld / ppm * 3, 1); drop1 = '%g' % round(Ld / ppm * 1, 1)
    ok('dice cuánto baja: %.2f m a 3 %% = %s cm' % (Ld / ppm, drop), ('baja %s cm' % drop) in t and 'flecha' in t, t)
    pg.click('#insp button:has-text("1 %")'); pg.wait_for_timeout(150)
    ok('cambiar a 1 %% guarda 1 y dice %s cm' % drop1, [q for q in pipes() if q['id'] == D[0]['id']][0]['pd'] == 1 and ('baja %s cm' % drop1) in pg.inner_text('#insp'), pg.inner_text('#insp'))
    pg.click('#insp button:has-text("2 %")'); pg.wait_for_timeout(150)
    ok('y 2 % (la de siempre del drenaje) no se guarda', 'pd' not in [q for q in pipes() if q['id'] == D[0]['id']][0], [q for q in pipes() if q['id'] == D[0]['id']][0])
    api("window.__plano.selOne('pipe:%s')" % D[0]['id']); pg.wait_for_timeout(100)

    # ---------- en pantalla
    pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)
    e.tap(x1 + 60, y1 + 60); pg.wait_for_timeout(150)
    nl = lambda c: pg.locator('#gDyn line[stroke="%s"]' % c).count()
    ok('se dibujan los tubos de cada tipo con su color', nl('#2563eb') >= 3 and nl('#8a5a2b') >= 1 and nl('#15803d') >= 1, (nl('#2563eb'), nl('#8a5a2b'), nl('#15803d')))
    ok('el drenaje lleva su flecha de hacia dónde corre', pg.locator('#gDyn polygon[fill="#8a5a2b"]').count() >= 1, pg.locator('#gDyn polygon').count())
    tt = pg.eval_on_selector_all('#gDyn text', 'els=>els.map(x=>x.textContent)')
    ok('los diámetros se escriben junto al tubo (1/2", 4" 3%)', any(x == '1/2"' for x in tt) and any(x.startswith('4"') for x in tt), tt[:14])
    e.shot('tub_plano')

    # ---------- capas
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    rows = pg.eval_on_selector_all('#layers .ln', 'els=>els.map(x=>x.textContent)')
    ok('en Capas salen solo los tipos de tubería que hay (agua fría, drenaje y pluvial)', 'Tubería · agua fría' in rows and 'Tubería · drenaje' in rows and 'Tubería · pluvial' in rows and 'Tubería · agua caliente' not in rows and 'Tubería · ventilación' not in rows, rows)
    pg.locator('#layers .lr:has-text("Tubería · agua fría") .bt').nth(0).click(); pg.wait_for_timeout(150)
    ok('ocultar «Tubería · agua fría» la quita de la pantalla (queda solo su muestra en la leyenda) y no toca otro tipo', nl('#2563eb') == 1 and nl('#8a5a2b') == 2, (nl('#2563eb'), nl('#8a5a2b')))
    pv = api("window.__plano.pipesPDF()")
    ok('pero el PDF la lleva completa (3 tramos)', pv['af'] >= 3 and pv['ds'] >= 1 and pv['dp'] >= 1 and pv['arrows'] >= 1, pv)
    ok('y rotula los diámetros en el PDF', '1/2"' in pv['txt'] and any(x.startswith('4"') for x in pv['txt']), pv['txt'][:12])
    ok('la leyenda del plano nombra los tipos con sus metros', any(x == 'Agua fría' for x in pv['txt']) and any(x == 'Drenaje (WC y aguas grises)' for x in pv['txt']) and any(re.match(r'^\d+(\.\d)? m$', x) for x in pv['txt']), pv['txt'][-14:])
    r = api("([x,y])=>window.__plano.pick(x,y,false)", [P[0]['x1'] + 30, P[0]['y1']])
    ok('un tubo oculto no se puede elegir', not (r and r['kind'] == 'pipe'), r)
    pg.locator('#layers .lr:has-text("Tubería · agua fría") .bt').nth(0).click(); pg.wait_for_timeout(120)
    pg.locator('#layers .lr:has-text("Tubería · agua fría") .bt').nth(1).click(); pg.wait_for_timeout(150)
    ok('bloqueada se ve tenue y ya no se elige', nl('#2563eb') >= 3 and not (api("([x,y])=>window.__plano.pick(x,y,false)", [P[0]['x1'] + 30, P[0]['y1']]) or {}).get('kind') == 'pipe', nl('#2563eb'))
    r = api("([x,y])=>window.__plano.pick(x,y,true)", [P[0]['x1'] + 30, P[0]['y1']])
    ok('(con «cualquiera» sí la encuentra: así avisa que está bloqueada)', r and r['kind'] == 'pipe', r)
    pg.locator('#layers .lp .bt:has-text("Todo libre")').click(); pg.wait_for_timeout(150)
    ok('«Todo libre» la suelta', api("window.__plano.lay()")['lock'].get('tubaf') == 0, api("window.__plano.lay()")['lock'])
    pg.click('#layers .lp .bt:has-text("Solo símbolos")'); pg.wait_for_timeout(120)
    L2 = api("window.__plano.lay()")['lock']
    ok('«Solo símbolos» bloquea los tipos de tubería que hay y no los que no hay', L2.get('tubaf') == 1 and L2.get('tubds') == 1 and L2.get('tubac') == 0 and L2.get('tubvt') == 0, L2)
    pg.locator('#layers .lp .bt:has-text("Todo libre")').click(); pg.wait_for_timeout(120)
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(100)

    # ---------- lista de materiales
    st = stats()
    af = [r for r in st if r['k'] == 'af']; ds = [r for r in st if r['k'] == 'ds']
    ok('los metros salen por tipo y diámetro (agua fría 1/2", drenaje 4", pluvial 3")', len(af) == 1 and af[0]['d'] == 0.5 and len(ds) == 1 and ds[0]['d'] == 4 and any(r['k'] == 'dp' and r['d'] == 3 for r in st), st)
    ok('los metros del drenaje son su largo en el plano', near(ds[0]['m'], Ld / ppm, .02), (ds[0], Ld / ppm))
    ok('una esquina entre dos tramos de agua fría cuenta un codo de 90° y la derivación un tee', af[0]['c90'] == 1 and af[0]['tee'] == 1, af[0])
    rows = api("window.__plano.pipeListRows()")
    ks = [r['k'] for r in rows]
    ok('la lista trae tubo de 6 m, codo y tee con su clave para el precio', 'tubo-af-0.5' in ks and 'cod90-af-0.5' in ks and 'tee-af-0.5' in ks and 'tubo-ds-4' in ks, ks)
    tb = [r for r in rows if r['k'] == 'tubo-ds-4'][0]
    ok('3 m de drenaje de 4" salen en 1 tubo de 6 m, con 10 % de desperdicio', tb['q'] == '~1' and 'PVC sanitario 4" x 6 m' in tb['d'] and '10 %' in tb['r'], tb)
    pg.click('#tabList'); pg.wait_for_timeout(250)
    lt = pg.inner_text('#bom')
    ok('la Lista de materiales tiene la sección «Tubería de agua y drenaje (del plano)»', 'Tubería de agua y drenaje (del plano)' in lt and 'Tubo PVC de presión 1/2" x 6 m (agua fría)' in lt and 'Codo 90° PVC de presión 1/2" (agua fría)' in lt, lt[:400])
    ok('y sigue la sección D · Otros materiales', 'D · Otros materiales' in lt)
    pg.click('#segPre'); pg.wait_for_timeout(250)
    pt = pg.inner_text('#prPage')
    ok('la pestaña Precios muestra la tubería para cotizarla por pieza', 'Tubería de agua y drenaje (precio por pieza)' in pt and 'Tubo PVC sanitario 4" x 6 m' in pt, pt[:300])
    pg.click('#tabPlan'); pg.wait_for_timeout(250)

    # ---------- «Metros» y texto
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(120)
    pg.click('#dlg button:has-text("Metros de tubería")'); pg.wait_for_timeout(200)
    mt = pg.inner_text('#dlg')
    ok('«Metros de tubería…» abre el resumen por tipo y diámetro', 'Tubería: metros' in mt and 'Agua fría 1/2"' in mt and 'Drenaje 4"' in mt and 'codo' in mt, mt[:300])
    pg.click('#dlg button:has-text("Copiar texto")'); pg.wait_for_timeout(200)
    msg = pg.inner_text('#dlg .msg')
    ok('«Copiar texto» responde (copiado, o pide mantener presionado)', 'Copiado' in msg or 'Mantén presionado' in msg, msg)
    ta = api("window.__plano.pipeText()")
    ok('el texto trae los metros por tipo y diámetro con codos y tees', 'Tubería de agua y drenaje' in ta and 'Agua fría 1/2"' in ta and 'Drenaje (WC y aguas grises) 4"' in ta and '1 codo 90°' in ta and '1 tee' in ta, ta)
    pg.click('#dlg button:has-text("Listo")'); pg.wait_for_timeout(120)

    # ---------- DXF
    dx = api("window.__plano.dxf('m')")
    ok('el DXF trae las capas TUB_* en la tabla y los tramos en su capa', all(x in dx for x in ['TUB_AGUA_FRIA', 'TUB_DRENAJE', 'TUB_PLUVIAL', 'TUB_AGUA_CALIENTE', 'TUB_VENTILACION']) and dx.count('TUB_AGUA_FRIA') >= 5, dx.count('TUB_AGUA_FRIA'))
    ok('con el diámetro escrito junto al tubo (1/2in y 4in)', '1/2in' in dx and '4in' in dx, '')

    # ---------- guardado y recarga
    ids = [q['id'] for q in pipes()]
    pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_timeout(900)
    ok('al recargar la página siguen los tubos (mismos números)', [q['id'] for q in pipes()] == ids, [q['id'] for q in pipes()])

    # ---------- hojas
    n0 = len(pipes())
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(300)
    ok('copiar la hoja copia los tubos con números nuevos', len(pipes()) == n0 and not (set(q['id'] for q in pipes()) & set(ids)), (len(pipes()), n0))
    st2 = stats()
    ok('la lista suma las dos hojas (el doble de metros)', near(sum(r['m'] for r in st2), 2 * sum(r['m'] for r in st), .1), (sum(r['m'] for r in st2), sum(r['m'] for r in st)))
    api("window.__plano.goHoja(0)"); pg.wait_for_timeout(250)
    ok('la hoja 1 conserva los suyos', [q['id'] for q in pipes()] == ids, [q['id'] for q in pipes()])

    # ---------- traer el dibujo a la hoja y escala
    S = e.S()
    for q in S['pipes']: q['x1'] -= 400; q['x2'] -= 400
    api("(j)=>window.__plano.load(j)", json.dumps(S)); pg.wait_for_timeout(250)
    api("window.__plano.traer()"); pg.wait_for_timeout(250)
    P = pipes(); mn = min(min(q['x1'], q['x2']) for q in P)
    ok('«Traer el dibujo a la hoja» también trae la tubería', mn >= -1, mn)

    # ---------- planes ajenos o dañados
    base = copy.deepcopy(e.S()); base.pop('hojas', None); base.pop('cur', None)
    base['pipes'] = [
        {'id': 'p1', 'k': 'zz', 'd': 1, 'x1': 0, 'y1': 0, 'x2': 5, 'y2': 5},
        {'id': 'p2', 'k': 'af', 'd': 99, 'x1': 0, 'y1': 0, 'x2': 50, 'y2': 0, 'pd': 5, 'g': 'x'},
        {'id': 'p3', 'k': 'ds', 'd': 4, 'x1': 'a', 'y1': 0, 'x2': 5, 'y2': 5},
        {'id': 'p4', 'k': 'ds', 'd': 4, 'x1': 0, 'y1': 0, 'x2': 50, 'y2': 0, 'pd': 99},
        {'id': 12, 'k': 'af', 'd': .5, 'x1': 0, 'y1': 0, 'x2': 5, 'y2': 5},
        {'id': '', 'k': 'af', 'd': .5, 'x1': 0, 'y1': 0, 'x2': 5, 'y2': 5},
        {'id': 'p6', 'k': 'dp', 'd': 4, 'x1': 0, 'y1': 0, 'x2': 50, 'y2': 0, 'pd': 4.44},
        None, 7, 'x']
    api("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(250)
    P = {q['id']: q for q in pipes()}
    ok('al abrir un plano dañado quedan solo los tubos válidos (p2, p4, p6)', sorted(P) == ['p2', 'p4', 'p6'], sorted(P))
    ok('el diámetro que no existe pasa al de siempre, y se quita lo ajeno', P['p2']['d'] == 0.5 and 'pd' not in P['p2'] and 'g' not in P['p2'], P['p2'])
    ok('la pendiente fuera de rango se quita y la válida queda con un decimal', 'pd' not in P['p4'] and P['p6']['pd'] == 4.4, (P['p4'], P['p6']))
    base['pipes'] = [{'id': 'q%d' % i, 'k': 'af', 'd': .5, 'x1': i % 700, 'y1': 10, 'x2': i % 700 + 5, 'y2': 10} for i in range(2100)]
    api("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(400)
    ok('con más de 2000 tramos se guardan 2000', len(pipes()) == 2000, len(pipes()))
    base['pipes'] = []
    api("(j)=>window.__plano.load(j)", json.dumps(base)); pg.wait_for_timeout(250)
    ok('una lista vacía no deja el campo en el plano', 'pipes' not in e.S(), list(e.S().keys()))
    ok('sin tubos no hay sección de tubería en la lista ni capas de tubería en el panel', not api("window.__plano.pipeListRows()"), '')
    errs = [x for x in e.errs if 'accounts.google' not in x[1] and 'Failed to load resource' not in x[1]]
    ok('sin errores en la consola', not errs, errs[:3])
    e.close()
