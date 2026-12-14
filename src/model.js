/* ================= MODELO: estado, geometría, operaciones, historial ================= */
var S=null;                 // estado del plano (todo lo que se guarda)
var KEY="plano-editor-v1";
var hist=[],hi=0;
var onChange=function(){};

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

function okN(v){return typeof v==="number"&&isFinite(v)}
function okId(v){return typeof v==="string"&&v.length>0&&v.length<40}
function arrOf(a){return Array.isArray(a)?a:[]}
/* revisa un plano que viene de afuera (guardado, nube o archivo): quita lo que no sirve y rellena lo que falta; null si no es un plano */
function ensureShape(st){
  if(!st||typeof st!=="object"||Array.isArray(st)||!st.nodes||typeof st.nodes!=="object"||Array.isArray(st.nodes)||!Array.isArray(st.walls))return null;
  var k,n;
  for(k in st.nodes){n=st.nodes[k];if(!n||!okN(n.x)||!okN(n.y))delete st.nodes[k]}
  st.walls=st.walls.filter(function(w){return w&&okId(w.id)&&st.nodes[w.a]&&st.nodes[w.b]&&w.a!==w.b});
  var wid={};st.walls.forEach(function(w){wid[w.id]=1});
  st.wins=arrOf(st.wins).filter(function(v){return v&&okId(v.id)&&wid[v.w]&&okN(v.off)&&okN(v.len)});
  st.syms=arrOf(st.syms).filter(function(s){return s&&okId(s.id)&&SYMNAME[s.t]&&okN(s.x)&&okN(s.y)});
  st.syms.forEach(function(s){if(s.on!==0)s.on=1;if(!okN(s.rot)||!s.rot)delete s.rot});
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
    if(d.lb!=="d"&&d.lb!=="r")delete d.lb;
    if(!(Array.isArray(d.st)&&d.st.length===2&&okN(d.st[0])&&okN(d.st[1])&&Math.abs(d.st[0])<=400&&Math.abs(d.st[1])<=400))delete d.st;
    else d.st=[r1(d.st[0]),r1(d.st[1])];
  });
  st.extras=arrOf(st.extras).filter(function(e){return e&&okId(e.id)&&typeof e.name==="string"});
  st.extras.forEach(function(e){if(!okN(e.qty)||e.qty<1)e.qty=1;e.qty=Math.round(e.qty)});
  if(!st.ticks||typeof st.ticks!=="object"||Array.isArray(st.ticks))st.ticks={};
  if(!st.par||typeof st.par!=="object")st.par={};
  if(!(st.par.m>0))st.par.m=6;if(st.par.mar==null||!(st.par.mar>=0))st.par.mar=10;
  if(!(st.ppm>0))st.ppm=75;if(!(st.seq>0))st.seq=1000;
  if(typeof st.listNotes!=="string")st.listNotes="";
  [st.syms,st.txts,st.dims,st.walls,st.wins].forEach(function(a){a.forEach(function(o){if(typeof o.g!=="string"||!o.g||o.g.length>=40)delete o.g})});
  st.v=1;
  normWinsOn(st);
  cleanGroupsIn(st);
  return st;
}
/* un grupo necesita al menos 2 piezas: si queda una sola, se suelta */
function cleanGroupsIn(st){
  var cnt={},arrs=[st.syms,st.txts,st.dims,st.walls,st.wins];
  arrs.forEach(function(a){a.forEach(function(o){if(o.g)cnt[o.g]=(cnt[o.g]||0)+1})});
  arrs.forEach(function(a){a.forEach(function(o){if(o.g&&cnt[o.g]<2)delete o.g})});
}
function cleanGroups(){cleanGroupsIn(S)}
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
function fmtM(units){var m=units/S.ppm;return String(Math.round(m*100)/100)}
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
function mergeNodeAt(id){
  var n=S.nodes[id];if(!n)return id;
  for(var k in S.nodes){
    if(k===id)continue;var m=S.nodes[k];
    if(dist(n.x,n.y,m.x,m.y)<1.5){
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
function addSym(t,x,y){
  var o={id:newId("s"),t:t,x:r1(x),y:r1(y),on:1,tg:[14,-13,"start"]};
  if(t==="luz")o.r=13;
  S.syms.push(o);return o;
}
function addWindowNear(x,y){
  var best=null,bd=1e9,q=null;
  S.walls.forEach(function(w){var g=wallGeom(w);if(!g)return;var r=distSeg(x,y,g.A.x,g.A.y,g.B.x,g.B.y);if(r.d<bd){bd=r.d;best=w;q=r}});
  if(!best)return null;
  var g=wallGeom(best),len=Math.min(snapTo(.9*S.ppm,5),Math.max(10,g.L*.6)),c=q.t*g.L;
  var off=clamp(snapTo(c-len/2,5),0,Math.max(0,g.L-len));
  var v={id:newId("v"),w:best.id,off:r1(off),len:r1(len)};
  S.wins.push(v);normWins();return v;
}
function deleteWall(id){
  S.walls=S.walls.filter(function(w){return w.id!==id});
  S.wins=S.wins.filter(function(v){return v.w!==id});
  cleanNodes();
}

/* ---------- etiquetas (T1, L1, S1…) ---------- */
function computeRefs(){
  var cnt={T:0,E:0,L:0,S:0,TC:0,X:0},refs={};
  S.syms.forEach(function(s){
    var p=s.on===0?"X":({t120:"T",t240:"E",luz:"L",sw:"S",tab:"TC"})[s.t]||(SYMX[s.t]&&SYMX[s.t].p)||"X";
    cnt[p]=(cnt[p]||0)+1;refs[s.id]=p+cnt[p];
  });
  return refs;
}
var SYMNAME={t120:"Toma 120 V",t240:"Toma 240 V",luz:"Luz",sw:"Interruptor",tab:"Tablero"};

/* ---------- historial (deshacer / rehacer) ---------- */
function snapshot(){return JSON.stringify(S)}
function resetHistory(){hist=[snapshot()];hi=0;resetObjHist()}
function commit(){
  cleanGroups();
  var j=snapshot();
  if(hist[hi]===j){onChange(false);return false}
  hist=hist.slice(0,hi+1);hist.push(j);
  if(hist.length>120)hist.shift();
  hi=hist.length-1;
  observeAll(true);
  onChange(true);return true;
}
function undo(){if(hi<=0)return false;hi--;S=JSON.parse(hist[hi]);observeAll(false);onChange(true);return true}
function redo(){if(hi>=hist.length-1)return false;hi++;S=JSON.parse(hist[hi]);observeAll(false);onChange(true);return true}

/* ---------- historial de cada pieza (Atrás / Adelante solo de la pieza elegida) ----------
   Cada pieza guarda la lista de estados por los que ha pasado. Atrás y Adelante la llevan a otro
   de esos estados sin tocar lo demás; el historial general sigue funcionando aparte. */
var OH={};
var OBJCOLL={sym:"syms",win:"wins",wall:"walls",txt:"txts",dim:"dims"};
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
