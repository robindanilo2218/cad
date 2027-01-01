/* ================= ARCHIVO PARA LA IA =================
   El plano sale en un solo .json con tres cosas: las instrucciones, el pedido y el plano (en metros, cada cosa con su id).
   La IA contesta SOLO los cambios ({"tipo":"cambios-plano","agregar","cambiar","borrar"}) y aquí se ponen sobre el plano,
   con vista previa y «Atrás». La app no usa ninguna IA ni ninguna API: el archivo lo lleva y lo trae la persona. */
var IA={pedido:""};
var IA_TIPO={d:"puerta",c:"corrediza",h:"hueco",v:"ventana",f:"fija",l:"celosia",m:"malla",b:"desayunador"};
var IA_TUBO={af:"agua fria",ac:"agua caliente",ds:"drenaje",dp:"pluvial",vt:"ventilacion"};
var IA_CONV={vfd:"variador",rot:"rotativo",est:"estatico"};
var IA_SYN={agregar:["agregar","añadir","anadir"],cambiar:["cambiar","modificar","mover"],borrar:["borrar","eliminar","quitar"]};
var IA_IDEAS=[["Revísalo","Revisa mi plano y dime qué está mal o qué le falta."],
  ["Luces y tomas","Pon las luces, tomas e interruptores que faltan."],
  ["Amuebla","Amuebla los cuartos con medidas reales y deja espacio para pasar."]];

function iaN(v){return Math.round(v*100)/100}
function iaLado(x,y){return Math.abs(x)>=Math.abs(y)?(x>0?"derecha":"izquierda"):(y>0?"abajo":"arriba")}

/* ---------- del plano al archivo ---------- */
function iaHoja(v,refs){
  var ppm=S.ppm,salas=[],h={hoja:v.i+1,nombre:v.n};
  function m(u){return iaN(u/ppm)}
  function sala(x,y){for(var i=0;i<salas.length;i++)if(rmIn(salas[i].p,x,y))return salas[i].n;return undefined}
  var cuartos=rmInfos().map(function(f){
    var r=f.r,q={id:r.id,nombre:r.n||""},b;
    if(f.ok){
      b=rmBB(f.poly);q.x=m(b.x0);q.y=m(b.y0);q.ancho=m(b.x1-b.x0);q.largo=m(b.y1-b.y0);q.area_m2=iaN(f.area);
      if(f.poly.length!==4)q.contorno=f.poly.map(function(p){return[m(p[0]),m(p[1])]});
      if(r.n)salas.push({n:r.n,p:f.poly,a:f.area});
    }else{q.x=m(r.x);q.y=m(r.y);q.sin_paredes=true}
    if(r.ht>0)q.techo=r.ht;
    return q;
  });
  salas.sort(function(a,b){return a.a-b.a});   // si un cuarto está dentro de otro, manda el más chico
  var paredes=[],puertas=[],ventanas=[];
  S.walls.forEach(function(w){var g=wallGeom(w);if(g)paredes.push({id:w.id,de:[m(g.A.x),m(g.A.y)],a:[m(g.B.x),m(g.B.y)]})});
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    var k=winKind(v),q={id:v.id,pared:v.w,x:m((s.x1+s.x2)/2),y:m((s.y1+s.y2)/2),ancho:m(s.len),tipo:IA_TIPO[k]};
    if(v.al!=null)q.alto=v.al;
    if(v.an!=null)q.antepecho=v.an;
    if(k==="d"){var sd=v.sd===-1?-1:1,e=v.hg===1?1:-1;q.abre=iaLado(s.nx*sd,s.ny*sd);q.bisagra=iaLado(s.ux*e,s.uy*e)}
    (k==="v"||k==="f"?ventanas:puertas).push(q);
  });
  var simbolos=S.syms.map(function(s){
    var q={id:s.id,t:s.t,x:m(s.x),y:m(s.y)},c=sala(s.x,s.y);
    if(!fcTipo(s.t))q.nombre=(UD[s.t]&&UD[s.t].n)||s.t;
    if(refs[s.id])q.etiqueta=refs[s.id];
    if(c)q.cuarto=c;
    if(typeof s.ah==="number")q.altura=s.ah;
    if(s.rot)q.giro=s.rot;
    if(s.on===0)q.no_cuenta=true;
    if(s.mh)q.hp=s.mh;if(s.mf)q.fases=s.mf;if(s.mv)q.voltaje=s.mv;if(s.mc)q.convertidor=IA_CONV[s.mc]||s.mc;
    if(s.tw)q.ancho=s.tw;if(s.th)q.alto=s.th;if(s.td)q.fondo=s.td;
    if(S.links&&S.links[s.id])q.prende=S.links[s.id].slice();
    return q;
  });
  var muebles=(S.objs||[]).map(function(o){
    var q={id:o.id},c=sala(o.x,o.y),mid=o.t.indexOf("m-")===0&&fcTpl(o.t.slice(2))?o.t.slice(2):null;
    if(o.t==="gra")q.t="escalera";
    else if(mid)q.modulo=mid;
    else if(OB_T[o.t])q.t=OB_T[o.t].n.toLowerCase();
    else{q.t=o.t;if(UD[o.t]&&UD[o.t].n)q.que_es=UD[o.t].n}
    if(o.n)q.nombre=o.n;
    q.x=m(o.x);q.y=m(o.y);q.ancho=m(o.w);q.largo=m(o.h);
    if(o.rot)q.giro=o.rot;
    if(o.fl)q.espejo=true;
    if(o.ht)q.alto=o.ht;
    if(c)q.cuarto=c;
    return q;
  });
  var tubos=(S.pipes||[]).map(function(p){return{id:p.id,tipo:IA_TUBO[p.k]||p.k,diametro:p.d,de:[m(p.x1),m(p.y1)],a:[m(p.x2),m(p.y2)]}});
  var textos=S.txts.map(function(t){return{id:t.id,x:m(t.x),y:m(t.y),s:t.s}});
  h.ancho_hoja=m(S.pw>0?S.pw:850);h.alto_hoja=m(S.ph>0?S.ph:1100);
  [["cuartos",cuartos],["paredes",paredes],["puertas",puertas],["ventanas",ventanas],["simbolos",simbolos],["muebles",muebles],["tuberias",tubos],["textos",textos]]
    .forEach(function(q){if(q[1].length)h[q[0]]=q[1]});
  if(S.terr&&S.terr.length)h.terreno=S.terr.map(function(t){return{id:t.id,nombre:t.n,puntos:t.pts.map(function(p){return[m(p[0]),m(p[1])]})}});
  return h;
}
function iaPlanoFacil(){
  var prev=S,refs=computeRefs(),hojas=[],par=prev.par||{},o={};
  try{
    hojaViews(prev).forEach(function(v){
      if(hojaEsDet(v.i,prev))return;          // una hoja de detalle repite lo de su nivel: no va en el archivo
      S=viewHoja(v.i,prev);
      try{var h=iaHoja(v,refs);if(v.act)h.activa=true;hojas.push(h)}finally{S=prev}
    });
  }finally{S=prev}
  if(prev.cj&&prev.cj.ob)o.obra=prev.cj.ob;
  o.unidad="m";
  if(par.gw>0)o.grueso_pared=iaN(par.gw/100);
  o.techo=par.ht>0?par.ht:2.6;
  if(par.ad>0)o.acometida_m=par.ad;
  o.hojas=hojas;
  return o;
}

