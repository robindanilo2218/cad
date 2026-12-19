/* ================= UNA PESTAÑA, UN PLANO =================
   Cada pestaña (o ventana) del navegador trabaja con su propio plano, para poder tener dos planos abiertos a la vez sin que se pisen.
   La primera pestaña usa el plano de siempre (plano-editor-v1). Las demás toman el plano 2, 3 o 4, que se guarda aparte.
   Cada pestaña se queda con una «casilla» (Web Locks) mientras está abierta; al cerrarla se libera sola, y el plano de esa casilla
   queda guardado para la próxima pestaña que la tome. Recargar la pestaña le devuelve su misma casilla (si ese plano tiene algo guardado).
   Sin Web Locks (navegadores viejos) todo sigue como antes: un solo plano para todas las pestañas.
   Lo que sirve para todos los planos (versiones, machotes, precios) sigue siendo común y las pestañas se avisan entre sí.
   Si una pestaña vieja (o una ventana que la app dejó dormida) sigue con la casilla de tu plano, la pestaña nueva cae en otra casilla, en blanco.
   Para que el plano de antes no se pierda de vista:
     · al abrir en blanco (o con un plano guardado más reciente en otra casilla) se pregunta cuál abrir;
     · «Traer aquí» toma un plano aunque figure «abierto en otra pestaña»: esa pestaña deja de guardarlo y lo avisa;
     · «Copia (.json)» saca el archivo de cualquier plano guardado en el aparato, esté abierto o no.
   Para ver cuántos planos hay y de cuál son las hojas que tienes enfrente: la tira de hojas empieza con «Plano N · nombre» (con la cuenta de planos),
   la barra mínima lleva el mismo botón, y los dos abren «Mis planos» (todos los planos de este aparato, el de ahora marcado).
   Desde ahí, de cualquier otro plano se pueden fijar hojas para verlas al lado de las de este, solo para mirar (ver mosaico.js). */
var SLOT_LOCK="plano-editor-casilla-",SLOT_SS="plano-editor-casilla",SLOT_VISTO="plano-editor-casilla-visto";
function slotKeyOf(n){return n>1?KEY+"-p"+n:KEY}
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
/* elige la casilla de esta pestaña y llama a go(). Primero la que ya tenía (si se recargó), y si no la primera que esté libre.
   Una casilla sin plano guardado no se «recuerda» (una pestaña en blanco que se recarga vuelve a empezar por la 1).
   Si el navegador no contesta (algunos visores raros), a los 2.5 s se arranca como siempre: un solo plano */
