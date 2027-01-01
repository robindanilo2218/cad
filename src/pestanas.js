/* ================= UNA PESTAÑA, UN PLANO =================
   Cada pestaña (o ventana) del navegador trabaja con su propio plano, para poder tener dos planos abiertos a la vez sin que se pisen.
   En el aparato se guardan hasta nueve: el primero en el de siempre (plano-editor-v1, el único que va a la nube) y los demás aparte (-p2 … -p9).
   Cada pestaña se queda con una «casilla» (Web Locks) mientras está abierta; al cerrarla se libera sola. Recargar la pestaña le devuelve
   su misma casilla; una pestaña nueva (o la app recién abierta) toma el último plano en el que se trabajó, y si ya está abierto, el siguiente libre.
   Sin Web Locks (navegadores viejos) todo sigue como antes: un solo plano para todas las pestañas.
   Lo que sirve para todos los planos (versiones, machotes, precios) sigue siendo común y las pestañas se avisan entre sí.
   Un plano nuevo (en blanco, de ejemplo o de un archivo) no pisa el que está abierto: va a una casilla libre y el de antes queda guardado.
   Solo si el abierto no tiene nada de la persona (el ejemplo sin tocar, o uno en blanco) se usa ahí mismo.
   Para que un plano no se pierda de vista:
     · al abrir en blanco (o con un plano guardado más reciente en otra casilla) se pregunta cuál abrir;
     · «Traer aquí» toma un plano aunque figure «abierto en otra pestaña»: esa pestaña deja de guardarlo y lo avisa;
     · «Copia (.json)» saca el archivo de cualquier plano guardado en el aparato, esté abierto o no;
     · en «Guardar y abrir › Abrir» (que es «Mis planos») cada cosa va en su apartado: el que está abierto (el único en verde), uno nuevo,
       los guardados en este navegador (con «Abrir»; en «Más opciones»: «Abrir en otra pestaña», «Ver al lado», copia y borrar), un archivo
       .json y las versiones.
   Para ver cuántos planos hay y de cuál son las hojas que tienes enfrente: la tira de hojas empieza con «Plano N · nombre» (con la cuenta de planos)
   y la barra mínima lleva el mismo botón; los dos abren esa pestaña.
   De cualquier otro plano se pueden fijar hojas para verlas al lado de las de este, solo para mirar (ver mosaico.js). */
var SLOT_LOCK="plano-editor-casilla-",SLOT_SS="plano-editor-casilla",SLOT_VISTO="plano-editor-casilla-visto",SLOT_ULT="plano-editor-casilla-ultima";
function slotKeyOf(n){return n>1?KEY+"-p"+n:KEY}
function slotHay(n){try{return!!localStorage.getItem(slotKeyOf(n))}catch(_){return false}}
function slotRecordar(n){try{localStorage.setItem(SLOT_ULT,String(n))}catch(_){}}
/* no quedó sitio en el aparato para guardar: se dice (a lo más una vez por minuto), porque si no el trabajo se perdería sin aviso */
var SLOT_LLENO_T=0;
function slotSinEspacio(e){
  if(!e||!(e.name==="QuotaExceededError"||e.name==="NS_ERROR_DOM_QUOTA_REACHED"||e.code===22)||Date.now()-SLOT_LLENO_T<60000)return;
  SLOT_LLENO_T=Date.now();
  setTimeout(function(){toast("No queda espacio en este aparato: el plano no se está guardando. Saca su copia (.json) y borra planos que ya no uses.","Mis planos",openPlanos)},0);
}
/* ¿esta pestaña puede quedarse con la casilla n? cb(true, soltar) sí · cb(false) ya la tiene otra pestaña · cb(null) el navegador no deja usar casillas.
   Si otra pestaña se la lleva después (Web Locks «steal»), esta se entera y deja de guardar (slotPerdida) */
function slotTry(n,cb){
  var done=false,got=false;function fin(v,rel){if(!done){done=true;cb(v,rel)}else if(v===true&&rel)rel()}
  try{
    navigator.locks.request(SLOT_LOCK+n,{ifAvailable:true},function(lock){
      if(!lock){fin(false);return}
      got=true;
      return new Promise(function(res){fin(true,res)});       // la casilla se queda con esta pestaña hasta que se cierre (o hasta soltarla con «res»)
    }).catch(function(){if(got&&n===SLOT)slotPerdida();else fin(null)});
  }catch(_){fin(null)}
}
/* elige la casilla de esta pestaña y llama a go(). Primero la que ya tenía (si se recargó), si no la del último plano usado,
   y si no la primera que esté libre. Una casilla sin plano guardado no se «recuerda» (una pestaña en blanco que se recarga vuelve a empezar por la 1).
   Si el navegador no contesta (algunos visores raros), a los 2.5 s se arranca como siempre: un solo plano */
