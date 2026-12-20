/* ================= SÍMBOLOS PROPIOS =================
   Un símbolo propio es una pieza (como un mueble) que tú dibujas y guardas: nombre, medidas (ancho × fondo × alto, en metros),
   formas (rectángulo, elipse, línea, polilínea y texto) y, si es un mueble, su despiece (despiece.js).
   Las formas van normalizadas: x e y de -0.5 a 0.5 (0,0 es el centro; -0.5 es el borde izquierdo o de arriba), así que al
   cambiarle el tamaño a la pieza en el plano el dibujo se estira con ella.
   Se guardan en este aparato (biblioteca) y cada plano lleva además una copia de los que usa en S.defs = {id: símbolo}, para que el
   plano se abra igual en cualquier teléfono. Las piezas del plano son las de siempre (S.objs) con t = id del símbolo; pueden traer
   ht (alto en metros) y pv (valores de los parámetros del despiece).
   Archivos: un símbolo {formato:"simbolo-plano"} o una colección {formato:"simbolos-plano"}. */
var SIMKEY=KEY+"-simbolos",SIM={items:[]},UD={},SIM_BI={},SIM_MAX=300,SIM_FORMAS=120,SIM_PTS=200;   // SIM_BI: los símbolos que ya vienen de fábrica (agua y drenaje)
var SIM_SIN={rectangulo:"rect",cuadro:"rect",circulo:"elipse",ovalo:"elipse",ellipse:"elipse",circle:"elipse",polilinea:"poli",poligono:"poli",line:"linea",text:"texto"};

function simStr(s,n){return(typeof s==="string"?s:(typeof s==="number"?String(s):"")).trim().slice(0,n)}
function simNum(v,a,b,d){if(v==null||v==="")return d;v=Number(v);return isFinite(v)?clamp(v,a,b):d}
function simR4(v){return Math.round(v*10000)/10000}
function simNewId(){return"u"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function simSlug(s){
  var a="áàäâãéèëêíìïîóòöôõúùüûñç",b="aaaaaeeeeiiiiooooouuuunc",o=String(s).toLowerCase(),i,r="";
  for(i=0;i<o.length;i++){var k=a.indexOf(o.charAt(i));r+=k>=0?b.charAt(k):o.charAt(i)}
  return r.replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,34);
}

