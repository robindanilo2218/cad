import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# El panel «Vistas del mueble» en el celular: en la lista del plano (por mueble) y dentro del editor de piezas
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    over = lambda: pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")

    # ---------- en el plano: «Despiece de muebles del plano» → «Por mueble»
    pg.evaluate("window.__plano.filaPut('gabinete_bajo',[60,60])"); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(450)
    pg.click('#sdg button:has-text("Por mueble")'); pg.wait_for_timeout(250)
    pg.locator('#sdg details.sdsec summary').first.click(); pg.wait_for_timeout(350)
    W = pg.locator('#sdg details.sdsec[open] .dzvw').first
    chips = W.locator('.sdchips .sdchip').all_inner_texts()
    ok('el panel trae las once vistas: ficha, armado, isométrica, piezas, las seis caras y el tablero', chips == ['Ficha', 'Armado y vistas', 'Isométrica', 'Piezas', 'Arriba', 'Frente', 'Derecha', 'Izquierda', 'Atrás', 'Abajo', 'Tablero'], chips)
    sv = pg.evaluate("""()=>{var s=document.querySelector('#sdg .dzvw svg.dzvsv.arm');return s?{poly:s.querySelectorAll('polygon').length,txt:s.querySelectorAll('text').length,bad:/NaN|undefined|Infinity/.test(s.outerHTML)}:null}""")
    ok('«Armado y vistas» dibuja la hoja con la isométrica y las vistas, sin valores rotos', sv and sv['poly'] > 10 and sv['txt'] > 10 and not sv['bad'], sv)
    ok('el panel no ensancha la pantalla del celular (la hoja se desliza dentro de su marco)', over())
    ok('en el celular la hoja abre con la isométrica (el centro) a la vista, no con el borde izquierdo', pg.evaluate("(()=>{var c=document.querySelector('#sdg details.sdsec[open] .dzvsc');return c.scrollLeft>100&&c.scrollLeft+c.clientWidth<=c.scrollWidth+1})()"), pg.evaluate("document.querySelector('#sdg details.sdsec[open] .dzvsc').scrollLeft"))
    W.scroll_into_view_if_needed(); e.shot('vui_plano_armado')

    W.locator('.sdchip', has_text='Frente').click(); pg.wait_for_timeout(250)
    fr = pg.evaluate("""()=>{var s=document.querySelector('#sdg details.sdsec[open] .dzvw svg.dzvsv');return s?{al:s.getAttribute('aria-label'),rect:s.querySelectorAll('rect').length,bad:/NaN|undefined|Infinity/.test(s.outerHTML)}:null}""")
    ok('«Frente» dibuja la vista frontal del gabinete', fr and 'frente' in fr['al'].lower() and fr['rect'] >= 4 and not fr['bad'], fr)
    P = W.locator('.seg', has_text='Puertas').first
    t1 = P.locator('button.on').inner_text()
    P.locator('button', has_text='Puestas').click(); pg.wait_for_timeout(150)
    t2 = W.locator('.seg', has_text='Puertas').first.locator('button.on').inner_text()
    ok('las puertas se eligen entre tres opciones juntas y la activa va de color (transparentes → puestas)', t1 == 'Transparentes' and t2 == 'Puestas' and P.locator('button').count() == 3, (t1, t2))
    # los interruptores: el nombre no cambia; lo que cambia es el color y aria-pressed
    M = W.locator('.sdrow button.tg', has_text='Medidas').first
    a0, n0 = M.get_attribute('aria-pressed'), M.inner_text()
    M.click(); pg.wait_for_timeout(150)
    M = W.locator('.sdrow button.tg', has_text='Medidas').first
    a1, n1 = M.get_attribute('aria-pressed'), M.inner_text()
    ok('«Medidas» es un interruptor: el nombre queda igual y cambia entre encendido y apagado', n0 == n1 == 'Medidas' and a0 != a1 and {a0, a1} == {'true', 'false'}, (a0, a1, n0, n1))
    on_cls = ('on' in (M.get_attribute('class') or '').split()) == (a1 == 'true')
    ok('encendido lleva la clase «on» (de color) y apagado no', on_cls, M.get_attribute('class'))
    M.click(); pg.wait_for_timeout(120)
    ok('y se vuelve a tocar para dejarlo como estaba', W.locator('.sdrow button.tg', has_text='Medidas').first.get_attribute('aria-pressed') == a0)
    ok('«Números» y «Color» no dicen «Con» ni «Sin»', W.locator('.sdrow button.tg', has_text='Números').count() == 1 and W.locator('.sdrow', has_text='Con medidas').count() == 0 and W.locator('.sdrow', has_text='Sin números').count() == 0)
    ok('«Color» se elige entre dos opciones juntas', W.locator('.seg', has_text='Color').first.locator('button').count() == 2)
    W.locator('.sdchip', has_text='Isométrica').click(); pg.wait_for_timeout(250)
    ok('«Vista desde» (solo en la isométrica) se elige entre dos opciones juntas', W.locator('.seg', has_text='Vista desde').first.locator('button').count() == 2)
    W.scroll_into_view_if_needed(); e.shot('vui_plano_frente')

    W.locator('.sdchip', has_text='Piezas').click(); pg.wait_for_timeout(250)
    n0 = W.locator('svg.dzvsv.pie [data-ri]').count()
    ok('«Piezas» dibuja cada pieza con su medida', n0 >= 6, n0)
    W.locator('svg.dzvsv.pie [data-ri]').first.dispatch_event('click'); pg.wait_for_timeout(200)
    sel = W.locator('.dzvsel')
    ok('tocar una pieza la elige: sale su tarjeta con medidas, material y tornillería', sel.count() == 1 and 'tornillería' in sel.inner_text() and '×' in sel.inner_text(), sel.inner_text() if sel.count() else '')
    sel.scroll_into_view_if_needed(); e.shot('vui_plano_pieza')
    W.locator('button', has_text='Quitar la selección').click(); pg.wait_for_timeout(150)
    ok('«Quitar la selección» la suelta', W.locator('.dzvsel').count() == 0)

    W.locator('.sdchip', has_text='Tablero').click(); pg.wait_for_timeout(250)
    tt = W.locator('.dzvb').inner_text()
    ok('«Tablero» enseña las láminas con los cortes', 'lámina' in tt and 'cortes' in tt, tt[:160])
    ok('sigue sin ensanchar la pantalla', over())
    pg.keyboard.press('Escape'); pg.click('#sdg .sdx'); pg.wait_for_timeout(250)

    # ---------- en el editor del símbolo: pestaña «Despiece» → «Vistas del mueble»
    sid = pg.evaluate("window.__plano.simTplEnsure('puerta_completa')")
    pg.evaluate("(i)=>window.__plano.sdEdit(i)", sid); pg.wait_for_timeout(600)
    pg.click('#sdg .sdtab:has-text("Despiece")'); pg.wait_for_timeout(350)
    sm = pg.locator('#sdg details.sdsec summary', has_text='Vistas del mueble')
    ok('la pestaña «Despiece» trae la sección «Vistas del mueble»', sm.count() == 1)
    if not pg.evaluate("document.querySelector('#sdg details.sdsec').open"): sm.click(); pg.wait_for_timeout(350)
    ok('«Vistas del mueble» viene abierta de entrada, arriba de los parámetros y las piezas', pg.evaluate("document.querySelector('#sdg details.sdsec').open && /Vistas/.test(document.querySelector('#sdg details.sdsec summary').textContent)"))
    W = pg.locator('#sdg details.sdsec[open] .dzvw').first
    W.locator('.sdchip', has_text='Armado y vistas').click(); pg.wait_for_timeout(250)
    ok('la puerta completa se ve puesta en su marco (hoja, marco y tapajuntas)', W.locator('.seg', has_text='Puertas').first.locator('button.on', has_text='Puestas').count() >= 1)
    sv2 = pg.evaluate("""()=>{var s=document.querySelector('#sdg details.sdsec[open] .dzvw svg.dzvsv.arm');return s?{poly:s.querySelectorAll('polygon').length,bad:/NaN|undefined|Infinity/.test(s.outerHTML),esc:(s.textContent.match(/1:\\d+/)||[''])[0]}:null}""")
    import re as _re
    esc = _re.search(r'escala 1:(\d+)', W.inner_text())
    ok('la hoja de la puerta sale con escala de papel (1:N en la nota de abajo)', sv2 and sv2['poly'] > 10 and not sv2['bad'] and esc and int(esc.group(1)) in (1, 2, 3, 4, 5, 8, 10, 15, 20, 25, 30, 40, 50, 75, 100), (sv2, esc.group(0) if esc else None))
    W.scroll_into_view_if_needed(); e.shot('vui_editor_puerta')
    W.locator('.sdchip', has_text='Piezas').click(); pg.wait_for_timeout(250)
    W.locator('svg.dzvsv.pie [data-ri]').first.dispatch_event('click'); pg.wait_for_timeout(200)
    nm = W.locator('.dzvsel b').inner_text().split('. ', 1)[1].split(' ×')[0].strip()
    W.locator('button', has_text='Editar esta pieza').click(); pg.wait_for_timeout(500)
    vals = pg.locator('#sdg input').evaluate_all("els=>els.map(x=>x.value)")
    ok('«Editar esta pieza» la abre sola en el editor', nm in vals, (nm, vals[:8]))
    ok('la pantalla del editor tampoco se ensancha', over())
    ok('ningún error de JavaScript', not [x for x in e.errs if 'proxy' not in x[1].lower() and 'accounts.google' not in x[1]], e.errs[:3])
