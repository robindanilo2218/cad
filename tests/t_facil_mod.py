"""Machote con IA con muebles de despiece: módulos (suelto, por caja o en fila pegada a una pared), muebles en L, materiales,
parámetros, símbolos con datos, tubería, terreno, acometida y niveles. Solo lo nuevo de facil.js."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


# dos luces de regla: con ellas se pasa de píxeles del plano a metros del JSON
RUL = [{'t': 'luz', 'x': 0, 'y': 0}, {'t': 'luz', 'x': 1, 'y': 1}]


def casa(muebles, extra=None, simbolos=None, w=4, l=3.5):
    d = {'nombre': 'T', 'unidad': 'm', 'medidas': 'interiores', 'grueso': 0.15,
         'cuartos': [{'nombre': 'Sala', 'x': 0, 'y': 0, 'ancho': w, 'largo': l}, {'nombre': 'Cuarto', 'x': w + 0.15, 'y': 0, 'ancho': 3, 'largo': l}],
         'muebles': muebles, 'simbolos': RUL + (simbolos or [])}
    if extra:
        d.update(extra)
    return d


with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    fac = lambda o: api("t=>window.__plano.facil(t)", o if isinstance(o, str) else json.dumps(o))
    plan = lambda r: json.loads(r['plano'])
    TOL = 0.012

    class V:
        """los objetos de un plano visto en metros"""
        def __init__(self, r):
            self.r = r
            self.P = plan(r)
            lu = [s for s in self.P['syms'] if s['t'] == 'luz'][:2]
            self.x0, self.y0, self.ppm = lu[0]['x'], lu[0]['y'], self.P['ppm']
            self.objs = [o for o in self.P.get('objs', [])]

        def m(self, o):  # (cx, cy, ancho, fondo) en metros
            return ((o['x'] - self.x0) / self.ppm, (o['y'] - self.y0) / self.ppm, o['w'] / self.ppm, o['h'] / self.ppm)

        def of(self, t):
            return [o for o in self.objs if o['t'] == t]

        def near(self, o, cx, cy, w=None, h=None, rot=None):
            a = self.m(o)
            good = abs(a[0] - cx) < TOL and abs(a[1] - cy) < TOL
            if w is not None:
                good = good and abs(a[2] - w) < TOL
            if h is not None:
                good = good and abs(a[3] - h) < TOL
            if rot is not None:
                good = good and (o.get('rot', 0) % 360) == (rot % 360)
            return good

    def rows(r):
        return V(r).objs

    # ======================================================================================== A) el texto para la IA
    texto = api("window.__plano.facilTexto()")
    ej = api("window.__plano.facilEjemplo()")
    claves = ['MUEBLES CON DESPIECE', '"fila"', '"hueco"', '"brazo"', '"modulo"', '"material"', '"tapa"', '"parametros"', '"tuberias"', '"terreno"',
              '"acometida"', '"prende"', '"convertidor"', '"cuarto"', '"pared"', '"desde"', '"hacia"', '"atras"', 'MÓDULOS', 'MATERIALES']
    falta = [k for k in claves if k not in texto]
    ok('A1 las instrucciones explican módulos, filas, materiales, tubería, terreno y acometida', not falta, falta)
    ids = api("window.__plano.simTpl()")
    falta = [i for i in ids if i not in texto]
    ok('A2 la lista de módulos trae los %d de la biblioteca' % len(ids), len(ids) >= 89 and not falta, falta[:5])
    mats = api("window.__plano.matList().filter(x=>window.__plano.matBoard(x.id)).map(x=>x.id)")
    falta = [i for i in mats if i not in texto]
    ok('A3 la lista de materiales trae todos los tableros (%d)' % len(mats), len(mats) >= 60 and not falta, falta[:5])
    hid = api("window.__plano.hid()")
    falta = [i for i in hid if i not in texto]
    ok('A4 trae las piezas de agua (h-…)', len(hid) >= 16 and not falta, falta)
    ok('A5 el texto cabe en un chat y no trae basura', 12000 < len(texto) < 24000 and not any(b in texto for b in ['undefined', 'NaN', '[object']), len(texto))
    ok('A6 el ejemplo del texto usa módulos, fila, hueco, materiales y tubería', ej in texto and all(k in ej for k in ['"modulo"', '"fila"', '"hueco"', '"material"', '"tuberias"', '"prende"', '"altura"']))
    ok('A7 los módulos en L salen marcados', texto.count('[L]') >= 5 and 'bajo_esquinero_l 90×90×86 [L]' in texto, texto.count('[L]'))

    # ======================================================================================== B) el ejemplo
    r = fac(ej)
    ok('B1 el ejemplo abre sin avisos', r['ok'] == 1 and r['avisos'] == [], (r.get('err'), r.get('avisos')))
    ok('B2 el resumen cuenta los muebles con despiece y los tubos', r['resumen'].startswith('7 paredes') and 'con despiece' in r['resumen'] and '2 tubos' in r['resumen'], r['resumen'])
    v = V(r)
    P = v.P
    usados = sorted(set(o['t'] for o in v.objs if o['t'].startswith('m-')))
    ok('B3 el plano lleva el diseño de cada módulo que usa (abre completo en otro aparato)', sorted(P.get('defs', {}).keys()) == usados and len(usados) >= 10, (len(usados), sorted(P.get('defs', {}).keys())))
    api("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(400)
    pl = api("window.__plano.dzPlaced()")
    nmod = len([o for o in v.objs if o['t'].startswith('m-')])
    errsDz = []
    env = {}
    for it in pl:
        d = api("id=>window.__plano.dzOf(id)", it['id'])
        if d is None or d['errs']:
            errsDz.append((it['lab'], d and d['errs']))
        else:
            env[it['id']] = d
    ok('B4 todos los módulos arman su despiece sin errores (%d)' % nmod, len(pl) == nmod and not errsDz and nmod >= 12, (len(pl), nmod, errsDz[:2]))

    def envOf(t, n=0):
        o = v.of(t)[n]
        return env[o['id']]['env'], o
    sink, osink = envOf('m-gabinete_fregadero')
    cajon, _ = envOf('m-gabinete_cajones')
    mesa, omesa = envOf('m-mesa_comedor')
    cama, ocama = envOf('m-cama_base')
    clo, oclo = envOf('m-closet_combinado')
    aer, _ = envOf('m-aereo_campana')
    ok('B5 las medidas del despiece son las del JSON (fregadero 800, cajones 600, mesa 1600×900, cama 1400×1900, closet 2000×600×2400, aéreo alto 700)',
       sink['an'] == 800 and cajon['an'] == 600 and (mesa['an'], mesa['fo']) == (1600, 900) and (cama['an'], cama['fo']) == (1400, 1900)
       and abs(clo['an'] - 2000) <= 5 and abs(clo['fo'] - 600) <= 5 and clo['al'] == 2400 and aer['al'] == 700, (sink, mesa, cama, clo, aer))
    ok('B6 la melamina del jaladero: gris humo en los gabinetes, blanca en el closet, tapa blanca de 25 mm en la mesa y respaldo de 3 mm',
       osink['mm']['mel'] == 'mel-gris-humo' and osink['mm']['mdf'] == 'res-fibra-3' and oclo['mm']['mel'] == 'mel-blanca-alianza'
       and omesa['mm']['tab'] == 'mel-blanca-25' and omesa['pv']['et'] == '25' and omesa['mm']['mad'] == 'mel-nativa', (osink.get('mm'), omesa.get('mm'), omesa.get('pv')))
    # la espalda de cada mueble queda en la cara de la pared: sur (rot 180) con el mismo y, este (rot 90) a 3.15 m una de otra
    ok('B7 fregadero y closet (espalda al sur) tienen la espalda a la misma altura',
       abs((osink['y'] + osink['h'] / 2) - (oclo['y'] + oclo['h'] / 2)) < 0.3 and osink.get('rot') == 180 and oclo.get('rot') == 180)
    tv = v.of('m-mueble_tv_puertas')[0]; cab = v.of('m-cabecera')[0]; ns = v.of('m-mesa_noche')
    ok('B8 el mueble de TV (pared este de la Sala) y la cabecera (pared este del Cuarto) giran 90 y están a 3.15 m de espalda a espalda',
       tv.get('rot') == 90 and cab.get('rot') == 90 and abs(((cab['x'] + cab['h'] / 2) - (tv['x'] + tv['h'] / 2)) / v.ppm - 3.15) < TOL, (tv.get('rot'), cab.get('rot')))
    ok('B9 las dos mesas de noche quedan a los lados de la cama, pegadas a la pared',
       len(ns) == 2 and abs((ns[0]['y'] + ns[1]['y']) / 2 - ocama['y']) < 0.3 and abs((ns[0]['x'] + ns[0]['h'] / 2) - (cab['x'] + cab['h'] / 2)) < 0.3 and ns[0]['y'] != ns[1]['y'])
    # (las dos luces del ejemplo, en (2, 1.75) y (5.65, 1.75) del JSON, son la regla: v.m cuenta desde la primera; la estufa está en (2.7, 3.2) del JSON)
    ok('B10 la estufa va simple (sin despiece) en el hueco entre los gabinetes', len(v.of('est')) == 1 and abs(v.m(v.of('est')[0])[0] - (2.7 - 2)) < TOL and abs(v.m(v.of('est')[0])[1] - (3.2 - 1.75)) < TOL, v.m(v.of('est')[0]))
    S0 = P
    luz1 = [s for s in S0['syms'] if s['t'] == 'luz'][0]
    swSala = sorted([s for s in S0['syms'] if s['t'] == 'sw'], key=lambda s: s['x'])[:1]      # el de la Sala (1.5, 3.5) es el de más a la izquierda; el otro está en el Cuarto
    gf = [s for s in S0['syms'] if s['t'] == 'gfci'][0]
    tab = [s for s in S0['syms'] if s['t'] == 'tab'][0]
    lk = S0.get('links') or {}
    ok('B11 el interruptor de la Sala (1.5, 3.5) prende la luz «l1» (enlace a mano) y los datos extra pasan (gfci a 1.1 m, tablero 0.4 × 0.6)',
       len(swSala) == 1 and lk == {swSala[0]['id']: [luz1['id']]} and gf.get('ah') == 1.1 and tab.get('tw') == 0.4 and tab.get('th') == 0.6, (lk, gf.get('ah'), tab.get('tw'), tab.get('th')))
    ok('B12 las dos tuberías (agua fría de 1/2 y drenaje de 2) quedan en el plano', [(t['k'], t['d']) for t in P['pipes']] == [('af', 0.5), ('ds', 2)], P.get('pipes'))
    B = api("window.__plano.bom()")
    R = api("window.__plano.rec()")
    ok('B13 la Lista y el Recorrido siguen funcionando con el ejemplo nuevo', B['c']['t120'] == 3 and B['c']['luz'] == 2 and B['c']['sw'] == 2 and B['c']['tab'] == 1 and R['ok'] and R['sinSw'] == [], (B['c'], R.get('ok'), R.get('sinSw')))
    e.shot('facil_mod_ejemplo')

    # ======================================================================================== C) módulos sueltos y filas
    # 1) los cuatro lados de la espalda: giro y medidas
    def uno(atras, **k):
        d = dict(modulo='gabinete_bajo', x=2, y=2, ancho=0.8, fondo=0.5, atras=atras)
        d.update(k)
        return V(fac(casa([d])))
    res = {a: V(fac(casa([dict(modulo='gabinete_bajo', x=2, y=2, ancho=0.8, fondo=0.5, atras=a)]))) for a in ['arriba', 'derecha', 'abajo', 'izquierda']}
    giros = {a: (res[a].of('m-gabinete_bajo')[0].get('rot', 0)) % 360 for a in res}
    ok('C1 «atras» arriba / derecha / abajo / izquierda gira el mueble 0 / 90 / 180 / 270', giros == {'arriba': 0, 'derecha': 90, 'abajo': 180, 'izquierda': 270}, giros)
    ok('C2 ancho y fondo van igual en los cuatro (el frente no cambia de largo al girar)', all(res[a].near(res[a].of('m-gabinete_bajo')[0], 2, 2, 0.8, 0.5) for a in res))
    # 2) caja con espalda a la derecha: x de 3.5 a 4 y y de 1 a 1.9
    c = V(fac(casa([dict(modulo='gabinete_bajo', caja=[3.5, 1, 4, 1.9], atras='derecha')])))
    ok('C3 «caja» + «atras»: el frente toma la medida de y y el fondo la de x', c.near(c.of('m-gabinete_bajo')[0], 3.75, 1.45, 0.9, 0.5, 90), c.m(c.of('m-gabinete_bajo')[0]))
    # 3) fila a lo largo de la pared de arriba (de izquierda a derecha), con 3 módulos de ancho distinto
    f = V(fac(casa([dict(fila=['gabinete_bajo', dict(modulo='gabinete_fregadero', ancho=0.8), dict(modulo='gabinete_cajones', ancho=0.5)], cuarto='Sala', pared='arriba', desde=0.5)])))
    o = f.objs
    ok('C4 fila en la pared de arriba: uno tras otro desde 0.5 m, la espalda en la pared (y = fondo/2) y sin giro',
       f.near(o[0], 0.8, 0.29, 0.6, 0.58, 0) and f.near(o[1], 1.5, 0.29, 0.8, 0.58, 0) and f.near(o[2], 2.15, 0.29, 0.5, 0.58, 0), [f.m(x) for x in o])
    # 4) la pared de abajo gira 180; la de la derecha 90 y mide desde arriba; la de la izquierda 270
    fb = V(fac(casa([dict(fila=['gabinete_bajo'], cuarto='Sala', pared='abajo', desde=1)])))
    fd = V(fac(casa([dict(fila=['gabinete_bajo', 'gabinete_bajo'], cuarto='Sala', pared='derecha', desde=0.4)])))
    fi = V(fac(casa([dict(fila=['gabinete_bajo'], cuarto='Sala', pared='izquierda', desde=0.4)])))
    ok('C5 pared de abajo: giro 180 y la espalda en y = 3.5', fb.near(fb.objs[0], 1.3, 3.5 - 0.29, 0.6, 0.58, 180), fb.m(fb.objs[0]))
    ok('C6 pared de la derecha: giro 90, la espalda en x = 4 y los módulos bajan desde 0.4', fd.near(fd.objs[0], 4 - 0.29, 0.7, 0.6, 0.58, 90) and fd.near(fd.objs[1], 4 - 0.29, 1.3, 0.6, 0.58, 90), [fd.m(x) for x in fd.objs])
    ok('C7 pared de la izquierda: giro 270 y la espalda en x = 0', fi.near(fi.objs[0], 0.29, 0.7, 0.6, 0.58, 270), fi.m(fi.objs[0]))
    # 5) «hacia» al revés (empieza por la otra esquina), «centro» y «hueco»
    fh = V(fac(casa([dict(fila=['gabinete_bajo', 'gabinete_cajones'], cuarto='Sala', pared='arriba', hacia='izquierda')])))
    ok('C8 «hacia»: «izquierda» empieza por la esquina de la derecha (x = 4) y sigue hacia la izquierda', fh.near(fh.objs[0], 3.7, 0.29, 0.6, 0.58, 0) and fh.near(fh.objs[1], 3.1, 0.29, 0.6, 0.58, 0), [fh.m(x) for x in fh.objs])
    fc = V(fac(casa([dict(fila=['gabinete_bajo', dict(hueco=1.4), 'gabinete_bajo'], cuarto='Sala', pared='arriba', desde='centro')])))
    ok('C9 «centro» deja la fila (0.6 + 1.4 + 0.6 = 2.6 m) centrada en la pared de 4 m', fc.near(fc.objs[0], 0.7 + 0.3, 0.29) and fc.near(fc.objs[1], 0.7 + 2.0 + 0.3, 0.29), [fc.m(x) for x in fc.objs])
    fn = V(fac(casa([dict(fila=['gabinete_bajo', 0.5, 'gabinete_bajo'], cuarto='Sala', pared='arriba')])))
    ok('C10 un número solo en la fila es un hueco; sin «desde» empieza en la esquina', fn.near(fn.objs[0], 0.3, 0.29) and fn.near(fn.objs[1], 0.6 + 0.5 + 0.3, 0.29), [fn.m(x) for x in fn.objs])
    # 6) una fila con punto y espalda (cuarto que no es rectángulo)
    fa = V(fac(casa([dict(fila=['gabinete_bajo', 'gabinete_bajo'], desde=[1, 2], atras='abajo')])))
    ok('C11 «desde»:[x,y] + «atras»: empieza en ese punto de la pared, hacia la derecha, y mira hacia arriba (espalda abajo)',
       fa.near(fa.objs[0], 1.3, 2 - 0.29, 0.6, 0.58, 180) and fa.near(fa.objs[1], 1.9, 2 - 0.29, 0.6, 0.58, 180), [fa.m(x) for x in fa.objs])
    fa2 = V(fac(casa([dict(fila=['gabinete_bajo'], desde=[3.9, 1], atras='derecha')])))
    ok('C12 con la espalda a la derecha la fila baja (hacia abajo) desde el punto', fa2.near(fa2.objs[0], 3.9 - 0.29, 1.3, 0.6, 0.58, 90), fa2.m(fa2.objs[0]))
    # 7) el fondo de la fila, el alto y el rótulo
    fo = V(fac(casa([dict(fila=['aereo_abatible', dict(modulo='aereo_campana', nombre='Campana')], cuarto='Sala', pared='arriba', desde=0.5, fondo=0.33, alto=0.7)])))
    ok('C13 «fondo» y «alto» de la fila valen para todos; el rótulo es el del módulo',
       all(abs(fo.m(x)[3] - 0.33) < TOL and x.get('ht') == 0.7 for x in fo.objs) and fo.objs[1].get('n') == 'Campana', [(x.get('ht'), x.get('n')) for x in fo.objs])

    # 8) avisos claros
    def avs(muebles, **k):
        return fac(casa(muebles, **k))['avisos']
    a1 = avs([dict(fila=['gabinete_bajo'] * 7, cuarto='Sala', pared='arriba', desde=0.5)])
    ok('C14 una fila que se pasa de la pared avisa cuánto', any('se pasa' in x and 'Sala' in x for x in a1), a1)
    a2 = avs([dict(fila=['gabinete_bajo'], cuarto='Nada', pared='arriba')])
    ok('C15 un cuarto que no existe: avisa y salta la fila', any('cuarto' in x and 'salté' in x for x in a2) and not V(fac(casa([dict(fila=['gabinete_bajo'], cuarto='Nada', pared='arriba')]))).of('m-gabinete_bajo'), a2)
    a3 = avs([dict(fila=['gabinete_bajo'], cuarto='Sala', pared='arriba', hacia='abajo')])
    ok('C16 «hacia» que cruza la pared se ignora con aviso (queda la fila a la derecha)', any('hacia' in x and 'a lo largo' in x for x in a3) and len(V(fac(casa([dict(fila=['gabinete_bajo'], cuarto='Sala', pared='arriba', hacia='abajo')]))).objs) == 1, a3)
    a4 = avs([dict(fila=['gabinete_bajo', 'gabinete_inventado', dict(modulo='cajonera_cocina')], cuarto='Sala', pared='arriba')])
    ok('C17 un módulo que no existe en la fila: avisa con parecidos y sigue con los demás', len([x for x in a4 if 'no existe' in x]) == 2 and any('Parecidos' in x and 'gabinete' in x for x in a4), a4)
    a5 = avs([dict(fila='gabinete_bajo', cuarto='Sala', pared='arriba'), dict(fila=[], cuarto='Sala', pared='arriba'), dict(fila=[{'hueco': -1}, 5], cuarto='Sala', pared='arriba')])
    ok('C18 una fila mal armada (sin lista, vacía, hueco malo) avisa de cada una', len([x for x in a5 if 'fila' in x or 'hueco' in x]) >= 3, a5)
    a6 = avs([dict(fila=['gabinete_bajo'])])
    ok('C19 una fila sin «cuarto» ni «desde» dice qué le falta', any('desde' in x and 'atras' in x for x in a6), a6)

    # 9) muebles en L: hacia qué lado sale el brazo corto
    def ele(atras, brazo, mod='bajo_esquinero_l'):
        r2 = fac(casa([dict(modulo=mod, x=2, y=2, atras=atras, brazo=brazo)]))
        o2 = plan(r2)['objs'][0]
        return o2.get('fl', 0), r2['avisos']
    ok('C20 L con la espalda arriba: brazo a la derecha (fl 0) o a la izquierda (fl 1)', ele('arriba', 'derecha')[0] == 0 and ele('arriba', 'izquierda')[0] == 1)
    ok('C21 L con la espalda abajo: brazo a la derecha del plano es el de la izquierda de quien la mira (fl 1)', ele('abajo', 'derecha')[0] == 1 and ele('abajo', 'izquierda')[0] == 0)
    ok('C22 L con la espalda a la derecha: brazo abajo (fl 0) o arriba (fl 1); con la espalda a la izquierda al revés',
       ele('derecha', 'abajo')[0] == 0 and ele('derecha', 'arriba')[0] == 1 and ele('izquierda', 'arriba')[0] == 0 and ele('izquierda', 'abajo')[0] == 1)
    ok('C23 un brazo hacia la pared de atrás se ignora con aviso; también en un módulo que no es L',
       any('brazo' in x for x in ele('arriba', 'arriba')[1]) and ele('arriba', 'arriba')[0] == 0 and any('no es un módulo en L' in x for x in ele('arriba', 'derecha', 'gabinete_bajo')[1]))
    ok('C24 el brazo de una fila vale para sus módulos en L y no molesta a los demás',
       fac(casa([dict(fila=['bajo_esquinero_l', 'gabinete_bajo'], cuarto='Sala', pared='arriba', hacia='izquierda', brazo='derecha')]))['avisos'] == [])
    ok('C25 todos los módulos en L del texto se ponen sin avisos', all(fac(casa([dict(modulo=m, x=2, y=2, atras='arriba', brazo='derecha')]))['avisos'] == [] for m in ['bajo_esquinero_l', 'aereo_esquinero_l', 'escritorio_l', 'mesa_l', 'escritorio_l_cajonera']))

    # 10) cómo se nombra el módulo y lo que sigue siendo un mueble simple
    nombres = ['gabinete_bajo', 'Gabinete bajo', 'GABINETE-BAJO', 'm-gabinete_bajo', 'gabinete bajo']
    ok('C26 el módulo se pide por id, nombre, con mayúsculas, guiones o el prefijo m-', all(V(fac(casa([dict(modulo=n, x=2, y=2)]))).of('m-gabinete_bajo') for n in nombres))
    ok('C27 «t» con el id de un módulo también lo pone (y el nombre de un módulo como «mesa de noche»)',
       V(fac(casa([dict(t='gabinete_aereo', x=2, y=2)]))).of('m-gabinete_aereo') and V(fac(casa([dict(t='mesa de noche', x=2, y=2)]))).of('m-mesa_noche'))
    g = V(fac(casa([dict(t='mesa', x=1, y=1), dict(t='cama matrimonial', x=2, y=2), dict(t='refrigerador', x=3, y=1)])))
    ok('C28 los muebles simples de antes siguen igual (mesa, cama y refrigerador sin despiece)', sorted(o['t'] for o in g.objs) == ['cama', 'mesa', 'ref'] and 'defs' not in g.P, [o['t'] for o in g.objs])
    u = fac(casa([dict(modulo='cosa_rara', x=2, y=2, ancho=0.5, fondo=0.5)]))
    ok('C29 un módulo que no existe se pone como mueble simple con ese nombre y avisa', plan(u)['objs'][0]['t'] == 'mue' and plan(u)['objs'][0].get('n') == 'cosa_rara' and any('cosa_rara' in x and 'no existe' in x for x in u['avisos']), u['avisos'])
    # el plano ya trae módulos registrados: pedir uno por nombre sigue dando el módulo (no un mueble genérico m-…) y el diseño sale en el plano
    api("t=>window.__plano.load(t)", fac(casa([dict(modulo='gabinete_bajo', x=2, y=2)]))['plano'])
    s2 = fac(casa([dict(t='gabinete bajo', x=1, y=1), dict(modulo='cajonera', x=3, y=1)]))
    ok('C30 con módulos ya abiertos, «gabinete bajo» sigue siendo el módulo, y el plano lleva solo los diseños que usa', sorted(plan(s2).get('defs', {}).keys()) == ['m-cajonera', 'm-gabinete_bajo'], sorted(plan(s2).get('defs', {}).keys()))
    s3 = fac(casa([dict(modulo='cama_base', x=2, y=2)]))
    ok('C31 un machote nuevo no arrastra los diseños del anterior', sorted(plan(s3).get('defs', {}).keys()) == ['m-cama_base'], sorted(plan(s3).get('defs', {}).keys()))
    # el diseño de la biblioteca del aparato manda sobre el de fábrica
    api("()=>window.__plano.simTplEnsure('gabinete_bajo')")
    ok('C32 con el módulo ya en la biblioteca del aparato también se arma sin avisos', fac(casa([dict(modulo='gabinete_bajo', x=2, y=2)]))['avisos'] == [])

    # ======================================================================================== D) materiales y parámetros
    def mu(mod, **k):
        d = dict(modulo=mod, x=2, y=2)
        d.update(k)
        r2 = fac(casa([d]))
        return plan(r2)['objs'][0], r2['avisos']
    o, a = mu('gabinete_bajo', material='gris humo')
    ok('D1 «gris humo» es mel-gris-humo, con espesor de 16 mm y respaldo de fibra de 3 mm', o['mm'] == {'mel': 'mel-gris-humo', 'mdf': 'res-fibra-3'} and o['pv'] == {'e': '16', 'ef': '3'} and a == [], (o.get('mm'), o.get('pv'), a))
    o, a = mu('gabinete_bajo', material='negra 19')
    ok('D2 «negra 19» es mel-negra-19 y el espesor del mueble pasa a 19', o['mm']['mel'] == 'mel-negra-19' and o['pv']['e'] == '19' and a == [], (o.get('mm'), o.get('pv')))
    o, a = mu('gabinete_bajo', material='mel_blanca_alianza')
    ok('D3 el id con guion bajo también vale', o['mm']['mel'] == 'mel-blanca-alianza', o.get('mm'))
    o, a = mu('mesa_comedor', tapa='blanca', material='nativa')
    ok('D4 «tapa» elige un tablero de 25 mm (blanca → mel-blanca-25) y el cuerpo una melamina', o['mm']['tab'] == 'mel-blanca-25' and o['pv']['et'] == '25' and o['mm']['mad'] == 'mel-nativa' and a == [], (o.get('mm'), o.get('pv')))
    o, a = mu('gabinete_bajo', materiales={'mel': 'mel-wengue-19', 'mdf': 'res-wengue'})
    ok('D5 «materiales» elige uno por pieza del módulo (cuerpo wengue de 19 y respaldo de wengue)', o['mm'] == {'mel': 'mel-wengue-19', 'mdf': 'res-wengue'} and o['pv']['e'] == '19', (o.get('mm'), o.get('pv')))
    o, a = mu('gabinete_bajo', material='terciopelo azul')
    ok('D6 un material que no existe: aviso y queda el del diseño (solo el respaldo por defecto)', o['mm'] == {'mdf': 'res-fibra-3'} and any('terciopelo azul' in x and 'biblioteca' in x for x in a), (o.get('mm'), a))
    o, a = mu('gabinete_bajo', materiales={'tab': 'mel-blanca-25', 'mel': 'mel-negra-19'})
    ok('D7 una pieza que el módulo no tiene (tab en un gabinete) avisa con las que sí tiene y no estorba a las demás', any('«tab»' in x and 'mel' in x for x in a) and o['mm']['mel'] == 'mel-negra-19', (o.get('mm'), a))
    o, a = mu('gabinete_bajo', tapa='blanca')
    ok('D8 «tapa» en un módulo sin tapa avisa', 'tab' not in (o.get('mm') or {}) and any('tapa' in x for x in a), a)
    r5 = fac(casa([dict(fila=['gabinete_bajo', 'mesa_comedor'], cuarto='Sala', pared='arriba', tapa='blanca')]))
    ok('D9 en una fila, la tapa vale para los que la tienen y no avisa por los que no', r5['avisos'] == [] and [o['mm'].get('tab') for o in plan(r5)['objs']] == [None, 'mel-blanca-25'], (r5['avisos'], [o.get('mm') for o in plan(r5)['objs']]))
    r6 = fac(casa([dict(fila=['gabinete_bajo', dict(modulo='gabinete_cajones', material='negra 19')], cuarto='Sala', pared='arriba', material='nativa')]))
    ok('D10 el material de la fila se hereda y cada módulo lo puede cambiar', [o['mm']['mel'] for o in plan(r6)['objs']] == ['mel-nativa', 'mel-negra-19'], [o['mm'] for o in plan(r6)['objs']])
    o, a = mu('gabinete_bajo', parametros={'np': 3, 'zzz': 1, 'e': 18})
    ok('D11 «parametros» cambia lo que el módulo trae (np = 3 puertas, e = 18 mm) y avisa de lo que no existe', o['pv']['np'] == '3' and o['pv']['e'] == '18' and any('zzz' in x for x in a), (o.get('pv'), a))
    o, a = mu('gabinete_bajo', alto=0.9)
    o2, a2 = mu('gabinete_bajo', alto=9)
    ok('D12 «alto» fija el alto del mueble (0.9 m); uno imposible se ignora', o.get('ht') == 0.9 and 'ht' not in o2, (o.get('ht'), o2.get('ht')))
    # unidades: todo el JSON en cm
    rc = fac(casa([dict(fila=['gabinete_bajo', dict(modulo='gabinete_cajones', ancho=50), dict(hueco=10)], cuarto='Sala', pared='arriba', desde=20)],
                  extra=dict(unidad='cm', cuartos=[{'nombre': 'Sala', 'x': 0, 'y': 0, 'ancho': 400, 'largo': 350}], simbolos=[{'t': 'luz', 'x': 0, 'y': 0}, {'t': 'luz', 'x': 100, 'y': 100}])))
    vc = V(rc)
    vc.ppm = vc.ppm / 100.0   # cada «metro» del JSON es 1 cm
    ok('D13 con «unidad»:«cm», los anchos, huecos y «desde» van en cm', rc['avisos'] == [] and len(vc.objs) == 2 and abs(vc.m(vc.objs[0])[0] - 50) < 1.2 and abs(vc.m(vc.objs[1])[0] - 105) < 1.2, (rc['avisos'], [vc.m(x) for x in vc.objs]))

    # ======================================================================================== E) símbolos, tubería, terreno, acometida, niveles
    base = [{'t': 'sw', 'x': 1, 'y': 3.5, 'id': 'a', 'prende': ['l1', 'l2']}, {'t': 'sw2', 'x': 1.5, 'y': 3.5, 'id': 'b', 'prende': ['fantasma']}, {'t': 'luz', 'x': 2, 'y': 1.75, 'id': 'l1', 'altura': 2.6},
            {'t': 'luz', 'x': 3, 'y': 1.75, 'id': 'l2'}, {'t': 'luz', 'x': 3, 'y': 2.5, 'id': 'l3', 'prende': ['l1']}]
    rs = fac(casa([], simbolos=base))
    Ps = plan(rs)
    lz = {s.get('ah'): s['id'] for s in Ps['syms'] if s['t'] == 'luz' and s.get('r') == 13}
    sa = [s for s in Ps['syms'] if s['t'] == 'sw'][0]
    ok('E1 «altura» pasa a la luz (2.6 m) y «prende» del interruptor enlaza a mano sus luces', 2.6 in lz and Ps.get('links') and list(Ps['links'].keys()) == [sa['id']] and len(Ps['links'][sa['id']]) == 2, (Ps.get('links'), lz))
    ok('E2 un «prende» con un id que no existe, o en un símbolo que no es interruptor, avisa y no enlaza',
       any('fantasma' in x for x in rs['avisos']) and any('solo vale en un interruptor' in x and 'luz' in x for x in rs['avisos']), rs['avisos'])
    ra = fac(casa([], simbolos=[{'t': 'luz', 'x': 2, 'y': 2, 'altura': 9}, {'t': 'luz', 'x': 3, 'y': 2, 'altura': '1.2 m'}]))
    ok('E3 una altura fuera de 0 a 6 m se ignora con aviso; con unidad en texto se entiende', any('altura' in x for x in ra['avisos']) and (lambda ahs: ahs.count(1.2) == 1 and 9 not in ahs and len([a for a in ahs if a is not None]) == 1)([s.get('ah') for s in plan(ra)['syms'] if s['t'] == 'luz' and s.get('r') == 13]), ra['avisos'])
    rm = fac(casa([], simbolos=[{'t': 'mot3', 'x': 2, 'y': 2, 'hp': 5, 'fases': 3, 'voltaje': 230, 'convertidor': 'variador'}, {'t': 'mot1', 'x': 3, 'y': 2, 'hp': 2, 'fases': 7, 'voltaje': 480, 'convertidor': 'raro'},
                                  {'t': 'masa', 'x': 1, 'y': 2, 'potencia': '3', 'convertidor': 'estático'}]))
    ms = {s['t']: s for s in plan(rm)['syms'] if s['t'] in ('mot3', 'mot1', 'masa')}
    ok('E4 motores: hp, fases, voltaje y convertidor pasan (variador = vfd); lo que no vale se ignora', (ms['mot3'].get('mh'), ms['mot3'].get('mf'), ms['mot3'].get('mv'), ms['mot3'].get('mc')) == (5, 3, 230, 'vfd')
       and ms['mot1'].get('mh') == 2 and ms['mot1'].get('mv') in (None, 115, 230) and ms['mot1'].get('mc') is None and ms['masa'].get('mh') == 3 and ms['masa'].get('mc') == 'est', {k: {z: v2 for z, v2 in s.items() if z.startswith('m')} for k, s in ms.items()})
    rt = fac(casa([], simbolos=[{'t': 'tab', 'x': 0, 'y': 2.8, 'ancho': 0.5, 'alto': 0.7, 'fondo': 0.12}, {'t': 'tab', 'x': 0, 'y': 1, 'ancho': 9}]))
    tbs = [s for s in plan(rt)['syms'] if s['t'] == 'tab']
    ok('E5 tablero: ancho, alto y fondo en m; uno de 9 m se ignora', (tbs[0].get('tw'), tbs[0].get('th'), tbs[0].get('td')) == (0.5, 0.7, 0.12) and tbs[1].get('tw') is None, [(s.get('tw'), s.get('th'), s.get('td')) for s in tbs])
    # tubería
    tub = [{'tipo': 'agua fria', 'diametro': '3/4', 'de': [0.5, 0.5], 'a': [3, 0.5]}, {'tipo': 'Agua caliente', 'diametro': 0.6, 'de': [0.5, 0.7], 'a': [3, 0.7]},
           {'tipo': 'drenaje', 'diametro': 5, 'puntos': [[1, 1], [1, 3], [3, 3]]}, {'tipo': 'pluvial', 'de': [3.5, 0.2], 'a': [3.5, 3]}, {'tipo': 'ventilacion', 'diametro': '1 1/2', 'de': [2, 1], 'a': [2, 2]},
           {'tipo': 'gas', 'de': [1, 1], 'a': [2, 2]}, {'tipo': 'af', 'diametro': 1}, {'tipo': 'af', 'de': [0, 0], 'a': [50, 50]}, 'hola']
    rtu = fac(casa([], extra=dict(tuberias=tub)))
    pp = [(t['k'], t['d']) for t in plan(rtu).get('pipes', [])]
    ok('E6 tuberías: el tipo se entiende por nombre, el diámetro cae al más cercano de la lista (3/4, 0.6 → 1/2, 5 → 6) y «puntos» arma tramos', pp == [('af', 0.75), ('ac', 0.5), ('ds', 6), ('ds', 6), ('dp', 3), ('vt', 1.5)], pp)
    ok('E7 tuberías mal puestas (tipo que no existe, sin puntas, lejos del plano, texto) avisan una por una', len([x for x in rtu['avisos'] if 'tuberias' in x]) == 4, rtu['avisos'])
    rtn = fac(casa([dict(t='cisterna', x=2, y=7.5, ancho=2.5, largo=1.5), dict(t='fosa septica', x=2, y=30)]))
    ok('E8 las piezas de agua se piden por nombre corto; una cisterna a 4 m de la casa entra y una a 26 m se salta con aviso',
       [o['t'] for o in plan(rtn)['objs']] == ['h-cisterna'] and any('queda fuera del plano' in x for x in rtn['avisos']), (rtn['avisos'], [o['t'] for o in plan(rtn)['objs']]))
    # terreno y acometida
    sin = fac(casa([]))
    con = fac(casa([], extra=dict(terreno=[[-3, -3], [12, -3], [12, 8], [-3, 8]], acometida=35)))
    Pc = plan(con)
    ok('E9 «terreno» con sus esquinas queda en el plano (1 terreno de 4 puntos) y la hoja se agranda para que quepa', len(Pc.get('terr', [])) == 1 and len(Pc['terr'][0]['pts']) == 4 and Pc['terr'][0]['n'] == 'Terreno' and (Pc['ppm'] < plan(sin)['ppm'] or Pc.get('pw')), (Pc.get('terr'), Pc['ppm'], plan(sin)['ppm']))
    ok('E10 «acometida»: 35 m pasan a los ajustes del plano', Pc['par'].get('ad') == 35 and 'ad' not in plan(sin)['par'], Pc['par'].get('ad'))
    ck = fac(casa([], extra=dict(terreno={'nombre': 'Lote 7', 'puntos': [[-1, -1], [9, -1], [9, 5]]}, acometida={'distancia': '120 ft'})))
    ok('E11 el terreno también viene como {nombre, puntos}; la acometida como {distancia} con su unidad', plan(ck)['terr'][0]['n'] == 'Lote 7' and abs(plan(ck)['par']['ad'] - 36.58) < .01, (plan(ck).get('terr'), plan(ck)['par'].get('ad')))
    bad = fac(casa([], extra=dict(terreno=[[0, 0], [1, 1]], acometida='lejos')))
    ok('E12 terreno con menos de 3 esquinas y acometida que no es un largo avisan y se saltan', any('terreno' in x and 'salté' in x for x in bad['avisos']) and any('acometida' in x for x in bad['avisos']) and 'terr' not in plan(bad) and 'ad' not in plan(bad)['par'], bad['avisos'])
    # varios niveles: los módulos, las tuberías y el terreno van por nivel y los diseños en el plano
    niv = {'unidad': 'm', 'medidas': 'interiores', 'grueso': 0.15, 'acometida': 20, 'niveles': [
        {'nombre': 'Planta baja', 'cuartos': [{'nombre': 'Cocina', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3.5}], 'muebles': [dict(fila=['gabinete_bajo', 'gabinete_fregadero'], cuarto='Cocina', pared='arriba', desde=0.2, material='gris humo')],
         'tuberias': [{'tipo': 'af', 'de': [0.5, 0.2], 'a': [2, 0.2]}], 'simbolos': RUL},
        {'nombre': 'Planta alta', 'cuartos': [{'nombre': 'Cuarto', 'x': 0, 'y': 0, 'ancho': 4, 'largo': 3.5}],
         'muebles': [dict(modulo='cama_base', x=2, y=1.75, ancho=1.4, fondo=1.9, atras='arriba'), dict(fila=['closet_combinado'], cuarto='Cuarto', pared='abajo', desde='centro')],
         'terreno': [[-1, -1], [5, -1], [5, 4.5], [-1, 4.5]], 'simbolos': RUL}]}
    rn = fac(niv)
    Pn = plan(rn)
    h0, h1 = Pn['hojas'][0], Pn['hojas'][1]
    nB = [o['t'] for o in Pn['objs']]
    nA = [o['t'] for o in h1['objs']]
    ok('E13 dos niveles: cada uno lleva sus módulos, sus tubos y su terreno, y los diseños de los dos están en el plano',
       nB == ['m-gabinete_bajo', 'm-gabinete_fregadero'] and sorted(nA) == ['m-cama_base', 'm-closet_combinado'] and len(Pn.get('pipes', [])) == 1 and not h1.get('pipes') and len(h1.get('terr', [])) == 1 and not Pn.get('terr')
       and sorted(Pn['defs'].keys()) == ['m-cama_base', 'm-closet_combinado', 'm-gabinete_bajo', 'm-gabinete_fregadero'] and Pn['par'].get('ad') == 20 and '4 con despiece' in rn['resumen'] and '2 niveles' in rn['resumen'], (nB, nA, rn['resumen'], rn['avisos']))
    api("t=>window.__plano.load(t)", rn['plano']); pg.wait_for_timeout(300)
    pl2 = api("window.__plano.dzAll()")
    ok('E14 los módulos de los dos niveles arman su despiece (4, dos por hoja)', len(pl2) == 4 and all(x['errs'] == [] and x['pieces'] > 0 for x in pl2) and len(set(x['sheet'] for x in pl2)) == 2, [(x['lab'], x['sheet'], x['errs']) for x in pl2])

    # ======================================================================================== F) el plano abre completo en un aparato nuevo
    pg2 = e.pg.context.new_page()
    pg2.goto(URL); pg2.wait_for_timeout(900)
    pg2.evaluate("t=>window.__plano.load(t)", r['plano']); pg2.wait_for_timeout(400)
    pl3 = pg2.evaluate("window.__plano.dzAll()")
    ok('F1 el ejemplo abre en una página limpia (sin esos módulos en su biblioteca) con todos sus despieces', len(pl3) == nmod and all(x['errs'] == [] and x['pieces'] > 0 for x in pl3), (len(pl3), nmod, [x for x in pl3 if x['errs']][:2]))
    pg2.close()

    # ======================================================================================== G) la pantalla
    pg.bring_to_front()
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    pg.click('#menu button:has-text("Machote con IA")'); pg.wait_for_timeout(200)
    pg.click('#dlg button:has-text("Probar con el ejemplo")'); pg.wait_for_timeout(100)
    pg.click('#dlg button:has-text("Abrir plano")'); pg.wait_for_timeout(600)
    ok('G1 «Probar con el ejemplo» abre el plano con muebles de despiece y lo dice', 'Machote abierto: 7 paredes' in pg.inner_text('#toast') and 'con despiece' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('G2 el plano abierto trae los muebles y sus diseños', len(e.S().get('objs', [])) == len(v.objs) and len(e.S().get('defs', {})) == len(usados), (len(e.S().get('objs', [])), len(e.S().get('defs', {}))))
    e.shot('facil_mod_abierto')
    ok('G3 sin errores de página', not errs, errs[:3])
    e.close()
