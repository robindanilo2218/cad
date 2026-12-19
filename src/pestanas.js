/* ================= UNA PESTAÑA, UN PLANO =================
   Cada pestaña (o ventana) del navegador trabaja con su propio plano, para poder tener dos planos abiertos a la vez sin que se pisen.
   La primera pestaña usa el plano de siempre (plano-editor-v1). Las demás toman el plano 2, 3 o 4, que se guarda aparte.
   Cada pestaña se queda con una «casilla» (Web Locks) mientras está abierta; al cerrarla se libera sola, y el plano de esa casilla
   queda guardado para la próxima pestaña que la tome. Recargar la pestaña le devuelve su misma casilla.
   Sin Web Locks (navegadores viejos) todo sigue como antes: un solo plano para todas las pestañas.
   Lo que sirve para todos los planos (versiones, machotes, precios) sigue siendo común y las pestañas se avisan entre sí. */
var SLOT_LOCK="plano-editor-casilla-",SLOT_SS="plano-editor-casilla";
function slotKeyOf(n){return n>1?KEY+"-p"+n:KEY}
/* ¿esta pestaña puede quedarse con la casilla n? cb(true, soltar) sí · cb(false) ya la tiene otra pestaña · cb(null) el navegador no deja usar casillas */
function slotTry(n,cb){
  var done=false;function fin(v,rel){if(!done){done=true;cb(v,rel)}else if(v===true&&rel)rel()}
  try{
    navigator.locks.request(SLOT_LOCK+n,{ifAvailable:true},function(lock){
      if(!lock){fin(false);return}
      return new Promise(function(res){fin(true,res)});       // la casilla se queda con esta pestaña hasta que se cierre (o hasta soltarla con «res»)
    }).catch(function(){fin(null)});
  }catch(_){fin(null)}
}
/* elige la casilla de esta pestaña y llama a go(). Primero la que ya tenía (si se recargó), y si no la primera que esté libre.
   Si el navegador no contesta (algunos visores raros), a los 2.5 s se arranca como siempre: un solo plano */
function slotPick(go){
  var L=navigator.locks,ran=false,wd=0;
  function run(){if(ran)return;ran=true;clearTimeout(wd);go()}
  if(!(L&&typeof L.request==="function")){run();return}
  wd=setTimeout(run,2500);
  var pref=0;try{pref=Number(sessionStorage.getItem(SLOT_SS))||0}catch(_){}
  if(!(pref>=1&&pref<=SLOT_MAX))pref=0;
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
}
/* aviso al abrir una pestaña que no es la primera */
function slotAviso(){
  if(SLOT_SHARED){toast("Ya hay "+SLOT_MAX+" planos abiertos en otras pestañas, así que este comparte el plano "+SLOT+". Cierra alguna para que no se pisen.");return}
  if(SLOT>1)toast("Plano "+SLOT+": esta pestaña trabaja aparte de las otras.","Otros planos",function(){openArchivo("a")});
}
/* los demás planos guardados en este aparato (de otras casillas): [{n, ob, at, abierto}] */
function slotOtros(cb){
  var out=[],n,j,st;
  for(n=1;n<=SLOT_MAX;n++){
    if(n===SLOT)continue;
    try{
      j=localStorage.getItem(slotKeyOf(n));
      if(!j)continue;
      st=JSON.parse(j);
      if(!st||!Array.isArray(st.walls))continue;
      out.push({n:n,ob:(st.cj&&typeof st.cj.ob==="string")?st.cj.ob:"",at:Number(localStorage.getItem(slotKeyOf(n)+"-at"))||0,abierto:false});
    }catch(_){}
  }
  var L=navigator.locks;
  if(!out.length||!(L&&typeof L.query==="function")){cb(out);return}
  L.query().then(function(r){
    var held={};((r&&r.held)||[]).forEach(function(x){if(x&&typeof x.name==="string"&&x.name.indexOf(SLOT_LOCK)===0)held[x.name.slice(SLOT_LOCK.length)]=1});
    out.forEach(function(o){o.abierto=!!held[o.n]});
    cb(out);
  },function(){cb(out)});
}
/* ¿está libre la casilla n? cb(true|false|null). Si está libre, cb corre mientras la tiene esta pestaña y después la suelta (no se queda con ella) */
function slotLibre(n,cb){
  var done=false;function fin(v){if(!done){done=true;cb(v)}}
  try{
    navigator.locks.request(SLOT_LOCK+n,{ifAvailable:true},function(lock){fin(!!lock)}).catch(function(){fin(null)});
  }catch(_){fin(null)}
}
/* esta pestaña pasa a otro plano guardado: se recarga con esa casilla (el plano de ahora queda guardado donde estaba) */
function slotIr(n){
  if(!(n>=1&&n<=SLOT_MAX)||n===SLOT)return;
  slotLibre(n,function(libre){
    if(libre!==true){toast("Ese plano ya está abierto en otra pestaña.");return}
    saveLocal();
    try{sessionStorage.setItem(SLOT_SS,String(n))}catch(_){}
    location.reload();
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
    cb(true);
  });
}
/* en «Guardar y abrir › Abrir»: los otros planos de este aparato, para pasar a uno o borrarlo */
function slotLista(box){
  if(!(navigator.locks&&typeof navigator.locks.request==="function"))return;
  slotOtros(function(l){
    box.textContent="";
    if(!l.length)return;
    box.appendChild(h("div",{class:"sec",text:"Otros planos de este aparato"}));
    l.forEach(function(o){
      var acts=h("div",{class:"acts l"}),
          c=h("div",{class:"vi"},[h("b",{text:"Plano "+o.n+(o.ob?" · "+o.ob:"")}),h("small",{text:o.abierto?"Abierto en otra pestaña":"Guardado"+(o.at?" "+vWhen(o.at):"")}),acts]);
      if(!o.abierto){
        acts.appendChild(mkBtn("Abrir aquí","on",function(){slotIr(o.n)}));
        if(o.n>1){
          var armed=false,t=0,bd=mkBtn("Borrar","red",function(){
            if(!armed){armed=true;bd.textContent="Toca otra vez para borrar";t=setTimeout(function(){armed=false;bd.textContent="Borrar"},3200);return}
            clearTimeout(t);
            slotBorrar(o.n,function(ok){if(ok){slotLista(box);arMsg("Plano "+o.n+" borrado.")}else arMsg("Ese plano se abrió en otra pestaña: no se borró.",true)});
          });
          acts.appendChild(bd);
        }
      }
      box.appendChild(c);
    });
    box.appendChild(h("p",{class:"fine",text:"Cada pestaña del navegador trabaja su propio plano. «Abrir aquí» pasa esta pestaña a ese plano; el de ahora queda guardado como otro plano de la lista."}));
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
    }catch(_){}
  });
}
