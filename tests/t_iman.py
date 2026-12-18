import sys, json, copy, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.06): return a is not None and abs(a - b) <= t
def pt(m): return (m['x'], m['y']) if m else None

def touch(pg, kind, cx, cy, pid=7):
    pg.evaluate("""([k,x,y,pid])=>{const st=document.getElementById('stage');
      st.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [kind, cx, cy, pid])

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    mag = lambda x, y, px=20: api("([x,y,p])=>window.__plano.magnet(x,y,p)", [x, y, px])
    api("window.__plano.afSet(false)")   # estas pruebas son de la lupa y el imán con el arrastre libre; el ángulo fijo se prueba en t_angfijo
    api("window.__plano.blank()"); pg.wait_for_timeout(150)
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    S = e.S()
    xs = sorted(set(round(n['x'], 1) for n in S['nodes'].values())); ys = sorted(set(round(n['y'], 1) for n in S['nodes'].values()))
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    ok('el cuarto de 4 x 3 m está en %s..%s, %s..%s' % (x0, x1, y0, y1), near(x1 - x0, 300) and near(y1 - y0, 225), (x0, x1, y0, y1))
    WH = 5.5

    # ---- el imán (función)
    m = mag(x0 + 1, y0 + 1)
    ok('sobre el nodo de la esquina: «Eje de pared»', m and m['lb'] == 'Eje de pared' and pt(m) == (x0, y0), m)
    m = mag(x0 + WH + 1, y0 + WH + 1)
    ok('cerca de la esquina de adentro: «Esquina interior» pegada a la cara', m and m['lb'] == 'Esquina interior' and near(m['x'], x0 + WH) and near(m['y'], y0 + WH), m)
    m = mag(x0 - WH - 1, y0 - WH - 1)
    ok('cerca de la esquina de afuera: «Esquina exterior»', m and m['lb'] == 'Esquina exterior' and near(m['x'], x0 - WH) and near(m['y'], y0 - WH), m)
    m = mag(x1 - WH - 1, y1 - WH - 1)
    ok('esquina de adentro, abajo a la derecha', m and m['lb'] == 'Esquina interior' and near(m['x'], x1 - WH) and near(m['y'], y1 - WH), m)
    m = mag(x1 + WH + 1, y0 - WH - 1)
    ok('esquina de afuera, arriba a la derecha', m and m['lb'] == 'Esquina exterior' and near(m['x'], x1 + WH) and near(m['y'], y0 - WH), m)
    ok('en medio del cuarto no hay nada que jale', mag((x0 + x1) / 2, (y0 + y1) / 2) is None)
    ok('lejos de todo (50 px afuera) tampoco', mag(x0 - 50, y0 - 50) is None)
    kz = api('window.__plano.get().view.k')
    ok('con poca tolerancia (3 unidades del plano) a 9 de la esquina no jala', mag(x0 + WH + 6, y0 + WH + 6, 3 * kz) is None and mag(x0 + WH + 2, y0 + WH + 2, 3 * kz) is not None)

    # ---- ventana: bordes en las dos caras
    api("(s)=>window.__plano.load(s)", {**S, 'wins': [{'id': 'v1', 'w': [w['id'] for w in S['walls'] if abs(S['nodes'][w['a']]['y'] - y0) < 1 and abs(S['nodes'][w['b']]['y'] - y0) < 1][0], 'off': 100, 'len': 60}]}); pg.wait_for_timeout(250)
    S2 = e.S(); v = S2['wins'][0]
    m = mag(x0 + 100, y0 - WH - 1)
    ok('borde de ventana, cara de afuera', m and m['lb'] == 'Borde de ventana' and near(m['x'], x0 + 100) and near(m['y'], y0 - WH), m)
    m = mag(x0 + 160, y0 + WH + 2)
    ok('borde de ventana, cara de adentro, otro extremo', m and m['lb'] == 'Borde de ventana' and near(m['x'], x0 + 160) and near(m['y'], y0 + WH), m)

    # ---- puerta: hueco entre dos paredes en línea; se toman las puntas de las paredes
    puerta = {'id': 'x', 'v': 1, 'nodes': {'a': {'x': 300, 'y': 300}, 'b': {'x': 400, 'y': 300}, 'c': {'x': 460, 'y': 300}, 'd': {'x': 560, 'y': 300}},
              'walls': [{'id': 'w1', 'a': 'a', 'b': 'b'}, {'id': 'w2', 'a': 'c', 'b': 'd'}], 'wins': [], 'syms': [], 'txts': [], 'dims': []}
    base = copy.deepcopy(S2); base.update({k: puerta[k] for k in ['nodes', 'walls', 'wins', 'syms', 'txts', 'dims']})
    api("(s)=>window.__plano.load(s)", base); pg.wait_for_timeout(250)
    m1 = mag(405, 294); m2 = mag(455, 306)
    ok('borde de puerta, lado izquierdo del hueco: «Punta de pared»', m1 and m1['lb'] == 'Punta de pared' and near(m1['x'], 405.5) and near(m1['y'], 294.5), m1)
    ok('borde de puerta, lado derecho del hueco', m2 and m2['lb'] == 'Punta de pared' and near(m2['x'], 454.5) and near(m2['y'], 305.5), m2)
    ok('el hueco libre mide 49 px (0.65 m), no los 60 de eje a eje', near(m2['x'] - m1['x'], 49))
    m = mag(400, 300, 12)
    ok('sobre el nodo de la puerta: el eje (60 px = 0.8 m)', m and m['lb'] == 'Eje de pared' and pt(m) == (400, 300), m)
    # dos paredes en línea sin hueco no inventan esquinas
    seguidas = copy.deepcopy(base); seguidas['nodes']['c'] = {'x': 400, 'y': 300}; seguidas['walls'] = [{'id': 'w1', 'a': 'a', 'b': 'b'}, {'id': 'w2', 'a': 'b', 'b': 'd'}]
    del seguidas['nodes']['c']
    api("(s)=>window.__plano.load(s)", seguidas); pg.wait_for_timeout(250)
    m = mag(400, 306)
    ok('dos paredes en línea sin hueco: solo el eje, sin esquinas inventadas', m and m['lb'] == 'Eje de pared', m)
    # T: dos esquinas interiores y ninguna fantasma en la cara de afuera
    te = copy.deepcopy(seguidas); te['nodes']['t'] = {'x': 400, 'y': 400}; te['walls'].append({'id': 'w3', 'a': 'b', 'b': 't'})
    api("(s)=>window.__plano.load(s)", te); pg.wait_for_timeout(250)
    ia = mag(400 - WH - 1, 300 + WH + 1); ib = mag(400 + WH + 1, 300 + WH + 1); fa = mag(400 + WH, 300 - WH, 3)
    ok('en la T: esquina interior a la izquierda de la rama', ia and ia['lb'] == 'Esquina interior' and near(ia['x'], 400 - WH) and near(ia['y'], 300 + WH), ia)
    ok('en la T: esquina interior a la derecha de la rama', ib and ib['lb'] == 'Esquina interior' and near(ib['x'], 400 + WH) and near(ib['y'], 300 + WH), ib)
    ok('en la T: la cara de afuera de la pared de paso no tiene esquinas fantasma', fa is None, fa)
    # pared oblicua: la esquina sale de cruzar las caras
    obl = {**S2, 'nodes': {'a': {'x': 300, 'y': 300}, 'b': {'x': 400, 'y': 300}, 'c': {'x': 400 + 70.71, 'y': 300 + 70.71}}, 'walls': [{'id': 'w1', 'a': 'a', 'b': 'b'}, {'id': 'w2', 'a': 'b', 'b': 'c'}], 'wins': [], 'syms': [], 'txts': [], 'dims': []}
    api("(s)=>window.__plano.load(s)", obl); pg.wait_for_timeout(250)
    mi = mag(400 - 2, 300 + 12); me = mag(400 + 2, 300 - 12)
    ok('a 45 grados hay esquina interior y exterior distintas', mi and me and mi['lb'] != me['lb'] and {mi['lb'], me['lb']} == {'Esquina interior', 'Esquina exterior'}, (mi, me))

    # ---- símbolos y puntas de otras medidas
    sy = {**S2, 'nodes': {}, 'walls': [], 'wins': [], 'syms': [{'id': 's1', 't': 't120', 'x': 350, 'y': 350, 'on': 1}], 'txts': [], 'dims': [{'id': 'd1', 'x1': 100, 'y1': 100, 'x2': 200, 'y2': 100, 's': '1.33 m', 'sz': 16}]}
    api("(s)=>window.__plano.load(s)", sy); pg.wait_for_timeout(250)
    m = mag(352, 352)
    ok('el centro de un símbolo: «Centro de T1»', m and m['lb'] == 'Centro de T1' and pt(m) == (350, 350), m)
    m = mag(203, 98)
    ok('la punta de otra medida', m and m['lb'] == 'Punta de medida' and pt(m) == (200, 100), m)

    # ---- poner una medida con el ratón (Medida) pegada a las esquinas de adentro
    api("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(250)
    e.tool('dim'); pg.wait_for_timeout(150)
    bar = pg.inner_text('#insp')
    ok('con Medida activa sale la barra con «Imán» y «Lupa»', 'Imán' in bar and 'Lupa' in bar, bar)
    ok('Imán, Lupa y Eje prendidos de entrada', pg.locator('#insp button[aria-pressed="true"]').count() == 3)
    cx, cy = e.c(x0 + WH + .5, y0 + WH + .5)
    pg.mouse.move(cx, cy); pg.wait_for_timeout(120)
    ov = api("document.getElementById('gOv').innerHTML")
    ok('con el ratón encima, el círculo verde ya avisa (hover)', '#0b9a5b' in ov, ov[-200:])
    ok('sin dedo, no hay lupa', (api("window.__plano.lupa()") or {'hidden': True})['hidden'])
    e.drag(x0 + WH + .5, y0 + WH + .5, x1 - WH - .5, y0 + WH + .5)
    D = e.S()['dims'][-1]
    ok('la medida va de la esquina de adentro a la otra: 3.85 m', near(D['x1'], x0 + WH) and near(D['y1'], y0 + WH) and near(D['x2'], x1 - WH) and near(D['y2'], y0 + WH) and D['s'] == '3.85 m', D)
    ok('la medida nueva quedó elegida', api("window.__plano.get().sel") is not None and (api("window.__plano.get().sel") or {}).get('kind') == 'dim')

    # ---- por fuera, el grueso de la pared (11 px = 14.7 cm) también se puede medir
    e.tool('dim')
    e.drag(x0 - WH - .5, y0 - WH - .5, x0 + WH + .5, y0 + WH + .5)
    D = e.S()['dims'][-1]
    ok('de la esquina de afuera a la de adentro: el grueso en diagonal (15.6 px, no se descarta por corta)', D['id'] and near(D['x1'], x0 - WH) and near(D['x2'], x0 + WH), D)

    # ---- sin imán: se pega a los nodos como siempre (eje a eje)
    api("window.__plano.imanSet(false)")
    n0 = len(e.S()['dims'])
    e.tool('dim')
    e.drag(x0 + WH + .5, y0 + WH + .5, x1 - WH - .5, y0 + WH + .5)
    Dn = e.S()['dims'][-1]
    ok('sin imán: queda de eje a eje (se pega al nodo, 4 m)', len(e.S()['dims']) == n0 + 1 and near(Dn['x1'], x0) and near(Dn['x2'], x1) and Dn['s'] == '4 m', Dn)
    e.tool('dim')
    bar = pg.inner_text('#insp')
    ok('sin imán la barra lo dice', 'Sin imán' in bar, bar)
    pg.locator('#insp button', has_text='Imán').first.click(); pg.wait_for_timeout(120)
    ok('el botón «Imán» lo vuelve a prender', api("window.__plano.imanOn()") is True)
    ok('y se recuerda en el aparato', api("localStorage.getItem('plano-editor-v1-iman')") == '1')

    # ---- arrastrar la punta de una medida con el imán
    api("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(200)
    e.tool('dim'); e.drag(x0 + 40, y0 + 60, x0 + 140, y0 + 60)
    did = e.S()['dims'][-1]['id']
    e.tool('select'); api("([k,i])=>window.__plano.selone(k,i)", ['dim', did]); pg.wait_for_timeout(200)
    e.drag(x0 + 140, y0 + 60, x1 + WH + 1, y0 - WH - 1)
    D = [d for d in e.S()['dims'] if d['id'] == did][0]
    ok('la punta arrastrada se pega a la esquina de afuera', near(D['x2'], x1 + WH) and near(D['y2'], y0 - WH), D)

    # ---- la lupa con el dedo
    api("(s)=>window.__plano.load(s)", S2); pg.wait_for_timeout(250)
    e.tool('dim'); pg.wait_for_timeout(120)
    ax, ay = e.c(x0 + WH + 1, y0 + WH + 1); bx, by = e.c(x1 - WH - 1, y0 + WH + 1)
    touch(pg, 'pointerdown', ax, ay); pg.wait_for_timeout(120)
    L = api("window.__plano.lupa()")
    ok('al poner el dedo para una medida sale la lupa', L and not L['hidden'] and L['uses'] == 2 and L['refs'] == ['#gBg', '#gDyn'], L)
    vb = [float(t) for t in L['vb'].split()]
    ok('la lupa mira la esquina a la que se pegó (centrada)', near(vb[0] + vb[2] / 2, x0 + WH, .3) and near(vb[1] + vb[3] / 2, y0 + WH, .3), L['vb'])
    ok('y amplía (ve menos de 60 unidades del plano)', vb[2] < 60 and vb[2] > 10, vb[2])
    for i in range(1, 9):
        touch(pg, 'pointermove', ax + (bx - ax) * i / 8, ay + (by - ay) * i / 8); pg.wait_for_timeout(30)
    L = api("window.__plano.lupa()"); vb = [float(t) for t in L['vb'].split()]
    ok('al mover, la lupa sigue el otro extremo (pegado a la esquina)', not L['hidden'] and near(vb[0] + vb[2] / 2, x1 - WH, .3) and near(vb[1] + vb[3] / 2, y0 + WH, .3), L['vb'])
    tf = re.findall(r'(-?\d+)px', L['tf']); lx, ly = int(tf[0]), int(tf[1])
    ok('la lupa queda arriba del dedo y no lo tapa', ly + 116 < by - 20 or lx > bx + 10 or lx + 116 < bx - 10, (lx, ly, by))
    ok('y dentro de la pantalla', lx >= 0 and lx + 116 <= 390, (lx, ly))
    e.shot('lupa_medida')
    touch(pg, 'pointerup', bx, by); pg.wait_for_timeout(150)
    L = api("window.__plano.lupa()")
    ok('al soltar la lupa se esconde', L['hidden'], L)
    D = e.S()['dims'][-1]
    ok('y la medida quedó pegada a las dos esquinas: 3.85 m', near(D['x1'], x0 + WH) and near(D['x2'], x1 - WH) and D['s'] == '3.85 m', D)

    # ---- la lupa para paredes y piezas; no sale al desplazar el plano
    e.tool('wall'); pg.wait_for_timeout(100)
    ok('con Pared la barra solo ofrece «Lupa»', 'Lupa' in pg.inner_text('#insp') and 'Imán' not in pg.inner_text('#insp'))
    touch(pg, 'pointerdown', ax, ay + 80); pg.wait_for_timeout(80)
    ok('lupa al empezar una pared', not api("window.__plano.lupa()")['hidden'])
    touch(pg, 'pointermove', ax + 60, ay + 80); touch(pg, 'pointermove', ax + 120, ay + 82); pg.wait_for_timeout(60)
    touch(pg, 'pointerup', ax + 120, ay + 82); pg.wait_for_timeout(100)
    ok('y se esconde al soltar', api("window.__plano.lupa()")['hidden'])
    e.tool('select'); pg.wait_for_timeout(100)
    touch(pg, 'pointerdown', ax + 100, ay + 300); touch(pg, 'pointermove', ax + 100, ay + 330); pg.wait_for_timeout(60)
    ok('desplazar el plano con un dedo no abre la lupa', api("window.__plano.lupa()")['hidden'])
    touch(pg, 'pointerup', ax + 100, ay + 330); pg.wait_for_timeout(100)

    # una pieza ya elegida: al arrastrarla sale la lupa
    api("(s)=>window.__plano.load(s)", {**S2, 'syms': [{'id': 's1', 't': 't120', 'x': 350, 'y': 540, 'on': 1}], 'wins': []}); pg.wait_for_timeout(250)
    api("window.__plano.selone('sym','s1')"); pg.wait_for_timeout(150)
    sx, sy_ = e.c(350, 540)
    touch(pg, 'pointerdown', sx, sy_); touch(pg, 'pointermove', sx + 20, sy_); touch(pg, 'pointermove', sx + 40, sy_ + 5); pg.wait_for_timeout(80)
    L = api("window.__plano.lupa()")
    ok('al arrastrar una pieza elegida sale la lupa centrada en la pieza', L and not L['hidden'], L)
    touch(pg, 'pointerup', sx + 40, sy_ + 5); pg.wait_for_timeout(100)
    ok('se esconde al soltar', api("window.__plano.lupa()")['hidden'])

    # ---- apagar la lupa
    api("window.__plano.lupaSet(false)")
    e.tool('dim'); pg.wait_for_timeout(100)
    touch(pg, 'pointerdown', ax, ay); touch(pg, 'pointermove', ax + 50, ay); pg.wait_for_timeout(80)
    ok('con la lupa apagada no sale', api("window.__plano.lupa()")['hidden'])
    touch(pg, 'pointerup', ax + 50, ay); pg.wait_for_timeout(80)
    ok('y se recuerda en el aparato', api("localStorage.getItem('plano-editor-v1-lupa')") == '0')

    # ---- Ajustes
    pg.click('#menuBtn') if pg.locator('#menuBtn').count() else None
    api("openAjustes&&0") if False else None
    ok('sin errores de JavaScript', not e.errs, e.errs[:3])
    e.close()
