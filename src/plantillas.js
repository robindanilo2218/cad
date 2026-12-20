/* ================= PLANTILLAS DE MUEBLES Y TEXTO PARA LA IA =================
   Muebles de partida, con su dibujo visto desde arriba y su despiece en fórmulas (se ajustan al ancho, fondo y alto que les pongas).
   Se crean en la biblioteca con su propio id y ahí se cambian como cualquier otro símbolo. */
var SIM_M18={k:"mel",n:"Melamina",h:[2440,1220]},SIM_M6={k:"mdf",n:"MDF del fondo",h:[2440,1220]};
function simShR(x1,y1,x2,y2,o){var r={t:"rect",x1:x1,y1:y1,x2:x2,y2:y2},k;if(o)for(k in o)r[k]=o[k];return r}
function simShL(x1,y1,x2,y2,d){return{t:"linea",x1:x1,y1:y1,x2:x2,y2:y2,d:d?1:0}}
function simDzP(k,n,t,v){return{k:k,n:n,t:t,v:v}}
function simDzZ(n,q,l,a,e,m,cl,ca,nt,x){var o={n:n,q:q,l:l,a:a,e:e,m:m,cl:cl,ca:ca},k;if(nt)o.nt=nt;if(x)for(k in x)o[k]=x[k];return o}
/* bisagras por puerta según su alto (hp): hasta 90 cm 2, 160 cm 3, 200 cm 4, 240 cm 5 (tabla común de los fabricantes) */
function simBisF(v){return"si("+v+"<=900,2,si("+v+"<=1600,3,si("+v+"<=2000,4,5)))"}
var SIM_BIS=simBisF("hp"),SIM_PUERTA={ct:"g",bs:SIM_BIS};
function simDzH(n,q,u,nt){var o={n:n,q:q,u:u||"pza"};if(nt)o.nt=nt;return o}
var SIM_TPL=[
  {id:"gabinete_bajo",n:"Gabinete bajo",ancho:.6,fondo:.58,alto:.86,
    formas:function(){return[simShL(-.5,.3,.5,.3),simShL(0,.3,0,.5)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("np","Puertas","n","si(an>650,2,1)"),simDzP("nr","Repisas","n","1"),simDzP("h","Holgura de las puertas","l","3"),
        simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Travesaño del frente","1","an-2*e","80","e","mel",1,0),
        simDzZ("Travesaño de atrás","1","an-2*e","80","e","mel",0,0),
        simDzZ("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Soportes de repisa","nr*4"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"gabinete_aereo",n:"Gabinete aéreo",ancho:.6,fondo:.33,alto:.7,base:"none",
    formas:function(){return[simShR(-.5,-.5,.5,.5,{d:1}),simShL(-.5,.3,.5,.3,1),simShL(0,.3,0,.5,1)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),
        simDzP("np","Puertas","n","si(an>650,2,1)"),simDzP("nr","Repisas","n","1"),simDzP("h","Holgura de las puertas","l","3"),
        simDzP("hp","Alto de la puerta","l","al-h")],
      piezas:[
        simDzZ("Lateral","2","al","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0),
        simDzZ("Riel para colgar","1","an-2*e","100","e","mel",0,0),
        simDzZ("Fondo","1","al","an","ef","mdf",0,0),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Soportes de repisa","nr*4"),simDzH("Herrajes para colgar","2")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"gabinete_alto",n:"Gabinete alto (despensero)",ancho:.6,fondo:.58,alto:2.1,
    formas:function(){return[simShL(-.5,-.5,.5,.5),simShL(.5,-.5,-.5,.5),simShL(-.5,.3,.5,.3)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("np","Puertas","n","2"),simDzP("nr","Repisas","n","4"),simDzP("h","Holgura de las puertas","l","3"),
        simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Soportes de repisa","nr*4"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"gabinete_fregadero",n:"Gabinete para fregadero",ancho:.8,fondo:.58,alto:.86,
    formas:function(){return[simShL(-.5,.3,.5,.3),simShL(0,.3,0,.5)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("np","Puertas","n","si(an>650,2,1)"),simDzP("h","Holgura de las puertas","l","3"),simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Travesaño del frente","1","an-2*e","80","e","mel",1,0),
        simDzZ("Travesaño de atrás","1","an-2*e","80","e","mel",0,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0,"Recortar para los tubos"),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"gabinete_cajones",n:"Gabinete de cajones",ancho:.6,fondo:.58,alto:.86,
    formas:function(){return[simShL(-.5,.3,.5,.3),simShL(-.5,.4,.5,.4)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("nc","Cajones","n","3"),simDzP("h","Holgura entre frentes","l","3"),simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("hc","Alto de la caja del cajón","l","150"),simDzP("cr","Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Travesaño del frente","1","an-2*e","80","e","mel",1,0),
        simDzZ("Travesaño de atrás","1","an-2*e","80","e","mel",0,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Frente de cajón","nc","an-2*h","(al-z-(nc+1)*h)/nc","e","mel",2,2,"",{ct:"g"}),
        simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0),
        simDzZ("Frente y trasera de caja","nc*2","an-2*e-26-2*ec","hc","ec","caja",0,0),
        simDzZ("Fondo de cajón","nc","cr","an-2*e-26","ef","mdf",0,0)],
      herrajes:[simDzH("Correderas (par)","nc","par"),simDzH("Jaladeras","nc"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)")],
      materiales:[SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}},
  {id:"torre_horno",n:"Torre para horno y microondas",ancho:.6,fondo:.58,alto:2.1,
    formas:function(){return[simShL(-.5,-.5,.5,.5),simShL(.5,-.5,-.5,.5),simShL(-.5,.35,.5,.35)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("hb","Alto del hueco de abajo","l","450"),simDzP("hm","Alto del hueco del horno","l","600"),simDzP("hw","Alto del hueco del microondas","l","380"),
        simDzP("h","Holgura de las puertas","l","3"),simDzP("hs","Alto del hueco de arriba","l","al-z-5*e-hb-hm-hw"),
        simDzP("hpi","Alto de la puerta de abajo","l","hb+e-h"),simDzP("hps","Alto de la puerta de arriba","l","hs+e-h"),
        simDzP("bi","Bisagras puerta de abajo","n",simBisF("hpi")),simDzP("bj","Bisagras puerta de arriba","n",simBisF("hps"))],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Divisor fijo","3","an-2*e","fo-ef","e","mel",1,0,"Bajo el horno, entre horno y microondas, y sobre el microondas"),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0,"Los huecos de horno y microondas llevan ventilación"),
        simDzZ("Puerta de abajo","1","hpi","an-2*h","e","mel",2,2,"",{ct:"g",bs:"bi"}),
        simDzZ("Puerta de arriba","1","hps","an-2*h","e","mel",2,2,"",{ct:"g",bs:"bj"})],
      herrajes:[simDzH("Bisagras","bi+bj"),simDzH("Jaladeras","2"),simDzH("Patas niveladoras","4")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"ropero",n:"Ropero",ancho:1.2,fondo:.55,alto:2.2,
    formas:function(){return[simShL(-.5,-.5,.5,.5),simShL(.5,-.5,-.5,.5),simShL(-.5,.35,.5,.35)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("np","Puertas","n","si(an>800,3,2)"),simDzP("nr","Repisas","n","3"),simDzP("h","Holgura de las puertas","l","3"),
        simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Divisor","si(an>1000,1,0)","al-z-2*e","fo-ef","e","mel",1,0),
        simDzZ("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Barra para colgar ropa","1","pza","Cortarla al ancho interior"),simDzH("Soportes de la barra","2"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"cajonera",n:"Cajonera",ancho:.5,fondo:.45,alto:.8,
    formas:function(){return[simShL(-.5,.3,.5,.3)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","80"),simDzP("nc","Cajones","n","3"),
        simDzP("h","Holgura entre frentes","l","3"),simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("hc","Alto de la caja del cajón","l","120"),simDzP("cr","Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an","fo-ef","e","mel",1,2),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Frente de cajón","nc","an-2*h","(al-z-(nc+1)*h)/nc","e","mel",2,2,"",{ct:"g"}),
        simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0),
        simDzZ("Frente y trasera de caja","nc*2","an-2*e-26-2*ec","hc","ec","caja",0,0),
        simDzZ("Fondo de cajón","nc","cr","an-2*e-26","ef","mdf",0,0)],
      herrajes:[simDzH("Correderas (par)","nc","par"),simDzH("Jaladeras","nc"),simDzH("Patas niveladoras","si(z>0,4,0)")],
      materiales:[SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}},
  {id:"librero",n:"Librero",ancho:.8,fondo:.3,alto:1.8,
    formas:function(){return[simShL(-.5,-.3,.5,-.3)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","80"),simDzP("ne","Entrepaños","n","4")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Tapa y base","2","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Entrepaño","ne","an-2*e-2","fo-ef-10","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0)],
      herrajes:[simDzH("Soportes de entrepaño","ne*4"),simDzH("Patas niveladoras","si(z>0,4,0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"mesa",n:"Mesa",ancho:1.2,fondo:.8,alto:.75,
    formas:function(){return[simShR(-.46,-.44,-.4,-.36,{f:1}),simShR(.4,-.44,.46,-.36,{f:1}),simShR(-.46,.36,-.4,.44,{f:1}),simShR(.4,.36,.46,.44,{f:1})]},
    dz:function(){return{
      param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("ep","Grueso de las patas","l","60"),simDzP("er","Espesor de los travesaños","l","20")],
      piezas:[
        simDzZ("Tapa","1","an","fo","et","tab",2,2,"",{ct:"g"}),
        simDzZ("Pata","4","al-et","ep","ep","mad",0,0),
        simDzZ("Travesaño largo","2","an-2*ep-100","80","er","mad",0,0),
        simDzZ("Travesaño corto","2","fo-2*ep-100","80","er","mad",0,0)],
      herrajes:[simDzH("Escuadras o tornillos de unión","8")],
      materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},{k:"mad",n:"Madera"}]}}},
  {id:"mesa_noche",n:"Mesa de noche",ancho:.45,fondo:.4,alto:.5,
    formas:function(){return[simShL(-.5,.3,.5,.3)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","80"),
        simDzP("nc","Cajones","n","1"),simDzP("hf","Alto del frente del cajón","l","130"),simDzP("h","Holgura entre frentes","l","3"),
        simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("hc","Alto de la caja del cajón","l","100"),simDzP("cr","Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an","fo","e","mel",2,2),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0),
        simDzZ("Frente de cajón","nc","an-2*e-2*h","hf","e","mel",2,2,"",{ct:"g"}),
        simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0),
        simDzZ("Frente y trasera de caja","nc*2","an-2*e-26-2*ec","hc","ec","caja",0,0),
        simDzZ("Fondo de cajón","nc","cr","an-2*e-26","ef","mdf",0,0)],
      herrajes:[simDzH("Correderas (par)","nc","par"),simDzH("Jaladeras","nc"),simDzH("Patas niveladoras","si(z>0,4,0)")],
      materiales:[SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}},
  {id:"escritorio",n:"Escritorio",ancho:1.2,fondo:.6,alto:.75,
    formas:function(){return[simShL(-.5,.4,.5,.4)]},
    dz:function(){return{
      param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("e","Espesor de los laterales","l","18"),simDzP("rt","Retiro de los laterales","l","40"),
        simDzP("hf","Alto del faldón trasero","l","250")],
      piezas:[
        simDzZ("Tapa","1","an","fo","et","tab",2,2,"",{ct:"g"}),
        simDzZ("Lateral","2","al-et","fo-rt-20","e","mel",1,0),
        simDzZ("Faldón trasero","1","an-2*e","hf","e","mel",0,0)],
      herrajes:[simDzH("Escuadras o tornillos de unión","8"),simDzH("Pasacables","1"),simDzH("Patas niveladoras","4")],
      materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},SIM_M18]}}},
  {id:"mueble_tv",n:"Mueble de TV",ancho:1.6,fondo:.4,alto:.5,
    formas:function(){return[simShL(-.5,.3,.5,.3),simShL(-.17,.3,-.17,.5),simShL(.17,.3,.17,.5)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("nd","Divisores verticales","n","2"),simDzP("np","Puertas","n","0"),simDzP("h","Holgura de las puertas","l","3"),simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Tapa","1","an","fo","e","mel",2,2),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Divisor vertical","nd","al-z-2*e","fo-ef","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0,"Dejar abierto o recortar para los cables"),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)"),simDzH("Pasacables","1")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"mueble_bano",n:"Mueble de baño (lavamanos)",ancho:.6,fondo:.46,alto:.8,
    formas:function(){return[simShL(-.5,.3,.5,.3),simShL(0,.3,0,.5)]},
    dz:function(){return{
      param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Altura del zócalo","l","100"),
        simDzP("np","Puertas","n","si(an>650,2,1)"),simDzP("nr","Repisas","n","1"),simDzP("h","Holgura de las puertas","l","3"),simDzP("hp","Alto de la puerta","l","al-z-h")],
      piezas:[
        simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0),
        simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0),
        simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0),
        simDzZ("Travesaño del frente","1","an-2*e","80","e","mel",1,0),
        simDzZ("Travesaño de atrás","1","an-2*e","80","e","mel",0,0),
        simDzZ("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0),
        simDzZ("Fondo","1","al-z","an","ef","mdf",0,0,"Recortar para los tubos y el desagüe"),
        simDzZ("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"",SIM_PUERTA)],
      herrajes:[simDzH("Bisagras","np*"+SIM_BIS),simDzH("Jaladeras","np"),simDzH("Soportes de repisa","nr*4"),simDzH("Patas niveladoras","si(z>0,4,0)")],
      materiales:[SIM_M18,SIM_M6]}}},
  {id:"tablero",n:"Tablero o repisa",ancho:.8,fondo:.3,alto:.018,
    formas:function(){return[]},
    dz:function(){return{
      param:[],
      piezas:[simDzZ("Tablero","1","an","fo","al","mel",1,0)],
      herrajes:[],
      materiales:[SIM_M18]}}}
];
/* un símbolo nuevo a partir de una plantilla (ya limpio, sin guardar) */
function simTemplate(id){
  var t=null,i,d;
  for(i=0;i<SIM_TPL.length;i++)if(SIM_TPL[i].id===id)t=SIM_TPL[i];
  if(!t)return null;
  var f=t.formas();
  d={id:simNewId(),nombre:t.n,categoria:"Muebles",ancho:t.ancho,fondo:t.fondo,alto:t.alto,base:t.base||(f&&f.nt?"none":"rect"),formas:f,despiece:t.dz()};   // una L no lleva el rectángulo de contorno
  return simClean(d);
}

/* el escritorio en L que se guardó antes de arreglar el panel del extremo corto (iba de lado y no cerraba la punta) toma el despiece de ahora, y su dibujo de L */
function simTplFix(d){
  var old;
  if(d&&d.id==="m-escritorio_l"&&d.despiece&&d.despiece.piezas){
    old=d.despiece.piezas.filter(function(p){return p.n==="Panel del extremo corto"&&p.o==="zyx"&&p.x==="an-pr+20"})[0];
    if(old){
      var t=null,i;
      for(i=0;i<SIM_TPL.length;i++)if(SIM_TPL[i].id==="escritorio_l")t=SIM_TPL[i];
      var z=t?dzClean(t.dz()):null,f=t?t.formas():null;
      if(z&&f){d.despiece=z;d.base=f.nt?"none":"rect";d.formas=[];f.forEach(function(g){var q=simCleanForma(g);if(q)d.formas.push(q)})}
    }
  }
  return d;
}
/* un mueble de plantilla puesto directo desde «Más»: su símbolo se guarda una sola vez (id fijo m-<plantilla>) y se reutiliza */
function simTplId(id){return"m-"+String(id).replace(/[^A-Za-z0-9_-]/g,"").slice(0,30)}
function simTplEnsure(id){
  var sid=simTplId(id),d;
  if(UD[sid])return sid;
  d=simTemplate(id);if(!d)return null;
  d.id=sid;d=simClean(d);if(!d)return null;
  simPut(d,true);
  return sid;
}

/* ---------- una fila de módulos de una vez (cocina, closet…) ---------- */
var FILA_T=[["gabinete_bajo","Gabinetes bajos"],["gabinete_fregadero","Gabinetes para fregadero"],["gabinete_cajones","Gabinetes de cajones"],["gabinete_aereo","Gabinetes aéreos"],["gabinete_alto","Despenseros (altos)"],["torre_horno","Torres para horno"],["cajonera","Cajoneras"],["ropero","Roperos"],["bajo_cajon_puertas","Bajos con cajón y puertas"],["bajo_menaje","Muebles de menaje"],["bajo_cubiertos","Cubierteros"],["bajo_horno","Bajos para horno"],["aereo_abatible","Aéreos abatibles"],["aereo_campana","Aéreos sobre la campana"],["aereo_refrigerador","Aéreos sobre el refrigerador"],["alacena_ingredientes","Alacenas de ingredientes"],["despensa_ingredientes","Despensas de ingredientes"]];
/* «60 60 90 45», «60,60,90» o «3x60 90» → anchos en cm (de 10 a 300; hasta 24 módulos); null si algo no se entiende */
function filaParse(txt){
  var out=[],parts=String(txt==null?"":txt).replace(/[,;+]/g," ").split(/\s+/),i,m,n,w,k;
  for(i=0;i<parts.length;i++){
    if(!parts[i])continue;
    m=/^(\d{1,2})[x×](\d+(?:\.\d+)?)$/i.exec(parts[i]);
    if(m){n=parseInt(m[1],10);w=parseFloat(m[2])}else{n=1;w=/^\d+(?:\.\d+)?$/.test(parts[i])?parseFloat(parts[i]):NaN}
    if(!isFinite(w)||w<10||w>300||n<1)return null;
    for(k=0;k<n;k++){if(out.length>=24)return null;out.push(w)}
  }
  return out.length?out:null;
}
/* pone los módulos pegados, de izquierda a derecha, centrados donde estás viendo; devuelve las piezas puestas */
function filaPut(tipo,anchos){
  var sid=simTplEnsure(tipo),d=sid?UD[sid]:null,tot=0,x,y,out=[];
  if(!d||!anchos||!anchos.length)return out;
  anchos.forEach(function(cm){tot+=cm/100*S.ppm});
  var hh=r1(d.fondo*S.ppm);
  x=clamp(snapTo(view.cx-tot/2,5),0,Math.max(0,PW-tot));y=clamp(snapTo(view.cy,5),hh/2,Math.max(hh/2,PH-hh/2));
  if(!S.objs)S.objs=[];
  anchos.forEach(function(cm){
    var w=r1(cm/100*S.ppm),o={id:newId("o"),t:sid,x:r1(x+w/2),y:r1(y),w:w,h:hh};
    S.objs.push(o);out.push(o);x+=w;
  });
  simPlan(sid);
  return out;
}
function openFila(){
  var d=$("dlg");d.textContent="";
  function close(){d.hidden=true}
  var sl=h("select",{"aria-label":"Tipo de mueble"});
  FILA_T.forEach(function(t){sl.appendChild(h("option",{value:t[0],text:t[1]}))});
  var inp=h("input",{type:"text",inputmode:"text","aria-label":"Anchos en centímetros, separados por espacios",class:"wide"});inp.value="60 60 90 60";
  var msg=h("p",{class:"msg"});
  function go(){
    var a=filaParse(inp.value);
    if(!a){msg.textContent="Escribe los anchos en cm separados por espacios, por ejemplo: 60 60 90 45 (de 10 a 300 cm cada uno).";msg.className="msg bad";return}
    var put=filaPut(sl.value,a);
    if(!put.length){msg.textContent="No se pudo poner la fila.";msg.className="msg bad";return}
    commit();close();setTool("select");
    selectMulti(put.map(function(o){return{kind:"obj",id:o.id}}));
    toast(put.length+(put.length===1?" módulo puesto":" módulos puestos")+". Cada uno trae su despiece.","Deshacer",undo);
  }
  inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();go()}});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Fila de módulos"}),
    h("p",{text:"Pon varios muebles pegados, de una vez. Escribe los anchos en cm separados por espacios (60 60 90 45) o repetidos (3x60 90). Después puedes cambiar cada uno."}),
    h("div",{class:"sec",text:"Tipo"}),h("div",{class:"vrow"},[sl]),
    h("div",{class:"sec",text:"Anchos (cm)"}),h("div",{class:"vrow"},[inp]),
    h("p",{class:"fine",text:"Medidas de módulo comunes: 30, 40, 45, 50, 60, 80, 90 y 120 cm. Quedan centrados en lo que estás viendo."}),
    msg,
    h("div",{class:"acts"},[mkBtn("Poner en el plano","on",go),mkBtn("Cancelar","",close)])
  ]));
  d.hidden=false;
}

/* ---------- el texto que se le pega a la IA para que dibuje símbolos ---------- */
function simAiText(){
  var ej={formato:"simbolos-plano",version:1,coleccion:"Mis muebles",simbolos:[{
    id:"gabinete_esquinero",nombre:"Gabinete esquinero",categoria:"Cocina",ancho:.9,fondo:.9,alto:.86,base:"none",
    formas:[
      {t:"poli",p:[[-.5,-.5],[.5,-.5],[.5,-.1],[-.1,-.1],[-.1,.5],[-.5,.5]],c:1},
      {t:"linea",x1:.5,y1:-.1,x2:-.1,y2:.5,d:1},
      {t:"texto",x:-.2,y:-.3,s:"Esq",tam:.12}],
    despiece:{
      param:[{k:"e",n:"Espesor",t:"l",v:"18"},{k:"z",n:"Zócalo",t:"l",v:"100"}],
      piezas:[{n:"Lateral",q:"2",l:"al-z",a:"fo",e:"e",m:"mel",cl:1,ca:0},{n:"Base",q:"1",l:"an-2*e",a:"fo-e",e:"e",m:"mel",cl:1,ca:0}],
      herrajes:[{n:"Bisagras",q:"4",u:"pza"}],
      materiales:[{k:"mel",n:"Melamina",h:[2440,1220]}]}}]};
  return[
    "Quiero que me dibujes símbolos para mi editor de planos. Respóndeme SOLO con un JSON (dentro de un bloque de código), sin explicaciones.",
    "",
    "FORMATO (un archivo con una colección de símbolos; para uno solo vale {\"formato\":\"simbolo-plano\",\"version\":1,\"simbolo\":{…}}):",
    "- ancho = lado de izquierda a derecha, fondo = lado de arriba a abajo (el frente del mueble es abajo), alto = altura; todo en METROS.",
    "- id: letras minúsculas, números y _ (único). nombre y categoria (colección) en español.",
    "- base: \"rect\" (contorno rectangular, lo normal), \"oval\" o \"none\" (sin contorno: lo dibujan las formas).",
    "- formas: dibujo visto desde arriba. Las coordenadas van de -0.5 a 0.5 de la pieza: (0,0) es el centro, (-0.5,-0.5) la esquina de arriba a la izquierda, (0.5,0.5) la de abajo a la derecha. Tipos:",
    "  {\"t\":\"rect\",\"x1\":-.5,\"y1\":-.5,\"x2\":.5,\"y2\":.5,\"r\":0.1 (esquinas redondeadas, opcional),\"d\":1 (raya, opcional),\"f\":1 (relleno, opcional)}",
    "  {\"t\":\"elipse\",\"cx\":0,\"cy\":0,\"rx\":.3,\"ry\":.3,\"d\":1,\"f\":1}",
    "  {\"t\":\"linea\",\"x1\":-.5,\"y1\":0,\"x2\":.5,\"y2\":0,\"d\":1}",
    "  {\"t\":\"poli\",\"p\":[[x,y],[x,y],…],\"c\":1 (cerrada),\"d\":1,\"f\":1}",
    "  {\"t\":\"texto\",\"x\":0,\"y\":0,\"s\":\"A\",\"tam\":0.2 (tamaño: fracción del lado menor)}",
    "- despiece (solo para muebles; opcional): las piezas que se cortan, con FÓRMULAS en milímetros.",
    "  En las fórmulas: an = ancho, fo = fondo, al = alto del mueble (en mm) y la clave de cada parámetro. Operaciones + - * / y paréntesis; funciones min, max, round, floor, ceil, abs y si(condición, entonces, si no); comparaciones < > <= >= == !=. Decimales con punto. Los números sin unidad son mm; también vale 3/4\" , 2cm , 0.018m.",
    "  param: [{k: clave corta (letra minúscula + letras/números, máx 12), n: nombre, t: \"l\" (medida) o \"n\" (cantidad), v: valor o fórmula}]",
    "  piezas: [{n: nombre, q: cantidad (fórmula), l: largo, a: ancho, e: espesor, m: clave del material, cl: lados del largo con cubrecanto (0-2), ca: lados del ancho con cubrecanto (0-2), ct: \"g\" si el canto es grueso (puertas y frentes; sin él es delgado), bs: bisagras por pieza (fórmula, solo en puertas), nt: nota opcional}]",
    "  herrajes: [{n: nombre, q: cantidad (fórmula), u: unidad (pza, par…), nt}]",
    "  materiales: [{k: clave, n: nombre, h: [largo, ancho] de la lámina en mm (opcional; ej. [2440,1220]), v: 1 si tiene veta}]",
    "",
    "ESTÁNDAR QUE DEBE SEGUIR EL DESPIECE (para que todos mis muebles salgan iguales):",
    "- Parámetros de siempre: e = 18 (tablero del cuerpo), ef = 3 (trasera de MDF), z = 100 (zócalo, si lo lleva), h = 3 (holgura de puertas y frentes), np = número de puertas, hp = alto de la puerta.",
    "- Laterales: largo = al − z, ancho = fo − ef. Base y tapa: largo an − 2*e, ancho fo − ef (van entre los laterales). Repisas: an − 2*e − 2 por fo − ef − 20. Trasera: al (menos z) por an, de ef mm, material aparte.",
    "- Puertas sobrepuestas: ancho (an − (np+1)*h)/np y alto hp = al − z − h, con los cuatro cantos (cl:2, ca:2). Bisagras por puerta según su alto: hasta 900 mm = 2, hasta 1600 = 3, hasta 2000 = 4, hasta 2400 = 5 → np*si(hp<=900,2,si(hp<=1600,3,si(hp<=2000,4,5))). Cada puerta lleva ct:\"g\" (canto grueso) y bs:\"si(hp<=900,2,si(hp<=1600,3,si(hp<=2000,4,5)))\" (bisagras por puerta, para la columna «Abisagrado» del listado).",
    "- El LARGO de cada pieza va con la veta del tablero. Canto solo en los bordes que se ven: el frente de laterales, base y repisas (cl:1); puertas y frentes de cajón con los cuatro (cl:2, ca:2).",
    "- Cajones con corredera de bolas laterales: la caja mide 26 mm menos de ancho que el hueco y su largo es el de la corredera. Patas niveladoras: 4 (6 si el ancho pasa de 900).",
    "- Láminas de tablero con h:[2440,1220]. Una sola cosa por pieza: cada pieza distinta es una fila; las iguales van con q (cantidad).",
    "",
    "LUGAR DE CADA PIEZA (opcional; con él la página dibuja el mueble armado, sus seis vistas y los puntos de tornillería):",
    "- o: tres letras con los ejes por donde corren el largo, el ancho y el espesor de la pieza. x = ancho del mueble (izquierda a derecha), y = fondo (del frente hacia atrás), z = altura desde el piso. Ej.: lateral de pie \"zyx\"; base, tapa y repisa \"xyz\"; trasera \"zxy\"; puerta \"zxy\"; frente de cajón \"xzy\".",
    "- x, y, z: fórmulas (mm) del punto de la pieza más cercano a la esquina de adelante, a la izquierda y abajo. Dentro de ellas i = número de la copia (0, 1, 2…) y q = cuántas son. No hay resto (%): para alternar 0 y 1 usa i-2*floor(i/2).",
    "- fr: 1 en puertas y frentes de cajón (van por delante, y de -e a 0, y se pueden ver transparentes). Las puertas de una puerta de casa o un marco van dentro del módulo.",
    "- Las piezas deben caber dentro de an × fo × al, tocarse entre sí (así se ve atornillado) y no encimarse ni flotar. Los tornillos salen solos de donde se tocan.",
    "",
    "EJEMPLO:",
    JSON.stringify(ej,null,1),
    "",
    "LO QUE QUIERO DIBUJAR: "
  ].join("\n");
}
