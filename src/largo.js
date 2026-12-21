/* ================= LARGO ESCRITO =================
   Con Pared, Tubería o Medida, en el ordenador: se arrastra y se escribe el largo (por ejemplo 4.5 y Enter, o 150cm, o 12' 6") y la pieza queda
   de ese largo, en la misma dirección y desde el primer punto. Se puede escribir
   · con el botón todavía apretado («drag»): la punta sigue al ratón en la dirección, pero con el largo escrito; Enter la deja puesta (igual que soltar)
   · o justo después de soltar («fresh», con Pared y Tubería): cambia el largo de la que se acaba de trazar, en un solo paso de Deshacer
   Esc cancela lo escrito y Retroceso borra. Vale mientras no se toque otra cosa (otro clic, otra herramienta, otro cambio en el plano).
   Un número empieza lo escrito solo si hay algo a lo que ponerle largo; si no, el 0 sigue siendo «Ver todo» y las letras, herramientas.
   Después de soltar, un número que empiece en 0 se escribe sin el cero (.75), porque el 0 solo sigue siendo «Ver todo». */
var LG={on:0,mode:"",txt:"",m:null,ux:1,uy:0,fit:1,fresh:null},LG_MIN=12,LG_UN={m:1,mm:1,c:1,cm:1,f:1,ft:1,i:1,in:1};

/* ¿hay a qué ponerle el largo? «drag» (se está trazando), «fresh» (lo último que se trazó) o "" */
function lgCtx(){
  var f=LG.fresh;
  if(drag){
    if((drag.kind==="newwall"||drag.kind==="newpipe"||(drag.kind==="newdim"&&!drag.ar))&&drag.b&&dist(drag.a.x,drag.a.y,drag.b.x,drag.b.y)>=3)return"drag";
    return"";
  }
  if(f&&f.snap===hist[hi]&&f.tool===String(TOOL)&&(f.kind==="wall"?byId(S.walls,f.id):byId(S.pipes||[],f.id)))return"fresh";
  return"";
}
/* ¿hay ratón y pantalla ancha? (un teléfono o una tableta solo con el dedo no trae teclado: ahí no se avisa de teclas) */
function lgFine(){return dockWide()&&!!(window.matchMedia&&window.matchMedia("(any-pointer:fine)").matches)}
/* la ayuda de la herramienta; con ratón y pantalla ancha avisa que se puede escribir el largo */
function lgHint(k){
  var t=HINTS[k]||"";
  if(t&&lgFine()&&(k==="wall"||k==="dim"||String(k).indexOf("pipe:")===0))t+=(/\.$/.test(t)?"":".")+" Escribe el largo y Enter.";
  return t;
}
function lgOpen(ctx){
  var q;
  LG.on=1;LG.mode=ctx;LG.txt="";LG.m=null;LG.fit=1;
  if(ctx==="drag"){
    q=drag.q0||drag.b;
    var dx=q.x-drag.a.x,dy=q.y-drag.a.y,L=Math.hypot(dx,dy)||1;
    LG.ux=dx/L;LG.uy=dy/L;
  }else{LG.ux=LG.fresh.ux;LG.uy=LG.fresh.uy}
  setHint("Largo escrito: Enter lo pone · Retroceso borra · Esc cancela");
}
function lgOff(){LG.on=0;LG.txt="";LG.m=null;LG.fit=1;setHint(lgHint(TOOL))}
function lgClose(){if(!LG.on)return;lgOff();renderOverlay()}
/* otro clic, otra herramienta o cualquier otro cambio: ya no hay a qué ponerle el largo */
function lgReset(quiet){
  var was=LG.on;
  LG.fresh=null;
  if(was){LG.on=0;LG.txt="";LG.m=null;LG.fit=1;if(!quiet){setHint(lgHint(TOOL));renderOverlay()}}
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
  L2=LG.m*S.ppm;bx=Math.round((d.a.x+LG.ux*L2)*100)/100;by=Math.round((d.a.y+LG.uy*L2)*100)/100;
  if(!lgFits(bx,by)){LG.fit=0;d.b=q;return}
  d.b={x:bx,y:by};
}
function lgFits(x,y){return x>=2&&y>=2&&x<=PW-2&&y<=PH-2}
/* lo que dice la cápsula del trazo: lo escrito y el largo que resulta */
function lgPillTxt(){return LG.txt+"▍"+(LG.m>0?(LG.fit?" = "+lenText(LG.m*S.ppm):" = no cabe en la hoja"):" = ?")}
function lgTxt(def){return LG.on&&LG.mode==="drag"?lgPillTxt():def}
/* la pieza de antes, con el largo escrito (línea de rayas y su cápsula) */
function lgGhost(g,k){
  if(!(LG.on&&LG.mode==="fresh"&&LG.fresh))return;
  var f=LG.fresh,L=LG.m>0?LG.m*S.ppm:0,bx=f.ax+f.ux*L,by=f.ay+f.uy*L,ok=L>0&&lgFits(bx,by);
  if(ok){
    el(g,"line",{x1:f.ax,y1:f.ay,x2:bx,y2:by,stroke:SELC,"stroke-width":2.4/k,"stroke-dasharray":(7/k)+" "+(4/k),"stroke-linecap":"round"});
    el(g,"circle",{cx:f.ax,cy:f.ay,r:5/k,fill:SELC});el(g,"circle",{cx:bx,cy:by,r:5/k,fill:SELC});
  }
  pill(g,ok?(f.ax+bx)/2:f.ax,(ok?(f.ay+by)/2:f.ay)-18/k,LG.txt+"▍"+(L>0?(ok?" = "+lenText(L):" = no cabe en la hoja"):" = ?"));
}

