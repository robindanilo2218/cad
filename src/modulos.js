/* ================= MÓDULOS: EL LUGAR DE CADA PIEZA, EL GENERADOR DE CUERPOS Y MUCHOS MUEBLES MÁS =================
   Lo de aquí le pone a cada pieza su orientación y posición (para dibujar el mueble armado, vistas.js), arma cuerpos de muebles con puertas,
   cajones, repisas y divisores (simCuerpo) y suma a las plantillas de plantillas.js los módulos de cocina, closet, dormitorio, sala, baño,
   oficina y comercio. Todas las medidas en fórmulas de an (ancho), fo (fondo) y al (alto), como el despiece.
   Cada pieza: [orientación, x, y, z, frente]. i = la copia (0, 1, 2…) y q = cuántas son. Las puertas y los frentes de cajón van delante (y < 0). */
var SIM_CATS=["Cocina","Closet","Dormitorio","Sala y comedor","Baño","Oficina","Comercio","Puertas y marcos","Otros"];
var SIM_CAT={gabinete_bajo:"Cocina",gabinete_aereo:"Cocina",gabinete_alto:"Cocina",gabinete_fregadero:"Cocina",gabinete_cajones:"Cocina",torre_horno:"Cocina",
  ropero:"Closet",cajonera:"Dormitorio",librero:"Sala y comedor",mesa:"Sala y comedor",mesa_noche:"Dormitorio",escritorio:"Oficina",mueble_tv:"Sala y comedor",
  mueble_bano:"Baño",tablero:"Otros"};
var SIM_MAD={k:"mad",n:"Madera"},SIM_ESP={k:"esp",n:"Espejo de 4 mm"};
var GXD="h+i*((an-(np+1)*h)/np+h)";   // la puerta i de np (se reparten con h de holgura)
var SIM_GEO={
  gabinete_bajo:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],"Travesaño del frente":["xyz","e","0","al-e"],"Travesaño de atrás":["xyz","e","fo-ef-80","al-e"],
    "Repisa":["xyz","e+1","20","z+e+(i+1)*(al-z-2*e-nr*e)/(nr+1)+i*e"],"Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  gabinete_aereo:{g:{"Lateral":["zyx","i*(an-e)","0","0"],"Tapa":["xyz","e","0","al-e"],"Base":["xyz","e","0","0"],"Repisa":["xyz","e+1","20","e+(i+1)*(al-2*e-nr*e)/(nr+1)+i*e"],
    "Riel para colgar":["xyz","e","fo-ef-100","al-2*e"],"Fondo":["zxy","0","fo-ef","0"],"Puerta":["zxy",GXD,"-e","h/2",1]}},
  gabinete_alto:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],"Tapa":["xyz","e","0","al-e"],"Repisa":["xyz","e+1","20","z+e+(i+1)*(al-z-2*e-nr*e)/(nr+1)+i*e"],
    "Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  gabinete_fregadero:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],"Travesaño del frente":["xyz","e","0","al-e"],"Travesaño de atrás":["xyz","e","fo-ef-80","al-e"],
    "Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  gabinete_cajones:{p:[["hf","Alto del frente del cajón","l","(al-z-(nc+1)*h)/nc"]],g:{"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],
    "Travesaño del frente":["xyz","e","0","al-e"],"Travesaño de atrás":["xyz","e","fo-ef-80","al-e"],"Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],
    "Frente de cajón":["xzy","h","-e","z+h+i*(hf+h)",1],
    "Costado de cajón":["yzx","e+13+(i-2*floor(i/2))*(an-2*e-26-ec)","0","z+h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Frente y trasera de caja":["xzy","e+13+ec","(i-2*floor(i/2))*(cr-ec)","z+h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Fondo de cajón":["yxz","e+13","0","z+h+i*(hf+h)+(hf-hc-ef)/2"]}},
  torre_horno:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],"Tapa":["xyz","e","0","al-e"],"Divisor fijo":["xyz","e","0","z+e+hb+i*e+(i>=1)*hm+(i>=2)*hw"],
    "Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Puerta de abajo":["zxy","h","-e","z+h/2",1],"Puerta de arriba":["zxy","h","-e","al-h/2-hps",1]}},
  ropero:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Tapa":["xyz","e","0","al-e"],"Base":["xyz","e","0","z"],"Divisor":["zyx","(an-e)/2","0","z+e"],
    "Repisa":["xyz","e+1","20","z+e+(i+1)*(al-z-2*e-nr*e)/(nr+1)+i*e"],"Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  cajonera:{p:[["hf","Alto del frente del cajón","l","(al-z-(nc+1)*h)/nc"]],g:{"Lateral":["zyx","i*(an-e)","0","z"],"Tapa":["xyz","0","0","al-e"],"Base":["xyz","e","0","z"],
    "Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"],"Frente de cajón":["xzy","h","-e","z+h+i*(hf+h)",1],
    "Costado de cajón":["yzx","e+13+(i-2*floor(i/2))*(an-2*e-26-ec)","0","z+h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Frente y trasera de caja":["xzy","e+13+ec","(i-2*floor(i/2))*(cr-ec)","z+h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Fondo de cajón":["yxz","e+13","0","z+h+i*(hf+h)+(hf-hc-ef)/2"]}},
  librero:{g:{"Lateral":["zyx","i*(an-e)","0","z"],"Tapa y base":["xyz","e","0","z+i*(al-z-e)"],"Entrepaño":["xyz","e+1","10","z+e+(i+1)*(al-z-2*e-ne*e)/(ne+1)+i*e"],
    "Zócalo":["xzy","0","50","0"],"Fondo":["zxy","0","fo-ef","z"]}},
  mesa:{g:{"Tapa":["xyz","0","0","al-et"],"Pata":["zxy","50+(i-2*floor(i/2))*(an-ep-100)","50+floor(i/2)*(fo-ep-100)","0"],
    "Travesaño largo":["xzy","50+ep","50+i*(fo-ep-100)+(ep-er)/2","al-et-80"],"Travesaño corto":["yzx","50+(ep-er)/2+i*(an-ep-100)","50+ep","al-et-80"]}},
  mesa_noche:{g:{"Zócalo":["xzy","0","50","0"],"Lateral":["zyx","i*(an-e)","0","z"],"Tapa":["xyz","0","0","al-e"],"Base":["xyz","e","0","z"],"Fondo":["zxy","0","fo-ef","z"],
    "Frente de cajón":["xzy","e+h","0","al-e-h-hf-i*(hf+h)",1],
    "Costado de cajón":["yzx","e+13+(i-2*floor(i/2))*(an-2*e-26-ec)","e","al-e-h-hf-floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Frente y trasera de caja":["xzy","e+13+ec","e+(i-2*floor(i/2))*(cr-ec)","al-e-h-hf-floor(i/2)*(hf+h)+(hf-hc+ef)/2"],
    "Fondo de cajón":["yxz","e+13","e","al-e-h-hf-i*(hf+h)+(hf-hc-ef)/2"]}},
  escritorio:{g:{"Tapa":["xyz","0","0","al-et"],"Lateral":["zyx","rt+i*(an-2*rt-e)","20","0"],"Faldón trasero":["xzy","e","fo-rt","al-et-hf"]}},
  mueble_tv:{g:{"Zócalo":["xzy","0","50","0"],"Lateral":["zyx","i*(an-e)","0","z"],"Tapa":["xyz","0","0","al-e"],"Base":["xyz","e","0","z"],
    "Divisor vertical":["zyx","e+(i+1)*(an-2*e-nd*e)/(nd+1)+i*e","0","z+e"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  mueble_bano:{g:{"Zócalo":["xzy","0","50","0"],"Lateral":["zyx","i*(an-e)","0","z"],"Base":["xyz","e","0","z"],"Travesaño del frente":["xyz","e","0","al-e"],"Travesaño de atrás":["xyz","e","fo-ef-80","al-e"],
    "Repisa":["xyz","e+1","20","z+e+(i+1)*(al-z-2*e-nr*e)/(nr+1)+i*e"],"Fondo":["zxy","0","fo-ef","z"],"Puerta":["zxy",GXD,"-e","z+h/2",1]}},
  tablero:{g:{"Tablero":["xyz","0","0","0"]}}
};
/* le pone a un despiece (sin limpiar) el lugar de sus piezas por nombre; xp = parámetros que faltan */
function simGeoApply(d,G){
  if(!d||!G)return d;
  (G.p||[]).forEach(function(q){
    if(!d.param.some(function(p){return p.k===q[0]}))d.param.push(simDzP(q[0],q[1],q[2],q[3]));
  });
  d.piezas.forEach(function(p){
    var g=G.g[p.n];
    if(!g)return;
    p.o=g[0];if(g[1]!=="0")p.x=g[1];if(g[2]!=="0")p.y=g[2];if(g[3]!=="0")p.z=g[3];if(g[4])p.fr=1;
  });
  return d;
}
SIM_TPL.forEach(function(t){
  var G=SIM_GEO[t.id],f0=t.dz;
  if(!G)return;
  t.dz=function(){return simGeoApply(f0(),G)};
  t.cat=SIM_CAT[t.id]||"Otros";
});

/* ---------- el generador: un cuerpo de mueble con zonas de abajo hacia arriba ----------
   opciones: z (alto del zócalo; 0 sin él), col (colgado: sin zócalo ni patas), legs (patas en las esquinas), tapa ("tapa", "trav" o "" abierto), base,
   fondo, D (fondo del cuerpo), rs (retiro de las repisas, 20), et (grosor de la tapa extra, ver cub), hw (herrajes más), pz (piezas más), pa (parámetros más)
   zonas: [{t:"p" puertas | "c" cajones | "v" puertas de vidrio | "h" hueco, n: cuántas (fórmula), hz: alto del hueco interior (la última toma el resto),
            r: repisas, nd: divisores verticales, hc: alto de la caja del cajón}] */
function simCuerpo(o){
  o=o||{};
  var zonas=o.zonas&&o.zonas.length?o.zonas:[{t:"p",n:"si(an>650,2,1)"}];
  var Z=o.z==null?100:o.z,col=!!o.col,legs=!!o.legs,fon=o.fondo!==false,bas=o.base!==false,D=o.D||"fo",Df=fon?"("+D+"-ef)":D,rs=o.rs==null?20:o.rs,lid=o.lid||null,LH=lid?"-e":"",
      zz=(Z>0&&!col&&!legs)?"z":"0",zl=(Z>0||legs)?"z":"0",ZS=o.tapa==="tapa"||o.tapa==="trav"?"e":"0",K=zonas.length,par=[],pz=[],hw=[],mats=[SIM_M18],i,
      hasC=false,hasV=false,hasE=false,nTot=[],rTot=[],Z0=(Z>0&&!col)?"z":"0";
  K=zonas.length;
  function P(k,n,t,v){par.push(simDzP(k,n,t,v))}
  function Pz(n,q,l,a,e,m,cl,ca,nt,g){pz.push(simDzZ(n,q,l,a,e,m,cl,ca,nt,g))}
  function G(or,x,y,z,fr,ex){var r={o:or},k;if(x!=="0")r.x=x;if(y!=="0")r.y=y;if(z!=="0")r.z=z;if(fr)r.fr=1;if(ex)for(k in ex)r[k]=ex[k];return r}
  P("e","Espesor del tablero","l","18");
  if(fon||zonas.some(function(q){return q.t==="c"}))P("ef",fon?"Espesor de la trasera":"Espesor del fondo del cajón","l","3");
  if(Z>0)P("z",col?"Altura del cuerpo desde abajo":(legs?"Altura de las patas":"Altura del zócalo"),"l",String(Z));
  if(zonas.some(function(q){return q.t!=="h"}))P("h","Holgura de las puertas","l","3");
  if(legs)P("ep","Grueso de las patas","l","40");
  (o.pa||[]).forEach(function(q){P(q[0],q[1],q[2],q[3])});
  /* zonas: dónde empieza cada una, su alto y el de su frente */
  zonas.forEach(function(q,ix){
    var k=ix+1,prev=ix?("s"+ix+"+a"+ix+"+e"):zl+(bas?"+e":""),last=k===K;
    if(q.t!=="h")P("n"+k,q.t==="c"?"Cajones":"Puertas","n",String(q.n==null?1:q.n));
    if(q.r!=null)P("r"+k,"Repisas"+(K>1?" zona "+k:""),"n",String(q.r));
    if(q.nd!=null)P("d"+k,"Divisores verticales"+(K>1?" zona "+k:""),"n",String(q.nd));
    P("s"+k,"Dónde empieza el hueco "+k,"l",prev);
    P("a"+k,"Alto del hueco "+k,"l",last?("al-"+ZS+(lid?"-e":"")+"-s"+k):String(q.hz==null?400:q.hz));
    if(q.t!=="h")P("f"+k,"Alto del frente "+k,"l",(last?"al":"s"+k+"+a"+k+"+e/2")+"-"+(ix?"(s"+k+"-e/2)":Z0));
    if(q.t==="c"){hasC=true;P("ec","Espesor de la caja del cajón","l","15");P("cr","Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)");P("hf","Alto de cada frente de cajón","l","(f"+k+"-(n"+k+"+1)*h)/n"+k);P("hc","Alto de la caja del cajón","l",String(q.hc||"hf-50"))}
    if(q.t==="v"){if(!hasV)P("mw","Ancho del marco de la puerta","l","50");hasV=true}
    if(q.t==="h")hasE=true;
  });
  /* el cuerpo */
  Pz("Lateral","2","al-"+zl+LH,Df,"e","mel",1,0,"",G("zyx","i*(an-e)","0",zl));
  if(bas)Pz("Base","1","an-2*e",Df,"e","mel",1,0,"",G("xyz","e","0",zl));
  if(o.tapa==="tapa")Pz("Tapa","1","an-2*e",Df,"e","mel",1,0,"",G("xyz","e","0","al-e"));
  if(o.tapa==="trav"){
    Pz("Travesaño del frente","1","an-2*e","80","e","mel",1,0,"",G("xyz","e","0","al-e"));
    Pz("Travesaño de atrás","1","an-2*e","80","e","mel",0,0,"",G("xyz","e",Df+"-80","al-e"));
  }
  if(K>1)Pz("Divisor fijo",String(K-1),"an-2*e",Df,"e","mel",1,0,"",G("xyz","e","0","s1+a1+i*e"+(K>2?"+(i>=1)*a2":"")));
  zonas.forEach(function(q,ix){
    var k=ix+1,sf=K>1?" "+k:"";
    if(q.r!=null)Pz("Repisa"+(K>1?" del hueco "+k:""),"r"+k,"an-2*e-2",Df+"-"+rs,"e","mel",1,0,"",G("xyz","e+1",String(rs),"s"+k+"+(i+1)*(a"+k+"-r"+k+"*e)/(r"+k+"+1)+i*e"));
    if(q.nd!=null)Pz("Divisor vertical"+(K>1?" del hueco "+k:""),"d"+k,"a"+k,Df,"e","mel",1,0,"",G("zyx","e+(i+1)*(an-2*e-d"+k+"*e)/(d"+k+"+1)+i*e","0","s"+k));
  });
  if(Z>0&&!col&&!legs)Pz("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0,"",G("xzy","0","50","0"));
  if(legs)Pz("Pata","4","z","ep","ep","mad",0,0,"",G("zxy","20+(i-2*floor(i/2))*(an-ep-40)","20+floor(i/2)*("+D+"-ep-40)","0"));
  if(fon)Pz("Fondo","1","al-"+zl+LH,"an","ef","mdf",0,0,"",G("zxy","0",D+"-ef",zl));
  if(lid)Pz(lid.n||"Tapa","1","an","fo","e","mel",2,2,lid.nt||"",G("xyz","0","0","al-e",0,{ct:"g"}));
  /* los frentes de cada zona */
  zonas.forEach(function(q,ix){
    var k=ix+1,bz=ix?"s"+k+"-e/2":Z0,wd="(an-(n"+k+"+1)*h)/n"+k,fl="f"+k+"-h",bb=bz==="0"?"h/2":bz+"+h/2";
    if(q.t==="p"){
      Pz("Puerta"+(K>1?" del hueco "+k:""),"n"+k,fl,wd,"e","mel",2,2,"",G("zxy","h+i*("+wd+"+h)","-e",bb,1,{ct:"g",bs:simBisF(fl)}));
      hw.push(simDzH("Bisagras","n"+k+"*"+simBisF(fl)));hw.push(simDzH("Jaladeras","n"+k));
    }else if(q.t==="c"){
      Pz("Frente de cajón","n"+k,"an-2*h","hf","e","mel",2,2,"",G("xzy","h","-e",(bz==="0"?"h":bz+"+h")+"+i*(hf+h)",1,{ct:"g"}));
      var zb=(bz==="0"?"h":bz+"+h")+"+floor(i/2)*(hf+h)+(hf-hc+ef)/2",zb2=(bz==="0"?"h":bz+"+h")+"+i*(hf+h)+(hf-hc-ef)/2";
      Pz("Costado de cajón","n"+k+"*2","cr","hc","ec","caja",0,0,"",G("yzx","e+13+(i-2*floor(i/2))*(an-2*e-26-ec)","0",zb));
      Pz("Frente y trasera de caja","n"+k+"*2","an-2*e-26-2*ec","hc","ec","caja",0,0,"",G("xzy","e+13+ec","(i-2*floor(i/2))*(cr-ec)",zb));
      Pz("Fondo de cajón","n"+k,"cr","an-2*e-26","ef","mdf",0,0,"",G("yxz","e+13","0",zb2));
      hw.push(simDzH("Correderas (par)","n"+k,"par"));hw.push(simDzH("Jaladeras","n"+k));
    }else if(q.t==="v"){
      Pz("Larguero del marco","n"+k+"*2",fl,"mw","e","mel",1,0,"",G("zxy","h+floor(i/2)*("+wd+"+h)+(i-2*floor(i/2))*("+wd+"-mw)","-e",bb,1));
      Pz("Travesaño del marco","n"+k+"*2",wd+"-2*mw","mw","e","mel",1,0,"",G("xzy","h+floor(i/2)*("+wd+"+h)+mw","-e",bb+"+(i-2*floor(i/2))*("+fl+"-mw)",1));
      Pz("Vidrio de la puerta","n"+k,fl+"-2*mw",wd+"-2*mw","4","vid",0,0,"Vidrio de 4 mm",G("zxy","h+i*("+wd+"+h)+mw","-e+7",bb+"+mw",1));
      hw.push(simDzH("Bisagras","n"+k+"*"+simBisF(fl)));hw.push(simDzH("Jaladeras","n"+k));
    }
  });
  (o.pz||[]).forEach(function(q){pz.push(q)});
  /* herrajes */
  var rr=[],sup=[];
  zonas.forEach(function(q,ix){if(q.r!=null)rr.push("r"+(ix+1))});
  if(rr.length)hw.push(simDzH("Soportes de repisa","("+rr.join("+")+")*4"));
  if(Z>0&&!col&&!legs)hw.push(simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)"));
  if(col)hw.push(simDzH("Herrajes para colgar","2"));
  (o.hw||[]).forEach(function(q){hw.push(simDzH(q[0],q[1],q[2],q[3]))});
  (o.mats||[]).forEach(function(m){mats.push(m)});
  /* lo que las piezas usan y todavía no está en la lista de materiales */
  var have={},POR={mel:SIM_M18,mdf:SIM_M6,caja:{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]},mad:SIM_MAD,vid:{k:"vid",n:"Vidrio de 4 mm"},esp:SIM_ESP,tab:{k:"tab",n:"Tablero de la tapa",h:[2440,1220]}};
  mats.forEach(function(m){have[m.k]=1});
  pz.forEach(function(p){if(p.m&&!have[p.m]&&POR[p.m]){have[p.m]=1;mats.push(POR[p.m])}});
  return{param:par,piezas:pz,herrajes:hw,materiales:mats};
}
/* el despiece (con lugares) de una plantilla que ya existe */
function simTplDz(id){
  var i;
  for(i=0;i<SIM_TPL.length;i++)if(SIM_TPL[i].id===id)return SIM_TPL[i].dz();
  return null;
}
/* dar de alta módulos: t = {id,n,cat,ancho,fondo,alto,col,gen:{opciones de simCuerpo}} o con dz propio */
/* el dibujo del plano de un módulo que no trae el suyo: sale de sus piezas (visto desde arriba) */
function simFormasDe(t){
  var z=dzClean(t.dz()),r,f;
  if(!z)return[];
  r=dzRun(z,Math.round(t.ancho*10000)/10,Math.round(t.fondo*10000)/10,Math.round(t.alto*10000)/10,null);
  f=dzvFormas(r,{col:!!t.col||t.base==="none"});
  return f||[];
}
function simModulo(t){
  if(!t.dz){var gen=t.gen;t.dz=function(){return simCuerpo(gen)}}
  if(!t.formas)t.formas=function(){return simFormasDe(t)};
  if(t.col&&!t.base)t.base="none";
  SIM_TPL.push(t);SIM_CAT[t.id]=t.cat||"Otros";
}

/* ---------- COCINA ---------- */
simModulo({id:"bajo_cajon_puertas",n:"Bajo con cajón arriba y puertas",cat:"Cocina",ancho:.6,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"p",n:"si(an>650,2,1)",hz:560,r:1},{t:"c",n:1,hc:"hf-40"}]}});
simModulo({id:"bajo_horno",n:"Bajo para horno de empotrar (con cajón)",cat:"Cocina",ancho:.6,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"c",n:1,hz:100,hc:"hf-40"},{t:"h"}],hw:[["Soporte o rieles del horno","1","pza","Medir el hueco del horno que se va a instalar"]]}});
simModulo({id:"bajo_botellero",n:"Botellero extraíble (bajo angosto)",cat:"Cocina",ancho:.2,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"p",n:1}],hw:[["Botellero extraíble de alambre","1","pza","Con guías de bolas"],["Correderas (par)","1","par"]]}});
simModulo({id:"bajo_basurero",n:"Bajo para basurero",cat:"Cocina",ancho:.45,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"p",n:1}],hw:[["Cubo de basura extraíble (doble)","1","pza"]]}});
simModulo({id:"bajo_menaje",n:"Mueble de menaje (platos, vasos y ollas)",cat:"Cocina",ancho:.8,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"c",n:3,hc:"hf-50"}],hw:[["Organizador de platos (clavijas)","3","pza","Para que los platos queden de canto"],["Divisor de cubiertos","1","pza"]]}});
simModulo({id:"bajo_cubiertos",n:"Cubiertero y utensilios (cajones bajos)",cat:"Cocina",ancho:.6,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"c",n:4,hc:"hf-35"}],hw:[["Cubiertero de plástico o madera","1","pza"]]}});
simModulo({id:"bajo_especiero",n:"Especiero extraíble (bajo angosto)",cat:"Cocina",ancho:.15,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"p",n:1}],
    pz:[simDzZ("Bandeja del especiero","5","fo-ef-90","an-2*e-30","12","caja",1,0,"Bandeja con borde bajo",{o:"yxz",x:"e+14",y:"20",z:"z+e+30+i*((al-z-2*e-60)/5)"})],
    hw:[["Correderas (par)","1","par"],["Bote o frasco para especias","20","pza","El tamaño del frasco define el alto de cada bandeja"]],mats:[]}});
