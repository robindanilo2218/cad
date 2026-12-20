import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def num(v): return float(v) if isinstance(v, (int, float)) else float(str(v))
def near(a, b, t=0.6): return a is not None and abs(num(a) - b) <= t

# Los once módulos de la tanda «lo que faltaba»: nicho de lavavajillas, cubierta, aéreo esquinero en L, rincón ciego, closet combinado, pantalonero,
# cama con cajones, litera, cuna, panel de TV y perchero. Cada uno con medidas de taller, sin texto ni fórmula cortados, con sus bisagras y a la vista en el panel de vistas.
NUEVOS = ['nicho_lavavajillas', 'cubierta_cocina', 'aereo_esquinero_l', 'bajo_rincon_ciego', 'closet_combinado', 'closet_pantalonero', 'cama_cajones', 'litera', 'cuna', 'panel_tv', 'perchero_pared']
CAT = {'nicho_lavavajillas': 'Cocina', 'cubierta_cocina': 'Cocina', 'aereo_esquinero_l': 'Cocina', 'bajo_rincon_ciego': 'Cocina', 'closet_combinado': 'Closet', 'closet_pantalonero': 'Closet',
       'cama_cajones': 'Dormitorio', 'litera': 'Dormitorio', 'cuna': 'Dormitorio', 'panel_tv': 'Sala y comedor', 'perchero_pared': 'Sala y comedor'}

INFO = """(ids)=>{var P=window.__plano,out={};ids.forEach(function(id){
  var T=P.simTplFull(id),raw=T.dz,cl=P.dzClean(raw),d=P.simTemplate(id),bad=[];
  function cmp(kind,a,b,keys,defs){keys.forEach(function(k){
    var x=a[k]==null?(defs&&defs[k]!=null?defs[k]:""):String(a[k]),y=(b&&b[k]!=null)?String(b[k]):(defs&&defs[k]!=null?defs[k]:"");
    if(x!==y)bad.push(kind+' «'+(a.n||a.k)+'» '+k+': '+x.length+' → '+y.length)})}
  if(cl.param.length!==raw.param.length)bad.push('parámetros '+raw.param.length+' → '+cl.param.length);
  if(cl.piezas.length!==raw.piezas.length)bad.push('piezas '+raw.piezas.length+' → '+cl.piezas.length);
  if(cl.herrajes.length!==raw.herrajes.length)bad.push('herrajes '+raw.herrajes.length+' → '+cl.herrajes.length);
  if(cl.materiales.length!==raw.materiales.length)bad.push('materiales '+raw.materiales.length+' → '+cl.materiales.length);
  raw.param.forEach(function(p,i){cmp('param',p,cl.param[i],['k','n','v'])});
  raw.piezas.forEach(function(p,i){cmp('pieza',p,cl.piezas[i],['n','q','l','a','e','m','nt','bs','x','y','z'],{x:'0',y:'0',z:'0'})});
  raw.herrajes.forEach(function(p,i){cmp('herraje',p,cl.herrajes[i],['n','q','u','nt'],{u:'pza'})});
  var an=Math.round(T.ancho*10000)/10,fo=Math.round(T.fondo*10000)/10,al=Math.round((T.alto||0)*10000)/10;
  var r=P.dzRun(cl,an,fo,al,null),B=P.dzBoxes(r),ps={},fp=P.dzFoot(r);
  (r.pars||[]).forEach(function(q){ps[q.k]=q.v});
  out[id]={n:T.n,col:T.col,an:an,fo:fo,al:al,errs:r.errs,be:B.errs,ng:B.nogeo.length,ps:ps,bad:bad,base:d&&d.base,nt:fp&&fp.nt,corner:fp&&fp.corner,
    rows:r.rows.map(function(x){return{n:x.n,q:x.q,l:x.l,a:x.a,e:x.e,m:x.m,nt:x.nt||''}}),
    hw:(r.hw||[]).map(function(x){return[x.n,x.q]}),
    boxes:(B.boxes||[]).map(function(b){return[b.n,b.x1,b.x2,b.y1,b.y2,b.z1,b.z2]})}});return out}"""

