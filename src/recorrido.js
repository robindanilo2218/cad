/* ================= RECORRIDO: qué interruptor prende cada luz, circuitos desde el tablero y metros reales de tubo y cable =================
   Todo se calcula (no se guarda): sale de dónde pusiste el tablero, los interruptores, las luces y las tomas.
   Solo se guardan los enlaces que cambies a mano (S.links: interruptor → luces) y los ajustes (S.par).
   El tubo va por el techo (losa) en líneas rectas con vueltas en L y baja a cada caja de pared. Cada circuito sale del
   tablero, recorre sus cajas por el camino más corto (árbol de mínima longitud) y el interruptor cuelga de una luz suya. */
var REC_COL=["#0b8f8c","#d9730d","#7b2cbf","#c2185b","#2e7d32","#1565c0","#8a5a2b","#b8860b"];
/* altura (m) a la que queda la caja de equipos de pared; las luces de techo no bajan */
var REC_H={reg:0,apl:2,ref:2.4,emerg:2.2,ext:2.3,ac:2.2,ducha:2.1,cal:1.6,est:.5,bomba:.6,mot1:.6,mot3:.6,masa:.6,moli:.6,pica:.6,mezc:.6};
var REC_BRK={"15":"15 A","20":"20 A",d20:"20 A","30":"30 A","2p20":"2 polos 20 A","2p30":"2 polos 30 A","2p40":"2 polos 40 A","2p50":"2 polos 50 A"};
var REC_BRKS=["15","20","30","2p20","2p30","2p40","2p50"];   // pastillas que se pueden elegir a mano
var REC_CABS=["14","12","10","8","6"];                       // calibres THHN que se pueden elegir a mano
/* tipo de cable de un circuito (se elige a mano en S.cq[etiqueta].ct). Sin elegir es «hilo suelto»: hilos THHN sueltos por el tubo, tres por circuito.
   Los demás son un solo cable con forro y sus hilos juntos (2, 3 o 4): se compra por metro y se cuenta una vez por todo el recorrido.
   [clave, texto del botón, nombre en la lista, para qué] */
var CT_LIST=[["tsj","TSJ","TSJ","flexible con forro"],["enc","Encauchetado","encauchetado","uso rudo, forro de hule"],
  ["mul","Multiconductor","multiconductor","forro de PVC"],["mc","Armado MC","armado MC","con armadura metálica"],["otro","Otro…","",""]];
