"""El archivo para la IA: el plano sale en un .json con instrucciones y pedido; la respuesta con solo los cambios se aplica sobre el plano."""
import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

N = [0, 0]
def ok(name, cond, extra=''):
    N[0 if cond else 1] += 1
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def dist_pared(S, x, y):
    best = 1e9
    for w in S['walls']:
        a, b = S['nodes'][w['a']], S['nodes'][w['b']]
        dx, dy = b['x'] - a['x'], b['y'] - a['y']; L2 = dx * dx + dy * dy
        t = max(0, min(1, ((x - a['x']) * dx + (y - a['y']) * dy) / L2))
        best = min(best, math.hypot(x - a['x'] - dx * t, y - a['y'] - dy * t))
    return best

with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)

    # el plano de partida: el ejemplo del machote (dos cuartos, puertas, ventanas, símbolos, muebles y tubos)
    base = json.loads(api("t=>window.__plano.facil(t)", api("window.__plano.facilEjemplo()"))['plano'])
    api("j=>window.__plano.load(j)", base)
    S0 = e.S(); ppm = S0['ppm']

    # ---- A) el archivo que sale
    txt = api("p=>window.__plano.iaTexto(p)", "Pon una luz más en la sala")
    F = json.loads(txt)
    ok('A1 es un .json con tipo, instrucciones, pedido y plano', F['tipo'] == 'plano-para-ia' and F['pedido'] == 'Pon una luz más en la sala' and set(F) == {'tipo', 'instrucciones', 'pedido', 'plano'}, list(F))
    guia = '\n'.join(F['instrucciones'])
    ok('A2 las instrucciones dicen cómo contestar y cómo se escribe cada cosa', all(k in guia for k in ['cambios-plano', '"borrar"', '"cuartos"', '"simbolos"', 'gabinete_fregadero', 'mel-', 'gfci', 'INSTALACIÓN']) and 'EJEMPLO:' not in guia and 'Respóndeme SOLO' not in guia, len(guia))
    H = F['plano']['hojas'][0]
    ok('A3 los cuartos van con nombre, medidas por dentro y área', sorted(c['nombre'] for c in H['cuartos']) == ['Cuarto', 'Sala'] and all(c['ancho'] > 2 and c['area_m2'] > 5 and c['id'] for c in H['cuartos']), H['cuartos'])
    sala = [c for c in H['cuartos'] if c['nombre'] == 'Sala'][0]
    ok('A4 la sala mide lo de adentro (4 x 3.5 m menos la pared)', 3.8 < sala['ancho'] < 4.05 and 3.3 < sala['largo'] < 3.55, (sala['ancho'], sala['largo']))
    ok('A5 paredes, puertas, ventanas, símbolos, muebles y tubos con su id', len(H['paredes']) == 7 and len(H['puertas']) == 2 and len(H['ventanas']) == 2 and len(H['simbolos']) == 9 and len(H['muebles']) >= 8 and len(H['tuberias']) == 2, {k: len(v) for k, v in H.items() if isinstance(v, list)})
    ok('A6 cada puerta dice hacia dónde abre y dónde va la bisagra', all(d['abre'] in ('arriba', 'abajo', 'izquierda', 'derecha') and d['bisagra'] in ('arriba', 'abajo', 'izquierda', 'derecha') for d in H['puertas']), H['puertas'])
    ok('A7 cada cosa dice en qué cuarto está', sum(1 for s in H['simbolos'] if s.get('cuarto') in ('Sala', 'Cuarto')) == 9 and any(m.get('cuarto') == 'Sala' for m in H['muebles']), [s.get('cuarto') for s in H['simbolos']])
    ok('A8 los muebles de carpintería van como módulo y los demás por su nombre', any(m.get('modulo') == 'gabinete_fregadero' for m in H['muebles']) and any(m.get('t') == 'estufa' for m in H['muebles']), [m.get('modulo') or m.get('t') for m in H['muebles']])
    w0 = H['paredes'][0]
    ok('A9 las medidas van en metros desde la esquina de la hoja', 0 < w0['de'][0] < 12 and 0 < w0['de'][1] < 14, w0)
    ok('A10 el archivo es chico (se puede adjuntar en cualquier chat)', len(txt) < 40000, len(txt))

    def probar(c):
        return api("t=>window.__plano.iaProbar(t)", c if isinstance(c, str) else json.dumps(c))
    ids = {s['id']: s for s in H['simbolos']}

    # ---- B) repetir lo que ya está no cambia nada
    eco = {'tipo': 'cambios-plano', 'cambiar': H['cuartos'] + H['paredes'] + H['puertas'] + H['ventanas'] + H['simbolos'] + H['muebles'] + H['tuberias'] + H['textos']}
    r = probar(eco)
    ok('B1 si la IA repite los datos tal cual, no se mueve nada', r['ok'] == 0 and 'No hay nada que cambiar' in r['err'], (r.get('lineas'), r.get('err'), r.get('avisos')))

    # ---- C) agregar, cambiar y borrar
    luz = [s for s in H['simbolos'] if s['t'] == 'luz' and s['cuarto'] == 'Cuarto'][0]
    toma = [s for s in H['simbolos'] if s['t'] == 't120'][0]
    est = [m for m in H['muebles'] if m.get('t') == 'estufa'][0]
    puerta = H['puertas'][0]
    contrario = {'arriba': 'abajo', 'abajo': 'arriba', 'izquierda': 'derecha', 'derecha': 'izquierda'}[puerta['abre']]
    cuarto = [c for c in H['cuartos'] if c['nombre'] == 'Cuarto'][0]
    cambios = {'tipo': 'cambios-plano',
      'agregar': {'simbolos': [{'t': 'luz', 'x': sala['x'] + 1, 'y': sala['y'] + 1, 'id': 'n1'},
                               {'t': 'sw', 'x': sala['x'] + 2.5, 'y': sala['y'] + sala['largo'], 'prende': ['n1']}],
                  'textos': [{'x': sala['x'] + 1, 'y': sala['y'] + 2, 's': 'Nota de la IA'}]},
      'cambiar': [{'id': luz['id'], 'x': luz['x'] + .5}, {'id': est['id'], 'ancho': .76}, {'id': puerta['id'], 'abre': contrario},
                  {'id': cuarto['id'], 'nombre': 'Dormitorio'}],
      'borrar': [toma['id']], 'notas': ['Supuse 0.76 m para la estufa']}
    r = probar('Claro, aquí van:\n```json\n' + json.dumps(cambios, indent=1) + '\n```\nAvísame.')
    ok('C1 entiende la respuesta aunque venga con texto y bloque de código', r['ok'] == 1, (r.get('err'), r.get('avisos')))
    ok('C2 dice en palabras qué va a hacer', any(l.startswith('Agrega:') and '2 símbolos' in l and '1 texto' in l for l in r['lineas']) and any(l.startswith('Cambia:') for l in r['lineas']) and 'Borra: 1 símbolo' in r['lineas'], r['lineas'])
    ok('C3 sin avisos y con las notas de la IA', r['avisos'] == [] and r['notas'] == ['Supuse 0.76 m para la estufa'], (r['avisos'], r['notas']))
    ok('C4 todavía no toca el plano', len(e.S()['syms']) == 9 and e.S()['rooms'] == S0['rooms'])
    T = json.loads(r['plano'])
    nuevos = [s for s in T['syms'] if s['id'] not in ids]
    nl = [s for s in nuevos if s['t'] == 'luz'][0]; sw = [s for s in nuevos if s['t'] == 'sw'][0]
    ok('C5 la luz nueva queda donde se dijo', abs(nl['x'] / ppm - (sala['x'] + 1)) < .02 and abs(nl['y'] / ppm - (sala['y'] + 1)) < .02, (nl['x'] / ppm, nl['y'] / ppm))
    ok('C6 el interruptor nuevo queda pegado a la cara de la pared', 12 < dist_pared(T, sw['x'], sw['y']) < 24 and sw['y'] / ppm < sala['y'] + sala['largo'], dist_pared(T, sw['x'], sw['y']))
    ok('C7 y prende la luz nueva', T.get('links', {}).get(sw['id']) == [nl['id']], T.get('links'))
    lz = [s for s in T['syms'] if s['id'] == luz['id']][0]
    ok('C8 la luz que se movió avanzó 0.5 m en x y nada en y', abs(lz['x'] / ppm - luz['x'] - .5) < .02 and lz['y'] == [s for s in S0['syms'] if s['id'] == luz['id']][0]['y'])
    ob = [o for o in T['objs'] if o['id'] == est['id']][0]
    ok('C9 la estufa quedó de 0.76 de ancho', abs(ob['w'] / ppm - .76) < .01, ob['w'] / ppm)
    d0 = [v for v in S0['wins'] if v['id'] == puerta['id']][0]; d1 = [v for v in T['wins'] if v['id'] == puerta['id']][0]
    ok('C10 la puerta abre al otro lado y lo demás queda igual', d0.get('sd', 1) != d1.get('sd', 1) and d0['off'] == d1['off'] and d0['len'] == d1['len'] and d0.get('hg', 0) == d1.get('hg', 0), (d0, d1))
    ok('C11 el cuarto cambió de nombre y la toma se borró', 'Dormitorio' in [x['n'] for x in T['rooms']] and toma['id'] not in [s['id'] for s in T['syms']])

    # paredes, ventana, cuarto nuevo y una fila de módulos en un cuarto que ya está
    W = sala['x'] + sala['ancho']
    cambios2 = {'tipo': 'cambios-plano', 'agregar': {
        'paredes': [[sala['x'] - .07, sala['y'] + 2, sala['x'] + 1.5, sala['y'] + 2]],
        'puertas': [{'x': sala['x'] + .8, 'y': sala['y'] + 2, 'ancho': .8, 'abre': 'abajo'}],
        'muebles': [{'fila': ['gabinete_bajo', 'gabinete_cajones'], 'cuarto': 'Cuarto', 'pared': 'arriba', 'desde': 0}],
        'tuberias': [{'tipo': 'agua caliente', 'diametro': '1/2', 'de': [sala['x'], sala['y'] + 1], 'a': [sala['x'] + 1, sala['y'] + 1]}]}}
    r = probar(cambios2)
    ok('C12 paredes, puerta, módulos y tubos nuevos', r['ok'] == 1 and r['avisos'] == [], (r.get('err'), r.get('avisos')))
    T = json.loads(r['plano'])
    ok('C13 la pared nueva se une a la que toca (la parte en dos)', len(T['walls']) == 9 and len(T['wins']) == 5, (len(T['walls']), len(T['wins'])))
    mods = [o for o in T['objs'] if o['id'] not in [q['id'] for q in S0['objs']]]
    ok('C14 los módulos quedan pegados a la pared de arriba del cuarto, uno junto al otro', len(mods) == 2 and all(abs((o['y'] - o['h'] / 2) / ppm - cuarto['y']) < .02 for o in mods) and abs((mods[0]['x'] - mods[0]['w'] / 2) / ppm - cuarto['x']) < .02 and abs((mods[0]['x'] + mods[0]['w'] / 2) - (mods[1]['x'] - mods[1]['w'] / 2)) < 1, [(o['t'], o['x'], o['y'], o['w'], o['h']) for o in mods])
    ok('C15 el tubo de agua caliente está', len(T['pipes']) == 3 and T['pipes'][-1]['k'] == 'ac', T['pipes'][-1])

    # mover una pared: arrastra lo que tiene unido; borrar una pared quita sus puertas y ventanas
    arriba = [w for w in H['paredes'] if abs(w['de'][1] - w['a'][1]) < .01 and w['de'][1] < sala['y']]
    pw = [v for v in H['puertas'] + H['ventanas']]
    w_con = pw[0]['pared']
    n_en = len([v for v in pw if v['pared'] == w_con])
    r = probar({'tipo': 'cambios-plano', 'borrar': [w_con, pw[0]['id']]})
    ok('C16 borrar una pared quita sus puertas (sin avisar dos veces)', r['ok'] == 1 and r['avisos'] == [] and any('1 pared' in l and str(n_en) + ' puerta' in l for l in r['lineas']), (r.get('lineas'), r.get('avisos')))
    w = H['paredes'][0]
    r = probar({'tipo': 'cambios-plano', 'cambiar': [{'id': w['id'], 'de': [w['de'][0], w['de'][1] - .5]}]})
    T = json.loads(r['plano'])
    nA = T['nodes'][[q for q in T['walls'] if q['id'] == w['id']][0]['a']]
    ok('C17 mover la punta de una pared', abs(nA['y'] / ppm - (w['de'][1] - .5)) < .02 and len(T['walls']) == 7, (nA['y'] / ppm, w['de']))

    # un interruptor que ya estaba pasa a prender una luz nueva
    sw0 = [s for s in H['simbolos'] if s['t'] == 'sw'][0]
    r = probar({'tipo': 'cambios-plano', 'agregar': {'simbolos': [{'t': 'luz', 'x': sala['x'] + 3, 'y': sala['y'] + 1, 'id': 'nueva'}]}, 'cambiar': [{'id': sw0['id'], 'prende': (sw0.get('prende') or []) + ['nueva']}]})
    T = json.loads(r['plano']); nl = [s for s in T['syms'] if s['id'] not in ids][0]
    ok('C18 un interruptor que ya estaba puede prender la luz nueva', r['avisos'] == [] and nl['id'] in T['links'][sw0['id']] and 'Cambia: 1 símbolo' in r['lineas'], (r['avisos'], r['lineas'], T.get('links')))
    r = probar({'tipo': 'cambios-plano', 'simbolos': [{'t': 'gfci', 'x': sala['x'] + 1, 'y': sala['y']}]})
    ok('C19 si la IA olvida «agregar», las listas sueltas cuentan como cosas nuevas', r['ok'] == 1 and r['lineas'] == ['Agrega: 1 símbolo'], (r.get('lineas'), r.get('err'), r.get('avisos')))
    open('/tmp/ex/archivo_ia.json', 'w').write(txt)

    # ---- D) lo que no se puede
    r = probar({'tipo': 'cambios-plano', 'borrar': ['s999'], 'cambiar': [{'id': luz['id'], 'x': 350, 'y': 120}], 'agregar': {'simbolos': [{'t': 'cosa rara', 'x': 1, 'y': 1}]}})
    ok('D1 ids que no existen, medidas en centímetros y tipos inventados se avisan y no se hace nada', r['ok'] == 0 and len(r['avisos']) == 3 and any('s999' in a for a in r['avisos']) and any('fuera de la hoja' in a for a in r['avisos']), r)
    ok('D2 un machote entero o un texto sin cambios no se toman como cambios', probar(api("window.__plano.facilEjemplo()")).get('no') == 1 and probar('Tu plano se ve bien.').get('no') == 1)

    # ---- E) la pantalla
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(200)
    d = pg.inner_text('#dlg')
    ok('E1 la pantalla tiene las dos partes: tu plano → la IA y lo que devolvió', 'Tu plano → la IA' in d and 'Descargar archivo' in d and 'Compartir' in d and 'Lo que te devolvió la IA' in d and 'Sigue las instrucciones del archivo' in d, d[:200].replace('\n', ' | '))
    e.shot('ia_pantalla')
    pg.click('#dlg button:has-text("Luces y tomas")')
    ok('E2 un toque escribe el pedido', 'luces' in pg.input_value('#dlg textarea[aria-label="Qué le pides a la IA"]'))
    pg.click('#dlg button:has-text("Descargar archivo")'); pg.wait_for_timeout(300)
    saved = api("window.__saved")
    ok('E3 se descarga un .json con el nombre claro', len(saved) == 1 and saved[0]['filename'] == 'Plano para la IA - Casa de ejemplo.json', [s['filename'] for s in saved])
    dato = saved[0]['bytes'] if saved else ''
    if isinstance(dato, list): dato = bytes(dato).decode()
    ok('E4 con el pedido adentro', json.loads(dato)['pedido'].startswith('Pon las luces'), json.loads(dato)['pedido'])
    api("""()=>{window.__sh=[];navigator.canShare=o=>/txt$/.test(o.files[0].name);navigator.share=async o=>{window.__sh.push({n:o.files[0].name,t:await o.files[0].text()})}}""")
    pg.click('#dlg button:has-text("Compartir")'); pg.wait_for_timeout(300)
    sh = api("window.__sh")
    ok('E5 «Compartir» manda el archivo (como .txt si el teléfono no deja .json)', len(sh) == 1 and sh[0]['n'] == 'Plano para la IA - Casa de ejemplo.txt' and 'plano-para-ia' in sh[0]['t'], [s['n'] for s in sh])
    open('/tmp/ex/cambios.json', 'w').write(json.dumps(cambios))
    pg.set_input_files('#dlg input[aria-label="Archivo que te dio la IA"]', '/tmp/ex/cambios.json'); pg.wait_for_timeout(400)
    d = pg.inner_text('#dlg')
    ok('E6 «Abrir archivo» enseña lo que va a cambiar antes de hacerlo', 'Esto va a cambiar en tu plano' in d and 'Agrega:' in d and 'Borra: 1 símbolo' in d and 'Supuse 0.76' in d and len(e.S()['syms']) == 9, d[-300:].replace('\n', ' | '))
    ok('E7 el botón dice «Ver cambios»', pg.locator('#dlg button:has-text("Ver cambios")').count() == 1)
    pg.locator('#dlg button:has-text("Aplicar cambios")').scroll_into_view_if_needed(); e.shot('ia_vista_previa')
    pg.click('#dlg button:has-text("Aplicar cambios")'); pg.wait_for_timeout(600)
    S1 = e.S()
    ok('E8 «Aplicar cambios» los pone, cierra la pantalla y avisa', pg.is_hidden('#dlg') and len(S1['syms']) == 10 and 'Dormitorio' in [x['n'] for x in S1['rooms']] and 'Cambios de la IA' in pg.inner_text('#toast'), (len(S1['syms']), pg.inner_text('#toast')))
    ok('E9 lo nuevo y lo cambiado queda marcado', api("(window.__plano.get().ms||{items:[]}).items.length") >= 5, api("window.__plano.get().ms"))
    e.shot('ia_aplicado')
    pg.click('#toast button'); pg.wait_for_timeout(400)
    ok('E10 «Deshacer» deja el plano como estaba', len(e.S()['syms']) == 9 and e.S()['rooms'] == S0['rooms'] and e.S()['wins'] == S0['wins'], len(e.S()['syms']))
    pg.click('#bMenu'); pg.wait_for_timeout(120); pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(200)
    pg.fill('#dlg textarea[aria-label="JSON que te dio la IA"]', txt)
    pg.click('#dlg button:has-text("Ver cambios"), #dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(200)
    ok('E11 pegar el archivo que se manda (no la respuesta) lo dice claro', 'Aquí va lo que ella te responde' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[-200:])
    pg.fill('#dlg textarea[aria-label="JSON que te dio la IA"]', 'Tu plano se ve bien, no le falta nada.')
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(200)
    ok('E12 una respuesta solo de texto no da un error raro', 'solo te contestó con texto' in pg.inner_text('#dlg'))

    # ---- F) varias hojas: lo de otra hoja se cambia sin moverse de la actual
    hojas = dict(base);
    api("j=>window.__plano.load(j)", base)
    pg.click('#dlg button:has-text("Cerrar")')
    multi = api("t=>window.__plano.facil(t)", json.dumps({'niveles': [{'nombre': 'Baja', 'cuartos': [{'nombre': 'Sala', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3}], 'simbolos': [{'t': 'luz', 'x': 2, 'y': 1.5}]},
                                                            {'nombre': 'Alta', 'cuartos': [{'nombre': 'Cuarto', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3}], 'simbolos': [{'t': 'luz', 'x': 2, 'y': 1.5}]}]}))
    api("j=>window.__plano.load(j)", json.loads(multi['plano']))
    F = json.loads(api("window.__plano.iaTexto('')"))
    H = F['plano']['hojas']
    ok('F1 van las dos hojas y se sabe cuál es la activa', [h['nombre'] for h in H] == ['Baja', 'Alta'] and H[0].get('activa') and not H[1].get('activa') and H[1]['cuartos'][0]['nombre'] == 'Cuarto', [h['nombre'] for h in H])
    l2 = H[1]['simbolos'][0]
    r = probar({'tipo': 'cambios-plano', 'hoja': 2, 'cambiar': [{'id': l2['id'], 'x': l2['x'] + 1}], 'agregar': {'simbolos': [{'t': 't120', 'x': l2['x'], 'y': H[1]['cuartos'][0]['y']}]}})
    T = json.loads(r['plano'])
    b = T['hojas'][1]
    ok('F2 lo cambiado y lo nuevo van a la hoja 2 y la 1 queda igual', r['ok'] == 1 and T['cur'] == 0 and len(T['syms']) == 1 and len(b['syms']) == 2 and abs(b['syms'][0]['x'] / b.get('ppm', T['ppm']) - l2['x'] - 1) < .02, (r.get('err'), r.get('avisos'), len(T['syms']), len(b.get('syms', []))))
    ok('sin errores de la página', not e.errs, e.errs[:3])
    print('RESULTADO PASS=%d FAIL=%d' % tuple(N))
    e.b.close()
