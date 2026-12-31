/* ================= CATÁLOGO GRANDE: MUEBLES, DIVISIONES Y FORMAS =================
   Cada pieza: medidas (m), alto (ht), a qué altura va colgada (az), su dibujo en planta (d) y sus bultos para la vista de pared y el 3D (m).
   Todo va en fracciones del ancho (x, desde la izquierda) y del fondo (y, desde atrás: el lado que se pega a la pared), así sirve a cualquier medida.
     pg(ancho,fondo) = el contorno si no es un rectángulo · nb = sin marco · oval = redonda · asim = se puede voltear como en un espejo
     flat = alfombra: no estorba · pos: "c" al centro, "k" en esquina (sin él, contra la pared) · sp = lo libre que pide (m): i, d, f, a */
var MBC={};

/* ---------- contornos ---------- */
function mbcOval(){var p=[],i,a;for(i=0;i<28;i++){a=i/28*2*Math.PI;p.push([.5+.5*Math.cos(a),.5+.5*Math.sin(a)])}return p}
function mbcL(fx,fy){return[[0,0],[1,0],[1,fy],[fx,fy],[fx,1],[0,1]]}
function mbcU(fx,fy){return[[0,0],[1,0],[1,1],[1-fx,1],[1-fx,fy],[fx,fy],[fx,1],[0,1]]}
function mbcT(fx,fy){return[[0,0],[1,0],[1,fy],[.5+fx/2,fy],[.5+fx/2,1],[.5-fx/2,1],[.5-fx/2,fy],[0,fy]]}
function mbcPenta(fx,fy){return[[0,0],[1,0],[1,fy],[fx,1],[0,1]]}
/* un contorno de brazos de d metros de fondo (L y U) */
function mbcArmL(d){return function(w,h){return mbcL(Math.min(.9,d/w),Math.min(.9,d/h))}}
function mbcArmU(d){return function(w,h){return mbcU(Math.min(.45,d/w),Math.min(.9,d/h))}}
function mbcDuch(){var p=[[0,0],[1,0]],i,a;for(i=0;i<=10;i++){a=i/10*Math.PI/2;p.push([.45+.55*Math.cos(a),.45+.55*Math.sin(a)])}p.push([0,1]);return p}

function mbcDef(id,n,w,h,ht,x){x=x||{};x.n=n;x.w=w;x.h=h;x.ht=ht;MBC[id]=x;OB_T[id]={n:n,w:w,h:h};if(x.lab)OB_T[id].lab=x.lab}

/* ---------- la planta ---------- */
function mbcDraw(g,o,M,col,k,pv){
  var d=MBC[o.t],w=o.w,h=o.h,f=o.fl?-1:1,T=obT(o.t),wm=pv?T.w:w/S.ppm,hm=pv?T.h:h/S.ppm;
  function P(x,y){return M((x-.5)*w*f,(y-.5)*h)}
  function seg(a,b,sw){
    var p=P(a[0],a[1]),q=P(b[0],b[1]);
    if(d.dash&&!pv)el(g,"line",{x1:f1(p[0]),y1:f1(p[1]),x2:f1(q[0]),y2:f1(q[1]),stroke:col,"stroke-width":(sw||1.2)*k,"stroke-dasharray":"6 4"});
    else ln(g,p[0],p[1],q[0],q[1],col,(sw||1.2)*k,{amp:.2,over:.3,single:true});
  }
  var Q={wm:wm,hm:hm,
    fx:function(m){return m/wm},fy:function(m){return m/hm},
    l:function(ax,ay,bx,by,sw){seg([ax,ay],[bx,by],sw)},
    po:function(pts,sw,abierto){for(var i=0;i<pts.length-(abierto?1:0);i++)seg(pts[i],pts[(i+1)%pts.length],sw)},
    r:function(x0,y0,x1,y1,sw){Q.po([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],sw)},
    e:function(cx,cy,rx,ry,sw){obEll(g,M,(cx-.5)*w*f,(cy-.5)*h,rx*w,ry*h,col,(sw||1.2)*k)},
    c:function(cx,cy,rm,sw){obEll(g,M,(cx-.5)*w*f,(cy-.5)*h,rm/wm*w,rm/hm*h,col,(sw||1.2)*k)},
    fill:function(pts,op){el(g,"polygon",{points:pts.map(function(p){var q=P(p[0],p[1]);return f1(q[0])+","+f1(q[1])}).join(" "),fill:col,"fill-opacity":op==null?.07:op,stroke:"none"})}
  };
  if(!d.nb){
    var pts=d.pg?d.pg(wm,hm):[[0,0],[1,0],[1,1],[0,1]];
    Q.fill(pts,d.lleno);
    if(d.oval)Q.e(.5,.5,.5,.5,1.8);else Q.po(pts,1.8);
  }
  if(d.d)d.d(Q);
}
/* ¿el punto (en los ejes de la pieza) cae en su contorno? (una L no se toca por el hueco) */
function mbcHit(o,lx,ly,pad){
  var d=MBC[o.t],f=o.fl?-1:1,p,i,n,a,b;
  if(!d||!d.pg)return true;
  p=d.pg(o.w/S.ppm,o.h/S.ppm).map(function(q){return[(q[0]-.5)*o.w*f,(q[1]-.5)*o.h]});
  if(rmIn(p,lx,ly))return true;
  for(i=0,n=p.length;i<n;i++){a=p[i];b=p[(i+1)%n];if(distSeg(lx,ly,a[0],a[1],b[0],b[1]).d<=pad)return true}
  return false;
}
/* su huella vista desde arriba, para la franja de la vista de pared */
function mbcFoot(o){
  var d=MBC[o.t],f=o.fl?-1:1;
  if(!d||!d.pg)return null;
  return[d.pg(o.w/S.ppm,o.h/S.ppm).map(function(p){return[(p[0]-.5)*o.w*f,(p[1]-.5)*o.h]})];
}

/* ---------- los bultos (vista de pared, 3D y franja desde arriba): z en fracciones del alto ---------- */
function mbcModel(o,H){
  var d=MBC[o.t],P=[],w=o.w,h=o.h,wm=w/S.ppm,hm=h/S.ppm;
  function B(x0,x1,y0,y1,z0,z1,k,r){P.push({x1:(x0-.5)*w,x2:(x1-.5)*w,y1:(y0-.5)*h,y2:(y1-.5)*h,z1:z0*H,z2:z1*H,k:k||"c",r:r||0})}
  var M={wm:wm,hm:hm,H:H,o:o,B:B,
    fx:function(m){return m/wm},fy:function(m){return m/hm},fz:function(m){return m/H},
    /* un bulto con contorno propio */
    G:function(pts,z0,z1,k){
      var q=pts.map(function(p){return[(p[0]-.5)*w,(p[1]-.5)*h]}),xs=q.map(function(p){return p[0]}),ys=q.map(function(p){return p[1]});
      P.push({x1:Math.min.apply(null,xs),x2:Math.max.apply(null,xs),y1:Math.min.apply(null,ys),y2:Math.max.apply(null,ys),z1:z0*H,z2:z1*H,k:k||"c",r:0,pg:q});
    },
    /* un cilindro de pie */
    C:function(cx,cy,rx,ry,z0,z1,k){B(cx-rx,cx+rx,cy-ry,cy+ry,z0,z1,k,2)},
    /* un disco de cara al frente (puertas redondas, ruedas): z y radio en metros */
    D:function(cx,z,r,y0,y1,k){P.push({x1:(cx-.5)*w-r*S.ppm,x2:(cx-.5)*w+r*S.ppm,y1:(y0-.5)*h,y2:(y1-.5)*h,z1:z-r,z2:z+r,k:k,r:1})},
    legs:function(mx,my,z1,k){var dx=mx/wm,dy=my/hm;[[.02,.03],[.98-dx,.03],[.02,.97-dy],[.98-dx,.97-dy]].forEach(function(q){B(q[0],q[0]+dx,q[1],q[1]+dy,0,z1,k)})}
  };
  if(d.m)d.m(M);else if(d.pg)M.G(d.pg(wm,hm),0,1,"c");else B(0,1,0,1,0,1,"c");
  if(o.fl)P.forEach(function(p){var a=p.x1;p.x1=-p.x2;p.x2=-a;if(p.pg)p.pg=p.pg.map(function(q){return[-q[0],q[1]]})});
  return P;
}

/* ================= SALA ================= */
function mbcSofaD(q){
  var n=clamp(Math.round(q.wm*.84/.65),1,4),a=Math.min(.16,q.fx(.17)),i,x;
  q.l(0,.28,1,.28,1.5);q.l(a,.28,a,1);q.l(1-a,.28,1-a,1);
  for(i=1;i<n;i++){x=a+(1-2*a)*i/n;q.l(x,.28,x,1,1)}
}
function mbcSofaM(M){
  var n=clamp(Math.round(M.wm*.84/.65),1,4),s=.84/n,i,B=M.B;
  M.legs(.06,.06,.09,"d");
  B(.08,.92,0,1,.09,.42,"c");B(0,.08,0,1,.09,.72,"c");B(.92,1,0,1,.09,.72,"c");B(.08,.92,0,.24,.42,1,"c");
  for(i=0;i<n;i++){B(.08+i*s+.004,.08+(i+1)*s-.004,.24,.98,.42,.56,"s");B(.08+i*s+.004,.08+(i+1)*s-.004,.24,.4,.56,.94,"s")}
}
mbcDef("sofa2","Sofá de 2",1.4,.85,.85,{lab:"Sofá",d:mbcSofaD,m:mbcSofaM,sp:{f:.4},sin:"love seat dos plazas sala"});
mbcDef("sillon","Sillón",.85,.85,.9,{d:mbcSofaD,m:mbcSofaM,sp:{f:.3},sin:"butaca poltrona una plaza sala"});
mbcDef("sofaL","Sofá en L",2.5,1.8,.85,{asim:1,pos:"k",sp:{f:.3},sin:"esquinero rinconero seccional sala",lab:"Sofá en L",lb:[.55,.22],pg:mbcArmL(.85),
  d:function(q){
    var bx=q.fx(.22),by=q.fy(.22),ax=Math.min(.9,q.fx(.85)),ay=Math.min(.9,q.fy(.85)),ex=q.fx(.16),ey=q.fy(.16),n,i,x,y;
    q.l(bx,by,1,by,1.5);q.l(bx,by,bx,1,1.5);q.l(1-ex,by,1-ex,ay);q.l(bx,1-ey,ax,1-ey);q.l(ax,by,ax,ay,1);q.l(bx,ay,ax,ay,1);
    n=Math.max(1,Math.round((1-ex-ax)*q.wm/.65));for(i=1;i<n;i++){x=ax+(1-ex-ax)*i/n;q.l(x,by,x,ay,1)}
    n=Math.max(1,Math.round((1-ey-ay)*q.hm/.65));for(i=1;i<n;i++){y=ay+(1-ey-ay)*i/n;q.l(bx,y,ax,y,1)}
  },
  m:function(M){
    var B=M.B,bx=M.fx(.22),by=M.fy(.22),ax=Math.min(.9,M.fx(.85)),ay=Math.min(.9,M.fy(.85)),ex=M.fx(.16),ey=M.fy(.16),dx=M.fx(.06),dy=M.fy(.06),n,i,x0,x1;
    [[0,0],[1-dx,0],[1-dx,ay-dy],[0,1-dy],[ax-dx,1-dy]].forEach(function(p){B(p[0],p[0]+dx,p[1],p[1]+dy,0,.1,"d")});
    B(0,1,0,ay,.1,.49,"c");B(0,ax,ay,1,.1,.49,"c");
    B(0,1,0,by,.49,1,"c");B(0,bx,by,1,.49,1,"c");
    B(1-ex,1,by,ay,.49,.85,"c");B(bx,ax,1-ey,1,.49,.85,"c");
    B(bx,ax-.004,by,ay-.004,.49,.66,"s");
    n=Math.max(1,Math.round((1-ex-ax)*M.wm/.65));for(i=0;i<n;i++){x0=ax+(1-ex-ax)*i/n;x1=ax+(1-ex-ax)*(i+1)/n;B(x0+.003,x1-.003,by,ay,.49,.66,"s")}
    n=Math.max(1,Math.round((1-ey-ay)*M.hm/.65));for(i=0;i<n;i++){x0=ay+(1-ey-ay)*i/n;x1=ay+(1-ey-ay)*(i+1)/n;B(bx,ax,x0+.003,x1-.003,.49,.66,"s")}
  }});
