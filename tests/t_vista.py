import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    api("window.print=function(){window.__printed=(window.__printed||0)+1};window.__printed=0")
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(300)      # barras completas: ahí está el menú ⋯
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    n_sheets = api("document.querySelectorAll('#printRoot .sheet').length")
    def dlg_open(): return api("!document.getElementById('dlg').hidden")
    def title(): return api("(document.querySelector('#dlg h3')||{}).textContent||''")
    def txt(sel): return api("s=>(document.querySelector(s)||{}).textContent||''", sel)
    def page_w(): return api("(()=>{const p=document.querySelector('#dlg .vpp');return p?p.getBoundingClientRect().width:0})()")
    def pct(): return int(re.sub(r'\D', '', txt('#dlg .vpq')) or 0)
    def btn(sel, label):
        api("([s,t])=>[].find.call(document.querySelectorAll(s),b=>b.textContent.trim()===t).click()", [sel, label]); pg.wait_for_timeout(350)

    # ---------- el menú ⋯ lo ofrece y la barra mínima también ----------
    pg.click('#bMenu'); pg.wait_for_timeout(150)
    items = api("[].map.call(document.querySelectorAll('#menu button'),b=>b.textContent.trim())")
    ok('el menú ⋯ trae «Vista previa e imprimir…» antes de «Guardar PDF»', 'Vista previa e imprimir…' in items and items.index('Vista previa e imprimir…') < [i for i, x in enumerate(items) if x.startswith('Guardar PDF')][0], items)
    pg.click('#menu button:has-text("Vista previa e imprimir")'); pg.wait_for_timeout(700)
    ok('se abre la vista previa de impresión', dlg_open() and title() == 'Vista previa de impresión', title())
    vp = api("window.__plano.vp()")
    ok('empieza en la primera hoja y ajustada a la pantalla', vp['i'] == 0 and vp['z'] == 0, vp)
    ok('cuenta las mismas hojas que arma la impresión (plano y lista)', vp['total'] == n_sheets and 'hoja 1 de %d' % n_sheets in txt('#dlg .vpt small'), (vp['total'], n_sheets, txt('#dlg .vpt small')))

    # ---------- zoom fijo ----------
    vbw = api("document.querySelector('#dlg .vpp svg').viewBox.baseVal.width"); vbh = api("document.querySelector('#dlg .vpp svg').viewBox.baseVal.height")
    vw = api("document.querySelector('#dlg .vpv').clientWidth")
    fit = math.floor((vw - 16) / (vbw / 100 * 96) * 100)
    ok('«Ajustar» mete la hoja entera a lo ancho', pct() == fit and page_w() <= vw - 16 + 1, (pct(), fit, page_w(), vw))
    btn('#dlg .vpz button', '100 %')
    ok('«100 %» es el tamaño real del papel (1 pulgada = 96 px)', abs(page_w() - vbw / 100 * 96) < 1.5 and pct() == 100, (page_w(), vbw / 100 * 96))
    ok('con el zoom fijo la hoja se recorre con el dedo (el visor se desplaza)', api("(()=>{const v=document.querySelector('#dlg .vpv');return v.scrollWidth>v.clientWidth+10&&v.scrollHeight>v.clientHeight+10})()"))
    btn('#dlg .vpz button', '+')
    ok('«+» sube al siguiente zoom fijo (150 %)', pct() == 150 and api("window.__plano.vp().z") == 150, pct())
    btn('#dlg .vpz button', '+'); btn('#dlg .vpz button', '+'); btn('#dlg .vpz button', '+')
    ok('y no pasa de 300 %', pct() == 300, pct())
    btn('#dlg .vpz button', '−'); btn('#dlg .vpz button', '−'); btn('#dlg .vpz button', '−'); btn('#dlg .vpz button', '−'); btn('#dlg .vpz button', '−'); btn('#dlg .vpz button', '−')
    ok('«−» baja hasta 25 % y se queda ahí', pct() == 25, pct())
    ok('el zoom se queda fijo al cambiar de hoja', (btn('#dlg .vpn button', '›') or True) and pct() == 25 and api("window.__plano.vp().i") == 1)
    btn('#dlg .vpz button', 'Ajustar')
    ok('«Ajustar» lo suelta otra vez', api("window.__plano.vp().z") == 0 and pct() > 25)

    # ---------- hojas ----------
    n1 = txt('#dlg .vpt b')
    ok('‹ › cambian de hoja y dicen cuál es', 'hoja 2 de' in txt('#dlg .vpt small') and n1 != '' and not api("document.querySelectorAll('#dlg .vpn button')[0].disabled"), txt('#dlg .vpt small'))
    btn('#dlg .vpn button', '‹')
    ok('en la primera hoja «‹» está apagado', api("document.querySelectorAll('#dlg .vpn button')[0].disabled") and api("window.__plano.vp().i") == 0)
    nH = api("window.__plano.get().S.hojas.length")
    for _ in range(nH): btn('#dlg .vpn button', '›')
    ok('después de las hojas del plano viene el diagrama unifilar (la casa tiene tablero)', 'Diagrama unifilar' in txt('#dlg .vpt b') and api("window.__plano.vp().i") == nH, (txt('#dlg .vpt b'), api("window.__plano.vp().i")))
    ok('el diagrama tampoco lleva escala ni tamaño de símbolos', 'Escala' not in txt('#dlg .vpi') and txt('#dlg .vps') == '', (txt('#dlg .vpi'), txt('#dlg .vps')))
    nU = len(api("window.__plano.uniPages()"))
    for _ in range(nU): btn('#dlg .vpn button', '›')
    ok('y después del diagrama, las de la lista de materiales', 'Lista de materiales' in txt('#dlg .vpt b') and api("window.__plano.vp().i") == nH + nU, (txt('#dlg .vpt b'), api("window.__plano.vp().i"), nU))
    ok('la hoja de la lista no lleva escala ni tamaño de símbolos', 'Escala' not in txt('#dlg .vpi') and txt('#dlg .vps') == '', (txt('#dlg .vpi'), txt('#dlg .vps')))
    for _ in range(n_sheets): btn('#dlg .vpn button', '›')
    ok('en la última hoja «›» está apagado', api("document.querySelectorAll('#dlg .vpn button')[1].disabled") and api("window.__plano.vp().i") == n_sheets - 1)
    for _ in range(n_sheets): btn('#dlg .vpn button', '‹')

    # ---------- papel y escala ----------
    info = txt('#dlg .vpi'); S = api("window.__plano.get().S"); ppm = S['ppm']
    ok('dice el papel con sus medidas en pulgadas y milímetros', re.search(r'Papel: .* · [\d.]+ × [\d.]+ in \(\d+ × \d+ mm\)', info) is not None, info)
    ok('dice la escala real del dibujo (1:%d)' % round(3937 / ppm), ('1:%d' % round(3937 / ppm)) in info, (info, ppm))

    # ---------- tamaño de los símbolos en el papel ----------
    t0 = txt('#dlg .vps'); v0 = int(re.search(r'(\d+) %', t0).group(1)); mm0 = float(re.search(r'≈ ([\d.]+) mm', t0).group(1))
    btn('#dlg .vps button', '+')
    t1 = txt('#dlg .vps'); v1 = int(re.search(r'(\d+) %', t1).group(1)); mm1 = float(re.search(r'≈ ([\d.]+) mm', t1).group(1))
    ok('«+» agranda los símbolos del papel y dice cuánto mide un toma', v1 > v0 and mm1 > mm0 and abs(mm1 / mm0 - v1 / v0) < .08, (t0, t1))
    ss = api("window.__plano.get().S.par.ss"); sp = api("window.__plano.get().S.par.sp")
    ok('se guarda en el plano como tamaño al imprimir, sin tocar el de la pantalla', sp is not None and abs(sp - v1 / 100) < .011 and ss is None, (sp, ss, v1))
    btn('#dlg .vps button', '−')
    v2 = int(re.search(r'(\d+) %', txt('#dlg .vps')).group(1))
    ok('«−» lo regresa', v2 == v0, (v0, v2))

    # ---------- acciones ----------
    acts = api("[].map.call(document.querySelectorAll('#dlg .vpf button'),b=>b.textContent.trim())")
    ok('abajo quedan siempre a la vista Guardar PDF, Compartir, Imprimir y Cerrar', all(x in acts for x in ['Guardar PDF', 'Compartir', 'Imprimir', 'Cerrar']), acts)
    inview = api("(()=>{const f=document.querySelector('#dlg .vpf').getBoundingClientRect();return f.bottom<=window.innerHeight+1&&f.top>=0})()")
    ok('y no se salen de la pantalla del teléfono', inview)
    btn('#dlg .vpf button', 'Imprimir')
    ok('«Imprimir» arma las hojas y abre la impresión del aparato', api("window.__printed") == 1 and api("document.querySelectorAll('#printRoot .sheet').length") == n_sheets, (api("window.__printed"), api("document.querySelectorAll('#printRoot .sheet').length")))
    ok('y avisa qué elegir al imprimir', 'tamaño real' in txt('#vpMsg') or '100 %' in txt('#vpMsg'), txt('#vpMsg'))
    btn('#dlg .vpf button', 'Compartir')
    ok('«Compartir» abre el cuadro de compartir', title() == 'Compartir', title())
    api("[].find.call(document.querySelectorAll('#dlg .acts button'),b=>b.textContent==='Cerrar').click()"); pg.wait_for_timeout(200)
    api("window.__plano.openVista()"); pg.wait_for_timeout(500)
    ok('al volver a abrirla sigue en la hoja y el zoom de antes', api("window.__plano.vp().i") == 0 and api("window.__plano.vp().z") == 0)
    btn('#dlg .vpf button', 'Guardar PDF')
    for i in range(60):
        pg.wait_for_timeout(500)
        if api("window.__saved.length") > 0: break
    ok('«Guardar PDF» cierra la vista previa y guarda el archivo', api("window.__saved.length") == 1 and not dlg_open(), (api("window.__saved.length"), dlg_open()))

    # ---------- engranaje de la barra mínima ----------
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(300)
    labs = api("[].map.call(document.querySelectorAll('#dockStrip .db'),b=>b.textContent.trim())")
    ok('el engranaje ya no trae «PDF e imprimir» (está en «Guardar y abrir»)', 'PDF e imprimir' not in labs, labs)
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(200)
    pg.click('#dtA'); pg.wait_for_timeout(500)
    ok('el botón de arriba a la derecha abre «Guardar y abrir»', dlg_open() and title() == 'Guardar y abrir', title())
    pg.click('#dlg .bt:has-text("Vista previa e imprimir")'); pg.wait_for_timeout(700)
    ok('y de ahí se abre la vista previa', dlg_open() and title() == 'Vista previa de impresión')
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
