import sys, json, re; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from common import *
def ok(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if extra != '' else ''))

# Revisa el lugar de cada pieza de cada plantilla de mueble, con tres medidas distintas:
#  - todas las piezas tienen lugar y las fórmulas no dan error
#  - nada se sale del ancho, fondo y alto del mueble (las puertas pueden sobresalir hacia el frente, hasta 40 mm)
#  - ninguna pieza se mete dentro de otra (menos las que ya vienen así en la lista de cortes)
#  - todo el mueble queda unido: ninguna pieza flota sola
CHECK = """(id)=>{
  var P=window.__plano,T=P.simTplFull(id),out={id:id,n:T.n,vars:[]},raw=T.dz;
  var dz=P.dzClean(raw);
  if(!dz){out.err='no se pudo limpiar';return out}
  var sizes=[[T.ancho*1000,T.fondo*1000,T.alto*1000],[T.ancho*1000*1.35,T.fondo*1000*1.2,T.alto*1000*1.1],[Math.max(T.ancho*1000*0.8,250),Math.max(T.fondo*1000*0.9,150),T.alto*1000]];
  sizes.forEach(function(sz){
    var an=Math.round(sz[0]),fo=Math.round(sz[1]),al=Math.round(sz[2]),res=P.dzRun(dz,an,fo,al,null),B=P.dzBoxes(res),v={an:an,fo:fo,al:al,errs:res.errs.concat(B.errs),nogeo:B.nogeo.map(function(ri){return res.rows[ri].n}),out:[],ov:[],iso:[],nb:B.boxes.length};
    var bb=B.bb,TOL=1,GAP=3.5;
    if(bb){
      if(bb.x1<-TOL||bb.x2>an+TOL)v.out.push('ancho '+Math.round(bb.x1)+'..'+Math.round(bb.x2)+' de '+an);
      if(bb.y1<-40-TOL||bb.y2>fo+TOL)v.out.push('fondo '+Math.round(bb.y1)+'..'+Math.round(bb.y2)+' de '+fo);
      if(bb.z1<-TOL||bb.z2>al+TOL)v.out.push('alto '+Math.round(bb.z1)+'..'+Math.round(bb.z2)+' de '+al);
    }
    var bx=B.boxes,i,j,seen={};
    bx.forEach(function(b){
      if(!(b.x2-b.x1>0.4&&b.y2-b.y1>0.4&&b.z2-b.z1>0.4))v.out.push('sin grueso: '+b.n);
      if(!isFinite(b.x1+b.x2+b.y1+b.y2+b.z1+b.z2))v.out.push('NaN: '+b.n);
    });
    for(i=0;i<bx.length;i++)for(j=i+1;j<bx.length;j++){
      var a=bx[i],b=bx[j],dx=Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1),dy=Math.min(a.y2,b.y2)-Math.max(a.y1,b.y1),dz2=Math.min(a.z2,b.z2)-Math.max(a.z1,b.z1);
      if(dx>0.6&&dy>0.6&&dz2>0.6){var k=[a.n,b.n].sort().join(' × ');if(!seen[k]){seen[k]=1;v.ov.push(k+' ('+Math.round(dx)+'×'+Math.round(dy)+'×'+Math.round(dz2)+')')}}
    }
    /* unido: un solo grupo si se toca con 1 mm de margen */
    var par=bx.map(function(_,ix){return ix});
    function f(x){while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x}
    for(i=0;i<bx.length;i++)for(j=i+1;j<bx.length;j++){
      var a2=bx[i],b2=bx[j];
      if(Math.min(a2.x2,b2.x2)-Math.max(a2.x1,b2.x1)>=-GAP&&Math.min(a2.y2,b2.y2)-Math.max(a2.y1,b2.y1)>=-GAP&&Math.min(a2.z2,b2.z2)-Math.max(a2.z1,b2.z1)>=-GAP)par[f(i)]=f(j);
    }
    var comp={};bx.forEach(function(b,ix){var r=f(ix);(comp[r]=comp[r]||[]).push(b.n+(b.ci>0?'#'+(b.ci+1):''))});
    var keys=Object.keys(comp);
    if(keys.length>1){keys.sort(function(p,q){return comp[q].length-comp[p].length});v.iso=keys.slice(1).map(function(k){return comp[k].slice(0,3).join(',')})}
    v.rows=res.rows.length;v.q=res.rows.reduce(function(a,r){return a+r.q},0);
    out.vars.push(v);
  });
  return out;
}"""

