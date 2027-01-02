/* ================= BARRA MÍNIMA (celular y ordenador): un engranaje y cinco categorías que se deslizan =================
   Abajo del plano queda una píldora chiquita y opaca con seis iconos: Eléctrico (un interruptor), Obra civil (ladrillos),
   Plomería (una gota), Muebles (un sofá), Dibujo (un lápiz) y, aparte, el engranaje (zoom, ver todo, 0,0, cuadrícula, tamaño fijo, ver una pared de frente, capas, hojas, cajetín, ajustes).
   · Nivel 0: opaca. Nivel 1: se deslizó una vez hacia arriba y se ve fuerte. Nivel 2: se deslizó hacia arriba sobre uno de los
     iconos (o se tocó): arriba de la píldora sale su tira, con todo lo de esa categoría y nada de otra.
   · Hacia abajo baja todo; otra vez hacia abajo la esconde (queda la rayita de «Solo plano», que la saca de nuevo).
   · Tocar el plano la baja sola, salvo que haya una herramienta en uso o una pieza elegida: ahí se queda hasta deslizarla hacia abajo.
   · Arriba: otra píldora opaca con Atrás, Adelante, Hojas, Lista y «Guardar y abrir» (las hojas salen deslizando hacia abajo).
     «Guardar y abrir» es una sola ventana con todo lo de guardar, abrir, PDF, imprimir y compartir: aquí ya no hay menú largo ⋯.
   A la derecha del engranaje van la flecha de seleccionar (siempre primera), lo último que usaste (siempre segundo) y los botones que más usas, por peso de uso (atajos.js).
   Cada cosa sale en un solo lugar: la columna de botones de la derecha (zoom, 0,0, cuadrícula, candado) no se ve aquí, está en el engranaje;
   solo se asoma el 0,0 cuando te sales de la hoja.
   En una pantalla ancha (ordenador o tableta, de 700 px para arriba) es la misma barra pero más extendida: centrada abajo, con el nombre bajo cada icono,
   hasta nueve atajos y la tarjeta de la pieza con un ancho cómodo. Con el ratón se hace clic (o se arrastra hacia arriba), la rueda corre la tira y Esc la esconde.
   Los botones de siempre (barra de arriba y herramientas de abajo) se pueden volver a poner en Ajustes › Pantalla › «Completa». */