/* ---------- limpiar lo que viene de un archivo o de un plano ---------- */
function simCleanForma(f){
  if(!f||typeof f!=="object"||Array.isArray(f))return null;
  var t=simStr(f.t!=null?f.t:f.tipo,12).toLowerCase(),o,tmp,P=function(v){return simR4(simNum(v,-.75,.75,0))},cerr=!!f.c;
  if(SIM_SIN[t]){if(t==="poligono")cerr=true;t=SIM_SIN[t]}
  switch(t){
    case"rect":
      o={t:"rect",x1:P(f.x1),y1:P(f.y1),x2:P(f.x2),y2:P(f.y2)};
      if(o.x1>o.x2){tmp=o.x1;o.x1=o.x2;o.x2=tmp}
      if(o.y1>o.y2){tmp=o.y1;o.y1=o.y2;o.y2=tmp}
      tmp=simNum(f.r,0,.5,0);if(tmp>0)o.r=simR4(tmp);
      break;
    case"elipse":
      o={t:"elipse",cx:P(f.cx),cy:P(f.cy),rx:simR4(simNum(f.rx,.003,.75,.1)),ry:simR4(simNum(f.ry,.003,.75,.1))};break;
    case"linea":
      o={t:"linea",x1:P(f.x1),y1:P(f.y1),x2:P(f.x2),y2:P(f.y2)};break;
    case"poli":
      if(!Array.isArray(f.p))return null;
      o={t:"poli",p:[]};
      f.p.slice(0,SIM_PTS).forEach(function(q){if(Array.isArray(q)&&q.length>=2)o.p.push([P(q[0]),P(q[1])])});
      if(o.p.length<2)return null;
      if(cerr&&o.p.length>=3)o.c=1;
      break;
    case"texto":
      tmp=simStr(f.s,24);if(!tmp)return null;
      o={t:"texto",x:P(f.x),y:P(f.y),s:tmp,tam:simR4(simNum(f.tam,.03,1,.2))};break;
    default:return null;
  }
  if(f.d&&t!=="texto")o.d=1;
  if(f.f&&(t==="rect"||t==="elipse"||(t==="poli"&&o.c)))o.f=1;
  return o;
}
/* un símbolo limpio, o null si no sirve (necesita un id válido) */
function simClean(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  var id=simStr(raw.id,40);if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)||OB_T.hasOwnProperty(id)&&!UD[id])return null;
  var d={id:id,nombre:simStr(raw.nombre!=null?raw.nombre:raw.n,40)||"Símbolo",categoria:simStr(raw.categoria!=null?raw.categoria:raw.cat,30),
    ancho:simR4(simNum(raw.ancho!=null?raw.ancho:raw.w,.02,12,1)),
    fondo:simR4(simNum(raw.fondo!=null?raw.fondo:(raw.largo!=null?raw.largo:raw.h),.02,12,.6)),
    base:raw.base==="oval"||raw.base==="none"?raw.base:"rect",formas:[],mod:Math.max(0,Math.round(Number(raw.mod))||0)};
  var al=simNum(raw.alto,.005,6,0);if(al>0)d.alto=simR4(al);
  if(raw.rotulo===0||raw.rotulo===false)d.rotulo=0;
  (Array.isArray(raw.formas)?raw.formas:[]).slice(0,SIM_FORMAS).forEach(function(f){var q=simCleanForma(f);if(q)d.formas.push(q)});
  var z=raw.despiece?dzClean(raw.despiece):null;if(z)d.despiece=z;
  return simTplFix(d);
}
/* ajustes de una pieza puesta: ht (alto en m) y pv (parámetros del despiece) solo valen en los símbolos propios */
/* los materiales de la biblioteca que se pusieron en un mueble puesto en el plano: por material del diseño (mm) o por número de pieza (pm) */
function simCleanMm(mm,def){
  if(!mm||typeof mm!=="object"||Array.isArray(mm))return null;
  var ok={},o={},n=0;
  if(def&&def.despiece&&def.despiece.materiales)def.despiece.materiales.forEach(function(m){ok[m.k]=1});
  Object.keys(mm).slice(0,12).forEach(function(k){if(ok.hasOwnProperty(k)&&matIdOk(mm[k])){o[k]=mm[k];n++}});
  return n?o:null;
}
function simCleanPm(pm,def){
  if(!pm||typeof pm!=="object"||Array.isArray(pm))return null;
  var nz=(def&&def.despiece&&def.despiece.piezas)?def.despiece.piezas.length:0,o={},n=0;
  Object.keys(pm).slice(0,DZ_MAXZ).forEach(function(k){var i=+k;if(i>=0&&i<nz&&Math.floor(i)===i&&matIdOk(pm[k])){o[String(i)]=pm[k];n++}});
  return n?o:null;
}
function simCleanPv(pv,def){
  if(!pv||typeof pv!=="object"||Array.isArray(pv))return null;
  /* solo valen los parámetros que el símbolo tiene (sin despiece no hay parámetros) */
  var ok={};if(def&&def.despiece&&def.despiece.param)def.despiece.param.forEach(function(p){ok[p.k]=1});
  var o={},n=0;
  Object.keys(pv).slice(0,24).forEach(function(k){
    var v=pv[k];if(typeof v==="number"&&isFinite(v))v=String(v);
    if(!ok.hasOwnProperty(k)||typeof v!=="string")return;
    v=dzFx(v,60);if(v===""){return}
    o[k]=v;n++;
  });
  return n?o:null;
}

/* ---------- el registro: OB_T y OB_G conocen los símbolos propios ---------- */
function simReg(d){
  UD[d.id]=d;
  OB_T[d.id]={n:d.nombre,w:d.ancho,h:d.fondo,u:1};
  if(d.rotulo!==0&&!d.formas.some(function(f){return f.t==="texto"}))OB_T[d.id].lab=d.nombre.slice(0,16);
  FC_MUE=null;
}
function simUnreg(id){
  if(S&&S.defs&&S.defs[id])return;
  delete UD[id];delete OB_T[id];FC_MUE=null;
}
/* los de la biblioteca y los que lleva el plano de ahora */
function simIds(){
  var out=[],seen={};
  SIM.items.forEach(function(d){if(!seen[d.id]){seen[d.id]=1;out.push(d.id)}});
  if(S&&S.defs)Object.keys(S.defs).forEach(function(k){if(!seen[k]&&UD[k]&&!SIM_BI[k]){seen[k]=1;out.push(k)}});
  return out;
}
function simGrupo(){
  var g=null,i;
  for(i=0;i<OB_G.length;i++)if(OB_G[i][0]==="Mis símbolos")g=OB_G[i];
  if(!g){g=["Mis símbolos",[]];OB_G.push(g)}
  g[1]=simIds();
  return g;
}
simGrupo();
/* tras deshacer o rehacer: el registro vuelve a lo que dice el plano */
function simRegPlan(){
  if(!S||!S.defs)return;
  Object.keys(S.defs).forEach(function(k){var d=simClean(S.defs[k]);if(d)simReg(d)});
}

