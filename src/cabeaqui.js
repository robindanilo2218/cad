/* ================= ¿QUÉ CABE AQUÍ? =================
   Tocas un hueco (contra una pared, entre dos muebles o debajo de la cama alta) y salen los muebles que caben, ya a la medida: cada uno
   con su ancho mínimo y máximo, su fondo, lo libre que pide al frente y en qué cuartos se usa. No tapa el paso de las puertas y avisa si
   tapa una ventana o un apagador. Se mide en metros desde la esquina de arriba a la izquierda del cuarto; no usa internet ni IA. */

/* [clave, ancho mín, ancho máx, fondo, alto, alto mín, libre al frente, pegado a pared, colgado a, cuartos]
   «m:» = mueble con despiece (se ajusta a la medida), «o:» = pieza de siempre (medida fija, se toma del catálogo) */
var QC_LISTA=[
  ["m:closet_colgador",.5,1.6,.55,2.2,1.2,.6,1,0,"dorm closet bajo"],
  ["m:closet_repisas",.4,1.2,.5,2.2,.9,.5,1,0,"dorm closet bajo"],
  ["m:closet_cajones",.5,1.2,.55,1,.7,.6,1,0,"dorm closet bajo"],
  ["m:closet_combinado",1.4,3,.6,2.4,1.6,.7,1,0,"dorm closet"],
  ["m:closet_pantalonero",.4,.8,.55,1.2,.9,.6,1,0,"closet dorm bajo"],
  ["m:zapatero_puertas",.5,1.4,.3,1.1,.8,.5,1,0,"dorm closet sala bajo"],
  ["m:zapatero_abierto",.5,1.4,.3,.9,.7,.4,1,0,"closet sala bajo"],
  ["m:comoda",.6,1.6,.45,.9,.7,.6,1,0,"dorm bajo"],
  ["m:tocador",.7,1.4,.45,.75,.75,.6,1,0,"dorm bajo"],
  ["m:baul",.6,1.4,.4,.45,.4,.2,1,0,"dorm bajo"],
  ["m:cama_cajones",.9,1.6,1.9,.4,.4,.5,1,0,"dorm"],
  ["m:librero_puertas",.6,1.6,.35,1.8,1,.5,1,0,"sala oficina dorm bajo"],
  ["m:estanteria",.5,2,.4,2,.9,.4,1,0,"sala oficina closet lavan bajo"],
  ["m:aparador",.9,2,.45,.85,.7,.6,1,0,"comedor sala"],
  ["m:vitrina",.6,1.2,.4,1.8,1.4,.6,1,0,"comedor sala"],
  ["m:banca_entrada",.6,1.6,.35,.45,.4,.4,1,0,"sala"],
  ["m:consola",.6,1.4,.3,.8,.7,.4,1,0,"sala"],
  ["m:mueble_tv_puertas",1.2,2.4,.4,.55,.5,.6,1,0,"sala dorm bajo"],
  ["m:archivero",.4,.5,.6,1.05,1,.6,1,0,"oficina bajo"],
  ["m:escritorio_cajonera",1,2,.6,.75,.75,.6,1,0,"oficina dorm bajo"],
  ["m:aereo_abierto",.4,1.4,.3,.6,.4,0,1,1.4,"cocina dorm oficina lavan bajo"],
  ["m:bano_colgado",.5,1.4,.46,.5,.5,.55,1,.35,"bano"],
  ["m:columna_bano",.3,.5,.3,1.5,1.2,.5,1,0,"bano"],
  ["m:bajo_cajon_puertas",.4,1.2,.58,.86,.86,.9,1,0,"cocina"],
  ["m:bajo_cubiertos",.4,.9,.58,.86,.86,.9,1,0,"cocina"],
  ["m:bajo_menaje",.6,1.2,.58,.86,.86,.9,1,0,"cocina"],
  ["m:bajo_basurero",.35,.55,.58,.86,.86,.9,1,0,"cocina"],
  ["m:bajo_botellero",.15,.3,.58,.86,.86,.9,1,0,"cocina"],
  ["m:bajo_especiero",.12,.25,.58,.86,.86,.9,1,0,"cocina"],
  ["m:despensa_ingredientes",.4,1,.58,2.1,1.6,.8,1,0,"cocina"],
  ["m:columna_cajones",.4,.9,.58,2.1,1.6,.8,1,0,"cocina"],
  ["m:escobero",.3,.6,.58,2.1,1.6,.6,1,0,"cocina lavan"],
  ["o:camas",0,0,0,0,0,.5,1,0,"dorm"],
  ["o:cama",0,0,0,0,0,.6,1,0,"dorm"],
  ["o:camaq",0,0,0,0,0,.6,1,0,"dorm"],
  ["o:mesanoc",0,0,0,0,0,.3,1,0,"dorm bajo"],
  ["o:sofa",0,0,0,0,0,.6,1,0,"sala bajo"],
  ["o:sofa2",0,0,0,0,0,.6,1,0,"sala dorm bajo"],
  ["o:sillon",0,0,0,0,0,.5,0,0,"sala dorm bajo"],
  ["o:mesacen",0,0,0,0,0,.4,0,0,"sala"],
  ["o:mesa",0,0,0,0,0,.6,0,0,"comedor"],
  ["o:sillaof",0,0,0,0,0,.2,0,0,"oficina bajo"],
  ["o:puff",0,0,0,0,0,.2,0,0,"sala dorm bajo"],
  ["o:planta",0,0,0,0,0,0,0,0,"sala dorm oficina comedor"],
  ["o:ref",0,0,0,0,0,.9,1,0,"cocina"],
  ["o:est",0,0,0,0,0,.9,1,0,"cocina"],
  ["o:fre",0,0,0,0,0,.9,1,0,"cocina"],
  ["o:inod",0,0,0,0,0,.6,1,0,"bano"],
  ["o:lava",0,0,0,0,0,.6,1,0,"bano"],
  ["o:duch",0,0,0,0,0,.6,1,0,"bano"],
  ["o:lav",0,0,0,0,0,.6,1,0,"lavan"],
  ["o:sec",0,0,0,0,0,.6,1,0,"lavan"],
  ["o:pila",0,0,0,0,0,.6,1,0,"lavan"]
];
var QC_CUARTOS=[["dorm",/dorm|rec[aá]m|habit|cuarto|loft|airbnb|estudio|monoam/],["cocina",/cocin/],["bano",/ba[ñn]o|sanit|wc|aseo/],["sala",/sala|estar|living/],
  ["comedor",/comedor/],["oficina",/ofic|estudio|despacho/],["lavan",/lavan|lava|patio de serv/],["closet",/closet|vestidor|bodega/]];
