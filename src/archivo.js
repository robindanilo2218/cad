/* ================= GUARDAR Y ABRIR: una sola ventana =================
   Antes esto estaba repartido en «Compartir», «Copia del plano», «Abrir plano de un archivo», «Versiones guardadas»,
   «Plano en blanco» y «Volver al plano de ejemplo», casi todo en el menú largo ⋯. Con la barra mínima es un solo botón
   (arriba a la derecha) y una sola ventana con dos pestañas:
   · Guardar: una versión con nombre, el archivo .json (o su texto), el PDF (vista previa e imprimir) y compartir.
   · Abrir (también es «Mis planos»): cada cosa en su apartado, para no confundir lo abierto con lo que se puede abrir:
     lo abierto ahora · uno nuevo desde cero · los guardados en este navegador · un archivo .json · las versiones.
     Un plano nuevo o de archivo no pisa el abierto (ver abrirAparte en pestanas.js); abrir una versión sí lo reemplaza.
   Usa lo que ya había (versiones, copia, vista previa, compartir): aquí solo se juntan. */
var AR={tab:"g",inp:null,mirar:false};
/* el nombre del proyecto es el «Obra» del cajetín: el mismo dato en los dos lados. Se guarda al terminar de escribir (o al guardar el archivo) */
function arObra(v){
  v=String(v==null?"":v).replace(/\s+/g," ").trim().slice(0,60);
  if(v===((S.cj&&S.cj.ob)||""))return;
  if(!S.cj)S.cj={};
  S.cj.ob=v;
  var l=cjClean(S.cj);if(l)S.cj=l;else delete S.cj;
  commit();
}
function arMsg(t,bad){var m=$("arMsg");if(!m)return;m.textContent=t||"";m.className="msg"+(bad?" bad":"")}
/* copia del plano como texto (portapapeles; si no deja, se muestra para copiarlo a mano) */
function arCopy(box){
  if(AR.inp)arObra(AR.inp.value);
  var txt=planEnvelope(),ok1="Texto copiado. Pégalo en una nota o mándatelo por mensaje.";
  function fb(){
    box.value=txt;box.hidden=false;box.focus();box.select();
    try{box.setSelectionRange(0,box.value.length)}catch(_){}
    var ok=false;try{ok=document.execCommand("copy")}catch(_){}
    arMsg(ok?ok1:"Mantén presionado el texto de abajo y elige Copiar.",!ok);if(ok)bkHecha();
  }
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){arMsg(ok1);bkHecha()},fb);
  else fb();
}
function arSaveFile(){
  if(!DL){arMsg("Aquí no se pueden guardar archivos. Usa «Copiar texto».",true);return}
  if(AR.inp)arObra(AR.inp.value);
  DL.save({filename:copiaNombre("json"),data:planEnvelope()}).then(function(){arMsg("Copia guardada.");bkHecha()},function(err){
    var c=err&&err.code;if(c==="declined")return;
    arMsg(c==="host_unavailable"||c==="unavailable"?"Tu app no deja guardar archivos. Usa «Copiar texto» y pégalo en una nota.":"No se pudo guardar el archivo. Usa «Copiar texto».",true);
  });
}
function arSaveZip(){
  if(!DL){arMsg("Aquí no se pueden guardar archivos. Usa «Copiar texto».",true);return}
  if(AR.inp)arObra(AR.inp.value);
  enlZip().then(function(z){return DL.save({filename:copiaNombre("zip"),data:z})}).then(function(){arMsg("Copia guardada en .zip.");bkHecha()},function(err){
    var c=err&&err.code;if(c==="declined")return;
    arMsg("No se pudo guardar el .zip. Usa «Guardar archivo».",true);
  });
}
/* un botón que pide un segundo toque antes de reemplazar el plano */
function arConfirm(txt,fn){
  var on=false,t=0,b=mkBtn(txt,"",function(){
    if(!on){on=true;b.textContent="Toca otra vez para confirmar";b.style.color="#b3141f";t=setTimeout(function(){on=false;b.textContent=txt;b.style.color=""},3500);return}
    clearTimeout(t);$("dlg").hidden=true;fn();
  });
  return b;
}
function arPaintG(box){
  var inp=h("input",{type:"text",maxlength:"40",placeholder:"Nombre (ej. con cambios)","aria-label":"Nombre de la versión",class:"vname"}),
      bSave=mkBtn("Guardar","on",doSave),out=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Texto de la copia"});
  out.hidden=true;
  function sameName(){
    var low=inp.value.replace(/\s+/g," ").trim().toLowerCase();
    return!!low&&vNamed().some(function(it){return it.name.toLowerCase()===low});
  }
  function syncBtn(){bSave.textContent=sameName()?"Reemplazar":"Guardar"}
  function doSave(){
    var r=vSaveNamed(inp.value);
    if(!r.ok){arMsg(r.msg,true);return}
    inp.value="";syncBtn();
    arMsg((r.replaced?"Versión reemplazada":"Versión guardada")+". La abres en la pestaña «Abrir».");
  }
  inp.addEventListener("input",syncBtn);
  inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doSave()}});
  var obra=h("input",{type:"text",maxlength:"60",placeholder:"Por ejemplo: Casa Pérez","aria-label":"Nombre del proyecto",class:"arobra",autocomplete:"off"}),
      prev=h("p",{class:"fine arnm"});
  obra.value=(S.cj&&S.cj.ob)||"";AR.inp=obra;
  function nm(){
    prev.textContent="";
    prev.appendChild(document.createTextNode("Se guarda como: "));
    prev.appendChild(document.createElement("br"));
    prev.appendChild(h("b",{class:"arfn",text:copiaNombre("json",obra.value)}));
  }
  obra.addEventListener("input",nm);
  obra.addEventListener("change",function(){arObra(obra.value);nm()});
  obra.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();obra.blur()}});
  nm();
  box.appendChild(h("div",{class:"sec",text:"Una versión con nombre"}));
  box.appendChild(h("p",{class:"fine",text:"Guarda el plano tal como está (por ejemplo «original» y «con cambios») para volver a abrirlo cuando quieras. Se guarda en este aparato"+(dbReady?" y en la nube":"")+"."}));
  box.appendChild(h("div",{class:"vrow"},[inp,bSave]));
  box.appendChild(h("div",{class:"sec",text:"Un archivo (.json o .zip)"}));
  box.appendChild(h("p",{class:"fine",text:"Para pasarlo a otro teléfono, guardarlo en tus archivos o dárselo a la IA."}));
  box.appendChild(h("label",{class:"arlb"},["Nombre del proyecto (es la «Obra» del cajetín)",obra]));
  box.appendChild(prev);
  box.appendChild(h("div",{class:"acts l"},(DL||!dlAsked)?[mkBtn("Guardar archivo","on",arSaveFile),mkBtn("Guardar .zip","",arSaveZip),mkBtn("Copiar texto","",function(){arCopy(out)})]:[mkBtn("Copiar texto","on",function(){arCopy(out)})]));
  box.appendChild(out);
  box.appendChild(h("p",{class:"fine",id:"bkEstado",text:bkEstado()}));
  box.appendChild(h("div",{class:"sec",text:"PDF, imprimir y mandar"}));
  box.appendChild(h("p",{class:"fine",text:"Ves cada hoja como saldrá en el papel y de ahí guardas el PDF o lo imprimes. «Compartir» manda el PDF, el enlace del plano, la lista o una copia por WhatsApp, correo…"}));
  box.appendChild(h("div",{class:"acts l"},[mkBtn("Cotización…","",function(){openCotizar()}),mkBtn("Plan de obra…","",function(){openPlanObra()}),mkBtn("Vista previa e imprimir…","",function(){openVista()}),mkBtn("Compartir…","",function(){openCompartir()})]));
}
/* el plano abierto: la única tarjeta en verde. Su nombre se cambia aquí mismo (es la «Obra» del cajetín) */
function arAhora(){
  var r=slotResumen(S),det=[r.pg===1?"1 pared":r.pg+" paredes",r.sy===1?"1 símbolo":r.sy+" símbolos"];
  if(r.hj>1)det.push(r.hj+" hojas");
  var pm=h("p",{class:"msg mm"}),pie=h("div",{class:"arft"},[h("small",{text:det.join(" · ")})]),
      nom=h("input",{type:"text",maxlength:"60",class:"arobra",placeholder:"Ponle nombre (ej. Casa Pérez)","aria-label":"Nombre del plano abierto",autocomplete:"off"}),
      c=h("div",{class:"vi este","data-n":String(SLOT)},[h("div",{class:"arhd"},[h("span",{class:"vg ab",text:"● Abierto aquí"}),h("b",{text:"Plano "+SLOT})]),nom,pie,pm]);
  function say(t,bad){pm.textContent=t||"";pm.className="msg mm"+(bad?" bad":"")}
  nom.value=(S.cj&&S.cj.ob)||"";
  nom.addEventListener("change",function(){arObra(nom.value)});
  nom.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();nom.blur()}});
  pie.appendChild(mkBtn("Copia (.json)","",function(){
    arObra(nom.value);
    if(DL)saveFile(copiaNombre("json"),planEnvelope(),say,"Copia guardada.").then(function(ok){if(ok)bkHecha()});
    else slotCopiaTexto(planEnvelope(),copiaNombre("json"),c);
  }));
  return c;
}
function arPaintA(box){
  var d=$("dlg"),list=h("div",{class:"vlist"}),hayLocks=!!(navigator.locks&&typeof navigator.locks.request==="function"),
      inp=h("textarea",{class:"sm",placeholder:"Pega aquí el enlace o el texto de la copia","aria-label":"Pegar texto de la copia"});
  function tryLoad(text){
    var st=parsePlanText(text);
    if(!st){arMsg(FACIL.err||"Eso no parece una copia de este editor. Tiene que ser el archivo .json o el texto que sale de «Copiar texto».",true);return}
    d.hidden=true;abrirAparte(st,"archivo");
  }
  var fi=h("input",{type:"file",accept:ENL_ACCEPT});
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    leerPlanArchivo(f,tryLoad,function(t){arMsg(t,true)});
  });
  function card(it){
    var acts=h("div",{class:"acts l"}),c=h("div",{class:"vi"},[h("b",{text:it.name}),h("small",{text:vWhen(it.at)+(it.n?" · "+it.n+" salidas":"")}),acts]);
    acts.appendChild(mkBtn("Abrir","on",function(){
      if(vOpen(it.id))d.hidden=true;else arMsg("Esa versión está dañada y no se pudo abrir.",true);
    }));
    if(!it.auto){
      var armed=false,t=0,bd=mkBtn("Borrar","red",function(){
        if(!armed){armed=true;bd.textContent="Toca otra vez para borrar";t=setTimeout(function(){armed=false;bd.textContent="Borrar"},3200);return}
        clearTimeout(t);vRemove(it.id);draw();arMsg("Versión borrada.");
      });
      acts.appendChild(bd);
    }
    return c;
  }
  var vsum=h("summary",{}),vers=h("details",{class:"ardet arver"},[vsum,
        h("p",{class:"fine",text:"Para volver atrás. Abrir una versión sí reemplaza el plano abierto: antes queda en «Respaldo automático» y puedes tocar Deshacer."}),list]);
  function draw(){
    list.textContent="";
    var named=vNamed().sort(function(a,b){return b.at-a.at}),au=vFind("auto");
    vsum.textContent="Versiones guardadas"+(named.length?" ("+named.length+")":"");
    if(!named.length)list.appendChild(h("p",{class:"fine",text:"Todavía no hay versiones con nombre. Se guardan en la pestaña «Guardar»."}));
    named.forEach(function(it){list.appendChild(card(it))});
    if(au){list.appendChild(h("div",{class:"sec",text:"Respaldo automático"}));list.appendChild(card(au))}
  }
  vDlgOpen=true;vRedraw=draw;
  /* 1. lo que está abierto */
  box.appendChild(h("div",{class:"sec",text:"Abierto ahora"}));
  box.appendChild(arAhora());
  /* 2. uno nuevo */
  box.appendChild(h("div",{class:"sec",text:"Nuevo desde cero"}));
  box.appendChild(h("div",{class:"acts l"},[
    mkBtn("+ Plano en blanco","on",function(){d.hidden=true;planoNuevo()}),
    mkBtn("Con el ejemplo","",function(){d.hidden=true;abrirAparte(planoEjemplo(),"ejemplo")},"Abrir el plano de ejemplo")
  ]));
  box.appendChild(h("p",{class:"fine",text:hayLocks?"Se abre aparte: el que tienes abierto queda guardado tal como está.":"Reemplaza el plano de ahora (antes queda en «Respaldo automático»)."}));
  /* 3. los guardados en este navegador */
  var otros=h("div",{id:"planosList"});box.appendChild(otros);slotLista(otros,{ver:true,siempre:true,primero:AR.mirar});AR.mirar=false;
  /* 4. desde un archivo */
  box.appendChild(h("div",{class:"sec",text:"Desde un archivo (.json o .zip)"}));
  box.appendChild(h("div",{class:"acts l"},[h("label",{class:"bt on filebtn"},["Elegir archivo",fi])]));
  box.appendChild(h("details",{class:"ardet"},[h("summary",{text:"Pegar un enlace o el texto de una copia"}),inp,h("div",{class:"acts l"},[mkBtn("Abrir copia","",function(){enlPegado(inp.value,tryLoad,function(t){arMsg(t,true)})})])]));
  /* 5. volver atrás */
  box.appendChild(vers);draw();
  vers.open=vNamed().length>0;
}
function openArchivo(tab){
  if(tab==="g"||tab==="a")AR.tab=tab;
  var d=$("dlg");d.textContent="";
  var body=h("div",{}),seg=h("div",{class:"seg arseg",role:"tablist","aria-label":"Guardar o abrir"}),bts={};
  [["g","Guardar"],["a","Abrir"]].forEach(function(t){
    var b=h("button",{type:"button",role:"tab","data-t":t[0],text:t[1]});
    b.addEventListener("click",function(){if(AR.tab!==t[0]){AR.tab=t[0];paint()}});
    seg.appendChild(b);bts[t[0]]=b;
  });
  function paint(){
    body.textContent="";
    Object.keys(bts).forEach(function(k){var on=AR.tab===k;bts[k].className=on?"on":"";bts[k].setAttribute("aria-selected",on?"true":"false")});
    if(AR.tab==="g")arPaintG(body);else arPaintA(body);
    body.appendChild(h("p",{class:"msg",id:"arMsg"}));
  }
  var pest=h("p",{class:"fine"});
  pest.hidden=!SLOT_SHARED;
  if(SLOT_SHARED)pest.textContent="Ojo: ya hay "+SLOT_MAX+" planos abiertos, así que este comparte el plano "+SLOT+" con otra pestaña.";
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Guardar y abrir"}),
    h("p",{class:"fine",text:"Tu plano ya se guarda solo, en este aparato"+(dbReady&&SLOT===1?" y en la nube":"")+"."}),
    pest,
    seg,body,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  paint();
  d.hidden=false;
}
