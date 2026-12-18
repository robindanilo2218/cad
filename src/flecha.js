/* ================= FLECHAS DIBUJADAS A MANO =================
   Una flecha es una «medida» con la marca ar:1: así se mueve, se duplica, se agrupa, se guarda, sale en el PDF y viaja en las
   copias de hoja y en los machotes igual que las medidas; pero no mide nada: no entra en las tablas de medidas, ni en la
   escala, ni en el cambio de unidades. Tiene su propia capa («Flechas») y se dibuja encima de todo.
   Campos: x1,y1 de dónde sale · x2,y2 a dónde apunta · sh forma (sin campo = recta, "c" curva, "o" onda) ·
   cv cuánto se dobla, como fracción de su largo y con signo (de qué lado); así la forma sigue al estirarla o escalarla ·
   hd puntas (1 al final, que es lo de siempre; 2 en las dos; 0 ninguna) · w grosor · ac color · s nota · sz tamaño de la nota. */
var AR_COLS=[["vd","Verde","#17a64f"],["rj","Rojo","#d3202f"],["az","Azul","#1f2fc2"],["nj","Naranja","#ee7b00"],["mo","Morado","#8e24aa"],["tu","Turquesa","#00838f"],["rs","Rosa","#d81b8a"],["ng","Negro","#1d2742"]];
var AR_W=[1.6,2.4,3.4,4.8,6.6];
var AR_TH=.2113;                    // en la onda, el punto que se agarra para doblarla: donde más se aparta de la recta
var AR_CV={c:.16,o:.11};            // cuánto se dobla de entrada una curva o una onda
var ARKEY=KEY+"-flecha";
var arLast={sh:"c",cv:.16,w:3.4,hd:1,ac:"vd"};   // cómo salen las flechas nuevas: lo último que elegiste (se guarda en este aparato)

function arColRow(k){for(var i=0;i<AR_COLS.length;i++)if(AR_COLS[i][0]===k)return AR_COLS[i];return null}
function arColKey(d){return arColRow(d&&d.ac)?d.ac:AR_COLS[0][0]}
function arColHex(d){return arColRow(arColKey(d))[2]}
function arSh(d){return d&&(d.sh==="c"||d.sh==="o")?d.sh:"r"}
function arW(d){var w=d?+d.w:0;return w>0&&w<=12?w:3.4}
function arHd(d){return d&&(d.hd===0||d.hd===2)?d.hd:1}
function arIs(d){return!!(d&&d.ar)}
function arAny(){return S.dims.some(arIs)}

/* lo guardado del último estilo, limpio */
function arClean(o){
  var r={sh:"c",cv:AR_CV.c,w:3.4,hd:1,ac:"vd"};
  if(!o||typeof o!=="object")return r;
  if(o.sh==="r"||o.sh==="c"||o.sh==="o")r.sh=o.sh;
  if(typeof o.cv==="number"&&isFinite(o.cv))r.cv=clamp(Math.abs(o.cv),.04,.8);
  if(typeof o.w==="number"&&o.w>0&&o.w<=12)r.w=o.w;
  if(o.hd===0||o.hd===2)r.hd=o.hd;
  if(arColRow(o.ac))r.ac=o.ac;
  return r;
}
try{arLast=arClean(JSON.parse(localStorage.getItem(ARKEY)||"null"))}catch(_){}
function arSave(){try{localStorage.setItem(ARKEY,JSON.stringify(arLast))}catch(_){}}
/* lo que se acaba de elegir en una flecha es lo que traerán las nuevas */
function arRemember(d){
  var c=Math.abs(+d.cv);
  arLast={sh:arSh(d),cv:c>=.04?clamp(c,.04,.8):arLast.cv,w:arW(d),hd:arHd(d),ac:arColKey(d)};
  arSave();
}
function arNew(a,b){
  var o={id:newId("d"),x1:r1(a.x),y1:r1(a.y),x2:r1(b.x),y2:r1(b.y),s:"",sz:16,ar:1,w:arLast.w,ac:arLast.ac};
  if(arLast.sh!=="r"){o.sh=arLast.sh;o.cv=arLast.cv}
  if(arLast.hd!==1)o.hd=arLast.hd;
  return o;
}

/* ---------- la forma: una curva de Bézier con dos puntos de control, uno a un tercio y otro a dos tercios ----------
   Curva: los dos del mismo lado (una «C»). Onda: de lados contrarios (una «S»). cv es cuánto se aparta de la recta el
   punto que se agarra (en el medio de la curva, o en la primera joroba de la onda), como fracción del largo. */