var DK={lv:0,cat:"",last:"ele",noClick:0,top:0,tip:0},DKEL=null,DKMAP={};
var DKI={
  tec:'<path d="M2 13l10-8 10 8"/><path d="M6 10v9M12 5.5V19M18 10v9M4 19h16"/>',
  amb:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  arm:'<path d="M4 4h16v16H4z"/><path d="M12 8v8M8 12h8"/>',
  rec:'<path d="M4 19c3-9 7 3 10-6s4-6 6-8"/><circle cx="4" cy="19" r="1.4"/><circle cx="20" cy="5" r="1.4"/>',
  car:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  uni:'<path d="M12 3v4"/><rect x="9.5" y="7" width="5" height="4" rx=".6"/><path d="M12 11v3M5 14h14M5 14v6M12 14v6M19 14v6"/>',
  nor:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  cua:'<path d="M4 4h16v16H4z"/><path d="M4 11h9v9"/><path d="M13 4v3"/>',
  med:'<path d="M3 15.5L15.5 3 21 8.500L8.5 21z"/><path d="M6.5 12l2 2M9.500 9l3 3M12.500 6l2 2"/>',
  mac:'<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  ia:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
  pap:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 13h6M9 16.5h6"/>',
  grp:'<path d="M3 7h9v9H3z"/><path d="M12 9h9v9h-9z"/>',
  cad:'<path d="M3 8v8M21 8v8M3 12h18"/><path d="M6 9.5L3 12l3 2.5M18 9.5L21 12l-3 2.5"/>',
  cap:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  solo:'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9h16M4 15h16"/>',
  alz:'<rect x="3" y="4" width="18" height="16" rx="1.2"/><rect x="6" y="8" width="6" height="5" rx=".6"/><path d="M15 20v-5h3.5v5"/>',  /* la pared de frente: con su ventana y su puerta */
  sha:'<path d="M12 4v11M8 8l4-4 4 4M5 13v6h14v-6"/>',
  pdf:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 15.5h6M9 19h3"/>',
  ver:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  aju:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  caj:'<path d="M4 4h16v16H4z"/><path d="M4 15h16M12 15v5"/>',
  ter:'<path d="M3.5 8.5L11 4l9.5 3.5-1.5 11L6 20z"/><path d="M9.5 14.5v-3l2.5-2 2.5 2v3z"/>',
  fot:'<path d="M4 5h16v14H4z"/><path d="M4 15l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1.2"/>',
  ayu:'<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 2M12 16.6v.2"/>',
  dz:'<path d="M4 4h16v6H4zM4 12h7v8H4zM13 12h7v8h-7z"/>',
  qc:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 8v8M8 12h8"/>',
  lib:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  fil:'<path d="M3 9h4v6H3zM10 9h4v6h-4zM17 9h4v6h-4z"/>',
  dis:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  me:'<path d="M3 9h18v6H3z"/><path d="M7 9v3M11 9v2M15 9v3M19 9v2"/>',
  hoj:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>',
  sav:'<path d="M5 3h11l4 4v14H5z"/><path d="M8 3v5h7V3"/><path d="M8 21v-7h8v7"/>',
  ins:'<path d="M12 4v11M8 11l4 4 4-4M5 19h14"/>',
  cap2:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
};
var DKCAT=[
  {k:"ele",n:"Eléctrico",a:"Eléctrico: tomas, luces, interruptores, tablero, motores y cálculos",
   ic:'<path d="M17 8.4C16.8 6.2 14.8 4.8 12 4.8S7 6.2 7 8.2c0 4.8 10 2.7 10 7.6 0 2.1-2.1 3.5-5 3.5s-4.9-1.3-5.1-3.7"/><path d="M12 2.4v19.2"/>'},   /* el «$» del interruptor, como en los planos eléctricos (igual que el símbolo del plano) */
  {k:"civ",n:"Obra civil",a:"Obra civil: paredes, cuartos, ventanas, puertas, gradas y registros de cemento",
   ic:'<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>'},
  {k:"plo",n:"Plomería",a:"Plomería: agua, drenajes, ventilación y aparatos",
   ic:'<path d="M12 3.5c3.4 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.1-5.8 5.5-10z"/><path d="M9.3 14.2a2.8 2.8 0 0 0 2 2.4"/>'},
  {k:"mue",n:"Muebles",a:"Muebles: ponerlos, diseñarlos y ver su despiece",
   ic:'<path d="M6 11V8.5A2.5 2.5 0 0 1 8.5 6h7A2.5 2.5 0 0 1 18 8.5V11"/><path d="M3 13a2 2 0 0 1 3-1.7M21 13a2 2 0 0 0-3-1.7"/><path d="M3 13v5h18v-5"/><path d="M6 15h12M5.5 18v2M18.5 18v2"/>'},
  {k:"dib",n:"Dibujo",a:"Dibujo: mover, elegir varias, grupos, medidas, texto y flechas",
   ic:'<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>'},
  {k:"eng",n:"Pantalla",a:"Engranaje: ver el plano, hojas y ajustes",ic:""}
];
function dkGearPath(){
  var n=8,ro=10,ri=7.5,p="",i,P=function(r,a){return(12+r*Math.cos(a)).toFixed(2)+" "+(12+r*Math.sin(a)).toFixed(2)},s=2*Math.PI/n;
  for(i=0;i<n;i++)p+=(i?"L":"M")+P(ri,(i-.24)*s)+"L"+P(ro,(i-.13)*s)+"L"+P(ro,(i+.13)*s)+"L"+P(ri,(i+.24)*s);
  return'<path d="'+p+'Z"/><circle cx="12" cy="12" r="3"/>';
}
function dkSvg(inner,cls){return'<svg class="'+(cls||"st")+'" viewBox="0 0 24 24" aria-hidden="true">'+inner+'</svg>'}
/* el icono de Hojas: una hoja de papel con su esquina doblada y el número de la hoja donde estás (como «hoja 1 de 4» en la vista previa) */
function dkHojaN(){return S&&S.hojas?(S.cur||0)+1:1}
function dkHojaIc(n){
  var t=n>9?"9+":String(n),g=t.length>1;
  return DKI.hoj+'<text x="12.5" y="'+(g?17.2:18.1)+'" text-anchor="middle" font-size="'+(g?8.4:10.6)+'" font-weight="800" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" fill="currentColor" stroke="none">'+t+'</text>';
}
/* el botón «Capas» de arriba: marcado mientras el panel está abierto; la cifra de capas ocultas o bloqueadas la pone layBadge() */
function dkCapas(){
  var b=$("dtC"),p=$("layers");if(!b)return;
  b.classList.toggle("on",!!p&&!p.hidden);
}
function dkHoja(){
  var b=$("dtH");if(!b)return;
  var n=dkHojaN(),s=b.querySelector("svg"),tt=S&&S.hojas?S.hojas.length:1;
  if(s&&s.getAttribute("data-n")!==String(n)){s.innerHTML=dkHojaIc(n);s.setAttribute("data-n",String(n))}
  b.setAttribute("aria-label","Hojas del plano: estás en la hoja "+n+" de "+tt);
  var a=$("dtHa"),z=$("dtHs");
  if(a&&z){a.hidden=z.hidden=tt<2;a.disabled=n<=1;z.disabled=n>=tt}
  b.parentNode.classList.toggle("pg",tt>1);
}
/* el botón «Plano 1» (con cuántos planos hay): solo existe cuando hay más de un plano en este aparato o esta pestaña trabaja otro que no es el 1 (con un solo plano la barra es la de siempre); abre «Mis planos» */
function dkPlan(){
  var tp=DKEL&&DKEL.top,b=$("dtP");if(!tp)return;
  var n=slotCuenta(),show=(n>1||SLOT>1)&&window.innerWidth>=350,ob=(S&&S.cj&&S.cj.ob)||"",g;
  if(!show){if(b&&b.parentNode)b.parentNode.removeChild(b);return}
  if(!b){
    b=h("button",{type:"button",class:"dt",id:"dtP"});
    b.innerHTML='<span class="pt"></span><b></b>';
    b.addEventListener("click",function(){dkTop(false);openPlanos()});
    tp.insertBefore(b,$("dtC"));
  }
  g=b.querySelector("b");
  b.querySelector(".pt").textContent=(window.innerWidth<=520&&S&&S.hojas&&S.hojas.length>1?"P":"Plano ")+SLOT;   // con las flechas de hoja no cabe largo
  g.textContent=String(n);g.hidden=n<2;
  b.classList.toggle("cnt",n>1);
  b.setAttribute("aria-label","Estás en el plano "+SLOT+(ob?" ("+ob+")":"")+(n>1?". Hay "+n+" planos en este aparato":"")+". Toca para ver tus planos");
}
function dkDom(id){var e=$(id),s=e&&e.querySelector("svg");return s?s.innerHTML:""}
function dkClosest(e,cls){while(e&&e.nodeType===1){if(e.classList&&e.classList.contains(cls))return e;e=e.parentNode}return null}
/* la barra mínima es la de siempre, en el celular y en el ordenador; solo «Completa» (Ajustes › Pantalla) vuelve a poner las barras de antes */
function dockOn(){return PAN.dock!==0}
/* ¿pantalla ancha (ordenador o tableta)? es la misma barra pero más extendida: el nombre bajo cada icono y más atajos (el CSS corta en los mismos 700 px) */
function dockWide(){return!!(window.matchMedia&&window.matchMedia("(min-width:700px)").matches)}
/* null o 1 = mínima (en el celular y en el ordenador); 0 = completa */
function dockSet(v){
  PAN.dock=(v===null||v===undefined)?null:(v?1:0);panSave();
  DK.lv=dockOn()?1:0;DK.top=0;panSync();
  if(dockOn())dockTip(true);
}

