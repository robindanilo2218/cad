/* ================= MODELO: estado, geometría, operaciones, historial ================= */
var S=null;                 // estado del plano (todo lo que se guarda)
var KEY="plano-editor-v1";
var PKEY=KEY,SLOT=1,SLOT_SHARED=false,SLOT_MAX=9,SLOT_LOST=false,SLOT_NUEVO=false;   // dónde se guarda el plano de esta pestaña: el primero usa KEY; los demás, KEY-p2 … -p9 (ver pestanas.js)
var hist=[],hi=0;
var onChange=function(){};

/* ---------- hojas (niveles) y tamaño del papel ----------
   S guarda siempre el contenido de la hoja que estás viendo (nodes, walls, wins, syms, txts, dims), con su escala
   (ppm) y el tamaño de su papel (pw × ph; si no está, 850 × 1100 = carta vertical). Las demás hojas viven completas en
   S.hojas[i]; la hoja activa solo deja ahí su {id, n}. S.cur es el número de la hoja activa.
   Un plano sin S.hojas es de una sola hoja, igual que siempre. */
var HKEYS=["nodes","walls","wins","syms","txts","dims","rooms","objs","pipes","terr","techo"];
var mosVer={},mosNoShift=false,mosSwapped=false;   // vista de varias hojas: versión de cada hoja, «no corras la vista» y «hubo cambio de hoja»
function syncSheet(){PW=(S&&S.pw>0)?S.pw:850;PH=(S&&S.ph>0)?S.ph:1100}
function putSize(o,w,h){if(w>0&&h>0&&!(w===850&&h===1100)){o.pw=w;o.ph=h}else{delete o.pw;delete o.ph}}
function fixSize(o){
  var w=Math.round(Number(o.pw)),h=Math.round(Number(o.ph));
  if(w>=400&&w<=3700&&h>=400&&h<=3700)putSize(o,w,h);else{delete o.pw;delete o.ph}
}
function hojaCount(){return S.hojas?S.hojas.length:1}
function curHojaId(st){st=st||S;return st.hojas&&st.hojas[st.cur]?st.hojas[st.cur].id:""}
/* todas las hojas con su contenido (la activa, con los arreglos vivos de S) */
function hojaViews(st){
  st=st||S;
  var sw=function(o){return o.pw>0?o.pw:850},sh=function(o){return o.ph>0?o.ph:1100};
  if(!st.hojas)return[{i:0,id:"",n:"Nivel 1",act:true,pw:sw(st),ph:sh(st),ppm:st.ppm,nodes:st.nodes,walls:st.walls,wins:st.wins,syms:st.syms,txts:st.txts,dims:st.dims,rooms:st.rooms,objs:st.objs,pipes:st.pipes,terr:st.terr}];
  return st.hojas.map(function(hj,i){
    var a=i===st.cur,src=a?st:hj,o={i:i,id:hj.id,n:hj.n,act:a,pw:sw(src),ph:sh(src),ppm:src.ppm};
    HKEYS.forEach(function(k){o[k]=src[k]});
    return o;
  });
}
/* los símbolos de todas las hojas, en el orden de las hojas (de ahí salen los números T1, L1…) */
function allSyms(st){
  st=st||S;if(!st.hojas)return st.syms;
  var out=[];hojaViews(st).forEach(function(v){out=out.concat(v.syms)});return out;
}
/* pasa la hoja j a ser la activa de st: solo cambia arreglos de lugar, no copia nada */
function swapTo(st,j){
  if(!st.hojas||j===st.cur||j<0||j>=st.hojas.length)return false;
  if(st===S){if(!mosNoShift)mosShift(j);mosDirty(st.hojas[st.cur].id);mosSwapped=true}   // varias hojas a la vez: la vista sigue a la hoja nueva y la que sale se vuelve a dibujar
  var a=st.hojas[st.cur],b=st.hojas[j];
  HKEYS.forEach(function(k){a[k]=st[k];st[k]=b[k];delete b[k]});
  a.ppm=st.ppm;st.ppm=b.ppm;delete b.ppm;
  var aw=st.pw,ah=st.ph,bw=b.pw,bh=b.ph;
  delete a.pw;delete a.ph;delete b.pw;delete b.ph;
  putSize(a,aw,ah);putSize(st,bw,bh);
  st.cur=j;
  return true;
}
function shallow(o){var c={};for(var k in o)c[k]=o[k];return c}
/* una copia de st (sin tocar st) con la hoja i como activa: sirve para dibujar o imprimir otra hoja */
function viewHoja(i,st){
  st=st||S;
  if(!st.hojas||i===st.cur)return st;
  var c=shallow(st);c.hojas=st.hojas.map(shallow);swapTo(c,i);return c;
}

