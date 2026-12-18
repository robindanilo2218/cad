/* ================= LUPA =================
   El dedo tapa justo lo que se está acomodando. Al arrastrar con el dedo (o el lápiz) sale arriba del dedo un círculo con el
   dibujo ampliado. Se ve el dibujo limpio: las marcas de selección y del imán de la pantalla (círculos, puntos, etiquetas)
   ahí saldrían enormes y taparían justo la esquina que se quiere ver, así que la lupa pone las suyas, chicas.
   · Pared, medida y tubo nuevos, y las puntas de algo: mira el punto que se está poniendo (ya pegado por el imán si lo hubo),
     con una mirilla de hueco en el centro; en la Medida marca los puntos del imán que caen cerca y dice a cuál se pegó.
   · Una pieza, un grupo o una pared que se mueve: mira el sitio donde se acerca a una pared u otra pieza (la esquina o el borde
     que va a tocar), con más aumento mientras menos falta, y dice cuánto falta: naranja con la distancia, verde si ya está
     pegada, rojo si se traslapa. Si no hay nada cerca, mira la pieza.
   Con el ratón no sale. Se prende y se apaga (en este aparato). */
var LUKEY=KEY+"-lupa",lupaV=null,lupaEl=null,lupaSvg=null,lupaG=null,lupaLb=null,lupaLast=null,lupaPt="";
var lupaErr="";
var LU_NEAR=24,LU_FAR=32,LU_FLUSH=.4,LU_GAP="#e8590c";   // unidades del plano: cuándo algo «se acerca» (entra) y cuándo «se aleja» (sale); margen de «pegada»
function lupaOn(){
  if(lupaV==null){try{lupaV=localStorage.getItem(LUKEY)}catch(_){}lupaV=lupaV==="0"?"0":"1"}
  return lupaV==="1";
}
function lupaSet(on){lupaV=on?"1":"0";try{localStorage.setItem(LUKEY,lupaV)}catch(_){}if(!on)lupaHide()}
function lupaBuild(){
  var NS="http://www.w3.org/2000/svg";
  lupaEl=h("div",{id:"lupa","aria-hidden":"true"});lupaEl.hidden=true;
  lupaSvg=document.createElementNS(NS,"svg");
  lupaSvg.setAttribute("preserveAspectRatio","xMidYMid slice");
  var bg=el(lupaSvg,"rect",{x:-20000,y:-20000,width:40000,height:40000});bg.style.fill="var(--desk)";
  /* solo el dibujo (papel y plano); lo de la selección va aparte (gOv), a la escala de la pantalla */
  ["gBg","gDyn"].forEach(function(id){el(lupaSvg,"use",{href:"#"+id})});
  lupaG=el(lupaSvg,"g",{});
  lupaEl.appendChild(lupaSvg);
  lupaEl.appendChild(h("i",{class:"cx"}));
  document.body.appendChild(lupaEl);
}
function lupaHide(){
  if(lupaEl&&!lupaEl.hidden)lupaEl.hidden=true;
  if(lupaLb&&!lupaLb.hidden)lupaLb.hidden=true;
}
/* con el dedo y la lupa prendida, la lupa ya dice a qué se pegó el imán: la etiqueta de la pantalla sobra */
function lupaDiceLb(){return lupaOn()&&(lupaPt==="touch"||lupaPt==="pen")}
/* a qué punto del plano mira la lupa, según lo que se esté arrastrando */
function lupaFocus(d){
  if(!d)return null;
  var s,g,n;
  switch(d.kind){
    case "newwall":case "newdim":case "newpipe":return d.b||d.a;
    case "pipeend":return d.h==="1"?{x:d.o.x1,y:d.o.y1}:{x:d.o.x2,y:d.o.y2};
    case "pipemove":return{x:(d.o.x1+d.o.x2)/2,y:(d.o.y1+d.o.y2)/2};
    case "node":n=S.nodes[d.id];return n?{x:n.x,y:n.y}:null;
    case "dimend":return d.h==="1"?{x:d.o.x1,y:d.o.y1}:{x:d.o.x2,y:d.o.y2};
    case "winend":s=winSpan(d.o);return s?(d.h==="s"?{x:s.x1,y:s.y1}:{x:s.x2,y:s.y2}):null;
    case "winmove":s=winSpan(d.o);return s?{x:(s.x1+s.x2)/2,y:(s.y1+s.y2)/2}:null;
    case "move":return{x:d.o.x,y:d.o.y};
    case "multimove":return ms?selMid():null;
    case "wallmove":g=wallGeom(d.o);return g?{x:(g.A.x+g.B.x)/2,y:(g.A.y+g.B.y)/2}:null;
    case "dimmove":return{x:(d.o.x1+d.o.x2)/2,y:(d.o.y1+d.o.y2)/2};
    case "arbend":return arBendPt(d.o);
  }
  return null;
}

