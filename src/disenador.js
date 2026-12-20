/* ================= DISEÑADOR DE SÍMBOLOS: la pantalla ================= */
/* Una capa a pantalla completa (#sdg) con pantallas que se apilan: la biblioteca, el editor de un símbolo y las listas de corte.
   Mientras está abierta, el plano de abajo no recibe toques ni teclas (sdOpen). */
var SDG={el:null,stack:[],dispose:null,msgT:0},sdLibSel=null,sdLibCol="",sdTplOpen=false,sdOpen=false;
var SD_KEY=KEY+"-sd",SDO=null;

/* ajustes del dibujo (en este aparato): rejilla, imán, pegar a la rejilla y tamaño del cuadro */
function sdOpts(){
  if(!SDO){
    SDO={grid:1,snap:1,mag:1,step:"auto"};
    try{var r=JSON.parse(localStorage.getItem(SD_KEY)||"null");if(r&&typeof r==="object"){["grid","snap","mag"].forEach(function(k){if(r[k]===0)SDO[k]=0});if(typeof r.step==="number"&&r.step>0)SDO.step=r.step}}catch(_){}
  }
  return SDO;
}
function sdOptsSave(){try{localStorage.setItem(SD_KEY,JSON.stringify(sdOpts()))}catch(_){}}

function sdMount(){
  if(SDG.el)return;
  SDG.el=h("div",{id:"sdg"});SDG.el.hidden=true;
  document.body.appendChild(SDG.el);
}
function sdDispose(){if(SDG.dispose){var f=SDG.dispose;SDG.dispose=null;try{f()}catch(_){}}}
function sdShow(build){
  sdMount();sdDispose();lupaDHide();
  SDG.el.textContent="";SDG.el.hidden=false;sdOpen=true;
  SDG.dispose=build(SDG.el)||null;
}
function sdGo(build){SDG.stack.push(build);sdShow(build)}
function sdBack(){
  SDG.stack.pop();
  if(!SDG.stack.length){sdClose();return}
  sdShow(SDG.stack[SDG.stack.length-1]);
}
function sdClose(){
  sdDispose();lupaDHide();
  if(SDG.el){SDG.el.hidden=true;SDG.el.textContent=""}
  SDG.stack=[];sdOpen=false;
}
function sdExit(){sdClose()}
/* un aviso corto abajo */
function sdSay(msg,bad){
  if(!SDG.el)return;
  var old=SDG.el.querySelector(".sdmsg");if(old)old.parentNode.removeChild(old);
  var m=h("div",{class:"sdmsg"+(bad?" bad":""),text:msg,role:"status"});SDG.el.appendChild(m);
  clearTimeout(SDG.msgT);SDG.msgT=setTimeout(function(){if(m.parentNode)m.parentNode.removeChild(m)},bad?4200:2400);
}
function sdHead(title,o){
  o=o||{};
  var hd=h("div",{class:"sdh"}),bk=h("button",{type:"button",class:"sdx","aria-label":o.backLabel||"Volver",text:o.backTxt||"←"});
  bk.addEventListener("click",o.back||sdBack);
  hd.appendChild(bk);
  hd.appendChild(o.titleNode||h("div",{class:"sdt",text:title}));
  (o.right||[]).forEach(function(n){hd.appendChild(n)});
  return hd;
}
/* una hoja que sube sobre la pantalla (para importar, exportar, ayuda) */
function sdSheet(title,nodes){
  var wrap=h("div",{class:"sdsh"}),box=h("div",{class:"sdbox"});
  function close(){if(wrap.parentNode)wrap.parentNode.removeChild(wrap)}
  wrap.addEventListener("click",function(e){if(e.target===wrap)close()});
  box.appendChild(h("h3",{text:title}));
  (nodes||[]).forEach(function(n){if(n)box.appendChild(n)});
  box.appendChild(h("div",{class:"acts"},[mkBtn("Cerrar","",close)]));
  wrap.appendChild(box);SDG.el.appendChild(wrap);
  return{box:box,close:close,wrap:wrap};
}

