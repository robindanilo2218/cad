import sys, json, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# Escala de la hoja (1:N): el dibujo se achica o se agranda con ella y las medidas no cambian
CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']

def medidas(S):
    ppm = S['ppm']; out = {}
    for w in S['walls']:
        A, B = S['nodes'][w['a']], S['nodes'][w['b']]
        out['w' + w['id']] = math.hypot(B['x'] - A['x'], B['y'] - A['y']) / ppm
    for v in S['wins']:
        out['v' + v['id']] = v['len'] / ppm; out['o' + v['id']] = v['off'] / ppm
    for d in S['dims']:
        out['d' + d['id']] = math.hypot(d['x2'] - d['x1'], d['y2'] - d['y1']) / ppm
    for s in S['syms']:
        out['sx' + s['id']] = s['x'] / ppm; out['sy' + s['id']] = s['y'] / ppm   # (solo para ver que se mueven juntos: se compara la distancia al primero)
    return out
def mismas(m0, m1, tol=.0015, claves=('w', 'v', 'o', 'd')):
    mal = [k for k in m0 if k[0] in claves and k in m1 and abs(m0[k] - m1[k]) > tol]
    return not mal, mal[:3]
def planbox(S):      # lo mismo que planBox() del editor: lo dibujado con lo que ocupan sus marcas
    x0 = y0 = 1e9; x1 = y1 = -1e9
    def add(x, y, m=0):
        nonlocal x0, y0, x1, y1
        x0 = min(x0, x - m); y0 = min(y0, y - m); x1 = max(x1, x + m); y1 = max(y1, y + m)
    for n in S['nodes'].values(): add(n['x'], n['y'], 5.5)
    for s in S['syms']: add(s['x'], s['y'], 16)
    for d in S['dims']: add(d['x1'], d['y1'], 34); add(d['x2'], d['y2'], 34)
    for t in S['txts']:
        if not t.get('ch'): add(t['x'], t['y'], t['sz'])
    for q in (S.get('pipes') or []): add(q['x1'], q['y1'], 8); add(q['x2'], q['y2'], 8)
    return x0, y0, x1, y1
def dist_syms(S):
    ps = [(s['x'], s['y']) for s in S['syms']]
    return [math.hypot(ps[i][0] - ps[0][0], ps[i][1] - ps[0][1]) / S['ppm'] for i in range(1, len(ps))]
