/* ================= MACHOTE CON IA: el formato fácil (en metros) y el texto para la IA =================
   La IA arma un JSON sencillo, todo en metros: cuartos, paredes, puertas, ventanas, símbolos y textos.
   Aquí se convierte en un plano del editor: se escoge el papel y la escala, se unen las paredes, se abren las puertas
   y las tomas, interruptores y el tablero se pegan a la pared. También se limpia el texto que sale de un chat
   (bloques ```, comentarios, comillas curvas y comas de sobra) y los errores se dicen claro, para pasárselos a la IA. */
var FACIL={last:null,err:""};
var FC_TOL=.06;   // m: dos puntos más cerca que esto son el mismo punto
var FC_WALL={t120:13,gfci:13,t240:13,sw:13,sw2:13,sw3:13,tv:13,dat:13,timb:13,tab:11};   // px de la cara de la pared al centro
var FC_PAPERS=[[850,1100],[1100,850],[1100,1700],[1700,1100],[1700,2200],[2200,1700],[2400,3600],[3600,2400]];
var FC_SYN={
  paredes:["paredes","muros","walls"],puertas:["puertas","aberturas","doors"],ventanas:["ventanas","windows"],
  simbolos:["simbolos","símbolos","salidas","symbols"],textos:["textos","texts","etiquetas"],
  cuartos:["cuartos","habitaciones","rooms"],cotas:["cotas","dims"],niveles:["niveles","plantas","levels","hojas"],notas:["notas","notes"],
  cajetin:["cajetin","cajetín","bloque","title_block"],norte:["norte","north"],
  unidad:["unidad","unidades","unit","units"],escaleras:["escaleras","gradas","stairs"],muebles:["muebles","equipos","furniture"],
  techo:["techo","alto_techo","altura_techo","ceiling"],medidas:["medidas","modo"],grueso:["grueso","grosor","espesor","thickness"],
  tuberias:["tuberias","tuberías","tubos","pipes"],terreno:["terreno","lote","linderos","terrain"],
  acometida:["acometida","transformador","servicio"]
};

/* ---------- limpiar el texto que viene de un chat ---------- */
function fcPase(s){
  var out="",i=0,n=s.length,q=false,c,j;
  while(i<n){
    c=s.charAt(i);
    if(q){out+=c;if(c==="\\"&&i+1<n){out+=s.charAt(i+1);i+=2;continue}if(c==='"')q=false;i++;continue}
    if(c==='"'){q=true;out+=c;i++;continue}
    if(c==="/"&&s.charAt(i+1)==="/"){while(i<n&&s.charAt(i)!=="\n")i++;continue}
    if(c==="/"&&s.charAt(i+1)==="*"){i+=2;while(i<n&&!(s.charAt(i)==="*"&&s.charAt(i+1)==="/"))i++;i+=2;continue}
    if(c===","){j=i+1;while(j<n&&/\s/.test(s.charAt(j)))j++;if(s.charAt(j)==="}"||s.charAt(j)==="]"){i++;continue}}
    out+=c;i++;
  }
  return out;
}
function fcLimpiar(txt){
  var s=String(txt||"").replace(/^﻿/,""),f=s.match(/```[A-Za-z]*[ \t]*\r?\n?([\s\S]*?)```/);
  if(f&&f[1].indexOf("{")>=0)s=f[1];
  var a=s.indexOf("{"),b=s.lastIndexOf("}");
  if(a>=0&&b>a)s=s.slice(a,b+1);
  return fcPase(fcPase(s));
}
function fcParse(txt){
  var s=fcLimpiar(txt),o;
  try{o=JSON.parse(s)}catch(e1){
    try{o=JSON.parse(s.replace(/[“”]/g,'"'))}catch(e2){
      return{err:"El texto no es un JSON válido ("+String(e1&&e1.message||e1).slice(0,110)+"). Pídele a la IA que lo corrija y que devuelva solo el JSON."};
    }
  }
  return{v:o};
}

/* ---------- pequeñas ayudas ---------- */
function fcSin(s){return String(s==null?"":s).toLowerCase().replace(/[áàä]/g,"a").replace(/[éèë]/g,"e").replace(/[íìï]/g,"i").replace(/[óòö]/g,"o").replace(/[úùü]/g,"u").replace(/ñ/g,"n")}
function fcNum(v){
  if(typeof v==="number")return isFinite(v)?v:null;
  if(typeof v==="string"){var n=parseFloat(v.replace(",","."));return isFinite(n)?n:null}
  return null;
}
function fcR2(v){return Math.round(v*100)/100}
/* la unidad del JSON (por defecto metros): FC_UK es su clave y FC_UM cuántos metros vale; FC_TOP guarda lo de arriba del todo */
var FC_UK="m",FC_UM=1,FC_UEXP=false,FC_TOP={};
function fcUnidadDe(v,av){
  if(v===undefined||v===null||v==="")return;
  var s=fcSin(v).replace(/[_\-\.]+/g," ").trim(),k,
    m={m:["m","metro","metros","mts","mt"],cm:["cm","centimetro","centimetros"],mm:["mm","milimetro","milimetros"],ft:["ft","pie","pies","feet","foot"],
       "in":["in","pulgada","pulgadas","inch","inches"],fi:["ft in","pies y pulgadas","pies pulgadas","pies y pulg","ft y in","feet inches","fi"]};
  for(k in m)if(m[k].indexOf(s)>=0){FC_UK=k;FC_UM=k==="fi"?.3048:UNIT_TO_M[k];FC_UEXP=true;return}
  av.push("«unidad» no se entendió ("+v+"): usa m, cm, mm, ft, in o ft-in; dejé metros.");
}
/* un largo del JSON, en metros: un número vale en la unidad del JSON; un texto puede traer la suya («80 cm», «21' 2 1/2\"») */
function fcLen(v){
  if(typeof v==="number")return isFinite(v)?v*FC_UM:null;
  if(typeof v==="string"&&v.trim()){var m=parseLen(v,FC_UK);return m==null||!isFinite(m)?null:m}
  return null;
}
function fcPt(v){
  if(Array.isArray(v)&&v.length===2){var a=fcLen(v[0]),b=fcLen(v[1]);return a!=null&&b!=null?[a,b]:null}
  if(v&&typeof v==="object"){var x=fcLen(v.x),y=fcLen(v.y);return x!=null&&y!=null?[x,y]:null}
  return null;
}
function fcKey(o,k){var l=FC_SYN[k];for(var i=0;i<l.length;i++)if(o[l[i]]!==undefined)return o[l[i]];return undefined}
function fcLista(v,tag,av){
  if(v===undefined||v===null)return[];
  if(!Array.isArray(v)){av.push(tag+" tiene que ser una lista [ … ]; la salté.");return[]}
  return v;
}
var FC_TIPOS=null;
function fcTipos(){
  if(FC_TIPOS)return FC_TIPOS;
  var m={};
  function add(k,l){l.forEach(function(n){m[fcSin(n).replace(/[_\-]+/g," ").trim()]=k})}
  ["t120","t240","luz","sw","tab"].forEach(function(k){m[k]=k});
  XSYM_ORDER.forEach(function(k){m[k]=k;add(k,[SYMX[k].n,SYMX[k].s])});
  add("t120",["toma","tomacorriente","tomacorriente doble","toma 120","toma 120 v","enchufe","contacto"]);
  add("t240",["toma 240","toma 240 v","tomacorriente 240"]);
  add("luz",["luminaria","luz de techo","luminaria de techo","foco","lampara","plafon"]);
  add("sw",["interruptor","apagador","interruptor sencillo","switch"]);
  add("tab",["tablero","panel","centro de carga"]);
  FC_TIPOS=m;return m;
}
function fcTipo(s){
  var k=fcSin(s).replace(/[_\-]+/g," ").trim(),m=fcTipos();
  return m[k]||m[k.replace(/ /g,"")]||null;
}
/* punto p respecto a la recta a→b: t (0 a 1 a lo largo), d (distancia) y L (largo) */
function fcProj(p,a,b){
  var dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<1e-9)return null;
  var t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2,qx=a[0]+dx*t,qy=a[1]+dy*t;
  return{t:t,d:Math.hypot(p[0]-qx,p[1]-qy),L:Math.sqrt(L2)};
}
/* la pared (pedazo) más cercana a (x,y), a menos de maxd metros */
function fcCerca(pieces,pts,x,y,maxd){
  var best=null,bd=maxd,i,p,A,B,q,t;
  for(i=0;i<pieces.length;i++){
    p=pieces[i];A=pts[p[0]];B=pts[p[1]];q=fcProj([x,y],A,B);if(!q)continue;
    t=q.t<0?0:(q.t>1?1:q.t);
    var d=Math.hypot(x-(A[0]+(B[0]-A[0])*t),y-(A[1]+(B[1]-A[1])*t));
    if(d<bd){bd=d;best={i:i,t:t,L:q.L,d:d}}
  }
  return best;
}

