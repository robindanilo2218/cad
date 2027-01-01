/* ================= VALOR ESCRITO AL TRAZAR O PONER =================
   En el ordenador: se traza o se pone algo, se escribe el valor (4.5, 150cm, 12' 6", 3x4) y Enter, y queda con ese valor.
   Qué es «el valor» depende de la pieza:
   · pared, tubo, medida y flecha: el largo, desde el primer punto y en la misma dirección
   · puerta y ventana: el ancho (queda donde la pusiste)
   · mueble y gradas: el ancho, o ancho por largo con «3x4» (en las gradas, el largo y el ancho, como en su tarjeta)
   · símbolo (toma, luz, interruptor, tablero…): la altura a la que se monta
   Se puede escribir
   · con el botón todavía apretado («drag», pared, tubo, medida y flecha): la punta sigue al ratón en la dirección, pero con el largo escrito;
     Enter la deja puesta (igual que soltar)
   · o justo después de soltar o poner («fresh»): cambia lo que se acaba de poner, en un solo paso de Deshacer
   · o después de un arrastre muy corto (de 3 a 12 px, que no alcanza para poner una pared): solo marca la dirección y el valor la pone («pending»)
   Esc cancela lo escrito y Retroceso borra. Vale mientras no se toque otra cosa (otro clic, otra herramienta, otro cambio en el plano).
   Un número empieza lo escrito solo si hay algo a lo que ponerle valor; si no, el 0 sigue siendo «Ver todo» y las letras, herramientas. */
var LG={on:0,mode:"",txt:"",m:null,m2:null,ux:1,uy:0,fit:1,fresh:null},LG_MIN=12,LG_UN={m:1,mm:1,c:1,cm:1,f:1,ft:1,i:1,in:1};

function lgLin(k){return k==="wall"||k==="pipe"||k==="dim"||k==="arrow"}
/* la pieza que se acaba de poner (o null si ya no está) */
function lgPiece(f){
  switch(f.kind){
    case"wall":return byId(S.walls,f.id);
    case"pipe":return byId(S.pipes||[],f.id);
    case"dim":case"arrow":return byId(S.dims,f.id);
    case"win":return byId(S.wins,f.id);
    case"obj":return byId(S.objs||[],f.id);
    case"sym":return byId(S.syms,f.id);
  }
  return null;
}
/* ¿hay a qué ponerle el valor? «drag» (se está trazando), «fresh» (lo último que se puso o se marcó) o "" */
function lgCtx(){
  var f=LG.fresh;
  if(drag){
    if((drag.kind==="newwall"||drag.kind==="newpipe"||drag.kind==="newdim")&&drag.b&&dist(drag.a.x,drag.a.y,drag.b.x,drag.b.y)>=3)return"drag";
    return"";
  }
  if(f&&f.snap===hist[hi]&&f.tool===String(TOOL)&&(f.pending||lgPiece(f)))return"fresh";
  return"";
}
/* lo que se escribe, según la herramienta: la ayuda lo avisa solo con ratón y pantalla ancha (un teléfono o una tableta solo con el dedo no trae teclado) */
function lgFine(){return dockWide()&&!!(window.matchMedia&&window.matchMedia("(any-pointer:fine)").matches)}
function lgTail(k){
  k=String(k);
  if(k==="wall"||k==="dim"||k==="arrow"||k.indexOf("pipe:")===0)return"Escribe el largo y Enter.";
  if(k==="door"||k==="win")return"Después escribe el ancho y Enter.";
  if(TOOLLAYER[k]==="sym"||SYMX[k])return"Después escribe la altura y Enter.";
  if(k==="o:gra")return"Después escribe el largo (o «4x1») y Enter.";
  if(k.indexOf("o:")===0)return"Después escribe el ancho (o «3x4») y Enter.";
  return"";
}
/* la ayuda de la herramienta con, si hay teclado, lo que se puede escribir después */
function lgPlus(k,t){
  var s;
  if(t&&lgFine()){s=lgTail(k);if(s)t+=(/\.$/.test(t)?" ":". ")+s}
  return t;
}
function lgHint(k){return lgPlus(k,HINTS[k]||"")}
function lgOpen(ctx){
  var q;
  LG.on=1;LG.mode=ctx;LG.txt="";LG.m=null;LG.m2=null;LG.fit=1;
  if(ctx==="drag"){
    q=drag.q0||drag.b;
    var dx=q.x-drag.a.x,dy=q.y-drag.a.y,L=Math.hypot(dx,dy)||1;
    LG.ux=dx/L;LG.uy=dy/L;
  }else if(LG.fresh.ux!=null){LG.ux=LG.fresh.ux;LG.uy=LG.fresh.uy}
  setHint(lgNom(ctx==="fresh"?LG.fresh:null)+": Enter lo pone · Retroceso borra · Esc cancela");
}
/* cómo se llama lo que se escribe, según la pieza */
function lgNom(f){
  var K=f?f.kind:"wall";
  return lgLin(K)||lgGra(f)?"Largo escrito":(K==="sym"?"Altura escrita":"Ancho escrito");
}
function lgOff(){LG.on=0;LG.txt="";LG.m=null;LG.m2=null;LG.fit=1;setHint(lgHint(TOOL))}
function lgClose(){if(!LG.on)return;lgOff();renderOverlay()}
/* otro clic, otra herramienta o cualquier otro cambio: ya no hay a qué ponerle el valor */
function lgReset(quiet){
  var was=LG.on;
  LG.fresh=null;
  if(was){LG.on=0;LG.txt="";LG.m=null;LG.m2=null;LG.fit=1;if(!quiet){setHint(lgHint(TOOL));renderOverlay()}}
}
/* se soltó el botón: lo escrito ya quedó puesto en el trazo */
function lgRelease(){if(LG.on&&LG.mode==="drag")lgOff()}

