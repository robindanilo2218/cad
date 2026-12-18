import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

GREEN = '#17a64f'
def plan(dims=None, syms=None, ppm=75):
    return {"v": 1, "seq": 60, "ppm": ppm, "nodes": {}, "walls": [], "wins": [], "syms": syms or [], "txts": [], "dims": dims or []}
A1 = {"id": "a1", "x1": 100, "y1": 300, "x2": 300, "y2": 300, "s": "", "sz": 16, "ar": 1, "sh": "c", "cv": .2}
M1 = {"id": "m1", "x1": 100, "y1": 500, "x2": 300, "y2": 500, "s": "2.7 m", "sz": 16}

def arrows(e): return [d for d in e.S()['dims'] if d.get('ar')]
def one(e, i='a1'):
    r = [d for d in e.S()['dims'] if d['id'] == i]
    return r[0] if r else None
def green_paths(pg, scope='#svg'):
    return pg.evaluate("(s)=>document.querySelectorAll(s+' path[stroke=\"%s\"]').length" % GREEN, scope)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)

    # ---------- la herramienta ----------
    ok('la barra trae «Flecha»', pg.locator('#tools [data-tool="arrow"]').count() == 1 and 'Flecha' in pg.inner_text('#tools [data-tool="arrow"]'))
    e.tool('arrow')
    ok('con la herramienta sale su barra: forma y colores, sin las puntas', pg.locator('#insp button:has-text("Onda")').count() == 1 and pg.locator('#insp .sw').count() == 8 and pg.locator('#insp [aria-label="Punta en las dos puntas"]').count() == 0)
    ok('la ayuda dice cómo', 'flecha' in pg.inner_text('#hint').lower())
    ok('la forma de entrada es curva', pg.evaluate("window.__plano.arLast()")['sh'] == 'c')
    e.drag(150, 200, 330, 120, steps=12)
    ar = arrows(e)
    ok('arrastrar crea una flecha', len(ar) == 1, ar)
    a = ar[0] if ar else {}
    ok('sale curva, verde, de grosor medio y sin nota', a.get('sh') == 'c' and abs(a.get('cv', 0) - .16) < 1e-6 and a.get('ac') == 'vd' and a.get('w') == 3.4 and a.get('s') == '' and a.get('hd') is None, a)
    g = e.st()
    ok('queda elegida y la herramienta vuelve a Mover', g['tool'] == 'select' and g['sel'] and g['sel']['kind'] == 'dim' and g['sel']['id'] == a.get('id'))
    ok('la barra dice «Flecha» y trae forma, puntas, color y nota', 'Flecha' in pg.inner_text('#insp .ti') and pg.locator('#insp input.wide').count() == 1 and pg.locator('#insp [aria-label="Punta en las dos puntas"]').count() == 1 and pg.locator('#insp .sw').count() == 8)
    ok('no trae lo de las medidas (largo, ángulo, medir)', pg.locator('#insp :text("Ajustar el dibujo")').count() == 0 and pg.locator('#insp button:has-text("Medir")').count() == 0)
    e.tap(780, 20)   # fuera de todo
    ok('se dibuja en el plano con su color (trazo, segunda pasada y dos rayas de punta)', green_paths(pg) >= 4, green_paths(pg))
    m = pg.evaluate("window.__plano.meas()")
    ok('no cuenta como medida en las tablas', len(m['dims']) == 0 and len(m['arrows']) == 1, (len(m['dims']), len(m['arrows'])))

    # ---------- la forma ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1), dict(M1)], [{"id": "s1", "t": "t120", "x": 500, "y": 300, "on": 1}])); pg.wait_for_timeout(150)
    pg.evaluate("window.__plano.setView(300,420,1)"); pg.wait_for_timeout(100)
    bp = pg.evaluate("window.__plano.arBend('a1')")
    ok('la agarradera de doblar está sobre la curva (en medio, a .2 del largo)', abs(bp['x'] - 200) < .5 and abs(bp['y'] - 340) < .5, bp)
    d_mid = pg.evaluate("window.__plano.arDist('a1',200,340)")
    d_ch = pg.evaluate("window.__plano.arDist('a1',200,300)")
    ok('la distancia se mide a la curva, no a la recta', d_mid < 1 and 33 < d_ch < 41, (d_mid, d_ch))
    ok('tocar la curva la elige', (pg.evaluate("window.__plano.pick(200,340)") or {}).get('id') == 'a1')
    ok('tocar la recta que une sus puntas (donde no hay dibujo) no la elige', pg.evaluate("window.__plano.pick(200,300)") is None)
    ok('tocar su punta la elige', (pg.evaluate("window.__plano.pick(102,300)") or {}).get('id') == 'a1')
    pg.evaluate("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(100)
    e.drag(200, 340, 200, 260, steps=10)
    a = one(e)
    ok('arrastrar el rombo la dobla hacia el otro lado', a['sh'] == 'c' and abs(a['cv'] + .2) < .02, a)
    e.drag(200, 260, 200, 301, steps=10)
    a = one(e)
    ok('casi en la recta: queda recta (sin forma ni doblez)', 'sh' not in a and 'cv' not in a, a)
    ok('la recta tiene su rombo en el medio', abs(pg.evaluate("window.__plano.arBend('a1')")['y'] - 300) < .5)
    e.drag(200, 300, 200, 350, steps=10)
    a = one(e)
    ok('doblar una recta la vuelve curva', a.get('sh') == 'c' and abs(a.get('cv', 0) - .25) < .02, a)
    e.drag(300, 300, 360, 260, steps=10)
    a = one(e)
    ok('arrastrar la punta la mueve y sigue siendo flecha sin número', 350 < a['x2'] < 370 and 250 < a['y2'] < 270 and a['s'] == '' and a['ar'] == 1 and a['sh'] == 'c', a)
    ok('mientras se mueve no se relaciona con la escala ni las medidas', pg.evaluate("window.__plano.dimSynced('a1')") is False)

    # ---------- la barra ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1), dict(M1)])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(100)
    def clic(sel):
        pg.click(sel); pg.wait_for_timeout(110)
    clic('#insp button:has-text("Onda")')
    a = one(e); ok('Onda: forma «o» y su doblez de onda', a['sh'] == 'o' and abs(a['cv'] - .11) < 1e-6, a)
    clic('#insp button:has-text("Recta")')
    a = one(e); ok('Recta: sin forma ni doblez', 'sh' not in a and 'cv' not in a, a)
    clic('#insp button:has-text("Curva")')
    a = one(e); ok('Curva: forma «c» y su doblez', a['sh'] == 'c' and abs(a['cv'] - .16) < 1e-6, a)
    clic('#insp [aria-label="Punta en las dos puntas"]')
    ok('«↔»: puntas en los dos extremos', one(e).get('hd') == 2)
    n2 = green_paths(pg)
    clic('#insp [aria-label="Sin punta"]')
    ok('«—»: sin punta', one(e).get('hd') == 0)
    n0 = green_paths(pg)
    ok('se dibujan 2 rayas más por cada punta', n2 - n0 == 4, (n2, n0))
    clic('#insp [aria-label="Punta solo al final"]')
    ok('«→»: punta al final (lo de siempre, sin campo)', 'hd' not in one(e))
    clic('#insp [aria-label="Color rojo"]')
    ok('color rojo', one(e).get('ac') == 'rj' and pg.evaluate("document.querySelectorAll('#svg path[stroke=\"#d3202f\"]').length") >= 3)
    ok('lo último que se eligió se recuerda para las nuevas', pg.evaluate("window.__plano.arLast()")['ac'] == 'rj')
    clic('#insp [aria-label="Línea más gruesa"]')
    ok('grosor: la línea sube un paso', one(e).get('w') == 4.8, one(e).get('w'))
    clic('#insp [aria-label="Línea más delgada"]'); clic('#insp [aria-label="Línea más delgada"]'); clic('#insp [aria-label="Línea más delgada"]'); clic('#insp [aria-label="Línea más delgada"]')
    ok('grosor: tiene mínimo (1.6)', one(e).get('w') == 1.6, one(e).get('w'))
    pg.fill('#insp input.wide', 'tumbar pared'); pg.dispatch_event('#insp input.wide', 'change'); pg.wait_for_timeout(120)
    ok('la nota se guarda', one(e)['s'] == 'tumbar pared')
    ok('la nota sale en el plano con el color de la flecha', pg.evaluate("[...document.querySelectorAll('#svg text')].filter(t=>t.textContent==='tumbar pared').length") == 1)
    x1, y1, cv0 = one(e)['x1'], one(e)['y1'], one(e)['cv']
    clic('#insp button:has-text("Invertir")')
    a = one(e)
    ok('Invertir: la punta pasa al otro lado y la curva queda igual', a['x1'] == 300 and a['x2'] == 100 and abs(a['cv'] + cv0) < 1e-9, a)
    pg.evaluate("window.__plano.arSetLast({sh:'x',cv:'a',w:99,hd:9,ac:'zz'})")
    ok('un estilo guardado con datos malos vuelve a lo de entrada', pg.evaluate("window.__plano.arLast()") == {'sh': 'c', 'cv': .16, 'w': 3.4, 'hd': 1, 'ac': 'vd'}, pg.evaluate("window.__plano.arLast()"))

    # ---------- las nuevas traen el último estilo ----------
    e.tool('arrow'); pg.evaluate("window.__plano.arSetLast({sh:'o',cv:.11,w:6.6,hd:2,ac:'az'})"); pg.wait_for_timeout(50)
    e.drag(150, 500, 330, 450, steps=10)
    nuevas = [d for d in arrows(e) if d['id'] != 'a1']
    n = nuevas[0] if nuevas else {}
    ok('la nueva trae onda, azul, gruesa y punta en los dos lados', n.get('sh') == 'o' and n.get('ac') == 'az' and n.get('w') == 6.6 and n.get('hd') == 2, n)
    pg.wait_for_timeout(1500)   # Chromium a veces pierde lo guardado si se recarga al instante
    pg.reload(); pg.wait_for_timeout(900)
    ul = pg.evaluate("window.__plano.arLast()")
    ok('lo último que se eligió en la barra se queda guardado en el aparato', ul['ac'] == 'rj' and ul['w'] == 1.6 and ul['sh'] == 'c', ul)

    # ---------- limpiar lo que llega de afuera ----------
    sucio = [
        {"id": "x1", "x1": 10, "y1": 10, "x2": 110, "y2": 10, "s": "z" * 200, "sz": 16, "ar": 1, "sh": "x", "cv": "a", "hd": 7, "ac": "zz", "w": 99, "col": "ng", "lb": "d", "st": [1, 2]},
        {"id": "x2", "x1": 10, "y1": 40, "x2": 110, "y2": 40, "s": "", "sz": 16, "sh": "c", "cv": .3, "hd": 2, "ac": "rj", "w": 3, "ar": 0},
        {"id": "x3", "x1": 10, "y1": 70, "x2": 110, "y2": 70, "s": "", "sz": 16, "ar": 1, "sh": "o", "cv": 9, "hd": 0, "ac": "mo", "w": 6.6},
    ]
    pg.evaluate("(j)=>window.__plano.load(j)", plan(sucio)); pg.wait_for_timeout(120)
    q = {d['id']: d for d in e.S()['dims']}
    ok('una flecha con datos malos queda limpia (nota corta, sin forma, color ni grosor inválidos)', q['x1'].get('ar') == 1 and all(k not in q['x1'] for k in ('sh', 'cv', 'hd', 'ac', 'w', 'col', 'lb', 'st')) and len(q['x1']['s']) == 80, q['x1'])
    ok('una medida con campos de flecha los pierde', all(k not in q['x2'] for k in ('ar', 'sh', 'cv', 'hd', 'ac', 'w')), q['x2'])
    ok('una onda con doblez enorme se acota; lo bueno se queda', q['x3'].get('cv') == .8 and q['x3'].get('hd') == 0 and q['x3'].get('ac') == 'mo' and q['x3'].get('w') == 6.6, q['x3'])

    # ---------- copiar y borrar ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='nota', ac='rj', w=4.8, hd=2), dict(M1)])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.selOne('dim:a1')"); pg.wait_for_timeout(100)
    clic('#insp button:has-text("Duplicar")')
    ar = arrows(e); cp = [d for d in ar if d['id'] != 'a1']
    ok('Duplicar: otra flecha igual, corrida 25', len(ar) == 2 and len(cp) == 1 and cp[0]['x1'] == 125 and cp[0]['y1'] == 325 and cp[0]['ac'] == 'rj' and cp[0]['w'] == 4.8 and cp[0]['hd'] == 2 and cp[0]['sh'] == 'c' and cp[0]['cv'] == .2 and cp[0]['s'] == 'nota', cp)
    clic('#insp button:has-text("Borrar")')
    ok('Borrar quita la copia', len(arrows(e)) == 1)
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(150)
    ok('Deshacer la trae de vuelta', len(arrows(e)) == 2)

    # ---------- varias piezas: se mueven juntas ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1), dict(M1)], [{"id": "s1", "t": "t120", "x": 500, "y": 300, "on": 1}])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.setView(330,330,1)"); pg.wait_for_timeout(80)
    pg.evaluate("window.__plano.selMulti(['dim:a1','sym:s1'])"); pg.wait_for_timeout(120)
    e.drag(500, 300, 540, 340, steps=8)
    a = one(e); s1 = [s for s in e.S()['syms'] if s['id'] == 's1'][0]
    ok('con varias elegidas la flecha se mueve con ellas, sin cambiar de forma', a['x1'] == 140 and a['y1'] == 340 and a['x2'] == 340 and a['cv'] == .2 and s1['x'] == 540, (a, s1['x']))

    # ---------- capas ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1), dict(M1)])); pg.wait_for_timeout(120)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    ok('con flechas, «Capas» trae «Flechas»', pg.locator('#layers .ln', has_text='Flechas').count() == 1)
    pg.click('#layers [aria-label="Bloquear flechas"]'); pg.wait_for_timeout(150)
    ok('bloqueada: no se elige con el dedo (sí con «any») y se ve tenue', pg.evaluate("window.__plano.pick(200,340)") is None and pg.evaluate("window.__plano.pick(200,340,true)") is not None and pg.evaluate("document.querySelectorAll('#svg g[opacity=\"0.4\"] path[stroke=\"%s\"]').length" % GREEN) >= 1)
    pg.click('#layers [aria-label="Desbloquear flechas"]'); pg.wait_for_timeout(100)
    pg.click('#layers [aria-label="Ocultar flechas"]'); pg.wait_for_timeout(150)
    ok('oculta: no se dibuja ni se elige', green_paths(pg) == 0 and pg.evaluate("window.__plano.pick(200,340,true)") is None)
    ok('ocultar «Flechas» no esconde las medidas', not pg.evaluate("window.__plano.lay()")['hide'].get('dim') and pg.evaluate("[...document.querySelectorAll('#svg text')].filter(t=>t.textContent==='2.7 m').length") == 1)
    pg.click('#layers [aria-label="Mostrar flechas"]'); pg.wait_for_timeout(150)
    ok('se vuelve a ver', green_paths(pg) >= 4)
    pg.click('#layers button:has-text("Solo símbolos")'); pg.wait_for_timeout(150)
    ok('«Solo símbolos» bloquea también las flechas', pg.evaluate("window.__plano.lay()")['lock'].get('fle') == 1 and pg.evaluate("window.__plano.pick(200,340)") is None)
    pg.click('#layers button:has-text("Todo libre")'); pg.wait_for_timeout(150)
    ok('«Todo libre» las suelta', not pg.evaluate("window.__plano.lay()")['lock'].get('fle') and pg.evaluate("window.__plano.pick(200,340)") is not None)
    pg.click('#layers button:has-text("Cerrar")'); pg.wait_for_timeout(80)
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(M1)])); pg.wait_for_timeout(120)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    ok('sin flechas «Capas» no trae «Flechas»', pg.locator('#layers .ln', has_text='Flechas').count() == 0)
    pg.click('#layers button:has-text("Cerrar")'); pg.wait_for_timeout(80)

    # ---------- unidades, escala y tablas: la nota de una flecha no es una medida ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='3 m'), dict(M1, s='3 m')])); pg.wait_for_timeout(120)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(200)
    pg.locator('#dlg .box button', has_text='Centímetros').first.click(); pg.wait_for_timeout(250)
    q = {d['id']: d for d in e.S()['dims']}
    ok('al cambiar de unidades la medida se convierte y la nota de la flecha no', q['m1']['s'] != '3 m' and q['a1']['s'] == '3 m', (q['m1']['s'], q['a1']['s']))
    pg.click('#dlg button:has-text("Listo")') if pg.locator('#dlg button:has-text("Listo")').count() else pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='3 m', cv=.2), dict(M1, s='4 m')])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.dimAjustar('m1')"); pg.wait_for_timeout(250)
    q = {d['id']: d for d in e.S()['dims']}
    ok('«Ajustar el dibujo» escala la flecha (puntas) pero no su nota ni su doblez', abs((q['a1']['x2'] - q['a1']['x1']) - 300) < 1.5 and q['a1']['s'] == '3 m' and q['a1']['cv'] == .2 and q['a1']['ar'] == 1, q['a1'])

    # ---------- hojas y machotes ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='nota', ac='rj', w=4.8, hd=2), dict(M1)])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.addHoja(true)"); pg.wait_for_timeout(250)
    c = [d for d in e.S()['dims'] if d.get('ar')]
    ok('una hoja nueva copiada trae la flecha con todo', len(c) == 1 and c[0]['ac'] == 'rj' and c[0]['w'] == 4.8 and c[0]['hd'] == 2 and c[0]['sh'] == 'c' and c[0]['s'] == 'nota' and c[0]['id'] != 'a1', c)
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='nota', ac='rj'), dict(M1)])); pg.wait_for_timeout(120)
    r = pg.evaluate("window.__plano.macCapture()")
    fa = [d for d in r['frag']['dims'] if d.get('ar')]
    ok('un machote guarda la flecha', r['ok'] and len(fa) == 1 and fa[0]['ac'] == 'rj' and fa[0]['cv'] == .2, r.get('msg'))
    r2 = pg.evaluate("window.__plano.macSave('con flecha')")
    mid = pg.evaluate("window.__plano.mac().items[window.__plano.mac().items.length-1].id")
    pg.evaluate("(j)=>window.__plano.load(j)", plan([], None, 150)); pg.wait_for_timeout(120)
    pg.evaluate("(i)=>window.__plano.macPut(i)", mid); pg.wait_for_timeout(250)
    pa = [d for d in e.S()['dims'] if d.get('ar')]
    pm = [d for d in e.S()['dims'] if not d.get('ar')]
    ok('al ponerlo en otro plano la flecha viene (con su doblez, que sigue al largo)', len(pa) == 1 and pa[0]['cv'] == .2 and pa[0]['s'] == 'nota' and pa[0]['ac'] == 'rj' and abs((pa[0]['x2'] - pa[0]['x1']) - 400) < 2, pa)
    ok('y la medida que no era flecha, medida', len(pm) == 1)

    # ---------- PDF, lista y DXF ----------
    pg.evaluate("(j)=>window.__plano.load(j)", plan([dict(A1, s='tumbar', ac='rj', hd=2), dict(M1)])); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(200)
    ok('el PDF lleva la flecha', pg.evaluate("document.querySelectorAll('#printRoot svg path[stroke=\"#d3202f\"]').length") >= 6, pg.evaluate("document.querySelectorAll('#printRoot svg path[stroke=\"#d3202f\"]').length"))
    tt = pg.evaluate("window.__plano.sheetTexts(0)")
    nota = [t for t in tt['texts'] if t['s'] == 'tumbar']
    ok('y su nota, a mano y del mismo color', len(nota) == 1 and nota[0]['hand'] is True and nota[0]['fill'] == '#d3202f', nota)
    dx = pg.evaluate("window.__plano.dxf('m')")
    ok('el DXF trae la capa FLECHAS con la curva, las puntas y la nota', 'FLECHAS' in dx and dx.count('\r\nFLECHAS\r\n') >= 12 and 'tumbar' in dx, dx.count('\r\nFLECHAS\r\n'))
    ok('las medidas siguen en COTAS', dx.count('\r\nCOTAS\r\n') >= 4, dx.count('\r\nCOTAS\r\n'))
    ms = pg.evaluate("window.__plano.meas()")
    ok('la tabla de medidas cuenta solo las medidas y numera sin saltos', len(ms['dims']) == 1 and ms['dims'][0]['lab'] == 'C1', ms['dims'])

    # ---------- cómo se ve ----------
    pg.evaluate("window.__plano.arSetLast({sh:'c',cv:.16,w:3.4,hd:1,ac:'vd'})")
    muestra = [
        dict(id='v1', x1=120, y1=150, x2=380, y2=150, s='recta', ar=1, ac='rj'),
        dict(id='v2', x1=120, y1=230, x2=380, y2=190, s='curva', ar=1, sh='c', cv=.2, ac='vd'),
        dict(id='v3', x1=120, y1=340, x2=380, y2=300, s='onda', ar=1, sh='o', cv=.11, ac='az', w=4.8),
        dict(id='v4', x1=380, y1=430, x2=120, y2=400, s='dos puntas', ar=1, sh='c', cv=-.18, hd=2, ac='nj', w=6.6),
        dict(id='v5', x1=250, y1=560, x2=250, y2=470, s='sube', ar=1, sh='c', cv=.3, ac='mo', w=2.4),
        dict(id='v6', x1=380, y1=520, x2=380, y2=600, s='baja', ar=1, ac='tu', hd=0),
    ]
    pg.evaluate("(j)=>window.__plano.load(j)", plan(muestra)); pg.wait_for_timeout(150)
    e.tool('select'); pg.evaluate("window.__plano.setView(250,370,1.1)"); pg.wait_for_timeout(200)
    e.shot('flecha_muestra')
    pg.evaluate("window.__plano.selOne('dim:v3')"); pg.wait_for_timeout(200)
    e.shot('flecha_elegida')

    ok('sin errores en la consola', len([x for x in e.errs if 'accounts.google' not in x[1] and 'redirector' not in x[1]]) == 0, e.errs[:3])
    e.close()
