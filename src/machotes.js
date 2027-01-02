/* ================= MACHOTES, CUARTOS Y PLANO EN BLANCO =================
   Un machote es un pedazo de plano (un cuarto, una pared con sus tomas…) que se guarda una vez y se pone
   en cualquier plano las veces que haga falta. Se guardan en este aparato y, si hay nube, una copia por machote.
   Dentro del machote las coordenadas van desde la esquina de arriba a la izquierda (0,0) y se guarda la escala
   (ppm) del plano de origen: al ponerlo en otro plano mantiene su tamaño real. */
var MCKEY=KEY+"-machotes",MCMAX=30,MC={items:[],gone:[]},mcSyncing=false,mcOpen=false,mcRedraw=null,mcPC={};
function mcOk(it){
  return !!it&&typeof it.id==="string"&&/^[A-Za-z0-9_.~:@+-]{1,64}$/.test(it.id)&&typeof it.name==="string"&&
    typeof it.json==="string"&&it.json.length<240000&&isFinite(it.at);
}
function mcFind(id){for(var i=0;i<MC.items.length;i++)if(MC.items[i].id===id)return MC.items[i];return null}
function mcLoadLocal(){
  try{
    var r=JSON.parse(localStorage.getItem(MCKEY)||"null");
    if(r&&Array.isArray(r.items)){
      MC.items=r.items.filter(mcOk).map(function(it){return{id:it.id,name:it.name.slice(0,60),at:Number(it.at),n:Number(it.n)||0,json:it.json,cloud:it.cloud?1:0}});
      MC.gone=Array.isArray(r.gone)?r.gone.filter(function(x){return typeof x==="string"}).slice(0,100):[];
    }
  }catch(_){}
}
function mcSaveLocal(){
  try{localStorage.setItem(MCKEY,JSON.stringify({items:MC.items,gone:MC.gone}));return true}catch(_){return false}
}
function mcDocData(it){return{v:1,id:it.id,name:it.name,at:it.at,n:it.n||0,json:it.json}}
function mcPush(it){
  if(!DB||!dbReady)return;
  try{DB.doc("machotes/"+it.id).set(mcDocData(it)).then(function(){it.cloud=1;mcSaveLocal()},function(){})}catch(_){}
}
function mcDropCloud(id){
  if(!DB||!dbReady)return;
  try{DB.doc("machotes/"+id).delete().then(function(){MC.gone=MC.gone.filter(function(x){return x!==id});mcSaveLocal()},function(){})}catch(_){}
}
/* al tener nube: se suman los machotes que haya allá, se borran allá los que aquí se borraron y se suben los que faltan */
function mcSync(){
  if(!DB||!dbReady||mcSyncing)return;
  var col;try{col=DB.collection("machotes")}catch(_){return}
  mcSyncing=true;
  col.get().then(function(snap){
    var docs=(snap&&snap.docs)||[],changed=false;
    docs.forEach(function(dd){
      var v;try{v=dd.data()}catch(_){return}
      if(!v||typeof v!=="object")return;
      var it={id:String(v.id||dd.id||""),name:String(v.name||"").slice(0,60),at:Number(v.at),n:Number(v.n)||0,json:v.json,cloud:1};
      if(!mcOk(it)||MC.gone.indexOf(it.id)>=0)return;
      var cur=mcFind(it.id);
      if(!cur){MC.items.push(it);changed=true}
      else if(it.at>cur.at){MC.items[MC.items.indexOf(cur)]=it;changed=true}
      else if(it.at<cur.at)cur.cloud=0;
      else cur.cloud=1;
    });
    MC.gone.slice().forEach(mcDropCloud);
    MC.items.forEach(function(it){if(!it.cloud)mcPush(it)});
    if(changed)mcSaveLocal();
    mcSyncing=false;
    if(changed&&mcOpen&&mcRedraw)mcRedraw();
  },function(){mcSyncing=false});
}

/* ---------- el contenido de un machote ---------- */
/* caja que ocupa un pedazo de plano (esquinas de paredes, símbolos, textos y medidas) */
function fragBox(f){
  var pts=[];
  Object.keys(f.nodes).forEach(function(k){var n=f.nodes[k];pts.push({x:n.x-WH,y:n.y-WH},{x:n.x+WH,y:n.y+WH})});
  f.syms.forEach(function(s){pts.push({x:s.x-17,y:s.y-17},{x:s.x+17,y:s.y+17})});
  f.txts.forEach(function(t){extentPts("txt",t).forEach(function(p){pts.push(p)})});
  f.dims.forEach(function(d){pts.push({x:d.x1,y:d.y1},{x:d.x2,y:d.y2})});
  (f.objs||[]).forEach(function(o){obCorners(o,0).forEach(function(c){pts.push({x:c[0],y:c[1]})})});
  return bboxOf(pts);
}
/* revisa lo que viene de afuera (guardado o nube) igual que un plano; null si no sirve */
function mcShape(f){
  if(!f||typeof f!=="object"||Array.isArray(f))return null;
  var q=ensureShape({v:1,seq:1,ppm:f.ppm,nodes:f.nodes,walls:f.walls,wins:f.wins,syms:f.syms,txts:f.txts,dims:f.dims,rooms:f.rooms,objs:f.objs});
  if(!q||!(q.walls.length||q.syms.length||q.txts.length||q.dims.length))return null;
  var b=fragBox(q);if(!b)return null;
  q.bx=b.x0;q.by=b.y0;q.w=r1(b.x1-b.x0);q.h=r1(b.y1-b.y0);
  return q;
}
function mcParse(it){
  var c=mcPC[it.id];
  if(c&&c.at===it.at&&c.len===it.json.length)return c.f;
  var f=null;try{f=mcShape(JSON.parse(it.json))}catch(_){f=null}
  mcPC[it.id]={at:it.at,len:it.json.length,f:f};
  return f;
}
function mcCounts(f){return{wall:f.walls.length,win:f.wins.length,sym:f.syms.length,txt:f.txts.length,dim:f.dims.length,room:(f.rooms||[]).length,obj:(f.objs||[]).length}}
function mcSumText(c){
  return["wall","win","sym","txt","dim","room","obj"].filter(function(k){return c[k]}).map(function(k){return c[k]+" "+MNAME[k][c[k]===1?0:1]}).join(", ");
}
function r2(v){return String(Math.round(v*100)/100)}
/* medida real (de eje a eje de las paredes) de lo que tiene paredes */
function mcSize(f){
  var ks=Object.keys(f.nodes);if(!ks.length||!(f.ppm>0))return"";
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  ks.forEach(function(k){var n=f.nodes[k];x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y)});
  return lenNumM((x1-x0)/f.ppm)+" × "+lenNumM((y1-y0)/f.ppm)+unSuf();
}

