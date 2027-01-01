/* ================= VISTAS DEL MUEBLE (dibujo en 2D, sin 3D) =================
   Con el lugar de cada pieza (despiece.js: dzBoxes) se dibuja el mueble como en una lámina de dibujo técnico:
   · la isométrica (a 30°) al centro, con cada pieza numerada y de su color;
   · alrededor, las vistas ortogonales (arriba, abajo, frente, atrás, izquierda y derecha), todas a la misma escala;
   · aparte, cada pieza dibujada con sus medidas, su canto y sus puntos de tornillería (dzTn);
   · el dibujo del plano (visto desde arriba) se puede generar a partir de las piezas (dzvFormas).
   Las mismas funciones dibujan en la pantalla y en el PDF (dzpdf.js): el texto va con tx().
     x = ancho (izquierda → derecha) · y = fondo (frente → atrás) · z = alto (piso → arriba). El frente del mueble está en y = 0; las puertas
     y los frentes de cajón quedan delante (y < 0). */
var DZV_VIEWS=[["ficha","Ficha"],["hoja","Armado y vistas"],["iso","Isométrica"],["pie","Piezas"],["top","Arriba"],["fre","Frente"],["der","Derecha"],["izq","Izquierda"],["atr","Atrás"],["bot","Abajo"],["tab","Tablero"]];
var DZV_NAME={top:"Arriba",bot:"Abajo",fre:"Frente",atr:"Atrás",izq:"Izquierda",der:"Derecha"};
var DZV_ST={v:"hoja",fr:"auto",dims:1,nums:1,sel:-1,key:"",cm:"mat",m:1},DZV_LIVE=[];
/* vuelve a dibujar los paneles de vistas que estén a la vista (lo usan la tornillería y la unión, que cambian los puntos de cada pieza) */
function dzvRedrawAll(){
  DZV_LIVE=DZV_LIVE.filter(function(o){return o.wrap&&document.body.contains(o.wrap)});
  DZV_LIVE.forEach(function(o){o.redraw()});
}
var DZV_PAL={mel:"#f3eee4",mdf:"#dccaa6",caja:"#ebdfc7",mad:"#d9b680",vid:"#bfe3f2",esp:"#d5e5ee",tab:"#ecdcc0"};
var DZV_PC=["#f6c9e6","#bfe0f7","#fde3ac","#cdeccc","#e6d0f4","#fbd2c2","#cad9f8","#ebe6a8","#c2eae2","#f7cbd5","#dcdcdc","#ffdba6"];
var DZV_FR={ghost:"Puertas: transparentes",on:"Puertas: puestas",off:"Puertas: quitadas"};
var DZV_K=.8660254,DZV_ESC=[1,2,5,10,20,25,50,75,100,125,200,250,300,400,500];   // las que se miden con el escalímetro (1:10 es el 1:100 entre diez)

