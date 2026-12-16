import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def abrir_ajustes(pg):
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(150)

def boton(pg, texto):
    pg.locator('#dlg .box button', has_text=texto).first.click(); pg.wait_for_timeout(150)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(200)
    ppm = e.S()['ppm']

    # ---- por defecto todo queda como siempre
    u = pg.evaluate("window.__plano.unidad()")
    ok('por defecto: metros, 2 decimales, sin ceros', u == {'un': 'm', 'dc': 2, 'zc': False, 'ab': 'm'}, u)
    lt = pg.evaluate("(p)=>[window.__plano.lenText(3.5*p), window.__plano.lenText(0.456*p), window.__plano.lenText(4*p)]", ppm)
    ok('largos en metros como antes', lt == ['3.5 m', '0.46 m', '4 m'], lt)

    # ---- lo que se escribe
    casos = [("3.5", None, 3.5), ("3,5 m", None, 3.5), ("80 cm", None, .8), ("120 mm", None, .12),
             ("10 ft", None, 3.048), ("10'", None, 3.048), ("12' 6\"", None, 3.81), ("120 in", None, 3.048),
             ("120\"", None, 3.048), ("12 pies 6 pulgadas", None, 3.81), ("2 metros", None, 2), ("abc", None, None),
             ("", None, None), ("3.5.2", None, None), ("5", "ft", 1.524), ("5", "in", .127), ("6 3", "fi", 1.905),
             ("6-3", "fi", 1.905), ("6' 3 1/2\"", None, 1.9177)]
    mal = []
    for t, d, esp in casos:
        v = pg.evaluate("([t,d])=>window.__plano.parseLen(t,d)", [t, d])
        if (esp is None) != (v is None) or (esp is not None and abs(v - esp) > 0.002): mal.append((t, d, v, esp))
    ok('parseLen entiende m, cm, mm, ft, in, pies, comillas y compuestos', not mal, mal)

    # ---- el cuadro de Ajustes
    abrir_ajustes(pg)
    ok('el menú trae «Ajustes…» y abre el cuadro', pg.locator('#dlg .box h3', has_text='Ajustes').count() == 1)
    for t in ('Metros', 'Pies', 'Pulgadas', 'Pies y pulgadas'):
        ok('botón de unidad «%s»' % t, pg.locator('#dlg .box button', has_text=t).count() >= 1)
    ok('muestra un ejemplo de cómo se ve', '3.5 m' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    e.shot('ajustes_m')

    # ---- pies
    pg.locator('#dlg .box button', has_text='Pies').nth(0).click(); pg.wait_for_timeout(200)
    u = pg.evaluate("window.__plano.unidad()")
    ok('pies: queda guardado en el plano', u['un'] == 'ft' and e.S()['par'].get('un') == 'ft', u)
    ex = pg.inner_text('#dlg .ajex')
    ok('pies: el ejemplo cambia (3.5 m = 11.48 ft)', '11.48 ft' in ex, ex)
    pg.locator('#dlg .box button', has_text='Pulgadas').first.click(); pg.wait_for_timeout(150)
    ok('pulgadas: el ejemplo (3.5 m = 137 3/4 in, en fracciones)', '137 3/4 in' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    pg.locator('#dlg .box button', has_text='Pies y pulgadas').first.click(); pg.wait_for_timeout(150)
    ex = pg.inner_text('#dlg .ajex')
    ok("pies y pulgadas: 3.5 m = 11' 5 3/4\" (en fracciones)", "11' 5 3/4\"" in ex, ex)
    # decimales y ceros
    pg.locator('#dlg .box button', has_text='Metros').first.click(); pg.wait_for_timeout(120)
    for dc, esp in ((0, '4 m'), (1, '3.5 m'), (3, '3.5 m')):
        pg.locator('#dlg .box .acts.l button', has_text=re.compile('^%d$' % dc)).first.click(); pg.wait_for_timeout(120)
        v = pg.evaluate("(p)=>window.__plano.lenText(3.5*p)", ppm)
        ok('%d decimales: 3.5 m se ve «%s»' % (dc, esp), v == esp, v)
    v = pg.evaluate("(p)=>window.__plano.lenText(3.456*p)", ppm)
    ok('3 decimales: 3.456 m', v == '3.456 m', v)
    pg.locator('#dlg .box button', has_text='Con ceros').first.click(); pg.wait_for_timeout(120)
    v = pg.evaluate("(p)=>[window.__plano.lenText(3.5*p), window.__plano.lenText(4*p)]", ppm)
    ok('con ceros al final: «3.500 m» y «4.000 m»', v == ['3.500 m', '4.000 m'], v)
    pg.locator('#dlg .box button', has_text='Sin ceros').first.click(); pg.wait_for_timeout(120)
    pg.locator('#dlg .box .acts.l button', has_text=re.compile('^2$')).first.click(); pg.wait_for_timeout(120)
    S = e.S()
    ok('lo de siempre no se guarda (m, 2 decimales, sin ceros)', not any(k in S['par'] for k in ('un', 'dc', 'zc')), S['par'])
    boton(pg, 'Listo')
    ok('«Listo» cierra el cuadro', pg.is_hidden('#dlg'))

    # ---- una pared, en pies
    S = e.S(); w0 = S['walls'][0]; N = S['nodes']
    L0 = ((N[w0['a']]['x'] - N[w0['b']]['x']) ** 2 + (N[w0['a']]['y'] - N[w0['b']]['y']) ** 2) ** .5
    abrir_ajustes(pg); pg.locator('#dlg .box button', has_text='Pies').first.click(); pg.wait_for_timeout(150)
    pg.locator('#dlg .box button', has_text='Listo').first.click(); pg.wait_for_timeout(150)
    pg.evaluate("(id)=>window.__plano.selone('wall',id)", w0['id']); pg.wait_for_timeout(150)
    lab = pg.locator('#insp label.f').first.inner_text()
    ok('la etiqueta del largo dice (ft)', '(ft)' in lab, lab)
    campo = pg.locator('#insp input.num').first
    val = campo.input_value()
    esperado = round(L0 / ppm / 0.3048, 2)
    ok('el campo muestra el largo en pies', abs(float(val) - esperado) < 0.011, (val, esperado))
    e.shot('pared_pies')
    pill = pg.evaluate("[...document.querySelectorAll('#gOv text')].map(t=>t.textContent)")
    ok('la etiqueta de la pared sale en ft', any(' ft' in t for t in pill), pill)
    # escribir 12 (pies) cambia el largo a 12 ft
    campo.fill('12'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    S = e.S(); N = S['nodes']; w = [x for x in S['walls'] if x['id'] == w0['id']][0]
    L1 = ((N[w['a']]['x'] - N[w['b']]['x']) ** 2 + (N[w['a']]['y'] - N[w['b']]['y']) ** 2) ** .5
    ok('12 (pies) = 3.658 m', abs(L1 / S['ppm'] - 12 * .3048) < .02, L1 / S['ppm'])
    # con su unidad manda la suya
    campo = pg.locator('#insp input.num').first
    campo.fill('3 m'); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    S = e.S(); N = S['nodes']; w = [x for x in S['walls'] if x['id'] == w0['id']][0]
    L2 = ((N[w['a']]['x'] - N[w['b']]['x']) ** 2 + (N[w['a']]['y'] - N[w['b']]['y']) ** 2) ** .5
    ok('«3 m» escrito en un plano en pies vale 3 m', abs(L2 / S['ppm'] - 3) < .02, L2 / S['ppm'])
    # pies y pulgadas
    abrir_ajustes(pg); pg.locator('#dlg .box button', has_text='Pies y pulgadas').first.click(); pg.wait_for_timeout(150)
    pg.locator('#dlg .box button', has_text='Listo').first.click(); pg.wait_for_timeout(150)
    pg.evaluate("(id)=>window.__plano.selone('wall',id)", w0['id']); pg.wait_for_timeout(150)
    campo = pg.locator('#insp input.num').first
    ok("en pies y pulgadas el campo es de texto (para el ' y el \")", campo.get_attribute('inputmode') == 'text', campo.get_attribute('inputmode'))
    campo.fill("10' 6\""); campo.dispatch_event('change'); pg.wait_for_timeout(200)
    S = e.S(); N = S['nodes']; w = [x for x in S['walls'] if x['id'] == w0['id']][0]
    L3 = ((N[w['a']]['x'] - N[w['b']]['x']) ** 2 + (N[w['a']]['y'] - N[w['b']]['y']) ** 2) ** .5
    ok("10' 6\" = 3.2 m", abs(L3 / S['ppm'] - 3.2004) < .02, L3 / S['ppm'])
    ok("el campo vuelve a mostrar 10' 6\"", pg.locator('#insp input.num').first.input_value() == "10' 6\"", pg.locator('#insp input.num').first.input_value())

    # ---- un plano nuevo hereda la unidad; se guarda y vuelve al recargar
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    S = e.S()
    ok('el plano en blanco empieza con la unidad de ahora', S['par'].get('un') == 'fi', S['par'])
    txt = [t['s'] for t in S['txts']]
    ok('el subtítulo dice «medidas en pies y pulgadas»', any('medidas en pies y pulgadas' in t for t in txt), txt)
    pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(200)
    S = e.S(); dms = [d['s'] for d in S['dims']]
    ok("las medidas del cuarto salen en pies y pulgadas con fracciones (3 m = 9' 10 1/8\")", any("9' 10 1/8\"" in d for d in dms) and any("13' 1 1/2\"" in d for d in dms), dms)
    pg.reload(); pg.wait_for_timeout(900)
    ok('al recargar sigue en pies y pulgadas', e.S()['par'].get('un') == 'fi', e.S()['par'])

    # ---- cuarto con los números en pies
    abrir_ajustes(pg); pg.locator('#dlg .box button', has_text='Pies').nth(0).click(); pg.wait_for_timeout(150)
    # «Pies» también coincide con «Pies y pulgadas»: hay que dejar la de pies solos
    un = pg.evaluate("window.__plano.unidad().un")
    if un != 'ft':
        pg.locator('#dlg .box button', has_text=re.compile('^Pies$')).first.click(); pg.wait_for_timeout(150)
    pg.locator('#dlg .box button', has_text='Listo').first.click(); pg.wait_for_timeout(150)
    r = pg.evaluate("window.__plano.room(3,4)"); pg.wait_for_timeout(200)
    ok('el cuarto se arma', r and r.get('ok'), r)
    S = e.S(); dms = [d['s'] for d in S['dims']]
    ok('las medidas del cuarto: 9.84 ft y 13.12 ft', '9.84 ft' in dms and '13.12 ft' in dms, dms)

    # ---- la escala gráfica usa pies
    esc = pg.evaluate("window.__plano.cjEscala(75)")
    ok('escala gráfica en pies: largo redondo en pies', abs(esc['px'] - esc['L'] * 75 * .3048) < .01, esc)

    # ---- convertir lo ya escrito
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    S = e.S()
    ok('(el plano en blanco quedó en pies)', S['par'].get('un') == 'ft', S['par'])
    S['dims'] = [{'id': 'd900', 'x1': 100, 'y1': 300, 'x2': 250, 'y2': 300, 's': '2 m', 'sz': 16},
                 {'id': 'd901', 'x1': 100, 'y1': 340, 'x2': 250, 'y2': 340, 's': '80 cm', 'sz': 16},
                 {'id': 'd902', 'x1': 100, 'y1': 380, 'x2': 250, 'y2': 380, 's': 'ancho libre', 'sz': 16}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    abrir_ajustes(pg); boton(pg, 'Convertir las medidas escritas'); pg.wait_for_timeout(150)
    dd = {d['id']: d['s'] for d in e.S()['dims']}
    ok('«2 m» pasa a pies', dd.get('d900') == '6.56 ft', dd)
    ok('«80 cm» pasa a pies', dd.get('d901') == '2.62 ft', dd)
    ok('lo que no es largo no se toca', dd.get('d902') == 'ancho libre', dd)

    # ---- medidas para dibujar: salen en pies y el DXF lo dice
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.setMeasUnit && window.__plano.setMeasUnit('ft')")
    dxf = pg.evaluate("window.__plano.dxf('ft')")
    ok('el DXF en pies trae $INSUNITS = 2', re.search(r'\$INSUNITS\s+70\s+2\b', dxf.replace('\r', '')) is not None)
    dxf_m = pg.evaluate("window.__plano.dxf('m')")
    ok('el DXF en metros trae $INSUNITS = 6', re.search(r'\$INSUNITS\s+70\s+6\b', dxf_m.replace('\r', '')) is not None)
    dxf_in = pg.evaluate("window.__plano.dxf('in')")
    ok('el DXF en pulgadas trae $INSUNITS = 1', re.search(r'\$INSUNITS\s+70\s+1\b', dxf_in.replace('\r', '')) is not None)

    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
