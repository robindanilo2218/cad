/* ================= INTERFAZ: vista, herramientas, toques y arrastres ================= */
var TOOL="select",sel=null,view={cx:430,cy:460,k:1},ptrs={},drag=null,gest=null,down=null;
var stage,svgEl,gDyn,gOv,rafId=0,listOn=false,calib=false,toastT=0,hintT=0;

var ICO={
  select:'<path d="M9 4v19l5-4.5 3.2 7.5 3.4-1.5-3.2-7.3 6.6-.4z" fill="#1d2742" stroke="#1d2742" stroke-width="1.2" stroke-linejoin="round"/>',
  multi:'<rect x="4" y="5" width="22" height="20" rx="2.5" fill="none" stroke="#1d2742" stroke-width="2" stroke-dasharray="4.5 3"/><rect x="9" y="10" width="6" height="6" rx="1" fill="#1d2742"/><rect x="16" y="16" width="6" height="6" rx="1" fill="#1d2742"/>',
  t120:'<circle cx="15" cy="15" r="7.2" fill="none" stroke="#d3202f" stroke-width="2.2"/><path d="M8.7 23.1L19.5 6M12.3 24.9L23.1 7.8" stroke="#d3202f" stroke-width="2" stroke-linecap="round"/>',
  t240:'<circle cx="15" cy="13" r="6.5" fill="none" stroke="#d3202f" stroke-width="2.2"/><path d="M9.5 20.4L18.7 4.7M13.2 22.2L22.4 6.6" stroke="#d3202f" stroke-width="2" stroke-linecap="round"/><text x="15" y="29.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#d3202f" font-family="system-ui,sans-serif">240</text>',
  luz:'<circle cx="15" cy="15" r="9" fill="none" stroke="#d3202f" stroke-width="2.2"/><path d="M15 6v18M6 15h18" stroke="#d3202f" stroke-width="2.2"/>',
  sw:'<text x="15" y="24.8" text-anchor="middle" font-size="29" font-weight="700" fill="#d3202f" font-family="Georgia,serif">$</text>',
  tab:'<rect x="5" y="8" width="20" height="14" fill="none" stroke="#d3202f" stroke-width="2.2"/><path d="M9 22l5-14M14 22l5-14M19 22l5-14" stroke="#d3202f" stroke-width="1.5"/>',
  win:'<rect x="3" y="11.5" width="24" height="7" fill="#2fa84a" fill-opacity=".5" stroke="#1f2fc2" stroke-width="2"/><path d="M3 8v14M27 8v14" stroke="#1f2fc2" stroke-width="2"/>',
  door:'<path d="M2 24h5M23 24h5" stroke="#1f2fc2" stroke-width="2.4" fill="none"/><path d="M7 24V8" stroke="#1f2fc2" stroke-width="2" fill="none"/><path d="M23 24A16 16 0 0 0 7 8" stroke="#1f2fc2" stroke-width="1.6" stroke-dasharray="3 2.5" fill="none"/>',
  room:'<path d="M4 6h22v18H4z" fill="#1f2fc2" fill-opacity=".1" stroke="#1f2fc2" stroke-width="2.2"/><path d="M9 15h12M9 19h8" stroke="#1f2fc2" stroke-width="2" stroke-linecap="round"/>',
  wall:'<path d="M3 10h24M3 20h24M3 10v10M27 10v10" stroke="#1f2fc2" stroke-width="2.2" fill="none"/>',
  dim:'<path d="M3 15h24M3 9v12M27 9v12M3 15l5-3M3 15l5 3M27 15l-5-3M27 15l-5 3" stroke="#1f2fc2" stroke-width="2" fill="none"/>',
  txt:'<text x="15" y="23" text-anchor="middle" font-size="21" font-weight="700" fill="#1f2fc2" font-family="Georgia,serif">Aa</text>',
  arrow:'<path d="M4 23C8 13 13 21 17 14C19 11 21 9 24 7" fill="none" stroke="#17a64f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.5 6.5L24.5 6.5L24.5 14.5" fill="none" stroke="#17a64f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
};
var TOOLS=[["select","Mover"],["multi","Varias"],["t120","Toma"],["t240","240 V"],["luz","Luz"],["sw","Interr."],["tab","Tablero"],["ac","AC"],["mas","Más"],null,["win","Ventana"],["door","Puerta"],["wall","Pared"],["room","Cuarto"],["dim","Medida"],["txt","Texto"],["arrow","Flecha"]];
var HINTS={t120:"Toca el plano para poner una toma",t240:"Toca el plano para poner una toma 240 V",luz:"Toca el plano para poner una luz",sw:"Toca el plano para poner un interruptor",tab:"Toca el plano para poner el tablero",win:"Toca una pared para poner una ventana",door:"Toca una pared para poner una puerta",room:"Toca dentro de un cuarto cerrado para ponerle nombre y ver su área y su pintura",wall:"Arrastra para dibujar la pared",dim:"Arrastra de un punto a otro para medir",txt:"Toca el plano para escribir una nota",arrow:"Arrastra de donde sale la flecha a donde apunta"};

function buildTools(){
  var nav=$("tools");nav.textContent="";
  TOOLS.forEach(function(t){
    if(!t){nav.appendChild(h("div",{class:"sep"}));return}
    var b=h("button",{type:"button",class:"tl"+(t[0]===TOOL?" on":""),"data-tool":t[0],"aria-label":t[1]});
    b.innerHTML='<svg viewBox="0 0 30 30" aria-hidden="true">'+ICO[t[0]]+'</svg><span>'+t[1]+'</span>';
    if(tkSuf(t[0]))b.title=t[1]+tkSuf(t[0]);              // en el ordenador, al pasar el cursor se ve su tecla («Pared (W o P)»)
    b.addEventListener("click",function(){if(t[0]==="mas")openPalette();else setTool(t[0])});
    nav.appendChild(b);
  });
}
var TOOLLAYER={t120:"sym",t240:"sym",luz:"sym",sw:"sym",tab:"sym",win:"win",door:"win",wall:"wall",room:"room",dim:"dim",txt:"txt",arrow:"fle"};
function setTool(k){
  if(detAct()&&!/^(select|multi|txt|dim|arrow|med|pan)$/.test(k)){toast("Esta hoja es un detalle: sale sola de su nivel. Para dibujar, ve al nivel.","Ir al nivel",detIr);k="select"}
  dkqTool(k);TOOL=k;cancelAlign();imanHover=null;lupaHide();fanNote(k);lgReset(1);
  var tl=TOOLLAYER[k];
  if(tl&&(LAY.lock[tl]||LAY.hide[tl])){LAY.lock[tl]=0;LAY.hide[tl]=0;layersChanged();toast("Capa «"+layerName(tl)+"» activada para poder poner")}
  var bs=$("tools").querySelectorAll(".tl");
  for(var i=0;i<bs.length;i++)bs[i].classList.toggle("on",bs[i].getAttribute("data-tool")===k);
  refreshMasBtn();
  if(k==="multi"){
    /* lo que estaba elegido pasa a ser la primera pieza del conjunto */
    if(sel&&!ms)ms={items:[{kind:sel.kind,id:sel.id}],g:null};
    sel=null;msSyncG();
  }else if(k!=="select"){sel=null;ms=null}
  renderInsp();
  setHint(lgHint(k));
  panSync();
  renderOverlay();
}
function setHint(t,ms){
  var e=$("hint");clearTimeout(hintT);
  if(!t){e.hidden=true;return}
  e.textContent=t;e.hidden=false;
  if(ms)hintT=setTimeout(function(){if(e.textContent===t)e.hidden=true},ms);
}
var toastCasa=null;
function toast(msg,act,fn){
  var t=$("toast");
  /* dentro de una pantalla completa (ambientes, pared, modelos…) el aviso se muestra encima, abajo */
  if(!toastCasa)toastCasa=t.parentNode;
  if(sdOpen){if(t.parentNode!==document.body)document.body.appendChild(t);t.classList.add("sobre")}
  else{if(t.parentNode!==toastCasa)toastCasa.appendChild(t);t.classList.remove("sobre")}
  t.textContent="";t.appendChild(document.createTextNode(msg));
  if(act){var b=h("button",{type:"button",text:act});b.addEventListener("click",function(){t.hidden=true;fn()});t.appendChild(b)}
  t.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){t.hidden=true},act?4200:2600);
}

/* ---------- vista (zoom y desplazamiento) ---------- */
function stageRect(){return stage.getBoundingClientRect()}
function toWorld(cx,cy){var r=stageRect();return{x:view.cx+(cx-r.left-r.width/2)/view.k,y:view.cy+(cy-r.top-r.height/2)/view.k}}
function kLimits(){var r=stageRect(),b=mosBox();return[Math.min(r.width/(b.w+40),r.height/(b.h+40))*.85,8]}
function clampView(){
  var r=stageRect(),kl=kLimits(),b=mosBox();view.k=clamp(view.k,kl[0],kl[1]);
  var hw=r.width/view.k/2,hh=r.height/view.k/2,m=80/view.k;
  view.cx=clamp(view.cx,b.x0+m-hw,b.x1-m+hw);view.cy=clamp(view.cy,b.y0+m-hh,b.y1-m+hh);
}
function applyView(){
  var r=stageRect();if(!r.width||!r.height)return;
  var vw=r.width/view.k,vh=r.height/view.k;
  svgEl.setAttribute("viewBox",(view.cx-vw/2).toFixed(2)+" "+(view.cy-vh/2).toFixed(2)+" "+vw.toFixed(2)+" "+vh.toFixed(2));
  wallFineSync();symZoomSync();snSync();homeSync();miniSync();
}
/* El contorno de las paredes y las rayas de puertas, ventanas y muebles se quedan finos: al acercar no engordan (a lo sumo PARED_PX en la pantalla).
   El grueso de la pared sí crece, que es su medida real. Solo cambia la pantalla: el PDF y la impresión salen igual. */
var PARED_PX=1.8;
function wallFineSync(){
  var w=Math.min(WLW,PARED_PX/view.k);        // el contorno se queda centrado donde estaba: así no se abren huecos en puertas y esquinas
  svgEl.style.setProperty("--wlw",w.toFixed(3)+"px");
  svgEl.classList.toggle("zfino",view.k>1);
}
/* «me salí de la hoja»: en la pantalla se ve menos de la mitad de lo que podría verse del papel (de ancho o de alto) */
function viewLost(){
  var r=stageRect();if(!r.width||!r.height)return false;
  var vw=r.width/view.k,vh=r.height/view.k,x0=view.cx-vw/2,y0=view.cy-vh/2,b=mosBox();
  var ox=Math.min(x0+vw,b.x1)-Math.max(x0,b.x0),oy=Math.min(y0+vh,b.y1)-Math.max(y0,b.y0);
  return ox<.5*Math.min(b.w,vw)||oy<.5*Math.min(b.h,vh);
}
/* ---------- traer el dibujo a la hoja ----------
   El botón del 0,0 solo mueve la vista. Si parte del dibujo quedó fuera del papel, el mismo botón mueve TODO el dibujo
   junto (paredes, piezas, textos, medidas y la foto de fondo) lo justo para que quepa, sin tener que moverlo pieza por pieza. */
function dibujoFuera(){
  if(!S||!S.nodes)return null;
  if(!Object.keys(S.nodes).length&&!S.syms.length&&!S.txts.length&&!S.dims.length&&!(S.pipes&&S.pipes.length))return null;
  var b=planBox(0,0,0,true),T=1.5,mx=36,mt=44,mb=36;      // el terreno no cuenta: puede salirse del papel
  if(b.x0>=-T&&b.y0>=-T&&b.x1<=PW+T&&b.y1<=PH+T)return null;
  var w=b.x1-b.x0,hh=b.y1-b.y0,dx=0,dy=0;
  if(w>PW-2*mx||b.x0<mx)dx=mx-b.x0;else if(b.x1>PW-mx)dx=PW-mx-b.x1;
  if(hh>PH-mt-mb||b.y0<mt)dy=mt-b.y0;else if(b.y1>PH-mb)dy=PH-mb-b.y1;
  return{dx:r1(dx),dy:r1(dy),fits:w<=PW-2*mx&&hh<=PH-mt-mb,box:b};
}
/* fine: sin redondear a 0,1 px (lo usa el cambio de escala de la hoja, para no perder precisión) */
function moveAll(dx,dy,fine){
  var R=fine?function(v){return Math.round(v*1000)/1000}:r1;
  Object.keys(S.nodes).forEach(function(k){var n=S.nodes[k];n.x=R(n.x+dx);n.y=R(n.y+dy)});
  S.syms.forEach(function(s){s.x=R(s.x+dx);s.y=R(s.y+dy)});
  S.txts.forEach(function(t){if(t.ch)return;t.x=R(t.x+dx);t.y=R(t.y+dy)});   // los textos de la hoja (título, notas, firma) se quedan donde están
  S.dims.forEach(function(d){d.x1=R(d.x1+dx);d.y1=R(d.y1+dy);d.x2=R(d.x2+dx);d.y2=R(d.y2+dy)});
  rooms().forEach(function(r){r.x=R(r.x+dx);r.y=R(r.y+dy)});
  trPuntos(function(p){return[R(p[0]+dx),R(p[1]+dy)]});
  objsList().forEach(function(o){o.x=R(o.x+dx);o.y=R(o.y+dy)});
  (S.pipes||[]).forEach(function(q){q.x1=R(q.x1+dx);q.y1=R(q.y1+dy);q.x2=R(q.x2+dx);q.y2=R(q.y2+dy)});
  terrShift(dx,dy);
  var f=fondoAct();if(f&&f.g){f.g.x=R(f.g.x+dx);f.g.y=R(f.g.y+dy)}   // la foto de fondo se va con el dibujo, para seguir alineada
}
function traerDibujo(){
  var m=dibujoFuera();
  if(!m){goOrigin();toast("Todo el dibujo ya está dentro de la hoja");return}
  sel=null;ms=null;cotaMode=null;
  moveAll(m.dx,m.dy);commit();showTab("plan");goOrigin();renderInsp();
  toast(m.fits?"Dibujo traído a la hoja":"El dibujo es más grande que la hoja: lo puse desde la esquina 0,0. Agranda el papel en «Hojas y tamaño del papel».","Deshacer",undo);
}
/* el botón 0,0 avisa cuando hay dibujo fuera de la hoja y entonces trae el dibujo; si no, lleva la vista al 0,0 */
function homeSync(){
  var zh=$("zHome");if(!zh)return;
  var out=!!dibujoFuera();
  zh.classList.toggle("lost",out||viewLost());zh.classList.toggle("fuera",out);
  var tt=(out?"Traer el dibujo a la hoja":"Volver al punto 0,0 de la hoja")+tkSuf("origen");      // la tecla Inicio hace lo mismo que este botón
  if(zh.title!==tt){
    zh.title=tt;
    zh.setAttribute("aria-label",out?"Traer el dibujo a la hoja: mueve todo lo dibujado junto para que quede dentro del papel":"Volver al punto 0,0 de la hoja (esquina de arriba a la izquierda) y ver la hoja entera");
  }
}
function homeTap(){if(dibujoFuera())traerDibujo();else goOrigin()}
/* botón del punto 0,0: se ve la hoja entera con su esquina 0,0 (arriba a la izquierda) arriba a la izquierda de la pantalla */
function goOrigin(){
  var r=stageRect();if(!r.width||!r.height)return;
  if(mosOn()){var c0=mos.cols;mosDirPick();mosFit(10);if(mos.cols!==c0)render();return}   // se vuelve a elegir cómo acomodarlas para esta pantalla      // varias hojas a la vez: se ven todas
  var pad=10;
  view.k=Math.min(r.width/(PW+pad*2),r.height/(PH+pad*2));
  view.cx=r.width/view.k/2-pad;view.cy=r.height/view.k/2-pad;
  clampView();applyView();renderOverlay();
}
function zoomAt(f,sx,sy){
  var r=stageRect(),w0=sx==null?{x:view.cx,y:view.cy}:toWorld(sx,sy),kl=kLimits(),k2=clamp(view.k*f,kl[0],kl[1]);
  var px=sx==null?0:(sx-r.left-r.width/2),py=sy==null?0:(sy-r.top-r.height/2);
  view.k=k2;view.cx=w0.x-px/k2;view.cy=w0.y-py/k2;
  clampView();applyView();renderOverlay();
}
/* lo que ocupa lo dibujado. Con f, cx y cy: lo que ocuparía si se escalara f veces desde ese punto (lo que no escala, como el grueso de pared, no cambia) */
function planBox(f,cx,cy,sinTerr){
  if(!f&&detAct())return{x0:0,y0:0,x1:PW,y1:PH};     // una hoja de detalle se mira entera: su lámina llena el papel
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  function add(x,y,m){if(f){x=cx+(x-cx)*f;y=cy+(y-cy)*f}m=m||0;x0=Math.min(x0,x-m);y0=Math.min(y0,y-m);x1=Math.max(x1,x+m);y1=Math.max(y1,y+m)}
  Object.keys(S.nodes).forEach(function(k){add(S.nodes[k].x,S.nodes[k].y,WH)});
  S.syms.forEach(function(s){add(s.x,s.y,16)});
  S.dims.forEach(function(d){add(d.x1,d.y1,34);add(d.x2,d.y2,34)});   // 34: lo que ocupa el número de la medida
  S.txts.forEach(function(t){if(!t.ch)add(t.x,t.y,t.sz)});
  (S.pipes||[]).forEach(function(q){add(q.x1,q.y1,8);add(q.x2,q.y2,8)});
  if(!sinTerr)terrBoxAdd(add);
  if(x0>x1)return{x0:80,y0:120,x1:800,y1:780,vacio:true};
  return{x0:x0,y0:y0,x1:x1,y1:y1};
}
function fitBox(b,pad){
  var r=stageRect();if(!r.width)return;
  pad=pad==null?22:pad;
  view.k=Math.min(r.width/(b.x1-b.x0+pad*2),r.height/(b.y1-b.y0+pad*2));
  view.cx=(b.x0+b.x1)/2;view.cy=(b.y0+b.y1)/2;
  clampView();applyView();renderOverlay();
}

