/* ================= VISTA POR PARED: MOVER, PEGAR Y EL ESPACIO DE CADA MUEBLE =================
   · En la franja «Desde arriba» un mueble se arrastra en las cuatro direcciones (a lo largo de la pared, hacia ella y hacia afuera).
     Al pasar cerca de otro mueble, de una pared o de una puerta se le pega solo (imán): juntos, o dejando lo que alguno pide libre.
   · «Pegar» lo junta de un toque al vecino de la izquierda, al de la derecha o a la pared del fondo; «Mover» corre la cantidad escrita.
   · Cada mueble «pide» un espacio libre por lado (o.sp = {i,d,f,a} en metros, según sus propios lados: izquierda, derecha, frente, atrás).
     Trae medidas de uso común según lo que es; se cambian en la tarjeta. Lo que falta o se encima sale en rojo.
   Coordenadas, como en el resto de la vista: x = metros desde la izquierda de quien mira; d = metros desde la cara de la pared; z = altura. */
var ALZ_SP={inod:{f:.53,c:.38},lava:{i:.1,d:.1,f:.53},duch:{f:.6},tina:{f:.55},ref:{i:.02,d:.02,a:.05,f:.9},est:{f:.9},fre:{f:.9},gab:{f:.9},
  lav:{i:.02,d:.02,a:.1,f:.9},sec:{i:.02,d:.02,a:.1,f:.9},pila:{f:.6},cama:{i:.6,d:.6,f:.6},camas:{i:.6,f:.6},arm:{f:.6},mesa:{i:.75,d:.75,f:.75},sofa:{f:.4},escr:{f:.75}};
var ALZ_OPU={L:"R",R:"L",F:"B",B:"F"};
var ALZ_LADO={L:"a la izquierda",R:"a la derecha",F:"al frente",B:"atrás"};

