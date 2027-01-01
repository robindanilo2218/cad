/* ---------- techo: láminas a 1, 2 o 4 aguas y terraza de losa ----------
   Vive en «Ambientes» › «Techo». De toda la casa (la caja de los cuartos con techo, por fuera) o de un solo ambiente.
   De toda la casa la forma se guarda en S.techo; de un ambiente, la forma y la pendiente son las del cuarto (r.tk, r.hb, r.td).
   Las cantidades son para comprar: columnas de lámina a lo largo del alero, el largo de venta que menos desperdicia, capote, costaneras y tornillos. */
var TQ={solo:false};
var TECHO_L=[[1.83,6],[2.44,8],[3.05,10],[3.66,12],[4.27,14],[4.88,16]];   // largos de venta: metros y pies
var TECHO_LAM={ond:{n:"Ondulada",u:.70,sep:1,torn:5,min:20},tro:{n:"Troquelada",u:1.01,sep:1.2,torn:4,min:10},otra:{n:"De otro ancho",u:.8,sep:1,torn:4,min:10}};
/* precios de referencia (Q) vistos el 23/12/2026 en livinginguatemala.com: por largo en pies */
var TECHO_PR=[
  ["epa28","ond","EPA · ondulada cal 28 (0.20 mm)",{8:47.28,10:59.10,12:70.92}],
  ["epag28","ond","EPA · ondulada galvanizada cal 28",{8:67.20,10:84,12:100.80,14:117.60}],
  ["epaz26","tro","EPA · Aluzinc 101 cal 26",{10:162,12:194.40,14:226.80}],
  ["cemz26","tro","Cemaco · Aluzinc I-101 cal 26",{8:120,10:150,12:180,14:210}],
  ["cem28","tro","Cemaco · I-101 cal 28",{8:98.80,10:123.50,14:172.90}]];
var TECHO_CAPOTE=45.95;   // capote galvanizado cal 26 de 8 pies (EPA)

/* la caja por fuera (m) de toda la casa o de un ambiente */
function techoHuella(uno){
  var L=ambList(),pts=[],e=cotaHalf(),q;
  if(uno){var g=tsGrupo(uno);L.forEach(function(z){if(g.indexOf(z.r.id)>=0)pts=pts.concat(z.cor)});if(!pts.length)return null}      // con la misma agua se cubre todo junto
  else{
    L.forEach(function(z){if(!z.r.ex&&!rmRoofOn(z.r))pts=pts.concat(z.cor)});      // los de techo independiente van por su lado
    if(!pts.length)L.forEach(function(z){if(!z.r.ex)pts=pts.concat(z.cor)});
    if(!pts.length)L.forEach(function(z){pts=pts.concat(z.cor)});
    if(!pts.length)S.walls.forEach(function(w){var g=wallGeom(w);if(g)pts.push([g.A.x,g.A.y],[g.B.x,g.B.y])});
  }
  if(!pts.length)return null;
  var b=rmBB(pts);
  return{W:(b.x1-b.x0+2*e)/S.ppm,L:(b.y1-b.y0+2*e)/S.ppm,x0:b.x0-e,y0:b.y0-e};
}
/* la cumbrera del techo de toda la casa (a dos aguas): metros desde la orilla de arriba (↔) o de la izquierda (↕) de las paredes.
   c.cw = una pared (la cumbrera la sigue), c.cp = la medida escrita. Devuelve 0 si va al centro. */
