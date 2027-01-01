/* ================= COMPARTIR: manda el PDF, la lista o la copia del plano con el menú del teléfono ================= */
/* El menú del teléfono (navigator.share) solo se abre desde un toque. Por eso el PDF se arma antes, al abrir el cuadro,
   y el botón «Compartir» queda listo cuando termina: así el toque llama directo a share(), sin esperar nada. */
var CP={sig:"",blob:null,p:null,runs:0,tok:0,on:null,n:0};   // el último PDF armado: se reutiliza mientras el plano no cambie

function cpHash(s){var a=5381,i;for(i=0;i<s.length;i++)a=((a*33)^s.charCodeAt(i))>>>0;return a+":"+s.length}
function cpSig(){return cpHash(JSON.stringify(S)+"|"+JSON.stringify(PR))}
/* nombre de archivo: solo letras, números, espacio y . _ - */
function cpSafe(s){return String(s||"").replace(/[^A-Za-z0-9À-ɏ ._-]+/g," ").replace(/\s+/g," ").replace(/^[ .]+|[ .]+$/g,"").slice(0,40)}
function cpName(base,ext){var o=S.cj&&S.cj.ob?cpSafe(S.cj.ob):"";return base+(o?" - "+o:"")+"."+ext}
function cpFiles(files){
  /* ¿este navegador deja mandar estos archivos con el menú de compartir? (sin canShare no se puede saber: se dice que no) */
  try{return typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&!!navigator.canShare({files:files})}catch(_){return false}
}
function cpFree(){
  /* espera a que no haya otro PDF armándose (la hoja se dibuja en un solo lienzo a la vez) */
  return new Promise(function(res){
    (function t(){if(!exporting)res();else setTimeout(t,250)})();
  });
}
/* arma el PDF (o devuelve el de la última vez si el plano no cambió) */
function cpPdf(onProg){
  var sig=cpSig();
  if(CP.blob&&CP.sig===sig)return Promise.resolve(CP.blob);
  if(CP.p&&CP.sig===sig){CP.on=onProg;return CP.p}
  var tok=++CP.tok;
  CP.sig=sig;CP.blob=null;CP.on=onProg;
  CP.p=cpFree().then(function(){
    if(CP.tok!==tok)throw{code:"cancel"};
    exporting=true;CP.runs++;
    return pdfBlob(function(i,n){if(CP.tok===tok){CP.n=n;if(CP.on)CP.on(i,n)}},function(){return CP.tok!==tok}).then(function(b){
      exporting=false;
      if(CP.tok===tok)CP.blob=b;
      return b;
    },function(err){exporting=false;throw err});
  });
  CP.p.then(null,function(){if(CP.tok===tok){CP.p=null;CP.sig=""}});
  return CP.p;
}
/* al cerrar el cuadro: si el PDF seguía en camino, se corta en la próxima hoja */
function cpCancel(){CP.tok++;if(!CP.blob){CP.p=null;CP.sig=""}}

/* ---------- la lista de materiales como texto (para pegar en WhatsApp: *negrita* y _cursiva_) ---------- */
function listaTexto(){
  var B=computeBOM(),showPr=!!PR.pdf&&prHay(),c=S.cj||{},L=[];
  L.push("*Lista de materiales"+(c.vc&&c.ob?" · "+c.ob:"")+"*");
  if(c.vc){
    var l2=[c.ub,c.dr?"dibujó "+c.dr:"",c.fe,c.rv?"rev. "+c.rv:""].filter(Boolean).join(" · ");
    if(l2)L.push(l2);
  }
  if(c.va)L.push("ESTIMACIÓN · verificar cantidades en obra");
  L.push("");
  function fila(r,ex,s){
    var t="• "+r.q+" · "+r.d+(r.r?" ("+r.r+")":"");
    if(r.a)t+="\n   altura "+r.a;
    if(showPr){var f=prFilaDe(r,ex,s);if(f&&prMejor(f))t+="\n   "+prLineaFila(f)}
    L.push(t);
  }
  B.sections.forEach(function(sec){
    L.push("*"+sec.title+"*");
    sec.rows.forEach(function(r){fila(r,false)});
    if(sec.sub)L.push("_"+sec.sub+"_");
    L.push("");
  });
  if(!B.sections.length){L.push("Todavía no hay símbolos en el plano.");L.push("")}
  L.push("*D · Otros materiales*");
  if(!S.extras.length)L.push("(ninguno)");
  S.extras.forEach(function(e){fila({k:e.id,q:String(e.qty),d:e.name,r:""},true,"D")});
  L.push("");
  var notes=B.pre.concat(S.listNotes.split("\n").map(function(l){return l.trim()}).filter(Boolean),B.post);
  if(notes.length){L.push("*Para confirmar*");notes.forEach(function(n){L.push("- "+n)});L.push("")}
  L.push("*"+B.total+"*");
  if(showPr){
    var PT=prTotales(B);
    if(PT.n){L.push("");prResumen(PT).forEach(function(l){L.push(l.t==="tot"?"*"+l.s+"*":l.s)})}
  }
  return L.join("\n");
}

