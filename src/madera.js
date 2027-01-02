/* ================= PAREDES DE MADERA =================
   Frame como en las casas de Estados Unidos y Canadá: solera abajo, doble solera arriba, parales cada 16" (o 24"), y en puertas
   y ventanas el paral completo (king), el de apoyo (jack), el cabezal según el ancho, el antepecho y los recortes.
   S.par.mad = {s: 24 (parales cada 61 cm; sin él, 40.6), d: 6 (madera 2×6; sin él, 2×4), no: 1 (no sumar a la Lista)}
   w.mx = 1 exterior, 2 interior de carga, 0 interior liviana (sin él, se adivina por los cuartos de cada lado) */
var MAD_T=.0381,MAD_H={4:.089,6:.14,8:.184,10:.235,12:.286},MAD_STOCK=[8,10,12,14,16],MAD_SEL=null,MAD_SHEET=1.22*2.44;

function madOpc(){var m=(S.par&&S.par.mad)||{};return{s24:m.s===24,s:m.s===24?.6096:.4064,d:m.d===6?6:4,lista:m.no!==1}}
function madPon(k,v){
  S.par.mad=S.par.mad||{};
  if(v==null)delete S.par.mad[k];else S.par.mad[k]=v;
  if(!Object.keys(S.par.mad).length)delete S.par.mad;
  commit();
}
function madParedes(){return S.walls.filter(function(w){return obraMat(w)==="madera"&&wallGeom(w)})}
function madSec(n){return"2×"+n}
/* cabezal según el ancho libre (m): tablas del código residencial (IRC) para casas de unos 8 m de ancho; 0 = necesita viga calculada */
function madCabSec(W,piso){
  var T=piso?[[.76,4],[1.12,6],[1.45,8],[1.75,10],[2.05,12]]:[[.95,4],[1.37,6],[1.75,8],[2.13,10],[2.45,12]],i;
  for(i=0;i<T.length;i++)if(W<=T[i][0]+.005)return T[i][1];
  return 0;
}
/* ¿a algún lado de la pared no hay un cuarto techado? entonces da afuera */
function madAfuera(w){
  var g=wallGeom(w),d=cotaHalf()+.3*S.ppm,mx=(g.A.x+g.B.x)/2,my=(g.A.y+g.B.y)/2,a=false,b=false;
  rmInfos().forEach(function(i){
    if(!i.ok||i.dup||i.r.ex)return;
    if(rmIn(i.poly,mx+g.nx*d,my+g.ny*d))a=true;
    if(rmIn(i.poly,mx-g.nx*d,my-g.ny*d))b=true;
  });
  return!(a&&b);
}
function madTipo(w,piso){
  if(w.mx===1)return"ext";if(w.mx===2)return"car";if(w.mx===0)return"liv";
  return madAfuera(w)?"ext":piso?"car":"liv";
}
/* los niveles con su lugar: suelo = va sobre la losa de la tierra; piso = tiene otro nivel encima */
function madNiveles(){
  var L=grPisos(),g=0;while(g<L.length-1&&CASA_SOT.test(L[g].n||""))g++;
  return L.map(function(v,k){return{i:v.i,n:v.n,act:v.act,suelo:k<=g,piso:k<L.length-1}});
}
function madNivelAct(){var L=madNiveles(),i;for(i=0;i<L.length;i++)if(L[i].act)return L[i];return{suelo:true,piso:false,n:""}}
function madEsquina(w,nid){
  var g=wallGeom(w);
  return S.walls.some(function(x){
    if(x===w||(x.a!==nid&&x.b!==nid))return false;
    if(w.cv&&x.cv&&w.cv.g===x.cv.g&&madSuave(w))return false;
    var h=wallGeom(x);return!!h&&Math.abs(g.ux*h.uy-g.uy*h.ux)>.17;
  });
}
/* curva suave (5 tramos o más): soleras de plywood y láminas delgadas; con menos tramos son paredes rectas normales */
function madSuave(w){return!!(w.cv&&S.walls.filter(function(x){return x.cv&&x.cv.g===w.cv.g}).length>=5)}