/* deja la caja (en unidades de hoja) a la vista, con un poco de aire */
function verCaja(x0,y0,x1,y1){fitBox({x0:x0,y0:y0,x1:x1,y1:y1},Math.max(40,.12*Math.max(x1-x0,y1-y0)))}
/* si la caja no se ve entera en la pantalla, se muestra la hoja entera */
function verSiFuera(x0,y0,x1,y1){
  var r=stageRect();if(!r.width||!r.height)return;
  var hw=r.width/view.k/2,hh=r.height/view.k/2;
  if(x0<view.cx-hw||x1>view.cx+hw||y0<view.cy-hh||y1>view.cy+hh)goOrigin();
}

/* ---------- dibujo en pantalla ---------- */
function render(){
  if(!gDyn)return;
  gDyn.textContent="";TXSINK=null;symReset();
  fondoSync();layBadge();homeSync();gridSync();lockSync();
  mosDraw(gDyn);                       // las otras hojas, una al lado de la de trabajo
  drawPlan(gDyn,true);
  renderOverlay();
  syncInsp();
  miniSync();
  lzPill();
}
function schedule(){if(rafId)return;rafId=requestAnimationFrame(function(){rafId=0;render()})}
function selObj(){
  if(!sel)return null;
  var a={sym:S.syms,win:S.wins,wall:S.walls,txt:S.txts,dim:S.dims,obj:S.objs,pipe:S.pipes,ter:S.terr}[sel.kind];
  return a?byId(a,sel.id):null;
}
function selMid(){
  if(ms){var mb=bboxOf(anchorPts());return mb&&{x:(mb.x0+mb.x1)/2,y:(mb.y0+mb.y1)/2}}
  var o=selObj();if(!o)return null;
  if(sel.kind==="sym"||sel.kind==="txt"||sel.kind==="obj")return{x:o.x,y:o.y};
  if(sel.kind==="wall"){var g=wallGeom(o);return g&&{x:(g.A.x+g.B.x)/2,y:(g.A.y+g.B.y)/2}}
  if(sel.kind==="win"){var s=winSpan(o);return s&&{x:(s.x1+s.x2)/2,y:(s.y1+s.y2)/2}}
  if(sel.kind==="dim"||sel.kind==="pipe")return{x:(o.x1+o.x2)/2,y:(o.y1+o.y2)/2};
  if(sel.kind==="ter"){var tc=terrCentro(o.pts);return{x:tc.x,y:tc.y}}
  return null;
}
/* marca de una punta: un aro hueco, sin relleno ni punto al centro, para ver exactamente dónde termina lo que agarras.
   u = lo que mide un píxel de pantalla en el dibujo; gr = grueso del aro en píxeles */
function aroPunta(g,x,y,r,u,col,gr){
  gr=gr||2.2;
  el(g,"circle",{cx:x,cy:y,r:r,fill:"none",stroke:"#fff","stroke-width":(gr+2)*u,"stroke-opacity":.8});
  el(g,"circle",{cx:x,cy:y,r:r,fill:"none",stroke:col||SELC,"stroke-width":gr*u});
}
function handlePts(){
  var o=selObj();if(!o)return[];
  if(sel.kind==="ter")return terrHandles(o);
  if(sel.kind==="wall"){var g=wallGeom(o);return g?[{h:"a",x:g.A.x,y:g.A.y},{h:"b",x:g.B.x,y:g.B.y}]:[]}
  if(sel.kind==="win"){var s=winSpan(o);return s?[{h:"s",x:s.x1,y:s.y1},{h:"e",x:s.x2,y:s.y2}]:[]}
  if(sel.kind==="dim"||sel.kind==="pipe"){
    var hp=[{h:"1",x:o.x1,y:o.y1},{h:"2",x:o.x2,y:o.y2}];
    if(sel.kind==="dim"&&o.ar){var bp=arBendPt(o);hp.push({h:"c",x:bp.x,y:bp.y,bend:1})}   // la de en medio dobla la flecha
    return hp;
  }
  return[];
}
function pill(g,x,y,s){
  var k=view.k,fs=12.5/k,w=(s.length*7.2+12)/k,hh=21/k;
  el(g,"rect",{x:x-w/2,y:y-hh/2,width:w,height:hh,rx:hh/2,fill:"#1d2742","fill-opacity":.9});
  var t=el(g,"text",{x:x,y:y+fs*.36,"font-size":fs,"text-anchor":"middle"},s);
  t.style.fontFamily="system-ui,sans-serif";t.style.fill="#fff";
}
/* la marca de una pieza elegida; con multi=true no se dibujan las medidas de pared y ventana */
function selMark(sk,o,multi){
  var k=view.k;
  if(sk==="sym"){
    el(gOv,"circle",{cx:o.x,cy:o.y,r:Math.max(symHalf(o)+6/k,13/k),fill:SELC,"fill-opacity":.14,stroke:SELC,"stroke-width":2.2/k,"stroke-dasharray":(5/k)+" "+(4/k)});
    /* el punto exacto de la pieza: una cruz fina en su centro, que no cambia con el tamaño del dibujo */
    snMark(o);
    var cz=6/k;
    el(gOv,"path",{d:"M"+(o.x-cz)+" "+o.y+"H"+(o.x+cz)+"M"+o.x+" "+(o.y-cz)+"V"+(o.y+cz),fill:"none",stroke:SELC,"stroke-width":1.4/k,"stroke-linecap":"round"});
    if(!multi&&o.t==="tab")tfMark(o);
  }else if(sk==="txt"){
    var w=textW(o.s,o.sz,!!o.hand),x0=o.an==="middle"?-w/2:(o.an==="end"?-w:0),pd=4;
    var r=el(gOv,"rect",{x:x0-pd,y:-o.sz*.85-pd,width:w+pd*2,height:o.sz*1.15+pd*2,rx:3,fill:SELC,"fill-opacity":.12,stroke:SELC,"stroke-width":1.8/k,"stroke-dasharray":(5/k)+" "+(4/k)});
    r.setAttribute("transform","translate("+o.x+" "+o.y+") rotate("+(o.rot||0)+")");
  }else if(sk==="wall"){
    var g=wallGeom(o);
    if(g){
      el(gOv,"line",{x1:g.A.x,y1:g.A.y,x2:g.B.x,y2:g.B.y,stroke:SELC,"stroke-width":wallT()+9,"stroke-opacity":.28,"stroke-linecap":"round"});
      if(!multi){pill(gOv,(g.A.x+g.B.x)/2+g.nx*(cotaHalf()+16/k),(g.A.y+g.B.y)/2+g.ny*(cotaHalf()+16/k),lenText(g.L)+" · "+angTxt(angOf(o))+"°");angMarks(g)}
    }
  }else if(sk==="win"){
    var s=winSpan(o);
    if(s){
      el(gOv,"line",{x1:s.x1,y1:s.y1,x2:s.x2,y2:s.y2,stroke:SELC,"stroke-width":wallT()+9,"stroke-opacity":.3,"stroke-linecap":"butt"});
      if(!multi)pill(gOv,(s.x1+s.x2)/2+s.nx*(cotaHalf()+16/k),(s.y1+s.y2)/2+s.ny*(cotaHalf()+16/k),lenText(s.len));
    }
  }else if(sk==="dim"&&o.ar){
    arMark(o,multi);
  }else if(sk==="dim"){
    el(gOv,"line",{x1:o.x1,y1:o.y1,x2:o.x2,y2:o.y2,stroke:SELC,"stroke-width":6,"stroke-opacity":.3,"stroke-linecap":"round"});
    if(!multi)dimMarks(o);
  }else if(sk==="obj"){
    objMark(o,multi);
  }else if(sk==="pipe"){
    pipeMark(o,multi);
  }else if(sk==="ter"){
    terrMark(o);
  }
}
function renderOverlay(){
  if(!gOv)return;
  gOv.textContent="";
  var k=view.k;
  el(gOv,"rect",{x:0,y:0,width:PW,height:PH,fill:"none",stroke:"rgba(20,30,50,.38)","stroke-width":1/k});
  mosMark(k);
  if(fdEdit)fondoOverlay(gOv);
  if(drag&&drag.kind==="newwall"&&drag.b){
    el(gOv,"line",{x1:drag.a.x,y1:drag.a.y,x2:drag.b.x,y2:drag.b.y,stroke:SELC,"stroke-width":wallT(),"stroke-opacity":.5,"stroke-linecap":"square"});
    aroPunta(gOv,drag.a.x,drag.a.y,8/k,1/k);aroPunta(gOv,drag.b.x,drag.b.y,8/k,1/k);
    var Lm=dist(drag.a.x,drag.a.y,drag.b.x,drag.b.y);
    if(Lm>8||LG.on)pill(gOv,(drag.a.x+drag.b.x)/2,(drag.a.y+drag.b.y)/2-18/k,lgTxt(lenText(Lm)));
  }
  if(drag&&drag.kind==="newdim"){
    if(drag.b&&drag.ar){
      if(dist(drag.a.x,drag.a.y,drag.b.x,drag.b.y)>=4)arPreview(drag.a,drag.b);
      if(LG.on)pill(gOv,(drag.a.x+drag.b.x)/2,(drag.a.y+drag.b.y)/2-18/k,lgTxt(""));
    }else if(drag.b){
      el(gOv,"line",{x1:drag.a.x,y1:drag.a.y,x2:drag.b.x,y2:drag.b.y,stroke:SELC,"stroke-width":2/k});
      var Ld=dist(drag.a.x,drag.a.y,drag.b.x,drag.b.y);
      if(Ld>8||LG.on)pill(gOv,(drag.a.x+drag.b.x)/2,(drag.a.y+drag.b.y)/2-18/k,lgTxt(lenText(Ld)));
    }
    magMark(drag.a,!drag.b);magMark(drag.b,true);
  }
  if(drag&&drag.kind==="newpipe")pipeDragMark(drag);
  lgGhost(gOv,k);
  if(drag&&drag.kind==="pipeend")pipeSnapMark(drag.mag);
  if(drag&&drag.kind==="tvert")terrDragMark(drag);
  if(drag&&drag.kind==="dimend")magMark(drag.mag,true);
  if(drag)ejDraw(gOv,drag,1/k,false);
  if(imanHover&&(TOOL==="dim"||TOOL==="arrow")&&!drag)magMark(imanHover,true);
  if(drag&&drag.kind==="marquee"&&drag.b){
    (drag.hot||[]).forEach(function(it){var ho=objOf(it.kind,it.id);if(ho)selMark(it.kind,ho,true)});
    el(gOv,"rect",{x:Math.min(drag.a.x,drag.b.x),y:Math.min(drag.a.y,drag.b.y),width:Math.abs(drag.b.x-drag.a.x),height:Math.abs(drag.b.y-drag.a.y),fill:SELC,"fill-opacity":.1,stroke:SELC,"stroke-width":1.6/k,"stroke-dasharray":(6/k)+" "+(4/k)});
  }
  if(cotaMode){drawCotaGuides();return}
  if(ms){drawMultiOverlay();return}
  var o=selObj();if(!o){toqMark();return}
  selMark(sel.kind,o,false);
  handlePts().forEach(function(p){
    if(p.mid){terrPlusMark(p);return}
    if(p.bend){var br=9/k;el(gOv,"path",{d:"M"+p.x+" "+(p.y-br)+"L"+(p.x+br)+" "+p.y+"L"+p.x+" "+(p.y+br)+"L"+(p.x-br)+" "+p.y+"Z",fill:SELC,stroke:"#fff","stroke-width":2.2/k,"stroke-linejoin":"round"});return}
    aroPunta(gOv,p.x,p.y,12.5/k,1/k,SELC,2.4);
  });
  if(drag&&drag.kind==="move"&&drag.k==="obj")pimMarca(gOv,drag);      // guías, lo que quedó tocando y lo libre a cada lado
}

/* ---------- selección ---------- */
function fixSel(){if(sel&&!selObj())sel=null;fixMs()}
function selectObj(o,noScroll){
  cancelAlign();
  var q=o&&objOf(o.kind,o.id),lk=!!(q&&q.lk);       // una pieza bloqueada no queda elegida: sale su tarjeta para soltarla
  sel=o&&!lk?{kind:o.kind,id:o.id}:null;ms=null;calib=false;TOQ=lk?{t:"lk",kind:o.kind,id:o.id}:null;
  renderOverlay();renderInsp();
  if(o&&!noScroll)ensureVisible();
}
function ensureVisible(){
  var m=selMid();if(!m)return;
  var r=stageRect(),bx=$("insp"),ih=bx.hidden?0:bx.offsetHeight+16,sy=(m.y-view.cy)*view.k+r.height/2,lim=r.height-ih-30;
  if(sy>lim){view.cy+=(sy-lim)/view.k;clampView();applyView();renderOverlay()}
}

/* ---------- qué hay bajo el dedo ---------- */
function txtLocal(t,p){
  var dx=p.x-t.x,dy=p.y-t.y;
  if(t.rot){var a=t.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a);var rx=dx*c+dy*s,ry=-dx*s+dy*c;dx=rx;dy=ry}
  return{x:dx,y:dy};
}
function hitTxt(t,p,pad){
  var q=txtLocal(t,p),w=textW(t.s,t.sz,!!t.hand),x0=t.an==="middle"?-w/2:(t.an==="end"?-w:0);
  return q.x>=x0-pad&&q.x<=x0+w+pad&&q.y>=-t.sz*.85-pad&&q.y<=t.sz*.3+pad;
}
function dimLabelHit(d,p,pad){
  if(!d.s)return false;
  var q=dimLabelPos(d),sz=d.sz||16,w=textW(d.s,sz,!!d.ar),x0=q.an==="middle"?q.x-w/2:(q.an==="end"?q.x-w:q.x),y0=q.y;
  return p.x>=x0-pad&&p.x<=x0+w+pad&&p.y>=y0-sz*.85-pad&&p.y<=y0+sz*.3+pad;
}
function pickHandle(p){
  var r=Math.max(13,20/view.k),best=null,bd=r;
  handlePts().forEach(function(q){var d=dist(p.x,p.y,q.x,q.y);if(d<=bd){bd=d;best=q}});
  return best;
}
function layerOn(k,any){return!LAY.hide[k]&&(any||!LAY.lock[k])}
/* la capa de una pieza: casi siempre es su tipo; las cajas de registro (símbolos) tienen la suya */
function objLayer(kind,id){
  if(kind==="sym"){var o=symById(id);return o?symLay(o.t):"sym"}
  if(kind==="pipe"){var po=objOf("pipe",id);return pipeLay(po)}
  if(kind==="dim"){var dd=objOf("dim",id);return dd&&dd.ar?"fle":"dim"}
  if(kind==="txt"){var tx=objOf("txt",id);return tx&&tx.ch?"tit":"txt"}
  return kind;
}
function pickObj(p,any){
  var k=view.k,i,o,d,bd,best=snHit(p,any);   // la burbuja de un símbolo que no cabía es el símbolo
  if(best)return best;
  /* cada símbolo se toca dentro de su dibujo (más un margen para el dedo): uno chico deja poner otro muy cerca */
  bd=1e9;
  for(i=0;i<S.syms.length;i++){
    o=S.syms[i];if(!objOn("sym",o,any))continue;
    d=dist(p.x,p.y,o.x,o.y);if(d<=symHitR(o)&&d<=bd){bd=d;best={kind:"sym",id:o.id}}
  }
  if(best)return best;
  var pad=Math.max(3,6/k);
  for(i=S.txts.length-1;i>=0;i--)if(objOn("txt",S.txts[i],any)&&hitTxt(S.txts[i],p,pad))return{kind:"txt",id:S.txts[i].id};   // el título de la hoja tiene su capa («Título»)
  var tl=Math.max(8,13/k);
  if(layerOn("dim",any)){
    bd=tl;
    for(i=0;i<S.dims.length;i++){o=S.dims[i];if(o.ar||!grpOn(o,any))continue;d=distSeg(p.x,p.y,o.x1,o.y1,o.x2,o.y2).d;if(dimLabelHit(o,p,pad))d=Math.min(d,1);if(d<=bd){bd=d;best={kind:"dim",id:o.id}}}
    if(best)return best;
  }
  if(layerOn("fle",any)){
    bd=tl;
    for(i=0;i<S.dims.length;i++){o=S.dims[i];if(!o.ar||!grpOn(o,any))continue;d=Math.max(0,arDist(o,p)-arW(o)/2);if(dimLabelHit(o,p,pad))d=Math.min(d,1);if(d<=bd){bd=d;best={kind:"dim",id:o.id}}}
    if(best)return best;
  }
  if(S.pipes&&S.pipes.length){best=pipePick(p,any);if(best)return best}
  if(layerOn("win",any)){
    bd=Math.max(WH+3,tl*.8);
    for(i=0;i<S.wins.length;i++){if(!grpOn(S.wins[i],any))continue;var s=winSpan(S.wins[i]);if(!s)continue;d=distSeg(p.x,p.y,s.x1,s.y1,s.x2,s.y2).d;if(d<=bd){bd=d;best={kind:"win",id:S.wins[i].id}}}
    if(best)return best;
  }
  if(layerOn("wall",any)){
    bd=Math.max(WH+3,tl*.8);
    for(i=0;i<S.walls.length;i++){if(!grpOn(S.walls[i],any))continue;var g=wallGeom(S.walls[i]);if(!g)continue;d=distSeg(p.x,p.y,g.A.x,g.A.y,g.B.x,g.B.y).d;if(d<=bd){bd=d;best={kind:"wall",id:S.walls[i].id}}}
  }
  if(!best)best=objPick(p,any);
  if(!best)best=terrPick(p,any);       // el terreno, lo último: no estorba a nada de lo que lleva encima
  return best;
}
function snapPt(p,ex){
  var tol=clamp(12/view.k,4,16),x=snapTo(p.x,5),y=snapTo(p.y,5),best=null,bd=tol,k,n,gx=null,gy=null,bx=tol*.7,by=bx,dd;
  for(k in S.nodes){if(k===ex)continue;n=S.nodes[k];var d=dist(p.x,p.y,n.x,n.y);if(d<bd){bd=d;best=n}}
  if(best)return{x:best.x,y:best.y,magnet:true};
  for(k in S.nodes){
    if(k===ex)continue;n=S.nodes[k];
    dd=Math.abs(p.x-n.x);if(dd<bx){bx=dd;gx=n}
    dd=Math.abs(p.y-n.y);if(dd<by){by=dd;gy=n}
  }
  if(gx)x=gx.x;if(gy)y=gy.y;
  /* gx, gy: la esquina con la que se alineó la x o la y (de ahí sale la línea guía) */
  return{x:x,y:y,gx:gx?{x:gx.x,y:gx.y}:null,gy:gy?{x:gy.x,y:gy.y}:null};
}
function snapEnd(a,p){
  var q=snapPt(p);
  if(q.magnet)return q;
  var dx=q.x-a.x,dy=q.y-a.y;
  if(Math.abs(dy)<Math.abs(dx)*.14){q.y=a.y;q.gy=null}else if(Math.abs(dx)<Math.abs(dy)*.14){q.x=a.x;q.gx=null}
  return q;
}

