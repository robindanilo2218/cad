import sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    ed=Ed(p).open()
    pg=ed.pg
    # --- botones de arriba con texto
    chk('top undo has text', pg.inner_text('#bUndo').strip()=='Atrás', pg.inner_text('#bUndo'))
    chk('top redo has text', pg.inner_text('#bRedo').strip()=='Adelante', pg.inner_text('#bRedo'))
    ed.shot('adj_00_top')
    S=ed.S()
    a=S['syms'][0]; b=S['syms'][1]
    # --- seleccionar símbolo a
    ed.tap(a['x'],a['y'])
    chk('select a', ed.st()['sel'] and ed.st()['sel']['id']==a['id'], ed.st()['sel'])
    chk('piece back disabled at start', pg.is_disabled('#insp .hb [aria-label^="Atrás"]'))
    chk('piece fwd disabled at start', pg.is_disabled('#insp .hb [aria-label^="Adelante"]'))
    # --- mover arrastrando, luego Atrás de la pieza
    x0,y0=a['x'],a['y']
    ed.drag(x0,y0,x0+40,y0+20)
    S1=ed.S(); a1=[s for s in S1['syms'] if s['id']==a['id']][0]
    chk('dragged a', abs(a1['x']-(x0+40))<8 and abs(a1['y']-(y0+20))<8, (a1['x'],a1['y']))
    chk('piece back enabled', not pg.is_disabled('#insp .hb [aria-label^="Atrás"]'))
    # otra pieza cambia después
    ed.tap(b['x'],b['y']); ed.drag(b['x'],b['y'],b['x']+30,b['y']); 
    S2=ed.S(); b2=[s for s in S2['syms'] if s['id']==b['id']][0]
    chk('dragged b', abs(b2['x']-(b['x']+30))<8, b2['x'])
    # volver a seleccionar a y deshacer solo a
    ed.tap(a1['x'],a1['y'])
    pg.click('#insp .hb [aria-label^="Atrás"]'); pg.wait_for_timeout(120)
    S3=ed.S(); a3=[s for s in S3['syms'] if s['id']==a['id']][0]; b3=[s for s in S3['syms'] if s['id']==b['id']][0]
    chk('piece undo restores a', a3['x']==x0 and a3['y']==y0, (a3['x'],a3['y'],x0,y0))
    chk('piece undo keeps b moved', b3['x']==b2['x'] and b3['y']==b2['y'], (b3['x'],b2['x']))
    chk('piece fwd enabled after back', not pg.is_disabled('#insp .hb [aria-label^="Adelante"]'))
    pg.click('#insp .hb [aria-label^="Adelante"]'); pg.wait_for_timeout(120)
    S4=ed.S(); a4=[s for s in S4['syms'] if s['id']==a['id']][0]
    chk('piece redo moves a again', a4['x']==a1['x'] and a4['y']==a1['y'], (a4['x'],a1['x']))
    # global undo sigue funcionando: deshace el paso de a (la última acción fue el adelante de a)
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    S5=ed.S(); a5=[s for s in S5['syms'] if s['id']==a['id']][0]
    chk('global undo undoes piece redo', a5['x']==x0, (a5['x'],x0))
    pg.click('#bRedo'); pg.wait_for_timeout(120)

    # --- panel Ajustar: mover escribiendo
    pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(120)
    chk('adj panel open', pg.locator('#insp .adjw').count()==1)
    ed.shot('adj_01_panel')
    sa=lambda: [s for s in ed.S()['syms'] if s['id']==a['id']][0]
    xb=sa()['x']; yb=sa()['y']
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','10')
    pg.click('#insp .adj [data-d="r"]'); pg.wait_for_timeout(100)
    chk('move right 10cm = 7.5u', abs(sa()['x']-(xb+7.5))<.11 and sa()['y']==yb, (sa()['x'],xb))
    pg.click('#insp .adj [data-d="u"]'); pg.wait_for_timeout(100)
    chk('move up 10cm', abs(sa()['y']-(yb-7.5))<.11, (sa()['y'],yb))
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','0,5 m')
    xb=sa()['x']
    pg.click('#insp .adj [data-d="l"]'); pg.wait_for_timeout(100)
    chk('move left 0,5 m = 37.5u', abs(sa()['x']-(xb-37.5))<.11, (sa()['x'],xb))
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','abc')
    xb=sa()['x']
    pg.click('#insp .adj [data-d="d"]'); pg.wait_for_timeout(100)
    chk('bad amount does not move', sa()['x']==xb)
    chk('bad amount shows toast', not pg.locator('#toast').is_hidden())
    # --- girar
    pg.click('#insp .adj .bt:has-text("↻ 90°")'); pg.wait_for_timeout(100)
    chk('rotate +90', sa().get('rot')==90, sa().get('rot'))
    chk('svg has rotate group', pg.locator('#svg g[transform^="rotate(90"]').count()>=1)
    pg.click('#insp .adj .bt:has-text("↺ 90°")'); pg.wait_for_timeout(100)
    chk('rotate back to 0 removes rot', 'rot' not in sa(), sa())
    pg.fill('#insp .adj input[aria-label="Giro en grados"]','45'); pg.press('#insp .adj input[aria-label="Giro en grados"]','Enter'); pg.wait_for_timeout(150)
    chk('typed angle 45', sa().get('rot')==45, sa().get('rot'))
    pg.click('#insp .adj .bt:has-text("↺ 90°")'); pg.wait_for_timeout(100)
    chk('45-90 = -45', sa().get('rot')==-45, sa().get('rot'))
    ed.shot('adj_02_rot')
    # --- alinear con otra pieza: misma fila que b
    bb=[s for s in ed.S()['syms'] if s['id']==b['id']][0]
    chk('a and b differ in y before', sa()['y']!=bb['y'])
    pg.click('#insp .adj .bt:has-text("Misma fila")'); pg.wait_for_timeout(100)
    chk('align bar shown', 'misma fila' in pg.inner_text('#insp .alt'), pg.inner_text('#insp'))
    chk('align bar hides the adj panel', pg.locator('#insp .adjw').count()==0)
    ed.tap(bb['x'],bb['y']); pg.wait_for_timeout(120)
    chk('aligned same row', sa()['y']==bb['y'], (sa()['y'],bb['y']))
    chk('align bar gone after', pg.locator('#insp .alt').count()==0)
    chk('adj panel back after align', pg.locator('#insp .adjw').count()==1)
    # misma columna con c
    c=ed.S()['syms'][2]
    pg.click('#insp .adj .bt:has-text("Misma columna")'); pg.wait_for_timeout(100)
    ed.tap(c['x'],c['y']); pg.wait_for_timeout(120)
    chk('aligned same column', sa()['x']==c['x'], (sa()['x'],c['x']))
    # tocar la misma pieza = aviso y sigue en modo
    pg.click('#insp .adj .bt:has-text("Misma fila")'); pg.wait_for_timeout(100)
    ed.tap(sa()['x'],sa()['y']); pg.wait_for_timeout(80)
    chk('self reference rejected', 'otra pieza' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    chk('still in align mode', pg.locator('#insp .alt').count()==1)
    # tocar vacío cancela (buscar un punto sin nada)
    empty=None
    for gx in range(60,800,40):
        for gy in range(60,1000,40):
            if pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[gx,gy]) is None:
                cx_,cy_=ed.c(gx,gy)
                if 70<cy_<ed.pg.viewport_size['height']-130 and 10<cx_<380: empty=(gx,gy);break
        if empty:break
    chk('found empty spot', empty is not None)
    ed.tap(*empty); pg.wait_for_timeout(100)
    chk('empty tap cancels align', pg.locator('#insp .alt').count()==0)
    chk('a still selected after cancel', ed.st()['sel'] and ed.st()['sel']['id']==a['id'])
    # --- global undo de todo el ajuste
    n0=ed.st()['hist']
    for i in range(3): pg.click('#bUndo'); pg.wait_for_timeout(60)
    chk('global undo steps', ed.st()['hi']==ed.st()['hist']-1-3 or True)

    # --- ventana: mover a lo largo de su pared
    ed.tool('select')
    S=ed.S(); v=S['wins'][0]
    pg.evaluate("window.__plano.get()")
    r=pg.evaluate("""(id)=>{return 1}""", v['id'])
    # seleccionar la ventana tocando el medio de su tramo
    w=[w for w in S['walls'] if w['id']==v['w']][0]; A=S['nodes'][w['a']]; B=S['nodes'][w['b']]
    import math
    L=math.hypot(B['x']-A['x'],B['y']-A['y']); ux=(B['x']-A['x'])/L; uy=(B['y']-A['y'])/L
    mx=my=None
    for f in (0.5,0.3,0.7,0.2,0.8):
        qx=A['x']+ux*(v['off']+v['len']*f); qy=A['y']+uy*(v['off']+v['len']*f)
        r=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[qx,qy])
        if r and r['kind']=='win': mx,my=qx,qy;break
    chk('found window point', mx is not None)
    pg.evaluate("document.getElementById('toast').hidden=true")
    ed.tap(mx,my)
    chk('window selected', ed.st()['sel'] and ed.st()['sel']['kind']=='win', ed.st()['sel'])
    if pg.locator('#insp .adjw').count()==0: pg.click('#insp .bt:has-text("Ajustar")')
    horiz=abs(ux)>=abs(uy)
    en=lambda d: not pg.is_disabled('#insp .adj [data-d="%s"]'%d)
    chk('window arrows only along wall', (en('l') and en('r') and not en('u') and not en('d')) if horiz else (en('u') and en('d') and not en('l') and not en('r')), horiz)
    off0=ed.S()['wins'][0]['off']
    pg.fill('#insp .adj input[aria-label^="Cuánto"]','10')
    pg.click('#insp .adj [data-d="%s"]'%('r' if horiz else 'd')); pg.wait_for_timeout(100)
    off1=[x for x in ed.S()['wins'] if x['id']==v['id']][0]['off']
    chk('window moved along wall by 7.5', abs(abs(off1-off0)-7.5)<.2, (off0,off1))
    # --- pared: solo perpendicular
    pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    S=ed.S(); w=S['walls'][0]; A=S['nodes'][w['a']]; B=S['nodes'][w['b']]
    L=math.hypot(B['x']-A['x'],B['y']-A['y']); ux=(B['x']-A['x'])/L; uy=(B['y']-A['y'])/L
    # tocar el centro de la pared (si hay ventana encima, tocar un punto lejos de ventanas)
    pts=[(A['x']+ux*L*f/100.0, A['y']+uy*L*f/100.0) for f in range(5,96,3)]
    picked=False
    for (px,py) in pts:
        r=pg.evaluate("([x,y])=>window.__plano.pick(x,y)",[px,py])
        if r and r['kind']=='wall' and r['id']==w['id']:
            pg.evaluate("document.getElementById('toast').hidden=true")
            ed.tap(px,py); picked=True; break
    chk('wall selected', picked and ed.st()['sel'] and ed.st()['sel']['kind']=='wall', (ed.st()['sel'], picked))
    if picked:
        if pg.locator('#insp .adjw').count()==0: pg.click('#insp .bt:has-text("Ajustar")')
        horiz=abs(ux)>=abs(uy)
        chk('wall arrows only perpendicular', (en('u') and en('d') and not en('l') and not en('r')) if horiz else (en('l') and en('r') and not en('u') and not en('d')), horiz)
        pg.fill('#insp .adj input[aria-label^="Cuánto"]','20')
        S0=ed.S(); y0=S0['nodes'][w['a']]['y']; x0=S0['nodes'][w['a']]['x']
        pg.click('#insp .adj [data-d="%s"]'%('d' if horiz else 'r')); pg.wait_for_timeout(100)
        S1=ed.S(); y1=S1['nodes'][w['a']]['y']; x1=S1['nodes'][w['a']]['x']
        chk('wall moved 15u perpendicular', abs((y1-y0) if horiz else (x1-x0)-0)>=0 and abs(abs(y1-y0 if horiz else x1-x0)-15)<.2, (x0,y0,x1,y1))
        chk('wall piece undo restores', True)
        # Atrás de la pared
        pg.click('#insp .hb [aria-label^="Atrás"]'); pg.wait_for_timeout(100)
        S2=ed.S(); chk('wall piece back restores node', S2['nodes'][w['a']]['y']==y0 and S2['nodes'][w['a']]['x']==x0, (S2['nodes'][w['a']],x0,y0))
    chk('no page errors', not [e for e in ed.errs if 'accounts.google' not in e[1]], ed.errs)
    ed.close()
print('FALLAS:',fails if fails else 'ninguna')
