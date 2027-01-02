/* ================= FLECHAS QUE SEÑALAN SOLAS =================
   Cuando varios símbolos no caben en la vista (sus dibujos se encimarían), cada uno sale aparte, suelto y sin círculo, y una flecha
   larga y delgada, recta y con una Z suavizada (una S) a las tres cuartas partes del camino (o con la Z en rayo, o toda recta;
   se elige en Ajustes), señala su punto exacto, marcado con un puntito.
   Al acercarte los dibujos se separan y las flechas se van solas.
   · Es solo de pantalla: no se guarda en el plano, no cuenta como pieza y el PDF sale como siempre.
   · Tocar o arrastrar el símbolo separado es como tocar o arrastrar el símbolo; sigue las mismas capas y bloqueos.
   · Ajustes › «Flechas que señalan solas» (en este aparato): Automáticas o Apagadas, y su forma: Z suave, Rayo o Recta.
      · El tablero y el medidor se dibujan siempre pegados a la pared (por adentro del cuarto, girados con ella) en lugar de encima, con el zoom que sea.
   Si en un mismo montón se tocan más de 14 (una fila larga de tomas pegados), no caben tantos: cada uno se queda como una
   marca simple en su punto exacto (la misma de «muy lejos»: toma ⌀, interruptor S, luz ⊕…) y al acercarte vuelven a su lugar.
   Lo mismo pasa con todos si en la pantalla saldrían tantas flechas que el plano no se leería (en el celular, con el plano entero).
   Cómo se acomodan: se buscan los símbolos cuyos dibujos se tocan (con la vista de ahora: el tamaño fijo, el zoom y el tamaño de cada
   uno), se juntan los que se tocan entre sí y a cada uno de un grupo se le busca un lugar libre a su alrededor, a una flecha de
   distancia: adentro de su cuarto y sin pisar paredes, textos, otros símbolos ni cruzar otra flecha; si no cabe, afuera pero siempre en
   un hueco vacío; y en orden: direcciones parejas, hacia afuera del grupo y alineados con los del mismo grupo. */
var SNKEY=KEY+"-senala",snV=null;
var SN_R=17,SN_RMIN=10,SN_W=1.3,SN_MAX=14,SN_TOT=140,SN_OV=.92,SN_COL="#3a3f47";   // radio de la burbuja (px; baja con los símbolos chicos de lejos) · grosor de la flecha (px) · grupo más grande que se acomoda · burbujas en total · cuánto deben tocarse para juntarse
var SNL=[],SNMAP={},SNK=0,SNG=null,SNH=[],SNREFS={},SNBIG=[];
function snOn(){
  if(snV==null){try{snV=localStorage.getItem(SNKEY)}catch(_){}snV=snV==="0"?"0":"1"}
  return snV==="1";
}
function snSet(on){snV=on?"1":"0";try{localStorage.setItem(SNKEY,snV)}catch(_){}}
/* la forma de la flecha: «s» = Z suavizada (lo normal), «r» = rayo, «l» = recta */
var SNFKEY=KEY+"-senala-forma",snFV=null;
function snF(){
  if(snFV==null){try{snFV=localStorage.getItem(SNFKEY)}catch(_){}snFV=(snFV==="r"||snFV==="l")?snFV:"s"}
  return snFV;
}
function snFSet(v){snFV=(v==="r"||v==="l")?v:"s";try{localStorage.setItem(SNFKEY,snFV)}catch(_){}}

/* lo que ocupa el dibujo de un símbolo ahora, en px de pantalla (del origen del plano): su centro y sus medios lados */
function snFoot(s){
  var k=view.k,p=boxPoly(s.x,s.y,symBox(s),+s.rot||0),x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,i;
  for(i=0;i<p.length;i++){x0=Math.min(x0,p[i].x);x1=Math.max(x1,p[i].x);y0=Math.min(y0,p[i].y);y1=Math.max(y1,p[i].y)}
  return{cx:(x0+x1)/2*k,cy:(y0+y1)/2*k,hx:(x1-x0)/2*k,hy:(y1-y0)/2*k};
}
function snCross(ax,ay,bx,by,cx,cy,dx,dy){
  function o(px,py,qx,qy,rx,ry){return(qx-px)*(ry-py)-(qy-py)*(rx-px)}
  return o(ax,ay,bx,by,cx,cy)*o(ax,ay,bx,by,dx,dy)<0&&o(cx,cy,dx,dy,ax,ay)*o(cx,cy,dx,dy,bx,by)<0;
}

