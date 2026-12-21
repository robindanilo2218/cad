import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Las teclas del ordenador: Espacio mueve y elige, T mide, R arma un cuarto con solo escribir las medidas, una letra por herramienta,
# Ctrl+A/G/O/P, Inicio, RePág/AvPág y la hoja de teclas con «?»; no valen escribiendo en un campo ni con una ventana abierta
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)     # tal como sale de fábrica en el ordenador: la barra mínima
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def tool(): return api("window.__plano.get().tool")
    def D(): return api("window.__plano.dock()")
    def dlg_open(): return api("!document.getElementById('dlg').hidden")
    def titulo(): return api("(document.querySelector('#dlg h3')||{}).textContent||''")
    def key(k, w=70):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def reset():
        pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
        if dlg_open():
            pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
    ok('de partida: la barra mínima, Mover y ninguna ventana', D()['on'] is True and tool() == 'select' and not dlg_open(), (D(), tool()))

    # ---------- una letra por herramienta ----------
    mapa = [('t', 'dim'), ('w', 'wall'), ('p', 'wall'), ('d', 'door'), ('v', 'win'), ('c', 'room'), ('m', 'multi'), ('x', 'txt'), ('n', 'txt'),
            ('f', 'arrow'), ('l', 'luz'), ('o', 't120'), ('Shift+o', 't240'), ('s', 'sw'), ('i', 'sw'), ('b', 'tab'), ('g', 'o:gra')]
    mal = []
    for k, t in mapa:
        key('Space', 40)
        key(k)
        if tool() != t: mal.append((k, tool(), t))
    ok('T mide, W y P pared, D puerta, V ventana, C cuarto, M varias, X y N texto, F flecha, L luz, O toma, Mayús+O 240 V, S e I interruptor, B tablero, G gradas', not mal, mal)
    key('Space', 40)
    ok('Espacio vuelve a Mover (elegir y mover)', tool() == 'select', tool())
    key('t'); a = tool()
    key('Shift+t')
    ok('con Mayús (u otra combinación) las letras de una herramienta no hacen nada: sigue la que estaba', a == 'dim' and tool() == 'dim', (a, tool()))
    key('Control+t'); key('Alt+w')
    ok('con Ctrl o Alt tampoco (Ctrl+T y Alt+W siguen siendo del navegador y del sistema)', tool() == 'dim', tool())
    reset()
    ok('Esc suelta la herramienta', tool() == 'select', tool())
    pg.mouse.move(150, 500); pg.mouse.down(); pg.mouse.move(170, 520); pg.wait_for_timeout(80)
    d_en = api("window.__plano.get().drag")
    key('t'); t_mid = tool()
    pg.mouse.up(); pg.wait_for_timeout(100)
    key('t')
    ok('con un arrastre en curso (botón del ratón apretado) las letras no cambian de herramienta; al soltar, sí', d_en is not None and t_mid == 'select' and tool() == 'dim', (d_en, t_mid, tool()))
    reset()

    # ---------- H: tubería, y otra vez H cambia el tipo ----------
    seq = []
    for i in range(6):
        key('h'); seq.append(tool())
    ok('H arma la tubería y cada H siguiente cambia el tipo (agua fría, caliente, drenaje, pluvial, ventilación y de vuelta)', seq == ['pipe:af', 'pipe:ac', 'pipe:ds', 'pipe:dp', 'pipe:vt', 'pipe:af'], seq)
    key('Space', 40)
    pg.keyboard.down('h'); pg.keyboard.down('h'); pg.keyboard.down('h'); pg.keyboard.up('h'); pg.wait_for_timeout(80)
    ok('dejar H apretada no sigue cambiando de tipo (solo cuenta la primera vez)', tool() == 'pipe:af', tool())
    key('Space', 40)

    # ---------- con la barra mínima, la píldora se ve fuerte ----------
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(300)
    key('Space', 40); key('l', 150)
    ok('al elegir una herramienta con su tecla, la barra mínima pasa al nivel de los atajos (se ve cuál quedó en uso)', D()['lv'] == 1 and tool() == 'luz', (D(), tool()))
    reset(); pg.wait_for_timeout(250)

    # ---------- Espacio y los botones ----------
    key('t'); api("document.getElementById('dtU').focus()"); pg.wait_for_timeout(80)
    h0 = api("window.__plano.get().hi")
    key('Space', 120)
    ok('Espacio con un botón que tocaste con el ratón no lo vuelve a apretar: elige Mover', tool() == 'select' and api("window.__plano.get().hi") == h0 and api("document.activeElement.tagName") == 'BODY', (tool(), h0, api("window.__plano.get().hi"), api("document.activeElement.tagName")))
    pg.keyboard.press('Tab'); pg.wait_for_timeout(60)
    hall = None
    for i in range(80):
        r = api("(()=>{const a=document.activeElement;return [a.tagName,a.className,a.getAttribute('data-q')||'',a.matches(':focus-visible')]})()")
        if r[1] == 'dq' and r[2] == 'wall': hall = r; break
        pg.keyboard.press('Tab'); pg.wait_for_timeout(25)
    key('Space', 150)
    ok('pero con un botón al que llegaste con Tab, Espacio lo aprieta como siempre', hall is not None and hall[3] is True and tool() == 'wall', (hall, tool()))
    api("document.activeElement.blur()"); reset()

    # ---------- no valen escribiendo ni con una ventana abierta ----------
    key('Control+s', 450)
    ok('Ctrl+S abre «Guardar»', dlg_open() and api("!!document.querySelector('#dlg .arseg')") and api("document.querySelector('#dlg .arseg .on').textContent") == 'Guardar')
    pg.fill('#dlg input.arobra', ''); pg.keyboard.type('tuberia wm'); pg.wait_for_timeout(120)
    ok('escribiendo en un campo las letras son letras: no cambian la herramienta ni cierran nada', pg.input_value('#dlg input.arobra') == 'tuberia wm' and tool() == 'select' and dlg_open(), (pg.input_value('#dlg input.arobra'), tool()))
    pg.keyboard.press('Control+s'); pg.wait_for_timeout(200)
    ok('Ctrl+S dentro del campo no arma la ventana de nuevo: lo escrito se queda', pg.input_value('#dlg input.arobra') == 'tuberia wm')
    key('Control+o', 300)
    ok('Ctrl+O cambia a la pestaña «Abrir» de la misma ventana', api("document.querySelector('#dlg .arseg .on').textContent") == 'Abrir')
    key('Control+s', 300)
    ok('y Ctrl+S, a «Guardar»', api("document.querySelector('#dlg .arseg .on').textContent") == 'Guardar')
    api("document.activeElement&&document.activeElement.blur&&document.activeElement.blur()")
    key('w'); key('Space'); key('Control+a'); key('r', 200)
    ok('con una ventana abierta (sin escribir) las letras, Espacio, Ctrl+A y R no tocan el plano', tool() == 'select' and titulo() != 'Machotes y cuartos' and api("!window.__plano.get().ms"), (tool(), titulo()))
    reset()
    key('Control+p', 500)
    ok('Ctrl+P abre «Hojas del plano» (y no la ventana de imprimir del navegador)', dlg_open() and titulo() == 'Hojas del plano', titulo())
    reset()

    # ---------- R: armar un cuarto escribiendo solo medidas ----------
    S0 = e.S(); n0 = len(S0['walls']); r0 = len(S0.get('rooms', []))
    key('r', 300)
    foco = api("(()=>{const a=document.activeElement;return [a.className,a.selectionStart,a.selectionEnd,(a.value||'').length]})()")
    ok('R abre «Armar un cuarto» y deja el cursor en «Ancho», con lo que había ya elegido, para escribir encima', dlg_open() and titulo() == 'Machotes y cuartos' and foco[0] == 'mcnum' and foco[1] == 0 and foco[2] == foco[3] and foco[3] > 0 and api("document.querySelector('#dlg .mcroom input') === document.activeElement"), (titulo(), foco))
    pg.keyboard.type('4'); key('Enter', 120)
    f2 = api("document.querySelector('#dlg .mcroom input:nth-of-type(1)') && [...document.querySelectorAll('#dlg .mcroom input')].indexOf(document.activeElement)")
    ok('Enter en «Ancho» pasa a «Largo» (elegido) sin armar nada todavía', f2 == 1 and len(e.S()['walls']) == n0 and dlg_open(), (f2, len(e.S()['walls']) - n0))
    pg.keyboard.type('3'); key('Enter', 350)
    S1 = e.S()
    ok('Enter en «Largo» arma el cuarto: cuatro paredes y su cuarto, y se cierra la ventana', len(S1['walls']) == n0 + 4 and len(S1.get('rooms', [])) == r0 + 1 and not dlg_open(), (len(S1['walls']) - n0, len(S1.get('rooms', [])) - r0, dlg_open()))
    ms1 = api("(()=>{const m=window.__plano.get().ms;return m?m.items.length:0})()")
    ok('el cuarto queda elegido (paredes y medidas) para arrastrarlo a su lugar', ms1 >= 6, ms1)
    d2 = [d['s'] for d in S1['dims'][-2:]]
    ok('con las medidas que se escribieron (4 de ancho y 3 de largo, en la unidad del plano)', d2[0].startswith('4') and d2[1].startswith('3'), d2)
    reset()
    key('r', 300)
    pg.keyboard.type('5x2'); key('Enter', 350)
    S2 = e.S()
    d3 = [d['s'] for d in S2['dims'][-2:]]
    ok('«5x2» y Enter en «Ancho» llena el ancho y el largo y arma el cuarto de una vez', len(S2['walls']) == n0 + 8 and not dlg_open() and d3[0].startswith('5') and d3[1].startswith('2'), (len(S2['walls']) - n0, d3))
    reset()
    key('r', 300)
    pg.keyboard.type('6 × 2'); pg.click('#dlg .mcgo .bt'); pg.wait_for_timeout(350)
    S3 = e.S()
    ok('«6 × 2» con el botón «Armar cuarto» también vale', len(S3['walls']) == n0 + 12 and not dlg_open(), len(S3['walls']) - n0)
    reset()
    key('r', 300)
    pg.keyboard.type('abc'); key('Enter', 250)
    ok('con algo que no es medida, Enter pasa a «Largo» y al armar avisa sin crear nada', len(e.S()['walls']) == n0 + 12 and dlg_open(), len(e.S()['walls']) - n0)
    reset(); reset()
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(150)

    # ---------- Ctrl+A, Ctrl+G, Ctrl+Shift+G, Ctrl+D ----------
    key('Escape')
    key('Control+a', 250)
    n_ms = api("(()=>{const m=window.__plano.get().ms;return m?m.items.length:0})()")
    ok('Ctrl+A elige todo lo que no está bloqueado', n_ms > 20, n_ms)
    key('Control+g', 250)
    gr = api("(()=>{const S=window.__plano.get().S;return S.syms.filter(s=>s.g).length+S.walls.filter(w=>w.g).length})()")
    ok('Ctrl+G lo agrupa', gr > 20, gr)
    key('Control+Shift+g', 250)
    gr2 = api("(()=>{const S=window.__plano.get().S;return S.syms.filter(s=>s.g).length+S.walls.filter(w=>w.g).length})()")
    ok('Ctrl+Mayús+G lo desagrupa', gr2 == 0, gr2)
    key('Escape'); key('Escape')
    nd = api("window.__plano.get().S.syms.length")
    key('Control+d', 250)
    ok('Ctrl+D sin nada elegido avisa y no crea nada', api("window.__plano.get().S.syms.length") == nd)
    sid = e.S()['syms'][-1]['id']
    api("(id)=>window.__plano.selone('sym', id)", sid); pg.wait_for_timeout(200)
    key('Control+d', 300)
    ok('Ctrl+D duplica lo elegido', api("window.__plano.get().S.syms.length") == nd + 1, nd)
    key('Control+z', 250)
    key('Escape')

    # ---------- Inicio, RePág, AvPág ----------
    api("window.__plano.setView && window.__plano.setView(520, 380, 1.6)"); pg.wait_for_timeout(200)
    key('Home', 300); va = api("(()=>{const v=window.__plano.get().view;return [v.cx,v.cy,v.k]})()")
    api("window.__plano.setView && window.__plano.setView(520, 380, 1.6)"); pg.wait_for_timeout(200)
    api("document.getElementById('zHome').click()"); pg.wait_for_timeout(300); vb = api("(()=>{const v=window.__plano.get().view;return [v.cx,v.cy,v.k]})()")
    ok('Inicio hace lo mismo que «Origen 0,0»', all(abs(va[i] - vb[i]) < 1e-6 * max(1, abs(vb[i])) for i in range(3)), (va, vb))
    nh = api("window.__plano.get().S.hojas.length"); c0 = api("window.__plano.get().S.cur")
    key('PageDown', 300); c1 = api("window.__plano.get().S.cur")
    key('PageUp', 300); c2 = api("window.__plano.get().S.cur")
    key('PageUp', 300); c3 = api("window.__plano.get().S.cur")
    ok('AvPág pasa a la hoja siguiente y RePág a la anterior; en la primera no pasa de largo', nh >= 2 and c1 == c0 + 1 and c2 == c0 and c3 == 0, (nh, c0, c1, c2, c3))

    # ---------- «?» y F1: la hoja de teclas ----------
    key('?', 300)
    kb = api("[].map.call(document.querySelectorAll('#dlg kbd'),k=>k.textContent)")
    ok('«?» abre la hoja «Teclas del ordenador»', dlg_open() and titulo() == 'Teclas del ordenador' and len(kb) >= 30, (titulo(), len(kb)))
    ok('la hoja lleva Espacio, T, R, W o P, Ctrl + S y Ctrl + P', all(x in kb for x in ['Espacio', 'T', 'R', 'W o P', 'Ctrl + S', 'Ctrl + P', 'Mayús + O']), kb[:12])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    ok('Esc cierra la hoja', not dlg_open())
    key('F1', 300)
    ok('F1 también abre la hoja', dlg_open() and titulo() == 'Teclas del ordenador', titulo())
    reset()

    # ---------- la tecla en la pista de cada botón ----------
    ti = api("(()=>{const o={};[].forEach.call(document.querySelectorAll('#dockQ .dq'),b=>{o[b.getAttribute('data-q')]=b.title});return o})()")
    ok('los atajos de abajo dicen su tecla al pasar el cursor (Espacio, W o P, T…)', '(Espacio)' in ti.get('select', '') and '(W o P)' in ti.get('wall', '') and '(T)' in ti.get('dim', '') and '(D)' in ti.get('door', ''), ti)
    api("window.__plano.dockLevel(2,'plo')"); pg.wait_for_timeout(350)
    tp = api("(document.querySelector('#dockStrip .db[data-tool=\"pipe:ac\"]')||{}).title")
    ok('y los de la tira, también (Tubería: agua caliente (H))', tp == 'Tubería: agua caliente (H)', tp)
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(250)

    # ---------- «Completa»: la barra de siempre también lleva su tecla y las teclas siguen valiendo ----------
    api("window.__plano.dockSet(false)"); pg.wait_for_timeout(450)
    tt = api("(()=>{const o={};[].forEach.call(document.querySelectorAll('#tools .tl'),b=>{o[b.getAttribute('data-tool')]=b.title});return o})()")
    ok('con las barras completas, al pasar el cursor por una herramienta se ve su tecla', '(W o P)' in tt.get('wall', '') and '(L)' in tt.get('luz', '') and '(A)' in tt.get('mas', ''), tt)
    key('w', 100)
    ok('y la tecla pone la herramienta (y la marca en la barra)', tool() == 'wall' and api("document.querySelector('#tools .tl.on').getAttribute('data-tool')") == 'wall', tool())
    reset()
    key('a', 300)
    ok('A abre «Más símbolos»', dlg_open() and 'símbolos' in titulo().lower(), titulo())
    reset()
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(300)

    # ---------- la ayuda lleva las teclas y un botón para ver todas ----------
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(350)
    pg.click('#dockStrip .db:has-text("Cómo se usa")'); pg.wait_for_timeout(300)
    ayuda = pg.inner_text('#dlg')
    ok('«Cómo se usa» cuenta las teclas (Espacio, T, R, «4x3», Ctrl+A) y trae el botón «Ver todas las teclas»', all(w in ayuda for w in ['Teclado (ordenador)', 'Espacio mueve y elige', 'T mide', 'R arma un cuarto', '4x3', 'Ctrl+A']) and pg.locator('#dlg .acts .bt:has-text("Ver todas las teclas")').count() == 1, ayuda[:200])
    pg.click('#dlg .acts .bt:has-text("Ver todas las teclas")'); pg.wait_for_timeout(250)
    ok('el botón abre la hoja de teclas', titulo() == 'Teclas del ordenador', titulo())
    pg.click('#dlg .acts .bt:has-text("Entendido")'); pg.wait_for_timeout(150)
    ok('«Entendido» la cierra', not dlg_open())
    e.shot('teclas_fin')
    ok('sin errores en la consola', not [x for x in e.errs if 'accounts.google' not in str(x)], e.errs[:3])
    e.close()
print('\nFALLAS:', len(fails), fails if fails else '')
