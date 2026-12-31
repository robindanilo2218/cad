/* ---------- CAMA ALTA: la estructura del loft ----------
   Solo la cama: columnas y vigas de tubo, somier de tablas hundido entre las vigas, baranda y escalera inclinada al costado derecho.
   Lo de abajo son muebles sueltos (clóset, cajonera, escritorio…): se ponen con «¿Qué cabe aquí?» y en la ficha salen juntos.
   x = ancho (la escalera a la derecha), y = fondo, z = alto. lc = largo de la cama sin la escalera; ab = altura libre; zm = tope del colchón.
   El «Alto» del mueble manda: la altura libre sale de él (alto − colchón − viga − baranda), así con un cielo más bajo solo se baja el alto. */
simModulo({id:"cama_alta",n:"Cama alta (estructura loft)",cat:"Dormitorio",ancho:2.6,fondo:1.5,alto:2.03,
  dz:function(){
    var P=simDzP,H=simDzH;
    function Z(n,q,l,a,e,m,o,x,y,z,xt){
      var p={n:n,q:q,l:l,a:a,e:e,m:m,o:o,x:x,y:y,z:z},k;
      if(xt)for(k in xt)p[k]=xt[k];
      return p;
    }
    var L1={cl:1},par="(i-2*floor(i/2))",mit="floor(i/2)",
        piezas=[
      /* estructura */
      Z("Columna","4","al","50","50","t50","zxy",par+"*(lc-50)",mit+"*(fo-50)","0"),
      Z("Viga larga","2","lc-100","50","50","t50","xzy","50","i*(fo-50)","ab"),
      Z("Viga de cabecera","2","fo-100","50","50","t50","yzx","i*(lc-50)","50","ab"),
      Z("Viga central","1","lc-100","50","50","t50","xyz","50","fo/2-25","ab-19",{nt:"Sostiene las tablas al centro"}),
      Z("Ángulo de apoyo","2","lc-100","25","3","ang","xyz","50","si(i,fo-75,50)","ab+28",{nt:"Soldado por dentro de la viga, 19 mm bajo su borde"}),
      Z("Parante de baranda","4","al-ab-50","25","25","t25","zxy","50+(lc-100)*("+par+"+1)/3-12","si(i>=2,fo-43,18)","ab+50"),
      Z("Parante de baranda","1","al-ab-50","25","25","t25","zxy","18","fo/2-12","ab+50"),
      Z("Parante de baranda","1","al-ab-50","25","25","t25","zxy","lc-43","si(ea,fo-475,450)","ab+50"),
      Z("Barra de baranda larga","2*nb","lc-100","25","25","t25","xzy","50","si(i>=nb,fo-43,18)","zm+(i-nb*floor(i/nb)+1)*(al-zm)/nb-25"),
      Z("Barra de cabecera","nb","fo-100","25","25","t25","yzx","18","50","zm+(i+1)*(al-zm)/nb-25"),
      Z("Barra junto a la escalera","nb","fo-500","25","25","t25","yzx","lc-43","si(ea,50,450)","zm+(i+1)*(al-zm)/nb-25"),
      Z("Riostra diagonal de atrás","1","raiz(ab*ab+(lc-125)*(lc-125))","25","25","t25","zxy","50","fo-25","0",{sx:"lc-125",gl:"ab",nt:"Contra el vaivén"}),
      /* escalera */
      Z("Larguero de escalera","2","raiz((ab+50)*(ab+50)+(an-lc-50)*(an-lc-50))","50","25","t2550","zxy","an-50","ys+i*375","0",{sx:"lc+50-an",gl:"ab+50"}),
      Z("Peldaño","kp","350","89","38","pel","yxz","an-70+(lc+50-an)*(i+1)/(kp+1)","ys+25","(i+1)*(ab+50)/(kp+1)-38"),
      /* somier y faldones */
      Z("Tabla del somier","2*ns","fo/2-50","89","19","tab","yxz","50+(i-ns*floor(i/ns))*(lc-189)/(ns-1)","si(i>=ns,fo/2,50)","ab+31"),
      Z("Faldón largo","2","lc-100","100","e","mel","xzy","50","si(i,fo-e,0)","ab+50",L1),
      Z("Faldón de cabecera","2","fo-100","100","e","mel","yzx","si(i,lc-e,0)","50","ab+50",L1),
      /* solo para el dibujo */
      Z("Colchón","1","lc-100","fo-100","gm","colch","xyz","50","50","ab+50",{dib:1}),
      Z("Almohada","2","500","340","90","colch","yxz","80","fo/2-560+i*620","zm",{dib:1})
    ];
    return{
      param:[
        P("esc","Saliente de la escalera","l","500"),P("gm","Grueso del colchón","l","150"),P("ab","Altura libre debajo","l","al-gm-380"),
        P("ea","Escalera: 0 al frente, 1 atrás","n","0"),P("e","Grueso de la melamina","l","18"),
        P("lc","Largo de la cama","l","an-esc"),P("zm","Tope del colchón","l","ab+50+gm"),
        P("nb","Barras de la baranda","n","max(2,ceil((al-zm)/114))"),P("kp","Peldaños","n","max(3,round((ab+50)/230))-1"),
        P("ns","Tablas por lado","n","ceil((lc-45)/144)"),P("ys","Escalera desde el frente","l","si(ea,fo-450,50)")],
      piezas:piezas,
      herrajes:[
        H("Colchón a la medida de la cama","1"),
        H("Tornillo autoperforante 1½″ (tablas al ángulo)","4*ns"),
        H("Tornillo autoperforante 1¼″ (faldones al tubo)","24"),
        H("Cartela de refuerzo 100 × 100 × 4 (viga y columna)","8"),
        H("Placa base con 2 tacos (columna al piso)","4"),
        H("Anclaje a la pared (escuadra y taco)","4"),
        H("Tapón plástico 50 × 50","8"),H("Tapón plástico 25 × 25 y 25 × 50","6"),
        H("Apoyo de peldaño (pletina o ángulo)","kp*2"),H("Tornillo 5 × 50 para peldaños","kp*4"),
        H("Electrodo 6013 de 3/32″","3","lb"),
        H("Fondo anticorrosivo","1","gal"),H("Pintura negra mate","1","gal")],
      materiales:[
        {k:"t50",n:"Tubo cuadrado 50 × 50 × 2 mm",bar:6000,c:"#3b3f48"},
        {k:"t25",n:"Tubo cuadrado 25 × 25 mm",bar:6000,c:"#3b3f48"},
        {k:"t2550",n:"Tubo 25 × 50 × 2 mm",bar:6000,c:"#3b3f48"},
        {k:"ang",n:"Ángulo 25 × 25 × 3 mm",bar:6000,c:"#565b66"},
        {k:"mel",n:"Melamina color madera",h:[2440,1220],c:"#dbbd8d"},
        {k:"tab",n:"Pino 1 × 4 (19 × 89 mm)",bar:2440,c:"#e8d0a0"},
        {k:"pel",n:"Pino 2 × 4 cepillado (38 × 89 mm)",bar:2440,c:"#d7b47b"},
        {k:"colch",n:"Colchón",c:"#f2f4fb"}],
      bajo:{x0:"50",x1:"lc-50",y0:"0",y1:"fo-50",h:"ab"},
      avisos:[
        {si:"al-zm<130",t:"La baranda queda a {al-zm} sobre el colchón y debe tener al menos 13 cm: sube el alto total o usa un colchón más delgado."},
        {si:"techo-zm<900",t:"Con el cielo a {techo} quedan {techo-zm} sobre el colchón: no podrás sentarte derecho (se necesitan unos 90 cm). Baja el «Alto» de la cama."},
        {si:"techo-al<150",t:"La baranda queda a {techo-al} del cielo: muy justo para subir."},
        {si:"(al-zm-25*nb)/nb>89",t:"Entre barras de la baranda quedan {(al-zm-25*nb)/nb}: que no pasen de 9 cm."},
        {si:"1",t:"Ánclala a la pared antes de usarla. La cama de arriba no es para menores de 6 años."}],
      ficha:[
        {k:"Largo total",v:"{an} (cama {lc})"},{k:"Ancho / fondo",v:"{fo}"},{k:"Altura total",v:"{al}"},
        {k:"Altura libre debajo",v:"{ab}"},{k:"Sobre el colchón",v:"{techo-zm} al cielo de {techo}"},
        {k:"Colchón",v:"{#(fo-100)/10} × {#(lc-100)/10} cm, hasta {gm} de grueso"},
        {k:"Estructura",v:"Tubo de acero 50 × 50 × 2 mm"},{k:"Baranda",v:"Tubo 25 × 25 mm, {#nb} barras"},
        {k:"Somier",v:"{#2*ns} tablas de pino 1 × 4, ventilado"},{k:"Escalera",v:"Lateral, {#kp} peldaños de madera"}],
      rot:[
        {t:"Baranda metálica de seguridad",x:"lc*0.6",y:"30",z:"al-12"},
        {t:"Plataforma de la cama ({#(fo-100)/10} × {#(lc-100)/10} cm)",x:"lc-300",y:"fo/2",z:"zm"},
        {t:"Escalera lateral de acero",x:"an-25+(lc+50-an)*0.55",y:"ys+12",z:"(ab+50)*0.55"},
        {t:"Columnas de tubo 50 × 50",x:"lc-25",y:"0",z:"ab*0.2"},
        {t:"Espacio libre debajo ({ab})",x:"lc*0.4",y:"0",z:"ab*0.55"}],
      det:[
        {t:"Unión viga y baranda",x:"lc",y:"0",z:"ab+90",r:"270"},
        {t:"Fijación de la escalera",x:"lc+20",y:"ys+200",z:"ab+10",r:"290"}],
      cot:[{x:"lc*0.55",z:"0",r:"ab"}]
    };
  }});