/* ---------- dibujar un símbolo chiquito (tarjetas, vista previa) con líneas limpias ---------- */
function simPrimSvg(g,p,col,sw,fo){
  switch(p.k){
    case"l":el(g,"line",{x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2,stroke:col,"stroke-width":sw,"stroke-linecap":"round"});break;
    case"e":el(g,"ellipse",{cx:p.cx,cy:p.cy,rx:p.rx,ry:p.ry,fill:"none",stroke:col,"stroke-width":sw});break;
    case"rr":el(g,"rect",{x:p.x0,y:p.y0,width:p.x1-p.x0,height:p.y1-p.y0,rx:p.r,fill:"none",stroke:col,"stroke-width":sw});break;
    case"fill":el(g,"polygon",{points:p.p.map(function(q){return q[0].toFixed(2)+","+q[1].toFixed(2)}).join(" "),fill:col,"fill-opacity":fo,stroke:"none"});break;
    case"t":
      var t=el(g,"text",{x:p.x,y:p.y,"font-size":p.sz,"text-anchor":"middle","dominant-baseline":"central",fill:col,class:"sdtx"},p.s);
      t.style.fill=col;break;
  }
}
function simThumbSvg(d){
  var sv=document.createElementNS(NS,"svg"),m=50/Math.max(d.ancho,d.fondo),w=d.ancho*m,hh=d.fondo*m,g;
  sv.setAttribute("viewBox","-30 -30 60 60");sv.setAttribute("aria-hidden","true");sv.setAttribute("class","sdth");
  g=el(sv,"g",{});
  if(d.base==="oval")el(g,"ellipse",{cx:0,cy:0,rx:w/2,ry:hh/2,fill:OBC,"fill-opacity":.07,stroke:OBC,"stroke-width":1.6});
  else if(d.base!=="none")el(g,"rect",{x:-w/2,y:-hh/2,width:w,height:hh,fill:OBC,"fill-opacity":.07,stroke:OBC,"stroke-width":1.6});
  simPrims(d,w,hh,1).forEach(function(p){simPrimSvg(g,p,OBC,1.2,.12)});
  return sv;
}
function sdSizeTxt(d){return dzFmt(d.ancho*1000)+" × "+dzFmt(d.fondo*1000)+" "+dzUnit()}

/* ---------- guardar o copiar un JSON ---------- */
function sdOutSheet(title,text,filename,intro){
  var ta=h("textarea",{class:"sdta",readonly:"readonly","aria-label":"Texto del archivo",rows:"6"}),msg=h("p",{class:"msg"}),sh;
  ta.value=text;ta.hidden=true;
  function say(t,bad){msg.textContent=t;msg.className="msg"+(bad?" bad":"")}
  var acts=h("div",{class:"acts l"});
  if(DL)acts.appendChild(mkBtn("Guardar archivo","on",function(){saveFile(filename,text,say,"Archivo guardado.")}));
  acts.appendChild(mkBtn("Copiar texto",DL?"":"on",function(){copyText(text,ta,say,"Texto copiado.")}));
  if(typeof navigator.share==="function")acts.appendChild(mkBtn("Compartir","",function(){
    var p;try{p=navigator.share({title:title,text:text})}catch(err){p=Promise.reject(err)}
    Promise.resolve(p).then(null,function(){});
  }));
  sh=sdSheet(title,[h("p",{text:intro||""}),acts,msg,ta]);
  return sh;
}