/* ---------- colores ---------- */
function dzvHex(c){return typeof c==="string"&&/^#[0-9a-fA-F]{6}$/.test(c)}
/* f < 1 oscurece, f > 1 aclara (hacia el blanco) */
function dzvShade(hex,f){
  if(!dzvHex(hex))hex="#dccaa6";
  var n=parseInt(hex.slice(1),16),c=[(n>>16)&255,(n>>8)&255,n&255].map(function(v){return Math.max(0,Math.min(255,Math.round(f>=1?v+(255-v)*(f-1):v*f)))});
  return"#"+((1<<24)+(c[0]<<16)+(c[1]<<8)+c[2]).toString(16).slice(1);
}
function dzvDark(hex,f){return dzvHex(hex)?dzvShade(hex,f==null?.55:f):"#7a6a52"}
function dzvGlass(mt){return!!mt&&/vidrio|cristal|espejo/.test((String(mt.k||"")+" "+String(mt.n||"")).toLowerCase())}
function dzvFill(mt){
  if(mt&&dzvHex(mt.c))return mt.c;
  var k=(mt?String(mt.k||"")+" "+String(mt.n||""):"").toLowerCase();
  if(/vidrio|cristal/.test(k))return DZV_PAL.vid;
  if(/espejo/.test(k))return DZV_PAL.esp;
  if(/mdf|hdf|triplay|trasera|fondo|cara/.test(k))return DZV_PAL.mdf;
  if(/caja/.test(k))return DZV_PAL.caja;
  if(/mad|pino|cedro|roble|caoba|s[oó]lid/.test(k))return DZV_PAL.mad;
  if(/tab|tapa/.test(k))return DZV_PAL.tab;
  return DZV_PAL.mel;
}
/* el color de una pieza: el de su material o uno por pieza (para distinguirlas como en las láminas de dibujo) */
function dzvCol(row,ri,cm){return cm==="pie"?DZV_PC[ri%DZV_PC.length]:dzvFill(row.mt)}
function dzvPick(res,ri,cm){return dzvCol(res.rows[ri],ri,cm)}
function dzvCut(s,fs,mw,hand){
  s=String(s==null?"":s);
  var w=textW(s,fs,hand);
  if(w<=mw)return s;
  return s.slice(0,Math.max(3,Math.floor(s.length*mw/w)-1))+"…";
}

/* ---------- vistas planas: cada pieza es un rectángulo ---------- */
/* [u1,v1,u2,v2] en mm, con u hacia la derecha y v hacia abajo; el frente queda abajo en «Arriba», a la derecha en «Izquierda» y a la izquierda en «Derecha» */
function dzvRectOf(b,v,bb){
  switch(v){
    case"top":return[b.x1-bb.x1,bb.y2-b.y2,b.x2-bb.x1,bb.y2-b.y1];
    case"bot":return[b.x1-bb.x1,b.y1-bb.y1,b.x2-bb.x1,b.y2-bb.y1];
    case"fre":return[b.x1-bb.x1,bb.z2-b.z2,b.x2-bb.x1,bb.z2-b.z1];
    case"atr":return[bb.x2-b.x2,bb.z2-b.z2,bb.x2-b.x1,bb.z2-b.z1];
    case"izq":return[bb.y2-b.y2,bb.z2-b.z2,bb.y2-b.y1,bb.z2-b.z1];
    default:return[b.y1-bb.y1,bb.z2-b.z2,b.y2-bb.y1,bb.z2-b.z1];
  }
}
/* una pieza inclinada vista de frente o de atrás es un paralelogramo: sus cuatro esquinas [u,v] en mm, o null */
function dzvQuad(b,v,bb){
  if(!b.sx||(v!=="fre"&&v!=="atr"))return null;
  var f=v==="fre"?function(x){return x-bb.x1}:function(x){return bb.x2-x},lo=bb.z2-b.z1,hi=bb.z2-b.z2;
  return[[f(b.bx),lo],[f(b.bx+b.w),lo],[f(b.bx+b.w+b.sx),hi],[f(b.bx+b.sx),hi]];
}
function dzvSize(v,bb){
  var w=bb.x2-bb.x1,d=bb.y2-bb.y1,hh=bb.z2-bb.z1;
  return(v==="top"||v==="bot")?[w,d]:((v==="fre"||v==="atr")?[w,hh]:[d,hh]);
}
/* más grande = más cerca de quien mira (se dibuja después) */
function dzvDepth(b,v){
  switch(v){
    case"top":return b.z2;
    case"bot":return-b.z1;
    case"fre":return-b.y1;
    case"atr":return b.y2;
    case"izq":return-b.x1;
    default:return b.x2;
  }
}
/* cómo dibujar las puertas y frentes: transparentes si tapan piezas del mueble (puertas de un gabinete: se ve lo que hay detrás), puestas si no tapan nada
   (la hoja de una puerta de casa dentro de su marco) */
function dzvFrAuto(B){
  var bx=B.boxes,fr=bx.filter(function(b){return b.fr}),re=bx.filter(function(b){return!b.fr});
  if(!fr.length)return"on";
  return fr.some(function(f){
    var ar=(f.x2-f.x1)*(f.z2-f.z1);
    return ar>0&&re.some(function(b){
      var dx=Math.min(f.x2,b.x2)-Math.max(f.x1,b.x1),dz=Math.min(f.z2,b.z2)-Math.max(f.z1,b.z1);
      return b.y1>=f.y2-.6&&dx>0&&dz>0&&dx*dz>ar*.1;
    });
  })?"ghost":"on";
}
/* una vista plana. R = {x,y,w,h}; o: {k (escala fija), fr:"ghost"|"on"|"off", dims, nums, sel, cm, rb, fs, dm}. Devuelve {k,ox,oy,w,h,U,V,rects} o null */
function dzvDraw(g,B,res,v,R,o){
  o=o||{};
  var bb=B.bb;
  if(!bb||!B.boxes.length)return null;
  var sz=dzvSize(v,bb),U=Math.max(sz[0],1),V=Math.max(sz[1],1),dm=o.dims?(o.dm||30):0,k,ox,oy,aw,ah,order,rects=[],ghost=[],rb=o.rb||8.5,sel=o.sel==null?-1:o.sel,bal={},i,j;
  aw=Math.max(R.w-dm,10);ah=Math.max(R.h-dm,10);k=o.k||Math.min(aw/U,ah/V);
  ox=R.x+(aw-U*k)/2;oy=R.y+(ah-V*k)/2;
  order=B.boxes.map(function(b,ix){return{b:b,i:ix,d:dzvDepth(b,v)}});
  order.sort(function(p,q){return p.d-q.d||p.i-q.i});
  order.forEach(function(it){
    var b=it.b,rc=dzvRectOf(b,v,bb),x=ox+rc[0]*k,y=oy+rc[1]*k,w=Math.max((rc[2]-rc[0])*k,.8),hh=Math.max((rc[3]-rc[1])*k,.8),mt=res.rows[b.ri].mt,fl=dzvPick(res,b.ri,o.cm),a;
    if(b.fr&&o.fr==="off")return;
    if(b.fr&&o.fr==="ghost"){ghost.push({ri:b.ri,x:x,y:y,w:w,h:hh});return}
    var qd=dzvQuad(b,v,bb);
    if(qd)dzvPoly(g,qd.map(function(q){return[ox+q[0]*k,oy+q[1]*k]}),fl,dzvDark(fl),b.ri,null);
    else{
      a={x:f1(x),y:f1(y),width:f1(w),height:f1(hh),fill:fl,stroke:dzvDark(fl),"stroke-width":.9,"data-ri":b.ri};
      if(dzvGlass(mt))a["fill-opacity"]=.55;
      el(g,"rect",a);
    }
    rects.push({ri:b.ri,x:x,y:y,w:w,h:hh,sh:!!qd,dib:b.dib});
  });
  ghost.forEach(function(q){
    el(g,"rect",{x:f1(q.x),y:f1(q.y),width:f1(q.w),height:f1(q.h),fill:"none",stroke:"#8a6d3b","stroke-width":1.1,"stroke-dasharray":"5 3","data-ri":q.ri,"pointer-events":"stroke"});
  });
  /* la pieza elegida se marca encima de todo, aunque otra la tape */
  order.forEach(function(it){
    var b=it.b,rc,x,y;
    if(b.ri!==sel||(b.fr&&o.fr==="off"))return;
    var qd=dzvQuad(b,v,bb);
    if(qd){el(g,"polygon",{points:dzvPts(qd.map(function(q){return[ox+q[0]*k,oy+q[1]*k]})),fill:SELC,"fill-opacity":.28,stroke:SELC,"stroke-width":2.2,"pointer-events":"none"});return}
    rc=dzvRectOf(b,v,bb);x=ox+rc[0]*k;y=oy+rc[1]*k;
    el(g,"rect",{x:f1(x),y:f1(y),width:f1(Math.max((rc[2]-rc[0])*k,1.2)),height:f1(Math.max((rc[3]-rc[1])*k,1.2)),fill:SELC,"fill-opacity":.28,stroke:SELC,"stroke-width":2.2,"pointer-events":"none"});
  });
  /* el número de cada pieza donde se ve (sin que la tape otra más cercana) */
  if(o.nums){
    for(i=0;i<rects.length;i++){
      var q=rects[i],cx=q.x+q.w/2,cy=q.y+q.h/2,cov=false;
      if(q.dib||bal[q.ri]!=null||q.w<rb*1.4||q.h<rb*1.4)continue;
      for(j=i+1;j<rects.length;j++){
        var p=rects[j];
        if(p.sh)continue;
        if(cx>=p.x&&cx<=p.x+p.w&&cy>=p.y&&cy<=p.y+p.h){cov=true;break}
      }
      if(!cov)bal[q.ri]={x:cx,y:cy};
    }
    ghost.forEach(function(q){if(bal[q.ri]==null&&q.w>rb*2&&q.h>rb*2)bal[q.ri]={x:q.x+rb+3,y:q.y+rb+3}});
    Object.keys(bal).forEach(function(ri){dzvBalloon(g,bal[ri].x,bal[ri].y,rb,+ri+1,+ri===sel)});
  }
  if(o.dims)dzvDims(g,ox,oy,U*k,V*k,U,V,o);
  return{k:k,ox:ox,oy:oy,w:U*k,h:V*k,U:U,V:V,rects:rects};
}
/* el número de una pieza en un circulito */
function dzvBalloon(g,x,y,r,n,on){
  el(g,"circle",{cx:f1(x),cy:f1(y),r:r,fill:on?SELC:"#fff","fill-opacity":on?1:.93,stroke:on?"#b45309":INK,"stroke-width":1,"pointer-events":"none"});
  tx(g,x,y+r*.38,String(n),{size:r*1.15,anchor:"middle",fill:on?"#fff":INK,jit:0});
}
/* las medidas de todo el mueble: ancho abajo y alto a la derecha */
function dzvDims(g,ox,oy,w,hh,U,V,o){
  var yb=oy+hh+13,xr=ox+w+13,c="#55607f",fs=o.fs||11.5;
  dzpLn(g,ox,yb,ox+w,yb,c,.9);dzpLn(g,ox,yb-4,ox,yb+4,c,.9);dzpLn(g,ox+w,yb-4,ox+w,yb+4,c,.9);
  tx(g,ox+w/2,yb+fs+1,dzFmt(U),{size:fs,anchor:"middle",fill:c,jit:0});
  dzpLn(g,xr,oy,xr,oy+hh,c,.9);dzpLn(g,xr-4,oy,xr+4,oy,c,.9);dzpLn(g,xr-4,oy+hh,xr+4,oy+hh,c,.9);
  tx(g,xr+fs*.4,oy+hh/2,dzFmt(V),{size:fs,anchor:"middle",fill:c,rot:-90,jit:0});
}

/* ---------- isométrica ----------
   m = 1: vista desde la derecha (se ven el frente, el costado derecho y arriba); m = -1: desde la izquierda. */
function dzvIsoFn(bb,m){
  var cx=bb.x1+bb.x2;
  return function(x,y,z){var xx=m<0?cx-x:x;return[DZV_K*(xx+y),.5*(xx-y)-z]};
}
/* en qué orden se dibujan (primero lo más lejano): cada par se compara en las tres direcciones y, si no hay duda, se ordena por el centro */
function dzvIsoOrder(bx,m){
  var n=bx.length,E=.6,adj=[],ind=[],done=[],key=[],out=[],i,j,best;
  for(i=0;i<n;i++){
    adj.push([]);ind.push(0);done.push(false);
    key.push((m>0?-(bx[i].x1+bx[i].x2):(bx[i].x1+bx[i].x2))/2+(bx[i].y1+bx[i].y2)/2-(bx[i].z1+bx[i].z2)/2);
  }
  for(i=0;i<n;i++)for(j=i+1;j<n;j++){
    var a=bx[i],b=bx[j],bh=0,fr=0;
    if(m>0){if(a.x2<=b.x1+E)bh++;else if(b.x2<=a.x1+E)fr++}
    else{if(a.x1>=b.x2-E)bh++;else if(b.x1>=a.x2-E)fr++}
    if(a.y1>=b.y2-E)bh++;else if(b.y1>=a.y2-E)fr++;
    if(a.z2<=b.z1+E)bh++;else if(b.z2<=a.z1+E)fr++;
    if(bh&&!fr){adj[i].push(j);ind[j]++}else if(fr&&!bh){adj[j].push(i);ind[i]++}
  }
  while(out.length<n){
    best=-1;
    for(i=0;i<n;i++)if(!done[i]&&ind[i]===0&&(best<0||key[i]>key[best]))best=i;
    if(best<0)for(i=0;i<n;i++)if(!done[i]&&(best<0||key[i]>key[best]))best=i;
    done[best]=true;out.push(best);
    adj[best].forEach(function(q){ind[q]--});
  }
  return out;
}
function dzvInPoly(p,pl){
  var c=false,i,j,n=pl.length;
  for(i=0,j=n-1;i<n;j=i++){
    if(((pl[i][1]>p[1])!==(pl[j][1]>p[1]))&&(p[0]<(pl[j][0]-pl[i][0])*(p[1]-pl[i][1])/(pl[j][1]-pl[i][1])+pl[i][0]))c=!c;
  }
  return c;
}
function dzvArea(pl){var s=0,i,n=pl.length;for(i=0;i<n;i++){var a=pl[i],b=pl[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s)/2}
function dzvCen(pl){var x=0,y=0;pl.forEach(function(p){x+=p[0];y+=p[1]});return[x/pl.length,y/pl.length]}
function dzvPts(pl){return pl.map(function(q){return f1(q[0])+","+f1(q[1])}).join(" ")}
function dzvPoly(g,pl,fill,stroke,ri,op){
  var a={points:dzvPts(pl),fill:fill,stroke:stroke,"stroke-width":.9,"stroke-linejoin":"round","data-ri":ri};
  if(op!=null)a["fill-opacity"]=op;
  return el(g,"polygon",a);
}
/* R = {x,y,w,h}; o: {fr, m, dims, nums, sel, cm, rb, fs, dm}. Devuelve {k} o null */
function dzvIso(g,B,res,R,o){
  o=o||{};
  var bb=B.bb,bx=B.boxes,m=o.m<0?-1:1,mode=o.fr||"ghost",cm=o.cm,dm=o.dims?(o.dm||40):0,rb=o.rb||8.5,sel=o.sel==null?-1:o.sel,P,mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9,k,sx0,sy0,aw,ah,ord,F={},ghosts=[],pos={};
  if(!bb||!bx.length)return null;
  P=dzvIsoFn(bb,m);
  bx.forEach(function(b){
    [b.x1,b.x2].forEach(function(x){[b.y1,b.y2].forEach(function(y){[b.z1,b.z2].forEach(function(z){
      var p=P(x,y,z);mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1]);
    })})});
  });
  aw=Math.max(R.w-2*dm,20);ah=Math.max(R.h-dm,20);
  k=o.k||Math.min(aw/Math.max(mxx-mnx,1),ah/Math.max(mxy-mny,1));
  sx0=R.x+(R.w-(mxx-mnx)*k)/2-mnx*k;sy0=R.y+(ah-(mxy-mny)*k)/2-mny*k;
  function S(p){return[sx0+p[0]*k,sy0+p[1]*k]}
  ord=dzvIsoOrder(bx,m);
  ord.forEach(function(ix){
    var b=bx[ix],mt=res.rows[b.ri].mt,fl=dzvPick(res,b.ri,cm),
        /* a0..a1 abajo y c0..c1 arriba: iguales salvo en las piezas inclinadas */
        a0=b.sx?b.bx:b.x1,a1=b.sx?b.bx+b.w:b.x2,c0=b.sx?a0+b.sx:a0,c1=b.sx?a1+b.sx:a1,
        sb=m>0?a1:a0,st0=m>0?c1:c0,
        top=[P(c0,b.y1,b.z2),P(c1,b.y1,b.z2),P(c1,b.y2,b.z2),P(c0,b.y2,b.z2)].map(S),
        fro=[P(a0,b.y1,b.z1),P(a1,b.y1,b.z1),P(c1,b.y1,b.z2),P(c0,b.y1,b.z2)].map(S),
        sid=[P(sb,b.y1,b.z1),P(sb,b.y2,b.z1),P(st0,b.y2,b.z2),P(st0,b.y1,b.z2)].map(S),op=dzvGlass(mt)?.55:null,st;
    if(b.fr&&mode==="off")return;
    F[ix]={top:top,fro:fro,sid:sid};
    if(b.fr&&mode==="ghost"){ghosts.push({ix:ix,pl:fro});return}
    st=dzvDark(fl);
    dzvPoly(g,sid,dzvShade(fl,.8),st,b.ri,op);
    dzvPoly(g,fro,fl,st,b.ri,op);
    dzvPoly(g,top,dzvShade(fl,1.4),st,b.ri,op);
  });
  ghosts.forEach(function(q){
    el(g,"polygon",{points:dzvPts(q.pl),fill:"none",stroke:"#8a6d3b","stroke-width":1.1,"stroke-dasharray":"5 3","data-ri":bx[q.ix].ri,"pointer-events":"stroke"});
  });
  if(sel>=0)ord.forEach(function(ix){
    var f=F[ix];
    if(!f||bx[ix].ri!==sel)return;
    [f.sid,f.fro,f.top].forEach(function(pl){el(g,"polygon",{points:dzvPts(pl),fill:SELC,"fill-opacity":.3,stroke:SELC,"stroke-width":2,"pointer-events":"none"})});
  });
  /* el número de cada pieza, en la cara más grande que se vea sin que otra la tape */
  if(o.nums){
    var byRow={};
    ord.forEach(function(ix,oi){if(F[ix]&&!bx[ix].dib)(byRow[bx[ix].ri]=byRow[bx[ix].ri]||[]).push(oi)});
    Object.keys(byRow).forEach(function(ri){
      var done=false;
      byRow[ri].forEach(function(oi){
        if(done)return;
        var ix=ord[oi],f=F[ix],b=bx[ix],gh=b.fr&&mode==="ghost",faces=gh?[f.fro]:[f.fro,f.top,f.sid];
        faces.map(function(pl){return{pl:pl,a:dzvArea(pl)}}).sort(function(p,q){return q.a-p.a}).forEach(function(c){
          if(done||c.a<rb*rb*3.2)return;
          var pt=dzvCen(c.pl),cov=false,q;
          for(q=oi+1;q<ord.length&&!cov;q++){
            var f2=F[ord[q]],b2=bx[ord[q]];
            if(!f2||(b2.fr&&mode==="ghost"))continue;
            if(dzvInPoly(pt,f2.top)||dzvInPoly(pt,f2.fro)||dzvInPoly(pt,f2.sid))cov=true;
          }
          if(!cov){pos[ri]=pt;done=true}
        });
      });
    });
    Object.keys(pos).forEach(function(ri){dzvBalloon(g,pos[ri][0],pos[ri][1],rb,+ri+1,+ri===sel)});
  }
  /* las tres medidas del mueble sobre sus aristas */
  if(o.dims){
    var xl=m>0?bb.x1:bb.x2,xr=m>0?bb.x2:bb.x1,fs=o.fs||11.5,c="#55607f",pA=S(P(xl,bb.y1,bb.z1)),pB=S(P(xr,bb.y1,bb.z1)),pC=S(P(xr,bb.y2,bb.z1)),pD=S(P(xl,bb.y1,bb.z2));
    var dl=function(p1,p2,nx,ny,off,txt,ang,to){
      var a=[p1[0]+nx*off,p1[1]+ny*off],b=[p2[0]+nx*off,p2[1]+ny*off];
      dzpLn(g,p1[0]+nx*4,p1[1]+ny*4,a[0]+nx*4,a[1]+ny*4,c,.7);dzpLn(g,p2[0]+nx*4,p2[1]+ny*4,b[0]+nx*4,b[1]+ny*4,c,.7);
      dzpLn(g,a[0],a[1],b[0],b[1],c,.9);
      tx(g,(a[0]+b[0])/2+nx*to,(a[1]+b[1])/2+ny*to,txt,{size:fs,anchor:"middle",fill:c,rot:ang,jit:0});
    };
    dl(pA,pD,-1,0,o.cot&&o.cot.length?46:20,dzFmt(bb.z2-bb.z1),-90,fs*.4);
    (o.cot||[]).forEach(function(q){
      var qx=m<0?bb.x2:bb.x1,a=S(P(qx,bb.y1,q.p[2])),z=S(P(qx,bb.y1,q.r));
      dl(a,z,-1,0,18,dzFmt(q.r-q.p[2]),-90,fs*.4);
    });
    dl(pA,pB,-.5,.866,20,dzFmt(bb.x2-bb.x1),30,fs*.9);
    dl(pB,pC,.5,.866,20,dzFmt(bb.y2-bb.y1),-30,fs*.9);
  }
  return{k:k,at:function(x,y,z){return S(P(x,y,z))}};
}

