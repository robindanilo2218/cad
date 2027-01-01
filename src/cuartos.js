/* ================= CUARTOS: nombre, área, caras de pared y pintura =================
   S.rooms = [{id, n (nombre), x, y (un punto adentro, en unidades de hoja), ht (alto del techo en m; sin él vale el de toda la casa),
               ex (1: exterior, patio o balcón: no lleva techo)}]
   El contorno NO se guarda: sale de las paredes que rodean ese punto. Así sigue a las paredes cuando se mueven y, si el cuarto
   se abre, lo avisa. Todo se mide por dentro: del eje de la pared se resta medio grueso (el de «Grueso de pared», o el dibujado).
   Cada puerta y ventana descuenta su ancho × su alto de la cara de pared donde está (la ventana, de su antepecho hacia arriba).
   Pintura = paredes sin aberturas + techo, por las manos que se den, entre lo que rinde un galón. */
var RM={sig:"",faces:[],isig:"",infos:[]};
function rooms(){return S.rooms||[]}
function rmPolyArea(p){var a=0,i,n=p.length;for(i=0;i<n;i++)a+=p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1];return a/2}
function rmIn(p,x,y){
  var c=false,i,j,n=p.length;
  for(i=0,j=n-1;i<n;j=i++){
    if(((p[i][1]>y)!==(p[j][1]>y))&&(x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]))c=!c;
  }
  return c;
}
function rmSig(){
  var a=[],i,w,A,B;
  for(i=0;i<S.walls.length;i++){w=S.walls[i];A=S.nodes[w.a];B=S.nodes[w.b];if(A&&B)a.push(A.x,A.y,B.x,B.y)}
  return a.join(",");
}

/* ---------- los espacios cerrados que dejan las paredes ----------
   Las paredes se cortan donde otra las toca o las cruza y se unen los puntos que casi se tocan; lo que cuelga solo se quita;
   cada espacio cerrado es un recorrido por las paredes que lo rodean. */
function rmBuild(){
  var TOL=2.5,segs=[],P=[],E=[],edges={},i,u,k;
  S.walls.forEach(function(w){
    var A=S.nodes[w.a],B=S.nodes[w.b];
    if(A&&B&&(Math.abs(A.x-B.x)>.01||Math.abs(A.y-B.y)>.01))segs.push([A.x,A.y,B.x,B.y]);
  });
  if(!segs.length||segs.length>700)return[];
  function vid(x,y){for(var q=0;q<P.length;q++)if(Math.abs(P[q][0]-x)<=TOL&&Math.abs(P[q][1]-y)<=TOL)return q;P.push([x,y]);return P.length-1}
  segs.forEach(function(s,si){
    var x1=s[0],y1=s[1],dx=s[2]-x1,dy=s[3]-y1,L2=dx*dx+dy*dy,L=Math.sqrt(L2),cuts=[0,1],sj,o,t,den,tt,uu,ex,ey,pi;
    for(sj=0;sj<segs.length;sj++){
      if(sj===si)continue;o=segs[sj];
      /* los extremos de la otra pared que caen sobre esta (una T) */
      for(pi=0;pi<2;pi++){
        var px=o[pi*2],py=o[pi*2+1];
        t=((px-x1)*dx+(py-y1)*dy)/L2;
        if(t>0&&t<1&&Math.hypot(px-(x1+dx*t),py-(y1+dy*t))<=TOL&&t*L>TOL&&(1-t)*L>TOL)cuts.push(t);
      }
      /* dos paredes que se cruzan (una +) */
      ex=o[2]-o[0];ey=o[3]-o[1];den=dx*ey-dy*ex;
      if(Math.abs(den)>1e-9){
        tt=((o[0]-x1)*ey-(o[1]-y1)*ex)/den;uu=((o[0]-x1)*dy-(o[1]-y1)*dx)/den;
        if(tt*L>TOL&&(1-tt)*L>TOL&&uu>0&&uu<1)cuts.push(tt);
      }
    }
    cuts.sort(function(a,b){return a-b});
    var prev=vid(x1,y1),c,cur,key;
    for(c=1;c<cuts.length;c++){
      cur=c===cuts.length-1?vid(s[2],s[3]):vid(x1+dx*cuts[c],y1+dy*cuts[c]);
      if(cur!==prev){key=prev<cur?prev+"-"+cur:cur+"-"+prev;if(!edges[key]){edges[key]=1;E.push([prev,cur])}}
      prev=cur;
    }
  });
  var N=P.length,adj=[];
  for(i=0;i<N;i++)adj.push([]);
  E.forEach(function(e){adj[e[0]].push(e[1]);adj[e[1]].push(e[0])});
  /* lo que cuelga (una pared que termina sola) no cierra nada */
  var ch=true,n1;
  while(ch){ch=false;for(i=0;i<N;i++)if(adj[i].length===1){n1=adj[i][0];adj[n1].splice(adj[n1].indexOf(i),1);adj[i]=[];ch=true}}
  for(i=0;i<N;i++)(function(i){
    adj[i].sort(function(a,b){return Math.atan2(P[a][1]-P[i][1],P[a][0]-P[i][0])-Math.atan2(P[b][1]-P[i][1],P[b][0]-P[i][0])});
  })(i);
  var seen={},faces=[];
  for(u=0;u<N;u++)for(k=0;k<adj[u].length;k++){
    var v=adj[u][k];if(seen[u+">"+v])continue;
    var poly=[],a=u,b=v,guard=0,nb,ix,nx;
    while(!seen[a+">"+b]&&guard++<4000){
      seen[a+">"+b]=1;poly.push(P[a]);
      nb=adj[b];ix=nb.indexOf(a);nx=nb[(ix-1+nb.length)%nb.length];
      a=b;b=nx;
    }
    var ar=rmPolyArea(poly);
    /* los espacios de adentro salen con área positiva; el de afuera, negativa */
    if(ar>4&&poly.length>=3)faces.push({pts:poly,area:ar});
  }
  return faces;
}
function rmFaces(){
  var sig=rmSig();
  if(RM.sig!==sig||!RM.faces){RM.sig=sig;RM.faces=rmBuild();RM.isig=""}
  return RM.faces;
}
/* el espacio cerrado más chico que contiene el punto */
function rmFaceAt(x,y){
  var fs=rmFaces(),best=null,i;
  for(i=0;i<fs.length;i++)if((!best||fs[i].area<best.area)&&rmIn(fs[i].pts,x,y))best=fs[i];
  return best;
}
/* los cuartos que acompañan a una selección de paredes (selWall = {idDePared:1}): los que tienen TODAS sus paredes elegidas.
   Con cada uno van los muebles y las gradas cuyo centro cae adentro. Devuelve {rooms:[ids], objs:[ids]} */
