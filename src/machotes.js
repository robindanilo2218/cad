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
  return bboxOf(pts);
}
/* revisa lo que viene de afuera (guardado o nube) igual que un plano; null si no sirve */
function mcShape(f){
  if(!f||typeof f!=="object"||Array.isArray(f))return null;
  var q=ensureShape({v:1,seq:1,ppm:f.ppm,nodes:f.nodes,walls:f.walls,wins:f.wins,syms:f.syms,txts:f.txts,dims:f.dims});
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
function mcCounts(f){return{wall:f.walls.length,win:f.wins.length,sym:f.syms.length,txt:f.txts.length,dim:f.dims.length}}
function mcSumText(c){
  return["wall","win","sym","txt","dim"].filter(function(k){return c[k]}).map(function(k){return c[k]+" "+MNAME[k][c[k]===1?0:1]}).join(", ");
}
function r2(v){return String(Math.round(v*100)/100)}
/* medida real (de eje a eje de las paredes) de lo que tiene paredes */
function mcSize(f){
  var ks=Object.keys(f.nodes);if(!ks.length||!(f.ppm>0))return"";
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  ks.forEach(function(k){var n=f.nodes[k];x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y)});
  return r2((x1-x0)/f.ppm)+" × "+r2((y1-y0)/f.ppm)+" m";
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
  var f={v:1,ppm:S.ppm,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[]},wallSel={};
  function cl(o){return JSON.parse(JSON.stringify(o))}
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
  });
  /* las ventanas viajan con su pared; una ventana elegida sin su pared no se guarda sola */
  objs.forEach(function(x){if(x.kind==="win"&&!wallSel[x.o.w])lone++});
  S.wins.forEach(function(v){if(wallSel[v.w])f.wins.push(cl(v))});
  if(!(f.walls.length||f.syms.length||f.txts.length||f.dims.length)){
    return{ok:false,src:src,msg:src==="all"?"El plano está vacío: no hay nada que guardar.":
      (lone?"Una ventana no se guarda sola. Elige también su pared.":"No hay nada que guardar en lo elegido.")};
  }
  var b=fragBox(f);
  function mv(o,ks){ks.forEach(function(k,i){o[k]=r1(o[k]-(i%2?b.y0:b.x0))})}
  Object.keys(f.nodes).forEach(function(k){mv(f.nodes[k],["x","y"])});
  f.syms.forEach(function(o){mv(o,["x","y"])});
  f.txts.forEach(function(o){mv(o,["x","y"])});
  f.dims.forEach(function(o){mv(o,["x1","y1","x2","y2"])});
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
/* crea las piezas (todas con ids nuevos) en el plano S, con el centro del machote en (cx,cy); devuelve lo creado */
function mcPlace(f,o){
  o=o||{};
  var k=(f.ppm>0&&S.ppm>0)?S.ppm/f.ppm:1,W=f.w*k,H=f.h*k;
  var cx=o.cx==null?view.cx:o.cx,cy=o.cy==null?view.cy:o.cy;
  var ox=snapTo(cx-W/2,5),oy=snapTo(cy-H/2,5);
  ox=W<=PW-20?clamp(ox,10,PW-10-W):snapTo((PW-W)/2,5);
  oy=H<=PH-20?clamp(oy,10,PH-10-H):snapTo((PH-H)/2,5);
  var rel=[];
  Object.keys(f.nodes).forEach(function(id){var n=f.nodes[id];rel.push([(n.x-f.bx)*k,(n.y-f.by)*k])});
  f.syms.forEach(function(s2){rel.push([(s2.x-f.bx)*k,(s2.y-f.by)*k])});
  var fs=mcFreeSpot(rel,ox,oy,[W<=PW-20?10:ox,W<=PW-20?PW-10-W:ox,H<=PH-20?10:oy,H<=PH-20?PH-10-H:oy]);
  ox=fs[0];oy=fs[1];
  function X(x){return r1(ox+(x-f.bx)*k)}
  function Y(y){return r1(oy+(y-f.by)*k)}
  var nm={},wm={},gm={},out=[];
  function cl(q){return JSON.parse(JSON.stringify(q))}
  function G(q,c){if(q.g){if(!gm[q.g])gm[q.g]=newId("g");c.g=gm[q.g]}else delete c.g}
  Object.keys(f.nodes).forEach(function(id){var n=f.nodes[id];nm[id]=newNode(X(n.x),Y(n.y))});
  f.walls.forEach(function(w){
    if(!nm[w.a]||!nm[w.b])return;
    var c={id:newId("w"),a:nm[w.a],b:nm[w.b]};G(w,c);S.walls.push(c);wm[w.id]=c.id;out.push({kind:"wall",id:c.id});
  });
  f.wins.forEach(function(v){
    if(!wm[v.w])return;
    var c={id:newId("v"),w:wm[v.w],off:r1(v.off*k),len:r1(v.len*k)};G(v,c);S.wins.push(c);out.push({kind:"win",id:c.id});
  });
  f.syms.forEach(function(s){var c=cl(s);c.id=newId("s");c.x=X(s.x);c.y=Y(s.y);G(s,c);S.syms.push(c);out.push({kind:"sym",id:c.id})});
  f.txts.forEach(function(t){var c=cl(t);c.id=newId("t");c.x=X(t.x);c.y=Y(t.y);c.ch=0;G(t,c);S.txts.push(c);out.push({kind:"txt",id:c.id})});
  f.dims.forEach(function(d){var c=cl(d);c.id=newId("d");c.x1=X(d.x1);c.y1=Y(d.y1);c.x2=X(d.x2);c.y2=Y(d.y2);G(d,c);S.dims.push(c);out.push({kind:"dim",id:c.id})});
  normWins();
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
  mcShowPlaced(out,"«"+it.name+"» puesto. Arrástralo para acomodarlo.");
  return true;
}

