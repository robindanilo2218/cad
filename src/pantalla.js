/* ================= PANTALLA: más plano y menos barras =================
   · «Solo plano»: esconde la barra de arriba, las hojas y las herramientas. Se entra con el botón «Solo plano» (arriba a la
     derecha del plano, junto a «Recorrido» y «Capas»), deslizando la barra de herramientas hacia abajo (o la de arriba hacia
     arriba), desde el menú ⋯ o desde el abanico; se sale con ese mismo botón (que pasa a decir «Ver barras») o con la rayita
     de abajo (tocarla o deslizarla hacia arriba).
   · «Barras compactas»: las mismas barras más bajitas (por defecto en pantallas angostas).
   · La tarjeta de la pieza se puede recoger (la flechita de su título): queda una sola fila con lo más usado.
   · Mientras se arrastra con el dedo, lo que flota sobre el plano se hace casi transparente.
   · Abanico: mantener presionado medio segundo un punto vacío (dedo o lápiz) abre un círculo de opciones alrededor del dedo:
     Atrás, Mover, las 4 herramientas que más se usan y Solo plano. Se puede soltar encima de una (deslizando sin levantar el
     dedo) o levantar el dedo y tocar la que se quiera. Las herramientas de poner (toma, luz…) ponen la pieza justo ahí. */
var PANK=KEY+"-pantalla",PAN={solo:0,cp:null,min:0,fan:[],tip:0,tipSolo:0,dock:null,tipD:0,q:1},panBusyOn=false;
function panLoad(){
  try{
    var o=JSON.parse(localStorage.getItem(PANK)||"{}");
    if(o&&typeof o==="object"){
      PAN.solo=o.solo?1:0;PAN.cp=(o.cp===0||o.cp===1)?o.cp:null;PAN.min=o.min?1:0;
      PAN.tip=o.tip?1:0;PAN.tipSolo=Math.min(2,+o.tipSolo||0);PAN.dock=(o.dock===0||o.dock===1)?o.dock:null;PAN.tipD=Math.min(2,+o.tipD||0);PAN.q=o.q===0?0:1;
      if(Array.isArray(o.fan))PAN.fan=o.fan.filter(fanOk).slice(0,6);
    }
  }catch(_){}
}
function panSave(){
  try{localStorage.setItem(PANK,JSON.stringify({solo:PAN.solo,cp:PAN.cp,min:PAN.min,fan:PAN.fan,tip:PAN.tip,tipSolo:PAN.tipSolo,dock:PAN.dock,tipD:PAN.tipD,q:PAN.q}))}catch(_){}
}
function panCompact(){
  if(PAN.cp!==null)return !!PAN.cp;
  return !!(window.matchMedia&&window.matchMedia("(max-width:480px)").matches);
}
function panCompactSet(v){PAN.cp=v?1:0;panSave();panSync()}
/* pone las clases que mandan sobre cómo se ve todo */
function panSync(){
  var a=$("app");if(!a)return;
  a.classList.toggle("cp",panCompact());
  a.classList.toggle("solo",!!PAN.solo&&!listOn);
  a.classList.toggle("ls",!!listOn);
  var sb=$("soloBtn");
  if(sb){
    var son=!!PAN.solo&&!listOn;
    sb.textContent="Solo plano";
    sb.classList.toggle("on",son);
    sb.setAttribute("aria-pressed",son?"true":"false");
    sb.setAttribute("aria-label",son?"Solo plano, activado: toca para volver a mostrar la barra de arriba, las hojas y las herramientas":"Solo plano: esconde las barras para ver más plano");
  }
  var soloTool=$("soloTool");
  if(soloTool){
    var show=TOOL!=="select";
    soloTool.hidden=!show;
    if(show)soloTool.textContent=fanName(TOOL)+" ✕";
    soloTool.setAttribute("aria-label","Dejar de usar "+fanName(TOOL)+" y volver a Mover");
  }
  dockSync();
}
function soloSet(v){
  v=!!v;if(!!PAN.solo===v)return;
  PAN.solo=v?1:0;panSave();
  var wasList=listOn;
  if(dockOn()){DK.lv=v?0:1;DK.top=0}
  panSync();
  if(v&&!wasList&&PAN.tipSolo<2){PAN.tipSolo++;panSave();toast(dockOn()?"Solo el plano. Desliza hacia arriba la rayita de abajo para sacar las barras":"Solo el plano. Toca «Ver barras» (arriba a la derecha), o la rayita de abajo, para sacar las barras")}
  var m=$("menu");if(m)m.hidden=true;
}
/* deslizar una barra hacia fuera de la pantalla: sign 1 = hacia abajo, -1 = hacia arriba */
function panSwipe(elm,sign){
  if(!elm)return;
  var p0=null;
  elm.addEventListener("pointerdown",function(e){p0={x:e.clientX,y:e.clientY,id:e.pointerId}});
  elm.addEventListener("pointermove",function(e){
    if(!p0||e.pointerId!==p0.id)return;
    var dy=(e.clientY-p0.y)*sign,dx=Math.abs(e.clientX-p0.x);
    if(dy>34&&dy>dx*1.6){p0=null;if(!dockOn())soloSet(true)}
  });
  var end=function(){p0=null};
  elm.addEventListener("pointerup",end);elm.addEventListener("pointercancel",end);
}
function panBuild(){
  var vp=$("viewPlan");if(!vp||$("soloBar"))return;
  var bar=h("div",{id:"soloBar"});
  var chip=h("button",{type:"button",id:"soloTool",class:"stool"});chip.hidden=true;
  chip.addEventListener("click",function(){setTool("select")});
  var ex=h("button",{type:"button",id:"soloExit","aria-label":"Sacar las barras"});
  ex.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  var y0=null;
  ex.addEventListener("pointerdown",function(e){y0=e.clientY});
  ex.addEventListener("pointermove",function(e){if(y0!=null&&y0-e.clientY>14){y0=null;soloSet(false)}});
  ex.addEventListener("click",function(){soloSet(false)});
  bar.appendChild(chip);bar.appendChild(ex);vp.appendChild(bar);
  var sbt=$("soloBtn");
  if(sbt)sbt.addEventListener("click",function(e){e.stopPropagation();soloSet(!PAN.solo)});
  panSwipe($("tools"),1);panSwipe($("top"),-1);
  window.addEventListener("resize",function(){if(PAN.cp===null)panSync()});
  dockBuild();
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&FAN.open){e.preventDefault();fanClose()}});
  panSync();
  if(dockOn()){DK.lv=0;setTimeout(function(){dockTip(false)},1200)}
}
/* mientras se arrastra, lo que flota sobre el plano se hace casi transparente */
function panBusy(on){
  if(on===panBusyOn)return;
  panBusyOn=on;var v=$("viewPlan");if(v)v.classList.toggle("busy",on);
}