def bisagras(alto): return 2 if alto <= 900 else (3 if alto <= 1600 else (4 if alto <= 2000 else 5))

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    D = pg.evaluate(INFO, NUEVOS)
    ids = pg.evaluate("window.__plano.simTpl()")
    cats = pg.evaluate("window.__plano.simTplCat()")

    # ---------- están, en su categoría, y sin nada cortado por los límites de la app
    ok('hay 89 módulos en total (78 + los 11 nuevos)', len(ids) == 89, len(ids))
    ok('los once existen y cada uno está en su categoría', all(i in ids and cats.get(i) == CAT[i] for i in NUEVOS), [(i, cats.get(i)) for i in NUEVOS if cats.get(i) != CAT[i]])
    ok('ninguna fórmula, nombre ni nota se corta por los límites (parámetros 30, piezas 40, notas 80, fórmulas 100, cantidades 60)', all(not D[i]['bad'] for i in NUEVOS), {i: D[i]['bad'][:3] for i in NUEVOS if D[i]['bad']})
    ok('los once dan despiece sin errores y cada pieza tiene su lugar', all(not D[i]['errs'] and not D[i]['be'] and D[i]['ng'] == 0 for i in NUEVOS), [i for i in NUEVOS if D[i]['errs'] or D[i]['be'] or D[i]['ng']])
    ok('los que cuelgan o se apoyan en otro mueble van con su dibujo discontinuo (col): cubierta, aéreo en L, panel de TV y perchero', all(D[i]['col'] for i in ('cubierta_cocina', 'aereo_esquinero_l', 'panel_tv', 'perchero_pared')) and not any(D[i]['col'] for i in ('nicho_lavavajillas', 'bajo_rincon_ciego', 'closet_combinado', 'closet_pantalonero', 'cama_cajones', 'litera', 'cuna')))
    # todas las piezas caben en una lámina de 2440 × 1220 (refilada: 2430 × 1210)
    flat = [(i, r) for i in NUEVOS for r in D[i]['rows'] if r['m'] not in ('tab',) or num(r['l']) <= 2430]
    mal = [(i, r['n'], r['l'], r['a']) for i, r in flat if max(num(r['l']), num(r['a'])) > 2430 or min(num(r['l']), num(r['a'])) > 1210]
    ok('todas las piezas caben en una lámina de 2440 × 1220 (los fondos y paneles anchos vienen en partes)', not mal, mal)
    # bisagras según el alto de cada puerta (2 hasta 90 cm, 3 hasta 160, 4 hasta 200, 5 más)
    mal = []
    for i in NUEVOS:
        ds = [r for r in D[i]['rows'] if r['n'].startswith('Puerta') and r['n'] != 'Puerta de vidrio']
        if not ds: continue
        esperado = sum(num(r['q']) * bisagras(num(r['l'])) for r in ds if r['n'] != 'Frente fijo del lado ciego')
        hb = sum(num(q) for n, q in D[i]['hw'] if n.startswith('Bisagras'))
        if abs(hb - esperado) > .01: mal.append((i, esperado, hb))
    ok('las bisagras de cada módulo siguen el alto de sus puertas', not mal, mal)

    # ---------- closet combinado (2000 × 600 × 2400)
    cc = D['closet_combinado']; ccr = {r['n']: r for r in cc['rows']}; ccb = {}
    for b in cc['boxes']: ccb.setdefault(b[0], b)
    ps = {k: num(v) for k, v in cc['ps'].items()}
    ok('closet combinado: colgador de %d de ancho a un lado y cajones del otro, con maletero de %d de alto' % (ps['wa'], ccb['Tapa'][5] - (ccb['Repisa del maletero'][6])),
       near(ps['wa'], 973) and near(ccb['Tapa'][5] - ccb['Repisa del maletero'][6], 500) and int(ps['na']) == 2 and int(ps['nb']) == 2 and int(ps['nm']) == 3, ps)
    ok('el hueco de los cajones mide 650 y caben 3 frentes de 221 con la corredera de 550', near(ccb['Repisa sobre los cajones'][5] - ccb['Base'][6], 650) and near(ps['hf'], 221.67, .1) and ps['cr'] == 550 and int(num(ccr['Frente de cajón']['q'])) == 3, (ps['hf'], ps['cr']))
    ok('las 3 filas de puertas (colgador, cajones y maletero) llegan al mismo corte: sus alturas suman todo el frente menos holguras',
       near(ps['fl'] + ps['z'] + ps['h'] / 2, ccb['Repisa del maletero'][5] + 9 - ps['h'] / 2, .2) and near(ps['fb'] + ps['hz'] + ps['z'] + 1.5 * 18 + ps['h'] / 2, ccb['Repisa del maletero'][5] + 9 - ps['h'] / 2, .2))
    ok('el fondo va en 2 partes de 1000 (la lámina mide 1220) y el divisor central separa los dos lados', num(ccr['Fondo']['q']) == 2 and near(ccr['Fondo']['a'], 1000) and 'Divisor central' in ccb)
    ok('las puertas de abajo miden menos de 700 de ancho (2 y 2) y las del maletero 3 de 662', all(num(ccr[n]['a']) < 700 for n in ('Puerta del colgador', 'Puerta del lado de cajones', 'Puerta del maletero')) and num(ccr['Puerta del maletero']['q']) == 3)
    bx = [b for b in cc['boxes'] if b[0] in ('Costado de cajón', 'Frente y trasera de caja', 'Fondo de cajón')]
    ok('los cajones caben entre el divisor y el lateral con 13 mm de corredera de cada lado', all(b[1] >= 2 * 18 + ps['wa'] + 13 - .6 and b[2] <= 2000 - 18 - 13 + .6 for b in bx), [b for b in bx if b[1] < 2 * 18 + ps['wa'] + 13 - .6 or b[2] > 2000 - 18 - 13 + .6][:2])

    # ---------- cama con cajones al pie (1400 × 1900 × 400)
    ca = D['cama_cajones']; car = {r['n']: r for r in ca['rows']}; cab = {}
    for b in ca['boxes']: cab.setdefault(b[0], b)
    ps = {k: num(v) for k, v in ca['ps'].items()}
    ok('la cama: 2 cajones al pie de %d de ancho cada hueco, con correderas de 600' % round(ps['bw']), int(ps['nc']) == 2 and near(ps['bw'], 673) and ps['cr'] == 600 and any(h[0] == 'Correderas (par)' and num(h[1]) == 2 for h in ca['hw']))
    ok('el tablero del colchón va en 2 partes de 1900 × 700 a 400 mm del piso (la lámina mide 122 de ancho)', num(car['Tapa (apoyo del colchón)']['q']) == 2 and near(car['Tapa (apoyo del colchón)']['l'], 1900) and near(car['Tapa (apoyo del colchón)']['a'], 700) and near(cab['Tapa (apoyo del colchón)'][6], 400))
    ok('los frentes de cajón miden 316 de alto y 695 de ancho, y la cama deja el zócalo de 60', near(car['Frente de cajón']['l'], 695.5) and near(car['Frente de cajón']['a'], 316) and near(cab['Zócalo del pie'][6], 60))
    bx = [b for b in ca['boxes'] if b[0] in ('Costado de cajón', 'Fondo de cajón')]
    ok('los cajones entran en su hueco con 13 mm de corredera de cada lado y no pasan del panel de fondo', all(b[3] >= -.1 and b[4] <= cab['Panel de fondo de los cajones'][3] + .1 for b in bx) and min(b[1] for b in bx) >= 18 + 13 - .6)
    ok('hay dos travesaños de apoyo bajo el tablero, entre los cajones y la cabecera', num(car['Travesaño de apoyo']['q']) == 2 and all(b[3] >= cab['Panel de fondo de los cajones'][4] - .1 and b[4] <= 1900 - 18 + .1 for b in ca['boxes'] if b[0] == 'Travesaño de apoyo'))

    # ---------- litera (1000 × 2000 × 1700) y cuna (700 × 1300 × 1000): lo de seguridad
    li = D['litera']; lp = {k: num(v) for k, v in li['ps'].items()}; lr = {r['n']: r for r in li['rows']}; lb = {}
    for b in li['boxes']: lb.setdefault(b[0], b)
    ok('la litera: 4 postes de 1700, dos camas de 12 tablillas y largueros de 15 cm', num(lr['Poste']['q']) == 4 and near(lr['Poste']['l'], 1700) and num(lr['Tablilla']['q']) == 24 and near(lr['Larguero']['a'], 150) and num(lr['Larguero']['q']) == 4)
    colchon = 150
    arriba = lp['zs'] + 40 + lp['et'] + colchon
    ok('la baranda de arriba pasa 16 cm o más sobre un colchón de 15 (da %d mm) y entre las dos camas hay %d mm de aire' % (round(lb['Baranda larga'][6] - arriba), round(lp['zs'] + 40 - (lp['zi'] + 40 + lp['et'] + colchon))),
       lb['Baranda larga'][6] - arriba >= 160 and lp['zs'] + 40 - (lp['zi'] + 40 + lp['et'] + colchon) >= 700, (lb['Baranda larga'][6], arriba))
    ok('la baranda deja una entrada de 50 cm para la escalera y los postes pasan de la baranda', near(num(lr['Baranda con entrada']['q']), 2) and near(li['fo'] - 2 * lp['ep'] - 2 * num(lr['Baranda con entrada']['l']), 500) and lb['Poste'][6] > lb['Baranda larga'][6] + 100)
    ok('la escalera y los colchones salen en los herrajes', any(h[0].startswith('Escalera') for h in li['hw']) and any(h[0].startswith('Colchón') for h in li['hw']), li['hw'])
    CUNA = """(sz)=>{var P=window.__plano,T=P.simTplFull('cuna'),cl=P.dzClean(T.dz),r=P.dzRun(cl,sz[0],sz[1],sz[2],null),B=P.dzBoxes(r),ps={};(r.pars||[]).forEach(function(q){ps[q.k]=+q.v});
      function mg(list,k1,k2,lo,hi){list.sort(function(a,b){return a[k1]-b[k1]});var g=0,prev=lo,i;for(i=0;i<list.length;i++){g=Math.max(g,list[i][k1]-prev);prev=list[i][k2]}return Math.max(g,hi-prev)}
      var L=B.boxes.filter(function(b){return b.n==='Barrote largo'}),C=B.boxes.filter(function(b){return b.n==='Barrote corto'});
      var l0=L.filter(function(b){return b.x1<sz[0]/2}),l1=L.filter(function(b){return b.x1>=sz[0]/2}),c0=C.filter(function(b){return b.y1<sz[1]/2}),c1=C.filter(function(b){return b.y1>=sz[1]/2});
      return{errs:r.errs.length+B.errs.length,n:[l0.length,l1.length,c0.length,c1.length],g:[mg(l0,'y1','y2',ps.ep,sz[1]-ps.ep),mg(l1,'y1','y2',ps.ep,sz[1]-ps.ep),mg(c0,'x1','x2',ps.ep,sz[0]-ps.ep),mg(c1,'x1','x2',ps.ep,sz[0]-ps.ep)],ps:ps}}"""
    mal = []
    for sz in ([700, 1300, 1000], [800, 1500, 1000], [600, 1100, 900], [900, 1700, 1100], [750, 1400, 1050]):
        g = pg.evaluate(CUNA, sz)
        if g['errs'] or max(g['g']) > 60 or min(g['n']) < 3: mal.append((sz, g['g'], g['n']))
    ok('en la cuna ningún hueco entre barrotes (ni contra los postes) pasa de 60 mm, tampoco al cambiarle las medidas', not mal, mal)
    cu = D['cuna']; cp = {k: num(v) for k, v in cu['ps'].items()}; cr_ = {r['n']: r for r in cu['rows']}
    ok('la cuna de serie: 16 barrotes por lado largo, 8 por el corto y huecos de unos 53 mm', int(cp['nl']) == 16 and int(cp['nc']) == 8 and near(cp['gl'], 52.9, .2) and near(cp['gc'], 51.1, .2) and num(cr_['Barrote largo']['q']) == 32)
    ok('la cuna deja 60 cm entre el colchón de 10 cm y la baranda de arriba', (cu['al'] - cp['hr']) - (cp['hm'] + 100) >= 600, (cu['al'] - cp['hr']) - (cp['hm'] + 100))
    ok('la cuna avisa del hueco entre barrotes, del colchón de 120 × 60 y de la pintura no tóxica', any('6 cm' in r['nt'] for r in cu['rows'] if r['n'].startswith('Barrote')) and any(h[0].startswith('Colchón') for h in cu['hw']) and any('no tóxica' in h[0] for h in cu['hw']), cu['hw'])

    # ---------- panel de TV (1800 × 350 × 1200)
    tv = D['panel_tv']; tvr = {r['n']: r for r in tv['rows']}; tvb = {}
    for b in tv['boxes']: tvb.setdefault(b[0], b)
    ok('el panel de TV: panel en 2 partes de 900 × 1200 y mueble flotante de 350 de alto con 3 puertas de 596', num(tvr['Panel de pared']['q']) == 2 and near(tvr['Panel de pared']['a'], 900) and near(tvr['Panel de pared']['l'], 1200) and num(tvr['Puerta']['q']) == 3 and near(tvr['Puerta']['a'], 596) and near(tvr['Puerta']['l'], 344))
    ok('el mueble flotante queda delante del panel, que va pegado a la pared', tvb['Panel de pared'][3] >= 350 - 18 - .1 and tvb['Base del mueble'][4] <= tvb['Panel de pared'][3] + .1 and num(tvr['Divisor']['q']) == 2)
    ok('trae soporte para el televisor, herrajes de colgar y pasacables', all(any(h[0].startswith(x) for h in tv['hw']) for x in ('Soporte de pared', 'Herrajes ocultos', 'Pasacables')), tv['hw'])

    # ---------- perchero de pared y pantalonero
    pe = D['perchero_pared']; peb = {}
    for b in pe['boxes']: peb.setdefault(b[0], b)
    ok('el perchero de 100 cm lleva 5 ganchos, el tablero contra la pared y la repisa arriba', any(h[0].startswith('Ganchos') and num(h[1]) == 5 for h in pe['hw']) and peb['Tablero del perchero'][3] >= 220 - 18 - .1 and near(peb['Repisa'][6], 300))
    pa_ = D['closet_pantalonero']
    ok('el pantalonero lleva una puerta, su herraje extraíble y mide 50 × 55 × 120', any(h[0].startswith('Pantalonero') for h in pa_['hw']) and (pa_['an'], pa_['fo'], pa_['al']) == (500, 550, 1200) and any(r['n'] == 'Puerta' for r in pa_['rows']))

    # ---------- en el plano y en el panel de vistas (celular)
    for i, w in (('nicho_lavavajillas', 64), ('cubierta_cocina', 180), ('aereo_esquinero_l', 60), ('bajo_rincon_ciego', 90), ('closet_combinado', 200), ('closet_pantalonero', 50), ('cama_cajones', 140), ('litera', 100), ('cuna', 70), ('panel_tv', 180), ('perchero_pared', 100)):
        pg.evaluate("window.__plano.filaPut(%r,[%d])" % (i, w)); pg.wait_for_timeout(60)
    n_obj = len(e.S().get("objs", []))
    ok('los once se ponen en el plano de uno en uno (por su ancho en cm)', n_obj == 11, n_obj)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(450)
    pg.click('#sdg button:has-text("Por mueble")'); pg.wait_for_timeout(300)
    secs = pg.locator('#sdg details.sdsec:not(details details)')
    ok('el panel «Por mueble» lista los once', secs.count() == 11, secs.count())
    res = []
    for k in range(secs.count()):
        s = secs.nth(k)
        s.locator('summary').first.click(); pg.wait_for_timeout(260)
        W = pg.locator('#sdg details.sdsec[open] .dzvw').first
        sv = pg.evaluate("""()=>{var s=document.querySelector('#sdg details.sdsec[open] .dzvw svg.dzvsv.arm');return s?{poly:s.querySelectorAll('polygon').length,txt:s.querySelectorAll('text').length,bad:/NaN|undefined|Infinity/.test(s.outerHTML)}:null}""")
        nom = s.locator('summary').first.inner_text().split('\n')[0][:40]
        res.append((nom, sv))
        if k in (0, 1, 2, 4, 6, 7, 8, 9):
            W.scroll_into_view_if_needed(); e.shot('mn_%d' % k)
        s.locator('summary').first.click(); pg.wait_for_timeout(120)
    ok('«Armado y vistas» dibuja los once sin valores rotos y con sus piezas', all(sv and sv['poly'] >= 4 and sv['txt'] > 6 and not sv['bad'] for n, sv in res), res)
    ok('la pantalla del celular no se ensancha', pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
    errs = [x for x in e.errs if 'agent-proxy' not in x and 'accounts.google' not in x]
    ok('sin errores de JavaScript', not errs, errs[:3])
