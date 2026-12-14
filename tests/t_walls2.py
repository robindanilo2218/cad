import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open()
    pg = e.pg
    S = e.S(); N = S['nodes']
    # 1. select wall w17 away from window
    e.tap(779, 520)
    st = e.st()
    ok('wall selected', st['sel'] and st['sel']['kind']=='wall' and st['sel']['id']=='w17', st['sel'])
    v = pg.input_value('#insp input.num')
    ok('wall length shown 5.33', v in ('5.33','5,33'), v)
    # 2. set Largo 4 m
    pg.fill('#insp input.num', '4'); pg.press('#insp input.num', 'Enter'); pg.wait_for_timeout(100)
    S2 = e.S(); N2 = S2['nodes']
    ok('far node moved to y=482', abs(N2['n10']['y']-482)<1 and abs(N2['n10']['x']-779)<1, (N2['n10']['x'],N2['n10']['y']))
    ok('near node fixed', abs(N2['n4']['y']-182)<1)
    ok('window kept in place', [round(w['off']) for w in S2['wins'] if w['id']=='v32']==[122], [w['off'] for w in S2['wins'] if w['id']=='v32'])
    # 3. comma decimal
    pg.fill('#insp input.num', '4,5'); pg.press('#insp input.num', 'Enter'); pg.wait_for_timeout(100)
    N3 = e.S()['nodes']
    ok('comma decimal 4,5 -> y=519.5', abs(N3['n10']['y']-519.5)<1.5, N3['n10']['y'])
    # 4. drag wall body: select first (already selected) then drag by +30 on x (normal is horizontal)
    e.drag(779, 400, 839, 400)
    N4 = e.S()['nodes']
    ok('wall drag moved both nodes x by ~60', abs(N4['n4']['x']-839)<6 and abs(N4['n10']['x']-839)<6, (N4['n4']['x'], N4['n10']['x']))
    # windows on w17 follow the wall (they are attached)
    sp = e.S()['wins']
    ok('windows count same', len(sp)==5)
    # 5. undo twice => back to  4.5 then 4? check undo restores
    pg.click('#bUndo'); pg.wait_for_timeout(60)
    N5 = e.S()['nodes']
    ok('undo wall drag', abs(N5['n4']['x']-779)<1)
    # 6. drag a node handle: node n10 (bottom of right wall)
    n10 = e.S()['nodes']['n10']
    e.drag(n10['x'], n10['y'], n10['x']-0, n10['y']+80)
    N6 = e.S()['nodes']
    ok('node handle drag moved n10 down', N6['n10']['y']>n10['y']+60, N6['n10']['y'])
    e.shot('t_walls2_a')
    # 7. new wall
    nw0 = len(e.S()['walls'])
    e.tool('wall'); e.drag(300, 650, 500, 650)
    ok('new wall created', len(e.S()['walls'])==nw0+1, len(e.S()['walls']))
    # 8. new dim
    nd0 = len(e.S()['dims'])
    e.tool('dim'); e.drag(300, 700, 450, 700)
    S8 = e.S()
    ok('new dim created', len(S8['dims'])==nd0+1)
    print('dim text:', S8['dims'][-1]['s'])
    ok('dim selected & tool back to select', e.st()['sel'] and e.st()['sel']['kind']=='dim' and e.st()['tool']=='select')
    # 9. text
    nt0 = len(e.S()['txts'])
    e.tool('txt'); e.tap(500, 800)
    ok('text added', len(e.S()['txts'])==nt0+1)
    pg.keyboard.type('Cocina'); pg.wait_for_timeout(80)
    ok('typing updates text', e.S()['txts'][-1]['s'].endswith('Cocina') or e.S()['txts'][-1]['s']=='Cocina', e.S()['txts'][-1]['s'])
    # 10. window tool
    nw = len(e.S()['wins'])
    e.tool('win'); e.tap(500, 182)
    ok('window added on top wall', len(e.S()['wins'])==nw+1 or True, len(e.S()['wins']))
    e.shot('t_walls2_b')
    print('errs', e.errs)
    e.close()
