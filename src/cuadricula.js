/* ================= CUADRÍCULA DE APOYO =================
   Líneas grises punteadas finas cada medio metro, metro, etc. (lo que se elija), con las columnas (A, B, C… Z, AA…) arriba y
   las filas (1, 2, 3…) a la izquierda en gris pálido, como un mapa: «el tablero va en C4». Parte de la esquina 0,0 de la hoja.
   Se guarda con el plano:  S.par.gm = separación en metros (sin ella no hay cuadrícula),  S.par.gl = 0 si no se quieren letras
   y números,  S.par.gp = 1 si también sale en el PDF y al imprimir. */
var GR_COL="#8b93a3",GR_TXT="#a7afbd";
/* las separaciones que se ofrecen, según la unidad del plano: [texto, metros] */
function grOpts(){
  var k=unKey();
  if(k==="ft"||k==="fi")return[["1 ft",.3048],["2 ft",.6096],["5 ft",1.524],["10 ft",3.048]];
  if(k==="in")return[["6 in",.1524],["1 ft",.3048],["2 ft",.6096],["5 ft",1.524]];
  return[["0.5 m",.5],["1 m",1],["2 m",2],["5 m",5]];
}
/* nombre de columna como en una hoja de cálculo: 0 → A, 25 → Z, 26 → AA, 701 → ZZ, 702 → AAA */
function grCol(n){var s="";n++;while(n>0){var r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26)}return s}
function grStep(){var m=S&&S.par&&S.par.gm;return m>0?m*S.ppm:0}
function grText(g,x,y,s,fs,an){
  x=r1(x);y=r1(y);
  if(TXSINK){TXSINK.push({x:x,y:y,s:s,size:fs,anchor:an,hand:false,fill:GR_TXT,op:1,rot:0,halo:0});return}   // al exportar, las letras se pintan aparte
  var t=el(g,"text",{x:x,y:y,"font-size":fs,"text-anchor":an,"pointer-events":"none"},s);
  t.style.fill=GR_TXT;
}
function drawGrid(g,screen){
  var gs=grStep();if(!(gs>0))return;
  if(!screen&&!(S.par&&S.par.gp))return;
  if(gs<7||(PW/gs)*(PH/gs)>6000)return;           // demasiado junta: no se ve ni sirve
  var d="",i,j;
  for(i=1;i*gs<PW-1;i++)d+="M"+r1(i*gs)+" 0V"+PH;
  for(j=1;j*gs<PH-1;j++)d+="M0 "+r1(j*gs)+"H"+PW;
  el(g,"path",{d:d,fill:"none",stroke:GR_COL,"stroke-width":.9,"stroke-opacity":.65,"stroke-dasharray":"1.6 3.4","pointer-events":"none","class":"grid"});
  if(S.par.gl===0||gs<15)return;
  /* también se numera la celda de la orilla que queda a medias, si cabe el número */
  var fs=Math.min(11,Math.max(8,gs*.45)),mv=fs+1,a,b;
  for(i=0;i*gs<=PW-mv;i++){a=i*gs;b=Math.min(PW,a+gs);grText(g,(a+b)/2,fs+3,grCol(i),fs,"middle")}
  for(j=0;j*gs<=PH-mv;j++){a=j*gs;b=Math.min(PH,a+gs);grText(g,5,(a+b)/2+fs*.36,String(j+1),fs,"start")}
}
function gridSet(m){
  if(!S.par)S.par={};
  if(m>0)S.par.gm=Math.round(m*10000)/10000;else delete S.par.gm;
  commit();render();gridSync();
}
function gridFlag(k,v){
  if(!S.par)S.par={};
  if(k==="gl"){if(v)delete S.par.gl;else S.par.gl=0}
  else if(v)S.par.gp=1;else delete S.par.gp;
  commit();render();
}
/* el botón de la pantalla: cada toque pasa a la siguiente (nada → 1 m → 0.5 m → 2 m → nada) */
function gridCycle(){
  var o=grOpts(),cyc=[o[1],o[0],o[2]],cur=S.par&&S.par.gm>0?S.par.gm:0,i=-1;
  cyc.forEach(function(c,k){if(Math.abs(c[1]-cur)<1e-6)i=k});
  var nx=cur>0?(i>=0&&i<cyc.length-1?cyc[i+1]:null):cyc[0];
  gridSet(nx?nx[1]:0);
  if(!nx)toast("Cuadrícula quitada");
  else if(grStep()<7)toast("A esta escala la cuadrícula queda muy junta: prueba con una separación más grande");
  else toast("Cuadrícula cada "+nx[0]+(S.par.gl===0?"":": columnas A, B, C… y filas 1, 2, 3…"));
}
function gridSync(){
  var b=$("zGrid");if(!b)return;
  var on=!!(S&&S.par&&S.par.gm>0);
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");
}

