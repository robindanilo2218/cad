import sys, json, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def mover(S, dx, dy):
    S = copy.deepcopy(S)
    for n in S['nodes'].values(): n['x'] += dx; n['y'] += dy
    for s in S['syms']: s['x'] += dx; s['y'] += dy
    for t in S['txts']:
        if not t.get('ch'): t['x'] += dx; t['y'] += dy
    for d in S['dims']: d['x1'] += dx; d['y1'] += dy; d['x2'] += dx; d['y2'] += dy
    return S

def firma(S):
    """posiciones relativas al primer nodo: no deben cambiar al mover todo junto"""
    ks = sorted(S['nodes']); o = S['nodes'][ks[0]]
    return ([(round(S['nodes'][k]['x'] - o['x'], 1), round(S['nodes'][k]['y'] - o['y'], 1)) for k in ks],
            [(round(s['x'] - o['x'], 1), round(s['y'] - o['y'], 1)) for s in S['syms']],
            [(round(t['x'] - o['x'], 1), round(t['y'] - o['y'], 1)) for t in S['txts'] if not t.get('ch')],
            [(round(d['x2'] - d['x1'], 1), round(d['y2'] - d['y1'], 1), round(d['x1'] - o['x'], 1)) for d in S['dims']])

def caja(S):
    xs = [n['x'] for n in S['nodes'].values()] + [s['x'] for s in S['syms']] + [t['x'] for t in S['txts'] if not t.get('ch')]
    ys = [n['y'] for n in S['nodes'].values()] + [s['y'] for s in S['syms']] + [t['y'] for t in S['txts'] if not t.get('ch')]
    return min(xs), min(ys), max(xs), max(ys)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=780).open(900)
    pg = e.pg
    base = e.S()
    ok('el plano de ejemplo está dentro de la hoja', pg.evaluate("window.__plano.fuera()") is None)
    ok('el botón 0,0 no avisa nada', 'fuera' not in (pg.get_attribute('#zHome', 'class') or ''))
    ok('el botón 0,0 dice 0,0', '0,0' in (pg.get_attribute('#zHome', 'aria-label') or ''))

    # ---- parte del dibujo fuera por arriba y por la izquierda
    S1 = mover(base, -330, -260)
    pg.evaluate("(s)=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)
    f = pg.evaluate("window.__plano.fuera()")
    ok('detecta que hay dibujo fuera de la hoja', f is not None and f['dx'] > 0 and f['dy'] > 0, f)
    cls = pg.get_attribute('#zHome', 'class') or ''
    ok('el botón 0,0 se marca (fuera) y (lost)', 'fuera' in cls and 'lost' in cls, cls)
    ok('el botón dice «Traer el dibujo a la hoja»', 'Traer el dibujo' in (pg.get_attribute('#zHome', 'aria-label') or ''), pg.get_attribute('#zHome', 'aria-label'))
    pill = pg.evaluate("getComputedStyle(document.getElementById('zHome'),'::before').content")
    ok('el rótulo del botón dice «Traer el dibujo a la hoja»', 'Traer el dibujo a la hoja' in pill, pill)
    e.shot('traer_fuera')
    h0 = pg.evaluate("window.__plano.get().hist")
    pg.click('#zHome'); pg.wait_for_timeout(250)
    S2 = e.S()
    b = caja(S2)
    ok('todo queda dentro de la hoja con su margen', b[0] >= 35 and b[1] >= 43 and b[2] <= 850 - 35 and b[3] <= 1100 - 35, b)
    ok('se movió todo junto: las posiciones relativas no cambian', firma(S2) == firma(S1))
    fijos = lambda S: [(t['id'], t['x'], t['y']) for t in S['txts'] if t.get('ch')]
    ok('el título, las notas y la firma de la hoja no se mueven', fijos(S2) == fijos(S1), (fijos(S1)[:2], fijos(S2)[:2]))
    ok('queda anotado para deshacer', pg.evaluate("window.__plano.get().hist") == h0 + 1, (h0, pg.evaluate("window.__plano.get().hist")))
    ok('ya no hay nada fuera', pg.evaluate("window.__plano.fuera()") is None and 'fuera' not in (pg.get_attribute('#zHome', 'class') or ''))
    tx = pg.inner_text('#toast')
    ok('avisa «Dibujo traído a la hoja» con Deshacer', 'traído' in tx and 'Deshacer' in tx, tx)
    e.shot('traer_dentro')
    pg.click('#toast button'); pg.wait_for_timeout(250)
    S3 = e.S()
    ok('Deshacer lo deja donde estaba', caja(S3) == caja(S1), (caja(S3), caja(S1)))
    ok('y vuelve a avisar que hay dibujo fuera', pg.evaluate("window.__plano.fuera()") is not None)

    # ---- fuera por la derecha y por abajo: se mueve lo justo
    S4 = mover(base, 420, 520)
    pg.evaluate("(s)=>window.__plano.load(s)", S4); pg.wait_for_timeout(250)
    f = pg.evaluate("window.__plano.fuera()")
    ok('detecta dibujo fuera por la derecha y abajo', f is not None and f['dx'] < 0 and f['dy'] < 0, f)
    pg.evaluate("window.__plano.traer()"); pg.wait_for_timeout(250)
    b = caja(e.S())
    ok('queda dentro (derecha y abajo con margen)', b[2] <= 850 - 35 and b[3] <= 1100 - 35 and b[0] >= 0 and b[1] >= 0, b)

    # ---- más grande que la hoja: se pone desde la esquina y avisa
    S5 = copy.deepcopy(base)
    ks = sorted(S5['nodes'])
    S5['nodes'][ks[0]]['x'] = -200; S5['nodes'][ks[1]]['x'] = 1200
    pg.evaluate("(s)=>window.__plano.load(s)", S5); pg.wait_for_timeout(250)
    f = pg.evaluate("window.__plano.fuera()")
    ok('un dibujo más grande que la hoja se detecta y no «cabe»', f is not None and f['fits'] is False, f)
    pg.click('#zHome'); pg.wait_for_timeout(250)
    tx = pg.inner_text('#toast')
    ok('avisa que es más grande que la hoja', 'más grande que la hoja' in tx, tx)
    b = caja(e.S())
    ok('queda desde la esquina 0,0 (con margen)', abs(b[0] - 36) <= 6, b)

    # ---- el menú
    pg.evaluate("(s)=>window.__plano.load(s)", base); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    ok('el menú trae «Traer el dibujo a la hoja»', pg.locator('#menu button:has-text("Traer el dibujo a la hoja")').count() == 1)
    pg.click('#menu button:has-text("Traer el dibujo a la hoja")'); pg.wait_for_timeout(200)
    ok('si todo está dentro lo dice y no mueve nada', 'ya está dentro' in pg.inner_text('#toast') and caja(e.S()) == caja(base), pg.inner_text('#toast'))

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
