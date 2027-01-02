/* ================= COTIZACIONES DE OBRA =================
   Una por oficio (albañilería, tabla yeso, piso, pintura, techo, muebles, plomería, puertas y ventanas, diseño) y un resumen con todas.
   Las cantidades salen del plano (todas las hojas de nivel) y se pueden cambiar a mano. Los materiales salen de cada renglón de mano de
   obra marcado: al quitar un renglón o cambiar su cantidad, sus materiales cambian solos.
   Tus precios se quedan en este aparato (yo.pr); lo que marcas, cambias o agregas va con el plano (S.cot.g). */
var CO_T=[["ele","Electricidad"],["alb","Albañilería"],["yeso","Tabla yeso"],["piso","Piso cerámico"],["pint","Pintura"],["techo","Techo y estructura"],["mueb","Muebles"],["plom","Plomería"],["pyv","Puertas y ventanas"],["dis","Diseño y planos"],["res","Resumen"]];
var CO_SUF={alb:"ALB",yeso:"TY",piso:"PIS",pint:"PIN",techo:"TEC",mueb:"MUE",plom:"PLO",pyv:"PYV",dis:"DIS",res:"OBRA"};
/* mano de obra (Q por unidad): [económico, medio, alto]. Referencias publicadas en Guatemala (2026) y estimaciones: se ajustan a mano */
var CO_MO={
  "alb.lev":[65,90,150],"alb.rep":[35,45,60],"alb.cer":[20,25,35],"alb.ali":[30,40,55],"alb.col":[60,80,110],"alb.sol":[40,55,75],"alb.cim":[110,145,180],"alb.torta":[45,60,80],
  "yeso.par":[40,50,65],"yeso.cie":[40,50,70],
  "piso.col":[50,80,120],"piso.zoc":[12,18,25],"piso.azu":[70,100,140],"piso.torta":[45,60,80],
  "pint.int":[10,15,20],"pint.cie":[12,18,25],"pint.ext":[15,20,28],
  "techo.lam":[30,40,60],"techo.est":[45,65,90],"techo.canal":[25,35,50],"techo.losa":[130,175,225],
  "mueb.med":[400,600,900],"mueb.fijo":[500,700,1000],"mueb.otro":[250,400,600],
  "plom.inod":[175,250,350],"plom.lava":[150,200,300],"plom.duch":[150,200,300],"plom.tina":[300,450,650],"plom.fre":[150,200,300],"plom.pila":[150,200,300],
  "plom.lavad":[175,225,300],"plom.cal":[450,600,750],"plom.bomba":[500,650,800],"plom.tinaco":[350,465,600],
  "pyv.pta":[200,300,450],"pyv.por":[600,900,1400],"pyv.ven":[60,90,130],"pyv.balc":[50,80,120],
  "dis.plano":[80,110,140]
};
/* materiales: [descripción, unidad, precio de referencia Q]. El orden es el de la cotización */
var CO_MAT={
  blk:["Block de cemento","u",5.5],cem:["Cemento (saco de 42.5 kg)","sacos",77],are:["Arena de río","m³",200],pie:["Piedrín","m³",250],cern:["Cernido preparado (bolsa 40 kg)","bolsas",45],alis:["Alisado preparado (bolsa 40 kg)","bolsas",50],
  h38:["Varilla de hierro 3/8\" de 6 m","u",27],h14:["Varilla de hierro 1/4\" de 6 m","u",10],ama:["Alambre de amarre","lb",8],
  yp:["Plancha de tabla yeso 1.22 × 2.44","u",82],ypo:["Poste metálico de 2½\"","u",20.75],yca:["Canal metálico de 3.05 m","u",15],yom:["Canal omega de 3.05 m","u",21.5],yan:["Ángulo perimetral de 3.05 m","u",15],
  p61:["Plancha de cielo 61 × 61","u",25],p122:["Plancha de cielo 61 × 122","u",45],vp:["Viga principal de 3.66 m","u",35],t122:["Travesaño de 1.22 m","u",12],t61:["Travesaño de 61 cm","u",7],colg:["Colgante (alambre y clavo)","u",3],
  yto:["Tornillos para tabla yeso (ciento)","cientos",6.5],ypa:["Pasta para juntas (caja de 21.5 kg)","cajas",89],yci:["Cinta para juntas (rollo de 76 m)","rollos",33],
  cer:["Piso cerámico","m²",75],azul:["Azulejo para pared","m²",85],zoc:["Zócalo de cerámica","m",20],peg:["Pegamento para cerámica (bolsa 20 kg)","bolsas",45],sisa:["Sisa o boquilla","kg",12],cru:["Crucetas (bolsa)","bolsas",10],
  pin:["Pintura látex (galón)","gal",99],sel:["Sellador (galón)","gal",90],lij:["Lija","u",5],cint:["Cinta de enmascarar","rollos",15],
  cap:["Capote galvanizado de 8 pies","u",45.95],cost:["Costanera de 6 m","u",115],tlam:["Tornillo para lámina con empaque","u",0.6],canal:["Canal para agua de lluvia","m",45],
  plomp:["Tubería, drenaje y accesorios PVC (por punto)","puntos",150],
  pta:["Puerta con marco y chapa","u",650],ven:["Ventana de aluminio con vidrio","m²",800],balc:["Balcón de hierro para ventana","m²",350],
  mfij:["Melamina, canto y herrajes (por metro de mueble)","m",700]
};
var CO_MAT_DEC={"m³":1,"m":1,"m²":1};      // estas se compran con un decimal; lo demás, entero
/* muebles del catálogo que un carpintero fabrica: los fijos se cobran por metro de ancho; los otros, por pieza (sin marcar) */
var CO_CARP={gab:1,arm:1,closetL:1,walkin:1,cocL:1,cocU:1,aereo:1,alacena:1,esqcoc:1,isla:1,islaf:1,vanity:1,muetv:1,mue:1,librero:1,zapatera:1,mostrador:1,barra:1};
var CO_HACE={cama:1,camas:1,litera:1,cuna:1,mesa:1,mesacen:1,mesalat:1,mesanoc:1,comoda:1,tocador:1,escr:1,escrL:1,banca:1,consola:1,aparador:1,vitrina:1};
var CO_FIX={inod:"inod",bide:"inod",urin:"inod",lava:"lava",vanity:"lava",lava2:"lava2",duch:"duch",duchesq:"duch",tina:"tina",tinaov:"tina",tinaesq:"tina",fre:"fre",islaf:"fre",lavaplat:"fre",pila:"pila",pila2:"pila",lav:"lavad",torre:"lavad",tinaco:"tinaco"};
var CO_FIXN={inod:"Inodoro (agua y drenaje)",lava:"Lavamanos",duch:"Ducha",tina:"Tina",fre:"Lavatrastos o lavavajillas",pila:"Pila",lavad:"Lavadora",cal:"Calentador de agua",bomba:"Bomba de agua",tinaco:"Tinaco"};
var CO_NOTA="Incluye lo descrito arriba. Las cantidades salen del plano y se verifican en obra. No incluye demolición, desalojo de ripio, permisos ni trabajos que no aparezcan en la lista; los extras se cotizan aparte.";
var CQ_T="ele";

