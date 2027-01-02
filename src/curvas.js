/* ================= PAREDES CURVAS =================
   Una pared curva son varios tramos rectos sobre un arco: así los ambientes, el 3D, las ventanas y los materiales
   funcionan igual que en cualquier pared. Cada tramo guarda w.cv = {g: la curva, a: punto inicial, b: punto final}.
   Cuánto sale y cuántos tramos tiene se leen del dibujo (así siguen bien si se gira o se refleja el plano). */
var CV_TRAMOS=[[3,"3 tramos (ventanal)"],[5,"5 tramos"],[8,"8 tramos (suave)"],[12,"12 tramos"],[16,"16 tramos (muy suave)"]];

/* puntos del arco de A a B que sale h (con signo: + hacia la izquierda de A→B en pantalla), en n tramos */
function curvaPts(A,B,h,n){
  var dx=B.x-A.x,dy=B.y-A.y,c=Math.hypot(dx,dy)||1,ux=dx/c,uy=dy/c,s=h<0?-1:1,nx=-uy*s,ny=ux*s,i,out=[];
  h=Math.min(Math.abs(h),c/2);
  var R=(c*c/4+h*h)/(2*h),med=Math.asin(Math.min(1,c/(2*R))),cx=(A.x+B.x)/2-nx*(R-h),cy=(A.y+B.y)/2-ny*(R-h);
  for(i=0;i<=n;i++){var t=-med+2*med*i/n;out.push([r1(cx+nx*R*Math.cos(t)+ux*R*Math.sin(t)),r1(cy+ny*R*Math.cos(t)+uy*R*Math.sin(t))])}
  return out;
}

/* lo que hay de la curva (o de una pared recta): extremos, tramos en orden, huecos y cuánto sale */
function curvaLeer(w){
  if(!w)return null;
  var cv=w.cv,ws,a,b;
  if(cv&&S.nodes[cv.a]&&S.nodes[cv.b]){ws=S.walls.filter(function(x){return x.cv&&x.cv.g===cv.g});a=cv.a;b=cv.b}
  else{ws=[w];a=w.a;b=w.b;cv=null}
  var path=[],nod=a,used={},L=0,k=0;
  while(nod!==b&&k++<200){
    var s=ws.filter(function(x){return!used[x.id]&&(x.a===nod||x.b===nod)})[0];if(!s)break;
    used[s.id]=1;var g=wallGeom(s),fwd=s.a===nod;
    path.push({w:s,fwd:fwd,s0:L,L:g?g.L:0});L+=g?g.L:0;nod=fwd?s.b:s.a;
  }
  var A=S.nodes[a],B=S.nodes[b],r={a:a,b:b,cv:cv,path:path,L:L,h:0,ok:nod===b&&path.length===ws.length,por:""};
  if(!r.ok)r.por="La curva se editó a mano (falta un tramo): ya no se puede volver a calcular";
  var otras=0;
  path.forEach(function(p,i){
    if(!i)return;var n=p.fwd?p.w.a:p.w.b;
    otras+=S.walls.filter(function(x){return(x.a===n||x.b===n)&&!used[x.id]}).length;
  });
  if(r.ok&&otras){r.ok=false;r.por="Hay paredes unidas a la curva: quítalas o muévelas para cambiarla"}
  if(cv&&A&&B){
    var dx=B.x-A.x,dy=B.y-A.y,c=Math.hypot(dx,dy)||1,nx=-dy/c,ny=dx/c;
    path.forEach(function(p){var n=S.nodes[p.fwd?p.w.b:p.w.a],d=(n.x-A.x)*nx+(n.y-A.y)*ny;if(Math.abs(d)>Math.abs(r.h))r.h=d});
    /* con pocos tramos ningún punto cae justo en la panza: se despeja el arco que pasa por el primer punto */
    var nn=path.length;
    if(nn>1){
      var best=0,bd=1e9,i;
      var P=S.nodes[path[0].fwd?path[0].w.b:path[0].w.a],alto=(P.x-A.x)*nx+(P.y-A.y)*ny,sg=alto<0?-1:1;
      for(i=1;i<=400;i++){var h=c/2*i/400,q=curvaPts(A,B,sg*h,nn)[1],e=Math.hypot(q[0]-P.x,q[1]-P.y);if(e<bd){bd=e;best=sg*h}}
      r.h=best;
    }
  }
  return r;
}

