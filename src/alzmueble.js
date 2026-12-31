/* ================= LOS MUEBLES EN LA VISTA DE LA PARED =================
   Cada mueble se arma con cajas puestas en su sitio: las de un mueble con despiece salen de sus propias piezas (dzBoxes); las piezas sueltas
   (refrigerador, cama, inodoro…) tienen aquí un modelo sencillo. De las mismas cajas salen el frente (2D), el bulto (isométrica) y la vista
   desde arriba. «Mueble» (genérico) y los símbolos dibujados sin despiece no se sabe cómo son: se quedan como una caja.
   Una caja: {x1,x2,y1,y2 (unidades de hoja desde el centro del mueble, en sus ejes; +y es su frente), z1,z2 (m desde su base), k, r}.
   k: c cuerpo · f puerta o frente · t cubierta o tapa · g vidrio · d hueco u oscuro · m metal · s colchón y cojines · p loza.
   r: redonda (1 = vista de frente, 2 = vista desde arriba). */
var ALZ_MC={c:"#adc0ef",f:"#cdd9f8",t:"#8a9fda",g:"#d6edf8",d:"#6b7aab",m:"#46506f",s:"#e2e9fc",p:"#f0f3fd",n:"#d3bb8f",v:"#9ccf98"};
var ALZ_MEM={n:0,c:{}};

