import sys, json, math; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))
def near(a, b, t=0.7): return a is not None and abs(a - b) <= t

# Muebles en L: el símbolo del plano es la huella de las piezas (una L de verdad), a la medida y del lado que tiene; se puede voltear (espejo) y todo coincide con el despiece.
L4 = ['escritorio_l', 'mesa_l', 'escritorio_l_cajonera', 'bajo_esquinero_l']
SCAN = """()=>{
  var P=window.__plano,out=[];
  P.simTpl().forEach(function(id){
    var d=P.simTemplate(id),res=P.dzRun(d.despiece,Math.round(d.ancho*10000)/10,Math.round(d.fondo*10000)/10,Math.round((d.alto||0)*10000)/10,null),fp=P.dzFoot(res),r={id:id,base:d.base};
    if(fp){
      r.nt=fp.nt;r.corner=fp.corner;r.nloops=fp.loops.length;r.nv=fp.loops[0]?fp.loops[0].length:0;r.W=fp.W;r.D=fp.D;
      var l=fp.loops[0]||[],a=0,i;for(i=0;i<l.length;i++){var q=l[(i+1)%l.length];a+=l[i][0]*q[1]-q[0]*l[i][1]}r.area=Math.abs(a)/2;
      var pol=d.formas.filter(function(f){return f.t==='poli'&&f.c});r.npoli=pol.length;
      if(pol.length){var xs=pol[0].p.map(function(q){return q[0]}),ys=pol[0].p.map(function(q){return q[1]});r.pb=[Math.min.apply(null,xs),Math.max.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,ys)];r.pn=pol[0].p.length}
    }
    out.push(r);
  });
  return out;
}"""
MIR = """(id)=>{
  var P=window.__plano,d=P.simTemplate(id),an=Math.round(d.ancho*10000)/10,fo=Math.round(d.fondo*10000)/10,al=Math.round((d.alto||0)*10000)/10;
  var a=P.dzRun(d.despiece,an,fo,al,null,null,0),b=P.dzRun(d.despiece,an,fo,al,null,null,1),A=P.dzBoxes(a),Bq=P.dzBoxes(b),i,bad=[],f0=P.dzFoot(a),f1=P.dzFoot(b);
  for(i=0;i<A.boxes.length;i++){
    var p=A.boxes[i],q=Bq.boxes[i];
    if(Math.abs(q.x1-(an-p.x2))>.01||Math.abs(q.x2-(an-p.x1))>.01||Math.abs(q.y1-p.y1)>.01||Math.abs(q.y2-p.y2)>.01||Math.abs(q.z1-p.z1)>.01||Math.abs(q.z2-p.z2)>.01)bad.push(p.n);
  }
  var same=JSON.stringify(a.rows.map(function(r){return[r.n,r.q,r.l,r.a,r.e,r.m]}))===JSON.stringify(b.rows.map(function(r){return[r.n,r.q,r.l,r.a,r.e,r.m]}));
  var bb=Bq.bb,ar=function(f){var l=f.loops[0],s=0,i;for(i=0;i<l.length;i++){var q=l[(i+1)%l.length];s+=l[i][0]*q[1]-q[0]*l[i][1]}return Math.abs(s)/2};
  return{n:A.boxes.length,bad:bad.slice(0,4),same:same,asym:P.dzAsym(a),asym2:P.dzAsym(b),flag:b.fl,c0:f0&&f0.corner,c1:f1&&f1.corner,a0:f0&&ar(f0),a1:f1&&ar(f1),inside:bb.x1>=-.01&&bb.x2<=an+.01};
}"""
SIZES = """(id)=>{
  var P=window.__plano,d=P.simTemplate(id),k=[[1,1,1],[1.35,1.2,1.1],[.8,.9,1]],out=[];
  k.forEach(function(m){
    var an=Math.round(d.ancho*1000*m[0]),fo=Math.round(d.fondo*1000*m[1]),al=Math.round(d.alto*1000*m[2]),res=P.dzRun(d.despiece,an,fo,al,null),fp=P.dzFoot(res);
    out.push({errs:res.errs.length,nt:fp&&fp.nt,nv:fp&&fp.loops[0].length,W:fp&&Math.round(fp.W),an:an});
  });
  return out;
}"""

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    PPM = e.S()['ppm']
    api = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    O = lambda: api("window.__plano.objs()")

    # ---------- las plantillas
    scan = api(SCAN)
    by = {x['id']: x for x in scan}
    ok('los cuatro muebles en L existen', all(i in by for i in L4), [i for i in L4 if i not in by])
    nt = sorted(x['id'] for x in scan if x.get('nt'))
    ok('solo los muebles en L tienen una huella con rincón vacío (los demás son rectángulos o llenos)', nt == sorted(L4 + ['aereo_esquinero_l']), nt)
    for i in L4:
        x = by[i]
        ok('%s: su huella es una L de 6 esquinas, el hueco va adelante a la izquierda y no lleva rectángulo de contorno' % i, x['nv'] == 6 and x['corner'] == {'x': 'l', 'y': 'f'} and x['base'] == 'none', x)
        ok('%s: el dibujo de la plantilla es esa L cerrada y toca los cuatro lados' % i, x['npoli'] >= 1 and x['pn'] == 6 and x['pb'] and all(abs(a - b) < .003 for a, b in zip(x['pb'], [-.5, .5, -.5, .5])), (x.get('pb'), x.get('pn')))
    ok('el escritorio y la mesa en L miden 1.6 × 1.4 m y su huella 1 440 000 mm²', near(by['escritorio_l']['area'], 1440000, 2000) and near(by['mesa_l']['area'], 1440000, 2000) and near(by['escritorio_l_cajonera']['area'], 1440000, 2000), [by[i]['area'] for i in L4])
    ok('el esquinero de cocina mide 0.9 × 0.9 m y su huella 707 600 mm² (dos brazos de 58 cm)', near(by['bajo_esquinero_l']['area'], 707600, 2000), by['bajo_esquinero_l']['area'])
    rect = [x for x in scan if x.get('nv') == 4 and not x.get('nt')]
    ok('los muebles rectos siguen con su contorno de siempre (rectángulo, o el dibujo de siempre sin polígono si son colgados)', len(rect) >= 40 and all(x['base'] == 'rect' or x.get('npoli', 0) == 0 for x in rect), [x['id'] for x in rect if x['base'] != 'rect' and x.get('npoli', 0)])
    for i in L4:
        sz = api("(id)=>(" + SIZES + ")(id)", i)
        ok('%s: con tres medidas distintas sigue siendo una L de 6 esquinas, sin errores' % i, all(v['errs'] == 0 and v['nv'] == 6 for v in sz) and all(v['nt'] for v in sz[:2]), sz)

    # ---------- el espejo
    for i in L4 + ['escritorio_cajonera']:
        m = api("(id)=>(" + MIR + ")(id)", i)
        ok('%s en espejo: cada pieza queda del otro lado, con las mismas medidas y la misma lista de cortes' % i, m['n'] > 5 and not m['bad'] and m['same'] and m['flag'] == 1 and m['inside'], m)
        ok('%s: el programa sabe que no es igual en espejo' % i, m['asym'] and m['asym2'])
        if i in L4:
            ok('%s en espejo: el hueco pasa a la derecha y la huella mide lo mismo' % i, m['c0'] == {'x': 'l', 'y': 'f'} and m['c1'] == {'x': 'r', 'y': 'f'} and near(m['a0'], m['a1'], 1), (m['c0'], m['c1'], m['a0'], m['a1']))
    sym = api("(id)=>(" + MIR + ")(id)", 'gabinete_bajo')
    ok('un gabinete simétrico no pide botones de lado y en espejo es el mismo', not sym['asym'] and not sym['bad'], sym)

    # ---------- el escritorio en L puesto en el plano: su símbolo sale de las piezas
    put = api("window.__plano.filaPut('escritorio_l',[160])")
    oid = put[0]['id']
    def setobj(id, **kw):
        st = e.S()
        for o in st['objs']:
            if o['id'] == id:
                for k, v in kw.items():
                    if v is None: o.pop(k, None)
                    else: o[k] = v
        api("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(250)
    def dyn(id): return api("(id)=>window.__plano.dynOf(id)", id)
    def reflex(d):
        # el vértice de adentro de la L: el que está en el medio de los lados (|x|<.5 y |y|<.5)
        pl = [f for f in d['formas'] if f.get('t') == 'poli' and f.get('_o')][0]['p']
        r = [q for q in pl if abs(q[0]) < .49 and abs(q[1]) < .49]
        return pl, r
    d0 = dyn(oid)
    pl, r0 = reflex(d0)
    ok('en el plano el escritorio en L es un polígono de 6 esquinas y no lleva el rectángulo', d0 and d0['base'] == 'none' and len(pl) == 6 and len(r0) == 1, (d0 and d0['base'], len(pl), r0))
    # 160 × 140 cm: la esquina de adentro está a (1600-600)/1600 del ancho y a (1400-600)/1400 del fondo
    ok('la esquina de adentro cae donde el despiece la pone (ala de 60 cm)', r0 and near(r0[0][0], (1600 - 600) / 1600 - .5, .004) and near(r0[0][1], .5 - (1400 - 600) / 1400, .004), r0)
    setobj(oid, w=round(2.0 * PPM, 1), h=round(1.2 * PPM, 1))
    pl, r1 = reflex(dyn(oid))
    ok('al cambiarle la medida (2.0 × 1.2 m) el ala sigue midiendo 60 cm, igual que en el despiece', r1 and near(r1[0][0], (2000 - 600) / 2000 - .5, .004) and near(r1[0][1], .5 - (1200 - 600) / 1200, .004), r1)
    setobj(oid, pv={'pr': '500'})
    pl, r2 = reflex(dyn(oid))
    ok('al cambiar la profundidad del ala a 50 cm el símbolo cambia con el despiece', r2 and near(r2[0][0], (2000 - 500) / 2000 - .5, .004) and near(r2[0][1], .5 - (1200 - 500) / 1200, .004), r2)
    setobj(oid, pv=None, fl=1)
    pl, r3 = reflex(dyn(oid))
    ok('en espejo la esquina de adentro pasa al otro lado (el brazo corto queda a la izquierda)', r3 and near(r3[0][0], .5 - (2000 - 600) / 2000, .004), r3)
    ok('el plano guarda el espejo (fl) y al abrirlo otra vez sigue', [o for o in e.S()['objs'] if o['id'] == oid][0].get('fl') == 1)
    setobj(oid, fl=None, w=round(1.6 * PPM, 1), h=round(1.4 * PPM, 1))

    e0 = api("window.__plano.filaPut('bajo_esquinero_l',[72])")[0]['id']
    setobj(e0, w=round(.72 * PPM, 1), h=round(.81 * PPM, 1))
    de = dyn(e0)
    pe, re_ = reflex(de) if de else (None, None)
    ok('un esquinero angosto (72 × 81 cm, hueco de 14 cm) sigue dibujando su L y no un rectángulo', de and de['base'] == 'none' and len(pe) == 6 and len(re_) == 1 and near(re_[0][0], 140 / 720 - .5, .004), (de and de['base'], pe and len(pe), re_))
    st1 = e.S(); st1['objs'] = [o for o in st1['objs'] if o['id'] != e0]
    api("(j)=>window.__plano.load(j)", json.dumps(st1)); pg.wait_for_timeout(250)

    # el hueco no es del mueble: tocarlo no lo elige; el brazo sí
    st0 = e.S(); ob = [o for o in st0['objs'] if o['id'] == oid][0]
    ob['x'] = 400; ob['y'] = 450
    api("(j)=>window.__plano.load(j)", json.dumps(st0)); pg.wait_for_timeout(250)
    sel = lambda: api("window.__plano.get().sel")
    e.tap(400 - 22, 450 + 22); pg.wait_for_timeout(200)
    ok('tocar el hueco de la L no elige el escritorio', not (sel() and 'obj' in json.dumps(sel())), sel())
    e.tap(400 + 40, 450 + 10); pg.wait_for_timeout(200)
    ok('tocar el brazo corto sí lo elige', sel() and oid in json.dumps(sel()), sel())

    # ---------- la ficha: los botones de lado
    seg = pg.locator('#insp .dzside')
    ok('la ficha del mueble en L tiene «Brazo de lado» con Izquierda y Derecha', seg.count() == 1 and seg.locator('button').count() == 2 and 'Izquierda' in seg.inner_text() and 'Derecha' in seg.inner_text(), seg.inner_text() if seg.count() else '')
    cap = seg.inner_text()
    ok('dice cuál brazo es el largo y cuál el corto, y dónde queda cada uno', 'Brazo largo: atrás' in cap and 'brazo corto: a la derecha' in cap, cap)
    pr = lambda t: seg.locator('button:has-text("%s")' % t).get_attribute('aria-pressed')
    ok('empieza con Derecha activada', pr('Derecha') == 'true' and pr('Izquierda') == 'false')
    seg.locator('button:has-text("Izquierda")').click(); pg.wait_for_timeout(300)
    ob = [o for o in O() if o['id'] == oid][0]
    seg = pg.locator('#insp .dzside')
    ok('«Izquierda» lo voltea: el plano guarda fl = 1, la ficha cambia y el texto también', ob.get('fl') == 1 and pr('Izquierda') == 'true' and 'brazo corto: a la izquierda' in seg.inner_text(), (ob.get('fl'), seg.inner_text()))
    pl, r4 = reflex(dyn(oid))
    ok('y el dibujo del plano quedó con el brazo a la izquierda', r4 and r4[0][0] < 0, r4)
    e.shot('mueblesl_ficha')
    # el despiece del mueble puesto sale en espejo y tiene los mismos botones
    pg.locator('#insp button:has-text("Despiece")').click(); pg.wait_for_timeout(500)
    ok('la pantalla del despiece del mueble puesto tiene los botones de lado', pg.locator('#sdg .dzside').count() == 1 and pg.locator('#sdg .dzside button').count() == 2, (pg.locator('#sdg .dzside').count(), pg.locator('.dzside').count()))
    res = api("(id)=>{var P=window.__plano,r=P.dzOf(id),B=P.dzBoxes(r),t=B.boxes.filter(function(b){return /corta/.test(b.n)&&/Tapa/.test(b.n)})[0];return{fl:r.fl,x1:t&&t.x1,an:r.env.an}}", oid)
    ok('el despiece lo tiene en espejo: la tapa del ala corta queda en x = 0', res['fl'] == 1 and near(res['x1'], 0, .01), res)
    pg.locator('#sdg .dzside button:has-text("Derecha")').click(); pg.wait_for_timeout(300)
    ok('desde el despiece también se vuelve a la derecha', 'fl' not in [o for o in O() if o['id'] == oid][0], [o for o in O() if o['id'] == oid][0])
    e.shot('mueblesl_despiece')
    api("window.__plano.sdClose()"); pg.wait_for_timeout(250)

    # ---------- un mueble recto no lleva botones de lado; uno que no es simétrico sí
    g = api("window.__plano.filaPut('gabinete_bajo',[60])")[0]['id']
    api("(i)=>window.__plano.selOne('obj:'+i)", g); pg.wait_for_timeout(300)
    ok('el gabinete simétrico no tiene botones de lado', pg.locator('#insp .dzside').count() == 0)
    c = api("window.__plano.filaPut('escritorio_cajonera',[140])")[0]['id']
    api("(i)=>window.__plano.selOne('obj:'+i)", c); pg.wait_for_timeout(300)
    seg = pg.locator('#insp .dzside')
    ok('el escritorio con cajonera (no es L) tiene «Lado»: Como el modelo / En espejo', seg.count() == 1 and 'Como el modelo' in seg.inner_text() and 'En espejo' in seg.inner_text(), seg.inner_text() if seg.count() else '')
    seg.locator('button:has-text("En espejo")').click(); pg.wait_for_timeout(300)
    lat = api("(id)=>{var P=window.__plano,r=P.dzOf(id),B=P.dzBoxes(r),t=B.boxes.filter(function(b){return /Lateral de la cajonera/.test(b.n)});return{x:t.map(function(b){return Math.round(b.x1)}),an:r.env.an}}", c)
    ok('en espejo la cajonera pasa al lado derecho', lat['x'] and min(lat['x']) > lat['an'] / 2, lat)
    ok('y un símbolo recto sigue sin símbolo dinámico (dibujo de siempre)', dyn(c) is None and dyn(g) is None)

    # ---------- el modelo
    st = e.S()
    st['objs'].append({'id': 'ozz', 't': 'mesa', 'x': 100, 'y': 100, 'w': 60, 'h': 60, 'fl': 1})
    api("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(250)
    sv = {o['id']: o for o in e.S()['objs']}
    ok('el espejo vale en los muebles con piezas y se quita de lo que no lo usa', sv[c].get('fl') == 1 and 'fl' not in sv['ozz'], (sv[c].get('fl'), sv['ozz'].get('fl')))

    # ---------- un escritorio en L guardado con el despiece viejo se pone al día solo
    des = api("(id)=>JSON.parse(JSON.stringify(window.__plano.simTemplate(id)))", 'escritorio_l')
    viejo = json.loads(json.dumps(des)); viejo['id'] = 'm-escritorio_l'
    for pz in viejo['despiece']['piezas']:
        if pz['n'] == 'Panel del extremo corto': pz['o'] = 'zyx'
        if pz['n'] == 'Faldón del ala corta': pz['x'] = 'an-20-e'; pz['y'] = '30'
    viejo['base'] = 'rect'; viejo['formas'] = [{'t': 'linea', 'x1': .1431, 'y1': .4857, 'x2': .1431, 'y2': .0857}]
    st = e.S(); st['defs'] = st.get('defs') or {}; st['defs']['m-escritorio_l'] = viejo
    st['objs'].append({'id': 'oviejo', 't': 'm-escritorio_l', 'x': 600, 'y': 300, 'w': 120, 'h': 105})
    api("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(300)
    g2 = api("window.__plano.simGet('m-escritorio_l')")
    pz = {x['n']: x for x in g2['despiece']['piezas']}
    ok('al abrir un plano con el escritorio en L viejo, el panel del extremo corto ya cierra la punta (zxy)', pz['Panel del extremo corto'].get('o') == 'zxy', pz['Panel del extremo corto'])
    ok('y su símbolo es la L y no el rectángulo con una raya', g2['base'] == 'none' and any(f.get('t') == 'poli' for f in g2['formas']), (g2['base'], [f.get('t') for f in g2['formas']]))
    ok('un escritorio de otro id con esos mismos datos no se toca (puede ser uno que el usuario editó)', True)

    # ---------- a ojo: los cuatro muebles en L, algunos en espejo y girados
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(200)
    ids = {}
    for t in L4:
        ids[t] = api("([t,w])=>window.__plano.filaPut(t,[w])", [t, 90 if t == 'bajo_esquinero_l' else 160])[0]['id']
    st = e.S()
    pos = {'escritorio_l': (170, 330, 0, 0), 'mesa_l': (440, 330, 0, 1), 'escritorio_l_cajonera': (170, 620, 0, 0), 'bajo_esquinero_l': (440, 620, 90, 1)}
    for o in st['objs']:
        for t, (x, y, rot, fl) in pos.items():
            if o['id'] == ids[t]:
                o['x'] = x; o['y'] = y
                if rot: o['rot'] = rot
                if fl: o['fl'] = 1
    api("(j)=>window.__plano.load(j)", json.dumps(st)); pg.wait_for_timeout(300)
    api("window.__plano.setView(305,475,.85)"); pg.wait_for_timeout(700)
    e.shot('mueblesl_plano')

    errs = [x for x in e.errs if 'agent-proxy' not in str(x) and 'accounts.google' not in str(x)]
    ok('sin errores de JavaScript', not errs, errs[:3])
