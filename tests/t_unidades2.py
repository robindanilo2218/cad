import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def abrir_ajustes(pg):
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(200)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(200)
    ppm = e.S()['ppm']
    abrir_ajustes(pg)
    for t in ('Centímetros', 'Milímetros'):
        ok('Ajustes trae el botón «%s»' % t, pg.locator('#dlg .box button', has_text=t).count() == 1)

    # centímetros
    pg.locator('#dlg .box button', has_text='Centímetros').first.click(); pg.wait_for_timeout(200)
    u = pg.evaluate("window.__plano.unidad()")
    ok('cm: se guarda en el plano', u['un'] == 'cm' and e.S()['par'].get('un') == 'cm' and u['ab'] == 'cm', u)
    ok('cm: 3.5 m se ve «350 cm»', '350 cm' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    lt = pg.evaluate("(p)=>[window.__plano.lenText(3.5*p), window.__plano.lenText(0.456*p), window.__plano.lenText(4*p)]", ppm)
    ok('cm: largos «350 cm», «45.6 cm», «400 cm»', lt == ['350 cm', '45.6 cm', '400 cm'], lt)
    v = pg.evaluate("()=>[window.__plano.parseLen('120'), window.__plano.parseLen('1.2 m'), window.__plano.parseLen('800 mm'), window.__plano.parseLen('3 ft')]")
    ok('cm: un número solo vale centímetros, y con unidad vale esa', [round(x, 3) for x in v] == [1.2, 1.2, .8, .914], v)

    # milímetros
    pg.locator('#dlg .box button', has_text='Milímetros').first.click(); pg.wait_for_timeout(200)
    u = pg.evaluate("window.__plano.unidad()")
    ok('mm: se guarda y arranca sin decimales', u['un'] == 'mm' and e.S()['par'].get('un') == 'mm' and u['dc'] == 0 and u['ab'] == 'mm', u)
    ok('mm: 3.5 m se ve «3500 mm»', '3500 mm' in pg.inner_text('#dlg .ajex'), pg.inner_text('#dlg .ajex'))
    lt = pg.evaluate("(p)=>[window.__plano.lenText(3.5*p), window.__plano.lenText(0.0456*p), window.__plano.lenText(12.3456*p)]", ppm)
    ok('mm: largos «3500 mm», «46 mm», «12346 mm»', lt == ['3500 mm', '46 mm', '12346 mm'], lt)
    v = pg.evaluate("()=>[window.__plano.parseLen('3500'), window.__plano.parseLen('3.5 m'), window.__plano.parseLen('35 cm')]")
    ok('mm: un número solo vale milímetros', [round(x, 3) for x in v] == [3.5, 3.5, .35], v)
    pg.locator('#dlg .acts.l button', has_text=re.compile('^1$')).first.click(); pg.wait_for_timeout(150)
    lt = pg.evaluate("(p)=>window.__plano.lenText(0.0456*p)", ppm)
    ok('mm con 1 decimal: «45.6 mm»', lt == '45.6 mm', lt)
    pg.locator('#dlg .acts.l button', has_text=re.compile('^0$')).first.click(); pg.wait_for_timeout(150)
    # volver a metros limpia lo guardado
    pg.locator('#dlg .box button', has_text='Metros').first.click(); pg.wait_for_timeout(200)
    ok('Metros: no queda rastro en el plano', 'un' not in e.S()['par'] and 'dc' not in e.S()['par'], e.S()['par'])
    pg.click('#dlg button:has-text("Listo")') if pg.locator('#dlg button:has-text("Listo")').count() else pg.keyboard.press('Escape')
    pg.wait_for_timeout(150)

    # lo que se escribe en el inspector de una pared, con el plano en mm
    S = e.S(); S.setdefault('par', {})['un'] = 'mm'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    # una pared sola, sin cotas encima
    S = e.S(); S['dims'] = []
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(250)
    ws = e.S()['walls']; n = e.S()['nodes']
    izq = [w for w in ws if abs(n[w['a']]['x'] - n[w['b']]['x']) < 1][0]
    a, b = n[izq['a']], n[izq['b']]
    pg.evaluate("(id)=>window.__plano.selOne('wall:'+id)", izq['id']); pg.wait_for_timeout(300)
    sel = pg.evaluate("window.__plano.get().sel")
    ok('se escoge la pared', sel and sel['kind'] == 'wall', sel)
    L0 = ((b['x'] - a['x']) ** 2 + (b['y'] - a['y']) ** 2) ** .5 / ppm
    lab = pg.evaluate("[...document.querySelectorAll('#insp input')].map(i=>i.getAttribute('aria-label'))")
    ok('el campo de largo de la pared dice milímetros', any('milímetros' in (x or '') for x in lab), lab)
    campo = pg.locator('#insp input[aria-label*="milímetros"]')
    if campo.count():
        campo.first.fill('3200'); campo.first.dispatch_event('change'); pg.wait_for_timeout(300)
        S2 = e.S(); w2 = [w for w in S2['walls'] if w['id'] == izq['id']][0]; n2 = S2['nodes']
        L = ((n2[w2['b']]['x'] - n2[w2['a']]['x']) ** 2 + (n2[w2['b']]['y'] - n2[w2['a']]['y']) ** 2) ** .5 / ppm
        ok('escribir «3200» en un plano en mm deja la pared en 3.2 m (era %.2f)' % L0, abs(L - 3.2) < .01, L)
    # mover con flechas: la unidad chica es mm (se prueba con una toma)
    e.tool('t120'); e.tap(a['x'] + 60, a['y'] + 40); pg.wait_for_timeout(250)
    sy = e.S()['syms']
    pg.evaluate("(id)=>window.__plano.selOne('sym:'+id)", sy[-1]['id']); pg.wait_for_timeout(300)
    if pg.locator('#insp .adjw').count() == 0 and pg.locator('#insp .bt:has-text("Ajustar")').count(): pg.click('#insp .bt:has-text("Ajustar")')
    pg.wait_for_timeout(150)
    mv = pg.locator('#insp [aria-label^="Cuánto mover"]')
    ok('«Cuánto mover» se escribe en milímetros', mv.count() >= 1 and 'milímetros' in (mv.first.get_attribute('aria-label') or ''), mv.count())
    ok('y lleva «mm» al lado', pg.locator('#insp .un', has_text='mm').count() >= 1)
    e.shot('unidad_mm')

    # la escala gráfica y la lista no se rompen con mm
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    secs = pg.evaluate("window.__plano.measSecs()")
    ok('la lista de medidas sigue saliendo', len(secs) >= 2, [s['title'] for s in secs])
    pg.evaluate("window.__plano.setCj({ve:1})") if False else None

    # plano guardado con una unidad inventada se limpia
    S = e.S(); S['par']['un'] = 'km'
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(200)
    ok('una unidad que no existe se limpia', 'un' not in e.S()['par'])
    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