/* ---------- guardar lo elegido (o todo el plano) ---------- */
function mcCapture(){
  var objs=[],src,lone=0;
  if(ms&&ms.items.length){objs=msObjs();src="sel"}
  else if(sel&&selObj()){objs=[{kind:sel.kind,id:sel.id,o:selObj()}];src="sel"}
  else{
    src="all";
    MKINDS.forEach(function(k){(S[OBJCOLL[k]]||[]).forEach(function(o){objs.push({kind:k,id:o.id,o:o})})});
  }
  var f={v:1,ppm:S.ppm,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],rooms:[],objs:[]},wallSel={},objSel={};
  function cl(o){var c=JSON.parse(JSON.stringify(o));delete c.lk;return c}
  objs.forEach(function(x){
    var o=x.o;
    if(x.kind==="wall"){
      var a=S.nodes[o.a],b=S.nodes[o.b];if(!a||!b)return;
      f.nodes[o.a]={x:a.x,y:a.y};f.nodes[o.b]={x:b.x,y:b.y};
      f.walls.push(cl(o));wallSel[o.id]=1;
    }
    else if(x.kind==="sym")f.syms.push(cl(o));
    else if(x.kind==="txt"){if(!o.ch)f.txts.push(cl(o))}
    else if(x.kind==="dim")f.dims.push(cl(o));
    else if(x.kind==="obj")objSel[o.id]=1;
  });
  /* las ventanas viajan con su pared; una ventana elegida sin su pared no se guarda sola */
  objs.forEach(function(x){if(x.kind==="win"&&!wallSel[x.o.w])lone++});
  S.wins.forEach(function(v){if(wallSel[v.w])f.wins.push(cl(v))});
  /* un cuarto viaja con su nombre, su techo y los muebles de adentro cuando se eligen todas sus paredes (o todo el plano) */
  var ow=src==="all"?null:rmOwned(wallSel);
  (S.rooms||[]).forEach(function(r){if(!ow||ow.rooms.indexOf(r.id)>=0){var c=cl(r);delete c.g;f.rooms.push(c)}});
  (S.objs||[]).forEach(function(o){if(!ow||objSel[o.id]||ow.objs.indexOf(o.id)>=0){var c=cl(o);f.objs.push(c)}});
  if(!(f.walls.length||f.syms.length||f.txts.length||f.dims.length||Object.keys(objSel).length)){
    return{ok:false,src:src,msg:src==="all"?"El plano está vacío: no hay nada que guardar.":
      (lone?"Una ventana no se guarda sola. Elige también su pared.":"No hay nada que guardar en lo elegido.")};
  }
  var b=fragBox(f);
  function mv(o,ks){ks.forEach(function(k,i){o[k]=r1(o[k]-(i%2?b.y0:b.x0))})}
  Object.keys(f.nodes).forEach(function(k){mv(f.nodes[k],["x","y"])});
  f.syms.forEach(function(o){mv(o,["x","y"])});
  f.txts.forEach(function(o){mv(o,["x","y"])});
  f.dims.forEach(function(o){mv(o,["x1","y1","x2","y2"])});
  f.rooms.forEach(function(o){mv(o,["x","y"])});
  f.objs.forEach(function(o){mv(o,["x","y"])});
  if(!f.rooms.length)delete f.rooms;
  if(!f.objs.length)delete f.objs;
  f.w=r1(b.x1-b.x0);f.h=r1(b.y1-b.y0);
  cleanGroupsIn(f);
  var c=mcCounts(f);
  return{ok:true,src:src,frag:f,counts:c,sum:mcSumText(c),lone:lone,total:c.wall+c.win+c.sym+c.txt+c.dim};
}
function mcNewId(){return"m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function mcSaveNamed(name){
  name=String(name||"").replace(/\s+/g," ").trim().slice(0,40);
  if(!name)return{ok:false,msg:"Escribe un nombre para el machote."};
  var cap=mcCapture();if(!cap.ok)return cap;
  var json=JSON.stringify(cap.frag);
  if(json.length>=240000)return{ok:false,msg:"Eso es demasiado grande para un machote. Elige menos piezas."};
  var low=name.toLowerCase(),old=null;
  MC.items.forEach(function(it){if(it.name.toLowerCase()===low)old=it});
  if(!old&&MC.items.length>=MCMAX)return{ok:false,msg:"Ya hay "+MCMAX+" machotes. Borra alguno para poder guardar otro."};
  var it={id:mcNewId(),name:name,at:Date.now(),n:cap.total,json:json,cloud:0};
  var prev=MC.items.slice(),prevGone=MC.gone.slice();
  if(old){MC.items=MC.items.filter(function(x){return x!==old});MC.gone.push(old.id);mcDropCloud(old.id)}
  MC.items.push(it);
  if(!mcSaveLocal()&&!(DB&&dbReady)){MC.items=prev;MC.gone=prevGone;return{ok:false,msg:"No cupo en este aparato. Borra algún machote viejo."}}
  mcPush(it);
  return{ok:true,replaced:!!old,item:it,cap:cap};
}
function mcRemove(id){
  var it=mcFind(id);if(!it)return;
  MC.items=MC.items.filter(function(x){return x!==it});
  if(MC.gone.indexOf(id)<0)MC.gone.push(id);
  delete mcPC[id];
  mcSaveLocal();mcDropCloud(id);
}

