import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(700)
    pg = e.pg
    n0 = len(e.S()['syms'])
    e.tool('t120'); e.tap(300, 330)
    ok('placed', len(e.S()['syms'])==n0+1)
    ok('selection cleared when placing', e.st()['sel'] is None)
    new = e.S()['syms'][-1]
    # tap on existing in tool mode -> selects, doesn't add
    e.tap(new['x'], new['y'])
    ok('tap existing selects (no duplicate)', len(e.S()['syms'])==n0+1 and e.st()['sel'] and e.st()['sel']['id']==new['id'], e.st()['sel'])
    ok('tool still active', e.st()['tool']=='t120')
    # drag it in tool mode
    e.drag(new['x'], new['y'], new['x']+50, new['y']+25)
    m = [s for s in e.S()['syms'] if s['id']==new['id']][0]
    ok('dragged in tool mode', abs(m['x']-(new['x']+50))<=6, (new['x'], m['x']))
    ok('still no duplicate', len(e.S()['syms'])==n0+1)
    # tap empty -> adds new
    e.tap(400, 420)
    ok('tap empty adds another', len(e.S()['syms'])==n0+2 and e.st()['sel'] is None)
    # window tool: place, then tap on it selects
    e.tool('win'); w0 = len(e.S()['wins']); e.tap(700, 742)
    ok('window placed + selected', len(e.S()['wins'])==w0+1 and e.st()['sel']['kind']=='win')
    e.tap(700, 742)
    ok('tap again does not add another window', len(e.S()['wins'])==w0+1, len(e.S()['wins']))
    # toast width ok
    e.tool('wall'); e.drag(300, 650, 420, 650)
    wd = pg.evaluate("document.getElementById('toast').getBoundingClientRect().width")
    ht = pg.evaluate("document.getElementById('toast').getBoundingClientRect().height")
    ok('toast one line', ht<50, (wd, ht))
    print('errs', e.errs)
    e.close()
