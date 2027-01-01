/* ================= VARIOS AMBIENTES DE UNA LISTA =================
   Un renglón por cada fila de la casa (de atrás hacia adelante) y, en el renglón, de izquierda a derecha, separados por coma:
     Lavandería 3.14, Bodega 3.14 x 2.44
     Pasillo 1.22, Gradas, Pasillo 1.22 x 2.46
     Cocina 6.40 x 3.05
   «Nombre», «Nombre ancho», «Nombre ancho x fondo» o «Nombre x fondo». Sin ancho ocupa lo que sobre; sin fondo, el de su fila.
   Dos en la misma columna, uno arriba del otro: «Gradas x 1.22 / Clóset». Las puertas, ventanas, muebles y luces salen solos. */
var LS={txt:"",muebles:true};
var LS_LEN="(?:\\d+(?:\\.\\d+)?\\s*(?:'|ft\\b)(?:\\s*(?:\\d+\\/\\d+|\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?)\\s*(?:\"|in\\b)?)?|\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+)?(?:\\s*(?:mm\\b|cm\\b|m\\b|in\\b|\"))?)";      // también «8' 1/8"»
var LS_TIPOS=[[/lavand|lavado/,"lavan"],[/\bbano|sanitario|\bwc\b|aseo/,"bano"],[/grada|escalera/,"gradas"],[/corredor/,"corredor"],[/pasillo/,"pasillo"],[/cocin/,"cocina"],[/loft|airbnb|monoambiente|apartaestudio/,"loft"],[/sala.*comedor/,"salacom"],
  [/dorm|habitac|recamar|cuarto/,"dorm"],[/sala|estar|vestibulo/,"sala"],[/comedor/,"comedor"],[/closet|vestidor|ropero/,"vestidor"],[/bodega|despensa/,"bodega"],[/estudio|oficina/,"estudio"],
  [/cochera|garaje|garage|parqueo/,"cochera"],[/porche|balcon/,"porche"],[/terraza|azotea/,"terraza"],[/patio|jardin/,"patio"],[/local|tienda/,"local"]];
function lsTipo(n){
  var t=n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""),i;
  for(i=0;i<LS_TIPOS.length;i++)if(LS_TIPOS[i][0].test(t))return LS_TIPOS[i][1];
  return"otro";
}
function lsDef(t){
  if(t==="gradas")return[3.6,2.4];                 // en una fila, las gradas van acostadas y con su descanso
  if(t==="pasillo")return[1.2,2.5];
  var q=ARM_T.filter(function(a){return a[0]===t})[0]||ARM_T[ARM_T.length-1];return[q[2],q[3]];
}
function lsItem(s){
  var sube=null;
  s=s.replace(/\s*\bsube\s+(?:a\s+la\s+|hacia\s+(?:la\s+)?)?(izquierda|derecha|arriba|abajo)\b/i,function(_,d){sube=d.toLowerCase();return""})
    .replace(/[’′]/g,"'").replace(/[”″]/g,'"').trim();
  if(!s)return null;
  var m=s.match(new RegExp("^(.*?)(?:(?:^|\\s+)("+LS_LEN+"))?(?:\\s*[x×*]\\s*("+LS_LEN+"))?\\s*$","i"));
  var n=m?m[1].trim():s,w=m&&m[2]?parseLen(m[2]):null,l=m&&m[3]?parseLen(m[3]):null;
  if(w!=null&&w<.75&&!m[3]){n=(n+" "+m[2]).trim();w=null}        // «Dormitorio 2»: ese número es del nombre
  if(w!=null)w=clamp(w,.6,20);
  if(l!=null)l=clamp(l,.6,20);
  if(!n)n="Ambiente";
  n=n.charAt(0).toUpperCase()+n.slice(1);
  return{n:n.slice(0,28),tipo:lsTipo(n),w:w,l:l,sube:sube};
}
/* de la lista a rectángulos en metros (por los ejes de las paredes, desde la esquina de atrás a la izquierda); T: grueso de pared;
   W0: el ancho de la casa (el del nivel de abajo) para cuando ningún renglón lo diga */
