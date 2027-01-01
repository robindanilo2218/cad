/* ================= ÁNGULO FIJO AL ARRASTRAR =================
   Con el dedo (o el ratón) nunca cambia el ángulo de una pared, medida o cota que ya está dibujada: el ángulo se escribe
   solo en el menú del objeto («Ángulo»).
   · La punta de una medida o cota que se arrastra corre por su misma línea: cambia el largo, no la dirección. El imán y la
     alineación jalan a lo largo de esa línea; si el sitio notable queda a un lado, la punta queda a su altura.
   · La punta de una pared hace lo mismo y las paredes que salen de ese punto se acomodan sin girar: se corren o se
     estiran lo mínimo (si una esquina es de un cuarto, el cuarto se hace más ancho o más largo, sin torcerse).
   · Mover una pared entera, o varias piezas juntas, tampoco gira nada.
   Se dibuja una pared o medida nueva como siempre (ahí el ángulo sale del dedo). En Ajustes se puede apagar («Libre»). */
var AFKEY=KEY+"-angfijo",afV=null,AF_MIN=5,AF_LAT=.06,AF_MAXF=500;
function afOn(){
  if(afV==null){try{afV=localStorage.getItem(AFKEY)}catch(_){}afV=afV==="0"?"0":"1"}
  return afV==="1";
}
function afSet(on){afV=on?"1":"0";try{localStorage.setItem(AFKEY,afV)}catch(_){}}

/* la punta fija F y la dirección u (largo 1) de ella hacia la punta que se arrastra; null si es un punto sin largo */
function afLine(F,E,keep){
  var L=dist(F.x,F.y,E.x,E.y);
  return L>.5?{F:{x:F.x,y:F.y},u:{x:(E.x-F.x)/L,y:(E.y-F.y)/L},keep:keep}:null;
}
function afWallLine(o,h){
  var E=S.nodes[h==="a"?o.a:o.b],keep=h==="a"?o.b:o.a,F=S.nodes[keep];
  return E&&F?afLine(F,E,keep):null;
}
function afDimLine(o,h){
  return h==="1"?afLine({x:o.x2,y:o.y2},{x:o.x1,y:o.y1},null):afLine({x:o.x1,y:o.y1},{x:o.x2,y:o.y2},null);
}

/* dónde queda la punta que se arrastra: sobre la línea que sale de F con dirección u, lo más cerca posible del dedo p.
   Se pega, en este orden, a: un sitio notable de la medida (imán, solo si exD es la medida que se arrastra), una esquina de
   pared que cae justo sobre la línea, la x o la y de otra esquina, y la cuadrícula de 5. Nunca pasa por F (no se voltea).
   Devuelve {x,y,t,magnet,lb}: t es el largo; lb dice a qué se pegó (si hace falta una etiqueta). */
function afEnd(F,u,p,exN,exD,pt){
  var tol=clamp(12/view.k,4,16),t0=(p.x-F.x)*u.x+(p.y-F.y)*u.y,nx=-u.y,ny=u.x,t=null,lb=null,hit=false,i,n,m,d,bd,gp=null;
  if(t0<AF_MIN)t0=AF_MIN;
  if(exD!=null&&imanOn()){
    m=magnetPick(p,imanTol(pt),exD);
    if(m){
      d=(m.x-F.x)*u.x+(m.y-F.y)*u.y;
      if(d>=AF_MIN){t=d;hit=Math.abs((m.x-F.x)*nx+(m.y-F.y)*ny)<=AF_LAT;lb=hit?m.lb:"En línea con: "+m.lb;if(!hit)gp=m}
    }
  }
  if(t==null){
    bd=tol;
    for(i in S.nodes){
      if(i===exN)continue;n=S.nodes[i];
      if(Math.abs((n.x-F.x)*nx+(n.y-F.y)*ny)>AF_LAT)continue;
      d=(n.x-F.x)*u.x+(n.y-F.y)*u.y;if(d<AF_MIN)continue;
      var dd=dist(p.x,p.y,n.x,n.y);
      if(dd<bd){bd=dd;t=d;hit=true}
    }
  }
  if(t==null){
    bd=tol*.7;
    for(i in S.nodes){
      if(i===exN)continue;n=S.nodes[i];
      if(Math.abs(u.x)>.3){d=(n.x-F.x)/u.x;if(d>=AF_MIN&&Math.abs(d-t0)*Math.abs(u.x)<bd){bd=Math.abs(d-t0)*Math.abs(u.x);t=d;gp=n}}
      if(Math.abs(u.y)>.3){d=(n.y-F.y)/u.y;if(d>=AF_MIN&&Math.abs(d-t0)*Math.abs(u.y)<bd){bd=Math.abs(d-t0)*Math.abs(u.y);t=d;gp=n}}
    }
  }
  if(t==null){
    if(Math.abs(u.x)===1)t=(snapTo(F.x+t0*u.x,5)-F.x)/u.x;
    else if(Math.abs(u.y)===1)t=(snapTo(F.y+t0*u.y,5)-F.y)/u.y;
    else t=snapTo(t0,5);
    if(t<AF_MIN)t=AF_MIN;
  }
  var ex=F.x+t*u.x,ey=F.y+t*u.y;
  return{x:ex,y:ey,t:t,magnet:hit,lb:lb,gd:gp&&dist(gp.x,gp.y,ex,ey)>.5?{x1:gp.x,y1:gp.y,x2:ex,y2:ey}:null};
}

