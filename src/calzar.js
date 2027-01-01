/* ================= QUE LOS AMBIENTES CALCEN =================
   Uno nuevo ocupa solo el espacio libre y se pega a las paredes que ya hay (nada de paredes dobles ni escalones de unos centímetros),
   y cambiarle una medida a uno ya puesto corre la pared entera, con quien la comparta y con lo que tenga pegado. */
var CZ_IMAN=.2,CZ_MIN=.6;   // m: a menos de CZ_IMAN de una pared se pega a ella; ningún ambiente queda de menos de CZ_MIN

/* las paredes de un sentido (v: paradas) como {c: dónde está la línea, lo, hi: de dónde a dónde va} */
function czLineas(v,corto){
  var out=[];
  S.walls.forEach(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];if(!A||!B)return;
    var dx=Math.abs(B.x-A.x),dy=Math.abs(B.y-A.y);
    if(v?dx>dy*.18:dy>dx*.18)return;
    var lo=v?Math.min(A.y,B.y):Math.min(A.x,B.x),hi=v?Math.max(A.y,B.y):Math.max(A.x,B.x);
    if(hi-lo<(corto||0))return;
    out.push({id:w.id,c:v?(A.x+B.x)/2:(A.y+B.y)/2,lo:lo,hi:hi});
  });
  return out;
}
/* val, o la pared que esté a menos de tol y acompañe el tramo lo–hi */
function czIman(val,lo,hi,L,tol){
  var best=val,bd=tol+1e-6,g=.3*S.ppm;
  L.forEach(function(s){
    if(s.hi<lo-g||s.lo>hi+g)return;
    var d=Math.abs(s.c-val);if(d<bd){bd=d;best=s.c}
  });
  return best;
}

/* ---------- poner uno nuevo pegado a otro ----------
   P: el rectángulo (por los ejes de las paredes) con las medidas pedidas; lado y al: por dónde va pegado; bb: el del vecino.
   Devuelve el que de verdad cabe: {x0,y0,x1,y1, w,h (por dentro, m), recortado, quien, sin (no queda espacio)} */
