import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
with sync_playwright() as p:
    e = Ed(p).open()
    e.pg.click('#tabList'); e.pg.wait_for_timeout(300)
    print('errs', e.errs)
    B = e.pg.evaluate("(()=>{const b=window.__plano.bom();return {tot:b.total,salidas:b.salidas,sections:b.sections.map(s=>({t:s.title,rows:s.rows.map(r=>[r.k,r.q,r.d||r.name||'',r.r])})),pre:b.pre,post:b.post}})()")
    import json; print(json.dumps(B, ensure_ascii=False, indent=1)[:3500])
    e.shot('s2_list')
    e.pg.evaluate("document.getElementById('viewList').scrollTop=700"); e.pg.wait_for_timeout(100)
    e.shot('s2_list_b')
    e.close()
