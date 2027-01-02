/* ================= ENDEREZAR Y ALINEAR LAS PAREDES =================
   Las paredes casi derechas (a menos de 5° y con menos de 20 cm de desvío) quedan derechas, y las que van casi en la misma línea
   (a menos de 8 cm) quedan en la misma línea: los cuartos vecinos calzan y las medidas salen a la misma altura. Lo que está pegado
   a una pared que se corre (tomas, interruptores, muebles, tubos, medidas) se corre con ella. Las paredes en diagonal no se tocan. */
var END_ANG=Math.tan(5*Math.PI/180),END_DESV=.2,END_JUNTA=.08,END_HUECO=.3,END_COLA=.25;   // las cuatro últimas, en metros

/* el valor del medio contando el largo de cada pared: la pared larga se queda donde está y las cortas se acomodan */
function endMed(v){
  v=v.slice().sort(function(a,b){return a[0]-b[0]});
  var T=0,s=0,i;for(i=0;i<v.length;i++)T+=v[i][1];
  for(i=0;i<v.length;i++){s+=v[i][1];if(s>=T/2-1e-9)return v[i][0]}
  return v[0][0];
}
function endGrupo(ns,ax,ot,peso){
  var lo=1e9,hi=-1e9,min=1e9,max=-1e9,v=[];
  ns.forEach(function(k){var n=S.nodes[k];lo=Math.min(lo,n[ot]);hi=Math.max(hi,n[ot]);min=Math.min(min,n[ax]);max=Math.max(max,n[ax]);v.push([n[ax],peso[k]||1])});
  return{ns:ns,v:endMed(v),lo:lo,hi:hi,min:min,max:max};
}
/* para un eje ("y": paredes acostadas; "x": paredes paradas): qué valor le toca a cada nodo */
function endEje(ax){
  /* dos paredes que se montan por su grosor son la misma, aunque los ejes estén a más de END_JUNTA */
  var ot=ax==="y"?"x":"y",ppm=S.ppm,desv=END_DESV*ppm,junta=Math.max(END_JUNTA*ppm,Math.min(1.7*cotaHalf(),.15*ppm)),hueco=END_HUECO*ppm,pad={},peso={},G={},out={},lin,hubo,i,j;
  function raiz(k){while(pad[k]!==k){pad[k]=pad[pad[k]];k=pad[k]}return k}
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g||w.cv)return;                        // los tramos de una pared curva se quedan como están
    var al=Math.abs(g.B[ot]-g.A[ot]),fu=Math.abs(g.B[ax]-g.A[ax]);
    if(al<1||fu>Math.min(al*END_ANG,desv))return;                 // de otro sentido, o en diagonal a propósito
    [w.a,w.b].forEach(function(k){if(pad[k]==null){pad[k]=k;peso[k]=0}peso[k]+=g.L});
    pad[raiz(w.a)]=raiz(w.b);
  });
  Object.keys(pad).forEach(function(k){var r=raiz(k);(G[r]=G[r]||[]).push(k)});
  /* una cadena de tramos que en total se desvía mucho es una pendiente a propósito: se deja */
  lin=Object.keys(G).map(function(r){return endGrupo(G[r],ax,ot,peso)}).filter(function(L){return L.max-L.min<=desv*1.5});
  do{
    hubo=false;lin.sort(function(a,b){return a.v-b.v});
    for(i=0;i<lin.length&&!hubo;i++)for(j=i+1;j<lin.length&&lin[j].v-lin[i].v<=junta;j++){
      if(lin[j].lo>lin[i].hi+hueco||lin[i].lo>lin[j].hi+hueco)continue;     // lejos a lo largo: son paredes distintas
      lin[i]=endGrupo(lin[i].ns.concat(lin[j].ns),ax,ot,peso);lin.splice(j,1);hubo=true;break;
    }
  }while(hubo);
  lin.forEach(function(L){L.ns.forEach(function(k){out[k]=L.v})});
  /* las puntas sueltas (de las paredes del otro sentido) que caen casi sobre una de esas líneas */
  S.walls.forEach(function(w){if(w.cv)[w.a,w.b].forEach(function(k){if(k!==w.cv.a&&k!==w.cv.b&&pad[k]==null)pad[k]=k})});   // ni sus puntos de en medio
  Object.keys(S.nodes).forEach(function(k){
    if(pad[k]!=null)return;
    var n=S.nodes[k],best=null,bd=junta;
    lin.forEach(function(L){var d=Math.abs(n[ax]-L.v);if(d<=bd&&n[ot]>=L.lo-hueco&&n[ot]<=L.hi+hueco){bd=d;best=L}});
    if(best)out[k]=best.v;
  });
  return out;
}
/* qué nodos se corren y adónde: {mv:{nodo:[x,y]}, n: paredes que cambian} */
function endPlan(min){
  var Y=endEje("y"),X=endEje("x"),mv={};
  Object.keys(S.nodes).forEach(function(k){
    var q=S.nodes[k],x=X[k]!=null?r1(X[k]):q.x,y=Y[k]!=null?r1(Y[k]):q.y;
    if(Math.abs(x-q.x)>min||Math.abs(y-q.y)>min)mv[k]=[x,y];
  });
  return{mv:mv,n:S.walls.filter(function(w){return mv[w.a]||mv[w.b]}).length};
}
/* las puntas que sobran: paredes cortitas, sin puertas ni ventanas, con un extremo que no llega a ningún lado */
function endColgajos(){
  var uso={},max=END_COLA*S.ppm;
  S.walls.forEach(function(w){uso[w.a]=(uso[w.a]||0)+1;uso[w.b]=(uso[w.b]||0)+1});
  return S.walls.filter(function(w){
    var g=wallGeom(w);if(w.lk||!g||g.L>max||S.wins.some(function(v){return v.w===w.id}))return false;
    return[w.a,w.b].some(function(k){
      if(uso[k]!==1)return false;
      var n=S.nodes[k];
      return !S.walls.some(function(o){if(o===w)return false;var h=wallGeom(o);return h&&distSeg(n.x,n.y,h.A.x,h.A.y,h.B.x,h.B.y).d<3});
    });
  });
}
/* cuántas paredes están chuecas o desalineadas por más de 1 cm, o sobran */
function endCuenta(){return S.walls.length?endPlan(.01*S.ppm).n+endColgajos().length:0}