/* ---------- leer un nivel (o el plano entero) del JSON ---------- */
function fcSegs(list,tag,av,out){
  list.forEach(function(w,i){
    var t=tag+"["+i+"]",a=null,k,pl=null;
    if(Array.isArray(w)){
      if(w.length===4&&w.every(function(v){return fcLen(v)!=null}))a=[fcLen(w[0]),fcLen(w[1]),fcLen(w[2]),fcLen(w[3])];
      else if(w.length>=2&&w.every(function(v){return fcPt(v)}))pl=w.map(fcPt);
    }else if(w&&typeof w==="object"){
      var p1=fcPt(w.de||w.desde||w.from),p2=fcPt(w.a||w.hasta||w.to);
      if(p1&&p2)a=[p1[0],p1[1],p2[0],p2[1]];
      else if([w.x1,w.y1,w.x2,w.y2].every(function(v){return fcLen(v)!=null}))a=[fcLen(w.x1),fcLen(w.y1),fcLen(w.x2),fcLen(w.y2)];
      else{var arr=w.puntos||w.points;if(Array.isArray(arr)&&arr.length>=2&&arr.every(function(v){return fcPt(v)}))pl=arr.map(fcPt)}
    }
    if(pl){for(k=0;k<pl.length-1;k++)out.push([pl[k][0],pl[k][1],pl[k+1][0],pl[k+1][1]]);return}
    if(!a){av.push(t+": tiene que ser [x1,y1,x2,y2] en metros; la salté.");return}
    out.push(a);
  });
}
/* qué tipo de abertura es: v ventana, f ventana fija, d puerta, c puerta corrediza, h hueco sin puerta */
function fcTipoAb(t,def){
  var s=fcSin(t==null?"":t).replace(/[_\-]+/g," ").trim();
  if(!s)return def||null;
  if(/^(puerta|door|p|d)$/.test(s))return"d";
  if(/corred|desliz|sliding/.test(s)&&/puerta|door/.test(s))return"c";
  if(/^(corrediza|corredera|puerta corrediza|puerta corredera)$/.test(s))return"c";
  if(/hueco|abertura|arco|sin puerta|paso|opening/.test(s))return"h";
  if(/fij/.test(s)||s==="fixed"||s==="f")return"f";
  if(/celos|louver|louvre/.test(s))return"l";
  if(/malla|rejilla|mesh/.test(s))return"m";
  if(/desayunador|barra|media pared|breakfast/.test(s))return"b";
  if(/ventana|window|^v$/.test(s))return"v";
  return null;
}
var FC_ABW={v:1.2,f:1.2,d:.9,c:1.8,h:.9};
var FC_LADO={arriba:"u",norte:"u",abajo:"d",sur:"d",izquierda:"l",oeste:"l",derecha:"r",este:"r"};
/* una abertura de las que cada cuarto trae en «aberturas»: pared, desde dónde y de qué medida */
function fcAbertura(R,rm,a,t,av,e){
  var lado=FC_LADO[fcSin(a&&(a.pared!=null?a.pared:a.lado))],tipo=fcTipoAb(a&&(a.tipo!=null?a.tipo:a.t),"d");
  if(!a||!lado||!tipo){av.push(t+": necesita pared (arriba, abajo, izquierda o derecha) y tipo (puerta, ventana, fija, corrediza o hueco); la salté.");return}
  var horiz=lado==="u"||lado==="d",L=horiz?rm.w:rm.l,w=fcLen(a.ancho!=null?a.ancho:a.w);
  if(w==null||!(w>0))w=FC_ABW[tipo];
  w=Math.min(w,L);
  var d=(a.desde!=null&&!/^cent/.test(fcSin(a.desde)))?fcLen(a.desde):null,from=d==null?(L-w)/2:Math.max(0,Math.min(L-w,d)),cx,cy;
  if(horiz){cx=rm.x+from+w/2;cy=lado==="u"?rm.y-e:rm.y+rm.l+e}
  else{cy=rm.y+from+w/2;cx=lado==="l"?rm.x-e:rm.x+rm.w+e}
  R.ops.push({x:cx,y:cy,w:w,k:tipo,al:fcLen(a.alto!=null?a.alto:a.al),an:fcLen(a.antepecho!=null?a.antepecho:a.an),abre:a.abre,hacia:a.hacia,bis:a.bisagra,room:rm,src:t});
}
function fcDir(v){
  var s=fcSin(v);
  if(s==="arriba"||s==="norte")return[0,-1];if(s==="abajo"||s==="sur")return[0,1];
  if(s==="izquierda"||s==="oeste")return[-1,0];if(s==="derecha"||s==="este")return[1,0];
  return null;
}
var FC_MUE=null;
function fcMuebles(){
  if(FC_MUE)return FC_MUE;
  var m={},nom={};
  Object.keys(OB_T).forEach(function(k){if(k.indexOf("m-")===0)return;m[k]=k;m[fcSin(OB_T[k].n)]=k;nom[fcSin(OB_T[k].n)]=1});
  function add(k,l){l.forEach(function(n){if(!nom[fcSin(n)])m[fcSin(n)]=k})}      // el nombre propio de una pieza gana sobre los sinónimos
  add("gra",["escalera","escaleras","gradas","grada","stairs"]);
  add("ref",["refri","refrigeradora","refrigerador","nevera","heladera"]);
  add("est",["cocina","estufa de gas","cocina de gas","hornilla"]);
  add("fre",["lavatrastos","lavaplatos","lavaplato","fregadero doble"]);
  add("gab",["gabinete","mueble de cocina","muebles de cocina","alacena"]);
  add("inod",["wc","sanitario","taza","excusado"]);
  add("lava",["lavabo","lavamano"]);
  add("duch",["regadera"]);
  add("tina",["banera","bañera"]);
  add("pila",["lavadero"]);
  add("cama",["cama king","cama queen","cama doble"]);
  add("camas",["cama individual","cama twin","litera"]);
  add("arm",["armario","ropero","guardarropa","clóset"]);
  add("mesa",["comedor","mesa de comedor"]);
  add("sofa",["sillon","sofá"]);
  add("escr",["mesa de trabajo"]);
  add("banca",["banco","banqueta"]);
  add("mue",["otro","estante"]);add("librero",["librera","estanteria"]);add("muetv",["centro de entretenimiento","mueble tv"]);
  add("h-cisterna",["cisterna"]);add("h-tanque",["tanque"]);add("h-registro",["registro"]);add("h-trampa",["trampa"]);
  add("h-fosa",["fosa","fosa septica"]);add("h-pozo",["pozo","pozo de absorcion"]);add("h-bomba",["bomba de agua"]);
  add("h-calentador",["calentador de agua"]);add("h-suavizador",["suavizador","ablandador de agua"]);add("h-achique",["pozo de achique","bomba de achique","sumidero"]);add("h-medidor",["medidor de agua"]);
  FC_MUE=m;return m;
}
/* rooms0: cuartos que el plano ya tiene (para poner filas de muebles en ellos al agregar a un plano) */
function fcLeer(o,tag,av,rooms0){
  var R={segs:[],rooms:rooms0?rooms0.slice():[],ops:[],syms:[],txts:[],cotas:[],notas:[],objs:[],pipes:[],terr:[],nombre:"",inter:false,gr:.147},top=FC_TOP,k;
  var md=fcSin(fcKey(o,"medidas")!=null?fcKey(o,"medidas"):top.medidas);
  R.inter=md==="interiores"||md==="interior"||md==="libres"||md==="adentro"||md==="cara a cara";
  var gv=fcLen(fcKey(o,"grueso")!=null?fcKey(o,"grueso"):top.grueso);
  if(gv!=null&&gv>=.04&&gv<=.8)R.gr=gv;
  var e=R.inter?R.gr/2:0,tch=fcLen(fcKey(o,"techo")!=null?fcKey(o,"techo"):top.techo);
  if(!(tch>=1&&tch<=12))tch=null;
  var cuartos=fcLista(fcKey(o,"cuartos"),tag+"cuartos",av);
  cuartos.forEach(function(c,i){
    var x=fcLen(c&&c.x),y=fcLen(c&&c.y),w=fcLen(c&&(c.ancho!=null?c.ancho:c.w)),l=fcLen(c&&(c.largo!=null?c.largo:c.h));
    var seed=!!c&&c.ancho==null&&c.w==null&&c.largo==null&&c.h==null&&x!=null&&y!=null&&String(c.nombre||c.name||"").trim()!=="";
    if(seed){w=0;l=0}
    else if(x==null||y==null||w==null||l==null||w<.5||l<.5){av.push(tag+"cuartos["+i+"]: necesita nombre, x, y, ancho y largo (mínimo 0.5 m); lo salté.");return}
    var th=fcLen(c.techo),rm={n:String(c.nombre||c.name||"").slice(0,30),x:x,y:y,w:w,l:l,seed:seed,
      ht:(th>=1&&th<=12)?th:tch,ex:!!(c.exterior===true||c.exterior===1||/^(si|sí|true)$/i.test(String(c.exterior||"")))};
    var lb=seed?null:fcPt(c.etiqueta!=null?c.etiqueta:(c.rotulo!=null?c.rotulo:c.label));
    if(lb){
      if(lb[0]>x&&lb[0]<x+w&&lb[1]>y&&lb[1]<y+l)rm.lb=lb;
      else av.push(tag+"cuartos["+i+"].etiqueta: tiene que caer dentro del cuarto; la ignoré.");
    }
    R.rooms.push(rm);
    if(seed)return;
    R.segs.push([x-e,y-e,x+w+e,y-e],[x+w+e,y-e,x+w+e,y+l+e],[x+w+e,y+l+e,x-e,y+l+e],[x-e,y+l+e,x-e,y-e]);
    fcLista(c.aberturas,tag+"cuartos["+i+"].aberturas",av).forEach(function(a,j){fcAbertura(R,rm,a,tag+"cuartos["+i+"].aberturas["+j+"]",av,e)});
  });
  fcSegs(fcLista(fcKey(o,"paredes"),tag+"paredes",av),tag+"paredes",av,R.segs);
  [["puertas","d"],["ventanas","v"]].forEach(function(q){
    fcLista(fcKey(o,q[0]),tag+q[0],av).forEach(function(v,i){
      var x=fcLen(v&&v.x),y=fcLen(v&&v.y),w=fcLen(v&&(v.ancho!=null?v.ancho:v.w)),t=tag+q[0]+"["+i+"]",kk=fcTipoAb(v&&(v.tipo!=null?v.tipo:v.t),q[1]);
      if(x==null||y==null){av.push(t+": necesita x e y (el centro, sobre la pared); la salté.");return}
      if(!kk)kk=q[1];
      if(w==null||!(w>0))w=FC_ABW[kk];
      R.ops.push({x:x,y:y,w:Math.min(w,12),k:kk,al:fcLen(v.alto!=null?v.alto:v.al),an:fcLen(v.antepecho!=null?v.antepecho:v.an),abre:v.abre,hacia:v.hacia,bis:v.bisagra,src:t});
    });
  });
  fcLista(fcKey(o,"simbolos"),tag+"simbolos",av).forEach(function(s,i){
    var x=fcLen(s&&s.x),y=fcLen(s&&s.y),t=s&&fcTipo(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.type));
    if(!t){av.push(tag+"simbolos["+i+"]: el tipo «"+(s&&(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.type)))+"» no existe; lo salté. Tipos: "+fcListaTipos()+".");return}
    if(x==null||y==null){av.push(tag+"simbolos["+i+"]: necesita x e y; lo salté.");return}
    R.syms.push(fcSimExtra({t:t,x:x,y:y,giro:fcNum(s.giro!=null?s.giro:s.rot)},s,tag+"simbolos["+i+"]",av));
  });
  /* gradas y muebles */
  fcLista(fcKey(o,"escaleras"),tag+"escaleras",av).forEach(function(s,i){
    var x=fcLen(s&&s.x),y=fcLen(s&&s.y);
    if(x==null||y==null){av.push(tag+"escaleras["+i+"]: necesita x e y (el centro); la salté.");return}
    var L=fcLen(s.largo!=null?s.largo:s.l),A=fcLen(s.ancho!=null?s.ancho:s.w),dr=fcSin(s.direccion!=null?s.direccion:(s.sube!=null?s.sube:s.dir)),rot=0,fl=0,ns=fcNum(s.escalones!=null?s.escalones:s.ns);
    if(!(L>0))L=OB_T.gra.w;if(!(A>0))A=OB_T.gra.h;
    if(dr==="izquierda"||dr==="oeste")fl=1;else if(dr==="abajo"||dr==="sur")rot=90;else if(dr==="arriba"||dr==="norte"){rot=90;fl=1}
    var g0=fcNum(s.giro);if(g0!=null)rot=g0;
    R.objs.push({t:"gra",x:x,y:y,w:L,l:A,rot:rot,fl:fl,ns:ns>=2&&ns<=60?Math.round(ns):0,n:s.nombre!=null?String(s.nombre).slice(0,24):""});
  });
  fcLista(fcKey(o,"muebles"),tag+"muebles",av).forEach(function(s,i){
    var pide=fcMueblePide(R,s,tag+"muebles["+i+"]",av);
    if(pide===1)return;
    var x=fcLen(s&&s.x),y=fcLen(s&&s.y),raw=pide?pide:(s&&(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.nombre)));
    if(x==null||y==null||raw==null){av.push(tag+"muebles["+i+"]: necesita t (el tipo) o modulo, x e y (el centro); lo salté.");return}
    var key=fcSin(raw).replace(/[_\-]+/g," ").trim(),t=fcMuebles()[key],nm=s.nombre!=null?String(s.nombre).slice(0,24):"";
    if(!t){t="mue";if(!nm)nm=String(raw).slice(0,24)}
    var d=OB_T[t],w=fcLen(s.ancho!=null?s.ancho:s.w),l=fcLen(s.largo!=null?s.largo:s.l);
    R.objs.push({t:t,x:x,y:y,w:w>0?w:d.w,l:l>0?l:d.h,rot:fcNum(s.giro!=null?s.giro:s.rot)||0,fl:0,ns:0,n:nm});
  });
  fcTuberias(R,o,tag,av);
  R.terr=fcTerr(fcKey(o,"terreno"),tag,av);
  fcLista(fcKey(o,"textos"),tag+"textos",av).forEach(function(s,i){
    var x=fcLen(s&&s.x),y=fcLen(s&&s.y),tt=s&&(s.s!=null?s.s:s.texto);
    if(x==null||y==null||tt==null||String(tt).trim()===""){av.push(tag+"textos["+i+"]: necesita x, y y s (el texto); lo salté.");return}
    R.txts.push({x:x,y:y,s:String(tt).slice(0,60),sz:fcNum(s.tam)||17});
  });
  var cot=fcKey(o,"cotas");
  if(cot===false)R.cotasOff=true;
  else if(Array.isArray(cot))cot.forEach(function(c,i){
    var a=fcPt(c&&(c.de||c.desde)),b=fcPt(c&&(c.a||c.hasta)),x1=fcLen(c&&c.x1),y1=fcLen(c&&c.y1),x2=fcLen(c&&c.x2),y2=fcLen(c&&c.y2);
    if(a&&b){x1=a[0];y1=a[1];x2=b[0];y2=b[1]}
    if(x1==null||y1==null||x2==null||y2==null){av.push(tag+"cotas["+i+"]: necesita de:[x,y] y a:[x,y]; la salté.");return}
    R.cotas.push({x1:x1,y1:y1,x2:x2,y2:y2,s:c.texto!=null?String(c.texto).slice(0,20):null});
  });
  var nt=fcKey(o,"notas");
  if(typeof nt==="string"&&nt.trim())R.notas=[nt.trim()];
  else if(Array.isArray(nt))R.notas=nt.filter(function(x){return typeof x==="string"&&x.trim()}).map(function(x){return x.trim()});
  R.nombre=String(o.nombre||o.name||o.titulo||"").trim().slice(0,40);
  for(k=0;k<R.segs.length;k++){var s0=R.segs[k];if(Math.abs(s0[0])>300||Math.abs(s0[1])>300||Math.abs(s0[2])>300||Math.abs(s0[3])>300)return{err:"Hay paredes a más de 300 m: revisa que todo esté en metros (no en centímetros ni píxeles)."}}
  return R;
}
function fcListaTipos(){return["luz","t120","t240","sw","tab"].concat(XSYM_ORDER).join(", ")}

/* ---------- muebles con despiece: los módulos de la biblioteca (plantillas.js y modulos.js) ----------
   La IA los pide por su id o su nombre: {"modulo":"gabinete_bajo","x","y","ancho","fondo","atras"}, o varios pegados a una pared con "fila".
   Cada uno entra al plano con su diseño (S.defs), igual que cuando se pone desde «Más», y con los materiales que pida. */
