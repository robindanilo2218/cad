import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Largo escrito: con Pared, Tubería o Medida se arrastra y se escribe el largo (4.5, 150cm, 12' 6") y Enter; la pieza queda de ese largo,
# en la misma dirección y desde el primer punto. Se puede escribir con el botón apretado o justo al soltar (un solo paso de Deshacer).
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

    # ---------- el 0 y los números cuando no hay nada que medir ----------
    ppm = fresh(); key('w')
    start(100, 300, 300, 300); up()
    k0 = st()['view']['k']
    key('0', 150)
    ok('con una pared recién puesta, el 0 sigue siendo «Ver todo» (no empieza a escribir)', 'Largo escrito' not in hint() and abs(st()['view']['k'] - k0) > .01, (hint(), k0, st()['view']['k']))
    typ('1'); key('Enter')
    ok('y después se puede escribir el largo igual (la pared sigue siendo la recién puesta)', near(wl(e.S())[0][4], 1 * ppm), wl(e.S()))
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
    # ---------- flecha: no se escribe largo ----------
    ppm = fresh(); key('f')
    start(100, 300, 300, 300); typ('2')
    ok('con la flecha un número no empieza a escribir un largo', 'Largo escrito' not in hint() and st()['drag'] == 'newdim', (hint(), st()['drag']))
    up()

    # ---------- hoja de teclas ----------
    key('Escape'); key('Escape')
    key('?', 150)
    tx = api("(document.getElementById('dlg')||{}).innerText||''")
    ok('la hoja de teclas explica el largo escrito', 'Al trazar una pared' in tx and 'Retroceso' in tx and 'Escribe el largo' in tx, tx[:200])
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
    m.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
