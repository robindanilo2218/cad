/* ================= ACOMODAR LOS MUEBLES: REGLAS, ESPACIO DE CADA UNO Y PASO PARA CAMINAR =================
   «Acomodar muebles» prueba lugares para cada pieza (contra las paredes, en las esquinas, al medio o junto a otra) con las reglas de
   cada cuarto (cabecera, sofá frente a la tele, triángulo de la cocina…), sin tapar puertas y dejando paso para caminar.
   «Revisión de espacios» mide lo que hay: choques, puertas y ventanas tapadas, lo que pide cada pieza y por dónde se puede pasar.
   Todo se calcula en metros desde la esquina de arriba a la izquierda del ambiente; no usa internet ni IA. */
var AC={ver:false,sol:null,i:0,id:null};
var AC_ORDEN=["fijo","carro","cama","noche","ducha","tina","sanitario","tv","sofa","centro","lateral","meson","refri","freg","estufa","barra","banco","isla",
  "comedor","silla","guarda","lavamanos","lavanderia","escritorio","sillaof","sillon","moto","otro","rincon","colgado","encima","techo","alfombra"];
function acPaso(){var p=S.par&&+S.par.paso;return p===60||p===75||p===90?p:medAct().paso}      // sin elegir, el del estándar (Compacta · Normal · Amplia)
/* los muebles que se acomodan y se revisan: las bajantes, subidas y demás piezas de agua van en la pared y no cuentan */
function acObjs(inf){return ambObjs(inf).filter(function(o){return!hidroEs(o.t)&&!(o.az>=.4&&/^Tarima/.test(o.n||""))})}      // la tarima sobre las gradas no está en el piso
function acRol(o){
  var t=o.t,n=(obName(o)+" "+t).toLowerCase();
  if(t==="gra"||t==="vano")return"fijo";
  if(typeof AMB_ENCIMA!=="undefined"&&AMB_ENCIMA[t])return"encima";
  if(MBC&&MBC[t]&&MBC[t].flat)return"alfombra";
  if(/^(cama|camaq|camak|camam|camas|litera|cuna)$/.test(t))return"cama";
  if(t==="mesanoc")return"noche";
  if(/^(tv|muetv|chimenea)$/.test(t))return"tv";
  if(/^(sofa|sofa2|sofaL|sofaU|chaise)$/.test(t))return"sofa";
  if(/^(sillon|mecedora|puff)$/.test(t))return"sillon";
  if(/^(mesacen|mesared)$/.test(t))return"centro";
  if(t==="mesalat")return"lateral";
  if(/^(mesa|mesacua|mesaredg|mesaov|mesajar)$/.test(t))return"comedor";
  if(t==="silla")return"silla";
  if(t==="banco")return"banco";
  if(t==="barra"||t==="mostrador")return"barra";
  if(/^(escr|escrL|tocador|costura|planchar)$/.test(t))return"escritorio";
  if(t==="sillaof")return"sillaof";
  if(/^(ref|ref2)$/.test(t))return"refri";
  if(/^(est|poyo)$/.test(t))return"estufa";
  if(/^(fre|lavaplat)$/.test(t))return"freg";
  if(/^(gab|cocL|cocU|esqcoc|alacena|cong)$/.test(t))return"meson";
  if(/^(isla|islaf)$/.test(t))return"isla";
  if(/^(inod|bide|urin)$/.test(t))return"sanitario";
  if(/^(lava|lava2|vanity)$/.test(t))return"lavamanos";
  if(/^(duch|duchesq)$/.test(t))return"ducha";
  if(/^(tina|tinaov|tinaesq)$/.test(t))return"tina";
  if(/^(lav|sec|torre|pila|pila2|tende)$/.test(t))return"lavanderia";
  if(/^(carro|pickup)$/.test(t))return"carro";
  if(/^(moto|bici)$/.test(t))return"moto";
  if(/^(ventecho)$/.test(t))return"techo";
  if(/^(planta|lamp|percha|garrafon|basurero|perrera|tinaco|ventpie|espejo|cajaf)$/.test(t))return"rincon";
  if(/^(arm|closetL|walkin|comoda|aparador|vitrina|librero|zapatera|archiv|piano|pecera|consola|banca|bancaj|jardinera)$/.test(t))return"guarda";
  if(t==="m-gabinete_fregadero")return"freg";
  if(t==="m-mesa_centro")return"centro";
  if(/^m-(mueble_tv|mueble_tv_puertas|panel_tv)$/.test(t))return"tv";
  if(alzObAz(o)>=1.2)return"colgado";
  /* lo hecho con despiece, por su nombre */
  if(/(^|[^a-z])cama|litera/.test(n))return"cama";
  if(/noche/.test(n))return"noche";
  if(/sof[aá]/.test(n))return"sofa";
  if(/escritorio/.test(n))return"escritorio";
  if(/closet|cl[oó]set|armario|ropero|c[oó]moda|librer|estante|aparador/.test(n))return"guarda";
  if(/gabinete|alacena|cocina/.test(n))return"meson";
  if(/lavaman|vanity/.test(n))return"lavamanos";
  return"otro";
}
/* la pieza en pedazos rectos (para las L y las U): [x0,y0,x1,y1] en partes del ancho y del fondo; y = 0 es atrás */
function acPartes(o){
  var d=MBC&&MBC[o.t],p=d&&d.pg?d.pg(o.w/S.ppm,o.h/S.ppm):null,r=[[0,0,1,1]];
  function e(a,b){return Math.abs(a-b)<.001}
  if(p&&p.length===6&&e(p[0][0],0)&&e(p[0][1],0)&&e(p[1][0],1)&&e(p[2][0],1)&&e(p[3][1],p[2][1])&&e(p[4][0],p[3][0])&&e(p[4][1],1))r=[[0,0,1,p[2][1]],[0,0,p[3][0],1]];
  else if(p&&p.length===8&&e(p[2][1],1)&&e(p[3][1],1)&&e(p[4][1],p[5][1]))r=[[0,0,1,p[4][1]],[0,0,p[6][0],1],[p[3][0],0,1,1]];
  if(o.fl)r=r.map(function(q){return[1-q[2],q[1],1-q[0],q[3]]});
  return r;
}
/* un rectángulo local (x a lo ancho, y de atrás hacia el frente, desde el centro) puesto en el cuarto */
function acGiro(x0,y0,x1,y1,x,y,rot){
  var a=rot*Math.PI/180,c=Math.round(Math.cos(a)*1e6)/1e6,s=Math.round(Math.sin(a)*1e6)/1e6,
      X=[x0*c-y0*s,x1*c-y0*s,x1*c-y1*s,x0*c-y1*s],Y=[x0*s+y0*c,x1*s+y0*c,x1*s+y1*c,x0*s+y1*c];
  return[x+Math.min.apply(null,X),y+Math.min.apply(null,Y),x+Math.max.apply(null,X),y+Math.max.apply(null,Y)];
}
function acRects(p,x,y,rot){return p.partes.map(function(q){return acGiro((q[0]-.5)*p.w,(q[1]-.5)*p.d,(q[2]-.5)*p.w,(q[3]-.5)*p.d,x,y,rot)})}
function acCaja(p,x,y,rot){return acGiro(-p.w/2,-p.d/2,p.w/2,p.d/2,x,y,rot)}
/* la franja de «e» metros a un lado de la pieza: i izquierda, d derecha, f frente, a atrás (según la pieza) */
function acLadoR(p,x,y,rot,l,e){
  var w=p.w/2,d=p.d/2;
  return l==="i"?acGiro(-w-e,-d,-w,d,x,y,rot):l==="d"?acGiro(w,-d,w+e,d,x,y,rot):l==="f"?acGiro(-w,d,w,d+e,x,y,rot):acGiro(-w,-d-e,w,-d,x,y,rot);
}
function acDir(rot,l){var a=rot*Math.PI/180,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));return l==="i"?[-c,-s]:l==="d"?[c,s]:l==="f"?[-s,c]:[s,-c]}
function acCruza(a,b,t){t=t==null?.015:t;return a[0]<b[2]-t&&b[0]<a[2]-t&&a[1]<b[3]-t&&b[1]<a[3]-t}
function acZs(a,b){return a.az<b.az+b.ht-.02&&b.az<a.az+a.ht-.02}   // ¿comparten alguna altura?
function acPieza(o,R){
  var ppm=S.ppm,rot=normRot(o.rot||0);
  return{o:o,t:o.t,n:obName(o),w:o.w/ppm,d:o.h/ppm,flat:ambPlana(o),az:alzObAz(o),ht:Math.max(.02,alzObH(o)),sp:alzSp(o),rol:acRol(o),
    partes:acPartes(o),x:(o.x-R.x0)/ppm,y:(o.y-R.y0)/ppm,rot:Math.round(rot/90)*90,fijo:o.lk?1:0};
}

