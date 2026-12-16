/* ================= LUPA =================
   El dedo tapa justo lo que se está acomodando. Al arrastrar con el dedo (o el lápiz) una pared, una medida, la punta de
   algo o una pieza, sale arriba del dedo un círculo con el plano ampliado, centrado en el punto que se está poniendo
   (ya pegado por el imán si lo hubo). Con el ratón no sale. Se prende y se apaga (en este aparato). */
var LUKEY=KEY+"-lupa",lupaV=null,lupaEl=null,lupaSvg=null;
function lupaOn(){
  if(lupaV==null){try{lupaV=localStorage.getItem(LUKEY)}catch(_){}lupaV=lupaV==="0"?"0":"1"}
  return lupaV==="1";
}
function lupaSet(on){lupaV=on?"1":"0";try{localStorage.setItem(LUKEY,lupaV)}catch(_){}if(!on)lupaHide()}
function lupaBuild(){
  var NS="http://www.w3.org/2000/svg";
  lupaEl=h("div",{id:"lupa","aria-hidden":"true"});lupaEl.hidden=true;
  lupaSvg=document.createElementNS(NS,"svg");
  lupaSvg.setAttribute("preserveAspectRatio","xMidYMid slice");
  var bg=el(lupaSvg,"rect",{x:-20000,y:-20000,width:40000,height:40000});bg.style.fill="var(--desk)";
  ["gBg","gDyn","gOv"].forEach(function(id){el(lupaSvg,"use",{href:"#"+id})});
  lupaEl.appendChild(lupaSvg);
  lupaEl.appendChild(h("i",{class:"cx"}));
  document.body.appendChild(lupaEl);
}
function lupaHide(){if(lupaEl&&!lupaEl.hidden)lupaEl.hidden=true}
/* a qué punto del plano mira la lupa, según lo que se esté arrastrando */
function lupaFocus(d){
  if(!d)return null;
  var s,g,n;
  switch(d.kind){
    case "newwall":case "newdim":case "newpipe":return d.b||d.a;
    case "pipeend":return d.h==="1"?{x:d.o.x1,y:d.o.y1}:{x:d.o.x2,y:d.o.y2};
    case "pipemove":return{x:(d.o.x1+d.o.x2)/2,y:(d.o.y1+d.o.y2)/2};
    case "node":n=S.nodes[d.id];return n?{x:n.x,y:n.y}:null;
    case "dimend":return d.h==="1"?{x:d.o.x1,y:d.o.y1}:{x:d.o.x2,y:d.o.y2};
    case "winend":s=winSpan(d.o);return s?(d.h==="s"?{x:s.x1,y:s.y1}:{x:s.x2,y:s.y2}):null;
    case "winmove":s=winSpan(d.o);return s?{x:(s.x1+s.x2)/2,y:(s.y1+s.y2)/2}:null;
    case "move":return{x:d.o.x,y:d.o.y};
    case "wallmove":g=wallGeom(d.o);return g?{x:(g.A.x+g.B.x)/2,y:(g.A.y+g.B.y)/2}:null;
    case "dimmove":return{x:(d.o.x1+d.o.x2)/2,y:(d.o.y1+d.o.y2)/2};
  }
  return null;
}
/* se llama al poner el dedo (solo para pared y medida nuevas) y en cada movimiento */
function lupaTick(e){
  var pt=e.pointerType;
  if(!lupaOn()||(pt!=="touch"&&pt!=="pen")||!drag){lupaHide();return}
  var f=lupaFocus(drag);if(!f){lupaHide();return}
  if(!lupaEl)lupaBuild();
  var r=stageRect(),D=r.width<520?116:140,K=clamp(view.k*2.2,3,8),w=D/K;
  lupaSvg.setAttribute("viewBox",(f.x-w/2).toFixed(2)+" "+(f.y-w/2).toFixed(2)+" "+w.toFixed(2)+" "+w.toFixed(2));
  /* arriba del dedo; si no cabe, a un lado */
  var gap=62,cx=e.clientX,cy=e.clientY-gap-D/2;
  if(cy-D/2<r.top+6){cx=e.clientX+(e.clientX<r.left+r.width/2?1:-1)*(D/2+gap);cy=e.clientY-D*.2}
  cx=clamp(cx,r.left+D/2+4,r.right-D/2-4);cy=clamp(cy,r.top+D/2+4,r.bottom-D/2-4);
  lupaEl.style.width=lupaEl.style.height=D+"px";
  lupaEl.style.transform="translate("+Math.round(cx-D/2)+"px,"+Math.round(cy-D/2)+"px)";
  lupaEl.hidden=false;
}