/* ---------- lo que lleva el plano (S.defs) ---------- */
function cleanDefsIn(st){
  if(st.defs===undefined)return;
  var src=(st.defs&&typeof st.defs==="object"&&!Array.isArray(st.defs))?st.defs:{},out={},n=0;
  Object.keys(src).slice(0,SIM_MAX).forEach(function(k){
    var r=src[k];if(r&&typeof r==="object"&&!Array.isArray(r)&&r.id==null)r.id=k;
    var d=simClean(r);if(d&&d.id===k){out[k]=d;n++}
  });
  if(n){st.defs=out;Object.keys(out).forEach(function(k){simReg(out[k])})}else delete st.defs;
}
/* al abrir un plano no se guardan los símbolos que ya no usa ninguna pieza */
function pruneDefsIn(st){
  if(!st.defs)return;
  var used={},add=function(a){(Array.isArray(a)?a:[]).forEach(function(o){if(o&&o.t)used[o.t]=1})},out={},n=0;
  add(st.objs);(Array.isArray(st.hojas)?st.hojas:[]).forEach(function(hj){if(hj)add(hj.objs)});
  Object.keys(st.defs).forEach(function(k){if(used[k]){out[k]=st.defs[k];n++}});
  if(n)st.defs=out;else delete st.defs;
}
function simFind(id){for(var i=0;i<SIM.items.length;i++)if(SIM.items[i].id===id)return SIM.items[i];return null}
function simPlanSet(d){if(!S)return;if(!S.defs)S.defs={};S.defs[d.id]=JSON.parse(JSON.stringify(d))}
/* el plano lleva la definición de id (la de la biblioteca si es más nueva que la que ya tenía) */
function simPlan(id){
  var d=UD[id];if(!d||!S)return;
  var lib=simFind(id),src=(lib&&(lib.mod||0)>=(d.mod||0))?lib:d,cur=S.defs&&S.defs[id];
  if(!cur||(src.mod||0)>(cur.mod||0))simPlanSet(src);
}
/* ¿hay una versión más nueva en la biblioteca que la del plano? */
function simNewer(id){
  var lib=simFind(id),cur=S&&S.defs&&S.defs[id];
  return!!(lib&&cur&&(lib.mod||0)>(cur.mod||0));
}

/* ---------- la biblioteca (en este aparato) ---------- */
function simLoad(){
  try{
    var r=JSON.parse(localStorage.getItem(SIMKEY)||"null");
    if(r&&Array.isArray(r.items)){
      SIM.items=[];
      r.items.slice(0,SIM_MAX).forEach(function(x){var d=simClean(x);if(d){SIM.items.push(d);simReg(d)}});
    }
  }catch(_){}
  simGrupo();
}
function simSave(){try{localStorage.setItem(SIMKEY,JSON.stringify({v:1,items:SIM.items}));return true}catch(_){return false}}
/* guarda (o reemplaza) un símbolo en la biblioteca; si el plano ya lo lleva, su copia se actualiza */
function simPut(d,quiet){
  var i,at=Date.now();
  d.mod=Math.max(at,(d.mod||0)+1);
  for(i=0;i<SIM.items.length;i++)if(SIM.items[i].id===d.id)break;
  if(i<SIM.items.length)SIM.items[i]=d;else SIM.items.push(d);
  simReg(d);simSave();simGrupo();
  if(S&&S.defs&&S.defs[d.id]){simPlanSet(d);if(!quiet)commit()}
  return d;
}
function simDel(id){
  SIM.items=SIM.items.filter(function(x){return x.id!==id});
  simSave();simUnreg(id);simGrupo();
}
function simDup(id){
  var d=simFind(id)||UD[id];if(!d)return null;
  var c=JSON.parse(JSON.stringify(d));c.id=simNewId();c.nombre=(d.nombre+" (copia)").slice(0,40);c.mod=0;
  return simPut(simClean(c));
}
function simCats(){
  var out=[],seen={};
  SIM.items.forEach(function(d){var c=d.categoria||"Sin colección";if(!seen[c]){seen[c]=1;out.push(c)}});
  return out;
}