function coNom(t){var i;for(i=0;i<CO_T.length;i++)if(CO_T[i][0]===t)return CO_T[i][1];return t}
function coG(t){return(S.cot&&S.cot.g&&S.cot.g[t])||{}}
function coGPon(t,fn){
  if(!S.cot)S.cot={};if(!S.cot.g)S.cot.g={};
  var g=S.cot.g[t]||(S.cot.g[t]={}),k,v;
  fn(g);
  for(k in g){v=g[k];if(v===""||v==null||(typeof v==="object"&&!Object.keys(v).length))delete g[k]}
  if(!Object.keys(g).length)delete S.cot.g[t];
  if(!Object.keys(S.cot.g).length)delete S.cot.g;
  if(!Object.keys(S.cot).length)delete S.cot;
  CQ.pdf=null;
}
/* tu precio, o el de referencia (mano de obra: el medio) */
function coPr(pk){var v=cqYo().pr["l."+pk];return typeof v==="number"?v:(CO_MO[pk]?CO_MO[pk][1]:0)}
function coRef(mk){if(CO_MAT[mk])return CO_MAT[mk][2];var m=/^lam:(\w+):([\d.]+)$/.exec(mk);if(!m)return 0;return coLamRef(m[1],+m[2])}
function coPrM(mk){var v=cqYo().pr["m."+mk];return typeof v==="number"?v:coRef(mk)}
function coLamRef(lam,ft){
  var i,T;for(i=0;i<TECHO_PR.length;i++){T=TECHO_PR[i];if(T[1]===lam&&T[3][ft])return T[3][ft]}
  return ft?Math.round(ft*(lam==="tro"?16.2:6.7)*100)/100:0;
}
function coMatDef(mk){
  if(CO_MAT[mk])return CO_MAT[mk];
  var m=/^lam:(\w+):([\d.]+)$/.exec(mk),T=m&&(TECHO_LAM[m[1]]||TECHO_LAM.ond),ft=m?+m[2]:0;
  return m?["Lámina "+T.n.toLowerCase()+(ft?" de "+ft+" pies":" a la medida"),"u",coRef(mk)]:[mk,"u",0];
}

