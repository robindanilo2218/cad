/* ================= SÍMBOLOS EXTRA: aire acondicionado y otros =================
   Cada uno tiene: n nombre · s nombre corto (botón) · p letras de su número (AC1, VT1…) · a cómo se dice en el aviso ·
   leg texto de la leyenda · sal si cuenta como salida (tubo y cable) · box caja (R 2x4, C 4x4, O octagonal) ·
   plate lleva placa · cab cable · brk pastilla · bd texto de la lista de materiales ·
   dx figura en AutoCAD (r rectángulo, q cuadrado, c círculo, t triángulo, o toma) con dw×dh · ly capa en AutoCAD. */
var XSYM_ORDER=["ac","vent","ext","ducha","cal","bomba","est","sw2","sw3","gfci","tv","dat","apl","ref","emerg","lin","humo","timb","caja","cro","crr","reg","med","mot1","mot3","masa","moli","pica","mezc"];
var XSYM_GROUPS=[
  ["Aire y equipos",["ac","vent","ext","ducha","cal","bomba","est"]],
  ["Interruptores",["sw2","sw3"]],
  ["Tomas",["gfci","tv","dat"]],
  ["Luces",["apl","ref","emerg","lin"]],
  ["Cajas de registro",["cro","crr","caja","reg"]],
  ["Otros",["humo","timb","med"]],
  ["Motores y granja",["mot1","mot3","masa","moli","pica","mezc"]]
];
var SYMX={
  ac:{n:"Aire acondicionado",s:"AC",p:"AC",a:"un aire acondicionado",leg:"Aire acondicionado",sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para aire acondicionado, 240 V con desconectador (la unidad va aparte)",dx:"r",ly:"EQUIPOS",dw:.42,dh:.22},
  vent:{n:"Ventilador de techo",s:"Ventil.",p:"VT",a:"un ventilador de techo",leg:"Ventilador de techo",sal:1,box:"O",cab:"14",brk:"15",bd:"Salida para ventilador de techo (caja octagonal reforzada)",dx:"c",ly:"EQUIPOS"},
  ext:{n:"Extractor de aire",s:"Extractor",p:"EX",a:"un extractor de aire",leg:"Extractor de aire",sal:1,box:"R",cab:"14",brk:"15",bd:"Salida para extractor de aire",dx:"q",ly:"EQUIPOS"},
  ducha:{n:"Ducha eléctrica",s:"Ducha",p:"DU",a:"una ducha eléctrica",leg:"Ducha eléctrica (240 V)",sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para ducha eléctrica, 240 V (con protección GFCI)",dx:"c",ly:"EQUIPOS"},
  cal:{n:"Calentador de agua",s:"Calent.",p:"CA",a:"un calentador de agua",leg:"Calentador de agua (240 V)",sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para calentador de agua, 240 V",dx:"c",ly:"EQUIPOS"},
  bomba:{n:"Bomba de agua",s:"Bomba",p:"BO",a:"una bomba de agua",leg:"Bomba de agua",sal:1,box:"C",cab:"12",brk:"d20",bd:"Salida para bomba de agua (circuito propio de 20 A)",dx:"c",ly:"EQUIPOS"},
  est:{n:"Estufa eléctrica",s:"Estufa",p:"ES",a:"una estufa eléctrica",leg:"Estufa eléctrica (240 V)",sal:1,box:"C",cab:"8",brk:"2p40",bd:"Salida para estufa eléctrica, 240 V",dx:"q",ly:"EQUIPOS"},
  sw2:{n:"Interruptor doble",s:"Doble",p:"SD",a:"un interruptor doble",leg:"Interruptor doble",sal:1,box:"R",plate:1,cab:"14",brk:"15",bd:"Interruptor doble, 15 A",dx:"c",ly:"INTERRUPTORES"},
  sw3:{n:"Interruptor de 3 vías",s:"3 vías",p:"SC",a:"un interruptor de 3 vías",leg:"Interruptor de 3 vías",sal:1,box:"R",plate:1,cab:"14",brk:"15",bd:"Interruptor de 3 vías (conmutador), 15 A. Van de a dos",dx:"c",ly:"INTERRUPTORES"},
  gfci:{n:"Toma GFCI",s:"GFCI",p:"TG",a:"una toma GFCI",leg:"Toma GFCI (baño, cocina, exterior)",sal:1,box:"R",plate:1,cab:"12",brk:"20",bd:"Tomacorriente GFCI con tierra, 20 A / 125 V",dx:"o",ly:"TOMAS"},
  tv:{n:"Toma de TV",s:"TV",p:"TV",a:"una toma de TV",leg:"Toma de TV",sal:0,box:"R",plate:1,cab:"rg6",bd:"Toma de TV (coaxial)",dx:"r",ly:"TOMAS",dw:.26,dh:.2},
  dat:{n:"Toma de datos",s:"Datos",p:"DT",a:"una toma de datos",leg:"Toma de datos (red)",sal:0,box:"R",plate:1,cab:"utp",bd:"Toma de datos RJ45, Cat6",dx:"t",ly:"TOMAS"},
  apl:{n:"Luz de pared",s:"Aplique",p:"LP",a:"una luz de pared",leg:"Luz de pared (aplique)",sal:1,box:"O",cab:"14",brk:"15",bd:"Luminaria de pared (aplique)",dx:"c",ly:"LUCES"},
  ref:{n:"Reflector exterior",s:"Reflector",p:"RE",a:"un reflector exterior",leg:"Reflector exterior",sal:1,box:"O",cab:"14",brk:"15",bd:"Reflector exterior (caja a prueba de agua)",dx:"c",ly:"LUCES"},
  emerg:{n:"Luz de emergencia",s:"Emerg.",p:"LE",a:"una luz de emergencia",leg:"Luz de emergencia",sal:1,box:"O",cab:"14",brk:"15",bd:"Luz de emergencia con batería",dx:"r",ly:"LUCES",dw:.3,dh:.16},
  lin:{n:"Luminaria lineal",s:"Lineal",p:"LL",a:"una luminaria lineal",leg:"Luminaria lineal (tubo LED)",sal:1,box:"O",cab:"14",brk:"15",bd:"Luminaria lineal (tubo LED)",dx:"r",ly:"LUCES",dw:.6,dh:.12},
  humo:{n:"Detector de humo",s:"Humo",p:"DH",a:"un detector de humo",leg:"Detector de humo (interconectado)",sal:1,box:"O",cab:"14",brk:"15",bd:"Detector de humo de 120 V con batería, interconectados (si uno suena, suenan todos)",dx:"c",ly:"EQUIPOS"},
  timb:{n:"Timbre",s:"Timbre",p:"TM",a:"un timbre",leg:"Timbre",sal:0,box:"R",cab:"tim",bd:"Timbre con transformador y pulsador",dx:"c",ly:"EQUIPOS"},
  caja:{n:"Caja de paso",s:"Caja",p:"CP",a:"una caja de paso",leg:"Caja de paso (registro)",sal:0,bd:"Caja de paso o registro con tapa",dx:"q",ly:"CAJAS"},
  cro:{n:"Registro octagonal",s:"Reg. oct.",p:"RO",a:"una caja de registro octagonal",leg:"Caja de registro octagonal",sal:0,bd:"Caja de registro octagonal 4\" con tapa ciega",dx:"c",ly:"CAJAS"},
  crr:{n:"Registro rectangular",s:"Reg. rect.",p:"RR",a:"una caja de registro rectangular",leg:"Caja de registro rectangular",sal:0,bd:"Caja de registro rectangular 2x4\" con tapa ciega",dx:"r",ly:"CAJAS",dw:.1,dh:.2},
  reg:{n:"Registro de concreto",s:"Concreto",p:"RC",a:"un registro de concreto en el suelo",leg:"Registro de concreto (en el suelo)",sal:0,bd:"Caja de registro de concreto 30x30 cm con tapa (en el suelo)",dx:"r",ly:"CAJAS",dw:.3,dh:.3},
  med:{n:"Medidor",s:"Medidor",p:"ME",a:"un medidor",leg:"Medidor de energía",sal:0,bd:"Base de medidor (contador de energía)",dx:"r",ly:"TABLERO",dw:.3,dh:.22},
  mot1:{n:"Motor monofásico",s:"Motor 1φ",p:"MO",a:"un motor monofásico",leg:"Motor monofásico",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para motor monofásico (caja con flexible hermético; el desconectador va a la vista del motor)",dx:"c",ly:"EQUIPOS"},
  mot3:{n:"Motor trifásico",s:"Motor 3φ",p:"MT",a:"un motor trifásico (con convertidor de fases)",leg:"Motor trifásico con convertidor de fases",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para motor trifásico con convertidor de fases (caja con flexible hermético)",dx:"c",ly:"EQUIPOS"},
  masa:{n:"Mezcladora de masa",s:"Masa",p:"MS",a:"una mezcladora de masa",leg:"Mezcladora de masa (motor)",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para mezcladora de masa (motor con desconectador a la vista)",dx:"c",ly:"EQUIPOS"},
  moli:{n:"Molino de maíz",s:"Molino",p:"MM",a:"un molino de maíz",leg:"Molino de maíz (motor)",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para molino de maíz (motor con desconectador a la vista)",dx:"c",ly:"EQUIPOS"},
  pica:{n:"Picadora de zacate",s:"Picadora",p:"PZ",a:"una picadora de zacate",leg:"Picadora de zacate (motor)",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para picadora de zacate (motor con desconectador a la vista)",dx:"c",ly:"EQUIPOS"},
  mezc:{n:"Mezcladora de alimento",s:"Mezcladora",p:"MX",a:"una mezcladora de alimento",leg:"Mezcladora de alimento (motor)",mot:1,sal:1,box:"C",cab:"10",brk:"2p30",bd:"Salida para mezcladora de alimento (motor con desconectador a la vista)",dx:"c",ly:"EQUIPOS"}
};
/* las cajas de registro tienen su propia capa («Cajas»); todo lo demás va en «Símbolos» */
var LAYBOX={caja:1,cro:1,crr:1,reg:1};
function symLay(t){return LAYBOX[t]?"box":"sym"}
XSYM_ORDER.forEach(function(k){SYMNAME[k]=SYMX[k].n;HINTS[k]="Toca el plano para poner "+SYMX[k].a;TOOLLAYER[k]=symLay(k)});
/* ¿cuenta como salida (lleva tubo y cable de fuerza)? */
function isSalida(t){return t==="t120"||t==="t240"||t==="luz"||t==="sw"||!!(SYMX[t]&&SYMX[t].sal)}

/* ---------- dibujo ---------- */
function xRect(g,cx,cy,hw,hh,op){
  var o={amp:.25,single:true,over:.8,op:op};
  ln(g,cx-hw,cy-hh,cx+hw,cy-hh,RED,1.9,o);ln(g,cx+hw,cy-hh,cx+hw,cy+hh,RED,1.9,o);
  ln(g,cx+hw,cy+hh,cx-hw,cy+hh,RED,1.9,o);ln(g,cx-hw,cy+hh,cx-hw,cy-hh,RED,1.9,o);
}
/* polígono regular (el octágono de la caja octagonal) */
function xPoly(g,cx,cy,r,n,a0,op){
  var o={amp:.25,single:true,over:.8,op:op},p=[],i;
  for(i=0;i<n;i++){var a=(a0+i*360/n)*Math.PI/180;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
  for(i=0;i<n;i++)ln(g,p[i][0],p[i][1],p[(i+1)%n][0],p[(i+1)%n][1],RED,1.9,o);
}
function xLab(g,cx,cy,s,size,op){tx(g,cx,cy+size*.32,s,{size:size,fill:RED,op:op==null?.95:op,anchor:"middle",jit:.4,cls:"hand"})}
/* solo trazos (se puede escalar con un grupo) */
function xShape(g,t,cx,cy,op){
  var o={amp:.25,single:true,over:.5,op:op},fine={amp:.15,single:true,over:0,op:op==null?.8:op*.8},i,a;
  switch(t){
    case "ac":
      xRect(g,cx,cy,17,9.5,op);
      ln(g,cx-12,cy+5.8,cx+12,cy+5.8,RED,1.1,fine);
      break;
    case "humo":
      circ(g,cx,cy,10.5,RED,1.8,op);xLab(g,cx,cy,"H",13,op);
      break;
    case "vent":
      circ(g,cx,cy,12,RED,1.8,op);circ(g,cx,cy,2.6,RED,1.4,op);
      for(i=0;i<3;i++){a=(90+i*120)*Math.PI/180;ln(g,cx+Math.cos(a)*2.6,cy+Math.sin(a)*2.6,cx+Math.cos(a)*11.4,cy+Math.sin(a)*11.4,RED,1.6,o)}
      break;
    case "ext":
      xRect(g,cx,cy,11.5,11.5,op);circ(g,cx,cy,7,RED,1.4,op);
      ln(g,cx-4.6,cy-4.6,cx+4.6,cy+4.6,RED,1.4,o);ln(g,cx+4.6,cy-4.6,cx-4.6,cy+4.6,RED,1.4,o);
      break;
    case "ducha":case "cal":case "bomba":
      circ(g,cx,cy,11.5,RED,1.8,op);break;
    case "est":
      xRect(g,cx,cy,12.5,12.5,op);
      [[-5.8,-5.8],[5.8,-5.8],[-5.8,5.8],[5.8,5.8]].forEach(function(q){circ(g,cx+q[0],cy+q[1],3.3,RED,1.3,op)});
      break;
    case "sw2":swc(g,cx-9.6,cy,op,1.4,1.15);swc(g,cx+9.6,cy,op,1.4,1.15);break;
    case "sw3":swc(g,cx-4.5,cy,op);break;
    case "gfci":outlet(g,cx,cy,op);break;
    case "tv":xRect(g,cx,cy,12.5,9.5,op);break;
    case "dat":
      ln(g,cx,cy-12,cx+13,cy+9,RED,1.8,o);ln(g,cx+13,cy+9,cx-13,cy+9,RED,1.8,o);ln(g,cx-13,cy+9,cx,cy-12,RED,1.8,o);
      break;
    case "apl":
      circ(g,cx,cy,9.5,RED,1.8,op);ln(g,cx-9.5,cy,cx+9.5,cy,RED,1.5,o);ln(g,cx,cy-9.5,cx,cy+9.5,RED,1.5,o);
      ln(g,cx-15,cy+13.5,cx+15,cy+13.5,RED,2.4,{amp:.2,single:true,over:.5,op:op});
      break;
    case "ref":
      circ(g,cx,cy,6.5,RED,1.8,op);
      for(i=0;i<8;i++){a=i*Math.PI/4;ln(g,cx+Math.cos(a)*9.5,cy+Math.sin(a)*9.5,cx+Math.cos(a)*14.5,cy+Math.sin(a)*14.5,RED,1.5,o)}
      break;
    case "emerg":
      xRect(g,cx,cy+4,14,6,op);circ(g,cx-8,cy-6.5,4,RED,1.5,op);circ(g,cx+8,cy-6.5,4,RED,1.5,op);
      break;
    case "lin":
      xRect(g,cx,cy,18,5.5,op);ln(g,cx-18,cy,cx+18,cy,RED,1,fine);
      break;
    case "timb":
      pen(g,[[cx-8,cy+5],[cx-7,cy-2],[cx-4.5,cy-7],[cx,cy-9],[cx+4.5,cy-7],[cx+7,cy-2],[cx+8,cy+5]],RED,1.8,op==null?.95:op);
      ln(g,cx-10,cy+5.5,cx+10,cy+5.5,RED,1.8,o);circ(g,cx,cy+9.5,1.8,RED,1.4,op);
      break;
    case "caja":circ(g,cx,cy,9.5,RED,1.8,op);break;
    case "cro":xPoly(g,cx,cy,12,8,22.5,op);break;
    case "crr":xRect(g,cx,cy,8,13,op);break;
    case "reg":xRect(g,cx,cy,13,13,op);xRect(g,cx,cy,8.5,8.5,op);break;
    case "med":xRect(g,cx,cy,14,10.5,op);break;
    case "mot1":case "mot3":circ(g,cx,cy,13,RED,1.9,op);break;
    case "masa":case "moli":case "pica":case "mezc":
      circ(g,cx,cy,13,RED,1.9,op);ln(g,cx-15.5,cy+15.5,cx+15.5,cy+15.5,RED,2.4,{amp:.2,single:true,over:.5,op:op});
      break;
    default:outlet(g,cx,cy,op);
  }
}
/* las letras que lleva el símbolo; k es la escala (en la leyenda salen más chicas) */
function xLabels(g,t,cx,cy,op,k){
  k=k||1;
  switch(t){
    case "ac":xLab(g,cx,cy-1.5*k,"AC",13*k,op);break;
    case "sw3":xLab(g,cx+12*k,cy+10*k,"3",13*k,op);break;
    case "gfci":tx(g,cx+14*k,cy+3.5*k,"GFCI",{size:8.5*k,fill:RED,op:op==null?.9:op*.9,anchor:"start",jit:.3});break;
    case "tv":xLab(g,cx,cy,"TV",12.5*k,op);break;
    case "dat":xLab(g,cx,cy+3*k,"D",10.5*k,op);break;
    case "ducha":xLab(g,cx,cy,"DU",11*k,op);break;
    case "cal":xLab(g,cx,cy,"CA",11*k,op);break;
    case "bomba":xLab(g,cx,cy,"M",14*k,op);break;
    case "caja":xLab(g,cx,cy,"J",13*k,op);break;
    case "cro":xLab(g,cx,cy,"R",12*k,op);break;
    case "crr":xLab(g,cx,cy,"R",12*k,op);break;
    case "reg":xLab(g,cx,cy,"RC",9.5*k,op);break;
    case "med":xLab(g,cx,cy,"kWh",9.5*k,op);break;
    case "mot1":xLab(g,cx,cy,"M",15*k,op);break;
    case "mot3":xLab(g,cx,cy-3*k,"M",12.5*k,op);xLab(g,cx,cy+6.5*k,"3~",8.5*k,op);break;
    case "masa":xLab(g,cx,cy,"MA",11*k,op);break;
    case "moli":xLab(g,cx,cy,"MM",11*k,op);break;
    case "pica":xLab(g,cx,cy,"PZ",11*k,op);break;
    case "mezc":xLab(g,cx,cy,"MX",11*k,op);break;
  }
}
/* el dibujo suelto, como código SVG (para botones y para la paleta) */
function xInner(t){
  var svg=document.createElementNS(NS,"svg"),g=el(svg,"g",{}),dx=t==="gfci"?-8:0;
  srand(hashStr("ico"+t));
  xShape(g,t,dx,0);xLabels(g,t,dx,0,null,1);
  return svg.innerHTML;
}
function xToolIcon(t){return'<g class="xi" transform="translate(15 14) scale(.58)">'+xInner(t)+'</g>'}
ICO.ac=xToolIcon("ac");
ICO.mas='<g fill="none" stroke="#d3202f" stroke-width="2.2"><rect x="4" y="4" width="9" height="9" rx="2"/><rect x="17" y="4" width="9" height="9" rx="2"/><rect x="4" y="17" width="9" height="9" rx="2"/><path d="M21.5 17.5v8M17.5 21.5h8" stroke-linecap="round"/></g>';

/* ---------- el botón «Más» enseña el símbolo que se está poniendo, y abre la paleta ---------- */
function refreshMasBtn(){
  var nav=$("tools"),b=nav&&nav.querySelector('[data-tool="mas"]');if(!b)return;
  var x=SYMX[TOOL]&&TOOL!=="ac"?TOOL:null,pp=isPipeTool();
  b.innerHTML='<svg viewBox="0 0 30 30" aria-hidden="true">'+(x?xToolIcon(x):ICO.mas)+'</svg><span>'+(x?SYMX[x].s:(pp?"Tubo":"Más"))+'</span>';
  b.classList.toggle("on",!!x||pp);
  b.setAttribute("aria-label",x?"Más símbolos. Ahora pones: "+SYMX[x].n:(pp?"Más símbolos. Ahora trazas: "+pipeToolName(TOOL):"Más símbolos"));
}
function openPalette(){
  var d=$("dlg");d.textContent="";
  var box=h("div",{class:"box"});
  box.appendChild(h("h3",{text:"Más símbolos, gradas y muebles"}));
  box.appendChild(h("p",{text:"Elige uno y toca el plano para ponerlo. Sigues poniendo hasta que elijas otra herramienta. Cada uno sale con su número, en la leyenda y en la lista de materiales."}));
  XSYM_GROUPS.forEach(function(gr){
    box.appendChild(h("div",{class:"sec",text:gr[0]}));
    var grid=h("div",{class:"pal"});
    gr[1].forEach(function(t){
      var b=h("button",{type:"button",class:"pb"+(TOOL===t?" on":""),"data-sym":t,"aria-label":SYMX[t].n});
      var sv=document.createElementNS(NS,"svg");sv.setAttribute("viewBox","-26 -26 52 52");sv.setAttribute("aria-hidden","true");
      sv.innerHTML='<g class="xi">'+xInner(t)+'</g>';
      b.appendChild(sv);b.appendChild(h("span",{text:SYMX[t].n}));
      b.addEventListener("click",function(){d.hidden=true;setTool(t)});
      grid.appendChild(b);
    });
    box.appendChild(grid);
  });
  pipePaletteSection(box,d);
  objPaletteSections(box,d);
  box.appendChild(h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})]));
  d.appendChild(box);d.hidden=false;
}
