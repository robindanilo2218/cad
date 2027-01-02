/* ================= SÍMBOLOS DE AGUA Y DRENAJE =================
   Vienen de fábrica, como los muebles: cisterna, tanque, caja de registro, trampa de grasa, fosa séptica, pozo de absorción,
   bajantes, válvulas, medidor, bomba… Son símbolos como los que se diseñan (los mismos datos), así que se pueden editar,
   exportar y copiar; al ponerlos, el plano guarda su copia y se abre completo en cualquier aparato.
   No ocupan la biblioteca (SIM_BI): salen en su propio grupo de «Más › Gradas y muebles». */
var HID=[
  {id:"h-cisterna",nombre:"Cisterna subterránea",ancho:2.5,fondo:1.5,alto:2,base:"none",formas:[
    {t:"rect",x1:-.5,y1:-.5,x2:.5,y2:.5,d:1},{t:"rect",x1:-.43,y1:-.38,x2:.43,y2:.38},
    {t:"elipse",cx:-.3,cy:0,rx:.07,ry:.12},{t:"texto",x:.1,y:0,s:"CISTERNA",tam:.14}]},
  {id:"h-tanque",nombre:"Tanque elevado",ancho:1.2,fondo:1.2,alto:1.8,base:"oval",formas:[
    {t:"elipse",cx:0,cy:0,rx:.32,ry:.32},{t:"texto",x:0,y:0,s:"TANQUE",tam:.15}]},
  {id:"h-vaso",nombre:"Depósito o vaso",ancho:1,fondo:1,alto:1.2,base:"oval",formas:[
    {t:"poli",p:[[-.3,-.12],[-.15,-.22],[0,-.12],[.15,-.22],[.3,-.12]]},{t:"poli",p:[[-.3,.1],[-.15,0],[0,.1],[.15,0],[.3,.1]]},
    {t:"poli",p:[[-.3,.32],[-.15,.22],[0,.32],[.15,.22],[.3,.32]]}]},
  {id:"h-registro",nombre:"Caja de registro",ancho:.6,fondo:.6,alto:.8,base:"rect",formas:[
    {t:"elipse",cx:0,cy:0,rx:.34,ry:.34},{t:"texto",x:0,y:0,s:"CR",tam:.24}]},
  {id:"h-trampa",nombre:"Trampa de grasa",ancho:.7,fondo:.45,alto:.6,base:"rect",formas:[
    {t:"linea",x1:-.17,y1:-.5,x2:-.17,y2:.12},{t:"linea",x1:.17,y1:-.5,x2:.17,y2:.12},{t:"texto",x:0,y:.3,s:"TG",tam:.3}]},
  {id:"h-fosa",nombre:"Fosa séptica",ancho:2.2,fondo:1.1,alto:1.8,base:"rect",formas:[
    {t:"linea",x1:.15,y1:-.5,x2:.15,y2:.5},{t:"elipse",cx:-.3,cy:0,rx:.05,ry:.1},{t:"elipse",cx:.4,cy:0,rx:.05,ry:.1},
    {t:"texto",x:-.1,y:.28,s:"FOSA",tam:.2}]},
  {id:"h-pozo",nombre:"Pozo de absorción",ancho:1.6,fondo:1.6,alto:5,base:"none",formas:[
    {t:"elipse",cx:0,cy:0,rx:.5,ry:.5,d:1},{t:"elipse",cx:0,cy:0,rx:.3,ry:.3,d:1},{t:"texto",x:0,y:0,s:"PA",tam:.2}]},
  {id:"h-subida-fria",nombre:"Subida de agua fría",ancho:.14,fondo:.14,alto:3,base:"oval",formas:[{t:"texto",x:0,y:0,s:"AF",tam:.42}]},
  {id:"h-subida-caliente",nombre:"Subida de agua caliente",ancho:.14,fondo:.14,alto:3,base:"oval",formas:[{t:"texto",x:0,y:0,s:"AC",tam:.42}]},
  {id:"h-bajante-pluvial",nombre:"Bajante pluvial",ancho:.1,fondo:.1,alto:3,base:"oval",formas:[
    {t:"elipse",cx:0,cy:0,rx:.22,ry:.22}]},
  {id:"h-bajante-negras",nombre:"Bajante de aguas negras",ancho:.1,fondo:.1,alto:3,base:"oval",formas:[
    {t:"elipse",cx:0,cy:0,rx:.28,ry:.28,f:1}]},
  {id:"h-ventilacion",nombre:"Ventilación",ancho:.08,fondo:.08,alto:3,base:"oval",formas:[
    {t:"linea",x1:-.3,y1:0,x2:.3,y2:0},{t:"linea",x1:0,y1:-.3,x2:0,y2:.3}]},
  {id:"h-coladera",nombre:"Coladera",ancho:.15,fondo:.15,alto:.1,base:"rect",formas:[
    {t:"elipse",cx:0,cy:0,rx:.32,ry:.32},{t:"linea",x1:-.5,y1:-.5,x2:.5,y2:.5},{t:"linea",x1:.5,y1:-.5,x2:-.5,y2:.5}]},
  {id:"h-valvula",nombre:"Válvula de paso",ancho:.2,fondo:.12,alto:.2,base:"none",formas:[
    {t:"poli",p:[[-.5,-.5],[.5,.5],[.5,-.5],[-.5,.5]],c:1}]},
  {id:"h-llave",nombre:"Llave de chorro",ancho:.12,fondo:.12,alto:.4,base:"oval",formas:[
    {t:"linea",x1:-.3,y1:0,x2:.3,y2:0},{t:"linea",x1:0,y1:0,x2:0,y2:.5}]},
  {id:"h-medidor",nombre:"Medidor de agua",ancho:.3,fondo:.2,alto:.2,base:"rect",formas:[
    {t:"texto",x:0,y:0,s:"M",tam:.75}]},
  {id:"h-bomba",nombre:"Bomba de agua",ancho:.4,fondo:.4,alto:.4,base:"oval",formas:[
    {t:"poli",p:[[-.2,-.28],[.3,0],[-.2,.28]],c:1}]},
  {id:"h-calentador",nombre:"Calentador de agua",ancho:.5,fondo:.5,alto:.6,base:"oval",formas:[
    {t:"texto",x:0,y:0,s:"CA",tam:.4}]},
  {id:"h-suavizador",nombre:"Suavizador de agua (resina y sal)",ancho:.9,fondo:.45,alto:1.4,base:"none",formas:[
    {t:"elipse",cx:-.25,cy:0,rx:.17,ry:.34},{t:"elipse",cx:-.25,cy:0,rx:.06,ry:.12},{t:"rect",x1:.02,y1:-.46,x2:.48,y2:.46},
    {t:"texto",x:.25,y:0,s:"SAL",tam:.26},{t:"linea",x1:-.08,y1:0,x2:.02,y2:0}]},
  {id:"h-achique",nombre:"Pozo de achique con bomba",ancho:.6,fondo:.6,alto:.1,base:"rect",formas:[
    {t:"elipse",cx:0,cy:0,rx:.38,ry:.38,d:1},{t:"poli",p:[[-.12,-.17],[.18,0],[-.12,.17]],c:1},{t:"texto",x:0,y:.36,s:"ACHIQUE",tam:.17}]}
];
/* se registran al abrir; los de la biblioteca (si el usuario los editó con el mismo id) mandan después */
function hidroInit(){
  var ids=[],i,gi=-1,g=["Agua y drenaje",ids];
  HID.forEach(function(raw){
    raw.categoria="Agua y drenaje";
    var d=simClean(raw);if(!d)return;
    d.mod=1;simReg(d);SIM_BI[d.id]=1;ids.push(d.id);
  });
  for(i=0;i<OB_G.length;i++)if(OB_G[i][0]==="Mis símbolos")gi=i;
  if(gi>=0)OB_G.splice(gi,0,g);else OB_G.push(g);
}
hidroInit();