/* el esquinero en L: dos brazos de 58 cm que se juntan en la esquina de la cocina; cada brazo tiene su puerta en la cara de adentro de la L (el hueco queda adelante a la izquierda) */
simModulo({id:"bajo_esquinero_l",n:"Bajo esquinero en L (dos puertas)",cat:"Cocina",ancho:.9,fondo:.9,alto:.86,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Alto del zócalo","l","100"),simDzP("pr","Fondo de cada brazo","l","580"),simDzP("h","Holgura de las puertas","l","3"),
      simDzP("hz","Alto de los travesaños","l","80"),simDzP("hc","Alto del cuerpo","l","al-z"),simDzP("zm","Altura de la repisa","l","z+hc/2")],
    piezas:[
      simDzZ("Base del brazo largo","1","an-2*e","pr-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"fo-pr",z:"z"}),
      simDzZ("Base del brazo corto","1","pr-e","fo-pr-e","e","mel",1,0,"",{o:"xyz",x:"an-pr",y:"e",z:"z"}),
      simDzZ("Lateral del extremo largo","1","hc","pr-ef","e","mel",1,0,"",{o:"zyx",x:"0",y:"fo-pr",z:"z"}),
      simDzZ("Lateral del lado de la pared","1","hc","fo-ef","e","mel",1,0,"",{o:"zyx",x:"an-e",y:"0",z:"z"}),
      simDzZ("Lateral del extremo corto","1","hc","pr-e","e","mel",1,0,"",{o:"zxy",x:"an-pr",y:"0",z:"z"}),
      simDzZ("Trasera","1","hc","an","ef","mdf",0,0,"",{o:"zxy",x:"0",y:"fo-ef",z:"z"}),
      simDzZ("Travesaño frontal del brazo largo","1","an-pr-e","hz","e","mel",1,0,"",{o:"xzy",x:"e",y:"fo-pr",z:"al-hz"}),
      simDzZ("Travesaño frontal del brazo corto","1","fo-pr-e","hz","e","mel",1,0,"",{o:"yzx",x:"an-pr",y:"e",z:"al-hz"}),
      simDzZ("Travesaño trasero","1","an-2*e","hz","e","mel",1,0,"",{o:"xzy",x:"e",y:"fo-ef-e",z:"al-hz"}),
      simDzZ("Repisa del brazo largo","1","an-2*e","pr-ef","e","mel",1,0,"Si el claro pasa de 80 cm y va a cargar ollas, apóyala en un travesaño o usa tablero de 25 mm",{o:"xyz",x:"e",y:"fo-pr",z:"zm"}),
      simDzZ("Repisa del brazo corto","1","pr-e","fo-pr-e","e","mel",1,0,"",{o:"xyz",x:"an-pr",y:"e",z:"zm"}),
      simDzZ("Zócalo del brazo largo","1","an-pr+50-e","z","e","mel",0,0,"Se retira 5 cm de la puerta",{o:"xzy",x:"e",y:"fo-pr+50",z:"0"}),
      simDzZ("Zócalo del brazo corto","1","fo-pr+50-e","z","e","mel",0,0,"Se retira 5 cm de la puerta",{o:"yzx",x:"an-pr+50",y:"e",z:"0"}),
      simDzZ("Puerta del brazo largo","1","hc-2*h","an-pr-2*h-e","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h",y:"fo-pr-e",z:"z+h",fr:1,ct:"g",bs:simBisF("hc-2*h")}),
      simDzZ("Puerta del brazo corto","1","hc-2*h","fo-pr-2*h","e","mel",2,2,"Canto en los cuatro lados",{o:"zyx",x:"an-pr-e",y:"h",z:"z+h",fr:1,ct:"g",bs:simBisF("hc-2*h")})],
    herrajes:[simDzH("Bisagras","2*"+simBisF("hc-2*h")),simDzH("Jaladeras","2"),simDzH("Escuadras o tornillos de unión","20"),simDzH("Patas niveladoras","6")],
    materiales:[SIM_M18,SIM_M6]}}});
