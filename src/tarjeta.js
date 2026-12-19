/* ================= TARJETA DE LA PIEZA, POR PÁGINAS (barra mínima del celular) =================
   Con la barra mínima, la tarjeta de una pieza elegida enseña una página a la vez, con pestañitas arriba (y se cambia de página
   deslizando el dedo a los lados): Pieza (tipo, nombre, datos), Medidas (o Tamaño en los símbolos), Mover (mover con medidas, a la pared,
   alinear y girar), Estilo (colores, letra, formas de flecha), Altura y Recorrido (circuito, interruptor y luces). Duplicar y Borrar
   quedan en el encabezado, con Atrás y Adelante de esa pieza. Lo de siempre (todo junto) sigue en las pantallas con las barras completas.
   Es solo otra forma de acomodar los mismos controles: se arma al terminar de armar la tarjeta, moviendo los mismos botones y campos. */
var TJ={pg:{}};
var TJ_PG=[["p","Pieza"],["m","Medidas"],["v","Mover"],["c","Estilo"],["h","Altura"],["r","Recorrido"]];
function tjWant(){return dockOn()&&TOOL==="select"&&!ms&&!cotaMode&&!alignMode&&!!selObj()}
/* a qué página va cada pedazo de la tarjeta */
function tjPage(c){
  var t=(c.textContent||"").replace(/\s+/g," ").trim(),cl=" "+(c.className||"")+" ",tn=c.tagName;
  if(cl.indexOf(" adjw ")>=0)return"v";
  if(cl.indexOf(" tsz ")>=0)return"m";
  if(cl.indexOf(" dcols ")>=0)return"c";
  if(cl.indexOf(" acts ")>=0)return"m";
  if(tn==="SELECT"||tn==="INPUT")return"p";
  if(tn==="LABEL"){
    if(/^(Altura|Antepecho)/.test(t))return"h";
    if(/^(Entrada|Desde el medidor|Transformador)/.test(t))return"p";
    return"m";
  }
  if(tn==="BUTTON"){
    if(/^Altura normal/.test(t))return"h";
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
  var R=circKind(o.t)&&o.on!==0?recResult():null;
  if(!R||!R.ok||!R.cOf[o.id])return null;
  var c=R.circuits[R.cOf[o.id]-1];if(!c)return null;
  var m=0,id=o.id,g=0,sg;
  while(id&&g++<300){            // sube de caja en caja hasta el tablero (su id es "")
    sg=null;c.segs.forEach(function(q){if(!sg&&q.b===id)sg=q});
    if(!sg)break;
    m+=sg.m;id=sg.a;
  }
  m+=(c.dm&&c.dm[o.id])||0;m+=c.pd||0;   // la bajada de la pieza y la del tablero
  return{c:c,m:m};
}
/* encuadra todo el recorrido del circuito arriba de la tarjeta y la barra, y prende la capa Recorrido si estaba oculta */
function tjVer(c){
  var pts=[],x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  c.segs.forEach(function(q){q.pts.forEach(function(p){pts.push(p)})});
  if(!c.root.remote)pts.push([c.root.px,c.root.py]);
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
  box.appendChild(mkBtn("Ver el recorrido","",function(){var s=selObj();var z=s?tjRuta(s):null;if(z)tjVer(z.c)},"Encuadrar todo el trayecto de este circuito, del tablero a sus salidas"));
  return box;
}
function tjBuild(){
  var box=$("insp");if(!box||box.hidden||!sel)return;
  var kids=[].slice.call(box.children),ti=null,pages={},late=[],cur,i,c,t,hb=null;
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
    t=(k.textContent||"").replace(/\s+/g," ").trim();
    if(k.tagName==="BUTTON"){
      if(t==="Duplicar"||t==="Borrar"){
        k.innerHTML=tjIcon(t==="Borrar"?"del":"dup");k.classList.add("ic");
        if(!k.getAttribute("aria-label"))k.setAttribute("aria-label",t==="Borrar"?"Borrar esta pieza":"Duplicar esta pieza");
        hb.appendChild(k);return;
      }
      if(/^Ajustar [▾▴]/.test(t)||k.classList.contains("szb")){box.removeChild(k);return}
    }
    if(k.classList.contains("ti")){box.removeChild(k);return}           // las notas largas: en la ayuda
    var pk=tjPage(k);(pages[pk]||(pages[pk]=[])).push(k);box.removeChild(k);
  });
  late.forEach(function(b){(pages.m||(pages.m=[])).push(b)});
  if(sel.kind==="sym"){var ro=selObj(),rb=ro?tjRutaBox(ro):null;if(rb)(pages.r||(pages.r=[])).unshift(rb)}
  var keys=TJ_PG.filter(function(q){return pages[q[0]]&&pages[q[0]].length}),kind=sel.kind;
  if(!keys.length){box.classList.add("tj");return}
  cur=TJ.pg[kind];if(!keys.some(function(q){return q[0]===cur}))cur=keys[0][0];
  var tabs=h("div",{class:"tjt",role:"tablist","aria-label":"Páginas de la tarjeta de la pieza"}),body=h("div",{class:"tjb"}),els={},btns={};
  function show(k,fromSwipe){
    cur=k;TJ.pg[kind]=k;
    keys.forEach(function(q){els[q[0]].classList.toggle("on",q[0]===k);btns[q[0]].classList.toggle("on",q[0]===k);btns[q[0]].setAttribute("aria-selected",q[0]===k?"true":"false")});
    if(btns[k]&&btns[k].scrollIntoView&&fromSwipe)try{btns[k].scrollIntoView({inline:"nearest",block:"nearest"})}catch(_){}
    ensureVisible();
  }
  keys.forEach(function(q){
    var nm=(q[0]==="m"&&kind==="sym")?"Tamaño":q[1];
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
