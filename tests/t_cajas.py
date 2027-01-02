import sys, json, os, re, ezdxf; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

CASA = '/home/claude/work/casa2/out/Plano electrico Casa 2.json'
plan = json.load(open(CASA, encoding='utf-8'))['plano']

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1100, h=900).open(800)
    pg = e.pg
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    def load(pl):
        api("t=>window.__plano.load(t)", json.dumps(pl)); pg.wait_for_timeout(300)
    def pick(x, y, any_=False): return api("([x,y,a])=>window.__plano.pick(x,y,a)", [x, y, any_])
    def lay(): return api("window.__plano.lay()")
    def bom():
        pg.click('#tabList'); pg.wait_for_timeout(250); pg.click('#segMat'); pg.wait_for_timeout(200)
        t = pg.inner_text('#bom'); pg.click('#tabPlan'); pg.wait_for_timeout(200); return t
    def svgtxt(): return api("document.getElementById('svg').textContent")
    def abre_capas():
        if pg.is_hidden('#layers'): pg.click('#layBtn'); pg.wait_for_timeout(120)

    load(json.loads(json.dumps(plan)))
    S = e.S()

    # ---- 1) la lista ya cuenta las cajas de cada pieza, se vean o no
    t0 = bom()
    ok('la lista cuenta 26 cajas rectangulares 2x4 (tomas, interruptores y especiales)', re.search(r'26\s+Caja rectangular 2x4', t0) is not None, t0[t0.find('Caja rect') - 20:t0.find('Caja rect') + 60])
    ok('y 9 octagonales (luces y aplique)', re.search(r'9\s+Caja octagonal 4', t0) is not None)

    # ---- 2) la paleta tiene el grupo de cajas de registro
    pg.click('#tools [data-tool="mas"]'); pg.wait_for_timeout(250)
    d = pg.inner_text('#dlg')
    ok('la paleta tiene «Cajas de registro»', 'Cajas de registro' in d, d[:200])
    for t in ('cro', 'crr', 'caja', 'reg'):
        ok('botón de %s en la paleta' % t, pg.query_selector('#dlg .pb[data-sym="%s"]' % t) is not None)
    grp = pg.evaluate("""()=>{var out={},cur='';document.querySelectorAll('#dlg .sec, #dlg .pal').forEach(function(n){
        if(n.classList.contains('sec'))cur=n.textContent;else out[cur]=Array.prototype.map.call(n.querySelectorAll('.pb'),function(b){return b.getAttribute('data-sym')})});return out}""")
    ok('«Otros» ya no trae la caja de paso', grp.get('Otros') == ['humo', 'timb', 'med'] and grp.get('Cajas de registro') == ['cro', 'crr', 'caja', 'reg'], grp)
    # poner uno tocando el plano
    pg.click('#dlg .pb[data-sym="reg"]'); pg.wait_for_timeout(200)
    n0 = len(e.S()['syms'])
    tb0 = [s for s in e.S()['syms'] if s['t'] == 'tab'][0]
    e.tap(tb0['x'] + 70, tb0['y'] + 70); pg.wait_for_timeout(250)
    S1 = e.S()
    ok('al tocar el plano se pone el registro de concreto', len(S1['syms']) == n0 + 1 and S1['syms'][-1]['t'] == 'reg', (n0, len(S1['syms']), S1['syms'][-1]['t']))
    pg.click('#tools [data-tool="select"]'); pg.wait_for_timeout(100)

    # ---- 3) con los registros en el plano, entran a la lista y tienen su número
    S = e.S()
    S['syms'] = [s for s in S['syms'] if s['t'] != 'reg']
    S['syms'] += [{'id': 'zro', 't': 'cro', 'x': 700, 'y': 150, 'on': 1}, {'id': 'zrr', 't': 'crr', 'x': 760, 'y': 150, 'on': 1},
                  {'id': 'zrg', 't': 'reg', 'x': 820, 'y': 150, 'on': 1}, {'id': 'zrg2', 't': 'reg', 'x': 820, 'y': 210, 'on': 1},
                  {'id': 'zcj', 't': 'caja', 'x': 700, 'y': 210, 'on': 1}]
    load(S)
    refs = api("window.__plano.refs()")
    ok('numeración RO1 RR1 RC1 RC2 CP1', [refs['zro'], refs['zrr'], refs['zrg'], refs['zrg2'], refs['zcj']] == ['RO1', 'RR1', 'RC1', 'RC2', 'CP1'], [refs.get(k) for k in ('zro', 'zrr', 'zrg', 'zrg2', 'zcj')])
    t1 = bom()
    ok('la lista trae la caja de registro octagonal con tapa ciega', 'Caja de registro octagonal 4" con tapa ciega' in t1)
    ok('y la rectangular', 'Caja de registro rectangular 2x4" con tapa ciega' in t1)
    ok('y 2 registros de concreto en el suelo', re.search(r'2\s+Caja de registro de concreto 30x30 cm con tapa \(en el suelo\)', t1) is not None, t1[t1.find('concreto') - 30:t1.find('concreto') + 80])
    ok('sin duplicar las cajas de las piezas (siguen 26 y 9)', re.search(r'26\s+Caja rectangular 2x4', t1) is not None and re.search(r'9\s+Caja octagonal 4', t1) is not None)
    ok('los registros no cuentan como salidas (tubo y cable no cambian)', 'caja de registro' not in t1[t1.find('B ·'):t1.find('C ·')].lower() if 'B ·' in t1 else True)      # (la fila «Registro cada … m» de los ajustes sí está)

    # ---- 4) la capa «Cajas»
    abre_capas()
    rows = pg.eval_on_selector_all('#layers .ln', 'els=>els.map(x=>x.textContent)')
    ok('el panel trae la capa Cajas', rows == ['Símbolos', 'Cajas', 'Recorrido', 'Título', 'Textos', 'Medidas', 'Ventanas', 'Paredes', 'Cuartos', 'Muebles', 'Números P y V', 'Caja de cada pieza'], rows)
    e.shot('cajas_capas')
    reg = [s for s in e.S()['syms'] if s['id'] == 'zrg'][0]
    ok('el registro se puede tocar', (pick(reg['x'], reg['y']) or {}).get('id') == 'zrg')
    ok('los símbolos normales se tocan igual', pick(S['syms'][0]['x'], S['syms'][0]['y']) is not None)
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(1).click(); pg.wait_for_timeout(150)   # bloquear
    ok('con «Cajas» bloqueada el registro ya no se toca', pick(reg['x'], reg['y']) is None and (pick(reg['x'], reg['y'], True) or {}).get('id') == 'zrg', pick(reg['x'], reg['y']))
    ok('pero los símbolos normales sí', pick(S['syms'][0]['x'], S['syms'][0]['y']) is not None)
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(0).click(); pg.wait_for_timeout(150)   # ocultar
    ok('oculta: no se toca ni de nombre', pick(reg['x'], reg['y'], True) is None)
    n_sym_g = api("document.querySelectorAll('#svg text').length")
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(0).click(); pg.wait_for_timeout(150)   # mostrar otra vez
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(1).click(); pg.wait_for_timeout(150)   # desbloquear
    ok('desbloqueada vuelve a tocarse', (pick(reg['x'], reg['y']) or {}).get('id') == 'zrg', lay())
    # «Solo símbolos» deja libres símbolos y cajas
    pg.click('#layers .lp .bt:has-text("Solo símbolos")'); pg.wait_for_timeout(150)
    L = lay()
    ok('«Solo símbolos» deja libre «Cajas» y bloquea lo demás', L['lock'].get('box') == 0 and L['lock'].get('sym') == 0 and L['lock'].get('txt') == 1 and L['lock'].get('wall') == 1, L['lock'])
    pg.click('#layers .lp .bt:has-text("Todo libre")'); pg.wait_for_timeout(150)
    # una pieza elegida de la capa que se oculta deja de estar elegida
    pg.click('#layers .lh .bt'); pg.wait_for_timeout(80)
    api("window.__plano.selOne('sym:zrg')"); pg.wait_for_timeout(150)
    ok('se elige el registro', (e.st()['sel'] or {}).get('id') == 'zrg', e.st()['sel'])
    abre_capas()
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(0).click(); pg.wait_for_timeout(150)
    ok('al ocultar «Cajas» se suelta la selección', e.st()['sel'] is None, e.st()['sel'])
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(0).click(); pg.wait_for_timeout(150)

    # ---- 5) las cajas de cada pieza: se muestran y se ocultan
    ok('al empezar no se dibuja ninguna caja', api("document.querySelectorAll('#svg .cajab').length") == 0 and e.S()['par'].get('bx') == 0)
    ok('la leyenda no habla de cajas', 'Caja octagonal' not in svgtxt())
    pg.locator('#layers .lr:has-text("Caja de cada pieza") .bt').click(); pg.wait_for_timeout(300)
    ok('«Mostrar» enciende bx en el plano', e.S()['par'].get('bx') == 1)
    k = api("""()=>{var o={O:0,R:0,C:0};document.querySelectorAll('#svg .cajab').forEach(function(g){o[g.getAttribute('data-k')]++});return o}""")
    ok('se dibujan 26 rectangulares y 9 octagonales (igual que la lista)', k == {'O': 9, 'R': 26, 'C': 0}, k)
    ok('los registros no llevan caja debajo', api("document.querySelectorAll('#svg .cajab[data-id=\"zrg\"], #svg .cajab[data-id=\"zro\"]').length") == 0)
    st = svgtxt()
    ok('la leyenda trae las cajas', 'Caja octagonal 4" (luces)' in st or 'Caja octagonal' in st, st[-300:])
    ok('y las etiquetas de cada caja (2x4, octag.)', '2x4' in st and 'octag.' in st)
    e.shot('cajas_plano')
    # con un aire acondicionado entra la cuadrada 4x4
    S = e.S(); tab = [s for s in S['syms'] if s['t'] == 'tab'][0]
    S['syms'].append({'id': 'zac', 't': 'ac', 'x': tab['x'] + 120, 'y': tab['y'] + 60, 'on': 1}); load(S)
    k = api("""()=>{var o={O:0,R:0,C:0};document.querySelectorAll('#svg .cajab').forEach(function(g){o[g.getAttribute('data-k')]++});return o}""")
    ok('con un aire sale 1 cuadrada 4x4', k['C'] == 1 and k['R'] == 26 and k['O'] == 9, k)
    ok('la lista y el plano coinciden (cuadrada 1)', re.search(r'1\s+Caja cuadrada 4x4', bom()) is not None)
    # una pieza tachada no lleva caja
    S = e.S(); S['syms'][0]['on'] = 0; load(S)
    ok('una pieza tachada no lleva caja', api("document.querySelectorAll('#svg .cajab[data-id=\"%s\"]').length" % S['syms'][0]['id']) == 0)
    S['syms'][0]['on'] = 1; load(S)
    # ocultar la capa quita las cajas de la pantalla (no del plano ni del PDF)
    abre_capas()
    pg.locator('#layers .lr:has-text("Cajas") .bt').nth(0).click(); pg.wait_for_timeout(200)
    ok('con la capa oculta no se ven en pantalla', api("document.querySelectorAll('#svg .cajab').length") == 0 and e.S()['par'].get('bx') == 1)
    ok('pero el dibujo para PDF trae las 36 cajas (35 piezas + 1 aire) aunque la capa esté oculta', api("window.__plano.cajasPDF()") == 36, api("window.__plano.cajasPDF()"))
    # apagar, y volver a pedirlas: aparecen aunque la capa estuviera oculta
    pg.locator('#layers .lr:has-text("Caja de cada pieza") .bt').click(); pg.wait_for_timeout(250)
    ok('«Visibles» las apaga (bx 0)', e.S()['par'].get('bx') == 0 and api("window.__plano.cajasPDF()") == 0, e.S()['par'].get('bx'))
    abre_capas()
    pg.locator('#layers .lr:has-text("Caja de cada pieza") .bt').click(); pg.wait_for_timeout(250)
    ok('pedir «Mostrar» las deja ver aunque la capa estuviera oculta', e.S()['par'].get('bx') == 1 and not lay()['hide'].get('box') and api("document.querySelectorAll('#svg .cajab').length") == 36, (lay()['hide'], api("document.querySelectorAll('#svg .cajab').length")))
    abre_capas()
    pg.locator('#layers .lr:has-text("Caja de cada pieza") .bt').click(); pg.wait_for_timeout(250)
    ok('otra vez las apaga', e.S()['par'].get('bx') == 0 and api("document.querySelectorAll('#svg .cajab').length") == 0)
    pg.click('#bUndo'); pg.wait_for_timeout(250)
    ok('deshacer las vuelve a poner', e.S()['par'].get('bx') == 1 and api("document.querySelectorAll('#svg .cajab').length") == 36)

    # ---- 7) AutoCAD: capa CAJAS
    dxf = api("window.__plano.dxf('m')")
    open('/tmp/cajas.dxf', 'w', newline='').write(dxf)
    doc = ezdxf.readfile('/tmp/cajas.dxf'); aud = doc.audit()
    ok('el DXF es válido (ezdxf)', not aud.errors, [str(x) for x in aud.errors][:2])
    ok('el DXF tiene la capa CAJAS', 'CAJAS' in [l.dxf.name for l in doc.layers])
    en = [x for x in doc.modelspace() if x.dxf.layer == 'CAJAS']
    ok('y los 5 registros caen en ella (círculos y líneas)', len([x for x in en if x.dxftype() == 'CIRCLE']) == 1 and len([x for x in en if x.dxftype() == 'LINE']) == 16, [x.dxftype() for x in en][:20])
    # ---- 8) datos de otro origen
    mal = json.loads(json.dumps(plan)); mal['par'] = dict(mal.get('par') or {}); mal['par']['bx'] = 7
    load(mal)
    ok('bx raro se vuelve 1', e.S()['par'].get('bx') == 1)
    mal['par']['bx'] = 0; load(mal)
    ok('bx 0 se queda en 0', e.S()['par'].get('bx') == 0)
    c = api("JSON.parse(window.__plano.state()).par.bx")
    ok('sin errores de consola', not e.errs, e.errs[:2])
    e.close()