/* ---------- lo que hay en el plano, de todas las hojas de nivel ---------- */
function coDatos(){
  var D={blk:0,rep:0,cer:0,ali:0,azu:0,ys:0,postes:0,canal:0,lblk:0,lbase:0,colM:0,pintI:0,pintC:0,pintE:0,zoc:0,area:0,base:0,rooms:[],techos:[],techoVisto:false,mueb:[],carp:[],hace:[],fix:{},syms:{},puertas:{},vent:{},ventA:0};
  var niv=nivViews(),keep=S;
  try{niv.forEach(function(v,ix){S=viewHoja(v.i,keep);coNivel(D,v,ix,niv.length)})}finally{S=keep}
  var P=obraPar(),j=P.bj/10,bpm=1/((P.bl+j)*(P.bh+j)/1e4),m3=bpm*((P.bl+j)*P.be*j+P.bh*P.be*j)/1e6*1.3;
  D.bpm=bpm*obraMar();D.cpm=m3*8;D.apm=m3*1.1;D.pintI=Math.max(0,D.pintI);D.pintE=Math.max(0,D.pintE);
  return D;
}
function coNivel(D,v,ix,nn){
  var suf=nn>1?" · "+v.n:"",hid=v.id||"",def=(S.par&&S.par.ht>0)?S.par.ht:2.6,L=ambList(),B=obraBlockCasa();
  D.blk+=B.m2;D.ys+=B.yeso;D.postes+=B.postes;D.canal+=B.canal;
  var nodos={},lb=0,extra=0;
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g||obraMat(w)!=="block")return;
    var l=g.L/S.ppm;lb+=l;extra+=Math.max(0,Math.ceil(l/3-1e-9)-1);
    [g.A,g.B].forEach(function(p){nodos[Math.round(p.x/8)+","+Math.round(p.y/8)]=1});
  });
  D.lblk+=lb;D.colM+=(Object.keys(nodos).length+extra)*def;if(ix===0)D.lbase=lb;
  /* repello, cernido, alisado y azulejo según el acabado de cada cara; lo que no se pinta se descuenta de la pintura */
  var AC=acabSuma(acabParedes());D.rep+=AC.rep;D.cer+=AC.cer;D.ali+=AC.ali;D.azu+=AC.azu;D.pintI-=AC.quitaIn;D.pintE-=AC.quitaOut;
  var ex={};L.forEach(function(z){if(z.r.ex)ex[z.r.id]=1});
  L.forEach(function(inf){
    var r=inf.r,n=(r.n||"Cuarto")+suf,per=0,pu=0;
    inf.faces.forEach(function(fc){(fc.items||[]).forEach(function(it){if(it.k==="d"||it.k==="c"||it.k==="h"||it.k==="g")pu+=it.w})});
    per=Math.max(0,inf.perim-pu);
    var C=obraPisoCalc(inf);
    D.rooms.push({key:hid+"."+r.id,n:n,a:inf.area,ex:!!r.ex,piso:C,cielo:r.cielo||"",cie:r.ex?null:obraCieloCalc(inf,r.cielo||"ty")});
    if(r.ex)return;
    D.area+=inf.area;D.pintI+=inf.net;D.pintC+=inf.ceil;D.zoc+=per;if(ix===0)D.base+=inf.area;
    ambCaras(inf).forEach(function(q){
      if(q.al&&!(q.alId&&ex[q.alId]))return;               // da a otro cuarto de adentro
      var w=wallOf(q.wid);if(w&&obraMat(w)!=="no")D.pintE+=obraNetoTramo(q,inf.ht);
    });
  });
  coNivelTecho(D,v,ix,nn,suf,hid);
  (S.objs||[]).forEach(function(o){
    var ud=UD[o.t],key=hid+"."+o.id,n=obName(o)+suf;
    if(CO_FIX[o.t])D.fix[CO_FIX[o.t]]=(D.fix[CO_FIX[o.t]]||0)+1;
    if(ud&&ud.despiece)D.mueb.push({key:key,o:o,ud:ud,ppm:S.ppm,n:n,w:o.w/S.ppm,h:o.h/S.ppm,ht:o.ht||ud.alto||0});
    else if(CO_CARP[o.t])D.carp.push({key:key,n:n,w:Math.max(o.w,o.h)/S.ppm,ht:o.ht||0});
    else if(CO_HACE[o.t]||ud)D.hace.push({key:key,n:n,w:o.w/S.ppm,h:o.h/S.ppm});
  });
  S.syms.forEach(function(s){if(s.on!==0&&(s.t==="ducha"||s.t==="cal"||s.t==="bomba"))D.syms[s.t]=(D.syms[s.t]||0)+1});
  S.wins.forEach(function(w){
    var k=winKind(w),s=winSpan(w);if(!s||k==="h"||k==="b")return;
    var an=Math.round(s.len/S.ppm*100)/100,al=Math.round(winAl(w)*100)/100,key=k+"|"+an+"|"+al,M=(k==="d"||k==="c"||k==="g")?D.puertas:D.vent;
    if(!M[key])M[key]={k:k,w:an,al:al,n:0};M[key].n++;
    if(M===D.vent)D.ventA+=an*al;
  });
}
/* el techo de cada nivel: el que se puso en la Lista; si no, el de toda la casa en el nivel de arriba */
function coNivelTecho(D,v,ix,nn,suf,hid){
  var t=S.techo,lista=(t&&t.lista&&t.lista.length)?t.lista.slice():[],indep=ambList().filter(function(z){return rmRoofOn(z.r)}).map(function(z){return z.r.id}),visto=!!t||indep.length>0,ya={};
  if(!lista.length){
    if(ix===nn-1)lista=["casa"];
    lista=lista.concat(indep);
  }else if(lista.indexOf("casa")>=0)indep.forEach(function(id){if(lista.indexOf(id)<0)lista.push(id)});
  if(visto)D.techoVisto=true;
  lista.forEach(function(de){
    var uno=de==="casa"?null:de;if(uno&&ya[uno])return;
    var H=techoHuella(uno);if(!H)return;
    var ts=uno?tsGrupo(uno):[];ts.forEach(function(x){ya[x]=1});
    var cfg=techoCfg(uno);
    if(!uno){if(cfg.w>0)H.W=cfg.w;if(cfg.l>0)H.L=cfg.l}
    var C=techoCalc(cfg,H.W,H.L),n=(uno?"techo de "+ts.map(function(x){var r=ambRoom(x);return(r&&r.n)||"Cuarto"}).join(" y "):"techo de toda la casa")+suf;
    D.techos.push({key:hid+"."+de,n:n,C:C,cfg:cfg,def:visto});
  });
}