/* lo pegado a una pared que se corre se corre igual: cada sentido mira la pared más cercana */
function endSegs(mv){
  return S.walls.map(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];if(!A||!B)return null;
    var da=mv[w.a]?[mv[w.a][0]-A.x,mv[w.a][1]-A.y]:[0,0],db=mv[w.b]?[mv[w.b][0]-B.x,mv[w.b][1]-B.y]:[0,0],dx=Math.abs(B.x-A.x),dy=Math.abs(B.y-A.y);
    if(dx<=dy*END_ANG*2)return{v:1,c:(A.x+B.x)/2,lo:Math.min(A.y,B.y),hi:Math.max(A.y,B.y),a:A.y,b:B.y,da:da[0],db:db[0]};
    if(dy<=dx*END_ANG*2)return{v:0,c:(A.y+B.y)/2,lo:Math.min(A.x,B.x),hi:Math.max(A.x,B.x),a:A.x,b:B.x,da:da[1],db:db[1]};
    return null;
  }).filter(Boolean);
}
function endDelta(segs,bx,alcance){
  var out=[0,0],best=[alcance+1e-6,alcance+1e-6];
  segs.forEach(function(s){
    var ax=s.v?0:1,lo=s.v?bx.x0:bx.y0,hi=s.v?bx.x1:bx.y1,olo=s.v?bx.y0:bx.x0,ohi=s.v?bx.y1:bx.x1;
    if(ohi<s.lo-alcance||olo>s.hi+alcance)return;
    var d=Math.max(0,lo-s.c,s.c-hi);
    if(d>best[ax])return;
    best[ax]=d;
    out[ax]=s.da+(s.db-s.da)*(s.b===s.a?0:clamp(((olo+ohi)/2-s.a)/(s.b-s.a),0,1));
  });
  return out;
}
function endPunto(segs,o,kx,ky,alcance){
  var x=o[kx],y=o[ky],d=endDelta(segs,{x0:x,x1:x,y0:y,y1:y},alcance);
  o[kx]=r1(x+d[0]);o[ky]=r1(y+d[1]);
}
/* una medida acostada o parada se corre entera: sus puntas siguen a las paredes, pero la línea no se tuerce */
function endMedida(segs,q,alcance){
  var h=Math.abs(q.y1-q.y2)<.6,v=Math.abs(q.x1-q.x2)<.6,a=endDelta(segs,{x0:q.x1,x1:q.x1,y0:q.y1,y1:q.y1},alcance),b=endDelta(segs,{x0:q.x2,x1:q.x2,y0:q.y2,y1:q.y2},alcance);
  if(!q.ar&&h&&!v)a[1]=b[1]=(a[1]+b[1])/2;
  if(!q.ar&&v&&!h)a[0]=b[0]=(a[0]+b[0])/2;
  q.x1=r1(q.x1+a[0]);q.y1=r1(q.y1+a[1]);q.x2=r1(q.x2+b[0]);q.y2=r1(q.y2+b[1]);
}
/* las medidas que van casi a la misma altura (o columna) quedan a la misma */
function endAlineaMedidas(){
  var junta=END_JUNTA*S.ppm*1.5,hueco=END_HUECO*S.ppm*2;
  [["y1","y2","x1","x2"],["x1","x2","y1","y2"]].forEach(function(k){
    var L=(S.dims||[]).filter(function(q){return !q.ar&&Math.abs(q[k[0]]-q[k[1]])<.6}).sort(function(a,b){return a[k[0]]-b[k[0]]}),hechas={};
    L.forEach(function(q){
      if(hechas[q.id])return;
      var grupo=[q],lo=Math.min(q[k[2]],q[k[3]]),hi=Math.max(q[k[2]],q[k[3]]);
      L.forEach(function(p){
        if(p===q||hechas[p.id]||Math.abs(p[k[0]]-q[k[0]])>junta)return;
        var a=Math.min(p[k[2]],p[k[3]]),b=Math.max(p[k[2]],p[k[3]]);
        if(a>hi+hueco||lo>b+hueco)return;
        grupo.push(p);lo=Math.min(lo,a);hi=Math.max(hi,b);
      });
      grupo.forEach(function(p){hechas[p.id]=1;p[k[0]]=p[k[1]]=q[k[0]]});
    });
  });
}
/* después de mover: se unen las puntas que quedaron juntas, se parten las paredes que pasan sobre una esquina y se quitan las repetidas */
function endTopo(ids){
  var m={},guard=0,hubo=true,seen={},fuera={};
  ids.forEach(function(k){m[k]=1;if(S.nodes[k])m[mergeNodeAt(k,1.5)]=1});
  while(hubo&&guard++<300){
    hubo=false;
    var used={};S.walls.forEach(function(w){used[w.a]=1;used[w.b]=1});
    for(var i=0;i<S.walls.length&&!hubo;i++){
      var w=S.walls[i],g=wallGeom(w);if(!g)continue;
      for(var k in used){
        if(k===w.a||k===w.b||!(m[k]||m[w.a]||m[w.b]))continue;
        var n=S.nodes[k],q=distSeg(n.x,n.y,g.A.x,g.A.y,g.B.x,g.B.y);
        if(q.d<1.5&&q.t*g.L>1.5&&(1-q.t)*g.L>1.5){splitWall(w,k);hubo=true;break}
      }
    }
  }
  S.walls.forEach(function(w){
    var key=w.a<w.b?w.a+"|"+w.b:w.b+"|"+w.a,o=seen[key];
    if(!o){seen[key]=w;return}
    fuera[w.id]=1;
    if(w.mat&&!o.mat)o.mat=w.mat;
    if(w.lk)o.lk=1;
    var rev=w.a!==o.a,g=wallGeom(o);
    if(w.ac&&!o.ac)o.ac=rev?{p:w.ac.m,m:w.ac.p}:w.ac;       // las caras siguen a su lado
    S.wins.forEach(function(v){
      if(v.w!==w.id)return;
      var off=rev?g.L-v.off-v.len:v.off;
      if(S.wins.some(function(u){return u!==v&&u.w===o.id&&u.off<off+v.len-2&&off<u.off+u.len-2})){v.w=null;return}   // ya había otra ahí
      v.w=o.id;v.off=r1(off);
      if(rev){
        if(v.k==="d"||v.k==="c"||v.k==="g"){if(v.sd===-1)delete v.sd;else v.sd=-1}
        if(v.k==="d"){if(v.hg)delete v.hg;else v.hg=1}
      }
    });
  });
  S.walls=S.walls.filter(function(w){return !fuera[w.id]});
  cleanNodes();normWins();
}
/* deja derecho el plano (o solo las esquinas que diga filtro); devuelve cuántas paredes cambió. No guarda en el historial: eso lo hace quien la llama */
function endAplica(filtro){
  var P=endPlan(.15),ids=Object.keys(P.mv),mv={};
  if(filtro)ids=ids.filter(filtro);
  ids=ids.filter(function(k){return!lkFrena([[k,P.mv[k][0],P.mv[k][1]]])});     // lo bloqueado no se endereza
  if(!ids.length)return endSobras(filtro);
  ids.forEach(function(k){mv[k]=P.mv[k]});
  var cuantas=S.walls.filter(function(w){return mv[w.a]||mv[w.b]}).length;
  var ppm=S.ppm,media=cotaHalf(),segs=endSegs(mv),sync=(S.dims||[]).map(dimSynced);
  (S.syms||[]).forEach(function(s){if(s.lk)return;endPunto(segs,s,"x","y",media+.12*ppm)});
  (S.objs||[]).forEach(function(o){if(o.lk)return;
    var r=(o.rot||0)*Math.PI/180,c=Math.abs(Math.cos(r)),sn=Math.abs(Math.sin(r)),bw=c*o.w+sn*o.h,bh=sn*o.w+c*o.h;
    var d=endDelta(segs,{x0:o.x-bw/2,x1:o.x+bw/2,y0:o.y-bh/2,y1:o.y+bh/2},media+.05*ppm);
    o.x=r1(o.x+d[0]);o.y=r1(o.y+d[1]);
  });
  (S.pipes||[]).forEach(function(q){if(q.lk)return;endPunto(segs,q,"x1","y1",media+.12*ppm);endPunto(segs,q,"x2","y2",media+.12*ppm)});
  (S.dims||[]).forEach(function(q){if(!q.lk)endMedida(segs,q,.6*ppm)});
  moveNodes(ids.map(function(k){return[k,mv[k][0],mv[k][1]]}));
  endTopo(ids);
  endAlineaMedidas();
  (S.dims||[]).forEach(function(q,i){if(sync[i])q.s=dimRelabel(q)});
  return cuantas+endSobras(filtro);
}
function endSobras(filtro){
  var L=endColgajos();
  if(filtro)L=L.filter(function(w){return filtro(w.a)||filtro(w.b)});
  if(!L.length)return 0;
  var fuera={};L.forEach(function(w){fuera[w.id]=1});
  S.walls=S.walls.filter(function(w){return !fuera[w.id]});
  cleanNodes();normWins();
  return L.length;
}
/* antes (y después) de poner un ambiente: se endereza solo lo que toca su rectángulo, con las paredes enteras */
function endZona(R){
  var m=cotaHalf()+.25*S.ppm,dentro={},zona={};
  Object.keys(S.nodes).forEach(function(k){var n=S.nodes[k];if(n.x>=R.x0-m&&n.x<=R.x1+m&&n.y>=R.y0-m&&n.y<=R.y1+m)dentro[k]=1});
  S.walls.forEach(function(w){if(dentro[w.a]||dentro[w.b])zona[w.a]=zona[w.b]=1});
  var cerca=function(k){return !!zona[k]};
  if(!Object.keys(endPlan(.01*S.ppm).mv).some(cerca)&&!endColgajos().some(function(w){return cerca(w.a)||cerca(w.b)}))return 0;
  return endAplica(cerca);
}
/* antes de pegar un ambiente a un cuarto chueco, se enderezan las paredes de ese cuarto (las demás no se tocan) */
function endAlrededor(id){
  var q=ambList().filter(function(x){return x.r.id===id})[0];
  return q?endZona(rmBB(q.cor)):0;
}
function endBoton(){
  var n=endAplica();
  if(!n){toast("Las paredes ya están derechas y alineadas");return 0}
  sel=null;ms=null;commit();render();renderInsp();
  toast("Enderecé y alineé "+n+(n===1?" pared":" paredes"),"Deshacer",undo);
  return n;
}
