/* ================= MEDIDAS: COMPACTA · NORMAL · AMPLIA =================
   Un solo estándar para todo el plano (S.par.med; sin él, Normal). De él salen el paso para caminar, cómo se calculan las
   gradas, las medidas de los muebles sueltos y de los ambientes y puertas nuevos. La «Guía de medidas» explica cada ambiente
   y las escaleras, compara los tres y dice qué de tu casa no llega. Aquí todo va en metros; Normal es lo de siempre. */
var MED={
  comp:{n:"Compacta",paso:60,cmax:.19,desc:.25,hcom:.28,hch:.25,hmin:2.03,an:.81,pta:.8,ptab:.7},
  norm:{n:"Normal",paso:75,cmax:.18,desc:.27,hcom:.3,hch:.25,hmin:2.1,an:.9,pta:.8,ptab:.7},
  ampl:{n:"Amplia",paso:90,cmax:.17,desc:.29,hcom:.32,hch:.28,hmin:2.2,an:1.1,pta:.9,ptab:.8}
};
var MED_K=["comp","norm","ampl"];
function medId(){var m=S&&S.par&&S.par.med;return m==="comp"||m==="ampl"?m:"norm"}
function medAct(){return MED[medId()]}
function medI(){return MED_K.indexOf(medId())}

/* muebles sueltos: [ancho, fondo] en compacta · normal · amplia. Los de despiece (m-…) recalculan solos su lista de corte. */
var MED_CAMA=[[1.4,1.9],[1.6,2],[1.93,2.03]],MED_NOCHE=[[.4,.35],[.45,.4],[.55,.45]],MED_CENTRO=[[.8,.45],[1,.55],[1.2,.65]];
var MED_MUE={cama:MED_CAMA,"m-cama_cajones":MED_CAMA,"m-cama_base":MED_CAMA,camas:[[.9,1.9],[1,1.9],[1.2,2]],
  mesanoc:MED_NOCHE,"m-mesa_noche":MED_NOCHE,comoda:[[.9,.45],[1.2,.5],[1.5,.55]],
  sofa:[[1.7,.85],[2,.9],[2.3,.95]],sofa2:[[1.3,.8],[1.4,.85],[1.6,.9]],sillon:[[.75,.8],[.85,.85],[.95,.95]],
  mesacen:MED_CENTRO,"m-mesa_centro":MED_CENTRO,mesalat:[[.4,.4],[.45,.45],[.55,.55]],
  mesa:[[1,.7],[1.2,.8],[1.6,.9]],"m-mesa_comedor":[[1.2,.75],[1.6,.9],[2,1]],mesacua:[[.75,.75],[.9,.9],[1,1]],
  mesaredg:[[.9,.9],[1.1,1.1],[1.3,1.3]],silla:[[.42,.45],[.45,.5],[.5,.55]],muetv:[[1.3,.4],[1.6,.45],[2,.5]],
  "m-mueble_tv_puertas":[[1.4,.4],[1.8,.4],[2.2,.45]],"m-mueble_tv":[[1.3,.35],[1.6,.4],[2,.45]],
  escr:[[1.1,.6],[1.4,.7],[1.6,.8]],banca:[[1,.35],[1.2,.4],[1.5,.45]]};
/* una pieza nueva sale con las medidas del estándar (las que no cambian, con las del catálogo) */
function medDim(t){var d=obT(t),m=MED_MUE[t],p;if(!m)return d;p=m[medI()];return{n:d.n,w:p[0],h:p[1],lab:d.lab}}
function medEq(w,h,p){return Math.abs(w-p[0])<=.03&&Math.abs(h-p[1])<=.03}

