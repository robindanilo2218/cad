import sys, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

IDS = ['x-piscina', 'x-piscina-oval', 'x-piscina-l', 'x-jacuzzi', 'x-chapoteadero', 'x-carro', 'x-parrilla', 'x-arbol', 'x-rancho']
NOM = ['Piscina rectangular', 'Piscina ovalada', 'Piscina en L', 'Jacuzzi', 'Chapoteadero', 'Carro', 'Parrilla', 'Árbol', 'Rancho o pérgola']

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1100).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.blank()"); pg.wait_for_timeout(300)

    # ---------- la paleta
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(300)
    secs = pg.eval_on_selector_all('#dlg .sec', 'els=>els.map(x=>x.textContent)')
    ok('la paleta tiene el grupo «Piscina y exterior»', 'Piscina y exterior' in secs, secs)
    ok('sale después de «Agua y drenaje» y antes de «Mis símbolos»', secs.index('Agua y drenaje') < secs.index('Piscina y exterior') and ('Mis símbolos' not in secs or secs.index('Piscina y exterior') < secs.index('Mis símbolos')), secs)
    ok('nueve dibujos de fábrica, cada uno con su botón', pg.locator('#dlg .pb[data-obj^="x-"]').count() == 9, pg.locator('#dlg .pb[data-obj^="x-"]').count())
    names = pg.eval_on_selector_all('#dlg .pb[data-obj^="x-"] span', 'els=>els.map(x=>x.textContent)')
    ok('con sus nombres: piscinas, jacuzzi, chapoteadero, carro, parrilla, árbol y rancho', names == NOM, names)
    parts = pg.eval_on_selector_all('#dlg .pb[data-obj^="x-"] svg', 'els=>els.map(s=>s.querySelectorAll("*").length)')
    ok('cada botón trae su dibujito con trazos', len(parts) == 9 and all(n >= 4 for n in parts), parts)
    ok('no se cuelan en «Mis símbolos» de quien diseña (sin símbolos propios no sale esa sección)', 'Mis símbolos' not in secs, secs)

    # ---------- poner una piscina desde la paleta: toca el plano y queda de 6 × 3 m
    pg.locator('#dlg .pb[data-obj="x-piscina"]').click(); pg.wait_for_timeout(250)
    stg = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    pg.mouse.click(stg[0], stg[1]); pg.wait_for_timeout(250)
    S = e.S(); o = (S.get('objs') or [{}])[-1]
    ok('se pone la piscina rectangular de 6 × 3 m', o.get('t') == 'x-piscina' and abs(o['w'] - 6 * S['ppm']) < 1.5 and abs(o['h'] - 3 * S['ppm']) < 1.5, o)
    ok('el plano guarda su dibujo (se abre igual en otro aparato)', 'x-piscina' in (S.get('defs') or {}))
    ok('queda seleccionada y su tarjeta dice el nombre y el alto (profundidad)', 'Piscina rectangular' in pg.inner_text('#insp') and 'Alto' in pg.inner_text('#insp'))
    ok('la profundidad de fábrica es 1.5 m', S['defs']['x-piscina'].get('alto') == 1.5, S['defs']['x-piscina'].get('alto'))

    # ---------- escribir otra medida: la piscina se estira con su dibujo
    pg.keyboard.press('Escape'); pg.wait_for_timeout(80)

    # ---------- los nueve, uno por uno (con la misma función que usa el botón)
    api("window.__plano.blank()"); pg.wait_for_timeout(250)
    ppm = e.S()['ppm']
    for i, t in enumerate(IDS):
        api("([t,x,y])=>window.__plano.objAdd(t,x,y)", [t, (2 + (i % 3) * 5) * ppm, (3 + (i // 3) * 5) * ppm])
    S = e.S()
    ok('los nueve quedan en el plano', [o['t'] for o in S['objs']] == IDS, [o['t'] for o in S['objs']])
    ok('con sus medidas de fábrica (m)', all(abs(o['w'] / S['ppm'] - d[0]) < .02 and abs(o['h'] / S['ppm'] - d[1]) < .02 for o, d in zip(S['objs'], [(6, 3), (5, 3), (7, 4), (2, 2), (2.4, 1.6), (4.5, 1.8), (1, .6), (3, 3), (4, 3)])), [(round(o['w'] / S['ppm'], 2), round(o['h'] / S['ppm'], 2)) for o in S['objs']])
    ok('los nueve dibujos viajan en el plano', sorted((S.get('defs') or {}).keys()) == sorted(IDS))
    ok('sin errores de JavaScript al dibujarlos', not e.errs, e.errs)

    # ---------- se guardan y se abren
    j = api("window.__plano.state()")
    api("(j)=>window.__plano.load(j)", j); pg.wait_for_timeout(250)
    S2 = e.S()
    ok('al abrir de nuevo siguen los nueve', [o['t'] for o in S2['objs']] == IDS and sorted((S2.get('defs') or {}).keys()) == sorted(IDS))

    # ---------- salen en «Medidas para dibujar» y en el DXF
    m = api("window.__plano.meas()")
    ok('«Medidas para dibujar» trae las piezas', len(m['objs']) == 9, len(m['objs']))
    dxf = api("window.__plano.dxf('m')")
    ok('el DXF trae el contorno de las piezas (capa MUEBLES) y sus nombres', 'MUEBLES' in dxf and 'Piscina rectangular' in dxf and 'Jacuzzi' in dxf)

    # ---------- girar una piscina en L: el dibujo gira con la pieza y no da error
    oid = S2['objs'][2]['id']
    api("(id)=>window.__plano.selOne('obj:'+id)", oid); pg.wait_for_timeout(120)
    pg.locator('#insp button:has-text("Girar")').first.click(); pg.wait_for_timeout(250)
    ok('al girarla queda con rotación y sin errores', (e.S()['objs'][2].get('rot') or 0) != 0 and not e.errs, e.errs)

    e.shot('t_exterior')
    e.close()
