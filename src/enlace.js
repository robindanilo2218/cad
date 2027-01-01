/* ================= MANDAR POR WHATSAPP: el plano en .zip o dentro de un enlace ================= */
/* Un .json a veces no se puede abrir en el teléfono (no sabe con qué). El .zip sí lo reconoce, y el enlace ni siquiera es un
   archivo: al tocarlo se abre la app con el plano adentro. Va después del «#», así que no sube a ningún servidor. */
var ENL_BASE="https://plano.crgm.systems/",ENL_MAX=60000;   // un mensaje de WhatsApp admite unas 65 000 letras
var ENL_ACCEPT=".json,.zip,.cadx,.txt,application/json,application/zip,application/x-zip-compressed,application/octet-stream,text/plain";
function enlPuede(){return typeof CompressionStream==="function"&&typeof DecompressionStream==="function"&&typeof Response==="function"}
function enlPasa(bytes,paso){return new Response(new Blob([bytes]).stream().pipeThrough(paso)).arrayBuffer().then(function(b){return new Uint8Array(b)})}
function enlAprieta(u8){return enlPasa(u8,new CompressionStream("deflate-raw"))}
function enlSuelta(u8,fmt){return enlPasa(u8,new DecompressionStream(fmt||"deflate-raw"))}
function enlTextoDe(u8){return new TextDecoder("utf-8").decode(u8)}
function enlError(t){return{es:t}}