/* ---------- toques y arrastres ---------- */
function startMove(kind,obj,p){
  if(kind==="sym"||kind==="txt"||kind==="obj")return{kind:"move",k:kind,o:obj,ox:obj.x-p.x,oy:obj.y-p.y,step:kind==="txt"?2:5};
  if(kind==="win"){var s=winSpan(obj);return{kind:"winmove",o:obj,grab:(p.x-s.g.A.x)*s.ux+(p.y-s.g.A.y)*s.uy-s.off}}
  if(kind==="wall"){var g=wallGeom(obj);return{kind:"wallmove",o:obj,g:g,A0:{x:g.A.x,y:g.A.y},B0:{x:g.B.x,y:g.B.y},p0:p,s0:cloneGeo()}}
  if(kind==="dim")return{kind:"dimmove",o:obj,p0:p,s:{x1:obj.x1,y1:obj.y1,x2:obj.x2,y2:obj.y2}};
  if(kind==="pipe")return{kind:"pipemove",o:obj,p0:p,s:{x1:obj.x1,y1:obj.y1,x2:obj.x2,y2:obj.y2}};
  if(kind==="ter")return terrMoveStart(obj,p);
  return{kind:"pan"};
}
function cloneGeo(){return JSON.parse(JSON.stringify({nodes:S.nodes,wins:S.wins}))}
function restoreGeo(s0){var c=JSON.parse(JSON.stringify(s0));S.nodes=c.nodes;S.wins=c.wins}
function panDrag(tapDeselect){return{kind:"pan",c0:{cx:view.cx,cy:view.cy},tapDeselect:!!tapDeselect}}
function onDown(e){
  var p=toWorld(e.clientX,e.clientY);
  down={x:e.clientX,y:e.clientY,p:p,moved:false,habia:!!(sel||ms||(TOQ&&TOQ.t==="lk"))};drag=null;lgReset();
  if(e.pointerType==="mouse"&&(e.button===1||e.button===2)){drag=panDrag(false);if(e.button===2)drag.rc=true;return}
  if(fdEdit){drag=fondoDown(p);return}
  if(alignMode){drag={kind:"alignpick",c0:{cx:view.cx,cy:view.cy}};return}
  /* varias hojas a la vez: sobre otra hoja, arrastrar mueve la vista y tocar la vuelve la hoja de trabajo (como tocar su pestaña) */
  var mj=mosHit(p);
  if(mj!==-1){drag=panDrag(false);drag.mosTap=mj;return}
  if(TOOL==="select"){
    var hd=pickHandle(p);
    if(hd){
      var o0=selObj();
      if(sel.kind==="wall"){drag={kind:"node",id:hd.h==="a"?o0.a:o0.b,s0:cloneGeo()};if(afOn())drag.lk=afWallLine(o0,hd.h)}
      else if(sel.kind==="win")drag={kind:"winend",o:o0,h:hd.h};
      else if(sel.kind==="dim"&&hd.h==="c")drag={kind:"arbend",o:o0,sh0:arSh(o0)};
      else if(sel.kind==="dim"){drag={kind:"dimend",o:o0,h:hd.h,sync:dimSynced(o0)};if(afOn()&&!o0.ar)drag.lk=afDimLine(o0,hd.h)}
      else if(sel.kind==="pipe")drag={kind:"pipeend",o:o0,h:hd.h};
      else if(sel.kind==="ter")drag=terrHandleDown(o0,hd);
      return;
    }
    var o=pickObj(p);
    if(o&&roomNameWins(o,p))o=null;                 // el nombre del ambiente manda sobre el mueble o la lámpara que lo tapan
    /* con varias elegidas, arrastrar una de ellas las mueve todas; tocarla (sin arrastrar) la deja sola */
    if(o&&ms&&msHas(o)){drag=startMultiMove(p,o);return}
    if(o){
      var was=sel&&sel.kind===o.kind&&sel.id===o.id;
      /* con el dedo, una pieza que no estaba elegida no se toma al instante: un dedo solo desplaza el plano
         y para tomarla hay que mantenerla presionada (así no se eligen piezas sin querer al desplazarse) */
      if(e.pointerType==="touch"&&!was){drag=holdDrag(o,e);return}
      /* una pieza de un grupo elige todo el grupo (salvo que ya estuviera elegida sola) */
      var gs=was?null:groupSet(o);
      if(gs){selectMulti(gs,true);drag=startMultiMove(p,o);drag.fresh=true;return}
      selectObj(o,true);
      if(o.kind==="sym"||o.kind==="txt"||o.kind==="win"||o.kind==="obj"||was)drag=startMove(o.kind,selObj(),p);
      else drag=panDrag(false);
    }else drag=panDrag(true);
  }else if(TOOL==="multi"){
    var mo=pickObj(p);
    if(mo&&msHas(mo))drag=startMultiMove(p,mo);
    else drag={kind:"marquee",a:p,b:null,hit:mo,hot:[]};
  }else if(TOOL==="wall"||TOOL==="dim"||TOOL==="arrow"){
    var a=TOOL==="wall"?snapPt(p):dimPtSnap(p,e.pointerType);drag={kind:TOOL==="wall"?"newwall":"newdim",a:a,b:null};
    if(TOOL==="arrow")drag.ar=1;
    renderOverlay();lupaTick(e);
  }else if(isPipeTool()){
    drag={kind:"newpipe",a:pipeSnap(p,null),b:null};renderOverlay();lupaTick(e);
  }else{
    /* con una herramienta de poner activa, tocar algo ya puesto del mismo tipo lo selecciona y lo mueve, en vez de poner otro encima */
    var tp=toolPick(p);
    if(tp){
      if(e.pointerType==="touch"&&!(sel&&sel.kind===tp.kind&&sel.id===tp.id)){drag=holdDrag(tp,e);return}
      selectObj(tp,true);drag=startMove(tp.kind,selObj(),p);
    }else drag=panDrag(false);
  }
  fanArm(e);
}
function toolPick(p){
  var o=pickObj(p);if(!o)return null;
  if(TOOL==="win"||TOOL==="door")return o.kind==="win"?o:null;
  if(TOOL==="txt")return o.kind==="txt"?o:null;
  if(String(TOOL).indexOf("o:")===0)return o.kind==="obj"?o:null;
  return o.kind==="sym"?o:null;
}
function onMove(e){
  if(!drag||!down)return;
  if(drag.kind==="fan"){fanHover(e.clientX,e.clientY);return}
  var dxs=e.clientX-down.x,dys=e.clientY-down.y;
  if(drag.kind==="hold"){
    /* se movió antes de tiempo: era un desplazamiento, no una pieza que se quería tomar */
    if(Math.hypot(dxs,dys)<=HOLD_SLOP)return;
    endHold();drag.kind="pan";down.moved=true;
  }
  if(!down.moved&&Math.hypot(dxs,dys)>5)down.moved=true;
  if(!down.moved)return;
  if(!panBusyOn&&Math.hypot(dxs,dys)>10)panBusy(true);
  var p=toWorld(e.clientX,e.clientY),o=drag.o,t,q;
  switch(drag.kind){
    case "pan":case "alignpick":
      view.cx=drag.c0.cx-dxs/view.k;view.cy=drag.c0.cy-dys/view.k;clampView();applyView();renderOverlay();break;
    case "fdmove":fondoMove(p);break;
    case "move":
      if(drag.k==="obj"){pimArrastra(drag,p,e);break}       // los muebles tienen su imán (muebiman.js)
      var nx=snapTo(p.x+drag.ox,drag.step),ny=snapTo(p.y+drag.oy,drag.step);
      if(nx!==o.x||ny!==o.y){o.x=nx;o.y=ny;schedule()}break;
    case "winmove":
      var s=winSpan(o);t=(p.x-s.g.A.x)*s.ux+(p.y-s.g.A.y)*s.uy;
      var no=clamp(snapTo(t-drag.grab,5),0,Math.max(0,s.L-s.len));
      if(no!==o.off){o.off=no;schedule()}break;
    case "winend":
      var w=winSpan(o);t=(p.x-w.g.A.x)*w.ux+(p.y-w.g.A.y)*w.uy;t=snapTo(t,5);
      if(drag.h==="s"){var st=clamp(t,0,w.off+w.len-6);o.len=w.off+w.len-st;o.off=st}
      else{o.len=clamp(t-w.off,6,w.L-w.off)}
      schedule();break;
    case "wallmove":
      var dd=snapTo((p.x-drag.p0.x)*drag.g.nx+(p.y-drag.p0.y)*drag.g.ny,5);
      restoreGeo(drag.s0);
      var wl=[[o.a,drag.A0.x+drag.g.nx*dd,drag.A0.y+drag.g.ny*dd],[o.b,drag.B0.x+drag.g.nx*dd,drag.B0.y+drag.g.ny*dd]];
      var wm=afOn()?holdAngles(drag.s0.nodes,wl):wl;
      if(lkFrena(wm)){if(!drag.lkd){drag.lkd=1;lkAvisoPared()}}else moveNodes(wm);       // las vecinas se acomodan sin girar
      schedule();break;
    case "node":
      if(drag.lk){afNode(drag,p);schedule();break}             // la punta corre por la línea de la pared: el ángulo no cambia
      q=snapPt(p,drag.id);drag.mag=q;restoreGeo(drag.s0);
      if(lkFrena([[drag.id,q.x,q.y]])){drag.mag=null;if(!drag.lkd){drag.lkd=1;lkAvisoPared()}}else moveNode(drag.id,q.x,q.y);
      schedule();break;
    case "dimend":
      if(drag.lk){q=afEnd(drag.lk.F,drag.lk.u,p,null,o.id,e.pointerType);q.x=Math.round(q.x*100)/100;q.y=Math.round(q.y*100)/100}
      else q=dimPtSnap(p,e.pointerType,o.id);
      drag.mag=q;if(drag.h==="1"){o.x1=q.x;o.y1=q.y}else{o.x2=q.x;o.y2=q.y}
      if(drag.sync)o.s=dimRelabel(o);      // si el número era el dibujado, sigue a la punta
      schedule();break;
    case "arbend":arBendTo(o,p,drag.sh0);schedule();break;
    case "dimmove":
      var ddx=snapTo(p.x-drag.p0.x,5),ddy=snapTo(p.y-drag.p0.y,5);
      o.x1=drag.s.x1+ddx;o.y1=drag.s.y1+ddy;o.x2=drag.s.x2+ddx;o.y2=drag.s.y2+ddy;schedule();break;
    case "pipeend":
      q=pipeSnap(p,drag.h==="1"?{x:o.x2,y:o.y2}:{x:o.x1,y:o.y1},o.id);drag.mag=q;
      if(drag.h==="1"){o.x1=q.x;o.y1=q.y}else{o.x2=q.x;o.y2=q.y}
      schedule();break;
    case "pipemove":
      var pdx=snapTo(p.x-drag.p0.x,5),pdy=snapTo(p.y-drag.p0.y,5);
      o.x1=drag.s.x1+pdx;o.y1=drag.s.y1+pdy;o.x2=drag.s.x2+pdx;o.y2=drag.s.y2+pdy;schedule();break;
    case "tvert":terrDragVert(drag,p);schedule();break;
    case "tmove":terrDragMove(drag,p);schedule();break;
    case "newpipe":drag.b=pipeSnap(p,drag.a);lgFollow(drag);renderOverlay();break;
    case "newwall":q=snapEnd(drag.a,p);drag.b=ejOn()?ejMove(drag,p,q,e):q;lgFollow(drag);renderOverlay();break;
    case "newdim":q=dimEndSnap(drag.a,p,e.pointerType);drag.b=ejOn()?ejMove(drag,p,q,e):q;lgFollow(drag);renderOverlay();break;
    case "multimove":
      var mdx=snapTo(p.x-drag.p0.x,5),mdy=snapTo(p.y-drag.p0.y,5);
      if(mdx!==drag.lx||mdy!==drag.ly){drag.lx=mdx;drag.ly=mdy;msApply(drag.sn,mdx,mdy,afOn());schedule()}break;
    case "marquee":
      drag.b=p;drag.hot=marqueeItems(drag.a,p);renderOverlay();break;
  }
  lupaTick(e);
}
function onUp(){
  fanDisarm();panBusy(false);
  if(drag&&drag.kind==="fan"){drag=null;fanUp();return}
  var d=drag;drag=null;lupaHide();lgRelease();
  if(d&&d.ej)clearTimeout(d.ej.tm);
  if(!d||!down)return;
  if(d.kind==="hold"){
    /* toque corto sobre una pieza: la elige (si es de un grupo, elige el grupo) */
    endHold();
    var gh=TOOL==="select"?groupSet(d.hit):null;
    if(gh)selectMulti(gh,true);else selectObj(d.hit,true);
    return;
  }
  var moved=down.moved;
  if(d.kind==="pan"&&d.mosTap!=null&&!moved){if(typeof d.mosTap==="string")mosxTap(d.mosTap);else goHoja(d.mosTap);return}
  if(d.kind==="pan"&&d.rc&&!moved){fanRight(down);return}   // clic derecho sin arrastrar: abanico
  if(d.kind==="marquee"){
    renderOverlay();
    if(moved&&d.b)msAddItems(marqueeItems(d.a,d.b));
    else if(!moved&&d.hit)msToggle(d.hit);
    return;
  }
  if(d.kind==="newwall"||d.kind==="newdim"){
    var b=d.b;renderOverlay();
    if(moved&&b&&dist(d.a.x,d.a.y,b.x,b.y)>=(d.a.lb&&b.lb?4:12)){
      if(d.kind==="newwall"){var lgo={},lgw;S.walls.forEach(function(w){lgo[w.id]=1});lgw=addWall(d.a.x,d.a.y,b.x,b.y);var largo=dist(d.a.x,d.a.y,b.x,b.y),hj=lgw?hjSiSeSale(b.x,b.y):null;commit();lgFreshWall(lgw,lgo);toast("Pared agregada ("+lenText(largo)+")"+hjDicho(hj),"Deshacer",undo)}
      else{
        var dm=d.ar?arNew(d.a,b):{id:newId("d"),x1:d.a.x,y1:d.a.y,x2:b.x,y2:b.y,s:lenText(dist(d.a.x,d.a.y,b.x,b.y)),sz:16};
        S.dims.push(dm);TOOL="select";setTool("select");commit();selectObj({kind:"dim",id:dm.id});lgFreshDim(dm);
      }
    }else if(moved&&b&&dist(d.a.x,d.a.y,b.x,b.y)>=3)lgPending(d.kind==="newwall"?"wall":(d.ar?"arrow":"dim"),d.a,b);
    return;
  }
  if(d.kind==="newpipe"){
    var pb=d.b;renderOverlay();
    if(moved&&pb&&dist(d.a.x,d.a.y,pb.x,pb.y)>=10){
      var po=pipeAdd(String(TOOL).slice(5),d.a,pb);
      if(po){commit();lgFreshPipe(po);toast("Tubo agregado ("+lenText(dist(d.a.x,d.a.y,pb.x,pb.y))+" · "+pipeDiaTxt(po.d)+")","Deshacer",undo)}
      else toast("Ya hay "+PIPE_MAX+" tramos de tubería: no caben más");
    }else if(moved&&pb&&dist(d.a.x,d.a.y,pb.x,pb.y)>=3){
      lgPending("pipe",d.a,pb,String(TOOL).slice(5));
    }else if(!moved){
      var pk=pipePick(down.p,false);   // tocar un tubo ya trazado lo elige para cambiarle el diámetro, la pendiente o borrarlo
      if(pk){setTool("select");selectObj(pk)}
    }
    return;
  }
  if(moved){
    if(d.kind==="pan"||d.kind==="alignpick")return;
    if(d.kind==="node"){mergeNodeAt(d.id,d.lk?AF_LAT+.01:null)}   // con el ángulo fijo solo se une si cae justo encima
    commit();return;
  }
  /* toque sin arrastrar */
  if(d.kind==="multimove"){if(TOOL==="multi")msToggle(d.hit);else if(!d.fresh)selectObj(d.hit);return}
  if(d.kind==="alignpick"){applyAlign(down.p);return}
  if(d.fd==="cal"){fondoPunto(down.p);return}
  if(d.kind==="pan"&&d.tapDeselect&&TOOL==="select"){
    var nm=roomNameHit(down.p);
    if(nm){selectObj(null);roomDlg(nm.id);return}
    var lh=pickObj(down.p,true);
    var ll=lh&&objLayer(lh.kind,lh.id),lo=lh&&objOf(lh.kind,lh.id),gl=lo&&lo.g?grpFlag(lo.g):null,yl=lo&&lyrAny()?lyrFlagOf(lyrOf(lo)):null;
    if(ll&&LAY.lock[ll])toast("«"+layerName(ll)+"» está bloqueada. Suéltala en Capas para editarla.");
    else if(gl&&gl.l)toast("El grupo «"+gl.n+"» está bloqueado. Suéltalo en Capas para editarlo.");
    else if(yl&&yl.l)toast("La capa «"+lyrName(lyrOf(lo))+"» está bloqueada. Suéltala en Capas para editarla.");
    else if(lo&&lo.lk){selectObj(null);TOQ={t:"lk",kind:lh.kind,id:lh.id};renderInsp();renderOverlay();return}      // lo bloqueado: su tarjeta para soltarlo
    else if(!lh){
      var rl=roomLabelAt(down.p);if(rl){selectObj(null);roomDlg(rl.id);return}
      var gh=hshHit(down.p);if(gh){selectObj(null);hshTap(gh);return}
      var rc=!down.habia&&roomAt(down.p);          // tocar el piso de un ambiente (sin nada elegido): sus opciones
      if(rc){selectObj(null);TOQ={t:"room",id:rc.id};renderInsp();renderOverlay();return}
    }
    selectObj(null);return;
  }
  if(TOOL!=="select"&&d.kind==="pan"&&down)tapTool(down.p);
}
function tapTool(p){
  var o;
  if(String(TOOL).indexOf("o:")===0){objAdd(TOOL.slice(2),p);return}
  if(TOOL==="qc"){qcOpen(p);return}
  if(SYMX[TOOL]){
    sel=null;o=addSym(TOOL,snapTo(p.x,5),snapTo(p.y,5));commit();lgFreshSym(o);
    toast(computeRefs()[o.id]+" agregado","Deshacer",undo);return;
  }
  switch(TOOL){
    case "t120":case "t240":case "luz":case "sw":case "tab":
      sel=null;o=addSym(TOOL,snapTo(p.x,5),snapTo(p.y,5));commit();lgFreshSym(o);
      toast(computeRefs()[o.id]+" agregado","Deshacer",undo);break;
    case "room":roomTap(p);break;
    case "win":case "door":
      var near=1e9;S.walls.forEach(function(w){var g=wallGeom(w);if(g)near=Math.min(near,distSeg(p.x,p.y,g.A.x,g.A.y,g.B.x,g.B.y).d)});
      if(near>Math.max(22,34/view.k)){toast("Toca sobre una pared");break}
      var v=addOpeningNear(p.x,p.y,TOOL==="door"?"d":"v");if(v){commit();selectObj({kind:"win",id:v.id});lgFreshWin(v)}break;
    case "txt":
      var t={id:newId("t"),x:snapTo(p.x,2),y:snapTo(p.y,2),s:"Texto",sz:17,an:"start",col:"ink",hand:0,rot:0,ch:0,ul:0,jit:.7};
      S.txts.push(t);TOOL="select";setTool("select");commit();selectObj({kind:"txt",id:t.id});
      setTimeout(function(){var i=inspRefs.text;if(i){i.focus();i.select()}},60);break;
  }
}
/* ---------- tomar una pieza con el dedo: mantener presionado ---------- */
var HOLD_MS=380,HOLD_SLOP=9,holdT=0,holdEl=null,COARSE=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
function holdRing(cls,x,y){
  if(!holdEl){holdEl=h("div",{id:"holdring"});stage.appendChild(holdEl)}
  holdEl.className="";
  if(!cls)return;
  var r=stageRect();holdEl.style.left=(x-r.left)+"px";holdEl.style.top=(y-r.top)+"px";
  void holdEl.offsetWidth;holdEl.className=cls;
}
function endHold(){
  fanDisarm();if(FAN.open)fanClose();panBusy(false);
  if(holdT){clearTimeout(holdT);holdT=0}
  if(holdEl&&holdEl.className==="go")holdEl.className="";
}
function holdDrag(o,e){
  endHold();holdRing("go",e.clientX,e.clientY);
  holdT=setTimeout(fireHold,HOLD_MS);
  return{kind:"hold",hit:o,c0:{cx:view.cx,cy:view.cy},tapDeselect:false};
}
function fireHold(){
  holdT=0;
  var d=drag,ids=Object.keys(ptrs);
  if(!d||d.kind!=="hold"||!down||ids.length!==1)return;
  var q=ptrs[ids[0]],p=toWorld(q.x,q.y),o=d.hit;
  /* desde aquí el arrastre cuenta desde donde está el dedo ahora */
  down.x=q.x;down.y=q.y;down.p=p;down.moved=false;
  try{if(navigator.vibrate)navigator.vibrate(14)}catch(_){}
  holdRing("ok",q.x,q.y);
  var gs=TOOL==="select"?groupSet(o):null;
  if(gs){selectMulti(gs,true);drag=startMultiMove(p,o);drag.fresh=true;return}
  selectObj(o,true);
  drag=startMove(o.kind,selObj(),p);
}
/* ---------- punteros: un dedo arrastra, dos dedos acercan ---------- */
function startGesture(){
  var ids=Object.keys(ptrs),a=ptrs[ids[0]],b=ptrs[ids[1]];
  if(fondoGestOn()){var fg=fdGestStart(a,b);if(fg){gest=fg;return}}   // ajustando la foto: dos dedos la agrandan a ella, no al plano
  gest={d0:Math.max(10,dist(a.x,a.y,b.x,b.y)),k0:view.k,w0:toWorld((a.x+b.x)/2,(a.y+b.y)/2)};
}
function moveGesture(){
  var ids=Object.keys(ptrs);if(ids.length<2)return;
  if(gest.fd){fdGestMove(ptrs[ids[0]],ptrs[ids[1]]);return}
  var a=ptrs[ids[0]],b=ptrs[ids[1]],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,r=stageRect(),kl=kLimits();
  var k2=clamp(gest.k0*dist(a.x,a.y,b.x,b.y)/gest.d0,kl[0],kl[1]);
  view.k=k2;view.cx=gest.w0.x-(mx-r.left-r.width/2)/k2;view.cy=gest.w0.y-(my-r.top-r.height/2)/k2;
  clampView();applyView();renderOverlay();
}
function bindStage(){
  stage.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"&&e.button>2)return;
    try{stage.setPointerCapture(e.pointerId)}catch(_){}
    ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
    var n=Object.keys(ptrs).length;
    if(n===2){endHold();drag=null;down=null;lupaHide();startGesture();return}
    if(n>2)return;
    onDown(e);
  });
  stage.addEventListener("pointermove",function(e){
    if(!ptrs[e.pointerId]){mosHover(e);imanHoverMove(e);return}
    ptrs[e.pointerId].x=e.clientX;ptrs[e.pointerId].y=e.clientY;
    if(gest){moveGesture();return}
    onMove(e);
  });
  function up(e){
    if(!ptrs[e.pointerId])return;
    delete ptrs[e.pointerId];
    if(gest){if(Object.keys(ptrs).length<2){if(gest.fd)commit();gest=null}return}
    if(e.type==="pointercancel"){endHold();drag=null;lupaHide();lgReset();renderOverlay();return}
    onUp();
  }
  stage.addEventListener("pointerup",up);stage.addEventListener("pointercancel",up);
  clickFantasma();
  stage.addEventListener("wheel",function(e){e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),e.clientX,e.clientY)},{passive:false});
  stage.addEventListener("contextmenu",function(e){e.preventDefault()});
}