/* ---------- una pieza sola, con su número, medidas, canto y puntos de tornillería ----------
   R = celda {x,y,w,h}; o: {rot: el largo hacia arriba y abajo, sel, nums, pts, cm}. Devuelve {ri,x,y,w,h} del dibujo. */
function dzvCell(g,row,ri,R,o){
  o=o||{};
  var pw=o.rot?row.a:row.l,ph=o.rot?row.l:row.a,fs=clamp(Math.min(R.h*.1,R.w*.1),8.5,12.5),lh=R.h>=84?fs*3.1:(R.h>=56?fs*2.1:0),
      aw=R.w-8-fs*1.5,ah=R.h-lh-fs*1.6-4,k,w,hh,x,y,fl=dzvCol(row,ri,o.cm),top,bot,lef,rig,cc,cw,ins=2.5,s,t1,mtn;
  if(aw<12||ah<12)return null;
  k=Math.min(aw/pw,ah/ph);w=Math.max(pw*k,3);hh=Math.max(ph*k,3);
  x=R.x+(R.w-fs*1.4-w)/2;y=R.y+fs*1.4+(ah-hh)/2;
  el(g,"rect",{x:f1(x),y:f1(y),width:f1(w),height:f1(hh),fill:fl,"fill-opacity":dzvGlass(row.mt)?.55:1,stroke:dzvDark(fl),"stroke-width":1,"data-ri":ri});
  /* canto: L1 y L2 son los lados del largo; A1 y A2 los del ancho (con el largo hacia arriba y abajo, los del largo van a los lados) */
  if(!o.rot){top=row.cl>=1;bot=row.cl>=2;lef=row.ca>=1;rig=row.ca>=2}else{lef=row.cl>=1;rig=row.cl>=2;top=row.ca>=1;bot=row.ca>=2}
  cc=row.ct==="g"?"#c2410c":"#e8891c";cw=row.ct==="g"?2.8:1.7;
  if(top)dzpLn(g,x+ins,y+ins,x+w-ins,y+ins,cc,cw);
  if(bot)dzpLn(g,x+ins,y+hh-ins,x+w-ins,y+hh-ins,cc,cw);
  if(lef)dzpLn(g,x+ins,y+ins,x+ins,y+hh-ins,cc,cw);
  if(rig)dzpLn(g,x+w-ins,y+ins,x+w-ins,y+hh-ins,cc,cw);
  /* puntos de tornillería: hueco = por la cara, lleno = por el canto */
  (o.pts||[]).forEach(function(q){
    var fx=o.rot?q.v/row.a:q.u/row.l,fy=o.rot?q.u/row.l:q.v/row.a,px=x+clamp(fx,0,1)*w,py=y+clamp(fy,0,1)*hh,cm=q.k==="mini"?"#0f766e":(q.k==="tar"?"#b45309":null),rc;
    if(q.s===2){
      /* tambor del minifix: Ø15 a escala (con un mínimo para que se vea) */
      rc=clamp(7.5*k,3.2,8);px=clamp(px,x+rc,x+w-rc);py=clamp(py,y+rc,y+hh-rc);
      el(g,"circle",{cx:f1(px),cy:f1(py),r:f1(rc),fill:"#ccfbf1",stroke:cm,"stroke-width":1.1,"pointer-events":"none"});
      dzpLn(g,px-rc*.55,py,px+rc*.55,py,cm,1);
    }else if(q.s){
      px=clamp(px,x+3,x+w-3);py=clamp(py,y+3,y+hh-3);
      if(q.k==="tar")el(g,"rect",{x:f1(px-2),y:f1(py-2),width:4,height:4,fill:cm,"pointer-events":"none"});
      else el(g,"circle",{cx:f1(px),cy:f1(py),r:2,fill:cm||"#7c3f0a","pointer-events":"none"});
    }else if(q.k==="tar"){
      el(g,"rect",{x:f1(px-2.6),y:f1(py-2.6),width:5.2,height:5.2,fill:"#fff",stroke:cm,"stroke-width":1.1,"pointer-events":"none"});
    }else{
      el(g,"circle",{cx:f1(px),cy:f1(py),r:2.7,fill:"#fff",stroke:cm||"#1b2a63","stroke-width":1.1,"pointer-events":"none"});
      el(g,"circle",{cx:f1(px),cy:f1(py),r:.8,fill:cm||"#1b2a63","pointer-events":"none"});
    }
  });
  /* medidas sobre sus lados */
  tx(g,x+w/2,y-3,dzFmt(pw),{size:fs-1,anchor:"middle",fill:"#55607f",jit:0});
  tx(g,x+w+fs*.95,y+hh/2,dzFmt(ph),{size:fs-1,anchor:"middle",fill:"#55607f",rot:-90,jit:0});
  if(o.nums!==0)dzvBalloon(g,x,y,Math.min(8,fs*.75),ri+1,o.sel===ri);
  if(o.sel===ri)el(g,"rect",{x:f1(x-2),y:f1(y-2),width:f1(w+4),height:f1(hh+4),fill:"none",stroke:SELC,"stroke-width":2,"pointer-events":"none"});
  if(lh){
    var mw=R.w-4,cxm=R.x+(R.w-fs*1.4)/2;
    s=dzvCut(row.n+(row.q>1?" ×"+row.q:""),fs,mw,false);t1=y+hh+fs*1.15;
    tx(g,cxm,t1,s,{size:fs,anchor:"middle",fill:"#1b2a63",jit:0});
    if(lh>fs*2.2){
      s=dzFmt(row.l)+" × "+dzFmt(row.a)+(row.e?" × "+dzFmt(row.e):"");
      tx(g,cxm,t1+fs*1.1,dzvCut(s,fs-1,mw,false),{size:fs-1,anchor:"middle",fill:"#55607f",jit:0});
      mtn=row.mt&&row.mt.n?row.mt.n:"";
      if(mtn&&R.h>=96)tx(g,cxm,t1+fs*2.1,dzvCut(mtn,fs-2,mw,false),{size:fs-2,anchor:"middle",fill:"#8a6d3b",jit:0});
    }
  }
  return{ri:ri,x:x,y:y,w:w,h:hh};
}
/* las piezas (o las filas de o.rows) en una cuadrícula, cada una dibujada con sus medidas */
function dzvPiezas(g,B,res,R,o){
  o=o||{};
  var rows=o.rows||dzvRows(res),n=rows.length,c,best=1,bs=-1,nr,cwid,chei,mn,tn=dzTn(res),hit=[],cols=o.cols;
  if(!n)return hit;
  if(!cols)for(c=1;c<=Math.min(n,6);c++){
    nr=Math.ceil(n/c);cwid=R.w/c;chei=R.h/nr;mn=1e9;
    rows.forEach(function(ri){
      var r=res.rows[ri],lab=chei>=84?31:(chei>=56?21:0),s=Math.min((cwid-22)/Math.max(r.l,r.a),(chei-lab-18)/Math.min(r.l,r.a)),s2=Math.min((cwid-22)/Math.min(r.l,r.a),(chei-lab-18)/Math.max(r.l,r.a));
      mn=Math.min(mn,Math.max(s,s2));
    });
    if(mn>bs){bs=mn;best=c}
  }
  c=cols||best;nr=Math.ceil(n/c);cwid=R.w/c;chei=R.h/nr;
  rows.forEach(function(ri,ix){
    var r=res.rows[ri],cl=ix%c,rw=Math.floor(ix/c),cell={x:R.x+cl*cwid,y:R.y+rw*chei,w:cwid,h:chei},
        cw=cwid-22,ch=chei-(chei>=84?31:(chei>=56?21:0))-18,a1=Math.min(cw/r.l,ch/r.a),a2=Math.min(cw/r.a,ch/r.l),r2;
    /* la pieza se dibuja como más grande quede: acostada o de pie */
    r2=dzvCell(g,r,ri,cell,{rot:a2>a1*1.05,sel:o.sel==null?-1:o.sel,nums:o.nums===0?0:1,pts:dzTornOn()?tn.pts[ri]:null,cm:o.cm});
    if(r2)hit.push(r2);
  });
  return hit;
}

/* ---------- la leyenda de piezas y las notas de tornillería ---------- */
function dzvLegend(g,res,R,o){
  var fs=10.5,lh=14.5,ids=dzvRows(res),n=ids.length,max=Math.max(1,Math.floor((R.h-22)/lh)),show=n>max?max-1:n,i,j;
  tx(g,R.x+2,R.y+13,"Piezas",{size:13.5,cls:"hand",fill:RED,jit:0});
  for(j=0;j<show;j++){
    i=ids[j];
    var r=res.rows[i],y=R.y+22+j*lh+lh*.75,fl=dzvCol(r,i,o.cm),mw=R.w-18;
    el(g,"rect",{x:f1(R.x+2),y:f1(y-9),width:9,height:9,fill:fl,stroke:dzvDark(fl),"stroke-width":.7});
    tx(g,R.x+16,y,dzvCut((i+1)+"  "+r.n+(r.q>1?" ×"+r.q:""),fs,mw,false),{size:fs,fill:INK,jit:0});
  }
  if(n>show)tx(g,R.x+2,R.y+22+show*lh+lh*.75,"… y "+(n-show)+" más (hoja de piezas)",{size:fs,fill:"#55607f",jit:0});
}
function dzvNotas(g,res,R){
  var L=[],t=dzTornOn()?dzTn(res).tot:{},fs=10.5,lh=14.5,mw=R.w-6,i,max=Math.max(1,Math.floor((R.h-22)/lh));
  DZ_TORNK.forEach(function(k){if(t[k]>0)L.push("• "+t[k]+" · "+DZ_TORN[k])});
  if((t.mini||0)>0)L.push("  tambor a 34 mm del canto; puntas a 50 mm del extremo");
  res.hw.forEach(function(x){L.push("• "+x.q+" "+x.u+" · "+x.n)});
  tx(g,R.x+2,R.y+13,"Tornillería y herrajes",{size:13.5,cls:"hand",fill:RED,jit:0});
  if(!L.length){tx(g,R.x+2,R.y+36,"Sin herrajes en este mueble.",{size:fs,fill:"#55607f",jit:0});return}
  for(i=0;i<L.length&&i<max;i++){
    var s=L[i];
    if(i===max-1&&L.length>max)s="… y "+(L.length-max+1)+" más (en la lista)";
    tx(g,R.x+2,R.y+22+i*lh+lh*.75,dzvCut(s,fs,mw,false),{size:fs,fill:INK,jit:0});
  }
}