/* el nombre sin lo que va entre paréntesis y, si aun así no cabe en w, cortado con «…» */
function alzShort(n,w,fs){
  var s=String(n).replace(/\s*\(.*$/,"")||String(n);
  if(alzW(s,fs,600)<=w)return s;
  while(s.length>3&&alzW(s+"…",fs,600)>w)s=s.slice(0,-1);
  return s.replace(/\s+$/,"")+"…";
}

/* {p: las cajas, f: el contorno visto desde arriba si es una L (en los ejes del mueble) o null}; null si no se sabe cómo es */
function alzModel(o,H,az){
  var ud=UD[o.t],key=[o.t,o.w,o.h,H,az>=1.1?"h":az,o.fl?1:0,o.ns||"",S.ppm,o.pv?JSON.stringify(o.pv):"",o.mm?JSON.stringify(o.mm):"",o.pm?JSON.stringify(o.pm):""].join("|"),e=ALZ_MEM.c[key],m=null;
  if(e&&e.ud===ud)return e.m;
  try{
    if(ud){if(ud.despiece)m=alzModelDz(o,ud,az)}
    else if(MBC&&MBC[o.t])m={p:mbcModel(o,H),f:mbcFoot(o)};
    else{m=alzModelOb(o,H);if(m)m={p:m,f:null}}
  }catch(_){m=null}
  if(ALZ_MEM.n>200){ALZ_MEM.c={};ALZ_MEM.n=0}
  ALZ_MEM.c[key]={ud:ud,m:m};ALZ_MEM.n++;
  return m;
}

/* ---------- los muebles con despiece: sus piezas ---------- */
function alzKindDz(q){
  var n=String(q.n||"");
  if(q.m==="vid"||q.m==="esp"||/vidrio|espejo/i.test(n))return"g";
  if(/colch[oó]n/i.test(n))return"s";
  if(/cubierta|mes[oó]n/i.test(n))return"t";
  return q.fr?"f":"c";
}
function alzModelDz(o,ud,az){
  var res=dzRunOf(o,ud),B=dzBoxes(res),a=1e9,b=-1e9,c=1e9,d=-1e9,W,D,z0,out=[],fr=[],fp,f=null;
  if(!B.bb||B.nogeo.length||B.boxes.length>400)return null;
  B.boxes.forEach(function(q){if(!q.fr){a=Math.min(a,q.x1);b=Math.max(b,q.x2);c=Math.min(c,q.y1);d=Math.max(d,q.y2)}});
  if(a>b){a=B.bb.x1;b=B.bb.x2;c=0;d=B.bb.y2}
  W=Math.max(b-a,1);D=Math.max(d-c,1);z0=Math.min(0,B.bb.z1);
  function lx(x){return((x-a)/W-.5)*o.w}
  function ly(y){return(.5-(y-c)/D)*o.h}                 // el frente del despiece (y = 0) es el +y del mueble
  B.boxes.forEach(function(q){
    var p={x1:lx(q.x1),x2:lx(q.x2),y1:ly(q.y2),y2:ly(q.y1),z1:(q.z1-z0)/1000,z2:(q.z2-z0)/1000,k:alzKindDz(q)};
    out.push(p);
    if(q.fr&&/puerta|caj[oó]n|hoja/i.test(q.n)&&!/marco|larguero|travesa|vidrio|panel|cara|refuerzo|fijo/i.test(q.n))fr.push({p:p,n:String(q.n)});
  });
  alzPulls(out,fr,az);
  fp=dzFoot(res);
  if(fp&&fp.nt)f=fp.loops.map(function(lp){return lp.map(function(q){return[lx(q[0]),ly(q[1])]})});
  return{p:out,f:f};
}
/* las jaladeras: el despiece las cuenta pero no dice dónde van, así que se ponen donde se acostumbra */
function alzPulls(out,fr,az){
  var ppm=S.ppm,e=.02*ppm,t=.008;
  fr.forEach(function(it){
    var p=it.p,w=(p.x2-p.x1)/ppm,h=p.z2-p.z1,drawer=/caj[oó]n/i.test(it.n)&&!/puerta/i.test(it.n),L,xc,yc,zc,x,left,right;
    function add(x1,x2,y1,y2,z1,z2){out.push({x1:x1,x2:x2,y1:y1,y2:y2,z1:z1,z2:z2,k:"m"})}
    function side(o2,edge){return o2!==it&&Math.abs(edge)<.03*ppm&&o2.p.z1<p.z2&&o2.p.z2>p.z1}
    if(p.x2-p.x1<p.y2-p.y1){                             // puerta de lado (el brazo corto de una L): la jaladera mira al hueco
      if(h<.15)return;
      L=Math.min(.16,h*.35);zc=az>=1.1?p.z1+.05+L/2:p.z2-.05-L/2;
      x=(p.x1+p.x2)<0?p.x2:p.x1-e;yc=p.y2-.05*ppm;
      add(x,x+e,yc-t*ppm,yc+t*ppm,zc-L/2,zc+L/2);
      return;
    }
    if(w<.1||h<.07)return;
    if(drawer||w>h*1.4){                                 // cajón, o puerta que se levanta
      L=Math.min(.14,w*.4)*ppm;xc=(p.x1+p.x2)/2;zc=drawer?(p.z1+p.z2)/2:p.z1+.05;
      add(xc-L/2,xc+L/2,p.y2,p.y2+e,zc-t,zc+t);
      return;
    }
    L=Math.min(.16,h*.35);
    right=fr.some(function(o2){return side(o2,o2.p.x1-p.x2)});left=fr.some(function(o2){return side(o2,o2.p.x2-p.x1)});
    xc=left&&!right?p.x1+.04*ppm:p.x2-.04*ppm;
    zc=az>=1.1?p.z1+.05+L/2:(h>1.2?clamp(1-az,p.z1+L/2+.03,p.z2-L/2-.03):p.z2-.05-L/2);
    add(xc-t*ppm,xc+t*ppm,p.y2,p.y2+e,zc-L/2,zc+L/2);
  });
}

/* ---------- las piezas sueltas: un modelo sencillo de cada una ----------
   x: fracción del ancho (0 = izquierda, visto de frente) · y: fracción del fondo (0 = atrás, 1 = frente) · z: fracción del alto.
   Atrás y adelante son los mismos del dibujo del plano (la cabecera, el tanque y el respaldo van atrás). */
function alzModelOb(o,H){
  var P=[],w=o.w,h=o.h,t=o.t,wm=w/S.ppm,hm=h/S.ppm,i,n,s,a,fx,fy,r;
  function B(x0,x1,y0,y1,z0,z1,k,rd){P.push({x1:(x0-.5)*w,x2:(x1-.5)*w,y1:(y0-.5)*h,y2:(y1-.5)*h,z1:z0*H,z2:z1*H,k:k,r:rd||0})}
  function disc(cx,cz,rm,y0,y1,k){P.push({x1:(cx-.5)*w-rm*S.ppm,x2:(cx-.5)*w+rm*S.ppm,y1:(y0-.5)*h,y2:(y1-.5)*h,z1:cz-rm,z2:cz+rm,k:k,r:1})}
  function legs(mx,my,z1,k){var dx=mx/wm,dy=my/hm;[[.02,.03],[.98-dx,.03],[.02,.97-dy],[.98-dx,.97-dy]].forEach(function(q){B(q[0],q[0]+dx,q[1],q[1]+dy,0,z1,k)})}
  switch(t){
    case"gra":
      n=obSteps(o);
      for(i=0;i<n;i++)B(i/n,(i+1)/n,0,1,0,(o.fl?n-i:i+1)/n,"c");
      break;
    case"ref":
      B(0,1,0,.86,0,.03,"d");B(0,1,0,.9,.03,1,"c");
      B(.02,.98,.9,.96,.035,.65,"f");B(.02,.98,.9,.96,.665,.995,"f");
      B(.83,.87,.96,1,.42,.62,"m");B(.83,.87,.96,1,.69,.82,"m");
      break;
    case"est":
      B(.02,.98,.05,.86,0,.06,"d");B(0,1,0,.92,.06,.94,"c");B(0,1,0,.98,.94,.965,"t");
      r=Math.min(.16*wm,.16*hm);fx=r/wm;fy=r/hm;
      [[.27,.28],[.73,.28],[.27,.7],[.73,.7]].forEach(function(c){B(c[0]-fx,c[0]+fx,c[1]-fy,c[1]+fy,.965,.985,"d",2)});
      B(.06,.94,.92,.96,.1,.66,"f");B(.16,.84,.96,.97,.2,.52,"g");B(.14,.86,.96,.995,.69,.72,"m");B(0,1,.92,.96,.74,.93,"c");
      [.16,.39,.61,.84].forEach(function(c){disc(c,.835*H,.022,.96,.99,"m")});
      break;
    case"fre":case"gab":
      n=t==="fre"?2:clamp(Math.round(wm/.6),1,10);
      B(0,1,.02,.86,0,.1,"d");B(0,1,0,.92,.1,.95,"c");B(0,1,0,1,.95,1,"t");
      for(i=0;i<n;i++){
        B(i/n+.005/wm,(i+1)/n-.005/wm,.92,.96,.11,.94,"f");
        a=i%2===0?(i+1)/n-.05/wm:i/n+.035/wm;B(a,a+.016/wm,.96,.99,.66,.84,"m");
      }
      if(t==="fre"){
        B(.07,.46,.16,.84,1,1.004,"d");B(.54,.93,.16,.84,1,1.004,"d");
        B(.485,.515,.06,.12,1.004,1.28,"m");B(.485,.515,.12,.36,1.25,1.28,"m");
      }
      break;
    case"inod":
      B(.32,.68,.27,.7,0,.5,"p");B(.12,.88,.27,.98,.5,.55,"p",2);B(.16,.84,.31,.94,.55,.58,"c",2);
      B(.08,.92,0,.25,.5,.97,"p");B(.05,.95,0,.27,.97,1,"p");B(.14,.26,.25,.28,.84,.88,"m");
      break;
    case"lava":
      B(.36,.64,.12,.5,0,.82,"p");B(0,1,0,1,.82,1,"p");B(.16,.84,.22,.9,1,1.004,"d",2);
      B(.47,.53,.05,.12,1.004,1.2,"m");B(.47,.53,.12,.32,1.16,1.2,"m");
      break;
    case"duch":
      B(0,1,0,1,0,.03,"p");B(.975,1,0,.975,.03,.95,"g");B(0,1,.975,1,.03,.95,"g");
      B(.48,.52,0,.03,.03,.955,"m");B(.48,.52,.03,.22,.94,.955,"m");B(.4,.6,.16,.32,.915,.94,"m",2);B(.6,.63,1,1.02,.42,.56,"m");
      break;
    case"tina":
      B(0,1,0,.1,0,1,"p");B(0,.07,.1,.9,0,1,"p");B(.93,1,.1,.9,0,1,"p");B(.07,.93,.1,.9,0,.25,"p");B(0,1,.9,1,0,1,"p");
      B(.015,.055,.44,.56,1,1.35,"m");B(.055,.13,.47,.53,1.25,1.35,"m");
      break;
    case"lav":case"sec":
      r=Math.min(.36*wm,.3*H);
      B(.03,.97,.03,.9,0,.04,"d");B(0,1,0,.94,.04,1,"c");B(0,1,.94,.97,.8,.98,"t");B(.6,.88,.97,.985,.85,.93,"d");
      disc(.17,.89*H,.028,.97,.995,"m");disc(.5,.42*H,r,.94,.975,"m");disc(.5,.42*H,r*.74,.975,.985,t==="lav"?"g":"d");
      if(t==="sec"){disc(.5,.42*H,r*.2,.985,.99,"m");B(.3,.7,.94,.95,.07,.095,"d")}
      break;
    case"pila":
      B(.04,.14,.06,.94,0,.66,"c");B(.86,.96,.06,.94,0,.66,"c");B(0,1,0,1,.66,.72,"p");
      B(0,1,0,.08,.72,1,"p");B(0,1,.92,1,.72,1,"p");B(0,.07,.08,.92,.72,1,"p");B(.93,1,.08,.92,.72,1,"p");B(.37,.41,.08,.92,.72,1,"p");
      for(i=0;i<4;i++)B(.09,.35,.14+i*.2,.2+i*.2,.72,.96,"c");
      B(.64,.68,0,.06,1,1.28,"m");B(.64,.68,.06,.3,1.24,1.28,"m");
      break;
    case"cama":case"camas":
      [[.01,.06],[.94,.06],[.01,.92],[.94,.92]].forEach(function(q){B(q[0],q[0]+.05,q[1],q[1]+.06,0,.16,"d")});
      B(0,1,.045,1,.16,.55,"c");B(.012,.988,.045,.985,.55,.95,"s");B(.005,.995,.36,.99,.95,1.02,"t");B(0,1,0,.045,0,1.85,"c");
      if(t==="cama"){B(.08,.46,.07,.25,.95,1.2,"p");B(.54,.92,.07,.25,.95,1.2,"p")}else B(.18,.82,.07,.25,.95,1.2,"p");
      break;
    case"arm":
      n=clamp(Math.round(wm/.6),2,4);
      B(.01,.99,.04,.92,0,.03,"d");B(0,1,0,.94,.03,1,"c");
      for(i=0;i<n;i++){                                   // puertas corredizas: van en dos rieles, una sí y otra no
        a=i%2?.97:.94;B(i/n+.003/wm,(i+1)/n-.003/wm,a,a+.03,.04,.98,"f");
        s=i%2?i/n+.03/wm:(i+1)/n-.05/wm;B(s,s+.02/wm,a+.03,a+.045,.42,.56,"m");
      }
      break;
    case"mesa":
      B(0,1,0,1,.93,1,"t");legs(.06,.06,.93,"c");
      break;
    case"banca":
      B(0,1,0,1,.82,1,"t");legs(.05,.05,.82,"c");
      break;
    case"sofa":
      n=clamp(Math.round(wm*.84/.65),1,4);s=.84/n;
      legs(.06,.06,.09,"d");
      B(.08,.92,0,1,.09,.42,"c");B(0,.08,0,1,.09,.72,"c");B(.92,1,0,1,.09,.72,"c");B(.08,.92,0,.24,.42,1,"c");
      for(i=0;i<n;i++){B(.08+i*s+.004,.08+(i+1)*s-.004,.24,.98,.42,.56,"s");B(.08+i*s+.004,.08+(i+1)*s-.004,.24,.4,.56,.94,"s")}
      break;
    case"escr":
      B(0,1,0,1,.94,1,"t");B(.04,.3,.06,.92,0,.94,"c");
      for(i=0;i<3;i++){a=.05+i*.295;B(.045,.295,.92,.95,a,a+.275,"f");B(.12,.22,.95,.97,a+.126,a+.149,"m")}
      B(.94,.965,.06,.92,0,.94,"c");B(.3,.94,.06,.09,.42,.94,"c");
      break;
    default:return null;
  }
  return P;
}

/* ---------- el mueble puesto frente a la pared ----------
   Las cajas en las medidas de la vista: x (m desde la izquierda de quien mira), d (m desde la cara de la pared), z (m desde el piso).
   null si no hay modelo o si el mueble está en un ángulo que no es el de la pared. */
function alzPlace(o,az,ht,g,sg,xv){
  var a=(o.rot||0)*Math.PI/180,q=Math.abs(Math.cos(a)*g.ux+Math.sin(a)*g.uy),m,M,hw=cotaHalf(),ppm=S.ppm;
  if(q>.06&&q<.998)return null;
  m=alzModel(o,ht,az);if(!m)return null;
  M=obMap(o);
  function at(x,y){var s=M(x,y),f=alzFr(g,s[0],s[1]);return[xv(f.s),(f.d*sg-hw)/ppm]}
  return{
    p:m.p.map(function(p){
      if(p.pg){                                             // un bulto con contorno propio: sus puntos, y la caja que lo encierra
        var pg=p.pg.map(function(c){var u=at(c[0],c[1]);return[u[0],Math.max(0,u[1])]}),xs=pg.map(function(c){return c[0]}),ds=pg.map(function(c){return c[1]});
        return{x0:Math.min.apply(null,xs),x1:Math.max.apply(null,xs),d0:Math.min.apply(null,ds),d1:Math.max.apply(null,ds),z0:az+p.z1,z1:az+p.z2,k:p.k,r:0,pg:pg};
      }
      var u=at(p.x1,p.y1),v=at(p.x2,p.y2);
      return{x0:Math.min(u[0],v[0]),x1:Math.max(u[0],v[0]),d0:Math.max(0,Math.min(u[1],v[1])),d1:Math.max(0,u[1],v[1]),z0:az+p.z1,z1:az+p.z2,k:p.k,r:p.r};
    }),
    f:m.f&&m.f.map(function(lp){return lp.map(function(c){var u=at(c[0],c[1]);return[u[0],Math.max(0,u[1])]})})
  };
}

/* ---------- el frente (2D): de lo de atrás a lo de adelante ---------- */
function alzFront2(g,parts,X,Z){
  parts.slice().sort(function(a,b){return a.d1-b.d1||a.d0-b.d0}).forEach(function(p){
    var x=X(p.x0),w=Math.max(X(p.x1)-x,.6),y=Z(p.z1),hh=Math.max(Z(p.z0)-y,.6),ex={"fill-opacity":p.k==="g"?.5:1},sw=p.k==="m"?.5:.9;
    if(p.r===1)el(g,"ellipse",{cx:f1(x+w/2),cy:f1(y+hh/2),rx:f1(w/2),ry:f1(hh/2),fill:ALZ_MC[p.k],stroke:ALZ_C.obS,"stroke-width":sw,"fill-opacity":ex["fill-opacity"]});
    else alzRect(g,x,y,w,hh,ALZ_MC[p.k],ALZ_C.obS,sw,ex);
  });
}

/* ---------- en isométrica: las cajas redondas ---------- */
function alzHull(pts){
  var p=pts.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1]}),lo=[],up=[],i;
  function turn(o,a,b){return(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])}
  for(i=0;i<p.length;i++){while(lo.length>1&&turn(lo[lo.length-2],lo[lo.length-1],p[i])<=0)lo.pop();lo.push(p[i])}
  for(i=p.length-1;i>=0;i--){while(up.length>1&&turn(up[up.length-2],up[up.length-1],p[i])<=0)up.pop();up.push(p[i])}
  lo.pop();up.pop();return lo.concat(up);
}
function alzIsoRound(g,Q,b,fill,op){
  var gg=el(g,"g",{"data-pk":b.pk,"data-id":b.id,style:"cursor:pointer"}),n=20,i,a,top=[],bot=[],cx=(b.x1+b.x2)/2,cy=(b.y1+b.y2)/2,cz=(b.z1+b.z2)/2,ex={"fill-opacity":op};
  for(i=0;i<n;i++){
    a=i/n*2*Math.PI;
    if(b.r===1)top.push(Q(cx+(b.x2-b.x1)/2*Math.cos(a),b.y1,cz+(b.z2-b.z1)/2*Math.sin(a)));      // un disco en la cara de adelante
    else{
      top.push(Q(cx+(b.x2-b.x1)/2*Math.cos(a),cy+(b.y2-b.y1)/2*Math.sin(a),b.z2));
      bot.push(Q(cx+(b.x2-b.x1)/2*Math.cos(a),cy+(b.y2-b.y1)/2*Math.sin(a),b.z1));
    }
  }
  if(b.r!==1)alzPoly(gg,alzHull(top.concat(bot)),dzvShade(fill,.82),"#4f5f93",.9,ex);
  alzPoly(gg,top,b.r===1?fill:dzvShade(fill,1.2),"#4f5f93",.9,ex);
}
/* un bulto de contorno propio (una L, una mesa ochavada…): sus costados que se ven, del más lejano al más cercano, y la tapa */
function alzIsoPrism(g,Q,b,m,fill,op){
  var gg=el(g,"g",{"data-pk":b.pk,"data-id":b.id,style:"cursor:pointer"}),p=b.pg,n=p.length,A=0,i,a,c,nx,ny,caras=[],ex={"fill-opacity":op};
  for(i=0;i<n;i++){a=p[i];c=p[(i+1)%n];A+=a[0]*c[1]-c[0]*a[1]}
  for(i=0;i<n;i++){
    a=p[i];c=p[(i+1)%n];nx=c[1]-a[1];ny=a[0]-c[0];if(A<0){nx=-nx;ny=-ny}
    if(m*nx-ny<=1e-9)continue;
    caras.push({a:a,c:c,d:m*(a[0]+c[0])-(a[1]+c[1]),lado:Math.abs(nx)>Math.abs(ny)});
  }
  caras.sort(function(p,q){return p.d-q.d}).forEach(function(f){
    alzPoly(gg,[Q(f.a[0],f.a[1],b.z1),Q(f.c[0],f.c[1],b.z1),Q(f.c[0],f.c[1],b.z2),Q(f.a[0],f.a[1],b.z2)],f.lado?dzvShade(fill,.8):fill,"#4f5f93",.9,ex);
  });
  alzPoly(gg,p.map(function(q){return Q(q[0],q[1],b.z2)}),dzvShade(fill,1.35),"#4f5f93",.9,ex);
}
/* el contorno de lo elegido en isométrica: las tres caras que se ven de la caja que encierra al mueble */
function alzIsoSel(g,Q,x1,x2,y1,y2,z1,z2,m){
  var sd=m>0?x2:x1;
  [[Q(x1,y1,z1),Q(x2,y1,z1),Q(x2,y1,z2),Q(x1,y1,z2)],[Q(sd,y1,z1),Q(sd,y2,z1),Q(sd,y2,z2),Q(sd,y1,z2)],[Q(x1,y1,z2),Q(x2,y1,z2),Q(x2,y2,z2),Q(x1,y2,z2)]].forEach(function(pl){
    alzPoly(g,pl,"none",ALZ_C.sel,2.4,{"pointer-events":"none"});
  });
}