var QC={p:null,res:null,filtro:"todo"};

function qcArm(){
  if(detAct()){toast("En una hoja de detalle no se ponen muebles.","Ir al nivel",detIr);return}
  setTool("qc");setHint("Toca el hueco: entre muebles, contra una pared o debajo de la cama alta");
}
function qcTipos(n){
  n=String(n||"").toLowerCase();
  var out=QC_CUARTOS.filter(function(c){return c[1].test(n)}).map(function(c){return c[0]});
  return out;
}

/* ---------- el espacio: paredes, puertas, muebles y ventanas como rectángulos (m) ---------- */
function qcMundo(p){
  var ppm=S.ppm,inf=null,lf=null,X0,Y0,B,M={ob:[],paredes:[],vent:[],sw:[],objs:[]},half=cotaHalf()/ppm;
  ambList().forEach(function(q){if(!inf&&rmIn(q.poly,p.x,p.y))inf=q});
  if(inf){var bb=rmBB(inf.poly);X0=bb.x0;Y0=bb.y0;B=[0,0,(bb.x1-bb.x0)/ppm,(bb.y1-bb.y0)/ppm]}
  else{X0=p.x-4*ppm;Y0=p.y-4*ppm;B=[0,0,8,8]}
  M.x0=X0;M.y0=Y0;M.B=B;M.inf=inf;M.nombre=inf?inf.r.n:"";M.techo=inf&&inf.ht?inf.ht:(S.par.ht||2.6);
  M.p=[(p.x-X0)/ppm,(p.y-Y0)/ppm];
  function m(x,y){return[(x-X0)/ppm,(y-Y0)/ppm]}
  /* paredes (las inclinadas, por pedacitos) */
  S.walls.forEach(function(w){
    var g=wallGeom(w),a,b,n,i,q1,q2,r;
    if(!g||g.L<2)return;
    a=m(g.A.x,g.A.y);b=m(g.B.x,g.B.y);
    n=(Math.abs(g.ux)<.02||Math.abs(g.uy)<.02)?1:Math.min(60,Math.ceil(g.L/ppm/.15));
    for(i=0;i<n;i++){
      q1=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];q2=[a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n];
      r=[Math.min(q1[0],q2[0])-half,Math.min(q1[1],q2[1])-half,Math.max(q1[0],q2[0])+half,Math.max(q1[1],q2[1])+half];
      M.ob.push({r:r,z0:0,z1:9,pared:1});M.paredes.push(r);
    }
  });
  /* puertas: el abanico de la hoja (o 60 cm de paso) por donde abre, y 60 cm del otro lado; ventanas: dónde y desde qué altura */
  S.wins.forEach(function(v){
    var s=winSpan(v),hz,a,b,c,lado=0,w,d,k;
    if(!s)return;
    hz=Math.abs(s.uy)<.05;if(!hz&&Math.abs(s.ux)>.05)return;
    a=m(s.x1,s.y1);b=m(s.x2,s.y2);
    if(!winIsDoor(v)){M.vent.push({h:hz,c:hz?a[1]:a[0],a:Math.min(hz?a[0]:a[1],hz?b[0]:b[1]),b:Math.max(hz?a[0]:a[1],hz?b[0]:b[1]),sill:winAn(v)});return}
    w=s.len/ppm;c=hz?a[1]:a[0];k=winKind(v);
    if(k==="d"){var lv=doorLeaf(v,s),px=m(lv.Hx+(lv.Ex-lv.Hx)*.7,lv.Hy+(lv.Ey-lv.Hy)*.7);lado=(hz?px[1]:px[0])>c?1:-1}
    [-1,1].forEach(function(sg){
      d=sg===lado?w:.6;
      var lo=Math.min(hz?a[0]:a[1],hz?b[0]:b[1]),hi=Math.max(hz?a[0]:a[1],hz?b[0]:b[1]),e0=c+(sg>0?0:-d),e1=c+(sg>0?d:0);
      M.ob.push({r:hz?[lo,e0,hi,e1]:[e0,lo,e1,hi],z0:0,z1:2.1,puerta:1});
    });
  });
  S.syms.forEach(function(q){if(q.t==="sw")M.sw.push(m(q.x,q.y))});
  /* ¿el dedo está bajo una cama alta? entonces el espacio es el de abajo */
  (S.objs||[]).forEach(function(o){
    var ud=UD[o.t],res,bj,an,fo,R;
    if(lf||!ud||!ud.despiece||!ud.despiece.bajo||!obHit(o,p,0))return;
    res=dzRunOf(o,ud);bj=res.bajo;if(!bj)return;
    an=res.env.an;fo=res.env.fo;
    R=acGiro((bj.x0-an/2)/1000,(fo/2-bj.y1)/1000,(bj.x1-an/2)/1000,(fo/2-bj.y0)/1000,(o.x-X0)/ppm,(o.y-Y0)/ppm,normRot(o.rot||0));
    if(M.p[0]>=R[0]&&M.p[0]<=R[2]&&M.p[1]>=R[1]&&M.p[1]<=R[3])lf={o:o,res:res,bajo:bj,R:R};     // el toque cae en el hueco (no en la escalera)
  });
  if(lf){
    var o=lf.o,bj=lf.bajo,an=lf.res.env.an,fo=lf.res.env.fo,rot=normRot(o.rot||0),cx=(o.x-X0)/ppm,cy=(o.y-Y0)/ppm,R=lf.R;
    M.loft=lf;M.techo=bj.h/1000;M.nombre="Debajo de "+obName(o);
    M.B=[Math.max(M.B[0],R[0]),Math.max(M.B[1],R[1]),Math.min(M.B[2],R[2]),Math.min(M.B[3],R[3])];
    /* el fondo y el costado izquierdo de la cama alta hacen de pared (ahí se arriman los muebles) */
    [acGiro(-an/2000,-fo/2000-.01,(bj.x1-an/2)/1000,-fo/2000+(fo-bj.y1)/1000,cx,cy,rot),acGiro(-an/2000-.01,-fo/2000,-an/2000+bj.x0/1000,fo/2000,cx,cy,rot)].forEach(function(r){M.paredes.push(r)});
  }
  /* los demás muebles (cada uno con la altura que ocupa) */
  (S.objs||[]).forEach(function(o){
    if(lf&&o===lf.o)return;
    if(ambPlana(o)||o.t==="vano")return;
    var P=acPieza(o,{x0:X0,y0:Y0});
    acRects(P,P.x,P.y,P.rot).forEach(function(r){M.ob.push({r:r,z0:P.az,z1:P.az+P.ht,obj:o})});
    M.objs.push(o);
  });
  return M;
}