simModulo({id:"aereo_abatible",n:"Aéreo con puerta que sube (abatible)",cat:"Cocina",ancho:.8,fondo:.33,alto:.4,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:1,r:0}],hw:[["Compás o pistón de gas (par)","1","par","Para que la puerta suba y se quede arriba"]]}});
simModulo({id:"aereo_campana",n:"Aéreo sobre la campana",cat:"Cocina",ancho:.9,fondo:.33,alto:.4,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:"si(an>800,3,2)",r:"si(an>800,0,1)"}]}});
simModulo({id:"aereo_refrigerador",n:"Aéreo sobre el refrigerador",cat:"Cocina",ancho:.7,fondo:.58,alto:.45,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:2,r:1}]}});
simModulo({id:"aereo_abierto",n:"Repisas abiertas de cocina (sin puertas)",cat:"Cocina",ancho:.8,fondo:.30,alto:.7,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"h",r:2}]}});
simModulo({id:"aereo_vitrina",n:"Aéreo vitrina (puertas de vidrio)",cat:"Cocina",ancho:.6,fondo:.33,alto:.7,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"v",n:"si(an>650,2,1)",r:2}]}});
simModulo({id:"aereo_escurridor",n:"Escurridor de platos (aéreo abierto)",cat:"Cocina",ancho:.8,fondo:.33,alto:.7,col:1,
  gen:{z:0,col:1,tapa:"tapa",base:false,fondo:false,zonas:[{t:"h",r:1}],hw:[["Rejilla escurridora de acero","1","pza","Platos y vasos; mide el hueco antes de comprarla"],["Barra para vasos","1","pza"]]}});
simModulo({id:"aereo_microondas",n:"Aéreo para microondas (con hueco)",cat:"Cocina",ancho:.6,fondo:.38,alto:.5,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"h",hz:300},{t:"p",n:1}]}});
simModulo({id:"alacena_ingredientes",n:"Alacena de ingredientes (aéreo alto)",cat:"Cocina",ancho:.6,fondo:.33,alto:.9,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:"si(an>650,2,1)",r:3}]}});
simModulo({id:"especiero_pared",n:"Especiero de pared (angosto)",cat:"Cocina",ancho:.3,fondo:.12,alto:.6,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:1,r:3}]}});
simModulo({id:"despensa_ingredientes",n:"Despensa de ingredientes (alta, repisas en las puertas)",cat:"Cocina",ancho:.6,fondo:.58,alto:2.1,
  gen:{z:100,tapa:"tapa",rs:120,zonas:[{t:"p",n:2,r:4}],
    pz:[simDzZ("Repisa de puerta","n1*3","(an-(n1+1)*h)/n1-2*e-10","90","e","mel",1,0,"Se atornilla por dentro de la puerta",{o:"xyz",x:"h+floor(i/3)*((an-(n1+1)*h)/n1+h)+e+5",y:"0",z:"z+300+(i-3*floor(i/3))*500"})]}});
simModulo({id:"despensero_extraible",n:"Despensero extraíble (columna angosta)",cat:"Cocina",ancho:.3,fondo:.58,alto:2.1,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:1}],
    pz:[simDzZ("Bandeja extraíble","6","fo-ef-90","an-2*e-30","15","caja",1,0,"Con riel o guía a los lados",{o:"yxz",x:"e+14",y:"20",z:"z+e+60+i*((al-z-2*e-120)/6)"})],
    hw:[["Guías de bolas (par)","6","par"],["Jaladeras","1"]],mats:[]}});
simModulo({id:"columna_cajones",n:"Columna de cajones (despensa)",cat:"Cocina",ancho:.6,fondo:.58,alto:2.1,
  gen:{z:100,tapa:"tapa",zonas:[{t:"c",n:5,hc:"hf-50"}]}});
simModulo({id:"torre_refrigerador",n:"Torre para refrigerador (hueco y alacena arriba)",cat:"Cocina",ancho:.7,fondo:.65,alto:2.2,
  gen:{z:0,tapa:"tapa",base:false,zonas:[{t:"h",hz:1800},{t:"p",n:2,r:2}],hw:[["Ventilación (rejilla)","1","pza","Dejar aire arriba y atrás del refrigerador"]]}});
simModulo({id:"escobero",n:"Escobero (columna de utilería)",cat:"Cocina",ancho:.4,fondo:.58,alto:2.1,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:1,r:3}],hw:[["Ganchos para escoba y trapeador","3","pza"]]}});
/* el nicho del lavavajillas: dos laterales y dos travesaños que sostienen la cubierta. Adentro caben 60 cm de ancho, 82 a 85 de alto y 55 de fondo; sin base ni trasera, el equipo va directo al piso */
simModulo({id:"nicho_lavavajillas",n:"Nicho para lavavajillas (hueco de 60 cm)",cat:"Cocina",ancho:.636,fondo:.58,alto:.86,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("z","Alto del zócalo del frente","l","100"),simDzP("hv","Ancho de los travesaños","l","80")],
    piezas:[
      simDzZ("Lateral","2","al","fo","e","mel",1,0,"Taladro de 60 mm junto a la pared para mangueras y cable (en un lateral)",{o:"zyx",x:"i*(an-e)",y:"0",z:"0"}),
      simDzZ("Travesaño del frente","1","an-2*e","hv","e","mel",1,0,"Sostiene la cubierta; el equipo se fija a ella con escuadras",{o:"xyz",x:"e",y:"0",z:"al-e"}),
      simDzZ("Travesaño de atrás","1","an-2*e","hv","e","mel",0,0,"",{o:"xyz",x:"e",y:"fo-hv",z:"al-e"}),
      simDzZ("Zócalo del lavavajillas","si(z>0,1,0)","an-2*e","z","e","mel",1,0,"Tapa el zócalo del equipo; va 5 cm hacia adentro como los demás",{o:"xzy",x:"e",y:"50",z:"0"})],
    herrajes:[simDzH("Lavavajillas de empotrar de 60 cm","1","pza","Hueco: 600 ancho × 820 a 850 alto × 550 fondo; mide el equipo antes de cortar"),
      simDzH("Escuadras para fijar el equipo","2","pza","A la cubierta, por arriba"),simDzH("Toma de agua y desagüe","1","juego","Van dentro del mueble de al lado")],
    materiales:[SIM_M18]}}});
/* la cubierta (encimera) con su salpicadero: va sobre los muebles bajos, a 86 cm del piso */
simModulo({id:"cubierta_cocina",n:"Cubierta de cocina (encimera con salpicadero)",cat:"Cocina",ancho:1.8,fondo:.62,alto:.138,col:1,
  dz:function(){return{
    param:[simDzP("et","Grueso de la cubierta","l","38"),simDzP("es","Grueso del salpicadero","l","18"),simDzP("hs","Alto del salpicadero","l","al-et")],
    piezas:[
      simDzZ("Cubierta","1","an","fo","et","tab",1,2,"Canto al frente y a los extremos; los cortes de tarja y estufa, con su plantilla",{o:"xyz",x:"0",y:"0",z:"0",ct:"g"}),
      simDzZ("Salpicadero","si(hs>0,1,0)","an","hs","es","tab",1,2,"Se pega o atornilla detrás de la cubierta y se sella con silicón",{o:"xzy",x:"0",y:"fo-es",z:"et"})],
    herrajes:[simDzH("Escuadras para fijar la cubierta","2*ceil(an/600)+2","pza","A los muebles de abajo"),simDzH("Silicón para sellar el salpicadero","1","tubo","También junto a la tarja")],
    materiales:[{k:"tab",n:"Tablero de la cubierta",h:[2440,1220]}]}}});
/* el aéreo esquinero en L: dos brazos de 33 cm que se juntan en la esquina; cada brazo lleva su puerta en la cara de adentro de la L */
simModulo({id:"aereo_esquinero_l",n:"Aéreo esquinero en L (dos puertas)",cat:"Cocina",ancho:.6,fondo:.6,alto:.7,col:1,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("pr","Fondo de cada brazo","l","330"),simDzP("h","Holgura de las puertas","l","3"),simDzP("zm","Altura de la repisa","l","al/2")],
    piezas:[
      simDzZ("Base del brazo largo","1","an-2*e","pr-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"fo-pr",z:"0"}),
      simDzZ("Base del brazo corto","1","pr-e","fo-pr-e","e","mel",1,0,"",{o:"xyz",x:"an-pr",y:"e",z:"0"}),
      simDzZ("Tapa del brazo largo","1","an-2*e","pr-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"fo-pr",z:"al-e"}),
      simDzZ("Tapa del brazo corto","1","pr-e","fo-pr-e","e","mel",1,0,"",{o:"xyz",x:"an-pr",y:"e",z:"al-e"}),
      simDzZ("Lateral del extremo largo","1","al","pr-ef","e","mel",1,0,"",{o:"zyx",x:"0",y:"fo-pr",z:"0"}),
      simDzZ("Lateral del lado de la pared","1","al","fo-ef","e","mel",1,0,"",{o:"zyx",x:"an-e",y:"0",z:"0"}),
      simDzZ("Lateral del extremo corto","1","al","pr-e","e","mel",1,0,"",{o:"zxy",x:"an-pr",y:"0",z:"0"}),
      simDzZ("Trasera","1","al","an","ef","mdf",0,0,"",{o:"zxy",x:"0",y:"fo-ef",z:"0"}),
      simDzZ("Repisa del brazo largo","1","an-2*e","pr-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"fo-pr",z:"zm"}),
      simDzZ("Repisa del brazo corto","1","pr-e","fo-pr-e","e","mel",1,0,"",{o:"xyz",x:"an-pr",y:"e",z:"zm"}),
      simDzZ("Puerta del brazo largo","1","al-2*h","an-pr-2*h-e","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h",y:"fo-pr-e",z:"h",fr:1,ct:"g",bs:simBisF("al-2*h")}),
      simDzZ("Puerta del brazo corto","1","al-2*h","fo-pr-2*h","e","mel",2,2,"Canto en los cuatro lados",{o:"zyx",x:"an-pr-e",y:"h",z:"h",fr:1,ct:"g",bs:simBisF("al-2*h")})],
    herrajes:[simDzH("Bisagras","2*"+simBisF("al-2*h")),simDzH("Jaladeras","2"),simDzH("Soportes de repisa","8"),simDzH("Herrajes para colgar","2","pza","Cargan mucho: usa los de 40 kg y fíjalos a muro o a un taco")],
    materiales:[SIM_M18,SIM_M6]}}});
/* el rincón ciego: un mueble de 90 con la puerta de un solo lado (la otra mitad queda detrás del mueble de la esquina); adentro va el herraje de esquina */
simModulo({id:"bajo_rincon_ciego",n:"Bajo de rincón ciego (con herraje de esquina)",cat:"Cocina",ancho:.9,fondo:.58,alto:.86,
  gen:{z:100,tapa:"trav",zonas:[{t:"h"}],
    pa:[["h","Holgura de la puerta","l","3"],["wp","Ancho de la puerta","l","min(450,an-200)"]],
    pz:[simDzZ("Puerta","1","al-z-h","wp-2*h","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h",y:"-e",z:"z+h/2",fr:1,ct:"g",bs:simBisF("al-z-h")}),
      simDzZ("Frente fijo del lado ciego","1","al-z-h","an-wp-h","e","mel",2,2,"Va fijo: lo tapa el mueble de la esquina",{o:"zxy",x:"wp",y:"-e",z:"z+h/2",fr:1,ct:"g"})],
    hw:[["Bisagras",simBisF("al-z-h")],["Jaladeras","1"],["Herraje de esquina extraíble","1","pza","Carrusel o Magic Corner: elígelo antes de cortar, define el ancho de la puerta"]]}});
/* ---------- CLOSET ---------- */
simModulo({id:"closet_colgador",n:"Módulo colgador (barra para ropa)",cat:"Closet",ancho:.8,fondo:.55,alto:2.2,
  gen:{z:100,tapa:"tapa",zonas:[{t:"h",r:1}],hw:[["Barra para colgar ropa","1","pza","Cortarla al ancho interior"],["Soportes de la barra","2"]]}});
simModulo({id:"closet_repisas",n:"Módulo de repisas (para ropa doblada)",cat:"Closet",ancho:.6,fondo:.5,alto:2.2,
  gen:{z:100,tapa:"tapa",zonas:[{t:"h",r:7}]}});