mbcDef("sofaU","Sofá en U",3,1.8,.85,{pos:"c",sp:{f:.3},sin:"esquinero seccional sala doble",lab:"Sofá en U",lb:[.5,.22],pg:mbcArmU(.85),
  d:function(q){
    var bx=q.fx(.22),by=q.fy(.22),ax=Math.min(.45,q.fx(.85)),ay=Math.min(.9,q.fy(.85)),ey=q.fy(.16),n,i,x;
    q.l(bx,by,1-bx,by,1.5);q.l(bx,by,bx,1,1.5);q.l(1-bx,by,1-bx,1,1.5);q.l(bx,1-ey,ax,1-ey);q.l(1-ax,1-ey,1-bx,1-ey);
    q.l(ax,by,ax,ay,1);q.l(1-ax,by,1-ax,ay,1);q.l(bx,ay,ax,ay,1);q.l(1-ax,ay,1-bx,ay,1);
    n=Math.max(1,Math.round((1-2*ax)*q.wm/.65));for(i=1;i<n;i++){x=ax+(1-2*ax)*i/n;q.l(x,by,x,ay,1)}
  },
  m:function(M){
    var B=M.B,bx=M.fx(.22),by=M.fy(.22),ax=Math.min(.45,M.fx(.85)),ay=Math.min(.9,M.fy(.85)),ey=M.fy(.16),n,i,x0,x1;
    B(0,1,0,ay,.1,.49,"c");B(0,ax,ay,1,.1,.49,"c");B(1-ax,1,ay,1,.1,.49,"c");
    B(0,1,0,by,.49,1,"c");B(0,bx,by,1,.49,1,"c");B(1-bx,1,by,1,.49,1,"c");
    B(bx,ax,1-ey,1,.49,.85,"c");B(1-ax,1-bx,1-ey,1,.49,.85,"c");
    B(bx,ax-.004,by,1-ey,.49,.66,"s");B(1-ax+.004,1-bx,by,1-ey,.49,.66,"s");
    n=Math.max(1,Math.round((1-2*ax)*M.wm/.65));for(i=0;i<n;i++){x0=ax+(1-2*ax)*i/n;x1=ax+(1-2*ax)*(i+1)/n;B(x0+.003,x1-.003,by,ay,.49,.66,"s")}
  }});
mbcDef("chaise","Chaise longue",1.7,.75,.85,{asim:1,sp:{f:.4},sin:"diván divan reposera sala",
  d:function(q){q.l(q.fx(.18),0,q.fx(.18),1,1.6);q.l(q.fx(.18),.2,.68,.2);q.l(.68,0,.68,.2)},
  m:function(M){var B=M.B,a=M.fx(.18);M.legs(.06,.06,.2,"d");B(0,1,0,1,.2,.5,"c");B(a,.99,.03,.97,.5,.62,"s");B(0,a,0,1,.5,1,"c");B(a,.68,0,.2,.5,.9,"c")}});
mbcDef("mecedora","Mecedora",.65,.95,1.05,{sp:{f:.4,a:.3},sin:"silla mecedora terraza corredor sala",
  d:function(q){q.l(.04,0,.04,1,1.8);q.l(.96,0,.96,1,1.8);q.r(.12,.2,.88,.8,1.2);q.l(.12,.2,.88,.2,3)},
  m:function(M){
    var B=M.B;B(.02,.1,0,1,0,.04,"n");B(.9,.98,0,1,0,.04,"n");
    [[.08,.24],[.86,.24],[.08,.74],[.86,.74]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.05,.04,.38,"n")});
    B(.06,.94,.2,.82,.38,.43,"s");B(.1,.9,.16,.22,.43,1,"n");B(.03,.11,.2,.8,.6,.64,"n");B(.89,.97,.2,.8,.6,.64,"n");B(.04,.1,.74,.79,.43,.6,"n");B(.9,.96,.74,.79,.43,.6,"n");
  }});
mbcDef("puff","Puff",.55,.55,.42,{oval:1,pg:mbcOval,sp:{},sin:"otomana taburete puf sala",
  d:function(q){q.e(.5,.5,.36,.36,1)},m:function(M){M.C(.5,.5,.5,.5,0,.9,"s");M.C(.5,.5,.47,.47,.9,1,"c")}});
mbcDef("hamaca","Hamaca",2.6,.9,1,{nb:1,pos:"c",sp:{f:.3,a:.3},sin:"descanso corredor terraza",lab:"Hamaca",
  d:function(q){var i,x;q.c(.02,.5,.06);q.c(.98,.5,.06);q.l(.02,.5,.13,.16);q.l(.02,.5,.13,.84);q.l(.98,.5,.87,.16);q.l(.98,.5,.87,.84);q.l(.13,.16,.87,.16,1.5);q.l(.13,.84,.87,.84,1.5);
    for(i=1;i<8;i++){x=.13+.74*i/8;q.l(x,.16,x,.84,.6)}},
  m:function(M){var B=M.B,i,x,s;B(0,.03,.45,.55,0,1,"n");B(.97,1,.45,.55,0,1,"n");
    for(i=0;i<10;i++){x=.1+.08*i;s=Math.sin(Math.PI*(i+.5)/10);B(x,x+.081,.5-(.1+.36*s),.5+(.1+.36*s),.77-.38*s,.8-.38*s,"s")}
    B(.02,.11,.48,.52,.79,.83,"m");B(.89,.98,.48,.52,.79,.83,"m")}});
mbcDef("mesacen","Mesa de centro",1,.55,.42,{pos:"c",sin:"mesita sala centro",
  d:function(q){q.r(.06,.1,.94,.9,1)},m:function(M){M.B(0,1,0,1,.86,1,"t");M.legs(.06,.06,.86,"c");M.B(.07,.93,.1,.9,.26,.33,"c")}});
mbcDef("mesared","Mesa de centro redonda",.8,.8,.42,{oval:1,pg:mbcOval,pos:"c",sin:"mesita sala centro redonda",
  d:function(q){q.e(.5,.5,.4,.4,1)},m:function(M){M.C(.5,.5,.5,.5,.88,1,"t");M.C(.5,.5,.06,.06,.05,.88,"m");M.C(.5,.5,.28,.28,0,.05,"m")}});
mbcDef("mesalat","Mesa lateral",.45,.45,.55,{sin:"mesita auxiliar sala",
  d:function(q){q.r(.14,.14,.86,.86,1)},m:function(M){M.B(0,1,0,1,.9,1,"t");M.legs(.05,.05,.9,"c");M.B(.1,.9,.1,.9,.45,.5,"c")}});
mbcDef("muetv","Mueble de TV",1.6,.45,.55,{lab:"Mueble TV",sp:{f:.6},sin:"televisor entretenimiento centro sala",
  d:function(q){q.l(1/3,0,1/3,1,1);q.l(2/3,0,2/3,1,1);q.l(0,.82,1,.82,1)},
  m:function(M){var B=M.B,i;M.legs(.06,.06,.14,"m");B(0,1,0,.96,.14,.94,"c");B(0,1,0,1,.94,1,"t");for(i=0;i<3;i++){B(i/3+.008,(i+1)/3-.008,.96,.99,.18,.9,"f");B(i/3+.14,i/3+.19,.99,1,.52,.58,"m")}}});
mbcDef("tv","Televisor de pared",1.25,.08,.72,{az:1,sp:{},sin:"pantalla tele sala tv",
  d:function(q){q.l(0,.5,1,.5,4)},m:function(M){M.B(0,1,0,.7,0,1,"d");M.B(.015,.985,.7,1,.03,.97,"g")}});
mbcDef("consola","Consola de recibidor",1.2,.35,.8,{sin:"mesa de entrada arrimo sala pasillo",
  d:function(q){q.l(0,.7,1,.7,1)},m:function(M){var B=M.B;B(0,1,0,1,.94,1,"t");M.legs(.05,.05,.7,"c");B(.02,.98,.02,.95,.7,.94,"c");B(.06,.48,.95,.98,.74,.9,"f");B(.52,.94,.95,.98,.74,.9,"f")}});
mbcDef("alfombra","Alfombra",2,1.4,.012,{flat:1,pos:"c",sin:"tapete sala",
  d:function(q){q.r(.05,.07,.95,.93,1);q.po([[.5,.18],[.82,.5],[.5,.82],[.18,.5]],.8)},m:function(M){M.B(0,1,0,1,0,.8,"s");M.B(.08,.92,.1,.9,.8,1,"c")}});
mbcDef("alfred","Alfombra redonda",1.6,1.6,.012,{flat:1,pos:"c",oval:1,pg:mbcOval,sin:"tapete redondo sala",
  d:function(q){q.e(.5,.5,.38,.38,1);q.e(.5,.5,.2,.2,1)},m:function(M){M.C(.5,.5,.5,.5,0,.8,"s");M.C(.5,.5,.32,.32,.8,1,"c")}});
mbcDef("planta","Planta",.45,.45,1.1,{nb:1,pos:"k",pg:mbcOval,sin:"maceta matera decoración",
  d:function(q){var i,a;q.e(.5,.5,.46,.46,1);for(i=0;i<7;i++){a=i/7*2*Math.PI;q.l(.5,.5,.5+.42*Math.cos(a),.5+.42*Math.sin(a))}q.c(.5,.5,.07)},
  m:function(M){M.C(.5,.5,.3,.3,0,.3,"t");M.C(.5,.5,.46,.46,.3,.68,"v");M.C(.5,.5,.32,.32,.68,.9,"v");M.C(.5,.5,.15,.15,.9,1,"v")}});
mbcDef("lamp","Lámpara de pie",.4,.4,1.6,{pos:"k",oval:1,pg:mbcOval,sin:"luz de piso sala",
  d:function(q){q.l(.2,.5,.8,.5,1);q.l(.5,.2,.5,.8,1)},m:function(M){M.C(.5,.5,.38,.38,0,.02,"m");M.C(.5,.5,.05,.05,.02,.8,"m");M.C(.5,.5,.5,.5,.78,1,"s")}});
mbcDef("piano","Piano",1.5,.6,1.1,{sp:{f:.8},sin:"teclado música sala",lab:"Piano",
  d:function(q){var i;q.l(0,.62,1,.62,1.3);for(i=1;i<13;i++)q.l(i/13,.62,i/13,1,.8)},
  m:function(M){var B=M.B;B(0,1,0,.62,.08,1,"d");B(.02,.98,.62,.92,.5,.62,"d");B(.04,.96,.68,.9,.62,.65,"p");B(.01,.07,.84,.92,0,.5,"d");B(.93,.99,.84,.92,0,.5,"d");B(.02,.08,0,.08,0,.08,"d");B(.92,.98,0,.08,0,.08,"d")}});