function newId(p){return p+(S.seq++)}
function byId(a,id){for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
function wallOf(id){return byId(S.walls,id)}

/* ---------- croquis original (el que dibujaste en el papel) ---------- */
function initialState(){
  var st={v:1,seq:1,ppm:75,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],extras:[],ticks:{},par:{m:6,mar:10},
    listNotes:"S3 (junto a la abertura de 1 m) lo conté como interruptor.\nSi la secadora es de 240 V, su toma (T4 o T5) cambia a 240 V con pastilla de 2 polos."};
  function id(p){return p+(st.seq++)}
  var K=.455,PX=156,PY=182;
  function X(u){return PX+u*K}
  function Y(u){return PY+u*K}
  var L=X(0),R=X(1370),T0=Y(0),B=Y(1230),h=WH;
  var xs1=X(530),xs2=X(710),ys=Y(670),ly=Y(880),bl=X(175),br=X(900);
  function N(x,y){var k=id("n");st.nodes[k]={x:r1(x),y:r1(y)};return k}
  function Wl(a,b){var k=id("w");st.walls.push({id:k,a:a,b:b});return k}
  function Wn(w,off,len){st.wins.push({id:id("v"),w:w,off:r1(off),len:r1(len)})}
  function Sy(t,ux,uy,tg,r,on){var o={id:id("s"),t:t,x:r1(X(ux)),y:r1(Y(uy)),on:on===0?0:1,tg:tg};if(r)o.r=r;st.syms.push(o)}
  function Tx(x,y,s,sz,an,o){o=o||{};st.txts.push({id:id("t"),x:r1(x),y:r1(y),s:s,sz:sz,an:an||"start",col:o.col||"ink",hand:o.hand?1:0,rot:o.rot||0,ch:o.ch?1:0,ul:o.ul?1:0,jit:o.jit==null?.7:o.jit})}
  function Dm(x1,y1,x2,y2,s,sz){st.dims.push({id:id("d"),x1:r1(x1),y1:r1(y1),x2:r1(x2),y2:r1(y2),s:s||"",sz:sz||16})}

  var nTL=N(L,T0),nA=N(xs1,T0),nB=N(xs2,T0),nTR=N(R,T0),nLL=N(L,ly),nBL=N(L,B),nBLr=N(bl-h,B),nBRl=N(br+h,B),nBR=N(R,B),nRL=N(R,ly),nCa=N(xs1,ys),nCb=N(xs2,ys),nLe=N(xs1-h,ly),nPe=N(xs2+h,ly);
  var wTL=Wl(nTL,nA),wTR=Wl(nB,nTR),wRU=Wl(nTR,nRL),wLU=Wl(nTL,nLL),wBL=Wl(nBL,nBLr);
  Wl(nA,nB);Wl(nRL,nBR);Wl(nLL,nBL);Wl(nBRl,nBR);
  Wl(nA,nCa);Wl(nB,nCb);Wl(nCa,nCb);Wl(nLL,nLe);Wl(nRL,nPe);
  Wn(wTL,X(165)-L,X(440)-X(165));
  Wn(wTR,X(865)-xs2,X(1150)-X(865));
  Wn(wLU,Y(364)-T0,Y(763)-Y(364));
  Wn(wRU,Y(268)-T0,Y(598)-Y(268));
  Wn(wBL,X(40)-L,X(135)-X(40));

  [[36,123,14,-13,"start"],[495,68,-14,-13,"end"],[181,845,14,-12,"start"],[93,915,-15,5,"end"],[181,915,15,5,"start"],
   [619,366,14,-13,"start"],[745,352,14,-13,"start"],[1334,177,-14,-13,"end"],[1013,778,14,-13,"start"],[833,915,14,-12,"start"]
  ].forEach(function(q){Sy("t120",q[0],q[1],[q[2],q[3],q[4]])});
  [[274,431,13,17,-15,"start"],[620,761,9.5,14,-12,"start"],[1044,461,13,17,-15,"start"]].forEach(function(q){Sy("luz",q[0],q[1],[q[3],q[4],q[5]],q[2])});
  [[462,653,-17,-9,"end"],[819,591,17,-9,"start"],[940,1185,17,-9,"start"]].forEach(function(q){Sy("sw",q[0],q[1],[q[2],q[3],q[4]])});
  [[750,591,0,-23,"middle"],[868,1170,-21,4,"end"]].forEach(function(q){Sy("t120",q[0],q[1],[q[2],q[3],q[4]],0,0)});

  /* medidas que anotaste en el croquis */
  Tx(X(82),T0-14,"1.25",16,"middle");Tx(X(302),T0-17,"1.7",20,"middle");Tx(X(1008),T0-17,"4 m",20,"middle");Tx(X(1262),T0-14,"1 m",16,"middle");
  Tx(X(1008),T0+36,"1.66",17,"middle");Tx(R+14,Y(100),"1.14",16);Tx(R+14,Y(455),"1.77",20);
  Tx(L-14,Y(150),"1.29",16,"end");Tx(L-50,Y(150),"?",15,"end",{col:"red",jit:.5});
  Tx(L-14,Y(575),"3.9",20,"end");Tx(L-46,Y(575),"?",16,"end",{col:"red",jit:.5});Tx(L+17,Y(575),"7.6",17);
  Tx(X(40),Y(985),"Lavadora",17);Tx(X(40),Y(1030),"Secadora",17);
  Tx(X(87),B+h+21,"43 cm",14.5,"middle");Tx(X(87),B+h+39,"Vent. A: 1.29",14.5,"middle");
  Tx(X(560),B+h+37,"0.5 m – 1 m",15,"middle");
  Tx(X(785),Y(960),"1.2 m",15,"middle",{rot:-90});Tx(X(785),Y(960)+31,"?",16,"middle",{rot:-90,col:"red",jit:.5});
  Dm(xs1,Y(845),xs2,Y(845),"1.8 m",16);
  Dm(L-16,ly,L-16,Y(995),"40 cm",14.5);Dm(L-16,Y(995),L-16,B,"1.20 m",14.5);
  Dm(bl,Y(1100),X(741),Y(1100),"3.1 m",17);Dm(X(775),Y(1100),br,Y(1100),"1 m",16);Dm(br,Y(1100),R,Y(1100),"2.93",19);
  Dm(X(348),B+h+17,X(771),B+h+17,"",15);

  /* título, notas y firma de la hoja */
  Tx(108,78,"Plano eléctrico",46,"start",{hand:1,ch:1,ul:1,jit:.4});
  Tx(108,114,"croquis de campo · 03/09/2026 · sin escala · medidas en metros",15.5,"start",{ch:1});
  Tx(520,846,"Notas",30,"start",{hand:1,ch:1,ul:1,jit:.4});
  var notas=[["Croquis sin escala: las medidas","son las que anotaste en el papel."],["Por confirmar en sitio: S3 y los","2 tachados (X1 y X2)."],["? = medida que no se leía bien."],["Sin ubicar: la marca en L con","\"0.57 cm\"."]];
  var ny=886;notas.forEach(function(par){par.forEach(function(s){Tx(520,ny,s,15,"start",{ch:1});ny+=22});ny+=7});
  Tx(636,1068,"RGM Inc.",42,"start",{hand:1,ch:1,ul:1,jit:.8});
  return st;
}

/* ---------- plano de ejemplo: lo que se ve la primera vez y lo que vuelve «Volver al plano de ejemplo» (src/ejemplo.js) ---------- */
/* el texto del ejemplo; las pruebas pueden fijar otro con window.__planoDefault (un JSON) */
function ejemploTexto(){var d=window.__planoDefault;return typeof d==="string"&&d.charAt(0)==="{"?d:CASA_EJEMPLO}
function planoEjemplo(){
  var st=null;
  /* las pruebas viejas piden el croquis de siempre con window.__planoDefault="croquis" */
  if(window.__planoDefault!=="croquis"){
    try{st=ensureShape(JSON.parse(ejemploTexto()))}catch(_){st=null}
    if(st)try{escAdopta(st)}catch(_){}
  }
  return st||initialState();
}