/* ---------- la tarjeta de la pieza: se recoge con la flechita ---------- */
function renderInsp(){
  var tj=tjWant(),a0=adjOpen,t0=tszOpen,box=$("insp");
  if(box)box.classList.remove("tj");
  if(tj){adjOpen=true;tszOpen=true}         // en la tarjeta por páginas, «Mover» y «Tamaño» siempre están armados (Mover en la primera página, Tamaño en la suya)
  else TJ.sk=null;                          // sin pieza elegida: la próxima que se elija abre en la primera página
  try{renderInspBase()}finally{adjOpen=a0;tszOpen=t0}
  panInsp();
  if(tj)tjBuild();
  recFSync();                 // el «Ver» del recorrido sigue a la pieza elegida
  lyrHere();                  // «Aquí» de Mis capas se activa o no según lo elegido
}
function panInsp(){
  var box=$("insp");if(!box)return;
  var ti=null,i;
  for(i=0;i<box.children.length;i++)if(box.children[i].classList.contains("ti")){ti=box.children[i];break}
  var old=box.querySelector(".xp");if(old&&old.parentNode)old.parentNode.removeChild(old);
  if(!ti||box.hidden||ms||cotaMode||alignMode||!selObj()){box.classList.remove("min");return}
  var mn=!!PAN.min;
  box.classList.toggle("min",mn);
  var b=h("button",{type:"button",class:"xp","aria-label":mn?"Mostrar todas las opciones de esta pieza":"Recoger las opciones de esta pieza","aria-expanded":mn?"false":"true"});
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(mn?"M6 9l6 6 6-6":"M6 15l6-6 6 6")+'"/></svg>';
  b.addEventListener("click",function(e){e.stopPropagation();PAN.min=PAN.min?0:1;panSave();panInsp();ensureVisible()});
  ti.insertBefore(b,ti.firstChild);
  /* lo que queda a la vista cuando está recogida */
  for(i=0;i<box.children.length;i++){
    var c=box.children[i];
    if(c.tagName==="BUTTON"&&/(^|\s)(Girar|Borrar)$/.test(c.textContent.trim()))c.classList.add("keep");
  }
}

