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
    S = e.S(); t = [s for s in S['syms'] if s['t']=='t120'][0]
    cx, cy = e.c(t['x'], t['y']); print('T1 client', cx, cy, 'view', e.st()['view'])
    ttap(cx, cy)
    ok('touch tap selects', e.st()['sel'] and e.st()['sel']['id']==t['id'], e.st()['sel'])
    ok('inspector visible on phone', pg.is_visible('#insp'))
    tdrag(cx, cy, cx+40, cy+30)
    t2 = [s for s in e.S()['syms'] if s['id']==t['id']][0]
    ok('touch drag moves symbol', abs((t2['x']-t['x'])-34)<12 and abs((t2['y']-t['y'])-25.5)<12, (t2['x']-t['x'], t2['y']-t['y']))
    # pan on empty: from (200,500) drag by (-60,0)
    v0 = e.st()['view']
    # zoom in first so panning has room
    pg.click('#zIn'); pg.wait_for_timeout(100)
    v1 = e.st()['view']; ok('zoom in button', v1['k']>v0['k'], (v0['k'], v1['k']))
    # find an empty spot: tap on near (center of stage) might hit something; just do pan from bottom-left area
    r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    sx, sy = r[0]+30, r[1]+r[3]-60
    before = e.st()['view']
    tdrag(sx, sy, sx+40, sy-30)
    after = e.st()['view']
    ok('one-finger drag pans', abs(after['cx']-before['cx'])>5, (before['cx'], after['cx']))
    # pinch: two touches moving apart
    mx, my = r[0]+r[2]/2, r[1]+r[3]/2
    k0 = e.st()['view']['k']
    touch('touchStart',[(mx-40,my),(mx+40,my)])
    for i in range(1,9):
        d = 40+i*12
        touch('touchMove',[(mx-d,my),(mx+d,my)]); pg.wait_for_timeout(10)
    touch('touchEnd',[]); pg.wait_for_timeout(100)
    k1 = e.st()['view']['k']
    ok('pinch zooms in', k1>k0*1.5, (k0,k1))
    ok('pinch did not change selection or objects', len(e.S()['syms'])==18)
    # pinch out
    touch('touchStart',[(mx-130,my),(mx+130,my)])
    for i in range(1,9):
        d = 130-i*12
        touch('touchMove',[(mx-d,my),(mx+d,my)]); pg.wait_for_timeout(10)
    touch('touchEnd',[]); pg.wait_for_timeout(100)
    k2 = e.st()['view']['k']
    ok('pinch zooms out', k2<k1*0.7, (k1,k2))
    # fit
    pg.click('#zFit'); pg.wait_for_timeout(100)
    # toolbar swipe
    sc0 = pg.evaluate("document.getElementById('tools').scrollLeft")
    tb = pg.evaluate("(()=>{const r=document.getElementById('tools').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
    tdrag(tb[0]+300, tb[1]+30, tb[0]+60, tb[1]+30)
    sc1 = pg.evaluate("document.getElementById('tools').scrollLeft")
    ok('toolbar scrolls by swipe', sc1>sc0+50, (sc0, sc1))
    e.shot('t_touch_a')
    print('errs', e.errs)
    e.close()