function arGeom(d){
  var dx=d.x2-d.x1,dy=d.y2-d.y1,L=Math.hypot(dx,dy);
  if(!(L>=.5))return null;
  var ux=dx/L,uy=dy/L,nx=-uy,ny=ux,sh=arSh(d),cv=sh==="r"?0:clamp(+d.cv||0,-.8,.8);
  var o=sh==="c"?cv*L/.75:(sh==="o"?cv*L/.2887:0),s2=sh==="o"?-1:1;
  return{L:L,ux:ux,uy:uy,nx:nx,ny:ny,sh:sh,cv:cv,A:{x:d.x1,y:d.y1},B:{x:d.x2,y:d.y2},
    P1:{x:d.x1+ux*L/3+nx*o,y:d.y1+uy*L/3+ny*o},
    P2:{x:d.x1+ux*L*2/3+nx*o*s2,y:d.y1+uy*L*2/3+ny*o*s2}};
}
function arAt(G,t){
  var u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,e=t*t*t;
  return{x:a*G.A.x+b*G.P1.x+c*G.P2.x+e*G.B.x,y:a*G.A.y+b*G.P1.y+c*G.P2.y+e*G.B.y};
}
function arPts(G,n){var a=[],i;for(i=0;i<=n;i++)a.push(arAt(G,i/n));return a}
/* qué tan lejos queda un punto del trazo (de la curva, no de la recta que une sus puntas) */
function arDist(d,p){
  var G=arGeom(d);
  if(!G||G.sh==="r"||!G.cv)return distSeg(p.x,p.y,d.x1,d.y1,d.x2,d.y2).d;
  var q=arPts(G,28),m=1e9,i,e;
  for(i=1;i<q.length;i++){e=distSeg(p.x,p.y,q[i-1].x,q[i-1].y,q[i].x,q[i].y).d;if(e<m)m=e}
  return m;
}
/* la agarradera del medio: sobre la curva, donde se toma para doblarla */
function arBendPt(d){
  var G=arGeom(d);
  if(!G)return{x:(d.x1+d.x2)/2,y:(d.y1+d.y2)/2};
  var t=G.sh==="o"?AR_TH:.5,e=G.cv*G.L;
  return{x:G.A.x+G.ux*G.L*t+G.nx*e,y:G.A.y+G.uy*G.L*t+G.ny*e};
}
/* se arrastra la agarradera hasta p: lo que se aparta de la recta es cuánto se dobla; una recta empieza a doblarse como curva */
function arBendTo(d,p){
  var dx=d.x2-d.x1,dy=d.y2-d.y1,L=Math.hypot(dx,dy);
  if(!(L>=1))return;
  var cv=clamp(((p.x-d.x1)*(-dy)+(p.y-d.y1)*dx)/(L*L),-.8,.8);
  if(Math.abs(cv)<.03){delete d.sh;delete d.cv;return}      // casi recta: queda recta
  if(arSh(d)==="r")d.sh="c";
  d.cv=Math.round(cv*1000)/1000;
}
function arSetShape(d,sh){
  if(sh==="r"){delete d.sh;delete d.cv;return}
  var s=+d.cv<0?-1:1;
  d.sh=sh;d.cv=s*AR_CV[sh];
}
/* al darle la vuelta (la cola pasa a ser la punta) la curva sigue siendo la misma; la onda, como es simétrica, no cambia */
function arFlip(d){
  var x=d.x1,y=d.y1;
  d.x1=d.x2;d.y1=d.y2;d.x2=x;d.y2=y;
  if(d.cv&&arSh(d)==="c")d.cv=-d.cv;
}

/* ---------- la nota: junto a la cola, del lado de atrás (la flecha sale de ella y apunta a la cosa) ---------- */
function arLabelPos(d){
  var G=arGeom(d),sz=d.sz||16;
  if(!G)return{x:d.x1,y:d.y1,an:"middle"};
  var tx_=G.P1.x-G.A.x,ty_=G.P1.y-G.A.y,tl=Math.hypot(tx_,ty_)||1,ux=tx_/tl,uy=ty_/tl;
  if(Math.abs(ux)>=Math.abs(uy))return{x:d.x1-(ux>0?1:-1)*9,y:d.y1+sz*.3,an:ux>0?"end":"start"};
  return uy>0?{x:d.x1,y:d.y1-9,an:"middle"}:{x:d.x1,y:d.y1+9+sz*.8,an:"middle"};
}

