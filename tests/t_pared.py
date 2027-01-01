import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra) if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

FACE = 7.5          # medio grueso de la pared dibujada (5.5 + contorno 2)
X0, X1, Y0, Y1 = 275, 575, 440, 665   # ejes de la habitación de 4 x 3 m

def near(a, b, tol=0.25): return abs(a-b) <= tol

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=360, h=740).open(800)
    pg = e.pg

    def setup(syms=(), txts=(), wins=(), extra_nodes=None, extra_walls=()):
        pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(100)
        pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(150)
        S = e.S()
        # el cuarto se corre a donde esperan las coordenadas de la prueba (ahora se pone arriba a la izquierda de la hoja)
        dx = X0 - min(n['x'] for n in S['nodes'].values()); dy = Y0 - min(n['y'] for n in S['nodes'].values())
        for q in list(S['nodes'].values()) + S.get('rooms', []): q['x'] += dx; q['y'] += dy
        for s in syms: S['syms'].append(s)
        for t in txts: S['txts'].append(t)
        for w in wins: S['wins'].append(w)
        if extra_nodes: S['nodes'].update(extra_nodes)
        for w in extra_walls: S['walls'].append(w)
        pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(S)); pg.wait_for_timeout(150)

    def sym(i): return [s for s in e.S()['syms'] if s['id']==i][0]
    def txt(i): return [s for s in e.S()['txts'] if s['id']==i][0]
    def win(i): return [s for s in e.S()['wins'] if s['id']==i][0]
    def wall(i):
        S = e.S(); w = [x for x in S['walls'] if x['id']==i][0]
        return S['nodes'][w['a']], S['nodes'][w['b']]
    def select(kind, i):
        pg.evaluate("([k,i])=>window.__plano.selone(k,i)", [kind, i]); pg.wait_for_timeout(120)
    def open_adj():
        if pg.locator('#insp .adjw').count()==0:
            pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(120)
    def press(d):
        pg.click('#insp .adj [data-w="%s"]' % d); pg.wait_for_timeout(120)
    def toast(): return pg.inner_text('#toast')
    def hist(): return e.st()['hist']

    # ---------- 1) tomas, luces, giradas ----------
    setup(syms=[
        {'id':'s1','t':'t120','x':375,'y':550,'on':1},
        {'id':'s2','t':'luz','x':475,'y':550,'on':1,'r':13},
        {'id':'s3','t':'ac','x':425,'y':500,'on':1,'rot':90},
        {'id':'s4','t':'t240','x':100,'y':550,'on':1},
    ], txts=[{'id':'t9','x':330,'y':610,'s':'Sala','sz':20,'an':'start','col':'ink','hand':1,'rot':0,'ch':1,'ul':0,'jit':0.4}])
    select('sym','s1'); open_adj()
    ok_row = pg.locator('#insp .adj:has(.lb:text-is("A pared")) [data-w]').count()
    chk('row «A pared» has 4 buttons', ok_row==4, ok_row)
    labs = pg.evaluate("Array.from(document.querySelectorAll('#insp [data-w]')).map(b=>b.getAttribute('aria-label'))")
    chk('buttons have clear aria labels', all(l and 'pared' in l for l in labs) and len(set(labs))==4, labs)
    icon = pg.evaluate("(()=>{const b=document.querySelector('#insp [data-w=\"r\"]');const s=b.querySelector('svg');const r=b.getBoundingClientRect();return {svg:!!s,paths:b.querySelectorAll('path').length,w:r.width,h:r.height,text:b.textContent.trim()}})()")
    chk('icon is an svg arrow with bar (no text)', icon['svg'] and icon['paths']==1 and icon['text']=='', icon)
    chk('button size is touch friendly', icon['w']>=34 and icon['h']>=34, icon)
    e.shot('pared_01_card')

    h0 = hist()
    press('l'); s1 = sym('s1')
    chk('left: touches left wall face', near(s1['x']-10, X0+FACE) and s1['y']==550, s1)
    chk('left: one history step', hist()==h0+1, (hist(), h0))
    press('l'); s1b = sym('s1')
    chk('left again: no move + toast', s1b['x']==s1['x'] and 'pegada' in toast() and hist()==h0+1, (s1b['x'], toast(), hist()))
    pg.click('#bUndo'); pg.wait_for_timeout(120)
    chk('undo returns to the first spot', sym('s1')['x']==375, sym('s1'))
    press('r'); s1 = sym('s1')
    chk('right: touches right wall face', near(s1['x']+10, X1-FACE), s1)
    press('u'); s1 = sym('s1')
    chk('up: touches top wall face', near(s1['y']-10, Y0+FACE), s1)
    press('d'); s1 = sym('s1')
    chk('down: touches bottom wall face', near(s1['y']+10, Y1-FACE), s1)
    e.shot('pared_02_after')

    # no se mete a la pared: nunca más cerca que la cara
    chk('never overlaps the wall', s1['y']+10 <= Y1-FACE+0.01, s1)

    select('sym','s2'); open_adj()
    press('l'); s2 = sym('s2')
    chk('light (r=13): box r+1', near(s2['x']-14, X0+FACE), s2)
    select('sym','s3'); open_adj()
    press('l'); s3 = sym('s3')
    chk('rotated 90° AC: half width is 10 not 17.5', near(s3['x']-10, X0+FACE), s3)
    press('u'); s3 = sym('s3')
    chk('rotated 90° AC: half height is 17.5', near(s3['y']-17.5, Y0+FACE), s3)

    # fuera de la habitación
    select('sym','s4'); open_adj()
    press('l'); s4 = sym('s4')
    chk('outside: nothing to the left → toast, no move', s4['x']==100 and 'No hay pared' in toast(), (s4, toast()))
    press('r'); s4 = sym('s4')
    chk('outside: right goes to the OUTER face of the left wall', near(s4['x']+10, X0-FACE), s4)

    # texto
    select('txt','t9'); open_adj()
    press('l'); t9 = txt('t9')
    chk('text: left edge touches the left wall', near(t9['x'], X0+FACE, 1.0), t9)
    press('d'); t9 = txt('t9')
    chk('text: moves down toward the bottom wall', t9['y'] > 610 and t9['y'] < Y1, t9)

    # capa de paredes oculta: no hay paredes de las que agarrarse
    select('sym','s1'); open_adj()
    pg.evaluate("window.__plano.lay().hide.wall=1")
    y_before = sym('s1')['y']
    press('u')
    chk('hidden wall layer: no wall to snap to', sym('s1')['y']==y_before and 'No hay pared' in toast(), (sym('s1'), toast()))
    pg.evaluate("window.__plano.lay().hide.wall=0")

    # ---------- 2) ventana ----------
    setup(wins=[{'id':'v1','w':'w7','off':100,'len':60}])
    select('win','v1'); open_adj()
    dis = pg.evaluate("Array.from(document.querySelectorAll('#insp [data-w]')).map(b=>[b.getAttribute('data-w'),b.disabled])")
    chk('window on a horizontal wall: up/down disabled', dict(dis)['u'] and dict(dis)['d'] and not dict(dis)['l'] and not dict(dis)['r'], dis)
    press('l'); v = win('v1')
    chk('window left: stops at the face of the crossing wall', near(v['off'], FACE), v)
    press('l'); v = win('v1')
    chk('window left again: toast', near(v['off'], FACE) and 'extremo' in toast(), (v, toast()))
    press('r'); v = win('v1')
    chk('window right: stops at the other crossing wall', near(v['off']+v['len'], 300-FACE), v)

    # ---------- 3) una pared suelta ----------
    setup(extra_nodes={'n20':{'x':375,'y':490},'n21':{'x':375,'y':615}}, extra_walls=[{'id':'w20','a':'n20','b':'n21'}])
    select('wall','w20'); open_adj()
    dis = pg.evaluate("Array.from(document.querySelectorAll('#insp [data-w]')).map(b=>[b.getAttribute('data-w'),b.disabled])")
    chk('vertical wall: up/down disabled', dict(dis)['u'] and dict(dis)['d'] and not dict(dis)['l'] and not dict(dis)['r'], dis)
    press('l'); a, b = wall('w20')
    chk('wall left: touches the left wall (2 faces)', near(a['x'], X0+2*FACE) and near(b['x'], X0+2*FACE), (a, b))
    press('r'); a, b = wall('w20')
    chk('wall right: touches the right wall', near(a['x'], X1-2*FACE) and near(b['x'], X1-2*FACE) and a['y']==490 and b['y']==615, (a, b))
    chk('the room walls were not moved', wall('w10')[0]['x']==X0 and wall('w8')[0]['x']==X1, (wall('w10'), wall('w8')))

    # ---------- 4) varias piezas ----------
    setup(syms=[
        {'id':'s1','t':'t120','x':350,'y':520,'on':1},
        {'id':'s2','t':'luz','x':480,'y':560,'on':1,'r':13},
    ])
    pg.evaluate("window.__plano.selmulti([{kind:'sym',id:'s1'},{kind:'sym',id:'s2'}])"); pg.wait_for_timeout(150)
    open_adj()
    chk('multi card has the «A pared» row', pg.locator('#insp .adj:has(.lb:text-is("A pared")) [data-w]').count()==4)
    e.shot('pared_03_multi')
    press('l'); s1 = sym('s1'); s2 = sym('s2')
    chk('multi left: first piece touches the wall', near(s1['x']-10, X0+FACE), s1)
    chk('multi left: spacing kept (130)', near(s2['x']-s1['x'], 130, 0.11) and s2['y']==560 and s1['y']==520, (s1, s2))
    press('r'); s1 = sym('s1'); s2 = sym('s2')
    chk('multi right: last piece touches the right wall', near(s2['x']+14, X1-FACE) and near(s2['x']-s1['x'], 130, 0.11), (s1, s2))
    press('u'); s1 = sym('s1'); s2 = sym('s2')
    chk('multi up: higher piece touches top wall', near(s1['y']-10, Y0+FACE) and near(s2['y']-s1['y'], 40, 0.11), (s1, s2))
    press('u')
    chk('multi: second press says already attached', 'pegadas' in toast(), toast())

    # ---------- 5) la tarjeta cabe en pantallas chicas ----------
    for (w, hgt) in [(360, 640), (390, 664), (412, 780)]:
        e.pg.set_viewport_size({'width': w, 'height': hgt}); pg.wait_for_timeout(200)
        setup(syms=[{'id':'s1','t':'t120','x':375,'y':550,'on':1}])
        select('sym','s1'); open_adj()
        r = pg.evaluate("""(()=>{const c=document.getElementById('insp').getBoundingClientRect();
          const bs=[...document.querySelectorAll('#insp .adj')].map(r=>{const q=r.getBoundingClientRect();return [q.left,q.right,q.top,q.bottom]});
          const wb=[...document.querySelectorAll('#insp [data-w]')].map(b=>{const q=b.getBoundingClientRect();return [q.left,q.right,q.top,q.bottom]});
          return {card:[c.left,c.right,c.top,c.bottom],rows:bs,wb:wb,vw:innerWidth,vh:innerHeight}})()""")
        c = r['card']
        inside = all(q[0] >= c[0]-1 and q[1] <= c[1]+1 for q in r['wb'])
        chk('card %dx%d: wall buttons inside the card' % (w, hgt), inside, r)
        chk('card %dx%d: card top below 35%% of the screen' % (w, hgt), c[2] > hgt*0.35, c)
        e.shot('pared_card_%d' % w)

    chk('no console errors', not e.errs, e.errs[:3])
    e.close()

print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
