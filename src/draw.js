/* ================= DIBUJO DE LA HOJA DEL PLANO ================= */
/* el papel: renglones con margen (el de siempre), cuadros o en blanco (S.par.pp = "c" o "b") */
function paperLines(g){
  var pp=S&&S.par?S.par.pp:"",y,x;
  if(pp==="b")return;
  if(pp==="c"){
    var d="";
    for(y=30;y<PH;y+=30)d+="M0 "+y+"H"+PW;
    for(x=20;x<PW;x+=30)d+="M"+x+" 0V"+PH;
    el(g,"path",{d:d,stroke:RULE,"stroke-width":1.05,fill:"none"});
    return;
  }
  for(y=90;y<=PH-20;y+=30)el(g,"line",{x1:0,y1:y,x2:PW,y2:y,stroke:RULE,"stroke-width":1.1});
  el(g,"line",{x1:80,y1:0,x2:80,y2:PH,stroke:MARG,"stroke-width":1.4});
}
var maskN=0;
function drawWalls(g,list){
  var id="wm"+(maskN++),wt=wallT(),st="--wt:"+(Math.round(wt*1000)/1000)+"px";
  var defs=el(g,"defs",{}),mask=el(defs,"mask",{id:id,maskUnits:"userSpaceOnUse",x:-60,y:-60,width:PW+120,height:PH+120});
  el(mask,"rect",{x:-60,y:-60,width:PW+120,height:PH+120,fill:"#fff"});
  var mg=el(mask,"g",{class:"wlm",style:st,stroke:"#000","stroke-width":wt,fill:"none","stroke-linecap":"square"});
  var ig=el(g,"g",{class:"wlo",mask:"url(#"+id+")",style:st,stroke:INK,"stroke-width":wt+2*WLW,fill:"none","stroke-linecap":"square",opacity:.92});
  (list||S.walls).forEach(function(w){
    var gm=wallGeom(w);if(!gm)return;
    var a={x1:gm.A.x,y1:gm.A.y,x2:gm.B.x,y2:gm.B.y};
    el(mg,"line",a);el(ig,"line",a);
  });
  var cg=el(mask,"g",{stroke:"#000","stroke-width":wt+2*WLW+4,"stroke-linecap":"butt"}),sin=winSinPoste(),ext=wt/2+WLW+2;
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    var x1=s.x1,y1=s.y1,x2=s.x2,y2=s.y2,w=wallOf(v.w);
    if(winKind(v)==="h"&&w){      // en una esquina abierta del todo se corta también el poste
      if(v.off<=.6&&sin[w.a]){x1-=s.ux*ext;y1-=s.uy*ext}
      if(v.off+v.len>=s.L-.6&&sin[w.b]){x2+=s.ux*ext;y2+=s.uy*ext}
    }
    el(cg,"line",{x1:x1,y1:y1,x2:x2,y2:y2});
  });
  /* las de tabla yeso se marcan por dentro con una raya cortada; las de madera, con una punteada café */
  (list||S.walls).forEach(function(w){
    var mt=obraMat(w),gm=(mt==="yeso"||mt==="madera")&&wallGeom(w);if(!gm)return;
    var tapa=S.wins.filter(function(v){return v.w===w.id}).map(function(v){var s=winSpan(v);return s?[s.off,s.off+s.len]:[0,0]});
    frQuita([[0,gm.L]],tapa).forEach(function(q){
      if(q[1]-q[0]>4)el(g,"line",{class:mt==="yeso"?"wyeso":"wmad",x1:f1(gm.A.x+gm.ux*q[0]),y1:f1(gm.A.y+gm.uy*q[0]),x2:f1(gm.A.x+gm.ux*q[1]),y2:f1(gm.A.y+gm.uy*q[1]),stroke:mt==="yeso"?"#b4531a":"#8b5a2b","stroke-width":mt==="yeso"?1:2.6,"stroke-dasharray":mt==="yeso"?"6 4":"2 3","stroke-opacity":.75});
    });
  });
  /* las columnas de las esquinas abiertas, rellenas como en los planos */
  var cols=colNodos(),lado=colLado(),puestas={},va={};
  function wcol(n,gm,c){el(g,"polygon",{class:c,points:colPts(n,gm,lado+WLW).map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:"#7c86a6",stroke:INK,"stroke-width":1.2})}
  (list||S.walls).forEach(function(w){
    var gm=wallGeom(w);if(!gm)return;
    [w.a,w.b].forEach(function(nid){
      if(!cols[nid]||puestas[nid]||!S.nodes[nid])return;puestas[nid]=1;
      wcol(S.nodes[nid],gm,"wcol");
    });
  });
  /* y las de las paredes de block: esquinas y cada 3 m */
  if(!lado)return;
  (list||S.walls).forEach(function(w){var gm=wallGeom(w);if(gm)va[[gm.A.x,gm.A.y,gm.B.x,gm.B.y]]=1});
  colBlock().forEach(function(c){
    if(!va[[c.g.A.x,c.g.A.y,c.g.B.x,c.g.B.y]])return;
    for(var nid in puestas)if(Math.hypot(S.nodes[nid].x-c.x,S.nodes[nid].y-c.y)<8)return;
    wcol(c,c.g,"wcol wcolb");
  });
}
/* las cuatro esquinas de la columna del punto n, derecha con la pared g */
function colPts(n,g,lado){
  var h=lado/2,ux=g.ux*h,uy=g.uy*h,vx=-g.uy*h,vy=g.ux*h;
  return[[n.x-ux-vx,n.y-uy-vy],[n.x+ux-vx,n.y+uy-vy],[n.x+ux+vx,n.y+uy+vy],[n.x-ux+vx,n.y-uy+vy]];
}
/* kind: "f" (o true) fija · "l" celosía (tablillas) · "m" malla de metal (cuadriculado) · otra cosa: ventana de siempre */
function winGlyph(g,x1,y1,x2,y2,nx,ny,kind){
  var WH=cotaHalf(),ax=nx*WH,ay=ny*WH,rej=kind==="l"||kind==="m";
  el(g,"polygon",{points:[[x1-ax,y1-ay],[x2-ax,y2-ay],[x2+ax,y2+ay],[x1+ax,y1+ay]].map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:kind==="m"?"#8b95a5":GRN,"fill-opacity":rej?.18:.45});
  ln(g,x1-ax,y1-ay,x2-ax,y2-ay,INK,1.5,{amp:.3,single:true});
  ln(g,x1+ax,y1+ay,x2+ax,y2+ay,INK,1.5,{amp:.3,single:true});
  if(rej){
    /* celosía: tablillas inclinadas; malla: las mismas cruzadas */
    var L=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/L,uy=(y2-y1)/L,n=Math.max(2,Math.round(L/Math.max(3.4,WH*1.15))),d=L/n,i,col=kind==="m"?"#4d586b":DGRN;
    for(i=0;i<n;i++){
      var p0=i*d,p1=p0+d*.8;
      el(g,"line",{x1:f1(x1+ux*p0-ax),y1:f1(y1+uy*p0-ay),x2:f1(x1+ux*p1+ax),y2:f1(y1+uy*p1+ay),stroke:col,"stroke-width":1.1});
      if(kind==="m")el(g,"line",{x1:f1(x1+ux*p0+ax),y1:f1(y1+uy*p0+ay),x2:f1(x1+ux*p1-ax),y2:f1(y1+uy*p1-ay),stroke:col,"stroke-width":1.1});
    }
  }else ln(g,x1,y1,x2,y2,DGRN,1.2,{amp:.25,single:true,op:.8});
  if(kind===true||kind==="f"){
    /* ventana fija: una equis en el vidrio */
    var mx=(x1+x2)/2,my=(y1+y2)/2,qx=ny*WH*.9,qy=-nx*WH*.9;
    ln(g,mx-qx-ax,my-qy-ay,mx+qx+ax,my+qy+ay,DGRN,1,{amp:.15,single:true,op:.85});
    ln(g,mx-qx+ax,my-qy+ay,mx+qx-ax,my+qy-ay,DGRN,1,{amp:.15,single:true,op:.85});
  }
  var ex=nx*(WH+1.5),ey=ny*(WH+1.5);
  ln(g,x1-ex,y1-ey,x1+ex,y1+ey,INK,1.7,{amp:.15,single:true,over:.2});
  ln(g,x2-ex,y2-ey,x2+ex,y2+ey,INK,1.7,{amp:.15,single:true,over:.2});
}
function drawWin(g,v){winDraw(g,v)}
/* dónde va el número de una medida: por defecto arriba (si es horizontal) o a la izquierda (si es vertical);
   d.lb = "d" lo pone debajo y "r" a la derecha (lo usa la cota de varias piezas, para que quede del lado de afuera) */