/* ---------- cambiar de estándar ---------- */
/* ¿ese lado de la pieza (−1 izquierda, 1 derecha) está contra una pared? */
function medPegado(o,s){
  var p=obMap(o)(s*(o.w/2+.04*S.ppm),0),hw=cotaHalf();
  return(S.walls||[]).some(function(w){var g=wallGeom(w);return g&&distSeg(p[0],p[1],g.A.x,g.A.y,g.B.x,g.B.y).d<=hw+.5});
}
/* nuevas medidas sin mover la espalda ni el lado que está contra la pared */
function medPon(o,w,h){
  var W=r1(w*S.ppm),H=r1(h*S.ppm),dw=W-o.w,dh=H-o.h,lx=0,a,b,p;
  if(Math.abs(dw)<.5&&Math.abs(dh)<.5)return false;
  if(dw){a=medPegado(o,-1);b=medPegado(o,1);if(a&&!b)lx=dw/2;else if(b&&!a)lx=-dw/2}
  p=obMap(o)(lx,dh/2);o.x=r1(p[0]);o.y=r1(p[1]);o.w=W;o.h=H;return true;
}
/* solo cambian las que miden lo de algún estándar; en o.med queda la medida (y el lugar) de antes para recuperarlos al volver */
function medUno(o,de,a,n,vuelven){
  var m=MED_MUE[o.t];if(!m)return;
  var W=o.w/S.ppm,H=o.h/S.ppm,meta=m[MED_K.indexOf(a)],g=o.med;
  if(g&&!medEq(W,H,m[MED_K.indexOf(de)])){delete o.med;g=null}        // la cambiaste a mano: ya es tuya
  if(g&&g.de===a){
    if(g.p&&Math.abs(o.x-g.p[0])<.05&&Math.abs(o.y-g.p[1])<.05)vuelven.push({o:o,x:g.x,y:g.y});   // nadie la movió: vuelve exacto
    meta=[g.w,g.h];delete o.med;
  }
  else if(!g){
    if(!m.some(function(p){return medEq(W,H,p)})){n.tuyos++;return}
    o.med={de:de,w:Math.round(W*1000)/1000,h:Math.round(H*1000)/1000,x:o.x,y:o.y};
  }
  if(medPon(o,meta[0],meta[1]))n.cambian++;
}
/* las mesas de noche y la cabecera acompañan a su cama: se anota dónde están antes y se acomodan después */
function medEjes(o){var a=(o.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x0=o.x,y0=o.y;return function(x,y){return[(x-x0)*c+(y-y0)*s,(y-y0)*c-(x-x0)*s]}}
function medJuegos(L){
  var out=[];
  L.forEach(function(c){
    if(!/^(cama|camas|m-cama_cajones|m-cama_base)$/.test(c.t))return;
    var M=medEjes(c),ppm=S.ppm,j={c:c,M:M,x:c.x,y:c.y,w:c.w,rot:c.rot||0,ac:[]};
    L.forEach(function(o){
      var hb=o.t==="m-cabecera";
      if(!hb&&o.t!=="mesanoc"&&o.t!=="m-mesa_noche")return;
      var p=M(o.x,o.y),hueco=Math.abs(p[0])-c.w/2-o.w/2;
      if(hb?Math.abs(p[0])>.2*ppm||Math.abs(p[1]+c.h/2)>.25*ppm:Math.abs(hueco)>.3*ppm||p[1]>0)return;
      j.ac.push({o:o,hb:hb,hueco:hueco,lado:p[0]<0?-1:1,lx:p[0],sobra:o.w-c.w});
    });
    out.push(j);
  });
  return out;
}
function medAcompana(j){
  var c=j.c;if(c.w===j.w&&c.x===j.x&&c.y===j.y)return;
  var cx=j.M(c.x,c.y)[0],a=j.rot*Math.PI/180;
  j.ac.forEach(function(q){
    var o=q.o,lx,d;
    if(q.hb){o.w=r1(c.w+q.sobra);lx=q.lx+cx}
    else lx=cx+q.lado*(c.w/2+o.w/2+q.hueco);
    d=lx-j.M(o.x,o.y)[0];o.x=r1(o.x+d*Math.cos(a));o.y=r1(o.y+d*Math.sin(a));
  });
}
function medAdaptar(de,a){
  var n={cambian:0,tuyos:0},i,N=hojaCount();
  for(i=0;i<N;i++)detEn(i,function(){
    var L=S.objs||[],camas=medJuegos(L),vuelven=[];
    L.forEach(function(o){medUno(o,de,a,n,vuelven)});
    camas.forEach(medAcompana);
    vuelven.forEach(function(q){q.o.x=q.x;q.o.y=q.y});
    L.forEach(function(o){if(o.med)o.med.p=[o.x,o.y]});
  });
  if(S.hojas)S.hojas.forEach(function(hj,k){if(k!==S.cur)mosDirty(hj.id)});
  return n;
}
function medPoner(id){
  var de=medId(),n;
  if(id===de||!MED[id])return null;
  n=medAdaptar(de,id);
  if(!S.par)S.par={};
  if(id==="norm")delete S.par.med;else S.par.med=id;
  delete S.par.paso;if(S.par.gr)delete S.par.gr.hmin;
  commit();
  return n;
}

/* ---------- por ambiente: lado mínimo (m), área mínima (m²), lo que mide uno nuevo, qué lleva y qué pide la electricidad ---------- */
var MED_CU=[
  {k:"sala",n:"Sala",lado:[2.45,2.7,3.3],area:[8.1,10.8,16],nuevo:[[3.2,3],[4,3.5],[5,4]],
    lleva:"Sofá, uno o dos sillones, mesa de centro y mueble de TV. Entre el sofá y la mesa de centro, 35 a 45 cm.",
    luz:"Luz con interruptor a la entrada. Ningún punto de la pared a más de 1.8 m de una toma. Toma y datos junto a la tele."},
  {k:"comedor",n:"Comedor",lado:[2.45,2.7,3.3],area:[7.3,9.45,12],nuevo:[[2.6,2.7],[3,3],[3.6,3.6]],
    lleva:"Mesa de 4 a 6 personas. Detrás de una silla ocupada: 81 cm si nadie pasa, 91 cm para pasar de lado y 112 cm para caminar (guía NKBA).",
    luz:"Lámpara centrada sobre la mesa con su interruptor y tomas como en la sala."},
  {k:"salacom",n:"Sala y comedor juntos",lado:[2.45,2.7,3.3],area:[10,12,20],nuevo:[[4,3],[5,3.5],[6,4]],
    lleva:"Lo de la sala y lo del comedor, con paso libre entre los dos.",
    luz:"Una luz en cada parte, cada una con su interruptor."},
  {k:"cocina",n:"Cocina",lado:[1.4,1.5,2.4],area:[3.5,5.4,9],nuevo:[[2.4,2.6],[3,2.8],[3.6,3.2]],
    lleva:"Fregadero, estufa y refrigerador en triángulo, con mesón entre ellos. Pasillo de trabajo: 107 cm para una persona y 122 cm para dos (guía NKBA).",
    luz:"Tomas GFCI en el mesón (ningún punto a más de 60 cm de una), toma del refrigerador y luz sobre el mesón."},
  {k:"dorm",n:"Dormitorio",lado:[2.35,2.55,3.3],area:[6.5,9,14],nuevo:[[2.6,2.8],[3,3],[3.6,4]],
    lleva:"Cama (matrimonial 1.40 × 1.90, queen 1.60 × 2.00, king 1.93 × 2.03 m), mesas de noche y clóset. Paso a los lados y al pie.",
    luz:"Luz con interruptor a la entrada, tomas junto a la cabecera y toma para aire o ventilador."},
  {k:"bano",n:"Baño completo",lado:[1.1,1.2,1.8],area:[2.1,3.25,5],nuevo:[[1.5,2.1],[1.8,2.4],[2.2,2.8]],
    lleva:"Inodoro, lavamanos y ducha. Del centro del inodoro a la pared o a otro mueble, 38 cm; al frente, 53 cm libres (código IRC).",
    luz:"Toma GFCI junto al lavamanos, luz, extractor, y ducha eléctrica en su propio circuito."},
  {k:"medio",n:"Medio baño (visitas)",lado:[.9,1,1.2],area:[1.2,1.6,2.2],
    lleva:"Inodoro y lavamanos.",luz:"Toma GFCI junto al lavamanos y luz."},
  {k:"lavan",n:"Lavandería",lado:[1.4,1.5,2],area:[3,5,6],nuevo:[[1.5,1.6],[1.8,1.8],[2.2,2]],
    lleva:"Pila, lavadora y, si cabe, secadora y mesa para doblar.",
    luz:"Toma GFCI de la lavadora en su circuito; 240 V si la secadora es eléctrica."},
  {k:"pasillo",n:"Pasillo",lado:[.85,.9,1.2],nuevo:[[.9,3],[1.1,3],[1.3,3]],
    lleva:"Libre de muebles. La FHA pide 1.00 m si mide de 5 a 7 m de largo.",
    luz:"Luz con interruptor en las dos puntas (de tres vías)."},
  {k:"estudio",n:"Estudio u oficina",lado:[2,2.4,3],area:[4,6,9],nuevo:[[2.2,2.2],[2.8,2.6],[3.2,3]],
    lleva:"Escritorio, silla y librero. Detrás de la silla, 75 cm o más.",
    luz:"Tomas junto al escritorio y toma de datos."},
  {k:"vestidor",n:"Vestidor o clóset",lado:[.9,1.1,1.8],area:[1.5,3,5],nuevo:[[1.6,1.8],[2,2.2],[2.4,2.6]],
    lleva:"Colgador (fondo 55 a 60 cm) y repisas, con 60 a 90 cm libres al frente.",
    luz:"Una luz con interruptor. El tablero no va aquí (NEC 240.24)."},
  {k:"cochera",n:"Cochera",lado:[2.5,3,3.5],area:[12.5,16.5,21],nuevo:[[2.8,5],[3.2,5.5],[3.5,6]],
    lleva:"Un carro (cerca de 4.4 × 1.8 m) con espacio para abrir las puertas.",
    luz:"Toma GFCI y luz."},
  {k:"porche",n:"Porche, balcón o terraza",lado:[.9,1,1.8],
    lleva:"Libre o con una mesa pequeña. Baranda de 90 cm como mínimo.",
    luz:"Tomas GFCI a prueba de agua y luz afuera."},
  {k:"bodega",n:"Bodega, sótano o taller",lado:[1.2,1.5,2],nuevo:[[1.4,1.6],[1.8,2],[2.2,2.4]],
    lleva:"Estanterías (fondo 40 a 60 cm) con paso al frente.",
    luz:"Luz y al menos una toma."}
];
function medCu(k){return MED_CU.filter(function(x){return x.k===k})[0]}
/* lo que mide un ambiente nuevo en el estándar del plano (T = la fila de ARM_T) */
function medNuevo(T){
  var x=medCu(T[0]),e=medI();
  if(T[0]==="gradas")return[[.9,3.4],[T[2],T[3]],[1.3,4.2]][e];
  return x&&x.nuevo?x.nuevo[e]:[T[2],T[3]];
}

/* ---------- tu casa contra el estándar ---------- */
function medTipo(c){
  var n=c.nm.toLowerCase(),t=c.t,hay=function(re){return c.objs.some(function(o){return re.test(o.t)})};
  if(/grada|escalera/.test(n)||t.gra)return null;
  if(t.ext)return"porche";
  if(t.bano)return/medio|visita/.test(n)||c.area<2?"medio":"bano";
  if(/sala|estar/.test(n)&&/comedor/.test(n))return"salacom";
  if(/cocina/.test(n))return"cocina";
  if(/comedor/.test(n))return"comedor";
  if(/sala|estar|living/.test(n))return"sala";
  if(/dorm|habitaci|rec[aá]mara|alcoba|^cuarto \d/.test(n))return"dorm";
  if(t.lavn)return"lavan";
  if(/estudio|oficina/.test(n))return"estudio";
  if(/closet|cl[oó]set|vestidor|ropero/.test(n))return"vestidor";
  if(t.pas)return"pasillo";                                   // vestíbulos y pasillos son de paso, aunque lleven muebles
  if(t.coch)return"cochera";
  if(/bodega|s[oó]tano|taller|despensa/.test(n))return"bodega";
  if(c.area>6){if(hay(/mesa_comedor|^mesaredg$|^mesaov$/))return"comedor";if(hay(/^sofa/))return"sala";if(hay(/cama/))return"dorm"}
  return null;
}
function medCasa(){
  var e=medI(),cu=[],mu={n:0,tuyos:[]},i,N=hojaCount(),nombres=hojaViews().map(function(v){return v.n});
  for(i=0;i<N;i++)detEn(i,function(){
    var ppm=S.ppm;
    rvCuartos().forEach(function(c){
      var k=medTipo(c),T=k&&medCu(k);if(!T)return;
      var bb=rmBB(c.poly),a=(bb.x1-bb.x0)/ppm,b=(bb.y1-bb.y0)/ppm,pl=T.lado[e],pa=T.area?T.area[e]:0,
        okL=Math.min(a,b)>=pl-.02,okA=c.area>=pa-.1,pide=[];
      if(!okL)pide.push("lado de "+lenTextM(pl)+" o más");
      if(!okA)pide.push(medArea(pa)+" o más");
      cu.push({i:i,hj:nombres[i],nm:c.nm,tipo:T.n,a:a,b:b,area:c.area,ok:okL&&okA,pide:pide.join(" y ")});
    });
    (S.objs||[]).forEach(function(o){
      var m=MED_MUE[o.t];if(!m)return;
      mu.n++;
      if(!medEq(o.w/ppm,o.h/ppm,m[e]))mu.tuyos.push(obName(o)+" "+lenTextM(o.w/ppm)+" × "+lenTextM(o.h/ppm));
    });
  });
  return{cu:cu,mu:mu};
}
function medAng(c,h){return Math.round(Math.atan(c/h)*180/Math.PI)}
function medGradas(){
  var M=medAct(),D=casaData(),out=[];
  if(!D)return out;
  var Q=grLibre(D);
  D.niv.forEach(function(n){
    n.stairs.forEach(function(s){
      if(s.llega)return;
      var g=grTramo(n,s).g,q=Q.filter(function(x){return x.i===n.i&&x.id===s.id})[0],f=[];
      if(g.c>M.cmax+.005)f.push("contrahuella de hasta "+grCm(M.cmax));
      if(g.h<M.hch-.002)f.push("huella de "+grCm(M.hch)+" o más");
      if(s.an<M.an-.02)f.push("ancho de "+lenTextM(M.an)+" o más");
      if(q&&q.libre<M.hmin-.02)f.push(lenTextM(M.hmin)+" libres sobre la cabeza");
      out.push({i:n.i,id:s.id,piso:n.n,g:g,an:s.an,libre:q?q.libre:null,fallas:f});
    });
  });
  return out;
}
/* áreas en pies² o m², como las del plano */
function medArea(a){var u=unKey();return u==="ft"||u==="in"||u==="fi"?Math.round(a*10.7639)+" ft²":(Math.round(a*10)/10)+" m²"}

/* ---------- la guía ---------- */
function medTabla(filas){
  var on=medI(),t=h("table",{}),tr=h("tr",{},[h("th",{})]);
  MED_K.forEach(function(k,i){tr.appendChild(h("th",{class:i===on?"on":"",text:MED[k].n}))});
  t.appendChild(tr);
  filas.forEach(function(f){
    var r=h("tr",{},[h("td",{text:f[0]})]);
    f[1].forEach(function(v,i){r.appendChild(h("td",{class:i===on?"on":"",text:v}))});
    t.appendChild(r);
  });
  return t;
}
function medLista(items){return h("ul",{},items.map(function(x){return h("li",{text:x})}))}
/* el dibujo de las partes de una escalera (sin escala) */
function medDibujo(){
  var sv=document.createElementNS(NS,"svg"),M=medAct(),x0=100,y0=300,hu=54,co=34,i,pts=[[x0,y0]];
  sv.setAttribute("viewBox","0 0 340 308");sv.setAttribute("class","medsvg");sv.setAttribute("role","img");
  sv.setAttribute("aria-label","Partes de una escalera: huella, contrahuella, nariz, inclinación, pasamanos y altura libre sobre la cabeza");
  for(i=1;i<=4;i++){pts.push([x0+(i-1)*hu,y0-i*co]);pts.push([x0+i*hu,y0-i*co])}
  pts.push([x0+4*hu+20,y0-4*co]);pts.push([x0+4*hu+20,y0]);
  el(sv,"polygon",{points:pts.map(function(p){return p.join(",")}).join(" "),fill:"#e5e7eb",stroke:"#4b5563","stroke-width":1.5});
  function ln(a,b,c,d,col,w,dash){var o={x1:a,y1:b,x2:c,y2:d,stroke:col,"stroke-width":w||1.2};if(dash)o["stroke-dasharray"]=dash;el(sv,"line",o)}
  function tx(x,y,s,col,anchor){el(sv,"text",{x:x,y:y,"text-anchor":anchor||"middle",style:"font:700 11.5px var(--ui);fill:"+(col||"#3b4560")+";paint-order:stroke;stroke:#fff;stroke-width:3px"},s)}
  function cota(a,b,c,d,col){ln(a,b,c,d,col,1.4);var v=a===c;ln(a-(v?4:0),b-(v?0:4),a+(v?4:0),b+(v?0:4),col,1.4);ln(c-(v?4:0),d-(v?0:4),c+(v?4:0),d+(v?0:4),col,1.4)}
  /* la línea de narices y la inclinación */
  ln(x0,y0-co,x0+3*hu,y0-4*co,"#dc2626",1.2,"5 4");
  el(sv,"path",{d:"M "+(x0+32)+" "+(y0-co)+" A 32 32 0 0 0 "+(x0+27)+" "+(y0-co-17),fill:"none",stroke:"#dc2626","stroke-width":1.4});
  tx(x0-7,y0-co-9,"inclinación","#dc2626","end");tx(x0-7,y0-co+5,medAng(M.cmax,M.desc)+"°","#dc2626","end");
  /* huella (tercer escalón) y contrahuella (segundo) */
  cota(x0+2*hu,y0-3*co+12,x0+3*hu,y0-3*co+12,"#1d4ed8");tx(x0+2.5*hu,y0-3*co+27,"huella","#1d4ed8");
  cota(x0+hu+9,y0-co,x0+hu+9,y0-2*co,"#15803d");tx(x0+hu+16,y0-1.5*co+4,"contrahuella","#15803d","start");
  /* nariz */
  ln(x0+3*hu-7,y0-4*co,x0+3*hu,y0-4*co,"#b45309",3.5);ln(x0+3*hu-3,y0-4*co+4,x0+3*hu+14,y0-4*co+24,"#b45309",1);tx(x0+4*hu+18,y0-4*co+36,"nariz ≈ "+grCm(.025),"#b45309","end");
  /* pasamanos, sobre la línea de narices */
  ln(x0,y0-co-76,x0+3*hu,y0-4*co-76,"#6d28d9",3);cota(x0+hu,y0-2*co,x0+hu,y0-2*co-76,"#6d28d9");tx(x0+hu-6,y0-2*co-36,"pasamanos "+lenTextM(.9),"#6d28d9","end");
  /* lo libre sobre la cabeza */
  ln(x0,y0-co-150,x0+2.4*hu,y0-co-150-2.4*co,"#334155",6);
  cota(x0+2*hu,y0-3*co,x0+2*hu,y0-co-150-2*co+4,"#ea580c");tx(x0+2*hu+6,y0-co-150-2*co+24,"libre ≥ "+lenTextM(M.hmin),"#c2410c","start");
  return sv;
}
function medGuiaGradas(){
  var M=medAct(),H=pisoAlto(),n=Math.max(2,Math.ceil(H/M.cmax-1e-9)),c=H/n,o=[];
  o.push(medDibujo());
  o.push(h("p",{class:"sdi",text:"La huella es donde pisas; la contrahuella, lo que subes en cada peldaño. La inclinación sale de las dos y entre 30° y 35° se sube cómodo."}));
  o.push(medTabla([
    ["Contrahuella máxima",MED_K.map(function(k){return grCm(MED[k].cmax)})],
    ["Huella mínima",MED_K.map(function(k){return grCm(MED[k].hch)})],
    ["Huella cómoda",MED_K.map(function(k){return grCm(MED[k].desc)})],
    ["Inclinación",MED_K.map(function(k){return"≈ "+medAng(MED[k].cmax,MED[k].desc)+"°"})],
    ["Ancho",MED_K.map(function(k){return lenTextM(MED[k].an)})],
    ["Libre sobre la cabeza",MED_K.map(function(k){return lenTextM(MED[k].hmin)})],
    ["Peldaños (tu casa)",MED_K.map(function(k){return Math.ceil(H/MED[k].cmax-1e-9)+" de "+grCm(H/Math.ceil(H/MED[k].cmax-1e-9))})],
    ["Largo en planta",MED_K.map(function(k){var u=Math.ceil(H/MED[k].cmax-1e-9)-1,a=lenTextM(u*MED[k].hch),b=lenTextM(u*MED[k].desc);return a===b?a:a+" a "+b})]
  ]));
  o.push(h("p",{class:"sdi",text:"Ojo con la huella: la FHA pide 28 cm o más. Compacta y Normal aceptan desde 25 cm, como el IRC de EE. UU."}));
  o.push(h("h4",{text:"Cómo se calcula"}));
  o.push(medLista([
    "Contrahuellas = alto de piso a piso ÷ contrahuella máxima, redondeado hacia arriba. Aquí: "+lenTextM(H)+" → "+n+" de "+grCm(c)+".",
    "Huellas = contrahuellas − 1 (la última pisada es el piso de arriba). Aquí: "+(n-1)+".",
    "Largo en planta = huellas × huella.",
    "Paso cómodo (fórmula de Blondel): 2 contrahuellas + 1 huella = 60 a 65 cm.",
    "Inclinación = arco tangente de (contrahuella ÷ huella).",
    "Todas las contrahuellas iguales: una distinta hace tropezar (el IRC permite 9.5 mm de diferencia).",
    "Descanso tan ancho como las gradas; la norma de edificios públicos (NRD2) pide uno cada 3.70 m de subida."
  ]));
  o.push(h("h4",{text:"Lo que pide cada norma"}));
  var t=h("table",{}),filas=[["Norma","Contrahuella","Huella","Ancho","Cabeza"],
    ["FHA Guatemala (casas)","≤ 20 cm","≥ 28 cm","≥ 81–90 cm","—"],
    ["NRD2 Guatemala (uso público)","10–18 cm","≥ 28 cm","≥ 90 cm","—"],
    ["IRC, EE. UU. (casas)","≤ 19.7 cm","≥ 25.4 cm","≥ 91 cm","≥ 2.03 m"],
    ["CTE España (dentro de casa)","≤ 20 cm","≥ 22 cm","≥ 80 cm","—"],
    ["NTP 404 España (trabajo)","—","—","≥ 90 cm","≥ 2.20 m"]];
  filas.forEach(function(f,i){t.appendChild(h("tr",{},f.map(function(v){return h(i?"td":"th",{text:v})})))});
  o.push(t);
  return o;
}
var MED_FUENTES=[
  ["FHA Guatemala, citada en una tesis de la UVG (2006): ambientes, puertas, techos y gradas","https://repositorio.uvg.edu.gt/server/api/core/bitstreams/d4393b69-f8fa-4780-b686-b769449b1bb0/content"],
  ["CONRED, norma NRD2: gradas de edificios de uso público","https://conred.gob.gt/documentos/kitherramientas/DCS_20200520_1_NRD2_1010.pdf"],
  ["IRC 2018 (EE. UU.): guía ilustrada de gradas","https://timnath.org/wp-content/uploads/2022/03/2018-RESIDENTIAL-STAIR-GUIDE.pdf"],
  ["CTE DB-SUA 1 (España): escaleras de uso restringido","https://normatia.com/es/normativa/cte-db-sua/2022/seccion-sua-1-seguridad-frente-al-riesgo-de-caidas"],
  ["INSST, NTP 404 (España): escaleras fijas","https://www.insst.es/documents/94886/326962/ntp_404.pdf/5fb3590b-8f8f-4f0e-bf66-cc3dff015cf4"],
  ["NKBA: guía de distribución de cocinas","https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf"]
];
function medDet(k,titulo,abre,nodos){
  var d=h("details",{"data-k":k},[h("summary",{text:titulo})]);
  nodos.forEach(function(x){d.appendChild(x)});
  if(abre)d.open=true;
  return d;
}
function medFila(ok,texto,boton){
  var p=h("div",{class:"medl "+(ok?"medok":"medmal")},[h("b",{text:ok?"✓":"✗"}),h("span",{text:texto})]);
  if(boton)p.appendChild(boton);
  return p;
}
function medView(root){
  var abiertos=null;
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0;
    if(old){abiertos={};[].forEach.call(old.querySelectorAll("details"),function(d){if(d.open)abiertos[d.getAttribute("data-k")]=1})}
    function abre(k,def){return abiertos?!!abiertos[k]:!!def}
    var id=medId(),M=MED[id],e=medI(),C=medCasa(),G=medGradas();
    root.textContent="";
    root.appendChild(sdHead("Guía de medidas"));
    var b=h("div",{class:"sdb medg"}),w=h("div",{class:"medw"});
    w.appendChild(mkSeg("Medidas del plano",MED_K.map(function(k){return[k,MED[k].n]}),id,function(v){
      var r=medPoner(v);paint();
      if(r)sdSay(MED[v].n+": "+(r.cambian?r.cambian+(r.cambian===1?" mueble cambió":" muebles cambiaron")+" de tamaño.":"ningún mueble tuvo que cambiar."));
    },"medsel"));
    w.appendChild(h("p",{class:"sdi",text:"Cambia el paso para caminar, las gradas, los muebles sueltos y los ambientes y puertas nuevos. No mueve paredes. Para volver, toca el de antes."}));
    w.appendChild(medTabla([
      ["Paso para caminar",MED_K.map(function(k){return lenTextM(MED[k].paso/100)})],
      ["Puertas / de baño",MED_K.map(function(k){return lenTextM(MED[k].pta)+" / "+lenTextM(MED[k].ptab)})],
      ["Cama",MED_CAMA.map(function(p,i){return["matrimonial","queen","king"][i]})]
    ]));
    /* tu casa */
    w.appendChild(h("h4",{text:"Tu casa con medidas "+M.n}));
    G.forEach(function(q){
      var g=q.g,txt="Gradas de "+q.piso+": "+g.n+" contrahuellas de "+grCm(g.c)+", huella "+grCm(g.h)+", "+medAng(g.c,g.h)+"°, ancho "+lenTextM(q.an)+(q.libre!=null&&q.libre<20?", libran "+lenTextM(q.libre):"")+
        (q.fallas.length?". Pide "+q.fallas.join(", ")+".":".");
      w.appendChild(medFila(!q.fallas.length,txt,mkBtn("Ver","mini medver",function(){grOpen(q.id,q.i)},"Abrir Gradas y vano de "+q.piso)));
    });
    var mal=C.cu.filter(function(r){return!r.ok}),bien=C.cu.filter(function(r){return r.ok});
    function cuarto(r){return medFila(r.ok,r.nm+" ("+r.hj+"): "+lenTextM(r.a)+" × "+lenTextM(r.b)+", "+medArea(r.area)+(r.ok?"":". Como "+r.tipo.toLowerCase()+" pide "+r.pide+"."))}
    mal.forEach(function(r){w.appendChild(cuarto(r))});
    if(bien.length)w.appendChild(medDet("bien",bien.length+(bien.length===1?" ambiente cumple":" ambientes cumplen"),abre("bien"),bien.map(cuarto)));
    if(!C.cu.length&&!G.length)w.appendChild(h("p",{class:"sdi",text:"Cuando haya cuartos cerrados con nombre (o gradas), aquí sale cuáles cumplen."}));
    if(C.mu.n)w.appendChild(h("p",{class:"sdi medmue",text:"Muebles sueltos con medida "+M.n+": "+(C.mu.n-C.mu.tuyos.length)+" de "+C.mu.n+"."+(C.mu.tuyos.length?" Con otra medida: "+C.mu.tuyos.join("; ")+".":"")}));
    /* la enciclopedia */
    w.appendChild(h("h4",{text:"Escaleras"}));
    w.appendChild(medDet("gradas","Peldaños, huella, contrahuella e inclinación",abre("gradas",1),medGuiaGradas()));
    w.appendChild(h("h4",{text:"Ambientes"}));
    MED_CU.forEach(function(x){
      var filas=[["Lado mínimo",x.lado.map(lenTextM)]];
      if(x.area)filas.push(["Área mínima",x.area.map(medArea)]);
      if(x.nuevo)filas.push(["Uno nuevo",x.nuevo.map(function(p){return lenTextM(p[0])+" × "+lenTextM(p[1])})]);
      w.appendChild(medDet(x.k,x.n,abre(x.k),[medTabla(filas),h("p",{class:"sdi"},[h("b",{text:"Lleva: "}),document.createTextNode(x.lleva)]),
        h("p",{class:"sdi"},[h("b",{text:"Electricidad: "}),document.createTextNode(x.luz)])]));
    });
    w.appendChild(medDet("puertas","Puertas, pasillos y techos",abre("puertas"),[medLista([
      "FHA: puerta de entrada 90 cm, principales 80 y secundarias 70; alto 2.10 m.",
      "Techo FHA: 2.35 a 2.40 m, y 2.55 m en clima caliente. El IRC pide 2.13 m como mínimo.",
      "Con silla de ruedas conviene 90 cm de paso y puertas de 90 cm.",
      "Los muebles no deben tapar el giro de las puertas ni las ventanas bajas."
    ])]));
    var lk=h("ul",{});
    MED_FUENTES.forEach(function(f){lk.appendChild(h("li",{},[h("a",{href:f[1],target:"_blank",rel:"noopener",text:f[0]})]))});
    w.appendChild(medDet("fuentes","De dónde salen estos números",abre("fuentes"),[lk,
      h("p",{class:"sdi",text:"Compacta y Normal siguen la FHA (casas de 50 a 100 m² y de más de 100 m²) en ambientes, puertas y ancho de gradas. No en la huella: la FHA pide 28 cm y estas dos aceptan desde 25 cm. Amplia, y lo que la FHA no trae, son recomendaciones prácticas, no norma. La FHA tiene manuales más nuevos: confirma antes de pedir crédito. La electricidad sigue el NEC, como «Revisar»."})]));
    b.appendChild(w);root.appendChild(b);b.scrollTop=y;
  }
  paint();
  return ambEsc();
}
function medAbrir(){
  if(detAct()&&!detIr())return;
  closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  if(!sdOpen)SDG.stack=[];
  sdGo(medView);
}