simModulo({id:"closet_cajones",n:"Módulo de cajones para closet",cat:"Closet",ancho:.8,fondo:.55,alto:1,
  gen:{z:100,tapa:"tapa",zonas:[{t:"c",n:4,hc:"hf-50"}]}});
simModulo({id:"zapatero_puertas",n:"Zapatero con puertas",cat:"Closet",ancho:.8,fondo:.3,alto:1.1,
  gen:{z:60,tapa:"tapa",zonas:[{t:"p",n:2,r:4}]}});
simModulo({id:"zapatero_abierto",n:"Zapatero abierto",cat:"Closet",ancho:.8,fondo:.3,alto:.9,
  gen:{z:60,tapa:"tapa",zonas:[{t:"h",r:4}]}});
simModulo({id:"maletero",n:"Maletero (sobre el closet)",cat:"Closet",ancho:1.2,fondo:.55,alto:.6,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:"si(an>800,3,2)",r:1}]}});
/* el closet combinado: a un lado el colgador y al otro cajones y repisas, con el maletero arriba. Un divisor central parte el mueble y el frente se parte en la mitad del divisor */
simModulo({id:"closet_combinado",n:"Closet combinado (colgador, cajones y maletero)",cat:"Closet",ancho:2,fondo:.6,alto:2.4,
  dz:function(){
    var WB="(an-3*e-wa)",XA="(e+wa+e/2)",ZB="(z+h+(hf-hc+ef)/2)",ZB2="(z+h+(hf-hc-ef)/2)";
    return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("z","Alto del zócalo","l","100"),simDzP("h","Holgura de las puertas","l","3"),
      simDzP("hm","Alto del maletero","l","500"),simDzP("hz","Alto del hueco de los cajones","l","650"),simDzP("nc","Cajones","n","3"),simDzP("nr","Repisas del lado de cajones","n","3"),
      simDzP("wa","Ancho del hueco del colgador","l","round((an-3*e)/2)"),simDzP("na","Puertas del colgador","n","si(wa>650,2,1)"),simDzP("nb","Puertas del lado de cajones","n","si(an-3*e-wa>650,2,1)"),
      simDzP("nm","Puertas del maletero","n","si(an>1500,3,2)"),simDzP("zs","Dónde empieza el maletero","l","al-hm-2*e"),
      simDzP("hf","Alto de cada frente de cajón","l","(hz+3*e/2-(nc+1)*h)/nc"),simDzP("hc","Alto de la caja del cajón","l","hf-40"),
      simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("cr","Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)"),
      simDzP("fl","Alto de puertas del colgador","l","zs-z+e/2-h"),simDzP("fb","Alto de puertas sobre cajones","l","zs-z-hz-e-h"),simDzP("fu","Alto de puertas del maletero","l","al-zs-e/2-h")],
    piezas:[
      simDzZ("Lateral","2","al-z","fo-ef","e","mel",1,0,"",{o:"zyx",x:"i*(an-e)",y:"0",z:"z"}),
      simDzZ("Base","1","an-2*e","fo-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"0",z:"z"}),
      simDzZ("Tapa","1","an-2*e","fo-ef","e","mel",1,0,"",{o:"xyz",x:"e",y:"0",z:"al-e"}),
      simDzZ("Divisor central","1","zs-z-e","fo-ef","e","mel",1,0,"",{o:"zyx",x:"e+wa",y:"0",z:"z+e"}),
      simDzZ("Repisa del maletero","1","an-2*e","fo-ef","e","mel",1,0,"Fija: sostiene las puertas de arriba y amarra el mueble",{o:"xyz",x:"e",y:"0",z:"zs"}),
      simDzZ("Repisa sobre los cajones","1",WB,"fo-ef","e","mel",1,0,"",{o:"xyz",x:"2*e+wa",y:"0",z:"z+e+hz"}),
      simDzZ("Repisa del lado de cajones","nr",WB+"-2","fo-ef-20","e","mel",1,0,"",{o:"xyz",x:"2*e+wa+1",y:"20",z:"z+2*e+hz+(i+1)*(zs-z-2*e-hz-nr*e)/(nr+1)+i*e"}),
      simDzZ("Fondo","ceil(an/1200)","al-z","an/ceil(an/1200)","ef","mdf",0,0,"Va en partes: la lámina mide 122 cm de ancho",{o:"zxy",x:"i*(an/ceil(an/1200))",y:"fo-ef",z:"z"}),
      simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0,"",{o:"xzy",x:"0",y:"50",z:"0"}),
      simDzZ("Puerta del colgador","na","fl","("+XA+"-3*h/2-(na-1)*h)/na","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h+i*(("+XA+"-3*h/2-(na-1)*h)/na+h)",y:"-e",z:"z+h/2",fr:1,ct:"g",bs:simBisF("fl")}),
      simDzZ("Puerta del lado de cajones","nb","fb","(an-"+XA+"-3*h/2-(nb-1)*h)/nb","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:XA+"+h/2+i*((an-"+XA+"-3*h/2-(nb-1)*h)/nb+h)",y:"-e",z:"z+hz+3*e/2+h/2",fr:1,ct:"g",bs:simBisF("fb")}),
      simDzZ("Puerta del maletero","nm","fu","(an-(nm+1)*h)/nm","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h+i*((an-(nm+1)*h)/nm+h)",y:"-e",z:"zs+e/2+h/2",fr:1,ct:"g",bs:simBisF("fu")}),
      simDzZ("Frente de cajón","nc","an-"+XA+"-3*h/2","hf","e","mel",2,2,"Canto en los cuatro lados",{o:"xzy",x:XA+"+h/2",y:"-e",z:"z+h+i*(hf+h)",fr:1,ct:"g"}),
      simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0,"",{o:"yzx",x:"2*e+wa+13+(i-2*floor(i/2))*("+WB+"-26-ec)",y:"0",z:ZB+"+floor(i/2)*(hf+h)"}),
      simDzZ("Frente y trasera de caja","nc*2",WB+"-26-2*ec","hc","ec","caja",0,0,"",{o:"xzy",x:"2*e+wa+13+ec",y:"(i-2*floor(i/2))*(cr-ec)",z:ZB+"+floor(i/2)*(hf+h)"}),
      simDzZ("Fondo de cajón","nc","cr",WB+"-26","ef","mdf",0,0,"",{o:"yxz",x:"2*e+wa+13",y:"0",z:ZB2+"+i*(hf+h)"})],
    herrajes:[simDzH("Bisagras (colgador)","na*"+simBisF("fl")),simDzH("Bisagras (lado de cajones)","nb*"+simBisF("fb")),simDzH("Bisagras (maletero)","nm*"+simBisF("fu")),
      simDzH("Jaladeras","na+nb+nm+nc"),simDzH("Correderas (par)","nc","par"),simDzH("Barra para colgar ropa","1","pza","Cortarla al ancho del hueco del colgador"),simDzH("Soportes de la barra","2"),
      simDzH("Soportes de repisa","nr*4"),simDzH("Patas niveladoras","si(z>0,6,0)")],
    materiales:[SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}});
simModulo({id:"closet_pantalonero",n:"Pantalonero extraíble (con puerta)",cat:"Closet",ancho:.5,fondo:.55,alto:1.2,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:1}],hw:[["Pantalonero extraíble de barras","1","pza","Con sus guías; mide el hueco antes de comprarlo: ancho interior de 400 a 450"]]}});
/* ---------- DORMITORIO ---------- */
simModulo({id:"comoda",n:"Cómoda",cat:"Dormitorio",ancho:1,fondo:.45,alto:.9,
  gen:{z:80,tapa:"tapa",zonas:[{t:"c",n:4,hc:"hf-50"}]}});
simModulo({id:"cama_base",n:"Base de cama con tablillas",cat:"Dormitorio",ancho:1.4,fondo:1.9,alto:.3,
  dz:function(){return{
    param:[simDzP("e","Grueso de los largueros","l","30"),simDzP("hl","Alto de los largueros","l","200"),simDzP("nt","Tablillas","n","12"),simDzP("et","Grueso de las tablillas","l","18"),simDzP("ep","Grueso de las patas","l","60")],
    piezas:[
      simDzZ("Larguero","2","fo","hl","e","mad",0,0,"Al largo del colchón",{o:"yzx",x:"i*(an-e)",z:"al-hl"}),
      simDzZ("Cabecero y piecero","2","an-2*e","hl","e","mad",0,0,"",{o:"xzy",x:"e",y:"i*(fo-e)",z:"al-hl"}),
      simDzZ("Travesaño central","1","an-2*e","80","e","mad",0,0,"Apoya las tablillas",{o:"xzy",x:"e",y:"(fo-e)/2",z:"al-hl+20"}),
      simDzZ("Tablilla","nt","an-2*e","80","et","mad",0,0,"",{o:"xyz",x:"e",y:"e+20+i*((fo-2*e-120)/max(nt-1,1))",z:"al-et"}),
      simDzZ("Pata","4","al-hl","ep","ep","mad",0,0,"",{o:"zxy",x:"(i-2*floor(i/2))*(an-ep)",y:"floor(i/2)*(fo-ep)",z:"0"})],
    herrajes:[simDzH("Herrajes de cama (par)","2","par","Para unir los largueros con cabecero y piecero"),simDzH("Tornillos para madera","40")],
    materiales:[{k:"mad",n:"Madera sólida (pino, cedro…)"}]}}});
simModulo({id:"cabecera",n:"Cabecera de cama",cat:"Dormitorio",ancho:1.5,fondo:.06,alto:1.1,
  dz:function(){return{
    param:[simDzP("e","Grueso del tablero","l","18"),simDzP("ep","Grueso de las patas","l","60"),simDzP("hp","Alto desde el piso al tablero","l","300")],
    piezas:[
      simDzZ("Tablero de la cabecera","1","al-hp","an-2*ep","e","mel",2,2,"",{o:"zxy",x:"ep",y:"ep-e",z:"hp",ct:"g"}),
      simDzZ("Pata de la cabecera","2","al","ep","ep","mad",0,0,"",{o:"zxy",x:"i*(an-ep)",y:"0",z:"0"})],
    herrajes:[simDzH("Tornillos para madera","16")],materiales:[SIM_M18,{k:"mad",n:"Madera sólida"}]}}});
simModulo({id:"tocador",n:"Tocador con cajón",cat:"Dormitorio",ancho:1,fondo:.45,alto:.75,
  gen:{z:560,legs:true,tapa:"tapa",fondo:false,zonas:[{t:"c",n:1,hc:"hf-40"}]}});
simModulo({id:"baul",n:"Baúl o banca con tapa",cat:"Dormitorio",ancho:1,fondo:.4,alto:.45,
  gen:{z:60,tapa:"",base:true,lid:{n:"Tapa del baúl",nt:"Con bisagras de piano"},zonas:[{t:"h"}],
    hw:[["Bisagra de piano","1","pza","Del largo de la tapa"],["Soporte de la tapa (par)","1","par"]]}});
/* la cama de plataforma con cajones al pie: los cajones salen por el pie de la cama y el tablero del colchón va encima de todo */
simModulo({id:"cama_cajones",n:"Cama con cajones al pie (base de plataforma)",cat:"Dormitorio",ancho:1.4,fondo:1.9,alto:.4,
  dz:function(){
    var ZB="(z+h+(hf-hc+ef)/2)",ZB2="(z+h+(hf-hc-ef)/2)",BX="e+floor(i/2)*(bw+e)+13";
    return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor del fondo del cajón","l","3"),simDzP("z","Alto del zócalo","l","60"),simDzP("h","Holgura de los frentes","l","3"),
      simDzP("nc","Cajones al pie","n","2"),simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("cr","Largo de la corredera","l","min(600,max(250,floor((fo-ef-40)/50)*50))"),
      simDzP("ns","Travesaños de apoyo","n","2"),simDzP("bw","Ancho de cada hueco","l","(an-2*e-(nc-1)*e)/nc"),simDzP("hf","Alto de cada frente","l","al-e-z-2*h"),simDzP("hc","Alto de la caja del cajón","l","hf-50")],
    piezas:[
      simDzZ("Lateral","2","fo","al-e","e","mel",0,1,"",{o:"yzx",x:"i*(an-e)",y:"0",z:"0"}),
      simDzZ("Panel del lado de la cabecera","1","an-2*e","al-e","e","mel",0,0,"Va contra el muro: sin canto",{o:"xzy",x:"e",y:"fo-e",z:"0"}),
      simDzZ("Tapa (apoyo del colchón)","2","fo","an/2","e","mel",1,1,"Dos tableros lado a lado (la lámina mide 122 cm); ventila el colchón",{o:"yxz",x:"i*(an/2)",y:"0",z:"al-e",ct:"g"}),
      simDzZ("Divisor entre cajones","nc-1","al-e-z","cr+20","e","mel",1,0,"",{o:"zyx",x:"e+(i+1)*bw+i*e",y:"0",z:"z"}),
      simDzZ("Panel de fondo de los cajones","1","an-2*e","al-e-z","e","mel",0,0,"",{o:"xzy",x:"e",y:"cr+20",z:"z"}),
      simDzZ("Travesaño de apoyo","ns","an-2*e","100","e","mel",0,0,"Sostiene el tablero del colchón",{o:"xzy",x:"e",y:"cr+20+e+(i+1)*(fo-2*e-cr-20-ns*e)/(ns+1)+i*e",z:"al-e-100"}),
      simDzZ("Zócalo del pie","si(z>0,1,0)","an-2*e","z","e","mel",1,0,"",{o:"xzy",x:"e",y:"50",z:"0"}),
      simDzZ("Frente de cajón","nc","(an-(nc+1)*h)/nc","hf","e","mel",2,2,"Canto en los cuatro lados",{o:"xzy",x:"h+i*((an-(nc+1)*h)/nc+h)",y:"-e",z:"z+h",fr:1,ct:"g"}),
      simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0,"",{o:"yzx",x:BX+"+(i-2*floor(i/2))*(bw-26-ec)",y:"0",z:ZB}),
      simDzZ("Frente y trasera de caja","nc*2","bw-26-2*ec","hc","ec","caja",0,0,"",{o:"xzy",x:BX+"+ec",y:"(i-2*floor(i/2))*(cr-ec)",z:ZB}),
      simDzZ("Fondo de cajón","nc","cr","bw-26","ef","mdf",0,0,"",{o:"yxz",x:"e+i*(bw+e)+13",y:"0",z:ZB2})],
    herrajes:[simDzH("Correderas (par)","nc","par","De 600 mm y de 30 kg o más cada par"),simDzH("Jaladeras","nc"),simDzH("Tornillos para madera","30")],
    materiales:[SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}});