function slotPick(go){
  var L=navigator.locks,ran=false,wd=0;
  function run(){if(ran)return;ran=true;clearTimeout(wd);go()}
  if(!(L&&typeof L.request==="function")){run();return}
  wd=setTimeout(run,2500);
  var pref=0;try{pref=Number(sessionStorage.getItem(SLOT_SS))||0}catch(_){}
  if(!(pref>=1&&pref<=SLOT_MAX))pref=0;
  if(pref>1){var tiene=false;try{tiene=!!localStorage.getItem(slotKeyOf(pref))}catch(_){}if(!tiene)pref=0}
  var order=[],i,k=0,tries=0;
  if(pref)order.push(pref);
  for(i=1;i<=SLOT_MAX;i++)if(i!==pref)order.push(i);
  function fin(n,shared,rel){
    if(ran){if(rel)rel();return}                                // ya arrancó sin casilla: no se queda con una que no usa
    SLOT=n;PKEY=slotKeyOf(n);SLOT_SHARED=!!shared;
    try{sessionStorage.setItem(SLOT_SS,String(n))}catch(_){}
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
      if(k===0&&pref&&tries<4){tries++;setTimeout(next,120);return}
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
      out.push({n:n,ob:(st.cj&&typeof st.cj.ob==="string")?st.cj.ob:"",at:Number(localStorage.getItem(k+"-at"))||0,abierto:false,pg:r.pg,sy:r.sy,hj:r.hj,con:r.con,ho:slotHojasDe(st)});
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
/* esta pestaña pasa a otro plano guardado: se recarga con esa casilla (el plano de ahora queda guardado donde estaba).
   Con «forzar», si otra pestaña lo tiene abierto se lo quita */
function slotIr(n,forzar){
  if(!(n>=1&&n<=SLOT_MAX)||n===SLOT)return;
  function ir(rel){
    if(userEdited)saveLocal();
    try{sessionStorage.setItem(SLOT_SS,String(n))}catch(_){}
    if(rel)rel();
    location.reload();
  }
  slotLibre(n,function(libre){
    if(libre===true){ir();return}
    if(!forzar||libre===null){toast("Ese plano ya está abierto en otra pestaña.");return}
    slotTomar(n,function(ok,rel){if(ok)ir(rel);else toast("No se pudo tomar ese plano. Cierra la otra pestaña y vuelve a intentar.")});
  });
}
/* borra un plano guardado de otra casilla (nunca el 1 ni uno que esté abierto) */
function slotBorrar(n,cb){
  if(!(n>1&&n<=SLOT_MAX)||n===SLOT){cb(false);return}
  slotLibre(n,function(libre){
    if(libre!==true){cb(false);return}
    try{
      var k=slotKeyOf(n);
      localStorage.removeItem(k);localStorage.removeItem(k+"-at");localStorage.removeItem(k+"-danado");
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
/* una fila de la lista de planos: nombre, qué hay dibujado, cuándo se guardó y qué se puede hacer con él */
function slotFila(o,box,opts){
  var acts=h("div",{class:"acts l"}),c,det=[];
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
  det.push(o.pg===1?"1 pared":o.pg+" paredes");det.push(o.sy===1?"1 símbolo":o.sy+" símbolos");if(o.hj>1)det.push(o.hj+" hojas");
  if(o.este){
    c=h("div",{class:"vi este"},[h("b",{text:"Plano "+o.n+(o.ob?" · "+o.ob:"")}),
      h("small",{class:"ok",text:"Este plano · el que estás viendo ahora"}),
      h("small",{text:det.join(" · ")}),acts]);
    acts.appendChild(mkBtn("Copia (.json)","",function(){slotCopiaTexto(planEnvelope(),copiaNombre("json"),c)}));
    return c;
  }
  c=h("div",{class:"vi"},[h("b",{text:"Plano "+o.n+(o.ob?" · "+o.ob:"")}),
    h("small",{text:o.abierto?"Abierto en otra pestaña"+(o.at?" · último cambio "+vWhen(o.at):""):"Guardado"+(o.at?" "+vWhen(o.at):"")}),
    h("small",{text:det.join(" · ")}),acts]);
  /* «Ver al lado»: sus hojas se ven junto a las de este plano (solo para mirar) */
  if(opts.ver&&o.ho&&o.ho.length){
    var vr=h("div",{class:"vlado"},[h("span",{class:"vl",text:"Ver al lado:"})]);
    o.ho.forEach(function(q){
      var on0=mosxHas(o.n,q.id),b=mkBtn(q.n,"mini"+(on0?" on":""),function(){
        var r=mosxToggle(o.n,q.id);
        if(r===null){slotDecir("Ya hay "+MOSX_MAX+" hojas de otros planos al lado. Quita alguna.",true);return}
        b.className="bt mini"+(r?" on":"");b.setAttribute("aria-pressed",r?"true":"false");
        slotDecir(r?"«"+q.n+"» del plano "+o.n+" se ve al lado de las hojas de este plano.":"Quité «"+q.n+"» de la vista.");
      },"Ver al lado la hoja "+q.n+" del plano "+o.n);
      b.setAttribute("aria-pressed",on0?"true":"false");
      vr.appendChild(b);
    });
    c.insertBefore(vr,acts);
  }
  if(!o.abierto)acts.appendChild(mkBtn("Abrir aquí","on",function(){slotIr(o.n)}));
  else acts.appendChild(confirmar("Traer aquí","Toca otra vez para traerlo",function(){slotIr(o.n,true)},"on"));
  acts.appendChild(mkBtn("Copia (.json)","",function(){slotCopia(o,c)}));
  if(!o.abierto&&o.n>1&&!opts.sinBorrar)acts.appendChild(confirmar("Borrar","Toca otra vez para borrar",function(){
    slotBorrar(o.n,function(ok){if(ok){slotLista(box,opts);slotDecir("Plano "+o.n+" borrado.")}else slotDecir("Ese plano se abrió en otra pestaña: no se borró.",true)});
  },"red"));
  return c;
}
/* los planos guardados en este aparato, para pasar a uno, traerlo, sacar su copia, borrarlo o ver sus hojas al lado.
   opts: {solo:[casillas que se muestran], sinBorrar:true, titulo:"…", todos:true (incluye el de esta pestaña, con la cuenta), siempre:true (se muestra aunque no haya otros planos), ver:true («Ver al lado»)} */
function slotLista(box,opts){
  opts=opts||{};
  var hayLocks=!!(navigator.locks&&typeof navigator.locks.request==="function");
  slotOtros(function(l){
    box.textContent="";
    l=l.filter(function(o){return o.este?!!opts.todos:(o.danado?!opts.solo:(hayLocks&&(!opts.solo||opts.solo.indexOf(o.n)>=0)))});
    /* con un solo plano no hay nada que listar (el de esta pestaña se ve en «Mis planos», que lo muestra siempre) */
    if(!l.some(function(o){return!o.este})&&!opts.siempre)return;
    var np=l.filter(function(o){return!o.danado}).length;
    box.appendChild(h("div",{class:"sec",text:(opts.titulo||(opts.todos?"Planos en este aparato":"Otros planos de este aparato"))+(opts.todos?" ("+np+")":"")}));
    l.forEach(function(o){box.appendChild(slotFila(o,box,opts))});
    if(l.some(function(o){return!o.danado&&!o.este}))
      box.appendChild(h("p",{class:"fine",text:"Cada pestaña del navegador trabaja su propio plano. «Abrir aquí» pasa esta pestaña a ese plano; el de ahora queda guardado como otro plano de la lista. Si dice «Abierto en otra pestaña» y no la ves, puede ser una pestaña vieja: «Traer aquí» lo pasa a esta y la otra deja de guardarlo."+(opts.ver?" Con «Ver al lado» una hoja de otro plano se ve junto a las de este, solo para mirar: no se edita desde aquí.":"")}));
    else if(opts.todos)
      box.appendChild(h("p",{class:"fine",text:"Para trabajar con dos planos a la vez, abre el editor en otra pestaña del navegador: esa pestaña empieza otro plano y aquí lo verás."}));
  },!!opts.todos);
}
/* «Mis planos»: todos los planos de este aparato (este y los de otras pestañas) y qué se puede hacer con cada uno */
function openPlanos(){
  var d=$("dlg");d.textContent="";
  var list=h("div",{id:"planosList"}),msg=h("p",{class:"msg",id:"arMsg"});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Mis planos"}),
    h("p",{text:"Cada pestaña del navegador trabaja un plano. Aquí están todos los que hay en este aparato."}),
    list,msg,
    h("div",{class:"acts"},[mkBtn("Guardar y abrir…","",function(){openArchivo("a")}),mkBtn("Listo","on",function(){d.hidden=true})])
  ]));
  slotLista(list,{todos:true,ver:true,siempre:true});
  d.hidden=false;
}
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
      ?"Esta pestaña abrió el plano "+SLOT+", que está vacío, y en este aparato hay planos guardados. Si buscabas el de antes, ábrelo aquí:"
      :"Este es el plano "+SLOT+", pero en otra casilla de este aparato hay uno guardado después. Si buscabas ese, ábrelo aquí:"}),
    list,msg,
    h("div",{class:"acts"},[mkBtn(modo==="blanco"?"Seguir en blanco":"Seguir con este","",seguir)])
  ]));
  slotLista(list,{sinBorrar:true,solo:solo,titulo:modo==="blanco"?"Planos guardados":"Plano guardado después"});
  d.hidden=false;
}
/* al abrir: avisa de la casilla compartida, o pregunta por el plano de antes (ver arriba); una pestaña que trabaja aparte lo dice */
function slotAviso(intentos){
  if(SLOT_SHARED){toast("Ya hay "+SLOT_MAX+" planos abiertos en otras pestañas, así que este comparte el plano "+SLOT+". Cierra alguna para que no se pisen.");return}
  if(!(navigator.locks&&typeof navigator.locks.request==="function"))return;
  /* en la casilla 1 se espera a que la nube diga si trae un plano más nuevo, para no preguntar de más */
  if(SLOT===1&&dbState==="wait"&&(intentos||0)<10){setTimeout(function(){slotAviso((intentos||0)+1)},300);return}
  slotOtros(function(l){
    var con=l.filter(function(o){return!o.danado&&o.con>0}).sort(function(a,b){return b.at-a.at});
    if(userEdited||SLOT_LOST){if(SLOT>1&&!SLOT_LOST)toast("Plano "+SLOT+": esta pestaña trabaja aparte de las otras.","Otros planos",function(){openArchivo("a")});return}
    if(SLOT>1&&SLOT_NUEVO&&con.length){slotPregunta(con,"blanco");return}
    if(SLOT===1){
      var vis=slotVistoLeer(),la=localAt(),nu=con.filter(function(o){return!o.abierto&&o.at>la+60000&&!(vis[o.n]>=o.at)});
      if(nu.length){slotPregunta(nu,"nuevo");return}
    }
    if(SLOT>1)toast("Plano "+SLOT+": esta pestaña trabaja aparte de las otras.","Otros planos",function(){openArchivo("a")});
  });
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