function lsArma(txt,T,W0){
  var filas=[],rooms=[];
  String(txt||"").split(/\n|;/).forEach(function(ln){
    var cols=[];
    ln.replace(/(\d),(\d)/g,"$1.$2").split(",").forEach(function(c){
      var partes=c.split(/\s+\/\s+/).map(lsItem).filter(Boolean),w=null;
      partes.forEach(function(p){if(w==null&&p.w!=null)w=p.w});
      if(partes.length)cols.push({partes:partes,w:w});
    });
    if(cols.length)filas.push({cols:cols});
  });
  if(!filas.length)return null;
  /* el fondo de cada fila: el primero que se escriba; si no, el de costumbre del primero */
  filas.forEach(function(f){
    var d=null;
    f.cols.forEach(function(c){if(d==null&&c.partes.length===1&&c.partes[0].l!=null)d=c.partes[0].l});
    f.cols.forEach(function(c){
      if(d==null&&c.partes.length>1&&c.partes.every(function(p){return p.l!=null}))d=c.partes.reduce(function(a,p){return a+p.l},0)+(c.partes.length-1)*T;
    });
    f.d=d!=null?d:lsDef(f.cols[0].partes[0].tipo)[1];
  });
  /* el ancho de la casa: el de la fila más ancha que venga completa */
  var W=0,completa=false;
  filas.forEach(function(f){
    if(f.cols.some(function(c){return c.w==null}))return;
    completa=true;W=Math.max(W,f.cols.reduce(function(a,c){return a+c.w+T},0));
  });
  if(!completa&&W0>1)W=W0;
  else if(!completa)filas.forEach(function(f){W=Math.max(W,f.cols.reduce(function(a,c){return a+(c.w!=null?c.w:lsDef(c.partes[0].tipo)[0])+T},0))});
  filas.forEach(function(f){
    var s=0,sin=[];
    f.cols.forEach(function(c){if(c.w!=null)s+=c.w+T;else sin.push(c)});
    if(sin.length){
      var r=(W-s)/sin.length-T;
      sin.forEach(function(c){c.w=r>=.7?r:lsDef(c.partes[0].tipo)[0]});
    }else if(Math.abs(W-s)<=.35)f.cols[f.cols.length-1].w+=W-s;      // casi igual: que las paredes queden en línea
  });
  var y=0,X=0,Y=0;
  filas.forEach(function(f,fi){
    var x=0,alto=0;
    f.cols.forEach(function(c,ci){
      var k=c.partes.length,fijo=0,libres=0,yy=y;
      c.partes.forEach(function(p){if(p.l!=null)fijo+=p.l;else libres++});
      var resto=libres?(f.d-fijo-(k-1)*T)/libres:0;
      c.partes.forEach(function(p){
        var l=p.l!=null?p.l:k===1?f.d:resto>=.6?resto:lsDef(p.tipo)[1];
        rooms.push({n:p.n,tipo:p.tipo,sube:p.sube,w:c.w,l:l,x0:x,y0:yy,x1:x+c.w+T,y1:yy+l+T,fila:fi,col:ci,ops:[],v:[]});
        yy+=l+T;
      });
      alto=Math.max(alto,yy-y);x+=c.w+T;X=Math.max(X,x);
    });
    y+=alto;Y=y;
  });
  return{rooms:rooms,W:X,H:Y,filas:filas.length};
}

