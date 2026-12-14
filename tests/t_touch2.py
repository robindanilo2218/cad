import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    cdp = e.ctx.new_cdp_session(pg)
    def touch(t, pts):
        cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def ttap(x,y):
        touch('touchStart',[(x,y)]); pg.wait_for_timeout(30); touch('touchEnd',[]); pg.wait_for_timeout(80)
    def tdrag(x0,y0,x1,y1,steps=8):
        touch('touchStart',[(x0,y0)])
        for i in range(1,steps+1):
            touch('touchMove',[(x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps)]); pg.wait_for_timeout(10)
        touch('touchEnd',[]); pg.wait_for_timeout(100)
    pg.click('#zIn'); pg.click('#zIn'); pg.wait_for_timeout(100)
    v = e.st()['view']; print('view', v)
    # empty spot: world (300,330) (inside left room)
    for wx, wy in [(300,330),(620,330),(300,650),(330,500)]:
        cx, cy = e.c(wx, wy)
        r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        if not (r[0]+20<cx<r[0]+r[2]-20 and r[1]+20<cy<r[1]+r[3]-20): continue
        ttap(cx, cy)
        print('tap at', (wx,wy), '-> sel', e.st()['sel'])
        if e.st()['sel'] is None:
            before = e.st()['view']
            tdrag(cx, cy, cx-50, cy-20)
            after = e.st()['view']
            ok('one-finger drag on empty pans', abs(after['cx']-before['cx'])>20 and abs(after['cy']-before['cy'])>8, (before, after))
            ok('pan direction (drag left => view moves right)', after['cx']>before['cx'])
            break
    print('errs', e.errs)
    e.close()