/* ---------- poner un machote en un plano ---------- */
/* si lo que se va a poner cae justo encima de algo ya puesto (una esquina o un símbolo en el mismo punto),
   se corre en escalera para que no parezca que no pasó nada. pts va relativo a (ox,oy); lim = límites de ox y oy */
function mcFreeSpot(pts,ox,oy,lim){
  function hit(){
    for(var i=0;i<pts.length;i++){
      var x=ox+pts[i][0],y=oy+pts[i][1],q,j;
      for(q in S.nodes)if(dist(x,y,S.nodes[q].x,S.nodes[q].y)<3)return true;
      for(j=0;j<S.syms.length;j++)if(dist(x,y,S.syms[j].x,S.syms[j].y)<3)return true;
    }
    return false;
  }
  for(var t=0;t<12&&hit();t++){
    var nx=clamp(ox+30,lim[0],lim[1]),ny=clamp(oy+30,lim[2],lim[3]);
    if(nx===ox&&ny===oy)break;
    ox=nx;oy=ny;
  }
  return[ox,oy];
}
/* ¿algo del plano cae dentro de este recuadro? Sirve para no poner un cuarto encima de otro: si los dos puntos de adentro caen
   en el mismo espacio, uno de los dos cuartos se pierde. */
function mcSegRect(ax,ay,bx,by,x0,y0,x1,y1){
  var dx=bx-ax,dy=by-ay,t0=0,t1=1,p=[-dx,dx,-dy,dy],q=[ax-x0,x1-ax,ay-y0,y1-ay],i,r;
  for(i=0;i<4;i++){
    if(p[i]===0){if(q[i]<0)return false}
    else{
      r=q[i]/p[i];
      if(p[i]<0){if(r>t1)return false;if(r>t0)t0=r}
      else{if(r<t0)return false;if(r<t1)t1=r}
    }
  }
  return true;
}
function mcBoxHit(b,x0,y0,x1,y1){return b&&b.x0<=x1&&b.x1>=x0&&b.y0<=y1&&b.y1>=y0}
function mcRectBusy(x0,y0,x1,y1){
  var k,j,n,w,A,B,list;
  for(k in S.nodes){n=S.nodes[k];if(n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1)return true}
  for(j=0;j<S.walls.length;j++){w=S.walls[j];A=S.nodes[w.a];B=S.nodes[w.b];if(A&&B&&mcSegRect(A.x,A.y,B.x,B.y,x0,y0,x1,y1))return true}
  list=S.syms;for(j=0;j<list.length;j++){n=list[j];if(n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1)return true}
  list=S.rooms||[];for(j=0;j<list.length;j++){n=list[j];if(n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1)return true}
  list=S.objs||[];for(j=0;j<list.length;j++){if(mcBoxHit(bboxOf(obCorners(list[j],0).map(function(c){return{x:c[0],y:c[1]}})),x0,y0,x1,y1))return true}
  list=S.txts;for(j=0;j<list.length;j++){if(mcBoxHit(bboxOf(extentPts("txt",list[j])),x0,y0,x1,y1))return true}
  return false;
}
/* esquina de arriba a la izquierda de un recuadro de W × H libre, lo más cerca posible de (px,py); null si no hay lugar */
function mcFreeRect(W,H,px,py,pad,pie){
  pad=pad==null?14:pad;
  var xa=36,xb=PW-36-W,ya=44,yb=PH-(pie||36)-H,x,y,cand=[],i;
  if(xb<xa||yb<ya)return null;
  px=clamp(px,xa,xb);py=clamp(py,ya,yb);
  function busy(a,b){return mcRectBusy(a-pad,b-pad,a+W+pad,b+H+pad)}
  if(!busy(px,py))return[px,py];
  for(x=Math.ceil(xa/5)*5;x<=xb;x+=20)for(y=Math.ceil(ya/5)*5;y<=yb;y+=20)cand.push([x,y,(x-px)*(x-px)+(y-py)*(y-py)]);
  cand.sort(function(a,b){return a[2]-b[2]});
  for(i=0;i<cand.length;i++)if(!busy(cand[i][0],cand[i][1]))return[cand[i][0],cand[i][1]];
  return null;
}
/* dónde va un cuarto suelto de TW × TH: se empieza arriba a la izquierda de la hoja; con algo ya dibujado, a su derecha o debajo;
   si no, el hueco libre más cercano a esa esquina, y si no hay, al lado de lo dibujado (la hoja crece). Sus dos medidas van 26 afuera. */
