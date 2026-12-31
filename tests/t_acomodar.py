import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# «Acomodar muebles» y la revisión de espacios, cuarto por cuarto.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
M = 75; X0, Y0 = 150, 200; HALF = 5.5
def cuarto(n, w, l, objs, door=('d', 0.3, 0.9), win=('u', None, 1.2)):
    N = {'n1': {'x': X0 - HALF, 'y': Y0 - HALF}, 'n2': {'x': X0 + w*M + HALF, 'y': Y0 - HALF}, 'n3': {'x': X0 + w*M + HALF, 'y': Y0 + l*M + HALF}, 'n4': {'x': X0 - HALF, 'y': Y0 + l*M + HALF}}
    W = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    V = []
    def ab(spec, k, i):
        if not spec: return
        lado, off, an = spec
        L = w if lado in 'ud' else l
        if off is None: off = (L - an) / 2
        wid = {'u': 'w1', 'r': 'w2', 'd': 'w3', 'l': 'w4'}[lado]
        o = off*M + HALF
        if lado in 'dl': o = (L - off - an)*M + HALF
        v = {'id': 'v%d' % i, 'w': wid, 'off': o, 'len': an*M}
        if k: v['k'] = k
        V.append(v)
    ab(door, 'd', 1); ab(win, None, 2)
    O = []
    D = dict(cama=(1.6,2), arm=(1.2,.6), mesanoc=(.45,.4), comoda=(1.2,.5), sofa=(2,.9), muetv=(1.6,.45), mesacen=(1,.55), sillon=(.85,.85), planta=(.45,.45), mesalat=(.45,.45),
             ref=(.75,.75), est=(.76,.66), fre=(1,.55), gab=(2.4,.6), mesa=(1.2,.8), silla=(.45,.5), aparador=(1.4,.45), inod=(.4,.7), lava=(.55,.45), duch=(.9,.9), escr=(1.4,.7), sillaof=(.6,.6), librero=(.9,.32), compu=(.55,.45))
    for i, t in enumerate(objs):
        O.append({'id': 'o%d' % i, 't': t, 'x': X0 + w*M/2 + (i % 3)*8, 'y': Y0 + l*M/2 + (i % 2)*8, 'w': D[t][0]*M, 'h': D[t][1]*M})
    return {'v': 1, 'nodes': N, 'walls': W, 'wins': V, 'syms': [], 'txts': [], 'dims': [], 'rooms': [{'id': 'r1', 'n': n, 'x': X0 + w*M/2, 'y': Y0 + l*M/2}], 'objs': O, 'ppm': M, 'seq': 900, 'par': {'m': 6, 'mar': 10}}
