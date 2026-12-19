import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

K1 = 'plano-editor-v1'
def slot(pg): return pg.evaluate("window.__plano.slot()")
def ls(pg, k): return pg.evaluate("k=>localStorage.getItem(k)", k)
def plan(pg): return json.loads(pg.evaluate("window.__plano.state()"))
def title(pg): return pg.evaluate("document.title")
def toast(pg): return pg.evaluate("document.getElementById('toast').textContent||''")
def obra(pg, t):
    pg.evaluate("t=>window.__plano.setCj({ob:t})", t); pg.wait_for_timeout(120)
def newtab(ctx, stub=True, wait=1000):
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    if stub: pg.add_init_script(STUB)
    pg.goto(URL); pg.wait_for_timeout(wait)
    return pg, errs

NOLOCKS = "try{Object.defineProperty(navigator,'locks',{value:undefined,configurable:true})}catch(e){}"

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1000)
    p1 = e.pg
    ctx = e.ctx
    errs_all = [e.errs]

    # ---------- 1. la primera pestaña es el plano de siempre
    s1 = slot(p1)
    ok('pestaña 1: casilla 1 y la llave de siempre', s1['n'] == 1 and s1['key'] == K1 and s1['shared'] is False, s1)
    n_w1 = len(plan(p1)['walls'])
    ok('pestaña 1: arranca con el plano de ejemplo', n_w1 > 5, n_w1)
    ok('pestaña 1: el título no lleva número', '(' not in title(p1), title(p1))
    obra(p1, 'Casa Uno')                       # un cambio de verdad → se guarda en el aparato
    ok('pestaña 1: guardó su plano en la llave de siempre', json.loads(ls(p1, K1) or 'null') and (json.loads(ls(p1, K1)).get('cj') or {}).get('ob') == 'Casa Uno')
    ok('pestaña 1: el título lleva el nombre del proyecto', title(p1) == 'Casa Uno · Editor de plano eléctrico', title(p1))
    saved1 = ls(p1, K1)

    # ---------- 2. la segunda pestaña: plano 2, en blanco, aparte
    p2, er2 = newtab(ctx); errs_all.append(er2)
    s2 = slot(p2)
    ok('pestaña 2: casilla 2 y su propia llave', s2['n'] == 2 and s2['key'] == K1 + '-p2' and s2['shared'] is False, s2)
    st2 = plan(p2)
    ok('pestaña 2: arranca en blanco (sin paredes ni símbolos)', len(st2['walls']) == 0 and len(st2['syms']) == 0 and len(st2['txts']) == 2, (len(st2['walls']), len(st2['syms']), len(st2['txts'])))
    ok('pestaña 2: no trae el nombre del proyecto de la 1', not (st2.get('cj') or {}).get('ob'), st2.get('cj'))
    ok('pestaña 2: el título lleva (2)', title(p2) == 'Editor de plano eléctrico (2)', title(p2))
    ok('pestaña 2: avisa que trabaja aparte', 'Plano 2' in toast(p2) and 'aparte' in toast(p2), toast(p2))
    ok('pestaña 2: no tocó el plano 1 guardado', ls(p1, K1) == saved1)
    ok('pestaña 2: todavía no escribió su llave (nada que guardar)', ls(p2, K1 + '-p2') is None, ls(p2, K1 + '-p2'))

    # ---------- 3. cada pestaña guarda lo suyo
    obra(p2, 'Casa Dos')
    ok('pestaña 2: guarda en su llave', (json.loads(ls(p2, K1 + '-p2') or '{}').get('cj') or {}).get('ob') == 'Casa Dos')
    ok('pestaña 2: el plano 1 sigue igual en el aparato', ls(p1, K1) == saved1)
    ok('pestaña 2: el título cambia con el proyecto', title(p2) == 'Casa Dos · Editor de plano eléctrico (2)', title(p2))
    obra(p1, 'Casa Uno B')
    ok('pestaña 1: guarda en la suya', (json.loads(ls(p1, K1)).get('cj') or {}).get('ob') == 'Casa Uno B')
    ok('pestaña 1: el plano 2 guardado no cambió', (json.loads(ls(p2, K1 + '-p2')).get('cj') or {}).get('ob') == 'Casa Dos')
    ok('cada pestaña ve solo lo suyo en memoria', plan(p1)['cj']['ob'] == 'Casa Uno B' and plan(p2)['cj']['ob'] == 'Casa Dos')
    ok('la 1 conserva sus paredes', len(plan(p1)['walls']) == n_w1)
    # una pared en la pestaña 2 no aparece en la 1
    pw = plan(p2); pw['nodes'] = {'n1': {'x': 100, 'y': 100}, 'n2': {'x': 300, 'y': 100}}; pw['walls'] = [{'id': 'w1', 'a': 'n1', 'b': 'n2'}]
    p2.evaluate("j=>{window.__plano.load(j);window.__plano.setCj({ob:'Casa Dos B'})}", json.dumps(pw)); p2.wait_for_timeout(150)
    ok('pestaña 2: su pared se guardó en su llave', len(json.loads(ls(p2, K1 + '-p2'))['walls']) == 1)
    ok('pestaña 1: su guardado no recibió esa pared', len(json.loads(ls(p1, K1))['walls']) == n_w1)

    # ---------- 4. la nube es solo del plano 1
    p1.wait_for_timeout(1200)
    w1 = p1.evaluate("window.__dbWrites"); w2 = p2.evaluate("window.__dbWrites")
    ok('nube: la pestaña 1 escribió', w1 >= 1, w1)
    ok('nube: la pestaña 2 no escribió nada', w2 == 0, w2)
    ok('nube: el documento es el plano 1', 'Casa Uno' in (p1.evaluate("window.__dbdocs['plan/main'] && window.__dbdocs['plan/main'].json") or ''))
    p2.evaluate("document.getElementById('bMenu').click()"); p2.wait_for_timeout(120)
    st_txt = p2.evaluate("(document.getElementById('saveSt')||{}).textContent||''")
    ok('menú de la pestaña 2: dice que es el plano 2, aparte, solo en este aparato', 'Plano 2' in st_txt and 'solo en este dispositivo' in st_txt, st_txt)
    p2.keyboard.press('Escape'); p2.evaluate("var m=document.getElementById('menu');if(m)m.hidden=true")

    # ---------- 5. Guardar y abrir cuenta cuál plano es y qué otros hay
    def abrir(pg, tab=None):
        pg.evaluate("document.getElementById('dtA').click()"); pg.wait_for_timeout(500)
        if tab: pg.click('#dlg .arseg button[data-t=%s]' % tab); pg.wait_for_timeout(500)
    abrir(p2)
    txt = p2.evaluate("(document.getElementById('dlg').innerText)||''")
    ok('Guardar y abrir (2): dice «Este es el plano 2»', 'Este es el plano 2' in txt, txt[:200])
    ok('Guardar y abrir (2): el campo del nombre trae el de esta pestaña', p2.evaluate("(document.querySelector('#dlg input.arobra')||{}).value") == 'Casa Dos B')
    # escribir el nombre aquí cambia el título de esta pestaña y no el de la otra
    p2.fill('#dlg input.arobra', 'Taller Norte'); p2.evaluate("document.querySelector('#dlg input.arobra').blur()"); p2.wait_for_timeout(200)
    ok('el nombre escrito en Guardar y abrir llega al título de la pestaña', title(p2) == 'Taller Norte · Editor de plano eléctrico (2)', title(p2))
    ok('…y la pestaña 1 sigue con el suyo', title(p1) == 'Casa Uno B · Editor de plano eléctrico', title(p1))
    p2.click('#dlg .arseg button[data-t=a]'); p2.wait_for_timeout(500)
    txt = p2.evaluate("(document.getElementById('dlg').innerText)||''")
    ok('Abrir (2): lista el plano 1 con su nombre y «Abierto en otra pestaña»', 'Otros planos de este aparato' in txt and 'Plano 1 · Casa Uno B' in txt and 'Abierto en otra pestaña' in txt, txt[:500])
    ok('Abrir (2): el plano abierto en otra pestaña no ofrece «Abrir aquí» ni «Borrar»', p2.locator('#dlg .vi:has-text("Plano 1") button').count() == 0)
    p2.evaluate("document.getElementById('dlg').hidden=true")
    abrir(p1)
    txt1 = p1.evaluate("(document.getElementById('dlg').innerText)||''")
    ok('Guardar y abrir (1): no dice «Este es el plano»', 'Este es el plano' not in txt1, txt1[:200])
    p1.click('#dlg .arseg button[data-t=a]'); p1.wait_for_timeout(500)
    txt1 = p1.evaluate("(document.getElementById('dlg').innerText)||''")
    ok('Abrir (1): lista el plano 2 (Taller Norte) abierto en otra pestaña', 'Plano 2 · Taller Norte' in txt1 and 'Abierto en otra pestaña' in txt1, txt1[:500])
    p1.evaluate("document.getElementById('dlg').hidden=true")

    # ---------- 6. recargar devuelve la misma casilla y su plano
    p2.reload(); p2.wait_for_timeout(1300)
    s2b = slot(p2)
    ok('recargar la pestaña 2: sigue siendo el plano 2', s2b['n'] == 2 and s2b['key'] == K1 + '-p2', s2b)
    st2b = plan(p2)
    ok('recargar: conserva su pared y su nombre', len(st2b['walls']) == 1 and st2b['cj']['ob'] == 'Taller Norte', (len(st2b['walls']), st2b.get('cj')))
    p1.reload(); p1.wait_for_timeout(1300)
    s1b = slot(p1)
    ok('recargar la pestaña 1: sigue siendo el plano 1', s1b['n'] == 1 and s1b['key'] == K1, s1b)
    ok('recargar: la 1 conserva su nombre y sus paredes', plan(p1)['cj']['ob'] == 'Casa Uno B' and len(plan(p1)['walls']) == n_w1)

    # ---------- 7. cerrar la pestaña 1 libera la casilla 1: la siguiente pestaña la toma y trae el plano 1
    p1.close(); p1 = None; p2.wait_for_timeout(500)
    p3, er3 = newtab(ctx); errs_all.append(er3)
    s3 = slot(p3)
    ok('al cerrar la 1, la pestaña nueva toma la casilla 1', s3['n'] == 1 and s3['key'] == K1, s3)
    ok('…y trae el plano 1 de antes', plan(p3)['cj']['ob'] == 'Casa Uno B' and len(plan(p3)['walls']) == n_w1)
    ok('…y la 2 sigue con lo suyo', plan(p2)['cj']['ob'] == 'Taller Norte')

    # ---------- 7b. «Otros planos de este aparato»: pasar a uno guardado y borrar
    abrir(p3, 'a')
    t3 = p3.evaluate("document.getElementById('dlg').innerText")
    ok('Abrir (1): el plano 2 abierto en otra pestaña no ofrece botones', 'Plano 2 · Taller Norte' in t3 and p3.locator('#dlg .vi:has-text("Plano 2") button').count() == 0, t3[:300])
    p3.evaluate("document.getElementById('dlg').hidden=true")
    p2.close(); p2 = None; p3.wait_for_timeout(500)
    abrir(p3, 'a')
    ok('al cerrar la pestaña 2, su plano queda «Guardado» con «Abrir aquí» y «Borrar»', p3.locator('#dlg .vi:has-text("Plano 2") button:has-text("Abrir aquí")').count() == 1 and p3.locator('#dlg .vi:has-text("Plano 2") button:has-text("Borrar")').count() == 1 and 'Guardado' in p3.inner_text('#dlg .vi:has-text("Plano 2")'), p3.inner_text('#dlg')[:300])
    p3.click('#dlg .vi:has-text("Plano 2") button:has-text("Abrir aquí")'); p3.wait_for_timeout(1700)
    s3b = slot(p3)
    ok('«Abrir aquí»: esta pestaña pasa al plano 2 y trae su plano', s3b['n'] == 2 and plan(p3)['cj']['ob'] == 'Taller Norte' and len(plan(p3)['walls']) == 1, (s3b, plan(p3).get('cj')))
    ok('…y el título lo dice', title(p3) == 'Taller Norte · Editor de plano eléctrico (2)', title(p3))
    ok('…y el plano 1 quedó guardado como estaba', (json.loads(ls(p3, K1)).get('cj') or {}).get('ob') == 'Casa Uno B' and len(json.loads(ls(p3, K1))['walls']) == n_w1)
    abrir(p3, 'a')
    t3 = p3.evaluate("document.getElementById('dlg').innerText")
    ok('ahora el plano 1 sale guardado: «Abrir aquí» sí, «Borrar» no (el 1 no se borra)', 'Plano 1 · Casa Uno B' in t3 and p3.locator('#dlg .vi:has-text("Plano 1") button:has-text("Abrir aquí")').count() == 1 and p3.locator('#dlg .vi:has-text("Plano 1") button:has-text("Borrar")').count() == 0, t3[:300])
    p3.click('#dlg .vi:has-text("Plano 1") button:has-text("Abrir aquí")'); p3.wait_for_timeout(1700)
    ok('«Abrir aquí» de vuelta: otra vez el plano 1', slot(p3)['n'] == 1 and plan(p3)['cj']['ob'] == 'Casa Uno B' and len(plan(p3)['walls']) == n_w1, slot(p3))
    # borrar un plano guardado de la casilla 4 (que nadie tiene abierta)
    pk = plan(p3); pk['cj'] = {'ob': 'Borrable'}
    p3.evaluate("j=>{localStorage.setItem('plano-editor-v1-p4', j);localStorage.setItem('plano-editor-v1-p4-at','5')}", json.dumps(pk))
    abrir(p3, 'a')
    ok('un plano guardado en otra casilla sale con «Borrar»', p3.locator('#dlg .vi:has-text("Borrable") button:has-text("Borrar")').count() == 1, p3.inner_text('#dlg')[:300])
    p3.locator('#dlg .vi:has-text("Borrable") button:has-text("Borrar")').click(); p3.wait_for_timeout(150)
    ok('«Borrar» pide un segundo toque y todavía no borra', ls(p3, 'plano-editor-v1-p4') is not None and 'otra vez' in p3.inner_text('#dlg .vi:has-text("Borrable")'))
    p3.locator('#dlg .vi:has-text("Borrable") button:has-text("Toca otra vez")').click(); p3.wait_for_timeout(300)
    ok('segundo toque: el plano 4 se borra del aparato', ls(p3, 'plano-editor-v1-p4') is None and ls(p3, 'plano-editor-v1-p4-at') is None)
    ok('…y desaparece de la lista con su aviso', p3.locator('#dlg .vi:has-text("Borrable")').count() == 0 and 'Plano 4 borrado' in p3.inner_text('#dlg'), p3.inner_text('#dlg')[:300])
    p3.evaluate("document.getElementById('dlg').hidden=true")
    # la pestaña 2 vuelve a abrirse: toma la casilla 2 y su plano guardado
    p2, er2b = newtab(ctx); errs_all.append(er2b)
    ok('una pestaña nueva toma la casilla 2 libre y trae su plano guardado', slot(p2)['n'] == 2 and plan(p2)['cj']['ob'] == 'Taller Norte' and len(plan(p2)['walls']) == 1, (slot(p2), plan(p2).get('cj')))

    # ---------- 8. versiones y machotes: son de todos los planos; las pestañas se enteran solas
    p3.evaluate("document.getElementById('bMenu').click()"); p3.wait_for_timeout(100)
    p3.click('#menu button:has-text("Versiones guardadas")'); p3.wait_for_timeout(300)
    p3.fill('#dlg .vname', 'desde la pestaña uno'); p3.click('#dlg .vrow .bt'); p3.wait_for_timeout(500)
    nv3 = len(p3.evaluate("window.__plano.vers().items"))
    ok('versión guardada en la pestaña 1', nv3 == 1, nv3)
    p2.wait_for_timeout(300)
    nv2 = len(p2.evaluate("window.__plano.vers().items"))
    ok('la pestaña 2 la ve sin recargar (aviso entre pestañas)', nv2 == 1, nv2)
    # ahora la pestaña 2 guarda otra: la 1 no la borra al guardar la suya
    p2.evaluate("document.getElementById('bMenu').click()"); p2.wait_for_timeout(100)
    p2.click('#menu button:has-text("Versiones guardadas")'); p2.wait_for_timeout(300)
    ok('la versión de la otra pestaña aparece en la lista abierta', 'desde la pestaña uno' in p2.inner_text('#dlg'), p2.inner_text('#dlg')[:200])
    ok('la lista de la pestaña 1 sigue abierta con su tarjeta', p3.locator('#dlg .vi').count() == 1, p3.locator('#dlg .vi').count())
    p2.fill('#dlg .vname', 'desde la pestaña dos'); p2.click('#dlg .vrow .bt'); p2.wait_for_timeout(500)
    p3.wait_for_timeout(300)
    names3 = [i['name'] for i in p3.evaluate("window.__plano.vers().items")]
    ok('la pestaña 1 ve las dos versiones', sorted(names3) == ['desde la pestaña dos', 'desde la pestaña uno'], names3)
    # la lista que la pestaña 1 tiene abierta se vuelve a dibujar sola cuando otra pestaña cambia algo
    ok('la lista abierta en otra pestaña se actualiza sola', p3.locator('#dlg .vi').count() == 2, p3.locator('#dlg .vi').count())
    p2.fill('#dlg .vname', 'tercera'); p2.click('#dlg .vrow .bt'); p2.wait_for_timeout(500)
    p3.wait_for_timeout(300)
    ok('…y otra vez con la tercera versión', p3.locator('#dlg .vi').count() == 3, p3.locator('#dlg .vi').count())
    p3.evaluate("document.getElementById('dlg').hidden=true"); p2.evaluate("document.getElementById('dlg').hidden=true")

    # ---------- 9. hasta cuatro planos a la vez; el quinto comparte el último y avisa
    p4, er4 = newtab(ctx); errs_all.append(er4)
    p5, er5 = newtab(ctx); errs_all.append(er5)
    s4 = slot(p4); s5 = slot(p5)
    ok('la tercera pestaña abierta toma el plano 3', s4['n'] == 3 and s4['key'] == K1 + '-p3' and not s4['shared'], s4)
    ok('la cuarta toma el plano 4', s5['n'] == 4 and s5['key'] == K1 + '-p4' and not s5['shared'], s5)
    p6, er6 = newtab(ctx); errs_all.append(er6)
    s6 = slot(p6)
    ok('la quinta comparte el plano 4 y lo sabe', s6['n'] == 4 and s6['shared'] is True, s6)
    ok('…y avisa que ya hay 4 planos abiertos', 'comparte' in toast(p6) and '4' in toast(p6), toast(p6))
    p6.close(); p5.close(); p4.close(); p2.wait_for_timeout(400)

    # ---------- 10. una casilla libre se reutiliza: la más baja primero
    p7, er7 = newtab(ctx); errs_all.append(er7)
    s7 = slot(p7)
    ok('con la 1 y la 2 ocupadas, la nueva toma la 3 (la más baja libre)', s7['n'] == 3, s7)
    p7.close(); p7 = None

    # ---------- 11. un plano 2 guardado dañado no rompe: arranca en blanco
    p3.evaluate("localStorage.setItem('plano-editor-v1-p3','{esto no es un plano')")
    p8, er8 = newtab(ctx); errs_all.append(er8)
    s8 = slot(p8)
    ok('plano 3 dañado: abre sin errores y en blanco', s8['n'] == 3 and len(plan(p8)['walls']) == 0 and not er8, (s8, er8))
    obra(p8, 'Recuperado')
    ok('…y al editar vuelve a guardar bien', (json.loads(ls(p8, K1 + '-p3') or '{}').get('cj') or {}).get('ob') == 'Recuperado')
    p8.close()

    # ---------- 12. la unidad y los decimales del plano 1 pasan a los planos nuevos
    pu = plan(p3); pu['par'] = dict(pu.get('par') or {}); pu['par']['un'] = 'ft'; pu['par']['dc'] = 2
    p3.evaluate("j=>{window.__plano.load(j);window.__plano.setCj({ob:'Casa Uno C'})}", json.dumps(pu)); p3.wait_for_timeout(200)
    ok('plano 1: quedó en pies con 2 decimales', json.loads(ls(p3, K1))['par'].get('un') == 'ft')
    p3.evaluate("localStorage.removeItem('plano-editor-v1-p3');localStorage.removeItem('plano-editor-v1-p3-at')")
    p9, er9 = newtab(ctx); errs_all.append(er9)
    u9 = p9.evaluate("window.__plano.unidad()")
    ok('el plano nuevo empieza en pies con 2 decimales (como el 1)', slot(p9)['n'] == 3 and u9['un'] == 'ft' and u9['dc'] == 2, (slot(p9), u9))
    p9.close()

    ok('ninguna pestaña dio errores de página', all(not [m for m in er if (isinstance(m, tuple) and m[0] == 'pageerror') or isinstance(m, str)] for er in errs_all), errs_all)
    e.close()

    # ---------- 13. sin Web Locks (navegador viejo): todo sigue como antes, un solo plano para todas las pestañas
    e2 = Ed(p, mobile=False, w=900, h=1000, croquis=False)
    e2.ctx.add_init_script(NOLOCKS)
    e2.open(900)
    q1 = e2.pg
    ok('sin Web Locks: no existe navigator.locks', q1.evaluate("navigator.locks===undefined"))
    ok('sin Web Locks: la pestaña 1 es el plano 1 de siempre', slot(q1) == {'n': 1, 'key': K1, 'shared': False}, slot(q1))
    q2, erq = newtab(e2.ctx)
    ok('sin Web Locks: la segunda pestaña también es el plano 1 (como antes)', slot(q2) == {'n': 1, 'key': K1, 'shared': False}, slot(q2))
    ok('sin Web Locks: abre sin errores', not erq and not e2.errs, (erq, e2.errs))
    ok('sin Web Locks: el título no lleva número', '(' not in title(q2), title(q2))
    e2.close()

    # ---------- 14. Web Locks que falla (SecurityError, navegadores con cookies bloqueadas): también como antes
    e3 = Ed(p, mobile=False, w=900, h=1000, croquis=False)
    e3.ctx.add_init_script("try{Object.defineProperty(navigator,'locks',{value:{request:function(){throw new Error('SecurityError')}},configurable:true})}catch(e){}")
    e3.open(900)
    ok('Web Locks que falla: arranca como el plano 1 de siempre, sin errores', slot(e3.pg) == {'n': 1, 'key': K1, 'shared': False} and not e3.errs, (slot(e3.pg), e3.errs))
    e3.close()

    # ---------- 15. Web Locks que rechaza después (promesa rota) o que no contesta nunca: la página no se queda en blanco
    e4 = Ed(p, mobile=False, w=900, h=1000, croquis=False)
    e4.ctx.add_init_script("try{Object.defineProperty(navigator,'locks',{value:{request:function(){return Promise.reject(new DOMException('no','SecurityError'))}},configurable:true})}catch(e){}")
    e4.open(900)
    ok('Web Locks que rechaza: arranca de inmediato como el plano 1', slot(e4.pg) == {'n': 1, 'key': K1, 'shared': False} and e4.pg.evaluate("window.__booted===true") and not e4.errs, (slot(e4.pg), e4.errs))
    e4.close()
    e5 = Ed(p, mobile=False, w=900, h=1000, croquis=False)
    e5.ctx.add_init_script("try{Object.defineProperty(navigator,'locks',{value:{request:function(){return new Promise(function(){})}},configurable:true})}catch(e){}")
    e5.pg.goto(URL); e5.pg.wait_for_timeout(1200)
    ok('Web Locks que no contesta: todavía no arrancó a 1.2 s (espera un poco)', e5.pg.evaluate("window.__booted===true") is False)
    e5.pg.wait_for_timeout(2200)
    ok('…y a los ~2.5 s arranca solo como el plano 1 de siempre', e5.pg.evaluate("window.__booted===true") and slot(e5.pg) == {'n': 1, 'key': K1, 'shared': False} and not e5.errs, (slot(e5.pg), e5.errs))
    e5.close()

print('FALLAS:', fails)
sys.exit(1 if fails else 0)
