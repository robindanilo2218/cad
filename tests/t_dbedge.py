import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
CACHE_THEN_DEF = """
(function(){
  window.__dbWrites=0; window.__dbdocs={};
  window.claude={use:async function(n){ if(n!=='db') return null; return {doc:function(path){return {
    onSnapshot:function(next,err){
      setTimeout(function(){ next({exists:false,data:function(){},metadata:{fromCache:true}}) },20);
      setTimeout(function(){ var v=window.__dbdocs[path]; next({exists:v!==undefined,data:function(){return v},metadata:{fromCache:false}}) },400);
      return function(){};
    },
    set:async function(o){window.__dbWrites++;window.__dbdocs[path]=JSON.parse(JSON.stringify(o))}
  }}}}};
})();
"""
ERRSTUB = """
window.__dbWrites=0;
window.claude={use:async function(n){ if(n!=='db') return null; return {doc:function(){return {onSnapshot:function(next,err){ setTimeout(function(){err&&err({code:'unavailable',message:'x'})},30); return function(){} }, set:async function(){window.__dbWrites++}}}}}};
"""
NULLSTUB = "window.claude={use:async function(){return null}};"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    def page(stub, pre_local=None):
        ctx = b.new_context(viewport={'width':900,'height':1000})
        pg = ctx.new_page(); errs=[]
        pg.on('pageerror', lambda x: errs.append(str(x)))
        pg.add_init_script(CROQUIS_JS)
        pg.add_init_script(stub)
        if pre_local:
            pg.add_init_script("localStorage.setItem('plano-editor-v1', %s); localStorage.setItem('plano-editor-v1-at','%s');" % (json.dumps(pre_local[0]), pre_local[1]))
        pg.goto(URL); return pg, errs
    # 1. cache snapshot first (empty), local has newer data -> must NOT write before definitive; after definitive, writes once
    pg, errs = page(CACHE_THEN_DEF)
    pg.wait_for_timeout(1500)
    ok('fresh start: no write (nothing to sync)', pg.evaluate("window.__dbWrites")==0, pg.evaluate("window.__dbWrites"))
    # make an edit before the definitive snapshot arrives
    pg.goto(URL); pg.wait_for_timeout(100)
    pg.click('#tools [data-tool="t120"]'); 
    box = pg.evaluate("(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    pg.mouse.click(box[0], box[1]); pg.wait_for_timeout(100)
    w_early = pg.evaluate("window.__dbWrites")
    ok('no write before definitive snapshot', w_early==0, w_early)
    pg.wait_for_timeout(1800)
    ok('write after definitive snapshot (user edit pending)', pg.evaluate("window.__dbWrites")>=1, pg.evaluate("window.__dbWrites"))
    # 2. error stub: local only, no crash, no writes
    pg2, errs2 = page(ERRSTUB); pg2.wait_for_timeout(500)
    pg2.click('#tools [data-tool="t120"]'); pg2.mouse.click(box[0], box[1]); pg2.wait_for_timeout(1500)
    ok('error: no writes', pg2.evaluate("window.__dbWrites")==0)
    pg2.click('#bMenu'); st = pg2.inner_text('#saveSt'); ok('status local', 'solo en este dispositivo' in st, st)
    # 3. null db: nothing breaks, menu hides PDF button
    pg3, errs3 = page(NULLSTUB); pg3.wait_for_timeout(500)
    pg3.click('#bMenu'); items = pg3.eval_on_selector_all('#menu button','e=>e.map(x=>x.textContent)')
    ok('no downloads => no PDF button', not any('PDF' in i for i in items), items)
    print('menu note:', pg3.inner_text('#menu .st >> nth=0'))
    print('errs', errs, errs2, errs3)
    b.close()
