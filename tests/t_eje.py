import sys, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.6): return a is not None and abs(a - b) <= t

def touch(pg, kind, cx, cy, pid=7):
    pg.evaluate("""([k,x,y,pid])=>{const st=document.getElementById('stage');
      st.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [kind, cx, cy, pid])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    EJ = lambda: api("window.__plano.ej()")
    LU = lambda: api("window.__plano.lupa()")
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S0 = {**e.S(), 'dims': []}
    # el cuarto se corre a donde esperan los toques de abajo (ahora se pone arriba a la izquierda de la hoja)
    dx = 275 - min(n['x'] for n in S0['nodes'].values()); dy = 440 - min(n['y'] for n in S0['nodes'].values())
    for q in list(S0['nodes'].values()) + S0.get('rooms', []): q['x'] += dx; q['y'] += dy
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    N = S0['nodes']
    xs = sorted(set(n['x'] for n in N.values())); ys = sorted(set(n['y'] for n in N.values()))
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]          # esquinas de los ejes de las paredes
    api("window.__plano.imanSet(false)")
    ok('por defecto el eje fijo está prendido', api("window.__plano.ejOn()") is True)

    def dn(x, y): sx, sy = e.c(x, y); touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(60); return sx, sy
    def mv(x, y, wait=40): sx, sy = e.c(x, y); touch(pg, 'pointermove', sx, sy); pg.wait_for_timeout(wait)
    def up(x, y): sx, sy = e.c(x, y); touch(pg, 'pointerup', sx, sy); pg.wait_for_timeout(150)
    def start_dim(ax, ay, tx, ty):
        """pone el dedo en (ax,ay), lo lleva hasta cerca de (tx,ty) y lo deja ahí"""
        dn(ax, ay)
        mv(ax + 15, ay + 15); mv(ax + 40, ay + 20)
        steps = 8
        for i in range(1, steps + 1): mv(ax + 40 + (tx - ax - 40) * i / steps, ay + 20 + (ty - ay - 20) * i / steps)

    # ---------- A. la línea guía sale sola cuando la punta queda a la altura de una esquina ----------
    e.tool('dim')
    start_dim(150, 300, x1 + 3, 300)
    r = EJ()
    ok('la medida se alinea con la x de la esquina de la pared', r['kind'] == 'newdim' and r['b'] and near(r['b']['x'], x1, .01) and r['b']['gx'], r)
    nlin = api("document.querySelectorAll('#gOv line[stroke-dasharray]').length")
    ok('y se ve su línea guía punteada', nlin >= 1, nlin)
    ok('la lupa también dibuja la guía (línea y aro)', LU()['gg'] >= 2 and LU()['err'] == '', (LU()['gg'], LU()['err']))
    e.shot('eje_guia')

    # ---------- B. quedarse quieto fija el punto; al bajar recto la x no se mueve ----------
    ok('todavía sin pausa no hay nada fijado', not EJ()['arm'] and EJ()['lk'] is None)
    pg.wait_for_timeout(700)
    r = EJ()
    ok('después de una pausa se fija el punto', r['arm'] and r['lk'] is None and r['lbl'].startswith('Fijado'), r)
    ok('el punto fijado queda en la x de la esquina', near(r['b']['x'], x1, .01), r['b'])
    e.shot('eje_fijado')
    mv(x1 + 14, 330); mv(x1 + 9, 380); mv(x1 - 10, 450); mv(x1 + 12, 520); mv(x1 + 6, 600, 90)
    r = EJ()
    ok('al mover recto hacia abajo, la x se queda en la de la esquina', r['lk'] and r['lk']['k'] == 'x' and near(r['b']['x'], x1, .01) and r['b']['y'] > 560, r)
    ok('la etiqueta dice que la vertical está fija', r['lbl'] == 'Vertical fija' and LU()['lbl'] == 'Vertical fija', (r['lbl'], LU()['lbl']))
    ok('la lupa no da error', LU()['err'] == '', LU()['err'])
    e.shot('eje_vertical')

    # ---------- C. si te desvías mucho de lado, se suelta ----------
    mv(x1 + 80, 610); mv(x1 + 170, 615); mv(x1 + 260, 620, 90)
    r = EJ()
    ok('al desviarte más de un 60% de lo que avanzas, el eje se suelta', r['lk'] is None and r['b']['x'] > x1 + 200, r)
    up(x1 + 260, 620)
    D = e.S()['dims']
    ok('al soltar queda la medida con esa punta', len(D) == 1 and D[0]['x2'] > x1 + 200, D)
    api("window.__plano.undo && window.__plano.undo()"); pg.click('#bUndo'); pg.wait_for_timeout(200)

    # ---------- D. sin pausa no se fija nada ----------
    e.tool('dim')
    start_dim(150, 300, x1 + 3, 300)
    mv(x1 + 20, 360); mv(x1 + 40, 450); mv(x1 + 60, 560, 90)
    r = EJ()
    ok('sin pausa la punta sigue al dedo (no queda fija)', r['lk'] is None and not r['arm'] and r['b']['x'] > x1 + 40, r)
    up(x1 + 60, 560)
    pg.click('#bUndo'); pg.wait_for_timeout(200)

    # ---------- E. el eje de la y: pausa y mover hacia los lados ----------
    e.tool('dim')
    start_dim(150, y0 + 130, 200, y0 + 4)
    r = EJ()
    ok('se alinea con la y de la esquina de arriba', r['b'] and near(r['b']['y'], y0, .01) and r['b']['gy'], r)
    pg.wait_for_timeout(700)
    mv(260, y0 + 12); mv(330, y0 - 9); mv(420, y0 + 10); mv(500, y0 - 6, 90)
    r = EJ()
    ok('al mover a los lados la y se queda fija', r['lk'] and r['lk']['k'] == 'y' and near(r['b']['y'], y0, .01) and r['b']['x'] > 460, r)
    ok('la etiqueta dice horizontal fija', r['lbl'] == 'Horizontal fija', r['lbl'])
    up(500, y0 - 6)
    D = e.S()['dims']
    ok('la medida queda horizontal', len(D) == 1 and near(D[0]['y2'], y0, .01) and D[0]['x2'] > 460, D)
    pg.click('#bUndo'); pg.wait_for_timeout(200)

    # ---------- F. volver a quedarse quieto fija de nuevo ----------
    e.tool('dim')
    start_dim(150, 300, x1 + 3, 300)
    pg.wait_for_timeout(700)
    mv(x1 + 8, 420); mv(x1 + 5, 520, 90)
    ok('primera pausa: la x fija', EJ()['lk'] and EJ()['lk']['k'] == 'x')
    pg.wait_for_timeout(700)
    r = EJ()
    ok('otra pausa en medio del recorrido: vuelve a fijar el punto', r['arm'] and r['lk'] is None, r)
    mv(x1 + 50, 524); mv(x1 + 120, 515); mv(x1 + 200, 523, 90)
    r = EJ()
    ok('y ahora al ir de lado, queda fija la y de ese punto', r['lk'] and r['lk']['k'] == 'y' and near(r['b']['y'], 520, 5.1) and r['b']['x'] > x1 + 150, r)
    up(x1 + 200, 523)
    pg.click('#bUndo'); pg.wait_for_timeout(200)

    # ---------- G. con el imán, la punta queda a la altura del punto notable ----------
    api("window.__plano.imanSet(true)")
    e.tool('dim')
    start_dim(150, 300, x1 - 5, y0 + 5)
    r = EJ()
    ok('con imán pegado a la esquina interior', r['b'] and r['b']['lb'], r)
    up(x1 - 5, y0 + 5)
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    api("window.__plano.imanSet(false)")

    # ---------- H. en Pared también ----------
    e.tool('wall')
    start_dim(150, 250, x0 - 2, 250)
    pg.wait_for_timeout(700)
    mv(x0 + 6, 300); mv(x0 - 5, 350, 90)
    r = EJ()
    ok('Pared: pausa y a mover recto fija la x', r['kind'] == 'newwall' and r['lk'] and r['lk']['k'] == 'x', r)
    up(x0 - 5, 350)
    W = e.S()['walls']
    ok('la pared nueva queda vertical', len(W) == 5, len(W))
    pg.click('#bUndo'); pg.wait_for_timeout(200)

    # ---------- I. apagado ----------
    api("window.__plano.ejSet(false)")
    e.tool('dim')
    start_dim(150, 300, x1 + 3, 300)
    pg.wait_for_timeout(700)
    mv(x1 + 8, 420); mv(x1 + 40, 520, 90)
    r = EJ()
    ok('con el eje apagado la pausa no fija nada', not r['arm'] and r['lk'] is None, r)
    up(x1 + 40, 520)
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    api("window.__plano.ejSet(true)")

    # ---------- J. la punta de una medida ya puesta: la guía va del punto notable a la punta ----------
    MH = {**S0, 'dims': [{'id': 'mh', 'x1': 100, 'y1': 360, 'x2': 200, 'y2': 360, 's': '1.3 m', 'sz': 16}]}
    api("(s)=>window.__plano.load(s)", MH); pg.wait_for_timeout(250)
    api("window.__plano.imanSet(true)")
    api("window.__plano.selone('dim','mh')"); pg.wait_for_timeout(200)
    ex, ey = x1 - 5.5, y0 + 5.5
    dn(200, 360); mv(215, 372); mv(240, 380)
    for i in range(1, 9): mv(240 + (ex + 6 - 240) * i / 8, 380 + (ey + 9 - 380) * i / 8)
    pg.wait_for_timeout(120)
    r = EJ()
    ok('la punta de la medida (ángulo fijo) queda a la altura de la esquina', r['kind'] == 'dimend' and r['b'] and near(r['b']['x'], ex, .6) and r['b']['gd'], r)
    ok('y se ve la guía de la esquina a la punta', api("document.querySelectorAll('#gOv line[stroke-dasharray]').length") >= 1)
    e.shot('eje_dimend')
    up(ex + 6, ey + 9)
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    api("window.__plano.imanSet(false)")

    # ---------- K. la punta de una pared suelta se alinea con la esquina de otra: se ve la guía ----------
    K = {**S0, 'nodes': {'a1': {'x': 100, 'y': 330}, 'a2': {'x': 180, 'y': 330}, 'c1': {'x': 400, 'y': 100}, 'c2': {'x': 460, 'y': 100}},
         'walls': [{'id': 'wa', 'a': 'a1', 'b': 'a2'}, {'id': 'wc', 'a': 'c1', 'b': 'c2'}], 'wins': [], 'dims': []}
    api("(s)=>window.__plano.load(s)", K); pg.wait_for_timeout(250)
    api("window.__plano.selone('wall','wa')"); pg.wait_for_timeout(200)
    dn(180, 330); mv(195, 340); mv(215, 345)
    for i in range(1, 9): mv(215 + (404 - 215) * i / 8, 345 - 10 * i / 8)
    pg.wait_for_timeout(120)
    r = EJ()
    ok('la punta de la pared se alinea con la x de la otra esquina y sale la guía', r['kind'] == 'node' and r['b'] and near(r['b']['x'], 400, .01) and r['b']['gd'], r)
    up(404, 335)
    pg.click('#bUndo'); pg.wait_for_timeout(200)

    ok('sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.b.close()