var FC_MODS=null,FC_DEFS={};
function fcNorm(s){return fcSin(s).replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"")}
function fcTpl(id){var i;for(i=0;i<SIM_TPL.length;i++)if(SIM_TPL[i].id===id)return SIM_TPL[i];return null}
function fcModulos(){
  if(FC_MODS&&FC_MODS.n===SIM_TPL.length)return FC_MODS.m;
  var m={};
  SIM_TPL.forEach(function(t){m[fcNorm(t.id)]=t.id});
  SIM_TPL.forEach(function(t){
    [t.n,String(t.n).replace(/\s*\(.*$/,"")].forEach(function(n){var k=fcNorm(n);if(k&&!m.hasOwnProperty(k))m[k]=t.id});
  });
  FC_MODS={n:SIM_TPL.length,m:m};return m;
}
function fcModId(raw){
  var k=fcNorm(raw),m=fcModulos();
  if(!k)return null;
  if(m.hasOwnProperty(k))return m[k];
  if(k.indexOf("m_")===0&&m.hasOwnProperty(k.slice(2)))return m[k.slice(2)];
  return null;
}
function fcModParecidos(raw){
  var ws=fcNorm(raw).split("_").filter(function(w){return w.length>2}),out=[];
  SIM_TPL.forEach(function(t){
    var s=fcNorm(t.id+" "+t.n),n=0;
    ws.forEach(function(w){if(s.indexOf(w)>=0)n++});
    if(n>0)out.push([n,t.id]);
  });
  out.sort(function(a,b){return b[0]-a[0]});
  return out.length?" Parecidos: "+out.slice(0,6).map(function(q){return q[1]}).join(", ")+".":"";
}
function fcEsL(id){return/(^|_)l(_|$)/.test(id)}
/* el diseño del módulo para el plano: el de la biblioteca de este aparato si la tiene (m-<id>), si no el de fábrica */
function fcDef(id){
  var sid=simTplId(id),d,lib;
  if(FC_DEFS[sid])return FC_DEFS[sid];
  lib=simFind(sid);
  d=lib?JSON.parse(JSON.stringify(lib)):simTemplate(id);
  if(!d)return null;
  d.id=sid;d=simClean(d);
  if(!d||!d.despiece)return null;
  FC_DEFS[sid]=d;return d;
}
/* un tablero de la biblioteca: por su id («mel-gris-humo»), por lo que sigue al tipo («gris-humo») o por palabras del nombre («gris humo», «blanca»).
   kind: 0 cuerpo (de 12 a 19 mm), 1 tapa (25 mm o más), 2 respaldo (6 mm o menos) */
function fcMat(txt,kind){
  var s=fcSin(txt).replace(/[_\s]+/g,"-").replace(/^-+|-+$/g,""),l,i,q,ws,c,p=["mel-","agl-","ply-","mdf-","res-","top-","mad-"];
  function ok(x){return kind===1?x.e>=25:(kind===2?(x.e>0&&x.e<=6):(x.e>=12&&x.e<=19))}
  if(!s)return null;
  l=matList().filter(function(x){return matBoard(x.id)});
  for(i=0;i<l.length;i++)if(l[i].id===s)return l[i];
  for(i=0;i<p.length;i++){q=matGet(p[i]+s);if(q&&matBoard(q.id))return q}
  ws=fcSin(txt).split(/[^a-z0-9]+/).filter(function(w){return w.length>1});
  if(!ws.length)return null;
  c=l.filter(function(x){var hs=fcSin(x.n+" "+x.b+" "+x.id);return ws.every(function(w){return hs.indexOf(w)>=0})});
  if(!c.length)return null;
  for(i=0;i<c.length;i++)if(ok(c[i]))return c[i];
  return c[0];
}
/* el material de una clave del módulo, como «Cambiar» en los materiales del mueble: el espesor del mueble sigue al del tablero */
function fcAplica(d,o,rk,it){
  var bp=matRoleParam(dzGeoUp(d),rk);
  if(!o.mm)o.mm={};o.mm[rk]=it.id;
  if(bp&&it.e>0){if(!o.pv)o.pv={};o.pv[bp]=String(it.e)}
}
/* el material del cuerpo: la melamina; si no la hay, la madera */
function fcRolCuerpo(d){
  var ms=(d.despiece.materiales||[]).map(function(m){return m.k}),pref=["mel","mad","pta"],i;
  for(i=0;i<pref.length;i++)if(ms.indexOf(pref[i])>=0)return pref[i];
  for(i=0;i<ms.length;i++)if(["tab","mdf","caja","vid","esp","pan","hdf","alu"].indexOf(ms[i])<0)return ms[i];
  return"";
}
/* s = lo que dice el mueble; inh = lo que dice su fila (los avisos son solo por lo que el mueble trae él mismo) */
function fcMats(d,s,inh,tg,av,o){
  var roles=(d.despiece.materiales||[]).map(function(m){return m.k}),done={},it,v,own,rc=fcRolCuerpo(d),mp={};
  function pon(rk,txt,propio,nombre){
    var kind=rk==="tab"?1:((rk==="mdf"||rk==="hdf")?2:0);
    if(txt==null||txt==="")return;
    it=fcMat(txt,kind);
    if(!it){if(propio)av.push(tg+"."+nombre+": el material «"+txt+"» no está en la biblioteca; dejé el del diseño. Los ids están en las instrucciones.");return}
    fcAplica(d,o,rk,it);done[rk]=1;
  }
  [inh.materiales,s.materiales].forEach(function(m,j){
    if(m&&typeof m==="object"&&!Array.isArray(m))Object.keys(m).slice(0,12).forEach(function(rk){
      if(roles.indexOf(rk)<0){if(j===1)av.push(tg+".materiales: «"+rk+"» no es un material de «"+d.nombre+"» (tiene: "+roles.join(", ")+"); lo ignoré.");return}
      mp[rk]=[m[rk],j===1];
    });
  });
  Object.keys(mp).forEach(function(rk){pon(rk,mp[rk][0],mp[rk][1],"materiales")});
  v=s.material!=null?s.material:(s.cuerpo!=null?s.cuerpo:inh.material);own=s.material!=null||s.cuerpo!=null;
  if(v!=null&&rc&&!done[rc])pon(rc,v,own,"material");
  else if(v!=null&&own&&!rc)av.push(tg+".material: «"+d.nombre+"» no lleva tablero de cuerpo; lo ignoré.");
  v=s.tapa!=null?s.tapa:inh.tapa;own=s.tapa!=null;
  if(v!=null){
    if(roles.indexOf("tab")>=0){if(!done.tab)pon("tab",v,own,"tapa")}
    else if(own)av.push(tg+".tapa: «"+d.nombre+"» no lleva tapa aparte; lo ignoré.");
  }
  /* el respaldo de fibra de 3 mm de la biblioteca, como en el plano de ejemplo (si no se pidió otro) */
  if(roles.indexOf("mdf")>=0&&!(o.mm&&o.mm.mdf)){it=matGet("res-fibra-3");if(it&&matBoard(it.id))fcAplica(d,o,"mdf",it)}
}
/* parámetros del despiece (np puertas, nr repisas, nc cajones, e espesor…); los largos van en mm, como en el despiece */
function fcPars(d,s,inh,tg,av,o){
  var ps=(d.despiece.param||[]),ok={},keys=ps.map(function(p){ok[p.k]=1;return p.k});
  [inh.parametros,s.parametros].forEach(function(m,j){
    if(!m||typeof m!=="object"||Array.isArray(m))return;
    Object.keys(m).slice(0,24).forEach(function(k){
      var v=m[k];
      if(!ok.hasOwnProperty(k)){if(j===1)av.push(tg+".parametros: «"+k+"» no existe en «"+d.nombre+"» (tiene: "+(keys.join(", ")||"ninguno")+"); lo ignoré.");return}
      if(typeof v==="number"&&isFinite(v))v=String(v);
      if(typeof v!=="string"||!v.trim())return;
      if(!o.pv)o.pv={};o.pv[k]=v.trim().slice(0,60);
    });
  });
}
/* de qué lado está la espalda → giro del mueble (0 = espalda arriba, 90 = a la derecha, 180 = abajo, -90 = a la izquierda) */
function fcRot(dir){return dir[1]<0?0:(dir[0]>0?90:(dir[1]>0?180:-90))}
/* pone un módulo; inh = lo que la fila les da a todos; fg = lugar ya calculado por una fila ({x,y,w,l,rot}) */
function fcPonMod(R,s,tg,av,mid,inh,fg){
  var d=fcDef(mid),tp=fcTpl(mid),x,y,w,l,rot=0,dir=null,at,cj,fl=0,ht,o,br,bv,rv;
  if(!d||!tp){av.push(tg+": no pude armar el módulo «"+mid+"»; lo salté.");return false}
  if(fg){x=fg.x;y=fg.y;w=fg.w;l=fg.l;rot=fg.rot}
  else{
    at=s.atras!=null?s.atras:s.espalda;
    if(at!=null){dir=fcDir(at);if(!dir)av.push(tg+".atras: «"+at+"» no se entendió (arriba, abajo, izquierda o derecha); usé el giro.")}
    cj=s.caja;
    if(Array.isArray(cj)&&cj.length===4&&cj.every(function(v){return fcLen(v)!=null})){
      var x0=fcLen(cj[0]),y0=fcLen(cj[1]),x1=fcLen(cj[2]),y1=fcLen(cj[3]),dx=Math.abs(x1-x0),dy=Math.abs(y1-y0);
      x=(x0+x1)/2;y=(y0+y1)/2;
      if(dir&&dir[0]!==0){w=dy;l=dx}else{w=dx;l=dy}
    }else{
      x=fcLen(s.x);y=fcLen(s.y);
      if(x==null||y==null){av.push(tg+": necesita x e y (el centro) o «caja»:[x1,y1,x2,y2]; lo salté.");return false}
      w=fcLen(s.ancho!=null?s.ancho:s.w);l=fcLen(s.fondo!=null?s.fondo:(s.largo!=null?s.largo:s.l));
    }
    if(!(w>0))w=tp.ancho;if(!(l>0))l=tp.fondo;
    rot=dir?fcRot(dir):(fcNum(s.giro!=null?s.giro:s.rot)||0);
  }
  w=Math.max(.02,Math.min(12,w));l=Math.max(.02,Math.min(12,l));
  /* el brazo corto de un mueble en L: «brazo» dice hacia qué lado del plano queda; sin él queda a la derecha de quien lo mira de frente */
  br=s.brazo!=null?s.brazo:(s.esquina!=null?s.esquina:(s.corto!=null?s.corto:(inh.brazo!=null?inh.brazo:(inh.esquina!=null?inh.esquina:inh.corto))));
  if(br!=null&&!fcEsL(mid)){if(s.brazo!=null||s.esquina!=null||s.corto!=null)av.push(tg+".brazo: «"+mid+"» no es un módulo en L; lo ignoré.")}
  else if(br!=null){
    bv=fcDir(br);
    if(!bv)av.push(tg+".brazo: «"+br+"» no se entendió (arriba, abajo, izquierda o derecha); lo ignoré.");
    else{
      rv=[Math.round(Math.cos(rot*Math.PI/180)),Math.round(Math.sin(rot*Math.PI/180))];
      if(bv[0]*rv[0]+bv[1]*rv[1]>0)fl=0;else if(bv[0]*rv[0]+bv[1]*rv[1]<0)fl=1;
      else av.push(tg+".brazo: tiene que ir hacia un lado de la pared de atrás (no hacia ella ni hacia el frente); lo ignoré.");
    }
  }else if(fcEsL(mid)&&(s.espejo===true||s.espejo===1||/^(si|sí|true)$/i.test(String(s.espejo||""))))fl=1;
  o={t:d.id,x:x,y:y,w:w,l:l,rot:rot,fl:fl,ns:0,n:s.nombre!=null?String(s.nombre).slice(0,24):"",mod:mid};
  ht=fcLen(s.alto!=null?s.alto:inh.alto);
  if(ht!=null&&ht>=.005&&ht<=6)o.ht=Math.round(ht*1000)/1000;
  fcMats(d,s,inh,tg,av,o);
  fcPars(d,s,inh,tg,av,o);
  R.objs.push(o);
  return true;
}
/* varios módulos pegados a lo largo de una pared: «cuarto» + «pared» (+ «desde» la distancia desde la esquina, o «centro»),
   o «desde»:[x,y] (un punto de la cara de la pared) + «atras» (de qué lado está la pared) */
function fcFila(R,s,tg,av){
  var items=s.fila,bd=null,hd=null,st=null,L=0,off=0,cent=false,rev=false,rm=null,list=[],tot=0,cum=0,f0,dsd,dflt,hh;
  if(!Array.isArray(items)||!items.length){av.push(tg+".fila: tiene que ser una lista [ … ] de módulos; la salté.");return}
  f0=fcLen(s.fondo!=null?s.fondo:s.largo);
  dsd=s.desde!=null?s.desde:s.from;
  hh=s.hacia!=null?fcDir(s.hacia):null;
  if(s.cuarto!=null||s.pared!=null){
    (R.rooms||[]).forEach(function(r){if(!rm&&!r.seed&&fcSin(r.n)===fcSin(s.cuarto))rm=r});
    bd=fcDir(s.pared);
    if(!rm||!bd){av.push(tg+": una fila con «cuarto» y «pared» necesita un cuarto que exista en «cuartos» (con su ancho y su largo) y una pared (arriba, abajo, izquierda o derecha); la salté.");return}
    dflt=bd[1]!==0?[1,0]:[0,1];
    L=bd[1]!==0?rm.w:rm.l;
    if(s.hacia!=null){
      if(hh&&hh[0]===-dflt[0]&&hh[1]===-dflt[1])rev=true;
      else if(!hh||hh[0]!==dflt[0]||hh[1]!==dflt[1])av.push(tg+".hacia: tiene que ir a lo largo de la pared; la puse sola.");
    }
    hd=rev?[-dflt[0],-dflt[1]]:dflt;
    if(typeof dsd==="string"&&/^cent/.test(fcSin(dsd)))cent=true;
    else if(dsd!=null){off=fcLen(dsd);if(off==null||off<0){av.push(tg+".desde: tiene que ser una distancia desde la esquina (o «centro»); usé 0.");off=0}}
    st=bd[1]<0?[0,rm.y]:(bd[1]>0?[0,rm.y+rm.l]:(bd[0]<0?[rm.x,0]:[rm.x+rm.w,0]));
  }else{
    st=fcPt(dsd);bd=fcDir(s.atras!=null?s.atras:s.espalda);
    if(!st||!bd){av.push(tg+": una «fila» necesita «cuarto» y «pared», o «desde»:[x,y] (el punto de la pared donde empieza, en su cara hacia el cuarto) y «atras» (de qué lado está la pared); la salté.");return}
    hd=hh;
    if(s.hacia!=null&&(!hh||(hh[0]*bd[0]+hh[1]*bd[1])!==0)){av.push(tg+".hacia: tiene que ir a lo largo de la pared; la puse sola.");hd=null}
    if(!hd)hd=bd[0]===0?[1,0]:[0,1];
  }
  /* 1 · qué módulos son y cuánto miden */
  items.forEach(function(it,j){
    var t2=tg+".fila["+j+"]",o,raw,mid,tp,w,l,g;
    if(typeof it==="number"||(it&&typeof it==="object"&&!Array.isArray(it)&&it.hueco!=null)){
      g=fcLen(typeof it==="number"?it:it.hueco);
      if(g>0&&g<=12){list.push({gap:g});tot+=g}else av.push(t2+": el hueco tiene que ser un largo mayor que 0; lo salté.");
      return;
    }
    o=typeof it==="string"?{modulo:it}:it;
    if(!o||typeof o!=="object"||Array.isArray(o)){av.push(t2+": tiene que ser un módulo ({\"modulo\",\"ancho\"}), su nombre o un hueco; lo salté.");return}
    raw=o.modulo!=null?o.modulo:(o["módulo"]!=null?o["módulo"]:o.t);
    mid=raw!=null?fcModId(raw):null;
    if(!mid){av.push(t2+": el módulo «"+raw+"» no existe; lo salté."+fcModParecidos(raw));return}
    tp=fcTpl(mid);
    w=fcLen(o.ancho!=null?o.ancho:o.w);if(!(w>0))w=tp.ancho;
    l=fcLen(o.fondo!=null?o.fondo:o.largo);if(!(l>0))l=(f0>0&&!fcEsL(mid))?f0:tp.fondo;      // el fondo de la fila no achica a un esquinero en L: su brazo mide lo suyo
    w=Math.min(12,w);l=Math.min(12,l);
    list.push({o:o,mid:mid,w:w,l:l,t2:t2});tot+=w;
  });
  if(rm){
    if(cent)off=Math.max(0,(L-tot)/2);
    if(off+tot>L+.02)av.push(tg+": la fila mide "+fcR2(tot)+" m desde "+fcR2(off)+" m y la pared de «"+rm.n+"» solo mide "+fcR2(L)+" m; se pasa "+fcR2(off+tot-L)+" m.");
    st=bd[1]!==0?[rev?rm.x+rm.w-off:rm.x+off,st[1]]:[st[0],rev?rm.y+rm.l-off:rm.y+off];
  }
  /* 2 · ponerlos uno tras otro, con la espalda pegada a la pared */
  list.forEach(function(q){
    var c;
    if(q.gap){cum+=q.gap;return}
    c=[st[0]+hd[0]*(cum+q.w/2)-bd[0]*q.l/2,st[1]+hd[1]*(cum+q.w/2)-bd[1]*q.l/2];
    if(fcPonMod(R,q.o,q.t2,av,q.mid,s,{x:c[0],y:c[1],w:q.w,l:q.l,rot:fcRot(bd)}))cum+=q.w;
  });
}
/* ¿es un módulo (o una fila de módulos)? 1 = ya lo puse; un texto = módulo que no existe (se pone como mueble simple con ese nombre); 0 = es un mueble simple */
function fcMueblePide(R,s,tg,av){
  var mm,raw,mid=null;
  if(!s||typeof s!=="object"||Array.isArray(s))return 0;
  if(s.fila!==undefined){fcFila(R,s,tg,av);return 1}
  mm=s.modulo!=null?s.modulo:s["módulo"];
  raw=s.t!=null?s.t:(s.tipo!=null?s.tipo:s.nombre);
  if(mm!=null){
    mid=fcModId(mm);
    if(!mid){av.push(tg+": el módulo «"+mm+"» no existe; lo puse como mueble simple."+fcModParecidos(mm));return String(mm)}
  }else if(raw!=null){
    var t0=fcMuebles()[fcSin(raw).replace(/[_\-]+/g," ").trim()];
    if(!t0||(MBC&&MBC[t0]))mid=fcModId(raw);   // el catálogo grande no le quita su nombre a un módulo con despiece
  }
  if(!mid)return 0;
  fcPonMod(R,s,tg,av,mid,{},null);
  return 1;
}

/* ---------- datos de un símbolo: altura, motor, tamaño del tablero y qué luces prende un interruptor ---------- */
var FC_CONV={variador:"vfd",vfd:"vfd",rotativo:"rot",rot:"rot",estatico:"est",est:"est"};
function fcSimExtra(q,s,tg,av){
  var v;
  if(s.id!=null&&String(s.id).trim())q.key=String(s.id).trim().slice(0,30);
  v=fcLen(s.altura!=null?s.altura:s.ah);
  if(v!=null){if(v>=0&&v<=6)q.ah=Math.round(v*100)/100;else av.push(tg+".altura: tiene que estar entre 0 y 6 m; la ignoré.")}
  if(Array.isArray(s.prende))q.prende=s.prende.map(function(x){return String(x).trim()}).filter(function(x){return x});
  if(motIs(q.t)){
    v=fcNum(s.hp!=null?s.hp:s.potencia);if(v!=null&&v>0&&v<=500)q.mh=v;
    v=fcNum(s.fases);if(v===1||v===3)q.mf=v;
    v=fcNum(s.voltaje!=null?s.voltaje:s.volts);if(v===115||v===230)q.mv=v;
    v=s.convertidor!=null?FC_CONV[fcSin(s.convertidor)]:null;if(v)q.mc=v;
  }
  if(q.t==="tab"){
    v=fcLen(s.ancho);if(v!=null&&v>0&&v<=3)q.tw=v;
    v=fcLen(s.alto);if(v!=null&&v>0&&v<=3)q.th=v;
    v=fcLen(s.fondo);if(v!=null&&v>0&&v<=1.5)q.td=v;
  }
  return q;
}
function fcSimOut(o,s){
  var k,ks=["ah","mh","mf","mv","mc","tw","th","td"];
  for(k=0;k<ks.length;k++)if(s[ks[k]]!=null)o[ks[k]]=s[ks[k]];
}

/* ---------- tubería de agua y drenaje, terreno y acometida ---------- */
function fcPulg(v){
  var s,m;
  if(typeof v==="number")return isFinite(v)?v:null;
  if(typeof v!=="string")return null;
  s=v.replace(/["”″]|pulgadas?|pulg|inch(es)?|\bin\b/gi,"").trim();
  m=/^(\d+)\s+(\d+)\/(\d+)$/.exec(s);if(m)return parseInt(m[1],10)+parseInt(m[2],10)/parseInt(m[3],10);
  m=/^(\d+)\/(\d+)$/.exec(s);if(m)return parseInt(m[1],10)/parseInt(m[2],10);
  return fcNum(s);
}
function fcPipeK(v){
  var s=fcSin(v).replace(/[_\-]+/g," ").trim();
  if(s==="af"||s==="ac"||s==="ds"||s==="dp"||s==="vt")return s;
  if(/pluvial|lluvia/.test(s))return"dp";
  if(/ventila/.test(s))return"vt";
  if(/calient/.test(s))return"ac";
  if(/drenaje|negra|sanitar|desague|alcantarill|gris/.test(s))return"ds";
  if(/agua|fria|potable|suministro/.test(s))return"af";
  return null;
}
function fcTuberias(R,o,tag,av){
  fcLista(fcKey(o,"tuberias"),tag+"tuberias",av).forEach(function(p,i){
    var tg=tag+"tuberias["+i+"]",k,P,d,v,bd=1e9,a,b,pl,j;
    function add(a1,b1){if(Math.hypot(b1[0]-a1[0],b1[1]-a1[1])>.01)R.pipes.push({k:k,d:d,x1:a1[0],y1:a1[1],x2:b1[0],y2:b1[1]})}
    if(!p||typeof p!=="object"||Array.isArray(p)){av.push(tg+": tiene que ser un objeto {\"tipo\",\"diametro\",\"de\",\"a\"}; la salté.");return}
    k=fcPipeK(p.tipo!=null?p.tipo:(p.t!=null?p.t:p.k));
    if(!k){av.push(tg+": el tipo «"+(p.tipo!=null?p.tipo:p.t)+"» no existe; usa agua fria, agua caliente, drenaje, pluvial o ventilacion; la salté.");return}
    P=pipeKind(k);d=P.d0;
    v=fcPulg(p.diametro!=null?p.diametro:p.d);
    if(v!=null&&v>0)P.dia.forEach(function(x){if(Math.abs(x-v)<=bd){bd=Math.abs(x-v);d=x}});      // el más cercano; si quedan a la misma distancia, el más grande (un tubo de más es mejor que uno de menos)
    pl=p.puntos!=null?p.puntos:p.points;
    if(Array.isArray(pl)&&pl.length>=2&&pl.every(function(q){return fcPt(q)})){for(j=0;j<pl.length-1;j++)add(fcPt(pl[j]),fcPt(pl[j+1]));return}
    a=fcPt(p.de!=null?p.de:(p.desde!=null?p.desde:p.from));b=fcPt(p.a!=null?p.a:(p.hasta!=null?p.hasta:p.to));
    if(!a||!b){av.push(tg+": necesita \"de\":[x,y] y \"a\":[x,y] (o \"puntos\":[[x,y],…]) en metros; la salté.");return}
    add(a,b);
  });
}
function fcTerr(tv,tag,av){
  var out=[],lst;
  if(tv===undefined||tv===null||tv===false)return out;
  lst=(Array.isArray(tv)&&tv.length&&tv.every(function(q){return fcPt(q)}))?[{puntos:tv}]:(Array.isArray(tv)?tv:[tv]);
  lst.slice(0,4).forEach(function(q,i){
    var pts=q&&typeof q==="object"?(Array.isArray(q.puntos)?q.puntos:(Array.isArray(q.points)?q.points:null)):null;
    if(!pts||pts.length<3||pts.length>60||!pts.every(function(v){return fcPt(v)})){av.push(tag+"terreno"+(lst.length>1?"["+i+"]":"")+": necesita \"puntos\":[[x,y],…] con de 3 a 60 esquinas, en metros; lo salté.");return}
    out.push({n:String(q.nombre||q.name||"Terreno").trim().slice(0,30)||"Terreno",pts:pts.map(fcPt)});
  });
  return out;
}
/* la distancia del transformador al medidor, en metros */
function fcAcometida(o,av){
  var v=fcKey(o,"acometida"),d;
  if(v===undefined||v===null||v===false)return null;
  if(v&&typeof v==="object"&&!Array.isArray(v))v=v.distancia!=null?v.distancia:(v.largo!=null?v.largo:(v.metros!=null?v.metros:v.ad));
  d=fcLen(v);
  if(d==null||!(d>=.01&&d<=5000)){av.push("«acometida» tiene que ser la distancia del transformador al medidor (de 0.01 a 5000 m); la salté.");return null}
  return d;
}

/* ---------- geometría en metros: unir paredes, partirlas en T, abrir puertas y poner ventanas ---------- */
function fcGeom(R,tag,av){
  var pts=[],segs=[],pieces=[],seen={};
  function P(x,y){for(var k=0;k<pts.length;k++)if(Math.abs(pts[k][0]-x)<=FC_TOL&&Math.abs(pts[k][1]-y)<=FC_TOL)return k;pts.push([x,y]);return pts.length-1}
  if(R.segs.length>1500)return{err:"Hay demasiadas paredes ("+R.segs.length+"): revisa el JSON."};
  R.segs.forEach(function(s){var a=P(s[0],s[1]),b=P(s[2],s[3]);if(a!==b)segs.push([a,b])});
  /* dos paredes que se cruzan sin compartir punto (un +): el cruce pasa a ser un punto de las dos */
  var i0,j0,sa,sb,x1,y1,dx1,dy1,dx2,dy2,den,tt,uu,E=.02;
  for(i0=0;i0<segs.length;i0++)for(j0=i0+1;j0<segs.length;j0++){
    sa=segs[i0];sb=segs[j0];x1=pts[sa[0]][0];y1=pts[sa[0]][1];
    dx1=pts[sa[1]][0]-x1;dy1=pts[sa[1]][1]-y1;dx2=pts[sb[1]][0]-pts[sb[0]][0];dy2=pts[sb[1]][1]-pts[sb[0]][1];
    den=dx1*dy2-dy1*dx2;if(Math.abs(den)<1e-9)continue;
    tt=((pts[sb[0]][0]-x1)*dy2-(pts[sb[0]][1]-y1)*dx2)/den;uu=((pts[sb[0]][0]-x1)*dy1-(pts[sb[0]][1]-y1)*dx1)/den;
    if(tt>E&&tt<1-E&&uu>E&&uu<1-E)P(x1+dx1*tt,y1+dy1*tt);
  }
  segs.forEach(function(s){
    var A=pts[s[0]],B=pts[s[1]],cuts=[],k,q,prev=s[0];
    for(k=0;k<pts.length;k++){
      if(k===s[0]||k===s[1])continue;
      q=fcProj(pts[k],A,B);
      if(q&&q.d<=FC_TOL&&q.t*q.L>FC_TOL&&(1-q.t)*q.L>FC_TOL)cuts.push({t:q.t,k:k});
    }
    cuts.sort(function(a,b){return a.t-b.t});
    cuts.push({t:1,k:s[1]});
    cuts.forEach(function(c){
      var key=Math.min(prev,c.k)+"-"+Math.max(prev,c.k);
      if(prev!==c.k&&!seen[key]){seen[key]=1;pieces.push([prev,c.k])}
      prev=c.k;
    });
  });
  /* el cuadro del plano: sirve para saber hacia dónde abren las puertas y para saltar lo que cae lejos */
  var bb=null;
  pieces.forEach(function(p){[pts[p[0]],pts[p[1]]].forEach(function(q){
    if(!bb)bb=[q[0],q[1],q[0],q[1]];else{bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1])}
  })});
  if(!bb)return{err:"No hay paredes"};
  var nPuertas=0,wins=[];
  R.ops.forEach(function(v){
    var puerta=v.k==="d"||v.k==="c"||v.k==="h"||v.k==="g",n=fcCerca(pieces,pts,v.x,v.y,.4);
    if(!n){av.push(tag+v.src+": no hay ninguna pared a menos de 0.4 m de ("+fcR2(v.x)+", "+fcR2(v.y)+"); la salté.");return}
    var L=n.L,w=Math.min(Math.max(v.w,.3),L),off=Math.max(0,Math.min(L-w,n.t*L-w/2)),p=pieces[n.i];
    var rec={p:p,off:off,len:w,k:v.k,al:v.al,an:v.an,sd:1,hg:0};
    if(v.k==="d"){
      /* de qué lado abre: hacia donde dice «abre», hacia el cuarto de «hacia», hacia el cuarto al que pertenece o hacia el centro del plano */
      var A=pts[p[0]],B=pts[p[1]],ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,nx=-uy,ny=ux,cx=A[0]+ux*(off+w/2),cy=A[1]+uy*(off+w/2),dv=fcDir(v.abre),tg=null;
      if(!dv&&v.hacia!=null){
        var hn=fcSin(v.hacia);
        R.rooms.forEach(function(r){if(!tg&&fcSin(r.n)===hn)tg=[r.seed?r.x:r.x+r.w/2,r.seed?r.y:r.y+r.l/2]});
      }
      var ab=fcSin(v.abre),afuera=ab==="afuera"||ab==="exterior"||ab==="hacia afuera";
      if(!dv&&!tg&&v.room)tg=[v.room.x+v.room.w/2,v.room.y+v.room.l/2];
      if(!dv&&!tg)tg=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];
      var dot=dv?dv[0]*nx+dv[1]*ny:(tg[0]-cx)*nx+(tg[1]-cy)*ny;
      if(afuera&&v.room&&!dv)dot=-dot;
      rec.sd=dot<0?-1:1;
      /* la bisagra: en el extremo de la izquierda / de arriba, o en el de la derecha / de abajo */
      var bs=fcSin(v.bis),minEnd=(Math.abs(ux)>=Math.abs(uy)?ux:uy)>=0?0:1;   // 0 si el principio del tramo (el de A) es el de menor x o y
      if(bs==="izquierda"||bs==="arriba"||bs==="inicio")rec.hg=minEnd===0?0:1;
      else if(bs==="derecha"||bs==="abajo"||bs==="fin")rec.hg=minEnd===0?1:0;
    }
    if(puerta)nPuertas++;
    wins.push(rec);
  });
  /* lo que cae lejos de las paredes se salta (una x o y mal puesta no debe encoger todo el plano) */
  var lb=bb.slice();
  function dentro(x,y,m){m=m==null?2.5:m;return x>=bb[0]-m&&x<=bb[2]+m&&y>=bb[1]-m&&y<=bb[3]+m}
  function ext(x,y){lb[0]=Math.min(lb[0],x);lb[1]=Math.min(lb[1],y);lb[2]=Math.max(lb[2],x);lb[3]=Math.max(lb[3],y)}
  var syms=R.syms.filter(function(s,i){if(dentro(s.x,s.y))return true;av.push(tag+"simbolos: «"+s.t+"» en ("+s.x+", "+s.y+") queda fuera del plano; lo salté.");return false});
  var txts=R.txts.filter(function(s){if(dentro(s.x,s.y))return true;av.push(tag+"textos: «"+s.s+"» queda fuera del plano; lo salté.");return false});
  var objs=R.objs.filter(function(s){
    var ag=s.t.indexOf("h-")===0;   // cisternas, fosas y pozos pueden quedar fuera de la casa
    if(dentro(s.x,s.y,ag?8:2.5)){if(ag)ext(s.x,s.y);return true}
    av.push(tag+"gradas o muebles: «"+(s.n||(OB_T[s.t]&&OB_T[s.t].n)||s.mod||s.t)+"» en ("+fcR2(s.x)+", "+fcR2(s.y)+") queda fuera del plano; lo salté.");return false});
  var pipes=(R.pipes||[]).filter(function(p){
    if(dentro(p.x1,p.y1,8)&&dentro(p.x2,p.y2,8)){ext(p.x1,p.y1);ext(p.x2,p.y2);return true}
    av.push(tag+"tuberias: un tubo en ("+fcR2(p.x1)+", "+fcR2(p.y1)+") queda lejos del plano; lo salté.");return false});
  (R.terr||[]).forEach(function(t){t.pts.forEach(function(q){ext(q[0],q[1])})});
  return{pts:pts,pieces:pieces,wins:wins,syms:syms,txts:txts,objs:objs,pipes:pipes,terr:R.terr||[],rooms:R.rooms,cotas:R.cotas,cotasOff:R.cotasOff,bb:bb,lb:lb,nPuertas:nPuertas,
    notas:R.notas,nombre:R.nombre,inter:R.inter,gr:R.gr}
}

