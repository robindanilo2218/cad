import sys, json, re, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# La tecla de cada botón, a la vista: en el ordenador, al dejar el cursor sobre un botón sale su burbuja con la tecla («Pared (W o P)»). Aquí van los
# que no son de herramienta: acercar, alejar, ver todo, el 0,0, atrás y adelante, duplicar, agrupar, el menú y la barra mínima. La hoja de teclas
# también se abre desde el menú ⋯ (solo con ratón).
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def key(k, w=150):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def tit(i): return api("i=>(document.getElementById(i)||{}).title", i)
    def bt(txt): return api("t=>{const b=[].find.call(document.querySelectorAll('button.bt'),x=>x.textContent===t);return b?b.title:null}", txt)
    def ic(pref): return api("p=>{const b=[].find.call(document.querySelectorAll('#insp button.ic'),x=>(x.title||'').indexOf(p)===0);return b?b.title:null}", pref)

    # ---------- los botones fijos ----------
    ok('Acercar dice su tecla (+)', tit('zIn') == 'Acercar (+)', tit('zIn'))
    ok('Alejar dice su tecla (−)', tit('zOut') == 'Alejar (−)', tit('zOut'))
    ok('Ver todo dice 0', tit('zFit') == 'Ver todo el plano (0)', tit('zFit'))
    ok('el 0,0 dice Inicio', tit('zHome') == 'Volver al punto 0,0 de la hoja (Inicio)', tit('zHome'))
    ok('Atrás dice Ctrl + Z', tit('bUndo') == 'Atrás: deshace lo último (Ctrl + Z)', tit('bUndo'))
    ok('Adelante dice Ctrl + Y', tit('bRedo') == 'Adelante: vuelve a poner lo que deshiciste (Ctrl + Y)', tit('bRedo'))
    ok('el botón de herramienta de siempre sigue con su tecla', api("document.querySelector('#tools [data-tool=wall]').title") == 'Pared (W o P)' or api("document.querySelector('#dock [data-tool=wall], #dockStrip [data-tool=wall]')") is not None)

    # ---------- la barra mínima ----------
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(250)
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(300)
    t = api("(()=>{const o={};[].forEach.call(document.querySelectorAll('#dockStrip .db'),b=>{o[b.textContent.trim()]=b.title});return o})()")
    ok('en la barra mínima: Acercar, Alejar, Ver todo, Origen y Hojas dicen su tecla',
       t.get('Acercar') == 'Acercar (+)' and t.get('Alejar') == 'Alejar (−)' and t.get('Ver todo') == 'Ver todo (0)' and t.get('Origen 0,0') == 'Origen 0,0 (Inicio)' and [v for k, v in t.items() if k.endswith('Hojas')] == ['Hojas (Ctrl + P)'], t)
    ok('y los que no tienen tecla no inventan una', t.get('Ajustes', '') == '' and t.get('Cuadrícula', '') == '', t)
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(150)

    # ---------- el menú ⋯ ----------
    api("document.getElementById('bMenu').click()"); pg.wait_for_timeout(300)
    m = api("(()=>{const o={};[].forEach.call(document.querySelectorAll('#menu button'),b=>{o[b.textContent.trim()]=b.title});return o})()")
    ok('el menú: Guardar y abrir dice Ctrl + S y Hojas dice Ctrl + P', m.get('Guardar y abrir…') == 'Guardar y abrir… (Ctrl + S)' and m.get('Hojas y tamaño del papel…') == 'Hojas y tamaño del papel… (Ctrl + P)', m)
    ok('con ratón el menú trae «Teclas del ordenador…» y dice «?»', m.get('Teclas del ordenador…') == 'Teclas del ordenador… (?)', m)
    api("[].find.call(document.querySelectorAll('#menu button'),b=>b.textContent.indexOf('Teclas del ordenador')===0).click()"); pg.wait_for_timeout(400)
    ok('y esa entrada abre la hoja de teclas y cierra el menú', api("!document.getElementById('dlg').hidden") and api("document.querySelector('#dlg h3').textContent") == 'Teclas del ordenador' and api("document.getElementById('menu').hidden"))
    ok('la hoja agrupa las teclas (incluye Muebles y Ver)', all(x in api("document.getElementById('dlg').innerText") for x in ['Herramientas', 'Muebles', 'Ver', 'Archivo y ayuda']))
    key('Escape', 250)

    # ---------- las tarjetas: Duplicar, Agrupar, Desagrupar ----------
    sid = e.S()['syms'][-1]['id']
    api("(id)=>window.__plano.selone('sym', id)", sid); pg.wait_for_timeout(250)
    ok('con una pieza elegida, el icono de duplicar dice Ctrl + D y el de borrar dice Supr', ic('Duplicar') == 'Duplicar (Ctrl + D)' and ic('Borrar') == 'Borrar (Supr)', (ic('Duplicar'), ic('Borrar')))
    key('Escape', 100); key('Escape', 100)
    key('Control+a', 300)
    ok('con varias elegidas: «Duplicar» dice Ctrl + D y «Agrupar» dice Ctrl + G', bt('Duplicar') == 'Duplicar (Ctrl + D)' and bt('Agrupar') == 'Agrupar (Ctrl + G)', (bt('Duplicar'), bt('Agrupar')))
    key('Control+g', 300)
    ok('ya agrupadas, «Desagrupar» dice Ctrl + Mayús + G', bt('Desagrupar') == 'Desagrupar (Ctrl + Mayús + G)', bt('Desagrupar'))
    key('Control+z', 250); key('Escape', 100); key('Escape', 100)

    # ---------- en el diseñador de símbolos las teclas del plano no valen: no se pone tecla ----------
    key('u', 450)
    pg.keyboard.type('cajonera', delay=15); pg.wait_for_timeout(250)
    key('Enter', 500)
    key('Escape', 150)
    api("window.__plano.sdOpen()"); pg.wait_for_timeout(500)
    api("document.querySelector('#sdg .sdcard').click()"); pg.wait_for_timeout(300)
    b = api("(()=>{const b=[].find.call(document.querySelectorAll('#sdg button.bt'),x=>x.textContent==='Duplicar');return b?(b.title||''):null})()")
    ok('en «Mis símbolos» el «Duplicar» no dice Ctrl + D (ahí esa tecla no actúa)', b == '', b)
    api("window.__plano.sdClose()"); pg.wait_for_timeout(200)
    e.close()

    # ---------- en el celular: sin ratón no hay entrada de teclas en el menú ----------
    m2 = Ed(p, mobile=True, w=390, h=844).open(800)
    mp = m2.pg
    mp.evaluate("document.getElementById('bMenu').click()"); mp.wait_for_timeout(300)
    tx = mp.evaluate("[].map.call(document.querySelectorAll('#menu button'),b=>b.textContent.trim())")
    ok('en el celular el menú no trae «Teclas del ordenador…»', 'Cómo se usa' in tx and not any(x.startswith('Teclas del ordenador') for x in tx), tx)
    m2.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