function rmOwned(selWall){
  var out={rooms:[],objs:[]},rs=rooms(),segs=[],seen={};
  if(!rs.length)return out;
  S.walls.forEach(function(w){
    if(!selWall||!selWall[w.id])return;
    var A=S.nodes[w.a],B=S.nodes[w.b];if(A&&B)segs.push([A.x,A.y,B.x,B.y]);
  });
  if(!segs.length)return out;
  function onSel(x,y){
    for(var i=0;i<segs.length;i++){
      var s=segs[i],dx=s[2]-s[0],dy=s[3]-s[1],L2=dx*dx+dy*dy,t=L2>0?((x-s[0])*dx+(y-s[1])*dy)/L2:0;
      t=Math.max(0,Math.min(1,t));
      if(Math.hypot(x-(s[0]+dx*t),y-(s[1]+dy*t))<=3)return true;
    }
    return false;
  }
  rs.forEach(function(r){
    var f=rmFaceAt(r.x,r.y),n,i,ok=!!f,p,q;
    if(!ok)return;
    n=f.pts.length;
    for(i=0;i<n&&ok;i++){p=f.pts[i];q=f.pts[(i+1)%n];if(!onSel((p[0]+q[0])/2,(p[1]+q[1])/2))ok=false}
    if(!ok)return;
    out.rooms.push(r.id);
    (S.objs||[]).forEach(function(o){if(!seen[o.id]&&rmIn(f.pts,o.x,o.y)){seen[o.id]=1;out.objs.push(o.id)}});
  });
  return out;
}
/* las esquinas del espacio: se quitan los puntos donde una pared sigue derecho */
function rmCorners(pts){
  var a=pts.slice(),ch=true,i,p0,p1,p2,ax,ay,bx,by,la,lb;
  while(ch&&a.length>3){
    ch=false;
    for(i=0;i<a.length;i++){
      p0=a[(i-1+a.length)%a.length];p1=a[i];p2=a[(i+1)%a.length];
      ax=p1[0]-p0[0];ay=p1[1]-p0[1];bx=p2[0]-p1[0];by=p2[1]-p1[1];la=Math.hypot(ax,ay);lb=Math.hypot(bx,by);
      if(la<1e-6||lb<1e-6||(Math.abs(ax*by-ay*bx)<=.02*la*lb&&ax*bx+ay*by>0)){a.splice(i,1);ch=true;break}
    }
  }
  return a;
}
/* el contorno corrido d hacia adentro (esquinas en inglete); los espacios de adentro se recorren con el cuarto a la derecha */
function rmInset(pts,d){
  var n=pts.length,out=[],i,p0,p1,p2,ax,ay,al,bx,by,bl,n1x,n1y,n2x,n2y,k;
  for(i=0;i<n;i++){
    p0=pts[(i-1+n)%n];p1=pts[i];p2=pts[(i+1)%n];
    ax=p1[0]-p0[0];ay=p1[1]-p0[1];al=Math.hypot(ax,ay)||1;bx=p2[0]-p1[0];by=p2[1]-p1[1];bl=Math.hypot(bx,by)||1;
    n1x=-ay/al;n1y=ax/al;n2x=-by/bl;n2y=bx/bl;
    k=d/Math.max(.25,1+n1x*n2x+n1y*n2y);
    out.push([p1[0]+(n1x+n2x)*k,p1[1]+(n1y+n2y)*k]);
  }
  return out;
}
/* un buen lugar para el nombre: el centro, o el medio del tramo más largo si el centro cae fuera (cuartos en L) */
function rmLabelPt(poly){
  var a=rmPolyArea(poly),cx=0,cy=0,i,n=poly.length,j,c;
  for(i=0;i<n;i++){j=(i+1)%n;c=poly[i][0]*poly[j][1]-poly[j][0]*poly[i][1];cx+=(poly[i][0]+poly[j][0])*c;cy+=(poly[i][1]+poly[j][1])*c}
  if(Math.abs(a)>1e-6){cx/=6*a;cy/=6*a}else{cx=poly[0][0];cy=poly[0][1]}
  if(rmIn(poly,cx,cy))return[cx,cy];
  var xs=[],y=cy,p,q,best=null,bl=-1;
  for(i=0;i<n;i++){p=poly[i];q=poly[(i+1)%n];if((p[1]>y)!==(q[1]>y))xs.push(p[0]+(y-p[1])*(q[0]-p[0])/(q[1]-p[1]))}
  xs.sort(function(u,v){return u-v});
  for(i=0;i+1<xs.length;i+=2)if(xs[i+1]-xs[i]>bl){bl=xs[i+1]-xs[i];best=(xs[i]+xs[i+1])/2}
  return[best==null?poly[0][0]:best,y];
}

/* ---------- las cuentas de cada cuarto ---------- */
function rmHt(r){return r&&r.ht>0?r.ht:((S.par&&S.par.ht>0)?S.par.ht:2.6)}

/* ---------- techo a una, dos y cuatro aguas ----------
   r.tk: 1 = a una agua, 2 = a dos aguas, 3 = a cuatro aguas (sin él el techo es plano, de alto r.ht).
   r.hb: el otro alto (m): en la una agua, el del borde alto (r.ht es el del borde bajo); en la de dos aguas, el de la cumbrera, en el centro (r.ht es el de los aleros, los bordes).
   r.td: en la una agua, cuál borde es el bajo (0 arriba, 1 derecha, 2 abajo, 3 izquierda); en la de dos aguas, hacia dónde corre la cumbrera (0 horizontal, 1 vertical).
   El alto sube parejo del borde bajo al alto (o de los aleros a la cumbrera) a lo largo de la caja del cuarto. */