function slotPick(go){
  var L=navigator.locks,ran=false,wd=0;
  function run(){if(ran)return;ran=true;clearTimeout(wd);go()}
  if(!(L&&typeof L.request==="function")){run();return}
  wd=setTimeout(run,2500);
  var pref=0,qn=0,propia=false,u=0;try{pref=Number(sessionStorage.getItem(SLOT_SS))||0}catch(_){}
  /* «Abrir en otra pestaña» manda el plano en la dirección (?plano=n): vale más que lo que recuerde la pestaña */
  try{var mq=/[?&]plano=(\d)(?:&|$)/.exec(location.search||"");if(mq)qn=Number(mq[1])||0}catch(_){}
  if(qn>=1&&qn<=SLOT_MAX)pref=qn;
  if(!(pref>=1&&pref<=SLOT_MAX))pref=0;
  if(pref>1&&!slotHay(pref))pref=0;
  propia=pref>0;
  if(!propia){
    try{u=Number(localStorage.getItem(SLOT_ULT))||0}catch(_){}
    if(u>1&&u<=SLOT_MAX&&slotHay(u))pref=u;
  }
  var order=[],i,k=0,tries=0;
  if(pref)order.push(pref);
  for(i=1;i<=SLOT_MAX;i++)if(i!==pref)order.push(i);
  function fin(n,shared,rel){
    if(ran){if(rel)rel();return}                                // ya arrancó sin casilla: no se queda con una que no usa
    SLOT=n;PKEY=slotKeyOf(n);SLOT_SHARED=!!shared;
    try{sessionStorage.setItem(SLOT_SS,String(n))}catch(_){}
    if(!shared)slotRecordar(n);
    try{if(qn&&history.replaceState)history.replaceState(null,"",location.pathname+(location.hash||""))}catch(_){}      // la dirección vuelve a ser la de siempre: recargar sigue con la casilla de esta pestaña
    run();
  }
  function next(){
    if(ran)return;
    if(k>=order.length){fin(SLOT_MAX,true);return}           // todas ocupadas: esta pestaña comparte la última
    var n=order[k];
    slotTry(n,function(r,rel){
      if(r===true){fin(n,false,rel);return}
      if(r===null){run();return}                                  // el navegador no deja: como siempre
      /* al recargar, la casilla de antes puede tardar unos instantes en soltarse */
      if(k===0&&propia&&tries<4){tries++;setTimeout(next,120);return}
      k++;next();
    });
  }
  next();
}
/* el plano con el que empieza una casilla vacía: en blanco, con la unidad, los decimales y el largo de tubo del plano 1 */
function slotBlank(){
  var m=null,prev=S;try{m=JSON.parse(localStorage.getItem(KEY)||"null")}catch(_){}
  S={par:(m&&m.par&&typeof m.par==="object"&&!Array.isArray(m.par))?m.par:{}};     // blankState() lee la unidad y los decimales de «el plano de ahora»
  try{return blankState()}finally{S=prev}
}
/* el nombre de la pestaña del navegador: «Casa Pérez · Editor de plano eléctrico (2)» */
function slotTitle(){
  var ob=(S&&S.cj&&S.cj.ob)||"",t=(ob?ob+" · ":"")+"Editor de plano eléctrico"+(SLOT>1?" ("+SLOT+")":"");
  if(document.title!==t)document.title=t;
  dkPlan();                       // el botón «Plano 1» de la barra mínima
}
/* cuántos planos hay en este aparato: el de esta pestaña y los guardados en otras casillas (se cuentan las llaves, sin leer los planos) */
function slotCuenta(){
  var c=1,i,k,n,have={};
  try{for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(k)have[k]=1}}catch(_){}
  for(n=1;n<=SLOT_MAX;n++)if(n!==SLOT&&have[slotKeyOf(n)])c++;
  return c;
}
/* la ficha «Plano 1 · nombre» al principio de la tira de hojas: de qué plano son las hojas y cuántos planos hay. Abre «Mis planos» */
function slotChipEl(){
  var ob=(S&&S.cj&&S.cj.ob)||"",n=slotCuenta(),
      b=h("span",{class:"pc",id:"planChip",role:"button",tabindex:"0"},[h("span",{class:"hn",text:"Plano "+SLOT+(ob?" · "+ob:"")})]);
  if(n>1)b.appendChild(h("b",{class:"pn",text:String(n)}));
  b.setAttribute("aria-label","Estas hojas son del plano "+SLOT+(ob?", "+ob:"")+(n>1?". Hay "+n+" planos en este aparato":"")+". Toca para ver tus planos");
  b.addEventListener("click",openPlanos);
  b.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();openPlanos()}});
  return b;
}
/* cuánto hay dibujado en un plano guardado (las hojas de más cuentan también): paredes, símbolos, muebles, hojas */
function slotResumen(st){
  var r={pg:0,sy:0,ob:0,hj:1};
  function suma(x){r.pg+=Array.isArray(x.walls)?x.walls.length:0;r.sy+=Array.isArray(x.syms)?x.syms.length:0;r.ob+=Array.isArray(x.objs)?x.objs.length:0}
  suma(st);
  if(Array.isArray(st.hojas)){r.hj=Math.max(1,st.hojas.length);st.hojas.forEach(function(x){if(x&&typeof x==="object")suma(x)})}
  r.con=r.pg+r.sy+r.ob;
  return r;
}
/* las hojas de un plano guardado: [{id, n}] (un plano de una sola hoja no lleva lista: es «Nivel 1») */
function slotHojasDe(st){
  if(!Array.isArray(st.hojas)||!st.hojas.length)return[{id:"",n:"Nivel 1"}];
  return st.hojas.filter(function(x){return x&&typeof x==="object"}).map(function(x,i){
    return{id:typeof x.id==="string"?x.id:"",n:(typeof x.n==="string"&&x.n.trim())?x.n.trim().slice(0,40):"Nivel "+(i+1)};
  });
}
/* los planos guardados en este aparato de otras casillas, y las copias apartadas por no poder abrirse (de todas):
   [{n, ob, at, abierto, pg, sy, hj, con, ho}] y [{n, danado:true}]. Con conEste, primero va el de esta pestaña ({este:true}) */