/* ---------- la franja «visto desde arriba», bajo la pared y alineada con ella ---------- */
/* cuánto fondo (m) se dibuja; 0 = no hay franja */
function alzPlanD(sc){
  var d=0;
  if(!ALZ.tg.top||!sc.ob.length)return 0;
  sc.ob.forEach(function(ob){d=Math.max(d,ob.d1)});
  if(ALZ.dr&&ALZ.dr.plan&&ALZ.dr.dm)return ALZ.dr.dm;                        // arrastrando, la franja no cambia de tamaño bajo el dedo
  if(ALZ.sel&&ALZ.sel.k==="obj")return clamp(d+.4,.7,2.6);                    // con uno elegido, sitio para alejarlo de la pared (y ver a su vecino de adelante)
  return clamp(d,.3,2.2);
}
function alzDrawPlan(g,sc,X,k,yw){
  var dm=alzPlanD(sc),x0=X(0),x1=X(sc.L),sel=ALZ.sel,pg;
  if(!dm)return;
  pg=el(g,"g",{"data-plan":"1"});
  var oc=alzOcc();                                   // ningún rótulo de la franja se monta sobre otro
  var lim=ALZ.dr&&ALZ.dr.plan?9:dm;                  // arrastrando en la franja, la pieza no se achata en el borde
  function Y(d){return yw+Math.min(d,lim)*k}
  alzTx(pg,x0,yw-9,"Visto desde arriba",{an:"start",fs:10.5,fw:700,col:ALZ_C.mut,halo:0});
  alzRect(pg,x0,yw-4,x1-x0,4,ALZ_C.wallS,"none",0);
  sc.ops.forEach(function(op){
    alzRect(pg,X(Math.max(0,op.x0)),yw-4,X(Math.min(sc.L,op.x1))-X(Math.max(0,op.x0)),4,op.door?ALZ_C.door:(op.kd==="h"?"#fffefb":ALZ_C.glass),"none",0);
  });
  /* primero lo que está en el piso y encima, punteado, lo colgado (como en el plano) */
  var tx=[],se=sel&&sel.k==="obj"?alzFind(sc,sel):null,G=se?alzGaps(sc,se.o):null,choca=se?alzTapa(sc,se.o).length>0:false;
  var oq=alzOcupado(sc);
  if(oq){
    var tq="muebles "+lenNumM(oq.usa)+" · libre "+lenNumM(oq.libre),xr=Math.max(x1,(ALZ.cw||0)-6),ini=x0+alzW("Visto desde arriba",10.5,700)+12;
    if(ini+alzW(tq,10,600)>xr)tq="libre "+lenNumM(oq.libre);       // en el teléfono puede no caber todo
    if(ini+alzW(tq,10,600)<=xr)alzTx(pg,xr,yw-9,tq,{an:"end",fs:10,fw:600,col:ALZ_C.mut,halo:0});
  }
  sc.ob.slice().sort(function(a,b){return(a.az>=.9?1:0)-(b.az>=.9?1:0)||(a.id===(sel&&sel.id)?1:0)-(b.id===(sel&&sel.id)?1:0)}).forEach(function(ob){
    var hung=ob.az>=.9,isSel=sel&&sel.k==="obj"&&sel.id===ob.id,gi=el(pg,"g",{"data-pk":"obj","data-id":ob.id,"data-plan":"1",style:"cursor:grab"}),
        loops=ob.foot||[[[ob.x0,ob.d0],[ob.x1,ob.d0],[ob.x1,ob.d1],[ob.x0,ob.d1]]],ex=hung?{"stroke-dasharray":"4 3","fill-opacity":0}:{"fill-opacity":.45};
    loops.forEach(function(lp){alzPoly(gi,lp.map(function(c){return[X(c[0]),Y(c[1])]}),ALZ_C.ob,isSel?(choca?ALZ_C.red:ALZ_C.sel):ALZ_C.obS,isSel?2.4:1.2,ex)});
    if(!hung||isSel)tx.push({ob:ob,g:gi,loops:loops,sel:isSel});
  });
  if(G){alzVecinos(pg,sc,G,X,Y,lim,oc);alzDrawEspacio(pg,sc,G,X,Y,lim,oc)}
  /* los rótulos van después, de izquierda a derecha: así el que se omite por falta de lugar es el del medio y no los de los lados */
  tx.sort(function(a,b){return a.ob.x0-b.ob.x0}).forEach(function(q){
    var ob=q.ob,w=X(ob.x1)-X(ob.x0),cx=(X(ob.x0)+X(ob.x1))/2,nm;
    if(w>28&&Y(ob.d1)-Y(ob.d0)>30){
      nm=alzShort(ob.name,w-2,9.5);
      if(alzW(nm,9.5,600)<=w-2&&oc.put(oc.box(cx,Y(ob.d0)+13,nm,9.5,"middle")))alzTx(q.g,cx,Y(ob.d0)+13,nm,{fs:9.5,fw:600,col:"#33407a"});
    }
    if(q.sel&&G&&Y(ob.d1)-Y(ob.d0)>44){                // del elegido, lo que de verdad ocupa: ancho × fondo
      nm=lenNumM(G.A.w)+" × "+lenNumM(G.A.h);
      if(alzW(nm,9.5,700)<=w+6&&oc.put(oc.box(cx,Y(ob.d0)+25,nm,9.5,"middle")))alzTx(q.g,cx,Y(ob.d0)+25,nm,{fs:9.5,fw:700,col:"#33407a"});
    }
    /* cuánto sale de la pared cada frente (en una L, los dos brazos) */
    if(ALZ.tg.med)q.loops.forEach(function(lp){
      var i,a,b,t,mx,my;
      for(i=0;i<lp.length;i++){
        a=lp[i];b=lp[(i+1)%lp.length];
        if(Math.abs(a[1]-b[1])>.01||a[1]<.05||a[1]<(ob.d0+.05))continue;
        t=lenNumM(a[1]);mx=(X(a[0])+X(b[0]))/2;my=Y(a[1])-3;
        if(Math.abs(X(a[0])-X(b[0]))>alzW(t,9.5)*.8&&Y(a[1])-yw>13&&oc.put(oc.box(mx,my,t,9.5,"middle")))alzTx(q.g,mx,my,t,{fs:9.5,fw:700,col:"#33407a"});
      }
    });
  });
  /* el imán: dónde se pegó */
  if(ALZ.dr&&ALZ.dr.plan&&ALZ.dr.moved){
    if(ALZ.dr.gx!=null)alzLn(pg,X(ALZ.dr.gx),yw-4,X(ALZ.dr.gx),Y(Math.min(lim,dm)),ALZ_C.sel,1.4,"5 4");
    if(ALZ.dr.gd!=null)alzLn(pg,x0,Y(ALZ.dr.gd),x1,Y(ALZ.dr.gd),ALZ_C.sel,1.4,"5 4");
  }
}
