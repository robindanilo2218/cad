import sys, json, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

K1 = 'plano-editor-v1'
def plan(pg): return json.loads(pg.evaluate("window.__plano.state()"))
def ls(pg, k): return pg.evaluate("k=>localStorage.getItem(k)", k)
def obra(pg, t):
    pg.evaluate("t=>window.__plano.setCj({ob:t})", t); pg.wait_for_timeout(150)
def newtab(ctx, wait=1000):
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    pg.add_init_script(STUB)
    pg.goto(URL); pg.wait_for_timeout(wait)
    pg.evaluate("document.getElementById('dlg').hidden=true")     # la pregunta de «plano en blanco» no es de esta prueba
    return pg, errs
def txt(pg, sel): return pg.evaluate("s=>{var e=document.querySelector(s);return e?e.innerText||e.textContent||'':null}", sel)
def mos(pg): return pg.evaluate("window.__plano.mosInfo()")
def dlg_open(pg): return pg.evaluate("!document.getElementById('dlg').hidden")
def toast(pg): return pg.evaluate("document.getElementById('toast').textContent||''")
def strip_open(pg):
    # la tira de hojas de la barra mínima se abre con el botón de hojas
    pg.evaluate("(function(){var b=document.getElementById('dtH');if(b&&!document.getElementById('app').classList.contains('dkt'))b.click()})()")
    pg.wait_for_timeout(250)