/* ---------- la hoja: isométrica al centro y las vistas alrededor, todas a la misma escala ----------
        leyenda   arriba     atrás
        izquierda isométrica derecha
        frente    abajo      tornillería
   La escala es de las que se usan en papel (1:10, 1:15, 1:20…) y se calcula para que las seis vistas quepan; con la hoja impresa en carta al 100 % (1 px = 1/100 de pulgada). */
function dzvLay(bb,R,dims){
  var W=bb.x2-bb.x1,D=bb.y2-bb.y1,H=bb.z2-bb.z1,gp=10,L=20,dm=dims?28:8,mw=Math.max(W,D),lo=.01,hi=4,k,i,N=null,r1,c1;
  function fits(q){
    var a=L+Math.max(D,H)*q+dm,b=Math.max(L+H*q+dm,200),c=Math.max(190,mw*q+dm),d=Math.max(W*q+dm,330);
    return 2*a+b+2*gp<=R.h&&2*c+d+2*gp<=R.w;
  }
  for(i=0;i<40;i++){k=(lo+hi)/2;if(fits(k))lo=k;else hi=k}
  k=lo;
  for(i=0;i<DZV_ESC.length;i++)if(3.937/DZV_ESC[i]<=k){N=DZV_ESC[i];break}
  if(N)k=3.937/N;
  r1=L+Math.max(D,H)*k+dm;c1=Math.max(190,mw*k+dm);
  var r2=Math.max(R.h-2*r1-2*gp,60),c2=Math.max(R.w-2*c1-2*gp,60);
  return{k:k,N:N,gp:gp,L:L,dm:dm,X:[R.x,R.x+c1+gp,R.x+c1+c2+2*gp],Y:[R.y,R.y+r1+gp,R.y+r1+r2+2*gp],CW:[c1,c2,c1],RH:[r1,r2,r1]};
}
function dzvHoja(g,B,res,R,o){
  o=o||{};
  var bb=B.bb,Ly=dzvLay(bb,R,o.dims),k=Ly.k,L=Ly.L,plan=[["leg","top","atr"],["izq","iso","der"],["fre","bot","not"]],out={esc:Ly.N,k:k};
  if(!bb)return out;
  plan.forEach(function(row,r){row.forEach(function(v,c){
    var C={x:Ly.X[c],y:Ly.Y[r],w:Ly.CW[c],h:Ly.RH[r]};
    if(v==="leg")dzvLegend(g,res,C,o);
    else if(v==="not")dzvNotas(g,res,C);
    else if(v==="iso"){
      tx(g,C.x+4,C.y+14,"Isométrica",{size:14,cls:"hand",fill:RED,jit:0});
      out.iso=dzvIso(g,B,res,{x:C.x,y:C.y+L,w:C.w,h:C.h-L},{fr:o.fr,m:o.m,dims:o.dims,nums:o.nums,sel:o.sel,cm:o.cm,rb:o.rb||9,fs:o.fs||11.5});
    }else{
      tx(g,C.x+4,C.y+14,DZV_NAME[v],{size:13.5,cls:"hand",fill:RED,jit:0});
      out[v]=dzvDraw(g,B,res,v,{x:C.x,y:C.y+L,w:C.w,h:C.h-L},{k:k,fr:o.fr,dims:o.dims,nums:o.nums,sel:o.sel,cm:o.cm,rb:o.rb?o.rb-1:7.5,fs:10.5,dm:Ly.dm});
    }
  })});
  return out;
}

/* ---------- la ficha: una lámina de catálogo, de pie (850 × 1100) ----------
   La isométrica grande con sus rótulos, la tabla de características, la vista de frente, la lateral y los detalles de las uniones. */
function dzvRows(res){return res.rows.map(function(_,i){return i}).filter(function(i){return!res.rows[i].dib})}
/* el pedazo del mueble alrededor de un punto (para un detalle): las cajas recortadas a un cubo de lado 2r */
function dzvClip(B,p,r){
  var out={boxes:[],bb:null};
  B.boxes.forEach(function(b){
    var z1=Math.max(b.z1,p[2]-r),z2=Math.min(b.z2,p[2]+r),y1=Math.max(b.y1,p[1]-r),y2=Math.min(b.y2,p[1]+r),c={},k,x1,x2,a,e,H;
    if(b.dib||z2-z1<1||y2-y1<1)return;
    for(k in b)c[k]=b[k];
    c.y1=y1;c.y2=y2;c.z1=z1;c.z2=z2;
    if(b.sx){
      H=b.z2-b.z1;a=b.bx+b.sx*(z1-b.z1)/H;e=b.bx+b.sx*(z2-b.z1)/H;
      x1=Math.min(a,e);x2=Math.max(a,e)+b.w;
      if(x2<=p[0]-r||x1>=p[0]+r)return;
      c.bx=a;c.sx=e-a;c.x1=x1;c.x2=x2;
    }else{
      x1=Math.max(b.x1,p[0]-r);x2=Math.min(b.x2,p[0]+r);
      if(x2-x1<1)return;
      c.x1=x1;c.x2=x2;
    }
    out.boxes.push(c);
    if(!out.bb)out.bb={x1:x1,x2:x2,y1:y1,y2:y2,z1:z1,z2:z2};
    else{
      var q=out.bb;q.x1=Math.min(q.x1,x1);q.x2=Math.max(q.x2,x2);q.y1=Math.min(q.y1,y1);q.y2=Math.max(q.y2,y2);q.z1=Math.min(q.z1,z1);q.z2=Math.max(q.z2,z2);
    }
  });
  return out;
}
/* los rótulos con su raya hasta la pieza, a los lados del dibujo, sin encimarse */
function dzvRotulos(g,rot,at,R,w){
  var cx=R.x+R.w/2,L=[],D=[];
  rot.forEach(function(t){var q=at(t.p[0],t.p[1],t.p[2]);(q[0]<cx?L:D).push({t:t.t,p:q})});
  [L,D].forEach(function(side,der){
    var y=R.y,lim=R.y+R.h,i;
    side.sort(function(a,b){return a.p[1]-b.p[1]});
    side.forEach(function(it){it.ls=wrapW(it.t,15.5,w);it.h=it.ls.length*17+4;it.y=Math.max(y,it.p[1]-it.h/2);y=it.y+it.h+10});
    for(i=side.length-1;i>=0;i--){if(side[i].y+side[i].h>lim)side[i].y=lim-side[i].h;lim=side[i].y-10}
    side.forEach(function(it){
      var x=der?R.x+R.w-w:R.x,mw=0,ax,ay=it.y+it.h/2;
      it.ls.forEach(function(s){mw=Math.max(mw,textW(s,15.5,false))});
      ax=der?x-6:x+mw+6;
      it.ls.forEach(function(s,j){tx(g,x,it.y+14+j*17,s,{size:15.5,fill:INK,jit:0,halo:3})});
      dzpLn(g,ax,ay,it.p[0],it.p[1],RED,1.2);
      el(g,"circle",{cx:f1(it.p[0]),cy:f1(it.p[1]),r:3,fill:RED});
    });
  });
}
/* la tabla de características; devuelve dónde termina */
function dzvTablaFicha(g,rows,x,y,w){
  var yy=y+26;
  el(g,"rect",{x:x,y:y,width:w,height:26,fill:"#e8edff",stroke:INK,"stroke-width":1.2});
  tx(g,x+8,y+19,"Características técnicas",{size:19,cls:"hand",jit:0});
  rows.forEach(function(r){
    var k=r[0]+": ",kw=textW(k,13.5,false),ls,h0;
    ls=textW(r[1],13.5,false)<=w-14-kw?null:wrapW(r[1],13.5,w-22);
    h0=ls?18+ls.length*16:21;
    el(g,"rect",{x:x,y:yy,width:w,height:h0,fill:"none",stroke:"#9aa3b8","stroke-width":.9});
    tx(g,x+7,yy+15,k,{size:13.5,fill:"#55607f",jit:0});
    if(ls)ls.forEach(function(s,j){tx(g,x+14,yy+31+j*16,s,{size:13.5,jit:0})});
    else tx(g,x+7+kw,yy+15,r[1],{size:13.5,jit:0});
    yy+=h0;
  });
  return yy;
}
/* una vista plana con su nombre debajo y, de frente, las cotas propias (la altura libre) */
function dzvVistaFicha(g,B,res,v,R,name){
  var d=dzvDraw(g,B,res,v,{x:R.x,y:R.y,w:R.w,h:R.h-22},{fr:"on",dims:true,nums:false,cm:"mat",fs:12.5,dm:34,sel:-1});
  if(!d)return;
  if(v==="fre")(res.cot||[]).forEach(function(q){
    var x=d.ox+(q.p[0]-B.bb.x1)*d.k,a=d.oy+(B.bb.z2-q.r)*d.k,b=d.oy+(B.bb.z2-q.p[2])*d.k,c="#2b6f9e";
    dzpLn(g,x,a,x,b,c,1.1);dzpLn(g,x-5,a,x+5,a,c,1.1);dzpLn(g,x-5,b,x+5,b,c,1.1);
    tx(g,x-4,(a+b)/2,dzFmt(q.r-q.p[2]),{size:12.5,anchor:"middle",fill:c,rot:-90,jit:0,halo:3});
  });
  tx(g,R.x+R.w/2,R.y+R.h-4,name,{size:17,cls:"hand",anchor:"middle",jit:0});
}
/* o: {name, n}. Dibuja la ficha en 850 × 1100 */
function dzvFicha(g,B,res,o){
  var an=res.env.an,fo=res.env.fo,al=res.env.al,rows,iso,end,y,det=res.det||[];
  o=o||{};
  el(g,"rect",{x:0,y:0,width:850,height:1100,fill:PAPER});
  el(g,"rect",{x:8,y:8,width:834,height:1084,fill:"none",stroke:INK,"stroke-width":1.8});
  tx(g,24,44,dzvCut(o.name||"Mueble",30,800,true),{size:30,cls:"hand",jit:0});
  tx(g,24,66,"Ancho "+dzLen(an)+" × fondo "+dzLen(fo)+" × alto "+dzLen(al)+(o.n>1?" · son "+o.n+" iguales":""),{size:14,fill:"#55607f",jit:0});
  iso=dzvIso(g,B,res,{x:158,y:82,w:534,h:612},{fr:"on",m:1,dims:true,nums:false,cm:"mat",fs:14,dm:48,cot:res.cot});
  if(iso&&res.rot&&res.rot.length)dzvRotulos(g,res.rot,iso.at,{x:18,y:92,w:814,h:600},132);
  dzpLn(g,8,704,842,704,INK,1.4);
  rows=res.ficha&&res.ficha.length?res.ficha.slice():[["Ancho",dzLen(an)],["Fondo",dzLen(fo)],["Alto",dzLen(al)],["Piezas",String(dzvRows(res).reduce(function(a,i){return a+res.rows[i].q},0))],["Materiales",dzvMats(res)]];
  end=dzvTablaFicha(g,rows,18,716,300);
  y=end+16;
  (res.avisos||[]).forEach(function(t){
    wrapW("⚠ "+t,13,300).forEach(function(s){if(y<1086){tx(g,20,y,s,{size:13,fill:RED,jit:0});y+=15.5}});
    y+=4;
  });
  if(det.length){
    dzvVistaFicha(g,B,res,"fre",{x:330,y:712,w:290,h:218},"Vista frontal");
    dzvVistaFicha(g,B,res,"der",{x:626,y:712,w:208,h:218},"Vista lateral");
    det.slice(0,2).forEach(function(q,i){
      var x=330+i*254,C=dzvClip(B,q.p,q.r);
      el(g,"rect",{x:x,y:940,width:246,height:124,fill:"none",stroke:"#9aa3b8","stroke-width":1});
      if(C.boxes.length)dzvIso(g,C,res,{x:x+6,y:946,w:234,h:112},{fr:"on",m:1,dims:false,nums:false,cm:"mat"});
      tx(g,x+123,1084,dzvCut(q.t,15,244,true),{size:15,cls:"hand",anchor:"middle",jit:0});
    });
  }else{
    dzvVistaFicha(g,B,res,"fre",{x:330,y:720,w:290,h:360},"Vista frontal");
    dzvVistaFicha(g,B,res,"der",{x:626,y:720,w:208,h:360},"Vista lateral");
  }
}
function dzvMats(res){var s=[];dzvRows(res).forEach(function(i){var n=res.rows[i].mt&&res.rows[i].mt.n;if(n&&s.indexOf(n)<0)s.push(n)});return s.join(", ")}
/* la ficha como imagen (JPG), para guardarla o mandarla por WhatsApp */
function dzvFichaImg(B,res,o){
  var src={total:1,size:function(){return[850,1100]},draw:function(i,g){dzvFicha(g,B,res,o)}};
  var fonts=(document.fonts&&document.fonts.load)?Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]):Promise.resolve();
  return fonts.then(cpFree).then(function(){
    exporting=true;
    return rasterSheet(sheetFor(0,null,0,src)).then(function(b){exporting=false;return new Blob([b.jpeg],{type:"image/jpeg"})},function(e){exporting=false;throw e});
  });
}