function okN(v){return typeof v==="number"&&isFinite(v)}
function okId(v){return typeof v==="string"&&v.length>0&&v.length<40}
function arrOf(a){return Array.isArray(a)?a:[]}
/* lo que una hoja de detalle guarda: de qué nivel y cuarto es, y lo que tenía dibujado antes */
function detLimpia(d,seq,yo){
  if(!d||typeof d!=="object"||Array.isArray(d)||!okId(d.h)||!okId(d.r)||d.h===yo)return null;
  var o={h:d.h,r:d.r},g=d.g;
  if(d.an)o.an=1;
  if(typeof d.n==="string"&&d.n)o.n=d.n.slice(0,40);
  if(g&&typeof g==="object"&&!Array.isArray(g)){
    var t={v:1,seq:seq,ppm:g.ppm,nodes:(g.nodes&&typeof g.nodes==="object"&&!Array.isArray(g.nodes))?g.nodes:{},walls:arrOf(g.walls),wins:g.wins,syms:g.syms,txts:g.txts,dims:g.dims,rooms:g.rooms,objs:g.objs,pipes:g.pipes,terr:g.terr,techo:g.techo},z={};
    ensureShape(t);
    HKEYS.forEach(function(k){if(t[k]!==undefined)z[k]=t[k]});z.ppm=t.ppm;o.g=z;
    if(d.v==="d")o.v="d";
  }
  return o;
}
/* revisa un plano que viene de afuera (guardado, nube o archivo): quita lo que no sirve y rellena lo que falta; null si no es un plano */
function ensureShape(st){
  if(!st||typeof st!=="object"||Array.isArray(st)||!st.nodes||typeof st.nodes!=="object"||Array.isArray(st.nodes)||!Array.isArray(st.walls))return null;
  var k,n;
  cleanDefsIn(st);
  for(k in st.nodes){n=st.nodes[k];if(!n||!okN(n.x)||!okN(n.y))delete st.nodes[k]}
  st.walls=st.walls.filter(function(w){return w&&okId(w.id)&&st.nodes[w.a]&&st.nodes[w.b]&&w.a!==w.b});
  st.walls.forEach(function(w){                                      // mat: de qué es la pared (lo normal, block); mv: qué muebles salen en su vista
    if(w.mat!=="yeso"&&w.mat!=="no"&&w.mat!=="madera")delete w.mat;
    if(w.mx!==0&&w.mx!==1&&w.mx!==2)delete w.mx;               // pared de madera: exterior, de carga o liviana
    if(w.cu!==undefined&&!okId(w.cu))delete w.cu;       // qué cuarto cuenta una pared compartida
    if(w.ac!==undefined){var ac={},a1=w.ac&&acabLimpia(w.ac.p),a2=w.ac&&acabLimpia(w.ac.m);if(a1)ac.p=a1;if(a2)ac.m=a2;if(a1||a2)w.ac=ac;else delete w.ac}   // acabado de cada cara
    if(w.mv&&(typeof w.mv!=="object"||Array.isArray(w.mv)))delete w.mv;
  });
  var wid={};st.walls.forEach(function(w){wid[w.id]=1});
  st.wins=arrOf(st.wins).filter(function(v){return v&&okId(v.id)&&wid[v.w]&&okN(v.off)&&okN(v.len)});
  st.wins.forEach(winClean);
  st.syms=arrOf(st.syms).filter(function(s){return s&&okId(s.id)&&SYMNAME[s.t]&&okN(s.x)&&okN(s.y)});
  st.syms.forEach(function(s){motClean(s);tfClean(s);lzClean(s);if(!tsOk(s.ts))delete s.ts;else s.ts=Math.round(s.ts*100)/100;if(s.on!==0)s.on=1;if(!okN(s.rot)||!s.rot)delete s.rot;if(typeof s.ah=="number"&&s.ah>=0&&s.ah<=6)s.ah=Math.round(s.ah*100)/100;else delete s.ah;if(s.rg!=="s"&&s.rg!=="n")delete s.rg});
  st.txts=arrOf(st.txts).filter(function(t){return t&&okId(t.id)&&typeof t.s==="string"&&okN(t.x)&&okN(t.y)});
  st.txts.forEach(function(t){
    if(!okN(t.sz)||t.sz<4||t.sz>200)t.sz=17;
    if(t.an!=="middle"&&t.an!=="end")t.an="start";
    if(t.col!=="red")t.col="ink";
    if(!okN(t.rot))t.rot=0;if(!okN(t.jit))t.jit=.7;
    t.hand=t.hand?1:0;t.ch=t.ch?1:0;t.ul=t.ul?1:0;
  });
  st.dims=arrOf(st.dims).filter(function(d){return d&&okId(d.id)&&okN(d.x1)&&okN(d.y1)&&okN(d.x2)&&okN(d.y2)});
  st.dims.forEach(function(d){
    if(typeof d.s!=="string")d.s="";if(!okN(d.sz))d.sz=16;
    if(d.ar){
      /* una flecha: forma, cuánto se dobla, puntas, color y grosor; nada de lo de las medidas */
      d.ar=1;d.s=d.s.slice(0,80);
      delete d.lb;delete d.col;delete d.st;
      if(d.sh!=="c"&&d.sh!=="o"&&d.sh!=="z")delete d.sh;
      if(d.sh&&okN(d.cv)&&Math.abs(d.cv)>=.001)d.cv=Math.round(clamp(d.cv,-.8,.8)*1000)/1000;else delete d.cv;
      if(!d.sh)delete d.cv;
      if(d.hd!==0&&d.hd!==2)delete d.hd;
      if(!arColRow(d.ac))delete d.ac;
      if(!(okN(d.w)&&d.w>0&&d.w<=12))delete d.w;else d.w=Math.round(d.w*100)/100;
      return;
    }
    delete d.ar;delete d.sh;delete d.cv;delete d.hd;delete d.ac;delete d.w;
    if(d.lb!=="d"&&d.lb!=="r")delete d.lb;
    if(!dimColRow(d.col))delete d.col;
    if(!(Array.isArray(d.st)&&d.st.length===2&&okN(d.st[0])&&okN(d.st[1])&&Math.abs(d.st[0])<=400&&Math.abs(d.st[1])<=400))delete d.st;
    else d.st=[r1(d.st[0]),r1(d.st[1])];
  });
  /* cuartos: nombre, un punto adentro, alto de techo y si es exterior; sin cuartos no queda el campo */
  if(st.rooms!==undefined){
    st.rooms=arrOf(st.rooms).filter(function(r){return r&&okId(r.id)&&okN(r.x)&&okN(r.y)});
    st.rooms.forEach(function(r){
      r.n=(typeof r.n==="string"?r.n.trim():"").slice(0,30);
      if(!(typeof r.ht==="number"&&r.ht>=1&&r.ht<=12))delete r.ht;else r.ht=Math.round(r.ht*1000)/1000;
      if(r.ex)r.ex=1;else delete r.ex;
      if(r.zona!=="c"&&r.zona!=="p")delete r.zona;                              // área común o privada
      if(r.piso&&!(typeof r.piso==="object"&&r.piso.l>=5&&r.piso.l<=300&&r.piso.a>=5&&r.piso.a<=300))delete r.piso;
      if(r.cielo!=="61"&&r.cielo!=="122"&&r.cielo!=="ty")delete r.cielo;
      lzCleanRoom(r);                                                          // para qué es y los colores, para el cálculo de luz
      /* techo inclinado: tk 1 = una agua, 2 = dos aguas, 3 = cuatro aguas; hb el otro alto (m); td cuál borde es el bajo (una agua: 1, 2 o 3; sin él, el de arriba) o hacia dónde corre la cumbrera (dos aguas: 1, vertical; sin él, horizontal) */
      if(r.ex||!(r.tk===1||r.tk===2||r.tk===3)){delete r.tk;delete r.hb;delete r.td}
      else{
        if(typeof r.hb==="number"&&r.hb>=1&&r.hb<=12)r.hb=Math.round(r.hb*1000)/1000;else delete r.hb;
        if(!((r.tk===1||r.tk===2)&&r.td===1||(r.tk===1&&(r.td===2||r.td===3))))delete r.td;          // a cuatro aguas no hay hacia dónde
      }
      /* ld: cuánto se corre el nombre y el área del punto de adentro (solo si algo estorba en el centro) */
      if(Array.isArray(r.ld)&&r.ld.length===2&&okN(r.ld[0])&&okN(r.ld[1])&&Math.abs(r.ld[0])<3000&&Math.abs(r.ld[1])<3000)r.ld=[Math.round(r.ld[0]*10)/10,Math.round(r.ld[1]*10)/10];else delete r.ld;
    });
    if(!st.rooms.length)delete st.rooms;
  }
  /* techo (láminas o losa): lo que se eligió en «Ambientes» › «Techo» */
  if(st.techo!==undefined){var th2=techoClean(st.techo);if(th2)st.techo=th2;else delete st.techo}
  /* gradas y muebles: tipo conocido, centro, tamaño, giro, nombre y (gradas) escalones; sin piezas no queda el campo */
  if(st.objs!==undefined){
    st.objs=arrOf(st.objs).filter(function(o){return o&&okId(o.id)&&OB_T[o.t]&&okN(o.x)&&okN(o.y)&&okN(o.w)&&okN(o.h)&&o.w>=2&&o.w<=4000&&o.h>=2&&o.h<=4000});
    st.objs.forEach(function(o){
      o.w=r1(o.w);o.h=r1(o.h);
      if(!okN(o.rot)||!normRot(o.rot))delete o.rot;else o.rot=normRot(o.rot);
      o.n=typeof o.n==="string"?o.n.trim().slice(0,24):"";if(!o.n)delete o.n;
      if(o.t==="gra"&&typeof o.ns==="number"&&o.ns>=2&&o.ns<=60)o.ns=Math.round(o.ns);else delete o.ns;
      if((o.t==="gra"||(UD[o.t]&&UD[o.t].despiece)||(MBC&&MBC[o.t]&&MBC[o.t].asim))&&o.fl)o.fl=1;else delete o.fl;
      if(okN(o.ht)&&o.ht>=.005&&o.ht<=6)o.ht=Math.round(o.ht*1000)/1000;else delete o.ht;      // alto del mueble (m); az: a qué altura del piso va colgado (m)
      if(okN(o.az)&&o.az>=0&&o.az<=6)o.az=Math.round(o.az*100)/100;else delete o.az;
      if(o.sp!=null){var spo=null;["i","d","f","a"].forEach(function(k){var v=o.sp[k];if(okN(v)&&v>=0&&v<=3){(spo=spo||{})[k]=Math.round(v*1000)/1000}});if(spo)o.sp=spo;else delete o.sp}   // lo libre que pide por cada lado (m)
      if(UD[o.t]){
        var pvc=simCleanPv(o.pv,UD[o.t]);if(pvc)o.pv=pvc;else delete o.pv;
        var mmc=simCleanMm(o.mm,UD[o.t]),pmc=simCleanPm(o.pm,UD[o.t]);
        if(mmc)o.mm=mmc;else delete o.mm;
        if(pmc)o.pm=pmc;else delete o.pm;
      }else{delete o.pv;delete o.mm;delete o.pm}
    });
    if(!st.objs.length)delete st.objs;
  }
  /* tubería: tipo conocido, diámetro de la lista de su tipo y puntas; sin tubos no queda el campo */
  if(st.pipes!==undefined){
    st.pipes=arrOf(st.pipes).filter(function(p){return p&&okId(p.id)&&pipeKindOk(p.k)&&okN(p.x1)&&okN(p.y1)&&okN(p.x2)&&okN(p.y2)}).slice(0,PIPE_MAX);
    st.pipes.forEach(pipeClean);
    if(!st.pipes.length)delete st.pipes;
  }
  /* terreno (linderos): tres esquinas o más con sus dos números; sin terreno no queda el campo */
  if(st.terr!==undefined){
    st.terr=arrOf(st.terr).filter(function(t){return t&&okId(t.id)&&Array.isArray(t.pts)}).slice(0,TERR_MAX);
    st.terr.forEach(function(t){
      t.pts=t.pts.slice(0,TERR_PTS).filter(function(q){return Array.isArray(q)&&okN(q[0])&&okN(q[1])&&Math.abs(q[0])<1e6&&Math.abs(q[1])<1e6}).map(function(q){return[q[0],q[1]]});
      t.n=(typeof t.n==="string"&&t.n.trim())?t.n.trim().slice(0,40):"Terreno";
      if(t.sd!==0)delete t.sd;
      if(t.ar!==0)delete t.ar;
    });
    st.terr=st.terr.filter(function(t){return t.pts.length>=3});
    if(!st.terr.length)delete st.terr;
  }
  st.extras=arrOf(st.extras).filter(function(e){return e&&okId(e.id)&&typeof e.name==="string"});
  st.extras.forEach(function(e){if(!okN(e.qty)||e.qty<1)e.qty=1;e.qty=Math.round(e.qty)});
  if(!st.ticks||typeof st.ticks!=="object"||Array.isArray(st.ticks))st.ticks={};
  if(!st.par||typeof st.par!=="object")st.par={};
  if(!(st.par.m>0))st.par.m=6;if(st.par.mar==null||!(st.par.mar>=0))st.par.mar=10;
  /* recorrido: alturas (m), luces y tomas por circuito, por dónde llegan las tomas, usar sus metros en la lista, verlo en el plano */
  [["ht",2.6,2,6],["hs",1.2,.5,2.5],["hc",.4,0,2],["hp",1.5,.5,2.5],["nl",10,1,40],["nt",4,1,20]].forEach(function(q){
    var v=Number(st.par[q[0]]);st.par[q[0]]=(v>=q[2]&&v<=q[3])?(q[0]==="nl"||q[0]==="nt"?Math.round(v):v):q[1];
  });
  if(st.par.pt!=="p")st.par.pt="t";
  st.par.rc=st.par.rc===0?0:1;st.par.rv=st.par.rv?1:0;st.par.cg=st.par.cg===0?0:1;st.par.bx=st.par.bx?1:0;
  if(st.par.uf!==0)delete st.par.uf;   // uf = 0: el diagrama unifilar no sale en el PDF (lo normal es que salga, y entonces no se guarda nada)
  /* largo de cada pieza de tubo (3 m es lo normal) y cada cuántos metros de tubo va un registro (15 m es lo normal, 0 = no calcularlos): solo se guarda lo distinto */
  if(!(st.par.tl>=.5&&st.par.tl<=12)||st.par.tl===3)delete st.par.tl;else st.par.tl=Math.round(st.par.tl*100)/100;
  if(st.par.rg!==0){if(!(st.par.rg>=3&&st.par.rg<=200)||st.par.rg===15)delete st.par.rg;else st.par.rg=Math.round(st.par.rg*10)/10}
  /* abrazaderas: una cada cuántos metros (1 m es lo normal, 0 = no contarlas) y cuántas lleva como mínimo cada tubo (2 es lo normal) */
  if(st.par.ab!==0){if(!(st.par.ab>=.1&&st.par.ab<=3)||st.par.ab===1)delete st.par.ab;else st.par.ab=Math.round(st.par.ab*100)/100}
  if(!(st.par.abm>=1&&st.par.abm<=6)||st.par.abm===2)delete st.par.abm;else st.par.abm=Math.round(st.par.abm);
  /* unidad con la que se muestran y escriben las medidas (m es la de siempre y no se guarda), decimales (2 es lo normal) y ceros al final */
  if(st.par.un!=="ft"&&st.par.un!=="in"&&st.par.un!=="fi"&&st.par.un!=="cm"&&st.par.un!=="mm")delete st.par.un;
  if(!(st.par.dc===0||st.par.dc===1||st.par.dc===2||st.par.dc===3)||st.par.dc===unDecDef(st.par.un||"m"))delete st.par.dc;
  if(!unFrOk(st.par.fr)||st.par.fr===unFrDef(st.par.un||"m"))delete st.par.fr;
  if(st.par.zc)st.par.zc=1;else delete st.par.zc;
  /* cuánto va el piso de abajo sobre el terreno (metros); 15 cm es lo normal y no se guarda */
  if(st.par.npt!==undefined){var npt=Math.round(st.par.npt*100)/100;if(npt>=0&&npt<=1.5&&npt!==.15)st.par.npt=npt;else delete st.par.npt}
  if(st.par.cortes!==undefined){   // cortes guardados de «⌂ Casa»: [eje "a"|"b", posición en metros]
    var cts=(Array.isArray(st.par.cortes)?st.par.cortes:[]).filter(function(q){return Array.isArray(q)&&(q[0]==="a"||q[0]==="b")&&typeof q[1]==="number"&&Math.abs(q[1])<1000}).slice(0,40).map(function(q){return[q[0],Math.round(q[1]*100)/100]});
    if(cts.length)st.par.cortes=cts;else delete st.par.cortes;
  }
  if(typeof st.par.ad==="number"&&st.par.ad>=.01&&st.par.ad<=5000)st.par.ad=Math.round(st.par.ad*100)/100;else delete st.par.ad;
  if(st.par.am!=="al")delete st.par.am;
  /* tamaño de los símbolos: de todo el plano (el 100 % no se guarda donde es lo normal; en el celular, donde lo normal es 50 %, sí) y de cada tipo */
  if(!tsOk(st.par.ss)||(Math.abs(st.par.ss-1)<.004&&Math.abs(ssDef()-1)<.004))delete st.par.ss;else st.par.ss=Math.round(st.par.ss*100)/100;
  if(!tsOk(st.par.sp))delete st.par.sp;else st.par.sp=Math.round(st.par.sp*100)/100;          // tamaño al imprimir, aparte del de pantalla
  if(st.par.obra&&(typeof st.par.obra!=="object"||Array.isArray(st.par.obra)))delete st.par.obra;
  if(st.par.acab!==undefined){var pa={},pi=st.par.acab&&acabLimpia(st.par.acab.i),pe=st.par.acab&&acabLimpia(st.par.acab.e);if(pi)pa.i=pi;if(pe)pa.e=pe;if(pi||pe)st.par.acab=pa;else delete st.par.acab}
  if(st.par.ty&&typeof st.par.ty==="object"&&!Array.isArray(st.par.ty)){
    var ty2={};Object.keys(st.par.ty).forEach(function(t){var v=st.par.ty[t];if(SYMNAME[t]&&tsOk(v)&&Math.abs(v-1)>=.004)ty2[t]=Math.round(v*100)/100});
    if(Object.keys(ty2).length)st.par.ty=ty2;else delete st.par.ty;
  }else delete st.par.ty;
  /* gradas y vano: losa de arriba, alto libre para la cabeza y alto de la tarima (m) */
  if(st.par.gr&&typeof st.par.gr==="object"&&!Array.isArray(st.par.gr)){
    var gr={},q=st.par.gr;
    if(q.losa>=.08&&q.losa<=.6)gr.losa=Math.round(q.losa*1000)/1000;
    if(q.hmin>=1.8&&q.hmin<=2.5)gr.hmin=Math.round(q.hmin*100)/100;
    if(q.z>=0&&q.z<=1.2)gr.z=Math.round(q.z*100)/100;
    if(Object.keys(gr).length)st.par.gr=gr;else delete st.par.gr;
  }else delete st.par.gr;
  /* grueso real de la pared (cm) que usan las cotas por fuera y por dentro; sin él se usa el dibujado */
  if(!(st.par.gw>=4&&st.par.gw<=80))delete st.par.gw;else st.par.gw=Math.round(st.par.gw*10)/10;
  /* lado de las columnas que quedan en las esquinas (cm); 0 = sin columnas, sin el dato = 15 */
  if(!(typeof st.par.col==="number"&&st.par.col>=0&&st.par.col<=60))delete st.par.col;else st.par.col=Math.round(st.par.col);
  /* color de todas las cotas y medidas (el morado es el de entrada y no se guarda) */
  if(!dimColRow(st.par.dcol)||st.par.dcol===DIMCOLS[0][0])delete st.par.dcol;
  /* cuadrícula de apoyo: separación en metros, letras y números (se guarda solo si se apagan) y si sale en el PDF */
  if(!(st.par.gm>=.02&&st.par.gm<=100))delete st.par.gm;else st.par.gm=Math.round(st.par.gm*10000)/10000;
  if(st.par.gl!==0)delete st.par.gl;
  if(st.par.gp)st.par.gp=1;else delete st.par.gp;
  /* papel: renglones (el de siempre, no se guarda), cuadros o en blanco */
  if(st.par.pp!=="c"&&st.par.pp!=="b")delete st.par.pp;
  /* pintura: manos (2 de siempre) y lo que rinde un galón en m² (35 de siempre) */
  if(!(st.par.pm>=1&&st.par.pm<=6)||st.par.pm===2)delete st.par.pm;else st.par.pm=Math.round(st.par.pm);
  if(!(st.par.py>=1&&st.par.py<=500))delete st.par.py;else st.par.py=Math.round(st.par.py*1000)/1000;
  if(!(st.ppm>0))st.ppm=75;if(!(st.seq>0))st.seq=1000;
  if(typeof st.listNotes!=="string")st.listNotes="";
  [st.syms,st.txts,st.dims,st.walls,st.wins,st.objs||[]].forEach(function(a){a.forEach(function(o){if(o.g!==undefined&&(typeof o.g!=="string"||!o.g||o.g.length>=40))delete o.g})});
  /* tamaño del papel y hojas (niveles) */
  fixSize(st);
  if(st.hojas!==undefined){
    var hs=(Array.isArray(st.hojas)?st.hojas:[]).filter(function(x){return x&&typeof x==="object"&&!Array.isArray(x)});
    if(!hs.length){delete st.hojas;delete st.cur}
    else{
      var cu=Math.floor(Number(st.cur));if(!(cu>=0&&cu<hs.length))cu=0;
      var seenId={};
      hs.forEach(function(hj,i){
        if(!okId(hj.id)||seenId[hj.id])hj.id="h"+(st.seq++);
        seenId[hj.id]=1;
        hj.n=(typeof hj.n==="string"?hj.n.trim():"").slice(0,40)||("Nivel "+(i+1));
        if(hj.det!==undefined){var dt=detLimpia(hj.det,st.seq,hj.id);if(dt)hj.det=dt;else delete hj.det}
        if(i===cu){HKEYS.forEach(function(k){delete hj[k]});delete hj.pw;delete hj.ph;delete hj.ppm;return}
        var t={v:1,seq:st.seq,ppm:hj.ppm,pw:hj.pw,ph:hj.ph,
          nodes:(hj.nodes&&typeof hj.nodes==="object"&&!Array.isArray(hj.nodes))?hj.nodes:{},walls:arrOf(hj.walls),wins:hj.wins,syms:hj.syms,txts:hj.txts,dims:hj.dims,rooms:hj.rooms,objs:hj.objs,pipes:hj.pipes,terr:hj.terr,techo:hj.techo};
        ensureShape(t);
        HKEYS.forEach(function(k){hj[k]=t[k]});
        hj.ppm=t.ppm;delete hj.pw;delete hj.ph;putSize(hj,t.pw,t.ph);
      });
      st.hojas=hs;st.cur=cu;
    }
  }
  /* enlaces interruptor → luces (a mano); «-» guarda las luces que se dejaron sin interruptor */
  if(st.links!==undefined){
    var okS={"-":1};allSyms(st).forEach(function(q){okS[q.id]=1});
    var ls={},any=false;
    if(st.links&&typeof st.links==="object"&&!Array.isArray(st.links))Object.keys(st.links).forEach(function(k){
      var v=st.links[k];if(!okS[k]||!Array.isArray(v))return;
      var l=v.filter(function(x,i){return typeof x==="string"&&k!==x&&okS[x]&&v.indexOf(x)===i});
      if(l.length){ls[k]=l;any=true}
    });
    if(any)st.links=ls;else delete st.links;
  }
  /* la cotización de este plano: cliente, número y otros cobros */
  if(st.cot!==undefined){
    var c=st.cot,o={},cs=function(v,n){return typeof v==="string"?v.slice(0,n):""};
    if(c&&typeof c==="object"){
      [["cli",80],["tel",30],["lug",120],["num",30]].forEach(function(q){var v=cs(c[q[0]],q[1]);if(v)o[q[0]]=v});
      var obj=function(x){return x&&typeof x==="object"},cobros=function(l){return l.slice(0,30).filter(obj).map(function(x){return{d:cs(x.d,120),m:+x.m>0?+x.m:0}})};
      if(Array.isArray(c.ex)){var ex=cobros(c.ex);if(ex.length)o.ex=ex}
      /* las cotizaciones de obra: lo marcado, cambiado y agregado en cada oficio */
      if(obj(c.g)){
        var og={};
        CO_T.forEach(function(q){
          var t=q[0],a=c.g[t],b={},k,n;if(!obj(a))return;
          ["off","on"].forEach(function(f){var m={};n=0;if(obj(a[f]))for(k in a[f])if(n<800&&k.length<=60&&a[f][k]){m[k]=1;n++}if(n)b[f]=m});
          var qm={};n=0;if(obj(a.q))for(k in a.q)if(n<800&&k.length<=60&&typeof a.q[k]==="number"&&a.q[k]>=0){qm[k]=a.q[k];n++}if(n)b.q=qm;
          ["x","xm"].forEach(function(f){if(Array.isArray(a[f])){var l=a[f].slice(0,40).filter(obj).map(function(e){return{d:cs(e.d,120),un:cs(e.un,12),q:+e.q>0?+e.q:0,p:+e.p>0?+e.p:0}});if(l.length)b[f]=l}});
          if(Array.isArray(a.ex)){var l2=cobros(a.ex);if(l2.length)b.ex=l2}
          if(a.mat==="cli"||a.mat==="inc")b.mat=a.mat;
          if(typeof a.nota==="string"&&a.nota)b.nota=a.nota.slice(0,600);
          if(Object.keys(b).length)og[t]=b;
        });
        if(Object.keys(og).length)o.g=og;
      }
    }
    if(Object.keys(o).length)st.cot=o;else delete st.cot;
  }
  /* avisos de «Revisar» que se omitieron */
  if(st.rv!==undefined){
    var om={},hay=false;
    if(st.rv&&st.rv.om&&typeof st.rv.om==="object")Object.keys(st.rv.om).slice(0,500).forEach(function(k){if(k.length<80&&st.rv.om[k]){om[k]=1;hay=true}});
    if(hay)st.rv={om:om};else delete st.rv;
  }
  if(st.cj!==undefined){var cjl=cjClean(st.cj);if(cjl)st.cj=cjl;else delete st.cj}
  st.v=1;
  pruneDefsIn(st);
  normWinsOn(st);
  cleanGroupsIn(st);
  return st;
}
/* un grupo necesita al menos 2 piezas: si queda una sola, se suelta */
function cleanGroupsIn(st){
  var cnt={},arrs=[st.syms,st.txts,st.dims,st.walls,st.wins,st.objs||[]];
  arrs.forEach(function(a){a.forEach(function(o){if(o.g)cnt[o.g]=(cnt[o.g]||0)+1})});
  arrs.forEach(function(a){a.forEach(function(o){if(o.g&&cnt[o.g]<2)delete o.g})});
  cleanGroupNames(st);
  cleanLyrIn(st);
  cleanShIn(st);
  cleanCircIn(st);
  cleanTrIn(st);
  cleanCalcIn(st);
  cleanFondoIn(st);
}
/* circuitos fijados a mano: st.cc = {id de la pieza: etiqueta del circuito}, st.cq = {etiqueta: {brk, cab, nm, ct (tipo de cable), cn (nombre si es «otro»), ch (hilos 2 o 4; 3 es lo normal)}}.
   Solo quedan las piezas que existen y las etiquetas que tienen alguna pieza */
