/* ================= LLEVAR HASTA LA PARED =================
   En «Ajustar», debajo de «Mover», hay una fila con flechas que terminan en una barra (→|).
   Cada una mueve lo elegido hacia ese lado hasta que toque la pared más cercana.
   · Una pieza (toma, luz, texto, medida...) se mide por la caja de su dibujo; la pared, por su borde de afuera.
   · Una pared se mueve de lado hasta tocar otra pared (las que están pegadas a ella no cuentan, se estiran).
   · Una ventana corre por su pared hasta el extremo de ese lado (o hasta la pared que cruza ahí).
   · Con varias piezas elegidas se mueve todo junto y se detiene cuando la primera toca una pared. */
function pwFace(){return cotaHalf()+WLW}   // medio grueso de la pared como se dibuja, con su contorno
/* caja del dibujo de cada símbolo, respecto a su centro: [x0,y0,x1,y1] */
var SYM_BOX={
  t120:[-10,-10,10,10],t240:[-10,-10,10,10],gfci:[-10,-10,10,10],sw:[-14,-17,12,17],tab:[-16,-11,16,11],
  ac:[-17.5,-10,17.5,10],vent:[-12.5,-12.5,12.5,12.5],ext:[-12,-12,12,12],ducha:[-12.5,-12.5,12.5,12.5],
  cal:[-12.5,-12.5,12.5,12.5],bomba:[-12.5,-12.5,12.5,12.5],est:[-13,-13,13,13],sw2:[-19.5,-15.5,18,15.5],
  sw3:[-18.5,-17,17,17],tv:[-13,-10,13,10],dat:[-13.5,-12.5,13.5,9.5],apl:[-15.5,-10,15.5,15],
  ref:[-15,-15,15,15],emerg:[-14.5,-11,14.5,10.5],humo:[-12,-12,12,12],lin:[-18.5,-6,18.5,6],timb:[-10.5,-10,10.5,11.5],
  caja:[-10,-10,10,10],med:[-14.5,-11,14.5,11],
  mot1:[-14,-14,14,14],mot3:[-14,-14,14,14],masa:[-15.5,-14,15.5,16.5],moli:[-15.5,-14,15.5,16.5],pica:[-15.5,-14,15.5,16.5],mezc:[-15.5,-14,15.5,16.5]
};
function symBoxBase(s){
  if(s.t==="luz"){var r=(+s.r||13)+1;return[-r,-r,r,r]}
  return SYM_BOX[s.t]||SYM_BOX.t120;
}
/* la caja de como se ve ahora: con el tamaño del símbolo (y el de pantalla, si es fijo) */
function symBox(s){
  var b=symBoxBase(s),k=symKd(s);
  return k===1?b:[b[0]*k,b[1]*k,b[2]*k,b[3]*k];
}
function boxPoly(cx,cy,b,deg){
  var a=(deg||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(function(q){
    return{x:cx+q[0]*c-q[1]*s,y:cy+q[0]*s+q[1]*c};
  });
}
/* la pared como la ve el ojo: grueso con contorno y puntas cuadradas */
function wallPoly(w){
  var g=wallGeom(w);if(!g)return null;
  var ex=g.ux*pwFace(),ey=g.uy*pwFace(),nx=g.nx*pwFace(),ny=g.ny*pwFace();
  var ax=g.A.x-ex,ay=g.A.y-ey,bx=g.B.x+ex,by=g.B.y+ey;
  return[{x:ax+nx,y:ay+ny},{x:bx+nx,y:by+ny},{x:bx-nx,y:by-ny},{x:ax-nx,y:ay-ny}];
}
/* los polígonos que ocupa una pieza (una ventana no tiene: corre por su pared) */
function pieceShapes(kind,o){
  if(kind==="sym")return[boxPoly(o.x,o.y,symBox(o),o.rot)];
  if(kind==="obj")return[boxPoly(o.x,o.y,[-o.w/2,-o.h/2,o.w/2,o.h/2],o.rot)];
  if(kind==="txt")return[extentPts("txt",o)];
  if(kind==="dim")return[[{x:o.x1,y:o.y1},{x:o.x2,y:o.y2}]];
  if(kind==="wall"){var p=wallPoly(o);return p?[p]:[]}
  return[];
}
function polyCenter(P){
  var x=0,y=0;P.forEach(function(q){x+=q.x;y+=q.y});
  return{x:x/P.length,y:y/P.length};
}
/* Moviendo el polígono P (convexo) por la dirección (vx,vy), ¿cuándo toca a Q? (ejes de separación)
   devuelve {tin,tout}: desde tin hasta tout se cruzan; null si nunca se cruzan */
function sweepHit(P,Q,vx,vy){
  var tin=-Infinity,tout=Infinity,pi,i,k,d,polys=[P,Q];
  for(pi=0;pi<2;pi++){
    var poly=polys[pi],n=poly.length;
    for(i=0;i<n;i++){
      var a=poly[i],b=poly[(i+1)%n],ex=b.x-a.x,ey=b.y-a.y,len=Math.hypot(ex,ey);
      if(len<1e-9)continue;
      var nx=-ey/len,ny=ex/len,p0=Infinity,p1=-Infinity,q0=Infinity,q1=-Infinity;
      for(k=0;k<P.length;k++){d=P[k].x*nx+P[k].y*ny;if(d<p0)p0=d;if(d>p1)p1=d}
      for(k=0;k<Q.length;k++){d=Q[k].x*nx+Q[k].y*ny;if(d<q0)q0=d;if(d>q1)q1=d}
      var vn=vx*nx+vy*ny;
      if(Math.abs(vn)<1e-9){
        if(p1<=q0+1e-6||q1<=p0+1e-6)return null;   // separadas para siempre en este eje
        continue;
      }
      var t1=(q0-p1)/vn,t2=(q1-p0)/vn,lo=Math.min(t1,t2),hi=Math.max(t1,t2);
      if(lo>tin)tin=lo;
      if(hi<tout)tout=hi;
      if(tin>=tout-1e-9)return null;
    }
  }
  return{tin:tin,tout:tout};
}
/* cuánto se puede mover lo que ocupan los polígonos «shapes» por v antes de tocar una pared.
   exclW / exclN: paredes y nodos que no cuentan (las que se mueven con la pieza). null: no hay pared de ese lado */
function wallStop(shapes,v,exclW,exclN){
  if(LAY.hide.wall)return null;
  var best=null;
  S.walls.forEach(function(w){
    if(exclW[w.id]||exclN[w.a]||exclN[w.b]||!grpOn(w,true))return;   // una pared oculta (por su grupo) tampoco frena
    var Q=wallPoly(w),g=wallGeom(w);if(!Q||!g)return;
    var across=Math.abs(v[0]*g.nx+v[1]*g.ny),qc=polyCenter(Q);
    shapes.forEach(function(P){
      var hit=sweepHit(P,Q,v[0],v[1]);if(!hit)return;
      var t;
      if(hit.tout<=1e-6)return;                      // esa pared ya quedó atrás
      if(hit.tin<-1e-6){                             // ya está encima de esa pared
        if(across<.5)return;                         // una pared paralela al camino no estorba
        var pc=polyCenter(P);
        if((qc.x-pc.x)*v[0]+(qc.y-pc.y)*v[1]<=0)return;   // el centro de la pared quedó atrás
        t=0;
      }else t=hit.tin;
      if(best===null||t<best)best=t;
    });
  });
  return best;
}
/* ventana: cuánto puede correr por su pared hacia ese lado; se detiene antes de una pared que cruza en el extremo */
function winEdgeDist(o,d){
  var q=winVals(o),sp=winSpan(o),w=wallOf(o.w);if(!sp||!w)return 0;
  var g=sp.g,firstA=aIsFirst(g),low=(d==="l"||d==="u");
  var node=low?(firstA?w.a:w.b):(firstA?w.b:w.a),cap=0;
  S.walls.forEach(function(x){
    if(x.id===w.id||(x.a!==node&&x.b!==node))return;
    var gx=wallGeom(x);
    if(gx&&Math.abs(gx.ux*g.uy-gx.uy*g.ux)>.3)cap=pwFace();
  });
  var maxFrom=Math.max(0,q.L-q.len),target=clamp(low?cap:q.L-q.len-cap,0,maxFrom);
  return low?Math.max(0,q.from-target):Math.max(0,target-q.from);
}
/* quita las centésimas que sobran, para quedar pegada sin meterse en la pared */
function floor1(t){return Math.floor(t*10+1e-6)/10}

/* una pieza elegida: la lleva hasta la pared de ese lado */
function toWall(d){
  var o=selObj();if(!o||!moveOk(sel.kind,o,d))return false;
  var k=sel.kind,v=dirVec(d),t;
  if(k==="win"){
    t=floor1(winEdgeDist(o,d));
    if(t<.2){toast("Ya está en el extremo de su pared");return false}
    return moveSelBy(d,t);
  }
  var shapes=pieceShapes(k,o),exclW={},exclN={},mv=v,u;
  if(k==="wall"){
    var g=wallGeom(o);if(!g)return false;
    var s=v[0]*g.nx+v[1]*g.ny>=0?1:-1;
    mv=[g.nx*s,g.ny*s];exclW[o.id]=1;exclN[o.a]=1;exclN[o.b]=1;
  }
  t=wallStop(shapes,mv,exclW,exclN);
  if(t===null){toast("No hay pared de ese lado");return false}
  t=floor1(t);
  if(t<.2){toast("Ya está pegada a la pared");return false}
  u=t;
  if(k==="wall"){var gg=wallGeom(o);u=t/Math.max(.5,Math.abs(v[0]*gg.nx+v[1]*gg.ny))}
  return moveSelBy(d,u);
}
/* varias piezas elegidas: se mueven juntas hasta que la primera toca una pared */
function toWallMulti(d){
  var objs=msObjs(),v=dirVec(d),shapes=[],exclW={},exclN={};
  objs.forEach(function(x){
    if(x.kind==="wall"){exclW[x.id]=1;exclN[x.o.a]=1;exclN[x.o.b]=1}
    if(x.kind!=="win")pieceShapes(x.kind,x.o).forEach(function(p){shapes.push(p)});
  });
  if(!shapes.length){toast("Las ventanas solas corren por su pared: usa las flechas");return false}
  var t=wallStop(shapes,v,exclW,exclN);
  if(t===null){toast("No hay pared de ese lado");return false}
  t=floor1(t);
  if(t<.2){toast("Ya están pegadas a la pared");return false}
  msApply(msSnapshot(),v[0]*t,v[1]*t);
  if(commit()){ensureVisible();return true}
  toast("No se pudo mover en esa dirección");return false;
}
/* la fila «A pared»: cuatro flechas con barra en la punta */
function wallBtn(d,fn,label){
  var rot=d==="r"?0:(d==="d"?90:(d==="l"?180:-90));
  var b=h("button",{type:"button",class:"bt sq ar pw"});
  b.setAttribute("aria-label",label);b.setAttribute("data-w",d);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate('+rot+' 12 12)"><path d="M3 12h13M10.5 6.5L16 12l-5.5 5.5M20.5 5v14"/></g></svg>';
  b.addEventListener("click",function(){fn(d)});
  return b;
}
function wallBtnRow(fn,label,okFn){
  var out=[];
  [["l","izquierda"],["r","derecha"],["u","arriba"],["d","abajo"]].forEach(function(x){
    var b=wallBtn(x[0],fn,label+x[1]);
    if(okFn)b.disabled=!okFn(x[0]);
    out.push(b);
  });
  return out;
}
