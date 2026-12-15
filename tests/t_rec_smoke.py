import sys, json, os; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    txt = json.dumps(json.load(open(CASA, encoding='utf-8'))['plano'])
    pg.evaluate("t=>window.__plano.load(t)", txt)
    pg.wait_for_timeout(300)
    R = pg.evaluate("window.__plano.rec()")
    print('ok', R['ok'], 'circuits', len(R['circuits']), 'tubo', round(R['tubo'], 1), 'cab', R['cab'], 'sal', R['sal'])
    for c in R['circuits']:
        print(' ', c['name'], c['kind'], c['label'], c['brk'], c['cab'], c['sal'], round(c['m'], 1), round(c['drops'], 1), round(c['tubo'], 1), c['refs'])
    print('sinSw', R['sinSw'], 'swVacio', R['swVacio'])
    print('swOf', R['swOf'])
    print('errs', e.errs[:5])
    e.close()
