import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# «Hojas del plano»: vista previa, imprimir, PDF y compartir se buscan ahí
with sync_playwright() as p:
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def dlg(): return api("document.getElementById('dlg').innerText")
    def title(): return api("(document.querySelector('#dlg h3')||{}).textContent||''")
    def botones(): return api("[...document.querySelectorAll('#dlg button')].map(b=>b.textContent)")
    def abre(): api("window.__plano.openHojas()"); pg.wait_for_timeout(250)
    def btn(txt): pg.locator('#dlg button', has_text=txt).first.click(); pg.wait_for_timeout(350)

    abre()
    t = dlg()
    ok('la ventana de hojas trae la sección «Imprimir y PDF» arriba, antes de «Esta hoja»', 'Imprimir y PDF' in t and t.index('Imprimir y PDF') < t.index('Esta hoja'), t[:200])
    b = botones()
    ok('con «Vista previa e imprimir…» y «Compartir…»', 'Vista previa e imprimir…' in b and 'Compartir…' in b, b)
    ok('y «Guardar PDF» (hay descargas)', 'Guardar PDF' in b, b)
    ok('en ese orden: vista previa, PDF, compartir', b.index('Vista previa e imprimir…') < b.index('Guardar PDF') < b.index('Compartir…'), b)
    ok('quedan a la vista sin bajar (la sección está arriba del cuadro)', api("(()=>{const x=[...document.querySelectorAll('#dlg button')].find(b=>b.textContent==='Vista previa e imprimir…').getBoundingClientRect();return x.bottom<window.innerHeight&&x.top>0})()"))
    btn('Vista previa e imprimir')
    ok('«Vista previa e imprimir…» abre la vista previa', title() == 'Vista previa de impresión' and pg.locator('#dlg .vpbox').count() == 1, title())
    api("[].find.call(document.querySelectorAll('#dlg .acts button'),b=>b.textContent==='Cerrar').click()"); pg.wait_for_timeout(200)
    abre(); btn('Compartir')
    ok('«Compartir…» abre el cuadro de compartir', title() == 'Compartir', title())
    api("[].find.call(document.querySelectorAll('#dlg .acts button'),b=>b.textContent==='Cerrar').click()"); pg.wait_for_timeout(200)
    abre()
    n0 = api("window.__saved.length")
    btn('Guardar PDF')
    ok('«Guardar PDF» cierra la ventana', api("document.getElementById('dlg').hidden"))
    for i in range(60):
        pg.wait_for_timeout(500)
        if api("window.__saved.length") > n0: break
    ok('y guarda el PDF', api("window.__saved.length") == n0 + 1 and str(api("window.__saved[window.__saved.length-1].filename")).endswith('.pdf'), api("window.__saved.length"))
    # lo de siempre sigue ahí
    abre()
    t = dlg(); b = botones()
    ok('la escala, el papel y copiar/mover/borrar siguen en la ventana', all(x in t for x in ['Escala de esta hoja', 'Papel de esta hoja', 'Tamaño del papel']) and all(x in b for x in ['Copiar esta hoja', 'Meter todo en la hoja', 'Agregar hoja en blanco', 'Listo']), b)
    ok('sin errores de página', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()
print('\nFAIL=%d' % len(fails))
if fails: print('\n'.join(fails))