function cleanCircIn(st){
  if(st.cc===undefined&&st.cq===undefined)return;
  var ids={};allSyms(st).forEach(function(q){ids[q.id]=1});
  var cc={},cq={},used={},any=false,anyq=false;
  var src=(st.cc&&typeof st.cc==="object"&&!Array.isArray(st.cc))?st.cc:{};
  Object.keys(src).forEach(function(k){
    var t=src[k];
    if(ids[k]&&typeof t==="string"&&/^[A-Za-z0-9]{1,6}$/.test(t)){cc[k]=t;used[t]=1;any=true}
  });
  var qs=(st.cq&&typeof st.cq==="object"&&!Array.isArray(st.cq))?st.cq:{};
  Object.keys(qs).forEach(function(t){
    var q=qs[t];if(!used[t]||!q||typeof q!=="object"||Array.isArray(q))return;
    var o={},n=0;
    if(typeof q.brk==="string"&&REC_BRKS.indexOf(q.brk)>=0){o.brk=q.brk;n++}
    if(typeof q.cab==="string"&&REC_CABS.indexOf(q.cab)>=0){o.cab=q.cab;n++}
    if(typeof q.nm==="string"&&q.nm.trim()){o.nm=q.nm.trim().slice(0,24);n++}
    if(typeof q.ct==="string"&&ctInfo(q.ct)){
      o.ct=q.ct;n++;
      if(q.ct==="otro"){if(typeof q.cn==="string"&&q.cn.trim())o.cn=q.cn.trim().slice(0,30)}
      else if(CT_HILOS.indexOf(q.ch)>=0&&q.ch!==3)o.ch=q.ch;
    }
    if(n){cq[t]=o;anyq=true}
  });
  if(any)st.cc=cc;else delete st.cc;
  if(anyq)st.cq=cq;else delete st.cq;
}
/* st.cv: potencia (VA) que se supone por tipo de pieza, solo los tipos conocidos y los que cambiaste */
function cleanCalcIn(st){
  if(st.cv===undefined)return;
  var o={},n=0,src=(st.cv&&typeof st.cv==="object"&&!Array.isArray(st.cv))?st.cv:{};
  Object.keys(src).forEach(function(t){
    var v=src[t];
    if(CAL_VA[t]==null||typeof v!=="number"||!isFinite(v)||v<0||v>100000)return;
    v=Math.round(v);if(v===CAL_VA[t])return;
    o[t]=v;n++;
  });
  if(n)st.cv=o;else delete st.cv;
}
function cleanGroups(){cleanGroupsIn(S)}
/* nombres de los grupos (st.gn = {id del grupo: nombre}): solo se guardan los de grupos que existen en alguna hoja */
function cleanGroupNames(st){
  if(st.gn===undefined)return;
  var src=(st.gn&&typeof st.gn==="object"&&!Array.isArray(st.gn))?st.gn:{},out={},cnt={};
  [st].concat(Array.isArray(st.hojas)?st.hojas:[]).forEach(function(c){
    if(!c||typeof c!=="object")return;
    ["syms","txts","dims","walls","wins","objs"].forEach(function(k){(Array.isArray(c[k])?c[k]:[]).forEach(function(o){if(o&&o.g)cnt[o.g]=(cnt[o.g]||0)+1})});
  });
  Object.keys(src).forEach(function(g){
    var v=src[g];if(typeof v==="string"&&v.trim()&&cnt[g]>=2)out[g]=v.trim().slice(0,40);
  });
  if(Object.keys(out).length)st.gn=out;else delete st.gn;
}
function normWinsOn(st){
  /* las ventanas no pueden quedar fuera de su pared */
  var prev=S;S=st;
  try{normWins()}finally{S=prev}
}