/* mientras se arrastra: recuerda a dónde iría el ratón y, con algo escrito, deja la punta a ese largo del primer punto */
function lgFollow(d){d.q0=d.b;lgAim(d)}
function lgAim(d){
  if(!(LG.on&&LG.mode==="drag")||!d.b)return;
  var q=d.q0||d.b,dx=q.x-d.a.x,dy=q.y-d.a.y,L=Math.hypot(dx,dy),L2,bx,by;
  if(L>.5){LG.ux=dx/L;LG.uy=dy/L}
  LG.fit=1;
  if(!(LG.m>0)){d.b=q;return}
  L2=LG.m*S.ppm;bx=lgR2(d.a.x+LG.ux*L2);by=lgR2(d.a.y+LG.uy*L2);
  if(!lgFits(bx,by,d.a.x,d.a.y)){LG.fit=0;d.b=q;return}
  d.b={x:bx,y:by};
}
function lgR2(v){return Math.round(v*100)/100}
function lgFits(x,y,ax,ay){return x>=2&&y>=2&&x<=PW-2&&y<=PH-2||hjCabe(hjRect(ax,ay,x,y))}   // si no, que el tramo quepa en una hoja más grande

/* lo que dice la cápsula: lo escrito y lo que resulta */
function lgEq(){
  var f=LG.mode==="fresh"?LG.fresh:null,K=f?f.kind:"wall",p=LG.m;
  if(p==null)return" = ?";
  if(lgLin(K))return LG.fit?" = "+lenText(p*S.ppm):" = no cabe en la hoja";
  if(K==="win")return" = ancho "+lenText(p*S.ppm);
  if(K==="sym")return" = altura "+lenTextM(p);
  if(LG.m2!=null)return" = "+lenText(p*S.ppm)+" × "+lenText(LG.m2*S.ppm);
  return" = "+(lgGra(f)?"largo ":"ancho ")+lenText(p*S.ppm);
}
function lgGra(f){var o=f&&f.kind==="obj"?byId(S.objs||[],f.id):null;return!!(o&&o.t==="gra")}
function lgPillTxt(){return LG.txt+"▍"+lgEq()}
function lgTxt(def){return LG.on&&LG.mode==="drag"?lgPillTxt():def}
/* dónde se dibuja la cápsula de una pieza puesta (sin chocar con la de las medidas de un mueble, que ya está arriba) */
function lgAnchor(f,k){
  var o=lgPiece(f),s,cn;
  if(!o)return null;
  if(f.kind==="win"){s=winSpan(o);return s?{x:(s.x1+s.x2)/2,y:(s.y1+s.y2)/2-26/k}:null}
  if(f.kind==="obj"){cn=obCorners(o,3);return{x:(cn[0][0]+cn[2][0])/2,y:Math.min(cn[0][1],cn[1][1],cn[2][1],cn[3][1])-40/k}}
  return{x:o.x,y:o.y-26/k};
}
/* lo recién puesto, con el valor escrito: la línea de rayas y su cápsula; con un arrastre corto, la dirección marcada y a la espera del largo */
function lgGhost(g,k){
  var f=LG.fresh,on=LG.on&&LG.mode==="fresh",L,bx,by,ok,a;
  if(!f||lgCtx()!=="fresh"||!(on||f.pending))return;
  if(lgLin(f.kind)){
    if(!on){      // solo la dirección: un tramo corto de rayas y el aviso
      el(g,"line",{x1:f.ax,y1:f.ay,x2:f.ax+f.ux*52/k,y2:f.ay+f.uy*52/k,stroke:SELC,"stroke-width":2.4/k,"stroke-dasharray":(6/k)+" "+(4/k),"stroke-linecap":"round","stroke-opacity":.8});
      aroPunta(g,f.ax,f.ay,8/k,1/k);
      pill(g,f.ax+f.ux*26/k,f.ay+f.uy*26/k-18/k,"Escribe el largo");
      return;
    }
    L=LG.m>0?LG.m*S.ppm:0;bx=f.ax+f.ux*L;by=f.ay+f.uy*L;ok=L>0&&LG.fit;
    if(ok){
      el(g,"line",{x1:f.ax,y1:f.ay,x2:bx,y2:by,stroke:SELC,"stroke-width":2.4/k,"stroke-dasharray":(7/k)+" "+(4/k),"stroke-linecap":"round"});
      aroPunta(g,f.ax,f.ay,8/k,1/k);aroPunta(g,bx,by,8/k,1/k);
    }
    pill(g,ok?(f.ax+bx)/2:f.ax,(ok?(f.ay+by)/2:f.ay)-18/k,lgPillTxt());
    return;
  }
  a=lgAnchor(f,k);
  if(a)pill(g,a.x,a.y,lgPillTxt());
}

