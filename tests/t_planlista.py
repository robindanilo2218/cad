import sys, json, os, time, socket, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
# La lista de «Abrir»: arriba lo abierto, luego empezar uno en blanco, los guardados (cada uno con su «Abrir») y el archivo.
# Lo demás (otra pestaña, ver al lado, copia, borrar) va en «Más opciones». El cambio de plano no pregunta de más.
fails = []
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra != '' and not cond) else ''))
    if not cond: fails.append(name)

def slot(pg): return pg.evaluate("window.__plano.slot()")
def toast(pg): return pg.evaluate("document.getElementById('toast').textContent||''")
def dlg(pg): return pg.evaluate("(function(){var d=document.getElementById('dlg');return d.hidden?'':d.innerText})()")
def dlg_open(pg): return pg.evaluate("!document.getElementById('dlg').hidden")
def close_dlg(pg): pg.evaluate("document.getElementById('dlg').hidden=true"); pg.wait_for_timeout(80)
def row(pg, n): return pg.locator('#dlg .vi.pl[data-n="%d"]' % n)
def pick(pg, n): row(pg, n).locator('.vh').click(); pg.wait_for_timeout(150)
def abiertas(pg): return pg.evaluate("[].map.call(document.querySelectorAll('#dlg .vi.pl'),r=>r.querySelector('.vx')&&!r.querySelector('.vx').hidden?r.getAttribute('data-n'):'').filter(Boolean)")
def orden(pg): return pg.evaluate("[].map.call(document.querySelectorAll('#dlg .vi.pl'),r=>r.getAttribute('data-n'))")
def vis_btns(pg, label): return pg.evaluate("l=>[].filter.call(document.querySelectorAll('#dlg button'),b=>b.textContent===l&&b.offsetParent!==null&&!b.closest('.arseg')).length", label)
def boton(pg, n, t): return row(pg, n).locator('button:text-is("%s")' % t)
def mis_planos(pg): pg.evaluate("document.getElementById('dtP').click()"); pg.wait_for_timeout(500)
def boot(pg): pg.wait_for_function("window.__booted===true", timeout=8000); pg.wait_for_timeout(900)

SEED = """()=>{
  var st=JSON.parse(window.__plano.state()), now=Date.now();
  localStorage.setItem('plano-editor-v1',JSON.stringify(st));localStorage.setItem('plano-editor-v1-at',String(now-5*86400e3));      // el plano 1 también queda guardado (y es el más viejo)
  function mk(ob,nw,ns){var s=JSON.parse(JSON.stringify(st));s.cj=Object.assign({},s.cj||{},{ob:ob});delete s.hojas;s.walls=s.walls.slice(0,nw);s.syms=s.syms.slice(0,ns);return s}
  localStorage.setItem('plano-editor-v1-p2',JSON.stringify(mk('Taller Norte',6,9)));localStorage.setItem('plano-editor-v1-p2-at',String(now-2*3600e3));
  localStorage.setItem('plano-editor-v1-p3',JSON.stringify(mk('Casa Pérez',12,20)));localStorage.setItem('plano-editor-v1-p3-at',String(now-3*86400e3));
}"""