/* lo que la IA necesita saber: cómo contestar y cómo se escribe cada cosa (las listas salen de las mismas del machote) */
function iaGuia(){
  var L=facilTexto().split("\n"),i0=-1,i1=-1,i2=-1,i3=-1;
  L.forEach(function(l,i){
    if(i0<0&&l.indexOf('- "cuartos"')===0)i0=i;
    if(i1<0&&l.indexOf('- "cajetin"')===0)i1=i;
    if(i2<0&&l.indexOf("MUEBLES CON DESPIECE")===0)i2=i;
    if(i3<0&&l==="EJEMPLO:")i3=i;
  });
  return[
    "Eres ayudante de un electricista. Este archivo sale del «Editor de plano eléctrico» y trae tres cosas: estas instrucciones, «pedido» (lo que la persona quiere) y «plano» (su plano de ahora).",
    "",
    "CÓMO CONTESTAR",
    "- En español y con palabras sencillas.",
    "- Si «pedido» está vacío y en el chat tampoco dice qué quiere, pregúntaselo.",
    "- Si pide revisar o tiene una duda, contesta con texto. Si ves algo que conviene cambiar, ofrécelo.",
    "- Si pide cambios: explica en dos o tres líneas y entrega los cambios en UN solo bloque de código JSON (o en un archivo .json). NO devuelvas el plano entero: solo los cambios.",
    "",
    "FORMATO DE LOS CAMBIOS (pon solo las partes que uses)",
    '{"tipo":"cambios-plano",',
    ' "hoja":1,',
    ' "agregar":{"simbolos":[],"muebles":[],"paredes":[],"puertas":[],"ventanas":[],"cuartos":[],"escaleras":[],"tuberias":[],"textos":[]},',
    ' "cambiar":[{"id":"s12","x":1.2,"y":0.4}],',
    ' "borrar":["o3"],',
    ' "notas":["lo que supusiste"]}',
    "- Medidas en metros desde la esquina de arriba a la izquierda de la hoja; x crece hacia la derecha e y hacia abajo. «hoja» es el número de la hoja a la que va lo nuevo (sin él, la activa).",
    "- En «plano»: las «paredes» van por su línea central; los «cuartos» traen su espacio libre por dentro (x, y, ancho, largo, area_m2) y cada cosa dice en qué «cuarto» está.",
    "- «cambiar»: el «id» tal cual está en el plano y solo lo que cambia. Símbolos: x, y, t, altura, giro, prende. Muebles: x, y (el centro), ancho, largo, giro o atras, alto, nombre. Paredes: de:[x,y], a:[x,y]. Puertas y ventanas: x, y (centro, sobre la pared), ancho, tipo, abre, bisagra, alto, antepecho. Cuartos: nombre, techo. Textos: x, y, s. Tuberías: de, a, tipo, diametro.",
    "- «borrar»: la lista de id. Borrar una pared borra también sus puertas y ventanas. Para cambiar un mueble por otro módulo: bórralo y agrega el nuevo.",
    "- «agregar»: lo nuevo no lleva id, salvo una luz nueva que un interruptor (nuevo o del plano) deba prender: ponle \"id\":\"n1\" y úsalo en «prende». No repitas lo que ya está. Un símbolo de pared va sobre su pared, del lado del cuarto.",
    "",
    "CÓMO SE ESCRIBE LO QUE SE AGREGA"
  ].concat(i0>=0&&i1>i0?L.slice(i0,i1):[],[""],i2>=0&&i3>i2?L.slice(i2,i3):[]);
}
/* JSON legible y corto: lo que cabe en una línea se queda en una línea */
function iaJSON(v,sp){
  sp=sp||"";
  var s=JSON.stringify(v);
  if(!v||typeof v!=="object"||s.length<=150)return s;
  var sp2=sp+" ",arr=Array.isArray(v),
    l=arr?v.map(function(x){return iaJSON(x,sp2)}):Object.keys(v).filter(function(k){return v[k]!==undefined}).map(function(k){return JSON.stringify(k)+":"+iaJSON(v[k],sp2)});
  return(arr?"[":"{")+"\n"+sp2+l.join(",\n"+sp2)+"\n"+sp+(arr?"]":"}");
}
function iaArchivoTexto(pedido){
  return iaJSON({tipo:"plano-para-ia",instrucciones:iaGuia(),pedido:String(pedido||"").trim(),plano:iaPlanoFacil()});
}