/* ---------- el «click» fantasma del teléfono ----------
   Al tocar un dibujo puede salir una tarjeta o una ventana justo bajo el dedo, y el «click» que el teléfono manda después
   apretaba uno de sus botones (o la cerraba) sin que nadie lo tocara. Si el dedo bajó en un dibujo, ese click no cuenta fuera de él. */
function clickFantasma(){
  var dib=null,hora=0;
  function dibujo(t){
    var s=t&&(t.ownerSVGElement||(String(t.tagName).toLowerCase()==="svg"?t:null));
    while(s&&s.ownerSVGElement)s=s.ownerSVGElement;
    return s&&s.getBoundingClientRect().width>220?s:null;      // los iconos de los botones son chicos: no son un dibujo
  }
  document.addEventListener("pointerdown",function(e){dib=e.pointerType!=="mouse"?dibujo(e.target):null;hora=0},true);
  document.addEventListener("pointerup",function(){if(dib)hora=Date.now()},true);
  document.addEventListener("click",function(e){
    if(dib&&hora&&e.isTrusted&&Date.now()-hora<700&&!dib.contains(e.target)){e.preventDefault();e.stopPropagation()}
    dib=null;
  },true);
}

/* ---------- acciones sobre lo seleccionado ---------- */
function deleteSel(){
  var o=selObj();if(!o)return;
  switch(sel.kind){
    case "sym":S.syms=S.syms.filter(function(x){return x!==o});break;
    case "txt":S.txts=S.txts.filter(function(x){return x!==o});break;
    case "dim":S.dims=S.dims.filter(function(x){return x!==o});break;
    case "win":S.wins=S.wins.filter(function(x){return x!==o});break;
    case "obj":objDel(o);break;
    case "wall":deleteWall(o.id);break;
    case "pipe":pipeDel(o);break;
    case "ter":S.terr=S.terr.filter(function(x){return x!==o});if(!S.terr.length)delete S.terr;break;
  }
  sel=null;commit();
}
function dupSel(){
  var o=selObj();if(!o)return;
  if(sel.kind==="sym"){
    var c=JSON.parse(JSON.stringify(o));c.id=newId("s");delete c.g;hshStrip(c);lyrCopy(o,c);c.x=r1(o.x+25);c.y=r1(o.y+25);S.syms.push(c);lyrSeqReset();commit();selectObj({kind:"sym",id:c.id});
  }else if(sel.kind==="txt"){
    var c2=JSON.parse(JSON.stringify(o));c2.id=newId("t");delete c2.g;hshStrip(c2);lyrCopy(o,c2);c2.x=o.x+10;c2.y=o.y+20;c2.ch=0;S.txts.push(c2);lyrSeqReset();commit();selectObj({kind:"txt",id:c2.id});
  }else if(sel.kind==="obj"){objDup(o)}
  else if(sel.kind==="pipe"){pipeDup(o)}
  else if(sel.kind==="dim"){
    var c3=JSON.parse(JSON.stringify(o));c3.id=newId("d");delete c3.g;lyrCopy(o,c3);
    c3.x1=r1(o.x1+25);c3.y1=r1(o.y1+25);c3.x2=r1(o.x2+25);c3.y2=r1(o.y2+25);
    S.dims.push(c3);lyrSeqReset();commit();selectObj({kind:"dim",id:c3.id});
  }
  else if(sel.kind==="wall")wallDup(o);
  else if(sel.kind==="win")winDup(o);
}
/* copia de una pared: del mismo largo y ángulo, corrida 25 hacia abajo y a la derecha, con sus puertas y ventanas;
   sus puntas quedan sueltas (no se pegan a las otras paredes) para acomodarla donde se quiera */
function wallDup(o){
  var A=S.nodes[o.a],B=S.nodes[o.b];if(!A||!B)return;
  var c={id:newId("w"),a:newNode(A.x+25,A.y+25),b:newNode(B.x+25,B.y+25)};
  if(o.mat)c.mat=o.mat;if(o.mx!=null)c.mx=o.mx;if(o.ac)c.ac=JSON.parse(JSON.stringify(o.ac));
  lyrCopy(o,c);S.walls.push(c);
  S.wins.slice().forEach(function(v){
    if(v.w!==o.id)return;
    var q={id:newId("v"),w:c.id,off:v.off,len:v.len};winCopyExtra(v,q);lyrCopy(v,q);S.wins.push(q);
  });
  lyrSeqReset();commit();selectObj({kind:"wall",id:c.id});
}
function setWallLen(w,meters){
  var g=wallGeom(w);if(!g||!(meters>0))return;
  var first=aIsFirst(g),far=first?w.b:w.a,near=first?w.a:w.b,N=S.nodes[near],F=S.nodes[far];
  var dx=F.x-N.x,dy=F.y-N.y,L=Math.hypot(dx,dy)||1,L2=Math.max(10,meters*S.ppm);
  var nx=N.x+dx/L*L2,ny=N.y+dy/L*L2;
  if(lkFrena([[far,nx,ny]])){nx=F.x-dx/L*L2;ny=F.y-dy/L*L2;if(lkFrena([[near,nx,ny]])){lkAvisoPared();return}moveNode(near,nx,ny);return}   // si una punta está sujeta, crece por la otra
  moveNode(far,nx,ny);
}
function winVals(v){
  var s=winSpan(v),first=aIsFirst(s.g);
  return{len:s.len,from:first?s.off:(s.L-s.off-s.len),L:s.L,horiz:s.g.horiz};
}
function setWinVals(v,from,len){
  var s=winSpan(v),first=aIsFirst(s.g),L=s.L;
  len=clamp(len,6,L);from=clamp(from,0,Math.max(0,L-len));
  v.len=r1(len);v.off=r1(first?from:(L-from-len));normWins();
}

