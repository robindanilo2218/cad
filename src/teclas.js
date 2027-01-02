/* ================= TECLAS DEL ORDENADOR =================
   Una tecla por herramienta y combinaciones con Ctrl, al estilo de SketchUp y AutoCAD: Espacio mueve y elige, T mide, R arma un cuarto
   con solo escribir sus medidas, W pared, D puerta, V ventana… TK_LISTA es la única lista: de ella salen las teclas que se atienden,
   la hoja «Teclas» (con «?») y la pista de cada botón («Pared (W o P)»). Cada renglón es
     [las teclas que se atienden, cómo se rotula, qué hace, acción]
   y la acción es ["t", herramienta], ["o", mueble o grada], ["f", función] o null (la atiende otra parte y solo se muestra en la hoja).
   Las teclas con Ctrl se escriben «c-a» (en Mac vale Cmd) y las de Mayús + letra «S-o».
   Con un campo donde escribes, una ventana, la lista o el diseñador de símbolos delante, las teclas no tocan el plano (Ctrl+S, Ctrl+O y Ctrl+P
   valen siempre, para que el navegador no abra sus ventanas). Espacio sobre un botón que elegiste con Tab lo oprime, como siempre. */
var TK_LISTA=[
  ["Herramientas",[
    [[" "],"Espacio","Mover: elegir y mover piezas",["t","select"]],
    [["m"],"M","Varias piezas a la vez",["t","multi"]],
    [["t"],"T","Medir (cotas)",["t","dim"]],
    [["x","n"],"X o N","Texto (una nota)",["t","txt"]],
    [["f"],"F","Flecha",["t","arrow"]],
    [[],"Esc","Cierra lo de más arriba; sin nada abierto suelta lo elegido y la herramienta",null]
  ]],
  ["Obra civil",[
    [["w","p"],"W o P","Pared",["t","wall"]],
    [["d"],"D","Puerta",["t","door"]],
    [["v"],"V","Ventana",["t","win"]],
    [["c"],"C","Cuarto: tocar uno cerrado para ponerle nombre",["t","room"]],
    [["r"],"R","Armar un cuarto: escribes el ancho y el largo (con «4x3» y Enter basta)",["f","cuarto"]],
    [["g"],"G","Gradas",["o","gra"]],
    [["h"],"H","Tubería (otra vez H cambia el tipo: agua fría, caliente, drenaje…)",["f","tuberia"]]
  ]],
  ["Muebles",[
    [["q"],"Q","¿Qué cabe aquí?: tocas un hueco (o debajo de la cama alta) y salen los muebles que caben, ya a la medida",["f","quecabe"]],
    [["u","e"],"U o E","Muebles con despiece: se abre el buscador con el cursor listo; escribes (cama, closet, cajones…), ↑ ↓ para moverte y Enter lo pone en el plano",["f","despiece"]],
    [["S-u","S-e"],"Mayús + U o E","Muebles sin despiece (cama, sofá, closet, refri, estufa, inodoro, gradas…): igual, escribes, ↑ ↓ y Enter la deja lista para tocar el plano",["f","mueble"]]
  ]],
  ["Escribir el valor al trazar o poner",[
    [[],"Un número","Escribe el valor (4.5, 150cm, 12' 6\") justo después de poner algo, o con el botón apretado: el largo de una pared, un tubo, una medida o una flecha; el ancho de una puerta, una ventana o un mueble («3x4» es ancho por largo); la altura de un símbolo",null],
    [[],"Enter","Pone lo escrito. Un arrastre muy corto solo marca hacia dónde y el largo escrito pone la pared, el tubo, la medida o la flecha",null],
    [[],"Enter sin escribir nada","Deja la pieza como quedó y termina: vuelve a Mover",null],
    [[],"Retroceso o Esc","Borra o cancela lo escrito",null]
  ]],
  ["Eléctrico",[
    [["l"],"L","Luz",["t","luz"]],
    [["o"],"O","Toma 120 V",["t","t120"]],
    [["S-o"],"Mayús + O","Toma 240 V",["t","t240"]],
    [["s","i"],"S o I","Interruptor",["t","sw"]],
    [["b"],"B","Tablero",["t","tab"]],
    [["a"],"A","Más símbolos",["f","mas"]]
  ]],
  ["Con lo elegido",[
    [[],"Flechas","Mover lo elegido un paso (1 cm o 1 pulgada); con Ctrl o Mayús, diez pasos",null],
    [[],"Supr","Borrar",null],
    [["c-d"],"Ctrl + D","Duplicar",["f","duplicar"]],
    [["c-a"],"Ctrl + A","Elegir todo lo que no esté bloqueado",["f","todo"]],
    [["c-g"],"Ctrl + G","Agrupar",["f","agrupar"]],
    [["c-S-g"],"Ctrl + Mayús + G","Desagrupar",["f","desagrupar"]],
    [["S-v"],"Mayús + V","Ver de frente la pared elegida (o la de la puerta, ventana o pieza elegida): por dentro y por fuera, con las alturas; sin nada elegido, toca la pared que quieres ver",["f","vistapared"]],
    [[],"Ctrl + Z","Deshacer",null],
    [[],"Ctrl + Y","Rehacer (también Ctrl + Mayús + Z)",null]
  ]],
  ["Ver",[
    [["+","="],"+","Acercar (también la + del teclado numérico): un toque es un paso; si la mantienes, sigue acercando, unos 5 pasos por segundo",["f","zoom+"]],
    [["-","_"],"−","Alejar (también la − del teclado numérico): un toque es un paso; si la mantienes, sigue alejando",["f","zoom-"]],
    [["0"],"0","Ver todo el plano",["f","ver"]],
    [["home"],"Inicio","Volver al origen 0,0",["f","origen"]],
    [["pageup"],"RePág","Hoja anterior",["f","hoja-"]],
    [["pagedown"],"AvPág","Hoja siguiente",["f","hoja+"]],
    [[],"Rueda del ratón","Acercar y alejar hacia donde está el cursor",null]
  ]],
  ["Archivo y ayuda",[
    [["c-s"],"Ctrl + S","Guardar",["f","guardar"]],
    [["c-o"],"Ctrl + O","Abrir",["f","abrir"]],
    [["c-p"],"Ctrl + P","Hojas: vista previa, imprimir y PDF",["f","hojas"]],
    [["c-k","/"],"Ctrl + K o /","Buscar cualquier función: escribes lo que quieres y Enter",["f","buscar"]],
    [["?","f1"],"?","Esta hoja de teclas",["f","teclas"]]
  ]]
];
var TKMAP={},TK_IDX={},TK_GLOBAL={guardar:1,abrir:1,hojas:1},TK_REP={"+":1,"=":1,"-":1,"_":1};
(function(){
  TK_LISTA.forEach(function(g){g[1].forEach(function(r){
    r[0].forEach(function(k){if(!TKMAP[k])TKMAP[k]=r});
    var a=r[3];
    if(a&&!TK_IDX[(a[0]==="o"?"o:":"")+a[1]])TK_IDX[(a[0]==="o"?"o:":"")+a[1]]=r[1];
  })});
  PIPE_K.forEach(function(q){TK_IDX["pipe:"+q.k]="H"});
})();
/* la tecla de una herramienta para su pista: « (W o P)», o nada si no tiene */
function tkSuf(id){var k=id&&TK_IDX[id];return k?" ("+k+")":""}
/* ¿hay ratón (ordenador)? en el celular no hay cursor: ni burbujas ni hace falta la lista de teclas en el menú */
function tkPc(){try{return!!(window.matchMedia&&matchMedia("(any-pointer:fine)").matches)}catch(_){return false}}
/* la burbuja con la tecla de los botones que ya están en la página (los de herramientas, el menú y la barra mínima la ponen al armarse) */
function tkTips(){
  [["zIn","Acercar","zoom+"],["zOut","Alejar","zoom-"],["zFit","Ver todo el plano","ver"]].forEach(function(r){
    var b=$(r[0]);if(b&&tkSuf(r[2]))b.title=r[1]+tkSuf(r[2]);
  });
  [["bUndo","Atrás: deshace lo último"," (Ctrl + Z)"],["bRedo","Adelante: vuelve a poner lo que deshiciste"," (Ctrl + Y)"]].forEach(function(r){var b=$(r[0]);if(b)b.title=r[1]+r[2]});
}
/* cómo se llama lo que se oprimió: «t», «S-o», «c-s», «c-S-g», «home», «pageup», «?», « » */
function tkName(e){
  var k=String(e.key||"").toLowerCase(),m=e.ctrlKey||e.metaKey;
  if(m)return"c-"+(e.shiftKey?"S-":"")+k;
  if(e.shiftKey&&k.length===1&&k>="a"&&k<="z")return"S-"+k;
  return k;
}
/* ¿es un botón al que se llegó con Tab? entonces Espacio lo oprime en vez de elegir Mover */
function tkBtnFoco(t){
  if(!t||!(t.tagName==="BUTTON"||t.tagName==="A"||(t.getAttribute&&t.getAttribute("role")==="button")))return false;
  try{return!!t.matches(":focus-visible")}catch(_){return false}
}
/* true si la tecla era de las de esta lista y ya se atendió */
function tkKey(e){
  if(e.defaultPrevented||e.altKey||e.isComposing)return false;
  var n=tkName(e),r=Object.prototype.hasOwnProperty.call(TKMAP,n)?TKMAP[n]:null,a=r&&r[3],t=e.target,tg=t&&t.tagName,d=$("dlg"),glob,
      typing=tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"||!!(t&&t.isContentEditable);
  /* con una pared, un tubo o una medida a medio trazar (o recién trazada), un número empieza a escribir su largo (largo.js) */
  if(!typing&&d.hidden&&!listOn&&lgKey(e)){e.preventDefault();return true}
  if(!typing&&d.hidden&&!listOn&&tg!=="BUTTON"&&ducModo()){      // dibujando un ducto: Enter = Listo, Retroceso = quitar el último punto
    if(e.key==="Enter"){e.preventDefault();ducListo();return true}
    if(e.key==="Backspace"){e.preventDefault();ducQuitar();return true}
  }
  if(!a)return false;
  glob=a[0]==="f"&&!!TK_GLOBAL[a[1]];
  if(!glob&&(typing||drag||!d.hidden||(listOn&&!(a[0]==="f"&&a[1]==="teclas"))))return false;      // con un arrastre en curso no se cambia de herramienta a media mano
  if(n===" "&&tkBtnFoco(t))return false;
  e.preventDefault();
  if(e.repeat&&!TK_REP[n])return true;
  if(n===" "&&tg==="BUTTON"){try{t.blur()}catch(_){}}
  if(a[0]==="f"&&(a[1]==="zoom+"||a[1]==="zoom-")){tkZoom(a[1]==="zoom+"?1:-1,e.repeat);return true}
  tkRun(a);
  return true;
}
/* + y − (también las del teclado numérico): un toque es un solo paso (×1,25); mantenida, sigue pareja, unos 5 pasos por segundo, sin importar qué tan
   rápido repita el teclado (cada repetición avanza lo que pasó desde la anterior, hasta 120 ms) */
