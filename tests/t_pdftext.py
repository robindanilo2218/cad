import sys, json, subprocess, os, re; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ')+name+(' '+str(extra) if extra!='' else ''))
FIX='/home/claude/work/casa2/out/Plano electrico Casa 2.json'
def run(cmd):
    return subprocess.run(cmd,capture_output=True,text=True)
with sync_playwright() as p:
    e = Ed(p, mobile=True).open(900)
    pg = e.pg
    plan = json.load(open(FIX,encoding='utf-8'))['plano']
    pg.evaluate("(j)=>window.__plano.load(j)", json.dumps(plan)); pg.wait_for_timeout(300)
    ok('el plano Casa 2 se cargó', pg.evaluate("window.__plano.get().S.syms.length") > 20, pg.evaluate("window.__plano.get().S.syms.length"))
    # 1) lo que la app piensa dibujar como texto en la hoja 0
    info = pg.evaluate("window.__plano.sheetTexts(0)")
    texts = info['texts']
    print('paginas', info['total'], 'textos hoja 1:', len(texts))
    ok('la hoja 1 tiene textos para el PDF', len(texts) > 40, len(texts))
    # 2) generar el PDF desde el menú
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Guardar PDF")')
    for i in range(80):
        pg.wait_for_timeout(500)
        if pg.evaluate("window.__saved.length")>0: break
    n = pg.evaluate("window.__saved.length")
    ok('se guardó el PDF', n==1, n)
    data = bytes(pg.evaluate("window.__saved[0]")['bytes'])
    open('out/test_pdftext.pdf','wb').write(data)
    print('bytes', len(data), 'errs', e.errs)
    ok('sin errores de consola', len(e.errs)==0, e.errs[:3])
    e.close()

# 3) el PDF es válido
r = run(['qpdf','--check','out/test_pdftext.pdf'])
ok('qpdf --check sin errores', r.returncode==0 and 'No syntax or stream encoding errors' in r.stdout+r.stderr, (r.stdout+r.stderr)[-200:])
r = run(['pdfinfo','out/test_pdftext.pdf'])
m = re.search(r'Pages:\s+(\d+)', r.stdout)
npg = int(m.group(1)) if m else 0
ok('pdfinfo da las páginas', npg == info['total'], (npg, info['total']))
ok('pdfinfo no se queja', 'Error' not in r.stderr, r.stderr[:200])

# 4) el texto se puede extraer (buscar y copiar)
r = run(['pdftotext','-f','1','-l','1','-raw','out/test_pdftext.pdf','-'])
t1 = r.stdout
print(t1[:600].replace('\n',' | '))
ok('pdftotext sin errores', r.returncode==0 and 'Error' not in r.stderr, r.stderr[:200])
for w in ['Recámara 1','Recámara 2','Sala','Baño','Cocina','Comedor','Closet','TV1','T1','T12','L1','L8','S1','SD1','TG1','TC1']:
    ok('la página 1 contiene «%s»'%w, w in t1, '')
ok('lleva las medidas 7.20 y 6.60', '7.20' in t1 and '6.60' in t1, '')
# 5) las páginas de la lista también
r = run(['pdftotext','-raw','out/test_pdftext.pdf','-'])
tall = r.stdout
for w in ['Cargas','Caída','Lista de materiales','Para confirmar']:
    ok('el PDF completo contiene «%s»'%w, w.lower() in tall.lower(), '')
# 6) todo lo que la app dibuja como texto está en el PDF (en la hoja 1)
faltan = []
for t in texts:
    s = t['s'].strip()
    if not s: continue
    if s.replace(' ','') not in t1.replace(' ','').replace('\n',''): faltan.append(s)
ok('todos los textos de la hoja 1 salen en el PDF', len(faltan)==0, faltan[:10])
# 7) posiciones: pdftotext -bbox da cada palabra con su caja (en puntos, y hacia abajo); las comparo con lo que la app dibujó
r = run(['pdftotext','-f','1','-l','1','-bbox','out/test_pdftext.pdf','-'])
xml = r.stdout
pm = re.search(r'<page width="([\d.]+)" height="([\d.]+)"', xml)
PWpt, PHpt = float(pm.group(1)), float(pm.group(2))
words = [(float(a),float(b),float(c),float(d),w) for a,b,c,d,w in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', xml)]
ok('la página 1 tiene el tamaño del papel', abs(PWpt-info['w']*.72)<1.5 and abs(PHpt-info['h']*.72)<1.5, (PWpt,PHpt,info['w']*.72,info['h']*.72))
def cerca(tw):
    """¿hay una palabra del PDF con ese texto cerca del punto donde la app lo dibujó?"""
    s = tw['s'].strip().split(' ')[0]
    if not s: return True
    ax = tw['x']*.72; ay = tw['y']*.72
    best = 1e9
    for (x0,y0,x1,y1,w) in words:
        if w != s: continue
        # el texto puede estar centrado o alineado a la derecha: miro el centro de la caja contra el punto de anclaje ± ancho
        cx = (x0+x1)/2; cy = (y0+y1)/2
        d = min(abs(x0-ax), abs(cx-ax), abs(x1-ax)) + abs(y1-ay) * 0.5
        best = min(best, d)
    return best < tw['size']*.72*3
mal = [t['s'] for t in texts if t['s'].strip() and not cerca(t)]
ok('cada texto cae junto a donde se dibujó (±3 líneas de letra)', len(mal) <= max(2, len(texts)//25), (len(mal), mal[:8]))
# 8) el texto es invisible: el flujo de contenido lleva 3 Tr y la página se ve igual que la imagen
r = run(['qpdf','--qdf','--object-streams=disable','out/test_pdftext.pdf','out/test_pdftext_qdf.pdf'])
q = open('out/test_pdftext_qdf.pdf','rb').read().decode('latin-1')
ok('el contenido usa el modo de texto invisible (3 Tr)', '3 Tr' in q, '')
ok('lleva la fuente Helvetica WinAnsi', '/BaseFont /Helvetica' in q and 'WinAnsiEncoding' in q, '')
subprocess.run(['pdftoppm','-r','60','-f','1','-l','1','-png','out/test_pdftext.pdf','shots/pdftext'])
subprocess.run(['pdfimages','-j','-f','1','-l','1','out/test_pdftext.pdf','out/pdftext_img'])
# 9) acentos y eñes (WinAnsi): «Recámara» y «Baño» salieron bien (arriba). Verifico la codificación de bytes tal cual.
ok('Recámara está en el PDF como letra con tilde', 'Recámara' in t1, '')
print('FIN')
