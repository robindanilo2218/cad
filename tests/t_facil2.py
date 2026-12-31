import sys, json, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.02): return a is not None and abs(a - b) <= t
FT = 0.3048; SQFT = 0.09290304

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def fac(o): return api("t=>window.__plano.facil(t)", o if isinstance(o, str) else json.dumps(o))
    def plan_of(r): return json.loads(r['plano'])
    def load(r):
        api("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(350)
    def room(name):
        rs = [x for x in api("window.__plano.rooms()") if x['n'] == name]
        return rs[0] if rs else None

    # ---- 1) pies y pulgadas, medidas por dentro
    t1 = {'formato': 'plano-facil', 'nombre': 'Casa', 'unidad': 'ft', 'medidas': 'interiores', 'grueso': 0.48, 'techo': 8,
          'cuartos': [{'nombre': 'Lavandería', 'x': 0, 'y': 0, 'ancho': "10' 6\"", 'largo': 8},
                      {'nombre': 'Bodega', 'x': 10.98, 'y': 0, 'ancho': "12' 2 1/2\"", 'largo': "8' 0\"", 'techo': 7.5},
                      {'nombre': 'Patio', 'x': 0, 'y': 8.48, 'ancho': 10.5, 'largo': 8, 'exterior': True}]}
    r = fac(t1); P = plan_of(r)
    ok('abre sin avisos y dice cuartos', r['ok'] == 1 and r['avisos'] == [] and '3 cuartos' in r['resumen'], (r.get('err'), r.get('avisos'), r.get('resumen')))
    ok('el plano queda en pies y con el grueso de pared que se dijo', P['par'].get('un') == 'ft' and near(P['par'].get('gw'), 14.6, .11) and near(P['par'].get('ht'), 8 * FT, .001), P['par'])
    ok('los cuartos nacen como cuartos del editor', sorted(x['n'] for x in P['rooms']) == ['Bodega', 'Lavandería', 'Patio'], P['rooms'])
    ok('techo propio solo donde es distinto y exterior marcado', [x.get('ht') for x in P['rooms'] if x['n'] == 'Bodega'] == [round(7.5 * FT, 3)] and not any('ht' in x for x in P['rooms'] if x['n'] != 'Bodega') and [x.get('ex') for x in P['rooms'] if x['n'] == 'Patio'] == [1], P['rooms'])
    load(r)
    R1 = room('Lavandería'); R2 = room('Bodega'); R3 = room('Patio')
    ok('el área por dentro sale justo: 10\' 6" × 8\' = 84 ft²', R1 and near(R1['area'], 84 * SQFT, .03), R1 and R1['area'] / SQFT)
    ok('Bodega 12\' 2 1/2" × 8\' 0" = 97.7 ft² y su techo de 7.5 ft', R2 and near(R2['area'], 12.2083 * 8 * SQFT, .04) and near(R2['ht'], 7.5 * FT, .005), R2 and (R2['area'] / SQFT, R2['ht']))
    casos = {"21' 1/4\"": 21.0208, "8' 1/4\"": 8.0208, "4' 1/2\"": 4.0417, "7' 5 1/2\"": 7.4583, "12'6\"": 12.5, "12' 6": 12.5, "5 1/2\"": 0.4583, "10 ft": 10, "0.48 ft": 0.48}
    mal = {k: v for k, v in casos.items() if not near(api("t=>window.__plano.parseLen(t,'ft')", k), v * FT, .0005)}
    ok('parseLen entiende pies con pulgadas, fracciones solas y mixtas', mal == {}, mal)
    ok('parseLen: cm y mm con su unidad, y lo que no es medida da vacío', near(api("window.__plano.parseLen('80 cm','ft')"), .8, 1e-9) and near(api("window.__plano.parseLen('120 mm','m')"), .12, 1e-9) and api("window.__plano.parseLen('abc','ft')") is None)
    ok('el patio sale con su área', R3 and near(R3['area'], 84 * SQFT, .05), R3 and R3['area'] / SQFT)
    ok('el subtítulo y las cotas hablan en pies', any('pies' in t['s'] or 'ft' in t['s'] for t in P['txts']) and any("'" in d['s'] or 'ft' in d['s'] for d in P['dims']), ([t['s'] for t in P['txts']], [d['s'] for d in P['dims']]))
    ok('las paredes de en medio se juntan (3 cuartos que se tocan: menos de 12 paredes)', len(P['walls']) < 12, len(P['walls']))

    # ---- 2) aberturas de un cuarto: pared, desde, ancho, alto, antepecho, hacia dónde abre y bisagra
    t2 = {'unidad': 'ft', 'medidas': 'interiores', 'grueso': 0.5,
          'cuartos': [{'nombre': 'Cocina', 'x': 0, 'y': 0, 'ancho': 20, 'largo': 10, 'aberturas': [
              {'pared': 'abajo', 'tipo': 'puerta', 'desde': "2' 6\"", 'ancho': 3, 'alto': "6' 8\"", 'abre': 'afuera', 'bisagra': 'derecha'},
              {'pared': 'arriba', 'tipo': 'ventana', 'ancho': 3, 'alto': 4, 'antepecho': 3, 'desde': 4},
              {'pared': 'arriba', 'tipo': 'fija', 'ancho': 3, 'desde': 12},
              {'pared': 'derecha', 'tipo': 'corrediza', 'ancho': 6},
              {'pared': 'izquierda', 'tipo': 'hueco', 'desde': 1, 'ancho': 4},
              {'pared': 'izquierda', 'tipo': 'puerta', 'desde': 6, 'ancho': 3, 'abre': 'adentro', 'bisagra': 'arriba'}]}]}
    r = fac(t2); P = plan_of(r)
    ok('seis aberturas, ningún aviso', r['ok'] == 1 and r['avisos'] == [] and len(P['wins']) == 6, (r.get('err'), r.get('avisos'), len(P.get('wins', []))))
    load(r)
    S2 = e.S()
    ppm = S2['ppm']
    kinds = [w.get('k', 'v') for w in S2['wins']]
    ok('tipos: puerta, ventana, fija, corrediza, hueco, puerta', kinds == ['d', 'v', 'f', 'c', 'h', 'd'], kinds)
    wd = S2['wins'][0]
    ok('la puerta de 3 ft tiene su ancho y su alto de 6\' 8"', near(wd['len'], 3 * FT * ppm, 1.2) and near(wd['al'], 2.03, .006), (wd['len'], 3 * FT * ppm, wd.get('al')))
    wv = S2['wins'][1]
    ok('la ventana trae alto 4 ft y antepecho 3 ft', near(wv['al'], 4 * FT, .006) and near(wv['an'], 3 * FT, .006), (wv.get('al'), wv.get('an')))
    di = api("id=>window.__plano.doorInfo(id)", wd['id'])
    # pared de abajo, la puerta abre hacia afuera (y crece hacia abajo) y la bisagra va a la derecha
    ok('puerta de abajo: abre hacia afuera (la hoja abierta queda más abajo que la pared)', di and di['Ey'] > di['y1'] + 5, di)
    ok('puerta de abajo: bisagra a la derecha (el extremo de mayor x)', di and di['Hx'] > (di['x1'] + di['x2']) / 2, di)
    wd2 = S2['wins'][5]
    di2 = api("id=>window.__plano.doorInfo(id)", wd2['id'])
    ok('puerta de la izquierda: abre hacia adentro (la hoja abierta queda más a la derecha)', di2 and di2['Ex'] > di2['x1'] + 5, di2)
    ok('puerta de la izquierda: bisagra arriba (el extremo de menor y)', di2 and di2['Hy'] < (di2['y1'] + di2['y2']) / 2, di2)
    # «desde» cuenta desde la esquina de adentro: la ventana de arriba empieza a 4 ft de la cara de la izquierda
    sx = S2['nodes'][S2['walls'][0]['a']]
    # la cara de adentro de la esquina de arriba a la izquierda está medio grueso adentro del eje
    e_px = 0.25 * FT * ppm
    nodes_x = sorted(n['x'] for n in S2['nodes'].values())
    inner_left = nodes_x[0] + e_px
    v_start = None
    for w in S2['wins']:
        if w.get('k', 'v') == 'v':
            sp = api("id=>window.__plano.doorInfo(id)", w['id'])
            v_start = min(sp['x1'], sp['x2'])
    ok('«desde» se cuenta desde la cara de adentro de la esquina', v_start is not None and near(v_start - inner_left, 4 * FT * ppm, 1.6), (v_start, inner_left, 4 * FT * ppm))
    # la ventana sin «desde» queda centrada (la de la derecha, corrediza de 6 ft en una pared de 10 ft)
    wc = S2['wins'][3]
    ok('sin «desde» queda centrada', near(wc['off'] + wc['len'] / 2, (10 * FT * ppm + 0.5 * FT * ppm) / 2, 1.8), (wc['off'], wc['len']))

    # ---- 3) puertas sueltas: «hacia» un cuarto, «abre» una dirección
    t3 = {'cuartos': [{'nombre': 'A', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3}, {'nombre': 'B', 'x': 4, 'y': 0, 'ancho': 3, 'largo': 3}],
          'puertas': [{'x': 4, 'y': 1, 'ancho': 0.9, 'hacia': 'B'}, {'x': 4, 'y': 2.4, 'ancho': 0.9, 'hacia': 'A', 'bisagra': 'abajo'},
                      {'x': 2, 'y': 3, 'ancho': 0.9, 'abre': 'abajo', 'bisagra': 'izquierda', 'alto': 2.2, 'tipo': 'puerta'}],
          'ventanas': [{'x': 2, 'y': 0, 'ancho': 1.2, 'tipo': 'fija'}]}
    r = fac(t3); P = plan_of(r); load(r)
    S3 = e.S()
    ds = [w for w in S3['wins'] if w.get('k', 'v') == 'd']
    ok('tres puertas y una ventana fija', len(ds) == 3 and [w.get('k') for w in S3['wins'] if w.get('k') != 'd'] == ['f'], [w.get('k', 'v') for w in S3['wins']])
    d1 = api("id=>window.__plano.doorInfo(id)", ds[0]['id']); d2 = api("id=>window.__plano.doorInfo(id)", ds[1]['id']); d3 = api("id=>window.__plano.doorInfo(id)", ds[2]['id'])
    ok('«hacia B»: la hoja abierta queda a la derecha de la pared', d1 and d1['Ex'] > d1['x1'] + 5, d1)
    ok('«hacia A»: la hoja abierta queda a la izquierda y con bisagra abajo', d2 and d2['Ex'] < d2['x1'] - 5 and d2['Hy'] > (d2['y1'] + d2['y2']) / 2, d2)
    ok('«abre abajo» con bisagra izquierda y alto 2.2', d3 and d3['Ey'] > d3['y1'] + 5 and d3['Hx'] < (d3['x1'] + d3['x2']) / 2 and near(ds[2].get('al'), 2.2, .006), (d3, ds[2].get('al')))

    # ---- 4) gradas y muebles
    t4 = {'unidad': 'ft', 'cuartos': [{'nombre': 'Sótano', 'x': 0, 'y': 0, 'ancho': 21, 'largo': 10}],
          'escaleras': [{'x': 5, 'y': 5, 'largo': 12, 'ancho': 4, 'direccion': 'derecha', 'escalones': 14, 'nombre': 'Subida'},
                        {'x': 15, 'y': 3, 'largo': 6, 'ancho': 3, 'direccion': 'abajo'},
                        {'x': 15, 'y': 7, 'largo': 6, 'ancho': 3, 'direccion': 'izquierda'},
                        {'x': 19, 'y': 5, 'largo': 6, 'ancho': 3, 'direccion': 'arriba'}],
          'muebles': [{'t': 'refrigerador', 'x': 1, 'y': 1}, {'t': 'cama matrimonial', 'x': 3, 'y': 8, 'giro': 90}, {'t': 'estufa', 'x': 2, 'y': 1, 'nombre': 'Gas'}, {'t': 'trapeadora', 'x': 4, 'y': 9, 'ancho': 2, 'largo': 1}]}
    r = fac(t4); P = plan_of(r); load(r)
    O = e.S()['objs']
    ok('4 gradas y 4 muebles', len([o for o in O if o['t'] == 'gra']) == 4 and len(O) == 8, [o['t'] for o in O])
    g0 = [o for o in O if o['t'] == 'gra'][0]
    ok('gradas de 12 ft de largo × 4 ft, 14 escalones y nombre', near(g0['w'] / e.S()['ppm'], 12 * FT, .01) and near(g0['h'] / e.S()['ppm'], 4 * FT, .01) and g0.get('ns') == 14 and g0.get('n') == 'Subida', g0)
    gs = [o for o in O if o['t'] == 'gra']
    ok('dirección: derecha = sin girar; izquierda = flecha al revés; abajo = girada 90; arriba = girada 90 al revés', not gs[0].get('rot') and not gs[0].get('fl') and gs[2].get('fl') == 1 and not gs[2].get('rot') and gs[1].get('rot') == 90 and not gs[1].get('fl') and gs[3].get('rot') == 90 and gs[3].get('fl') == 1, [(o.get('rot'), o.get('fl')) for o in gs])
    ok('muebles con nombre del catálogo, giro y tamaño propio; uno desconocido pasa a «Mueble» con su nombre',
       [o['t'] for o in O if o['t'] != 'gra'] == ['ref', 'cama', 'est', 'mue'] and [o for o in O if o['t'] == 'cama'][0].get('rot') == 90 and [o for o in O if o['t'] == 'mue'][0].get('n') == 'trapeadora' and near([o for o in O if o['t'] == 'mue'][0]['w'] / e.S()['ppm'], 2 * FT, .01) and [o for o in O if o['t'] == 'est'][0].get('n') == 'Gas', [(o['t'], o.get('n'), o.get('rot')) for o in O])

    # ---- 5) avisos claros
    t5 = {'cuartos': [{'nombre': 'A', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3, 'aberturas': [
              {'pared': 'norte', 'tipo': 'puerta'}, {'pared': 'arriba', 'tipo': 'portón raro'}, {'pared': 'medio', 'tipo': 'puerta'}, 'x']}],
          'unidad': 'brazas'}
    r = fac(t5)
    ok('abre y avisa de la unidad, de la abertura rara y de la pared mala', r['ok'] == 1 and any('unidad' in a for a in r['avisos']) and sum('aberturas' in a for a in r['avisos']) >= 2, r.get('avisos'))
    r = fac({'cuartos': [{'x': 0, 'y': 0}], 'paredes': [[0, 0, 1]]})
    ok('un cuarto sin nombre ni medidas es un error claro', r['ok'] == 0 and any('cuartos[0]' in x for x in r['errores']), r.get('errores'))
    r = fac({'cuartos': [{'nombre': 'L', 'x': 1, 'y': 1}], 'paredes': [[0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 0, 3], [0, 3, 0, 0]]})
    P = plan_of(r); load(r); Rl = room('L')
    ok('un cuarto de solo un punto toma su contorno de las paredes y da su área', r['ok'] == 1 and len(P['rooms']) == 1 and Rl and Rl['ok'] and near(Rl['area'], (4 - 11 / P['ppm']) * (3 - 11 / P['ppm']), .06), (r.get('err'), Rl))

    # ---- 6) varios niveles en pies, cada uno con sus cuartos, y el techo de cada nivel
    t6 = {'unidad': 'ft', 'medidas': 'interiores', 'grueso': 0.48, 'nombre': 'Casa',
          'niveles': [{'nombre': 'Nivel 1', 'techo': 8, 'cuartos': [{'nombre': 'Sala', 'x': 0, 'y': 0, 'ancho': 21, 'largo': 10}]},
                      {'nombre': 'Nivel 3', 'techo': "7' 5 1/2\"", 'cuartos': [{'nombre': 'Recámara', 'x': 0, 'y': 0, 'ancho': "21' 1/4\"", 'largo': 10},
                                                                         {'nombre': 'Balcón', 'x': 21.73, 'y': 0, 'ancho': 10, 'largo': 4, 'exterior': True}]}]}
    r = fac(t6); P = plan_of(r)
    ok('dos hojas con sus cuartos y la unidad en pies', r['ok'] == 1 and len(P['hojas']) == 2 and P['par'].get('un') == 'ft' and '3 cuartos' in r['resumen'] and '2 niveles' in r['resumen'], (r.get('err'), r.get('resumen')))
    load(r)
    R_s = room('Sala')
    ok('el techo del nivel 1 (8 ft) sirve a sus cuartos', R_s and near(R_s['ht'], 8 * FT, .005), R_s and R_s['ht'])
    api("window.__plano.goHoja && window.__plano.goHoja(1)"); pg.wait_for_timeout(300)
    R_r = room('Recámara')
    ok('el nivel 3 tiene su propio techo de 7\' 5 1/2" y su área', R_r and near(R_r['ht'], 7.4583 * FT, .005) and near(R_r['area'], 21.0208 * 10 * SQFT, .05), R_r and (R_r['ht'], R_r['area'] / SQFT))

    # ---- 7) las instrucciones para la IA dicen lo nuevo
    texto = api("window.__plano.facilTexto()")
    ok('las instrucciones hablan de unidad, aberturas, escaleras, muebles, interiores, techo y bisagra', all(k in texto for k in ['"unidad"', '"aberturas"', '"escaleras"', '"muebles"', 'interiores', '"techo"', 'bisagra', 'antepecho']), len(texto))
    print('largo de las instrucciones', len(texto))
    # ---- 8) «etiqueta»: dónde va el nombre del cuarto (para que no choque con gradas o muebles)
    base = {'unidad': 'm', 'cuartos': [{'nombre': 'Escalera', 'x': 0, 'y': 0, 'ancho': 6, 'largo': 4}]}
    rA = fac(base); load(rA); Ra = room('Escalera'); ppm = e.S()['ppm']
    ok('sin «etiqueta» el nombre va al centro del cuarto', Ra and Ra['ok'] and Ra.get('lab'), Ra and Ra.get('lab'))
    con = json.loads(json.dumps(base)); con['cuartos'][0]['etiqueta'] = [1.5, 3.0]
    rB = fac(con); load(rB); Rb = room('Escalera')
    dx = Rb['lab'][0] - Ra['lab'][0]; dy = Rb['lab'][1] - Ra['lab'][1]
    ok('«etiqueta» [1.5, 3.0] pone el nombre ahí (1.5 m a la izquierda y 1 m abajo del centro)', near(dx, -1.5 * ppm, 1.5) and near(dy, 1.0 * ppm, 1.5), (dx, dy, ppm))
    ok('mover el nombre no cambia el área ni las paredes', near(Rb['area'], Ra['area'], .001) and Rb['n'] == 'Escalera', (Ra['area'], Rb['area']))
    mal = json.loads(json.dumps(base)); mal['cuartos'][0]['etiqueta'] = [9, 9]
    rC = fac(mal); load(rC); Rc = room('Escalera')
    ok('una etiqueta fuera del cuarto se avisa y se ignora', any('etiqueta' in a for a in rC['avisos']) and near(Rc['lab'][0], Ra['lab'][0], 1) and near(Rc['lab'][1], Ra['lab'][1], 1), rC['avisos'])
    P = plan_of(rB); r0 = P['rooms'][0]
    ok('el plano guarda el corrimiento «ld» del nombre', isinstance(r0.get('ld'), list) and len(r0['ld']) == 2 and near(r0['ld'][0], -1.5 * ppm, 1.5), r0)
    for bad in ([99999, 0], ['a', 1], [1], 'x', None):
        Q = json.loads(json.dumps(P)); Q['rooms'][0]['ld'] = bad
        api("t=>window.__plano.load(t)", json.dumps(Q)); pg.wait_for_timeout(120)
        ok('un «ld» inválido (%r) se descarta al abrir' % (bad,), 'ld' not in e.S()['rooms'][0], e.S()['rooms'][0])
    Q = json.loads(json.dumps(P)); Q['rooms'][0]['ld'] = [10.04, 5.06]
    api("t=>window.__plano.load(t)", json.dumps(Q)); pg.wait_for_timeout(120)
    ok('un «ld» válido se conserva, redondeado a 0.1', e.S()['rooms'][0].get('ld') == [10, 5.1], e.S()['rooms'][0].get('ld'))
    Q['rooms'][0]['ld'] = [900, 900]
    api("t=>window.__plano.load(t)", json.dumps(Q)); pg.wait_for_timeout(150)
    Rq = room('Escalera')
    ok('un «ld» que cae fuera del cuarto deja el nombre al centro', near(Rq['lab'][0], Ra['lab'][0], 1) and near(Rq['lab'][1], Ra['lab'][1], 1), (Rq['lab'], Ra['lab']))

    ok('sin errores de página', errs == [], errs)