/* ---------- el ambiente: paredes, puertas, ventanas, interruptores y paredes internas ---------- */
function acSala(inf){
  var ppm=S.ppm,bb=rmBB(inf.poly),half=cotaHalf(),R={inf:inf,x0:bb.x0,y0:bb.y0,W:(bb.x1-bb.x0)/ppm,H:(bb.y1-bb.y0)/ppm,caras:[],puertas:[],vent:[],sw:[],muros:[],zonas:[]};
  R.poly=inf.poly.map(function(q){return[(q[0]-bb.x0)/ppm,(q[1]-bb.y0)/ppm]});
  inf.faces.forEach(function(fc){
    var h=Math.abs(fc.y1-fc.y2)<2,v=Math.abs(fc.x1-fc.x2)<2;if(!h&&!v)return;
    var n=ambNormIn(inf,fc),c=h?((fc.y1+fc.y2)/2-bb.y0)/ppm:((fc.x1+fc.x2)/2-bb.x0)/ppm,
        a=h?(Math.min(fc.x1,fc.x2)-bb.x0)/ppm:(Math.min(fc.y1,fc.y2)-bb.y0)/ppm,b=h?(Math.max(fc.x1,fc.x2)-bb.x0)/ppm:(Math.max(fc.y1,fc.y2)-bb.y0)/ppm;
    if(b-a<.05)return;
    R.caras.push({h:h,c:c,a:a,b:b,n:[Math.round(n[0]),Math.round(n[1])],huecos:[]});
  });
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    var mx=(s.x1+s.x2)/2,my=(s.y1+s.y2)/2,h=Math.abs(s.uy)<.05,cara=null;
    R.caras.forEach(function(f){
      if(f.h!==h||cara)return;
      var c=h?R.y0+f.c*ppm:R.x0+f.c*ppm,p=h?(mx-R.x0)/ppm:(my-R.y0)/ppm;
      if(Math.abs((h?my:mx)-c)<=half*2+4&&p>f.a-.05&&p<f.b+.05)cara=f;
    });
    if(!cara)return;
    var a=h?(Math.min(s.x1,s.x2)-R.x0)/ppm:(Math.min(s.y1,s.y2)-R.y0)/ppm,b=a+s.len/ppm,o={cara:cara,a:a,b:b,w:b-a,v:v,puerta:winIsDoor(v),al:winAl(v),an:winKind(v)==="v"||winKind(v)==="f"?winAn(v):0};
    if(o.puerta){
      cara.huecos.push([a,b]);
      o.gira=false;
      if(winKind(v)==="d"){
        var lf=doorLeaf(v,s),px=lf.Hx+(lf.Ex-lf.Hx)*.7,py=lf.Hy+(lf.Ey-lf.Hy)*.7;
        if(rmIn(inf.poly,px,py)){o.gira=true;var hu=h?(lf.Hx-R.x0)/ppm:(lf.Hy-R.y0)/ppm;o.bis=Math.abs(hu-a)<Math.abs(hu-b)?a:b}
      }
      var prof=o.gira?o.w:.6,q=cara.h?[a,cara.n[1]>0?cara.c:cara.c-prof,b,cara.n[1]>0?cara.c+prof:cara.c]:[cara.n[0]>0?cara.c:cara.c-prof,a,cara.n[0]>0?cara.c+prof:cara.c,b],z={sq:q,p:o};
      if(o.gira){z.r=o.w;z.hx=cara.h?o.bis:cara.c;z.hy=cara.h?cara.c:o.bis}
      R.puertas.push(o);R.zonas.push(z);
    }else R.vent.push(o);
  });
  S.syms.forEach(function(s){if(s.t==="sw"&&rmIn(inf.poly,s.x,s.y))R.sw.push([(s.x-R.x0)/ppm,(s.y-R.y0)/ppm])});
  ambMurosInt(inf).forEach(function(m){var q=ambMuroRect(m.g);R.muros.push([(q.x0-R.x0)/ppm,(q.y0-R.y0)/ppm,(q.x1-R.x0)/ppm,(q.y1-R.y0)/ppm])});
  return R;
}
function acDentro(R,x,y){return rmIn(R.inf.poly,R.x0+x*S.ppm,R.y0+y*S.ppm)}
/* ¿la caja cabe entera dentro del cuarto? */
function acEnCuarto(R,r){
  var e=.012;
  if(r[0]<-e||r[1]<-e||r[2]>R.W+e||r[3]>R.H+e)return false;
  if(R.caras.length>4){
    if(!acDentro(R,r[0]+.02,r[1]+.02)||!acDentro(R,r[2]-.02,r[1]+.02)||!acDentro(R,r[2]-.02,r[3]-.02)||!acDentro(R,r[0]+.02,r[3]-.02)||!acDentro(R,(r[0]+r[2])/2,(r[1]+r[3])/2))return false;
    for(var i=0;i<R.caras.length;i++){
      var f=R.caras[i];
      if(f.h?(f.c>r[1]+e&&f.c<r[3]-e&&f.a<r[2]-e&&f.b>r[0]+e):(f.c>r[0]+e&&f.c<r[2]-e&&f.a<r[3]-e&&f.b>r[1]+e))return false;
    }
  }
  return true;
}
/* ¿toca el paso o el giro de una puerta? */
function acEnPuerta(R,r){return R.zonas.filter(function(z){return dbHits(z,r)})[0]||null}

