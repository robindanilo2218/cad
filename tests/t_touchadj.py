import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    cdp = e.ctx.new_cdp_session(pg)
    def touch(t, pts):
        cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def ttap(x,y):
        touch('touchStart',[(x,y)]); pg.wait_for_timeout(30); touch('touchEnd',[]); pg.wait_for_timeout(120)
    def tdrag(x0,y0,x1,y1,steps=8):
        touch('touchStart',[(x0,y0)])
        for i in range(1,steps+1):
            touch('touchMove',[(x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps)]); pg.wait_for_timeout(10)
        touch('touchEnd',[]); pg.wait_for_timeout(120)
    S=e.S(); a=S['syms'][0]; b=S['syms'][3]
    cx,cy=e.c(a['x'],a['y']); ttap(cx,cy)
    ok('touch select a', e.st()['sel'] and e.st()['sel']['id']==a['id'], e.st()['sel'])
    pg.tap('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(150)
    pg.tap('#insp .adj .bt:has-text("Misma fila")'); pg.wait_for_timeout(120)
    ok('touch align bar', pg.locator('#insp .alt').count()==1)
    bx,by=e.c(b['x'],b['y'])
    ttap(bx,by)
    sa=[s for s in e.S()['syms'] if s['id']==a['id']][0]
    ok('touch align same row', sa['y']==b['y'], (sa['y'],b['y']))
    # arrastrar con el panel de alinear activo mueve el plano, no alinea
    pg.tap('#insp .adj .bt:has-text("Misma columna")'); pg.wait_for_timeout(120)
    v0=e.st()['view']
    tdrag(200,300,150,260)
    v1=e.st()['view']
    ok('drag in align mode pans view', abs(v1['cx']-v0['cx'])>5, (v0['cx'],v1['cx']))
    ok('still aligning after pan', pg.locator('#insp .alt').count()==1)
    pg.tap('#insp .bt:has-text("Cancelar")'); pg.wait_for_timeout(120)
    ok('cancel button works', pg.locator('#insp .alt').count()==0 and e.st()['sel'] is not None)
    # mover escribiendo con teclado de celular: escribir y tocar flecha
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','20')
    x0=[s for s in e.S()['syms'] if s['id']==a['id']][0]['x']
    pg.tap('#insp .adj [data-d="r"]'); pg.wait_for_timeout(150)
    x1=[s for s in e.S()['syms'] if s['id']==a['id']][0]['x']
    ok('touch nudge right 20cm = 15u', abs((x1-x0)-15)<.11, (x0,x1))
    # girar con toque
    pg.tap('#insp .adj .bt:has-text("↻ 90°")'); pg.wait_for_timeout(120)
    ok('touch rotate 90', [s for s in e.S()['syms'] if s['id']==a['id']][0].get('rot')==90)
    # piece undo con toque deshace el giro
    pg.tap('#insp .hb [aria-label^="Atrás"]'); pg.wait_for_timeout(120)
    ok('touch piece back undoes rotation', 'rot' not in [s for s in e.S()['syms'] if s['id']==a['id']][0])
    print('errs', e.errs)
    e.close()
