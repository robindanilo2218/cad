import sys, json, os, math, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Niveles con su número, hoja de detalle de un ambiente, paredes compartidas y la Lista de todos los niveles.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
M = 75; X0, Y0 = 150, 200; HALF = 5.5

def plano(rects, objs=None, syms=None):
    """cuartos por su interior (nombre, x, y, ancho, largo en metros desde X0, Y0); las paredes iguales se comparten"""
    N, W, R = {}, [], []
    def node(x, y):
        for k, n in N.items():
            if abs(n['x'] - x) < .6 and abs(n['y'] - y) < .6: return k
        k = 'n%d' % (len(N) + 1); N[k] = {'x': round(x, 1), 'y': round(y, 1)}; return k
    for i, (n, x, y, w, l) in enumerate(rects):
        a, b = X0 + x * M - HALF, Y0 + y * M - HALF
        c, d = a + w * M + 2 * HALF, b + l * M + 2 * HALF
        q = [node(a, b), node(c, b), node(c, d), node(a, d)]
        for j in range(4):
            u, v = q[j], q[(j + 1) % 4]
            if not any({z['a'], z['b']} == {u, v} for z in W): W.append({'id': 'w%d' % (len(W) + 1), 'a': u, 'b': v})
        R.append({'id': 'r%d' % (i + 1), 'n': n, 'x': (a + c) / 2, 'y': (b + d) / 2})
    O = [{'id': 'o%d' % i, 't': t, 'x': X0 + x * M, 'y': Y0 + y * M, 'w': w * M, 'h': h * M} for i, (t, x, y, w, h) in enumerate(objs or [])]
    S = [{'id': 's%d' % i, 't': t, 'x': X0 + x * M, 'y': Y0 + y * M} for i, (t, x, y) in enumerate(syms or [])]
    V = [{'id': 'v1', 'w': 'w1', 'off': 60, 'len': 90}]
    return {'v': 1, 'nodes': N, 'walls': W, 'wins': V, 'syms': S, 'txts': [], 'dims': [], 'rooms': R, 'objs': O, 'ppm': M, 'seq': 900, 'par': {'m': 6, 'mar': 10}}