/* ---------- por dónde se puede caminar (puntos cada 5 cm) ---------- */
var AC_G=.05;
function acRejilla(R,paso){
  var r=paso/200-.026,nx=Math.floor(R.W/AC_G+1e-6)+1,ny=Math.floor(R.H/AC_G+1e-6)+1,G={R:R,r:r,nx:nx,ny:ny,m:new Uint8Array(nx*ny)},i,j,x,y;
  var segs=[];
  R.caras.forEach(function(f){           // cada pared, menos donde hay puerta
    var ini=f.a;
    f.huecos.slice().sort(function(a,b){return a[0]-b[0]}).forEach(function(h){if(h[0]>ini+.01)segs.push({f:f,a:ini,b:h[0]});ini=Math.max(ini,h[1])});
    if(f.b>ini+.01)segs.push({f:f,a:ini,b:f.b});
  });
  if(R.caras.length>4)for(j=0;j<ny;j++)for(i=0;i<nx;i++)if(!acDentro(R,Math.min(R.W-.01,Math.max(.01,i*AC_G)),Math.min(R.H-.01,Math.max(.01,j*AC_G))))G.m[j*nx+i]=1;
  segs.forEach(function(s){
    var f=s.f;
    acTapa(G,f.h?[s.a,f.c,s.b,f.c]:[f.c,s.a,f.c,s.b]);
  });
  R.muros.forEach(function(q){acTapa(G,q)});
  return G;
}
/* tapa los puntos a menos de r de la caja */
function acTapa(G,q){
  var r=G.r,i0=Math.max(0,Math.ceil((q[0]-r)/AC_G)),i1=Math.min(G.nx-1,Math.floor((q[2]+r)/AC_G)),j0=Math.max(0,Math.ceil((q[1]-r)/AC_G)),j1=Math.min(G.ny-1,Math.floor((q[3]+r)/AC_G)),i,j,dx,dy;
  for(j=j0;j<=j1;j++){
    dy=Math.max(q[1]-j*AC_G,0,j*AC_G-q[3]);
    for(i=i0;i<=i1;i++){dx=Math.max(q[0]-i*AC_G,0,i*AC_G-q[2]);if(dx*dx+dy*dy<r*r)G.m[j*G.nx+i]=1}
  }
}
function acEstorba(p){return!p.flat&&p.az<1.7&&p.az+p.ht>.15&&p.rol!=="silla"&&p.rol!=="sillaof"}
function acNodos(G,q,fn){
  var i0=Math.max(0,Math.ceil(q[0]/AC_G-1e-6)),i1=Math.min(G.nx-1,Math.floor(q[2]/AC_G+1e-6)),j0=Math.max(0,Math.ceil(q[1]/AC_G-1e-6)),j1=Math.min(G.ny-1,Math.floor(q[3]/AC_G+1e-6)),i,j;
  for(j=j0;j<=j1;j++)for(i=i0;i<=i1;i++)fn(j*G.nx+i);
}
function acEntrada(G,d){         // los puntos justo al entrar por una puerta
  var f=d.cara,a=d.a+.05,b=d.b-.05,n=f.h?f.n[1]:f.n[0],u=f.c+n*G.r,v=f.c+n*(G.r+.3),lo=Math.min(u,v),hi=Math.max(u,v);
  return f.h?[a,lo,b,hi]:[lo,a,hi,b];
}
/* desde dónde se llega: desde la primera puerta (o, sin puertas, el hueco libre más grande) */
function acAlcance(G){
  var nx=G.nx,N=nx*G.ny,seen=new Uint8Array(N),Q=new Int32Array(N),m=G.m,R=G.R;
  function corre(starts){
    var h=0,t=0,i,k;
    starts.forEach(function(s){if(!m[s]&&!seen[s]){seen[s]=1;Q[t++]=s}});
    while(h<t){
      k=Q[h++];i=k%nx;
      if(i>0&&!m[k-1]&&!seen[k-1]){seen[k-1]=1;Q[t++]=k-1}
      if(i<nx-1&&!m[k+1]&&!seen[k+1]){seen[k+1]=1;Q[t++]=k+1}
      if(k>=nx&&!m[k-nx]&&!seen[k-nx]){seen[k-nx]=1;Q[t++]=k-nx}
      if(k+nx<N&&!m[k+nx]&&!seen[k+nx]){seen[k+nx]=1;Q[t++]=k+nx}
    }
    return t;
  }
  var ini=[];
  if(R.puertas.length){
    for(var d=0;d<R.puertas.length&&!ini.length;d++)acNodos(G,acEntrada(G,R.puertas[d]),function(k){if(!m[k])ini.push(k)});
    if(ini.length)corre(ini);
  }else{
    var best=0,bk=-1,vis=new Uint8Array(N),k;
    for(k=0;k<N;k++)if(!m[k]&&!vis[k]){seen.fill(0);var n=corre([k]);for(var z=0;z<n;z++)vis[Q[z]]=1;if(n>best){best=n;bk=k}}
    seen.fill(0);if(bk>=0)corre([bk]);
  }
  return seen;
}
/* quién pide que se le pueda llegar y por qué lados */
function acAcceso(p){
  if(p.flat||p.az>=1.2)return null;
  switch(p.rol){
    case"cama":return{l:["i","d"],min:p.w>1.2?2:1,prof:.9};
    case"comedor":return{l:["i","d","f","a"],min:2,prof:.9};
    case"sofa":case"sillon":return{l:["f","i","d"],min:1,prof:1.4};
    case"carro":return{l:["i","d"],min:1,prof:1};
    case"moto":case"isla":return{l:["f","a","i","d"],min:1,prof:1};
    case"refri":case"freg":case"estufa":case"meson":case"sanitario":case"lavamanos":case"ducha":case"tina":case"lavanderia":case"escritorio":case"guarda":return{l:["f"],min:1,prof:.9};
    default:return null;
  }
}
/* los lados de la pieza desde donde se llega caminando */
function acLlega(G,seen,p){
  var A=acAcceso(p),n=0;if(!A)return true;
  A.l.forEach(function(l){
    var ok=false;
    acNodos(G,acLadoR(p,p.x,p.y,p.rot,l,A.prof),function(k){if(seen[k])ok=true});
    if(ok)n++;
  });
  return n>=A.min;
}
function acPuertasUnidas(G,seen){
  return G.R.puertas.map(function(d){var ok=false;acNodos(G,acEntrada(G,d),function(k){if(seen[k])ok=true});return ok});
}

/* ---------- cuánto queda libre a un lado (hasta la pared u otra pieza) ---------- */
function acLibre(R,p,lista,l){
  var d=acDir(p.rot,l),box=acCaja(p,p.x,p.y,p.rot),hz=d[0]!==0,a=hz?box[1]:box[0],b=hz?box[3]:box[2],edge=hz?(d[0]>0?box[2]:box[0]):(d[1]>0?box[3]:box[1]),sg=hz?d[0]:d[1],best=9;
  function ver(q){
    var qa=hz?q[1]:q[0],qb=hz?q[3]:q[2];
    if(qa>b-.03||qb<a+.03)return;
    var near=sg>0?(hz?q[0]:q[1]):(hz?q[2]:q[3]),far=sg>0?(hz?q[2]:q[3]):(hz?q[0]:q[1]);
    if((far-edge)*sg<=.02)return;
    best=Math.min(best,Math.max(0,(near-edge)*sg));
  }
  R.caras.forEach(function(f){if(f.h!==hz)ver(f.h?[f.a,f.c,f.b,f.c]:[f.c,f.a,f.c,f.b])});
  R.muros.forEach(ver);
  lista.forEach(function(q){if(q!==p&&!q.flat&&acZs(p,q)&&!(p.rol==="noche"&&q.rol==="cama")&&!(p.rol==="cama"&&q.rol==="noche")&&q.rol!=="silla"&&q.rol!=="sillaof")acRects(q,q.x,q.y,q.rot).forEach(ver)});
  return best;
}
/* lo que le falta a la pieza para su espacio de uso: [[lado, hay, pide]…] */
function acFalta(R,p,lista){
  if(p.rol==="silla"||p.rol==="sillaof"||p.rol==="encima"||p.rol==="colgado"||p.rol==="alfombra"||p.rol==="noche"||p.rol==="rincon"||p.rol==="techo"||p.flat)return[];
  var need={},out=[];
  ["i","d","f"].forEach(function(l){need[l]=p.sp[l]||0});
  if(p.rol==="cama"){need.f=Math.max(need.f,.5);need.i=need.d=.6}
  if(p.rol==="comedor"){need.i=need.d=need.f=.75;need.a=.75}
  if(p.rol==="sofa"){need.f=p.partes.length>1?0:Math.min(need.f,.35)}
  Object.keys(need).forEach(function(l){
    if(need[l]<.05)return;
    var hay=acLibre(R,p,lista,l);
    if(hay<need[l]-.03)out.push([l,hay,need[l]]);
  });
  if(p.rol==="cama"){
    var lados=out.filter(function(q){return q[0]==="i"||q[0]==="d"});
    if(p.w<=1.2&&lados.length<2)out=out.filter(function(q){return q[0]!=="i"&&q[0]!=="d"});       // la sencilla puede ir contra una pared
  }
  return out;
}

