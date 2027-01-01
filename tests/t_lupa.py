import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.06): return a is not None and abs(a - b) <= t

def touch(pg, kind, cx, cy, pid=7):
    pg.evaluate("""([k,x,y,pid])=>{const st=document.getElementById('stage');
      st.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [kind, cx, cy, pid])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    def api(js, a=None): return pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    L = lambda: api("window.__plano.lupa()")
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    # el cuarto se corre a donde esperan los toques de abajo (ahora se pone arriba a la izquierda de la hoja)
    S1 = e.S(); dx = 275 - min(n['x'] for n in S1['nodes'].values()); dy = 440 - min(n['y'] for n in S1['nodes'].values())
    for q in list(S1['nodes'].values()) + S1.get('rooms', []): q['x'] += dx; q['y'] += dy
    api("s=>window.__plano.load(s)", S1); pg.wait_for_timeout(250)
    S0 = e.S()
    xs = sorted(set(round(n['x'], 1) for n in S0['nodes'].values())); ys = sorted(set(round(n['y'], 1) for n in S0['nodes'].values()))
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    WH = 5.5
    FACE = 7.5          # cara de la pared: 5.5 de la pared + 2 de la línea
    HW, HH = 22.5, 21.75   # medio ancho y medio fondo de un gabinete de 60 cm

    def objs(): return e.S().get('objs', [])
    def pick(i): return api("(id)=>window.__plano.selone('obj',id)", objs()[i]['id'])

    def dragto(o, wx, wy, up=False, steps=8):
        """pone el dedo en el centro de la pieza, se aleja un poco (para pasar el umbral del arrastre) y la lleva hasta (wx, wy)"""
        sx, sy = e.c(o['x'], o['y']); tx, ty = e.c(wx, wy)
        touch(pg, 'pointerdown', sx, sy); pg.wait_for_timeout(80)
        touch(pg, 'pointermove', sx + 20, sy + 20); pg.wait_for_timeout(30)
        touch(pg, 'pointermove', sx + 40, sy + 40); pg.wait_for_timeout(30)
        for i in range(1, steps + 1):
            touch(pg, 'pointermove', sx + 40 + (tx - sx - 40) * i / steps, sy + 40 + (ty - sy - 40) * i / steps); pg.wait_for_timeout(25)
        pg.wait_for_timeout(90)
        r = L()
        r['_tx'], r['_ty'] = tx, ty
        if up:
            touch(pg, 'pointerup', tx, ty); pg.wait_for_timeout(120)
        return r
    def suelta(r): touch(pg, 'pointerup', r['_tx'], r['_ty']); pg.wait_for_timeout(120)

    # ============ una pieza que se acerca a la pared ============
    api("window.__plano.filaPut('gabinete_bajo',[60])"); pg.wait_for_timeout(250)
    o = objs()[-1]
    ok('el gabinete de 60 cm está en el plano (45 × 43.5)', o['w'] == 45 and o['h'] == 43.5, o)
    pick(0); pg.wait_for_timeout(150)
    XG = x0 + FACE + HW + 5          # a 5 unidades de la pared izquierda
    r = dragto(o, XG, 495); I = r['info']
    ok('al mover la pieza sale la lupa', not r['hidden'], r)
    ok('la lupa dibuja solo el papel y el plano: sin la capa de selección', r['refs'] == ['#gBg', '#gDyn'], r['refs'])
    ok('mira el contacto con la pared, no el centro de la pieza', I['mode'] == 'contacto' and I['t'] == 'pared', I)
    ok('faltan 5 unidades (6.7 cm) hasta la pared', near(I['gap'], 5, .05) and r['lbl'] == '6.7 cm · pared', (I['gap'], r['lbl']))
    ok('la etiqueta sale en naranja (falta)', r['lbc'] == 'gap', r['lbc'])
    ok('centrada entre el borde de la pieza y la cara de la pared', near(I['x'], XG - HW - I['gap'] / 2, .05), (I['x'], I['gap']))
    ok('sin la mirilla del centro (no hay un punto que poner)', r['nox'])
    ok('amplía bastante: ve menos de 30 unidades', float(r['vb'].split()[2]) < 30, r['vb'])
    ok('dibuja la línea de lo que falta con sus dos puntas', r['gn'] == 4, r['gn'])
    Kgap = I['K']
    lb = api("(()=>{const b=document.getElementById('lupaL').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]})()")
    ok('la etiqueta queda dentro de la pantalla', lb[0] >= 0 and lb[2] <= 390 and lb[1] >= 0 and lb[3] <= 844, lb)
    e.shot('lupa_t_cerca')
    suelta(r)
    r = L()
    ok('al soltar se esconde la lupa y su etiqueta', r['hidden'] and r['lbl'] == '', (r['hidden'], r['lbl']))
    ok('y la pieza quedó donde se vio', objs()[0]['x'] == XG and objs()[0]['y'] == 495, (objs()[0]['x'], objs()[0]['y']))

    # ---- pegada
    pick(0); o = objs()[0]
    r = dragto(o, x0 + FACE + HW, 495); I = r['info']
    ok('pegada a la pared: dice «pegada · pared» en verde', I['gap'] is not None and abs(I['gap']) <= .4 and r['lbl'] == 'pegada · pared' and r['lbc'] == 'ok', (I['gap'], r['lbl'], r['lbc']))
    ok('y amplía más cuando ya casi toca (14.5 unidades)', I['K'] > Kgap and near(float(r['vb'].split()[2]), 116 / I['K'], .05), (I['K'], Kgap, r['vb']))
    ok('sin línea: solo un aro en el contacto', r['gn'] == 2, r['gn'])
    e.shot('lupa_t_pegada')
    suelta(r)

    # ---- traslape
    pick(0); o = objs()[0]
    r = dragto(o, x0 + FACE + HW - 5, 495); I = r['info']
    ok('si se mete en la pared se traslapa: rojo y cuánto', near(I['gap'], -5, .05) and r['lbl'] == 'traslape 6.7 cm · pared' and r['lbc'] == 'bad', (I['gap'], r['lbl'], r['lbc']))
    ok('y marca la parte que se encima (un polígono)', r['gn'] == 1 and api("document.querySelector('#lupa svg').lastChild.firstChild.tagName") == 'polygon', r['gn'])
    e.shot('lupa_t_traslape')
    suelta(r)

    # ---- lejos de todo: mira la pieza, más abierta
    pick(0); o = objs()[0]
    XA, YA = x0 + 100, y0 + 100
    r = dragto(o, XA, YA); I = r['info']
    ok('lejos de las paredes mira la pieza (modo centro), sin etiqueta', I['mode'] == 'centro' and r['lbl'] == '' and r['nox'], (I['mode'], r['lbl']))
    ok('y la ve más abierta que en el contacto', I['K'] < Kgap, (I['K'], Kgap))
    ok('centrada en la pieza', near(I['x'], XA, 2.6) and near(I['y'], YA, 2.6), (I['x'], I['y']))
    suelta(r)

    # ---- contra otra pieza
    api("window.__plano.filaPut('gabinete_bajo',[60])"); pg.wait_for_timeout(250)
    ok('hay dos piezas', len(objs()) == 2, len(objs()))
    a = objs()[0]
    pick(1); b = objs()[1]
    r = dragto(b, a['x'] + 2 * HW + 10, a['y']); I = r['info']
    ok('contra otra pieza dice «mueble»', I['mode'] == 'contacto' and I['t'] == 'mueble', I)
    ok('y cuánto falta (10 unidades = 13 cm)', near(I['gap'], 10, .05) and r['lbl'] == '13 cm · mueble', (I['gap'], r['lbl']))
    ok('con menos aumento mientras más falta', I['K'] < Kgap, (I['K'], Kgap))
    e.shot('lupa_t_mueble')
    suelta(r)

    # ---- varias piezas a la vez (símbolos: los muebles no se eligen en grupo): se acercan a la pared juntas
    api("(s)=>window.__plano.load(s)", {**S0, 'syms': [{'id': 's1', 't': 't120', 'x': x0 + 70, 'y': y0 + 100, 'on': 1}, {'id': 's2', 't': 't120', 'x': x0 + 130, 'y': y0 + 100, 'on': 1}]}); pg.wait_for_timeout(250)
    api("window.__plano.selmulti([{kind:'sym',id:'s1'},{kind:'sym',id:'s2'}])"); pg.wait_for_timeout(200)
    s1 = e.S()['syms'][0]
    r = dragto(s1, x0 + 35, s1['y'], steps=10); I = r['info']
    ok('al mover un grupo también sale la lupa', not r['hidden'], (r['hidden'], I))
    ok('y mira el contacto del grupo con la pared', I['mode'] == 'contacto' and I['t'] == 'pared' and 0 < I['gap'] <= 24, I)
    ok('y lo dice debajo en naranja', r['lbl'].endswith(' · pared') and r['lbc'] == 'gap', (r['lbl'], r['lbc']))
    ok('sin la capa de selección', r['refs'] == ['#gBg', '#gDyn'], r['refs'])
    e.shot('lupa_t_grupo')
    suelta(r)
    ok('al soltar, el grupo quedó junto (la toma 2 sigue a 60 de la 1)', abs((e.S()['syms'][1]['x'] - e.S()['syms'][0]['x']) - 60) < .01, (e.S()['syms'][0]['x'], e.S()['syms'][1]['x']))
    api("window.__plano.selmulti([])"); pg.wait_for_timeout(100)

    # ============ la Medida: el dibujo limpio y la mirilla ============
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    e.tool('dim'); pg.wait_for_timeout(120)
    ax, ay = e.c(x0 + WH + 1, y0 + WH + 1); bx, by = e.c(x1 - WH - 1, y0 + WH + 1)
    touch(pg, 'pointerdown', ax, ay); pg.wait_for_timeout(120)
    r = L(); I = r['info']
    ok('al poner el dedo para medir mira el punto (modo punto) con la mirilla', I['mode'] == 'punto' and not r['nox'], (I['mode'], r['nox']))
    ok('la lupa solo usa el papel y el plano', r['refs'] == ['#gBg', '#gDyn'], r['refs'])
    ok('dice a qué se pegó el imán, debajo de la lupa', r['lbl'] == 'Esquina interior' and r['lbc'] == 'mg', (r['lbl'], r['lbc']))
    ok('amplía (ve menos de 30 unidades)', float(r['vb'].split()[2]) < 30, r['vb'])
    cands = api("document.querySelector('#lupa svg').lastChild.querySelectorAll('circle').length")
    ok('marca los puntos del imán que caen cerca', cands >= 1, cands)
    big = api("""(K)=>{const g=document.querySelector('#lupa svg').lastChild;return Array.from(g.querySelectorAll('circle')).map(c=>+c.getAttribute('r')*K).filter(v=>v>12)}""", I['K'])
    ok('ningún círculo de la lupa sale enorme (todos de 12 px o menos)', big == [], big)
    sin_marca = api("""()=>{const g=document.querySelector('#lupa svg').lastChild;return g.innerHTML.indexOf('fill-opacity="0.35"')<0}""")
    ok('ni el velo blanco del imán de la pantalla', sin_marca)
    pill = api("document.querySelector('#stage svg #gOv').textContent.indexOf('Esquina interior')")
    ok('y la etiqueta de la pantalla se quita (la lupa ya la dice)', pill < 0, pill)
    for i in range(1, 9):
        touch(pg, 'pointermove', ax + (bx - ax) * i / 8, ay + (by - ay) * i / 8); pg.wait_for_timeout(30)
    r = L(); I = r['info']
    ok('al arrastrar dibuja la medida que se está trazando', r['gn'] >= 3, r['gn'])
    ok('y la mirilla sigue la otra esquina', near(I['x'], x1 - WH, .3) and near(I['y'], y0 + WH, .3), (I['x'], I['y']))
    e.shot('lupa_t_medida')
    touch(pg, 'pointerup', bx, by); pg.wait_for_timeout(150)
    r = L()
    ok('al soltar se esconde', r['hidden'] and r['lbl'] == '', (r['hidden'], r['lbl']))
    ok('y la medida quedó pegada a las dos esquinas', near(e.S()['dims'][-1]['x1'], x0 + WH) and near(e.S()['dims'][-1]['x2'], x1 - WH), e.S()['dims'][-1])

    # ---- la punta de una medida ya hecha (lo de la captura)
    D = e.S()['dims'][-1]
    e.tool('select'); pg.wait_for_timeout(120)
    api("(id)=>window.__plano.selone('dim',id)", D['id']); pg.wait_for_timeout(200)
    hx, hy = e.c(D['x2'], D['y2']); tx, ty = e.c(x1 - WH - 4, y0 + WH + 3)
    touch(pg, 'pointerdown', hx, hy); pg.wait_for_timeout(80)
    touch(pg, 'pointermove', hx - 25, hy + 25); pg.wait_for_timeout(30)
    touch(pg, 'pointermove', hx - 50, hy + 50); pg.wait_for_timeout(30)
    for i in range(1, 7):
        touch(pg, 'pointermove', hx - 50 + (tx - hx + 50) * i / 6, hy + 50 + (ty - hy - 50) * i / 6); pg.wait_for_timeout(30)
    r = L(); I = r['info']
    ok('al arrastrar la punta de una medida sale la lupa limpia', not r['hidden'] and r['refs'] == ['#gBg', '#gDyn'] and not r['nox'], (r['hidden'], r['refs'], r['nox']))
    ok('centrada en la punta que se mueve', near(I['x'], x1 - WH, .3) and near(I['y'], y0 + WH, .3), (I['x'], I['y']))
    ok('dice a qué se pegó (esquina)', r['lbl'] != '' and r['lbc'] == 'mg', (r['lbl'], r['lbc']))
    big = api("""(K)=>{const g=document.querySelector('#lupa svg').lastChild;return Array.from(g.querySelectorAll('circle')).map(c=>+c.getAttribute('r')*K).filter(v=>v>12)}""", I['K'])
    ok('y sin círculos enormes que tapen el dibujo', big == [], big)
    e.shot('lupa_t_punta')
    touch(pg, 'pointerup', tx, ty); pg.wait_for_timeout(120)
    ok('y al soltar se esconde', L()['hidden'])

    # ---- una pared nueva: el dibujo limpio y la pared que se traza
    e.tool('wall'); pg.wait_for_timeout(100)
    wx, wy = e.c(x0 + 80, y1 + 40)
    touch(pg, 'pointerdown', wx, wy)
    for i in range(1, 6): touch(pg, 'pointermove', wx + 24 * i, wy + i); pg.wait_for_timeout(30)
    pg.wait_for_timeout(80)
    r = L()
    ok('una pared nueva: se ve la pared que se traza y la mirilla', not r['hidden'] and r['gn'] >= 1 and not r['nox'] and r['refs'] == ['#gBg', '#gDyn'], (r['hidden'], r['gn'], r['nox'], r['refs']))
    touch(pg, 'pointerup', wx + 120, wy + 5); pg.wait_for_timeout(100)

    # ---- apagada no sale, y con el ratón tampoco
    e.tool('select'); pg.wait_for_timeout(80)
    api("(s)=>window.__plano.load(s)", S0); pg.wait_for_timeout(250)
    api("window.__plano.filaPut('gabinete_bajo',[60])"); pg.wait_for_timeout(250)
    api("window.__plano.lupaSet(false)")
    pick(0); o = objs()[0]
    r = dragto(o, XG, 495)
    ok('con la lupa apagada no sale ni su etiqueta', r['hidden'] and r['lbl'] == '', (r['hidden'], r['lbl']))
    suelta(r)
    api("window.__plano.lupaSet(true)")
    pick(0); o = objs()[0]; sx, sy = e.c(o['x'], o['y']); tx, ty = e.c(XG + 5, 500)
    pg.mouse.move(sx, sy); pg.mouse.down()
    for i in range(1, 9): pg.mouse.move(sx + (tx - sx) * i / 8, sy + (ty - sy) * i / 8)
    ok('con el ratón no sale la lupa', L()['hidden'], L()['hidden'])
    pg.mouse.up(); pg.wait_for_timeout(100)

    errs = [x for x in e.errs if 'accounts.google.com' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
    e.close()