/* ---------- archivos: un símbolo, una colección, o los símbolos de la copia de un plano ---------- */
function simOut(d){return JSON.parse(JSON.stringify(d))}
function simJsonOne(d){return JSON.stringify({formato:"simbolo-plano",version:1,simbolo:simOut(d)},null,1)}
function simJsonCol(list,nombre){return JSON.stringify({formato:"simbolos-plano",version:1,coleccion:nombre||"Mis símbolos",simbolos:list.map(simOut)},null,1)}
function simFileName(n,ext){
  var s=String(n||"").replace(/[^A-Za-z0-9À-ɏ _.\-]/g,"").replace(/\s+/g," ").trim().slice(0,40);
  return(s||"Simbolos")+ext;
}
/* de un texto saca los símbolos limpios: {ok:[…],bad:n} o {err} */
function simParse(text){
  var j;
  try{j=JSON.parse(String(text).trim())}catch(_){return{err:"Eso no es un JSON válido. Copia el texto completo, de la primera llave a la última."}}
  var list=[],cat="";
  function addAll(a){(Array.isArray(a)?a:[]).forEach(function(r){list.push(r)})}
  if(Array.isArray(j))addAll(j);
  else if(j&&typeof j==="object"){
    cat=simStr(j.coleccion,30);
    if(j.simbolo&&typeof j.simbolo==="object")list.push(j.simbolo);
    else if(Array.isArray(j.simbolos))addAll(j.simbolos);
    else if(j.plano&&j.plano.defs&&typeof j.plano.defs==="object")Object.keys(j.plano.defs).forEach(function(k){list.push(j.plano.defs[k])});
    else if(j.defs&&typeof j.defs==="object"&&!Array.isArray(j.defs))Object.keys(j.defs).forEach(function(k){list.push(j.defs[k])});
    else if(j.formas||j.nombre)list.push(j);
  }
  var out=[],bad=0,seen={};
  list.slice(0,SIM_MAX).forEach(function(r){
    if(!r||typeof r!=="object"||Array.isArray(r)){bad++;return}
    var id=simStr(r.id,40);
    if(!/^[A-Za-z0-9_-]{1,40}$/.test(id)){var sl=simSlug(r.nombre!=null?r.nombre:r.n);id=sl?"s_"+sl:simNewId()}
    r.id=id;
    if(cat&&!r.categoria&&!r.cat)r.categoria=cat;
    var d=simClean(r);
    if(!d||seen[d.id]){bad++;return}
    seen[d.id]=1;out.push(d);
  });
  return out.length?{ok:out,bad:bad}:{err:"No encontré símbolos en ese JSON. Tiene que traer «simbolos» (o «simbolo») con nombre, ancho y fondo."};
}
/* los suma a la biblioteca: los que ya estaban (mismo id) se actualizan */
function simImport(list){
  var nuevos=0,act=0;
  list.forEach(function(d){
    var ya=simFind(d.id);
    d.mod=d.mod||0;
    if(ya){act++;if((d.mod||0)<=(ya.mod||0))d.mod=ya.mod||0}else nuevos++;
    simPut(d,true);
  });
  if(S&&S.defs&&list.some(function(d){return S.defs[d.id]}))commit();
  return{nuevos:nuevos,act:act};
}

/* ---------- las formas, en las medidas de la pieza (w × h en unidades de hoja, centro en 0,0) ----------
   sc = cuántas unidades de hoja vale una unidad de estas medidas (1 en el plano): así el texto y las rayas se ven igual en todos lados.
   Las rayas (d) se parten en pedacitos. Devuelve trazos {k:"l"}, óvalos {k:"e"}, esquinas redondeadas {k:"rr"},
   rellenos {k:"fill"} y textos {k:"t"}. */
