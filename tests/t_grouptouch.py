import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
fails=[]
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
    if not cond: fails.append(name)
def msids(e):
    m=e.st()['ms']
    return sorted(i['kind']+':'+i['id'] for i in (m['items'] if m else []))
def sym(e,id): return next(o for o in e.S()['syms'] if o['id']==id)
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    cdp = e.ctx.new_cdp_session(pg)
    def touch(t, pts):
        cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def ttap(x,y):
        touch('touchStart',[(x,y)]); pg.wait_for_timeout(30); touch('touchEnd',[]); pg.wait_for_timeout(120)
    def tdrag(x0,y0,x1,y1,steps=10):
        touch('touchStart',[(x0,y0)])
        for i in range(1,steps+1):
            touch('touchMove',[(x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps)]); pg.wait_for_timeout(12)
        touch('touchEnd',[]); pg.wait_for_timeout(150)
    # herramienta Varias con toque
    pg.tap('#tools [data-tool="multi"]'); pg.wait_for_timeout(120)
    ok('touch: Varias active', e.st()['tool']=='multi')
    a=e.c(238.4,566.5); b=e.c(238.4,598.3); c3=e.c(198.3,598.3)
    ttap(*a); ttap(*b)
    ok('touch taps add two symbols', msids(e)==['sym:s36','sym:s38'], msids(e))
    ttap(*a)
    ok('touch tap again removes', msids(e)==['sym:s38'], msids(e))
    # recuadro con un dedo en vacío: elige, no mueve la vista
    pg.tap('#insp .bt:has-text("Listo")'); pg.wait_for_timeout(100)
    pg.tap('#tools [data-tool="multi"]'); pg.wait_for_timeout(100)
    v0=e.st()['view']
    p0=e.c(150,548); p1=e.c(262,680)
    tdrag(p0[0],p0[1],p1[0],p1[1])
    ids=msids(e)
    ok('touch marquee picks three symbols', all(k in ids for k in ['sym:s36','sym:s37','sym:s38']), ids)
    v1=e.st()['view']
    ok('marquee does not pan the view', abs(v1['cx']-v0['cx'])<.5 and abs(v1['cy']-v0['cy'])<.5, (v0,v1))
    # arrastrar una elegida las mueve todas
    before={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    tdrag(a[0],a[1],a[0]+30,a[1]+20)
    after={i:(sym(e,i)['x'],sym(e,i)['y']) for i in ['s36','s37','s38']}
    ds=[(after[i][0]-before[i][0],after[i][1]-before[i][1]) for i in before]
    ok('touch drag moves all selected equally', all(abs(d[0]-ds[0][0])<.01 and abs(d[1]-ds[0][1])<.01 for d in ds) and abs(ds[0][0])>5, ds)
    # dos dedos mueven/zoom la vista aun en Varias
    cx0=e.st()['view']['k']
    touch('touchStart',[(150,500),(250,500)])
    for i in range(1,9):
        touch('touchMove',[(150-i*6,500),(250+i*6,500)]); pg.wait_for_timeout(12)
    touch('touchEnd',[]); pg.wait_for_timeout(150)
    ok('two-finger pinch zooms in Varias', e.st()['view']['k']>cx0*1.1, (cx0,e.st()['view']['k']))
    ok('selection survives pinch', len(msids(e))>=3, msids(e))
    # Agrupar y tocar un miembro en Mover
    pg.tap('#insp .bt:has-text("Agrupar")'); pg.wait_for_timeout(120)
    pg.tap('#insp .bt:has-text("Listo")'); pg.wait_for_timeout(120)
    pg.tap('#zFit'); pg.wait_for_timeout(250)
    t=e.c(sym(e,'s37')['x'],sym(e,'s37')['y'])
    print('target',t,e.st()['view'])
    ttap(*t)
    m=e.st()['ms']
    ok('touch tap on grouped piece selects group', m and len(m['items'])>=3 and m['g'], m)
    ttap(*t)
    ok('touch second tap edits it alone', e.st()['sel'] and e.st()['sel']['id']=='s37' and e.st()['ms'] is None, (e.st()['sel'],e.st()['ms']))
    ttap(*e.c(600,100))
    ok('touch tap on empty clears', e.st()['sel'] is None and e.st()['ms'] is None)
    print('errs',e.errs)
    ok('no page errors', not [x for x in e.errs if 'accounts.google' not in str(x)])
    e.close()
print('FALLAS:',fails if fails else 'ninguna')