/* ---------- barra de ajustes (aparece al elegir algo) ---------- */
var inspRefs={};
/* kind "len": un largo (se escribe en la unidad del plano o con la suya) y cb recibe metros; kind "ang": grados (cb recibe de 0 a 360) */
function mkNum(val,cb,label,kind){
  var ang=kind==="ang";
  var i=h("input",{type:"text",inputmode:(!ang&&unTecladoTexto())?"text":"decimal",class:"num","aria-label":label,"data-k":ang?"ang":"len"});i.value=val;i._last=val;
  i.addEventListener("change",function(){var n=ang?parseAng(i.value):parseLen(i.value);if(n!=null&&n>=0)cb(n);else{i.value=i._last;syncInsp()}});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
var MKB_TK={"Ver pared":"vistapared",Duplicar:"duplicar",Agrupar:"agrupar",Desagrupar:"desagrupar"};      // botones de las tarjetas del plano que también tienen tecla
function mkBtn(txt,cls,fn,label){
  var b=h("button",{type:"button",class:"bt"+(cls?" "+cls:""),text:txt});if(label)b.setAttribute("aria-label",label);
  if(!sdOpen&&MKB_TK[txt]&&tkSuf(MKB_TK[txt]))b.title=txt+tkSuf(MKB_TK[txt]);      // la burbuja con su tecla (en el diseñador de símbolos las teclas del plano no valen)
  b.addEventListener("click",fn);return b;
}
/* un interruptor: el nombre no cambia nunca; encendido va de verde con la bolita a la derecha y apagado en gris con la bolita a la izquierda.
   cls: "mini" si no se dice; "" para el tamaño normal */
function mkTog(txt,on,fn,label,cls){
  var b=mkBtn(txt,"tg"+(cls==null?" mini":(cls?" "+cls:""))+(on?" on":""),fn,label||txt);
  b.setAttribute("aria-pressed",on?"true":"false");
  return b;
}
/* opciones juntas, una sola vale a la vez: la elegida va de color. opts = [[valor, texto, ayuda opcional]], cur = el valor elegido, fn(valor) al tocar otra */
function mkSeg(lab,opts,cur,fn,cls){
  var w=h("div",{class:"seg"+(cls?" "+cls:""),role:"group"}),g=h("div",{class:"segb"});
  if(lab){w.appendChild(h("span",{class:"segl",text:lab}));w.setAttribute("aria-label",lab)}
  opts.forEach(function(o){
    var on=o[0]===cur,b=mkBtn(o[1],on?"on":"",function(){if(!on)fn(o[0])},o[2]||((lab?lab+" ":"")+o[1]));
    b.setAttribute("aria-pressed",on?"true":"false");g.appendChild(b);
  });
  w.appendChild(g);return w;
}
/* ---------- ajustes finos: mover escribiendo la medida, alinear y girar ---------- */
var adjOpen=false,adjAmt="10",alignMode=null;
/* (parseCm vive en unidades.js: entiende m, cm, mm, pies y pulgadas) */
function normRot(a){a=((a%360)+360)%360;if(a>180)a-=360;return r1(a)}
function dirVec(d){return d==="l"?[-1,0]:(d==="r"?[1,0]:(d==="u"?[0,-1]:[0,1]))}
function moveOk(kind,o,d){
  if(kind==="win"){var q=winVals(o);return q.horiz?(d==="l"||d==="r"):(d==="u"||d==="d")}
  if(kind==="wall"){var g=wallGeom(o),v=dirVec(d);return!!g&&Math.abs(v[0]*g.nx+v[1]*g.ny)>=.5}
  return true;
}
/* mueve lo elegido hacia l/r/u/d una distancia en unidades de hoja. false si no se movió nada */
function moveSelBy(d,u){
  var o=selObj();if(!o||!moveOk(sel.kind,o,d))return false;
  var v=dirVec(d),dx=v[0]*u,dy=v[1]*u,k=sel.kind;
  if(k==="sym"||k==="txt"||k==="obj"){o.x=r1(o.x+dx);o.y=r1(o.y+dy)}
  else if(k==="dim"||k==="pipe"){o.x1=r1(o.x1+dx);o.y1=r1(o.y1+dy);o.x2=r1(o.x2+dx);o.y2=r1(o.y2+dy)}
  else if(k==="ter"){o.pts=o.pts.map(function(q){return[terrR(q[0]+dx),terrR(q[1]+dy)]})}
  else if(k==="win"){var q=winVals(o);setWinVals(o,q.from+(q.horiz?dx:dy),q.len)}
  else if(k==="wall"){
    var g=wallGeom(o),a=dx*g.nx+dy*g.ny,L=[[o.a,g.A.x+g.nx*a,g.A.y+g.ny*a],[o.b,g.B.x+g.nx*a,g.B.y+g.ny*a]];
    if(lkFrena(L)){lkAvisoPared();return null}      // null: ya se avisó por qué
    moveNodes(L);
  }
  if(!commit())return false;
  ensureVisible();return true;
}
function nudge(d){
  var cm=parseCm(adjAmt);
  if(cm==null||!(cm>0)){toast("Escribe cuánto mover: "+unNudgeEj());return}
  if(moveSelBy(d,cm*S.ppm/100)===false)toast("No se puede mover más en esa dirección");
}
/* flechas del teclado, en lo elegido: un paso es 1 cm (1 pulgada si el plano va en pies); con Ctrl, Cmd o Mayús son 10 pasos */
function kbPaso(){return unSmall()==="in"?2.54:1}
function kbCm(e){return kbPaso()*(e.ctrlKey||e.metaKey||e.shiftKey?10:1)}
function kbMover(d,cm){
  var u=cm*S.ppm/100,v;
  if(ms){v=dirVec(d);msApply(msSnapshot(),v[0]*u,v[1]*u);if(commit())ensureVisible();return}
  if(moveSelBy(d,u)===false)toast(sel.kind==="wall"?"Esa pared solo se mueve de lado a lado de su línea":(sel.kind==="win"?"Las puertas y ventanas se mueven a lo largo de su pared":"No se puede mover más en esa dirección"));
}
function setSelRot(deg){
  var o=selObj();if(!o||(sel.kind!=="sym"&&sel.kind!=="txt"&&sel.kind!=="obj"))return;
  var v=normRot(deg);
  if(sel.kind==="sym"||sel.kind==="obj"){if(v)o.rot=v;else delete o.rot}else o.rot=v;
  commit();
}
function cancelAlign(){var a=alignMode||cotaMode;alignMode=null;cotaMode=null;if(a)renderInsp()}
function startAlign(axis){
  if(alignMode&&alignMode.axis===axis){cancelAlign();renderInsp();return}
  alignMode={axis:axis};
  renderInsp();
}
/* punto de referencia de otra pieza para alinear; null si esa pieza no sirve */
function alignRef(hit,axis,cur){
  var o=objOf(hit.kind,hit.id);if(!o)return null;
  if(hit.kind==="sym"||hit.kind==="txt"||hit.kind==="obj")return axis==="y"?o.y:o.x;
  if(hit.kind==="win"){var s=winSpan(o);return s?(axis==="y"?(s.y1+s.y2)/2:(s.x1+s.x2)/2):null}
  if(hit.kind==="wall"){
    var g=wallGeom(o);if(!g)return null;
    if(axis==="y"){if(Math.abs(g.ux)<.02)return null;return g.A.y+g.uy*((cur.x-g.A.x)/g.ux)}
    if(Math.abs(g.uy)<.02)return null;return g.A.x+g.ux*((cur.y-g.A.y)/g.uy);
  }
  return null;
}
function applyAlign(p){
  if(alignMode&&alignMode.pared){alzApplyPick(p);return}
  if(alignMode&&(alignMode.link||alignMode.linkLuz)){applyLink(p);return}
  if(alignMode&&alignMode.tubo){tbApplyPick(p);return}
  if(alignMode&&alignMode.orden){ordTap(p);return}
  if(alignMode&&alignMode.duc){ducTap(p);return}
  var cur=selObj(),axis=alignMode&&alignMode.axis;if(!cur||!axis){cancelAlign();return}
  var hit=pickObj(p,true);
  if(!hit){cancelAlign();renderInsp();return}
  if(hit.kind===sel.kind&&hit.id===sel.id){toast("Toca otra pieza, no la misma");return}
  var ref=alignRef(hit,axis,cur);
  if(ref==null){toast("Con esa no se puede alinear. Toca otra");return}
  cancelAlign();
  if(axis==="y")cur.y=r1(ref);else cur.x=r1(ref);
  if(commit()){toast("Alineada");ensureVisible()}else{toast("Ya estaba alineada");renderInsp()}
}
function adjBlock(kind,o){
  var w=h("div",{class:"adjw"});
  function row(label,items){
    var r=h("div",{class:"adj"});r.appendChild(h("span",{class:"lb",text:label}));
    items.forEach(function(x){r.appendChild(x)});w.appendChild(r);
  }
  var ai=h("input",{type:"text",inputmode:"decimal",class:"num sm","aria-label":"Cuánto mover, en "+unSmallName()});
  ai.value=adjAmt;
  ai.addEventListener("input",function(){adjAmt=ai.value});
  ai.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ai.blur()}});
  var mv=[ai,h("span",{class:"un",text:unSmall()})];
  [["l","←","izquierda"],["r","→","derecha"],["u","↑","arriba"],["d","↓","abajo"]].forEach(function(d){
    var b=mkBtn(d[1],"sq ar",function(){nudge(d[0])},"Mover hacia "+d[2]);
    b.disabled=!moveOk(kind,o,d[0]);b.setAttribute("data-d",d[0]);mv.push(b);
  });
  row("Mover",mv);
  row("A pared",wallBtnRow(toWall,"Llevar hasta la pared de la ",function(d){return moveOk(kind,o,d)}));
  if(kind==="sym"||kind==="txt"||kind==="obj"){
    row("Alinear",[
      mkBtn("↔ Misma fila","mini al"+(alignMode&&alignMode.axis==="y"?" on":""),function(){startAlign("y")},"Poner en la misma fila que otra pieza"),
      mkBtn("↕ Misma columna","mini al"+(alignMode&&alignMode.axis==="x"?" on":""),function(){startAlign("x")},"Poner en la misma columna que otra pieza")
    ]);
    var ri=h("input",{type:"text",inputmode:"decimal",class:"num sm","aria-label":"Giro en grados"});
    ri.value=String(o.rot||0);inspRefs.rot=ri;
    ri.addEventListener("change",function(){var n=parseNum(ri.value);if(n!=null)setSelRot(n);else renderInsp()});
    ri.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ri.blur()}});
    row("Girar",[
      mkBtn("↺ 90°","",function(){var c=selObj();if(c)setSelRot((c.rot||0)-90)},"Girar 90 grados a la izquierda"),
      mkBtn("↻ 90°","",function(){var c=selObj();if(c)setSelRot((c.rot||0)+90)},"Girar 90 grados a la derecha"),
      ri,h("span",{class:"un",text:"°"})
    ]);
  }
  if(kind==="wall")angRow(o,row);
  return w;
}
function pieceStep(dir){
  if(!sel)return;
  var r=objStep(sel.kind,sel.id,dir);
  if(r==="mal")toast("Esa posición ya no encaja con las paredes de ahora");
}
function rotBtn(){
  return mkBtn("↻ Girar","",function(){var c=selObj();if(c)setSelRot((c.rot||0)+90)},"Girar 90 grados a la derecha");
}
function adjToggle(){
  return mkBtn(adjOpen?"Ajustar ▴":"Ajustar ▾",adjOpen?"on":"",function(){
    adjOpen=!adjOpen;cancelAlign();renderInsp();ensureVisible();
  },"Mover con medidas, alinear y girar");
}
function renderInspBase(){
  var box=$("insp");box.textContent="";inspRefs={};box.classList.remove("tool");
  if(alignMode&&alignMode.pared){box.hidden=false;alzPickInsp(box);return}
  if(alignMode&&alignMode.orden){box.hidden=false;ordInsp(box);return}
  if(alignMode&&alignMode.duc){box.hidden=false;ducInsp(box);return}
  if(cotaMode){if(renderCotaInsp(box))return;cotaMode=null}
  if(ms||TOOL==="multi"){renderMultiInsp(box);return}
  var o=selObj();
  if(!o&&(TOOL==="dim"||TOOL==="wall"||TOOL==="arrow")){sel=null;toolInsp(box);return}
  if(!o&&isPipeTool()){sel=null;pipeToolInsp(box);return}
  if(!o){sel=null;if(toqCard(box))return;box.hidden=true;return}
  box.hidden=false;
  if(alignMode&&(alignMode.link||alignMode.linkLuz)){recLinkInsp(box);return}
  if(alignMode&&alignMode.tubo){tbPickInsp(box);return}
  if(alignMode){
    var al=h("div",{class:"alt",text:alignMode.axis==="y"?"Toca la otra pieza para ponerla en su misma fila":"Toca la otra pieza para ponerla en su misma columna"});
    box.appendChild(al);
    box.appendChild(mkBtn("Cancelar","",function(){cancelAlign()}));
    return;
  }
  var kind=sel.kind,refs=computeRefs(),ti=h("div",{class:"ti"}),title="",sub="";
  if(kind==="sym"){title=refs[o.id];sub=o.on===0?"tachado, no cuenta":recInfo(o)}
  else if(kind==="win"){title=winKindName(o)}
  else if(kind==="wall"){title="Pared"}
  else if(kind==="txt"){title="Texto"}
  else if(kind==="dim"){title=o.ar?"Flecha":"Medida"}
  else if(kind==="obj"){title=obName(o);sub=lenText(o.w)+" × "+lenText(o.h)}
  else if(kind==="pipe"){title="Tubería · "+pipeKind(o.k).n;sub=pipeSub(o)}
  else if(kind==="ter"){title=o.n||"Terreno";sub=terrSub(o)}
  if(o.g&&groupSet({kind:kind,id:o.id}))sub=(sub?sub+" · ":"")+"en un grupo";
  ti.appendChild(h("span",{text:title}));if(sub)ti.appendChild(h("i",{text:sub}));
  var oc=objCan(kind,o.id),hb=h("span",{class:"hb"});
  inspRefs.pb=mkBtn("↶ Atrás","mini",function(){pieceStep(-1)},"Atrás solo para esta pieza");
  inspRefs.pf=mkBtn("Adelante ↷","mini",function(){pieceStep(1)},"Adelante solo para esta pieza");
  inspRefs.pb.disabled=!oc.back;inspRefs.pf.disabled=!oc.fwd;
  if(kind==="wall"||kind==="win")hb.appendChild(mkBtn("Cota","mini",function(){if(sel)cotaOpen([{kind:sel.kind,id:sel.id}])},"Poner una cota a esta pieza"));
  hb.appendChild(inspRefs.pb);hb.appendChild(inspRefs.pf);ti.appendChild(hb);
  box.appendChild(ti);
  lkFila(box,kind);
  if(o.g&&groupSet({kind:kind,id:o.id}))box.appendChild(mkBtn("Sacar del grupo","",sacarDelGrupo,"Soltar solo esta pieza del grupo"));
  if(kind==="sym"){
    var sl=h("select",{"aria-label":"Tipo",class:"tipo"});
    function tipoOpt(k){var op=h("option",{value:k,text:SYMNAME[k]});if(k===o.t)op.selected=true;return op}
    var og0=h("optgroup",{label:"Básicos"});["t120","t240","luz","sw","tab"].forEach(function(k){og0.appendChild(tipoOpt(k))});sl.appendChild(og0);
    XSYM_GROUPS.forEach(function(gr){var og=h("optgroup",{label:gr[0]});gr[1].forEach(function(k){og.appendChild(tipoOpt(k))});sl.appendChild(og)});
    sl.addEventListener("change",function(){var c=selObj();if(c){c.t=sl.value;if(c.t==="luz"&&!c.r)c.r=13;commit()}});
    box.appendChild(sl);
    box.appendChild(mkTog("Contar",o.on!==0,function(){var c=selObj();if(c){c.on=c.on===0?1:0;commit()}},"Contar esta pieza en la lista y en las cargas; apagado queda tachada y no cuenta",""));
    box.appendChild(rotBtn());
    var ahv=symAltura(o);
    inspRefs.alt=mkNum(ahv!=null?lenNumM(ahv):"",function(n){var c=selObj();if(!c)return;if(n>6)toast("La altura va de 0 a "+lenTextM(6));symSetAltura(c,n);commit()},"Altura de la pieza en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},["Altura ("+unAb()+")",inspRefs.alt]));
    box.appendChild(symSizeToggle());
    if(o.ah!=null)box.appendChild(mkBtn("Altura normal","mini",function(){var c=selObj();if(c){delete c.ah;commit()}},"Volver a la altura de siempre ("+lenTextM(symAlturaDefAt(o)||0)+")"));
    if(o.t==="med")acoInspField(box);
    if(motIs(o.t))motInspFields(box,o);
    if(o.t==="tab")tabInspFields(box,o);
    var rk=recKind(o.t);
    if(rk==="int")box.appendChild(mkBtn("Luces que prende","",function(){startLink({link:o.id})},"Elegir qué luces prende este interruptor"));
    else if(rk==="luz")box.appendChild(mkBtn("Su interruptor","",function(){startLink({linkLuz:o.id})},"Elegir qué interruptor prende esta luz"));
    if(o.on!==0&&circKind(o.t)&&recResult().ok)box.appendChild(mkBtn("Circuito","",function(){openCirc({ids:[o.id]})},"Ver el circuito de esta pieza y pasarla a otro"));
    if(LZ_T[o.t]&&o.on!==0)lzCard(box,o);          // los datos de la lámpara (luz.js)
    hshBtn(box);
    box.appendChild(mkBtn("Ver pared","",function(){alzFromSel()},"Ver esta pieza en su pared, de frente, con su altura"));
    box.appendChild(mkBtn("Duplicar","",dupSel));
    box.appendChild(adjToggle());
    box.appendChild(mkBtn("Borrar","red",deleteSel));
    if(tszOpen)symSizeInsp(box,o);
  }else if(kind==="win"){
    var vv=winVals(o);
    var ks=h("select",{"aria-label":"Tipo de abertura",class:"tipo"});
    WIN_KINDS.forEach(function(q){var op=h("option",{value:q[0],text:q[1]});if(q[0]===winKind(o))op.selected=true;ks.appendChild(op)});
    ks.addEventListener("change",function(){var c=selObj();if(c){winSetKind(c,ks.value);commit()}});
    box.appendChild(ks);
    inspRefs.wlen=mkNum(fmtM(vv.len),function(n){var c=selObj();if(!c)return;var q=winVals(c);setWinVals(c,q.from,n*S.ppm);commit()},"Largo en "+unName(),"len");
    inspRefs.wfrom=mkNum(fmtM(vv.from),function(n){var c=selObj();if(!c)return;var q=winVals(c);setWinVals(c,n*S.ppm,q.len);commit()},"Distancia desde la esquina, en "+unName(),"len");
    box.appendChild(h("label",{class:"f"},["Largo ("+unAb()+")",inspRefs.wlen]));
    box.appendChild(h("label",{class:"f"},[(vv.horiz?"Desde la izquierda (":"Desde arriba (")+unAb()+")",inspRefs.wfrom]));
    winInsp(box,o);
    box.appendChild(mkBtn("Ver pared","",function(){var c=selObj();if(c)alzOpen(c.w,null,{k:"win",id:c.id})},"Ver la pared de esta abertura de frente, con las alturas"));
    box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer otra igual en esta pared"));
    box.appendChild(adjToggle());
    box.appendChild(mkBtn("Borrar","red",deleteSel));
  }else if(kind==="wall"){
    var gm=wallGeom(o);
    inspRefs.wall=mkNum(fmtM(gm.L),function(n){
      var c=selObj();if(!c)return;
      if(calib){calib=false;calibWall(c,n);return}
      setWallLen(c,n);commit();
    },"Largo de la pared en "+unName(),"len");
    var lab=h("label",{class:"f"},[(calib?"Mide en realidad (":"Largo (")+unAb()+")",inspRefs.wall]);
    box.appendChild(lab);
    if(calib)box.appendChild(calibModoRow());
    if(!calib){
      var an0=angOf(o);
      inspRefs.ang=mkNum(angTxt(an0),function(n){angApply(n)},"Ángulo de la pared en grados, de 0 (arriba) a 360 en el sentido del reloj","ang");
      box.appendChild(h("label",{class:"f"},["Ángulo (°)",inspRefs.ang]));
      if(angOff(an0)>.05)box.appendChild(mkBtn("Enderezar","",function(){angApply(angStraight(selObj()))},"Dejar la pared en el ángulo recto más cercano"));
      if(endCuenta())box.appendChild(mkBtn("Enderezar todas","",endBoton,"Dejar derechas y alineadas todas las paredes casi derechas, con lo que tienen pegado"));
      /* de qué es y de qué grueso */
      var mt=obraMat(o);
      box.appendChild(mkSeg("Material",[["block","Block","Pared de block o cemento"],["yeso","Tabla yeso","Pared de tabla yeso con estructura metálica"],["madera","Madera","Pared de madera: frame como en Estados Unidos y Canadá"]],mt,function(v){var c=selObj();if(!c)return;(c.cv?S.walls.filter(function(x){return x.cv&&x.cv.g===c.cv.g}):[c]).forEach(function(x){if(v==="block")delete x.mat;else x.mat=v});commit()},"matseg"));
      box.appendChild(h("label",{class:"f matg"},["Grueso ("+unSmall()+", todas)",gruesoInput()]));
      box.appendChild(h("label",{class:"f matg"},["Columnas ("+unSmall()+", 0 = no)",columnaInput()]));
      if(mt==="block")box.appendChild(mkBtn("Capas y acabado","on",function(){var c=selObj();if(c)acabOpen(c.id)},"Block, repello, cernido, azulejo y pintura de cada cara, con sus materiales"));
      if(mt==="yeso")box.appendChild(mkBtn("Frame y tabla yeso","on",function(){var c=selObj();if(c)frOpen(c.id)},"La estructura y las láminas de esta pared, con sus cortes y materiales"));
      if(mt==="madera")box.appendChild(mkBtn("Frame de madera","on",function(){var c=selObj();if(c)madOpen(c.id)},"El frame de esta pared, la lista de corte, clavos, tornillos y láminas"));
      curvaInsp(box,o);
    }
    var cb=mkTog("Calibrar",!!calib,function(){calib=!calib;renderInsp()},"Calibrar: escribir cuánto mide en realidad esta pared","");
    box.appendChild(cb);
    if(!calib)box.appendChild(mkBtn("Ver pared","",function(){var c=selObj();if(c)alzOpen(c.id)},"Ver esta pared de frente, por dentro y por fuera, con las alturas de todo"));
    if(!calib)box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer una copia de esta pared con sus puertas y ventanas"));
    if(!calib)box.appendChild(mkBtn("Desayunador","",function(){var c=selObj();if(c)winPonerBarra(c)},"Media pared de cemento con barra y hueco arriba, en el tramo libre de esta pared"));
    box.appendChild(adjToggle());
    box.appendChild(mkBtn("Borrar","red",deleteSel));
    box.appendChild(h("div",{class:"ti",style:"font-weight:400;font-size:12.5px;color:#667089;flex-basis:100%"},[calib?(calibModo()==="s"?"Escribe cuánto mide esta pared de verdad. No se mueve nada: solo cambia la escala, o sea los números de todo el plano.":"Escribe cuánto mide esta pared de verdad. El dibujo entero crece o se encoge, desde el punto 1, hasta que mida eso (si no cabe, el papel se agranda)."):"Arrastra la pared (o sus puntas). Si cambias el largo, se mueve el extremo derecho o de abajo. El ángulo (0° arriba, 90° derecha) gira la pared desde su primer punto, el del aro con el 1."]));
  }else if(kind==="txt"){
    var ti2=h("input",{type:"text",class:"wide","aria-label":"Texto"});ti2.value=o.s;inspRefs.text=ti2;
    ti2.addEventListener("input",function(){var c=selObj();if(c){c.s=ti2.value;schedule()}});
    ti2.addEventListener("change",function(){commit()});
    ti2.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ti2.blur()}});
    box.appendChild(ti2);
    box.appendChild(mkBtn("A−","sq",function(){var c=selObj();if(c){c.sz=Math.max(9,c.sz-2);commit()}},"Más chica"));
    box.appendChild(mkBtn("A+","sq",function(){var c=selObj();if(c){c.sz=Math.min(64,c.sz+2);commit()}},"Más grande"));
    box.appendChild(mkBtn(o.col==="red"?"Rojo":"Azul",o.col==="red"?"red":"on",function(){var c=selObj();if(c){c.col=c.col==="red"?"ink":"red";commit()}}));
    box.appendChild(rotBtn());
    hshBtn(box);
    box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer una copia de este texto"));
    box.appendChild(adjToggle());
    box.appendChild(mkBtn("Borrar","red",deleteSel));
  }else if(kind==="dim"){
    if(o.ar)arrowInspector(box,o);else dimInspector(box,o);
  }else if(kind==="obj"){
    objInsp(box,o);
  }else if(kind==="pipe"){
    pipeInsp(box,o);
  }else if(kind==="ter"){
    terrInsp(box,o);
  }
  if(adjOpen&&!calib&&kind!=="pipe"&&kind!=="ter")box.appendChild(adjBlock(kind,o));
}
/* actualiza los números de la barra mientras se arrastra (sin reconstruirla) */
function syncInsp(){
  var o=selObj();if(!o||$("insp").hidden)return;
  function put(i,v){if(i){i._last=v;if(document.activeElement!==i)i.value=v}}
  if(sel.kind==="win"){var q=winVals(o);put(inspRefs.wlen,fmtM(q.len));put(inspRefs.wfrom,fmtM(q.from))}
  else if(sel.kind==="wall"&&!calib){var g=wallGeom(o);if(g){put(inspRefs.wall,fmtM(g.L));put(inspRefs.ang,angTxt(angOf(o)))}}
  else if(sel.kind==="pipe"){put(inspRefs.plen,fmtM(pipeLenPx(o)))}
  else if(sel.kind==="dim"){put(inspRefs.dlen,fmtM(dimLenPx(o)));put(inspRefs.dang,angTxt(dimAngOf(o)));if(document.activeElement!==inspRefs.text&&inspRefs.text&&inspRefs.text.value!==o.s)inspRefs.text.value=o.s;dimAjustarSync()}
}