function rmRoofOn(r){return!!r&&!r.ex&&(r.tk===1||r.tk===2||r.tk===3)}
function rmHb(r){return r&&r.hb>0?r.hb:rmHt(r)+1}
/* al girar un cuarto 90°, 180° o 270° (en el sentido de las agujas) el borde bajo o la cumbrera giran con él; con otros ángulos queda como estaba */
function rmRoofRot(r,deg){
  var q=Math.round(deg/90),k,td;
  if(!(r.tk===1||r.tk===2)||Math.abs(deg-q*90)>1e-6)return;
  k=((q%4)+4)%4;if(!k)return;
  td=r.tk===1?((r.td|0)+k)%4:((r.td|0)+k)%2;
  if(td)r.td=td;else delete r.td;
}
function rmBB(pts){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,i;for(i=0;i<pts.length;i++){x0=Math.min(x0,pts[i][0]);x1=Math.max(x1,pts[i][0]);y0=Math.min(y0,pts[i][1]);y1=Math.max(y1,pts[i][1])}return{x0:x0,y0:y0,x1:x1,y1:y1}}
/* el alto del techo (m) del cuarto r en el punto (x,y) de la hoja; bb es la caja del cuarto */
function rmRoofH(r,bb,x,y){
  var lo=rmHt(r),hi=rmHb(r),w=bb.x1-bb.x0,l=bb.y1-bb.y0,t;
  if(r.tk===3){
    t=Math.min(w,l)>0?Math.min(x-bb.x0,bb.x1-x,y-bb.y0,bb.y1-y)/(Math.min(w,l)/2):1;
    return lo+(hi-lo)*clamp(t,0,1);
  }
  if(r.tk===2){
    if((r.td|0)===1)t=w>0?Math.abs(x-(bb.x0+bb.x1)/2)/(w/2):1;else t=l>0?Math.abs(y-(bb.y0+bb.y1)/2)/(l/2):1;
    return hi-(hi-lo)*clamp(t,0,1);
  }
  switch(r.td|0){
    case 1:t=w>0?(bb.x1-x)/w:0;break;
    case 2:t=l>0?(bb.y1-y)/l:0;break;
    case 3:t=w>0?(x-bb.x0)/w:0;break;
    default:t=l>0?(y-bb.y0)/l:0
  }
  return lo+(hi-lo)*clamp(t,0,1);
}
/* el alto promedio a lo largo de una cara de pared (de a a b) */
function rmFaceH(r,bb,a,b){var k,s=0,N=12;for(k=0;k<N;k++)s+=rmRoofH(r,bb,a[0]+(b[0]-a[0])*(k+.5)/N,a[1]+(b[1]-a[1])*(k+.5)/N);return s/N}
/* el alto promedio sobre todo el piso del cuarto (para el volumen): se prueba una rejilla de puntos de adentro */
function rmAreaH(r,bb,poly){
  var N=32,dx=(bb.x1-bb.x0)/N,dy=(bb.y1-bb.y0)/N,i,j,s=0,c=0,x,y;
  if(!(dx>0&&dy>0))return rmHt(r);
  for(i=0;i<N;i++)for(j=0;j<N;j++){x=bb.x0+dx*(i+.5);y=bb.y0+dy*(j+.5);if(rmIn(poly,x,y)){s+=rmRoofH(r,bb,x,y);c++}}
  return c?s/c:rmHt(r);
}
/* cuánto más grande es el techo inclinado que su planta (para la pintura del techo) */
function rmRoofK(r,bb,ppm){
  var d=Math.abs(rmHb(r)-rmHt(r)),w=(bb.x1-bb.x0)/ppm,l=(bb.y1-bb.y0)/ppm,run=r.tk===3?Math.min(w,l)/2:(r.tk===2?((r.td|0)===1?w:l)/2:(((r.td|0)%2===1)?w:l));
  return run>0?Math.sqrt(1+(d/run)*(d/run)):1;
}
function rmInfos(){
  var rs=rooms();if(!rs.length)return[];
  var faces=rmFaces(),isig=RM.sig+"|"+JSON.stringify(rs)+"|"+JSON.stringify(S.wins)+"|"+S.ppm+"|"+(S.par?[S.par.ht,S.par.gw].join(","):"");
  if(RM.isig===isig)return RM.infos;
  var ppm=S.ppm,half=cotaHalf(),vl=winLabs(),used=[],infos=[];
  var ops=[];
  S.wins.forEach(function(v){
    var s=winSpan(v);if(!s)return;
    ops.push({v:v,mx:(s.x1+s.x2)/2,my:(s.y1+s.y2)/2,w:s.len/ppm,lab:vl[v.id]});
  });
  rs.forEach(function(r){
    var f=rmFaceAt(r.x,r.y),inf={r:r,ok:false};
    infos.push(inf);
    if(!f)return;
    var cor=rmCorners(f.pts),poly=rmInset(cor,half),n=cor.length,i;
    if(rmPolyArea(poly)<=0||poly.length<3)return;
    inf.ok=true;inf.f=f;inf.poly=poly;
    inf.dup=used.indexOf(f)>=0;used.push(f);
    var ht=rmHt(r),area=rmPolyArea(poly)/(ppm*ppm),perim=0,gross=0,open=0,roof=rmRoofOn(r),bb=roof?rmBB(cor):null;
    inf.ht=ht;inf.area=area;inf.faces=[];inf.cor=cor;inf.bb=bb;inf.roof=roof;
    for(i=0;i<n;i++){
      var c1=cor[i],c2=cor[(i+1)%n],q1=poly[i],q2=poly[(i+1)%n],len=Math.hypot(q2[0]-q1[0],q2[1]-q1[1])/ppm,hf=roof?rmFaceH(r,bb,q1,q2):ht,fc={i:i,x1:q1[0],y1:q1[1],x2:q2[0],y2:q2[1],len:len,gross:len*hf,hav:hf,open:0,items:[]};
      ops.forEach(function(op){
        var q=distSeg(op.mx,op.my,c1[0],c1[1],c2[0],c2[1]);
        if(q.d>3.5)return;
        var al=winAl(op.v),an=winAn(op.v),hx=roof?rmRoofH(r,bb,op.mx,op.my):ht,top=Math.min(an+al,hx),hh=Math.max(0,top-Math.min(an,hx)),a=op.w*hh;
        fc.items.push({id:op.v.id,lab:op.lab,k:winKind(op.v),w:op.w,h:hh,area:a});fc.open+=a;
      });
      fc.net=Math.max(0,fc.gross-fc.open);
      perim+=len;gross+=fc.gross;open+=fc.open;
      inf.faces.push(fc);
    }
    inf.perim=perim;inf.vol=area*(roof?rmAreaH(r,bb,poly):ht);inf.gross=gross;inf.open=open;inf.net=Math.max(0,gross-open);
    inf.hav=perim>0?gross/perim:ht;
    inf.ceil=r.ex?0:area*(roof?rmRoofK(r,bb,ppm):1);       // el techo inclinado es más grande que su planta
    inf.paint=inf.net+inf.ceil;
    inf.lab=rmLabelPt(poly);
    if(r.ld&&rmIn(poly,r.x+r.ld[0],r.y+r.ld[1]))inf.lab=[r.x+r.ld[0],r.y+r.ld[1]];
  });
  RM.isig=isig;RM.infos=infos;
  return infos;
}
function rmInfoOf(id){var l=rmInfos(),i;for(i=0;i<l.length;i++)if(l[i].r.id===id)return l[i];return null}
/* ---------- el alto del techo en cada punto (bajadas del recorrido, altura de las luces, si cabe el tablero) ----------
   Solo los cuartos con techo inclinado lo cambian; en todo lo demás vale el alto de toda la casa. La tabla de cada hoja se rehace cuando algo cambia (mosGen). */