function techoCumbrera(c){
  var H=techoHuella(null);if(!H)return 0;
  if(c.w>0)H.W=c.w;if(c.l>0)H.L=c.l;
  var cum=c.cum||(H.W>=H.L-.005?"h":"v"),tot=cum==="h"?H.L:H.W,p=c.cp,w=c.cw&&wallOf(c.cw),g=w&&wallGeom(w);
  if(g&&Math.abs(cum==="h"?g.uy:g.ux)<.05)p=(cum==="h"?g.A.y-H.y0:g.A.x-H.x0)/S.ppm;
  return p>.3&&p<tot-.3?Math.round(p*1000)/1000:0;
}
/* las paredes de adentro sobre las que puede ir la cumbrera: una por cada línea (las más largas primero), con lo que hay a los lados */
function techoParedes(H,cum){
  var tot=cum==="h"?H.L:H.W,L=[];
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g||Math.abs(cum==="h"?g.uy:g.ux)>.05)return;
    var p=(cum==="h"?g.A.y-H.y0:g.A.x-H.x0)/S.ppm;if(!(p>tot*.2&&p<tot*.8))return;      // solo las de por el medio: cerca de una orilla no sirve de cumbrera
    var q=L.filter(function(z){return Math.abs(z.p-p)<.06})[0],l=g.L/S.ppm;
    if(!q)L.push({p:p,l:l,id:w.id,m:l});else{q.l+=l;if(l>q.m){q.m=l;q.id=w.id}}
  });
  return L.sort(function(a,b){return Math.abs(a.p-tot/2)-Math.abs(b.p-tot/2)}).slice(0,4).sort(function(a,b){return a.p-b.p});
}
/* el techo de un ambiente: corrido con el de la casa, o independiente (propio; empieza a un agua, cayendo hacia afuera) */
function techoAparte(id,si){
  var r=ambRoom(id),L=ambList(),q=L.filter(function(z){return z.r.id===id})[0],all=[];
  if(!r||!q||r.ex||rmRoofOn(r)===!!si)return false;
  /* un techo aparte pegado a la casa no puede pasar por encima de ella: el borde alto queda al alto de sus paredes y el bajo, más abajo (nunca de 2.2 m) */
  var def=(S.par&&S.par.ht>0)?S.par.ht:2.6;
  function bajo(run){return Math.round(Math.min(def,Math.max(2.2,def-run*.2))*1000)/1000}
  if(!si){
    if(r.tk===1&&r.ht!==undefined&&Math.abs(r.ht-bajo(techoRun(q,1,r.td|0)))<.002)delete r.ht;
    delete r.tk;delete r.hb;delete r.td;
  }else{
    L.forEach(function(z){if(!z.r.ex)all=all.concat(z.cor)});
    var H=rmBB(all),b=rmBB(q.cor),dx=b.x0+b.x1-H.x0-H.x1,dy=b.y0+b.y1-H.y0-H.y1,td=Math.abs(dy)>=Math.abs(dx)?(dy<0?0:2):(dx>0?1:3),run=techoRun(q,1,td);
    r.tk=1;if(td)r.td=td;else delete r.td;
    if(r.ht===undefined&&bajo(run)<def)r.ht=bajo(run);
    r.hb=Math.round(clamp(rmHt(r)+run*.2,1,12)*1000)/1000;
  }
  commit();render();
  return true;
}
/* lo que baja el agua (m) en el techo de un cuarto, para pasar de pendiente a altos y al revés */
function techoRun(q,tk,td){
  var b=rmBB(q.cor),w=(b.x1-b.x0)/S.ppm,l=(b.y1-b.y0)/S.ppm;
  return tk===3?Math.min(w,l)/2:(tk===2?((td|0)===1?w:l)/2:((td|0)%2===1?w:l));
}
/* los datos con que se calcula: lo guardado, y de un ambiente con techo propio lo que dice el cuarto */
function techoCfg(uno){
  var c={f:"2",al:.4,vo:.1,p:20,bajo:"",cum:"",lam:"ond",u:.8,tr:.2,lg:[6,8,10,12],med:0,sep:0,e:.1,pr:"",w:0,l:0,cp:0,cw:""},s=S.techo||{},k,q,r;
  for(k in s)if(s[k]!==undefined)c[k]=s[k];
  function del(q){
    var r=q.r,run=techoRun(q,r.tk,r.td);
    c.f=r.tk===3?"4":String(r.tk);
    if(run>0)c.p=Math.round(Math.abs(rmHb(r)-rmHt(r))/run*100);
    if(r.tk===1)c.bajo=["u","r","d","l"][r.td|0];
    if(r.tk===2)c.cum=(r.td|0)===1?"v":"h";
  }
  if(uno){
    q=ambList().filter(function(z){return z.r.id===uno})[0];
    if(q&&!q.r.ex){if(rmRoofOn(q.r))del(q);else c.f="t"}
    c.w=0;c.l=0;c.cp=0;c.cw="";
  }else if(!s.f){
    q=ambList().filter(function(z){return rmRoofOn(z.r)})[0];
    if(q){del(q);if(s.p!==undefined)c.p=s.p}
  }
  if(!uno&&(c.cp>0||c.cw))c.cp=techoCumbrera(c);
  return c;
}
function techoSet(k,v){
  var c={},s=S.techo||{},x;for(x in s)c[x]=s[x];
  c[k]=v;S.techo=c;commit();
}
function techoClean(t){
  if(!t||typeof t!=="object"||Array.isArray(t))return null;
  var o={};
  function num(k,a,b){if(typeof t[k]==="number"&&t[k]>=a&&t[k]<=b)o[k]=Math.round(t[k]*1000)/1000}
  if(t.f==="1"||t.f==="2"||t.f==="4"||t.f==="t")o.f=t.f;
  num("al",0,3);num("vo",0,3);num("p",0,200);num("u",.2,2);num("tr",0,1);num("sep",.3,3);num("e",.05,.4);num("w",.5,200);num("l",.5,200);num("cp",0,200);
  if(typeof t.cw==="string"&&t.cw&&t.cw.length<40)o.cw=t.cw;
  if(t.bajo==="u"||t.bajo==="d"||t.bajo==="l"||t.bajo==="r")o.bajo=t.bajo;
  if(t.cum==="h"||t.cum==="v")o.cum=t.cum;
  if(TECHO_LAM[t.lam])o.lam=t.lam;
  if(Array.isArray(t.lg))o.lg=TECHO_L.map(function(x){return x[1]}).filter(function(ft){return t.lg.indexOf(ft)>=0});
  if(Array.isArray(t.comb)&&t.comb.length&&t.comb.length<=8&&t.comb.every(function(ft){return TECHO_L.some(function(x){return x[1]===ft})}))o.comb=t.comb.slice();
  if(t.med)o.med=1;
  if(TECHO_PR.some(function(p){return p[0]===t.pr}))o.pr=t.pr;
  if(Array.isArray(t.lista)){var l=t.lista.filter(function(x){return typeof x==="string"&&x.length<40}).slice(0,40);if(l.length)o.lista=l}
  for(var k in o)return o;
  return null;
}
function techoArriba(s){return Math.ceil(s*20-1e-6)/20}
function techoPies(l){var i;for(i=0;i<TECHO_L.length;i++)if(Math.abs(TECHO_L[i][0]-l)<.005)return TECHO_L[i][1];return 0}
function techoDist(l){var o={};l.forEach(function(x){o[x]=1});return Object.keys(o).length}
/* los largos (traslapados) que cubren s metros gastando lo menos; cada junta cuenta como un poco de gasto.
   Si dos salen igual, se prefiere la de menos piezas y de un solo largo: es más fácil de comprar y de armar */
function techoCubre(s,ls,tr){
  var mejor=null,nmax=Math.ceil((s-tr)/Math.max(.3,ls[0]-tr))+1,sel=[];
  (function rec(i0,sum){
    var cubre=sum-(sel.length-1)*tr,costo=sum+.15*(sel.length-1),i,d;
    if(sel.length&&cubre>=s-1e-6){
      d=techoDist(sel);
      if(!mejor||costo<mejor.c-1e-6||costo<mejor.c+1e-6&&(sel.length<mejor.p.length||sel.length===mejor.p.length&&d<mejor.d))mejor={c:costo,p:sel.slice(),d:d};
      return;
    }
    if(sel.length>=nmax)return;
    for(i=i0;i<ls.length;i++){sel.push(ls[i]);rec(i,sum+ls[i]);sel.pop()}
  })(0,0);
  return mejor?mejor.p:[];
}
/* todas las maneras de armar una tira de largo s con los largos que hay, sin ninguna lámina de sobra, de la que menos gasta a la que más */
function techoCombos(s,ls,tr){
  var out=[],sel=[];
  (function rec(i0,sum){
    var cubre=sum-(sel.length-1)*tr,i;
    if(sel.length&&cubre>=s-1e-6){
      if(sel.length===1||sel.every(function(l){return cubre-l+tr<s-1e-6}))out.push({ls:sel.slice(),c:sum+.15*(sel.length-1)});
      return;
    }
    if(sel.length>=4)return;
    for(i=i0;i<ls.length;i++){sel.push(ls[i]);rec(i,sum+ls[i]);sel.pop()}
  })(0,0);
  return out.sort(function(x,y){return Math.abs(x.c-y.c)>1e-6?x.c-y.c:x.ls.length-y.ls.length||techoDist(x.ls)-techoDist(y.ls)}).slice(0,6);
}
/* con una tienda escogida, el automático es la tira más barata que ahí tenga precio en todos sus largos (null: la que menos gasta) */
function techoBarata(s,ls,cfg){
  var T=TECHO_PR.filter(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})[0],mejor=null;
  if(!T)return null;
  techoCombos(s,ls,cfg.tr).forEach(function(k){
    var q=k.ls.reduce(function(a,l){var v=T[3][techoPies(l)];return a+(v||1e9)},0);
    if(q<1e9&&(!mejor||q<mejor.q-1e-6))mejor={q:q,ls:k.ls};
  });
  return mejor&&mejor.ls;
}
function techoEnCost(a,b,sep){return Math.ceil(a/sep-1e-6)*sep<=b+1e-6}     // ¿hay una costanera entre a y b? (medidos desde la canal, sobre la lámina)
function techoPerms(a){
  if(a.length<2)return[a.slice()];
  var out=[],ya={};
  a.forEach(function(x,i){if(ya[x])return;ya[x]=1;techoPerms(a.slice(0,i).concat(a.slice(i+1))).forEach(function(p){out.push([x].concat(p))})});
  return out;
}
/* las láminas de una tira de largo s, de la canal (abajo) hacia la cumbrera (arriba), cada una con el tramo a–b que cubre.
   El traslape queda parejo y se ordenan para que, en lo posible, cada traslape caiga sobre una costanera */
