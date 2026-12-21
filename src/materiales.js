/* ================= BIBLIOTECA DE MATERIALES =================
   Tableros, tapacantos, puertas, marcos, maderas y herrajes con su precio, color, espesor y tamaño de lámina.
   Trae los precios de referencia de Maderas San Miguel (sanmiguelmadera.com, diciembre 2026; el precio de un tablero es por lámina) y los colores
   medidos de las fotos de su catálogo cuando se pudo, o puestos por el nombre. Todo se puede cambiar, agregar o quitar.
   Se guarda solo lo que cambias, en este aparato: {ed: cambios a un material del catálogo, ad: materiales propios, de: los que quitaste,
   mon: la moneda, cn: a qué equivale el canto delgado y el grueso, hp: precio de cada herraje por su nombre}. */
var MAT_KEY=KEY+"-mat";
var MAT_T=[["mel","Melamina"],["mdf","MDF"],["agl","Aglomerado"],["ply","Plywood"],["res","Respaldos"],["mad","Madera"],["top","Tapas"],["tap","Tapacanto"],["pta","Puertas"],["mar","Marcos"],["her","Herrajes"]];
var MAT_SZ={A:[2440,1830],B:[2440,1220],C:[2440,1300],D:[2440,610]};   // 6′ × 8′, 4′ × 8′, 1.30 m × 8′, 2′ × 8′
/* las pulgadas como las anuncia el catálogo y los mm comerciales que les tocan: un tablero de 5/8″ mide 16 mm, uno de 3/4″ mide 19 mm */
var MAT_EI=[["1/8",.125,3],["3/16",.1875,4.8],["1/4",.25,6],["3/8",.375,9],["1/2",.5,12],["5/8",.625,16],["3/4",.75,19],["1",1,25]];
var MAT_U=[["lámina","lámina"],["pza","pieza"],["m","metro"],["par","par"],["juego","juego"],["lata","lata"]];
var MAT_SEED=null,MAT_ST=null,MAT_LIST=null,MAT_MAP={};
function matTk(t){var i;for(i=0;i<MAT_T.length;i++)if(MAT_T[i][0]===t)return MAT_T[i][1];return""}
function matHex(c){return typeof c==="string"&&/^#[0-9a-fA-F]{6}$/.test(c)}
function matIdOk(id){return typeof id==="string"&&/^[a-z0-9_-]{1,40}$/.test(id)}

/* ---------- el catálogo de partida ---------- */
function matSeed(){
  if(MAT_SEED)return MAT_SEED;
  var L=[];
  /* id, tipo, nombre, marca, espesor (mm), tamaño de lámina, con veta, precio, unidad, color, color medido de la foto, nota */
  function a(id,t,n,b,e,sz,v,p,u,c,m,d){L.push({id:id,t:t,n:n,b:b||"",e:e||0,h:sz?MAT_SZ[sz].slice():null,w:0,v:v?1:0,p:p,u:u||"lámina",c:c||"",cm:m?1:0,d:d||""})}
  function mel(list,b,e,p,pre){list.forEach(function(r){a((pre||"mel-")+r[0],"mel","Melamina "+r[1],b,e,"A",r[2],p,"lámina",r[3],r[4])})}
  /* melaminas de 5/8″ (16 mm), lámina de 6′ × 8′: id, nombre, veta, color, color medido */
  mel([["nativa","Nativa",1,"#7e5b40",1],["jerez","Jerez",1,"#ad9a8a",1],["seda","Seda giorno",0,"#b6afa5",1],["jade","Jade (verde) super mate",0,"#9bae98",1],
    ["coigue","Coigue chocolate",1,"#825d3e",1],["negra-sm","Negra super mate",0,"#2c2d28",1],["provenzal","Roble provenzal",1,"#9c8f85",1],
    ["cendra","Cendra escandinavo",1,"#827a70",1],["wengue","Wengue",1,"#2b1e19",1],["cava","Roble cava",1,"#a08c83",1],["marmara","Marmara",1,"#a39a8e",0],
    ["rustico","Rústico",1,"#8a6a4a",0],["pinot","Pinot gris",1,"#a59892",1],["gris-humo","Gris humo (gray blue) supermate",0,"#8d8c92",1],
    ["okuzai","Okuzai",1,"#9e7b5a",1],["arcilla","Arcilla",0,"#b9a48f",0],["enebro","Enebro",1,"#8a7458",0],["teka","Teka ártico",1,"#c9b79c",0],
    ["roja","Roja",0,"#a8322d",0],["caramelo","Caramelo",1,"#b87a3d",0],["platino","Platino",0,"#b9bcc0",0],["terracota","Nogal terracota",1,"#7a4a35",0],
    ["cerezo","Cerezo",1,"#9a4f2e",0],["peral","Peral",1,"#d3b57f",0]],"Vesto",16,474);
  mel([["maderela","Maderela",1,"#b0a299",1],["oxido","Óxido",1,"#8c4b32",0],["cherry","Cherry",1,"#7e3a2a",0],["almendra","Almendra",0,"#d8c3a0",0]],"Alianza",16,441);
  a("mel-blanca-alianza","mel","Melamina Blanca","Alianza",16,"A",0,329,"lámina","#ededed",1);
  mel([["roble-claro","Roble claro TMX",1,"#c2ae9a",1],["britanico","Nogal británico TMX",1,"#48453e",1],["rovere","Rovere wengue",1,"#4a362c",0],
    ["paris","Nogal París",1,"#6b4a38",0],["negra-tbag","Negra",0,"#1f1f1f",0],["gris-madera","Gris madera",1,"#8a8a85",0]],"TBAG",16,435);
  a("mel-blanca-tbag","mel","Melamina Blanca","TBAG",16,"A",0,369,"lámina","#f7f7f8",1);
  a("mel-amazonico","mel","Melamina Nogal amazónico","Masisa",16,"A",1,545,"lámina","#573525",1);
  /* de 3/4″ (19 mm) y de 1″ (25 mm) */
  a("mel-wengue-19","mel","Melamina Wengue","Vesto",19,"A",1,566,"lámina","#2a1d19",1);
  a("mel-negra-19","mel","Melamina Negra","Vesto",19,"A",0,545,"lámina","#1f1f1f",0);
  a("mel-rustico-19","mel","Melamina Roble rústico","Vesto",19,"A",1,566,"lámina","#8a6a4a",0);
  a("mel-negra-25","mel","Melamina Negra","Alianza",25,"A",0,630,"lámina","#060504",1);
  a("mel-blanca-25","mel","Melamina Blanca","",25,"A",0,633,"lámina","#f4f4f2",0);
  a("mel-wengue-25","mel","Melamina Wengue","",25,"A",1,704,"lámina","#2a1d19",0);
  /* MDF, aglomerado, plywood y respaldos */
  a("mdf-negro","mdf","MDF negro brillo","SM",16,"B",0,438,"lámina","#151515",0);
  a("mdf-trupan","mdf","MDF Trupan","",16,"A",0,347,"lámina","#c9aa80",0);
  [["agl-6",6,"B",102],["agl-9",9,"A",235],["agl-12",12,"B",214.5],["agl-16",16,"B",311],["agl-19",19,"A",413.5],["agl-25",25,"A",445]].forEach(function(r){a(r[0],"agl","Aglomerado crudo","",r[1],r[2],0,r[3],"lámina","#cdb48c",0)});
  a("ply-sangre","ply","Plywood sangre","",16,"B",1,313,"lámina","#c9a074",0);
  a("ply-caoba","ply","Enchapado caoba 2C","Macosa",16,"B",1,366,"lámina","#8a4b2f",0);
  a("ply-maple","ply","Tablero maple butt joint","",19,"B",1,837,"lámina","#d9b98a",0);
  a("res-fibra-3","res","Respaldo de fibra 3 mm","Macosa",3,"C",0,61.5,"lámina","#9b7a52",0,"Medida 1.30 × 2.44 m; el tipo de tablero está por confirmar");
  a("res-fibra-4","res","Respaldo de fibra 3/16″","Macosa",4.8,"C",0,69,"lámina","#9b7a52",0,"Medida 1.30 × 2.44 m; el tipo de tablero está por confirmar");
  a("res-wengue","res","Respaldo wengue","",3,"B",0,97,"lámina","#3e2b24",0);
  a("res-nogal","res","Respaldo nogal terracota","Vesto",3,"A",0,146,"lámina","#7a4a35",0);
  /* madera y tapas */
  a("mad-teca-16","mad","Tablero de teca","",16,"D",1,400,"lámina","#a8743a",0);
  a("mad-teca-19","mad","Tablero de teca","",19,"B",1,895,"lámina","#a8743a",0);
  a("mad-pino-1x4","mad","Pino 1″ × 4″ × 8′","",0,"",1,36,"pza","#d3b27b",0);
  a("mad-teca-1x2","mad","Teca 1″ × 2″ × 8′","",0,"",1,21,"pza","#a8743a",0);
  a("mad-teca-1x3","mad","Teca 1″ × 3″ × 8′","",0,"",1,32,"pza","#a8743a",0);
  a("mad-teca-1x6","mad","Teca 1″ × 6″ × 8′","",0,"",1,74,"pza","#a8743a",0);
  a("mad-zocalo","mad","Zócalo de pino tratado 1″ × 4″ × 8′","",0,"",1,61.5,"pza","#c9a46a",0);
  a("top-kober-8","top","Tapa o barra Kober 8′","Kober",0,"",0,930,"pza","",0);
  a("top-kober-12","top","Tapa o barra Kober 12′","Kober",0,"",0,2299,"pza","",0);
  /* tapacantos: precio por metro (confirma en la tienda) */
  function tap(id,n,b,e,w,p,c){L.push({id:id,t:"tap",n:n,b:b,e:e,h:null,w:w,v:0,p:p,u:"m",c:c,cm:0,d:"Precio por metro de referencia; confirma en la tienda"})}
  tap("tap-blanco","Tapacanto blanco","",0.4,16,0.75,"#f4f2ec");tap("tap-cedro","Tapacanto cedro","",0.4,28,3,"#b0703e");
  tap("tap-chocolate","Tapacanto chocolate","",0.4,19,1.5,"#5a3a2a");tap("tap-negro","Tapacanto negro","",0.4,0,3.5,"#1d1d1d");
  tap("tap-aluminio","Tapacanto aluminio","Tece",1,19,3.5,"#b8bcc4");tap("tap-graybl","Tapacanto gray blue","Tece",2,22,5.5,"#8d8c92");
  /* puertas y marcos (por pieza; el precio cambia con el ancho, de 60 a 100 cm) */
  [["okoume","plywood Okoume",308],["colonial","Colonial fondeada",366],["cremona","Cremona",366],["col-wengue","Colonial pintada wengue",533],
   ["col-blanca","Colonial pintada blanca",475],["toscana","Toscana",799],["radiata","Radiata",879]].forEach(function(r){
    L.push({id:"pta-"+r[0],t:"pta",n:"Puerta "+r[1],b:"",e:0,h:null,w:0,v:0,p:r[2],u:"pza",c:"",cm:0,d:"Precio de referencia; cambia con el ancho (60 a 100 cm)"})});
  [["wengue","de madera pintada wengue (Cavero)",180],["pino","de pino Cavero 7′",152],["pino-t","de pino tratado",219],["pvc","de PVC wengue o bellota",820]].forEach(function(r){
    L.push({id:"mar-"+r[0],t:"mar",n:"Marco "+r[1],b:"",e:0,h:null,w:0,v:0,p:r[2],u:"pza",c:"",cm:0,d:"Precio de referencia por pieza"})});
  /* herrajes de ferretería */
  [["bisagra","Bisagra de canto visto",15,"pza"],["bisagra-mc","Bisagra de medio canto",15,"pza"],["bisagra-ce","Bisagra de canto escondido",15,"pza"],
   ["push","Abre-puertas push",30,"pza"],["reten","Retén de puerta",10,"pza"],["riel","Riel PL-2550 de 2 m",75,"pza"],["guia","Guía D-52 de 2 m",90,"pza"],
   ["pilar64","Pilar doble de 64 cm",40,"par"],["pilar128","Pilar doble de 128 cm",95,"par"],["pilar160","Pilar doble de 160 cm",120,"par"],
   ["corredera","Corredera DN-80 (repuesto)",45,"pza"],["tope","Tope de puerta de closet",10,"pza"],["guia-closet","Guía de closet",6,"pza"],
   ["halador","Haladores estilo granero",160,"pza"],["suave","Kit de cierre suave para puerta granero",140,"juego"]].forEach(function(r){
    L.push({id:"her-"+r[0],t:"her",n:r[1],b:"",e:0,h:null,w:0,v:0,p:r[2],u:r[3],c:"",cm:0,d:""})});
  /* los que el catálogo anuncia en pulgadas (los demás, en mm) */
  (function(){
    var EI0={mel:{16:"5/8",19:"3/4",25:"1"},agl:{6:"1/4",9:"3/8",12:"1/2",16:"5/8",19:"3/4",25:"1"}},ID0={"mdf-negro":"5/8","ply-maple":"3/4","res-fibra-4":"3/16"};
    L.forEach(function(x){var t=EI0[x.t];if(t&&t[x.e])x.ei=t[x.e];if(ID0[x.id])x.ei=ID0[x.id]});
  })();
  MAT_SEED=L;
  return L;
}

/* ---------- lo que se guarda ---------- */
function matNum(v,a,b,d,dec){v=simNum(v,a,b,d);return Math.round(v*dec)/dec}
function matCleanF(f,full){
  if(!f||typeof f!=="object"||Array.isArray(f))return null;
  var o={},v,L,W;
  if(f.t!==undefined){if(matTk(f.t))o.t=f.t;else if(full)return null}else if(full)return null;
  if(f.n!==undefined){v=simStr(f.n,60);if(v)o.n=v;else if(full)return null}else if(full)return null;
  if(f.b!==undefined)o.b=simStr(f.b,30);
  if(f.e!==undefined)o.e=matNum(f.e,0,200,0,100);
  if(f.w!==undefined)o.w=matNum(f.w,0,3000,0,10);
  if(f.ei!==undefined){v=String(f.ei==null?"":f.ei).trim();o.ei=/^\d{1,2}( \d{1,2}\/\d{1,2}|\/\d{1,2})?$/.test(v)?v:""}
  if(f.h!==undefined){
    if(Array.isArray(f.h)&&f.h.length>=2){L=simNum(f.h[0],100,6000,0);W=simNum(f.h[1],100,6000,0);o.h=(L>0&&W>0)?[Math.round(Math.max(L,W)),Math.round(Math.min(L,W))]:null}
    else o.h=null;
  }
  if(f.v!==undefined)o.v=f.v?1:0;
  if(f.p!==undefined)o.p=matNum(f.p,0,1e6,0,100);
  if(f.pc!==undefined)o.pc=f.pc?1:0;                  // 1 = ese precio lo puso «Actualizar mis precios» con un catálogo (no lo cambiaste tú)
  if(f.u!==undefined)o.u=simStr(f.u,8)||"pza";
  if(f.c!==undefined){if(matHex(f.c))o.c=f.c.toLowerCase();else if(f.c===""||full)o.c=""}
  if(f.cm!==undefined)o.cm=f.cm?1:0;
  if(f.d!==undefined)o.d=simStr(f.d,140);
  return o;
}
function matCnClean(c){
  if(!c||typeof c!=="object"||Array.isArray(c))return null;
  var o={};
  if(c.e!==undefined)o.e=matNum(c.e,0.05,20,0,100);
  if(c.p!==undefined)o.p=matNum(c.p,0,1e5,0,100);
  if(c.lib!==undefined)o.lib=matIdOk(c.lib)?c.lib:"";
  return Object.keys(o).length?o:null;
}
function matMerge(st,r){
  if(!r||typeof r!=="object")return;
  if(typeof r.mon==="string"&&r.mon.trim())st.mon=r.mon.trim().slice(0,4);
  if(r.ed&&typeof r.ed==="object"&&!Array.isArray(r.ed))Object.keys(r.ed).slice(0,400).forEach(function(id){
    if(!matIdOk(id))return;var f=matCleanF(r.ed[id],false);if(f&&Object.keys(f).length)st.ed[id]=f;
  });
  if(Array.isArray(r.ad))r.ad.slice(0,300).forEach(function(x){
    if(!x||typeof x!=="object"||!matIdOk(x.id))return;
    var f=matCleanF(x,true);if(!f)return;
    f.id=x.id;if(f.e===undefined)f.e=0;if(f.v===undefined)f.v=0;if(f.p===undefined)f.p=0;if(f.u===undefined)f.u="lámina";if(f.h===undefined)f.h=null;
    if(!st.ad.some(function(q){return q.id===f.id}))st.ad.push(f);
  });
  if(r.de&&typeof r.de==="object"&&!Array.isArray(r.de))Object.keys(r.de).slice(0,400).forEach(function(id){if(matIdOk(id))st.de[id]=1});
  if(r.cn&&typeof r.cn==="object")["d","g"].forEach(function(k){var c=matCnClean(r.cn[k]);if(c)st.cn[k]=c});
  if(r.hp&&typeof r.hp==="object"&&!Array.isArray(r.hp))Object.keys(r.hp).slice(0,300).forEach(function(n){
    var v=Number(r.hp[n]),k=matHwKey(n);
    if(k&&isFinite(v)&&v>=0&&v<=1e6)st.hp[k]=Math.round(v*100)/100;
  });
  if(r.hl&&typeof r.hl==="object"&&!Array.isArray(r.hl))Object.keys(r.hl).slice(0,300).forEach(function(n){
    var k=matHwKey(n),v=matTiendaCanon(r.hl[n],MAT_TIENDAS||[]);
    if(k&&v)st.hl[k]=v;
  });
  if(r.hr&&typeof r.hr==="object"&&!Array.isArray(r.hr))Object.keys(r.hr).slice(0,300).forEach(function(n){
    var k=matHwKey(n),x=r.hr[n],c,i,nm;
    if(!k||!x||typeof x!=="object"||Array.isArray(x)||!st.hp.hasOwnProperty(k))return;
    c=typeof x.c==="string"&&/^[a-z0-9-]{1,30}$/.test(x.c)?x.c:"";i=simStr(x.i,24);nm=simStr(x.n,120);
    if(c&&(i||nm))st.hr[k]={c:c,i:i,n:nm,h:simStr(x.h,60)};
  });
}
function matStore(){
  if(MAT_ST)return MAT_ST;
  var r=null;
  MAT_ST={ed:{},ad:[],de:{},mon:"Q",cn:{},hp:{},hl:{},hr:{}};
  try{r=JSON.parse(localStorage.getItem(MAT_KEY)||"null")}catch(_){r=null}
  matMerge(MAT_ST,r);
  return MAT_ST;
}
function matSave(){MAT_LIST=null;try{localStorage.setItem(MAT_KEY,JSON.stringify(matStore()))}catch(_){}}

/* ---------- la lista de materiales: el catálogo con tus cambios, y los tuyos ---------- */
function matList(){
  if(MAT_LIST)return MAT_LIST;
  var st=matStore(),out=[];
  MAT_MAP={};
  matSeed().forEach(function(s){
    if(st.de[s.id])return;
    var it=JSON.parse(JSON.stringify(s)),f=st.ed[s.id],k;
    if(f){for(k in f)it[k]=f[k];it.ed=1;if(f.c!==undefined&&f.cm===undefined)it.cm=0}
    out.push(it);
  });
  st.ad.forEach(function(x){if(!st.de[x.id]){var it=JSON.parse(JSON.stringify(x));it.own=1;out.push(it)}});
  out.forEach(function(it){MAT_MAP[it.id]=it});
  MAT_LIST=out;
  return out;
}
function matGet(id){matList();return(id&&MAT_MAP.hasOwnProperty(id))?MAT_MAP[id]:null}
/* un tablero (o madera en lámina) es lo que se puede elegir como material de las piezas: trae su tamaño de lámina */
function matBoard(id){var it=matGet(id);return it&&it.h&&it.t!=="tap"&&it.t!=="her"?it:null}
function matSet(id,f){
  var st=matStore(),it=matGet(id),k,i;
  f=matCleanF(f,false);
  if(!it||!f)return false;
  if(f.pc===undefined&&f.p!==undefined&&it.pc&&f.p!==it.p)f.pc=0;     // cambiaste el precio a mano: ya no es el del catálogo
  if(f.c!==undefined&&f.cm===undefined)f.cm=0;
  if(it.own){for(i=0;i<st.ad.length;i++)if(st.ad[i].id===id){for(k in f)st.ad[i][k]=f[k];break}}
  else{if(!st.ed[id])st.ed[id]={};for(k in f)st.ed[id][k]=f[k]}
  matSave();return true;
}
function matAdd(f){
  var st=matStore(),x=matCleanF(f,true);
  if(!x||st.ad.length>=300)return null;
  x.id="u"+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36);
  if(x.e===undefined)x.e=0;if(x.v===undefined)x.v=0;if(x.p===undefined)x.p=0;if(x.u===undefined)x.u="lámina";if(x.h===undefined)x.h=null;
  st.ad.push(x);matSave();
  return x.id;
}
function matDel(id){
  var st=matStore(),i;
  for(i=0;i<st.ad.length;i++)if(st.ad[i].id===id){st.ad.splice(i,1);matSave();return}
  st.de[id]=1;delete st.ed[id];matSave();
}
function matUndo(id){var st=matStore();delete st.ed[id];matSave()}
function matResetAll(){var st=matStore();st.ed={};st.de={};st.cn={};st.hp={};st.hl={};st.hr={};matSave()}
function matEdited(){var st=matStore();return Object.keys(st.ed).length+Object.keys(st.de).length+st.ad.length+Object.keys(st.cn).length+Object.keys(st.hp).length+Object.keys(st.hl).length}
function matExport(){var st=matStore();return JSON.stringify({materiales:1,mon:st.mon,ed:st.ed,ad:st.ad,de:st.de,cn:st.cn,hp:st.hp,hl:st.hl,hr:st.hr},null,1)}
function matImport(txt){
  var r;
  try{r=JSON.parse(String(txt||"").trim())}catch(_){return"Eso no se lee: pega el archivo de materiales completo."}
  if(!r||typeof r!=="object"||!r.materiales)return"No parece un archivo de materiales de este editor.";
  MAT_ST={ed:{},ad:[],de:{},mon:"Q",cn:{},hp:{},hl:{},hr:{}};
  matMerge(MAT_ST,r);
  matSave();
  return"";
}

