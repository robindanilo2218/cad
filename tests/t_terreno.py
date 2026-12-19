import sys, json, os, math, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# Terreno (linderos): crearlo, arrastrar esquinas, escribir medidas, que quepa, capas, hojas, PDF y CAD
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1100).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def S(): return e.S()
    def lot(i=0):
        t = S().get('terr') or []
        return t[i] if len(t) > i else None
    def info(): return api("window.__plano.terrInfo()")
    def toast(): return api("(document.querySelector('#toast')||{}).textContent||''")
    def notoast(): api("document.getElementById('toast').hidden=true")
    def menu(txt):
        pg.click('#bMenu'); pg.wait_for_timeout(120)
        pg.locator('#menu button', has_text=txt).first.click(); pg.wait_for_timeout(250)
    def insp_btn(txt):
        api("t=>{const b=[...document.querySelectorAll('#insp button')].find(x=>x.textContent.indexOf(t)>=0);if(!b)throw new Error('sin botón '+t);b.click()}", txt); pg.wait_for_timeout(250)
    def campo(label, n=0, val=None):
        l = pg.locator('#dlg input[aria-label="%s"]' % label).nth(n)
        if val is None: return l.input_value()
        l.fill(str(val)); l.press('Enter'); pg.wait_for_timeout(260)
    def dlg_btn(txt, n=0):
        pg.locator('#dlg button', has_text=txt).nth(n).click(); pg.wait_for_timeout(250)
    def dlg_text(): return api("document.getElementById('dlg').innerText")
    def sel(): return e.st().get('sel')
    def undo(): pg.click('#bUndo'); pg.wait_for_timeout(200)
    def redo(): pg.click('#bRedo'); pg.wait_for_timeout(200)
    def lados(t, pp):      # largo de cada lado en metros
        n = len(t['pts']); return [math.hypot(t['pts'][(i+1)%n][0]-t['pts'][i][0], t['pts'][(i+1)%n][1]-t['pts'][i][1]) / pp for i in range(n)]
    def en_linea(t, i, f=.25):      # un punto del lado i (de la esquina i a la siguiente), a la fracción f
        a, b = t['pts'][i], t['pts'][(i + 1) % len(t['pts'])]
        return a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
    def adentro(t):         # un punto dentro del terreno, lejos de sus lados y de su nombre
        xs = [q[0] for q in t['pts']]; ys = [q[1] for q in t['pts']]
        return min(xs) + (max(xs) - min(xs)) * .1, min(ys) + (max(ys) - min(ys)) * .1
    def fit(): notoast(); pg.click('#zFit'); pg.wait_for_timeout(250)
    def carga(st):
        api("t=>window.__plano.load(t)", json.dumps(st)); pg.wait_for_timeout(300)

    S0 = S(); P0 = S0['ppm']
    ok('0. sin terreno al empezar', 'terr' not in S0 and lot() is None)
    api("document.getElementById('layBtn').click()"); pg.wait_for_timeout(200)
    ok('0. «Terreno» no sale en Capas mientras no haya terreno', 'Terreno' not in api("document.getElementById('layers').innerText"))
    api("document.getElementById('layBtn').click()"); pg.wait_for_timeout(100)

    # ---------- 1) crear ----------
    menu('Terreno (linderos)')
    ok('1. el menú abre la ventana «Terreno» para crear', 'Terreno' in dlg_text() and pg.locator('#dlg input[aria-label="Frente del terreno"]').count() == 1)
    dlg_btn('Crear terreno')
    ok('1. sin escribir frente y fondo no crea nada y lo dice', lot() is None and 'Escribe el frente y el fondo' in dlg_text())
    pg.fill('#dlg input[aria-label="Frente del terreno"]', '20'); pg.fill('#dlg input[aria-label="Fondo del terreno"]', '30')
    dlg_btn('Crear terreno')
    t = lot()
    ok('1. crea un terreno de cuatro esquinas', t is not None and len(t['pts']) == 4 and t['n'] == 'Terreno', t)
    L = lados(t, P0)
    ok('1. mide 20 m de frente y 30 m de fondo', abs(L[0] - 20) < .003 and abs(L[1] - 30) < .003 and abs(L[2] - 20) < .003 and abs(L[3] - 30) < .003, L)
    inf = info(); pbs = inf['pbs']
    cx = (t['pts'][0][0] + t['pts'][2][0]) / 2; cy = (t['pts'][0][1] + t['pts'][2][1]) / 2
    ok('1. queda centrado en lo ya dibujado', abs(cx - (pbs['x0'] + pbs['x1']) / 2) < .01 and abs(cy - (pbs['y0'] + pbs['y1']) / 2) < .01, (cx, cy, pbs))
    ok('1. queda elegido y su tarjeta dice «Terreno»', (sel() or {}).get('kind') == 'ter' and 'Terreno' in api("document.getElementById('insp').innerText"), sel())
    ok('1. como es más grande que la hoja, el aviso ofrece «Que quepa todo»', 'más grande que la hoja' in toast() and 'Que quepa todo' in api("document.getElementById('toast').innerText"), toast())
    ok('1. el terreno no hace que «Volver al 0,0» traiga el dibujo (puede salirse del papel)', inf['fuera'] is None, inf['fuera'])
    ok('1. pero sí cuenta para centrar y para meter todo en la hoja', inf['pb']['x1'] - inf['pb']['x0'] > (pbs['x1'] - pbs['x0']) + 500, (inf['pb'], pbs))
    api("document.getElementById('layBtn').click()"); pg.wait_for_timeout(200)
    ok('1. con terreno, «Terreno» sale en Capas', 'Terreno' in api("document.getElementById('layers').innerText"))
    api("document.getElementById('layBtn').click()"); pg.wait_for_timeout(100)
    undo(); ok('1. Atrás quita el terreno', lot() is None)
    redo(); ok('1. Adelante lo vuelve a poner', lot() is not None and len(lot()['pts']) == 4)

    # ---------- 2) que quepa todo (desde la ventana del terreno) ----------
    W0 = {w['id']: math.hypot(S()['nodes'][w['b']]['x'] - S()['nodes'][w['a']]['x'], S()['nodes'][w['b']]['y'] - S()['nodes'][w['a']]['y']) / P0 for w in S()['walls']}
    menu('Terreno (linderos)')
    ok('2. con terreno, el menú abre su ventana de medidas (no la de crear)', 'Esquinas' in dlg_text() and pg.locator('#dlg input[aria-label="Frente del terreno"]').count() == 0, dlg_text()[:120])
    ok('2. avisa que parte queda fuera del papel', 'fuera del papel' in dlg_text())
    dlg_btn('Que quepa todo')
    ok('2. la ventana se cierra', api("document.getElementById('dlg').hidden"))
    s1 = S(); t = lot(); P1 = s1['ppm']
    ok('2. la hoja queda a otra escala, redonda', P1 < P0 and abs(3937 / P1 - round(3937 / P1)) < .01, (P0, P1, 3937 / P1))
    L = lados(t, P1)
    ok('2. el terreno sigue midiendo 20 × 30 m', abs(L[0] - 20) < .01 and abs(L[1] - 30) < .01, L)
    W1 = {w['id']: math.hypot(s1['nodes'][w['b']]['x'] - s1['nodes'][w['a']]['x'], s1['nodes'][w['b']]['y'] - s1['nodes'][w['a']]['y']) / P1 for w in s1['walls']}
    ok('2. las paredes miden lo mismo', all(abs(W0[k] - W1[k]) < .002 for k in W0), [(k, W0[k], W1[k]) for k in W0 if abs(W0[k] - W1[k]) >= .002][:3])
    pw = s1.get('pw') or 850; ph = s1.get('ph') or 1100
    xs = [q[0] for q in t['pts']]; ys = [q[1] for q in t['pts']]
    ok('2. todo el terreno cabe en el papel', min(xs) >= 0 and min(ys) >= 0 and max(xs) <= pw and max(ys) <= ph, (min(xs), min(ys), max(xs), max(ys), pw, ph))
    ok('2. y queda arriba de la leyenda y las notas, sin pisarlas', max(ys) <= ph - 264 - 24 + .5 and min(ys) >= 44 - .5, (min(ys), max(ys), ph))
    ok('2. el aviso dice la escala', 'Escala 1:' in toast() and 'cabe en la hoja' in toast(), toast())
    e.shot('terr_1_quepa')
    undo(); ok('2. Atrás deja la escala de antes', abs(S()['ppm'] - P0) < 1e-9 and lot() is not None, (S()['ppm'], P0))
    redo(); P1 = S()['ppm']

    # ---------- 3) arrastrar esquinas y el «+» ----------
    fit()
    t0 = lot()
    e.tap(*adentro(t0))
    ok('3. un toque adentro, lejos de sus lados y de su nombre, no lo elige', sel() is None, sel())
    e.tap(*en_linea(t0, 3))
    ok('3. tocar su línea lo elige', (sel() or {}).get('kind') == 'ter', sel())
    ok('3. y su tarjeta trae «Esquinas y lados» y «Que quepa todo»', 'Esquinas y lados' in api("document.getElementById('insp').innerText") and 'Que quepa todo' in api("document.getElementById('insp').innerText"))
    q2 = t0['pts'][1]       # arriba a la derecha: abajo estorba la tarjeta de la pieza
    e.drag(q2[0], q2[1], q2[0] + 40, q2[1] + 30)
    t1 = lot()
    ok('3. arrastrar la esquina 2 la mueve (y solo a ella)', abs(t1['pts'][1][0] - (q2[0] + 40)) <= 6 and abs(t1['pts'][1][1] - (q2[1] + 30)) <= 6 and t1['pts'][0] == t0['pts'][0] and t1['pts'][2] == t0['pts'][2] and t1['pts'][3] == t0['pts'][3], (t0['pts'], t1['pts']))
    undo(); ok('3. Atrás regresa la esquina', lot()['pts'] == t0['pts'], lot()['pts'])
    t1 = lot(); e.tap(*en_linea(t1, 3))                       # por si Atrás soltó la selección
    a, b = t1['pts'][0], t1['pts'][1]
    e.drag((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 20)
    t2 = lot()
    ok('3. el «+» del medio del lado agrega una esquina y la arrastra', len(t2['pts']) == 5 and abs(t2['pts'][1][1] - (a[1] - 20)) <= 6 and abs(t2['pts'][1][0] - (a[0] + b[0]) / 2) <= 6, t2['pts'])
    undo(); ok('3. Atrás quita la esquina nueva', len(lot()['pts']) == 4, len(lot()['pts']))
    t3 = lot(); a, b = t3['pts'][0], t3['pts'][1]
    e.tap(*en_linea(t3, 3)); e.tap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    ok('3. tocar el «+» sin arrastrar no cambia el terreno', lot()['pts'] == t3['pts'], lot()['pts'])
    px_, py_ = en_linea(t3, 0)                                 # un lado, lejos de las esquinas y de los «+»
    e.drag(px_, py_, px_ + 25, py_ - 15)
    t4 = lot()
    d0 = [t4['pts'][i][0] - t3['pts'][i][0] for i in range(4)]; d1 = [t4['pts'][i][1] - t3['pts'][i][1] for i in range(4)]
    ok('3. arrastrar por un lado mueve todo el terreno junto', len(set(round(v, 2) for v in d0)) == 1 and len(set(round(v, 2) for v in d1)) == 1 and abs(d0[0] - 25) < .01 and abs(d1[0] + 15) < .01, (d0, d1))
    undo()
    e.shot('terr_1b_esquinas')

    # ---------- 4) la ventana: escribir medidas (sobre un plano en blanco) ----------
    api("window.__plano.blank()"); pg.wait_for_timeout(300)
    st = S(); st['ppm'] = 75; st.pop('pw', None); st.pop('ph', None)
    st['terr'] = [{'id': 'l901', 'n': 'Lote Pérez', 'pts': [[100, 300], [400, 300], [400, 700], [100, 700]]}]
    carga(st); fit()
    e.tap(250, 700.5)       # su línea de abajo
    ok('4. tocar su línea lo elige', (sel() or {}).get('kind') == 'ter' and sel().get('id') == 'l901', sel())
    insp_btn('Esquinas y lados')
    d = dlg_text()
    ok('4. la ventana trae nombre, área, perímetro y varas', api("document.getElementById('dlg').querySelector('input').value") == 'Lote Pérez' and '21.33' in d and 'varas²' in d and '18.67' in d, d[:220])
    ok('4. como es un rectángulo trae Frente y Fondo', campo('Frente, de izquierda a derecha (m)', 0) == '4' and campo('Fondo, de arriba a abajo (m)', 0) == '5.33', (campo('Frente, de izquierda a derecha (m)', 0), campo('Fondo, de arriba a abajo (m)', 0)))
    ok('4. y no avisa de «fuera del papel» porque cabe', 'fuera del papel' not in d)
    campo('Frente, de izquierda a derecha (m)', 0, '6')
    ok('4. escribir el frente estira el rectángulo (la esquina de arriba a la izquierda no se mueve)', lot()['pts'] == [[100, 300], [550, 300], [550, 700], [100, 700]], lot()['pts'])
    campo('Fondo, de arriba a abajo (m)', 0, '4')
    ok('4. escribir el fondo también', lot()['pts'] == [[100, 300], [550, 300], [550, 600], [100, 600]], lot()['pts'])
    campo('A la derecha (m)', 0, '-1')
    ok('4. una esquina puede quedar antes del 0,0 (con signo menos)', abs(lot()['pts'][0][0] + 75) < .01 and lot()['pts'][0][1] == 300, lot()['pts'][0])
    ok('4. al dejar de ser rectángulo ya no salen Frente y Fondo', pg.locator('#dlg input[aria-label="Frente, de izquierda a derecha (m)"]').count() == 0)
    ok('4. y avisa que parte quedó fuera del papel', 'fuera del papel' in dlg_text())
    campo('Hacia abajo (m)', 0, '3')
    ok('4. escribir cuánto baja la esquina', abs(lot()['pts'][0][1] - 225) < .01, lot()['pts'][0])
    p0 = lot()['pts']
    campo('Largo (m)', 0, '5')
    p1 = lot()['pts']
    ok('4. el largo del lado 1 mueve solo la esquina 2 y mantiene el ángulo', p1[0] == p0[0] and p1[2] == p0[2] and p1[3] == p0[3] and abs(math.hypot(p1[1][0] - p1[0][0], p1[1][1] - p1[0][1]) / 75 - 5) < .002 and abs((p1[1][1] - p1[0][1]) / (p1[1][0] - p1[0][0]) - (p0[1][1] - p0[0][1]) / (p0[1][0] - p0[0][0])) < 1e-4, (p0, p1))
    campo('Ángulo (°)', 2, '90')
    p2 = lot()['pts']; Ln = math.hypot(p1[3][0] - p1[2][0], p1[3][1] - p1[2][1])
    ok('4. el ángulo gira el lado alrededor de su primera esquina, con el mismo largo', abs(p2[3][0] - (p2[2][0] + Ln)) < .01 and abs(p2[3][1] - p2[2][1]) < .01 and p2[2] == p1[2], (p1, p2))
    dlg_btn('+ Esquina')
    ok('4. «+ Esquina» parte en dos el lado más largo', len(lot()['pts']) == 5, len(lot()['pts']))
    pg.locator('#dlg button', has_text='Quitar').nth(1).click(); pg.wait_for_timeout(250)
    pg.locator('#dlg button', has_text='Quitar').nth(1).click(); pg.wait_for_timeout(250)
    ok('4. «Quitar» saca esquinas', len(lot()['pts']) == 3, len(lot()['pts']))
    ok('4. con tres esquinas ya no se puede quitar ninguna', all(pg.locator('#dlg button', has_text='Quitar').nth(i).is_disabled() for i in range(3)))
    antes = [list(q) for q in lot()['pts']]
    pg.fill('#dlg input[aria-label="Mover a la derecha"]', '1'); pg.fill('#dlg input[aria-label="Mover hacia abajo"]', '-2')
    dlg_btn('Mover', 0)
    despues = lot()['pts']
    ok('4. «Mover» corre todo 1 m a la derecha y 2 m arriba', all(abs(despues[i][0] - antes[i][0] - 75) < .01 and abs(despues[i][1] - antes[i][1] + 150) < .01 for i in range(3)), (antes, despues))
    dlg_btn('No', 0)
    ok('4. «Largo de cada lado: No» apaga las medidas de los lados', lot().get('sd') == 0 and lot().get('ar') is None, lot())
    dlg_btn('No', 1)
    ok('4. «Nombre y área: No» apaga el nombre', lot().get('ar') == 0, lot())
    ok('4. sin nombre ni medidas, el PDF no los trae', [x for x in info()['txt'] if 'Lote' in x] == [], info()['txt'][:6])
    dlg_btn('Sí', 0); dlg_btn('Sí', 1)
    ok('4. «Sí» los vuelve a mostrar', lot().get('sd') is None and lot().get('ar') is None, lot())
    txt = info()['txt']
    ok('4. el PDF lleva el nombre y el área del terreno', any('Lote Pérez' in x for x in txt) and any('m²' in x for x in txt), txt[:8])
    ok('4. y la línea del lindero', info()['paths'] == 1, info()['paths'])
    campo('Nombre del terreno', 0, 'Lote 7 Morales')
    ok('4. se le puede cambiar el nombre', lot()['n'] == 'Lote 7 Morales', lot()['n'])
    e.shot('terr_2_ventana')
    dlg_btn('Borrar terreno')
    ok('4. «Borrar terreno» lo quita y cierra la ventana', lot() is None and 'terr' not in S() and api("document.getElementById('dlg').hidden"), S().get('terr'))
    undo(); ok('4. Atrás lo trae de vuelta', lot() is not None and lot()['n'] == 'Lote 7 Morales', lot())

    # ---------- 5) elegirlo, capas ----------
    LOTE = [[200, 300], [600, 300], [600, 700], [200, 700]]
    st = S(); st['terr'] = [{'id': 'l902', 'n': 'Lote', 'pts': LOTE}]
    carga(st); fit()
    cnt = lambda: api("document.querySelectorAll('#stage path[stroke=\"#8a5a1e\"]').length")
    def capas():      # abre el panel de Capas si no está abierto (tocar el plano lo cierra)
        if api("document.getElementById('layers').hidden"): api("document.getElementById('layBtn').click()"); pg.wait_for_timeout(200)
    def capa_btn(nombre):
        capas(); pg.locator('#layers button[aria-label="%s"]' % nombre).click(); pg.wait_for_timeout(250)
    e.tap(400, 500)
    ok('5. tocar su nombre (adentro) lo elige', (sel() or {}).get('kind') == 'ter', sel())
    e.tap(620, 500); pg.wait_for_timeout(100)
    ok('5. tocar el vacío lo suelta', sel() is None, sel())
    e.tap(250, 350)
    ok('5. tocar adentro, lejos de su nombre y de sus lados, no lo elige', sel() is None, sel())
    ok('5. la línea del lindero está en pantalla', cnt() >= 1, cnt())
    capa_btn('Ocultar terreno')
    ok('5. ocultar la capa «Terreno» lo quita de la pantalla', cnt() == 0, cnt())
    e.tap(400, 500)
    ok('5. y no se puede elegir', sel() is None, sel())
    ok('5. pero el PDF lo trae completo', info()['paths'] == 1, info()['paths'])
    capa_btn('Mostrar terreno')
    ok('5. mostrar la capa lo vuelve a poner', cnt() == 1, cnt())
    capa_btn('Bloquear terreno')
    e.tap(400, 500)
    ok('5. bloqueada, no se elige y avisa', sel() is None and 'bloqueada' in toast(), (sel(), toast()))
    capa_btn('Desbloquear terreno')
    e.tap(400, 500)
    ok('5. desbloqueada, se vuelve a elegir', (sel() or {}).get('kind') == 'ter', sel())

    # ---------- 6) hojas ----------
    api("window.__plano.addHoja(true)"); pg.wait_for_timeout(300)
    a2 = lot()
    ok('6. copiar la hoja copia el terreno con otro número', a2 is not None and a2['id'] != 'l902' and a2['pts'] == LOTE, a2)
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(300)
    ok('6. una hoja en blanco no trae terreno', lot() is None and 'terr' not in S())
    api("window.__plano.goHoja(0)"); pg.wait_for_timeout(300)
    ok('6. volver a la primera hoja trae su terreno', lot() is not None and lot()['id'] == 'l902', lot())
    api("window.__plano.goHoja(1)"); pg.wait_for_timeout(300)
    ok('6. la hoja copiada conserva el suyo (cada hoja tiene el propio)', lot() is not None and lot()['id'] != 'l902', lot())
    api("window.__plano.goHoja(0)"); pg.wait_for_timeout(300)

    # ---------- 7) medidas para dibujar (CAD) ----------
    inf = info()
    ok('7. la tabla de medidas trae una sección del terreno', any(x.startswith('Terreno «Lote»') and '4 esquinas' in x for x in inf['secs']), inf['secs'])
    ok('7. con X, Y, el lado siguiente y el ángulo', inf['csv'] and inf['csv'][0]['head'] == ['Esquina', 'X', 'Y', 'Lado siguiente', 'Ángulo (°)'] and len(inf['csv'][0]['rows']) == 4, inf['csv'])
    r0 = inf['csv'][0]['rows'][0]
    ok('7. el primer lado va de la esquina 1 a la 2 con 5.33 m y 90°', r0[0] == 'E1' and abs(float(r0[3]) - 400 / 75) < .01 and float(r0[4]) == 90, r0)
    dxf = inf['dxf']
    capa = len(re.findall(r'\r?\n\s*8\r?\nTERRENO\r?\n', dxf))
    ok('7. el DXF trae la capa TERRENO con los 4 lados, sus medidas y el nombre', capa >= 8 and 'Lote' in dxf, capa)

    # ---------- 8) guardar, abrir y cuidar lo dañado ----------
    carga(S())
    ok('8. el terreno sobrevive a guardar y abrir', lot() is not None and lot()['pts'] == LOTE, lot())
    mal = S()
    mal['terr'] = [{'id': 'l1', 'n': 'Dos esquinas', 'pts': [[1, 1], [2, 2]]},
                   {'id': 'l2', 'n': 'x' * 90, 'pts': [[0, 0], [100, 0], ['a', 5], [100, 100], [0, 100], [None, None]], 'sd': 1, 'ar': 0},
                   {'id': 'l3', 'pts': [[0, 0], [10, 0], [10, 10]], 'n': 5},
                   {'id': 'l4', 'pts': [[i, i * 2] for i in range(80)]},
                   'basura', None]
    carga(mal)
    tt = S().get('terr') or []
    ok('8. sin esquinas suficientes no queda terreno; se cuidan los nombres y los números malos', [x['id'] for x in tt] == ['l2', 'l3', 'l4'] and len(tt[0]['pts']) == 4 and len(tt[0]['n']) == 40 and 'sd' not in tt[0] and tt[0]['ar'] == 0 and tt[1]['n'] == 'Terreno' and len(tt[2]['pts']) == 60, [(x['id'], len(x['pts']), x['n'][:10]) for x in tt])
    st = S(); st['terr'] = [{'id': 'l5', 'pts': [[0, 0], [1, 1]]}]
    carga(st)
    ok('8. si no queda ningún terreno bueno, desaparece el campo', 'terr' not in S(), S().get('terr'))

    # ---------- 9) se guarda en el aparato ----------
    st = S(); st['terr'] = [{'id': 'l903', 'n': 'Guardado', 'pts': [[200, 200], [500, 200], [500, 500], [200, 500]]}]
    carga(st)
    menu('Terreno (linderos)'); campo('Nombre del terreno', 0, 'Guardado en el aparato'); dlg_btn('Listo')     # un cambio de verdad
    pg.wait_for_timeout(1500)
    pg.reload(); pg.wait_for_timeout(1000)
    ok('9. al volver a abrir, el terreno sigue ahí', lot() is not None and lot()['id'] == 'l903' and lot()['n'] == 'Guardado en el aparato' and lot()['pts'] == [[200, 200], [500, 200], [500, 500], [200, 500]], lot())

    ok('sin errores en la consola', not [x for x in e.errs if x[0] == 'pageerror'], [x for x in e.errs][:3])
    e.close()

print('\nFAIL=%d' % len(fails))
if fails: print('\n'.join(fails))