/* ---------- qué tan cerca están dos polígonos convexos ---------- */
function luArea(P){var s=0,i,n=P.length,a,b;for(i=0;i<n;i++){a=P[i];b=P[(i+1)%n];s+=a.x*b.y-b.x*a.y}return s/2}
function luBox(P){
  var b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  P.forEach(function(q){if(q.x<b.x0)b.x0=q.x;if(q.y<b.y0)b.y0=q.y;if(q.x>b.x1)b.x1=q.x;if(q.y>b.y1)b.y1=q.y});
  return b;
}
function luBoxGap(a,b){return Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.y0-b.y1,b.y0-a.y1))}
function luMid(P){var x=0,y=0;P.forEach(function(q){x+=q.x;y+=q.y});return{x:x/P.length,y:y/P.length}}
/* cuánto se encajan (0 si no se tocan): el menor traslape sobre los ejes de los lados de los dos */
function luPen(P,Q){
  var pen=1e9,pi,polys=[P,Q],i,k,n,poly,a,b,ex,ey,len,nx,ny,p0,p1,q0,q1,v,o;
  for(pi=0;pi<2;pi++){
    poly=polys[pi];n=poly.length;
    for(i=0;i<n;i++){
      a=poly[i];b=poly[(i+1)%n];ex=b.x-a.x;ey=b.y-a.y;len=Math.hypot(ex,ey);if(len<1e-9)continue;
      nx=-ey/len;ny=ex/len;p0=1e9;p1=-1e9;q0=1e9;q1=-1e9;
      for(k=0;k<P.length;k++){v=P[k].x*nx+P[k].y*ny;if(v<p0)p0=v;if(v>p1)p1=v}
      for(k=0;k<Q.length;k++){v=Q[k].x*nx+Q[k].y*ny;if(v<q0)q0=v;if(v>q1)q1=v}
      o=Math.min(p1,q1)-Math.max(p0,q0);
      if(o<=1e-6)return 0;
      if(o<pen)pen=o;
    }
  }
  return pen;
}
/* los dos puntos más cercanos de dos polígonos separados: un vértice de uno contra un lado del otro */
function luClosest(P,Q){
  var best=null;
  function pass(A,B,flip){
    var i,k,a,b,r;
    for(i=0;i<A.length;i++)for(k=0;k<B.length;k++){
      a=B[k];b=B[(k+1)%B.length];r=distSeg(A[i].x,A[i].y,a.x,a.y,b.x,b.y);
      if(!best||r.d<best.d)best=flip?{d:r.d,a:{x:r.x,y:r.y},b:{x:A[i].x,y:A[i].y}}:{d:r.d,a:{x:A[i].x,y:A[i].y},b:{x:r.x,y:r.y}};
    }
  }
  pass(P,Q,false);pass(Q,P,true);
  return best;
}
function luSide(a,b,p){return(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)}
/* lo que tienen en común dos polígonos convexos (recorta P con los lados de Q) */
function luClip(P,Q){
  var out=P.slice(),n=Q.length,sg=luArea(Q)>0?1:-1,i,j,a,b,inp,s,e,ds,de,t;
  for(i=0;i<n&&out.length;i++){
    a=Q[i];b=Q[(i+1)%n];inp=out;out=[];s=inp[inp.length-1];ds=sg*luSide(a,b,s);
    for(j=0;j<inp.length;j++){
      e=inp[j];de=sg*luSide(a,b,e);
      if(de>=0){
        if(ds<0){t=ds/(ds-de);out.push({x:s.x+(e.x-s.x)*t,y:s.y+(e.y-s.y)*t})}
        out.push(e);
      }else if(ds>=0){t=ds/(ds-de);out.push({x:s.x+(e.x-s.x)*t,y:s.y+(e.y-s.y)*t})}
      s=e;ds=de;
    }
  }
  return out;
}
/* d: lo que falta (negativo si se traslapan); a: punto de la pieza que se mueve; b: punto de lo que estorba */
function luPair(P,Q){
  var pen=luPen(P,Q),I,c;
  if(pen>0){
    I=luClip(P,Q);c=I.length?luMid(I):luMid(P);
    return{d:-pen,a:c,b:c,poly:I};
  }
  return luClosest(P,Q);
}