function dimLabelPos(d){
  if(d.ar)return arLabelPos(d);
  var dx=d.x2-d.x1,dy=d.y2-d.y1,mx=(d.x1+d.x2)/2,my=(d.y1+d.y2)/2,sz=d.sz||16;
  if(Math.abs(dx)>=Math.abs(dy))return d.lb==="d"?{x:mx,y:my+8+sz*.75,an:"middle"}:{x:mx,y:my-8,an:"middle"};
  return d.lb==="r"?{x:mx+8,y:my+5,an:"start"}:{x:mx-8,y:my+5,an:"end"};
}
function drawDim(g,d){
  if(d.ar){drawArrow(g,d);return}
  var C=dimColHex(d);      // las medidas llevan su propio color (morado de entrada) para no confundirlas con las paredes
  ln(g,d.x1,d.y1,d.x2,d.y2,C,1.2,{amp:.3,single:true,over:.6});
  var dx=d.x2-d.x1,dy=d.y2-d.y1,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  [[d.x1,d.y1],[d.x2,d.y2]].forEach(function(p){ln(g,p[0]-nx*5.5,p[1]-ny*5.5,p[0]+nx*5.5,p[1]+ny*5.5,C,1.5,{amp:.15,single:true,over:.2})});
  /* d.st: patitas que van de las puntas de la cota hacia las piezas medidas */
  if(d.st&&d.st.length===2)[[d.x1,d.y1],[d.x2,d.y2]].forEach(function(p){ln(g,p[0],p[1],p[0]+d.st[0],p[1]+d.st[1],C,1,{amp:.2,single:true,over:0,op:.7})});
  if(d.s){var q=dimLabelPos(d);tx(g,q.x,q.y,d.s,{anchor:q.an,size:d.sz||16,fill:C,halo:3})}
}
function drawText(g,t){
  srand(hashStr(t.id));
  var o={size:t.sz,anchor:t.an,rot:t.rot||0,jit:t.jit};
  if(t.hand)o.cls="hand";
  if(t.col==="red")o.fill=RED;
  tx(g,t.x,t.y,t.s,o);
  if(t.ul){
    var w=textW(t.s,t.sz,!!t.hand),x0=t.an==="middle"?t.x-w/2:(t.an==="end"?t.x-w:t.x),yy=t.y+t.sz*.25;
    ln(g,x0-2,yy,x0+w+4,yy-2,INK,t.sz>40?2.2:1.8,{amp:t.sz>40?.9:.6});
  }
}
function drawSym(g,s,refs){
  srand(hashStr(s.id));
  var on=s.on!==0,op=on?null:.5,cx=s.x,cy=s.y,rot=+s.rot||0;
  /* el dibujo gira alrededor de su centro; la etiqueta de 240 V y el número se quedan derechos */
  var gg=rot?el(g,"g",{transform:"rotate("+r1(rot)+" "+cx+" "+cy+")"}):g;
  switch(s.t){
    case "t240":outlet(gg,cx,cy,op);tx(g,cx,cy+22,"240 V",{size:10.5,fill:RED,op:on?.9:.5,anchor:"middle",jit:.3});break;
    case "luz":light(gg,cx,cy,s.r||13,op);break;
    case "sw":swc(gg,cx,cy,op);break;
    case "tab":panelSym(gg,cx,cy,op);break;
    default:
      if(SYMX[s.t]){xShape(gg,s.t,cx,cy,op);xLabels(g,s.t,cx,cy,op,1);if(SYMX[s.t].mot)motDecor(g,s,cx,cy,op)}
      else outlet(gg,cx,cy,op);
  }
  if(!on)scrib(g,cx,cy);
  var tg=s.tg||symTg0(s.t);
  tagTx(g,cx+tg[0],cy+tg[1],refs[s.id],tg[2]);
}
function symRange(t,refs){
  var l=S.syms.filter(function(s){return s.on!==0&&s.t===t});if(!l.length)return"";
  var a=refs[l[0].id],b=refs[l[l.length-1].id];return l.length>1?a+"–"+b:a;
}
function drawLegend(g,refs){
  var c={t120:0,t240:0,luz:0,sw:0,tab:0},off=S.syms.filter(function(s){return s.on===0});
  S.syms.forEach(function(s){if(s.on!==0)c[s.t]=(c[s.t]||0)+1});
  var oy=PH-1100;   // la leyenda va abajo: en una hoja más alta o más baja que la carta se corre igual
  tx(g,108,846+oy,"Leyenda",{size:30,cls:"hand",jit:.4});
  ln(g,108,856+oy,222,855+oy,INK,1.8,{amp:.6});
  var rows=[];
  if(c.luz)rows.push([function(g,x,y){light(g,x,y,12)},"Luminaria de techo",c.luz,symRange("luz",refs),"Luminaria de techo"]);
  if(c.t120)rows.push([function(g,x,y){outlet(g,x,y)},"Tomacorriente doble 120 V",c.t120,symRange("t120",refs),"Tomacorriente 120 V"]);
  if(c.t240)rows.push([function(g,x,y){outlet(g,x,y)},"Tomacorriente 240 V",c.t240,symRange("t240",refs),"Tomacorriente 240 V"]);
  if(c.sw)rows.push([function(g,x,y){swc(g,x,y,null,1.8,1.15)},"Interruptor sencillo",c.sw,symRange("sw",refs),"Interruptor sencillo"]);
  if(c.tab)rows.push([function(g,x,y){panelSym(g,x,y)},"Tablero (centro de carga)",c.tab,symRange("tab",refs),"Tablero"]);
  XSYM_ORDER.forEach(function(t){
    if(c[t])rows.push([function(gs,x,y,k,gt,ax,ay){xShape(gs,t,x,y);xLabels(gt,t,ax,ay,null,k)},SYMX[t].leg,c[t],symRange(t,refs),SYMX[t].n]);
  });
  if(S.par&&S.par.bx){
    var cj=cajasCuenta();
    CAJ_LEG.forEach(function(q){if(cj[q[0]])rows.push([function(gs,x,y){cajaShape(gs,q[0],x,y,null,.62)},q[1],cj[q[0]],"",q[2]]);});
  }
  var wk={};S.wins.forEach(function(v){wk[winKind(v)]=(wk[winKind(v)]||0)+1});
  WIN_KINDS.forEach(function(q){if(wk[q[0]])rows.push([function(g,x,y){winLegendGlyph(g,q[0],x,y)},q[1],wk[q[0]],"",q[1]])});
  pipeLegendRows().forEach(function(q){rows.push(q)});
  if(off.length)rows.push([function(g,x,y){outlet(g,x,y,.5);scrib(g,x,y)},"Símbolo tachado (no contado)",off.length,refs[off[0].id]+(off.length>1?"–"+refs[off[off.length-1].id]:""),"Símbolo tachado"]);
  /* con pocas filas se ve como siempre; con muchas se juntan y los dibujos se achican; si aun así no caben, el resto va a la Lista */
  var step=rows.length>5?29:34,sc=1,fs=16.5,cs=19,rs=12.5,cols=1,rpc=rows.length;
  if(rows.length>12){
    /* muchos tipos: dos columnas, sin los números de cada uno (están en el plano y en la Lista) */
    cols=2;
    if(rows.length>24){var more=rows.length-23;rows=rows.slice(0,23);rows.push([null,"… y "+more+" tipos más (ver la Lista)",null,"","… y "+more+" más (ver la Lista)"])}
    rpc=Math.ceil(rows.length/2);
    step=Math.min(26,Math.max(17,Math.floor(196/Math.max(1,rpc-1))));
    sc=step/29;fs=step>=21?12.5:11.5;cs=step>=21?15:13;rs=0;
  }else if(rows.length>7){
    step=Math.min(29,Math.max(17,Math.floor(196/(rows.length-1))));
    sc=step>=29?1:step/29;fs=step>=26?15.5:(step>=21?13.5:12);cs=step>=21?16:13;rs=step>=21?11.5:10.5;
  }
  rows.forEach(function(r,i){
    var col=cols===2?Math.floor(i/rpc):0,k0=cols===2?i%rpc:i,x0=col?312:108;
    var yy=890+oy+k0*step,ax=cols===2?x0+22:132,ay=yy-5;
    if(r[0]){
      if(sc<1){var gs=el(g,"g",{transform:"translate("+ax+" "+ay+") scale("+sc.toFixed(3)+")"});r[0](gs,0,0,sc,g,ax,ay)}
      else r[0](g,ax,ay,1,g,ax,ay);
    }
    tx(g,cols===2?x0+50:170,yy,cols===2?r[4]:r[1],{size:fs});
    if(r[2]!=null)tx(g,cols===2?x0+192:430,yy,String(r[2]),{size:cs,anchor:"end"});
    if(rs&&r[3])tx(g,438,yy,r[3],{size:rs,fill:RED});
  });
}
/* hoja 1 completa (la usan la pantalla y el PDF) */
function drawPlan(g,screen){
  if(detAct()){detLamina(g,screen);return}       // una hoja de detalle: su lámina se arma sola con lo de su nivel
  /* con foto de fondo, en pantalla el papel y la foto van aparte (gBg, debajo); al exportar, la foto sale solo si se activó */
  if(!(screen&&fondoVisible()))el(g,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
  if(!screen)fondoDraw(g);
  paperLines(g);
  drawGrid(g,screen);
  var refs=computeRefs();
  var glr=layer("room");if(glr)drawRoomsTint(glr,screen);
  if(screen&&!DET_RECORTE)lzDraw(g);           // el mapa de luz, si está a la vista (luz.js)
  if(terrAny()){var glt=layer("ter");if(glt)drawTerr(glt)}          // el terreno va debajo de todo
  /* en pantalla las capas ocultas no se dibujan y las bloqueadas se ven tenues; al exportar sale todo completo */
  function layer(k){
    if(!screen)return g;
    if(LAY.hide[k])return null;
    return LAY.lock[k]?el(g,"g",{opacity:.4}):g;
  }
  /* capas propias (grupos con nombre): en pantalla, lo de un grupo oculto no se dibuja y lo de uno bloqueado se ve tenue */
  var gdim={};
  function split(list){
    if(!screen||!(Object.keys(LAY.grp).length||lyrAny()))return{show:list,dim:[]};
    var show=[],dim=[];
    list.forEach(function(o){var r=objFlag(o);if(!r)show.push(o);else if(!r.h)dim.push(o)});
    return{show:show,dim:dim};
  }
  function dimOf(gl,key){
    if(gl.getAttribute("opacity"))return gl;   // la capa entera ya está tenue
    return gdim[key]||(gdim[key]=el(gl,"g",{opacity:.4}));
  }
  function each(gl,key,list,fn){
    var sp=split(list);
    sp.show.forEach(function(o){fn(gl,o)});
    if(sp.dim.length){var gd=dimOf(gl,key);sp.dim.forEach(function(o){fn(gd,o)})}
  }
  hshDraw(g,screen,refs,layer,each);       // piezas de otras hojas que se ven también en esta: debajo de todo lo de esta hoja
  var gl=layer("wall");
  if(gl){
    var sw=split(S.walls);
    drawWalls(gl,sw.show);
    if(sw.dim.length)drawWalls(dimOf(gl,"wall"),sw.dim);
    if(screen&&LAY.fr&&!DET_RECORTE)framePlantaDraw(gl);      // «Frame en el plano» (panel Capas)
  }
  gl=layer("win");if(gl)each(el(gl,"g",{class:"wfine"}),"win",S.wins,function(q,v){srand(hashStr(v.id));drawWin(q,v)});
  gl=layer("obj");
  if(gl){
    var so=split(objsList());
    drawObjs(el(gl,"g",{class:"wfine"}),so.show);
    if(so.dim.length)drawObjs(el(dimOf(gl,"obj"),"g",{class:"wfine"}),so.dim);
  }
  if(S.pipes&&S.pipes.length)PIPE_K.forEach(function(P){gl=layer("tub"+P.k);if(gl)drawPipes(gl,P.k)});
  gl=layer("dim");if(gl)each(gl,"dim",S.dims.filter(function(d){return!d.ar}),function(q,d){srand(hashStr(d.id));drawDim(q,d)});
  gl=layer("room");if(gl)drawRoomLabels(gl,screen);
  if(screen&&!DET_RECORTE)lzDrawTxt(g);
  if(terrAny()){gl=layer("ter");if(gl)drawTerrLabels(gl)}
  gl=layer("txt");if(gl)each(gl,"txt",S.txts.filter(function(t){return!t.ch}),function(q,t){drawText(q,t)});
  gl=DET_RECORTE?null:layer("tit");if(gl)each(gl,"tit",S.txts.filter(function(t){return t.ch}),function(q,t){drawText(q,t)});      // el título, subtítulo, notas y firma de la hoja
  gl=layer("rec");if(gl)drawRecorrido(gl,screen);
  gl=layer("box");if(gl){var sc=split(S.syms);drawCajas(gl,sc.show,screen);if(sc.dim.length)drawCajas(dimOf(gl,"cajas"),sc.dim,screen)}
  gl=layer("sym");if(gl)each(gl,"sym",S.syms.filter(function(s){return symLay(s.t)==="sym"}),function(q,s){symDraw(q,s,refs,screen)});
  gl=layer("box");if(gl)each(gl,"symbox",S.syms.filter(function(s){return symLay(s.t)==="box"}),function(q,s){symDraw(q,s,refs,screen)});
  /* las flechas van encima de todo, para señalar cualquier cosa */
  gl=layer("fle");if(gl&&arAny())each(gl,"fle",S.dims.filter(arIs),function(q,d){srand(hashStr(d.id));drawArrow(q,d)});
  if(screen&&!MOSQ){drawLinkMode(g);drawOrden(g);drawDuc(g)}
  if(screen&&showNums&&!MOSQ)drawNums(g);
  if(!DET_RECORTE){srand(4242);drawLegend(g,refs);drawHojaTag(g);drawMarks(g)}
  if(screen&&!MOSQ)snHost(g,refs);      // al final: las burbujas de los símbolos que no caben van encima de todo
}
/* arriba a la derecha: con varias hojas, el nombre de la hoja; y siempre a qué escala sale, para saber con qué lado del escalímetro
   medir en el papel (las hojas de detalle no: sus vistas se acomodan solas) */
function drawHojaTag(g){
  var varias=!!S.hojas&&S.hojas.length>1,esc=!detAct()&&S.ppm>0?"escala "+escTxt():"";
  if(!varias){if(esc){srand(hashStr("escala"));tx(g,PW-36,100,esc,{size:15,anchor:"end",jit:.3})}return}
  var nm=S.hojas[S.cur].n,sz=nm.length>16?24:30;
  srand(hashStr("hoja"+S.hojas[S.cur].id));
  tx(g,PW-36,74,nm,{size:sz,cls:"hand",anchor:"end",jit:.4,fill:INK});
  tx(g,PW-36,100,"hoja "+(S.cur+1)+" de "+S.hojas.length+(esc?" · "+esc:""),{size:15,anchor:"end",jit:.3});
}