/* los rectángulos libres más grandes que contienen el punto */
function qcRects(obs,B,p){
  var xs=[B[0],B[2]],out=[],i,j,k,L,R,top,bot,ok,r,E=.004;
  obs.forEach(function(q){[q[0],q[2]].forEach(function(x){if(x>B[0]&&x<B[2])xs.push(x)})});
  xs.sort(function(a,b){return a-b});
  xs=xs.filter(function(x,i){return!i||x-xs[i-1]>E});
  for(i=0;i<xs.length;i++){
    L=xs[i];if(L>p[0]+E)break;
    for(j=xs.length-1;j>i;j--){
      R=xs[j];if(R<p[0]-E||R-L<.1)break;
      top=B[1];bot=B[3];ok=true;
      for(k=0;k<obs.length;k++){
        r=obs[k];
        if(r[2]<=L+E||r[0]>=R-E)continue;
        if(r[3]<=p[1]+E)top=Math.max(top,r[3]);else if(r[1]>=p[1]-E)bot=Math.min(bot,r[1]);else{ok=false;break}
      }
      if(!ok||bot-top<.1)continue;
      if(!out.some(function(q){return q[0]<=L+E&&q[1]<=top+E&&q[2]>=R-E&&q[3]>=bot-E}))out.push([L,top,R,bot]);
    }
  }
  return out;
}
/* qué parte del lado trasero (de a a b) se apoya en algo: 1 = toda contra pared; los muebles vecinos cuentan la mitad */
function qcApoyo(M,obs,side,line,a,b){
  var hz=side==="u"||side==="d",n=12,i,t,pt,hit=0;
  for(i=0;i<n;i++){
    t=a+(b-a)*(i+.5)/n;
    pt=hz?[t,line+(side==="u"?-.02:.02)]:[line+(side==="l"?-.02:.02),t];
    if(M.paredes.some(function(r){return pt[0]>=r[0]-.005&&pt[0]<=r[2]+.005&&pt[1]>=r[1]-.005&&pt[1]<=r[3]+.005}))hit+=1;
    else if(obs.some(function(q){var r=q.r;return q.obj&&pt[0]>=r[0]&&pt[0]<=r[2]&&pt[1]>=r[1]&&pt[1]<=r[3]}))hit+=.6;
  }
  return hit/n;
}
/* la ficha de cada cosa de la lista: nombre y medidas reales */
function qcEntrada(e){
  var k=e[0],tipo=k.charAt(0),id=k.slice(2),t,d;
  if(tipo==="m"){
    t=null;SIM_TPL.forEach(function(x){if(x.id===id)t=x});
    if(!t)return null;
    return{k:k,id:id,n:t.n,min:e[1],max:e[2],d:e[3],ht:e[4],hmin:e[5],front:e[6],back:e[7],az:e[8],rooms:e[9].split(" ")};
  }
  if(!OB_T[id]&&!(MBC&&MBC[id]))return null;
  d=medDim(id);
  var hc=alzObH({t:id,o:1});
  return{k:k,id:id,n:d.n,min:d.w,max:d.w,d:d.h,ht:hc,hmin:hc,front:e[6],back:e[7],az:alzAzDef(id),rooms:e[9].split(" "),fijo:1};
}