function czAjusta(P,lado,al,bb,recortar){
  var ppm=S.ppm,e=cotaHalf(),tol=CZ_IMAN*ppm,min=CZ_MIN*ppm+2*e,V=czLineas(true,.25*ppm),H=czLineas(false,.25*ppm);
  var x0=P.x0,x1=P.x1,y0=P.y0,y1=P.y1;
  /* el lado pegado solo se asienta sobre la pared que hay; los otros se van a la pared que les quede cerca */
  x0=czIman(x0,y0,y1,V,lado==="r"?6:tol);x1=czIman(x1,y0,y1,V,lado==="l"?6:tol);
  y0=czIman(y0,x0,x1,H,lado==="d"?6:tol);y1=czIman(y1,x0,x1,H,lado==="u"?6:tol);
  if(x1-x0<min){x0=P.x0;x1=P.x1}
  if(y1-y0<min){y0=P.y0;y1=P.y1}
  function sale(X0,Y0,X1,Y1,mas){
    var o={x0:r1(X0),y0:r1(Y0),x1:r1(X1),y1:r1(Y1),w:Math.round((X1-X0-2*e)/ppm*1000)/1000,h:Math.round((Y1-Y0-2*e)/ppm*1000)/1000,recortado:false,quien:null,sin:false};
    for(var k in mas||{})o[k]=mas[k];
    return o;
  }
  if(!recortar)return sale(x0,y0,x1,y1);
  var otros=ambList(),xs=[x0,x1],ys=[y0,y1],i,j,a,b,c,d;
  function mete(L,v,lo,hi){if(v>lo+6&&v<hi-6&&!L.some(function(q){return Math.abs(q-v)<4}))L.push(v)}
  var largo=.35*ppm;
  V.forEach(function(s){if(Math.min(s.hi,y1)-Math.max(s.lo,y0)>largo)mete(xs,s.c,x0,x1)});
  H.forEach(function(s){if(Math.min(s.hi,x1)-Math.max(s.lo,x0)>largo)mete(ys,s.c,y0,y1)});
  otros.forEach(function(q){q.cor.forEach(function(p){mete(xs,p[0],x0,x1);mete(ys,p[1],y0,y1)})});
  function num(p,q){return p-q}
  xs.sort(num);ys.sort(num);
  if(xs.length>30||ys.length>30)return sale(x0,y0,x1,y1);
  var nx=xs.length-1,ny=ys.length-1,oc=[];
  for(i=0;i<nx;i++){
    oc.push([]);
    for(j=0;j<ny;j++){
      var cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2,q=otros.filter(function(z){return rmIn(z.cor,cx,cy)})[0];
      oc[i].push(q?(q.r.n||"otro cuarto"):null);
    }
  }
  function libre(a,b,c,d){for(var i=a;i<b;i++)for(var j=c;j<d;j++)if(oc[i][j])return false;return true}
  function cruza(L,c0,c1,lo,hi){return L.some(function(s){return s.c>c0+6&&s.c<c1-6&&Math.min(s.hi,hi)-Math.max(s.lo,lo)>largo})}
  var acostado=lado==="u"||lado==="d",best=null;
  for(a=0;a<nx;a++)for(b=a+1;b<=nx;b++)for(c=0;c<ny;c++)for(d=c+1;d<=ny;d++){
    if((lado==="r"&&a!==0)||(lado==="l"&&b!==nx)||(lado==="d"&&c!==0)||(lado==="u"&&d!==ny))continue;
    var X0=xs[a],X1=xs[b],Y0=ys[c],Y1=ys[d];
    if(X1-X0<min-.6||Y1-Y0<min-.6)continue;
    var pisa=acostado?Math.min(X1,bb.x1)-Math.max(X0,bb.x0):Math.min(Y1,bb.y1)-Math.max(Y0,bb.y0);
    if(pisa<.45*ppm||!libre(a,b,c,d)||cruza(V,X0,X1,Y0,Y1)||cruza(H,Y0,Y1,X0,X1))continue;
    var area=(X1-X0)*(Y1-Y0),p0=acostado?X0:Y0,p1=acostado?X1:Y1,q0=acostado?x0:y0,q1=acostado?x1:y1;
    var lejos=al==="fin"?q1-p1:al==="med"?Math.abs((p0+p1)-(q0+q1))/2:p0-q0;
    if(!best||area>best.area+1||(area>best.area-1&&lejos<best.lejos))best={X0:X0,Y0:Y0,X1:X1,Y1:Y1,area:area,lejos:lejos,a:a,b:b,c:c,d:d};
  }
  if(!best)return sale(x0,y0,x1,y1,{sin:true,quien:otros.filter(function(q){return oc.some(function(col){return col.indexOf(q.r.n||"otro cuarto")>=0})}).map(function(q){return q.r.n||"otro cuarto"})[0]||null});
  var recortado=best.X1-best.X0<x1-x0-3||best.Y1-best.Y0<y1-y0-3,quien=null;
  if(recortado)for(i=0;i<nx&&!quien;i++)for(j=0;j<ny&&!quien;j++)if(oc[i][j]&&!(i>=best.a&&i<best.b&&j>=best.c&&j<best.d))quien=oc[i][j];
  return sale(best.X0,best.Y0,best.X1,best.Y1,{recortado:recortado,quien:quien});
}
/* qué decir cuando el ambiente no queda de las medidas pedidas */
function czNota(P){
  if(!P)return"";
  if(P.sin)return"Por ese lado no queda espacio libre"+(P.quien?" (está «"+P.quien+"»)":"")+": prueba otro lado u otra alineación.";
  var t=lenTextM(P.w)+" × "+lenTextM(P.h);
  if(P.recortado)return"Se recortó a "+t+" para ocupar solo el espacio libre"+(P.quien?": al lado está «"+P.quien+"».":", hasta la pared que hay.");
  if(Math.abs(P.w-ARM.w)>.012||Math.abs(P.h-ARM.l)>.012)return"Queda de "+t+" para calzar con las paredes de al lado.";
  return"";
}
/* mide y arma con el tamaño que de verdad va a tener, sin perder las medidas pedidas */
function armCon(P,fn){
  if(!P||P.sin||!(P.w>0))return fn();     // uno suelto: sus medidas son las pedidas
  var w=ARM.w,l=ARM.l;ARM.w=P.w;ARM.l=P.h;
  try{return fn()}finally{ARM.w=w;ARM.l=l}
}
/* un espacio cerrado y sin nombre justo al lado: {w,h} por dentro, para llenarlo de una vez */
function czHueco(p){
  var inf=ambList().filter(function(q){return q.r.id===p.id})[0];if(!inf)return null;
  var bb=rmBB(inf.cor),e=cotaHalf(),L=ambList(),i,f=null;
  for(i=1;i<8&&!f;i++){
    var t=i/8,x=p.lado==="r"?bb.x1+e+6:p.lado==="l"?bb.x0-e-6:bb.x0+(bb.x1-bb.x0)*t,y=p.lado==="d"?bb.y1+e+6:p.lado==="u"?bb.y0-e-6:bb.y0+(bb.y1-bb.y0)*t;
    var q=rmFaceAt(x,y);
    if(q&&!L.some(function(z){return z.f===q}))f=q;
  }
  if(!f)return null;
  var r=rmBB(rmInset(rmCorners(f.pts),e)),w=(r.x1-r.x0)/S.ppm,h=(r.y1-r.y0)/S.ppm;
  if(!(w>=CZ_MIN&&h>=CZ_MIN&&w<=15&&h<=15))return null;
  return{w:Math.round(w*1000)/1000,h:Math.round(h*1000)/1000};
}
/* después de poner uno: se unen las paredes que quedaron montadas y se quitan las puntas que sobran alrededor */
function czLimpia(R){
  var m=cotaHalf()+6,ids=Object.keys(S.nodes).filter(function(k){var n=S.nodes[k];return n.x>=R.x0-m&&n.x<=R.x1+m&&n.y>=R.y0-m&&n.y<=R.y1+m});
  endTopo(ids);
}

