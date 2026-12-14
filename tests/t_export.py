import sys, json, subprocess, os, base64; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    e.shot('t_export_menu')
    print('menu items:', pg.eval_on_selector_all('#menu button', 'els=>els.map(x=>x.textContent)'))
    pg.click('#menu button:has-text("Guardar PDF")')
    for i in range(40):
        pg.wait_for_timeout(500)
        if pg.evaluate("window.__saved.length")>0: break
    n = pg.evaluate("window.__saved.length")
    ok('downloads.save called', n==1, n)
    if n:
        sv = pg.evaluate("window.__saved[0]")
        data = bytes(sv['bytes'])
        open('out/test_export.pdf','wb').write(data)
        print('filename', sv['filename'], 'bytes', len(data))
        r = subprocess.run(['pdfinfo','out/test_export.pdf'],capture_output=True,text=True)
        print(r.stdout, r.stderr[:300])
        subprocess.run(['pdftoppm','-r','70','-png','out/test_export.pdf','shots/exp'])
    print('toast:', pg.inner_text('#toast') if pg.is_visible('#toast') else '(none)')
    print('errs', e.errs)
    e.close()