/* ---------- de la respuesta de la IA al plano ---------- */
function iaK(x,k){var l=IA_SYN[k],i;for(i=0;i<l.length;i++)if(x[l[i]]!==undefined)return x[l[i]];return undefined}
function iaEsCambios(x){
  return!!x&&typeof x==="object"&&!Array.isArray(x)&&(/cambios/i.test(String(x.tipo||""))||iaK(x,"agregar")!==undefined||iaK(x,"cambiar")!==undefined||iaK(x,"borrar")!==undefined);
}
/* el texto pegado o el archivo: ¿son cambios? devuelve el objeto, o null */
function iaLeer(txt){
  if(!txt||txt.indexOf("{")<0)return null;
  var r=fcParse(txt);
  return r.v&&iaEsCambios(r.v)?r.v:null;
}
/* trabaja con la hoja j de st como activa (sin mover la vista) y la deja como estaba */
function iaEnHoja(st,j,fn){
  var cur=st.cur||0,prev=S;
  if(st.hojas&&j!==cur)swapTo(st,j);
  S=st;
  try{fn()}finally{S=prev;if(st.hojas&&j!==cur)swapTo(st,cur)}
}
function iaU(m){return r1(m*S.ppm)}
/* ¿cae en la hoja o cerca? una medida en centímetros o en píxeles se va muy lejos */
function iaDentro(x,y){return x>-3&&y>-3&&x<(S.pw>0?S.pw:850)/S.ppm+3&&y<(S.ph>0?S.ph:1100)/S.ppm+3}
/* la IA suele repetir lo que no cambia: si es la misma medida del archivo (con su redondeo a 1 cm), no se toca */
function iaMismo(m,u){return Math.abs(m-u/S.ppm)<.006}
/* un punto que viene en x,y (metros): lo que no traiga se queda como estaba; null si no se mueve */
function iaPunto(c,ux,uy){
  var x=c.x!=null?fcLen(c.x):null,y=c.y!=null?fcLen(c.y):null;
  if((x==null||iaMismo(x,ux))&&(y==null||iaMismo(y,uy)))return null;
  return[x!=null?x:ux/S.ppm,y!=null?y:uy/S.ppm];
}
/* la pared más cercana a (x,y) en unidades del plano, a menos de max metros */
function iaPared(x,y,max){
  var best=null,bd=max*S.ppm;
  S.walls.forEach(function(w){var g=wallGeom(w);if(!g)return;var q=distSeg(x,y,g.A.x,g.A.y,g.B.x,g.B.y);if(q.d<bd){bd=q.d;best={w:w,g:g,t:q.t}}});
  return best;
}
/* el centro de las paredes de la hoja: para saber qué lado es «adentro» */
function iaCentro(){
  var k,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(k in S.nodes){var n=S.nodes[k];x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y)}
  return x1<x0?[0,0]:[(x0+x1)/2,(y0+y1)/2];
}
/* pone un símbolo en (xm,ym): el que va en la pared se pega a su cara, del lado donde quedó el punto (como en el machote) */
function iaPegar(o,xm,ym){
  var x=iaU(xm),y=iaU(ym),n=FC_WALL[o.t]?iaPared(x,y,.45):null;
  o.x=x;o.y=y;
  if(!n)return;
  var g=n.g,q=(x-g.A.x)*g.nx+(y-g.A.y)*g.ny,c=iaCentro(),side,off=WH+FC_WALL[o.t],qx,qy;
  side=Math.abs(q)<.5?(((c[0]-g.A.x)*g.nx+(c[1]-g.A.y)*g.ny)>=0?1:-1):(q>0?1:-1);
  o.x=r1(g.A.x+g.ux*n.t*g.L+g.nx*side*off);o.y=r1(g.A.y+g.uy*n.t*g.L+g.ny*side*off);
  qx=g.nx*side;qy=g.ny*side;
  o.tg=Math.abs(qx)>=Math.abs(qy)?(qx>0?[14,-12,"start"]:[-14,-12,"end"]):(qy>0?[14,13,"start"]:[14,-12,"start"]);
  if(o.t==="tab"){if(Math.abs(g.ux)<Math.abs(g.uy))o.rot=90;else delete o.rot}
}
function iaRot(g){g=Math.round(((g%360)+360)%360);return g>180?g-360:g}
/* de qué lado abre una puerta y dónde lleva la bisagra */
function iaPuerta(v,g,abre,bis,room,hacia,av,tag,nueva){
  var cx=g.A.x+g.ux*(v.off+v.len/2),cy=g.A.y+g.uy*(v.off+v.len/2),dv=fcDir(abre),ab=fcSin(abre),afuera=ab==="afuera"||ab==="exterior"||ab==="hacia afuera",tg=null,dot,bs=fcSin(bis),minEnd;
  if(!dv&&hacia!=null){var hn=fcSin(hacia);rmInfos().forEach(function(f){if(!tg&&fcSin(f.r.n)===hn)tg=[f.r.x,f.r.y]})}
  if(!dv&&!tg&&room)tg=[iaU(room.x+room.w/2),iaU(room.y+room.l/2)];
  if(!dv&&!tg&&(nueva||abre!=null))tg=iaCentro();
  if(dv||tg){
    dot=dv?dv[0]*g.nx+dv[1]*g.ny:(tg[0]-cx)*g.nx+(tg[1]-cy)*g.ny;
    if(afuera&&!dv)dot=-dot;
    if(dv&&Math.abs(dot)<.5)av.push(tag+".abre: «"+abre+"» va a lo largo de la pared; la dejé como estaba.");
    else{if(dot<0)v.sd=-1;else delete v.sd}
  }
  if(!bs)return;
  minEnd=(Math.abs(g.ux)>=Math.abs(g.uy)?g.ux:g.uy)>=0?0:1;
  if(bs==="izquierda"||bs==="arriba"||bs==="inicio"){if(minEnd)v.hg=1;else delete v.hg}
  else if(bs==="derecha"||bs==="abajo"||bs==="fin"){if(minEnd)delete v.hg;else v.hg=1}
}
function iaCuenta(c,k){c[k]=(c[k]||0)+1}

