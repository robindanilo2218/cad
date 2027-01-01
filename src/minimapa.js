/* ---------- mini mapa: dónde estás dentro del plano ----------
   En el plano sale al mover o hacer zoom (cuando el dibujo ya no cabe entero en la pantalla) y se esconde solo al quedarse quieto:
   el recuadro es lo que estás viendo y se toca o arrastra para ir.
   En «Ambientes» marca el cuarto en el que estás y se toca otro para pasar a él. Se apaga en Ajustes (en este aparato). */
var MINI={el:null,sv:null,raf:0,on:null,map:null,vivo:false,t:0,vista:null};
var MINI_ESPERA=1600,MINI_KEY="plano_mini2";   // la llave anterior la apagaba la «×» para siempre; ya no hay «×»
function miniOn(){
  if(MINI.on==null){MINI.on=true;try{MINI.on=localStorage.getItem(MINI_KEY)!=="0"}catch(_){}}
  return MINI.on;
}
function miniSet(v){MINI.on=!!v;try{localStorage.setItem(MINI_KEY,v?"1":"0")}catch(_){}if(v)miniVive();miniSync()}
/* la vista se movió: se queda un rato; con el dedo o el ratón encima no se va */
function miniVive(){
  MINI.vivo=true;clearTimeout(MINI.t);
  MINI.t=setTimeout(function(){
    if(MINI.fijo||MINI.encima){miniVive();return}
    MINI.vivo=false;miniSync();
  },MINI_ESPERA);
}
/* la caja de las paredes, con un margen */
function miniCaja(){
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  Object.keys(S.nodes).forEach(function(k){var n=S.nodes[k];x0=Math.min(x0,n.x);y0=Math.min(y0,n.y);x1=Math.max(x1,n.x);y1=Math.max(y1,n.y)});
  if(x0>x1||!S.walls.length)return null;
  var m=Math.max(24,(Math.max(x1-x0,y1-y0))*.06);
  return{x0:x0-m,y0:y0-m,x1:x1+m,y1:y1+m};
}
/* el plano en chico: cuartos y paredes; foco es el cuarto marcado, fs el tamaño de los nombres (0: sin nombres) */
function miniDibujo(sv,foco,fs,alTocar){
  var infos=ambList();
  infos.forEach(function(q){
    var p=el(sv,"polygon",{points:q.f.pts.map(function(v){return f1(v[0])+","+f1(v[1])}).join(" "),class:"mnr"+(q.r.id===foco?" on":""),"data-room":q.r.id});
    if(alTocar){p.style.cursor="pointer";p.addEventListener("click",function(){alTocar(q.r.id)})}
  });
  S.walls.forEach(function(w){var g=wallGeom(w);if(g)el(sv,"line",{x1:f1(g.A.x),y1:f1(g.A.y),x2:f1(g.B.x),y2:f1(g.B.y),class:"mnw"})});
  if(fs)infos.forEach(function(q){
    var c=q.lab||rmLabelPt(q.poly),n=q.r.n||"Cuarto",bb=rmBB(q.poly),cab=Math.min(11,Math.floor((bb.x1-bb.x0)/(fs*.56)));
    if(cab<3||bb.y1-bb.y0<fs*1.2)return;                    // en un cuarto muy chico el nombre se montaría con el de al lado
    if(n.length>cab)n=n.replace(/^Dormitorio/i,"Dor.").replace(/^Habitaci[oó]n/i,"Hab.").replace(/^Comedor/i,"Com.");
    el(sv,"text",{x:f1(c[0]),y:f1(c[1]),class:"mnt"+(q.r.id===foco?" on":""),"text-anchor":"middle","dominant-baseline":"central",style:"font-size:"+f1(fs)+"px"},n.length>cab?n.slice(0,cab-1)+"…":n);
  });
}
function miniCrear(){
  var v=$("viewPlan");if(!v)return null;
  var box=h("div",{id:"mini",hidden:""}),sv=el(null,"svg",{role:"img","aria-label":"Mini mapa: el recuadro es lo que estás viendo; toca para ir a otro lado"});
  box.appendChild(sv);v.appendChild(box);
  function ir(ev){
    var M=MINI.map;if(!M)return;
    var r=sv.getBoundingClientRect(),k=Math.min(r.width/M.w,r.height/M.h),ox=(r.width-M.w*k)/2,oy=(r.height-M.h*k)/2;
    view.cx=M.x+(ev.clientX-r.left-ox)/k;view.cy=M.y+(ev.clientY-r.top-oy)/k;
    clampView();applyView();renderOverlay();
  }
  var toca=false;
  sv.addEventListener("pointerdown",function(ev){ev.preventDefault();ev.stopPropagation();toca=true;MINI.fijo=true;try{sv.setPointerCapture(ev.pointerId)}catch(_){}ir(ev)});
  sv.addEventListener("pointermove",function(ev){if(toca){ev.preventDefault();ir(ev)}});
  ["pointerup","pointercancel","lostpointercapture"].forEach(function(t){sv.addEventListener(t,function(){if(!toca)return;toca=false;MINI.fijo=false;miniVive();miniSync()})});
  box.addEventListener("pointerenter",function(ev){if(ev.pointerType==="mouse")MINI.encima=true});
  box.addEventListener("pointerleave",function(){if(!MINI.encima)return;MINI.encima=false;miniVive()});
  MINI.el=box;MINI.sv=sv;
  return box;
}
function miniSync(){
  if(MINI.raf)return;
  MINI.raf=requestAnimationFrame(function(){MINI.raf=0;miniPinta()});
}
function miniPinta(){
  var box=MINI.el||miniCrear();if(!box)return;
  var r=stageRect(),b=miniOn()&&miniCaja();
  if(r.width){
    var vista=Math.round(view.cx*10)+","+Math.round(view.cy*10)+","+view.k.toFixed(4);
    if(MINI.vista!==null&&vista!==MINI.vista)miniVive();      // se movió o cambió el zoom (editar no lo saca)
    MINI.vista=vista;
  }
  if(!b||!r.width){box.hidden=true;return}
  var vw=r.width/view.k,vh=r.height/view.k,x0=view.cx-vw/2,y0=view.cy-vh/2,
      ox=Math.max(0,Math.min(x0+vw,b.x1)-Math.max(x0,b.x0)),oy=Math.max(0,Math.min(y0+vh,b.y1)-Math.max(y0,b.y0)),visto=ox*oy/((b.x1-b.x0)*(b.y1-b.y0));
  /* mientras casi todo el dibujo está a la vista no hace falta */
  if(visto>.8&&!MINI.fijo){box.hidden=true;return}
  box.hidden=false;
  var ido=!MINI.vivo&&!MINI.fijo;
  box.classList.toggle("ido",ido);
  if(ido)return;
  var M=MINI.fijo&&MINI.map?MINI.map:{x:Math.min(b.x0,x0),y:Math.min(b.y0,y0)};
  if(M.w==null){M.w=Math.max(b.x1,x0+vw)-M.x;M.h=Math.max(b.y1,y0+vh)-M.y}
  MINI.map=M;
  var sv=MINI.sv,lado=r.width>=900?170:116,k=Math.min(lado/M.w,lado/M.h),W=Math.max(64,Math.round(M.w*k)),H=Math.max(64,Math.round(M.h*k));
  sv.setAttribute("viewBox",f1(M.x)+" "+f1(M.y)+" "+f1(M.w)+" "+f1(M.h));sv.setAttribute("width",W);sv.setAttribute("height",H);
  sv.textContent="";
  miniDibujo(sv,null,0);
  el(sv,"rect",{x:f1(x0),y:f1(y0),width:f1(vw),height:f1(vh),class:"mnv"});
}
/* en «Ambientes»: todo el plano con el cuarto en el que estás marcado */
function miniAmb(inf,paint){
  var b=miniOn()&&miniCaja();
  if(!b||ambList().length<2)return null;
  var w=b.x1-b.x0,hh=b.y1-b.y0,alto=108,ancho=300,k=Math.min(ancho/w,alto/hh);
  var sv=el(null,"svg",{viewBox:f1(b.x0)+" "+f1(b.y0)+" "+f1(w)+" "+f1(hh),width:Math.round(w*k),height:Math.round(hh*k),role:"img","aria-label":"Dónde está este cuarto en el plano; toca otro para pasar a él"});
  miniDibujo(sv,inf.r.id,10/k,function(id){AMB.id=id;paint()});
  return h("div",{class:"ambmini"},[sv,h("small",{text:"Estás en lo azul. Toca otro cuarto para pasar."})]);
}
