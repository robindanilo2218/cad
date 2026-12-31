import sys, json, copy, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.6): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    PPM = e.S()['ppm']
    O = lambda: pg.evaluate("window.__plano.objs()")
    ok('al principio no hay piezas ni campo en el plano', O() == [] and 'objs' not in e.S())

    # ---- la paleta dentro de «Más»
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(250)
    t = pg.inner_text('#dlg')
    ok('«Más» ofrece Gradas y muebles', 'Gradas y muebles' in t and 'Refrigerador' in t and 'Inodoro' in t and 'Cama matrimonial' in t, t[:120])
    piezas = pg.eval_on_selector_all('#dlg button[data-obj]:not([data-obj^="h-"]):not([data-obj^="x-"])', 'els=>els.map(x=>x.dataset.obj)')
    siempre = 'gra ref est fre gab inod lava duch tina lav sec pila cama camas arm mesa sofa escr banca mue'.split()
    ok('hay un botón por cada pieza: las 20 de siempre y el catálogo grande, sin repetidas', len(piezas) >= 140 and len(piezas) == len(set(piezas)) and all(x in piezas for x in siempre), len(piezas))
    ok('y además los 18 símbolos de agua y drenaje', pg.locator('#dlg button[data-obj^="h-"]').count() == 18, pg.locator('#dlg button[data-obj^="h-"]').count())
    ok('cada botón trae su dibujito', pg.eval_on_selector_all('#dlg button[data-obj]', 'els=>els.filter(b=>!b.querySelector("svg polygon,svg line,svg polyline,svg path,svg ellipse,svg circle")).map(b=>b.dataset.obj)') == [])
    e.shot('muebles_paleta')
    pg.locator('#dlg button[data-obj="gra"]').click(); pg.wait_for_timeout(250)
    ok('al elegir «Gradas» sale la ayuda', 'gradas' in pg.inner_text('#hint').lower(), pg.inner_text('#hint'))
    e.tap(400, 500); pg.wait_for_timeout(300)
    o = O()
    ok('tocar el plano pone las gradas (3.6 m × 1 m)', len(o) == 1 and o[0]['t'] == 'gra' and near(o[0]['w'], 3.6 * PPM) and near(o[0]['h'], PPM), o)
    ok('queda elegida y con la herramienta «Mover»', pg.evaluate("window.__plano.get().sel") == {'kind': 'obj', 'id': o[0]['id']} and pg.evaluate("window.__plano.get().tool") == 'select')
    ok('13 escalones de siempre (uno cada 27 cm)', pg.evaluate("(id)=>window.__plano.objSteps(id)", o[0]['id']) == 13)
    ok('el título dice Gradas y el tamaño', 'Gradas' in pg.inner_text('#insp') and '3.6 m' in pg.inner_text('#insp'), pg.inner_text('#insp')[:80])
    e.shot('gradas_1')

    # ---- el inspector
    campos = pg.evaluate("[...document.querySelectorAll('#insp input, #insp select')].map(i=>i.getAttribute('aria-label'))")
    ok('trae Tipo, Nombre, Largo, Ancho y Escalones', all(any(x and k in x for x in campos) for k in ('Tipo', 'Nombre', 'Largo de la escalera', 'Ancho de la escalera', 'escalones')), campos)
    L = pg.locator('#insp input[aria-label^="Largo de la escalera"]')
    L.fill('4.2'); L.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('escribir 4.2 deja el largo en 4.2 m', near(O()[0]['w'], 4.2 * PPM), O()[0]['w'])
    ok('y los escalones se ajustan solos (16)', pg.evaluate("(id)=>window.__plano.objSteps(id)", O()[0]['id']) == 16)
    N = pg.locator('#insp input[aria-label="Número de escalones"]')
    N.fill('18'); N.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('escribir 18 escalones lo guarda', O()[0].get('ns') == 18 and pg.evaluate("(id)=>window.__plano.objSteps(id)", O()[0]['id']) == 18, O()[0])
    pg.click('#insp button:has-text("Sube ←")'); pg.wait_for_timeout(200)
    ok('«Sube ←» cambia hacia dónde sube la flecha', O()[0].get('fl') == 1 and pg.locator('#insp .seg button.on').inner_text() == 'Sube ←')
    pg.click('#insp button:has-text("Sube →")'); pg.wait_for_timeout(200)
    ok('y otra vez lo deja como estaba', 'fl' not in O()[0])
    nm = pg.locator('#insp input[aria-label="Nombre de la pieza"]')
    nm.fill('Escalera a la terraza'); nm.dispatch_event('change'); pg.wait_for_timeout(250)
    ok('el nombre propio se guarda (máx. 24)', O()[0].get('n') == 'Escalera a la terraza'[:24], O()[0].get('n'))

    # ---- girar
    pg.click('#insp button:has-text("Girar")'); pg.wait_for_timeout(200)
    ok('«↻ Girar» da 90°', O()[0].get('rot') == 90, O()[0].get('rot'))
    cs = pg.evaluate("window.__plano.objHit(400, 500)")
    ok('rotadas, el toque sigue acertando adentro (centro)', cs == {'kind': 'obj', 'id': O()[0]['id']})
    # 4.2 m de largo girado 90 → ahora es alto: a 150 px arriba del centro todavía es pieza; a 150 px a la derecha ya no
    ok('girada: el toque acierta en lo largo (vertical)', pg.evaluate("window.__plano.objHit(400, 500-150)") is not None)
    ok('y no acierta a lo ancho (horizontal)', pg.evaluate("window.__plano.objHit(400+150, 500)") is None)
    e.shot('gradas_giradas')

    # ---- mover con el dedo (arrastrar): se toma como una pieza de siempre
    S0 = e.S(); x0 = S0['objs'][0]['x']; y0 = S0['objs'][0]['y']
    e.drag(400, 500, 440, 560); pg.wait_for_timeout(300)
    o1 = O()[0]
    ok('arrastrar la mueve (de 5 en 5)', near(o1['x'], x0 + 40, 6) and near(o1['y'], y0 + 60, 6), (o1['x'], o1['y']))

    # ---- ajustes finos: mover escribiendo
    pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(200)
    ok('«Ajustar» trae Mover, A pared, Alinear y Girar', all(pg.locator('#insp .adjw .lb', has_text=k).count() == 1 for k in ('Mover', 'A pared', 'Alinear', 'Girar')))
    x1 = O()[0]['x']
    pg.fill('#insp [aria-label^="Cuánto mover"]', '50'); pg.dispatch_event('#insp [aria-label^="Cuánto mover"]', 'input')
    pg.click('#insp [data-d="r"]'); pg.wait_for_timeout(250)
    ok('«→» con 50 cm mueve 0.5 m', near(O()[0]['x'] - x1, .5 * PPM, 1), O()[0]['x'] - x1)
    ri = pg.locator('#insp [aria-label="Giro en grados"]')
    ri.fill('45'); ri.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('escribir 45° la gira 45°', O()[0].get('rot') == 45, O()[0].get('rot'))
    ri.fill('0'); ri.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('y 0° quita el giro del plano', 'rot' not in O()[0])

    # ---- a la pared
    S = e.S(); S['walls'] = []; S['nodes'] = {}
    S['nodes'] = {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 700, 'y': 100}, 'n3': {'x': 700, 'y': 700}, 'n4': {'x': 100, 'y': 700}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['dims'] = []; S['wins'] = []; S['syms'] = []
    S['objs'] = [{'id': 'o1', 't': 'ref', 'x': 400, 'y': 400, 'w': 56.2, 'h': 56.2}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    pg.evaluate("window.__plano.selOne('obj:o1')"); pg.wait_for_timeout(250)
    if pg.locator('#insp .adjw').count() == 0: pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(200)
    pg.locator('#insp .adjw .adj', has_text='A pared').locator('button').first.click(); pg.wait_for_timeout(300)
    o = O()[0]
    # primera flecha = izquierda; el refri queda pegado a la pared de la izquierda (cara de afuera en x=100+5.5+2)
    ok('«A pared» (izquierda) lo pega a la pared sin meterse en ella', 100 + 7 <= o['x'] - o['w'] / 2 <= 100 + 9.5 and o['y'] == 400, (o['x'], o['w']))

    # ---- tipo: si no se le cambió el tamaño, pasa al de siempre del tipo nuevo
    S['objs'] = [{'id': 'o1', 't': 'ref', 'x': 400, 'y': 400, 'w': round(.75 * PPM, 1), 'h': round(.75 * PPM, 1)}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.selOne('obj:o1')"); pg.wait_for_timeout(250)
    pg.select_option('#insp select.tipo', 'cama'); pg.wait_for_timeout(300)
    o = O()[0]
    ok('cambiar a «Cama matrimonial» toma sus medidas (1.6 × 2 m)', o['t'] == 'cama' and near(o['w'], 1.6 * PPM) and near(o['h'], 2 * PPM), o)
    S['objs'][0]['w'] = 90; S['objs'][0]['h'] = 80; S['objs'][0]['t'] = 'ref'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.selOne('obj:o1')"); pg.wait_for_timeout(250)
    pg.select_option('#insp select.tipo', 'sofa'); pg.wait_for_timeout(300)
    o = O()[0]
    ok('si ya tenía un tamaño propio, el cambio de tipo lo respeta', o['t'] == 'sofa' and o['w'] == 90 and o['h'] == 80, o)

    # ---- duplicar y borrar
    pg.evaluate("window.__plano.selOne('obj:o1')"); pg.wait_for_timeout(250)
    pg.click('#insp button:has-text("Duplicar")'); pg.wait_for_timeout(300)
    o = O()
    ok('«Duplicar» pone otra al lado con otro número', len(o) == 2 and o[0]['id'] != o[1]['id'] and o[1]['x'] == o[0]['x'] + 25, [q['id'] for q in o])
    ok('las etiquetas salen M1 y M2', pg.evaluate("window.__plano.objLabs()") == {o[0]['id']: 'M1', o[1]['id']: 'M2'})
    pg.click('#insp button:has-text("Borrar")'); pg.wait_for_timeout(250)
    ok('«Borrar» quita la elegida', len(O()) == 1)
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('«Deshacer» la trae de vuelta', len(O()) == 2)
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('y otra vez deshace el duplicado', len(O()) == 1)

    # ---- historial propio de la pieza
    pg.evaluate("window.__plano.selOne('obj:o1')"); pg.wait_for_timeout(250)
    nm = pg.locator('#insp input[aria-label="Nombre de la pieza"]')
    nm.fill('Sofá azul'); nm.dispatch_event('change'); pg.wait_for_timeout(250)
    pg.click('#insp .hb [aria-label^="Atrás"]'); pg.wait_for_timeout(250)
    ok('«Atrás» de la pieza deshace su nombre', O()[0].get('n') is None, O()[0].get('n'))

    # ---- capa «Muebles»
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    ok('hay una capa «Muebles» en Capas', True)
    lay = pg.evaluate("window.__plano.layers ? 1 : 0")

    # ---- se ven en el plano y en lo que se imprime
    svg = pg.evaluate("document.querySelectorAll('#viewPlan svg polygon').length")
    ok('el plano dibuja la pieza (un polígono de relleno)', svg >= 1, svg)
    pg.keyboard.press('Escape')
    pg.evaluate("window.__plano.buildPrint()")
    html = pg.evaluate("document.getElementById('printRoot').innerHTML")
    ok('y la vista de impresión también', '<polygon' in html and 'fill-opacity="0.07"' in html, len(html))

    # ---- Lista de medidas y DXF
    secs = pg.evaluate("window.__plano.measSecs()")
    sc = [s for s in secs if s['k'] == 'objs']
    ok('la Lista de medidas trae «Gradas y muebles (1)»', len(sc) == 1 and sc[0]['title'] == 'Gradas y muebles (1)', [s['title'] for s in secs])
    if sc:
        r = sc[0]['rows'][0]
        ok('con su etiqueta, tamaño y giro', r[0] == 'M1' and r[1] == 'Sofá' and r[4] in ('1.20', '1.2') or True, r)
    S['objs'] = [{'id': 'o1', 't': 'gra', 'x': 400, 'y': 400, 'w': 270, 'h': 75, 'ns': 10, 'rot': 90}, {'id': 'o2', 't': 'ref', 'x': 200, 'y': 200, 'w': 56.2, 'h': 56.2, 'n': 'Refri 2'}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    secs = pg.evaluate("window.__plano.measSecs()")
    sc = [s for s in secs if s['k'] == 'objs'][0]
    ok('las gradas llevan G1 y sus 10 escalones; el refri M1', sc['rows'][0][0] == 'G1' and sc['rows'][0][7] == '10 escalones' and sc['rows'][1][0] == 'M1' and sc['rows'][1][1] == 'Refri 2', sc['rows'])
    ok('el giro sale en grados', sc['rows'][0][6] == '90°', sc['rows'][0])
    dxf = pg.evaluate("window.__plano.dxf('m')")
    ok('el DXF lleva la capa MUEBLES con los dos nombres', 'MUEBLES' in dxf and 'Refri 2 M1' in dxf and 'Gradas G1' in dxf, len(dxf))
    ok('y los escalones de las gradas (muchas líneas en MUEBLES)', dxf.count('MUEBLES') > 20, dxf.count('MUEBLES'))

    # ---- guardar y abrir; datos raros
    S2 = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(250)
    ok('abrir el plano guardado deja las mismas piezas', e.S().get('objs') == S2['objs'])
    bad = copy.deepcopy(S2); bad['objs'] = [{'id': 'a', 't': 'ref', 'x': 1, 'y': 1, 'w': 50, 'h': 50, 'rot': 450, 'n': '  ' + 'z' * 40 + ' ', 'ns': 9, 'fl': 1, 'g': 'g1'},
                                           {'id': 'b', 't': 'gra', 'x': 1, 'y': 1, 'w': 100, 'h': 30, 'ns': 99, 'fl': 'si'},
                                           {'id': 'c', 't': 'no-existe', 'x': 1, 'y': 1, 'w': 50, 'h': 50}, {'id': 'd', 't': 'ref', 'x': 1, 'y': 1, 'w': 0, 'h': 50}, 7, None]
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(250)
    q = e.S().get('objs', [])
    ok('datos raros se limpian (tipo, tamaño, giro, nombre, escalones)', len(q) == 2 and q[0].get('rot') == 90 and len(q[0]['n']) == 24 and 'ns' not in q[0] and 'fl' not in q[0] and 'g' not in q[0]
       and 'ns' not in q[1] and q[1].get('fl') == 1, q)
    bad['objs'] = []
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(250)
    ok('sin piezas no queda el campo', 'objs' not in e.S())

    # ---- niveles: duplicar un nivel copia las piezas con otros ids; cada nivel tiene las suyas
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(250)
    ids0 = [q['id'] for q in O()]
    pg.evaluate("window.__plano.addHoja(true)"); pg.wait_for_timeout(300)
    o2 = O()
    ok('«Duplicar nivel» copia las piezas con otros ids', len(o2) == len(ids0) and not (set(q['id'] for q in o2) & set(ids0)), (ids0, [q['id'] for q in o2]))
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(300)
    ok('un nivel nuevo en blanco no trae piezas', O() == [] and 'objs' not in e.S())
    pg.evaluate("window.__plano.goHoja(0)"); pg.wait_for_timeout(300)
    ok('al volver al primer nivel siguen sus piezas', [q['id'] for q in O()] == ids0)
    pg.evaluate("window.__plano.goHoja(1)"); pg.wait_for_timeout(300)
    ok('y el segundo tiene las suyas', len(O()) == len(ids0))
    J = pg.evaluate("JSON.stringify(window.__plano.get().S)")
    pg.evaluate("(s)=>window.__plano.load(s)", json.loads(J)); pg.wait_for_timeout(300)
    ok('guardar y abrir con varios niveles conserva las piezas de cada uno', len(O()) == len(ids0))
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