/* ---------- revisión de lo que hay ---------- */
var AC_LADO={i:"a la izquierda",d:"a la derecha",f:"al frente",a:"atrás"};
function acCm(m){return obraCm(Math.round(m*100))}
/* ---------- consejos de orden: las reglas con que se acomoda, miradas sobre lo que hay (avisan aunque lo muevas a mano; no son errores) ---------- */
/* la pared a la que la pieza le da la espalda (a menos de 12 cm), o null */
function acPared(R,p){
  var b=acCaja(p,p.x,p.y,p.rot),d=acDir(p.rot,"a"),h=d[0]===0,sg=h?d[1]:d[0],lo=h?b[0]:b[1],hi=h?b[2]:b[3],edge=h?(sg<0?b[1]:b[3]):(sg<0?b[0]:b[2]);
  var caras=R.caras.filter(function(f){return f.h===h&&(h?f.n[1]:f.n[0])*sg<0}).concat(R.muros.map(function(q){
    return{muro:true,c:h?(sg<0?q[3]:q[1]):(sg<0?q[2]:q[0]),a:h?q[0]:q[1],b:h?q[2]:q[3]}}));
  return caras.filter(function(f){var g=(f.c-edge)*sg;return g>-.06&&g<.12&&Math.min(hi,f.b)-Math.max(lo,f.a)>(hi-lo)*.5})[0]||null;
}
function acVentanaEn(R,p,f){
  var b=acCaja(p,p.x,p.y,p.rot),a=f.h?b[0]:b[1],z=f.h?b[2]:b[3];
  return R.vent.some(function(v){return v.cara===f&&(p.rol==="freg"?v.an>=.75&&(a+z)/2>v.a-.1&&(a+z)/2<v.b+.1:Math.min(z,v.b)-Math.max(a,v.a)>.2)});   // el fregadero cuenta si queda de verdad bajo ella
}
function acFrentePuerta(R,p){var d=R.puertas[0];if(!d)return false;var c=d.cara.h?p.x:p.y;return c>d.a&&c<d.b}
function acHueco(a,b){return Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]))}
function acPunto(p){var f=acDir(p.rot,"f");return[p.x+f[0]*p.d/2,p.y+f[1]*p.d/2]}
function acTriangulo(a,b,c){var A=acPunto(a),B=acPunto(b),C=acPunto(c),d=function(x,y){return Math.hypot(x[0]-y[0],x[1]-y[1])};return d(A,B)+d(B,C)+d(C,A)}
function acChico(R){return Math.min(R.W,R.H)<2.2||R.W*R.H<6.5}
/* hasta dónde llega el asiento desde el centro (en un sofá en L o en U no es todo el fondo) */
function acAsiento(p){return(p.partes[0][3]-.5)*p.d}
function acConsejos(R,L,av){
  var out=[],pue=R.puertas[0],pp=pue?[pue.cara.h?(pue.a+pue.b)/2:pue.cara.c,pue.cara.h?pue.cara.c:(pue.a+pue.b)/2]:null;
  function add(t,p){out.push({t:t,id:p.o.id})}
  function de(re){return L.filter(function(q){return re.test(q.rol)})}
  function lejos(q){return Math.hypot(q.x-pp[0],q.y-pp[1])}
  function ventana(p){var f=acPared(R,p);return!!f&&!f.muro&&acVentanaEn(R,p,f)}
  function tapa(p){return av.some(function(a){return a.k==="ventana"&&a.id===p.o.id})}   // ya salió como problema
  function m1(v){return Math.round(v*10)/10}
  var camas=de(/^cama$/);
  camas.forEach(function(p){
    if(!acPared(R,p))add(p.n+": la cabecera no está contra una pared",p);
    else if(ventana(p)&&!tapa(p))add(p.n+": la cabecera queda bajo la ventana",p);
  });
  if(camas.length)de(/^noche$/).forEach(function(n){
    var cerca=camas.some(function(c){
      var f=acDir(c.rot,"f"),vx=n.x-c.x,vy=n.y-c.y,m=Math.max(n.w,n.d)/2;
      return Math.abs(vx*f[1]-vy*f[0])<c.w/2+m+.3&&vx*f[0]+vy*f[1]<-c.d/2+m+.45;
    });
    if(!cerca)add(n.n+": queda lejos de la cabecera",n);
  });
  var sanit=de(/^sanitario$/),lavm=de(/^lavamanos$/);
  if(pue){
    sanit.forEach(function(p){if(p.t==="inod"&&acFrentePuerta(R,p))add(p.n+": es lo primero que se ve desde la puerta",p)});
    var otros=sanit.concat(lavm);
    if(otros.length)de(/^(ducha|tina)$/).forEach(function(p){
      if(otros.every(function(q){return lejos(p)+.15<lejos(q)}))add(p.n+": mejor al fondo, no junto a la puerta",p);
    });
  }
  var refs=de(/^refri$/),ests=de(/^estufa$/),fres=de(/^freg$/);
  ests.forEach(function(p){
    if(refs.some(function(q){return acHueco(acCaja(p,p.x,p.y,p.rot),acCaja(q,q.x,q.y,q.rot))<.28}))add(p.n+": muy junto al refri; deja unos 30 cm entre los dos",p);
    if(ventana(p)&&!tapa(p))add(p.n+": mejor lejos de la ventana",p);
  });
  if(R.vent.some(function(v){return v.an>=.75}))fres.forEach(function(p){if(!ventana(p))add(p.n+": de preferencia bajo la ventana",p)});
  if(refs.length&&ests.length&&fres.length){
    var tri=acTriangulo(refs[0],fres[0],ests[0]);
    if(tri>8.05||(tri<3.95&&!acChico(R)))add("Triángulo refri, fregadero y estufa: "+m1(tri)+" m (conviene de 4 a 8 m)",ests[0]);
  }
  de(/^comedor$/).forEach(function(p){
    if(Math.max(R.W,R.H)/Math.min(R.W,R.H)<1.3||Math.max(p.w,p.d)/Math.min(p.w,p.d)<1.25)return;
    if(((p.w>=p.d)===(p.rot%180===0))!==(R.W>=R.H))add(p.n+": mejor con el lado largo a lo largo del cuarto",p);
  });
  var sofa=de(/^sofa$/).sort(function(a,b){return b.w-a.w})[0];
  if(sofa){
    var sf=acDir(sofa.rot,"f"),as=acAsiento(sofa);
    var ante=function(q){var vx=q.x-sofa.x,vy=q.y-sofa.y;return{ad:vx*sf[0]+vy*sf[1]-as,lat:Math.abs(vx*sf[1]-vy*sf[0])}};
    var teles=de(/^tv$/).filter(function(q){return q.t!=="chimenea"});
    if(teles.length){
      var tv=teles.filter(function(q){var v=ante(q),f=acDir(q.rot,"f");return f[0]*sf[0]+f[1]*sf[1]<-.5&&v.ad>q.d/2&&v.lat<(sofa.w+q.w)*.38})[0];
      if(!tv)add(sofa.n+": no queda frente a la tele",sofa);
      else{
        var dist=ante(tv).ad-tv.d/2;
        if(dist>3.5||(dist<1.95&&(sf[0]?R.W:R.H)-sofa.d-tv.d>=2))add("La tele queda a "+m1(dist)+" m del sofá (conviene de 2 a 3 m)",sofa);
      }
    }
    de(/^centro$/).slice(0,1).forEach(function(q){
      var v=ante(q),b=acCaja(q,q.x,q.y,q.rot),g=v.ad-(sf[0]?b[2]-b[0]:b[3]-b[1])/2;
      if(!(v.lat<sofa.w/2&&g>.27&&g<.53))add(q.n+": va frente al sofá, a 35 o 45 cm",q);
    });
  }
  return out;
}
function acRevisar(inf){
  var R=acSala(inf),L=acObjs(inf).map(function(o){return acPieza(o,R)}),av=[],paso=acPaso(),G=acRejilla(R,paso);
  function add(k,txt,id,id2){av.push({k:k,t:txt,id:id,id2:id2})}
  L.forEach(function(p,i){
    var rs=acRects(p,p.x,p.y,p.rot);
    if(!p.flat&&p.rol!=="encima"&&rs.some(function(r){return!acEnCuarto(R,[r[0]+.02,r[1]+.02,r[2]-.02,r[3]-.02])}))add("pared",p.n+" se mete en la pared",p.o.id);
    if(!p.flat&&p.az<1.9&&rs.some(function(r){return acEnPuerta(R,r)}))add("puerta",p.n+" estorba la puerta",p.o.id);
    if(!p.flat)R.vent.forEach(function(v){
      var f=v.cara,b=acCaja(p,p.x,p.y,p.rot),cerca=f.h?(f.n[1]>0?b[1]-f.c:f.c-b[3]):(f.n[0]>0?b[0]-f.c:f.c-b[2]),a=f.h?b[0]:b[1],z=f.h?b[2]:b[3];
      if(cerca<.08&&Math.min(z,v.b)-Math.max(a,v.a)>.1&&p.az+p.ht>v.an+.12&&p.az<v.an+v.al-.05&&p.rol!=="freg")add("ventana",p.n+" tapa la ventana",p.o.id);
    });
    if(!p.flat&&p.az<1.4&&p.az+p.ht>1.2)R.sw.forEach(function(s){if(rs.some(function(r){return s[0]>r[0]-.03&&s[0]<r[2]+.03&&s[1]>r[1]-.03&&s[1]<r[3]+.03}))add("sw",p.n+" tapa un interruptor",p.o.id)});
    for(var j=i+1;j<L.length;j++){
      var q=L[j];
      if(p.flat||q.flat||!acZs(p,q))continue;
      if((p.rol==="silla"||p.rol==="sillaof"||q.rol==="silla"||q.rol==="sillaof")&&/comedor|barra|escritorio/.test(p.rol+q.rol))continue;
      if(rs.some(function(r){return acRects(q,q.x,q.y,q.rot).some(function(s){return acCruza(r,s,.03)})}))add("choque",p.n+" se encima con "+q.n,p.o.id,q.o.id);
    }
  });
  L.forEach(function(p){acFalta(R,p,L).forEach(function(f){add("espacio",p.n+": quedan "+acCm(f[1])+" "+AC_LADO[f[0]]+" (conviene "+acCm(f[2])+")",p.o.id)})});
  L.forEach(function(p){if(acEstorba(p))acRects(p,p.x,p.y,p.rot).forEach(function(r){acTapa(G,r)})});
  var seen=acAlcance(G),un=acPuertasUnidas(G,seen);
  /* en un cuarto de gradas se camina por la escalera: que las puertas no se conecten por el piso no es un problema */
  var gradas=L.some(function(p){return p.o.t==="gra"&&p.w*p.d>R.W*R.H*.25});
  if(!gradas&&un.length>1&&un.some(function(v){return!v}))add("paso","No hay paso de "+acCm(paso/100)+" entre una puerta y otra");
  if(!gradas&&un.length===1&&!un[0])add("paso","La puerta no tiene paso libre de "+acCm(paso/100));
  if(!un.length||un.some(function(v){return v}))L.forEach(function(p){if(acEstorba(p)&&!acLlega(G,seen,p))add("paso","No hay paso de "+acCm(paso/100)+" para llegar a "+p.n,p.o.id)});
  return{R:R,L:L,G:G,seen:seen,av:av,cons:acConsejos(R,L,av),paso:paso};
}