/* a cuántos metros del dedo queda algo puesto en ese rectángulo (0 = debajo del dedo) */
function qcLejos(r,p){return Math.hypot(Math.max(0,r[0]-p[0],p[0]-r[2]),Math.max(0,r[1]-p[1],p[1]-r[3]))}
function qcCaja(side,line,s,w,d){
  return side==="u"?[s,line,s+w,line+d]:side==="d"?[s,line-d,s+w,line]:side==="l"?[line,s,line+d,s+w]:[line-d,s,line,s+w];
}
/* prueba cada cosa en cada hueco, con la espalda en cada lado; devuelve lo mejor de cada una, de mejor a peor */
function qcBuscar(M){
  var tipos=qcTipos(M.nombre),bajo=!!M.loft,cache={},out=[];
  QC_LISTA.forEach(function(e,orden){
    var E=qcEntrada(e),ht,z0,z1,key,obs,rects,best=null;
    if(!E)return;
    if(bajo&&E.rooms.indexOf("bajo")<0)return;
    ht=E.ht;z0=E.az||0;
    if(ht+z0>M.techo-.01){ht=M.techo-.01-z0;if(E.fijo||ht<E.hmin)return}
    z1=z0+ht;
    obs=M.ob.filter(function(q){return q.z0<z1-.02&&z0<q.z1-.02});
    key=z0.toFixed(2)+"|"+z1.toFixed(2);
    rects=cache[key]||(cache[key]=qcRects(obs.map(function(q){return q.r}),M.B,M.p));
    rects.forEach(function(r){
      ["u","d","l","r"].forEach(function(side){
        var hz=side==="u"||side==="d",a0=hz?r[0]:r[1],a1=hz?r[2]:r[3],along=a1-a0,across=hz?r[3]-r[1]:r[2]-r[0],w,s,t,line,ap,fr,sc,vent=false,apag=false;
        if(along<E.min-.006||across<E.d-.006)return;
        w=Math.min(E.max,Math.floor(along*100+.6)/100);
        if(E.fijo)w=E.max;
        w=Math.min(w,along);
        t=hz?M.p[0]:M.p[1];
        if(w>=along-.011)s=a0;
        else{
          s=clamp(t-w/2,a0,a1-w);
          if(s-a0<.18)s=a0;else if(a1-s-w<.18)s=a1-w;
        }
        line=side==="u"?r[1]:(side==="d"?r[3]:(side==="l"?r[0]:r[2]));
        ap=E.back?qcApoyo(M,obs,side,line,s,s+w):0;
        if(E.back&&ap<.45)return;
        fr=across-E.d;
        M.vent.forEach(function(v){
          if(v.h!==hz||Math.abs(v.c-line)>.35)return;
          if(Math.min(v.b,s+w)-Math.max(v.a,s)>.05&&z1>v.sill+.03)vent=true;
        });
        if(vent)return;       // no se ofrece nada que tape una ventana
        if(z1>1.15)M.sw.forEach(function(q){
          var u=hz?q[0]:q[1],v=hz?q[1]:q[0];
          if(u>s-.02&&u<s+w+.02&&Math.abs(v-line)<.3)apag=true;
        });
        sc=(tipos.some(function(x){return E.rooms.indexOf(x)>=0})?4:(tipos.length?0:1))+ap*2+Math.min(1,E.front?fr/E.front:1)*1.5+(w/along)*1.6+Math.min(1,w*E.d/1.2)-(apag?1.5:0)-(fr+.01<E.front?1.5:0)-orden/400;
        sc-=Math.min(4,qcLejos(qcCaja(side,line,s,w,E.d),M.p)*2);      // gana lo que queda donde se tocó
        if(!best||sc>best.sc)best={E:E,w:w,d:E.d,ht:ht,az:z0,side:side,s:s,line:line,sc:sc,fr:fr,vent:vent,apag:apag,lleno:w>=along-.011,cabe:along,
          match:tipos.some(function(x){return E.rooms.indexOf(x)>=0})};
      });
    });
    if(best)out.push(best);
  });
  out.sort(function(a,b){return b.sc-a.sc});
  return out;
}
/* el centro (m) y el giro de un mueble puesto con la espalda en ese lado */
function qcSitio(c){
  var h=c.d/2,u=c.s+c.w/2,x,y;
  if(c.side==="u"){x=u;y=c.line+h}else if(c.side==="d"){x=u;y=c.line-h}else if(c.side==="l"){x=c.line+h;y=u}else{x=c.line-h;y=u}
  return{x:x,y:y,rot:DB_ROT[c.side]};
}
/* el símbolo de un mueble con despiece (el de fábrica se guarda en tus muebles la primera vez) */
function qcSimbolo(id){
  var d;
  if(MPK.made[id]&&(d=simFind(MPK.made[id])))return d;
  d=null;SIM.items.forEach(function(x){var t=null;SIM_TPL.forEach(function(q){if(q.id===id)t=q});if(!d&&t&&x.nombre===t.n&&x.despiece)d=x});
  if(d){MPK.made[id]=d.id;return d}
  if(!MPK.tpl[id])MPK.tpl[id]=simTemplate(id);
  return mpKeep({lib:false,tpl:id,d:MPK.tpl[id]});
}
function qcObj(t,x,y,w,d,rot){
  var ppm=S.ppm,o={id:newId("o"),t:t,x:r1(x),y:r1(y),w:r1(w*ppm),h:r1(d*ppm)},r=normRot(rot);
  if(r)o.rot=r;
  if(!S.objs)S.objs=[];
  S.objs.push(o);
  if(UD[t])simPlan(t);
  return o;
}
function qcPoner(M,c){
  var E=c.E,q=qcSitio(c),ppm=S.ppm,t=E.id,o,d;
  if(E.k.charAt(0)==="m"){d=qcSimbolo(E.id);if(!d){toast("No pude traer ese mueble.");return null}t=d.id}
  if(TOOL==="qc")setTool("select");
  o=qcObj(t,M.x0+q.x*ppm,M.y0+q.y*ppm,c.w,c.d,q.rot);
  if(E.k.charAt(0)==="m"){
    if(Math.abs(c.ht-(d.alto||0))>.004)o.ht=simR4(c.ht);
    if(c.az>0||d.col)o.az=Math.round(c.az*100)/100;
  }
  commit();render();selectObj({kind:"obj",id:o.id});
  toast("Puesto: "+obName(o)+" · "+lenTextM(c.w)+" × "+lenTextM(c.d),"Deshacer",function(){undo();render()});
  return o;
}