/* ---------- lo que sale en cada tira ---------- */
function dkT(k){return{kind:"t",k:k}}
function dkP(k){return{kind:"p",k:k}}
function dkO(t){return{kind:"o",k:t}}
function dkA(n,ic,fn,o){o=o||{};return{kind:"a",n:n,ic:ic,fn:fn,keep:!!o.keep,on:o.on||null,tk:o.tk||""}}
var DKOB={gra:"Gradas",cama:"Cama",camas:"Individual",arm:"Closet",mesa:"Mesa",sofa:"Sofá",escr:"Escritorio",banca:"Banca",ref:"Refri",est:"Estufa",gab:"Gabinete",sec:"Secadora",mue:"Mueble",inod:"Inodoro",lava:"Lavamanos",duch:"Ducha",tina:"Tina",fre:"Fregadero",lav:"Lavadora",pila:"Pila"};
function dkData(cat){
  function ex(k){return!!(ICO[k]||SYMX[k])}
  switch(cat){
    case"ele":return[
      ["t120","t240","luz","sw","tab","ac","sw2","sw3","gfci","tv","dat","apl","emerg","humo","vent","ext","ducha","cal","bomba","est","timb","med"].filter(ex).map(dkT).concat([dkT("mas")]),
      ["mot1","mot3","masa","moli","pica","mezc"].filter(ex).map(dkT),
      [dkA("Recorrido",DKI.rec,function(){openRec()}),
       dkA("Cargas",DKI.car,function(){showTab("list");setListMode("car")}),
       dkA("Unifilar",DKI.uni,function(){showTab("list");setListMode("uni")}),
       dkA("Normas",DKI.nor,function(){openNormas()})]
    ];
    case"civ":return[
      ["wall","room"].map(dkT).concat([dkA("Ambientes",DKI.amb,function(){ambOpen()})],["win","door"].map(dkT),[dkO("gra")]),
      ["cro","crr","caja","reg"].filter(ex).map(dkT),
      [dkA("Armar",DKI.arm,function(){armOpen()}),
       dkA("Cuartos",DKI.cua,function(){roomsDlg()}),
       dkA("Medidas",DKI.med,function(){medAbrir()}),
       dkA("Techo",DKI.tec,function(){techoOpen()}),
       dkA("Terreno",DKI.ter,function(){openTerreno()}),
       dkA("Machotes",DKI.mac,function(){openMachotes()}),
       dkA("Machote IA",DKI.ia,function(){openFacil()})]
    ];
    case"plo":return[
      PIPE_K.map(function(q){return dkP(q.k)}),
      ["inod","lava","duch","tina","fre","lav","pila"].map(dkO),
      [dkA("Metros",DKI.me,function(){openPipes()})]
    ];
    case"mue":return[
      ["cama","camas","arm","mesa","sofa","escr","banca","ref","est","gab","sec","mue"].map(dkO),
      [dkA("¿Qué cabe?",DKI.qc,function(){qcArm()},{tk:"quecabe"}),
       dkA("Con despiece",DKI.dz,function(){mpOpen()},{tk:"despiece"}),
       dkA("Diseñar",DKI.dis,function(){mpOpenNew()}),
       dkA("Mis muebles",DKI.lib,function(){sdOpenLib()}),
       dkA("Despiece plano",DKI.dz,function(){sdOpenPlanDz()}),
       dkA("Fila",DKI.fil,function(){openFila()})]
    ];
    case"dib":return[
      ["select","multi"].map(dkT).concat([dkA("Grupos",DKI.grp,function(){openGrupos()})]),
      ["dim","txt","arrow"].map(dkT),
      [dkA("Para CAD",DKI.cad,function(){showTab("list");setListMode("meas")})]
    ];
    default:return[
      [dkA("Acercar",dkDom("zIn"),function(){$("zIn").click()},{keep:1,tk:"zoom+"}),
       dkA("Alejar",dkDom("zOut"),function(){$("zOut").click()},{keep:1,tk:"zoom-"}),
       dkA("Ver todo",dkDom("zFit"),function(){$("zFit").click()},{tk:"ver"}),
       dkA("Origen 0,0",dkDom("zHome"),function(){$("zHome").click()},{tk:"origen"}),
       dkA("Cuadrícula",dkDom("zGrid"),function(){$("zGrid").click()},{keep:1,on:function(){return $("zGrid").classList.contains("on")}}),
       dkA("Tam. fijo",dkDom("zLock"),function(){lockToggle()},{keep:1,on:function(){return sfOn()}}),
       dkA("Solo plano",DKI.solo,function(){soloSet(true)}),
       dkA("Ver pared",DKI.alz,function(){alzFromSel()},{tk:"vistapared"})],
      [dkA("Hojas",dkHojaIc(dkHojaN()),function(){openHojas()},{tk:"hojas"}),
       dkA("Cajetín",DKI.caj,function(){openCajetin()}),
       dkA("Foto fondo",DKI.fot,function(){openFondo()})],
      [dkA("Ajustes",DKI.aju,function(){unAviso="";openAjustes()}),
       dkA("Cómo se usa",DKI.ayu,function(){openHelp()})].concat(SITE&&!isStandalone()?[dkA("Instalar",DKI.ins,function(){openInstall()})]:[])
    ];
  }
}
function dkToolId(it){return it.kind==="t"?it.k:(it.kind==="p"?"pipe:"+it.k:(it.kind==="o"?"o:"+it.k:""))}
function dkPipeIcon(P){
  var da=P.dash?P.dash.split(" ").map(function(x){return Math.max(1.4,+x*.55)}).join(" "):"";
  return'<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M3 21c4-11 8 7 12-4s8-8 12-9" fill="none" stroke="'+P.c+'" stroke-width="3.2" stroke-linecap="round"'+(da?' stroke-dasharray="'+da+'"':"")+'/></svg>';
}
function dkBtn(it){
  var b=h("button",{type:"button",class:"db"}),nm,ic,id=dkToolId(it),P;
  if(it.kind==="t"){nm=it.k==="mas"?"Más":fanName(it.k);ic=fanIcon(it.k)}
  else if(it.kind==="p"){P=pipeKind(it.k);nm=P.s;ic=dkPipeIcon(P)}
  else if(it.kind==="o"){nm=DKOB[it.k]||obT(it.k).n;ic=""}
  else{nm=it.n;ic=dkSvg(it.ic)}
  b.innerHTML=ic+"<span></span>";
  b.lastChild.textContent=nm;
  if(it.kind==="o"){var th=objThumb(it.k);th.setAttribute("class","ob");b.insertBefore(th,b.firstChild)}
  b.setAttribute("aria-label",it.kind==="a"?nm:(it.kind==="p"?"Tubería: "+P.lw:(it.kind==="o"?nm:(it.k==="mas"?"Más símbolos":fanName(it.k)))));
  if(id)b.setAttribute("data-tool",id);
  if(id&&tkSuf(id))b.title=(it.kind==="p"?"Tubería: "+P.lw:nm)+tkSuf(id);      // al pasar el cursor se ve su tecla
  else if(it.tk&&tkSuf(it.tk))b.title=nm+tkSuf(it.tk);
  if(it.on)b._on=it.on;
  b.addEventListener("click",function(){
    var q=b.classList.contains("dq");       // ¿es un atajo (junto al engranaje) y no un botón de la tira?
    if(it.kind==="a"){
      DKQ.via=0;dkqUse(dkqId(it),q?1:1.25);
      it.fn();
      if(it.keep)dockSync();else dockLevel(0);
      return;
    }
    if(it.kind==="t"&&it.k==="mas"){DKQ.via=0;openPalette();dockLevel(0);return}
    if(TOOL===id&&id!=="select"){DKQ.via=0;setTool("select");return}
    if(it.kind==="p")pipeArm(it.k);
    else if(it.kind==="o")objArm(it.k);
    else setTool(it.k);
    if(q&&DK.lv===0)dockLevel(1);           // desde un atajo: la píldora se ve fuerte para ver cuál quedó en uso
  });
  return b;
}
function dkRenderStrip(cat){
  var st=DKEL.strip,C=null,i;
  for(i=0;i<DKCAT.length;i++)if(DKCAT[i].k===cat)C=DKCAT[i];
  st.textContent="";if(!C)return;
  st.setAttribute("aria-label",C.a);st.setAttribute("data-cat",C.k);
  st.appendChild(h("span",{class:"dkt",text:C.n}));
  dkData(cat).forEach(function(sec,n){
    if(!sec.length)return;
    if(n)st.appendChild(h("i",{class:"dsep"}));
    sec.forEach(function(it){st.appendChild(dkBtn(it))});
  });
  st.scrollLeft=0;
}

