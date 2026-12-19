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
  techo:["techo","alto_techo","altura_techo","ceiling"],medidas:["medidas","modo"],grueso:["grueso","grosor","espesor","thickness"]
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
  var m={};
  Object.keys(OB_T).forEach(function(k){m[k]=k;m[fcSin(OB_T[k].n)]=k});
  function add(k,l){l.forEach(function(n){m[fcSin(n)]=k})}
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
  add("mue",["otro","repisa","estante","librera","mueble de tv"]);
  FC_MUE=m;return m;
}
function fcLeer(o,tag,av){
  var R={segs:[],rooms:[],ops:[],syms:[],txts:[],cotas:[],notas:[],objs:[],nombre:"",inter:false,gr:.147},top=FC_TOP,k;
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
    R.syms.push({t:t,x:x,y:y,giro:fcNum(s.giro!=null?s.giro:s.rot)});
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
    var x=fcLen(s&&s.x),y=fcLen(s&&s.y),raw=s&&(s.t!=null?s.t:(s.tipo!=null?s.tipo:s.nombre));
    if(x==null||y==null||raw==null){av.push(tag+"muebles["+i+"]: necesita t (el tipo), x e y (el centro); lo salté.");return}
    var key=fcSin(raw).replace(/[_\-]+/g," ").trim(),t=fcMuebles()[key],nm=s.nombre!=null?String(s.nombre).slice(0,24):"";
    if(!t){t="mue";if(!nm)nm=String(raw).slice(0,24)}
    var d=OB_T[t],w=fcLen(s.ancho!=null?s.ancho:s.w),l=fcLen(s.largo!=null?s.largo:s.l);
    R.objs.push({t:t,x:x,y:y,w:w>0?w:d.w,l:l>0?l:d.h,rot:fcNum(s.giro!=null?s.giro:s.rot)||0,fl:0,ns:0,n:nm});
  });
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
    var puerta=v.k==="d"||v.k==="c"||v.k==="h",n=fcCerca(pieces,pts,v.x,v.y,.4);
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
  function dentro(x,y){return x>=bb[0]-2.5&&x<=bb[2]+2.5&&y>=bb[1]-2.5&&y<=bb[3]+2.5}
  var syms=R.syms.filter(function(s,i){if(dentro(s.x,s.y))return true;av.push(tag+"simbolos: «"+s.t+"» en ("+s.x+", "+s.y+") queda fuera del plano; lo salté.");return false});
  var txts=R.txts.filter(function(s){if(dentro(s.x,s.y))return true;av.push(tag+"textos: «"+s.s+"» queda fuera del plano; lo salté.");return false});
  var objs=R.objs.filter(function(s){if(dentro(s.x,s.y))return true;av.push(tag+"gradas o muebles: «"+(s.n||OB_T[s.t].n)+"» en ("+fcR2(s.x)+", "+fcR2(s.y)+") queda fuera del plano; lo salté.");return false});
  return{pts:pts,pieces:pieces,wins:wins,syms:syms,txts:txts,objs:objs,rooms:R.rooms,cotas:R.cotas,cotasOff:R.cotasOff,bb:bb,nPuertas:nPuertas,
    notas:R.notas,nombre:R.nombre,inter:R.inter,gr:R.gr}
}

