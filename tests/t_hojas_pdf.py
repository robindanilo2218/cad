import sys, json, os, re, subprocess; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def pdf_sizes(path):
    out = subprocess.run(['pdfinfo', '-f', '1', '-l', '30', path], capture_output=True, text=True).stdout
    return [(float(a), float(b)) for a, b in re.findall(r'Page\s+\d+ size:\s+([\d.]+) x ([\d.]+) pts', out)]

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    # 3 hojas: carta (el croquis), doble carta vertical, carta horizontal (vacía)
    api("window.__plano.addHoja(false)")
    api("window.__plano.setSheet(1100,1700)")
    e.tool('t120'); e.tap(400, 400); e.tool('luz'); e.tap(600, 500); e.tool('select')
    api("window.__plano.addHoja(false)")
    api("window.__plano.setSheet(1100,850)")
    api("window.__plano.goHoja(0)")
    hv = api("window.__plano.hv()")
    ok('3 hojas con papeles distintos', [(v['pw'], v['ph']) for v in hv] == [(850, 1100), (1100, 1700), (1100, 850)], [(v['pw'], v['ph']) for v in hv])

    # 1) PDF por el botón del menú (descarga simulada)
    api("window.__saved.length=0")
    pg.click('#bMenu'); pg.click('#menu button:has-text("Guardar PDF")'); pg.wait_for_timeout(6000)
    sv = api("window.__saved")
    ok('el PDF se guardó', len(sv) == 1 and sv[0]['filename'].endswith('.pdf'), [s['filename'] for s in sv])
    if sv:
        b = sv[0]['bytes']; data = bytes(b) if not isinstance(b, str) else b.encode('latin1')
        open('out/hojas.pdf', 'wb').write(data)
        sizes = pdf_sizes('out/hojas.pdf')
        nlist = len(sizes) - 3
        ok('páginas: 3 hojas + lista', len(sizes) >= 4 and nlist >= 1, sizes)
        ok('tamaños de página por hoja', sizes[:3] == [(612.0, 792.0), (792.0, 1224.0), (792.0, 612.0)], sizes[:3])
        ok('la lista va en carta', all(s == (612.0, 792.0) for s in sizes[3:]), sizes[3:])
        subprocess.run(['pdftoppm', '-png', '-r', '45', 'out/hojas.pdf', 'out/hojas_pg'], check=True)
        print('páginas:', sorted(f for f in os.listdir('out') if f.startswith('hojas_pg')))

    # 2) impresión en vector (hojas en el navegador de escritorio): un @page por tamaño
    api("window.__plano.buildPrint()")
    sheets = api("[...document.querySelectorAll('#printRoot .sheet')].map(s=>[s.className, s.style.width, s.style.height])")
    ok('hojas de impresión', len(sheets) == len(sizes) and sheets[1][1] == '11in' and sheets[1][2] == '17in', sheets[:4])
    css = api("document.getElementById('printPages').textContent")
    ok('un @page por tamaño', css.count('@page') == 3 and 'size:11in 17in' in css and 'size:11in 8.5in' in css, css[:200])
    e.pg.emulate_media(media='print')
    e.pg.pdf(path='out/hojas_print.pdf', prefer_css_page_size=True, print_background=True)
    ps = pdf_sizes('out/hojas_print.pdf')
    ok('imprimir en PDF respeta cada papel', len(ps) >= 3 and abs(ps[0][0] - 612) < 2 and abs(ps[1][0] - 792) < 2 and abs(ps[1][1] - 1224) < 2 and abs(ps[2][0] - 792) < 2 and abs(ps[2][1] - 612) < 2, ps[:4])
    ok('sin errores de página', not e.errs, e.errs[:3])
    e.close()
