import sys, json, math, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=.05): return a is not None and abs(a - b) <= t
# la diagonal queda al 70 %% del largo (AR_ZP): las dos esquinas corren juntas λ veces el tramo parejo hacia la punta
def lam(c): return (.7 - .5) / ((1 - .25) / 2 + .25 * .64 * c)
def corner_off(cv): return (1 + lam(math.sqrt(1 - cv * cv))) * .64 * .25 * cv * 300      # cuánto se aparta de la recta la primera esquina (px) en una flecha de 300
def cv_for(off):
    lo, hi = 0.0, .8
    for _ in range(60):
        mid = (lo + hi) / 2
        if corner_off(mid) < off: lo = mid
        else: hi = mid
    return (lo + hi) / 2
GREEN = '#17a64f'
def plan(dims):
    return {"v": 1, "seq": 60, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [], "txts": [], "dims": dims}
Z1 = {"id": "a1", "x1": 100, "y1": 300, "x2": 400, "y2": 300, "s": "", "sz": 16, "ar": 1, "sh": "z", "cv": .14}
def one(e, i='a1'):
    r = [d for d in e.S()['dims'] if d['id'] == i]
    return r[0] if r else None

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.blank()"); pg.wait_for_timeout(150)

    # ---------- la herramienta trae la Z junto a recta, curva y onda ----------
    e.tool('arrow')
    ok('la barra de la herramienta trae Recta, Curva, Onda y Z', all(pg.locator('#insp button:text-is("%s")' % t).count() == 1 for t in ('Recta', 'Curva', 'Onda', 'Z')))
    pg.click('#insp button:text-is("Z")'); pg.wait_for_timeout(80)
    ok('elegir Z cambia la forma con la que salen las nuevas', api("window.__plano.arLast()")['sh'] == 'z', api("window.__plano.arLast()"))
    e.drag(100, 300, 400, 300, steps=12)
    ar = [d for d in e.S()['dims'] if d.get('ar')]
    ok('arrastrar crea una flecha en Z con su doblez de siempre (.14)', len(ar) == 1 and ar[0].get('sh') == 'z' and near(ar[0].get('cv'), .14, .001), ar)

    # ---------- la forma: dos tramos parejos unidos por una diagonal que vuelve ----------
    api("(j)=>window.__plano.load(j)", plan([dict(Z1)])); pg.wait_for_timeout(150)
    api("window.__plano.setView(250,300,1)"); pg.wait_for_timeout(100)
    G = api("window.__plano.arGeom('a1')")
    A, B, P1, P2 = (100, 300), (400, 300), (G['P1']['x'], G['P1']['y']), (G['P2']['x'], G['P2']['y'])
    v1, v2 = (P1[0] - A[0], P1[1] - A[1]), (B[0] - P2[0], B[1] - P2[1])
    # los tramos salen a 64 %% del largo inclinados sen φ = .14, las esquinas se acercan al centro hasta dejar la diagonal en el 25 %%
    # (tramos de ≈ 160) y después corren juntas hacia la punta λ = .375 de un tramo: el primero mide 1.375 × 160 y el último .625 × 160
    cs_, sn_ = math.sqrt(1 - .14 ** 2), .14
    l0 = lam(cs_)
    v0e = (.75 * 150 + .25 * 192 * cs_, -.25 * 192 * sn_)
    v1e, v2e = ((1 + l0) * v0e[0], (1 + l0) * v0e[1]), ((1 - l0) * v0e[0], (1 - l0) * v0e[1])
    cr = v1[0] * v2[1] - v1[1] * v2[0]
    ok('la forma es «z» y el primer y el último tramo son paralelos (el primero largo y el último corto)', G['sh'] == 'z' and abs(cr) < .05 * math.hypot(*v1) * math.hypot(*v2) and math.hypot(*v1) > math.hypot(*v2), (v1, v2))
    ok('el primer tramo mide ≈ 220 y el último ≈ 100 de 300 (la diagonal quedó al 70 %% del largo)', near(math.hypot(*v1), math.hypot(*v1e), .1) and near(math.hypot(*v2), math.hypot(*v2e), .1) and 215 < math.hypot(*v1) < 225 and 95 < math.hypot(*v2) < 105, (math.hypot(*v1), math.hypot(*v2), math.hypot(*v1e), math.hypot(*v2e)))
    K = ((P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2)
    ok('el centro de la diagonal queda al 70 %% del largo, entre el medio y la punta (x ≈ 310)', near(K[0], 100 + .7 * 300, .3) and abs(K[1] - 300) < 4, K)
    w = (v1[0] / math.hypot(*v1), v1[1] / math.hypot(*v1))
    sepa = abs((B[0] - A[0]) * w[1] - (B[1] - A[1]) * w[0])
    ok('los dos tramos van parejos y separados ≈ 12.6 (300 × 6.72 / 160.2)', near(sepa, 300 * abs(v1e[1]) / math.hypot(*v1e), .05), sepa)
    diag = (P2[0] - P1[0], P2[1] - P1[1])
    diag_ant = math.hypot(300 - 2 * 192 * cs_, 2 * 192 * sn_)
    ok('la diagonal vuelve hacia atrás, como la letra, pero corta (avanza menos de 0 sobre la recta)', diag[0] < -10 and diag[1] > 8, diag)
    ok('la diagonal del medio mide el 25 %% de lo que medía (%.1f de %.1f)' % (.25 * diag_ant, diag_ant), near(math.hypot(*diag), .25 * diag_ant, .3), (math.hypot(*diag), diag_ant))
    ok('la diagonal es corta frente a los tramos (menos de la tercera parte del corto y de la octava del largo)', math.hypot(*diag) < math.hypot(*v2) / 3 and math.hypot(*diag) < math.hypot(*v1) / 8, (math.hypot(*diag), math.hypot(*v1), math.hypot(*v2)))
    bp = api("window.__plano.arBend('a1')")
    ok('la agarradera es la primera esquina', near(bp['x'], P1[0], .01) and near(bp['y'], P1[1], .01), bp)
    d_mid = api("([x,y])=>window.__plano.arDist('a1',x,y)", [K[0], 300])
    ok('la diagonal pasa a un par de píxeles del 70 %% de la recta que une las puntas', d_mid is not None and d_mid < 3, d_mid)
    d_c = api("window.__plano.arDist('a1',250,300)")
    ok('y ya no pasa por el medio de la recta (ahí solo está el tramo largo, a ≈ 6)', d_c is not None and 4 < d_c < 9, d_c)
    def dseg(px, py, a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - a[0] - t * dx, py - a[1] - t * dy)
    poly = [A, P1, P2, B]
    for (qx, qy) in ((250, 330), (150, 330), (320, 250)):
        dm = min(dseg(qx, qy, poly[i], poly[i + 1]) for i in range(3)); da = api("([x,y])=>window.__plano.arDist('a1',x,y)", [qx, qy])
        ok('la distancia al trazo quebrado en (%d,%d) es la de sus tres tramos (%.1f)' % (qx, qy, dm), da is not None and near(da, dm, .6), (da, dm))
    ok('tocar la diagonal la elige', (api("window.__plano.pick(%f,%f)" % K) or {}).get('id') == 'a1')
    ok('tocar el tramo largo la elige', (api("window.__plano.pick(%f,%f)" % ((A[0] + P1[0]) / 2, (A[1] + P1[1]) / 2)) or {}).get('id') == 'a1')
    ok('tocar el hueco entre los tramos no la elige', api("window.__plano.pick(150,330)") is None)

    # ---------- doblarla jalando la esquina ----------
    api("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(100)
    e.drag(P1[0], P1[1], P1[0], P1[1] - 20, steps=10)
    a = one(e)
    ok('jalar la esquina hacia afuera la hace más honda y la esquina sigue al dedo (cv ≈ %.3f)' % cv_for(corner_off(.14) + 20), a['sh'] == 'z' and near(a['cv'], cv_for(corner_off(.14) + 20), .02), a)
    bp = api("window.__plano.arBend('a1')")
    e.drag(bp['x'], bp['y'], bp['x'], 300, steps=10)
    a = one(e)
    ok('jalarla hasta la recta la deja recta', 'sh' not in a and 'cv' not in a, a)
    api("(j)=>window.__plano.load(j)", plan([dict(Z1)])); pg.wait_for_timeout(120); api("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(100)
    bp = api("window.__plano.arBend('a1')")
    e.drag(bp['x'], bp['y'], bp['x'], 330, steps=10)
    a = one(e)
    ok('pasarla al otro lado la voltea (cv negativo, el mismo ancho de lado)', a['sh'] == 'z' and a['cv'] < -.1, a)

    # ---------- los botones de la tarjeta ----------
    api("(j)=>window.__plano.load(j)", plan([{"id": "a1", "x1": 100, "y1": 300, "x2": 400, "y2": 300, "s": "", "sz": 16, "ar": 1, "sh": "c", "cv": -.2}])); pg.wait_for_timeout(120)
    api("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(120)
    pg.click('#insp button:text-is("Z")'); pg.wait_for_timeout(100)
    a = one(e)
    ok('«Z» en una curva con doblez negativo la pasa a zeta del mismo lado (cv -.14)', a['sh'] == 'z' and near(a['cv'], -.14, .001), a)
    ok('la tarjeta marca «Z» y los botones caben en el celular en tres renglones', pg.locator('#insp .dcols.ar button.on:text-is("Z")').count() == 1 and pg.locator('#insp .dcols.ar').count() == 3, pg.locator('#insp .dcols.ar').count())
    lay = api("(()=>{var b=[...document.querySelectorAll('#insp .dcols.ar button')].map(x=>x.getBoundingClientRect().right);return{max:Math.max.apply(null,b),w:innerWidth,sw:document.documentElement.scrollWidth}})()")
    ok('nada se sale de la pantalla', lay['max'] <= lay['w'] and lay['sw'] <= lay['w'], lay)
    pg.click('#insp button:text-is("Recta")'); pg.wait_for_timeout(80)
    a = one(e)
    ok('«Recta» la deja recta', 'sh' not in a and 'cv' not in a, a)
    pg.click('#insp button:text-is("Z")'); pg.wait_for_timeout(80)
    a = one(e)
    ok('«Z» en una recta sale con el doblez de siempre (.14)', a['sh'] == 'z' and near(a['cv'], .14, .001), a)

    # ---------- invertir, dibujo, DXF, guardado ----------
    g0 = api("window.__plano.arGeom('a1')")
    pg.click('#insp button:text-is("Invertir")'); pg.wait_for_timeout(100)
    a = one(e); g1 = api("window.__plano.arGeom('a1')")
    k1 = ((g1['P1']['x'] + g1['P2']['x']) / 2, (g1['P1']['y'] + g1['P2']['y']) / 2)
    ok('«Invertir» cambia las puntas y la diagonal sigue cerca de la punta (ahora la de la izquierda: al 70 %% del lado nuevo, x ≈ 190)', a['x1'] == 400 and a['x2'] == 100 and near(a['cv'], .14, .001) and near(k1[0], 400 - .7 * 300, .3) and abs(k1[1] - 300) < 4, (a, k1))
    e.tap(20, 20)
    n = api("(c)=>document.querySelectorAll('#svg path[stroke=\"'+c+'\"]').length", GREEN)
    ok('se dibuja en verde (trazo, segunda pasada y dos rayas de punta)', n >= 4, n)
    m = api("window.__plano.meas()")
    ok('para el DXF la zeta sale con sus esquinas (4 puntos o más) y no cuenta como medida', len(m['arrows']) == 1 and len(m['arrows'][0]['pts']) >= 4 and len(m['dims']) == 0, (len(m['arrows']), len(m['arrows'][0]['pts']) if m['arrows'] else 0))
    api("(j)=>window.__plano.load(j)", plan([dict(Z1, id='b1', cv=None), {"id": "b2", "x1": 10, "y1": 10, "x2": 200, "y2": 10, "s": "", "sz": 16, "ar": 1, "sh": "q", "cv": .2}])); pg.wait_for_timeout(120)
    st = {d['id']: d for d in e.S()['dims']}
    ok('al abrir un plano: una zeta sin doblez queda zeta (sale con .14) y una forma inventada se quita', st['b1'].get('sh') == 'z' and 'sh' not in st['b2'] and 'cv' not in st['b2'], st)
    gb = api("window.__plano.arGeom('b1')")
    ok('la zeta sin doblez se dibuja con el de siempre', gb and near(gb['cv'], .14, .001), gb)
    ok('no hubo errores de consola', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