/* ---------- puertas, huecos y ventanas según quién está al lado ---------- */
var LS_PRIO={pasillo:9,salacom:8,sala:8,loft:8,gradas:7,comedor:6,cocina:5,local:5,otro:4,dorm:3,estudio:3,lavan:2,bodega:2,vestidor:2,porche:1,terraza:1,patio:1,cochera:1,bano:0};
function lsVecinos(rooms,T){
  rooms.forEach(function(r){
    r.v=[];
    rooms.forEach(function(q,j){
      if(q===r)return;
      var lado=Math.abs(q.y1-r.y0)<T/2+.03?"u":Math.abs(q.y0-r.y1)<T/2+.03?"d":Math.abs(q.x1-r.x0)<T/2+.03?"l":Math.abs(q.x0-r.x1)<T/2+.03?"r":null;
      if(!lado)return;
      var hz=lado==="u"||lado==="d",o=hz?r.x0:r.y0,lo=Math.max(hz?r.x0:r.y0,hz?q.x0:q.y0)-o,hi=Math.min(hz?r.x1:r.y1,hz?q.x1:q.y1)-T-o;
      if(hi-lo>=.6)r.v.push({j:j,lado:lado,lo:lo,hi:hi});
    });
  });
}
function lsAberturas(rooms,T,planta){
  lsVecinos(rooms,T);
  var hecho={},con={};
  function par(i,j){return i<j?i+"-"+j:j+"-"+i}
  function pon(i,v,k,ancho,esquina){
    var r=rooms[i],L=v.hi-v.lo,a=Math.min(ancho,L-.1),from=esquina&&L>a+.25?v.lo+.1:v.lo+(L-a)/2;
    r.ops.push({k:k,lado:v.lado,from:from,w:a,abre:"in",bis:"min"});hecho[par(i,v.j)]=1;con[i]=1;con[v.j]=1;
  }
  function abierto(t){return/^(sala|salacom|comedor|cocina|loft)$/.test(t)}
  /* pasillos: abiertos a las zonas de paso; las gradas, a un pasillo o a la sala */
  rooms.forEach(function(r,i){
    if(r.tipo!=="pasillo")return;
    r.v.forEach(function(v){var t=rooms[v.j].tipo;if(!hecho[par(i,v.j)]&&(abierto(t)||/^(pasillo|local|gradas)$/.test(t)))pon(i,v,"h",1.1)});
  });
  rooms.forEach(function(r,i){
    if(r.tipo!=="gradas"||con[i]||!r.v.length)return;
    var v=r.v.slice().sort(function(a,b){return LS_PRIO[rooms[b.j].tipo]-LS_PRIO[rooms[a.j].tipo]})[0];pon(i,v,"h",1.1);
  });
  /* sala, comedor y cocina van abiertos entre sí */
  rooms.forEach(function(r,i){
    if(!abierto(r.tipo))return;
    r.v.forEach(function(v){if(abierto(rooms[v.j].tipo)&&!(r.tipo==="loft"&&rooms[v.j].tipo==="loft")&&!hecho[par(i,v.j)])pon(i,v,"h",Math.min(2,v.hi-v.lo-.3))});   // dos loft juntos son dos viviendas: no se abren entre sí
  });
  /* los demás: una puerta hacia el mejor vecino */
  ["bano","dorm","vestidor","lavan","bodega","estudio","local","otro","cochera","porche","terraza","patio","sala","salacom","comedor","cocina","loft"].forEach(function(tipo){
    rooms.forEach(function(r,i){
      if(r.tipo!==tipo||con[i])return;
      var best=null,bs=-1e9;
      r.v.forEach(function(v){
        var t=rooms[v.j].tipo,s=LS_PRIO[t];
        if(t==="dorm"&&(tipo==="vestidor"||tipo==="bano"))s+=tipo==="vestidor"?10:4;
        if(/^(porche|terraza|patio)$/.test(tipo)&&(abierto(t)||t==="dorm"))s+=6;
        if(v.hi-v.lo<.9)s-=5;
        if(s>bs){bs=s;best=v}
      });
      if(!best){r.ops.push({k:"d",lado:"d",from:.15,w:Math.min(.8,r.w-.2),abre:"in",bis:"min"});con[i]=1;return}
      var afuera=/^(porche|terraza|patio)$/.test(tipo),t=rooms[best.j].tipo;
      if(afuera&&(abierto(t)||t==="dorm")&&best.hi-best.lo>=1.7)pon(i,best,"c",1.5);
      else pon(i,best,"d",tipo==="bano"?.7:.8,true);
    });
  });
  /* la entrada, en la planta baja: por el frente de la sala o la cocina */
  if(planta){
    var maxY=0;rooms.forEach(function(r){maxY=Math.max(maxY,r.y1)});
    var frente=rooms.filter(function(r){return Math.abs(r.y1-maxY)<.05&&/^(sala|salacom|comedor|cocina|local|loft)$/.test(r.tipo)}),
        uni=frente.filter(function(r){return r.tipo==="cocina"&&r.v.some(function(v){return rooms[v.j].tipo==="loft"})});     // cada loft con cocineta al frente tiene su entrada
    (uni.length>1?uni:frente.slice(0,1)).forEach(function(en){
      var a=Math.min(.9,en.w-.2),c=uni.indexOf(en)>=0&&en.w-a>=.75;      // en la cocineta de un loft: la puerta a la derecha y la ventana sobre el fregadero
      en.ops.push({k:"d",lado:"d",from:c?en.w-a-.05:.15,w:a,abre:"in",bis:c?"max":"min"});
      if(c)en.ops.push({k:"v",lado:"d",from:.1,w:Math.min(.5,en.w-a-.35),abre:"in",bis:"min",al:1,an:1.1});
    });
  }
  /* una ventana por ambiente, en una pared que dé afuera */
  rooms.forEach(function(r){
    if(/^(pasillo|gradas|vestidor|bodega|patio|terraza|porche|cochera)$/.test(r.tipo))return;
    if(r.tipo==="loft"&&r.v.some(function(v){return/^(porche|terraza|patio)$/.test(rooms[v.j].tipo)}))return;     // le entra luz por la corrediza: nada de ventanas al vecino
    if(r.ops.some(function(o){return o.k==="v"}))return;
    var lado=["u","d","l","r"].filter(function(s){return!r.v.some(function(v){return v.lado===s})&&!r.ops.some(function(o){return o.lado===s})})[0];
    if(!lado)return;
    var L=lado==="u"||lado==="d"?r.w:r.l,a=Math.min(r.tipo==="bano"?.6:1.2,L-.4);
    if(a<.4)return;
    var o={k:"v",lado:lado,from:(L-a)/2,w:a,abre:"in",bis:"min"};
    if(r.tipo==="bano"){o.al=.45;o.an=1.6}
    if(r.tipo==="cocina"){o.al=1;o.an=1.1}
    r.ops.push(o);
  });
}