/* ---------- lo que se mueve y contra qué ---------- */
function lupaMover(d){
  var P=[],mv={P:P,w:{},n:{},sym:{},obj:{},withSym:true,withObj:true};
  if(d.kind==="move"){
    if(d.k==="sym"||d.k==="obj"){pieceShapes(d.k,d.o).forEach(function(q){P.push(q)});mv[d.k][d.o.id]=1;mv.withSym=d.k==="sym"}
  }else if(d.kind==="multimove"){
    msObjs().forEach(function(x){
      if(x.kind==="sym"||x.kind==="obj"){pieceShapes(x.kind,x.o).forEach(function(q){P.push(q)});mv[x.kind][x.o.id]=1}
      else if(x.kind==="wall"){var wp=wallPoly(x.o);if(wp)P.push(wp);mv.w[x.o.id]=1;mv.n[x.o.a]=1;mv.n[x.o.b]=1}
    });
  }else if(d.kind==="wallmove"){
    var q=wallPoly(d.o);if(q)P.push(q);
    mv.w[d.o.id]=1;mv.n[d.o.a]=1;mv.n[d.o.b]=1;mv.withSym=false;mv.withObj=false;
  }
  return mv;
}
/* lo que estorba: las paredes y las demás piezas que se ven (como las dibuja el plano); una toma o una luz no estorba a un mueble */
function lupaObstacles(mv){
  var out=[];
  function add(P,t,id){out.push({P:P,t:t,id:id,b:luBox(P)})}
  if(layerOn("wall",true))S.walls.forEach(function(w){
    if(mv.w[w.id]||mv.n[w.a]||mv.n[w.b]||!grpOn(w,true))return;
    var Q=wallPoly(w);if(Q)add(Q,"pared","w"+w.id);
  });
  if(mv.withSym)S.syms.forEach(function(o){
    if(mv.sym[o.id]||!objOn("sym",o,true))return;
    pieceShapes("sym",o).forEach(function(Q){add(Q,"pieza","s"+o.id)});
  });
  if(mv.withObj)objsList().forEach(function(o){
    if(mv.obj[o.id]||!objOn("obj",o,true))return;
    pieceShapes("obj",o).forEach(function(Q){add(Q,"mueble","o"+o.id)});
  });
  return out;
}
/* el contacto que importa: primero lo que se traslapa (lo más hondo), luego lo más cercano que aún no toca, y al final lo que ya está pegado;
   lo que queda más lejos de LU_NEAR no cuenta; solo el que ya se venía mirando aguanta hasta LU_FAR (histéresis para que no parpadee al borde) */