/* ---------- cambiar una medida de uno ya puesto ---------- */
/* la pared entera que pasa por la línea c (empezando por lo que acompaña el tramo a–b), con sus esquinas */
function czCadena(v,c,a,b){
  var ax=v?"x":"y",ot=v?"y":"x",L=[],ids=[],lo=1e9,hi=-1e9,hubo=true;
  S.walls.forEach(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];if(!A||!B||Math.abs(A[ax]-c)>5||Math.abs(B[ax]-c)>5)return;
    L.push({id:w.id,lo:Math.min(A[ot],B[ot]),hi:Math.max(A[ot],B[ot]),c:(A[ax]+B[ax])/2});
  });
  function suma(s){ids.push(s.id);lo=Math.min(lo,s.lo);hi=Math.max(hi,s.hi)}
  L.forEach(function(s){if(s.hi>a+3&&s.lo<b-3)suma(s)});
  if(!ids.length)return null;
  while(hubo){hubo=false;L.forEach(function(s){if(ids.indexOf(s.id)<0&&s.lo<=hi+4&&s.hi>=lo-4){suma(s);hubo=true}})}
  var t=0,p=0;L.forEach(function(s){if(ids.indexOf(s.id)>=0){t+=s.c*(s.hi-s.lo);p+=s.hi-s.lo}});
  var nodos=Object.keys(S.nodes).filter(function(k){var n=S.nodes[k];return Math.abs(n[ax]-c)<=5&&n[ot]>=lo-4&&n[ot]<=hi+4});
  return{ids:ids,lo:lo,hi:hi,c:p?t/p:c,nodos:nodos};
}
/* qué pasaría: eje "w" o "h", metros por dentro, dir: la pared que se corre ("l","r" / "u","d") */
function czPlan(id,eje,metros,dir){
  var inf=ambList().filter(function(q){return q.r.id===id})[0],rc=inf&&ambRect(inf);if(!rc||!(metros>0))return null;
  var v=eje==="w",ppm=S.ppm,e=cotaHalf(),min=CZ_MIN*ppm,s=dir==="l"||dir==="u"?-1:1,ix=v?0:1,iy=v?1:0;
  var viejo=v?rc.x1-rc.x0:rc.y1-rc.y0,cad=czCadena(v,v?(s>0?rc.x1+e:rc.x0-e):(s>0?rc.y1+e:rc.y0-e),v?rc.y0:rc.x0,v?rc.y1:rc.x1);
  if(!cad)return null;
  var c=cad.c,m=(metros*ppm-viejo)*s,tope=null,cuartos=[];
  /* los cuartos que tienen un lado sobre esa pared: lado +1 = están antes de la línea; -1 = después */
  ambList().forEach(function(q){
    var cor=q.cor,n=cor.length,i,hit=null,largo=1e9;
    for(i=0;i<n;i++){
      var p=cor[i],r=cor[(i+1)%n];if(Math.abs(p[ix]-c)>6||Math.abs(r[ix]-c)>6)continue;
      var lo=Math.max(Math.min(p[iy],r[iy]),cad.lo),hi=Math.min(Math.max(p[iy],r[iy]),cad.hi);if(hi-lo<=3)continue;
      var mid=(lo+hi)/2;hit={lo:lo,hi:hi,lado:rmIn(cor,v?c+6:mid,v?mid:c+6)?-1:1};break;
    }
    if(!hit)return;
    for(i=0;i<n;i++){
      var a=cor[i],b=cor[(i+1)%n];if(Math.abs(a[ix]-b[ix])>3||(a[ix]-c)*-hit.lado<=6)continue;
      if(Math.min(Math.max(a[iy],b[iy]),hit.hi)-Math.max(Math.min(a[iy],b[iy]),hit.lo)>3)largo=Math.min(largo,Math.abs(a[ix]-c));
    }
    if(largo<1e9)cuartos.push({q:q,lado:hit.lado,largo:largo-2*e});
  });
  function acota(m){
    cuartos.forEach(function(k){
      if(k.lado>0){if(m<min-k.largo){m=Math.min(0,min-k.largo);tope=k.q.r.n||"otro cuarto"}}
      else if(m>k.largo-min){m=Math.max(0,k.largo-min);tope=k.q.r.n||"otro cuarto"}
    });
    return m;
  }
  m=acota(m);
  /* una pared bloqueada en esa línea no se corre */
  if(lkFrena(cad.nodos.map(function(k){var n=S.nodes[k];return[k,v?c+m:n.x,v?n.y:c+m]})))return{v:v,c:c,m:0,cad:cad,cuartos:cuartos,tope:null,lk:1,queda:viejo/ppm,otros:[]};
  var resto=czLineas(v,3).filter(function(l){return cad.ids.indexOf(l.id)<0});
  resto.forEach(function(l){     // no se pasa por encima de otra pared: a lo más, se junta con ella
    var d=l.c-c;
    if(Math.min(l.hi,cad.hi)-Math.max(l.lo,cad.lo)>3&&d*m>0&&Math.abs(d)>3&&Math.abs(m)>Math.abs(d)){m=d;tope=tope||"otra pared"}
  });
  var nc=czIman(c+m,cad.lo,cad.hi,resto.filter(function(l){return l.hi-l.lo>=.25*ppm}),.08*ppm),antes=tope;
  if(Math.abs(nc-(c+m))>.01){var m2=acota(nc-c);if(Math.abs(m2-(nc-c))<.01)m=m2;tope=antes}
  return{v:v,c:c,m:m,cad:cad,cuartos:cuartos,tope:tope,queda:(viejo+m*s)/ppm,
    otros:cuartos.filter(function(k){return k.q.r.id!==id}).map(function(k){return k.q.r.n||"Cuarto"})};
}
/* hacerlo (sin guardar en el historial: eso lo hace quien lo llama) */
function czMover(id,eje,metros,dir){
  var P=czPlan(id,eje,metros,dir);
  if(!P||Math.abs(P.m)<.5)return P;
  var v=P.v,c=P.c,m=P.m,cad=P.cad,ppm=S.ppm,e=cotaHalf(),mv={},movidos={};
  cad.nodos.forEach(function(k){var n=S.nodes[k];mv[k]=v?[r1(c+m),n.y]:[n.x,r1(c+m)]});
  var segs=endSegs(mv),sync=(S.dims||[]).map(dimSynced),fijas=czLineas(v,3).filter(function(l){return cad.ids.indexOf(l.id)<0});
  var Z=P.cuartos.map(function(k){
    var a0=k.lado>0?c-e-k.largo:c+e;
    return{cor:k.q.cor,f:edMapa(a0,k.largo,k.lado>0?a0:a0+m,k.largo+(k.lado>0?m:-m))};
  });
  /* dónde queda algo: pegado a la pared que se corre, se va con ella; pegado a otra, se queda; en el medio, se reparte */
  function nuevo(px,py,medio){
    var p=v?px:py,q=v?py:px,alc=e+.25*ppm+(medio||0),dm=q>=cad.lo-alc&&q<=cad.hi+alc?Math.abs(p-c):1e9,df=1e9,i;
    fijas.forEach(function(l){if(q>=l.lo-alc&&q<=l.hi+alc)df=Math.min(df,Math.abs(p-l.c))});
    if(dm<=alc&&dm<=df)return p+m;
    if(df<=alc)return p;
    for(i=0;i<Z.length;i++)if(rmIn(Z[i].cor,px,py))return Z[i].f(p);
    return p;
  }
  function pon(o,kx,ky,medio){var p=r1(nuevo(o[kx],o[ky],medio));if(v)o[kx]=p;else o[ky]=p}
  (S.syms||[]).forEach(function(s){if(s.lk)return;var x=s.x,y=s.y;pon(s,"x","y");if(s.x!==x||s.y!==y)movidos[s.id]=1});
  (S.objs||[]).forEach(function(o){
    if(o.lk)return;
    var r=(o.rot||0)*Math.PI/180,cs=Math.abs(Math.cos(r)),sn=Math.abs(Math.sin(r));
    pon(o,"x","y",(v?cs*o.w+sn*o.h:sn*o.w+cs*o.h)/2);
  });
  (S.txts||[]).forEach(function(t){if(!t.lk)pon(t,"x","y")});
  (S.pipes||[]).forEach(function(q){if(q.x1!=null&&!q.lk){pon(q,"x1","y1");pon(q,"x2","y2")}});
  rooms().forEach(function(r){pon(r,"x","y")});
  (S.dims||[]).forEach(function(q){endMedida(segs,q,.6*ppm)});
  moveNodes(cad.nodos.map(function(k){return[k,mv[k][0],mv[k][1]]}));
  endTopo(cad.nodos);
  (S.dims||[]).forEach(function(q,i){if(sync[i])q.s=dimRelabel(q)});
  /* los tubos puestos a mano desde o hasta lo que se movió ya no sirven */
  if(S.tr){Object.keys(S.tr).forEach(function(k){if(movidos[k]||(S.tr[k]&&movidos[S.tr[k].f]))delete S.tr[k]});if(!Object.keys(S.tr).length)delete S.tr}
  normWins();
  return P;
}
/* por defecto se corre la pared que no comparte con nadie (o la derecha y la de abajo) */
function czLado(id,eje){
  var inf=ambList().filter(function(q){return q.r.id===id})[0],rc=inf&&ambRect(inf);
  if(!rc)return eje==="w"?"r":"d";
  var v=edVecinos(inf,rc);
  return eje==="w"?(v.r&&!v.l?"l":"r"):(v.d&&!v.u?"u":"d");
}
/* la frase de qué más cambió */
function czDice(P){
  if(!P)return"";
  var t="";
  if(P.otros.length)t+=" · también cambió «"+P.otros.join("», «")+"» (comparten esa pared)";
  if(P.tope)t+=" · no se puede más: «"+P.tope+"» no deja";
  if(P.lk)t+=" · hay una pared bloqueada en esa línea: suelta su candado para cambiar la medida";
  return t;
}

