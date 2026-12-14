import sys, json, zipfile, io; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *

fails=[]
def chk(name, cond, extra=''):
    print(('OK   ' if cond else 'FAIL ')+name+(' '+str(extra)[:300] if (extra!='' and not cond) else ''))
    if not cond: fails.append(name)

# Sitio propio: NO existe window.claude, así que los archivos se guardan con una descarga normal del navegador
with sync_playwright() as p:
    e = Ed(p, mobile=True, stub=False, w=390, h=740).open(900)
    pg = e.pg
    chk('there is no window.claude (standalone)', pg.evaluate("typeof claude")=='undefined')
    chk('menu offers «Guardar PDF» (not the «pídeselo a Claude» text)',
        (pg.click('#bMenu') or True) and pg.locator('#menu button:has-text("Guardar PDF")').count()==1 and 'pídeselo a Claude' not in pg.inner_text('#menu'),
        pg.inner_text('#menu')[:200])
    pg.click('#bMenu'); pg.wait_for_timeout(100)   # cerrar menú

    # --- JSON
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")')
    with pg.expect_download(timeout=8000) as dl:
        pg.click('#dlg .bt:has-text("Guardar archivo")')
    d = dl.value
    data = open(d.path(), 'rb').read()
    chk('JSON download has a good name', d.suggested_filename.startswith('Plano electrico ') and d.suggested_filename.endswith('.json'), d.suggested_filename)
    j = json.loads(data.decode('utf-8'))
    chk('JSON is a plan copy', j.get('tipo')=='plano-electrico' and isinstance(j.get('plano'), dict) and len(j['plano'].get('syms', []))>0, list(j.keys()))
    pg.wait_for_timeout(300)
    chk('says «Copia guardada»', 'Copia guardada' in pg.inner_text('#dlg'), pg.inner_text('#dlg')[:200])
    pg.keyboard.press('Escape'); pg.evaluate("document.getElementById('dlg').hidden=true")

    # --- CSV y DXF (en la pestaña Lista › Medidas)
    pg.click('#tabList'); pg.wait_for_timeout(200)
    pg.click('#segMed'); pg.wait_for_timeout(300)
    with pg.expect_download(timeout=8000) as dl:
        pg.click('#measPage .macts .bt:has-text("Guardar CSV")')
    d = dl.value; csv = open(d.path(), 'rb').read()
    chk('CSV download', d.suggested_filename=='Medidas para dibujar.csv' and csv.startswith(b'\xef\xbb\xbf') and b'x' in csv.lower(), (d.suggested_filename, csv[:60]))
    with pg.expect_download(timeout=8000) as dl:
        pg.click('#measPage .macts .bt:has-text("Guardar DXF")')
    d = dl.value; zbytes = open(d.path(), 'rb').read()
    try:
        z = zipfile.ZipFile(io.BytesIO(zbytes)); names = z.namelist()
        dxf_ok = any(n.lower().endswith('.dxf') for n in names)
    except Exception as ex:
        names = [str(ex)]; dxf_ok = False
    chk('DXF zip download with a .dxf inside', d.suggested_filename.endswith('.zip') and dxf_ok, (d.suggested_filename, names))

    # --- PDF
    pg.click('#tabPlan'); pg.wait_for_timeout(200)
    pg.click('#bMenu')
    with pg.expect_download(timeout=60000) as dl:
        pg.click('#menu button:has-text("Guardar PDF")')
    d = dl.value; pdf = open(d.path(), 'rb').read()
    chk('PDF download', d.suggested_filename=='Plano electrico y lista.pdf' and pdf.startswith(b'%PDF') and len(pdf)>20000, (d.suggested_filename, len(pdf)))
    pg.wait_for_timeout(300)
    chk('toast says «PDF guardado»', 'PDF guardado' in pg.inner_text('#toast'), pg.inner_text('#toast'))
    chk('no console errors', not e.errs, e.errs[:3])
    e.close()

    # --- dentro de Claude (con la capacidad): se sigue usando la capacidad, no la descarga del navegador
    e = Ed(p, mobile=True, stub=True, w=390, h=740).open(900)
    pg = e.pg
    pg.click('#bMenu'); pg.click('#menu button:has-text("Copia del plano")'); pg.click('#dlg .bt:has-text("Guardar archivo")'); pg.wait_for_timeout(400)
    sv = pg.evaluate("window.__saved")
    chk('inside Claude: the downloads capability is used', len(sv)==1 and sv[0]['filename'].endswith('.json'), sv)
    e.close()

print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
