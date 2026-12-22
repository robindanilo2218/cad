/* ================= IMÁN DE LOS MUEBLES EN EL PLANO =================
   Al arrastrar un mueble se pega a las caras de las paredes y a los otros muebles (juntos, o dejando lo que alguno pide libre),
   se alinea con ellos y, junto a una puerta, se detiene en su borde. Se prende y apaga con el mismo «Imán» de las medidas.
   Mientras se arrastra: líneas guía, verde donde quedó tocando, rojo donde se encima y cuánto queda hasta lo que tiene a cada lado.
   Solo con muebles rectos (girados 0, 90, 180 o 270°) y paredes horizontales o verticales; lo demás se mueve como siempre.
   Lados en el plano: L izquierda, R derecha, T arriba, B abajo. Medidas en unidades de hoja. */
var PIM_OP={L:"R",R:"L",T:"B",B:"T"};

function pimRecto(o){var r=((o.rot||0)%90+90)%90;return r<.5||r>89.5}
function pimBox(o){
  var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  obCorners(o,0).forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  return{x0:x0,x1:x1,y0:y0,y1:y1};
}
/* lo que pide libre cada lado de un mueble (el mismo «Espacio que pide» de la vista de pared), según quede girado */
function pimSp(o){
  var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),sp=alzSp(o),r={L:0,R:0,T:0,B:0};
  [["i",-c,-s],["d",c,s],["f",-s,c],["a",s,-c]].forEach(function(q){
    var k=Math.abs(q[1])>=Math.abs(q[2])?(q[1]>0?"R":"L"):(q[2]>0?"B":"T");
    r[k]=Math.max(r[k],sp[q[0]]*S.ppm);
  });
  return r;
}
function pimZ(o){var z=alzObAz(o);return{z0:z,z1:z+alzObH(o)}}
function pimNivel(a,b){return a.z0<b.z1-.02&&b.z0<a.z1-.02}
/* a qué se puede pegar: paredes, puertas (su borde, para no taparlas) y los otros muebles que se ven */
function pimObst(o){
  var out=[],hw=cotaHalf(),prof=hw+.6*S.ppm;
  S.walls.forEach(function(w){
    var g=objOn("wall",w,true)&&wallGeom(w);
    if(!g||(Math.abs(g.ux)>.03&&Math.abs(g.uy)>.03))return;
    out.push({k:"wall",x0:Math.min(g.A.x,g.B.x)-hw,x1:Math.max(g.A.x,g.B.x)+hw,y0:Math.min(g.A.y,g.B.y)-hw,y1:Math.max(g.A.y,g.B.y)+hw});
  });
  S.wins.forEach(function(v){
    var s=winIsDoor(v)&&objOn("win",v,true)&&winSpan(v),hz;
    if(!s)return;
    hz=Math.abs(s.uy)<.03;if(!hz&&Math.abs(s.ux)>.03)return;
    out.push(hz?{k:"door",eje:"x",x0:Math.min(s.x1,s.x2),x1:Math.max(s.x1,s.x2),y0:s.y1-prof,y1:s.y1+prof}
      :{k:"door",eje:"y",y0:Math.min(s.y1,s.y2),y1:Math.max(s.y1,s.y2),x0:s.x1-prof,x1:s.x1+prof});
  });
  objsList().forEach(function(q){
    var b,z;
    if(q.id===o.id||!objOn("obj",q,true))return;
    b=pimBox(q);b.k="obj";b.o=q;b.sp=pimSp(q);z=pimZ(q);b.z0=z.z0;b.z1=z.z1;out.push(b);
  });
  out.yo=pimZ(o);out.yo.sp=pimSp(o);
  return out;
}
function pimPide(o,sp,lado,q){
  var r=sp[lado]||0;
  if(q.k==="obj"){
    r=Math.max(r,q.sp[PIM_OP[lado]]);
    if((o.t==="est"&&q.o.t==="ref")||(o.t==="ref"&&q.o.t==="est"))r=Math.max(r,.15*S.ppm);   // el calor de la estufa junto al refri
  }
  return r;
}
function pimOvl(a0,a1,b0,b1){return a0<b1-.05&&b0<a1-.05}
/* ¿es un mueble que queda arriba o abajo, sin chocar? */
function pimOtroNivel(obs,q){return q.k==="obj"&&!pimNivel(obs.yo,q)}
/* de los lugares «buenos» a menos de tol, el más cercano: [dónde, prioridad, línea guía, contra qué] */
function pimEje(c,v,tol){
  var b=null,bs=1e9;
  c.forEach(function(q){var dif=Math.abs(q[0]-v),s=dif+q[1]*.004*S.ppm;if(dif<=tol&&s<bs){bs=s;b=q}});
  return b;
}
/* dónde queda el centro (x, y) si el dedo lo lleva a (nx, ny) */
function pimSnap(o,obs,nx,ny,tol,step){
  var b=pimBox(o),w=b.x1-b.x0,h=b.y1-b.y0,sp=obs.yo.sp,x0=nx-w/2,y0=ny-h/2,c=[],m,res={x:snapTo(nx,step),y:snapTo(ny,step),gx:null,gy:null};
  obs.forEach(function(q){
    var a,z;
    if(q.k==="door"){if(q.eje==="x"&&pimOvl(y0,y0+h,q.y0,q.y1))c.push([q.x1,0,q.x1,q],[q.x0-w,0,q.x0,q]);return}
    if(pimOtroNivel(obs,q)){c.push([q.x0,1,q.x0,q],[q.x1-w,1,q.x1,q],[q.x1,1,q.x1,q],[q.x0-w,1,q.x0,q]);return}
    if(pimOvl(y0,y0+h,q.y0,q.y1)){
      a=pimPide(o,sp,"L",q);z=pimPide(o,sp,"R",q);
      c.push([q.x1,0,q.x1,q],[q.x0-w,0,q.x0,q]);
      if(a>0)c.push([q.x1+a,-1,q.x1+a,q]);
      if(z>0)c.push([q.x0-w-z,-1,q.x0-z,q]);
    }else if(q.k==="obj")c.push([q.x0,1,q.x0,q],[q.x1-w,1,q.x1,q]);     // en otra fila: parejos de un lado
  });
  m=pimEje(c,x0,tol);
  if(m){x0=m[0];res.x=x0+w/2;res.gx={at:m[2],q:m[3]}}else x0=res.x-w/2;
  c=[];
  obs.forEach(function(q){
    var a,z;
    if(q.k==="door"){if(q.eje==="y"&&pimOvl(x0,x0+w,q.x0,q.x1))c.push([q.y1,0,q.y1,q],[q.y0-h,0,q.y0,q]);return}
    if(pimOtroNivel(obs,q)){c.push([q.y0,1,q.y0,q],[q.y1-h,1,q.y1,q],[q.y1,1,q.y1,q],[q.y0-h,1,q.y0,q]);return}
    if(pimOvl(x0,x0+w,q.x0,q.x1)){
      a=pimPide(o,sp,"T",q);z=pimPide(o,sp,"B",q);
      c.push([q.y1,0,q.y1,q],[q.y0-h,0,q.y0,q]);
      if(a>0)c.push([q.y1+a,-1,q.y1+a,q]);
      if(z>0)c.push([q.y0-h-z,-1,q.y0-z,q]);
    }else if(q.k==="obj")c.push([q.y0,1,q.y0,q],[q.y1-h,1,q.y1,q]);
  });
  m=pimEje(c,y0,tol);
  if(m){res.y=m[0]+h/2;res.gy={at:m[2],q:m[3]}}
  pimTope(res,w,h,obs);
  return res;
}
/* las paredes hacen de tope: si se empuja un poco contra una, se queda en su cara; empujando más de medio mueble, pasa al otro lado */
function pimTope(res,w,h,obs){
  var stop=Math.min(Math.min(w,h)*.5,.35*S.ppm);
  obs.forEach(function(q){
    var x=res.x-w/2,y=res.y-h/2,v,a,z,at;
    if(q.k!=="wall"||!(pimOvl(x,x+w,q.x0,q.x1)&&pimOvl(y,y+h,q.y0,q.y1)))return;
    v=q.x1-q.x0<q.y1-q.y0;                     // pared vertical: se sale por la izquierda o por la derecha
    a=v?q.x0-w:q.y0-h;z=v?q.x1:q.y1;
    at=Math.abs(a-(v?x:y))<Math.abs(z-(v?x:y))?a:z;
    if(Math.abs(at-(v?x:y))>stop)return;
    if(v){res.x=at+w/2;res.gx={at:at===z?q.x1:q.x0,q:q}}else{res.y=at+h/2;res.gy={at:at===z?q.y1:q.y0,q:q}}
  });
}
/* lo que hay libre hasta lo más cercano de cada lado */
function pimHuecos(o,obs){
  var b=pimBox(o),r={};
  function pon(k,v,q){if(!r[k]||v<r[k].v)r[k]={v:v,q:q}}
  obs.forEach(function(q){
    if(q.k==="door"||pimOtroNivel(obs,q))return;
    if(pimOvl(b.y0,b.y1,q.y0,q.y1)){if(q.x1<=b.x0+.5)pon("L",b.x0-q.x1,q);else if(q.x0>=b.x1-.5)pon("R",q.x0-b.x1,q)}
    if(pimOvl(b.x0,b.x1,q.x0,q.x1)){if(q.y1<=b.y0+.5)pon("T",b.y0-q.y1,q);else if(q.y0>=b.y1-.5)pon("B",q.y0-b.y1,q)}
  });
  return r;
}
function pimTol(px){return clamp(px/view.k,2,.2*S.ppm)}
/* al poner un mueble nuevo: si se tocó cerca de una pared o de otro mueble, queda pegado */
function pimAlPoner(o,p){
  var q;
  if(!imanOn()||!pimRecto(o))return;
  q=pimSnap(o,pimObst(o),p.x,p.y,pimTol(14),5);
  o.x=clamp(r1(q.x),0,PW);o.y=clamp(r1(q.y),0,PH);
}
/* un paso del arrastre: con imán se pega; sin imán (o girado en diagonal), a la cuadrícula de siempre */
function pimArrastra(d,p,e){
  var o=d.o,nx=p.x+d.ox,ny=p.y+d.oy,q=null,x,y;
  if(pimRecto(o)){
    if(!d.obs)d.obs=pimObst(o);
    if(imanOn())q=pimSnap(o,d.obs,nx,ny,pimTol(e.pointerType==="mouse"?9:14),d.step);
  }
  if(!q)q={x:snapTo(nx,d.step),y:snapTo(ny,d.step),gx:null,gy:null};
  x=r1(q.x);y=r1(q.y);
  if(x!==o.x||y!==o.y||!d.snap){o.x=x;o.y=y;schedule()}
  d.snap=q;
}
/* lo que se ve encima del plano mientras se arrastra */
function pimMarca(g,d){
  if(!d.obs||!d.snap)return;
  var o=d.o,k=view.k,b=pimBox(o),eps=.006*S.ppm,H=pimHuecos(o,d.obs),ln=function(x1,y1,x2,y2,col,w,dash){
    var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col,"stroke-width":w/k,"stroke-linecap":"round","data-pim":"1"};
    if(dash)a["stroke-dasharray"]=(5/k)+" "+(4/k);
    el(g,"line",a);
  };
  /* lo que se está encimando, en rojo (y de ese lado no se mide: sería engañoso) */
  var enc=[];
  d.obs.forEach(function(q){
    if(q.k==="door"||pimOtroNivel(d.obs,q))return;
    var x0=Math.max(b.x0,q.x0),x1=Math.min(b.x1,q.x1),y0=Math.max(b.y0,q.y0),y1=Math.min(b.y1,q.y1);
    if(x1-x0<=1||y1-y0<=1)return;
    enc.push(q);
    el(g,"rect",{x:f1(x0),y:f1(y0),width:f1(x1-x0),height:f1(y1-y0),fill:"#d92d20","fill-opacity":.32,stroke:"#d92d20","stroke-width":1.6/k,"data-pim":"enc"});
  });
  function tapado(K){return enc.some(function(q){return K==="L"?q.x0<b.x0-eps:(K==="R"?q.x1>b.x1+eps:(K==="T"?q.y0<b.y0-eps:q.y1>b.y1+eps))})}
  /* guías: la línea contra la que se pegó */
  var gx=d.snap.gx,gy=d.snap.gy,m=14/k;
  if(gx)ln(gx.at,Math.min(b.y0,gx.q.k==="obj"?gx.q.y0:b.y0)-m,gx.at,Math.max(b.y1,gx.q.k==="obj"?gx.q.y1:b.y1)+m,SELC,1.6,true);
  if(gy)ln(Math.min(b.x0,gy.q.k==="obj"?gy.q.x0:b.x0)-m,gy.at,Math.max(b.x1,gy.q.k==="obj"?gy.q.x1:b.x1)+m,gy.at,SELC,1.6,true);
  ["L","R","T","B"].forEach(function(K){
    var h=H[K],q,hz=K==="L"||K==="R",c,a,z,txt,pw,ph,px,py;
    if(!h||h.v<-eps||tapado(K))return;
    q=h.q;
    c=hz?(Math.max(b.y0,q.y0)+Math.min(b.y1,q.y1))/2:(Math.max(b.x0,q.x0)+Math.min(b.x1,q.x1))/2;
    if(h.v<=eps){                                                   // tocando: raya verde en ese borde
      if(hz){a=K==="L"?b.x0:b.x1;ln(a,Math.max(b.y0,q.y0),a,Math.min(b.y1,q.y1),"#1f9d55",4.5)}
      else{a=K==="T"?b.y0:b.y1;ln(Math.max(b.x0,q.x0),a,Math.min(b.x1,q.x1),a,"#1f9d55",4.5)}
      return;
    }
    if(h.v>3*S.ppm)return;
    a=K==="L"?q.x1:(K==="R"?b.x1:(K==="T"?q.y1:b.y1));z=a+h.v;
    if(hz){ln(a,c,z,c,"#9a5b00",1.6);ln(a,c-5/k,a,c+5/k,"#9a5b00",1.6);ln(z,c-5/k,z,c+5/k,"#9a5b00",1.6)}
    else{ln(c,a,c,z,"#9a5b00",1.6);ln(c-5/k,a,c+5/k,a,"#9a5b00",1.6);ln(c-5/k,z,c+5/k,z,"#9a5b00",1.6)}
    /* el número, sin montarse sobre la pieza: si el hueco es chico, se corre hacia afuera */
    txt=lenText(h.v);pw=(txt.length*7.2+12)/k;ph=21/k;
    px=hz?(K==="L"?Math.min(a+h.v/2,b.x0-pw/2-3/k):Math.max(a+h.v/2,b.x1+pw/2+3/k)):c;
    py=hz?c:(K==="T"?Math.min(a+h.v/2,b.y0-ph/2-3/k):Math.max(a+h.v/2,b.y1+ph/2+3/k));
    pill(g,px,py,txt);
  });
}
