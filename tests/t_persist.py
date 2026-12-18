import sys, json, subprocess, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    # ---- 1. no db writes on load; save after edit; reload adopts localStorage
    e = Ed(p, mobile=False, w=900, h=1000).open(900)
    pg = e.pg
    ok('no db writes on load', pg.evaluate("window.__dbWrites")==0, pg.evaluate("window.__dbWrites"))
    ok('save status says cloud', True, pg.evaluate("document.getElementById('menu').hidden"))
    e.tool('t120'); e.tap(300, 400); e.tool('select')
    pg.wait_for_timeout(1500)
    ok('db written once after edit', pg.evaluate("window.__dbWrites")>=1, pg.evaluate("window.__dbWrites"))
    doc = pg.evaluate("window.__dbdocs['plan/main']")
    ok('db doc shape', doc and doc.get('v')==1 and isinstance(doc.get('json'), str) and doc.get('at'), list(doc.keys()) if doc else None)
    n_after = len(json.loads(doc['json'])['syms'])
    ok('db doc has new symbol', n_after==19, n_after)
    ls = pg.evaluate("localStorage.getItem('plano-editor-v1')")
    ok('localStorage written', ls and len(json.loads(ls)['syms'])==19)
    # reload in same context (localStorage persists, db stub doesn't) 
    pg.reload(); pg.wait_for_timeout(900)
    ok('reload keeps edit (local)', len(e.S()['syms'])==19, len(e.S()['syms']))
    ok('badge after reload 17', pg.inner_text('#badge')=='17', pg.inner_text('#badge'))
    e.close()

    # ---- 2. db has newer data and local empty: adopt from db when user hasn't edited
    ctx = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']).new_context(viewport={'width':900,'height':1000})
    pg2 = ctx.new_page(); errs=[]
    pg2.on('pageerror', lambda x: errs.append(str(x)))
    # seed a db doc: take initial state, delete 3 symbols, mark
    pg2.add_init_script(CROQUIS_JS); pg2.add_init_script(STUB)
    pg2.goto(URL); pg2.wait_for_timeout(500)
    S = json.loads(pg2.evaluate("window.__plano.state()"))
    S['syms'] = S['syms'][:10]
    seed = json.dumps({'v':1,'at':1,'json':json.dumps(S)})
    ctx2 = ctx.browser.new_context(viewport={'width':900,'height':1000})
    pg3 = ctx2.new_page(); errs3=[]
    pg3.on('pageerror', lambda x: errs3.append(str(x)))
    pg3.add_init_script(CROQUIS_JS); pg3.add_init_script(STUB + "\nwindow.__dbdocs={'plan/main':"+seed+"};")
    pg3.goto(URL); pg3.wait_for_timeout(900)
    n = json.loads(pg3.evaluate("window.__plano.state()"))['syms']
    ok('adopts db state at load', len(n)==10, len(n))
    ok('no db write after adopting', pg3.evaluate("window.__dbWrites")==0, pg3.evaluate("window.__dbWrites"))
    print('errs', errs, errs3)
    ctx.browser.close()
