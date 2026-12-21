import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Muebles con despiece, a un toque de tecla: U o E abre el selector con el buscador listo; escribes (sin acentos ni mayúsculas, «cajones» o «cajón»,
# «2» o «dos», por nombre, grupo o pieza), ↑ ↓ te mueven, Enter pone el elegido en el plano y Esc borra lo escrito (otro Esc cierra).
# En el celular no se abre el teclado solo ni se elige el primero, y «Buscar» del teclado solo lo baja.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, tol=.15): return abs(a - b) <= tol

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1366, h=768, croquis=False, full=False).open(1300)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def st(): return api("window.__plano.get()")
    def hint(): return pg.inner_text('#hint') if pg.is_visible('#hint') else ''
    def key(k, w=150):
        pg.keyboard.press(k); pg.wait_for_timeout(w)
    def typ(s, w=220):
        pg.keyboard.type(s, delay=15); pg.wait_for_timeout(w)
    def abierto(): return api("(()=>{var g=document.getElementById('sdg');return !!(g&&!g.hidden)})()")
    def valor(): return api("(document.querySelector('#sdg .mpi')||{}).value")
    def foco_en_campo(): return api("document.activeElement===document.querySelector('#sdg .mpi')")
    def nombres(): return api("[].map.call(document.querySelectorAll('#sdg .sdcard .n'),c=>c.textContent)")
    def elegido(): return api("(document.querySelector('#sdg .sdcard.on .n')||{}).textContent")
    def fin(): return api("(document.querySelector('#sdg .mpq .fine')||{}).textContent")
    def limpiar():
        key('Control+a', 60); key('Backspace', 200)
    def fresh(un='m'):
        api("window.__plano.blank()"); pg.wait_for_timeout(150)
        S = e.S(); S['par']['un'] = un
        api("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(200)
        api("window.__plano.setView(425,550,0.9)"); pg.wait_for_timeout(60)
        return e.S()['ppm']

    ppm = fresh()
    n_tpl = len(api("window.__plano.simTpl()"))
    tpl_names = api("window.__plano.simTpl().map(id=>window.__plano.simTemplate(id).nombre)")
    ok('hay muchos modelos con despiece para buscar entre ellos', n_tpl >= 80, n_tpl)

    # ---------- la tecla ----------
    ok('al principio el selector está cerrado', not abierto())
    key('u', 450)
    ok('la tecla U abre «Muebles con despiece»', abierto() and 'Muebles con despiece' in api("document.querySelector('#sdg .sdt').textContent"))
    ok('el cursor ya está en el buscador y la tecla no se escribió en él', foco_en_campo() and valor() == '', (api("document.activeElement.className"), valor()))
    ok('salen todos los modelos y ninguno queda elegido', len(nombres()) == n_tpl and elegido() is None, (len(nombres()), elegido()))
    ok('abajo del buscador dice cómo moverse', all(x in fin() for x in ['↑ ↓', 'Enter', 'Esc']), fin())
    ok('con pantalla ancha hay un hueco para las piezas del elegido', api("(()=>{var p=document.querySelector('#sdg .mpph');return !!p&&getComputedStyle(p).display!=='none'})()"))
    key('Escape', 300)
    ok('Esc sin nada escrito cierra el selector', not abierto())
    key('e', 450)
    ok('la tecla E también lo abre', abierto() and foco_en_campo())
    key('Escape', 300)

    # ---------- buscar ----------
    key('u', 450)
    typ('gabinete')
    esp = [n for n in tpl_names if 'gabinete' in n.lower()]
    got = nombres()
    ok('«gabinete» deja solo los gabinetes', len(got) == len(esp) >= 4 and all('gabinete' in n.lower() for n in got), (got, esp))
    ok('dice cuántos salieron', fin().startswith('%d muebles' % len(esp)), fin())
    ok('el primero queda elegido y se ven sus piezas', elegido() == got[0] and api("(document.querySelector('#sdg .sdsel b')||{}).textContent") == got[0], (elegido(), got[0]))
    ok('«Poner en el plano» va arriba de la lista de piezas', api("""(()=>{var p=document.querySelector('#sdg .sdsel.mps');if(!p)return false;
        var b=[].find.call(p.querySelectorAll('button'),x=>x.textContent==='Poner en el plano'),r=p.querySelector('.dzr');
        return !!b&&!!r&&!!(b.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)})()"""))
    ok('con pantalla ancha las piezas quedan a la derecha, fijas', api("""(()=>{var p=document.querySelector('#sdg .sdsel.mps'),c=document.querySelector('#sdg .sdcard');
        return getComputedStyle(p).position==='sticky'&&p.getBoundingClientRect().left>c.getBoundingClientRect().right})()"""))
    ok('mientras se busca no estorban el párrafo ni los botones de abajo', api("!document.querySelector('#sdg .sdb>.sdi')&&![].some.call(document.querySelectorAll('#sdg .sdb .bt'),b=>b.textContent.indexOf('Diseñar')>=0)"))
    limpiar()
    ok('al borrar todo vuelven todos y los botones', len(nombres()) == n_tpl and api("[].some.call(document.querySelectorAll('#sdg .sdb .bt'),b=>b.textContent.indexOf('Diseñar')>=0)"), len(nombres()))

    typ('AEREO')
    got = nombres()
    ok('no importan los acentos ni las mayúsculas («AEREO» encuentra «Gabinete aéreo»)', 'Gabinete aéreo' in got and all('éreo' in n.lower() for n in got), got[:5])
    limpiar()
    typ('cajones')
    got = nombres()
    ok('«cajones» encuentra también lo que dice «cajón» o «cajonera»', 'Gabinete de cajones' in got and 'Cajonera' in got and any('cajón' in n for n in got), got[:8])
    limpiar()
    typ('2 puertas')
    got = nombres()
    ok('«2 puertas» encuentra lo que dice «dos puertas»', any('dos puertas' in n for n in got), got)
    limpiar()
    typ('closet')
    got = nombres()
    i_nom = got.index('Módulo de cajones para closet') if 'Módulo de cajones para closet' in got else -1
    i_gru = got.index('Ropero') if 'Ropero' in got else -1
    ok('«closet» trae también los del grupo Closet, y primero los que lo dicen en el nombre', i_nom >= 0 and i_gru > i_nom, (i_nom, i_gru, got))
    limpiar()
    typ('bisagras')
    got = nombres()
    ok('con 3 letras o más busca también en las piezas y herrajes («bisagras»)', 'Gabinete bajo' in got and len(got) > 5, got[:6])
    limpiar()
    typ('ca')
    got = nombres()
    ok('con 2 letras solo busca en los nombres (no sale casi todo por una pieza)', 0 < len(got) < n_tpl and all('ca' in n.lower() for n in got), (len(got), [n for n in got if 'ca' not in n.lower()][:5]))
    limpiar()
    typ('zzzz')
    ok('si no hay nada lo dice', len(nombres()) == 0 and 'No hay muebles con «zzzz»' in api("document.querySelector('#sdg .mpw .sdi').textContent") and fin().startswith('Ningún mueble'), (nombres(), fin()))
    key('Enter', 300)
    ok('Enter sin resultados no pone nada ni cierra, y avisa', abierto() and 'No hay ningún mueble' in api("(document.querySelector('#sdg .sdmsg')||{}).textContent||''"))

    # ---------- Esc, borrar ----------
    key('Escape', 250)
    ok('el primer Esc borra lo escrito y deja el selector abierto', abierto() and valor() == '' and len(nombres()) == n_tpl and foco_en_campo(), (abierto(), valor(), len(nombres())))
    typ('mesa')
    ok('el botón ✕ del campo aparece con texto', api("(()=>{var b=document.querySelector('#sdg .mpf .sdx');return !!b&&!b.hidden&&getComputedStyle(b).display!=='none'})()"))
    pg.click('#sdg .mpf .sdx'); pg.wait_for_timeout(250)
    ok('y lo borra y deja el cursor en el campo', valor() == '' and foco_en_campo() and len(nombres()) == n_tpl, (valor(), len(nombres())))
    ok('sin texto el ✕ del campo se esconde', api("(()=>{var b=document.querySelector('#sdg .mpf .sdx');return !b||b.hidden||getComputedStyle(b).display==='none'})()"))

    # ---------- flechas ----------
    typ('gabinete')
    got = nombres()
    key('ArrowDown', 200)
    ok('↓ pasa al siguiente y se ven sus piezas', elegido() == got[1] and api("document.querySelector('#sdg .sdsel b').textContent") == got[1], (elegido(), got[:2]))
    key('ArrowDown', 200)
    key('ArrowUp', 200)
    ok('↑ vuelve al anterior', elegido() == got[1], elegido())
    key('ArrowUp', 200)
    key('ArrowUp', 200)
    ok('↑ desde el primero salta al último', elegido() == got[-1], (elegido(), got[-1]))
    key('ArrowDown', 200)
    ok('↓ desde el último salta al primero', elegido() == got[0], elegido())
    key('ArrowDown', 150); key('ArrowDown', 200)
    ok('el cursor se queda en el campo (flechas no lo mueven)', foco_en_campo() and valor() == 'gabinete', (foco_en_campo(), valor()))
    key('Backspace', 250)
    ok('al cambiar lo escrito vuelve a valer el primero', elegido() == nombres()[0], (elegido(), nombres()[:2]))
    limpiar()

    # ---------- una letra donde sea pasa al buscador ----------
    pg.click('#sdg .sdcard >> nth=2'); pg.wait_for_timeout(250)
    sel0 = elegido()
    ok('tocar un mueble lo elige y enseña sus piezas (como siempre)', sel0 is not None and api("document.querySelector('#sdg .sdsel b').textContent") == sel0, sel0)
    key('c', 250)
    ok('una letra con el cursor fuera del campo se escribe en el buscador', foco_en_campo() and valor() == 'c', (foco_en_campo(), valor()))
    limpiar()
    pg.click('#sdg .sdcard >> nth=2'); pg.wait_for_timeout(250)
    ok('sin lo escrito, el mueble que tocaste antes ya no queda elegido; tocar uno lo elige', elegido() is not None, elegido())
    pg.click('#sdg .sdcard >> nth=2'); pg.wait_for_timeout(250)
    ok('y tocarlo otra vez lo suelta (como siempre, sin buscar)', elegido() is None, elegido())
    key('w', 250)
    ok('las teclas del plano no actúan con el selector abierto (W va al buscador)', valor() == 'w' and st()['tool'] == 'select', (valor(), st()['tool']))
    limpiar()

    # ---------- Enter pone el mueble ----------
    typ('cajonera')
    got = nombres()
    ok('«cajonera» trae primero la Cajonera', got[0] == 'Cajonera', got[:3])
    lib0 = len(api("window.__plano.simLib()"))
    key('Enter', 500)
    ok('Enter la pone: se cierra el selector y queda en Mis muebles', (not abierto()) and len(api("window.__plano.simLib()")) == lib0 + 1 and any(d['nombre'] == 'Cajonera' for d in api("window.__plano.simLib()")), (abierto(), api("window.__plano.simLib().map(d=>d.nombre)")))
    ok('y queda armada para ponerla en el plano', str(st()['tool']).startswith('o:') and 'Toca el plano' in hint(), (st()['tool'], hint()))
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(250)
    O = e.S()['objs']
    ok('un toque en el plano la pone, con sus medidas de fábrica (50 × 45 cm)', len(O) == 1 and near(O[0]['w'], .5 * ppm, .8) and near(O[0]['h'], .45 * ppm, .8), O)
    pg.keyboard.type('0.8', delay=15); pg.wait_for_timeout(120); key('Enter', 200)
    O = e.S()['objs']
    ok('y escribir el ancho (0.8) + Enter lo deja de 80 cm, como cualquier mueble', len(O) == 1 and near(O[0]['w'], .8 * ppm, .5), O)
    key('u', 450)
    typ('cajonera')
    got = nombres()
    ok('la plantilla copiada ya no sale repetida: solo queda la tuya', got.count('Cajonera') == 1 and 'tuyo' in api("(document.querySelector('#sdg .sdsel small')||{}).textContent||''"), (got, api("(document.querySelector('#sdg .sdsel small')||{}).textContent")))
    key('Escape', 200); key('Escape', 300)
    key('u', 450)
    ok('al abrir de nuevo sale en limpio: sin lo escrito ni lo elegido', valor() == '' and elegido() is None and len(nombres()) == n_tpl, (valor(), elegido(), len(nombres())))
    key('Escape', 300)

    # ---------- la hoja de teclas y la pista del botón ----------
    key('?', 400)
    txt = api("document.getElementById('dlg').innerText")
    ok('la hoja de teclas lista «U o E» con los muebles con despiece', all(x in txt for x in ['Muebles', 'U o E', 'Muebles con despiece']), txt[:200])
    key('u', 400)
    ok('con una ventana abierta la tecla no abre el selector', not abierto())
    key('Escape', 250)
    api("window.__plano.dockSet(true)"); pg.wait_for_timeout(250)
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(300)
    tt = api("(()=>{var b=[].find.call(document.querySelectorAll('#dockStrip .db'),x=>x.textContent.trim()==='Con despiece');return b?b.title:null})()")
    ok('el botón «Con despiece» dice su tecla al pasar el cursor', tt == 'Con despiece (U o E)', tt)
    api("t=>{const b=[].find.call(document.querySelectorAll('#dockStrip .db'),x=>x.textContent.trim()===t);b.click()}", 'Con despiece'); pg.wait_for_timeout(450)
    ok('y con ese botón también se abre con el cursor listo en el buscador', abierto() and foco_en_campo() and valor() == '', (abierto(), foco_en_campo(), valor()))
    key('Escape', 300)
    api("window.__plano.dockLevel(0)"); pg.wait_for_timeout(150)
    e.close()

    # ---------- en el celular ----------
    m = Ed(p, mobile=True, w=390, h=844).open(800)
    mp = m.pg
    mapi = lambda js, a=None: mp.evaluate(js, a) if a is not None else mp.evaluate(js)
    mapi("window.__plano.dockSet(true)"); mp.wait_for_timeout(300)
    mapi("window.__plano.dockLevel(2,'mue')"); mp.wait_for_timeout(300)
    mapi("t=>{const b=[].find.call(document.querySelectorAll('#dockStrip .db'),x=>x.textContent.trim()===t);b.scrollIntoView({inline:'center'});b.click()}", 'Con despiece'); mp.wait_for_timeout(500)
    def mfoco(): return mapi("document.activeElement===document.querySelector('#sdg .mpi')")
    def mnombres(): return mapi("[].map.call(document.querySelectorAll('#sdg .sdcard .n'),c=>c.textContent)")
    ok('en el celular se abre sin subir el teclado', mapi("(()=>{var g=document.getElementById('sdg');return !!(g&&!g.hidden)})()") and not mfoco())
    ok('y sin las instrucciones de teclas', mapi("(document.querySelector('#sdg .mpq .fine')||{}).textContent") == '')
    mapi("document.querySelector('#sdg .mpi').focus()")
    mp.keyboard.type('cama', delay=15); mp.wait_for_timeout(300)
    got = mnombres()
    ok('al escribir filtra igual', len(got) >= 3 and all('cama' in n.lower() for n in got), got)
    ok('pero no elige ninguno: se ve la lista, sin vista previa', mapi("document.querySelectorAll('#sdg .sdcard.on').length") == 0 and mapi("document.querySelectorAll('#sdg .sdsel b').length") == 0)
    ok('dice cuántos salieron, sin teclas', mapi("document.querySelector('#sdg .mpq .fine').textContent") == '%d muebles' % len(got), mapi("document.querySelector('#sdg .mpq .fine').textContent"))
    ok('mientras se busca se esconden los botones de abajo para que la lista quede a la vista', mapi("![].some.call(document.querySelectorAll('#sdg .sdb .bt'),b=>b.textContent.indexOf('Diseñar')>=0)"))
    mp.keyboard.press('Enter'); mp.wait_for_timeout(300)
    ok('«Buscar» del teclado solo lo baja: no pone nada', mapi("(()=>{var g=document.getElementById('sdg');return !g.hidden})()") and not mfoco() and mapi("String(window.__plano.get().tool)") == 'select' and mapi("(window.__plano.get().S.objs||[]).length") == 0)
    mapi("document.querySelectorAll('#sdg .sdcard')[1].click()"); mp.wait_for_timeout(300)
    ok('tocar uno enseña sus piezas, con «Poner en el plano» arriba', mapi("""(()=>{var p=document.querySelector('#sdg .sdsel.mps');if(!p)return false;
        var b=[].find.call(p.querySelectorAll('button'),x=>x.textContent==='Poner en el plano'),r=p.querySelector('.dzr');
        return !!b&&!!r&&!!(b.compareDocumentPosition(r)&Node.DOCUMENT_POSITION_FOLLOWING)})()"""))
    mapi("document.querySelector('#sdg .mpf .sdx').click()"); mp.wait_for_timeout(300)
    ok('el ✕ del campo borra y vuelven todos con sus botones', len(mnombres()) == n_tpl and mapi("[].some.call(document.querySelectorAll('#sdg .sdb .bt'),b=>b.textContent.indexOf('Diseñar')>=0)"), len(mnombres()))
    m.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