/* la curva de una pared: hM cuánto sale (m, con signo) y n tramos. hM = 0 la deja recta otra vez */
function curvar(wid,hM,n){
  var w=wallOf(wid),R=curvaLeer(w);if(!R)return null;
  if(!R.ok){toast(R.por);return null}
  var A=S.nodes[R.a],B=S.nodes[R.b],c=dist(A.x,A.y,B.x,B.y),h=hM*S.ppm;
  if(c<.4*S.ppm&&h){toast("La pared es muy corta para curvarla");return null}
  h=Math.max(-c/2,Math.min(c/2,h));n=Math.max(2,Math.min(24,n|0||8));
  /* los huecos, como fracción del largo de la curva */
  var ops=[],ids={};
  R.path.forEach(function(p){ids[p.w.id]=p});
  S.wins.forEach(function(v){var p=ids[v.w];if(!p)return;var ini=p.fwd?v.off:p.L-v.off-v.len,m=v.len0&&Math.abs(v.len-v.len1)<1.5;
    ops.push({v:v,u:(p.s0+ini+v.len/2)/R.L,len:m?v.len0:v.len})});
  var base=R.path[0].w,attr=["mat","mx","g","cu","ly","lk"];
  S.walls=S.walls.filter(function(x){return!ids[x.id]});
  var pts=Math.abs(h)<1?[[A.x,A.y],[B.x,B.y]]:curvaPts(A,B,h,n),nodos=[R.a],i,news=[],L=0;
  for(i=1;i<pts.length-1;i++){var nid=newNode(pts[i][0],pts[i][1]);nodos.push(nid)}
  nodos.push(R.b);
  var g=pts.length>2?(R.cv?R.cv.g:newId("cv")):null;
  for(i=0;i<nodos.length-1;i++){
    var s={id:i===0?base.id:newId("w"),a:nodos[i],b:nodos[i+1]};
    attr.forEach(function(k){if(base[k]!=null)s[k]=base[k]});
    if(g)s.cv={g:g,a:R.a,b:R.b};
    S.walls.push(s);var gm=wallGeom(s);news.push({w:s,s0:L,L:gm.L});L+=gm.L;
  }
  ops.forEach(function(o){
    var c_=o.u*L,p=news[news.length-1],j;for(j=0;j<news.length;j++)if(c_<=news[j].s0+news[j].L){p=news[j];break}
    var len=Math.min(o.len,p.L),off=Math.max(0,Math.min(p.L-len,c_-p.s0-len/2));
    o.v.w=p.w.id;o.v.off=r1(off);o.v.len=r1(len);
    if(o.v.len<o.len-1){o.v.len0=r1(o.len);o.v.len1=o.v.len}else{delete o.v.len0;delete o.v.len1}
  });
  cleanNodes();normWins();
  return{id:news[0].w.id,L:L,n:news.length,achicados:ops.filter(function(o){return o.v.len<o.len-1}).length};
}

/* hacia dónde sale al curvarla la primera vez: para afuera del cuarto, si se sabe cuál es */
function curvaAfuera(w){
  var g=wallGeom(w);if(!g)return 1;
  var mx=(g.A.x+g.B.x)/2,my=(g.A.y+g.B.y)/2,d=cotaHalf()+.25*S.ppm,nx=-g.uy,ny=g.ux;
  var mas=rmFaceAt(mx+nx*d,my+ny*d),menos=rmFaceAt(mx-nx*d,my-ny*d);
  if(!mas!==!menos)return mas?-1:1;
  var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  S.walls.forEach(function(x){var q=wallGeom(x);if(!q)return;[q.A,q.B].forEach(function(n){x0=Math.min(x0,n.x);x1=Math.max(x1,n.x);y0=Math.min(y0,n.y);y1=Math.max(y1,n.y)})});
  return(mx-(x0+x1)/2)*nx+(my-(y0+y1)/2)*ny<0?-1:1;
}
function curvaHaz(wid,hM,n,msg){
  var r=curvar(wid,hM,n);if(!r)return;
  commit();selectObj({kind:"wall",id:r.id});
  toast(r.achicados?"Ojo: "+r.achicados+(r.achicados===1?" hueco quedó más angosto":" huecos quedaron más angostos")+" para caber en su tramo":msg);
}
/* en la ficha de la pared */
function curvaInsp(box,o){
  var R=curvaLeer(o);if(!R)return;
  function pon(e){e.classList.add("cvw");box.appendChild(e)}     // en el celular van en «Medidas y mover»
  if(!o.cv){
    pon(mkBtn("Curvar pared","",function(){var c=selObj();if(!c)return;var g=wallGeom(c),h=Math.min(.6,g.L/S.ppm/5);curvaHaz(c.id,h*curvaAfuera(c),8,"Pared curva: cambia cuánto sale o los tramos en su ficha")},"Darle forma de arco (se puede volver recta)"));
    return;
  }
  var hm=R.h/S.ppm,n=R.path.length;
  var inp=mkNum(lenNumM(Math.abs(hm)),function(v){var c=selObj();if(!c)return;curvaHaz(c.id,(hm<0?-1:1)*Math.max(0,v),n,v>0?"Curva cambiada":"La pared quedó recta")},"Cuánto sale la curva desde la línea recta, en "+unName(),"len");
  pon(h("label",{class:"f"},["Curva: cuánto sale ("+unAb()+")",inp]));
  var sl=h("select",{"aria-label":"Tramos de la curva",class:"tipo"}),hay=false;
  CV_TRAMOS.forEach(function(q){var op=h("option",{value:q[0],text:q[1]});if(q[0]===n){op.selected=true;hay=true}sl.appendChild(op)});
  if(!hay){var op=h("option",{value:n,text:n+" tramos"});op.selected=true;sl.appendChild(op)}
  sl.addEventListener("change",function(){var c=selObj();if(c)curvaHaz(c.id,hm,+sl.value,"Curva en "+sl.value+" tramos")});
  pon(sl);
  pon(h("p",{class:"fine cvinfo",text:"Curva de "+lenTextM(R.L/S.ppm)+" en "+n+" tramos. Las ventanas van en un tramo."}));
  pon(mkBtn("Curvar al otro lado","",function(){var c=selObj();if(c)curvaHaz(c.id,-hm,n,"La curva quedó hacia el otro lado")}));
  pon(mkBtn("Volver recta","",function(){var c=selObj();if(c)curvaHaz(c.id,0,1,"La pared quedó recta")}));
}