/* ---------- geometría ---------- */
function wallGeom(w){
  var A=S.nodes[w.a],B=S.nodes[w.b];if(!A||!B)return null;
  var dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy);if(L<.01)L=.01;
  return{A:A,B:B,L:L,ux:dx/L,uy:dy/L,nx:-dy/L,ny:dx/L,horiz:Math.abs(dx)>=Math.abs(dy)};
}
function winSpan(v){
  var w=wallOf(v.w),g=w&&wallGeom(w);if(!g)return null;
  var o=clamp(v.off,0,Math.max(0,g.L-6)),l=clamp(v.len,6,Math.max(6,g.L-o));
  return{x1:g.A.x+g.ux*o,y1:g.A.y+g.uy*o,x2:g.A.x+g.ux*(o+l),y2:g.A.y+g.uy*(o+l),ux:g.ux,uy:g.uy,nx:g.nx,ny:g.ny,off:o,len:l,L:g.L,g:g};
}
/* ¿el nodo A es el extremo izquierdo (pared horizontal) o el de arriba (pared vertical)? */
function aIsFirst(g){return g.horiz?(g.B.x>=g.A.x):(g.B.y>=g.A.y)}
function parseNum(s){var n=parseFloat(String(s).replace(",","."));return isFinite(n)?n:null}