var RMC={};
function rmRoofTable(i){
  var key=mosGen+"|"+(S.hojas?S.hojas.length:1),c=RMC[i],tb=[],prev=S,v;
  if(c&&c.key===key)return c.tb;
  try{
    v=hojaViews()[i];
    if(v&&(v.rooms||[]).some(rmRoofOn)){
      if(!v.act)S=viewHoja(i,prev);
      rmInfos().forEach(function(inf){if(inf.ok&&!inf.dup&&inf.roof)tb.push({r:inf.r,cor:inf.cor,bb:inf.bb,tol:Math.max(8,cotaHalf()+4)})});
    }
  }finally{S=prev}
  RMC[i]={key:key,tb:tb.length?tb:null};
  return RMC[i].tb;
}
/* el alto del techo (m) en el punto (x,y) (px) de la hoja i, o null si ahí vale el de toda la casa. Una caja pegada a la pared cuenta como del cuarto de ese lado */
function rmCeilAt(i,x,y){
  var tb=rmRoofTable(i),k,j,n,t,d,best=null,bd=1e9;
  if(!tb)return null;
  for(k=0;k<tb.length;k++)if(rmIn(tb[k].cor,x,y))return rmRoofH(tb[k].r,tb[k].bb,x,y);
  for(k=0;k<tb.length;k++){
    t=tb[k];n=t.cor.length;
    for(j=0;j<n;j++){d=distSeg(x,y,t.cor[j][0],t.cor[j][1],t.cor[(j+1)%n][0],t.cor[(j+1)%n][1]).d;if(d<bd){bd=d;best=t}}
  }
  return best&&bd<=best.tol?rmRoofH(best.r,best.bb,x,y):null;
}
/* «techo a una agua: de 2.4 a 3.6 m» */
function rmRoofTxt(r){return(r.tk===3?"techo a cuatro aguas: de ":(r.tk===2?"techo a dos aguas: de ":"techo a una agua: de "))+rmL(rmHt(r))+" a "+rmL(rmHb(r))+" "+unAb()}
/* tomas, luces e interruptores de cada cuarto (sale al pedir, no al dibujar) */
var RM_TOM={t120:1,t240:1,gfci:1},RM_LUZ={luz:1,apl:1,ref:1,emerg:1,lin:1},RM_INT={sw:1,sw2:1,sw3:1};
function rmCounts(){
  var infos=rmInfos(),out={};
  infos.forEach(function(inf){out[inf.r.id]={t:0,l:0,s:0}});
  S.syms.forEach(function(s){
    if(s.on===0)return;
    var k=RM_TOM[s.t]?"t":(RM_LUZ[s.t]?"l":(RM_INT[s.t]?"s":null));if(!k)return;
    var f=rmFaceAt(s.x,s.y);if(!f)return;
    for(var i=0;i<infos.length;i++)if(infos[i].ok&&infos[i].f===f&&!infos[i].dup){out[infos[i].r.id][k]++;break}
  });
  return out;
}

/* ---------- pintura: manos y lo que rinde un galón ---------- */
var RM_FT2=10.763910417,RM_UK="";
/* ¿las áreas van en pies cuadrados? Según la unidad del plano; la lista de medidas usa la suya (RM_UK) */
function rmFeet(){var k=RM_UK||unKey();return k==="ft"||k==="in"||k==="fi"}
function rmAU(){return rmFeet()?"ft²":"m²"}
function rmVU(){return rmFeet()?"ft³":"m³"}
function rmA(m2){return fmtDec(rmFeet()?m2*RM_FT2:m2,rmFeet()?1:2,unZeros())}
function rmV(m3){return fmtDec(rmFeet()?m3*RM_FT2*3.280839895:m3,rmFeet()?0:2,unZeros())}
function rmL(m){return unLen(m,false)}
function rmManos(){var v=S.par&&S.par.pm;return v>=1&&v<=6?Math.round(v):2}
/* m² por galón: sin elegir, 35 m² (350 ft² si el plano va en pies) */
function rmRinde(){var v=S.par&&S.par.py;return v>0?v:(rmFeet()?350/RM_FT2:35)}
function rmGal(paintM2){return paintM2*rmManos()/rmRinde()}
function rmGalTxt(g){return fmtDec(g,g<10?2:1,false)}
function rmSetManos(n){if(!S.par)S.par={};n=Math.round(n);if(n>=1&&n<=6&&n!==2)S.par.pm=n;else delete S.par.pm;commit()}
function rmSetRinde(areaInUnit){
  if(!S.par)S.par={};
  var m2=rmFeet()?areaInUnit/RM_FT2:areaInUnit;
  if(m2>=1&&m2<=500&&Math.abs(m2-(rmFeet()?350/RM_FT2:35))>1e-6)S.par.py=Math.round(m2*1000)/1000;else delete S.par.py;
  commit();
}
function rmTotals(){
  var t={n:0,area:0,perim:0,vol:0,gross:0,open:0,net:0,ceil:0,paint:0};
  rmInfos().forEach(function(inf){
    if(!inf.ok||inf.dup)return;
    t.n++;t.area+=inf.area;t.perim+=inf.perim;t.vol+=inf.vol;t.gross+=inf.gross;t.open+=inf.open;t.net+=inf.net;t.ceil+=inf.ceil;t.paint+=inf.paint;
  });
  return t;
}

/* ---------- dibujo: el color de fondo de cada cuarto y su nombre con el área ---------- */
function drawRoomsTint(g,screen){
  var infos=rmInfos();if(!infos.length)return;
  var gg=el(g,"g",{});
  infos.forEach(function(inf){
    if(!inf.ok||inf.dup)return;
    var z=inf.r.zona,zc=z==="c"?"#e08a1e":(z==="p"?"#7b4fd0":null);          // área común en naranja, privada en morado
    el(gg,"polygon",{points:inf.poly.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:zc||(inf.r.ex?GRN:INK),"fill-opacity":zc?.11:(inf.r.ex?.09:.035)});
  });
}
function drawRoomLabels(g,screen){
  if(DET_RECORTE)return;                 // en el plano chico de una hoja de detalle el nombre ya va en el título
  var infos=rmInfos();if(!infos.length)return;
  infos.forEach(function(inf){
    var r=inf.r,nm=r.n||"Cuarto";
    srand(hashStr(r.id));
    if(!inf.ok){
      if(screen)tx(g,r.x,r.y,nm+" · sin cerrar",{size:13.5,anchor:"middle",fill:RED,jit:.3,halo:3});
      return;
    }
    if(inf.dup)return;
    var L=rmLabGeom(inf),sz=L.sz,lx=inf.lab[0],ly=inf.lab[1],s2=L.s2,big=L.big,bw=L.bw;
    tx(g,lx,ly-(big?12:2),nm,{size:sz,cls:"hand",anchor:"middle",fill:INK,jit:.4,halo:3});
    var at=rmA(inf.area)+" "+rmAU(),zt=r.zona?at+" · "+(r.zona==="p"?"privada":"común"):at;
    if(big)tx(g,lx,ly+s2-6,textW(zt,s2)<bw*.95?zt:at,{size:s2,anchor:"middle",fill:"#667089",jit:.3,halo:3});
    if(big&&inf.roof)tx(g,lx,ly+s2*2-3,"techo "+rmL(rmHt(r))+" a "+rmL(rmHb(r))+" "+unAb(),{size:Math.max(9.5,s2*.88),anchor:"middle",fill:"#8a5a1e",jit:.2,halo:3});
  });
}
/* tamaño del letrero de un cuarto cerrado */
function rmLabGeom(inf){
  var nm=inf.r.n||"Cuarto",xs=inf.poly.map(function(p){return p[0]}),ys=inf.poly.map(function(p){return p[1]});
  var bw=Math.max.apply(null,xs)-Math.min.apply(null,xs),bh=Math.max.apply(null,ys)-Math.min.apply(null,ys);
  var sz=clamp(Math.min(bw,bh)*.14,12,23),w=textW(nm,sz,true);
  if(w>bw*.86){sz=Math.max(9,sz*bw*.86/w);w=textW(nm,sz,true)}
  return{sz:sz,w:w,bw:bw,s2:clamp(sz*.62,10,14.5),big:bw>=64&&bh>=46};
}
/* ¿el dedo cayó en las letras del nombre (o su área) de un cuarto? */
function roomNameHit(p){
  if(LAY.hide.room||LAY.lock.room||DET_RECORTE)return null;
  var infos=rmInfos(),pad=3/view.k,i;
  for(i=0;i<infos.length;i++){
    var inf=infos[i];if(!inf.ok||inf.dup)continue;
    var L=rmLabGeom(inf),lx=inf.lab[0],ly=inf.lab[1],w=Math.max(L.w,L.big?L.sz*3.2:0)/2+pad;
    if(Math.abs(p.x-lx)<=w&&p.y>=ly-(L.big?12:2)-L.sz*.8-pad&&p.y<=(L.big?ly+L.s2-3:ly-2+L.sz*.25)+pad)return inf.r;
  }
  return null;
}
/* en el nombre de un cuarto, ¿gana el cuarto sobre la pieza que está allí? Sí sobre muebles y terreno; sobre una lámpara u otro símbolo, si se tocó fuera de su dibujo */
function roomNameWins(o,p){
  if(sel&&sel.kind===o.kind&&sel.id===o.id||ms&&msHas(o))return false;
  if(o.kind!=="obj"&&o.kind!=="ter"&&o.kind!=="sym")return false;
  if(!roomNameHit(p))return false;
  if(o.kind!=="sym")return true;
  var s=byId(S.syms,o.id);return!!s&&dist(p.x,p.y,s.x,s.y)>symHalf(s);
}
/* el cuarto cerrado donde cae un punto (el más chico, si hay uno dentro de otro) */
function roomAt(p){
  if(LAY.hide.room||LAY.lock.room||DET_RECORTE)return null;
  var best=null,ba=1e18;
  rmInfos().forEach(function(inf){if(inf.ok&&!inf.dup&&inf.area<ba&&rmIn(inf.poly,p.x,p.y)){best=inf.r;ba=inf.area}});
  return best;
}
/* ¿se tocó el nombre de un cuarto? */
function roomLabelAt(p){
  if(LAY.hide.room||LAY.lock.room)return null;
  var infos=rmInfos(),i,best=null,bd=1e9;
  for(i=0;i<infos.length;i++){
    var inf=infos[i];if(!inf.ok||inf.dup)continue;
    var d=Math.hypot(p.x-inf.lab[0],p.y-(inf.lab[1]-4));
    if(d<=Math.max(26,30/view.k)&&d<bd){bd=d;best=inf.r}
  }
  return best;
}

