import sys, json, os, copy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# ¿Cabe el tablero? Un cuarto de 4 × 3 m (a 75 px por metro) con el tablero en la pared de arriba:
# esquinas en 0 y 4 m; puerta de 0.45 a 1.35 m; ventana de 2.6 a 3.6 m  →  huecos libres de 0.38 m, 1.25 m y 0.33 m
PPM = 75
def M(m): return round(m * PPM, 1)
X0, Y0 = 100, 100
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    base = e.S()
    def room(tab=None, wins=None, objs=None, extra=None):
        S = copy.deepcopy(base)
        S['ppm'] = PPM
        S['nodes'] = {'n1': {'x': X0, 'y': Y0}, 'n2': {'x': X0 + M(4), 'y': Y0}, 'n3': {'x': X0 + M(4), 'y': Y0 + M(3)}, 'n4': {'x': X0, 'y': Y0 + M(3)}}
        S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
        S['wins'] = wins if wins is not None else [{'id': 'v1', 'w': 'w1', 'off': M(.45), 'len': M(.9), 'k': 'd'}, {'id': 'v2', 'w': 'w1', 'off': M(2.6), 'len': M(1), 'k': 'v'}]
        t = {'id': 'tb', 't': 'tab', 'x': X0 + M(1.975), 'y': Y0 + 12, 'on': 1, 'tw': .4, 'th': .6, 'td': .12}
        if tab: t.update(tab)
        S['syms'] = [t]
        if objs: S['objs'] = objs
        if extra: S.update(extra)
        return S
    def load(S): api("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(300)
    def fit(): return api("window.__plano.tabFit('tb')")
    def tx(r): return ' | '.join(q['t'] for q in r['rows'])
    def row(r, ini):
        for q in r['rows']:
            if q['t'].startswith(ini): return q
        return None
    def tabx(): return [s for s in e.S()['syms'] if s['id'] == 'tb'][0]

    # ---------- 1) en el hueco grande: cabe
    load(room()); r = fit()
    ok('en el hueco de 1.25 m (de la puerta a la ventana) un tablero de 40 × 60 cm cabe', r['sum']['s'] == 'ok' and r['sum']['t'] == 'Cabe', r['sum'])
    pr = row(r, 'Pared:')
    ok('la pared dice «cabe», con el hueco de 1.25 m entre la puerta y la ventana', pr and pr['s'] == 'ok' and 'Pared: cabe' in pr['t'] and '1.25 m' in pr['t'] and 'la puerta a la ventana' in pr['t'], pr)
    ok('sobran 0.42 o 0.43 m a cada lado', pr and pr['t'].count('0.4') >= 2 and 'sobran' in pr['t'], pr)
    ok('el techo: ocupa de 1.2 a 1.8 m, techo a 2.6 m', row(r, 'Altura:') and row(r, 'Altura:')['s'] == 'ok' and '1.2 m a 1.8 m' in row(r, 'Altura:')['t'] and '2.6 m' in row(r, 'Altura:')['t'], tx(r))
    ok('el interruptor más alto a ≈ 1.7 m, dentro de los 2.0 m del NEC 240.24', row(r, 'Interruptor') and row(r, 'Interruptor')['s'] == 'ok' and '1.7 m' in row(r, 'Interruptor')['t'] and row(r, 'Interruptor')['n'], tx(r))
    ok('el espacio de trabajo de enfrente está libre', row(r, 'Espacio al frente') and row(r, 'Espacio al frente')['s'] == 'ok' and r['zone']['full'], tx(r))
    ok('no hay botones de «Acomodar» cuando todo cabe', r['fix'] == [], r['fix'])

    # ---------- 2) se sale de la pared un poco: acomodar
    load(room({'x': X0 + M(1.5)})); r = fit(); pr = row(r, 'Pared:')
    ok('corrido a 1.5 m se sale 0.05 m por la izquierda (hueco que alcanza)', r['sum']['s'] == 'aw' and pr['s'] == 'aw' and '0.05 m por la izquierda' in pr['t'] and 'alcanza' in pr['t'], pr)
    ok('el resumen dice «Casi: acomódalo» y hay «Acomodar en el hueco»', r['sum']['t'] == 'Casi: acomódalo' and [f['t'] for f in r['fix']] == ['Acomodar en el hueco'], (r['sum'], r['fix']))
    x0 = tabx()['x']
    # (el botón de la tarjeta se prueba más abajo; aquí el mismo cálculo)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(250)
    load(room({'x': X0 + M(1.5)}))
    api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(250)
    pg.locator('#insp .tjb1', has_text='Cabe').first.click(); pg.wait_for_timeout(250)
    pg.locator('#insp .tfa button', has_text='Acomodar en el hueco').first.click(); pg.wait_for_timeout(300)
    t2 = tabx(); r = fit()
    ok('«Acomodar en el hueco» corre el tablero a lo largo de la pared (a la derecha, 0.05 m) sin acercarlo ni alejarlo', abs((t2['x'] - x0) - M(.05)) < .4 and abs(t2['y'] - (Y0 + 12)) < .11, (x0, t2))
    ok('y ahora cabe', r['sum']['s'] == 'ok' and row(r, 'Pared:')['s'] == 'ok', r['sum'])
    api("window.__plano.undo&&window.__plano.undo()")

    # ---------- 3) no cabe: hueco chico, ancho de más, encima de la puerta o de la ventana
    load(room({'tw': 1.4})); r = fit(); pr = row(r, 'Pared:')
    ok('un tablero de 1.4 m no cabe en el hueco de 1.25 m: faltan 0.15 m', r['sum']['s'] == 'no' and r['sum']['t'] == 'No cabe' and 'no cabe' in pr['t'] and 'faltan 0.15 m' in pr['t'], pr)
    ok('y no hay otro hueco: sin botón', r['fix'] == [], r['fix'])
    load(room({'x': X0 + M(.25)})); r = fit(); pr = row(r, 'Pared:')
    ok('en el hueco de 0.38 m (esquina a puerta) el de 40 cm no cabe, y avisa del hueco de 1.25 m a 1.3 m a la derecha', r['sum']['s'] == 'no' and 'faltan' in pr['t'] and '1.25 m' in pr['t'] and '1.3 m hacia la derecha' in pr['t'], pr)
    ok('con «Llevarlo al otro hueco»', [f['t'] for f in r['fix']] == ['Llevarlo al otro hueco'] and abs(r['fix'][0]['dx'] - M(1.3)) < .6, r['fix'])
    load(room({'x': X0 + M(.9)})); r = fit(); pr = row(r, 'Pared:')
    ok('sobre la puerta: «queda sobre la puerta»', r['sum']['s'] == 'no' and 'queda sobre la puerta' in pr['t'], pr)
    load(room({'x': X0 + M(3.1)})); r = fit(); pr = row(r, 'Pared:')
    ok('sobre la ventana, a su altura (1.2 a 1.8 m), no cabe: «queda sobre la ventana»', r['sum']['s'] == 'no' and 'queda sobre la ventana' in pr['t'], pr)
    load(room({'x': X0 + M(3.1), 'ah': .3})); r = fit(); pr = row(r, 'Pared:')
    ok('pero abajo de la ventana (tablero de 0 a 0.6 m, ella empieza a 0.9 m) sí cabe', pr and pr['s'] == 'ok' and r['sum']['s'] == 'ok', tx(r))
    load(room({'x': X0 + M(3.9)})); r = fit(); pr = row(r, 'Pared:')
    ok('en la esquina (3.9 m) el tablero queda sobre todo en la pared de la derecha, que se mide aparte: se sale 0.11 m de su hueco', pr['s'] == 'aw' and '0.11 m' in pr['t'] and '2.85 m' in pr['t'], pr)
    load(room({'x': X0 + M(3.75)})); r = fit(); pr = row(r, 'Pared:')
    ok('a 3.75 m (hueco de 0.33 m entre la ventana y la esquina) no cabe y ofrece el hueco grande', pr['s'] == 'no' and 'faltan 0.07 m' in pr['t'] and '1.25 m' in pr['t'], pr)
    S = room({'x': X0 + M(6.3)}); S['nodes'].update({'n5': {'x': X0 + M(5), 'y': Y0}, 'n6': {'x': X0 + M(6), 'y': Y0}}); S['walls'].append({'id': 'w5', 'a': 'n5', 'b': 'n6'})
    load(S); r = fit(); pr = row(r, 'Pared:')
    ok('pasado del final de una pared suelta de 1 m: «pasado del final de la pared» y ofrece el hueco', pr['s'] == 'no' and 'pasado del final de la pared' in pr['t'] and [f['t'] for f in r['fix']] == ['Llevarlo a un hueco'], (pr, r['fix']))
    S = room({'x': X0 + M(1.975), 'y': Y0 - 12}); load(S); r = fit()
    ok('por fuera de la pared (del otro lado) también se mide: la pared de arriba por su cara de afuera, las mismas puerta y ventana (leídas de izquierda a derecha desde afuera)', row(r, 'Pared:')['s'] in ('ok', 'aw') and 'hueco libre' in row(r, 'Pared:')['t'].lower() and 'la ventana a la puerta' in row(r, 'Pared:')['t'], row(r, 'Pared:'))

    # ---------- 4) hacia arriba: techo, piso y los 2.0 m del NEC
    load(room({'ah': 2.0})); r = fit()
    ok('con el centro a 2.0 m (ocupa de 1.7 a 2.3 m) cabe bajo el techo, pero el interruptor más alto queda a ≈ 2.2 m', row(r, 'Altura:')['s'] == 'ok' and row(r, 'Interruptor')['s'] == 'no' and '2.2 m' in row(r, 'Interruptor')['t'], tx(r))
    ok('«Cabe, pero no cumple el NEC»', r['sum']['s'] == 'aw' and r['sum']['t'] == 'Cabe, pero no cumple el NEC', r['sum'])
    ok('«Bajar el centro a 1.8 m»', [f['t'] for f in r['fix']] == ['Bajar el centro a 1.8 m'] and abs(r['fix'][0]['ah'] - 1.8) < .001, r['fix'])
    load(room({'ah': 2.5})); r = fit()
    ok('con el centro a 2.5 m no cabe bajo el techo de 2.6 m', r['sum']['s'] == 'no' and 'no cabe bajo el techo' in row(r, 'Altura:')['t'] and '2.8 m' in row(r, 'Altura:')['t'], tx(r))
    load(room({'ah': .2})); r = fit()
    ok('con el centro a 0.2 m se hundiría 0.1 m bajo el piso y ofrece subirlo a 0.3 m', 'se hunde 0.1 m bajo el piso' in row(r, 'Altura:')['t'] and [f['t'] for f in r['fix']] == ['Subir el centro a 0.3 m'], (tx(r), r['fix']))
    load(room({'ah': 2.0}, extra={'par': dict(base['par'], ht=2.4)})); r = fit()
    ok('con techo de 2.4 m, el tablero a 2.0 m (llega a 2.3) todavía cabe', row(r, 'Altura:')['s'] == 'ok' and '2.4 m' in row(r, 'Altura:')['t'], tx(r))
    # «Bajar» aplicado
    load(room({'ah': 2.0}))
    api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(250)
    pg.locator('#insp .tjb1', has_text='Cabe').first.click(); pg.wait_for_timeout(250)
    pg.locator('#insp .tfa button', has_text='Bajar el centro').first.click(); pg.wait_for_timeout(300)
    r = fit()
    ok('«Bajar el centro a 1.8 m» cambia la altura del tablero y ya cumple', abs((tabx().get('ah') or 0) - 1.8) < .001 and r['sum']['s'] == 'ok', (tabx(), r['sum']))

    # ---------- 5) espacio de trabajo de enfrente (NEC 110.26)
    mesa = {'id': 'o1', 't': 'mesa', 'x': X0 + M(1.975), 'y': Y0 + M(.6), 'w': M(1.2), 'h': M(.8)}
    load(room(objs=[mesa])); r = fit(); rz = row(r, 'Espacio al frente')
    ok('una mesa a 0.2 m de la pared estorba: «Estorba «Mesa»»', rz['s'] == 'no' and rz['n'] and 'Estorba «Mesa»' in rz['t'] and not r['zone']['full'], rz)
    ok('el resumen: «Cabe, pero no cumple el NEC»', r['sum']['t'] == 'Cabe, pero no cumple el NEC', r['sum'])
    mesa2 = dict(mesa, y=Y0 + M(1.5))
    load(room(objs=[mesa2])); r = fit()
    ok('la misma mesa a 1.5 m (su borde a 1.1 m de la pared) ya no estorba', row(r, 'Espacio al frente')['s'] == 'ok' and r['zone']['full'], tx(r))
    load(room({'x': X0 + M(.3), 'tw': .3})); r = fit()
    ok('cerca de la esquina el espacio de trabajo se corre hacia el lado libre: sigue libre', row(r, 'Espacio al frente')['s'] == 'ok', tx(r))
    load(room({'x': X0 + M(.1), 'tw': .3})); r = fit(); rz = row(r, 'Espacio al frente')
    ok('pegado a la esquina no hay hacia dónde correrlo: estorba la pared', rz['s'] == 'no' and 'Estorba una pared' in rz['t'], rz)
    gradas = {'id': 'o2', 't': 'gra', 'x': X0 + M(1.975), 'y': Y0 + M(.8), 'w': M(1), 'h': M(.8), 'rot': 90}
    load(room(objs=[gradas])); r = fit()
    ok('unas gradas al frente también estorban', row(r, 'Espacio al frente')['s'] == 'no' and 'Gradas' in row(r, 'Espacio al frente')['t'], tx(r))

    # ---------- 6) sin medidas, lejos de la pared, y lo guardado
    load(room({'tw': None, 'th': None, 'td': None})); r = fit()
    ok('sin medidas: «Escribe las medidas del tablero» y ya informa el hueco libre y el espacio de enfrente', r['sum']['s'] == 'in' and r['sum']['t'] == 'Escribe las medidas del tablero' and row(r, 'Pared: hueco libre de 1.25 m') and row(r, 'Espacio al frente'), tx(r))
    ok('(y nada en rojo)', all(q['s'] in ('in', 'ok') for q in r['rows']), tx(r))
    load(room({'x': 250, 'y': 212})); r = fit()
    ok('lejos de toda pared lo dice, y la altura se revisa igual', 'no está junto a una pared' in tx(r) and row(r, 'Altura:')['s'] == 'ok', tx(r))
    S = room({'tw': -1, 'th': 'x', 'td': 99}); S['syms'].append({'id': 'to', 't': 't120', 'x': 300, 'y': 300, 'on': 1, 'tw': .4, 'th': .5})
    load(S); S2 = e.S(); tb = [s for s in S2['syms'] if s['id'] == 'tb'][0]; to = [s for s in S2['syms'] if s['id'] == 'to'][0]
    ok('medidas dañadas se limpian (ancho negativo, alto con letras, fondo de 99 m) y no estorban', 'tw' not in tb and 'th' not in tb and 'td' not in tb, tb)
    ok('y un toma no guarda medidas de tablero', 'tw' not in to and 'th' not in to, to)

    # ---------- 7) la tarjeta (celular): página «Cabe», campos, veredicto y marca en el plano
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    load(room({'tw': None, 'th': None, 'td': None, 'ah': None}))
    api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(300)
    tabs = api("[...document.querySelectorAll('#insp .tjb1')].map(b=>b.textContent)")
    ok('la tarjeta del tablero tiene la página «Cabe» (entre Altura y Recorrido)', 'Cabe' in tabs and tabs.index('Altura') < tabs.index('Cabe') < tabs.index('Recorrido'), tabs)
    pg.locator('#insp .tjb1', has_text='Cabe').first.click(); pg.wait_for_timeout(250)
    labs = api("[...document.querySelectorAll('#insp .tjp.on input')].map(i=>i.getAttribute('aria-label'))")
    ok('la página trae Ancho, Alto y Fondo en centímetros', labs == ['Ancho del tablero en centímetros', 'Alto del tablero en centímetros', 'Fondo del tablero en centímetros'], labs)
    ok('sin medidas muestra el pedido y no marca nada en el plano', api("document.querySelector('#insp .tjp.on .tfs').textContent").endswith('Escribe las medidas del tablero') and api("document.querySelectorAll('#gOv path[fill=\"#1d7a3a\"], #gOv path[fill=\"#c0222d\"]').length") == 0)
    def campo(txt): return pg.locator('#insp input[aria-label^="%s"]' % txt).first
    def pon(txt, v): campo(txt).fill(v); campo(txt).dispatch_event('change'); pg.wait_for_timeout(300)
    pon('Ancho', '40')
    ok('escribir 40 en Ancho guarda 0.4 m en el tablero', abs((tabx().get('tw') or 0) - .4) < 1e-6, tabx())
    ok('se queda en la página «Cabe»', api("document.querySelector('#insp .tjp.on').dataset.pg") == 'k')
    ok('con solo el ancho: «Cabe en la pared (falta el alto)»', api("document.querySelector('#insp .tjp.on .tfs').textContent").endswith('Cabe en la pared (falta el alto)'), api("document.querySelector('#insp .tjp.on .tfs').textContent"))
    pon('Alto', '60'); pon('Fondo', '12')
    ok('Alto 60 y Fondo 12 guardan 0.6 y 0.12 m', abs((tabx().get('th') or 0) - .6) < 1e-6 and abs((tabx().get('td') or 0) - .12) < 1e-6, tabx())
    ok('con las tres medidas dice «Cabe»', api("document.querySelector('#insp .tjp.on .tfs').textContent").endswith('Cabe') and 'tfs ok' in api("document.querySelector('#insp .tjp.on .tfs').className"), api("document.querySelector('#insp .tjp.on .tfs').className"))
    ok('el campo muestra lo guardado: 40, 60 y 12', api("[...document.querySelectorAll('#insp .tjp.on .tfi input')].map(i=>i.value)") == ['40', '60', '12'])
    ok('en el plano se marca lo que ocupa en la pared (verde) y el espacio de trabajo (punteado)', api("document.querySelectorAll('#gOv path[fill=\"#1d7a3a\"]').length") == 2, api("document.querySelectorAll('#gOv path[fill=\"#1d7a3a\"]').length"))
    e.shot('tablero_cabe')
    pon('Ancho', '150')
    ok('con 150 cm: «No cabe» y la marca de la pared en rojo', api("document.querySelector('#insp .tjp.on .tfs').textContent").endswith('No cabe') and api("document.querySelectorAll('#gOv path[fill=\"#c0222d\"]').length") == 1)
    pon('Ancho', 'abc')
    ok('un valor que no es medida avisa y vuelve al anterior', abs((tabx().get('tw') or 0) - 1.5) < 1e-6 and campo('Ancho').input_value() == '150', (tabx(), campo('Ancho').input_value()))
    pon('Ancho', '')
    ok('dejar vacío el ancho lo quita', 'tw' not in tabx(), tabx())
    pon('Ancho', '14 in')
    ok('también se entiende «14 in» (35.6 cm)', abs((tabx().get('tw') or 0) - .3556) < .001, tabx())

    # ---------- 8) otras unidades: pulgadas
    S = room({'tw': .3556, 'th': .6, 'td': .12}); S['par'] = dict(base['par'], un='in')
    load(S); api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(300)
    pg.locator('#insp .tjb1', has_text='Cabe').first.click(); pg.wait_for_timeout(250)
    labs = api("[...document.querySelectorAll('#insp .tjp.on label')].map(i=>i.textContent)")
    ok('con el plano en pulgadas los campos van en pulgadas', all('(in)' in l for l in labs) and len(labs) == 3, labs)
    ok('y el ancho de 0.3556 m se ve como 14 pulgadas', campo('Ancho').input_value().startswith('14'), campo('Ancho').input_value())

    # ---------- 8b) medidas para dibujar (CAD): la sección «Tableros»
    S = room({'tw': .4, 'th': .6, 'td': .12}); S['par'] = dict(base['par'])
    load(S); inf = api("window.__plano.terrInfo()")
    ok('«Medidas para dibujar» trae la sección «Tableros (1)» cuando el tablero tiene medidas', any(x == 'Tableros (1)' for x in inf['secs']), inf['secs'])
    ok('con ancho, alto, fondo y altura en metros', inf['tabs'] and inf['tabs'][0]['head'] == ['Ref.', 'Ancho', 'Alto', 'Fondo', 'Altura'] and inf['tabs'][0]['rows'][0][1:] == ['0.40', '0.60', '0.12', '1.50'], inf['tabs'])
    load(room({'tw': None, 'th': None, 'td': None})); inf = api("window.__plano.terrInfo()")
    ok('y sin medidas no aparece (el plano de siempre queda igual)', not any(x.startswith('Tableros') for x in inf['secs']), inf['secs'])

    # ---------- 8c) en pies y pulgadas la norma habla en sus medidas: 3 ft, 30 in y 6 ft 7 in
    S = room({'tw': .4, 'th': .6, 'td': .12, 'ah': 1.9}); S['par'] = dict(base['par'], un='fi')
    load(S); r = fit()
    ok('en pies y pulgadas el espacio al frente es de 3\' por 2\' 6" (3 ft y 30 in)', "3' de fondo por 2' 6\" de ancho" in row(r, 'Espacio al frente')['t'], row(r, 'Espacio al frente'))
    ok('y el interruptor más alto puede llegar a 6\' 7" (6 ft 7 in)', "6' 7\"" in row(r, 'Interruptor')['t'], row(r, 'Interruptor'))
    ok('a 1.9 m (centro) el interruptor queda a ≈ 2.1 m: pasa de 6\' 7" y avisa', row(r, 'Interruptor')['s'] == 'no', row(r, 'Interruptor'))

    ok('sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()

    # ---------- 9) barras completas (pantalla grande): botón «¿Cabe?» que abre el bloque
    e = Ed(p, mobile=False, w=1000, h=900).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    base = e.S()
    load(room())
    api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(300)
    full = api("!document.getElementById('insp').classList.contains('tj')")
    if full:
        b = pg.locator('#insp button', has_text='Cabe').first
        ok('en las barras completas hay un botón «Cabe ✓ ▾» con el veredicto', b.count() == 1 and b.inner_text().startswith('Cabe ✓'), b.inner_text() if b.count() else '')
        ok('y el bloque está recogido', pg.locator('#insp .tabfit').count() == 0)
        b.click(); pg.wait_for_timeout(250)
        ok('al tocarlo se abre el bloque con los tres campos y el veredicto', pg.locator('#insp .tabfit').count() == 1 and pg.locator('#insp .tabfit input').count() == 3 and pg.locator('#insp .tabfit .tfr').count() >= 3)
        pg.locator('#insp button', has_text='Cabe ✓').first.click(); pg.wait_for_timeout(200)
        ok('y al tocarlo otra vez se recoge', pg.locator('#insp .tabfit').count() == 0)
        load(room({'tw': 1.4})); api("window.__plano.selone('sym','tb')"); pg.wait_for_timeout(300)
        b = pg.locator('#insp button', has_text='No cabe').first
        ok('con un tablero que no cabe el botón dice «No cabe ✗» (en rojo)', b.count() == 1 and 'red' in (b.get_attribute('class') or ''), b.inner_text() if b.count() else '')
    else:
        print('PASS (la pantalla grande ya usa la tarjeta por páginas: se probó arriba)')
    ok('sin errores de página (pantalla grande)', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()
print('\nFAIL=%d' % len(fails))
if fails: print('\n'.join(fails))