/* ---------- importar: un archivo o el texto pegado ---------- */
function sdImportSheet(after){
  var ta=h("textarea",{class:"sdta","aria-label":"Pega aquí el JSON de los símbolos",rows:"5",placeholder:"Pega aquí el JSON…",spellcheck:"false",autocapitalize:"off"}),
      info=h("div",{class:"sdinfo"}),go=mkBtn("Agregar a mi biblioteca","on",function(){doImport()}),found=null,sh;
  var fi=h("input",{type:"file",accept:".json,application/json,text/plain",class:"sdfile","aria-label":"Elegir archivo"});
  go.disabled=true;
  function look(){
    var t=ta.value.trim();found=null;go.disabled=true;info.textContent="";info.className="sdinfo";
    if(!t)return;
    var r=simParse(t);
    if(r.err){info.textContent=r.err;info.className="sdinfo bad";return}
    found=r;go.disabled=false;
    var nm=r.ok.slice(0,6).map(function(d){return d.nombre}).join(", ")+(r.ok.length>6?"…":""),nu=0,ac=0;
    r.ok.forEach(function(d){if(simFind(d.id))ac++;else nu++});
    info.textContent="Encontré "+r.ok.length+(r.ok.length===1?" símbolo":" símbolos")+": "+nm+". "+(nu?nu+" nuevos":"")+(nu&&ac?" · ":"")+(ac?ac+" ya estaban (se actualizan)":"")+(r.bad?". "+r.bad+" no sirvieron y se saltan.":"");
  }
  function doImport(){
    if(!found)return;
    var r=simImport(found.ok);
    sh.close();
    sdSay("Agregados "+r.nuevos+(r.act?" · actualizados "+r.act:"")+".");
    if(after)after();
  }
  ta.addEventListener("input",look);ta.addEventListener("change",look);
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    if(f.size>6e6){info.textContent="Ese archivo es muy grande para ser de símbolos.";info.className="sdinfo bad";return}
    var rd=new FileReader();
    rd.onload=function(){ta.value=String(rd.result||"");look()};
    rd.onerror=function(){info.textContent="No se pudo leer el archivo.";info.className="sdinfo bad"};
    rd.readAsText(f);
  });
  var lb=h("label",{class:"bt filebtn"},["Elegir archivo…",fi]);
  sh=sdSheet("Importar símbolos",[
    h("p",{text:"Elige un archivo .json de símbolos (uno o una colección), o pega el texto que te dio la IA o un amigo. Si ya tenías uno con el mismo código, se actualiza."}),
    h("div",{class:"acts l"},[lb]),ta,info,h("div",{class:"acts"},[go])
  ]);
  return sh;
}
/* el texto para pegarle a la IA */
function sdAiSheet(){
  var txt=simAiText(),ta=h("textarea",{class:"sdta",readonly:"readonly",rows:"6","aria-label":"Texto para la IA"}),msg=h("p",{class:"msg"});
  ta.value=txt;
  function say(t,bad){msg.textContent=t;msg.className="msg"+(bad?" bad":"")}
  sdSheet("Pedirle símbolos a una IA",[
    h("p",{text:"Copia este texto y pégalo en un chat con una IA. Al final escribe qué quieres que dibuje (por ejemplo: «un gabinete esquinero de cocina de 90 × 90 cm con su despiece»). Cuando te conteste con el JSON, usa «Importar»."}),
    h("div",{class:"acts l"},[mkBtn("Copiar texto para la IA","on",function(){copyText(txt,ta,say,"Texto copiado. Pégalo en el chat de la IA.")})]),
    msg,ta
  ]);
}