/* ================= COMEDOR ================= */
/* una silla: centro (fracciones) y hacia dónde queda su respaldo (ángulo desde la mesa, 0 = a la derecha, 90 = al frente) */
function mbcSillaPts(Q,c,a,u0,u1,v0,v1){
  var r=a*Math.PI/180,ux=Math.cos(r),uy=Math.sin(r);
  return[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(function(p){return[c[0]+Q.fx(p[0]*ux-p[1]*uy),c[1]+Q.fy(p[0]*uy+p[1]*ux)]});
}
function mbcSillaD(q,c,a){q.po(mbcSillaPts(q,c,a,-.2,.2,-.21,.21),1);var r=mbcSillaPts(q,c,a,.14,.2,-.21,.21);q.l(r[1][0],r[1][1],r[2][0],r[2][1],2.6)}
function mbcSillaM(M,c,a){
  var z=M.fz;
  [[-.18,-.19],[.14,-.19],[-.18,.15],[.14,.15]].forEach(function(p){M.G(mbcSillaPts(M,c,a,p[0],p[0]+.04,p[1],p[1]+.04),0,z(.44),"m")});
  M.G(mbcSillaPts(M,c,a,-.2,.2,-.21,.21),z(.44),z(.49),"s");
  M.G(mbcSillaPts(M,c,a,.15,.2,-.21,.21),z(.49),z(.92),"c");
}
/* mesa al centro con sus sillas: tw,th = la mesa (fracciones); sillas = [x,y,ángulo] */
function mbcComedor(id,n,w,h,tw,th,sillas,x){
  x=x||{};x.nb=1;x.pos="c";x.lab=x.lab||"Comedor";x.sp=x.sp||{i:.3,d:.3,f:.3,a:.3};x.sin=(x.sin||"")+" comedor mesa con sillas";
  var x0=(1-tw)/2,x1=1-x0,y0=(1-th)/2,y1=1-y0,red=x.red;
  x.d=function(q){
    if(red){q.fill(mbcOval().map(function(p){return[x0+p[0]*tw,y0+p[1]*th]}));q.e(.5,.5,tw/2,th/2,1.8)}
    else{q.fill([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);q.r(x0,y0,x1,y1,1.8)}
    sillas.forEach(function(s){mbcSillaD(q,[s[0],s[1]],s[2])});
  };
  x.m=function(M){
    var z=M.fz;
    sillas.forEach(function(s){mbcSillaM(M,[s[0],s[1]],s[2])});
    if(red){M.C(.5,.5,tw/2,th/2,z(.72),z(.76),"t");M.C(.5,.5,M.fx(.06),M.fy(.06),z(.04),z(.72),"c");M.C(.5,.5,tw*.28,th*.28,0,z(.04),"c")}
    else{
      M.B(x0,x1,y0,y1,z(.72),z(.76),"t");
      var lx=M.fx(.06),ly=M.fy(.06),mx=M.fx(.06),my=M.fy(.06);
      [[x0+mx,y0+my],[x1-mx-lx,y0+my],[x0+mx,y1-my-ly],[x1-mx-lx,y1-my-ly]].forEach(function(p){M.B(p[0],p[0]+lx,p[1],p[1]+ly,0,z(.72),"c")});
    }
  };
  mbcDef(id,n,w,h,.92,x);
}
mbcComedor("com4","Comedor de 4 sillas",1.2,1.45,1,.56,[[.27,.16,-90],[.73,.16,-90],[.27,.84,90],[.73,.84,90]]);
mbcComedor("com6","Comedor de 6 sillas",2.1,1.55,.72,.58,[[.34,.16,-90],[.66,.16,-90],[.34,.84,90],[.66,.84,90],[.095,.5,180],[.905,.5,0]]);
mbcComedor("com8","Comedor de 8 sillas",2.8,1.65,.79,.6,[[.27,.16,-90],[.5,.16,-90],[.73,.16,-90],[.27,.84,90],[.5,.84,90],[.73,.84,90],[.07,.5,180],[.93,.5,0]]);
mbcComedor("comr4","Comedor redondo de 4",1.65,1.65,.6,.6,[[.5,.13,-90],[.87,.5,0],[.5,.87,90],[.13,.5,180]],{red:1});
mbcComedor("comr6","Comedor redondo de 6",1.95,1.95,.66,.66,[[.5,.11,-90],[.838,.305,-30],[.838,.695,30],[.5,.89,90],[.162,.695,150],[.162,.305,210]],{red:1});
mbcDef("mesacua","Mesa cuadrada",.9,.9,.75,{pos:"c",sin:"comedor mesa",
  d:function(q){q.r(.07,.07,.93,.93,1)},m:function(M){M.B(0,1,0,1,.94,1,"t");M.legs(.06,.06,.94,"c")}});
mbcDef("mesaredg","Mesa redonda",1.1,1.1,.75,{oval:1,pg:mbcOval,pos:"c",sin:"comedor mesa circular",
  d:function(q){q.e(.5,.5,.43,.43,1)},m:function(M){M.C(.5,.5,.5,.5,.93,1,"t");M.C(.5,.5,.07,.07,.05,.93,"c");M.C(.5,.5,.3,.3,0,.05,"c")}});
mbcDef("mesaov","Mesa ovalada",1.7,1,.75,{oval:1,pg:mbcOval,pos:"c",sin:"comedor mesa",
  d:function(q){q.e(.5,.5,.44,.42,1)},m:function(M){M.C(.5,.5,.5,.5,.93,1,"t");[.3,.7].forEach(function(x){M.C(x,.5,.045,.08,.05,.93,"c");M.C(x,.5,.09,.2,0,.05,"c")})}});
mbcDef("silla","Silla",.45,.5,.92,{pos:"c",sp:{f:.4},sin:"asiento comedor",
  d:function(q){q.l(.05,.07,.95,.07,3);q.r(.1,.2,.9,.92,1)},
  m:function(M){var B=M.B;M.legs(.04,.04,.48,"m");B(0,1,.08,1,.48,.54,"s");B(.04,.12,0,.08,.48,1,"c");B(.88,.96,0,.08,.48,1,"c");B(.04,.96,.01,.07,.78,.97,"c")}});
mbcDef("banco","Banco alto",.36,.36,.75,{oval:1,pg:mbcOval,pos:"c",sp:{},sin:"taburete barra silla alta",
  d:function(q){q.e(.5,.5,.3,.3,1)},m:function(M){M.C(.5,.5,.5,.5,.92,1,"s");M.C(.5,.5,.07,.07,.03,.92,"m");M.C(.5,.5,.42,.42,0,.03,"m");M.C(.5,.5,.32,.32,.3,.33,"m")}});
mbcDef("aparador","Aparador",1.4,.45,.85,{lab:"Aparador",sp:{f:.6},sin:"trinchante bufetera comedor mueble bajo",
  d:function(q){q.l(.25,0,.25,1,1);q.l(.5,0,.5,1,1);q.l(.75,0,.75,1,1)},
  m:function(M){var B=M.B,i;M.legs(.06,.06,.1,"d");B(0,1,0,.96,.1,.95,"c");B(0,1,0,1,.95,1,"t");for(i=0;i<4;i++){B(i/4+.006,(i+1)/4-.006,.96,.99,.14,.91,"f");B(i%2?i/4+.02:(i+1)/4-.035,i%2?i/4+.035:(i+1)/4-.02,.99,1,.55,.68,"m")}}});
mbcDef("vitrina","Vitrina",1.4,.45,1.9,{lab:"Vitrina",sp:{f:.6},sin:"trinchante cristalera comedor",
  d:function(q){q.r(.04,.1,.96,.9,1);q.l(.5,0,.5,1,1)},
  m:function(M){var B=M.B;B(0,1,0,.97,0,.42,"c");B(0,1,0,1,.42,.45,"t");B(.01,.495,.97,1,.04,.39,"f");B(.505,.99,.97,1,.04,.39,"f");B(0,1,0,.08,.45,1,"c");B(0,.04,.08,.9,.45,.97,"c");B(.96,1,.08,.9,.45,.97,"c");
    B(.04,.96,.08,.84,.62,.635,"c");B(.04,.96,.08,.84,.8,.815,"c");B(.04,.96,.86,.9,.47,.96,"g");B(0,1,.08,.92,.97,1,"c")}});
mbcDef("barra","Barra desayunadora",1.8,.45,1.05,{lab:"Barra",sp:{f:.6},sin:"desayunador cocina barra",
  d:function(q){q.l(0,.66,1,.66,1)},m:function(M){var B=M.B;B(0,1,.02,.6,0,.95,"c");B(0,1,0,1,.95,1,"t");B(.02,.98,.6,.62,.1,.9,"f")}});

/* ================= COCINA ================= */
/* gabinetes sobre los tramos de una L o una U: cuerpo, cubierta y puertas en las caras de adentro */
function mbcPuertasH(M,x0,x1,y,dy){var n=Math.max(1,Math.round((x1-x0)*M.wm/.55)),i,a,b;for(i=0;i<n;i++){a=x0+(x1-x0)*i/n;b=x0+(x1-x0)*(i+1)/n;M.B(a+M.fx(.006),b-M.fx(.006),y,y+dy,.12,.93,"f");M.B((a+b)/2-M.fx(.01),(a+b)/2+M.fx(.01),y+dy,y+2*dy,.7,.85,"m")}}
function mbcPuertasV(M,y0,y1,x,dx){var n=Math.max(1,Math.round((y1-y0)*M.hm/.55)),i,a,b;for(i=0;i<n;i++){a=y0+(y1-y0)*i/n;b=y0+(y1-y0)*(i+1)/n;M.B(Math.min(x,x+dx),Math.max(x,x+dx),a+M.fy(.006),b-M.fy(.006),.12,.93,"f");M.B(Math.min(x+dx,x+2*dx),Math.max(x+dx,x+2*dx),(a+b)/2-M.fy(.01),(a+b)/2+M.fy(.01),.7,.85,"m")}}
mbcDef("ref2","Refrigerador de dos puertas",.92,.75,1.78,{lab:"Refri",sp:{i:.02,d:.02,a:.05,f:.9},sin:"nevera side by side cocina",
  d:function(q){q.l(0,.3,1,.3,1.3);q.l(.45,.3,.45,1,1.2)},
  m:function(M){var B=M.B;B(0,1,0,.86,0,.03,"d");B(0,1,0,.9,.03,1,"c");B(.01,.44,.9,.96,.035,.995,"f");B(.46,.99,.9,.96,.035,.995,"f");B(.39,.42,.96,1,.35,.78,"m");B(.48,.51,.96,1,.35,.78,"m");B(.1,.33,.96,.975,.55,.72,"d")}});
mbcDef("cong","Congelador de arcón",1.15,.65,.85,{lab:"Congelador",sp:{f:.7},sin:"freezer refrigeración cocina tienda",
  d:function(q){q.r(.05,.1,.95,.9,1);q.l(.4,.92,.6,.92,2.6)},m:function(M){var B=M.B;B(.02,.98,.02,.96,0,.05,"d");B(0,1,0,.97,.05,.88,"c");B(0,1,0,1,.88,1,"f");B(.4,.6,1,1.04,.9,.94,"m")}});
mbcDef("poyo","Poyo de leña",1.5,.8,.9,{lab:"Poyo",sp:{f:.9},sin:"estufa de leña fogón comal plancha cocina",
  d:function(q){q.c(.3,.42,.22);q.c(.72,.42,.16);q.r(.18,.86,.46,1,1.6);q.c(.93,.12,.07,1.8)},
  m:function(M){var B=M.B;B(0,1,0,1,0,.92,"n");B(0,1,0,1,.92,1,"t");M.C(.3,.42,M.fx(.22),M.fy(.22),1,1.05,"m");M.C(.72,.42,M.fx(.16),M.fy(.16),1,1.05,"m");B(.18,.46,1,1.004,.3,.68,"d");M.C(.93,.12,M.fx(.07),M.fy(.07),1,2.4,"m")}});
mbcDef("campana","Campana extractora",.76,.5,.4,{az:1.6,dash:1,sp:{},sin:"extractor cocina",
  d:function(q){q.r(.3,0,.7,.45,1)},m:function(M){M.B(0,1,0,1,0,.25,"m");M.B(.12,.88,0,.8,.25,.45,"m");M.B(.3,.7,0,.45,.45,1,"m")}});
mbcDef("micro","Microondas",.52,.4,.3,{az:.9,sp:{},sin:"horno cocina",
  d:function(q){q.r(.06,.12,.7,.9,1)},m:function(M){M.B(0,1,0,.95,0,1,"c");M.B(.05,.7,.95,.98,.1,.9,"g");M.B(.76,.94,.95,.98,.15,.85,"d")}});
mbcDef("lavaplat","Lavavajillas",.6,.6,.86,{sp:{f:.9},sin:"lavatrastos eléctrico cocina",lab:"Lavavajillas",
  d:function(q){q.l(0,.86,1,.86,1.2);q.c(.5,.45,.14)},m:function(M){var B=M.B;B(0,1,.03,.9,0,.1,"d");B(0,1,0,.94,.1,1,"c");B(.02,.98,.94,.98,.12,.85,"f");B(.02,.98,.94,.98,.86,.98,"d");B(.2,.8,.98,1.01,.79,.82,"m")}});
mbcDef("cocL","Gabinetes en L",2.4,1.8,.9,{asim:1,pos:"k",lab:"Cocina en L",lb:[.6,.17],sp:{f:.9},sin:"cocina en l integral mueble de cocina esquina",pg:mbcArmL(.6),
  d:function(q){var ax=Math.min(.9,q.fx(.6)),ay=Math.min(.9,q.fy(.6)),n,i,x;n=Math.max(1,Math.round((1-ax)*q.wm/.55));for(i=0;i<n;i++){x=ax+(1-ax)*i/n;q.l(x,0,x,ay,1)}n=Math.max(1,Math.round((1-ay)*q.hm/.55));for(i=0;i<n;i++){x=ay+(1-ay)*i/n;q.l(0,x,ax,x,1)}},
  m:function(M){var B=M.B,ax=Math.min(.9,M.fx(.6)),ay=Math.min(.9,M.fy(.6));B(0,1,0,ay,0,.1,"d");B(0,ax,ay,1,0,.1,"d");B(0,1,0,ay,.1,.95,"c");B(0,ax,ay,1,.1,.95,"c");B(0,1,0,ay,.95,1,"t");B(0,ax,ay,1,.95,1,"t");mbcPuertasH(M,ax,1,ay,M.fy(.018));mbcPuertasV(M,ay,1,ax,M.fx(.018))}});
mbcDef("cocU","Gabinetes en U",2.6,2,.9,{pos:"c",lab:"Cocina en U",lb:[.5,.15],sp:{},sin:"cocina en u integral mueble de cocina",pg:mbcArmU(.6),
  d:function(q){var ax=Math.min(.45,q.fx(.6)),ay=Math.min(.9,q.fy(.6)),n,i,x;n=Math.max(1,Math.round((1-2*ax)*q.wm/.55));for(i=0;i<=n;i++){x=ax+(1-2*ax)*i/n;q.l(x,0,x,ay,1)}n=Math.max(1,Math.round((1-ay)*q.hm/.55));for(i=0;i<n;i++){x=ay+(1-ay)*i/n;q.l(0,x,ax,x,1);q.l(1-ax,x,1,x,1)}},
  m:function(M){var B=M.B,ax=Math.min(.45,M.fx(.6)),ay=Math.min(.9,M.fy(.6));[[0,1,0,ay],[0,ax,ay,1],[1-ax,1,ay,1]].forEach(function(r){B(r[0],r[1],r[2],r[3],0,.1,"d");B(r[0],r[1],r[2],r[3],.1,.95,"c");B(r[0],r[1],r[2],r[3],.95,1,"t")});mbcPuertasH(M,ax,1-ax,ay,M.fy(.018));mbcPuertasV(M,ay,1,ax,M.fx(.018));mbcPuertasV(M,ay,1,1-ax,-M.fx(.018))}});
mbcDef("esqcoc","Esquinero de cocina",.9,.9,.9,{asim:1,pos:"k",sp:{f:.5},sin:"gabinete esquinero cocina rinconera",pg:function(w,h){return mbcPenta(Math.min(.9,.6/w),Math.min(.9,.6/h))},
  d:function(q){q.e(.42,.42,.28,.28,.9)},
  m:function(M){var p=mbcPenta(Math.min(.9,M.fx(.6)),Math.min(.9,M.fy(.6))),x=(p[2][0]+p[3][0])/2,y=(p[2][1]+p[3][1])/2;M.G(p,0,.95,"c");M.G(p,.95,1,"t");M.B(x-M.fx(.03),x+M.fx(.01),y-M.fy(.03),y+M.fy(.01),.55,.75,"m")}});
mbcDef("isla","Isla de cocina",1.6,.9,.9,{pos:"c",lab:"Isla",sp:{i:.9,d:.9,f:.9,a:.9},sin:"cocina centro barra",
  d:function(q){q.l(0,.72,1,.72,1)},m:function(M){var B=M.B,n=Math.max(1,Math.round(M.wm/.55)),i;B(.02,.98,.05,.7,0,.1,"d");B(0,1,.03,.72,.1,.95,"c");B(0,1,0,1,.95,1,"t");for(i=0;i<n;i++)B(i/n+M.fx(.006),(i+1)/n-M.fx(.006),0,.03,.12,.93,"f")}});
mbcDef("islaf","Isla con fregadero",1.8,.9,.9,{pos:"c",lab:"Isla",sp:{i:.9,d:.9,f:.9,a:.9},sin:"cocina centro barra lavatrastos",
  d:function(q){q.l(0,.72,1,.72,1);q.r(.12,.14,.46,.6,1.2);q.c(.29,.37,.04)},
  m:function(M){var B=M.B,n=Math.max(1,Math.round(M.wm/.55)),i;B(.02,.98,.05,.7,0,.1,"d");B(0,1,.03,.72,.1,.95,"c");B(0,1,0,1,.95,1,"t");for(i=0;i<n;i++)B(i/n+M.fx(.006),(i+1)/n-M.fx(.006),0,.03,.12,.93,"f");B(.12,.46,.14,.6,1,1.004,"d");B(.28,.3,.6,.66,1,1.28,"m");B(.28,.3,.45,.66,1.25,1.28,"m")}});
mbcDef("aereo","Gabinete aéreo",1.2,.33,.7,{az:1.45,dash:1,sp:{},sin:"alacena colgada mueble alto cocina",
  d:function(q){q.l(.5,0,.5,1,1)},m:function(M){var B=M.B,n=Math.max(1,Math.round(M.wm/.6)),i;B(0,1,0,.94,0,1,"c");for(i=0;i<n;i++){B(i/n+M.fx(.005),(i+1)/n-M.fx(.005),.94,1,.02,.98,"f");B((i%2?i/n+M.fx(.035):(i+1)/n-M.fx(.05)),(i%2?i/n+M.fx(.05):(i+1)/n-M.fx(.035)),1,1.03,.08,.35,"m")}}});
mbcDef("alacena","Alacena",.6,.6,2.1,{lab:"Alacena",sp:{f:.7},sin:"despensa torre cocina",
  d:function(q){q.r(.06,.06,.94,.94,1);q.l(0,.9,1,.9,1)},m:function(M){var B=M.B;B(0,1,0,.95,0,.04,"d");B(0,1,0,.95,.04,1,"c");B(.02,.98,.95,.98,.06,.56,"f");B(.02,.98,.95,.98,.58,.98,"f");B(.82,.86,.98,1.01,.44,.52,"m");B(.82,.86,.98,1.01,.62,.7,"m")}});
mbcDef("garrafon","Dispensador de garrafón",.34,.34,1.25,{sp:{f:.5},sin:"agua oasis botellón filtro cocina",
  d:function(q){q.c(.5,.5,.12)},m:function(M){var B=M.B;B(0,1,0,1,0,.68,"p");B(.25,.4,1,1.03,.5,.56,"m");B(.6,.75,1,1.03,.5,.56,"m");M.C(.5,.5,.4,.4,.68,.95,"g");M.C(.5,.5,.14,.14,.95,1,"g")}});
mbcDef("basurero","Basurero",.34,.34,.6,{oval:1,pg:mbcOval,sp:{},sin:"bote de basura papelera",
  d:function(q){q.e(.5,.5,.34,.34,1)},m:function(M){M.C(.5,.5,.47,.47,0,.9,"m");M.C(.5,.5,.5,.5,.9,1,"d")}});

/* ================= DORMITORIO ================= */
function mbcCama(id,n,w,h,lab,sin){
  mbcDef(id,n,w,h,.55,{lab:lab,sp:{i:.6,d:.6,f:.6},sin:"dormitorio cuarto "+sin,
    d:function(q){var np=q.wm>1.25?2:1,pw=np===2?.38:.62,i,c;for(i=0;i<np;i++){c=np===1?.5:(i?.73:.27);q.r(c-pw/2,.04,c+pw/2,.16,1.2)}q.l(0,.3,1,.3,1.3)},
    m:function(M){var B=M.B;[[.01,.06],[.94,.06],[.01,.92],[.94,.92]].forEach(function(p){B(p[0],p[0]+.05,p[1],p[1]+.06,0,.16,"d")});
      B(0,1,.045,1,.16,.55,"c");B(.012,.988,.045,.985,.55,.95,"s");B(.005,.995,.36,.99,.95,1.02,"t");B(0,1,0,.045,0,1.85,"c");
      if(M.wm>1.25){B(.08,.46,.07,.25,.95,1.2,"p");B(.54,.92,.07,.25,.95,1.2,"p")}else B(.18,.82,.07,.25,.95,1.2,"p")}});
}
mbcCama("camaq","Cama queen",1.55,2.05,"Queen","queen");
mbcCama("camak","Cama king",1.95,2.05,"King","king grande");
mbcCama("camam","Cama semimatrimonial",1.2,1.9,"Semi","imperial plaza y media");
mbcDef("litera","Litera",1,1.95,1.7,{asim:1,lab:"Litera",sp:{i:.3,f:.6},sin:"cama doble niños dormitorio",
  d:function(q){q.r(.18,.04,.82,.16,1);q.l(0,.28,1,.28,1);var i;q.l(.82,.55,.82,.93,1.4);q.l(.96,.55,.96,.93,1.4);for(i=0;i<5;i++)q.l(.82,.58+i*.08,.96,.58+i*.08,1)},
  m:function(M){var B=M.B;[[0,0],[.94,0],[0,.97],[.94,.97]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.03,0,1,"n")});
    B(.02,.98,.02,.98,.14,.22,"n");B(.03,.97,.03,.97,.22,.31,"s");B(.15,.85,.04,.16,.31,.36,"p");
    B(.02,.98,.02,.98,.62,.7,"n");B(.03,.97,.03,.97,.7,.79,"s");B(.15,.85,.04,.16,.79,.84,"p");
    B(0,.03,.03,.97,.82,.9,"n");B(.97,1,.03,.6,.82,.9,"n");B(.06,.94,.98,1,.82,.9,"n");
    B(.97,1,.64,.67,0,.9,"m");B(.97,1,.85,.88,0,.9,"m");[.14,.3,.46,.62].forEach(function(z){B(.97,1,.67,.85,z,z+.02,"m")})}});
