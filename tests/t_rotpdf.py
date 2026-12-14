import sys, json, subprocess; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if (not cond and extra!='') else ''))
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900); pg = e.pg
    S = e.S()
    # girar varios símbolos y un texto
    ids=[s['id'] for s in S['syms']]
    for i,s in enumerate(S['syms'][:6]):
        s['rot']=[90,45,-45,180,30,-90][i]
    S['txts'][0]['rot']=-30
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(S))
    pg.wait_for_timeout(300)
    n=pg.evaluate("document.querySelectorAll('#svg g[transform^=\"rotate(\"]').length")
    ok('rotated groups in svg', n>=6, n)
    e.shot('rot_plan')
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Guardar PDF")')
    for i in range(40):
        pg.wait_for_timeout(500)
        if pg.evaluate("window.__saved.length")>0: break
    sv = pg.evaluate("window.__saved[0]") if pg.evaluate("window.__saved.length") else None
    ok('pdf saved', sv is not None)
    if sv:
        data=bytes(sv['bytes']); open('out/rot.pdf','wb').write(data)
        r=subprocess.run(['pdfinfo','out/rot.pdf'],capture_output=True,text=True)
        ok('pdf 2+ pages', 'Pages:' in r.stdout and int(r.stdout.split('Pages:')[1].split()[0])>=2, r.stdout)
        subprocess.run(['pdftoppm','-r','110','-f','1','-l','1','-png','out/rot.pdf','shots/rotpdf'])
    # vector print path
    pg.evaluate("window.__plano.buildPrint()")
    pg.wait_for_timeout(300)
    pr=pg.evaluate("document.querySelectorAll('#printRoot g[transform^=\"rotate(\"]').length")
    ok('rotated groups in print root', pr>=6, pr)
    print('errs', e.errs)
    e.close()