/* ---- cambiar una cosa que ya está ---- */
function iaCambiar(k,o,c,tag,av,fijo){
  var v,p,t,i;
  if(k==="syms"){
    if(c.t!=null){t=SYMNAME[c.t]||UD[c.t]?c.t:fcTipo(c.t);if(!t)av.push(tag+".t: «"+c.t+"» no existe; dejé el tipo que tenía.");else{o.t=t;if(t==="luz")o.r=o.r||13;else delete o.r;motClean(o)}}
    p=iaPunto(c,o.x,o.y);
    if(p){if(iaDentro(p[0],p[1]))iaPegar(o,p[0],p[1]);else av.push(tag+": ("+p[0]+", "+p[1]+") queda fuera de la hoja; no lo moví.")}
    if(c.giro!=null&&fcNum(c.giro)!=null){v=iaRot(fcNum(c.giro));if(v)o.rot=v;else delete o.rot}
    if(c.altura===null||c.altura==="")delete o.ah;
    v=fcSimExtra({t:o.t},c,tag,av);
    ["ah","mh","mf","mv","mc","tw","th","td"].forEach(function(q){if(v[q]!=null)o[q]=v[q]});
    if(v.prende){
      if(!/^sw/.test(o.t))av.push(tag+".prende: solo vale en un interruptor; lo ignoré.");
      else fijo.pend.push({sw:o.id,l:v.prende,tag:tag});   // puede nombrar una luz que todavía no está puesta: se resuelve al final
    }
    return;
  }
  if(k==="objs"){
    if(c.modulo!=null&&o.t!=="m-"+fcModId(c.modulo))av.push(tag+": para cambiar de módulo hay que borrarlo y agregar el nuevo; dejé el que estaba.");
    if(c.t!=null&&OB_T[o.t]&&o.t!=="gra"){t=fcMuebles()[fcSin(c.t).replace(/[_\-]+/g," ").trim()];if(t&&OB_T[t])o.t=t;else av.push(tag+".t: «"+c.t+"» no existe; dejé el que tenía.")}
    v=fcLen(c.ancho!=null?c.ancho:c.w);if(v>0&&v<=30&&!iaMismo(v,o.w))o.w=r1(Math.max(2.2,iaU(v)));
    v=fcLen(c.largo!=null?c.largo:(c.fondo!=null?c.fondo:c.h));if(v>0&&v<=30&&!iaMismo(v,o.h))o.h=r1(Math.max(2.2,iaU(v)));
    p=iaPunto(c,o.x,o.y);
    if(p){if(iaDentro(p[0],p[1])){o.x=iaU(p[0]);o.y=iaU(p[1])}else av.push(tag+": ("+p[0]+", "+p[1]+") queda fuera de la hoja; no lo moví.")}
    v=c.atras!=null?fcDir(c.atras):null;
    if(v)o.rot=fcRot(v);else if(c.giro!=null&&fcNum(c.giro)!=null)o.rot=iaRot(fcNum(c.giro));
    if(!o.rot)delete o.rot;
    if(c.nombre!=null)o.n=String(c.nombre).slice(0,24);
    v=fcLen(c.alto);if(v!=null&&v>=.005&&v<=6)o.ht=Math.round(v*1000)/1000;
    if(c.espejo!=null){if(c.espejo===true||c.espejo===1)o.fl=1;else delete o.fl}
    return;
  }
  if(k==="walls"){
    var A=S.nodes[o.a],B=S.nodes[o.b],de=fcPt(c.de||c.desde),a=fcPt(c.a||c.hasta),mv=[];
    if(!de&&c.x1!=null&&c.y1!=null)de=fcPt([c.x1,c.y1]);
    if(!a&&c.x2!=null&&c.y2!=null)a=fcPt([c.x2,c.y2]);
    if(!de&&!a){av.push(tag+": una pared se cambia con de:[x,y] y/o a:[x,y].");return}
    if((de&&!iaDentro(de[0],de[1]))||(a&&!iaDentro(a[0],a[1]))){av.push(tag+": queda fuera de la hoja; no la moví.");return}
    if(de&&A&&!(iaMismo(de[0],A.x)&&iaMismo(de[1],A.y)))mv.push([o.a,iaU(de[0]),iaU(de[1])]);
    if(a&&B&&!(iaMismo(a[0],B.x)&&iaMismo(a[1],B.y)))mv.push([o.b,iaU(a[0]),iaU(a[1])]);
    moveNodes(mv);
    return;
  }
  if(k==="wins"){
    var w=wallOf(o.w),g=w&&wallGeom(w);if(!g)return;
    var len=o.len,cen=o.off+o.len/2,eraTipo=winKind(o);
    if(c.tipo!=null){t=fcTipoAb(c.tipo,null);if(t){if(t==="v")delete o.k;else o.k=t}else av.push(tag+".tipo: «"+c.tipo+"» no se entendió.")}
    v=fcLen(c.ancho);if(v>0&&v<=12&&!iaMismo(v,o.len))len=iaU(v);
    p=iaPunto(c,g.A.x+g.ux*cen,g.A.y+g.uy*cen);
    if(p){
      var n=iaPared(iaU(p[0]),iaU(p[1]),.4);
      if(!n)av.push(tag+": no hay pared a menos de 0.4 m de ("+p[0]+", "+p[1]+"); no la moví.");
      else{o.w=n.w.id;g=n.g;cen=n.t*g.L}
    }
    if(p||len!==o.len){o.len=r1(clamp(len,6,g.L));o.off=r1(clamp(cen-o.len/2,0,Math.max(0,g.L-o.len)))}
    v=fcLen(c.alto);if(v!=null)o.al=v;
    v=fcLen(c.antepecho);if(v!=null)o.an=v;
    if(winKind(o)==="d"){var nueva=eraTipo!=="d";if(nueva||c.abre!=null||c.hacia!=null||c.bisagra!=null)iaPuerta(o,g,c.abre,c.bisagra,null,c.hacia,av,tag,nueva)}
    else{delete o.sd;delete o.hg}
    winClean(o);
    return;
  }
  if(k==="rooms"){
    /* x,y no se tocan: en el archivo son la esquina del espacio libre, no el sitio del nombre */
    if(c.nombre!=null)o.n=String(c.nombre).slice(0,30);
    v=fcLen(c.techo);if(v>=1&&v<=12)o.ht=Math.round(v*1000)/1000;
    return;
  }
  if(k==="txts"){
    p=iaPunto(c,o.x,o.y);if(p&&iaDentro(p[0],p[1])){o.x=iaU(p[0]);o.y=iaU(p[1])}
    v=c.s!=null?c.s:c.texto;if(v!=null&&String(v).trim())o.s=String(v).slice(0,60);
    return;
  }
  if(k==="pipes"){
    var d1=fcPt(c.de),d2=fcPt(c.a);
    if(d1&&iaDentro(d1[0],d1[1])&&!(iaMismo(d1[0],o.x1)&&iaMismo(d1[1],o.y1))){o.x1=iaU(d1[0]);o.y1=iaU(d1[1])}
    if(d2&&iaDentro(d2[0],d2[1])&&!(iaMismo(d2[0],o.x2)&&iaMismo(d2[1],o.y2))){o.x2=iaU(d2[0]);o.y2=iaU(d2[1])}
    if(c.tipo!=null){t=fcPipeK(c.tipo);if(t)o.k=t}
    if(c.diametro!=null){i=fcPulg(c.diametro);if(i>0&&i<=12)o.d=i}
    return;
  }
  av.push(tag+": eso no se puede cambiar desde el archivo.");
}