# lo que ya viene encimado en la lista de cortes de esas plantillas (la tapa va encima de los laterales de la lista, el divisor cruza las repisas)
ALLOW = {
    'cajonera': ['Lateral × Tapa'],
    'mesa_noche': ['Lateral × Tapa', 'Fondo × Tapa'],
    'mueble_tv': ['Lateral × Tapa', 'Fondo × Tapa'],
    'ropero': ['Divisor × Repisa'],
    # los paneles y los vidrios entran en la ranura de los largueros y travesaños
    'puerta_tablero': ['Larguero × Panel', 'Panel × Travesaño inferior', 'Panel × Travesaño medio', 'Panel × Travesaño superior'],
    'puerta_vidrio': ['Larguero × Vidrio', 'Travesaño inferior × Vidrio', 'Travesaño superior × Vidrio'],
    'puerta_mueble_shaker': ['Larguero × Panel', 'Panel × Travesaño'],
    'ventana_madera': ['Larguero de la hoja × Vidrio', 'Travesaño de la hoja × Vidrio'],
}

# lo que va sobre guías y flota a propósito
FLOTA = {'bajo_especiero': ['Bandeja del especiero'], 'despensero_extraible': ['Bandeja extraíble']}

with sync_playwright() as p:
    e = Ed(p, mobile=True, w=390, h=844).open(900)
    pg = e.pg
    pg.evaluate("window.__plano.blank()"); pg.wait_for_timeout(150)
    ids = pg.evaluate("window.__plano.simTpl()")
    cats = pg.evaluate("window.__plano.simTplCat()")
    catlist = pg.evaluate("window.__plano.simCats()")
    ok('hay más de 55 plantillas (había 15)', len(ids) >= 55, len(ids))
    ok('«Puertas y marcos» es una categoría con 9 o más plantillas', 'Puertas y marcos' in catlist and sum(1 for i in ids if cats.get(i) == 'Puertas y marcos') >= 9, [i for i in ids if cats.get(i) == 'Puertas y marcos'])
    ok('los ids no se repiten', len(set(ids)) == len(ids), [i for i in ids if ids.count(i) > 1])
    ok('todas las plantillas tienen una categoría que existe', all(cats.get(i) in catlist for i in ids), [i for i in ids if cats.get(i) not in catlist])
    for need in ['puerta_completa', 'marco_puerta', 'tapajuntas_puerta', 'puerta_lisa', 'puerta_tambor', 'puerta_tablero', 'puerta_vidrio', 'puerta_mueble_shaker', 'ventana_madera', 'puerta_closet_corrediza', 'bajo_menaje', 'alacena_ingredientes', 'despensa_ingredientes', 'bajo_especiero', 'especiero_pared', 'despensero_extraible', 'cama_base', 'comoda', 'aparador', 'archivero', 'mostrador', 'botiquin']:
        ok('existe la plantilla ' + need, need in ids)
    bad_total = 0
    for tid in ids:
        r = pg.evaluate("(" + CHECK + ")('" + tid + "')")
        if r.get('err'):
            ok('plantilla ' + tid + ' limpia', False, r['err']); bad_total += 1; continue
        probs = []
        for v in r['vars']:
            tag = '%dx%dx%d' % (v['an'], v['fo'], v['al'])
            for x in v['errs'][:3]: probs.append(tag + ' error: ' + x)
            for x in v['nogeo'][:3]: probs.append(tag + ' sin lugar: ' + x)
            for x in v['out'][:3]: probs.append(tag + ' fuera: ' + x)
            for x in v['ov']:
                base = x.split(' (')[0]
                if base not in ALLOW.get(tid, []): probs.append(tag + ' encimadas: ' + x)
            for x in v['iso'][:3]:
                if not any(x.startswith(a) for a in FLOTA.get(tid, [])): probs.append(tag + ' suelta: ' + x)
            if v['nb'] != v['q']: probs.append(tag + ' cajas %d y piezas %d' % (v['nb'], v['q']))
        ok('%s (%s): piezas con lugar, dentro de sus medidas, sin encimarse y unidas' % (tid, r['n']), not probs, probs[:6])
        if probs: bad_total += 1
    ok('ninguna plantilla con problemas', bad_total == 0, bad_total)
    errs = [x for x in e.errs if 'agent-proxy' not in x and 'accounts.google' not in x]
    ok('sin errores de JavaScript', not errs, errs[:3])
