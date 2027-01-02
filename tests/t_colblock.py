"""Columnas de las paredes de block: en esquinas y cada 3 m, las mismas que cuenta la cotización de albañilería."""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1300, h=900).open(900); pg = e.pg
    base = e.S()
    def pon(nodes, walls, wins=(), **par):
        s = json.loads(json.dumps(base))
        for k in ('syms', 'txts', 'dims', 'rooms', 'objs', 'ticks', 'extras', 'pipes', 'links'): 
            if k in s: s[k] = []
        s['ppm'] = 75; s['nodes'] = nodes; s['walls'] = walls; s['wins'] = list(wins); s['par'] = dict(s['par'], ht=2.5, **par)
        pg.evaluate('s=>window.__plano.load(s)', s); pg.wait_for_timeout(250)
    def cols():
        return pg.evaluate("""[...document.querySelectorAll('#stage .wcol')].map(q=>{const a=q.getAttribute('points').split(' ').map(t=>t.split(',').map(Number));return [0,1].map(i=>Math.round(a.reduce((s,v)=>s+v[i],0)/4))})""")
    def cot(): return round([l for l in pg.evaluate("window.__plano.cotObra('alb')")['lin'] if l['k'] == 'col'][0]['q'] / 2.5, 2)
    # un cuarto de 8 × 3 m (75 por metro)
    N = {'a': {'x': 200, 'y': 300}, 'b': {'x': 800, 'y': 300}, 'c': {'x': 800, 'y': 525}, 'd': {'x': 200, 'y': 525}}
    W = lambda **m: [dict(id='w' + str(i), a=q[0], b=q[1], **({'mat': m['w' + str(i)]} if 'w' + str(i) in m else {})) for i, q in enumerate(('ab', 'bc', 'cd', 'da'))]
    pon(N, W()); c = cols()
    ok('8 × 3 m: 4 esquinas y 2 en cada pared larga', sorted(c) == sorted([[200, 300], [800, 300], [800, 525], [200, 525], [400, 300], [600, 300], [400, 525], [600, 525]]), c)
    ok('la cotización cuenta las mismas', cot() == len(c), (cot(), len(c)))
    pon(N, W(), [dict(id='v1', w='w0', off=170, len=90)]); c = cols()
    arriba = sorted(x for x, y in c if y == 300)
    ok('si cae en una ventana se corre a su orilla', len(arriba) == 4 and all(x <= 370 - 5 or x >= 460 + 5 for x in arriba) and 350 < arriba[1] < 370, arriba)
    ok('y se sigue contando', cot() == len(c), (cot(), len(c)))
    pon(N, W(w0='yeso', w1='yeso', w3='madera')); c = cols()
    ok('en tabla yeso y madera no hay', all(y == 525 for x, y in c) and len(c) == 4 and cot() == 4, c)
    pon(N, W(), col=0)
    ok('con Columnas en 0 no se dibujan', cols() == [], cols())
    # medio círculo de 4 m de radio en 12 tramos: 12.6 m, no una columna por tramo
    P = [(500 + 300 * math.cos(math.pi * i / 12), 700 - 300 * math.sin(math.pi * i / 12)) for i in range(13)]
    pon({'n%d' % i: {'x': round(x, 1), 'y': round(y, 1)} for i, (x, y) in enumerate(P)}, [dict(id='k%d' % i, a='n%d' % i, b='n%d' % (i + 1), cv={'g': 'cv1', 'a': 'n0', 'b': 'n12'}) for i in range(12)])
    c = cols(); ok('una pared curva se mide entera: 6 columnas', len(c) == 6 and cot() == 6, c)
    ok('todas sobre la curva y parejas', all(abs(math.hypot(x - 500, y - 700) - 300) < 6 for x, y in c), c)
    ok('sin errores', not e.errs, e.errs[:3])
    e.close()
print('FAIL=%d' % len(fails))
sys.exit(1 if fails else 0)
