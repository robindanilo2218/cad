import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.06): return a is not None and abs(a - b) <= t

def touch(pg, kind, cx, cy, pid=7):
    pg.evaluate("""([k,x,y,pid])=>{const st=document.getElementById('stage');
      st.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [kind, cx, cy, pid])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    def api(js, a=None): return pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    L = lambda: api("window.__plano.lupa()")
    api("window.__plano.afSet(false)")   # estas pruebas son de la lupa y el imán con el arrastre libre; el ángulo fijo se prueba en t_angfijo
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    # el cuarto se corre a donde esperan los toques de abajo (ahora se pone arriba a la izquierda de la hoja)
    S1 = e.S(); dx = 275 - min(n['x'] for n in S1['nodes'].values()); dy = 440 - min(n['y'] for n in S1['nodes'].values())
    for q in list(S1['nodes'].values()) + S1.get('rooms', []): q['x'] += dx; q['y'] += dy
    api("s=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)
    S0 = e.S()
    N = S0['nodes']
    nid = lambda x, y: [k for k, n in N.items() if abs(n['x'] - x) < .01 and abs(n['y'] - y) < .01][0]
    xs = sorted(set(n['x'] for n in N.values())); ys = sorted(set(n['y'] for n in N.values()))
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    NW = nid(x0, y0)
    top = [w for w in S0['walls'] if {w['a'], w['b']} == {NW, nid(x1, y0)}][0]

    def gesture(a, b, up=True, steps=8, wig=True, pause=90):
        """el dedo baja en a (mundo), se aleja un poco (para pasar el umbral) y llega a b; devuelve la lupa"""
        sx, sy = e.c(*a); tx, ty = e.c(*b)
        touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(80)
        if wig:
            touch(pg, 'pointermove', sx + 20, sy - 20); pg.wait_for_timeout(30)
            touch(pg, 'pointermove', sx + 40, sy - 40); pg.wait_for_timeout(30)
            ox, oy = sx + 40, sy - 40
        else:
            ox, oy = sx, sy
        for i in range(1, steps + 1):
            touch(pg, 'pointermove', ox + (tx - ox) * i / steps, oy + (ty - oy) * i / steps); pg.wait_for_timeout(25)
        pg.wait_for_timeout(pause)
        r = L(); r['_tx'], r['_ty'] = tx, ty
        if up: suelta(r)
        return r
    def suelta(r): touch(pg, 'pointerup', r['_tx'], r['_ty']); pg.wait_for_timeout(150)
    def mueve(r, w):
        tx, ty = e.c(*w); touch(pg, 'pointermove', tx, ty); pg.wait_for_timeout(90); r2 = L(); r2['_tx'], r2['_ty'] = tx, ty; return r2
    def limpia(r, que):
        ok(que + ': la lupa sale, limpia y sin errores', r and not r['hidden'] and r['refs'] == ['#gBg', '#gDyn'] and r['err'] == '', (r and r['hidden'], r and r['refs'], r and r['err']))

    # ============ la esquina que comparten dos paredes ============
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    r = gesture((x0, y0), (x0 - 40, y0 - 30), up=False)
    limpia(r, 'arrastrar la esquina de dos paredes')
    I = r['info']
    ok('al llevarla lejos de otras esquinas, mira el punto con la mirilla', I['mode'] == 'punto' and not r['nox'], (I['mode'], r['nox']))
    e.shot('lupa_t2_esquina')
    suelta(r)
    ok('y la esquina quedó donde se soltó', near(e.S()['nodes'][NW]['x'], x0 - 40) and near(e.S()['nodes'][NW]['y'], y0 - 30), e.S()['nodes'][NW])
    pg.click('#bUndo'); pg.wait_for_timeout(250)

    # ============ una punta suelta que se acerca a una esquina ============
    api("(s)=>window.__plano.load(s)", {**S0, 'nodes': {**N, 'q1': {'x': 100, 'y': 330}, 'q2': {'x': 180, 'y': 330}}, 'walls': S0['walls'] + [{'id': 'wz1', 'a': 'q1', 'b': 'q2'}]}); pg.wait_for_timeout(250)
    api("window.__plano.selone('wall','wz1')"); pg.wait_for_timeout(200)
    r = gesture((180, 330), (x0 - 20, y0 - 5), up=False)
    limpia(r, 'arrastrar la punta de una pared suelta')
    I = r['info']
    ok('cerca de una esquina mira el contacto con ella', I['mode'] == 'contacto' and I['t'] == 'esquina' and 15 < I['gap'] < 24, I)
    ok('y dice cuánto falta, en naranja', re.match(r'^\d+ cm · esquina$', r['lbl']) is not None and r['lbc'] == 'gap', (r['lbl'], r['lbc']))
    ok('con la línea de lo que falta y sus dos puntas', r['gn'] == 4, r['gn'])
    e.shot('lupa_t2_punta_cerca')
    Klejos = I['K']
    r = mueve(r, (x0 - 5, y0 - 3)); I = r['info']
    ok('más cerca amplía más', I['K'] > Klejos, (I['K'], Klejos))
    r = mueve(r, (x0 - 3, y0 - 2)); I = r['info']
    ok('al unirse a la esquina dice «unida · esquina» en verde', abs(I['gap']) <= .4 and r['lbl'] == 'unida · esquina' and r['lbc'] == 'ok', (I['gap'], r['lbl'], r['lbc']))
    ok('y marca solo un aro en la unión', r['gn'] == 2, r['gn'])
    ok('con un ancho que deja ver las caras de las dos paredes (más de 30 unidades)', float(r['vb'].split()[2]) > 30, r['vb'])
    e.shot('lupa_t2_unida')
    suelta(r)
    S1 = e.S()
    w9 = [w for w in S1['walls'] if w['id'] == 'wz1'][0]
    ok('al soltar, la punta quedó unida a la esquina del cuarto', w9['b'] == NW and 'q2' not in S1['nodes'], (w9, NW))

    # ============ pared nueva que empieza o termina en una esquina ============
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    e.tool('wall'); pg.wait_for_timeout(100)
    sx, sy = e.c(x0, y0)
    touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(120)
    r = L()
    ok('al empezar una pared sobre una esquina, la lupa sale y dice «unida · esquina»', not r['hidden'] and r['lbl'] == 'unida · esquina' and r['lbc'] == 'ok' and r['err'] == '', (r['hidden'], r['lbl'], r['err']))
    touch(pg, 'pointerup', sx, sy); pg.wait_for_timeout(120)
    ok('y se esconde al soltar', L()['hidden'])
    a = (150, 300)
    sx, sy = e.c(*a); tx, ty = e.c(x0 - 20, y0 - 5)
    touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(100)
    r = L()
    ok('al empezar lejos de todo, mira el punto con la mirilla', not r['hidden'] and r['info']['mode'] == 'punto' and not r['nox'], (r['hidden'], r['info']))
    for i in range(1, 9): touch(pg, 'pointermove', sx + (tx - sx) * i / 8, sy + (ty - sy) * i / 8); pg.wait_for_timeout(25)
    pg.wait_for_timeout(90)
    r = L(); r['_tx'], r['_ty'] = tx, ty; I = r['info']
    limpia(r, 'una pared nueva que se acerca a una esquina')
    ok('dice cuánto falta para la esquina', I['mode'] == 'contacto' and I['t'] == 'esquina' and re.match(r'^\d+ cm · esquina$', r['lbl']) is not None, (I, r['lbl']))
    ok('y se ve la pared que se traza más la línea de lo que falta', r['gn'] >= 4, r['gn'])
    r = mueve(r, (x0 - 4, y0 - 2)); I = r['info']
    ok('al llegar, «unida · esquina»', r['lbl'] == 'unida · esquina' and r['lbc'] == 'ok', (r['lbl'], r['lbc']))
    suelta(r)
    S2 = e.S()
    nw = S2['walls'][-1]
    ok('y la pared nueva queda unida a la esquina', len(S2['walls']) == len(S0['walls']) + 1 and nw['b'] == NW, (nw, NW))

    # ============ mover una pared entera ============
    api("(s)=>window.__plano.load(s)", {**S0, 'dims': []}); pg.wait_for_timeout(250)
    e.tool('select'); pg.wait_for_timeout(100)
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    r = gesture(((x0 + x1) / 2, y0), ((x0 + x1) / 2, y0 + 40), up=False)
    limpia(r, 'mover una pared')
    ok('mira la pared o su punto medio y no se queda en blanco', r['info'] is not None and r['info']['mode'] in ('centro', 'contacto', 'punto'), r['info'])
    suelta(r)

    # ============ una puerta o ventana ============
    api("(s)=>window.__plano.load(s)", {**S0, 'wins': [{'id': 'v1', 'w': top['id'], 'off': 100, 'len': 60}]}); pg.wait_for_timeout(250)
    ax = N[top['a']]['x']; ux = 1 if N[top['b']]['x'] > ax else -1
    wx = lambda t: ax + ux * t
    api("window.__plano.selone('win','v1')"); pg.wait_for_timeout(200)
    r = gesture((wx(130), y0), (wx(170), y0), up=False)
    limpia(r, 'mover una ventana por su pared')
    suelta(r)
    api("window.__plano.selone('win','v1')"); pg.wait_for_timeout(200)
    v = e.S()['wins'][0]
    r = gesture((wx(v['off'] + v['len']), y0), (wx(v['off'] + v['len'] + 30), y0), up=False)
    limpia(r, 'estirar una ventana desde su punta')
    suelta(r)

    # ============ medida: moverla entera, y tubo ============
    api("(s)=>window.__plano.load(s)", {**S0, 'dims': [{'id': 'd1', 'x1': 300, 'y1': 600, 'x2': 450, 'y2': 600, 's': '2.00 m', 'sz': 16}]}); pg.wait_for_timeout(250)
    api("window.__plano.selone('dim','d1')"); pg.wait_for_timeout(200)
    r = gesture((375, 600), (375, 560), up=False)
    limpia(r, 'mover una medida entera')
    suelta(r)
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    api("window.__plano.pipePut('af',320,500,450,500,.5,0)"); pg.wait_for_timeout(250)
    pid = api("window.__plano.pipes()[0].id")
    api("(id)=>window.__plano.selone('pipe',id)", pid); pg.wait_for_timeout(200)
    r = gesture((385, 500), (385, 540), up=False)
    limpia(r, 'mover un tubo entero')
    suelta(r)
    api("(id)=>window.__plano.selone('pipe',id)", pid); pg.wait_for_timeout(200)
    r = gesture((450, 540), (470, 560), up=False)
    limpia(r, 'estirar la punta de un tubo')
    suelta(r)

    # ============ una pared que se mueve contra otra cosa que no es esquina ============
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