/* ---------- ponerlos en el plano ---------- */
function lsAbajo(){var L=grPisos(),p=grNivel(S.hojas?S.cur:0);return p>0?L[p-1].i:-1}
/* la esquina de atrás a la izquierda de las paredes de una hoja (m) */
function lsEsquina(i){
  return detEn(i,function(){
    var x=1e9,y=1e9,x1=-1e9;
    S.walls.forEach(function(w){[w.a,w.b].forEach(function(k){var n=S.nodes[k];if(n){x=Math.min(x,n.x);y=Math.min(y,n.y);x1=Math.max(x1,n.x)}})});
    return x<1e9?{x:x/S.ppm,y:y/S.ppm,W:(x1-x)/S.ppm,ppm:S.ppm}:null;
  });
}
/* si la hoja está en blanco y abajo ya hay paredes, lo nuevo va justo encima: de ahí salen la esquina y el ancho */
function lsBase(){
  var vacia=!S.walls.length&&!S.syms.length&&!(S.objs||[]).length,ab=lsAbajo();
  return vacia&&ab>=0?lsEsquina(ab):null;
}
/* los pisos se calzan por las gradas: corre la planta nueva hasta que su cuarto de gradas caiga sobre el de abajo */
function lsCorre(ab,A,x0,y0,ppm){
  var g=A.rooms.filter(function(r){return r.tipo==="gradas"})[0];if(!g)return[x0,y0];
  var col=A.rooms.filter(function(r){return r.fila===g.fila&&r.col===g.col}),
      nx=Math.min.apply(null,col.map(function(r){return r.x0})),ny=Math.min.apply(null,col.map(function(r){return r.y0}));
  var q=detEn(ab,function(){
    var o=(S.objs||[]).filter(function(a){return a.t==="gra"})[0];if(!o)return null;
    var c=ambList().filter(function(a){return rmIn(a.poly,o.x,o.y)})[0];if(!c)return null;
    var b=rmBB(c.cor);return{x:b.x0/S.ppm,y:b.y0/S.ppm};
  });
  if(!q)return[x0,y0];
  var dx=q.x-(x0/ppm+nx),dy=q.y-(y0/ppm+ny);
  if(Math.abs(dx)>1.5||Math.abs(dy)>1.5)return[x0,y0];
  return[r1(clamp(x0+dx*ppm,60,Math.max(60,PW-60-A.W*ppm))),r1(clamp(y0+dy*ppm,140,Math.max(140,PH-265-A.H*ppm)))];
}
function lsPoner(){
  if(detAct()&&!detIr())return;
  var ppm=S.ppm,T=2*cotaHalf()/ppm,ab=lsAbajo(),base=lsBase(),W0=base?base.W:null,A=lsArma(LS.txt,T,W0),x0,y0;
  if(!A){toast("Escribe al menos un ambiente");return}
  var vacia=!S.walls.length&&!S.syms.length&&!(S.objs||[]).length;
  function escala(p){S.ppm=ppm=p;T=2*cotaHalf()/ppm;A=lsArma(LS.txt,T,W0)}
  var hueco=A.rooms.some(function(r){return r.tipo==="gradas"}),hj=null,antes=snapshot(),normal=false;
  function crece(){                                 // si se sale, la hoja crece (y el dibujo se corre si hace falta)
    hj=hjPonCaber({x0:x0,y0:y0,x1:x0+A.W*ppm,y1:y0+A.H*ppm});
    if(!hj)return false;
    x0=r1(x0+hj.dx);y0=r1(y0+hj.dy);return true;
  }
  function no(){S=JSON.parse(antes);syncSheet();render();toast(HJ_NO)}
  if(base){                                       // encima del nivel de abajo, para que las gradas y los vanos caigan donde deben
    if(Math.abs(base.ppm-ppm)>.5)escala(base.ppm);
    x0=base.x*ppm;y0=base.y*ppm;
    var p=lsCorre(ab,A,x0,y0,ppm);x0=p[0];y0=p[1];
    if(!crece()){no();return}
  }else if(vacia){                                // hoja vacía: arriba a la izquierda, bajo el título; si no cabe, la hoja crece
    var alto=hueco?.7:0;                            // con gradas se deja campo arriba por si el piso de encima sale más atrás
    var papel=function(){return hjHoja(A.W*ppm+160,(A.H+.3+alto)*ppm+445)},q;
    if(ppm>75&&(A.W*ppm+160>PW||(A.H+.3+alto)*ppm+445>PH)){escala(75);normal=true}   // venía ampliada: primero la escala de siempre (1:52)
    q=papel();
    if(!q){                                         // ni en el papel más grande: entonces sí, a una escala más chica
      var cabe=0;SHEETS.forEach(function(z){[[z.w,z.h],[z.h,z.w]].forEach(function(m){cabe=Math.max(cabe,Math.floor(Math.min((m[0]-160)/(A.W+.3),(m[1]-445)/(A.H+.3+alto))))})});
      escala(Math.max(20,cabe));q=papel();
    }
    if(!q){no();return}
    if(q[0]!==PW||q[1]!==PH){sheetApply(q[0],q[1]);hj={dx:0,dy:0,crecio:true}}
    x0=r1(CAL_MX+90);y0=r1(180+alto*ppm);     // desde arriba a la izquierda (90: las medidas de cada fila van afuera)
  }else{
    var fr=mcFreeRect(A.W*ppm+60,A.H*ppm+60,40,50,12,LEG_H);
    if(fr){x0=r1(fr[0]+50);y0=r1(fr[1]+50)}
    else{                                           // no hay hueco: al lado de lo dibujado y la hoja crece
      var al=hjAlLado(A.W*ppm,A.H*ppm);
      if(!al){no();return}
      x0=al.x0;y0=al.y0;
      if(!crece()){no();return}
    }
  }
  var e=cotaHalf(),usados={},W=A.W*ppm,H=A.H*ppm;
  showTab("plan");
  if(!S.rooms)S.rooms=[];
  rooms().forEach(function(r){usados[r.n]=1});
  A.rooms.forEach(function(r){
    var P=r.P={x0:r1(x0+r.x0*ppm),y0:r1(y0+r.y0*ppm),x1:r1(x0+r.x1*ppm),y1:r1(y0+r.y1*ppm)};
    [[[P.x0,P.y0],[P.x1,P.y0]],[[P.x1,P.y0],[P.x1,P.y1]],[[P.x1,P.y1],[P.x0,P.y1]],[[P.x0,P.y1],[P.x0,P.y0]]].forEach(function(l){
      var p=l[0],q=l[1],C=armCubierto(p,q);
      C.falta.forEach(function(f){addWall(p[0]+C.ux*f[0],p[1]+C.uy*f[0],p[0]+C.ux*f[1],p[1]+C.uy*f[1])});
    });
    var nm=r.n,k=2;while(usados[nm])nm=r.n+" "+(k++);usados[nm]=1;
    var rm={id:newId("r"),n:nm,x:r1((P.x0+P.x1)/2),y:r1(P.y0+(P.y1-P.y0)*.3)};     // el nombre arriba del centro: al centro va la luz
    if(ARM_AFUERA[r.tipo])rm.ex=true;
    S.rooms.push(rm);r.id=rm.id;
  });
  var ko={tipo:ARM.tipo,w:ARM.w,l:ARM.l,ops:ARM.ops,n:ARM.n,sube:ARM.sube},sin=0;
  lsAberturas(A.rooms,T,ab<0);
  A.rooms.forEach(function(r){ARM.tipo=r.tipo;ARM.w=r.w;ARM.l=r.l;ARM.ops=r.ops;armAberturas(r.P)});
  normWins();
  /* medidas: el ancho de los de la primera fila y el fondo de cada fila, más el total */
  function cota(ax,ay,bx,by,m,lb){S.dims.push({id:newId("d"),x1:r1(ax),y1:r1(ay),x2:r1(bx),y2:r1(by),s:lenTextM(m),sz:16,lb:lb})}
  A.rooms.forEach(function(r){
    if(r.fila===0&&r.y0<.01)cota(r.P.x0+e,y0-26,r.P.x1-e,y0-26,r.w);
    if(r.col===0&&Math.abs(r.x0)<.01)cota(x0-26,r.P.y0+e,x0-26,r.P.y1-e,r.l);
  });
  if(A.rooms.filter(function(r){return r.fila===0}).length>1)cota(x0+e,y0-54,x0+W-e,y0-54,A.W-T);
  if(A.filas>1)cota(x0-76,y0+e,x0-76,y0+H-e,A.H-T);        // separada de las de cada fila, que en pies son largas
  if(LS.muebles)A.rooms.forEach(function(r){
    ARM.tipo=r.tipo;ARM.w=r.w;ARM.l=r.l;ARM.ops=r.ops;ARM.sube=r.sube;
    if(armAmueblar(r.id))sin++;
  });
  ARM.tipo=ko.tipo;ARM.w=ko.w;ARM.l=ko.l;ARM.ops=ko.ops;ARM.n=ko.n;ARM.sube=ko.sube;
  AMB.id=A.rooms[0].id;
  commit();render();sdClose();
  var dicho=hjDicho(hj)+(normal?" · a escala "+escTxt():"");
  try{setTool("select");render();verCaja(x0-100,y0-70,x0+W+20,y0+H+20)}catch(_){}
  toast(A.rooms.length+" ambientes armados"+(sin?" (en "+sin+" no cupieron los muebles)":"")+dicho,"Deshacer",undo);
}

