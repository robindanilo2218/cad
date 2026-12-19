import sys, json, re, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# El botón atrás del teléfono: cierra de a una cosa hasta llegar al plano; en el plano avisa y el segundo atrás sale.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def sym(i, t, x, y):
    return {'id': 's%d' % i, 't': t, 'x': x, 'y': y, 'on': 1, 'tg': [14, -13, 'start']}
PLAN = {"v": 1, "seq": 200, "ppm": 75, "nodes": {}, "walls": [], "wins": [], "syms": [sym(1, 't120', 300, 300), sym(2, 'luz', 420, 300)], "txts": [], "dims": []}

def abrir(p, ios=False):
    e = Ed(p, mobile=True, w=390, h=844, croquis=False)
    if ios: e.pg.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
    e.open(900)
    return e

with sync_playwright() as p:
    e = abrir(p)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def D(): return api("window.__plano.dock()")
    def AT(): return api("window.__plano.at()")
    def st(): return api("history.state&&history.state.cad")
    def toast(): return api("document.getElementById('toast').textContent||''")
    def back(ms=380):
        api("history.back()"); pg.wait_for_timeout(ms)
    def vis(sel):
        return api("s=>{const e=document.querySelector(s);if(!e)return false;const c=getComputedStyle(e),r=e.getBoundingClientRect();return !e.hidden&&c.display!=='none'&&c.visibility!=='hidden'&&r.width>0&&r.height>0}", sel)
    def hlen(): return api("history.length")
    def load(): api("t=>window.__plano.load(t)", json.dumps(PLAN)); pg.wait_for_timeout(250)
    load()

    # ---------- la guarda ----------
    ok('al abrir está activo y la entrada es la base (todavía sin guarda)', AT()['on'] is True and st() == 'base' and AT()['has'] is False, (AT(), st()))
    n0 = hlen()
    e.tap(500, 200); pg.wait_for_timeout(150)
    ok('con el primer toque se pone la guarda: una entrada más en el historial', st() == 'guard' and hlen() == n0 + 1 and AT()['has'] is True, (st(), n0, hlen()))
    n1 = hlen()
    def intacto(nombre):
        ok(nombre + ': la guarda sigue puesta y el historial no crece', st() == 'guard' and hlen() == n1 and AT()['has'] is True, (st(), hlen(), n1))

    # ---------- 1) las capas ----------
    pg.click('#dtC'); pg.wait_for_timeout(250)
    ok('abre el panel de capas', vis('#layers'))
    back()
    ok('atrás cierra el panel de capas', not vis('#layers'))
    intacto('capas')

    # ---------- 2) las hojas de arriba ----------
    pg.click('#dtH'); pg.wait_for_timeout(250)
    ok('abre la barra de hojas', D()['top'] == 1 and vis('#hojas'))
    back()
    ok('atrás esconde la barra de hojas', D()['top'] == 0 and not vis('#hojas'), D())
    intacto('hojas')

    # ---------- 3) la tira del engranaje con una ventana encima: primero la ventana, luego la tira ----------
    pg.click('#dock .dc[data-cat=eng]'); pg.wait_for_timeout(250)
    ok('abre la tira del engranaje', D()['lv'] == 2, D())
    pg.click('#dtA'); pg.wait_for_timeout(450)
    ok('encima abre «Guardar y abrir»', vis('#dlg') and api("(document.querySelector('#dlg h3')||{}).textContent") == 'Guardar y abrir')
    back()
    ok('atrás cierra primero la ventana y la tira sigue abierta', not vis('#dlg') and D()['lv'] == 2, (vis('#dlg'), D()))
    intacto('ventana')
    back()
    ok('el siguiente atrás cierra la tira', D()['lv'] < 2, D())
    intacto('tira')

    # ---------- 4) lo elegido ----------
    e.tap(300, 300); pg.wait_for_timeout(200)
    ok('se elige una pieza', e.st()['sel'] is not None and vis('#insp'), e.st()['sel'])
    back()
    ok('atrás suelta lo elegido y se va la tarjeta', e.st()['sel'] is None and not vis('#insp'), (e.st()['sel'], vis('#insp')))
    intacto('elegir')

    # ---------- 5) una herramienta con la tira abierta: tira, luego herramienta ----------
    api("window.__plano.dockLevel(2,'ele')"); pg.wait_for_timeout(200)
    pg.click('#dockStrip .db[data-tool=luz]'); pg.wait_for_timeout(250)
    ok('queda armada la luminaria con la tira abierta', e.st()['tool'] == 'luz' and D()['lv'] == 2, (e.st()['tool'], D()))
    back()
    ok('atrás cierra la tira y la herramienta sigue', D()['lv'] < 2 and e.st()['tool'] == 'luz', (D(), e.st()['tool']))
    back()
    ok('el siguiente atrás suelta la herramienta (vuelve a Mover)', e.st()['tool'] == 'select', e.st()['tool'])
    intacto('herramienta')

    # ---------- 6) la lista con el menú encima ----------
    pg.click('#dtL'); pg.wait_for_timeout(350)
    ok('se abre la lista', vis('#viewList') and not vis('#dockWrap'))
    pg.click('#bMenu'); pg.wait_for_timeout(250)
    ok('y el menú encima', vis('#menu'))
    back()
    ok('atrás cierra el menú y la lista sigue', not vis('#menu') and vis('#viewList'), (vis('#menu'), vis('#viewList')))
    back()
    ok('el siguiente atrás vuelve al plano', not vis('#viewList') and vis('#dockWrap'), (vis('#viewList'), vis('#dockWrap')))
    intacto('lista')

    # ---------- 7) el diseñador de símbolos ----------
    api("window.__plano.dockLevel(2,'mue')"); pg.wait_for_timeout(200)
    pg.click('#dockStrip .db:has-text("Mis muebles")'); pg.wait_for_timeout(500)
    ok('se abre el diseñador (Mis muebles)', vis('#sdg'))
    back(600)
    ok('atrás sale del diseñador y queda el plano', not vis('#sdg') and vis('#dockWrap'), (vis('#sdg'), vis('#dockWrap')))
    intacto('diseñador')
    api("window.__plano.dockLevel(0)")

    # ---------- 8) «Solo plano» ----------
    api("window.__plano.dockLevel(2,'eng')"); pg.wait_for_timeout(200)
    pg.click('#dockStrip .db:has-text("Solo plano")'); pg.wait_for_timeout(300)
    ok('queda solo el plano', api("document.getElementById('app').classList.contains('solo')"))
    back()
    ok('atrás saca de «Solo plano»', not api("document.getElementById('app').classList.contains('solo')"))
    intacto('solo plano')

    # ---------- 9) la foto de fondo (modo encima del plano) y el modo de cotas ----------
    ok('las cosas que se cierran con atrás son las que hay: nada abierto → atClose no cierra nada', api("window.__plano.atClose()") is False)

    # ---------- 10) en el plano y sin nada abierto: avisa; el segundo atrás sale ----------
    back()
    ok('en el plano, atrás avisa «Toca atrás otra vez para salir»', 'Toca atrás otra vez para salir' in toast(), toast())
    ok('la app sigue ahí y la guarda se gastó (queda en la base)', pg.url != 'about:blank' and st() == 'base' and AT()['has'] is False, (pg.url, st(), AT()))
    e.tap(500, 200); pg.wait_for_timeout(150)
    ok('un toque en la pantalla cancela la salida: la guarda vuelve', st() == 'guard' and AT()['has'] is True, (st(), AT()))
    back()
    ok('otra vez avisa', 'Toca atrás otra vez para salir' in toast() and st() == 'base')
    pg.wait_for_timeout(2900)
    ok('si no vuelves a tocar atrás, pasado el aviso la guarda se pone sola', st() == 'guard' and AT()['has'] is True, (st(), AT()))
    api("document.getElementById('toast').textContent=''")
    back()
    try: api("history.back()")        # el segundo atrás saca de la app: la página se va y el evaluate se corta
    except Exception: pass
    pg.wait_for_timeout(900)
    ok('dos atrás seguidos sacan de la app (queda la página de antes)', pg.url == 'about:blank', pg.url)

    ok('sin errores en la consola', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:3])
    e.close()

    # ---------- iPhone con la app instalada: atrás solo cierra, nunca avisa ni deja salir ----------
    e = abrir(p, ios=True); pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    load()
    ok('en la app de iPhone se detecta', AT()['ios'] is True, AT())
    e.tap(500, 200); pg.wait_for_timeout(150)
    pg.click('#dtC'); pg.wait_for_timeout(250)
    back()
    ok('iPhone: atrás cierra lo abierto', not vis('#layers') and st() == 'guard')
    back(); back()
    ok('iPhone: en el plano atrás no avisa, no sale y la guarda se queda puesta', 'Toca atrás' not in toast() and pg.url != 'about:blank' and st() == 'guard', (toast(), pg.url, st()))
    e.close()

print('\nFALLAS:', fails if fails else 'ninguna')
sys.exit(1 if fails else 0)