/* la litera: dos camas de tablillas sobre cuatro postes; la de arriba lleva baranda que pasa 16 cm o más sobre un colchón de 15, con una entrada de 50 cm para la escalera (la escalera se arma aparte) */
simModulo({id:"litera",n:"Litera (dos camas con baranda)",cat:"Dormitorio",ancho:1,fondo:2,alto:1.7,
  dz:function(){return{
    param:[simDzP("e","Grueso de los largueros","l","30"),simDzP("hl","Alto de los largueros","l","150"),simDzP("ep","Grueso de los postes","l","60"),simDzP("nt","Tablillas por cama","n","12"),
      simDzP("et","Grueso de las tablillas","l","18"),simDzP("zi","Altura de la cama de abajo","l","250"),simDzP("zs","Altura de la cama de arriba","l","1150"),simDzP("hb","Alto de la baranda","l","230"),simDzP("en","Entrada de la escalera","l","500")],
    piezas:[
      simDzZ("Poste","4","al","ep","ep","mad",0,0,"",{o:"zxy",x:"(i-2*floor(i/2))*(an-ep)",y:"floor(i/2)*(fo-ep)",z:"0"}),
      simDzZ("Larguero","4","fo-2*ep","hl","e","mad",0,0,"Al largo del colchón",{o:"yzx",x:"(i-2*floor(i/2))*(an-e)",y:"ep",z:"zi+floor(i/2)*(zs-zi)"}),
      simDzZ("Cabecero y piecero","4","an-2*ep","hl","e","mad",0,0,"",{o:"xzy",x:"ep",y:"(i-2*floor(i/2))*(fo-e)",z:"zi+floor(i/2)*(zs-zi)"}),
      simDzZ("Listón de apoyo","4","fo-2*ep","30","30","mad",0,0,"Va por dentro del larguero y sostiene las tablillas",{o:"yxz",x:"e+(i-2*floor(i/2))*(an-2*e-30)",y:"ep",z:"zi+floor(i/2)*(zs-zi)+10"}),
      simDzZ("Tablilla","nt*2","an-2*e","80","et","mad",0,0,"",{o:"xyz",x:"e",y:"ep+20+(i-nt*floor(i/nt))*((fo-2*ep-120)/max(nt-1,1))",z:"zi+floor(i/nt)*(zs-zi)+40"}),
      simDzZ("Baranda larga","1","fo-2*ep","hb","18","mad",0,0,"Sube 17 cm sobre un colchón de 15 cm; la regla pide 16 como mínimo",{o:"yzx",x:"an-18",y:"ep",z:"zs+hl"}),
      simDzZ("Baranda con entrada","2","(fo-2*ep-en)/2","hb","18","mad",0,0,"Entre las dos queda la entrada de la escalera",{o:"yzx",x:"0",y:"ep+i*((fo-2*ep-en)/2+en)",z:"zs+hl"}),
      simDzZ("Baranda de extremo","2","an-2*ep","hb","18","mad",0,0,"",{o:"xzy",x:"ep",y:"i*(fo-18)",z:"zs+hl"})],
    herrajes:[simDzH("Pernos largos M8 con tuerca","16","pza","Para unir largueros y cabeceros con los postes"),simDzH("Tornillos para madera","60"),simDzH("Escalera para litera","1","pza","Pieza aparte: se fija a la baranda en la entrada; peldaños a 25 cm"),simDzH("Colchón individual de 90 × 190","2","pza","Hasta 15 cm de grueso: la baranda se calcula para ese grueso")],
    materiales:[{k:"mad",n:"Madera sólida (pino, cedro…)"}]}}});
/* la cuna: cuatro postes, barrotes por los cuatro lados con un hueco de 55 mm como máximo (la regla de seguridad es de 60) y tablillas para el colchón de 120 × 60 */
simModulo({id:"cuna",n:"Cuna de barrotes (colchón de 120 × 60)",cat:"Dormitorio",ancho:.7,fondo:1.3,alto:1,
  dz:function(){return{
    param:[simDzP("ep","Grueso de los postes","l","40"),simDzP("er","Grueso de las barandas","l","30"),simDzP("eb","Grueso de los barrotes","l","20"),simDzP("hr","Alto de las barandas","l","60"),
      simDzP("hm","Altura del colchón al piso","l","240"),simDzP("gm","Hueco máximo entre barrotes","l","55"),simDzP("nl","Barrotes por lado largo","n","ceil((fo-2*ep-gm)/(eb+gm))"),
      simDzP("nc","Barrotes por lado corto","n","ceil((an-2*ep-gm)/(eb+gm))"),simDzP("gl","Hueco entre barrotes largos","l","(fo-2*ep-nl*eb)/(nl+1)"),simDzP("gc","Hueco entre barrotes cortos","l","(an-2*ep-nc*eb)/(nc+1)"),
      simDzP("nt","Tablillas del colchón","n","10"),simDzP("et","Grueso de las tablillas","l","18")],
    piezas:[
      simDzZ("Poste","4","al","ep","ep","mad",0,0,"Bordes redondeados y lijados; sin adornos que se puedan desprender",{o:"zxy",x:"(i-2*floor(i/2))*(an-ep)",y:"floor(i/2)*(fo-ep)",z:"0"}),
      simDzZ("Baranda superior larga","2","fo-2*ep","hr","er","mad",0,0,"",{o:"yzx",x:"i*(an-er)",y:"ep",z:"al-hr"}),
      simDzZ("Larguero inferior largo","2","fo-2*ep","hr","er","mad",0,0,"",{o:"yzx",x:"i*(an-er)",y:"ep",z:"hm-hr"}),
      simDzZ("Barrote largo","nl*2","al-hr-hm","eb","eb","mad",0,0,"Entre barrotes: máximo 6 cm (por seguridad); no los separes más",{o:"zxy",x:"floor(i/nl)*(an-er)+(er-eb)/2",y:"ep+(i-nl*floor(i/nl)+1)*gl+(i-nl*floor(i/nl))*eb",z:"hm"}),
      simDzZ("Baranda superior corta","2","an-2*ep","hr","er","mad",0,0,"",{o:"xzy",x:"ep",y:"i*(fo-er)",z:"al-hr"}),
      simDzZ("Larguero inferior corto","2","an-2*ep","hr","er","mad",0,0,"",{o:"xzy",x:"ep",y:"i*(fo-er)",z:"hm-hr"}),
      simDzZ("Barrote corto","nc*2","al-hr-hm","eb","eb","mad",0,0,"Entre barrotes: máximo 6 cm (por seguridad); no los separes más",{o:"zxy",x:"ep+(i-nc*floor(i/nc)+1)*gc+(i-nc*floor(i/nc))*eb",y:"floor(i/nc)*(fo-er)+(er-eb)/2",z:"hm"}),
      simDzZ("Listón de apoyo","2","fo-2*ep","30","30","mad",0,0,"Por dentro del larguero, sostiene las tablillas",{o:"yxz",x:"er+i*(an-2*er-30)",y:"ep",z:"hm-et-30"}),
      simDzZ("Tablilla del colchón","nt","an-2*er","80","et","mad",0,0,"",{o:"xyz",x:"er",y:"ep+20+i*((fo-2*ep-120)/max(nt-1,1))",z:"hm-et"})],
    herrajes:[simDzH("Tornillos para madera","80","pza","Con tarugo o tapón de madera sobre la cabeza"),simDzH("Barniz o pintura no tóxica","1","pza","Apta para juguetes; sin plomo y sin bordes vivos"),
      simDzH("Colchón de cuna de 120 × 60","1","pza","Que no deje más de 2 cm de hueco con los barrotes")],
    materiales:[{k:"mad",n:"Madera sólida (pino, cedro…)"}]}}});
/* ---------- SALA Y COMEDOR ---------- */
simModulo({id:"librero_puertas",n:"Librero con puertas abajo",cat:"Sala y comedor",ancho:.9,fondo:.35,alto:1.8,
  gen:{z:80,tapa:"tapa",zonas:[{t:"p",n:2,hz:650,r:1},{t:"h",r:3}]}});
simModulo({id:"aparador",n:"Aparador o buffet",cat:"Sala y comedor",ancho:1.6,fondo:.45,alto:.85,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:"si(an>1400,4,3)",hz:600,nd:"n1-1"},{t:"c",n:1,hc:"hf-40"}]}});
simModulo({id:"vitrina",n:"Vitrina",cat:"Sala y comedor",ancho:.9,fondo:.4,alto:1.8,
  gen:{z:80,tapa:"tapa",zonas:[{t:"p",n:2,hz:600},{t:"v",n:2,r:3}]}});
simModulo({id:"estanteria",n:"Estantería abierta (exhibición)",cat:"Sala y comedor",ancho:1,fondo:.4,alto:2,
  gen:{z:80,tapa:"tapa",zonas:[{t:"h",r:5}]}});
simModulo({id:"banca_entrada",n:"Banca de entrada (con zapatera)",cat:"Sala y comedor",ancho:1,fondo:.35,alto:.45,
  gen:{z:60,tapa:"",base:true,lid:{n:"Asiento"},zonas:[{t:"h",r:1}]}});
simModulo({id:"consola",n:"Consola de entrada",cat:"Sala y comedor",ancho:1,fondo:.3,alto:.8,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("er","Alto de los travesaños","l","80")],
    piezas:[
      simDzZ("Tapa","1","an","fo","e","tab",2,2,"",{o:"xyz",z:"al-e",ct:"g"}),
      simDzZ("Costado","2","al-e","fo-20","e","mel",1,0,"",{o:"zyx",x:"30+i*(an-60-e)",y:"10",z:"0"}),
      simDzZ("Repisa baja","1","an-60-2*e","fo-20","e","mel",1,0,"",{o:"xyz",x:"30+e",y:"10",z:"200"}),
      simDzZ("Travesaño de atrás","1","an-60-2*e","er","e","mel",0,0,"",{o:"xzy",x:"30+e",y:"fo-10-e",z:"al-e-er"})],
    herrajes:[simDzH("Escuadras o tornillos de unión","8"),simDzH("Patas niveladoras","4")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},SIM_M18]}}});
simModulo({id:"mesa_centro",n:"Mesa de centro",cat:"Sala y comedor",ancho:1,fondo:.55,alto:.4,
  dz:function(){return{
    param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("ep","Grueso de las patas","l","50"),simDzP("er","Espesor de los travesaños","l","20"),simDzP("zr","Altura de la repisa baja","l","120")],
    piezas:[
      simDzZ("Tapa","1","an","fo","et","tab",2,2,"",{o:"xyz",z:"al-et",ct:"g"}),
      simDzZ("Pata","4","al-et","ep","ep","mad",0,0,"",{o:"zxy",x:"50+(i-2*floor(i/2))*(an-ep-100)",y:"50+floor(i/2)*(fo-ep-100)",z:"0"}),
      simDzZ("Travesaño largo","2","an-2*ep-100","70","er","mad",0,0,"",{o:"xzy",x:"50+ep",y:"50+i*(fo-ep-100)+(ep-er)/2",z:"al-et-70"}),
      simDzZ("Travesaño corto","2","fo-2*ep-100","70","er","mad",0,0,"",{o:"yzx",x:"50+(ep-er)/2+i*(an-ep-100)",y:"50+ep",z:"al-et-70"}),
      simDzZ("Repisa baja","1","an-2*ep-100","fo-2*ep-100","et","tab",2,2,"",{o:"xyz",x:"50+ep",y:"50+ep",z:"zr"})],
    herrajes:[simDzH("Escuadras o tornillos de unión","8")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},{k:"mad",n:"Madera"}]}}});
