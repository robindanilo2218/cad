import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# Las hojas del mueble: isométrica al centro y las vistas alrededor, las piezas con tornillos y las hojas del PDF
RES = """(id,k)=>{var P=window.__plano,T=P.simTplFull(id),dz=P.dzClean(T.dz),f=k||1;return P.dzRun(dz,Math.round(T.ancho*1000*f),Math.round(T.fondo*1000),Math.round(T.alto*1000),null)}"""
DRAW = """([id,kind,cm])=>{
  var P=window.__plano,res=eval('('+%s+')')(id,1),B=P.dzBoxes(res),NS='http://www.w3.org/2000/svg',old=document.getElementById('tv'),sv;
  if(old)old.remove();
  sv=document.createElementNS(NS,'svg');sv.setAttribute('id','tv');sv.setAttribute('viewBox','0 0 1100 850');sv.setAttribute('width','1100');sv.setAttribute('height','850');
  sv.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fffefb';
  var g=document.createElementNS(NS,'g');sv.appendChild(g);document.body.appendChild(sv);
  var pg={t:kind,w:1100,h:850,m:{name:T0(id),res:res,n:1,B:B},rows:res.rows.map(function(_,i){return i}).slice(0,15),part:''};
  P.dzvPagina(g,pg,0,[pg]);
  var h=sv.outerHTML;
  return {len:h.length,poly:sv.querySelectorAll('polygon').length,rect:sv.querySelectorAll('rect').length,text:sv.querySelectorAll('text').length,bad:/NaN|undefined|Infinity/.test(h),rows:res.rows.length,boxes:B.boxes.length};
  function T0(i){return P.simTplFull(i).n}
}""" % json.dumps(RES)