function mcHueco(TW,TH){
  var x0=CAL_MX+26,y0=hjArriba()+26,c=hjCaja(),q,i,fr,cand;
  function cabe(x,y){return x>=x0&&y>=y0&&x+TW<=PW-36&&y+TH<=PH-LEG_H&&!mcRectBusy(x-38,y-38,x+TW+12,y+TH+12)}
  if(c){
    cand=[[c.x1+46,Math.max(y0,c.y0)],[Math.max(x0,c.x0),c.y1+46]];
    for(i=0;i<cand.length;i++)if(cabe(cand[i][0],cand[i][1]))return{x0:r1(cand[i][0]),y0:r1(cand[i][1]),hj:null};
    fr=mcFreeRect(TW+26,TH+26,CAL_MX,y0-26,12,LEG_H);
    if(fr)return{x0:fr[0]+26,y0:fr[1]+26,hj:null};
    q=hjAlLado(TW,TH);
  }else q={x0:x0,y0:y0};
  if(!q)return null;
  var hj=hjPonCaber({x0:q.x0,y0:q.y0,x1:q.x0+TW,y1:q.y0+TH});
  return hj?{x0:q.x0+hj.dx,y0:q.y0+hj.dy,hj:hj}:null;
}
/* crea las piezas (todas con ids nuevos) en el plano S, con el centro del machote en (cx,cy); devuelve lo creado */
function mcPlace(f,o){
  o=o||{};
  var k=(f.ppm>0&&S.ppm>0)?S.ppm/f.ppm:1,W=f.w*k,H=f.h*k;
  var cuartos=!!(f.rooms&&f.rooms.length),arriba=cuartos&&o.cx==null,hj=null;   // un ambiente entra por arriba a la izquierda, no donde se esté mirando
  var cx=o.cx==null?view.cx:o.cx,cy=o.cy==null?view.cy:o.cy;
  var ox=snapTo(cx-W/2,5),oy=snapTo(cy-H/2,5);
  ox=W<=PW-20?clamp(ox,10,PW-10-W):snapTo((PW-W)/2,5);
  oy=H<=PH-20?clamp(oy,10,PH-10-H):snapTo((PH-H)/2,5);
  var rel=[];
  Object.keys(f.nodes).forEach(function(id){var n=f.nodes[id];rel.push([(n.x-f.bx)*k,(n.y-f.by)*k])});
  f.syms.forEach(function(s2){rel.push([(s2.x-f.bx)*k,(s2.y-f.by)*k])});
  var fs=mcFreeSpot(rel,ox,oy,[W<=PW-20?10:ox,W<=PW-20?PW-10-W:ox,H<=PH-20?10:oy,H<=PH-20?PH-10-H:oy]);
  ox=fs[0];oy=fs[1];
  var fr=cuartos&&!arriba?mcFreeRect(W,H,ox,oy,14,LEG_H):null;
  if(arriba){var pu=mcHueco(W,H);if(!pu){toast(HJ_NO);return[]}ox=pu.x0;oy=pu.y0;hj=pu.hj}
  else if(fr){ox=fr[0];oy=fr[1]}
  else if(cuartos||W>PW-20||H>PH-20){                        // no hay hueco o no cabe: al lado de lo dibujado y la hoja crece
    var q=hjAlLado(W,H);hj=q&&hjPonCaber({x0:q.x0,y0:q.y0,x1:q.x0+W,y1:q.y0+H});
    if(!hj){toast(HJ_NO);return[]}
    ox=q.x0+hj.dx;oy=q.y0+hj.dy;
  }
  function X(x){return r1(ox+(x-f.bx)*k)}
  function Y(y){return r1(oy+(y-f.by)*k)}
  var nm={},wm={},gm={},out=[];
  function cl(q){var c=JSON.parse(JSON.stringify(q));delete c.ly;delete c.sh;delete c.lk;return c}       // la capa es del plano donde se hizo el machote: no viaja
  function G(q,c){if(q.g){if(!gm[q.g])gm[q.g]=newId("g");c.g=gm[q.g]}else delete c.g}
  Object.keys(f.nodes).forEach(function(id){var n=f.nodes[id];nm[id]=newNode(X(n.x),Y(n.y))});
  f.walls.forEach(function(w){
    if(!nm[w.a]||!nm[w.b])return;
    var c={id:newId("w"),a:nm[w.a],b:nm[w.b]};if(w.mat)c.mat=w.mat;if(w.mx!=null)c.mx=w.mx;if(w.ac)c.ac=JSON.parse(JSON.stringify(w.ac));G(w,c);S.walls.push(c);wm[w.id]=c.id;out.push({kind:"wall",id:c.id});
  });
  f.wins.forEach(function(v){
    if(!wm[v.w])return;
    var c={id:newId("v"),w:wm[v.w],off:r1(v.off*k),len:r1(v.len*k)};winCopyExtra(v,c);G(v,c);S.wins.push(c);out.push({kind:"win",id:c.id});
  });
  f.syms.forEach(function(s){var c=cl(s);c.id=newId("s");c.x=X(s.x);c.y=Y(s.y);G(s,c);S.syms.push(c);out.push({kind:"sym",id:c.id})});
  f.txts.forEach(function(t){var c=cl(t);c.id=newId("t");c.x=X(t.x);c.y=Y(t.y);c.ch=0;G(t,c);S.txts.push(c);out.push({kind:"txt",id:c.id})});
  f.dims.forEach(function(d){var c=cl(d);c.id=newId("d");c.x1=X(d.x1);c.y1=Y(d.y1);c.x2=X(d.x2);c.y2=Y(d.y2);if(c.s&&!c.ar)c.s=unDimTextNow(c.s);G(d,c);S.dims.push(c);out.push({kind:"dim",id:c.id})});
  /* los cuartos (con su nombre, techo y rótulo) y sus muebles; no se eligen aparte: van con sus paredes */
  (f.rooms||[]).forEach(function(r){
    var c=cl(r);c.id=newId("r");c.x=X(r.x);c.y=Y(r.y);delete c.g;
    if(r.ld)c.ld=[r1(r.ld[0]*k),r1(r.ld[1]*k)];
    if(!S.rooms)S.rooms=[];S.rooms.push(c);
  });
  (f.objs||[]).forEach(function(o){
    var c=cl(o);c.id=newId("o");c.x=X(o.x);c.y=Y(o.y);c.w=r1(o.w*k);c.h=r1(o.h*k);G(o,c);out.push({kind:"obj",id:c.id});
    if(!S.objs)S.objs=[];S.objs.push(c);
  });
  normWins();
  out.hj=hj;
  return out;
}
/* lo recién puesto queda elegido, listo para arrastrar con un dedo */
function mcShowPlaced(out,msg){
  showTab("plan");
  if(TOOL!=="select"&&TOOL!=="multi")setTool("select");
  selectMulti(out);
  toast(msg,"Deshacer",undo);
}
function mcInsert(it){
  var f=mcParse(it);if(!f)return false;
  showTab("plan");
  var out=mcPlace(f);
  if(!out.length)return false;
  commit();
  mcShowPlaced(out,"«"+it.name+"» puesto"+hjDicho(out.hj)+". Arrástralo para acomodarlo.");
  return true;
}

