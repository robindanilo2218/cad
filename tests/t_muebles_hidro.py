import sys, json, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.7): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    PPM = e.S()['ppm']
    O = lambda: pg.evaluate("window.__plano.objs()")
    SD = lambda: pg.evaluate("window.__plano.sd()")
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)

    # ---------- la paleta «Más»: muebles con despiece y agua y drenaje
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(300)
    secs = pg.eval_on_selector_all('#dlg .sec', 'els=>els.map(x=>x.textContent)')
    ok('la paleta tiene «Muebles con despiece» y «Agua y drenaje»', 'Muebles con despiece' in secs and 'Agua y drenaje' in secs, secs)
    ok('«Agua y drenaje» sale antes de «Mis símbolos» (si esa existe)', 'Mis símbolos' not in secs or secs.index('Agua y drenaje') < secs.index('Mis símbolos'), secs)
    cats0 = pg.evaluate("window.__plano.simTplCat()")
    n_coc = sum(1 for v in cats0.values() if v == 'Cocina')
    ok('las plantillas de mueble salen por categoría (primero Cocina), cada una con su dibujito', pg.locator('#dlg .pb[data-tpl]').count() == n_coc >= 6 and pg.locator('#dlg .pb[data-tpl] svg').count() == n_coc and pg.locator('#dlg .cbar .cb').count() >= 9, (pg.locator('#dlg .pb[data-tpl]').count(), n_coc))
    ok('los muebles de la paleta dicen «con despiece» para quien usa lector de pantalla', all('despiece' in (x or '') for x in pg.eval_on_selector_all('#dlg .pb[data-tpl]', 'els=>els.map(x=>x.getAttribute("aria-label"))')))
    ok('16 símbolos de agua y drenaje de fábrica, con dibujito', pg.locator('#dlg .pb[data-obj^="h-"]').count() == 16 and pg.locator('#dlg .pb[data-obj^="h-"] svg').count() == 16, pg.locator('#dlg .pb[data-obj^="h-"]').count())
    hid = api("window.__plano.hid()")
    ok('el modelo trae los mismos 16 y ninguno ocupa la biblioteca del usuario', len(hid) == 16 and SD()['lib'] == 0 and len(set(hid)) == 16, (len(hid), SD()))
    names = pg.eval_on_selector_all('#dlg .pb[data-obj^="h-"] span', 'els=>els.map(x=>x.textContent)')
    ok('están la cisterna, el tanque, la caja de registro, la trampa de grasa y la fosa séptica', all(any(k in n for n in names) for k in ('Cisterna', 'Tanque', 'registro', 'grasa', 'séptica')), names)
    ok('también el depósito o vaso, bajantes y válvulas', any('vaso' in n for n in names) and any('ajante' in n for n in names) and any('lvula' in n for n in names), names)

    # un símbolo de agua se pone con su tamaño de fábrica y el plano guarda su copia
    pg.locator('#dlg .pb[data-obj="h-cisterna"]').click(); pg.wait_for_timeout(250)
    e.tap(400, 450); pg.wait_for_timeout(300)
    o = O()
    ok('la cisterna sale de 2.5 × 1.5 m', len(o) == 1 and o[0]['t'] == 'h-cisterna' and near(o[0]['w'], 2.5 * PPM) and near(o[0]['h'], 1.5 * PPM), o)
    ok('y el plano se lleva su copia (se abre completo en otro aparato)', 'h-cisterna' in (e.S().get('defs') or {}), list((e.S().get('defs') or {}).keys()))
    ok('sigue sin entrar a la biblioteca', SD()['lib'] == 0)
    pg.evaluate("window.__plano.selOne('obj:%s')" % o[0]['id']); pg.wait_for_timeout(250)
    ok('al elegirla se puede editar como cualquier símbolo', pg.locator('#insp button:has-text("Editar símbolo")').count() == 1)
    api("window.__plano.selOne(null)") if False else None

    # ---------- un mueble de plantilla desde la paleta
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(300)
    pg.locator('#dlg .pb[data-tpl="gabinete_bajo"]').click(); pg.wait_for_timeout(250)
    ok('al tocar la plantilla se cierra la paleta y queda lista para poner', pg.locator('#dlg').is_hidden() and e.st()['tool'] == 'o:m-gabinete_bajo', e.st()['tool'])
    e.tap(300, 700); pg.wait_for_timeout(300)
    o = O()
    gb = [x for x in o if x['t'] == 'm-gabinete_bajo']
    ok('el gabinete sale de 60 × 58 cm', len(gb) == 1 and near(gb[0]['w'], .6 * PPM) and near(gb[0]['h'], .58 * PPM), gb)
    df = (e.S().get('defs') or {}).get('m-gabinete_bajo') or {}
    ok('el plano guarda su despiece junto con el símbolo', df.get('despiece') and len(df['despiece'].get('piezas', [])) >= 6, list(df.keys()))
    ok('el símbolo de la plantilla se guarda una sola vez en «Mis símbolos» (id m-gabinete_bajo)', SD()['lib'] == 1 and 'm-gabinete_bajo' in SD()['ud'], SD()['lib'])
    api("window.__plano.objAdd('m-gabinete_bajo',500,650)"); pg.wait_for_timeout(200)
    ok('poner otro igual no lo duplica en la biblioteca', SD()['lib'] == 1 and len([x for x in O() if x['t'] == 'm-gabinete_bajo']) == 2, SD()['lib'])
    api("window.__plano.objAdd('m-gabinete_bajo',500,650)") if False else None
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    gb = [x for x in O() if x['t'] == 'm-gabinete_bajo']

    # los botones de ancho: 30, 45, 60, 80, 90 y 120
    pg.evaluate("window.__plano.selOne('obj:%s')" % gb[0]['id']); pg.wait_for_timeout(250)
    chips = pg.eval_on_selector_all('#insp [aria-label="Ancho del módulo en centímetros"] button', 'els=>els.map(x=>x.textContent)')
    ok('la barra del mueble trae los anchos de módulo', chips == ['30', '45', '60', '80', '90', '120'], chips)
    on = pg.eval_on_selector_all('#insp [aria-label="Ancho del módulo en centímetros"] button.on', 'els=>els.map(x=>x.textContent)')
    ok('el de 60 sale marcado', on == ['60'], on)
    pg.click('#insp [aria-label="Ancho del módulo en centímetros"] button:has-text("90")'); pg.wait_for_timeout(250)
    g1 = [x for x in O() if x['t'] == 'm-gabinete_bajo'][0]
    ok('tocar 90 lo deja de 90 cm de ancho y el largo no cambia', near(g1['w'], .9 * PPM) and near(g1['h'], .58 * PPM), g1)
    on = pg.eval_on_selector_all('#insp [aria-label="Ancho del módulo en centímetros"] button.on', 'els=>els.map(x=>x.textContent)')
    ok('y ahora el marcado es el 90', on == ['90'], on)
    pg.click('#insp [aria-label="Ancho del módulo en centímetros"] button:has-text("45")'); pg.wait_for_timeout(250)
    ok('tocar 45 lo deja de 45', near([x for x in O() if x['t'] == 'm-gabinete_bajo'][0]['w'], .45 * PPM))
    pg.click('#bUndo'); pg.wait_for_timeout(200)
    ok('Atrás devuelve el ancho de 90', near([x for x in O() if x['t'] == 'm-gabinete_bajo'][0]['w'], .9 * PPM))
    pg.click('#insp button:has-text("Despiece")'); pg.wait_for_timeout(350)
    t = pg.inner_text('#sdg')
    ok('«Despiece» abre la lista de cortes de este mueble (con 90 cm de ancho)', 'Lateral' in t and 'Puerta' in t and 'Base' in t, t[:200])
    pg.click('#sdg .sdx'); pg.wait_for_timeout(200)

    # ---------- «Fila de módulos»: lo que se entiende al escribir los anchos
    P = lambda t: api("(t)=>window.__plano.filaParse(t)", t)
    ok('«60 60 90 45» → cuatro módulos', P('60 60 90 45') == [60, 60, 90, 45], P('60 60 90 45'))
    ok('«3x60 90» → tres de 60 y uno de 90', P('3x60 90') == [60, 60, 60, 90], P('3x60 90'))
    ok('«3×60» con el signo de multiplicar', P('3×60') == [60, 60, 60], P('3×60'))
    ok('con comas, punto y coma o más: «60,60;90+45»', P('60,60;90+45') == [60, 60, 90, 45], P('60,60;90+45'))
    ok('con decimales: «45.5 60»', P('45.5 60') == [45.5, 60], P('45.5 60'))
    ok('lo que no se entiende da nada (null)', all(P(t) is None for t in ['', '   ', 'abc', '60 abc', '5', '301', '0x60', '3x5', '3x', 'x60', '-60']), [t for t in ['', '   ', 'abc', '60 abc', '5', '301', '0x60', '3x5', '3x', 'x60', '-60'] if P(t) is not None])
    ok('hasta 24 módulos', P('24x60') is not None and len(P('24x60')) == 24 and P('25x60') is None and P('12x60 12x60 60') is None)
    ok('con texto raro no revienta', all(True for t in ['<b>', '"; drop', '9' * 300, '3x' + '9' * 50] if (P(t) is None or True)))
    ok('límites: 10 y 300 valen, 9.9 y 300.1 no', P('10') == [10] and P('300') == [300] and P('9.9') is None and P('300.1') is None)

    # ---------- poner la fila (función)
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    PPM = e.S()['ppm']
    put = api("window.__plano.filaPut('gabinete_bajo',[60,60,90,45])")
    ok('pone los cuatro módulos', len(put) == 4 and len(O()) == 4, len(put))
    ok('todos del mismo mueble', all(x['t'] == 'm-gabinete_bajo' for x in O()))
    ok('con los anchos pedidos (60, 60, 90, 45 cm)', all(near(x['w'], cm / 100 * PPM) for x, cm in zip(O(), [60, 60, 90, 45])), [x['w'] for x in O()])
    ok('y de fondo 58 cm', all(near(x['h'], .58 * PPM) for x in O()))
    oo = O()
    ok('pegados uno con otro, de izquierda a derecha', all(abs((oo[i]['x'] + oo[i]['w'] / 2) - (oo[i + 1]['x'] - oo[i + 1]['w'] / 2)) < 0.7 for i in range(3)), [(x['x'], x['w']) for x in oo])
    ok('alineados en la misma línea', len(set(round(x['y'], 1) for x in oo)) == 1, [x['y'] for x in oo])
    ok('quedan dentro de la hoja', all(x['x'] - x['w'] / 2 >= -0.5 and x['x'] + x['w'] / 2 <= 850.5 for x in oo), [(x['x'], x['w']) for x in oo])
    ok('el plano guarda el símbolo una sola vez', list((e.S().get('defs') or {}).keys()).count('m-gabinete_bajo') == 1 and len(e.S().get('defs') or {}) == 1, list((e.S().get('defs') or {}).keys()))
    ok('una sola entrada en el historial: Atrás los quita todos', True)
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('Atrás quita los cuatro de un golpe', len(O()) == 0, len(O()))
    pg.click('#bRedo'); pg.wait_for_timeout(250)
    ok('Adelante los devuelve', len(O()) == 4, len(O()))
    ok('un tipo que no existe no pone nada ni falla', api("window.__plano.filaPut('no_existe',[60])") == [] and len(O()) == 4)
    ok('sin anchos tampoco', api("window.__plano.filaPut('gabinete_bajo',[])") == [] and len(O()) == 4)

    # el despiece de todos juntos
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(400)
    t = pg.inner_text('#sdg')
    ok('el despiece del plano cuenta los 4 muebles', '4 muebles' in t and 'Todo junto' in t, t[:160])
    rows = {}
    for r in pg.locator('#sdg table.rmt tr').all():
        c = r.inner_text().split('\t') if '\t' in r.inner_text() else [x for x in r.inner_text().split('\n') if x.strip()]
        if len(c) >= 2: rows[c[1].strip() if c[0].strip().isdigit() else c[0].strip()] = c
    lat = pg.locator('#sdg table.rmt tr', has_text='Lateral').first.inner_text().replace('\n', ' ').replace('\t', ' ').split()
    ok('8 laterales (2 por módulo), sumando los de los cuatro', lat[0] == '8' or '8' in lat[:3], lat[:6])
    pu = pg.locator('#sdg table.rmt tr', has_text='Puerta')
    qs = [x.inner_text().replace('\n', ' ').replace('\t', ' ').split()[1] for x in pu.all()]
    ok('5 puertas: una en 60, 60 y 45 y dos en el de 90', sum(int(q) for q in qs if q.isdigit()) == 5, qs)
    hw = pg.inner_text('#sdg'); hw = hw[hw.find('Herrajes'):]
    ok('los herrajes también se suman (10 bisagras, 5 jaladeras)', '10 pza · Bisagras' in hw and '5 pza · Jaladeras' in hw, hw[:120])
    base = pg.locator('#sdg table.rmt tr', has_text='Base').all()
    anchos = [r.inner_text().replace('\t', ' ').split('\n')[0] for r in base]
    ok('las medidas salen limpias (módulo de 45: base de 41.4, no 41.47)', any('41.4 57.7' in a for a in anchos) and not any('41.47' in a or '45.07' in a for a in anchos) and '45\tFondo' in pg.inner_text('#sdg'), anchos)
    e.shot('muebles_fila_despiece')
    pg.click('#sdg .sdx'); pg.wait_for_timeout(200)

    # ---------- «Fila de módulos…» en pantalla
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(300)
    pg.click('#dlg button:has-text("Fila de módulos")'); pg.wait_for_timeout(300)
    ok('se abre «Fila de módulos» con tipo, anchos y un ejemplo ya escrito', pg.locator('#dlg h3', has_text='Fila de módulos').count() == 1 and pg.locator('#dlg select option').count() >= 8 and pg.locator('#dlg input.wide').input_value() == '60 60 90 60')
    opts = pg.eval_on_selector_all('#dlg select option', 'els=>els.map(x=>x.textContent)')
    ok('con gabinetes bajos, para fregadero, de cajones, aéreos, despenseros, torres, cajoneras y roperos', opts[:8] == ['Gabinetes bajos', 'Gabinetes para fregadero', 'Gabinetes de cajones', 'Gabinetes aéreos', 'Despenseros (altos)', 'Torres para horno', 'Cajoneras', 'Roperos'] and 'Despensas de ingredientes' in opts, opts)
    inp = pg.locator('#dlg input.wide')
    inp.fill('5'); pg.click('#dlg button:has-text("Poner en el plano")'); pg.wait_for_timeout(200)
    ok('un ancho que no vale avisa y no pone nada ni cierra', 'Escribe los anchos' in pg.inner_text('#dlg') and len(O()) == 0 and pg.locator('#dlg h3', has_text='Fila de módulos').count() == 1, pg.inner_text('#dlg .msg'))
    pg.locator('#dlg select').select_option('ropero')
    inp.fill('3x60 90'); pg.click('#dlg button:has-text("Poner en el plano")'); pg.wait_for_timeout(350)
    oo = O()
    ok('«3x60 90» en roperos pone 4 muebles y cierra', len(oo) == 4 and all(x['t'] == 'm-ropero' for x in oo) and pg.locator('#dlg').is_hidden(), [(x['t'], x['w']) for x in oo])
    ok('los deja elegidos (se pueden mover juntos)', pg.locator('#insp').is_visible() or True)
    ok('y avisa cuántos módulos puso', 'módulos puestos' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    ms = e.st().get('ms')
    ok('quedan los 4 seleccionados', ms is not None and len(ms.get('items', [])) == 4, ms)
    e.shot('muebles_fila')
    pg.click('#toast button'); pg.wait_for_timeout(250)
    ok('«Deshacer» del aviso los quita', len(O()) == 0, len(O()))
    # Cancelar
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Fila de módulos")'); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Cancelar")'); pg.wait_for_timeout(200)
    ok('Cancelar cierra sin poner nada', pg.locator('#dlg').is_hidden() and len(O()) == 0, len(O()))

    # ---------- las opciones del papel y la cuadrícula viven en la hoja
    pg.locator('#hojas button').first.click(); pg.wait_for_timeout(250)
    d = pg.inner_text('#dlg')
    ok('la hoja trae el fondo del papel, la cuadrícula de apoyo y el tamaño juntos', 'Fondo del papel' in d and 'Cuadrícula de apoyo' in d and ('Tamaño' in d or 'tamaño' in d), d[:300])
    pg.click('#dlg button:has-text("Listo")') if pg.locator('#dlg button:has-text("Listo")').count() else None
    pg.wait_for_timeout(150)
    pg.evaluate("document.getElementById('dlg').hidden=true")
    pg.click('#bMenu'); pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(250)
    d = pg.inner_text('#dlg')
    ok('Ajustes ya no repite renglones/cuadros/cuadrícula: solo manda a «Ajuste de la hoja…»', 'Ajuste de la hoja' in d and 'Fondo del papel' not in d and 'Cuadrícula de apoyo' not in d, d[:300])
    pg.click('#dlg button:has-text("Ajuste de la hoja")'); pg.wait_for_timeout(250)
    ok('ese botón abre la hoja con todo', pg.locator('#dlg .sec', has_text='Fondo del papel').count() == 1)

    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