/* lo que una burbuja no debe pisar además de otros símbolos: las paredes (con su grueso), los textos y los nombres de los cuartos, en px
   de pantalla del origen del plano; y los espacios cerrados que dejan las paredes, para saber en cuál está cada símbolo */
function snAvoid(k){
  var walls=[],txb=[],faces=[],wh=cotaHalf()*k;
  if(layerOn("wall",true))S.walls.forEach(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];
    if(A&&B&&(Math.abs(A.x-B.x)>.01||Math.abs(A.y-B.y)>.01))walls.push({x1:A.x*k,y1:A.y*k,x2:B.x*k,y2:B.y*k});
  });
  (S.txts||[]).forEach(function(t){
    if(!t||!t.s||!objOn("txt",t,true))return;
    var sz=+t.sz||16,w=textW(t.s,sz,!!t.hand),x0=t.an==="middle"?t.x-w/2:(t.an==="end"?t.x-w:t.x);
    txb.push({cx:(x0+w/2)*k,cy:(t.y-sz*.3)*k,hx:w/2*k,hy:sz*.6*k});
  });
  if(layerOn("room",true))rmInfos().forEach(function(inf){
    if(!inf.ok||inf.dup||!inf.lab)return;
    var nm=inf.r.n||"Cuarto",xs=inf.poly.map(function(p){return p[0]}),ys=inf.poly.map(function(p){return p[1]}),
        bw=Math.max.apply(null,xs)-Math.min.apply(null,xs),bh=Math.max.apply(null,ys)-Math.min.apply(null,ys),
        sz=clamp(Math.min(bw,bh)*.14,12,23),w=Math.min(textW(nm,sz,true),bw*.86),big=bw>=64&&bh>=46;
    txb.push({cx:inf.lab[0]*k,cy:(inf.lab[1]-(big?4:2))*k,hx:w/2*k,hy:(big?sz*1.1:sz*.6)*k});
  });
  faces=rmFaces();
  return{walls:walls,txb:txb,faces:faces,wh:wh};
}
/* el espacio cerrado más chico que contiene el punto (en unidades del plano) */
function snFace(faces,x,y){
  var best=null,i;
  for(i=0;i<faces.length;i++)if((!best||faces[i].area<best.area)&&rmIn(faces[i].pts,x,y))best=faces[i];
  return best;
}

/* el tablero y el medidor se dibujan siempre pegados a la pared, por el lado de adentro del cuarto, sin pisarla con el zoom que sea
   (con el tamaño fijo, su dibujo crece al alejar y quedaría encima de la pared). Es solo de pantalla: el punto exacto no cambia. */
var FL_T={tab:1,med:1};
function snFlush(s,k,faces){
  var kd=symKd(s),b=symBoxBase(s),hx=(b[2]-b[0])/2*kd,hy=(b[3]-b[1])/2*kd,best=null,i,w,g,t,qx,qy,d;
  if(hy>hx){t=hx;hx=hy;hy=t}
  for(i=0;i<S.walls.length;i++){
    w=S.walls[i];g=wallGeom(w);if(!g||g.L<8)continue;
    t=clamp((s.x-g.A.x)*g.ux+(s.y-g.A.y)*g.uy,0,g.L);qx=g.A.x+g.ux*t;qy=g.A.y+g.uy*t;d=Math.hypot(s.x-qx,s.y-qy);
    if(!best||d<best.d)best={g:g,qx:qx,qy:qy,d:d};
  }
  if(!best||best.d>=pwFace()+hx)return null;                  // lejos de toda pared: se queda donde está
  var g0=best.g,sd=(s.x-best.qx)*g0.nx+(s.y-best.qy)*g0.ny,off=pwFace()+hy+1.5/k,sg;
  if(Math.abs(sd)>.6)sg=sd>0?1:-1;
  else{                                                      // justo sobre la pared: por el lado donde haya cuarto
    var fa=snFace(faces,best.qx+g0.nx*off,best.qy+g0.ny*off),fb=snFace(faces,best.qx-g0.nx*off,best.qy-g0.ny*off);
    sg=(fa&&(!fb||fa.area<=fb.area))?1:(fb?-1:1);
  }
  var cx=best.qx+g0.nx*sg*off,cy=best.qy+g0.ny*sg*off,rot=Math.atan2(g0.uy,g0.ux)*180/Math.PI;
  return{cx:cx,cy:cy,rot:rot,nx:g0.nx*sg,ny:g0.ny*sg,hx:hx*k,hy:hy*k};
}