function slotOtros(cb,conEste){
  var out=[],mal=[],n,j,st,r,k;
  for(n=1;n<=SLOT_MAX;n++){
    k=slotKeyOf(n);
    try{if(localStorage.getItem(k+"-danado"))mal.push({n:n,danado:true,at:0,abierto:false,con:0})}catch(_){}
    if(n===SLOT)continue;
    try{
      j=localStorage.getItem(k);
      if(!j)continue;
      st=JSON.parse(j);
      if(!st||!Array.isArray(st.walls))continue;
      r=slotResumen(st);
      out.push({n:n,vacio:slotVirgen(st),ob:(st.cj&&typeof st.cj.ob==="string")?st.cj.ob:"",at:Number(localStorage.getItem(k+"-at"))||0,abierto:false,pg:r.pg,sy:r.sy,hj:r.hj,con:r.con,ho:slotHojasDe(st)});
    }catch(_){}
  }
  function todo(){
    var l=out.concat(mal);
    if(conEste){r=slotResumen(S);l.unshift({n:SLOT,este:true,ob:(S.cj&&typeof S.cj.ob==="string")?S.cj.ob:"",at:localAt(),abierto:true,pg:r.pg,sy:r.sy,hj:r.hj,con:r.con})}
    return l;
  }
  var L=navigator.locks;
  if(!out.length||!(L&&typeof L.query==="function")){cb(todo());return}
  L.query().then(function(q){
    var held={};((q&&q.held)||[]).forEach(function(x){if(x&&typeof x.name==="string"&&x.name.indexOf(SLOT_LOCK)===0)held[x.name.slice(SLOT_LOCK.length)]=1});
    out.forEach(function(o){o.abierto=!!held[o.n]});
    cb(todo());
  },function(){cb(todo())});
}
/* ¿está libre la casilla n? cb(true|false|null). Si está libre, cb corre mientras la tiene esta pestaña y después la suelta (no se queda con ella) */
function slotLibre(n,cb){
  var done=false;function fin(v){if(!done){done=true;cb(v)}}
  try{
    navigator.locks.request(SLOT_LOCK+n,{ifAvailable:true},function(lock){fin(!!lock)}).catch(function(){fin(null)});
  }catch(_){fin(null)}
}
/* toma la casilla n aunque otra pestaña la tenga (una vieja, dormida): esa la pierde y lo avisa. cb(true, soltar) o cb(false) */
function slotTomar(n,cb){
  var done=false,t=setTimeout(function(){fin(false)},2500);
  function fin(v,rel){if(!done){done=true;clearTimeout(t);cb(v,rel)}else if(v===true&&rel)rel()}
  try{
    navigator.locks.request(SLOT_LOCK+n,{steal:true},function(lock){
      return new Promise(function(res){fin(!!lock,res)});
    }).catch(function(){fin(false)});
  }catch(_){fin(false)}
}
/* al pasar a otro plano (o traerlo) la pestaña se recarga: antes se anota de cuál se viene, y ya cargada dice «Ahora estás en…» una sola vez y no pregunta si buscabas otro plano (ya eligió) */
var SLOT_PASO="plano-editor-paso",SLOT_PASO_V;
function slotPasoDe(n,que){
  try{sessionStorage.setItem(SLOT_PASO,JSON.stringify({de:SLOT,ob:(S&&S.cj&&typeof S.cj.ob==="string")?S.cj.ob.trim():"",a:n,q:que||"",t:Date.now()}))}catch(_){}
}
function slotPasoLeer(){
  var o=null;
  try{o=JSON.parse(sessionStorage.getItem(SLOT_PASO)||"null");sessionStorage.removeItem(SLOT_PASO)}catch(_){o=null}
  return(o&&typeof o==="object"&&o.a===SLOT&&Date.now()-Number(o.t)<30000)?o:null;
}
/* quien elige un plano ya vio los demás: no se le pregunta después «hay uno más reciente» */
function slotVistos(){
  var v=slotVistoLeer(),n,at;
  for(n=1;n<=SLOT_MAX;n++){at=0;try{at=Number(localStorage.getItem(slotKeyOf(n)+"-at"))||0}catch(_){}if(at)v[n]=at}
  slotVistoGuardar(v);
}
/* el cambio en sí: se guarda el plano de ahora, se anota a cuál se va y la pestaña se recarga con ese */
function slotSalta(n,que,rel){
  if(userEdited&&!SLOT_LOST)saveLocal();
  slotVistos();
  try{sessionStorage.setItem(SLOT_SS,String(n))}catch(_){}
  slotRecordar(n);
  slotPasoDe(n,que);
  if(rel)rel();
  location.reload();
}
/* esta pestaña pasa a otro plano guardado (el de ahora queda guardado donde estaba).
   Con «forzar», si otra pestaña lo tiene abierto se lo quita */