/* ---- agregar lo nuevo en la hoja activa ---- */
function iaParedes(segs,cnt,items){
  var ends=segs.map(function(s){return[nodeAt(iaU(s[0]),iaU(s[1])),nodeAt(iaU(s[2]),iaU(s[3]))]});
  ends.forEach(function(e){
    var A=S.nodes[e[0]],B=S.nodes[e[1]],on=[],k,i,cad;
    if(!A||!B||e[0]===e[1])return;
    for(k in S.nodes){
      if(k===e[0]||k===e[1])continue;
      var q=distSeg(S.nodes[k].x,S.nodes[k].y,A.x,A.y,B.x,B.y);
      if(q.d<6&&q.t>0&&q.t<1)on.push([q.t,k]);
    }
    on.sort(function(a,b){return a[0]-b[0]});
    cad=[e[0]].concat(on.map(function(q){return q[1]}),[e[1]]);
    for(i=0;i<cad.length-1;i++){
      var a=cad[i],b=cad[i+1];
      if(a===b||S.walls.some(function(w){return(w.a===a&&w.b===b)||(w.a===b&&w.b===a)}))continue;
      var w={id:newId("w"),a:a,b:b};S.walls.push(w);iaCuenta(cnt,"walls");items.push({kind:"wall",id:w.id});
    }
  });
}
function iaAgregar(a,x,av,cnt,items,fijo){
  FC_UK="m";FC_UM=1;FC_UEXP=false;FC_DEFS={};
  fcUnidadDe(a.unidad!=null?a.unidad:x.unidad,av);
  FC_TOP={medidas:a.medidas!=null?a.medidas:x.medidas,grueso:a.grueso!=null?a.grueso:(S.par&&S.par.gw>0?S.par.gw/100/FC_UM:undefined),techo:a.techo};
  var viejos=[];
  rmInfos().forEach(function(f){
    if(!f.ok||!f.r.n)return;var b=rmBB(f.poly);
    viejos.push({n:f.r.n,x:b.x0/S.ppm,y:b.y0/S.ppm,w:(b.x1-b.x0)/S.ppm,l:(b.y1-b.y0)/S.ppm,seed:false});
  });
  var R=fcLeer(a,"agregar.",av,viejos);
  if(R.err){av.push(R.err);return}
  function dentro(q,que){if(iaDentro(q.x,q.y))return true;av.push("agregar."+que+": ("+fcR2(q.x)+", "+fcR2(q.y)+") queda fuera de la hoja; no lo puse.");return false}
  iaParedes(R.segs.filter(function(s){
    if(iaDentro(s[0],s[1])&&iaDentro(s[2],s[3]))return true;
    av.push("agregar.paredes: una pared en ("+fcR2(s[0])+", "+fcR2(s[1])+") queda fuera de la hoja; no la puse.");return false}),cnt,items);
  /* puertas y ventanas, sobre la pared que les queda */
  R.ops.forEach(function(q){
    var n=iaPared(iaU(q.x),iaU(q.y),.4);
    if(!n){av.push("agregar."+String(q.src).replace(/^agregar\./,"")+": no hay ninguna pared a menos de 0.4 m de ("+fcR2(q.x)+", "+fcR2(q.y)+"); la salté.");return}
    var g=n.g,len=r1(clamp(iaU(q.w),6,g.L)),v={id:newId("v"),w:n.w.id,off:r1(clamp(n.t*g.L-len/2,0,Math.max(0,g.L-len))),len:len};
    if(q.k!=="v")v.k=q.k;
    if(q.al!=null)v.al=q.al;
    if(q.an!=null)v.an=q.an;
    if(q.k==="d")iaPuerta(v,g,q.abre,q.bis,q.room,q.hacia,av,String(q.src),true);
    winClean(v);S.wins.push(v);iaCuenta(cnt,"wins");items.push({kind:"win",id:v.id});
  });
  /* cuartos nuevos */
  R.rooms.slice(viejos.length).forEach(function(r){
    var q={id:newId("r"),n:r.n||"",x:iaU(r.seed?r.x:r.x+r.w/2),y:iaU(r.seed?r.y:r.y+r.l/2-Math.min(.6,r.l*.22))},def=(S.par&&S.par.ht>0)?S.par.ht:2.6;
    if(r.ht&&Math.abs(r.ht-def)>.0005)q.ht=Math.round(r.ht*1000)/1000;
    if(r.ex)q.ex=1;
    if(r.lb)q.ld=[r1(iaU(r.lb[0])-q.x),r1(iaU(r.lb[1])-q.y)];
    S.rooms=S.rooms||[];S.rooms.push(q);iaCuenta(cnt,"rooms");
  });
  /* símbolos */
  var llaves={},pend=[];
  R.syms.forEach(function(s){
    if(!dentro(s,"simbolos"))return;
    var o={id:newId("s"),t:s.t,x:0,y:0,on:1,tg:symTg0(s.t)};
    if(s.t==="luz")o.r=13;
    if(s.giro!=null&&isFinite(s.giro)&&iaRot(s.giro))o.rot=iaRot(s.giro);
    iaPegar(o,s.x,s.y);
    fcSimOut(o,s);
    S.syms.push(o);iaCuenta(cnt,"syms");items.push({kind:"sym",id:o.id});
    if(s.key)llaves[s.key]=fijo.llaves[s.key]=o.id;
    if(s.prende&&s.prende.length)pend.push([o,s]);
  });
  pend.forEach(function(p){
    if(!/^sw/.test(p[0].t)){av.push("simbolos: «prende» solo vale en un interruptor; lo ignoré en «"+p[0].t+"».");return}
    var l=p[1].prende.map(function(k){
      var id=llaves[k]||(S.syms.some(function(s){return s.id===k})?k:null);
      if(!id)av.push("simbolos: un interruptor prende «"+k+"», pero no hay un símbolo con ese id; lo ignoré.");
      return id;
    }).filter(function(id){return id&&id!==p[0].id});
    if(l.length)fijo.links[p[0].id]=l;
  });
  /* gradas y muebles */
  R.objs.forEach(function(q){
    if(!dentro(q,"muebles"))return;
    var o={id:newId("o"),t:q.t,x:iaU(q.x),y:iaU(q.y),w:r1(clamp(iaU(q.w),2.2,4000)),h:r1(clamp(iaU(q.l),2.2,4000))};
    if(q.rot)o.rot=q.rot;if(q.n)o.n=q.n;if(q.ns)o.ns=q.ns;if(q.fl)o.fl=1;if(q.ht)o.ht=q.ht;if(q.mm)o.mm=q.mm;if(q.pv)o.pv=q.pv;
    S.objs=S.objs||[];S.objs.push(o);iaCuenta(cnt,"objs");items.push({kind:"obj",id:o.id});
  });
  R.pipes.forEach(function(p){
    if(!iaDentro(p.x1,p.y1)||!iaDentro(p.x2,p.y2)){av.push("agregar.tuberias: un tubo queda fuera de la hoja; no lo puse.");return}
    var o={id:newId("p"),k:p.k,d:p.d,x1:iaU(p.x1),y1:iaU(p.y1),x2:iaU(p.x2),y2:iaU(p.y2)};
    S.pipes=S.pipes||[];S.pipes.push(o);iaCuenta(cnt,"pipes");items.push({kind:"pipe",id:o.id});
  });
  (R.terr||[]).forEach(function(t){
    S.terr=S.terr||[];S.terr.push({id:newId("e"),n:t.n,pts:t.pts.map(function(q){return[iaU(q[0]),iaU(q[1])]})});iaCuenta(cnt,"terr");
  });
  R.txts.forEach(function(t){
    if(!dentro(t,"textos"))return;
    var o={id:newId("t"),x:iaU(t.x),y:iaU(t.y),s:t.s,sz:t.sz,an:"start",col:"ink",hand:0,rot:0,ch:0,ul:0,jit:.7};
    S.txts.push(o);iaCuenta(cnt,"txts");items.push({kind:"txt",id:o.id});
  });
  var ad=fcAcometida(a,av);
  if(ad!=null&&Math.abs(ad-((S.par&&S.par.ad)||0))>.006){S.par=S.par||{};S.par.ad=Math.round(ad*100)/100;iaCuenta(cnt,"acom")}
  if(Object.keys(FC_DEFS).length){S.defs=S.defs||{};for(var d in FC_DEFS)if(!S.defs[d])S.defs[d]=FC_DEFS[d]}
  fijo.notas=fijo.notas.concat(R.notas);
}

