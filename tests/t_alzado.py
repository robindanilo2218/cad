import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

# ---------------------------------------------------------------- un cuarto de 4 x 3 m, en metros, para saber qué debe salir
def cuarto(base):
    S = copy.deepcopy(base)
    S['ppm'] = 100
    S['par'] = {'m': 6, 'mar': 10, 'un': 'm', 'gw': 12, 'ht': 2.6, 'hs': 1.2, 'hc': 0.4, 'hp': 1.5, 'dc': 2}
    S['nodes'] = {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 500, 'y': 100}, 'n3': {'x': 500, 'y': 400}, 'n4': {'x': 100, 'y': 400}}
    S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
    S['wins'] = [{'id': 'v1', 'w': 'w1', 'off': 120, 'len': 100, 'k': 'v'}, {'id': 'd1', 'w': 'w3', 'off': 100, 'len': 90, 'k': 'd'}]
    S['syms'] = [{'id': 't1', 't': 't120', 'x': 250, 'y': 104, 'on': 1}, {'id': 's1', 't': 'sw', 'x': 420, 'y': 104, 'on': 1},
                 {'id': 'l1', 't': 'luz', 'x': 300, 'y': 250, 'on': 1}]
    S['objs'] = [{'id': 'o1', 't': 'ref', 'x': 150, 'y': 140, 'w': 70, 'h': 70, 'ht': 1.9, 'az': 0.3},
                 {'id': 'o2', 't': 'sofa', 'x': 300, 'y': 300, 'w': 150, 'h': 80}]
    S['rooms'] = [{'id': 'r1', 'n': 'Sala', 'x': 300, 'y': 250}]
    S['txts'] = []; S['dims'] = []; S['extras'] = []; S['ticks'] = []
    return S

def alz(pg): return pg.evaluate("window.__plano.alz()")
def abre(pg, wid, sg=None, it=None):
    pg.evaluate("([a,b,c])=>window.__plano.alzOpen(a,b,c)", [wid, sg, it]); pg.wait_for_timeout(350)
def hist(pg): return pg.evaluate("window.__plano.get().hist")
def hi(pg): return pg.evaluate("window.__plano.get().hi")
def altura(pg, id): return pg.evaluate("(i)=>window.__plano.altura(i)", id)
def objs(pg): return {o['id']: o for o in e_state(pg)['objs']}
def e_state(pg): return json.loads(pg.evaluate("window.__plano.state()"))
def cierra(pg):
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)

PTR = """([type,x,y,pt,pid])=>{
  const el=document.elementFromPoint(x,y)||document.querySelector('svg.alzsv');
  el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:pid,pointerType:pt,isPrimary:true,clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1}));
}"""
def scr(pg, x, z):
    """pantalla (x, y) de un punto de la pared: x en m desde la izquierda de quien mira, z en m desde el piso"""
    a = alz(pg); c = a['cam']
    r = pg.evaluate("(()=>{const r=document.querySelector('svg.alzsv').getBoundingClientRect();return [r.left,r.top]})()")
    return r[0] + c['ox'] + x * c['k'], r[1] + c['oy'] - z * c['k']
def gesto(pg, x0, y0, x1, y1, pt='touch', pasos=6, pid=7):
    pg.evaluate(PTR, ['pointerdown', x0, y0, pt, pid]); pg.wait_for_timeout(30)
    for i in range(1, pasos + 1):
        pg.evaluate(PTR, ['pointermove', x0 + (x1 - x0) * i / pasos, y0 + (y1 - y0) * i / pasos, pt, pid])
    pg.evaluate(PTR, ['pointerup', x1, y1, pt, pid]); pg.wait_for_timeout(150)
def pto(pg, pk, id, x0, x1, z0, z1):
    """un punto de la pantalla dentro de esa pieza donde lo que queda arriba es ella misma (otros muebles pueden taparla)"""
    for fx in (.5, .25, .75, .15, .85):
        for fz in (.5, .25, .75, .15, .85):
            x, y = scr(pg, x0 + (x1 - x0) * fx, z0 + (z1 - z0) * fz)
            h = pg.evaluate("([x,y])=>{let t=document.elementFromPoint(x,y);while(t&&t.getAttribute&&!t.getAttribute('data-pk'))t=t.parentNode;return t&&t.getAttribute?[t.getAttribute('data-pk'),t.getAttribute('data-id')]:null}", [x, y])
            if h == [pk, id]: return x, y
    return None
def seg(pg, texto): return pg.locator('#sdg .alzpn .segb button:text-is("%s")' % texto)
def campo(pg, texto):
    return pg.locator('#sdg .alzpn label.rf', has_text=texto).locator('input')

