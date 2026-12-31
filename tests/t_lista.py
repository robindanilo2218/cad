"""«Armar de una lista» y «Gradas y vano»: la casa de ejemplo por renglones, niveles alineados, escalones, vano y clóset."""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

N = [0, 0]
def ok(c, t):
    N[0 if c else 1] += 1
    print(('PASS ' if c else 'FAIL ') + t)

L1 = "Lavandería 3.14, Bodega 3.14 x 2.44\nPasillo 1.22, Gradas, Pasillo 1.22 x 2.46\nCocina y sala x 3.05\nPatio x 2.44"
L2 = "Baño 3.14, Estudio 3.14 x 2.45\nPasillo 1.22, Gradas x 1.22 / Clóset, Pasillo 1.22 x 2.46\nDormitorio x 3.05"

with sync_playwright() as p:
    e = Ed(p, croquis=True).open(1200); pg = e.pg
    S = lambda: json.loads(pg.evaluate("window.__plano.state()"))
    nombres = lambda: [r['n'] for r in S()['rooms']]
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(600)

    # leer la lista
    A = pg.evaluate("t=>window.__plano.lsArma(t)", L1)
    ok(len(A['rooms']) == 7, '4 renglones dan 7 ambientes')
    R = {r['n'] + str(i): r for i, r in enumerate(A['rooms'])}
    gr = [r for r in A['rooms'] if r['tipo'] == 'gradas'][0]
    ok(abs(gr['w'] - 3.69) < .06, 'sin ancho escrito, las gradas toman lo que sobra de la fila (%.2f)' % gr['w'])
    ok([r['tipo'] for r in A['rooms']] == ['lavan', 'bodega', 'pasillo', 'gradas', 'pasillo', 'cocina', 'patio'], 'el nombre dice qué ambiente es')
    B = pg.evaluate("t=>window.__plano.lsArma(t)", "Dormitorio 2 3x3, Baño 1,5\nSala")
    ok(B['rooms'][0]['n'] == 'Dormitorio 2' and abs(B['rooms'][0]['w'] - 3) < .01, '«Dormitorio 2 3x3» es el nombre y la medida')
    ok(B['rooms'][1]['tipo'] == 'bano' and abs(B['rooms'][1]['w'] - 1.5) < .01, 'la coma decimal («1,5») no parte el ambiente')
    ft = pg.evaluate("""()=>{var s=JSON.parse(window.__plano.state());return window.__plano.lsArma("Sala 10'6 x 12")}""")
    ok(abs(ft['rooms'][0]['w'] - 3.2) < .01, "pies y pulgadas también (10'6 = 3.20 m)")

    # la pantalla y armar el primer nivel
    pg.evaluate("t=>window.__plano.lsOpen(t)", ''); pg.wait_for_timeout(300)
    ok(pg.locator('#sdg .dbfoot button').is_disabled(), 'sin nada escrito no deja armar')
    pg.click('#sdg .lsej'); pg.wait_for_timeout(200)
    ok('7 ambientes' in pg.locator('#sdg .lsres').inner_text(), 'el ejemplo se dibuja en la vista previa')
    pg.fill('#sdg .lstxt', L1); pg.wait_for_timeout(200)
    pg.click('#sdg .dbfoot button'); pg.wait_for_timeout(1200)
    s = S()
    ok(len(s['rooms']) == 7 and len(pg.evaluate("window.__plano.rmPolys()")) == 7, 'quedan 7 cuartos cerrados')
    ok(len(s['wins']) >= 8 and len(s['syms']) >= 15 and len(s['objs']) >= 8, 'con puertas y ventanas, luces y muebles')
    k = s['ppm']
    g1 = [o for o in s['objs'] if o['t'] == 'gra']
    ok(len(g1) == 1 and g1[0]['h'] / k <= 1.21 and g1[0].get('ns', 0) >= 13, 'gradas de 1.20 de ancho con sus escalones')
    ys = [n['y'] for n in s['nodes'].values()]
    ok(max(ys) < s.get('ph', 1100) - 250, 'la planta queda arriba de la leyenda')
    pg.evaluate("window.__plano.undo()") if pg.evaluate("!!window.__plano.undo") else pg.click('text=Deshacer')
    pg.wait_for_timeout(500)
    ok(len(S().get('rooms') or []) == 0, 'un solo «Deshacer» quita todo')
    pg.evaluate("t=>window.__plano.lsPoner(t)", L1); pg.wait_for_timeout(900)

    # copiar la del nivel de abajo y armar el segundo
    txt = pg.evaluate("window.__plano.lsTexto(0)")
    ok('Pasillo' in txt and 'Gradas sube' in txt and len(txt.split('\n')) == 4, 'la lista de un nivel se puede sacar de sus ambientes')
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(300)
    pg.evaluate("window.__plano.lsOpen('')"); pg.wait_for_timeout(300)
    pg.click('#sdg .lsabajo'); pg.wait_for_timeout(200)
    ok('7 ambientes' in pg.locator('#sdg .lsres').inner_text(), '«Copiar la del nivel de abajo» trae los 7')
    pg.fill('#sdg .lstxt', L2); pg.wait_for_timeout(200)
    pg.click('#sdg .dbfoot button'); pg.wait_for_timeout(1200)
    s2 = S(); g2 = [o for o in s2['objs'] if o['t'] == 'gra']
    ok(len(pg.evaluate("window.__plano.rmPolys()")) == 7 and 'Clóset' in nombres(), 'dos apilados con « / »: gradas y clóset')
    ok(len(g2) == 1 and abs(g2[0]['x'] / s2['ppm'] - g1[0]['x'] / k) < .25 and abs(g2[0]['y'] / s2['ppm'] - g1[0]['y'] / k) < .25,
       'las gradas quedan una encima de la otra')

    # gradas y vano
    c = pg.evaluate("window.__plano.grCalc(2.69,3.66,.25,2.1,.6)")
    ok(c['n'] == 15 and c['c'] <= .18 and abs(c['huellas'] * c['h'] - c['run']) < 1e-6, '15 contrahuellas de 18 cm o menos')
    ok(abs(c['cubre'] - .23) < .03 and abs(c['tarima'] - 1.40) < .04 and abs(c['vano'] + c['cubre'] - c['run']) < 1e-6,
       'techo de 8 pies: a ras se techa %.2f m, con tarima %.2f m' % (c['cubre'], c['tarima']))
    pg.evaluate("id=>window.__plano.grOpen(id)", g2[0]['id']); pg.wait_for_timeout(600)
    ok(pg.locator('#sdg .grb svg').count() >= 1 and 'Vano' in pg.locator('#sdg .grvano').inner_text(), 'la pantalla dibuja el corte y dice el vano')
    antes = pg.locator('#sdg .grtar').inner_text()
    pg.click('#sdg .seg:has-text("Tarima") button:has-text("0.8")'); pg.wait_for_timeout(300)
    ok(pg.locator('#sdg .grtar').inner_text() != antes, 'al subir la tarima cambia lo que se aprovecha')
    pg.click('#sdg .seg:has-text("Tarima") button:has-text("0.6")'); pg.wait_for_timeout(300)
    area = lambda n: [abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q['p'], q['p'][1:] + q['p'][:1])) / 2) / S()['ppm'] ** 2 for q in pg.evaluate("window.__plano.rmPolys()") if q['n'] == n][0]
    c0, g0 = area('Clóset'), area('Gradas')
    pg.click('#sdg .grclo'); pg.wait_for_timeout(900)
    c1, g3 = area('Clóset'), area('Gradas')
    ok(c1 > c0 + 1.2 and g3 < g0 - 1.2, 'el clóset gana lo que no necesita vano (%.2f → %.2f m²)' % (c0, c1))
    s3 = S(); vano = [o for o in s3['objs'] if o['t'] == 'vano']; tar = [o for o in s3['objs'] if (o.get('n') or '').startswith('Tarima')]
    ok(len(vano) == 1 and len(tar) == 1 and abs(tar[0].get('az', 0) - .6) < .01, 'quedan dibujados el vano y la tarima a 60 cm')
    ok(len(pg.evaluate("window.__plano.rmPolys()")) == 7, 'no se pierde ningún cuarto')
    ok(pg.evaluate("window.__plano.state().indexOf('\"vano\"')>0"), 'se guarda con el plano')
    pg.reload(); pg.wait_for_timeout(1500)
    ok(len([o for o in S()['objs'] if o['t'] == 'vano']) == 1, 'y sigue ahí al volver a abrir')

    # los otros botones: desde «Armar ambiente», el vano, los escalones y el inspector
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(700)
    pg.evaluate("window.__plano.armOpen()"); pg.wait_for_timeout(400)
    pg.click('#sdg .armlista'); pg.wait_for_timeout(400)
    ok(pg.locator('#sdg .lstxt').count() == 1, '«Armar varios de una lista» abre la lista')
    pg.fill('#sdg .lstxt', "Pasillo 1.2, Gradas x 2.4"); pg.click('#sdg .dbfoot button'); pg.wait_for_timeout(900)
    gr = [o for o in S()['objs'] if o['t'] == 'gra'][0]
    pg.evaluate("id=>window.__plano.grOpen(id)", gr['id']); pg.wait_for_timeout(500)
    pg.click('#sdg .grmar'); pg.wait_for_timeout(700)
    ok(len([o for o in S()['objs'] if o['t'] == 'vano']) == 1, '«Marcar el vano» dibuja el hueco de la losa')
    pg.evaluate("id=>window.__plano.grOpen(id)", gr['id']); pg.wait_for_timeout(500)
    pg.fill('#sdg .armrow input >> nth=2', '3'); pg.press('#sdg .armrow input >> nth=2', 'Tab'); pg.wait_for_timeout(300)
    pg.click('#sdg .gresc'); pg.wait_for_timeout(700)
    g9 = [o for o in S()['objs'] if o['t'] == 'gra'][0]
    ok(abs(g9['w'] / S()['ppm'] - 3) < .02 and g9['ns'] >= 13, '«Poner estos escalones» cambia el largo y las huellas')

    ok(not e.errs, 'sin errores en la consola %s' % e.errs[:3])
    e.b.close()

    # la casa de ejemplo (en pies): la lista de cada nivel vuelve a dar sus ambientes, y el clóset del tercer piso
    e2 = Ed(p, croquis=False).open(1500); pg = e2.pg
    for i, n in enumerate(['Planta baja', 'Segundo piso', 'Tercer piso']):
        pg.evaluate('window.__plano.goHoja(%d)' % i); pg.wait_for_timeout(500)
        A = pg.evaluate("t=>window.__plano.lsArma(t)", pg.evaluate("window.__plano.lsTexto(%d)" % i))
        hay = sorted(r['n'] for r in json.loads(pg.evaluate("window.__plano.state()"))['rooms'])
        sale = sorted(r['n'] for r in A['rooms'])
        ok(len(sale) == len(hay) and all(not any(c in x for c in '"\'') for x in sale), '%s: su lista da %d ambientes con sus medidas (no en el nombre)' % (n, len(hay)))
    pg.evaluate('window.__plano.goHoja(2)'); pg.wait_for_timeout(600)
    s = json.loads(pg.evaluate("window.__plano.state()"))
    pg.evaluate("id=>window.__plano.grOpen(id)", [o for o in s['objs'] if o['t'] == 'gra'][0]['id']); pg.wait_for_timeout(600)
    ok(pg.locator('#sdg .grdest').count() == 0, 'en el tercer piso el vano va ahí mismo (el sótano no cuenta como el de arriba)')
    pg.click('#sdg .grclo'); pg.wait_for_timeout(1000)
    ok('sumada a «Clóset»' in pg.locator('#toast').inner_text(), 'casa de ejemplo: la parte sin vano pasa al clóset')
    for k in range(3):
        pg.evaluate("window.__plano.blank()") if k == 0 else pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(700)
        pg.evaluate("window.__plano.lsOpen()"); pg.wait_for_timeout(300)
        pg.click('#sdg .lsej'); pg.wait_for_timeout(200); pg.click('#sdg .dbfoot button'); pg.wait_for_timeout(1200)
    s = json.loads(pg.evaluate("window.__plano.state()"))
    ok([r['n'] for r in s['rooms']] == ['Baño', 'Estudio', 'Pasillo', 'Gradas', 'Clóset', 'Pasillo 2', 'Dormitorio'], 'tres «Ver un ejemplo» + «Armar todo» levantan los tres niveles')
    g = [o for o in s['objs'] if o['t'] == 'gra'][0]
    ok(abs(g['w'] / s['ppm'] - 3.66) < .05, 'con las gradas de 12 pies (%.2f m)' % (g['w'] / s['ppm']))
    donde = []
    for i in range(3):
        pg.evaluate('window.__plano.goHoja(%d)' % i); pg.wait_for_timeout(400)
        s = json.loads(pg.evaluate("window.__plano.state()")); o = [o for o in s['objs'] if o['t'] == 'gra'][0]
        donde.append((o['x'] / s['ppm'], o['y'] / s['ppm']))
    ok(all(abs(x - donde[0][0]) < .1 and abs(y - donde[0][1]) < .1 for x, y in donde), 'aunque los renglones midan distinto, las gradas calzan en los tres pisos')
    ok(not e2.errs, 'sin errores en la consola (ejemplo) %s' % e2.errs[:3])
    e2.b.close()
    # escalera que da la vuelta: si arriba sube al revés, va en la otra mitad
    e2 = Ed(p, croquis=True).open(1200); pg = e2.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(700)
    pg.evaluate("t=>window.__plano.lsPoner(t)", "Pasillo 1.2, Gradas sube izquierda x 2.45"); pg.wait_for_timeout(1000)
    pg.evaluate("window.__plano.addHoja(false)"); pg.wait_for_timeout(500)
    pg.evaluate("t=>window.__plano.lsPoner(t)", "Pasillo 1.2, Gradas sube derecha x 2.45"); pg.wait_for_timeout(1000)
    def pieza(i):
        pg.evaluate('window.__plano.goHoja(%d)' % i); pg.wait_for_timeout(400)
        s = json.loads(pg.evaluate("window.__plano.state()")); o = [o for o in s['objs'] if o['t'] == 'gra'][0]
        return o['x'] / s['ppm'], o['y'] / s['ppm'], o.get('fl', 0)
    g1, g2 = pieza(0), pieza(1)
    ok(abs(abs(g2[1] - g1[1]) - 1.2) < .2 and g1[2] != g2[2], 'sube al revés: queda al lado (%.2f m), no encima' % abs(g2[1] - g1[1]))
    ok(not e2.errs, 'sin errores en la consola (vuelta) %s' % e2.errs[:3])
    e2.b.close()
print('%d PASS, %d FAIL' % tuple(N))
