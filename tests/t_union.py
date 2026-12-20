import sys, json; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# La unión de las piezas de tablero: «Confirmat» (lo de siempre) o «Minifix + tarugo» (tambor Ø15 a 34 mm del canto, perno en la cara de la otra pieza,
# un tarugo entre cada dos minifix). Se prueba el cálculo (cantidades, posiciones, que no cambie lo de antes) y la pantalla (selector, dibujo, tarjeta de la pieza, lista de herrajes).

CALC = """(id)=>{var P=window.__plano,T=P.simTplFull(id),cl=P.dzClean(T.dz),an=Math.round(T.ancho*10000)/10,fo=Math.round(T.fondo*10000)/10,al=Math.round((T.alto||0)*10000)/10,r=P.dzRun(cl,an,fo,al,null),out={};
  function rows(tn){return r.rows.map(function(x,i){return{n:x.n,q:x.q,l:x.l,a:x.a,pts:(tn.pts[i]||[]).map(function(q){return{k:q.k,s:q.s,u:q.u,v:q.v}})}})}
  out.def=P.dzUnion();
  P.dzUnionSet('conf');var a=P.dzTn(r);out.conf={tot:a.tot,n:a.n,rows:P.dzTnRows(r).map(function(x){return[x.n,x.q,x.u]})};
  P.dzUnionSet('mini');var b=P.dzTn(r);out.mini={tot:b.tot,n:b.n,rows:rows(b),hw:P.dzTnRows(r).map(function(x){return[x.n,x.q,x.u,x.nt]})};
  var bi=-1;r.rows.forEach(function(x,i){if(x.n==='Base')bi=i});
  out.tal=bi>=0?P.dzTnTal(b.pts[bi]):[];
  P.dzTornSet(false);out.apagado=P.dzTnRows(r).length;P.dzTornSet(true);
  P.dzUnionSet('conf');var c=P.dzTn(r);out.vuelta=c.tot;
  out.guardado=P.dzUnion();
  return out}"""

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)

    # ---------- el cálculo en un bajo de cocina (tablero de melamina con cajón)
    o = pg.evaluate(CALC, 'bajo_cajon_puertas')
    ok('de fábrica la unión es confirmat', o['def'] == 'conf', o['def'])
    c, m = o['conf']['tot'], o['mini']['tot']
    ok('con confirmat todo queda como antes: 21 confirmat, 32 clavos de la trasera, 12 del cajón y ni rastro de minifix', c == {'conf': 21, 'tras': 32, 'caj': 12}, c)
    ok('con minifix salen 19 minifix y 10 tarugos; lo de la trasera y el cajón no cambia', m.get('mini') == 19 and m.get('tar') == 10 and m.get('tras') == 32 and m.get('caj') == 12, m)
    ok('lo que no puede llevar minifix (zócalo contra el canto del lateral) se queda con confirmat', m.get('conf') == 2, m.get('conf'))
    R = {r['n']: r for r in o['mini']['rows']}
    cams = [(r['n'], q) for r in o['mini']['rows'] for q in r['pts'] if q['s'] == 2]
    ok('hay un tambor por cada minifix (19) y todos son de minifix', len(cams) == 19 and all(q['k'] == 'mini' for _, q in cams), len(cams))
    mal = []
    for n, q in cams:
        r = R[n]; d = min(q['u'], r['l'] - q['u'], q['v'], r['a'] - q['v'])
        if abs(d - 34) > .6 or q['u'] < 0 or q['v'] < 0 or q['u'] > r['l'] + .1 or q['v'] > r['a'] + .1: mal.append((n, q, round(d, 1)))
    ok('cada tambor queda dentro de su pieza, a 34 mm de un canto', not mal, mal)
    bs = R['Base']['pts']
    ed = sorted(round(q['v'], 1) for q in bs if q['k'] == 'mini' and q['s'] == 1 and q['u'] < 1)
    ta = sorted(round(q['v'], 1) for q in bs if q['k'] == 'tar' and q['s'] == 1 and q['u'] < 1)
    ok('en la unión de 577 mm de la base con un lateral: 3 minifix a 50, 288.5 y 527 mm y 2 tarugos entre ellos (a 169.25 y 407.75)', len(ed) == 3 and len(ta) == 2 and all(abs(a - b) < .2 for a, b in zip(ed, [50, 288.5, 527])) and all(abs(a - b) < .2 for a, b in zip(ta, [169.25, 407.75])), (ed, ta))
    tr = R['Travesaño del frente']['pts']
    ok('un travesaño de 80 mm lleva un solo minifix en cada punta (sin tarugo) y el tambor a 34 mm de la punta', sum(1 for q in tr if q['k'] == 'mini' and q['s'] == 2) == 2 and not any(q['k'] == 'tar' for q in tr))
    hw = {h[0]: h for h in o['mini']['hw']}
    ok('la lista de herrajes trae 19 minifix (juego) y 10 tarugos, cada uno con su nota', hw.get('Minifix (tambor Ø15 + perno)', [0, 0])[1] == 19 and hw['Minifix (tambor Ø15 + perno)'][2] == 'juego' and '34 mm' in hw['Minifix (tambor Ø15 + perno)'][3]
       and hw.get('Tarugo de madera Ø8 × 30', [0, 0])[1] == 10 and '15 mm' in hw['Tarugo de madera Ø8 × 30'][3], hw)
    ok('con confirmat la lista no trae minifix ni tarugos', not any(r[0].startswith(('Minifix', 'Tarugo')) for r in o['conf']['rows']), o['conf']['rows'])
    tal = ' | '.join(o['tal'])
    ok('los taladros de la base: 6 tambores, 6 huecos de Ø8 × 34 en el canto, 3 de Ø5 en la cara y tarugos', '6 × tambor Ø15 × 12' in tal and '6 × Ø8 × 34 en el canto' in tal and '3 × Ø5 × 12 en la cara' in tal and '4 × Ø8 × 16 en el canto' in tal and '2 × Ø8 × 16 en la cara' in tal, tal)
    ok('con la tornillería apagada no hay herrajes de unión; y al volver a confirmat se recalcula (sin minifix)', o['apagado'] == 0 and o['vuelta'] == {'conf': 21, 'tras': 32, 'caj': 12}, (o['apagado'], o['vuelta']))
    ok('lo elegido queda guardado en el aparato', o['guardado'] == 'conf')

    # ---------- las maderas macizas y las piezas de caja no llevan minifix; todos los módulos nuevos de tablero dan puntos sin NaN
    ids = pg.evaluate("window.__plano.simTplCat && Object.keys(window.__plano.simTplCat())")
    raros = []
    for i in ('litera', 'cuna', 'cama_cajones', 'closet_combinado', 'cubierta_cocina', 'bajo_esquinero_l', 'torre_horno', 'escritorio_l'):
        if i not in ids: continue
        q = pg.evaluate(CALC, i)
        pts = [x for r in q['mini']['rows'] for x in r['pts']]
        if any(x['u'] != x['u'] or x['v'] != x['v'] for x in pts): raros.append((i, 'NaN'))
        if i in ('litera', 'cuna') and q['mini']['tot'].get('mini'): raros.append((i, 'madera maciza con minifix'))
    ok('la litera y la cuna (madera maciza) no llevan minifix y ningún módulo da puntos rotos', not raros, raros)
    pg.evaluate("window.__plano.dzUnionSet('conf')")

    # ---------- en pantalla: «Despiece de muebles del plano» › «Por mueble»
    pg.evaluate("window.__plano.filaPut('bajo_cajon_puertas',[60])"); pg.wait_for_timeout(80)
    pg.click('#bMenu'); pg.click('#menu button:has-text("Despiece de muebles del plano")'); pg.wait_for_timeout(450)
    pg.click('#sdg button:has-text("Por mueble")'); pg.wait_for_timeout(300)
    pg.locator('#sdg details.sdsec:not(details details)').first.locator('summary').first.click(); pg.wait_for_timeout(300)
    SEC = '#sdg details.sdsec[open]'
    seg = pg.locator(SEC + ' .seg:has-text("Unión")')
    ok('junto a «Tornillería» sale el selector «Unión» con sus dos opciones y «Confirmat» elegido', seg.count() == 1 and seg.locator('button').count() == 2 and seg.locator('button.on').inner_text().strip() == 'Confirmat', seg.count())
    pg.locator(SEC + ' .sdchips button:has-text("Piezas")').first.click(); pg.wait_for_timeout(250)
    TEAL = SEC + ' svg.dzvsv [stroke="#0f766e"]'
    n0 = pg.locator(TEAL).count()
    ok('con confirmat el dibujo de las piezas no tiene nada de minifix', n0 == 0, n0)
    seg.locator('button:has-text("Minifix")').click(); pg.wait_for_timeout(350)
    n1 = pg.locator(TEAL).count(); n2 = pg.locator(SEC + ' svg.dzvsv rect[stroke="#b45309"]').count()
    ok('al elegir «Minifix + tarugo» el dibujo de las piezas se rehace solo, con tambores y tarugos', n1 >= 10 and n2 >= 4, (n1, n2))
    ok('el selector se queda en «Minifix + tarugo» y la lista de herrajes trae minifix y tarugos', pg.locator(SEC + ' .seg:has-text("Unión") button.on').inner_text().strip() == 'Minifix + tarugo'
       and 'Minifix (tambor Ø15 + perno)' in pg.locator(SEC).inner_text() and 'Tarugo de madera Ø8 × 30' in pg.locator(SEC).inner_text())
    pg.locator(SEC + ' svg.dzvsv [data-ri="1"]').first.click(); pg.wait_for_timeout(300)
    card = pg.locator(SEC + ' .dzvsel').inner_text() if pg.locator(SEC + ' .dzvsel').count() else ''
    ok('al tocar la base, su tarjeta dice los taladros', 'Taladros por pieza' in card and 'tambor Ø15 × 12' in card and '34 mm del canto' in card, card[:300])
    pg.locator(SEC + ' .dzvw').first.scroll_into_view_if_needed(); e.shot('un_piezas')
    k = pg.evaluate("Object.keys(localStorage).filter(function(x){return /-dzj$/.test(x)}).map(function(x){return localStorage[x]})")
    ok('la unión elegida se guarda en el aparato', k == ['mini'], k)
    seg2 = pg.locator(SEC + ' .seg:has-text("Unión")')
    seg2.locator('button:has-text("Confirmat")').click(); pg.wait_for_timeout(350)
    ok('al volver a «Confirmat» se van los minifix del dibujo y de la lista', pg.locator(TEAL).count() == 0 and 'Minifix (tambor' not in pg.locator(SEC).inner_text())
    pg.locator(SEC + ' button:has-text("Tornillería")').first.click(); pg.wait_for_timeout(300)
    ok('con «Tornillería» apagada el selector «Unión» se esconde', pg.locator(SEC + ' .seg:has-text("Unión")').count() == 0)
    errs = pg.evaluate("window.__plano.errs ? window.__plano.errs() : []")
    ok('sin errores en la consola de la página', not errs, errs)
    e.close()
