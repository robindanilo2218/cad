import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def sym(i, t, x, y): return {"id": i, "t": t, "x": x, "y": y, "on": 1}
def plan(extra=(), tr=None, par=None):
    S = {"v": 1, "seq": 900, "ppm": 100, "nodes": {}, "walls": [], "wins": [], "txts": [], "dims": [], "rooms": [],
         "syms": [sym("tb", "tab", 100, 200), sym("t1", "t120", 300, 200), sym("t2", "t120", 600, 200), sym("t3", "t120", 600, 400),
                  sym("l1", "luz", 300, 400), sym("s1", "sw", 120, 400)] + list(extra)}
    if tr: S["tr"] = tr
    if par: S["par"] = par
    return S
J = sym("jx", "cro", 450, 210)

with sync_playwright() as p:
    e = Ed(p, mobile=True, croquis=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(200)
    def circs(): return api("window.__plano.circuits()")
    def circ(kind): return [c for c in circs() if c['kind'] == kind][0]
    def edges(c): return sorted((a, b) for a, b, v in c['segs'])
    def tr(): return api("window.__plano.tr()") or {}
    def orden(): return api("window.__plano.orden()")
    def boton(txt): pg.dispatch_event('#insp button:has-text("%s")' % txt, 'click'); pg.wait_for_timeout(250)     # la tarjeta del teléfono va por páginas
    def toast(): return api("(document.querySelector('#toast')||{}).textContent||''")

    # ---- A) la caja entra sola
    load(plan())
    c = circ('toma')
    ok('A1 sin caja: tablero → T1 → T2 → T3', edges(c) == sorted([('', 't1'), ('t1', 't2'), ('t2', 't3')]), edges(c))
    m0, sal0 = c['tubo'], c['sal']
    load(plan([J])); c = circ('toma')
    ok('A2 la caja puesta entre dos tomas queda en medio: T1 → caja → T2', edges(c) == sorted([('', 't1'), ('t1', 'jx'), ('jx', 't2'), ('t2', 't3')]), edges(c))
    ok('A3 no cuenta como salida ni sale en la lista de piezas del circuito', c['sal'] == sal0 == 3 and 'RO' not in c['refs'], (c['sal'], c['refs']))
    ok('A4 pero sí es parte del circuito', 'jx' in c['ids'] and c['ids'][0] != 'jx', c['ids'])
    ok('A5 la caja de techo no inventa bajada: el tubo casi no cambia', abs(c['tubo'] - m0) < 1.5, (round(m0, 2), round(c['tubo'], 2)))
    cal = api("window.__plano.calc()")
    ct = [x for x in cal['circuits'] if x['kind'] == 'toma'] if cal['circuits'] and 'kind' in cal['circuits'][0] else []
    va = [x['va'] for x in cal['circuits'] if 't1' in x.get('ids', [])]
    ok('A6 en el cuadro de cargas la caja no carga nada (3 tomas)', va == [540], va)
    load(plan([sym("jx", "cro", 450, 700)])); c = circ('toma')
    ok('A7 una caja lejos del tubo (3 m) se queda fuera', 'jx' not in c['ids'], c['ids'])
    load(plan([sym("j1", "cro", 200, 200)])); c = circ('toma')
    ok('A8 junto al tablero es la primera: tablero → caja → T1', ('', 'j1') in edges(c) and ('j1', 't1') in edges(c), edges(c))
    load(plan([sym("jx", "reg", 450, 210)])); c = circ('toma')
    ok('A9 el registro de concreto va por el piso', [v for a, b, v in c['segs'] if 'jx' in (a, b)] == ['s', 's'], c['segs'])
    load(plan([sym("jx", "cro", 450, 210), sym("jy", "crr", 600, 300)])); c = circ('toma')
    ok('A10 entran varias cajas y cada una queda en su paso', {'jx', 'jy'} <= set(c['ids']) and c['sal'] == 3, edges(c))

    load(plan([J, sym("t4", "t120", 450, 60), sym("t5", "t120", 450, 380)], par={"nt": 8})); c = circ('toma')
    ok('A10b las tomas que pones alrededor se van uniendo desde la caja', {('jx', 't4'), ('jx', 't5')} <= set(edges(c)), edges(c))

    # ---- quitar y volver a unir desde la tarjeta
    load(plan([J]))
    api("window.__plano.selOne('sym:jx')"); pg.wait_for_timeout(250)
    ok('A11 la tarjeta de la caja trae su circuito y «Quitar del recorrido»', pg.query_selector('#insp button:has-text("Quitar del recorrido")') is not None)
    boton('Quitar del recorrido')
    ok('A12 la quita y la ruta vuelve a ser la de antes', tr().get('jx') == {'x': 1} and 'jx' not in circ('toma')['ids'], tr())
    ok('A13 la tarjeta lo dice y deja volver a unirla', 'La quitaste del recorrido' in pg.text_content('#insp') and pg.query_selector('#insp button:has-text("Unir al recorrido")') is not None)
    S = e.S(); load(S)
    ok('A14 lo quitado se conserva al volver a abrir el plano', tr().get('jx') == {'x': 1}, tr())
    api("window.__plano.selOne('sym:jx')"); pg.wait_for_timeout(250)
    boton('Unir al recorrido')
    ok('A15 «Unir al recorrido» la vuelve a meter', 'jx' in circ('toma')['ids'] and 'jx' not in tr(), tr())

    # ---- B) ordenar tocando
    load(plan([J]))
    api("window.__plano.selOne('sym:t1')"); pg.wait_for_timeout(250)
    ok('B1 la tarjeta de una toma ofrece «Ordenar tocando»', pg.query_selector('#insp button:has-text("Ordenar tocando")') is not None)
    boton('Ordenar tocando')
    ok('B2 entra al modo y lo explica', orden() is not None and 'toca en orden' in pg.inner_text('#insp') and 'el tablero' in pg.inner_text('#insp'), pg.inner_text('#insp')[:90])
    xy = {s['id']: (s['x'], s['y']) for s in e.S()['syms']}
    def toca(i): e.tap(*xy[i]); pg.wait_for_timeout(180)
    toca('jx'); toca('t2'); toca('t1')
    ok('B3 cada toque sale del anterior: tablero → caja → T2 → T1', tr().get('jx', {}).get('f') == 'p' and tr().get('t2', {}).get('f') == 'jx' and tr().get('t1', {}).get('f') == 't2', tr())
    c = circ('toma')
    ok('B4 aunque invierta la cadena, no hay falso aviso y la ruta queda así', edges(c) == sorted([('', 'jx'), ('jx', 't2'), ('t2', 't1'), ('t2', 't3')]), edges(c))
    ok('B5 salen los números 1, 2, 3 sobre el plano', api("[].map.call(document.querySelectorAll('.ordn'),n=>n.textContent).join()") == '1,2,3')
    ok('B6 el circuito quedó fijo', c['fix'] is True)
    e.shot('ord_modo')
    toca('jx'); toca('t3')
    ok('B7 tocar una ya numerada abre una rama: T3 sale de la caja', tr().get('t3', {}).get('f') == 'jx', tr())
    boton('Quitar último')
    ok('B8 «Quitar último» deshace solo ese', 't3' not in tr() or 'f' not in tr()['t3'], tr())
    ok('B9 y sigue en el modo, saliendo otra vez de la caja', orden() is not None and orden()['cur'] == 'jx' and len(orden()['seq']) == 3, orden())
    antes = tr(); toca('l1')
    ok('B10 una luz no se mezcla con las tomas', tr() == antes and 'no se mezcla' in toast(), toast())
    toca('tb')
    ok('B11 tocar el tablero: lo siguiente sale de él', orden()['cur'] == 'p', orden())
    toca('t3')
    ok('B12 T3 sale del tablero', tr().get('t3', {}).get('f') == 'p', tr())
    pg.dispatch_event('#bUndo', 'click'); pg.wait_for_timeout(300)
    ok('B13 el «Atrás» de arriba también lo deshace y los números se ajustan', 'f' not in tr().get('t3', {}) and len(api("[].slice.call(document.querySelectorAll('.ordn'))")) == 3, tr())
    boton('Automático')
    ok('B14 «Automático» quita el orden puesto a mano', not any('f' in v for v in tr().values()), tr())
    boton('Listo')
    ok('B15 «Listo» sale del modo', orden() is None and api("document.querySelectorAll('.ordn').length") == 0)
    api("window.__plano.openCirc({first:'t1'})"); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Ordenar tocando")'); pg.wait_for_timeout(300)
    ok('B16 también se entra desde el cuadro del circuito', orden() is not None and api("document.getElementById('dlg').hidden") is True)
    pg.go_back(); pg.wait_for_timeout(350)
    ok('B17 el botón atrás del teléfono cierra el modo', orden() is None, orden())

    # ---- C) recorrido de luces: el interruptor primero y de él la luz
    load(plan())
    api("window.__plano.selOne('sym:l1')"); pg.wait_for_timeout(250)
    boton('Ordenar tocando')
    xy = {s['id']: (s['x'], s['y']) for s in e.S()['syms']}
    toca('s1'); toca('l1')
    c = circ('luz')
    ok('C1 la luz sale del interruptor (antes era al revés) sin aviso', edges(c) == sorted([('', 's1'), ('s1', 'l1')]), (edges(c), tr(), toast()))
    ok('C2 sin errores en la página', not e.errs, e.errs[:3])
    e.close()

# ---- D) «Caja de registro: Auto · Sí · No» de cada luminaria
with sync_playwright() as p:
    e = Ed(p, mobile=True, croquis=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl): api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(200)
    def circs(): return api("window.__plano.circuits()")
    def circ(kind): return [c for c in circs() if c['kind'] == kind][0]
    def edges(c): return sorted((a, b) for a, b, v in c['segs'])
    def casa(rg=None, lx=450, ly=260):
        S = plan(par={"nt": 8}); S["syms"] = [s for s in S["syms"] if s["id"] != "l1"]
        l = sym("l1", "luz", lx, ly)
        if rg: l["rg"] = rg
        S["syms"].append(l); return S
    base = sorted([('', 't1'), ('t1', 't2'), ('t2', 't3')])
    load(casa()); ok('D1 en «Auto» las tomas no se desvían a la luz', edges(circ('toma')) == base, edges(circ('toma')))
    luz0 = edges(circ('luz'))
    load(casa("s")); c = circ('toma')
    ok('D2 con «Sí», el tubo de las tomas entra y sale por la luminaria', edges(c) == sorted([('', 't1'), ('t1', 'l1'), ('l1', 't2'), ('t2', 't3')]), edges(c))
    ok('D3 la luminaria sigue siendo de su circuito de luces (ni salida ni carga de las tomas)', 'l1' not in c['ids'] and c['sal'] == 3 and edges(circ('luz')) == luz0 and 'l1' in circ('luz')['ids'], (c['ids'], c['sal']))
    va = [x['va'] for x in api("window.__plano.calc()")['circuits'] if x['name'] == c['name']]
    ok('D4 la carga de las tomas no cambia', va == [540], va)
    load(casa("s", 450, 700)); ok('D5 si ningún tubo pasa cerca, no inventa un tramo', edges(circ('toma')) == base, edges(circ('toma')))
    load(casa("n")); ok('D6 con «No» tampoco se desvía', edges(circ('toma')) == base)
    # tramo largo: en Auto y Sí la luz sirve de registro; en No se pone una caja aparte
    def largo(rg):
        S = {"v": 1, "seq": 900, "ppm": 40, "nodes": {}, "walls": [], "wins": [], "txts": [], "dims": [], "rooms": [],
             "syms": [sym("tb", "tab", 40, 200), sym("t1", "t120", 840, 200), sym("l1", "luz", 440, 230), sym("s1", "sw", 440, 320)], "par": {"rg": 13}}
        if rg: S["syms"][2]["rg"] = rg
        return S
    res = {}
    for k in (None, "s", "n"):
        load(largo(k)); res[k] = api("window.__plano.calc()"); pg.wait_for_timeout(50)
        res[k] = api("(()=>{const x=window.__plano.registros&&window.__plano.registros();return x||null})()")
    ok('D7 tramo largo: «Auto» y «Sí» usan la luz; «No» suma una caja nueva', res[None] == res["s"] == {"nuevos": 0, "luz": ["l1"]} and res["n"]["nuevos"] >= 1 and res["n"]["luz"] == [], res)
    # la tarjeta
    load(casa()); api("window.__plano.selOne('sym:l1')"); pg.wait_for_timeout(350)
    pg.click('#insp .tjb1:has-text("Recorrido")'); pg.wait_for_timeout(300)
    ok('D8 la tarjeta de la luminaria trae «Caja de registro» con Auto puesto', 'Caja de registro' in pg.text_content('#insp .luzrg') and pg.get_attribute('#insp .luzrg button:has-text("Auto")', 'aria-pressed') == 'true')
    pg.click('#insp .luzrg button:has-text("Sí")'); pg.wait_for_timeout(350)
    s = [x for x in e.S()['syms'] if x['id'] == 'l1'][0]
    ok('D9 al tocar «Sí» se guarda y dice qué circuito pasa', s.get('rg') == 's' and 'también pasa' in pg.text_content('#insp .luzrg') and 'Tomas' in pg.text_content('#insp .luzrg'), pg.text_content('#insp .luzrg'))
    ok('D10 la pestaña «Recorrido» sigue abierta', pg.is_visible('#insp .luzrg button:has-text("No")'))
    e.shot('reg_si')
    load(e.S()); ok('D11 se conserva al volver a abrir el plano', 'l1' not in circ('toma')['ids'] and ('t1', 'l1') in edges(circ('toma')))
    api("window.__plano.selOne('sym:l1')"); pg.wait_for_timeout(300); pg.click('#insp .tjb1:has-text("Recorrido")'); pg.wait_for_timeout(300)
    pg.click('#insp .luzrg button:has-text("Auto")'); pg.wait_for_timeout(300)
    ok('D12 «Auto» vuelve a como venía', 'rg' not in [x for x in e.S()['syms'] if x['id'] == 'l1'][0] and edges(circ('toma')) == base)
    api("window.__plano.selOne('sym:t1')"); pg.wait_for_timeout(300); pg.click('#insp .tjb1:has-text("Recorrido")'); pg.wait_for_timeout(300)
    ok('D13 en una toma no sale esa opción', pg.query_selector('#insp .luzrg') is None)
    api("window.__plano.openCirc({ids:['l1']})"); pg.wait_for_timeout(300)
    ok('D14 con las barras completas está en el cuadro «Circuito»', pg.query_selector('#dlg .luzrg') is not None)
    ok('D15 sin errores en la página', not e.errs, e.errs[:3])
    e.close()