function newNode(x,y){var k=newId("n");S.nodes[k]={x:r1(x),y:r1(y)};return k}
function normWins(){
  S.wins=S.wins.filter(function(v){return !!wallOf(v.w)});
  S.wins.forEach(function(v){
    var g=wallGeom(wallOf(v.w));if(!g)return;
    v.off=r1(clamp(v.off,0,Math.max(0,g.L-6)));
    v.len=r1(clamp(v.len,6,Math.max(6,g.L-v.off)));
  });
}
function moveNodes(list){
  var pre={},moved={},any=false;
  S.walls.forEach(function(w){
    if(!S.wins.some(function(v){return v.w===w.id}))return;
    var g=wallGeom(w);if(g)pre[w.id]=g.L;
  });
  list.forEach(function(c){
    var n=S.nodes[c[0]];if(!n)return;
    var nx=r1(c[1]),ny=r1(c[2]);
    if(nx===n.x&&ny===n.y)return;
    moved[c[0]]=1;n.x=nx;n.y=ny;any=true;
  });
  if(!any)return;
  /* si solo se mueve el extremo A de una pared, sus ventanas se quedan donde estaban respecto al otro extremo */
  S.walls.forEach(function(w){
    if(pre[w.id]==null||!moved[w.a]||moved[w.b])return;
    var g=wallGeom(w);if(!g)return;
    var dl=g.L-pre[w.id];
    S.wins.forEach(function(v){if(v.w===w.id)v.off+=dl});
  });
  normWins();
}
function moveNode(id,x,y){moveNodes([[id,x,y]])}
function cleanNodes(){
  var used={};S.walls.forEach(function(w){used[w.a]=1;used[w.b]=1});
  Object.keys(S.nodes).forEach(function(k){if(!used[k])delete S.nodes[k]});
}
function mergeNodeAt(id,tol){
  var n=S.nodes[id];if(!n)return id;
  if(tol==null)tol=1.5;
  for(var k in S.nodes){
    if(k===id)continue;var m=S.nodes[k];
    if(dist(n.x,n.y,m.x,m.y)<tol){
      S.walls.forEach(function(w){if(w.a===id)w.a=k;if(w.b===id)w.b=k});
      delete S.nodes[id];
      S.walls=S.walls.filter(function(w){return w.a!==w.b});
      normWins();cleanNodes();
      return k;
    }
  }
  return id;
}
function splitWall(w,nodeId){
  var g=wallGeom(w),n=S.nodes[nodeId];
  var t=(n.x-g.A.x)*g.ux+(n.y-g.A.y)*g.uy;
  var w2={id:newId("w"),a:nodeId,b:w.b};
  if(w.g)w2.g=w.g;
  if(w.mat)w2.mat=w.mat;
  if(w.mx!=null)w2.mx=w.mx;
  if(w.cu)w2.cu=w.cu;
  if(w.ac)w2.ac=JSON.parse(JSON.stringify(w.ac));
  if(w.lk)w2.lk=1;
  if(w.ly)w2.ly=w.ly;
  if(w.mv)w2.mv=JSON.parse(JSON.stringify(w.mv));
  if(w.cv)w2.cv=w.cv;
  w.b=nodeId;S.walls.push(w2);
  S.wins.forEach(function(v){
    if(v.w!==w.id)return;
    var c=v.off+v.len/2;
    if(c>t){v.w=w2.id;v.off=Math.max(0,v.off-t);v.len=Math.min(v.len,Math.max(6,g.L-t-v.off))}
    else{v.len=Math.min(v.len,Math.max(6,t-v.off))}
  });
}
function nodeAt(x,y){
  var best=null,bd=9,k;
  for(k in S.nodes){var n=S.nodes[k],d=dist(x,y,n.x,n.y);if(d<bd){bd=d;best=k}}
  if(best)return best;
  for(var i=0;i<S.walls.length;i++){
    var w=S.walls[i],g=wallGeom(w);if(!g)continue;
    var q=distSeg(x,y,g.A.x,g.A.y,g.B.x,g.B.y);
    if(q.d<6&&q.t*g.L>9&&(1-q.t)*g.L>9){var k2=newNode(q.x,q.y);splitWall(w,k2);return k2}
  }
  return newNode(x,y);
}
function addWall(ax,ay,bx,by){
  var a=nodeAt(ax,ay),b=nodeAt(bx,by);
  if(a===b){cleanNodes();return null}
  for(var i=0;i<S.walls.length;i++){var w=S.walls[i];if((w.a===a&&w.b===b)||(w.a===b&&w.b===a))return w.id}
  var nw={id:newId("w"),a:a,b:b};S.walls.push(nw);return nw.id;
}
/* dónde sale por defecto el número (T1, L3…) de un símbolo, respecto de su centro: arriba a la derecha (el interruptor doble, que es más ancho, un poco más afuera) */
function symTg0(t){return[t==="sw2"?21:14,-13,"start"]}
function addSym(t,x,y){
  var o={id:newId("s"),t:t,x:r1(x),y:r1(y),on:1,tg:symTg0(t)};
  if(t==="luz")o.r=13;
  S.syms.push(o);return o;
}
function addWindowNear(x,y){return addOpeningNear(x,y,"v")}
function deleteWall(id){
  S.walls=S.walls.filter(function(w){return w.id!==id});
  S.wins=S.wins.filter(function(v){return v.w!==id});
  cleanNodes();
}