mbcDef("cuna","Cuna",.75,1.35,.95,{lab:"Cuna",sp:{f:.5},sin:"bebé cama niño dormitorio",
  d:function(q){var i;q.r(.08,.05,.92,.95,1);for(i=1;i<10;i++){q.l(0,i/10,.08,i/10,.8);q.l(.92,i/10,1,i/10,.8)}},
  m:function(M){var B=M.B,i,y;[[0,0],[.95,0],[0,.97],[.95,.97]].forEach(function(p){B(p[0],p[0]+.05,p[1],p[1]+.03,0,1,"n")});
    B(.04,.96,.02,.98,.3,.37,"n");B(.06,.94,.04,.96,.37,.46,"s");B(0,.04,0,1,.88,.94,"n");B(.96,1,0,1,.88,.94,"n");B(0,1,0,.025,.88,.94,"n");B(0,1,.975,1,.88,.94,"n");
    for(i=1;i<9;i++){y=i/9;B(.01,.035,y-.007,y+.007,.37,.88,"n");B(.965,.99,y-.007,y+.007,.37,.88,"n")}
    for(i=1;i<5;i++){y=i/5;B(y-.012,y+.012,.005,.02,.37,.88,"n");B(y-.012,y+.012,.98,.995,.37,.88,"n")}}});
mbcDef("mesanoc","Mesa de noche",.45,.4,.55,{sp:{},sin:"buró velador mesita dormitorio",
  d:function(q){q.r(.1,.1,.9,.9,1)},m:function(M){var B=M.B;M.legs(.04,.04,.18,"d");B(0,1,0,.94,.18,.94,"c");B(0,1,0,1,.94,1,"t");B(.08,.92,.94,.98,.58,.9,"f");B(.08,.92,.94,.98,.22,.54,"f");B(.44,.56,.98,1.02,.72,.77,"m");B(.44,.56,.98,1.02,.36,.41,"m")}});
mbcDef("comoda","Cómoda",1.2,.5,.9,{lab:"Cómoda",sp:{f:.6},sin:"gavetero cajonera dormitorio",
  d:function(q){q.l(.5,0,.5,1,1)},m:function(M){var B=M.B,i,j,z;M.legs(.05,.05,.08,"d");B(0,1,0,.95,.08,.95,"c");B(0,1,0,1,.95,1,"t");
    for(i=0;i<3;i++){z=.1+i*.28;for(j=0;j<2;j++){B(j/2+.01,(j+1)/2-.01,.95,.98,z,z+.26,"f");B(j/2+.2,j/2+.3,.98,1.01,z+.12,z+.15,"m")}}}});
