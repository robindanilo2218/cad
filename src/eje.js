/* ================= EJE FIJO POR PAUSA Y LÍNEAS GUÍA =================
   Al dibujar una pared o una medida (y al arrastrar la punta de una ya puesta):
   · Línea guía punteada: cuando la punta queda alineada con la x o la y de una esquina se ve la línea desde esa esquina hasta
     la punta (así se ve a qué punto de la pared cae la esquina). Con una medida ya puesta, la guía va del punto notable
     al sitio de su línea donde queda a la altura.
   · Eje fijo: si te quedas quieto un momento (medio segundo) se fija el punto (sale una cruz). Al mover el dedo en línea
     recta, hacia arriba o abajo (se queda la x) o hacia los lados (se queda la y), esa coordenada no se mueve aunque el
     dedo tiemble. Se suelta sola si te desvías de lado más de un 60% de lo que avanzas (y por lo menos ~1 cm). Quieto otra
     vez, se vuelve a fijar. Se apaga en Ajustes o con el botón «Eje» de la barra de Pared y Medida. */
var EJKEY=KEY+"-eje",ejV=null,EJ_MS=450,EJ_REST=7,EJ_PICK=10,EJ_BAND=18,EJ_RATIO=.6;
function ejOn(){
  if(ejV==null){try{ejV=localStorage.getItem(EJKEY)}catch(_){}ejV=ejV==="0"?"0":"1"}
  return ejV==="1";
}
function ejSet(on){ejV=on?"1":"0";try{localStorage.setItem(EJKEY,ejV)}catch(_){}}

/* el punto (de la pared o medida que se traza) con su eje fijo si lo hay. p = el dedo; q = a dónde iría sin fijar nada */
function ejMove(d,p,q,e){
  var st=d.ej||(d.ej={rp:null,tm:0,arm:null,lk:null,q:null,ev:null}),k=view.k,r,f,kk,ex,ey,tr,dv,L;
  st.ev={clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType};
  /* si el dedo se movió de verdad, la pausa empieza a contar otra vez */
  if(!st.rp||dist(p.x,p.y,st.rp.x,st.rp.y)>EJ_REST/k){st.rp={x:p.x,y:p.y};ejTimer(d)}
  r={x:q.x,y:q.y,lb:q.lb,magnet:q.magnet,gx:q.gx,gy:q.gy,gd:q.gd};
  if(st.arm&&!st.lk){
    /* ya está fijado el punto: en cuanto el dedo se va un poco, se elige la línea (el eje que casi no se movió se queda) */
    ex=p.x-st.arm.fx;ey=p.y-st.arm.fy;
    if(Math.max(Math.abs(ex),Math.abs(ey))*k>EJ_PICK){
      f=Math.abs(ey)>Math.abs(ex)?"y":"x";kk=f==="y"?"x":"y";
      st.lk={f:f,k:kk,v:st.arm.q[kk],fk:st.arm.f[kk],ff:st.arm.f[f]};
    }else{r={x:st.arm.q.x,y:st.arm.q.y};st.q=r;return r}      // todavía quieto: se queda el punto fijado
  }
  L=st.lk;
  if(L){
    tr=Math.abs(p[L.f]-L.ff);dv=Math.abs(p[L.k]-L.fk);
    if(dv*k>EJ_BAND&&dv>EJ_RATIO*tr){st.lk=null;st.arm=null;st.rp={x:p.x,y:p.y};ejTimer(d)}    // te desviaste: se suelta
    else{
      if(q.magnet&&Math.abs(q[L.k]-L.v)>.05){      // el punto notable queda al lado: la punta queda a su altura
        r.gd={x1:q.x,y1:q.y,x2:L.k==="x"?L.v:q.x,y2:L.k==="y"?L.v:q.y};
        r.lb=q.lb?"En línea con: "+q.lb:null;r.magnet=false;
      }
      r[L.k]=L.v;
      if(L.k==="x")r.gx=null;else r.gy=null;
    }
  }
  st.q=r;
  return r;
}
function ejTimer(d){
  var st=d.ej;clearTimeout(st.tm);
  st.tm=setTimeout(function(){ejArm(d)},EJ_MS);
}
/* pasó la pausa con el dedo quieto: se fija el punto */
function ejArm(d){
  var st=d.ej;
  if(drag!==d||!st||!st.q||!st.rp)return;
  st.arm={fx:st.rp.x,fy:st.rp.y,f:{x:st.rp.x,y:st.rp.y},q:{x:st.q.x,y:st.q.y}};
  st.lk=null;
  try{if(navigator.vibrate)navigator.vibrate(14)}catch(_){}
  renderOverlay();
  if(st.ev)lupaTick(st.ev);
}
/* lo que dice la etiqueta mientras hay un eje fijo */
function ejLabel(d){
  var st=d&&d.ej;
  if(!st)return "";
  if(st.lk)return st.lk.k==="x"?"Vertical fija":"Horizontal fija";
  return st.arm?"Fijado · mueve recto":"";
}

/* las líneas guía de lo que se traza: [{x1,y1,x2,y2}] de la esquina (o punto notable) hasta la punta */
function ejSegs(d){
  var q=d.kind==="dimend"||d.kind==="node"?d.mag:d.b,s=[];
  if(!q)return s;
  if(q.gx)s.push({x1:q.gx.x,y1:q.gx.y,x2:q.x,y2:q.y});
  if(q.gy)s.push({x1:q.gy.x,y1:q.gy.y,x2:q.x,y2:q.y});
  if(q.gd)s.push(q.gd);
  return s;
}
function ejLine(g,x1,y1,x2,y2,px,col,w,op){
  el(g,"line",{"class":"ejg",x1:x1,y1:y1,x2:x2,y2:y2,stroke:col,"stroke-width":w*px,"stroke-opacity":op,"stroke-dasharray":(6*px)+" "+(4*px),"stroke-linecap":"round"});
}
/* se dibuja en el plano (px = 1/escala) y en la lupa (px = 1/aumento de la lupa) */
function ejDraw(g,d,px,lu){
  var s=ejSegs(d),i,st=d.ej,a,t;
  for(i=0;i<s.length;i++){
    ejLine(g,s[i].x1,s[i].y1,s[i].x2,s[i].y2,px,MAGC,1.6,.95);
    el(g,"circle",{"class":"ejg",cx:s[i].x1,cy:s[i].y1,r:4*px,fill:"none",stroke:MAGC,"stroke-width":1.6*px});
  }
  if(!st||(!st.arm&&!st.lk))return;
  if(st.lk){
    if(st.lk.k==="x")ejLine(g,st.lk.v,0,st.lk.v,PH,px,SELC,1.8,.95);else ejLine(g,0,st.lk.v,PW,st.lk.v,px,SELC,1.8,.95);
  }
  if(st.arm){
    a=st.arm.q;
    if(!st.lk){ejLine(g,a.x-34*px,a.y,a.x+34*px,a.y,px,SELC,1.4,.9);ejLine(g,a.x,a.y-34*px,a.x,a.y+34*px,px,SELC,1.4,.9)}
    el(g,"circle",{"class":"ejg",cx:a.x,cy:a.y,r:6*px,fill:"#fff","fill-opacity":.5,stroke:SELC,"stroke-width":2*px});
  }
  if(!lu&&!lupaDiceLb()){
    t=ejLabel(d);a=d.b;
    if(t&&a){var r=stageRect(),sy=(a.y-view.cy)*view.k+r.height/2;pill(g,a.x,a.y+(sy<86?1:-1)*46*px,t)}
  }
}