/* ---------- papel y escala: el papel más chico donde el plano se ve bien ---------- */
function fcLayout(gs){
  var gx=1e9,gy=1e9,mx=-1e9,my=-1e9,cx0=1e9,cy0=1e9,cx1=-1e9,cy1=-1e9;
  gs.forEach(function(g){
    var b=g.lb||g.bb;
    gx=Math.min(gx,b[0]);gy=Math.min(gy,b[1]);mx=Math.max(mx,b[2]);my=Math.max(my,b[3]);
    cx0=Math.min(cx0,g.bb[0]);cy0=Math.min(cy0,g.bb[1]);cx1=Math.max(cx1,g.bb[2]);cy1=Math.max(cy1,g.bb[3]);
  });
  var W=Math.max(1,mx-gx),H=Math.max(1,my-gy),ML=130,MR=90,MT=170,MB=300,best=null,i,pp,ppm;
  if(W>150||H>150)return null;
  for(i=0;i<FC_PAPERS.length;i++){
    pp=FC_PAPERS[i];
    ppm=Math.min((pp[0]-ML-MR)/W,(pp[1]-MT-MB)/H);
    if(!escViejo()){        // a escala de escalímetro: 1:50 en el papel más chico donde quepa; si en ninguno, la más grande que quepa
      if(ppm>=ESC_DEF){best={pw:pp[0],ph:pp[1],ppm:ESC_DEF};break}
      var cal=ESC_CAL.filter(function(v){return 3937/v<=ppm})[0],q=cal?3937/cal:Math.max(15,Math.floor(ppm));
      if(!best||q>best.ppm)best={pw:pp[0],ph:pp[1],ppm:q};
      continue;
    }
    if(ppm>=70){best={pw:pp[0],ph:pp[1],ppm:Math.min(110,Math.floor(ppm))};break}
    if(!best||ppm>best.raw)best={pw:pp[0],ph:pp[1],ppm:Math.max(15,Math.floor(ppm)),raw:ppm};
  }
  best.gx=gx;best.gy=gy;best.cx=(cx0+cx1)/2;best.cy=(cy0+cy1)/2;
  best.x0=ML+Math.max(0,((best.pw-ML-MR)-W*best.ppm)/2);
  best.y0=MT+Math.min(40,Math.max(0,((best.ph-MT-MB)-H*best.ppm)/2));
  return best;
}

