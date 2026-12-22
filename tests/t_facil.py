import sys, json, os, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def fac(txt): return api("t=>window.__plano.facil(t)", txt)
    def plan_of(r): return json.loads(r['plano'])

    # ---- 1) las instrucciones y el ejemplo
    texto = api("window.__plano.facilTexto()")
    ej = api("window.__plano.facilEjemplo()")
    ok('las instrucciones traen el formato, los tipos y el ejemplo', all(k in texto for k in ['"cuartos"', '"puertas"', '"ventanas"', '"simbolos"', 't120', 'gfci', '"niveles"', 'EJEMPLO']) and ej in texto, len(texto))
    ok('las instrucciones caben en un mensaje de chat (< 24 000 letras)', len(texto) < 24000, len(texto))
    r = fac(ej)
    ok('el ejemplo se abre sin avisos', r['ok'] == 1 and r['avisos'] == [], (r.get('err'), r.get('avisos')))
    P = plan_of(r)
    # Sala y Cuarto comparten la pared de en medio: 4 + 4 - 1 = 7 paredes; las puertas y ventanas ya no parten la pared, son aberturas
    ok('paredes compartidas se juntan y las puertas son aberturas', len(P['walls']) == 7 and r['resumen'].startswith('7 paredes'), (len(P['walls']), r['resumen']))
    ok('2 ventanas y 2 puertas, 9 símbolos', len(P['wins']) == 4 and len([w for w in P['wins'] if w.get('k') == 'd']) == 2 and len(P['syms']) == 9, (len(P['wins']), len(P['syms'])))
    ok('el papel es carta vertical (no trae pw/ph) y la escala es buena', 'pw' not in P and 70 <= P['ppm'] <= 110, (P.get('pw'), P['ppm']))
    ok('hay título, cuartos con nombre y cotas', any(t['s'] == 'Ejemplo' for t in P['txts']) and sorted(x['n'] for x in P['rooms']) == ['Cuarto', 'Sala'] and len(P['dims']) == 2, (len(P['txts']), len(P['dims'])))
    ok('las notas pasan a la Lista', P['listNotes'] == 'Medidas de ejemplo', P['listNotes'])
    # el plano cabe en el papel, sobre la leyenda
    xs = [n['x'] for n in P['nodes'].values()]; ys = [n['y'] for n in P['nodes'].values()]
    ok('el plano cabe en la hoja y deja lugar a la leyenda', min(xs) >= 100 and max(xs) <= 850 - 80 and min(ys) >= 150 and max(ys) <= 1100 - 280, (min(xs), max(xs), min(ys), max(ys)))
    # las tomas y los interruptores quedan pegados a la pared (a 18.5 px del eje)
    def dist_to_wall(P, s):
        best = 1e9
        for w in P['walls']:
            a, b = P['nodes'][w['a']], P['nodes'][w['b']]
            dx, dy = b['x'] - a['x'], b['y'] - a['y']; L2 = dx * dx + dy * dy
            t = max(0, min(1, ((s['x'] - a['x']) * dx + (s['y'] - a['y']) * dy) / L2))
            best = min(best, ((s['x'] - a['x'] - dx * t) ** 2 + (s['y'] - a['y'] - dy * t) ** 2) ** .5)
        return best
    tomas = [s for s in P['syms'] if s['t'] in ('t120', 'sw')]
    ok('tomas e interruptores quedan a 18.5 px del eje de la pared', all(abs(dist_to_wall(P, s) - 18.5) < 1.2 for s in tomas), [round(dist_to_wall(P, s), 1) for s in tomas])
    tab = [s for s in P['syms'] if s['t'] == 'tab'][0]
    ok('el tablero en una pared vertical sale girado 90 y a 16.5 px', tab.get('rot') == 90 and abs(dist_to_wall(P, tab) - 16.5) < 1.2, (tab.get('rot'), dist_to_wall(P, tab)))
    luz = [s for s in P['syms'] if s['t'] == 'luz']
    ok('las luces quedan donde se dijo (no se pegan) y con su tamaño', all(s['r'] == 13 for s in luz) and len(luz) == 2)

    # ---- 2) cargarlo de verdad: Lista y Recorrido funcionan con lo que sale
    api("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(300)
    B = api("window.__plano.bom()")
    ok('la Lista cuenta lo que se puso', B['c']['t120'] == 3 and B['c']['luz'] == 2 and B['c']['sw'] == 2 and B['c']['tab'] == 1, B['c'])
    R = api("window.__plano.rec()")
    ok('el recorrido arma circuitos desde el tablero', R['ok'] and len(R['circuits']) >= 2 and R['sinSw'] == [], (R['ok'], len(R['circuits']), R['sinSw']))
    e.shot('facil_ejemplo')

    # ---- 3) texto sucio de un chat: ```json, texto alrededor, comentarios, comas de sobra y comillas curvas
    sucio = 'Claro, aquí tienes el machote:\n\n```json\n' + ej.replace('"nombre": "Ejemplo",', '"nombre": "Ejemplo", // el título\n  /* nota */').replace('"largo": 3.5}\n  ],', '"largo": 3.5},\n  ],') + '\n```\nCualquier cosa me dices.'
    r2 = fac(sucio)
    ok('quita ``` , texto alrededor, comentarios y comas de sobra', r2['ok'] == 1 and len(plan_of(r2)['walls']) == 7, (r2.get('err'), r2.get('resumen')))
    r3 = fac(ej.replace('"', '“', 1).replace('"formato"', '“formato”', 1))
    ok('comillas curvas mezcladas: no revienta (da un mensaje claro o abre)', r3['ok'] == 1 or 'JSON' in r3['err'], r3.get('err'))
    ok('la copia del editor (envelope) y el plano interno siguen abriendo', fac(json.dumps({'tipo': 'plano-electrico', 'version': 1, 'plano': P}))['ok'] == 1 and fac(json.dumps(P))['ok'] == 1)

    # ---- 4) paredes sueltas: T, polilíneas, objetos, duplicadas, cerca pero no tocando
    t4 = {'paredes': [[0, 0, 6, 0], [6, 0, 6, 4], [6, 4, 0, 4], [0, 4, 0, 0], [3, 0.02, 3, 4], {'de': [0, 2], 'a': [6, 2]},
                      [[0, 4], [0, 0]], {'x1': 0, 'y1': 0, 'x2': 6, 'y2': 0}]}
    r4 = fac(json.dumps(t4)); P4 = plan_of(r4)
    # perímetro 4 + pared x=3 que parte arriba y abajo (T) + pared y=2 que cruza todo: se parten en cruces
    # 6 paredes largas, cada una partida en 2 por las que le llegan (T) o la cruzan (+); las 2 repetidas se juntan: 12 pedazos y 9 puntos
    ok('T y cruces parten las paredes; las repetidas se juntan', r4['ok'] == 1 and len(P4['walls']) == 12 and len(P4['nodes']) == 9, (len(P4['walls']), len(P4['nodes'])))
    ok('no quedan puntos duplicados', len(set((round(n['x'], 1), round(n['y'], 1)) for n in P4['nodes'].values())) == len(P4['nodes']), len(P4['nodes']))

    # ---- 5) ventana y puerta: lejos de toda pared, se saltan con aviso; puerta tapa todo un tramo
    t5 = {'cuartos': [{'nombre': 'A', 'x': 0, 'y': 0, 'ancho': 3, 'largo': 3}],
          'puertas': [{'x': 1.5, 'y': 3, 'ancho': 0.9}, {'x': 10, 'y': 10}],
          'ventanas': [{'x': 3, 'y': 1.5, 'ancho': 1}, {'x': 20, 'y': 20, 'ancho': 1}],
          'simbolos': [{'t': 'toma', 'x': 0.1, 'y': 1}, {'t': 'raro', 'x': 1, 'y': 1}, {'t': 'luz', 'x': 50, 'y': 50}, {'t': 'luz', 'x': 1.5, 'y': 1.5}]}
    r5 = fac(json.dumps(t5)); P5 = plan_of(r5)
    ok('abre con avisos claros por lo que no cayó en una pared', r5['ok'] == 1 and len(r5['avisos']) == 4, r5.get('avisos'))
    ok('el aviso del tipo malo dice los tipos que sí hay', any('«raro»' in a and 't120' in a for a in r5['avisos']))
    ok('"toma" se entiende como t120 y se pega a la pared', any(s['t'] == 't120' for s in P5['syms']) and len(P5['syms']) == 2, [s['t'] for s in P5['syms']])
    ok('la ventana y la puerta de verdad quedaron en su pared', len(P5['wins']) == 2)

    # ---- 6) varios pisos → varias hojas con la misma escala y papel
    t6 = {'nombre': 'Casa de dos pisos', 'niveles': [
        {'nombre': 'Planta baja', 'cuartos': [{'nombre': 'Sala', 'x': 0, 'y': 0, 'ancho': 10, 'largo': 8}], 'simbolos': [{'t': 'tab', 'x': 0.1, 'y': 2}]},
        {'nombre': 'Planta alta', 'cuartos': [{'nombre': 'Cuarto', 'x': 0, 'y': 0, 'ancho': 5, 'largo': 4}], 'simbolos': [{'t': 'luz', 'x': 2.5, 'y': 2}]}]}
    r6 = fac(json.dumps(t6)); P6 = plan_of(r6)
    ok('dos niveles = dos hojas con nombre', r6['ok'] == 1 and [h['n'] for h in P6['hojas']] == ['Planta baja', 'Planta alta'] and P6['cur'] == 0, r6.get('err') or [h.get('n') for h in P6.get('hojas', [])])
    ok('una casa de 10 × 8 m pide papel más grande y la misma escala en las dos hojas', P6.get('pw') and P6['hojas'][1]['ppm'] == P6['ppm'] and P6['hojas'][1].get('pw') == P6['pw'], (P6.get('pw'), P6.get('ppm')))
    api("t=>window.__plano.load(t)", r6['plano']); pg.wait_for_timeout(250)
    hv = api("window.__plano.hv()")
    ok('el editor ve 2 hojas y la lista suma las dos', len(hv) == 2 and api("window.__plano.bom().c.luz") == 1 and api("window.__plano.bom().c.tab") == 1, [(h['n'], h['syms']) for h in hv])

    # ---- 7) errores que se entienden
    ok('texto vacío', fac('   ')['ok'] == 0 and 'vacío' in fac('   ')['err'])
    ok('no es JSON', fac('hola, no es json')['ok'] == 0 and 'JSON' in fac('hola, no es json')['err'])
    e7 = fac('{"formato":"plano-facil","puertas":[{"x":1,"y":1}]}')
    ok('sin paredes ni cuartos: dice qué poner', e7['ok'] == 0 and 'cuartos' in e7['err'] and 'paredes' in e7['err'], e7.get('err'))
    e8 = fac('{"cuartos":[{"nombre":"X","x":0,"y":0,"ancho":4000,"largo":3000}]}')
    ok('medidas en cm o px: avisa de las unidades', e8['ok'] == 0 and 'metros' in e8['err'], e8.get('err'))
    e9 = fac('{"cuartos":[{"x":0,"y":0}], "paredes":[[0,0,1]]}')
    ok('cuarto o pared mal armados se avisan y, si no queda nada, error', e9['ok'] == 0 and any('paredes[0]' in x for x in e9['errores']) and any('cuartos[0]' in x for x in e9['errores']), e9.get('errores'))

    # ---- 8) la pantalla: menú, instrucciones, abrir, avisos y deshacer
    e.shot('facil_antes')
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    ok('el menú trae «Machote con IA…»', 'Machote con IA' in pg.inner_text('#menu'))
    pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(200)
    d = pg.inner_text('#dlg')
    ok('la pantalla explica los pasos', 'Instrucciones para la IA' in d and 'Lo que te devolvió la IA' in d and 'Copiar instrucciones' in d, d[:120].replace('\n', ' | '))
    pg.click('#dlg button:has-text("Copiar instrucciones")'); pg.wait_for_timeout(250)
    ok('al copiar, dice que ya se copió o enseña el texto para copiar', 'copiadas' in pg.inner_text('#dlg [data-m=copiar]') or 'Copiar' in pg.inner_text('#dlg [data-m=copiar]'), pg.inner_text('#dlg [data-m=copiar]'))
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(150)
    ok('abrir con el recuadro vacío dice que está vacío', 'vacío' in pg.inner_text('#dlg [data-m=resp]'), pg.inner_text('#dlg [data-m=resp]'))
    pg.fill('#dlg textarea[aria-label="JSON que te dio la IA"]', '{"puertas":[{"x":1,"y":1}]}')
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(150)
    ok('con error: explica y ofrece copiarlo para la IA', 'Qué falló' in pg.inner_text('#dlg') and pg.locator('#dlg button:has-text("Copiar esto para la IA")').count() == 1, pg.inner_text('#dlg .msg'))
    e.shot('facil_error')
    n_antes = len(e.S()['syms']); hist_antes = api("window.__plano.get().hist")
    pg.click('#dlg button:has-text("Probar con el ejemplo")'); pg.wait_for_timeout(100)
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(500)
    ok('abre el ejemplo, cierra la pantalla y dice qué abrió', pg.is_hidden('#dlg') and 'Machote abierto: 7 paredes' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('el plano nuevo es el del ejemplo', len(e.S()['syms']) == 9 and len(e.S()['walls']) == 7)
    e.shot('facil_abierto')
    pg.click('#toast button'); pg.wait_for_timeout(300)
    ok('Deshacer devuelve el plano de antes', len(e.S()['syms']) == n_antes, (len(e.S()['syms']), n_antes))

    # ---- 9) el plano con avisos: la pantalla los recuerda
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(150)
    pg.fill('#dlg textarea[aria-label="JSON que te dio la IA"]', json.dumps(t5))
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(500)
    ok('con avisos: abre igual y avisa cuántos', 'avisos' in pg.inner_text('#toast') and 'Machote con IA' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(150)
    ok('al volver a abrir la pantalla están los avisos del último machote', 'Avisos del último machote' in pg.inner_text('#dlg') and 'raro' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-260:])
    pg.click('#dlg button:has-text("Cerrar")'); pg.wait_for_timeout(100)

    # ---- 10) «Abrir plano de un archivo» y «Copia del plano» también entienden el formato fácil
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Copia del plano")'); pg.wait_for_timeout(200)
    pg.fill('#dlg textarea[aria-label^="Pega"], #dlg textarea[placeholder^="…o pega"]', '```json\n' + ej + '\n```')
    pg.click('#dlg button:has-text("Abrir copia")'); pg.wait_for_timeout(500)
    ok('«Copia del plano» abre el formato fácil aunque venga con ```', len(e.S()['walls']) == 7, len(e.S()['walls']))

    ok('sin errores de página', not [x for x in errs if 'accounts.google' not in x], errs)
    e.close()