/* ---------- etiquetas (T1, L1, S1…) ---------- */
function computeRefs(){
  var cnt={T:0,E:0,L:0,S:0,TC:0,X:0},refs={};
  allSyms().forEach(function(s){
    var p=s.on===0?"X":({t120:"T",t240:"E",luz:"L",sw:"S",tab:"TC"})[s.t]||(SYMX[s.t]&&SYMX[s.t].p)||"X";
    cnt[p]=(cnt[p]||0)+1;refs[s.id]=p+cnt[p];
  });
  return refs;
}
var SYMNAME={t120:"Toma 120 V",t240:"Toma 240 V",luz:"Luz",sw:"Interruptor",tab:"Tablero"};

/* ---------- historial (deshacer / rehacer) ---------- */
function snapshot(){return JSON.stringify(S)}
function resetHistory(){syncSheet();lyrSeqReset();hist=[snapshot()];hi=0;resetObjHist();mosGen++}
function commit(){
  cleanGroups();lyrTagNew();syncSheet();
  var j=snapshot();
  if(hist[hi]===j){onChange(false);return false}
  hist=hist.slice(0,hi+1);hist.push(j);
  if(hist.length>120)hist.shift();
  hi=hist.length-1;
  observeAll(true);
  onChange(true);return true;
}
/* al deshacer se vuelve a la hoja donde se hizo ese cambio, para que se vea lo que pasó */
function snapHoja(j){try{return curHojaId(JSON.parse(j))}catch(_){return""}}
function focusHoja(id){
  if(!id||!S.hojas)return;
  for(var i=0;i<S.hojas.length;i++)if(S.hojas[i].id===id){swapTo(S,i);return}
}
function undo(){
  if(hi<=0)return false;
  var from=snapHoja(hist[hi]),live=mosLive();hi--;S=JSON.parse(hist[hi]);mosBack(live);simRegPlan();focusHoja(from);syncSheet();lyrSeqReset();
  observeAll(false);onChange(true);return true;
}
function redo(){
  if(hi>=hist.length-1)return false;
  var live=mosLive();hi++;S=JSON.parse(hist[hi]);var tgt=curHojaId(S);mosBack(live);if(live)focusHoja(tgt);simRegPlan();syncSheet();lyrSeqReset();
  observeAll(false);onChange(true);return true;
}

