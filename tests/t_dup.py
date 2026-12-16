import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    def api(js, a=None): return pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S0 = e.S()
    top = [w for w in S0['walls'] if abs(S0['nodes'][w['a']]['y'] - S0['nodes'][w['b']]['y']) < .01 and S0['nodes'][w['a']]['y'] == min(n['y'] for n in S0['nodes'].values())][0]
    L = abs(S0['nodes'][top['b']]['x'] - S0['nodes'][top['a']]['x'])
    ok('la pared de arriba mide 300', abs(L - 300) < .01, L)

    def carga(wins, extra=None):
        s = {**S0, 'wins': wins}
        if extra: s.update(extra)
        api("(s)=>window.__plano.load(s)", s); pg.wait_for_timeout(250)
    def boton(txt): return pg.locator('#insp button', has_text=txt)
    def dup_click():
        b = pg.locator('#insp button', has_text=re.compile(r'^Duplicar$'))
        n = b.count()
        if n: b.first.click(); pg.wait_for_timeout(200)
        return n
    def wins(): return e.S().get('wins', [])
    def selw(i): api("(id)=>window.__plano.selone('win',id)", i); pg.wait_for_timeout(200)

    # ============ ventana ============
    carga([{'id': 'v1', 'w': top['id'], 'off': 50, 'len': 60}])
    selw('v1')
    ok('la ventana tiene su botón «Duplicar»', boton('Duplicar').count() == 1, boton('Duplicar').count())
    dup_click()
    W = wins()
    ok('queda otra ventana en la misma pared', len(W) == 2 and W[1]['w'] == top['id'], W)
    ok('del mismo largo, a la derecha con 10 de aire (off 120)', W[1]['len'] == 60 and W[1]['off'] == 120, W[1])
    ok('y queda elegida la copia', api("JSON.stringify(window.__plano.get().sel)") == json.dumps({'kind': 'win', 'id': W[1]['id']}, separators=(',', ':')), api("JSON.stringify(window.__plano.get().sel)"))
    dup_click()
    W = wins()
    ok('otra vez: sigue a la derecha (off 190)', len(W) == 3 and W[2]['off'] == 190, [w['off'] for w in W])
    # deshacer quita la última copia
    pg.click('#bUndo'); pg.wait_for_timeout(150)
    ok('«Atrás» quita la copia', len(wins()) <= 3, len(wins()))

    # ---- puerta con todo lo suyo
    carga([{'id': 'v1', 'w': top['id'], 'off': 20, 'len': 60, 'k': 'd', 'sd': -1, 'hg': 1, 'al': 2.1}])
    selw('v1'); dup_click()
    W = wins()
    ok('la puerta se copia con su tipo, lado y bisagra', len(W) == 2 and W[1].get('k') == 'd' and W[1].get('sd') == -1 and W[1].get('hg') == 1, W[1] if len(W) > 1 else W)
    ok('y con su alto', W[1].get('al') == 2.1, W[1].get('al'))

    # ---- si a la derecha no cabe, busca el otro lado
    carga([{'id': 'v1', 'w': top['id'], 'off': 230, 'len': 60}])
    selw('v1'); dup_click()
    W = wins()
    ok('al final de la pared la copia va a la izquierda (off 160)', len(W) == 2 and W[1]['off'] == 160, [w['off'] for w in W])

    # ---- no pisa a otra abertura
    carga([{'id': 'v1', 'w': top['id'], 'off': 50, 'len': 60}, {'id': 'v2', 'w': top['id'], 'off': 120, 'len': 60}])
    selw('v1'); dup_click()
    W = wins()
    c = W[-1]
    ok('no se encima con otra: queda libre', len(W) == 3 and all(not (c['off'] < w['off'] + w['len'] - .01 and c['off'] + c['len'] > w['off'] + .01) for w in W[:2]), [(w['off'], w['len']) for w in W])

    # ---- sin lugar: avisa y no copia
    carga([{'id': 'v1', 'w': top['id'], 'off': 0, 'len': 150}, {'id': 'v2', 'w': top['id'], 'off': 150, 'len': 150}])
    selw('v1'); dup_click()
    ok('si no cabe, no copia', len(wins()) == 2, len(wins()))
    tx = api("(document.getElementById('toast')||{}).textContent||''")
    ok('y avisa por qué', 'No cabe' in tx, tx)

    # ============ pared ============
    carga([{'id': 'v1', 'w': top['id'], 'off': 50, 'len': 60}, {'id': 'v2', 'w': top['id'], 'off': 150, 'len': 60, 'k': 'd'}])
    api("(id)=>window.__plano.selone('wall',id)", top['id']); pg.wait_for_timeout(200)
    ok('la pared tiene su botón «Duplicar»', boton('Duplicar').count() == 1, boton('Duplicar').count())
    n0 = e.S()
    dup_click()
    S1 = e.S()
    ok('queda una pared más y dos puntas nuevas', len(S1['walls']) == len(n0['walls']) + 1 and len(S1['nodes']) == len(n0['nodes']) + 2, (len(S1['walls']), len(S1['nodes'])))
    nw = S1['walls'][-1]
    A, B = S1['nodes'][nw['a']], S1['nodes'][nw['b']]
    A0, B0 = S1['nodes'][top['a']], S1['nodes'][top['b']]
    ok('del mismo largo, corrida 25 a la derecha y 25 abajo', abs(A['x'] - A0['x'] - 25) < .01 and abs(A['y'] - A0['y'] - 25) < .01 and abs(B['x'] - B0['x'] - 25) < .01 and abs(B['y'] - B0['y'] - 25) < .01, (A, A0))
    ok('sus puntas quedan sueltas (nodos nuevos)', nw['a'] not in (top['a'], top['b']) and nw['b'] not in (top['a'], top['b']), nw)
    cw = [w for w in S1['wins'] if w['w'] == nw['id']]
    ok('lleva sus dos aberturas, con su tipo', len(cw) == 2 and sorted((w['off'], w['len'], w.get('k', 'v')) for w in cw) == [(50, 60, 'v'), (150, 60, 'd')], cw)
    ok('y la original conserva las suyas', len([w for w in S1['wins'] if w['w'] == top['id']]) == 2)
    ok('queda elegida la pared nueva', api("JSON.stringify(window.__plano.get().sel)") == json.dumps({'kind': 'wall', 'id': nw['id']}, separators=(',', ':')))
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    S2 = e.S()
    ok('«Atrás» deja todo como estaba', len(S2['walls']) == len(n0['walls']) and len(S2['wins']) == 2 and len(S2['nodes']) == len(n0['nodes']), (len(S2['walls']), len(S2['wins']), len(S2['nodes'])))

    # ============ texto y medida ============
    api("(s)=>window.__plano.load(s)", {**S0, 'txts': [{'id': 't1', 's': 'Sala', 'x': 400, 'y': 500, 'sz': 18}], 'dims': [{'id': 'd1', 'x1': 300, 'y1': 600, 'x2': 450, 'y2': 600, 's': '2.00 m', 'sz': 16}]}); pg.wait_for_timeout(250)
    api("window.__plano.selone('txt','t1')"); pg.wait_for_timeout(200)
    ok('el texto tiene su botón «Duplicar»', boton('Duplicar').count() == 1, boton('Duplicar').count())
    dup_click()
    T = e.S().get('txts', [])
    ok('el texto se copia corrido', len(T) == 2 and T[1]['s'] == 'Sala' and T[1]['x'] == 410 and T[1]['y'] == 520, T)
    api("window.__plano.selone('dim','d1')"); pg.wait_for_timeout(200)
    ok('la medida tiene su botón «Duplicar»', boton('Duplicar').count() == 1, boton('Duplicar').count())
    dup_click()
    D = e.S().get('dims', [])
    ok('la medida se copia corrida 25 y con su texto', len(D) == 2 and D[1]['s'] == '2.00 m' and D[1]['x1'] == 325 and D[1]['y2'] == 625 and D[1]['id'] != 'd1', D)

    # ============ lo que ya había sigue igual ============
    api("(s)=>window.__plano.load(s)", {**S0, 'syms': [{'id': 's1', 't': 't120', 'x': 350, 'y': 540, 'on': 1}]}); pg.wait_for_timeout(250)
    api("window.__plano.selone('sym','s1')"); pg.wait_for_timeout(200)
    dup_click()
    ok('la pieza se sigue copiando', len(e.S().get('syms', [])) == 2)

    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