var CT_HILOS=[2,3,4];
function ctInfo(k){for(var i=0;i<CT_LIST.length;i++)if(CT_LIST[i][0]===k)return CT_LIST[i];return null}
function ctG(cab){return acoNom(cab).replace(/^#/,"")}
/* cómo se dice el cable de un circuito: «#12» (hilo suelto), «TSJ 3x12» o el nombre que escribiste */
function ctTxt(c){
  if(!c.ct)return"#"+c.cab;
  if(c.ct==="otro")return(c.cn||"otro tipo")+" #"+c.cab;
  var i=ctInfo(c.ct);return(i?i[2]:c.ct)+" "+(c.ch||3)+"x"+ctG(c.cab);
}
/* la clave de un cable con forro en la Lista: el mismo tipo, hilos y calibre se suman */
function ctKey(c){return c.ct+(c.ct==="otro"?"-"+(c.cn||"").toLowerCase().replace(/[^a-z0-9]+/g,"")+"-":"-"+(c.ch||3)+"-")+c.cab.replace("/","_")}

function recKind(t){
  if(t==="tab")return"tab";
  if(t==="sw"||t==="sw2"||t==="sw3")return"int";
  if(t==="t120"||t==="gfci"||t==="humo")return"toma";      // el detector de humo va en un circuito, sin interruptor
  if(t==="t240"||t==="ac"||t==="ducha"||t==="cal"||t==="est"||t==="bomba"||(SYMX[t]&&SYMX[t].mot))return"ded";
  if(t==="luz"||t==="apl"||t==="ref"||t==="emerg"||t==="lin"||t==="vent"||t==="ext")return"luz";
  return"";
}
function recPar(){
  var p=S.par||{};
  function n(v,d,lo,hi){v=Number(v);return(v>=lo&&v<=hi)?v:d}
  return{H:n(p.ht,2.6,2,6),hs:n(p.hs,1.2,.5,2.5),hc:n(p.hc,.4,0,2),hp:n(p.hp,1.5,.5,2.5),piso:p.pt==="p",
    nl:Math.round(n(p.nl,10,1,40)),nt:Math.round(n(p.nt,4,1,20)),use:p.rc!==0,show:!!p.rv,
    rg:p.rg===0?0:n(p.rg,15,3,200),      // rg: cada cuántos metros de tubo hace falta un registro (0 = no calcularlos)
    ab:p.ab===0?0:n(p.ab,1,.1,3),abm:Math.round(n(p.abm,2,1,6)),      // ab: una abrazadera cada tantos metros (0 = no contarlas) · abm: las que lleva cada tubo como mínimo
    tn:Math.round(n(p.tn,1,0,4)),cm:p.rm==="c"};      // tn: tornillos (y tarugos) por abrazadera · cm: se dibuja con el tubo (si no, solo las líneas de los circuitos)
}
/* largo de cada pieza de tubo (m) para contar piezas en la lista: 3 m es como se venden y se cambia en la Lista (S.par.tl) */
function tuboL(){var v=Number(S.par&&S.par.tl);return(v>=.5&&v<=12)?v:3}
/* tubos enteros que hay que comprar si cada tramo se corta de un tubo y los recortes se aprovechan (la pieza más larga primero) */
function tuboCortes(largo,runs){
  var p=[],libre=[];
  runs.forEach(function(L){while(L>largo+1e-6){p.push(largo);L-=largo}if(L>.15)p.push(L)});
  p.sort(function(a,b){return b-a});
  p.forEach(function(x){var i;for(i=0;i<libre.length;i++)if(libre[i]>=x-1e-6){libre[i]-=x;return}libre.push(largo-x)});
  return libre.length;
}
function tuboLTxt(){return String(Math.round(tuboL()*100)/100).replace(".",",")}
/* abrazaderas y ductos de una lista de tramos de tubo (los metros de cada uno): cada tramo (de caja a caja, cada bajada, la del tablero) se cuenta aparte;
   cada pieza de tubo lleva al menos P.abm abrazaderas y, en todo el tramo, una cada P.ab metros. Los ductos (piezas de tubo) salen del total, como en la Lista */
function recRuns(P,runs){
  var tl=tuboL(),m=0,abr=0;
  runs.forEach(function(L){
    if(!(L>.005))return;
    m+=L;
    if(P.ab>0)abr+=Math.max(P.abm*Math.ceil(L/tl-1e-9),Math.ceil(L/P.ab-1e-9));
  });
  return{m:m,duc:m>.005?Math.ceil(m/tl-1e-9):0,abr:abr};
}
/* los tramos de tubo de un circuito: de caja a caja, las bajadas a cada caja, la del tablero, la subida de otra hoja y los desvíos a los registros */
function recCircRuns(segs,dm,pd,rz,rx){
  var r=segs.map(function(q){return q.m});
  Object.keys(dm).forEach(function(k){r.push(dm[k])});
  r.push(pd,rz,rx);
  return r;
}
/* altura de la caja (m); null si va pegada al techo */
function recHeight(t,P,hov){
  if(hov!=null)return hov;                            // la altura que se le puso a mano a esa pieza
  var k=recKind(t);
  if(k==="int")return P.hs;
  if(k==="tab")return P.hp;
  if(t==="t120"||t==="gfci"||t==="t240"||t==="crr")return P.hc;
  return REC_H[t]!=null?REC_H[t]:null;
}
/* metros de tubo que bajan (o suben, si va por el piso) desde el tubo principal hasta la caja */
function recDrop(t,P,porPiso,hov,ch){
  var hh=recHeight(t,P,hov);if(hh==null)return 0;
  return porPiso?hh:Math.max(0,(ch!=null?ch:P.H)-hh);       // ch: el alto del techo en ese punto (si el cuarto tiene techo inclinado)
}
function recMan(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
/* para armar la ruta, llegar a una caja de registro que pusiste «cuesta» un poco menos: junta a las salidas de alrededor */
function recDist(a,b){return recMan(a,b)*(a.paso||b.paso?.75:1)}
function recLoad(s,v,refs){return{id:s.id,t:s.t,ref:refs[s.id]||"",h:v.i,ppm:v.ppm,px:s.x,py:s.y,x:s.x/v.ppm,y:s.y/v.ppm,hh:typeof s.ah==="number"?s.ah:null,ch:rmCeilAt(v.i,s.x,s.y),sy:s}}
function recRefKey(r){return String(r).replace(/\d+/,function(d){return("0000"+d).slice(-4)})}
function recRefs(list){
  var a=list.map(function(q){return q.ref}).sort(function(x,y){return recRefKey(x)<recRefKey(y)?-1:1});
  return a.length>4?a.slice(0,3).join(", ")+" y "+(a.length-3)+" más":a.join(", ");
}
function recM(x){return Math.round(x*10)/10}
function recNum(x){return String(Math.round(x*100)/100).replace(".",",")}

/* ---------- qué interruptor prende cada luz ---------- */
function recGroups(v,refs){
  var luces=[],sws=[];
  v.syms.forEach(function(s){
    if(s.on===0)return;
    var k=recKind(s.t);
    if(k==="luz")luces.push(recLoad(s,v,refs));else if(k==="int")sws.push(recLoad(s,v,refs));
  });
  var groups=[],gOf={},used={};
  /* los de 3 vías van de a dos: se emparejan los más cercanos y prenden las mismas luces */
  var s3=sws.filter(function(q){return q.t==="sw3"}),prs=[];
  for(var i=0;i<s3.length;i++)for(var j=i+1;j<s3.length;j++)prs.push([recMan(s3[i],s3[j]),i,j]);
  prs.sort(function(a,b){return a[0]-b[0]});
  prs.forEach(function(p){
    var a=s3[p[1]],b=s3[p[2]];if(used[a.id]||used[b.id])return;
    used[a.id]=used[b.id]=1;
    var g={sws:[a,b],luces:[],h:v.i};groups.push(g);gOf[a.id]=gOf[b.id]=g;
  });
  sws.forEach(function(q){if(!used[q.id]){var g={sws:[q],luces:[],h:v.i};groups.push(g);gOf[q.id]=g}});
  /* a mano (S.links) manda; lo demás se enlaza solo con el interruptor más cercano. «-» = luz sin interruptor */
  var man={};
  if(S.links)Object.keys(S.links).forEach(function(k){(S.links[k]||[]).forEach(function(id){man[id]=k})});
  var sueltas=[];
  luces.forEach(function(l){
    var sid=man[l.id],g=null;
    if(sid==="-"){sueltas.push(l);return}
    if(sid)g=gOf[sid]||null;
    if(!g&&sws.length){var best=1e18;sws.forEach(function(q){var d=recMan(l,q);if(d<best){best=d;g=gOf[q.id]}})}
    if(g)g.luces.push(l);else sueltas.push(l);
  });
  sueltas.forEach(function(l){groups.push({sws:[],luces:[l],h:v.i})});
  return groups;
}
function recCen(g){
  var a=g.luces.length?g.luces:g.sws,x=0,y=0;
  a.forEach(function(q){x+=q.x;y+=q.y});
  return{x:x/a.length,y:y/a.length};
}

/* ---------- repartir en circuitos: se recorre el árbol desde el tablero y se corta en pedazos parejos ---------- */
function recSplit(items,root,cap){
  var n=items.length;if(!n)return[];
  var W=0;items.forEach(function(it){W+=it.w});
  var k=Math.max(1,Math.ceil(W/cap)),tgt=Math.max(1,Math.ceil(W/k));
  var d=[],par=[],done=[],kids=[],i,j;
  for(i=0;i<=n;i++)kids.push([]);
  for(i=0;i<n;i++){d[i]=recMan(items[i],root);par[i]=n;done[i]=false}
  for(var c=0;c<n;c++){
    var b=-1;for(j=0;j<n;j++)if(!done[j]&&(b<0||d[j]<d[b]))b=j;
    done[b]=true;kids[par[b]].push(b);
    for(j=0;j<n;j++)if(!done[j]){var dd=recMan(items[j],items[b]);if(dd<d[j]){d[j]=dd;par[j]=b}}
  }
  var order=[];
  (function dfs(u){kids[u].forEach(function(q){order.push(q);dfs(q)})})(n);
  var out=[],cur=[],cw=0;
  order.forEach(function(q){
    var w=items[q].w;
    if(cur.length&&(cw+w>cap||cw>=tgt)){out.push(cur);cur=[];cw=0}
    cur.push(items[q]);cw+=w;
  });
  if(cur.length)out.push(cur);
  return out;
}

/* ---------- el recorrido de un circuito ---------- */
function recRoute(root,boxes,leaves){
  var nodes=[root].concat(boxes),n=nodes.length,edges=[],inT=[true],d=[],par=[],i,j;
  for(i=1;i<n;i++){d[i]=recDist(nodes[i],root);par[i]=0;inT[i]=false}
  for(var c=1;c<n;c++){
    var b=-1;for(j=1;j<n;j++)if(!inT[j]&&(b<0||d[j]<d[b]))b=j;
    inT[b]=true;edges.push({a:nodes[par[b]],b:nodes[b],leaf:false});
    for(j=1;j<n;j++)if(!inT[j]){var dd=recDist(nodes[j],nodes[b]);if(dd<d[j]){d[j]=dd;par[j]=b}}
  }
  leaves.forEach(function(lf){
    var cand=lf.near&&lf.near.length?lf.near:boxes,best=null,bd=1e18;
    cand.forEach(function(q){var dd=recMan(q,lf.sw);if(dd<bd){bd=dd;best=q}});
    edges.push({a:best||root,b:lf.sw,leaf:true});
  });
  return edges;
}
/* puntos (en px) de la ruta en L entre dos cajas: primero por el eje donde hay más distancia */
function recPath(a,b){
  var dx=b.px-a.px,dy=b.py-a.py;
  if(Math.abs(dx)<1.5||Math.abs(dy)<1.5)return[[a.px,a.py],[b.px,b.py]];
  return Math.abs(dx)>=Math.abs(dy)?[[a.px,a.py],[b.px,a.py],[b.px,b.py]]:[[a.px,a.py],[a.px,b.py],[b.px,b.py]];
}
/* ---------- registros: un tramo de tubo entre dos cajas más largo que «Registro cada» necesita una caja de paso donde se pueda jalar el cable.
   Si una luz de techo pasa cerca del recorrido (a REC_NEAR m o menos), su caja octagonal sirve de registro (el tubo entra y sale por ella);
   si no hay ninguna, se suma una caja de registro nueva. Cada registro cae donde los dos pedazos que quedan no pasen del límite. ---------- */
var REC_NEAR=1.5;
/* el punto más cercano a q (en m) de una línea quebrada pts (en m): su distancia y a cuántos metros del inicio cae */
function recNear(pts,q){
  var best=null,acc=0;
  for(var i=0;i<pts.length-1;i++){
    var a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.abs(dx)+Math.abs(dy),l2=dx*dx+dy*dy;
    var f=l2>0?Math.max(0,Math.min(1,((q.x-a[0])*dx+(q.y-a[1])*dy)/l2)):0;
    var x=a[0]+dx*f,y=a[1]+dy*f,d=Math.sqrt((q.x-x)*(q.x-x)+(q.y-y)*(q.y-y));
    if(!best||d<best.d)best={d:d,t:acc+L*f,x:x,y:y};
    acc+=L;
  }
  return best;
}
/* el punto a t metros del inicio de la línea quebrada (en m) */
function recAlong(pts,t){
  var acc=0;
  for(var i=0;i<pts.length-1;i++){
    var a=pts[i],b=pts[i+1],L=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
    if(t<=acc+L||i===pts.length-2){var f=L>0?Math.max(0,Math.min(1,(t-acc)/L)):0;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
    acc+=L;
  }
  return pts[0];
}
function recReg(R,P,h,segs,dm,pdr){
  var out={list:[],extra:0,nuevos:0,luz:0};
  if(!(P.rg>0))return out;
  var pp=R.ppm[h]||75,lim=P.rg;
  segs.forEach(function(sg,si){
    if(sg.sh)return;                                                            // el tubo compartido es de otro circuito: allá van sus registros
    var da=sg.a===""?pdr:(dm[sg.a]||0),db=dm[sg.b]||0,T=(sg.ln&&sg.v!=="t")?sg.m:sg.m+da+db;            // el tubo del tramo: bajada de la caja de salida, el recorrido y la bajada de la de llegada (por pared o piso, el tramo ya trae sus subidas)
    if(T<=lim+1e-9)return;
    var k=Math.ceil(T/lim-1e-9)-1;if(k<1)return;
    var pm=sg.pts.map(function(q){return[q[0]/pp,q[1]/pp]});
    var gap=T/(k+1),sl=(lim-gap)/(k>1?2:1),usadas={};                         // sl: cuánto se puede correr cada registro sin que un pedazo pase del límite
    for(var i=1;i<=k;i++){
      var ctr=gap*i,best=null,bp=0;
      R.lz.forEach(function(q){
        if(q.h!==h||q.id===sg.a||q.id===sg.b||usadas[q.id])return;
        var w=recNear(pm,q);
        if(w.d>REC_NEAR+1e-9)return;
        var t=da+w.t;
        if(Math.abs(t-ctr)>sl+1e-9)return;
        var pr=q.sy.rg==="s"?1:0;                                               // primero la que marcaste con «Sí»
        if(!best||pr>bp||(pr===bp&&(w.d<best.d-1e-9||(Math.abs(w.d-best.d)<1e-9&&Math.abs(t-ctr)<Math.abs(best.t-ctr))))){best={q:q,d:w.d,t:t,x:w.x,y:w.y};bp=pr}
      });
      if(best){
        usadas[best.q.id]=1;out.luz++;out.extra+=2*best.d;                       // el tubo se desvía hasta la luz y vuelve
        out.list.push({si:si,luz:best.q.id,ref:best.q.ref,d:best.d,px:best.x*pp,py:best.y*pp,lx:best.q.px,ly:best.q.py});
      }else{
        var pu=recAlong(pm,Math.max(0,Math.min(sg.m,ctr-da)));out.nuevos++;
        out.list.push({si:si,luz:"",ref:"",d:0,px:pu[0]*pp,py:pu[1]*pp});
      }
    }
  });
  return out;
}
/* altura (m) de una caja del recorrido para un tramo por pared o piso: la del tablero, la suya o, si va pegada al techo, la del techo */
function recEH(P,q,pn){
  if(!q.id)return pn.hh!=null?pn.hh:P.hp;
  var hh=recHeight(q.t,P,q.hh);return hh==null?(q.ch!=null?q.ch:P.H):hh;
}
/* cuánto más largo es un tubo que va por un techo inclinado que su largo en el plano: en cada recta se suma la hipotenusa (largo, diferencia de alto del techo) */
function recSlope(P,e,pts){
  var a=e.a,b=e.b,ha=a.h!=null?a.h:a.hj,hb=b.h!=null?b.h:b.hj,pp=a.ppm||b.ppm,i,L,h0,h1,d,ex=0;
  if(ha==null||ha!==hb||!(pp>0)||!rmRoofTable(ha))return 0;
  for(i=0;i<pts.length-1;i++){
    L=(Math.abs(pts[i+1][0]-pts[i][0])+Math.abs(pts[i+1][1]-pts[i][1]))/pp;
    h0=rmCeilAt(ha,pts[i][0],pts[i][1]);h1=rmCeilAt(ha,pts[i+1][0],pts[i+1][1]);
    if(h0==null)h0=P.H;if(h1==null)h1=P.H;
    d=h1-h0;if(Math.abs(d)>1e-6)ex+=Math.hypot(L,d)-L;
  }
  return ex;
}
/* un tramo de tubo: su camino en el plano y sus metros. Los hay de tres clases:
   por el techo (como siempre: el largo del plano; las bajadas de las cajas se cuentan aparte), por la pared (sube o baja a la altura z, va horizontal y llega a la altura de la otra caja)
   y por el piso (baja al piso, va por el piso y sube). hz son los metros horizontales y vz los verticales del tramo; m es todo el tubo. */
function recSeg(P,e,pn){
  var pts=e.w?ducPts(e.a,e.w,e.b):recPath(e.a,e.b),hz=e.w?ducLargo(pts)/(e.b.ppm||e.a.ppm):recMan(e.a,e.b),sg={pts:pts,leaf:e.leaf,a:e.a.id||"",b:e.b.id||"",m:hz,hz:hz,vz:0};
  if(e.sh){sg.sh=1;sg.on=e.on}
  if(e.ln){
    sg.ln=1;sg.v=e.v||"t";
    if(sg.v!=="t"){
      var za=recEH(P,e.a,pn),zb=recEH(P,e.b,pn),z=sg.v==="s"?0:(typeof e.z==="number"?e.z:za);
      sg.z=z;sg.l1=Math.abs(za-z);sg.l2=Math.abs(z-zb);sg.vz=sg.l1+sg.l2;sg.m=hz+sg.vz;
    }
  }
  if(!e.ln||sg.v==="t"){var sl=recSlope(P,e,sg.pts);if(sl>.0005){sg.sl=sl;sg.m+=sl}}      // por un techo inclinado el tubo sube o baja con el techo
  return sg;
}
/* primera etapa: solo la ruta de cada circuito (qué caja cuelga de cuál). Los metros se calculan después, cuando ya se sabe qué tubos van juntos */
function recMake(R,P,kind,pn,h,root,boxes,leaves,n,ov){
  var edges=recRoute(root,boxes,leaves),todos=boxes.concat(leaves.map(function(l){return l.sw}));
  edges.forEach(function(e){e.on=n});
  todos.forEach(function(q){R.cOf[q.id]=n});
  return{pend:1,kind:kind,pn:pn,h:h,root:root,boxes:boxes,leaves:leaves,n:n,ov:ov,edges:edges,todos:todos,rid:[],stubRid:{}};
}
/* las bajadas de las cajas de un circuito (de todos, antes de los metros: un circuito que va dentro del tubo de otro necesita las bajadas del otro) */
function recDms(P,u){
  var porPiso=P.piso&&u.kind!=="luz",drops=0,nd=0,dm={},porPared={};
  u.edges.forEach(function(e){if(!e.sh&&e.ln&&e.v&&e.v!=="t")porPared[e.b.id]=1});
  u.todos.forEach(function(q){
    var dr=porPared[q.id]?0:recDrop(q.t,P,porPiso&&recKind(q.t)!=="int",q.hh,q.ch);   // una caja que se alimenta por pared o piso no tiene bajada del techo
    if(dr>0){drops+=dr;nd++}dm[q.id]=dr;
  });
  u.dm=dm;u.drops=drops;u.nd=nd;
}
/* segunda etapa: metros, bajadas, cable, pastilla y tubo de un circuito, con su ruta ya definitiva */
function recFinish(R,P,u,byN){
  var kind=u.kind,pn=u.pn,h=u.h,root=u.root,boxes=u.boxes,leaves=u.leaves,n=u.n,ov=u.ov,todos=u.todos,m=0,mw=0,segs=[],fsum=0;
  var sals=todos.filter(function(q){return!q.paso}),cargas=boxes.filter(function(q){return!q.paso});   // las cajas de registro no son salidas ni carga
  /* cada tramo guarda de qué caja a qué caja va (a, b; "" es el tablero) y sus metros: con eso se calcula la caída de tensión.
     Los tramos marcados sh son de otro circuito: este circuito va dentro de ese tubo (sus metros cuentan para el cable, no para el tubo) */
  u.edges.forEach(function(e){
    var sg=recSeg(P,e,pn);
    if(e.sh)mw+=sg.m;else m+=sg.m;
    /* un tubo que sale de una caja de pared por el costado: el cable baja primero por la bajada de esa caja (si la tiene) */
    if(e.ln&&e.v&&e.v!=="t"&&e.a.id){
      var ou=e.fu?byN[e.fu]:(e.sh?byN[e.on]:u);
      sg.fs=(ou&&ou.dm&&ou.dm[e.a.id])||0;
      if(sg.fs>0&&ou!==u)fsum+=sg.fs;        // si esa bajada es de otro circuito, el cable de este la recorre sin ser su tubo
    }
    segs.push(sg);
  });
  var drops=u.drops,nd=u.nd,dm=u.dm,porPiso=P.piso&&kind!=="luz";
  var hpn=pn.hh!=null?pn.hh:P.hp,pd=porPiso?hpn:Math.max(0,(pn.ch!=null?pn.ch:P.H)-hpn);      // la bajada del tablero (su altura puede ser la suya)
  var rz=root.remote?Math.abs(nivPos(pn.h)-nivPos(h))*(P.H+.25):0;
  /* la bajada del tablero la usan los tubos que arrancan del tablero por el techo; si todos los de este circuito son de otro (van juntos), la bajada también es de ese */
  var conRaiz=false,propRaiz=false,propTecho=false;
  u.edges.forEach(function(e){
    if(e.a.id)return;
    var techo=!e.ln||!e.v||e.v==="t";
    if(techo)conRaiz=true;
    if(!e.sh){propRaiz=true;if(techo)propTecho=true}
  });
  var pdw=conRaiz?pd:0,pdo=propTecho?pd:0,rzo=propRaiz?rz:0;
  var rg=recReg(R,P,h,segs,dm,pdw+rz),tubo=m+drops+pdo+rzo+rg.extra,cab,brk,label,ob=false,oc=false,ct="",cn="",ch=3;   // rg: registros de los tramos largos (su desvío a la luz suma tubo)
  var tw=tubo+mw+(pdw-pdo)+(rz-rzo)+fsum;      // lo que recorre el cable: el tubo propio y el que comparte con otros circuitos
  if(kind==="luz"){cab="14";brk="15";label="Luces"}
  else if(kind==="toma"){cab="12";brk="20";label="Tomas"}
  else{
    var t=(cargas[0]||boxes[0]).t,sp=SYMX[t]||{};
    cab=t==="t240"?"10":(sp.cab||"12");brk=t==="t240"?"2p30":(sp.brk||"20");label=SYMNAME[t]||t;
    /* motores: cable y pastilla salen del NEC (Art. 430 y 455), no de la ficha del tipo */
    if(cargas.length&&cargas.every(function(b){return b.sy&&motIs(b.t)})){
      var mg=motGrupo(cargas.map(function(b){return b.sy}));
      cab=mg.cab;brk=mg.brk;if(cargas.length>1)label="Motores";
    }
  }
  var db=brk,dc=cab;   // lo que saldría solo
  /* cuántos conductores van en el tubo (fase, neutro o fase, tierra y, si hay interruptores de 2 o 3 vías, los retornos) */
  var nc=3;leaves.forEach(function(l){if(l.sw.t==="sw3")nc=Math.max(nc,5);else if(l.sw.t==="sw2")nc=Math.max(nc,4)});
  /* lo que se cambió a mano en un circuito fijo: pastilla, calibre y nombre */
  if(ov){
    if(ov.brk){brk=ov.brk;ob=true}
    if(ov.cab){cab=ov.cab;oc=true}
    if(ov.nm)label=ov.nm;
    if(ov.ct){ct=ov.ct;cn=ov.cn||"";ch=ov.ch||3}
  }
  var c={name:"C"+n,n:n,kind:kind,h:h,panel:pn.ref,pid:pn.id,label:label,cab:cab,brk:brk,col:REC_COL[(n-1)%REC_COL.length],
    refs:recRefs(sals),sal:sals.length,m:m,drops:drops,nd:nd,pd:pdw,pdo:pdo,rz:rz,rzo:rzo,tubo:tubo,tw:tw,mw:mw,rx:rg.extra,segs:segs,reg:rg.list,
    root:{px:root.px,py:root.py,remote:!!root.remote,ref:pn.ref,ph:pn.h},
    tag:ov?ov.tag:null,fix:!!ov,ob:ob,oc:oc,ct:ct,cn:cn,ch:ch,db:db,dc:dc,nm:(ov&&ov.nm)||"",ids:todos.filter(function(q){return!q.luzreg}).map(function(q){return q.id}),
    pasan:todos.filter(function(q){return q.luzreg}).map(function(q){return q.id}),     // luminarias de otro circuito cuya caja usa de registro
    dm:dm,nc:nc,dia:calcDia(cab,nc),ed:u.edges,rid:u.rid||[],srd:u.stubRid||{}};
  var own=segs.filter(function(q){return!q.sh}),ra=recRuns(P,recCircRuns(own,dm,pdo,rzo,rg.extra));c.duc=ra.duc;c.abr=ra.abr;      // ductos (piezas de tubo) y abrazaderas de este circuito
  R.sal+=c.sal;
  R.reg.nuevos+=rg.nuevos;rg.list.forEach(function(r){if(r.luz){var e=R.reg.luz[r.luz]||(R.reg.luz[r.luz]={ref:r.ref,cs:[]});if(e.cs.indexOf(c.name)<0)e.cs.push(c.name)}});
  if(ct){var ck=ctKey(c),en=R.cabT[ck]||(R.cabT[ck]={ct:ct,cn:cn,ch:ch,cab:cab,m:0,cs:[]});en.m+=tw;en.cs.push(c.name)}   // cable con forro: un cable por el recorrido
  else R.cab[cab]=(R.cab[cab]||0)+tw*3;                                                                                    // hilo suelto: tres hilos
  return c;
}

/* ---------- todo el cálculo (con memoria: solo se rehace si algo cambió) ---------- */
function recCompute(){
  var P=recPar(),views=hojaViews(),refs=computeRefs();
  var R={ok:false,P:P,circuits:[],tubo:0,tuboD:{},abr:0,abrD:{},cab:{},cabT:{},sal:0,swOf:{},luzOf:{},cOf:{},gOf:{},noPanel:false,nPan:0,sinSw:[],swVacio:[],tb:null,tr:{avisos:{}}};
  /* para los registros: la escala de cada hoja y las luces de techo (su caja octagonal puede servir de registro) */
  R.ppm=views.map(function(v){return v.ppm});R.lz=[];R.reg={nuevos:0,luz:{}};
  views.forEach(function(v){v.syms.forEach(function(s){
    /* las cajas que pueden servir de registro en un tramo largo: las luces de techo (salvo las que dicen «No») y la luminaria que diga «Sí» */
    if(s.on!==0&&s.rg!=="n"&&(s.t==="luz"||(s.rg==="s"&&recKind(s.t)==="luz")))R.lz.push(recLoad(s,v,refs));
  })});
  var panels=[];
  views.forEach(function(v){v.syms.forEach(function(s){if(s.on!==0&&s.t==="tab")panels.push(recLoad(s,v,refs))})});
  R.nPan=panels.length;
  if(!panels.length){R.noPanel=true;return R}
  function cerca(q){
    var c=panels.filter(function(p){return p.h===q.h});if(!c.length)c=panels;
    var b=c[0],bd=1e18;c.forEach(function(p){var d=recMan(p,q);if(d<bd){bd=d;b=p}});return b;
  }
  var per={},mp={};panels.forEach(function(p){per[p.id]={luz:[],toma:[],ded:[]};mp[p.id]=[]});
  /* lo fijado a mano (S.cc: pieza → etiqueta de circuito) no se reparte solo: va al circuito que se le dijo */
  var PIN=S.cc||{},CQ=S.cq||{},man={};
  function fija(k,tag,h,it){var key=k+"|"+tag+"|"+h;(man[key]||(man[key]={k:k,tag:tag,h:h,items:[]})).items.push(it)}
  function etiq(g){var a=g.luces.concat(g.sws);for(var i=0;i<a.length;i++)if(PIN[a[i].id])return PIN[a[i].id];return null}
  views.forEach(function(v){
    recGroups(v,refs).forEach(function(g){
      var c=recCen(g),pn=cerca({h:v.i,x:c.x,y:c.y}),it={g:g,x:c.x,y:c.y,w:g.luces.length},tg=etiq(g);
      if(tg)fija("luz",tg,v.i,it);else per[pn.id].luz.push(it);
      var ids=g.luces.concat(g.sws).map(function(q){return q.id});
      ids.forEach(function(id){R.gOf[id]=ids});
      g.luces.forEach(function(l){R.swOf[l.id]=g.sws.map(function(q){return q.id})});
      g.sws.forEach(function(q){R.luzOf[q.id]=g.luces.map(function(l){return l.id})});
      if(!g.sws.length)g.luces.forEach(function(l){R.sinSw.push(l.ref)});
      else if(!g.luces.length)g.sws.forEach(function(q){R.swVacio.push(q.ref)});
    });
    v.syms.forEach(function(s){
      if(s.on===0)return;
      var k=recKind(s.t);if(k!=="toma"&&k!=="ded")return;
      var l=recLoad(s,v,refs);
      if(PIN[l.id])fija(k,PIN[l.id],v.i,l);else per[cerca(l).id][k].push(l);
    });
  });
  /* cada circuito fijo cuelga del tablero más cercano a su centro */
  function tagKey(t){return/^\d+$/.test(t)?("0000"+t).slice(-6):t}
  Object.keys(man).map(function(k){return man[k]}).sort(function(a,b){
    var x=tagKey(a.tag),y=tagKey(b.tag);return x<y?-1:x>y?1:a.h-b.h;
  }).forEach(function(gr){
    var sx=0,sy=0;gr.items.forEach(function(it){sx+=it.x;sy+=it.y});
    mp[cerca({h:gr.h,x:sx/gr.items.length,y:sy/gr.items.length}).id].push(gr);
  });
  function ovDe(tag){var q=CQ[tag]||{};return{tag:tag,brk:q.brk||"",cab:q.cab||"",nm:q.nm||"",ct:q.ct||"",cn:q.cn||"",ch:q.ch||0}}
  function raiz(pn,h){
    if(pn.h===h)return{x:pn.x,y:pn.y,px:pn.px,py:pn.py,remote:false,hj:h,ppm:pn.ppm};
    var pp=views[h].ppm;return{x:pn.x,y:pn.y,px:pn.x*pp,py:pn.y*pp,remote:true,hj:h,ppm:pp};
  }
  function porHoja(arr,hOf){
    var by={};arr.forEach(function(q){var h=hOf(q);(by[h]=by[h]||[]).push(q)});
    return Object.keys(by).map(Number).sort(function(a,b){return a-b}).map(function(h){return{h:h,list:by[h]}});
  }
  var n=0;
  function porRef(a,b){return recRefKey(a.ref)<recRefKey(b.ref)?-1:1}
  panels.forEach(function(pn){
    var d=per[pn.id],M=mp[pn.id];
    function fijos(k,fn){M.filter(function(gr){return gr.k===k}).forEach(fn)}
    porHoja(d.luz,function(it){return it.g.h}).forEach(function(hh){
      var root=raiz(pn,hh.h);
      recSplit(hh.list,root,P.nl).forEach(function(ch){
        var boxes=[],leaves=[];
        ch.forEach(function(it){
          it.g.luces.forEach(function(l){boxes.push(l)});
          it.g.sws.forEach(function(q){leaves.push({sw:q,near:it.g.luces})});
        });
        if(!boxes.length&&!leaves.length)return;
        R.circuits.push(recMake(R,P,"luz",pn,hh.h,root,boxes,leaves,++n));
      });
    });
    fijos("luz",function(gr){
      var boxes=[],leaves=[];
      gr.items.forEach(function(it){
        it.g.luces.forEach(function(l){boxes.push(l)});
        it.g.sws.forEach(function(q){leaves.push({sw:q,near:it.g.luces})});
      });
      if(!boxes.length&&!leaves.length)return;
      R.circuits.push(recMake(R,P,"luz",pn,gr.h,raiz(pn,gr.h),boxes,leaves,++n,ovDe(gr.tag)));
    });
    porHoja(d.toma,function(l){return l.h}).forEach(function(hh){
      var root=raiz(pn,hh.h);
      recSplit(hh.list.map(function(l){return{l:l,x:l.x,y:l.y,w:1}}),root,P.nt).forEach(function(ch){
        R.circuits.push(recMake(R,P,"toma",pn,hh.h,root,ch.map(function(it){return it.l}),[],++n));
      });
    });
    fijos("toma",function(gr){
      R.circuits.push(recMake(R,P,"toma",pn,gr.h,raiz(pn,gr.h),gr.items.slice().sort(porRef),[],++n,ovDe(gr.tag)));
    });
    d.ded.sort(porRef).forEach(function(l){
      R.circuits.push(recMake(R,P,"ded",pn,l.h,raiz(pn,l.h),[l],[],++n));
    });
    fijos("ded",function(gr){
      R.circuits.push(recMake(R,P,"ded",pn,gr.h,raiz(pn,gr.h),gr.items.slice().sort(porRef),[],++n,ovDe(gr.tag)));
    });
  });
  /* ya están las rutas: se aplican los tramos que se definieron a mano (de dónde viene cada tubo y por dónde va) y recién entonces se calculan los metros */
  var pend=R.circuits,byN={};R.circuits=[];
  recCajas(R,P,pend,views,refs);
  recTramos(R,P,pend);
  recLuzReg(R,P,pend,views,refs);
  pend.forEach(function(u){byN[u.n]=u;recDms(P,u)});
  pend.forEach(function(u){R.circuits.push(recFinish(R,P,u,byN))});
  tbBuild(R,P);
  R.ok=R.circuits.length>0;
  return R;
}
var _rec={sig:"",res:null};
function recSig(){
  var a=[JSON.stringify(S.par||0),JSON.stringify(S.links||0),JSON.stringify(S.cc||0),JSON.stringify(S.cq||0),JSON.stringify(S.tr||0)];
  hojaViews().forEach(function(v){
    a.push(v.id+"|"+v.ppm+(hojaEsDet(v.i)?"d":""));
    v.syms.forEach(function(s){a.push(s.id+","+s.t+","+s.x+","+s.y+","+(s.on===0?0:1)+","+(typeof s.ah==="number"?s.ah:"")+(s.rg?","+s.rg:"")+(s.mh||s.mf||s.mv||s.mc||s.mi||s.gr||s.gd?","+(s.mh||"")+(s.mf||"")+(s.mv||"")+(s.mc||"")+","+(s.mi||"")+(s.gr?"g":"")+(s.gd||""):""))});
    if((v.rooms||[]).some(rmRoofOn))a.push("techo"+mosGen);        // con techo inclinado, cualquier cambio (paredes, cuartos) puede mover el alto de una pieza
  });
  return a.join(";");
}
function recResult(){
  var k=recSig();
  if(_rec.sig!==k||!_rec.res){_rec.res=recCompute();_rec.sig=k}
  return _rec.res;
}

/* ---------- ver solo lo de una pieza (los botones «Ver» de su tarjeta) ----------
   RVF.m = "" (todo como siempre: lo que diga «Ver en el plano»), "obj" (solo el trayecto del tablero hasta la pieza elegida) o
   "circ" (solo su circuito; de un tablero, todos los suyos). Es solo para mirar: no se guarda en el plano ni en el historial, vale mientras
   haya una pieza con recorrido elegida (al elegir otra pieza sigue valiendo) y solo se ve en la pantalla (el PDF y las otras hojas salen igual). */
var RVF={m:"",drawn:""};
/* los tramos (posiciones en c.segs) que llevan del tablero hasta la caja id */
function recChain(c,id){
  var out=[],g=0,i,hit;
  while(id&&g++<300){
    hit=-1;
    for(i=0;i<c.segs.length;i++)if(c.segs[i].b===id){hit=i;break}
    if(hit<0)break;
    out.push(hit);id=c.segs[hit].a;
  }
  return out;
}
/* lo que pide el filtro ahora; null si no hay filtro o la pieza elegida no tiene recorrido */
function recFiltro(){
  if(!RVF.m||!sel||sel.kind!=="sym")return null;
  var o=selObj();if(!o||o.on===0)return null;
  var R=recResult();if(!R.ok)return null;
  var cs=[],ch=null,m=RVF.m;
  if(o.t==="tab"){
    R.circuits.forEach(function(c){if(c.pid===o.id)cs.push(c)});
    m="circ";                                  // un tablero no tiene «solo esta pieza»: se ven sus circuitos
  }else{
    var n=R.cOf[o.id],c=n?R.circuits[n-1]:null;
    if(!c)return null;
    cs=[c];
    if(m==="obj")ch=recChain(c,o.id);
  }
  if(!cs.length)return null;
  return{m:m,o:o,cs:cs,ch:ch,key:m+"|"+o.id+"|"+cs.map(function(c){return c.name}).join(",")+"|"+(ch?ch.join(","):"")};
}
/* al armar la tarjeta: el filtro solo vale con una pieza con recorrido elegida; si cambió la pieza, se dibuja otra vez */
function recFSync(){
  if(!RVF.m)return;
  var F=recFiltro();
  if(!F){RVF.m="";RVF.drawn="";schedule();return}
  if(F.key!==RVF.drawn)schedule();
}

/* los botones «Ver» de la tarjeta dependen de la capa Recorrido: si se prendió o se apagó desde Capas, se vuelven a armar */
function recCardSync(){
  var b=$("insp");
  if(sel&&sel.kind==="sym"&&b&&!b.hidden&&b.querySelector(".rvr"))renderInsp();
}

/* ---------- se dibuja sobre el plano (debajo de los símbolos) ---------- */
function drawRecorrido(g,screen){
  var F=(screen&&!MOSQ)?recFiltro():null;          // el filtro solo se ve en la hoja de trabajo
  if(screen&&!MOSQ)RVF.drawn=F?F.key:"";
  var oc=(screen&&!MOSQ)?ordCirc():null;           // ordenando tocando: se ve ese circuito
  if(!F&&!oc&&(!S.par||!S.par.rv))return;
  var R=recResult();if(!R.ok)return;
  var cur=S.hojas?S.cur:0,aqui=R.circuits.filter(function(c){return c.h===cur&&(oc?c.n===oc.n:(!F||F.cs.indexOf(c)>=0))});
  /* los nombres de los circuitos van en rueda alrededor del tablero, cada uno con el color de su línea */
  var rueda={};
  aqui.forEach(function(c){var k=Math.round(c.root.px)+","+Math.round(c.root.py);(rueda[k]=rueda[k]||[]).push(c)});
  Object.keys(rueda).forEach(function(k){
    var l=rueda[k],n=l.length;
    l.forEach(function(c,i){
      var a=-Math.PI/2+2*Math.PI*i/n,r=n>6?40:34;
      tx(g,c.root.px+Math.cos(a)*r,c.root.py+Math.sin(a)*r+4.5,c.name,{size:13.5,fill:c.col,anchor:"middle",cls:"hand",jit:.3});
    });
  });
  var vistos={};
  aqui.forEach(function(c){
    if(!c.root.remote)return;
    var k=Math.round(c.root.px)+","+Math.round(c.root.py);if(vistos[k])return;vistos[k]=1;
    var hv=hojaViews()[c.root.ph];
    tx(g,c.root.px,c.root.py+(rueda[k]&&rueda[k].length>6?58:52),"el tubo sube del tablero ("+(hv?hv.n:"otra hoja")+")",{size:12.5,fill:c.col,anchor:"middle",cls:"hand",jit:.3});
  });
  var bandas={},kz=screen?view.k:1,cm=!!R.P.cm;
  /* con tubo: primero los tubos (debajo de todas las líneas) */
  if(cm)aqui.forEach(function(c){
    var solo=F&&F.ch?F.ch:null;
    c.segs.forEach(function(sg,si){
      if(solo&&solo.indexOf(si)<0)return;
      if(sg.tk&&!bandas[sg.tk]){bandas[sg.tk]=1;srand(hashStr("tb|"+sg.tk));tbDrawTube(g,R,sg,sg.tk,kz)}
    });
    srand(hashStr("tbx|"+c.name));tbDrawBoxes(g,R,c,kz);
  });
  aqui.forEach(function(c){
    var solo=F&&F.ch?F.ch:null;                     // con «solo esta pieza», solo los tramos que llegan a ella
    c.segs.forEach(function(sg,si){
      if(solo&&solo.indexOf(si)<0)return;
      srand(hashStr(c.name+"|"+si));
      var pts=[],lane=tbLanePts(sg);        // si va con otros circuitos por el mismo tubo, cada uno en su carril y en su orden
      for(var k=0;k<lane.length-1;k++){
        var a=lane[k],b=lane[k+1],s=lp(a[0],a[1],b[0],b[1],.45,0);
        pts=pts.concat(k?s.slice(1):s);
      }
      var p=pen(g,pts,c.col,(sg.leaf?1.8:2.5)+(F?1:0),F?.95:.82);     // lo filtrado se ve un poco más grueso
      p.setAttribute("stroke-dasharray",sg.leaf?"2 5":"11 5");
    });
    /* registros de los tramos largos: un anillo en la luz cuya caja sirve de registro, o un cuadrito sobre el tubo si hace falta una caja nueva */
    (c.reg||[]).forEach(function(r,ri){
      if(solo&&solo.indexOf(r.si)<0)return;
      srand(hashStr(c.name+"|r"+ri));
      if(r.luz){
        if(r.d>.05){var q=pen(g,lp(r.px,r.py,r.lx,r.ly,.5,0),c.col,1.7,.9);q.setAttribute("stroke-dasharray","3 3")}
        circ(g,r.lx,r.ly,17,c.col,2.2,.95);
        tx(g,r.lx+15,r.ly-15,"registro",{size:11.5,fill:c.col,anchor:"start",cls:"hand",jit:.3});
      }else{
        var s=7.5;
        pen(g,[[r.px-s,r.py-s],[r.px+s,r.py-s],[r.px+s,r.py+s],[r.px-s,r.py+s],[r.px-s,r.py-s]],c.col,2.4,.95);
        tx(g,r.px+s+3,r.py-s-1,"registro",{size:11.5,fill:c.col,anchor:"start",cls:"hand",jit:.3});
      }
    });
    if(c.root.remote){
      /* el tablero está en otra hoja: aquí se marca de dónde sube el tubo */
      circ(g,c.root.px,c.root.py,9,c.col,1.8,.9);
    }
  });
  /* solo esta pieza: junto a ella, su circuito y cuánto tubo hay del tablero hasta ahí */
  if(F&&F.m==="obj"&&F.cs.length&&F.cs[0].h===cur){
    var z=tjRuta(F.o);
    if(z){
      var rq=stageRect(),izq=rq.width/2+(F.o.x-view.cx)*view.k>rq.width*.6;   // cerca del borde derecho el rótulo va hacia la izquierda
      tx(g,F.o.x+(izq?-18:18),F.o.y+34,F.cs[0].name+" · ~"+lenTextM(z.m),{size:13.5,fill:F.cs[0].col,anchor:izq?"end":"start",cls:"hand",jit:.3,halo:3});
    }
  }
}

/* ---------- modo «enlazar»: tocar luces para decir cuáles prende un interruptor (o el interruptor de una luz) ---------- */
function symById(id){for(var i=0;i<S.syms.length;i++)if(S.syms[i].id===id)return S.syms[i];return null}
function drawLinkMode(g){
  if(!alignMode)return;
  var R=recResult(),sid=alignMode.link,lid=alignMode.linkLuz,i;
  function halo(s,col){el(g,"circle",{cx:s.x,cy:s.y,r:Math.max(symHalf(s)+10/view.k,14/view.k),fill:"none",stroke:col,"stroke-width":2.6,"stroke-dasharray":"4 4"})}
  function hilo(a,b){
    srand(hashStr(a.id+b.id));
    var p=pen(g,lp(a.x,a.y,b.x,b.y,.8,0),SELC,2.2,.9);p.setAttribute("stroke-dasharray","3 6");
  }
  if(sid){
    var sw=symById(sid);if(!sw)return;
    halo(sw,SELC);
    (R.luzOf[sid]||[]).forEach(function(id){var l=symById(id);if(l){hilo(sw,l);halo(l,SELC)}});
  }else if(lid){
    var l0=symById(lid);if(!l0)return;
    halo(l0,SELC);
    (R.swOf[lid]||[]).forEach(function(id){var q=symById(id);if(q){hilo(q,l0);halo(q,SELC)}});
  }
}
function startLink(mode){
  cancelAlign();alignMode=mode;renderInsp();render();
}
function endLink(){cancelAlign();render()}
/* se toca una pieza mientras se enlaza: true si ya se atendió */
function applyLink(p){
  var hit=pickObj(p,true);
  if(!hit||hit.kind!=="sym"){toast(alignMode.link?"Toca una luz del plano":"Toca un interruptor del plano");return}
  var o=symById(hit.id);if(!o)return;
  var k=recKind(o.t),R=recResult();
  if(alignMode.link){
    if(k!=="luz"){toast("Toca una luz, no "+(SYMNAME[o.t]||"eso").toLowerCase());return}
    var sw=alignMode.link,eff=R.swOf[o.id]||[];
    recMoveLink(o.id,eff.indexOf(sw)>=0?"-":sw);
    toast(eff.indexOf(sw)>=0?"Esa luz ya no la prende este interruptor":"Esa luz ahora la prende este interruptor");
  }else{
    if(k!=="int"){toast("Toca un interruptor, no "+(SYMNAME[o.t]||"eso").toLowerCase());return}
    recMoveLink(alignMode.linkLuz,o.id);
    toast("Listo: esa luz ahora la prende ese interruptor");
  }
}
/* pasa la luz a la lista de otro interruptor («-» = sin interruptor) */
function recMoveLink(lid,swId){
  var L=S.links||(S.links={});
  Object.keys(L).forEach(function(k){L[k]=L[k].filter(function(x){return x!==lid});if(!L[k].length)delete L[k]});
  (L[swId]=L[swId]||[]).push(lid);
  commit();
}
/* vuelve a dejar que el plano elija solo las luces de ese interruptor */
function recAuto(swId){
  var L=S.links;if(!L)return;
  var lights=L[swId]||[];delete L[swId];
  if(L["-"])L["-"]=L["-"].filter(function(x){return lights.indexOf(x)<0});
  if(L["-"]&&!L["-"].length)delete L["-"];
  if(!Object.keys(L).length)delete S.links;
  commit();toast("Luces elegidas otra vez por cercanía");
}
function recLinkInsp(box){
  var sw=!!alignMode.link;
  box.appendChild(h("div",{class:"alt",text:sw?"Toca las luces que prende este interruptor. Toca una otra vez para soltarla.":"Toca el interruptor que prende esta luz."}));
  if(sw)box.appendChild(mkBtn("Automático","",function(){recAuto(alignMode.link)},"Volver a elegir solas las luces más cercanas"));
  box.appendChild(mkBtn("Listo","on",endLink));
}
/* lo que dice la barra de una pieza: qué prende o quién la prende */
function recInfo(o){
  var k=recKind(o.t);if(!k||k==="tab")return"";
  var R=recResult(),refs=computeRefs(),s="",cn=R.ok&&R.cOf[o.id]?"C"+R.cOf[o.id]:"";
  if(k==="luz"){
    var sw=R.swOf[o.id];
    if(sw)s=sw.length?"la prende "+sw.map(function(id){return refs[id]}).join(" y "):"sin interruptor";
  }else if(k==="int"){
    var l=R.luzOf[o.id];
    if(l)s=l.length?"prende "+(l.length>3?l.length+" luces":l.map(function(id){return refs[id]}).join(", ")):"no prende ninguna luz";
  }
  if(motIs(o.t))s=motResumen(o);
  return[s,cn].filter(Boolean).join(" · ");
}

/* ---------- pantalla «Recorrido de tubería» ---------- */
function recUI(){
  var b=$("recBtn");if(!b)return;
  b.classList.toggle("on",!!(S.par&&S.par.rv)&&!LAY.hide.rec);
}
function recSet(k,v,keep){
  S.par[k]=v;commit();
  if(!keep)return;
  openRec();
}
function recToggleShow(){
  RVF.m="";                                  // «Ver en el plano» manda sobre el filtro de la tarjeta
  S.par.rv=S.par.rv?0:1;
  if(S.par.rv&&LAY.hide.rec){LAY.hide.rec=0;saveLayers();layersUI()}   // si lo pides, se ve aunque la capa estuviera oculta
  commit();
  if(S.par.rv){
    $("dlg").hidden=true;
    var R=recResult();
    if(R.ok){
      /* si la hoja abierta no tiene recorrido, no se ve nada: se avisa */
      var cur=S.hojas?S.cur:0,aqui=R.circuits.some(function(c){return c.h===cur});
      toast(aqui?"Recorrido en el plano":"Esta hoja no tiene recorrido. Mira las otras hojas");
    }
  }else openRec();
}
function numField(label,key,def,lo,hi,unit,isInt,min0){      // min0: si se da, vale 0 o un número de min0 para arriba
  if(unit)label+=" ("+unit+")";
  var inp=h("input",{type:"text",inputmode:"decimal","aria-label":label});
  var cur=S.par[key];inp.value=String((cur>=lo&&cur<=hi)?cur:def);
  inp.addEventListener("change",function(){
    var v=parseNum(inp.value);
    if(v==null||v<lo||v>hi||(min0&&v>0&&v<min0)){inp.value=String((S.par[key]>=lo&&S.par[key]<=hi)?S.par[key]:def);return}
    recSet(key,isInt?Math.round(v):Math.round(v*100)/100,true);
  });
  return h("label",{class:"rf"},[label,inp]);
}
function openRec(){
  var d=$("dlg"),prev=d.hidden?null:d.querySelector(".box[data-rec]"),sc=prev?prev.scrollTop:0;   // al cambiar un número, la pantalla se queda donde estaba
  d.textContent="";
  var R=recResult(),P=recPar();
  function close(){d.hidden=true}
  var kids=[h("h3",{text:"Recorrido de tubería"}),
    h("p",{text:"Se calcula solo con donde pusiste el tablero, los interruptores, las luces y las tomas. El tubo va por el techo con vueltas en L y baja a cada caja de pared."})];
  if(R.noPanel){
    kids.push(h("p",{class:"msg bad",text:"Todavía no hay tablero. Pon el símbolo «Tablero» en el plano y aquí aparecen los circuitos y los metros reales de tubo y cable."}));
  }else{
    kids.push(h("div",{class:"acts l"},[
      mkTog("Ver en el plano",!!P.show,recToggleShow,"Ver el recorrido en el plano",""),
      mkSeg("La lista usa",[[1,"estos metros"],[0,"metros por salida"]],P.use?1:0,function(v){recSet("rc",v,true)}),
      mkBtn("Coordenadas","mini",function(){close();openCoords()},"Ver la tabla con X, Y y altura de cada vuelta, caja y registro del recorrido")
    ]));
    if(P.show&&LAY.hide.rec)kids.push(h("p",{class:"fine"},["Ahora está oculto en Capas, solo en pantalla: en el PDF sí sale. ",
      mkBtn("Mostrarlo","mini",function(){LAY.hide.rec=0;saveLayers();layersUI();render();recUI();openRec()})]));
    kids.push(tbModoRow(openRec));
    kids.push(h("div",{class:"acts l"},[mkBtn("Dibujar un ducto","",function(){close();ducStart()},"Tocar en el plano por dónde pasa un ducto: las cajas cercanas se enganchan en él, sean del circuito que sean"),
      mkBtn("Sugerir juntar circuitos","",ducSugerencias,"Buscar cajas a las que les conviene ir por el tubo de otro circuito")]));
    kids.push(h("div",{class:"sec",text:"Circuitos (directorio del tablero)"}));
    R.circuits.forEach(function(c){
      var hv=hojaViews()[c.h];
      kids.push(h("div",{class:"rc"},[
        h("i",{class:"dot",style:"background:"+c.col}),
        h("div",{class:"rt"},[
          h("b",{text:c.name+" · "+c.label+(R.nPan>1?" · "+c.panel:"")}),
          h("small",{text:c.refs+(hojaCount()>1?" · "+hv.n:"")+(c.fix?" · fijo":"")})
        ]),
        h("div",{class:"rn"},[REC_BRK[c.brk]+" · "+ctTxt(c),h("small",{text:c.sal+(c.sal===1?" salida · ":" salidas · ")+recM(c.tubo)+" m"}),
          h("small",{class:"rda",text:c.duc+(c.duc===1?" ducto":" ductos")+(P.ab>0?" · "+c.abr+(c.abr===1?" abrazadera":" abrazaderas"):"")})]),
        mkBtn("Editar","mini",function(){openCirc({first:c.ids[0],back:"rec"})},"Editar el circuito "+c.name+": pastilla, cable y nombre")
      ]));
    });
    var cabs=Object.keys(R.cab).sort(function(a,b){return b-a}).map(function(g){return"#"+g+" "+Math.round(R.cab[g])+" m"});
    var cabsT=Object.keys(R.cabT||{}).sort().map(function(k){var e=R.cabT[k];return ctTxt(e)+" "+Math.round(e.m)+" m"});
    kids.push(h("p",{class:"fine",text:"Total: "+R.circuits.length+(R.circuits.length===1?" circuito":" circuitos")+" · tubo "+Math.round(R.tubo)+" m (con bajadas) · cable "+(cabs.join(" · ")||"—")+" (fase, neutro y tierra)."+(cabsT.length?" Con forro: "+cabsT.join(" · ")+".":"")}));
    /* ductos (piezas de tubo) y abrazaderas de todo el plano; la Lista suma además el margen */
    var dTot=Math.ceil(R.tubo/tuboL()-1e-9);
    kids.push(h("p",{class:"fine rda",text:"Ductos y abrazaderas: "+dTot+(dTot===1?" ducto":" ductos")+" de "+tuboLTxt()+" m"+(P.ab>0?" y "+Math.round(R.abr)+" abrazaderas (cada tubo lleva "+P.abm+" como mínimo y hay una cada "+recNum(P.ab)+" m; cada tramo de tubo y cada bajada se cuenta aparte)":" (abrazaderas apagadas)")+". La Lista suma además el "+S.par.mar+" % de margen."}));
    tbSecciones(R,P,kids);
    /* registros: en qué tramos largos hacen falta y de dónde salen (la caja de una luz cercana o una caja nueva) */
    if(P.rg>0){
      var rl=Object.keys(R.reg.luz).map(function(k){return R.reg.luz[k].ref}),rp=[];
      if(rl.length)rp.push(rl.length+(rl.length===1?" en la caja de la luz ":" en las cajas de las luces ")+rl.join(", "));
      if(R.reg.nuevos)rp.push(R.reg.nuevos+(R.reg.nuevos===1?" caja de registro nueva":" cajas de registro nuevas"));
      kids.push(h("p",{class:"fine",text:"El NEC no fija una distancia máxima entre cajas; sí un máximo de 360° de curvas entre ellas (Art. 352.26 y 358.26). Los "+P.rg+" m son la práctica para poder jalar el cable."}));
      kids.push(h("p",{class:"fine",text:rp.length?"Registros (tramos de más de "+P.rg+" m): "+rp.join(" y ")+". Una luz de techo a 1,5 m o menos del recorrido sirve de registro; usa caja honda y revisa el llenado (NEC 314.16).":"Registros: ningún tramo de tubo pasa de "+P.rg+" m."}));
    }
    var av=[];
    if(R.sinSw.length)av.push("Sin interruptor: "+R.sinSw.join(", ")+".");
    if(R.swVacio.length)av.push("No prenden ninguna luz: "+R.swVacio.join(", ")+".");
    if(av.length)kids.push(h("p",{class:"msg bad",text:av.join(" ")}));
  }
  kids.push(h("div",{class:"sec",text:"Alturas (m) y circuitos"}));
  kids.push(h("div",{class:"rgrid"},[
    numField("Techo","ht",2.6,2,6,"m"),numField("Interruptor","hs",1.2,.5,2.5,"m"),
    numField("Toma","hc",.4,0,2,"m"),numField("Tablero","hp",1.5,.5,2.5,"m"),
    numField("Luces por circuito","nl",10,1,40,"",true),numField("Tomas por circuito","nt",4,1,20,"",true),
    numField("Registro cada","rg",15,0,200,"m, 0 = ninguno")
  ]));
  kids.push(h("div",{class:"sec",text:"Ductos y abrazaderas"}));
  kids.push(h("div",{class:"rgrid"},[
    numField("Largo de cada tubo","tl",3,.5,12,"m"),
    numField("Abrazadera cada","ab",1,0,3,"m, 0 = no contar",false,.1),
    numField("Mínimo por tubo","abm",2,1,6,"abrazaderas",true),
    numField("Tornillos por abrazadera","tn",1,0,4,"",true)
  ]));
  kids.push(h("div",{class:"vrow rpiso"},[h("span",{text:"Las tomas llegan por"}),
    mkBtn("Techo",P.piso?"":"on",function(){recSet("pt","t",true)}),mkBtn("Piso",P.piso?"on":"",function(){recSet("pt","p",true)})]));
  kids.push(h("p",{class:"fine",text:"Cada luz se enlaza sola con el interruptor más cercano. Para cambiarlo, toca un interruptor en el plano y elige «Luces que prende» (o toca una luz y «Su interruptor»). Para pasar una pieza a otro circuito, toca la pieza y «Circuito»; para cambiar la pastilla, el cable o el nombre de un circuito, toca «Editar» en su renglón. Los metros salen del dibujo: si mueves piezas, se recalculan."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",close)]));
  var box=h("div",{class:"box","data-rec":"1"},kids);
  d.appendChild(box);
  d.hidden=false;
  box.scrollTop=sc;
}