/* lo que pide de siempre: por lo que es; a un mueble con despiece, sitio al frente si tiene puertas o cajones (en L, nada: su frente no es un rectángulo) */
function alzSpDef(o){
  var b=ALZ_SP[o.t]||(MBC&&MBC[o.t]&&MBC[o.t].sp),ud=UD[o.t],r={i:0,d:0,f:0,a:0},m,c;
  if(b){
    ["i","d","f","a"].forEach(function(k){r[k]=b[k]||0});
    if(b.c){c=Math.max(0,b.c-o.w/S.ppm/2);r.i=r.d=Math.round(c*100)/100}       // inodoro: 38 cm del centro a cada lado
  }else if(ud&&ud.despiece){
    m=alzModel(o,alzObH(o),alzObAz(o));
    if(m&&!m.f&&m.p.some(function(p){return p.k==="f"}))r.f=/^m-(gabinete|bajo_)/.test(o.t)?.9:.6;
  }
  return r;
}
function alzSp(o){
  var r=alzSpDef(o);
  if(o.sp)["i","d","f","a"].forEach(function(k){if(typeof o.sp[k]==="number")r[k]=o.sp[k]});
  return r;
}
/* a qué lado, visto desde esta pared, queda cada lado del mueble: izquierda, derecha, al frente (afuera) o atrás (hacia la pared) */
function alzSpMap(o,sc){
  var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),g=sc.g,m={};
  [["i",-c,-s],["d",c,s],["f",-s,c],["a",s,-c]].forEach(function(q){
    var x=(q[1]*g.ux+q[2]*g.uy)*sc.sg,d=(q[1]*g.nx+q[2]*g.ny)*sc.sg;
    m[q[0]]=Math.abs(x)>=Math.abs(d)?(x>0?"R":"L"):(d>0?"F":"B");
  });
  return m;
}
function alzSpView(o,sc){
  var m=alzSpMap(o,sc),sp=alzSp(o),r={L:0,R:0,F:0,B:0};
  ["i","d","f","a"].forEach(function(k){r[m[k]]=Math.max(r[m[k]],sp[k])});
  return r;
}
function alzSpSet(o,sc,lado,n){
  var r=alzSp(o),m=alzSpMap(o,sc);
  ["i","d","f","a"].forEach(function(k){if(m[k]===lado)r[k]=Math.round(clamp(n,0,3)*1000)/1000});
  o.sp=r;
}
/* el hueco que ocupa un mueble visto desde esta pared (d0 sin recortar: negativo si está metido en la pared) */
function alzObGeo(sc,o){
  var x0=1e9,x1=-1e9,d0=1e9,d1=-1e9,az=alzObAz(o);
  obCorners(o,0).forEach(function(p){
    var f=alzFr(sc.g,p[0],p[1]),x=sc.sg>0?f.s/sc.ppm:sc.L-f.s/sc.ppm,d=(f.d*sc.sg-sc.hw)/sc.ppm;
    x0=Math.min(x0,x);x1=Math.max(x1,x);d0=Math.min(d0,d);d1=Math.max(d1,d);
  });
  return{k:"obj",id:o.id,o:o,x0:x0,x1:x1,d0:d0,d1:d1,w:x1-x0,h:d1-d0,z0:az,z1:az+alzObH(o)};
}
/* todo lo que estorba delante de esta pared: los otros muebles, las demás paredes (las de los lados y la de enfrente) y el paso de sus puertas */
function alzObstaculos(sc,skip){
  var out=[],g=sc.g,hw=sc.hw;
  objsList().forEach(function(o){
    var q;if(o.id===skip)return;
    q=alzObGeo(sc,o);
    if(q.d1<=.02||q.x1<-.05||q.x0>sc.L+.05)return;
    q.name=obName(o);out.push(q);
  });
  S.walls.forEach(function(w2){
    var g2,par,x0=1e9,x1=-1e9,d0=1e9,d1=-1e9;
    if(w2.id===sc.wid)return;
    g2=wallGeom(w2);if(!g2)return;
    par=Math.abs(g2.ux*g.ux+g2.uy*g.uy);
    if(par>.03&&par<.97)return;                            // en diagonal no se toma en cuenta
    [[g2.A,-1,1],[g2.A,-1,-1],[g2.B,1,1],[g2.B,1,-1]].forEach(function(q){
      var f=alzFr(g,q[0].x+g2.ux*hw*q[1]+g2.nx*hw*q[2],q[0].y+g2.uy*hw*q[1]+g2.ny*hw*q[2]),x=sc.sg>0?f.s/sc.ppm:sc.L-f.s/sc.ppm,d=(f.d*sc.sg-hw)/sc.ppm;
      x0=Math.min(x0,x);x1=Math.max(x1,x);d0=Math.min(d0,d);d1=Math.max(d1,d);
    });
    if(d1<=.02||x1<-.05||x0>sc.L+.05)return;
    out.push({k:"wall",x0:x0,x1:x1,d0:d0,d1:d1,z0:0,z1:99,name:"pared"});
  });
  sc.ops.forEach(function(op){if(op.door)out.push({k:"door",x0:op.x0,x1:op.x1,d0:0,d1:.6,z0:0,z1:op.al,name:"puerta"})});
  return out;
}
function alzOvl(a0,a1,b0,b1){return a0<b1-.005&&b0<a1-.005}
/* lo que hay que dejar entre A (con sus lados sp) y B, que le queda del lado «lado»: lo más que pida cualquiera de los dos */
function alzReq(A,sp,B,lado,sc){
  var r;
  if(B.k==="door")return 0;
  r=sp[lado]||0;
  if(B.k==="obj"){
    r=Math.max(r,alzSpView(B.o,sc)[ALZ_OPU[lado]]);
    if((lado==="L"||lado==="R")&&((A.o.t==="est"&&B.o.t==="ref")||(A.o.t==="ref"&&B.o.t==="est")))r=Math.max(r,.15);   // el calor de la estufa junto al refri
  }
  return r;
}
/* el espacio libre a cada lado de un mueble: v (negativo si se encima), lo que pide y contra qué */
function alzGaps(sc,o){
  var A=alzObGeo(sc,o),sp=alzSpView(o,sc),obs=alzObstaculos(sc,o.id),cx=(A.x0+A.x1)/2,cd=(A.d0+A.d1)/2,G={};
  function pon(k,v,req,by){if(!G[k]||v<G[k].v-.0005)G[k]={v:v,req:req,by:by}}
  obs.forEach(function(B){
    var bx=(B.x0+B.x1)/2,bd=(B.d0+B.d1)/2;
    if(!alzOvl(A.z0,A.z1,B.z0,B.z1))return;
    if(B.k==="door"&&alzOvl(A.x0,A.x1,B.x0,B.x1))return;      // delante de una puerta: eso lo dice «Tapa el paso», no es un hueco de lado
    if(alzOvl(A.d0,A.d1,B.d0,B.d1)){
      if(bx<cx)pon("L",A.x0-B.x1,alzReq(A,sp,B,"L",sc),B);else pon("R",B.x0-A.x1,alzReq(A,sp,B,"R",sc),B);
    }else if(alzOvl(A.x0,A.x1,B.x0,B.x1)){
      if(bd>cd)pon("F",B.d0-A.d1,alzReq(A,sp,B,"F",sc),B);else pon("B",A.d0-B.d1,alzReq(A,sp,B,"B",sc),B);
    }
  });
  if(!G.L)G.L={v:A.x0,req:0,by:null};                       // sin nada de ese lado: hasta donde termina el tramo de pared
  if(!G.R)G.R={v:sc.L-A.x1,req:0,by:null};
  if(!G.B||A.d0<G.B.v)G.B={v:A.d0,req:sp.B,by:null};
  G.A=A;G.sp=sp;
  return G;
}
/* las puertas que tapa y los muebles que se le enciman */
function alzTapa(sc,o){
  var A=alzObGeo(sc,o),r=[];
  alzObstaculos(sc,o.id).forEach(function(B){
    if(alzOvl(A.x0,A.x1,B.x0,B.x1)&&alzOvl(A.d0,A.d1,B.d0,B.d1)&&alzOvl(A.z0,A.z1,B.z0,B.z1))r.push(B);
  });
  return r;
}
/* mover en el plano: dx a lo largo (como se ve) y dd hacia afuera de la pared, en metros desde (ox, oy) */
function alzMoveObj(o,sc,ox,oy,dx,dd){
  var g=sc.g,k=sc.sg*sc.ppm;
  o.x=r1(ox+(g.ux*dx+g.nx*dd)*k);o.y=r1(oy+(g.uy*dx+g.ny*dd)*k);
}
/* dónde empieza y dónde termina el tramo libre para algo que está a esa distancia de la pared: las caras de las paredes de los lados (si las hay) */
function alzExtremos(sc,obs,d0,d1){
  var a=0,b=sc.L;
  obs.forEach(function(B){
    if(B.k!=="wall"||!alzOvl(d0,d1,B.d0,B.d1))return;
    if(B.x0<.02&&B.x1<sc.L/2)a=Math.max(a,B.x1);
    if(B.x1>sc.L-.02&&B.x0>sc.L/2)b=Math.min(b,B.x0);
  });
  return[a,b];
}
/* el imán: de los lugares «buenos» que queden a menos de tol, el más cercano. Devuelve dónde quedar y las líneas guía */
function alzIman(sc,A,sp,obs,x0,d0,tol,enX,enD){
  var w=A.w,h=A.h,res={x0:x0,d0:d0,gx:null,gd:null};
  function mejor(c,v){
    var b=null,bs=1e9;
    c.forEach(function(q){var dif=Math.abs(q[0]-v),s=dif+q[1]*.004;if(dif<=tol&&s<bs){bs=s;b=q}});
    return b;
  }
  var c,m;
  if(enX){
    var e=alzExtremos(sc,obs,d0,d0+h);
    c=[[e[0],1,e[0]],[e[1]-w,1,e[1]]];                      // [a dónde, prioridad, línea guía]
    obs.forEach(function(B){
      var rl,rr;
      if(alzOvl(A.z0,A.z1,B.z0,B.z1)&&alzOvl(d0,d0+h,B.d0,B.d1)){
        rl=alzReq(A,sp,B,"L",sc);rr=alzReq(A,sp,B,"R",sc);
        c.push([B.x1,0,B.x1],[B.x0-w,0,B.x0]);
        if(rl>0)c.push([B.x1+rl,-1,B.x1+rl]);
        if(rr>0)c.push([B.x0-w-rr,-1,B.x0-rr]);
      }else if(B.k==="obj")c.push([B.x0,1,B.x0],[B.x1-w,1,B.x1]);      // en otra fila o a otra altura: parejos de un lado
    });
    m=mejor(c,x0);if(m){res.x0=m[0];res.gx=m[2]}
  }
  if(enD){
    c=[[0,0,0]];
    if(sp.B>0)c.push([sp.B,-1,sp.B]);
    obs.forEach(function(B){
      var rb,rf;
      if(B.k==="door"||!alzOvl(A.z0,A.z1,B.z0,B.z1))return;
      if(alzOvl(res.x0,res.x0+w,B.x0,B.x1)){
        rb=alzReq(A,sp,B,"B",sc);rf=alzReq(A,sp,B,"F",sc);
        c.push([B.d1,0,B.d1],[B.d0-h,0,B.d0]);
        if(rb>0)c.push([B.d1+rb,-1,B.d1+rb]);
        if(rf>0)c.push([B.d0-h-rf,-1,B.d0-rf]);
      }else if(B.k==="obj")c.push([B.d0,1,B.d0],[B.d1-h,1,B.d1]);      // al lado: atrás o frente parejos
    });
    m=mejor(c,d0);if(m){res.d0=m[0];res.gd=m[2]}
  }
  return res;
}
/* un colgado que se arrastra hacia arriba o abajo también se empareja con los otros: a su base, a su tope o encima */
function alzImanZ(sc,obs,A,z,tol){
  var h=A.z1-A.z0,b=null,bd=tol;
  obs.forEach(function(B){
    if(B.k!=="obj"||B.x1<A.x0-.3||B.x0>A.x1+.3)return;
    [B.z0,B.z1,B.z1-h,B.z0-h].forEach(function(c){var d=Math.abs(c-z);if(d<bd&&c>=0){bd=d;b=c}});
  });
  return b==null?z:Math.round(b*100)/100;
}
/* «Pegar»: junta lo elegido al vecino de ese lado (L, R) o a lo del fondo (B), dejando lo que pidan */
function alzPegar(dir){
  var sc=ALZ.sc,it=sc&&alzFind(sc,ALZ.sel),o,A,sp,obs,t,req=0,nx,nd,cx,cd;
  if(!it||it.k!=="obj")return;
  o=it.o;A=alzObGeo(sc,o);sp=alzSpView(o,sc);obs=alzObstaculos(sc,o.id);cx=(A.x0+A.x1)/2;cd=(A.d0+A.d1)/2;
  t=dir==="R"?sc.L:(dir==="L"?0:sp.B);
  if(dir==="B")req=sp.B;
  obs.forEach(function(B){
    var r,v;
    if(!alzOvl(A.z0,A.z1,B.z0,B.z1))return;
    r=alzReq(A,sp,B,dir,sc);
    if(dir==="B"){
      if(B.k!=="door"&&alzOvl(A.x0,A.x1,B.x0,B.x1)&&(B.d0+B.d1)/2<cd&&B.d1+r>t){t=B.d1+r;req=r}
    }else if(alzOvl(A.d0,A.d1,B.d0,B.d1)){
      if(dir==="L"&&(B.x0+B.x1)/2<cx){v=B.x1+r;if(v>t){t=v;req=r}}
      if(dir==="R"&&(B.x0+B.x1)/2>=cx){v=B.x0-r;if(v<t){t=v;req=r}}
    }
  });
  nx=dir==="L"?t:(dir==="R"?t-A.w:A.x0);nd=dir==="B"?t:A.d0;
  if(Math.abs(nx-A.x0)<.002&&Math.abs(nd-A.d0)<.002){toast("Ya está pegado");return}
  alzMoveObj(o,sc,o.x,o.y,nx-A.x0,nd-A.d0);
  commit();alzRender();
  if(req>.004)toast("Quedó dejando "+lenTextM(req)+" libres, que es lo que pide");
}
/* ¿el ancho (a lo largo de la pared) es su «w» o su «h»? null si está girado en diagonal */
function alzAlong(o,sc){
  var a=(o.rot||0)*Math.PI/180,q=Math.abs(Math.cos(a)*sc.g.ux+Math.sin(a)*sc.g.uy);
  return q>.9?"w":(q<.1?"h":null);
}
/* cambiar el ancho o el fondo sin despegarlo: se queda quieto el lado que ya estaba junto a algo (si no, el izquierdo) y, de fondo, la espalda */
function alzResize(sc,o,cual,n){
  var al=alzAlong(o,sc),key=cual==="x"?al:(al==="w"?"h":"w"),G,old,dx=0,dd=0;
  if(!al)return;
  G=alzGaps(sc,o);old=o[key]/sc.ppm;
  n=clamp(n,.05,6);
  o[key]=r1(n*sc.ppm);
  if(cual==="x")dx=(Math.abs(G.L.v)>.01&&Math.abs(G.R.v)<=.01?-1:1)*(o[key]/sc.ppm-old)/2;
  else dd=(o[key]/sc.ppm-old)/2;
  alzMoveObj(o,sc,o.x,o.y,dx,dd);
}
/* «libre: izq. 0 · der. 1' 2"…» y, en rojo, lo que falta, se encima o se tapa */
function alzLibre(sc,o){
  var G=alzGaps(sc,o),box=h("div",{class:"alzlibre"}),lin=h("div",{class:"alzlin"}),mal=[];
  lin.appendChild(h("span",{class:"lb",text:"Libre"}));
  [["L","izq."],["R","der."],["F","frente"],["B","atrás"]].forEach(function(q){
    var g=G[q[0]],t,bad,sale,otro;
    if(!g)return;
    sale=g.v<-.005&&!g.by;                                 // pasa del final del tramo de pared, pero ahí no hay nada
    bad=!sale&&(g.v<-.005||g.v<g.req-.005);
    t=Math.abs(g.v)<=.005?"0":(sale?"sale "+lenNumM(-g.v):(g.v<0?"se encima "+lenNumM(-g.v):lenNumM(g.v)));
    lin.appendChild(h("span",{class:"v"+(bad?" mal":""),text:q[1]+" "+t}));
    if(!sale&&g.v<g.req-.005&&g.v>=-.005){
      otro=g.req>(G.sp[q[0]]||0)+.0005&&g.by&&g.by.k==="obj";
      mal.push((otro?"«"+alzShort(g.by.name,180,12)+"» pide "+lenTextM(g.req)+" ahí ("+ALZ_LADO[q[0]]+")":"Pide "+lenTextM(g.req)+" "+ALZ_LADO[q[0]])+" y hay "+(g.v>.005?lenTextM(g.v):"0")+".");
    }
  });
  box.appendChild(lin);
  alzTapa(sc,o).forEach(function(B){
    var t=B.k==="door"?"Tapa el paso de una puerta.":(B.k==="wall"?"Está metido en una pared.":"Se encima con «"+alzShort(B.name,180,12)+"».");
    if(mal.indexOf(t)<0)mal.push(t);
  });
  if(mal.length)box.appendChild(h("div",{class:"alzmal",text:mal.join(" ")}));
  return box;
}
/* en la franja «desde arriba», alrededor del elegido: lo que pide (sombreado), lo que hay libre hasta el vecino de cada lado y dónde quedó pegado */
function alzDrawEspacio(pg,sc,G,X,Y,lim,oc){
  var A=G.A,sp=G.sp,d0=Math.max(0,A.d0),d1=A.d1,xm=(A.x0+A.x1)/2,dmed=(d0+Math.min(d1,lim))/2;
  var caja={L:function(w){return[A.x0-w,A.x0,d0,d1]},R:function(w){return[A.x1,A.x1+w,d0,d1]},
    F:function(w){return[A.x0,A.x1,d1,d1+w]},B:function(w){return[A.x0,A.x1,Math.max(0,A.d0-w),d0]}};
  ["L","R","F","B"].forEach(function(K){
    var g=G[K],req=Math.max(sp[K]||0,g?g.req:0),bad=!!g&&g.v<req-.005&&(!!g.by||g.v>=0),c,col;
    if(!(req>0))return;
    c=caja[K](req);col=bad?ALZ_C.red:ALZ_C.sel;
    if(Y(c[3])-Y(c[2])<1||X(c[1])-X(c[0])<1)return;
    alzRect(pg,X(c[0]),Y(c[2]),X(c[1])-X(c[0]),Y(c[3])-Y(c[2]),col,col,.8,{"fill-opacity":bad?.18:.1,"stroke-opacity":.7,"stroke-dasharray":"3 3","pointer-events":"none","data-pide":K});
  });
  function num(x,y,v){
    var t=v<0?"se encima":lenNumM(v),b=oc.box(x,y,t,10,"middle");
    oc.take(b);alzTx(pg,x,y,t,{fs:10,fw:800,col:v<0?ALZ_C.red:"#9a5b00"});
  }
  ["L","R"].forEach(function(K){
    var g=G[K],xa,xb,e;
    if(!g)return;
    e=K==="L"?A.x0:A.x1;
    if(Math.abs(g.v)<=.005){if(g.by)alzLn(pg,X(e),Y(d0),X(e),Y(d1),"#1f9d55",3.5);return}      // pegado
    if(g.v<0){if(g.by)num(X(e),Y(dmed)+4,g.v);return}
    xa=K==="L"?A.x0-g.v:A.x1;xb=xa+g.v;
    alzLn(pg,X(xa),Y(dmed),X(xb),Y(dmed),"#9a5b00",1.2);
    alzLn(pg,X(xa),Y(dmed)-4,X(xa),Y(dmed)+4,"#9a5b00",1.2);alzLn(pg,X(xb),Y(dmed)-4,X(xb),Y(dmed)+4,"#9a5b00",1.2);
    num((X(xa)+X(xb))/2,Y(dmed)-5,g.v);
  });
  ["F","B"].forEach(function(K){
    var g=G[K],da,db;
    if(!g||(K==="F"&&!g.by))return;
    if(Math.abs(g.v)<=.005){alzLn(pg,X(A.x0),Y(K==="F"?d1:d0),X(A.x1),Y(K==="F"?d1:d0),"#1f9d55",3.5);return}
    if(g.v<0)return;
    da=K==="F"?d1:A.d0-g.v;db=da+g.v;
    if(db>lim+.02)return;                                  // el vecino queda fuera de la franja: el número va en la tarjeta
    alzLn(pg,X(xm),Y(da),X(xm),Y(db),"#9a5b00",1.2);
    alzLn(pg,X(xm)-4,Y(da),X(xm)+4,Y(da),"#9a5b00",1.2);alzLn(pg,X(xm)-4,Y(db),X(xm)+4,Y(db),"#9a5b00",1.2);
    if(Y(db)-Y(da)>11)num(X(xm)+alzW(lenNumM(g.v),10)/2+6,(Y(da)+Y(db))/2+3.5,g.v);
  });
}
/* mover hacia la pared (−1) o hacia afuera (+1) la cantidad escrita */
function alzNudgeFondo(dir,paso){
  var sc=ALZ.sc,it=sc&&alzFind(sc,ALZ.sel),cm=paso||parseCm(adjAmt),A,nd;
  if(!it||it.k!=="obj")return;
  if(cm==null||!(cm>0)){toast("Escribe cuánto mover: "+unNudgeEj());return}
  A=alzObGeo(sc,it.o);
  nd=clamp(A.d0+dir*cm/100,Math.min(0,A.d0),Math.max(3,A.d0));
  if(Math.abs(nd-A.d0)<Math.min(.004,cm/200)){toast(dir<0?"Ya está contra la pared":"No se puede mover más hacia ese lado");return}
  alzMoveObj(it.o,sc,it.o.x,it.o.y,0,nd-A.d0);
  commit();alzRender();
}
/* la fila «Pegar»: de un toque, contra el vecino de ese lado o contra la pared del fondo */
function alzPegarFila(){
  var w=h("div",{class:"alzpg"}),b;
  w.appendChild(h("span",{class:"lb",text:"Pegar"}));
  [["L","⇤ Izquierda","Juntar con lo que tenga a la izquierda"],["R","Derecha ⇥","Juntar con lo que tenga a la derecha"],["B","⤒ Pared","Arrimar a la pared del fondo"]].forEach(function(q){
    b=mkBtn(q[1],"mini",function(){alzPegar(q[0])},q[2]);b.setAttribute("data-p",q[0]);w.appendChild(b);
  });
  return w;
}
/* «Espacio que pide»: lo libre que hay que dejarle por cada lado, según se ve desde esta pared */
function alzPide(sc,o){
  var d=h("details",{class:"alzsp"}),gr=h("div",{class:"rgrid"}),v=alzSpView(o,sc);
  d.appendChild(h("summary",{text:"Espacio que pide"}));
  if(ALZ.spo)d.open=true;
  d.addEventListener("toggle",function(){ALZ.spo=d.open?1:0});
  [["L","Izquierda"],["R","Derecha"],["F","Al frente"],["B","Atrás"]].forEach(function(q){
    gr.appendChild(alzField(q[1]+" ("+unAb()+")",alzNum(v[q[0]],function(n){alzSpSet(o,sc,q[0],n)},"Espacio libre que pide "+q[1].toLowerCase()+", en "+unName())));
  });
  d.appendChild(gr);
  if(o.sp)d.appendChild(mkBtn("Como viene","mini",function(){delete o.sp;commit();alzRender()},"Volver a las medidas de uso común"));
  d.appendChild(h("div",{class:"fine",text:"Trae medidas de uso común para orientarte (no son una norma). Cámbialas a lo que necesites."}));
  return d;
}
function alzVecinos(pg,sc,G,X,Y,lim,oc){
  ["L","R","F","B"].forEach(function(K){
    var B=G[K]&&G[K].by,gg,x0,x1,y0,y1,nm;
    if(!B||B.k!=="obj"||G[K].v>.9||alzFind(sc,{k:"obj",id:B.id}))return;
    x0=X(B.x0);x1=X(B.x1);y0=Y(Math.max(0,B.d0));y1=Y(B.d1);
    if(y1-y0<3)return;
    gg=el(pg,"g",{"data-pk":"obj","data-id":B.id,"data-plan":"1","data-vecino":"1",style:"cursor:pointer"});
    alzRect(gg,x0,y0,x1-x0,y1-y0,"#dfe3ec","#6b7690",1,{"fill-opacity":.5,"stroke-dasharray":"2 3"});
    nm=alzShort(B.name,x1-x0-2,9.5);
    if(y1-y0>16&&alzW(nm,9.5,600)<=x1-x0-2&&oc.put(oc.box((x0+x1)/2,y0+13,nm,9.5,"middle")))alzTx(gg,(x0+x1)/2,y0+13,nm,{fs:9.5,fw:600,col:ALZ_C.mut});
  });
}
/* a lo largo de la pared: cuánto ocupan los muebles de piso arrimados a ella y cuánto queda libre (las puertas tampoco sirven para arrimar nada) */
function alzOcupado(sc){
  var obs=alzObstaculos(sc,null),e=alzExtremos(sc,obs,0,.05),mu=[],pu=[];
  function suma(iv){
    var t=0,fin=-1e9;
    iv.slice().sort(function(p,q){return p[0]-q[0]}).forEach(function(q){var i=Math.max(q[0],e[0],fin),f=Math.min(q[1],e[1]);if(f>i){t+=f-i;fin=f}});
    return t;
  }
  obs.forEach(function(B){
    if(B.k==="obj"&&B.z0<.3&&B.d0<.3)mu.push([B.x0,B.x1]);
    else if(B.k==="door")pu.push([B.x0,B.x1]);
  });
  if(!mu.length)return null;
  return{usa:suma(mu),libre:Math.max(0,e[1]-e[0]-suma(mu.concat(pu)))};
}