/* ---------- armar un cuarto: medidas, nombre, techo y sus puertas y ventanas ----------
   opt (todo opcional): name, ht (alto del techo, m), inter (las medidas son por dentro; si no, de eje a eje), ex (exterior),
   ab: [{k: v|f|d|c|h, lado: u|d|l|r (arriba, abajo, izquierda, derecha), from (m, desde la esquina de adentro de la izquierda o
   de arriba; sin él queda centrada), w, al, an (m; sin ellos, los de siempre), abre: "in"|"out", bis: "min"|"max" (bisagra en el
   extremo de la izquierda o de arriba, o en el otro)}]. Sin opt sale como antes: cuatro paredes y dos medidas. */
var MC_ABW={v:1.2,f:1.2,d:.9,c:1.8,h:.9};   // ancho de siempre de cada abertura, en metros
var MC_LADOS=[["u","Arriba"],["d","Abajo"],["l","Izquierda"],["r","Derecha"]];
var MC_LADO_DE={u:"de arriba",d:"de abajo",l:"de la izquierda",r:"de la derecha"};
/* las aberturas se calculan y se revisan antes de dibujar nada: {ops} o {msg} si alguna se monta con otra */
function mcRoomOps(wm,hm,ab,e){
  var ppm=S.ppm,W=wm*ppm,H=hm*ppm,ops=[],IDX={u:0,r:1,d:2,l:3},i,j;
  ab=Array.isArray(ab)?ab:[];
  for(i=0;i<ab.length;i++){
    var a=ab[i],lado=IDX[a.lado]!=null?a.lado:"d",k=MC_ABW[a.k]?a.k:"d",horiz=lado==="u"||lado==="d",Lp=horiz?W:H;
    var wd=Math.min(Math.max((a.w>0?a.w:MC_ABW[k])*ppm,.3*ppm),Lp);
    var fr=a.from==null?(Lp-wd)/2:Math.max(0,Math.min(Lp-wd,a.from*ppm));
    var wl=Lp+2*e,far=lado==="d"||lado==="l";   // en la pared de abajo y en la de la izquierda el punto A queda en el otro extremo
    ops.push({a:a,k:k,lado:lado,idx:IDX[lado],far:far,off:Math.max(0,Math.min(wl-wd,far?wl-(e+fr+wd):e+fr)),len:wd,n:i+1});
  }
  for(i=0;i<ops.length;i++)for(j=i+1;j<ops.length;j++){
    var p=ops[i],q=ops[j];
    if(p.idx===q.idx&&p.off<q.off+q.len-1&&q.off<p.off+p.len-1){
      return{msg:"«"+winKindName({k:p.k})+" "+p.n+"» y «"+winKindName({k:q.k})+" "+q.n+"» se montan en la pared "+MC_LADO_DE[p.lado]+". Cambia «Desde» o el ancho de una."};
    }
  }
  return{ops:ops};
}
/* las paredes, sus dos medidas, las aberturas y el cuarto, con la esquina de arriba a la izquierda (de eje) en (x0,y0); sin guardar */
function mcRoomBuild(x0,y0,wm,hm,e,ops,opt,legacy){
  var ppm=S.ppm,TW=wm*ppm+2*e,TH=hm*ppm+2*e,x1=r1(x0+TW),y1=r1(y0+TH);
  var n1=newNode(x0,y0),n2=newNode(x1,y0),n3=newNode(x1,y1),n4=newNode(x0,y1),out=[],wl4=[];
  /* en este orden: arriba, derecha, abajo, izquierda (siempre en el sentido de las agujas del reloj) */
  [[n1,n2],[n2,n3],[n3,n4],[n4,n1]].forEach(function(pr){var w={id:newId("w"),a:pr[0],b:pr[1]};S.walls.push(w);wl4.push(w);out.push({kind:"wall",id:w.id})});
  var dy=r1(y0-26),dx=r1(x0-26);
  var d1={id:newId("d"),x1:r1(x0+e),y1:dy,x2:r1(x1-e),y2:dy,s:lenTextM(wm),sz:16},d2={id:newId("d"),x1:dx,y1:r1(y0+e),x2:dx,y2:r1(y1-e),s:lenTextM(hm),sz:16};
  S.dims.push(d1,d2);out.push({kind:"dim",id:d1.id},{kind:"dim",id:d2.id});
  ops.forEach(function(o){
    var a=o.a,v={id:newId("v"),w:wl4[o.idx].id,off:r1(o.off),len:r1(o.len)};
    if(o.k!=="v")v.k=o.k;
    if(a.al>0)winSetAl(v,a.al);
    if(a.an!=null&&a.an>=0&&winHasSill(o.k||"v"))winSetAn(v,a.an);
    if(o.k==="d"){
      if(a.abre==="out")v.sd=-1;   // todas las paredes van en el sentido de las agujas del reloj: la cara 1 de cada una mira hacia adentro
      var minEnd=o.far?1:0;        // el extremo de menor x o y es el A (0) o el B (1)
      v.hg=a.bis==="max"?1-minEnd:minEnd;
      if(v.hg!==1)delete v.hg;
    }
    S.wins.push(v);out.push({kind:"win",id:v.id});
  });
  var rm={id:newId("r"),n:String(opt.name||"").replace(/\s+/g," ").trim().slice(0,30),x:r1((x0+x1)/2),y:r1((y0+y1)/2)},def=(S.par&&S.par.ht>0)?S.par.ht:2.6;
  if(opt.ht>0&&Math.abs(opt.ht-def)>.0005)rm.ht=Math.round(clamp(opt.ht,1,12)*1000)/1000;
  if(opt.ex)rm.ex=1;
  if(!legacy){if(!S.rooms)S.rooms=[];S.rooms.push(rm)}
  normWins();
  return{out:out,rm:rm};
}
function mcRoom(wm,hm,opt){
  var legacy=!opt;opt=opt||{};
  if(wm==null||hm==null||!(wm>=.5&&hm>=.5)||wm>60||hm>60)return{ok:false,msg:"Escribe el ancho y el largo en "+unName()+". Por ejemplo "+unEjemplo2()+"."};
  var ppm=S.ppm,e=opt.inter?cotaHalf():0,TW=wm*ppm+2*e,TH=hm*ppm+2*e;
  var R=mcRoomOps(wm,hm,opt.ab,e);
  if(R.msg)return{ok:false,msg:R.msg};
  showTab("plan");
  var q=mcHueco(TW,TH);
  if(!q)return{ok:false,msg:HJ_NO};
  var B=mcRoomBuild(q.x0,q.y0,wm,hm,e,R.ops,opt,legacy),out=B.out,rm=B.rm;
  commit();
  mcShowPlaced(out,(rm.n?"«"+rm.n+"»":"Cuarto")+" de "+lenNumM(wm)+" × "+lenNumM(hm)+unSuf()+hjDicho(q.hj)+". Arrástralo para acomodarlo.");
  return{ok:true,room:rm.id,wins:out.filter(function(x){return x.kind==="win"}).map(function(x){return x.id})};
}