simModulo({id:"mesa_comedor",n:"Mesa de comedor (6 personas)",cat:"Sala y comedor",ancho:1.6,fondo:.9,alto:.75,
  dz:function(){return simTplDz("mesa")}});
simModulo({id:"mueble_tv_puertas",n:"Mueble de TV con puertas",cat:"Sala y comedor",ancho:1.8,fondo:.4,alto:.55,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:"si(an>1600,4,2)",nd:"n1/2-1"}]}});
/* el panel de TV: un tablero contra la pared (en partes si pasa de 122 cm) con un mueble colgado abajo, con puertas */
simModulo({id:"panel_tv",n:"Panel de TV con mueble flotante",cat:"Sala y comedor",ancho:1.8,fondo:.35,alto:1.2,col:1,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ep","Grueso del panel de pared","l","18"),simDzP("hc","Alto del mueble flotante","l","350"),simDzP("h","Holgura de las puertas","l","3"),
      simDzP("np","Puertas","n","si(an>1500,3,2)"),simDzP("nd","Divisores verticales","n","np-1"),simDzP("npn","Partes del panel","n","ceil(an/1200)")],
    piezas:[
      simDzZ("Panel de pared","npn","al","an/npn","ep","mel",2,2,"Se cuelga con herrajes ocultos; el soporte del TV va a un taco de pared",{o:"zxy",x:"i*(an/npn)",y:"fo-ep",z:"0",ct:"g"}),
      simDzZ("Lateral del mueble","2","hc","fo-ep","e","mel",1,0,"",{o:"zyx",x:"i*(an-e)",y:"0",z:"0"}),
      simDzZ("Base del mueble","1","an-2*e","fo-ep","e","mel",1,0,"",{o:"xyz",x:"e",y:"0",z:"0"}),
      simDzZ("Tapa del mueble","1","an-2*e","fo-ep","e","mel",1,0,"",{o:"xyz",x:"e",y:"0",z:"hc-e"}),
      simDzZ("Divisor","nd","hc-2*e","fo-ep","e","mel",1,0,"",{o:"zyx",x:"e+(i+1)*(an-2*e-nd*e)/(nd+1)+i*e",y:"0",z:"e"}),
      simDzZ("Puerta","np","hc-2*h","(an-(np+1)*h)/np","e","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"h+i*((an-(np+1)*h)/np+h)",y:"-e",z:"h",fr:1,ct:"g",bs:simBisF("hc-2*h")})],
    herrajes:[simDzH("Bisagras","np*"+simBisF("hc-2*h")),simDzH("Jaladeras o sistema push","np"),simDzH("Herrajes ocultos para colgar (par)","2","par","Del mueble flotante: de 40 kg o más cada uno"),
      simDzH("Soporte de pared para el televisor","1","pza","Según el modelo del TV; atornilla a taco o a un perfil"),simDzH("Pasacables","2"),simDzH("Tacos y tornillos para la pared","8")],
    materiales:[SIM_M18]}}});
/* el perchero de entrada: un tablero contra la pared con una repisa arriba y ganchos repartidos */
simModulo({id:"perchero_pared",n:"Perchero de pared con repisa",cat:"Sala y comedor",ancho:1,fondo:.22,alto:.3,col:1,
  dz:function(){return{
    param:[simDzP("e","Espesor del tablero","l","18"),simDzP("ng","Ganchos","n","max(2,floor(an/200))")],
    piezas:[
      simDzZ("Tablero del perchero","1","an","al-e","e","mel",2,2,"",{o:"xzy",x:"0",y:"fo-e",z:"0",ct:"g"}),
      simDzZ("Repisa","1","an","fo","e","mel",2,2,"",{o:"xyz",x:"0",y:"0",z:"al-e",ct:"g"})],
    herrajes:[simDzH("Ganchos o colgadores","ng","pza","Repartidos parejo; deja 10 cm en las orillas"),simDzH("Tacos y tornillos para la pared","4","pza","Cargan abrigos y mochilas: tacos fijos al muro")],
    materiales:[SIM_M18]}}});
/* ---------- BAÑO ---------- */
simModulo({id:"bano_colgado",n:"Mueble de baño colgado (con cajón)",cat:"Baño",ancho:.6,fondo:.46,alto:.5,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"c",n:2,hc:"hf-40"}],hw:[["Escuadras para colgar (par)","1","par","Para cargar el lavamanos"]]}});
simModulo({id:"botiquin",n:"Botiquín con espejo",cat:"Baño",ancho:.6,fondo:.15,alto:.7,col:1,
  gen:{z:0,col:1,tapa:"tapa",zonas:[{t:"p",n:1,r:2}],mats:[SIM_ESP],hw:[["Espejo de 4 mm (a la medida de la puerta)","1","pza"]]}});
simModulo({id:"columna_bano",n:"Columna de baño",cat:"Baño",ancho:.35,fondo:.3,alto:1.5,
  gen:{z:100,tapa:"tapa",zonas:[{t:"p",n:1,r:3}]}});
/* ---------- OFICINA ---------- */
simModulo({id:"archivero",n:"Archivero de tres cajones",cat:"Oficina",ancho:.45,fondo:.6,alto:1.05,
  gen:{z:60,tapa:"tapa",zonas:[{t:"c",n:3,hc:"hf-50"}],hw:[["Correderas de archivo (par)","3","par","Con riel para carpetas colgantes"]]}});
simModulo({id:"cajonera_movil",n:"Cajonera móvil (con ruedas)",cat:"Oficina",ancho:.4,fondo:.5,alto:.58,
  gen:{z:0,tapa:"tapa",zonas:[{t:"c",n:3,hc:"hf-40"}],hw:[["Ruedas giratorias (una con freno)","4","pza"]]}});
simModulo({id:"escritorio_cajonera",n:"Escritorio con cajonera",cat:"Oficina",ancho:1.4,fondo:.6,alto:.75,
  dz:function(){return{
    param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("wc","Ancho de la cajonera","l","min(450,an/3)"),
      simDzP("nc","Cajones","n","3"),simDzP("h","Holgura entre frentes","l","3"),simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("hc","Alto de la caja del cajón","l","120"),simDzP("cr","Largo de la corredera","l","max(250,floor((fo-ef-80)/50)*50)"),
      simDzP("hc0","Alto del cuerpo de la cajonera","l","al-et"),simDzP("hf","Alto de cada frente","l","(hc0-(nc+1)*h)/nc")],
    piezas:[
      simDzZ("Tapa","1","an","fo","et","tab",2,2,"",{o:"xyz",z:"al-et",ct:"g"}),
      simDzZ("Panel del lado libre","1","hc0","fo-40","e","mel",1,0,"",{o:"zyx",x:"an-e-30",y:"20",z:"0"}),
      simDzZ("Lateral de la cajonera","2","hc0","fo-ef-40","e","mel",1,0,"",{o:"zyx",x:"30+i*(wc-e)",y:"20",z:"0"}),
      simDzZ("Base de la cajonera","1","wc-2*e","fo-ef-40","e","mel",1,0,"",{o:"xyz",x:"30+e",y:"20",z:"0"}),
      simDzZ("Fondo de la cajonera","1","hc0","wc","ef","mdf",0,0,"",{o:"zxy",x:"30",y:"fo-20-ef",z:"0"}),
      simDzZ("Faldón trasero","1","an-wc-e-60-e","200","e","mel",0,0,"",{o:"xzy",x:"30+wc",y:"fo-20-e",z:"al-et-200"}),
      simDzZ("Frente de cajón","nc","wc-2*h","hf","e","mel",2,2,"",{o:"xzy",x:"30+h",y:"-e+20",z:"h+i*(hf+h)",fr:1,ct:"g"}),
      simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0,"",{o:"yzx",x:"30+e+13+(i-2*floor(i/2))*(wc-2*e-26-ec)",y:"20",z:"h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"}),
      simDzZ("Frente y trasera de caja","nc*2","wc-2*e-26-2*ec","hc","ec","caja",0,0,"",{o:"xzy",x:"30+e+13+ec",y:"20+(i-2*floor(i/2))*(cr-ec)",z:"h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"}),
      simDzZ("Fondo de cajón","nc","cr","wc-2*e-26","ef","mdf",0,0,"",{o:"yxz",x:"30+e+13",y:"20",z:"h+i*(hf+h)+(hf-hc-ef)/2"})],
    herrajes:[simDzH("Correderas (par)","nc","par"),simDzH("Jaladeras","nc"),simDzH("Pasacables","1"),simDzH("Patas niveladoras","4")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}});
simModulo({id:"escritorio_l",n:"Escritorio en L",cat:"Oficina",ancho:1.6,fondo:1.4,alto:.75,
  dz:function(){return{
    param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("e","Espesor de los laterales","l","18"),simDzP("pr","Profundidad de cada ala","l","600"),simDzP("hf","Alto del faldón","l","200")],
    piezas:[
      simDzZ("Tapa del ala larga","1","an","pr","et","tab",2,2,"",{o:"xyz",x:"0",y:"fo-pr",z:"al-et",ct:"g"}),
      simDzZ("Tapa del ala corta","1","fo-pr","pr","et","tab",2,2,"",{o:"yxz",x:"an-pr",y:"0",z:"al-et",ct:"g"}),
      simDzZ("Panel del extremo largo","1","al-et","pr-40","e","mel",1,0,"",{o:"zyx",x:"30",y:"fo-pr+20",z:"0"}),
      simDzZ("Panel del extremo corto","1","al-et","pr-40","e","mel",1,0,"",{o:"zxy",x:"an-pr+20",y:"20",z:"0"}),
      simDzZ("Panel de la esquina","1","al-et","pr-40","e","mel",1,0,"",{o:"zyx",x:"an-e-30",y:"fo-pr+20",z:"0"}),
      simDzZ("Faldón del ala larga","1","an-60-2*e","hf","e","mel",0,0,"",{o:"xzy",x:"30+e",y:"fo-20-e",z:"al-et-hf"}),
      simDzZ("Faldón del ala corta","1","fo-pr-40-e","hf","e","mel",0,0,"",{o:"yzx",x:"an-20-e",y:"20+e",z:"al-et-hf"})],
    herrajes:[simDzH("Escuadras o tornillos de unión","16"),simDzH("Pasacables","2"),simDzH("Patas niveladoras","6")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},SIM_M18]}}});
/* los muebles en L: el brazo largo va atrás y el corto a la derecha; en el plano se puede cambiar de lado (botones Izquierda / Derecha) y girar */
simModulo({id:"mesa_l",n:"Mesa en L (con patas)",cat:"Oficina",ancho:1.6,fondo:1.4,alto:.75,
  dz:function(){return{
    param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("ep","Grueso de las patas","l","50"),simDzP("er","Espesor de los travesaños","l","20"),simDzP("pr","Profundidad de cada ala","l","600"),simDzP("hr","Alto de los travesaños","l","90")],
    piezas:[
      simDzZ("Tapa del ala larga","1","an","pr","et","tab",2,2,"",{o:"xyz",x:"0",y:"fo-pr",z:"al-et",ct:"g"}),
      simDzZ("Tapa del ala corta","1","fo-pr","pr","et","tab",2,2,"",{o:"yxz",x:"an-pr",y:"0",z:"al-et",ct:"g"}),
      simDzZ("Pata","6","al-et","ep","ep","mad",0,0,"Una en cada esquina de la L",{o:"zxy",x:"si(i==0,30,si(i<3,an-30-ep,si(i<5,an-pr+30,30)))",y:"si(i<2,fo-30-ep,si(i<4,30,fo-pr+30))",z:"0"}),
      simDzZ("Travesaño del fondo","1","an-60-2*ep","hr","er","mad",0,0,"",{o:"xzy",x:"30+ep",y:"fo-30-ep+(ep-er)/2",z:"al-et-hr"}),
      simDzZ("Travesaño del lado derecho","1","fo-60-2*ep","hr","er","mad",0,0,"",{o:"yzx",x:"an-30-ep+(ep-er)/2",y:"30+ep",z:"al-et-hr"}),
      simDzZ("Travesaño del frente del ala corta","1","pr-60-2*ep","hr","er","mad",0,0,"",{o:"xzy",x:"an-pr+30+ep",y:"30+(ep-er)/2",z:"al-et-hr"}),
      simDzZ("Travesaño de adentro del ala corta","1","fo-pr-ep","hr","er","mad",0,0,"",{o:"yzx",x:"an-pr+30+(ep-er)/2",y:"30+ep",z:"al-et-hr"}),
      simDzZ("Travesaño del frente del ala larga","1","an-pr-ep","hr","er","mad",0,0,"",{o:"xzy",x:"30+ep",y:"fo-pr+30+(ep-er)/2",z:"al-et-hr"}),
      simDzZ("Travesaño del extremo","1","pr-60-2*ep","hr","er","mad",0,0,"",{o:"yzx",x:"30+(ep-er)/2",y:"fo-pr+30+ep",z:"al-et-hr"})],
    herrajes:[simDzH("Escuadras o tornillos de unión","24"),simDzH("Patas niveladoras","6")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},{k:"mad",n:"Madera"}]}}});