/* ---------- el cajetín (el recuadro de abajo de las láminas de dibujo) ---------- */
function dzvCajetin(g,x,y,w,h,info){
  var c1=Math.round(w*.34),c2=Math.round(w*.28),c3=Math.round(w*.2),x1=x+c1,x2=x1+c2,x3=x2+c3,rh=h/3,fs=13.5,hf;
  el(g,"rect",{x:x,y:y,width:w,height:h,fill:"none",stroke:INK,"stroke-width":2});
  dzpLn(g,x1,y,x1,y+h,INK,2);dzpLn(g,x2,y,x2,y+h,INK,1.4);dzpLn(g,x3,y,x3,y+h,INK,2);
  dzpLn(g,x2,y+rh,x+w,y+rh,INK,1.2);dzpLn(g,x2,y+2*rh,x+w,y+2*rh,INK,1.2);dzpLn(g,x1,y+h*.55,x2,y+h*.55,INK,1.2);
  hf=Math.max(15,dzpFit(info.mueble||"",c1-24,h*.42,30,true));
  tx(g,x+14,y+h*.46,dzvCut(info.mueble||"",hf,c1-24,true),{size:hf,cls:"hand",jit:0});
  tx(g,x+14,y+h*.82,dzvCut(info.sub||"",fs,c1-24,false),{size:fs,fill:"#55607f",jit:0});
  tx(g,x1+12,y+h*.38,"DESPIECE ORTOGONAL",{size:Math.min(17,Math.max(11,dzpFit("DESPIECE ORTOGONAL",c2-24,h*.3,17,false))),jit:0});
  tx(g,x1+12,y+h*.82,dzvCut(info.tema||"",fs,c2-24,false),{size:fs,fill:RED,jit:0});
  tx(g,x2+10,y+rh*.72,dzvCut("Dibujó: "+(info.dib||"Editor de plano"),fs-1,c3-16,false),{size:fs-1,jit:0});
  tx(g,x2+10,y+rh*1.72,"Fecha: "+(info.fecha||""),{size:fs-1,jit:0});
  tx(g,x2+10,y+rh*2.72,dzvCut(info.obra?"Obra: "+info.obra:"Medidas en "+dzUnitLab(),fs-1,c3-16,false),{size:fs-1,jit:0});
  tx(g,x3+10,y+rh*.72,dzvCut("Piezas: "+(info.pzs==null?"":info.pzs),fs-1,w-c1-c2-c3-16,false),{size:fs-1,jit:0});
  tx(g,x3+10,y+rh*1.72,dzvCut(info.esc||"Esc.: ajustada",fs-1,w-c1-c2-c3-16,false),{size:fs-1,jit:0});
  tx(g,x3+10,y+rh*2.72,"Hoja: "+(info.hoja||""),{size:fs-1,jit:0});
}
/* ancho, fondo y alto del mueble, de las medidas con que se calculó */
function dzvDimsOfRes(res){var e=res.env;return e&&e.an!=null?{an:e.an,fo:e.fo,al:e.al}:null}
/* una hoja del PDF de un mueble: pg.t = "mue" (armado y vistas) o "pie" (piezas, medidas y tornillería) */
function dzvPagina(g,pg,i,P){
  var m=pg.m,res=m.res,B=m.B||(m.B=dzBoxes(res)),W=pg.w,H=pg.h,cx=24,cy=24,cw=W-48,ch=H-48,cab=92,R={x:cx+12,y:cy+8,w:cw-24,h:ch-cab-18},d=dzvDimsOfRes(res),tema,sub,esc="Esc.: s/e",o;
  el(g,"rect",{x:0,y:0,width:W,height:H,fill:PAPER});
  el(g,"rect",{x:cx,y:cy,width:cw,height:ch,fill:"none",stroke:INK,"stroke-width":2.2});
  if(pg.t==="ficha"){var cj=m.conj;dzvFicha(g,cj?cj.B:B,cj||res,{name:m.name||"Mueble",n:m.n});return}
  if(pg.t==="mue"){
    tema="Armado y vistas";
    o=dzvHoja(g,B,res,R,{fr:dzvFrAuto(B),dims:true,nums:true,cm:"mat",m:1,sel:-1,rb:9});
    if(o.esc)esc="Esc. vistas 1:"+o.esc;
  }else{
    tema="Piezas, medidas y tornillería"+(pg.part?" ("+pg.part+")":"");
    dzvPiezas(g,B,res,{x:R.x,y:R.y,w:R.w,h:R.h-22},{rows:pg.rows,cm:"mat",nums:1,sel:-1});
    tx(g,R.x+4,R.y+R.h-4,"Naranja = canto (más grueso = canto grueso) · ○ tornillo por la cara · ● tornillo por el canto"+(dzUnion()==="mini"&&dzTornOn()?" · verde: minifix (círculo grande = tambor) · □ tarugo":"")+" · medidas en "+dzUnitLab(),{size:12,fill:"#55607f",jit:0});
  }
  sub=d?"Ancho "+dzFmt(d.an)+" × fondo "+dzFmt(d.fo)+" × alto "+dzFmt(d.al)+" "+dzUnit():"";
  dzvCajetin(g,cx,cy+ch-cab,cw,cab,{mueble:m.name||"Mueble",sub:sub,tema:tema,fecha:dzpFe(),obra:dzpOb(),pzs:dzvRows(res).reduce(function(a,i){return a+res.rows[i].q},0)+(m.n>1?" (×"+m.n+" iguales)":""),esc:esc,hoja:(i+1)+" de "+P.length});
}
/* los muebles de la lista, agrupados: los iguales van en una sola hoja */
function dzvMue(items){
  var out=[],by={};
  items.forEach(function(it){
    if(!it.res||!it.res.rows.length||!it.res.rows.some(function(r){return r.o}))return;
    var nm=it.lab||"Mueble",sg=cpHash(JSON.stringify(it.res.rows.map(function(r){return[r.n,r.q,r.l,r.a,r.e,r.m,r.o,r.fx,r.fy,r.fz,r.fr,r.cl,r.ca]}))),key=(it.ud?it.ud.id:nm.replace(/ \d+$/,""))+"|"+sg,e;
    var cj=it.o&&it.res.bajo?qcConjunto(it.o,it.res):null;
    if(cj)key+="|c"+cpHash(JSON.stringify(cj.B.boxes.map(function(b){return[b.x1,b.y1,b.z1,b.x2,b.y2,b.z2]})));
    e=by[key];
    if(e){e.n++;return}
    e=by[key]={name:it.ud&&it.o?obName(it.o):nm.replace(/ \d+$/,""),res:it.res,n:1};if(cj)e.conj=cj;out.push(e);
  });
  return out;
}
/* para saber si el PDF guardado sigue sirviendo: cambia con las piezas, sus lugares, sus colores y la tornillería */
function dzvSig(mue){
  return cpHash(JSON.stringify((mue||[]).map(function(m){return[m.name,m.n,dzTornOn()?1:0,dzUnion(),m.res.ficha,m.res.avisos,m.res.rot,m.conj?[m.conj.ficha,m.conj.B.boxes.map(function(b){return[b.x1,b.y1,b.z1]})]:0,m.res.rows.map(function(r){return[r.n,r.q,r.l,r.a,r.e,r.o,r.fx,r.fy,r.fz,r.fr,r.cl,r.ca,r.ct,r.mt&&r.mt.c,r.mt&&r.mt.n,r.sx,r.gl]})]})));
}
/* las hojas de los muebles para el PDF: por cada uno, el armado con sus vistas y las piezas con medidas y tornillos */
function dzvPaginas(mue){
  var out=[];
  mue.slice(0,12).forEach(function(m){
    var ids=dzvRows(m.res),n=ids.length,parts=Math.max(1,Math.ceil(n/15)),per=Math.ceil(n/parts),i,rows;
    if(m.res.ficha.length||m.res.rot.length)out.push({t:"ficha",w:850,h:1100,m:m});
    out.push({t:"mue",w:1100,h:850,m:m});
    for(i=0;i<parts;i++){
      rows=[];
      for(var q=i*per;q<Math.min(n,(i+1)*per);q++)rows.push(ids[q]);
      out.push({t:"pie",w:1100,h:850,m:m,rows:rows,part:parts>1?(i+1)+" de "+parts:""});
    }
  });
  return out;
}

/* ---------- la huella del mueble vista desde arriba ----------
   Es lo que las piezas (menos las puertas y los frentes) ocupan en el piso, todas juntas. Si falta un rincón grande (una L) el dibujo del plano es ese contorno y no un rectángulo.
   Devuelve {x1,x2,y1,y2,W,D (mm), loops:[[[x,y],…]] (los contornos, cerrados), nt: 1 si falta un rincón, corner:{x:"l"|"r", y:"f"|"b"} (dónde está el hueco)} o null */