/* ---------- la biblioteca ---------- */
function sdOpenLib(){SDG.stack=[];sdGo(sdLibView)}
function sdNew(){
  var d={id:simNewId(),nombre:"Símbolo nuevo",categoria:sdLibCol,ancho:.5,fondo:.5,base:"rect",formas:[]};
  sdGo(function(root){return sdEditView(root,d,true)});
}
function sdEditId(id){
  var d=simFind(id)||(S.defs&&S.defs[id])||UD[id];
  if(!d){sdSay("No encontré ese símbolo.",true);return}
  var c=JSON.parse(JSON.stringify(d));
  sdGo(function(root){return sdEditView(root,c,false)});
}
function sdPlace(id){
  if(!UD[id])return;
  sdExit();objArm(id);
}
function sdLibView(root){
  var body=h("div",{class:"sdb"}),delArm=false,delT=0;
  root.appendChild(sdHead("Mis símbolos",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(body);
  function draw(){
    body.textContent="";
    var items=SIM.items,cats=simCats(),acts,grid,sel=sdLibSel&&simFind(sdLibSel)?simFind(sdLibSel):null,shown;
    if(sdLibCol&&cats.indexOf(sdLibCol)<0)sdLibCol="";
    body.appendChild(h("p",{class:"sdi",text:items.length
      ?"Toca un símbolo para ponerlo en el plano, editarlo o exportarlo."
      :"Aquí diseñas tus propios símbolos y muebles: los dibujas con el dedo (o escribes las medidas), los guardas y los pones en el plano. Un mueble puede llevar su despiece y de ahí sale la lista de cortes."}));
    acts=h("div",{class:"sdrow"});
    acts.appendChild(mkBtn("＋ Nuevo","on",sdNew,"Dibujar un símbolo nuevo"));
    acts.appendChild(mkBtn("Importar","",function(){sdImportSheet(draw)},"Importar símbolos desde un archivo o pegando el texto"));
    if(items.length)acts.appendChild(mkBtn(sdLibCol?"Exportar «"+sdLibCol+"»":"Exportar todo","",function(){
      var list=sdLibCol?items.filter(function(d){return d.categoria===sdLibCol}):items;
      sdOutSheet("Exportar símbolos",simJsonCol(list,sdLibCol||"Mis símbolos"),simFileName(sdLibCol||"Mis simbolos",".json"),
        list.length+(list.length===1?" símbolo":" símbolos")+" en un solo archivo. Se puede importar en otro teléfono o mandar a un amigo.");
    },"Exportar la colección en un archivo JSON"));
    acts.appendChild(mkBtn("Para IA","",sdAiSheet,"Copiar las instrucciones para que una IA dibuje símbolos"));
    body.appendChild(acts);
    if(cats.length>0){
      var chips=h("div",{class:"sdchips"});
      [""].concat(cats).forEach(function(c){
        var b=h("button",{type:"button",class:"sdchip"+(sdLibCol===c?" on":""),text:c||"Todos"});
        b.addEventListener("click",function(){sdLibCol=c;draw()});chips.appendChild(b);
      });
      if(cats.length>1||sdLibCol)body.appendChild(chips);
    }
    shown=sdLibCol?items.filter(function(d){return d.categoria===sdLibCol}):items;
    if(shown.length){
      grid=h("div",{class:"sdgrid"});
      shown.forEach(function(d){
        var b=h("button",{type:"button",class:"sdcard"+(sdLibSel===d.id?" on":""),"aria-label":d.nombre});
        b.appendChild(simThumbSvg(d));
        b.appendChild(h("span",{class:"n",text:d.nombre}));
        b.appendChild(h("small",{text:sdSizeTxt(d)}));
        if(d.despiece)b.appendChild(h("i",{class:"bd",text:"despiece"}));
        b.addEventListener("click",function(){sdLibSel=(sdLibSel===d.id)?null:d.id;delArm=false;draw()});
        grid.appendChild(b);
      });
      body.appendChild(grid);
    }else if(items.length)body.appendChild(h("p",{class:"sdi",text:"No hay símbolos en esta colección."}));
    if(sel){
      var inPlan=S.defs&&S.defs[sel.id],used=(S.objs||[]).filter(function(o){return o.t===sel.id}).length,pan=h("div",{class:"sdsel"}),ac=h("div",{class:"sdrow"});
      pan.appendChild(h("b",{text:sel.nombre}));
      pan.appendChild(h("small",{text:sdSizeTxt(sel)+(sel.alto?" × "+dzFmt(sel.alto*1000):"")+(sel.categoria?" · "+sel.categoria:"")+(used?" · "+used+" en el plano":"")}));
      ac.appendChild(mkBtn("Poner en el plano","on",function(){sdPlace(sel.id)}));
      ac.appendChild(mkBtn("Editar","",function(){sdEditId(sel.id)}));
      ac.appendChild(mkBtn("Duplicar","",function(){var c=simDup(sel.id);if(c){sdLibSel=c.id;draw();sdSay("Copia creada.")}}));
      if(sel.despiece)ac.appendChild(mkBtn("Clonar y editar","",function(){var c=simDup(sel.id);if(c){sdLibSel=c.id;sdEditId(c.id)}},"Hacer una copia y abrirla para cambiarla sin tocar el original"));
      ac.appendChild(mkBtn("Exportar","",function(){
        sdOutSheet("Exportar «"+sel.nombre+"»",simJsonOne(sel),simFileName(sel.nombre,".json"),"Un solo símbolo, listo para importarlo en otro teléfono o pasárselo a alguien.");
      }));
      var bd=mkBtn("Borrar","red",function(){
        if(!delArm){delArm=true;bd.textContent=used?"¿Borrar? (el plano conserva su copia)":"¿Seguro? Toca otra vez";clearTimeout(delT);delT=setTimeout(function(){delArm=false;bd.textContent="Borrar"},3600);return}
        clearTimeout(delT);delArm=false;simDel(sel.id);sdLibSel=null;draw();sdSay("Símbolo borrado de la biblioteca.");
      });
      ac.appendChild(bd);
      pan.appendChild(ac);
      if(sel.despiece){var dt=h("details",{class:"sdtpl"});dt.setAttribute("open","");dt.appendChild(h("summary",{text:"Despiece de este mueble"}));dt.appendChild(mpMini(sel));pan.appendChild(dt)}
      if(inPlan&&simNewer(sel.id))pan.appendChild(h("p",{class:"fine",text:"Tiene cambios que el plano todavía no usa: al editarlo y guardarlo, el plano se actualiza."}));
      body.appendChild(pan);
    }
    /* plantillas de muebles */
    var tp=h("details",{class:"sdtpl"}),sm=h("summary",{text:"Plantillas de muebles con despiece"});
    if(sdTplOpen)tp.setAttribute("open","");
    tp.addEventListener("toggle",function(){sdTplOpen=tp.open});
    tp.appendChild(sm);
    tp.appendChild(h("p",{class:"fine",text:"Muebles de partida, con su dibujo y su lista de cortes en fórmulas (se ajustan al ancho, fondo y alto). Se crea una copia que puedes cambiar como quieras."}));
    var tg=h("div",{class:"sdgrid"}),tb=h("div");
    tp.appendChild(tb);tp.appendChild(tg);
    function fillTp(){
      var cur;
      tb.textContent="";tg.textContent="";
      cur=simCatBar(tb,"lib",fillTp);
      SIM_TPL.forEach(function(t){
        if(!simInCat(t,cur))return;
        var tmp=simTplThumb(t.id),b=h("button",{type:"button",class:"sdcard","aria-label":"Crear a partir de la plantilla "+t.n});
        if(!tmp)return;
        b.appendChild(simThumbSvg(tmp));b.appendChild(h("span",{class:"n",text:t.n}));b.appendChild(h("small",{text:sdSizeTxt(tmp)}));
        b.addEventListener("click",function(){
          var d=simTemplate(t.id);if(!d)return;
          sdGo(function(root2){return sdEditView(root2,d,true)});
        });
        tg.appendChild(b);
      });
    }
    fillTp();
    body.appendChild(tp);
    /* despiece de lo que hay en el plano */
    var n=dzPlacedAll().length;
    body.appendChild(h("div",{class:"sdrow end"},[dzGuiaBtn(""),mkBtn("Materiales y precios","",function(){sdGo(matMgrView)},"Biblioteca de materiales con precio, color, espesor y lámina"),mkBtn("Despiece de los muebles del plano"+(n?" ("+n+")":""),"",function(){sdGo(dzPlanView)},"Lista de cortes de todos los muebles propios que están en el plano")]));
    body.appendChild(h("p",{class:"fine",text:"Los símbolos se guardan en este aparato. Para respaldarlos o pasarlos a otro, usa Exportar. Cada plano lleva además una copia de los que usa."}));
  }
  draw();
}