/* ---------- armar un cuarto (ancho × largo, de eje a eje de las paredes) ---------- */
function mcRoom(wm,hm){
  if(wm==null||hm==null||!(wm>=.5&&hm>=.5)||wm>60||hm>60)return{ok:false,msg:"Escribe el ancho y el largo en metros. Por ejemplo 3 y 4."};
  var W=wm*S.ppm,H=hm*S.ppm;
  if(W>PW-70||H>PH-70)return{ok:false,msg:"No cabe en la hoja a esta escala. Lo máximo es "+r2((PW-70)/S.ppm)+" × "+r2((PH-70)/S.ppm)+" m."};
  showTab("plan");
  var x0=clamp(snapTo(view.cx-W/2,5),36,PW-36-W),y0=clamp(snapTo(view.cy-H/2,5),44,PH-36-H);
  var fs=mcFreeSpot([[0,0],[W,0],[W,H],[0,H]],x0,y0,[36,PW-36-W,44,PH-36-H]);
  x0=fs[0];y0=fs[1];
  var x1=r1(x0+W),y1=r1(y0+H);
  var n1=newNode(x0,y0),n2=newNode(x1,y0),n3=newNode(x1,y1),n4=newNode(x0,y1),out=[];
  [[n1,n2],[n2,n3],[n3,n4],[n4,n1]].forEach(function(p){var w={id:newId("w"),a:p[0],b:p[1]};S.walls.push(w);out.push({kind:"wall",id:w.id})});
  var dy=r1(y0-26),dx=r1(x0-26);
  var d1={id:newId("d"),x1:r1(x0),y1:dy,x2:x1,y2:dy,s:r2(wm)+" m",sz:16},d2={id:newId("d"),x1:dx,y1:r1(y0),x2:dx,y2:y1,s:r2(hm)+" m",sz:16};
  S.dims.push(d1,d2);out.push({kind:"dim",id:d1.id},{kind:"dim",id:d2.id});
  commit();
  mcShowPlaced(out,"Cuarto de "+r2(wm)+" × "+r2(hm)+" m. Arrástralo para acomodarlo.");
  return{ok:true};
}

