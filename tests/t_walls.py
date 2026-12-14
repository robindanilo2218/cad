import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open()
    pg = e.pg
    S = e.S()
    N = S['nodes']
    print('nodes', {k:(round(v['x']),round(v['y'])) for k,v in N.items()})
    print('walls', [(w['id'],w['a'],w['b']) for w in S['walls']])
    print('wins', [(w['id'],w['w'],round(w['off']),round(w['len'])) for w in S['wins']])
    print('ppm', S['ppm'])
    # pick the right-outer wall: find wall with max x on both ends
    def wall_info(w):
        a=N[w['a']]; b=N[w['b']]; return a,b
    # right wall: both x ~ max
    mx = max(n['x'] for n in N.values())
    rw = [w for w in S['walls'] if abs(N[w['a']]['x']-mx)<3 and abs(N[w['b']]['x']-mx)<3]
    print('right walls', rw)
    w = rw[0]; a,b = wall_info(w)
    midx, midy = (a['x']+b['x'])/2, (a['y']+b['y'])/2
    # select the wall by tap on mid (ensure not on a window)
    wins_on = [v for v in S['wins'] if v['w']==w['id']]
    print('wins on this wall', wins_on)
    e.tap(midx, midy)
    st = e.st(); print('sel after tap', st['sel'])
    ok('wall or win selected', st['sel'] is not None, st['sel'])
    pg.screenshot(path='shots/t_walls_a.png')
    print('insp html:', pg.inner_html('#insp')[:400])
    print('errs', e.errs)
    e.close()