/* ---------- pestañas, menú y diálogos ---------- */
function showTab(which){
  if(fdEdit)fondoSalir(true);
  listOn=which==="list";
  $("viewPlan").hidden=listOn;$("viewList").hidden=!listOn;$("tools").hidden=listOn;$("hojas").hidden=listOn;
  $("tabPlan").classList.toggle("on",!listOn);$("tabList").classList.toggle("on",listOn);
  panSync();closeMenu();
  if(listOn)refreshList();else{applyView();render()}
}
function closeMenu(){$("menu").hidden=true}
var resetArmed=false;
function openMenu(){
  var m=$("menu");
  if(!m.hidden){m.hidden=true;return}
  m.textContent="";resetArmed=false;
  function item(txt,fn,keep,tk){var b=h("button",{type:"button",text:txt});if(tk&&tkSuf(tk))b.title=txt+tkSuf(tk);b.addEventListener("click",function(){if(!keep)closeMenu();fn(b)});m.appendChild(b);return b}
  item("Buscar una función…",function(){openBuscar()},0,"buscar");
  item("Guardar y abrir…",function(){openArchivo()},0,"guardar");
  item("Revisar el plano…"+(rvCuenta()?" ("+rvCuenta()+")":""),function(){openRevisar()});
  item("Compartir…",function(){openCompartir()});
  item("Cotización…",function(){openCotizar()});
  item("Plan de obra paso a paso…",function(){openPlanObra()});
  item("Vista previa e imprimir…",function(){openVista()});
  item("PDF completo (todo)…",function(){openPdfTodo()});
  if(DL||!dlAsked)item("Guardar PDF (plano y lista)",function(){exportPDF()});
  else m.appendChild(h("div",{class:"st",text:"Para el PDF, pídeselo a Claude en el chat y te lo manda."}));
  item("Medidas para dibujar (CAD)",function(){listMode="meas";showTab("list")});
  item("Diagrama unifilar",function(){listMode="uni";showTab("list")});
  item("Recorrido de tubería…",function(){openRec()});
  item("Hojas y tamaño del papel…",function(){openHojas()},0,"hojas");
  item("Cajetín y hoja…",function(){openCajetin()});
  item("Solo el plano (esconder las barras)",function(){showTab("plan");soloSet(true)});
  item("Ajustes…",function(){unAviso="";openAjustes()});
  item("Foto de fondo…",function(){openFondo()});
  item("Grupos…",function(){openGrupos()});
  item("Machote con IA…",function(){openFacil()});
  item("Machotes y cuartos…",function(){openMachotes()});
  item("Diseñar símbolos y muebles…",function(){sdOpenLib()});
  item("Despiece de muebles del plano…",function(){sdOpenPlanDz()});
  item("Materiales y precios…",function(){matOpen()});
  item("Ambientes: 3D, paredes, piso y cielo…",function(){ambOpen()});
  item("Armar un ambiente tocando puertas…",function(){armOpen()});
  item("Cuartos y pintura…",function(){roomsDlg()});
  item("Terreno (linderos)…",function(){openTerreno()});
  item("Guía de medidas (compacta, normal, amplia)…",function(){medAbrir()});
  item("Normas y cálculos (NEC, NFPA)…",function(){openNormas()});
  item("Cómo se usa",function(){openHelp()});
  if(tkPc())item("Teclas del ordenador…",function(){openTeclas()},0,"teclas");
  if(SITE&&!isStandalone())item("Instalar en este aparato",openInstall);
  item("Ver toda la hoja",function(){showTab("plan");fitBox({x0:0,y0:0,x1:PW,y1:PH},10)});
  item("Traer el dibujo a la hoja",function(){traerDibujo()});
  item("Centrar en el plano",function(){showTab("plan");fitBox(planBox())});
  item("Versiones guardadas…",function(){openVersions()});
  item("Abrir plano de un archivo (.json)",function(){pickPlanFile()});
  item("Copia del plano (.json)",function(){openBackup()});
  item("Plano nuevo en blanco",function(){planoNuevo()});
  item("Volver al plano de ejemplo",function(b){
    if(!resetArmed){resetArmed=true;b.textContent="Toca otra vez para confirmar";b.style.color="#b3141f";return}
    closeMenu();replacePlan(planoEjemplo(),"Plano de ejemplo restaurado");
  },true);
  m.appendChild(h("div",{class:"st",id:"saveSt",text:saveStatusText()}));
  m.hidden=false;
}
function openHelp(){
  var d=$("dlg");d.textContent="";
  var li=function(a,b){return h("li",{},[h("b",{text:a}),b])};
  d.appendChild(h("div",{class:"box"},[h("h3",{text:"Cómo se usa"}),h("ul",{class:"help"},[
    li("¿No encuentras algo? ","toca la lupa de arriba (en el ordenador, Ctrl + K o /) y escribe lo que quieres: «puerta», «PDF», «presupuesto», «flipón», «ducha»… Enter lo abre. Ahí mismo están «Primeros pasos»."),
    li("Cuartos ya armados: ","en «Machotes», la parte «De fábrica» trae baño, cocina, dormitorio, sala-comedor y lavandería con puerta, ventana, muebles, luces, interruptores, tomas y tubería, ya completados según la norma. Escribes ancho y largo, ves cómo queda, qué lleva y la mano de obra con tus precios, y «Poner en el plano». «Tablero y medidor» los pone en la pared que tengas al centro, con la distancia al transformador."),
    li("Revisar: ","el escudo de arriba compara el plano con la norma (NEC): luces e interruptores, tomas GFCI, separación en paredes y cubierta, entradas, gradas y tablero. «Ir» te lleva a cada aviso, «Arreglar» lo pone y «Omitir» lo calla. Es una ayuda, no reemplaza a quien firma la obra."),
    li("Plan de obra: ","en el menú ⋯, «Plan de obra paso a paso»: los pasos en orden (trazo, cimientos, paredes, techo, instalaciones, acabados) con los materiales de tu plano, dibujos y qué revisar. Marca «Hecho» para llevar el avance y guárdalo en PDF para la cuadrilla."),
    li("Cotización: ","en «Guardar y abrir» (o en la pestaña Lista), «Cotización». Arriba eliges cuál: electricidad (precio por punto), albañilería, tabla yeso, piso cerámico, pintura, techo y estructura, muebles, plomería, puertas y ventanas, diseño y planos, o el resumen con todas. Cada una lleva mano de obra y materiales (incluidos o los compra el cliente), otros cobros, IVA, anticipo y vigencia, y sale en su propio PDF o por WhatsApp. Las cantidades salen del plano y los precios de referencia se cambian por los tuyos."),
    li("Capas y acabado: ","toca una pared › «Material» › «Capas y acabado» (en tabla yeso, «Frame y tabla yeso»). En block eliges para cada cara: visto, repello, cernido, alisado o azulejo, con o sin pintura, y si vale para todas las de adentro o de afuera. Salen sus materiales, un PDF para la cuadrilla, y las cotizaciones lo toman en cuenta."),
    li("Copia de seguridad: ","si hay cambios sin copia, sale un aviso y un punto naranja; «Bajar copia» guarda el archivo .json en tu aparato. Se apaga en «Ajustes»."),
    li("Mover: ","con el dedo, un solo dedo desplaza el plano aunque empiece sobre una pieza. Toca una pieza para elegirla. Para moverla, mantenla presionada medio segundo (se marca un aro y el teléfono vibra) y arrástrala. Con mouse basta arrastrar. Toca una pared o una ventana para cambiar su largo; sus puntas naranjas se arrastran."),
    li("Poner: ","elige Toma, Luz, Interr., Tablero o AC abajo y toca el plano. Sigues poniendo hasta que elijas otra. En «Más» hay otros símbolos: ventilador, extractor, ducha, calentador, bomba, estufa, interruptor doble y de 3 vías, GFCI, TV, datos, luz de pared, reflector, emergencia, timbre, caja de paso, medidor y, en «Motores y granja», motor monofásico y trifásico, mezcladora de masa, molino de maíz, picadora de zacate y mezcladora de alimento."),
    li("Tamaño de los símbolos: ","toca un símbolo y el ícono ⤢ de su barra: con «−» y «+», «Todos» cambia el tamaño de todos los símbolos del plano (lo normal), «Tipo» el de todos los de ese tipo (todos los tomas, por ejemplo) y «Este» solo ese. Lo normal es 50 % en el celular, 70 % en una laptop de 15″ y 100 % en un monitor grande; también lo cambias en ⋯ › Ajustes. Con «Tamaño fijo» (lo normal) miden siempre lo mismo con cualquier zoom, y el candado (a la derecha, junto al zoom) los fija o los suelta; solo si al alejarte se estorban, se separan un poco de su punto con una flecha corta y, si hay muchos juntos, quedan como una marca en su punto. La cruz fina que sale al tocarlo es su punto exacto. El PDF sale con el tamaño del plano."),
    li("Motores y granja: ","elige el motor, ponle sus hp y cómo se alimenta en su tarjeta (1 fase 230 V o 115 V, o 3 fases con variador, convertidor rotativo o estático). En Cargas ves la corriente, el cable, la pastilla, el desconectador y la sobrecarga que pide el NEC. Para una granja o un corral aparte, haz otra hoja con su tablero, tócalo y marca «Edificio aparte» con los metros desde el medidor: sale su alimentador y la demanda del servicio. «Normas y cálculos» en el menú ⋯ explica cada regla."),
    li("Pared y medida: ","elige Pared o Medida y arrastra de un punto a otro."),
    li("Flechas: ","elige «Flecha» (al final de la barra de abajo) y arrastra de donde sale a donde apunta. Con la flecha elegida, el rombo del medio la dobla (curva, o onda como la de un marcador), y cambias la punta, el color, el grosor y la nota. Va en su propia capa y sale en el PDF."),
    li("Flechas que señalan solas: ","cuando varios símbolos no caben en la vista (se encimarían), se separan un poco de su punto: cada uno sale aparte, suelto y sin círculo, con su número y una flecha larga y delgada, gris oscuro, recta, con una Z suavizada (una S) hacia las tres cuartas partes y su punta en el punto exacto (como en los planos de piezas). Acércate y se van solas; tocar el símbolo separado es tocarlo de verdad (elegirlo o moverlo). En ⋯ › Ajustes › «Flechas que señalan solas» las pones en «Automáticas» o «Apagadas», y la forma de la flecha en «Z suave», «Rayo» o «Recta». El tablero y el medidor se dibujan siempre pegados a la pared, por el lado de adentro del cuarto, nunca encima de ella (su punto exacto no cambia). No salen en el PDF."),
    li("Ventanas y puertas: ","toca «Ventana» o «Puerta» abajo y luego una pared. Con la abertura elegida cambias el tipo (ventana, ventana fija, puerta, puerta corrediza o hueco sin puerta), su ancho, su alto y, en las ventanas, el antepecho (del piso al borde de abajo del vidrio). En una puerta, «Abre al otro lado» y «Bisagra al otro lado» le cambian el giro; se dibuja con su arco. Esas medidas son las que descuentan la pintura de cada cara de pared."),
    li("Cuartos y pintura: ","toca «Cuarto» abajo y luego dentro de un cuarto cerrado: le pones nombre y ves su área, perímetro, volumen, cada cara de pared con lo que hay que pintar (pared menos puertas y ventanas) y el techo. Un cuarto exterior (patio, balcón) no cuenta techo. En el menú, «Cuartos y pintura» junta todos con las manos y lo que rinde un galón. Si eliges con «Varias» todas las paredes de un cuarto, su nombre y los muebles de adentro se mueven, giran y copian con ellas."),
    li("Ambientes: ","menú ⋯ › «Ambientes» (o abajo, en obra civil). Cada cuarto se ve en planta, en 3D y pared por pared, eligiendo a qué profundidad se ven los muebles; en baños y dormitorios hay modelos según dónde está la puerta; y en «Piso», «Cielo» y «Block» eliges las medidas y salen las cantidades (también en la Lista)."),
    li("Armar un ambiente rápido: ","menú ⋯ › «Armar un ambiente»: elige el tipo y el ancho × largo, toca los + donde van puertas y ventanas y, para pegarlo a otro, toca el nombre de la pared (Fondo, Izquierda…)."),
    li("Armar un cuarto: ","menú ⋯ › «Machotes y cuartos» › «Armar un cuarto». Escribe el nombre, el ancho × largo y el alto del techo; elige si las medidas son «Por dentro» (lo que mides con la cinta) o «De eje a eje», y marca «Exterior» si no lleva techo. Con «+ Puerta» o «+ Ventana» sumas cada abertura: la pared (arriba, abajo, izquierda o derecha), desde dónde empieza (vacío = centrada), ancho, alto y antepecho; en las puertas, hacia dónde abre y de qué lado va la bisagra. Se arma todo de una vez, en un lugar libre de la hoja, y si dos aberturas se montan te avisa antes de dibujar."),
    li("Gradas y muebles: ","en «Más» hay una sección de gradas, cocina, baño, lavandería, dormitorio y sala (cama, closet, sofá, estufa, refrigerador, inodoro, ducha…). Toca el que quieras, toca el plano y escribe su largo y ancho; se mueve con el dedo, se gira, se duplica y se acomoda con «Ajustar». Las gradas llevan escalones y la flecha de subida. No salen en la lista de materiales, pero sí en «Medidas para dibujar» y en el DXF."),
    li("Dos dedos: ","acercan y alejan el plano. Un dedo lo desplaza."),
    li("Lista: ","la pestaña de arriba se arma sola con lo que hay en el plano. Ahí agregas otros materiales y marcas lo que ya compraste."),
    li("Varias: ","toca «Varias» abajo (junto a Mover). Toca piezas para sumarlas o quitarlas, o arrastra un recuadro. Con varias elegidas, arrastra una y se mueven todas; también puedes girarlas, duplicarlas, alinearlas, repartirlas parejo o borrarlas juntas. «Todas» elige todo lo que no esté bloqueado en Capas. Paredes y ventanas también entran: así mueves un cuarto entero."),
    li("Duplicar: ","cada pieza, pared, puerta, ventana, texto y medida tiene su botón «Duplicar» en la tarjeta. Una pared se copia con sus puertas y ventanas, corrida un poco y con las puntas sueltas para acomodarla; una puerta o ventana se copia en el primer hueco libre de la misma pared (con aire entre las dos) y, si no cabe, te avisa."),
    li("Cota: ","elige varias piezas o paredes con «Varias» (o toca una pared sola) y toca «Cota». Te pregunta el lado (arriba, abajo, izquierda o derecha) y pone la medida de la primera a la última, ya escrita. Arriba y abajo miden el ancho; izquierda y derecha, el alto."),
    li("Compartir: ","menú ⋯ › «Compartir». Elige qué mandar: el PDF (plano y lista), el enlace del plano (va como un mensaje, sin archivo: al tocarlo se abre el plano; es lo más fácil por WhatsApp), la lista de materiales como texto, o la copia del plano (.json o .zip) para abrirla en otro teléfono. Toca «Compartir» y el teléfono abre su menú (WhatsApp, correo, Mensajes…). El PDF se arma al abrir el cuadro; cuando dice «Listo para mandar» ya puedes tocar. Si tu navegador no abre ese menú, usa «Guardar archivo», «Copiar enlace» o «Copiar texto»; «WhatsApp» abre WhatsApp con la lista (o el enlace) ya escrita. El PDF lleva el texto de verdad bajo el dibujo: se puede buscar y copiar."),
    li("Cajetín y hoja: ","menú ⋯ › «Cajetín y hoja». Escribe la obra, la ubicación, quién dibujó y la fecha («Hoy» la pone sola). Puedes poner también la escala gráfica (una regla en metros que sigue la escala de la hoja), la flecha de norte y el aviso de «estimación» para que nadie lo tome por plano final. Salen abajo a la derecha de cada hoja y en el PDF; la obra y la fecha también salen arriba en la Lista."),
    li("Foto de fondo: ","menú ⋯ › «Foto de fondo». Elige la foto de tu boceto (o un PDF escaneado) y queda detrás del plano para calcarla encima. Con un dedo la mueves, con dos la agrandas; abajo le bajas la opacidad, la giras un poco y, con «Calibrar», tocas dos puntos de la foto y escribes cuánto miden en la realidad para dejarla a escala. Se guarda solo en este aparato y no sale en el PDF salvo que pongas «Sale en el PDF»."),
    li("Volver al 0,0: ","el primer botón de abajo a la derecha (un punto con dos flechas) te lleva a la esquina 0,0 de la hoja y muestra la hoja entera; con la barra mínima está en el engranaje, «Origen 0,0». Si te sales de la hoja se pone azul y dice «Volver a la hoja» (con la barra mínima aparece solo, a la derecha). «Ver todo el plano» (el de las cuatro esquinas) te lleva a donde está lo dibujado."),
    li("Elegir varias: ","toca «Varias», luego toca piezas (símbolos, textos, medidas, paredes) para sumarlas o quitarlas, o arrastra un recuadro para tomar todo lo de adentro. «Todas» elige todo. Con varias elegidas puedes moverlas, girarlas, alinearlas, copiarlas o borrarlas juntas."),
    li("Agrupar: ","con 2 o más elegidas, toca «Agrupar»; desde ahí, al tocar una pieza se elige todo el grupo y se mueve junto. «Nombre» le pone nombre (por ejemplo «Cocina»). Para sumarle piezas: elige el grupo, toca «Varias» abajo, toca las piezas nuevas y «Agrupar» otra vez. Para sacar una: tócala dos veces (la segunda la elige sola) y «Sacar del grupo». «Desagrupar» suelta todo. En el menú ⋯ › «Grupos» están todos con su nombre, para elegirlos."),
    li("Girar: ","con una pieza elegida, toca «Girar» (cada toque gira 90°). Para otro ángulo, usa «Ajustar»."),
    li("Ajustar: ","con una pieza elegida, toca «Ajustar». Ahí escribes cuántos cm moverla (flechas), la llevas hasta la pared de ese lado (flecha con barra), la alineas con otra pieza (misma fila o misma columna) o la giras con los grados que escribas."),
    li("Atrás y Adelante: ","los botones de arriba deshacen y rehacen lo último que hiciste en todo el plano. Los de la tarjeta de una pieza solo mueven esa pieza hacia sus posiciones anteriores, sin tocar lo demás (se reinician al reabrir el editor)."),
    li("La hoja (papel): ","toca el nombre de la hoja (arriba a la derecha). Ahí están el fondo del papel (renglones, cuadros o blanco), la cuadrícula de apoyo con letras y números en los bordes (y si sale en el PDF), la escala de la hoja (1:20, 1:50, 1:100… o «Meter todo en la hoja»: el dibujo se achica o se agranda y las medidas no cambian, para mostrar todo un terreno), el tamaño del papel y agregar, copiar, mover o borrar hojas."),
    li("Ajustes: ","menú ⋯ › «Ajustes». Unidad (metros, cm, mm, pies, pulgadas o pies y pulgadas; en estas dos últimas las pulgadas salen en fracciones, como en magicplan: 10' 6 1/2\", 8' 1/4\", 5'), decimales y ceros al final (las cotas ya escritas se pasan solas a la unidad nueva); color de las cotas; imán y lupa; barras compactas o normales. Lo que escribas con su unidad se entiende solo: 3.5 m, 80 cm, 12 ft, 138 in, 12' 6 1/2\"."),
    li("Imán y lupa: ","con «Medida» elegida, el imán pega la punta a esquinas, bordes y centros de puertas y ventanas (un círculo verde dice a qué se pegó). La lupa muestra el dibujo limpio y ampliado junto al dedo mientras arrastras (con el dedo, no con el ratón): al medir, una mirilla chica con hueco y los puntos del imán que caen cerca, y debajo dice a qué se pegó. Al mover una pieza, un grupo o una pared mira la esquina o el borde que se acerca a una pared u otra pieza, con más aumento mientras menos falta, y escribe cuánto: naranja = falta, verde = pegada, rojo = traslape. Se prenden y apagan en la barra de Medida o en Ajustes."),
    li("Barra mínima (celular y ordenador): ","abajo hay una píldora opaca con un engranaje y cinco iconos: Eléctrico (el «$» del interruptor), Obra civil, Plomería, Muebles y Dibujo. Desliza hacia arriba sobre la píldora para verla fuerte, y hacia arriba sobre un icono para ver todo lo de esa categoría (tocarlo hace lo mismo). En el ordenador (pantallas de 700 px o más) es la misma pero más extendida: queda centrada, con el nombre bajo cada icono y más atajos; ahí haces clic en el icono (o lo arrastras hacia arriba), la rueda del ratón corre la tira de lado a lado y Esc la esconde. Hacia abajo la baja y otra vez la esconde. Los botones de la derecha del plano (acercar, alejar, ver todo, 0,0, cuadrícula y tamaño fijo) no se ven en esta barra: están en la tira del engranaje, y el «Volver a la hoja» se asoma solo si te sales de la hoja. A la derecha del engranaje salen los atajos: primero la flecha de seleccionar (suelta la herramienta y vuelve a Mover), de segundo siempre lo último que usaste y después los botones que más usas (hasta cinco atajos en el celular y nueve en el ordenador, según lo ancho de la pantalla); esos se ordenan solos según lo que usas (lo de esta semana pesa más que lo de hace un mes) y en Ajustes › «Atajos junto al engranaje» los apagas o borras lo aprendido. Al tocar el plano se baja sola, salvo que estés poniendo algo o tengas una pieza elegida. Arriba, otra píldora con Atrás, Adelante, Hojas (una hoja con su número; con varias hojas, las flechas de sus lados pasan a la anterior o la siguiente, de una en una), Capas (con la cifra de las ocultas o bloqueadas), Lista y «Guardar y abrir» (el disquete). Con esta barra no hay el menú largo ⋯: donde esta ayuda diga «menú ⋯ › algo», búscalo en su categoría (Eléctrico, Obra civil, Plomería, Muebles o Dibujo), en el engranaje o en «Guardar y abrir». Para volver a las barras de siempre: engranaje › Ajustes › Pantalla › Completa."),
    li("Tarjeta por páginas (barra mínima): ","al tocar una pieza, su tarjeta enseña una página a la vez, con pestañitas arriba. La primera abre de una vez con «Mover» (cuánto escribes, flechas, a la pared, alinear y girar) y, en paredes, ventanas, muebles y medidas, también los cuadros de medida (largo, ángulo y el texto de la medida). Las otras páginas: Pieza (tipo, nombre y datos), Tamaño (en los símbolos), Estilo (colores y formas), Altura y Recorrido. Cada pieza que tocas abre en la primera página; si vuelves a tocar la misma, se queda donde estabas. Se cambia de página tocando la pestañita o deslizando el dedo a los lados. Duplicar, Borrar, Atrás y Adelante quedan arriba. En «Recorrido» de un símbolo de circuito ves su circuito, el tablero, los metros de tubo hasta esa pieza y el botón «Ver el recorrido», que encuadra todo el trayecto. La flechita de la izquierda recoge la tarjeta."),
    li("Guardar y abrir: ","una sola ventana (arriba a la derecha con la barra mínima; con las barras de siempre, menú ⋯ › «Guardar y abrir…») con dos pestañas. «Guardar»: una versión con nombre, el archivo .json o comprimido .zip (o su texto; se baja como plano_electrico_proyecto_aaaammddhhmm.json con el «Nombre del proyecto» que escribes ahí, que es la «Obra» del cajetín), el PDF con su vista previa para imprimir y «Compartir» por WhatsApp o correo. «Abrir» (es la misma ventana que «Mis planos») tiene cada cosa en su apartado: «Abierto ahora» (en verde, con su nombre), «Nuevo desde cero» (en blanco o con el ejemplo), «Guardados en este navegador», «Desde un archivo (.json o .zip)» (ahí también se pega un enlace del plano) y «Versiones guardadas». Un plano nuevo o de archivo se abre aparte y el que tenías queda guardado; abrir una versión sí reemplaza el abierto."),
    li("Teclado (ordenador): ","una tecla por herramienta, como en SketchUp: Espacio mueve y elige, T mide, R arma un cuarto con solo escribir el ancho y el largo («4x3» y Enter), W pared, D puerta, V ventana, L luz, O toma, S interruptor, B tablero, H tubería, U o E los muebles con despiece y Mayús + U (o Mayús + E) los que no llevan despiece, como cama, sofá, closet o refri (se abre un buscador: escribes el nombre, ↑ ↓ eliges y Enter lo pone en el plano)… Al trazar o poner algo escribes el valor y Enter: el largo de una pared, un tubo, una medida o una flecha (4.5, 150cm, 12' 6\"), el ancho de una puerta, una ventana o un mueble («3x4» es ancho por largo) o la altura de un símbolo. Se escribe justo después de soltar o poner (un solo paso de Deshacer) y, con pared, tubo, medida y flecha, también con el botón apretado o tras un arrastre muy corto que solo marca la dirección. Si no escribes nada, Enter deja la pieza como quedó y termina (vuelve a Mover). Esc cierra lo de más arriba, de a una cosa por toque, y sin nada abierto suelta lo elegido y la herramienta. Ctrl+Z y Ctrl+Y deshacen y rehacen; Supr borra; las flechas mueven lo elegido un paso (con Ctrl, diez); Ctrl+D duplica, Ctrl+A elige todo, Ctrl+G agrupa, Ctrl+S guarda, Ctrl+O abre, Ctrl+P las hojas; + y − acercan y alejan, 0 muestra todo (si acabas de poner algo, primero Esc). Con «?» (o en ⋯ › «Teclas del ordenador…») ves todas, y al dejar el cursor sobre un botón sale una burbuja con su tecla."),
    li("Botón atrás del teléfono: ","cierra lo que tengas abierto, de a una cosa por toque, hasta llegar al plano (el diseñador, las ventanas, el menú, las capas, la lista, las barras de la barra mínima, lo elegido, la herramienta en uso y «Solo plano»). Ya en el plano avisa «Toca atrás otra vez para salir»; con otro toque seguido sales de la app. En el iPhone con la app instalada solo cierra lo abierto (ahí no hay atrás para salir)."),
    li("Vista previa de impresión: ","antes de sacar el PDF o de imprimir, menú ⋯ › «Vista previa e imprimir…» (en la barra mínima, «Guardar y abrir» › «Vista previa e imprimir…»). Ves cada hoja como saldrá en el papel, con zoom fijo: 100 % es el tamaño real del papel y «Ajustar» la mete entera en la pantalla. Abajo dice el papel y la escala del dibujo, y deja cambiar el tamaño de los símbolos en el papel (dice cuánto mide un toma en milímetros). Desde ahí guardas el PDF, lo compartes o lo imprimes."),
    li("Muebles con despiece: ","en la categoría Muebles, «Con despiece» enseña cada mueble (de fábrica o tuyo) con sus piezas, materiales y herrajes antes de ponerlo; desde ahí lo pones, lo clonas o lo editas. Arriba hay un buscador: escribes una palabra (cama, closet, cajones, bisagras…) y salen solo los muebles que la llevan en el nombre, el grupo o las piezas; no importan los acentos ni las mayúsculas, y «cajones» vale igual que «cajón» y «2» que «dos». En el ordenador, la tecla U o E abre esta pantalla con el cursor ya en el buscador: ↑ ↓ te mueven por lo que salió, Enter pone el elegido en el plano y Esc borra lo escrito (otro Esc cierra). Mayús + U (o Mayús + E) abre lo mismo para los muebles sin despiece: cama, sofá, closet, refri, estufa, inodoro, gradas… Los que van en el piso traen su zócalo (con su alto, que se cambia), y cada herraje (tornillos, bisagras, correderas) lleva su precio y su tienda. En un mueble ya puesto, «Clonar y editar» hace una copia para esta pieza y la abre en el diseñador, sin tocar el original. «Diseñar» abre el diseñador en blanco."),
    li("Más pantalla: ","el botón «Solo plano» (arriba a la derecha del plano, junto a «Recorrido» y «Capas»; también en el menú ⋯ o deslizando la barra de herramientas hacia abajo) esconde las barras; para volver, toca «Ver barras» (el mismo botón), la rayita de abajo o deslízala hacia arriba. Mantén presionado medio segundo un punto vacío y se abre un abanico alrededor del dedo con Atrás, Mover, tus herramientas más usadas y Solo plano: suelta encima de una, o levanta el dedo y toca la que quieras. La tarjeta de una pieza se recoge con la flechita de su título, y en Ajustes puedes poner las barras compactas."),
    li("Ver la casa completa y la torre: ","toca el icono de hoja (con su número) › «⌂ Casa»; con las barras de siempre, «⌂ Casa» está junto a las hojas. Salen «Pisos», «Torre» (todos los niveles en isométrico), «Fachadas» y «Cortes». También desde la lupa: escribe «torre» o «casa»."),
    li("Ver una pared de frente: ","engranaje «Pantalla» › «Ver pared» (o Mayús + V, o el botón «Ver pared» en la tarjeta de una pared, puerta, ventana, pieza o mueble). Si no hay nada elegido, tocas la pared que quieres ver. Escoges «Por dentro» o «Por fuera» y «2D recto» o «Isométrica»: salen la regla de alturas, el techo, una persona de 1.70 m, las guías (tomas, interruptores, tablero, mesón, puerta) y la bajada del tubo de cada caja («Tubos»). Toca una pieza para elegirla y arrástrala: arriba o abajo cambia su altura, a los lados la corre por la pared; también escribes el número en el panel."),
    li("Línea guía y eje fijo: ","al dibujar una pared o medida, cuando la punta queda a la altura de una esquina (en x o en y) sale una línea punteada desde esa esquina: ahí ves a qué punto de la pared cae. Si te quedas quieto un momento sale una cruz y el punto queda fijado; al mover el dedo recto (arriba o abajo, o a los lados) la x o la y no se mueve aunque el dedo tiemble, hasta que te desvías de lado más de un 60% de lo que avanzas. Quieto otra vez, se fija de nuevo. Se apaga con el botón «Eje» de la barra de Pared o Medida, o en Ajustes."),
    li("Varias hojas a la vez: ","con dos o más hojas, la tira de hojas trae los botones «Ver 1 · 2 · 3 · 4 · Todas». Las hojas se ven juntas en una sola vista, una al lado de la otra (en fila, en columna o en cuadro, según lo que quepa mejor), cada una con sus colores. La hoja de trabajo lleva un marco azul; toca otra para trabajar en ella, igual que tocar su pestaña, y la pantalla no se mueve. Arrastrar sobre otra hoja solo mueve la vista. El zoom y el desplazamiento valen para todas; el botón de la esquina 0,0 las vuelve a mostrar todas."),
    li("El ángulo no se mueve con el dedo: ","al arrastrar la punta de una pared, medida o cota solo cambia el largo, sobre su misma línea (con el imán, la punta queda a la altura del punto notable). Las paredes que salen de esa esquina se acomodan sin girar: si es la esquina de un cuarto, el cuarto se hace más ancho o más largo sin torcerse. Mover una pared o varias juntas tampoco gira nada. El ángulo se cambia solo en el menú de la pared o de la medida («Ángulo (°)»). Una pared o medida nueva sí toma el ángulo del dedo. Si prefieres arrastrar a mano libre: ⋯ › Ajustes › «Ángulo al arrastrar con el dedo» › Libre."),
    li("Calibrar, ángulo y cotas: ","con una pared elegida, «Calibrar» te deja escribir cuánto mide en la realidad: o se estira el dibujo entero hasta esa medida (la hoja puede crecer) o solo cambia la escala y los números, como elijas en «Al calibrar». En «Ajustar» está la fila «Ángulo»: «Enderezar» la deja en el ángulo recto más cercano, «⊥ a la vecina» la pone perpendicular a otra y «Gira desde el 1/2» elige desde qué punta gira. Una cota se mide de eje a eje, por fuera o por dentro de las paredes; si sabes el grueso real, escríbelo en «Grueso de pared»."),
    li("Capas: ","el botón «Capas» (arriba a la derecha del plano; con la barra mínima, en la píldora de arriba, junto a Hojas) bloquea u oculta textos, medidas, ventanas, paredes, símbolos o las líneas del recorrido de tubería mientras editas, para no tocarlos sin querer. Cada grupo con nombre sale ahí también como una capa propia (por ejemplo «Cocina»): lo ocultas o lo bloqueas igual. El PDF y la lista siempre salen completos."),
    li("Versiones: ","en el menú, «Versiones guardadas» guarda el plano con un nombre y lo abre después. Todo se guarda solo."),
    li("Machotes: ","en el menú, «Machotes y cuartos». Ahí está «Armar un cuarto» (mira el punto de abajo). Lo que elijas con «Varias» (o todo el plano, si no eliges nada) lo guardas con un nombre y después lo pones en cualquier plano, las veces que quieras; si elegiste todas las paredes de un cuarto, también se guardan su nombre y sus muebles. «Plano nuevo en blanco» (en el menú, o en Guardar y abrir › Abrir) empieza otro sin tocar el que tienes."),
    li("Símbolos y muebles propios: ","menú ⋯ › «Diseñar símbolos y muebles…». Con «＋ Nuevo» dibujas un símbolo (formas sobre una cuadrícula, con lupa) o un mueble con sus medidas reales, lo guardas en tu biblioteca y sale en «Más» para ponerlo en el plano; «Exportar» e «Importar» pasan un símbolo o toda la colección en un archivo .json. Un mueble puede llevar despiece: cada pieza con su medida, material y canto, y los herrajes (bisagras, correderas…). «Despiece de los muebles del plano» saca la lista de piezas para cortar, numeradas, por mueble o todo junto, y el CSV para Excel; «Ver cómo se cortan» dibuja cada lámina con las piezas, el canto, los sobrantes y los cortes de sierra, y «Para el optimizador» copia la lista en milímetros para teclearla en un optimizador de cortes en línea. «Guía de estándares» trae las medidas, cantos y reglas de armado más usadas. En «Más» › «Gradas y muebles» › «Muebles con despiece» hay 15 módulos ya armados (gabinetes, torre de horno, ropero, cajonera, escritorio, mueble de TV, de baño…), con botones de ancho y «Fila de módulos…» para poner varios pegados de una vez."),
    li("Tubería de agua y drenaje: ","en «Más» (se llama «Tubo» mientras la usas) elige agua fría, agua caliente, drenaje (WC y aguas grises), drenaje pluvial o ventilación, escoge el diámetro y arrastra de punta a punta. Se pega a las puntas de otros tubos, a las esquinas y a los símbolos de agua (cisterna, caja de registro, bajante…); si empiezas en medio de otro tubo del mismo tipo, sale una derivación. Los drenajes llevan pendiente (1 a 4 %) y una flecha hacia donde corre el agua. Toca un tubo para cambiar su tipo, diámetro o largo, invertirlo, duplicarlo o borrarlo. Cada tipo se oculta por separado en «Capas», y en la lista salen los metros, codos y tees; también en el PDF y en el DXF. «Metros de tubería…» resume todo por diámetro."),
    li("Acometida y cargas: ","en la Lista, pestaña «Cargas», están la carga de cada circuito, su caída de tensión y la acometida. Pon el símbolo «Medidor» (en «Más») donde va el medidor principal; escribe en «Cargas» (o en la barra del medidor) cuántos metros hay del transformador de la calle al medidor y si el cable es de cobre o aluminio. Sale el cable que aguanta la pastilla principal sin pasar del 2 % de caída, el tubo del medidor al tablero y la caída total hasta la toma más lejana (lo recomendado es no pasar del 5 %). También va al PDF y a la lista de materiales."),
    li("Terreno (linderos): ","Obra civil › «Terreno» (o menú ⋯ › «Terreno (linderos)…»). Escribe el frente y el fondo y se dibuja el lote con línea de punto y raya, el largo de cada lado, su nombre y el área (con las varas² si usas metros). Tócalo por su línea o su nombre para arrastrar las esquinas, o el «+» del medio de un lado para agregar una esquina. En «Esquinas y lados…» escribes a cuánto está cada esquina del 0,0 de la hoja (con signo menos si queda antes del papel) y el largo y el ángulo de cada lado. Puede ser más grande que la hoja: lo que sale del papel se ve con una hoja más grande o a otra escala, y «Que quepa todo» pone la hoja a la escala redonda más grande en la que entran el terreno y el dibujo (las medidas no cambian). Tiene su capa «Terreno», sale en el PDF, en Medidas para CAD y en el DXF (capa TERRENO)."),
    li("¿Cabe el tablero?: ","elige el tablero y escribe el ancho, el alto y el fondo de su caja (página «Cabe» o botón «¿Cabe?»). Te dice si cabe en la pared (el hueco libre entre esquinas, puertas y ventanas), bajo el techo, con el interruptor más alto a 2.0 m o menos (NEC 240.24) y con el espacio libre de 0.9 × 0.76 m al frente (NEC 110.26). En el plano, el tablero elegido muestra lo que ocupa en la pared (verde si cabe, rojo si no) y el espacio de trabajo con línea punteada. «Acomodar» lo corre por la pared hasta donde quepa."),
    li("Varios planos: ","en este aparato caben hasta nueve. Un plano nuevo (en blanco, de ejemplo o de un archivo) no pisa el que tienes: queda cada uno por su lado y la app vuelve a abrir el último que usaste. «Mis planos» (la ficha de arriba o el botón Plano N de la barra) los lista: «Abrir» cambia a ese (el de ahora queda guardado); en «Más opciones» están «Abrir en otra pestaña» (quedan los dos abiertos), «Ver al lado» (solo muestra sus hojas junto a las de este plano), su copia y borrar. La nube guarda solo el plano 1: de los otros saca su copia (.json). Las versiones, los machotes y los precios son comunes a todos."),
    li("Hojas: ","la tira de arriba del plano tiene una hoja por nivel (Nivel 1, Nivel 2…). Toca una para verla, «+» para agregar otra y la hoja abierta para cambiarle el nombre, copiarla, moverla, borrarla, elegir su escala o el tamaño del papel (carta, doble carta, grande…); cada hoja tiene su propia escala. La Lista y el PDF suman todas las hojas, y los números de las tomas y luces siguen de una hoja a la otra."),
    li("Machote con IA: ","menú ⋯ › «Machote con IA». Copia las instrucciones, pégalas en tu chat con la IA junto con la foto del plano y pega aquí el JSON que te devuelva. Cada cuarto puede traer su nombre, medidas, techo, sus puertas y ventanas por pared (con ancho, alto, antepecho, hacia dónde abre y bisagra) y dónde va su nombre; también muebles (sueltos o en fila contra una pared; los módulos como gabinetes, cajoneras, clósets, camas, mesas y la cocina en L vienen con su despiece, su material y sus parámetros), gradas, símbolos con sus datos (altura, motores, tablero), tuberías, terreno, acometida y varios niveles. Las instrucciones que copias ya traen la lista de módulos y de materiales con un ejemplo, para que la IA arme el JSON igual. Se abre como plano nuevo y puedes tocar Deshacer. «Probar con el ejemplo» te enseña el formato."),
    li("Que la IA cambie o revise tu plano: ","en la misma pantalla, «Tu plano → la IA»: escribe lo que quieres y toca «Descargar archivo» o «Compartir». Adjunta el .json en tu chat y escribe «Sigue las instrucciones del archivo». Pega (o abre) lo que te responda: primero ves lo que se agrega, cambia y borra; «Aplicar cambios» lo pone y «Deshacer» lo quita. La app no usa IA ni internet."),
    li("Abrir un plano guardado: ","en el menú, «Abrir plano de un archivo (.json)» elige la copia que guardaste. Reemplaza el plano de ahora, pero antes lo guarda como versión y puedes tocar «Deshacer»."),
    li("Recorrido de tubería: ","con un tablero en el plano, toca «Recorrido» (arriba a la derecha) y se arman solos los circuitos: de cada tablero salen los tubos hasta cada caja, cada luz se enlaza con el interruptor más cercano y la Lista usa los metros reales de tubo y cable. Para cambiar qué luces prende un interruptor, tócalo y elige «Luces que prende». Para ver solo el trayecto de una pieza, tócala y en la pestaña «Recorrido» (con las barras completas, en «Circuito») elige «Esta pieza» (del tablero hasta ella, con los metros), «Su circuito» o «Todos» los recorridos; un tablero trae «Sus circuitos»."),
    li("Varios circuitos en un mismo ducto: ","en «Recorrido» toca «Dibujar un ducto» y ve tocando por dónde pasa, empezando en el tablero o en una caja: las luces, tomas e interruptores que queden cerca se enganchan en orden, sean del circuito que sean. Antes de aplicar ves qué circuitos van juntos, el diámetro y los metros. «Sugerir juntar circuitos» los busca solo."),
    li("Tubo, diámetro y registros: ","en Lista › «Tubo y cable» escribes el largo de cada tubo (3 m es lo normal, como se venden) y la Lista cuenta piezas de ese largo, sin bajar de las que salen de cortar cada tramo. El diámetro sale solo, circuito por circuito, según el calibre y los hilos que lleva. Si un tramo de tubo pasa de «Registro cada» (15 m; 0 = ninguno) lleva un registro: lo hace la caja octagonal de una luz de techo que pase a 1,5 m o menos, y si no hay, la Lista suma una caja de registro. En «Ver en el plano» se marca como «registro». Cada tramo de tubo y cada bajada lleva como mínimo 2 abrazaderas por tubo y una cada metro; el recorrido dice los ductos y abrazaderas de cada circuito (y la tarjeta de la pieza, hasta ahí) y la Lista suma las abrazaderas con tornillo y taco. Se cambian en «Recorrido» › «Ductos y abrazaderas» o en la Lista (0 = no contarlas)."),
    li("Circuitos a mano: ","con un tablero en el plano, toca un toma, una luz o un equipo y «Circuito»: ves en cuál está y la pasas a otro o a uno nuevo (con «Varias» puedes pasar varias a la vez; las luces van con su interruptor). En «Recorrido», «Editar» en un circuito cambia su pastilla (15, 20, 30 A, 2 polos…), el calibre del cable (#14 a #6), el tipo de cable (hilo suelto, que es lo normal, o un cable con forro: TSJ, encauchetado, multiconductor, armado u otro que escribas, con 2, 3 o 4 hilos) y su nombre. Lo que cambies deja ese circuito «fijo»; «Automático» lo suelta. La lista de materiales y los metros se rehacen solos: el cable con forro sale en su propia fila, aparte del hilo suelto THHN."),
    li("Orden y cajas de registro: ","una caja de registro que pongas a menos de 2 m del tubo entra sola al recorrido y de ella siguen las salidas cercanas. Para elegir tú el orden, toca una luz o toma y «Ordenar tocando»: toca en orden (la primera sale del tablero) y, para abrir una rama, toca una ya numerada. «Quitar último» o «Atrás» deshacen. En cada luminaria eliges «Caja de registro»: Auto (solo en tramos largos), Sí (el tubo de otro circuito que pase a 2 m o menos entra y sale por su caja) o No."),
    li("Cajas: ","la lista de materiales ya cuenta las cajas de cada pieza (octagonal por luz, rectangular 2x4 por toma e interruptor, cuadrada 4x4 por 240 V y equipos). Para verlas en el plano, abre «Capas» y toca «Mostrar» en «Caja de cada pieza»: se dibujan bajo cada símbolo y salen en el PDF y en la leyenda. En «Más» › «Cajas de registro» hay registro octagonal, rectangular, caja de paso y registro de concreto en el suelo; se ponen donde van, viven en la capa «Cajas» (se pueden ocultar o bloquear) y entran a la lista."),
    li("Cargas: ","en la pestaña Lista, toca «Cargas». Con un tablero en el plano, cada circuito muestra su carga en VA y amperios contra su pastilla, la caída de tensión hasta la caja más lejana (lo recomendado es no pasar del 3 %), la fase en que queda y el diámetro del tubo; abajo, la potencia que se supone por pieza, que puedes cambiar (por ejemplo, un aire de 2 toneladas). Con «Editar» cambias la pastilla, el cable o repartes las piezas. Sale también en el PDF, sección E."),
    li("Precios de referencia: ","en la pestaña Lista, toca «Precios». Escribe dónde cotizas (una tienda) y el precio de cada material; si cambias de tienda puedes comparar, y el total te dice cuánto sale todo en cada una. En «Materiales y precios» está «Catálogos de tiendas»: cada tienda (Maderas San Miguel viene incluida; CELASA, Novex, EPA, Cemaco…) es un archivo con sus productos y precios, que subes en JSON, CSV o Excel, pegas como texto o lees de la carpeta «catalogos» del sitio; en el despiece, «Buscar precio» en un herraje lo busca ahí y le pone el precio y la tienda. Cuando una tienda cambia sus precios, «Actualizar mis precios» (en Catálogos de tiendas) los pone al día en esos herrajes y en las maderas de San Miguel, mostrando antes lo que cambia y sin tocar lo que escribiste a mano. Los precios se guardan en tu aparato, sirven para todos tus planos y se pasan en «Copia del plano». En el PDF solo salen si activas «Poner los precios en el PDF»."),
    li("Medidas para dibujar: ","en la pestaña Lista, toca «Medidas». Trae el plano con números (P = pared, V = ventana), tablas con las coordenadas en metros, cm o mm desde la esquina de abajo a la izquierda, y «Guardar DXF» para abrirlo en AutoCAD o SketchUp Pro.")
  ]),h("div",{class:"acts hlp"},[mkBtn("Buscar una función","",function(){openBuscar()}),mkBtn("Primeros pasos","",function(){tourStart()}),mkBtn("Ver todas las teclas","",openTeclas),mkBtn("Entendido","on",function(){d.hidden=true})])]));
  d.hidden=false;
}
/* ---------- copia del plano en archivo (.json) o en texto ---------- */
function planEnvelope(){
  var B=computeBOM();
  return JSON.stringify({tipo:"plano-electrico",version:1,guardado:new Date().toISOString(),
    resumen:{salidas:B.salidas,tomas:B.c.t120+B.c.t240,interruptores:B.c.sw,luces:B.c.luz},precios:prExport(),plano:S});
}
function parsePlanText(text){
  var r=planDesdeTexto(text);
  FACIL.err=r.st?"":(r.err||"");
  if(r.st&&r.avisos&&r.avisos.length)FACIL.last={avisos:r.avisos};
  if(r.st&&r.precios)prMerge(r.precios);   // los precios de la copia se suman a los de aquí
  return r.st||null;
}
function stamp(){var d=new Date(),p=function(n){return(n<10?"0":"")+n};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
/* el nombre de la copia del plano: plano_electrico_<proyecto>_<aaaammddhhmm>.json. El proyecto es la «Obra» del cajetín (sin ella, no lleva esa parte);
   va en minúsculas, sin acentos ni espacios, para que se ordene y se abra bien en cualquier aparato */
function stampFull(){var d=new Date(),p=function(n){return(n<10?"0":"")+n};return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())}
function nameSlug(s){
  s=String(s==null?"":s).toLowerCase();
  try{s=s.normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
  catch(_){s=s.replace(/[áàäâã]/g,"a").replace(/[éèëê]/g,"e").replace(/[íìïî]/g,"i").replace(/[óòöôõ]/g,"o").replace(/[úùüû]/g,"u").replace(/ñ/g,"n")}
  return s.replace(/[^a-z0-9]+/g,"_").replace(/^_+/,"").slice(0,40).replace(/_+$/,"");
}
function copiaNombre(ext,obra){
  var o=nameSlug(obra!=null?obra:(S.cj&&S.cj.ob));
  return"plano_electrico"+(o?"_"+o:"")+"_"+stampFull()+"."+(ext||"json");
}
function openBackup(){
  var d=$("dlg");d.textContent="";
  var msg=h("p",{class:"msg"}),out=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Texto de la copia"}),inp=h("textarea",{class:"sm",placeholder:"…o pega aquí el texto de la copia","aria-label":"Pegar texto de la copia"});
  inp.placeholder="…o pega aquí el enlace o el texto de la copia";
  out.hidden=true;
  function say(txt,bad){msg.textContent=txt;msg.className="msg"+(bad?" bad":"")}
  function showOut(){out.value=planEnvelope();out.hidden=false}
  function pickText(){out.focus();out.select();try{out.setSelectionRange(0,out.value.length)}catch(_){}}
  function fallbackCopy(){
    showOut();pickText();
    var ok=false;try{ok=document.execCommand("copy")}catch(_){}
    say(ok?"Texto copiado. Pégalo en una nota o mándatelo por mensaje.":"Mantén presionado el texto de abajo y elige Copiar.",!ok);if(ok)bkHecha();
  }
  var bSave=mkBtn("Guardar archivo","on",function(){
    if(!DL){say("Aquí no se pueden guardar archivos. Usa «Copiar texto».",true);return}
    DL.save({filename:copiaNombre("json"),data:planEnvelope()}).then(function(){say("Copia guardada.");bkHecha()},function(err){
      var c=err&&err.code;if(c==="declined")return;
      say(c==="host_unavailable"||c==="unavailable"?"Tu app no deja guardar archivos. Usa «Copiar texto» y pégalo en una nota.":"No se pudo guardar el archivo. Usa «Copiar texto».",true);
    });
  });
  var bCopy=mkBtn("Copiar texto","",function(){
    var txt=planEnvelope();
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){say("Texto copiado. Pégalo en una nota o mándatelo por mensaje.");bkHecha()},fallbackCopy);
    }else fallbackCopy();
  });
  function tryLoad(text){
    var st=parsePlanText(text);
    if(!st){say(FACIL.err||"Eso no parece una copia de este editor. Tiene que ser el archivo .json o el texto que sale de «Copiar texto».",true);return}
    d.hidden=true;abrirAparte(st,"archivo");
  }
  var fi=h("input",{type:"file",accept:ENL_ACCEPT});
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    leerPlanArchivo(f,tryLoad,function(t){say(t,true)});
  });
  var bFile=h("label",{class:"bt filebtn"},["Elegir archivo",fi]);
  var bLoad=mkBtn("Abrir copia","",function(){enlPegado(inp.value,tryLoad,function(t){say(t,true)})});
  var showSave=DL||!dlAsked;
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Copia del plano"}),
    h("p",{text:"Tu plano ya se guarda solo, en este aparato y en la nube. Esto sirve para sacar una copia en archivo, guardar una versión o pasarlo a otro teléfono."}),
    h("div",{class:"sec",text:"Guardar"}),
    h("div",{class:"acts l"},showSave?[bSave,bCopy]:[bCopy]),
    out,
    h("div",{class:"sec",text:"Abrir una copia"}),
    h("div",{class:"acts l"},[bFile]),
    inp,
    h("div",{class:"acts l"},[bLoad]),
    h("p",{class:"fine",text:"La copia se abre aparte: el plano de ahora queda guardado en este navegador."}),
    msg,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