/* ---------- el abanico ---------- */
var FAN={open:false,el:null,items:[],hot:-1,t:0,wx:0,wy:0,ox:0,oy:0,px:0,py:0,tapT:0},FAN_MS=540,FAN_R=104;
var FAN_DEF=["wall","t120","luz","sw","dim","txt","win"];
var FAN_PON={t120:1,t240:1,luz:1,sw:1,tab:1};
function fanOk(k){return typeof k==="string"&&k!=="select"&&k!=="multi"&&k!=="mas"&&(!!ICO[k]||!!SYMX[k])}
function fanName(k){
  if(String(k).indexOf("pipe:")===0)return pipeToolName(k);
  for(var i=0;i<TOOLS.length;i++)if(TOOLS[i]&&TOOLS[i][0]===k)return TOOLS[i][1];
  return SYMX[k]?SYMX[k].s:k;
}
function fanIcon(k){return'<svg viewBox="0 0 30 30" aria-hidden="true">'+(ICO[k]||xToolIcon(k))+'</svg>'}
/* la herramienta que se acaba de elegir pasa al principio de las recientes */
function fanNote(k){
  if(!fanOk(k))return;
  var r=PAN.fan.filter(function(x){return x!==k});r.unshift(k);
  PAN.fan=r.slice(0,6);panSave();
}
function fanTools(){
  var r=PAN.fan.filter(fanOk).slice(0,4);
  FAN_DEF.forEach(function(k){if(r.length<4&&r.indexOf(k)<0)r.push(k)});
  return r;
}
function fanItems(){
  var u=$("bUndo"),us=u?u.querySelector("svg"):null;
  var it=[
    {k:"undo",n:"Atrás",ic:'<svg class="st" viewBox="0 0 24 24" aria-hidden="true">'+(us?us.innerHTML:"")+'</svg>',off:!!(u&&u.disabled)},
    {k:"select",n:"Mover",ic:fanIcon("select")}
  ];
  fanTools().forEach(function(k){it.push({k:k,n:fanName(k),ic:fanIcon(k)})});
  it.push({k:"bars",n:PAN.solo?"Barras":"Solo plano",two:1,ic:'<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9h16M4 15h16"/></svg>'});
  return it;
}
/* dónde cae cada opción: un arco alrededor del dedo, hacia donde haya lugar */
function fanSpots(cx,cy,n){
  var r=stageRect(),W=r.width,H=r.height,m=32,step=32,best=null,bestN=-1;
  var dirs=[-90,-60,-120,-30,-150,0,-180,30,150,60,120,90];
  for(var d=0;d<dirs.length;d++){
    var pts=[],ok=0;
    for(var i=0;i<n;i++){
      var a=(dirs[d]+(i-(n-1)/2)*step)*Math.PI/180,x=cx+FAN_R*Math.cos(a),y=cy+FAN_R*Math.sin(a);
      if(x>=m&&x<=W-m&&y>=m&&y<=H-m)ok++;
      pts.push({x:x,y:y});
    }
    if(ok>bestN){bestN=ok;best=pts}
    if(ok===n)break;
  }
  return best.map(function(p){return{x:clamp(p.x,m,W-m),y:clamp(p.y,m,H-m)}});
}
function fanOpen(cx,cy,wx,wy){
  var vp=$("viewPlan");if(!vp)return;
  fanClose();
  var r=stageRect(),x0=cx-r.left,y0=cy-r.top;
  FAN.items=fanItems();FAN.hot=-1;FAN.wx=wx;FAN.wy=wy;FAN.ox=cx;FAN.oy=cy;FAN.px=cx;FAN.py=cy;
  var spots=fanSpots(x0,y0,FAN.items.length);
  var f=h("div",{id:"fan",role:"menu","aria-label":"Abanico de herramientas"});
  var back=h("div",{class:"fbk"});
  back.addEventListener("pointerdown",function(e){e.preventDefault();e.stopPropagation();fanClose()});
  f.appendChild(back);
  var dot=h("i",{class:"fc"});dot.style.left=x0+"px";dot.style.top=y0+"px";f.appendChild(dot);
  FAN.items.forEach(function(it,i){
    var b=h("button",{type:"button",class:"fi"+(it.off?" off":"")+(it.two?" two":"")+((it.k===TOOL||(it.k==="bars"&&PAN.solo))?" cur":""),role:"menuitem","data-k":it.k,"aria-label":it.n});
    b.innerHTML=it.ic+'<span>'+it.n+'</span>';
    b.style.left=spots[i].x+"px";b.style.top=spots[i].y+"px";b.style.setProperty("--i",i);
    it.sx=spots[i].x+r.left;it.sy=spots[i].y+r.top;
    b.addEventListener("click",function(e){e.stopPropagation();fanPick(it)});
    f.appendChild(b);
  });
  vp.appendChild(f);FAN.el=f;FAN.open=true;
  clearTimeout(FAN.tapT);FAN.tapT=setTimeout(fanClose,9000);
}
function fanClose(){
  clearTimeout(FAN.t);FAN.t=0;clearTimeout(FAN.tapT);FAN.tapT=0;
  if(FAN.el){if(FAN.el.parentNode)FAN.el.parentNode.removeChild(FAN.el);FAN.el=null}
  FAN.open=false;FAN.hot=-1;
}
function fanDisarm(){if(FAN.t){clearTimeout(FAN.t);FAN.t=0}}
/* ¿es de las herramientas en las que mantener presionado un punto vacío abre el abanico? */
function fanArm(e){
  if(e.pointerType==="mouse"||FAN.open)return;
  if(!drag||drag.kind!=="pan"||fdEdit||alignMode||cotaMode||calib)return;
  if(TOOL==="wall"||TOOL==="dim"||TOOL==="multi")return;
  fanDisarm();
  FAN.t=setTimeout(fanFire,FAN_MS);
}
function fanFire(){
  FAN.t=0;
  var ids=Object.keys(ptrs);
  if(!drag||drag.kind!=="pan"||!down||down.moved||ids.length!==1)return;
  var q=ptrs[ids[0]],p=toWorld(q.x,q.y);
  drag={kind:"fan"};
  try{if(navigator.vibrate)navigator.vibrate(14)}catch(_){}
  fanOpen(q.x,q.y,p.x,p.y);
}
/* clic derecho en la computadora: el abanico queda abierto para elegir con un clic */
function fanRight(dn){
  if(fdEdit||alignMode||cotaMode||calib)return;
  var p=dn.p||toWorld(dn.x,dn.y);
  fanOpen(dn.x,dn.y,p.x,p.y);
}
/* el dedo sigue abajo: la opción más cercana se marca */
function fanHover(x,y){
  if(!FAN.open)return;
  FAN.px=x;FAN.py=y;
  var best=-1,bd=38;
  if(Math.hypot(x-FAN.ox,y-FAN.oy)>34){
    FAN.items.forEach(function(it,i){var d=Math.hypot(x-it.sx,y-it.sy);if(d<bd){bd=d;best=i}});
  }
  if(best!==FAN.hot){
    FAN.hot=best;
    var bs=FAN.el.querySelectorAll(".fi");
    for(var i=0;i<bs.length;i++)bs[i].classList.toggle("hot",i===best);
    if(best>=0){try{if(navigator.vibrate)navigator.vibrate(6)}catch(_){}}
  }
}
/* levantó el dedo: si estaba sobre una opción, se elige; si fue lejos sin llegar a ninguna, se cierra; si no, queda abierto para tocar */
function fanUp(){
  var it=FAN.hot>=0?FAN.items[FAN.hot]:null;
  if(it){fanPick(it);return}
  if(Math.hypot(FAN.px-FAN.ox,FAN.py-FAN.oy)>46)fanClose();
}
function fanPick(it){
  var p={x:FAN.wx,y:FAN.wy},k=it.k;
  fanClose();
  if(k==="undo"){if(!it.off)undo();return}
  if(k==="bars"){soloSet(!PAN.solo);return}
  if(k==="select"){setTool("select");return}
  dkqVia(1);setTool(k);
  if(FAN_PON[k]||SYMX[k]){
    var o=addSym(k,snapTo(p.x,5),snapTo(p.y,5));
    commit();setTool("select");selectObj({kind:"sym",id:o.id});
    toast(computeRefs()[o.id]+" agregado","Deshacer",undo);
  }else if(k==="txt"||k==="win"||k==="door"){
    tapTool(p);
  }
}
