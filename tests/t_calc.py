import sys, json, os, re, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, tol=1e-6): return abs(a - b) <= tol

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']

with sync_playwright() as p:
    e = Ed(p, mobile=True).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl):
        api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(250)
    def calc(): return api("window.__plano.calc()")
    def va_en_pagina():
        pg.click('#tabList'); pg.wait_for_timeout(200); pg.click('#segCar'); pg.wait_for_timeout(250)
    def vuelve_plano():
        pg.click('#tabPlan'); pg.wait_for_timeout(150)

    # ---- 1) Casa 2: cifras
    load(json.loads(json.dumps(plan)))
    C = calc()
    ok('hay cálculo con tablero', C['ok'] and len(C['circuits']) == 6, len(C['circuits']))
    ok('C1 luces: 8 luces + 1 aplique a 25 VA = 225 VA', C['circuits'][0]['va'] == 225, C['circuits'][0]['va'])
    ok('los 5 de tomas suman 19 tomas a 180 VA', sum(c['va'] for c in C['circuits'][1:]) == 19 * 180, sum(c['va'] for c in C['circuits'][1:]))
    ok('carga total 3645 VA', C['va'] == 3645, C['va'])
    ok('fases suman la carga y se reparten', near(C['A'] + C['B'], 3645) and abs(C['A'] - C['B']) / max(C['A'], C['B']) < .2, (C['A'], C['B']))
    ok('todo bien', C['malos'] == 0 and all(c['st'] == 'bien' for c in C['circuits']), [c['st'] for c in C['circuits']])
    ok('120 V las pastillas de 1 polo y corriente = VA / 120', all(c['v'] == 120 and near(c['I'], c['va'] / 120) for c in C['circuits']))
    ok('el tubo de todos es de ½"', all(c['dia'] == '½"' for c in C['circuits']), [c['dia'] for c in C['circuits']])
    ok('la acometida orientativa sale de la demanda', C['main'] == 30 and near(C['dem'], 3645), (C['main'], C['dem']))

    # ---- 2) pestaña
    va_en_pagina()
    ok('la pestaña Cargas está activa', pg.eval_on_selector('#segCar', "e=>e.classList.contains('on')") and not pg.eval_on_selector('#carPage', "e=>e.hidden"))
    ok('las otras páginas se esconden', pg.eval_on_selector('#listPage', "e=>e.hidden") and pg.eval_on_selector('#prPage', "e=>e.hidden") and pg.eval_on_selector('#measPage', "e=>e.hidden"))
    ok('6 tarjetas de circuito', len(pg.query_selector_all('#carPage .cc')) == 6, len(pg.query_selector_all('#carPage .cc')))
    t = pg.inner_text('#carPage')
    ok('resumen con carga y fases', 'Carga conectada: 3,645 VA' in t and 'Fases: A' in t and 'Pastilla principal orientativa: 30 A' in t, t[:300])
    ok('dice que todo está dentro de los límites', 'Todos los circuitos están dentro de los límites' in t)
    ok('potencias supuestas solo de lo que hay', len(pg.query_selector_all('#carPage .cvr input')) == 4, len(pg.query_selector_all('#carPage .cvr input')))
    ok('no se sale de la pantalla (390)', pg.evaluate("document.documentElement.scrollWidth") <= 392, pg.evaluate("document.documentElement.scrollWidth"))
    e.shot('calc_movil')
    # Editar abre el circuito y al cerrar vuelve a Cargas
    pg.click('#carPage .cc[data-n="2"] button:has-text("Editar")'); pg.wait_for_timeout(250)
    ok('«Editar» abre el circuito C2', 'Circuito C2' in pg.inner_text('#dlg') or 'Circuito de' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:60])
    pg.click('#dlg .acts button:has-text("Listo")'); pg.wait_for_timeout(250)
    ok('al cerrar sigue en Cargas', not pg.eval_on_selector('#carPage', "e=>e.hidden") and len(pg.query_selector_all('#carPage .cc')) == 6)

    # ---- 3) potencia supuesta: subir las luces la pasa de la pastilla
    inp = pg.query_selector('#carPage input[data-t="luz"]')
    inp.fill('400'); inp.press('Enter'); pg.wait_for_timeout(300)
    S = e.S()
    ok('guarda la potencia en el plano', S.get('cv') == {'luz': 400}, S.get('cv'))
    C = calc()
    ok('C1 pasa a 8 × 400 + 25 = 3225 VA y queda sobrecargado', C['circuits'][0]['va'] == 3225 and C['circuits'][0]['est'] == 'sobre' and C['circuits'][0]['st'] == 'sobrecargado', (C['circuits'][0]['va'], C['circuits'][0]['st']))
    t = pg.inner_text('#carPage')
    ok('la página lo avisa', '1 circuito para revisar' in t and 'SOBRECARGADO' in t.upper(), t[:200])
    ok('y da el consejo de repartir', 'Pasa piezas a otro circuito' in t)
    # volver al valor de fábrica
    pg.click('#carPage .cvr button:has-text("Volver a 25")'); pg.wait_for_timeout(300)
    ok('«Volver a 25» quita el cambio', e.S().get('cv') is None and calc()['circuits'][0]['va'] == 225, e.S().get('cv'))
    # al límite: continuo pasa del 80 % (8 × 180 + 25 = 1465 VA = 12.2 A de 15 A = 81 %)
    inp = pg.query_selector('#carPage input[data-t="luz"]'); inp.fill('140'); inp.press('Enter'); pg.wait_for_timeout(250)
    ok('con 140 VA queda en 1145 VA (63 %) y sigue bien', calc()['circuits'][0]['st'] == 'bien', calc()['circuits'][0]['st'])
    inp = pg.query_selector('#carPage input[data-t="luz"]'); inp.fill('180'); inp.press('Enter'); pg.wait_for_timeout(250)
    c1 = calc()['circuits'][0]
    ok('con 180 VA pasa el 80 % y dice «al límite»', c1['est'] == 'alto' and c1['st'] == 'al límite' and c1['lv'] == 1, (c1['est'], c1['st']))
    # una entrada mala se rechaza
    inp = pg.query_selector('#carPage input[data-t="luz"]'); inp.fill('abc'); inp.press('Enter'); pg.wait_for_timeout(250)
    ok('una potencia inválida se rechaza y se queda la anterior', e.S().get('cv') == {'luz': 180}, e.S().get('cv'))
    # deshacer
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('deshacer vuelve a 140', e.S().get('cv') == {'luz': 140}, e.S().get('cv'))
    inp = pg.query_selector('#carPage input[data-t="luz"]'); inp.fill('25'); inp.press('Enter'); pg.wait_for_timeout(250)
    ok('escribir el valor de fábrica no deja rastro', e.S().get('cv') is None, e.S().get('cv'))

    # ---- 4) caída de tensión comprobada a mano: un toma a 10 m
    base = json.loads(json.dumps(plan))
    ppm = base['ppm']
    tab0 = [s for s in base['syms'] if s['t'] == 'tab'][0]
    tomas = [s for s in base['syms'] if s['t'] == 't120']
    def armar(puntos, extra=None):
        pl = json.loads(json.dumps(base))
        tb = dict(tab0); tb['x'] = 100; tb['y'] = 100
        ss = [tb]
        for i, (mx, my) in enumerate(puntos):
            t = dict(tomas[i]); t['x'] = 100 + mx * ppm; t['y'] = 100 + my * ppm; ss.append(t)
        for q in (extra or []): ss.append(q)
        pl['syms'] = ss
        for k in ('links', 'cc', 'cq', 'cv'): pl.pop(k, None)
        pl['hojas'] = None if 'hojas' not in pl else pl['hojas']
        if pl.get('hojas') is None: pl.pop('hojas', None)
        return pl
    load(armar([(10, 0)]))
    C = calc(); c = C['circuits'][0]
    esperado = 2 * 6.5 / 1000 * (1.1 + 10 + 2.2) * 1.5
    ok('un toma a 10 m: caída = 2·R·L·I (13.3 m, 1.5 A, #12)', near(c['vd'], esperado, 1e-6) and near(c['L'], 13.3, 1e-6), (c['vd'], esperado, c['L']))
    ok('en porcentaje', near(c['vdp'], esperado / 120 * 100, 1e-6), c['vdp'])
    ok('llega a la caja T1', c['far'] == 'T1', c['far'])
    # dos tomas en fila: el primer tramo lleva la corriente de las dos
    load(armar([(10, 0), (20, 0)]))
    C = calc(); c = C['circuits'][0]
    esperado = 2 * 6.5 / 1000 * (1.1 * 3 + 10 * 3 + 10 * 1.5 + 2.2 * 1.5)
    ok('dos tomas en fila: cada tramo con la corriente de lo que queda más allá', near(c['vd'], esperado, 1e-6), (c['vd'], esperado))
    ok('la más lejana es la segunda', c['far'] == 'T2' and near(c['L'], 1.1 + 20 + 2.2, 1e-6), (c['far'], c['L']))
    # una toma muy lejos y muy cargada: pasa del 3 % y sugiere cable
    load(armar([(60, 0)]))
    api("window.__plano.setCv && 0")
    S = e.S(); S['cv'] = {'t120': 1800}; load(S)
    C = calc(); c = C['circuits'][0]
    ok('1800 VA a 60 m: la caída pasa del 3 %', c['vdp'] > 3 and c['st'] == 'mucha caída' and c['lv'] == 1, (round(c['vdp'], 2), c['st']))
    ok('sugiere el cable que sí aguanta', c['sug'] == '6' and any('baja a' in m for m in c['msgs']), (c['sug'], c['msgs']))
    # el cable más grueso baja la caída en proporción
    api("window.__plano.circSet(1,{cab:'6'})"); pg.wait_for_timeout(250)
    c = calc()['circuits'][0]
    ok('con #6 la caída baja a ~1.6/6.5 de lo que era', c['vdp'] < 3 and c['st'] == 'bien', (round(c['vdp'], 2), c['st']))
    ok('y el tubo de #6 con 3 conductores es de ¾"', c['dia'] == '¾"' and c['nc'] == 3, c['dia'])
    pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMat'); pg.wait_for_timeout(250)
    bom = pg.inner_text('#bom')
    ok('la lista de materiales trae tubo de ¾" aparte', 'Tubo conduit PVC ¾" x 3 m' in bom, bom[bom.find('Tubo'):bom.find('Tubo') + 200])
    ok('y ya no queda tubo de ½" (todo va en ¾")', 'Tubo conduit PVC ½" x 3 m' not in bom)
    vuelve_plano()

    # ---- 5) pastilla de 30 A con cable #12: cable corto
    load(json.loads(json.dumps(plan)))
    api("window.__plano.circSet(2,{brk:'30'})"); pg.wait_for_timeout(250)
    c = [q for q in calc()['circuits'] if q['fix']][0]   # al fijarlo a mano el circuito pasa al final de sus tomas
    ok('pastilla de 30 A con #12: «cable corto»', c['st'] == 'cable corto' and c['lv'] == 2 and any('pide cable #10' in m for m in c['msgs']), (c['st'], c['msgs']))
    va_en_pagina()
    ok('la tarjeta lo marca en rojo', 'lv2' in (pg.get_attribute('#carPage .cc[data-n="%d"]' % c['n'], 'class') or ''))
    vuelve_plano()

    # ---- 6) 240 V: aire acondicionado y estufa
    load(json.loads(json.dumps(plan)))
    S = e.S()
    tb = [s for s in S['syms'] if s['t'] == 'tab'][0]
    S['syms'] += [{'id': 'zac', 't': 'ac', 'x': tb['x'] + 5 * ppm, 'y': tb['y'] + 2 * ppm, 'r': 0}, {'id': 'zes', 't': 'est', 'x': tb['x'] - 3 * ppm, 'y': tb['y'] + 2 * ppm, 'r': 0}]
    load(S)
    C = calc()
    ac = [c for c in C['circuits'] if c['label'].startswith('Aire')][0]
    es = [c for c in C['circuits'] if c['label'].startswith('Estufa')][0]
    ok('aire: 2500 VA a 240 V = 10.4 A en 2 polos 30 A, fase A y B', ac['v'] == 240 and near(ac['I'], 2500 / 240) and ac['ph'] == 'A y B' and ac['st'] == 'bien', (ac['v'], ac['I'], ac['ph'], ac['st']))
    ok('estufa: 8000 VA a 240 V = 33.3 A en 2 polos 40 A (el 83 %) y sigue bien', es['v'] == 240 and near(es['I'], 8000 / 240) and es['st'] == 'bien', (es['I'], es['pct'], es['st']))
    ok('los de 2 polos cargan las dos fases por igual y las suman', C['A'] > 3000 and C['B'] > 3000 and near(C['A'] + C['B'], C['va']), (C['A'], C['B'], C['va']))
    ok('la acometida sube (más de 30 A)', C['main'] > 30 and C['dem'] > 3645, (C['main'], C['dem']))
    # el aire de 2 toneladas, dado que es lo que pide el usuario
    va_en_pagina()
    inp = pg.query_selector('#carPage input[data-t="ac"]'); inp.fill('3000'); inp.press('Enter'); pg.wait_for_timeout(250)
    ac = [c for c in calc()['circuits'] if c['label'].startswith('Aire')][0]
    ok('cambiar la potencia del aire recalcula', ac['va'] == 3000 and near(ac['I'], 12.5), (ac['va'], ac['I']))
    vuelve_plano()

    # ---- 7) PDF: la sección E
    load(json.loads(json.dumps(plan)))
    items = api("window.__plano.calcItems()")
    ok('el PDF lleva la sección E con 6 circuitos', items and items[0]['s'].startswith('E · Cargas') and len([i for i in items if i['t'] == 'car']) == 6, [i['t'] for i in items][:4])
    ok('cada circuito lleva nombre, números y caída', all(len(i['lines']) >= 3 and 'Caída' in i['lines'][2] for i in items if i['t'] == 'car'))
    ok('la hoja de la lista se dibuja', api("window.__plano.listHoja()") > 20)
    va_en_pagina()
    pg.click('#carPage .prpdf input'); pg.wait_for_timeout(250)
    ok('desmarcar «Poner estos cálculos en el PDF» los quita', e.S()['par']['cg'] == 0 and api("window.__plano.calcItems()") == [])
    pg.click('#carPage .prpdf input'); pg.wait_for_timeout(250)
    ok('y volver a marcar los trae', e.S()['par']['cg'] == 1 and len(api("window.__plano.calcItems()")) > 5)
    vuelve_plano()

    # ---- 8) sin tablero y limpieza de datos
    sin = json.loads(json.dumps(plan)); sin['syms'] = [s for s in sin['syms'] if s['t'] != 'tab']
    load(sin)
    ok('sin tablero no hay cálculo', not calc()['ok'] and api("window.__plano.calcItems()") == [])
    va_en_pagina()
    ok('la pestaña pide poner el tablero', 'Pon un tablero' in pg.inner_text('#carPage'), pg.inner_text('#carPage')[:150])
    vuelve_plano()
    mal = json.loads(json.dumps(plan)); mal['cv'] = {'luz': 'x', 'foo': 5, 't120': 9999999, 'apl': 30.4, 'ac': 2500, 'est': -3}
    load(mal)
    ok('los datos malos de «cv» se limpian y los de fábrica no se guardan', e.S().get('cv') == {'apl': 30}, e.S().get('cv'))
    mal['cv'] = 'basura'; load(mal)
    ok('«cv» que no es un objeto se descarta', 'cv' not in e.S(), e.S().get('cv'))
    ok('sin errores de consola', not e.errs, e.errs[:2])
    e.close()