/* se acaba de poner (o marcar) algo: queda listo para ponerle el valor con solo escribirlo */
function lgSet(f){f.snap=hist[hi];f.tool=String(TOOL);LG.fresh=f}
function lgFreshWall(id,antes){
  var w=id&&!antes[id]?byId(S.walls,id):null,A,B,L;
  LG.fresh=null;
  if(!w)return;
  A=S.nodes[w.a];B=S.nodes[w.b];
  if(!A||!B)return;
  L=Math.hypot(B.x-A.x,B.y-A.y);if(L<1)return;
  lgSet({kind:"wall",id:id,ax:A.x,ay:A.y,ux:(B.x-A.x)/L,uy:(B.y-A.y)/L});
}
function lgFreshLine(kind,o){
  var L=o?Math.hypot(o.x2-o.x1,o.y2-o.y1):0;
  LG.fresh=null;
  if(L<1)return;
  lgSet({kind:kind,id:o.id,ax:o.x1,ay:o.y1,ux:(o.x2-o.x1)/L,uy:(o.y2-o.y1)/L});
}
function lgFreshPipe(o){lgFreshLine("pipe",o)}
function lgFreshDim(o){lgFreshLine(o.ar?"arrow":"dim",o)}
function lgFreshWin(v){LG.fresh=null;if(v)lgSet({kind:"win",id:v.id})}
function lgFreshObj(o){LG.fresh=null;if(o)lgSet({kind:"obj",id:o.id})}
function lgFreshSym(s){LG.fresh=null;if(s)lgSet({kind:"sym",id:s.id})}
/* un arrastre muy corto (no alcanza para poner la pared, el tubo o la medida): solo marca desde dónde y hacia dónde; el largo escrito la pone */
function lgPending(kind,a,b,pk){
  var L=Math.hypot(b.x-a.x,b.y-a.y);
  LG.fresh=null;
  if(L<3||!lgFine())return;      // sin teclado (teléfono o tableta con el dedo) no hay a quién esperarle el valor
  lgSet({kind:kind,pending:1,ax:a.x,ay:a.y,ux:(b.x-a.x)/L,uy:(b.y-a.y)/L,pk:pk});
  renderOverlay();
}