/* ---------- curva suave: se arma como una sola pared, estirada ---------- */
function madCurva(w){
  if(!w||!madSuave(w))return null;
  var R=curvaLeer(w),n=S.walls.filter(function(x){return x.cv&&x.cv.g===w.cv.g}).length;
  return R.path.length===n?R:null;                 // si le falta un tramo, cada uno se arma aparte
}
function madTramos(w){var R=madCurva(w);return R?R.path.map(function(p){return p.w}):[w]}
/* las paredes de madera como se arman: cada curva cuenta una sola vez (por su primer tramo) */
function madLista(){
  var out=[];madParedes().forEach(function(w){var r=madTramos(w)[0];if(out.indexOf(r)<0)out.push(r)});return out;
}
function madDatos(wid){
  var w=wallOf(wid),R=w&&madCurva(w);if(!R)return frDatos(wid);
  var T=[],L=0,ops=[];
  R.path.forEach(function(p){
    var D=frDatos(p.w.id);if(!D)return;
    T.push({D:D,x0:L,inv:!p.fwd,wid:p.w.id});
    D.ops.forEach(function(o){
      var q={},k;for(k in o)q[k]=o[k];
      q.x0=L+(p.fwd?o.x0:D.L-o.x1);q.x1=L+(p.fwd?o.x1:D.L-o.x0);ops.push(q);
    });
    L+=D.L;
  });
  if(!T.length)return null;
  function H(x){
    var i,t=T[0];for(i=0;i<T.length;i++){t=T[i];if(x<=t.x0+t.D.L)break}
    var u=clamp(x-t.x0,0,t.D.L);return t.D.H(t.inv?t.D.L-u:u);
  }
  var A=S.nodes[R.a],B=S.nodes[R.b],c=dist(A.x,A.y,B.x,B.y),f=Math.abs(R.h),radio=f>0?(c*c/4+f*f)/(2*f)/S.ppm:99;
  var E={wid:R.path[0].w.id,L:L,H:H,ops:ops.sort(function(a,b){return a.x0-b.x0}),Hmax:0,Hmin:1e9,n:frNombre(R.path[0].w),largo:L,curva:R,radio:radio},i,h;
  E.partes=T.map(function(t){return{wid:t.wid,x0:t.x0,L:t.D.L,inv:t.inv}});
  for(i=0;i<=60;i++){h=H(L*i/60);E.Hmax=Math.max(E.Hmax,h);E.Hmin=Math.min(E.Hmin,h)}
  return E;
}

/* las piezas de una pared. D = frDatos; devuelve parales {x (centro), z0, z1, t}, soleras/antepechos/trabas {x0,x1,z,t},
   cabezales {x0,x1,z0,z1,sec,w,n} y avisos */
