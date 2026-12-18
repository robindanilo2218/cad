/* ================= PISCINA Y EXTERIOR =================
   Dibujos de fábrica para el patio y el terreno: piscinas (rectangular, ovalada y en L), jacuzzi, chapoteadero, carro, parrilla,
   árbol y rancho o pérgola. Van igual que los de agua y drenaje (hidro.js): son símbolos como los que se diseñan (los mismos datos),
   así que se pueden editar, exportar y copiar; al ponerlos, el plano guarda su copia y se abre completo en cualquier aparato.
   No ocupan la biblioteca (SIM_BI): salen en su propio grupo de «Más › Gradas y muebles».
   Las formas van normalizadas (de -0.5 a 0.5) y se estiran con la pieza; el borde de la piscina es la base de la pieza.
   El «alto» de una piscina es su profundidad. */
function extOnda(x,y){   // una ondita de agua: cinco puntas
  return{t:"poli",p:[[x,y],[x+.04,y-.04],[x+.08,y],[x+.12,y-.04],[x+.16,y]]};
}
function extCopa(){      // la copa de un árbol: un contorno redondeado y disparejo, como a mano
  var p=[],i,a,r;
  for(i=0;i<40;i++){a=i/40*6.2832;r=.43+.03*Math.sin(a*6+1)+.016*Math.sin(a*11+2);p.push([Math.round(Math.cos(a)*r*1e4)/1e4,Math.round(Math.sin(a)*r*1e4)/1e4])}
  return p;
}
var EXT=[
  {id:"x-piscina",nombre:"Piscina rectangular",ancho:6,fondo:3,alto:1.5,base:"rect",formas:[
    {t:"rect",x1:-.455,y1:-.4,x2:.455,y2:.4},
    {t:"rect",x1:-.455,y1:.06,x2:-.3,y2:.4},{t:"linea",x1:-.405,y1:.06,x2:-.405,y2:.4},{t:"linea",x1:-.35,y1:.06,x2:-.35,y2:.4},
    extOnda(-.12,-.22),extOnda(.2,-.25),extOnda(-.2,.28),extOnda(.22,.25),
    {t:"texto",x:.08,y:0,s:"PISCINA",tam:.1}]},
  {id:"x-piscina-oval",nombre:"Piscina ovalada",ancho:5,fondo:3,alto:1.5,base:"oval",formas:[
    {t:"elipse",cx:0,cy:0,rx:.44,ry:.43},
    {t:"linea",x1:-.37,y1:-.2,x2:-.37,y2:.2},{t:"linea",x1:-.32,y1:-.27,x2:-.32,y2:.27},{t:"linea",x1:-.27,y1:-.31,x2:-.27,y2:.31},
    extOnda(.06,-.25),extOnda(-.08,.27),
    {t:"texto",x:.1,y:0,s:"PISCINA",tam:.11}]},
  {id:"x-piscina-l",nombre:"Piscina en L",ancho:7,fondo:4,alto:1.6,base:"none",formas:[
    {t:"poli",c:1,p:[[-.5,-.5],[.5,-.5],[.5,-.06],[-.08,-.06],[-.08,.5],[-.5,.5]]},
    {t:"poli",c:1,p:[[-.46,-.455],[.46,-.455],[.46,-.1],[-.125,-.1],[-.125,.455],[-.46,.455]]},
    {t:"linea",x1:.28,y1:-.455,x2:.28,y2:-.1},{t:"linea",x1:.34,y1:-.455,x2:.34,y2:-.1},{t:"linea",x1:.4,y1:-.455,x2:.4,y2:-.1},
    extOnda(-.34,-.33),extOnda(-.4,.12),extOnda(-.4,.32),
    {t:"texto",x:0,y:-.28,s:"PISCINA",tam:.09}]},
  {id:"x-jacuzzi",nombre:"Jacuzzi",ancho:2,fondo:2,alto:1,base:"oval",formas:[
    {t:"elipse",cx:0,cy:0,rx:.42,ry:.42},{t:"elipse",cx:0,cy:0,rx:.27,ry:.27},
    {t:"elipse",cx:.24,cy:.24,rx:.03,ry:.03},{t:"elipse",cx:-.24,cy:.24,rx:.03,ry:.03},
    {t:"elipse",cx:.24,cy:-.24,rx:.03,ry:.03},{t:"elipse",cx:-.24,cy:-.24,rx:.03,ry:.03},
    {t:"texto",x:0,y:0,s:"JACUZZI",tam:.1}]},
  {id:"x-chapoteadero",nombre:"Chapoteadero",ancho:2.4,fondo:1.6,alto:.4,base:"rect",formas:[
    {t:"rect",x1:-.42,y1:-.36,x2:.42,y2:.36,r:.25},
    extOnda(-.34,-.2),extOnda(.16,.24),
    {t:"texto",x:0,y:0,s:"CHAPOTEADERO",tam:.1}]},
  {id:"x-carro",nombre:"Carro",ancho:4.5,fondo:1.8,alto:1.5,base:"none",rotulo:0,formas:[
    {t:"rect",x1:-.5,y1:-.5,x2:.5,y2:.5,r:.3},
    {t:"rect",x1:-.3,y1:-.4,x2:.18,y2:.4,r:.15},
    {t:"poli",p:[[.3,-.42],[.33,0],[.3,.42]]},{t:"poli",p:[[-.38,-.4],[-.41,0],[-.38,.4]]},
    {t:"rect",x1:.15,y1:-.6,x2:.24,y2:-.5},{t:"rect",x1:.15,y1:.5,x2:.24,y2:.6}]},
  {id:"x-parrilla",nombre:"Parrilla",ancho:1,fondo:.6,alto:.9,base:"rect",formas:[
    {t:"rect",x1:-.4,y1:-.38,x2:.4,y2:.38},
    {t:"linea",x1:-.28,y1:-.38,x2:-.28,y2:.02},{t:"linea",x1:-.14,y1:-.38,x2:-.14,y2:.02},{t:"linea",x1:0,y1:-.38,x2:0,y2:.02},
    {t:"linea",x1:.14,y1:-.38,x2:.14,y2:.02},{t:"linea",x1:.28,y1:-.38,x2:.28,y2:.02},
    {t:"texto",x:0,y:.22,s:"PARRILLA",tam:.17}]},
  {id:"x-arbol",nombre:"Árbol",ancho:3,fondo:3,alto:5,base:"none",rotulo:0,formas:[
    {t:"poli",c:1,f:1,p:extCopa()},
    {t:"elipse",cx:0,cy:0,rx:.035,ry:.035},
    {t:"linea",x1:0,y1:0,x2:.22,y2:-.13},{t:"linea",x1:0,y1:0,x2:-.2,y2:.16},{t:"linea",x1:0,y1:0,x2:.04,y2:.24}]},
  {id:"x-rancho",nombre:"Rancho o pérgola",ancho:4,fondo:3,alto:2.6,base:"rect",formas:[
    {t:"rect",x1:-.44,y1:-.42,x2:.44,y2:.42,d:1},
    {t:"linea",x1:-.22,y1:-.42,x2:-.22,y2:.42,d:1},{t:"linea",x1:0,y1:-.42,x2:0,y2:.42,d:1},{t:"linea",x1:.22,y1:-.42,x2:.22,y2:.42,d:1},
    {t:"elipse",cx:-.44,cy:-.42,rx:.022,ry:.022,f:1},{t:"elipse",cx:.44,cy:-.42,rx:.022,ry:.022,f:1},
    {t:"elipse",cx:-.44,cy:.42,rx:.022,ry:.022,f:1},{t:"elipse",cx:.44,cy:.42,rx:.022,ry:.022,f:1},
    {t:"texto",x:0,y:0,s:"RANCHO",tam:.12}]}
];
/* se registran al abrir, igual que los de agua y drenaje; el grupo queda antes de «Mis símbolos» */
function extInit(){
  var ids=[],i,gi=-1,g=["Piscina y exterior",ids];
  EXT.forEach(function(raw){
    raw.categoria="Piscina y exterior";
    var d=simClean(raw);if(!d)return;
    d.mod=1;simReg(d);SIM_BI[d.id]=1;ids.push(d.id);
  });
  for(i=0;i<OB_G.length;i++)if(OB_G[i][0]==="Mis símbolos")gi=i;
  if(gi>=0)OB_G.splice(gi,0,g);else OB_G.push(g);
}
extInit();