function dzFoot(res){
  var B=dzBoxes(res),bx=[],xs=[],ys=[],nx,ny,i,j,k,cov=[],E=[],st={},used=[],loops=[],X1,X2,Y1,Y2,W,D,nt=0,corner=null;
  B.boxes.forEach(function(b){if(!b.fr&&b.x2-b.x1>.5&&b.y2-b.y1>.5)bx.push(b)});
  if(!bx.length)return null;
  function snap(a){a.sort(function(p,q){return p-q});var o=[];a.forEach(function(v){if(!o.length||v-o[o.length-1]>1.5)o.push(v)});return o}
  bx.forEach(function(b){xs.push(b.x1,b.x2);ys.push(b.y1,b.y2)});
  xs=snap(xs);ys=snap(ys);nx=xs.length-1;ny=ys.length-1;
  if(nx<1||ny<1)return null;
  for(i=0;i<nx;i++){
    cov.push([]);
    for(j=0;j<ny;j++){
      var cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2,on=0;
      for(k=0;k<bx.length&&!on;k++)if(cx>=bx[k].x1&&cx<=bx[k].x2&&cy>=bx[k].y1&&cy<=bx[k].y2)on=1;
      cov[i].push(on);
    }
  }
  X1=xs[0];X2=xs[nx];Y1=ys[0];Y2=ys[ny];W=X2-X1;D=Y2-Y1;
  /* un rincón vacío: una esquina del cubo sin nada, de al menos la quinta parte de cada lado (y 15 cm) */
  if(W>=300&&D>=300){
    [[0,0,"l","f"],[nx-1,0,"r","f"],[0,ny-1,"l","b"],[nx-1,ny-1,"r","b"]].forEach(function(c){
      if(nt||cov[c[0]][c[1]])return;
      var di=c[0]===0?1:-1,dj=c[1]===0?1:-1,a=c[0],b=c[1],w=0,d=0;
      while(a>=0&&a<nx&&!cov[a][c[1]]){w+=xs[a+1]-xs[a];a+=di}
      while(b>=0&&b<ny&&!cov[c[0]][b]){d+=ys[b+1]-ys[b];b+=dj}
      if(w>=Math.max(150,W*.2)&&d>=Math.max(150,D*.2)){nt=1;corner={x:c[2],y:c[3]}}
    });
  }
  /* el contorno: los bordes de las casillas llenas, unidos de punta a punta (el relleno queda a la izquierda de cada borde) */
  for(i=0;i<nx;i++)for(j=0;j<ny;j++){
    if(!cov[i][j])continue;
    var xa=xs[i],xb=xs[i+1],ya=ys[j],yb=ys[j+1];
    if(j===0||!cov[i][j-1])E.push([xa,ya,xb,ya]);
    if(i===nx-1||!cov[i+1][j])E.push([xb,ya,xb,yb]);
    if(j===ny-1||!cov[i][j+1])E.push([xb,yb,xa,yb]);
    if(i===0||!cov[i-1][j])E.push([xa,yb,xa,ya]);
  }
  E.forEach(function(e,ix){var key=e[0]+","+e[1];(st[key]=st[key]||[]).push(ix)});
  function simp(p){var o=[],n=p.length,q;for(q=0;q<n;q++){var a=p[(q+n-1)%n],b=p[q],c=p[(q+1)%n];if(Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))>1e-6)o.push(b)}return o}
  E.forEach(function(e0,ix){
    if(used[ix])return;
    var pts=[[e0[0],e0[1]]],cur=ix,guard=0,e,lst,q,nxt;
    while(cur!=null&&!used[cur]&&guard++<4000){
      used[cur]=1;e=E[cur];pts.push([e[2],e[3]]);
      nxt=null;lst=st[e[2]+","+e[3]]||[];
      for(q=0;q<lst.length;q++)if(!used[lst[q]]){nxt=lst[q];break}
      cur=nxt;
    }
    if(pts.length>1&&pts[0][0]===pts[pts.length-1][0]&&pts[0][1]===pts[pts.length-1][1])pts.pop();
    pts=simp(pts);
    if(pts.length>=3)loops.push(pts);
  });
  return{x1:X1,x2:X2,y1:Y1,y2:Y2,W:W,D:D,loops:loops,nt:nt,corner:corner};
}
/* ¿el mueble es distinto al verlo en espejo? (una L, una cajonera de un solo lado…) */
function dzAsym(res){
  var B=dzBoxes(res),bx=B.boxes,an=res.env.an,i,j,hit;
  for(i=0;i<bx.length;i++){
    hit=0;
    for(j=0;j<bx.length&&!hit;j++)
      if(Math.abs(bx[j].x1-(an-bx[i].x2))<1.5&&Math.abs(bx[j].x2-(an-bx[i].x1))<1.5&&Math.abs(bx[j].y1-bx[i].y1)<1.5&&Math.abs(bx[j].y2-bx[i].y2)<1.5&&Math.abs(bx[j].z1-bx[i].z1)<1.5&&Math.abs(bx[j].z2-bx[i].z2)<1.5)hit=1;
    if(!hit)return true;
  }
  return false;
}
/* una L dicha con palabras: cuál brazo es el largo y dónde queda cada uno (visto de frente al mueble) */
function dzArmsTxt(fp){
  var xs=fp.corner.y==="f"?"atrás":"adelante",ys=fp.corner.x==="l"?"a la derecha":"a la izquierda",xl=fp.W>=fp.D;
  function L(mm){return dzFmt(mm)+" "+dzUnit()}
  return"Brazo largo: "+(xl?xs+" ("+L(fp.W)+")":ys+" ("+L(fp.D)+")")+" · brazo corto: "+(xl?ys+" ("+L(fp.D)+")":xs+" ("+L(fp.W)+")");
}
/* los botones de lado de un mueble puesto: en una L, de qué lado va el brazo de lado; en otro mueble que no es simétrico, normal o en espejo.
   fn(v) recibe 0 (como el modelo) o 1 (en espejo). Devuelve null si el mueble es igual en espejo. */
function dzSideSeg(o,ud,fn){
  var res=dzRunOf(o,ud),fp,cur=o.fl?1:0,w=h("div",{class:"dzside"}),right,rv,opts,lab;
  if(!dzAsym(res))return null;
  fp=dzFoot(res);
  if(fp&&fp.nt){
    right=fp.corner.x==="l";                        // el hueco a la izquierda: el brazo de lado queda a la derecha
    rv=right?cur:1-cur;lab="Brazo de lado";
    opts=[[1-rv,"◀ Izquierda","El brazo de lado de la L va a la izquierda"],[rv,"Derecha ▶","El brazo de lado de la L va a la derecha"]];
  }else{
    lab="Lado";opts=[[0,"Como el modelo","El mueble como lo dibuja el modelo"],[1,"En espejo","El mueble volteado de izquierda a derecha"]];
  }
  w.appendChild(mkSeg(lab,opts,cur,fn));
  if(fp&&fp.nt)w.appendChild(h("small",{class:"fine",text:dzArmsTxt(fp)+". Para otro rumbo, gíralo."}));
  return w;
}
/* el símbolo del plano de un mueble con piezas cuando su huella no es un rectángulo (una L): sale de las piezas tal como están puestas, con su medida, sus parámetros y su espejo.
   Devuelve un símbolo para dibujar ({base:"none", formas}) o null si la huella es un rectángulo y vale el dibujo de siempre. Se guarda lo calculado por diseño y medida. */
/* dónde va el nombre de una L: en el centro del brazo que cruza todo el ancho (el del lado contrario al hueco), no en el hueco. Da x, y normalizados (-0.5 a 0.5) */
function dzLabAt(fp){
  var lp=fp.loops[0],i,p,yr=null,ya,yb;
  if(!lp)return null;
  for(i=0;i<lp.length;i++){p=lp[i];if(Math.abs(p[0]-fp.x1)>1.5&&Math.abs(p[0]-fp.x2)>1.5&&Math.abs(p[1]-fp.y1)>1.5&&Math.abs(p[1]-fp.y2)>1.5){yr=p[1];break}}
  if(yr==null)return null;
  ya=fp.corner.y==="f"?yr:fp.y1;yb=fp.corner.y==="f"?fp.y2:yr;
  return[0,simR4(.5-((ya+yb)/2-fp.y1)/fp.D)];
}
var SIM_DYS=[];
function simDynSym(o,ud){
  var ce=null,i,key,res,fp,f,r=null;
  for(i=0;i<SIM_DYS.length;i++)if(SIM_DYS[i].ud===ud){ce=SIM_DYS[i];break}
  if(!ce){if(SIM_DYS.length>80)SIM_DYS=[];ce={ud:ud,c:{},n:0};SIM_DYS.push(ce)}
  key=o.w+"|"+o.h+"|"+(o.ht||"")+"|"+(o.fl?1:0)+"|"+S.ppm+"|"+(o.pv?JSON.stringify(o.pv):"")+"|"+(o.mm?JSON.stringify(o.mm):"")+"|"+(o.pm?JSON.stringify(o.pm):"");
  if(Object.prototype.hasOwnProperty.call(ce.c,key))return ce.c[key];
  if(ce.n>60){ce.c={};ce.n=0}
  try{
    res=dzRunOf(o,ud);fp=dzFoot(res);
    /* una L de verdad, o un mueble cuyo símbolo ya no lleva rectángulo (base «none») y cuya huella ya no es un rectángulo: p. ej. un esquinero angosto con el hueco chico */
    if(fp&&(fp.nt||(ud.base==="none"&&fp.loops.length===1&&fp.loops[0].length>4))){f=dzvFormas(res,{force:1});if(f&&f.length)r={id:ud.id,nombre:ud.nombre,base:"none",formas:f,despiece:ud.despiece,rotulo:ud.rotulo,lab:fp.nt?dzLabAt(fp):null}}
  }catch(_){r=null}
  ce.c[key]=r;ce.n++;
  return r;
}

/* ---------- el dibujo del plano (visto desde arriba) a partir de las piezas ----------
   Es un corte horizontal a media altura: las piezas de pie se dibujan por su huella (una raya si son delgadas; un cuadrito relleno si son patas) y las puertas
   y frentes de cajón con su línea cerca del frente y las marcas entre una y otra; los muebles altos llevan la X y los colgados van punteados.
   Si al mueble le falta un rincón (una L) el contorno es el de la huella, y las puertas se rayan en su cara. Devuelve las formas ya normalizadas (-0.5 a 0.5), listas para el símbolo
   (la lista lleva nt = 1 cuando es una L: ese símbolo no lleva el rectángulo de contorno). */
