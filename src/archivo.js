/* ================= GUARDAR Y ABRIR: una sola ventana =================
   Antes esto estaba repartido en «Compartir», «Copia del plano», «Abrir plano de un archivo», «Versiones guardadas»,
   «Plano en blanco» y «Volver al plano de ejemplo», casi todo en el menú largo ⋯. Con la barra mínima es un solo botón
   (arriba a la derecha) y una sola ventana con dos pestañas:
   · Guardar: una versión con nombre, el archivo .json (o su texto), el PDF (vista previa e imprimir) y compartir.
   · Abrir: un archivo .json, una versión guardada, el texto de una copia, o empezar de nuevo (plano en blanco o de ejemplo).
   Usa lo que ya había (versiones, copia, vista previa, compartir): aquí solo se juntan. */
var AR={tab:"g",inp:null};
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
  box.appendChild(h("div",{class:"sec",text:"Un archivo (.json)"}));
  box.appendChild(h("p",{class:"fine",text:"Para pasarlo a otro teléfono, guardarlo en tus archivos o dárselo a la IA."}));
  box.appendChild(h("label",{class:"arlb"},["Nombre del proyecto (es la «Obra» del cajetín)",obra]));
  box.appendChild(prev);
  box.appendChild(h("div",{class:"acts l"},(DL||!dlAsked)?[mkBtn("Guardar archivo","on",arSaveFile),mkBtn("Copiar texto","",function(){arCopy(out)})]:[mkBtn("Copiar texto","on",function(){arCopy(out)})]));
  box.appendChild(out);
  box.appendChild(h("p",{class:"fine",id:"bkEstado",text:bkEstado()}));
  box.appendChild(h("div",{class:"sec",text:"PDF, imprimir y mandar"}));
  box.appendChild(h("p",{class:"fine",text:"Ves cada hoja como saldrá en el papel y de ahí guardas el PDF o lo imprimes. «Compartir» manda el PDF, la lista o una copia por WhatsApp, correo…"}));
  box.appendChild(h("div",{class:"acts l"},[mkBtn("Cotización…","",function(){openCotizar()}),mkBtn("Vista previa e imprimir…","",function(){openVista()}),mkBtn("Compartir…","",function(){openCompartir()})]));
}
function arPaintA(box){
  var d=$("dlg"),list=h("div",{class:"vlist"}),
      inp=h("textarea",{class:"sm",placeholder:"Pega aquí el texto de la copia","aria-label":"Pegar texto de la copia"});
  function tryLoad(text){
    var st=parsePlanText(text);
    if(!st){arMsg(FACIL.err||"Eso no parece una copia de este editor. Tiene que ser el archivo .json o el texto que sale de «Copiar texto».",true);return}
    d.hidden=true;replacePlan(st,"Plano abierto");bkHecha();
  }
  var fi=h("input",{type:"file",accept:".json,application/json,text/plain,.txt"});
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    if(f.size>8e6){arMsg("Ese archivo es muy grande para ser un plano.",true);return}
    var rd=new FileReader();
    rd.onload=function(){tryLoad(String(rd.result))};
    rd.onerror=function(){arMsg("No se pudo leer el archivo. Prueba pegando el texto.",true)};
    rd.readAsText(f);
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
  function draw(){
    list.textContent="";
    var named=vNamed().sort(function(a,b){return b.at-a.at}),au=vFind("auto");
    if(!named.length)list.appendChild(h("p",{class:"fine",text:"Todavía no hay versiones guardadas. Se guardan en la pestaña «Guardar»."}));
    named.forEach(function(it){list.appendChild(card(it))});
    if(au){list.appendChild(h("div",{class:"sec",text:"Respaldo automático"}));list.appendChild(card(au))}
  }
  vDlgOpen=true;vRedraw=draw;
  box.appendChild(h("div",{class:"sec",text:"Un archivo (.json)"}));
  box.appendChild(h("div",{class:"acts l"},[h("label",{class:"bt on filebtn"},["Elegir archivo",fi])]));
  var otros=h("div",{});box.appendChild(otros);slotLista(otros,{todos:true,ver:true});        // los planos de este aparato (una pestaña por plano), con el de ahora marcado
  box.appendChild(h("div",{class:"sec",text:"Versiones guardadas"}));
  box.appendChild(list);draw();
  var det=h("details",{class:"ardet"},[h("summary",{text:"Pegar el texto de una copia"}),inp,h("div",{class:"acts l"},[mkBtn("Abrir copia","",function(){tryLoad(inp.value)})])]);
  box.appendChild(det);
  box.appendChild(h("div",{class:"sec",text:"Empezar de nuevo"}));
  box.appendChild(h("div",{class:"acts l"},[
    arConfirm("Plano en blanco",function(){newBlankPlan()}),
    arConfirm("Plano de ejemplo",function(){replacePlan(planoEjemplo(),"Plano de ejemplo restaurado")})]));
  box.appendChild(h("p",{class:"fine",text:"Al abrir algo se reemplaza el plano de ahora, pero antes se guarda en «Respaldo automático». También puedes tocar Deshacer."}));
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
  /* cada pestaña del navegador trabaja con su plano: se dice cuál es este y qué otros hay guardados en el aparato */
  var pest=h("p",{class:"fine"});
  pest.hidden=SLOT<2;
  if(SLOT>1)pest.textContent=SLOT_SHARED?"Ojo: ya hay "+SLOT_MAX+" planos abiertos, así que este comparte el plano "+SLOT+" con otra pestaña.":"Este es el plano "+SLOT+": esta pestaña trabaja aparte de las demás. Los otros planos de este aparato están en «Abrir».";
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Guardar y abrir"}),
    h("p",{class:"fine",text:"Tu plano ya se guarda solo, en este aparato"+(dbReady?" y en la nube":"")+". Aquí sacas una copia, guardas una versión, abres otra o lo mandas."}),
    pest,
    seg,body,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  paint();
  d.hidden=false;
}