/* true si la tecla era del valor escrito (la llama tkKey, con el plano a la vista y sin escribir en un campo) */
function lgKey(e){
  var k=e.key,ctx;
  if(e.ctrlKey||e.metaKey||e.altKey||typeof k!=="string")return false;
  ctx=lgCtx();
  if(LG.on&&!ctx){lgClose();return false}
  if(!LG.on){
    if(!ctx)return false;
    if(k==="Enter"){if(!e.repeat)lgAccept(ctx);return true}      // Enter sin escribir nada: la pieza queda como está y termina
    if(!/^[0-9.,]$/.test(k))return false;
    lgOpen(ctx);
  }else{
    if(k==="Enter"){if(!e.repeat)lgEnter();return true}
    if(k==="Escape"){lgCancel(1);return true}
    if(k==="Backspace"){
      LG.txt=LG.txt.slice(0,-1);
      if(!LG.txt)lgCancel();else lgUpdate();
      return true;
    }
    k=k.toLowerCase();
    /* una letra solo entra si sigue formando una unidad (m, cm, mm, ft, in); un espacio solo en pies y pulgadas («12 6»); la «x» solo
       entre dos medidas de un mueble; lo demás lo atiende quien le toque (una letra de herramienta, Espacio…) y cambiar de herramienta cierra lo escrito */
    if(k===" "){
      if(!/^(fi|ft|in)$/.test(unKey()))return false;
      if(/\s$/.test(LG.txt))return true;
    }else if(k==="x"||k==="*"||k==="×"){
      if(!(LG.mode==="fresh"&&LG.fresh.kind==="obj")||/x/.test(LG.txt))return false;
      k="x";
    }else if(/^[a-z]$/.test(k)){
      if(!LG_UN[LG.txt.match(/[a-z]*$/)[0]+k])return false;
    }else if(!/^[0-9.,'"\/]$/.test(k))return false;
  }
  LG.txt+=k;
  lgUpdate();
  return true;
}
/* Enter sin escribir nada: la pieza queda como la diste y termina (con el botón apretado, donde está el ratón, igual que soltar) */
function lgAccept(ctx){
  var f;
  if(ctx==="drag"){lgOff();if(down)down.moved=true;onUp()}
  f=LG.fresh;
  if(f&&f.pending){toast("Muy corta: escribe el largo, o arrastra un poco más");return}      // un arrastre tan corto no pone nada
  lgFinish();
}
/* termina: ya no se le escribe valor a lo último que se puso y la herramienta suelta (lo puesto se queda, y elegido si lo estaba) */
function lgFinish(){
  var t=String(TOOL);
  lgOff();LG.fresh=null;
  if(t!=="select"&&t!=="multi")setTool("select");
  else toast("Listo");
  renderOverlay();
}
function lgParse(t){var m=parseLen(t);return m!=null?m:null}
function lgUpdate(){
  var K=LG.mode==="fresh"?LG.fresh.kind:"wall",t=LG.txt.replace(/[.,\s]+$/,""),a,m=null,m2=null,f=LG.fresh;
  if(K==="obj"&&t.indexOf("x")>=0){
    a=t.split("x");
    m=a[0]?lgParse(a[0].replace(/[.,\s]+$/,"")):null;
    if(a[1]!=null&&a[1].replace(/[\s.,]/g,"")){m2=lgParse(a[1].replace(/[.,\s]+$/,""));if(m2==null||!(m2>0))m=null}
  }else if(t)m=lgParse(t);
  LG.m=(m!=null&&(m>0||(K==="sym"&&m===0)))?m:null;
  LG.m2=LG.m!=null&&m2>0?m2:null;
  LG.fit=1;
  if(LG.mode==="drag"&&drag)lgAim(drag);
  else if(f&&lgLin(K)&&LG.m>0)LG.fit=lgFits(f.ax+f.ux*LG.m*S.ppm,f.ay+f.uy*LG.m*S.ppm,f.ax,f.ay)?1:0;
  renderOverlay();
}
/* Retroceso hasta vaciar (se queda lo marcado) o Esc (con drop, también suelta lo marcado: la próxima vez el 0 vuelve a ser «Ver todo») */
function lgCancel(drop){
  if(!LG.on)return;
  var d=LG.mode==="drag"?drag:null;
  lgOff();
  if(d&&d.q0)d.b=d.q0;      // la punta vuelve a seguir al ratón
  else if(drop)LG.fresh=null;
  renderOverlay();
}
function lgEnter(){
  var f=LG.fresh,K=LG.mode==="fresh"?f.kind:"wall",m=LG.m,L=m>0?m*S.ppm:0;
  if(m==null||(!(m>0)&&K!=="sym")){toast("Escribe "+(K==="sym"?"la altura":(lgLin(K)?"un largo":"el ancho"))+", por ejemplo "+(K==="sym"?lenTextM(.4):unEjemplo()));return}
  if(LG.mode==="drag"){
    if(L<LG_MIN){toast("Esa medida es muy corta");return}
    if(!drag||!drag.b||!LG.fit){toast("No cabe en la hoja a esta escala");return}
    lgOff();
    if(down)down.moved=true;
    onUp();            // lo mismo que soltar el botón: pone la pieza con ese largo (y queda lista para cambiarle el largo otra vez)
    return;
  }
  lgApply(f,m,LG.m2);
}
/* cambia lo que se acaba de poner (o lo pone, si era un arrastre corto): el primer punto y la dirección se quedan; es un solo paso de Deshacer */
function lgApply(f,m,m2){
  var K=f.kind,L=m*S.ppm,bx,by,o,A,B,ox,oy,nid,que,msg,s,vv,L2,cur;
  if(f.pending){
    if(L<LG_MIN){toast("Esa medida es muy corta");return false}
    return lgApplyNew(f,m);
  }
  o=lgPiece(f);if(!o)return false;
  if(lgLin(K)){
    if(L<LG_MIN){toast("Esa medida es muy corta");return false}
    bx=lgR2(f.ax+f.ux*L);by=lgR2(f.ay+f.uy*L);
    if(!lgFits(bx,by,f.ax,f.ay)){toast("No cabe en la hoja a esta escala");return false}
    if(K==="wall"){
      A=S.nodes[o.a];B=S.nodes[o.b];if(!A||!B)return false;
      cur=Math.hypot(B.x-A.x,B.y-A.y);
    }else cur=Math.hypot(o.x2-o.x1,o.y2-o.y1);
    if(Math.abs(cur-L)<.06){lgOff();renderOverlay();toast("Ya mide "+lenText(L));return true}
    if(K==="wall"){
      ox=B.x;oy=B.y;
      deleteWall(f.id);      // se pone otra, para no mover las puntas que comparte con otras paredes
      nid=addWall(f.ax,f.ay,bx,by);
      if(!nid){f.id=addWall(f.ax,f.ay,ox,oy);lgOff();renderOverlay();toast("Esa medida no se puede poner");return false}      // la punta cae sobre el mismo punto: queda como estaba
      f.id=nid;que="Pared";
    }else if(K==="pipe"){setPipeLen(o,m);que="Tubo"}
    else{o.x2=r1(bx);o.y2=r1(by);if(K==="dim")o.s=dimRelabel(o);que=K==="dim"?"Medida":"Flecha"}
    msg=que+" de "+lenText(L);
  }else if(K==="win"){
    s=winSpan(o);if(!s)return false;
    if(L<6){toast("Esa medida es muy corta");return false}
    if(L>s.L){toast("No cabe: esa pared mide "+lenText(s.L));return false}
    vv=winVals(o);
    setWinVals(o,vv.from+vv.len/2-L/2,L);      // el ancho cambia y el centro se queda, igual que en su tarjeta
    msg=winKindName(o)+" de "+lenText(L)+" de ancho";
  }else if(K==="obj"){
    L2=m2!=null?m2*S.ppm:null;
    if(L<5||(L2!=null&&L2<5)){toast("Esa medida es muy corta");return false}
    if(L>3000||(L2!=null&&L2>3000)){toast("No cabe en la hoja a esta escala");return false}
    o.w=r1(L);if(L2!=null)o.h=r1(L2);
    msg=L2!=null?"Medidas "+lenText(L)+" × "+lenText(L2):(lgGra(f)?"Largo ":"Ancho ")+lenText(L);
  }else if(K==="sym"){
    if(m>6){toast("Esa altura es demasiado alta (hasta "+lenTextM(6)+")");return false}
    symSetAltura(o,m);
    msg="Altura "+lenTextM(m);
  }else return false;
  lgOff();
  var hj=lgLin(K)?hjSiSeSale(bx,by):null;
  if(hj){f.ax=lgR2(f.ax+hj.dx);f.ay=lgR2(f.ay+hj.dy);msg+=hjDicho(hj)}
  if(hi>0&&hist[hi]===f.snap){hist=hist.slice(0,hi);hi--}      // un solo paso de Deshacer: ponerlo y escribirle el valor
  commit();
  f.snap=hist[hi];
  renderOverlay();
  toast(msg,"Deshacer",undo);
  return true;
}
/* un arrastre corto no puso nada: el largo escrito pone la pared, el tubo, la medida o la flecha desde el primer punto y hacia donde se marcó */
function lgApplyNew(f,m){
  var K=f.kind,L=m*S.ppm,bx=lgR2(f.ax+f.ux*L),by=lgR2(f.ay+f.uy*L),a={x:f.ax,y:f.ay},b={x:bx,y:by},id,po,dm,antes={};
  if(!lgFits(bx,by,f.ax,f.ay)){toast("No cabe en la hoja a esta escala");return false}
  if(K==="wall"){
    S.walls.forEach(function(w){antes[w.id]=1});
    id=addWall(a.x,a.y,b.x,b.y);
    if(!id){toast("Esa medida no se puede poner");return false}
    lgOff();var hj=hjSiSeSale(bx,by);commit();lgFreshWall(id,antes);
    toast("Pared agregada ("+lenText(L)+")"+hjDicho(hj),"Deshacer",undo);
  }else if(K==="pipe"){
    po=pipeAdd(f.pk,a,b);
    if(!po){toast("Ya hay "+PIPE_MAX+" tramos de tubería: no caben más");return false}
    lgOff();var hp=hjSiSeSale(bx,by);commit();lgFreshPipe(po);
    toast("Tubo agregado ("+lenText(L)+" · "+pipeDiaTxt(po.d)+")"+hjDicho(hp),"Deshacer",undo);
  }else{
    dm=K==="arrow"?arNew(a,b):{id:newId("d"),x1:a.x,y1:a.y,x2:b.x,y2:b.y,s:lenText(L),sz:16};
    S.dims.push(dm);TOOL="select";setTool("select");lgOff();var hd=hjSiSeSale(bx,by);commit();selectObj({kind:"dim",id:dm.id});lgFreshDim(dm);hjDicho(hd);
  }
  renderOverlay();
  return true;
}
/* el entorno: al hacer clic fuera del plano o ir a un campo, lo escrito ya no vale */
function lgInit(){
  document.addEventListener("pointerdown",function(e){if((LG.on||LG.fresh)&&!stage.contains(e.target))lgReset()},true);
  document.addEventListener("focusin",function(e){var t=e.target,tg=t&&t.tagName;if(LG.on&&(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"))lgClose()},true);
}