/* ---------- moneda, nombre y descripción ---------- */
function matMon(){return matStore().mon||"Q"}
function matMonSet(s){s=String(s||"").trim().slice(0,4);matStore().mon=s||"Q";matSave()}
function matQ(v){
  v=Math.round((+v||0)*100)/100;
  var s=v.toFixed(2).replace(/\.00$/,""),p=s.split(".");
  p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,",");
  return matMon()+p.join(".");
}
function matName(it){return it?it.n+(it.b?" · "+it.b:""):""}
function matUn(u){var i;for(i=0;i<MAT_U.length;i++)if(MAT_U[i][0]===u)return MAT_U[i][1];return u||"pieza"}
/* una fracción de pulgada sencilla: (5, 8) → 5/8; (11, 8) → 1 3/8 */
function matFrac(n,d){
  var a=n,b=d,t,w;
  while(b){t=a%b;a=b;b=t}
  n/=a;d/=a;
  if(d===1)return String(n);
  w=Math.floor(n/d);
  return(w?w+" ":"")+(n-w*d)+"/"+d;
}
/* los mm en pulgadas: la fracción más sencilla que se acerca a menos de 0.45 mm (16 → 5/8″, 18 → ≈ 23/32″); sin pulgadas para lo muy fino */
function matInch(mm){
  var i,d,n,x,r;
  if(!(mm>=1.5))return"";
  for(i=0;i<MAT_EI.length;i++)if(Math.abs(MAT_EI[i][2]-mm)<0.05)return MAT_EI[i][0]+"″";
  x=mm/25.4;
  for(i=0;i<6;i++){
    d=2<<i;n=Math.round(x*d);
    if(n>0&&Math.abs(n/d*25.4-mm)<=0.45)return(Math.abs(n/d*25.4-mm)<0.06?"":"≈ ")+matFrac(n,d)+"″";
  }
  r=Math.round(x*100)/100;
  return"≈ "+r+"″";
}
/* el espesor con las dos medidas juntas, como lo anuncia el catálogo primero: «5/8″ (16 mm)» o «18 mm (≈ 23/32″)» */
function matE(e,ei){
  var a=dzOptNum(e)+" mm",b=ei?ei+"″":matInch(e);
  return ei?b+" ("+a+")":(b?a+" ("+b+")":a);
}
/* lo que se escribe como espesor → mm, o null: «16», «16mm», «1.8 cm», «5/8», «5/8″», «1 1/4», «0.75 pulg». unit: lo que vale un número sin unidad ("mm" o "in") */
function matEParse(txt,unit){
  var s=String(txt==null?"":txt).trim().toLowerCase().replace(/,/g,".").replace(/[″”“¨]/g,'"'),m,u=unit==="in"?"in":"mm",v,i;
  if(!s)return null;
  m=/\s*(pulgadas|pulgada|pulg|inches|inch|in|"|mm|cm)$/.exec(s);
  if(m){u=m[1]==="mm"?"mm":(m[1]==="cm"?"cm":"in");s=s.slice(0,m.index).trim()}
  m=/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s);
  if(m){if(!+m[3])return null;v=(+(m[1]||0))+(+m[2])/(+m[3]);if(u==="mm")u="in"}
  else if(/^(\d+(\.\d+)?|\.\d+)$/.test(s))v=parseFloat(s);
  else return null;
  if(!(v>0)||v>2000)return null;
  if(u==="in"){
    for(i=0;i<MAT_EI.length;i++)if(Math.abs(MAT_EI[i][1]-v)<0.003)return MAT_EI[i][2];
    return Math.round(v*254)/10;
  }
  return Math.round((u==="cm"?v*10:v)*100)/100;
}
/* las pulgadas escritas como etiqueta de catálogo: «5/8», «1 1/4», «7/8» (la más cercana a 1/64) */
function matEiLabel(txt){
  var s=String(txt==null?"":txt).trim().toLowerCase().replace(/,/g,".").replace(/[″”“¨"]|pulgadas|pulgada|pulg|inches|inch|in/g,"").trim(),m,v;
  m=/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s);
  if(m){if(!+m[3])return"";return matFrac(Math.round(((+(m[1]||0))+(+m[2])/(+m[3]))*64),64)}
  if(/^(\d+(\.\d+)?|\.\d+)$/.test(s)){v=parseFloat(s);if(v>0&&v<=60)return matFrac(Math.round(v*64),64)}
  return"";
}
function matSpec(it){
  var s=[];
  if(it.e>0&&it.t!=="tap")s.push(matE(it.e,it.ei));
  if(it.t==="tap"){s.push(dzOptNum(it.e)+" mm de grueso");if(it.w>0)s.push(dzOptNum(it.w)+" mm de ancho")}
  if(it.h)s.push(it.h[0]+" × "+it.h[1]+" mm");
  if(it.p>0)s.push(matQ(it.p)+" por "+matUn(it.u));else s.push("sin precio");
  return s.join(" · ");
}

/* ---------- a qué equivale el canto delgado y el grueso ---------- */
var MAT_CN0={d:{n:"delgado",e:0.4,p:2},g:{n:"grueso",e:2,p:5.5}};
function matCn(k){
  k=k==="g"?"g":"d";
  var c=matStore().cn[k],b=MAT_CN0[k],o={k:k,n:b.n,e:b.e,p:b.p,lib:"",item:null};
  if(c){if(c.e>0)o.e=c.e;if(c.p>=0&&c.p!==undefined)o.p=c.p;if(c.lib)o.lib=c.lib}
  if(o.lib){o.item=matGet(o.lib);if(!o.item)o.lib=""}
  return o;
}
function matCnSet(k,f){
  k=k==="g"?"g":"d";
  var st=matStore(),c=matCnClean(f);
  if(!c)return;
  st.cn[k]=st.cn[k]||{};
  Object.keys(c).forEach(function(q){st.cn[k][q]=c[q]});
  matSave();
}
function matCnReset(){matStore().cn={};matSave()}
/* el grueso del canto como se escribe en las listas: 0.4 o 2 (si los dos valen lo mismo se distinguen con la letra) */
function dzCnE(ct){
  var d=matCn("d"),g=matCn("g"),x=ct==="g"?g:d,t=dzOptNum(x.e);
  return d.e===g.e?(ct==="g"?"G ":"D ")+t:t;
}
function dzCantoLeg(){var d=matCn("d"),g=matCn("g");return dzOptNum(d.e)+" mm = canto delgado, "+dzOptNum(g.e)+" mm = canto grueso"}

/* ---------- el precio de un herraje: el que escribiste por su nombre, el de su material de la biblioteca o el de las bisagras ---------- */
function matHwKey(n){return String(n==null?"":n).toLowerCase().replace(/\s+/g," ").trim().slice(0,40)}
function matHwPrice(x){
  var st=matStore(),k=matHwKey(x.n),it;
  if(st.hp.hasOwnProperty(k))return st.hp[k];
  it=x.lib?matGet(x.lib):null;
  if(it&&it.p>0)return it.p;
  if(/^bisagra/.test(k)){it=matGet("her-bisagra");return it&&it.p>0?it.p:0}
  return 0;
}
function matHwSet(n,p){
  var st=matStore(),k=matHwKey(n);
  if(!k)return;
  if(p===""||p==null){delete st.hp[k]}
  else{p=Number(p);if(!isFinite(p)||p<0)return;st.hp[k]=Math.round(Math.min(p,1e6)*100)/100}
  delete st.hr[k];                                      // lo que escribes a mano ya no sigue a un catálogo
  matSave();
}

/* ---------- la tienda donde compras un herraje o un tornillo (por nombre, como su precio) ----------
   La que escribiste; si no escribiste ninguna y el precio sale de la biblioteca (el catálogo es de Maderas San Miguel), esa; si no, ninguna. */
var MAT_TIENDAS=["Maderas San Miguel","CELASA","Novex","EPA","Cemaco"];
/* la tienda escrita como la conocemos: sin espacios de más, de 30 letras como mucho y con la escritura de la que ya existe (novex → Novex) */
function matTiendaCanon(t,L){
  var i,k;
  t=simStr(String(t==null?"":t).replace(/\s+/g," "),30).replace(/^ | $/g,"");if(!t)return"";
  for(i=0;i<L.length;i++)if(L[i].toLowerCase()===t.toLowerCase())return L[i];
  k=matNorm(t).replace(/[^a-z0-9]/g,"");
  if(k==="sanmiguel"||k==="maderassanmiguel"||k==="maderasanmiguel")return MAT_TIENDAS[0];     // «San Miguel» es la misma tienda que «Maderas San Miguel»
  return t;
}
function matHwStoreOwn(n){var st=matStore();return st.hl.hasOwnProperty(matHwKey(n))}
function matHwStore(x){
  var st=matStore(),k=matHwKey(x.n),it;
  if(st.hl.hasOwnProperty(k))return st.hl[k];
  if(st.hp.hasOwnProperty(k))return"";
  it=x.lib?matGet(x.lib):null;
  if(it&&it.p>0)return MAT_TIENDAS[0];
  if(/^bisagra/.test(k)){it=matGet("her-bisagra");if(it&&it.p>0)return MAT_TIENDAS[0]}
  return"";
}
/* las tiendas que conoce: las de siempre, las de tus catálogos y las que has escrito (sin repetir aunque cambien las mayúsculas) */
function matTiendas(){
  var st=matStore(),out=MAT_TIENDAS.slice();
  function add(v){var i;for(i=0;i<out.length;i++)if(out[i].toLowerCase()===v.toLowerCase())return;out.push(v)}
  Object.keys(st.hl).forEach(function(k){add(st.hl[k])});
  if(typeof catList==="function")catList().forEach(function(c){add(c.tienda)});      // y las de los catálogos
  return out;
}
function matHwSetStore(n,t){
  var st=matStore(),k=matHwKey(n);
  if(!k)return;
  t=matTiendaCanon(t,matTiendas());
  delete st.hr[k];
  if(t)st.hl[k]=t;
  else delete st.hl[k];
  matSave();
}
/* el herraje se acuerda del producto de catálogo de donde salió su precio, para ponerle el nuevo cuando ese catálogo cambie */
function matHwSetRef(n,c,it){
  var st=matStore(),k=matHwKey(n);
  if(!k||!c||!it||!st.hp.hasOwnProperty(k))return;
  st.hr[k]={c:String(c.id||"").slice(0,30),i:simStr(it.k,24),n:simStr(it.n,120),h:simStr(n,60)};
  matSave();
}

/* ---------- el material de una pieza, con los datos de la biblioteca ---------- */
function matMt(role,it){
  var o={k:role.k,n:matName(it),lib:it.id};
  if(it.h)o.h=[it.h[0],it.h[1]];else if(role.h)o.h=role.h.slice();
  if(it.v&&o.h)o.v=1;
  if(it.p>0){o.p=it.p;o.u=it.u||"lámina"}
  if(it.c)o.c=it.c;
  if(it.e>0)o.te=it.e;
  return o;
}
/* el parámetro que da el espesor de las piezas de un material: el único que usan todas sus piezas y ninguna de otro material (sin él no se ajusta solo) */
function matRoleParam(dz,rk){
  if(!dz||!dz.piezas)return"";
  var mine=dz.piezas.filter(function(z){return(z.m||"")===rk}),f="",ok=true;
  if(!mine.length)return"";
  mine.forEach(function(z){
    var e=String(z.e||"").trim();
    if(!/^[a-z][a-z0-9_]{0,11}$/.test(e)){ok=false;return}
    if(f===""||f===e)f=e;else ok=false;
  });
  if(!ok||!f||!(dz.param||[]).some(function(p){return p.k===f}))return"";
  if(dz.piezas.some(function(z){return(z.m||"")!==rk&&String(z.e||"").trim()===f}))return"";
  return f;
}