W2 = 3 + 2 * HALF / M     # el segundo cuarto empieza donde termina el primero (comparten la pared)
BASE = plano([('Cocina', 0, 0, 3, 3.5), ('Dormitorio', W2, 0, 3.2, 3.5)],
             objs=[('ref', .4, .4, .75, .75), ('est', 1.4, .35, .76, .66), ('fre', 2.4, .3, 1, .55), ('cama', 4.6, 1.5, 1.6, 2)],
             syms=[('luz', 1.5, 1.7), ('t120', 1.5, 3.45), ('t240', 1.0, .05), ('sw', 2.9, 3.0), ('luz', 4.6, 1.7)])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, full=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    wait = pg.wait_for_timeout
    api("(S)=>{window.__plano.load(S)}", BASE); wait(300)
    rid = {r['n']: r['id'] for r in e.S()['rooms']}

    def lamina(): return api("(()=>{const g=document.querySelector('#stage .detl');return g?g.textContent:''})()")
    def nombres(): return api("window.__plano.hojaNombres()")
    def dlg_hojas():
        pg.click('#hojas .ht.on'); wait(350)

    # ---------- número de nivel ----------
    api("window.__plano.ambOpen('%s','block')" % rid['Cocina']); wait(300); api("window.__plano.sdClose()"); wait(150)
    pg.click('#hojas .ht.add'); wait(500)
    ok('«+ Nivel» agrega el Nivel 2', nombres() == ['Nivel 1', 'Nivel 2'], nombres())
    dlg_hojas()
    ok('la pantalla de hojas trae «Un nivel / Detalle de un ambiente»', pg.locator('#dlg .hjtipo button').count() == 2)
    ok('y el número de nivel con − y +', pg.locator('#dlg .hjniv .hjnum').inner_text() == '2')
    pg.click('#dlg .hjniv button:text-is("+")'); wait(300); pg.click('#dlg .hjniv button:text-is("+")'); wait(300)
    ok('+ + lo vuelve Nivel 4', nombres()[1] == 'Nivel 4', nombres())
    pg.click('#dlg .hjniv button:text-is("−")'); wait(300)
    ok('− lo vuelve Nivel 3', nombres()[1] == 'Nivel 3', nombres())
    pg.click('#dlg .hjniv button:text-is("−")'); wait(250); pg.click('#dlg .hjniv button:text-is("−")'); wait(300)
    ok('si queda repetido lo avisa', 'también se llama' in pg.locator('#dlg').inner_text())
    pg.click('#dlg .hjniv button:text-is("+")'); wait(250); pg.click('#dlg .hjniv button:text-is("+")'); wait(300)
    pg.click('#dlg button:text-is("Listo")'); wait(300)

    # ---------- hoja de detalle ----------
    pg.click('#hojas .ht >> text=Nivel 1'); wait(400)
    antes_obra = api("window.__plano.obraBOM()")
    dlg_hojas()
    ok('salen los cuartos del nivel para crear su detalle', pg.locator('#dlg .hjchips .sdchip').count() == 2)
    pg.click('#dlg .hjchips .sdchip:has-text("Cocina")'); wait(900)
    ok('se crea «Cocina · N1» junto a su nivel', nombres() == ['Nivel 1', 'Cocina · N1', 'Nivel 3'], nombres())
    S = e.S()
    ok('la hoja de detalle no tiene piezas propias', not S['walls'] and not S['syms'] and not S.get('objs') and S['hojas'][S['cur']]['det']['r'] == rid['Cocina'])
    ok('su pestaña se distingue', pg.locator('#hojas .ht.det.on').count() == 1)
    t = lamina()
    ok('la lámina dice de qué nivel es y sus medidas', 'Detalle de «Nivel 1»' in t and '10.5' in t, t[:200])
    ok('trae la planta y las 4 paredes de frente', api("document.querySelectorAll('#stage .detl svg.detp').length") == 1 and api("document.querySelectorAll('#stage .detl svg.detw').length") == 4)
    ok('y los materiales y lo que lleva', all(x in t for x in ['Piso', 'Cielo', 'Paredes', 'Block', 'Pintura', 'Electricidad', '1 luz de techo', 'Agua y drenaje', 'Estufa', 'Lavatrastos']), t)
    e.shot('det_cocina')
    ok('en el plano chico no salen la leyenda ni el título de la hoja del nivel', 'Leyenda' not in t and 'Luminaria de techo' not in t, t[:400])
    r = api("(()=>{const sv=[...document.querySelectorAll('#stage .detl rect')].find(x=>x.getAttribute('x')==='0'&&x.getAttribute('y')==='0').getBoundingClientRect(),st=document.getElementById('stage').getBoundingClientRect();return [sv.left-st.left, st.right-sv.right]})()")
    ok('la lámina se ve entera en el teléfono', r[0] >= -1 and r[1] >= -1, r)
    jpg = api("window.__plano.sheetJPG(1)"); open('shots/det_cocina_pdf.jpg', 'wb').write(base64.b64decode(jpg))
    tx = ' '.join(x['s'] for x in api("window.__plano.sheetTexts(1)")['texts'])
    ok('en el PDF sale con sus textos', 'Cocina' in tx and 'Block' in tx and 'Pared de arriba' in tx, tx[:300])

    # con la herramienta Pared no se dibuja en la hoja de detalle
    api("document.querySelector('#tools [data-tool=wall]')&&document.querySelector('#tools [data-tool=wall]').click()"); wait(250)
    ok('no deja dibujar paredes aquí', api("window.__plano.get().tool") != 'wall' and 'detalle' in pg.locator('#toast').inner_text(), api("window.__plano.get().tool"))

    # lo que cambia en el nivel sale en el detalle
    pg.click('#hojas .ht >> text=Nivel 1'); wait(400)
    api("window.__plano.ambOpen('%s','piso')" % rid['Cocina']); wait(300)
    pg.click('#sdg .sdchip:text-is("60 × 60")'); wait(300); api("window.__plano.sdClose()"); wait(150)
    pg.click('#hojas .ht >> text=Cocina · N1'); wait(700)
    ok('la cerámica puesta en el nivel sale en el detalle', 'Cerámica 60 cm × 60 cm' in lamina(), lamina())

    # «Ambientes» desde el detalle abre su cuarto en su nivel
    api("window.__plano.ambOpen(null,'planta')"); wait(500)
    ok('desde el detalle, «Ambientes» abre la cocina en su nivel', api("window.__plano.amb()")['id'] == rid['Cocina'] and e.S()['hojas'][e.S()['cur']]['n'] == 'Nivel 1')
    api("window.__plano.sdClose()"); wait(150)

    # ---------- pared compartida ----------
    def m2(n): return api("window.__plano.obraMuros('%s')" % rid[n])
    A, B = m2('Cocina'), m2('Dormitorio')
    ok('la pared compartida la cuenta uno solo', len(A['ajenas']) + len(B['ajenas']) == 1 and B['ajenas'] and B['ajenas'][0]['al'] == 'Cocina', (A, B))
    api("window.__plano.ambOpen('%s','block')" % rid['Dormitorio']); wait(400)
    seg = pg.locator('#sdg .obracu')
    ok('en «Block» dice quién la cuenta', seg.count() == 1 and 'Compartida' in seg.inner_text())
    seg.locator('button:text-is("Dormitorio")').click(); wait(400)
    A2, B2 = m2('Cocina'), m2('Dormitorio')
    ok('y se puede cambiar', A2['ajenas'] and A2['ajenas'][0]['al'] == 'Dormitorio' and not B2['ajenas'], (A2, B2))
    ok('la suma de los dos no cambia', abs((A['block'] + B['block']) - (A2['block'] + B2['block'])) < .01)
    api("window.__plano.sdClose()"); wait(150)

    # ---------- la Lista suma todos los niveles y no cuenta el detalle ----------
    api("window.__plano.ambOpen('%s','block')" % rid['Cocina']); wait(300)
    pg.click('#sdg button:has-text("Sumar el block a la Lista")'); wait(300); api("window.__plano.sdClose()"); wait(150)
    L1 = {x['k']: x for x in api("window.__plano.obraBOM()")}
    pg.click('#hojas .ht >> text=Cocina · N1'); wait(500)
    L2 = {x['k']: x for x in api("window.__plano.obraBOM()")}
    ok('la Lista es la misma desde la hoja de detalle', L1 == L2 and 'obb' in L1, (L1.get('obb'), L2.get('obb')))
    pg.click('#hojas .ht >> text=Nivel 3'); wait(500)
    api("(S)=>0", None)
    pg.evaluate("window.__plano.armOpen()"); wait(400)
    pg.click('#sdg .sdchip:text-is("Sala")'); wait(150); pg.click('#sdg .dbfoot button:has-text("Poner en el plano")'); wait(700)
    api("window.__plano.sdClose()"); wait(200)
    L3 = {x['k']: x for x in api("window.__plano.obraBOM()")}
    ok('con un cuarto en el Nivel 3, el block suma los dos niveles', int(L3['obb']['q']) > int(L1['obb']['q']) and 'Nivel 1' in L3['obb']['r'] and 'Nivel 3' in L3['obb']['r'], L3['obb'])
    ok('y los renglones dicen de qué nivel son', any('Cocina · Nivel 1' in x['d'] for x in L3.values()), [x['d'] for x in L3.values()][:4])

    # ---------- una hoja ya dibujada se vuelve detalle y regresa ----------
    n_w = len(e.S()['walls'])
    dlg_hojas()
    pg.click('#dlg .hjtipo button:text-is("Detalle de un ambiente")'); wait(350)
    pg.select_option('#dlg .hjdet select >> nth=1', label='Dormitorio'); wait(350)
    ok('pide el nivel y el ambiente y avisa que lo dibujado se guarda', 'se guarda aparte' in pg.locator('#dlg').inner_text())
    pg.click('#dlg button:text-is("Usar esta hoja como su detalle")'); wait(900)
    S = e.S(); d = S['hojas'][S['cur']].get('det')
    ok('queda como «Dormitorio · N1»', d and d['r'] == rid['Dormitorio'] and S['hojas'][S['cur']]['n'] == 'Dormitorio · N1' and not S['walls'] and len(d['g']['walls']) == n_w, (S['hojas'][S['cur']]['n'], d and list(d)))
    L4 = {x['k']: x for x in api("window.__plano.obraBOM()")}
    ok('lo guardado ya no cuenta', L4['obb']['q'] == L1['obb']['q'], (L4['obb'], L1['obb']))
    dlg_hojas()
    pg.click('#dlg .hjtipo button:text-is("Mi dibujo")'); wait(400)
    ok('«Mi dibujo» lo deja ver', 'Mi dibujo anterior' in lamina())
    pg.click('#dlg .hjtipo button:text-is("Un nivel")'); wait(600)
    pg.click('#dlg button:text-is("Listo")'); wait(300)
    ok('al volver a ser nivel, regresa lo dibujado', len(e.S()['walls']) == n_w and not e.S()['hojas'][e.S()['cur']].get('det'), len(e.S()['walls']))
    ok('y su nombre de antes', e.S()['hojas'][e.S()['cur']]['n'] == 'Nivel 3', nombres())

    # ---------- se guarda y se vuelve a abrir ----------
    api("(t)=>{}", None)
    st = e.S()
    st['hojas'][0]  # la hoja activa es la última
    pg.click('#hojas .ht >> text=Nivel 1'); wait(400)
    api("window.__plano.ambOpen('%s','techo')" % rid['Cocina']); wait(400); api("window.__plano.sdClose()"); wait(150)
    api("(()=>{const s=JSON.parse(window.__plano.state());return s})()")
    S = e.S()
    S['hojas'].append({'id': 'h999', 'n': 'Azotea', 'techo': {'f': '4'}, 'nodes': {}, 'walls': [], 'wins': [], 'syms': [], 'txts': [], 'dims': []})
    api("(S)=>{window.__plano.load(S)}", S); wait(500)
    S2 = e.S()
    ok('el techo de una hoja que no está abierta no se pierde al cargar', S2['hojas'][-1].get('techo', {}).get('f') == '4', S2['hojas'][-1].get('techo'))
    det = [h for h in S2['hojas'] if h.get('det')]
    ok('los detalles siguen siendo detalles', len(det) == 1 and det[0]['det']['r'] == rid['Cocina'], det)
    pg.click('#hojas .ht >> text=Nivel 1'); wait(500)
    api("window.__plano.ambOpen('%s','techo')" % rid['Cocina']); wait(400); pg.click('#sdg .sdchip >> nth=0'); wait(300); api("window.__plano.sdClose()"); wait(1500)
    pg.reload(); wait(1500)
    print('pestañas tras recargar:', nombres(), pg.locator('#hojas .ht').all_inner_texts())
    pg.click('#hojas .ht >> text=Cocina · N1'); wait(700)
    ok('después de cerrar y abrir, la lámina sale', 'Detalle de «Nivel 1»' in lamina())
    errs = [x for x in e.errs if 'accounts.google' not in str(x) and 'redirector' not in str(x) and 'ERR_' not in str(x)]
    ok('sin errores en la página', not errs, errs[:3])
    e.close()
print('FALLAS:', fails if fails else 'ninguna')