function dzvFormas(res,opt){
  opt=opt||{};
  var B=dzBoxes(res),bb=B.bb,out=[],W,D,H,dash=0,fr=[],i,legs=0,cx1=1e9,cx2=-1e9,cy1=1e9,cy2=-1e9,fp=dzFoot(res),NT=!!(fp&&(fp.nt||(opt.force&&fp.loops.length===1&&fp.loops[0].length>4))),nl=[];
  if(!bb)return null;
  dash=(opt.col&&!NT)?1:0;
  H=bb.z2-bb.z1;
  B.boxes.forEach(function(b){
    if(b.fr)return;
    cx1=Math.min(cx1,b.x1);cx2=Math.max(cx2,b.x2);cy1=Math.min(cy1,b.y1);cy2=Math.max(cy2,b.y2);
  });
  if(cx1>cx2){cx1=bb.x1;cx2=bb.x2;cy1=0;cy2=bb.y2}
  W=Math.max(cx2-cx1,1);D=Math.max(cy2-cy1,1);
  function nx(x){return simR4((x-cx1)/W-.5)}
  function ny(y){return simR4(.5-(y-cy1)/D)}       // el frente (y = 0) queda abajo
  if(NT)fp.loops.forEach(function(lp){
    var pts=lp.map(function(q){return[nx(q[0]),ny(q[1])]});
    nl.push(pts);out.push({t:"poli",p:pts,c:1,f:1,_o:1});
  });
  /* una raya pegada a un borde del contorno ya la dibuja el contorno */
  function onEdge(f){
    var vert=Math.abs(f.x1-f.x2)<1e-6,hor=Math.abs(f.y1-f.y2)<1e-6,hit=false;
    if(!vert&&!hor)return false;
    nl.forEach(function(pts){
      var j,p,q;
      for(j=0;j<pts.length;j++){
        p=pts[j];q=pts[(j+1)%pts.length];
        if(vert&&Math.abs(p[0]-q[0])<1e-6&&Math.abs(f.x1-p[0])<.035&&Math.min(f.y1,f.y2)>=Math.min(p[1],q[1])-.035&&Math.max(f.y1,f.y2)<=Math.max(p[1],q[1])+.035)hit=true;
        if(hor&&Math.abs(p[1]-q[1])<1e-6&&Math.abs(f.y1-p[1])<.035&&Math.min(f.x1,f.x2)>=Math.min(p[0],q[0])-.035&&Math.max(f.x1,f.x2)<=Math.max(p[0],q[0])+.035)hit=true;
      }
    });
    return hit;
  }
  B.boxes.forEach(function(b){
    var dx=b.x2-b.x1,dy=b.y2-b.y1,dz=b.z2-b.z1,f,zc=bb.z1+H*.5;
    if(b.z1>zc||b.z2<zc)return;                              // el corte pasa a media altura: lo de más abajo o más arriba no sale
    if(b.fr){fr.push(b);return}
    if(dz<=Math.min(dx,dy))return;                           // tablas acostadas: no cortan el plano
    if(Math.min(dx,dy)<=40&&Math.max(dx,dy)>=Math.min(dx,dy)*3){
      if(dx>=dy)f={t:"linea",x1:nx(b.x1),y1:ny((b.y1+b.y2)/2),x2:nx(b.x2),y2:ny((b.y1+b.y2)/2)};
      else f={t:"linea",x1:nx((b.x1+b.x2)/2),y1:ny(b.y1),x2:nx((b.x1+b.x2)/2),y2:ny(b.y2)};
      if(NT){if(onEdge(f))return}
      else{
        if(Math.abs(f.x1-f.x2)<1e-6&&(Math.abs(Math.abs(f.x1)-.5)<.03))return;       // si va pegada al borde, ya la dibuja el contorno
        if(Math.abs(f.y1-f.y2)<1e-6&&(Math.abs(Math.abs(f.y1)-.5)<.03))return;
      }
      if(dash)f.d=1;
      out.push(f);return;
    }
    if(dx<=120&&dy<=120&&dz>=H*.5){legs++;out.push({t:"rect",x1:nx(b.x1),y1:ny(b.y2),x2:nx(b.x2),y2:ny(b.y1),f:1})}
  });
  if(fr.length&&NT){
    /* en una L cada puerta o frente se raya en su propia cara, a 6 cm de adentro, con la marca entre una y otra */
    var body=B.boxes.filter(function(b){return!b.fr&&b.x2-b.x1>.5&&b.y2-b.y1>.5}),seen={},INS=60;
    fr.forEach(function(b){
      var dx=b.x2-b.x1,dy=b.y2-b.y1,yb,xb,l,tk,key;
      if(dy<=dx){
        yb=1e9;body.forEach(function(c){if(c.x2>b.x1+1&&c.x1<b.x2-1&&c.y1>=b.y2-30&&c.y1<yb)yb=c.y1});
        if(yb>=1e9)return;
        l=yb+INS;key="y"+Math.round(b.x1)+"|"+Math.round(b.x2)+"|"+Math.round(l);
        if(seen[key])return;seen[key]=1;
        out.push({t:"linea",x1:nx(b.x1),y1:ny(l),x2:nx(b.x2),y2:ny(l)});
        fr.forEach(function(c){if(c!==b&&(c.y2-c.y1)<=(c.x2-c.x1)&&Math.abs(c.x2-b.x1)<6&&Math.abs(c.y1-b.y1)<30)out.push({t:"linea",x1:nx(b.x1),y1:ny(l),x2:nx(b.x1),y2:ny(yb)})});
      }else{
        xb=1e9;body.forEach(function(c){if(c.y2>b.y1+1&&c.y1<b.y2-1&&c.x1>=b.x2-30&&c.x1<xb)xb=c.x1});
        if(xb<1e9){l=xb+INS;tk=xb}
        else{xb=-1e9;body.forEach(function(c){if(c.y2>b.y1+1&&c.y1<b.y2-1&&c.x2<=b.x1+30&&c.x2>xb)xb=c.x2});if(xb<=-1e9)return;l=xb-INS;tk=xb}
        key="x"+Math.round(b.y1)+"|"+Math.round(b.y2)+"|"+Math.round(l);
        if(seen[key])return;seen[key]=1;
        out.push({t:"linea",x1:nx(l),y1:ny(b.y1),x2:nx(l),y2:ny(b.y2)});
        fr.forEach(function(c){if(c!==b&&(c.y2-c.y1)>(c.x2-c.x1)&&Math.abs(c.y2-b.y1)<6&&Math.abs(c.x1-b.x1)<30)out.push({t:"linea",x1:nx(l),y1:ny(b.y1),x2:nx(tk),y2:ny(b.y1)})});
      }
    });
  }else if(fr.length){
    var yy=simR4(.5-Math.min(.2,Math.max(.08,70/D))),xs={};
    out.push({t:"linea",x1:-.5,y1:yy,x2:.5,y2:yy,d:dash});
    fr.forEach(function(b){xs[Math.round(nx(b.x1)*1000)]=nx(b.x1);xs[Math.round(nx(b.x2)*1000)]=nx(b.x2)});
    Object.keys(xs).forEach(function(k){
      var x=xs[k];
      if(Math.abs(Math.abs(x)-.5)<.02)return;
      out.push({t:"linea",x1:x,y1:yy,x2:x,y2:.5,d:dash});
    });
  }
  if(H>=1500&&!legs&&fr.length&&!NT){out.push({t:"linea",x1:-.5,y1:-.5,x2:.5,y2:.5,d:dash});out.push({t:"linea",x1:.5,y1:-.5,x2:-.5,y2:.5,d:dash})}
  if(dash)out.unshift({t:"rect",x1:-.5,y1:-.5,x2:.5,y2:.5,d:1});
  for(i=0;i<out.length;i++)if(out[i].t==="linea"&&!out[i].d)delete out[i].d;
  if(NT)out.nt=1;
  return out;
}

/* ---------- la pantalla: pestañas, dibujo, pieza elegida y lista ---------- */
function dzvMatName(r){return r.mt&&r.mt.n?r.mt.n:"Sin material"}
/* ctx: {get(): {res, lab}, key, onSel(ix), edit(ix) opcional, mat(row,ri,holder,redraw) opcional (el selector de material)} */
/* en el celular la hoja es más ancha que la pantalla: se abre con la isométrica (el centro) a la vista */
function dzvCenter(sc){
  function go(c){if(c.clientWidth>0&&c.scrollWidth>c.clientWidth+4)c.scrollLeft=Math.round((c.scrollWidth-c.clientWidth)/2)}
  var d=sc.parentNode;
  setTimeout(function(){go(sc);d=sc;while(d&&d.nodeName!=="DETAILS")d=d.parentNode;
    if(d){d.__dzc=sc;if(!d.__dzl){d.__dzl=1;d.addEventListener("toggle",function(){if(d.open&&d.__dzc)go(d.__dzc)})}}},30);
}
function dzvPanel(box,ctx){
  var wrap=h("div",{class:"dzvw"}),st=DZV_ST,out={};
  if(ctx.key!=null&&st.key!==ctx.key){
    st.key=ctx.key;st.sel=-1;
    var r0=ctx.get().res;
    if(r0.ficha&&r0.ficha.length)st.v="ficha";else if(st.v==="ficha")st.v="hoja";   // un mueble con ficha se abre en ella
  }
  box.appendChild(wrap);
  function svgOf(vw,vh,cls){
    var sv=document.createElementNS(NS,"svg");
    sv.setAttribute("viewBox","0 0 "+vw+" "+vh);sv.setAttribute("class","dzvsv"+(cls?" "+cls:""));sv.setAttribute("role","img");
    return sv;
  }
  function selRow(ri){
    st.sel=(st.sel===ri)?-1:ri;
    var d=ctx.get();
    if(ctx.onSel)ctx.onSel(st.sel>=0&&d.res.rows[st.sel]?d.res.rows[st.sel].ix:-1);
    draw();
  }
  function hook(sv){
    sv.addEventListener("click",function(e){
      var t=e.target,n=null;
      while(t&&t!==sv){if(t.getAttribute&&t.getAttribute("data-ri")!=null){n=+t.getAttribute("data-ri");break}t=t.parentNode}
      if(n!=null&&isFinite(n))selRow(n);
    });
  }
  function scroll(sv,note){
    var sc=h("div",{class:"dzvsc"});hook(sv);sc.appendChild(sv);
    if((sv.getAttribute("class")||"").indexOf("arm")>=0)dzvCenter(sc);
    return[sc,note?h("p",{class:"fine",text:note}):null];
  }
  function draw(){
    wrap.textContent="";
    var d=ctx.get(),res=d.res,B=dzBoxes(res),tabs=h("div",{class:"sdchips"}),opts=h("div",{class:"sdrow"}),body=h("div",{class:"dzvb"}),o,narrow=(window.innerWidth||800)<700,frm=st.fr==="auto"?dzvFrAuto(B):st.fr;
    if(st.sel>=res.rows.length)st.sel=-1;
    DZV_VIEWS.forEach(function(t){
      var b=h("button",{type:"button",class:"sdchip"+(st.v===t[0]?" on":""),text:t[1]});
      b.addEventListener("click",function(){st.v=t[0];draw()});tabs.appendChild(b);
    });
    wrap.appendChild(tabs);
    if(!res.rows.length){wrap.appendChild(h("p",{class:"sdi",text:"Todavía no hay piezas con estas medidas."}));return}
    (res.avisos||[]).forEach(function(t){wrap.appendChild(h("p",{class:"sdinfo bad",text:"⚠ "+t}))});
    if(st.v!=="tab"&&st.v!=="pie"&&st.v!=="ficha"){
      if(B.boxes.some(function(b){return b.fr}))opts.appendChild(mkSeg("Puertas",[["ghost","Transparentes"],["on","Puestas"],["off","Quitadas"]],frm,function(v){st.fr=v;draw()}));
      opts.appendChild(mkTog("Medidas",!!st.dims,function(){st.dims=st.dims?0:1;draw()},"Medidas: mostrar u ocultar las medidas del mueble"));
    }
    if(st.v!=="tab"&&st.v!=="ficha"){
      opts.appendChild(mkTog("Números",!!st.nums,function(){st.nums=st.nums?0:1;draw()},"Números: mostrar u ocultar el número de cada pieza"));
      opts.appendChild(mkSeg("Color",[["mat","Por material"],["pie","Por pieza"]],st.cm==="pie"?"pie":"mat",function(v){st.cm=v;draw()}));
    }
    if(st.v==="iso"||st.v==="hoja")opts.appendChild(mkSeg("Vista desde",[[-1,"la izquierda"],[1,"la derecha"]],st.m>0?1:-1,function(v){st.m=v;draw()}));
    if(st.v!=="tab"&&st.v!=="ficha")wrap.appendChild(opts);
    wrap.appendChild(body);
    if(B.errs.length){
      var ul=h("ul",{class:"fl"});B.errs.slice(0,5).forEach(function(e){ul.appendChild(h("li",{text:e}))});
      body.appendChild(h("p",{class:"sdinfo bad",text:"Revisa estas posiciones:"}));body.appendChild(ul);
    }
    if(B.nogeo.length&&B.boxes.length)body.appendChild(h("p",{class:"sdinfo",text:B.nogeo.length+(B.nogeo.length===1?" pieza no tiene":" piezas no tienen")+" lugar todavía: salen en la lista pero no en el mueble armado."}));
    if(!B.boxes.length&&st.v!=="tab"){
      body.appendChild(h("p",{class:"sdinfo",text:"Ninguna pieza tiene lugar todavía, así que no hay mueble que dibujar. Cada pieza lleva su orientación y su posición (en el editor del símbolo)."}));
    }
    o={fr:frm,dims:st.dims,nums:st.nums,sel:st.sel,cm:st.cm,m:st.m};
    if(st.v==="tab")dzvTablero(body,d);
    else if(st.v==="ficha"&&B.boxes.length){
      var cj=d.conj;   // cama alta con muebles debajo: la ficha los enseña juntos
      dzvFichaUI(body,cj?cj.B:B,cj||res,d.lab||"Mueble",svgOf,cj?function(){}:hook);
      if(res.bajo&&!cj)body.appendChild(h("p",{class:"fine",text:"Pon muebles debajo (con «¿Qué cabe aquí?») y la ficha los enseña junto con la cama."}));
    }
    else if(!B.boxes.length&&st.v!=="pie"){/* nada que dibujar */}
    else if(st.v==="pie"){
      var n=res.rows.length,cols=narrow?2:4,rowsN=Math.ceil(n/cols),cwv=narrow?520:1000,hh=rowsN*(narrow?200:190)+10,sv=svgOf(cwv,hh,"pie"),gg=el(sv,"g",{}),pp;
      sv.setAttribute("aria-label","Cada pieza con sus medidas");
      dzvPiezas(gg,B,res,{x:6,y:5,w:cwv-12,h:hh-10},{cols:cols,sel:st.sel,nums:st.nums,cm:st.cm});
      pp=scroll(sv,"Cada pieza con sus medidas y su canto (naranja). Los puntos son la tornillería: ○ por la cara y ● por el canto."+(dzUnion()==="mini"&&dzTornOn()?" En verde, el minifix: el círculo grande es el tambor Ø15 (a 34 mm del canto) y el punto del canto es el hueco del perno. Los cuadros son tarugos.":"")+" Toca una pieza para elegirla.");
      body.appendChild(pp[0]);if(pp[1])body.appendChild(pp[1]);
    }else if(st.v==="hoja"){
      var sv1=svgOf(1100,780,"arm"),g1=el(sv1,"g",{}),p1,ho;
      sv1.setAttribute("aria-label","El mueble armado y sus vistas");
      ho=dzvHoja(g1,B,res,{x:10,y:6,w:1080,h:768},o);
      p1=scroll(sv1,"La isométrica al centro y alrededor las vistas: arriba, atrás, izquierda, derecha, frente y abajo"+(ho.esc?", a escala 1:"+ho.esc+" con la hoja impresa en carta":"")+(narrow?". Desliza la hoja a los lados para ver todas":"")+". Cada pieza lleva su número; toca una para elegirla. Las líneas punteadas son las puertas.");
      body.appendChild(p1[0]);if(p1[1])body.appendChild(p1[1]);
    }else if(st.v==="iso"){
      var sv2=svgOf(560,620),g2=el(sv2,"g",{});
      sv2.setAttribute("aria-label","Isométrica del mueble");
      dzvIso(g2,B,res,{x:10,y:10,w:540,h:600},{fr:frm,m:st.m,dims:st.dims,nums:st.nums,sel:st.sel,cm:st.cm,rb:10.5,fs:13,dm:44});
      hook(sv2);body.appendChild(sv2);
    }else{
      var bb=B.bb,sz=bb?dzvSize(st.v,bb):[1,1],wide=sz[0]/Math.max(sz[1],1)>=1.1,vh=wide?440:640,sv3=svgOf(560,vh),g3=el(sv3,"g",{});
      sv3.setAttribute("aria-label","Vista "+DZV_NAME[st.v].toLowerCase()+" del mueble");
      if(bb)dzvDraw(g3,B,res,st.v,{x:10,y:10,w:540,h:vh-20},{fr:frm,dims:st.dims,nums:st.nums,sel:st.sel,cm:st.cm,rb:10.5,fs:13,dm:38});
      hook(sv3);body.appendChild(sv3);
      body.appendChild(h("p",{class:"fine",text:"Vista "+DZV_NAME[st.v].toLowerCase()+" del mueble ya armado. Con «Puertas: quitadas» se ve por dentro. Medidas en "+dzUnitLab()+"."}));
    }
    if(st.v!=="tab")dzvLista(wrap,d,st,ctx,selRow,draw);
  }
  out.redraw=draw;out.wrap=wrap;
  if(DZV_LIVE.length>120)DZV_LIVE.shift();
  DZV_LIVE.push(out);
  draw();
  return out;
}