/* ---------- de metros a un plano del editor ---------- */
function fcContenido(g,lay,ctx,titulo,sub){
  var c={nodes:{},walls:[],wins:[],syms:[],txts:[],dims:[],rooms:[],objs:[]},ppm=lay.ppm,nid={};
  function X(m){return r1(lay.x0+(m-lay.gx)*ppm)}
  function Y(m){return r1(lay.y0+(m-lay.gy)*ppm)}
  function id(p){return p+(ctx.seq++)}
  function Tx(x,y,s,sz,an,hand,ch,ul,jit){c.txts.push({id:id("t"),x:r1(x),y:r1(y),s:s,sz:sz,an:an,col:"ink",hand:hand?1:0,rot:0,ch:ch?1:0,ul:ul?1:0,jit:jit})}
  g.pieces.forEach(function(p){
    var ids=[p[0],p[1]].map(function(k){
      if(!nid[k]){nid[k]=id("n");c.nodes[nid[k]]={x:X(g.pts[k][0]),y:Y(g.pts[k][1])}}
      return nid[k];
    });
    var w={id:id("w"),a:ids[0],b:ids[1]};c.walls.push(w);p.wid=w.id;
  });
  g.wins.forEach(function(v){
    if(!v.p.wid)return;
    var q={id:id("v"),w:v.p.wid,off:r1(v.off*ppm),len:r1(v.len*ppm)};
    if(v.k&&v.k!=="v")q.k=v.k;
    if(v.al!=null)q.al=v.al;
    if(v.an!=null)q.an=v.an;
    if(v.sd===-1)q.sd=-1;
    if(v.hg===1)q.hg=1;
    c.wins.push(q);
  });
  var kmap={},pend=[];
  g.syms.forEach(function(s){
    var o={id:id("s"),t:s.t,x:X(s.x),y:Y(s.y),on:1,tg:symTg0(s.t)},rot=s.giro,n,q,A,B,ux,uy,nx,ny,side,off,sx,sy;
    if(FC_WALL[s.t]){
      n=fcCerca(g.pieces,g.pts,s.x,s.y,.45);
      if(n){
        A=g.pts[g.pieces[n.i][0]];B=g.pts[g.pieces[n.i][1]];ux=(B[0]-A[0])/n.L;uy=(B[1]-A[1])/n.L;nx=-uy;ny=ux;
        q=(s.x-A[0])*nx+(s.y-A[1])*ny;
        side=Math.abs(q)<.02?(((lay.cx-A[0])*nx+(lay.cy-A[1])*ny)>=0?1:-1):(q>0?1:-1);
        off=(WH+FC_WALL[s.t])/ppm;
        sx=A[0]+ux*n.t*n.L+nx*side*off;sy=A[1]+uy*n.t*n.L+ny*side*off;
        o.x=X(sx);o.y=Y(sy);
        var qx=nx*side,qy=ny*side;
        if(Math.abs(qx)>=Math.abs(qy))o.tg=qx>0?[14,-12,"start"]:[-14,-12,"end"];
        else o.tg=qy>0?[14,13,"start"]:[14,-12,"start"];
        if(s.t==="tab"&&rot==null&&Math.abs(ux)<Math.abs(uy))rot=90;
      }
    }
    if(s.t==="luz")o.r=13;
    if(rot!=null&&isFinite(rot)){var rr=Math.round(((rot%360)+360)%360);if(rr>180)rr-=360;if(rr)o.rot=rr}
    fcSimOut(o,s);
    c.syms.push(o);
    if(s.key)kmap[s.key]=o.id;
    if(s.prende&&s.prende.length)pend.push([o.id,s]);
  });
  /* qué luces prende cada interruptor (solo lo que la IA dice; lo demás se enlaza solo con el interruptor más cercano) */
  pend.forEach(function(p){
    var ids=[];
    if(p[1].t!=="sw"&&p[1].t!=="sw2"&&p[1].t!=="sw3"){ctx.av.push("simbolos: «prende» solo vale en un interruptor (sw, sw2 o sw3); lo ignoré en «"+p[1].t+"».");return}
    p[1].prende.forEach(function(k){
      if(kmap[k]&&kmap[k]!==p[0])ids.push(kmap[k]);
      else ctx.av.push("simbolos: el interruptor «"+(p[1].key||"sin id")+"» prende «"+k+"», pero no hay un símbolo con ese «id» en el mismo nivel; lo ignoré.");
    });
    if(ids.length)ctx.links[p[0]]=ids;
  });
  /* cada cuarto queda como cuarto del editor: con su nombre, su área, su techo y su pintura */
  g.rooms.forEach(function(r){
    /* el nombre y el área van un poco arriba del centro: en el centro suele ir la luz */
    var q={id:id("r"),n:r.n||"",x:X(r.seed?r.x:r.x+r.w/2),y:Y(r.seed?r.y:r.y+r.l/2-Math.min(.6,r.l*.22))},def=(S.par&&S.par.ht>0)?S.par.ht:2.6;
    if(r.ht&&Math.abs(r.ht-def)>.0005)q.ht=Math.round(r.ht*1000)/1000;
    if(r.ex)q.ex=1;
    if(r.lb)q.ld=[r1(X(r.lb[0])-q.x),r1(Y(r.lb[1])-q.y)];
    c.rooms.push(q);
  });
  g.objs.forEach(function(o){
    var q={id:id("o"),t:o.t,x:X(o.x),y:Y(o.y),w:r1(Math.min(4000,Math.max(2.2,o.w*ppm))),h:r1(Math.min(4000,Math.max(2.2,o.l*ppm)))};
    if(o.rot)q.rot=o.rot;
    if(o.n)q.n=o.n;
    if(o.ns)q.ns=o.ns;
    if(o.fl)q.fl=1;
    if(o.ht)q.ht=o.ht;
    if(o.mm)q.mm=o.mm;
    if(o.pv)q.pv=o.pv;
    c.objs.push(q);
  });
  (g.pipes||[]).forEach(function(p){
    if(!c.pipes)c.pipes=[];
    c.pipes.push({id:id("p"),k:p.k,d:p.d,x1:X(p.x1),y1:Y(p.y1),x2:X(p.x2),y2:Y(p.y2)});
  });
  (g.terr||[]).forEach(function(t){
    if(!c.terr)c.terr=[];
    c.terr.push({id:id("e"),n:t.n,pts:t.pts.map(function(q){return[X(q[0]),Y(q[1])]})});
  });
  g.txts.forEach(function(t){Tx(X(t.x),Y(t.y),t.s,t.sz,"start",0,0,0,.7)});
  function Dm(x1,y1,x2,y2,s){c.dims.push({id:id("d"),x1:r1(x1),y1:r1(y1),x2:r1(x2),y2:r1(y2),s:s,sz:16})}
  if(g.cotas.length)g.cotas.forEach(function(d){Dm(X(d.x1),Y(d.y1),X(d.x2),Y(d.y2),d.s!=null?d.s:lenTextM(Math.hypot(d.x2-d.x1,d.y2-d.y1)))});
  else if(!g.cotasOff){
    Dm(X(g.bb[0]),Y(g.bb[1])-26,X(g.bb[2]),Y(g.bb[1])-26,lenTextM(g.bb[2]-g.bb[0]));
    Dm(X(g.bb[0])-26,Y(g.bb[1]),X(g.bb[0])-26,Y(g.bb[3]),lenTextM(g.bb[3]-g.bb[1]));
  }
  Tx(108,78,titulo,46,"start",1,1,1,.4);
  Tx(108,114,sub,15.5,"start",0,1,0,.7);
  return c;
}