/* ---------- historial de cada pieza (Atrás / Adelante solo de la pieza elegida) ----------
   Cada pieza guarda la lista de estados por los que ha pasado. Atrás y Adelante la llevan a otro
   de esos estados sin tocar lo demás; el historial general sigue funcionando aparte. */
var OH={};
var OBJCOLL={sym:"syms",win:"wins",wall:"walls",txt:"txts",dim:"dims",obj:"objs",pipe:"pipes",ter:"terr"};
function canon(v){
  if(v===null||typeof v!=="object")return JSON.stringify(v);
  if(Array.isArray(v))return"["+v.map(canon).join(",")+"]";
  return"{"+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+":"+canon(v[k])}).join(",")+"}";
}
function objOf(kind,id){var a=OBJCOLL[kind]&&S[OBJCOLL[kind]];return a?byId(a,id):null}
function objSnap(kind,o){
  if(kind==="wall"){
    var na=S.nodes[o.a],nb=S.nodes[o.b];
    return na&&nb?canon({a:o.a,b:o.b,ax:na.x,ay:na.y,bx:nb.x,by:nb.y}):null;
  }
  return canon(o);
}
function resetObjHist(){OH={};observeAll(true)}
function observeAll(userEdit){
  Object.keys(OBJCOLL).forEach(function(kind){
    (S[OBJCOLL[kind]]||[]).forEach(function(o){
      var snap=objSnap(kind,o);if(snap==null)return;
      var key=kind+":"+o.id,h=OH[key];
      if(!h){OH[key]={log:[snap],i:0};return}
      if(h.log[h.i]===snap)return;
      if(!userEdit){
        /* vino de un Atrás/Adelante general: si ese estado ya estaba en su lista, solo se mueve el marcador */
        var j=-1,best=1e9;
        for(var q=0;q<h.log.length;q++)if(h.log[q]===snap&&Math.abs(q-h.i)<best){best=Math.abs(q-h.i);j=q}
        if(j>=0){h.i=j;return}
      }
      h.log.length=h.i+1;h.log.push(snap);
      if(h.log.length>40)h.log.shift();
      h.i=h.log.length-1;
    });
  });
}
function objCan(kind,id){
  var h=OH[kind+":"+id];
  return{back:!!h&&h.i>0,fwd:!!h&&h.i<h.log.length-1};
}
function applyObjState(kind,o,st){
  if(!st||typeof st!=="object")return false;
  if(kind==="wall"){
    if(o.a!==st.a||o.b!==st.b||!S.nodes[st.a]||!S.nodes[st.b])return false;
    moveNodes([[st.a,st.ax,st.ay],[st.b,st.bx,st.by]]);
    return true;
  }
  if(kind==="win"){
    var w=wallOf(st.w),g=w&&wallGeom(w);
    if(!g||st.off<-1||st.off+st.len>g.L+1)return false;
  }
  Object.keys(o).forEach(function(k){if(!(k in st))delete o[k]});
  Object.keys(st).forEach(function(k){o[k]=st[k]});
  return true;
}
/* dir=-1 atrás, +1 adelante. Devuelve true si se aplicó, false si no hay a dónde ir, "mal" si la pieza ya no encaja */
function objStep(kind,id,dir){
  var h=OH[kind+":"+id],o=objOf(kind,id);if(!h||!o)return false;
  var j=h.i+dir;if(j<0||j>=h.log.length)return false;
  if(!applyObjState(kind,o,JSON.parse(h.log[j])))return"mal";
  h.i=j;commit();return true;
}