URL_ARCHIVO = 'file://' + os.path.join(ROOT, 'index.html')
servir_url = servir()
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844, croquis=False).open(1000)
    pg = e.pg
    pg.evaluate(SEED)
    pg.reload(); boot(pg)

    # ---------- 1. la pregunta de al abrir: cada plano con su «Abrir»
    t = dlg(pg)
    ok('1: al abrir pregunta por el plano guardado después', 'Tienes un plano guardado más reciente' in t and 'toca «Abrir»' in t, t[:300])
    ok('1: salen los dos más nuevos, el más reciente primero, con «Abrir» y «Copia (.json)»', orden(pg) == ['2', '3'] and vis_btns(pg, 'Abrir') == 2 and vis_btns(pg, 'Copia (.json)') == 2, (orden(pg), t))
    ok('1: aquí no hay «Más opciones», «Abrir en otra pestaña» ni «Ver al lado»', 'Más opciones' not in t and 'Abrir en otra pestaña' not in t and 'Ver al lado' not in t, t)
    close_dlg(pg)                                  # sin «Seguir con este»: así no queda marcado como visto

    # ---------- 2. «Mis planos»: lo abierto arriba, los guardados abajo
    mis_planos(pg)
    secs = pg.evaluate("[].map.call(document.querySelectorAll('#dlg .sec'),x=>x.textContent)")
    ok('2: separado en: abierto ahora, nuevo, guardados (2) y archivo', secs == ['Abierto ahora', 'Nuevo desde cero', 'Guardados en este navegador (2)', 'Desde un archivo (.json o .zip)'], secs)
    ok('2: el de esta pestaña va en la tarjeta «Abierto aquí» y no se repite entre los guardados', pg.evaluate("(function(){var r=document.querySelector('#dlg .vi.este'),g=r&&r.querySelector('.vg.ab');return !!r&&r.getAttribute('data-n')==='1'&&!!g&&g.textContent.indexOf('Abierto aquí')>=0})()") and row(pg, 1).count() == 0)
    ok('2: …sin botón «Abrir» (ya está abierto), con su nombre para escribir y su copia', pg.locator('#dlg .vi.este button:text-is("Abrir")').count() == 0 and pg.locator('#dlg .vi.este input.arobra').count() == 1 and pg.locator('#dlg .vi.este button:has-text("Copia")').count() == 1)
    ok('2: cada guardado trae un «Abrir» a la vista, del más reciente al más viejo', orden(pg) == ['2', '3'] and vis_btns(pg, 'Abrir') == 2, orden(pg))
    ok('2: …y lo demás está cerrado hasta pedirlo', abiertas(pg) == [] and vis_btns(pg, 'Abrir en otra pestaña') == 0 and vis_btns(pg, 'Borrar') == 0)
    cols = pg.evaluate("(function(){function c(s){var e=document.querySelector(s);return e?getComputedStyle(e).borderTopColor:null}return {este:c('#dlg .vi.este'),otro:c('#dlg .vi.pl')}})()")
    ok('2: el abierto tiene borde verde y los guardados no', cols['este'] == 'rgb(15, 118, 110)' and cols['otro'] != cols['este'], cols)
    boton(pg, 2, 'Más opciones').click(); pg.wait_for_timeout(150)
    ok('2: «Más opciones» abre las de ese plano', abiertas(pg) == ['2'] and vis_btns(pg, 'Abrir en otra pestaña') == 1 and boton(pg, 2, 'Menos opciones').count() == 1, abiertas(pg))
    pick(pg, 3)
    ok('2: tocar el nombre de otro abre las suyas y cierra las demás', abiertas(pg) == ['3'], abiertas(pg))
    tr3 = row(pg, 3).inner_text()
    ok('2: cada opción dice qué pasa', 'Quedan abiertos los dos' in tr3 and 'Ver al lado' in tr3 and 'Copia (.json)' in tr3 and 'Borrar' in tr3, tr3)
    boton(pg, 3, 'Menos opciones').click(); pg.wait_for_timeout(120)
    ok('2: «Menos opciones» las cierra', abiertas(pg) == [], abiertas(pg))
    boton(pg, 3, 'Más opciones').focus(); pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
    ok('2: con el teclado también se abren', abiertas(pg) == ['3'], abiertas(pg))

    # ---------- 3. «Ver al lado»: el aviso sale dentro de la tarjeta del plano
    chip = row(pg, 3).locator('.vlado button').first
    chip.click(); pg.wait_for_timeout(200)
    m = row(pg, 3).locator('.vx .msg').inner_text()
    ok('3: «Ver al lado» avisa dentro de la tarjeta y queda presionado', 'se ve al lado de las hojas de este plano' in m and chip.get_attribute('aria-pressed') == 'true', m)
    chip.click(); pg.wait_for_timeout(200)
    ok('3: otro toque la quita y lo dice', 'Quité' in row(pg, 3).locator('.vx .msg').inner_text() and chip.get_attribute('aria-pressed') == 'false')

    # ---------- 4. «Abrir en otra pestaña» sin dirección web (archivo suelto): lo dice y no abre nada
    b4 = e.b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); b4.add_init_script(STUB)
    f = b4.new_page(); f.goto(URL_ARCHIVO); boot(f)
    f.evaluate(SEED); close_dlg(f)                 # sin recargar: la lista lee lo guardado al abrirse
    f.evaluate("document.getElementById('dtA').click()"); f.wait_for_timeout(400); f.click('#dlg .arseg button[data-t=a]'); f.wait_for_timeout(300); pick(f, 3)   # sin recargar no hay botón «Plano 1» todavía
    boton(f, 3, 'Abrir en otra pestaña').click(); f.wait_for_timeout(250)
    m = row(f, 3).locator('.vx .msg').inner_text()
    ok('4: sin dirección web lo dice, con el número del plano, y no abre pestañas', 'no puede abrir pestañas nuevas' in m and 'plano 3' in m and len(b4.pages) == 1, (m, len(b4.pages)))
    ok('4: …el aviso va en rojo', row(f, 3).locator('.vx .msg.bad').count() == 1)
    b4.close()

    # ---------- 5. «Abrir»: cambia de plano, lo dice y no pregunta de más
    boton(pg, 2, 'Abrir').click(); pg.wait_for_timeout(2400)
    ok('5: esta pestaña pasa al plano 2 y trae su plano', slot(pg)['n'] == 2 and json.loads(pg.evaluate("window.__plano.state()"))['cj']['ob'] == 'Taller Norte', slot(pg))
    tt = toast(pg)
    ok('5: dice dónde estás y que el plano 1 quedó guardado', 'Ahora estás en el plano 2 · Taller Norte' in tt and 'plano 1' in tt and 'quedó guardado' in tt, tt)
    ok('5: …con el botón «Mis planos» en el aviso', pg.evaluate("[].map.call(document.querySelectorAll('#toast button'),b=>b.textContent)") == ['Mis planos'])
    ok('5: …y no hace ninguna pregunta (ya eligió)', dlg_open(pg) is False)
    pg.evaluate("document.querySelector('#toast button').click()"); pg.wait_for_timeout(500)
    ok('5: el botón del aviso abre la lista, con este plano (2) abierto aquí', 'Abierto ahora' in dlg(pg) and pg.evaluate("document.querySelector('#dlg .vi.este').getAttribute('data-n')") == '2')
    boton(pg, 1, 'Abrir').click(); pg.wait_for_timeout(2400)
    ok('5: de vuelta en el plano 1', slot(pg)['n'] == 1, slot(pg))
    tt = toast(pg)
    ok('5: lo dice y NO pregunta por «un plano guardado más reciente» aunque el 2 sea más nuevo', 'Ahora estás en el plano 1' in tt and 'plano 2 · Taller Norte' in tt and dlg_open(pg) is False, (tt, dlg(pg)[:80]))
    pg.reload(); boot(pg); pg.wait_for_timeout(600)
    ok('5: al recargar tampoco: ya viste los planos al elegir', dlg_open(pg) is False, dlg(pg)[:80])
    pg.evaluate("localStorage.setItem('plano-editor-v1-p2-at',String(Date.now()+200000))")
    pg.reload(); boot(pg); pg.wait_for_timeout(600)
    ok('5: …pero si el plano 2 cambia después, sí pregunta', 'Tienes un plano guardado más reciente' in dlg(pg), dlg(pg)[:80])
    close_dlg(pg)

    # ---------- 6. un plano abierto en otra pestaña: «Traer aquí» en vez de «Abrir»
    p2 = e.ctx.new_page(); p2.add_init_script(STUB); p2.goto(servir_url); p2.wait_for_timeout(1300)
    ok('6: la segunda pestaña toma el plano 2', slot(p2)['n'] == 2, slot(p2))
    mis_planos(pg)
    ok('6: el plano 2 dice «Abierto en otra pestaña» (en ámbar)', pg.evaluate("(function(){var s=document.querySelector('#dlg .vi.pl[data-n=\\\"2\\\"] small.ot');return !!s&&/^Abierto en otra pestaña/.test(s.textContent)})()") is True)
    ok('6: ofrece «Traer aquí», no «Abrir»; el plano 3 sigue con «Abrir»', boton(pg, 2, 'Traer aquí').is_visible() and boton(pg, 2, 'Abrir').count() == 0 and boton(pg, 3, 'Abrir').is_visible())
    pick(pg, 2)
    r2 = row(pg, 2)
    ok('6: en sus opciones lo explica, sin «Abrir en otra pestaña» ni «Borrar»', 'Ya está abierto en otra pestaña' in r2.inner_text() and boton(pg, 2, 'Abrir en otra pestaña').count() == 0 and boton(pg, 2, 'Borrar').count() == 0, r2.inner_text())
    p2.close()
    ok('7: sin errores de la página', not [x for x in e.errs if x[0] == 'pageerror'], [x for x in e.errs if x[0] == 'pageerror'][:3])
    e.close()

    # ---------- B. por http: «Abrir en otra pestaña» abre una pestaña de verdad con ese plano
    sk = socket.socket(); sk.bind(('127.0.0.1', 0)); port = sk.getsockname()[1]; sk.close()
    srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        H = 'http://127.0.0.1:%d/index.html' % port
        for _ in range(50):
            try:
                socket.create_connection(('127.0.0.1', port), 0.2).close(); break
            except OSError:
                time.sleep(0.1)
        b2 = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        c2 = b2.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block')
        c2.add_init_script(STUB)
        errs2 = []
        a = c2.new_page(); a.on('pageerror', lambda x: errs2.append(str(x)))
        a.goto(H); boot(a)
        a.evaluate(SEED); a.reload(); boot(a); close_dlg(a)
        ok('B1: por http la primera pestaña es el plano 1', slot(a)['n'] == 1, slot(a))
        mis_planos(a); pick(a, 3)
        with c2.expect_page() as info:
            boton(a, 3, 'Abrir en otra pestaña').click()
        n = info.value; n.on('pageerror', lambda x: errs2.append(str(x)))
        n.wait_for_load_state(); boot(n); n.wait_for_timeout(700)
        ok('B2: se abrió una pestaña nueva con el plano 3 (Casa Pérez)', slot(n)['n'] == 3 and json.loads(n.evaluate("window.__plano.state()"))['cj']['ob'] == 'Casa Pérez', slot(n))
        ok('B2: …y su dirección vuelve a ser la de siempre (sin ?plano=)', n.evaluate("location.search") == '', n.evaluate("location.href"))
        ok('B2: …sin preguntar nada: solo dice que trabaja aparte', dlg_open(n) is False and 'trabaja aparte' in toast(n), (toast(n), dlg(n)[:60]))
        m = row(a, 3).locator('.vx .msg').inner_text()
        ok('B3: la primera pestaña sigue en el plano 1 y lo dice en la tarjeta', slot(a)['n'] == 1 and 'plano 3 se abrió en otra pestaña' in m and 'sigue aquí' in m, (slot(a), m))
        n.reload(); boot(n)
        ok('B4: al recargar la pestaña nueva sigue en el plano 3', slot(n)['n'] == 3 and n.evaluate("location.search") == '', slot(n))
        close_dlg(a); mis_planos(a)
        ok('B5: ahora el plano 3 sale abierto en otra pestaña, con «Traer aquí» y sin «Abrir en otra pestaña»', a.evaluate("(function(){var r=document.querySelector('#dlg .vi.pl[data-n=\"3\"]');return !!r&&!!r.querySelector('small.ot')&&r.textContent.indexOf('Traer aquí')>=0&&r.textContent.indexOf('Abrir en otra pestaña')<0&&r.textContent.indexOf('Pasar a este plano')<0})()") is True)
        # el navegador no deja abrir: lo dice
        a.evaluate("window.open=function(u){window.__ou=u;return null}")
        pick(a, 2)
        row(a, 2).locator('button:has-text("Abrir en otra pestaña")').click(); a.wait_for_timeout(250)
        m = row(a, 2).locator('.vx .msg').inner_text()
        ok('B6: la dirección pedida lleva el plano (?plano=2)', a.evaluate("window.__ou") == H + '?plano=2', a.evaluate("window.__ou"))
        ok('B6: si el navegador no deja abrirla, lo dice en rojo y con el plano', 'no dejó abrir la pestaña' in m and 'plano 2' in m and row(a, 2).locator('.vx .msg.bad').count() == 1, m)
        ok('B7: sin errores de la página', not errs2, errs2[:3])
        b2.close()
    finally:
        srv.terminate()
        try: srv.wait(5)
        except Exception: srv.kill()

print('--- %d fallos' % len(fails))
sys.exit(1 if fails else 0)