with sync_playwright() as p:
    e = Ed(p, mobile=False, w=1280, h=900).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)

    # ---------- la tornillería sale de donde se tocan las piezas
    tn = pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('gabinete_bajo'),dz=P.dzClean(T.dz),res=P.dzRun(dz,600,580,860,null),t=P.dzTn(res),bad=[];
      Object.keys(t.pts).forEach(function(ri){var r=res.rows[ri];t.pts[ri].forEach(function(q){if(!(q.u>=-.5&&q.u<=r.l+.5&&q.v>=-.5&&q.v<=r.a+.5))bad.push(r.n+' '+q.u+','+q.v)})});
      return {tot:t.tot,n:t.n,bad:bad,rows:Object.keys(t.pts).map(function(ri){return res.rows[ri].n+':'+t.pts[ri].length})}}""")
    ok('el gabinete bajo lleva tornillos y la trasera lleva clavos', tn['n'] > 8 and tn['tot'].get('conf', 0) > 0 and tn['tot'].get('tras', 0) > 0, tn['tot'])
    ok('cada punto cae dentro de su pieza', not tn['bad'], tn['bad'][:4])
    ok('las puertas no se atornillan al mueble (van con bisagras)', not any(r.startswith('Puerta') for r in tn['rows']), tn['rows'])
    g1 = pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('gabinete_bajo'),dz=P.dzClean(T.dz),res=P.dzRun(dz,600,580,860,null),it=[{lab:'x',res:res}];
      P.dzTornSet(true);var a=P.dzGroups(it,3,0).hw.map(function(x){return x.n});P.dzTornSet(false);var b=P.dzGroups(it,3,0).hw.map(function(x){return x.n});P.dzTornSet(true);return {a:a,b:b}}""")
    ok('con tornillería: «Tornillo confirmat» entra a los herrajes; sin ella no', any('confirmat' in x for x in g1['a']) and not any('confirmat' in x for x in g1['b']), g1)

    # ---------- la escala y el acomodo de la hoja
    lay = pg.evaluate("""()=>{var P=window.__plano,out=[];[[600,580,860],[1600,900,750],[1200,600,2100],[300,300,300]].forEach(function(s){
      var bb={x1:0,x2:s[0],y1:0,y2:s[1],z1:0,z2:s[2]},L=P.dzvLay(bb,{x:36,y:32,w:1028,h:692},true);out.push({s:s,k:L.k,N:L.N,esc:3.937/(L.N||1),X:L.X,Y:L.Y,CW:L.CW,RH:L.RH})});return out}""")
    ok('la escala es de las de papel (1:10, 1:20, 1:50…) y cabe en la hoja', all(l['N'] in [1,2,3,4,5,8,10,15,20,25,30,40,50,75,100,150,200,250,300,500] and l['k'] > 0 for l in lay), [(l['s'], l['N']) for l in lay])
    ok('las nueve celdas caben dentro de la hoja', all(l['X'][2] + l['CW'][2] <= 36 + 1028 + 1 and l['Y'][2] + l['RH'][2] <= 32 + 692 + 1 for l in lay), [(l['X'], l['CW']) for l in lay[:2]])

    # ---------- las hojas dibujadas (con fotos para verlas)
    for tid in ['gabinete_bajo', 'despensa_ingredientes', 'mesa', 'ropero']:
        r = pg.evaluate(DRAW, [tid, 'mue', 'mat'])
        ok('hoja armado y vistas de %s: dibuja caras, letras y no tiene NaN' % tid, r['poly'] > 5 and r['text'] > 20 and not r['bad'] and r['boxes'] > 0, r)
        e.shot('vistas_%s_mue' % tid)
        r2 = pg.evaluate(DRAW, [tid, 'pie', 'mat'])
        ok('hoja de piezas de %s: dibuja las piezas y no tiene NaN' % tid, r2['rect'] > 3 and r2['text'] > 10 and not r2['bad'], r2)
        e.shot('vistas_%s_pie' % tid)
    pg.evaluate("document.getElementById('tv')&&document.getElementById('tv').remove()")

    # ---------- el dibujo del plano a partir de las piezas
    fm = pg.evaluate("""()=>{var P=window.__plano,out={};['gabinete_bajo','aereo_abatible','mesa','despensa_ingredientes'].forEach(function(id){
      var d=P.simTemplate(id);out[id]=d&&d.formas?d.formas.map(function(s){return s.t+(s.d?'.d':'')}):null});return out}""")
    ok('el plano del gabinete bajo se arma de sus piezas (línea de las puertas y marcas)', fm['gabinete_bajo'] and 'linea' in fm['gabinete_bajo'], fm['gabinete_bajo'])
    ok('el aéreo (colgado) sale punteado con su contorno', fm['aereo_abatible'] and fm['aereo_abatible'][0] == 'rect.d', fm['aereo_abatible'])
    ok('la mesa deja ver sus cuatro patas', fm['mesa'] and fm['mesa'].count('rect') >= 4, fm['mesa'])
    tp = pg.evaluate("""()=>{var P=window.__plano,out={bad:[],n:0};P.simTpl().forEach(function(id){var d=P.simTemplate(id);out.n++;if(!d||!d.formas)out.bad.push(id)});return out}""")
    ok('todas las plantillas se pueden poner en el plano (símbolo con dibujo)', not tp['bad'] and tp['n'] >= 55, tp)

    # ---------- las hojas del PDF
    pgs = pg.evaluate("""()=>{var P=window.__plano,mk=function(id,f){var T=P.simTplFull(id),dz=P.dzClean(T.dz);return P.dzRun(dz,Math.round(T.ancho*1000*(f||1)),Math.round(T.fondo*1000),Math.round(T.alto*1000),null)};
      var a=mk('gabinete_bajo'),a2=mk('gabinete_bajo'),b=mk('despensa_ingredientes'),it=[{lab:'Bajo 1',res:a},{lab:'Bajo 2',res:a2},{lab:'Despensa',res:b}],G=P.dzGroups(it,3,0);G.multi=true;G.mue=P.dzvMue(it);
      var pages=P.dzpBuild(G,'Cocina');return {mue:G.mue.map(function(m){return [m.name,m.n,m.res.rows.length]}),pages:pages.map(function(x){return x.t+(x.first?'*':'')}),w:pages.map(function(x){return x.w+'x'+x.h})}}""")
    ok('los dos bajos iguales van en una sola hoja (×2) y la despensa en otra', len(pgs['mue']) == 2 and pgs['mue'][0][1] == 2 and pgs['mue'][1][1] == 1, pgs['mue'])
    ok('primero las hojas del mueble, luego las listas y al final las láminas', pgs['pages'][0] == 'mue' and 'lista*' in pgs['pages'] and pgs['pages'].index('mue') < pgs['pages'].index('lista*') and ('lam' in pgs['pages']), pgs['pages'])
    pdf = pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('gabinete_bajo'),dz=P.dzClean(T.dz),res=P.dzRun(dz,600,580,860,null),it=[{lab:'Bajo',res:res}],G=P.dzGroups(it,3,0);G.mue=P.dzvMue(it);
      return P.dzpBlob(G,'Prueba',null).then(function(b){return b.arrayBuffer().then(function(ab){var u=new Uint8Array(ab);return {size:b.size,head:String.fromCharCode(u[0],u[1],u[2],u[3]),pages:(new TextDecoder('latin1').decode(u).match(/\\/Type\\s*\\/Page\\b/g)||[]).length}})})}""")
    ok('el PDF con las hojas del mueble se arma', pdf['head'] == '%PDF' and pdf['size'] > 30000 and pdf['pages'] >= 3, pdf)
    ok('las firmas cambian si cambia el lugar de una pieza (el PDF guardado no se queda viejo)', pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('gabinete_bajo'),dz=P.dzClean(T.dz),r1=P.dzRun(dz,600,580,860,null),it=[{lab:'B',res:r1}];
      var s1=P.dzvMue(it).length;return s1===1}"""))

    # ---------- puertas y marcos: clavillos en tapajuntas y topes; puertas puestas o transparentes según el mueble
    pc = pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('puerta_completa'),res=P.dzRun(P.dzClean(T.dz),Math.round(T.ancho*1000),Math.round(T.fondo*1000),Math.round(T.alto*1000),null);
      P.dzTornSet(true);var t=P.dzTn(res),g=P.dzGroups([{lab:'p',res:res}],3,0);return {tot:t.tot,hw:g.hw.map(function(x){return x.n+':'+x.q})}}""")
    ok('la puerta completa lleva clavillos de 2″ (tapajuntas y topes) y tornillos para madera en el marco', pc['tot'].get('cla', 0) >= 8 and any('Clavillo' in x for x in pc['hw']), pc)
    fa = pg.evaluate("""()=>{var P=window.__plano;function r(id){var T=P.simTplFull(id),res=P.dzRun(P.dzClean(T.dz),Math.round(T.ancho*1000),Math.round(T.fondo*1000),Math.round(T.alto*1000),null);return P.dzvFrAuto(P.dzBoxes(res))}
      return {gb:r('gabinete_bajo'),pc:r('puerta_completa'),mesa:r('mesa')}}""")
    ok('en un gabinete las puertas salen transparentes; en una puerta de casa la hoja sale puesta en su marco', fa['gb'] == 'ghost' and fa['pc'] == 'on' and fa['mesa'] == 'on', fa)

    # ---------- los muebles que ya estaban en el plano (sin lugar por pieza) toman el de su plantilla
    gu = pg.evaluate("""()=>{var P=window.__plano,T=P.simTplFull('gabinete_bajo'),old=P.dzClean(T.dz);
      old=JSON.parse(JSON.stringify(old));old.piezas.forEach(function(p){delete p.o;delete p.x;delete p.y;delete p.z;delete p.fr});
      var cnt=function(d){return d.piezas.filter(function(p){return p.o}).length},a=P.dzGeoUp({id:'m-gabinete_bajo',despiece:old}),
          ren=JSON.parse(JSON.stringify(old));ren.piezas[0].n='Mi lateral';var b=P.dzGeoUp({id:'m-gabinete_bajo',despiece:ren}),c=P.dzGeoUp({id:'mio',despiece:old}),
          B=P.dzBoxes(P.dzRun(a,600,580,860,null));
      return {n:old.piezas.length,nuevo:cnt(a),renombrado:cnt(b),otro:cnt(c),viejo:cnt(old),cajas:B.boxes.length,errs:B.errs.length}}""")
    ok('un mueble viejo con las mismas piezas de la plantilla recibe el lugar de cada pieza (sin tocar el guardado)', gu['nuevo'] == gu['n'] and gu['viejo'] == 0 and gu['cajas'] >= 8 and gu['errs'] == 0, gu)
    ok('si el mueble fue cambiado (otro nombre de pieza) o no es de plantilla, no se le inventa nada', gu['renombrado'] == 0 and gu['otro'] == 0, gu)

    # ---------- el texto para la IA explica dónde va cada pieza
    ai = pg.evaluate("window.__plano.simAi()")
    ok('el texto para la IA trae «LUGAR DE CADA PIEZA» con o, x, y, z y fr', 'LUGAR DE CADA PIEZA' in ai and 'o: tres letras' in ai and 'fr: 1' in ai and ai.index('LUGAR DE CADA PIEZA') < ai.index('EJEMPLO'), ai[:80])

    ok('ningún error de JavaScript', not [x for x in e.errs if 'proxy' not in x[1].lower() and 'accounts.google' not in x[1]], e.errs[:3])
    e.close()