with sync_playwright() as p:
    # ================================================================ el cuarto de prueba
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    pg.evaluate("(s)=>window.__plano.load(s)", cuarto(base)); pg.wait_for_timeout(300)

    # ---- lo que se guarda: el alto de un mueble y a qué altura va colgado
    st = e_state(pg); o = {x['id']: x for x in st['objs']}
    ok('el plano guarda el alto (ht) y lo colgado (az) de un mueble cualquiera', near(o['o1'].get('ht'), 1.9, .001) and near(o['o1'].get('az'), .3, .001), o['o1'])
    bad = copy.deepcopy(cuarto(base)); bad['objs'][0]['ht'] = 99; bad['objs'][1]['az'] = -2
    pg.evaluate("(s)=>window.__plano.load(s)", bad); pg.wait_for_timeout(200)
    o = {x['id']: x for x in e_state(pg)['objs']}
    ok('un alto absurdo se descarta y un colgado negativo también', 'ht' not in o['o1'] and 'az' not in o['o2'], [o['o1'].get('ht'), o['o2'].get('az')])
    pg.evaluate("(s)=>window.__plano.load(s)", cuarto(base)); pg.wait_for_timeout(250)

    # ---- abrir la pared de arriba por dentro
    ok('antes de abrir no hay vista', alz(pg) is None)
    abre(pg, 'w1')
    a = alz(pg)
    ok('se abre la pared w1', a is not None and a['wid'] == 'w1', a and a['wid'])
    ok('abre por dentro (lado +1) y 2D', a['sg'] == 1 and a['v'] == '2d', [a['sg'], a['v']])
    ok('los lados se llaman «Por dentro · Sala» y «Por fuera»', a['names'] == ['Por dentro · Sala', 'Por fuera'] and a['kinds'] == ['in', 'out'], [a['names'], a['kinds']])
    ok('largo 4 m, grueso 12 cm, techo 2.6 m', near(a['L'], 4, .01) and near(a['T'], .12, .005) and near(a['Hmax'], 2.6, .001) and near(a['Hmin'], 2.6, .001), [a['L'], a['T'], a['Hmax']])
    ok('el techo plano son dos puntos', len(a['top']) == 2, a['top'])
    op = a['ops']
    ok('una abertura: la ventana V1 de 1.20 a 2.20 m, antepecho .9 y alto 1.2', len(op) == 1 and op[0]['lab'] == 'V1' and near(op[0]['x0'], 1.2) and near(op[0]['x1'], 2.2) and near(op[0]['an'], .9) and near(op[0]['al'], 1.2), op)
    sy = {s['id']: s for s in a['sy']}
    ok('se ven la toma (a 1.50 m, 40 cm del piso) y el interruptor (a 3.20 m, 1.20 m)', set(sy) == {'t1', 's1'} and near(sy['t1']['x'], 1.5) and near(sy['t1']['z'], .4) and near(sy['s1']['x'], 3.2) and near(sy['s1']['z'], 1.2), sy)
    ok('de entrada a 1 m: la luz del centro y el sofá no entran', 'l1' not in sy and [x['id'] for x in a['ob']] == ['o1'], [x['id'] for x in a['ob']])
    ob = a['ob'][0]
    ok('el refrigerador: de .15 a .85 m, alto 1.9 y colgado a .3 (lo guardado)', near(ob['x0'], .15) and near(ob['x1'], .85) and near(ob['ht'], 1.9) and near(ob['az'], .3), ob)
    e.shot('alz_cuarto_2d')

    # ---- muebles más lejos
    seg(pg, '2 m').click(); pg.wait_for_timeout(300)
    a = alz(pg)
    ok('«2 m» suma la luz del techo y el sofá', {s['id'] for s in a['sy']} == {'t1', 's1', 'l1'} and [x['id'] for x in a['ob']] == ['o2', 'o1'], [[s['id'] for s in a['sy']], [x['id'] for x in a['ob']]])
    ok('el sofá va primero (más lejano) y el refrigerador al final', a['ob'][0]['id'] == 'o2' and a['ob'][0]['d0'] > a['ob'][1]['d0'], [x['d0'] for x in a['ob']])
    seg(pg, 'Todo').click(); pg.wait_for_timeout(300)
    ok('«Todo» sigue con los mismos', alz(pg)['dp'] == 99 and len(alz(pg)['ob']) == 2)
    seg(pg, '30 cm').click(); pg.wait_for_timeout(300)
    ok('«30 cm» deja solo lo pegado a la pared', len(alz(pg)['ob']) == 1 and alz(pg)['dp'] == .3)
    seg(pg, '1 m').click(); pg.wait_for_timeout(300)
    ok('«1 m» vuelve a lo de al lado', len(alz(pg)['ob']) == 1 and alz(pg)['dp'] == 1)

    # ---- por fuera: todo al revés y lo de adentro no se ve
    pg.locator('#sdg .alzbar button', has_text='Por fuera').click(); pg.wait_for_timeout(350)
    a = alz(pg)
    ok('por fuera: lado -1 y el título del botón marcado', a['sg'] == -1)
    ok('por fuera la ventana queda espejada: de 1.80 a 2.80 m', len(a['ops']) == 1 and near(a['ops'][0]['x0'], 1.8) and near(a['ops'][0]['x1'], 2.8), a['ops'])
    ok('por fuera no se ve el refrigerador (está del otro lado)', len(a['ob']) == 0, a['ob'])
    sy = {s['id']: s for s in a['sy']}
    ok('las piezas de la pared se ven por los dos lados, espejadas (toma a 2.50 m)', 't1' in sy and sy['t1']['both'] and near(sy['t1']['x'], 2.5), sy.get('t1'))
    # el dibujo ocupa todo el lugar (no queda chico por haberlo medido antes de tiempo)
    d = pg.evaluate("(()=>{const sv=document.querySelector('svg.alzsv');const vb=sv.getAttribute('viewBox').split(' ');return [+vb[2],+vb[3],sv.parentNode.clientWidth,sv.parentNode.clientHeight]})()")
    ok('el dibujo mide lo mismo que su lugar en pantalla', abs(d[0] - d[2]) <= 1 and abs(d[1] - d[3]) <= 1, d)
    e.shot('alz_cuarto_fuera')
    pg.locator('#sdg .alzbar button', has_text='Por dentro').click(); pg.wait_for_timeout(300)

    # ---- las paredes de al lado
    w0 = alz(pg)['wid']; vistos = [w0]
    for i in range(4):
        pg.locator('#sdg button[aria-label="Pared siguiente"]').click(); pg.wait_for_timeout(250)
        vistos.append(alz(pg)['wid'])
    ok('«Pared siguiente» recorre las cuatro paredes del cuarto y vuelve a la primera', len(set(vistos[:4])) == 4 and vistos[4] == w0, vistos)
    ok('en todas se ve desde adentro', alz(pg)['sg'] == 1)
    pg.locator('#sdg button[aria-label="Pared anterior"]').click(); pg.wait_for_timeout(250)
    ok('«Pared anterior» da la vuelta al revés', alz(pg)['wid'] == vistos[3], [alz(pg)['wid'], vistos[3]])
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(250)
    ok('la flecha → de la computadora también pasa a la siguiente', alz(pg)['wid'] == w0, alz(pg)['wid'])
    abre(pg, 'w3', 1)
    a = alz(pg)
    ok('la pared de abajo (w3): la puerta D1 va al piso y mide 2.10 de alto', len(a['ops']) == 1 and a['ops'][0]['lab'] == 'D1' and near(a['ops'][0]['an'], 0) and near(a['ops'][0]['al'], 2.1), a['ops'])
    ok('desde adentro de w3 la puerta va de 1.00 a 1.90 m (se mide desde el nodo donde empieza la pared)', near(a['ops'][0]['x0'], 1.0) and near(a['ops'][0]['x1'], 1.9), [a['ops'][0]['x0'], a['ops'][0]['x1']])
    abre(pg, 'w1')

    # ---- isométrica y lo que se recuerda
    pg.locator('#sdg .alzbar button', has_text='Isométrica').click(); pg.wait_for_timeout(400)
    a = alz(pg)
    n = pg.evaluate("document.querySelectorAll('svg.alzsv polygon').length")
    ok('isométrica: hay un dibujo en volumen', a['v'] == 'iso' and n > 15, n)
    ok('en isométrica aparece «Girar»', pg.locator('#sdg .alzpn button', has_text='Girar').count() == 1)
    pg.locator('#sdg .alzpn button', has_text='Girar').click(); pg.wait_for_timeout(300)
    ok('«Girar» cambia el lado desde donde se mira', alz(pg)['m'] == -1, alz(pg)['m'])
    e.shot('alz_cuarto_iso')
    gd = json.loads(pg.evaluate("localStorage.getItem(Object.keys(localStorage).filter(k=>k.endsWith('-alz'))[0])"))
    ok('se recuerda en este aparato: isométrica, giro y lo demás', gd['v'] == 'iso' and gd['m'] == -1 and gd['dp'] == 1 and gd['per'] == 1, gd)
    pg.locator('#sdg .alzbar button', has_text='2D recto').click(); pg.wait_for_timeout(300)
    pg.locator('#sdg .alzpn button', has_text='Persona').click(); pg.wait_for_timeout(250)
    ok('«Persona» se apaga y el dibujo no la trae', alz(pg)['tg']['per'] == 0 and pg.evaluate("document.querySelectorAll('svg.alzsv [data-pk=per]').length") == 0)
    pg.locator('#sdg .alzpn button', has_text='Persona').click(); pg.wait_for_timeout(250)
    ok('y se vuelve a prender', alz(pg)['tg']['per'] == 1 and pg.evaluate("document.querySelectorAll('svg.alzsv [data-pk=per]').length") >= 1)
    cierra(pg)
    ok('Esc cierra la vista', alz(pg) is None and pg.evaluate("document.getElementById('sdg').hidden"))
    # ---- de una pieza a su pared (para «Ver pared» sin elegir la pared): la más cercana; una pieza de pared lejos de toda pared no es de ninguna
    c2 = cuarto(base); c2['syms'].append({'id': 'f1', 't': 't120', 'x': 300, 'y': 250, 'on': 1})
    pg.evaluate("(s)=>window.__plano.load(s)", c2); pg.wait_for_timeout(250)
    def pk(k, i): return pg.evaluate("([k,i])=>window.__plano.alzPickOf(k,i)", [k, i])
    ok('un toma pegado a una pared elige esa pared', (pk('sym', 't1') or {}).get('wid') == 'w1', pk('sym', 't1'))
    ok('una luz del techo elige la pared más cercana aunque esté lejos', (pk('sym', 'l1') or {}).get('wid') is not None, pk('sym', 'l1'))
    ok('un toma a 1.5 m de toda pared no elige ninguna (entonces se pide tocar la pared)', pk('sym', 'f1') is None, pk('sym', 'f1'))
    ok('una ventana elige su pared y se queda elegida', (pk('win', 'v1') or {}).get('wid') == 'w1' and pk('win', 'v1')['item'] == {'k': 'win', 'id': 'v1'}, pk('win', 'v1'))
    ok('un mueble elige la pared más cercana', (pk('obj', 'o1') or {}).get('wid') in ('w1', 'w4'), pk('obj', 'o1'))
    ok('lo que no existe no elige nada', pk('sym', 'nope') is None)
    ok('sin errores en la consola (cuarto)', not e.errs, e.errs[:3])
    e.close()

    # ================================================================ la casa de ejemplo
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1200)
    pg = e.pg

    # ---- desde el engranaje «Pantalla»: «Ver pared»; sin nada elegido se toca la pared que se quiere ver
    pg.wait_for_timeout(300)
    PIDE = 'Toca la pared que quieres ver de frente'
    def txt(): return pg.evaluate("document.body.innerText")
    def engranaje():
        pg.evaluate("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(250)
        return pg.locator('#dockStrip .db', has_text='Ver pared')
    ok('al entrar no hay nada elegido', e.st()['sel'] is None, e.st()['sel'])
    bp = engranaje()
    ok('el engranaje «Pantalla» trae «Ver pared»', bp.count() == 1, bp.count())
    e.shot('alz_engranaje')
    bp.first.click(); pg.wait_for_timeout(350)
    ok('sin nada elegido pide tocar la pared y no abre nada todavía', alz(pg) is None and PIDE in txt(), txt()[:80])
    e.shot('alz_pedir_pared')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('Esc cancela el aviso', alz(pg) is None and PIDE not in txt())
    pg.keyboard.press('Shift+V'); pg.wait_for_timeout(300)
    ok('Mayús + V sin nada elegido pide lo mismo', alz(pg) is None and PIDE in txt())
    pg.locator('#insp button', has_text='Cancelar').first.click(); pg.wait_for_timeout(250)
    ok('«Cancelar» también lo cierra', PIDE not in txt())
    S = e.S(); wq = [x for x in S['walls'] if x['id'] == 'w32'][0]; na = S['nodes'][wq['a']]; nb = S['nodes'][wq['b']]
    engranaje().first.click(); pg.wait_for_timeout(350)
    e.tap((na['x'] + nb['x']) / 2, (na['y'] + nb['y']) / 2); pg.wait_for_timeout(500)
    a = alz(pg)
    ok('tocar una pared en el plano abre su vista de frente', a is not None and a['wid'] == 'w32', a and a['wid'])
    ok('y el aviso ya no está', PIDE not in txt())
    cierra(pg)
    abre(pg, 'w32')
    a = alz(pg)
    ok('la pared w32 de la casa trae 3 aberturas, 5 piezas y 5 muebles', len(a['ops']) == 3 and len(a['sy']) == 5 and len(a['ob']) == 5, [len(a['ops']), len(a['sy']), len(a['ob'])])
    ok('los dos lados son cuartos y se llaman por su nombre', a['kinds'] == ['in', 'in'] and a['names'] == ['Cocina/Sala/Comedor', 'Patio'], a['names'])
    ok('el título dice «Pared n de m» (corto)', re.match(r'^Pared \d+ de \d+$', pg.inner_text('#sdg .sdt').strip()) is not None, pg.inner_text('#sdg .sdt'))
    sw = [s for s in a['sy'] if s['t'] == 'sw'][0]; sid = sw['id']

    # ---- con el dedo, una pieza se corre solo si ya está elegida
    h0 = hist(pg); x0, y0 = scr(pg, sw['x'], sw['z'])
    gesto(pg, x0, y0, x0, y0 - 40)
    a = alz(pg)
    ok('un dedo sobre una pieza sin elegir mueve la vista, no la pieza', hist(pg) == h0 and altura(pg, sid)['own'] is None and a['sel'] is None, [hist(pg), h0, altura(pg, sid), a['sel']])
    x0, y0 = scr(pg, sw['x'], sw['z'])
    gesto(pg, x0, y0, x0, y0 + 1, pasos=1)
    a = alz(pg)
    ok('tocarla la elige', a['sel'] == {'k': 'sym', 'id': sid}, a['sel'])
    ok('y abajo aparece su tarjeta con «Altura» y «Desde la izquierda»', campo(pg, 'Altura').count() == 1 and campo(pg, 'Desde la izquierda').count() == 1)
    e.shot('alz_casa_sel')
    # ahora sí se arrastra: arriba = más alto
    sw = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    k = alz(pg)['cam']['k']
    pt = pto(pg, 'sym', sid, sw['x'] - .04, sw['x'] + .04, sw['z'] - .06, sw['z'] + .06)
    ok('hay un punto donde tocar el interruptor', pt is not None)
    x0, y0 = pt
    gesto(pg, x0, y0, x0, y0 - 0.5 * k)
    a2 = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    ok('arrastrarla medio metro hacia arriba la sube (~+0.5 m)', near(a2['z'], sw['z'] + .5, .1) and a2['own'], [sw['z'], a2['z']])
    ok('no se corrió a los lados', near(a2['x'], sw['x'], .03), [sw['x'], a2['x']])
    Hc = alz(pg)['top'][0][1]
    ok('al subirlo su bajada se acorta lo mismo (techo − altura)', a2['dr'] is not None and sw['dr'] is not None and near(a2['dr']['L'], Hc - a2['z'], .02) and near(a2['dr']['L'], sw['dr']['L'] - .5, .12), [sw['dr'], a2['dr'], Hc])
    ok('quedó guardado en el plano (altura propia) y como un solo paso de Atrás', altura(pg, sid)['own'] is not None and hist(pg) == h0 + 1, [altura(pg, sid), hist(pg), h0])
    pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)
    a3 = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    ok('Atrás la deja como estaba', near(a3['z'], sw['z'], .005) and altura(pg, sid)['own'] is None, [a3['z'], altura(pg, sid)])
    pg.locator('#sdg button[aria-label^="Adelante"]').click(); pg.wait_for_timeout(300)
    ok('Adelante la vuelve a subir', near([s for s in alz(pg)['sy'] if s['id'] == sid][0]['z'], a2['z'], .005))
    pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)

    # ---- correrla por la pared (no se sale de la pared)
    sw = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    k = alz(pg)['cam']['k']; x0, y0 = pto(pg, 'sym', sid, sw['x'] - .04, sw['x'] + .04, sw['z'] - .06, sw['z'] + .06)
    gesto(pg, x0, y0, x0 + 12 * k, y0)       # doce metros a la derecha: mucho más que la pared
    a2 = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    ok('arrastrada de más a la derecha, se queda cerca de la punta de la pared y se sigue viendo (no se mete en la pared de al lado)', a2['x'] >= alz(pg)['L'] - .4 and a2['x'] <= alz(pg)['L'] - .05, [a2['x'], alz(pg)['L']])
    pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)

    # ---- escribir la altura
    sw = [s for s in alz(pg)['sy'] if s['id'] == sid][0]
    c = campo(pg, 'Altura')
    if c.count() == 0:
        x0, y0 = pto(pg, 'sym', sid, sw['x'] - .04, sw['x'] + .04, sw['z'] - .06, sw['z'] + .06); gesto(pg, x0, y0, x0, y0, pasos=1); c = campo(pg, 'Altura')
    c.fill('1.45m'); c.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('escribir 1.45 m en la tarjeta le da esa altura', near(altura(pg, sid)['h'], 1.45, .001), altura(pg, sid))
    ok('y aparece «Altura normal»', pg.locator('#sdg .alzpn button', has_text='Altura normal').count() == 1)
    pg.locator('#sdg .alzpn button', has_text='Altura normal').click(); pg.wait_for_timeout(300)
    ok('«Altura normal» la deja como siempre', altura(pg, sid)['own'] is None and near(altura(pg, sid)['h'], 1.2, .001), altura(pg, sid))

    # ---- con el ratón se corre directo, también una ventana
    a = alz(pg); k = a['cam']['k']; v = None
    for o in a['ops']:
        pt = pto(pg, 'win', o['id'], o['x0'] + .05, o['x1'] - .05, o['an'] + o['al'] * .5, o['an'] + o['al'] - .05)
        if pt and o['kd'] in ('v', 'f'): v = o; break
    ok('hay una ventana que se puede tocar sin que un mueble la tape', v is not None)
    vid = v['id']; x0, y0 = pt
    h0 = hist(pg)
    gesto(pg, x0, y0, x0 + .3 * k, y0, pt='mouse')
    v2 = [o for o in alz(pg)['ops'] if o['id'] == vid][0]
    ok('con el ratón la ventana se corre sola (+0.3 m)', near(v2['x0'], v['x0'] + .3, .05) and hist(pg) == h0 + 1, [v['x0'], v2['x0'], hist(pg), h0])
    pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)
    ok('Atrás la devuelve', near([o for o in alz(pg)['ops'] if o['id'] == vid][0]['x0'], v['x0'], .01))

    # ---- un mueble colgado: se escribe a qué altura va
    a = alz(pg); tv = [o for o in a['ob'] if o['az'] > 0][0]; oid = tv['id']
    pg.evaluate("(id)=>window.__plano.alzSet('sel',{k:'obj',id:id})", oid); pg.evaluate("window.__plano.alzDraw()"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(350)
    c = campo(pg, 'Del piso a su base'); c.fill('0.9m'); c.dispatch_event('change'); pg.wait_for_timeout(300)
    o = [o for o in alz(pg)['ob'] if o['id'] == oid][0]
    ok('«Del piso a su base»: 0.9 m para el mueble colgado', near(o['az'], .9, .001), o)
    ok('queda en el plano (o.az)', near(objs(pg)[oid].get('az'), .9, .001), objs(pg)[oid])
    c = campo(pg, 'Altura'); c.fill('0.5m'); c.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('«Altura»: el alto del mueble se cambia y se guarda (ht)', near(objs(pg)[oid].get('ht'), .5, .001) and near([o for o in alz(pg)['ob'] if o['id'] == oid][0]['ht'], .5, .001), objs(pg)[oid])
    pg.locator('#sdg .alzpn button', has_text='Sin colgar').click(); pg.wait_for_timeout(300)
    ok('«Sin colgar» vuelve a donde va de siempre', 'az' not in objs(pg)[oid], objs(pg)[oid])
    # un mueble de piso: se corre a los lados pero no sube
    fl = [o for o in alz(pg)['ob'] if o['az'] == 0 and not o['col'] and not o['steps']][-1]
    pg.evaluate("(id)=>window.__plano.alzSet('sel',{k:'obj',id:id})", fl['id']); pg.evaluate("window.__plano.alzDraw()"); pg.wait_for_timeout(200)
    pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(350)
    a = alz(pg); fl = [o for o in a['ob'] if o['id'] == fl['id']][0]; k = a['cam']['k']
    pt = pto(pg, 'obj', fl['id'], fl['x0'] + .02, fl['x1'] - .02, .02, fl['ht'] - .02)
    ok('hay un punto donde tocar el mueble de piso', pt is not None)
    x0, y0 = pt
    gesto(pg, x0, y0, x0 + .2 * k, y0 - .6 * k)
    f2 = [o for o in alz(pg)['ob'] if o['id'] == fl['id']][0]
    ok('un mueble de piso se corre a los lados pero no se levanta', near(f2['x0'], fl['x0'] + .2, .06) and f2['az'] == 0, [fl['x0'], f2['x0'], f2['az']])
    pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)

    # ---- desde el plano: el botón «Ver pared», la tecla y las aberturas
    cierra(pg)
    pg.evaluate("window.__plano.selone('wall','w32')"); pg.wait_for_timeout(250)
    b = pg.locator('#insp button:visible', has_text='Ver pared')
    ok('la tarjeta de una pared trae «Ver pared» a la vista (primera página)', b.count() == 1, b.count())
    e.shot('alz_tarjeta_pared')
    b.first.click(); pg.wait_for_timeout(450)
    ok('el botón abre esa pared', alz(pg) is not None and alz(pg)['wid'] == 'w32')
    cierra(pg)
    pg.evaluate("window.__plano.selone('wall','w32')"); pg.wait_for_timeout(250)
    pg.keyboard.press('Shift+V'); pg.wait_for_timeout(450)
    ok('Mayús + V abre la pared elegida', alz(pg) is not None and alz(pg)['wid'] == 'w32', alz(pg) and alz(pg)['wid'])
    cierra(pg)
    S = e.S(); win = [v for v in S['wins'] if v['w'] == 'w32' and v.get('k', 'v') in ('v', 'f')][0]
    pta = [v for v in S['wins'] if v['w'] == 'w32' and v.get('k') == 'd'][0]
    pg.evaluate("(id)=>window.__plano.selone('win',id)", win['id']); pg.wait_for_timeout(250)
    pg.keyboard.press('Shift+V'); pg.wait_for_timeout(450)
    a = alz(pg)
    ok('desde una ventana abre su pared y deja la ventana elegida', a is not None and a['wid'] == 'w32' and a['sel'] == {'k': 'win', 'id': win['id']}, a and [a['wid'], a['sel']])
    ok('con la ventana elegida su tarjeta trae «Alto» y «Antepecho»', campo(pg, 'Alto').count() == 1 and campo(pg, 'Antepecho').count() == 1)
    cierra(pg)
    pg.evaluate("(id)=>window.__plano.selone('win',id)", pta['id']); pg.wait_for_timeout(250)
    pg.keyboard.press('Shift+V'); pg.wait_for_timeout(450)
    ok('con la puerta elegida la tarjeta trae «Alto» y no «Antepecho»', campo(pg, 'Alto').count() == 1 and campo(pg, 'Antepecho').count() == 0)
    cierra(pg)
    pg.evaluate("window.__plano.selone('sym','%s')" % sid); pg.wait_for_timeout(250)
    pg.keyboard.press('Shift+V'); pg.wait_for_timeout(450)
    a = alz(pg)
    ok('desde una pieza (interruptor) abre la pared donde está', a is not None and a['wid'] == 'w32' and a['sel'] == {'k': 'sym', 'id': sid}, a and [a['wid'], a['sel']])
    cierra(pg)
    pg.evaluate("window.__plano.selone('sym','%s')" % sid); pg.wait_for_timeout(300)
    ok('la tarjeta de una pieza también trae «Ver pared»', pg.locator('#insp button', has_text='Ver pared').count() == 1)
    pg.evaluate("window.__plano.selone('obj','%s')" % oid); pg.wait_for_timeout(300)
    ok('y la de un mueble', pg.locator('#insp button', has_text='Ver pared').count() == 1)
    pg.locator('#insp button', has_text='Ver pared').first.evaluate("b=>b.click()"); pg.wait_for_timeout(450)
    a = alz(pg)
    ok('el botón de un mueble abre su pared con el mueble elegido', a is not None and a['sel'] == {'k': 'obj', 'id': oid}, a and [a['wid'], a['sel']])
    cierra(pg)

    # ---- «Mover»: cuánto y hacia dónde (izquierda o derecha, como se ve la pared)
    abre(pg, 'w32')
    a = alz(pg); sw = [s for s in a['sy'] if s['t'] == 'sw'][0]; sid = sw['id']
    def elige(k, i):
        pg.evaluate("([k,i])=>window.__plano.alzSet('sel',{k:k,id:i})", [k, i]); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(300)
    def campo_mv(): return pg.locator('#sdg .alzmv input')
    def boton(t): return pg.locator('#sdg .alzmv button', has_text=t)
    def pos(k, i):
        lst = alz(pg)['sy' if k == 'sym' else ('ops' if k == 'win' else 'ob')]
        it = [q for q in lst if q['id'] == i][0]
        return it['x'] if k == 'sym' else it['x0']
    elige('sym', sid)
    bt = pg.locator('#sdg .alzmv button')
    ok('la tarjeta trae «Mover»: cuánto, con los botones Izquierda y Derecha', campo_mv().count() == 1 and bt.count() == 2 and 'Izquierda' in bt.nth(0).inner_text() and 'Derecha' in bt.nth(1).inner_text())
    ok('la cantidad empieza en 10 (la de «Mover» del plano), en la unidad del plano (pulgadas)', campo_mv().input_value() == '10' and pg.inner_text('#sdg .alzmv .un').strip() == 'in', [campo_mv().input_value()])
    h0 = hi(pg); x0 = pos('sym', sid)
    boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('«Derecha» la corre 10 pulgadas hacia la derecha como se ve la pared', near(pos('sym', sid) - x0, .254, .01), [x0, pos('sym', sid)])
    ok('y es un solo paso de Atrás', hi(pg) == h0 + 1, [hi(pg), h0])
    boton('Izquierda').click(); pg.wait_for_timeout(300)
    ok('«Izquierda» la devuelve', near(pos('sym', sid), x0, .01), [x0, pos('sym', sid)])
    campo_mv().fill('1 ft'); boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('se puede escribir «1 ft»: corre 30.5 cm', near(pos('sym', sid) - x0, .3048, .01), [x0, pos('sym', sid)])
    campo_mv().fill(''); h1 = hi(pg); boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('sin cantidad avisa y no mueve', 'Escribe cuánto mover' in pg.inner_text('#toast') and hi(pg) == h1, pg.inner_text('#toast'))
    campo_mv().fill('2000'); boton('Derecha').click(); pg.wait_for_timeout(300)
    lim = pos('sym', sid); h2 = hi(pg)
    ok('con una cantidad enorme se queda al final de la pared, sin salirse', alz(pg)['L'] - .45 <= lim <= alz(pg)['L'], [lim, alz(pg)['L']])
    if boton('Derecha').is_enabled(): boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('y ahí ya no se mueve más ni agrega pasos de Atrás', near(pos('sym', sid), lim, .001) and hi(pg) == h2, [pos('sym', sid), lim, hi(pg), h2])
    campo_mv().fill('10')
    # la puerta y un mueble también se corren; del otro lado de la pared, «Derecha» sigue siendo la derecha de quien mira
    pta = [o for o in alz(pg)['ops'] if o['kd'] == 'd'][0]; elige('win', pta['id']); d0 = pos('win', pta['id'])
    boton('Izquierda').click(); pg.wait_for_timeout(300)
    ok('la puerta se corre a la izquierda', near(d0 - pos('win', pta['id']), .254, .01), [d0, pos('win', pta['id'])])
    mb = [o for o in alz(pg)['ob'] if o['x1'] < alz(pg)['L'] - .3 and o['x0'] > .3][0]; elige('obj', mb['id']); m0 = pos('obj', mb['id'])
    boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('un mueble se corre a la derecha', near(pos('obj', mb['id']) - m0, .254, .01), [mb['name'], m0, pos('obj', mb['id'])])
    pg.locator('#sdg .alzbar button', has_text='Patio').click(); pg.wait_for_timeout(350)
    ok('desde el otro lado', alz(pg)['sg'] == -1, alz(pg)['sg'])
    elige('win', pta['id']); d1 = pos('win', pta['id'])
    boton('Derecha').click(); pg.wait_for_timeout(300)
    ok('por fuera «Derecha» mueve hacia la derecha de quien mira (y en el plano va al otro sentido)', near(pos('win', pta['id']) - d1, .254, .01), [d1, pos('win', pta['id'])])
    for _ in range(12):
        if hi(pg) <= h0: break
        pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(200)
    pg.locator('#sdg .alzbar button', has_text='Cocina').click(); pg.wait_for_timeout(350)
    ok('con Atrás todo vuelve a su lugar', near(pos('sym', sid), x0, .001) and near(pos('obj', mb['id']), m0, .001), [pos('sym', sid), x0, pos('obj', mb['id']), m0])
    cierra(pg)

    # ---- las bajadas de tubo: del techo (o del piso) hasta cada caja, del color de su circuito
    abre(pg, 'w32')
    a = alz(pg); Hc = a['top'][0][1]
    sw = [s for s in a['sy'] if s['t'] == 'sw'][0]; sid = sw['id']
    t1 = [s for s in a['sy'] if s['t'] == 't120'][0]
    ok('el interruptor baja del techo: trae circuito, tablero y los metros (techo − altura)', sw['dr'] is not None and re.match(r'^C\d+$', sw['dr']['c']) is not None and bool(sw['dr']['pn']) and sw['dr']['up'] is False and near(sw['dr']['L'], Hc - sw['z'], .02), [sw['dr'], Hc, sw['z']])
    ok('el toma también baja del techo, de otro circuito', t1['dr'] is not None and near(t1['dr']['L'], Hc - t1['z'], .02) and t1['dr']['c'] != sw['dr']['c'], t1['dr'])
    sin = [s for s in a['sy'] if s['t'] in ('tv', 'dat')]
    ok('las piezas que alimenta la pared (TV, datos) no tienen bajada', len(sin) == 2 and all(s['dr'] is None for s in sin), [(s['t'], s['dr']) for s in sin])
    n = len([s for s in a['sy'] if s['dr']])
    def q(sel): return pg.evaluate("(s)=>document.querySelectorAll(s).length", sel)
    ok('en 2D recto hay una línea de bajada por cada pieza que baja', n == 3 and q('svg.alzsv [data-dr]') == n, [n, q('svg.alzsv [data-dr]')])
    col = pg.evaluate(r"""(id)=>{const g=document.querySelector('svg.alzsv [data-dr="'+id+'"]');const l=g&&g.querySelector('[stroke]');return l?l.getAttribute('stroke'):null}""", sid)
    ok('y es del color de su circuito', col == sw['dr']['col'], [col, sw['dr']['col']])
    tx = pg.evaluate("[].map.call(document.querySelectorAll('svg.alzsv [data-drl]'),g=>g.textContent)")
    ok('con Medidas prendidas cada una trae sus metros con la flecha ↓', len(tx) == n and all('↓' in t for t in tx), tx)
    e.shot('alz_bajadas')
    pg.locator('#sdg .alzpn button', has_text='Medidas').click(); pg.wait_for_timeout(250)
    ok('sin «Medidas» la línea se queda y los metros se van', q('svg.alzsv [data-dr]') == n and q('svg.alzsv [data-drl]') == 0)
    pg.locator('#sdg .alzpn button', has_text='Medidas').click(); pg.wait_for_timeout(250)
    pg.locator('#sdg .alzpn button', has_text='Tubos').click(); pg.wait_for_timeout(250)
    ok('«Tubos» se apaga: sin líneas ni metros de bajada', alz(pg)['tg']['tub'] == 0 and q('svg.alzsv [data-dr]') == 0 and q('svg.alzsv [data-drl]') == 0)
    gd = json.loads(pg.evaluate("localStorage.getItem(Object.keys(localStorage).filter(k=>k.endsWith('-alz'))[0])"))
    ok('se recuerda en este aparato', gd.get('tub') == 0, gd)
    pg.locator('#sdg .alzpn button', has_text='Tubos').click(); pg.wait_for_timeout(250)
    ok('y se vuelve a prender', alz(pg)['tg']['tub'] == 1 and q('svg.alzsv [data-dr]') == n)
    pg.locator('#sdg .alzbar button', has_text='Isométrica').click(); pg.wait_for_timeout(350)
    ok('en isométrica también se dibujan las bajadas', alz(pg)['v'] == 'iso' and q('svg.alzsv [data-dr]') == n, [alz(pg)['v'], q('svg.alzsv [data-dr]')])
    e.shot('alz_bajadas_iso')
    pg.locator('#sdg .alzbar button', has_text='2D recto').click(); pg.wait_for_timeout(350)
    pg.evaluate("(id)=>window.__plano.alzSet('sel',{k:'sym',id:id})", sid); pg.evaluate("window.__plano.alzDraw()"); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(300)
    ct = pg.inner_text('#sdg .alzdr') if q('#sdg .alzdr') else ''
    ok('con el interruptor elegido su tarjeta dice por dónde baja el tubo y de qué circuito', 'Baja del techo' in ct and sw['dr']['c'] in ct and sw['dr']['pn'] in ct, ct)
    cierra(pg)
    # con el tubo por el piso, el toma sube del piso y el interruptor sigue bajando del techo
    S2 = e.S(); S2['par']['pt'] = 'p'
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(300)
    abre(pg, 'w32')
    a = alz(pg); t1 = [s for s in a['sy'] if s['t'] == 't120'][0]; sw = [s for s in a['sy'] if s['t'] == 'sw'][0]
    ok('con el tubo por el piso el toma sube del piso (↑) con su altura y el interruptor sigue bajando', t1['dr'] is not None and t1['dr']['up'] is True and near(t1['dr']['L'], t1['z'], .02) and sw['dr'] is not None and sw['dr']['up'] is False, [t1['dr'], t1['z'], sw['dr']])
    ln = pg.evaluate(r"""(id)=>{const l=document.querySelector('svg.alzsv [data-dr="'+id+'"] line'),c=document.querySelector('svg.alzsv [data-dr="'+id+'"] circle');return l?{y1:+l.getAttribute('y1'),y2:+l.getAttribute('y2'),cy:+c.getAttribute('cy')}:null}""", t1['id'])
    ok('y su línea arranca en el piso (abajo) y sube hasta el toma, con el punto en el piso', ln is not None and ln['y1'] > ln['y2'] and abs(ln['cy'] - ln['y1']) < .6, ln)
    pg.evaluate("(id)=>window.__plano.alzSet('sel',{k:'sym',id:id})", t1['id']); pg.evaluate("window.__plano.alzDraw()"); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(300)
    ct = pg.inner_text('#sdg .alzdr') if q('#sdg .alzdr') else ''
    ok('la tarjeta del toma dice «Sube del piso»', 'Sube del piso' in ct, ct)
    cierra(pg)
    ok('sin errores en la consola (casa: engranaje y bajadas)', not e.errs, e.errs[:3])

    # ================================================================ los muebles en la pared: frentes, forma en L y vista desde arriba
    e.close()
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1200)
    pg = e.pg
    abre(pg, 'w25', -1)
    a = alz(pg); byn = {x['name']: x for x in a['ob']}
    def qn(sel): return pg.evaluate("(s)=>document.querySelectorAll(s).length", sel)
    ok('cada mueble de la cocina se dibuja con sus piezas', len(a['ob']) >= 8 and all(x['np'] > 0 for x in a['ob']), [(x['name'], x['np']) for x in a['ob']])
    ok('los dos esquineros conservan su forma de L (6 esquinas) y los demás no', byn['Esquinero en L']['fp'] == [6] and byn['Aéreo en L']['fp'] == [6] and byn['Estufa']['fp'] is None and byn['Cajones']['fp'] is None)
    lid, est, cam = byn['Esquinero en L']['id'], byn['Estufa']['id'], byn['Campana']['id']
    frente = lambda i: qn('svg.alzsv g[data-pk="obj"][data-id="%s"]:not([data-plan]) rect' % i)
    ok('bajo la pared está la franja «visto desde arriba», una huella por mueble', 'Visto desde arriba' in pg.inner_text('#sdg') + pg.evaluate("document.querySelector('svg.alzsv').textContent")
       and qn('svg.alzsv g[data-plan][data-pk="obj"]') == len(a['ob']), qn('svg.alzsv g[data-plan][data-pk="obj"]'))
    ok('en la franja la L del esquinero tiene sus 6 esquinas', pg.evaluate("(i)=>document.querySelector('svg.alzsv g[data-plan][data-id=\"'+i+'\"] polygon').getAttribute('points').trim().split(' ').length", lid) == 6)
    n_on = frente(lid)
    pg.locator('#sdg .alzpn button', has_text='Frentes').click(); pg.wait_for_timeout(300)
    n_off = frente(lid)
    ok('«Frentes» dibuja puertas y piezas; apagado queda la caja', n_on >= 10 and n_off <= 2, [n_on, n_off])
    pg.locator('#sdg .alzpn button', has_text='Frentes').click(); pg.wait_for_timeout(300)
    pg.locator('#sdg .alzpn button', has_text='Desde arriba').click(); pg.wait_for_timeout(300)
    gd = json.loads(pg.evaluate("localStorage.getItem(Object.keys(localStorage).filter(k=>k.endsWith('-alz'))[0])"))
    ok('«Desde arriba» quita la franja y se recuerda', qn('svg.alzsv [data-plan]') == 0 and gd.get('top') == 0, gd)
    pg.locator('#sdg .alzpn button', has_text='Desde arriba').click(); pg.wait_for_timeout(300)

    def huella(i, fy=.85):
        r = pg.evaluate("(i)=>{const r=document.querySelector('svg.alzsv g[data-plan][data-id=\"'+i+'\"] polygon').getBoundingClientRect();return[r.left,r.top,r.width,r.height]}", i)
        return r[0] + r[2] / 2, r[1] + r[3] * fy
    x, y = huella(est)
    gesto(pg, x, y, x, y)
    ok('tocar su huella en la franja elige el mueble', alz(pg)['sel'] == {'k': 'obj', 'id': est}, alz(pg)['sel'])
    c0 = [o for o in alz(pg)['ob'] if o['id'] == cam][0]
    x, y = huella(cam, .5)
    gesto(pg, x, y, x + 30, y - 40, pt='mouse')
    c1 = [o for o in alz(pg)['ob'] if o['id'] == cam][0]
    ok('arrastrar en la franja corre el mueble de lado sin cambiarle la altura', c1['x0'] > c0['x0'] + .05 and near(c1['az'], c0['az'], .001), [c0['x0'], c1['x0'], c0['az'], c1['az']])

    pg.evaluate("(id)=>window.__plano.alzSet('sel',{k:'obj',id:id})", lid); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(300)
    entera = pg.evaluate("(()=>{const s=document.querySelector('svg.alzsv').getBoundingClientRect();return [...document.querySelectorAll('svg.alzsv g[data-plan] polygon')].every(p=>p.getBoundingClientRect().bottom<=s.bottom+.5)})()")
    ok('con la tarjeta abierta la franja de abajo se ve entera', entera)
    pg.locator('#sdg .alzbar button', has_text='Isométrica').click(); pg.wait_for_timeout(400)
    ni = qn('svg.alzsv g[data-pk="obj"][data-id="%s"]' % lid)
    ok('en isométrica el esquinero se arma pieza por pieza, con lo elegido marcado', ni >= 10 and qn('svg.alzsv polygon[stroke="#f59e0b"]') >= 3, [ni, qn('svg.alzsv polygon[stroke="#f59e0b"]')])
    ok('en isométrica no sale el interruptor «Desde arriba»', pg.locator('#sdg .alzpn button', has_text='Desde arriba').count() == 0)
    e.shot('alz_muebles_iso')
    pg.locator('#sdg .alzbar button', has_text='2D recto').click(); pg.wait_for_timeout(300)
    e.shot('alz_muebles_2d')
    pg.locator('#sdg .alzcard button:text-is("Frente")').click(); pg.wait_for_timeout(600)
    t = pg.evaluate("(()=>{const c=[...document.querySelectorAll('#sdg .sdchips button')].find(b=>b.textContent==='Frente');return c?c.className:''})()")
    ok('«Frente» en la tarjeta abre el dibujo de frente del mueble', 'on' in t.split() and qn('#sdg svg.dzvsv') > 0 and 'Vista frente' in pg.inner_text('#sdg'), t)
    pg.locator('#sdg .sdh .sdx').first.click(); pg.wait_for_timeout(400)
    ok('y con ← se vuelve a la pared, con el mismo mueble elegido', qn('#sdg svg.alzsv') == 1 and alz(pg)['sel'] == {'k': 'obj', 'id': lid}, alz(pg)['sel'])
    cierra(pg)

    # las piezas sueltas (sin despiece) también tienen su frente; «Mueble» no se sabe cómo es y queda como caja
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    S = e.S(); ppm = S['ppm']
    tipos = ['gra', 'ref', 'est', 'fre', 'gab', 'inod', 'lava', 'duch', 'tina', 'lav', 'sec', 'pila', 'cama', 'camas', 'arm', 'mesa', 'sofa', 'escr', 'banca', 'mue']
    S['nodes'] = {'n1': {'x': 100, 'y': 300}, 'n2': {'x': 100 + 22 * ppm, 'y': 300}}; S['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}]
    S['objs'] = [{'id': 'p%d' % i, 't': t, 'x': 100 + (.7 + i * 1.05) * ppm, 'y': 300 + 10 + .3 * ppm, 'w': .7 * ppm, 'h': .6 * ppm} for i, t in enumerate(tipos)]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    abre(pg, 'w1', 1)
    if not alz(pg)['ob']: abre(pg, 'w1', -1)
    np_ = {o['id']: o['np'] for o in alz(pg)['ob']}
    sin = [tipos[i] for i in range(len(tipos)) if not np_.get('p%d' % i)]
    ok('todas las piezas sueltas se dibujan con su forma, menos «Mueble»', len(np_) == len(tipos) and sin == ['mue'], [len(np_), sin])
    ok('sin errores en la consola (muebles en la pared)', not e.errs, e.errs[:3])

    # ================================================================ mover en cuatro direcciones, pegar y el espacio de cada mueble
    e.close()
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    base = e.S()
    S = cuarto(base); S['syms'] = []; S['wins'] = []
    S['objs'] = [{'id': 'a', 't': 'mue', 'x': 200, 'y': 136, 'w': 60, 'h': 60}, {'id': 'b', 't': 'mue', 'x': 330, 'y': 136, 'w': 50, 'h': 60}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    abre(pg, 'w1', 1)
    def elige(i):
        pg.evaluate("(i)=>window.__plano.alzSet('sel',{k:'obj',id:i})", i); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(350)
    def ob(i): return [o for o in alz(pg)['ob'] if o['id'] == i][0]
    def huella(i):
        r = pg.evaluate("(i)=>{const r=document.querySelector('svg.alzsv g[data-plan][data-id=\"'+i+'\"] polygon').getBoundingClientRect();return[r.left,r.top,r.width,r.height]}", i)
        return r[0] + r[2] / 2, r[1] + r[3] * .6
    def arrastra(i, dx, dd, pt='touch'):              # dx, dd en metros: a lo largo y hacia afuera
        k = alz(pg)['cam']['k']; x, y = huella(i)
        gesto(pg, x, y, x + dx * k, y + dd * k, pt=pt); pg.wait_for_timeout(250)
    def libre(): return pg.inner_text('#sdg .alzlibre').replace('\n', ' ')
    def pide(t): return pg.locator('#sdg details.alzsp label.rf', has_text=t).locator('input')
    def pega(t): pg.locator('#sdg .alzpg button', has_text=t).click(); pg.wait_for_timeout(350)
    def atras(): pg.locator('#sdg button[aria-label^="Atrás"]').click(); pg.wait_for_timeout(300)

    elige('b')
    ok('arriba de la franja: cuánto ocupan los muebles y cuánto queda libre en la pared', 'muebles 1.1 · libre 2.78' in pg.inner_html('svg.alzsv'), re.findall(r'muebles [^<]*', pg.inner_html('svg.alzsv')))
    ok('la tarjeta del mueble dice cuánto ocupa de verdad', 'ocupa 0.5 m × 0.6 m' in pg.inner_text('#sdg .alzct'), pg.inner_text('#sdg .alzct'))
    ok('y lo libre a cada lado: 75 cm hasta el vecino, 139 hasta la pared', 'izq. 0.75' in libre() and 'der. 1.39' in libre(), libre())
    h0 = hi(pg)
    arrastra('b', -.72, 0)
    ok('arrastrar en «Desde arriba» hasta casi tocar al vecino lo deja pegado (imán)', near(ob('b')['x0'], 1.3, .002) and near(ob('b')['d0'], 0, .002) and hi(pg) == h0 + 1, [ob('b')['x0'], ob('b')['d0'], hi(pg), h0])
    ok('«Libre» izq. 0 y la raya verde de pegado', 'izq. 0 ' in libre() + ' ' and pg.locator('svg.alzsv line[stroke="#1f9d55"]').count() >= 1, libre())
    arrastra('b', 0, .5)
    ok('hacia abajo en la franja lo aleja de la pared sin correrlo de lado', near(ob('b')['d0'], .5, .03) and near(ob('b')['x0'], 1.3, .002), [ob('b')['d0'], ob('b')['x0']])
    arrastra('b', 0, -.45)
    ok('y al volver cerca de la pared se pega a ella', near(ob('b')['d0'], 0, .002), ob('b')['d0'])
    pg.evaluate("window.__plano.alzSet('dp',0.3)"); pg.evaluate("window.__plano.alzRender()"); pg.wait_for_timeout(300)
    arrastra('b', .4, .9)
    ok('aunque quede a más de 30 cm (filtro «30 cm») el elegido no desaparece', alz(pg)['sel'] == {'k': 'obj', 'id': 'b'} and ob('b')['d0'] > .3, ob('b'))
    ok('y la franja se acomoda para que se vea entera', pg.evaluate("(()=>{const s=document.querySelector('svg.alzsv').getBoundingClientRect();return [...document.querySelectorAll('svg.alzsv g[data-plan] polygon')].every(p=>p.getBoundingClientRect().bottom<=s.bottom+.5)})()"))
    arrastra('b', 0, -3)
    ok('no se mete en la pared', near(ob('b')['d0'], 0, .002), ob('b')['d0'])
    arrastra('b', 3.94 - .03 - ob('b')['x1'], 0)
    ok('a la derecha se para y se pega en la cara de la pared de al lado (no en la esquina de afuera)', near(ob('b')['x1'], 3.94, .002), ob('b')['x1'])
    ok('y lo dice: der. 0', 'der. 0 ' in libre() + ' ', libre())

    # ---- «Pegar» y las flechas
    pega('Izquierda')
    ok('«Pegar · Izquierda» lo junta con el vecino', near(ob('b')['x0'], 1.3, .002), ob('b')['x0'])
    pega('Izquierda')
    ok('si ya está pegado lo dice', 'Ya está pegado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pega('Derecha')
    ok('«Pegar · Derecha» lo lleva contra la pared', near(ob('b')['x1'], 3.94, .002), ob('b')['x1'])
    pg.locator('#sdg .alzmv input').fill('25'); pg.locator('#sdg .alzmv button', has_text='Hacia afuera').click(); pg.wait_for_timeout(350)
    ok('«Hacia afuera» lo aleja lo escrito (25 cm)', near(ob('b')['d0'], .25, .003), ob('b')['d0'])
    pega('Pared')
    ok('«Pegar · Pared» lo arrima al fondo', near(ob('b')['d0'], 0, .002), ob('b')['d0'])
    ok('contra la pared «A la pared» queda apagado', pg.locator('#sdg .alzmv button', has_text='A la pared').is_disabled())
    pg.keyboard.press('Shift+ArrowLeft'); pg.wait_for_timeout(350)
    ok('Mayús + flecha también lo mueve', near(ob('b')['x1'], 3.69, .003), ob('b')['x1'])

    # ---- cambiar el tamaño: se queda quieto el lado que está pegado
    pega('Izquierda')
    c = campo(pg, 'Ancho'); c.fill('0.8'); c.dispatch_event('change'); pg.wait_for_timeout(350)
    ok('«Ancho» 0.8 m: crece hacia el lado libre, sigue pegado al vecino', near(ob('b')['x0'], 1.3, .003) and near(ob('b')['x1'], 2.1, .003), [ob('b')['x0'], ob('b')['x1']])
    c = campo(pg, 'Fondo'); c.fill('0.4'); c.dispatch_event('change'); pg.wait_for_timeout(350)
    ok('«Fondo» 0.4 m: la espalda sigue en la pared', near(ob('b')['d0'], 0, .002) and near(ob('b')['d1'], .4, .003), [ob('b')['d0'], ob('b')['d1']])

    # ---- encimarse se avisa
    arrastra('b', -.45, 0)
    ok('si se monta sobre otro sale en rojo y lo dice', 'se encima' in libre() and 'Se encima con «Mueble»' in libre(), libre())
    atras()

    # ---- el espacio que pide
    pg.locator('#sdg details.alzsp summary').click(); pg.wait_for_timeout(200)
    c = pide('Izquierda'); c.fill('0.1'); c.dispatch_event('change'); pg.wait_for_timeout(350)
    ok('lo que pide se guarda con el mueble (su lado izquierdo)', objs(pg)['b'].get('sp') == {'i': .1, 'd': 0, 'f': 0, 'a': 0}, objs(pg)['b'].get('sp'))
    ok('y avisa que falta, con la zona en rojo', 'Pide 0.1 m a la izquierda y hay 0' in libre() and pg.locator('svg.alzsv rect[data-pide="L"]').get_attribute('fill') == '#d3202f', libre())
    ok('el desplegable sigue abierto después de escribir', pg.locator('#sdg details.alzsp').get_attribute('open') is not None)
    pega('Izquierda')
    ok('«Pegar» ahora deja los 10 cm que pide', near(ob('b')['x0'], 1.4, .002) and 'pide' in pg.inner_text('#toast'), [ob('b')['x0'], pg.inner_text('#toast')])
    arrastra('b', .5, 0); arrastra('b', -.47, 0)
    ok('y el imán también se detiene ahí', near(ob('b')['x0'], 1.4, .002), ob('b')['x0'])
    pg.locator('#sdg details.alzsp button', has_text='Como viene').click(); pg.wait_for_timeout(350)
    ok('«Como viene» quita lo escrito', 'sp' not in objs(pg)['b'])

    # ---- de frente también se pega (con el ratón)
    elige('b'); arrastra('b', .45, 0)
    r = ob('b'); k = alz(pg)['cam']['k']; pt = pto(pg, 'obj', 'b', r['x0'], r['x1'], r['az'], r['az'] + r['ht'])
    x, y = pt; gesto(pg, x, y, x + (1.33 - r['x0']) * k, y, pt='mouse'); pg.wait_for_timeout(250)
    ok('en el dibujo de frente, arrastrado de lado, también se pega al vecino', near(ob('b')['x0'], 1.3, .002), ob('b')['x0'])
    cierra(pg)

    # ---- medidas de uso común según lo que es, y la estufa lejos del refri
    S['objs'] = [{'id': 'r', 't': 'ref', 'x': 200, 'y': 141, 'w': 70, 'h': 70}, {'id': 's', 't': 'est', 'x': 340, 'y': 139, 'w': 76, 'h': 66}, {'id': 'i', 't': 'inod', 'x': 450, 'y': 141, 'w': 40, 'h': 70}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    abre(pg, 'w1', 1); elige('i')
    pg.locator('#sdg details.alzsp').evaluate("d=>d.open=true"); pg.wait_for_timeout(150)
    ok('un inodoro pide de fábrica 38 cm desde su centro a cada lado y 53 al frente', pide('Izquierda').input_value() == '0.18' and pide('Derecha').input_value() == '0.18' and pide('Al frente').input_value() == '0.53',
       [pide('Izquierda').input_value(), pide('Al frente').input_value()])
    ok('y se ve sombreado en la franja', pg.locator('svg.alzsv rect[data-pide]').count() == 3, pg.locator('svg.alzsv rect[data-pide]').count())
    elige('s'); pega('Izquierda')
    ok('la estufa junto al refrigerador deja 15 cm', near(ob('s')['x0'] - ob('r')['x1'], .15, .003), [ob('r')['x1'], ob('s')['x0']])
    cierra(pg)

    # ---- delante de una puerta: «Pared» igual lo arrima, y avisa que la tapa
    S2 = cuarto(base); S2['syms'] = []; S2['wins'] = [{'id': 'd9', 'w': 'w1', 'off': 100, 'len': 90, 'k': 'd'}]
    S2['objs'] = [{'id': 'm', 't': 'mue', 'x': 245, 'y': 206, 'w': 50, 'h': 60}]
    pg.evaluate("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(300)
    abre(pg, 'w1', 1); elige('m'); pega('Pared')
    ok('delante de una puerta, «Pegar · Pared» lo arrima y avisa que tapa el paso', near(ob('m')['d0'], 0, .002) and 'Tapa el paso de una puerta' in libre() and 'se encima' not in libre(), [ob('m')['d0'], libre()])
    cierra(pg)

    # ---- lo guardado: medidas absurdas se descartan
    S['objs'] = [{'id': 'r', 't': 'ref', 'x': 200, 'y': 141, 'w': 70, 'h': 70, 'sp': {'i': 9, 'd': 'x', 'f': .7}}, {'id': 's', 't': 'est', 'x': 340, 'y': 139, 'w': 76, 'h': 66, 'sp': 'hola'}]
    pg.evaluate("(s)=>window.__plano.load(s)", S); pg.wait_for_timeout(300)
    o = objs(pg)
    ok('de «lo que pide» solo se guarda lo que tiene sentido', o['r'].get('sp') == {'f': .7} and 'sp' not in o['s'], [o['r'].get('sp'), o['s'].get('sp')])
    ok('sin errores en la consola (mover y pegar)', not e.errs, e.errs[:3])

    # ---- pantalla ancha (o el teléfono acostado): el panel va al lado
    e.close()
    e = Ed(p, mobile=True, w=844, h=390, croquis=False).open(1200)
    pg = e.pg
    abre(pg, 'w32')
    r = pg.evaluate("""(()=>{const m=document.querySelector('#sdg .alzmid'),p=document.querySelector('#sdg .alzpn'),c=document.querySelector('#sdg .alzcv');
      return {dir:getComputedStyle(m).flexDirection,pw:p.getBoundingClientRect().width,cw:c.getBoundingClientRect().width,ch:c.getBoundingClientRect().height}})()""")
    ok('acostado: el panel va a la derecha y el dibujo a la izquierda', r['dir'] == 'row' and r['pw'] > 280 and r['cw'] > 400 and r['ch'] > 180, r)
    e.shot('alz_casa_acostado')
    ok('sin errores en la consola (casa)', not e.errs, e.errs[:3])
    e.close()