function madArma(D,s,tipo,niv,esq){
  var T=MAD_T,L=D.L,P={par:[],hor:[],cab:[],avisos:[],arcos:[]},zonas=[];
  function top(x){return D.H(clamp(x,0,L))-2*T}
  function paral(x,z0,z1,t){if(x<T/2-.002||x>L-T/2+.002||z1-z0<.03)return;P.par.push({x:x,z0:z0,z1:z1,t:t})}
  /* ventanas muy juntas y a la misma altura comparten un solo cabezal, con un paral entre ellas */
  var grupos=[];
  D.ops.forEach(function(o){
    var g=grupos[grupos.length-1];
    if(g&&o.x0-g.x1<.17&&Math.abs(o.z1-g.z1)<.1){g.x1=Math.max(g.x1,o.x1);g.z1=Math.max(g.z1,o.z1);g.ops.push(o)}
    else grupos.push({x0:o.x0,x1:o.x1,z1:o.z1,ops:[o]});
    if(o.v&&winArco(o.v))P.arcos.push({w:o.x1-o.x0,f:winFlecha(o.v),tipo:winArco(o.v),o:o});
  });
  grupos.forEach(function(g){
    var W=0;g.ops.forEach(function(o){W=Math.max(W,o.x1-o.x0)});
    var liv=tipo==="liv",sec=liv?4:madCabSec(W,niv.piso),nj=liv||W<=1.52?1:2,nk=W<=1.83?1:2,i;
    if(!sec){sec=12;P.avisos.push("El vano de "+lenTextM(W)+" es muy ancho para madera normal: pide una viga calculada (LVL o metal) a un ingeniero.")}
    var hh=liv?T:MAD_H[sec],Ht=Math.min(top(g.x0),top(g.x1),top((g.x0+g.x1)/2)),zc=g.z1;
    if(zc+hh>Ht){zc=Math.max(T,Ht-hh);if(g.z1-zc>.02)P.avisos.push("El vano de "+lenTextM(g.x1-g.x0)+" llega muy arriba: el cabezal va pegado a la solera y la abertura libre queda a "+lenTextM(zc)+" del piso.")}
    var hz=zc+hh;
    if(g.x0<nj*T-.006||g.x1>L-nj*T+.006)P.avisos.push("El vano de "+lenTextM(g.x1-g.x0)+" queda pegado a la esquina: sepáralo al menos "+(obraPies()?r1((nj+nk)*T/.0254)+"″":Math.ceil((nj+nk)*T*100)+" cm")+" para que quepan sus parales.");
    P.cab.push({x0:Math.max(0,g.x0-nj*T),x1:Math.min(L,g.x1+nj*T),z0:zc,z1:hz,sec:sec,w:W,n:liv?1:2,liv:liv});
    for(i=0;i<nj;i++){paral(g.x0-T/2-i*T,T,zc,"j");paral(g.x1+T/2+i*T,T,zc,"j")}
    for(i=0;i<nk;i++){var a=g.x0-nj*T-T/2-i*T,b=g.x1+nj*T+T/2+i*T;paral(a,T,top(a),"k");paral(b,T,top(b),"k")}
    g.ops.forEach(function(o,n){
      var zs=o.z0>.02?o.z0:0,ns=o.x1-o.x0>1.2?2:1;
      if(zs)for(i=1;i<=ns;i++)P.hor.push({x0:o.x0,x1:o.x1,z:zs-i*T,t:"antepecho"});
      o.zs=zs?zs-ns*T:0;
      var q=g.ops[n+1];if(q){var hueco=q.x0-o.x1,np=hueco>2*T-.002?2:1;for(i=0;i<np;i++)paral(o.x1+hueco*(i+.5)/np,T,zc,"j")}
    });
    zonas.push({a:g.x0-(nj+nk)*T,b:g.x1+(nj+nk)*T,x0:g.x0,x1:g.x1,hz:hz,ops:g.ops});
  });
  var xs=[T/2],k;for(k=1;k*s<L-T*1.5;k++)xs.push(k*s);
  if(L>T*1.5)xs.push(L-T/2);
  xs.forEach(function(x){
    var z=zonas.filter(function(q){return x>q.a-T/2+.002&&x<q.b+T/2-.002})[0];
    if(z){
      if(x>z.x0+T/2-.002&&x<z.x1-T/2+.002){
        if(top(x)-z.hz>.04)paral(x,z.hz,top(x),"r");
        var o=z.ops.filter(function(o){return x>o.x0+T/2-.002&&x<o.x1-T/2+.002})[0];
        if(o&&o.zs>.1)paral(x,T,o.zs,"r");
      }
      return;
    }
    paral(x,T,top(x),x<T||x>L-T?"e":"p");
  });
  function libre(x){return!zonas.some(function(q){return x>q.a-T/2+.002&&x<q.b+T/2-.002})}
  if(esq[0]&&libre(T*1.5))paral(T*1.5,T,top(T*1.5),"c");
  if(esq[1]&&libre(L-T*1.5))paral(L-T*1.5,T,top(L-T*1.5),"c");
  P.par.sort(function(a,b){return a.x-b.x||a.z0-b.z0});
  /* soleras: la de abajo se corta en las puertas y huecos; arriba va doble */
  frQuita([[0,L]],D.ops.filter(function(o){return o.z0<.02}).map(function(o){return[o.x0,o.x1]})).filter(function(q){return q[1]-q[0]>.05}).forEach(function(q){P.hor.push({x0:q[0],x1:q[1],z:0,t:"abajo"})});
  var largo=0,px=0,ph=D.H(0),i;for(i=1;i<=24;i++){var nx=L*i/24,nh=D.H(nx);largo+=Math.hypot(nx-px,nh-ph);px=nx;ph=nh}
  P.largo=largo;
  /* paredes altas: trabas a media altura entre parales (corta-fuego y para las juntas) */
  if(D.Hmax>2.75){
    var full=P.par.filter(function(p){return p.t!=="r"&&p.t!=="j"});
    for(i=0;i+1<full.length;i++){
      var x0=full[i].x+T/2,x1=full[i+1].x-T/2,zt=Math.min(D.H(x0),D.H(x1))/2;
      if(x1-x0<.05||D.ops.some(function(o){return o.x0<x1-.01&&o.x1>x0+.01&&o.z0<zt+T&&o.z1>zt}))continue;
      P.hor.push({x0:x0,x1:x1,z:zt,t:"traba"});
    }
  }
  return P;
}
var MAD_NOM={p:"Paral",e:"Paral de punta",c:"Paral de esquina",k:"Paral completo (king)",j:"Paral de apoyo (jack)",r:"Recorte"};
/* todo lo de una pared: frame, piezas de madera (para cortar), láminas, clavos, tornillos y lo demás */
/* la estructura sola (sin láminas ni materiales): datos de la pared y sus piezas */
function madEstructura(wid,niv,o){
  var w=wallOf(wid),D=w&&madDatos(wid);if(!D)return null;
  var cur=D.curva,t0=cur?cur.path[0].w:w,t1=cur?cur.path[cur.path.length-1].w:w;
  var tipo=madTipo(t0,niv.piso),ext=tipo==="ext",suave=!!cur||madSuave(w),sec=madSec(o.d),hs=MAD_H[o.d];
  /* en curva los parales van a 9″ o menos (6″ si es muy cerrada) para que la lámina doble sin quebrarse */
  var paso=cur?Math.min(o.s,D.radio<1.2?.1524:.2286):o.s,orient=cur?"h":"v";
  var A=madArma(D,paso,tipo,niv,cur?[madEsquina(t0,cur.a),madEsquina(t1,cur.b)]:[madEsquina(w,w.a),madEsquina(w,w.b)]);
  return{w:w,D:D,A:A,tipo:tipo,ext:ext,suave:suave,sec:sec,hs:hs,paso:paso,orient:orient};
}
function madCalc(wid,niv,o){
  var E=madEstructura(wid,niv,o);if(!E)return null;
  var w=E.w,D=E.D,A=E.A,tipo=E.tipo,ext=E.ext,suave=E.suave,sec=E.sec,hs=E.hs,paso=E.paso,orient=E.orient;
  var pz=[],c16=0,c10=0,c8=0,per=0,plyC=0,plyA=0;
  function add(k,l,uso,cur,parte){if(l>.015)pz.push({k:k,l:l,u:uso,cur:cur?1:0,sp:parte?1:0})}
  A.par.forEach(function(p){
    add(sec,p.z1-p.z0,MAD_NOM[p.t]);c16+=4;
    if(p.t==="j")c10+=Math.ceil((p.z1-p.z0)/.61);
    if(p.t==="c")c10+=2*Math.ceil((p.z1-p.z0)/.61);
  });
  A.hor.forEach(function(q){
    var l=q.x1-q.x0;
    if(q.t==="abajo"){
      if(suave)plyC+=l*(hs+.02);else add(sec,l,"Solera de abajo",niv.suelo,true);
      if(niv.suelo)per+=Math.max(2,Math.ceil((l-.6)/1.8)+1);else c16+=Math.ceil(l/.406)+1;
    }else{add(sec,l,q.t==="traba"?"Traba":"Antepecho");c16+=4}
  });
  if(suave)plyC+=2*A.largo*(hs+.02);else{add(sec,A.largo,"Solera de arriba (1)",0,true);add(sec,A.largo,"Solera de arriba (2)",0,true)}
  c10+=Math.ceil(A.largo/.406)+4;
  A.cab.forEach(function(q){
    var l=q.x1-q.x0,i;for(i=0;i<q.n;i++)add(madSec(q.sec),l,q.liv?"Cabezal acostado":"Cabezal");
    if(!q.liv)c16+=2*(Math.ceil(l/.406)+1);
    c16+=8;
  });
  A.arcos.forEach(function(a){plyA+=2*a.w*(a.f+.15)});
  /* láminas: tabla yeso por dentro (y por fuera si es pared interior); OSB por fuera */
  var caras=ext?1:2,F=frCalc(D,{s:paso,o:orient,c:caras}),uno=frPlanchas(F.cara,orient).n;
  var area=0,i;for(i=0;i<40;i++)area+=D.H(D.L*(i+.5)/40)*D.L/40;
  D.ops.forEach(function(q){area-=(q.x1-q.x0)*(q.z1-q.z0)});area=Math.max(0,area);
  var M={ty:suave?0:F.M.planchas,ty4:suave?F.M.planchas*2:0,osb:ext&&!suave?uno:0,osb4:ext&&suave?uno*2:0,
    wrap:ext?area*1.1:0,ais:ext?area:0,aisR:ext?(o.d===6?19:13):0,
    c16:c16,c10:c10,c8:(ext?uno*(suave?2:1)*(o.s24?56:64):0),torn:32*F.M.planchas*(suave?2:1),per:per,
    plyC:plyC,plyA:plyA,cinta:F.M.cinta,masilla:F.M.masilla};
  return{w:w,D:D,A:A,pz:pz,M:M,tipo:tipo,suave:suave,cara:F.cara,de:F.de,paso:paso};
}
/* reparte las piezas en largos comerciales y escoge el largo que menos madera pide */
function madBarras(largos,St){
  var libres=[],n=0;
  largos.slice().sort(function(a,b){return b-a}).forEach(function(l){
    var i;for(i=0;i<libres.length;i++)if(libres[i]>=l-.001){libres[i]-=l+.004;return}
    libres.push(St-l-.004);n++;
  });
  return n;
}
function madMadera(pz){
  var por={},orden=[];
  pz.forEach(function(p){var k=p.k+(p.cur?" curada":"");if(!por[k]){por[k]={sec:p.k,cur:p.cur,l:[]};orden.push(k)}por[k].l.push(p)});
  return orden.map(function(k){
    var G=por[k],best=null;
    MAD_STOCK.forEach(function(ft){
      var St=ft*.3048,q=[],mal=false;
      G.l.forEach(function(p){var l=p.l;if(!p.sp&&l>St+.001){mal=true;return}while(l>St+.001){q.push(St);l-=St}if(l>.015)q.push(l)});
      if(mal)return;
      var n=madBarras(q,St),tot=n*ft;if(!best||tot<best.tot)best={ft:ft,n:n,tot:tot};
    });
    if(!best)best={ft:16,n:G.l.length,tot:16*G.l.length};
    var n=Math.max(best.n,Math.round(best.n*obraMar())),t=parseInt(G.sec.split("×")[1],10);
    return{k:k,sec:G.sec,cur:G.cur,ft:best.ft,n:n,pt:n*2*t*best.ft/12};
  }).sort(function(a,b){return parseInt(a.sec.slice(2),10)-parseInt(b.sec.slice(2),10)||a.cur-b.cur});
}
/* la lista de corte: piezas iguales juntas */
function madCortes(pz){
  var por={},out=[];
  pz.forEach(function(p){var k=p.k+"|"+p.u+"|"+p.cur+"|"+Math.round(p.l*200);if(!por[k]){por[k]={q:0,k:p.k,u:p.u,cur:p.cur,l:p.l};out.push(por[k])}por[k].q++});
  var ord=["Solera de abajo","Solera de arriba (1)","Solera de arriba (2)","Paral","Paral de punta","Paral de esquina","Paral completo (king)","Paral de apoyo (jack)","Cabezal","Cabezal acostado","Antepecho","Recorte","Traba"];
  return out.sort(function(a,b){return ord.indexOf(a.u)-ord.indexOf(b.u)||b.l-a.l});
}
function madSuma(T,M){var k;for(k in M){if(k==="aisR"){T[k]=Math.max(T[k]||0,M[k]);continue}T[k]=(T[k]||0)+M[k]}return T}
function madLb(n,porLb){return Math.ceil(n/porLb*2-1e-9)/2}
/* las filas de materiales: [cantidad, descripción, clave] */
function madFilas(pz,M){
  var out=[],pt=0;
  madMadera(pz).forEach(function(q){pt+=q.pt;out.push([q.n,"Madera "+q.sec+(q.cur?" curada (solera de abajo)":"")+" de "+q.ft+" pies",(q.cur?"mc":"m")+q.sec.slice(2)+"-"+q.ft])});
  if(pt)out.push([Math.ceil(pt),"Pies tablares de madera en total","pt"]);
  function si(q,d,k){if(q)out.push([q,d,k])}
  si(M.osb,"Láminas OSB 7/16\" de 1.22 × 2.44 (por fuera)","osb");
  si(M.osb4,"Láminas de plywood ¼\" (curva por fuera, dos capas)","osb4");
  si(M.ty,"Planchas de tabla yeso ½\" de 1.22 × 2.44","ty");
  si(M.ty4,"Planchas de tabla yeso ¼\" flexible (curva, dos capas)","ty4");
  si(M.plyC?Math.max(1,Math.ceil(M.plyC/(MAD_SHEET*.6))):0,"Láminas de plywood ¾\" para las soleras curvas","plyc");
  si(M.plyA?Math.max(1,Math.ceil(M.plyA/(MAD_SHEET*.7))):0,"Láminas de plywood ¾\" para las plantillas de arco","plya");
  si(M.wrap?Math.ceil(M.wrap)+" m²":0,"Barrera de humedad (house wrap)","wrap");
  si(M.ais?Math.ceil(M.ais)+" m²":0,"Aislante de fibra de vidrio R-"+M.aisR,"ais");
  si(M.c16?madLb(M.c16,50)+" lb":0,"Clavo de 3½\" (16d): parales, soleras y cabezales","c16");
  si(M.c10?madLb(M.c10,69)+" lb":0,"Clavo de 3\" (10d): maderas dobles","c10");
  si(M.c8?madLb(M.c8,106)+" lb":0,"Clavo de 2½\" (8d): forro de afuera, cada 15 cm en la orilla y 30 adentro","c8");
  si(M.torn,"Tornillos para tabla yeso 1¼\" rosca gruesa (madera)","torn");
  si(M.per,"Pernos de anclaje ½\" con tuerca y arandela (solera a la losa)","per");
  si(M.cinta?M.cinta+" m":0,"Cinta para juntas","cinta");
  si(M.masilla?M.masilla+" kg":0,"Masilla para juntas y acabado","masilla");
  return out;
}
/* lo que va a la Lista: todas las paredes de madera de todos los niveles */
function madBOM(){
  if((S.par&&S.par.mad&&S.par.mad.no===1))return[];
  var o=madOpc(),pz=[],T={},n=0;
  madNiveles().forEach(function(niv){
    detEn(niv.i,function(){
      madLista().forEach(function(w){var R=madCalc(w.id,niv,o);if(!R)return;n++;pz=pz.concat(R.pz);madSuma(T,R.M)});
    });
  });
  if(!n)return[];
  var nota=n+(n===1?" pared de madera":" paredes de madera")+" · con "+Math.round((obraMar()-1)*100)+" % de desperdicio en la madera";
  return madFilas(pz,T).map(function(f){return{k:"obw-"+f[2],q:String(f[0]),d:f[1],r:f[2]==="pt"?nota:""}});
}