function simPrims(ud,w,h,sc){
  sc=sc||1;
  var out=[],m=Math.min(w,h),dash=Math.max(3/sc,m*.07);
  function X(v){return v*w}
  function Y(v){return v*h}
  function seg(x1,y1,x2,y2,d){
    if(!d){out.push({k:"l",x1:x1,y1:y1,x2:x2,y2:y2});return}
    var L=Math.hypot(x2-x1,y2-y1),n=Math.max(1,Math.round(L/(dash*1.7))),i,a,b;
    for(i=0;i<n;i++){a=i/n;b=(i+.6)/n;out.push({k:"l",x1:x1+(x2-x1)*a,y1:y1+(y2-y1)*a,x2:x1+(x2-x1)*b,y2:y1+(y2-y1)*b})}
  }
  (ud.formas||[]).forEach(function(f){
    var a,b,c,d,i,n,pts;
    switch(f.t){
      case"rect":
        a=X(f.x1);b=Y(f.y1);c=X(f.x2);d=Y(f.y2);
        if(f.f)out.push({k:"fill",p:[[a,b],[c,b],[c,d],[a,d]]});
        if(f.r>0&&!f.d)out.push({k:"rr",x0:a,y0:b,x1:c,y1:d,r:Math.max(1/sc,Math.min(f.r*m,(c-a)/2,(d-b)/2))});
        else{seg(a,b,c,b,f.d);seg(c,b,c,d,f.d);seg(c,d,a,d,f.d);seg(a,d,a,b,f.d)}
        break;
      case"elipse":
        if(f.f){pts=[];for(i=0;i<24;i++)pts.push([X(f.cx)+Math.cos(i/24*6.2832)*X(f.rx),Y(f.cy)+Math.sin(i/24*6.2832)*Y(f.ry)]);out.push({k:"fill",p:pts})}
        out.push({k:"e",cx:X(f.cx),cy:Y(f.cy),rx:Math.max(.5/sc,X(f.rx)),ry:Math.max(.5/sc,Y(f.ry))});
        break;
      case"linea":
        seg(X(f.x1),Y(f.y1),X(f.x2),Y(f.y2),f.d);break;
      case"poli":
        pts=f.p.map(function(q){return[X(q[0]),Y(q[1])]});
        var m0=out.length;
        if(f.f&&f.c)out.push({k:"fill",p:pts});
        n=pts.length;
        for(i=0;i<n-1;i++)seg(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],f.d);
        if(f.c&&n>2)seg(pts[n-1][0],pts[n-1][1],pts[0][0],pts[0][1],f.d);
        if(f._o)for(i=m0;i<out.length;i++)out[i].o=1;        // el contorno de la huella (una L): igual de firme que el de un mueble recto
        break;
      case"texto":
        out.push({k:"t",x:X(f.x),y:Y(f.y),s:f.s,sz:clamp(f.tam*m*sc,7,48)/sc});
        break;
    }
  });
  return out;
}
/* los puntos de la elipse de la base (para el relleno y el DXF) */
function simOvalPts(hw,hh,n){var p=[],i;for(i=0;i<n;i++)p.push([Math.cos(i/n*6.2832)*hw,Math.sin(i/n*6.2832)*hh]);return p}

/* ---------- en el DXF: el contorno y las formas (los óvalos, en 24 tramos) ---------- */
function simDxf(o,L0){
  var ud=UD[o.t];if(!ud)return;
  if(o.dyn)ud=o.dyn;                        // una L: su contorno de verdad (viene calculado con la medida y el lado que tiene)
  function L2(a,b,c,d){L0(a,-b,c,-d)}   // en el DXF el eje Y sube; en la pieza baja
  simPrims(ud,o.w,o.h,100).forEach(function(s){
    var i,p,q,n;
    if(s.k==="l")L2(s.x1,s.y1,s.x2,s.y2);
    else if(s.k==="e"){n=24;for(i=0;i<n;i++){p=[s.cx+Math.cos(i/n*6.2832)*s.rx,s.cy+Math.sin(i/n*6.2832)*s.ry];q=[s.cx+Math.cos((i+1)/n*6.2832)*s.rx,s.cy+Math.sin((i+1)/n*6.2832)*s.ry];L2(p[0],p[1],q[0],q[1])}}
    else if(s.k==="rr"){L2(s.x0,s.y0,s.x1,s.y0);L2(s.x1,s.y0,s.x1,s.y1);L2(s.x1,s.y1,s.x0,s.y1);L2(s.x0,s.y1,s.x0,s.y0)}
  });
  if(ud.base==="oval"){var pts=simOvalPts(o.w/2,o.h/2,24),i2;for(i2=0;i2<24;i2++)L2(pts[i2][0],pts[i2][1],pts[(i2+1)%24][0],pts[(i2+1)%24][1])}
}