simModulo({id:"escritorio_l_cajonera",n:"Escritorio L con gavetas",cat:"Oficina",ancho:1.6,fondo:1.4,alto:.75,
  dz:function(){return{
    param:[simDzP("et","Espesor de la tapa","l","25"),simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("pr","Profundidad de cada ala","l","600"),simDzP("hfa","Alto del faldón","l","200"),
      simDzP("wc","Ancho de la cajonera","l","min(450,an/3)"),simDzP("nc","Cajones","n","3"),simDzP("h","Holgura entre frentes","l","3"),simDzP("ec","Espesor de la caja del cajón","l","15"),simDzP("hc","Alto de la caja del cajón","l","120"),simDzP("cr","Largo de la corredera","l","max(250,floor((pr-ef-80)/50)*50)"),
      simDzP("hc0","Alto del cuerpo de la cajonera","l","al-et"),simDzP("hf","Alto de cada frente","l","(hc0-(nc+1)*h)/nc")],
    piezas:[
      simDzZ("Tapa del ala larga","1","an","pr","et","tab",2,2,"",{o:"xyz",x:"0",y:"fo-pr",z:"al-et",ct:"g"}),
      simDzZ("Tapa del ala corta","1","fo-pr","pr","et","tab",2,2,"",{o:"yxz",x:"an-pr",y:"0",z:"al-et",ct:"g"}),
      simDzZ("Lateral de la cajonera","2","hc0","pr-ef-40","e","mel",1,0,"",{o:"zyx",x:"30+i*(wc-e)",y:"fo-pr+20",z:"0"}),
      simDzZ("Base de la cajonera","1","wc-2*e","pr-ef-40","e","mel",1,0,"",{o:"xyz",x:"30+e",y:"fo-pr+20",z:"0"}),
      simDzZ("Fondo de la cajonera","1","hc0","wc","ef","mdf",0,0,"",{o:"zxy",x:"30",y:"fo-20-ef",z:"0"}),
      simDzZ("Panel del extremo corto","1","al-et","pr-40","e","mel",1,0,"",{o:"zxy",x:"an-pr+20",y:"20",z:"0"}),
      simDzZ("Panel de la esquina","1","al-et","pr-40","e","mel",1,0,"",{o:"zyx",x:"an-e-30",y:"fo-pr+20",z:"0"}),
      simDzZ("Faldón del ala larga","1","an-60-wc-e","hfa","e","mel",0,0,"",{o:"xzy",x:"30+wc",y:"fo-20-e",z:"al-et-hfa"}),
      simDzZ("Faldón del ala corta","1","fo-pr-40-e","hfa","e","mel",0,0,"",{o:"yzx",x:"an-20-e",y:"20+e",z:"al-et-hfa"}),
      simDzZ("Frente de cajón","nc","wc-2*h","hf","e","mel",2,2,"",{o:"xzy",x:"30+h",y:"fo-pr+20-e",z:"h+i*(hf+h)",fr:1,ct:"g"}),
      simDzZ("Costado de cajón","nc*2","cr","hc","ec","caja",0,0,"",{o:"yzx",x:"30+e+13+(i-2*floor(i/2))*(wc-2*e-26-ec)",y:"fo-pr+20",z:"h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"}),
      simDzZ("Frente y trasera de caja","nc*2","wc-2*e-26-2*ec","hc","ec","caja",0,0,"",{o:"xzy",x:"30+e+13+ec",y:"fo-pr+20+(i-2*floor(i/2))*(cr-ec)",z:"h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"}),
      simDzZ("Fondo de cajón","nc","cr","wc-2*e-26","ef","mdf",0,0,"",{o:"yxz",x:"30+e+13",y:"fo-pr+20",z:"h+i*(hf+h)+(hf-hc-ef)/2"})],
    herrajes:[simDzH("Correderas (par)","nc","par"),simDzH("Jaladeras","nc"),simDzH("Escuadras o tornillos de unión","16"),simDzH("Pasacables","2"),simDzH("Patas niveladoras","6")],
    materiales:[{k:"tab",n:"Tablero de la tapa",h:[2440,1220]},SIM_M18,SIM_M6,{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}]}}});
/* ---------- COMERCIO ---------- */
simModulo({id:"mostrador",n:"Mostrador de atención",cat:"Comercio",ancho:1.5,fondo:.6,alto:1.05,
  dz:function(){return{
    param:[simDzP("et","Espesor de las tapas","l","30"),simDzP("e","Espesor del tablero","l","18"),simDzP("ef","Espesor de la trasera","l","3"),simDzP("hm","Alto de la tapa de trabajo","l","750"),simDzP("vu","Fondo de la tapa alta","l","250"),simDzP("z","Altura del zócalo","l","100")],
    piezas:[
      simDzZ("Tapa alta (atención)","1","an","vu","et","tab",2,2,"El cliente se apoya aquí",{o:"xyz",x:"0",y:"0",z:"al-et",ct:"g"}),
      simDzZ("Tapa baja (trabajo)","1","an-2*e","fo-vu-ef","et","tab",2,2,"",{o:"xyz",x:"e",y:"vu",z:"hm-et",ct:"g"}),
      simDzZ("Lateral","2","al-et-z","fo-ef","e","mel",1,0,"",{o:"zyx",x:"i*(an-e)",y:"0",z:"z"}),
      simDzZ("Panel del frente","1","al-et-z","an-2*e","e","mel",1,0,"",{o:"zxy",x:"e",y:"0",z:"z"}),
      simDzZ("Fondo","1","hm-et-z","an","ef","mdf",0,0,"",{o:"zxy",x:"0",y:"fo-ef",z:"z"}),
      simDzZ("Zócalo","si(z>0,1,0)","an","z","e","mel",1,0,"",{o:"xzy",x:"0",y:"50",z:"0"}),
      simDzZ("Repisa de trabajo","1","an-2*e-2","fo-vu-ef-20","e","mel",1,0,"",{o:"xyz",x:"e+1",y:"vu+10",z:"250"})],
    herrajes:[simDzH("Patas niveladoras","si(z>0,si(an>900,6,4),0)"),simDzH("Pasacables","1")],
    materiales:[{k:"tab",n:"Tablero de las tapas",h:[2440,1220]},SIM_M18,SIM_M6]}}});

/* ---------- PUERTAS Y MARCOS ----------
   Medidas de Guatemala: hoja de 0.90 × 2.10 m y 35 mm de grueso; marco de madera con jambas de 30 mm, topes de 10 × 30 mm y tapajuntas de 12 × 70 mm.
   En el marco y en la puerta completa el ancho y el alto del módulo son los de afuera de todo (marco y tapajuntas); la hoja se calcula. En las hojas solas
   (lisa, de tambor, de tablero, con vidrio) las medidas del módulo son las de la hoja: ancho, grueso (fondo) y alto. Las piezas de la hoja llevan «frente»
   (fr) para poder verlas transparentes y ver el marco por detrás. */
var SIM_PTA={k:"pta",n:"Tablero de la puerta",h:[2440,1220]},SIM_HDF={k:"hdf",n:"HDF de 4 mm (caras de la puerta)",h:[2440,1220]},SIM_PAN={k:"pan",n:"Tablero de los paneles",h:[2440,1220]},
    SIM_MDF18={k:"mdf18",n:"MDF de 18 mm (para pintar)",h:[2440,1220]},SIM_VID={k:"vid",n:"Vidrio"},SIM_ALU={k:"alu",n:"Riel y guías de aluminio"};
function simPL(k,n,v){return simDzP(k,n,"l",v)}
/* el marco: dos jambas, el cabezal y los topes donde se apoya la hoja. Usa cv (lo que sobra el tapajuntas), cd (grueso del tapajuntas), mo (fondo de la jamba), ej, et, tq y tw */
function simMarcoPz(){return[
  simDzZ("Jamba","2","al-cv","mo","ej","mad",0,0,"Va desde abajo hasta arriba del cabezal",{o:"zyx",x:"cv+i*(an-2*cv-ej)",y:"cd",z:"0"}),
  simDzZ("Cabezal","1","an-2*cv-2*ej","mo","ej","mad",0,0,"Va entre las dos jambas",{o:"xyz",x:"cv+ej",y:"cd",z:"al-cv-ej"}),
  simDzZ("Tope vertical","2","al-cv-ej","tw","tq","mad",0,0,"Listón donde la hoja se detiene al cerrar",{o:"zxy",x:"cv+ej+i*(an-2*cv-2*ej-tw)",y:"cd+et",z:"0"}),
  simDzZ("Tope superior","1","an-2*cv-2*ej-2*tw","tw","tq","mad",0,0,"",{o:"xzy",x:"cv+ej+tw",y:"cd+et",z:"al-cv-ej-tw"})]}
/* los tapajuntas de las dos caras de la pared (con tj = 0 no salen) */
function simCasPz(){return[
  simDzZ("Tapajuntas vertical","si(tj>0,4,0)","al-tj","tj","tt","mad",0,0,"Dos por cada cara de la pared",{o:"zxy",x:"(i-2*floor(i/2))*(an-tj)",y:"floor(i/2)*(fo-tt)",z:"0"}),
  simDzZ("Tapajuntas superior","si(tj>0,2,0)","an","tj","tt","mad",0,0,"Cortes a 45° en las esquinas (inglete)",{o:"xzy",x:"0",y:"i*(fo-tt)",z:"al-tj"})]}
function simParMarco(){return[simPL("ej","Grueso de las jambas","30"),simPL("et","Grueso de la hoja que lleva","35"),simPL("tq","Grueso de los topes","10"),simPL("tw","Ancho de los topes","30")]}
var SIM_HW_PTA=[["Bisagras","si(al>2200,4,3)","pza","De 3½ × 3½ pulgadas; la de arriba y la de abajo a 20 cm del borde"],["Cerradura o chapa","1"],["Tope de puerta","1","pza","En el piso o en la pared"]];

simModulo({id:"puerta_completa",n:"Puerta completa (hoja, marco, tapajuntas y herrajes)",cat:"Puertas y marcos",ancho:1.046,fondo:.084,alto:2.183,
  dz:function(){return{
    param:simParMarco().concat([simPL("hl","Holgura de la hoja","3"),simPL("pz","Luz bajo la hoja","10"),simPL("tj","Ancho de los tapajuntas (0 = sin ellos)","70"),simPL("tt","Grueso de los tapajuntas","12"),
      simPL("cv","Lo que el tapajuntas sobresale de la jamba","si(tj>ej,tj-ej,0)"),simPL("cd","Grueso del tapajuntas por cada cara","si(tj>0,tt,0)"),simPL("mo","Fondo de las jambas (grueso de la pared)","fo-2*cd"),
      simPL("hn","Ancho de la hoja","an-2*(cv+ej+hl)"),simPL("hh","Alto de la hoja","al-cv-ej-hl-pz")]),
    piezas:[simDzZ("Hoja de la puerta","1","hh","hn","et","pta",2,2,"Canto en los cuatro lados",{o:"zxy",x:"cv+ej+hl",y:"cd",z:"pz",fr:1,ct:"g",bs:"si(hh>2200,4,3)"})].concat(simMarcoPz(),simCasPz()),
    herrajes:SIM_HW_PTA.map(function(h){return simDzH(h[0],h[1],h[2],h[3])}).concat([simDzH("Tornillos con taquete para fijar el marco","8"),simDzH("Cuñas de madera para plomear el marco","8"),
      simDzH("Espuma de poliuretano","1","lata","Rellena entre el marco y la pared")]),
    materiales:[SIM_PTA,SIM_MAD]}}});
simModulo({id:"marco_puerta",n:"Marco de puerta de madera (jambas, cabezal y topes)",cat:"Puertas y marcos",ancho:.966,fondo:.06,alto:2.143,
  dz:function(){return{
    param:simParMarco().concat([simPL("cv","Tapajuntas que sobresale (sin tapajuntas: 0)","0"),simPL("cd","Grueso del tapajuntas (sin tapajuntas: 0)","0"),simPL("mo","Fondo de las jambas","fo-2*cd")]),
    piezas:simMarcoPz(),
    herrajes:[simDzH("Tornillos con taquete para fijar el marco","8"),simDzH("Cuñas de madera para plomear el marco","8"),simDzH("Espuma de poliuretano","1","lata")],
    materiales:[SIM_MAD]}}});
simModulo({id:"tapajuntas_puerta",n:"Tapajuntas de puerta (un lado de la pared)",cat:"Puertas y marcos",ancho:1.046,fondo:.012,alto:2.183,
  dz:function(){return{
    param:[simPL("tj","Ancho del tapajuntas","70")],
    piezas:[simDzZ("Tapajuntas vertical","2","al-tj","tj","fo","mad",0,0,"Se necesita un juego por cada cara de la pared",{o:"zxy",x:"i*(an-tj)",y:"0",z:"0"}),
      simDzZ("Tapajuntas superior","1","an","tj","fo","mad",0,0,"Cortes a 45° en las esquinas (inglete)",{o:"xzy",x:"0",y:"0",z:"al-tj"})],
    herrajes:[],materiales:[SIM_MAD]}}});
