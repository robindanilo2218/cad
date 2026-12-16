import sys, json, re, math, random; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def abrir_ajustes(pg):
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)

def unidad(pg, texto):
    pg.locator('#dlg .box button', has_text=re.compile('^%s$' % re.escape(texto))).first.click(); pg.wait_for_timeout(180)

def cerrar(pg):
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    if pg.locator('#dlg').is_visible():
        pg.evaluate("document.getElementById('dlg').hidden=true")

def fila(pg, label):
    """los botones de una fila de Ajustes: [(texto, activo)] o None si la fila no está"""
    return pg.evaluate("""(l)=>{const r=[...document.querySelectorAll('#dlg .ajr')].find(x=>x.querySelector('.sec')&&x.querySelector('.sec').textContent===l);
      return r?[...r.querySelectorAll('button')].map(b=>[b.textContent,b.classList.contains('on')]):null}""", label)

def fr_btn(pg, texto):
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Pulgadas en fracciones')).locator('button', has_text=re.compile('^%s$' % re.escape(texto))).first.click(); pg.wait_for_timeout(180)

def textos(e): return [d.get('s') for d in e.S()['dims']]

def ref(m, un, fr, suf=True):
    """lo mismo que debe salir, escrito aparte (en Python)"""
    n = int(math.floor(abs(m) / 0.0254 * fr + 1e-9 + 0.5))
    sg = '-' if (m < 0 and n > 0) else ''
    whole, num = divmod(n, fr)
    fx = ''
    if num:
        g = math.gcd(num, fr); fx = '%d/%d' % (num // g, fr // g)
    if un == 'fi':
        ft, inch = divmod(whole, 12)
        if not inch and not fx: return "%s%d'" % (sg, ft)
        body = (str(inch) + (' ' + fx if fx else '')) if inch else fx
        return "%s%d' %s\"" % (sg, ft, body)
    t = (str(whole) + (' ' + fx if fx else '')) if whole else (fx or '0')
    return sg + (t + ' in' if suf else t)

def cargar(pg, e, par, extra=None):
    st = e.S(); st['par'] = par
    if extra: st.update(extra)
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(200)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ppm = e.S()['ppm']

    # =========== 1) el formato: pies y pulgadas y pulgadas salen en fracciones, reducidas, por defecto en 1/8
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'fi'})
    lt = lambda m: pg.evaluate("(u)=>window.__plano.lenText(u)", m * ppm)
    casos = [(3.5, "11' 5 3/4\""), (3.2004, "10' 6\""), (0.3048, "1'"), (0.0127, "0' 1/2\""), (0.0, "0'"), (1.5240, "5'"),
             (3.3, "10' 9 7/8\""), (0.3048 - 0.0001, "1'"), (0.0254 * 5.5 + 0.3048 * 21, "21' 5 1/2\""), (0.3048 * 21 + 0.0254 / 4, "21' 1/4\""),
             (0.3048 * 4 + 0.0254 * 8, "4' 8\""), (0.3048 * 20 + 0.0254 / 2, "20' 1/2\"")]
    mal = [(m, lt(m), esp) for m, esp in casos if lt(m) != esp]
    ok("pies y pulgadas como magicplan: 11' 5 3/4\", 10' 6\", 5' (pies justos solos), 20' 1/2\", 4' 8\"", not mal, mal)
    ok('y no se guarda nada en el plano (1/8 es lo de siempre)', 'fr' not in e.S()['par'], e.S()['par'])
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'in'})
    lt2 = [lt(3.5), lt(0.0127), lt(0), lt(0.0254 * 12)]
    ok('pulgadas por defecto: 137 3/4 in, 1/2 in, 0 in, 12 in', lt2 == ['137 3/4 in', '1/2 in', '0 in', '12 in'], lt2)

    # contra un cálculo hecho aparte, en las dos unidades y los cuatro tamaños de fracción
    random.seed(11)
    vals = [random.uniform(0.001, 40) for _ in range(120)] + [0.0254 * k / 16 for k in range(0, 40)] + [0.3048 * k + 0.0254 * 11.97 for k in range(1, 6)]
    mal = []
    for un in ('fi', 'in'):
        for fr in (2, 4, 8, 16):
            cargar(pg, e, {'m': 6, 'mar': 10, 'un': un, 'fr': fr})
            res = pg.evaluate("(vs)=>vs.map(m=>window.__plano.lenText(m*%s))" % ppm, vals)
            for m, r in zip(vals, res):
                if r != ref(m, un, fr): mal.append((un, fr, m, r, ref(m, un, fr)))
    ok('1/2, 1/4, 1/8 y 1/16, en pies y pulgadas y en pulgadas: %d valores iguales al cálculo aparte' % (len(vals) * 8), not mal, mal[:4])

    # lo que sale se puede volver a escribir y da lo mismo (dentro de media fracción)
    mal = []
    for un in ('fi', 'in'):
        for fr in (2, 4, 8, 16):
            cargar(pg, e, {'m': 6, 'mar': 10, 'un': un, 'fr': fr})
            res = pg.evaluate("""(vs)=>vs.map(m=>{const t=window.__plano.lenText(m*%s);const b=window.__plano.parseLen(t);return [t,b]})""" % ppm, vals[:80])
            for m, (t, b) in zip(vals[:80], res):
                if b is None or abs(b - m) > 0.0254 / fr / 2 + 1e-6: mal.append((un, fr, m, t, b))
    ok('lo que se ve se vuelve a leer: el número de vuelta cae a media fracción', not mal, mal[:4])

    # fuera de pulgadas no cambia nada, aunque el plano traiga fracciones guardadas
    cargar(pg, e, {'m': 6, 'mar': 10, 'fr': 4})
    ok('en metros las fracciones no cuentan (3.5 m)', lt(3.5) == '3.5 m' and lt(0.456) == '0.46 m', lt(3.5))
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'ft', 'fr': 4})
    ok('en pies tampoco (11.48 ft)', lt(3.5) == '11.48 ft', lt(3.5))
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'cm'})
    ok('ni en centímetros (350 cm)', lt(3.5) == '350 cm', lt(3.5))

    # lo guardado: 1/8 no se guarda, lo raro se limpia, 0 (decimales) y 16 sí se guardan
    for par, esp in (({'un': 'fi', 'fr': 8}, None), ({'un': 'fi', 'fr': 16}, 16), ({'un': 'fi', 'fr': 0}, 0), ({'un': 'fi', 'fr': 5}, None),
                     ({'un': 'in', 'fr': 'x'}, None), ({'un': 'fi', 'fr': 3.5}, None), ({'un': 'fi'}, None)):
        cargar(pg, e, dict(par, m=6, mar=10))
        got = e.S()['par'].get('fr', None)
        ok('plano con %s se guarda con fr=%s' % (par, esp), got == esp, got)

    # =========== 2) el cuadro de Ajustes
    cargar(pg, e, {'m': 6, 'mar': 10})
    abrir_ajustes(pg)
    ok('en metros no hay fila de fracciones', fila(pg, 'Pulgadas en fracciones') is None)
    ok('en metros sí están Decimales y Ceros al final', fila(pg, 'Decimales') is not None and fila(pg, 'Ceros al final') is not None)
    unidad(pg, 'Pies y pulgadas')
    f = fila(pg, 'Pulgadas en fracciones')
    ok('en pies y pulgadas aparece la fila: 1/2, 1/4, 1/8, 1/16 y Decimales', f and [x[0] for x in f] == ['1/2', '1/4', '1/8', '1/16', 'Decimales'], f)
    ok('la que está activa es 1/8', f and [x[0] for x in f if x[1]] == ['1/8'], f)
    ok('con fracciones se esconden Decimales y Ceros al final (no hacen falta)', fila(pg, 'Decimales') is None and fila(pg, 'Ceros al final') is None)
    ok("el ejemplo dice 11' 5 3/4\" · 1' 5 3/4\" · 40' 6\"", all(x in pg.inner_text('#dlg .ajex') for x in ("11' 5 3/4\"", "1' 5 3/4\"", "40' 6\"")), pg.inner_text('#dlg .ajex'))
    ok('la ayuda enseña a escribir con fracción', '12\' 6 1/2"' in pg.inner_text('#dlg .box'), '')
    e.shot('ajustes_fracciones')
    fr_btn(pg, '1/16')
    ok('1/16: se guarda fr=16 y el ejemplo cambia', e.S()['par'].get('fr') == 16 and "11' 5 13/16\"" in pg.inner_text('#dlg .ajex'), (e.S()['par'], pg.inner_text('#dlg .ajex')))
    fr_btn(pg, '1/2')
    ok("1/2: el ejemplo (0.45 m) pasa a 1' 5 1/2\"", "1' 5 1/2\"" in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    fr_btn(pg, '1/8')
    ok('volver a 1/8 deja el plano sin fr guardado', 'fr' not in e.S()['par'], e.S()['par'])
    fr_btn(pg, 'Decimales')
    ok('«Decimales»: se guarda fr=0 y vuelven las filas Decimales y Ceros', e.S()['par'].get('fr') == 0 and fila(pg, 'Decimales') is not None and fila(pg, 'Ceros al final') is not None, (e.S()['par'], fila(pg, 'Decimales')))
    ok("con decimales el ejemplo vuelve a 11' 5.8\"", "11' 5.8\"" in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    unidad(pg, 'Pulgadas')
    ok('pulgadas también tiene la fila de fracciones y recuerda Decimales', fila(pg, 'Pulgadas en fracciones') is not None and [x[0] for x in fila(pg, 'Pulgadas en fracciones') if x[1]] == ['Decimales'], fila(pg, 'Pulgadas en fracciones'))
    ok('y sale como decimales (137.8 in)', '137.8 in' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    fr_btn(pg, '1/4')
    ok('pulgadas en 1/4: 137 3/4 in', '137 3/4 in' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    unidad(pg, 'Pies')
    ok('en pies no hay fila de fracciones', fila(pg, 'Pulgadas en fracciones') is None)
    ok('y el ejemplo es 11.48 ft', '11.48 ft' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    unidad(pg, 'Pies y pulgadas')
    ok('de vuelta a pies y pulgadas sigue 1/4 (se acuerda)', [x[0] for x in fila(pg, 'Pulgadas en fracciones') if x[1]] == ['1/4'], fila(pg, 'Pulgadas en fracciones'))
    cerrar(pg)

    # =========== 3) la tarjeta del mueble: escribir con fracción y que lo vuelva a decir igual
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'fi'})
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(150)
    oid = pg.evaluate("window.__plano.objAdd('tina', 300, 300)")
    pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
    A = pg.locator('#insp input[aria-label^="Ancho"]'); L = pg.locator('#insp input[aria-label^="Largo"]')
    ok('el campo se escribe con teclado de texto (para poder poner \' " y /)', A.get_attribute('inputmode') == 'text', A.get_attribute('inputmode'))
    for txt, esp_m, vuelve in (("4' 9 3/4\"", 4 * .3048 + 9.75 * .0254, "4' 9 3/4\""), ("5' 1/4\"", 5 * .3048 + .0254 / 4, "5' 1/4\""),
                               ("5' 0 1/2\"", 5 * .3048 + .5 * .0254, "5' 1/2\""), ("4' 5.3\"", 4 * .3048 + 5.3 * .0254, "4' 5 1/4\"")):
        A.fill(txt); A.dispatch_event('change'); pg.wait_for_timeout(250)
        w = [o for o in e.S()['objs'] if o['id'] == oid][0]['w'] / ppm
        pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(200)
        v = pg.locator('#insp input[aria-label^="Ancho"]').input_value()
        t = pg.inner_text('#insp .ti').replace('\n', ' ')
        ok('escribir %s deja el ancho en %.4f m y la tarjeta dice %s' % (txt, esp_m, vuelve), abs(w - esp_m) < 0.002 and v == vuelve, (w, v))
        ok('   y el título dice lo mismo que la tarjeta', v in t, (v, t))
    e.shot('mueble_fracciones')
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'in'}, None)
    pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
    A = pg.locator('#insp input[aria-label^="Ancho"]')
    ok('en pulgadas con fracciones también teclado de texto', A.get_attribute('inputmode') == 'text', A.get_attribute('inputmode'))
    A.fill('60 3/4'); A.dispatch_event('change'); pg.wait_for_timeout(250)
    w = [o for o in e.S()['objs'] if o['id'] == oid][0]['w'] / ppm
    ok('60 3/4 in = %.4f m' % (60.75 * .0254), abs(w - 60.75 * .0254) < .002, w)
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'in', 'fr': 0}, None)
    pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
    ok('en pulgadas con decimales, teclado numérico', pg.locator('#insp input[aria-label^="Ancho"]').get_attribute('inputmode') == 'decimal')
    cargar(pg, e, {'m': 6, 'mar': 10})
    pg.evaluate("(id)=>window.__plano.selone('obj', id)", oid); pg.wait_for_timeout(250)
    ok('en metros, teclado numérico', pg.locator('#insp input[aria-label^="Ancho"]').get_attribute('inputmode') == 'decimal')

    # =========== 4) las cotas ya escritas siguen a las fracciones (y «Atrás» las deja como estaban)
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ppm = e.S()['ppm']
    g = 3.3 * ppm      # 3.3 m = 10' 9.92"
    dims = [{'id': 'd1', 'x1': 100, 'y1': 100, 'x2': 100 + g, 'y2': 100, 's': "10' 9 7/8\""},
            {'id': 'd2', 'x1': 100, 'y1': 200, 'x2': 100 + g, 'y2': 200, 's': "10' 9 7/8\" libre"},
            {'id': 'd3', 'x1': 100, 'y1': 300, 'x2': 100 + g, 'y2': 300, 's': "12' 6 1/4\""},
            {'id': 'd4', 'x1': 100, 'y1': 400, 'x2': 100 + g, 'y2': 400, 's': 'ancho libre'}]
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'fi'}, {'dims': dims})
    antes = textos(e)
    abrir_ajustes(pg); fr_btn(pg, '1/16')
    t = textos(e)
    ok('1/16: lo que decía lo mismo que el dibujo se escribe desde el dibujo', t[0] == "10' 9 15/16\"" and t[1] == "10' 9 15/16\" libre", t)
    ok('1/16: lo escrito a mano conserva su valor (12\' 6 1/4")', t[2] == "12' 6 1/4\"", t)
    ok('lo que no es un largo no se toca', t[3] == 'ancho libre', t)
    ok('el cuadro dice cuántas medidas cambiaron', 'medidas' in pg.inner_text('#dlg .ajok') and 'actualizaron' in pg.inner_text('#dlg .ajok'), pg.inner_text('#dlg .box'))
    fr_btn(pg, '1/2')
    t = textos(e)
    ok('1/2: 10\' 10" y lo escrito a mano pasa a 12\' 6 1/2" (la media más cercana)', t[0] == "10' 10\"" and t[2] == "12' 6 1/2\"", t)
    fr_btn(pg, 'Decimales')
    t = textos(e)
    ok("decimales: 10' 9.9\" y lo escrito a mano 12' 6.3\"", t[0] == "10' 9.9\"" and t[1] == "10' 9.9\" libre", t)
    pg.keyboard.press('Escape'); cerrar(pg)
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    ok('«Atrás» deshace un solo cambio (de decimales a 1/2)', textos(e)[0] == "10' 10\"", textos(e))
    for _ in range(2): pg.click('#bUndo'); pg.wait_for_timeout(150)
    ok('y dos más lo dejan como al principio', textos(e) == antes, textos(e))
    ok('(también el ajuste: 1/8 sin guardar)', 'fr' not in e.S()['par'], e.S()['par'])

    # pasar de fracciones a metros y volver
    abrir_ajustes(pg); unidad(pg, 'Metros'); cerrar(pg)
    t = textos(e)
    ok('a metros: las cotas dejan las comillas y las fracciones', t[0] == '3.3 m' and t[1] == '3.3 m libre' and t[2] == '3.82 m', t)
    abrir_ajustes(pg); unidad(pg, 'Pies y pulgadas'); cerrar(pg)
    t = textos(e)
    ok("y a pies y pulgadas vuelven con fracciones (10' 9 7/8\")", t[0] == "10' 9 7/8\"" and t[1] == "10' 9 7/8\" libre", t)

    # =========== 5) un plano fácil en pies y pulgadas trae sus cotas en fracciones
    t1 = {'formato': 'plano-facil', 'nombre': 'Casa', 'unidad': 'ft-in', 'medidas': 'interiores', 'grueso': 0.396, 'techo': 8,
          'cuartos': [{'nombre': 'Lavandería', 'x': 0, 'y': 0, 'ancho': "10' 6\"", 'largo': 8},
                      {'nombre': 'Bodega', 'x': 10.9, 'y': 0, 'ancho': "12' 2 1/2\"", 'largo': "8' 0\""}],
          'cotas': [{'de': [0, -1], 'a': [10.5, -1]}, {'de': [11, 9], 'a': [23.2083333, 9]}, {'de': [0, 9], 'a': [3.0208333, 9]}]}
    r = pg.evaluate("t=>window.__plano.facil(t)", json.dumps(t1))
    ok('el plano fácil abre', r['ok'] == 1, r)
    pg.evaluate("t=>window.__plano.load(t)", r['plano']); pg.wait_for_timeout(350)
    t = textos(e)
    ok("las cotas salen en fracciones: 10' 6\", 12' 2 1/2\" y 3' 1/4\"", t[:3] == ["10' 6\"", "12' 2 1/2\"", "3' 1/4\""], t)
    ok('y el plano queda en pies y pulgadas con 1/8 (nada guardado)', e.S()['par'].get('un') == 'fi' and 'fr' not in e.S()['par'], e.S()['par'])
    e.shot('casa_fracciones')

    # un plano nuevo hereda las fracciones elegidas
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'fi', 'fr': 16})
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    ok('un plano en blanco hereda pies y pulgadas con 1/16', e.S()['par'].get('un') == 'fi' and e.S()['par'].get('fr') == 16, e.S()['par'])
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'fi', 'fr': 0})
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    ok('y con decimales', e.S()['par'].get('un') == 'fi' and e.S()['par'].get('fr') == 0, e.S()['par'])
    cargar(pg, e, {'m': 6, 'mar': 10, 'un': 'ft', 'fr': 4})
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    ok('en pies el plano nuevo guarda 1/4 sin usarlo (lo recuerda)', e.S()['par'].get('un') == 'ft' and e.S()['par'].get('fr') == 4, e.S()['par'])

    e.close() if hasattr(e, 'close') else None
