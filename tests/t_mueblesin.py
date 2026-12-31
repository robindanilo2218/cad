import sys, json, re, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# Muebles sin despiece (cama, sofá, closet, refri, estufa, inodoro, gradas…) a un toque de tecla: Mayús + U (o Mayús + E) abre el buscador con el cursor
# listo; escribes (sin acentos ni mayúsculas, por nombre, grupo u otra forma de decirlo), ↑ ↓ te mueven, Enter deja la pieza lista para tocar el plano
# y Esc borra lo escrito (otro Esc cierra). U o E siguen abriendo los muebles con despiece.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)
def near(a, b, tol=.8): return abs(a - b) <= tol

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
    def titulo(): return api("(document.querySelector('#sdg .sdt')||{}).textContent")
    def valor(): return api("(document.querySelector('#sdg .mpi')||{}).value")
    def foco_en_campo(): return api("document.activeElement===document.querySelector('#sdg .mpi')")
    def nombres(): return api("[].map.call(document.querySelectorAll('#sdg .sdcard .n'),c=>c.textContent)")
    def elegido(): return api("(document.querySelector('#sdg .sdcard.on .n')||{}).textContent")
    def fin(): return api("(document.querySelector('#sdg .mpq .fine')||{}).textContent")
    def limpiar():
        key('Control+a', 60); key('Backspace', 200)
    def fresh():
        api("window.__plano.blank()"); pg.wait_for_timeout(150)
        S = e.S(); S['par']['un'] = 'm'
        api("t=>window.__plano.load(t)", json.dumps(S)); pg.wait_for_timeout(200)
        api("window.__plano.setView(425,550,0.9)"); pg.wait_for_timeout(60)
        return e.S()['ppm']

    ppm = fresh()
    # ---------- la tecla ----------
    ok('al principio el buscador está cerrado', not abierto())
    key('Shift+U', 450)
    ok('Mayús + U abre «Muebles sin despiece»', abierto() and titulo() == 'Muebles sin despiece', (abierto(), titulo()))
    ok('el cursor ya está en el buscador y la tecla no se escribió en él', foco_en_campo() and valor() == '', (api("document.activeElement.className"), valor()))
    todos = nombres(); n_all = len(todos)
    base = ['Gradas', 'Refrigerador', 'Estufa', 'Fregadero', 'Gabinetes', 'Inodoro', 'Lavamanos', 'Ducha', 'Tina', 'Lavadora', 'Secadora', 'Pila', 'Cama matrimonial', 'Cama sencilla', 'Closet', 'Mesa', 'Sofá', 'Escritorio', 'Banca', 'Mueble']
    ok('salen las 20 piezas de siempre y el catálogo grande, sin nombres repetidos, y ninguna queda elegida', all(n in todos for n in base) and len(todos) >= 140 and len(set(todos)) == len(todos) and elegido() is None, (len(todos), [n for n in base if n not in todos], sorted(set(n for n in todos if todos.count(n) > 1))))
    lib_dz = api("window.__plano.simLib().filter(d=>d.despiece).map(d=>d.nombre)")
    ok('lo mío con despiece no sale aquí (está en U o E)', not any(n in todos for n in lib_dz), (lib_dz[:5],))
    ok('abajo del buscador dice cómo moverse', all(x in fin() for x in ['↑ ↓', 'Enter', 'Esc']), fin())
    key('Escape', 300)
    ok('Esc sin nada escrito cierra', not abierto())
    key('Shift+E', 450)
    ok('Mayús + E también lo abre', abierto() and titulo() == 'Muebles sin despiece' and foco_en_campo(), titulo())
    key('Escape', 300)
    key('u', 450)
    ok('la U sola sigue abriendo los muebles con despiece', abierto() and titulo() == 'Muebles con despiece', titulo())
    key('Escape', 300)
    key('Shift+O', 200)
    ok('Mayús + O sigue siendo la toma de 240 V', st()['tool'] == 't240', st()['tool'])
    key('o', 200)
    ok('y la O la de 120 V', st()['tool'] == 't120', st()['tool'])
    key('Escape', 200); key('Escape', 200)

    # ---------- buscar ----------
    key('Shift+U', 450)
    typ('cama')
    got = nombres()
    ok('«cama» deja las camas, la litera y la cuna, con la matrimonial primero y elegida', got[:1] == ['Cama matrimonial'] and {'Cama queen', 'Cama king', 'Cama semimatrimonial', 'Cama sencilla', 'Litera', 'Cuna'} <= set(got) and elegido() == 'Cama matrimonial', (got, elegido()))
    ok('dice cuántas salieron', fin().startswith('%d piezas' % len(got)), fin())
    limpiar()
    ok('al borrar todo vuelven todas', len(nombres()) == n_all, len(nombres()))
    typ('SOFA')
    ok('no importan los acentos ni las mayúsculas («SOFA» encuentra los sofás)', nombres()[:1] == ['Sofá'] and all(n.startswith('Sofá') for n in nombres()), nombres())
    limpiar()
    typ('refri')
    ok('«refri» encuentra el refrigerador', nombres()[:1] == ['Refrigerador'], nombres())
    limpiar()
    typ('nevera')
    ok('«nevera» también (otra forma de decirlo)', nombres()[:1] == ['Refrigerador'], nombres())
    limpiar()
    typ('sanitario')
    ok('«sanitario» es el inodoro', nombres()[:1] == ['Inodoro'], nombres())
    limpiar()
    typ('regadera')
    ok('«regadera» es la ducha', nombres()[:1] == ['Ducha'], nombres())
    limpiar()
    typ('armario')
    ok('«armario» es el closet', nombres()[:1] == ['Closet'], nombres())
    limpiar()
    typ('cocina')
    ok('«cocina» trae las de su grupo: refrigerador, estufa, fregadero, gabinetes…', {'Refrigerador', 'Estufa', 'Fregadero', 'Gabinetes'} <= set(nombres()), nombres())
    limpiar()
    typ('baño')
    ok('«baño» trae las de su grupo', {'Ducha', 'Inodoro', 'Lavamanos', 'Tina'} <= set(nombres()), nombres())
    limpiar()
    typ('zzzz')
    ok('si no hay nada lo dice', len(nombres()) == 0 and 'No hay piezas con «zzzz»' in api("document.querySelector('#sdg .sdb .sdi').textContent") and fin().startswith('Ninguna pieza'), (nombres(), fin()))
    key('Enter', 300)
    ok('Enter sin resultados no pone nada ni cierra, y avisa', abierto() and 'No hay ninguna pieza' in api("(document.querySelector('#sdg .sdmsg')||{}).textContent||''"))
    key('Escape', 250)
    ok('el primer Esc borra lo escrito y deja abierto', abierto() and valor() == '' and len(nombres()) == n_all and foco_en_campo(), (abierto(), valor(), len(nombres())))
    ok('con el buscador vacío sale el párrafo que explica y los grupos', api("!!document.querySelector('#sdg .sdb>.sdi')") and api("[].map.call(document.querySelectorAll('#sdg .sdchip'),c=>c.textContent).join()").startswith('Todas,Sala,Comedor,Cocina,Dormitorio,Baño,Lavandería,Estudio y oficina'), api("[].map.call(document.querySelectorAll('#sdg .sdchip'),c=>c.textContent).join()"))
    pg.click('#sdg .sdchip:has-text("Baño")'); pg.wait_for_timeout(250)
    ok('tocar un grupo deja solo las suyas', {'Ducha', 'Inodoro', 'Lavamanos', 'Tina'} <= set(nombres()) and 'Estufa' not in nombres(), nombres())
    pg.click('#sdg .sdchip:has-text("Todas")'); pg.wait_for_timeout(250)
    ok('y «Todas» las trae otra vez', len(nombres()) == n_all, len(nombres()))

    # ---------- flechas y Enter ----------
    typ('cama')
    got = nombres()
    key('ArrowDown', 200)
    ok('↓ pasa a la siguiente', elegido() == got[1], (elegido(), got))
    key('ArrowUp', 200)
    key('ArrowUp', 200)
    ok('↑ desde la primera salta a la última', elegido() == got[-1], (elegido(), got))
    key('ArrowDown', 200)
    ok('y desde la última salta a la primera', elegido() == got[0], (elegido(), got))
    ok('el cursor se queda en el campo', foco_en_campo() and valor() == 'cama', (foco_en_campo(), valor()))
    limpiar()
    typ('cama sencilla')
    ok('«cama sencilla» la deja de primera', elegido() == 'Cama sencilla', (elegido(), nombres()))
    key('Enter', 500)
    ok('Enter la deja lista para ponerla: cierra el buscador y arma la cama sencilla', (not abierto()) and st()['tool'] == 'o:camas' and 'Toca el plano para poner: cama sencilla' in hint(), (abierto(), st()['tool'], hint()))
    pg.mouse.click(*e.c(300, 300)); pg.wait_for_timeout(250)
    O = e.S().get('objs') or []
    ok('un toque en el plano la pone con sus medidas de siempre (1 × 1.9 m)', len(O) == 1 and O[0]['t'] == 'camas' and near(O[0]['w'], 1 * ppm) and near(O[0]['h'], 1.9 * ppm), O)
    pg.keyboard.type('1.2', delay=15); pg.wait_for_timeout(120); key('Enter', 200)
    O = e.S().get('objs') or []
    ok('y escribir el ancho (1.2) + Enter la deja de 1.2 m, como cualquier mueble', len(O) == 1 and near(O[0]['w'], 1.2 * ppm, .5), O)
    key('Escape', 200)

    key('Shift+U', 450)
    typ('refri')
    key('Enter', 500)
    ok('«refri» y Enter arman el refrigerador', st()['tool'] == 'o:ref', st()['tool'])
    pg.mouse.click(*e.c(600, 300)); pg.wait_for_timeout(250)
    O = e.S().get('objs') or []
    ok('y queda en el plano', len(O) == 2 and O[1]['t'] == 'ref', [o['t'] for o in O])
    key('Enter', 250)
    key('Escape', 200)

    # ---------- con el ratón ----------
    key('Shift+U', 450)
    pg.click('#sdg .sdcard:has-text("Sofá")'); pg.wait_for_timeout(400)
    ok('tocar una pieza la deja lista para el plano y cierra', (not abierto()) and st()['tool'] == 'o:sofa', (abierto(), st()['tool']))
    key('Escape', 250)
    key('Shift+U', 450)
    ok('al abrir de nuevo sale en limpio', valor() == '' and elegido() is None and len(nombres()) == n_all, (valor(), elegido(), len(nombres())))
    key('Escape', 300)

    # ---------- mis símbolos sin despiece sí salen (los con despiece, en U o E) ----------
    tpl = api("window.__plano.simTemplate(window.__plano.simTpl()[0])")
    sin = json.loads(json.dumps(tpl)); sin['id'] = 'm_sin1'; sin['nombre'] = 'Banquito de prueba'; sin.pop('despiece', None)
    con = json.loads(json.dumps(tpl)); con['id'] = 'm_con1'; con['nombre'] = 'Banquito con cortes'
    api("d=>window.__plano.simPut(d)", sin); api("d=>window.__plano.simPut(d)", con); pg.wait_for_timeout(200)
    key('Shift+U', 450)
    typ('banquito')
    got = nombres()
    ok('uno mío sin despiece sale, y el que lleva despiece no', got == ['Banquito de prueba'], got)
    key('Enter', 500)
    ok('y Enter lo arma para ponerlo', st()['tool'] == 'o:m_sin1', st()['tool'])
    key('Escape', 200)
    key('u', 450)
    typ('banquito')
    got = nombres()
    ok('el que lleva despiece sale en U o E y el otro no', 'Banquito con cortes' in got and 'Banquito de prueba' not in got, got)
    key('Escape', 200); key('Escape', 300)

    # ---------- la hoja de teclas y con una ventana abierta ----------
    key('?', 400)
    txt = api("document.getElementById('dlg').innerText")
    ok('la hoja de teclas lista «Mayús + U o E» con los muebles sin despiece', all(x in txt for x in ['Mayús + U o E', 'Muebles sin despiece', 'U o E', 'Muebles con despiece']), txt[:300])
    key('Shift+U', 400)
    ok('con una ventana abierta la tecla no abre el buscador', not abierto())
    key('Escape', 250)
    e.close()

print('resumen: fallas', len(fails), fails)
sys.exit(1 if fails else 0)