/* la copia del plano como archivo: .json si el menú lo acepta, si no .txt (es el mismo texto y se abre igual).
   Chrome (y los que usan su motor) solo deja compartir algunos tipos: .json no, aunque canShare diga que sí → ahí va .txt */
function cpSoloTxt(){return/Chrome\/|SamsungBrowser/.test(navigator.userAgent||"")}
function cpCopiaFile(){
  var txt=planEnvelope(),nm=copiaNombre("json"),out=null,tipos=[["application/json",nm],["text/plain",nm.replace(/\.json$/,".txt")]];
  if(cpSoloTxt())tipos.reverse();
  tipos.forEach(function(c){
    if(out)return;
    try{var f=new File([txt],c[1],{type:c[0]});if(cpFiles([f]))out=f}catch(_){}
  });
  return out;
}

function openCompartir(){
  var d=$("dlg");d.textContent="";
  var opt="pdf",ps={k:"wait",i:0,n:0,blob:null,file:null},txt="",copia=null,enl={k:"wait",url:"",t:""},say="",bad=false,mytok=0;
  var body=h("div",{});
  var texto=null;   // el cuadro con el texto de la lista (se crea al pintar)
  function setMsg(t,b){say=t;bad=!!b;paint()}
  function clearMsg(){say="";bad=false;var m=$("cpMsg");if(m){m.textContent="";m.className="msg"}}   // sin repintar: el toque sigue en curso
  function kb(n){return n>=1048576?(Math.round(n/104857.6)/10)+" MB":Math.max(1,Math.round(n/1024))+" KB"}

  /* ----- lo que cada opción necesita ----- */
  function startPdf(){
    ps={k:"work",i:0,n:0,blob:null,file:null};
    var me=++mytok;
    paint();
    cpPdf(function(i,n){if(me===mytok&&opt==="pdf"){ps.i=i;ps.n=n;paint()}}).then(function(b){
      if(me!==mytok)return;
      var f=null;
      try{f=new File([b],cpName("Plano electrico y lista","pdf"),{type:"application/pdf"})}catch(_){}
      ps={k:"ready",i:CP.n,n:CP.n,blob:b,file:f};paint();
    },function(err){
      if(me!==mytok||(err&&err.code==="cancel"))return;
      ps={k:"err",i:0,n:0,blob:null,file:null};paint();
    });
  }
  function choose(o){
    opt=o;say="";bad=false;
    if(o==="pdf")startPdf();
    else{
      mytok++;                       // si había un PDF en camino, esta pantalla ya no lo espera
      if(o==="lista")txt=listaTexto();
      else if(o==="copia")copia=cpCopiaFile();
      else{startEnlace();return}
      paint();
    }
  }

  /* el enlace también se arma antes: así el toque en «Compartir» va directo */
  function startEnlace(){
    var me=mytok;enl={k:"work",url:"",t:""};paint();
    enlArma().then(function(u){if(me===mytok&&opt==="enlace"){enl={k:"ready",url:u,t:""};paint()}},
      function(e){if(me===mytok&&opt==="enlace"){enl={k:"err",url:"",t:e&&e.es?e.es:"No se pudo armar el enlace."};paint()}});
  }

  /* ----- acciones (el toque llama directo a share) ----- */
  function afterShare(p,hecho){
    Promise.resolve(p).then(function(){setMsg("Listo.");if(hecho)hecho()},function(err){
      if(err&&err.name==="AbortError")return;     // cerró el menú sin mandar
      setMsg("No se pudo abrir el menú de compartir. "+(opt==="lista"?"Usa «Copiar texto» o «WhatsApp».":opt==="enlace"?"Usa «Copiar enlace».":(DL?"Usa «Guardar archivo».":"Pídele el archivo a Claude.")),true);
    });
  }
  function shareNow(f,title,hecho){
    clearMsg();
    var p;try{p=navigator.share({files:[f],title:title})}catch(err){p=Promise.reject(err)}
    afterShare(p,hecho);
  }
  function saveFile(name,data,okMsg,hecho){
    clearMsg();
    if(!DL){setMsg("Aquí no se pueden guardar archivos.",true);return}
    DL.save({filename:name,data:data}).then(function(){setMsg(okMsg);if(hecho)hecho()},function(err){
      var c=err&&err.code;if(c==="declined")return;
      setMsg(c==="host_unavailable"||c==="unavailable"||c==="not_granted"?"Tu app no deja guardar archivos.":"No se pudo guardar el archivo.",true);
    });
  }
  function copyText(){
    clearMsg();
    var val=opt==="enlace"?enl.url:txt,hecho=opt==="enlace"?"Enlace copiado. Pégalo en WhatsApp.":"Texto copiado. Pégalo en un mensaje.";
    function fb(){
      if(texto){texto.focus();texto.select();try{texto.setSelectionRange(0,texto.value.length)}catch(_){}}
      var ok=false;try{ok=document.execCommand("copy")}catch(_){}
      setMsg(ok?hecho:"Mantén presionado el texto de arriba y elige Copiar.",!ok);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(val).then(function(){setMsg(hecho)},fb);
    else fb();
  }

  /* ----- pintar ----- */
  function paint(){
    body.textContent="";
    var tipos=[
      ["pdf","PDF del plano y la lista","Las hojas del plano y la lista de materiales, listas para imprimir."],
      ["lista","Lista de materiales (texto)","Para pegar en un mensaje: cantidades, tubo, cable y tablero."],
      ["enlace","Enlace del plano (sin archivo)","Va como un mensaje: al tocarlo se abre tu plano. Lo más fácil por WhatsApp."],
      ["copia","Copia del plano","Todo tu plano en un archivo (.zip o .json), para abrirlo en otro teléfono. Para la IA usa «Machote con IA»."]];
    var grp=h("div",{role:"radiogroup","aria-label":"Qué quieres mandar"});
    tipos.forEach(function(t){
      var b=h("button",{type:"button",class:"cpo",role:"radio","aria-checked":opt===t[0]?"true":"false","data-o":t[0]},[h("b",{text:t[1]}),h("small",{text:t[2]})]);
      b.addEventListener("click",function(){if(opt!==t[0])choose(t[0])});
      grp.appendChild(b);
    });
    body.appendChild(grp);

    /* los precios (los mismos que se ponen en el PDF de la lista) */
    if((opt==="pdf"||opt==="lista")&&prCuenta()>0){
      var ck=h("input",{type:"checkbox","aria-label":"Con precios de referencia"});ck.checked=!!PR.pdf;
      ck.addEventListener("change",function(){PR.pdf=ck.checked?1:0;prSave();if(opt==="pdf")startPdf();else{txt=listaTexto();paint()}});
      body.appendChild(h("label",{class:"cpck"},[ck,h("span",{text:"Con precios de referencia"})]));
    }

    var acts=h("div",{class:"acts l cpa"});
    var st=null;
    if(opt==="pdf"){
      if(ps.k==="work"||ps.k==="wait")st="Preparando el PDF…"+(ps.n?" hoja "+ps.i+" de "+ps.n:"");
      else if(ps.k==="err")st="No se pudo hacer el PDF. Toca «Reintentar» o pídeselo a Claude.";
      else st="Listo para mandar · "+ps.n+(ps.n===1?" hoja":" hojas")+" · "+kb(ps.blob.size);
      var can=ps.k==="ready"&&ps.file&&cpFiles([ps.file]);
      if(ps.k==="err")acts.appendChild(mkBtn("Reintentar","on",startPdf));
      else{
        var bs=mkBtn("Compartir","on",function(){if(can)shareNow(ps.file,ps.file.name)});
        bs.id="cpShare";bs.disabled=!can;acts.appendChild(bs);
        if(ps.k==="ready"&&DL){var bg=mkBtn("Guardar archivo","",function(){saveFile(cpName("Plano electrico y lista","pdf"),ps.blob,"PDF guardado.")});bg.id="cpSave";acts.appendChild(bg)}
      }
      if(ps.k==="ready"&&!can)st+=" · este navegador no abre el menú de compartir archivos"+(DL?": guarda el PDF y mándalo desde tus archivos.":".");
    }else if(opt==="lista"){
      texto=h("textarea",{readonly:"readonly",class:"cpv","aria-label":"Texto de la lista"});texto.value=txt;
      body.appendChild(texto);
      if(typeof navigator.share==="function"){
        var bt=mkBtn("Compartir","on",function(){clearMsg();var p;try{p=navigator.share({title:"Lista de materiales",text:txt})}catch(err){p=Promise.reject(err)}afterShare(p)});
        bt.id="cpShare";acts.appendChild(bt);
      }
      var bc=mkBtn("Copiar texto",typeof navigator.share==="function"?"":"on",copyText);bc.id="cpCopy";acts.appendChild(bc);
      var wa=h("a",{class:"bt",id:"cpWa",href:"https://wa.me/?text="+encodeURIComponent(txt),target:"_blank",rel:"noopener",text:"WhatsApp"});
      acts.appendChild(wa);
    }else if(opt==="enlace"){
      texto=null;
      if(enl.k==="ready"){
        texto=h("textarea",{readonly:"readonly",class:"cpv cpl","aria-label":"Enlace del plano"});texto.value=enl.url;
        body.appendChild(texto);
        if(typeof navigator.share==="function"){
          var be=mkBtn("Compartir","on",function(){clearMsg();var p;try{p=navigator.share({title:"Plano eléctrico",url:enl.url})}catch(err){p=Promise.reject(err)}afterShare(p,bkHecha)});
          be.id="cpShare";acts.appendChild(be);
        }
        var bl=mkBtn("Copiar enlace",typeof navigator.share==="function"?"":"on",copyText);bl.id="cpCopy";acts.appendChild(bl);
        if(enl.url.length<6000)acts.appendChild(h("a",{class:"bt",id:"cpWa",href:"https://wa.me/?text="+encodeURIComponent(enl.url),target:"_blank",rel:"noopener",text:"WhatsApp"}));
        st="Listo. Al tocarlo se abre tu plano, sin descargar nada. En iPhone se abre en Safari.";
      }else st=enl.k==="err"?enl.t:"Armando el enlace…";
    }else{
      var okf=!!copia;
      var bcs=mkBtn("Compartir","on",function(){if(copia)shareNow(copia,copia.name,bkHecha)});bcs.id="cpShare";bcs.disabled=!okf;acts.appendChild(bcs);
      if(DL){var bgc=mkBtn("Guardar archivo","",function(){saveFile(copiaNombre("json"),planEnvelope(),"Copia guardada.",bkHecha)});bgc.id="cpSave";acts.appendChild(bgc)}
      if(DL){var bgz=mkBtn("Guardar .zip","",function(){enlZip().then(function(z){saveFile(copiaNombre("zip"),z,"Copia guardada en .zip.",bkHecha)})});bgz.id="cpZip";acts.appendChild(bgz)}
      if(!okf)st="Este navegador no abre el menú de compartir archivos"+(DL?": guarda la copia y mándala desde tus archivos.":". Usa «Copia del plano (.json)» del menú y copia el texto.");
    }
    if(st)body.appendChild(h("p",{class:"cpst",id:"cpSt",text:st}));
    body.appendChild(acts);
    body.appendChild(h("p",{class:"msg"+(bad?" bad":""),id:"cpMsg",text:say}));
  }

  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Compartir"}),
    h("p",{text:"Manda tu plano por WhatsApp, correo o lo que tengas: se abre el menú de tu teléfono."}),
    body,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){cpCancel();mytok++;d.hidden=true})])
  ]));
  d.hidden=false;
  choose("pdf");
}