/* ---------- los renglones de mano de obra de cada oficio ---------- */
function coLin(k,pk,d,q,un,por,def,nota,ex){
  var l={k:k,pk:pk,d:d,q:cqR(q),un:un,por:por||{},def:def!==false,nota:nota||""},i;
  if(ex)for(i in ex)l[i]=ex[i];           // para la descripción: puertas, ventanas y muebles se cuentan por pieza
  return l;
}
function coLineas(t,D){
  var L=[];
  function add(x){if(x.q>0.004)L.push(x)}
  function conc(c,a,p,h8,h4,am){return{cem:c,are:a,pie:p,h38:h8,h14:h4,ama:am}}
  if(t==="alb"){
    add(coLin("lev","alb.lev","Levantado de block",D.blk,"m²",{blk:D.bpm,cem:D.cpm,are:D.apm}));
    var caras=Math.abs(D.rep-D.blk*2)<.05?" (las dos caras)":"";
    add(coLin("rep","alb.rep","Repello"+caras,D.rep,"m²",ACAB_R.rep));
    add(coLin("cer","alb.cer","Cernido o afinado"+(Math.abs(D.cer-D.blk*2)<.05?" (las dos caras)":""),D.cer,"m²",ACAB_R.cer));
    add(coLin("ali","alb.ali","Alisado",D.ali,"m²",ACAB_R.ali));
    add(coLin("col","alb.col","Columnas de 15 × 15 cm",D.colM,"m",ACAB_R.conc,false,"estimado: en las esquinas y cada 3 m"));
    add(coLin("sol","alb.sol","Soleras (humedad, intermedia y corona)",D.lblk*3,"m",ACAB_R.conc,false,"estimado: tres vueltas de todas las paredes"));
    add(coLin("cim","alb.cim","Cimiento corrido de 40 × 20 cm",D.lbase,"m",conc(.72,.044,.062,.75,.6,.15),false,"estimado: bajo las paredes del primer nivel"));
    add(coLin("torta","alb.torta","Torta de concreto (contrapiso)",D.base,"m²",{cem:.43,are:.027,pie:.04},false));
  }
  if(t==="yeso"){
    var ys=D.ys;
    add(coLin("par","yeso.par","Paredes de tabla yeso, dos caras",ys,"m²",{yp:2*obraMar()/OBRA_YESO,ypo:ys?D.postes/ys:0,yca:ys?D.canal/ys:0,yto:64*obraMar()/OBRA_YESO/100,ypa:1.8*obraMar()/21.5,yci:2.8*obraMar()/76}));
    D.rooms.forEach(function(r){
      var C=r.cie;if(!C||!(C.m2>0))return;
      var m=C.m2,por=C.t==="ty"?{yp:C.planchas/m,yom:C.omega/m,yan:C.ang/m,yto:C.torn/100/m,yci:C.cinta/76/m,ypa:C.masilla/21.5/m}
        :{vp:C.principal/m,t122:C.t122/m,t61:(C.t61||0)/m,yan:C.ang/m,colg:C.colg/m};
      if(C.t!=="ty")por[C.t==="122"?"p122":"p61"]=C.planchas/m;
      add(coLin("cie:"+r.key,"yeso.cie","Cielo de "+(C.t==="ty"?"tabla yeso":"planchas "+(C.t==="122"?"61 × 122":"61 × 61"))+" · "+r.n,m,"m²",por,!!r.cielo));
    });
  }
  if(t==="piso"){
    D.rooms.forEach(function(r){
      var C=r.piso,por={cer:obraMar(),peg:.25,sisa:C&&C.m2?C.sisa/C.m2:.3,cru:.1};
      add(coLin("pz:"+r.key,"piso.col","Piso cerámico "+(C?obraCm(C.p.l)+" × "+obraCm(C.p.a)+" ":"")+"· "+r.n,r.a,"m²",por,!r.ex));
    });
    add(coLin("zoc","piso.zoc","Zócalo",D.zoc,"m",{zoc:1.05,peg:.02}));
    add(coLin("azu","piso.azu","Azulejo en paredes",D.azu,"m²",{azul:obraMar(),peg:.3,sisa:.3,cru:.1}));
    add(coLin("torta","piso.torta","Torta de concreto o nivelación",D.area,"m²",{cem:.43,are:.027,pie:.04},false));
  }
  if(t==="pint"){
    var g=rmManos()/rmRinde(),p={pin:g,sel:1/40,lij:.1,cint:.02};
    add(coLin("int","pint.int","Paredes por dentro ("+rmManos()+" manos)",D.pintI,"m²",p));
    add(coLin("cie","pint.cie","Cielos ("+rmManos()+" manos)",D.pintC,"m²",p));
    add(coLin("ext","pint.ext","Paredes por fuera ("+rmManos()+" manos)",D.pintE,"m²",p));
  }
  if(t==="techo"){
    D.techos.forEach(function(T){
      var C=T.C,a=C.area;if(!(a>0))return;
      if(C.forma==="t"){add(coLin("losa:"+T.key,"techo.losa","Losa fundida · "+T.n,a,"m²",{cem:C.cemento/a,are:C.arena/a,pie:C.piedrin/a,h38:C.hierro/a,ama:C.alambre/a},T.def));return}
      var por={tlam:C.tornillos/a,cap:C.capote/a};
      C.largos.forEach(function(x){var k="lam:"+T.cfg.lam+":"+(x.ft||0);por[k]=(por[k]||0)+x.n/a});
      var av=T.def?"":"aún no defines el techo (Ambientes › Techo): márcalo si lo vas a cotizar";
      add(coLin("lam:"+T.key,"techo.lam","Colocación de lámina · "+T.n,a,"m²",por,T.def,av));
      add(coLin("est:"+T.key,"techo.est","Estructura metálica (costaneras) · "+T.n,a,"m²",{cost:C.costanera/a},T.def));
      add(coLin("canal:"+T.key,"techo.canal","Canal de lluvia · "+T.n,C.canal,"m",{canal:1},false));
    });
  }
  if(t==="mueb"){
    D.mueb.forEach(function(m){var d=L.length;add(coLin("dz:"+m.key,"mueb.med","Mueble a medida · "+m.n+" ("+rmL(m.w)+" × "+rmL(m.h)+(m.ht?" × "+rmL(m.ht):"")+unSuf()+")",1,"u",{},true,"",{cat:"m",g:m.n}));if(L.length>d)L[L.length-1].dz=m});
    D.carp.forEach(function(m){add(coLin("ob:"+m.key,"mueb.fijo",m.n+(m.ht?" · alto "+rmL(m.ht)+unSuf():""),m.w,"m",{mfij:1},true,"",{cat:"m",g:m.n}))});
    D.hace.forEach(function(m){add(coLin("ot:"+m.key,"mueb.otro",m.n,1,"u",{},false,"",{cat:"m",g:m.n}))});
  }
  if(t==="plom"){
    var f={},k;for(k in D.fix)f[k]=D.fix[k];
    if(f.lava2){f.lava=(f.lava||0)+2*f.lava2;delete f.lava2}
    if(D.syms.ducha)f.duch=Math.max(f.duch||0,D.syms.ducha);
    if(D.syms.cal)f.cal=D.syms.cal;
    if(D.syms.bomba)f.bomba=D.syms.bomba;
    ["inod","lava","duch","tina","fre","pila","lavad","cal","bomba","tinaco"].forEach(function(x){if(f[x])add(coLin(x,"plom."+x,"Instalar "+CO_FIXN[x].toLowerCase(),f[x],"u",{plomp:1},true,"",{cat:"f",g:CO_FIXN[x].toLowerCase().replace(/ \(.*\)/,"")}))});
  }
  if(t==="pyv"){
    Object.keys(D.puertas).sort().forEach(function(k){var q=D.puertas[k];add(coLin("pta:"+k,q.k==="g"?"pyv.por":"pyv.pta","Instalar "+(q.k==="c"?"puerta corrediza":q.k==="g"?"portón de cochera":"puerta")+" de "+rmL(q.w)+" × "+rmL(q.al)+unSuf(),q.n,"u",{pta:1},true,"",{cat:"p",cn:q.n}))});
    Object.keys(D.vent).sort().forEach(function(k){var q=D.vent[k],a=q.n*q.w*q.al;add(coLin("ven:"+k,"pyv.ven","Instalar "+q.n+(q.n===1?" ventana":" ventanas")+" de "+rmL(q.w)+" × "+rmL(q.al)+unSuf()+(q.k==="l"?" (celosía)":q.k==="m"?" (malla)":q.k==="f"?" (fija)":""),a,"m²",{ven:1},true,"",{cat:"v",cn:q.n}))});
    add(coLin("balc","pyv.balc","Balcones de hierro en las ventanas",D.ventA,"m²",{balc:1},false));
  }
  if(t==="dis")add(coLin("plano","dis.plano","Diseño y planos (plantas, vistas y listas)",D.area,"m²",{}));
  return L;
}

