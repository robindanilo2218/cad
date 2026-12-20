import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

def ptr(pg, target, kind, cx, cy, pid=7, typ='touch'):
    pg.evaluate("""([t,k,x,y,pid,typ])=>{const el=document.querySelector(t);
      el.dispatchEvent(new PointerEvent(k,{pointerId:pid,pointerType:typ,isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:k==='pointerup'?0:1}))}""", [target, kind, cx, cy, pid, typ])

def box(pg, sel):
    return pg.evaluate("""(s)=>{const r=document.querySelector(s);if(!r)return null;const b=r.getBoundingClientRect();const cs=getComputedStyle(r);return {x:b.left,y:b.top,w:b.width,h:b.height,disp:cs.display,op:cs.opacity}}""", sel)

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    pan = lambda: api("window.__plano.pan()")

    # ---------- barras compactas (por defecto en pantallas angostas)
    ok('en 390 px de ancho las barras salen compactas sin pedirlo', pan()['cp'] and pan()['cpRaw'] is None, pan())
    t, hj, tl = box(pg, '#top'), box(pg, '#hojas'), box(pg, '#tools')
    barras_c = t['h'] + hj['h'] + tl['h']
    ok('compactas: arriba %.0f, hojas %.0f, herramientas %.0f (antes 53, 43 y 69)' % (t['h'], hj['h'], tl['h']), t['h'] <= 46 and hj['h'] <= 38 and tl['h'] <= 56, barras_c)
    api("window.__plano.panCompactSet(false)"); pg.wait_for_timeout(120)
    t, hj, tl = box(pg, '#top'), box(pg, '#hojas'), box(pg, '#tools')
    barras_n = t['h'] + hj['h'] + tl['h']
    ok('normales: las barras vuelven a su tamaño (%.0f px en total)' % barras_n, barras_n > barras_c + 20, (barras_c, barras_n))
    ok('se guarda en este aparato', json.loads(api("localStorage.getItem('plano-editor-v1-pantalla')")).get('cp') == 0)
    api("window.__plano.panCompactSet(true)"); pg.wait_for_timeout(120)
    st0 = box(pg, '#stage')

    # ---------- solo plano
    api("window.__plano.soloSet(true)"); pg.wait_for_timeout(250)
    ok('«Solo plano»: se esconden la barra de arriba, las hojas y las herramientas',
       all(box(pg, s)['disp'] == 'none' for s in ('#top', '#hojas', '#tools')))
    st1 = box(pg, '#stage')
    ok('el plano gana pantalla (%.0f → %.0f px de alto)' % (st0['h'], st1['h']), st1['h'] >= st0['h'] + barras_c - 6, (st0['h'], st1['h']))
    sb = box(pg, '#soloBar')
    ok('sale la rayita para volver, abajo y al centro', sb and sb['disp'] == 'flex' and abs(sb['x'] + sb['w'] / 2 - 195) < 3 and sb['y'] + sb['h'] <= 844, sb)
    pg.click('#soloExit'); pg.wait_for_timeout(250)
    ok('tocar la rayita saca las barras', box(pg, '#top')['disp'] != 'none' and box(pg, '#tools')['disp'] != 'none' and pan()['solo'] == 0)
    # deslizar la barra de herramientas hacia abajo
    tb = box(pg, '#tools'); cx = tb['x'] + 100; cy = tb['y'] + 20
    ptr(pg, '#tools', 'pointerdown', cx, cy); ptr(pg, '#tools', 'pointermove', cx + 4, cy + 20)
    ok('un deslizamiento corto no esconde nada', pan()['solo'] == 0)
    ptr(pg, '#tools', 'pointermove', cx + 6, cy + 48); ptr(pg, '#tools', 'pointerup', cx + 6, cy + 48); pg.wait_for_timeout(250)
    ok('deslizar la barra de herramientas hacia abajo deja solo el plano', pan()['solo'] == 1 and box(pg, '#tools')['disp'] == 'none')
    # deslizar la rayita hacia arriba
    sb = box(pg, '#soloExit'); cx = sb['x'] + sb['w'] / 2; cy = sb['y'] + sb['h'] / 2
    ptr(pg, '#soloExit', 'pointerdown', cx, cy); ptr(pg, '#soloExit', 'pointermove', cx, cy - 22); pg.wait_for_timeout(250)
    ok('deslizar la rayita hacia arriba saca las barras', pan()['solo'] == 0 and box(pg, '#tools')['disp'] != 'none')
    # deslizar la barra de arriba hacia arriba
    tp = box(pg, '#top'); cx = tp['x'] + 195; cy = tp['y'] + tp['h'] - 4
    ptr(pg, '#top', 'pointerdown', cx, cy); ptr(pg, '#top', 'pointermove', cx + 3, cy - 40); pg.wait_for_timeout(250)
    ok('deslizar la barra de arriba hacia arriba también', pan()['solo'] == 1)
    # persiste al recargar
    pg.reload(); pg.wait_for_timeout(900)
    ok('al volver a abrir sigue «Solo plano»', pan()['solo'] == 1 and box(pg, '#tools')['disp'] == 'none')
    # herramienta activa: la ficha de abajo
    api("window.__plano.soloSet(true)")
    ok('con Mover no hay ficha de herramienta', box(pg, '#soloTool')['disp'] == 'none')
    api("document.getElementById('stage')") ; api("(()=>{window.__plano.fanAt(100,300);window.__plano.fanPick('wall')})()"); pg.wait_for_timeout(120)
    ok('con Pared activa sale «Pared ✕» junto a la rayita', box(pg, '#soloTool')['disp'] != 'none' and 'Pared' in api("document.getElementById('soloTool').textContent"), api("document.getElementById('soloTool').textContent"))
    pg.click('#soloTool'); pg.wait_for_timeout(100)
    ok('tocar la ficha vuelve a Mover', api("window.__plano.get().tool") == 'select' and box(pg, '#soloTool')['disp'] == 'none')
    # lista: vuelve la barra de arriba
    api("document.getElementById('tabList').click()"); pg.wait_for_timeout(200)
    ok('en la Lista se ve la barra de arriba aunque esté en «Solo plano»', box(pg, '#top')['disp'] != 'none')
    api("document.getElementById('tabPlan').click()"); pg.wait_for_timeout(200)
    ok('y al volver al plano sigue sin barras', box(pg, '#top')['disp'] == 'none')
    # menú ⋯ (hay que sacar las barras para verlo)
    api("window.__plano.soloSet(false)"); pg.wait_for_timeout(150)
    pg.click('#bMenu'); pg.wait_for_timeout(100)
    pg.click('#menu button:has-text("Solo el plano")'); pg.wait_for_timeout(250)
    ok('el menú ⋯ tiene «Solo el plano»', pan()['solo'] == 1)
    api("window.__plano.soloSet(false)"); pg.wait_for_timeout(150)

    # ---------- el botón «Solo plano» a la vista, arriba a la derecha del plano (junto a Recorrido y Capas)
    sb, rb, lb = box(pg, '#soloBtn'), box(pg, '#recBtn'), box(pg, '#layBtn')
    ok('hay un botón «Solo plano» a la vista', sb and sb['disp'] != 'none' and api("document.getElementById('soloBtn').textContent") == 'Solo plano', sb)
    ok('cabe en 390 px junto a Recorrido y Capas, sin encimarse', sb['x'] >= 0 and sb['x'] + sb['w'] <= rb['x'] + 0.5 and rb['x'] + rb['w'] <= lb['x'] + 0.5 and lb['x'] + lb['w'] <= 390.5, (sb, rb, lb))
    ok('es cómodo de tocar (alto >= 30 px)', sb['h'] >= 30, sb['h'])
    ok('nada lo tapa', api("([x,y])=>{const el=document.elementFromPoint(x,y);return !!el&&el.id==='soloBtn'}", [sb['x'] + sb['w'] / 2, sb['y'] + sb['h'] / 2]))
    pg.click('#soloBtn'); pg.wait_for_timeout(250)
    ok('tocarlo deja solo el plano y el botón queda encendido, con el mismo nombre', pan()['solo'] == 1 and box(pg, '#tools')['disp'] == 'none' and box(pg, '#top')['disp'] == 'none'
       and api("document.getElementById('soloBtn').textContent") == 'Solo plano' and api("document.getElementById('soloBtn').getAttribute('aria-pressed')") == 'true' and api("document.getElementById('soloBtn').classList.contains('on')"))
    sb2 = box(pg, '#soloBtn')
    ok('con las barras escondidas el botón sigue a la vista y nada lo tapa', sb2['disp'] != 'none' and sb2['y'] < 120
       and api("([x,y])=>{const el=document.elementFromPoint(x,y);return !!el&&el.id==='soloBtn'}", [sb2['x'] + sb2['w'] / 2, sb2['y'] + sb2['h'] / 2]), sb2)
    e.shot('pan_solo_btn')
    pg.click('#soloBtn'); pg.wait_for_timeout(250)
    ok('tocarlo otra vez saca las barras y vuelve a decir «Solo plano»', pan()['solo'] == 0 and box(pg, '#tools')['disp'] != 'none' and box(pg, '#top')['disp'] != 'none'
       and api("document.getElementById('soloBtn').textContent") == 'Solo plano' and api("document.getElementById('soloBtn').getAttribute('aria-pressed')") == 'false')
    api("window.__plano.soloSet(true)"); pg.wait_for_timeout(150)
    ok('si se entra por otro camino (gesto, menú) el botón también se enciende', api("document.getElementById('soloBtn').getAttribute('aria-pressed')") == 'true' and api("document.getElementById('soloBtn').textContent") == 'Solo plano')
    api("window.__plano.soloSet(false)"); pg.wait_for_timeout(150)
    api("document.getElementById('tabList').click()"); pg.wait_for_timeout(150)
    ok('en la Lista no estorba (el plano está oculto)', box(pg, '#soloBtn')['disp'] == 'none' or box(pg, '#soloBtn')['w'] == 0 or not api("(()=>{const r=document.getElementById('soloBtn').getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(document.getElementById('viewPlan')).display!=='none'})()"))
    api("document.getElementById('tabPlan').click()"); pg.wait_for_timeout(150)

    # ---------- tarjeta de la pieza recogible
    api("window.__plano.load(%s)" % json.dumps(json.dumps(json.loads(api("JSON.stringify(window.__plano.get().S)")))) ); pg.wait_for_timeout(200)
    S = e.S()
    sym = S['syms'][0]['id']
    api("(id)=>window.__plano.selone('sym',id)".replace("(id)=>", "") if False else "window.__plano.selone('sym','%s')" % sym); pg.wait_for_timeout(250)
    i0 = box(pg, '#insp')
    ok('la tarjeta tiene la flechita de recoger', box(pg, '#insp .xp') is not None, i0)
    pg.click('#insp .xp'); pg.wait_for_timeout(200)
    i1 = box(pg, '#insp')
    ok('recogida: queda en una fila (%.0f → %.0f px)' % (i0['h'], i1['h']), i1['h'] < 64 and i1['h'] < i0['h'] - 50, (i0['h'], i1['h']))
    vis = api("[...document.querySelectorAll('#insp > *')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.className+':'+e.textContent.trim().slice(0,12))")
    ok('queda a la vista el título, «Girar» y «Borrar»', any('Girar' in v for v in vis) and any('Borrar' in v for v in vis), vis)
    ok('se guarda', json.loads(api("localStorage.getItem('plano-editor-v1-pantalla')")).get('min') == 1)
    n0 = len(e.S()['syms'])
    pg.click('#insp .bt:has-text("Girar")'); pg.wait_for_timeout(120)
    pg.click('#insp .bt:has-text("Borrar")'); pg.wait_for_timeout(200)
    ok('recogida se puede girar y borrar', len(e.S()['syms']) == n0 - 1)
    api("window.__plano.selone('sym','%s')" % e.S()['syms'][0]['id']); pg.wait_for_timeout(200)
    ok('la siguiente pieza también sale recogida', box(pg, '#insp')['h'] < 64)
    pg.click('#insp .xp'); pg.wait_for_timeout(200)
    ok('la flecha otra vez la abre', box(pg, '#insp')['h'] > i1['h'] + 50)
    api("window.__plano.selone('sym','%s')" % e.S()['syms'][0]['id'])

    # ---------- mientras se arrastra, lo que flota se aclara
    api("window.__plano.blank()"); pg.wait_for_timeout(200)
    stg = box(pg, '#stage'); cx = stg['x'] + stg['w'] / 2; cy = stg['y'] + stg['h'] / 2
    ptr(pg, '#stage', 'pointerdown', cx, cy); ptr(pg, '#stage', 'pointermove', cx + 3, cy + 3)
    ok('un toque casi quieto no atenúa nada', not pan()['busy'])
    ptr(pg, '#stage', 'pointermove', cx + 30, cy + 20)
    ok('al arrastrar se atenúan los botones flotantes', pan()['busy'] and api("document.getElementById('viewPlan').classList.contains('busy')"))
    ptr(pg, '#stage', 'pointerup', cx + 30, cy + 20); pg.wait_for_timeout(80)
    ok('al soltar vuelven', not pan()['busy'])

    # ---------- abanico con el dedo
    api("window.__plano.setView(425,550,0.8)"); pg.wait_for_timeout(120)
    stg = box(pg, '#stage'); cx = stg['x'] + stg['w'] / 2; cy = stg['y'] + stg['h'] / 2
    ns0 = len(e.S()['syms'])
    ptr(pg, '#stage', 'pointerdown', cx, cy); pg.wait_for_timeout(300)
    ok('a los 0.3 s todavía no sale', not pan()['open'])
    pg.wait_for_timeout(450)
    P = pan()
    ok('mantener presionado un punto vacío abre el abanico', P['open'], P)
    ok('7 opciones: Atrás, Mover, 4 herramientas y Solo plano', P['items'][:2] == ['undo', 'select'] and P['items'][-1] == 'bars' and len(P['items']) == 7, P['items'])
    ok('las 4 de siempre al principio: pared, toma, luz, interruptor', P['items'][2:6] == ['wall', 't120', 'luz', 'sw'], P['items'])
    rs = api("[...document.querySelectorAll('#fan .fi')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
    ok('todas las opciones caben en el plano', all(r[0] >= stg['x'] - 1 and r[2] <= stg['x'] + stg['w'] + 1 and r[1] >= stg['y'] - 1 and r[3] <= stg['y'] + stg['h'] + 1 for r in rs), rs)
    ok('ninguna tapa a otra (separadas ≥ 52 px)', all(((a[0] + a[2]) / 2 - (b[0] + b[2]) / 2) ** 2 + ((a[1] + a[3]) / 2 - (b[1] + b[3]) / 2) ** 2 >= 52 ** 2 for i, a in enumerate(rs) for b in rs[i + 1:]))
    ok('el dedo no cayó sobre ninguna opción', all(not (r[0] <= cx <= r[2] and r[1] <= cy <= r[3]) for r in rs))
    # deslizar hasta «Luz» sin levantar el dedo
    luz = api("(()=>{const b=document.querySelector('#fan [data-k=luz]').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()")
    ptr(pg, '#stage', 'pointermove', luz[0] - 20, luz[1] + 30); ptr(pg, '#stage', 'pointermove', luz[0], luz[1])
    ok('al pasar el dedo por «Luz» se marca', api("document.querySelector('#fan .fi.hot')?.dataset.k") == 'luz', pan())
    ptr(pg, '#stage', 'pointerup', luz[0], luz[1]); pg.wait_for_timeout(200)
    ok('soltando encima se elige y se cierra', not pan()['open'] and api("document.getElementById('fan')") is None)
    S = e.S(); new = S['syms'][-1] if len(S['syms']) == ns0 + 1 else None
    wx, wy = cx, cy
    w = api("(()=>{const v=window.__plano.get().view;const r=document.getElementById('stage').getBoundingClientRect();return [v.cx+(%f-r.left-r.width/2)/v.k, v.cy+(%f-r.top-r.height/2)/v.k]})()" % (cx, cy))
    ok('puso una luz justo donde estaba el dedo', new and new['t'] == 'luz' and abs(new['x'] - w[0]) <= 3 and abs(new['y'] - w[1]) <= 3, (new, w))
    G = api("window.__plano.get()")
    ok('queda con Mover y la luz elegida', G['tool'] == 'select' and G['sel'] and G['sel']['id'] == (new or {}).get('id'), (G['tool'], G['sel']))
    # abanico: soltar sin elegir deja abierto para tocar
    ptr(pg, '#stage', 'pointerdown', cx - 60, cy + 60); pg.wait_for_timeout(750)
    ok('se vuelve a abrir en otro punto', pan()['open'])
    ptr(pg, '#stage', 'pointerup', cx - 60, cy + 60); pg.wait_for_timeout(100)
    ok('levantando el dedo sin elegir queda abierto', pan()['open'])
    pg.click('#fan [data-k=wall]'); pg.wait_for_timeout(150)
    ok('se toca «Pared»: es la herramienta y el abanico se cierra', api("window.__plano.get().tool") == 'wall' and not pan()['open'])
    ok('«Pared» pasa a la cabeza de las recientes', pan()['fan'][0] == 'wall', pan()['fan'])
    ok('las recientes se guardan', json.loads(api("localStorage.getItem('plano-editor-v1-pantalla')")).get('fan', [None])[0] == 'wall')
    # con Pared (herramienta de dibujar) no sale el abanico con el dedo
    ptr(pg, '#stage', 'pointerdown', cx, cy - 80); pg.wait_for_timeout(750)
    ok('con Pared activa mantener presionado no abre el abanico', not pan()['open'])
    ptr(pg, '#stage', 'pointerup', cx, cy - 80); pg.wait_for_timeout(80)
    # las herramientas elegidas en la barra también pasan a las recientes
    pg.evaluate("document.querySelector('#tools [data-tool=dim]').click()"); pg.wait_for_timeout(60)
    pg.evaluate("document.querySelector('#tools [data-tool=select]').click()"); pg.wait_for_timeout(80)
    api("window.__plano.fanAt(%f,%f)" % (cx, cy)); pg.wait_for_timeout(100)
    ok('«Medida» elegida en la barra aparece primero en el abanico', pan()['items'][2:4] == ['dim', 'wall'], pan()['items'])
    api("window.__plano.fanClose()")
    # moverse antes de tiempo = desplazar, no abanico
    v0 = api("window.__plano.get().view")
    ptr(pg, '#stage', 'pointerdown', cx, cy + 100); ptr(pg, '#stage', 'pointermove', cx + 4, cy + 104); ptr(pg, '#stage', 'pointermove', cx + 40, cy + 120); pg.wait_for_timeout(750)
    v1 = api("window.__plano.get().view")
    ok('si el dedo se mueve, desplaza y no abre el abanico', not pan()['open'] and (abs(v1['cx'] - v0['cx']) > 10), (v0['cx'], v1['cx']))
    ptr(pg, '#stage', 'pointerup', cx + 40, cy + 120); pg.wait_for_timeout(80)
    # dos dedos cancelan
    ptr(pg, '#stage', 'pointerdown', cx, cy + 100, pid=11); ptr(pg, '#stage', 'pointerdown', cx + 60, cy + 100, pid=12); pg.wait_for_timeout(750)
    ok('con dos dedos (zoom) no se abre', not pan()['open'])
    ptr(pg, '#stage', 'pointerup', cx, cy + 100, pid=11); ptr(pg, '#stage', 'pointerup', cx + 60, cy + 100, pid=12); pg.wait_for_timeout(80)
    # cerca del borde de arriba: el abanico se acomoda hacia abajo
    api("window.__plano.setView(425,700,0.8)"); pg.wait_for_timeout(120)
    ptr(pg, '#stage', 'pointerdown', stg['x'] + 40, stg['y'] + 18); pg.wait_for_timeout(750)
    rs = api("[...document.querySelectorAll('#fan .fi')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
    ok('pegado a la esquina de arriba también cabe', pan()['open'] and all(r[0] >= stg['x'] - 1 and r[2] <= stg['x'] + stg['w'] + 1 and r[1] >= stg['y'] - 1 and r[3] <= stg['y'] + stg['h'] + 1 for r in rs), rs)
    ptr(pg, '#stage', 'pointerup', stg['x'] + 40, stg['y'] + 18); pg.wait_for_timeout(80)
    # tocar fuera lo cierra
    pg.mouse.click(stg['x'] + stg['w'] - 12, stg['y'] + stg['h'] - 12); pg.wait_for_timeout(120)
    ok('tocar fuera cierra el abanico', not pan()['open'])
    # Atrás
    n1 = len(e.S()['syms'])
    api("window.__plano.fanAt(%f,%f)" % (cx, cy)); pg.wait_for_timeout(100)
    pg.click('#fan [data-k=undo]'); pg.wait_for_timeout(150)
    ok('«Atrás» del abanico deshace lo último', len(e.S()['syms']) == n1 - 1, (n1, len(e.S()['syms'])))
    # toma colocada y «Solo plano» desde el abanico
    api("window.__plano.fanAt(%f,%f)" % (cx, cy)); pg.wait_for_timeout(100)
    pg.click('#fan [data-k=bars]'); pg.wait_for_timeout(250)
    ok('«Solo plano» del abanico', pan()['solo'] == 1 and box(pg, '#tools')['disp'] == 'none')
    # en Solo plano el abanico sigue y ofrece «Barras»
    api("window.__plano.fanAt(%f,%f)" % (cx, cy)); pg.wait_for_timeout(100)
    ok('en «Solo plano» la última opción dice «Barras»', 'Barras' in api("document.querySelector('#fan [data-k=bars]').textContent"))
    pg.click('#fan [data-k=bars]'); pg.wait_for_timeout(250)
    ok('y las saca', pan()['solo'] == 0)
    # texto y ventana desde el abanico
    api("window.__plano.room(4,3)"); pg.wait_for_timeout(250)
    nt = len(e.S()['txts'])
    api("window.__plano.fanAt(%f,%f)" % (cx, cy)); pg.wait_for_timeout(100)
    api("window.__plano.fanPick('luz')"); pg.wait_for_timeout(100)
    ok('una luz desde el abanico queda puesta y seleccionada', e.S()['syms'][-1]['t'] == 'luz' and api("window.__plano.get().sel").get('kind') == 'sym')
    ok('sin errores de JavaScript', not e.errs, e.errs)
    e.close()

    # ---------- computadora: clic derecho
    e = Ed(p, mobile=False, w=1280, h=800).open(900)
    pg = e.pg
    pan = lambda: pg.evaluate("window.__plano.pan()")
    ok('en pantalla ancha las barras salen normales', not pan()['cp'] and pan()['solo'] == 0, pan())
    sbw, rbw = box(pg, '#soloBtn'), box(pg, '#recBtn')
    ok('en pantalla ancha el botón «Solo plano» también está a la vista, junto a Recorrido', sbw['disp'] != 'none' and sbw['x'] + sbw['w'] <= rbw['x'] + 0.5 and abs(sbw['y'] - rbw['y']) < 1.5, (sbw, rbw))
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    stg = box(pg, '#stage'); cx = stg['x'] + stg['w'] / 2; cy = stg['y'] + stg['h'] / 2
    pg.mouse.click(cx, cy); pg.wait_for_timeout(120)
    ok('un clic normal no abre nada', not pan()['open'])
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.wait_for_timeout(800); pg.mouse.up(); pg.wait_for_timeout(100)
    ok('con el ratón, mantener presionado no abre el abanico', not pan()['open'])
    pg.mouse.click(cx, cy, button='right'); pg.wait_for_timeout(150)
    ok('clic derecho en un punto vacío abre el abanico', pan()['open'], pan())
    pg.click('#fan [data-k=wall]'); pg.wait_for_timeout(120)
    ok('se elige «Pared» con un clic', pg.evaluate("window.__plano.get().tool") == 'wall' and not pan()['open'])
    pg.mouse.click(cx, cy, button='right'); pg.wait_for_timeout(150)
    ok('con Pared activa el clic derecho también abre el abanico', pan()['open'])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    ok('Esc lo cierra', not pan()['open'])
    # arrastrar con el derecho sigue desplazando
    v0 = pg.evaluate("window.__plano.get().view")
    pg.mouse.move(cx, cy); pg.mouse.down(button='right')
    for i in range(1, 7): pg.mouse.move(cx + i * 9, cy + i * 4)
    pg.mouse.up(button='right'); pg.wait_for_timeout(100)
    v1 = pg.evaluate("window.__plano.get().view")
    ok('arrastrar con el botón derecho sigue desplazando y no abre el abanico', not pan()['open'] and abs(v1['cx'] - v0['cx']) > 5, (v0['cx'], v1['cx']))
    ok('sin errores de JavaScript (computadora)', not e.errs, e.errs)
    e.shot('pan_pc')
    e.close()
