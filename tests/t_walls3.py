import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open()
    pg = e.pg
    # wall w17 vertical at x=779 from y=182..582; window v32 in 304..454. tap at y=520 -> wall.
    e.tap(779, 520)
    ok('wall selected', e.st()['sel']['kind']=='wall')
    # drag wall right by 60 (grab below window)
    e.drag(779, 520, 839, 520)
    N = e.S()['nodes']
    ok('wall drag moved both nodes', abs(N['n4']['x']-839)<6 and abs(N['n10']['x']-839)<6, (N['n4']['x'], N['n10']['x']))
    ok('still selected wall', e.st()['sel']['kind']=='wall')
    # windows on the dragged wall stay attached: check span positions
    sp = e.pg.evaluate("(()=>{const s=window.__plano.get().S; const v=s.wins.find(w=>w.id==='v32'); const w=s.walls.find(x=>x.id===v.w); const a=s.nodes[w.a], b=s.nodes[w.b]; return {ax:a.x, bx:b.x, off:v.off, len:v.len}})()")
    print('window on moved wall', sp)
    # node handle drag: n10 now at (839, 582)
    n10 = e.S()['nodes']['n10']
    e.drag(n10['x'], n10['y'], n10['x'], n10['y']+80)
    N6 = e.S()['nodes']
    ok('node handle drag moved n10 down', N6['n10']['y']>n10['y']+60, N6['n10']['y'])
    # snapping to another node: drag n10 near n9? n9 is bottom right corner
    S = e.S()
    print('n9', S['nodes']['n9'])
    # wall tool: draw wall
    e.tool('wall'); nw0=len(e.S()['walls']); e.drag(300, 650, 500, 653)
    ws = e.S()['walls']; N=e.S()['nodes']
    w = ws[-1]; a=N[w['a']]; b=N[w['b']]
    ok('new wall angle-locked horizontal', abs(a['y']-b['y'])<0.01, (a,b))
    ok('new wall added', len(ws)==nw0+1)
    # T-split: draw a wall ending on an existing wall → existing wall should split
    nodes0 = len(e.S()['nodes']); walls0=len(e.S()['walls'])
    e.tool('wall'); e.drag(450, 560, 450, 742)   # ends at bottom wall (y=742) between n7 and n8? bottom is n6-n7 (156..230) and n8-n9; gap between 230..571 is a door gap. Choose end at x=650,y=742
    e.shot('t_walls3_a')
    print('walls', walls0, '->', len(e.S()['walls']), 'nodes', nodes0, '->', len(e.S()['nodes']))
    print('errs', e.errs)
    e.close()