/* un grupo de símbolos que se tocan: a cada uno, el lugar de su burbuja (px respecto a su punto exacto).
   Primero se busca adentro de su cuarto, sin pisar paredes, textos, símbolos ni otras burbujas; si no cabe, afuera pero siempre en un
   hueco vacío; y en orden: direcciones parejas (arriba, abajo, a los lados y en diagonal) y alineadas con las del mismo grupo. */
function snPlace(cl,ctx){
  var n=cl.length,cx=0,cy=0,res=[];
  cl.forEach(function(m){cx+=m.px;cy+=m.py});cx/=n;cy/=n;
  cl.forEach(function(m,ix){
    var dx=m.px-cx,dy=m.py-cy;m.dc=Math.hypot(dx,dy);
    m.a=m.dc>3?Math.atan2(dy,dx):-Math.PI/2+2*Math.PI*ix/n;   // hacia dónde conviene que salga: hacia afuera del grupo
  });
  /* primero los de afuera, que tienen clara su salida; los de adentro buscan lo que quede */
  var ord=cl.slice().sort(function(a,b){return b.dc-a.dc||a.px-b.px||a.py-b.py||(a.id<b.id?-1:1)});
  var R=ctx.R,sc=R/SN_R,
      RINGS=[[66,78,92,110],[38,50,134,160,190]].map(function(a){return a.map(function(v){return R+v*(.8+.2*sc)})}),
      NA=16,kk=view.k,gi=ctx.gi++,pass,di,ai,q,r,c,th,d,bx,by,i,ex,ey,dd,dw;
  /* lo que queda cerca del grupo: solo eso cuenta */
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,M=RINGS[1][RINGS[1].length-1]+R+10;
  cl.forEach(function(m){x0=Math.min(x0,m.px);x1=Math.max(x1,m.px);y0=Math.min(y0,m.py);y1=Math.max(y1,m.py)});
  x0-=M;y0-=M;x1+=M;y1+=M;
  var wl=ctx.walls.filter(function(q){return Math.max(q.x1,q.x2)>=x0&&Math.min(q.x1,q.x2)<=x1&&Math.max(q.y1,q.y2)>=y0&&Math.min(q.y1,q.y2)<=y1}),
      tl=ctx.txb.filter(function(q){return q.cx+q.hx>=x0&&q.cx-q.hx<=x1&&q.cy+q.hy>=y0&&q.cy-q.hy<=y1});
  ord.forEach(function(m){
    var best=null,bc=1e18,face=m.face;
    for(pass=0;pass<2&&bc>=320;pass++)for(di=0;di<RINGS[pass].length;di++)for(ai=0;ai<NA;ai++){
      th=ai*2*Math.PI/NA;d=RINGS[pass][di];
      bx=m.px+Math.cos(th)*d;by=m.py+Math.sin(th)*d;
      c=d*.35+12*(1-Math.cos(th-m.a))+(ai%4===0?0:(ai%2===0?1.5:4));
      for(i=0;i<ctx.bub.length;i++){
        q=ctx.bub[i];r=Math.hypot(bx-q.x,by-q.y);
        if(r<2*R+9)c+=1000+(2*R+9-r)*30;
        if(distSeg(q.x,q.y,bx,by,m.px,m.py).d<R+2)c+=400;
        if(q.g===gi&&(Math.abs(bx-q.x)<1.5||Math.abs(by-q.y)<1.5))c-=5;   // en fila o en columna con las del mismo grupo
      }
      for(i=0;i<ctx.obs.length;i++){
        q=ctx.obs[i];
        ex=Math.max(Math.abs(bx-q.cx)-q.hx,0);ey=Math.max(Math.abs(by-q.cy)-q.hy,0);
        if(ex*ex+ey*ey<(R+2)*(R+2))c+=500;
        if(distSeg(q.cx,q.cy,bx,by,m.px,m.py).d<Math.max(q.hx,q.hy)*.8)c+=120;
      }
      for(i=0;i<ctx.pts.length;i++){
        q=ctx.pts[i];if(q===m)continue;
        if(Math.hypot(bx-q.px,by-q.py)<R+8)c+=700;
        if(distSeg(q.px,q.py,bx,by,m.px,m.py).d<7)c+=260;
      }
      for(i=0;i<ctx.arr.length;i++){q=ctx.arr[i];if(snCross(bx,by,m.px,m.py,q.x1,q.y1,q.x2,q.y2))c+=300}
      /* paredes: ni encima de una pared ni al otro lado de una (salir de su cuarto es el último recurso) */
      dw=1e9;
      for(i=0;i<wl.length;i++){
        q=wl[i];dd=distSeg(bx,by,q.x1,q.y1,q.x2,q.y2).d;if(dd<dw)dw=dd;
        if(snCross(bx,by,m.px,m.py,q.x1,q.y1,q.x2,q.y2))c+=160;
      }
      if(dw<R+ctx.wh+2)c+=900;
      if(face&&!rmIn(face.pts,bx/kk,by/kk))c+=160;
      for(i=0;i<tl.length;i++){
        q=tl[i];
        ex=Math.max(Math.abs(bx-q.cx)-q.hx,0);ey=Math.max(Math.abs(by-q.cy)-q.hy,0);
        if(ex*ex+ey*ey<(R+1)*(R+1))c+=350;
      }
      if(c<bc){bc=c;best={x:bx,y:by,g:gi}}
    }
    ctx.bub.push(best);ctx.arr.push({x1:best.x,y1:best.y,x2:m.px,y2:m.py});
    m.res={lx:best.x-m.px,ly:best.y-m.py};
  });
  cl.forEach(function(m){res.push(m)});
  return res;
}

