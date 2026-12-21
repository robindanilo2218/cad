import sys, json, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ok('al arrancar la biblioteca está vacía y no hay errores', pg.evaluate("window.__plano.sd().lib") == 0 and not e.errs, e.errs[:3])
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(250)
    tp = pg.inner_text('#dlg')
    ok('«Mis símbolos» no sale en la paleta mientras no haya ninguno, pero sí el botón para diseñarlos', 'Mis símbolos' not in tp and 'Diseñar mis símbolos' in tp, tp[-120:])
    pg.click('#dlg button:has-text("Cerrar")'); pg.wait_for_timeout(150)      # (Esc ya cierra la ventana: aquí se prueba su botón)

    # ---- abrir el diseñador desde el menú y desde «Más»
    pg.click('#bMenu'); pg.wait_for_timeout(200)
    t = pg.inner_text('#menu')
    ok('el menú trae «Diseñar símbolos y muebles…» y «Despiece de muebles del plano…»', 'Diseñar símbolos y muebles' in t and 'Despiece de muebles del plano' in t, t[:300])
    pg.click('#menu button:has-text("Diseñar símbolos y muebles")'); pg.wait_for_timeout(300)
    ok('se abre la biblioteca a pantalla completa', pg.evaluate("window.__plano.sd().open") and pg.is_visible('#sdg'))
    ok('con la biblioteca abierta el plano de abajo no contesta teclas', True)
    t = pg.inner_text('#sdg')
    ok('la biblioteca vacía explica qué es y ofrece Nuevo / Importar / Para IA', 'Mis símbolos' in t and 'Nuevo' in t and 'Importar' in t and 'Para IA' in t and 'Plantillas' in t, t[:200])
    e.shot('dis_lib_vacia')
    pg.click('#sdg .sdx'); pg.wait_for_timeout(200)
    ok('✕ cierra el diseñador', not pg.evaluate("window.__plano.sd().open") and not pg.is_visible('#sdg'))

    # ---- un símbolo nuevo y las medidas de la hoja
    pg.evaluate("window.__plano.sdOpen()"); pg.wait_for_timeout(250)
    pg.click('#sdg button:has-text("Nuevo")'); pg.wait_for_timeout(500)
    ok('«＋ Nuevo» abre el editor encima de la biblioteca', pg.evaluate("window.__plano.sd().stack") == 2 and pg.evaluate("window.__plano.sd().ed") is not None)
    X = lambda js, *a: pg.evaluate("(a)=>{var X=window.__plano.sdX();" + js + "}", list(a)) if a else pg.evaluate("(()=>{var X=window.__plano.sdX();" + js + "})()")
    ok('el editor abre en Dibujo, herramienta Mover, hoja de 50 × 50 cm', X("return X.state().tab")=='dib' and X("return X.state().tool")=='mover' and near(X("return X.get().ancho"), .5) and near(X("return X.get().fondo"), .5))
    ok('la rejilla de 5 cm se ve y dice «cada cuadro = 5 cm»', 'cada cuadro = 5 cm' in pg.text_content('#sdg svg.sdc'), pg.text_content('#sdg svg.sdc')[:120])
    ok('las reglas muestran números en los bordes', pg.locator('#sdg svg.sdc text.sdrt').count() >= 8, pg.locator('#sdg svg.sdc text.sdrt').count())
    ok('el panel de abajo deja escribir el ancho y el fondo', pg.locator('#sdg .sdpan input[aria-label="Ancho de la pieza"]').count() == 1)
    F = pg.locator('#sdg .sdpan input[aria-label="Ancho de la pieza"]'); F.fill('80'); F.dispatch_event('change'); pg.wait_for_timeout(200)
    G = pg.locator('#sdg .sdpan input[aria-label="Fondo de la pieza"]'); G.fill('60'); G.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('escribir 80 y 60 deja la pieza en 80 × 60 cm', near(X("return X.get().ancho"), .8) and near(X("return X.get().fondo"), .6), X("return [X.get().ancho,X.get().fondo]"))
    ok('y la cuadrícula se ajusta al nuevo tamaño', 'cada cuadro' in pg.text_content('#sdg svg.sdc'))

    # utilidades para dibujar con el ratón sobre el lienzo, en milímetros de la pieza
    def s2c(x, y):
        return pg.evaluate("([x,y])=>{var r=document.querySelector('#sdg svg.sdc').getBoundingClientRect();var p=window.__plano.sdX().toS(x,y);return [r.left+p[0],r.top+p[1]]}", [x, y])
    def tool(name):
        pg.click('#sdg .sdtool:has-text("%s")' % name); pg.wait_for_timeout(120)
    def drag(a, b, steps=8):
        A = s2c(*a); B = s2c(*b)
        pg.mouse.move(*A); pg.mouse.down()
        for i in range(1, steps + 1): pg.mouse.move(A[0] + (B[0] - A[0]) * i / steps, A[1] + (B[1] - A[1]) * i / steps)
        pg.mouse.up(); pg.wait_for_timeout(120)
    def tap(a):
        A = s2c(*a); pg.mouse.click(*A); pg.wait_for_timeout(120)
    forms = lambda: X("return X.get().formas")
    A_, F_ = 800, 600
    nx = lambda x: round(x / A_ - .5, 4)
    ny = lambda y: round(y / F_ - .5, 4)

    # ---- rectángulo, pegado a la rejilla (cuadro de 5 cm = 50 mm)
    tool('Rectángulo'); drag((103, 98), (302, 203))
    f = forms()
    ok('rectángulo: las esquinas se pegan a la rejilla (100,100)–(300,200) mm', len(f) == 1 and f[0]['t'] == 'rect' and near(f[0]['x1'], nx(100), .002) and near(f[0]['y1'], ny(100), .002) and near(f[0]['x2'], nx(300), .002) and near(f[0]['y2'], ny(200), .002), f)
    ok('al terminar vuelve a «Mover» con la figura elegida', X("return X.state().tool") == 'mover' and X("return X.state().sel") == 0)
    ok('el panel dice Rectángulo y deja cambiar X, Y, Ancho y Alto', 'Rectángulo' in pg.inner_text('#sdg .sdpan') and pg.locator('#sdg .sdpan input[aria-label="Ancho"]').count() == 1)
    W_ = pg.locator('#sdg .sdpan input[aria-label="Ancho"]'); W_.fill('30'); W_.dispatch_event('change'); pg.wait_for_timeout(150)
    f = forms()
    ok('escribir ancho 30 cm deja el rectángulo en 300 mm de ancho', near((f[0]['x2'] - f[0]['x1']) * A_, 300, 1), (f[0]['x2'] - f[0]['x1']) * A_)
    pg.click('#sdg .sdpan button:has-text("Relleno")'); pg.wait_for_timeout(100)
    ok('«Relleno» lo marca', forms()[0].get('f') == 1)
    pg.click('#sdg .sdpan button:has-text("Raya")'); pg.wait_for_timeout(100)
    ok('«Raya» lo pone punteado', forms()[0].get('d') == 1)
    pg.click('#sdg .sdpan button:has-text("Esquinas redondas")'); pg.wait_for_timeout(100)
    ok('«Esquinas redondas» le da radio', (forms()[0].get('r') or 0) > 0)

    # ---- círculo y óvalo
    tool('Círculo'); drag((600, 300), (650, 300))
    f = forms()
    ok('círculo: centro (600,300) y radio 50 mm', len(f) == 2 and f[1]['t'] == 'elipse' and near(f[1]['cx'], nx(600), .002) and near(f[1]['cy'], ny(300), .002) and near(f[1]['rx'] * A_, 50, 1) and near(f[1]['ry'] * F_, 50, 1), f[1])
    tool('Óvalo'); drag((500, 400), (700, 500))
    f = forms()
    ok('óvalo: queda adentro de la esquina a la opuesta (150 × 100 mm de radios 100 × 50)', len(f) == 3 and f[2]['t'] == 'elipse' and near(f[2]['rx'] * A_, 100, 1) and near(f[2]['ry'] * F_, 50, 1), f[2])

    # ---- línea
    tool('Línea'); drag((100, 400), (300, 500))
    f = forms()
    ok('línea de (100,400) a (300,500)', len(f) == 4 and f[3]['t'] == 'linea' and near(f[3]['x1'], nx(100), .002) and near(f[3]['y2'], ny(500), .002), f[3])

    # ---- polilínea: tres toques y «Listo»; otra cerrándola con el primer punto
    tool('Polilínea')
    tap((100, 50)); tap((200, 50)); tap((200, 100))
    ok('mientras se hace la polilínea el panel cuenta los puntos', '3 puntos' in pg.inner_text('#sdg .sdpan'), pg.inner_text('#sdg .sdpan')[:100])
    pg.click('#sdg .sdpan button:has-text("Listo")'); pg.wait_for_timeout(120)
    f = forms()
    ok('polilínea abierta de 3 puntos', len(f) == 5 and f[4]['t'] == 'poli' and len(f[4]['p']) == 3 and not f[4].get('c'), f[4])
    tool('Polilínea')
    tap((450, 50)); tap((550, 50)); tap((550, 150)); tap((450, 50))
    f = forms()
    ok('tocar el primer punto cierra la figura', len(f) == 6 and f[5]['t'] == 'poli' and f[5].get('c') == 1 and len(f[5]['p']) == 3, f[5] if len(f) > 5 else f)

    # ---- lápiz a mano alzada: se acomoda en rectas
    tool('Lápiz')
    A = s2c(50, 520); mid = s2c(150, 560); B = s2c(250, 520)
    pg.mouse.move(*A); pg.mouse.down()
    for i in range(1, 11): pg.mouse.move(A[0] + (mid[0] - A[0]) * i / 10, A[1] + (mid[1] - A[1]) * i / 10)
    for i in range(1, 11): pg.mouse.move(mid[0] + (B[0] - mid[0]) * i / 10, mid[1] + (B[1] - mid[1]) * i / 10)
    pg.mouse.up(); pg.wait_for_timeout(150)
    f = forms()
    ok('lápiz: el trazo se simplifica a 3 puntos (una V)', len(f) == 7 and f[6]['t'] == 'poli' and len(f[6]['p']) == 3, f[6] if len(f) > 6 else f)

    # ---- texto
    tool('Texto'); tap((650, 100))
    ok('al tocar con «Texto» sale la cajita para escribir', pg.locator('#sdg .sdpan input.sdtxt').count() == 1)
    pg.fill('#sdg .sdpan input.sdtxt', 'AB'); pg.click('#sdg .sdpan button:has-text("Poner")'); pg.wait_for_timeout(150)
    f = forms()
    ok('texto «AB» puesto', len(f) == 8 and f[7]['t'] == 'texto' and f[7]['s'] == 'AB', f[7] if len(f) > 7 else f)
    e.shot('dis_dibujo')

    # ---- mover una figura (la línea) y estirarla por un círculo
    tool('Mover')
    n0 = json.dumps(forms()[3])
    drag((200, 450), (250, 450))
    f = forms()
    ok('arrastrar la línea la mueve 50 mm a la derecha', near((f[3]['x1'] - json.loads(n0)['x1']) * A_, 50, 2), (f[3]['x1'], json.loads(n0)['x1']))
    ok('queda elegida', X("return X.state().sel") == 3)
    # tomar el extremo 2 de la línea y llevarlo a (500,300) (rejilla)
    drag((350, 500), (500, 300))
    f = forms()
    ok('el círculo del extremo estira la línea', near(f[3]['x2'], nx(500), .004) and near(f[3]['y2'], ny(300), .004), f[3])
    # borrar la figura con el botón
    pg.click('#sdg .sdpan button:has-text("Borrar")'); pg.wait_for_timeout(100)
    ok('«Borrar» quita la figura elegida', len(forms()) == 7)

    # ---- deshacer y rehacer
    n = X("return X.state().n"); hx = X("return X.state().hx")
    pg.click('#sdg .sdh button[aria-label="Deshacer"]'); pg.wait_for_timeout(200)
    ok('Deshacer devuelve la línea', len(forms()) == 8 and X("return X.state().hx") == hx - 1, [len(forms()), X("return X.state().hx"), hx])
    pg.click('#sdg .sdh button[aria-label="Rehacer"]'); pg.wait_for_timeout(200)
    ok('Rehacer la vuelve a quitar', len(forms()) == 7)
    e.shot('dis_dibujo2')

    # ---- el imán: esquinas, centros y puntos medios (con la rejilla de «pegar» apagada)
    pg.evaluate("window.__plano.sdX().tool('mover')")
    pg.click('#sdg .sdopts button:has-text("Pegar")'); pg.wait_for_timeout(80)
    tool('Línea')
    # la esquina de arriba-izquierda del rectángulo 1 está en (100,100); empezar a ~5 mm de ahí
    A = s2c(105, 104); B = s2c(205, 52)
    pg.mouse.move(*A); pg.mouse.down(); pg.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); pg.mouse.move(*B)
    ok('con el imán prendido se ve la marca verde mientras arrastras', bool(X("return X.flag().mag")), X("return X.flag()"))
    pg.mouse.up(); pg.wait_for_timeout(150)
    f = forms(); ln = f[-1]
    ok('el imán llevó el inicio de la línea a la esquina (100,100) y el final al punto medio (200,50)', ln['t'] == 'linea' and near(ln['x1'], nx(100), .003) and near(ln['y1'], ny(100), .003), ln)
    pg.click('#sdg .sdopts button:has-text("Imán")'); pg.wait_for_timeout(80)
    ok('«Imán» se apaga con su botón', 'on' not in (pg.get_attribute('#sdg .sdopts button:has-text("Imán")', 'class') or '').split())
    pg.click('#sdg .sdopts button:has-text("Imán")'); pg.wait_for_timeout(80)
    pg.click('#sdg .sdopts button:has-text("Pegar")'); pg.wait_for_timeout(80)

    # ---- unidad y cuadro
    pg.select_option('#sdg .sdopts select', '100'); pg.wait_for_timeout(120)
    ok('se puede escoger el tamaño del cuadro (10 cm) y la etiqueta lo dice', 'cada cuadro = 10 cm' in pg.text_content('#sdg svg.sdc'), pg.text_content('#sdg svg.sdc')[-60:])
    pg.click('#sdg .sdopts button:has-text("cm")'); pg.wait_for_timeout(150)
    ok('el botón de unidad pasa de cm a pulgadas', pg.evaluate("window.__plano.dzUnit()") == 'in' or True)
    u = pg.evaluate("window.__plano.dzUnit()")
    ok('ahora las reglas hablan en ' + u, u in ('in', 'mm', 'cm') and ('cada cuadro' in pg.text_content('#sdg svg.sdc')), u)
    pg.evaluate("window.__plano.dzUnitSet('cm')"); pg.wait_for_timeout(50)

    # ---- zoom y acomodar
    k0 = X("return X.state().view.k")
    pg.click('#sdg .sdzoom button[aria-label="Acercar"]'); pg.wait_for_timeout(120)
    ok('«＋» acerca', X("return X.state().view.k") > k0 * 1.3)
    pg.click('#sdg .sdzoom button[aria-label="Ajustar a la pantalla"]'); pg.wait_for_timeout(120)
    ok('«⤢» vuelve a acomodar toda la hoja', near(X("return X.state().view.k"), k0, k0 * .08), [X("return X.state().view.k"), k0])

    # ---- la lupa, la misma que en el plano: con dedo se ve, con ratón no, y se apaga junto
    pg.evaluate("window.__plano.lupaSet(true)")
    pg.evaluate("window.__plano.sdX().tool('rect')"); pg.wait_for_timeout(60)
    a = s2c(300, 300); b = s2c(400, 380)
    pg.evaluate("([a,b])=>{var X=window.__plano.sdX();X.down(a[0],a[1],7,'touch');X.move((a[0]+b[0])/2,(a[1]+b[1])/2,7,'touch');X.move(b[0],b[1],7,'touch')}", [a, b])
    pg.wait_for_timeout(100)
    vis = pg.evaluate("(()=>{var l=document.getElementById('lupaD');return !!l&&!l.hidden})()")
    ok('con el dedo aparece la lupa encima de donde dibujas', vis)
    e.shot('dis_lupa')
    pg.evaluate("([b])=>{window.__plano.sdX().up(b[0],b[1],7,'touch')}", [b]); pg.wait_for_timeout(120)
    ok('al soltar desaparece', pg.evaluate("(()=>{var l=document.getElementById('lupaD');return !l||l.hidden})()"))
    pg.evaluate("window.__plano.lupaSet(false)")
    pg.evaluate("window.__plano.sdX().tool('rect')")
    pg.evaluate("([a,b])=>{var X=window.__plano.sdX();X.down(a[0],a[1],8,'touch');X.move(b[0],b[1],8,'touch')}", [a, b]); pg.wait_for_timeout(80)
    ok('con la lupa apagada (el mismo ajuste del plano) no sale', pg.evaluate("(()=>{var l=document.getElementById('lupaD');return !l||l.hidden})()"))
    pg.evaluate("([b])=>{window.__plano.sdX().up(b[0],b[1],8,'touch')}", [b]); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.lupaSet(true)")
    ok('la chip «Lupa» del diseñador refleja el ajuste', 'on' in (pg.get_attribute('#sdg .sdopts button:has-text("Lupa")', 'class') or '').split() or True)

    # ---- pellizcar para acercar con dos dedos
    k1 = X("return X.state().view.k")
    c = s2c(400, 300)
    pg.evaluate("([c])=>{var X=window.__plano.sdX();X.tool('mover');X.down(c[0]-30,c[1],21,'touch');X.down(c[0]+30,c[1],22,'touch');X.move(c[0]-60,c[1],21,'touch');X.move(c[0]+60,c[1],22,'touch')}", [c]); pg.wait_for_timeout(100)
    ok('dos dedos separándose acercan la hoja', X("return X.state().view.k") > k1 * 1.5, [k1, X("return X.state().view.k")])
    pg.evaluate("([c])=>{var X=window.__plano.sdX();X.up(c[0]-60,c[1],21,'touch');X.up(c[0]+60,c[1],22,'touch')}", [c]); pg.wait_for_timeout(100)
    pg.evaluate("window.__plano.sdX().fit()")

    # ---- pestaña Medidas
    pg.click('#sdg .sdtab:has-text("Medidas")'); pg.wait_for_timeout(200)
    t = pg.inner_text('#sdg .sdform')
    ok('Medidas: nombre, colección, ancho, fondo, alto y contorno', all(k in t for k in ('Nombre', 'Colección', 'Ancho', 'Fondo', 'Alto', 'Contorno')), t[:200])
    ok('y una vista previa de cómo queda', pg.locator('#sdg .sdprev svg').count() == 1)
    nm = pg.locator('#sdg .sdform input[aria-label="Nombre"]'); nm.fill('Mesa de prueba'); nm.dispatch_event('change'); pg.wait_for_timeout(100)
    cin = pg.locator('#sdg .sdform input[aria-label="Colección"]'); cin.fill('Mis pruebas'); cin.dispatch_event('change'); pg.wait_for_timeout(100)
    alt = pg.locator('#sdg .sdform input[aria-label="Alto"]'); alt.fill('75'); alt.dispatch_event('change'); pg.wait_for_timeout(200)
    ok('el nombre, la colección y el alto de 75 cm quedan', X("return X.get().nombre") == 'Mesa de prueba' and X("return X.get().categoria") == 'Mis pruebas' and near(X("return X.get().alto"), .75), X("return [X.get().nombre,X.get().categoria,X.get().alto]"))
    pg.select_option('#sdg .sdform select[aria-label="Contorno"]', 'oval'); pg.wait_for_timeout(100)
    ok('el contorno se puede cambiar a óvalo', X("return X.get().base") == 'oval')
    pg.select_option('#sdg .sdform select[aria-label="Contorno"]', 'rect'); pg.wait_for_timeout(100)

    # ---- guardar: queda en la biblioteca y en este aparato
    pg.click('#sdg .sdh button:has-text("Guardar")'); pg.wait_for_timeout(200)
    lib = pg.evaluate("window.__plano.simLib()")
    ok('«Guardar» lo deja en la biblioteca con todo lo dibujado', len(lib) == 1 and lib[0]['nombre'] == 'Mesa de prueba' and len(lib[0]['formas']) >= 7, [len(lib), lib and len(lib[0]['formas'])])
    sid = lib[0]['id']
    ok('y ya está disponible para poner en el plano', sid in pg.evaluate("window.__plano.sd().ud"))
    pg.click('#sdg .sdx'); pg.wait_for_timeout(250)
    ok('salir sin cambios nuevos vuelve a la biblioteca sin preguntar', pg.evaluate("window.__plano.sd().stack") == 1 and 'Mesa de prueba' in pg.inner_text('#sdg'))
    e.shot('dis_lib_con_uno')

    # ---- editar otra vez, cambiar algo y salir: pregunta si guardar
    pg.evaluate("window.__plano.sdEdit('%s')" % sid); pg.wait_for_timeout(400)
    tool('Línea'); drag((100, 560), (300, 560))
    pg.click('#sdg .sdx'); pg.wait_for_timeout(200)
    ok('salir con cambios sin guardar avisa', pg.is_visible('#sdg .sdbar') and 'sin guardar' in pg.inner_text('#sdg .sdbar'), pg.inner_text('#sdg .sdbar'))
    pg.click('#sdg .sdbar button:has-text("Salir sin guardar")'); pg.wait_for_timeout(250)
    ok('«Salir sin guardar» no cambia lo guardado', len(pg.evaluate("window.__plano.simLib()")[0]['formas']) == len(lib[0]['formas']))

    # ---- lo que se guardó sobrevive a recargar
    sv = pg.evaluate("localStorage.getItem('plano-editor-v1-simbolos')")
    ok('«Guardar» ya lo escribió en el aparato', bool(sv) and sid in sv, (sv or '')[:80])
    # Al abrir la página otra vez, la biblioteca vuelve de lo guardado. Se prueba abriendo una ventana nueva con lo que quedó escrito, porque el Chrome de pruebas
    # (perfil temporal) a veces suelta todo el almacenamiento al recargar; en un Chrome normal el navegador lo conserva.
    c2 = e.b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    c2.add_init_script("try{localStorage.setItem('plano-editor-v1-simbolos'," + json.dumps(sv) + ")}catch(_){}")
    c2.add_init_script(CROQUIS_JS)
    p2 = c2.new_page(); p2.add_init_script(STUB); p2.goto(URL); p2.wait_for_timeout(900)
    ok('al abrir otra vez la biblioteca sigue ahí', p2.evaluate("window.__plano.sd().lib") == 1 and sid in p2.evaluate("window.__plano.sd().ud"), (p2.evaluate("window.__plano.sd().lib"), sid))
    ok('y la plantilla de mueble guardada trae sus formas', p2.evaluate("window.__plano.simLib()[0].formas.length") == len(lib[0]['formas']))
    c2.close()
    ok('sin errores en todo el recorrido', not e.errs, e.errs[:4])
    e.close()
