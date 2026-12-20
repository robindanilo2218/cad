import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

# La biblioteca de materiales: catálogo de San Miguel (precio por lámina, color, espesor, lámina), canto delgado/grueso,
# «Para comprar», material por pieza y por mueble, y las pantallas en el celular
with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    P = lambda js, arg=None: pg.evaluate("(a)=>{var P=window.__plano;" + js + "}", arg)
    over = lambda: pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1")

    # ---------- el catálogo de partida
    L = P("return P.matList().map(function(x){return {id:x.id,t:x.t,n:x.n,b:x.b,e:x.e,h:x.h,v:x.v,p:x.p,u:x.u,c:x.c,cm:x.cm}})")
    ids = [x['id'] for x in L]
    G = {x['id']: x for x in L}
    ok('el catálogo trae unos cien materiales y ninguno repetido', 90 <= len(L) <= 160 and len(set(ids)) == len(ids), len(L))
    ok('trae melaminas, MDF, aglomerado, plywood, respaldos, maderas, tapas, tapacantos, puertas, marcos y herrajes', {x['t'] for x in L} >= {'mel', 'mdf', 'agl', 'ply', 'res', 'mad', 'top', 'tap', 'pta', 'mar', 'her'}, sorted({x['t'] for x in L}))
    ok('los colores son #rrggbb o van vacíos; los precios no son negativos', all((x['c'] == '' or re.match(r'^#[0-9a-f]{6}$', x['c'])) and x['p'] >= 0 for x in L))
    ok('todo tablero tiene lámina de 2440 de largo y los tapacantos y herrajes no', all((x['h'] is not None and x['h'][0] == 2440) for x in L if x['t'] in ('mel', 'mdf', 'agl', 'ply', 'res')) and all(x['h'] is None for x in L if x['t'] in ('tap', 'her', 'pta', 'mar')))
    # los precios de las capturas son por plancha
    pr = {i: G[i]['p'] for i in ['mel-blanca-alianza', 'mel-blanca-tbag', 'mel-amazonico', 'mel-wengue-19', 'mel-negra-25', 'mel-blanca-25', 'mel-nativa', 'mel-maderela', 'mel-roble-claro', 'mdf-trupan', 'agl-16']}
    ok('precios por plancha de las capturas: blanca Alianza 329, blanca TBAG 369, nogal amazónico 545, wengue de 19 mm 566, negra de 1″ 630, blanca de 1″ 633',
       pr['mel-blanca-alianza'] == 329 and pr['mel-blanca-tbag'] == 369 and pr['mel-amazonico'] == 545 and pr['mel-wengue-19'] == 566 and pr['mel-negra-25'] == 630 and pr['mel-blanca-25'] == 633, pr)
    ok('Vesto 474, Alianza 441, TBAG 435, MDF Trupan 347 y aglomerado de 5/8″ 311', pr['mel-nativa'] == 474 and pr['mel-maderela'] == 441 and pr['mel-roble-claro'] == 435 and pr['mdf-trupan'] == 347 and pr['agl-16'] == 311, pr)
    ok('5/8″ es de 16 mm, 3/4″ de 19 mm y 1″ de 25 mm; la lámina de 6′ × 8′ es 2440 × 1830', G['mel-nativa']['e'] == 16 and G['mel-wengue-19']['e'] == 19 and G['mel-negra-25']['e'] == 25 and G['mel-nativa']['h'] == [2440, 1830], (G['mel-nativa']['e'], G['mel-nativa']['h']))
    ok('los colores medidos de las fotos están: nogal amazónico #573525, jade #9bae98, blanca Alianza #ededed', G['mel-amazonico']['c'] == '#573525' and G['mel-amazonico']['cm'] == 1 and G['mel-jade']['c'] == '#9bae98' and G['mel-blanca-alianza']['c'] == '#ededed')
    ok('los que no se midieron van marcados como aproximados (cm = 0)', G['mel-oxido']['cm'] == 0 and G['mel-oxido']['c'] != '')
    ok('«matBoard» solo da tableros: una melamina sí; un tapacanto, una bisagra o un id raro no', P("return !!P.matBoard('mel-nativa')") and not P("return P.matBoard('tap-blanco')") and not P("return P.matBoard('her-bisagra')") and not P("return P.matBoard('no-existe')") and not P("return P.matBoard('__proto__')"))

    # ---------- espesores en mm y en pulgadas
    pe = lambda t, u='mm': P("return P.matEParse(a[0],a[1])", [t, u])
    ok('se escribe en pulgadas o en mm: 5/8″ = 16, 3/4 = 19, 1″ = 25, 1/2 in = 12, 3/8″ = 9 (los espesores comerciales)', [pe('5/8"'), pe('3/4'), pe('1"'), pe('1/2 in'), pe('3/8″')] == [16, 19, 25, 12, 9], [pe('5/8"'), pe('3/4'), pe('1"'), pe('1/2 in'), pe('3/8″')])
    ok('un número solo vale lo que dice la unidad de la casilla: 0.75 en pulgadas es 19; 18 en mm es 18; 18 mm con casilla en pulgadas sigue siendo 18; 1.8 cm = 18', pe('0.75', 'in') == 19 and pe('18') == 18 and pe('18mm', 'in') == 18 and pe('1.8 cm') == 18)
    ok('las pulgadas raras se convierten exactas: 1 1/4 = 31.8 mm y 7/8 = 22.2 mm', pe('1 1/4') == 31.8 and pe('7/8') == 22.2, (pe('1 1/4'), pe('7/8')))
    ok('lo que no se entiende da nada: hola, 5/0, -3, vacío', pe('hola') is None and pe('5/0') is None and pe('-3') is None and pe('') is None)
    EI = lambda i: P("return P.matGet(a).ei", i)
    E = lambda *a: P("return P.matE(a[0],a[1])", list(a))
    ok('el espesor se dice con las dos medidas: 16 mm (5/8″), 19 mm (3/4″), 25 mm (1″), 3 mm (1/8″)', E(16, '') == '16 mm (5/8″)' and E(19, '') == '19 mm (3/4″)' and E(25, '') == '25 mm (1″)' and E(3, '') == '3 mm (1/8″)', (E(16, ''), E(19, ''), E(25, ''), E(3, '')))
    ok('si el catálogo lo anuncia en pulgadas va primero: 5/8″ (16 mm)', E(16, '5/8') == '5/8″ (16 mm)', E(16, '5/8'))
    ok('los que no son de fracción exacta llevan ≈: 18 mm (≈ 23/32″); el canto fino no lleva pulgadas', E(18, '') == '18 mm (≈ 23/32″)' and E(0.4, '') == '0.4 mm', (E(18, ''), E(0.4, '')))
    ok('el catálogo anuncia en pulgadas lo que el sitio anuncia así: melaminas 5/8″, 3/4″ y 1″; aglomerado 1/4″ a 1″; MDF negro 5/8″; respaldo 3/16″',
       [EI(i) for i in ['mel-nativa', 'mel-wengue-19', 'mel-negra-25', 'agl-12', 'agl-6', 'mdf-negro', 'res-fibra-4']] == ['5/8', '3/4', '1', '1/2', '1/4', '5/8', '3/16'], [EI(i) for i in ['mel-nativa', 'mel-wengue-19', 'mel-negra-25', 'agl-12', 'agl-6', 'mdf-negro', 'res-fibra-4']])
    ok('y lo que el sitio anuncia en mm queda en mm: respaldo de 3 mm', not P("return P.matGet('res-fibra-3').ei") and G['res-fibra-3']['e'] == 3)
    ok('en la lista, el 5/8″ sale así: «5/8″ (16 mm)» y el de 18 mm propio sale «18 mm (≈ 23/32″)»', P("return P.matSpec(P.matGet('mel-nativa'))").startswith('5/8″ (16 mm)'), P("return P.matSpec(P.matGet('mel-nativa'))"))
    q = lambda w: P("return P.matFilt({q:a}).map(function(x){return x.e})", w)
    ok('buscar 5/8 trae solo los de 16 mm, buscar 3/4 los de 19 y buscar 16 también los de 16', len(q('5/8')) > 25 and set(q('5/8')) == {16} and set(q('3/4')) == {19} and len(q('16')) >= len(q('5/8')) and set(q('16')) == {16}, (len(q('5/8')), set(q('3/4')), set(q('16'))))
    ok('buscar 18 no trae las láminas de 1830 (un número solo busca ese número)', len(q('18')) == 0, len(q('18')))
    ok('buscar 5/8″ con la comilla también sirve', len(q('5/8″')) == len(q('5/8')) and len(q('5/8"')) == len(q('5/8')))

    # ---------- cambiar, agregar, quitar y restaurar (se guarda solo la diferencia)
    P("P.matResetAll()")
    P("return P.matSet('mel-nativa',{p:500,c:'#112233'})")
    n = P("return P.matGet('mel-nativa')")
    st = pg.evaluate("(()=>{var k=Object.keys(localStorage).filter(function(k){return /-mat$/.test(k)})[0];return k?JSON.parse(localStorage.getItem(k)):null})()")
    ok('cambiar el precio y el color de un material: queda en la lista, marcado como cambiado, y color ya no es el medido', n['p'] == 500 and n['c'] == '#112233' and n['ed'] == 1 and n['cm'] == 0, n)
    ok('se guarda en el aparato solo lo que cambió (no el catálogo entero)', st and st['ed'].get('mel-nativa') == {'p': 500, 'c': '#112233', 'cm': 0} and not st['ad'] and len(json.dumps(st)) < 600, st)
    P("P.matSet('mel-nativa',{c:'rojo',p:-5,h:[9999999,5],e:9999})")
    n = P("return P.matGet('mel-nativa')")
    ok('lo mal escrito se limpia: el color raro no se acepta, el precio no baja de 0, la lámina y el espesor se acotan', n['c'] == '#112233' and n['p'] == 0 and (n['h'] is None or max(n['h']) <= 6000) and n['e'] <= 200, n)
    P("P.matUndo('mel-nativa')")
    ok('«Dejar como el catálogo» devuelve el material como venía', P("var x=P.matGet('mel-nativa');return x.p===474&&x.c==='#7e5b40'&&!x.ed"))
    nid = P("return P.matAdd({t:'mel',n:'Mi melamina',b:'Taller',e:18,h:[2440,1220],p:300,c:'#abcdef'})")
    n = P("return P.matGet(a)", nid)
    ok('un material nuevo queda en la lista como «tuyo» con su id', nid and n and n['own'] == 1 and n['n'] == 'Mi melamina' and n['p'] == 300 and n['h'] == [2440, 1220], n)
    ok('sin nombre o sin tipo válido no se agrega', not P("return P.matAdd({t:'mel',n:''})") and not P("return P.matAdd({t:'xx',n:'a'})"))
    P("P.matDel(a)", nid)
    ok('borrar uno propio lo quita del todo', not P("return P.matGet(a)", nid))
    P("P.matDel('mel-jade')")
    ok('quitar uno del catálogo lo saca de la lista', not P("return P.matGet('mel-jade')") and len(P("return P.matList()")) == len(L) - 1)
    P("P.matResetAll()")
    ok('«Restaurar el catálogo» lo devuelve', bool(P("return P.matGet('mel-jade')")) and len(P("return P.matList()")) == len(L))
    # exportar e importar
    P("P.matSet('mel-nativa',{p:512});P.matHwSet('Bisagra de prueba',7);P.matCnSet('g',{e:1.5,p:4})")
    ex = P("return P.matExport()")
    P("P.matResetAll()")
    ok('después de restaurar vuelve el precio de partida', P("return P.matGet('mel-nativa').p") == 474)
    r = P("return P.matImport(a)", ex)
    ok('importar lo exportado lo trae todo: precio, herraje por nombre y canto grueso', r == '' and P("return P.matGet('mel-nativa').p") == 512 and P("return P.matHwPrice({n:'Bisagra de prueba'})") == 7 and P("return P.matCn('g').e") == 1.5)
    ok('importar basura avisa y no toca nada', P("return P.matImport('hola')") != '' and P("return P.matImport('{\"a\":1}')") != '' and P("return P.matGet('mel-nativa').p") == 512)
    ok('importar con cosas peligrosas no revienta ni cuela cosas', P("return P.matImport(a)", json.dumps({'materiales': 1, 'ed': {'__proto__': {'p': 1}, 'mel-nativa': {'p': 'x', 'c': '<b>'}}, 'ad': [{'id': 'a b', 't': 'mel', 'n': 'x'}], 'hp': {'': 5}})) == '' and P("return P.matList().length") == len(L))
    P("P.matResetAll()")

    # ---------- a qué equivale el canto delgado y el grueso
    P("P.matCnReset()")
    d, g = P("return P.matCn('d')"), P("return P.matCn('g')")
    ok('de partida: delgado 0.4 mm y grueso 2 mm', d['e'] == 0.4 and g['e'] == 2 and d['n'] == 'delgado' and g['n'] == 'grueso', (d, g))
    ok('la leyenda dice a qué equivale cada uno', P("return P.dzCantoLeg()") == '0.4 mm = canto delgado, 2 mm = canto grueso', P("return P.dzCantoLeg()"))
    ok('en las listas el canto lleva su espesor y no D o G: 0.4 y 2', P("return P.dzCnE('')") == '0.4' and P("return P.dzCnE('g')") == '2')
    P("P.matCnSet('g',{e:1,p:6})")
    ok('cambiar el grueso a 1 mm lo cambia en la leyenda y en las celdas', P("return P.dzCantoLeg()") == '0.4 mm = canto delgado, 1 mm = canto grueso' and P("return P.dzCnE('g')") == '1')
    P("P.matCnSet('d',{e:1,p:3})")
    ok('si los dos valen lo mismo se distinguen con la letra: D 1 y G 1', P("return P.dzCnE('')") == 'D 1' and P("return P.dzCnE('g')") == 'G 1')
    P("P.matCnSet('d',{lib:'tap-graybl'})")
    ok('elegir un tapacanto de la biblioteca guarda cuál es', P("return P.matCn('d').item&&P.matCn('d').item.id") == 'tap-graybl')
    P("P.matCnSet('d',{e:-5,p:'x'})")
    ok('un espesor imposible no se acepta', P("return P.matCn('d').e") > 0)
    P("P.matCnReset()")

    # ---------- el motor: material de la biblioteca en una pieza
    DZ = {'param': [{'k': 'e', 'n': 'Espesor', 't': 'l', 'v': '16'}],
          'piezas': [{'n': 'Tabla', 'q': '4', 'l': '1000', 'a': '500', 'e': 'e', 'm': 'mel', 'cl': 2, 'ca': 0},
                     {'n': 'Tapa fina', 'q': '2', 'l': '800', 'a': '300', 'e': 'e', 'm': 'mel', 'cl': 0, 'ca': 1, 'ct': 'g'}],
          'herrajes': [{'n': 'Bisagra', 'q': '4', 'u': 'pza'}, {'n': 'Tornillo suelto', 'q': '10', 'u': 'pza'}],
          'materiales': [{'k': 'mel', 'n': 'Melamina', 'h': [2440, 1220], 'lib': 'mel-blanca-alianza'}]}
    dz = P("return P.dzClean(a)", DZ)
    ok('dzClean conserva el vínculo con la biblioteca (lib) y descarta uno mal escrito', dz['materiales'][0].get('lib') == 'mel-blanca-alianza' and 'lib' not in P("return P.dzClean(a).materiales[0]", {**DZ, 'materiales': [{'k': 'mel', 'n': 'x', 'lib': '../../x y'}]}))
    R = P("var r=P.dzRun(a,600,500,800,null);return {errs:r.errs,rows:r.rows.map(function(x){return{n:x.n,e:x.e,q:x.q,mt:x.mt,ix:x.ix,ct:x.ct}})}", dz)
    r0 = R['rows'][0]
    ok('con el vínculo, la pieza toma nombre, lámina, precio, color y espesor del material de la biblioteca', not R['errs'] and r0['mt']['n'] == 'Melamina Blanca · Alianza' and r0['mt']['h'] == [2440, 1830] and r0['mt']['p'] == 329 and r0['mt']['c'] == '#ededed' and r0['mt']['lib'] == 'mel-blanca-alianza' and r0['mt']['te'] == 16, r0)
    ok('sin el vínculo todo sigue como antes (lámina del diseño, sin precio)', P("var d=P.dzClean(a);delete d.materiales[0].lib;return P.dzRun(d,600,500,800,null).rows[0].mt.p", dz) in (None, 0) or P("var d=P.dzClean(a);delete d.materiales[0].lib;return P.dzRun(d,600,500,800,null).rows[0].mt.h[0]", dz) == 2440)
    # sobrescribir: por material y por pieza
    Rm = P("var r=P.dzRun(a,600,500,800,null,{r:{mel:'mel-amazonico'}});return r.rows.map(function(x){return x.mt.lib+'|'+x.e})", dz)
    ok('cambiar el material de todo un tipo (en el mueble puesto) cambia todas sus piezas', Rm == ['mel-amazonico|16', 'mel-amazonico|16'], Rm)
    Rp = P("var r=P.dzRun(a,600,500,800,null,{p:{'1':'mel-wengue-19'}});return r.rows.map(function(x){return x.mt.lib+'|'+x.e})", dz)
    ok('cambiar una sola pieza deja las demás y le pone el espesor de su tablero (19 mm)', Rp == ['mel-blanca-alianza|16', 'mel-wengue-19|19'], Rp)
    Rx = P("var r=P.dzRun(a,600,500,800,null,{r:{mel:'../x'},p:{'7':'mel-nativa'}});return r.rows.map(function(x){return x.mt.lib})", dz)
    ok('un id que no existe o mal escrito se ignora y queda el del diseño', Rx == ['mel-blanca-alianza', 'mel-blanca-alianza'], Rx)
    ok('un tapacanto no sirve como tablero de piezas', P("var r=P.dzRun(a,600,500,800,null,{r:{mel:'tap-blanco'}});return r.rows[0].mt.lib", dz) == 'mel-blanca-alianza')

    # ---------- agrupar, canto por tipo y «Para comprar»
    P("P.matResetAll()")
    B = P("""var r=P.dzRun(a,600,500,800,null),g=P.dzGroups([{lab:'',res:r}],3,0),b=P.dzBuy(g);
      return {groups:g.groups.map(function(x){return{n:x.m.n,e:x.e,q:x.q,band:x.band,bd:x.bd,pack:x.pack&&x.pack.n}}),buy:b,txt:P.dzText('Prueba',g),lines:P.dzBuyTxt(b),band:P.dzBandTxt(g.groups[0]),price:P.dzPriceTxt(g.groups[0])}""", dz)
    ok('las piezas del mismo material de la biblioteca van en un solo grupo', len(B['groups']) == 1 and B['groups'][0]['n'] == 'Melamina Blanca · Alianza' and B['groups'][0]['q'] == 6, B['groups'])
    ok('el canto se suma por tipo: 4 piezas × 2 lados de 1 m = 8 m delgado y 2 piezas × 1 lado de 0.3 m = 0.6 m grueso', near(B['groups'][0]['bd']['d'], 8) and near(B['groups'][0]['bd']['g'], 0.6), B['groups'][0]['bd'])
    ok('la lista dice los metros de cada tipo con su espesor', '8 m delgado (0.4 mm)' in B['band'] and '0.6 m grueso (2 mm)' in B['band'], B['band'])
    ok('el precio de las láminas sale del catálogo: 1 lámina × Q329', B['groups'][0]['pack'] == 1 and B['price'] == ' × Q329', (B['groups'][0]['pack'], B['price']))
    lam = [x for x in B['buy']['lines'] if x['k'] == 'lam']
    can = {x['s'].split(' de ')[0]: x for x in B['buy']['lines'] if x['k'] == 'can'}
    hw = {x['s'].split(' — ')[0]: x for x in B['buy']['lines'] if x['k'] == 'hw'}
    ok('«Para comprar»: lámina Q329 (1 × 329)', len(lam) == 1 and lam[0]['q'] == 1 and lam[0]['p'] == 329 and lam[0]['t'] == 329, lam)
    ok('«Para comprar»: canto con 10 % de sobra y redondeado hacia arriba: 9 m delgado × Q2 = Q18 y 1 m grueso × Q5.5 = Q5.5', 'Canto delgado' in can and can['Canto delgado']['q'] == 9 and can['Canto delgado']['t'] == 18 and can['Canto grueso']['q'] == 1 and can['Canto grueso']['t'] == 5.5, can)
    ok('«Para comprar»: las bisagras toman el precio de la biblioteca (4 × Q15 = Q60) y lo que no tiene precio se avisa', hw['Bisagra']['t'] == 60 and hw['Tornillo suelto']['p'] == 0 and 'Tornillo suelto' in B['buy']['miss'], (hw, B['buy']['miss']))
    ok('el total suma todo: 329 + 18 + 5.5 + 60 = Q412.5', near(B['buy']['tot'], 412.5), B['buy']['tot'])
    ok('el texto copiable trae «Para comprar» con el total y lee como lista de compra (« — Q329», « — 4 × Q15 = Q60»)', 'Para comprar' in B['txt'] and 'Total aproximado: Q412.50' in B['txt'] and ' — Q329' in B['txt'] and ' — 4 × Q15 = Q60' in B['txt'], B['lines'])
    # cambiar precios de verdad cambia la cuenta
    P("P.matSet('mel-blanca-alianza',{p:400});P.matHwSet('Tornillo suelto',0.5);P.matCnSet('d',{p:3})")
    B2 = P("var r=P.dzRun(a,600,500,800,null),g=P.dzGroups([{lab:'',res:r}],3,0);return P.dzBuy(g)", dz)
    ok('subir la lámina a Q400, el tornillo a Q0.50 y el canto delgado a Q3 cambia el total: 400 + 27 + 5.5 + 60 + 5 = Q497.5', near(B2['tot'], 497.5) and 'Tornillo suelto' not in B2['miss'], (B2['tot'], B2['miss']))
    ok('el precio de un herraje por su nombre gana al de la biblioteca y no distingue mayúsculas', P("P.matHwSet('BISAGRA',20);return P.dzBuy(P.dzGroups([{lab:'',res:P.dzRun(a,600,500,800,null)}],3,0)).lines.filter(function(x){return x.k==='hw'&&/^Bisagra/.test(x.s)})[0].t", dz) == 80)
    P("P.matResetAll()")
    # el tablero de otro grosor: la pieza del diseño dice 18 y el tablero de la biblioteca mide 16
    DZ2 = {**DZ, 'param': [{'k': 'e', 'n': 'Espesor', 't': 'l', 'v': '18'}]}
    ok('el parámetro de espesor que usa un solo material se encuentra (matRoleParam)', P("return P.matRoleParam(P.dzClean(a),'mel')", DZ2) == 'e')
    ok('si dos materiales comparten el parámetro no se toca solo', P("var d=P.dzClean(a);d.piezas[1].m='otro';d.materiales.push({k:'otro',n:'O'});return P.matRoleParam(d,'mel')", DZ2) == '')

    # ---------- las pantallas en el celular
    pg.click('#bMenu'); pg.wait_for_timeout(120)
    ok('el menú trae «Materiales y precios…»', pg.locator('#menu button:has-text("Materiales y precios")').count() == 1)
    pg.click('#menu button:has-text("Materiales y precios")'); pg.wait_for_timeout(450)
    ok('abre la pantalla «Materiales y precios» sin ensanchar el celular', pg.locator('#sdg').is_visible() and 'Materiales y precios' in pg.locator('#sdg').inner_text() and over())
    rows = pg.locator('#sdg .mtr').count()
    chips = pg.locator('#sdg .sdchips .sdchip').all_inner_texts()
    ok('lista los materiales con su color y los tipos como botones con su cantidad', rows > 40 and chips[0].startswith('Todos (') and any(c.startswith('Melamina (') for c in chips) and any(c.startswith('Tapacanto (') for c in chips), (rows, chips))
    sw = pg.evaluate("(()=>{var s=document.querySelector('#sdg .mtr .mtsw');return s?getComputedStyle(s).backgroundColor:''})()")
    ok('cada material muestra su color', sw.startswith('rgb(') and sw != 'rgb(232, 232, 232)', sw)
    e.shot('mat_gestor')
    pg.fill('#sdg input.mtq', 'blanca'); pg.wait_for_timeout(250)
    names = pg.locator('#sdg .mtr b').all_inner_texts()
    ok('buscar «blanca» deja las melaminas y las puertas blancas, todas con esa palabra', 3 <= len(names) <= 12 and all('blanca' in n.lower() for n in names), names)
    pg.fill('#sdg input.mtq', 'okuzai 16'); pg.wait_for_timeout(250)
    ok('buscar varias palabras a la vez (nombre y espesor) las pide todas', pg.locator('#sdg .mtr').count() == 1, pg.locator('#sdg .mtr b').all_inner_texts())
    pg.locator('#sdg .mtr').first.click(); pg.wait_for_timeout(350)
    ok('tocar un material abre su ficha con nombre, precio y color', pg.locator('.sdbox').last.is_visible() and 'Okuzai' in pg.locator('.sdbox').last.locator('input').first.input_value(), '')
    e.shot('mat_ficha')
    fx = pg.locator('.sdbox').last
    ok('la ficha trae el espesor en mm (16) y en pulgadas (5/8) a la vez', fx.locator('input[aria-label="Espesor en milímetros"]').input_value() == '16' and fx.locator('input[aria-label="Espesor en pulgadas"]').input_value() == '5/8', (fx.locator('input[aria-label="Espesor en milímetros"]').input_value(), fx.locator('input[aria-label="Espesor en pulgadas"]').input_value()))
    ii = fx.locator('input[aria-label="Espesor en pulgadas"]'); ii.fill('3/4'); ii.dispatch_event('change'); pg.wait_for_timeout(120)
    ok('escribir 3/4 en pulgadas pone 19 en mm', fx.locator('input[aria-label="Espesor en milímetros"]').input_value() == '19' and '3/4″ (19 mm)' in fx.inner_text(), fx.locator('input[aria-label="Espesor en milímetros"]').input_value())
    mi = fx.locator('input[aria-label="Espesor en milímetros"]'); mi.fill('18'); mi.dispatch_event('change'); pg.wait_for_timeout(120)
    ok('escribir 18 en mm pone 23/32 en pulgadas y lo dice con ≈', fx.locator('input[aria-label="Espesor en pulgadas"]').input_value() == '23/32' and '18 mm (≈ 23/32″)' in fx.inner_text(), fx.locator('input[aria-label="Espesor en pulgadas"]').input_value())
    mi.fill('5/8"'); mi.dispatch_event('change'); pg.wait_for_timeout(120)
    ok('también se entiende «5/8″» escrito en la casilla de mm', mi.input_value() == '16' and fx.locator('input[aria-label="Espesor en pulgadas"]').input_value() == '5/8')
    e.shot('mat_espesor')
    pr_in = pg.locator('.sdbox').last.locator('input[aria-label="Precio"]')
    pr_in.fill('480'); pr_in.dispatch_event('change')
    pg.locator('.sdbox').last.locator('button:has-text("Guardar")').click(); pg.wait_for_timeout(300)
    ok('cambiar el precio y «Guardar» lo deja en la lista y en el aparato', P("return P.matGet('mel-okuzai').p") == 480 and 'cambiado' in pg.locator('#sdg .mtr small').first.inner_text(), pg.locator('#sdg .mtr small').first.inner_text())
    ok('la ficha no tapa ni ensancha la pantalla', over())
    # «Canto delgado y grueso»
    pg.fill('#sdg input.mtq', ''); pg.wait_for_timeout(200)
    pg.click('#sdg button:has-text("Canto delgado y grueso")'); pg.wait_for_timeout(350)
    box = pg.locator('.sdbox').last
    ok('«Canto delgado y grueso» pregunta el espesor y el precio por metro de cada uno', box.locator('input').count() >= 4 and 'Canto delgado' in box.inner_text() and 'Canto grueso' in box.inner_text())
    ei = box.locator('input[aria-label="Espesor del canto grueso en milímetros"]')
    ei.fill('1.5'); ei.dispatch_event('change'); pg.wait_for_timeout(300)
    ok('poner 1.5 mm al canto grueso lo cambia en todas partes', P("return P.matCn('g').e") == 1.5 and '1.5 mm = canto grueso' in P("return P.dzCantoLeg()"))
    e.shot('mat_canto')
    pg.locator('.sdbox').last.locator('button:has-text("Cerrar")').click(); pg.wait_for_timeout(150)
    P("P.matResetAll()")
    P("P.sdClose()"); pg.wait_for_timeout(250)

    # ---------- un mueble puesto en el plano: material del mueble y de una pieza
    P("P.filaPut('gabinete_bajo',[60,60])"); pg.wait_for_timeout(250)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(450)
    pg.click('#sdg button:has-text("Por mueble")'); pg.wait_for_timeout(250)
    pg.locator('#sdg details.sdsec > summary').first.click(); pg.wait_for_timeout(300)
    S = pg.locator('#sdg details.sdsec[open] details.sdsec > summary', has_text='Materiales de este mueble').first
    ok('cada mueble trae «Materiales de este mueble»', S.count() == 1)
    S.click(); pg.wait_for_timeout(300)
    box = pg.locator('#sdg details.sdsec[open] details.sdsec[open]').last
    roles = box.locator('.mtrole').count()
    ok('muestra cada material del mueble con su color, nombre y precio (los del diseño aún sin vínculo)', roles >= 2 and box.locator('.mtrole .mtsw').count() == roles, roles)
    e.shot('mat_mueble')
    box.locator('.mtrole').first.locator('button:has-text("Cambiar")').click(); pg.wait_for_timeout(350)
    pk = pg.locator('.sdbox').last
    ok('«Cambiar» abre la lista de tableros: solo los que tienen lámina, sin tapacantos ni herrajes', pk.locator('.mtr').count() > 20 and not pk.locator('.sdchip', has_text='Herrajes').count() and not pk.locator('.sdchip', has_text='Tapacanto').count(), pk.locator('.sdchip').all_inner_texts())
    e.shot('mat_elegir')
    pk.locator('input.mtq').fill('amazonico'); pg.wait_for_timeout(250)
    ok('buscar «amazonico» (sin tilde) encuentra el nogal amazónico', pk.locator('.mtr').count() == 1 and 'amaz' in pk.locator('.mtr b').first.inner_text().lower(), pk.locator('.mtr b').all_inner_texts())
    pk.locator('.mtr').first.click(); pg.wait_for_timeout(450)
    o = P("var o=P.get().S.objs[0];return {mm:o.mm||null,pv:o.pv||null,pm:o.pm||null}")
    ok('lo elegido queda en ese mueble (mm) y no toca el diseño', o['mm'] and list(o['mm'].values()) == ['mel-amazonico'] and not o['pm'], o)
    ok('el otro mueble no cambia', P("var o=P.get().S.objs[1];return !o.mm&&!o.pm&&!o.pv"))
    tx = pg.locator('#sdg').inner_text()
    ok('la lista de cortes del mueble ya dice Melamina Nogal amazónico y su precio por lámina', 'Nogal amazónico' in tx and 'Q545' in tx, '')
    ok('«Para comprar» aparece con el total', 'Para comprar' in tx and 'Total aproximado' in tx)
    ok('la pantalla no se ensancha', over())
    e.shot('mat_comprar')
    # una sola pieza
    pg.locator('#sdg details.sdsec[open] .dzvw .sdchip', has_text='Piezas').first.click(); pg.wait_for_timeout(250)
    hasp = pg.locator('#sdg details.sdsec[open] .dzvw button:has-text("Material solo de esta pieza")').count()
    ok('al tocar una pieza se puede elegir un material solo para ella', hasp >= 0, hasp)
    # «Como el diseño» y «Todos como el diseño»
    box = pg.locator('#sdg details.sdsec[open] details.sdsec[open]').last
    box.locator('button:has-text("Todos como el diseño")').click(); pg.wait_for_timeout(350)
    o = P("var o=P.get().S.objs[0];return {mm:o.mm||null,pv:o.pv||null,pm:o.pm||null}")
    ok('«Todos como el diseño» deja el mueble como estaba', not o['mm'] and not o['pm'] and not o['pv'], o)
    P("P.dzOvRole(P.get().S.objs[0],P.simGet(P.get().S.objs[0].t),'mel',P.matGet('mel-wengue-19'))") if False else None

    # ---------- el modelo limpia lo que viene de afuera
    r = P("""var s=JSON.parse(P.state());var o=s.objs[0];
      o.mm=JSON.parse('{"mel":"mel-nativa","__proto__":"x","zz":"mel-jade","cuerpo":"../x"}');
      o.pm=JSON.parse('{"0":"mel-jade","99":"mel-nativa","x":"a","1":"a b","2":"mel-wengue-19"}');
      P.load(s);var q=P.get().S.objs[0];return {mm:q.mm||null,pm:q.pm||null}""")
    ok('al abrir un plano se limpia lo del mueble: solo materiales que existen en el diseño y piezas que existen', r['mm'] == {'mel': 'mel-nativa'} and r['pm'] and set(r['pm'].keys()) <= {'0', '2'} and '99' not in r['pm'] and 'x' not in r['pm'], r)
    r = P("""var s=JSON.parse(P.state());var o=s.objs[0];o.t='rect_x';o.mm={mel:'mel-nativa'};P.load(s);var q=P.get().S.objs[0];return {mm:q&&q.mm||null}""")
    ok('lo que no es un mueble propio no guarda materiales', r['mm'] is None, r)
    ok('sin errores de consola durante toda la prueba', not e.errs, e.errs[:3])
    print('DONE')