/* ---------- el papel de la hoja: renglones, cuadros o en blanco ---------- */
function paperKind(){return S&&S.par&&(S.par.pp==="c"||S.par.pp==="b")?S.par.pp:""}
function paperSet(v){
  if(!S.par)S.par={};
  if(v==="c"||v==="b")S.par.pp=v;else delete S.par.pp;
  commit();render();
}

/* los ajustes del papel (renglones, cuadros o blanco, cuadrícula de apoyo) viven en la pantalla «Hojas»: toca el nombre de la hoja.
   redo vuelve a abrir esa pantalla para que se vea el cambio */
function ajRow(label,items){
  var r=h("div",{class:"ajr"},[h("div",{class:"sec",text:label})]),b=h("div",{class:"acts l"});
  items.forEach(function(x){b.appendChild(x)});r.appendChild(b);return r;
}
function paperKids(redo){
  var kids=[],gm=S.par&&S.par.gm>0?S.par.gm:0;
  kids.push(ajRow("Fondo del papel",[
    mkBtn("Renglones","mini"+(!paperKind()?" on":""),function(){paperSet("");redo()},"Hoja con renglones y margen, como un cuaderno"),
    mkBtn("Cuadros","mini"+(paperKind()==="c"?" on":""),function(){paperSet("c");redo()},"Hoja cuadriculada, como papel de dibujo"),
    mkBtn("Blanco","mini"+(paperKind()==="b"?" on":""),function(){paperSet("b");redo()},"Hoja sin líneas")
  ]));
  kids.push(ajRow("Cuadrícula de apoyo (líneas punteadas)",[mkBtn("Ninguna","mini"+(!gm?" on":""),function(){gridSet(0);redo()},"Sin cuadrícula")].concat(grOpts().map(function(o){
    return mkBtn(o[0],"mini"+(Math.abs(gm-o[1])<1e-6?" on":""),function(){gridSet(o[1]);redo()},"Cuadrícula cada "+o[0]);
  }))));
  if(gm)kids.push(ajRow("Letras (A, B, C…) y números (1, 2, 3…) en los bordes",[
    mkBtn("Con letras y números","mini"+(!(S.par&&S.par.gl===0)?" on":""),function(){gridFlag("gl",true);redo()},"Poner las letras de las columnas y los números de las filas"),
    mkBtn("Sin ellos","mini"+(S.par&&S.par.gl===0?" on":""),function(){gridFlag("gl",false);redo()},"Solo las líneas")
  ]));
  if(gm)kids.push(ajRow("La cuadrícula en el PDF y al imprimir",[
    mkBtn("No sale","mini"+(!(S.par&&S.par.gp)?" on":""),function(){gridFlag("gp",false);redo()},"La cuadrícula es solo para trabajar en pantalla"),
    mkBtn("Sí sale","mini"+(S.par&&S.par.gp?" on":""),function(){gridFlag("gp",true);redo()},"Que la cuadrícula salga en el PDF y al imprimir")
  ]));
  return kids;
}
