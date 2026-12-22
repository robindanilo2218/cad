"""«Actualizar mis precios»: los herrajes se acuerdan del producto de catálogo de donde salió su precio, las maderas de la biblioteca se ponen
al día con el catálogo de Maderas San Miguel, la carpeta del sitio se vuelve a leer, se ve la lista antes de cambiar nada y lo que escribiste
o cambiaste a mano se respeta. Solo lo nuevo."""
import sys, json, os, re, socket, subprocess, time, shutil, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *


def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))


TMP = tempfile.mkdtemp(prefix='catact_')
site = os.path.join(TMP, 'site')
os.makedirs(os.path.join(site, 'catalogos'))
shutil.copy(os.path.join(ROOT, 'index.html'), site)
shutil.copy(os.path.join(ROOT, 'catalogos', 'maderas-san-miguel.json'), os.path.join(site, 'catalogos'))
BASE = int(time.time()) + 100
VER = [0]


def put(name, obj):
    """escribe un archivo de la carpeta del sitio y le pone una fecha más nueva (el servidor de prueba compara por segundos)"""
    pth = os.path.join(site, 'catalogos', name)
    open(pth, 'w', encoding='utf-8').write(obj if isinstance(obj, str) else json.dumps(obj, ensure_ascii=False))
    VER[0] += 1
    os.utime(pth, (BASE + VER[0] * 20, BASE + VER[0] * 20))


def novex(bis=12.5, tor=45, jal=18):
    its = [{"nombre": "Bisagra cazoleta 35 mm", "precio": bis, "unidad": "pza", "codigo": "nx-bis35"},
           {"nombre": "Tornillo confirmat 7 × 50 (caja de 100)", "precio": tor, "unidad": "caja", "cantidad": 100, "codigo": "nx-conf"}]
    if jal is not None:
        its.append({"nombre": "Jaladera barra 128 mm", "precio": jal, "unidad": "pza", "codigo": "nx-jal"})
    return {"catalogo": 1, "tienda": "Novex", "moneda": "Q", "fecha": "2026-12-21", "items": its}


def sanmiguel(mel=None):
    d = json.load(open(os.path.join(ROOT, 'catalogos', 'maderas-san-miguel.json'), encoding='utf-8'))
    for it in d['items']:
        for cod, v in (mel or {}).items():
            if it.get('codigo') == cod:
                it['precio'] = v
    return d


def cemaco(pata=3):
    return {"catalogo": 1, "tienda": "Cemaco", "moneda": "$", "items": [{"nombre": "Pata niveladora 100 mm", "precio": pata, "unidad": "pza"}]}


