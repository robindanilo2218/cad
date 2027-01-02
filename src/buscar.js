/* ================= BUSCAR UNA FUNCIÓN =================
   Escribes lo que quieres hacer («presupuesto», «puerta», «PDF», «flipón», «ducha», «baño»…) y Enter lo abre. Salen las ventanas,
   las herramientas, los símbolos, los muebles y los tubos, también con sus otros nombres. */
var BQ_VACIAS={de:1,del:1,el:1,la:1,los:1,las:1,un:1,una:1,unos:1,para:1,con:1,y:1,en:1,al:1,mi:1,mis:1,que:1,como:1,quiero:1,poner:1,hacer:1};
function bqNorm(s){s=String(s||"").toLowerCase();return s.normalize?s.normalize("NFD").replace(/[\u0300-\u036f]/g,""):s}
/* los otros nombres de cada pieza (como se dice en la obra) */
var BQ_SIN={select:"mover seleccionar elegir",multi:"varias seleccionar varios",t120:"tomacorriente enchufe contacto tomas",t240:"tomacorriente 220 enchufe 240",luz:"foco bombillo bombilla lampara plafon luminaria luces",
  sw:"apagador switch suiche interruptores",tab:"centro de carga panel flipones breakers caja principal",wall:"muro tabique",door:"puertas",win:"ventanas vidrio",room:"nombre area m2 habitacion",dim:"cota medir medida distancia cinta regla",
  txt:"nota escribir letrero leyenda",arrow:"señalar indicar",ac:"minisplit mini split aire",sw2:"apagador doble switch",sw3:"apagador tres vias escalera conmutador",gfci:"falla a tierra humedad proteccion",tv:"cable television antena",
  dat:"internet red ethernet wifi",apl:"lampara de pared aplique exterior",ref:"luz exterior patio",emerg:"salida apagon",humo:"alarma incendio fuego detector sensor",lin:"tira led lineal neon fluorescente tubo de luz",vent:"abanico",ext:"campana extraccion",ducha:"regadera electrica",
  cal:"boiler termotanque",bomba:"hidroneumatico pozo cisterna",est:"cocina electrica",timb:"campanita chicharra",caja:"registro paso",cro:"octagonal registro",crr:"rectangular registro",reg:"suelo piso registro",med:"contador acometida luz empresa",
  mot1:"motor monofasico",mot3:"motor trifasico tres fases",masa:"panaderia",moli:"nixtamal",pica:"zacate forraje",mezc:"concentrado granja"};
var BQ_MUE={gra:"escalera escalones gradas",ref:"refri nevera refrigeradora",est:"cocina fogon hornillas",fre:"lavatrastos lavaplatos pantry",gab:"alacena mueble de cocina",inod:"sanitario water taza inodoro",lava:"lavabo lavamanos",
  duch:"regadera",tina:"bañera",lav:"lavadora",sec:"secadora",pila:"lavadero",cama:"cama grande",camas:"cama individual",arm:"ropero closet armario",mesa:"comedor",sofa:"sillon sala",escr:"escritorio oficina",banca:"banqueta silla",mue:"mueble caja"};