def caja(S):
    xs = [n['x'] for n in S['nodes'].values()]; ys = [n['y'] for n in S['nodes'].values()]
    return min(xs), min(ys), max(xs), max(ys)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1100).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def S(): return api("window.__plano.get().S")
    def abre():
        api("document.querySelector('#hojas .ht.on').click()"); pg.wait_for_timeout(280)
    def chip(txt):
        pg.locator('#dlg button[aria-label="Escala %s"]' % txt).click(); pg.wait_for_timeout(420)
    def toast(): return api("(document.querySelector('#toast')||{}).textContent||''")
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    S0 = S(); M0 = medidas(S0); D0 = dist_syms(S0); B0 = caja(S0)
    ok('Casa 2 trae su escala de siempre (84 px por metro = 1:47)', S0['ppm'] == 84 and not S0.get('pw'), (S0['ppm'], S0.get('pw')))

    # ---- 1) el cuadro de hojas trae la escala
    abre()
    t = pg.inner_text('#dlg')
    ok('el cuadro de hojas tiene «Escala de esta hoja» con la escala de ahora', 'Escala de esta hoja' in t and 'Ahora: 1:47' in t, t[:900])
    ok('y dice que las medidas no cambian', 'las medidas no cambian' in t)
    ok('trae 1:20, 1:50, 1:100, 1:200 y 1:500', all(pg.locator('#dlg button[aria-label="Escala %s"]' % x).count() == 1 for x in ('1:20', '1:50', '1:100', '1:200', '1:500')))
    ok('un campo para otra escala y «Meter todo en la hoja»', pg.locator('#dlg input[aria-label^="Otra escala"]').count() == 1 and pg.locator('#dlg button:has-text("Meter todo en la hoja")').count() == 1)
    ok('ninguna de las escalas redondas aparece marcada (1:47 no es ninguna)', api("document.querySelectorAll('#dlg button[aria-label^=\"Escala \"].on').length") == 0)
    e.shot('hoja_escala_dialogo')

    # ---- 2) 1:200 achica el dibujo y las medidas son las mismas
    chip('1:200')
    S1 = S(); M1 = medidas(S1); B1 = caja(S1)
    ok('1:200: la escala es 3937/200 px por metro', abs(S1['ppm'] - 19.685) < 1e-9, S1['ppm'])
    ok('el dibujo se achicó 4,3 veces', abs((B1[2] - B1[0]) / (B0[2] - B0[0]) - 19.685 / 84) < .002, ((B1[2] - B1[0]), (B0[2] - B0[0])))
    r, mal = mismas(M0, M1)
    ok('las paredes, ventanas y medidas siguen midiendo lo mismo', r, mal)
    ok('y los símbolos siguen a la misma distancia unos de otros (en metros)', all(abs(a - b) < .0015 for a, b in zip(D0, dist_syms(S1))), (D0[:3], dist_syms(S1)[:3]))
    ok('el texto de las medidas no cambió', [d['s'] for d in S1['dims']] == [d['s'] for d in S0['dims']], ([d['s'] for d in S1['dims']], [d['s'] for d in S0['dims']]))
    ok('el papel sigue siendo el mismo (carta)', not S1.get('pw') and not S1.get('ph'))
    ok('el dibujo quedó dentro de los márgenes de la hoja', B1[0] >= 30 and B1[1] >= 40 and B1[2] <= 850 - 30 and B1[3] <= 1100 - 30, B1)
    ok('el aviso dice la escala y que las medidas son las mismas', 'Escala 1:200' in toast() and 'las medidas son las mismas' in toast() and 'Deshacer' in toast(), toast())
    ok('el diálogo se cerró', api("document.getElementById('dlg').hidden"))
    abre()
    ok('al volver a abrir, ahora dice 1:200 y el botón 1:200 está marcado', 'Ahora: 1:200' in pg.inner_text('#dlg') and pg.locator('#dlg button[aria-label="Escala 1:200"].on').count() == 1)

    # ---- 3) ir y volver no pierde precisión
    chip('1:50')
    S2 = S(); M2 = medidas(S2)
    ok('1:50: 3937/50 px por metro', abs(S2['ppm'] - 78.74) < 1e-9, S2['ppm'])
    r, mal = mismas(M0, M2, .0004)
    ok('de ida y vuelta (1:47 → 1:200 → 1:50) las medidas quedan casi exactas (menos de 0,4 mm)', r, mal)
    ok('los símbolos también', all(abs(a - b) < .0004 for a, b in zip(D0, dist_syms(S2))))

    # ---- 4) Deshacer
    api("document.getElementById('bUndo').click()"); pg.wait_for_timeout(300)
    S3 = S()
    ok('Deshacer vuelve a la escala anterior (1:200) con el dibujo como estaba', abs(S3['ppm'] - 19.685) < 1e-9 and all(abs(a - b) < .002 for a, b in zip(caja(S3), B1)), (S3['ppm'], caja(S3), B1))
    api("document.getElementById('bUndo').click()"); pg.wait_for_timeout(300)
    S3 = S()
    ok('y otra vez: vuelve al plano de antes', S3['ppm'] == 84 and all(abs(a - b) < .2 for a, b in zip(caja(S3), B0)), (S3['ppm'], caja(S3), B0))

    # ---- 5) agrandar más de lo que cabe: el papel crece; las medidas no cambian
    abre(); chip('1:20')
    S4 = S(); M4 = medidas(S4); B4 = caja(S4)
    ok('1:20 agranda el dibujo', abs(S4['ppm'] - 196.85) < 1e-9 and (B4[2] - B4[0]) > 2 * (B0[2] - B0[0]), (S4['ppm'], B4))
    ok('como ya no cabía en la carta, el papel creció', S4.get('pw', 850) > 850 and S4.get('ph', 1100) > 1100, (S4.get('pw'), S4.get('ph')))
    ok('y el dibujo cabe en el papel nuevo', B4[0] >= 30 and B4[1] >= 40 and B4[2] <= S4['pw'] - 30 and B4[3] <= S4['ph'] - 30, (B4, S4.get('pw'), S4.get('ph')))
    ok('lo dice en el aviso', 'agrandé el papel' in toast(), toast())
    r, mal = mismas(M0, M4, .002)
    ok('con las mismas medidas', r, mal)
    api("document.getElementById('bUndo').click()"); pg.wait_for_timeout(300)
    S5 = S()
    ok('Deshacer también devuelve el papel', S5['ppm'] == 84 and not S5.get('pw'), (S5['ppm'], S5.get('pw')))

    # ---- 6) otra escala escrita
    abre()
    inp = pg.locator('#dlg input[aria-label^="Otra escala"]')
    inp.fill('1:250'); inp.press('Enter'); pg.wait_for_timeout(420)
    ok('«1:250» escrito y Enter pone la escala 1:250', abs(S()['ppm'] - 3937 / 250) < 1e-9, S()['ppm'])
    abre()
    inp = pg.locator('#dlg input[aria-label^="Otra escala"]')
    inp.fill('300'); pg.locator('#dlg button:has-text("Poner")').click(); pg.wait_for_timeout(420)
    ok('«300» con el botón «Poner» pone 1:300', abs(S()['ppm'] - 3937 / 300) < 1e-9, S()['ppm'])
    abre()
    ok('el campo muestra la escala de ahora como pista', pg.locator('#dlg input[aria-label^="Otra escala"]').get_attribute('placeholder') == '300')
    inp = pg.locator('#dlg input[aria-label^="Otra escala"]')
    inp.fill('5'); inp.press('Enter'); pg.wait_for_timeout(350)
    ok('1:5 es demasiado: no se cambia y dice por qué', abs(S()['ppm'] - 3937 / 300) < 1e-9 and 'entre 10 y 1000' in pg.inner_text('#dlg'), (S()['ppm'], pg.inner_text('#dlg')[-300:]))
    inp = pg.locator('#dlg input[aria-label^="Otra escala"]')
    inp.fill('abc'); inp.press('Enter'); pg.wait_for_timeout(350)
    ok('un texto no vale', abs(S()['ppm'] - 3937 / 300) < 1e-9 and 'entre 10 y 1000' in pg.inner_text('#dlg'))
    inp = pg.locator('#dlg input[aria-label^="Otra escala"]')
    inp.fill('2000'); inp.press('Enter'); pg.wait_for_timeout(350)
    ok('1:2000 tampoco', abs(S()['ppm'] - 3937 / 300) < 1e-9)
    chip('1:500')
    S6 = S()
    ok('1:500 (7,9 px por metro) también', abs(S6['ppm'] - 7.874) < 1e-9 and all(abs(a - b) < .004 for a, b in zip(D0, dist_syms(S6))), (S6['ppm'], D0[:2], dist_syms(S6)[:2]))
    ok('con las paredes y las medidas iguales (a 1:500 el redondeo del dibujo es de milímetros)', mismas(M0, medidas(S6), .012, ('w', 'd'))[0], mismas(M0, medidas(S6), .012, ('w', 'd'))[1])

    # ---- 7) Meter todo en la hoja
    abre()
    pg.locator('#dlg button:has-text("Meter todo en la hoja")').click(); pg.wait_for_timeout(450)
    S7 = S(); B7 = caja(S7)
    ok('«Meter todo en la hoja» escoge la escala redonda más grande en la que cabe (aquí 1:50)', abs(S7['ppm'] - 78.74) < 1e-9, S7['ppm'])
    ok('el aviso dice que todo cabe', 'todo cabe en la hoja' in toast() and 'las medidas son las mismas' in toast(), toast())
    PB = planbox(S7)
    ok('queda centrado a lo ancho (con lo que ocupan cotas y símbolos)', abs(PB[0] - (850 - PB[2])) < 2, (PB[0], 850 - PB[2]))
    ok('y debajo del título de la hoja', PB[1] >= 120, PB)
    ok('sin cambiar el papel', not S7.get('pw'))
    r, mal = mismas(M0, medidas(S7), .002)
    ok('las medidas son las de siempre', r, mal)
    # con 1:75, la siguiente escala redonda más chica, ya no cabría en alto: comprobar que 1:50 es el límite
    ok('una escala más grande (1:25) no cabría en la carta', (B7[2] - B7[0]) * 2 > 850 - 72 or (B7[3] - B7[1]) * 2 > 1100 - 134 - 36, (B7,))

    # ---- 8) cada hoja tiene su escala
    api("window.__plano.addHoja(false)"); pg.wait_for_timeout(300)
    n_h = api("window.__plano.get().S.hojas.length")
    ok('hay dos hojas', n_h == 2, n_h)
    abre(); chip('1:200')
    api("window.__plano.goHoja(0)"); pg.wait_for_timeout(350)
    Sa = S()
    ok('la otra hoja sigue con su escala (1:50)', abs(Sa['ppm'] - 78.74) < 1e-9, Sa['ppm'])
    api("window.__plano.goHoja(1)"); pg.wait_for_timeout(350)
    ok('y esta tiene 1:200', abs(S()['ppm'] - 19.685) < 1e-9, S()['ppm'])
    # hoja nueva en blanco: la escala cambia aunque no haya dibujo
    abre(); chip('1:100')
    ok('en una hoja vacía solo cambia la escala', abs(S()['ppm'] - 39.37) < 1e-9 and 'Escala de esta hoja: 1:100' in toast(), (S()['ppm'], toast()))
    abre()
    pg.locator('#dlg button:has-text("Meter todo en la hoja")').click(); pg.wait_for_timeout(350)
    ok('«Meter todo» sin dibujo avisa que no hay nada', 'Todavía no hay nada dibujado' in pg.inner_text('#dlg') and abs(S()['ppm'] - 39.37) < 1e-9, pg.inner_text('#dlg')[-250:])
    api("window.__plano.goHoja(0)"); pg.wait_for_timeout(300)

    # ---- 9) la Lista y el recorrido dan lo mismo con otra escala
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    R0 = api("window.__plano.rec()"); B_0 = api("window.__plano.bom()")
    abre(); chip('1:200')
    R1 = api("window.__plano.rec()")
    ok('el recorrido de tubería da los mismos metros (menos de 1 %)', abs(R1['tubo'] - R0['tubo']) / R0['tubo'] < .01 and len(R1['circuits']) == len(R0['circuits']), (R0['tubo'], R1['tubo']))
    ok('y los mismos circuitos con sus metros', all(abs(a['tubo'] - b['tubo']) / max(1, a['tubo']) < .02 for a, b in zip(R0['circuits'], R1['circuits'])), [(a['tubo'], b['tubo']) for a, b in zip(R0['circuits'], R1['circuits'])][:3])
    B_1 = api("window.__plano.bom()")
    def filas(B):
        out = {}
        for sec in B['sections']:
            for r in sec['rows']:
                if isinstance(r, dict): out[r['k']] = r['q']
        return out
    F0, F1 = filas(B_0), filas(B_1)
    ok('la Lista de materiales trae las mismas filas con las mismas cantidades', F0 == F1 and len(F0) > 5, [(k, F0.get(k), F1.get(k)) for k in F0 if F0.get(k) != F1.get(k)][:4])
    ok('sin errores de consola (computadora)', not e.errs, e.errs[:3])

    # ---- 10) pies y pulgadas: las escalas de arquitectura
    api("t=>window.__plano.load(t)", json.dumps(dict(plan, par=dict(plan.get('par') or {}, un='fi')))); pg.wait_for_timeout(300)
    abre()
    def chipx(txt): return pg.locator('#dlg').get_by_role('button', name='Escala ' + txt, exact=True)
    ok('en pies y pulgadas se ofrecen 1/4" = 1\' y compañía', all(chipx(x).count() == 1 for x in ('1/2" = 1\'', '1/4" = 1\'', '1/8" = 1\'', '1" = 20\'', '1" = 50\'')))
    ok('y las tres del escalímetro métrico, sin las demás de metros', all(chipx(x).count() == 1 for x in ('1:50', '1:75', '1:100')) and chipx('1:200').count() == 0)
    chipx('1/4" = 1\'').click(); pg.wait_for_timeout(420)
    ok('1/4" = 1\' es 1:48', abs(S()['ppm'] - 3937 / 48) < 1e-9, S()['ppm'])
    abre()
    ok('y queda marcada', 'Ahora: 1:48' in pg.inner_text('#dlg') and chipx('1/4" = 1\'').evaluate("b=>b.classList.contains('on')"))
    api("document.getElementById('dlg').hidden=true")
    e.b.close()

    # ---- 11) en el teléfono
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    api("document.querySelector('#hojas .ht.on').click()"); pg.wait_for_timeout(300)
    ok('en el teléfono el cuadro no se sale de la pantalla', api("(()=>{const b=document.querySelector('#dlg .box');return b.scrollWidth<=b.clientWidth+1})()"))
    ok('los botones de escala se ven (y el de meter todo)', api("(()=>{const bs=[...document.querySelectorAll('#dlg button[aria-label^=\"Escala \"]')];return bs.length===9&&bs.every(b=>b.getBoundingClientRect().width>20)})()"))
    api("document.querySelector('#dlg .box').scrollTop=0")
    api("document.querySelector('#dlg button[aria-label=\"Escala 1:100\"]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
    e.shot('hoja_escala_movil')
    pg.locator('#dlg button[aria-label="Escala 1:100"]').click(); pg.wait_for_timeout(450)
    ok('1:100 en el teléfono', abs(api("window.__plano.get().S.ppm") - 39.37) < 1e-9)
    e.shot('hoja_escala_movil_100')
    ok('sin errores de consola (teléfono)', not e.errs, e.errs[:3])
    e.b.close()

print('\nFALLAS:', len(fails))
for f in fails: print(' -', f)