function slotIr(n,forzar){
  if(!(n>=1&&n<=SLOT_MAX)||n===SLOT)return;
  slotLibre(n,function(libre){
    if(libre===true){slotSalta(n);return}
    if(!forzar||libre===null){toast("Ese plano ya está abierto en otra pestaña.");return}
    slotTomar(n,function(ok,rel){if(ok)slotSalta(n,"",rel);else toast("No se pudo tomar ese plano. Cierra la otra pestaña y vuelve a intentar.")});
  });
}
/* ---------- un plano nuevo (en blanco, de ejemplo o de un archivo) SIN pisar el que está abierto ---------- */
/* ¿está en blanco del todo? (solo el título de fábrica: nada que perder) */
function slotVirgen(st){
  if(!st||!Array.isArray(st.walls)||(st.cj&&st.cj.ob)||st.listNotes)return false;
  for(var k in st){
    if(/^(v|seq|ppm|escv|par|txts|listNotes)$/.test(k))continue;
    var v=st[k];
    if(Array.isArray(v)?v.length:(v&&typeof v==="object")?Object.keys(v).length:v)return false;
  }
  return(st.txts||[]).every(function(t){return t.s==="Plano eléctrico"||/^croquis de campo · /.test(t.s)});
}
/* ¿el plano abierto no tiene nada de la persona? (el de ejemplo sin tocar, o uno en blanco): lo nuevo puede ir ahí mismo.
   Mientras la nube contesta no se sabe qué trae el plano 1: se toma como que sí tiene */