/* ---------- el dibujo: un trazo grueso con temblor suave, como de marcador, y una punta de dos rayas ---------- */
function arHead(g,x,y,fx,fy,hl,C,w){
  [1,-1].forEach(function(sg){
    var al=sg*rr(.42,.55),cs=Math.cos(al),sn=Math.sin(al),vx=-fx,vy=-fy,ll=hl*rr(.9,1.1);
    var ex=x+(vx*cs-vy*sn)*ll,ey=y+(vx*sn+vy*cs)*ll;
    pen(g,[[ex,ey],[(x+ex)/2+rr(-.7,.7),(y+ey)/2+rr(-.7,.7)],[x,y]],C,w,.93);
  });
}
function arHeadLen(G,w){return Math.min(clamp(7+w*3.4,9,30),G.L*.5)}
/* hacia dónde apunta el final (o el principio) de la curva */
function arTip(G,end){
  var fx,fy,fl;
  if(end){fx=G.B.x-G.P2.x;fy=G.B.y-G.P2.y}else{fx=G.A.x-G.P1.x;fy=G.A.y-G.P1.y}
  fl=Math.hypot(fx,fy);
  if(fl<.5){fx=end?G.ux:-G.ux;fy=end?G.uy:-G.uy;fl=1}
  return{x:end?G.B.x:G.A.x,y:end?G.B.y:G.A.y,fx:fx/fl,fy:fy/fl};
}
function drawArrow(g,d){
  var G=arGeom(d),C=d.hex||arColHex(d),w=arW(d),hd=arHd(d),i;       // d.hex: solo las flechas que salen solas (no se guarda)
  if(G){
    var base=arPts(G,Math.max(10,Math.min(64,Math.round(G.L/6)))),n=base.length-1,amp=Math.min(1.1,.3+w*.14);
    var p1=rr(0,6.3),p2=rr(0,6.3),dr=rr(-1,1)*amp*.6,pts=[],pts2=[],t,q,o,o2;
    for(i=0;i<=n;i++){
      t=i/n;q=base[i];
      o=(i===0||i===n)?0:amp*(.6*Math.sin(p1+t*G.L/44)+.4*Math.sin(p2+t*G.L/19))+dr*Math.sin(t*Math.PI);
      o2=(i===0||i===n)?0:amp*(.5*Math.sin(p2+t*G.L/31)-.4*Math.sin(p1+t*G.L/17));
      pts.push([q.x+G.nx*o,q.y+G.ny*o]);
      pts2.push([q.x+G.nx*o2,q.y+G.ny*o2]);
    }
    pen(g,pts,C,w,.93);
    pen(g,pts2,C,w*.42,.38);                     // una segunda pasada más fina: el borde del marcador no es parejo
    if(hd!==0){var e=arTip(G,true);arHead(g,e.x,e.y,e.fx,e.fy,arHeadLen(G,w),C,w)}
    if(hd===2){var b=arTip(G,false);arHead(g,b.x,b.y,b.fx,b.fy,arHeadLen(G,w),C,w)}
  }
  if(d.s){var lp=arLabelPos(d);tx(g,lp.x,lp.y,d.s,{anchor:lp.an,size:d.sz||16,fill:C,halo:3,cls:"hand"})}
}

/* ---------- lo que se ve al elegirla ---------- */
function arPathD(G,n){
  return"M"+arPts(G,n).map(function(p){return f1(p.x)+" "+f1(p.y)}).join("L");
}
function arMark(o,multi){
  var G=arGeom(o);if(!G)return;
  el(gOv,"path",{d:arPathD(G,Math.max(8,Math.min(40,Math.round(G.L/8)))),fill:"none",stroke:SELC,"stroke-width":Math.max(8,arW(o)+6),"stroke-opacity":.3,"stroke-linecap":"round","stroke-linejoin":"round"});
}
/* la flecha nueva mientras se arrastra, con el estilo que traerá */
function arPreview(a,b){
  var o=arNew(a,b);
  srand(7);drawArrow(gOv,o);
}