/* Que cada pared conserve el ángulo que tenía al empezar el arrastre mientras unos nodos se mueven.
   nodes0: los nodos al empezar. pins: [[id,x,y],…] los que se llevan a un lugar nuevo. still: ids de nodos que no se mueven.
   Devuelve la lista [[id,x,y],…] de los pins y de los demás nodos de las mismas paredes que hay que correr: lo mínimo posible
   (mínimos cuadrados). Cada pared pide que su punta final siga en su línea: n·(B−A)=0, con n perpendicular a su dirección. */
function holdAngles(nodes0,pins,still){
  var fx={},R={},adj={},ws=[],free=[],fi={},rows=[],i,j,k,id,w,q;
  pins.forEach(function(c){var n=nodes0[c[0]];if(n)fx[c[0]]=[c[1]-n.x,c[2]-n.y]});
  (still||[]).forEach(function(s){if(nodes0[s]&&!fx[s])fx[s]=[0,0]});
  S.walls.forEach(function(w){
    var A=nodes0[w.a],B=nodes0[w.b];if(!A||!B)return;
    (adj[w.a]=adj[w.a]||[]).push(w);(adj[w.b]=adj[w.b]||[]).push(w);
  });
  /* los nodos que se tocan por paredes con algún nodo movido */
  var cola=Object.keys(fx);
  cola.forEach(function(s){R[s]=1});
  while(cola.length){
    id=cola.pop();
    (adj[id]||[]).forEach(function(w){[w.a,w.b].forEach(function(s){if(!R[s]){R[s]=1;cola.push(s)}})});
  }
  Object.keys(R).forEach(function(s){if(!fx[s]){fi[s]=free.length;free.push(s)}});
  if(!free.length)return pins;
  /* una fila por pared: n·(δB−δA)=r, con δ lo que se mueve cada nodo */
  var inc=free.map(function(){return[]});
  S.walls.forEach(function(w){
    var A=nodes0[w.a],B=nodes0[w.b];if(!A||!B||!R[w.a])return;
    var fa=fx[w.a],fb=fx[w.b];if(fa&&fb)return;               // los dos se llevan a su lugar: nada que acomodar
    var dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy);if(L<1e-6)return;
    var nx=-dy/L,ny=dx/L,r=0,ri=rows.length;
    if(fb)r-=nx*fb[0]+ny*fb[1];else inc[fi[w.b]].push([ri,nx,ny]);
    if(fa)r+=nx*fa[0]+ny*fa[1];else inc[fi[w.a]].push([ri,-nx,-ny]);
    rows.push(r);
  });
  var m=rows.length;
  if(!m||m>AF_MAXF)return pins;
  /* G=C·Cᵀ (con un pelo en la diagonal por si hay filas repetidas) y G·λ=r */
  var G=[],b=rows.slice();
  for(i=0;i<m;i++){G.push(new Array(m));for(j=0;j<m;j++)G[i][j]=0;G[i][i]=1e-9}
  inc.forEach(function(L){
    for(i=0;i<L.length;i++)for(j=0;j<L.length;j++)G[L[i][0]][L[j][0]]+=L[i][1]*L[j][1]+L[i][2]*L[j][2];
  });
  for(i=0;i<m;i++){
    var pv=i,mx=Math.abs(G[i][i]);
    for(j=i+1;j<m;j++)if(Math.abs(G[j][i])>mx){mx=Math.abs(G[j][i]);pv=j}
    if(mx<1e-12)continue;
    if(pv!==i){q=G[i];G[i]=G[pv];G[pv]=q;q=b[i];b[i]=b[pv];b[pv]=q}
    for(j=i+1;j<m;j++){
      var f=G[j][i]/G[i][i];if(!f)continue;
      for(k=i;k<m;k++)G[j][k]-=f*G[i][k];
      b[j]-=f*b[i];
    }
  }
  var lam=new Array(m);
  for(i=m-1;i>=0;i--){
    var s=b[i];for(j=i+1;j<m;j++)s-=G[i][j]*lam[j];
    lam[i]=Math.abs(G[i][i])<1e-12?0:s/G[i][i];
  }
  var out=pins.slice();
  inc.forEach(function(L,vi){
    var dx=0,dy=0,n=nodes0[free[vi]];
    L.forEach(function(c){dx+=lam[c[0]]*c[1];dy+=lam[c[0]]*c[2]});
    dx=Math.round(dx*1000)/1000;dy=Math.round(dy*1000)/1000;
    if(dx||dy)out.push([free[vi],n.x+dx,n.y+dy]);
  });
  return out;
}
/* un nodo de la punta que se arrastra de una pared: va a q sobre su línea y las vecinas se acomodan sin girar */
function afNode(d,p){
  var q=afEnd(d.lk.F,d.lk.u,p,d.id,null,null);
  d.mag=q;
  restoreGeo(d.s0);
  var L=holdAngles(d.s0.nodes,[[d.id,q.x,q.y]],[d.lk.keep]);
  if(lkFrena(L)){if(!d.lkd){d.lkd=1;lkAvisoPared()}}else moveNodes(L);
}