function techoTira(s,ls,sep){
  if(ls.length<2)return ls.map(function(l){return{l:l,a:0,b:s}});
  var best=null;
  techoPerms(ls.slice().sort(function(x,y){return x-y})).forEach(function(p){
    var ov=(p.reduce(function(a,c){return a+c},0)-s)/(p.length-1),x=0,pz=[],ok=0;
    p.forEach(function(l,i){var q={l:l,a:x,b:x+l};if(i&&techoEnCost(q.a,pz[i-1].b,sep))ok++;pz.push(q);x+=l-ov});
    if(!best||ok>best.ok)best={ok:ok,pz:pz};
  });
  return best.pz;
}
/* de las columnas que hay que cubrir salen las láminas; de una larga se sacan dos pedazos cortos si así se gasta menos.
   comb: la combinación que se escogió para cada tira. Cada columna queda con sus pedazos (pz) */
function techoAparta(cols,ls,tr,med,comb,sep){
  var out=[],cortes=0,bins=[],max=ls[ls.length-1];
  if(med){
    cols.forEach(function(c){
      var n=c.s<=6.1?1:Math.ceil((c.s-tr)/(6.1-tr)-1e-9),l=techoArriba(n>1?(c.s+(n-1)*tr)/n:c.s),t=[],i;
      for(i=0;i<n;i++){t.push(l);out.push(l)}
      c.pz=techoTira(c.s,t,sep);
    });
    return{l:out,cortes:0};
  }
  var alcanza=comb?comb.reduce(function(a,c){return a+c},0)-(comb.length-1)*tr:0;
  function justa(s){return ls.filter(function(z){return z>=s-1e-6})[0]}
  cols.slice().sort(function(a,b){return b.s-a.s}).forEach(function(c){
    var s=c.s,t;
    if(comb&&alcanza>=s-1e-6){out=out.concat(comb);c.pz=techoTira(s,comb,sep);return}
    if(s>max+1e-6){t=techoCubre(s,ls,tr);out=out.concat(t);c.pz=techoTira(s,t,sep);return}
    var best=-1,i;for(i=0;i<bins.length;i++)if(bins[i].libre>=s-1e-6&&(best<0||bins[i].libre<bins[best].libre))best=i;
    if(best<0)bins.push({libre:max-s,p:[c]});else{bins[best].libre-=s;bins[best].p.push(c)}
  });
  bins.forEach(function(b){
    var usado=b.p.reduce(function(a,c){return a+c.s},0),una=justa(usado),sueltas=b.p.map(function(c){return justa(c.s)}),suma=sueltas.reduce(function(a,c){return a+c},0),corta=suma>una+1e-6;
    if(!corta)out=out.concat(sueltas);else{out.push(una);cortes+=b.p.length-1}
    b.p.forEach(function(c,i){c.pz=[{l:corta?una:sueltas[i],a:0,b:c.s,corta:corta&&b.p.length>1}]});
  });
  return{l:out,cortes:cortes};
}
function techoCalc(cfg,W,L){
  var a=cfg.f==="t"?cfg.vo:cfg.al,A=W+2*a,B=L+2*a,p=cfg.p/100,f=Math.sqrt(1+p*p),C={forma:cfg.f,W:W,L:L,A:A,B:B,al:a,p:p,planos:[]};
  if(cfg.f==="t"){
    var vol=A*B*cfg.e*1.05,fe=((Math.floor(B/.2)+1)*A+(Math.floor(A/.2)+1)*B)*1.08;
    C.area=A*B;C.e=cfg.e;C.vol=vol;C.cemento=Math.ceil(vol*8.5-1e-6);C.arena=vol*.5;C.piedrin=vol*.75;C.hierro=Math.ceil(fe/6-1e-6);C.alambre=Math.ceil(fe*.56*2.2046*.02);
    return C;
  }
  var bajo=cfg.bajo||(A>=B-.005?"d":"r"),cum=cfg.cum||(A>=B-.005?"h":"v"),run=Math.min(A,B)/2;
  C.bajo=bajo;C.cum=cum;C.run=run;
  function plano(lado,E,R,prof,pp){var q=pp>0?pp:p;C.planos.push({lado:lado,E:E,R:R,prof:prof,p:q,f:Math.sqrt(1+q*q),juntas:[]})}
  if(cfg.f==="1"){
    var hz=bajo==="u"||bajo==="d",R1=hz?B:A;
    plano(bajo,hz?A:B,R1,function(){return R1});
  }else if(cfg.f==="2"){
    /* la cumbrera al centro, o corrida: las dos paredes quedan parejas, el lado largo lleva la pendiente pedida y el corto queda más empinado */
    var E2=cum==="h"?A:B,tot=cum==="h"?B:A,c1=cfg.cp>0&&a+cfg.cp<tot-.3?a+cfg.cp:tot/2,c2=tot-c1,sube=p*Math.max(c1,c2);
    C.cumPos=c1;C.corrida=Math.abs(c1-c2)>.02;
    var r1_=function(){return c1},r2_=function(){return c2};
    plano(cum==="h"?"u":"l",E2,c1,r1_,sube/c1);plano(cum==="h"?"d":"r",E2,c2,r2_,sube/c2);
  }else{
    [["u",A],["d",A],["l",B],["r",B]].forEach(function(q){var E=q[1];plano(q[0],E,run,function(x){return Math.max(0,Math.min(x,E-x,run))})});
  }
  var T=TECHO_LAM[cfg.lam]||TECHO_LAM.ond,u=cfg.lam==="otra"?cfg.u:T.u,sep=cfg.sep>0?cfg.sep:T.sep,cols=[];
  C.u=u;C.sep=sep;C.min=T.min;
  C.planos.forEach(function(P){
    var n=Math.max(1,Math.ceil(P.E/u-1e-6)),i,x0,x1,s,c;P.n=n;P.cols=[];
    for(i=0;i<n;i++){x0=i*u;x1=Math.min(P.E,(i+1)*u);s=P.prof(clamp(P.E/2,x0,x1))*P.f;if(s>.01){c={x0:x0,x1:x1,s:s,pz:[]};P.cols.push(c);cols.push(c)}}
  });
  var ls=TECHO_L.filter(function(x){return cfg.lg.indexOf(x[1])>=0}).map(function(x){return x[0]});
  if(!ls.length)ls=[3.05];
  var parejo=cfg.f==="1"||cfg.f==="2",pareja=parejo&&!C.corrida,comb=null;      // a una y a dos aguas al centro todas las tiras miden igual: se puede escoger cómo armarlas
  if(pareja&&!cfg.med&&cfg.comb)comb=cfg.comb.map(function(ft){return TECHO_L.filter(function(x){return x[1]===ft})[0][0]});
  if(pareja&&!cfg.med&&!comb&&cols.length)comb=techoBarata(cols[0].s,ls,cfg);
  var H=techoAparta(cols,ls,cfg.tr,!!cfg.med,comb,sep),cuenta={};
  C.ls=ls;C.fp=f;C.tira=pareja&&cols.length?cols[0].s:0;C.tr=cfg.tr;
  C.combNo=!!comb&&C.tira>comb.reduce(function(a,c){return a+c},0)-(comb.length-1)*cfg.tr+1e-6;
  if(parejo)C.planos.forEach(function(P){      // traslapes sin costanera debajo: hay que ponerles una
    var pz=P.cols.length&&P.cols[0].pz,j;
    if(pz)for(j=1;j<pz.length;j++)if(!techoEnCost(pz[j].a,pz[j-1].b,sep))P.juntas.push((pz[j].a+pz[j-1].b)/2);
  });
  C.juntas=C.planos[0].juntas;
  H.l.forEach(function(l){var k=l.toFixed(2);cuenta[k]=(cuenta[k]||0)+1});
  C.largos=Object.keys(cuenta).sort(function(x,y){return y-x}).map(function(k){return{l:+k,n:cuenta[k],ft:cfg.med?0:techoPies(+k)}});
  C.total=H.l.length;C.cortes=H.cortes;
  C.capoteM=cfg.f==="2"?C.planos[0].E:(cfg.f==="4"?Math.abs(A-B)+4*Math.sqrt(2*run*run+run*p*run*p):0);
  C.capote=C.capoteM>0?Math.ceil(C.capoteM/2.29-1e-6):0;
  var cm=0,torn=0,area=0;
  C.planos.forEach(function(P){
    var m=Math.ceil(P.R*P.f/sep-1e-6),k,d,len,nj=P.juntas.length;
    for(k=0;k<=m;k++){d=Math.min(P.R,k*sep/P.f);len=cfg.f==="4"?Math.max(0,P.E-2*d):P.E;cm+=len;if(len>.01)torn+=Math.ceil(len/u-1e-6)*T.torn}
    cm+=nj*P.E;torn+=nj*Math.ceil(P.E/u-1e-6)*T.torn;
    area+=cfg.f==="4"?0:P.E*P.R*P.f;
  });
  C.area=cfg.f==="4"?A*B*f:area;
  C.costanera=Math.ceil(cm*1.05/6-1e-6);
  C.tornillos=Math.ceil((torn+C.capote*8)/10)*10;
  C.canal=cfg.f==="1"?C.planos[0].E:(cfg.f==="2"?2*C.planos[0].E:2*(A+B));
  C.sube=cfg.f==="4"?p*run:C.planos[0].p*C.planos[0].R;
  return C;
}
function techoLargoTxt(x){return x.ft?x.ft+" pies ("+rmL(x.l)+" "+unAb()+")":"a la medida, de "+rmL(x.l)+" "+unAb()}
function techoPrecio(C,cfg){
  var T=TECHO_PR.filter(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})[0];
  if(!T||C.forma==="t"||!C.total)return null;
  var tot=0,falta=[];
  C.largos.forEach(function(x){var v=x.ft&&T[3][x.ft];if(v)tot+=v*x.n;else falta.push(x.ft?x.ft+" pies":"a la medida")});
  return{n:T[2],lam:tot,capote:C.capote*TECHO_CAPOTE,falta:falta};
}
/* lo que va a la Lista de materiales */
function techoBOM(){
  var t=S.techo,out=[],ya={};
  if(!t||!t.lista)return out;
  var lista=t.lista.slice();
  if(lista.indexOf("casa")>=0)ambList().forEach(function(z){if(rmRoofOn(z.r)&&lista.indexOf(z.r.id)<0)lista.push(z.r.id)});      // con el de la casa van los independientes
  lista.forEach(function(de){
    var uno=de==="casa"?null:de,H=techoHuella(uno);
    if(!H||uno&&ya[uno])return;
    var ts=uno?tsGrupo(uno):[];ts.forEach(function(x){ya[x]=1});      // dos ambientes con la misma agua: sus láminas se cuentan una vez
    var cfg=techoCfg(uno);
    if(!uno){if(cfg.w>0)H.W=cfg.w;if(cfg.l>0)H.L=cfg.l}
    var de2=uno?"techo de "+ts.map(function(x){var r=ambRoom(x);return"«"+((r&&r.n)||"Cuarto")+"»"}).join(" y "):"techo de toda la casa",C=techoCalc(cfg,H.W,H.L),k="obt"+de;
    function fila(i,q,d,nota){out.push({k:k+i,q:String(q),d:d+" · "+de2,r:nota||""})}
    if(C.forma==="t"){
      fila("c",C.cemento,"Cemento para la losa (saco)",rmA(C.area)+" "+rmAU()+" de "+Math.round(C.e*100)+" cm");
      fila("a",(Math.ceil(C.arena*10)/10)+" m³","Arena para la losa");
      fila("p",(Math.ceil(C.piedrin*10)/10)+" m³","Piedrín para la losa");
      fila("h",C.hierro,"Varilla de hierro 3/8\" de 6 m");
      fila("w",C.alambre+" lb","Alambre de amarre");
      return;
    }
    var T=TECHO_LAM[cfg.lam]||TECHO_LAM.ond;
    C.largos.forEach(function(x,i){fila("l"+i,x.n,"Lámina "+T.n.toLowerCase()+" "+techoLargoTxt(x))});
    if(C.capote)fila("k",C.capote,"Capote (caballete) de 8 pies",rmL(C.capoteM)+" "+unAb()+" de cumbrera"+(C.forma==="4"?" y limatones":""));
    fila("s",C.costanera,"Costanera de 6 m");
    fila("t",C.tornillos,"Tornillo para lámina con empaque");
  });
  return out;
}

