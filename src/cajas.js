/* ================= CAJAS: la capa «Cajas» =================
   Bajo cada pieza se puede ver su caja (S.par.bx): octagonal (luces, ventiladores), rectangular 2x4" (tomas, interruptores
   y la mayoría de los especiales) o cuadrada 4x4" (240 V y equipos). Salen solas de los símbolos, igual que en la Lista.
   Las cajas de registro (octagonal, rectangular, de paso y de concreto en el suelo) son símbolos que se ponen donde van
   y viven en la misma capa «Cajas». */
var CAJ_COL="#1565c0";
var CAJ_TXT={O:"octag.",R:"2x4",C:"4x4"};
/* qué caja lleva cada tipo de pieza (es la misma cuenta que hace la Lista de materiales) */
function cajaDe(t){
  if(t==="t120"||t==="sw")return"R";
  if(t==="t240")return"C";
  if(t==="luz")return"O";
  var sp=SYMX[t];
  return sp&&(sp.box==="R"||sp.box==="C"||sp.box==="O")?sp.box:"";
}
function cajaPts(k,cx,cy,sc){
  var p=[],i;
  sc=sc||1;
  if(k==="O"){for(i=0;i<8;i++){var a=(22.5+i*45)*Math.PI/180;p.push([cx+Math.cos(a)*17*sc,cy+Math.sin(a)*17*sc])}}
  else if(k==="C")p=[[cx-14*sc,cy-14*sc],[cx+14*sc,cy-14*sc],[cx+14*sc,cy+14*sc],[cx-14*sc,cy+14*sc]];
  else p=[[cx-9*sc,cy-16*sc],[cx+9*sc,cy-16*sc],[cx+9*sc,cy+16*sc],[cx-9*sc,cy+16*sc]];
  return p;
}
/* el contorno de una caja: relleno suave y trazo en rayas, azul para no confundirlo con los símbolos */
function cajaShape(g,k,cx,cy,op,sc){
  var p=cajaPts(k,cx,cy,sc),pts=p.map(function(q){return q[0].toFixed(1)+","+q[1].toFixed(1)}).join(" ");
  el(g,"polygon",{points:pts,fill:CAJ_COL,"fill-opacity":.09,stroke:"none"});
  var q=pen(g,p.concat([p[0]]),CAJ_COL,1.5,op==null?.85:op);
  q.setAttribute("stroke-dasharray","5 3");
}
function drawCajas(g,list,screen){
  if(!S.par||!S.par.bx)return;
  (list||S.syms).forEach(function(s){
    if(s.on===0)return;
    var k=cajaDe(s.t);if(!k)return;
    srand(hashStr("cj"+s.id));
    var rot=+s.rot||0,gb=el(g,"g",{"class":"cajab","data-k":k,"data-id":s.id}),i0=TXSINK?TXSINK.length:0,kd=symCajaXf(gb,s,screen);
    var gg=rot?el(gb,"g",{transform:"rotate("+r1(rot)+" "+s.x+" "+s.y+")"}):gb;
    cajaShape(gg,k,s.x,s.y);
    tx(gb,s.x+(k==="O"?12:(k==="C"?16:11)),s.y+(k==="R"?20:19),CAJ_TXT[k],{size:8.5,fill:CAJ_COL,anchor:"start",jit:.2});
    if(kd!==1)symSinkScale(i0,s.x,s.y,kd);
  });
}
/* cuántas piezas de esta hoja llevan cada caja (para la leyenda) */
function cajasCuenta(){
  var c={O:0,R:0,C:0};
  S.syms.forEach(function(s){if(s.on===0)return;var k=cajaDe(s.t);if(k)c[k]++});
  return c;
}
var CAJ_LEG=[["O","Caja octagonal 4\" (luces)","Caja octagonal"],["R","Caja rectangular 2x4\"","Caja rectangular"],["C","Caja cuadrada 4x4\"","Caja cuadrada"]];
function cajaToggle(){
  S.par.bx=S.par.bx?0:1;
  if(S.par.bx&&LAY.hide.box){LAY.hide.box=0;saveLayers()}   // si lo pides, se ve aunque la capa estuviera oculta
  commit();render();layersUI();
}
