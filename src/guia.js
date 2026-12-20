/* ================= GUÍA DE ESTÁNDARES DE MUEBLES =================
   Referencias comunes del oficio para hacer un despiece: cómo se lee, láminas y cortes, espesores, medidas típicas, reglas de armado,
   cantos y cómo mandarlo a cortar. Las plantillas de muebles y el texto para la IA siguen estas mismas reglas.
   Basada en guías de fabricantes de tableros y herrajes (Arauco, Salice, Hettich, Nobilia) y en el sistema 32. No es una norma oficial. */
var DZ_GUIA=[
  {t:"Cómo se lee un despiece",open:1,l:[
    ["Cada fila","cantidad, largo × ancho, nombre de la pieza y cantos. El material y el espesor van en el encabezado: cada grupo es una lámina distinta, que se compra y se corta aparte."],
    ["Largo y ancho","siempre en ese orden. El largo es el lado que va con la veta del tablero; el ancho, el otro. El espesor va aparte."],
    ["Cantos","L = los lados del largo y A = los lados del ancho (0, 1 o 2 de cada uno). «1L» es solo el canto del frente de un lateral; «2L+2A» son los cuatro cantos de una puerta."],
    ["Girar","«se puede girar» = la pieza se puede poner a 90° para aprovechar mejor la lámina (colores lisos). «No se gira» = el tablero tiene veta o dibujo: el largo siempre va a lo largo de la lámina."],
    ["Medidas","son las terminadas. Se ven en milímetros, centímetros o pulgadas con el botón de unidad; las fórmulas siempre trabajan en milímetros."]
  ]},
  {t:"Láminas, refilado y sierra",l:[
    ["Lámina","la de siempre mide 2440 × 1220 mm (8 × 4 pies). Hay de 2400 × 1220 y de otras medidas según el proveedor: escribe la real en Materiales."],
    ["Refilado","los bordes de fábrica vienen golpeados y se recortan, unos 5 mm por lado (10 mm en total). Una lámina de 2440 × 1220 rinde 2430 × 1210; una de 2400 × 1220 rinde 2390 × 1210. Se cambia en «Refilado», arriba de la lista."],
    ["Sierra","cada corte se come unos 3 mm (sierra de mesa o escuadradora: 3 a 4 mm; sierra de riel: unos 2). Se cambia en «Sierra»."],
    ["Aprovechamiento","80 a 90 % es normal. Si sale mucho menos, ajusta alguna medida o junta varios muebles: en «Despiece del plano», «Todo junto» suma las piezas iguales."],
    ["Cuántas láminas","la app da una cantidad estimada; el aserrador la afina con su optimizador. Compra con un poco de sobra."],
    ["Piezas angostas","las de menos de unos 50 mm son difíciles de cortar y de pegarles canto (algunos optimizadores ni las aceptan). Pídelas aparte o sácalas de un sobrante."]
  ]},
  {t:"Espesores y materiales",l:[
    ["Cuerpo","laterales, base, tapa y repisas: 15 o 18 mm (3/4 de pulgada). Los fabricantes de tableros usan 15 mm para el cuerpo y 18 para las puertas; muchos talleres usan 18 en todo."],
    ["Trasera","3 mm (MDF o hardboard), clavada o pegada por detrás; 6 mm si el mueble es grande o la quieres más firme."],
    ["Puertas y frentes","18 mm, con canto en los cuatro lados."],
    ["Tapas y encimeras","25 a 38 mm (tablero doble o postformado)."],
    ["Cajones","caja de 15 mm (o 12) y fondo de 3 a 6 mm."],
    ["Zócalo y patas","100 mm es lo normal (de 70 a 150), unos 50 a 70 mm hacia adentro del frente. En la app es un parámetro."]
  ]},
  {t:"Medidas típicas",l:[
    ["Mueble bajo de cocina","860 mm de alto contando el zócalo de 100 (el cuerpo mide 760), más 30 a 40 de cubierta: unos 89 a 90 cm en total. Fondo de 560 a 600 mm. Anchos de 15 y 20 (extraíbles), 30, 40, 45, 50, 60, 80 o 90 cm."],
    ["Mueble aéreo","fondo de 300 a 350 mm y alto de 700 mm (hasta 900). La parte de abajo queda a unos 140 a 150 cm del piso, o sea 55 a 65 cm sobre la cubierta."],
    ["Despensero o torre","alto de 2000 a 2200 mm y el mismo fondo del bajo."],
    ["Huecos para aparatos","horno de empotrar: 560 mm de ancho × 590 a 600 de alto × 550 de fondo, con aire atrás; microondas empotrado: unos 380 de alto; refrigerador: el alto del aparato más 50 mm de aire arriba (el hueco de la torre es de 1800). Pide siempre la hoja de medidas del aparato."],
    ["Closet o ropero","fondo de 550 a 600 mm. Puertas batientes de hasta unos 500 mm de ancho cada una (más anchas se pandean). Barra de colgar a unos 1.7 a 1.8 m del piso para ropa larga; con dos barras, la de arriba a 1.8 m y la de abajo a 0.9 o 1 m."],
    ["Repisas y entrepaños","separación de 300 a 350 mm para ropa doblada o libros. Claro máximo sin apoyo: unos 800 mm en 18 mm y 600 en 15 (con libros, menos); si pasa, pon una división o un travesaño."],
    ["Mueble de baño","alto de 800 a 850 mm hasta el lavamanos y fondo de 450 a 550 mm."],
    ["Escritorio y mesas","altura de la tapa de 720 a 760 mm. Escritorio de 600 a 800 de fondo; comedor de 800 a 900."],
    ["Librero","fondo de 250 a 350 mm."],
    ["Medidas repetidas","repetir las medidas de los módulos abarata: menos cortes distintos y más fácil de instalar."]
  ]},
  {t:"Reglas de armado",l:[
    ["Laterales","largo = alto − zócalo; ancho = fondo − espesor de la trasera (la trasera va por detrás). El canto va en el borde del frente."],
    ["Base y tapa","ancho del mueble − 2 × espesor: van entre los laterales."],
    ["Repisas","ancho interior − 2 mm de holgura, y unos 20 mm menos de fondo que los laterales para que no choquen con la puerta."],
    ["Puertas sobrepuestas","cada puerta mide (ancho − (n + 1) × 3 mm) / n de ancho, y alto − zócalo − 3 mm de alto. Holgura entre puertas y alrededor: 2 a 3 mm."],
    ["Bisagras de 35 mm","según el alto de la puerta: hasta 900 mm, 2; hasta 1600, 3; hasta 2000, 4; hasta 2400, 5. Con 3 o más, repartidas parejo. Más si la puerta es muy pesada."],
    ["Sistema 32","fila de agujeros de 5 mm cada 32 mm, a 37 mm del frente y 37 mm de atrás, para soportes de repisa y placas de bisagra. Si el taller lo usa, se lo pides así."],
    ["Uniones de tablero","confirmat: tornillo de 7 × 50 por la cara de un tablero hasta el canto del otro. Minifix: perno en la cara de un tablero y, en el otro, hueco de Ø8 × 34 en el canto y tambor de Ø15 × 12 a 34 mm del canto (con tableros de 18); a 50 mm de las puntas y como máximo cada 25 cm, con un tarugo de Ø8 × 30 entre cada dos. Las medidas cambian un poco según la marca: revisa la ficha de tu herraje. En la lista de cortes, el selector «Unión» elige una u otra."],
    ["Cajones con corredera de bolas","la caja mide 25.4 mm (media pulgada por lado) menos de ancho que el hueco, y su largo es el de la corredera (de 250 a 600 mm, de 50 en 50; en pulgadas, de 10 a 24, de 2 en 2). La app lo redondea hacia abajo dejando unos 40 mm de aire: en un mueble de 580 de fondo sale de 500. Está en el parámetro «Largo de la corredera»; revisa la ficha de la tuya."],
    ["Veta","las puertas llevan la veta parada (a lo alto) y los frentes de cajón acostada (a lo ancho); por eso en una puerta el largo es el alto."],
    ["Frente de cajón","ancho del mueble − 2 × holgura; alto = (alto − (cajones + 1) × holgura) / cajones."],
    ["Patas y soportes","4 patas niveladoras hasta 90 cm de ancho y 6 si pasa; 4 soportes por repisa."]
  ]},
  {t:"Cantos (tapacanto)",l:[
    ["Grosor","0.4 a 0.45 mm (delgado) para lo que casi no se toca; 1 a 2 mm (PVC o ABS) para los bordes que se golpean: puertas, frentes de cajón y tapas."],
    ["Qué lleva canto","todo borde que se ve: el frente de laterales, base, tapa y repisas, y los cuatro lados de puertas, frentes de cajón y tapas de mesa. Lo que queda contra la pared, el piso o la trasera casi nunca."],
    ["Descuento","con canto de 0.4 mm no se descuenta nada. Con 1 a 2 mm, muchos talleres cortan la pieza un poco más chica (resta el grosor del canto en cada lado que lo lleva) para que ya con canto mida lo del plano. Pregúntale a tu aserrador cómo lo trabaja."],
    ["Cuánto comprar","la app suma los metros de canto de cada material; agrégale 10 % por desperdicio."],
    ["Color","del mismo tono del tablero, salvo que lo quieras de contraste a propósito."]
  ]},
  {t:"Para mandar a cortar",l:[
    ["Qué mandar","la lista por material (Copiar texto, WhatsApp o CSV) con el color o la marca del tablero, el espesor y la medida de la lámina."],
    ["Antes de enviar","revisa si el largo de cada pieza va con la veta, si las medidas son terminadas o ya con el descuento de canto, y qué canto lleva cada lado."],
    ["Pide","que rotulen cada pieza con su nombre (o la numeren) y que te entreguen los sobrantes."],
    ["Varios muebles","en «Despiece del plano», «Todo junto» suma las piezas iguales y ahorra láminas."],
    ["Si algo no cuadra","manda el optimizador de tu aserrador; esta lista es el punto de partida."]
  ]}
];
/* la guía en una hoja que sube sobre la pantalla */
function dzGuiaSheet(){
  var nodes=[h("p",{text:"Referencias comunes del oficio, no una norma oficial: ajústalas a tu proveedor, tu herraje y tu gusto. En las plantillas cada una es un parámetro que puedes cambiar."})];
  DZ_GUIA.forEach(function(s){
    var d=h("details",{class:"sdsec"}),sm=h("summary",{text:s.t}),ul=h("ul",{class:"help"});
    if(s.open)d.setAttribute("open","");
    d.appendChild(sm);
    s.l.forEach(function(x){ul.appendChild(h("li",{},[h("b",{text:x[0]+": "}),x[1]]))});
    d.appendChild(ul);nodes.push(d);
  });
  return sdSheet("Guía de estándares de muebles",nodes);
}
/* el botón que la abre */
function dzGuiaBtn(cls){return mkBtn("Guía de estándares",cls||"mini",dzGuiaSheet,"Guía de estándares de muebles: medidas típicas, cantos, láminas y reglas de armado")}