/* ---------- .zip ---------- */
/* el plano (el mismo JSON de «Guardar archivo») dentro de un .zip; donde no se puede comprimir, va sin comprimir */
function enlZip(){
  var data=utf8(planEnvelope()),nm=copiaNombre("json");
  var p=enlPuede()?enlAprieta(data):Promise.resolve(null);
  return p.then(function(c){return makeZip([{name:nm,data:data,comp:c&&c.length<data.length?c:null}])});
}
/* saca el plano de un .zip: el primer .json (o el primer archivo) según el índice del final */
function enlDeZip(u){
  function u16(i){return u[i]|u[i+1]<<8}
  function u32(i){return(u[i]|u[i+1]<<8|u[i+2]<<16)+u[i+3]*16777216}
  var i,fin=-1,n,at,k,elegido=null;
  for(i=u.length-22;i>=0&&i>u.length-66000;i--)if(u[i]===80&&u[i+1]===75&&u[i+2]===5&&u[i+3]===6){fin=i;break}
  if(fin<0)return Promise.reject(enlError("El .zip llegó incompleto: pide que te lo manden otra vez."));
  n=u16(fin+10);at=u32(fin+16);
  for(k=0;k<n&&at+46<=u.length;k++){
    var ln=u16(at+28),nombre=enlTextoDe(u.subarray(at+46,at+46+ln)),e={m:u16(at+10),tam:u32(at+20),real:u32(at+24),loc:u32(at+42),n:nombre};
    at+=46+ln+u16(at+30)+u16(at+32);
    if(/\/$/.test(nombre)||/^__MACOSX\//.test(nombre))continue;
    if(/\.(json|txt|cadx)$/i.test(nombre)){elegido=e;break}
    if(!elegido)elegido=e;
  }
  if(!elegido)return Promise.reject(enlError("Ese .zip está vacío."));
  if(elegido.real>8e6)return Promise.reject(enlError("Ese archivo es muy grande para ser un plano."));
  var ini=elegido.loc+30+u16(elegido.loc+26)+u16(elegido.loc+28),cuerpo=u.subarray(ini,ini+elegido.tam);
  if(elegido.m===0)return Promise.resolve(cuerpo);
  if(elegido.m!==8)return Promise.reject(enlError("Ese .zip usa una compresión que no se puede abrir aquí."));
  if(!enlPuede())return Promise.reject(enlError("Este navegador es muy viejo para abrir el .zip: descomprímelo y abre el .json."));
  return enlSuelta(cuerpo);
}
/* lee un archivo elegido (.json, .txt, .zip, .cadx o .gz) y entrega su texto */
function leerPlanArchivo(f,ok,mal){
  if(f.size>8e6){mal("Ese archivo es muy grande para ser un plano.");return}
  var rd=new FileReader();
  rd.onload=function(){
    var u=new Uint8Array(rd.result),p;
    try{
      if(u[0]===80&&u[1]===75)p=enlDeZip(u);
      else if(u[0]===31&&u[1]===139&&enlPuede())p=enlSuelta(u,"gzip");
      else p=Promise.resolve(u);
    }catch(e){p=Promise.reject(e)}
    p.then(function(b){ok(enlTextoDe(b))},function(e){mal(e&&e.es?e.es:"No se pudo abrir ese archivo: pide que te lo manden otra vez.")});
  };
  rd.onerror=function(){mal("No se pudo leer el archivo. Prueba pegando el texto.")};
  rd.readAsArrayBuffer(f);
}

/* ---------- enlace ---------- */
function enlB64(u8){
  var s="",i;for(i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function enlDeB64(t){
  var s=atob(t.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((t.length+3)%4)),u=new Uint8Array(s.length),i;
  for(i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  return u;
}
/* el enlace con el plano adentro. Si con los precios queda muy largo, va sin ellos; si aun así no cabe en un mensaje, se dice */
function enlArma(){
  if(!enlPuede())return Promise.reject(enlError("Este navegador no puede armar el enlace. Usa «Copia del plano»."));
  function con(precios){
    return enlAprieta(utf8(JSON.stringify({tipo:"plano-electrico",version:1,precios:precios,plano:S})))
      .then(function(c){return ENL_BASE+"#p="+enlB64(c)+"&fin=1"});
  }
  return con(prExport()).then(function(l){return l.length<=ENL_MAX?l:con(null)}).then(function(l){
    if(l.length>ENL_MAX)throw enlError("Este plano es muy grande para un enlace: mándalo como archivo .zip.");
    return l;
  });
}
/* ¿el texto es (o trae) un enlace del plano? Entonces entrega el JSON de adentro; si no, null */
function enlLee(texto){
  var s=String(texto||"");
  if(/^\s*\{/.test(s)||s.indexOf("#p=")<0)return null;
  var m=s.replace(/\s+/g,"").match(/#p=([A-Za-z0-9_-]+)(&fin=1)?/);
  if(!m)return null;
  var mal=enlError("El enlace llegó incompleto. En WhatsApp toca «Leer más» y vuelve a tocarlo, o pide que te lo manden otra vez.");
  if(!m[2])return Promise.reject(mal);
  if(!enlPuede())return Promise.reject(enlError("Este navegador es muy viejo para abrir el enlace."));
  var p;try{p=enlSuelta(enlDeB64(m[1]))}catch(e){return Promise.reject(mal)}
  return p.then(enlTextoDe,function(){throw mal});
}
/* lo que se pega en los cuadros de «Abrir»: texto del plano o enlace */
function enlPegado(texto,ok,mal){
  var p=enlLee(texto);
  if(!p)ok(texto);else p.then(ok,function(e){mal(e&&e.es?e.es:"No se pudo abrir el enlace.")});
}
/* ¿ese plano ya está guardado tal cual? (tocar el mismo enlace otra vez no hace copias) */
function enlDonde(st){
  var j=JSON.stringify(st),k;
  try{if(JSON.stringify(S)===j)return SLOT;for(k=1;k<=SLOT_MAX;k++)if(k!==SLOT&&localStorage.getItem(slotKeyOf(k))===j)return k}catch(_){}
  return 0;
}
/* si se llegó tocando un enlace: abrir su plano aparte y limpiar la dirección para que no se abra dos veces */
function enlAlAbrir(){
  var hs=location.hash||"";
  if(hs.indexOf("#p=")!==0)return;
  var p=enlLee(hs);
  try{history.replaceState(history.state,"",location.pathname+location.search)}catch(_){}
  if(!p)return;
  p.then(function(txt){
    var st=parsePlanText(txt);
    if(!st){toast(FACIL.err||"El enlace no trae un plano de este editor.");return}
    var ya=enlDonde(st);
    if(ya===SLOT)toast("Ese plano ya está abierto.");
    else if(ya)slotIr(ya);
    else abrirAparte(st,"archivo");
  },function(e){toast(e&&e.es?e.es:"No se pudo abrir el enlace.")});
}
