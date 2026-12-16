import sys, json, re, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def abrir_ajustes(pg):
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)

def unidad(pg, texto):
    pg.locator('#dlg .box button', has_text=re.compile('^%s$' % re.escape(texto))).first.click(); pg.wait_for_timeout(180)

def decimales(pg, n):
    pg.locator('#dlg .box .acts.l button', has_text=re.compile('^%d$' % n)).first.click(); pg.wait_for_timeout(150)

def cerrar(pg):
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    if pg.locator('#dlg').is_visible():
        pg.evaluate("document.getElementById('dlg').hidden=true")

def cargar(pg, e, dims, extra=None):
    st = e.S()
    st['dims'] = dims
    if extra: st.update(extra)
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)

def textos(e): return [d.get('s') for d in e.S()['dims']]

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ppm = e.S()['ppm']

    # =========== 1) la tarjeta del mueble dice lo mismo que el título y la pastilla, en cada unidad
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(150)
    oid = pg.evaluate("window.__plano.objAdd('tina', 300, 300)")
    st = e.S()
    for o in st['objs']:
        if o['id'] == oid: o['w'] = round(1.447 * ppm, 1); o['h'] = round(1.457 * ppm, 1)
    st['par'] = {'dc': 3}
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)
    pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
    campos = lambda: pg.evaluate("""()=>{const a=document.querySelector('#insp input[aria-label^="Ancho"]'),l=document.querySelector('#insp input[aria-label^="Largo"]');return [a&&a.value,l&&l.value]}""")
    titulo = lambda: pg.inner_text('#insp .ti')
    c = campos()
    ok('en metros la tarjeta dice 1.447 × 1.457 (y no 0.013)', c == ['1.447', '1.457'], c)
    ok('y es lo mismo que dice el título', '1.447 m × 1.457 m' in titulo(), titulo())
    e.shot('mueble_tarjeta_m')

    for un, boton in (('cm', 'Centímetros'), ('mm', 'Milímetros'), ('ft', 'Pies'), ('in', 'Pulgadas'), ('fi', 'Pies y pulgadas'), ('m', 'Metros')):
        abrir_ajustes(pg); unidad(pg, boton); cerrar(pg)
        pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
        c = campos(); t = titulo().replace('\n', ' ')
        ok('unidad %s: los dos campos traen un tamaño de verdad %s' % (un, c), c[0] and c[1] and float(re.match(r"[\d.]+", c[0]).group(0)) > 0.9 and float(re.match(r"[\d.]+", c[1]).group(0)) > 0.9, c)
        ok('unidad %s: los campos dicen lo mismo que el título' % un, c[0] in t and c[1] in t, (c, t))

    # escribir en la tarjeta deja ese tamaño, en cada unidad
    for boton, txt, esp_m in (('Metros', '2', 2.0), ('Pies', '5', 1.524), ('Pulgadas', '60', 1.524), ('Pies y pulgadas', "6' 3\"", 1.905), ('Centímetros', '150', 1.5)):
        abrir_ajustes(pg); unidad(pg, boton); cerrar(pg)
        pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
        A = pg.locator('#insp input[aria-label^="Ancho"]')
        A.fill(txt); A.dispatch_event('change'); pg.wait_for_timeout(250)
        w = [o for o in e.S()['objs'] if o['id'] == oid][0]['w'] / ppm
        ok('escribir %s en %s deja el ancho en %.3f m' % (txt, boton, esp_m), abs(w - esp_m) < 0.004, w)
        pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(200)
        c = campos(); t = titulo()
        ok('   y la tarjeta lo vuelve a decir igual que el título (%s)' % boton, c[0] in t.replace('\n', ' '), (c, t))

    # =========== 2) las cotas siguen a la unidad
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    st = e.S(); st['par'] = {'m': 6, 'mar': 10}
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)
    ok('el plano de las pruebas empieza en metros con 2 decimales', pg.evaluate("window.__plano.unidad()") == {'un': 'm', 'dc': 2, 'zc': False, 'ab': 'm'})
    ppm = e.S()['ppm']
    def D(i, x1, y1, L_m, s, **k):
        d = {'id': 'dx%d' % i, 'x1': x1, 'y1': y1, 'x2': round(x1 + L_m * ppm, 2), 'y2': y1, 's': s, 'sz': 16}
        d.update(k); return d
    dims = [D(1, 100, 100, 3.4567, '3.46 m'),                 # lo de siempre: dice lo que mide
            D(2, 100, 140, 2.5, '2.5 m libre'),               # con «libre»
            D(3, 100, 180, 4.1, '4.1 m ext.'),                # con «ext.»
            D(4, 100, 220, 1.2, '9 m'),                       # lo escribí yo: no coincide con el dibujo
            D(5, 100, 260, 2, 'ancho libre'),                 # no es un largo
            D(6, 100, 300, 3.2, '320')]                       # un número solo en un plano en metros: son cm
    cargar(pg, e, dims)
    antes = textos(e)
    ok('al principio las cotas están en metros', antes[0] == '3.46 m' and antes[1] == '2.5 m libre', antes)

    abrir_ajustes(pg); unidad(pg, 'Pies y pulgadas')
    t = textos(e)
    ok("pies y pulgadas: 3.4567 m se escribe 11' 4 1/8\"", t[0] == "11' 4 1/8\"", t[0])
    ok("conserva «libre»: 2.5 m = 8' 2 3/8\" libre", t[1] == "8' 2 3/8\" libre", t[1])
    ok("conserva «ext.»: 4.1 m = 13' 5 3/8\" ext.", t[2] == "13' 5 3/8\" ext.", t[2])
    ok("lo escrito a mano (9 m) pasa tal cual: 29' 6 3/8\"", t[3] == "29' 6 3/8\"", t[3])
    ok('lo que no es un largo no se toca', t[4] == 'ancho libre', t[4])
    ok('un 320 solo en metros era 3.2 m: ahora 10\' 6"', t[5] == "10' 6\"", t[5])
    ok('aparece el aviso con Deshacer', 'pasaron a pies y pulgadas' in pg.inner_text('#toast') and 'Deshacer' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ok('y el cuadro de Ajustes también lo dice (el aviso de arriba queda tapado)', pg.locator('#dlg .ajok').count() == 1 and 'pasaron a pies y pulgadas' in pg.inner_text('#dlg .ajok'), pg.locator('#dlg .ajok').count())

    unidad(pg, 'Pies')
    t = textos(e)
    ok('a pies: 11.34 ft', t[0] == '11.34 ft', t[0])
    ok('a pies sigue con «libre» y «ext.»', t[1] == '8.2 ft libre' and t[2] == '13.45 ft ext.', t[1:3])
    unidad(pg, 'Pulgadas')
    t = textos(e)
    ok('a pulgadas: 136 1/8 in', t[0] == '136 1/8 in', t[0])
    unidad(pg, 'Milímetros')
    t = textos(e)
    ok('a milímetros: 3457 mm', t[0] == '3457 mm', t[0])
    unidad(pg, 'Centímetros')
    t = textos(e)
    ok('a centímetros: 345.7 cm', t[0] == '345.7 cm', t[0])
    unidad(pg, 'Metros')
    t = textos(e)
    ok('de vuelta a metros: 3.46 m como al principio', t[0] == '3.46 m' and t[1] == '2.5 m libre' and t[2] == '4.1 m ext.', t[:3])
    ok('lo escrito a mano da la vuelta completa (9 m)', t[3] == '9 m', t[3])
    ok('el 320 quedó en 3.2 m', t[5] == '3.2 m', t[5])
    ok('y lo que no era un largo sigue igual', t[4] == 'ancho libre', t[4])

    # decimales y ceros: se reescriben solas
    decimales(pg, 3)
    t = textos(e)
    ok('con 3 decimales: 3.457 m (sale del dibujo, sin perder nada)', t[0] == '3.457 m', t[0])
    decimales(pg, 0)
    t = textos(e)
    ok('con 0 decimales: 3 m', t[0] == '3 m', t[0])
    decimales(pg, 2)
    t = textos(e)
    ok('otra vez 2 decimales: 3.46 m', t[0] == '3.46 m', t[0])
    # ceros al final
    unidad(pg, 'Con ceros')
    t = textos(e)
    ok('con ceros al final: 2.50 m libre', t[1] == '2.50 m libre', t[1])
    unidad(pg, 'Sin ceros')
    ok('y sin ceros otra vez: 2.5 m libre', textos(e)[1] == '2.5 m libre', textos(e)[1])
    cerrar(pg)

    abrir_ajustes(pg)
    ok('al abrir Ajustes otra vez ya no queda el aviso de antes', pg.locator('#dlg .ajok').count() == 0)
    cerrar(pg)
    # Deshacer deja la unidad y las cotas como estaban, en un solo paso
    antes = textos(e)
    abrir_ajustes(pg); unidad(pg, 'Pies y pulgadas'); cerrar(pg)
    ok('cambió la unidad y las cotas', textos(e)[0] != antes[0] and e.S()['par'].get('un') == 'fi', textos(e))
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('un solo Deshacer vuelve la unidad', e.S().get('par', {}).get('un') in (None, 'm'), e.S().get('par'))
    ok('y las cotas', textos(e) == antes, textos(e))

    # el dibujo no se mueve
    st = e.S()
    ok('las cotas no cambiaron de lugar ni de largo', all(abs((d['x2'] - d['x1']) - [q for q in dims if q['id'] == d['id']][0]['x2'] + [q for q in dims if q['id'] == d['id']][0]['x1']) < 0.01 for d in st['dims']))

    # =========== 3) un plano hecho con el modo fácil (IA): sus cotas salen en la unidad del plano
    t1 = {'formato': 'plano-facil', 'nombre': 'Casa', 'unidad': 'ft', 'medidas': 'interiores', 'grueso': 0.48, 'techo': 8,
          'cuartos': [{'nombre': 'Lavandería', 'x': 0, 'y': 0, 'ancho': "10' 6\"", 'largo': 8},
                      {'nombre': 'Bodega', 'x': 10.98, 'y': 0, 'ancho': "12' 2 1/2\"", 'largo': "8' 0\"", 'techo': 7.5}],
          'cotas': [{'de': [0, -1], 'a': [10.5, -1]}, {'de': [0, 9], 'a': [3.25, 9], 'texto': 'ancho libre'}, {'de': [11, 9], 'a': [20, 9], 'texto': "9'"}]}
    r = pg.evaluate("t=>window.__plano.facil(t)", json.dumps(t1))
    ok('el plano fácil abre', r['ok'] == 1, r)
    pg.evaluate("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(350)
    st = e.S()
    ok('la ficha saca las cotas en pies: 10.5 ft, lo escrito (ancho libre) y 9\'', [d['s'] for d in st['dims']][:3] == ['10.5 ft', 'ancho libre', "9'"], [d['s'] for d in st['dims']])
    abrir_ajustes(pg); unidad(pg, 'Metros'); cerrar(pg)
    st2 = e.S()
    t = [d['s'] for d in st2['dims']]
    ok('al pasar a metros las cotas ya no se quedan en pies', t[0] == '3.2 m' and t[2] == '2.74 m', t)
    ok('la que no es un largo se queda como la escribió', t[1] == 'ancho libre', t)
    ok('y las demás cotas del plano también (ninguna con comillas)', all("'" not in (d.get('s') or '') and '"' not in (d.get('s') or '') for d in st2['dims']), t)
    ok('el subtítulo de la hoja dice metros', any('medidas en metros' in (x.get('s') or '') for x in st2['txts']), [x['s'] for x in st2['txts']])
    e.shot('cotas_pasaron_a_metros')
    abrir_ajustes(pg); unidad(pg, 'Pies y pulgadas'); cerrar(pg)
    t = [d['s'] for d in e.S()['dims']]
    ok('y de vuelta a pies y pulgadas queda como al principio', t[0] == "10' 6\"" and t[2] == "9'", t)

    # =========== 4) los cuartos armados ya traen cotas en la unidad de ahora
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    abrir_ajustes(pg); unidad(pg, 'Pulgadas'); cerrar(pg)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(200)
    abrir_ajustes(pg); unidad(pg, 'Metros'); cerrar(pg)
    dd = e.S()['dims']
    ok('sin cotas viejas que se queden en pulgadas', all(not re.search(r'\bin\b|"', d.get('s') or '') for d in dd), [d.get('s') for d in dd])

    # =========== 5) un machote guardado en pies, puesto en un plano en metros, trae sus cotas en metros
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    st = e.S(); st['par'] = {'m': 6, 'mar': 10, 'un': 'ft'}
    ppm = st['ppm']
    st['dims'] = [{'id': 'm1', 'x1': 100, 'y1': 100, 'x2': round(100 + 3.2004 * ppm, 2), 'y2': 100, 's': '10.5 ft', 'sz': 16},
                  {'id': 'm2', 'x1': 100, 'y1': 140, 'x2': round(100 + 2.7432 * ppm, 2), 'y2': 140, 's': '9 ft libre', 'sz': 16},
                  {'id': 'm3', 'x1': 100, 'y1': 180, 'x2': round(100 + 2 * ppm, 2), 'y2': 180, 's': 'ancho libre', 'sz': 16}]
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.selmulti([{kind:'dim',id:'m1'},{kind:'dim',id:'m2'},{kind:'dim',id:'m3'}])"); pg.wait_for_timeout(200)
    r = pg.evaluate("window.__plano.macSave('Cotas en pies')"); pg.wait_for_timeout(250)
    ok('el machote con cotas en pies se guarda', r.get('ok') is True, r)
    mid = [x['id'] for x in pg.evaluate("window.__plano.mac()")['items'] if x['name'] == 'Cotas en pies'][0]
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    st = e.S(); st['par'] = {'m': 6, 'mar': 10}
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)
    pg.evaluate("(id)=>window.__plano.macPut(id)", mid); pg.wait_for_timeout(300)
    t = sorted(d['s'] for d in e.S()['dims'])
    ok('en un plano en metros el machote pone 3.2 m, 2.74 m libre y deja lo que no es largo', t == ['2.74 m libre', '3.2 m', 'ancho libre'], t)

    print('LISTO')