/* todo lo que se puede buscar: {n: nombre, k: otras palabras, g: grupo, f: qué hace} */
function bqItems(){
  var L=[];
  function a(n,k,f){L.push({n:n,k:k,g:"Abrir",f:f})}
  function lista(m){return function(){showTab("list");setListMode(m)}}
  function plano(f){return function(){showTab("plan");f()}}
  a("Machotes y cuartos ya armados","plantilla modelo baño cocina dormitorio sala comedor lavanderia habitacion de fabrica cuarto armado",function(){openMachotes()});
  a("Cotización para el cliente","presupuesto precio cobrar cliente factura oferta mano de obra anticipo iva whatsapp cuanto cuesta electricista sugerido por punto albanileria block repello tabla yeso piso ceramico pintura techo estructura metal muebles carpinteria plomeria puertas ventanas balcones diseno resumen de obra",function(){openCotizar()});
  a("Revisar el plano (norma)","nec errores avisos problemas gfci revision chequear normativa que falta",function(){openRevisar()});
  a("Lista de materiales","materiales cantidades comprar ferreteria metros de cable tubo cajas",lista("mat"));
  a("Guardar y abrir","archivo respaldo copia json descargar cargar subir exportar",function(){openArchivo()});
  a("Vista previa e imprimir","imprimir papel pdf hoja impresora",function(){openVista()});
  a("Plan de obra paso a paso","construir construccion orden pasos etapas cronograma guia albanil carpintero trazo cimientos levantar armar fundir capas avance obra",function(){openPlanObra()});
  a("PDF completo (todo el proyecto)","pdf imprimir todo todas las hojas documento completo casa muebles paredes juego de planos",function(){openPdfTodo()});
  if(DL||!dlAsked)a("Guardar PDF (plano y lista)","pdf descargar documento",function(){exportPDF()});
  a("Cargas, circuitos y acometida","flipon breaker pastilla calibre cable awg amperios carga caida de tension transformador acometida tablero watts voltios circuito",lista("car"));
  a("Precios de materiales","precio ferreteria tienda proveedor elegir novex epa cemaco celasa catalogo cotizar cuanto cuestan",lista("prec"));
  a("Compartir","whatsapp enviar mandar correo",function(){openCompartir()});
  a("Ajustes","unidades metros pies pulgadas decimales configuracion barra tamaño letra pantalla opciones",function(){unAviso="";openAjustes()});
  a("Techo y láminas","lamina laminas aguas cuatro dos una terraza losa zinc aluzinc cumbrera capote costanera canal teja techar cuantas",function(){techoOpen()});
  a("Editar o mover un ambiente","mover cuarto ambiente abajo arriba lado cambiar medidas puerta ventana reubicar correr",function(){ambOpen(null,"planta")});
  a("Acomodar muebles (espacio para caminar)","organizar ordenar muebles distribuir acomodo paso caminar pasillo espacio libre como debe ir",function(){ambOpen(null,"planta")});
  a("Entre niveles: luz, agua y drenaje","subida bajante interconectan pisos niveles tubo sube baja tablero drenaje agua potable ventilacion",function(){openNiveles()});
  a("Cambiar el número de nivel","nivel piso planta numero cuatro tres renombrar hoja subir bajar",function(){openHojas()});
  a("Hoja de detalle de un ambiente","detalle cocina baño hoja aparte pertenece lamina ampliado materiales del cuarto block tabla yeso ceramica",function(){if(detAct())openHojas();else ambOpen(null,"planta")});
  a("Cuartos que comparten pared: quién la cuenta","compartida dos cuartos block no contar doble vecino",function(){ambOpen(null,"block")});
  a("Mini mapa: ver dónde estás","minimapa ubicacion perdido mapa chico pequeño donde estoy",function(){miniSet(!miniOn());toast(miniOn()?"Mini mapa prendido: sale al mover o hacer zoom":"Mini mapa apagado")});
  a("Cómo se usa","ayuda instrucciones manual tutorial explicacion",function(){openHelp()});
  a("Primeros pasos","tutorial guia como empezar recorrido de primera vez",function(){tourStart()});
  a("Diagrama unifilar","unifilar diagrama tablero",lista("uni"));
  a("Medidas para dibujar y DXF (AutoCAD)","cad dxf autocad sketchup exportar medidas coordenadas",lista("meas"));
  a("Recorrido de tubería eléctrica","tubo conduit poliducto ducto cajas cableado metros de tubo",function(){openRec()});
  a("Dibujar un ducto (juntar circuitos)","ducto tubo juntar mezclar mismo tubo circuitos luces tomas interruptores dibujar trazar",plano(function(){ducStart()}));
  a("Sugerir qué circuitos juntar","ducto juntar mezclar automatico sugerencia ahorrar tubo mismo circuitos",plano(function(){ducSugerencias()}));
  a("Metros de agua y drenaje","plomeria agua tuberia drenaje pvc",function(){openPipes()});
  a("Hojas, niveles y tamaño del papel","piso planta carta oficio doble carta segundo nivel",function(){openHojas()});
  a("Cajetín: título, escala y norte","nombre del proyecto titulo escala norte autor firma",function(){openCajetin()});
  a("Torre: todos los niveles en isométrico","vista de torre niveles pisos casa completa isometrica isometrico 3d volumen",function(){casaIr("torre")});
  a("Casa completa: pisos, fachadas y cortes","vista de la casa entera niveles pisos fachada corte seccion techo 3d",function(){casaIr("pisos")});
  a("Ambientes: planta, 3D y paredes","ambiente cuarto isometrico 3d vista pared muebles profundidad",function(){ambOpen()});
  a("Capas y acabados de las paredes: block, repello, cernido, azulejo, pintura","capas acabado pared block repello cernido alisado azulejo pintura sellador columnas soleras mocheta corte de la pared",function(){acabOpen()});
  a("Frame de tabla yeso: estructura, láminas y cortes","frame estructura postes canales drywall tablayeso gypsum lamina plancha divisiones material de la pared grueso espesor",function(){frOpen()});
  a("Frame de madera: lista de corte, clavos y materiales","pared de madera frame parales soleras cabezal dintel osb clavos tornillos americano canadiense platform framing carpinteria",function(){madOpen()});
  a("Piso, cielo falso, tabla yeso y block","ceramica baldosa porcelanato azulejo cielo raso tablayeso gypsum bloque cantidad",function(){ambOpen(null,"piso")});
  a("Pared curva (ventanal tipo americano, torreón o esquina redonda)","curva curvada redonda arco ventanal bay window torre americana",function(){var c=selObj();if(c&&sel&&sel.kind==="wall"&&!c.cv){var g=wallGeom(c);curvaHaz(c.id,Math.min(.6,g.L/S.ppm/5)*curvaAfuera(c),8,"Pared curva: cambia cuánto sale o los tramos en su ficha")}else if(c&&sel&&sel.kind==="wall")toast("En la ficha cambias cuánto sale, los tramos o la vuelves recta");else toast("Toca una pared y en su ficha usa «Curvar pared»")});
  a("Arco en una ventana, puerta o hueco","ventana con arco hueco puerta medio punto rebajado eliptico curvo",function(){var c=selObj();if(c&&sel&&sel.kind==="win")toast("En la ficha, elige «Forma de arriba»");else toast("Toca la ventana, puerta o hueco y en su ficha elige «Forma de arriba»")});
  a("Enderezar y alinear las paredes","chuecas torcidas inclinadas desalineadas rectas derechas nivelar cuadrar",function(){endBoton()});
  a("Armar un loft o Airbnb","loft airbnb renta alquiler monoambiente apartamento apartaestudio",function(){if(!LS.txt.trim())LS.txt=lsModelo(1);if(!sdOpen)SDG.stack=[];lsOpen()});
  a("Armar un ambiente tocando puertas y ventanas","cuarto rapido contiguo pegado baño dormitorio cocina sala",function(){armOpen()});
  a("Modelos de baño según la puerta","servicio sanitario inodoro ducha lavamanos distribucion acomodar",function(){ambBanos()});
  a("Armar un cuarto por medidas","ancho largo 4x3 habitacion rectangulo",function(){openMachotes({room:1})});
  a("Tablero y medidor","contador medidor acometida poste entrada de luz",function(){openMachotes({fab:"tab"})});
  a("Capas: ocultar o bloquear","esconder ver ocultar bloquear",plano(function(){toggleLayers()}));
  a("Cuartos, áreas y pintura","m2 metros cuadrados area pintura galones piso",function(){roomsDlg()});
  a("Foto de fondo para calcar","imagen foto calcar plano viejo escanear",function(){openFondo()});
  a("Grupos","agrupar desagrupar",function(){openGrupos()});
  a("Ver una pared de frente","alzado elevacion altura frente pared por dentro",plano(function(){alzFromSel()}));
  a("¿Qué cabe aquí?","mueble hueco espacio sugerir cabe rincon loft cama alta acomodar",function(){qcArm()});
  a("Muebles con despiece (carpintería)","carpinteria madera cortes melamina closet gabinetes cajones",function(){mpOpen()});
  a("Despiece de los muebles del plano","cortes plancha lamina optimizar aserradero",function(){sdOpenPlanDz()});
  a("Materiales de carpintería y precios","madera melamina herrajes bisagra corredera",function(){matOpen()});
  a("Fila de muebles","gabinetes en fila",function(){openFila()});
  a("Diseñar símbolos y muebles","mis simbolos dibujar simbolo propio",function(){sdOpenLib()});
  a("Machote con IA","inteligencia artificial json pedir a claude chatgpt",function(){openFacil()});
  a("Terreno (linderos)","lote linderos medidas del terreno",function(){openTerreno()});
  a("Guía de medidas: compacta, normal o amplia","medidas compacta normal amplia huella contrahuella peldaño escalón escalera gradas inclinacion especificaciones ambiente tamaño minimo enciclopedia",function(){medAbrir()});
  a("Normas y cálculos (NEC, NFPA)","norma reglas codigo calculo motor incendio",function(){openNormas()});
  a("Más símbolos","simbolos paleta electricos",function(){openPalette()});
  a("Solo el plano (pantalla limpia)","pantalla completa esconder barras",plano(function(){soloSet(true)}));
  a("Cuadrícula de apoyo","rejilla cuadricula puntos",plano(function(){gridCycle()}));
  a("Ver todo el plano","zoom centrar encajar acercar alejar",plano(function(){fitBox(planBox())}));
  a("Mis planos","otro plano pestañas proyectos casas abrir guardados",function(){openPlanos()});
  a("Plano nuevo en blanco","nuevo limpio vacio empezar de cero archivo",function(){planoNuevo()});
  a("Versiones guardadas","historial anterior regresar antes",function(){openVersions()});
  a("Copia del plano (.json)","respaldo backup bajar",function(){openBackup()});
  a("Abrir un plano de un archivo","json cargar importar",function(){pickPlanFile()});
  if(tkPc())a("Teclas del ordenador","atajos keyboard teclado",function(){openTeclas()});
  if(SITE&&!isStandalone())a("Instalar en este aparato","app icono pantalla de inicio",function(){openInstall()});
  /* herramientas y símbolos: elegirlos para ponerlos */
  function poner(id,n){L.push({n:n,k:BQ_SIN[id]||"",g:"Poner",f:function(){showTab("plan");setTool(id)}})}
  [["select","Mover"],["t120","Toma 120 V"],["luz","Luz"],["sw","Interruptor"],["wall","Pared"],["door","Puerta"],["win","Ventana"],["tab","Tablero"],["t240","Toma 240 V"],["dim","Medida (cota)"],["room","Cuarto (nombre y área)"],["txt","Texto"],["arrow","Flecha"],["multi","Elegir varias piezas"]].forEach(function(t){poner(t[0],t[1])});
  Object.keys(SYMX).forEach(function(k){poner(k,SYMX[k].n)});
  Object.keys(OB_T).forEach(function(k){L.push({n:OB_T[k].n,k:BQ_MUE[k]||"",g:"Mueble",f:function(){showTab("plan");objArm(k)}})});
  PIPE_K.forEach(function(q){L.push({n:"Tubería: "+q.lw,k:"agua drenaje pvc tubo plomeria "+q.n+" "+q.s,g:"Tubería",f:function(){showTab("plan");pipeArm(q.k)}})});
  return L;
}
/* lo que sale sin escribir nada */
var BQ_SUG=["Machotes y cuartos ya armados","Cotización para el cliente","Revisar el plano (norma)","Lista de materiales","Guardar y abrir","Vista previa e imprimir","Cargas, circuitos y acometida","Torre: todos los niveles en isométrico","Ajustes","Primeros pasos"];
/* qué tan bien pega una palabra (menos es mejor; 9 = no pega), probando también su singular */
function bqPalabra(w,n,k){
  var v=[w],best=9;
  if(w.length>4&&w.slice(-2)==="es")v.push(w.slice(0,-2));
  if(w.length>3&&w.slice(-1)==="s")v.push(w.slice(0,-1));
  v.forEach(function(t){
    var s=n.indexOf(t)===0?0:(" "+n).indexOf(" "+t)>=0?1:(" "+k).indexOf(" "+t)>=0?2:n.indexOf(t)>=0?3:k.indexOf(t)>=0?4:9;
    if(s<best)best=s;
  });
  return best;
}
function bqBuscar(q,items){
  var w=bqNorm(q).split(/[^a-z0-9]+/).filter(Boolean),u=w.filter(function(t){return!BQ_VACIAS[t]});
  if(!w.length)return null;
  if(u.length)w=u;
  var res=[];
  (items||bqItems()).forEach(function(it,i){
    var n=bqNorm(it.n),k=bqNorm(it.k),s=0,j,t;
    for(j=0;j<w.length;j++){t=bqPalabra(w[j],n,k);if(t===9)return;s+=t}
    s+=it.g==="Mueble"?1.5:it.g==="Tubería"?.5:0;          // entre iguales, primero las ventanas y las herramientas (muebles hay muchísimos)
    if(n===w.join(" "))s-=1;                                // lo que se llama justo así va primero («pared» es la herramienta, no «Pared curva»)
    res.push({it:it,s:s,i:i});
  });
  res.sort(function(a,b){return a.s-b.s||a.i-b.i});
  return res.slice(0,12).map(function(r){return r.it});
}
function openBuscar(q){
  closeMenu();
  var d=$("dlg");d.textContent="";
  var inp=h("input",{type:"search",placeholder:"Ej.: puerta, PDF, presupuesto","aria-label":"Buscar una función",autocomplete:"off",autocorrect:"off",spellcheck:"false",enterkeyhint:"go"}),
      list=h("div",{class:"bql"}),items=bqItems(),res=[],cur=0;
  if(q)inp.value=q;
  function marca(){Array.prototype.forEach.call(list.querySelectorAll(".bqi"),function(b,i){b.classList.toggle("sel",i===cur)})}
  function elegir(it){d.hidden=true;it.f()}
  function pinta(){
    var r=bqBuscar(inp.value,items);cur=0;list.textContent="";
    res=r||BQ_SUG.map(function(n){return items.filter(function(it){return it.n===n})[0]}).filter(Boolean);
    if(!r)list.appendChild(h("div",{class:"bqh",text:"Lo más usado"}));
    else if(!r.length){list.appendChild(h("p",{class:"fine",text:"No hay nada con «"+inp.value.trim()+"». Prueba con otra palabra: luz, puerta, precio, PDF, tubo…"}));return}
    res.forEach(function(it){
      var b=h("button",{type:"button",class:"bqi"},[h("span",{text:it.n}),h("i",{text:it.g})]);
      b.addEventListener("click",function(){elegir(it)});list.appendChild(b);
    });
    marca();
  }
  inp.addEventListener("input",pinta);
  inp.addEventListener("keydown",function(e){
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(res.length){cur=(cur+(e.key==="ArrowDown"?1:-1)+res.length)%res.length;marca();var b=list.querySelectorAll(".bqi")[cur];if(b&&b.scrollIntoView)b.scrollIntoView({block:"nearest"})}}
    else if(e.key==="Enter"){e.preventDefault();if(res[cur])elegir(res[cur])}
  });
  d.appendChild(h("div",{class:"box bqbox"},[h("h3",{text:"Buscar"}),inp,list,h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])]));
  d.hidden=false;
  pinta();
  try{inp.focus()}catch(_){}            // en el mismo toque, para que el teclado del celular salga de una vez
}