/* cajetín y marcas de la hoja: un plano hecho con IA es una estimación, así que sale con escala gráfica y con el aviso;
   el cajetín solo si la IA trae sus datos, y el norte solo si da los grados */
function fcCajetin(o,av){
  var cj={ve:1,va:1},c=fcKey(o,"cajetin"),n=fcKey(o,"norte");
  if(c!==undefined){
    if(!c||typeof c!=="object"||Array.isArray(c))av.push("«cajetin» tiene que ser un objeto { \"obra\", \"ubicacion\", \"dibujo\", \"fecha\", \"rev\" }; lo salté.");
    else{
      var m={ob:["obra","proyecto","nombre"],ub:["ubicacion","ubicación","direccion","dirección"],dr:["dibujo","dibujó","dibujante","autor"],fe:["fecha"],rv:["rev","revision","revisión"]};
      Object.keys(m).forEach(function(k){
        for(var i=0;i<m[k].length;i++){var v=c[m[k][i]];if(v!=null&&String(v).trim()){cj[k]=String(v);break}}
      });
      if(cj.ob||cj.ub||cj.dr||cj.fe||cj.rv)cj.vc=1;
    }
  }
  if(n!==undefined&&n!==null&&n!==false){
    var g=fcNum(n);
    if(g==null)av.push("«norte» tiene que ser un número de grados (0 = arriba, 90 = derecha); lo salté.");
    else{cj.vn=1;cj.ng=g}
  }
  return cj;
}

/* ---------- el JSON fácil entero → plano del editor ---------- */
function facilArmar(o){
  var av=[],niv=fcKey(o,"niveles"),raws=[],i,gs=[],g,R;
  FC_UK="m";FC_UM=1;FC_UEXP=false;FC_DEFS={};
  fcUnidadDe(fcKey(o,"unidad"),av);
  FC_TOP={medidas:fcKey(o,"medidas"),grueso:fcKey(o,"grueso"),techo:fcKey(o,"techo")};
  if(Array.isArray(niv)&&niv.length){
    niv.forEach(function(n,j){
      if(!n||typeof n!=="object"||Array.isArray(n)){av.push("niveles["+j+"] tiene que ser un objeto { … }; lo salté.");return}
      var r=fcLeer(n,"niveles["+j+"]."+"",av);
      if(r.err){raws.push({err:r.err});return}
      r.nivel=String(n.nombre||n.name||"").trim().slice(0,40)||("Nivel "+(raws.length+1));
      raws.push(r);
    });
  }else{
    R=fcLeer(o,"",av);
    if(R.err)return{err:R.err,errores:[R.err]};
    R.nivel="Nivel 1";raws.push(R);
  }
  for(i=0;i<raws.length;i++)if(raws[i].err)return{err:raws[i].err,errores:[raws[i].err]};
  if(!raws.length)return{err:"No hay niveles con paredes.",errores:["No hay niveles con paredes."]};
  var nombre=(o.nombre||o.name||o.titulo||"").toString().trim().slice(0,40);
  for(i=0;i<raws.length;i++){
    g=fcGeom(raws[i],raws.length>1?"niveles["+i+"].":"",av);
    if(g.err){
      var m="No hay paredes"+(raws.length>1?" en «"+raws[i].nivel+"»":"")+": pon al menos un cuarto en «cuartos» o paredes en «paredes».";
      return{err:m,errores:[m].concat(av)};
    }
    g.nivel=raws[i].nivel;gs.push(g);
  }
  var lay=fcLayout(gs);
  if(!lay){var m2="El plano mide más de 150 m: revisa que todo esté en metros (no en centímetros ni píxeles).";return{err:m2,errores:[m2]}}
  /* los ajustes del plano nuevo: si el JSON trae su unidad el plano se ve en ella (si no, la de ahora); si las medidas son de adentro,
     el grueso de pared sirve para medir los cuartos; el alto de techo del JSON pasa a ser el de todos los cuartos */
  var par=unInherit({m:6,mar:10});
  if(FC_UEXP){if(FC_UK==="m")delete par.un;else par.un=FC_UK}
  var gI=null;gs.forEach(function(gg){if(gg.inter&&gI==null)gI=gg.gr});
  if(gI!=null)par.gw=Math.round(gI*1000)/10;
  var tT=fcLen(FC_TOP.techo);if(tT>=1&&tT<=12)par.ht=Math.round(tT*1000)/1000;
  var adv=fcAcometida(o,av);if(adv!=null)par.ad=Math.round(adv*100)/100;
  var ctx={seq:1,links:{},av:av},fecha=fechaCorta(),multi=gs.length>1,conts=[],sv=S.par;
  S.par=par;   // los textos de las cotas y del subtítulo salen en la unidad del plano nuevo
  try{
    gs.forEach(function(gg){
      conts.push(fcContenido(gg,lay,ctx,multi?gg.nivel:(nombre||"Plano eléctrico"),
        (multi&&nombre?nombre+" · ":"")+"croquis con IA · "+fecha+" · medidas en "+unName()));
    });
  }finally{S.par=sv}
  var c0=conts[0],notas=[];
  gs.forEach(function(gg){gg.notas.forEach(function(x){notas.push(x)})});
  var st={v:1,seq:ctx.seq,ppm:lay.ppm,escv:1,nodes:c0.nodes,walls:c0.walls,wins:c0.wins,syms:c0.syms,txts:c0.txts,dims:c0.dims,rooms:c0.rooms,objs:c0.objs,extras:[],ticks:{},
    par:par,listNotes:notas.join("\n")};
  putSize(st,lay.pw,lay.ph);
  if(multi){
    st.hojas=conts.map(function(c,j){
      var hj={id:"h"+(st.seq++),n:gs[j].nivel};
      if(j>0){HKEYS.forEach(function(k){hj[k]=c[k]});hj.ppm=lay.ppm;putSize(hj,lay.pw,lay.ph)}
      return hj;
    });
    st.cur=0;
  }
  st.cj=fcCajetin(o,av);
  if(c0.pipes)st.pipes=c0.pipes;
  if(c0.terr)st.terr=c0.terr;
  if(Object.keys(FC_DEFS).length)st.defs=FC_DEFS;
  if(Object.keys(ctx.links).length)st.links=ctx.links;
  var ok=ensureShape(st);
  if(!ok){var m3="No se pudo armar el plano con ese JSON.";return{err:m3,errores:[m3].concat(av)}}
  var nW=0,nV=0,nS=0,nP=0,nR=0,nO=0,nM=0,nT=0;
  gs.forEach(function(gg){
    nW+=gg.pieces.length;nV+=gg.wins.length-gg.nPuertas;nS+=gg.syms.length;nP+=gg.nPuertas;nR+=gg.rooms.length;nO+=gg.objs.length;
    nT+=(gg.pipes||[]).length;gg.objs.forEach(function(q){if(q.mod)nM++});
  });
  var res=nW+" paredes"+(nV?", "+nV+(nV===1?" ventana":" ventanas"):"")+(nP?", "+nP+(nP===1?" puerta":" puertas"):"")+(nR?", "+nR+(nR===1?" cuarto":" cuartos"):"")+(nO?", "+nO+" gradas o muebles"+(nM?" ("+nM+" con despiece)":""):"")+(nT?", "+nT+(nT===1?" tubo":" tubos"):"")+(nS?", "+nS+" símbolos":"")+(multi?", "+gs.length+" niveles":"");
  return{st:ok,avisos:av,resumen:res};
}

/* ---------- cualquier texto → plano (copia del editor, plano interno o formato fácil) ---------- */
function planDesdeTexto(text){
  var s=String(text||"").trim();
  if(!s)return{err:"No hay nada que abrir: el recuadro está vacío."};
  if(s.length>600000)return{err:"Ese texto es demasiado grande para ser un plano."};
  var r=fcParse(s);
  if(r.err)return{err:r.err,errores:[r.err]};
  var x=r.v,st;
  var pre=null;
  if(x&&x.tipo==="plano-electrico"&&x.plano){pre=x.precios||null;x=x.plano}
  if(!x||typeof x!=="object"||Array.isArray(x))return{err:"El JSON no es un plano: tiene que ser un objeto { … }.",errores:["El JSON no es un plano."]};
  if(x.nodes&&x.walls){
    st=ensureShape(x);
    return st?{st:st,avisos:[],precios:pre}:{err:"Eso parece un plano de este editor, pero está dañado (paredes o puntos que no existen).",errores:["Plano dañado."]};
  }
  return facilArmar(x);
}