/* ---------- el loft completo: la cama alta y lo de abajo, como un conjunto ---------- */
/* lo de abajo según la medida de la cama: clóset y cajonera de frente, el escritorio a la derecha mirando hacia la escalera y repisas.
   [mueble, x0, y0, x1, y1 (mm de la cama alta: x desde la izquierda, y desde el frente), giro, alto m (0 = hasta la cama), colgado a m] */
function qcJuego(lc,fo,ab){
  var x1=Math.round(50+(lc-650)*.55),x2=lc-600;
  return[["closet_colgador",50,0,x1,550,0,0,0],["closet_cajones",x1,0,x2,550,0,.75,0],["aereo_abierto",x1,250,x2,550,0,ab-.94,.92],
    ["escritorio_cajonera",x2,50,lc,fo-50,-90,.75,0],["aereo_abierto",x2,50,x2+300,fo-50,-90,.35,1.1]];
}
function qcLoftAbajo(o){
  var ppm=S.ppm,ud=UD[o.t],res=dzRunOf(o,ud),an=res.env.an,fo=res.env.fo,bj=res.bajo,Mp=obMap(o),ab=bj?bj.h/1000:0,fl=o.fl?-1:1,n=0,lc=res.env.lc||an-500;
  if(!bj||lc<1700||fo<1100||ab<1.2)return 0;
  qcJuego(lc,fo,ab).forEach(function(q){
    var giro=q[5],w=giro?(q[4]-q[2])/1000:(q[3]-q[1])/1000,p=giro?(q[3]-q[1])/1000:(q[4]-q[2])/1000,az=q[7],alto,d,c,ob;
    alto=q[6]||Math.floor((ab-.01)*100)/100;
    if(az)alto=Math.min(alto,Math.floor((ab-az-.02)*100)/100);
    if(alto<.3||w<.45)return;
    d=qcSimbolo(q[0]);if(!d)return;
    c=Mp(fl*((q[1]+q[3])/2-an/2)/1000*ppm,(fo/2-(q[2]+q[4])/2)/1000*ppm);
    ob=qcObj(d.id,c[0],c[1],w,p,(o.rot||0)+giro*fl);
    if(Math.abs(alto-(d.alto||0))>.004)ob.ht=simR4(alto);
    if(az||d.col)ob.az=az;
    n++;
  });
  return n;
}
/* en qué hoja está una pieza puesta: sus compañeras y su escala */
function qcHoja(o){
  if((S.objs||[]).indexOf(o)>=0)return{objs:S.objs,ppm:S.ppm};
  var out=null;
  (S.hojas||[]).forEach(function(q,i){if(!out&&i!==S.cur&&(q.objs||[]).indexOf(o)>=0)out={objs:q.objs,ppm:q.ppm||S.ppm}});
  return out;
}
/* los muebles puestos debajo de una cama alta */
function qcDentro(o,H){
  return(H.objs||[]).filter(function(q){var u=UD[q.t];return q!==o&&u&&u.despiece&&!u.despiece.bajo&&obHit(o,q,0)});
}
/* ---------- el conjunto: la cama alta y los muebles de abajo, juntos, para la ficha ----------
   Cada mueble se pasa a las medidas de la cama alta según dónde está y cómo está girado en el plano. */