/* ---------- las cuentas de un oficio ---------- */
function coRed(un,x){return CO_MAT_DEC[un]?Math.ceil(x*10-1e-6)/10:Math.ceil(x-1e-6)}
function coCalc(t,D){
  var yo=cqYo(),g=coG(t),off=g.off||{},on=g.on||{},qv=g.q||{},gan=1+(+yo.gan||0)/100,lin=coLineas(t,D),mo=[],suma={},dz=[];
  lin.forEach(function(l){
    l.on=l.def?!off[l.k]:!!on[l.k];l.q0=l.q;if(qv[l.k]!=null)l.q=qv[l.k];
    l.p=coPr(l.pk);l.t=cqR(l.q*l.p);
    if(!l.on||!(l.q>0))return;
    mo.push({d:l.d,q:l.q,un:l.un,p:l.p,t:l.t,cat:l.cat,g:l.g,cn:l.cn});
    if(l.dz)dz.push(l.dz);
    var k;for(k in l.por)if(l.por[k]>0)suma[k]=(suma[k]||0)+l.q*l.por[k];
  });
  var x=(g.x||[]).map(function(e,i){return{i:i,d:e.d,un:e.un||"u",q:+e.q||0,p:+e.p||0,t:cqR((+e.q||0)*(+e.p||0))}});
  x.forEach(function(e){if((e.d||e.t)&&e.q>0)mo.push({d:e.d||"Otro trabajo",q:e.q,un:e.un,p:e.p,t:e.t})});
  var orden=Object.keys(CO_MAT),mats=[],mat=[],sin=0;
  Object.keys(suma).sort(function(a,b){var i=orden.indexOf(a),j=orden.indexOf(b);return(i<0?999:i)-(j<0?999:j)||a.localeCompare(b,"es",{numeric:true})}).forEach(function(k){
    var d=coMatDef(k),q0=coRed(d[1],suma[k]),q=qv["m."+k]!=null?qv["m."+k]:q0,pb=coPrM(k),p=pb>0?cqR(pb*gan):null,act=!off["m."+k];
    var m={k:k,d:d[0],un:d[1],q0:q0,q:q,pb:pb,p:p,t:p==null?0:cqR(q*p),on:act};
    mats.push(m);
    if(act&&q>0){mat.push({d:m.d,q:q,un:m.un,p:p,t:m.t});if(p==null)sin++}
  });
  /* los muebles a medida: láminas, canto y herrajes de su despiece (acomodando las piezas juntas) */
  var dzl=[];
  if(dz.length){
    var items=dz.map(function(m){return{lab:m.n,res:dzRunOf(m.o,m.ud,m.ppm),o:m.o,ud:m.ud}});
    dzBuy(dzGroups(items,dzKerf(),dzTrim())).lines.forEach(function(l){
      if(l.info)return;
      var q=l.p>0?Math.round(l.t/l.p*100)/100:l.q,p=l.p>0?cqR(l.p*gan):null,m={d:l.s.replace(/ — .*$/,""),un:l.u||"u",q:q,p:p,t:p==null?0:cqR(q*p)};
      dzl.push(m);mat.push(m);if(p==null)sin++;
    });
  }
  var xm=(g.xm||[]).map(function(e,i){return{i:i,d:e.d,un:e.un||"u",q:+e.q||0,p:+e.p||0,t:cqR((+e.q||0)*(+e.p||0)*gan)}});
  xm.forEach(function(e){if((e.d||e.t)&&e.q>0)mat.push({d:e.d||"Otro material",q:e.q,un:e.un,p:e.p?cqR(e.p*gan):null,t:e.t})});
  var yt={};var k2;for(k2 in yo)yt[k2]=yo[k2];yt.mat=g.mat||yo.mat;
  var q=cqTotales(yt,mo,mat,(g.ex||[]).filter(function(e){return e.d||e.m>0}),sin);
  q.lin=lin;q.mats=mats;q.dzl=dzl;q.x=x;q.xm=xm;q.nota=g.nota!=null?g.nota:CO_NOTA;q.num=cqNumero()+"-"+CO_SUF[t];q.t=t;
  q.titulo=coNom(t);q.matTxt="Materiales de "+coNom(t).toLowerCase()+" (lista completa a pedido).";
  q.desc=coDesc(t,mo);
  return q;
}
/* «118.3 m² de levantado de block y 2 × closet»: los renglones iguales de varios cuartos van sumados */
function coBaja(x){return/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ ]/.test(x)?x.charAt(0).toLowerCase()+x.slice(1):x}
function coDesc(t,mo){
  var G=[],ix={},p=0,v=0,F=[];
  var junta=function(l){return l.length>1?l.slice(0,-1).join(", ")+" y "+l[l.length-1]:l[0]};
  mo.forEach(function(m){
    if(m.cat==="f"){F.push((m.q>1?cqR(m.q)+" × ":"")+m.g);return}
    if(m.cat==="p"){p+=m.cn;return}
    if(m.cat==="v"){v+=m.cn;return}
    var pieza=m.cat==="m",n=coBaja(String(pieza?m.g:m.d).split(" · ")[0]),un=pieza?"u":m.un,k=n+"|"+un;
    if(!ix[k]){ix[k]={n:n,un:un,q:0};G.push(ix[k])}
    ix[k].q+=pieza?1:m.q;
  });
  var s=G.map(function(x){return x.un==="u"?(x.q===1?x.n:cqR(x.q)+" × "+x.n):fmtDec(x.q,1,false)+" "+x.un+" de "+x.n});
  if(p||v)s.unshift("instalación de "+[p?p+(p===1?" puerta":" puertas"):"",v?v+(v===1?" ventana":" ventanas"):""].filter(Boolean).join(" y "));
  if(F.length)s.unshift("instalación de "+junta(F));
  if(s.length>4)s=s.slice(0,3).concat((s.length-3)+" más");
  return coNom(t)+(s.length?": "+junta(s)+".":".");
}
/* el oficio que sea, con sus cuentas (electricidad usa las suyas) */
function coQ(t,D){return t==="ele"?cqCalc():coCalc(t,D)}
/* todas las cotizaciones marcadas, en una sola */
function coResumen(D){
  var yo=cqYo(),off=coG("res").off||{},grupos=[];
  CO_T.forEach(function(c){
    var t=c[0];if(t==="res")return;
    var q=coQ(t,D),sinPr=!(q.total>0);if(sinPr&&!(t==="ele"&&q.mo.length))return;
    grupos.push({t:t,n:c[1],q:q,on:!sinPr&&!off[t],sinPr:sinPr});
  });
  function s(k){return cqR(grupos.reduce(function(a,g){return a+(g.on?g.q[k]:0)},0))}
  var total=s("total"),ant=cqR(total*(+yo.ant||0)/100);
  var on=grupos.filter(function(g){return g.on});
  return{yo:yo,grupos:on,todos:grupos,mo:[],mat:[],ot:[],sin:s("sin"),sMO:s("sMO"),sMat:s("sMat"),sOt:s("sOt"),base:s("base"),iva:s("iva"),total:total,ant:ant,saldo:cqR(total-ant),
    nota:coG("res").nota!=null?coG("res").nota:CO_NOTA,num:cqNumero()+"-"+CO_SUF.res,t:"res",titulo:"Resumen de obra",
    desc:on.length?"Obra completa: "+on.map(function(g){return g.n.toLowerCase()}).join(", ")+".":"Obra."};
}

