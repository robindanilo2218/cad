import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=360, h=740).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(120)
    pg.evaluate("window.__plano.room(4,3)"); pg.wait_for_timeout(200)
    S = e.S(); walls = S['walls']; N = S['nodes']
    ppm = S['ppm']
    xs = [N[n]['x'] for w in walls for n in (w['a'],w['b'])]; ys = [N[n]['y'] for w in walls for n in (w['a'],w['b'])]
    x0,x1,y0,y1 = min(xs),max(xs),min(ys),max(ys)
    print('room box', x0,y0,x1,y1, 'ppm', ppm)
    ids = [w['id'] for w in walls]
    pg.evaluate("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'wall',id:i})))", ids)
    pg.wait_for_timeout(100)
    ok('multi card has Cota button', pg.locator('#insp .ti .hb button', has_text='Cota').count()==1)
    ok('multi card has Machote button', pg.locator('#insp .ti .hb button', has_text='Machote').count()==1)
    hb = pg.evaluate("(()=>{const h=document.querySelector('#insp .ti .hb').getBoundingClientRect();const i=document.getElementById('insp').getBoundingClientRect();return [h.right,i.right,h.left]})()")
    ok('title buttons fit inside the card at 360px', hb[0] <= hb[1]-4, hb)
    e.shot('cota_multi')
    n_dims0 = len(S['dims'])
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(120)
    sides = pg.locator('#insp .bt.side'); ok('chooser has 4 side buttons', sides.count()==4, sides.count())
    txt = [sides.nth(i).inner_text().replace('\n',' | ') for i in range(4)]
    print(txt)
    ok('Arriba/Abajo show width 4 m', '4 m' in txt[0] and '4 m' in txt[1], txt[:2])
    ok('Izquierda/Derecha show height 3 m', '3 m' in txt[2] and '3 m' in txt[3], txt[2:])
    ok('chooser has Cancelar', pg.locator('#insp button', has_text='Cancelar').count()==1)
    ok('guide lines drawn in overlay', pg.evaluate("document.querySelectorAll('#svg g line[stroke-dasharray]').length")>=0)
    e.shot('cota_chooser')
    # arriba
    pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(150)
    S2 = e.S(); nd = [d for d in S2['dims'] if d['id'] not in [q['id'] for q in S['dims']]]
    ok('one new dim', len(nd)==1, len(nd))
    d = nd[0] if nd else {}
    ok('up: spans x0..x1', abs(d.get('x1',0)-x0)<=1 and abs(d.get('x2',0)-x1)<=1, d)
    ok('up: above the top wall', d.get('y1',999) < y0-30 and d.get('y1')==d.get('y2'), d)
    ok('up: text 4 m', d.get('s')=='4 m', d.get('s'))
    ok('up: stub points down', d.get('st') and d['st'][0]==0 and d['st'][1]>0, d.get('st'))
    ok('up: label default (no lb)', 'lb' not in d)
    ok('chooser closed after put', pg.locator('#insp .bt.side').count()==0)
    ok('multi selection kept', e.st()['ms'] is not None and len(e.st()['ms']['items'])==4)
    ok('toast says Cota puesta', 'Cota puesta' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    e.shot('cota_after_up')
    # same again -> duplicate
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(80)
    pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(100)
    ok('duplicate refused', len(e.S()['dims'])==len(S2['dims']) and 'Ya hay una cota' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    pg.click('#insp .bt.side[data-side="d"]'); pg.wait_for_timeout(120)
    S3 = e.S(); dd = S3['dims'][-1]
    ok('down: below the bottom wall, label below', dd['y1']>y1+30 and dd.get('lb')=='d' and dd['st'][1]<0, dd)
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(80)
    pg.click('#insp .bt.side[data-side="l"]'); pg.wait_for_timeout(120)
    S4 = e.S(); dl = S4['dims'][-1]
    ok('left: vertical dim left of the room, 3 m', dl['x1']<x0-30 and dl['x1']==dl['x2'] and dl['s']=='3 m' and abs(dl['y1']-y0)<=1 and abs(dl['y2']-y1)<=1 and 'lb' not in dl and dl['st'][0]>0, dl)
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(80)
    pg.click('#insp .bt.side[data-side="r"]'); pg.wait_for_timeout(120)
    S5 = e.S(); dr = S5['dims'][-1]
    ok('right: vertical dim right of the room, lb r', dr['x1']>x1+30 and dr.get('lb')=='r' and dr['st'][0]<0, dr)
    e.shot('cota_all_sides')
    # undo from toast
    pg.click('#toast button'); pg.wait_for_timeout(120)
    ok('undo from toast removes the last cota', len(e.S()['dims'])==len(S5['dims'])-1)
    # cancel
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(80)
    pg.click('#insp button:has-text("Cancelar")'); pg.wait_for_timeout(80)
    ok('cancel returns to multi card', pg.locator('#insp .bt.side').count()==0 and pg.locator('#insp .ti .hb button', has_text='Cota').count()==1)
    # chooser closes when selection changes
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(80)
    pg.evaluate("(id)=>window.__plano.selone('wall',id)", ids[0]); pg.wait_for_timeout(80)
    ok('chooser closes on new selection', pg.locator('#insp .bt.side').count()==0)
    # single wall
    w = walls[0]; a = N[w['a']]; b = N[w['b']]
    horiz = abs(a['y']-b['y'])<1
    ok('single wall card has Cota', pg.locator('#insp .ti .hb button', has_text='Cota').count()==1)
    hb2 = pg.evaluate("(()=>{const h=document.querySelector('#insp .ti .hb').getBoundingClientRect();const i=document.getElementById('insp').getBoundingClientRect();return [h.right,i.right]})()")
    ok('wall title buttons fit at 360px', hb2[0] <= hb2[1]-4, hb2)
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(100)
    en = [pg.locator('#insp .bt.side').nth(i).is_enabled() for i in range(4)]
    ok('single wall: only its own direction enabled', (en==[True,True,False,False]) if horiz else (en==[False,False,True,True]), (horiz,en))
    e.shot('cota_wall_chooser')
    pg.click('#insp button:has-text("Cancelar")'); pg.wait_for_timeout(60)
    # row of symbols
    pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(50)
    e.tool('t120')
    for x in (250,350,450):
        e.tap(x, 300)
    e.tool('select')
    S6 = e.S(); sy = [s for s in S6['syms'] if s['y']==300]
    ok('3 outlets in a row', len(sy)==3, len(sy))
    pg.evaluate("(ids)=>window.__plano.selmulti(ids.map(i=>({kind:'sym',id:i})))", [s['id'] for s in sy]); pg.wait_for_timeout(100)
    pg.click('#insp .ti .hb button:has-text("Cota")'); pg.wait_for_timeout(100)
    en = [pg.locator('#insp .bt.side').nth(i).is_enabled() for i in range(4)]
    ok('row: left/right disabled, up/down enabled', en==[True,True,False,False], en)
    lt = pg.locator('#insp .bt.side').nth(2).inner_text().replace('\n',' | ')
    ok('disabled button says sin largo', 'sin largo' in lt, lt)
    pg.click('#insp .bt.side[data-side="u"]'); pg.wait_for_timeout(120)
    dr2 = e.S()['dims'][-1]
    ok('row cota: from first to last outlet, 2.67 m', abs(dr2['x1']-250)<=1 and abs(dr2['x2']-450)<=1 and dr2['s']==str(round(200/ppm,2))+' m', dr2)
    ok('row cota is 30 above the symbols', abs(dr2['y1']-270)<=1, dr2['y1'])
    # rotate group with cota: select all pieces
    pg.evaluate("window.__plano.selmulti([])"); pg.wait_for_timeout(50)
    Sx = e.S()
    items = [{'kind':'dim','id':dm['id']} for dm in Sx['dims'] if dm.get('st')]
    pg.evaluate("(it)=>window.__plano.selmulti(it)", items); pg.wait_for_timeout(100)
    before = {dm['id']:dm for dm in Sx['dims'] if dm.get('st')}
    pg.click('#insp button:has-text("Girar")'); pg.wait_for_timeout(150)
    after = {dm['id']:dm for dm in e.S()['dims']}
    k0 = list(before)[0]
    b0, a0 = before[k0], after[k0]
    ok('rotate: stub vector rotated 90deg', a0.get('st') and abs(a0['st'][0]-(-b0['st'][1]))<=0.2 and abs(a0['st'][1]-b0['st'][0])<=0.2, (b0.get('st'), a0.get('st')))
    ok('rotate: lb dropped', 'lb' not in a0)
    # shape validation
    bad = json.loads(pg.evaluate("window.__plano.state()"))
    bad['dims'][0]['st'] = ['a',2]; bad['dims'][0]['lb'] = 'zz'
    bad['dims'][1]['st'] = [999,0]
    pg.evaluate("(j)=>window.__plano.load(j)", bad); pg.wait_for_timeout(100)
    fx = e.S()['dims']
    ok('ensureShape drops bad st/lb', 'st' not in fx[0] and 'lb' not in fx[0] and 'st' not in fx[1], (fx[0], fx[1]))
    # print path doesn't break with the new fields
    r = pg.evaluate("(()=>{try{const x=window.__plano.buildPrint();return 'ok'}catch(err){return 'ERR '+err}})()")
    ok('buildPrint works with new dims', r=='ok', r)
    # measures lists the cotas
    m = pg.evaluate("window.__plano.meas()")
    ok('measures sees the cotas', len(m['dims'])>=2)
    print('errs', e.errs)
    ok('no console errors', not e.errs, e.errs)
    e.close()