/* se acaba de poner una pared o un tubo: queda lista para cambiarle el largo con solo escribirlo */
function lgFreshWall(id,antes){
  var w=id&&!antes[id]?byId(S.walls,id):null,A,B,L;
  LG.fresh=null;
  if(!w)return;
  A=S.nodes[w.a];B=S.nodes[w.b];
  if(!A||!B)return;
  L=Math.hypot(B.x-A.x,B.y-A.y);if(L<1)return;
  LG.fresh={kind:"wall",id:id,ax:A.x,ay:A.y,ux:(B.x-A.x)/L,uy:(B.y-A.y)/L,snap:hist[hi],tool:String(TOOL)};
}
function lgFreshPipe(o){
  var L=o?Math.hypot(o.x2-o.x1,o.y2-o.y1):0;
  LG.fresh=null;
  if(L<1)return;
  LG.fresh={kind:"pipe",id:o.id,ax:o.x1,ay:o.y1,ux:(o.x2-o.x1)/L,uy:(o.y2-o.y1)/L,snap:hist[hi],tool:String(TOOL)};
}

/* true si la tecla era del largo escrito (la llama tkKey, con el plano a la vista y sin escribir en un campo) */
function lgKey(e){
  var k=e.key,ctx;
  if(e.ctrlKey||e.metaKey||e.altKey||typeof k!=="string")return false;
  ctx=lgCtx();
  if(LG.on&&!ctx){lgClose();return false}
  if(!LG.on){
    if(!ctx||!(ctx==="drag"?/^[0-9.,]$/:/^[1-9.,]$/).test(k))return false;
    lgOpen(ctx);
  }else{
    if(k==="Enter"){lgEnter();return true}
    if(k==="Escape"){lgCancel();return true}
    if(k==="Backspace"){
      LG.txt=LG.txt.slice(0,-1);
      if(!LG.txt)lgCancel();else lgUpdate();
      return true;
    }
    k=k.toLowerCase();
    /* una letra solo entra si sigue formando una unidad (m, cm, mm, ft, in); un espacio solo en pies y pulgadas («12 6»); lo demás
       lo atiende quien le toque (una letra de herramienta, Espacio…) y cambiar de herramienta cierra lo escrito */
    if(k===" "){
      if(!/^(fi|ft|in)$/.test(unKey()))return false;
      if(/\s$/.test(LG.txt))return true;
    }else if(/^[a-z]$/.test(k)){
      if(!LG_UN[LG.txt.match(/[a-z]*$/)[0]+k])return false;
    }else if(!/^[0-9.,'"\/]$/.test(k))return false;
  }
  LG.txt+=k;
  lgUpdate();
  return true;
}
function lgUpdate(){
  var t=LG.txt.replace(/[.,\s]+$/,""),m;
  LG.m=null;
  if(t){m=parseLen(t);if(m!=null&&m>0)LG.m=m}
  if(LG.mode==="drag"&&drag)lgAim(drag);
  renderOverlay();
}
function lgCancel(){
  if(!LG.on)return;
  var d=LG.mode==="drag"?drag:null;
  lgOff();
  if(d&&d.q0)d.b=d.q0;      // la punta vuelve a seguir al ratón
  renderOverlay();
}
function lgEnter(){
  var L=LG.m>0?LG.m*S.ppm:0;
  if(!(L>0)){toast("Escribe un largo, por ejemplo "+unEjemplo());return}
  if(L<LG_MIN){toast("Esa medida es muy corta");return}
  if(LG.mode==="drag"){
    if(!drag||!drag.b||!LG.fit){toast("No cabe en la hoja a esta escala");return}
    lgOff();
    if(down)down.moved=true;
    onUp();            // lo mismo que soltar el botón: pone la pieza con ese largo (y queda lista para cambiarle el largo otra vez)
    return;
  }
  lgApplyFresh(LG.m);
}
/* cambia el largo de la pared o el tubo que se acaba de poner (el primer punto y la dirección se quedan); es un solo paso de Deshacer */
function lgApplyFresh(m){
  var f=LG.fresh,L=m*S.ppm,bx=Math.round((f.ax+f.ux*L)*100)/100,by=Math.round((f.ay+f.uy*L)*100)/100,o,w,A,B,ox,oy,nid,que;
  if(!lgFits(bx,by)){toast("No cabe en la hoja a esta escala");return false}
  if(f.kind==="wall"){
    w=byId(S.walls,f.id);A=w&&S.nodes[w.a];B=w&&S.nodes[w.b];if(!A||!B)return false;
    if(Math.abs(Math.hypot(B.x-A.x,B.y-A.y)-L)<.06){lgOff();renderOverlay();toast("La pared ya mide "+lenText(L));return true}
    ox=B.x;oy=B.y;
    deleteWall(f.id);
    nid=addWall(f.ax,f.ay,bx,by);
    if(!nid){f.id=addWall(f.ax,f.ay,ox,oy);lgOff();renderOverlay();toast("Esa medida no se puede poner");return false}      // la punta cae sobre el mismo punto: queda como estaba
    f.id=nid;que="Pared";
  }else{
    o=byId(S.pipes||[],f.id);if(!o)return false;
    if(Math.abs(Math.hypot(o.x2-o.x1,o.y2-o.y1)-L)<.06){lgOff();renderOverlay();toast("El tubo ya mide "+lenText(L));return true}
    setPipeLen(o,m);que="Tubo";
  }
  lgOff();
  if(hi>0&&hist[hi]===f.snap){hist=hist.slice(0,hi);hi--}      // un solo paso de Deshacer: trazarla y ponerle el largo
  commit();
  f.snap=hist[hi];
  renderOverlay();
  toast(que+" de "+lenText(L),"Deshacer",undo);
  return true;
}
/* el entorno: al hacer clic fuera del plano o ir a un campo, lo escrito ya no vale */
function lgInit(){
  document.addEventListener("pointerdown",function(e){if((LG.on||LG.fresh)&&!stage.contains(e.target))lgReset()},true);
  document.addEventListener("focusin",function(e){var t=e.target,tg=t&&t.tagName;if(LG.on&&(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"))lgClose()},true);
}
