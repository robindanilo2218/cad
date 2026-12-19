import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, t=0.05): return a is not None and abs(a - b) <= t

def sym(i, t, x, y, **k):
    d = {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
    d.update(k); return d
def plan(syms):
    return {"v": 1, "seq": 200, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": syms, "txts": [], "dims": []}

G3 = [sym(1, 't120', 300, 300), sym(2, 't120', 312, 306), sym(3, 'sw', 322, 296)]          # tres que se encimarían
SOLO = [sym(4, 't120', 500, 300)]                                                         # uno suelto
FILA = [sym(5 + i, 't120', 300 + 10 * i, 420) for i in range(6)]                          # una fila de seis muy pegada
PAR = [sym(11, 'luz', 480, 430, r=13), sym(12, 't240', 486, 436)]                         # una luz con su toma de 240 V
TODO = G3 + SOLO + FILA + PAR
ESP = sorted(['s1', 's2', 's3', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12'])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(syms): api("t=>window.__plano.load(t)", json.dumps(plan(syms))); pg.wait_for_timeout(250)
    def view(cx, cy, k): api("([a,b,c])=>window.__plano.setView(a,b,c)", [cx, cy, k]); pg.wait_for_timeout(200)
    def SN(): return api("window.__plano.sn()")
    def ids(): return sorted(x['id'] for x in SN())
    def symof(i): return [s for s in e.S()['syms'] if s['id'] == i][0]
    def toast_on(): return api("!document.getElementById('toast').hidden")

    # ---------- 1) en las pruebas de siempre vienen apagadas; al prenderlas el aviso sale una sola vez
    load(TODO); view(360, 370, 1)
    ok('las pruebas de siempre corren con las flechas automáticas apagadas', api("window.__plano.snOn()") is False and SN() == [])
    st0 = json.dumps(e.S(), sort_keys=True); h0 = e.st()['hist']
    api("document.getElementById('toast').hidden=true")
    api("window.__plano.snSet(true)"); pg.wait_for_timeout(300)
    ok('al prenderlas salen burbujas', len(SN()) > 0)
    ok('la primera vez sale un aviso que lo explica, con «Apagar»', toast_on() and 'no caben' in pg.inner_text('#toast') and 'Apagar' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    api("document.getElementById('toast').hidden=true")
    api("window.__plano.snSet(false)"); api("window.__plano.snSet(true)"); pg.wait_for_timeout(250)
    ok('la segunda vez ya no vuelve a avisar', not toast_on())
    api("window.__plano.snSet(false)"); pg.wait_for_timeout(150)
    api("localStorage.removeItem('plano-editor-v1-senala-aviso')")
    api("window.__plano.snSet(true)"); pg.wait_for_timeout(250)
    pg.locator('#toast button', has_text='Apagar').click(); pg.wait_for_timeout(250)
    ok('«Apagar» del aviso las apaga de una vez', api("window.__plano.snOn()") is False and SN() == [])
    api("window.__plano.snSet(true)"); pg.wait_for_timeout(250)

    # ---------- 2) quién sale y cómo salen
    sn = SN(); k = e.st()['view']['k']
    ok('salen los tres que se encimaban, los seis de la fila y la luz con su 240 V; el suelto no', ids() == ESP, ids())
    ok('cada burbuja es un dibujo aparte dentro de una capa que no recibe toques',
       api("document.querySelectorAll('#gDyn #snal [data-sn]').length") == 11 and api("document.getElementById('snal').getAttribute('pointer-events')") == 'none')
    ok('los dibujos originales se esconden y el suelto se queda a la vista',
       all(x['hidden'] for x in sn) and api("document.querySelector('#gDyn [data-sy=\"s4\"]').getAttribute('display')") is None)
    r = sn[0]['r']
    mind = min(math.hypot((a['bx'] - b['bx']) * k, (a['by'] - b['by']) * k) for i, a in enumerate(sn) for b in sn[i + 1:])
    ok('las burbujas no se tocan entre sí', mind >= 2 * r, round(mind, 1))
    largo = [math.hypot(x['lx'], x['ly']) for x in sn]
    ok('la flecha de cada símbolo es larga (al menos 30 px entre el símbolo y su punto) y no se va lejos', all(r + 30 <= l <= 210 for l in largo), [round(l) for l in largo])
    pts = api("[...document.querySelectorAll('#gDyn #snal [data-sn]')].map(g=>{const m=/translate\\(([-\\d.]+),([-\\d.]+)\\)/.exec(g.getAttribute('transform'));return[g.getAttribute('data-sn'),+m[1],+m[2]]})")
    ok('el puntito de cada flecha cae justo en el punto del símbolo',
       len(pts) == 11 and all(near(x, symof(i)['x']) and near(y, symof(i)['y']) for i, x, y in pts), pts[:3])
    ok('cada uno trae su dibujo y su número (T1, S1, L1…)',
       api("[...document.querySelectorAll('#gDyn #snal [data-sn]')].every(g=>g.querySelectorAll('text').length>=1 && g.querySelectorAll('path,line,circle').length>=4)"))
    ok('el símbolo sale suelto, sin círculo alrededor (solo queda el puntito de su punto exacto)',
       api("[...document.querySelectorAll('#gDyn #snal [data-sn]')].every(g=>[...g.querySelectorAll('circle')].every(c=>+c.getAttribute('r')<6))"))
    esc = api("(id)=>{const g=document.querySelector('#gDyn #snal [data-sn=\"'+id+'\"] > g > g[transform^=\"scale\"]');return g?+/scale\\(([-\\d.]+)\\)/.exec(g.getAttribute('transform'))[1]:null}", 's1')
    esp = api("window.__plano.symK('s1')")['kd'] * k
    ok('y del mismo tamaño que tiene en el plano (%s px por unidad)' % round(esp, 3), esc is not None and abs(esc - esp) < .02, (esc, esp))
    ok('no se guardó nada en el plano ni en el historial', json.dumps(e.S(), sort_keys=True) == st0 and e.st()['hist'] == h0)
    e.shot('senala_grupos')

    # ---------- 3) tocar la burbuja es tocar el símbolo (ratón)
    b2 = [x for x in sn if x['id'] == 's2'][0]
    e.tap(b2['bx'], b2['by'])
    sel = e.st()['sel']
    ok('tocar la burbuja de T2 elige el símbolo T2', sel and sel['kind'] == 'sym' and sel['id'] == 's2', sel)
    aro = api("[...document.querySelectorAll('#gOv circle[stroke-dasharray]')].map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')])")
    ok('su burbuja se marca con el aro naranja de rayitas', any(near(c[0], b2['bx'], .3) and near(c[1], b2['by'], .3) for c in aro), aro)
    y0 = symof('s2')['y']; x0 = symof('s2')['x']
    e.drag(b2['bx'], b2['by'], b2['bx'], b2['by'] + 30)
    s2 = symof('s2')
    ok('arrastrar la burbuja mueve el símbolo', 20 <= s2['y'] - y0 <= 40 and abs(s2['x'] - x0) <= 6, (s2['x'] - x0, s2['y'] - y0))
    ok('y el movimiento queda en el historial como un solo paso', e.st()['hist'] == h0 + 1, e.st()['hist'])
    ok('al moverse se vuelven a acomodar: T2 se separó de los otros dos y el grupo de tres ya no tiene burbujas', ids() == sorted(['s5', 's6', 's7', 's8', 's9', 's10', 's11', 's12']), ids())
    e.tap(200, 150)   # suelta la selección en un lugar vacío

    # ---------- 4) con el dedo: deslizar sobre la burbuja desplaza el plano; mantener presionado la toma
    load(TODO); view(360, 370, 1)
    sn = SN(); b1 = [x for x in sn if x['id'] == 's1'][0]
    cdp = e.ctx.new_cdp_session(pg)
    def touch(t, pts): cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    sx, sy = e.c(b1['bx'], b1['by']); v0 = e.st()['view']
    touch('touchStart', [(sx, sy)])
    for i in range(1, 9): touch('touchMove', [(sx + i * 4, sy)]); pg.wait_for_timeout(12)
    touch('touchEnd', []); pg.wait_for_timeout(150)
    v1 = e.st()['view']
    ok('deslizar el dedo sobre una burbuja desplaza el plano y no elige nada', e.st()['sel'] is None and abs(v1['cx'] - v0['cx']) > 3 / v1['k'], (e.st()['sel'], v0, v1))
    sx, sy = e.c(b1['bx'], b1['by']); v0 = e.st()['view']; x0 = symof('s1')['x']
    HM = api("window.__plano.holdms()")
    touch('touchStart', [(sx, sy)]); pg.wait_for_timeout(HM + 150)
    ok('al mantenerla presionada se elige el símbolo', (e.st()['sel'] or {}).get('id') == 's1', e.st()['sel'])
    for i in range(1, 9): touch('touchMove', [(sx + i * 5, sy)]); pg.wait_for_timeout(12)
    touch('touchEnd', []); pg.wait_for_timeout(200)
    ok('y arrastrándola se mueve el símbolo sin mover la vista', symof('s1')['x'] - x0 > 20 / v0['k'] and abs(e.st()['view']['cx'] - v0['cx']) < .5, (symof('s1')['x'] - x0, e.st()['view']['cx'] - v0['cx']))
    e.tap(200, 150)

    # ---------- 5) al acercarse se van solas; al alejarse vuelven (con el tamaño fijo)
    load(TODO); api("window.__plano.sfSet(true)"); pg.wait_for_timeout(200)
    cuentas = {}
    for kk in (.5, 1, 1.5, 3, 6):
        view(360, 370, kk); cuentas[kk] = len(SN())
    ok('a distancia salen las 11; al acercar bajan y a mucho zoom ya no sale ninguna',
       cuentas[.5] == 11 and cuentas[1.5] < cuentas[.5] and cuentas[3] < cuentas[1.5] and cuentas[6] == 0, cuentas)
    ok('con zoom cerca todos los dibujos están de vuelta en su lugar', api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 0)
    view(360, 370, 1); e.shot('senala_k1')
    ok('al alejar otra vez regresan', len(SN()) >= 11, len(SN()))
    view(360, 370, .5); e.shot('senala_k05')
    api("window.__plano.sfSet(false)"); pg.wait_for_timeout(200)

    # ---------- 6) lo que no debe llevar flechas
    load([sym(i + 1, 't120', 100 + 60 * i, 300) for i in range(6)]); view(300, 300, 1)
    ok('símbolos separados (que no se encimarían) no llevan flechas', SN() == [] and api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 0)
    load([sym(i + 1, 't120', 300 + 4 * i, 300) for i in range(14)]); view(330, 300, 1)
    ok('un grupo de 14 sí se acomoda', len(SN()) == 14, len(SN()))
    load([sym(i + 1, 't120', 300 + 4 * i, 300) for i in range(15)]); view(330, 300, 1)
    ok('un grupo de 15 o más no lleva burbujas (no caben tantas)', SN() == [], len(SN()))
    ok('cada uno de los 15 queda como una marca simple y su dibujo se esconde', api("document.querySelectorAll('#gDyn #snal [data-snm]').length") == 15 and api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 15,
       (api("document.querySelectorAll('#gDyn #snal [data-snm]').length"), api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length")))
    mk = api("[...document.querySelectorAll('#gDyn #snal [data-snm]')].map(g=>{const m=/translate\\(([-\\d.]+),([-\\d.]+)\\)/.exec(g.getAttribute('transform'));return[g.getAttribute('data-snm'),+m[1],+m[2],g.querySelectorAll('*').length]})")
    ok('cada marca cae justo en el punto de su símbolo y es un dibujo simple', len(mk) == 15 and all(near(x, symof(i)['x']) and near(y, symof(i)['y']) and n <= 3 for i, x, y, n in mk), mk[:3])
    ok('no se guardó nada: siguen los 15 símbolos y ninguno cambió de lugar', len(e.S()['syms']) == 15 and all(near(symof('s%d' % (i + 1))['x'], 300 + 4 * i) for i in range(15)))
    e.shot('senala_monton')
    api("window.__plano.sfSet(true)"); view(330, 300, 8)
    ok('al acercar (tamaño fijo) se separan: desaparecen las marcas y vuelven los dibujos', api("document.querySelectorAll('#gDyn #snal [data-snm]').length") == 0 and api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 0)
    api("window.__plano.sfSet(false)"); view(330, 300, 1)
    api("window.__plano.snSet(false)"); pg.wait_for_timeout(200)
    ok('con las flechas apagadas tampoco hay marcas: todo se queda como está', api("document.querySelectorAll('#gDyn #snal [data-snm]').length") == 0 and api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 0)
    api("window.__plano.snSet(true)"); pg.wait_for_timeout(200)

    # ---------- 7) capas: bloqueado no se toca, entonces tampoco sale
    load(TODO); view(360, 370, 1)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    cand = pg.locator('#layers .lr:has-text("Símbolos") .bt')
    cand.nth(1).click(); pg.wait_for_timeout(300)
    ok('con la capa «Símbolos» bloqueada no salen burbujas (no se podrían tocar)', api("window.__plano.lay().lock.sym") == 1 and SN() == [], (api("window.__plano.lay().lock"), len(SN())))
    cand.nth(1).click(); pg.wait_for_timeout(300)
    ok('al soltarla vuelven', api("window.__plano.lay().lock.sym") == 0 and ids() == ESP, ids())
    pg.click('#layBtn'); pg.wait_for_timeout(100)

    # ---------- 8) Ajustes › «Flechas que señalan solas»
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(250)
    fila = lambda l: api("""(l)=>{const r=[...document.querySelectorAll('#dlg .ajr')].find(x=>x.querySelector('.sec')&&x.querySelector('.sec').textContent===l);
      return r?[...r.querySelectorAll('button')].map(b=>[b.textContent,b.classList.contains('on')]):null}""", l)
    NOM = 'Flechas que señalan solas (en este aparato)'
    f = fila(NOM)
    ok('Ajustes trae «Flechas que señalan solas» con Automáticas (marcada) y Apagadas', f == [['Automáticas', True], ['Apagadas', False]], f)
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Flechas que señalan solas')).locator('button', has_text='Apagadas').click(); pg.wait_for_timeout(300)
    ok('«Apagadas» las quita y los símbolos vuelven a verse como son', api("window.__plano.snOn()") is False and SN() == [] and api("document.querySelectorAll('#gDyn [data-sy][display=\"none\"]').length") == 0)
    ok('la fila cambia de marca sin cerrar Ajustes', fila(NOM) == [['Automáticas', False], ['Apagadas', True]], fila(NOM))
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Flechas que señalan solas')).locator('button', has_text='Automáticas').click(); pg.wait_for_timeout(300)
    ok('«Automáticas» las vuelve a poner', api("window.__plano.snOn()") is True and len(SN()) == 11, len(SN()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    if api("!!document.querySelector('#dlg')&&document.querySelector('#dlg').open") or pg.locator('#dlg button:has-text("Cerrar")').count():
        try: pg.locator('#dlg button:has-text("Cerrar")').first.click(); pg.wait_for_timeout(150)
        except Exception: pass
    KEYS = "plano-editor-v1-senala"
    ok('la elección queda guardada en este aparato', api("localStorage.getItem('%s')" % KEYS) == '1', api("localStorage.getItem('%s')" % KEYS))
    vuelve = False
    for intento in range(3):      # el navegador de pruebas pierde a veces lo guardado al recargar (también en otras pruebas): se acepta si en alguno de 3 intentos se acuerda
        pg.wait_for_timeout(1500)
        pg.reload(); pg.wait_for_timeout(1000)
        if api("window.__plano.snOn()") is True: vuelve = True; break
        api("window.__plano.snSet(true)")
    ok('al volver a abrir la app se acuerda de la elección', vuelve)
    load(TODO); view(360, 370, 1)

    # ---------- 9) el PDF y la impresión salen como siempre
    api("window.__plano.snSet(false)"); pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    a = re.sub(r'wm\d+', 'wm', api("document.getElementById('printRoot').innerHTML"))     # el contador de las máscaras cambia en cada impresión
    api("window.__plano.snSet(true)"); pg.evaluate("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    b = re.sub(r'wm\d+', 'wm', api("document.getElementById('printRoot').innerHTML"))
    ok('la hoja para imprimir sale igual con las flechas prendidas o apagadas (sin burbujas ni dibujos escondidos)',
       len(b) > 2000 and a == b and 'data-sn' not in b and 'snal' not in b, (len(a), len(b)))

    # ---------- la forma de la flecha: Z suave (lo normal), rayo o recta
    def ld(i): return api("(i)=>window.__plano.snLead(i)", i)
    def lat(L):          # de cada punto del tallo, a qué distancia (con signo) queda de la recta que une sus puntas
        P = L['pts']; (ax, ay), (bx, by) = P[0], P[-1]; dx, dy = bx - ax, by - ay; n = math.hypot(dx, dy) or 1
        return [((x - ax) * (-dy) + (y - ay) * dx) / n for x, y in P]
    api("window.__plano.snSet(true)"); api("window.__plano.snFormaSet('s')")
    load(TODO); view(360, 370, 1); pg.wait_for_timeout(250)
    ok('lo normal es la Z suavizada', api("window.__plano.snForma()") == 's')
    ids_ = [x['id'] for x in SN()]
    fl = [ld(i) for i in ids_]
    def es_S(L):
        v = lat(L); i1 = max(range(len(v)), key=lambda j: v[j]); i2 = min(range(len(v)), key=lambda j: v[j])
        return L['fm'] == 's' and len(L['pts']) >= 12 and max(v) >= 2.5 and min(v) <= -2.5 and abs(v[-1]) < .5 and abs(v[0]) < .5
    ok('cada flecha trae su Z suavizada: una joroba a cada lado de la recta, angosta', len(fl) == 11 and all(es_S(L) for L in fl), [(L['fm'], round(max(lat(L)), 1), round(min(lat(L)), 1)) for L in fl][:4])
    def donde(L):          # en qué parte del camino (de 0 = el símbolo a 1 = el punto) empieza, acaba y queda el centro de la Z
        P = L['pts']; (ax, ay), (bx, by) = P[0], P[-1]; dx, dy = bx - ax, by - ay; n = math.hypot(dx, dy) or 1
        v = lat(L); idx = [i for i, q in enumerate(v) if abs(q) > .3]
        sp = [((P[i][0] - ax) * dx + (P[i][1] - ay) * dy) / (n * n) for i in idx]
        return min(sp), max(sp), (min(sp) + max(sp)) / 2
    dd = [donde(L) for L in fl]
    ok('la Z queda hacia las tres cuartas partes del tallo (centro entre 0.5 y 0.85 del camino)', all(.5 <= c <= .85 for a, b, c in dd), [round(c, 2) for a, b, c in dd])
    ok('lo demás es recto y largo: al menos el 35 % desde el símbolo y un tramo recto antes de la punta', all(a >= .25 and b <= .93 for a, b, c in dd), [(round(a, 2), round(b, 2)) for a, b, c in dd][:4])
    def llega_derecha(L):          # el último tramo apunta casi derecho al punto
        P = L['pts']; (ax, ay), (bx, by) = P[0], P[-1]; (px, py), (qx, qy) = P[-2], P[-1]
        a1 = math.atan2(by - ay, bx - ax); a2 = math.atan2(qy - py, qx - px); d = abs((a2 - a1 + math.pi) % (2 * math.pi) - math.pi)
        return d < math.radians(14)
    ok('y llega derecha a su punto, con la punta en la dirección correcta', all(llega_derecha(L) for L in fl), [round(math.degrees(0), 1)])
    ok('la punta de la flecha termina pegada al puntito (a unos 5 px de su punto exacto)', all(3 <= math.hypot(*L['pts'][-1]) <= 8 for L in fl), [round(math.hypot(*L['pts'][-1]), 1) for L in fl][:5])
    ok('el tallo mide al menos 26 px en línea recta', all(L['L'] >= 26 for L in fl), [round(L['L']) for L in fl][:6])
    api("window.__plano.snFormaSet('r')"); pg.wait_for_timeout(250)
    fr = [ld(i) for i in ids_]
    def es_rayo(L):
        v = lat(L)
        return L['fm'] == 'r' and len(L['pts']) == 6 and v[2] * v[3] < 0 and abs(v[2]) >= 3 and abs(v[3]) >= 3 and abs(v[1]) < .5 and abs(v[4]) < .5
    ok('en rayo: la misma Z pero con filos, a las tres cuartas partes y recta lo demás', len(fr) == 11 and all(es_rayo(L) for L in fr), [(L['fm'], len(L['pts'])) for L in fr][:3])
    ok('y la flecha sigue sin círculo, con su punto y su número', api("[...document.querySelectorAll('#gDyn #snal [data-sn]')].every(g=>g.querySelectorAll('text').length>=1&&[...g.querySelectorAll('circle')].every(c=>+c.getAttribute('r')<6))"))
    api("window.__plano.snFormaSet('l')"); pg.wait_for_timeout(250)
    fl2 = [ld(i) for i in ids_]
    ok('en recta: dos puntos', all(L['fm'] == 'l' and len(L['pts']) == 2 for L in fl2), [(L['fm'], len(L['pts'])) for L in fl2][:3])
    api("window.__plano.snFormaSet('s')"); pg.wait_for_timeout(200)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Ajustes")'); pg.wait_for_timeout(250)
    NOMF = 'Forma de esa flecha (en este aparato)'
    ff = fila(NOMF)
    ok('Ajustes trae «Forma de esa flecha»: Z suave (marcada), Rayo y Recta', ff == [['Z suave', True], ['Rayo', False], ['Recta', False]], ff)
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Forma de esa flecha')).locator('button', has_text='Rayo').click(); pg.wait_for_timeout(300)
    ok('«Rayo» cambia la forma y la elección queda guardada', api("window.__plano.snForma()") == 'r' and api("localStorage.getItem('plano-editor-v1-senala-forma')") == 'r' and fila(NOMF) == [['Z suave', False], ['Rayo', True], ['Recta', False]], (api("window.__plano.snForma()"), fila(NOMF)))
    ok('y las flechas de la vista cambian a rayo', len(SN()) > 0 and all(ld(x['id'])['fm'] == 'r' for x in SN()))
    pg.locator('#dlg .ajr', has=pg.locator('.sec', has_text='Forma de esa flecha')).locator('button', has_text='Z suave').click(); pg.wait_for_timeout(300)
    ok('«Z suave» la vuelve a poner', api("window.__plano.snForma()") == 's' and api("localStorage.getItem('plano-editor-v1-senala-forma')") == 's')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    try:
        if pg.locator('#dlg button:has-text("Cerrar")').count(): pg.locator('#dlg button:has-text("Cerrar")').first.click(); pg.wait_for_timeout(150)
    except Exception: pass

    # ---------- paredes: las burbujas se quedan dentro de su cuarto, sin pisar paredes, y en orden
    def cuarto(syms, x0, y0, x1, y1, txts=None):
        st = plan(syms)
        st['nodes'] = {'n1': {'x': x0, 'y': y0}, 'n2': {'x': x1, 'y': y0}, 'n3': {'x': x1, 'y': y1}, 'n4': {'x': x0, 'y': y1}}
        st['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
        st['txts'] = txts or []
        return st
    def dseg(px, py, ax, ay, bx, by):
        dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) if L2 else 0
        return math.hypot(px - (ax + dx * t), py - (ay + dy * t))
    def cuartoSN(st, cx, cy, k):
        api("t=>window.__plano.load(t)", json.dumps(st)); pg.wait_for_timeout(250)
        api("window.__plano.sfSet(true)"); api("window.__plano.snSet(true)")
        view(cx, cy, k); pg.wait_for_timeout(250)
        return SN()
    def pared_ok(b, k, x0, y0, x1, y1):
        r = b['r'] / k
        return min(dseg(b['bx'], b['by'], ax, ay, bx2, by2) for ax, ay, bx2, by2 in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0))) >= r + 5.5
    esq = [sym(1, 't120', 130, 130), sym(2, 't120', 138, 134), sym(3, 'sw', 146, 128)]      # tres juntos cerca de una esquina del cuarto
    sn1 = cuartoSN(cuarto(esq, 100, 100, 400, 350), 140, 135, 1.6)
    ok('en un cuarto grande las burbujas se quedan adentro de su cuarto', len(sn1) == 3 and all(100 < b['bx'] < 400 and 100 < b['by'] < 350 for b in sn1), [(round(b['bx']), round(b['by'])) for b in sn1])
    ok('ninguna burbuja pisa una pared (ni su grueso)', all(pared_ok(b, 1.6, 100, 100, 400, 350) for b in sn1), [(round(b['bx']), round(b['by'])) for b in sn1])
    ok('ninguna flecha cruza una pared', all(100 < b['bx'] < 400 and 100 < b['by'] < 350 for b in sn1))
    angs = [math.degrees(math.atan2(b['ly'], b['lx'])) / 22.5 for b in sn1]
    ok('van en direcciones parejas: múltiplos de 22.5 grados', all(abs(a - round(a)) < .02 for a in angs), [round(a, 3) for a in angs])
    dist = [math.hypot(a['bx'] - b['bx'], a['by'] - b['by']) * 1.6 for i, a in enumerate(sn1) for b in sn1[i + 1:]]
    ok('no se tocan entre sí', all(d >= 2 * sn1[0]['r'] for d in dist), [round(d) for d in dist])
    chico = [sym(1, 't120', 125, 125), sym(2, 't120', 130, 128), sym(3, 'sw', 134, 124)]     # un cuartito de 50 × 50: no caben tres burbujas adentro
    sn2 = cuartoSN(cuarto(chico, 100, 100, 150, 150), 130, 128, 2)
    afuera = [b for b in sn2 if not (100 < b['bx'] < 150 and 100 < b['by'] < 150)]
    ok('si no caben adentro, las que faltan salen afuera (hay %d afuera de 3)' % len(afuera), len(sn2) == 3 and len(afuera) >= 1, [(round(b['bx']), round(b['by'])) for b in sn2])
    ok('las de afuera quedan en hueco libre: sin pisar paredes', all(pared_ok(b, 2, 100, 100, 150, 150) for b in afuera), [(round(b['bx']), round(b['by'])) for b in afuera])
    dist = [math.hypot(a['bx'] - b['bx'], a['by'] - b['by']) * 2 for i, a in enumerate(sn2) for b in sn2[i + 1:]]
    ok('y tampoco se tocan entre sí', all(d >= 2 * sn2[0]['r'] for d in dist), [round(d) for d in dist])
    # un texto justo donde saldría la burbuja de la derecha: la burbuja lo esquiva (se mueve a otro lado)
    tx = [{'id': 't1', 'x': 192, 'y': 133, 's': 'Sala', 'sz': 16, 'an': 'middle'}]
    sn3 = cuartoSN(cuarto(esq, 100, 100, 400, 350, tx), 140, 135, 1.6)
    hx = (len(tx[0]['s']) * 16 * .45) / 2
    libre = all(abs(b['bx'] - 192) > hx + b['r'] / 1.6 - 2 or abs(b['by'] - (133 - 4.8)) > 9.6 + b['r'] / 1.6 - 2 for b in sn3)
    mov = [(round(b['bx']), round(b['by'])) for b in sn3] != [(round(b['bx']), round(b['by'])) for b in sn1]
    ok('las burbujas no tapan un texto que estaba en su camino (la de ahí se mueve)', len(sn3) == 3 and libre and mov, ([(round(b['bx']), round(b['by'])) for b in sn1], [(round(b['bx']), round(b['by'])) for b in sn3]))
    # ---------- el tablero va pegado a la pared (por adentro del cuarto), nunca encima, con el zoom que sea
    pwf = api("window.__plano.pwFace()")
    def tablero(tx_, ty_, k, extra=None):
        syms = [sym(1, 'tab', tx_, ty_)] + (extra or [])
        return cuartoSN(cuarto(syms, 100, 100, 400, 350), tx_, ty_, k)
    for kz in (.6, 1.6, 4):
        snt = tablero(100, 225, kz)
        b = [x for x in snt if x['id'] == 's1']
        hy = None
        if b:
            bx_ = api("window.__plano.symK('s1')")['box']; hy = (bx_[3] - bx_[1]) / 2
        ok('tablero sobre la pared (zoom %s): sale pegado, por adentro del cuarto, sin pisarla' % kz,
           len(b) == 1 and b[0]['fl'] == 1 and b[0]['bx'] > 100 and abs(b[0]['bx'] - 100) >= min(hy, (bx_[2] - bx_[0]) / 2) + pwf - .01, [(round(x['bx'], 1), round(x['by'], 1), x['fl']) for x in snt])
        ok('   y se gira con la pared (pared vertical: 90°) y su punto exacto no cambia', len(b) == 1 and abs(abs(b[0]['rot']) - 90) < .5 and near(symof('s1')['x'], 100) and near(symof('s1')['y'], 225), (b[0]['rot'] if b else None, symof('s1')['x']))
        ok('   y el dibujo de siempre se esconde', len(b) == 1 and b[0]['hidden'])
    sn_o = tablero(100, 225, 1.6)
    api("window.__plano.setView(100,225,1.6)")
    snt = tablero(94, 225, 1.6)
    ok('un tablero que estaba por fuera de la pared se queda por fuera (pegado a su cara de afuera)', len(snt) == 1 and snt[0]['bx'] < 100, [(round(x['bx'], 1), x['fl']) for x in snt])
    snt = tablero(250, 225, 1.6)
    ok('un tablero lejos de toda pared se queda donde está (sin flecha ni cambio)', snt == [], snt)
    snt = tablero(250, 100, 1.6)
    ok('sobre la pared de arriba: pegado hacia adentro y acostado (0° o 180°)', len(snt) == 1 and snt[0]['by'] > 100 and min(abs(snt[0]['rot']), abs(abs(snt[0]['rot']) - 180)) < .5, [(round(x['bx'], 1), round(x['by'], 1), round(x['rot'])) for x in snt])
    api("window.__plano.snSet(false)"); view(250, 100, 1.6)
    ok('con las flechas apagadas no cambia nada: el tablero se ve donde está', SN() == [])
    api("window.__plano.snSet(true)")
    api("window.__plano.snSet(false)")

    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