/* ================= ACOMODAR ================= */
function acOpuesta(a,b){return a[0]===-b[0]&&a[1]===-b[1]}
function acRotCara(n){return Math.round(Math.atan2(-n[0],n[1])*2/Math.PI)*90}
/* candidatos contra cada pared, de espaldas a ella */
function acContraPared(R,p,paso){
  var out=[];paso=paso||.1;
  R.caras.forEach(function(f){
    var lo=f.a+p.w/2,hi=f.b-p.w/2,s,rot=acRotCara(f.n),L=[];
    if(hi<lo-.02)return;
    if(hi<lo)hi=lo=(f.a+f.b)/2;
    for(s=lo;s<hi-.02;s+=paso)L.push(s);
    L.push(hi,(f.a+f.b)/2);
    L.forEach(function(s){
      var c=f.c+(f.h?f.n[1]:f.n[0])*(p.d/2+.004);
      out.push({x:f.h?s:c,y:f.h?c:s,rot:rot,cara:f,s:s,fin:Math.min(s-p.w/2-f.a,f.b-s-p.w/2),cen:Math.abs(s-(f.a+f.b)/2)});
    });
  });
  return out;
}
function acAlMedio(R,p,paso){
  var out=[];paso=paso||.2;
  [0,90].forEach(function(rot){
    var w=rot?p.d:p.w,d=rot?p.w:p.d,x,y,X=[R.W/2],Y=[R.H/2];
    for(x=w/2;x<=R.W-w/2+.001;x+=paso)X.push(x);
    for(y=d/2;y<=R.H-d/2+.001;y+=paso)Y.push(y);
    X.forEach(function(x){Y.forEach(function(y){out.push({x:x,y:y,rot:rot,medio:true})})});
  });
  return out;
}
/* junto a una pieza ya puesta: (dx,dy) en su propio sentido y el giro que se le suma */
function acJunto(h,dx,dy,mas){
  var a=h.rot*Math.PI/180,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
  return{x:h.x+dx*c-dy*s,y:h.y+dx*s+dy*c,rot:normRot(h.rot+(mas||0)),host:h};
}
function acCands(R,p,puestas){
  var out=[],de=function(re){return puestas.filter(function(q){return re.test(q.rol)})},e=.02;
  switch(p.rol){
    case"noche":case"lateral":
      de(p.rol==="noche"?/^cama$/:/^(sofa|sillon|cama)$/).forEach(function(h){
        [-1,1].forEach(function(s){out.push(acJunto(h,s*(h.w/2+p.w/2+e),-h.d/2+p.d/2))});
      });
      return out.length?out:acContraPared(R,p);
    case"centro":
      de(/^sofa$/).forEach(function(h){[.4,.35,.5].forEach(function(g){var long=p.w>=p.d,y=acAsiento(h)+g+(long?p.d:p.w)/2;(h.partes.length>1?[0,h.w*.18,-h.w*.18]:[0]).forEach(function(x){out.push(acJunto(h,x,y,long?0:90))})})});
      return out.length?out:acAlMedio(R,p,.1);
    case"silla":
      de(/^(comedor|barra)$/).forEach(function(h){
        var n=Math.max(1,Math.floor((h.w+.05)/.55)),k,x,t=.18;
        for(k=0;k<n;k++){x=-h.w/2+(k+.5)*h.w/n;out.push(acJunto(h,x,h.d/2+p.d/2-t,180));if(h.rol==="comedor")out.push(acJunto(h,x,-h.d/2-p.d/2+t,0))}
        if(h.rol==="comedor")[-1,1].forEach(function(s){out.push(acJunto(h,s*(h.w/2+p.d/2-t),0,s*90))});
      });
      return out.length?out:acContraPared(R,p);
    case"banco":
      de(/^(barra|isla)$/).forEach(function(h){var k,n=Math.max(1,Math.floor(h.w/.55));for(k=0;k<n;k++)out.push(acJunto(h,-h.w/2+(k+.5)*h.w/n,h.d/2+p.d/2+.02,180))});
      return out.length?out:acContraPared(R,p);
    case"sillaof":
      de(/^escritorio$/).forEach(function(h){[0,-.2,.2].forEach(function(dx){out.push(acJunto(h,dx,h.d/2+p.d/2-.2,180))})});
      return out.length?out:acContraPared(R,p);
    case"encima":
      var lst=AMB_ENCIMA[p.t]||[];
      puestas.forEach(function(h){var i=lst.indexOf(h.t);if(i>=0){var c=acJunto(h,0,-h.d/2+p.d/2);c.pri=i;out.push(c);var g=acJunto(h,h.w/2-p.w/2-.05,-h.d/2+p.d/2);g.pri=i+.5;out.push(g)}});
      return out.length?out:acContraPared(R,p);
    case"techo":return[{x:R.W/2,y:R.H/2,rot:0}];
    case"alfombra":
      de(/^(sofa|comedor|cama)$/).forEach(function(h){
        var long=p.w>=p.d,mas=long?0:90,dy=h.rol==="comedor"?0:h.rol==="cama"?h.d/4:h.d/2+.45;
        out.push(acJunto(h,0,dy,mas));
      });
      out.push({x:R.W/2,y:R.H/2,rot:(R.W>=R.H)===(p.w>=p.d)?0:90});
      return out;
    case"sofa":
      de(/^tv$/).forEach(function(tv){
        [1.6,1.9,2.2,2.5,2.8,3.1,3.5].forEach(function(dist){[0,-.2,.2,-.4,.4].forEach(function(dx){out.push(acJunto(tv,dx,tv.d/2+dist+p.d/2,180))})});
      });
      return out.concat(acContraPared(R,p));
    case"sillon":
      de(/^sofa$/).forEach(function(h){[-1,1].forEach(function(q){[.55,.8,1.05].forEach(function(g){out.push(acJunto(h,q*(h.w/2+p.d/2-.05),h.d/2+g+p.w/2-.2,q*90))})})});
      return out.concat(acContraPared(R,p));
    case"comedor":case"isla":case"carro":return acAlMedio(R,p,.1).concat(p.rol==="comedor"?acContraPared(R,p,.2):[]);
    case"rincon":return acContraPared(R,p,.1);
    default:return acContraPared(R,p);
  }
}
/* ¿puede ir ahí? (dentro, sin chocar y sin estorbar una puerta) */
function acCabe(R,p,c,puestas){
  var rs=acRects(p,c.x,c.y,c.rot),i,j,k,q,qs,holg=p.rol==="silla"||p.rol==="sillaof";
  if(p.flat)return rs.every(function(r){return acEnCuarto(R,r)});
  for(i=0;i<rs.length;i++){
    if(!acEnCuarto(R,rs[i]))return false;
    if(p.az<1.9&&acEnPuerta(R,rs[i]))return false;
    for(k=0;k<R.muros.length;k++)if(acCruza(rs[i],R.muros[k]))return false;
  }
  for(j=0;j<puestas.length;j++){
    q=puestas[j];
    if(q.flat||!acZs(p,q))continue;
    if(holg&&/^(comedor|barra|escritorio)$/.test(q.rol))continue;                 // la silla va metida bajo la mesa
    qs=acRects(q,q.x,q.y,q.rot);
    for(i=0;i<rs.length;i++)for(k=0;k<qs.length;k++)if(acCruza(rs[i],qs[k]))return false;
  }
  return true;
}
/* cuanto menos, mejor */
function acNota(R,p,c,puestas){
  var s=0,caja=acCaja(p,c.x,c.y,c.rot),f=c.cara,alto=p.az+p.ht,
      yo={o:p.o,t:p.t,w:p.w,d:p.d,flat:p.flat,az:p.az,ht:p.ht,sp:p.sp,rol:p.rol,partes:p.partes,x:c.x,y:c.y,rot:c.rot},
      de=function(re){return puestas.filter(function(q){return re.test(q.rol)})},
      dist=function(a,b){return Math.hypot(a.x-b.x,a.y-b.y)},puerta=R.puertas[0],pp=puerta?{x:puerta.cara.h?(puerta.a+puerta.b)/2:puerta.cara.c,y:puerta.cara.h?puerta.cara.c:(puerta.a+puerta.b)/2}:null;
  /* su espacio de uso y no quitarle el suyo a las demás */
  acFalta(R,yo,puestas).forEach(function(q){s+=(q[2]-q[1])*(p.rol==="comedor"?3:7)+.2});
  puestas.forEach(function(q){
    if(!acAcceso(q)||q.flat)return;
    ["f","i","d"].forEach(function(l){
      var n=q.rol==="cama"?(l==="f"?.5:.6):(q.sp[l]||0);
      if(n>.05&&!(q.rol==="cama"&&q.w<=1.2&&l!=="f")&&!/^(silla|sillaof|noche|centro|lateral|banco)$/.test(p.rol)&&acZs(p,q)&&!p.flat){
        var z=acLadoR(q,q.x,q.y,q.rot,l,n-.01);if(acRects(yo,c.x,c.y,c.rot).some(function(r){return acCruza(r,z)}))s+=1.6;
      }
    });
  });
  /* ventanas, interruptores y la pared de la puerta */
  R.vent.forEach(function(v){
    var g=v.cara,cerca=g.h?(g.n[1]>0?caja[1]-g.c:g.c-caja[3]):(g.n[0]>0?caja[0]-g.c:g.c-caja[2]),a=g.h?caja[0]:caja[1],b=g.h?caja[2]:caja[3];
    if(cerca<.08&&Math.min(b,v.b)-Math.max(a,v.a)>.1){
      if(p.rol==="freg"&&v.an>=.75)s-=(a+b)/2>v.a-.1&&(a+b)/2<v.b+.1?2.2-Math.abs(a+b-v.a-v.b)*.2:.6;
      else if(p.rol==="escritorio")s-=.8;
      else if(alto>v.an+.12)s+=p.rol==="cama"?1.2:3;
      if(p.rol==="estufa")s+=3;
    }
  });
  if(!p.flat&&alto>1.2)R.sw.forEach(function(w){if(w[0]>caja[0]-.05&&w[0]<caja[2]+.05&&w[1]>caja[1]-.05&&w[1]<caja[3]+.05)s+=2.5});
  if(f&&R.puertas.some(function(d){return d.cara===f}))s+=p.rol==="cama"?1.6:p.rol==="tv"||p.rol==="sofa"?.7:.3;
  switch(p.rol){
    case"cama":
      if(!f)s+=8;else{s+=c.cen*(p.w>1.2?1:-.1)+(p.w<=1.2?Math.max(0,c.fin)*.6:0);if(puerta&&acOpuesta(f.n,puerta.cara.n))s-=.8;
        if(R.vent.some(function(v){return v.cara===f&&Math.min(c.s+p.w/2,v.b)-Math.max(c.s-p.w/2,v.a)>.2}))s+=.9}        // la cabecera, mejor sin ventana atrás
      break;
    case"tv":
      if(f){var largo=f.b-f.a,fondo=f.h?R.H:R.W;s+=c.cen*.8-largo*.2;if(fondo<2.2)s+=1;de(/^sofa$/).forEach(function(so){s+=Math.abs(dist(yo,so)-2.6)*.4})}
      break;
    case"sofa":
      var tv=de(/^tv$/)[0];
      if(tv){
        var dt=acDir(c.rot,"f"),vx=tv.x-c.x,vy=tv.y-c.y,ad=vx*dt[0]+vy*dt[1],lat=Math.abs(vx*dt[1]-vy*dt[0]);
        if(ad<1||!acOpuesta(dt,acDir(tv.rot,"f")))s+=6;
        s+=lat*1.2+Math.abs(ad-p.d/2-tv.d/2-2.4)*.45+(f?0:.5);
      }else s+=f?c.cen*.6:4;
      break;
    case"comedor":case"isla":
      if(c.medio){s+=Math.hypot(c.x-R.W/2,c.y-R.H/2)*.7;if((R.W>=R.H)!==((c.rot?p.d:p.w)>=(c.rot?p.w:p.d)))s+=.3;
        de(/^sofa$/).forEach(function(so){s+=Math.max(0,2.2-dist(yo,so))*.8})}
      else s+=2.5+c.cen*.2;
      break;
    case"carro":s+=Math.abs(c.x-R.W/2)+Math.abs(c.y-R.H/2)*.5+(((c.rot?p.d:p.w)>=(c.rot?p.w:p.d))===(R.W>=R.H)?0:1);break;
    case"noche":case"lateral":case"centro":case"silla":case"banco":case"sillaof":
      if(!c.host)s+=3;else if(p.rol==="silla"||p.rol==="banco"){puestas.forEach(function(q){if(q.rol===p.rol)s-=Math.min(.3,dist(q,yo)*.1)})}
      break;
    case"encima":s+=c.pri!=null?c.pri*.1:3;break;
    case"sillon":
      if(c.host)s-=.4;else{s+=f?Math.max(0,c.fin)*.3:0;de(/^sofa$/).forEach(function(q){s+=Math.min(2,Math.max(0,dist(yo,q)-2))*.5})}
      break;
    case"alfombra":s+=c.host?0:.5;break;
    case"refri":
      if(f){s+=Math.max(0,c.fin)*.8}
      if(pp)s+=dist(yo,pp)*.12;
      de(/^estufa$/).forEach(function(q){if(dist(yo,q)<(p.w+q.w)/2+.25)s+=2.5});
      break;
    case"freg":case"estufa":case"meson":
      if(f){s+=Math.max(0,c.fin)*(p.rol==="meson"?.7:.15)}
      if(p.rol==="meson"&&R.hayFreg&&f&&acVentanaEn(R,yo,f))s+=2.5;
      de(/^(refri|freg|estufa|meson)$/).forEach(function(q){
        var d=dist(yo,q),g=d-(p.w+q.w)/2;
        if(p.rol==="meson"){if(g<.08)s-=.4;else s+=Math.min(2,g)*.3}
        else if(p.rol==="estufa"){if(q.rol==="refri"&&g<.3)s+=2.5;if(q.rol==="freg"){s+=Math.abs(d-1.5)*.5;if(g<.3)s+=1.2}}
        else if(p.rol==="freg"&&q.rol==="refri"){s+=Math.abs(d-1.7)*.35}
        if(f&&q.rot===c.rot)s-=.15;                                              // en la misma línea de trabajo
      });
      if(p.rol==="estufa"){var rr=de(/^refri$/)[0],ff=de(/^freg$/)[0];if(rr&&ff){var tri=acTriangulo(rr,ff,yo);s+=Math.max(0,tri-8)+(acChico(R)?0:Math.max(0,4-tri))}}
      break;
    case"ducha":case"tina":
      if(f)s+=Math.max(0,c.fin)*2.5;if(pp)s-=dist(yo,pp)*.6;break;
    case"sanitario":
      if(pp){var pasillo=acLadoR(yo,c.x,c.y,c.rot,"f",6);R.zonas.forEach(function(z){if(acCruza(pasillo,z.sq))s+=1.2});s-=Math.min(2,dist(yo,pp))*.15}
      if(p.t==="inod"&&acFrentePuerta(R,yo))s+=1.2;
      break;
    case"lavamanos":if(pp)s+=dist(yo,pp)*.4;if(f)s+=c.cen*.15;break;
    case"lavanderia":if(f)s+=Math.max(0,c.fin)*.3;de(/^lavanderia$/).forEach(function(q){s+=Math.min(3,Math.max(0,dist(yo,q)-(p.w+q.w)/2))*.6;if(f&&q.rot===c.rot)s-=.2});break;
    case"rincon":s+=f?Math.max(0,c.fin)*3:3;break;
    case"colgado":if(f)s+=c.cen*.3;de(/^(cama|sofa)$/).forEach(function(q){if(dist(yo,q)<1.2)s+=1.5});break;
    default:if(f)s+=Math.max(0,c.fin)*.4+(f.b-f.a<1.5?.2:0);
  }
  return s;
}
function acRand(seed){var a=seed*7919+17;return function(){a=(a*16807)%2147483647;return(a%10000)/10000}}
/* una manera de acomodar todo: semilla 0 = la mejor sin azar */
function acUna(R,piezas,semilla,paso){
  var rnd=acRand(semilla+1),puestas=[],total=0,sinlugar=[],G=acRejilla(R,paso);
  R.hayFreg=piezas.some(function(p){return p.rol==="freg"});
  var orden=piezas.slice().sort(function(a,b){return(b.fijo||0)-(a.fijo||0)||AC_ORDEN.indexOf(a.rol)-AC_ORDEN.indexOf(b.rol)||b.w*b.d-a.w*a.d});   // lo bloqueado va primero: lo demás se acomoda alrededor
  var ancla=orden.filter(function(p){return/^(carro|cama|ducha|tina|tv|sofa|meson|refri|freg|comedor|escritorio|guarda)$/.test(p.rol)})[0];
  orden.forEach(function(p){
    if(p.rol==="fijo"||p.fijo){puestas.push(p);if(acEstorba(p))acRects(p,p.x,p.y,p.rot).forEach(function(r){acTapa(G,r)});return}
    var C=[];
    acCands(R,p,puestas).forEach(function(c){
      if(!acCabe(R,p,c,puestas))return;
      var n=acNota(R,p,c,puestas)+(semilla?rnd()*(/^(cama|tv|sofa|comedor|refri|freg|guarda)$/.test(p.rol)?1.3:.4):0);
      C.push({c:c,n:n});
    });
    C.sort(function(a,b){return a.n-b.n});
    if(p===ancla&&semilla>1&&C.length){
      var grupos={},lista=[];
      C.forEach(function(x){var k=x.c.rot+":"+Math.round(x.c.x/.8)+","+Math.round(x.c.y/.8);if(!grupos[k]){grupos[k]=1;lista.push(x)}});
      var g=lista[(semilla-1)%lista.length];C=[g].concat(C.filter(function(x){return x!==g}));
    }
    var elegido=null,q,i,tope=Math.min(C.length,60);
    for(i=0;i<tope;i++){
      q=acPuesta(p,C[i].c);
      if(!acEstorba(q)){elegido=C[i];break}
      var m=G.m.slice();acRects(q,q.x,q.y,q.rot).forEach(function(r){acTapa(G,r)});
      var seen=acAlcance(G),bien=acPuertasUnidas(G,seen).every(function(v){return v})&&puestas.concat([q]).every(function(z){return!acEstorba(z)||acLlega(G,seen,z)});
      G.m=m;
      if(bien){elegido=C[i];break}
    }
    var forzado=false;
    if(!elegido&&C.length){elegido=C[0];forzado=true}
    if(!elegido){sinlugar.push(p);q=acPuesta(p,p)}
    else{q=acPuesta(p,elegido.c);total+=elegido.n+(forzado?12:0)}
    puestas.push(q);
    if(acEstorba(q))acRects(q,q.x,q.y,q.rot).forEach(function(r){acTapa(G,r)});
  });
  total+=sinlugar.length*25;
  return{puestas:puestas,total:total,sin:sinlugar.map(function(p){return p.n})};
}
function acPuesta(p,c){var q={},k;for(k in p)q[k]=p[k];q.x=c.x;q.y=c.y;q.rot=c.rot;return q}
/* varias maneras distintas, de la mejor a la que sigue */
function acSoluciones(inf){
  var R=acSala(inf),P=acObjs(inf).map(function(o){return acPieza(o,R)}),paso=acPaso(),out=[],vistas={},t0=Date.now(),s;
  for(s=0;s<24&&(s<2||Date.now()-t0<2500);s++){
    var sol=acUna(R,P,s,paso),firma=sol.puestas.filter(function(q){return!/^(silla|encima|alfombra|rincon|banco)$/.test(q.rol)}).map(function(q){return q.o.id+":"+Math.round(q.x*4)+","+Math.round(q.y*4)+","+q.rot}).sort().join("|");
    if(!vistas[firma]){vistas[firma]=1;out.push(sol)}
  }
  out.sort(function(a,b){return a.total-b.total});
  var best=out[0];
  return{R:R,L:out.filter(function(q){return q.total<=best.total+14}).slice(0,4)};
}
function acAplicar(inf,A,i){
  var sol=A.L[i],ppm=S.ppm,porId={};
  (S.objs||[]).forEach(function(o){porId[o.id]=o});
  sol.puestas.forEach(function(q){
    var o=porId[q.o.id];if(!o||q.rol==="fijo"||q.fijo)return;
    o.x=r1(A.R.x0+q.x*ppm);o.y=r1(A.R.y0+q.y*ppm);
    var rot=normRot(q.rot);if(rot)o.rot=rot;else delete o.rot;
  });
  commit();render();
}
function acAcomodar(inf,paint){
  var L=acObjs(inf);
  if(!L.length){toast("Primero agrega los muebles; luego los acomodo");ambAddSheet(inf,paint);return}
  var A=acSoluciones(inf);
  AC.sol=A;AC.i=0;AC.id=inf.r.id;AMBM.sel=null;
  acAplicar(inf,A,0);
  AC.sig=acFirmaDe(inf);
  paint();
  var sin=A.L[0].sin;
  toast(sin.length?"Acomodado, pero no hay lugar para: "+sin.join(", "):"Acomodado"+(A.L.length>1?" · hay "+A.L.length+" formas":""),"Deshacer",function(){undo();AC.sol=null;render();if(AMB.paint)AMB.paint()});
}
function acFirmaDe(inf){return acObjs(inf).map(function(o){return o.id+":"+Math.round(o.x)+","+Math.round(o.y)+","+(o.rot||0)}).sort().join("|")}
function acOtra(inf,paint){
  if(!AC.sol||AC.id!==inf.r.id||AC.sol.L.length<2)return;
  AC.i=(AC.i+1)%AC.sol.L.length;
  acAplicar(inf,AC.sol,AC.i);AC.sig=acFirmaDe(inf);AMBM.sel=null;paint();
}