/* ---------- en el plano: las formas dentro de la pieza (a mano alzada, como el resto) y la tarjeta de ajustes ---------- */
function simDrawIn(g,o,ud,M,col,k,pv){
  var lr=normRot(o.rot||0);
  if(lr>90||lr<=-90)lr=normRot(lr+180);
  simPrims(ud,o.w,o.h,1).forEach(function(p){
    var a,b,off,ar;
    switch(p.k){
      case"l":a=M(p.x1,p.y1);b=M(p.x2,p.y2);ln(g,a[0],a[1],b[0],b[1],col,(p.o?1.8:1.3)*k,{amp:.3,over:.5,single:true});break;
      case"e":obEll(g,M,p.cx,p.cy,p.rx,p.ry,col,1.3*k);break;
      case"rr":obRound(g,M,p.x0,p.y0,p.x1,p.y1,p.r,col,1.3*k);break;
      case"fill":el(g,"polygon",{points:p.p.map(function(q){var m=M(q[0],q[1]);return f1(m[0])+","+f1(m[1])}).join(" "),fill:col,"fill-opacity":p.o?.07:.14,stroke:"none"});break;
      case"t":
        if(pv)break;
        a=M(p.x,p.y);off=p.sz*.32;ar=lr*Math.PI/180;
        tx(g,a[0]-off*Math.sin(ar),a[1]+off*Math.cos(ar),p.s,{size:p.sz,anchor:"middle",cls:"hand",fill:col,rot:lr,jit:.2,halo:2.5});
        break;
    }
  });
}
function simInsp(box,o){
  var ud=UD[o.t];if(!ud)return;
  var ht=mkNum(fmtM((o.ht>0?o.ht:(ud.alto||0))*S.ppm),function(n){var c=selObj();if(!c)return;if(n>0)c.ht=simR4(clamp(n,.005,6));else delete c.ht;commit()},"Alto en "+unName(),"len");
  box.appendChild(h("label",{class:"f"},["Alto ("+unAb()+")",ht]));
  if(ud.despiece){
    var wc=h("div",{class:"acts l",role:"group","aria-label":"Ancho del módulo en centímetros"});
    wc.appendChild(h("small",{class:"fine",text:"Ancho (cm):"}));
    [30,45,60,80,90,120].forEach(function(cm){
      wc.appendChild(mkBtn(String(cm),"mini"+(Math.abs(o.w-cm/100*S.ppm)<.6?" on":""),function(){var c=selObj();if(!c)return;c.w=r1(clamp(cm/100*S.ppm,5,3000));commit()},"Poner el ancho en "+cm+" centímetros"));
    });
    box.appendChild(wc);
    var sg=dzSideSeg(o,ud,function(v){var c=selObj();if(!c)return;if(v)c.fl=1;else delete c.fl;commit()});
    if(sg)box.appendChild(sg);
    box.appendChild(mkBtn("Despiece","",function(){var c=selObj();if(c)sdOpenInst(c.id)},"Lista de cortes de este mueble"));
  }
  box.appendChild(mkBtn("Editar símbolo","",function(){var c=selObj();if(c){SDG.stack=[];sdEditId(c.t)}},"Abrir este símbolo en el diseñador"));
  box.appendChild(mkBtn("Clonar y editar","",function(){var c=selObj();if(c)simCloneEdit(c)},"Hacer una copia de este símbolo para esta pieza y abrirla en el diseñador, sin tocar el original"));
  if(!simFind(o.t))box.appendChild(mkBtn("Guardar en mis símbolos","",function(){
    var c=simClean(JSON.parse(JSON.stringify(UD[o.t])));
    if(c){simPut(c);toast("Guardado en tus símbolos")}
  },"Guardar este símbolo en tu biblioteca para usarlo en otros planos"));
}