/* ---------- plano en blanco ---------- */
function fechaCorta(){var d=new Date(),p=function(n){return(n<10?"0":"")+n};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()}
function blankState(){
  var st={v:1,seq:1,ppm:escNueva(S&&S.ppm),escv:1,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],extras:[],ticks:{},par:unInherit({m:6,mar:10}),listNotes:""};
  function Tx(x,y,s,sz,hand,ul,jit){st.txts.push({id:"t"+(st.seq++),x:x,y:y,s:s,sz:sz,an:"start",col:"ink",hand:hand?1:0,rot:0,ch:1,ul:ul?1:0,jit:jit})}
  Tx(108,78,"Plano eléctrico",46,1,1,.4);
  Tx(108,114,"croquis de campo · "+fechaCorta()+" · medidas en "+unName(),15.5,0,0,.7);
  return st;
}
function newBlankPlan(){
  replacePlan(blankState(),"Plano en blanco. Para empezar: "+(dockOn()?"Obra civil › Machotes":"menú ⋯ › Machotes y cuartos"),"todo");
}
function mcNewPlan(it){
  var f=mcParse(it);if(!f)return false;
  var st=blankState();if(f.ppm>0)st.ppm=escNueva(f.ppm);
  var prev=S,out;S=st;syncSheet();
  try{out=mcPlace(f,{cx:PW/2,cy:PH/2-40})}finally{S=prev;syncSheet()}
  if(!out.length)return false;
  if(slotAquiMismo()){replacePlan(st,"Plano nuevo con «"+it.name+"»","todo");selectMulti(out,true)}
  else slotNuevo(st,"machote");                                  // con algo dibujado: se abre aparte y el de ahora queda guardado
  return true;
}

