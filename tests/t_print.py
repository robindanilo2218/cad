import sys, json, subprocess; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000, stub=False).open(800)
    pg = e.pg
    pg.evaluate("window.__plano.buildPrint()")
    pg.wait_for_timeout(300)
    pg.pdf(path='out/vector.pdf', prefer_css_page_size=True, print_background=True)
    print('errs', e.errs)
    e.close()
r = subprocess.run(['pdfinfo','out/vector.pdf'],capture_output=True,text=True)
print([l for l in r.stdout.splitlines() if l.startswith(('Pages','Page size','File size'))])
r = subprocess.run(['pdffonts','out/vector.pdf'],capture_output=True,text=True); print(r.stdout)
subprocess.run(['pdftoppm','-r','60','-png','out/vector.pdf','shots/vec'])