/* ---------- la pantalla de un oficio ---------- */
function coN(n){return n==null?"":fmtDec(n,2,false)}
function coVacio(t){
  return({alb:"No hay paredes de block en el plano.",
    yeso:"En Ambientes › Block marca qué paredes son de tabla yeso; el cielo se elige en Ambientes › Cielo.",
    piso:"Arma los ambientes (cuartos) en el plano para medir el piso.",pint:"Arma los ambientes en el plano para medir paredes y cielos.",
    techo:"Define el techo en Ambientes › Techo.",mueb:"Pon muebles en el plano (gabinetes, closets, muebles a medida).",
    plom:"Pon inodoros, lavamanos, duchas y pilas en el plano.",pyv:"Pon puertas y ventanas en el plano.",dis:"Arma los ambientes en el plano para medir el área."})[t]||"";
}
function coIn(ui,lab,val,fn,cls,ph){
  var i=h("input",{type:"text",inputmode:"decimal","aria-label":lab,class:cls,placeholder:ph||""});i.value=val;
  i.addEventListener("input",function(){fn(i.value,i);ui.suma()});
  i.addEventListener("change",function(){commit()});
  return i;
}
function coCheck(lab,on,fn){
  var c=h("input",{type:"checkbox","aria-label":lab});c.checked=on;
  c.addEventListener("change",function(){fn(c.checked);commit();openCotizar()});
  return c;
}
/* marcar o desmarcar un renglón: se guarda solo lo distinto de como viene */
function coMarca(t,k,def,v){coGPon(t,function(g){var f=def?"off":"on",m=g[f]||(g[f]={});if(def===v)delete m[k];else m[k]=1})}
function coCant(t,k,v){coGPon(t,function(g){var m=g.q||(g.q={});if(String(v).trim()==="")delete m[k];else m[k]=cqNum(v)})}
function coPrecioPon(pre,k,v){var y=cqYo();if(String(v).trim()==="")delete y.pr[pre+k];else y.pr[pre+k]=cqNum(v);cqPon("pr",y.pr)}
/* los renglones que agregas a mano (mano de obra o materiales) */
function coExtras(ui,f,lista,nombre){
  var t=ui.t,box=ui.box;
  function guarda(i,k,v){coGPon(t,function(g){var l=g[f]||(g[f]=[]);if(!l[i])l[i]={d:"",un:"u",q:1,p:0};l[i][k]=(k==="q"||k==="p")?cqNum(v):v})}
  lista.forEach(function(e){
    var d=h("input",{type:"text","aria-label":nombre+": qué es",placeholder:nombre==="Material"?"Qué material":"Qué trabajo"});d.value=e.d||"";
    d.addEventListener("input",function(){guarda(e.i,"d",d.value);ui.suma()});d.addEventListener("change",function(){commit()});
    var u=h("input",{type:"text","aria-label":nombre+": unidad",class:"cou"});u.value=e.un;
    u.addEventListener("input",function(){guarda(e.i,"un",u.value);ui.suma()});u.addEventListener("change",function(){commit()});
    var tot=h("b",{});
    box.appendChild(h("div",{class:"coli"},[
      h("div",{class:"coxh"},[d,mkBtn("✕","mini",function(){coGPon(t,function(g){var l=(g[f]||[]).slice();l.splice(e.i,1);g[f]=l});commit();openCotizar()},"Quitar")]),
      h("div",{class:"coln"},[coIn(ui,nombre+": cantidad",coN(e.q),function(v){guarda(e.i,"q",v)},"coq"),u,h("span",{class:"cqm",text:"× "+PR.mon}),coIn(ui,nombre+": precio",e.p?coN(e.p):"",function(v){guarda(e.i,"p",v)},"cop","0"),tot])]));
    ui.pinta.push(function(z){var a=(f==="x"?z.x:z.xm)[e.i];tot.textContent=a?prMoneda(a.t):""});
  });
  box.appendChild(h("div",{class:"acts l"},[mkBtn("+ "+(nombre==="Material"?"Material":"Renglón"),"mini",function(){
    coGPon(t,function(g){var l=(g[f]||[]).slice();l.push({d:"",un:"u",q:1,p:0});g[f]=l});openCotizar();
  },nombre==="Material"?"Agregar un material":"Agregar un trabajo")]));
}
function coUI(ui,q){
  var t=ui.t,box=ui.box,sec=ui.sec,g=coG(t),yo=cqYo(),mat=g.mat||yo.mat;
  sec("Mano de obra: tu precio por unidad");
  if(!q.lin.length)box.appendChild(h("p",{class:"fine",text:coVacio(t)}));
  else{
    /* tres niveles de referencia: el puntito marca el que está puesto */
    var niv=h("div",{class:"cqniv coniv",role:"group","aria-label":"Precios de referencia de mano de obra"}),armado=-1;
    var igual=function(i){return q.lin.every(function(l){return coPr(l.pk)===CO_MO[l.pk][i]})},hay=q.lin.filter(function(l){return l.on});
    ["Económico","Medio","Alto"].forEach(function(n,i){
      var on=igual(i),b=h("button",{type:"button",class:on?"on":"","aria-pressed":on?"true":"false"},[h("span",{text:n}),h("b",{text:prMoneda(hay.reduce(function(a,l){return a+l.q*CO_MO[l.pk][i]},0))})]);
      b.addEventListener("click",function(){
        if(armado!==i&&!igual(0)&&!igual(1)&&!igual(2)){armado=i;toast("Toca otra vez para cambiar tus precios por los de referencia");return}
        var y=cqYo();q.lin.forEach(function(l){y.pr["l."+l.pk]=CO_MO[l.pk][i]});cqPon("pr",y.pr);openCotizar();
      });
      niv.appendChild(b);
    });
    box.appendChild(niv);
    box.appendChild(h("p",{class:"fine",text:"Precios de referencia de Guatemala (publicados en 2026 y estimaciones): revísalos antes de enviar. Marca lo que vas a hacer; las cantidades salen del plano y las puedes cambiar."}));
  }
  q.lin.forEach(function(l){
    var tot=h("b",{"data-l":l.k});
    var pr=coIn(ui,"Precio de "+l.d,coN(l.p),function(v,i){
      coPrecioPon("l.",l.pk,v);
      Array.prototype.forEach.call(box.querySelectorAll('input[data-pk="'+l.pk+'"]'),function(x){if(x!==i)x.value=coN(coPr(l.pk))});
    },"cop","0");
    pr.setAttribute("data-pk",l.pk);
    box.appendChild(h("div",{class:"coli"+(l.on?"":" off"),"data-k":l.k},[
      h("label",{class:"colh"},[coCheck("Incluir "+l.d,l.on,function(v){coMarca(t,l.k,l.def,v)}),h("span",{},[l.d,l.nota?h("small",{text:l.nota}):null])]),
      h("div",{class:"coln"},[coIn(ui,"Cantidad de "+l.d,coN(l.q),function(v){coCant(t,l.k,v)},"coq",coN(l.q0)),h("span",{class:"cou",text:l.un}),h("span",{class:"cqm",text:"× "+PR.mon}),pr,tot])]));
    ui.pinta.push(function(z){var a=z.lin.filter(function(x){return x.k===l.k})[0];tot.textContent=a&&a.on?prMoneda(a.t):"—"});
  });
  coExtras(ui,"x",q.x,"Trabajo");
  if(t==="alb"||t==="pint"||t==="piso")box.appendChild(mkBtn("Acabados de cada pared","mini",function(){acabOpen()},"Elegir repello, cernido, alisado, azulejo o pintura de cada cara"));

  if(t!=="dis"||q.xm.length){
    sec("Materiales");
    box.appendChild(mkSeg("",[["inc","Van incluidos"],["cli","Los compra el cliente"]],mat,function(v){coGPon(t,function(z){z.mat=v});commit();openCotizar()}));
    if(mat==="inc"){
      var gi=coIn(ui,"Tu ganancia sobre materiales (%)",yo.gan||"",function(v){cqPon("gan",cqNum(v))},"","0");
      box.appendChild(h("div",{class:"cqg"},[h("label",{class:"cqf"},[h("span",{text:"Tu ganancia sobre materiales (%)"}),gi])]));
      box.appendChild(h("div",{class:"acts l"},[mkTog("Detalle en el PDF",!!yo.det,function(){cqPon("det",yo.det?0:1);openCotizar()},"Cada material con su precio, o un solo renglón con el total")]));
    }else box.appendChild(h("p",{class:"fine",text:"El cliente los compra: el PDF lleva la lista con cantidades, sin precios."}));
    q.mats.forEach(function(m){
      var tot=h("b",{}),cant=coIn(ui,"Cantidad de "+m.d,coN(m.q),function(v){coCant(t,"m."+m.k,v)},"coq",coN(m.q0));
      var fila=[cant,h("span",{class:"cou",text:m.un})];
      if(mat==="inc")fila.push(h("span",{class:"cqm",text:"× "+PR.mon}),coIn(ui,"Precio de "+m.d,m.pb?coN(m.pb):"",function(v){coPrecioPon("m.",m.k,v)},"cop","0"),tot);
      box.appendChild(h("div",{class:"coli"+(m.on?"":" off")},[
        h("label",{class:"colh"},[coCheck("Incluir "+m.d,m.on,function(v){coMarca(t,"m."+m.k,true,v)}),h("span",{text:m.d})]),
        h("div",{class:"coln"},fila)]));
      ui.pinta.push(function(z){
        var a=z.mats.filter(function(x){return x.k===m.k})[0];
        if(document.activeElement!==cant)cant.value=a?coN(a.q):"0";
        cant.placeholder=a?coN(a.q0):"0";
        tot.textContent=a&&a.on&&a.p!=null?prMoneda(a.t):"—";
      });
    });
    if(q.dzl.length){
      box.appendChild(h("p",{class:"fine",text:"Del despiece de los muebles marcados (los precios se cambian en el catálogo del despiece):"}));
      q.dzl.forEach(function(m){box.appendChild(h("div",{class:"codz"},[h("span",{text:m.d+" — "+coN(m.q)+" "+m.un}),h("b",{text:mat==="inc"&&m.p!=null?prMoneda(m.t):""})]))});
    }
    coExtras(ui,"xm",q.xm,"Material");
  }

  sec("Otros cobros");
  var ex=(g.ex||[]).slice();
  ex.forEach(function(x,k){
    var a=h("input",{type:"text","aria-label":"Qué es",placeholder:"Ej. flete o desalojo"}),b=h("input",{type:"text",inputmode:"decimal","aria-label":"Cuánto",placeholder:"0"});
    a.value=x.d||"";b.value=x.m||"";
    function gu(){ex[k]={d:a.value,m:cqNum(b.value)};coGPon(t,function(z){z.ex=ex.slice()});ui.suma()}
    a.addEventListener("input",gu);b.addEventListener("input",gu);a.addEventListener("change",function(){commit()});b.addEventListener("change",function(){commit()});
    box.appendChild(h("div",{class:"cqex"},[a,h("span",{class:"cqm",text:PR.mon}),b,mkBtn("✕","mini",function(){ex.splice(k,1);coGPon(t,function(z){z.ex=ex.slice()});commit();openCotizar()},"Quitar")]));
  });
  box.appendChild(h("div",{class:"acts l"},[mkBtn("+ Otro cobro","mini",function(){ex.push({d:"",m:0});coGPon(t,function(z){z.ex=ex.slice()});openCotizar()})]));
}
/* ---------- todas juntas ---------- */
function coUIResumen(ui,q){
  var box=ui.box;
  ui.sec("Todas las cotizaciones de este plano");
  if(!q.todos.length)box.appendChild(h("p",{class:"fine",text:"Todavía no hay nada que cotizar: arma el plano o elige precios en cada oficio."}));
  q.todos.forEach(function(g){
    var tot=h("b",{}),det=h("small",{});
    box.appendChild(h("div",{class:"cores"+(g.on?"":" off"),"data-t":g.t},[
      h("label",{class:"colh"},[coCheck("Incluir "+g.n,g.on,function(v){coMarca("res",g.t,true,v)}),h("span",{},[g.n,det])]),
      tot,mkBtn("Abrir","mini",function(){openCotizar(g.t)},"Abrir la cotización de "+g.n.toLowerCase())]));
    ui.pinta.push(function(z){
      var a=z.todos.filter(function(x){return x.t===g.t})[0];if(!a)return;
      tot.textContent=prMoneda(a.q.total);
      det.textContent=a.sinPr?"falta tu precio por punto: ábrela para ponerlo":"mano de obra "+prMoneda(a.q.sMO)+(a.q.yo.mat==="cli"?" · materiales los compra el cliente":" · materiales "+prMoneda(a.q.sMat));
    });
  });
  box.appendChild(h("p",{class:"fine",text:"Cada una se manda sola desde su pestaña; aquí sale un solo PDF con las que marques."}));
}