function qcConjunto(o,res){
  var H,dentro,B,boxes,rows,rot,nombres=[],avisos,ficha,bb=null,an,fo,ppm;
  if(!o||!res||!res.bajo)return null;
  H=qcHoja(o);if(!H)return null;
  dentro=qcDentro(o,H);if(!dentro.length)return null;
  ppm=H.ppm;an=res.env.an;fo=res.env.fo;B=dzBoxes(res);boxes=B.boxes.slice();rows=res.rows.slice();
  rot=(res.rot||[]).filter(function(q){return!/libre/i.test(q.t)}).slice(0,4);
  avisos=(res.avisos||[]).slice();
  var a=-(o.rot||0)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a);
  dentro.forEach(function(q){
    var rq=dzRunOf(q,UD[q.t],ppm),Bq=dzBoxes(rq),base=rows.length,Mq=obMap(q),az=alzObAz(q)*1000,
        rel=normRot((q.rot||0)-(o.rot||0)),lado=Math.abs(Math.abs(rel)-90)<45,x1=1e9,x2=-1e9,y1=1e9,z1=1e9,z2=-1e9,n=obName(q).replace(/\s*\(.*?\)/,"").replace(/ de cocina$/,"");
    function pasa(x,y){
      var P=Mq((x-rq.env.an/2)*ppm/1000,(rq.env.fo/2-y)*ppm/1000),dx=P[0]-o.x,dy=P[1]-o.y;
      return[(dx*ca-dy*sa)/ppm*1000+an/2,fo/2-(dx*sa+dy*ca)/ppm*1000];
    }
    function r(v){return Math.round(v*10)/10}
    Bq.boxes.forEach(function(b){
      var p=pasa(b.x1,b.y1),s=pasa(b.x2,b.y2),c={},k;
      for(k in b)c[k]=b[k];
      c.ri=base+b.ri;c.x1=r(Math.min(p[0],s[0]));c.x2=r(Math.max(p[0],s[0]));c.y1=r(Math.min(p[1],s[1]));c.y2=r(Math.max(p[1],s[1]));
      c.z1=b.z1+az;c.z2=b.z2+az;
      if(lado&&c.o)c.o=c.o.replace(/x/g,"_").replace(/y/g,"x").replace(/_/g,"y");
      delete c.bx;delete c.w;delete c.sx;
      boxes.push(c);
      if(!b.dib){x1=Math.min(x1,c.x1);x2=Math.max(x2,c.x2);y1=Math.min(y1,c.y1);z1=Math.min(z1,c.z1);z2=Math.max(z2,c.z2)}
    });
    rows=rows.concat(rq.rows);
    if(x2>x1&&rot.length<9&&!nombres.some(function(m){return m===n}))rot.push({t:n,p:[(x1+x2)/2,y1,z1+(z2-z1)*.62],r:0});
    nombres.push(n);
    if(z2>res.bajo.h+2&&z1<res.bajo.h)avisos.push(n+" no cabe debajo: llega a "+dzLen(Math.round(z2))+" y hay "+dzLen(res.bajo.h)+" libres.");
  });
  boxes.forEach(function(b){
    if(!bb)bb={x1:b.x1,x2:b.x2,y1:b.y1,y2:b.y2,z1:b.z1,z2:b.z2};
    else{bb.x1=Math.min(bb.x1,b.x1);bb.x2=Math.max(bb.x2,b.x2);bb.y1=Math.min(bb.y1,b.y1);bb.y2=Math.max(bb.y2,b.y2);bb.z1=Math.min(bb.z1,b.z1);bb.z2=Math.max(bb.z2,b.z2)}
  });
  ficha=[];
  (res.ficha||[]).forEach(function(f){
    ficha.push(f);
    if(/libre/i.test(f[0])){
      var cnt={},ord=[];nombres.forEach(function(n){if(!cnt[n]){cnt[n]=0;ord.push(n)}cnt[n]++});
      ficha.push(["Debajo",ord.map(function(n){return(cnt[n]>1?cnt[n]+" × ":"")+n}).join(", ")]);
    }
  });
  var out={},k;for(k in res)out[k]=res[k];
  out.rows=rows;out.avisos=avisos;out.ficha=ficha;out.rot=rot;out.B={boxes:boxes,errs:B.errs,nogeo:[],bb:bb};
  return out;
}
/* ¿cabe un loft aquí? 2.6 × 1.5 con la espalda en una pared, la escalera hacia el lado libre (40 cm o más) y 50 cm al frente */
function qcLoftCabe(M){
  if(M.loft||M.techo<2.4)return null;
  var obs=M.ob,best=null,w=2.6,d=1.5;
  qcRects(obs.map(function(q){return q.r}),M.B,M.p).forEach(function(r){
    ["u","d","l","r"].forEach(function(side){
      var hz=side==="u"||side==="d",a0=hz?r[0]:r[1],a1=hz?r[2]:r[3],across=hz?r[3]-r[1]:r[2]-r[0],line,der,dir;
      if(a1-a0<w+.4-.006||across<d+.5-.006)return;
      line=side==="u"?r[1]:(side==="d"?r[3]:(side==="l"?r[0]:r[2]));
      der=acDir(DB_ROT[side],"d");dir=(hz?der[0]:der[1])>0?1:-1;
      /* arrimada a un extremo o al otro; «fl» = en espejo, para que la escalera quede del lado abierto */
      [[a0,dir<0,hz?"l":"u",a0],[a1-w,dir>0,hz?"r":"d",a1]].forEach(function(v){
        var s=v[0],caja=qcCaja(side,line,s,w,d),atras=qcApoyo(M,obs,side,line,s,s+w),
            punta=qcApoyo(M,obs,v[2],v[3],hz?caja[1]:caja[0],hz?caja[3]:caja[2]),sc=atras*2+punta*1.5-qcLejos(caja,M.p)*1.5;
        if(atras<.45)return;
        if(!best||sc>best.sc)best={w:w,d:d,side:side,s:s,line:line,fl:v[1],sc:sc};
      });
    });
  });
  return best;
}
function qcPonerLoft(M,c,todo){
  var d=qcSimbolo("cama_alta"),q=qcSitio(c),ppm=S.ppm,o,n=0,ht;
  if(!d)return;
  if(TOOL==="qc")setTool("select");
  o=qcObj(d.id,M.x0+q.x*ppm,M.y0+q.y*ppm,c.w,c.d,q.rot);
  if(c.fl)o.fl=1;
  /* la altura según el techo: quedan unos 90 cm sobre el colchón (entre 1.83 y 2.23 m de alto total) */
  ht=clamp(Math.floor((M.techo-.575)*100)/100,1.83,2.23);
  if(Math.abs(ht-(d.alto||0))>.004)o.ht=ht;
  if(todo)n=qcLoftAbajo(o);
  commit();render();selectObj({kind:"obj",id:o.id});
  toast(todo&&n?"Loft puesto: cama alta y "+n+" muebles debajo":"Puesta: "+obName(o),"Deshacer",function(){undo();render()});
}