/* los enlaces interruptor → luces: los que ya había más los nuevos (una luz queda con un solo interruptor), sin lo borrado */
function iaEnlaces(st,nuevos){
  var l=st.links?JSON.parse(JSON.stringify(st.links)):{},vivos={};
  hojaViews(st).forEach(function(v){v.syms.forEach(function(s){vivos[s.id]=1})});
  Object.keys(nuevos).forEach(function(k){
    Object.keys(l).forEach(function(o){l[o]=l[o].filter(function(id){return nuevos[k].indexOf(id)<0})});
    l[k]=nuevos[k].slice();
  });
  Object.keys(l).forEach(function(k){
    var q=l[k].filter(function(id){return vivos[id]});
    if(!q.length||(k!=="-"&&!vivos[k]))delete l[k];else l[k]=q;
  });
  if(Object.keys(l).length)st.links=l;else delete st.links;
}

var IA_NOM={walls:["pared","paredes"],wins:["puerta o ventana","puertas y ventanas"],syms:["símbolo","símbolos"],objs:["mueble","muebles"],rooms:["cuarto","cuartos"],
  txts:["texto","textos"],pipes:["tubo","tubos"],terr:["terreno","terrenos"],dims:["medida","medidas"],acom:["distancia de acometida","distancias de acometida"]};
