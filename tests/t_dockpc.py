import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# La barra mínima en el ordenador: la misma del celular pero más extendida (centrada, con el nombre bajo cada icono, más atajos,
# tarjeta de la pieza con ancho cómodo, rueda del ratón en la tira, Esc y ratón encima)
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)     # full=False: tal como sale de fábrica en el ordenador
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def D(): return api("window.__plano.dock()")
    def R(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,d:c.display,o:+c.opacity}}", sel)
    def center(r): return (r['l'] + r['r']) / 2, (r['t'] + r['b']) / 2
    def fits(sel): return api("s=>{const d=document.querySelector(s);return d.scrollWidth<=d.clientWidth+1}", sel)
    def tool(): return api("window.__plano.get().tool")
    def qs(): return api("[].map.call(document.querySelectorAll('#dockQ .dq'),b=>{const s=b.querySelector('.dl');return [b.getAttribute('data-q'),s?s.textContent:null,s?getComputedStyle(s).display:null,b.getAttribute('data-last'),b.title]})")

    # ---------- de fábrica en el ordenador: la barra mínima, no las barras de siempre ----------
    d = D()
    ok('en el ordenador, sin elegir nada, sale la barra mínima y se esconden las barras de siempre', d['on'] is True and d['wide'] is True and d['mode'] is None and R('#dockWrap')['d'] == 'flex' and R('#tools')['d'] == 'none' and R('#top')['d'] == 'none', d)
    dk = R('#dock')
    ok('la píldora de abajo queda centrada y cabe en la pantalla', abs(center(dk)[0] - 683) <= 2 and dk['l'] >= 0 and dk['r'] <= 1366, dk)
    ok('sin cortarse: lo de adentro no sobra del ancho', fits('#dock'))
    cats = api("[].map.call(document.querySelectorAll('#dock .dc'),b=>{const s=b.querySelector('.dl');return [s.textContent,getComputedStyle(s).display,s.scrollWidth<=s.clientWidth+1]})")
    ok('las seis categorías llevan su nombre a la vista', [c[0] for c in cats] == ['Eléctrico', 'Obra civil', 'Plomería', 'Muebles', 'Dibujo', 'Pantalla'] and all(c[1] == 'block' and c[2] for c in cats), cats)
    q = qs()
    ok('caben diez botones junto al engranaje (la flecha y nueve atajos), cada uno con su nombre', len(q) == 10 and q[0][0] == 'select' and q[0][1] == 'Mover' and all(x[1] and x[2] == 'block' for x in q), q)
    ok('y son los de siempre: toma, luz, interruptor, pared, puerta, ventana, medida, tablero, texto', [x[0] for x in q][1:] == ['t120', 'luz', 'sw', 'wall', 'door', 'win', 'dim', 'tab', 'txt'], [x[0] for x in q])
    tp = api("[].map.call(document.querySelectorAll('#dockT .dt'),b=>{const s=b.querySelector('.dl');return s?[s.textContent,getComputedStyle(s).display]:null}).filter(x=>x)")
    ok('la píldora de arriba lleva el nombre de cada botón', [t[0] for t in tp] == ['Atrás', 'Adelante', 'Anterior', 'Hojas', 'Siguiente', 'Capas', 'Lista', 'Revisar', 'Guardar y abrir', 'Buscar'] and all(t[1] == 'block' for t in tp), tp)
    tr = R('#dockT')
    ok('y queda arriba a la izquierda, sin salirse', tr['l'] >= 0 and tr['t'] >= 0 and tr['r'] < 700 and tr['b'] < 90 and fits('#dockT'), tr)
    ok('sin la columna de botones de la derecha (siguen en el engranaje)', api("[].filter.call(document.querySelectorAll('#zoomBtns .ib'),b=>getComputedStyle(b).display!=='none').length") == 0)

    # ---------- ratón encima ----------
    ok('en reposo la píldora se ve casi opaca (más que en el celular)', .85 <= R('#dock')['o'] < 1, R('#dock')['o'])
    x, y = center(R('#dock .dc[data-cat=mue]')); pg.mouse.move(x, y); pg.wait_for_timeout(450)
    ok('con el ratón encima se ve fuerte del todo', R('#dock')['o'] >= .99, R('#dock')['o'])
    ok('y el botón bajo el ratón se resalta', api("getComputedStyle(document.querySelector('#dock .dc[data-cat=mue]')).backgroundColor") != 'rgba(0, 0, 0, 0)')
    pg.mouse.move(683, 300); pg.wait_for_timeout(300)

    # ---------- la tira de una categoría ----------
    x, y = center(R('#dock .dc[data-cat=ele]')); pg.mouse.click(x, y); pg.wait_for_timeout(450)
    st = R('#dockStrip')
    ok('al hacer clic en Eléctrico sale su tira arriba de la píldora, centrada y de ancho cómodo', D()['lv'] == 2 and st['d'] == 'flex' and abs(center(st)[0] - 683) <= 2 and st['w'] <= 1121 and st['b'] <= R('#dock')['t'] + 1, (st, D()['lv']))
    cls = api("document.getElementById('dockStrip').className").split()
    ok('hay más a la derecha y no a la izquierda: lo dice el degradado de la orilla', 'mr' in cls and 'ml' not in cls and api("getComputedStyle(document.getElementById('dockStrip'),'::after').opacity") == '1' and api("getComputedStyle(document.getElementById('dockStrip'),'::before').opacity") == '0', cls)
    names = api("[].map.call(document.querySelectorAll('#dockStrip .db span'),s=>s.textContent).slice(0,6)")
    ok('sus botones traen el nombre debajo (Toma, 240 V, Luz…)', names[:3] == ['Toma', '240 V', 'Luz'], names)
    v0 = api("JSON.stringify(window.__plano.get().view||null)")
    cx, cy = center(st); pg.mouse.move(cx, cy); pg.mouse.wheel(0, 600); pg.wait_for_timeout(500)
    sl = api("document.getElementById('dockStrip').scrollLeft"); cls = api("document.getElementById('dockStrip').className").split()
    ok('la rueda del ratón corre la tira de lado a lado (y ya hay degradado a la izquierda)', sl > 100 and 'ml' in cls, (sl, cls))
    ok('y no mueve el zoom del plano', api("JSON.stringify(window.__plano.get().view||null)") == v0)
    api("document.getElementById('dockStrip').scrollLeft=1e5"); pg.wait_for_timeout(400)
    cls = api("document.getElementById('dockStrip').className").split()
    ok('al llegar al final solo queda el degradado de la izquierda', 'ml' in cls and 'mr' not in cls, cls)
    api("document.getElementById('dockStrip').scrollLeft=0"); pg.wait_for_timeout(300)
    x, y = center(R('#dockStrip .db[data-tool=t120]')); pg.mouse.click(x, y); pg.wait_for_timeout(350)
    ok('un clic en un botón de la tira arma la herramienta', tool() == 't120', tool())
    pg.keyboard.press('Escape'); pg.wait_for_timeout(350)
    ok('Esc esconde la tira', D()['lv'] == 0 and R('#dockStrip')['d'] == 'none', D())

    # ---------- con el ratón también se arrastra: hacia arriba saca la tira, hacia abajo la baja ----------
    x, y = center(R('#dock .dc[data-cat=plo]'))
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y - 18, steps=4); pg.mouse.move(x, y - 60, steps=4); pg.mouse.up(); pg.wait_for_timeout(450)
    ok('arrastrar con el ratón hacia arriba sobre Plomería saca su tira', D()['lv'] == 2 and D()['cat'] == 'plo' and R('#dockStrip')['d'] == 'flex', D())
    x, y = center(R('#dock .dc[data-cat=plo]'))
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x, y + 14, steps=3); pg.mouse.move(x, y + 32, steps=3); pg.mouse.up(); pg.wait_for_timeout(450)
    ok('y arrastrar hacia abajo la baja', D()['lv'] == 0 and R('#dockStrip')['d'] == 'none', D())

    # ---------- atajos: lo último que usaste va de segundo y el nombre se ve ----------
    x, y = center(R('#dockQ .dq[data-q=select]')); pg.mouse.click(x, y); pg.wait_for_timeout(300)
    for k in ('luz', 'door'):
        x, y = center(R('#dockQ .dq[data-q=%s]' % k)); pg.mouse.click(x, y); pg.wait_for_timeout(350)
    q = qs()
    ok('tras usar luz y puerta, la puerta va de segunda con su nombre y su aviso, y no se repite', tool() == 'door' and q[1][0] == 'door' and q[1][1] == 'Puerta' and q[1][3] == '1' and 'lo último que usaste' in q[1][4] and len(set(x[0] for x in q)) == len(q) and len(q) == 10, q)
    x, y = center(R('#dockQ .dq[data-q=select]')); pg.mouse.click(x, y); pg.wait_for_timeout(300)

    # ---------- la tarjeta de la pieza ----------
    api("window.__plano.dockLevel(0)")
    sid = [s['id'] for s in e.S()['syms'] if s['t'] == 't120'][0]
    api("([k,i])=>window.__plano.selone(k,i)", ['sym', sid]); pg.wait_for_timeout(600)
    ic = R('#insp'); dk = R('#dock')
    ok('la tarjeta no se estira de lado a lado: ancho cómodo y centrada', ic['d'] != 'none' and 600 <= ic['w'] <= 801 and abs(center(ic)[0] - 683) <= 2, ic)
    ok('y queda arriba de la píldora, sin taparla', ic['b'] <= dk['t'] + 1, (ic, dk))
    ok('abre en «Mover» con sus flechas y el cuadro de cuánto mover', api("(document.querySelector('#insp .tjt .tjb1.on')||{}).textContent") == 'Mover' and api("document.querySelectorAll('#insp .tjp.on .adjw').length") >= 1)
    api("window.__plano.selone('sym','')"); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)

    # ---------- las hojas de arriba ----------
    pg.click('#dtH'); pg.wait_for_timeout(500)
    hj = R('#hojas'); tr = R('#dockT')
    ok('«Hojas» abre su tira debajo de la píldora de arriba, sin taparla', hj['d'] == 'flex' and hj['t'] >= tr['b'] and hj['r'] <= 1366, (hj, tr))
    pg.click('#dtH'); pg.wait_for_timeout(300)

    # ---------- el aviso ----------
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(400)
    tt = R('#toast')
    ok('el aviso dice «haz clic» en el ordenador y no tapa la píldora de arriba', tt['d'] != 'none' and 'haz clic' in api("document.getElementById('toast').textContent") and tt['t'] >= R('#dockT')['b'] - 1, tt)
    api("window.__plano.dockSet(null)"); pg.wait_for_timeout(300)

    # ---------- distintos anchos ----------
    pg.set_viewport_size({'width': 800, 'height': 600}); pg.wait_for_timeout(700)
    dk = R('#dock'); n = api("document.querySelectorAll('#dockQ .dq').length")
    ok('en una ventana de 800 px sigue la misma barra con nombres y se quitan atajos para que quepa', D()['wide'] is True and 1 <= n < 10 and dk['l'] >= 0 and dk['r'] <= 800 and fits('#dock') and R('#dock .dl')['d'] == 'block', (n, dk))
    pg.set_viewport_size({'width': 600, 'height': 800}); pg.wait_for_timeout(700)
    ok('por debajo de 700 px es la del celular: sin nombres y bajita', D()['wide'] is False and R('#dock .dl')['d'] == 'none' and R('#dock')['h'] < 60 and api("document.querySelectorAll('#dockQ .dq .dl').length") == 0, (D()['wide'], R('#dock')))
    pg.set_viewport_size({'width': 1920, 'height': 1080}); pg.wait_for_timeout(700)
    dk = R('#dock')
    ok('en un monitor grande (1920 px) sigue centrada, con diez botones y sin estirarse más de la cuenta', abs(center(dk)[0] - 960) <= 2 and dk['w'] < 1300 and api("document.querySelectorAll('#dockQ .dq').length") == 10, dk)
    pg.set_viewport_size({'width': 1366, 'height': 768}); pg.wait_for_timeout(700)

    # ---------- el teclado: Esc cierra lo de más arriba (una cosa por toque), Ctrl+S, Ctrl+D, + − 0 ----------
    def dlg_open(): return api("(function(){var d=document.getElementById('dlg');return !!d&&!d.hidden})()")
    def foco(): return api("(function(){var a=document.activeElement;return a?(a.className||a.tagName):''})()")
    api("window.__plano.dockSet(null)"); pg.wait_for_timeout(300)
    pg.click('#dtA'); pg.wait_for_timeout(450)
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(350)
    ok('«Guardar y abrir» abre su ventana con la tira de abajo abierta', dlg_open() and D()['lv'] == 2, (dlg_open(), D()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('Esc cierra la ventana y deja la tira de abajo como estaba (una cosa por toque)', (not dlg_open()) and D()['lv'] == 2, (dlg_open(), D()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    ok('el siguiente Esc baja la tira', D()['lv'] == 0, D())
    pg.click('#dtA'); pg.wait_for_timeout(450)
    pg.fill('#dlg input.arobra', 'Casa Ana'); pg.wait_for_timeout(100)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('con algo escrito, Esc solo sale del campo: la ventana sigue y lo escrito se queda', dlg_open() and pg.input_value('#dlg input.arobra') == 'Casa Ana' and 'arobra' not in foco(), (dlg_open(), foco()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('el siguiente Esc cierra la ventana', not dlg_open())
    pg.click('#dtA'); pg.wait_for_timeout(450)
    pg.click('#dlg input.arobra'); pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('en un campo sin tocar, Esc cierra la ventana de una vez', not dlg_open())
    pg.keyboard.press('Control+s'); pg.wait_for_timeout(450)
    ok('Ctrl+S abre «Guardar y abrir» (con su pestaña Guardar y el nombre del proyecto)', dlg_open() and api("!!document.querySelector('#dlg .arseg')") and api("!!document.querySelector('#dlg input.arobra')"))
    pg.fill('#dlg input.arobra', 'Casa Luis'); pg.keyboard.press('Control+s'); pg.wait_for_timeout(300)
    ok('Ctrl+S con la ventana ya abierta no la arma de nuevo: lo escrito se queda', dlg_open() and pg.input_value('#dlg input.arobra') == 'Casa Luis', pg.input_value('#dlg input.arobra'))
    pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    ok('Esc, Esc y vuelve al plano', not dlg_open())
    # Ctrl+D duplica lo elegido
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(300)
    x, y = center(R('#dockStrip .db[data-tool=t120]')); pg.mouse.click(x, y); pg.wait_for_timeout(250)
    pg.mouse.click(640, 400); pg.wait_for_timeout(350)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    n0 = len(e.S()['syms']); sid = e.S()['syms'][-1]['id']
    api("(id)=>window.__plano.selone('sym', id)", sid); pg.wait_for_timeout(250)
    pg.keyboard.press('Control+d'); pg.wait_for_timeout(300)
    ok('Ctrl+D duplica lo elegido y elige la copia', len(e.S()['syms']) == n0 + 1 and api("window.__plano.get().sel.id") != sid, (n0, len(e.S()['syms'])))
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(250)
    ok('y Ctrl+Z la quita', len(e.S()['syms']) == n0, len(e.S()['syms']))
    # + − 0: zoom
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    def kv(): return api("window.__plano.get().view.k")
    k0 = kv(); pg.keyboard.press('+'); pg.wait_for_timeout(200); k1 = kv()
    ok('la tecla + acerca un paso (×1.25)', abs(k1 / k0 - 1.25) < 0.02, (k0, k1))
    pg.keyboard.press('-'); pg.wait_for_timeout(200); k2 = kv()
    ok('la tecla − aleja y vuelve', abs(k2 / k1 - 1 / 1.25) < 0.02 and abs(k2 - k0) < 0.01 * k0, (k1, k2))
    pg.keyboard.press('0'); pg.wait_for_timeout(250); k3 = kv()
    api("document.getElementById('zFit').click()"); pg.wait_for_timeout(250); k4 = kv()
    ok('la tecla 0 hace «Ver todo» (lo mismo que el botón)', abs(k3 - k4) < 1e-6 * max(1, k4), (k3, k4))
    pg.click('#dtA'); pg.wait_for_timeout(450); k5 = kv(); pg.keyboard.press('+'); pg.wait_for_timeout(200)
    ok('con una ventana abierta las teclas de zoom no mueven el plano', abs(kv() - k5) < 1e-9, (k5, kv()))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)

    # ---------- «Completa» y «Mínima» ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(450)
    ok('«Completa» vuelve a poner las barras de siempre también en el ordenador', D()['on'] is False and R('#tools')['d'] != 'none' and R('#top')['d'] != 'none' and R('#dockWrap')['d'] == 'none', D())
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(450)
    ok('y «Mínima» vuelve a sacar la barra extendida', D()['on'] is True and D()['wide'] is True and R('#dockWrap')['d'] == 'flex' and len(qs()) == 10, D())

    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