/* ---------- guía corta por tipo de cuarto ---------- */
function acGuia(inf){
  var n=mpNorm(inf.r.n||""),hay=acObjs(inf).map(acRol),es=function(r){return hay.indexOf(r)>=0};
  if(es("cama")||/dorm|habita|recamara|alcoba|cuarto$/.test(n))return["Cabecera contra una pared, de preferencia frente a la puerta y sin ventana detrás","60 cm libres a cada lado y al pie (la cama sencilla puede ir contra la pared)","Closet en una pared lateral, con 60 a 90 cm para abrirlo","Mesas de noche junto a la cabecera"];
  if(es("sanitario")||es("ducha")||/bano|sanitario|wc|aseo/.test(n))return["Inodoro: 38 cm del centro a cada lado y 53 a 60 cm libres al frente; que no sea lo primero que se ve","Ducha o tina al fondo, lejos de la puerta","Lavamanos cerca de la puerta, con 60 cm al frente"];
  if(es("estufa")||es("refri")||es("freg")||/cocina/.test(n))return["Triángulo de trabajo refri, fregadero y estufa: entre 4 y 8 m en total","Fregadero de preferencia bajo la ventana","La estufa lejos del refri y de la ventana, con mesón a los lados","90 a 120 cm libres frente a los gabinetes"];
  if(es("comedor")||/comedor/.test(n))return["75 a 90 cm libres alrededor de la mesa para sacar las sillas","La mesa al centro de su área, con el lado largo a lo largo del cuarto"];
  if(es("sofa")||es("tv")||/sala/.test(n))return["Sofá frente a la tele, a 2 o 3 m","Mesa de centro a 35 o 45 cm del sofá","Paso de 60 a 90 cm que no corte entre el sofá y la tele"];
  return["Deja "+acCm(acPaso()/100)+" de paso como mínimo (medidas "+medAct().n+"; 90 si usan silla de ruedas)","Lo alto, lejos de las ventanas y sin tapar interruptores","Ningún mueble en el giro de las puertas"];
}