mbcDef("tocador","Tocador con espejo",1,.45,1.5,{lab:"Tocador",sp:{f:.6},sin:"peinador maquillaje dormitorio",
  d:function(q){q.e(.5,.16,.22,.12,1);q.r(.05,.3,.95,.9,1)},
  m:function(M){var B=M.B;M.legs(.05,.05,.47,"c");B(0,1,0,1,.47,.51,"t");B(.05,.45,.9,.97,.39,.47,"f");B(.55,.95,.9,.97,.39,.47,"f");B(.2,.8,0,.07,.54,1,"c");B(.24,.76,.07,.09,.56,.98,"g")}});
mbcDef("closetL","Closet en L",1.8,1.5,2.2,{asim:1,pos:"k",lab:"Closet",lb:[.6,.2],sp:{f:.6},sin:"armario ropero esquinero dormitorio",pg:mbcArmL(.6),
  d:function(q){var ax=Math.min(.9,q.fx(.6)),ay=Math.min(.9,q.fy(.6)),i;q.l(ax/2,ay/2,1,ay/2,.8);q.l(ax/2,ay/2,ax/2,1,.8);
    for(i=1;i<8;i++){q.l(ax+(1-ax)*i/8,ay*.2,ax+(1-ax)*i/8,ay*.8,.7);q.l(ax*.2,ay+(1-ay)*i/8,ax*.8,ay+(1-ay)*i/8,.7)}},
  m:function(M){var B=M.B,ax=Math.min(.9,M.fx(.6)),ay=Math.min(.9,M.fy(.6));B(0,1,0,ay,0,.03,"d");B(0,ax,ay,1,0,.03,"d");B(0,1,0,ay,.03,1,"c");B(0,ax,ay,1,.03,1,"c");
    var n=Math.max(1,Math.round((1-ax)*M.wm/.5)),i,a,b;for(i=0;i<n;i++){a=ax+(1-ax)*i/n;b=ax+(1-ax)*(i+1)/n;B(a+M.fx(.004),b-M.fx(.004),ay,ay+M.fy(.02),.04,.98,"f");B(b-M.fx(.06),b-M.fx(.04),ay+M.fy(.02),ay+M.fy(.035),.42,.56,"m")}
    n=Math.max(1,Math.round((1-ay)*M.hm/.5));for(i=0;i<n;i++){a=ay+(1-ay)*i/n;b=ay+(1-ay)*(i+1)/n;B(ax,ax+M.fx(.02),a+M.fy(.004),b-M.fy(.004),.04,.98,"f")}}});
mbcDef("walkin","Vestidor abierto",2.4,1.8,2.2,{pos:"c",lab:"Vestidor",lb:[.5,.16],sp:{},sin:"walk-in closet armario ropa dormitorio",pg:mbcArmU(.55),
  d:function(q){var ax=Math.min(.45,q.fx(.55)),ay=Math.min(.9,q.fy(.55)),i,x;q.l(ax/2,ay/2,1-ax/2,ay/2,.8);q.l(ax/2,ay/2,ax/2,1,.8);q.l(1-ax/2,ay/2,1-ax/2,1,.8);
    for(i=1;i<12;i++){x=i/12;q.l(x,ay*.2,x,ay*.8,.7)}for(i=1;i<8;i++){x=ay+(1-ay)*i/8;q.l(ax*.2,x,ax*.8,x,.7);q.l(1-ax*.8,x,1-ax*.2,x,.7)}},
  m:function(M){var B=M.B,ax=Math.min(.45,M.fx(.55)),ay=Math.min(.9,M.fy(.55)),i,x;
    B(0,1,0,M.fy(.02),0,1,"c");B(0,M.fx(.02),0,1,0,1,"c");B(1-M.fx(.02),1,0,1,0,1,"c");
    [[0,1,0,ay],[0,ax,ay,1],[1-ax,1,ay,1]].forEach(function(r){B(r[0],r[1],r[2],r[3],0,.03,"d");B(r[0],r[1],r[2],r[3],.86,.875,"c");B(r[0],r[1],r[2],r[3],.985,1,"c")});
    for(i=1;i<12;i++){x=i/12;if(x>ax&&x<1-ax)B(x-M.fx(.012),x+M.fx(.012),ay*.15,ay*.9,i%3?.45:.3,.83,i%2?"s":"f")}
    for(i=0;i<5;i++){x=ay+(1-ay)*(i+.5)/5;B(ax*.15,ax*.9,x-M.fy(.012),x+M.fy(.012),.45,.83,i%2?"s":"f");B(1-ax*.9,1-ax*.15,x-M.fy(.012),x+M.fy(.012),.45,.83,i%2?"f":"s")}}});
mbcDef("espejo","Espejo de pie",.6,.3,1.7,{sp:{f:.5},sin:"luna vestidor dormitorio",
  d:function(q){q.l(0,.4,1,.4,3);q.l(.2,.4,.1,1,1);q.l(.8,.4,.9,1,1)},
  m:function(M){var B=M.B;B(0,1,.3,.42,.06,1,"n");B(.07,.93,.42,.44,.1,.96,"g");B(.1,.2,.1,1,0,.04,"n");B(.8,.9,.1,1,0,.04,"n")}});
mbcDef("percha","Perchero",.45,.45,1.75,{nb:1,pos:"k",pg:mbcOval,sp:{},sin:"colgador ropa sombrero",
  d:function(q){var i,a;q.c(.5,.5,.08);for(i=0;i<6;i++){a=i/6*2*Math.PI;q.l(.5,.5,.5+.45*Math.cos(a),.5+.45*Math.sin(a))}},
  m:function(M){var B=M.B;M.C(.5,.5,.4,.4,0,.03,"n");M.C(.5,.5,.06,.06,.03,.98,"n");B(.15,.85,.47,.53,.9,.93,"n");B(.47,.53,.15,.85,.9,.93,"n");B(.32,.6,.58,.76,.45,.9,"s")}});

/* ================= BAÑO ================= */
mbcDef("bide","Bidé",.38,.55,.4,{nb:1,sp:{i:.25,d:.25,f:.5},sin:"baño sanitario",
  d:function(q){q.r(.15,0,.85,.2,1);q.e(.5,.58,.44,.36,1.4);q.c(.5,.4,.025)},m:function(M){M.B(.28,.72,.2,.75,0,.6,"p");M.C(.5,.58,.46,.4,.6,1,"p");M.C(.5,.58,.3,.28,1,1.03,"g");M.B(.42,.58,.05,.2,.9,1.25,"m")}});
mbcDef("urin","Urinario",.4,.35,.55,{az:.45,nb:1,sp:{f:.5},sin:"mingitorio baño",
  d:function(q){q.r(.1,0,.9,.2,1);q.e(.5,.55,.36,.4,1.3);q.c(.5,.55,.025)},m:function(M){M.B(.1,.9,0,.2,0,1,"p");M.C(.5,.55,.44,.45,.05,.45,"p");M.B(.45,.55,.05,.1,1,1.2,"m")}});
function mbcLavabo(M,x,rx){M.C(x,.52,rx,.3,1,1.005,"d");M.B(x-M.fx(.015),x+M.fx(.015),.08,.14,1,1.22,"m");M.B(x-M.fx(.015),x+M.fx(.015),.14,.34,1.18,1.22,"m")}
mbcDef("lava2","Lavamanos doble",1.4,.5,.85,{lab:"Lavamanos",sp:{f:.6},sin:"lavabo dos senos mueble baño",
  d:function(q){q.e(.26,.54,.17,.3,1.3);q.e(.74,.54,.17,.3,1.3);q.c(.26,.13,.03);q.c(.74,.13,.03)},
  m:function(M){var B=M.B,i;B(0,1,0,.96,.25,.9,"c");B(0,1,0,1,.9,1,"t");mbcLavabo(M,.26,.17);mbcLavabo(M,.74,.17);for(i=0;i<4;i++)B(i/4+.006,(i+1)/4-.006,.96,.99,.28,.86,"f")}});
mbcDef("vanity","Mueble de lavamanos",.8,.5,.85,{lab:"Lavamanos",sp:{f:.53},sin:"lavabo gabinete baño",
  d:function(q){q.e(.5,.54,.32,.3,1.3);q.c(.5,.13,.03)},m:function(M){var B=M.B;B(.03,.97,.02,.9,0,.1,"d");B(0,1,0,.96,.1,.9,"c");B(0,1,0,1,.9,1,"t");mbcLavabo(M,.5,.3);B(.02,.495,.96,.99,.14,.86,"f");B(.505,.98,.96,.99,.14,.86,"f");B(.43,.46,.99,1.01,.55,.72,"m");B(.54,.57,.99,1.01,.55,.72,"m")}});
mbcDef("duchesq","Ducha esquinera",.9,.9,2,{asim:1,pos:"k",sp:{f:.5},sin:"regadera curva baño",pg:mbcDuch,
  d:function(q){q.c(.3,.3,.04);q.l(.05,.05,.18,.18,2);q.l(.3,.3,.72,.72,.8)},
  m:function(M){var p=mbcDuch(),i,a,b,x,y,l;M.G(p,0,.015,"p");
    for(i=1;i<p.length-1;i++){a=p[i];b=p[i+1];x=(a[0]+b[0])/2-.3;y=(a[1]+b[1])/2-.3;l=Math.hypot(x,y)||1;x=-x/l*.015;y=-y/l*.015;M.G([a,b,[b[0]+x,b[1]+y],[a[0]+x,a[1]+y]],.02,.96,"g")}
    M.B(.02,.06,.02,.06,.02,.97,"m");M.C(.18,.18,.1,.1,.91,.94,"m")}});
mbcDef("tinaov","Tina ovalada",1.7,.8,.6,{nb:1,pg:mbcOval,sp:{f:.55},sin:"bañera exenta baño",
  d:function(q){q.e(.5,.5,.5,.5,1.8);q.e(.5,.5,.4,.36,1.2);q.c(.24,.5,.035)},m:function(M){M.C(.5,.5,.5,.5,0,.95,"p");M.C(.5,.5,.42,.38,.95,.965,"g");M.B(.04,.08,.46,.54,.9,1.35,"m");M.B(.04,.14,.48,.52,1.3,1.35,"m")}});
function mbcTinaE(){return mbcPenta(.45,.45)}
mbcDef("tinaesq","Tina esquinera",1.4,1.4,.55,{asim:1,pos:"k",sp:{f:.55},sin:"bañera rinconera jacuzzi baño",pg:mbcTinaE,
  d:function(q){q.po(mbcTinaE().map(function(p){return[.36+(p[0]-.36)*.74,.36+(p[1]-.36)*.74]}),1.2);q.c(.22,.22,.05)},
  m:function(M){M.G(mbcTinaE(),0,.95,"p");M.G(mbcTinaE().map(function(p){return[.36+(p[0]-.36)*.74,.36+(p[1]-.36)*.74]}),.95,.965,"g");M.B(.08,.12,.08,.12,.95,1.35,"m")}});
mbcDef("botiquin","Botiquín",.6,.15,.6,{az:1.3,dash:1,sp:{},sin:"espejo gabinete baño",
  d:function(q){q.l(0,.75,1,.75,2)},m:function(M){M.B(0,1,0,.85,0,1,"c");M.B(.03,.97,.85,1,.05,.95,"g")}});
mbcDef("toallero","Toallero",.6,.1,.06,{az:1.2,nb:1,sp:{},sin:"barra toalla baño",
  d:function(q){q.l(0,0,0,.8,1.4);q.l(1,0,1,.8,1.4);q.l(0,.8,1,.8,2.4)},m:function(M){M.B(0,.05,0,1,0,1,"m");M.B(.95,1,0,1,0,1,"m");M.B(.03,.97,.65,.9,.2,.8,"m");M.B(.2,.65,.9,1,-6,.6,"s")}});
mbcDef("barraap","Barra de apoyo",.6,.1,.05,{az:.85,nb:1,sp:{},sin:"agarradera seguridad baño adulto mayor",
  d:function(q){q.l(.05,0,.05,.8,1.4);q.l(.95,0,.95,.8,1.4);q.l(0,.8,1,.8,3)},m:function(M){M.B(.02,.08,0,.8,0,1,"m");M.B(.92,.98,0,.8,0,1,"m");M.B(0,1,.65,.95,0,1,"m")}});