function lupaContact(d,mv){
  var obs=lupaObstacles(mv),best=null,bk=0,PB=mv.P.map(luBox),i,j,c,cls,key,near;
  for(i=0;i<obs.length;i++){
    near=d.luId&&d.luId===obs[i].id?LU_FAR:LU_NEAR;
    for(j=0;j<mv.P.length;j++){
      if(luBoxGap(PB[j],obs[i].b)>near+2)continue;
      c=luPair(mv.P[j],obs[i].P);if(!c)continue;
      cls=c.d<-LU_FLUSH?0:(c.d<=LU_FLUSH?2:(c.d<=near?1:3));
      if(cls===3)continue;
      key=cls*1000+c.d;
      if(!best||key<bk){best=c;bk=key;c.t=obs[i].t;c.cls=cls;c.id=obs[i].id}
    }
  }
  return best;
}
function lupaGapTxt(u){
  var m=Math.abs(u)/S.ppm,k=unKey(),cm;
  if(k==="m"||k==="cm"){cm=m*100;return fmtDec(cm,cm<10?1:0,false)+" cm"}
  if(k==="mm")return fmtDec(m*1000,0,false)+" mm";
  return lenText(Math.abs(u));
}

/* la esquina (punta de otra pared) más cercana a la punta que se está poniendo o moviendo: de ahí sale «unida» o cuánto falta para unirse */
function lupaEsq(d,f){
  var ex=d.kind==="node"?d.id:null,near=d.luEsq?LU_FAR:LU_NEAR,best=null,k,n,dd;
  for(k in S.nodes){
    if(k===ex)continue;n=S.nodes[k];
    if(d.kind==="newwall"&&d.b&&dist(d.a.x,d.a.y,n.x,n.y)<.5)continue;   // el punto donde empezó esta misma pared no cuenta
    dd=dist(f.x,f.y,n.x,n.y);
    if(dd<=near&&(!best||dd<best.d)){best={x:n.x,y:n.y,d:dd}}
  }
  return best;
}

/* el plan de la lupa: a dónde mira, con cuánto aumento y qué dice */
function lupaPlan(d,D){
  var k=view.k,kmin=Math.max(2,k*1.5),kmax=Math.max(8,k*2.5),f,mv,c,w,b,all;
  if(d.kind==="move"||d.kind==="multimove"||d.kind==="wallmove"){
    mv=lupaMover(d);
    c=mv.P.length?lupaContact(d,mv):null;
    d.luId=c&&c.cls===1?c.id:"";
    if(c){
      w=clamp(14+1.8*Math.max(c.d,0),14.5,56);
      return{mode:"contacto",x:(c.a.x+c.b.x)/2,y:(c.a.y+c.b.y)/2,K:clamp(D/w,kmin,kmax),nox:true,gap:c.d,a:c.a,b:c.b,poly:c.poly,t:c.t,
        lb:c.d<-LU_FLUSH?"traslape "+lupaGapTxt(c.d)+" · "+c.t:(c.d<=LU_FLUSH?"pegada · "+c.t:lupaGapTxt(c.d)+" · "+c.t),
        cls:c.d<-LU_FLUSH?"bad":(c.d<=LU_FLUSH?"ok":"gap")};
    }
    f=lupaFocus(d);
    if(!f&&mv.P.length){all=[];mv.P.forEach(function(q){q.forEach(function(p){all.push(p)})});b=luBox(all);f={x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2}}
    return f?{mode:"centro",x:f.x,y:f.y,K:clamp(k*1.5,2,5),nox:true}:null;
  }
  f=lupaFocus(d);if(!f)return null;
  if(d.kind==="newwall"||d.kind==="node"){
    c=lupaEsq(d,f);d.luEsq=!!c;
    if(c){
      /* una pared mide como 15 unidades de grueso: con menos de ~34 de ancho la lupa solo vería el hueco de adentro */
      w=clamp(34+1.8*c.d,34,64);
      return{mode:"contacto",x:(f.x+c.x)/2,y:(f.y+c.y)/2,K:clamp(D/w,kmin,kmax),nox:true,gap:c.d,a:{x:f.x,y:f.y},b:{x:c.x,y:c.y},t:"esquina",
        lb:c.d<=LU_FLUSH?"unida · esquina":lupaGapTxt(c.d)+" · esquina",cls:c.d<=LU_FLUSH?"ok":"gap"};
    }
  }
  return{mode:"punto",x:f.x,y:f.y,K:clamp(k*2.2,4.5,8),nox:false};
}

