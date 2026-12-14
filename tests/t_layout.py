import sys, json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
with sync_playwright() as p:
    for (w,h_) in ((360,740),(390,844),(412,915)):
        e = Ed(p, mobile=True, w=w, h=h_).open(800); pg = e.pg
        S=e.S(); a=S['syms'][0]
        # top bar
        tb=pg.evaluate("(()=>{const t=document.getElementById('top');const bs=[...t.children].map(c=>[c.id||c.className,Math.round(c.getBoundingClientRect().width)]);return {sw:t.scrollWidth,cw:t.clientWidth,bs}})()")
        ok('top bar fits at %d'%w, tb['sw']<=tb['cw'], tb)
        tabs=pg.evaluate("[...document.querySelectorAll('.tab')].map(t=>[t.textContent,t.scrollWidth<=t.clientWidth+1])")
        ok('tabs not clipped at %d'%w, all(x[1] for x in tabs), tabs)
        e.tap(a['x'],a['y'])
        pg.click('#insp .bt:has-text("Ajustar")'); pg.wait_for_timeout(150)
        info=pg.evaluate("""(()=>{const i=document.getElementById('insp');
          const q=s=>{const e=i.querySelector(s);return e?e.getBoundingClientRect():null};
          const ti=q('.ti span'),hb=q('.hb'),f=q('.adj .bt:nth-of-type(1)');
          const rows=[...i.querySelectorAll('.adj')].map(r=>[r.querySelector('.lb').textContent,[...r.children].filter(c=>c.classList.contains('bt')||c.classList.contains('num')).map(c=>Math.round(c.getBoundingClientRect().top)).filter((v,ix,ar)=>ar.indexOf(v)===ix).length]);
          const ib=i.getBoundingClientRect();
          return {sw:i.scrollWidth,cw:i.clientWidth,title:i.querySelector('.ti span').textContent,titleW:Math.round(ti.width),rows:rows,h:Math.round(ib.height),top:Math.round(ib.top),vh:innerHeight}})()""")
        print(w, info)
        ok('card no overflow %d'%w, info['sw']<=info['cw']+1)
        ok('title not clipped %d'%w, pg.evaluate("(()=>{const s=document.querySelector('#insp .ti span');return s.scrollWidth<=s.clientWidth+1})()"))
        ok('each adj row on one line %d'%w, all(r[1]==1 for r in info['rows']), info['rows'])
        # la pieza elegida sigue a la vista sobre la tarjeta
        sel=pg.evaluate("(()=>{const g=window.__plano.get();const o=g.S.syms.find(s=>s.id===g.sel.id);const r=document.getElementById('stage').getBoundingClientRect();return r.top+r.height/2+(o.y-g.view.cy)*g.view.k})()")
        ok('selected piece above card %d'%w, sel < info['top'], (sel, info['top']))
        e.shot('layout_%d'%w)
        e.close()