/* ---------- los dibujos ---------- */
function madMed(m){return obraPies()?r1(m/.0254)+"″":String(Math.round(m*100))}
/* el frame de frente, desde (x0,y0) con ancho w y alto máximo hmax. Devuelve el alto usado */
function madDib(g,R,x0,y0,w,hmax,fs){
  var D=R.D,A=R.A,T=MAD_T,ML=fs*3.4,MB=fs*4.2,k=Math.min((w-ML-fs)/D.L,(hmax-MB-fs)/D.Hmax);
  var X=function(x){return x0+ML+x*k},Y=function(z){return y0+fs+(D.Hmax-z)*k};
  function rc(x,y,an,al,f,st,sw,extra){var a={x:f1(x),y:f1(y),width:f1(Math.max(0,an)),height:f1(Math.max(0,al)),fill:f||"none",stroke:st||"none","stroke-width":sw||1},q;for(q in extra||{})a[q]=extra[q];el(g,"rect",a)}
  function li(x1,y1,x2,y2,col,sw,dash){var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col,"stroke-width":sw||1};if(dash)a["stroke-dasharray"]=dash;el(g,"line",a)}
  function tt(x,y,s,o){o=o||{};el(g,"text",{x:f1(x),y:f1(y),"font-size":o.fs||fs,"text-anchor":o.an||"middle",fill:o.col||"#1f2a44","font-weight":o.fw||500,"font-family":"Helvetica, Arial, sans-serif"},s)}
  var top=[],i;for(i=0;i<=24;i++){var x=D.L*i/24;top.push(f1(X(x))+","+f1(Y(D.H(x))))}
  el(g,"polygon",{points:f1(X(0))+","+f1(Y(0))+" "+top.join(" ")+" "+f1(X(D.L))+","+f1(Y(0)),fill:"#fffefb",stroke:"#c9bfa8","stroke-width":1});
  var tk=Math.max(2,T*k);
  /* aberturas, con su arco */
  D.ops.forEach(function(o){
    var a=X(o.x0),b=X(o.x1),yb=Y(o.z1),ya=Y(o.z0),ar=o.v&&winArco(o.v);
    if(ar){
      var pts=arcoPts(ar,o.x1-o.x0,o.z0,o.z1,winFlecha(o.v),o.z1,20).map(function(p){return f1(X(o.x0+p[0]*(o.x1-o.x0)))+","+f1(Y(p[1]))});
      el(g,"polygon",{points:pts.join(" "),fill:"#eef3fb",stroke:"#5b6380","stroke-width":1,"stroke-dasharray":"5 4"});
    }else rc(a,yb,b-a,ya-yb,"#eef3fb","#7a8399",1,{"stroke-dasharray":"5 4"});
    if(b-a>fs*2){tt((a+b)/2,(ya+yb)/2,o.kd==="h"?"Hueco":(o.lab||""),{fw:700,col:"#5b6380"});if(ya-yb>fs*3)tt((a+b)/2,(ya+yb)/2+fs*1.15,madMed(o.x1-o.x0)+" × "+madMed(o.z1-o.z0),{fs:fs*.85,col:"#5b6380"})}
  });
  function madera(x,y,an,al,f){rc(x,y,an,al,f,"#8a5a2b",.7)}
  A.par.forEach(function(p){
    var cx=X(p.x);
    madera(cx-tk/2,Y(p.z1),tk,Y(p.z0)-Y(p.z1),p.t==="j"?"#c98a3d":p.t==="k"?"#dca865":p.t==="r"?"#f3e0b8":"#ecd09a");
  });
  A.hor.forEach(function(q){madera(X(q.x0),Y(q.z+T),X(q.x1)-X(q.x0),Math.max(2,T*k),q.t==="abajo"?"#a8c07a":"#e3bd7d")});
  /* doble solera arriba, siguiendo el techo */
  [1,2].forEach(function(n){
    var pts=[],j;for(j=0;j<=24;j++){var x=D.L*j/24;pts.push(f1(X(x))+","+f1(Y(D.H(x)-(n-.5)*T)))}
    el(g,"polyline",{points:pts.join(" "),fill:"none",stroke:n===1?"#b07f45":"#d6a86a","stroke-width":f1(tk*.92)});
  });
  A.cab.forEach(function(q){
    var a=X(q.x0),b=X(q.x1),ya=Y(q.z0),yb=Y(q.z1);
    madera(a,yb,b-a,ya-yb,"#b7791f");
    if(ya-yb>fs*.9&&b-a>fs*5)tt((a+b)/2,(ya+yb)/2+fs*.33,b-a>fs*8.5?(q.liv?"cabezal 2×4 acostado":"cabezal doble "+madSec(q.sec)):(q.liv?"2×4":"2× "+madSec(q.sec)),{fs:fs*.85,col:"#fff",fw:700});
    else tt((a+b)/2,yb-fs*.35,q.liv?"2×4":"doble "+madSec(q.sec),{fs:fs*.8,col:"#8a4b0f",fw:700});
    tt(a-fs*.25,ya+fs*.4,madMed(q.z0),{fs:fs*.8,col:"#8a4b0f",an:"end"});
  });
  /* dónde va cada paral (al centro), desde la izquierda */
  var marcas=A.par.filter(function(p){return p.t!=="r"}).map(function(p){return p.x}).sort(function(a,b){return a-b});
  var fin=[-1e9,-1e9],yb=Y(0);
  li(X(0),yb+fs*1.1,X(D.L),yb+fs*1.1,"#8a4fbf",1);
  marcas.forEach(function(m){
    var x=X(m),s=madMed(m),an=s.length*fs*.56+4,f=x-an/2>fin[0]?0:x-an/2>fin[1]?1:-1;
    li(x,yb+fs*.6,x,yb+fs*1.6,"#8a4fbf",1);
    if(f<0)return;
    fin[f]=x+an/2;tt(x,yb+fs*(2.5+f*1.15),s,{fs:fs*.9,col:"#6a3a99"});
  });
  li(X(0)-fs*.9,Y(0),X(0)-fs*.9,Y(D.H(0)),"#8a4fbf",1);
  var hx=X(0)-fs*1.35,hy=(Y(0)+Y(D.H(0)))/2;
  el(g,"text",{x:f1(hx),y:f1(hy),"font-size":fs,"text-anchor":"middle",fill:"#6a3a99",transform:"rotate(-90 "+f1(hx)+" "+f1(hy)+")","font-family":"Helvetica, Arial, sans-serif"},lenTextM(D.H(0))+" de alto");
  return fs+D.Hmax*k+MB;
}
function madFig(R,que){
  var D=R.D,W=Math.max(340,Math.min(900,D.L*230)),fs=12,sv=document.createElementNS(NS,"svg"),g=el(sv,"g",{});
  var alto=que==="e"?madDib(g,R,0,0,W,560,fs):frDib(g,D,{cara:R.cara,de:R.de},"l",0,0,W,560,fs);
  sv.setAttribute("viewBox","0 0 "+f1(W)+" "+f1(alto));sv.setAttribute("class","frfig");
  sv.style.minWidth=Math.max(320,Math.round(W*.72))+"px";      // en el celular una pared larga se ve deslizando, con letra legible
  sv.setAttribute("role","img");sv.setAttribute("aria-label",que==="e"?"Frame de madera de la pared":"Láminas de la pared");
  return sv;
}
function madTablaCortes(pz){
  var t=h("table",{class:"frm"});
  madCortes(pz).forEach(function(c){t.appendChild(h("tr",null,[h("td",{class:"n",text:String(c.q)}),h("td",{text:c.u+" · "+c.k+(c.cur?" curada":"")}),h("td",{text:lenTextM(c.l)})]))});
  return t;
}
function madTabla(pz,M){
  var t=h("table",{class:"frm"});
  madFilas(pz,M).forEach(function(f){t.appendChild(h("tr",null,[h("td",{class:"n",text:String(f[0])}),h("td",{text:f[1]})]))});
  return t;
}
var MAD_TIPO=[["ext","Exterior","Da afuera: OSB, barrera de humedad y aislante"],["car","Interior de carga","Carga el techo o el piso de arriba"],["liv","Interior liviana","Solo divide: cabezales acostados"]];