var TK_ZS=1.25,TK_ZV=5,TKZ={t:0};
function tkZoom(dir,rep){
  var now=Date.now(),n=1;
  if(rep)n=TK_ZV*Math.min(now-TKZ.t,120)/1000;
  TKZ.t=now;
  zoomAt(Math.pow(TK_ZS,dir*n));
}
function tkRun(a){
  if(a[0]==="t"||a[0]==="o"){
    closeMenu();
    if(a[0]==="t")setTool(a[1]);else objArm(a[1]);
    if(a[1]!=="select")tkPill();
  }else tkFn(a[1]);
}
/* con la barra mínima, al elegir algo la píldora se ve fuerte para que se vea qué quedó en uso (igual que al tocar un atajo) */
function tkPill(){try{if(dockOn()&&DKEL&&DK.lv===0)dockLevel(1)}catch(_){}}
function tkFn(n){
  switch(n){
    case"cuarto":openMachotes({room:1});break;
    case"buscar":closeMenu();openBuscar();break;
    case"despiece":closeMenu();mpOpen();break;
    case"quecabe":closeMenu();qcArm();break;
    case"mueble":closeMenu();opOpen();break;
    case"mas":openPalette();break;
    case"tuberia":tkTubo();break;
    case"duplicar":
      if(sel)dupSel();else if(ms)msDuplicate();else toast("Elige una pieza para duplicarla");
      break;
    case"todo":msAll();break;
    case"agrupar":msGroup();break;
    case"vistapared":alzFromSel();break;
    case"desagrupar":if(ms)msUngroup();else toast("Elige las piezas que quieres desagrupar");break;
    case"zoom+":tkZoom(1,0);break;
    case"zoom-":tkZoom(-1,0);break;
    case"ver":fitBox(planBox());break;
    case"origen":$("zHome").click();break;
    case"hoja-":tkHoja(-1);break;
    case"hoja+":tkHoja(1);break;
    case"guardar":tkArchivo("g");break;
    case"abrir":tkArchivo("a");break;
    case"hojas":if($("dlg").hidden)openHojas();break;      // con una ventana abierta solo se evita que el navegador imprima la página (no se pisa lo que escribes)
    case"teclas":openTeclas();break;
  }
}
/* H: la tubería; si ya hay una elegida, la siguiente (agua fría, caliente, drenaje, pluvial, ventilación y vuelve a la primera) */
function tkTubo(){
  var ks=PIPE_K.map(function(q){return q.k}),i=-1,k;
  if(String(TOOL).indexOf("pipe:")===0)i=ks.indexOf(String(TOOL).slice(5));
  k=ks[(i+1)%ks.length];
  closeMenu();pipeArm(k);tkPill();
  toast("Tubería: "+pipeKind(k).lw);
}
function tkHoja(d){
  var n=S.hojas?S.hojas.length:1,j=S.cur+d;
  if(n<2){toast("Este plano tiene una sola hoja");return}
  if(j<0){toast("Ya estás en la primera hoja");return}
  if(j>=n){toast("Ya estás en la última hoja");return}
  mosCorre(j);
  if(goHoja(j))toast("Hoja "+(j+1)+" de "+n+": "+(S.hojas[j].n||""));
}
/* «Guardar y abrir» ya abierta: solo cambia de pestaña (no se arma de nuevo, para no perder lo escrito) */
function tkArchivo(tab){
  var dl=$("dlg"),seg=dl.hidden?null:dl.querySelector(".arseg"),b;
  if(seg){b=seg.querySelector('button[data-t="'+tab+'"]');if(b&&AR.tab!==tab)b.click();return}
  openArchivo(tab);
}
/* la hoja de teclas: sale con «?» (una sola cuadrícula, para que la columna de teclas tenga el mismo ancho en todas las secciones) */
function openTeclas(){
  var d=$("dlg");d.textContent="";
  var t=h("div",{class:"tkl"});
  TK_LISTA.forEach(function(g){
    t.appendChild(h("div",{class:"sec",text:g[0]}));
    g[1].forEach(function(r){t.appendChild(h("kbd",{text:r[1]}));t.appendChild(h("span",{text:r[2]}))});
  });
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Teclas del ordenador"}),
    h("p",{class:"fine",text:"Valen con el plano a la vista: no cuando escribes en un campo ni con una ventana abierta (Ctrl+S, Ctrl+O y Ctrl+P valen siempre). En Mac, Ctrl es Cmd. Pasa el cursor sobre un botón de las barras para ver su tecla."}),
    t,
    h("div",{class:"acts"},[mkBtn("Entendido","on",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
