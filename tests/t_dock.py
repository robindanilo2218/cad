import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def sym(i, t, x, y):
    return {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
PLAN = {"v": 1, "seq": 200, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [sym(1, 't120', 300, 300), sym(2, 'luz', 420, 300)], "txts": [], "dims": []}

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def D(): return api("window.__plano.dock()")
    def R(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:c.display,o:+c.opacity}}", sel)
    def swipe(x, y, dy, steps=4):
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + dy / 2, steps=steps); pg.mouse.move(x, y + dy, steps=steps); pg.mouse.up(); pg.wait_for_timeout(300)
    def cat_xy(c):
        r = R('#dock .dc[data-cat=%s]' % c); return (r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2
    def clickc(c):
        x, y = cat_xy(c); pg.mouse.click(x, y); pg.wait_for_timeout(300)
    def sb(): return [x.split('|')[0] for x in D()['strip'] if x.split('|')[0]]
    def tool(): return api("window.__plano.get().tool")
    def load(): api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(250)
    def view(cx, cy, k): api("([a,b,c])=>window.__plano.setView(a,b,c)", [cx, cy, k]); pg.wait_for_timeout(200)

    # ---------- pantalla completa de siempre (así arrancan las pruebas viejas) y pantalla mínima ----------
    d = D()
    ok('con la pantalla «Completa» no sale la barra mínima y las barras de siempre se ven', d['on'] is False and R('#tools')['d'] != 'none' and R('#top')['d'] != 'none' and R('#dockWrap')['d'] == 'none', d)
    api("window.__plano.dockSet(null)"); pg.wait_for_timeout(300)
    d = D()
    ok('en un celular (390 px) y en «Sola», sale la barra mínima y se esconden las barras de siempre', d['on'] is True and d['mode'] is None and R('#tools')['d'] == 'none' and R('#top')['d'] == 'none' and R('#dockWrap')['d'] == 'flex', d)
    ok('la píldora de abajo tiene cinco categorías y el engranaje', api("[].map.call(document.querySelectorAll('#dock .dc'),b=>b.dataset.cat).join()") == 'ele,civ,plo,mue,dib,eng')
    dr = R('#dock')
    ok('la píldora no se sale de la pantalla', dr['l'] >= 0 and dr['r'] <= 390 and dr['b'] <= 844, dr)
    zv = api("[].map.call(document.querySelectorAll('#zoomBtns .ib'),b=>b.id+':'+getComputedStyle(b).display)")
    ok('con la barra mínima no se ve ningún botón de la columna de la derecha (zoom, 0,0, cuadrícula, candado)', len(zv) == 6 and all(x.endswith(':none') for x in zv), zv)
    ok('y las barras de abajo usan todo el ancho (sin dejar lugar a esos botones)', R('#dockWrap')['r'] >= 390 - 9, R('#dockWrap'))

    # ---------- niveles: opaca, fuerte, con tira ----------
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(350)
    d = D(); o0 = R('#dock')['o']
    ok('nivel 0: la píldora se ve opaca (casi transparente)', d['lv'] == 0 and o0 < .6 and R('#dockStrip')['d'] == 'none', (d, o0))
    dr = R('#dock')
    swipe(dr['l'] + 4, (dr['t'] + dr['b']) / 2, -60)
    d = D()
    ok('un deslizamiento hacia arriba sobre la píldora la muestra fuerte (nivel 1), sin abrir ninguna tira', d['lv'] == 1 and R('#dock')['o'] > .95 and R('#dockStrip')['d'] == 'none', (d, R('#dock')['o']))
    x, y = cat_xy('civ'); swipe(x, y, -60)
    d = D()
    ok('deslizar hacia arriba sobre «Obra civil» abre justo su tira (nivel 2)', d['lv'] == 2 and d['cat'] == 'civ' and R('#dockStrip')['d'] == 'flex', d)
    st = sb()
    ok('la tira de obra civil trae paredes, cuarto, ventana, puerta, gradas y los registros de cemento', all(t in st for t in ['wall', 'room', 'win', 'door', 'o:gra', 'cro', 'crr', 'caja', 'reg']), st)
    ok('la tira sale arriba de la píldora, sin taparla', R('#dockStrip')['b'] <= R('#dock')['t'] + .5, (R('#dockStrip'), R('#dock')))
    clickc('plo')
    d = D(); st = sb()
    ok('tocar otra categoría cambia la tira: plomería trae las cinco tuberías y los aparatos', d['cat'] == 'plo' and all(t in st for t in ['pipe:af', 'pipe:ac', 'pipe:ds', 'pipe:dp', 'pipe:vt', 'o:inod', 'o:lava', 'o:duch', 'o:tina', 'o:fre', 'o:lav', 'o:pila']), (d, st))
    clickc('plo')
    ok('tocar la categoría abierta cierra la tira y deja la píldora fuerte', D()['lv'] == 1 and R('#dockStrip')['d'] == 'none', D())
    x, y = cat_xy('plo'); swipe(x, y, -60); swipe(x, y, 60)
    ok('deslizar hacia abajo baja todo (tira cerrada y píldora opaca)', D()['lv'] == 0 and R('#dockStrip')['d'] == 'none' and R('#dock')['o'] < .6, D())

    # ---------- cada cosa en un solo lugar ----------
    allt = {}
    for c in ['ele', 'civ', 'plo', 'mue', 'dib', 'eng']:
        api("c=>window.__plano.dockLevel(2,c)", c); pg.wait_for_timeout(120)
        allt[c] = [x for x in sb()]
    union = [t for c in allt for t in allt[c]]
    dup = sorted(set(t for t in union if union.count(t) > 1))
    ok('ninguna herramienta sale en dos categorías', not dup, dup)
    ok('eléctrico: toma, 240 V, luz, interruptor, tablero, AC, motores y «Más»', all(t in allt['ele'] for t in ['t120', 't240', 'luz', 'sw', 'tab', 'ac', 'sw2', 'sw3', 'gfci', 'mot1', 'mot3', 'mas']), allt['ele'])
    ok('muebles: cama, closet, mesa, sofá, escritorio, refri, estufa, gabinete, secadora', all(('o:' + t) in allt['mue'] for t in ['cama', 'camas', 'arm', 'mesa', 'sofa', 'escr', 'banca', 'ref', 'est', 'gab', 'sec', 'mue']), allt['mue'])
    ok('dibujo: mover, varias, medida, texto y flecha', all(t in allt['dib'] for t in ['select', 'multi', 'dim', 'txt', 'arrow']), allt['dib'])
    ok('los aparatos de baño no están en muebles ni los muebles en plomería', not any(t in allt['mue'] for t in ['o:inod', 'o:lava', 'o:duch', 'o:tina', 'o:fre', 'o:lav', 'o:pila']) and not any(t in allt['plo'] for t in ['o:cama', 'o:sofa', 'o:mesa']))
    labs = D()['strip']
    api("c=>window.__plano.dockLevel(2,c)", 'eng'); pg.wait_for_timeout(150)
    labs = [re.sub(r'^\|', '', x) for x in D()['strip']]
    ok('el engranaje trae acercar, alejar, ver todo, origen, cuadrícula, tamaño fijo, solo plano, ver pared, hojas, cajetín, foto, ajustes y ayuda',
       all(any(w in l for l in labs) for w in ['Acercar', 'Alejar', 'Ver todo', 'Origen', 'Cuadrícula', 'Tam. fijo', 'Solo plano', 'Ver pared', 'Hojas', 'Cajetín', 'Foto', 'Ajustes', 'Cómo se usa']), labs)
    ok('«Capas» ya no está en el engranaje: vive solo arriba, junto a Hojas', not any('Capas' in l for l in labs), labs)
    ok('y los seis de la columna de antes salen primero, en el mismo orden de siempre (zoom, ver todo, 0,0, cuadrícula, candado)', [l.split('|')[0] for l in labs][:6] == ['Acercar', 'Alejar', 'Ver todo', 'Origen 0,0', 'Cuadrícula', 'Tam. fijo'], labs)
    ok('el engranaje ya no repite compartir, PDF ni versiones: eso está en «Guardar y abrir»', not any(w in l for l in labs for w in ['Compartir', 'PDF', 'Versiones']), labs)
    h_strip = R('#dockStrip')['h']
    ok('la tira del engranaje no se hace alta por su rótulo', h_strip < 90, h_strip)

    # ---------- usar una herramienta desde la tira ----------
    load(); view(360, 300, 1.2)
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    r = R('#dockStrip .db[data-tool=t120]'); pg.mouse.click((r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2); pg.wait_for_timeout(250)
    ok('tocar «Toma» en la tira arma la herramienta y la tira se queda abierta', tool() == 't120' and D()['lv'] == 2 and api("document.querySelector('#dockStrip .db[data-tool=t120]').classList.contains('on')"), (tool(), D()))
    ic = api("(()=>{const s=document.querySelector('#dock .dc[data-cat=ele] svg');return {p:s.querySelectorAll('path').length,r:s.querySelectorAll('rect,circle').length,l:document.querySelector('#dock .dc[data-cat=ele]').getAttribute('aria-label')}})()")
    ok('el icono de eléctrico es el «$» del interruptor (una curva en S con su barra; ya no el tablero con caja)', ic['p'] == 2 and ic['r'] == 0 and ic['l'].startswith('Eléctrico'), ic)
    ok('el icono de eléctrico lleva la marca de herramienta en uso', api("document.querySelector('#dock .dc[data-cat=ele]').classList.contains('cur')"))
    n0 = len(e.S()['syms']); e.tap(330, 380); e.tap(340, 400)
    ok('con la herramienta en uso, tocar el plano pone símbolos y la tira no baja', len(e.S()['syms']) == n0 + 2 and D()['lv'] == 2 and tool() == 't120', (n0, len(e.S()['syms']), D()))
    pg.mouse.click((r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2); pg.wait_for_timeout(250)
    ok('tocar otra vez la misma herramienta la suelta (vuelve a Mover)', tool() == 'select', tool())
    r = R('#dockStrip .db[data-tool=luz]'); pg.mouse.click((r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2); pg.wait_for_timeout(250)
    x, y = cat_xy('ele'); swipe(x, y, 60)
    ok('con la tira cerrada y una herramienta en uso: el icono lleva un punto y sale la etiqueta para soltarla', D()['lv'] == 0 and tool() == 'luz' and api("document.querySelector('#dock .dc[data-cat=ele]').classList.contains('arm')") and R('#dockChip')['d'] == 'block' and 'Luz' in api("document.getElementById('dockChip').textContent"), (D(), tool()))
    c = R('#dockChip'); pg.mouse.click((c['l'] + c['r']) / 2, (c['t'] + c['b']) / 2); pg.wait_for_timeout(250)
    ok('tocar la etiqueta suelta la herramienta y se esconde', tool() == 'select' and R('#dockChip')['d'] == 'none', tool())
    ok('en Mover (que vive en Dibujo) el lápiz lleva el punto, y ninguna otra categoría', tool() == 'select' and api("document.querySelector('#dock .dc[data-cat=dib]').classList.contains('arm')") and not api("[...document.querySelectorAll('#dock .dc')].some(b=>b.getAttribute('data-cat')!=='dib'&&b.classList.contains('arm'))"), tool())

    # ---------- tocar el plano ----------
    api("window.__plano.dockLevel(2,'civ')"); pg.wait_for_timeout(200)
    e.tap(480, 200); pg.wait_for_timeout(250)
    ok('sin nada elegido, tocar el plano baja todo', D()['lv'] == 0 and R('#dockStrip')['d'] == 'none', D())
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    e.tap(300, 300); pg.wait_for_timeout(250)
    sel = api("window.__plano.get().sel")
    ok('con una pieza elegida, la barra no baja', sel is not None and D()['lv'] == 2, (sel, D()))
    ir = R('#insp'); wr = R('#dockWrap')
    ok('la tarjeta de la pieza queda arriba de la barra, sin encimarse', ir is not None and ir['d'] != 'none' and ir['b'] <= wr['t'] + .5, (ir, wr))
    e.tap(480, 200); pg.wait_for_timeout(250)
    ok('tocar el plano vacío suelta la pieza, pero esa vez la barra aún no baja', api("window.__plano.get().sel") is None and D()['lv'] == 2, (api("window.__plano.get().sel"), D()))
    e.tap(480, 220); pg.wait_for_timeout(250)
    ok('y el siguiente toque, ya sin nada elegido, la baja', D()['lv'] == 0, D())
    pg.keyboard.press('Escape')
    api("window.__plano.dockLevel(2,'dib')"); pg.wait_for_timeout(150)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    ok('Escape baja la barra', D()['lv'] == 0, D())

    # ---------- esconderla del todo y volver a sacarla ----------
    dr = R('#dock'); y = (dr['t'] + dr['b']) / 2
    swipe(dr['l'] + 4, y, 60)
    ok('deslizar hacia abajo con la barra ya opaca la esconde del todo (queda la rayita)', R('#dockWrap')['d'] == 'none' and api("document.getElementById('app').classList.contains('solo')") and R('#soloBar')['d'] != 'none', (R('#dockWrap'), api("document.getElementById('app').className")))
    ex = R('#soloExit'); pg.mouse.click((ex['l'] + ex['r']) / 2, (ex['t'] + ex['b']) / 2); pg.wait_for_timeout(300)
    ok('la rayita la saca otra vez, ya fuerte', R('#dockWrap')['d'] == 'flex' and D()['lv'] == 1 and not api("document.getElementById('app').classList.contains('solo')"), D())

    # ---------- arriba: atrás, adelante, hojas, lista y guardar y abrir ----------
    load(); pg.wait_for_timeout(200)
    ok('arriba sale la píldora con atrás, adelante, hojas, capas, lista, «Revisar», «Guardar y abrir» y la lupa (sin el menú largo ⋯); la barra de siempre se esconde', api("[].map.call(document.querySelectorAll('#dockT .dt'),b=>b.id).join()") == 'dtU,dtR,dtHa,dtH,dtHs,dtC,dtL,dtRv,dtA,dtB' and R('#top')['d'] == 'none')
    ok('«Atrás» y «Adelante» arrancan apagados, como en la barra de siempre', api("document.getElementById('dtU').disabled") is True and api("document.getElementById('dtR').disabled") is True)
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(300)
    ok('arriba la píldora también está opaca mientras la de abajo lo está', R('#dockT')['o'] < .6, R('#dockT'))
    api("window.__plano.dockLevel(1)"); pg.wait_for_timeout(300)
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(150)
    r = R('#dockStrip .db[data-tool=t120]'); pg.mouse.click((r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2); pg.wait_for_timeout(200)
    n0 = len(e.S()['syms']); e.tap(330, 380); pg.wait_for_timeout(150)
    ok('al poner algo, «Atrás» se enciende', len(e.S()['syms']) == n0 + 1 and api("document.getElementById('dtU').disabled") is False, (n0, len(e.S()['syms'])))
    t = R('#dtU'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    ok('«Atrás» de la píldora deshace', len(e.S()['syms']) == n0 and api("document.getElementById('dtR').disabled") is False, len(e.S()['syms']))
    api("window.__plano.dockLevel(0)")
    ok('el número de la lista es el mismo que en la barra de siempre', api("document.querySelector('#dtL b').textContent === document.getElementById('badge').textContent"))
    t = R('#dtL'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(300)
    ok('«Lista» abre la lista, con la barra de arriba de siempre y sin barra mínima', R('#viewList')['d'] != 'none' and R('#top')['d'] != 'none' and R('#dockWrap')['d'] == 'none', (R('#top'), R('#dockWrap')))
    pg.click('#tabPlan'); pg.wait_for_timeout(300)
    ok('«Plano» vuelve al plano con la barra mínima', R('#top')['d'] == 'none' and R('#dockWrap')['d'] == 'flex')

    # ---------- arriba: «Capas» junto a Hojas ----------
    rh, rc, rl, rp = R('#dtH'), R('#dtC'), R('#dtL'), R('#dockT')
    ok('«Capas» está arriba, entre Hojas y Lista, y cabe en la pantalla', rh['r'] <= rc['l'] + 4 and rc['r'] <= rl['l'] + 4 and rp['r'] <= 390 and rc['w'] >= 36, (rh, rc, rl, rp))
    ok('el botón dice «Capas» y no trae cifra mientras no haya capas ocultas ni bloqueadas', 'Capas' in api("document.getElementById('dtC').getAttribute('aria-label')") and api("document.querySelector('#dtC b').hidden") is True and R('#dtC b')['d'] == 'none', R('#dtC b'))
    t = R('#dtC'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    lay = R('#layers')
    ok('tocar «Capas» abre el panel de capas, debajo de la píldora, y el botón queda marcado', lay['d'] != 'none' and lay['t'] >= R('#dockT')['b'] - .5 and api("document.getElementById('dtC').classList.contains('on')"), lay)
    ok('el panel abierto no se cierra solo (el toque del botón no lo cierra y lo vuelve a abrir)', api("!document.getElementById('layers').hidden"))
    t = R('#dtC'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    ok('tocar «Capas» otra vez lo cierra y el botón se desmarca', api("document.getElementById('layers').hidden") and not api("document.getElementById('dtC').classList.contains('on')"))
    t = R('#dtC'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    pg.click('#layers .lr >> nth=0 >> button >> nth=0'); pg.wait_for_timeout(250)
    cb = api("(()=>{const b=document.querySelector('#dtC b');return {h:b.hidden,t:b.textContent,lb:document.querySelector('#layBtn b').textContent}})()")
    ok('al ocultar una capa, el botón de arriba muestra la cifra 1 (la misma que la barra de siempre)', cb['h'] is False and cb['t'] == '1' and cb['lb'] == '1', cb)
    api("window.__plano.dockLevel(0)")
    tr = R('#dockT'); swipe(tr['l'] + 8, (tr['t'] + tr['b']) / 2, 60)
    ok('al abrir las hojas, el panel de capas se cierra (los dos ocupan el mismo lugar)', D()['top'] == 1 and api("document.getElementById('layers').hidden") and R('#hojas')['d'] == 'flex', D())
    t = R('#dtC'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    ok('y al abrir las capas, la barra de hojas se esconde', D()['top'] == 0 and R('#hojas')['d'] == 'none' and api("!document.getElementById('layers').hidden"), D())
    pg.mouse.click(30, 420); pg.wait_for_timeout(250)      # un toque en el plano, fuera del panel (que ocupa el lado derecho)
    ok('tocar el plano cierra el panel y la cifra se queda', api("document.getElementById('layers').hidden") and api("document.querySelector('#dtC b').textContent") == '1' and not api("document.getElementById('dtC').classList.contains('on')"))
    t = R('#dtC'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(250)
    pg.click('#layers .bt:has-text("Todo libre")'); pg.wait_for_timeout(250)
    ok('«Todo libre» quita la cifra', api("document.querySelector('#dtC b').hidden") is True)
    e.shot('dock_capas_arriba')
    pg.mouse.click(30, 420); pg.wait_for_timeout(250)
    tr = R('#dockT'); swipe(tr['l'] + 8, (tr['t'] + tr['b']) / 2, 60)
    hj = R('#hojas')
    ok('deslizar hacia abajo la píldora de arriba saca las hojas debajo de ella', D()['top'] == 1 and hj['d'] == 'flex' and hj['t'] >= R('#dockT')['b'] - .5, (D(), hj))
    e.tap(480, 220); pg.wait_for_timeout(250)
    ok('tocar el plano esconde las hojas', D()['top'] == 0 and R('#hojas')['d'] == 'none', (D(), R('#hojas')))
    # el icono de Hojas: una hoja con su número (ya no se parece a «copiar» ni a «Duplicar»)
    ic = api("(()=>{const s=document.querySelector('#dtH svg');return {t:[].map.call(s.querySelectorAll('text'),x=>x.textContent).join(),p:s.querySelectorAll('path').length,r:s.querySelectorAll('rect').length,l:document.getElementById('dtH').getAttribute('aria-label')}})()")
    ok('el icono de Hojas es una sola hoja con su esquina doblada y el número 1 (no dos hojas encimadas)', ic['t'] == '1' and ic['p'] == 2 and ic['r'] == 0 and 'hoja 1 de 1' in ic['l'], ic)
    t = R('#dtH'); pg.mouse.click((t['l'] + t['r']) / 2, (t['t'] + t['b']) / 2); pg.wait_for_timeout(300)
    pg.click('#hojas .ht.add'); pg.wait_for_timeout(500)
    ic = api("(()=>{const s=document.querySelector('#dtH svg');return {t:[].map.call(s.querySelectorAll('text'),x=>x.textContent).join(),l:document.getElementById('dtH').getAttribute('aria-label')}})()")
    ok('al agregar una hoja, el icono pasa a «2» y el nombre dice «hoja 2 de 2»', ic['t'] == '2' and 'hoja 2 de 2' in ic['l'], ic)
    pg.click('#hojas .ht >> nth=0'); pg.wait_for_timeout(500)
    ic = api("[].map.call(document.querySelectorAll('#dtH svg text'),x=>x.textContent).join()")
    ok('al volver a la primera, vuelve a decir «1»', ic == '1', ic)
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    gi = api("(()=>{const b=[].find.call(document.querySelectorAll('#dockStrip .db'),x=>x.querySelector('span').textContent==='Hojas');return b?[].map.call(b.querySelectorAll('svg text'),x=>x.textContent).join()+'|'+b.querySelectorAll('svg rect').length:null})()")
    ok('el «Hojas» del engranaje trae la misma hoja con su número', gi == '1|0', gi)
    api("window.__plano.dockLevel(0)")
    e.tap(480, 220); pg.wait_for_timeout(250)

    # ---------- engranaje ----------
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    def stripclick(label):
        i = api("l=>[].findIndex.call(document.querySelectorAll('#dockStrip .db'),b=>b.querySelector('span').textContent===l)", label)
        api("i=>document.querySelectorAll('#dockStrip .db')[i].scrollIntoView({inline:'center',block:'nearest'})", i); pg.wait_for_timeout(200)
        r = api("i=>{const r=document.querySelectorAll('#dockStrip .db')[i].getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}", i)
        pg.mouse.click((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); pg.wait_for_timeout(250)
    g0 = api("document.getElementById('zGrid').classList.contains('on')")
    stripclick('Cuadrícula')
    g1 = api("document.getElementById('zGrid').classList.contains('on')")
    ok('«Cuadrícula» se prende y se apaga desde el engranaje y la tira se queda abierta con su marca', g0 != g1 and D()['lv'] == 2 and api("[].find.call(document.querySelectorAll('#dockStrip .db'),b=>b.querySelector('span').textContent==='Cuadrícula').classList.contains('on')") == g1, (g0, g1, D()))
    stripclick('Cuadrícula')
    k0 = api("window.__plano.get().view.k")
    stripclick('Acercar')
    k1 = api("window.__plano.get().view.k")
    ok('«Acercar» del engranaje acerca el plano y la tira se queda abierta', k1 > k0 * 1.2 and D()['lv'] == 2 and D()['cat'] == 'eng', (k0, k1, D()))
    stripclick('Alejar')
    k2 = api("window.__plano.get().view.k")
    ok('«Alejar» lo aleja otra vez, también con la tira abierta', abs(k2 - k0) < k0 * .02 and D()['lv'] == 2, (k0, k2, D()))
    stripclick('Ver todo')
    ok('«Ver todo» lo ve entero y baja la tira', D()['lv'] == 0, D())
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    stripclick('Solo plano')
    ok('«Solo plano» del engranaje esconde la barra mínima y deja la rayita', api("document.getElementById('app').classList.contains('solo')") and R('#dockWrap')['d'] == 'none', R('#dockWrap'))
    ex = R('#soloExit'); pg.mouse.click((ex['l'] + ex['r']) / 2, (ex['t'] + ex['b']) / 2); pg.wait_for_timeout(300)

    # ---------- hoja perdida: «Volver a la hoja» se asoma solo ----------
    ok('con la hoja a la vista, el botón 0,0 de la derecha no se ve', R('#zHome')['d'] == 'none', R('#zHome'))
    api("window.__plano.setView(-1500,-1500,.5)"); pg.wait_for_timeout(250)
    zh = R('#zHome'); st_ = R('#stage')
    ok('si te sales de la hoja se asoma solo «Volver a la hoja», a la derecha y a media altura', 'lost' in (api("document.getElementById('zHome').className") or '') and zh['d'] == 'flex' and zh['r'] > 390 - 14 and abs((zh['t'] + zh['b']) / 2 - (st_['t'] + st_['b']) / 2) < 30, (zh, st_))
    ok('los otros cinco botones siguen escondidos', api("[].filter.call(document.querySelectorAll('#zoomBtns .ib'),b=>getComputedStyle(b).display!=='none').map(b=>b.id).join()") == 'zHome')
    ok('no pisa la píldora de abajo ni la de arriba', zh['b'] < R('#dockWrap')['t'] and zh['t'] > R('#dockT')['b'], (zh, R('#dockWrap'), R('#dockT')))
    pg.mouse.click((zh['l'] + zh['r']) / 2, (zh['t'] + zh['b']) / 2); pg.wait_for_timeout(300)
    ok('al tocarlo vuelve a la hoja y el botón se esconde otra vez', R('#zHome')['d'] == 'none' and 'lost' not in (api("document.getElementById('zHome').className") or ''), R('#zHome'))
    load(); view(360, 300, 1.2)
    api("window.__plano.selone('sym','s1')"); pg.wait_for_timeout(300)
    ic = R('#insp')
    ok('la tarjeta de una pieza usa todo el ancho (ya no deja lugar a la columna de la derecha)', ic is not None and ic['d'] != 'none' and ic['r'] >= 390 - 9 and ic['l'] <= 9, ic)
    api("window.__plano.selone('sym','s1')"); e.tap(60, 120); pg.wait_for_timeout(250)

    # ---------- Ajustes › Pantalla ----------
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    stripclick('Ajustes')
    row = api("[].map.call(document.querySelectorAll('#dlg button'),b=>b.textContent).filter(t=>['Sola','Mínima','Completa'].indexOf(t)>=0)")
    ok('Ajustes trae la fila «Pantalla» con Mínima y Completa (ya no hay «Sola»: el ordenador también usa la mínima)', row == ['Mínima', 'Completa'], row)
    ok('con la pantalla de fábrica la fila marca «Mínima»', api("[].find.call(document.querySelectorAll('#dlg button'),b=>b.textContent==='Mínima').className").find('on') >= 0)
    pg.evaluate("[].find.call(document.querySelectorAll('#dlg button'),b=>b.textContent==='Completa').click()"); pg.wait_for_timeout(300)
    ok('«Completa» vuelve a poner las barras de siempre', D()['on'] is False and D()['mode'] == 0 and R('#tools')['d'] != 'none' and R('#top')['d'] != 'none' and R('#dockWrap')['d'] == 'none', D())
    ok('con «Completa» vuelven los seis botones de la derecha', api("[].every.call(document.querySelectorAll('#zoomBtns .ib'),b=>getComputedStyle(b).display!=='none')"))
    ok('y se acuerda en este aparato', api("JSON.parse(localStorage.getItem('plano-editor-v1-pantalla')).dock") == 0)
    pg.evaluate("[].find.call(document.querySelectorAll('#dlg button'),b=>b.textContent==='Mínima').click()"); pg.wait_for_timeout(300)
    ok('«Mínima» la saca aunque la pantalla fuera ancha', D()['on'] is True and D()['mode'] == 1 and api("JSON.parse(localStorage.getItem('plano-editor-v1-pantalla')).dock") == 1)
    api("document.getElementById('dlg').hidden=true")

    # ---------- en una pantalla ancha, sin elegir nada, sale la misma barra mínima (más extendida; el detalle está en t_dockpc) ----------
    pg.set_viewport_size({'width': 900, 'height': 700}); pg.wait_for_timeout(300)
    api("window.__plano.dockSet(null)"); pg.wait_for_timeout(300)
    ok('en una pantalla ancha (900 px) y sin elegir nada, sale la barra mínima y se esconden las barras de siempre', D()['on'] is True and D()['wide'] is True and R('#dockWrap')['d'] == 'flex' and R('#tools')['d'] == 'none' and R('#top')['d'] == 'none', D())
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(300)
    ok('y al volver a una pantalla angosta sigue la barra mínima, ya sin letreros', D()['on'] is True and D()['wide'] is False and R('#dockWrap')['d'] == 'flex' and api("document.querySelectorAll('#dock .dl').length") == 6 and R('#dock .dl')['d'] == 'none', D())

    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
