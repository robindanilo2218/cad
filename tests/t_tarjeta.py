import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def sym(i, t, x, y, **k):
    d = {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}; d.update(k); return d
PLAN = {"v": 1, "seq": 200, "ppm": 75, "nodes": {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 400, 'y': 100}}, "walls": [{'id': 'w1', 'a': 'n1', 'b': 'n2'}], "wins": [],
        "syms": [sym(1, 'sw', 300, 300), sym(2, 'luz', 420, 300), sym(3, 'sw', 300, 400), sym(4, 'mot3', 500, 400), sym(5, 'tab', 150, 250), sym(6, 't120', 700, 650)],
        "txts": [], "dims": [], "objs": [{'id': 'o1', 't': 'cama', 'x': 600, 'y': 500, 'w': 150, 'h': 200}]}

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def sel(k, i): api("([k,i])=>window.__plano.selone(k,i)", [k, i]); pg.wait_for_timeout(250)
    def tabs(): return api("[].map.call(document.querySelectorAll('#insp .tjt button'),b=>b.dataset.pg+':'+b.textContent).join(',')")
    def onpg(): return api("(()=>{const x=document.querySelectorAll('#insp .tjp.on');return x.length===1?x[0].dataset.pg:'?'+x.length})()")
    def R(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:c.display}}", sel)
    def S(): return e.S()
    def symof(i): return [s for s in S()['syms'] if s['id'] == i][0]
    api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(300)

    # ---------- las barras completas siguen igual ----------
    sel('sym', 's1')
    ok('con las barras completas la tarjeta sigue como siempre (sin páginas, con «Duplicar» y «Ajustar»)',
       not api("document.getElementById('insp').classList.contains('tj')") and api("[].some.call(document.querySelectorAll('#insp button'),b=>b.textContent==='Duplicar')") and api("[].some.call(document.querySelectorAll('#insp button'),b=>/^Ajustar/.test(b.textContent))"))
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    sel('sym', 's1')

    # ---------- páginas de un símbolo ----------
    ok('un interruptor: pestañas Pieza, Tamaño, Mover, Altura y Recorrido', tabs() == 'p:Pieza,m:Tamaño,v:Mover,h:Altura,r:Recorrido', tabs())
    ok('solo se ve una página a la vez, la primera', onpg() == 'p' and api("[].filter.call(document.querySelectorAll('#insp .tjp'),x=>getComputedStyle(x).display!=='none').length") == 1, onpg())
    hb = api("[].map.call(document.querySelectorAll('#insp .ti .hb .bt'),b=>b.getAttribute('aria-label')||b.textContent).join('|')")
    ok('Atrás, Adelante, Duplicar y Borrar están en el encabezado', all(w in hb for w in ['Atrás', 'Adelante', 'Duplicar', 'Borrar']), hb)
    ok('ya no sale el botón «Ajustar» ni el de tamaño suelto', not api("[].some.call(document.querySelectorAll('#insp button'),b=>/^Ajustar/.test(b.textContent)||b.classList.contains('szb'))"))
    h1 = R('#insp')['h']
    ok('la tarjeta con una página mide menos de 130 px', h1 < 130, h1)
    wr = R('#dockWrap'); ir = R('#insp')
    ok('y queda arriba de la barra', ir['b'] <= wr['t'] + .5, (ir, wr))
    api("document.querySelector('#insp .tjt button[data-pg=v]').click()"); pg.wait_for_timeout(200)
    ok('«Mover» trae mover, a pared, alinear y girar', onpg() == 'v' and api("!!document.querySelector('#insp .tjp.on .adjw')") and api("document.querySelectorAll('#insp .tjp.on .adj').length") >= 4, onpg())
    x0 = symof('s1')['x']
    api("document.querySelector('#insp .tjp.on [data-d=r]').click()"); pg.wait_for_timeout(250)
    ok('una flechita de «Mover» mueve la pieza y la tarjeta se queda en esa página', symof('s1')['x'] > x0 and onpg() == 'v', (x0, symof('s1')['x'], onpg()))
    api("document.querySelector('#insp .tjt button[data-pg=m]').click()"); pg.wait_for_timeout(200)
    ok('«Tamaño» trae el tamaño de los símbolos', api("!!document.querySelector('#insp .tjp.on .tsz')") and onpg() == 'm')
    api("document.querySelector('#insp .tjt button[data-pg=r]').click()"); pg.wait_for_timeout(200)
    ok('«Recorrido» trae lo del circuito y las luces', api("[].map.call(document.querySelectorAll('#insp .tjp.on button'),b=>b.textContent).join('|')").find('Luces que prende') >= 0, api("[].map.call(document.querySelectorAll('#insp .tjp.on button'),b=>b.textContent).join('|')"))

    # ---------- deslizar a los lados ----------
    api("document.querySelector('#insp .tjt button[data-pg=p]').click()"); pg.wait_for_timeout(150)
    b = R('#insp .tjb'); y = (b['t'] + b['b']) / 2; xm = (b['l'] + b['r']) / 2
    def swipe_h(dx, x=None):
        x = xm if x is None else x
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + dx / 2, y + 2, steps=3); pg.mouse.move(x + dx, y + 3, steps=3); pg.mouse.up(); pg.wait_for_timeout(250)
    swipe_h(-120)
    ok('deslizar a la izquierda pasa a la página siguiente', onpg() == 'm', onpg())
    swipe_h(-120); swipe_h(-120)
    ok('y sigue hasta «Altura»', onpg() == 'h', onpg())
    swipe_h(120)
    ok('deslizar a la derecha vuelve a la anterior', onpg() == 'v', onpg())
    swipe_h(120); swipe_h(120); swipe_h(120)
    ok('en la primera ya no pasa de largo', onpg() == 'p', onpg())

    # ---------- se acuerda de la página ----------
    api("document.querySelector('#insp .tjt button[data-pg=h]').click()"); pg.wait_for_timeout(150)
    sel('sym', 's3')
    ok('al elegir otro símbolo se abre en la última página que se usó', onpg() == 'h', onpg())
    ok('«Altura» trae la altura', api("document.querySelector('#insp .tjp.on label')?.textContent||''").startswith('Altura'))

    # ---------- Duplicar y Borrar del encabezado ----------
    n0 = len(S()['syms'])
    api("[].find.call(document.querySelectorAll('#insp .ti .hb .bt'),b=>/Duplicar/.test(b.getAttribute('aria-label')||b.textContent)).click()"); pg.wait_for_timeout(300)
    ok('«Duplicar» del encabezado duplica', len(S()['syms']) == n0 + 1, (n0, len(S()['syms'])))
    api("[].find.call(document.querySelectorAll('#insp .ti .hb .bt'),b=>/Borrar/.test(b.getAttribute('aria-label')||b.textContent)).click()"); pg.wait_for_timeout(300)
    ok('«Borrar» del encabezado borra', len(S()['syms']) == n0, (n0, len(S()['syms'])))

    # ---------- recoger la tarjeta ----------
    sel('sym', 's1')
    api("document.querySelector('#insp .xp').click()"); pg.wait_for_timeout(200)
    ok('con la flechita la tarjeta se recoge: quedan el título y los botones de arriba', R('#insp .tjb')['d'] == 'none' and R('#insp .tjt')['d'] == 'none' and R('#insp .ti .hb')['d'] != 'none', (R('#insp .tjb'), R('#insp .ti .hb')))
    api("document.querySelector('#insp .xp').click()"); pg.wait_for_timeout(200)
    ok('y se vuelve a abrir', R('#insp .tjb')['d'] != 'none')

    # ---------- otras piezas ----------
    sel('wall', 'w1')
    ok('una pared: pestañas Medidas y Mover', tabs() == 'm:Medidas,v:Mover', tabs())
    L0 = api("(()=>{const i=document.querySelector('#insp .tjp.on input.num');return i?i.value:null})()")
    inp = R('#insp .tjp.on input.num'); pg.mouse.click((inp['l'] + inp['r']) / 2, (inp['t'] + inp['b']) / 2)
    pg.keyboard.press('Control+A'); pg.keyboard.type('3'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    n2 = S()['nodes']; L1 = math.hypot(n2['n2']['x'] - n2['n1']['x'], n2['n2']['y'] - n2['n1']['y'])
    ok('el largo de la pared se escribe en su página', abs(L1 - 300) > 1 and L1 > 0, (L0, L1))
    sel('obj', 'o1')
    ok('un mueble: pestañas Pieza, Medidas y Mover', tabs() == 'p:Pieza,m:Medidas,v:Mover', tabs())
    sel('sym', 's4')
    ok('un motor: sus datos (hp y alimentación) van en «Pieza»', api("document.querySelectorAll('#insp .tjp[data-pg=p] select').length") >= 3, api("document.querySelectorAll('#insp .tjp[data-pg=p] select').length"))

    # ---------- recorrido de la pieza ----------
    sel('sym', 's6')
    rc = api("window.__plano.rec()")
    ok('el plano de prueba tiene recorrido calculado', rc.get('ok') is True, str(rc)[:120])
    api("document.querySelector('#insp .tjt button[data-pg=r]').click()"); pg.wait_for_timeout(200)
    txt = api("(document.querySelector('#insp .tjp.on .tjr')||{}).textContent||''")
    ok('«Recorrido» dice el circuito, el tablero y los metros de tubo hasta la pieza', 'C' in txt and 'TC' in txt and 'de tubo hasta aquí' in txt, txt)
    # que el número sea la suma real de los tramos desde el tablero + bajadas
    exp = api("""(()=>{const R=window.__plano.rec(),id='s6',c=R.circuits[R.cOf[id]-1];let m=0,x=id,g=0;
      while(x&&g++<50){const q=c.segs.find(z=>z.b===x);if(!q)break;m+=q.m;x=q.a}
      return {m:m+((c.dm&&c.dm[id])||0)+(c.pd||0),segs:c.segs.length}})()""")
    shown = re.search(r'~([\d.,]+)', txt)
    ok('los metros que dice son la suma del recorrido (con las bajadas)', shown is not None and abs(float(shown.group(1).replace(',', '.')) - exp['m']) < .06 + .01 * exp['m'], (txt, exp))
    v0 = api("(()=>{const g=window.__plano.get().view;return [g.k,g.cx,g.cy]})()")
    api("[].find.call(document.querySelectorAll('#insp .tjp.on button'),b=>b.textContent==='Su circuito').click()"); pg.wait_for_timeout(300)
    v1 = api("(()=>{const g=window.__plano.get().view;return [g.k,g.cx,g.cy]})()")
    ok('«Su circuito» (de «Ver») encuadra el trayecto (cambia la vista)', any(abs(a - b) > .01 for a, b in zip(v0, v1)), (v0, v1))
    # todo el trayecto queda a la vista: dentro de la pantalla y sin quedar debajo de la tarjeta, de la barra ni de los botones de zoom
    inside = api("""(()=>{const R=window.__plano.rec(),c=R.circuits[R.cOf['s6']-1],st=document.getElementById('stage').getBoundingClientRect(),v=window.__plano.get().view;
      const rects=['insp','dockWrap','dockT','zoomBtns'].map(i=>{const e=document.getElementById(i);if(!e||e.hidden||getComputedStyle(e).display==='none')return null;const r=e.getBoundingClientRect();return r.width?{id:i,l:r.left,t:r.top,r:r.right,b:r.bottom}:null}).filter(Boolean);
      const bad=[];
      c.segs.forEach(q=>q.pts.forEach(p=>{const sx=st.left+st.width/2+(p[0]-v.cx)*v.k,sy=st.top+st.height/2+(p[1]-v.cy)*v.k;
        if(sx<st.left||sx>st.right||sy<st.top||sy>st.bottom)bad.push(['fuera',sx|0,sy|0]);
        rects.forEach(z=>{if(sx>=z.l&&sx<=z.r&&sy>=z.t&&sy<=z.b)bad.push([z.id,sx|0,sy|0])})}));
      return {bad,rects:rects.map(z=>[z.id,z.t|0,z.b|0]),k:v.k}})()""")
    ok('todo el recorrido queda a la vista, sin quedar debajo de la tarjeta, de la barra ni del zoom', not inside['bad'], inside)
    api("window.__plano.selone('sym','s1')"); pg.wait_for_timeout(200)

    # ---------- lo que no es una pieza sola, no lleva páginas ----------
    api("window.__plano.dockLevel(2,'civ')"); pg.wait_for_timeout(300)
    api("document.querySelector('#dockStrip .db[data-tool=wall]').click()"); pg.wait_for_timeout(300)
    ok('con la herramienta Pared en uso, la tarjeta es la de la herramienta, sin páginas', api("window.__plano.get().tool") == 'wall' and not api("document.getElementById('insp').classList.contains('tj')"), api("window.__plano.get().tool"))

    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