/* ---------- en la pestaña «Planta» ---------- */
function acPintaPaso(sv,V){
  var g=el(sv,"g",{"pointer-events":"none"}),G=V.G,R=V.R,ppm=S.ppm,i,j,ini,d="",c=AC_G*ppm,r=G.r;
  /* el piso que pisa quien camina: cada punto alcanzable, ensanchado al ancho del paso */
  var cub=new Uint8Array(G.nx*G.ny),k;
  for(k=0;k<V.seen.length;k++)if(V.seen[k]){
    var x=(k%G.nx)*AC_G,y=Math.floor(k/G.nx)*AC_G;
    acNodos(G,[x-r,y-r,x+r,y+r],function(m){var dx=(m%G.nx)*AC_G-x,dy=Math.floor(m/G.nx)*AC_G-y;if(dx*dx+dy*dy<=r*r)cub[m]=1});
  }
  for(j=0;j<G.ny;j++){
    ini=-1;
    for(i=0;i<=G.nx;i++){
      var on=i<G.nx&&cub[j*G.nx+i];
      if(on&&ini<0)ini=i;
      else if(!on&&ini>=0){d+="M"+f1(R.x0+ini*c-c/2)+" "+f1(R.y0+j*c-c/2)+"h"+f1((i-ini)*c)+"v"+f1(c)+"h"+f1(-(i-ini)*c)+"Z";ini=-1}
    }
  }
  if(d)el(g,"path",{d:d,fill:"#1b7a33","fill-opacity":.17,stroke:"none"});
}
function acPinta(inf,sv,c,paint){
  var V=acRevisar(inf),mal={},ppm=S.ppm;
  if(AC.sol&&(AC.id!==inf.r.id||AC.sig!==acFirmaDe(inf)))AC.sol=null;
  if(AC.ver){
    var capa=el(null,"g",{});acPintaPaso(capa,V);
    var antes=sv.querySelector("[data-obj]");
    sv.insertBefore(capa,antes?antes.parentNode:null);
  }
  V.av.forEach(function(a){if(a.id)mal[a.id]=1;if(a.id2)mal[a.id2]=1});
  if(V.av.length)V.L.forEach(function(p){
    if(mal[p.o.id])el(sv,"polygon",{points:ambPts(p.o).map(function(q){return f1(q[0])+","+f1(q[1])}).join(" "),fill:"none",stroke:RED,"stroke-width":2.5,"stroke-dasharray":"7 5","pointer-events":"none"});
  });
  var n=V.L.length,row=h("div",{class:"sdrow acrow"},[
    mkBtn("Acomodar muebles","mini on",function(){acAcomodar(inf,paint)},"Poner los muebles en orden: contra sus paredes, sin estorbar puertas y con paso para caminar"),
    AC.sol&&AC.sol.L.length>1?mkBtn("Otra forma ("+(AC.i+1)+"/"+AC.sol.L.length+")","mini",function(){acOtra(inf,paint)},"Ver otra manera de acomodarlos"):null,
    mkTog("Ver paso",AC.ver,function(){AC.ver=!AC.ver;paint()},"Pintar en verde por dónde se puede caminar","mini")
  ]);
  c.appendChild(row);
  if(!n)return;
  var box=h("div",{class:"acrev"+(V.av.length?" mal":" bien")});
  box.appendChild(h("b",{text:V.av.length?V.av.length+(V.av.length===1?" cosa por revisar":" cosas por revisar"):"Espacios bien: se camina con "+acCm(V.paso/100)+" de paso"}));
  V.av.slice(0,8).forEach(function(a){
    var b=h("button",{type:"button",class:"aclin",text:a.t});
    b.addEventListener("click",function(){if(a.id){AMBM.sel=a.id;paint()}else{AC.ver=true;paint()}});
    box.appendChild(b);
  });
  if(V.av.length>8)box.appendChild(h("small",{text:"y "+(V.av.length-8)+" más"}));
  if(V.cons.length){
    box.appendChild(h("b",{class:"accons-t",text:"Para ordenarlo mejor"}));
    V.cons.slice(0,6).forEach(function(a){
      var b=h("button",{type:"button",class:"aclin accons",text:a.t});
      b.addEventListener("click",function(){AMBM.sel=a.id;paint()});
      box.appendChild(b);
    });
    if(V.cons.length>6)box.appendChild(h("small",{text:"y "+(V.cons.length-6)+" más"}));
  }
  box.appendChild(mkSeg("Paso para caminar",[[60,obraCm(60)],[75,obraCm(75)],[90,obraCm(90)]],V.paso,function(v){if(!S.par)S.par={};if(v===medAct().paso)delete S.par.paso;else S.par.paso=v;commit();paint()},"obraseg"));
  box.appendChild(h("div",{class:"sdrow"},[mkBtn("Medidas: "+medAct().n+" · ver guía","mini acmed",medAbrir,"Compacta, Normal o Amplia, y qué mide cada ambiente")]));
  var det=h("details",{class:"acguia"},[h("summary",{text:"Cómo va organizado este cuarto"})]),ul=h("ul",{});
  acGuia(inf).forEach(function(t){ul.appendChild(h("li",{text:t}))});
  det.appendChild(ul);box.appendChild(det);
  c.appendChild(box);
}