/* todas las burbujas de la vista de ahora */
function snLayout(){
  var k=view.k,sm={},its=[];SNBIG=[];
  S.syms.forEach(function(q){sm[q.id]=q});
  SYMW.forEach(function(w){
    if(!w.sym||w.mk||!w.id||!w.e.isConnected)return;       // las marcas de muy lejos ya son una marca y nada más
    var s=sm[w.id];if(!s)return;
    var f=snFoot(s);
    its.push({id:s.id,s:s,w:w,cx:f.cx,cy:f.cy,hx:f.hx,hy:f.hy,px:s.x*k,py:s.y*k,ok:objOn("sym",s,false)});
  });
  /* los que van pegados a la pared (tablero, medidor) no se juntan con los demás: se quedan flush y los otros los esquivan */
  var fls=[],flObs=[];
  if(layerOn("wall",true)){
    var fcs=null;
    its=its.filter(function(m){
      if(!FL_T[m.s.t]||!m.ok||m.s.on===0)return true;
      if(!fcs)fcs=rmFaces();
      var q=snFlush(m.s,k,fcs);if(!q)return true;
      var a=q.rot*Math.PI/180,ca=Math.abs(Math.cos(a)),sa=Math.abs(Math.sin(a));
      fls.push({id:m.id,s:m.s,w:m.w,r:Math.max(q.hx,q.hy),hs:Math.max(q.hx,q.hy),lx:(q.cx-m.s.x)*k,ly:(q.cy-m.s.y)*k,bx:q.cx,by:q.cy,flush:1,rot:q.rot,nx:q.nx,ny:q.ny,fhy:q.hy});
      flObs.push({cx:q.cx*k,cy:q.cy*k,hx:ca*q.hx+sa*q.hy,hy:sa*q.hx+ca*q.hy});
      return false;
    });
  }
  var P=its.filter(function(m){return m.ok});
  if(P.length<2)return fls;
  /* quién toca a quién: una rejilla del tamaño del dibujo más grande, y se juntan los que se tocan (también de uno a otro) */
  var cell=48,grid={},par=[];
  P.forEach(function(m){cell=Math.max(cell,2*Math.max(m.hx,m.hy)+4)});
  P.forEach(function(m,ix){m.i=ix;par.push(ix);var key=Math.floor(m.cx/cell)+","+Math.floor(m.cy/cell);(grid[key]||(grid[key]=[])).push(m)});
  function fnd(x){while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x}
  P.forEach(function(m){
    var gx=Math.floor(m.cx/cell),gy=Math.floor(m.cy/cell),dx,dy,l,j,o;
    for(dx=-1;dx<=1;dx++)for(dy=-1;dy<=1;dy++){
      l=grid[(gx+dx)+","+(gy+dy)];if(!l)continue;
      for(j=0;j<l.length;j++){
        o=l[j];if(o.i<=m.i)continue;
        if(Math.abs(m.cx-o.cx)<SN_OV*(m.hx+o.hx)&&Math.abs(m.cy-o.cy)<SN_OV*(m.hy+o.hy))par[fnd(o.i)]=fnd(m.i);
      }
    }
  });
  var cls={},groups=[];
  P.forEach(function(m){var r=fnd(m.i);(cls[r]||(cls[r]=[])).push(m)});
  Object.keys(cls).forEach(function(r){
    var c=cls[r];
    if(c.length>=2&&c.length<=SN_MAX)groups.push(c);
    else if(c.length>SN_MAX)c.forEach(function(m){SNBIG.push(m)});   // un montón: no caben tantas burbujas, cada uno queda como una marca en su punto
  });
  if(!groups.length)return fls;
  /* los más cerca del centro de la vista primero: si hubiera demasiados, se quedan los que se ven */
  var vx=view.cx*k,vy=view.cy*k;
  groups.forEach(function(c){var x=0,y=0;c.forEach(function(m){x+=m.px;y+=m.py});c.d=Math.hypot(x/c.length-vx,y/c.length-vy)});
  groups.sort(function(a,b){return a.d-b.d});
  var sel=[],tot=0,inG={};
  groups.forEach(function(c){if(tot+c.length>SN_TOT)return;tot+=c.length;sel.push(c);c.forEach(function(m){inG[m.id]=1})});
  /* en una pantalla chica y de lejos saldrían tantas flechas que no se entendería nada: entonces cada uno queda como marca en su punto */
  var st=$("stage"),W=st?st.clientWidth:900,H=st?st.clientHeight:700,vis=0;
  sel.forEach(function(c){c.forEach(function(m){if(Math.abs(m.px-vx)<W/2&&Math.abs(m.py-vy)<H/2)vis++})});
  if(vis>Math.max(SN_MAX,W*H/22000)){groups.forEach(function(c){c.forEach(function(m){SNBIG.push(m)})});return fls}
  var hs=[];
  sel.forEach(function(c){c.forEach(function(m){hs.push(Math.max(m.hx,m.hy))})});
  hs.sort(function(a,b){return a-b});
  var R=clamp(hs[hs.length>>1]+2,9,SN_R);      // lo que ocupa el símbolo suelto (con ellos del mismo tamaño en todo zoom): más chico si los símbolos son chicos
  var av=snAvoid(k),ctx={bub:[],arr:[],pts:[],R:R,gi:0,walls:av.walls,txb:av.txb,wh:av.wh,obs:its.filter(function(m){return!inG[m.id]}).concat(flObs)},out=[];
  sel.forEach(function(c){c.forEach(function(m){ctx.pts.push(m);m.face=snFace(av.faces,m.s.x,m.s.y)})});
  sel.forEach(function(c){snPlace(c,ctx).forEach(function(m){out.push(m)})});
  return fls.concat(out.map(function(m){
    return{id:m.id,s:m.s,w:m.w,r:R,hs:Math.max(m.hx,m.hy),lx:m.res.lx,ly:m.res.ly,bx:m.s.x+m.res.lx/k,by:m.s.y+m.res.ly/k};
  }));
}

