"""El imán de los muebles en el plano: al poner y al arrastrar."""
from common import *

PPM = 110
ROOM = {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 700, 'y': 100}, 'n3': {'x': 700, 'y': 600}, 'n4': {'x': 100, 'y': 600}}
WALLS = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}, {'id': 'w2', 'a': 'n2', 'b': 'n3'}, {'id': 'w3', 'a': 'n3', 'b': 'n4'}, {'id': 'w4', 'a': 'n4', 'b': 'n1'}]
R = []


def ok(n, c, x=''):
    R.append(bool(c))
    print(('PASS ' if c else 'FAIL ') + n + ('' if c else '  -> %s' % (x,)))


def ob(i, t, x, y, w, h, **kw):
    return dict(id=i, t=t, x=x, y=y, w=w, h=h, **kw)


with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    base = e.S()
    base['ppm'] = PPM
    base['par'].pop('gw', None)
    FACE = 100 + 5.5                       # sin grueso escrito, la pared se dibuja de 11 unidades

    def load(objs, wins=()):
        S = json.loads(json.dumps(base))
        S.update(nodes=ROOM, walls=WALLS, wins=list(wins), syms=[], dims=[], objs=objs)
        S.pop('rooms', None)
        pg.evaluate("(s)=>window.__plano.load(s)", S)
        pg.wait_for_timeout(250)

    def O(i):
        return [o for o in e.S()['objs'] if o['id'] == i][0]

    def near(a, b, t=.2):
        return abs(a - b) <= t

    def arrastra(i, x, y):
        """lleva la pieza i para que su centro quede en (x, y) si no hubiera imán"""
        o = O(i)
        e.drag(o['x'], o['y'], x, y)
        return O(i)

    # ---- a la pared
    load([ob('a', 'sofa', 400, 350, 82.5, 82.5)])
    o = arrastra('a', FACE + 41.25 + 12, 300)
    ok('arrastrar cerca de la pared lo deja pegado a su cara', near(o['x'] - o['w'] / 2, FACE), (o['x'] - o['w'] / 2, FACE))
    o = arrastra('a', FACE + 41.25 + 9, FACE + 41.25 + 11)
    ok('y en la esquina queda pegado a las dos paredes', near(o['x'] - 41.25, FACE) and near(o['y'] - 41.25, FACE), (o['x'], o['y']))
    o = arrastra('a', 400, 350)
    ok('lejos de todo se mueve de 5 en 5, como siempre', o['x'] % 5 == 0 and o['y'] % 5 == 0, (o['x'], o['y']))

    # ---- junto a otro mueble
    load([ob('a', 'mesa', 300, 300, 66, 66), ob('b', 'mesa', 500, 300, 66, 66)])
    pg.evaluate("window.__plano.imanSet(true)")
    a = O('a')
    b0 = O('b')
    ax, ay = e.c(b0['x'], b0['y'])
    pg.mouse.move(ax, ay); pg.mouse.down()
    tx, ty = e.c(333 + 6 + 33, 300)
    for i in range(1, 9):
        pg.mouse.move(ax + (tx - ax) * i / 8, ay + (ty - ay) * i / 8)
    pg.wait_for_timeout(120)
    n = pg.evaluate("document.querySelectorAll('[data-pim]').length")
    ok('mientras se arrastra se ven las guías y lo que queda tocando', n >= 1, n)
    pg.mouse.up(); pg.wait_for_timeout(120)
    ok('al soltar se quitan', pg.evaluate("document.querySelectorAll('[data-pim]').length") == 0)
    b = O('b')
    ok('queda junto al otro, sin hueco ni encimado', near(b['x'] - 33, a['x'] + 33) and near(b['y'], a['y']), (b['x'], b['y']))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(200)
    ok('un arrastre es un solo «Atrás»', near(O('b')['x'], 500) and near(O('b')['y'], 300), O('b'))

    # ---- las paredes hacen de tope
    load([ob('a', 'sofa', 400, 350, 160, 80)])
    o = arrastra('a', FACE + 80 - 30, 300)
    ok('empujado contra la pared, se queda en su cara (no se mete)', near(o['x'] - 80, FACE), o['x'] - 80)

    # ---- encimado
    load([ob('a', 'mesa', 300, 300, 66, 66), ob('b', 'mesa', 500, 300, 66, 66)])
    a = e.c(500, 300); t = e.c(330, 300)
    pg.mouse.move(*a); pg.mouse.down()
    for i in range(1, 9):
        pg.mouse.move(a[0] + (t[0] - a[0]) * i / 8, a[1] + (t[1] - a[1]) * i / 8)
    pg.wait_for_timeout(120)
    n = pg.evaluate("document.querySelectorAll('[data-pim=enc]').length")
    pg.mouse.up(); pg.wait_for_timeout(120)
    ok('si se encima con otro, se marca en rojo mientras se arrastra', n == 1, n)

    # ---- lo que pide libre
    load([ob('a', 'inod', 400, 350, 44, 77)])
    req = FACE + (.38 - .2) * PPM + 22
    o = arrastra('a', req - 4, 150)
    ok('el inodoro se detiene a 38 cm de su centro a la pared de al lado', near(o['x'], req, .3), (o['x'], req))
    ok('y de atrás queda pegado', near(o['y'] - 38.5, FACE), (o['y'], FACE))
    o = arrastra('a', FACE + 22 + 1, 300)
    ok('si se quiere, también se pega del todo', near(o['x'] - 22, FACE), o['x'])

    load([ob('a', 'ref', 400, 350, 82.5, 82.5)])
    o = arrastra('a', FACE + 41.25 + 12, FACE + 41.25 + 14)
    ok('el refri deja lo que pide: 2 cm al lado y 5 cm atrás', near(o['x'] - 41.25, FACE + 2.2, .3) and near(o['y'] - 41.25, FACE + 5.5, .3), (o['x'], o['y']))

    # ---- arriba / abajo: el aéreo se alinea con el de abajo
    load([ob('a', 'gab', 300, 300, 110, 66), ob('b', 'gab', 500, 450, 110, 38, az=1.5, ht=.7)])
    o = arrastra('b', 305, 290)
    ok('un aéreo se alinea sobre el gabinete de abajo (no se empujan)', near(o['x'], 300) and near(o['y'], 267 + 19), (o['x'], o['y']))

    # ---- puertas
    door = {'id': 'd1', 'w': 'w1', 'off': 200, 'len': 99, 'k': 'd'}
    load([ob('a', 'sofa', 560, 350, 82.5, 82.5)], [door])
    edge = 100 + 200 + 99
    o = arrastra('a', edge + 41.25 - 8, FACE + 41.25 + 4)
    ok('junto a una puerta se detiene en su borde', near(o['x'] - 41.25, edge) and near(o['y'] - 41.25, FACE), (o['x'] - 41.25, edge, o['y']))

    # ---- al poner
    load([])
    pg.evaluate("window.__plano.objAdd('sofa',400,300)")
    pg.wait_for_timeout(200)
    ancho = e.S()['objs'][-1]['w']
    load([])
    pg.evaluate("window.__plano.objAdd('sofa',%f,%f)" % (FACE + ancho / 2 + 14, 300))
    pg.wait_for_timeout(200)
    o = e.S()['objs'][-1]
    ok('al poner cerca de la pared queda pegado', near(o['x'] - o['w'] / 2, FACE), (o['x'] - o['w'] / 2, FACE))
    ins = pg.locator('#insp button', has_text='Imán')
    ok('la tarjeta del mueble trae el botón «Imán»', ins.count() == 1, ins.count())

    # ---- apagado y en diagonal
    ins.first.dispatch_event('click'); pg.wait_for_timeout(200)
    ok('el botón lo apaga', pg.evaluate("window.__plano.imanOn()") is False)
    load([ob('a', 'ref', 400, 350, 82.5, 82.5)])
    o = arrastra('a', FACE + 41.25 + 12, 300)
    ok('apagado, se mueve de 5 en 5', o['x'] % 5 == 0 and o['y'] % 5 == 0, (o['x'], o['y']))
    pg.evaluate("window.__plano.imanSet(true)")
    load([ob('a', 'ref', 400, 350, 82.5, 82.5, rot=45)])
    o = arrastra('a', FACE + 70, 300)
    ok('girado en diagonal se mueve como siempre', o['x'] % 5 == 0 and o['y'] % 5 == 0, (o['x'], o['y']))

    ok('sin errores de JS', not e.errs, e.errs)
    e.b.close()

print('PASS=%d FAIL=%d' % (R.count(True), R.count(False)))
