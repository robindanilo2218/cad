import sys, json, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

# «Ver» de cada pieza: solo esta pieza, su circuito (o los de un tablero) o todos los recorridos.
#   · tarjeta por páginas (barra mínima): pestaña «Recorrido» con los tres botones
#   · tarjeta de siempre: dentro del cuadro «Circuito» (la barra no crece)
CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']
SEGS = "document.querySelectorAll('#svg path[stroke-dasharray=\"11 5\"], #svg path[stroke-dasharray=\"2 5\"]').length"
PSEGS = "document.querySelectorAll('#printRoot path[stroke-dasharray=\"11 5\"], #printRoot path[stroke-dasharray=\"2 5\"]').length"

def chain(c, pid):
    out, i, g = [], pid, 0
    while i and g < 300:
        g += 1
        h = [k for k, q in enumerate(c['segs']) if q['b'] == i]
        if not h: break
        out.append(h[0]); i = c['segs'][h[0]]['a']
    return out

with sync_playwright() as p:
    # ================= computadora: tarjeta de siempre + cuadro «Circuito» =================
    e = Ed(p, mobile=False, w=900, h=1000).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def rec(): return api("window.__plano.rec()")
    def rvf(): return api("window.__plano.rvf()")
    def sel_(k, i): api("([k,i])=>window.__plano.selone(k,i)", [k, i]); pg.wait_for_timeout(250)
    def drawn(): pg.wait_for_timeout(150); return api(SEGS)
    def hist(): return api("window.__plano.get().hist")
    def rv(): return api("(window.__plano.get().S.par||{}).rv||0")
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    R = rec()
    S = e.S()
    cur = S.get('cur', 0) if S.get('hojas') else 0
    ok('Casa 2 tiene recorrido con varios circuitos', R['ok'] and len(R['circuits']) >= 3, (R['ok'], len(R['circuits'])))
    total = sum(len(c['segs']) for c in R['circuits'] if c['h'] == cur)
    # dos piezas de circuitos distintos con un trayecto más corto que todo su circuito
    cand = []
    for pid, n in R['cOf'].items():
        c = R['circuits'][n - 1]; ch = chain(c, pid)
        sy = [s for s in S['syms'] if s['id'] == pid]
        if sy and 0 < len(ch) < len(c['segs']) and c['h'] == cur: cand.append((pid, n, ch))
    A = cand[0]; B = [x for x in cand if x[1] != A[1]][0]
    cA = R['circuits'][A[1] - 1]; cB = R['circuits'][B[1] - 1]
    ok('hay dos piezas de circuitos distintos con trayecto más corto que su circuito', len(A[2]) < len(cA['segs']) and len(B[2]) < len(cB['segs']) and A[1] != B[1], (A, B))
    T = [s for s in S['syms'] if s['t'] == 'tab' and s.get('on', 1) != 0][0]
    nT = sum(len(c['segs']) for c in R['circuits'] if c['pid'] == T['id'] and c['h'] == cur)
    nTc = len([c for c in R['circuits'] if c['pid'] == T['id']])

    def dchips(): return api("[].map.call(document.querySelectorAll('#dlg .rvr button[data-rv]'),b=>[b.dataset.rv,b.textContent,b.classList.contains('on'),b.getAttribute('aria-pressed')])")
    def don(k): return [c[2] for c in dchips() if c[0] == k][0]
    def abre(): pg.locator('#insp button:text-is("Circuito")').click(); pg.wait_for_timeout(250)
    def dtap(k): api("k=>document.querySelector('#dlg .rvr button[data-rv='+k+']').click()", k); pg.wait_for_timeout(300)

    sel_('sym', A[0])
    ok('la tarjeta de siempre no crece: no lleva fila «Ver»', api("document.querySelectorAll('#insp .rvr').length") == 0)
    rv0 = rv()
    abre()
    ch = dchips()
    ok('el cuadro «Circuito» trae «Ver en el plano» con Esta pieza, Su circuito y Todos', 'Ver en el plano' in pg.inner_text('#dlg') and [c[1] for c in ch] == ['Esta pieza', 'Su circuito', 'Todos'], (pg.inner_text('#dlg')[:80], ch))
    ok('al principio no hay nada filtrado y «Todos» sigue al recorrido de siempre', rvf()['m'] == '' and not don('obj') and not don('circ') and don('all') == bool(rv0), (rvf(), ch, rv0))
    if rv0:   # que la prueba empiece con el recorrido apagado
        dtap('all'); abre()
        ok('(preparación) apagar «Todos» deja el plano sin recorridos', rv() == 0 and drawn() == 0, (rv(), drawn()))
    h0 = hist()
    dtap('obj')
    ok('«Esta pieza» cierra el cuadro y deja la pieza elegida', api("document.getElementById('dlg').hidden") is True and api("window.__plano.get().sel.id") == A[0], api("window.__plano.get().sel"))
    ok('el plano muestra solo los tramos del tablero hasta la pieza', rvf()['m'] == 'obj' and rvf()['ch'] == A[2] and drawn() == len(A[2]) and drawn() < len(cA['segs']), (rvf(), drawn(), len(A[2]), len(cA['segs'])))
    ok('mirar no cambia el plano ni el historial ni «Ver en el plano»', rv() == 0 and hist() == h0, (rv(), hist(), h0))
    ok('junto a la pieza dice su circuito y cuánto tubo hay hasta ahí', (cA['name'] + ' · ~') in api("document.getElementById('svg').textContent"))
    abre()
    ok('al volver a abrir el cuadro, «Esta pieza» sigue marcado', don('obj') and not don('circ') and not don('all') and [c[3] for c in dchips()] == ['true', 'false', 'false'], dchips())
    dtap('circ')
    ok('«Su circuito» dibuja todo el circuito y nada más', rvf()['m'] == 'circ' and drawn() == len(cA['segs']) and drawn() < total, (rvf(), drawn(), len(cA['segs']), total))
    ok('ya no sale el rótulo de la pieza (es todo el circuito)', (cA['name'] + ' · ~') not in api("document.getElementById('svg').textContent"))
    abre(); dtap('circ')
    ok('tocar otra vez «Su circuito» lo apaga', rvf()['m'] == '' and drawn() == 0, (rvf(), drawn()))
    abre(); dtap('all')
    ok('«Todos» prende el recorrido de todo el plano', rv() == 1 and rvf()['m'] == '' and drawn() == total, (rv(), rvf(), drawn(), total))
    abre(); dtap('obj')
    ok('con «Todos» prendido, «Esta pieza» deja ver solo lo de la pieza', drawn() == len(A[2]) and rvf()['m'] == 'obj', (drawn(), rvf()))
    abre(); dtap('all')
    ok('«Todos» manda sobre el filtro y vuelve a mostrar todo', rv() == 1 and rvf()['m'] == '' and drawn() == total, (rv(), rvf(), drawn()))
    abre(); dtap('all')
    ok('tocar «Todos» otra vez apaga todos los recorridos', rv() == 0 and drawn() == 0, (rv(), drawn()))
    # el filtro sigue a la pieza y se va al soltarla
    abre(); dtap('obj')
    sel_('sym', B[0])
    ok('al elegir otra pieza con recorrido el filtro la sigue', rvf()['m'] == 'obj' and rvf()['ch'] == B[2] and drawn() == len(B[2]), (rvf(), drawn()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    ok('al soltar la pieza (nada elegido) el filtro se apaga', api("window.__plano.get().sel") is None and rvf()['m'] == '' and drawn() == 0, (api("window.__plano.get().sel"), rvf(), drawn()))
    # «Ver en el plano» (pantalla Recorrido) manda sobre el filtro
    sel_('sym', A[0]); abre(); dtap('obj')
    pg.click('#recBtn'); pg.wait_for_timeout(250)
    pg.click('#dlg button:has-text("Ver en el plano")'); pg.wait_for_timeout(350)
    ok('«Ver en el plano» quita el filtro y muestra todo', rvf()['m'] == '' and rv() == 1 and drawn() == total, (rvf(), rv(), drawn(), total))
    abre()
    ok('y el cuadro «Circuito» ya marca «Todos»', don('all') and not don('obj'), dchips())
    dtap('all')
    # capa «Recorrido» oculta: elegir una vista la prende
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(0).click(); pg.wait_for_timeout(250)
    pg.click('#layBtn'); pg.wait_for_timeout(150)
    ok('(preparación) con la capa Recorrido oculta no se dibuja nada', api("window.__plano.lay().hide.rec") == 1 and drawn() == 0, (api("window.__plano.lay().hide.rec"), drawn()))
    abre(); dtap('circ')
    ok('«Su circuito» prende la capa Recorrido si estaba oculta', api("window.__plano.lay().hide.rec") == 0 and drawn() == len(cA['segs']), (api("window.__plano.lay().hide.rec"), drawn()))
    abre(); dtap('circ')
    # varias piezas a la vez: el cuadro «Circuito» no ofrece «Ver» (no es una sola pieza)
    otra = [i for i in cA['ids'] if i != A[0]][0]
    api("(ids)=>window.__plano.openCirc({ids:ids})", [A[0], otra]); pg.wait_for_timeout(250)
    ok('con varias piezas en el cuadro «Circuito» no sale «Ver en el plano»', api("document.querySelectorAll('#dlg .rvr').length") == 0, pg.inner_text('#dlg')[:60])
    api("document.getElementById('dlg').hidden=true")
    ok('sin errores de consola (computadora)', not e.errs, e.errs[:3])
    e.b.close()

    # ================= teléfono: barra mínima y tarjeta por páginas =================
    e = Ed(p, mobile=True, w=390, h=844).open(800)
    pg = e.pg
    api("t=>window.__plano.load(t)", json.dumps(plan)); pg.wait_for_timeout(300)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)
    def tabsb(): return api("[].map.call(document.querySelectorAll('#insp .tjt button'),b=>b.dataset.pg).join(',')")
    def onpg(): return api("(()=>{const x=document.querySelectorAll('#insp .tjp.on');return x.length===1?x[0].dataset.pg:'?'+x.length})()")
    def go_r():
        if onpg() != 'r': api("document.querySelector('#insp .tjt button[data-pg=r]').click()"); pg.wait_for_timeout(250)
    def sel_r(i): sel_('sym', i); go_r()
    def chips(): return api("[].map.call(document.querySelectorAll('#insp .rvr button[data-rv]'),b=>[b.dataset.rv,b.textContent,b.classList.contains('on'),b.getAttribute('aria-pressed')])")
    def on(k): return [c[2] for c in chips() if c[0] == k][0]
    def tap(k): api("k=>document.querySelector('#insp .rvr button[data-rv='+k+']').click()", k); pg.wait_for_timeout(280)

    sel_r(A[0])
    ok('con la tarjeta por páginas, «Recorrido» es una página', 'r' in tabsb().split(','), tabsb())
    ok('«Recorrido» trae «Ver:» y ya no el botón «Ver el recorrido»', api("document.querySelectorAll('#insp .tjp.on .rvr').length") == 1 and not api("[].some.call(document.querySelectorAll('#insp button'),b=>b.textContent==='Ver el recorrido')"), chips())
    ok('hay una sola fila «Ver» en toda la tarjeta', api("document.querySelectorAll('#insp .rvr').length") == 1)
    ch0 = chips()
    ok('trae «Esta pieza», «Su circuito» y «Todos»', [c[0] for c in ch0] == ['obj', 'circ', 'all'] and [c[1] for c in ch0] == ['Esta pieza', 'Su circuito', 'Todos'], ch0)
    ok('los tres botones entran en una fila de la pantalla del teléfono', api("""(()=>{const ib=document.getElementById('insp').getBoundingClientRect();
        const bs=[].map.call(document.querySelectorAll('#insp .rvr button'),b=>b.getBoundingClientRect());
        return bs.length===3&&bs.every(b=>b.width>=60&&b.height>=30&&b.left>=ib.left-1&&b.right<=ib.right+1&&Math.abs(b.top-bs[0].top)<2)})()"""), api("[].map.call(document.querySelectorAll('#insp .rvr button'),b=>{const r=b.getBoundingClientRect();return [r.left|0,r.right|0,r.top|0,r.width|0]})"))
    rv0 = rv()
    ok('al principio no hay filtro y «Todos» sigue al recorrido de siempre', rvf()['m'] == '' and not on('obj') and not on('circ') and on('all') == bool(rv0) and drawn() == (total if rv0 else 0), (rvf(), rv0, drawn()))
    if rv0:
        tap('all')
        ok('(preparación) apagar «Todos»', rv() == 0 and drawn() == 0, (rv(), drawn()))
    h0 = hist()
    v0 = api("(()=>{const g=window.__plano.get().view;return [g.k,g.cx,g.cy]})()")
    tap('circ')
    v1 = api("(()=>{const g=window.__plano.get().view;return [g.k,g.cx,g.cy]})()")
    ok('«Su circuito»: se dibuja todo su circuito y nada más, y se encuadra', rvf()['m'] == 'circ' and drawn() == len(cA['segs']) and drawn() < total and any(abs(a - b) > .01 for a, b in zip(v0, v1)), (rvf(), drawn(), len(cA['segs']), total, v0, v1))
    ok('la tarjeta se queda en la página «Recorrido» y marca «Su circuito»', onpg() == 'r' and on('circ') and not on('obj') and not on('all'), (onpg(), chips()))
    inside = api("""(()=>{const R=window.__plano.rec(),c=R.circuits[R.cOf[%s]-1],st=document.getElementById('stage').getBoundingClientRect(),v=window.__plano.get().view;
      const rects=['insp','dockWrap','dockT','zoomBtns'].map(i=>{const e=document.getElementById(i);if(!e||e.hidden||getComputedStyle(e).display==='none')return null;const r=e.getBoundingClientRect();return r.width?{id:i,l:r.left,t:r.top,r:r.right,b:r.bottom}:null}).filter(Boolean);
      const bad=[];
      c.segs.forEach(q=>q.pts.forEach(p=>{const sx=st.left+st.width/2+(p[0]-v.cx)*v.k,sy=st.top+st.height/2+(p[1]-v.cy)*v.k;
        if(sx<st.left||sx>st.right||sy<st.top||sy>st.bottom)bad.push(['fuera',sx|0,sy|0]);
        rects.forEach(z=>{if(sx>=z.l&&sx<=z.r&&sy>=z.t&&sy<=z.b)bad.push([z.id,sx|0,sy|0])})}));
      return {bad,k:v.k}})()""" % json.dumps(A[0]))
    ok('todo el circuito queda a la vista, sin quedar debajo de la tarjeta ni de la barra', not inside['bad'], inside)
    e.shot('recfiltro_circuito')
    tap('circ')
    ok('tocar otra vez «Su circuito» lo apaga', rvf()['m'] == '' and drawn() == 0 and not on('circ'), (rvf(), chips()))
    tap('obj')
    ok('«Esta pieza»: solo los tramos del tablero hasta ella', rvf()['m'] == 'obj' and rvf()['ch'] == A[2] and rvf()['ncs'] == 1 and drawn() == len(A[2]), (rvf(), drawn()))
    c1 = chips()
    ok('«Esta pieza» queda encendido (aria-pressed) y los otros apagados', on('obj') and not on('circ') and not on('all') and [c[3] for c in c1] == ['true', 'false', 'false'], c1)
    ok('mirar no cambia el plano ni el historial ni «Ver en el plano»', rv() == 0 and hist() == h0, (rv(), hist(), h0))
    ok('junto a la pieza dice su circuito y los metros de tubo hasta ahí (los mismos de la tarjeta)', (cA['name'] + ' · ~') in api("document.getElementById('svg').textContent") and '~' in api("document.querySelector('#insp .tjp.on .tjr2').textContent"))
    e.shot('recfiltro_pieza')
    tap('all')
    ok('«Todos» manda sobre el filtro: prende todos y apaga el filtro', rv() == 1 and rvf()['m'] == '' and drawn() == total and on('all') and not on('obj'), (rv(), rvf(), drawn(), chips()))
    tap('obj')
    ok('con «Todos» prendido, «Esta pieza» deja ver solo lo de la pieza', drawn() == len(A[2]) and rvf()['m'] == 'obj' and not on('all') and on('obj'), (drawn(), chips()))
    tap('all')
    ok('«Todos» vuelve a mostrar todo', rv() == 1 and rvf()['m'] == '' and drawn() == total and on('all'), (rv(), rvf(), chips()))
    # el PDF y la impresión no se ven afectados por el filtro
    tap('obj')
    ok('(preparación) con «Esta pieza» la pantalla muestra solo su trayecto y «Ver en el plano» sigue prendido', drawn() == len(A[2]) and rv() == 1, (drawn(), rv()))
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    n_on = api(PSEGS)
    tap('obj')           # sin filtro
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    n_off = api(PSEGS)
    ok('el PDF lleva el recorrido completo aunque la pantalla esté filtrada', n_on == n_off and n_on >= total, (n_on, n_off, total))
    tap('all')           # apaga todos
    ok('(preparación) todos apagados', rv() == 0 and drawn() == 0, (rv(), drawn()))
    tap('circ')
    api("window.__plano.buildPrint()"); pg.wait_for_timeout(300)
    ok('con «Ver en el plano» apagado, el filtro no mete recorrido al PDF', api(PSEGS) == 0, api(PSEGS))
    tap('circ')
    # el filtro sigue a la pieza elegida y se va al soltarla
    tap('obj')
    sel_r(B[0])
    ok('al elegir otra pieza con recorrido el filtro la sigue (y su botón queda marcado)', rvf()['m'] == 'obj' and rvf()['ch'] == B[2] and drawn() == len(B[2]) and on('obj'), (rvf(), drawn(), chips()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    ok('al soltar la pieza (nada elegido) el filtro se apaga', api("window.__plano.get().sel") is None and rvf()['m'] == '' and drawn() == 0, (api("window.__plano.get().sel"), rvf(), drawn()))
    # el tablero: «Sus circuitos» y «Todos»
    sel_('sym', T['id'])
    ok('un tablero también tiene la página «Recorrido»', 'r' in tabsb().split(','), tabsb())
    go_r()
    txt = api("(document.querySelector('#insp .tjp.on .tjr')||{}).textContent||''")
    ok('dice cuántos circuitos salen del tablero y cuánto tubo suman', ('%d circuito' % nTc) in txt and 'de tubo en total' in txt, txt)
    ok('el tablero trae «Sus circuitos» y «Todos» (no «Esta pieza»)', [c[1] for c in chips()] == ['Sus circuitos', 'Todos'], chips())
    tap('circ')
    ok('«Sus circuitos» dibuja los circuitos que salen de ese tablero', rvf()['m'] == 'circ' and rvf()['ncs'] == nTc and drawn() == nT and on('circ'), (rvf(), drawn(), nT))
    tap('circ')
    # capa «Recorrido»: prenderla desde el botón y que «Todos» siga lo que se hace en Capas
    tap('all')
    ok('(preparación) «Todos» prendido', on('all') and drawn() == total, (chips(), drawn()))
    api("document.getElementById('dtC').click()"); pg.wait_for_timeout(200)
    pg.locator('#layers .lr:has-text("Recorrido") .bt').nth(0).click(); pg.wait_for_timeout(300)
    api("document.getElementById('dtC').click()"); pg.wait_for_timeout(150)
    ok('al ocultar la capa desde Capas el botón «Todos» se apaga en la tarjeta', not on('all') and drawn() == 0 and api("window.__plano.lay().hide.rec") == 1, (chips(), drawn()))
    tap('circ')
    ok('«Sus circuitos» prende la capa Recorrido si estaba oculta', api("window.__plano.lay().hide.rec") == 0 and drawn() == nT, (api("window.__plano.lay().hide.rec"), drawn()))
    ok('sin errores de consola (teléfono)', not e.errs, e.errs[:3])
    e.b.close()

print('\nFALLAS:', len(fails))
for f in fails: print(' -', f)
