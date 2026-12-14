import sys, json, math; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
def pick(pg,x,y): return pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[x,y])
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(900); pg = e.pg
    S=e.S(); v=[w for w in S['wins'] if w['id']=='v32'][0]; w=[x for x in S['walls'] if x['id']==v['w']][0]
    A=S['nodes'][w['a']]; B=S['nodes'][w['b']]
    L=math.hypot(B['x']-A['x'],B['y']-A['y']); ux=(B['x']-A['x'])/L; uy=(B['y']-A['y'])/L
    pt=None
    for f in (0.5,0.3,0.7):
        qx=A['x']+ux*(v['off']+v['len']*f); qy=A['y']+uy*(v['off']+v['len']*f)
        r=pick(pg,qx,qy)
        if r and r['kind']=='win' and r['id']=='v32': pt=(qx,qy);break
    ok('found window point', pt is not None)
    e.tap(*pt)
    pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(100)
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','50')
    horiz=abs(ux)>=abs(uy)
    pg.click('#insp .adj [data-d="%s"]'%('r' if horiz else 'd')); pg.wait_for_timeout(100)
    v1=[x for x in e.S()['wins'] if x['id']=='v32'][0]
    ok('window moved', abs(v1['off']-v['off'])>30, (v['off'],v1['off']))
    # acortar la pared: elegir la pared lejos de la ventana
    pg.keyboard.press('Escape')
    wp=None
    for k in range(5,96,2):
        qx=A['x']+ux*L*k/100.0; qy=A['y']+uy*L*k/100.0
        r=pick(pg,qx,qy)
        if r and r['kind']=='wall' and r['id']==w['id']: wp=(qx,qy);break
    ok('found wall point', wp is not None)
    e.tap(*wp)
    pg.fill('#insp input.num','2'); pg.press('#insp input.num','Enter'); pg.wait_for_timeout(150)
    S2=e.S(); v2=[x for x in S2['wins'] if x['id']=='v32'][0]
    ok('window clamped by shorter wall', v2['off']+v2['len']<=150.5, (v2['off'],v2['len']))
    # volver a elegir la ventana (por su punto medio actual) y pedir Atrás de la pieza
    A2=S2['nodes'][w['a']]; B2=S2['nodes'][w['b']]; L2=math.hypot(B2['x']-A2['x'],B2['y']-A2['y']); ux2=(B2['x']-A2['x'])/L2; uy2=(B2['y']-A2['y'])/L2
    pt2=None
    for f in (0.5,0.3,0.7):
        qx=A2['x']+ux2*(v2['off']+v2['len']*f); qy=A2['y']+uy2*(v2['off']+v2['len']*f)
        r=pick(pg,qx,qy)
        if r and r['kind']=='win' and r['id']=='v32': pt2=(qx,qy);break
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    pg.evaluate("document.getElementById('toast').hidden=true")
    e.tap(*pt2)
    ok('window selected again', e.st()['sel'] and e.st()['sel']['id']=='v32', e.st()['sel'])
    before=json.dumps(e.S()['wins'],sort_keys=True)
    ok('piece back enabled', not pg.is_disabled('#insp .hb [aria-label^="Atrás"]'))
    pg.click('#insp .hb [aria-label^="Atrás"]'); pg.wait_for_timeout(150)
    after=json.dumps(e.S()['wins'],sort_keys=True)
    ok('does not apply a position that no longer fits', before==after)
    ok('explains why', 'no encaja' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    # abrir una versión limpia los historiales de las piezas
    pg.evaluate("window.__plano.load(window.__plano.state())")
    ok('after load piece back disabled', pg.is_disabled('#insp .hb [aria-label^="Atrás"]') if pg.locator('#insp .hb').count() else True)
    print('errs', e.errs)
    e.close()
