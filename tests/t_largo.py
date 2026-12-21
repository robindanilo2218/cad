import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Valor escrito: se traza o se pone algo, se escribe el valor (4.5, 150cm, 12' 6", 3x4) y Enter, y queda con ese valor: el largo de una pared,
# un tubo, una medida o una flecha (desde el primer punto y en la misma dirección), el ancho de una puerta, una ventana o un mueble (o ancho por
# largo) y la altura de un símbolo. Se puede escribir con el botón apretado, justo al soltar o poner (un solo paso de Deshacer) o tras un arrastre
# muy corto que solo marca la dirección.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def wl(S):
    out = []
    for w in S['walls']:
        A = S['nodes'][w['a']]; B = S['nodes'][w['b']]
        out.append((A['x'], A['y'], B['x'], B['y'], math.hypot(B['x'] - A['x'], B['y'] - A['y'])))
    return out
def ang(t): return math.degrees(math.atan2(t[3] - t[1], t[2] - t[0]))
def near(a, b, tol=.15): return abs(a - b) <= tol

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def st(): return api("window.__plano.get()")
    def hint(): return pg.inner_text('#hint') if pg.is_visible('#hint') else ''
    def toast(): return pg.inner_text('#toast') if pg.is_visible('#toast') else ''
    def pills(): return api("[...document.querySelectorAll('#gOv text')].map(t=>t.textContent)")
    def key(k, w=70):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def typ(s):
        pg.keyboard.type(s, delay=12); pg.wait_for_timeout(70)
    def fresh(un='m'):
        api("window.__plano.blank()"); pg.wait_for_timeout(150)
        S = e.S(); S['par']['un'] = un
        api("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(200)
        api("window.__plano.setView(425,550,0.9)"); pg.wait_for_timeout(60)
        return e.S()['ppm']
    def start(x0, y0, x1, y1):
        a = e.c(x0, y0); b = e.c(x1, y1)
        pg.mouse.move(*a); pg.mouse.down()
        for i in range(1, 9): pg.mouse.move(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8)
        pg.wait_for_timeout(70)
    def up(): pg.mouse.up(); pg.wait_for_timeout(110)
    def R(sel): return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}}", sel)
    def armar(cat, t):
        if pg.locator('#dockStrip .db[data-tool="%s"]' % t).count() == 0 or not pg.is_visible('#dockStrip'):
            r = R('#dock .dc[data-cat=%s]' % cat); pg.mouse.click((r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2); pg.wait_for_timeout(300)
        pg.click('#dockStrip .db[data-tool="%s"]' % t); pg.wait_for_timeout(120)
    def vlen(o): return math.hypot(o['x2'] - o['x1'], o['y2'] - o['y1'])

    ppm = fresh()
    # ---------- pared: escribir con el botón apretado ----------
    key('w')
    ok('con Pared armada la ayuda avisa que se puede escribir el largo', st()['tool'] == 'wall' and 'Escribe el largo' in hint(), (st()['tool'], hint()))
    start(100, 300, 300, 360)
    ok('trazando: sin escribir nada la ayuda es la de siempre', st()['drag'] == 'newwall' and 'Largo escrito' not in hint(), (st()['drag'], hint()))
    typ('4.5')
    ok('un número con el botón apretado empieza a escribir el largo (ayuda con Enter, Retroceso y Esc)', st()['drag'] == 'newwall' and 'Largo escrito' in hint() and 'Enter' in hint(), (st()['drag'], hint()))
    pl = ' | '.join(pills())
    ok('la cápsula del trazo muestra lo escrito y el largo que resulta («4.5▍ = 4.5 m»)', '4.5' in pl and '= 4.5 m' in pl, pl)
    key('Enter')
    S = e.S(); W = wl(S)
    ok('Enter pone la pared con ese largo (4.5 m) sin soltar el botón', len(W) == 1 and near(W[0][4], 4.5 * ppm), W)
    ok('queda desde el primer punto y en la dirección en que se arrastraba', len(W) == 1 and near(W[0][0], 100, .2) and near(W[0][1], 300, .2) and near(ang(W[0]), math.degrees(math.atan2(60, 200)), .6), (W, math.degrees(math.atan2(60, 200))))
    ok('Enter termina el trazo y avisa «Pared agregada (4.5 m)»', st()['drag'] is None and 'Pared agregada (4.5 m)' in toast(), (st()['drag'], toast()))
    ok('la ayuda vuelve a la de siempre', 'Largo escrito' not in hint(), hint())
    up()
    ok('soltar el botón después no pone otra pared', len(wl(e.S())) == 1, wl(e.S()))
    h0 = st()
    # ---------- recién puesta: escribir otro largo la cambia, en un solo paso de Deshacer ----------
    typ('3')
    ok('ya soltada, un número vuelve a escribir el largo de esa pared y se ve cómo quedaría', 'Largo escrito' in hint() and any('3' in t and '= 3 m' in t for t in pills()), (hint(), pills()))
    ok('mientras no se pone, la pared sigue con su largo', near(wl(e.S())[0][4], 4.5 * ppm), wl(e.S()))
    key('Enter')
    W = wl(e.S()); h1 = st()
    ok('Enter la deja de 3 m, con el mismo primer punto y la misma dirección', len(W) == 1 and near(W[0][4], 3 * ppm) and near(W[0][0], 100, .2) and near(W[0][1], 300, .2) and near(ang(W[0]), math.degrees(math.atan2(60, 200)), .6), W)
    ok('es un solo paso de Deshacer: no suma pasos al historial', h1['hist'] == h0['hist'] and h1['hi'] == h0['hi'], (h0['hist'], h0['hi'], h1['hist'], h1['hi']))
    ok('avisa «Pared de 3 m»', 'Pared de 3 m' in toast(), toast())
    typ('2'); key('Enter')
    W = wl(e.S())
    ok('se puede volver a escribir otro largo en la misma pared (2 m)', len(W) == 1 and near(W[0][4], 2 * ppm) and st()['hist'] == h0['hist'], (W, st()['hist']))
    key('Control+z')
    ok('un solo Ctrl+Z quita la pared entera (trazarla y ponerle el largo es un solo paso)', len(wl(e.S())) == 0, wl(e.S()))
    typ('3')
    ok('después de deshacer ya no hay pared a la que ponerle el largo', 'Largo escrito' not in hint(), hint())
    key('Control+y')
    W = wl(e.S())
    ok('Ctrl+Y la trae de vuelta con el largo que tenía (2 m)', len(W) == 1 and near(W[0][4], 2 * ppm), W)

    # ---------- soltar con lo escrito, Retroceso y Esc ----------
    fresh(); key('w')
    start(100, 300, 300, 300)
    typ('2')
    up()
    W = wl(e.S())
    ok('soltar el botón con un largo escrito deja la pared de ese largo (2 m, no los 200 px del ratón)', len(W) == 1 and near(W[0][4], 2 * ppm), W)
    ok('al soltar lo escrito queda puesto y la ayuda vuelve a la de siempre', 'Largo escrito' not in hint() and 'Pared agregada (2 m)' in toast(), (hint(), toast()))
    start(100, 500, 300, 500)
    typ('12')
    key('Backspace')
    ok('Retroceso borra la última cifra (queda «1»)', any(t.startswith('1▍') for t in pills()) and 'Largo escrito' in hint(), pills())
    key('Backspace')
    ok('Retroceso hasta vaciar cancela lo escrito y sigue el ratón', 'Largo escrito' not in hint() and st()['drag'] == 'newwall', (hint(), st()['drag']))
    typ('3')
    key('Escape')
    ok('Esc solo cancela lo escrito: la herramienta sigue y el trazo también', st()['tool'] == 'wall' and st()['drag'] == 'newwall' and 'Largo escrito' not in hint(), (st()['tool'], st()['drag'], hint()))
    up()
    W = wl(e.S())
    ok('sin lo escrito, la pared mide lo que se arrastró (200 px)', len(W) == 2 and near(W[1][4], 200, 1.2), W)

    # ---------- lo que no se puede ----------
    fresh(); key('w')
    start(100, 300, 300, 300)
    typ('.'); key('Enter')
    ok('Enter sin un largo válido avisa y no pone nada', 'Escribe un largo' in toast() and len(wl(e.S())) == 0 and 'Largo escrito' in hint(), (toast(), hint()))
    key('Backspace')
    typ('0.05'); key('Enter')
    ok('un largo muy corto avisa', 'muy corta' in toast() and len(wl(e.S())) == 0, toast())
    key('Backspace'); key('Backspace'); key('Backspace'); key('Backspace')
    typ('50')
    ok('un largo que se sale de la hoja lo dice en la cápsula', any('no cabe' in t for t in pills()), pills())
    key('Enter')
    ok('y Enter avisa que no cabe y no pone nada', 'No cabe' in toast() and len(wl(e.S())) == 0 and st()['drag'] == 'newwall', (toast(), st()['drag']))
    up()
    ok('soltar entonces deja la pared del ratón (200 px) y no una fuera de la hoja', len(wl(e.S())) == 1 and near(wl(e.S())[0][4], 200, 1.2), wl(e.S()))

    # ---------- unidades ----------
    fresh(); key('w')
    start(100, 300, 300, 300); typ('150cm'); key('Enter'); up()
    ok('«150cm» vale 1.5 m', near(wl(e.S())[0][4], 1.5 * ppm) if wl(e.S()) else False, wl(e.S()))
    start(100, 500, 300, 500); typ('2m'); key('Enter'); up()
    ok('«2m» vale 2 m', len(wl(e.S())) == 2 and near(wl(e.S())[1][4], 2 * ppm), wl(e.S()))
    ppm = fresh('fi'); key('w')
    start(100, 300, 300, 300); typ('12\' 6"')
    ok('en pies y pulgadas la cápsula entiende «12\' 6"»', any('12\' 6"' in t and '= 12\' 6"' in t for t in pills()), pills())
    key('Enter'); up()
    ok('y la pared queda de 12 pies 6 pulgadas', near(wl(e.S())[0][4], 12.5 * .3048 * ppm, .3) if wl(e.S()) else False, wl(e.S()))
    start(100, 500, 300, 500); typ('4'); key('Enter'); up()
    ok('un número solo vale pies cuando la unidad del plano son pies', len(wl(e.S())) == 2 and near(wl(e.S())[1][4], 4 * .3048 * ppm, .3), wl(e.S()))

    # ---------- letras y espacio: solo entran si siguen una unidad ----------
    ppm = fresh(); key('w')
    start(100, 300, 300, 300); up()
    typ('4'); key('t')
    ok('una letra que no sigue una unidad («4t») hace lo que siempre: cambia de herramienta y cierra lo escrito', st()['tool'] == 'dim' and 'Largo escrito' not in hint(), (st()['tool'], hint()))
    key('w'); start(100, 500, 300, 500); up()
    typ('4'); key('Space')
    ok('en métrico el espacio sigue siendo Mover (cierra lo escrito)', st()['tool'] == 'select' and 'Largo escrito' not in hint(), (st()['tool'], hint()))
    key('w'); start(100, 650, 300, 650); typ('1'); key('c'); key('m')
    ok('«1c» y «m» forman «1cm»: la cápsula lo entiende (0.01 m)', any('1cm' in t and '= 0.01 m' in t for t in pills()), pills())
    key('Escape'); up()
    ppm = fresh('fi'); key('w')
    start(100, 300, 300, 300); typ('12'); key('Space'); typ('6')
    ok('en pies y pulgadas el espacio entra («12 6» = 12\' 6")', any(t.startswith('12 6') and '= 12\' 6"' in t for t in pills()), pills())
    key('Enter'); up()
    ok('y la pared queda de 12 pies 6 pulgadas', len(wl(e.S())) == 1 and near(wl(e.S())[0][4], 12.5 * .3048 * ppm, .3), wl(e.S()))
    # ---------- paredes encadenadas: la segunda sale de la punta de la primera ----------
    ppm = fresh(); key('w')
    start(100, 300, 300, 300); typ('4'); key('Enter'); up()
    start(540, 300, 540, 450); typ('3'); key('Enter'); up()
    S = e.S(); W = wl(S)
    ok('la segunda pared sale de la punta de la primera (comparten el punto) y mide lo escrito', len(W) == 2 and near(W[0][4], 4 * ppm) and near(W[1][4], 3 * ppm) and S['walls'][1]['a'] == S['walls'][0]['b'], (W, S['walls']))
    typ('2'); key('Enter')
    S = e.S(); W = wl(S)
    ok('cambiarle el largo a la segunda no mueve la primera ni suelta el punto que comparten', len(W) == 2 and near(W[0][4], 4 * ppm) and near(W[1][4], 2 * ppm) and S['walls'][1]['a'] == S['walls'][0]['b'] and len(S['nodes']) == 3, (W, S['nodes']))
    key('Control+z')
    ok('Ctrl+Z quita solo la segunda', len(wl(e.S())) == 1 and near(wl(e.S())[0][4], 4 * ppm), wl(e.S()))

    # ---------- el 0: empieza un valor si hay algo a lo que ponérselo; si no, sigue siendo «Ver todo» ----------
    ppm = fresh(); key('w')
    k0 = st()['view']['k']
    key('0', 150)
    ok('sin nada a lo que ponerle valor, el 0 es «Ver todo» (cambia la vista)', 'escrit' not in hint() and abs(st()['view']['k'] - k0) > .01, (hint(), k0, st()['view']['k']))
    api("window.__plano.setView(425,550,0.9)"); pg.wait_for_timeout(60)
    start(100, 300, 300, 300); up()
    k0 = st()['view']['k']
    typ('0.5')
    ok('con una pared recién puesta, un número que empieza en 0 se escribe completo («0.5▍ = 0.5 m») y la vista no cambia', 'Largo escrito' in hint() and any(t.startswith('0.5▍') and '= 0.5 m' in t for t in pills()) and abs(st()['view']['k'] - k0) < .001, (hint(), pills(), k0, st()['view']['k']))
    key('Enter')
    ok('y Enter deja la pared de 0.5 m', near(wl(e.S())[0][4], .5 * ppm), wl(e.S()))
    typ('1'); key('Enter')
    ok('después se puede escribir otro largo igual (la pared sigue siendo la recién puesta)', near(wl(e.S())[0][4], 1 * ppm), wl(e.S()))
    typ('0'); key('Escape')
    ok('Esc con algo escrito lo cancela y suelta la pared (la herramienta no cambia)', 'escrit' not in hint() and st()['tool'] == 'wall', (hint(), st()['tool']))
    key('0', 150)
    ok('y entonces el 0 vuelve a ser «Ver todo»', abs(st()['view']['k'] - k0) > .01, (k0, st()['view']['k']))
    api("window.__plano.setView(425,550,0.9)"); pg.wait_for_timeout(60)
    # ---------- otro clic o otra herramienta cierra lo escrito ----------
    pg.mouse.click(*e.c(600, 200)); pg.wait_for_timeout(100)
    typ('3'); key('Enter')
    ok('después de otro clic en el plano, un número ya no cambia la pared anterior', 'Largo escrito' not in hint() and near(wl(e.S())[0][4], 1 * ppm), (hint(), wl(e.S())))
    start(100, 500, 300, 500); up()
    typ('4')
    ok('(recién puesta otra) un número empieza de nuevo', 'Largo escrito' in hint(), hint())
    key('v')
    ok('una letra de herramienta cierra lo escrito y cambia de herramienta', st()['tool'] == 'win' and 'Largo escrito' not in hint(), (st()['tool'], hint()))
    n = [round(x[4], 1) for x in wl(e.S())]
    key('Enter')
    ok('y Enter ya no cambia ninguna pared', [round(x[4], 1) for x in wl(e.S())] == n, (n, wl(e.S())))
    key('w')
    ok('al volver a Pared ya no hay pared recién puesta a la que escribirle el largo', (typ('2') or True) and 'Largo escrito' not in hint(), hint())
    # ---------- escribiendo en un campo, el largo no se mete ----------
    start(100, 650, 300, 650); up()
    api("(()=>{const i=document.createElement('input');i.id='tmpfld';document.body.appendChild(i);i.focus()})()")
    typ('7')
    ok('con el cursor en un campo, los números van al campo y no al largo', pg.input_value('#tmpfld') == '7' and 'Largo escrito' not in hint(), (pg.input_value('#tmpfld'), hint()))
    api("document.getElementById('tmpfld').remove()")

    # ---------- tubería ----------
    ppm = fresh(); key('h')
    ok('con una tubería armada la ayuda también avisa', st()['tool'].startswith('pipe:') and 'Escribe el largo' in hint(), (st()['tool'], hint()))
    start(100, 300, 300, 300); typ('2'); key('Enter')
    P = e.S().get('pipes') or []
    ok('Enter pone el tubo con ese largo desde el primer punto', len(P) == 1 and near(math.hypot(P[0]['x2'] - P[0]['x1'], P[0]['y2'] - P[0]['y1']), 2 * ppm) and near(P[0]['x1'], 100, .2) and near(P[0]['y1'], 300, .2), P)
    up()
    ok('soltar después no pone otro tubo', len(e.S().get('pipes') or []) == 1, e.S().get('pipes'))
    h0 = st()
    typ('1'); key('Enter')
    P = e.S().get('pipes') or []
    h1 = st()
    ok('recién puesto, escribir otro largo lo cambia (1 m) y el primer punto se queda', len(P) == 1 and near(math.hypot(P[0]['x2'] - P[0]['x1'], P[0]['y2'] - P[0]['y1']), 1 * ppm) and near(P[0]['x1'], 100, .2) and near(P[0]['y1'], 300, .2), P)
    ok('en un solo paso de Deshacer', h1['hist'] == h0['hist'] and h1['hi'] == h0['hi'], (h0['hist'], h1['hist']))
    key('Control+z')
    ok('un Ctrl+Z quita el tubo entero', len(e.S().get('pipes') or []) == 0, e.S().get('pipes'))
    # ---------- medida ----------
    ppm = fresh(); key('t')
    ok('con Medir armada la ayuda también avisa', st()['tool'] == 'dim' and 'Escribe el largo' in hint(), (st()['tool'], hint()))
    start(100, 300, 300, 300); typ('2'); key('Enter'); up()
    D = e.S().get('dims') or []
    ok('Enter pone una medida de ese largo', len(D) == 1 and near(math.hypot(D[0]['x2'] - D[0]['x1'], D[0]['y2'] - D[0]['y1']), 2 * ppm) and near(D[0]['x1'], 100, .2), D)
    ok('y queda elegida, como cualquier medida nueva', st()['tool'] == 'select' and (st()['sel'] or {}).get('kind') == 'dim', (st()['tool'], st()['sel']))
    # ---------- flecha ----------
    ppm = fresh(); key('f')
    ok('con la flecha armada la ayuda también avisa', st()['tool'] == 'arrow' and 'Escribe el largo' in hint(), (st()['tool'], hint()))
    start(100, 300, 300, 300); typ('2')
    ok('con la flecha, con el botón apretado, un número escribe el largo', 'Largo escrito' in hint() and st()['drag'] == 'newdim' and any(t.startswith('2▍') and '= 2 m' in t for t in pills()), (hint(), st()['drag'], pills()))
    key('Enter')
    D = e.S()['dims']
    ok('Enter pone una flecha de 2 m desde el primer punto', len(D) == 1 and D[0].get('ar') == 1 and near(vlen(D[0]), 2 * ppm) and near(D[0]['x1'], 100, .2) and near(D[0]['y1'], 300, .2), D)
    ok('y queda elegida con la herramienta Mover, como cualquier flecha nueva', st()['tool'] == 'select' and (st()['sel'] or {}).get('kind') == 'dim', (st()['tool'], st()['sel']))
    h0 = st()
    typ('1.5'); key('Enter')
    D = e.S()['dims']
    ok('recién puesta, otro largo la cambia (1.5 m) en un solo paso de Deshacer', len(D) == 1 and near(vlen(D[0]), 1.5 * ppm) and st()['hist'] == h0['hist'] and st()['hi'] == h0['hi'], (D, h0['hist'], st()['hist']))
    up()

    # ---------- arrastre muy corto: solo marca la dirección y el valor escrito pone la pieza ----------
    ppm = fresh(); key('w')
    start(100, 300, 109, 300); up()
    ok('con Pared, un arrastre muy corto no pone nada pero marca el punto y avisa «Escribe el largo»', len(wl(e.S())) == 0 and any('Escribe el largo' in t for t in pills()), (wl(e.S()), pills()))
    h0 = st()
    typ('2')
    ok('un número escribe el largo y la cápsula dice «2▍ = 2 m»', 'Largo escrito' in hint() and any(t.startswith('2▍') and '= 2 m' in t for t in pills()), (hint(), pills()))
    key('Enter')
    W = wl(e.S()); h1 = st()
    ok('Enter pone la pared de 2 m desde el primer punto y hacia donde se marcó', len(W) == 1 and near(W[0][4], 2 * ppm) and near(W[0][0], 100, .2) and near(W[0][1], 300, .2) and near(ang(W[0]), 0, 1), W)
    ok('es un solo paso del historial', h1['hist'] == h0['hist'] + 1 and h1['hi'] == h0['hi'] + 1, (h0['hist'], h0['hi'], h1['hist'], h1['hi']))
    ok('avisa «Pared agregada (2 m)»', 'Pared agregada (2 m)' in toast(), toast())
    typ('3'); key('Enter')
    ok('y queda como una pared recién puesta: otro largo la cambia (3 m) sin sumar pasos', len(wl(e.S())) == 1 and near(wl(e.S())[0][4], 3 * ppm) and st()['hist'] == h1['hist'], (wl(e.S()), st()['hist']))
    key('Control+z')
    ok('un Ctrl+Z quita la pared entera', len(wl(e.S())) == 0, wl(e.S()))
    start(100, 300, 100, 309); up()
    typ('2'); key('Enter')
    W = wl(e.S())
    ok('va hacia donde se arrastró (hacia abajo, 90°)', len(W) == 1 and near(W[0][4], 2 * ppm) and near(ang(W[0]), 90, 1), W)
    start(300, 450, 309, 450); up()
    pg.mouse.click(*e.c(600, 200)); pg.wait_for_timeout(100)
    n = len(wl(e.S()))
    typ('2'); key('Enter')
    ok('otro clic suelta lo marcado: los números ya no ponen nada', len(wl(e.S())) == n and not any('Escribe el largo' in t for t in pills()), (n, wl(e.S()), pills()))
    start(300, 450, 309, 450); up()
    key('v')
    ok('cambiar de herramienta también suelta lo marcado', st()['tool'] == 'win' and not any('Escribe el largo' in t for t in pills()), (st()['tool'], pills()))
    ppm = fresh(); key('h')
    start(100, 300, 106, 300); up()
    ok('con Tubería, un arrastre muy corto también queda marcado', len(e.S().get('pipes') or []) == 0 and any('Escribe el largo' in t for t in pills()), (e.S().get('pipes'), pills()))
    typ('1.5'); key('Enter')
    P = e.S().get('pipes') or []
    ok('el largo escrito pone el tubo (1.5 m) desde el primer punto', len(P) == 1 and near(vlen(P[0]), 1.5 * ppm) and near(P[0]['x1'], 100, .2) and near(P[0]['y1'], 300, .2), P)
    ppm = fresh(); key('t')
    start(100, 300, 109, 300); up()
    ok('con Medir, un arrastre muy corto queda marcado', len(e.S()['dims']) == 0 and st()['tool'] == 'dim' and any('Escribe el largo' in t for t in pills()), (e.S()['dims'], st()['tool'], pills()))
    typ('2'); key('Enter')
    D = e.S()['dims']
    ok('el largo escrito pone la medida (2 m, con su texto) y queda elegida con la herramienta Mover', len(D) == 1 and not D[0].get('ar') and near(vlen(D[0]), 2 * ppm) and D[0]['s'] == '2 m' and st()['tool'] == 'select' and (st()['sel'] or {}).get('kind') == 'dim', (D, st()['tool'], st()['sel']))
    h0 = st()
    typ('1.5'); key('Enter')
    D = e.S()['dims']
    ok('recién puesta, otro largo la cambia (1.5 m) y su texto la sigue, en un solo paso', len(D) == 1 and near(vlen(D[0]), 1.5 * ppm) and D[0]['s'] == '1.5 m' and near(D[0]['x1'], 100, .2) and st()['hist'] == h0['hist'], (D, h0['hist'], st()['hist']))
    key('Control+z')
    ok('un Ctrl+Z quita la medida entera', len(e.S()['dims']) == 0, e.S()['dims'])
    ppm = fresh(); key('f')
    start(100, 300, 109, 300); up()
    typ('2'); key('Enter')
    D = e.S()['dims']
    ok('con la flecha, un arrastre muy corto y el largo escrito la ponen (2 m)', len(D) == 1 and D[0].get('ar') == 1 and near(vlen(D[0]), 2 * ppm) and st()['tool'] == 'select', (D, st()['tool']))

    # ---------- puerta y ventana: el ancho ----------
    ppm = fresh(); key('w'); start(100, 300, 500, 300); up()
    key('d')
    ok('con Puerta armada la ayuda avisa que se escribe el ancho', st()['tool'] == 'door' and 'ancho' in hint() and 'Toca una pared' in hint(), (st()['tool'], hint()))
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(120)
    V = e.S()['wins']; h0 = st()
    ok('la puerta se pone con su ancho de siempre y queda elegida', len(V) == 1 and V[0].get('k') == 'd' and (st()['sel'] or {}).get('kind') == 'win', (V, st()['sel']))
    c0 = V[0]['off'] + V[0]['len'] / 2
    typ('0.9')
    ok('un número escribe el ancho («0.9▍ = ancho 0.9 m»)', 'Ancho escrito' in hint() and any(t.startswith('0.9▍') and 'ancho 0.9 m' in t for t in pills()), (hint(), pills()))
    key('Enter')
    V = e.S()['wins']
    ok('Enter deja la puerta de 0.9 m de ancho y el centro se queda donde estaba', len(V) == 1 and near(V[0]['len'], .9 * ppm, .6) and near(V[0]['off'] + V[0]['len'] / 2, c0, .6), (V, c0))
    ok('en un solo paso de Deshacer y avisa «Puerta de 0.9 m de ancho»', st()['hist'] == h0['hist'] and st()['hi'] == h0['hi'] and 'Puerta de 0.9 m de ancho' in toast(), (h0['hist'], st()['hist'], toast()))
    typ('50'); key('Enter')
    ok('un ancho mayor que la pared avisa y no cambia nada', 'No cabe' in toast() and near(e.S()['wins'][0]['len'], .9 * ppm, .6), (toast(), e.S()['wins']))
    key('Escape')
    key('v')
    ok('con Ventana armada la ayuda también avisa', st()['tool'] == 'win' and 'ancho' in hint(), (st()['tool'], hint()))
    pg.mouse.click(*e.c(180, 300)); pg.wait_for_timeout(120)
    V = e.S()['wins']
    c1 = V[1]['off'] + V[1]['len'] / 2 if len(V) == 2 else 0
    typ('1.2'); key('Enter')
    V = e.S()['wins']
    ok('la ventana también: queda de 1.2 m y la puerta de antes no cambia', len(V) == 2 and near(V[1]['len'], 1.2 * ppm, .6) and near(V[1]['off'] + V[1]['len'] / 2, c1, .6) and near(V[0]['len'], .9 * ppm, .6) and 'Ventana de 1.2 m de ancho' in toast(), (V, toast()))
    key('Control+z')
    ok('un Ctrl+Z quita solo la ventana', len(e.S()['wins']) == 1, e.S()['wins'])

    # ---------- símbolo: la altura ----------
    ppm = fresh(); key('o')
    ok('con Toma armada la ayuda avisa que se escribe la altura', st()['tool'] == 't120' and 'altura' in hint(), (st()['tool'], hint()))
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(120)
    S0 = e.S()['syms']; h0 = st()
    ok('la toma se pone sin altura propia (vale la de siempre)', len(S0) == 1 and 'ah' not in S0[0], S0)
    typ('1.1')
    ok('un número escribe la altura («1.1▍ = altura 1.1 m»)', 'Altura escrita' in hint() and any(t.startswith('1.1▍') and 'altura 1.1 m' in t for t in pills()), (hint(), pills()))
    key('Enter')
    S1 = e.S()['syms']
    ok('Enter deja la toma a 1.1 m de altura, en un solo paso de Deshacer, y avisa', len(S1) == 1 and near(S1[0].get('ah', -1), 1.1, .001) and st()['hist'] == h0['hist'] and 'Altura 1.1 m' in toast(), (S1, h0['hist'], st()['hist'], toast()))
    pg.mouse.click(*e.c(500, 300)); pg.wait_for_timeout(120)
    typ('1.5'); key('Enter')
    S2 = e.S()['syms']
    ok('con dos tomas puestas, el valor va a la última', len(S2) == 2 and near(S2[0].get('ah', -1), 1.1, .001) and near(S2[1].get('ah', -1), 1.5, .001), S2)
    typ('0'); key('Enter')
    ok('un 0 vale altura cero (al ras del piso)', e.S()['syms'][1].get('ah') == 0, e.S()['syms'])
    typ('9')
    ok('una altura de más de 6 m no entra: la cápsula la dice y Enter avisa', any(t.startswith('9▍') for t in pills()), pills())
    key('Enter')
    ok('y Enter avisa que es demasiado alta', 'demasiado alta' in toast() and e.S()['syms'][1].get('ah') == 0, (toast(), e.S()['syms']))
    key('Escape')
    key('Control+z')
    ok('un Ctrl+Z quita solo la segunda toma', len(e.S()['syms']) == 1, e.S()['syms'])

    # ---------- mueble y gradas: el ancho, o ancho por largo ----------
    ppm = fresh()
    armar('mue', 'o:mesa')
    ok('con un mueble armado la ayuda avisa que se escribe el ancho', 'ancho' in hint() and 'Toca el plano' in hint(), hint())
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(150)
    O = e.S()['objs']; h0 = st()
    ok('la mesa se pone con su medida de siempre (1.2 × 0.8 m) y queda elegida', len(O) == 1 and near(O[0]['w'], 1.2 * ppm, .6) and near(O[0]['h'], .8 * ppm, .6) and (st()['sel'] or {}).get('kind') == 'obj', (O, st()['sel']))
    typ('2')
    ok('un número escribe el ancho («2▍ = ancho 2 m»)', 'Ancho escrito' in hint() and any(t.startswith('2▍') and 'ancho 2 m' in t for t in pills()), (hint(), pills()))
    key('Enter')
    O = e.S()['objs']
    ok('Enter deja la mesa de 2 m de ancho y el largo no cambia', near(O[0]['w'], 2 * ppm, .2) and near(O[0]['h'], .8 * ppm, .6), O)
    ok('en un solo paso de Deshacer', st()['hist'] == h0['hist'] and st()['hi'] == h0['hi'], (h0['hist'], st()['hist']))
    typ('1.5'); key('x'); typ('0.9')
    ok('con «x» entre dos medidas la cápsula dice ancho × largo', any(t.startswith('1.5x0.9▍') and '1.5 m × 0.9 m' in t for t in pills()), pills())
    key('Enter')
    O = e.S()['objs']
    ok('Enter deja 1.5 × 0.9 m', len(O) == 1 and near(O[0]['w'], 1.5 * ppm, .2) and near(O[0]['h'], .9 * ppm, .2) and 'Medidas 1.5 m × 0.9 m' in toast(), (O, toast()))
    typ('0.02'); key('Enter')
    ok('una medida muy corta avisa y no cambia nada', 'muy corta' in toast() and near(e.S()['objs'][0]['w'], 1.5 * ppm, .2), (toast(), e.S()['objs']))
    key('Escape')
    ppm = fresh()
    armar('civ', 'o:gra')
    ok('con gradas armadas la ayuda habla de largo', 'largo' in hint() and '4x1' in hint(), hint())
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(150)
    typ('4*1')
    ok('«4*1» se lee «4x1» y vale largo × ancho de la escalera', 'Largo escrito' in hint() and any(t.startswith('4x1▍') and '4 m × 1 m' in t for t in pills()), (hint(), pills()))
    key('Enter')
    O = e.S()['objs']
    ok('Enter deja las gradas de 4 m de largo por 1 m de ancho', len(O) == 1 and O[0]['t'] == 'gra' and near(O[0]['w'], 4 * ppm, .2) and near(O[0]['h'], 1 * ppm, .2), O)

    # ---------- hoja de teclas ----------
    key('Escape'); key('Escape')
    key('?', 150)
    tx = api("(document.getElementById('dlg')||{}).innerText||''")
    ok('la hoja de teclas explica el valor escrito', 'Escribir el valor al trazar o poner' in tx and 'Retroceso' in tx and 'Escribe el valor' in tx, tx[:200])
    key('Escape')
    ok('sin errores de consola', not e.errs, e.errs)
    e.close()

    # ---------- en el celular no se avisa de teclas ----------
    m = Ed(p, mobile=True, w=390, h=844).open(900)
    mp = m.pg
    mp.evaluate("window.__plano.blank()"); mp.wait_for_timeout(150)
    m.tool('wall')
    h = mp.inner_text('#hint') if mp.is_visible('#hint') else ''
    ok('en el celular la ayuda de la pared no habla de teclas', 'Arrastra' in h and 'Escribe el largo' not in h, h)
    m.tool('door')
    h = mp.inner_text('#hint') if mp.is_visible('#hint') else ''
    ok('ni la de la puerta', 'Toca una pared' in h and 'escribe el ancho' not in h, h)
    m.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
