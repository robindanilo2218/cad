import sys, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.02): return a is not None and abs(a - b) <= t

def touch(pg, kind, cx, cy, pid=7):
    pg.evaluate("""([k,x,y,pid])=>{const st=document.getElementById('stage');
      st.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [kind, cx, cy, pid])

def ang(x1, y1, x2, y2):
    """0° arriba, en el sentido del reloj (igual que la app)"""
    a = math.degrees(math.atan2(x2 - x1, -(y2 - y1)))
    return a % 360
def adiff(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    def api(js, a=None): return pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    L = lambda: api("window.__plano.lupa()")
    def angs():
        S = e.S(); N = S['nodes']; out = {}
        for w in S['walls']:
            A, B = N[w['a']], N[w['b']]
            out['w:' + w['id']] = ang(A['x'], A['y'], B['x'], B['y'])
        for d in S['dims']:
            out['d:' + d['id']] = ang(d['x1'], d['y1'], d['x2'], d['y2'])
        return out
    def same(a0, a1, tol=0.02):
        bad = {k: (a0[k], a1.get(k)) for k in a0 if k in a1 and adiff(a0[k], a1[k]) > tol}
        return bad
    def gesture(a, b, up=True, steps=8, pause=90):
        sx, sy = e.c(*a); tx, ty = e.c(*b)
        touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(80)
        touch(pg, 'pointermove', sx + 20, sy - 20); pg.wait_for_timeout(30)
        touch(pg, 'pointermove', sx + 40, sy - 40); pg.wait_for_timeout(30)
        ox, oy = sx + 40, sy - 40
        for i in range(1, steps + 1):
            touch(pg, 'pointermove', ox + (tx - ox) * i / steps, oy + (ty - oy) * i / steps); pg.wait_for_timeout(25)
        pg.wait_for_timeout(pause)
        r = L(); r['_tx'], r['_ty'] = tx, ty
        if up: touch(pg, 'pointerup', tx, ty); pg.wait_for_timeout(150)
        return r
    def undo(): pg.click('#bUndo'); pg.wait_for_timeout(250)

    ok('por defecto el ángulo es fijo', api("window.__plano.afOn()") is True)
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S0 = e.S(); N = S0['nodes']
    nid = lambda x, y: [k for k, n in N.items() if abs(n['x'] - x) < .01 and abs(n['y'] - y) < .01][0]
    xs = sorted(set(n['x'] for n in N.values())); ys = sorted(set(n['y'] for n in N.values()))
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    NW, NE, SE, SW = nid(x0, y0), nid(x1, y0), nid(x1, y1), nid(x0, y1)
    wall = lambda a, b: [w for w in S0['walls'] if {w['a'], w['b']} == {a, b}][0]
    top, right, bottom, left = wall(NW, NE), wall(NE, SE), wall(SE, SW), wall(SW, NW)
    S0 = {**S0, 'dims': []}                       # las cotas automáticas le quitan los toques a las paredes
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    A0 = angs()

    # ============ punta de la pared de arriba: solo cambia el largo ============
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    r = gesture((x1, y0), (x1 + 80, y0 + 60), up=False)
    ok('arrastrando la punta la lupa sale sin errores', r and not r['hidden'] and r['err'] == '', (r and r['hidden'], r and r['err']))
    S1 = e.S(); N1 = S1['nodes']
    ok('la punta corrió sobre la línea de la pared (misma altura, más a la derecha)', near(N1[NE]['y'], y0, .001) and N1[NE]['x'] > x1 + 70, N1[NE])
    ok('la esquina de abajo siguió: el cuarto se hizo más ancho', near(N1[SE]['x'], N1[NE]['x'], .001) and near(N1[SE]['y'], y1, .001), (N1[SE], N1[NE]))
    ok('la otra pared de arriba no se movió', near(N1[NW]['x'], x0, .001) and near(N1[SW]['x'], x0, .001), (N1[NW], N1[SW]))
    ok('ningún ángulo cambió mientras se arrastra', not same(A0, angs()), same(A0, angs()))
    e.shot('angfijo_punta')
    touch(pg, 'pointerup', r['_tx'], r['_ty']); pg.wait_for_timeout(150)
    ok('al soltar tampoco', not same(A0, angs()), same(A0, angs()))
    undo()
    ok('Deshacer devuelve el cuarto', near(e.S()['nodes'][NE]['x'], x1, .001) and not same(A0, angs()))

    # ============ llevarla más allá del otro extremo: no se voltea ============
    r = gesture((x1, y0), (x0 - 60, y0 + 30))
    N1 = e.S()['nodes']
    ok('pasada la otra punta, se queda en el largo mínimo (no se voltea)', N1[NE]['x'] > N1[NW]['x'] and near(N1[NE]['y'], y0, .001) and N1[NE]['x'] - N1[NW]['x'] <= 12, (N1[NE], N1[NW]))
    ok('y los ángulos siguen igual', not same(A0, angs()), same(A0, angs()))
    undo()

    # ============ punta de la pared de la derecha (vertical) ============
    api("(id)=>window.__plano.selone('wall',id)", right['id']); pg.wait_for_timeout(200)
    r = gesture((x1, y1), (x1 + 40, y1 + 70))
    N1 = e.S()['nodes']
    ok('la punta de la pared vertical solo baja (misma x)', near(N1[SE]['x'], x1, .001) and N1[SE]['y'] > y1 + 60, N1[SE])
    ok('la pared de abajo bajó con ella y la de la izquierda se estiró', near(N1[SW]['y'], N1[SE]['y'], .001) and near(N1[SW]['x'], x0, .001), (N1[SW], N1[SE]))
    ok('ángulos iguales', not same(A0, angs()), same(A0, angs()))
    undo()

    # ============ mover una pared entera ============
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    mid = ((x0 + x1) / 2, y0)
    r = gesture(mid, (mid[0] + 30, mid[1] - 60))
    N1 = e.S()['nodes']
    ok('la pared de arriba subió, sin correrse de lado', near(N1[NW]['y'], y0 - 60, 5.1) and near(N1[NW]['x'], x0, .001) and near(N1[NE]['x'], x1, .001), (N1[NW], N1[NE]))
    ok('ángulos iguales al mover la pared', not same(A0, angs()), same(A0, angs()))
    undo()

    # ============ un cuarto torcido (trapecio): al mover una pared, las inclinadas no giran ============
    T = {**S0, 'nodes': {'p0': {'x': 150, 'y': 200}, 'p1': {'x': 350, 'y': 200}, 'p2': {'x': 400, 'y': 350}, 'p3': {'x': 100, 'y': 350}},
         'walls': [{'id': 't1', 'a': 'p0', 'b': 'p1'}, {'id': 't2', 'a': 'p1', 'b': 'p2'}, {'id': 't3', 'a': 'p2', 'b': 'p3'}, {'id': 't4', 'a': 'p3', 'b': 'p0'}],
         'wins': [], 'dims': []}
    api("(s)=>window.__plano.load(s)", T); pg.wait_for_timeout(250)
    AT = angs()
    api("window.__plano.selone('wall','t1')"); pg.wait_for_timeout(200)
    r = gesture((250, 200), (250, 140))
    ok('trapecio: mover la pared de arriba no gira ninguna', not same(AT, angs(), .03), same(AT, angs(), .03))
    NT = e.S()['nodes']
    ok('y la pared sí subió', NT['p0']['y'] < 160, NT['p0'])
    undo()
    api("window.__plano.selone('wall','t2')"); pg.wait_for_timeout(200)
    r = gesture((400, 350), (430, 420))
    ok('trapecio: la punta de la pared inclinada corre por su línea', not same(AT, angs(), .03), same(AT, angs(), .03))
    NT = e.S()['nodes']
    ok('y se movió', NT['p2']['y'] > 360, NT['p2'])
    undo()
    # una punta suelta de una pared inclinada
    T2 = {**S0, 'nodes': {'q1': {'x': 100, 'y': 300}, 'q2': {'x': 220, 'y': 380}}, 'walls': [{'id': 'wz', 'a': 'q1', 'b': 'q2'}], 'wins': [], 'dims': []}
    api("(s)=>window.__plano.load(s)", T2); pg.wait_for_timeout(250)
    AZ = angs()
    api("window.__plano.selone('wall','wz')"); pg.wait_for_timeout(200)
    r = gesture((220, 380), (330, 400))
    ok('pared suelta inclinada: la punta se alarga sin girar', not same(AZ, angs(), .15) and e.S()['nodes']['q2']['x'] > 240, (same(AZ, angs(), .15), e.S()['nodes']['q2']))

    # ============ unir una punta con otra que cae justo sobre su línea, y no unir si queda al lado ============
    C = {**S0, 'nodes': {'a1': {'x': 100, 'y': 330}, 'a2': {'x': 180, 'y': 330}, 'b1': {'x': 260, 'y': 330}, 'b2': {'x': 340, 'y': 330}, 'c1': {'x': 260, 'y': 360}, 'c2': {'x': 340, 'y': 360}},
         'walls': [{'id': 'wa', 'a': 'a1', 'b': 'a2'}, {'id': 'wb', 'a': 'b1', 'b': 'b2'}], 'wins': [], 'dims': []}
    api("(s)=>window.__plano.load(s)", C); pg.wait_for_timeout(250)
    api("window.__plano.selone('wall','wa')"); pg.wait_for_timeout(200)
    r = gesture((180, 330), (262, 352))
    S2 = e.S()
    ok('la punta se pegó a la esquina que está en su línea y se unieron', len(S2['nodes']) == 3 and any(w['a'] == 'b1' or w['b'] == 'b1' for w in S2['walls'] if w['id'] == 'wa'), (S2['nodes'], S2['walls']))
    ok('sin girar', near(ang(*[S2['nodes'][S2['walls'][0]['a']][k] for k in 'xy'], *[S2['nodes'][S2['walls'][0]['b']][k] for k in 'xy']), 90, .01), S2['walls'])
    undo()
    C2 = {**C, 'nodes': {k: C['nodes'][k] for k in ('a1', 'a2', 'c1', 'c2')}, 'walls': [{'id': 'wa', 'a': 'a1', 'b': 'a2'}, {'id': 'wc', 'a': 'c1', 'b': 'c2'}]}
    api("(s)=>window.__plano.load(s)", C2); pg.wait_for_timeout(250)
    api("window.__plano.selone('wall','wa')"); pg.wait_for_timeout(200)
    r = gesture((180, 330), (262, 332))
    S2 = e.S()
    ok('una esquina que queda a un lado no se une ni jala el ángulo', len(S2['nodes']) == 4 and near(S2['nodes']['a2']['y'], 330, .001) and S2['nodes']['a2']['x'] > 240, (S2['nodes']['a2'], len(S2['nodes'])))
    undo()

    # ============ una ventana en la pared que se estira ============
    SW_ = {**S0, 'wins': [{'id': 'v1', 'w': top['id'], 'off': 100, 'len': 60}, {'id': 'v2', 'w': right['id'], 'off': 40, 'len': 50}]}
    api("(s)=>window.__plano.load(s)", SW_); pg.wait_for_timeout(250)
    if True:
        v0 = SW_['wins'][0]
        api("(id)=>window.__plano.selone('wall',id)", v0['w']); pg.wait_for_timeout(200)
        wl = [w for w in S0['walls'] if w['id'] == v0['w']][0]
        NA, NB = S0['nodes'][wl['a']], S0['nodes'][wl['b']]
        horiz = abs(NA['y'] - NB['y']) < .01
        tgt = (NB['x'] + (60 if horiz else 0), NB['y'] + (0 if horiz else 60))
        r = gesture((NB['x'], NB['y']), tgt)
        v1 = [v for v in e.S()['wins'] if v['id'] == v0['id']][0]
        ok('la ventana sigue en la pared y dentro de su largo', 0 <= v1['off'] and v1['off'] + v1['len'] <= math.hypot(NA['x'] - NB['x'], NA['y'] - NB['y']) + 61, (v0, v1))
        ok('y los ángulos de las paredes no cambiaron', not same(A0, angs()), same(A0, angs()))
        v2 = [v for v in e.S()['wins'] if v['id'] == 'v2'][0]
        ok('la ventana de la pared de al lado se movió con su pared sin salirse', v2['off'] >= 0 and v2['len'] == 50, v2)
        undo()

    # ============ medida (cota) ============
    M = {**S0, 'dims': [{'id': 'm1', 'x1': 100, 'y1': 300, 'x2': 300, 'y2': 340, 's': '2.72 m', 'sz': 16}]}
    api("(s)=>window.__plano.load(s)", M); pg.wait_for_timeout(250)
    AM = angs()
    api("window.__plano.selone('dim','m1')"); pg.wait_for_timeout(200)
    r = gesture((300, 340), (420, 560), up=False)
    ok('arrastrando la punta de una medida la lupa sale sin errores', r and not r['hidden'] and r['err'] == '', (r and r['hidden'], r and r['err']))
    D1 = e.S()['dims'][0]
    ok('la medida no giró (el ángulo es el mismo)', adiff(ang(D1['x1'], D1['y1'], D1['x2'], D1['y2']), AM['d:m1']) < 0.01, (D1, AM['d:m1']))
    ok('la otra punta no se movió y el largo cambió', D1['x1'] == 100 and D1['y1'] == 300 and math.hypot(D1['x2'] - 100, D1['y2'] - 300) > 210, D1)
    e.shot('angfijo_medida')
    touch(pg, 'pointerup', r['_tx'], r['_ty']); pg.wait_for_timeout(150)
    ok('y el número de la medida siguió al largo', e.S()['dims'][0]['s'] != '2.72 m', e.S()['dims'][0]['s'])
    undo()
    # la punta 1 (la de salida) hacia el otro lado
    api("window.__plano.selone('dim','m1')"); pg.wait_for_timeout(200)
    r = gesture((100, 300), (40, 240))
    D1 = e.S()['dims'][0]
    ok('la punta 1 también corre por la línea (sin girar) y la 2 se queda', adiff(ang(D1['x1'], D1['y1'], D1['x2'], D1['y2']), AM['d:m1']) < 0.01 and D1['x2'] == 300 and D1['y2'] == 340 and D1['x1'] < 100, D1)
    undo()
    # Imán: una medida horizontal, la punta cerca de una esquina de la pared
    MH = {**S0, 'dims': [{'id': 'mh', 'x1': 100, 'y1': 360, 'x2': 200, 'y2': 360, 's': '1.3 m', 'sz': 16}]}
    api("(s)=>window.__plano.load(s)", MH); pg.wait_for_timeout(250)
    api("window.__plano.imanSet(true)")
    api("window.__plano.selone('dim','mh')"); pg.wait_for_timeout(200)
    ex, ey = x1 - 5.5, y0 + 5.5     # la esquina interior de la pared (arriba a la derecha): medio grueso hacia adentro
    r = gesture((200, 360), (ex + 6, ey + 9), up=False)
    D1 = e.S()['dims'][0]
    ok('con imán la medida horizontal sigue horizontal', D1['y1'] == 360 and D1['y2'] == 360, D1)
    ok('y la punta queda a la altura (x) de la esquina', near(D1['x2'], ex, 0.6), (D1['x2'], ex))
    ok('con la etiqueta de «en línea con»', r['lbl'] and 'En línea con' in r['lbl'], r['lbl'])
    e.shot('angfijo_iman')
    touch(pg, 'pointerup', r['_tx'], r['_ty']); pg.wait_for_timeout(150)
    undo()

    # ============ varias piezas juntas ============
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    api("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'wall',id:i})))", [top['id'], left['id']]); pg.wait_for_timeout(250)
    r = gesture((x0 + 60, y0), (x0 + 90, y0 - 50))
    N1 = e.S()['nodes']
    ok('mover la de arriba y la izquierda juntas: subieron', N1[NW]['y'] < y0 - 40 and N1[NE]['y'] < y0 - 40, (N1[NW], N1[NE]))
    ok('la de la derecha y la de abajo (sin elegir) no giraron', not same(A0, angs()), same(A0, angs()))
    undo()

    # ============ con el ajuste en «Libre» vuelve a ser como antes ============
    api("window.__plano.afSet(false)")
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    r = gesture((x1, y0), (x1 + 80, y0 + 60))
    N1 = e.S()['nodes']
    ok('en Libre la punta va adonde se suelta (y cambia el ángulo)', near(N1[NE]['y'], y0 + 60, 5.1) and adiff(angs()['w:' + top['id']], A0['w:' + top['id']]) > 5, N1[NE])
    undo()
    api("window.__plano.afSet(true)")

    # ============ el ángulo del menú sigue funcionando ============
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(300)
    inp = pg.locator('#insp input[aria-label^="Ángulo"]')
    ok('el menú de la pared tiene su campo de ángulo', inp.count() == 1, inp.count())
    if inp.count() == 1:
        inp.fill('100'); inp.press('Enter'); pg.wait_for_timeout(250)
        ok('y al escribir 100° la pared gira', adiff(angs()['w:' + top['id']], 100) < .1, angs()['w:' + top['id']])
    ok('sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.b.close()