/* ---------- construir ---------- */
function dkGest(elm,fn){
  elm.addEventListener("pointerdown",function(e){
    DK.noClick=0;
    var p0={x:e.clientX,y:e.clientY,id:e.pointerId,t:e.target};
    function off(){window.removeEventListener("pointermove",mv,true);window.removeEventListener("pointerup",off,true);window.removeEventListener("pointercancel",off,true)}
    function mv(ev){
      if(ev.pointerId!==p0.id)return;
      var dy=ev.clientY-p0.y,dx=Math.abs(ev.clientX-p0.x);
      if(Math.abs(dy)>24&&Math.abs(dy)>dx*1.3){
        off();DK.noClick=Date.now()+450;
        try{if(navigator.vibrate)navigator.vibrate(8)}catch(_){}
        fn(dy<0?"up":"down",p0.t);
      }
    }
    window.addEventListener("pointermove",mv,true);window.addEventListener("pointerup",off,true);window.addEventListener("pointercancel",off,true);
  });
}
function dkNoClick(elm){
  elm.addEventListener("click",function(ev){if(Date.now()<DK.noClick){ev.stopPropagation();ev.preventDefault()}},true);
}
function dockBuild(){
  var vp=$("viewPlan");if(!vp||$("dockWrap"))return;
  var wrap=h("div",{id:"dockWrap"}),strip=h("div",{id:"dockStrip",role:"toolbar"}),chip=h("button",{type:"button",id:"dockChip"}),
      dock=h("div",{id:"dock",role:"toolbar","aria-label":"Herramientas por categoría: desliza hacia arriba sobre un icono para ver sus opciones"});
  DKCAT.forEach(function(c){
    if(c.k==="eng")dock.appendChild(h("i",{class:"dsep"}));
    var b=h("button",{type:"button",class:"dc","data-cat":c.k,"aria-label":c.a});
    b.innerHTML=dkSvg(c.k==="eng"?dkGearPath():c.ic)+'<span class="dl">'+c.n+'</span>';       // el nombre solo se ve en pantalla ancha
    b.addEventListener("click",function(){
      if(DK.lv===2&&DK.cat===c.k)dockLevel(1);else dockLevel(2,c.k);
    });
    dock.appendChild(b);
    dkData(c.k).forEach(function(sec){sec.forEach(function(it){var id=dkToolId(it);if(id&&!DKMAP[id])DKMAP[id]=c.k})});
  });
  var qsep=h("i",{class:"dsep dqs"}),qbox=h("div",{id:"dockQ"});
  qsep.hidden=true;dock.appendChild(qsep);dock.appendChild(qbox);      // a la derecha del engranaje: la flecha de seleccionar y los atajos
  chip.addEventListener("click",function(){setTool("select")});
  wrap.appendChild(chip);wrap.appendChild(strip);wrap.appendChild(dock);vp.appendChild(wrap);
  /* arriba: Atrás, Adelante, Hojas, Lista y menú */
  var tp=h("div",{id:"dockT",role:"toolbar","aria-label":"Atrás, adelante, hojas, capas, lista, revisar, guardar y abrir, buscar"});
  function tb(id,label,ic,fn,lb){
    var b=h("button",{type:"button",class:"dt",id:id,"aria-label":label});b.innerHTML=ic+(lb?'<span class="dl">'+lb+'</span>':"");
    b.addEventListener("click",fn);tp.appendChild(b);return b;
  }
  tb("dtU","Atrás: deshace lo último",dkSvg(dkDom("bUndo")),function(){$("bUndo").click()},"Atrás");
  tb("dtR","Adelante: vuelve a poner lo que deshiciste",dkSvg(dkDom("bRedo")),function(){$("bRedo").click()},"Adelante");
  /* a los lados del icono de Hojas: la anterior y la siguiente, de una en una (solo salen con más de una hoja) */
  function flecha(id,lado,d,ic,lb){
    var b=tb(id,"Hoja "+lado.toLowerCase(),dkSvg(ic),function(){tkHoja(d)},lb);b.classList.add("pn");b.hidden=true;
    var k=tkSuf(d<0?"hoja-":"hoja+");if(k)b.title="Hoja "+lado.toLowerCase()+k;
  }
  flecha("dtHa","anterior",-1,'<path d="M15 5l-7 7 7 7"/>',"Anterior");
  tb("dtH","Hojas del plano",dkSvg(dkHojaIc(dkHojaN())),function(){dkTop(!DK.top)},"Hojas");
  flecha("dtHs","siguiente",1,'<path d="M9 5l7 7-7 7"/>',"Siguiente");
  tb("dtC","Capas: ocultar o bloquear tipos de piezas",dkSvg(DKI.cap)+'<b hidden></b>',function(ev){
    ev.stopPropagation();           // igual que el botón «Capas» de siempre: el toque no debe cerrar el panel que abre
    dkTop(false);toggleLayers();
  },"Capas");
  var tl=tb("dtL","Lista de materiales",dkSvg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>')+'<b>0</b>',function(){showTab("list")},"Lista");
  tb("dtRv","Revisar el plano",dkSvg('<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>')+'<b hidden></b>',function(){openRevisar()},"Revisar");
  tb("dtA","Guardar y abrir: versiones, archivo, abrir, PDF, imprimir y compartir",dkSvg(DKI.sav),function(){openArchivo()},"Guardar y abrir");
  tb("dtB","Buscar una función",dkSvg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/>'),function(){dkTop(false);openBuscar()},"Buscar");
  vp.appendChild(tp);
  DKEL={wrap:wrap,strip:strip,dock:dock,chip:chip,top:tp,q:qbox,qs:qsep};
  dkqInit();
  layBadge();                      // la cifra de capas ocultas o bloqueadas ya sale en el botón de arriba
  if(window.MutationObserver)try{var lp=$("layers");if(lp)new MutationObserver(dkCapas).observe(lp,{attributes:true,attributeFilter:["hidden"]})}catch(_){}
  dkGest(dock,function(dir,t){
    var cb=dkClosest(t,"dc"),c=cb?cb.getAttribute("data-cat"):"";
    if(dir==="up"){
      if(c)dockLevel(2,c);
      else if(DK.lv===0)dockLevel(1);
      else dockLevel(2,DK.last);
    }else{
      if(DK.lv>0)dockLevel(0);else soloSet(true);
    }
  });
  dkGest(strip,function(dir){if(dir==="down")dockLevel(0)});
  strip.addEventListener("scroll",dkMore,{passive:true});
  strip.addEventListener("wheel",function(e){        // con el ratón, la rueda corre la tira de lado a lado
    if(strip.scrollWidth<=strip.clientWidth+1)return;
    strip.scrollLeft+=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    e.preventDefault();e.stopPropagation();
  },{passive:false});
  dkGest(tp,function(dir){dkTop(dir==="down")});
  dkNoClick(dock);dkNoClick(strip);dkNoClick(tp);
  /* tocar el plano baja todo, salvo que se esté trabajando con una herramienta o con una pieza */
  vp.addEventListener("pointerdown",function(e){
    if(!DKEL||!dockOn())return;
    var st=$("stage");if(!st||!st.contains(e.target))return;
    if(DK.top)dkTop(false);
    DK.pd=dkWorking()?1:0;       // ¿ya se estaba trabajando con algo al tocar?
  },true);
  window.addEventListener("pointerup",function(){
    if(DK.pd==null)return;
    var was=DK.pd;DK.pd=null;
    setTimeout(function(){
      if(!DKEL||!dockOn()||DK.lv===0)return;
      if(was||dkWorking())return;      // con una herramienta en uso o una pieza elegida (antes o después del toque), la barra se queda
      dockLevel(0);
    },0);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&DKEL&&dockOn()&&(DK.lv>0||DK.top)&&$("dlg").hidden){DK.top=0;dockLevel(0)}
  });
  window.addEventListener("resize",function(){if(PAN.dock===null)panSync();else dockSync()});
}
/* ¿hay una herramienta en uso o algo elegido? */
function dkWorking(){return TOOL!=="select"||!!ms||!!(sel&&selObj())||!!cotaMode||!!alignMode}
function dkTop(v){
  DK.top=v?1:0;
  if(v)closeLayers();
  dockSync();
  if(v)hojasVer();           // recién abierta la tira se puede desplazar hasta la hoja de ahora
}
function dockLevel(lv,cat){
  if(!DKEL)return;
  if(lv===2){DK.cat=cat||DK.last||"ele";DK.last=DK.cat;dkRenderStrip(DK.cat)}
  DK.lv=lv;dockSync();
}
/* en pantalla ancha, un degradado en la orilla de la tira dice que sigue hacia ese lado (con el ratón no se desliza con el dedo) */
function dkMore(){
  var s=DKEL&&DKEL.strip;if(!s)return;
  s.classList.toggle("mr",s.scrollLeft+s.clientWidth<s.scrollWidth-2);
  s.classList.toggle("ml",s.scrollLeft>2);
}
function dockSync(){
  if(!DKEL)return;
  var app=$("app"),vp=$("viewPlan"),dk=dockOn(),on=dk&&!listOn&&!PAN.solo&&!fdEdit,open=on&&DK.lv===2,i,bs,b,t,ow;
  DKEL.wrap.hidden=!on;DKEL.top.hidden=!on;
  if(app){app.classList.toggle("dkt",on&&!!DK.top);app.classList.toggle("dk",dk);app.classList.toggle("dkz",dk&&!fdEdit)}
  DKEL.dock.setAttribute("data-lv",String(DK.lv));
  DKEL.strip.classList.toggle("on",open);
  ow=DKMAP[TOOL]||"";                 // también en «Mover» (está en Dibujo): el icono de la categoría de la herramienta en uso siempre lleva el punto
  bs=DKEL.dock.querySelectorAll(".dc");
  for(i=0;i<bs.length;i++){
    t=bs[i].getAttribute("data-cat");
    bs[i].classList.toggle("cur",open&&t===DK.cat);
    bs[i].classList.toggle("arm",!!ow&&t===ow);
  }
  if(open){
    bs=DKEL.strip.querySelectorAll(".db");
    for(i=0;i<bs.length;i++){
      b=bs[i];t=b.getAttribute("data-tool");
      b.classList.toggle("on",b._on?!!b._on():(!!t&&t===TOOL));
    }
    dkMore();
  }
  /* la herramienta en uso, para soltarla con un toque cuando la tira está cerrada */
  var arm=TOOL!=="select";
  if(arm)DKEL.chip.textContent=fanName(TOOL)+" ✕";
  DKEL.chip.classList.toggle("on",on&&arm&&!open);
  DKEL.chip.setAttribute("aria-label","Dejar de usar "+(arm?fanName(TOOL):"")+" y volver a Mover");
  /* arriba */
  DKEL.top.classList.toggle("dim",DK.lv===0&&!DK.top);
  var u=$("bUndo"),r=$("bRedo"),bd=$("badge");
  if(u)$("dtU").disabled=u.disabled;
  if(r)$("dtR").disabled=r.disabled;
  if(bd)$("dtL").querySelector("b").textContent=bd.textContent;
  $("dtH").classList.toggle("on",on&&!!DK.top);
  dkHoja();dkCapas();dkPlan();
  if(on){if(DKQ.dirty||DKQ.w!==DKEL.wrap.clientWidth)dkqRender();else dkqMark()}
  else if(DKQ.cap||DKEL.q.firstChild){DKEL.q.textContent="";DKEL.qs.hidden=true;DKQ.cap=0;DKQ.dirty=1}     // con otras barras no hay atajos
  if(vp)vp.style.setProperty("--dkh",(on?DKEL.wrap.offsetHeight:0)+"px");
}
/* el aviso de cómo se usa, las primeras veces */
function dockTip(force){
  if(!dockOn()||listOn||PAN.solo||tourOn())return;
  if(!force&&PAN.tipD>=2)return;
  if(!force&&Date.now()-SLOT_TOAST_T<6000)return;           // acaba de salir un aviso de planos: el consejo espera a la próxima vez
  if(!force){PAN.tipD=(PAN.tipD||0)+1;panSave()}
  toast(dockWide()?"Abajo: haz clic en un icono para ver sus opciones (o arrástralo hacia arriba), y Esc para esconderlas":"Abajo: desliza hacia arriba sobre un icono para ver sus opciones, y hacia abajo para esconderlas");
}