put('novex.json', novex())
put('cemaco.json', cemaco())
put('roto.json', '{ esto no es un catálogo')
put('index.json', {"catalogos": [{"archivo": "maderas-san-miguel.json"}, {"archivo": "novex.json"}, {"archivo": "cemaco.json"}, {"archivo": "roto.json"}]})
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-I', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', site], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
fails = 0
try:
    time.sleep(1.2)
    with sync_playwright() as p:
        e = Ed(p, mobile=True, w=390, h=844)
        pg = e.pg
        pg.goto('http://127.0.0.1:%d/index.html' % port)
        pg.wait_for_function("window.__booted===true", timeout=15000)
        pg.wait_for_timeout(1500)
        P = lambda js, arg=None: pg.evaluate("(a)=>{var P=window.__plano,C=P.catApi;" + js + "}", arg)
        over = lambda: pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")
        sh = lambda: pg.inner_text('#sdg .sdsh') if pg.locator('#sdg .sdsh').count() else ''
        sdg = lambda: pg.inner_text('#sdg')
        P("P.blank();P.matResetAll()"); pg.wait_for_timeout(150)

        # ---------- 1) la carpeta y los vínculos ----------
        fs = P("return C.folderState()")
        ok('A1 con el sitio servido se leyó la carpeta: San Miguel, Novex y Cemaco; el archivo roto no cuenta pero se sabe (1)', fs == {'st': 'ok', 'n': 3} and P("return C.folderBad()") == 1, (fs, P("return C.folderBad()")))
        r1 = P("return C.setHw('Bisagra cazoleta 35 mm','novex','Bisagra cazoleta 35 mm')")
        r2 = P("return C.setHw('Tornillo confirmat 7 × 50','novex','Tornillo confirmat 7 × 50 (caja de 100)')")
        r3 = P("return C.setHw('Jaladera barra 128 mm','novex','Jaladera barra 128 mm')")
        r4 = P("return C.setHw('Pata niveladora 100 mm','cemaco','Pata niveladora 100 mm')")
        ok('A2 «Buscar precio» pone el precio por pieza (12.5 · 45 ÷ 100 = 0.45 · 18 · 3) y deja ligado cada herraje a su producto', [r1, r2, r3, r4] == [12.5, 0.45, 18, 3] and P("return C.changes()")['linked'] == 4, (r1, r2, r3, r4, P("return C.changes()")))
        ch = P("return C.changes()")
        ok('A3 con los catálogos tal como están no hay nada que cambiar (la moneda de Cemaco, $, no se mezcla con la del plano, Q)', ch['hw'] == 0 and ch['lib'] == 0 and ch['keep'] == 0 and ch['gone'] == 0 and ch['mon'] == 1, ch)
        P("P.matSet('mdf-negro',{p:111})")                   # una madera que cambiaste tú
        ok('A4 el precio escrito a mano de una madera queda como «cambiado» y no se confunde con el de catálogo', P("var m=P.matGet('mdf-negro');return m.p===111&&!m.pc"))

        # ---------- 2) el sitio cambia sus precios ----------
        put('novex.json', novex(bis=14, tor=50, jal=None))                      # sube la bisagra y el tornillo; la jaladera ya no está
        put('cemaco.json', cemaco(pata=4))
        put('maderas-san-miguel.json', sanmiguel({'mel-nativa': 500, 'mdf-negro': 222}))
        ch = P("return C.changes()")
        ok('A5 sin volver a leer la carpeta la página todavía no sabe nada (cambios 0)', ch['hw'] == 0 and ch['lib'] == 0, ch)

        # ---------- 3) la pantalla ----------
        pg.click('#bMenu'); pg.click('#menu button:has-text("Materiales y precios")'); pg.wait_for_timeout(450)
        pg.locator('#sdg button:has-text("Catálogos de tiendas")').click(); pg.wait_for_timeout(400)
        t = sdg()
        ok('B1 la pantalla dice qué se leyó de la carpeta del sitio y avisa del archivo que no se pudo leer', 'Carpeta del sitio: Maderas San Miguel, Novex, Cemaco.' in t and '1 archivo no se pudo leer.' in t and over(), t[:400])
        ok('B2 trae el botón «Actualizar mis precios»', pg.locator('#sdg button:has-text("Actualizar mis precios")').count() == 1)
        pg.locator('#sdg button:has-text("Actualizar mis precios")').click(); pg.wait_for_timeout(1500)
        t = sh()
        ok('B3 vuelve a leer la carpeta y muestra la lista ANTES de cambiar nada: 3 precios (bisagra, tornillo y la madera de San Miguel), con el de antes y el nuevo',
           'Actualizar mis precios' in t and '3 precios cambian' in t and 'Bisagra cazoleta 35 mm: Q12.50 → Q14 (Novex)' in t and 'Tornillo confirmat 7 × 50: Q0.45 → Q0.50 (Novex)' in t and 'Melamina Nativa 16 mm: Q474 → Q500 (Maderas San Miguel)' in t, t)
        ok('B4 avisa lo que dejó quieto: 1 madera como la pusiste tú, 1 producto que ya no está, y el catálogo en otra moneda que no usó',
           'Dejo 1 madera como la pusiste tú.' in t and '1 producto ya no está en su catálogo' in t and 'otra moneda que el plano (Q)' in t and over(), t)
        ok('B5 mientras no toques «Actualizar» nada cambió', P("return P.matHwPrice({n:'Bisagra cazoleta 35 mm'})") == 12.5 and P("return P.matGet('mel-nativa').p") == 474)
        pg.locator('#sdg .sdsh button:has-text("Actualizar 3 precios")').click(); pg.wait_for_timeout(500)
        ok('B6 al tocar «Actualizar 3 precios»: bisagra 14, tornillo 0.50, madera 500; la jaladera (ya no está) y la pata (otra moneda) quedan como estaban; la madera tuya, en 111',
           P("return [P.matHwPrice({n:'Bisagra cazoleta 35 mm'}),P.matHwPrice({n:'Tornillo confirmat 7 × 50'}),P.matGet('mel-nativa').p,P.matHwPrice({n:'Jaladera barra 128 mm'}),P.matHwPrice({n:'Pata niveladora 100 mm'}),P.matGet('mdf-negro').p]") == [14, 0.5, 500, 18, 3, 111], P("return [P.matHwPrice({n:'Bisagra cazoleta 35 mm'}),P.matHwPrice({n:'Tornillo confirmat 7 × 50'}),P.matGet('mel-nativa').p]"))
        ok('B7 la hoja se cierra y avisa «Actualicé 3 precios.»', pg.locator('#sdg .sdsh').count() == 0 and 'Actualicé 3 precios.' in sdg(), sdg()[-200:])
        pg.locator('#sdg button:has-text("Actualizar mis precios")').click(); pg.wait_for_timeout(1200)
        t = sdg()
        ok('B8 si lo tocas otra vez dice que ya está al día (y que dejó 1 madera como la pusiste tú), sin abrir hoja', pg.locator('#sdg .sdsh').count() == 0 and 'Tus precios ya están al día con los catálogos.' in t and 'Dejé 1 madera como la pusiste tú.' in t, t[-300:])
        ok('B9 lo que se actualizó con un catálogo no queda como «puesto a mano»: si el catálogo vuelve a cambiar, se vuelve a actualizar',
           P("var m=P.matGet('mel-nativa');return m.p===500&&m.pc===1"))

        # ---------- 4) lo que escribes a mano se respeta ----------
        P("P.matHwSet('Bisagra cazoleta 35 mm',20)")
        ch = P("return C.changes()")
        ok('C1 si escribes tú el precio de un herraje, deja de seguir al catálogo (ligados 4 → 3: la bisagra se suelta)', ch['linked'] == 3, ch)
        P("P.matHwSetStore('Tornillo confirmat 7 × 50','EPA')")
        ok('C2 y si le cambias la tienda también se suelta (ligados 3 → 2)', P("return C.changes()")['linked'] == 2)
        P("P.matSet('mel-nativa',{p:520})")
        put('maderas-san-miguel.json', sanmiguel({'mel-nativa': 530, 'mdf-negro': 222}))
        pg.locator('#sdg button:has-text("Actualizar mis precios")').click(); pg.wait_for_timeout(1200)
        t = sdg()
        ok('C3 la madera que cambiaste tú después de una actualización también se respeta (520 se queda) y no hay nada más que cambiar', P("return P.matGet('mel-nativa').p") == 520 and pg.locator('#sdg .sdsh').count() == 0 and 'ya están al día' in t and 'Dejé 2 maderas como las pusiste tú.' in t, t[-300:])

        # ---------- 4b) bajar el JSON de la tienda con tus precios ----------
        hoy = pg.evaluate("(function(){var d=new Date(),z=function(n){return(n<10?'0':'')+n};return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())})()")
        js = json.loads(P("return C.json('maderas-san-miguel')"))
        by = {i.get('codigo'): i for i in js['items']}
        ok('H1 «Bajar JSON» de Maderas San Miguel (el de la carpeta) sale con los precios que escribiste a mano (mdf-negro 111, mel-nativa 520) y lo demás como el catálogo (mel-jerez 474); todos sus productos, con la fecha de hoy',
           len(js['items']) == len(sanmiguel()['items']) and by['mdf-negro']['precio'] == 111 and by['mel-nativa']['precio'] == 520 and by['mel-jerez']['precio'] == 474 and js['tienda'] == 'Maderas San Miguel' and js['fecha'] == hoy, (js['fecha'], by['mdf-negro']['precio'], by['mel-nativa']['precio'], by['mel-jerez']['precio']))
        P("P.matUndo('mdf-negro');P.matUndo('mel-nativa')")
        js = json.loads(P("return C.json('maderas-san-miguel')"))
        ok('H2 sin precios escritos a mano el archivo sale igual que el de la carpeta (sin cambiar la fecha)', {i.get('codigo') or i['nombre']: i['precio'] for i in js['items']} == {i.get('codigo') or i['nombre']: i['precio'] for i in sanmiguel({'mel-nativa': 530, 'mdf-negro': 222})['items']} and js['fecha'] == sanmiguel()['fecha'], js['fecha'])
        P("P.matSet('mdf-negro',{p:111});P.matSet('mel-nativa',{p:520})")                   # como estaban antes de seguir

        # ---------- 5) guardar y abrir ----------
        ex = P("return P.matExport()")
        ok('D1 el archivo de materiales guarda de dónde salió cada precio (hr) y «Quitar todo lo mío» lo borra', '"hr"' in ex and 'novex' in ex and P("P.matResetAll();return Object.keys(JSON.parse(P.matExport()).hr).length===0"))
        P("var r=P.matImport(a);return r", ex)
        ch = P("return C.changes()")
        ok('D2 al abrir ese archivo siguen ligados los 2 que seguían al catálogo (la jaladera y la pata), con el nombre del herraje', ch['linked'] == 2 and P("var h=JSON.parse(P.matExport()).hr;return h['jaladera barra 128 mm'].h+'|'+h['pata niveladora 100 mm'].c") == 'Jaladera barra 128 mm|cemaco', (ch, P("return P.matExport()")[:400]))
        bad = json.dumps({"materiales": 1, "hp": {"tornillo falso": 5, "bisagra buena": 6}, "hr": {"tornillo falso": {"c": "<img src=x>", "i": "z"}, "bisagra buena": {"c": "novex", "i": "nx-bis35", "n": "Bisagra cazoleta 35 mm", "h": "Bisagra buena"}, "sin precio": {"c": "novex", "i": "x"}, "mal": "texto", "otro": ["a"]}})
        P("P.matResetAll();return P.matImport(a)", bad)
        ok('D3 un archivo con vínculos mal formados, de herrajes sin precio o con nombre de catálogo raro no deja nada: solo entra el bueno', P("return Object.keys(JSON.parse(P.matExport()).hr).join('|')") == 'bisagra buena', P("return P.matExport()")[:300])
        P("P.matResetAll()")

        # ---------- 6) justo después de subir un catálogo ----------
        P("P.matResetAll();P.blank()")
        put('maderas-san-miguel.json', sanmiguel())                                  # San Miguel como lo trae la biblioteca: nada que cambiar en las maderas
        P("C.setHw('Bisagra cazoleta 35 mm','novex','Bisagra cazoleta 35 mm')")        # ligada al Novex de la carpeta (que ya dice 14)
        pg.reload(); pg.wait_for_function("window.__booted===true", timeout=15000); pg.wait_for_timeout(1200)
        P2c = P("return C.changes()")
        ok('E0 (control) después de recargar los vínculos siguen', P2c['linked'] == 1, P2c)
        pg.click('#bMenu'); pg.click('#menu button:has-text("Materiales y precios")'); pg.wait_for_timeout(450)
        pg.locator('#sdg button:has-text("Catálogos de tiendas")').click(); pg.wait_for_timeout(400)
        pg.locator('#sdg button:has-text("Pegar texto")').click(); pg.wait_for_timeout(250)
        pg.locator('#sdg .sdsh textarea').fill('nombre,precio\nBisagra cazoleta 35 mm,16\n'); pg.locator('#sdg .sdsh button:has-text("Leer lo pegado")').click(); pg.wait_for_timeout(300)
        pg.locator('#sdg .sdsh input[aria-label="Tienda"]').fill('Novex'); pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(600)
        t = sh()
        ok('E1 al guardar el catálogo nuevo de Novex que subiste, sale de una vez la lista de lo que cambia (bisagra 14 → 16)', 'Actualizar mis precios' in t and '1 precio cambia' in t and 'Bisagra cazoleta 35 mm: Q14 → Q16 (Novex)' in t and 'Actualizar 1 precio' in t, t)
        pg.locator('#sdg .sdsh button:has-text("Actualizar 1 precio")').click(); pg.wait_for_timeout(400)
        ok('E2 y al aceptar queda en 16', P("return P.matHwPrice({n:'Bisagra cazoleta 35 mm'})") == 16 and pg.locator('#sdg .sdsh').count() == 0)
        # subir uno que no cambia nada: no abre la hoja
        pg.locator('#sdg button:has-text("Pegar texto")').click(); pg.wait_for_timeout(250)
        pg.locator('#sdg .sdsh textarea').fill('nombre,precio\nBisagra cazoleta 35 mm,16\n'); pg.locator('#sdg .sdsh button:has-text("Leer lo pegado")').click(); pg.wait_for_timeout(300)
        pg.locator('#sdg .sdsh input[aria-label="Tienda"]').fill('Novex'); pg.locator('#sdg .sdsh button:has-text("Guardar catálogo")').click(); pg.wait_for_timeout(500)
        ok('E3 si lo que subes no cambia ningún precio tuyo, no abre nada más', pg.locator('#sdg .sdsh').count() == 0 and 'Guardé el catálogo de Novex' in sdg())

        # ---------- 7) sin la carpeta del sitio (abierto como archivo) ----------
        e2 = Ed(p, mobile=True, w=390, h=844).open(900)
        q = e2.pg
        errs2 = []
        q.on('pageerror', lambda x: errs2.append(str(x)))
        Q = lambda js, arg=None: q.evaluate("(a)=>{var P=window.__plano,C=P.catApi;" + js + "}", arg)
        Q("P.blank();P.matResetAll()"); q.wait_for_timeout(150)
        q.click('#bMenu'); q.click('#menu button:has-text("Materiales y precios")'); q.wait_for_timeout(450)
        q.locator('#sdg button:has-text("Catálogos de tiendas")').click(); q.wait_for_timeout(400)
        t = q.inner_text('#sdg')
        ok('F1 abierto como archivo la pantalla dice que la carpeta no se pudo leer (en vez de callar)', 'Carpeta del sitio: no se pudo leer' in t, t[:300])
        q.locator('#sdg button:has-text("Actualizar mis precios")').click(); q.wait_for_timeout(500)
        t = q.inner_text('#sdg')
        ok('F2 «Actualizar mis precios» sin nada ligado no se queda pensando: explica qué hacer (ligar con «Buscar precio»)', 'No hay nada que actualizar todavía' in t and 'Buscar precio' in t and q.locator('#sdg .sdsh').count() == 0, t[-300:])
        Q("var c=C.build({tienda:'Novex',moneda:'Q'},[{n:'Bisagra cazoleta 35 mm',p:12.5,u:'pza',q:1,c:'',m:'',k:'',d:'',a:0}]);return C.put(c)")
        Q("return C.setHw('Bisagra cazoleta 35 mm','novex','Bisagra cazoleta 35 mm')")
        Q("var c=C.build({tienda:'Novex',moneda:'Q'},[{n:'Bisagra cazoleta 35 mm',p:13,u:'pza',q:1,c:'',m:'',k:'',d:'',a:0}]);return C.put(c)")
        q.locator('#sdg button:has-text("Actualizar mis precios")').click(); q.wait_for_timeout(500)
        t = q.locator('#sdg .sdsh').inner_text() if q.locator('#sdg .sdsh').count() else ''
        ok('F3 con los catálogos que subiste (sin carpeta) también actualiza: la bisagra ligada por nombre pasa de 12.5 a 13', 'Bisagra cazoleta 35 mm: Q12.50 → Q13 (Novex)' in t and q.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"), t)
        q.locator('#sdg .sdsh button:has-text("Actualizar 1 precio")').click(); q.wait_for_timeout(300)
        ok('F4 y se aplica', Q("return P.matHwPrice({n:'Bisagra cazoleta 35 mm'})") == 13)
        ok('F5 sin errores de página en el archivo', not errs2 and not [x for x in e2.errs if x[0] == 'pageerror'], errs2[:2])
        e2.close()
        ok('G1 sin errores de página en el sitio servido', not [x for x in e.errs if x[0] == 'pageerror'], e.errs[:2])
        e.close()
finally:
    srv.terminate()
    try:
        srv.wait(5)
    except Exception:
        srv.kill()
    shutil.rmtree(TMP, ignore_errors=True)