/* ---------- lo que la lupa dibuja encima, a su propia escala (px = lo que mide un pixel de la lupa en unidades del plano) ---------- */
function lupaDraw(d,pl){
  var g=lupaG,px=1/pl.K,kd=d.kind,q,i,c,P,kk,col;
  g.textContent="";
  /* lo que todavía no está en el plano: la pared, la medida o el tubo que se está trazando */
  if(kd==="newwall"&&d.b){
    el(g,"line",{x1:d.a.x,y1:d.a.y,x2:d.b.x,y2:d.b.y,stroke:SELC,"stroke-width":WT,"stroke-opacity":.5,"stroke-linecap":"square"});
  }else if(kd==="newdim"&&d.b){
    el(g,"line",{x1:d.a.x,y1:d.a.y,x2:d.b.x,y2:d.b.y,stroke:"#fff","stroke-width":4.4*px,"stroke-opacity":.85,"stroke-linecap":"round"});
    el(g,"line",{x1:d.a.x,y1:d.a.y,x2:d.b.x,y2:d.b.y,stroke:SELC,"stroke-width":2.4*px,"stroke-linecap":"round"});
    el(g,"circle",{cx:d.a.x,cy:d.a.y,r:3.2*px,fill:SELC,stroke:"#fff","stroke-width":1*px});
  }else if(kd==="newpipe"&&d.b){
    kk=String(TOOL).slice(5);P=pipeKind(kk);
    if(P)el(g,"line",{x1:d.a.x,y1:d.a.y,x2:d.b.x,y2:d.b.y,stroke:P.c,"stroke-width":pipeW(PIPE.d[kk]||P.d0),"stroke-opacity":.6,"stroke-linecap":"round"});
  }
  /* la Medida con imán: los puntos a los que se puede pegar, y el que se agarró queda en la mirilla */
  if((kd==="newdim"||kd==="dimend")&&imanOn()){
    q=[];magnetPick({x:pl.x,y:pl.y},pl.D*px*.55,kd==="dimend"?d.o.id:null,q);
    for(i=0;i<q.length;i++){
      if(Math.abs(q[i].x-pl.x)<.3&&Math.abs(q[i].y-pl.y)<.3)continue;
      el(g,"circle",{cx:q[i].x,cy:q[i].y,r:3.4*px,fill:"#fff","fill-opacity":.9,stroke:MAGC,"stroke-width":1.7*px});
    }
  }
  /* las líneas guía y la cruz del eje fijo (a la escala de la lupa) */
  ejDraw(g,d,px,true);
  /* una pieza que se mueve: lo que falta (o lo que se traslapa) hasta la pared u otra pieza */
  if(pl.mode==="contacto"){
    col=pl.cls==="bad"?RED:(pl.cls==="ok"?MAGC:LU_GAP);
    if(pl.poly&&pl.poly.length>2){
      el(g,"polygon",{points:pl.poly.map(function(p){return p.x.toFixed(2)+","+p.y.toFixed(2)}).join(" "),fill:col,"fill-opacity":.3,stroke:col,"stroke-width":1.7*px,"stroke-linejoin":"round"});
    }else{
      c={x:(pl.a.x+pl.b.x)/2,y:(pl.a.y+pl.b.y)/2};
      if(dist(pl.a.x,pl.a.y,pl.b.x,pl.b.y)>.15){
        el(g,"line",{x1:pl.a.x,y1:pl.a.y,x2:pl.b.x,y2:pl.b.y,stroke:"#fff","stroke-width":4.6*px,"stroke-opacity":.9,"stroke-linecap":"round"});
        el(g,"line",{x1:pl.a.x,y1:pl.a.y,x2:pl.b.x,y2:pl.b.y,stroke:col,"stroke-width":2.2*px,"stroke-linecap":"round"});
        [pl.a,pl.b].forEach(function(p){el(g,"circle",{cx:p.x,cy:p.y,r:3.2*px,fill:col,stroke:"#fff","stroke-width":1*px})});
      }else{
        el(g,"circle",{cx:c.x,cy:c.y,r:7*px,fill:"none",stroke:col,"stroke-width":2.2*px});
        el(g,"circle",{cx:c.x,cy:c.y,r:2.2*px,fill:col});
      }
    }
  }
}
/* la etiqueta debajo de la lupa (entre ella y el dedo): a qué se pegó el imán, o lo que falta para tocar */
function lupaLabel(txt,cls,cx,cy,D){
  if(!txt){if(lupaLb)lupaLb.hidden=true;return}
  if(!lupaLb){lupaLb=h("div",{id:"lupaL","aria-hidden":"true"});lupaLb.hidden=true;document.body.appendChild(lupaLb)}
  if(lupaLb.textContent!==txt)lupaLb.textContent=txt;
  lupaLb.className=cls||"";
  lupaLb.hidden=false;
  var w=lupaLb.offsetWidth,x=clamp(cx-w/2,4,Math.max(4,(window.innerWidth||390)-w-4));
  lupaLb.style.transform="translate("+Math.round(x)+"px,"+Math.round(cy+D/2+8)+"px)";
}
/* se llama al poner el dedo (solo para pared y medida nuevas) y en cada movimiento */
function lupaTick(e){
  var pt=e.pointerType;
  lupaPt=pt;
  if(!lupaOn()||(pt!=="touch"&&pt!=="pen")||!drag){lupaHide();return}
  try{
    var r=stageRect(),D=r.width<520?116:140,pl=lupaPlan(drag,D);
    if(!pl){lupaHide();return}
    if(!lupaEl)lupaBuild();
    pl.D=D;
    var w=D/pl.K;
    lupaSvg.setAttribute("viewBox",(pl.x-w/2).toFixed(2)+" "+(pl.y-w/2).toFixed(2)+" "+w.toFixed(2)+" "+w.toFixed(2));
    lupaDraw(drag,pl);
    /* arriba del dedo; si no cabe, a un lado */
    var gap=62,cx=e.clientX,cy=e.clientY-gap-D/2;
    if(cy-D/2<r.top+6){cx=e.clientX+(e.clientX<r.left+r.width/2?1:-1)*(D/2+gap);cy=e.clientY-D*.2}
    cx=clamp(cx,r.left+D/2+4,r.right-D/2-4);cy=clamp(cy,r.top+D/2+4,r.bottom-D/2-4);
    lupaEl.style.width=lupaEl.style.height=D+"px";
    lupaEl.style.transform="translate("+Math.round(cx-D/2)+"px,"+Math.round(cy-D/2)+"px)";
    lupaEl.className=pl.nox?"nox":"";
    lupaEl.hidden=false;
    var lb=pl.lb,lc=pl.cls;
    if(!lb&&(drag.kind==="newdim"||drag.kind==="dimend")){var q=drag.kind==="newdim"?(drag.b||drag.a):drag.mag;if(q&&q.lb){lb=q.lb;lc="mg"}}
    if(!lb&&drag.ej){var ejl=ejLabel(drag);if(ejl){lb=ejl;lc="mg"}}
    lupaLabel(lb,lc,cx,cy,D);
    lupaLast={mode:pl.mode,gap:pl.gap==null?null:pl.gap,t:pl.t||"",K:pl.K,x:pl.x,y:pl.y,lb:lb||"",cls:lc||""};
    lupaErr="";
  }catch(ex){lupaErr=String(ex&&ex.message||ex);lupaHide()}
}