/* ---------- dibujo: todo en px de pantalla alrededor del punto exacto del símbolo ---------- */
/* el tallo de la flecha, de (x1,y1) a (x2,y2): recta con una Z suavizada (una S) a las 3/4 partes del tallo, la misma Z con filos (rayo) o toda recta */
function snLead(x1,y1,x2,y2,fm,hl){
  var dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux,pts=[],i,u,Wh,c,h,
      P=function(s,o){return[x1+ux*s+nx*o,y1+uy*s+ny*o]};
  hl=hl||9;
  if(fm==="l"||L<26)fm="l";
  if(fm==="l")pts=[[x1,y1],[x2,y2]];
  else{
    var hh=Math.min(hl,L*.4),Ls=L-hh;                        // lo que mide el tallo sin la punta
    Wh=Math.min(clamp(L*.2,7,13),(Ls-4)/2);                  // media onda: la Z mide entre 14 y 26 px de largo
    c=Math.min(Ls*.74,Ls-Wh);                                // va a las 3/4 partes del tallo y acaba donde empieza la punta
    if(fm==="r"){                                            // rayo: la misma Z, pero con filos
      h=Wh*.85;
      pts=[P(0,0),P(c-Wh,0),P(c-Wh*.38,h),P(c+Wh*.38,-h),P(c+Wh,0),P(L,0)];
    }else{                                                   // Z suavizada (una S): una sola onda que se funde con lo recto de los dos lados
      h=Wh;pts=[P(0,0)];
      for(i=0;i<=20;i++){u=-1+i/10;pts.push(P(c+Wh*u,h*Math.sin(Math.PI*u)*Math.pow(Math.cos(Math.PI*u/2),2)))}
      pts.push(P(L,0));
    }
  }
  var p=pts[pts.length-1],q=pts[pts.length-2],fx=p[0]-q[0],fy=p[1]-q[1],fl=Math.hypot(fx,fy)||1;
  return{fm:fm,pts:pts,fx:fx/fl,fy:fy/fl,L:L,hl:Math.min(hl,L*.4)};
}
function snLeadDraw(g,ld,w){
  var P=ld.pts,e=P[P.length-1];
  if(ld.fm==="r")el(g,"path",{d:"M"+P.map(function(p){return f1(p[0])+" "+f1(p[1])}).join("L"),fill:"none",stroke:SN_COL,"stroke-width":w,"stroke-linecap":"round","stroke-linejoin":"miter","stroke-miterlimit":3,"stroke-opacity":.93});
  else pen(g,P,SN_COL,w,.93);
  arHead(g,e[0],e[1],ld.fx,ld.fy,ld.hl,SN_COL,w);
}
function snDraw(){
  var u=(1/view.k).toFixed(5),fm=snF();
  SNBIG.forEach(function(m){symMark(el(SNG,"g",{transform:symXfMark(m.s.x,m.s.y),"data-snm":m.id}),m.s)});
  SNL.forEach(function(it){
    var s=it.s,id=s.id,R=it.r,sc=R/SN_R,g1=el(SNG,"g",{transform:"translate("+f1(s.x)+","+f1(s.y)+") scale("+u+")","data-sn":id});
    srand(hashStr("sn"+id));
    if(it.flush){                                                                      // pegado a la pared: su dibujo, derecho con la pared, sin flecha
      var gf=el(g1,"g",{transform:"translate("+f1(it.lx)+","+f1(it.ly)+") rotate("+f1(it.rot)+")","data-fl":1}),cf={},qf;
      for(qf in s)cf[qf]=s[qf];cf.x=0;cf.y=0;cf.rot=0;var rff={};rff[id]="";
      var lf=symKd(s)*view.k;                                                          // el mismo factor con que se dibuja el símbolo: su letra mide lo que la de los demás
      drawSym(el(gf,"g",{transform:"scale("+lf.toFixed(4)+")"}),cf,rff);
      var rtf=SNREFS[id];
      if(rtf){
        var fz=11.5*lf,gp=2+7*Math.min(1,lf),tx0=it.lx+it.nx*(it.fhy+gp),ty0=it.ly+it.ny*(it.fhy+gp);
        tx(g1,tx0,ty0+(it.ny>.3?.7*fz:(it.ny<-.3?-.09*fz:.35*fz)),rtf,{size:fz,fill:RED,anchor:it.nx>.5?"start":(it.nx<-.5?"end":"middle"),halo:Math.max(1,2.4*Math.min(1,lf+.3)),jit:.3});
      }
      return;
    }
    var L=Math.hypot(it.lx,it.ly)||1,ux=-it.lx/L,uy=-it.ly/L,dr=3.1*(.75+.25*sc),rs=Math.max(it.hs,4)+1.5;   // del símbolo hacia el punto
    var lw=SN_W*(.7+.3*sc);
    it.ld=snLead(it.lx+ux*rs,it.ly+uy*rs,-ux*(dr+2.6),-uy*(dr+2.6),fm,clamp(7+lw*3.4,9,30));
    snLeadDraw(g1,it.ld,lw);
    el(g1,"circle",{cx:0,cy:0,r:dr,fill:SN_COL,stroke:PAPER,"stroke-width":1.2});    // el punto exacto
    var gb=el(g1,"g",{transform:"translate("+f1(it.lx)+","+f1(it.ly)+")"});
    var c={},q;for(q in s)c[q]=s[q];c.x=0;c.y=0;c.rot=0;                              // el símbolo suelto, derecho y sin círculo, del tamaño que tiene en el plano
    var rf={};rf[id]="";
    drawSym(el(gb,"g",{transform:"scale("+(symKd(s)*view.k).toFixed(4)+")"}),c,rf);
    var rt=SNREFS[id];                                                                 // su número (T1, L3…), del lado de afuera
    if(rt){
      var ox=it.lx/L*(R+4),oy=it.ly/L*(R+4),lf2=symKd(s)*view.k,fz2=11.5*lf2;       // la letra mide lo que la de los símbolos que no salieron: el tamaño que elegiste
      tx(gb,ox,oy+(oy>3?.78*fz2:(oy<-3?-.17*fz2:.35*fz2)),rt,{size:fz2,fill:RED,anchor:ox>6?"start":(ox<-6?"end":"middle"),halo:Math.max(1,2.4*Math.min(1,lf2+.3)),jit:.3});
    }
  });
}
/* se arma (o se rearma) sobre la misma capa: en cada dibujo completo y cada vez que cambia el zoom */
function snBuild(refs){
  if(refs)SNREFS=refs;
  SNH.forEach(function(e){e.removeAttribute("display")});SNH=[];
  if(SNG)SNG.textContent="";
  SNL=[];SNMAP={};SNK=view.k;SNBIG=[];
  if(!SNG||!snOn())return;
  SNL=snLayout();
  SNL.forEach(function(it){
    SNMAP[it.id]=it;
    it.w.e.setAttribute("display","none");SNH.push(it.w.e);                         // el dibujo se queda en su burbuja; en su lugar queda el puntito
  });
  SNBIG.forEach(function(m){m.w.e.setAttribute("display","none");SNH.push(m.w.e)});   // el dibujo se esconde y en su punto queda la marca
  if(SNL.length||SNBIG.length)snDraw();
  if(SNL.some(function(it){return!it.flush}))snAviso()
}
function snHost(g,refs){SNG=el(g,"g",{id:"snal","pointer-events":"none"});snBuild(refs)}
function snSync(){if(view.k!==SNK&&SNG&&SNG.isConnected)snBuild(null)}
/* la primera vez que salen, un aviso que dice qué pasó y cómo apagarlas */
function snAviso(){
  var v=null;try{v=localStorage.getItem(SNKEY+"-aviso")}catch(_){}
  if(v)return;
  try{localStorage.setItem(SNKEY+"-aviso","1")}catch(_){}
  toast("Varios símbolos no caben aquí: salieron con una flecha a su punto exacto. Acércate y vuelven a su lugar.","Apagar",function(){snSet(false);render()});
}

/* ---------- tocar la burbuja es tocar el símbolo ---------- */
function snHit(p,any){
  if(!SNL.length)return null;
  var k=view.k,bd=1e9,best=null,i,it,d;
  for(i=0;i<SNL.length;i++){
    it=SNL[i];d=dist(p.x,p.y,it.bx,it.by);
    if(d<=(Math.max(it.r,13)+4)/k&&d<bd&&objOn("sym",it.s,any)){bd=d;best={kind:"sym",id:it.id}}
  }
  return best;
}
/* el símbolo elegido: también se marca su burbuja */
function snMark(o){
  var it=SNMAP[o.id];if(!it)return;
  var k=view.k;
  el(gOv,"circle",{cx:it.bx,cy:it.by,r:(it.r+5)/k,fill:SELC,"fill-opacity":.14,stroke:SELC,"stroke-width":2.2/k,"stroke-dasharray":(5/k)+" "+(4/k)});
}