/* ---------- la pantalla ---------- */
function qcOpen(p){
  var M=qcMundo(p),list;
  var en=M.ob.filter(function(q){var r=q.r;return q.z0<.3&&M.p[0]>r[0]+.01&&M.p[0]<r[2]-.01&&M.p[1]>r[1]+.01&&M.p[1]<r[3]-.01});
  if(en.length){
    toast(en.every(function(q){return q.puerta})?"Por ahí pasa la puerta: toca fuera de su paso.":"Ahí ya hay algo: toca un espacio libre.");qcArm();return;
  }
  list=qcBuscar(M);
  SDG.stack=[];sdGo(function(root){return qcView(root,M,list)});
}
function qcView(root,M,list){
  var body=h("div",{class:"sdb"}),loft=qcLoftCabe(M),all=qcRects(M.ob.filter(function(q){return q.z0<.3}).map(function(q){return q.r}),M.B,M.p),big=null,mas=false,otros=false;
  all.forEach(function(r){var a=(r[2]-r[0])*(r[3]-r[1]);if(!big||a>big.a)big={a:a,w:r[2]-r[0],h:r[3]-r[1]}});
  root.appendChild(sdHead("¿Qué cabe aquí?",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(body);
  function draw(){
    var shown,grid,sec;
    body.textContent="";
    body.appendChild(h("p",{class:"sdi",text:(M.nombre?M.nombre+" · ":"")+(big?"hay "+lenTextM(big.w)+" × "+lenTextM(big.h)+" libres":"espacio muy chico")+(M.loft?", con "+lenTextM(M.techo)+" de alto":"")+". Toca un mueble y queda puesto a la medida."}));
    if(loft){
      sec=h("div",{class:"sdrow"});
      sec.appendChild(mkBtn("Loft completo (cama alta, clóset y escritorio)","on",function(){sdExit();qcPonerLoft(M,loft,true)},"Poner la cama alta con los muebles debajo"));
      sec.appendChild(mkBtn("Solo la cama alta","",function(){sdExit();qcPonerLoft(M,loft,false)},"Poner la estructura y después elegir lo de abajo"));
      body.appendChild(sec);
    }
    if(M.loft){
      var dentro=(S.objs||[]).filter(function(o){return o!==M.loft.o&&obHit(M.loft.o,o,0)}).length;
      if(!dentro)body.appendChild(h("div",{class:"sdrow"},[mkBtn("Armar lo de abajo de una vez","on",function(){sdExit();var n=qcLoftAbajo(M.loft.o);commit();render();toast(n?n+" muebles puestos debajo":"La cama alta es muy corta para el juego completo","Deshacer",function(){undo();render()})},"Clóset, cajonera, escritorio y repisa")]));
    }
    if(!list.length){body.appendChild(h("p",{class:"sdi",text:"Con este tamaño no cabe ningún mueble de la lista. Toca un espacio más grande o quita algo cercano."}));return}
    /* primero lo que es de este tipo de cuarto (si el nombre del cuarto lo dice); lo demás, solo si se pide */
    var deAqui=list.filter(function(c){return c.match}),base=deAqui.length&&!otros?deAqui:list;
    shown=mas?base:base.slice(0,9);
    grid=h("div",{class:"sdgrid"});
    shown.forEach(function(c){
      var E=c.E,b=h("button",{type:"button",class:"sdcard","aria-label":E.n,"data-qc":E.k}),th,nota=[];
      if(E.k.charAt(0)==="m"){
        if(!MPK.tpl[E.id])MPK.tpl[E.id]=simTemplate(E.id);
        th=MPK.tpl[E.id]?simThumbSvg(MPK.tpl[E.id]):null;
      }else th=objThumb(E.id);
      if(th)b.appendChild(th);
      b.appendChild(h("span",{class:"n",text:E.n}));
      b.appendChild(h("small",{text:lenTextM(c.w)+" × "+lenTextM(c.d)+" × "+lenTextM(c.ht)}));
      if(c.apag)nota.push("tapa un apagador");
      if(c.fr+.01<E.front)nota.push("justo al frente");
      if(!nota.length&&c.lleno&&!E.fijo)nota.push("llena el hueco");
      if(nota.length)b.appendChild(h("small",{class:"fine",text:nota.join(" · ")}));
      b.addEventListener("click",function(){sdExit();qcPoner(M,c)});
      grid.appendChild(b);
    });
    body.appendChild(grid);
    var masRow=h("div",{class:"sdrow"});
    if(!mas&&base.length>9)masRow.appendChild(mkBtn("Ver "+(base.length-9)+" más","",function(){mas=true;draw()}));
    if(!otros&&deAqui.length&&list.length>deAqui.length)masRow.appendChild(mkBtn("Ver los de otros cuartos","",function(){otros=true;mas=true;draw()}));
    if(masRow.firstChild)body.appendChild(masRow);
    body.appendChild(h("p",{class:"fine",text:"Primero salen los de este tipo de cuarto. Los muebles con despiece se ajustan al ancho del hueco; los demás van a su medida."}));
  }
  draw();
}