/* ---------- papel y escala: el papel más chico donde el plano se ve bien ---------- */
function fcLayout(gs){
  var gx=1e9,gy=1e9,mx=-1e9,my=-1e9;
  gs.forEach(function(g){gx=Math.min(gx,g.bb[0]);gy=Math.min(gy,g.bb[1]);mx=Math.max(mx,g.bb[2]);my=Math.max(my,g.bb[3])});
  var W=Math.max(1,mx-gx),H=Math.max(1,my-gy),ML=130,MR=90,MT=170,MB=300,best=null,i,pp,ppm;
  if(W>150||H>150)return null;
  for(i=0;i<FC_PAPERS.length;i++){
    pp=FC_PAPERS[i];
    ppm=Math.min((pp[0]-ML-MR)/W,(pp[1]-MT-MB)/H);
    if(ppm>=70){best={pw:pp[0],ph:pp[1],ppm:Math.min(110,Math.floor(ppm))};break}
    if(!best||ppm>best.raw)best={pw:pp[0],ph:pp[1],ppm:Math.max(15,Math.floor(ppm)),raw:ppm};
  }
  best.gx=gx;best.gy=gy;best.cx=(gx+mx)/2;best.cy=(gy+my)/2;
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
  g.syms.forEach(function(s){
    var o={id:id("s"),t:s.t,x:X(s.x),y:Y(s.y),on:1,tg:[14,-13,"start"]},rot=s.giro,n,q,A,B,ux,uy,nx,ny,side,off,sx,sy;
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
    c.syms.push(o);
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
    var q={id:id("o"),t:o.t,x:X(o.x),y:Y(o.y),w:r1(o.w*ppm),h:r1(o.l*ppm)};
    if(o.rot)q.rot=o.rot;
    if(o.n)q.n=o.n;
    if(o.ns)q.ns=o.ns;
    if(o.fl)q.fl=1;
    c.objs.push(q);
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
  FC_UK="m";FC_UM=1;FC_UEXP=false;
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
  var ctx={seq:1},fecha=fechaCorta(),multi=gs.length>1,conts=[],sv=S.par;
  S.par=par;   // los textos de las cotas y del subtítulo salen en la unidad del plano nuevo
  try{
    gs.forEach(function(gg){
      conts.push(fcContenido(gg,lay,ctx,multi?gg.nivel:(nombre||"Plano eléctrico"),
        (multi&&nombre?nombre+" · ":"")+"croquis con IA · "+fecha+" · medidas en "+unName()));
    });
  }finally{S.par=sv}
  var c0=conts[0],notas=[];
  gs.forEach(function(gg){gg.notas.forEach(function(x){notas.push(x)})});
  var st={v:1,seq:ctx.seq,ppm:lay.ppm,nodes:c0.nodes,walls:c0.walls,wins:c0.wins,syms:c0.syms,txts:c0.txts,dims:c0.dims,rooms:c0.rooms,objs:c0.objs,extras:[],ticks:{},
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
  var ok=ensureShape(st);
  if(!ok){var m3="No se pudo armar el plano con ese JSON.";return{err:m3,errores:[m3].concat(av)}}
  var nW=0,nV=0,nS=0,nP=0,nR=0,nO=0;
  gs.forEach(function(gg){nW+=gg.pieces.length;nV+=gg.wins.length-gg.nPuertas;nS+=gg.syms.length;nP+=gg.nPuertas;nR+=gg.rooms.length;nO+=gg.objs.length});
  var res=nW+" paredes"+(nV?", "+nV+(nV===1?" ventana":" ventanas"):"")+(nP?", "+nP+(nP===1?" puerta":" puertas"):"")+(nR?", "+nR+(nR===1?" cuarto":" cuartos"):"")+(nO?", "+nO+" gradas o muebles":"")+(nS?", "+nS+" símbolos":"")+(multi?", "+gs.length+" niveles":"");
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
  '  "muebles": [{"t": "cama matrimonial", "x": 5.65, "y": 1.9}],',
  '  "simbolos": [',
  '    {"t": "luz", "x": 2, "y": 1.75}, {"t": "luz", "x": 5.65, "y": 1.75},',
  '    {"t": "sw", "x": 0.9, "y": 3.5}, {"t": "sw", "x": 4.07, "y": 1.9},',
  '    {"t": "t120", "x": 0, "y": 1}, {"t": "t120", "x": 3.95, "y": 1}, {"t": "t120", "x": 7.2, "y": 2.5},',
  '    {"t": "tab", "x": 0, "y": 2.8}',
  '  ],',
  '  "cajetin": {"obra": "Casa de ejemplo", "ubicacion": "Guatemala"},',
  '  "notas": ["Medidas de ejemplo"]',
  '}'
].join("\n");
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
    "- \"muebles\": {\"t\",\"x\",\"y\",\"ancho\",\"largo\",\"giro\",\"nombre\"}, x,y al centro; ancho va en x y largo en y (antes de girar). \"t\": refrigerador, estufa, fregadero, gabinetes, inodoro, lavamanos, ducha, tina, lavadora, secadora, pila, cama matrimonial, cama sencilla, closet, mesa, sofa, escritorio, banca o mueble.",
    "- \"simbolos\": {\"t\",\"x\",\"y\"}. Tipos de \"t\": luz (luminaria de techo), t120 (toma 120 V), t240 (toma 240 V), sw (interruptor sencillo), tab (tablero), sw2 (interruptor doble), sw3 (interruptor de 3 vías), gfci (toma GFCI), tv, dat (datos), apl (luz de pared), ac (aire acondicionado), vent (ventilador de techo), ext (extractor), ducha, cal (calentador de agua), bomba, est (estufa eléctrica), ref (reflector exterior), emerg (luz de emergencia), lin (luminaria lineal), timb (timbre), caja (caja de paso), med (medidor), mot1 (motor monofásico), mot3 (motor trifásico con convertidor), masa (mezcladora de masa), moli (molino de maíz), pica (picadora de zacate), mezc (mezcladora de alimento). Las tomas, los interruptores y el tablero se pegan solos a la pared más cercana.",
    "- \"textos\": {\"x\",\"y\",\"s\"} para notas sueltas. \"notas\": lista de textos con lo que supusiste o no se leía bien (salen en la Lista).",
    "- \"cajetin\" (solo si el plano lo trae): {\"obra\",\"ubicacion\",\"dibujo\",\"fecha\",\"rev\"}; si no se leen, no inventes. \"norte\" (solo si trae flecha): grados hacia donde apunta, desde arriba y en sentido del reloj.",
    "- Varios pisos: \"niveles\": [{\"nombre\":\"Planta baja\",\"techo\",\"cuartos\":[…],\"paredes\":[…],\"puertas\":[…],\"ventanas\":[…],\"escaleras\":[…],\"muebles\":[…],\"simbolos\":[…]}, {\"nombre\":\"Planta alta\",…}] con las mismas coordenadas de la casa.",
    "",
    "Si no se lee una medida, estímala y anótalo en \"notas\".",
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
  ].join("\n");
}

/* ---------- la pantalla «Machote con IA» ---------- */
function facilFallo(lista){
  return"El JSON que me diste tiene estos problemas:\n"+lista.map(function(x){return"- "+x}).join("\n")+"\n\nCorrígelo y devuélveme el JSON completo, solo en un bloque de código.";
}
function openFacil(){
  var d=$("dlg");d.textContent="";
  var msg=h("p",{class:"msg"}),av=h("div",{class:"fcav"}),vista=h("textarea",{readonly:"readonly",class:"sm","aria-label":"Instrucciones para la IA"});
  vista.hidden=true;
  var inp=h("textarea",{class:"sm",placeholder:"Pega aquí el JSON que te dio la IA","aria-label":"JSON que te dio la IA"});
  function say(t,bad){msg.textContent=t;msg.className="msg"+(bad?" bad":"")}
  function copiar(txt,ok,mostrar){
    function fb(){
      var done=false;
      if(mostrar){vista.value=txt;vista.hidden=false;vista.focus();vista.select();try{vista.setSelectionRange(0,txt.length)}catch(_){}}
      try{done=document.execCommand("copy")}catch(_){}
      say(done?ok:"Mantén presionado el texto de abajo y elige Copiar.",!done);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(function(){say(ok)},fb);else fb();
  }
  function pinta(lista,esError){
    av.textContent="";
    if(!lista||!lista.length)return;
    av.appendChild(h("div",{class:"sec",text:esError?"Qué falló":"Avisos del último machote"}));
    var ul=h("ul",{class:"fl"});lista.forEach(function(x){ul.appendChild(h("li",{text:x}))});
    av.appendChild(ul);
    av.appendChild(h("div",{class:"acts l"},[mkBtn("Copiar esto para la IA","",function(){copiar(facilFallo(lista),"Copiado. Pégaselo a la IA para que lo corrija.")})]));
  }
  function abrir(){
    var r=planDesdeTexto(inp.value);
    if(!r.st){say(r.err,true);pinta(r.errores&&r.errores.length?r.errores:[r.err],true);return}
    FACIL.last={avisos:r.avisos||[]};
    d.hidden=true;
    replacePlan(r.st,"Machote abierto"+(r.resumen?": "+r.resumen:"")+(r.avisos&&r.avisos.length?" · "+r.avisos.length+(r.avisos.length===1?" aviso":" avisos")+" ("+(dockOn()?"Obra civil › Machote IA":"menú ⋯ › Machote con IA")+")":""));
  }
  var bCopy=mkBtn("Copiar instrucciones","on",function(){copiar(facilTexto(),"Instrucciones copiadas. Pégalas en tu chat con la IA y manda la foto del plano.",true)});
  var bPega=mkBtn("Pegar","",function(){
    if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(function(t){inp.value=t;say("Pegado. Toca «Abrir plano».")},function(){say("Mantén presionado el recuadro y elige Pegar.",true)});
    else say("Mantén presionado el recuadro y elige Pegar.",true);
  });
  var bEj=mkBtn("Probar con el ejemplo","",function(){inp.value=FACIL_EJEMPLO;say("Ejemplo puesto. Toca «Abrir plano».")});
  var bAbre=mkBtn("Abrir plano","on",abrir);
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Machote con IA"}),
    h("p",{text:"La IA arma el plano en un JSON y aquí lo abres. Todo se hace en tu aparato, sin servidor."}),
    h("div",{class:"sec",text:"1 · Instrucciones para la IA"}),
    h("p",{class:"fine",text:"Cópialas y pégalas en tu chat con la IA, junto con la foto del plano. Traen el formato en metros y un ejemplo."}),
    h("div",{class:"acts l"},[bCopy]),
    vista,
    h("div",{class:"sec",text:"2 · Lo que te devolvió la IA"}),
    inp,
    h("div",{class:"acts l"},[bPega,bEj,bAbre]),
    h("p",{class:"fine",text:"Sirve con o sin el bloque de código. Se abre como plano nuevo; antes se guarda el de ahora y puedes tocar Deshacer."}),
    msg,av,
    h("div",{class:"acts"},[mkBtn("Cerrar","",function(){d.hidden=true})])
  ]));
  if(FACIL.last&&FACIL.last.avisos&&FACIL.last.avisos.length)pinta(FACIL.last.avisos,false);
  d.hidden=false;
}