/* ---------- plano en blanco ---------- */
function fechaCorta(){var d=new Date(),p=function(n){return(n<10?"0":"")+n};return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()}
function blankState(){
  var st={v:1,seq:1,ppm:(S&&S.ppm>0)?S.ppm:75,nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],extras:[],ticks:{},par:{m:6,mar:10},listNotes:""};
  function Tx(x,y,s,sz,hand,ul,jit){st.txts.push({id:"t"+(st.seq++),x:x,y:y,s:s,sz:sz,an:"start",col:"ink",hand:hand?1:0,rot:0,ch:1,ul:ul?1:0,jit:jit})}
  Tx(108,78,"Plano eléctrico",46,1,1,.4);
  Tx(108,114,"croquis de campo · "+fechaCorta()+" · medidas en metros",15.5,0,0,.7);
  return st;
}
function newBlankPlan(){
  replacePlan(blankState(),"Plano en blanco. Para empezar: menú ⋯ › Machotes y cuartos","todo");
}
function mcNewPlan(it){
  var f=mcParse(it);if(!f)return false;
  var st=blankState();if(f.ppm>0)st.ppm=f.ppm;
  var prev=S,out;S=st;syncSheet();
  try{out=mcPlace(f,{cx:PW/2,cy:PH/2-40})}finally{S=prev;syncSheet()}
  replacePlan(st,"Plano nuevo con «"+it.name+"»","todo");
  selectMulti(out,true);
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
  /* armar un cuarto */
  var iw=h("input",{type:"text",inputmode:"decimal","aria-label":"Ancho del cuarto, en metros",class:"mcnum"}),
      il=h("input",{type:"text",inputmode:"decimal","aria-label":"Largo del cuarto, en metros",class:"mcnum"});
  iw.value="3";il.value="4";
  function doRoom(){
    var r=mcRoom(parseNum(iw.value),parseNum(il.value));
    if(!r.ok){mRoom.say(r.msg,true);return}
    close();
  }
  enter(iw,doRoom);enter(il,doRoom);
  var roomBox=[
    h("div",{class:"sec",text:"Armar un cuarto"}),
    h("div",{class:"mcroom"},[
      h("label",{},["Ancho (m)",iw]),h("span",{class:"x",text:"×"}),h("label",{},["Largo (m)",il])
    ]),
    h("p",{class:"fine",text:"Ancho es de lado a lado y largo de arriba a abajo en el plano. Las medidas son de eje a eje de las paredes. Sale con sus medidas escritas y lo puedes arrastrar."}),
    h("div",{class:"mcgo"},[mkBtn("Armar cuarto","on",doRoom)]),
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
    h("div",{class:"acts l"},[armBtn("Plano en blanco","","Toca otra vez para confirmar",function(){close();newBlankPlan()},"Empezar un plano en blanco")]),
    h("p",{class:"fine",text:"Se reemplaza el plano de ahora, pero antes se guarda en «Respaldo automático» (Versiones guardadas). También puedes tocar Deshacer."})
  ];
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Machotes y cuartos"}),
    h("p",{text:"Un machote es un pedazo de plano (un cuarto, una pared con sus tomas…) que guardas una vez y pones en cualquier plano. Te guía para dibujarlo después en AutoCAD o SketchUp."+(dbReady?" Se guardan en este aparato y en la nube.":" Se guardan en este aparato.")})
  ].concat(roomBox,saveBox,[
    h("div",{class:"sec",id:"mcTitle",text:"Mis machotes"}),
    mList.el,list
  ],blank,[
    h("div",{class:"acts"},[mkBtn("Cerrar","",close)])
  ])));
  drawList();syncBtn();
  d.hidden=false;
  if(o.save){setTimeout(function(){try{nameInp.scrollIntoView({block:"center"});nameInp.focus()}catch(_){}},60)}
}