/* ================= LAVANDERÍA ================= */
mbcDef("torre","Lavadora y secadora en torre",.68,.68,1.75,{lab:"Torre",sp:{i:.02,d:.02,a:.1,f:.9},sin:"lavar secar ropa apiladas",
  d:function(q){q.c(.5,.5,.22);q.c(.5,.5,.14);q.l(0,.93,1,.93,1)},
  m:function(M){var r=Math.min(.26,.36*M.wm);M.B(0,1,0,.94,0,.485,"c");M.B(0,1,0,.94,.515,1,"c");M.B(.04,.96,0,.92,.485,.515,"d");M.D(.5,.44,r,.94,.975,"m");M.D(.5,.44,r*.74,.975,.985,"g");M.D(.5,1.3,r,.94,.975,"m");M.D(.5,1.3,r*.74,.975,.985,"d")}});
mbcDef("pila2","Pila de dos lavaderos",1.4,.7,.9,{lab:"Pila",sp:{f:.6},sin:"lavadero lavandería",
  d:function(q){var i;q.r(.05,.12,.33,.88,1.2);q.r(.67,.12,.95,.88,1.2);for(i=0;i<5;i++)q.l(.38,.2+i*.15,.62,.2+i*.15,1)},
  m:function(M){var B=M.B,i;B(.03,.09,.06,.94,0,.7,"c");B(.91,.97,.06,.94,0,.7,"c");B(.47,.53,.06,.94,0,.7,"c");B(0,1,0,1,.7,.76,"p");B(0,1,0,.08,.76,1,"p");B(0,1,.92,1,.76,1,"p");
    B(0,.04,.08,.92,.76,1,"p");B(.96,1,.08,.92,.76,1,"p");B(.33,.36,.08,.92,.76,1,"p");B(.64,.67,.08,.92,.76,1,"p");for(i=0;i<4;i++)B(.39,.61,.18+i*.18,.25+i*.18,.76,.82,"c")}});
mbcDef("tende","Tendedero",1.8,.6,1.1,{nb:1,pos:"c",lab:"Tendedero",sp:{f:.5},sin:"secar ropa lavandería patio",
  d:function(q){q.l(.02,0,.02,1,2.4);q.l(.98,0,.98,1,2.4);q.l(.02,.18,.98,.18,1);q.l(.02,.5,.98,.5,1);q.l(.02,.82,.98,.82,1)},
  m:function(M){var B=M.B;B(0,.03,.46,.54,0,.97,"m");B(.97,1,.46,.54,0,.97,"m");B(0,.03,0,1,.95,1,"m");B(.97,1,0,1,.95,1,"m");
    [.18,.5,.82].forEach(function(y){B(.02,.98,y-.01,y+.01,.975,.99,"m")});B(.12,.34,.16,.2,.55,.975,"s");B(.46,.62,.48,.52,.6,.975,"f");B(.7,.86,.8,.84,.5,.975,"s")}});
mbcDef("planchar","Mesa de planchar",1.2,.38,.85,{sp:{f:.6},sin:"plancha ropa lavandería",
  pg:function(){return[[0,0],[.8,0],[.94,.2],[1,.5],[.94,.8],[.8,1],[0,1]]},d:function(q){q.r(.06,.24,.24,.76,1)},
  m:function(M){var B=M.B;M.G([[0,0],[.8,0],[.94,.2],[1,.5],[.94,.8],[.8,1],[0,1]],.94,1,"s");B(.25,.29,.3,.4,0,.94,"m");B(.65,.69,.6,.7,0,.94,"m");B(.22,.33,.1,.9,0,.03,"m");B(.6,.72,.1,.9,0,.03,"m");B(.27,.67,.46,.54,.45,.48,"m")}});

/* ================= ESTUDIO Y OFICINA ================= */
mbcDef("escrL","Escritorio en L",1.6,1.5,.75,{asim:1,pos:"k",lab:"Escritorio",lb:[.66,.2],sp:{f:.7},sin:"oficina esquinero estudio",pg:mbcArmL(.65),
  d:function(q){q.r(q.fx(.3),q.fy(.06),q.fx(.85),q.fy(.14),1.6);q.r(q.fx(.35),q.fy(.26),q.fx(.8),q.fy(.45),1)},
  m:function(M){var B=M.B,ax=Math.min(.9,M.fx(.65)),ay=Math.min(.9,M.fy(.65)),dx=M.fx(.05),dy=M.fy(.05);
    B(0,1,0,ay,.93,1,"t");B(0,ax,ay,1,.93,1,"t");[[0,0],[1-dx,0],[1-dx,ay-dy],[0,1-dy],[ax-dx,1-dy]].forEach(function(p){B(p[0],p[0]+dx,p[1],p[1]+dy,0,.93,"c")});
    B(1-M.fx(.45),1-M.fx(.06),M.fy(.06),ay-M.fy(.04),.1,.93,"c");[.12,.4,.67].forEach(function(z){B(1-M.fx(.43),1-M.fx(.08),ay-M.fy(.04),ay-M.fy(.02),z,z+.25,"f")});
    B(M.fx(.3),M.fx(.85),M.fy(.07),M.fy(.1),1.12,1.6,"d");B(M.fx(.55),M.fx(.6),M.fy(.07),M.fy(.12),1,1.12,"m");B(M.fx(.35),M.fx(.8),M.fy(.28),M.fy(.44),1,1.02,"d")}});
mbcDef("sillaof","Silla de oficina",.6,.6,1.05,{nb:1,pos:"c",pg:mbcOval,sp:{f:.3},sin:"silla giratoria ejecutiva estudio",
  d:function(q){var i,a;q.e(.5,.55,.32,.32,1.3);q.l(.22,.12,.78,.12,3.2);for(i=0;i<5;i++){a=i/5*2*Math.PI-Math.PI/2;q.l(.5,.55,.5+.46*Math.cos(a),.55+.44*Math.sin(a),.9)}},
  m:function(M){var B=M.B;M.C(.5,.55,.4,.4,0,.04,"m");M.C(.5,.55,.05,.05,.04,.42,"m");M.C(.5,.55,.36,.36,.42,.5,"s");B(.22,.78,.1,.18,.56,1,"c");B(.45,.55,.14,.22,.42,.6,"m");B(.12,.18,.35,.7,.6,.64,"c");B(.82,.88,.35,.7,.6,.64,"c")}});
mbcDef("archiv","Archivero",.45,.6,1.3,{sp:{f:.6},sin:"archivador archivo oficina gavetas",
  d:function(q){q.l(0,.9,1,.9,1.2);q.l(.35,.96,.65,.96,2)},m:function(M){var B=M.B,i,z;B(0,1,0,.96,0,1,"c");for(i=0;i<4;i++){z=.02+i*.245;B(.04,.96,.96,.99,z,z+.23,"f");B(.35,.65,.99,1.01,z+.16,z+.19,"m")}}});
mbcComedor("reunion","Mesa de reuniones",2.6,1.9,.76,.56,[[.28,.15,-90],[.5,.15,-90],[.72,.15,-90],[.28,.85,90],[.5,.85,90],[.72,.85,90],[.085,.5,180],[.915,.5,0]],{lab:"Reuniones",sin:"oficina junta conferencia"});
mbcDef("compu","Computadora",.55,.45,.45,{az:.75,sp:{},sin:"pc monitor escritorio estudio",
  d:function(q){q.r(0,.02,1,.16,1.4);q.r(.08,.55,.92,.88,1)},m:function(M){var B=M.B;B(0,1,.04,.1,.22,1,"d");B(.03,.97,.1,.11,.26,.96,"g");B(.45,.55,.04,.12,0,.24,"m");B(.3,.7,0,.2,0,.03,"m");B(.08,.92,.55,.88,0,.05,"d")}});
mbcDef("impres","Impresora",.45,.4,.25,{az:.75,sp:{},sin:"escáner oficina estudio",
  d:function(q){q.r(.1,.15,.9,.6,1);q.l(.2,.78,.8,.78,1.6)},m:function(M){M.B(0,1,0,.85,0,.7,"c");M.B(.1,.9,.05,.5,.7,1,"d");M.B(.15,.85,.85,1,.15,.25,"p")}});

/* ================= EXTERIOR Y COCHERA ================= */
mbcDef("pickup","Pick-up",5.3,1.9,1.8,{pos:"c",lab:"Pick-up",sp:{i:.5,d:.5,f:.5,a:.5},sin:"camioneta carro vehículo cochera tacoma hilux",
  d:function(q){q.r(.02,.08,.34,.92,1);q.r(.38,.07,.68,.93,1.3);q.l(.64,.1,.64,.9,1);q.l(.76,.05,.76,.95,.8);[[.12,0],[.12,.93],[.76,0],[.76,.93]].forEach(function(p){q.r(p[0],p[1],p[0]+.12,p[1]+.07,2)})},
  m:function(M){var B=M.B;[.18,.82].forEach(function(x){M.D(x,.38,.38,.01,.12,"d");M.D(x,.38,.38,.88,.99,"d");M.D(x,.38,.18,.99,1,"m")});
    B(.01,.99,.1,.9,.22,.52,"c");B(.01,.36,.05,.11,.4,.68,"c");B(.01,.36,.89,.95,.4,.68,"c");B(.01,.04,.11,.89,.52,.68,"c");
    B(.37,.68,.06,.94,.4,.66,"c");B(.39,.66,.08,.92,.66,.9,"g");B(.39,.63,.07,.93,.9,.95,"c");B(.39,.41,.07,.93,.66,.9,"c");B(.51,.53,.06,.94,.66,.9,"c");
    B(.68,.99,.07,.93,.4,.6,"c");B(.985,1,.12,.28,.42,.52,"p");B(.985,1,.72,.88,.42,.52,"p");B(0,.012,.08,.2,.45,.6,"d");B(0,.012,.8,.92,.45,.6,"d")}});
mbcDef("carro","Carro",4.4,1.75,1.45,{nb:1,pos:"c",lab:"Carro",sp:{i:.5,d:.5,f:.5,a:.5},sin:"auto automóvil sedán vehículo cochera garaje",
  d:function(q){q.po([[.02,.2],[.06,.06],[.16,.02],[.9,.02],[.97,.1],[1,.3],[1,.7],[.97,.9],[.9,.98],[.16,.98],[.06,.94],[.02,.8]],1.3);q.po([[.3,.12],[.4,.14],[.4,.86],[.3,.88]],1);q.r(.4,.12,.68,.88,1);q.po([[.68,.14],[.78,.12],[.78,.88],[.68,.86]],1);[[.13,0],[.13,.94],[.74,0],[.74,.94]].forEach(function(p){q.r(p[0],p[1],p[0]+.13,p[1]+.06,2)})},
  m:function(M){var B=M.B;[.19,.81].forEach(function(x){M.D(x,.32,.32,.02,.13,"d");M.D(x,.32,.32,.87,.98,"d");M.D(x,.32,.15,.98,.99,"m")});
    B(.01,.99,.08,.92,.22,.72,"c");B(.04,.3,.1,.9,.72,.82,"c");B(.8,.97,.1,.9,.72,.86,"c");B(.3,.76,.12,.88,.72,1.22,"g");B(.4,.68,.14,.86,1.22,1.3,"c");
    B(.985,1,.12,.28,.55,.68,"p");B(.985,1,.72,.88,.55,.68,"p");B(0,.012,.12,.3,.55,.66,"d");B(0,.012,.7,.88,.55,.66,"d")}});
mbcDef("moto","Motocicleta",2,.75,1.1,{nb:1,pos:"c",lab:"Moto",sp:{f:.3,a:.3},sin:"motocicleta cochera vehículo",
  d:function(q){q.l(.02,.5,.28,.5,6);q.l(.72,.5,.98,.5,6);q.po([[.26,.4],[.44,.32],[.72,.36],[.72,.64],[.44,.68],[.26,.6]],1.3);q.r(.28,.42,.5,.58,1);q.l(.78,.06,.78,.94,2.2)},
  m:function(M){var B=M.B;[.15,.85].forEach(function(x){M.D(x,.3,.3,.43,.57,"d");M.D(x,.3,.11,.57,.59,"m")});B(.3,.7,.32,.68,.25,.55,"c");B(.5,.68,.33,.67,.55,.7,"c");B(.22,.5,.36,.64,.55,.64,"d");B(.12,.26,.4,.6,.55,.62,"c");
    B(.78,.82,.44,.56,.3,.92,"m");B(.77,.8,.06,.94,.9,.93,"m");B(.82,.9,.4,.6,.7,.84,"p");B(.12,.45,.68,.76,.2,.26,"m")}});
