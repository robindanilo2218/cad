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
        touch('touchStart',[(x,y)]); pg.wait_for_timeout(30); touch('touchEnd',[]); pg.wait_for_timeout(100)
    def tdrag(x0,y0,x1,y1,steps=8,gap=10):
        touch('touchStart',[(x0,y0)])
        for i in range(1,steps+1):
            touch('touchMove',[(x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps)]); pg.wait_for_timeout(gap)
        touch('touchEnd',[]); pg.wait_for_timeout(100)
    def find_empty():
        r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        for y in range(140, 1200, 30):
            for x in range(130, 1300, 30):
                cx_, cy_ = e.c(x, y)
                if not (r[0]+30<cx_<r[0]+r[2]-30 and r[1]+90<cy_<r[1]+r[3]-190): continue
                pts = [(x+dx, y+dy) for dx in (-24,0,24) for dy in (-24,0,24)]
                if all(pg.evaluate("(a)=>!window.__plano.pick(a[0],a[1],true)", list(q)) for q in pts): return cx_, cy_
        return None
    def ring(): return pg.evaluate("(document.getElementById('holdring')||{}).className||''")
    HM = pg.evaluate("window.__plano.holdms()")
    ok('hold time is ~0.4 s', 300<=HM<=500, HM)
    S0 = e.S()
    sym = [s for s in S0['syms'] if s['on']!=0 and s['t']=='t120'][0]
    def spos(sid):
        s = [q for q in e.S()['syms'] if q['id']==sid][0]; return s['x'], s['y']
    sx, sy = e.c(sym['x'], sym['y'])
    # --- A: quick tap selects at finger up
    ttap(sx, sy)
    sel = e.st()['sel']
    ok('tap on a piece selects it', sel and sel['kind']=='sym' and sel['id']==sym['id'], sel)
    # deselect by tapping an empty spot
    ex, ey = e.c(sym['x']+10, sym['y']+110)
    for dx,dy in [(10,110),(60,-90),(-80,60),(120,40)]:
        if pg.evaluate("(a)=>!window.__plano.pick(a[0],a[1],true)", [sym['x']+dx, sym['y']+dy]):
            ex, ey = e.c(sym['x']+dx, sym['y']+dy); break
    ttap(ex, ey)
    ok('tap on empty deselects', e.st()['sel'] is None, e.st()['sel'])
    # --- B: one finger drag from a piece pans and selects nothing
    v0 = e.st()['view']; h0 = e.st()['hi']
    tdrag(sx, sy, sx-70, sy-30)
    v1 = e.st()['view']
    ok('drag starting on a piece pans', abs(v1['cx']-v0['cx'])>10 or abs(v1['cy']-v0['cy'])>5, (v0, v1))
    ok('...and selects nothing', e.st()['sel'] is None, e.st()['sel'])
    ok('...and the piece did not move', spos(sym['id'])==(sym['x'], sym['y']), spos(sym['id']))
    ok('...and no history entry', e.st()['hi']==h0, (h0, e.st()['hi']))
    ok('ring hidden after panning', ring()=='' or ring()=='ok', ring())
    # --- C: hold then drag moves the piece
    pg.click('#zFit'); pg.wait_for_timeout(150)
    sx, sy = e.c(sym['x'], sym['y'])
    v0 = e.st()['view']
    touch('touchStart',[(sx,sy)]); pg.wait_for_timeout(250)
    ok('ring shows while holding', ring()=='go', ring())
    ok('not selected yet at 250 ms', e.st()['sel'] is None, e.st()['sel'])
    pg.wait_for_timeout(HM+150-250)
    sel = e.st()['sel']
    ok('selected after the hold', sel and sel['id']==sym['id'], sel)
    ok('ring pops (ok) on grab', ring()=='ok', ring())
    for i in range(1,9):
        touch('touchMove',[(sx+i*6, sy+i*4)]); pg.wait_for_timeout(12)
    touch('touchEnd',[]); pg.wait_for_timeout(120)
    nx, ny = spos(sym['id']); k = e.st()['view']['k']
    ok('held piece moved with the finger', abs((nx-sym['x'])-48/k)<=12 and abs((ny-sym['y'])-32/k)<=12, (nx-sym['x'], ny-sym['y'], 48/k, 32/k))
    ok('view did not pan while moving the piece', abs(e.st()['view']['cx']-v0['cx'])<0.5 and abs(e.st()['view']['cy']-v0['cy'])<0.5)
    ok('move committed to history', e.st()['hi']>h0, e.st()['hi'])
    # --- D: selected piece moves at once (no hold)
    cur = spos(sym['id']); sx, sy = e.c(*cur)
    tdrag(sx, sy, sx+30, sy+0)
    nx2, ny2 = spos(sym['id'])
    ok('already selected piece drags immediately', abs((nx2-cur[0])-30/k)<=10, (nx2-cur[0], 30/k))
    # --- E: moving before the timer cancels the hold (ring gone, no select)
    pg.click('#zFit'); pg.wait_for_timeout(120); ex, ey = find_empty(); ttap(ex, ey)  # deselect
    sx, sy = e.c(*spos(sym['id']))
    touch('touchStart',[(sx,sy)]); pg.wait_for_timeout(150)
    touch('touchMove',[(sx+25,sy+10)]); pg.wait_for_timeout(40)
    ok('ring removed when the finger moves', ring()=='', ring())
    pg.wait_for_timeout(HM+100)
    ok('late timer does not select after moving', e.st()['sel'] is None, e.st()['sel'])
    touch('touchEnd',[]); pg.wait_for_timeout(80)
    # --- F: second finger cancels the hold
    sx, sy = e.c(*spos(sym['id']))
    touch('touchStart',[(sx,sy)]); pg.wait_for_timeout(120)
    touch('touchStart',[(sx,sy),(sx+90,sy+60)]); pg.wait_for_timeout(HM+150)
    ok('pinch cancels the hold (nothing selected)', e.st()['sel'] is None, e.st()['sel'])
    ok('ring removed on pinch', ring()=='', ring())
    touch('touchEnd',[]); pg.wait_for_timeout(100)
    # --- G: group: hold takes the whole group
    sy2 = [s for s in e.S()['syms'] if s['id']!=sym['id'] and s['on']!=0][:1][0]
    pg.evaluate("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'sym',id:i})))", [sym['id'], sy2['id']]); pg.wait_for_timeout(100)
    pg.click('#insp button:has-text("Agrupar")'); pg.wait_for_timeout(100)
    pg.click('#zFit'); pg.wait_for_timeout(120); ex, ey = find_empty(); ttap(ex, ey); pg.wait_for_timeout(100)
    ok('group built and deselected', e.st()['ms'] is None and e.st()['sel'] is None)
    a = spos(sym['id']); b = spos(sy2['id']); sx, sy = e.c(*a)
    touch('touchStart',[(sx,sy)]); pg.wait_for_timeout(HM+130)
    msx = e.st()['ms']
    ok('hold on a group member selects the whole group', msx and len(msx['items'])==2 and msx['g'], msx)
    for i in range(1,7):
        touch('touchMove',[(sx+i*5, sy)]); pg.wait_for_timeout(12)
    touch('touchEnd',[]); pg.wait_for_timeout(120)
    a2 = spos(sym['id']); b2 = spos(sy2['id'])
    ok('both group members moved together', abs((a2[0]-a[0])-(b2[0]-b[0]))<=1 and a2[0]>a[0], (a, a2, b, b2))
    # --- H: dragging across a wall does not select it, a hold does
    pg.click('#zFit'); pg.wait_for_timeout(120); ex, ey = find_empty(); ttap(ex, ey)
    wall_pt = None
    S1 = e.S(); N = S1['nodes']
    for w in S1['walls']:
        A=N[w['a']]; B=N[w['b']]
        for t in (.35,.5,.65,.2,.8):
            x=A['x']+(B['x']-A['x'])*t; y=A['y']+(B['y']-A['y'])*t
            h = pg.evaluate("(a)=>window.__plano.pick(a[0],a[1])", [x,y])
            if h and h['kind']=='wall':
                cx_, cy_ = e.c(x,y)
                r = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
                if r[0]+20<cx_<r[0]+r[2]-20 and r[1]+20<cy_<r[1]+r[3]-120: wall_pt=(x,y,h); break
        if wall_pt: break
    ok('found a wall point', wall_pt is not None)
    if wall_pt:
        cx_, cy_ = e.c(wall_pt[0], wall_pt[1])
        tdrag(cx_, cy_, cx_+40, cy_+20)
        ok('drag across a wall selects nothing', e.st()['sel'] is None, e.st()['sel'])
        pg.click('#zFit'); pg.wait_for_timeout(120)
        cx_, cy_ = e.c(wall_pt[0], wall_pt[1])
        ttap(cx_, cy_)
        ok('tap on a wall selects it', e.st()['sel'] and e.st()['sel']['kind']=='wall', e.st()['sel'])
        ttap(ex, ey)
    # --- I: placing tool: quick drag from an existing symbol pans; tap on empty places one
    pg.click('#zFit'); pg.wait_for_timeout(150)
    e.tool('t120')
    n0 = len(e.S()['syms']); sx, sy = e.c(*spos(sym['id']))
    tdrag(sx, sy, sx-40, sy-20)
    ok('placing tool: drag from a symbol does not place or select', len(e.S()['syms'])==n0 and e.st()['sel'] is None, (n0, len(e.S()['syms']), e.st()['sel']))
    ex2, ey2 = find_empty()
    ttap(ex2, ey2)
    ok('placing tool: tap on empty places a symbol', len(e.S()['syms'])==n0+1, len(e.S()['syms']))
    sx, sy = e.c(*spos(sym['id']))
    ttap(sx, sy)
    ok('placing tool: tap on an existing symbol selects it (no new one)', len(e.S()['syms'])==n0+1 and e.st()['sel'] and e.st()['sel']['id']==sym['id'], (len(e.S()['syms']), e.st()['sel']))
    e.tool('select')
    # --- J: mouse behaviour unchanged (immediate)
    pg.click('#zFit'); pg.wait_for_timeout(150)
    ttap(*find_empty())
    sx, sy = e.c(*spos(sym['id'])); before = spos(sym['id'])
    pg.mouse.move(sx, sy); pg.mouse.down()
    for i in range(1,9): pg.mouse.move(sx+i*4, sy+i*3)
    pg.mouse.up(); pg.wait_for_timeout(100)
    after = spos(sym['id'])
    stj = e.st()
    ok('mouse drag still moves an unselected piece at once', after!=before and (((stj['sel'] or {}).get('id')==sym['id']) or (stj['ms'] and any(i['id']==sym['id'] for i in stj['ms']['items']))), (before, after, stj['sel'], stj['ms']))
    e.shot('hold_done')
    print('errs', e.errs)
    ok('no console errors', not e.errs, e.errs)
    e.close()