/* para el DXF: la curva en tramos (en metros, con las funciones X e Y de la hoja de medidas), sus puntas y la nota */
function arExport(d,X,Y){
  var G=arGeom(d),r={pts:[],heads:[],s:d.s||"",tx:0,ty:0,just:0};
  if(G){
    var hd=arHd(d),hl=arHeadLen(G,arW(d));
    var head=function(end){
      var T=arTip(G,end);
      [.5,-.5].forEach(function(al){
        var cs=Math.cos(al),sn=Math.sin(al),vx=-T.fx,vy=-T.fy;
        r.heads.push([X(T.x),Y(T.y),X(T.x+(vx*cs-vy*sn)*hl),Y(T.y+(vx*sn+vy*cs)*hl)]);
      });
    };
    arPts(G,Math.max(6,Math.min(40,Math.round(G.L/12)))).forEach(function(p){r.pts.push([X(p.x),Y(p.y)])});
    if(hd!==0)head(true);
    if(hd===2)head(false);
  }
  var lp=arLabelPos(d);
  r.tx=X(lp.x);r.ty=Y(lp.y);r.just=lp.an==="middle"?1:(lp.an==="end"?2:0);
  return r;
}

/* ---------- la barra ---------- */
/* forma, puntas, color y grosor. En la barra de la herramienta (tool) cambian cómo saldrán las nuevas; si no, la flecha elegida.
   Sin rótulos, para que quepa en dos renglones: los botones se explican solos y cada uno dice lo que hace al tocarlo. */
function arStyleRows(box,tool){
  function T(){return tool?arLast:selObj()}
  function done(){
    var c=T();if(!c)return;
    if(tool){arSave();renderInsp();return}
    arRemember(c);commit();render();renderOverlay();renderInsp();
  }
  var cur=T();if(!cur)return;
  var sh=arSh(cur),hd=arHd(cur),ck=arColKey(cur),i,wi=0,bd=1e9;
  var fr=h("div",{class:"dcols ar"});
  [["r","Recta"],["c","Curva"],["o","Onda"]].forEach(function(f){
    fr.appendChild(mkBtn(f[1],"mini"+(sh===f[0]?" on":""),function(){
      var c=T();if(!c)return;
      if(tool){c.sh=f[0];if(f[0]!=="r")c.cv=AR_CV[f[0]]}else arSetShape(c,f[0]);
      done();
    },"Flecha "+f[1].toLowerCase()));
  });
  if(!tool){
    [[1,"→","Punta solo al final"],[2,"↔","Punta en las dos puntas"],[0,"—","Sin punta"]].forEach(function(f,j){
      var b=mkBtn(f[1],"mini"+(hd===f[0]?" on":""),function(){
        var c=T();if(!c)return;
        if(f[0]===1)delete c.hd;else c.hd=f[0];
        done();
      },f[2]);
      if(j===0)b.style.marginLeft="6px";
      fr.appendChild(b);
    });
  }
  box.appendChild(fr);
  var cr=h("div",{class:"dcols ar"});
  AR_COLS.forEach(function(c){
    var b=mkBtn("","sw"+(ck===c[0]?" on":""),function(){
      var q=T();if(!q)return;
      q.ac=c[0];done();
    },"Color "+c[1].toLowerCase());
    b.style.background=c[2];cr.appendChild(b);
  });
  if(!tool){
    var w0=arW(cur);
    for(i=0;i<AR_W.length;i++)if(Math.abs(AR_W[i]-w0)<bd){bd=Math.abs(AR_W[i]-w0);wi=i}
    cr.appendChild(mkBtn("−","sq",function(){var c=T();if(c){c.w=AR_W[Math.max(0,wi-1)];done()}},"Línea más delgada"));
    cr.appendChild(mkBtn("+","sq",function(){var c=T();if(c){c.w=AR_W[Math.min(AR_W.length-1,wi+1)];done()}},"Línea más gruesa"));
  }
  box.appendChild(cr);
}
function arToolInsp(box){
  arStyleRows(box,true);
}
function arrowInspector(box,o){
  var di=h("input",{type:"text",class:"wide","aria-label":"Nota de la flecha",placeholder:"Nota junto a la flecha (opcional)",maxlength:80});
  di.value=o.s||"";inspRefs.text=di;
  di.addEventListener("input",function(){var c=selObj();if(c){c.s=di.value;schedule()}});
  di.addEventListener("change",function(){commit()});
  di.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();di.blur()}});
  box.appendChild(di);
  arStyleRows(box,false);
  box.appendChild(mkBtn("Invertir","mini",function(){var c=selObj();if(c){arFlip(c);commit();render();renderOverlay();renderInsp()}},"Cambiar de lado la punta y la cola"));
  box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer una copia de esta flecha"));
  box.appendChild(adjToggle());
  box.appendChild(mkBtn("Borrar","red",deleteSel));
}