/* ---------- el dibujo visto desde arriba: cada lámina en su lugar ---------- */
var TECHO_COL={6:"#fde68a",8:"#bbf7d0",10:"#bfdbfe",12:"#ddd6fe",14:"#fbcfe8",16:"#fed7aa",0:"#cbd5e1"};
var TECHO_NID=0;
function techoCol(l){return TECHO_COL[techoPies(l)]||TECHO_COL[0]}
function techoCorto(l){var ft=techoPies(l);return ft?ft+"'":rmL(l)}
function techoFig(C){
  var K=100,A=C.A*K,B=C.B*K,m=Math.max(A,B)*.11,fs=Math.max(A,B)*.045,sv=el(null,"svg",{class:"techof",viewBox:[-m,-m,A+2*m,B+2*m].map(f1).join(" "),role:"img","aria-label":"El techo visto desde arriba, con cada lámina en su lugar"});   // en centímetros
  function ln(x1,y1,x2,y2,cl,g){return el(g||sv,"line",{x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),class:cl})}
  function tx(x,y,t,rot,z,g){var a={x:f1(x),y:f1(y),class:"tht","text-anchor":"middle","dominant-baseline":"central",style:"font-size:"+f1(z||fs)+"px"};if(rot)a.transform="rotate("+rot+" "+f1(x)+" "+f1(y)+")";el(g||sv,"text",a,t)}
  function flecha(x1,y1,x2,y2){
    var an=Math.atan2(y2-y1,x2-x1),s=fs*.8;ln(x1,y1,x2,y2,"tha");
    ln(x2,y2,x2-s*Math.cos(an-.5),y2-s*Math.sin(an-.5),"tha");ln(x2,y2,x2-s*Math.cos(an+.5),y2-s*Math.sin(an+.5),"tha");
  }
  el(sv,"rect",{x:0,y:0,width:f1(A),height:f1(B),class:"thr"});
  /* un punto de un plano: x a lo largo de su alero, d hacia adentro (en metros) */
  function pt(lado,x,d){x*=K;d*=K;return lado==="u"?[x,d]:lado==="d"?[x,B-d]:lado==="l"?[d,x]:[A-d,x]}
  function caja(lado,x0,x1,d0,d1,g,at){
    var a=pt(lado,x0,d0),b=pt(lado,x1,d1),r={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])},k;
    var q={x:f1(r.x),y:f1(r.y),width:f1(r.w),height:f1(r.h)};for(k in at)q[k]=at[k];
    el(g,"rect",q);return r;
  }
  var fz=Math.min(fs*.8,C.u*K*.46);
  C.planos.forEach(function(P){
    var g=el(sv,"g",{});
    if(C.forma==="4"){      // a cuatro aguas las láminas de las orillas se cortan en diagonal
      var id="thclip"+(++TECHO_NID),mx=Math.min(C.run,P.E/2);
      el(el(sv,"clipPath",{id:id}),"polygon",{points:[[0,0],[P.E,0],[P.E-mx,mx],[mx,mx]].map(function(q){var z=pt(P.lado,q[0],q[1]);return f1(z[0])+","+f1(z[1])}).join(" ")});
      g.setAttribute("clip-path","url(#"+id+")");
    }
    P.cols.forEach(function(c){
      c.pz.forEach(function(q){
        var at={class:"thl",fill:techoCol(q.l),"data-l":techoCorto(q.l)};if(q.corta)at["stroke-dasharray"]="5 3";
        caja(P.lado,c.x0,c.x1,q.a/P.f,q.b/P.f,g,at);
      });
      var j,a,b;
      for(j=1;j<c.pz.length;j++){      // el traslape: la de arriba monta sobre la de abajo
        a=c.pz[j].a/P.f;b=c.pz[j-1].b/P.f;
        caja(P.lado,c.x0,c.x1,a,b,g,{class:"tho"});
        var p0=pt(P.lado,c.x0,a),p1=pt(P.lado,c.x1,a);ln(p0[0],p0[1],p1[0],p1[1],"thj",g);
        p0=pt(P.lado,c.x0,b);p1=pt(P.lado,c.x1,b);ln(p0[0],p0[1],p1[0],p1[1],"thh",g);
      }
      c.pz.forEach(function(q,i){      // el largo, en medio de lo que se ve de cada lámina
        var d0=i?c.pz[i-1].b:0,d1=i+1<c.pz.length?c.pz[i+1].a:q.b,t=techoCorto(q.l),
          a=pt(P.lado,c.x0,d0/P.f),b=pt(P.lado,c.x1,d1/P.f),w=Math.abs(b[0]-a[0]),hh=Math.abs(b[1]-a[1]),z=Math.min(fz,w/(t.length*.62));
        if(z>=fz*.72&&hh>=z*1.15)tx((a[0]+b[0])/2,(a[1]+b[1])/2,t,0,z,g);
      });
    });
    var x=C.u*Math.max(1,Math.round(P.E/C.u/2)),pr=P.prof(x),f0=pt(P.lado,x,pr*.66),f2=pt(P.lado,x,pr*.34);
    if(pr>.3)flecha(f0[0],f0[1],f2[0],f2[1]);
    var a=pt(P.lado,0,0),b=pt(P.lado,P.E,0);ln(a[0],a[1],b[0],b[1],"the");
  });
  if(C.forma==="2"){var cq=C.cumPos*K;if(C.cum==="h")ln(0,cq,A,cq,"thk");else ln(cq,0,cq,B,"thk")}
  if(C.forma==="4"){
    var r=C.run*K,p1=A>=B?[r,B/2]:[A/2,r],p2=A>=B?[A-r,B/2]:[A/2,B-r];
    ln(p1[0],p1[1],p2[0],p2[1],"thk");
    (A>=B?[[0,0,p1],[0,B,p1],[A,0,p2],[A,B,p2]]:[[0,0,p1],[A,0,p1],[0,B,p2],[A,B,p2]]).forEach(function(q){ln(q[0],q[1],q[2][0],q[2][1],"thk")});
  }
  if(C.al>0)el(sv,"rect",{x:f1(C.al*K),y:f1(C.al*K),width:f1(C.W*K),height:f1(C.L*K),class:"thm"});
  if(C.forma==="t")tx(A/2,B/2,"Losa "+rmA(C.area)+" "+rmAU());
  tx(A/2,-m*.45,rmL(C.A)+" "+unAb());tx(-m*.45,B/2,rmL(C.B)+" "+unAb(),-90);
  return sv;
}
/* una tira de lado: de la canal a la cumbrera, con cada lámina, el traslape y las costaneras (a una y dos aguas) */
function techoTiraFig(C,i){
  var P=C.planos[i||0],pz=P.cols[0].pz,s=P.cols[0].s,W=640,sep=C.sep,sv=el(null,"svg",{class:"techot",viewBox:"0 0 "+W+" 184",role:"img","aria-label":"Una tira de láminas, de la canal a la cumbrera"});
  function X(d){return 26+d/s*(W-52)}
  function tx(x,y,t,o){o=o||{};el(sv,"text",{x:f1(x),y:f1(y),class:"tht","text-anchor":o.a||"middle","dominant-baseline":"central",style:"font-size:"+(o.z||17)+"px"+(o.c?";fill:"+o.c:"")},t)}
  function ln(x1,y1,x2,y2,cl){el(sv,"line",{x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),class:cl})}
  function lamY(i){return i%2?36:64}
  pz.forEach(function(q,i){
    var at={x:f1(X(q.a)),y:lamY(i),width:f1(X(Math.min(q.b,s))-X(q.a)),height:28,rx:3,class:"thl",fill:techoCol(q.l)};if(q.corta)at["stroke-dasharray"]="5 3";
    el(sv,"rect",at);
    var ft=techoPies(q.l),lugar=pz.length<2?"":(i===0?" · abajo":(i===pz.length-1?" · arriba":" · en medio"));
    tx((X(q.a)+X(q.b))/2,lamY(i)+15,(ft?ft+" pies":rmL(q.l)+" "+unAb())+lugar);
  });
  var j,a,b;
  for(j=1;j<pz.length;j++){
    a=pz[j].a;b=pz[j-1].b;
    el(sv,"rect",{x:f1(X(a)),y:30,width:f1(X(b)-X(a)),height:68,class:"tho"});
    tx(clamp((X(a)+X(b))/2,92,W-92),14,"traslape "+lenTextM(b-a),{z:16});
  }
  ln(X(0),100,X(s),100,"thm");
  var marcas=[],k;for(k=0;k*sep<s-.12;k++)marcas.push(k*sep);marcas.push(s);
  marcas.forEach(function(d,i){
    el(sv,"rect",{x:f1(X(d)-5),y:101,width:10,height:10,class:"thp"});
    if(i<marcas.length-1||X(d)-X(marcas[i-1])>44)tx(X(d),126,i?rmL(d):"0",{z:15,c:"#667089"});
  });
  P.juntas.forEach(function(d){el(sv,"rect",{x:f1(X(d)-6),y:101,width:12,height:12,class:"thp thpx"});tx(X(d),126,"+"+rmL(d),{z:15,c:"#c2410c"})});
  tx(X(0)-2,148,"◀ canal",{a:"start",z:16});tx(X(s)+2,148,"cumbrera ▶",{a:"end",z:16});
  ln(X(0),168,X(s),168,"tha");ln(X(0),162,X(0),174,"tha");ln(X(s),162,X(s),174,"tha");
  el(sv,"rect",{x:W/2-92,y:158,width:184,height:20,fill:"#f8f9fc"});
  tx(W/2,168,"la tira mide "+lenTextM(s),{z:16});
  return sv;
}
/* los colores de cada largo y cuántas de cada uno */
function techoLeyenda(C){
  var d=h("div",{class:"thley"});
  C.largos.forEach(function(x){d.appendChild(h("span",null,[h("i",{style:"background:"+techoCol(x.l)}),(x.ft?x.ft+" pies":rmL(x.l)+" "+unAb())+" × "+x.n]))});
  if(C.planos.some(function(P){return P.cols.some(function(c){return c.pz.length>1})}))d.appendChild(h("span",null,[h("i",{class:"o"}),"traslape"]));
  if(C.cortes)d.appendChild(h("span",null,[h("i",{class:"c"}),"se corta"]));
  return d;
}
/* las maneras de armar cada tira, para escoger la que convenga */
function techoElegir(C,cfg,set){
  var n=C.planos.reduce(function(a,P){return a+P.cols.length},0),pr=TECHO_PR.filter(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})[0],
    usa=C.planos[0].cols[0].pz.map(function(q){return techoPies(q.l)}).sort().join("+"),box=h("div",{class:"thcombs",role:"group","aria-label":"Cómo armar cada tira"});
  techoCombos(C.tira,C.ls,cfg.tr).forEach(function(k){
    var fts=k.ls.map(techoPies),cuenta={},total=0,falta=false,de=[],on=fts.slice().sort().join("+")===usa;
    fts.forEach(function(ft){cuenta[ft]=(cuenta[ft]||0)+n;if(pr&&pr[3][ft])total+=pr[3][ft]*n;else falta=true});
    Object.keys(cuenta).sort(function(a,b){return b-a}).forEach(function(ft){de.push(cuenta[ft]+" de "+ft+"'")});
    var sum=k.ls.reduce(function(a,c){return a+c},0),sobra=sum-(k.ls.length-1)*cfg.tr-C.tira;
    var det=de.join(" y ")+(k.ls.length>1?" · traslape "+lenTextM(cfg.tr+sobra/(k.ls.length-1)):" · sobra "+lenTextM(Math.max(0,sobra))+" por lámina")+(pr?(falta?" · sin precio":" · Q "+total.toFixed(2)):"");
    var b=h("button",{type:"button",class:"thcomb"+(on?" on":""),"aria-pressed":on?"true":"false"},[h("b",{text:fts.map(function(ft){return ft+"'"}).join(" + ")}),h("span",{text:det})]);
    b.addEventListener("click",function(){set("comb",fts)});
    box.appendChild(b);
  });
  return box;
}

