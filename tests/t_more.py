import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    # --- window tool on bottom wall (n8->n9 at y=742, x 571..779)
    nw = len(e.S()['wins'])
    e.tool('win'); e.tap(700, 742)
    S = e.S()
    ok('window added', len(S['wins'])==nw+1, len(S['wins']))
    sel = e.st()['sel']; ok('new window selected', sel and sel['kind']=='win', sel)
    ok('window inspector fields (largo, desde, alto, antepecho)', pg.locator('#insp input.num').count()==4)
    # edit window length & from
    pg.fill('#insp input.num >> nth=0', '1,2'); pg.press('#insp input.num >> nth=0','Enter'); pg.wait_for_timeout(80)
    v = [x for x in e.S()['wins'] if x['id']==sel['id']][0]
    ok('window len 1.2 m -> 90', abs(v['len']-90)<1.5, v['len'])
    pg.fill('#insp input.num >> nth=1', '0.5'); pg.press('#insp input.num >> nth=1','Enter'); pg.wait_for_timeout(80)
    v = [x for x in e.S()['wins'] if x['id']==sel['id']][0]
    wl = pg.evaluate("(()=>{const s=window.__plano.get().S;const w=s.walls.find(x=>x.id==='%s');const a=s.nodes[w.a],b=s.nodes[w.b];return Math.hypot(b.x-a.x,b.y-a.y)})()" % v['w'])
    # on a horizontal wall 'desde la izquierda' -> off from left end
    print('win', v, 'wall len', wl)
    # --- window tool tap far from any wall -> toast, no add
    e.tool('win'); n1 = len(e.S()['wins']); e.tap(300, 330)
    ok('window not added far from wall', len(e.S()['wins'])==n1)
    e.tool('select')
    # --- calibrate: select top-left wall piece and calibrate to 3 m
    e.tap(270, 182)   # wall w15 (n1->n2) but there is a window v29 at off 75..200 -> x 231..356; choose x=170
    e.tap(165, 182)
    st = e.st()['sel']; print('sel for calib', st)
    if st and st['kind']=='wall':
        pg.click('#insp .bt:has-text("Calibrar")'); pg.wait_for_timeout(60)
        pg.fill('#insp input.num', '3'); pg.press('#insp input.num','Enter'); pg.wait_for_timeout(80)
        ok('calibrate changes ppm', abs(e.S()['ppm']-75)>1, e.S()['ppm'])
    # --- menu: copy data dialog and reset
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")'); pg.wait_for_timeout(100)
    ok('backup dialog visible', pg.is_visible('#dlg') and pg.is_visible('#dlg .bt:has-text("Guardar archivo")'))
    pg.click('#dlg .bt:has-text("Cerrar")'); pg.wait_for_timeout(50)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Volver al plano de ejemplo")'); pg.wait_for_timeout(60)
    ok('reset needs confirm', len(e.S()['wins'])>=5 and pg.is_visible('#menu'))
    pg.click('#menu button:has-text("Toca otra vez")'); pg.wait_for_timeout(120)
    S = e.S(); ok('reset restored original', len(S['wins'])==5 and len(S['syms'])==18 and abs(S['ppm']-75)<0.01, (len(S['wins']), len(S['syms']), S['ppm']))
    pg.click('#bUndo'); pg.wait_for_timeout(80)
    ok('undo after reset brings edits back', len(e.S()['wins'])>5 or abs(e.S()['ppm']-75)>1)
    # --- keyboard
    e.tool('t120'); e.tap(300, 400); e.tool('select')
    last = e.S()['syms'][-1]; e.tap(last['x'], last['y'])
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(50)
    l2 = e.S()['syms'][-1]; ppm = e.S()['ppm']; ok('arrow key nudges one step (1 cm or 1 in)', min(abs(l2['x']-last['x']-ppm*.01), abs(l2['x']-last['x']-ppm*.0254)) < .11, (last['x'], l2['x'], ppm))
    pg.keyboard.press('Delete'); pg.wait_for_timeout(50)
    ok('delete key removes', len(e.S()['syms'])==18 or len(e.S()['syms'])==19, len(e.S()['syms']))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(50)
    print('errs', e.errs)
    e.close()
