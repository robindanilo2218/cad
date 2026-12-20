import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open()
    pg = e.pg
    S0 = e.S()
    n0 = len(S0['syms'])
    t1 = [s for s in S0['syms'] if s['t']=='t120'][0]
    print('T1 at', t1['x'], t1['y'], 'view', e.st()['view'])
    # 1. select by tap
    e.tap(t1['x'], t1['y'])
    st = e.st()
    ok('select sym by tap', st['sel'] and st['sel']['kind']=='sym' and st['sel']['id']==t1['id'], st['sel'])
    ok('inspector visible', pg.is_visible('#insp'))
    h0 = e.st()['hi']
    # 2. drag it
    e.drag(t1['x'], t1['y'], t1['x']+60, t1['y']+40)
    S1 = e.S(); t1b = [s for s in S1['syms'] if s['id']==t1['id']][0]
    ok('drag symbol moved', abs(t1b['x']-(t1['x']+60))<=5 and abs(t1b['y']-(t1['y']+40))<=5, (t1b['x'],t1b['y']))
    ok('history advanced by 1', e.st()['hi']==h0+1, (h0, e.st()['hi']))
    # 3. undo
    pg.click('#bUndo'); pg.wait_for_timeout(60)
    S2 = e.S(); t1c = [s for s in S2['syms'] if s['id']==t1['id']][0]
    ok('undo restored pos', t1c['x']==t1['x'] and t1c['y']==t1['y'])
    pg.click('#bRedo'); pg.wait_for_timeout(60)
    S2 = e.S(); t1c = [s for s in S2['syms'] if s['id']==t1['id']][0]
    ok('redo moved again', t1c['x']==t1b['x'])
    # 4. add outlet by tool
    e.tool('t120'); e.tap(300, 400)
    S3 = e.S()
    ok('tool tap adds symbol', len(S3['syms'])==n0+1, len(S3['syms']))
    ok('badge 17', pg.inner_text('#badge')=='17', pg.inner_text('#badge'))
    ok('tool stays active', e.st()['tool']=='t120')
    e.tap(330, 400)
    ok('second tap adds another', len(e.S()['syms'])==n0+2)
    e.tool('select')
    # select the newest and delete via inspector
    newest = e.S()['syms'][-1]
    e.tap(newest['x'], newest['y'])
    ok('select newest', e.st()['sel'] and e.st()['sel']['id']==newest['id'])
    pg.click('#insp .bt.red'); pg.wait_for_timeout(60)
    ok('delete removes', len(e.S()['syms'])==n0+1)
    ok('badge 17 after delete', pg.inner_text('#badge')=='17')
    # 5. duplicate
    nm = e.S()['syms'][-1]
    e.tap(nm['x'], nm['y'])
    pg.click('#insp .bt:has-text("Duplicar")'); pg.wait_for_timeout(60)
    ok('duplicate adds', len(e.S()['syms'])==n0+2)
    # 6. change type
    pg.select_option('#insp select', 'luz'); pg.wait_for_timeout(60)
    last = e.S()['syms'][-1]
    ok('type change', last['t']=='luz', last['t'])
    # 7. cross out
    pg.click('#insp .bt:has-text("Contar")'); pg.wait_for_timeout(60)
    ok('tachar works', e.S()['syms'][-1]['on']==0)
    badge = pg.inner_text('#badge')
    ok('badge excludes tachado', badge=='17', badge)
    e.shot('t_inter_a')
    print('errs', e.errs)
    e.close()
