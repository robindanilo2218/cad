/* ================= IMÁN DE LA MEDIDA =================
   Al poner una medida (o arrastrar la punta de una), el punto se pega al sitio notable más cercano: las esquinas de las
   paredes por dentro y por fuera, las puntas de pared (así se toman los bordes de una puerta, que es un hueco entre dos
   paredes), los bordes de las ventanas, los ejes, el centro de los símbolos y las puntas de otras medidas.
   Un círculo y una etiqueta dicen a qué se pegó. Se prende y se apaga (en este aparato) en la barra de Medida o en Ajustes. */
var IMKEY=KEY+"-iman",imanV=null,imanHover=null,MAGC="#0b9a5b";
function imanOn(){
  if(imanV==null){try{imanV=localStorage.getItem(IMKEY)}catch(_){}imanV=imanV==="0"?"0":"1"}
  return imanV==="1";
}
function imanSet(on){imanV=on?"1":"0";try{localStorage.setItem(IMKEY,imanV)}catch(_){}imanHover=null}
/* qué tan cerca (en el mundo del plano) tiene que quedar el dedo o el ratón para que el imán lo jale */
function imanTol(pt){return clamp((pt==="touch"||pt==="pen"?20:12)/view.k,2.5,70)}

/* el sitio notable más cercano a p (a menos de tol) o null; ex = una medida cuyas puntas no cuentan (la que se arrastra) */
function magnetPick(p,tol,ex,all){
  var best=null,bs=1e9,refs=null,k=view.k;
  function cand(x,y,lb,bias,sym){
    var dx=x-p.x,dy=y-p.y;if(dx>tol||dx<-tol||dy>tol||dy<-tol)return;
    var d=Math.sqrt(dx*dx+dy*dy);if(d>tol)return;
    if(all)all.push({x:x,y:y,lb:lb});   // la lupa pide todos los puntos que caen en su ventana
    var sc=d+bias/k;
    if(sc<bs){bs=sc;best={x:x,y:y,lb:lb,sym:sym}}
  }
  var far=tol+WH*5;
  /* esquinas y puntas de las paredes, nodo por nodo */
  var inc={};
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    (inc[w.a]=inc[w.a]||[]).push({x:g.ux,y:g.uy});
    (inc[w.b]=inc[w.b]||[]).push({x:-g.ux,y:-g.uy});
  });
  Object.keys(inc).forEach(function(id){
    var N=S.nodes[id];if(!N||Math.abs(N.x-p.x)>far||Math.abs(N.y-p.y)>far)return;
    cand(N.x,N.y,"Eje de pared",0);
    var L=inc[id],i;
    if(L.length===1){
      /* punta libre: las dos esquinas de la tapa cuadrada (la pared asoma medio grueso más allá del nodo) */
      var d0=L[0],nx=-d0.y,ny=d0.x,bx=N.x-d0.x*WH,by=N.y-d0.y*WH;
      cand(bx+nx*WH,by+ny*WH,"Punta de pared",0);cand(bx-nx*WH,by-ny*WH,"Punta de pared",0);
      return;
    }
    /* varias paredes: entre cada par vecino (por ángulo) hay una esquina, donde se cruzan sus caras */
    L.forEach(function(q){q.a=Math.atan2(q.y,q.x)});
    L.sort(function(u,v){return u.a-v.a});
    for(i=0;i<L.length;i++){
      var a=L[i],b=L[(i+1)%L.length],gap=b.a-a.a;if(gap<=0)gap+=2*Math.PI;
      var nax=-a.y,nay=a.x,nbx=-b.y,nby=b.x,det=nax*nby-nay*nbx;
      if(Math.abs(det)<.22)continue;                                   // casi paralelas (en línea): no hay esquina
      var X=WH*(nby+nay)/det,Y=-WH*(nax+nbx)/det;
      if(Math.hypot(X,Y)>WH*4.5)continue;
      cand(N.x+X,N.y+Y,gap<Math.PI?"Esquina interior":"Esquina exterior",0);
    }
  });
  /* extremos de las ventanas: las dos caras y el eje */
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    [[s.x1,s.y1],[s.x2,s.y2]].forEach(function(e){
      if(Math.abs(e[0]-p.x)>far||Math.abs(e[1]-p.y)>far)return;
      cand(e[0]+s.nx*WH,e[1]+s.ny*WH,"Borde de ventana",0);cand(e[0]-s.nx*WH,e[1]-s.ny*WH,"Borde de ventana",0);
      cand(e[0],e[1],"Eje de ventana",0);
    });
  });
  /* símbolos y puntas de otras medidas */
  S.syms.forEach(function(s){
    if(Math.abs(s.x-p.x)>far||Math.abs(s.y-p.y)>far)return;
    if(!refs)refs=computeRefs();
    cand(s.x,s.y,"Centro de "+(refs[s.id]||"símbolo"),5);
  });
  S.dims.forEach(function(m){
    if(m.ar||(ex&&m.id===ex))return;
    cand(m.x1,m.y1,"Punta de medida",2);cand(m.x2,m.y2,"Punta de medida",2);
  });
  return best?{x:r1(best.x),y:r1(best.y),magnet:true,lb:best.lb}:null;
}
/* el punto para el inicio de una medida, o para una punta que se arrastra: el del imán si se pegó a algo, si no el de siempre */
function dimPtSnap(p,pt,ex){
  if(imanOn()){var m=magnetPick(p,imanTol(pt),ex);if(m)return m}
  return snapPt(p);
}
/* el final de una medida nueva: el imán, o si no el de siempre (nodos y alinear con el inicio) */
function dimEndSnap(a,p,pt){
  if(imanOn()){var m=magnetPick(p,imanTol(pt));if(m)return m}
  return snapEnd(a,p);
}
/* el círculo verde (y la etiqueta) en el sitio donde se pegó */
function magMark(q,withLb){
  if(!q||!q.lb)return;
  var k=view.k;
  el(gOv,"circle",{cx:q.x,cy:q.y,r:11/k,fill:"#fff","fill-opacity":.35,stroke:MAGC,"stroke-width":3/k});
  el(gOv,"circle",{cx:q.x,cy:q.y,r:2.8/k,fill:MAGC});
  if(withLb&&!lupaDiceLb()){
    var r=stageRect(),sy=(q.y-view.cy)*k+r.height/2;
    pill(gOv,q.x,q.y+(sy<52?1:-1)*28/k,q.lb);
  }
}
/* con el ratón (sin tocar nada) la Medida ya muestra a qué se va a pegar */
function imanHoverMove(e){
  var on=e.pointerType==="mouse"&&(TOOL==="dim"||TOOL==="arrow")&&!drag&&!fdEdit&&imanOn();
  if(!on){if(imanHover){imanHover=null;renderOverlay()}return}
  var q=magnetPick(toWorld(e.clientX,e.clientY),imanTol("mouse"));
  if(!q&&!imanHover)return;
  if(q&&imanHover&&q.x===imanHover.x&&q.y===imanHover.y&&q.lb===imanHover.lb)return;
  imanHover=q;renderOverlay();
}
/* la barra que sale con Medida o Pared elegidas y nada más: prender o apagar el imán y la lupa */
function toolInsp(box){
  box.hidden=false;box.classList.add("tool");   // la barra deja pasar los toques: se puede medir o dibujar por debajo
  var ar=TOOL==="arrow",dim=TOOL==="dim"||ar;
  var ti=h("div",{class:"ti"},[h("span",{text:ar?"Flecha":(dim?"Medida":"Pared")}),h("i",{text:ar?"arrastra de donde sale a donde apunta":(dim?"arrastra de punta a punta":"arrastra para dibujarla")})]);
  box.appendChild(ti);
  if(ar)arToolInsp(box);
  if(dim){
    var bi=mkBtn("Imán","mini"+(imanOn()?" on":""),function(){imanSet(!imanOn());renderInsp()},"Que la medida se pegue a esquinas, bordes de puertas y ventanas");
    bi.setAttribute("aria-pressed",imanOn()?"true":"false");box.appendChild(bi);
  }
  var bl=mkBtn("Lupa","mini"+(lupaOn()?" on":""),function(){lupaSet(!lupaOn());renderInsp()},"Una lupa arriba del dedo para acomodar con precisión");
  bl.setAttribute("aria-pressed",lupaOn()?"true":"false");box.appendChild(bl);
  var be=mkBtn("Eje","mini"+(ejOn()?" on":""),function(){ejSet(!ejOn());renderInsp()},"Quédate quieto un momento y se fija el punto: al mover recto, la x o la y no se mueve");
  be.setAttribute("aria-pressed",ejOn()?"true":"false");box.appendChild(be);
  var ft=(dim?(imanOn()?"Se pega a esquinas, bordes y centros.":"Sin imán: la punta cae donde sueltas."):"")+(ejOn()?(dim?" ":"")+"Quieto un momento: fija el eje.":"");
  if(ft&&!ar)box.appendChild(h("div",{class:"fine",text:ft}));
}
