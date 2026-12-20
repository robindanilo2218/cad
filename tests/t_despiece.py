import sys, json, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.011): return a is not None and abs(a - b) <= t

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    calc = lambda t, env=None: pg.evaluate("([t,e])=>window.__plano.dzCalc(t,e||{})", [t, env or {}])
    val = lambda t, env=None: (calc(t, env) or {}).get('v')
    err = lambda t, env=None: (calc(t, env) or {}).get('err')

    # ---------- el motor de fórmulas
    ok('2+3*4 = 14 (la multiplicación va primero)', val('2+3*4') == 14)
    ok('(2+3)*4 = 20', val('(2+3)*4') == 20)
    ok('-5+8 = 3 y 10/4 = 2.5', val('-5+8') == 3 and val('10/4') == 2.5)
    ok('min, max, round, floor, ceil, abs', val('min(3,5)') == 3 and val('max(3,5)') == 5 and val('round(2.6)') == 3 and val('floor(2.6)') == 2 and val('ceil(2.1)') == 3 and val('abs(-3)') == 3)
    ok('si(cond, sí, no) y las comparaciones', val('si(1>0,10,20)') == 10 and val('si(2<=1,10,20)') == 20 and val('si(3==3,1,0)') == 1 and val('si(3!=3,1,0)') == 0)
    ok('con las medidas del mueble: an/2 y al-z', val('an/2', {'an': 1200}) == 600 and val('al-z', {'al': 860, 'z': 100}) == 760)
    ok('unidades: 18mm, 1.8cm y 0.018m dan 18', val('18mm') == 18 and val('1.8cm') == 18 and abs(val('0.018m') - 18) < 1e-9)
    ok('pulgadas: 3/4" = 19.05, 1 1/2" = 38.1, 2\' = 609.6, 2\' 6" = 762', near(val('3/4"'), 19.05) and near(val('1 1/2"'), 38.1) and near(val('2\''), 609.6) and near(val('2\' 6"'), 762))
    ok('también con la palabra: 2 pulg, 1 pie', near(val('2 pulg'), 50.8) and near(val('1 pie'), 304.8))
    ok('se pueden mezclar: 1 1/2" + 3mm', near(val('1 1/2" + 3mm'), 41.1))
    ok('dividir entre cero avisa', 'cero' in (err('5/0') or ''), err('5/0'))
    ok('una letra que no existe avisa con su nombre', 'xx' in (err('xx+1') or ''), err('xx+1'))
    ok('vacía avisa', err('') is not None and err('   ') is not None)
    ok('paréntesis sin cerrar avisa', err('(2+3') is not None and err('min(2,3') is not None)
    ok('le falta un signo: «2 3»', err('2 3') is not None)
    ok('coma de decimales avisa', err('2,5') is not None or val('2,5') is None)
    ok('una función desconocida avisa', 'sqrt' in (err('sqrt(4)') or ''), err('sqrt(4)'))
    ok('no revienta con basura', all(calc(t) is not None for t in ['))', '+', '*3', '1+', 'a b c', '"""', "''", 'si(1)', 'min()', '9'*400]))
    ok('ni con ataques tipo código', err('constructor') is not None and err('__proto__') is not None and err('toString') is not None, [err('constructor'), err('__proto__')])

    # ---------- limpiar un despiece que viene de afuera
    dirty = {'param': [{'k': 'E', 'n': 'Espesor', 't': 'l', 'v': 18}, {'k': 'an', 'v': 1}, {'k': 'e', 'v': 5}, {'k': 'e2', 'v': '<script>'}, 'x', None, {'k': '1abc'}],
             'piezas': [{'n': 'Lateral', 'q': 2, 'l': 'al', 'a': 'fo', 'e': 'e', 'm': 'MEL', 'cl': 9, 'ca': -3}, {'n': 'Sin medidas'}, 'x', {'n': 'Otra', 'largo': 100, 'ancho': 50}],
             'herrajes': [{'n': 'Bisagra', 'q': 4}, {'q': 3}, 5], 'materiales': [{'k': 'MEL', 'n': 'Melamina', 'h': [1220, 2440], 'v': 1}, {'k': 'Mal Clave', 'n': 'x'}, {'k': 'mel', 'n': 'duplicada'}]}
    dz = pg.evaluate("(d)=>window.__plano.dzClean(d)", dirty)
    ok('dzClean: claves en minúscula, reservadas y repetidas fuera', dz and [x['k'] for x in dz['param']] == ['e', 'e2'] and dz['param'][0]['v'] == '18', dz and dz['param'])
    ok('dzClean: cantos de 0 a 2, material en minúscula', dz['piezas'][0]['cl'] == 2 and dz['piezas'][0]['ca'] == 0 and dz['piezas'][0]['m'] == 'mel', dz['piezas'][0])
    ok('dzClean: acepta los nombres en español (largo, ancho) y tira lo que no tiene medidas', len(dz['piezas']) == 2 and dz['piezas'][1]['l'] == '100' and dz['piezas'][1]['a'] == '50', dz['piezas'])
    ok('dzClean: herraje sin nombre se cae', len(dz['herrajes']) == 1 and dz['herrajes'][0]['n'] == 'Bisagra')
    ok('dzClean: la lámina se ordena (largo mayor primero) y la veta se queda', dz['materiales'][0]['h'] == [2440, 1220] and dz['materiales'][0].get('v') == 1 and len(dz['materiales']) == 1, dz['materiales'])
    ok('dzClean: sin piezas ni herrajes devuelve nada', pg.evaluate("window.__plano.dzClean({piezas:[],herrajes:[]})") is None and pg.evaluate("window.__plano.dzClean(null)") is None and pg.evaluate("window.__plano.dzClean([1,2])") is None)
    big = pg.evaluate("window.__plano.dzClean({piezas:Array.from({length:500},(_, i)=>({n:'p'+i,l:'1',a:'1'}))})")
    ok('dzClean: no acepta más de 80 piezas', len(big['piezas']) == 80, len(big['piezas']))

    # ---------- las plantillas: todas calculan sin errores y las cuentas cuadran
    ids = pg.evaluate("window.__plano.simTpl()")
    ok('las 15 plantillas de siempre siguen (y ahora hay más)', ids[:15] == ['gabinete_bajo', 'gabinete_aereo', 'gabinete_alto', 'gabinete_fregadero', 'gabinete_cajones', 'torre_horno', 'ropero', 'cajonera', 'librero', 'mesa', 'mesa_noche', 'escritorio', 'mueble_tv', 'mueble_bano', 'tablero'] and len(ids) >= 15, ids[:16])
    R = {}
    for i in ids:
        R[i] = pg.evaluate("""(i)=>{var d=window.__plano.simTemplate(i);var r=window.__plano.dzRun(d.despiece,d.ancho*1000,d.fondo*1000,(d.alto||0)*1000,null);
          return {errs:r.errs,rows:r.rows.map(function(x){return {q:x.q,n:x.n,l:x.l,a:x.a,e:x.e,m:x.m,cl:x.cl,ca:x.ca}}),hw:r.hw.map(function(x){return {q:x.q,n:x.n}}),pars:r.pars.map(function(x){return {k:x.k,v:x.v}})}}""", i)
    ok('ninguna plantilla da errores de fórmula', all(not R[i]['errs'] for i in ids), {i: R[i]['errs'] for i in ids if R[i]['errs']})
    ok('todas las piezas tienen medidas positivas y cantidad entera', all(r['l'] > 0 and r['a'] > 0 and r['q'] >= 1 and r['q'] == int(r['q']) for i in ids for r in R[i]['rows']))
    B = R['gabinete_bajo']
    ok('gabinete bajo 60×58×86: lateral 760 × 577 (alto − zócalo, fondo − trasera de 3)', any(r['n'] == 'Lateral' and r['q'] == 2 and r['l'] == 760 and r['a'] == 577 for r in B['rows']), B['rows'][:2])
    ok('la base va entre los laterales: 600 − 2×18 = 564', any(r['n'] == 'Base' and r['l'] == 564 for r in B['rows']))
    ok('la trasera es de 3 mm en MDF', any(r['n'] == 'Fondo' and r['e'] == 3 and r['m'] == 'mdf' for r in B['rows']))
    ok('la puerta lleva los cuatro cantos y mide (600 − 2×3)', any(r['n'] == 'Puerta' and r['cl'] == 2 and r['ca'] == 2 and r['a'] == 594 for r in B['rows']))
    hw = lambda i, n: next((x['q'] for x in R[i]['hw'] if x['n'] == n), None)
    ok('bisagras por altura de puerta: 757 mm → 2 por puerta', hw('gabinete_bajo', 'Bisagras') == 2)
    ok('puerta de 1997 mm → 4 por puerta (2 puertas = 8)', hw('gabinete_alto', 'Bisagras') == 8)
    ok('puerta de 2197 mm → 5 por puerta (3 puertas = 15)', hw('ropero', 'Bisagras') == 15)
    ok('aéreo de 700 mm → 2 bisagras', hw('gabinete_aereo', 'Bisagras') == 2)
    ok('el librero no lleva bisagras ni puertas', hw('librero', 'Bisagras') is None and not any(r['n'] == 'Puerta' for r in R['librero']['rows']))

    # ---------- cambiar el tamaño recalcula (y los parámetros por pieza)
    r2 = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo');return window.__plano.dzRun(d.despiece,900,580,860,null)}""")
    ok('con 90 cm de ancho pone 2 puertas de (900 − 3×3)/2 = 445.5', [x['q'] for x in r2['rows'] if x['n'] == 'Puerta'] == [2] and [x['a'] for x in r2['rows'] if x['n'] == 'Puerta'] == [445.5], [x for x in r2['rows'] if x['n'] == 'Puerta'])
    r3 = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo');return window.__plano.dzRun(d.despiece,600,580,860,{e:'15',nr:'3'})}""")
    ok('cambiando el espesor a 15 y las repisas a 3 en esa pieza', any(x['n'] == 'Lateral' and x['e'] == 15 for x in r3['rows']) and next(x['q'] for x in r3['rows'] if x['n'] == 'Repisa') == 3, [x for x in r3['rows'] if x['n'] in ('Repisa',)])
    r4 = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo');d.despiece.piezas[0].l='al-zzz';return window.__plano.dzRun(d.despiece,600,580,860,null)}""")
    ok('una fórmula mala no tumba la lista: avisa cuál pieza', r4['errs'] and 'Lateral' in r4['errs'][0] and len(r4['rows']) >= 5, r4['errs'])

    # ---------- juntar piezas, canto y láminas
    G = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo'),r=window.__plano.dzRun(d.despiece,600,580,860,null);
        var g=window.__plano.dzGroups([{lab:'Bajo 1',res:r},{lab:'Bajo 2',res:r}],3,10);
        return {groups:g.groups.map(function(x){return {n:x.m.n,e:x.e,q:x.q,area:x.area,band:x.band,rows:x.rows.length,pack:x.pack?{n:x.pack.n,over:x.pack.over,L:x.pack.L,W:x.pack.W,use:x.pack.use}:null,trim:x.trim}}),hw:g.hw}}""")
    mel = next(x for x in G['groups'] if x['n'] == 'Melamina')
    ok('dos gabinetes iguales suman las piezas (cantidades × 2)', mel['q'] == 2 * (2 + 1 + 1 + 1 + 1 + 1 + 1), mel)
    ok('se separan por material y espesor (melamina 18 y MDF 3)', len(G['groups']) == 2 and {x['e'] for x in G['groups']} == {18, 3}, [(x['n'], x['e']) for x in G['groups']])
    ok('la lámina se refila: 2440 × 1220 rinde 2430 × 1210', mel['pack']['L'] == 2430 and mel['pack']['W'] == 1210 and mel['trim'] == 10, mel['pack'])
    ok('los metros de canto se suman', mel['band'] > 5, mel['band'])
    ok('los herrajes de los dos se suman (4 bisagras)', next(x['q'] for x in G['hw'] if x['n'] == 'Bisagras') == 4)
    G0 = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo'),r=window.__plano.dzRun(d.despiece,600,580,860,null);var g=window.__plano.dzGroups([{lab:'',res:r}],3,0);return g.groups.map(function(x){return x.pack&&[x.pack.L,x.pack.W]})}""")
    ok('con refilado 0 la lámina rinde completa', G0[0] == [2440, 1220], G0)

    # ---------- el acomodo en láminas
    pk = lambda rows, L, W, k, g: pg.evaluate("([r,L,W,k,g])=>{var p=window.__plano.dzPack(r,L,W,k,g);return {n:p.n,over:p.over,use:p.use,pcs:p.sheets.map(function(s){return s.pcs.length})}}", [rows, L, W, k, g])
    P = lambda n, q, l, a: {'n': n, 'q': q, 'l': l, 'a': a}
    ok('una pieza del tamaño de la lámina refilada cabe en 1', pk([P('A', 1, 2430, 1210)], 2430, 1210, 3, False)['n'] == 1)
    ok('una pieza más grande que la lámina no cabe y se avisa', pk([P('A', 1, 2440, 1220)], 2430, 1210, 3, False)['over'] == ['A (2440 × 1220)'], pk([P('A', 1, 2440, 1220)], 2430, 1210, 3, False))
    ok('4 piezas de 1215 × 605 caben en 1 lámina sin sierra', pk([P('A', 4, 1215, 605)], 2430, 1210, 0, False)['n'] == 1)
    ok('con 3 mm de sierra ya no caben en 1 (el corte se come el borde)', pk([P('A', 4, 1215, 605)], 2430, 1210, 3, False)['n'] >= 2)
    ok('sin veta una pieza de 1100 × 2300 se gira y cabe en 1 lámina', (lambda r: r['n'] == 1 and not r['over'])(pk([P('A', 1, 1100, 2300)], 2430, 1210, 3, False)))
    ok('con veta la misma pieza no se gira y se avisa que no cabe', pk([P('A', 1, 1100, 2300)], 2430, 1210, 3, True)['over'] == ['A (1100 × 2300)'])
    ok('sin veta se prueban las dos posiciones: 3 piezas de 800 × 1000 caben en 1 lámina', pk([P('A', 3, 800, 1000)], 2430, 1210, 3, False)['n'] == 1)
    ok('el aprovechamiento sale entre 0 y 1', 0 < pk([P('A', 3, 700, 500)], 2430, 1210, 3, False)['use'] <= 1)
    ok('100 piezas iguales de 300 × 300 se acomodan sin tardar', pk([P('A', 100, 300, 300)], 2430, 1210, 3, False)['n'] >= 3)

    # ---------- las listas para mandar a cortar
    T = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo'),r=window.__plano.dzRun(d.despiece,600,580,860,null);
        var g=window.__plano.dzGroups([{lab:'Bajo',res:r}],3,10);
        return {text:window.__plano.dzText('Cocina',g),csv:window.__plano.dzCsv(g)}}""")
    ok('el texto dice la lámina refilada y si se puede girar', 'lámina 2440 × 1220 mm (refilada 2430 × 1210)' in T['text'] and 'se puede girar' in T['text'], T['text'][:260])
    ok('el texto lleva los herrajes', 'Bisagras' in T['text'] and 'Herrajes' in T['text'])
    ok('el CSV arranca con la marca de Excel y tiene la columna Girar', T['csv'][0] == '﻿' and 'Girar' in T['csv'].split('\r\n')[0], repr(T['csv'][:60]))
    ok('el CSV lleva una fila por pieza (8) y separa con ;', sum(1 for l in T['csv'].split('\r\n')[1:] if l.count(';') >= 9 and 'Lateral' in l or 'Puerta' in l or 'Base' in l or 'Repisa' in l) >= 4 and T['csv'].count('Melamina') >= 5)
    # veta
    Tv = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo');d.despiece.materiales[0].v=1;var r=window.__plano.dzRun(d.despiece,600,580,860,null);
        var g=window.__plano.dzGroups([{lab:'',res:r}],3,10);return {text:window.__plano.dzText('',g),csv:window.__plano.dzCsv(g)}}""")
    ok('con veta el texto dice que no se gira y el CSV pone No', 'no se gira' in Tv['text'] and ';No;' in Tv['csv'], Tv['text'][:200])

    # ---------- unidades de las listas
    pg.evaluate("window.__plano.dzUnitSet('mm')")
    ok('en mm: 760 se escribe 760', pg.evaluate("window.__plano.dzFmt(760)") == '760')
    pg.evaluate("window.__plano.dzUnitSet('cm')")
    ok('en cm: 760 mm = 76', pg.evaluate("window.__plano.dzFmt(760)") == '76')
    pg.evaluate("window.__plano.dzUnitSet('in')")
    f = pg.evaluate("window.__plano.dzFmt(760)")
    ok('en pulgadas: 760 mm = 29 15/16"', '29' in f and '15/16' in f, f)
    ok('dzParse entiende cm, pulgadas y fracciones', pg.evaluate("window.__plano.dzParse('3/4')") is not None)
    pg.evaluate("window.__plano.dzUnitSet('cm')")
    ok('dzParse en cm: 76 → 760 mm; 2" → 50.8; 1 1/2 → 15', near(pg.evaluate("window.__plano.dzParse('76')"), 760) and near(pg.evaluate("window.__plano.dzParse('2\"')"), 50.8) and near(pg.evaluate("window.__plano.dzParse('1 1/2')"), 15))
    ok('dzParse rechaza lo que no es medida', pg.evaluate("window.__plano.dzParse('hola')") is None and pg.evaluate("window.__plano.dzParse('')") is None)
    pg.evaluate("window.__plano.dzKerfSet(4)"); pg.evaluate("window.__plano.dzTrimSet(8)")
    ok('la sierra y el refilado se guardan', pg.evaluate("window.__plano.dzKerf()") == 4 and pg.evaluate("window.__plano.dzTrim()") == 8)
    pg.reload(); pg.wait_for_timeout(700)
    ok('y siguen al recargar', pg.evaluate("window.__plano.dzKerf()") == 4 and pg.evaluate("window.__plano.dzTrim()") == 8)
    pg.evaluate("window.__plano.dzKerfSet(99)"); pg.evaluate("window.__plano.dzTrimSet(-5)")
    ok('con límites (sierra máx 10, refilado mín 0)', pg.evaluate("window.__plano.dzKerf()") == 10 and pg.evaluate("window.__plano.dzTrim()") == 0)
    pg.evaluate("window.__plano.dzKerfSet(3)"); pg.evaluate("window.__plano.dzTrimSet(10)")

    # ---------- canto por lado (L1 L2 A1 A2), grueso o delgado, y bisagras por pieza
    X = pg.evaluate("""()=>{var d=window.__plano.simTemplate('gabinete_bajo'),r=window.__plano.dzRun(d.despiece,600,580,860,null);
        var g=window.__plano.dzGroups([{lab:'Bajo',res:r}],3,10);
        return {rows:r.rows.map(function(x){return {n:x.n,cl:x.cl,ca:x.ca,ct:x.ct,bs:x.bs,c:window.__plano.dzCanto(x),b:window.__plano.dzBis(x)}}),
                text:window.__plano.dzText('Cocina',g),csv:window.__plano.dzCsv(g)}}""")
    xr = {r['n']: r for r in X['rows']}
    ok('el lateral lleva canto delgado solo en un lado largo: «L1 0.4» (el espesor del delgado)', xr['Lateral']['c'] == 'L1 0.4', xr['Lateral'])
    ok('la puerta lleva los cuatro lados en canto grueso: «L1 L2 A1 A2 2» (el espesor del grueso)', xr['Puerta']['c'] == 'L1 L2 A1 A2 2' and xr['Puerta']['ct'] == 'g', xr['Puerta'])
    ok('la trasera y el travesaño de atrás no llevan canto', xr['Travesaño de atrás']['c'] == '' and xr['Fondo']['c'] == '')
    ok('la puerta de 757 mm lleva 2 bisagras en el lado de 757', xr['Puerta']['bs'] == 2 and xr['Puerta']['b'].startswith('2 en el lado de'), xr['Puerta']['b'])
    ok('solo la puerta se abisagra', [n for n, r in xr.items() if r['bs'] > 0] == ['Puerta'])
    ok('el texto dice los lados del canto y dónde van las bisagras', 'canto L1 L2 A1 A2 2' in X['text'] and 'bisagras: 2 en el lado de' in X['text'] and '0.4 mm = canto delgado, 2 mm = canto grueso' in X['text'], X['text'][:400])
    hd = X['csv'].split('\r\n')[0].lstrip('\ufeff')
    ok('el CSV trae las columnas Canto L1 L2 A1 A2 y Abisagrado lado y cantidad', hd.split(';')[7:13] == ['Canto L1 (mm)', 'Canto L2 (mm)', 'Canto A1 (mm)', 'Canto A2 (mm)', 'Abisagrado lado (mm)', 'Abisagrado cantidad'], hd)
    pu = next(l for l in X['csv'].split('\r\n') if ';Puerta;' in l).split(';')
    ok('la fila de la puerta del CSV: 2 2 2 2 (mm del grueso), lado 757 y 2 bisagras', pu[7:13] == ['2', '2', '2', '2', '757', '2'], pu)
    la = next(l for l in X['csv'].split('\r\n') if ';Lateral;' in l).split(';')
    ok('la fila del lateral del CSV: 0.4 en L1 y nada más', la[7:13] == ['0.4', '', '', '', '', ''], la)
    # el mismo nombre con distinto canto o bisagras NO se junta en una sola fila
    M = pg.evaluate("""()=>{var a={piezas:[{n:'P',q:1,l:'100',a:'50',e:'18',m:'m',cl:1,ca:0},{n:'P',q:1,l:'100',a:'50',e:'18',m:'m',cl:2,ca:0},{n:'P',q:1,l:'100',a:'50',e:'18',m:'m',cl:2,ca:0,bs:'2'}],materiales:[{k:'m',n:'M',h:[2440,1220]}]};
        var r=window.__plano.dzRun(a,100,100,100,null);var g=window.__plano.dzGroups([{lab:'',res:r}],3,10);return g.groups[0].rows.map(function(x){return [x.q,x.cl,x.bs]})}""")
    ok('piezas iguales con distinto canto o bisagras quedan en filas separadas', len(M) == 3, M)
    ok('y las iguales del todo se suman', pg.evaluate("""()=>{var a={piezas:[{n:'P',q:1,l:'100',a:'50',cl:1},{n:'P',q:2,l:'100',a:'50',cl:1}]};var r=window.__plano.dzRun(a,100,100,100,null);var g=window.__plano.dzGroups([{lab:'',res:r}],3,10);return g.groups[0].rows.map(function(x){return x.q})}""") == [3])
    # el canto grueso y las bisagras pasan por la limpieza de lo que viene de afuera
    C = pg.evaluate("""()=>window.__plano.dzClean({piezas:[{n:'A',l:'10',a:'10',ct:'GRUESO',bs:'2'},{n:'B',l:'10',a:'10',ct:'x'},{n:'C',l:'10',a:'10',bs:'0'},{n:'D',l:'10',a:'10',bisagras:'<b>'}]}).piezas.map(function(x){return [x.n,x.ct||'',x.bs||'']})""")
    ok('dzClean: «grueso» → g, lo raro se ignora, bisagras 0 no se guardan', C[0] == ['A', 'g', '2'] and C[1] == ['B', '', ''] and C[2] == ['C', '', ''], C)

    # ---------- la guía de estándares
    gd = pg.evaluate("window.__plano.guia()")
    ok('la guía tiene sus 7 secciones', len(gd) == 7 and all(s['t'] and len(s['l']) >= 4 for s in gd), [s['t'] for s in gd])
    txt = json.dumps(gd, ensure_ascii=False)
    ok('la guía menciona láminas, refilado, sierra, cantos, bisagras y sistema 32', all(k in txt for k in ('2440 × 1220', 'Refilado', 'Sierra', 'Cantos', 'Bisagras', 'Sistema 32')), '')
    ok('las bisagras de la guía coinciden con las de las plantillas (900→2, 1600→3, 2000→4, 2400→5)', all(k in txt for k in ('hasta 900 mm, 2', 'hasta 1600, 3', 'hasta 2000, 4', 'hasta 2400, 5')))
    ai = pg.evaluate("window.__plano.simAi()")
    ok('el texto para la IA trae el mismo estándar (trasera de 3, bisagras por altura)', 'ef = 3' in ai and 'si(hp<=900,2' in ai and '2440,1220' in ai, ai[-200:])
    ok('y sigue trayendo el formato JSON y un ejemplo', '"formato"' in ai or 'simbolo-plano' in ai, '')

    # ---------- abrir la guía en pantalla
    pg.evaluate("window.__plano.sdOpen()"); pg.wait_for_timeout(250)
    pg.click('#sdg button:has-text("Guía de estándares")'); pg.wait_for_timeout(250)
    t = pg.inner_text('#sdg .sdsh')
    ok('«Guía de estándares» abre una hoja con las secciones', 'Guía de estándares de muebles' in t and 'Cómo se lee un despiece' in t and 'Medidas típicas' in t, t[:160])
    ok('la primera sección sale abierta y las otras plegadas', pg.locator('#sdg .sdsh details[open]').count() == 1 and pg.locator('#sdg .sdsh details').count() == 7)
    pg.click('#sdg .sdsh summary:has-text("Medidas típicas")'); pg.wait_for_timeout(120)
    ok('se abre una sección al tocarla', 'Mueble bajo de cocina' in pg.inner_text('#sdg .sdsh') and pg.locator('#sdg .sdsh details[open]').count() == 2)
    e.shot('dz_guia')
    pg.click('#sdg .sdsh button:has-text("Cerrar")'); pg.wait_for_timeout(120)
    ok('Cerrar la quita', pg.locator('#sdg .sdsh').count() == 0)
    ok('sin errores en todo el recorrido', not e.errs, e.errs[:4])
    e.close()