/* ---------- el texto que se le pega a la IA ---------- */
var FACIL_EJEMPLO=[
  '{',
  '  "formato": "plano-facil",',
  '  "nombre": "Ejemplo",',
  '  "unidad": "m",',
  '  "medidas": "interiores",',
  '  "grueso": 0.15,',
  '  "techo": 2.6,',
  '  "cuartos": [',
  '    {"nombre": "Sala", "x": 0, "y": 0, "ancho": 4, "largo": 3.5, "aberturas": [',
  '      {"pared": "abajo", "tipo": "puerta", "desde": 0.5, "ancho": 0.9, "abre": "afuera", "bisagra": "izquierda"},',
  '      {"pared": "arriba", "tipo": "ventana", "ancho": 1.5, "alto": 1.2, "antepecho": 0.9}',
  '    ]},',
  '    {"nombre": "Cuarto", "x": 4.15, "y": 0, "ancho": 3, "largo": 3.5, "aberturas": [',
  '      {"pared": "izquierda", "tipo": "puerta", "desde": 2.1, "ancho": 0.9, "abre": "adentro", "bisagra": "abajo"},',
  '      {"pared": "arriba", "tipo": "ventana", "ancho": 1.2}',
  '    ]}',
  '  ],',
  '  "muebles": [',
  '    {"fila": ["gabinete_fregadero", {"hueco": 0.6}, "gabinete_cajones"], "cuarto": "Sala", "pared": "abajo", "desde": 1.6, "material": "gris humo"},',
  '    {"fila": [{"modulo": "aereo_escurridor", "ancho": 0.8}, {"modulo": "aereo_campana", "ancho": 0.6}, {"modulo": "aereo_abatible", "ancho": 0.6}], "cuarto": "Sala", "pared": "abajo", "desde": 1.6, "fondo": 0.33, "alto": 0.7, "material": "blanca"},',
  '    {"t": "estufa", "x": 2.7, "y": 3.2, "ancho": 0.6, "largo": 0.6},',
  '    {"modulo": "mesa_comedor", "x": 1.5, "y": 1.6, "tapa": "blanca", "material": "nativa"},',
  '    {"fila": [{"modulo": "mueble_tv_puertas", "ancho": 1.6}], "cuarto": "Sala", "pared": "derecha", "desde": 0.2, "material": "paris"},',
  '    {"modulo": "cama_base", "x": 6.14, "y": 1.75, "ancho": 1.4, "fondo": 1.9, "atras": "derecha", "nombre": "Cama", "material": "nativa"},',
  '    {"modulo": "cabecera", "x": 7.12, "y": 1.75, "ancho": 1.5, "fondo": 0.06, "atras": "derecha", "material": "nativa"},',
  '    {"fila": ["mesa_noche", {"hueco": 1.4}, "mesa_noche"], "cuarto": "Cuarto", "pared": "derecha", "desde": "centro", "material": "nativa"},',
  '    {"fila": ["closet_combinado"], "cuarto": "Cuarto", "pared": "abajo", "desde": 1, "material": "blanca"}',
  '  ],',
  '  "tuberias": [',
  '    {"tipo": "agua fria", "diametro": "1/2", "de": [3.4, 3.45], "a": [2, 3.45]},',
  '    {"tipo": "drenaje", "diametro": 2, "de": [2, 3.45], "a": [2, 3.9]}',
  '  ],',
  '  "simbolos": [',
  '    {"t": "luz", "x": 2, "y": 1.75, "id": "l1"}, {"t": "luz", "x": 5.65, "y": 1.75},',
  '    {"t": "sw", "x": 1.5, "y": 3.5, "prende": ["l1"]}, {"t": "sw", "x": 4.07, "y": 1.9},',
  '    {"t": "t120", "x": 0, "y": 1}, {"t": "t120", "x": 3.95, "y": 1}, {"t": "t120", "x": 7.2, "y": 2.5},',
  '    {"t": "gfci", "x": 2.5, "y": 3.5, "altura": 1.1},',
  '    {"t": "tab", "x": 0, "y": 2.8, "ancho": 0.4, "alto": 0.6}',
  '  ],',
  '  "cajetin": {"obra": "Casa de ejemplo", "ubicacion": "Guatemala"},',
  '  "notas": ["Medidas de ejemplo"]',
  '}'
].join("\n");
/* las listas del texto salen de lo que trae el editor (módulos, materiales y piezas de agua), así nunca quedan desactualizadas */
function fcTextoModulos(){
  var out=[],cm=function(v){return Math.round(v*100)};
  SIM_CATS.forEach(function(c){
    var l=SIM_TPL.filter(function(t){return simInCat(t,c)});
    if(!l.length)return;
    out.push("- "+c+(c==="Puertas y marcos"?" (solo si te pido la carpintería de puertas y ventanas; las del plano van en \"aberturas\")":"")+": "+l.map(function(t){
      var x=/\(([^)]*)\)?\s*$/.exec(String(t.n)),ex=x?x[1].trim():"";
      return t.id+" "+cm(t.ancho)+"×"+cm(t.fondo)+"×"+(t.alto?cm(t.alto):"?")+(fcEsL(t.id)?" [L]":"")+(ex?" ("+ex+")":"");
    }).join("; ")+".");
  });
  return out;
}
function fcTextoMateriales(){
  var g=[["mel","melamina"],["mdf","MDF"],["agl","aglomerado"],["ply","triplay"],["res","respaldo de fibra"],["mad","madera"]],by={},otros=[],out=[];
  matList().forEach(function(x){
    if(!matBoard(x.id))return;
    var e=x.e>0&&x.e!==16&&!new RegExp("-"+x.e+"$").test(x.id)?" ("+x.e+" mm)":"",p=String(x.id).split("-")[0],i,hit=false;
    for(i=0;i<g.length;i++)if(g[i][0]===p){(by[p]=by[p]||[]).push(x.id+e);hit=true}
    if(!hit)otros.push(x.id+e);
  });
  g.forEach(function(q){if(by[q[0]])out.push("- "+q[1]+": "+by[q[0]].join(", ")+".")});
  if(otros.length)out.push("- otros: "+otros.join(", ")+".");
  return out;
}
/* las piezas del catálogo grande que se piden por su nombre como muebles simples (las que se llaman como un módulo dan el módulo) */
function fcTextoCatalogo(){return Object.keys(MBC).filter(function(k){return OB_T[k]&&!fcModId(OB_T[k].n)}).map(function(k){return OB_T[k].n.toLowerCase()}).join(", ")}
function fcTextoAgua(){
  var cm=function(v){return Math.round(v*100)/100};
  return HID.map(function(d){return d.id+" "+cm(d.ancho)+"×"+cm(d.fondo)}).join("; ");
}
function facilTexto(){
  return[
    "Ayúdame a hacer un machote de plano para mi editor. Te voy a mandar la foto, el PDF o las medidas de un plano. Respóndeme SOLO con un JSON, en un único bloque de código, con comillas dobles, sin comentarios ni comas sobrantes y sin explicaciones.",
    "",
    "FORMATO (el punto (0,0) es la esquina de arriba a la izquierda de la casa; x crece hacia la derecha e y hacia abajo):",
    "- \"unidad\": \"m\" (por defecto), \"cm\", \"mm\", \"ft\", \"in\" o \"ft-in\". Todo número va en esa unidad; un texto puede traer la suya: \"21' 2 1/2\\\"\", \"80 cm\".",
    "- \"medidas\": \"interiores\" si el plano da las medidas libres (de cara a cara); con \"grueso\" de la pared (ej. 0.15 m, 0.48 ft). Entonces deja entre un cuarto y el de al lado un espacio igual al grueso. Sin eso, las paredes van por su línea central.",
    "- \"nombre\": título del plano. \"techo\": alto del techo (también se puede poner en cada cuarto o nivel).",
    "- \"cuartos\": {\"nombre\",\"x\",\"y\",\"ancho\",\"largo\",\"techo\",\"exterior\",\"etiqueta\",\"aberturas\"}; x,y es su esquina de arriba a la izquierda; ancho va en x y largo en y. Cada cuarto trae sus 4 paredes, su nombre, su área y su pintura; \"etiqueta\":[x,y] (opcional) mueve el nombre y el área a un punto libre del cuarto. Si no es rectangular, pon solo {\"nombre\",\"x\",\"y\"} (un punto dentro) y dibuja sus paredes en \"paredes\". \"exterior\": true en patios y balcones.",
    "- \"aberturas\" de un cuarto: {\"pared\":\"arriba|abajo|izquierda|derecha\",\"tipo\":\"puerta|ventana|fija|corrediza|hueco\",\"desde\" (distancia desde la esquina de arriba o la izquierda; sin ella queda centrada),\"ancho\",\"alto\",\"antepecho\" (ventanas: del piso al borde de abajo),\"abre\":\"adentro|afuera\",\"bisagra\":\"izquierda|derecha\" (arriba|abajo si la pared es vertical)}.",
    "- \"paredes\": las demás paredes, [x1,y1,x2,y2] por su línea central. Las que se tocan se unen solas.",
    "- \"puertas\" y \"ventanas\" sueltas (en paredes que no son de un cuarto): {\"x\",\"y\",\"ancho\",\"alto\",\"antepecho\",\"tipo\",\"abre\",\"bisagra\"} con x,y en el centro, sobre la pared. En una puerta \"abre\" es arriba|abajo|izquierda|derecha (hacia dónde gira la hoja) o \"hacia\":\"nombre del cuarto\".",
    "- \"escaleras\": {\"x\",\"y\",\"largo\",\"ancho\",\"escalones\",\"direccion\":\"derecha|izquierda|arriba|abajo\",\"nombre\"}, x,y al centro; largo va en el sentido en que se sube.",
    "- \"muebles\" simples (sin despiece): {\"t\",\"x\",\"y\",\"ancho\",\"largo\",\"giro\",\"nombre\"}, x,y al centro; ancho va en x y largo en y (antes de girar). \"t\": refrigerador, estufa, fregadero, gabinetes, inodoro, lavamanos, ducha, tina, lavadora, secadora, pila, cama matrimonial, cama sencilla, closet, mesa, sofa, escritorio, banca o mueble; también "+fcTextoCatalogo()+". Úsalos para electrodomésticos, piezas sanitarias y lo que no se fabrica en carpintería; lo que sí se fabrica va como MÓDULO (abajo).",
    "- \"simbolos\": {\"t\",\"x\",\"y\"}. Tipos de \"t\": luz (luminaria de techo), humo (detector de humo), t120 (toma 120 V), t240 (toma 240 V), sw (interruptor sencillo), tab (tablero), sw2 (interruptor doble), sw3 (interruptor de 3 vías), gfci (toma GFCI), tv, dat (datos), apl (luz de pared), ac (aire acondicionado), vent (ventilador de techo), ext (extractor), ducha, cal (calentador de agua), bomba, est (estufa eléctrica), ref (reflector exterior), emerg (luz de emergencia), lin (luminaria lineal), timb (timbre), caja (caja de paso), med (medidor), mot1 (motor monofásico), mot3 (motor trifásico con convertidor), masa (mezcladora de masa), moli (molino de maíz), pica (picadora de zacate), mezc (mezcladora de alimento). Las tomas, los interruptores y el tablero se pegan solos a la pared más cercana.",
    "- \"textos\": {\"x\",\"y\",\"s\"} para notas sueltas. \"notas\": lista de textos con lo que supusiste o no se leía bien (salen en la Lista).",
    "- \"cajetin\" (solo si el plano lo trae): {\"obra\",\"ubicacion\",\"dibujo\",\"fecha\",\"rev\"}; si no se leen, no inventes. \"norte\" (solo si trae flecha): grados hacia donde apunta, desde arriba y en sentido del reloj.",
    "- Varios pisos: \"niveles\": [{\"nombre\":\"Planta baja\",\"techo\",\"cuartos\":[…],\"paredes\":[…],\"puertas\":[…],\"ventanas\":[…],\"escaleras\":[…],\"muebles\":[…],\"tuberias\":[…],\"simbolos\":[…]}, {\"nombre\":\"Planta alta\",…}] con las mismas coordenadas de la casa.",
    "",
    "MUEBLES CON DESPIECE (módulos de carpintería). Los muebles que se fabrican (cocina, closet, cama, mesa de noche, escritorio, mueble de TV, librero, baño…) van como MÓDULOS de la lista de abajo, no como muebles simples: cada uno trae su despiece (piezas con medidas de corte, herrajes y plancha optimizada) y se dibuja con su forma real. Hay dos maneras, las dos dentro de \"muebles\":",
    "1) Un módulo suelto: {\"modulo\":\"cama_base\",\"x\":6.14,\"y\":1.75,\"ancho\":1.4,\"fondo\":1.9,\"atras\":\"derecha\",\"nombre\":\"Cama\"}. x,y es el centro. \"ancho\" es el largo del frente y \"fondo\" la profundidad (sin ellos se usan los de la lista). \"atras\": de qué lado del plano queda la espalda del mueble, o sea la pared contra la que va (arriba, abajo, izquierda o derecha).",
    "2) Una fila de módulos pegados a una pared (la forma más fácil y exacta): {\"fila\":[\"gabinete_bajo\",{\"modulo\":\"gabinete_fregadero\",\"ancho\":0.8},{\"hueco\":0.6},\"gabinete_cajones\"],\"cuarto\":\"Sala\",\"pared\":\"abajo\",\"desde\":1.6}. Se ponen uno tras otro con la espalda en esa pared de ese cuarto. \"desde\": distancia desde la esquina de la izquierda (paredes de arriba y de abajo) o de la esquina de arriba (paredes de izquierda y de derecha), o \"centro\" para centrar la fila; \"hacia\":\"izquierda\" (o \"arriba\") la empieza por la otra esquina. Cada elemento es un id, un objeto {\"modulo\",\"ancho\",\"fondo\",\"nombre\",…} o un hueco {\"hueco\":metros} (para un refrigerador o una estufa que se pone aparte). Si el cuarto no es rectangular, en lugar de \"cuarto\" y \"pared\" pon \"desde\":[x,y] (el punto de la pared donde empieza, en su cara hacia el cuarto) y \"atras\".",
    "- Opciones (en un módulo o en toda la fila): \"alto\" (m; un aéreo 0.7), \"material\" (el tablero del cuerpo), \"tapa\" (el de la tapa o cubierta), \"materiales\":{\"mel\":\"mel-gris-humo\",\"tab\":\"mel-blanca-25\"} (uno por pieza del módulo) y \"parametros\":{\"np\":2,\"nr\":3} (puertas, repisas, cajones…; los milímetros van en mm). Un material vale por su id (lista de abajo) o por su nombre (\"gris humo\", \"blanca\", \"nogal\"). Sin material queda el del diseño y el respaldo es de fibra de 3 mm. Si algo no existe se ignora y sale un aviso.",
    "- Medidas de carpintería, si el plano no da otras: bajos de cocina 0.60 × 0.58 × 0.86 m; aéreos 0.60 × 0.33 × 0.70 (van encima de los bajos: misma pared, mismo \"desde\" y \"fondo\":0.33; salen punteados); despensero y torres 0.58 de fondo y 2.10 de alto; closet 0.55–0.60 de fondo y 2.20–2.40 de alto; cama sencilla 0.9 × 1.9, matrimonial 1.4 × 1.9, queen 1.6 × 2.0; mesa de noche 0.45 × 0.40; escritorio 1.2–1.6 × 0.6; comedor 1.6 × 0.9; mueble de TV 1.6–1.8 × 0.4. Deja 0.9 m libres de paso frente a los muebles y no tapes puertas, ventanas bajas ni el giro de una puerta.",
    "- Muebles en L (los marcados [L]): el lado largo va contra la pared de atrás y \"brazo\" dice hacia qué lado del plano sale el brazo corto (arriba, abajo, izquierda o derecha). Cocina en L: empieza la primera fila por la esquina (con \"hacia\":\"izquierda\" si la esquina está a la derecha) con el esquinero y su \"brazo\" hacia la otra pared; la fila de esa otra pared empieza con \"desde\" igual a lo que mide el esquinero hacia esa pared (0.9 en los bajos y 0.6 en los aéreos). El \"fondo\" de la fila no cambia el de un esquinero: mide lo de la lista.",
    "",
    "MÓDULOS (id ancho×fondo×alto en cm; el ancho es el largo del frente; [L] = en L):",
  ].concat(fcTextoModulos()).concat([
    "",
    "MATERIALES (tableros de la biblioteca; 16 mm si no dice otra cosa; para una tapa gruesa usa uno de 25 mm):",
  ]).concat(fcTextoMateriales()).concat([
    "",
    "SÍMBOLOS: DATOS EXTRA",
    "- Cualquier símbolo: \"altura\" en m del piso a su centro (toma sobre la cubierta 1.1, luz de pared 2.4) y \"giro\" en grados. \"id\": un nombre corto (solo si otro símbolo lo necesita). En un interruptor (sw, sw2, sw3), \"prende\":[\"id de una luz\",…] dice qué luces enciende; si no lo pones, cada luz se enlaza sola con el interruptor más cercano.",
    "- Tablero (tab): \"ancho\",\"alto\",\"fondo\" en m, para que el editor avise si cabe en la pared.",
    "- Motores (mot1, mot3, masa, moli, pica, mezc): \"hp\", \"fases\":1|3, \"voltaje\":115|230 y \"convertidor\":\"variador\"|\"rotativo\"|\"estatico\" (el variador convierte monofásico a trifásico).",
    "",
    "AGUA Y DRENAJE, TERRENO Y ACOMETIDA (solo si el plano los trae o te los pido)",
    "- \"tuberias\": {\"tipo\":\"agua fria|agua caliente|drenaje|pluvial|ventilacion\",\"diametro\":0.75,\"de\":[x,y],\"a\":[x,y]} o, para varios tramos seguidos, \"puntos\":[[x,y],[x,y],…]. El diámetro va en pulgadas (también \"3/4\"): agua fría 1/2, 3/4, 1, 1 1/4, 1 1/2 o 2; caliente 1/2, 3/4 o 1; drenaje 1 1/2, 2, 3, 4 o 6; pluvial 2, 3, 4 o 6; ventilación 1 1/2, 2 o 3.",
    "- Piezas de agua, en \"muebles\" con \"t\" (id ancho×fondo en m): "+fcTextoAgua()+".",
    "- \"terreno\": las esquinas del lote, [[x,y],[x,y],[x,y],…] (de 3 a 60), o {\"nombre\",\"puntos\"}; sale con el largo de cada lado y su área. \"acometida\": metros del transformador al medidor, para calcular el cable y la caída de tensión.",
    "",
    "Si no se lee una medida, estímala y anótalo en \"notas\". Usa solo los ids de las listas de arriba: si falta uno, pon el mueble simple más parecido y anótalo.",
    "",
    "INSTALACIÓN (solo si te lo pido; si solo quiero el boceto, deja \"simbolos\" vacío):",
    "- luz: una al centro de cada cuarto (dos si pasa de 20 m² o es muy largo).",
    "- sw: dentro del cuarto, junto a cada puerta, a unos 0.2 m de la jamba.",
    "- t120: una cada 3 m de pared libre y mínimo 2 por cuarto; en cocina y baños usa gfci junto al fregadero o lavamanos.",
    "- tab: uno solo, cerca de la entrada o del medidor, en una pared interior.",
    "- Los equipos que traiga el plano (aire, ducha, calentador, estufa, bomba) con su tipo.",
    "",
    "EJEMPLO:",
    FACIL_EJEMPLO
  ]).join("\n");
}