/* ================= PRIMEROS PASOS =================
   La primera vez, unas tarjetas señalan lo principal. No tapan nada ni traban el plano: se puede tocar lo que señalan. */
var TOUR={i:-1,el:null,ring:null,KEY:"plano-elec-tour"};
function tourSeen(){try{return!!localStorage.getItem(TOUR.KEY)}catch(_){return true}}
function tourMark(){try{localStorage.setItem(TOUR.KEY,"1")}catch(_){}}
function tourOn(){return TOUR.i>=0}
function tourPasos(){
  var w=dockWide(),dk=dockOn();
  return[
    {q:dk?["#dock"]:["#tools"],t:"Elige qué poner",x:(dk?"Abajo están las herramientas: tomas, luces, interruptores, paredes, puertas, muebles… "+(w?"Haz clic":"Desliza hacia arriba")+" en un icono para ver más.":"Abajo están las herramientas: toma, luz, interruptor, pared, puerta…")},
    {q:[],t:"Toca el plano para ponerlo",x:w?"Clic para poner. Arrastra para mover la hoja o una pieza; la rueda acerca y aleja.":"Con un dedo mueves la hoja y con dos la acercas. Para mover una pieza, mantenla presionada y arrástrala."},
    {q:dk?["#dtL"]:["#tabList"],t:"Lista y Revisar",x:"«Lista» cuenta los materiales y calcula los circuitos."+(dk?" El escudo revisa la norma (NEC) y arregla lo que falta.":" En el menú ⋯ está «Revisar», que ve la norma (NEC) y arregla lo que falta.")},
    {q:dk?["#dtA","#bMenu"]:["#bMenu"],t:"Guarda y cobra",x:"Desde aquí guardas una copia, sacas el PDF, compartes y armas la cotización para tu cliente."},
    {q:dk?["#dtB"]:["#bMenu"],t:"¿No encuentras algo?",x:(dk?"Toca la lupa":"En el menú ⋯, «Buscar una función»")+" y escribe lo que quieres: «baño», «cotización», «flipón», «DXF»… Y en «Machotes» hay cuartos completos ya armados."}
  ];
}
function tourStart(){
  tourEnd(true);
  var d=$("dlg");d.hidden=true;showTab("plan");
  TOUR.ring=h("div",{id:"tourR"});TOUR.el=h("div",{id:"tour",role:"dialog","aria-label":"Primeros pasos"});
  $("app").appendChild(TOUR.ring);$("app").appendChild(TOUR.el);
  $("toast").hidden=true;
  TOUR.i=0;tourPaint();
  window.addEventListener("resize",tourPaint);
}
function tourEnd(keep){
  if(TOUR.i<0&&!TOUR.el)return;
  if(!keep)tourMark();
  TOUR.i=-1;
  [TOUR.el,TOUR.ring].forEach(function(e){if(e&&e.parentNode)e.parentNode.removeChild(e)});
  TOUR.el=TOUR.ring=null;
  window.removeEventListener("resize",tourPaint);
}
function tourPaint(){
  if(TOUR.i<0||!TOUR.el)return;
  var P=tourPasos(),p=P[TOUR.i],c=TOUR.el,tg=null,r=null;
  p.q.some(function(s){var e=document.querySelector(s);if(e&&!e.hidden&&e.getClientRects().length){tg=e;return true}return false});
  c.textContent="";
  c.appendChild(h("small",{text:"Paso "+(TOUR.i+1)+" de "+P.length}));
  c.appendChild(h("b",{text:p.t}));
  c.appendChild(h("p",{text:p.x}));
  var last=TOUR.i===P.length-1;
  c.appendChild(h("div",{class:"acts"},[
    mkBtn(last?"Ver los machotes":"Saltar","",function(){tourEnd();if(last)openMachotes()}),
    mkBtn(last?"Listo":"Siguiente","on",function(){if(last){tourEnd();return}TOUR.i++;tourPaint()})
  ]));
  if(tg){
    r=tg.getBoundingClientRect();
    TOUR.ring.hidden=false;
    TOUR.ring.style.left=(r.left-4)+"px";TOUR.ring.style.top=(r.top-4)+"px";TOUR.ring.style.width=(r.width+8)+"px";TOUR.ring.style.height=(r.height+8)+"px";
  }else TOUR.ring.hidden=true;
  /* la tarjeta, del otro lado de lo que señala */
  var vh=window.innerHeight,arriba=r&&r.top>vh/2;
  c.style.top=arriba?"":(r?Math.min(r.bottom+14,vh*.55)+"px":Math.round(vh*.3)+"px");
  c.style.bottom=arriba?Math.max(12,vh-r.top+14)+"px":"";
}
/* la primera vez en este aparato, sin plano guardado: se abre solo */
function tourAuto(){setTimeout(function(){if($("dlg").hidden&&!listOn)tourStart()},600)}