/* ---------- desde una medida del plano ---------- */
/* ¿esta medida es el ancho o el largo de un ambiente? */
function czDimCuarto(d){
  if(d.ar)return null;
  var hz=Math.abs(d.y1-d.y2)<2,vt=Math.abs(d.x1-d.x2)<2;
  if(hz===vt)return null;
  var tol=2*cotaHalf()+4,best=null,bd=.8*S.ppm;
  ambList().forEach(function(q){
    var rc=ambRect(q);if(!rc)return;
    var a=hz?Math.min(d.x1,d.x2):Math.min(d.y1,d.y2),b=hz?Math.max(d.x1,d.x2):Math.max(d.y1,d.y2),r0=hz?rc.x0:rc.y0,r9=hz?rc.x1:rc.y1;
    if(Math.abs(a-r0)>tol||Math.abs(b-r9)>tol)return;
    var pos=hz?d.y1:d.x1,dist=Math.max(0,(hz?rc.y0:rc.x0)-pos,pos-(hz?rc.y1:rc.x1));
    if(dist<bd){bd=dist;best={id:q.r.id,n:q.r.n||"Cuarto",eje:hz?"w":"h",m:(r9-r0)/S.ppm}}
  });
  return best;
}
function czMedida(q,metros){
  if(!(metros>=CZ_MIN&&metros<=30)){toast("Escribe una medida desde "+lenTextM(CZ_MIN));renderInsp();return}
  var antes=snapshot(),P=czMover(q.id,q.eje,metros,czLado(q.id,q.eje));
  if(!P){toast("No pude mover esa pared: usa «Editar o mover» tocando el cuarto");renderInsp();return}
  if(snapshot()!==antes){commit();render()}
  renderInsp();
  toast("«"+q.n+"»: "+(q.eje==="w"?"ancho ":"largo ")+lenTextM(P.queda)+czDice(P),"Deshacer",function(){undo();renderInsp()});
}