/* «Abrir plano de un archivo»: el selector de archivos se abre al tocar, sin pasar por el diálogo de la copia */
var planFileInput=null;
function pickPlanFile(){
  if(!planFileInput){
    planFileInput=h("input",{type:"file",accept:ENL_ACCEPT,"aria-label":"Archivo del plano (.json o .zip)"});
    planFileInput.style.cssText="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(planFileInput);
    planFileInput.addEventListener("change",function(){
      var f=planFileInput.files&&planFileInput.files[0];if(!f)return;
      leerPlanArchivo(f,function(txt){
        var st=parsePlanText(txt);
        if(!st){toast(FACIL.err||"Ese archivo no es una copia de este editor. Tiene que ser el .json o .zip que sale de «Copia del plano».");return}
        abrirAparte(st,"archivo");
      },toast);
    });
  }
  planFileInput.value="";
  planFileInput.click();
}
function updateUndo(){$("bUndo").disabled=hi<=0;$("bRedo").disabled=hi>=hist.length-1}
function updateBadge(){var n=0;allSyms().forEach(function(s){if(s.on!==0&&isSalida(s.t))n++});$("badge").textContent=String(n);dockSync()}

/* ---------- teclado (para la compu) ---------- */
function bindKeys(){
  document.addEventListener("keydown",function(e){
    if(sdOpen)return;
    var tg=e.target&&e.target.tagName,mod=e.ctrlKey||e.metaKey,key=String(e.key||"").toLowerCase();
    /* primero la lista de teclas de teclas.js (Espacio, T, R, W…; Ctrl+S, O, P, D, A, G; + − 0; Inicio, RePág…); Ctrl+S, Ctrl+O y Ctrl+P valen también con el cursor en un campo, para que el navegador no abra sus ventanas */
    if(tkKey(e))return;
    if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT")return;
    if(mod&&key==="z"){e.preventDefault();if(e.shiftKey)redo();else undo();return}
    if(mod&&e.key.toLowerCase()==="y"){e.preventDefault();redo();return}
    if(e.key==="Delete"||e.key==="Backspace"){if(sel){e.preventDefault();deleteSel()}else if(ms){e.preventDefault();msDelete()}return}
    if(e.key==="Escape"){selectObj(null);setTool("select");closeMenu();return}
    var o=selObj(),dir={ArrowLeft:"l",ArrowRight:"r",ArrowUp:"u",ArrowDown:"d"}[e.key];
    if(dir&&!e.altKey&&(ms||(o&&/^(sym|txt|obj|dim|win|wall|pipe|ter)$/.test(sel.kind)))&&!($("dlg")&&!$("dlg").hidden)){
      e.preventDefault();kbMover(dir,kbCm(e));
    }
  });
}
