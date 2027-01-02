/* ================= TARJETA DE LA PIEZA, POR PÁGINAS (barra mínima del celular) =================
   Con la barra mínima, la tarjeta de una pieza elegida enseña una página a la vez, con pestañitas arriba (y se cambia de página
   deslizando el dedo a los lados): Pieza (tipo, nombre, datos), Medidas (o Tamaño en los símbolos), Mover (mover con medidas, a la pared,
   alinear y girar), Estilo (colores, letra, formas de flecha), Altura y Recorrido (circuito, interruptor y luces). Duplicar y Borrar
   quedan en el encabezado, con Atrás y Adelante de esa pieza. Lo de siempre (todo junto) sigue en las pantallas con las barras completas.
   Es solo otra forma de acomodar los mismos controles: se arma al terminar de armar la tarjeta, moviendo los mismos botones y campos.
   Lo de «Mover» (flechas con la medida que escribes, a la pared, alinear y girar) y los cuadros de medida NO quedan detrás de una pestaña:
   salen juntos en la primera página al elegir la pieza («f»). Cada pieza nueva que se elige abre en esa primera página. */
var TJ={pg:{},sk:null};
var TJ_PG=[["f","Mover"],["p","Pieza"],["z","Luz"],["m","Medidas"],["v","Mover"],["c","Estilo"],["h","Altura"],["k","Cabe"],["r","Recorrido"]];
/* qué páginas se juntan en la primera, en este orden, y cómo se llama su pestaña. Lo que no está aquí sigue en su propia página */
var TJ_FU={
  sym:{k:["v"],n:"Mover"},              // flechas con su medida, a la pared, alinear y girar; el tipo y «Contar» quedan en «Pieza»
  txt:{k:["p","v"],n:"Mover"},          // el texto y debajo mover
  obj:{k:["m","v"],n:"Medidas y mover"},   // medidas del mueble y mover; «Pieza» (tipo y nombre) queda en su pestaña
  win:{k:["m","v"],n:"Medidas y mover"},   // largo, desde dónde y alto, y mover; «Pieza» (tipo de abertura) queda en su pestaña
  wall:{k:["m","v"],n:"Medidas y mover"},  // largo, ángulo y mover: todo en una sola página, sin pestañas
  dim:{k:["p","m","v"],n:"Medidas y mover"} // el cuadro de la medida, largo y ángulo, y mover
};
function tjWant(){return dockOn()&&TOOL==="select"&&!ms&&!cotaMode&&!alignMode&&!!selObj()}
/* a qué página va cada pedazo de la tarjeta */
function tjPage(c){
  var t=(c.textContent||"").replace(/\s+/g," ").trim(),cl=" "+(c.className||"")+" ",tn=c.tagName;
  if(cl.indexOf(" adjw ")>=0)return"v";
  if(cl.indexOf(" matseg ")>=0||cl.indexOf(" matg ")>=0)return"p";      // de qué es la pared y su grueso
  if(cl.indexOf(" cvw ")>=0)return"m";                                   // curvar la pared va con sus medidas
  if(cl.indexOf(" tabfit ")>=0)return"k";
  if(cl.indexOf(" tsz ")>=0)return"m";
  if(cl.indexOf(" dcols ")>=0)return"c";
  if(cl.indexOf(" lzbox ")>=0)return"z";
  if(cl.indexOf(" acts ")>=0)return"m";
  if(tn==="SELECT"||tn==="INPUT")return"p";
  if(tn==="LABEL"){
    if(/^(Altura|Antepecho)/.test(t))return"h";
    if(/^(Entrada|Desde el medidor|Transformador)/.test(t))return"p";
    return"m";
  }
  if(tn==="BUTTON"){
    if(/^Altura normal/.test(t))return"h";
    if(/^(De esquina a esquina|Barra al otro lado)/.test(t))return"m";        // van con las medidas, a la vista
    if(/^Ver pared/.test(t))return sel&&sel.kind==="sym"?"h":"m";               // en una pieza va con su altura; en las demás, en la primera página
    if(/^(Luces que prende|Su interruptor|Circuito|Edificio aparte)/.test(t))return"r";
    if(/Girar/.test(t))return"v";
    if(/^(Enderezar|Calibrar|Medir|Ajustar el dibujo|Escalones solos|Gira desde)/.test(t))return"m";
    if(/^(A−|A\+|Azul|Rojo)$/.test(t))return"c";
  }
  return"p";
}
function tjIcon(k){
  return dkSvg(k==="dup"?'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
                        :'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>');
}
/* el recorrido de esta pieza: su circuito, el tablero, los metros de tubo desde el tablero hasta ella y por dónde pasa */
function tjRuta(o){
  var R=(circKind(o.t)||LAYBOX[o.t])&&o.on!==0?recResult():null;
  if(!R||!R.ok||!R.cOf[o.id])return null;
  var c=R.circuits[R.cOf[o.id]-1];if(!c)return null;
  var m=0,id=o.id,g=0,sg,runs=[];
  while(id&&g++<300){            // sube de caja en caja hasta el tablero (su id es "")
    sg=null;c.segs.forEach(function(q){if(!sg&&q.b===id)sg=q});
    if(!sg)break;
    m+=sg.m;runs.push(sg.m);
    if(sg.fs>0){m+=sg.fs;runs.push(sg.fs)}            // sale por el costado de una caja con bajada: el cable baja primero por ella
    id=sg.a;
  }
  var dd=(c.dm&&c.dm[o.id])||0;
  m+=dd;m+=c.pd||0;runs.push(dd,c.pd||0);   // la bajada de la pieza y la del tablero
  var ra=recRuns(recPar(),runs);             // los ductos y abrazaderas de ese camino
  return{c:c,m:m,duc:ra.duc,abr:ra.abr};
}
/* encuadra todo el recorrido del circuito arriba de la tarjeta y la barra, y prende la capa Recorrido si estaba oculta */
function tjVer(c){
  var pts=[];
  c.segs.forEach(function(q){q.pts.forEach(function(p){pts.push(p)})});
  if(!c.root.remote)pts.push([c.root.px,c.root.py]);
  tjFrame(pts);
}
/* lo mismo con cualquier lista de puntos [x, y] */
function tjFrame(pts){
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  if(!pts.length)return;
  pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});
  if(LAY.hide.rec){LAY.hide.rec=0;layersChanged();toast("Capa «Recorrido» activada para ver el trayecto")}
  /* lo libre de la pantalla: sin la píldora de arriba, sin la tarjeta (esté abajo o arriba), sin la barra ni los botones de zoom */
  var r=stageRect(),mid=r.top+r.height/2,top=r.top+6,bot=r.bottom-6,lf=r.left+6,rt=r.right-(dockOn()?8:62),pad=30;
  function shown(e){return e&&!e.hidden&&getComputedStyle(e).display!=="none"}
  var tp=$("dockT"),wr=$("dockWrap"),bx=$("insp"),q;
  if(shown(tp)){q=tp.getBoundingClientRect();if(q.top<mid)top=Math.max(top,q.bottom+4)}
  if(shown(wr)){q=wr.getBoundingClientRect();if(q.top>mid)bot=Math.min(bot,q.top-4)}
  if(shown(bx)){q=bx.getBoundingClientRect();if(q.top+q.height/2>mid)bot=Math.min(bot,q.top-4);else top=Math.max(top,q.bottom+4)}
  var vw=Math.max(120,rt-lf),vh=Math.max(120,bot-top),w=Math.max(x1-x0,40),hh=Math.max(y1-y0,40);
  view.k=Math.min(vw/(w+pad*2),vh/(hh+pad*2));
  /* el centro del trayecto cae al centro de esa franja libre */
  view.cx=(x0+x1)/2-((lf+rt)/2-(r.left+r.width/2))/view.k;
  view.cy=(y0+y1)/2-((top+bot)/2-mid)/view.k;
  clampView();applyView();renderOverlay();
}
function tjRutaBox(o){
  var q=tjRuta(o);if(!q)return null;
  var c=q.c,box=h("div",{class:"tjr"});
  box.appendChild(h("div",{class:"tjr1"},[h("b",{text:c.name}),h("span",{text:c.label+" · tablero "+c.panel})]));
  box.appendChild(h("div",{class:"tjr2",text:"~"+lenTextM(q.m)+" de tubo hasta aquí · "+(REC_BRK[c.brk]||c.brk)+" · "+ctTxt(c)+(c.dia?" · tubo "+c.dia:"")+" · "+c.sal+(c.sal===1?" salida":" salidas")}));
  var ab=recPar().ab>0;
  box.appendChild(h("div",{class:"tjr3",text:"Hasta aquí: "+q.duc+(q.duc===1?" ducto":" ductos")+" de "+tuboLTxt()+" m"+(ab?" · "+q.abr+(q.abr===1?" abrazadera":" abrazaderas"):"")}));
  var lr=luzRegRow(o,renderInsp);if(lr)box.appendChild(lr);
  var rv=recVerRow(o);if(rv)box.appendChild(rv);
  box.appendChild(tbModoRow(renderInsp));
  box.appendChild(h("div",{class:"tbr"},[mkBtn("Ordenar tocando","",function(){ordStart(o.id)},"Tocar las cajas en el orden en que va el cable"),
    mkBtn("Tubo de esta caja…","",function(){openTubo(o.id)},"De dónde viene el tubo que llega a esta caja, por dónde va y qué circuitos lleva juntos"),
    LAYBOX[o.t]?mkBtn("Quitar del recorrido","",function(){cajaFuera(o.id,true)},"Que el tubo no pase por esta caja"):null]));
  return box;
}
/* la página «Recorrido» de un tablero: cuántos circuitos salen de él y los botones «Ver» */
function tjRutaTab(o){
  var R=o.on!==0?recResult():null;if(!R||!R.ok)return null;
  var cs=R.circuits.filter(function(c){return c.pid===o.id});if(!cs.length)return null;
  var m=0,sal=0,duc=0,abr=0,box=h("div",{class:"tjr"}),ab=recPar().ab>0;
  cs.forEach(function(c){m+=c.tubo;sal+=c.sal;abr+=c.abr});
  duc=Math.ceil(m/tuboL()-1e-9);
  box.appendChild(h("div",{class:"tjr1"},[h("b",{text:cs.length+(cs.length===1?" circuito":" circuitos")}),h("span",{text:"salen de este tablero"})]));
  box.appendChild(h("div",{class:"tjr2",text:"~"+lenTextM(m)+" de tubo en total · "+sal+(sal===1?" salida":" salidas")}));
  box.appendChild(h("div",{class:"tjr3",text:"En total: "+duc+(duc===1?" ducto":" ductos")+" de "+tuboLTxt()+" m"+(ab?" · "+abr+(abr===1?" abrazadera":" abrazaderas"):"")}));
  var rv=recVerRow(o);if(rv)box.appendChild(rv);
  return box;
}
/* ---------- «Ver»: solo esta pieza, su circuito (o los de un tablero) o todos los recorridos ---------- */
function recVerRow(o,despues){
  var R=recResult(),tab=o.t==="tab";
  if(!R.ok||o.on===0)return null;
  if(!(tab?R.circuits.some(function(c){return c.pid===o.id}):R.cOf[o.id]))return null;
  var F=recFiltro(),todos=!RVF.m&&!!(S.par&&S.par.rv)&&!LAY.hide.rec;
  if(F&&F.o.id!==o.id)F=null;                    // los botones marcan lo de ESTA pieza
  var row=h("div",{class:"rvr"},despues?[]:[h("span",{class:"rvl",text:"Ver:"})]),sg=h("div",{class:"seg rvs",role:"group"});
  sg.setAttribute("aria-label","Qué recorridos se ven en el plano");
  function chip(k,label,on,tip){
    var b=h("button",{type:"button","data-rv":k,text:label});
    b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");b.setAttribute("aria-label",tip);
    b.addEventListener("click",function(){recVer(k,o);if(despues)despues()});
    sg.appendChild(b);
  }
  if(!tab)chip("obj","Esta pieza",!!F&&F.m==="obj","Ver en el plano solo el recorrido de esta pieza, del tablero hasta ella");
  chip("circ",tab?"Sus circuitos":"Su circuito",!!F&&F.m==="circ",tab?"Ver en el plano solo los circuitos de este tablero":"Ver en el plano solo el circuito de esta pieza");
  chip("all","Todos",todos,"Ver en el plano todos los recorridos");
  row.appendChild(sg);
  return row;
}
/* los puntos del recorrido de lo que se quiere ver, de esta hoja (para encuadrarlos) */
function recPtsFor(want){
  var R=recResult(),pts=[],cur=S.hojas?S.cur:0;
  if(!R.ok)return pts;
  function add(c,keep){
    if(c.h!==cur)return;
    c.segs.forEach(function(q,i){if(!keep||keep.indexOf(i)>=0)q.pts.forEach(function(p){pts.push(p)})});
    if(!c.root.remote)pts.push([c.root.px,c.root.py]);
  }
  if(want==="all")R.circuits.forEach(function(c){add(c)});
  else{var F=recFiltro();if(F)F.cs.forEach(function(c){add(c,F.ch)})}
  return pts;
}
function recVer(k,o){
  if(o&&(!sel||sel.kind!=="sym"||sel.id!==o.id))selectObj({kind:"sym",id:o.id},true);   // el filtro sigue a la pieza elegida: se elige esa
  if(!sel||sel.kind!=="sym"||!selObj())return;
  var turnOn;
  if(k==="all"){
    turnOn=!(!RVF.m&&S.par.rv&&!LAY.hide.rec);
    RVF.m="";
    S.par.rv=turnOn?1:0;
    if(turnOn&&LAY.hide.rec){LAY.hide.rec=0;saveLayers();layersUI()}
    commit();
  }else{
    turnOn=RVF.m!==k;
    RVF.m=turnOn?k:"";
    if(turnOn&&LAY.hide.rec){LAY.hide.rec=0;layersChanged();toast("Capa «Recorrido» activada para ver el trayecto")}
    render();
  }
  renderInsp();
  if(turnOn){var pts=recPtsFor(k==="all"?"all":"sel");if(pts.length)tjFrame(pts)}       // al final: con la tarjeta ya como queda (más alta o más baja) y sin que «ensureVisible» mueva lo encuadrado
}
function tjBuild(){
  var box=$("insp");if(!box||box.hidden||!sel)return;
  var kids=[].slice.call(box.children),ti=null,pages={},late=[],cur,i,c,t,hb=null,lkb=[];
  for(i=0;i<kids.length;i++)if(kids[i].classList.contains("ti")){ti=kids[i];break}
  if(!ti)return;
  hb=ti.querySelector(".hb");
  if(!hb){hb=h("span",{class:"hb"});ti.appendChild(hb)}
  /* Atrás y Adelante de la pieza, solo con su flecha */
  [].forEach.call(hb.querySelectorAll(".bt"),function(b){
    var tx=b.textContent;
    if(/Atrás/.test(tx)){b.textContent="↶";b.classList.add("ic")}
    else if(/Adelante/.test(tx)){b.textContent="↷";b.classList.add("ic")}
    else if(/^Cota/.test(tx))late.push(b);                              // «Cota» va con las medidas, al final
  });
  kids.forEach(function(k){
    if(k===ti||k.classList.contains("xp"))return;
    if(k.classList.contains("lkfila")){lkb=[].slice.call(k.children);box.removeChild(k);return}      // «Bloquear» y «Grupo o capa»: van al encabezado, como iconos
    t=(k.textContent||"").replace(/\s+/g," ").trim();
    if(k.tagName==="BUTTON"){
      if(t==="Duplicar"||t==="Borrar"){
        k.innerHTML=tjIcon(t==="Borrar"?"del":"dup");k.classList.add("ic");
        if(!k.getAttribute("aria-label"))k.setAttribute("aria-label",t==="Borrar"?"Borrar esta pieza":"Duplicar esta pieza");
        if(!k.title)k.title=t==="Borrar"?"Borrar (Supr)":"Duplicar"+tkSuf("duplicar");      // solo con el icono: la burbuja dice qué es y su tecla
        hb.appendChild(k);return;
      }
      if(/^Ajustar [▾▴]/.test(t)||k.classList.contains("szb")){box.removeChild(k);return}
      if(t==="↻ Girar"&&TJ_FU[sel.kind]){box.removeChild(k);return}                 // el renglón «Girar» de «Mover» ya lo trae (con ↺, ↻ y los grados)
    }
    if(k.classList.contains("ti")){box.removeChild(k);return}           // las notas largas: en la ayuda
    var pk=tjPage(k);(pages[pk]||(pages[pk]=[])).push(k);box.removeChild(k);
  });
  late.forEach(function(b){(pages.m||(pages.m=[])).push(b)});
  /* el candado y las capas, antes del basurero: quedan a la vista en todas las páginas sin que la tarjeta crezca */
  lkb.forEach(function(b){
    var nom=(b.textContent||"").trim();
    [].slice.call(b.childNodes).forEach(function(n){if(n.nodeType===3)b.removeChild(n)});
    b.classList.add("ic");b.classList.add("lkic");b.setAttribute("aria-label",nom);
    hb.insertBefore(b,hb.querySelector('[aria-label="Borrar esta pieza"]'));
  });
  /* en pies y pulgadas el cuadro ya lleva ' y ": el «(ft in)» del rótulo sobra y le quita lugar al número */
  Object.keys(pages).forEach(function(k){pages[k].forEach(function(n){
    var f=n.tagName==="LABEL"?n.firstChild:null;
    if(f&&f.nodeType===3&&/\s\(ft in\)\s*$/.test(f.nodeValue))f.nodeValue=f.nodeValue.replace(/\s\(ft in\)\s*$/,"");
  })});
  if(sel.kind==="sym"){var ro=selObj(),rb=ro?(ro.t==="tab"?tjRutaTab(ro):(tjRutaBox(ro)||ordCajaBox(ro))):null;if(rb)(pages.r||(pages.r=[])).unshift(rb)}
  /* «Mover» y las medidas, juntos en la primera página: salen al elegir la pieza, sin pestaña aparte */
  var fu=TJ_FU[sel.kind],fl="";
  if(fu){
    var fm=[],fn=0;
    fu.k.forEach(function(k){
      if(!pages[k]||!pages[k].length)return;
      if(fn++)fm.push(h("div",{class:"tjsep"}));                          // una raya fina entre las medidas y «Mover»
      pages[k].forEach(function(n){fm.push(n)});
      delete pages[k];
    });
    if(fm.length){pages.f=fm;fl=fu.n}
  }
  var keys=TJ_PG.filter(function(q){return pages[q[0]]&&pages[q[0]].length}),kind=sel.kind;
  if(!keys.length){box.classList.add("tj");return}
  var sk=kind+":"+sel.id;
  if(TJ.sk!==sk){TJ.sk=sk;delete TJ.pg[kind]}                           // otra pieza: abre en la primera página (con «Mover» a la vista)
  cur=TJ.pg[kind];if(!keys.some(function(q){return q[0]===cur}))cur=keys[0][0];
  var tabs=h("div",{class:"tjt",role:"tablist","aria-label":"Páginas de la tarjeta de la pieza"}),body=h("div",{class:"tjb"}),els={},btns={};
  function show(k,fromSwipe){
    cur=k;TJ.pg[kind]=k;
    keys.forEach(function(q){els[q[0]].classList.toggle("on",q[0]===k);btns[q[0]].classList.toggle("on",q[0]===k);btns[q[0]].setAttribute("aria-selected",q[0]===k?"true":"false")});
    if(btns[k]&&btns[k].scrollIntoView&&fromSwipe)try{btns[k].scrollIntoView({inline:"nearest",block:"nearest"})}catch(_){}
    ensureVisible();
  }
  keys.forEach(function(q){
    var nm=q[0]==="f"?fl:((q[0]==="m"&&kind==="sym")?"Tamaño":(q[0]==="p"&&kind==="wall"?"Material":q[1]));
    var b=h("button",{type:"button",class:"tjb1",role:"tab","data-pg":q[0],text:nm});
    b.addEventListener("click",function(){show(q[0])});
    tabs.appendChild(b);btns[q[0]]=b;
    var d=h("div",{class:"tjp","data-pg":q[0]});
    pages[q[0]].forEach(function(n){d.appendChild(n)});
    body.appendChild(d);els[q[0]]=d;
  });
  if(keys.length>1)box.appendChild(tabs);
  box.appendChild(body);
  box.classList.add("tj");
  show(cur);
  /* deslizar a los lados cambia de página */
  var p0=null;
  body.addEventListener("pointerdown",function(e){
    var tn=e.target&&e.target.tagName;
    p0=(tn==="INPUT"||tn==="SELECT"||tn==="TEXTAREA")?null:{x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  body.addEventListener("pointerup",function(e){
    if(!p0||e.pointerId!==p0.id){p0=null;return}
    var dx=e.clientX-p0.x,dy=e.clientY-p0.y;p0=null;
    if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.7&&keys.length>1){
      var ix=0;keys.forEach(function(q,n){if(q[0]===cur)ix=n});
      ix=clamp(ix+(dx<0?1:-1),0,keys.length-1);
      show(keys[ix][0],true);
    }
  });
  body.addEventListener("pointercancel",function(){p0=null});
}