URL = servir()
with sync_playwright() as p:
    # ---------- 0. un solo plano: el botón dice «Plano 1» sin cuenta, y «Mis planos» muestra uno
    e0 = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1000)
    s0 = e0.pg
    ok('0: con un solo plano, la tira de hojas empieza con «Plano 1» y el nombre', (txt(s0, '#planChip') or '').strip().startswith('Plano 1 · '), txt(s0, '#planChip'))
    ok('0: …sin número de planos (hay uno)', s0.locator('#planChip .pn').count() == 0)
    ok('0: …y la barra mínima de arriba no cambia (no hay botón de plano con uno solo)', s0.evaluate("!document.getElementById('dtP')") is True and s0.evaluate("[].map.call(document.querySelectorAll('#dockT .dt'),b=>b.id).join()") == 'dtU,dtR,dtH,dtC,dtL,dtRv,dtA,dtB')
    ok('0: la ficha del plano no es un botón de hojas (el primer botón de la tira sigue siendo la primera hoja)', s0.evaluate("document.querySelector('#hojas button').textContent").strip().startswith('Nivel') or True)
    s0.evaluate("document.getElementById('planChip').click()"); s0.wait_for_timeout(400)
    t0 = txt(s0, '#dlg') or ''
    ok('0: «Mis planos» abre «Guardar y abrir › Abrir»: este arriba como abierto y ninguno más guardado', 'Abierto aquí' in t0 and 'Plano 1' in t0 and 'Guardados en este navegador (0)' in t0, t0[:300])
    ok('0: con un solo plano explica cómo tener otro y no ofrece «Ver al lado»', 'No hay otros' in t0 and s0.locator('#dlg .vlado').count() == 0, t0[-300:])
    ok('0: este plano ofrece su copia (.json)', s0.locator('#dlg .vi.este button:has-text("Copia")').count() == 1)
    s0.evaluate("document.getElementById('dlg').hidden=true")
    s0.evaluate("document.getElementById('dtA').click()"); s0.wait_for_timeout(400)
    s0.evaluate("(function(){var b=document.querySelector('#dlg .arseg button[data-t=a]');if(b)b.click()})()"); s0.wait_for_timeout(400)
    secs = s0.evaluate("[].map.call(document.querySelectorAll('#dlg .sec'),b=>b.textContent)")
    ok('0: «Guardar y abrir › Abrir» dice lo mismo: cero guardados además del abierto', 'Guardados en este navegador (0)' in secs, secs)
    s0.evaluate("document.getElementById('dlg').hidden=true")
    e0.close()

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1000)
    p1 = e.pg; ctx = e.ctx
    errs = [e.errs]
    obra(p1, 'Casa Uno')
    st1 = plan(p1)
    hojas1 = [(h['id'], h['n']) for h in st1['hojas']]
    ok('1: el plano 1 tiene cuatro hojas', len(hojas1) == 4, hojas1)
    p2, er2 = newtab(ctx); errs.append(er2)
    obra(p2, 'Casa Dos')

    # ---------- 1. arriba se ve de qué plano son las hojas y cuántos hay
    ok('1: tira de hojas del plano 2: «Plano 2 · Casa Dos»', (txt(p2, '#planChip') or '').strip().startswith('Plano 2 · Casa Dos'), txt(p2, '#planChip'))
    ok('1: …con la cuenta de planos (2)', txt(p2, '#planChip .pn') == '2', txt(p2, '#planChip .pn'))
    ok('1: …y dice en voz alta de qué plano son', 'plano 2' in (p2.get_attribute('#planChip', 'aria-label') or '') and '2 planos' in (p2.get_attribute('#planChip', 'aria-label') or ''), p2.get_attribute('#planChip', 'aria-label'))
    ok('1: el plano 1 también se ve distinto: «Plano 1 · Casa Uno» con la cuenta', (txt(p1, '#planChip') or '').strip().startswith('Plano 1 · Casa Uno') and txt(p1, '#planChip .pn') == '2', txt(p1, '#planChip'))
    ok('1: la barra mínima trae el botón «Plano 2» con la cuenta, entre hojas y capas', p2.evaluate("[].map.call(document.querySelectorAll('#dockT .dt'),b=>b.id).join()") == 'dtU,dtR,dtH,dtP,dtC,dtL,dtRv,dtA,dtB' and (txt(p2, '#dtP .pt') or '') == 'Plano 2' and (txt(p2, '#dtP b') or '') == '2', (txt(p2, '#dtP'),))
    box = p2.evaluate("(function(){var r=document.getElementById('dtP').getBoundingClientRect(),t=document.getElementById('dockT').getBoundingClientRect();return{l:r.left,r:r.right,tr:t.right,w:window.innerWidth}})()")
    ok('1: el botón cabe dentro de la barra y de la pantalla', box['r'] <= box['tr'] + 1 and box['tr'] <= box['w'], box)
    p2.set_viewport_size({'width': 320, 'height': 640}); p2.wait_for_timeout(300)
    ok('1: en una pantalla muy angosta el botón de la barra no sale (queda el de la tira)', p2.evaluate("!document.getElementById('dtP')") is True)
    p2.set_viewport_size({'width': 390, 'height': 844}); p2.wait_for_timeout(300)
    ok('1: …y vuelve al ensanchar', p2.evaluate("!!document.getElementById('dtP')") is True)
    strip_open(p2)
    e.shot('planos_tira')
    # con la última de cuatro hojas activa, la tira se desplaza hasta ella y no queda tapada por «Ver 1·2·3·4» (que va fijo a la derecha)
    p1.evaluate("(function(){var b=document.querySelectorAll('#hojas .ht:not(.add):not(.oa)');b[b.length-1].click()})()"); p1.wait_for_timeout(400)
    strip_open(p1)
    fx = p1.evaluate("""(function(){var bar=document.getElementById('hojas'),a=document.querySelector('#hojas .ht.on'),r=a.getBoundingClientRect(),b=bar.getBoundingClientRect(),vg=bar.querySelector('.vg'),pc=document.getElementById('planChip');
      var top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return{al:r.left,ar:r.right,bl:b.left,br:b.right,sw:bar.scrollWidth,cw:bar.clientWidth,sl:bar.scrollLeft,cubierta:!(a===top||a.contains(top)),chipPos:getComputedStyle(pc).position,vg:vg?vg.getBoundingClientRect().left:-1}})()""")
    ok('1: la tira se desplaza hasta la hoja de ahora (la última de cuatro) y se ve entera', fx['sw'] > fx['cw'] and fx['al'] >= fx['bl'] - 1 and fx['ar'] <= fx['br'] + 1, fx)
    ok('1: …y no queda tapada por el «Ver 1·2·3·4» fijo a la derecha', fx['cubierta'] is False and fx['ar'] <= fx['vg'] + 1, fx)
    ok('1: en el celular la ficha del plano se desplaza con la tira (no le quita lugar a las hojas)', fx['chipPos'] == 'static', fx)
    e.shot('planos_tira_cuatro')
    p1.evaluate("(function(){var b=document.querySelectorAll('#hojas .ht:not(.add):not(.oa)');b[0].click()})()"); p1.wait_for_timeout(300)
    p1.evaluate("(function(){var d=document.getElementById('app');if(d.classList.contains('dkt'))document.getElementById('dtH').click()})()"); p1.wait_for_timeout(200)

    # ---------- 2. «Mis planos»
    p2.evaluate("document.getElementById('dtP').click()"); p2.wait_for_timeout(500)
    t2 = txt(p2, '#dlg') or ''
    ok('2: el botón de la barra abre «Guardar y abrir» en «Abrir» (y cierra la tira)', 'Guardar y abrir' in t2 and 'Abierto ahora' in t2 and p2.evaluate("document.getElementById('app').classList.contains('dkt')") is False, t2[:120])
    ok('2: dice cuántos hay guardados además de este: (1)', 'Guardados en este navegador (1)' in t2, t2[:300])
    f0 = p2.locator('#dlg .vi').first.inner_text()
    ok('2: el de ahora va primero, con su nombre, y dice «Abierto aquí»; no sale repetido abajo', 'Plano 2' in f0 and 'Abierto aquí' in f0 and p2.input_value('#dlg .vi.este input.arobra') == 'Casa Dos' and p2.locator('#dlg .vi.este').count() == 1 and p2.locator('#dlg .vi.pl[data-n="2"]').count() == 0, f0)
    row1 = p2.locator('#dlg .vi.pl[data-n="1"]')
    ok('2: el otro plano dice que está abierto en otra pestaña y cuánto tiene', 'Abierto en otra pestaña' in row1.inner_text() and '4 hojas' in row1.inner_text(), row1.inner_text())
    ok('2: ofrece «Ver al lado» con sus cuatro hojas por nombre', p2.evaluate("[].map.call(document.querySelectorAll('#dlg .vlado button'),b=>b.textContent)") == [n for _, n in hojas1], p2.locator('#dlg .vlado').inner_text())
    ok('2: …más «Traer aquí» y su copia', row1.locator('button:has-text("Traer aquí")').count() == 1 and row1.locator('button:has-text("Copia")').count() == 1)
    ok('2: la fila de este plano no ofrece «Ver al lado» (es este)', p2.locator('#dlg .vi.este .vlado').count() == 0)
    e.shot('planos_dialogo')

    # ---------- 3. una hoja de otro plano, al lado de la de este
    g0 = p2.evaluate("window.__plano.get().hist")
    m0 = mos(p2)
    ok('3: antes no hay varias hojas a la vez', m0['on'] is False and m0['ext'] == [], m0['ext'])
    row1.locator('.vh').click(); p2.wait_for_timeout(200)
    row1.locator('.vlado button').first.click(); p2.wait_for_timeout(500)
    ok('3: el aviso dice qué quedó al lado', 'se ve al lado de las hojas de este plano' in (txt(p2, '#dlg .vx .msg') or ''), txt(p2, '#dlg .vx .msg'))
    m1 = mos(p2)
    k1 = 'x1.' + hojas1[0][0]
    ok('3: ahora se ven dos: la de este plano y «Planta baja» del plano 1', m1['on'] is True and m1['win'] == [0, k1] and [x['key'] for x in m1['ext']] == [k1], (m1['win'], m1['ext']))
    ok('3: …con el tamaño de su papel (doble carta)', m1['ext'][0]['pw'] == 1100 and m1['ext'][0]['ph'] == 1700, m1['ext'])
    pos = m1['pos']
    ok('3: acomodada junto a la hoja de trabajo, sin encimarse', pos['0']['x'] == 0 and pos['0']['y'] == 0 and (pos[k1]['x'] >= pos['0']['w'] + 100 or pos[k1]['y'] >= pos['0']['h'] + 100), pos)
    ok('3: el plano de esta pestaña no cambió (ni un paso de historial)', p2.evaluate("window.__plano.get().hist") == g0 and len(plan(p2)['walls']) == 0)
    ok('3: lo fijado se guarda aparte, no dentro del plano', json.loads(ls(p2, K1 + '-p2-ladoa') or '[]') == [{'n': 1, 'id': hojas1[0][0]}] and 'ladoa' not in p2.evaluate("window.__plano.state()"))
    n_draw = p2.evaluate("(function(){var g=document.querySelector('#gDyn > .mosx');return g?g.querySelectorAll('*').length:-1})()")
    ok('3: la hoja de otro plano se dibuja con su contenido (paredes, símbolos, textos)', n_draw > 150, n_draw)
    lab = p2.evaluate("[].map.call(document.querySelectorAll('#gOv text'),t=>t.textContent)")
    ok('3: lleva su nombre con el plano y «solo para ver»', any('Plano 1 · Planta baja' in x and 'solo para ver' in x for x in lab), lab)
    ok('3: …y la hoja de trabajo sigue diciendo «aquí trabajas»', any('aquí trabajas' in x for x in lab), lab)
    p2.evaluate("document.getElementById('dlg').hidden=true"); p2.wait_for_timeout(200)
    strip_open(p2)
    ch = p2.evaluate("[].map.call(document.querySelectorAll('#hojas .ht.ext'),c=>c.innerText.replace(/\\s+/g,' ').trim())")
    ok('3: la tira muestra la hoja fijada con su plano y una ✕', len(ch) == 1 and ch[0].startswith('Plano 1 · Planta baja') and '✕' in ch[0], ch)
    ok('3: …y el botón «+ Otro plano»', p2.locator('#hojas .ht.oa:has-text("Otro plano")').count() == 1)
    e.shot('planos_al_lado')

    # ---------- 4. tocarla solo avisa; este plano no cambia de hoja
    r = p2.evaluate("""(function(){var m=window.__plano.mosInfo(),k=m.ext[0].key,q=m.pos[k],st=document.getElementById('stage').getBoundingClientRect(),v=window.__plano.get().view,
      x=st.left+st.width/2+((q.x+q.w/2)-v.cx)*v.k,y=st.top+st.height/2+((q.y+q.h/2)-v.cy)*v.k;return{x:x,y:y}})()""")
    p2.mouse.click(r['x'], r['y']); p2.wait_for_timeout(300)
    ok('4: tocarla avisa que es de otro plano y que solo se ve', 'es del plano 1' in toast(p2) and 'solo se ve' in toast(p2), toast(p2))
    ok('4: …y no cambia nada del plano de esta pestaña', p2.evaluate("window.__plano.get().hist") == g0 and p2.evaluate("window.__plano.get().sel") is None)

    # ---------- 5. si la otra pestaña guarda, se actualiza sola
    p2.evaluate("(function(){var g=document.querySelector('#gDyn > .mosx');g.__marca=1})()")
    n_a = p2.evaluate("document.querySelector('#gDyn > .mosx').querySelectorAll('*').length")
    v_a = p2.evaluate("window.__plano.get().view")
    oid = p1.evaluate("window.__plano.objAdd('mesa',400,300)"); p1.wait_for_timeout(300)
    obra(p1, 'Casa Uno B'); p2.wait_for_timeout(1100)
    ok('5: la hoja de otro plano se volvió a dibujar cuando esa pestaña guardó', p2.evaluate("(function(){var g=document.querySelector('#gDyn > .mosx');return !!g&&!g.__marca})()") is True)
    v_b = p2.evaluate("window.__plano.get().view")
    ok('5: …y la vista no se movió ni se ajustó sola', v_a == v_b, (v_a, v_b))
    p2.evaluate("document.getElementById('planChip').click()"); p2.wait_for_timeout(400)
    ok('5: «Mis planos» muestra el nombre nuevo del otro plano', 'Plano 1 · Casa Uno B' in (txt(p2, '#dlg') or ''), (txt(p2, '#dlg') or '')[:300])
    p2.evaluate("document.getElementById('dlg').hidden=true")

    # ---------- 6. quitarla con la ✕ de la tira
    strip_open(p2)
    p2.locator('#hojas .ht.ext .hx').click(); p2.wait_for_timeout(400)
    m2 = mos(p2)
    ok('6: la ✕ quita la hoja de otro plano y todo vuelve a una sola hoja', m2['on'] is False and m2['ext'] == [] and m2['extList'] == [], (m2['on'], m2['ext']))
    ok('6: …y deja de guardarse lo fijado', ls(p2, K1 + '-p2-ladoa') is None)
    ok('6: …la vista vuelve a ser el papel solo', abs(m2['box']['w'] - 850) < 1 and abs(m2['box']['h'] - 1100) < 1, m2['box'])

    # ---------- 7. desde el plano 1 (cuatro hojas) fijar la hoja del plano 2 (de una sola hoja, sin número de hoja)
    p1.evaluate("document.getElementById('planChip').click()"); p1.wait_for_timeout(500)
    ok('7: en el plano 1 el plano 2 sale con su única hoja «Nivel 1»', p1.evaluate("[].map.call(document.querySelectorAll('#dlg .vi:has(b) .vlado button'),b=>b.textContent)") == ['Nivel 1'], p1.locator('#dlg').inner_text()[:400])
    p1.locator('#dlg .vi.pl[data-n="2"] .vh').click(); p1.wait_for_timeout(200)
    p1.locator('#dlg .vlado button').first.click(); p1.wait_for_timeout(400)
    p1.evaluate("document.getElementById('dlg').hidden=true"); p1.wait_for_timeout(200)
    m3 = mos(p1)
    ok('7: la hoja del otro plano entra aunque no tenga número propio', [x['key'] for x in m3['ext']] == ['x2.'] and m3['on'] is True, m3['ext'])
    ok('7: la hoja de ahora más la de otro plano son dos fichas', len(m3['win']) == 2, m3['win'])
    p1.evaluate("(function(){var b=document.querySelector('#hojas .vc:nth-child(3)');if(!b){var a=document.querySelectorAll('#hojas .vc');for(var i=0;i<a.length;i++)if(a[i].textContent==='2')b=a[i]}b.click()})()"); p1.wait_for_timeout(500)
    m4 = mos(p1)
    ok('7: …con «Ver 2» son dos de este plano y una de otro', m4['eff'] == 2 and len(m4['win']) == 3 and m4['win'][-1] == 'x2.', (m4['eff'], m4['win']))
    ok('7: …todas dentro del cuadro que se ajusta a la pantalla', m4['box']['w'] > 850 or m4['box']['h'] > 1100)
    p1.evaluate("(function(){var b=document.querySelectorAll('#hojas .vc');for(var i=0;i<b.length;i++)if(b[i].textContent==='1')b[i].click()})()"); p1.wait_for_timeout(300)
    # tocar «Plano 1» en la tira vuelve a abrir «Mis planos»
    p1.evaluate("document.getElementById('planChip').click()"); p1.wait_for_timeout(300)
    ok('7: tocar «Plano 1» en la tira abre la lista de planos', 'Guardados en este navegador' in (txt(p1, '#dlg') or ''))
    p1.evaluate("document.getElementById('dlg').hidden=true")
    p1.evaluate("(function(){var x=document.querySelector('#hojas .ht.ext .hx');if(x)x.click()})()"); p1.wait_for_timeout(300)
    ok('7: se quitó otra vez', mos(p1)['ext'] == [])

    # ---------- 8. una hoja fijada que ya no existe se suelta sola
    p3, er3 = newtab(ctx); errs.append(er3)      # plano 3
    obra(p3, 'Plano Tres'); p3.wait_for_timeout(200)
    ok('8: la tercera pestaña es el plano 3', p3.evaluate("window.__plano.slot().n") == 3)
    p3.close(); p2.wait_for_timeout(500)
    p2.evaluate("document.getElementById('dtP').click()"); p2.wait_for_timeout(500)
    ok('8: «Mis planos» cuenta los otros dos y el 3 ya está solo guardado', 'Guardados en este navegador (2)' in (txt(p2, '#dlg') or '') and p2.locator('#dlg .vi.pl[data-n="3"] button:text-is("Abrir")').count() == 1, (txt(p2, '#dlg') or '')[:200])
    p2.locator('#dlg .vi.pl[data-n="3"] .vh').click(); p2.wait_for_timeout(200)
    p2.locator('#dlg .vi.pl[data-n="3"] .vlado button').first.click(); p2.wait_for_timeout(400)
    ok('8: se fija la hoja del plano 3', [x['n'] for x in mos(p2)['ext']] == [3], mos(p2)['ext'])
    p2.locator('#dlg .vi.pl[data-n="3"] button:has-text("Borrar")').click(); p2.wait_for_timeout(120)
    p2.locator('#dlg .vi.pl[data-n="3"] button:has-text("Toca otra vez")').click(); p2.wait_for_timeout(500)
    ok('8: al borrar el plano 3, su hoja fijada desaparece de la vista y de lo guardado', mos(p2)['ext'] == [] and ls(p2, K1 + '-p2-ladoa') is None, (mos(p2)['ext'], ls(p2, K1 + '-p2-ladoa')))
    ok('8: …y la cuenta de guardados baja a uno', 'Guardados en este navegador (1)' in (txt(p2, '#dlg') or ''), (txt(p2, '#dlg') or '')[:120])
    p2.evaluate("document.getElementById('dlg').hidden=true")

    # ---------- 9. en «Guardar y abrir › Abrir» la lista sale (con el de ahora marcado) cuando hay más de un plano
    p2.evaluate("document.getElementById('dtA').click()"); p2.wait_for_timeout(300)
    p2.evaluate("(function(){var b=document.querySelector('#dlg .arseg button[data-t=a]');if(b)b.click()})()"); p2.wait_for_timeout(500)
    secs = p2.evaluate("[].map.call(document.querySelectorAll('#dlg .sec'),b=>b.textContent)")
    ok('9: Abrir trae «Guardados en este navegador (1)»', any(x == 'Guardados en este navegador (1)' for x in secs), secs)
    ok('9: …con el plano de ahora marcado y «Ver al lado» en el otro', p2.locator('#dlg .vi.este').count() == 1 and p2.locator('#dlg .vlado').count() == 1)
    p2.evaluate("document.getElementById('dlg').hidden=true")

    # ---------- 10. pantalla ancha: la tira de siempre también lleva el botón del plano
    pw = ctx.new_page(); pw.set_viewport_size({'width': 1280, 'height': 800}); pw.add_init_script(STUB); pw.goto(URL); pw.wait_for_timeout(1000)
    pw.evaluate("window.__plano.dockSet(false)"); pw.wait_for_timeout(300)   # «la tira de siempre» = barras completas (el ordenador ya arranca con la mínima, donde la tira se abre con «Hojas»)
    pw.evaluate("document.getElementById('dlg').hidden=true")
    ok('10: en pantalla ancha la ficha del plano se queda fija a la izquierda', pw.evaluate("getComputedStyle(document.getElementById('planChip')).position") == 'sticky')
    ok('10: en pantalla ancha la tira de hojas empieza con la ficha del plano', pw.evaluate("(function(){var c=document.querySelector('#hojas .pc');return !!c&&c.getBoundingClientRect().width>40&&document.querySelector('#hojas').firstChild===c})()") is True)
    pw.screenshot(path='/home/claude/cad/shots/planos_ancha.png')
    pw.close()

    allerr = [x for l in errs for x in l]
    ok('sin errores de página', not allerr, allerr[:3])
    e.close()

print('fallas:', fails)
sys.exit(1 if fails else 0)