/* ---------- la pantalla de machotes ---------- */
function openMachotes(o){
  o=o||{};
  var d=$("dlg");d.textContent="";mcOpen=true;
  function mkMsg(){var p=h("p",{class:"msg mm"});return{el:p,say:function(t,bad){p.textContent=t;p.className="msg mm"+(bad?" bad":"")}}}
  var mRoom=mkMsg(),mSave=mkMsg(),mList=mkMsg(),list=h("div",{class:"vlist"});
  function close(){d.hidden=true;mcOpen=false}
  function armBtn(txt,cls,again,fn,label){
    var armed=false,t=0,b=mkBtn(txt,cls,function(){
      if(!armed){armed=true;b.textContent=again;t=setTimeout(function(){armed=false;b.textContent=txt},3200);return}
      clearTimeout(t);fn();
    },label);
    return b;
  }
  function enter(inp,fn){inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();fn()}})}
  /* armar un cuarto: nombre, medidas, techo y las puertas y ventanas con su pared, su lugar y su medida */
  var IM=unTecladoTexto()?"text":"decimal";
  var inName=h("input",{type:"text",maxlength:"30",placeholder:"Nombre (ej. Dormitorio)","aria-label":"Nombre del cuarto",class:"mcname"}),
      iw=h("input",{type:"text",inputmode:IM,"aria-label":"Ancho del cuarto, en "+unName()+" (o escribe 4x3 para el ancho y el largo)",class:"mcnum"}),
      il=h("input",{type:"text",inputmode:IM,"aria-label":"Largo del cuarto, en "+unName(),class:"mcnum"}),
      iht=h("input",{type:"text",inputmode:IM,"aria-label":"Alto del techo, en "+unName(),class:"mcnum"}),
      cbEx=h("input",{type:"checkbox","aria-label":"Es exterior, un patio o un balcón: sin techo"});
  iw.value=lenNumM(3);il.value=lenNumM(4);iht.value=lenNumM((S.par&&S.par.ht>0)?S.par.ht:2.6);
  var inter=true,segIn=null,segAx=null,medHint=h("p",{class:"fine"}),rows=[],abList=h("div",{class:"mcab"});
  function setInter(v){
    inter=v;segIn.className="bt mini"+(v?" on":"");segAx.className="bt mini"+(v?"":" on");
    medHint.textContent="Ancho es de lado a lado y largo de arriba a abajo en el plano. "+(v
      ?"Las medidas son de pared a pared por dentro, como las mides con la cinta: el área sale justo la que escribes."
      :"Las medidas son de eje a eje de las paredes.");
  }
  segIn=mkBtn("Por dentro","mini on",function(){setInter(true)},"Las medidas son por dentro, de pared a pared");
  segAx=mkBtn("De eje a eje","mini",function(){setInter(false)},"Las medidas son de eje a eje de las paredes");
  setInter(true);
  function lbl(txt,inp,cls){return h("label",cls?{class:cls}:{},[txt,inp])}
  function opts(list){return list.map(function(q){return h("option",{value:q[0],text:q[1]})})}
  function renum(){rows.forEach(function(r,i){r.num.textContent=String(i+1)})}
  function addRow(k){
    var r={k:k||"d",lado:["d","u","r","l"][rows.length%4]};
    var sK=h("select",{"aria-label":"Tipo de abertura",class:"mck"},opts(WIN_KINDS)),sL=h("select",{"aria-label":"En qué pared",class:"mcl"},opts(MC_LADOS)),
        iF=h("input",{type:"text",inputmode:IM,"aria-label":"Desde dónde empieza, medido desde la esquina de adentro"}),
        iA=h("input",{type:"text",inputmode:IM,"aria-label":"Ancho"}),iH=h("input",{type:"text",inputmode:IM,"aria-label":"Alto"}),
        iS=h("input",{type:"text",inputmode:IM,"aria-label":"Antepecho: del piso al borde de abajo de la ventana"}),
        sO=h("select",{"aria-label":"Hacia dónde abre la puerta"},opts([["in","Hacia adentro"],["out","Hacia afuera"]])),
        sB=h("select",{"aria-label":"De qué lado va la bisagra"},[]),
        tF=h("span",{text:"Desde la izquierda"}),
        num=h("span",{class:"n"}),
        del=mkBtn("✕","mini x",function(){
          rows.splice(rows.indexOf(r),1);if(r.el.parentNode)r.el.parentNode.removeChild(r.el);renum();
        },"Quitar esta puerta o ventana");
    sK.value=r.k;sL.value=r.lado;
    var rowW=h("div",{class:"r"},[lbl("Antepecho ("+unAb()+")",iS)]),
        rowD=h("div",{class:"r"},[lbl("Abre",sO),lbl("Bisagra",sB)]);
    r.el=h("div",{class:"mcop"},[
      h("div",{class:"r"},[num,sK,sL,del]),
      h("div",{class:"r"},[h("label",{},[tF,iF]),lbl("Ancho ("+unAb()+")",iA),lbl("Alto ("+unAb()+")",iH)]),
      rowW,rowD
    ]);
    r.num=num;r.sO=sO;r.sB=sB;r.iF=iF;r.iA=iA;r.iH=iH;r.iS=iS;
    function sync(){
      var kk=sK.value,horiz=sL.value==="u"||sL.value==="d",cur=sB.value||"min";
      r.k=kk;r.lado=sL.value;
      tF.textContent=horiz?"Desde la izquierda":"Desde arriba";
      iF.placeholder="centrada";iA.placeholder=lenNumM(MC_ABW[kk]);iH.placeholder=lenNumM(WIN_AL[kk]);iS.placeholder=lenNumM(WIN_AN[kk]);
      rowW.style.display=winHasSill(kk)?"":"none";rowD.style.display=kk==="d"?"":"none";
      sB.textContent="";
      opts([["min",horiz?"Izquierda":"Arriba"],["max",horiz?"Derecha":"Abajo"]]).forEach(function(o){sB.appendChild(o)});
      sB.value=cur;
    }
    sK.addEventListener("change",sync);sL.addEventListener("change",sync);
    [iF,iA,iH,iS].forEach(function(inp){enter(inp,doRoom)});
    rows.push(r);abList.appendChild(r.el);renum();sync();
    return r;
  }
  /* lo escrito en las tarjetas, en metros; null en un campo vacío (queda lo de siempre o centrada) */
  function readRows(){
    var out=[],msg=null;
    rows.forEach(function(r,i){
      if(msg)return;
      var nm=winKindName({k:r.k})+" "+(i+1);
      function num(inp,what,pos){
        var t=inp.value.trim();if(t==="")return null;
        var v=parseLen(t);
        if(v==null||!(pos?v>0:v>=0)){msg="«"+nm+"»: revisa "+what+".";return null}
        return v;
      }
      var o={k:r.k,lado:r.lado,from:num(r.iF,"«Desde»",false),w:num(r.iA,"el ancho",true),al:num(r.iH,"el alto",true),an:num(r.iS,"el antepecho",false)};
      if(r.k==="d"){o.abre=r.sO.value;o.bis=r.sB.value}
      out.push(o);
    });
    return msg?{msg:msg}:{ab:out};
  }
  function doRoom(){
    splitMed();
    var rr=readRows();
    if(rr.msg){mRoom.say(rr.msg,true);return}
    var ht=null;
    if(iht.value.trim()!==""){
      ht=parseLen(iht.value);
      if(ht==null||!(ht>=1&&ht<=12)){mRoom.say("Escribe el alto del techo en "+unName()+", entre "+lenNumM(1)+" y "+lenNumM(12)+unSuf()+".",true);return}
    }
    var r=mcRoom(parseLen(iw.value),parseLen(il.value),{name:inName.value,ht:ht,inter:inter,ex:cbEx.checked,ab:rr.ab});
    if(!r.ok){mRoom.say(r.msg,true);return}
    close();
  }
  /* «4x3» (también «4 × 3») en Ancho llena el ancho y el largo; Enter pasa de Nombre a Ancho, de Ancho a Largo y en Largo arma el cuarto */
  function splitMed(){
    var m=String(iw.value).match(/^\s*(.+?)\s*[x×*]\s*(.+?)\s*$/i);
    if(!m)return false;
    iw.value=m[1];il.value=m[2];return true;
  }
  function irA(inp){try{inp.focus();inp.select()}catch(_){}}
  enter(inName,function(){irA(iw)});
  enter(iw,function(){if(splitMed())doRoom();else irA(il)});
  enter(il,doRoom);enter(iht,doRoom);
  var roomBox=[
    h("div",{class:"sec",text:"Armar un cuarto"}),
    inName,
    h("div",{class:"mcroom"},[
      h("label",{},["Ancho ("+unAb()+")",iw]),h("span",{class:"x",text:"×"}),h("label",{},["Largo ("+unAb()+")",il])
    ]),
    h("div",{class:"mcseg"},[segIn,segAx]),
    medHint,
    h("div",{class:"mcrow2"},[lbl("Techo ("+unAb()+")",iht),h("label",{class:"mcck"},[cbEx,h("span",{text:"Exterior (patio, balcón)"})])]),
    h("div",{class:"sec",text:"Puertas y ventanas"}),
    abList,
    h("div",{class:"mcadd"},[
      mkBtn("+ Puerta","",function(){addRow("d")},"Agregar una puerta al cuarto"),
      mkBtn("+ Ventana","",function(){addRow("v")},"Agregar una ventana al cuarto")
    ]),
    h("p",{class:"fine",text:"En cada una eliges la pared y desde dónde empieza, medido desde la esquina de adentro (si lo dejas vacío queda centrada). El ancho, el alto y el antepecho (del piso al borde de abajo de la ventana) salen de los de siempre si no los escribes. Con eso el cuarto calcula las caras de pared, el área y la pintura."}),
    h("div",{class:"mcgo"},[mkBtn("Armar cuarto","on",doRoom),mkBtn("Tocando puertas y ventanas","",function(){splitMed();var w=parseLen(iw.value),l=parseLen(il.value);close();armOpen({w:w>0?w:0,l:l>0?l:0})},"Armarlo en un dibujo: tocas dónde va cada puerta y ventana y lo pegas a otro ambiente")]),
    mRoom.el
  ];
  /* guardar lo elegido */
  var cap=mcCapture(),nameInp=h("input",{type:"text",maxlength:"40",placeholder:"Nombre (ej. baño)","aria-label":"Nombre del machote",class:"vname"});
  var bSave=mkBtn("Guardar","on",doSave);
  function sameName(){
    var low=nameInp.value.replace(/\s+/g," ").trim().toLowerCase();
    return!!low&&MC.items.some(function(it){return it.name.toLowerCase()===low});
  }
  function syncBtn(){bSave.textContent=sameName()?"Reemplazar":"Guardar"}
  function whatText(){
    if(!cap.ok)return cap.msg;
    if(cap.src==="sel")return"Se guarda lo que tienes elegido: "+cap.sum+".";
    return"No hay nada elegido: se guarda todo el plano ("+cap.sum+"). Para guardar solo una parte, elígela antes con «Varias».";
  }
  function doSave(){
    var r=mcSaveNamed(nameInp.value);
    if(!r.ok){mSave.say(r.msg,true);return}
    nameInp.value="";syncBtn();cap=mcCapture();drawList();
    mSave.say(r.replaced?"Machote reemplazado.":"Machote guardado. Ya lo puedes poner en cualquier plano.");
  }
  nameInp.addEventListener("input",syncBtn);enter(nameInp,doSave);
  var saveBox=[
    h("div",{class:"sec",text:"Guardar como machote"}),
    h("p",{class:"fine",id:"mcWhat",text:whatText()}),
    h("div",{class:"vrow"},[nameInp,bSave]),
    mSave.el
  ];
  /* lista */
  function card(it){
    var f=mcParse(it),acts=h("div",{class:"acts l"}),kids=[];
    if(f){
      kids.push(miniPlan(f,{label:"Vista previa de "+it.name}));
      var sz=mcSize(f);
      kids.push(h("b",{text:it.name}),h("small",{text:mcSumText(mcCounts(f))+(sz?" · "+sz:"")}));
    }else kids.push(h("b",{text:it.name}),h("small",{text:"Este machote está dañado y no se puede usar. Bórralo."}));
    kids.push(acts);
    if(f){
      acts.appendChild(mkBtn("Poner en el plano","on",function(){if(mcInsert(it))close();else mList.say("No se pudo poner ese machote.",true)}));
      acts.appendChild(mkBtn("Plano nuevo con este","",function(){if(mcNewPlan(it))close();else mList.say("No se pudo abrir ese machote.",true)},"Empezar un plano nuevo con este machote"));
    }
    acts.appendChild(armBtn("Borrar","red","Toca otra vez para borrar",function(){mcRemove(it.id);drawList();mList.say("Machote borrado.")}));
    return h("div",{class:"vi mc"},kids);
  }
  function drawList(){
    list.textContent="";
    var items=MC.items.slice().sort(function(a,b){return b.at-a.at});
    if(!items.length)list.appendChild(h("p",{class:"fine",text:"Todavía no tienes machotes. Elige un cuarto con «Varias» y guárdalo arriba, o no elijas nada para guardar todo el plano."}));
    items.forEach(function(it){list.appendChild(card(it))});
    var wh=$("mcWhat");if(wh)wh.textContent=whatText();
    var tt=$("mcTitle");if(tt)tt.textContent="Mis machotes ("+items.length+")";
  }
  mcRedraw=drawList;
  var blank=[
    h("div",{class:"sec",text:"Empezar de cero"}),
    h("div",{class:"acts l"},[mkBtn("Plano nuevo en blanco","",function(){close();planoNuevo()},"Empezar un plano en blanco, aparte del que tienes abierto")]),
    h("p",{class:"fine",text:"Se abre aparte: el plano de ahora queda guardado (lo encuentras en «Mis planos»)."})
  ];
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Machotes y cuartos"}),
    h("p",{text:"Un machote es un pedazo de plano (un cuarto, una pared con sus tomas…) que guardas una vez y pones en cualquier plano. Te guía para dibujarlo después en AutoCAD o SketchUp."+(dbReady?" Se guardan en este aparato y en la nube.":" Se guardan en este aparato.")})
  ].concat([mfSeccion(close,o&&o.fab)],roomBox,saveBox,[
    h("div",{class:"sec",id:"mcTitle",text:"Mis machotes"}),
    mList.el,list
  ],blank,[
    h("div",{class:"acts"},[mkBtn("Cerrar","",close)])
  ])));
  drawList();syncBtn();
  d.hidden=false;
  if(o.save){setTimeout(function(){try{nameInp.scrollIntoView({block:"center"});nameInp.focus()}catch(_){}},60)}
  if(o.room)setTimeout(function(){irA(iw)},60);      // la tecla R: cae en el ancho, con lo que había ya elegido, para escribir y listo
}