/* ---------- la lista de un nivel que ya está (para copiarla a otro) ---------- */
/* un cuarto en L se escribe como el rectángulo más grande que le cabe */
function lsRect(p){
  function unicos(k){var a=p.map(function(q){return Math.round(q[k])}).sort(function(a,b){return a-b});return a.filter(function(v,i){return!i||v-a[i-1]>2})}
  var X=unicos(0),Y=unicos(1),best=rmBB(p),area=-1,i,j,k,l,m,n,ok,a;
  if(X.length<3&&Y.length<3)return best;
  for(i=0;i<X.length;i++)for(j=i+1;j<X.length;j++)for(k=0;k<Y.length;k++)for(l=k+1;l<Y.length;l++){
    a=(X[j]-X[i])*(Y[l]-Y[k]);if(a<=area)continue;
    for(ok=true,m=i;ok&&m<j;m++)for(n=k;ok&&n<l;n++)ok=rmIn(p,(X[m]+X[m+1])/2,(Y[n]+Y[n+1])/2);
    if(ok){area=a;best={x0:X[i],y0:Y[k],x1:X[j],y1:Y[l]}}
  }
  return best;
}
function lsTexto(i){
  return detEn(i,function(){
    var ppm=S.ppm,L=ambList().map(function(q){
      var b=lsRect(q.poly),n=(q.r.n||"Cuarto").replace(/\s*[,;]\s*/g," ").replace(/\s\/\s/g,"/"),
          g=(S.objs||[]).filter(function(o){return o.t==="gra"&&rmIn(q.poly,o.x,o.y)})[0];
      if(g&&/grada|escalera/i.test(n)){
        var v=Math.abs((g.rot||0)%180)===90,fl=g.fl?1:0;
        n+=" sube "+(v?(fl?"arriba":"abajo"):(fl?"izquierda":"derecha"));
      }
      return{n:n,x0:b.x0/ppm,y0:b.y0/ppm,x1:b.x1/ppm,y1:b.y1/ppm};
    }),filas=[];
    L.sort(function(a,b){return a.y0-b.y0||a.x0-b.x0}).forEach(function(r){
      var f=filas[filas.length-1];
      if(!f||r.y0>=f.y1-.25)filas.push({y0:r.y0,y1:r.y1,rs:[r]});
      else{f.rs.push(r);f.y1=Math.max(f.y1,r.y1)}
    });
    function n(v){return lenNumM(Math.round(v*100)/100).replace(/(\d)\s+(?=\d+\/)/,"$1 ")}
    return filas.map(function(f){
      var cols=[],d=f.y1-f.y0,puesto=false;
      f.rs.sort(function(a,b){return a.x0-b.x0||a.y0-b.y0}).forEach(function(r){
        var c=cols[cols.length-1];
        if(c&&r.x0<c.x1-.3){c.rs.push(r);c.x1=Math.max(c.x1,r.x1)}else cols.push({x1:r.x1,rs:[r]});
      });
      var txt=cols.map(function(c){
        c.rs.sort(function(a,b){return a.y0-b.y0});
        var ancho=Math.max.apply(null,c.rs.map(function(r){return r.x1-r.x0}));
        return c.rs.map(function(r,k){
          var w=ancho,l=r.y1-r.y0,s=r.n+(k===0?" "+n(w):"");
          if(c.rs.length>1){if(k<c.rs.length-1)s+=" x "+n(l)}
          else if(Math.abs(l-d)>.05)s+=" x "+n(l);
          else if(!puesto){s+=" x "+n(d);puesto=true}
          return s;
        }).join(" / ");
      });
      if(!puesto){var k=txt.length-1;if(cols[k].rs.length===1&&!/ x /.test(txt[k]))txt[k]+=" x "+n(d)}
      return txt.join(", ");
    }).join("\n");
  });
}
/* la casa de ejemplo, según el piso en que estés: abajo, el de en medio o el de arriba con el clóset sobre las gradas */
function lsEjemplo(){
  function n(v){return lenNumM(v)}
  var L=grPisos(),i=S.hojas?S.cur:0,p=grNivel(i)-L.filter(function(v){return/s[oó]tano|subsuelo|basement/i.test(v.n||"")}).length;
  var a="Pasillo "+n(1.22)+", ",z=", Pasillo "+n(1.22);
  if(p===1)return"Vestíbulo norte x "+n(3.05)+"\n"+a+"Gradas"+z+" x "+n(2.45)+"\nVestíbulo sur x "+n(3.05);
  if(p>1)return"Baño "+n(3.14)+", Estudio "+n(3.14)+" x "+n(2.45)+"\n"+a+"Gradas x "+n(1.22)+" / Clóset"+z+" x "+n(2.46)+"\nDormitorio x "+n(3.05);
  return"Lavandería "+n(3.14)+", Bodega "+n(3.14)+" x "+n(2.44)+"\n"+a+"Gradas"+z+" x "+n(2.46)+"\nCocina y sala x "+n(3.05)+"\nPatio x "+n(2.44);
}