/* ---------- la pantalla «Machote con IA» ---------- */
function facilFallo(lista){
  return"El JSON que me diste tiene estos problemas:\n"+lista.map(function(x){return"- "+x}).join("\n")+"\n\nCorrígelo y devuélveme el JSON completo, solo en un bloque de código.";
}
function openFacil(){
  var d=$("dlg");d.textContent="";
  /* cada parte dice lo suyo junto a sus botones */
  var msg=h("p",{class:"msg","data-m":"resp"}),msgA=h("p",{class:"msg","data-m":"plano"}),msgC=h("p",{class:"msg","data-m":"copiar"}),av=h("div",{class:"fcav"}),prev=h("div",{class:"fcav","data-ia":"prev"}),
    vista=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Instrucciones para la IA"});
  vista.hidden=true;
  var ped=h("textarea",{class:"sm",placeholder:"¿Qué quieres que haga? Ej.: pon luces y tomas en la cocina","aria-label":"Qué le pides a la IA"});
  ped.value=IA.pedido;ped.addEventListener("input",function(){IA.pedido=ped.value});
  var inp=h("textarea",{class:"sm",placeholder:"Pega aquí el JSON que te dio la IA","aria-label":"JSON que te dio la IA"});
  function dice(el,t,bad){el.textContent=t;el.className="msg"+(bad?" bad":"")}
  function say(t,bad){dice(msg,t,bad)}
  function sayA(t,bad){dice(msgA,t,bad)}
  function copiar(txt,ok,mostrar,el){
    el=el||msg;
    function fb(){
      var done=false;
      if(mostrar){vista.value=txt;vista.hidden=false;vista.focus();vista.select();try{vista.setSelectionRange(0,txt.length)}catch(_){}}
      try{done=document.execCommand("copy")}catch(_){}
      dice(el,done?ok:"Mantén presionado el texto de abajo y elige Copiar.",!done);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){dice(el,ok)},fb);else fb();
  }
  function pinta(lista,esError){
    av.textContent="";
    if(!lista||!lista.length)return;
    av.appendChild(h("div",{class:"sec",text:esError?"Qué falló":"Avisos del último machote"}));
    var ul=h("ul",{class:"fl"});lista.forEach(function(x){ul.appendChild(h("li",{text:x}))});
    av.appendChild(ul);
    av.appendChild(h("div",{class:"acts l"},[mkBtn("Copiar esto para la IA","",function(){copiar(facilFallo(lista),"Copiado. Pégaselo a la IA para que lo corrija.")})]));
  }

  /* ----- tu plano → la IA ----- */
  var frase="Guardado. Adjúntalo en tu chat con la IA y escribe: «Sigue las instrucciones del archivo».";
  var bBaja=mkBtn("Descargar archivo","on",function(){
    saveFile(cpName("Plano para la IA","json"),iaArchivoTexto(IA.pedido),sayA,frase,"Aquí no se pueden guardar archivos. Usa «Compartir».");
  });
  var bComp=mkBtn("Compartir","",function(){
    var txt=iaArchivoTexto(IA.pedido),f=null,p;
    /* algunos teléfonos no dejan compartir .json: entonces va el mismo contenido como .txt */
    [["json","application/json"],["txt","text/plain"]].forEach(function(q){
      if(f)return;
      try{var x=new File([txt],cpName("Plano para la IA",q[0]),{type:q[1]});if(cpFiles([x]))f=x}catch(_){}
    });
    if(!f){sayA("Este navegador no deja compartir archivos. Usa «Descargar archivo».",true);return}
    try{p=navigator.share({files:[f],title:"Plano para la IA"})}catch(err){p=Promise.reject(err)}
    Promise.resolve(p).then(function(){sayA("Listo. En el chat escribe: «Sigue las instrucciones del archivo».")},function(err){
      if(!err||err.name!=="AbortError")sayA("No se pudo compartir. Usa «Descargar archivo».",true);
    });
  });
  var chips=IA_IDEAS.map(function(q){return mkBtn(q[0],"",function(){ped.value=IA.pedido=q[1];sayA("")})});

  /* ----- lo que devolvió la IA ----- */
  function verCambios(x){
    var r=iaCambios(x);
    prev.textContent="";av.textContent="";say("");
    function lista(t,l,cls){
      if(!l||!l.length)return;
      prev.appendChild(h("p",{class:"fine",text:t}));
      var ul=h("ul",{class:cls||"fl"});l.slice(0,30).forEach(function(n){ul.appendChild(h("li",{text:n}))});
      if(l.length>30)ul.appendChild(h("li",{text:"…y "+(l.length-30)+" más."}));
      prev.appendChild(ul);
    }
    prev.appendChild(h("div",{class:"sec",text:r.st?"Esto va a cambiar en tu plano":"No se aplicó nada"}));
    if(r.st)prev.appendChild(h("ul",{class:"fl n"},r.lineas.map(function(t){return h("li",{},[h("b",{text:t})])})));
    else prev.appendChild(h("p",{class:"msg bad",text:r.err}));
    lista("Notas de la IA:",r.notas,"fl n");
    lista("Avisos (eso no se hizo):",r.avisos);
    var acts=[];
    if(r.st)acts.push(mkBtn("Aplicar cambios","on",function(){
      d.hidden=true;iaAplicar(r);
    }),mkBtn("Cancelar","",function(){prev.textContent="";say("No se cambió nada.")}));
    if(r.avisos&&r.avisos.length)acts.push(mkBtn("Copiar esto para la IA","",function(){copiar(facilFallo(r.avisos),"Copiado. Pégaselo a la IA para que lo corrija.")}));
    prev.appendChild(h("div",{class:"acts l"},acts));
    try{prev.scrollIntoView({block:"nearest"})}catch(_){}
  }
  function abrir(){
    var x=iaLeer(inp.value);
    if(x){verCambios(x);return}
    prev.textContent="";
    var t=inp.value.trim();
    if(t&&t.indexOf("{")<0){say("Ahí no vienen cambios ni un plano: si la IA solo te contestó con texto, no hay nada que abrir.",true);return}
    if(/"tipo"\s*:\s*"plano-para-ia"/.test(t)){say("Ese es el archivo que se le manda a la IA. Aquí va lo que ella te responde.",true);return}
    var r=planDesdeTexto(inp.value);
    if(!r.st){say(r.err,true);pinta(r.errores&&r.errores.length?r.errores:[r.err],true);return}
    FACIL.last={avisos:r.avisos||[]};
    d.hidden=true;
    replacePlan(r.st,"Machote abierto"+(r.resumen?": "+r.resumen:"")+(r.avisos&&r.avisos.length?" · "+r.avisos.length+(r.avisos.length===1?" aviso":" avisos")+" ("+(dockOn()?"Obra civil › Machote IA":"menú ⋯ › Machote con IA")+")":""));
  }
  var bCopy=mkBtn("Copiar instrucciones","",function(){copiar(facilTexto(),"Instrucciones copiadas. Pégalas en tu chat con la IA y manda la foto del plano.",true,msgC)});
  var bAbre=mkBtn("Abrir plano","on",abrir);
  /* el botón dice lo que va a pasar: un machote se abre como plano nuevo; unos cambios primero se muestran */
  function mira(){var c=!!iaLeer(inp.value);bAbre.textContent=c?"Ver cambios":"Abrir plano";if(!c)prev.textContent="";return c}
  inp.addEventListener("input",mira);
  function poner(t){inp.value=t;if(mira()){say("");verCambios(iaLeer(t))}else say("Puesto. Toca «Abrir plano».")}
  var bPega=mkBtn("Pegar","",function(){
    if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(poner,function(){say("Mantén presionado el recuadro y elige Pegar.",true)});
    else say("Mantén presionado el recuadro y elige Pegar.",true);
  });
  var fi=h("input",{type:"file",accept:".json,application/json,text/plain,.txt,.md","aria-label":"Archivo que te dio la IA"});
  fi.hidden=true;
  fi.addEventListener("change",function(){
    var f=fi.files&&fi.files[0];if(!f)return;
    if(f.size>700000){say("Ese archivo es demasiado grande.",true);return}
    var rd=new FileReader();
    rd.onload=function(){poner(String(rd.result||""));fi.value=""};
    rd.onerror=function(){say("No se pudo leer el archivo.",true)};
    rd.readAsText(f);
  });
  var bArch=mkBtn("Abrir archivo","",function(){fi.click()});
  var bEj=mkBtn("Probar con el ejemplo","",function(){inp.value=FACIL_EJEMPLO;mira();say("Ejemplo puesto. Toca «Abrir plano».")});
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Machote con IA"}),
    h("p",{text:"La app no usa IA ni internet: tú le pasas un archivo a la IA que quieras y traes lo que te responda."}),
    h("div",{class:"sec",text:"Tu plano → la IA (cambiarlo o revisarlo)"}),
    ped,
    h("div",{class:"acts l"},chips),
    h("div",{class:"acts l"},[bBaja,bComp]),
    h("p",{class:"fine",text:"Es un solo .json con las instrucciones, tu pedido y el plano. Adjúntalo y escribe: «Sigue las instrucciones del archivo»."}),
    msgA,
    h("div",{class:"sec",text:"Plano nuevo desde una foto · Instrucciones para la IA"}),
    h("p",{class:"fine",text:"Cópialas y pégalas en el chat con la foto o el PDF del plano."}),
    h("div",{class:"acts l"},[bCopy]),
    msgC,vista,
    h("div",{class:"sec",text:"Lo que te devolvió la IA"}),
    inp,
    h("div",{class:"acts l"},[bPega,bArch,bAbre,bEj]),fi,
    h("p",{class:"fine",text:"Los cambios se muestran antes de aplicarlos. Un plano nuevo se abre aparte y el de ahora se guarda. En los dos casos puedes tocar Deshacer."}),
    msg,prev,av,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  if(FACIL.last&&FACIL.last.avisos&&FACIL.last.avisos.length)pinta(FACIL.last.avisos,false);
  d.hidden=false;
}