function slotSinNada(){return(!userEdited&&!slotHay(SLOT)&&!(SLOT===1&&dbState==="wait"))||slotVirgen(S)}
/* ¿lo nuevo va en el lugar del abierto? (no hay nada que perder, o el navegador solo guarda un plano) */
function slotAquiMismo(){return!(navigator.locks&&typeof navigator.locks.request==="function")||slotSinNada()}
/* abre «st» como plano aparte. que: "blanco" | "ejemplo" | "archivo" | "machote" */
function abrirAparte(st,que){
  if(slotAquiMismo())slotAqui(st,que);else slotNuevo(st,que);
}
/* …o lo pone en el lugar del abierto (antes queda en «Respaldo automático» y se puede deshacer) */
function slotAqui(st,que){
  if(que==="blanco"){
    if(slotVirgen(S)){toast("Ya estás en un plano en blanco.");return}
    replacePlan(st,"Plano en blanco. Para empezar: "+(dockOn()?"Obra civil › Machotes":"menú ⋯ › Machotes y cuartos"),"todo");
  }else if(que==="ejemplo")replacePlan(st,"Plano de ejemplo restaurado");
  else if(que==="machote")replacePlan(st,"Plano nuevo con el machote","todo");
  else{replacePlan(st,"Plano abierto");bkHecha()}
}
function planoNuevo(){abrirAparte(blankState(),"blanco")}
/* una casilla que se puede usar para un plano nuevo: sin nada guardado, o con uno en blanco del todo (así no se juntan planos vacíos) */
function slotSirve(k){
  try{var j=localStorage.getItem(slotKeyOf(k));return!j||slotVirgen(JSON.parse(j))}catch(_){return false}
}
/* lo guarda en una casilla libre y pasa a él (la 1 no se usa: es la que va a la nube y un plano nuevo no se pone encima de eso) */
function slotNuevo(st,que){
  function probar(k){
    if(k>SLOT_MAX){slotLleno(st,que);return}
    if(k===SLOT||!slotSirve(k)){probar(k+1);return}
    slotLibre(k,function(libre){
      if(libre!==true){probar(k+1);return}
      var key=slotKeyOf(k),json=JSON.stringify(st);
      try{
        localStorage.removeItem(key+MOSX_SFX);localStorage.removeItem(key+"-copia");   // lo que hubiera quedado de un plano anterior en este lugar
        localStorage.setItem(key,json);localStorage.setItem(key+"-at",String(Date.now()));
        if(que==="archivo")localStorage.setItem(key+"-copia",JSON.stringify({at:Date.now(),sig:hashStr(json),n:0}));   // viene de un archivo: ya tiene copia afuera
      }catch(e){
        try{localStorage.removeItem(key)}catch(_){}
        toast("No queda espacio en este aparato para otro plano. Saca la copia (.json) de uno que no uses y bórralo.","Mis planos",openPlanos);return;
      }
      slotSalta(k,que);
    });
  }
  probar(2);
}
function slotLleno(st,que){
  var d=$("dlg");d.textContent="";
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Ya hay "+SLOT_MAX+" planos en este aparato"}),
    h("p",{text:"Para abrir otro, borra uno que ya no uses (saca antes su copia) o pon el nuevo en el lugar del que tienes abierto."}),
    h("div",{class:"acts l"},[mkBtn("Ver mis planos","on",openPlanos),mkBtn("Reemplazar el abierto","",function(){d.hidden=true;slotAqui(st,que)})]),
    h("p",{class:"fine",text:"Si lo reemplazas, el de ahora queda en «Respaldo automático» (Versiones guardadas)."}),
    h("div",{class:"acts"},[mkBtn("Cancelar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
/* borra un plano guardado de otra casilla (nunca el 1 ni uno que esté abierto) */
function slotBorrar(n,cb){
  if(!(n>1&&n<=SLOT_MAX)||n===SLOT){cb(false);return}
  slotLibre(n,function(libre){
    if(libre!==true){cb(false);return}
    try{
      var k=slotKeyOf(n);
      [k,k+"-at",k+"-danado",k+"-copia",k+MOSX_SFX].forEach(function(x){localStorage.removeItem(x)});
    }catch(_){cb(false);return}
    mosxStale(n);renderHojas();dkPlan();
    cb(true);
  });
}
/* otra pestaña se llevó el plano de esta: esta deja de guardarlo (para no pisar lo de la otra) y lo dice. Cada cambio nuevo vuelve a mostrar el aviso */
function slotPerdida(){
  SLOT_LOST=true;clearTimeout(dbTimer);
  var d=$("dlg");d.textContent="";
  var msg=h("p",{class:"msg",id:"arMsg"}),box=h("div",{class:"box"});
  box.appendChild(h("h3",{text:"Este plano se abrió en otra pestaña"}));
  box.appendChild(h("p",{text:"Otra pestaña tomó el plano "+SLOT+". Para que no se pisen los cambios, esta pestaña dejó de guardarlo."}));
  box.appendChild(h("p",{class:"fine",text:"Lo que ya habías hecho quedó guardado. Si cambiaste algo en esta pestaña después, saca su copia antes de recargar."}));
  box.appendChild(msg);
  box.appendChild(h("div",{class:"acts"},[mkBtn("Guardar copia (.json)","on",function(){slotCopiaTexto(planEnvelope(),copiaNombre("json"),box)}),mkBtn("Recargar","",function(){location.reload()})]));
  d.appendChild(box);d.hidden=false;
}
function slotDecir(t,bad){var m=$("arMsg");if(m){m.textContent=t||"";m.className="msg"+(bad?" bad":"")}}
/* guarda un texto como archivo; si esta app no deja guardar archivos, lo muestra seleccionado para copiarlo a mano (dentro de «lugar») */
function slotCopiaTexto(txt,nombre,lugar){
  if(DL){saveFile(nombre,txt,slotDecir,"Copia guardada.");return}
  var ta=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Texto de la copia"});ta.value=txt;lugar.appendChild(ta);ta.focus();ta.select();
  try{ta.setSelectionRange(0,txt.length)}catch(_){}
  var ok=false;try{ok=document.execCommand("copy")}catch(_){}
  slotDecir(ok?"Texto copiado. Pégalo en una nota o mándatelo por mensaje.":"Mantén presionado el texto de abajo y elige Copiar.",!ok);
}
/* la copia (.json) de un plano guardado en este aparato, esté abierto o no (o la copia apartada tal cual) */
function slotCopia(o,lugar){
  var raw=null,st=null,txt;
  try{raw=localStorage.getItem(slotKeyOf(o.n)+(o.danado?"-danado":""))}catch(_){}
  if(!raw){slotDecir("No se pudo leer ese plano.",true);return}
  if(o.danado)txt=raw;
  else{
    try{st=JSON.parse(raw)}catch(_){st=null}
    txt=st?JSON.stringify({tipo:"plano-electrico",version:1,guardado:new Date(o.at||Date.now()).toISOString(),precios:prExport(),plano:st}):raw;
  }
  slotCopiaTexto(txt,copiaNombre("json",o.danado?"apartado":(o.ob||"")),lugar);
}
/* lo que ya se vio y se dejó así (para no volver a preguntar por el mismo plano más reciente): {casilla: hora del plano} */
function slotVistoLeer(){var v={};try{v=JSON.parse(localStorage.getItem(SLOT_VISTO)||"{}")||{}}catch(_){v={}}return(typeof v==="object"&&!Array.isArray(v))?v:{}}
function slotVistoGuardar(v){try{localStorage.setItem(SLOT_VISTO,JSON.stringify(v))}catch(_){}}
/* cómo se nombra el plano de esta pestaña en las frases de las opciones: «plano 1 · Casa RdGregorio» (o «plano 1» sin nombre) */
function slotYo(){
  var ob=(S&&S.cj&&typeof S.cj.ob==="string")?S.cj.ob.trim():"";
  return "plano "+SLOT+(ob?" · "+ob:"");
}
/* abre el plano n en una pestaña nueva del navegador (la dirección lleva ?plano=n y esa pestaña lo toma), para dejar abiertos los dos.
   say(texto, malo) escribe el aviso. Sin http(s) (un archivo suelto) o si el navegador no deja abrir pestañas, lo dice y no pasa nada */
function slotAbrirOtra(n,say){
  var u="",w=null;
  try{if(/^https?:$/.test(location.protocol))u=location.href.split("#")[0].split("?")[0]+"?plano="+n}catch(_){u=""}
  if(!u){say("Esta ventana no puede abrir pestañas nuevas. Abre la página en otra pestaña del navegador y ahí pasa al plano "+n+" en «Mis planos».",true);return}
  if(userEdited)saveLocal();                    // por si el teléfono usa esta misma ventana para la nueva
  try{w=window.open(u,"_blank")}catch(_){w=null}
  if(!w){say("El navegador no dejó abrir la pestaña. Abre la página en otra pestaña y ahí pasa al plano "+n+" en «Mis planos».",true);return}
  say("Listo: el plano "+n+" se abrió en otra pestaña. El "+slotYo()+" sigue aquí.");
}
/* una tarjeta de la lista: un plano guardado en este aparato que NO es el abierto (o una copia apartada).
   A la vista va «Abrir» (o «Traer aquí», si figura abierto en otra pestaña); «Más opciones» enseña lo demás.
   ctl.ver(n) deja desplegada solo la tarjeta n (la pone slotLista) */
function slotFila(o,box,opts,ctl){
  var acts=h("div",{class:"acts l"}),c,det=[],yo=slotYo();
  function confirmar(txt,pre,fn,cls){
    var on=false,t=0,b=mkBtn(txt,cls,function(){
      if(!on){on=true;b.textContent=pre;t=setTimeout(function(){on=false;b.textContent=txt},3200);return}
      clearTimeout(t);fn();
    });
    return b;
  }
  if(o.danado){
    c=h("div",{class:"vi"},[h("b",{text:"Copia apartada del plano "+o.n}),h("small",{text:"No se pudo abrir al empezar y se apartó. Saca su copia por si sirve."}),acts]);
    acts.appendChild(mkBtn("Copia (.json)","on",function(){slotCopia(o,c)}));
    acts.appendChild(confirmar("Borrar","Toca otra vez para borrar",function(){
      try{localStorage.removeItem(slotKeyOf(o.n)+"-danado")}catch(_){}
      slotLista(box,opts);slotDecir("Copia borrada.");
    },"red"));
    return c;
  }
  if(o.vacio)det.push("En blanco, sin nada dibujado");
  else{det.push(o.pg===1?"1 pared":o.pg+" paredes");det.push(o.sy===1?"1 símbolo":o.sy+" símbolos");if(o.hj>1)det.push(o.hj+" hojas")}
  var nm="plano "+o.n+(o.ob?" · "+o.ob:""),vx=h("div",{class:"vx"}),vxa=h("div",{class:"acts l"}),pm=h("p",{class:"msg"}),
      vh=h("div",{class:"vh"},[h("span",{class:"vt"},[h("b",{text:"Plano "+o.n+(o.ob?" · "+o.ob:"")}),
        h("small",{class:o.abierto?"ot":"",text:o.abierto?"Abierto en otra pestaña"+(o.at?" · último cambio "+vWhen(o.at):""):"Guardado"+(o.at?" "+vWhen(o.at):"")}),
        h("small",{text:det.join(" · ")})])]),
      mas=null,copia=mkBtn("Copia (.json)","",function(){slotCopia(o,c)});
  /* el aviso de esta tarjeta sale dentro de ella, junto a los botones (el de abajo de la ventana puede quedar fuera de la pantalla) */
  function say(t,bad){pm.textContent=t||"";pm.className="msg"+(bad?" bad":"")}
  function op(btn,desc){vx.appendChild(h("div",{class:"vo"},[btn,h("small",{text:desc})]))}
  acts.appendChild(o.abierto
    ?confirmar("Traer aquí","Toca otra vez para traerlo",function(){slotIr(o.n,true)},"on")
    :mkBtn("Abrir","on",function(){slotIr(o.n)},"Abrir el "+nm+" en esta pestaña"));
  if(o.abierto)vx.appendChild(h("p",{class:"fine",text:"Ya está abierto en otra pestaña. Si no la ves (puede ser una vieja), «Traer aquí» lo pasa a esta: la otra deja de guardarlo y el "+yo+" queda guardado."}));
  else if(opts.otra!==false)op(mkBtn("Abrir en otra pestaña","",function(){slotAbrirOtra(o.n,say)},"Abrir el plano "+o.n+" en una pestaña nueva y dejar los dos abiertos"),
    "Quedan abiertos los dos: el "+yo+" sigue aquí y el "+nm+" se abre en una pestaña nueva del navegador.");
  /* «Ver al lado»: sus hojas se ven junto a las de este plano (solo para mirar) */
  if(opts.ver&&o.ho&&o.ho.length){
    var vr=h("div",{class:"vlado"},[h("span",{class:"vl",text:"Ver al lado, solo mirar:"})]);
    o.ho.forEach(function(q){
      var on0=mosxHas(o.n,q.id),b=mkBtn(q.n,"mini"+(on0?" on":""),function(){
        var r=mosxToggle(o.n,q.id);
        if(r===null){say("Ya hay "+MOSX_MAX+" hojas de otros planos al lado. Quita alguna.",true);return}
        b.className="bt mini"+(r?" on":"");b.setAttribute("aria-pressed",r?"true":"false");
        say(r?"«"+q.n+"» del plano "+o.n+" se ve al lado de las hojas de este plano.":"Quité «"+q.n+"» de la vista.");
      },"Ver al lado la hoja "+q.n+" del plano "+o.n);
      b.setAttribute("aria-pressed",on0?"true":"false");
      vr.appendChild(b);
    });
    vx.appendChild(h("div",{class:"vo"},[vr,h("small",{text:"Sus hojas se ven junto a las de este plano; no se editan desde aquí."})]));
  }
  if(opts.otra===false&&!opts.ver){                              // la pregunta de al abrir: solo abrir o sacar la copia
    acts.appendChild(copia);
    c=h("div",{class:"vi pl","data-n":String(o.n)},[vh,acts,pm]);
    return c;
  }
  vxa.appendChild(copia);
  if(!o.abierto&&o.n>1&&!opts.sinBorrar)vxa.appendChild(confirmar("Borrar","Toca otra vez para borrar",function(){
    slotBorrar(o.n,function(ok){if(ok){slotLista(box,opts);slotDecir("Plano "+o.n+" borrado.")}else say("Ese plano se abrió en otra pestaña: no se borró.",true)});
  },"red"));
  vx.appendChild(vxa);vx.appendChild(pm);
  mas=mkBtn("Más opciones","",function(){ctl.ver(vx.hidden?o.n:0)});
  acts.appendChild(mas);
  c=h("div",{class:"vi pl","data-n":String(o.n)},[vh,acts,vx]);
  c._abre=function(on){vx.hidden=!on;mas.textContent=on?"Menos opciones":"Más opciones";mas.setAttribute("aria-expanded",on?"true":"false")};
  c._abre(false);
  vh.addEventListener("click",function(){ctl.ver(o.n)});        // tocar el nombre también las despliega
  return c;
}
/* los planos guardados en este aparato (sin el abierto), para abrir uno, traerlo, abrirlo en otra pestaña, sacar su copia, borrarlo o ver sus hojas al lado.
   opts: {solo:[casillas que se muestran], sinBorrar:true, otra:false (sin «Abrir en otra pestaña»), ver:true («Ver al lado»), titulo:"…",
   siempre:true (el apartado sale aunque no haya ninguno: lo dice, y lleva la cuenta), primero:true (la más reciente sale desplegada), sel:(la desplegada; se guarda sola aquí)} */
function slotLista(box,opts){
  opts=opts||{};
  var hayLocks=!!(navigator.locks&&typeof navigator.locks.request==="function");
  slotOtros(function(l){
    box.textContent="";
    l=l.filter(function(o){return o.danado?!opts.solo:(hayLocks&&(!opts.solo||opts.solo.indexOf(o.n)>=0))});
    var pl=l.filter(function(o){return!o.danado}).sort(function(a,b){return b.at-a.at});
    if(!l.length&&!opts.siempre)return;
    var ctl={ver:function(n){
      opts.sel=n;
      [].forEach.call(box.querySelectorAll(".vi.pl"),function(r){if(r._abre)r._abre(r.getAttribute("data-n")===String(n))});
    }};
    box.appendChild(h("div",{class:"sec",text:(opts.titulo||"Guardados en este navegador")+(opts.siempre?" ("+pl.length+")":"")}));
    pl.concat(l.filter(function(o){return o.danado})).forEach(function(o){box.appendChild(slotFila(o,box,opts,ctl))});
    if(!pl.length&&opts.siempre)box.appendChild(h("p",{class:"fine",text:hayLocks
      ?"No hay otros. Cuando empieces uno nuevo o abras un archivo, el de ahora queda aquí."
      :"Este navegador guarda un solo plano: antes de empezar otro, saca su copia (.json)."}));
    if(opts.primero&&pl.length){opts.sel=pl[0].n;opts.primero=false}
    if(opts.sel)ctl.ver(opts.sel);
  });
}
/* «Mis planos» (la ficha «Plano 1», el botón de la barra, «+ Otro plano» y los avisos): es la pestaña «Abrir» de «Guardar y abrir».
   Con «mirar», el guardado más reciente sale desplegado (para «Ver al lado») */
function openPlanos(mirar){AR.mirar=mirar===true;openArchivo("a")}
/* ventana al abrir: «blanco» (esta pestaña quedó en un plano vacío y hay planos guardados) o «nuevo» (en otra casilla hay uno guardado después del de ahora) */
function slotPregunta(l,modo){
  var d=$("dlg");d.textContent="";
  var list=h("div",{}),msg=h("p",{class:"msg",id:"arMsg"}),solo=l.map(function(o){return o.n});
  function seguir(){
    if(modo==="nuevo"){var v=slotVistoLeer();l.forEach(function(o){v[o.n]=o.at});slotVistoGuardar(v)}
    d.hidden=true;
  }
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:modo==="blanco"?"Este plano está en blanco":"Tienes un plano guardado más reciente"}),
    h("p",{text:modo==="blanco"
      ?"Esta pestaña abrió el plano "+SLOT+", que está vacío, y en este aparato hay planos guardados. Si buscabas el de antes, toca «Abrir»:"
      :"Este es el plano "+SLOT+", pero en este aparato hay otro guardado después. Si buscabas ese, toca «Abrir»:"}),
    list,msg,
    h("div",{class:"acts"},[mkBtn(modo==="blanco"?"Seguir en blanco":"Seguir con este","",seguir)])
  ]));
  slotLista(list,{sinBorrar:true,otra:false,solo:solo,titulo:modo==="blanco"?"Planos guardados":"Plano guardado después"});
  d.hidden=false;
}
var SLOT_TOAST_T=0;
/* un aviso de planos al abrir: el consejo de la barra (dockTip) espera unos segundos para no taparlo */
function slotToast(msg,act,fn){SLOT_TOAST_T=Date.now();if(ESC_HECHO){msg+=" "+ESC_HECHO;ESC_HECHO=""}toast(msg,act,fn)}
/* al abrir: avisa de la casilla compartida, o pregunta por el plano de antes (ver arriba); una pestaña que trabaja aparte lo dice */
function slotAviso(intentos){
  if(SLOT_SHARED){slotToast("Ya hay "+SLOT_MAX+" planos abiertos en otras pestañas, así que este comparte el plano "+SLOT+". Cierra alguna para que no se pisen.");return}
  if(!(navigator.locks&&typeof navigator.locks.request==="function"))return;
  if(SLOT_PASO_V===undefined)SLOT_PASO_V=slotPasoLeer();
  /* en la casilla 1 se espera a que la nube diga si trae un plano más nuevo, para no preguntar de más */
  if(SLOT===1&&dbState==="wait"&&(intentos||0)<10){setTimeout(function(){slotAviso((intentos||0)+1)},300);return}
  slotOtros(function(l){
    if(SLOT_PASO_V){
      var pv=SLOT_PASO_V,yo=slotYo();SLOT_PASO_V=null;
      slotToast((pv.q==="blanco"?"Plano nuevo en blanco ("+yo+")":pv.q==="ejemplo"?"El ejemplo se abrió aparte ("+yo+")":pv.q==="archivo"?"Archivo abierto como "+yo:pv.q==="machote"?"Plano nuevo con el machote ("+yo+")":"Ahora estás en el "+yo)
        +". El plano "+pv.de+(pv.ob?" · "+pv.ob:"")+" quedó guardado."+(pv.q==="blanco"?" Para empezar: "+(dockOn()?"Obra civil › Machotes":"menú ⋯ › Machotes y cuartos"):""),"Mis planos",openPlanos);return;
    }
    var con=l.filter(function(o){return!o.danado&&o.con>0}).sort(function(a,b){return b.at-a.at});
    if(userEdited||SLOT_LOST){if(!SLOT_LOST)slotDonde();return}
    if(SLOT>1&&SLOT_NUEVO&&con.length){slotPregunta(con,"blanco");return}
    if(SLOT===1){
      var vis=slotVistoLeer(),la=localAt(),nu=con.filter(function(o){return!o.abierto&&o.at>la+60000&&!(vis[o.n]>=o.at)});
      if(nu.length){slotPregunta(nu,"nuevo");return}
    }
    slotDonde();
  });
}
/* una pestaña que no trabaja el plano 1 dice cuál tiene enfrente (y, si hay otra pestaña abierta, que van aparte) */
function slotDonde(){
  if(SLOT<2)return;
  var L=navigator.locks;
  function decir(otra){slotToast(otra?"Plano "+SLOT+": esta pestaña trabaja aparte de las otras.":"Abierto: "+slotYo()+".",otra?"Otros planos":"Mis planos",openPlanos)}
  if(!(L&&typeof L.query==="function")){decir(true);return}
  L.query().then(function(q){
    decir(((q&&q.held)||[]).some(function(x){return x&&typeof x.name==="string"&&x.name.indexOf(SLOT_LOCK)===0&&x.name!==SLOT_LOCK+SLOT}));
  },function(){decir(true)});
}
/* lo común a todos los planos (versiones, machotes, precios) lo guarda cada pestaña entero: si otra lo cambió, se vuelve a leer para no borrarlo al guardar */
function slotSyncBind(){
  window.addEventListener("storage",function(ev){
    var k=ev&&ev.key;
    if(!k)return;
    try{
      if(k===VKEY){vLoadLocal();if(vDlgOpen&&vRedraw)vRedraw()}
      else if(k===MCKEY){mcLoadLocal();if(mcOpen&&mcRedraw)mcRedraw()}
      else if(k===PRKEY){prLoad();if(listOn)refreshList()}
      else{
        /* otro plano guardó (o apareció o se borró): sus hojas fijadas aquí se vuelven a leer y la cuenta de planos se pone al día */
        var n;for(n=1;n<=SLOT_MAX;n++)if(n!==SLOT&&k===slotKeyOf(n)){mosxStale(n);renderHojas();dkPlan()}
      }
    }catch(_){}
  });
}