/* loft o Airbnb listo para armar: balcón al fondo, un solo cuarto y al frente el baño y la cocineta con la entrada; n=2, dos juntos */
function lsModelo(n){
  function v(x){return lenNumM(x)}
  var a=[],b=[],c=[];
  for(var i=0;i<n;i++){var k=n>1?" "+"AB".charAt(i):"";a.push("Balcón"+k+" "+v(3.6));b.push("Loft"+k+" "+v(3.6));c.push("Baño"+k+" "+v(1.6)+", Cocineta"+k)}
  return a.join(", ")+" x "+v(1.2)+"\n"+b.join(", ")+" x "+v(5.4)+"\n"+c.join(", ")+" x "+v(2.2);
}

/* ---------- la pantalla ---------- */
function lsDibujo(A,T,ancho){
  var m=.25,vw=(A.W+2*m)*100,vh=(A.H+2*m)*100,sv=ambSvg(-m*100,-m*100,vw,vh,"Cómo va quedando la planta"),u=vw/Math.max(280,ancho);
  sv.style.maxHeight="46vh";
  A.rooms.forEach(function(r){
    el(sv,"rect",{x:f1(r.x0*100),y:f1(r.y0*100),width:f1((r.x1-r.x0)*100),height:f1((r.y1-r.y0)*100),fill:ARM_AFUERA[r.tipo]?"#ecf6ec":"#fffefb",stroke:INK,"stroke-width":f1(Math.max(T*100,1.5*u))});
    var cx=(r.x0+r.x1)/2*100,cy=(r.y0+r.y1)/2*100,wpx=(r.x1-r.x0)*100/u,fs=clamp(wpx/Math.max(6,r.n.length)*1.6,8.5,12)*u,med=lenTextM(r.w)+" × "+lenTextM(r.l),
        dos=med.length*fs*.5>(r.x1-r.x0)*100-8*u,ms="font:600 "+f1(fs*.85)+"px var(--ui);fill:#1d4ed8";     // si no caben en un renglón, una medida por renglón
    el(sv,"text",{x:f1(cx),y:f1(cy-fs*(dos?1:.55)),"text-anchor":"middle",style:"font:700 "+f1(fs)+"px var(--ui);fill:#1f2430"},wpx<70&&r.n.length>9?r.n.slice(0,8)+"…":r.n);
    if(dos){
      el(sv,"text",{x:f1(cx),y:f1(cy+fs*.15),"text-anchor":"middle",style:ms},lenTextM(r.w));
      el(sv,"text",{x:f1(cx),y:f1(cy+fs*1.15),"text-anchor":"middle",style:ms},"× "+lenTextM(r.l));
    }else el(sv,"text",{x:f1(cx),y:f1(cy+fs*.75),"text-anchor":"middle",style:ms},med);
  });
  return sv;
}
function lsOpen(){sdGo(lsView)}
function lsView(root){
  root.appendChild(sdHead("Armar de una lista"));
  var b=h("div",{class:"sdb lsb"}),uni=unKey()==="fi"?"pies, como 10'4":unKey()==="m"?"metros":unAb();
  b.appendChild(h("p",{class:"fine",text:"Un renglón por fila de la casa, de atrás hacia adelante; en cada renglón, de izquierda a derecha, separados por coma: nombre ancho x fondo ("+uni+"). Sin ancho ocupa lo que sobre."}));
  var ta=h("textarea",{class:"lstxt",rows:"5","aria-label":"Lista de ambientes",placeholder:lsEjemplo(),spellcheck:"false",wrap:"off"});
  ta.value=LS.txt;
  var pv=h("div",{class:"lspv"}),res=h("p",{class:"sdi lsres"}),go=mkBtn("Armar todo","on big",lsPoner,"Dibujar todos estos ambientes en el plano");
  function ver(){
    LS.txt=ta.value;pv.textContent="";
    var T=2*cotaHalf()/S.ppm,b0=lsBase(),A=lsArma(LS.txt,T,b0?b0.W:null);
    go.disabled=!A;
    if(!A){res.textContent="Aquí va apareciendo la planta mientras escribes.";return}
    pv.appendChild(lsDibujo(A,T,(root.clientWidth||360)-24));
    res.textContent=A.rooms.length+(A.rooms.length===1?" ambiente":" ambientes")+" · "+lenTextM(A.W-T)+" × "+lenTextM(A.H-T)+" por dentro";
  }
  ta.addEventListener("input",ver);
  ta.addEventListener("keydown",function(e){e.stopPropagation()});
  b.appendChild(ta);
  var ab=lsAbajo(),abajo=ab>=0?lsTexto(ab):"";
  b.appendChild(h("div",{class:"sdrow"},[
    abajo?mkBtn("Copiar la del nivel de abajo","mini on lsabajo",function(){ta.value=abajo;ver()},"Traer los ambientes del nivel de abajo para cambiar solo lo distinto"):null,
    mkBtn("Ver un ejemplo","mini lsej",function(){ta.value=lsEjemplo();ver()},"Escribir un ejemplo para cambiarlo"),
    mkBtn("Loft o Airbnb","mini lsair",function(){ta.value=lsModelo(1);ver()},"Un cuarto para vivir o rentar, con balcón, baño y cocineta"),
    mkBtn("2 Airbnb juntos","mini lsair2",function(){ta.value=lsModelo(2);ver()},"Dos iguales lado a lado, cada uno con su entrada"),
    ta.value?mkBtn("Borrar","mini",function(){ta.value="";ver();ta.focus()},"Vaciar la lista"):null
  ]));
  b.appendChild(res);b.appendChild(pv);
  b.appendChild(h("div",{class:"sdrow"},[mkTog("Con muebles, luz, interruptor y tomas",LS.muebles,function(){LS.muebles=!LS.muebles;sdShow(lsView)},"Poner además lo básico de cada ambiente")]));
  b.appendChild(h("div",{class:"dbfoot"},[go]));
  root.appendChild(b);ver();
  return ambEsc();
}