/* la ficha en pantalla: tocar la agranda; abajo, guardarla o mandarla como imagen */
function dzvFichaUI(body,B,res,name,svgOf,hook){
  var sv=svgOf(850,1100,"fic"),g=el(sv,"g",{}),sc=h("div",{class:"dzvsc"}),acts=h("div",{class:"sdrow"}),msg=h("p",{class:"msg"}),file=(cpSafe("Ficha "+name)||"Ficha")+".jpg",ready=null;
  sv.setAttribute("aria-label","Ficha de "+name+": isométrica, características, vistas y detalles");
  dzvFicha(g,B,res,{name:name});
  sv.addEventListener("click",function(){sv.classList.toggle("zoom")});
  function img(){return ready||(ready=dzvFichaImg(B,res,{name:name}))}
  acts.appendChild(mkBtn("Guardar imagen","on",function(){
    if(!DL){msg.textContent="Aquí no se pueden guardar archivos.";return}
    msg.textContent="Preparando la imagen…";
    img().then(function(b){return DL.save({filename:file,data:b})}).then(function(){msg.textContent="Imagen guardada."},function(e){msg.textContent=e&&e.code==="declined"?"":"No se pudo guardar la imagen."});
  },"Guardar la ficha como imagen"));
  if(dzpShareOk()){
    var f=null,bs=mkBtn("Mandar imagen","",function(){
      /* el menú de compartir solo abre desde un toque: el primero arma la imagen y el segundo la manda */
      if(f){var p;try{p=navigator.share({files:[f],title:name})}catch(e){p=Promise.reject(e)}Promise.resolve(p).then(function(){msg.textContent="Listo."},function(e){if(!e||e.name!=="AbortError")msg.textContent="No se pudo abrir el menú de compartir."});return}
      msg.textContent="Preparando la imagen…";bs.disabled=true;
      img().then(function(b){bs.disabled=false;try{f=new File([b],file,{type:"image/jpeg"})}catch(_){f=null}bs.textContent=f?"Toca para mandarla":"Mandar imagen";msg.textContent=f?"Lista: toca «Toca para mandarla».":"Usa «Guardar imagen»."},function(){bs.disabled=false;msg.textContent="No se pudo hacer la imagen."});
    },"Mandar la ficha por WhatsApp u otra app");
    acts.appendChild(bs);
  }
  body.appendChild(acts);body.appendChild(msg);
  sc.appendChild(sv);body.appendChild(sc);
  body.appendChild(h("p",{class:"fine",text:"Toca la ficha para agrandarla. Las medidas están en "+dzUnitLab()+". En el PDF del despiece va como primera hoja."}));
  hook(sv);
}

/* la pieza elegida (con su material) y la lista de todas */
function dzvLista(wrap,d,st,ctx,selRow,redraw){
  var res=d.res,sel=st.sel>=0?res.rows[st.sel]:null,card,lst,tot=0,tn=dzTn(res);
  if(sel){
    var np=(tn.pts[st.sel]||[]).length;
    card=h("div",{class:"dzvsel"});
    card.appendChild(h("b",{text:(st.sel+1)+". "+sel.n+(sel.q>1?" ×"+sel.q:"")}));
    card.appendChild(h("small",{text:dzFmt(sel.l)+" × "+dzFmt(sel.a)+(sel.e?" × "+dzFmt(sel.e):"")+" "+dzUnit()+" · "+dzvMatName(sel)+(sel.o?(np?" · "+np+(np===1?" punto":" puntos")+" de tornillería":""):" · sin lugar en el mueble")}));
    var tl=dzTornOn()?dzTnTal(tn.pts[st.sel]):[];
    if(tl.length)card.appendChild(h("small",{class:"dzvtal",text:"Taladros por pieza: "+tl.join(" · ")}));
    if(ctx.mat){var mh=h("div",{class:"sdrow"});ctx.mat(sel,st.sel,mh,redraw);card.appendChild(mh)}
    var ar=h("div",{class:"sdrow"});
    if(ctx.edit)ar.appendChild(mkBtn("Editar esta pieza","on",function(){ctx.edit(sel.ix)},"Abrir esta pieza en el editor, sola"));
    ar.appendChild(mkBtn("Quitar la selección","mini",function(){selRow(st.sel)}));
    card.appendChild(ar);
    wrap.appendChild(card);
  }
  var ids=dzvRows(res);
  ids.forEach(function(i){tot+=res.rows[i].q});
  wrap.appendChild(h("p",{class:"sdi",text:ids.length+" "+(ids.length===1?"pieza distinta":"piezas distintas")+" · "+tot+" en total. Toca una para elegirla."}));
  lst=h("div",{class:"dzvl"});
  ids.forEach(function(ri){
    var r=res.rows[ri];
    var b=h("button",{type:"button",class:"dzvr"+(st.sel===ri?" on":"")});
    b.appendChild(h("i",{text:String(ri+1)}));
    b.appendChild(h("span",{class:"n",text:r.n+(r.q>1?" ×"+r.q:"")}));
    b.appendChild(h("span",{class:"s",text:dzFmt(r.l)+" × "+dzFmt(r.a)+(r.e?" × "+dzFmt(r.e):"")}));
    b.appendChild(h("span",{class:"m",text:dzvMatName(r)}));
    b.addEventListener("click",function(){selRow(ri)});
    lst.appendChild(b);
  });
  wrap.appendChild(lst);
}

/* el tablero optimizado: cada lámina con sus cortes */
function dzvTablero(body,d){
  var G=dzGroups([{lab:d.lab||"",res:d.res}],dzKerf(),dzTrim()),any=false;
  G.groups.forEach(function(g){
    var card=h("div",{class:"dzg"});
    card.appendChild(h("h4",{text:g.m.n+(g.e&&!g.m.bar?" · "+dzFmt(g.e)+" "+dzUnit():"")}));
    if(g.bar){any=true;card.appendChild(dzBarUI(g))}
    else if(g.pack&&g.pack.n){
      any=true;
      card.appendChild(h("small",{class:"fine",text:dzSheetTxt(g).replace(/^l/,"L")+" · "+dzGirar(g)}));
      card.appendChild(h("p",{class:"dzt",text:g.q+" piezas · ≈ "+g.pack.n+(g.pack.n===1?" lámina":" láminas")+" (aprovecha "+Math.round(g.pack.use*100)+" %) · sierra: "+g.pack.cuts+" cortes (≈ "+dzMts(g.pack.len)+" m)"}));
      card.appendChild(dzSheetsSvg(g.pack,8));card.appendChild(dzOffList(g.pack));
    }else card.appendChild(h("p",{class:"fine",text:g.q+" piezas · "+dzArea(g.area)+" m²"+(g.pack&&g.pack.over.length?". No caben en la lámina: "+g.pack.over.join(", "):". Este material no tiene medida de lámina: no se calcula el tablero.")}));
    body.appendChild(card);
  });
  if(!G.groups.length)body.appendChild(h("p",{class:"sdinfo",text:"Todavía no hay piezas que cortar."}));
  else body.appendChild(h("p",{class:"fine",text:(any?"Tablero optimizado con los cortes: ":"")+"es un cálculo aproximado; el aserrador lo ajusta. En «PDF» va cada lámina en su hoja."}));
}