/* ---------- la ventana ---------- */
function madOpen(wid){
  if(wid)MAD_SEL=wid;
  alzLoad();closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  SDG.stack=[];sdGo(madView);
}
function madView(root){
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0,ws=madLista(),o=madOpc(),niv=madNivelAct();
    root.textContent="";
    root.appendChild(sdHead("Frame de madera",{back:sdClose,backTxt:"✕",backLabel:"Cerrar"}));
    var b=h("div",{class:"sdb"});root.appendChild(b);
    if(!ws.length){b.appendChild(h("p",{class:"sdi",text:"Todavía no hay paredes de madera en este nivel. Toca una pared en el plano y en «Material» elige Madera."}));return}
    var sw=MAD_SEL&&wallOf(MAD_SEL);if(sw&&obraMat(sw)==="madera")MAD_SEL=madTramos(sw)[0].id;
    if(!ws.some(function(w){return w.id===MAD_SEL}))MAD_SEL=ws[0].id;
    var chips=h("div",{class:"sdrow frch"});
    ws.forEach(function(w,i){
      var cu=madCurva(w),g=wallGeom(w),c=h("button",{type:"button",class:"sdchip"+(w.id===MAD_SEL?" on":""),text:(i+1)+" · "+(cu?"Curva · ":"")+frNombre(w)+" · "+lenTextM((cu?cu.L:g.L)/S.ppm)});
      c.addEventListener("click",function(){MAD_SEL=w.id;paint()});chips.appendChild(c);
    });
    b.appendChild(chips);frVerChip(chips);
    var w=wallOf(MAD_SEL);
    b.appendChild(h("div",{class:"sdrow frop"},[
      mkSeg("Parales cada",[["16",obraPies()?"16″":"40 cm"],["24",obraPies()?"24″":"61 cm"]],o.s24?"24":"16",function(v){madPon("s",v==="24"?24:null);paint()}),
      mkSeg("Madera",[["4","2×4"],["6","2×6"]],String(o.d),function(v){madPon("d",v==="6"?6:null);paint()}),
      mkSeg("Esta pared",MAD_TIPO,madTipo(w,niv.piso),function(v){var c=wallOf(MAD_SEL);if(c){madTramos(c).forEach(function(q){q.mx=v==="ext"?1:v==="car"?2:0});commit()}paint()}),
      mkTog("Sumar a la Lista",o.lista,function(){madPon("no",o.lista?1:null);paint()},"Poner la madera y los materiales de estas paredes en la Lista")
    ]));
    var R=madCalc(MAD_SEL,niv,o);if(!R){b.appendChild(h("p",{class:"sdi",text:"Esa pared es muy corta para armar estructura."}));return}
    R.A.avisos.forEach(function(a){b.appendChild(h("p",{class:"sdi madav",text:"⚠ "+a}))});
    b.appendChild(h("h3",{class:"frt",text:"Frame · "+R.D.n}));
    b.appendChild(h("div",{class:"frw"},[madFig(R,"e")]));
    b.appendChild(h("p",{class:"sdi",text:"Verde: solera de abajo"+(niv.suelo?" (madera curada)":"")+". Arriba va doble solera. Café: cabezales y parales de apoyo de puertas y ventanas. Las cifras de abajo dicen a qué distancia va el centro de cada paral, desde la izquierda."+(R.D.curva?" La curva se ve estirada: parales cada "+madMed(R.paso)+(obraPies()?"":" cm")+" para que las láminas doblen, soleras de plywood cortadas en arco y láminas delgadas acostadas.":"")}));
    madCapasSec(b,R,paint);
    b.appendChild(h("h3",{class:"frt",text:"Lista de corte"}));
    b.appendChild(madTablaCortes(R.pz));
    b.appendChild(h("h3",{class:"frt",text:"Láminas · una cara"}));
    b.appendChild(h("div",{class:"frw"},[madFig(R,"l")]));
    b.appendChild(h("p",{class:"sdi",text:R.tipo==="ext"?"Por fuera va OSB y por dentro tabla yeso; las dos se cortan igual.":"Tabla yeso en las dos caras, cortada igual."}));
    b.appendChild(h("h3",{class:"frt",text:"Materiales de esta pared"}));
    b.appendChild(madTabla(R.pz,R.M));
    if(ws.length>1){
      var pz=[],T={};ws.forEach(function(x){var r=madCalc(x.id,niv,o);if(r){pz=pz.concat(r.pz);madSuma(T,r.M)}});
      b.appendChild(h("h3",{class:"frt",text:"Las "+ws.length+" paredes de madera de este nivel"}));b.appendChild(madTabla(pz,T));
    }
    b.appendChild(h("p",{class:"fine",text:"En clima húmedo (como Izabal) usa madera curada (tratada a presión) y protégela del comején. Los cabezales salen de las tablas del código de EE. UU. para casas pequeñas; en zona sísmica o de huracanes, que un ingeniero revise anclajes y muros cortantes."}));
    var msg=h("p",{class:"msg"}),say=function(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")};
    var src=function(){var P=madPaginas();return{total:P.length,size:function(i){return P[i].size()},draw:function(i,g){P[i].draw(g)},k:1.6,q:.84}};
    b.appendChild(h("div",{class:"sdrow"},[mkBtn("Guardar PDF","on",function(){ptGuardar(src(),say)},"Un PDF con el frame, la lista de corte y los materiales de cada pared de madera"),mkBtn("Imprimir","",function(){ptImprimir(src(),say)})]));
    b.appendChild(msg);
    b.scrollTop=y;
  }
  paint();
}
/* una hoja carta acostada por pared de madera, de todos los niveles */
function madPaginas(){
  var out=[];
  madNiveles().forEach(function(niv){
    var ids=detEn(niv.i,function(){return madLista().map(function(w){return w.id})});
    ids.forEach(function(id,n){
      out.push({size:function(){return[1100,850]},draw:function(g){detEn(niv.i,function(){
        var o=madOpc(),R=madCalc(id,niv,o);
        el(g,"rect",{x:0,y:0,width:1100,height:850,fill:"#fff"});
        if(!R)return;
        function tt(x,y,s,sz,w,col,an){el(g,"text",{x:x,y:y,"font-size":sz,"font-weight":w||400,fill:col||"#1f2a44","text-anchor":an||"start","font-family":"Helvetica, Arial, sans-serif"},s)}
        var tn={ext:"exterior",car:"interior de carga",liv:"interior liviana"}[R.tipo];
        tt(30,40,"Frame de madera · pared "+(n+1)+": "+R.D.n,22,700);
        tt(30,60,(niv.n?niv.n+" · ":"")+(R.D.curva?"curva · ":"")+lenTextM(R.D.L)+" de largo · "+tn+" · "+madSec(o.d)+" · parales cada "+(R.D.curva?madMed(R.paso)+(obraPies()?"":" cm"):o.s24?(obraPies()?"24″":"61 cm"):(obraPies()?"16″":"40 cm")),13,400,"#55607f");
        if(R.A.avisos.length)tt(30,76,"⚠ "+R.A.avisos[0]+(R.A.avisos.length>1?" (+"+(R.A.avisos.length-1)+")":""),11,700,"#b3261e");
        tt(30,94,"Frame",15,700);
        var a=madDib(g,R,20,96,740,380,11);
        tt(30,96+a+22,"Láminas (una cara)",15,700);
        frDib(g,R.D,{cara:R.cara,de:R.de},"l",20,96+a+28,740,820-(96+a+28),11);
        tt(790,90,"Lista de corte",15,700);
        var yy=110;
        madCortes(R.pz).forEach(function(c){if(yy>430)return;tt(790,yy,String(c.q),11.5,700);tt(815,yy,c.u+" "+c.k+(c.cur?" curada":""),10.5);tt(1076,yy,lenTextM(c.l),10.5,0,0,"end");yy+=15});
        yy+=14;tt(790,yy,"Materiales",15,700);yy+=20;
        madFilas(R.pz,R.M).forEach(function(f){
          var pal=f[1].split(" "),lin="",ls=[];pal.forEach(function(p){if((lin+" "+p).length>36){ls.push(lin);lin=p}else lin=lin?lin+" "+p:p});ls.push(lin);
          tt(790,yy,String(f[0]),11.5,700);
          ls.forEach(function(s,i){tt(850,yy+i*13,s,10.5)});
          yy+=Math.max(1,ls.length)*13+5;
        });
      })}});
    });
  });
  return out;
}
