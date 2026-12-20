import sys, json, math, copy; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def near(a, b, t=0.15): return abs(a - b) <= t
def angdiff(a, b): return abs(((a - b + 540) % 360) - 180)

def plano(base, nodes, walls, wins=None):
    S = copy.deepcopy(base)
    S['nodes'] = nodes; S['walls'] = walls; S['wins'] = wins or []; S['syms'] = []; S['dims'] = []
    return S

def nodo(S, k): return S['nodes'][k]

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    L = 120.0
    # una pared del primer punto A=(300,400) al segundo B con 300° (hacia arriba y a la izquierda)
    r = math.radians(300)
    B0 = (300 + L * math.sin(r), 400 - L * math.cos(r))
    S1 = plano(base, {'n1': {'x': 300, 'y': 400}, 'n2': {'x': round(B0[0], 1), 'y': round(B0[1], 1)}, 'n3': {'x': 300, 'y': 520}, 'n4': {'x': 440, 'y': 400}},
               [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n1', 'b': 'n3'}, {'id': 'w3', 'a': 'n1', 'b': 'n4'}],
               [{'id': 'v1', 'w': 'w1', 'off': 40, 'len': 30}])
    pg.evaluate("(s)=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)

    a = pg.evaluate("window.__plano.angOf('w1')")
    ok('del 1.er punto al 2.º hay 300° (arriba a la izquierda, como brújula)', near(a, 300), a)
    ok('la pared w2 (hacia abajo) mide 180°', near(pg.evaluate("window.__plano.angOf('w2')"), 180))
    ok('la pared w3 (hacia la derecha) mide 90°', near(pg.evaluate("window.__plano.angOf('w3')"), 90))

    # ---- lo que dijo el usuario: de 300° a 0° queda vertical y el primer punto no se mueve
    ok('poner 0° funciona', pg.evaluate("window.__plano.setAng('w1',0)"))
    S = e.S(); A = nodo(S, 'n1'); B = nodo(S, 'n2')
    ok('el primer punto no se movió', A['x'] == 300 and A['y'] == 400, A)
    ok('queda totalmente vertical (hacia arriba)', abs(B['x'] - 300) < .06 and near(B['y'], 400 - L, .1), B)
    ok('conserva su largo', near(math.hypot(B['x'] - A['x'], B['y'] - A['y']), L, .2), B)
    ok('las ventanas se quedan donde estaban sobre la pared', S['wins'][0]['off'] == 40 and S['wins'][0]['len'] == 30, S['wins'])
    ok('las otras paredes del primer punto no se tocan', nodo(S, 'n3') == {'x': 300, 'y': 520} and nodo(S, 'n4') == {'x': 440, 'y': 400})

    # ---- los cuatro rumbos y uno en diagonal
    esperado = {90: (300 + L, 400), 180: (300, 400 + L), 270: (300 - L, 400), 0: (300, 400 - L),
                45: (300 + L * math.sin(math.radians(45)), 400 - L * math.cos(math.radians(45)))}
    for ang, (ex, ey) in esperado.items():
        pg.evaluate("(a)=>window.__plano.setAng('w1',a)", ang)
        B = nodo(e.S(), 'n2')
        ok('%d° deja la punta en (%.1f, %.1f)' % (ang, ex, ey), near(B['x'], ex, .1) and near(B['y'], ey, .1), B)
        ok('%d° se lee de vuelta' % ang, near(pg.evaluate("window.__plano.angOf('w1')"), ang, .1))

    # ---- el otro extremo como pivote
    pg.evaluate("window.__plano.setAng('w1',90)")           # B a la derecha de A
    B_antes = nodo(e.S(), 'n2')
    pg.evaluate("window.__plano.setAng('w1',0,'b')")        # ahora gira B quieto y se mueve A
    S = e.S(); A = nodo(S, 'n1'); B = nodo(S, 'n2')
    ok('con pivote en el 2.º punto, ese punto no se mueve', B == B_antes, (B, B_antes))
    ok('y la pared queda vertical hacia arriba (del 1.º al 2.º)', near(A['x'], B['x'], .06) and near(A['y'], B['y'] + L, .3), (A, B))
    ok('las paredes pegadas al 1.º punto lo siguen (comparten su nodo)', S['walls'][1]['a'] == 'n1' and S['walls'][2]['a'] == 'n1')
    pg.evaluate("window.__plano.setAng('w1',90,'a')")

    # ---- fuera de la hoja no se deja
    S2 = plano(base, {'n1': {'x': 300, 'y': 30}, 'n2': {'x': 400, 'y': 30}}, [{'id': 'w1', 'a': 'n1', 'b': 'n2'}])
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(200)
    okr = pg.evaluate("window.__plano.setAng('w1',0)")
    ok('si con ese ángulo se saldría de la hoja, no lo hace', okr is False and nodo(e.S(), 'n2') == {'x': 400, 'y': 30}, nodo(e.S(), 'n2'))
    ok('y avisa', 'sale de la hoja' in pg.inner_text('#toast'), pg.inner_text('#toast'))

    # ---- perpendicular a la vecina
    S3 = plano(base, {'n1': {'x': 300, 'y': 400}, 'n2': {'x': 400, 'y': 410}, 'n3': {'x': 300, 'y': 520}},
               [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n1', 'b': 'n3'}])
    pg.evaluate("(s)=>window.__plano.load(s)", S3); pg.wait_for_timeout(200)
    pp = pg.evaluate("window.__plano.angPerp('w1')")
    ok('perpendicular a la vecina (que va a 180°) es 90°', pp is not None and near(pp, 90, .1), pp)
    ok('w1 mide ~95.7° (a la derecha y un poco abajo)', near(pg.evaluate("window.__plano.angOf('w1')"), 95.7, .5), pg.evaluate("window.__plano.angOf('w1')"))
    S4 = plano(base, {'n1': {'x': 300, 'y': 400}, 'n2': {'x': 400, 'y': 400}}, [{'id': 'w1', 'a': 'n1', 'b': 'n2'}])
    pg.evaluate("(s)=>window.__plano.load(s)", S4); pg.wait_for_timeout(200)
    ok('sin vecinas no hay perpendicular', pg.evaluate("window.__plano.angPerp('w1')") is None)

    # ---- en pantalla: el campo «Ángulo (°)» junto a Largo y Calibrar
    S5 = plano(base, {'n1': {'x': 300, 'y': 400}, 'n2': {'x': round(B0[0], 1), 'y': round(B0[1], 1)}, 'n3': {'x': 300, 'y': 520}},
               [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n1', 'b': 'n3'}])
    pg.evaluate("(s)=>window.__plano.load(s)", S5); pg.wait_for_timeout(250)
    pg.evaluate("window.__plano.selone('wall','w1')"); pg.wait_for_timeout(200)
    labs = pg.evaluate("[...document.querySelectorAll('#insp label.f')].map(l=>l.textContent.replace(/\\s+/g,' ').trim())")
    ok('la barra trae «Largo (m)» y «Ángulo (°)»', any(l.startswith('Largo') for l in labs) and any(l.startswith('Ángulo') for l in labs), labs)
    orden = pg.evaluate("[...document.querySelectorAll('#insp > *')].map(x=>x.tagName+':'+(x.textContent||'').trim().slice(0,12))")
    iL = next(i for i, x in enumerate(orden) if x.startswith('LABEL:Largo'))
    iA = next(i for i, x in enumerate(orden) if x.startswith('LABEL:Ángulo'))
    iC = next(i for i, x in enumerate(orden) if 'Calibrar' in x)
    ok('el ángulo está entre el largo y «Calibrar»', iL < iA < iC, orden)
    campo = pg.locator('#insp input[aria-label^="Ángulo"]')
    ok('el campo muestra 300', campo.input_value() == '300', campo.input_value())
    ok('con 300° hay botón «Enderezar»', pg.locator('#insp > button', has_text='Enderezar').count() == 1)
    e.shot('angulo_300')
    pill = pg.evaluate("[...document.querySelectorAll('#gOv text')].map(t=>t.textContent)")
    ok('la etiqueta de la pared trae el largo y el ángulo', any('300°' in t and ' m' in t for t in pill), pill)
    ok('se marcan el primer punto (1) y el segundo (2)', '1' in pill and '2' in pill, pill)
    # escribir 0 (el ejemplo del usuario)
    campo.fill('0'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    S = e.S(); A = nodo(S, 'n1'); B = nodo(S, 'n2')
    ok('escribir 0 deja la pared vertical con el 1.º punto quieto', A == {'x': 300, 'y': 400} and abs(B['x'] - 300) < .06, (A, B))
    ok('el campo dice 0', pg.locator('#insp input[aria-label^="Ángulo"]').input_value() == '0')
    ok('derecha: ya no hay «Enderezar» (está recta)', pg.locator('#insp > button', has_text='Enderezar').count() == 0)
    # comas, grados y negativos
    campo = pg.locator('#insp input[aria-label^="Ángulo"]')
    campo.fill('87,5°'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('«87,5°» se entiende', near(pg.evaluate("window.__plano.angOf('w1')"), 87.5, .1), pg.evaluate("window.__plano.angOf('w1')"))
    ok('el campo muestra 87.5', pg.locator('#insp input[aria-label^="Ángulo"]').input_value() == '87.5', pg.locator('#insp input[aria-label^="Ángulo"]').input_value())
    ok('con 87.5° aparece «Enderezar»', pg.locator('#insp > button', has_text='Enderezar').count() == 1)
    pg.click('#insp > button:has-text("Enderezar")'); pg.wait_for_timeout(200)
    ok('«Enderezar» lo deja en 90°', near(pg.evaluate("window.__plano.angOf('w1')"), 90, .05), pg.evaluate("window.__plano.angOf('w1')"))
    S = e.S(); ok('y el 1.er punto sigue quieto', nodo(S, 'n1') == {'x': 300, 'y': 400})
    campo = pg.locator('#insp input[aria-label^="Ángulo"]')
    campo.fill('-60'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('-60 vale 300', near(pg.evaluate("window.__plano.angOf('w1')"), 300, .1), pg.evaluate("window.__plano.angOf('w1')"))
    campo = pg.locator('#insp input[aria-label^="Ángulo"]')
    campo.fill('hola'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('un texto que no es ángulo no hace nada y el campo vuelve', near(pg.evaluate("window.__plano.angOf('w1')"), 300, .1) and pg.locator('#insp input[aria-label^="Ángulo"]').input_value() == '300')

    # ---- «Ajustar»: fila Ángulo
    pg.click('#insp > button:has-text("Ajustar")'); pg.wait_for_timeout(200)
    fila = pg.locator('#insp .adj', has_text='Ángulo')
    ok('«Ajustar» trae la fila «Ángulo»', fila.count() == 1)
    ok('con Enderezar, ⊥ a la vecina y de qué punto gira (1 o 2, juntos)', fila.locator('button').count() == 4 and fila.locator('.seg button').count() == 2, fila.inner_text())
    e.shot('angulo_ajustar')
    ok('arranca con el punto 1 de color', fila.locator('.seg button.on').inner_text() == '1')
    fila.locator('.seg button', has_text='2').click(); pg.wait_for_timeout(150)
    ok('al elegir el 2, el 2 queda de color', pg.locator('#insp .adj .seg button.on').inner_text() == '2')
    pg.locator('#insp .adj .seg button', has_text='1').click(); pg.wait_for_timeout(150)
    ok('y el 1 vuelve a ir de color', pg.locator('#insp .adj .seg button.on').inner_text() == '1')
    pg.locator('#insp .adj button', has_text='a la vecina').click(); pg.wait_for_timeout(200)
    # w2 sale del 1.er punto hacia abajo (180°): perpendiculares 90° o 270°; la más cercana a 300° es 270°
    ok('«⊥ a la vecina» lo pone perpendicular a la pared de abajo (270°)', near(pg.evaluate("window.__plano.angOf('w1')"), 270, .1), pg.evaluate("window.__plano.angOf('w1')"))
    # deshacer
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(200)
    ok('deshacer regresa al ángulo anterior', near(pg.evaluate("window.__plano.angOf('w1')"), 300, .1), pg.evaluate("window.__plano.angOf('w1')"))

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