simModulo({id:"puerta_lisa",n:"Puerta lisa (hoja sola)",cat:"Puertas y marcos",ancho:.9,fondo:.035,alto:2.1,
  dz:function(){return{
    param:[],
    piezas:[simDzZ("Hoja de la puerta","1","al","an","fo","pta",2,2,"Canto en los cuatro lados",{o:"zxy",x:"0",y:"0",z:"0",fr:1,ct:"g",bs:"si(al>2200,4,3)"})],
    herrajes:SIM_HW_PTA.map(function(h){return simDzH(h[0],h[1],h[2],h[3])}),
    materiales:[SIM_PTA]}}});
simModulo({id:"puerta_tambor",n:"Puerta de tambor (bastidor y dos caras de HDF)",cat:"Puertas y marcos",ancho:.9,fondo:.035,alto:2.1,
  dz:function(){return{
    param:[simPL("ec","Grueso de cada cara de HDF","4"),simPL("ba","Ancho del bastidor","40"),simPL("eb","Grueso de la madera del bastidor","fo-2*ec")],
    piezas:[
      simDzZ("Cara de HDF","2","al","an","ec","hdf",0,0,"Se pega con cola por los dos lados",{o:"zxy",x:"0",y:"i*(fo-ec)",z:"0",fr:1}),
      simDzZ("Larguero","2","al","ba","eb","mad",0,0,"",{o:"zxy",x:"i*(an-ba)",y:"ec",z:"0",fr:1}),
      simDzZ("Travesaño","2","an-2*ba","ba","eb","mad",0,0,"Arriba y abajo",{o:"xzy",x:"ba",y:"ec",z:"i*(al-ba)",fr:1}),
      simDzZ("Refuerzo de la cerradura","1","150","200","eb","mad",0,0,"Donde va la chapa, a 90 cm del piso",{o:"xzy",x:"an-ba-150",y:"ec",z:"900",fr:1}),
      simDzZ("Refuerzo de bisagra","3","120","150","eb","mad",0,0,"Del lado de las bisagras",{o:"xzy",x:"ba",y:"ec",z:"si(i==0,150,si(i==1,al/2-75,al-300))",fr:1})],
    herrajes:SIM_HW_PTA.map(function(h){return simDzH(h[0],h[1],h[2],h[3])}).concat([simDzH("Panal o cartón corrugado de relleno","1","pza","Va dentro del bastidor"),simDzH("Cola blanca para madera","1","pza")]),
    materiales:[SIM_MAD,SIM_HDF]}}});
simModulo({id:"puerta_tablero",n:"Puerta de tablero (marco y dos paneles)",cat:"Puertas y marcos",ancho:.9,fondo:.035,alto:2.1,
  dz:function(){return{
    param:[simPL("ba","Ancho de los largueros","100"),simPL("bt","Ancho del travesaño de arriba","100"),simPL("bb","Ancho del travesaño de abajo","200"),simPL("bm","Ancho del travesaño del medio","120"),
      simPL("pg","Lo que el panel entra en la ranura","10"),simPL("ep","Grueso de los paneles","12"),simPL("oh","Alto visible de cada panel","(al-bb-bt-bm)/2")],
    piezas:[
      simDzZ("Larguero","2","al","ba","fo","mad",0,0,"",{o:"zxy",x:"i*(an-ba)",y:"0",z:"0",fr:1}),
      simDzZ("Travesaño superior","1","an-2*ba","bt","fo","mad",0,0,"Con ranura para el panel",{o:"xzy",x:"ba",y:"0",z:"al-bt",fr:1}),
      simDzZ("Travesaño medio","1","an-2*ba","bm","fo","mad",0,0,"Con ranura arriba y abajo",{o:"xzy",x:"ba",y:"0",z:"bb+oh",fr:1}),
      simDzZ("Travesaño inferior","1","an-2*ba","bb","fo","mad",0,0,"Con ranura para el panel",{o:"xzy",x:"ba",y:"0",z:"0",fr:1}),
      simDzZ("Panel","2","oh+2*pg","an-2*ba+2*pg","ep","pan",0,0,"Entra en la ranura de todos los lados",{o:"zxy",x:"ba-pg",y:"(fo-ep)/2",z:"si(i==0,bb-pg,bb+oh+bm-pg)",fr:1})],
    herrajes:SIM_HW_PTA.map(function(h){return simDzH(h[0],h[1],h[2],h[3])}).concat([simDzH("Cola blanca para madera","1","pza")]),
    materiales:[SIM_MAD,SIM_PAN]}}});
simModulo({id:"puerta_vidrio",n:"Puerta con vidrio (marco y vidrio)",cat:"Puertas y marcos",ancho:.9,fondo:.035,alto:2.1,
  dz:function(){return{
    param:[simPL("ba","Ancho de los largueros","100"),simPL("bt","Ancho del travesaño de arriba","100"),simPL("bb","Ancho del travesaño de abajo","200"),simPL("pg","Lo que el vidrio entra en el rebajo","8"),simPL("ev","Grueso del vidrio","6")],
    piezas:[
      simDzZ("Larguero","2","al","ba","fo","mad",0,0,"Con rebajo para el vidrio",{o:"zxy",x:"i*(an-ba)",y:"0",z:"0",fr:1}),
      simDzZ("Travesaño superior","1","an-2*ba","bt","fo","mad",0,0,"Con rebajo para el vidrio",{o:"xzy",x:"ba",y:"0",z:"al-bt",fr:1}),
      simDzZ("Travesaño inferior","1","an-2*ba","bb","fo","mad",0,0,"Con rebajo para el vidrio",{o:"xzy",x:"ba",y:"0",z:"0",fr:1}),
      simDzZ("Vidrio","1","al-bt-bb+2*pg","an-2*ba+2*pg","ev","vid",0,0,"Templado o laminado",{o:"zxy",x:"ba-pg",y:"(fo-ev)/2",z:"bb-pg",fr:1})],
    herrajes:SIM_HW_PTA.map(function(h){return simDzH(h[0],h[1],h[2],h[3])}).concat([simDzH("Junquillo o moldura para sujetar el vidrio","(2*(an-2*ba)+2*(al-bt-bb))/1000","m"),simDzH("Silicón","1","pza")]),
    materiales:[SIM_MAD,SIM_VID]}}});
simModulo({id:"puerta_mueble_lisa",n:"Puerta de mueble lisa (melamina)",cat:"Puertas y marcos",ancho:.4,fondo:.018,alto:.7,
  dz:function(){return{
    param:[],
    piezas:[simDzZ("Puerta","1","al","an","fo","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"0",y:"0",z:"0",fr:1,ct:"g",bs:simBisF("al")})],
    herrajes:[simDzH("Bisagras","1*"+simBisF("al")),simDzH("Jaladera","1")],
    materiales:[SIM_M18]}}});
simModulo({id:"puerta_mueble_shaker",n:"Puerta de mueble shaker (marco y panel)",cat:"Puertas y marcos",ancho:.4,fondo:.018,alto:.7,
  dz:function(){return{
    param:[simPL("ba","Ancho del marco","60"),simPL("pg","Lo que el panel entra en la ranura","8"),simPL("ep","Grueso del panel","6")],
    piezas:[
      simDzZ("Larguero","2","al","ba","fo","mdf18",0,0,"",{o:"zxy",x:"i*(an-ba)",y:"0",z:"0",fr:1,bs:simBisF("al")}),
      simDzZ("Travesaño","2","an-2*ba","ba","fo","mdf18",0,0,"Con ranura para el panel",{o:"xzy",x:"ba",y:"0",z:"i*(al-ba)",fr:1}),
      simDzZ("Panel","1","al-2*ba+2*pg","an-2*ba+2*pg","ep","pan",0,0,"Entra en la ranura de todos los lados",{o:"zxy",x:"ba-pg",y:"(fo-ep)/2",z:"ba-pg",fr:1})],
    herrajes:[simDzH("Bisagras",simBisF("al")),simDzH("Jaladera","1")],
    materiales:[SIM_MDF18,SIM_PAN]}}});
simModulo({id:"ventana_madera",n:"Ventana de madera (marco, hojas y vidrio)",cat:"Puertas y marcos",ancho:1.2,fondo:.08,alto:1,
  dz:function(){return{
    param:[simPL("ej","Grueso del marco","30"),simPL("bs","Ancho de la madera de cada hoja","50"),simPL("es","Grueso de las hojas","35"),simPL("hl","Holgura de las hojas","3"),simDzP("nh","Hojas","n","2"),
      simPL("pg","Lo que el vidrio entra en el rebajo","8"),simPL("ev","Grueso del vidrio","4"),simPL("hw","Ancho de cada hoja","(an-2*ej-(nh+1)*hl)/nh"),simPL("hv","Alto de las hojas","al-2*ej-2*hl")],
    piezas:[
      simDzZ("Antepecho","1","an","fo","ej","mad",0,0,"Con pendiente hacia afuera",{o:"xyz",x:"0",y:"0",z:"0"}),
      simDzZ("Cabezal","1","an","fo","ej","mad",0,0,"",{o:"xyz",x:"0",y:"0",z:"al-ej"}),
      simDzZ("Jamba","2","al-2*ej","fo","ej","mad",0,0,"",{o:"zyx",x:"i*(an-ej)",y:"0",z:"ej"}),
      simDzZ("Larguero de la hoja","2*nh","hv","bs","es","mad",0,0,"Con rebajo para el vidrio",{o:"zxy",x:"ej+hl+floor(i/2)*(hw+hl)+(i-2*floor(i/2))*(hw-bs)",y:"(fo-es)/2",z:"ej+hl",fr:1}),
      simDzZ("Travesaño de la hoja","2*nh","hw-2*bs","bs","es","mad",0,0,"Arriba y abajo de cada hoja",{o:"xzy",x:"ej+hl+floor(i/2)*(hw+hl)+bs",y:"(fo-es)/2",z:"ej+hl+(i-2*floor(i/2))*(hv-bs)",fr:1}),
      simDzZ("Vidrio","nh","hv-2*bs+2*pg","hw-2*bs+2*pg","ev","vid",0,0,"",{o:"zxy",x:"ej+hl+i*(hw+hl)+bs-pg",y:"(fo-ev)/2",z:"ej+hl+bs-pg",fr:1})],
    herrajes:[simDzH("Bisagras","2*nh","pza","De 3 pulgadas"),simDzH("Pasador o cerrojo","nh"),simDzH("Manija o jaladera","nh"),simDzH("Junquillo o moldura para sujetar el vidrio","nh*(2*(hw-2*bs)+2*(hv-2*bs))/1000","m"),simDzH("Silicón","1","pza")],
    materiales:[SIM_MAD,{k:"vid",n:"Vidrio de 4 mm"}]}}});
simModulo({id:"puerta_closet_corrediza",n:"Puertas de closet corredizas (dos hojas y riel)",cat:"Puertas y marcos",ancho:1.8,fondo:.06,alto:2.4,
  dz:function(){return{
    param:[simPL("ep","Grueso de las hojas","18"),simPL("sp","Separación entre las dos hojas","8"),simPL("ov","Lo que se traslapan las hojas","60"),simPL("rs","Alto del riel de arriba","30"),simPL("ri","Alto de la guía de abajo","15"),simPL("hw","Ancho de cada hoja","(an+ov)/2")],
    piezas:[
      simDzZ("Riel superior","1","an","fo","rs","alu",0,0,"Perfil de dos carriles",{o:"xyz",x:"0",y:"0",z:"al-rs"}),
      simDzZ("Guía inferior","1","an","fo","ri","alu",0,0,"Perfil de dos carriles",{o:"xyz",x:"0",y:"0",z:"0"}),
      simDzZ("Hoja corrediza","2","al-rs-ri","hw","ep","mel",2,2,"Canto en los cuatro lados",{o:"zxy",x:"i*(an-hw)",y:"(fo-2*ep-sp)/2+i*(ep+sp)",z:"ri",fr:1,ct:"g"})],
    herrajes:[simDzH("Carretillas o ruedas para hoja corrediza","4"),simDzH("Jaladera embutida","2"),simDzH("Tornillos para fijar el riel","10"),simDzH("Tope de hoja","2")],
    materiales:[SIM_M18,SIM_ALU]}}});

/* ---------- las categorías de las plantillas: filtrar las listas largas ---------- */
var SIM_CATSEL={},SIM_TC={};
function simCatList(){var out=[];SIM_CATS.forEach(function(c){if(SIM_TPL.some(function(t){return(SIM_CAT[t.id]||"Otros")===c}))out.push(c)});return out}
function simInCat(t,cat){return!cat||(SIM_CAT[t.id]||"Otros")===cat}
/* la plantilla ya armada para los dibujitos: no se vuelve a calcular cada vez que se abre una lista */
function simTplThumb(id){return SIM_TC[id]||(SIM_TC[id]=simTemplate(id))}
/* fila de categorías (key = de qué lista es; la elegida se recuerda). Devuelve la categoría activa ("" = todas); sin elegir ninguna, la primera */
function simCatBar(box,key,onChange){
  var cats=simCatList(),cur=SIM_CATSEL[key],row=h("div",{class:"cbar"});
  if(cur==null)cur=cats[0]||"";
  [""].concat(cats).forEach(function(c){
    var b=h("button",{type:"button",class:"cb"+(cur===c?" on":""),text:c||"Todas"});
    b.addEventListener("click",function(){SIM_CATSEL[key]=c;onChange()});
    row.appendChild(b);
  });
  box.appendChild(row);
  return cur;
}
