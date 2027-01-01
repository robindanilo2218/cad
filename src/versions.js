/* ================= VERSIONES GUARDADAS (con nombre) =================
   Cada versión es una copia completa del plano. Se guardan en este aparato y, si hay nube, una por documento.
   Antes de reemplazar el plano (abrir una versión o una copia, o volver al plano de ejemplo) se guarda el plano de ahora
   en una casilla automática, para no perder nada. */
var VKEY=KEY+"-versiones",VMAX=30,VER={items:[],gone:[]},vSyncing=false,vDlgOpen=false,vRedraw=null;
function vOk(it){
  return !!it&&typeof it.id==="string"&&/^[A-Za-z0-9_.~:@+-]{1,64}$/.test(it.id)&&typeof it.name==="string"&&
    typeof it.json==="string"&&it.json.length<240000&&isFinite(it.at);
}
function vFind(id){for(var i=0;i<VER.items.length;i++)if(VER.items[i].id===id)return VER.items[i];return null}
function vNamed(){return VER.items.filter(function(it){return!it.auto})}
function vLoadLocal(){
  try{
    var r=JSON.parse(localStorage.getItem(VKEY)||"null");
    if(r&&Array.isArray(r.items)){
      VER.items=r.items.filter(vOk).map(function(it){return{id:it.id,name:it.name.slice(0,60),at:Number(it.at),n:Number(it.n)||0,json:it.json,auto:it.auto?1:0,cloud:it.cloud?1:0}});
      VER.gone=Array.isArray(r.gone)?r.gone.filter(function(x){return typeof x==="string"}).slice(0,100):[];
    }
  }catch(_){}
}
function vSaveLocal(){
  try{localStorage.setItem(VKEY,JSON.stringify({items:VER.items,gone:VER.gone}));return true}catch(_){return false}
}
function vSalidas(){try{return Number(computeBOM().salidas)||0}catch(_){return 0}}
function vDocData(it){return{v:1,id:it.id,name:it.name,at:it.at,n:it.n||0,json:it.json,auto:it.auto?1:0}}
function vPush(it){
  if(!DB||!dbReady)return;
  try{DB.doc("versiones/"+it.id).set(vDocData(it)).then(function(){it.cloud=1;vSaveLocal()},function(){})}catch(_){}
}
function vDropCloud(id){
  if(!DB||!dbReady)return;
  try{DB.doc("versiones/"+id).delete().then(function(){VER.gone=VER.gone.filter(function(x){return x!==id});vSaveLocal()},function(){})}catch(_){}
}
/* al tener nube: se agregan las versiones que haya allá, se borran allá las que aquí se borraron y se suben las que faltan */
function vSync(){
  if(!DB||!dbReady||vSyncing)return;
  var col;try{col=DB.collection("versiones")}catch(_){return}
  vSyncing=true;
  col.get().then(function(snap){
    var docs=(snap&&snap.docs)||[],seen={},changed=false;
    docs.forEach(function(dd){
      var v;try{v=dd.data()}catch(_){return}
      if(!v||typeof v!=="object")return;
      var it={id:String(v.id||dd.id||""),name:String(v.name||"").slice(0,60),at:Number(v.at),n:Number(v.n)||0,json:v.json,auto:v.auto?1:0,cloud:1};
      if(!vOk(it)||VER.gone.indexOf(it.id)>=0)return;
      seen[it.id]=1;
      var cur=vFind(it.id);
      if(!cur){VER.items.push(it);changed=true}
      else if(it.at>cur.at){VER.items[VER.items.indexOf(cur)]=it;changed=true}
      else if(it.at<cur.at)cur.cloud=0;
      else cur.cloud=1;
    });
    VER.gone.slice().forEach(vDropCloud);
    VER.items.forEach(function(it){if(!it.cloud)vPush(it)});
    if(changed)vSaveLocal();
    vSyncing=false;
    if(changed&&vDlgOpen&&vRedraw)vRedraw();
  },function(){vSyncing=false});
}
function vNewId(){return"v"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function vSaveNamed(name){
  name=String(name||"").replace(/\s+/g," ").trim().slice(0,40);
  if(!name)return{ok:false,msg:"Escribe un nombre para la versión."};
  var low=name.toLowerCase(),old=null;
  vNamed().forEach(function(it){if(it.name.toLowerCase()===low)old=it});
  if(!old&&vNamed().length>=VMAX)return{ok:false,msg:"Ya hay "+VMAX+" versiones. Borra alguna para poder guardar otra."};
  var it={id:vNewId(),name:name,at:Date.now(),n:vSalidas(),json:JSON.stringify(S),auto:0,cloud:0};
  var prev=VER.items.slice(),prevGone=VER.gone.slice();
  if(old){VER.items=VER.items.filter(function(x){return x!==old});VER.gone.push(old.id);vDropCloud(old.id)}
  VER.items.push(it);
  if(!vSaveLocal()&&!(DB&&dbReady)){VER.items=prev;VER.gone=prevGone;return{ok:false,msg:"No cupo en este aparato. Borra alguna versión vieja."}}
  vPush(it);
  return{ok:true,replaced:!!old,item:it};
}
function vAuto(){
  var it={id:"auto",name:"El plano de antes del último cambio",at:Date.now(),n:vSalidas(),json:JSON.stringify(S),auto:1,cloud:0};
  VER.items=VER.items.filter(function(x){return x.id!=="auto"});
  VER.items.push(it);vSaveLocal();vPush(it);
}
function vRemove(id){
  var it=vFind(id);if(!it||it.auto)return;
  VER.items=VER.items.filter(function(x){return x!==it});
  if(VER.gone.indexOf(id)<0)VER.gone.push(id);
  vSaveLocal();vDropCloud(id);
}
/* reemplaza todo el plano (con copia automática del de ahora y botón Deshacer) */
function replacePlan(st,msg,all){
  vAuto();
  var paso=false;try{paso=escAdopta(st)}catch(_){}
  S=st;lyrSeqReset();sel=null;ms=null;calib=false;cancelAlign();
  commit();resetObjHist();
  showTab("plan");
  if(all)fitBox({x0:0,y0:0,x1:PW,y1:PH},10);else fitBox(planBox());
  toast(paso?msg+" · "+escAvisoDe(st):msg,"Deshacer",undo);
}
function vOpen(id){
  var it=vFind(id),st=null;if(!it)return false;
  try{st=ensureShape(JSON.parse(it.json))}catch(_){st=null}
  if(!st)return false;
  replacePlan(st,"Versión «"+it.name+"» abierta");
  return true;
}
function vWhen(at){
  var d=new Date(at),now=new Date(),o={day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"};
  if(d.getFullYear()!==now.getFullYear())o.year="numeric";
  try{return d.toLocaleString("es",o)}catch(_){return d.toISOString().slice(0,16).replace("T"," ")}
}
function openVersions(){
  var d=$("dlg");d.textContent="";vDlgOpen=true;
  var msg=h("p",{class:"msg"}),list=h("div",{class:"vlist"});
  var inp=h("input",{type:"text",maxlength:"40",placeholder:"Nombre (ej. con cambios)","aria-label":"Nombre de la versión",class:"vname"});
  var bSave=mkBtn("Guardar","on",doSave);
  function say(t,bad){msg.textContent=t;msg.className="msg"+(bad?" bad":"")}
  function sameName(){
    var low=inp.value.replace(/\s+/g," ").trim().toLowerCase();
    return!!low&&vNamed().some(function(it){return it.name.toLowerCase()===low});
  }
  function syncBtn(){bSave.textContent=sameName()?"Reemplazar":"Guardar"}
  function doSave(){
    var r=vSaveNamed(inp.value);
    if(!r.ok){say(r.msg,true);return}
    inp.value="";syncBtn();draw();
    say(r.replaced?"Versión reemplazada.":"Versión guardada. La puedes abrir cuando quieras.");
  }
  inp.addEventListener("input",syncBtn);
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doSave()}});
  function card(it){
    var acts=h("div",{class:"acts l"}),c=h("div",{class:"vi"},[
      h("b",{text:it.name}),
      h("small",{text:vWhen(it.at)+(it.n?" · "+it.n+" salidas":"")}),
      acts
    ]);
    acts.appendChild(mkBtn("Abrir","on",function(){
      if(vOpen(it.id))d.hidden=true;else say("Esa versión está dañada y no se pudo abrir.",true);
    }));
    if(!it.auto){
      var armed=false,t=0,bd=mkBtn("Borrar","red",function(){
        if(!armed){armed=true;bd.textContent="Toca otra vez para borrar";t=setTimeout(function(){armed=false;bd.textContent="Borrar"},3200);return}
        clearTimeout(t);vRemove(it.id);draw();say("Versión borrada.");
      });
      acts.appendChild(bd);
    }
    return c;
  }
  function draw(){
    list.textContent="";
    var named=vNamed().sort(function(a,b){return b.at-a.at}),au=vFind("auto");
    if(!named.length)list.appendChild(h("p",{class:"fine",text:"Todavía no hay versiones. Escribe un nombre y toca Guardar."}));
    named.forEach(function(it){list.appendChild(card(it))});
    if(au){
      list.appendChild(h("div",{class:"sec",text:"Respaldo automático"}));
      list.appendChild(card(au));
    }
  }
  vRedraw=draw;
  function close(){d.hidden=true}
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Versiones guardadas"}),
    h("p",{text:"Guarda el plano tal como está con un nombre (por ejemplo «original» y «con cambios») y vuelve a abrirlo cuando quieras. "+(dbReady?"Se guardan en este aparato y en la nube.":"Se guardan en este aparato.")}),
    h("div",{class:"vrow"},[inp,bSave]),
    msg,
    list,
    h("p",{class:"fine",text:"Al abrir una versión se reemplaza el plano de ahora, pero antes se guarda en «Respaldo automático» (solo el último). También puedes tocar Deshacer."}),
    h("div",{class:"acts"},[mkBtn("Cerrar","",close)])
  ]));
  draw();
  d.hidden=false;
}