function iaResumen(c){
  return Object.keys(c).map(function(k){var n=IA_NOM[k]||["cosa","cosas"];return c[k]+" "+n[c[k]===1?0:1]}).join(", ");
}
/* arma el plano con los cambios puestos, sin tocar el de ahora.
   {st, lineas (lo que se hará), avisos, notas, items (lo nuevo y lo cambiado de la hoja activa)} o {err} */
function iaCambios(x){
  var st=JSON.parse(JSON.stringify(S)),av=[],add={},chg={},del={},items=[],donde={},tocados={},act=st.cur||0,fijo={links:{},pend:[],llaves:{},notas:[]},nHojas=st.hojas?st.hojas.length:1;
  var KEYS=["walls","wins","syms","txts","dims","rooms","objs","pipes","terr"];
  hojaViews(st).forEach(function(v){KEYS.forEach(function(k){(v[k]||[]).forEach(function(o){donde[o.id]={j:v.i,k:k}})})});
  if(st.hojas&&st.hojas[act]&&st.hojas[act].det)st.hojas.forEach(function(x,k){if(x.id===st.hojas[act].det.h)act=k});   // desde un detalle, lo que no diga hoja va a su nivel
  function idDe(q){return String(q&&q.id!=null?q.id:(typeof q==="string"?q:""))}
  function lista(v){return v==null?[]:(Array.isArray(v)?v:[v])}
  function hojaDe(h){
    var i,n;
    if(h==null)return act;
    n=fcNum(h);
    if(n!=null&&n>=1&&n<=nHojas&&Math.round(n)===n)return n-1;
    if(st.hojas)for(i=0;i<nHojas;i++)if(fcSin(st.hojas[i].n)===fcSin(h))return i;
    av.push("hoja «"+h+"»: no existe; usé la activa.");
    return act;
  }
  var idos={};   // lo que ya se quitó (una puerta se va con su pared aunque también venga en la lista)
  function quitado(id,k){delete donde[id];idos[id]=1;iaCuenta(del,k)}
  lista(iaK(x,"borrar")).forEach(function(q){
    var id=idDe(q),d=donde[id];
    if(idos[id])return;
    if(!d){av.push("borrar: no encontré «"+id+"» en tu plano.");return}
    iaEnHoja(st,d.j,function(){
      if(d.k==="walls"){
        S.wins.forEach(function(v){if(v.w===id)quitado(v.id,"wins")});
        deleteWall(id);
      }else S[d.k]=S[d.k].filter(function(o){return o.id!==id});
    });
    quitado(id,d.k);
  });
  lista(iaK(x,"cambiar")).forEach(function(c,i){
    var id=idDe(c),d=donde[id],tag="cambiar "+(id||"["+i+"]");
    if(!d){av.push("cambiar: no encontré «"+id+"» en tu plano.");return}
    FC_UK="m";FC_UM=1;FC_UEXP=false;fcUnidadDe(x.unidad,av);
    iaEnHoja(st,d.j,function(){
      var o=byId(S[d.k],id);if(!o)return;
      function foto(){return JSON.stringify(o)+(d.k==="walls"?JSON.stringify([S.nodes[o.a],S.nodes[o.b]]):"")}
      var antes=foto();
      iaCambiar(d.k,o,c,tag,av,fijo);
      if(antes!==foto()){
        tocados[id]=1;iaCuenta(chg,d.k);
        if(d.j===act&&d.k!=="rooms"&&d.k!=="dims"&&d.k!=="terr")items.push({kind:{walls:"wall",wins:"win",syms:"sym",txts:"txt",objs:"obj",pipes:"pipe"}[d.k],id:id});
      }
    });
  });
  var ag=iaK(x,"agregar");
  /* si la IA puso las listas sueltas (sin «agregar»), son cosas nuevas */
  if(ag===undefined&&["simbolos","muebles","paredes","puertas","ventanas","cuartos","escaleras","tuberias","textos"].some(function(k){return x[k]!==undefined}))ag=x;
  lista(ag).forEach(function(a){
    if(!a||typeof a!=="object"){av.push("«agregar» tiene que ser un objeto { … }.");return}
    var j=hojaDe(a.hoja!=null?a.hoja:x.hoja),nuevos=[];
    iaEnHoja(st,j,function(){iaAgregar(a,x,av,add,nuevos,fijo);cleanNodes();normWins()});
    if(j===act)items=items.concat(nuevos);
  });
  /* «prende» de los interruptores que ya estaban: ids del plano o los que la IA les puso a las luces nuevas */
  var hay={};hojaViews(st).forEach(function(v){v.syms.forEach(function(s){hay[s.id]=1})});
  fijo.pend.forEach(function(p){
    var l=p.l.map(function(k){
      var id=fijo.llaves[k]||(hay[k]?k:null);
      if(!id)av.push(p.tag+".prende: no hay un símbolo «"+k+"»; lo ignoré.");
      return id;
    }).filter(function(id){return id&&id!==p.sw});
    if(l.slice().sort().join()===((st.links&&st.links[p.sw])||[]).slice().sort().join())return;
    fijo.links[p.sw]=l;
    if(!tocados[p.sw]){tocados[p.sw]=1;iaCuenta(chg,"syms");if(donde[p.sw]&&donde[p.sw].j===act)items.push({kind:"sym",id:p.sw})}
  });
  iaEnlaces(st,fijo.links);
  var notas=[],nx=x.notas;
  if(typeof nx==="string"&&nx.trim())notas=[nx.trim()];
  else if(Array.isArray(nx))notas=nx.filter(function(s){return typeof s==="string"&&s.trim()});
  notas=notas.concat(fijo.notas);
  var lineas=[];
  if(Object.keys(add).length)lineas.push("Agrega: "+iaResumen(add));
  if(Object.keys(chg).length)lineas.push("Cambia: "+iaResumen(chg));
  if(Object.keys(del).length)lineas.push("Borra: "+iaResumen(del));
  if(!lineas.length)return{err:"No hay nada que cambiar en tu plano.",avisos:av,notas:notas};
  if(!ensureShape(st))return{err:"Con esos cambios el plano queda dañado; no se aplicó nada.",avisos:av,notas:notas};
  return{st:st,lineas:lineas,avisos:av,notas:notas,items:items,total:items.length};
}
/* pone los cambios en el plano: «Atrás» los quita, y la vista se queda donde estaba */
function iaAplicar(r){
  vAuto();
  S=r.st;lyrSeqReset();sel=null;ms=null;calib=false;cancelAlign();
  commit();
  showTab("plan");
  render();
  var l=r.items.filter(function(it){return!!objOf(it.kind,it.id)});
  if(l.length&&l.length<=300)selectMulti(l,true);
  toast("Cambios de la IA puestos"+(l.length?": lo nuevo y lo cambiado queda marcado":""),"Deshacer",undo);
}