CASOS = [
  ('Dormitorio', 3.5, 4.0, ['cama', 'arm', 'mesanoc', 'mesanoc', 'comoda'], ('d', 0.2, 0.9), ('u', None, 1.2)),
  ('Sala', 4.5, 4.0, ['sofa', 'muetv', 'mesacen', 'sillon', 'planta', 'mesalat'], ('d', 0.2, 0.9), ('l', None, 1.4)),
  ('Cocina', 3.2, 3.6, ['ref', 'est', 'fre', 'gab'], ('d', 1.9, 0.9), ('u', None, 1.0)),
  ('Comedor', 3.6, 3.8, ['mesa', 'silla', 'silla', 'silla', 'silla', 'aparador'], ('l', 0.3, 0.9), ('u', None, 1.2)),
  ('Baño', 1.8, 2.6, ['inod', 'lava', 'duch'], ('d', 0.1, 0.8), ('u', None, 0.6)),
  ('Estudio', 3.0, 3.0, ['escr', 'sillaof', 'librero', 'compu', 'cama', 'planta'], ('r', 2.0, 0.8), ('l', None, 1.0)),
]
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, full=False).open(900); pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    wait = pg.wait_for_timeout
    def cargar(c): api("(S)=>{window.__plano.load(S)}", cuarto(*c))
    def centros(): return {o['id']: (o['x'], o['y'], o.get('rot', 0)) for o in e.S()['objs']}
    def adentro(w, l):
        for o in e.S()['objs']:
            r = o.get('rot', 0) % 180
            a, b = (o['h'], o['w']) if r == 90 else (o['w'], o['h'])
            if o['x'] - a/2 < X0 - 1.5 or o['x'] + a/2 > X0 + w*M + 1.5 or o['y'] - b/2 < Y0 - 1.5 or o['y'] + b/2 > Y0 + l*M + 1.5: return False
        return True
    for c in CASOS:
        n = c[0]; cargar(c); antes = centros()
        r = api("window.__plano.acArregla('r1',0)"); v = api("window.__plano.ac('r1')")
        ok('%s: se acomoda y todo queda dentro' % n, centros() != antes and adentro(c[1], c[2]))
        ok('%s: nada estorba la puerta ni se encima' % n, not [a for a in v['av'] if a['k'] in ('puerta', 'choque', 'pared')], v['av']) if n != 'Estudio' else None
        if n != 'Estudio': ok('%s: sin avisos, con lugar para todo' % n, v['av'] == [] and r['sin'] == [], (v['av'], r['sin']))
        else: ok('Estudio apretado: pone lo que puede y avisa lo que no alcanza', len(v['av']) > 0 and all(a['k'] in ('espacio', 'paso', 'choque', 'ventana') for a in v['av']), v['av'])
        ok('%s: rápido (menos de 3.5 s)' % n, r['ms'] < 3500, r['ms'])
    # dormitorio: la cabecera contra una pared y las mesas junto a la cama
    cargar(CASOS[0]); api("window.__plano.acArregla('r1',0)"); O = e.S()['objs']
    cama = [o for o in O if o['t'] == 'cama'][0]; mesas = [o for o in O if o['t'] == 'mesanoc']
    ok('las dos mesas de noche van junto a la cama', all(math.hypot(m['x']-cama['x'], m['y']-cama['y']) < 2.2*M for m in mesas), mesas)
    # sala: el sofá mira a la tele
    cargar(CASOS[1]); api("window.__plano.acArregla('r1',0)"); O = {o['t']: o for o in e.S()['objs']}
    def frente(o): a = math.radians(o.get('rot', 0)); return (-math.sin(a), math.cos(a))
    so, tv = O['sofa'], O['muetv']; f = frente(so); g = frente(tv)
    ok('el sofá queda enfrente de la tele, mirándola', f[0]*g[0]+f[1]*g[1] < -.9 and f[0]*(tv['x']-so['x'])+f[1]*(tv['y']-so['y']) > M, (so, tv))
    # en la pantalla
    cargar(CASOS[0]); api("window.__plano.ambOpen('r1','planta')"); wait(500)
    ok('en «Planta» salen «Acomodar muebles» y «Ver paso»', pg.locator('#sdg .acrow button:text-is("Acomodar muebles")').count() == 1 and pg.locator('#sdg .acrow button:has-text("Ver paso")').count() == 1)
    antes = centros()
    pg.click('#sdg .acrow button:text-is("Acomodar muebles")'); wait(900)
    ok('el botón acomoda y lo dice', centros() != antes and pg.locator('#toast').is_visible())
    primera = centros()
    ok('sale «Otra forma»', pg.locator('#sdg .acrow button:has-text("Otra forma")').count() == 1)
    pg.click('#sdg .acrow button:has-text("Otra forma")'); wait(500)
    ok('«Otra forma» los pone distinto', centros() != primera)
    pg.evaluate("document.getElementById('bUndo').click()"); wait(200); pg.evaluate("document.getElementById('bUndo').click()"); wait(300)
    ok('«Atrás» dos veces regresa a como estaban', centros() == antes)
    pg.evaluate("window.__plano.ambOpen('r1','planta')"); wait(400)
    pg.click('#sdg .acrow button:has-text("Ver paso")'); wait(300)
    ok('«Ver paso» pinta en verde por dónde se camina', pg.locator('#sdg .ambc svg path[fill="#1b7a33"]').count() == 1)
    ok('y la revisión dice lo que está mal', pg.locator('#sdg .acrev.mal .aclin').count() >= 1)
    pg.click('#sdg .acrev .aclin >> nth=0'); wait(300)
    ok('tocar un aviso elige la pieza', pg.locator('#sdg .ambsel').count() == 1)
    pg.click('#sdg .acrev button:text-is("%s")' % '90 cm'); wait(400)
    ok('se puede pedir paso de 90 cm', e.S().get('par', {}).get('paso') == 90)
    ok('trae la guía de cómo va organizado', 'Cabecera' in pg.locator('#sdg .acguia').inner_html())
    e.shot('acomodar_1')
    # una pieza puesta en la puerta se avisa
    S = cuarto(*CASOS[0]); S['objs'] = [{'id': 'o1', 't': 'arm', 'x': X0 + .65*M, 'y': Y0 + 3.7*M, 'w': 1.2*M, 'h': .6*M}]
    api("(S)=>{window.__plano.load(S)}", S)
    v = api("window.__plano.ac('r1')")
    ok('un closet en el giro de la puerta se avisa', any(a['k'] == 'puerta' for a in v['av']), v['av'])
    errs = [x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x) and 'ERR_' not in str(x)]
    ok('sin errores en la página', not errs, errs[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