var TECHO_LADO={u:"arriba",d:"abajo",l:"la izquierda",r:"la derecha"};
/* dónde va la cumbrera: al centro, sobre una pared de adentro o a la medida */
function techoCumbreraUI(c,H,C,cfg,largo,paint){
  var tot=C.cum==="h"?H.L:H.W,lado=C.cum==="h"?"arriba":"la izquierda",cur=cfg.cp>0?cfg.cp:0,sw=(S.techo&&S.techo.cw)||"";
  function pon(id,p){
    var s=S.techo||{},t={},k;for(k in s)if(k!=="cw"&&k!=="cp")t[k]=s[k];
    if(id)t.cw=id;else if(p>0)t.cp=p;
    if(!t.f)t.f="2";
    S.techo=t;commit();render();paint();
  }
  function chip(txt,on,fn){var b=h("button",{type:"button",class:"sdchip"+(on?" on":""),"aria-pressed":on?"true":"false",text:txt});b.addEventListener("click",fn);return b}
  var pz=techoParedes(H,C.cum),chips=[chip("Al centro ("+rmL(tot/2)+" "+unAb()+")",!cur,function(){pon("",0)})];
  pz.forEach(function(q){
    var w=wallOf(q.id),on=cur>0&&(sw===q.id||!sw&&Math.abs(cur-q.p)<.01);
    chips.push(chip("Pared "+(w?frNombre(w):"")+" ("+rmL(q.p)+" "+unAb()+")",on,function(){pon(q.id,0)}));
  });
  c.appendChild(h("div",{class:"sec",text:"La cumbrera va…"}));
  c.appendChild(h("div",{class:"sdchips thcumb"},chips));
  c.appendChild(h("div",{class:"sdrow techor"},[largo("Desde "+lado,cur||tot/2,function(n){pon("",Math.abs(n-tot/2)<.02?0:n)},.4,Math.max(.4,tot-.4))]));
  c.appendChild(h("p",{class:"fine",text:"Medido desde la orilla de afuera de la pared de "+lado+"."}));
}
/* ---------- la pestaña «Techo» de Ambientes ---------- */
function techoTab(c,inf,paint){
  var uno=TQ.solo?inf.r.id:null,H=techoHuella(uno);
  var ts=tsGrupo(inf.r.id),tsn=ts.map(function(x){var r=ambRoom(x);return"«"+((r&&r.n)||"Cuarto")+"»"});
  c.appendChild(mkSeg("Techo de",[["casa","Toda la casa"],["uno",ts.length>1?tsn.join(" + "):"Solo "+tsn[0]]],TQ.solo?"uno":"casa",function(v){TQ.solo=v==="uno";paint()},"thseg"));
  if(!H){c.appendChild(h("p",{class:"sdi",text:"Todavía no hay paredes para techar."}));return}
  var cfg=techoCfg(uno),manual=!uno&&(cfg.w>0||cfg.l>0);
  if(!uno){if(cfg.w>0)H.W=cfg.w;if(cfg.l>0)H.L=cfg.l}
  if(uno&&inf.r.ex)c.appendChild(h("p",{class:"sdi",text:"Este ambiente está marcado como exterior: aquí se calcula por si lo vas a techar."}));
  else if(uno&&!rmRoofOn(inf.r))c.appendChild(h("p",{class:"sdi",text:"Va corrido con el techo de la casa. Si aquí escoges 1, 2 o 4 aguas, queda aparte."}));
  else if(!uno){
    var ap=ambList().filter(function(z){return rmRoofOn(z.r)}).map(function(z){return"«"+(z.r.n||"Cuarto")+"»"});
    if(ap.length)c.appendChild(h("p",{class:"sdi",text:"Sin "+ap.join(", ")+": "+(ap.length>1?"van":"va")+" con techo aparte."}));
  }
  var C=techoCalc(cfg,H.W,H.L),propio=uno&&!inf.r.ex;
  function set(k,v){techoSet(k,v);render();paint()}
  /* la forma y la pendiente: del cuarto si es uno solo, del techo de la casa si no */
  function cuarto(fn){
    var r=ambRoom(uno),q=ambList().filter(function(z){return z.r.id===uno})[0];
    if(!r||!q)return;
    var g=tsGrupo(uno);
    fn(r,q);tsAcomoda(uno,g);commit();render();paint();
  }
  function alto(r,q,p){r.hb=Math.round(clamp(rmHt(r)+techoRun(q,r.tk,r.td)*p/100,1,12)*1000)/1000}
  c.appendChild(mkSeg("Forma",[["1","1 agua"],["2","2 aguas"],["4","4 aguas"],["t","Terraza"]],cfg.f,function(v){
    if(!propio){set("f",v);return}
    cuarto(function(r,q){
      if(v==="t"){delete r.tk;delete r.hb;delete r.td;return}
      r.tk=v==="4"?3:+v;
      if(r.tk===3||(r.tk===2&&(r.td|0)>1))delete r.td;
      alto(r,q,cfg.f==="t"?20:cfg.p);
    });
  },"thseg"));
  var cab=h("div",{class:"techon"});
  if(C.forma==="t")cab.appendChild(h("div",null,[h("b",{text:C.cemento+" sacos de cemento"}),h("span",{text:"losa de "+rmA(C.area)+" "+rmAU()+" · "+C.hierro+" varillas de 3/8\""})]));
  else cab.appendChild(h("div",null,[h("b",{text:C.total+(C.total===1?" lámina":" láminas")}),h("span",{text:C.largos.map(function(x){return x.n+" de "+(x.ft?x.ft+" pies":rmL(x.l)+" "+unAb())}).join(" · ")})]));
  c.appendChild(cab);
  c.appendChild(techoFig(C));
  if(C.forma!=="t"){
    c.appendChild(techoLeyenda(C));
    c.appendChild(h("p",{class:"fine",text:"Azul: canal (alero). Naranja: cumbrera y limatones. Las flechas van hacia donde corre el agua. Punteado: las paredes. En cada traslape la lámina de arriba monta sobre la de abajo."}));
  }
  if(C.tira){
    c.appendChild(h("div",{class:"sec",text:"Una tira, de la canal a la cumbrera"}));
    c.appendChild(techoTiraFig(C));
    var np=C.planos[0].cols[0].pz.length,mx=C.ls[C.ls.length-1];
    c.appendChild(h("p",{class:"fine",text:(np>1?"La tira mide "+lenTextM(C.tira)+(C.tira>mx+1e-6?" y la lámina más larga que marcaste es de "+techoPies(mx)+" pies ("+lenTextM(mx)+")":"")+", así que van "+np+" traslapadas. ":"")+
      "Los cuadritos son las costaneras, medidas desde la canal."+(C.juntas.length?" La naranja (+) es una más, para que el traslape no quede en el aire: ya va contada.":"")}));
    if(!cfg.med&&np){
      c.appendChild(h("div",{class:"sec",text:"Cómo armar cada tira (toca para cambiar)"}));
      if(C.combNo)c.appendChild(h("p",{class:"sdi armwarn",text:"La combinación que habías escogido ya no alcanza: se usa la que menos gasta."}));
      c.appendChild(techoElegir(C,cfg,set));
    }
  }else if(C.corrida)C.planos.forEach(function(P,i){
    if(!P.cols.length)return;
    c.appendChild(h("div",{class:"sec",text:"Lado de "+TECHO_LADO[P.lado]+": tira de "+lenTextM(P.cols[0].s)+" · "+Math.round(P.p*100)+" %"}));
    c.appendChild(techoTiraFig(C,i));
  });
  function largo(lab,val,fn,min,max){
    return armNum(lab+" ("+unAb()+")",val,function(v){var n=parseLen(v);if(n!=null&&n>=min&&n<=max)fn(Math.round(n*1000)/1000);else{toast("Va de "+lenTextM(min)+" a "+lenTextM(max));paint()}},lab);
  }
  if(!uno){
    c.appendChild(h("div",{class:"sdrow techor"},[largo("Ancho por fuera",H.W,function(n){set("w",n)},.5,200),largo("Largo por fuera",H.L,function(n){set("l",n)},.5,200)]));
    if(manual)c.appendChild(h("div",{class:"sdrow"},[mkBtn("Usar las medidas del plano","mini",function(){var t={},s=S.techo||{},k;for(k in s)if(k!=="w"&&k!=="l")t[k]=s[k];S.techo=t;commit();paint()},"Volver a las medidas de los cuartos")]));
  }else c.appendChild(h("p",{class:"sdi",text:"Por fuera: "+rmL(H.W)+" × "+rmL(H.L)+" "+unAb()+"."}));
  var fila=[C.forma==="t"?largo("Voladizo",cfg.vo,function(n){set("vo",n)},0,3):largo("Alero",cfg.al,function(n){set("al",n)},0,3)];
  if(C.forma==="t")fila.push(obraNum("Grueso de la losa (cm)",cfg.e*100,function(n){if(n>=5&&n<=40)set("e",n/100);else paint()}));
  else fila.push(obraNum("Pendiente (%)",cfg.p,function(n){
    if(!(n>=1&&n<=200)){toast("La pendiente va de 1 a 200 %");paint();return}
    if(!propio){set("p",n);return}
    cuarto(function(r,q){alto(r,q,n)});
  }));
  c.appendChild(h("div",{class:"sdrow techor"},fila));
  if(C.forma!=="t"){
    c.appendChild(h("p",{class:"fine",text:C.corrida?"Con la cumbrera corrida y las dos paredes a la misma altura, sube "+rmL(C.sube)+" "+unAb()+": el lado de "+C.planos.map(function(P){return TECHO_LADO[P.lado]+" queda al "+Math.round(P.p*100)+" %"}).join(" y el de ")+".":
      "Con "+Math.round(C.p*100)+" % sube "+rmL(C.sube)+" "+unAb()+(C.forma==="1"?" del lado bajo al alto.":" del alero a la cumbrera.")}));
    if(Math.round(C.p*100)<C.min)c.appendChild(h("p",{class:"sdi armwarn",text:"Con menos de "+C.min+" % de pendiente esa lámina suele filtrar agua: sube la pendiente o revisa su ficha."}));
    if(C.forma==="1")c.appendChild(mkSeg("El agua cae hacia",[["u","Arriba"],["d","Abajo"],["l","Izquierda"],["r","Derecha"]],C.bajo,function(v){
      if(!propio){set("bajo",v);return}
      cuarto(function(r,q){var p=cfg.p;r.td=["u","r","d","l"].indexOf(v);if(!r.td)delete r.td;alto(r,q,p)});
    },"thseg"));
    if(C.forma==="2")c.appendChild(mkSeg("Cumbrera",[["h","Horizontal ↔"],["v","Vertical ↕"]],C.cum,function(v){
      if(!propio){var st=S.techo||{},tt={},kk;for(kk in st)if(kk!=="cp"&&kk!=="cw")tt[kk]=st[kk];tt.cum=v;S.techo=tt;commit();render();paint();return}
      cuarto(function(r,q){var p=cfg.p;if(v==="v")r.td=1;else delete r.td;alto(r,q,p)});
    },"thseg"));
    if(C.forma==="2"&&C.planos.some(function(P){return P.p>.6&&P.p>C.p+.005}))c.appendChild(h("p",{class:"sdi armwarn",text:"Un lado queda muy empinado: acerca la cumbrera al centro."}));
    if(C.forma==="2"&&!uno)techoCumbreraUI(c,H,C,cfg,largo,paint);
    c.appendChild(mkSeg("Lámina",[["ond","Ondulada"],["tro","Troquelada"],["otra","Otra"]],cfg.lam,function(v){set("lam",v)},"thseg"));
    if(cfg.lam==="otra")c.appendChild(h("div",{class:"sdrow techor"},[largo("Ancho útil de la lámina",cfg.u,function(n){set("u",n)},.2,2)]));
    else c.appendChild(h("p",{class:"fine",text:"Ancho útil: "+rmL(C.u)+" "+unAb()+" (ya sin el traslape de lado)."}));
    c.appendChild(h("div",{class:"sec",text:"Largos que consigues"}));
    c.appendChild(h("div",{class:"sdrow thlg"},TECHO_L.map(function(x){
      var on=!cfg.med&&cfg.lg.indexOf(x[1])>=0;
      return mkTog(x[1]+" pies",on,function(){
        var lg=cfg.med?[]:cfg.lg.filter(function(ft){return ft!==x[1]});
        if(!on)lg.push(x[1]);
        if(!lg.length){toast("Deja al menos un largo");return}
        var s=S.techo||{},t={},k;for(k in s)if(k!=="med"&&!(k==="comb"&&s.comb.some(function(ft){return lg.indexOf(ft)<0})))t[k]=s[k];t.lg=lg;S.techo=t;commit();paint();
      },"Láminas de "+x[1]+" pies");
    }).concat([mkTog("A la medida",!!cfg.med,function(){set("med",cfg.med?0:1)},"Te las cortan al largo exacto, hasta 6.1 m")])));
    c.appendChild(h("div",{class:"sdrow techor"},[
      largo("Traslape de punta",cfg.tr,function(n){set("tr",n)},0,1),
      largo("Costanera cada",C.sep,function(n){set("sep",n)},.3,3)]));
  }
  var filas=C.forma==="t"?[
    ["Losa",rmA(C.area)+" "+rmAU()+" × "+Math.round(C.e*100)+" cm"],["Concreto (con 5 % más)",(Math.round(C.vol*100)/100)+" m³"],
    ["Cemento (sacos)","≈ "+C.cemento],["Arena","≈ "+(Math.ceil(C.arena*10)/10)+" m³"],["Piedrín","≈ "+(Math.ceil(C.piedrin*10)/10)+" m³"],
    ["Varillas 3/8\" de 6 m, cada 20 cm","≈ "+C.hierro],["Alambre de amarre","≈ "+C.alambre+" lb"]
  ]:C.largos.map(function(x){return["Láminas "+(x.ft?"de ":"")+techoLargoTxt(x),x.n]}).concat([
    C.capote?["Capote de 8 pies ("+(C.forma==="4"?"cumbrera y limatones":"cumbrera")+")",C.capote]:null,
    ["Costaneras de 6 m",C.costanera],["Tornillos con empaque","≈ "+C.tornillos],
    ["Área de techo",rmA(C.area)+" "+rmAU()],["Canal, si recoges el agua",rmL(C.canal)+" "+unAb()]
  ]);
  c.appendChild(obraTabla(filas));
  if(C.cortes)c.appendChild(h("p",{class:"fine",text:"Algunas láminas se cortan para sacar dos pedazos cortos"+(C.forma==="4"?" (las de los limatones)":"")+"."}));
  if(C.forma!=="t"){
    var sel=h("select",{"aria-label":"Precio de referencia"},[h("option",{value:"",text:"Sin precio"})].concat(TECHO_PR.filter(function(x){return x[1]===cfg.lam}).map(function(x){return h("option",{value:x[0],text:x[2]})})));
    sel.value=TECHO_PR.some(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})?cfg.pr:"";
    sel.addEventListener("change",function(){set("pr",sel.value)});
    if(cfg.lam!=="otra")c.appendChild(h("label",{class:"f armf"},["Precio de referencia",sel]));
    var P=techoPrecio(C,cfg);
    if(P){
      c.appendChild(obraTabla([["Láminas",P.falta.length&&!P.lam?"—":"Q "+P.lam.toFixed(2)],C.capote?["Capote","Q "+P.capote.toFixed(2)]:null,[P.falta.length?"Total SIN las de "+P.falta.join(" y "):"Total aproximado","Q "+(P.lam+P.capote).toFixed(2)]]));
      c.appendChild(h("p",{class:"fine",text:(P.falta.length?"Esa tienda no tiene precio anotado para "+P.falta.join(", ")+": quita ese largo arriba o pregúntalo. ":"")+"Precios vistos el 23/12/2026 en livinginguatemala.com: confírmalos en la tienda. No incluye costaneras ni tornillos."}));
    }
  }
  var de=uno||"casa",lst=(S.techo&&S.techo.lista)||[],en=lst.indexOf(de)>=0;
  c.appendChild(h("div",{class:"sdrow"},[mkTog("Sumar este techo a la Lista",en,function(){
    var l=en?lst.filter(function(x){return x!==de}):(de==="casa"?["casa"]:lst.filter(function(x){return x!=="casa"}).concat([de]));
    var s=S.techo||{},t={},k;for(k in s)if(k!=="lista")t[k]=s[k];if(l.length)t.lista=l;S.techo=t;commit();render();paint();
  },"Poner estas cantidades en la Lista de materiales")]));
  c.appendChild(h("p",{class:"fine",text:C.forma==="t"
    ?"Aproximado. Una losa la tiene que calcular quien sepa: grueso, hierro y sobre qué se apoya. No incluye formaleta ni impermeabilizante. Déjale 1 a 2 % de caída para que no se empoce el agua."
    :"Aproximado, sobre un rectángulo. Si la casa tiene forma de L, suma a la Lista cada parte por separado (elige «Solo» ese cuarto)."}));
}
/* abrir desde el plano: de toda la casa, o de un ambiente */
function techoOpen(id){TQ.solo=!!id;return ambOpen(id||null,"techo")}