/* un campo con un número suelto (manos de pintura, lo que rinde un galón) */
function rmInput(val,cb,label){
  var i=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":label});i.value=val;i._last=val;
  i.addEventListener("change",function(){var n=parseNum(i.value);if(n!=null&&n>0)cb(n);else i.value=i._last});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
/* ---------- poner y editar ---------- */
function roomNew(f,x,y){
  var poly=rmInset(rmCorners(f.pts),cotaHalf()),lp=rmPolyArea(poly)>0?rmLabelPt(poly):[x,y];
  if(!S.rooms)S.rooms=[];
  var n=S.rooms.length+1,r={id:newId("r"),n:"Cuarto "+n,x:r1(lp[0]),y:r1(lp[1])};
  S.rooms.push(r);return r;
}
function roomTap(p){
  var f=rmFaceAt(p.x,p.y);
  if(!f){toast("Ahí no hay un cuarto cerrado: revisa que las paredes se toquen");return}
  var infos=rmInfos(),i,ex=null;
  for(i=0;i<infos.length;i++)if(infos[i].ok&&infos[i].f===f){ex=infos[i].r;break}
  if(ex){roomDlg(ex.id);return}
  var r=roomNew(f,p.x,p.y);commit();render();
  roomDlg(r.id,true);
}
/* un cuarto por cada espacio cerrado que aún no tiene (con nombres «Cuarto 1», «Cuarto 2»…) */
function roomsAuto(){
  var fs=rmFaces().slice(),infos=rmInfos(),n=0;
  fs.sort(function(a,b){return a.area-b.area});
  var have=infos.filter(function(x){return x.ok}).map(function(x){return x.f});
  fs.forEach(function(f){
    if(have.indexOf(f)>=0)return;
    if(f.area<(.35*S.ppm)*(.35*S.ppm))return;   // menos de 0.35 × 0.35 m no es un cuarto
    roomNew(f,f.pts[0][0],f.pts[0][1]);n++;have.push(f);
  });
  if(n)commit();
  return n;
}
function roomDel(id){S.rooms=rooms().filter(function(r){return r.id!==id});if(!S.rooms.length)delete S.rooms;commit();render()}

/* ---------- la ventana de un cuarto ---------- */
var ROOM_KIND={v:"Ventana",f:"Ventana fija",d:"Puerta",c:"Puerta corrediza",h:"Hueco"};
/* el cuarto visto desde arriba: el borde bajo del techo en azul, el alto (o la cumbrera) en naranja, y flechas hacia donde sube */
function rmRoofFig(r){
  var sv=el(null,"svg",{viewBox:"0 0 220 92",width:"220",height:"92",role:"img","aria-label":"El cuarto visto desde arriba con el borde bajo del techo en azul y el alto en naranja"}),
      X0=60,X1=160,Y0=22,Y1=68,lo=rmL(rmHt(r))+" "+unAb(),hi=rmL(rmHb(r))+" "+unAb(),B="#2563eb",O="#c2410c",G="#667089",td=r.td|0;
  function ln(x1,y1,x2,y2,c,w,dash){el(sv,"line",{x1:x1,y1:y1,x2:x2,y2:y2,stroke:c,"stroke-width":w,"stroke-linecap":"round","stroke-dasharray":dash||"none"})}
  function tx(x,y,t,c,a){el(sv,"text",{x:x,y:y,"font-size":"11","font-weight":"600",fill:c,"text-anchor":a||"middle","font-family":"inherit"},t)}
  function ar(x1,y1,x2,y2){
    var a=Math.atan2(y2-y1,x2-x1),s=5;ln(x1,y1,x2,y2,G,1.6);
    ln(x2,y2,x2-s*Math.cos(a-.5),y2-s*Math.sin(a-.5),G,1.6);ln(x2,y2,x2-s*Math.cos(a+.5),y2-s*Math.sin(a+.5),G,1.6);
  }
  el(sv,"rect",{x:X0,y:Y0,width:X1-X0,height:Y1-Y0,fill:"#f4f6fb",stroke:"#aab2c5","stroke-width":1});
  if(r.tk===3){
    var q=rmInfoOf(r.id),b=q&&q.cor?rmBB(q.cor):null,ver=b&&(b.y1-b.y0)>(b.x1-b.x0)*1.02,mx=(X0+X1)/2,my=(Y0+Y1)/2;
    var p1=ver?[mx,Y0+12]:[X0+23,my],p2=ver?[mx,Y1-12]:[X1-23,my];
    ln(X0,Y0,X1,Y0,B,4);ln(X0,Y1,X1,Y1,B,4);ln(X0,Y0,X0,Y1,B,4);ln(X1,Y0,X1,Y1,B,4);
    (ver?[[X0,Y0,p1],[X1,Y0,p1],[X0,Y1,p2],[X1,Y1,p2]]:[[X0,Y0,p1],[X0,Y1,p1],[X1,Y0,p2],[X1,Y1,p2]]).forEach(function(k){ln(k[0],k[1],k[2][0],k[2][1],O,2)});
    ln(p1[0],p1[1],p2[0],p2[1],O,3);
    tx(X0-4,my+4,lo,B,"end");tx(X1+4,my+4,lo,B,"start");tx(mx,Y0-6,hi+" (cumbrera)",O);
  }else if(r.tk===2){
    if(td===1){                                       // cumbrera vertical: los aleros son los lados izquierdo y derecho
      ln(X0,Y0,X0,Y1,B,4);ln(X1,Y0,X1,Y1,B,4);ln((X0+X1)/2,Y0,(X0+X1)/2,Y1,O,3,"5 4");
      ar(X0+6,(Y0+Y1)/2,(X0+X1)/2-6,(Y0+Y1)/2);ar(X1-6,(Y0+Y1)/2,(X0+X1)/2+6,(Y0+Y1)/2);
      tx(X0-4,(Y0+Y1)/2+4,lo,B,"end");tx(X1+4,(Y0+Y1)/2+4,lo,B,"start");tx((X0+X1)/2,Y0-6,hi+" (cumbrera)",O);
    }else{                                            // cumbrera horizontal: los aleros son arriba y abajo
      ln(X0,Y0,X1,Y0,B,4);ln(X0,Y1,X1,Y1,B,4);ln(X0,(Y0+Y1)/2,X1,(Y0+Y1)/2,O,3,"5 4");
      ar((X0+X1)/2,Y0+6,(X0+X1)/2,(Y0+Y1)/2-5);ar((X0+X1)/2,Y1-6,(X0+X1)/2,(Y0+Y1)/2+5);
      tx((X0+X1)/2,Y0-6,lo,B);tx((X0+X1)/2,Y1+14,lo,B);tx(X1+4,(Y0+Y1)/2+4,hi,O,"start");tx(X0-4,(Y0+Y1)/2+4,"cumbrera",O,"end");
    }
  }else{
    var cx=(X0+X1)/2,cy=(Y0+Y1)/2;
    if(td===0){ln(X0,Y0,X1,Y0,B,4);ln(X0,Y1,X1,Y1,O,4);ar(cx,Y0+6,cx,Y1-6);tx(cx,Y0-6,lo+" (bajo)",B);tx(cx,Y1+14,hi+" (alto)",O)}
    else if(td===2){ln(X0,Y1,X1,Y1,B,4);ln(X0,Y0,X1,Y0,O,4);ar(cx,Y1-6,cx,Y0+6);tx(cx,Y1+14,lo+" (bajo)",B);tx(cx,Y0-6,hi+" (alto)",O)}
    else if(td===1){ln(X1,Y0,X1,Y1,B,4);ln(X0,Y0,X0,Y1,O,4);ar(X1-6,cy,X0+6,cy);tx(X1+4,cy+4,lo,B,"start");tx(X0-4,cy+4,hi,O,"end")}
    else{ln(X0,Y0,X0,Y1,B,4);ln(X1,Y0,X1,Y1,O,4);ar(X0+6,cy,X1-6,cy);tx(X0-4,cy+4,lo,B,"end");tx(X1+4,cy+4,hi,O,"start")}
  }
  return sv;
}
function roomDlg(id,fresh){
  var d=$("dlg");d.textContent="";
  var r=null;rooms().forEach(function(x){if(x.id===id)r=x});
  if(!r){d.hidden=true;return}
  var inf=rmInfoOf(id);
  function cerrar(){d._room=null;d.hidden=true;render()}
  d._room=id;
  var ttl=h("h3",{text:r.n||"Cuarto"}),kids=[ttl];
  /* al cambiar un dato la ventana se rearma un momento después, para no comerse el toque que la cambió de botón */
  function later(){setTimeout(function(){if(!d.hidden&&d._room===id)roomDlg(id)},320)}
  var nm=h("input",{type:"text",value:r.n||"",maxlength:"30","aria-label":"Nombre del cuarto",placeholder:"Nombre, por ejemplo Cocina"});
  nm.addEventListener("change",function(){r.n=nm.value.trim().slice(0,30);commit();render();ttl.textContent=r.n||"Cuarto"});
  nm.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();nm.blur()}});
  kids.push(h("label",{class:"f"},["Nombre",nm]));
  if(inf&&inf.ok){
    kids.push(h("div",{class:"acts l amb"},[
      mkBtn("Ver ambiente","on",function(){cerrar();ambOpen(id)},"Este cuarto en planta, 3D y pared por pared, con su piso y cielo"),
      mkBtn("Editar o mover","",function(){cerrar();armOpen({edit:id})},"Cambiar sus medidas, puertas y ventanas, o ponerlo arriba, abajo o a un lado de otro ambiente"),
      mkBtn("Hoja de detalle","",function(){cerrar();var nm=detCrear(id);if(nm)toast("Hoja «"+nm+"»: planta, paredes y materiales","Volver",detIr)},"Una hoja aparte de este cuarto, con sus paredes y materiales, que se actualiza sola"),
      endCuenta()?mkBtn("Enderezar paredes","",function(){cerrar();endBoton()},"Hay paredes chuecas o desalineadas: dejarlas derechas y en línea"):null]));
    kids.push(h("p",{class:"ambdirt",text:"Poner otro ambiente pegado a este:"}));
    /* en cruz, como queda en el plano: arriba, a los lados y abajo del cuarto */
    kids.push(h("div",{class:"ambcruz"},[["arriba","↑ Arriba"],["izquierda","← Izquierda"],["derecha","→ Derecha"],["abajo","↓ Abajo"]].map(function(q){
      var b=mkBtn(q[1],"",function(){cerrar();armOpen({from:id,side:q[0]})},"Armar un ambiente nuevo "+(q[0]==="arriba"||q[0]==="abajo"?q[0]+" de este":"a la "+q[0]+" de este"));
      b.setAttribute("data-lado",q[0]);return b;
    }).concat([h("span",{class:"ambcmid",text:r.n||"Cuarto"})])));
  }
  var ht=mkNum(rmL(rmHt(r)),function(n){
    var m=n;if(!(m>=1&&m<=12)){toast("El techo va de "+lenTextM(1)+" a "+lenTextM(12));return}
    var def=(S.par&&S.par.ht>0)?S.par.ht:2.6,g=tsGrupo(id);
    if(Math.abs(m-def)<.0005)delete r.ht;else r.ht=Math.round(m*1000)/1000;
    tsAcomoda(id,g);commit();render();later();
  },"Alto del techo en "+unName(),"len");
  /* forma del techo: plano (de siempre), a una agua o a dos aguas. Con techo inclinado el cuarto lleva dos altos: el de los bordes bajos y el del borde alto o la cumbrera */
  var tk=rmRoofOn(r)?r.tk:0;
  function setRoof(k){
    var g=tsGrupo(id);
    if(k){r.tk=k;if(!(r.hb>0))r.hb=Math.round((rmHt(r)+1)*1000)/1000;if(k===3||(k===2&&(r.td|0)>1))delete r.td}
    else{delete r.tk;delete r.td;delete r.hb}
    tsAcomoda(id,g);commit();render();roomDlg(id);
  }
  function setDir(n){var g=tsGrupo(id);if(n)r.td=n;else delete r.td;tsAcomoda(id,g);commit();render();roomDlg(id)}
  if(!r.ex){
    kids.push(h("div",{class:"sec",text:"Forma del techo"}));
    kids.push(h("div",{class:"acts l"},[
      mkBtn("Plano","mini"+(!tk?" on":""),function(){setRoof(0)},"Un solo alto en todo el cuarto (casa con terraza o losa)"),
      mkBtn("A una agua","mini"+(tk===1?" on":""),function(){setRoof(1)},"El techo sube de un borde del cuarto al borde de enfrente"),
      mkBtn("A dos aguas","mini"+(tk===2?" on":""),function(){setRoof(2)},"El techo sube desde dos bordes hasta la cumbrera, en el centro"),
      mkBtn("A cuatro aguas","mini"+(tk===3?" on":""),function(){setRoof(3)},"El techo sube desde los cuatro bordes hasta la cumbrera")
    ]));
    if(inf&&inf.ok)kids.push(h("div",{class:"acts l"},[mkBtn("Láminas de este techo","mini",function(){cerrar();techoOpen(id)},"Cuántas láminas, capote y costaneras lleva este techo")]));
  }
  kids.push(h("label",{class:"f"},[(tk===1?"Alto en el borde bajo (":(tk?"Alto en los bordes, los aleros (":"Alto del techo ("))+unAb()+")",ht]));
  if(tk){
    var hb=mkNum(rmL(rmHb(r)),function(n){
      if(!(n>=1&&n<=12)){toast("El techo va de "+lenTextM(1)+" a "+lenTextM(12));return}
      var g=tsGrupo(id);r.hb=Math.round(n*1000)/1000;tsAcomoda(id,g);commit();render();later();
    },(tk===1?"Alto en el borde alto en ":"Alto en la cumbrera, el centro, en ")+unName(),"len");
    kids.push(h("label",{class:"f"},[(tk===1?"Alto en el borde alto (":"Alto en el centro, la cumbrera (")+unAb()+")",hb]));
    if(tk!==3)kids.push(h("div",{class:"sec",text:tk===1?"¿Cuál es el borde bajo?":"¿Hacia dónde corre la cumbrera?"}));
    if(tk!==3)kids.push(h("div",{class:"acts l"},tk===1?[
      mkBtn("Arriba","mini"+((r.td|0)===0?" on":""),function(){setDir(0)},"El borde de arriba es el más bajo; el techo sube hacia abajo"),
      mkBtn("Derecha","mini"+((r.td|0)===1?" on":""),function(){setDir(1)},"El borde de la derecha es el más bajo; el techo sube hacia la izquierda"),
      mkBtn("Abajo","mini"+((r.td|0)===2?" on":""),function(){setDir(2)},"El borde de abajo es el más bajo; el techo sube hacia arriba"),
      mkBtn("Izquierda","mini"+((r.td|0)===3?" on":""),function(){setDir(3)},"El borde de la izquierda es el más bajo; el techo sube hacia la derecha")
    ]:[
      mkBtn("Horizontal ↔","mini"+((r.td|0)===0?" on":""),function(){setDir(0)},"La cumbrera corre de izquierda a derecha; el techo baja hacia arriba y hacia abajo"),
      mkBtn("Vertical ↕","mini"+((r.td|0)===1?" on":""),function(){setDir(1)},"La cumbrera corre de arriba a abajo; el techo baja hacia la izquierda y hacia la derecha")
    ]));
    kids.push(h("div",{style:"text-align:center;margin:2px 0 6px"},[rmRoofFig(r)]));
    kids.push(h("p",{class:"fine",text:"Se ve el cuarto desde arriba, como en la hoja: arriba, derecha, abajo e izquierda son los lados del dibujo. Azul es lo bajo y naranja lo alto; las flechas van hacia donde sube el techo. Las bajadas del recorrido, el volumen y la pintura usan el alto de cada punto del cuarto, medido de pared a pared."}));
  }
  tsSeccion(id,kids);          // hasta dónde sube cada pared y los ambientes de al lado (techoseg.js)
  lzSeccion(id,kids);          // cuántas luces, cuánta luz y el mapa (luz.js)
  kids.push(h("div",{class:"acts l"},[
    mkBtn("Interior","mini"+(!r.ex?" on":""),function(){delete r.ex;commit();render();roomDlg(id)},"Un cuarto con techo"),
    mkBtn("Exterior (patio, balcón)","mini"+(r.ex?" on":""),function(){r.ex=1;commit();render();roomDlg(id)},"Sin techo: no cuenta pintura de techo")
  ]));
  if(!inf||!inf.ok){
    kids.push(h("p",{class:"alt",text:"Este cuarto no está cerrado: alguna pared no toca a la otra. Júntalas (arrastra la punta de la pared hasta la otra) y vuelve a abrirlo."}));
  }else{
    var tot=[["Área",rmA(inf.area)+" "+rmAU()],["Perímetro",rmL(inf.perim)+" "+unAb()],["Volumen",rmV(inf.vol)+" "+rmVU()]];
    var cn=rmCounts()[id];
    var tb=h("table",{class:"rmt"});
    function row(a,b,c){tb.appendChild(h("tr",null,[h("td",{text:a}),h("td",{class:"n",text:b}),c==null?null:h("td",{class:"n",text:c})]))}
    tot.forEach(function(x){row(x[0],x[1])});
    if(cn&&(cn.t||cn.l||cn.s))row("Tomas · luces · interruptores",cn.t+" · "+cn.l+" · "+cn.s);
    kids.push(tb);
    /* las caras de pared */
    kids.push(h("div",{class:"sec",text:"Caras de pared ("+(inf.roof?"alto de "+rmL(rmHt(r))+" a "+rmL(rmHb(r)):"alto "+rmL(inf.ht))+" "+unAb()+")"}));
    var ft=h("table",{class:"rmt"});
    ft.appendChild(h("tr",null,[h("th",{text:"Cara"}),h("th",{class:"n",text:"Largo"}),h("th",{class:"n",text:"Área"}),h("th",{class:"n",text:"Aberturas"}),h("th",{class:"n",text:"Pintar"})]));
    inf.faces.forEach(function(fc,i){
      var side=rmSide(fc);
      ft.appendChild(h("tr",null,[h("td",{text:(i+1)+" · "+side}),h("td",{class:"n",text:rmL(fc.len)}),h("td",{class:"n",text:rmA(fc.gross)}),h("td",{class:"n",text:fc.open?"−"+rmA(fc.open):"—"}),h("td",{class:"n",text:rmA(fc.net)})]));
      fc.items.forEach(function(it){
        ft.appendChild(h("tr",{class:"sub"},[h("td",{text:"   "+(it.lab||"")+" "+(ROOM_KIND[it.k]||"")}),h("td",{class:"n",text:rmL(it.w)+" × "+rmL(it.h)}),h("td"),h("td",{class:"n",text:"−"+rmA(it.area)}),h("td")]));
      });
    });
    kids.push(ft);
    kids.push(h("p",{class:"fine",text:"Áreas en "+rmAU()+". Las caras se numeran desde la de arriba a la izquierda, en el sentido del reloj."}));
    /* pintura */
    kids.push(h("div",{class:"sec",text:"Pintura"}));
    var pt=h("table",{class:"rmt"});
    pt.appendChild(h("tr",null,[h("td",{text:"Paredes sin aberturas"}),h("td",{class:"n",text:rmA(inf.net)+" "+rmAU()})]));
    pt.appendChild(h("tr",null,[h("td",{text:r.ex?"Techo (exterior: no cuenta)":(inf.roof?"Techo inclinado":"Techo")}),h("td",{class:"n",text:rmA(inf.ceil)+" "+rmAU()})]));
    pt.appendChild(h("tr",null,[h("td",{text:"Total a pintar (una mano)"}),h("td",{class:"n",text:rmA(inf.paint)+" "+rmAU()})]));
    pt.appendChild(h("tr",null,[h("td",{text:"Con "+rmManos()+" manos, rinde "+rmA(rmRinde())+" "+rmAU()+" por galón"}),h("td",{class:"n",text:"≈ "+rmGalTxt(rmGal(inf.paint))+" gal"})]));
    kids.push(pt);
    kids.push(h("p",{class:"fine",text:"Las manos y lo que rinde un galón se cambian en «Cuartos y pintura» ("+(dockOn()?"Obra civil › Cuartos":"menú ⋯")+")."}));
  }
  kids.push(h("div",{class:"acts"},[
    mkBtn("Borrar cuarto","red",function(){roomDel(id);cerrar();toast("Cuarto borrado","Deshacer",undo)},"Quitar el nombre y los cálculos de este cuarto (las paredes se quedan)"),
    mkBtn("Listo","on",function(){var v=nm.value.trim().slice(0,30);if(v!==(r.n||"")){r.n=v;commit()}cerrar()})
  ]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
  if(fresh)setTimeout(function(){nm.focus();nm.select()},60);
}
/* de qué lado del cuarto está una cara: arriba, derecha, abajo o izquierda (o en diagonal) */
function rmSide(fc){
  var dx=fc.x2-fc.x1,dy=fc.y2-fc.y1;
  if(Math.abs(dy)<Math.abs(dx)*.3)return dx>0?"arriba":"abajo";
  if(Math.abs(dx)<Math.abs(dy)*.3)return dy>0?"derecha":"izquierda";
  return"diagonal";
}

/* ---------- la lista de todos los cuartos, con la pintura ---------- */
function roomsDlg(){
  var d=$("dlg");d.textContent="";
  function cerrar(){d.hidden=true;render()}
  var infos=rmInfos(),kids=[h("h3",{text:"Cuartos y pintura"})];
  if(!infos.length){
    kids.push(h("p",{text:"Aún no hay cuartos. Con la herramienta «Cuarto» tocas dentro de un espacio cerrado por paredes y le pones nombre; o pide que se detecten todos."}));
  }else{
    var tb=h("table",{class:"rmt"});
    tb.appendChild(h("tr",null,[h("th",{text:"Cuarto"}),h("th",{class:"n",text:"Área ("+rmAU()+")"}),h("th",{class:"n",text:"Pintar ("+rmAU()+")"})]));
    infos.forEach(function(inf){
      var tr=h("tr",{class:"clk"},[h("td",{text:(inf.r.n||"Cuarto")+(inf.r.ex?" (ext.)":"")+(inf.ok?"":" · sin cerrar")}),h("td",{class:"n",text:inf.ok&&!inf.dup?rmA(inf.area):"—"}),h("td",{class:"n",text:inf.ok&&!inf.dup?rmA(inf.paint):"—"})]);
      tr.addEventListener("click",function(){roomDlg(inf.r.id)});
      tb.appendChild(tr);
    });
    var t=rmTotals();
    tb.appendChild(h("tr",{class:"tot"},[h("td",{text:"Total ("+t.n+")"}),h("td",{class:"n",text:rmA(t.area)}),h("td",{class:"n",text:rmA(t.paint)})]));
    kids.push(tb);
    kids.push(h("p",{class:"fine",text:"Toca un cuarto para ver sus caras de pared, sus aberturas y su pintura."}));
    kids.push(h("div",{class:"sec",text:"Pintura de toda la obra"}));
    var mn=rmInput(String(rmManos()),function(n){rmSetManos(n);roomsDlg()},"Manos de pintura");
    var ry=rmInput(fmtDec(rmFeet()?rmRinde()*RM_FT2:rmRinde(),1,false),function(n){rmSetRinde(n);roomsDlg()},"Lo que rinde un galón, en "+rmAU());
    kids.push(h("label",{class:"f"},["Manos",mn]));
    kids.push(h("label",{class:"f"},["Rinde por galón ("+rmAU()+")",ry]));
    kids.push(h("div",{class:"ajex"},[
      h("b",{text:"Total: "}),
      h("span",{text:rmA(t.paint)+" "+rmAU()+" por mano → ≈ "+rmGalTxt(rmGal(t.paint))+" galones con "+rmManos()+" manos"})
    ]));
  }
  kids.push(h("div",{class:"acts l"},[
    mkBtn("Detectar los cuartos","",function(){
      var n=roomsAuto();
      toast(n?(n+(n===1?" cuarto nuevo":" cuartos nuevos")):"No hay más espacios cerrados sin nombre",n?"Deshacer":null,n?undo:null);
      render();roomsDlg();
    },"Crear un cuarto por cada espacio cerrado que todavía no tiene nombre")
  ]));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",cerrar)]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
}

/* ---------- para la lista de medidas (sus unidades son las de esa lista) ---------- */
function rmSection(flat){
  var infos=rmInfos();if(!infos.length)return null;
  var cn=rmCounts(),rows=[],t,sec;
  RM_UK=measUnit;
  try{
    t=rmTotals();
    infos.forEach(function(inf){
      var c=cn[inf.r.id]||{t:0,l:0,s:0},nm=(inf.r.n||"Cuarto")+(inf.r.ex?" (ext.)":"");
      if(!inf.ok||inf.dup){rows.push([nm+(inf.ok?"":" (sin cerrar)"),"—","—","—","—","—","—","—","—","—","—","—","—"]);return}
      rows.push([nm,rmA(inf.area),mf(inf.perim),mf(inf.hav!=null?inf.hav:inf.ht),rmV(inf.vol),rmA(inf.gross),rmA(inf.open),rmA(inf.net),rmA(inf.ceil),rmA(inf.paint),String(c.t),String(c.l),String(c.s)]);
    });
    rows.push(["Total ("+t.n+")",rmA(t.area),mf(t.perim),"",rmV(t.vol),rmA(t.gross),rmA(t.open),rmA(t.net),rmA(t.ceil),rmA(t.paint),"","",""]);
    sec={k:"rooms",title:"Cuartos ("+t.n+")",
      head:["Cuarto","Área "+rmAU(),"Perím. "+MU[measUnit].ab,"Alto "+MU[measUnit].ab,"Vol. "+rmVU(),"Paredes "+rmAU(),"Aberturas","Netas","Techo","Pintar","Tomas","Luces","Interr."],
      al:"lrrrrrrrrrrrr",rows:rows};
  }finally{RM_UK=""}
  return sec;
}