mbcDef("bici","Bicicleta",1.75,.55,1,{nb:1,pos:"c",sp:{},sin:"bici cochera vehículo",
  d:function(q){q.l(0,.5,.34,.5,3.4);q.l(.66,.5,1,.5,3.4);q.l(.17,.5,.83,.5,1);q.l(.8,.1,.8,.9,1.8);q.l(.33,.4,.45,.4,3);q.l(.33,.6,.45,.6,3)},
  m:function(M){var B=M.B;[.2,.8].forEach(function(x){M.D(x,.34,.34,.47,.53,"d");M.D(x,.34,.29,.53,.535,"p");M.D(x,.34,.05,.535,.54,"m")});B(.2,.5,.48,.52,.33,.37,"c");B(.37,.39,.48,.52,.35,.76,"c");B(.38,.74,.48,.52,.68,.72,"c");B(.73,.75,.48,.52,.34,.96,"c");B(.31,.44,.44,.56,.76,.81,"d");B(.72,.77,.1,.9,.95,.98,"m")}});
mbcDef("jardinera","Jardinera",1.5,.4,.5,{sp:{},sin:"macetero plantas jardín",
  d:function(q){var i;q.r(.03,.1,.97,.9,1);for(i=0;i<6;i++)q.c(.1+i*.16,.5,.09)},
  m:function(M){var i;M.B(0,1,0,1,0,.6,"n");M.B(.03,.97,.1,.9,.6,.64,"d");for(i=0;i<6;i++)M.C(.1+i*.16,.5,.07,.35,.64,i%2?.88:1,"v")}});
mbcDef("mesajar","Mesa de jardín con sombrilla",2,2,2.3,{nb:1,pos:"c",sp:{},sin:"terraza patio parasol exterior",
  d:function(q){q.e(.5,.5,.23,.23,1.5);[[.5,.14,-90],[.86,.5,0],[.5,.86,90],[.14,.5,180]].forEach(function(s){mbcSillaD(q,[s[0],s[1]],s[2])});q.e(.5,.5,.5,.5,.7);q.c(.5,.5,.03)},
  m:function(M){var z=M.fz;[[.5,.14,-90],[.86,.5,0],[.5,.86,90],[.14,.5,180]].forEach(function(s){mbcSillaM(M,[s[0],s[1]],s[2])});M.C(.5,.5,.23,.23,z(.72),z(.76),"t");M.C(.5,.5,.012,.012,0,.95,"m");M.C(.5,.5,.5,.5,.92,.95,"s");M.C(.5,.5,.3,.3,.95,.98,"c")}});
mbcDef("bancaj","Banca de jardín",1.5,.6,.9,{sp:{f:.4},sin:"banca parque exterior asiento",
  d:function(q){q.l(0,.12,1,.12,3);q.l(0,.4,1,.4,.8);q.l(0,.65,1,.65,.8);q.l(0,.9,1,.9,.8)},
  m:function(M){var B=M.B,i;[[.02,.05],[.92,.05],[.02,.85],[.92,.85]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.1,0,.55,"m")});for(i=0;i<3;i++)B(0,1,.2+i*.27,.42+i*.27,.48,.53,"n");B(0,1,.05,.11,.64,.76,"n");B(0,1,.05,.11,.82,.97,"n");B(0,.05,.1,.95,.68,.72,"m");B(.95,1,.1,.95,.68,.72,"m")}});
mbcDef("perrera","Casa de perro",.9,1.1,.9,{sp:{},sin:"mascota perro exterior patio",
  d:function(q){q.l(.5,0,.5,1,1.2);q.l(.3,1,.7,1,5)},m:function(M){var B=M.B;B(.05,.95,.03,.97,0,.65,"n");B(0,1,0,1,.65,.75,"c");B(.15,.85,0,1,.75,.85,"c");B(.32,.68,0,1,.85,.94,"c");B(.45,.55,0,1,.94,1,"c");B(.3,.7,.97,.975,0,.45,"d")}});

/* ================= DIVISIONES (dentro de un ambiente; no lo parten en dos) ================= */
var MBC_DIV={sp:{},pos:"c"};
function mbcDiv(id,n,w,h,ht,x){x.sp={};x.pos="c";x.div=1;x.sin=(x.sin||"")+" pared interna división separador";mbcDef(id,n,w,h,ht,x)}
mbcDiv("dmedia","Pared a media altura",1.5,.12,1.05,{lleno:.3,sin:"muro bajo antepecho",
  d:function(q){var n=Math.max(1,Math.round(q.wm/.2)),i;for(i=0;i<n;i++)q.l(i/n,0,(i+.6)/n,1,.8)},m:function(M){M.B(0,1,0,1,0,.95,"c");M.B(0,1,0,1,.95,1,"t")}});
mbcDiv("dalta","Tabique interno",1.5,.1,2.4,{lleno:.42,sin:"muro tabla yeso durock pared completa",
  d:function(){},m:function(M){M.B(0,1,0,1,0,1,"c")}});
mbcDiv("dlistones","Listones de madera",1.5,.1,2.4,{nb:1,sin:"celosía de madera lamas tablillas",
  d:function(q){var n=Math.max(2,Math.round(q.wm/.12)),i,a;for(i=0;i<n;i++){a=i/n;q.fill([[a,0],[a+q.fx(.04),0],[a+q.fx(.04),1],[a,1]],.4);q.r(a,0,a+q.fx(.04),1,.9)}},
  m:function(M){var n=Math.max(2,Math.round(M.wm/.12)),i,a;for(i=0;i<n;i++){a=i/n+(1/n-M.fx(.04))/2;M.B(a,a+M.fx(.04),0,1,.01,.99,"n")}M.B(0,1,0,1,0,.012,"d");M.B(0,1,0,1,.988,1,"d")}});
mbcDiv("dcelosia","Celosía de block calado",1.5,.15,2.4,{sin:"block calado celosia ventilación",
  d:function(q){var n=Math.max(1,Math.round(q.wm/.2)),i,a;for(i=0;i<n;i++){a=i/n;q.po([[a+.5/n,.05],[a+1/n,.5],[a+.5/n,.95],[a,.5]],.8)}},
  m:function(M){var n=Math.max(1,Math.round(M.wm/.2)),k=Math.max(1,Math.round(M.H/.2)),i,t=M.fx(.018),tz=.018/M.H;
    for(i=0;i<=n;i++)M.B(Math.max(0,i/n-t),Math.min(1,i/n+t),0,1,0,1,"c");for(i=0;i<=k;i++)M.B(0,1,0,1,Math.max(0,i/k-tz),Math.min(1,i/k+tz),"c")}});
mbcDiv("dvidrio","Mampara de vidrio",1.2,.06,2.1,{sin:"cristal templado pantalla baño oficina",
  d:function(q){q.l(0,.5,1,.5,1);q.r(0,0,q.fx(.04),1,1);q.r(1-q.fx(.04),0,1,1,1)},
  m:function(M){var t=M.fx(.035);M.B(0,t,0,1,0,1,"m");M.B(1-t,1,0,1,0,1,"m");M.B(0,1,0,1,.975,1,"m");M.B(0,1,0,1,0,.018,"m");M.B(t,1-t,.35,.65,.018,.975,"g")}});
mbcDiv("dcortina","Cortina divisoria",2,.15,2.35,{nb:1,sin:"cortina tela separar",
  d:function(q){var n=Math.max(4,Math.round(q.wm/.12)),i,p=[];for(i=0;i<=n;i++)p.push([i/n,i%2?.12:.88]);q.po(p,1.4,1)},
  m:function(M){var n=Math.max(4,Math.round(M.wm/.14)),i;for(i=0;i<n;i++)M.B(i/n,(i+1)/n,i%2?.1:.45,i%2?.55:.9,0,.97,i%2?"s":"f");M.B(0,1,.42,.58,.975,1,"m")}});
function mbcBiombo(){var p=[],i;for(i=0;i<=4;i++)p.push([i/4,i%2?.88:.12]);return p}
mbcDiv("biombo","Biombo",1.5,.35,1.7,{nb:1,sin:"mampara plegable separar",
  d:function(q){q.po(mbcBiombo(),3,1)},
  m:function(M){var p=mbcBiombo(),i;for(i=0;i<4;i++)M.G([[p[i][0],p[i][1]-.07],[p[i+1][0],p[i+1][1]-.07],[p[i+1][0],p[i+1][1]+.07],[p[i][0],p[i][1]+.07]],.03,1,i%2?"c":"f")}});
mbcDiv("dlibrero","Librero divisorio",1.6,.35,1.9,{sin:"estantería abierta separar sala comedor",
  d:function(q){var n=Math.max(1,Math.round(q.wm/.4)),i;q.r(.01,.1,.99,.9,1);for(i=1;i<n;i++)q.l(i/n,0,i/n,1,1)},
  m:function(M){var B=M.B,n=Math.max(1,Math.round(M.wm/.4)),i,x,t=M.fx(.012);for(i=0;i<=n;i++)B(Math.max(0,i/n-t),Math.min(1,i/n+t),0,1,0,1,"n");[0,.245,.49,.735,.98].forEach(function(z){B(0,1,0,1,z,z+.02,"n")});
    for(i=0;i<n;i++){x=(i+.2)/n;B(x,x+.45/n,.2,.8,i%2?.265:.51,i%2?.38:.66,i%2?"s":"c")}}});
mbcDiv("arco","Arco de paso",1.4,.15,2.5,{nb:1,sin:"arco puerta vano entrada",
  d:function(q){var a=q.fx(.15);q.fill([[0,0],[a,0],[a,1],[0,1]],.4);q.fill([[1-a,0],[1,0],[1,1],[1-a,1]],.4);q.r(0,0,a,1,1.6);q.r(1-a,0,1,1,1.6);q.l(a,.5,1-a,.5,.7)},
  m:function(M){var B=M.B,a=M.fx(.15),i,x0,x1,s;B(0,a,0,1,0,.9,"c");B(1-a,1,0,1,0,.9,"c");for(i=0;i<10;i++){x0=a+(1-2*a)*i/10;x1=a+(1-2*a)*(i+1)/10;s=Math.sin(Math.PI*(i+.5)/10);B(x0,x1,0,1,.7+.18*s,.9,"c")}B(0,1,0,1,.9,1,"c")}});
mbcDiv("columna","Columna",.25,.25,2.6,{lleno:.3,sin:"pilar poste estructura",
  d:function(q){q.l(0,0,1,1,1);q.l(1,0,0,1,1)},m:function(M){M.B(0,1,0,1,0,1,"c")}});
mbcDiv("colred","Columna redonda",.3,.3,2.6,{oval:1,pg:mbcOval,lleno:.3,sin:"pilar poste tubo estructura",
  d:function(q){q.e(.5,.5,.22,.22,1)},m:function(M){M.C(.5,.5,.5,.5,0,1,"c")}});

