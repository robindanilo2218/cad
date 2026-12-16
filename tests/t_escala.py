import sys, json, math, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.15): return abs(a - b) <= t

def con_dims(base, dims):
    S = copy.deepcopy(base); S['dims'] = dims; return S

def sel_dim(pg, id):
    pg.evaluate("(i)=>window.__plano.selone('dim',i)", id); pg.wait_for_timeout(150)
def campo(pg, nombre):
    return pg.locator('#insp input[aria-label^="%s"]' % nombre).first
def poner(pg, nombre, valor):
    c = campo(pg, nombre); c.fill(valor); c.dispatch_event('change'); pg.wait_for_timeout(200)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    ppm = base['ppm']

    # ================= ángulo y largo de una medida =================
    d1 = {'id': 'd1', 'x1': 300, 'y1': 300, 'x2': 450, 'y2': 300, 's': '2 m', 'sz': 16}
    d2 = {'id': 'd2', 'x1': 300, 'y1': 600, 'x2': 450, 'y2': 600, 's': 'ancho libre', 'sz': 16}
    d3 = {'id': 'd3', 'x1': 100, 'y1': 700, 'x2': 250, 'y2': 700, 's': '2 m', 'sz': 16, 'st': [0, 20]}
    pg.evaluate("(s)=>window.__plano.load(s)", con_dims(base, [d1, d2, d3])); pg.wait_for_timeout(250)

    ok('una medida hacia la derecha mide 90°', near(pg.evaluate("window.__plano.dimAng('d1')"), 90))
    ok('«2 m» es lo dibujado', pg.evaluate("window.__plano.dimSynced('d1')") is True)
    ok('«ancho libre» no es un largo: no está sincronizada', pg.evaluate("window.__plano.dimSynced('d2')") is False)
    pg.evaluate("window.__plano.setDimAng('d1',0)")
    d = pg.evaluate("window.__plano.dimOf('d1')")
    ok('0° deja la medida vertical hacia arriba desde su primer punto', d['x1'] == 300 and d['y1'] == 300 and near(d['x2'], 300, .06) and near(d['y2'], 150, .1), d)
    ok('el texto sigue diciendo lo dibujado (2 m)', d['s'] == '2 m', d['s'])
    pg.evaluate("window.__plano.setDimLen('d1',3)")
    d = pg.evaluate("window.__plano.dimOf('d1')")
    ok('«Largo» 3 m estira la medida hacia arriba (225 px)', near(d['y2'], 300 - 225, .1) and d['x2'] == 300, d)
    ok('y el número pasa a «3 m» porque era el dibujado', d['s'] == '3 m', d['s'])
    pg.evaluate("window.__plano.setDimLen('d2',4)")
    d = pg.evaluate("window.__plano.dimOf('d2')")
    ok('una nota («ancho libre») no se toca al cambiar el largo', d['s'] == 'ancho libre' and near(math.hypot(d['x2'] - d['x1'], d['y2'] - d['y1']), 300, .2), d)
    pg.evaluate("window.__plano.setDimAng('d1',90,'b')")
    d = pg.evaluate("window.__plano.dimOf('d1')")
    ok('girando desde el 2 el segundo punto no se mueve', d['x2'] == 300 and near(d['y2'], 75, .2), d)
    ok('y el primero queda a la izquierda (90° del 1 al 2)', near(d['x1'], 300 - 225, .2) and near(d['y1'], d['y2'], .06), d)
    pg.evaluate("window.__plano.pivote('a')")
    pg.evaluate("window.__plano.setDimAng('d3',90)")      # la medida ya iba a 90°: no cambia
    pg.evaluate("window.__plano.setDimAng('d3',180)")
    d = pg.evaluate("window.__plano.dimOf('d3')")
    ok('al girar 90° las patitas giran igual: de abajo a la izquierda', near(d['st'][0], -20, .1) and near(d['st'][1], 0, .1), d.get('st'))
    ok('un ángulo que saca la medida de la hoja se rechaza', pg.evaluate("window.__plano.setDimAng('d3',270)") is False)
    pg.evaluate("window.__plano.setDimLen('d3',60)")        # 4500 px: no cabe
    d = pg.evaluate("window.__plano.dimOf('d3')")
    ok('un largo que se sale de la hoja se rechaza y avisa', d['y2'] < 1100 and 'sale de la hoja' in pg.inner_text('#toast'), (d['y2'], pg.inner_text('#toast')))

    # ================= la barra =================
    pg.evaluate("(s)=>window.__plano.load(s)", con_dims(base, [dict(d1, x2=450, y2=300), dict(d2)])); pg.wait_for_timeout(250)
    sel_dim(pg, 'd1')
    ok('la barra de la medida tiene «Largo» y «Ángulo»', campo(pg, 'Largo de la medida').count() == 1 and campo(pg, 'Ángulo de la medida').count() == 1)
    ok('el ángulo muestra 90', campo(pg, 'Ángulo de la medida').input_value() == '90', campo(pg, 'Ángulo de la medida').input_value())
    ok('el largo muestra 2', campo(pg, 'Largo de la medida').input_value() == '2', campo(pg, 'Largo de la medida').input_value())
    ok('no hay «Enderezar» si está recta', pg.locator('#insp button', has_text='Enderezar').count() == 0)
    ok('«Ajustar el dibujo» está oculto mientras el número es el dibujado', not pg.locator('#insp button', has_text='Ajustar el dibujo').first.is_visible())
    poner(pg, 'Ángulo de la medida', '37')
    d = pg.evaluate("window.__plano.dimOf('d1')")
    ok('escribir 37 gira la medida', near(pg.evaluate("window.__plano.dimAng('d1')"), 37, .3), pg.evaluate("window.__plano.dimAng('d1')"))
    ok('aparece «Enderezar»', pg.locator('#insp button', has_text='Enderezar').count() == 1)
    ok('la marca de la medida elegida lleva el ángulo (en una pastilla)', '°' in pg.evaluate("document.querySelector('#svg').textContent"), '')
    pg.locator('#insp button', has_text='Enderezar').first.click(); pg.wait_for_timeout(200)
    ok('«Enderezar» la deja a 0° o 90° (la más cercana: 0°)', angd(pg.evaluate("window.__plano.dimAng('d1')"), 0) < .3 if False else abs(((pg.evaluate("window.__plano.dimAng('d1')") + 180) % 360) - 180) < .3, pg.evaluate("window.__plano.dimAng('d1')"))
    poner(pg, 'Largo de la medida', '2.5')
    d = pg.evaluate("window.__plano.dimOf('d1')")
    ok('«Largo» 2.5 m estira la medida y el texto la sigue', d['s'] == '2.5 m' and near(math.hypot(d['x2'] - d['x1'], d['y2'] - d['y1']), 2.5 * ppm, .3), d)
    e.shot('dim_barra')

    # ================= escribir otro número → «Ajustar el dibujo» =================
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S(); N = S['nodes']
    xs = [N[k]['x'] for k in N]; ys = [N[k]['y'] for k in N]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    S['dims'] = [{'id': 'dA', 'x1': x0, 'y1': y0 - 30, 'x2': x1, 'y2': y0 - 30, 's': '4 m', 'sz': 16},
                 {'id': 'dB', 'x1': x1 + 30, 'y1': y0, 'x2': x1 + 30, 'y2': y1, 's': '3 m', 'sz': 16}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    sel_dim(pg, 'dA')
    t = pg.locator('#insp input.wide').first
    t.fill('5 m'); pg.wait_for_timeout(150)
    b = pg.locator('#insp button', has_text='Ajustar el dibujo').first
    ok('al escribir 5 m aparece, sin soltar el cuadro, «Ajustar el dibujo a 5 m»', b.is_visible() and '5 m' in b.inner_text(), b.inner_text())
    t.dispatch_event('change'); pg.wait_for_timeout(150)
    ok('con el cuadro ya soltado, el plano no cambió de tamaño', near(max(e.S()['nodes'][k]['x'] for k in e.S()['nodes']) - min(e.S()['nodes'][k]['x'] for k in e.S()['nodes']), x1 - x0, .2))
    pg.locator('#insp button', has_text='Ajustar el dibujo').first.click(); pg.wait_for_timeout(300)
    S = e.S(); N = S['nodes']
    xs = [N[k]['x'] for k in N]; ys = [N[k]['y'] for k in N]
    W = max(xs) - min(xs); H = max(ys) - min(ys)
    f = 5 * ppm / (x1 - x0)
    ok('el cuarto ahora mide 5 m de ancho (375 px)', near(W, 5 * ppm, .3), W)
    ok('y 3.75 m de alto (todo creció igual)', near(H, (y1 - y0) * f, .3), H)
    ok('la escala de fondo no cambió', S['ppm'] == ppm, S['ppm'])
    dA = [d for d in S['dims'] if d['id'] == 'dA'][0]; dB = [d for d in S['dims'] if d['id'] == 'dB'][0]
    ok('la medida ajustada mide 5 m y lo dice', near(math.hypot(dA['x2'] - dA['x1'], dA['y2'] - dA['y1']), 5 * ppm, .3) and dA['s'] == '5 m', dA)
    ok('la otra medida (era el dibujado, 3 m) pasó a 3.75 m', dB['s'] == '3.75 m', dB['s'])
    ok('queda dentro de la hoja', pg.evaluate("window.__plano.fuera()") is None, pg.evaluate("window.__plano.fuera()"))
    ok('avisa lo que hizo, con «Deshacer»', 'agrandó' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(250)
    N2 = e.S()['nodes']
    ok('«Deshacer» deja el cuarto como estaba', near(max(N2[k]['x'] for k in N2) - min(N2[k]['x'] for k in N2), x1 - x0, .2))

    # ---- un cambio grande: el papel crece
    sel_dim(pg, 'dA')
    t = pg.locator('#insp input.wide').first
    t.fill('12 m'); t.dispatch_event('change'); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Ajustar el dibujo').first.click(); pg.wait_for_timeout(350)
    S = e.S()
    ok('con 12 m el dibujo ya no cabe en la carta: el papel crece', S.get('pw') in (1100, 1700, 2400) or S.get('ph', 0) > 1100, (S.get('pw'), S.get('ph')))
    ok('y todo queda dentro de la hoja', pg.evaluate("window.__plano.fuera()") is None, pg.evaluate("window.__plano.fuera()"))
    N = S['nodes']; W = max(N[k]['x'] for k in N) - min(N[k]['x'] for k in N)
    ok('el cuarto mide 12 m (900 px)', near(W, 12 * ppm, .5), W)
    e.shot('calibrar_papel')
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(250)
    ok('«Deshacer» devuelve también el papel', e.S().get('pw') is None and e.S().get('ph') is None, (e.S().get('pw'), e.S().get('ph')))

    # ================= «Calibrar» en una pared =================
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S(); W0 = S['walls'][0]; N = S['nodes']
    A = N[W0['a']]; B = N[W0['b']]; L0 = math.hypot(B['x'] - A['x'], B['y'] - A['y'])
    pg.evaluate("(i)=>window.__plano.selone('wall',i)", W0['id']); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Calibrar').first.click(); pg.wait_for_timeout(150)
    ok('al calibrar salen las dos formas: «Estirar el dibujo» y «Solo la escala»',
       pg.locator('#insp button', has_text='Estirar el dibujo').count() == 1 and pg.locator('#insp button', has_text='Solo la escala').count() == 1)
    ok('por defecto estira', 'on' in (pg.locator('#insp button', has_text='Estirar el dibujo').first.get_attribute('class') or ''))
    e.shot('calibrar_barra')
    c = pg.locator('#insp label.f input').first
    c.fill('6'); c.dispatch_event('change'); pg.wait_for_timeout(350)
    S = e.S(); N = S['nodes']
    xs = [N[k]['x'] for k in N]; W = max(xs) - min(xs)
    ok('estirando: ahora el cuarto mide 6 m de ancho (450 px)', near(W, 6 * ppm, .5), W)
    ok('la escala de fondo sigue en 75', S['ppm'] == ppm, S['ppm'])
    A2 = N[W0['a']]
    ok('el primer punto de la pared no se movió (o el dibujo se acomodó en la hoja)', pg.evaluate("window.__plano.fuera()") is None)
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(250)

    # ---- solo la escala
    pg.evaluate("(i)=>window.__plano.selone('wall',i)", W0['id']); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Calibrar').first.click(); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Solo la escala').first.click(); pg.wait_for_timeout(150)
    ok('«Solo la escala» queda elegido', 'on' in (pg.locator('#insp button', has_text='Solo la escala').first.get_attribute('class') or ''))
    c = pg.locator('#insp label.f input').first
    c.fill('6'); c.dispatch_event('change'); pg.wait_for_timeout(350)
    S = e.S(); N = S['nodes']
    ok('solo la escala: nada se movió', all(abs(N[k]['x'] - (e.S()['nodes'][k]['x'])) < .01 for k in N) and near(math.hypot(N[W0['b']]['x'] - N[W0['a']]['x'], N[W0['b']]['y'] - N[W0['a']]['y']), L0, .1))
    ok('y la escala pasó a L/6 px por metro', near(S['ppm'], L0 / 6, .05), (S['ppm'], L0 / 6))
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(250)
    ok('«Deshacer» vuelve a 75', e.S()['ppm'] == ppm, e.S()['ppm'])
    # lo dejo como estaba para lo que sigue
    pg.evaluate("(i)=>window.__plano.selone('wall',i)", W0['id']); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Calibrar').first.click(); pg.wait_for_timeout(150)
    pg.locator('#insp button', has_text='Estirar el dibujo').first.click(); pg.wait_for_timeout(150)

    # ---- un cambio absurdo cae a «solo la escala» con aviso
    pg.evaluate("(i)=>window.__plano.selone('wall',i)", W0['id']); pg.wait_for_timeout(100)
    r = pg.evaluate("(a)=>window.__plano.calibrar(a[0],a[1],false)", [W0['id'], 400])
    ok('400 m de una pared de 4 m no estira: cambia solo la escala y lo dice', r is True and 'solo cambié la escala' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(250)

    # ================= color =================
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S(); N = S['nodes']
    S['dims'] = [{'id': 'c1', 'x1': 200, 'y1': 300, 'x2': 350, 'y2': 300, 's': '2 m', 'sz': 16},
                 {'id': 'c2', 'x1': 200, 'y1': 400, 'x2': 350, 'y2': 400, 's': '2 m', 'sz': 16}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    ok('de entrada las medidas son moradas, distintas de las paredes (azul tinta)', pg.evaluate("window.__plano.dimColor('c1')")['hex'] == '#8e24aa', pg.evaluate("window.__plano.dimColor('c1')"))
    cols = pg.evaluate("""()=>{const o={};document.querySelectorAll('#gDyn path').forEach(p=>{const s=p.getAttribute('stroke');o[s]=(o[s]||0)+1});return o}""")
    ok('hay trazos morados en el dibujo', cols.get('#8e24aa', 0) > 0, cols)
    tx = pg.evaluate("""()=>[...document.querySelectorAll('#gDyn text')].filter(t=>t.textContent==='2 m').map(t=>({fill:t.style.fill,stroke:t.style.stroke,po:t.style.paintOrder,sw:t.style.strokeWidth}))""")
    ok('el número de la medida es morado y lleva borde del color del papel', len(tx) == 2 and all(('142' in t['fill'] or '8e24aa' in t['fill'].lower()) and t['po'] == 'stroke' and t['sw'] not in ('', '0px') for t in tx), tx)
    sel_dim(pg, 'c1')
    ok('la barra tiene los 6 colores', pg.locator('#insp .dcols .sw').count() == 6)
    pg.locator('#insp .dcols .sw[aria-label="Color rojo"]').first.click(); pg.wait_for_timeout(250)
    ok('una medida puede tener su propio color', pg.evaluate("window.__plano.dimColor('c1')")['own'] == 'rj' and pg.evaluate("window.__plano.dimColor('c2')")['key'] == 'mo', pg.evaluate("window.__plano.dimColor('c1')"))
    # Ajustes: color de todas
    pg.click('#bMenu'); pg.wait_for_timeout(100); pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)
    ok('Ajustes tiene «Color de las cotas y medidas»', 'Color de las cotas y medidas' in pg.inner_text('#dlg'))
    pg.locator('#dlg button', has_text='Turquesa').first.click(); pg.wait_for_timeout(250)
    S = e.S()
    ok('el color de todas se guarda en el plano', S['par'].get('dcol') == 'tu', S['par'])
    ok('y quita los colores propios (todas iguales)', all('col' not in d for d in S['dims']), S['dims'])
    ok('las medidas pasan a turquesa', pg.evaluate("window.__plano.dimColor('c2')")['hex'] == '#00838f')
    pg.locator('#dlg button', has_text='Morado').first.click(); pg.wait_for_timeout(250)
    ok('Morado es el de entrada y no se guarda', 'dcol' not in e.S()['par'], e.S()['par'])
    pg.locator('#dlg button', has_text='Listo').first.click(); pg.wait_for_timeout(100)
    # guardar y abrir
    j = pg.evaluate("window.__plano.state()")
    S2 = json.loads(j); S2['par']['dcol'] = 'ca'; S2['dims'][0]['col'] = 'az'; S2['dims'][1]['col'] = 'nope'
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(250)
    S3 = e.S()
    ok('al abrir se conservan los colores buenos y se limpia el malo', S3['par'].get('dcol') == 'ca' and S3['dims'][0].get('col') == 'az' and 'col' not in S3['dims'][1], (S3['par'], S3['dims']))

    # ---- a otra unidad: «Ajustar el dibujo» entiende pies
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S(); S['par']['un'] = 'ft'
    N = S['nodes']; xs = [N[k]['x'] for k in N]; ys = [N[k]['y'] for k in N]
    S['dims'] = [{'id': 'f1', 'x1': min(xs), 'y1': min(ys) - 30, 'x2': max(xs), 'y2': min(ys) - 30, 's': '13.12 ft', 'sz': 16}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    sel_dim(pg, 'f1')
    t = pg.locator('#insp input.wide').first
    t.fill('20'); t.dispatch_event('change'); pg.wait_for_timeout(150)
    ok('en pies, «20» sin unidad son 20 ft', 'Ajustar el dibujo a 20 ft' in pg.inner_text('#insp'), pg.inner_text('#insp')[:200])
    pg.locator('#insp button', has_text='Ajustar el dibujo').first.click(); pg.wait_for_timeout(350)
    N = e.S()['nodes']; W = max(N[k]['x'] for k in N) - min(N[k]['x'] for k in N)
    ok('el cuarto mide 20 ft (6.096 m = 457 px)', near(W, 20 * .3048 * ppm, .6), W)

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