/* ================= FORMAS (para lo que no esté: cambia medidas, alto y a qué altura va) ================= */
function mbcForma(id,n,w,h,x){x=x||{};x.sp={};x.forma=1;x.sin=(x.sin||"")+" forma figura genérica";mbcDef(id,n,w,h,x.ht||.75,x)}
mbcForma("f_circ","Círculo",.8,.8,{oval:1,pg:mbcOval,pos:"c",sin:"redondo cilindro",d:function(q){q.c(.5,.5,.03)},m:function(M){M.C(.5,.5,.5,.5,0,1,"c")}});
mbcForma("f_ovalo","Óvalo",1.4,.8,{oval:1,pg:mbcOval,pos:"c",sin:"elipse ovalado",d:function(q){q.c(.5,.5,.03)},m:function(M){M.C(.5,.5,.5,.5,0,1,"c")}});
mbcForma("f_medio","Medio círculo",1.2,.6,{pg:function(){var p=[],i,a;for(i=0;i<=16;i++){a=i/16*Math.PI;p.push([.5+.5*Math.cos(a),Math.sin(a)])}return p},sin:"media luna semicírculo redondo"});
mbcForma("f_cuarto","Cuarto de círculo",.8,.8,{asim:1,pos:"k",pg:function(){var p=[[0,0]],i,a;for(i=0;i<=12;i++){a=i/12*Math.PI/2;p.push([Math.cos(a),Math.sin(a)])}return p},sin:"esquina curva redondo"});
mbcForma("f_tri","Triángulo",.8,.8,{asim:1,pos:"k",pg:function(){return[[0,0],[1,0],[0,1]]},sin:"esquina triangular"});
mbcForma("f_L","Forma en L",1.6,1.2,{asim:1,pos:"k",pg:mbcArmL(.5),sin:"ele escuadra esquina"});
mbcForma("f_U","Forma en U",1.8,1.2,{pg:mbcArmU(.5),sin:"u herradura"});
mbcForma("f_T","Forma en T",1.6,1.2,{pos:"c",pg:function(w,h){return mbcT(Math.min(.9,.5/w),Math.min(.9,.5/h))},sin:"te"});
mbcForma("f_penta","Esquinero ochavado",.9,.9,{asim:1,pos:"k",pg:function(){return mbcPenta(.55,.55)},sin:"pentágono rinconera esquina"});
mbcForma("f_hexa","Hexágono",1,.87,{pos:"c",pg:function(){return[[.25,0],[.75,0],[1,.5],[.75,1],[.25,1],[0,.5]]},sin:"seis lados"});
mbcForma("f_octa","Octágono",1,1,{pos:"c",pg:function(){var c=.29;return[[c,0],[1-c,0],[1,c],[1,1-c],[1-c,1],[c,1],[0,1-c],[0,c]]},sin:"ocho lados ochavado"});
mbcForma("f_repisa","Repisa",1,.25,{ht:.04,az:1.5,dash:1,sin:"estante tabla colgada"});

/* ================= CLIMA Y VARIOS ================= */
mbcDef("minisplit","Aire acondicionado",.9,.22,.3,{az:2.1,lab:"Aire",sp:{},sin:"minisplit split aire clima frio ac",
  d:function(q){q.l(0,.72,1,.72,1);q.l(.08,.86,.92,.86,1)},m:function(M){var B=M.B;B(0,1,0,.85,.1,1,"p");B(.02,.98,.85,1,.25,1,"p");B(.06,.94,.86,1.01,.08,.2,"d")}});
mbcDef("ventecho","Ventilador de techo",1.2,1.2,.25,{az:2.35,nb:1,pos:"c",pg:mbcOval,dash:1,sp:{},sin:"abanico aire clima",
  d:function(q){q.c(.5,.5,.1);q.r(.58,.45,.99,.55,1);q.r(.01,.45,.42,.55,1);q.r(.45,.58,.55,.99,1);q.r(.45,.01,.55,.42,1)},
  m:function(M){var B=M.B;M.C(.5,.5,.03,.03,.4,1,"m");M.C(.5,.5,.11,.11,.05,.45,"d");B(.02,.4,.45,.55,.2,.28,"n");B(.6,.98,.45,.55,.2,.28,"n");B(.45,.55,.02,.4,.2,.28,"n");B(.45,.55,.6,.98,.2,.28,"n")}});
mbcDef("ventpie","Ventilador de pie",.45,.45,1.3,{nb:1,pos:"k",pg:mbcOval,sp:{},sin:"abanico aire clima",
  d:function(q){var i,a;q.e(.5,.5,.46,.46,1.2);q.c(.5,.5,.06);for(i=0;i<3;i++){a=i/3*2*Math.PI-Math.PI/2;q.l(.5,.5,.5+.42*Math.cos(a),.5+.42*Math.sin(a),2.4)}},
  m:function(M){M.C(.5,.5,.4,.4,0,.04,"d");M.C(.5,.5,.04,.04,.04,.74,"m");M.C(.5,.4,.14,.14,.74,.86,"d");M.D(.5,M.H*.82,.21,.52,.66,"g");M.D(.5,M.H*.82,.05,.66,.69,"d")}});
mbcDef("chimenea","Chimenea",1.3,.45,1.2,{sp:{f:1},sin:"hogar lena fuego sala",
  d:function(q){q.r(.2,.2,.8,1,1.2);q.l(.35,.55,.65,.55,1.4)},m:function(M){var B=M.B;B(0,.2,0,.92,0,.85,"c");B(.8,1,0,.92,0,.85,"c");B(.2,.8,0,.1,0,.85,"d");B(0,1,0,.92,.85,.92,"c");B(0,1,0,1,.92,1,"n");B(.2,.8,.1,.95,0,.06,"d");B(.36,.64,.4,.6,.06,.13,"n");B(.42,.58,.45,.55,.13,.36,"s")}});
mbcDef("pecera","Pecera",1,.4,1.35,{sp:{f:.6},sin:"acuario peces sala",
  d:function(q){q.r(.04,.1,.96,.9,1);q.e(.38,.5,.07,.14,1);q.l(.45,.5,.53,.34,1);q.l(.45,.5,.53,.66,1)},m:function(M){var B=M.B;B(0,1,0,1,0,.52,"n");B(0,1,0,1,.52,.56,"d");B(.02,.98,.02,.98,.56,.96,"g");B(0,1,0,1,.96,1,"d")}});

/* ---------- más de dormitorio, oficina y patio ---------- */
mbcDef("zapatera","Zapatera",.8,.35,.9,{sp:{f:.6},sin:"zapatos mueble entrada recibidor",
  d:function(q){q.l(.5,0,.5,1,.8);q.l(0,.88,1,.88,1)},m:function(M){var B=M.B;B(0,1,0,.94,0,1,"n");B(.02,.98,.94,.98,.06,.5,"f");B(.02,.98,.94,.98,.52,.96,"f");B(.4,.6,.98,1.01,.43,.47,"m");B(.4,.6,.98,1.01,.89,.93,"m")}});
mbcDef("mostrador","Mostrador",1.8,.6,1.05,{pos:"c",sp:{a:.7,f:.7},sin:"recepcion tienda caja atencion negocio barra",
  d:function(q){q.l(0,.3,1,.3,1.2);q.r(.68,.45,.9,.8,1)},m:function(M){var B=M.B;B(0,1,.25,1,0,.93,"c");B(0,1,0,1,.93,1,"t");B(0,.04,0,.25,0,.93,"c");B(.96,1,0,.25,0,.93,"c");B(.05,.95,1,1.02,.18,.8,"f")}});
mbcDef("cajaf","Caja fuerte",.45,.45,.5,{pos:"k",sp:{f:.5},sin:"caja de seguridad valores oficina",
  d:function(q){q.c(.5,.55,.08);q.l(0,.88,1,.88,1)},m:function(M){var B=M.B;B(0,1,0,.94,0,1,"m");B(.08,.92,.94,.97,.08,.92,"d");M.D(.6,M.H*.5,.06,.97,1,"m");B(.25,.3,.97,1,.4,.6,"m")}});
mbcDef("pizarron","Pizarrón",1.8,.07,1,{az:.9,sp:{},sin:"pizarra blanca tablero escuela aula oficina",
  m:function(M){var B=M.B;B(0,1,0,.7,0,1,"m");B(.015,.985,.7,1,.03,.97,"p");B(.05,.95,1,1.6,0,.03,"m")}});
mbcDef("pupitre","Pupitre",.6,.85,.75,{pos:"c",nb:1,sp:{},sin:"escuela aula estudiante clase escritorio nino",
  d:function(q){q.r(0,0,1,.55,1.5);q.r(.2,.66,.8,1,1.2);q.l(.2,.92,.8,.92,2.4)},m:function(M){var B=M.B;B(0,1,0,.55,.93,1,"t");[[.03,.03],[.91,.03],[.03,.47],[.91,.47]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.05,0,.93,"m")});
    B(.2,.8,.66,.96,.55,.62,"n");B(.2,.8,.95,1,.62,1.15,"n");[[.22,.68],[.72,.68],[.22,.9],[.72,.9]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.04,0,.55,"m")})}});
mbcDef("costura","Máquina de coser",.9,.45,.8,{sp:{f:.7},sin:"coser costura sastre mesa taller",
  d:function(q){q.r(.42,.25,.82,.6,1.2);q.c(.74,.42,.05);q.r(.04,.1,.34,.9,.8)},m:function(M){var B=M.B;B(0,1,0,1,.9,.96,"n");[[.01,.04],[.93,.04],[.93,.86]].forEach(function(p){B(p[0],p[0]+.06,p[1],p[1]+.1,0,.9,"m")});B(.03,.33,.05,.95,.45,.9,"n");B(.1,.26,.95,.98,.66,.72,"m");
    B(.45,.82,.3,.55,.96,1.03,"d");B(.72,.8,.32,.52,1.03,1.28,"d");B(.45,.8,.32,.52,1.2,1.3,"d");B(.47,.5,.4,.45,1.04,1.2,"m")}});
mbcDef("tinaco","Tinaco",1.1,1.1,1.4,{oval:1,pg:mbcOval,pos:"k",sp:{},sin:"tanque de agua rotoplas cisterna patio",
  d:function(q){q.c(.5,.5,.2)},m:function(M){M.C(.5,.5,.5,.5,0,.85,"d");M.C(.5,.5,.4,.4,.85,.95,"d");M.C(.5,.5,.2,.2,.95,1,"m")}});

/* ---------- los grupos de la paleta, del buscador y del cambio de tipo ---------- */
OB_G=[
  ["Sala",["sofa","sofa2","sillon","sofaL","sofaU","chaise","mecedora","puff","hamaca","mesacen","mesared","mesalat","muetv","tv","consola","alfombra","alfred","planta","lamp","piano","chimenea","pecera"]],
  ["Comedor",["mesa","com4","com6","com8","comr4","comr6","mesacua","mesaredg","mesaov","silla","banca","banco","aparador","vitrina","barra"]],
  ["Cocina",["ref","ref2","cong","est","poyo","campana","micro","lavaplat","fre","gab","cocL","cocU","esqcoc","isla","islaf","aereo","alacena","garrafon","basurero"]],
  ["Dormitorio",["cama","camaq","camak","camam","camas","litera","cuna","mesanoc","comoda","tocador","arm","closetL","walkin","espejo","percha","zapatera"]],
  ["Baño",["inod","bide","urin","lava","lava2","vanity","duch","duchesq","tina","tinaov","tinaesq","botiquin","toallero","barraap"]],
  ["Lavandería",["lav","sec","torre","pila","pila2","tende","planchar"]],
  ["Estudio y oficina",["escr","escrL","sillaof","librero","archiv","reunion","compu","impres","pizarron","pupitre","mostrador","cajaf","costura"]],
  ["Exterior y cochera",["pickup","moto","bici","jardinera","mesajar","bancaj","perrera","tinaco"]],
  ["Clima",["minisplit","ventecho","ventpie"]],
  ["Divisiones",["dmedia","dalta","dlistones","dcelosia","dvidrio","dcortina","biombo","dlibrero","arco","columna","colred"]],
  ["Formas",["mue","f_circ","f_ovalo","f_medio","f_cuarto","f_tri","f_L","f_U","f_T","f_penta","f_hexa","f_octa","f_repisa"]],
  ["Gradas",["gra"]]
];
mbcDef("librero","Librero",.9,.32,1.8,{lab:"Librero",sp:{f:.6},sin:"estante libros biblioteca estudio sala",
  d:function(q){q.l(.5,0,.5,1,1);q.r(.03,.1,.97,.9,.8)},
  m:function(M){var B=M.B,i,x;B(0,1,0,.06,0,1,"n");B(0,.04,.06,1,0,1,"n");B(.96,1,.06,1,0,1,"n");[0,.245,.49,.735,.98].forEach(function(z){B(.04,.96,.06,1,z,z+.02,"n")});
    for(i=0;i<9;i++){x=.08+i*.075;B(x,x+.055,.2,.85,.265,.38+(i%3)*.02,i%2?"s":"c");if(i<6)B(x+.2,x+.255,.2,.85,.51,.62+(i%2)*.03,i%3?"d":"s")}}});
FC_MUE=null;
