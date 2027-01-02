/* ================= CASA COMPLETA: pisos separados, cortes y techo =================
   Una hoja aparte, solo para ver: junta todos los niveles (las hojas del plano) y los dibuja
   1) separados como casa de muñecas, con el techo arriba, y 2) cortados de lado y de frente.
   No cambia el plano; lo único que guarda es el techo escogido (el mismo de «Ambientes» › «Techo»). */
var CASA={v:"pisos",fl:"frente",ck:"a",cx:null,cy:null,muro:"b",z:1,d:null};
var CASA_W=900,CASA_SOT=/s[oó]tano|subsuelo|basement/i;
var CASA_C={tapa:"#5563c4",lado:"#dfe3f6",cara:"#f1f2fb",filo:"#2b3585",cuarto:"#eef1fb",fuera:"#e6f4e7",
  mue:["#fff6e2","#f3e4c2","#e6d2a6","#8a764a"],losa:"#9aa2b5",tierra:"#eadfcb",vidrio:"#8fd0f0",techo:"#efc9bd",techoL:"#d9a596",techoF:"#9b4a38"};

/* alto del borde de arriba de un hueco con arco en la posición t (0..1) */
function cArcoZ(o,t){var al=o.z1-o.z0,w=o.wd||o.s1-o.s0;return o.z0+arcoZ(o.ar,w,al,arcoFlecha(o.ar,w,al,o.fl),t)}
/* el hueco con arco dibujado de frente; devuelve a qué altura arrancan los lados */
function cArcoPoli(g,X,Y,a,b,za,o,al,col,tope){
  var w=o.wd||o.s1-o.s0,pts=arcoPts(o.ar,w,za,za+al,o.fl,tope,20).map(function(p){return f1(X(a+(b-a)*p[0]))+","+f1(Y(p[1]))});
  el(g,"polygon",{points:pts.join(" "),fill:col[0],stroke:col[1],"stroke-width":col[2],"stroke-linejoin":"round","data-arco":o.ar});
  return za+al-arcoFlecha(o.ar,w,al,o.fl);
}

/* ---------- juntar los datos de cada nivel, en metros ---------- */
function casaNivel(v){
  var k=1/S.ppm,gr=(S.par&&S.par.gr)||{},walls=[],ids={},stairs=[],vanos=[],objs=[];
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    var o={a:[g.A.x*k,g.A.y*k],b:[g.B.x*k,g.B.y*k],L:g.L*k,ab:[]};walls.push(o);ids[w.id]=o;
  });
  S.wins.forEach(function(q){
    var w=ids[q.w];if(!w)return;
    var s0=Math.max(0,q.off*k),s1=Math.min(w.L,(q.off+q.len)*k);
    if(s1>s0)w.ab.push({s0:s0,s1:s1,z0:winAn(q),z1:winAn(q)+winAl(q),door:winIsDoor(q),k:winKind(q),sd:q.sd===-1?-1:1,ov:winOv(q),ar:winArco(q),fl:q.fl,wd:q.len*k});
  });
  var rooms=ambList().map(function(q){
    var r=q.r,pts=q.cor.map(function(p){return[p[0]*k,p[1]*k]});
    return{n:r.n||"",ex:!!r.ex,ht:rmHt(r),hb:rmHb(r),tk:rmRoofOn(r)?r.tk:0,td:r.td|0,pts:pts,bb:rmBB(pts)};
  });
  (S.objs||[]).forEach(function(o){
    if(o.t==="gra"){
      var M=obMap(o),s=o.fl?1:-1,p0=M(s*o.w/2,0),p1=M(-s*o.w/2,0);
      stairs.push({id:o.id,p0:[p0[0]*k,p0[1]*k],p1:[p1[0]*k,p1[1]*k],an:o.h*k,llega:/^\s*baja/i.test(o.n||"")});return;
    }
    var c=obCorners(o).map(function(p){return[p[0]*k,p[1]*k]});
    if(o.t==="vano"){vanos.push(c);return}
    objs.push({c:c,h:alzObH(o),az:alzObAz(o),t:o.t});
  });
  return{i:v.i,n:v.n,ht:(S.par&&S.par.ht>0)?S.par.ht:2.6,losa:losaAlta(),hmin:gr.hmin>0?gr.hmin:medAct().hmin,
    walls:walls,rooms:rooms,stairs:stairs,vanos:vanos,objs:objs,gw:cotaHalf()*2*k,techo:S.techo?JSON.parse(JSON.stringify(S.techo)):null,
    cumb:S.techo&&(S.techo.cp>0||S.techo.cw)?techoCumbrera(techoCfg()):0,
    cl:colLado()*k,cols:Object.keys(colNodos()).map(function(id){var p=S.nodes[id];return[p.x*k,p.y*k]})};
}
/* el piso del primer nivel va un poco arriba del terreno (las gradas de la entrada bajan esa altura) */
function casaNPT(){var v=S.par&&S.par.npt;return v>=0&&v<=1.5?v:.15}
function casaSueloSeg(){
  var pul=S.par&&(S.par.un==="ft"||S.par.un==="in"||S.par.un==="fi"),cm=Math.round(casaNPT()*100);
  return mkSeg("Piso sobre el terreno",[["15",pul?'6″':"15 cm"],["30",pul?'12″':"30 cm"],["45",pul?'18″':"45 cm"],["60",pul?'24″':"60 cm"]],String(cm),function(x){
    if(x==="15")delete S.par.npt;else S.par.npt=+x/100;
    commit();CASA.d=casaData();casaRepinta();
  });
}
/* el relleno y zócalo que levantan el primer piso: de la tierra a la losa, bajo los cuartos de adentro */
function casaZocalo(g,n,T,rect,fachada){
  /* en un corte, solo los tramos que el corte parte; en una fachada, todo el ancho de cada cuarto */
  var l=[];n.rooms.forEach(function(r){
    if(r.ex)return;
    if(fachada){var u=r.pts.map(function(p){return T(p)[0]});l.push([Math.min.apply(0,u),Math.max.apply(0,u)])}
    else casaTramos(r.pts,T).forEach(function(s){l.push(s)});
  });
  casaUne(l,n.gw*1.6).forEach(function(s){rect(g,s[0]-n.gw/2,s[1]+n.gw/2,-casaNPT(),-.1,"#d9c7a3","#8a764a",1.2)});
}
/* todos los niveles de abajo arriba, con la altura de su piso (z, en metros; 0 = primer nivel) */
function casaData(){
  var niv=[],i,g=0;
  grPisos().forEach(function(v){var d=detEn(v.i,function(){return casaNivel(v)});if(d&&d.walls.length)niv.push(d)});
  if(!niv.length)return null;
  while(g<niv.length-1&&CASA_SOT.test(niv[g].n))g++;
  niv[g].z=0;
  for(i=g+1;i<niv.length;i++)niv[i].z=niv[i-1].z+niv[i-1].ht+niv[i-1].losa;
  for(i=g-1;i>=0;i--)niv[i].z=niv[i+1].z-niv[i].ht-niv[i].losa;
  var bb={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9};
  niv.forEach(function(n){n.walls.forEach(function(w){[w.a,w.b].forEach(function(p){
    bb.x0=Math.min(bb.x0,p[0]);bb.y0=Math.min(bb.y0,p[1]);bb.x1=Math.max(bb.x1,p[0]);bb.y1=Math.max(bb.y1,p[1])})})});
  /* en el último nivel, las gradas que caen encima de las de abajo solo llegan: no suben más */
  if(niv.length>1){
    var medio=function(s){return[(s.p0[0]+s.p1[0])/2,(s.p0[1]+s.p1[1])/2]};
    niv[niv.length-1].stairs.forEach(function(s){var a=medio(s);if(niv[niv.length-2].stairs.some(function(q){var b=medio(q);return Math.hypot(a[0]-b[0],a[1]-b[1])<1.5}))s.llega=true});
  }
  var D={niv:niv,g:g,bb:bb,top:niv[niv.length-1]};
  D.techo=casaTecho(D);
  D.alas=casaAlas(D);
  return D;
}

/* ---------- alas: cuartos de un nivel de abajo con techo propio que no tienen otro piso encima (una cochera, un porche) ---------- */
function casaAlas(D){
  var out=[];
  D.niv.forEach(function(n,k){
    if(k>=D.niv.length-1||n.z<-.1)return;
    var arriba=D.niv[k+1].rooms;
    n.rooms.forEach(function(r){
      if(r.ex||!r.tk)return;
      var cx=(r.bb.x0+r.bb.x1)/2,cy=(r.bb.y0+r.bb.y1)/2;
      if(arriba.some(function(q){return!q.ex&&rmIn(q.pts,cx,cy)}))return;
      r.ala=true;
      /* por el lado donde va pegada a la casa no lleva alero */
      var b=r.bb,pega={};
      D.niv.slice(k).forEach(function(m){m.rooms.forEach(function(q){
        var c=q.bb;if(q===r||q.ex||(q.tk&&m===n))return;
        if(c.y1>b.y0+.2&&c.y0<b.y1-.2){if(Math.abs(c.x1-b.x0)<.3)pega.x0=1;if(Math.abs(c.x0-b.x1)<.3)pega.x1=1}
        if(c.x1>b.x0+.2&&c.x0<b.x1-.2){if(Math.abs(c.y1-b.y0)<.3)pega.y0=1;if(Math.abs(c.y0-b.y1)<.3)pega.y1=1}
      })});
      r.pega=pega;out.push({n:n,r:r});
    });
  });
  return out;
}
/* alto (desde el piso de su nivel) del techo de un ala en (x,y), también en el alero: la misma pendiente sigue hacia afuera */
function casaZAla(r,x,y){
  var b=r.bb,w=(b.x1-b.x0)||1,l=(b.y1-b.y0)||1,t;
  if(r.tk===2){t=r.td===1?Math.abs(x-(b.x0+b.x1)/2)/(w/2):Math.abs(y-(b.y0+b.y1)/2)/(l/2);return r.hb-(r.hb-r.ht)*t}
  if(r.tk===3){t=Math.min(x-b.x0,b.x1-x,y-b.y0,b.y1-y)/(Math.min(w,l)/2||1);return r.ht+(r.hb-r.ht)*Math.min(1,t)}
  t=r.td===1?(b.x1-x)/w:(r.td===2?(b.y1-y)/l:(r.td===3?(x-b.x0)/w:(y-b.y0)/l));return r.ht+(r.hb-r.ht)*t;
}
/* sus caras: aguas (con alero) y las paredes que suben hasta el techo; z desde el piso de su nivel */
function casaCarasAla(a){
  var r=a.r,gw=a.n.gw/2,al=.3,b=r.bb,x0=b.x0-gw,x1=b.x1+gw,y0=b.y0-gw,y1=b.y1+gw,out=[];
  function V(x,y){return[x,y,casaZAla(r,x,y)]}
  function agua(p){out.push({p:p,fill:CASA_C.techo,col:CASA_C.techoF,rayas:p.length===4})}
  function muro(lado,p){out.push({p:p,fill:CASA_C.cara,col:CASA_C.filo,muro:lado})}
  function borde(p){out.push({p:p,borde:true})}
  var pg=r.pega||{},X0=x0-(pg.x0?0:al),X1=x1+(pg.x1?0:al),Y0=y0-(pg.y0?0:al),Y1=y1+(pg.y1?0:al),xm=(b.x0+b.x1)/2,ym=(b.y0+b.y1)/2,h=r.ht;
  if(r.tk===2&&r.td===1){
    agua([V(X0,Y0),V(X0,Y1),V(xm,Y1),V(xm,Y0)]);agua([V(X1,Y0),V(X1,Y1),V(xm,Y1),V(xm,Y0)]);
    muro("atras",[[x0,y0,h],V(xm,y0),[x1,y0,h]]);muro("frente",[[x0,y1,h],V(xm,y1),[x1,y1,h]]);
    borde([V(X0,Y1),V(xm,Y1),V(X1,Y1)]);borde([V(X0,Y0),V(xm,Y0),V(X1,Y0)]);
  }else if(r.tk===2){
    agua([V(X0,Y0),V(X1,Y0),V(X1,ym),V(X0,ym)]);agua([V(X0,Y1),V(X1,Y1),V(X1,ym),V(X0,ym)]);
    muro("izq",[[x0,y0,h],V(x0,ym),[x0,y1,h]]);muro("der",[[x1,y0,h],V(x1,ym),[x1,y1,h]]);
    borde([V(X0,Y0),V(X0,ym),V(X0,Y1)]);borde([V(X1,Y0),V(X1,ym),V(X1,Y1)]);
  }else if(r.tk===3){
    var C=[xm,ym,r.hb];[[[X0,Y0],[X1,Y0]],[[X1,Y0],[X1,Y1]],[[X1,Y1],[X0,Y1]],[[X0,Y1],[X0,Y0]]].forEach(function(q){agua([V(q[0][0],q[0][1]),V(q[1][0],q[1][1]),C])});
  }else{
    agua([V(X0,Y0),V(X1,Y0),V(X1,Y1),V(X0,Y1)]);
    [["atras",x0,y0,x1,y0],["der",x1,y0,x1,y1],["frente",x1,y1,x0,y1],["izq",x0,y1,x0,y0]].forEach(function(q){
      muro(q[0],[[q[1],q[2],h],V(q[1],q[2]),V(q[3],q[4]),[q[3],q[4],h]]);
    });
  }
  return out;
}

/* ---------- techo del último nivel ---------- */
function casaHuella(n){
  var pts=[];
  n.rooms.forEach(function(r){if(!r.ex&&!r.tk)pts=pts.concat(r.pts)});
  if(!pts.length)n.rooms.forEach(function(r){if(!r.ex)pts=pts.concat(r.pts)});
  if(!pts.length)n.walls.forEach(function(w){pts.push(w.a,w.b)});
  var b=rmBB(pts),e=n.gw/2;
  return{x0:b.x0-e,y0:b.y0-e,x1:b.x1+e,y1:b.y1+e};
}
/* f: "t" losa o terraza, "1" "2" "4" aguas, "r" lo que diga cada cuarto */
function casaTecho(D){
  var n=D.top,F=casaHuella(n),t=n.techo||{},W=F.x1-F.x0,L=F.y1-F.y0;
  var R={x0:F.x0,y0:F.y0,x1:F.x1,y1:F.y1,f:"t",al:t.al!=null?t.al:.4,p:(t.p!=null?t.p:20)/100,
    bajo:t.bajo||(W>=L-.005?"d":"r"),cum:t.cum||(W>=L-.005?"h":"v"),dicho:!!t.f,base:n.z+n.ht};
  var propios=n.rooms.filter(function(r){return!r.ex&&r.tk}),corridos=n.rooms.some(function(r){return!r.ex&&!r.tk});
  if(t.f&&(corridos||!propios.length))R.f=t.f;else if(propios.length)R.f="r";
  R.ap=R.f==="r"?[]:propios;      // los de techo aparte se dibujan además del corrido
  var tot=R.cum==="h"?L:W,c1=n.cumb>.3&&n.cumb<tot-.3?n.cumb:tot/2;
  R.cr=(R.cum==="h"?R.y0:R.x0)+c1;      // dónde va la cumbrera (a dos aguas)
  if(R.f==="t"||R.f==="r")R.al=R.f==="t"?(t.vo!=null?t.vo:.1):0;
  return R;
}
/* alto del techo (m) en (x,y) para las aguas de toda la casa */
function casaZAguas(R,x,y){
  var d;
  if(R.f==="1")d=R.bajo==="u"?y-R.y0:(R.bajo==="d"?R.y1-y:(R.bajo==="l"?x-R.x0:R.x1-x));
  else if(R.f==="2"){
    var tot=R.cum==="h"?R.y1-R.y0:R.x1-R.x0,c=R.cr-(R.cum==="h"?R.y0:R.x0),u=R.cum==="h"?y-R.y0:x-R.x0,sube=R.p*Math.max(c,tot-c);
    return R.base+(u<=c?sube*u/c:sube*(tot-u)/(tot-c));
  }
  else d=Math.min(x-R.x0,R.x1-x,y-R.y0,R.y1-y);
  return R.base+R.p*d;
}
/* alto del cielo de un cuarto con techo propio, en (x,y) */
function casaZCuarto(r,x,y){
  var b=r.bb,w=b.x1-b.x0,l=b.y1-b.y0,t;
  if(r.tk===3){t=Math.min(x-b.x0,b.x1-x,y-b.y0,b.y1-y)/(Math.min(w,l)/2||1);return r.ht+(r.hb-r.ht)*clamp(t,0,1)}
  if(r.tk===2){t=r.td===1?Math.abs(x-(b.x0+b.x1)/2)/(w/2||1):Math.abs(y-(b.y0+b.y1)/2)/(l/2||1);return r.hb-(r.hb-r.ht)*clamp(t,0,1)}
  if(r.tk===1){t=r.td===1?(b.x1-x)/(w||1):(r.td===2?(b.y1-y)/(l||1):(r.td===3?(x-b.x0)/(w||1):(y-b.y0)/(l||1)));return r.ht+(r.hb-r.ht)*clamp(t,0,1)}
  return r.ht;
}
function casaTechoTxt(D){
  var R=D.techo,n=D.top;
  if(R.f==="r")return"Techo de cada cuarto, como se escogió en «Ambientes»";
  if(R.f==="t")return R.dicho?"Terraza: losa plana con muro a la orilla":"Losa plana (no has escogido otro techo)";
  var t=(R.f==="1"?"Techo a una agua":(R.f==="2"?"Techo a dos aguas":"Techo a cuatro aguas"))+" · pendiente "+Math.round(R.p*100)+" % · alero "+lenTextM(R.al);
  try{
    var c=detEn(n.i,function(){var q=techoCfg();q.f=R.f;return techoCalc(q,R.x1-R.x0,R.y1-R.y0)});
    if(c&&c.total)t+=" · ≈ "+c.total+" láminas";
  }catch(_){}
  var ap=(R.ap||[]).concat((D.alas||[]).map(function(a){return a.r}));
  if(ap.length)t+=" · aparte: "+ap.map(function(r){return r.n||"Cuarto"}).join(", ");
  return t;
}

/* ---------- ayudas de dibujo ---------- */
function casaPol(g,pts,fill,col,w,o){
  var a={points:pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:fill||"none",stroke:col||"none","stroke-width":w||0,"stroke-linejoin":"round"},k;
  for(k in o||{})a[k]=o[k];
  return el(g,"polygon",a);
}
function casaLin(g,x1,y1,x2,y2,col,w,dash){
  var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col||INK,"stroke-width":w||1.2,"stroke-linecap":"round"};
  if(dash)a["stroke-dasharray"]=dash;
  return el(g,"line",a);
}
function casaRect(g,x,y,w,h_,fill,col,sw){return casaPol(g,[[x,y],[x+w,y],[x+w,y+h_],[x,y+h_]],fill,col,sw)}
function casaTx(g,x,y,s,o){o=o||{};o.jit=0;return tx(g,x,y,s,o)}
/* un texto que no se pasa de ancho: achica la letra y, si no, no se pone */
function casaCabe(g,x,y,s,max,size,o){
  var z=size;
  while(z>13&&textW(s,z)>max)z-=1;
  if(textW(s,z)>max*1.15)return;
  o=o||{};o.size=z;o.anchor="middle";if(o.halo==null)o.halo=3;casaTx(g,x,y,s,o);
}
function casaZTxt(z){return Math.abs(z)<.005?"±0":(z>0?"+":"−")+lenTextM(Math.abs(z))}

/* ---------- 1) pisos separados ---------- */
var CASA_OX=.38,CASA_OY=.55;                     // cuánto se corre a la derecha y sube lo que está al fondo
function casaProy(D){
  var W=D.bb.x1-D.bb.x0+.9,L=D.bb.y1-D.bb.y0+.9,sc=(CASA_W-110)/(W+CASA_OX*L);
  return{sc:sc,W:W,L:L,x0:D.bb.x0-.45,y1:D.bb.y1+.45};
}
function casaP(P,base,x,y,z){var d=P.y1-y;return[55+(x-P.x0+CASA_OX*d)*P.sc,base-(CASA_OY*d+z)*P.sc]}
/* un sólido: planta [[x,y]…], de z0 a z1; col = [tapa, frente, lado, filo] */
function casaSolido(q,pts,z0,z1,col,op){
  var xs=pts.map(function(p){return p[0]}),ys=pts.map(function(p){return p[1]});
  q.push({pts:pts,z0:z0,z1:z1,col:col,op:op,x0:Math.min.apply(0,xs),x1:Math.max.apply(0,xs),y0:Math.min.apply(0,ys),y1:Math.max.apply(0,ys)});
}
function casaPintaSolido(g,P,base,s){
  var n=s.pts.length,A=0,i,a,b,nx,ny,dx,dy;
  for(i=0;i<n;i++){a=s.pts[i];b=s.pts[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}
  for(i=0;i<n;i++){
    a=s.pts[i];b=s.pts[(i+1)%n];dx=b[0]-a[0];dy=b[1]-a[1];
    nx=A>0?dy:-dy;ny=A>0?-dx:dx;
    /* se ven las caras que miran al frente (y+) o a la derecha (x+) */
    if(-CASA_OX*nx-ny>=-1e-9)continue;
    casaPol(g,[casaP(P,base,a[0],a[1],s.z0),casaP(P,base,b[0],b[1],s.z0),casaP(P,base,b[0],b[1],s.z1),casaP(P,base,a[0],a[1],s.z1)],
      Math.abs(ny)>=Math.abs(nx)?s.col[1]:s.col[2],s.col[3],.9,s.op?{"fill-opacity":s.op}:null);
  }
  casaPol(g,s.pts.map(function(p){return casaP(P,base,p[0],p[1],s.z1)}),s.col[0],s.col[3],.9);
}
/* de atrás para adelante */
function casaOrden(q,P){
  var n=q.length,e=1e-3,i,j,antes=[],falta=[],out=[],hecho=[];
  function caja(s){
    var a=1e9,b=-1e9,c=1e9,d=-1e9;
    s.pts.forEach(function(p){[s.z0,s.z1].forEach(function(z){var r=casaP(P,0,p[0],p[1],z);a=Math.min(a,r[0]);b=Math.max(b,r[0]);c=Math.min(c,r[1]);d=Math.max(d,r[1])})});
    return[a,b,c,d];
  }
  var B=q.map(caja);
  function atras(A,C){          // ¿A se pinta antes que C?
    if(A.y1<=C.y0+e)return true;if(C.y1<=A.y0+e)return false;
    if(A.x1<=C.x0+e)return true;if(C.x1<=A.x0+e)return false;
    if(A.z1<=C.z0+e)return true;if(C.z1<=A.z0+e)return false;
    return A.y0+A.y1<C.y0+C.y1;
  }
  for(i=0;i<n;i++){antes[i]=[];falta[i]=0}
  for(i=0;i<n;i++)for(j=i+1;j<n;j++){
    if(B[i][1]<=B[j][0]||B[j][1]<=B[i][0]||B[i][3]<=B[j][2]||B[j][3]<=B[i][2])continue;
    if(atras(q[i],q[j])){antes[i].push(j);falta[j]++}else{antes[j].push(i);falta[i]++}
  }
  for(var k=0;k<n;k++){
    var m=-1;
    for(i=0;i<n;i++)if(!hecho[i]&&!falta[i]&&(m<0||q[i].y0<q[m].y0))m=i;
    if(m<0)for(i=0;i<n;i++)if(!hecho[i]&&(m<0||q[i].y0<q[m].y0))m=i;
    hecho[m]=1;out.push(q[m]);antes[m].forEach(function(t){falta[t]--});
  }
  return out;
}
/* los sólidos de las paredes de un nivel, cortadas a la altura hc */
function casaMuros(q,n,hc){
  var t=n.gw,lin={},vid=[],col=[CASA_C.tapa,CASA_C.cara,CASA_C.lado,CASA_C.filo],op=CASA.muro==="c"?.34:0;
  function trozo(w,s0,s1,z0,z1,e0,e1){
    if(z1-z0<.01||s1-s0<.01)return;
    var ux=(w.b[0]-w.a[0])/w.L,uy=(w.b[1]-w.a[1])/w.L,h_=Math.abs(uy)<.02,v=Math.abs(ux)<.02,c,a,b,k;
    a=s0-e0;b=s1+e1;
    if(h_||v){
      c=h_?w.a[1]:w.a[0];
      var p=(h_?w.a[0]:w.a[1])+(h_?ux:uy)*a,r=(h_?w.a[0]:w.a[1])+(h_?ux:uy)*b;
      k=(h_?"h":"v")+"|"+c.toFixed(2)+"|"+z0.toFixed(2)+"|"+z1.toFixed(2);
      (lin[k]=lin[k]||{h:h_,c:c,z0:z0,z1:z1,l:[]}).l.push([Math.min(p,r),Math.max(p,r)]);
    }else{
      var nx=-uy*t/2,ny=ux*t/2,P0=[w.a[0]+ux*a,w.a[1]+uy*a],P1=[w.a[0]+ux*b,w.a[1]+uy*b];
      casaSolido(q,[[P0[0]+nx,P0[1]+ny],[P1[0]+nx,P1[1]+ny],[P1[0]-nx,P1[1]-ny],[P0[0]-nx,P0[1]-ny]],z0,z1,col,op);
    }
  }
  function acostada(w){return Math.abs(w.b[0]-w.a[0])>Math.abs(w.b[1]-w.a[1])}
  /* en una esquina manda la pared acostada (se alarga media pared); la parada se recorta hasta ella */
  function hayOtra(p){return n.walls.some(function(o){return acostada(o)&&Math.abs(p[1]-o.a[1])<.03&&p[0]>=Math.min(o.a[0],o.b[0])-.03&&p[0]<=Math.max(o.a[0],o.b[0])+.03})}
  n.walls.forEach(function(w){
    var ab=w.ab.filter(function(a){return a.z0<hc}).sort(function(a,b){return a.s0-b.s0}),s=0,hz=acostada(w),
        p0=hz?t/2:(hayOtra(w.a)?-t/2:0),e=hz?t/2:(hayOtra(w.b)?-t/2:0);
    ab.forEach(function(a){
      trozo(w,s,a.s0,0,hc,s===0?p0:0,0);
      trozo(w,a.s0,a.s1,0,a.z0,0,0);
      if(!a.ar)trozo(w,a.s0,a.s1,a.z1,hc,0,0);
      else for(var j=0,N=10;j<N;j++){      // sobre un arco, la pared va en rebanadas que siguen la curva
        var u0=j/N,u1=(j+1)/N,zz=cArcoZ(a,(u0+u1)/2);
        trozo(w,a.s0+(a.s1-a.s0)*u0,a.s0+(a.s1-a.s0)*u1,Math.min(zz,hc),hc,0,0);
      }
      if(!a.door)vid.push({w:w,a:a});
      s=a.s1;
    });
    trozo(w,s,w.L,0,hc,s===0?p0:0,e);
  });
  Object.keys(lin).forEach(function(k){
    var o=lin[k],l=o.l.sort(function(a,b){return a[0]-b[0]}),m=[];
    l.forEach(function(x){var u=m[m.length-1];if(u&&x[0]<=u[1]+.02)u[1]=Math.max(u[1],x[1]);else m.push([x[0],x[1]])});
    m.forEach(function(x){
      casaSolido(q,o.h?[[x[0],o.c-t/2],[x[1],o.c-t/2],[x[1],o.c+t/2],[x[0],o.c+t/2]]:[[o.c-t/2,x[0]],[o.c+t/2,x[0]],[o.c+t/2,x[1]],[o.c-t/2,x[1]]],o.z0,o.z1,col,op);
    });
  });
  (n.cols||[]).forEach(function(p){var h_=n.cl/2;casaSolido(q,[[p[0]-h_,p[1]-h_],[p[0]+h_,p[1]-h_],[p[0]+h_,p[1]+h_],[p[0]-h_,p[1]+h_]],0,hc,["#8d97b3","#a7b0c6","#7f89a6",CASA_C.filo],op)});
  /* el vidrio de las ventanas, en el centro de la pared */
  vid.forEach(function(v){
    var w=v.w,a=v.a,ux=(w.b[0]-w.a[0])/w.L,uy=(w.b[1]-w.a[1])/w.L,z1=Math.min(a.z1,hc),z0=Math.min(a.z0,hc);
    var p=[w.a[0]+ux*a.s0,w.a[1]+uy*a.s0],r=[w.a[0]+ux*a.s1,w.a[1]+uy*a.s1],c=[CASA_C.vidrio,CASA_C.vidrio,CASA_C.vidrio,"#3b8ab5"];
    var nx=-uy*.015,ny=ux*.015;
    if(a.k==="b"){
      /* desayunador: sin vidrio, con la losa de la barra encima de la media pared */
      var wx=-uy*a.sd,wy=ux*a.sd,h0=t/2,h1=t/2+a.ov,zb=a.z0;
      if(zb<=hc+.001)casaSolido(q,[[p[0]-wx*h0,p[1]-wy*h0],[r[0]-wx*h0,r[1]-wy*h0],[r[0]+wx*h1,r[1]+wy*h1],[p[0]+wx*h1,p[1]+wy*h1]],Math.max(0,zb-.06),zb,["#e4c89a","#cfae78","#b9955f","#8a6d3b"]);
      return;
    }
    if(a.k==="m")c=["#9aa4b2","#9aa4b2","#9aa4b2","#4d586b"];
    casaSolido(q,[[p[0]+nx,p[1]+ny],[r[0]+nx,r[1]+ny],[r[0]-nx,r[1]-ny],[p[0]-nx,p[1]-ny]],z0,z1>z0+.01?z1:z0+.03,c,a.k==="m"||a.k==="l"?.45:0);
  });
}
function casaPlanta(g,D,P,n,base){
  var hc=CASA.muro==="b"?1.15:n.ht,q=[],k=D.niv.indexOf(n);
  n.rooms.forEach(function(r){casaPol(g,r.pts.map(function(p){return casaP(P,base,p[0],p[1],0)}),r.ex?CASA_C.fuera:CASA_C.cuarto,r.ex?GRN:"#b9c2e8",1)});
  if(k>0){
    var ab=D.niv[k-1];
    ab.stairs.forEach(function(s){
      if(s.llega)return;
      var dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy)||1,t=grCalc(ab.ht+ab.losa,L,ab.losa,ab.hmin,0).cubre/L;
      var a=[s.p0[0]+dx*t,s.p0[1]+dy*t],nx=-dy/L*s.an/2,ny=dx/L*s.an/2;
      casaPol(g,[[a[0]+nx,a[1]+ny],[s.p1[0]+nx,s.p1[1]+ny],[s.p1[0]-nx,s.p1[1]-ny],[a[0]-nx,a[1]-ny]].map(function(p){return casaP(P,base,p[0],p[1],0)}),"#c3c9e6",CASA_C.filo,1.2,{"stroke-dasharray":"6 4"});
    });
  }
  casaMuros(q,n,hc);
  n.objs.forEach(function(o){
    var z0=Math.min(o.az,hc),z1=Math.min(o.az+o.h,hc);
    if(o.az>=hc-.02)return;
    casaSolido(q,o.c,z0,Math.max(z1,z0+.02),[CASA_C.mue[0],CASA_C.mue[1],CASA_C.mue[2],CASA_C.mue[3]]);
  });
  n.stairs.forEach(function(s){
    if(s.llega)return;
    var dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy*s.an/2,ny=ux*s.an/2;
    var H=n.ht+n.losa,N=grCalc(H,L,n.losa,n.hmin,0).n,k,h_=L/(N-1);
    for(k=0;k<N-1;k++){
      var a=[s.p0[0]+ux*h_*k,s.p0[1]+uy*h_*k],b=[s.p0[0]+ux*h_*(k+1),s.p0[1]+uy*h_*(k+1)];
      casaSolido(q,[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],0,(k+1)/N*hc,["#fdfdfd","#eceef6","#dadeee",CASA_C.filo]);
    }
  });
  casaOrden(q,P).forEach(function(s){casaPintaSolido(g,P,base,s)});
  n.rooms.forEach(function(r){
    if(!r.n)return;
    var c=casaP(P,base,(r.bb.x0+r.bb.x1)/2,(r.bb.y0+r.bb.y1)/2,0);
    casaCabe(g,c[0],c[1]+6,r.n,Math.max(70,(r.bb.x1-r.bb.x0)*P.sc*.95),21,{halo:4});
  });
}
/* las caras del techo: puntos [x, y, z] con z medido desde el alto de las paredes del último nivel.
   muro = la pared que sube hasta el techo (en la casa de muñecas solo se ven la del frente y la derecha) */
function casaCarasTecho(D){
  var R=D.techo,n=D.top,al=R.al,out=[],x0=R.x0-al,x1=R.x1+al,y0=R.y0-al,y1=R.y1+al;
  function V(x,y){return[x,y,R.f==="t"?0:casaZAguas(R,x,y)-R.base]}
  function cara(p,fill,col){out.push({p:p,fill:fill,col:col||CASA_C.techoF})}
  function agua(a,b,c,d){out.push({p:[a,b,c,d],fill:CASA_C.techo,col:CASA_C.techoF,rayas:true})}
  function orden(a,b){return a.bb.y0-b.bb.y0||a.bb.x0-b.bb.x0}
  function cuarto(r){
    var b=r.bb,xs=[b.x0,b.x1],ys=[b.y0,b.y1],i,j;
    if(r.tk>=2){if(r.tk===3||r.td===1)xs=[b.x0,(b.x0+b.x1)/2,b.x1];if(r.tk===3||r.td!==1)ys=[b.y0,(b.y0+b.y1)/2,b.y1]}
    for(j=0;j+1<ys.length;j++)for(i=0;i+1<xs.length;i++)
      cara([[xs[i],ys[j]],[xs[i+1],ys[j]],[xs[i+1],ys[j+1]],[xs[i],ys[j+1]]].map(function(q){return[q[0],q[1],casaZCuarto(r,q[0],q[1])-n.ht]}),r.tk?CASA_C.techo:"#d9dce6",r.tk?CASA_C.techoF:CASA_C.filo);
  }
  if(R.f==="r"){n.rooms.filter(function(r){return!r.ex}).sort(orden).forEach(cuarto);return out}
  /* los de aparte que quedan al fondo se pintan antes que el corrido; los de adelante, después */
  var atras=[],delante=[];
  (R.ap||[]).slice().sort(orden).forEach(function(r){(r.bb.y0+r.bb.y1<R.y0+R.y1?atras:delante).push(r)});
  atras.forEach(cuarto);
  if(R.f==="t"){cara([[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0]],"#d9dce6",CASA_C.filo);delante.forEach(cuarto);return out}
  var mid=R.cum==="v"?R.cr:null,mys=R.cum==="h"?R.cr:null;
  function muro(lado,a,b,m){var p=[[a[0],a[1],0],V(a[0],a[1])];if(R.f==="2"&&m)p.push(V(m[0],m[1]));p.push(V(b[0],b[1]),[b[0],b[1],0]);out.push({p:p,fill:CASA_C.cara,col:CASA_C.filo,muro:lado})}
  muro("atras",[R.x0,R.y0],[R.x1,R.y0],mid!=null?[mid,R.y0]:null);
  muro("izq",[R.x0,R.y0],[R.x0,R.y1],mys!=null?[R.x0,mys]:null);
  muro("frente",[R.x0,R.y1],[R.x1,R.y1],mid!=null?[mid,R.y1]:null);
  muro("der",[R.x1,R.y1],[R.x1,R.y0],mys!=null?[R.x1,mys]:null);
  if(R.f==="1"){
    var a=R.bajo==="u"?[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]:(R.bajo==="d"?[[x1,y1],[x0,y1],[x0,y0],[x1,y0]]:(R.bajo==="l"?[[x0,y1],[x0,y0],[x1,y0],[x1,y1]]:[[x1,y0],[x1,y1],[x0,y1],[x0,y0]]));
    a=a.map(function(q){return V(q[0],q[1])});agua(a[0],a[1],a[2],a[3]);
  }else if(R.f==="2"){
    if(R.cum==="h"){
      var cm=R.cr;
      agua(V(x0,y0),V(x1,y0),V(x1,cm),V(x0,cm));agua(V(x0,y1),V(x1,y1),V(x1,cm),V(x0,cm));
    }else{
      var xm=R.cr;
      agua(V(x0,y0),V(x0,y1),V(xm,y1),V(xm,y0));agua(V(x1,y0),V(x1,y1),V(xm,y1),V(xm,y0));
    }
  }else{
    var W=x1-x0,L=y1-y0,m=Math.min(W,L)/2,c1=W>=L?V(x0+m,(y0+y1)/2):V((x0+x1)/2,y0+m),c2=W>=L?V(x1-m,(y0+y1)/2):V((x0+x1)/2,y1-m);
    if(W>=L){
      cara([V(x0,y0),V(x1,y0),c2,c1],CASA_C.techo);cara([V(x0,y0),c1,V(x0,y1)],CASA_C.techoL);
      cara([V(x1,y0),V(x1,y1),c2],CASA_C.techoL);cara([V(x0,y1),V(x1,y1),c2,c1],CASA_C.techo);
    }else{
      cara([V(x0,y0),V(x1,y0),c1],CASA_C.techoL);cara([V(x0,y0),c1,c2,V(x0,y1)],CASA_C.techo);
      cara([V(x1,y0),V(x1,y1),c2,c1],CASA_C.techo);cara([V(x0,y1),V(x1,y1),c2],CASA_C.techoL);
    }
  }
  delante.forEach(cuarto);
  return out;
}
/* el techo, levantado encima del último nivel */
function casaTechoPisos(g,D,P,base){
  var R=D.techo,x0=R.x0-R.al,x1=R.x1+R.al,y0=R.y0-R.al,y1=R.y1+R.al;
  function pr(p){return casaP(P,base,p[0],p[1],p[2])}
  var caras=casaCarasTecho(D);
  (D.alas||[]).forEach(function(a){casaCarasAla(a).forEach(function(c){if(!c.borde)caras.push({p:c.p.map(function(p){return[p[0],p[1],p[2]-a.r.ht]}),fill:c.fill,col:c.col,muro:c.muro,rayas:c.rayas})})});
  caras.forEach(function(c){
    if(c.muro&&c.muro!=="frente"&&c.muro!=="der")return;
    casaPol(g,c.p.map(pr),c.fill,c.col,c.muro?1:1.4);
    if(c.rayas){            // las láminas: rayas de la orilla baja a la alta
      var a=c.p[0],b=c.p[1],cc=c.p[2],d=c.p[3],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(2,Math.round(L/.45)),i;
      for(i=1;i<m;i++){
        var t=i/m,p=pr([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]),r=pr([d[0]+(cc[0]-d[0])*t,d[1]+(cc[1]-d[1])*t,d[2]+(cc[2]-d[2])*t]);
        casaLin(g,p[0],p[1],r[0],r[1],CASA_C.techoL,1.1);
      }
    }
  });
  if(R.f==="t"&&R.dicho){
    var q=[],e=.14,col=["#c8cddb","#e8eaf2","#dadeea",CASA_C.filo];
    casaSolido(q,[[x0,y0],[x1,y0],[x1,y0+e],[x0,y0+e]],0,.9,col);casaSolido(q,[[x0,y0+e],[x0+e,y0+e],[x0+e,y1-e],[x0,y1-e]],0,.9,col);
    casaSolido(q,[[x1-e,y0+e],[x1,y0+e],[x1,y1-e],[x1-e,y1-e]],0,.9,col);casaSolido(q,[[x0,y1-e],[x1,y1-e],[x1,y1],[x0,y1]],0,.9,col);
    casaOrden(q,P).forEach(function(s){casaPintaSolido(g,P,base,s)});
  }
}
function casaPisos(D){
  var P=casaProy(D),hc=CASA.muro,y=96,bloques=[],R=D.techo;
  var hondo=CASA_OY*P.L*P.sc;
  var sube=R.f==="t"?(R.dicho?.9:0):(R.f==="r"?1.2:R.p*Math.max(R.x1-R.x0,R.y1-R.y0)/(R.f==="1"?1:2));
  (R.ap||[]).forEach(function(r){sube=Math.max(sube,r.hb-D.top.ht)});
  (D.alas||[]).forEach(function(a){sube=Math.max(sube,a.r.hb-a.r.ht)});
  var th=hondo+sube*P.sc+110;
  bloques.push({k:"techo",y:y,base:y+th-18,h:th});y+=th;
  D.niv.slice().reverse().forEach(function(n){
    var bh=hondo+(hc==="b"?1.15:n.ht)*P.sc+78;
    bloques.push({k:"niv",n:n,y:y,base:y+bh-16,h:bh});y+=bh;
  });
  return{w:CASA_W,h:Math.round(y+30),draw:function(g){
    casaTx(g,CASA_W/2,54,"Casa completa, piso por piso",{size:34,anchor:"middle",cls:"hand"});
    bloques.forEach(function(b){
      casaLin(g,30,b.y,CASA_W-30,b.y,RULE,1.4);
      if(b.k==="techo"){
        casaTx(g,40,b.y+32,"Techo",{size:27,cls:"hand"});
        casaTx(g,40,b.y+58,casaTechoTxt(D),{size:19,op:.85});
        casaTechoPisos(g,D,P,b.base);
      }else{
        casaTx(g,40,b.y+32,b.n.n,{size:27,cls:"hand"});
        casaTx(g,CASA_W-40,b.y+32,"piso "+casaZTxt(b.n.z)+" · alto "+lenTextM(b.n.ht),{size:19,anchor:"end",op:.85});
        casaPlanta(g,D,P,b.n,b.base);
      }
    });
  }};
}

/* ---------- 2) cortes ---------- */
/* eje "a": corte de lado (x fija, se mira hacia la derecha); "b": corte de frente (y fija, se mira hacia el fondo) */
function casaEje(eje,c){return eje==="a"?function(p){return[p[1],p[0]-c]}:function(p){return[p[0],c-p[1]]}}
/* dónde cortar si no se ha dicho: por donde pasan más gradas (pesan más las de abajo), sin caer encima de una pared */
function casaCorteAuto(D,eje){
  var k=eje==="a"?0:1,L=[];
  D.niv.forEach(function(n,i){n.stairs.forEach(function(s){
    if(s.llega)return;
    var lo=Math.min(s.p0[k],s.p1[k]),hi=Math.max(s.p0[k],s.p1[k]);
    if(hi-lo<s.an){var m=(lo+hi)/2;lo=m-s.an/2;hi=m+s.an/2}
    L.push({lo:lo+.05,hi:hi-.05,v:(i>=D.g?100-i:10-i)});
  })});
  var c=eje==="a"?(D.bb.x0+D.bb.x1)/2:(D.bb.y0+D.bb.y1)/2,mejor=0;
  L.forEach(function(q){
    var x=q.lo,dentro=L.filter(function(r){return x>=r.lo-1e-6&&x<=r.hi+1e-6}),v=0,hi=1e9;
    dentro.forEach(function(r){v+=r.v;hi=Math.min(hi,r.hi)});
    if(v>mejor){mejor=v;c=(x+hi)/2}
  });
  return casaLibre(D,eje,c);
}
function casaLibre(D,eje,c){
  var k=eje==="a"?0:1,pasos=0,choca=true;
  while(choca&&pasos++<8){
    choca=false;
    D.niv.forEach(function(n){n.walls.forEach(function(w){
      if(Math.abs(w.a[k]-w.b[k])<.05&&Math.abs(w.a[k]-c)<n.gw/2+.04){c=w.a[k]+n.gw/2+.12;choca=true}
    })});
  }
  return c;
}
/* los tramos [u0,u1] donde el corte pasa por dentro de un polígono */
function casaTramos(pts,T){
  var us=[],n=pts.length,i,a,b;
  for(i=0;i<n;i++){
    a=T(pts[i]);b=T(pts[(i+1)%n]);
    if((a[1]<=0)!==(b[1]<=0))us.push(a[0]+(b[0]-a[0])*(-a[1])/(b[1]-a[1]));
  }
  us.sort(function(x,y){return x-y});
  var out=[];for(i=0;i+1<us.length;i+=2)out.push([us[i],us[i+1]]);
  return out;
}
function casaUne(l,hueco){
  var m=[];
  l.slice().sort(function(a,b){return a[0]-b[0]}).forEach(function(x){var u=m[m.length-1];if(u&&x[0]<=u[1]+hueco)u[1]=Math.max(u[1],x[1]);else m.push([x[0],x[1]])});
  return m;
}
function casaQuita(l,q){
  var out=[];
  l.forEach(function(x){
    var partes=[x];
    q.forEach(function(h_){
      var s=[];partes.forEach(function(p){
        if(h_[1]<=p[0]||h_[0]>=p[1]){s.push(p);return}
        if(h_[0]>p[0]+.01)s.push([p[0],h_[0]]);if(h_[1]<p[1]-.01)s.push([h_[1],p[1]]);
      });partes=s;
    });
    out=out.concat(partes);
  });
  return out;
}
/* el hueco que las gradas de este nivel piden en la losa de arriba, si el corte pasa por ellas */
function casaHueco(n,T){
  var out=[],H=n.ht+n.losa;
  n.stairs.forEach(function(s){
    var a=T(s.p0),b=T(s.p1),L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,g=grCalc(H,L,n.losa,n.hmin,0),t=g.cubre/L;
    var c=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],nx=-(b[1]-a[1])/L*s.an/2,ny=(b[0]-a[0])/L*s.an/2;
    casaTramos([[c[0]+nx,c[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[c[0]-nx,c[1]-ny]],function(p){return p}).forEach(function(x){out.push(x)});
  });
  n.vanos.forEach(function(v){casaTramos(v,T)});
  return out;
}
function casaCorte(D,eje,c,num){
  if(c==null)c=casaCorteAuto(D,eje);
  var T=casaEje(eje,c),R=D.techo,n0=D.niv[0],top=D.top;
  /* límites a lo largo del corte */
  var us=[],u0,u1;
  D.niv.forEach(function(n){n.walls.forEach(function(w){us.push(T(w.a)[0],T(w.b)[0])})});
  u0=Math.min.apply(0,us)-n0.gw/2;u1=Math.max.apply(0,us)+n0.gw/2;
  var al=R.f==="r"?0:R.al;
  var U0=u0-al-.15,U1=u1+al+.15;
  function xy(u){return eje==="a"?[c,u]:[u,c]}
  function aparte(p){var q=null;(R.ap||[]).forEach(function(r){if(!q&&rmIn(r.pts,p[0],p[1]))q=r});return q}
  function dentro(u){var p=xy(u);return!!aparte(p)||p[0]>=R.x0-al-.01&&p[0]<=R.x1+al+.01&&p[1]>=R.y0-al-.01&&p[1]<=R.y1+al+.01}
  /* alto del techo a lo largo del corte, sobre el último nivel */
  function zTecho(u){
    var p=xy(u),q=aparte(p);
    if(q)return top.z+casaZCuarto(q,p[0],p[1]);
    if(R.f==="t")return R.base;
    if(R.f==="r"){var z=null;top.rooms.forEach(function(r){if(!r.ex&&z==null&&rmIn(r.pts,p[0],p[1]))z=top.z+casaZCuarto(r,p[0],p[1])});
      if(z==null)top.rooms.forEach(function(r){if(!r.ex&&z==null&&p[0]>=r.bb.x0-.1&&p[0]<=r.bb.x1+.1&&p[1]>=r.bb.y0-.1&&p[1]<=r.bb.y1+.1)z=top.z+casaZCuarto(r,clamp(p[0],r.bb.x0,r.bb.x1),clamp(p[1],r.bb.y0,r.bb.y1))});
      return z==null?R.base:z}
    return casaZAguas(R,p[0],p[1]);
  }
  var cruza=eje==="a"?(c>=R.x0-al&&c<=R.x1+al):(c>=R.y0-al&&c<=R.y1+al);
  var techoU=cruza?(eje==="a"?[R.y0-al,R.y1+al]:[R.x0-al,R.x1+al]):null,zmax=top.z+top.ht+top.losa,i;
  (R.ap||[]).forEach(function(r){var b=r.bb,k=eje==="a"?[b.x0,b.x1,b.y0,b.y1]:[b.y0,b.y1,b.x0,b.x1];
    if(c>=k[0]&&c<=k[1])techoU=techoU?[Math.min(techoU[0],k[2]),Math.max(techoU[1],k[3])]:[k[2],k[3]]});
  if(techoU)for(i=0;i<=40;i++)zmax=Math.max(zmax,zTecho(techoU[0]+(techoU[1]-techoU[0])*i/40));
  if(R.f==="t"&&R.dicho)zmax=R.base+top.losa+1;
  (D.alas||[]).forEach(function(a){zmax=Math.max(zmax,a.n.z+a.r.hb)});
  var Z0=Math.min(n0.z-.45,-casaNPT()-.4),Z1=zmax+.25;
  var ML=150,MR=125,sc=Math.min(150,(CASA_W-ML-MR)/(U1-U0)),arriba=130;
  var W=CASA_W,alto=arriba+(Z1-Z0)*sc,H=Math.round(alto+330);
  var X=function(u){return ML+(u-U0)*sc},Y=function(z){return arriba+(Z1-z)*sc};
  function rect(g,a,b,za,zb,fill,col,w){if(b-a<=0||zb-za<=0)return;casaRect(g,X(a),Y(zb),(b-a)*sc,(zb-za)*sc,fill,col,w)}
  function draw(g){
    casaTx(g,W/2,54,(num?"Corte "+num+" · ":"Corte ")+(eje==="a"?"de lado":"de frente"),{size:34,anchor:"middle",cls:"hand"});
    casaTx(g,W/2,82,"Lo oscuro es lo que el corte parte; lo claro, lo que se ve detrás",{size:18,anchor:"middle",op:.75});
    /* terreno */
    var suelo=-casaNPT();
    casaRect(g,20,Y(suelo),W-40,Y(Z0)-Y(suelo),CASA_C.tierra,"none",0);
    /* el aire de cada cuarto (tapa la tierra en el sótano) */
    D.niv.forEach(function(n,k){
      n.rooms.forEach(function(r){
        if(r.ex)return;
        casaTramos(r.pts,T).forEach(function(s){
          if(n===top&&R.f!=="t"){
            var pts=[[X(s[0]),Y(n.z)]],j,u;
            for(j=0;j<=24;j++){u=s[0]+(s[1]-s[0])*j/24;pts.push([X(u),Y(zTecho(u))])}
            pts.push([X(s[1]),Y(n.z)]);casaPol(g,pts,"#fff","none",0);
          }else rect(g,s[0],s[1],n.z,n.z+r.ht,"#fff");
        });
      });
    });
    casaLin(g,20,Y(suelo),X(u0),Y(suelo),"#8a764a",2);casaLin(g,X(u1),Y(suelo),W-20,Y(suelo),"#8a764a",2);
    casaTx(g,W-24,Y(suelo)+22,"terreno"+(casaNPT()>.15?" "+casaZTxt(suelo):""),{size:17,anchor:"end",fill:"#8a764a"});
    D.niv.forEach(function(n,k){casaCorteNivel(g,D,n,k,T,X,Y,sc,zTecho)});
    /* losas */
    D.niv.forEach(function(n,k){
      var aqui=[];n.rooms.forEach(function(r){casaTramos(r.pts,T).forEach(function(s){aqui.push(s)})});
      aqui=casaUne(aqui,n.gw*1.6).map(function(s){return[s[0]-n.gw/2,s[1]+n.gw/2]});
      if(k===0&&Math.abs(n.z)<.01&&casaNPT()>.15)casaZocalo(g,n,T,rect);
      if(k===0)aqui.forEach(function(s){rect(g,s[0],s[1],n.z-.12,n.z,CASA_C.losa,CASA_C.filo,1)});
      else{
        var abajo=D.niv[k-1],de=[];abajo.rooms.forEach(function(r){if(!r.ex&&!r.ala)casaTramos(r.pts,T).forEach(function(s){de.push(s)})});
        var todo=casaUne(aqui.concat(casaUne(de,n.gw*1.6).map(function(s){return[s[0]-n.gw/2,s[1]+n.gw/2]})),.05),hueco=casaHueco(abajo,T);
        casaQuita(todo,hueco).forEach(function(s){rect(g,s[0],s[1],n.z-abajo.losa,n.z,CASA_C.losa,CASA_C.filo,1.1)});
        casaUne(hueco,.02).forEach(function(s){
          casaLin(g,X(s[0]),Y(n.z),X(s[1]),Y(n.z),RED,1.4,"6 5");
          casaCabe(g,(X(s[0])+X(s[1]))/2,Y(n.z-abajo.losa/2)+6,"vano "+lenTextM(s[1]-s[0]),Math.max(90,(s[1]-s[0])*sc),17,{fill:RED,halo:3});
        });
      }
    });
    /* el techo de las alas que el corte atraviesa */
    (D.alas||[]).forEach(function(a){
      casaTramos(a.r.pts,T).forEach(function(s){
        var al=.3,u0=s[0]-a.n.gw/2-al,u1=s[1]+a.n.gw/2+al,pts=[],i,u,p;
        for(i=0;i<=24;i++){u=u0+(u1-u0)*i/24;p=eje==="a"?[c,u]:[u,c];pts.push([X(u),Y(a.n.z+casaZAla(a.r,p[0],p[1]))])}
        casaPol(g,[[X(s[0]),Y(a.n.z+a.r.ht)]].concat(pts.slice(2,-2),[[X(s[1]),Y(a.n.z+a.r.ht)]]),"#fff","none",0);
        for(i=1;i<pts.length;i++)casaLin(g,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],CASA_C.techoF,4);
      });
    });
    if(techoU){
      if(R.f==="t"){
        var tu=[];top.rooms.forEach(function(r){if(!r.ex)casaTramos(r.pts,T).forEach(function(s){tu.push(s)})});
        casaUne(tu,top.gw*1.6).forEach(function(s){
          var a=s[0]-top.gw/2-al,b=s[1]+top.gw/2+al;
          rect(g,a,b,R.base,R.base+top.losa,CASA_C.losa,CASA_C.filo,1.1);
          if(R.dicho){rect(g,a,a+.14,R.base+top.losa,R.base+top.losa+.9,CASA_C.losa,CASA_C.filo,1);rect(g,b-.14,b,R.base+top.losa,R.base+top.losa+.9,CASA_C.losa,CASA_C.filo,1)}
        });
      }else{
        var lin=[],tramos=[lin],antes=null,j,u;      // cada techo, su propia línea
        for(j=0;j<=80;j++){
          u=techoU[0]+(techoU[1]-techoU[0])*j/80;
          if(!dentro(u)){antes=null;continue}
          var de=aparte(xy(u))||R;
          if(de!==antes){if(lin.length){lin=[];tramos.push(lin)}antes=de}
          lin.push([X(u),Y(zTecho(u))]);
        }
        var gordo=Math.max(6,.07*sc);
        tramos.forEach(function(l){if(l.length>1)casaPol(g,l.concat(l.slice().reverse().map(function(p){return[p[0],p[1]-gordo]})),CASA_C.techo,CASA_C.techoF,1.6)});
      }
    }
    /* niveles a la izquierda, altos a la derecha, largo abajo */
    D.niv.forEach(function(n,k){
      casaLin(g,30,Y(n.z),X(u0)-4,Y(n.z),INK,.9,"5 5");
      casaPol(g,[[44,Y(n.z)],[37,Y(n.z)-11],[51,Y(n.z)-11]],INK,"none",0);
      casaTx(g,58,Y(n.z)-6,casaZTxt(n.z),{size:18});
      casaTx(g,30,Y(n.z+n.ht/2),n.n,{size:22,cls:"hand"});
      var xd=X(u1)+Math.max(30,al*sc+16);
      casaLin(g,xd,Y(n.z),xd,Y(n.z+n.ht),INK,1.1);casaLin(g,xd-6,Y(n.z),xd+6,Y(n.z),INK,1.1);casaLin(g,xd-6,Y(n.z+n.ht),xd+6,Y(n.z+n.ht),INK,1.1);
      casaTx(g,xd+9,Y(n.z+n.ht/2)+6,lenTextM(n.ht),{size:18});
    });
    var yb=alto+26;
    casaLin(g,X(u0),yb,X(u1),yb,INK,1.1);casaLin(g,X(u0),yb-7,X(u0),yb+7,INK,1.1);casaLin(g,X(u1),yb-7,X(u1),yb+7,INK,1.1);
    casaTx(g,(X(u0)+X(u1))/2,yb+22,lenTextM(u1-u0),{size:20,anchor:"middle"});
    casaTx(g,X(u0),yb+44,eje==="a"?"◄ Fondo":"◄ Izquierda",{size:20,cls:"hand"});
    casaTx(g,X(u1),yb+44,eje==="a"?"Frente ►":"Derecha ►",{size:20,anchor:"end",cls:"hand"});
    casaGuia(g,D,eje,c,W/2,yb+58,190);
  }
  return{w:W,h:H,draw:draw,c:c};
}
/* un nivel en el corte: lo que se ve detrás y luego lo que el plano de corte parte */
function casaCorteNivel(g,D,n,k,T,X,Y,sc,zTecho){
  var t=n.gw,top=n===D.top,R=D.techo,paralelas=[],detras=[];
  if(n.z<-.1&&!n.rooms.some(function(r){return casaTramos(r.pts,T).length})){
    var us=[],atras=false;
    n.walls.forEach(function(w){var a=T(w.a),b=T(w.b);us.push(a[0],b[0]);if(a[1]>0||b[1]>0)atras=true});
    if(us.length){
      var u0=Math.min.apply(0,us),u1=Math.max.apply(0,us);
      casaPol(g,[[X(u0),Y(n.z+n.ht)],[X(u1),Y(n.z+n.ht)],[X(u1),Y(n.z)],[X(u0),Y(n.z)]],"none",CASA_C.filo,1.4,{"stroke-dasharray":"7 6"});
      casaCabe(g,(X(u0)+X(u1))/2,Y(n.z+n.ht/2),n.n+(atras?" está más atrás de este corte":" queda de este lado del corte"),(u1-u0)*sc,21,{});
    }
    return;
  }
  n.walls.forEach(function(w){
    var a=T(w.a),b=T(w.b);
    if(Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0])&&(a[1]+b[1])/2>t/2)paralelas.push({w:w,u0:Math.min(a[0],b[0]),u1:Math.max(a[0],b[0]),d:(a[1]+b[1])/2,a:a,b:b});
  });
  function tapado(u,d){return paralelas.some(function(p){return p.d<d-t&&u>p.u0-.02&&u<p.u1+.02&&!p.w.ab.some(function(o){
    var ua=p.a[0]+(p.b[0]-p.a[0])*o.s0/p.w.L,ub=p.a[0]+(p.b[0]-p.a[0])*o.s1/p.w.L;return o.k==="h"&&u>Math.min(ua,ub)&&u<Math.max(ua,ub)})})}
  /* puertas y ventanas de las paredes del fondo */
  paralelas.forEach(function(p){
    p.w.ab.forEach(function(o){
      var ua=p.a[0]+(p.b[0]-p.a[0])*o.s0/p.w.L,ub=p.a[0]+(p.b[0]-p.a[0])*o.s1/p.w.L,lo=Math.min(ua,ub),hi=Math.max(ua,ub);
      if(tapado((lo+hi)/2,p.d))return;
      detras.push({d:p.d,f:function(){
        var za=n.z+o.z0,zb=n.z+Math.min(o.z1,n.ht);
        var fl_=o.door||o.k==="b"?(o.k==="h"||o.k==="b"?"#f4f4f6":"#f7ecdf"):o.k==="m"?"#e4e8ee":"#e5f4fc",st_=o.door?DOORC:o.k==="b"?"#8a6d3b":"#3b8ab5";
        if(o.ar)cArcoPoli(g,X,Y,lo,hi,za,o,o.z1-o.z0,[fl_,st_,1.4],zb);
        else casaRect(g,X(lo),Y(zb),(hi-lo)*sc,(zb-za)*sc,fl_,st_,1.4);
        if(o.k==="b")casaRect(g,X(lo)-2,Y(za),(hi-lo)*sc+4,Math.max(3,.06*sc),"#d9c7a3","#8a6d3b",1);
        else if(o.k==="l"||o.k==="m")for(var zz=za+(o.k==="l"?.12:.2);zz<zb-.02;zz+=o.k==="l"?.12:.2)casaLin(g,X(lo),Y(zz),X(hi),Y(zz),"#5b6b80",1);
        else if(!o.door){casaLin(g,X((lo+hi)/2),Y(zb),X((lo+hi)/2),Y(za),"#3b8ab5",1)}
        else if(o.k==="d")casaLin(g,X(hi)-7,Y(n.z+1),X(hi)-13,Y(n.z+1),DOORC,2.4);
        else if(o.k==="g")for(var pz=1;pz<4;pz++)casaLin(g,X(lo),Y(za+(zb-za)*pz/4),X(hi),Y(za+(zb-za)*pz/4),DOORC,1);
      }});
    });
  });
  /* muebles que quedan detrás del corte */
  n.objs.forEach(function(o){
    var q=o.c.map(T),lo=1e9,hi=-1e9,d0=1e9,d1=-1e9;
    q.forEach(function(p){lo=Math.min(lo,p[0]);hi=Math.max(hi,p[0]);d0=Math.min(d0,p[1]);d1=Math.max(d1,p[1])});
    if(d1<0||tapado((lo+hi)/2,Math.max(0,d0)))return;
    detras.push({d:Math.max(0,d0),f:function(){
      var z1=Math.min(o.az+o.h,n.ht);
      casaRect(g,X(lo),Y(n.z+z1),(hi-lo)*sc,Math.max(2,(z1-o.az)*sc),d0<=0?CASA_C.mue[1]:CASA_C.mue[0],CASA_C.mue[3],1.2);
    }});
  });
  /* gradas: de perfil si corren a lo largo del corte; si no, de frente */
  n.stairs.forEach(function(s){
    if(s.llega)return;
    var a=T(s.p0),b=T(s.p1),H=n.ht+n.losa,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,N=grCalc(H,L,n.losa,n.hmin,0).n,cs=H/N,i;
    var perfil=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]),d0=Math.min(a[1],b[1])-(perfil?s.an/2:0),d1=Math.max(a[1],b[1])+(perfil?s.an/2:0);
    if(d1<0)return;
    var parte=d0<=0;
    detras.push({d:Math.max(0,d0),f:function(){
      if(perfil){
        var h_=(b[0]-a[0])/(N-1),pts=[[X(a[0]),Y(n.z)]];
        for(i=0;i<N-1;i++){pts.push([X(a[0]+h_*i),Y(n.z+cs*(i+1))],[X(a[0]+h_*(i+1)),Y(n.z+cs*(i+1))])}
        pts.push([X(b[0]),Y(n.z+H)],[X(b[0]),Y(n.z+H-cs-.16)],[X(a[0]+h_),Y(n.z)]);
        casaPol(g,pts,parte?"#c5cae4":"#eef0fa",CASA_C.filo,parte?1.8:1.1);
      }else{
        var lo=Math.min(a[0],b[0])-s.an/2,hi=lo+s.an;
        casaRect(g,X(lo),Y(n.z+H),(hi-lo)*sc,H*sc,"#eef0fa",CASA_C.filo,1.1);
        for(i=1;i<N;i++)casaLin(g,X(lo),Y(n.z+cs*i),X(hi),Y(n.z+cs*i),CASA_C.filo,1);
      }
    }});
  });
  detras.sort(function(a,b){return b.d-a.d}).forEach(function(x){x.f()});
  /* nombres de los cuartos */
  n.rooms.forEach(function(r){
    casaTramos(r.pts,T).forEach(function(s){
      if(r.n&&s[1]-s[0]>.5)casaCabe(g,(X(s[0])+X(s[1]))/2,Y(n.z+n.ht)+28,r.n,(s[1]-s[0])*sc-10,22,{halo:4});
      if(r.ex&&n.z>.5){       // balcón: baranda a las orillas
        [s[0],s[1]].forEach(function(u){casaLin(g,X(u),Y(n.z),X(u),Y(n.z+1),CASA_C.filo,2.4)});
        casaLin(g,X(s[0]),Y(n.z+1),X(s[1]),Y(n.z+1),CASA_C.filo,2);
      }
    });
  });
  /* paredes partidas por el corte */
  n.walls.forEach(function(w){
    var a=T(w.a),b=T(w.b);
    if((a[1]<=0)===(b[1]<=0))return;
    var f=-a[1]/(b[1]-a[1]),u=a[0]+(b[0]-a[0])*f,s=f*w.L,ex=true,p=[u,0];
    var ancho=Math.min(t/Math.max(.35,Math.abs(b[1]-a[1])/w.L),t*3);
    var alto=n.z+n.ht;
    if(top&&R.f!=="t")alto=Math.max(n.z+.9,zTecho(u));
    var interior=n.rooms.filter(function(r){return!r.ex});
    ex=!interior.some(function(r){return casaTramos(r.pts,T).some(function(q){return Math.abs(q[0]-u)<t||Math.abs(q[1]-u)<t})});
    if(ex&&n.rooms.length)alto=n.z+(n.z<-.1?n.ht:1);
    var cortes=w.ab.filter(function(o){return s>o.s0&&s<o.s1});
    var partes=[[n.z,alto]];
    cortes.forEach(function(o){partes=casaQuita(partes,[[n.z+o.z0,n.z+(o.ar?cArcoZ(o,(s-o.s0)/(o.s1-o.s0)):o.z1)]])});
    partes.forEach(function(q){if(q[1]-q[0]>.01)casaRect(g,X(u-ancho/2),Y(q[1]),ancho*sc,(q[1]-q[0])*sc,CASA_C.tapa,CASA_C.filo,1.2)});
    cortes.forEach(function(o){
      if(o.k==="b")casaRect(g,X(u-ancho/2)-3,Y(n.z+o.z0),ancho*sc+6,Math.max(3,.06*sc),"#d9c7a3","#8a6d3b",1);
      else if(!o.door){casaLin(g,X(u),Y(n.z+o.z0),X(u),Y(n.z+o.z1),o.k==="m"?"#4d586b":"#3b8ab5",3)}
      else casaLin(g,X(u),Y(n.z),X(u),Y(n.z+o.z1),DOORC,1.2,"4 5");
    });
  });
}
/* plantita que dice por dónde va el corte */
function casaGuia(g,D,eje,c,cx,y,alto){
  var n=D.niv[D.g],b=D.bb,sc=Math.min(alto/(b.y1-b.y0+.6),260/(b.x1-b.x0+.6)),x0=cx-(b.x0+b.x1)/2*sc,y0=y+16-b.y0*sc;
  var X=function(v){return x0+v*sc},Y=function(v){return y0+v*sc};
  n.walls.forEach(function(w){casaLin(g,X(w.a[0]),Y(w.a[1]),X(w.b[0]),Y(w.b[1]),INK,2)});
  if(eje==="a"){
    casaLin(g,X(c),Y(b.y0)-12,X(c),Y(b.y1)+12,RED,2.6,"9 6");
    casaTx(g,X(c)+8,Y(b.y0)-4,"miras ►",{size:17,fill:RED});
  }else{
    casaLin(g,X(b.x0)-12,Y(c),X(b.x1)+12,Y(c),RED,2.6,"9 6");
    casaTx(g,X(b.x1)+16,Y(c)-6,"▲ miras",{size:17,fill:RED});
  }
  casaTx(g,X(b.x0)-14,(Y(b.y0)+Y(b.y1))/2,"Por aquí va el corte",{size:18,anchor:"end",fill:RED});
}

/* ---------- 3) fachadas: la casa vista desde afuera ---------- */
var CASA_LADOS=[["frente","Frente"],["atras","Atrás"],["izq","Izquierda"],["der","Derecha"]];
/* [u, d]: u de izquierda a derecha para quien mira; d crece al alejarse */
function casaMira(lado){
  return lado==="frente"?function(p){return[p[0],-p[1]]}:(lado==="atras"?function(p){return[-p[0],p[1]]}:(lado==="izq"?function(p){return[p[1],p[0]]}:function(p){return[-p[1],-p[0]]}));
}
/* la pared que no toca ningún cuarto con techo (patio, balcón) es un muro bajo */
function casaAltoPared(n,w){
  var mx=(w.a[0]+w.b[0])/2,my=(w.a[1]+w.b[1])/2;
  var junto=!n.rooms.length||n.rooms.some(function(r){
    if(r.ex)return false;
    for(var i=0;i<r.pts.length;i++){var a=r.pts[i],b=r.pts[(i+1)%r.pts.length];if(distSeg(mx,my,a[0],a[1],b[0],b[1]).d<n.gw)return true}
    return false;
  });
  return junto?n.ht:Math.min(1,n.ht);
}
function casaFachada(D,lado){
  var T=casaMira(lado),R=D.techo,top=D.top,n0=D.niv[0],us=[],i;
  D.niv.forEach(function(n){n.walls.forEach(function(w){us.push(T(w.a)[0],T(w.b)[0])})});
  var u0=Math.min.apply(0,us)-n0.gw/2,u1=Math.max.apply(0,us)+n0.gw/2,al=R.f==="r"?0:R.al;
  var caras=casaCarasTecho(D),zmax=R.base+top.losa;
  caras.forEach(function(c){c.p.forEach(function(p){zmax=Math.max(zmax,R.base+p[2])})});
  (D.alas||[]).forEach(function(a){zmax=Math.max(zmax,a.n.z+a.r.hb)});
  if(R.f==="t"&&R.dicho)zmax=R.base+top.losa+.9;
  var U0=u0-al-.15,U1=u1+al+.15,Z0=Math.min(n0.z-.35,-casaNPT()-.45),Z1=zmax+.3;
  var ML=150,MR=80,sc=Math.min(150,(CASA_W-ML-MR)/(U1-U0)),arriba=110,alto=arriba+(Z1-Z0)*sc,H=Math.round(alto+110);
  var X=function(u){return ML+(u-U0)*sc+((CASA_W-ML-MR)-(U1-U0)*sc)/2},Y=function(z){return arriba+(Z1-z)*sc};
  function rect(g,a,b,za,zb,fill,col,w){if(b-a<=0||zb-za<=0)return;casaRect(g,X(a),Y(zb),(b-a)*sc,(zb-za)*sc,fill,col,w)}
  function vano(g,a,b,za,zb,o){
    if(zb-za<=0)return;
    if(o.ar){
      var col=o.door&&o.k==="h"?["#9aa0b8",CASA_C.filo,1.4]:o.door&&o.k!=="c"?["#e9cfae",DOORC,1.8]:[o.k==="m"?"#dfe4ea":"#cdeafa",CASA_C.filo,1.8];
      var zs=cArcoPoli(g,X,Y,a,b,za,o,o.z1-o.z0,col,zb);
      if(o.door&&o.k==="d")casaRect(g,X(b)-12,Y(za+1)-2,6,4,DOORC,"none",0);
      if(!o.door){casaLin(g,X(a),Y(zs),X(b),Y(zs),CASA_C.filo,1);casaLin(g,X((a+b)/2),Y(za+(o.z1-o.z0)),X((a+b)/2),Y(za),CASA_C.filo,1.2)}
      return;
    }
    if(o.door&&o.k==="h"){rect(g,a,b,za,zb,"#9aa0b8",CASA_C.filo,1.4);return}
    if(o.door&&o.k==="g"){rect(g,a,b,za,zb,"#f3ede2",DOORC,1.8);for(var pz=1;pz<4;pz++)casaLin(g,X(a),Y(za+(zb-za)*pz/4),X(b),Y(za+(zb-za)*pz/4),DOORC,1.1);return}
    if(o.door&&o.k!=="c"){
      rect(g,a,b,za,zb,"#e9cfae",DOORC,1.8);rect(g,a+.08,b-.08,za+.12,zb-.12,"none",DOORC,1);
      casaRect(g,X(b)-12,Y(za+1)-2,6,4,DOORC,"none",0);return;
    }
    if(o.k==="b"){rect(g,a,b,za,zb,"#9aa0b8",CASA_C.filo,1.4);casaRect(g,X(a)-2,Y(za),(b-a)*sc+4,Math.max(3,.06*sc),"#d9c7a3","#8a6d3b",1);return}
    rect(g,a,b,za,zb,o.k==="m"?"#dfe4ea":"#cdeafa",CASA_C.filo,1.8);
    if(o.k==="l"||o.k==="m"){for(var zz=za+(o.k==="l"?.12:.2);zz<zb-.02;zz+=o.k==="l"?.12:.2)casaLin(g,X(a),Y(zz),X(b),Y(zz),CASA_C.filo,.8);return}
    casaLin(g,X((a+b)/2),Y(zb),X((a+b)/2),Y(za),CASA_C.filo,1.2);
    if(!o.door&&zb-za>.8)casaLin(g,X(a),Y((za+zb)/2),X(b),Y((za+zb)/2),CASA_C.filo,.8);
  }
  function draw(g){
    var nom={frente:"de frente",atras:"de atrás",izq:"del lado izquierdo",der:"del lado derecho"}[lado];
    casaTx(g,CASA_W/2,54,"Fachada "+nom,{size:34,anchor:"middle",cls:"hand"});
    var suelo=-casaNPT();
    casaRect(g,20,Y(suelo),CASA_W-40,Y(Z0)-Y(suelo),CASA_C.tierra,"none",0);
    if(casaNPT()>.15&&Math.abs(n0.z)<.01)casaZocalo(g,n0,T,rect,true);
    var q=[];
    D.niv.forEach(function(n){
      if(n.z<-.1)return;
      var lin={};
      n.walls.forEach(function(w){
        var a=T(w.a),b=T(w.b),h_=casaAltoPared(n,w),par=Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0]);
        var lo=Math.min(a[0],b[0])-n.gw/2,hi=Math.max(a[0],b[0])+n.gw/2;
        if(!par){     // la que se ve de canto queda apenas detrás, para que no marque rayas sobre la fachada
          q.push({d:Math.min(a[1],b[1])+n.gw,f:function(){rect(g,lo,hi,n.z,n.z+h_,CASA_C.cara,CASA_C.filo,1.2)}});return;
        }
        var d=(a[1]+b[1])/2,k=d.toFixed(2)+"|"+h_.toFixed(2),o=lin[k]=lin[k]||{d:d,h:h_,l:[],ab:[]};
        o.l.push([lo,hi]);
        w.ab.forEach(function(v){
          var ua=a[0]+(b[0]-a[0])*v.s0/w.L,ub=a[0]+(b[0]-a[0])*v.s1/w.L;
          o.ab.push([Math.min(ua,ub),Math.max(ua,ub),v]);
        });
      });
      /* los tramos seguidos de una misma línea son una sola pared */
      Object.keys(lin).forEach(function(k){
        var o=lin[k];
        q.push({d:o.d,f:function(){
          casaUne(o.l,.03).forEach(function(s){rect(g,s[0],s[1],n.z,n.z+o.h,CASA_C.cara,CASA_C.filo,1.2)});
          o.ab.forEach(function(x){vano(g,x[0],x[1],n.z+x[2].z0,n.z+Math.min(x[2].z1,o.h),x[2])});
        }});
      });
    });
    (D.alas||[]).forEach(function(a){
      casaCarasAla(a).forEach(function(c){
        var pts=c.p.map(function(p){var t=T(p);return[X(t[0]),Y(a.n.z+p[2]),t[1]]}),d=0;
        pts.forEach(function(p){d+=p[2]});d/=pts.length;
        if(!c.muro)d=Math.min.apply(0,pts.map(function(p){return p[2]}))-(c.borde?.02:.005);   // el agua va delante de la pared que cubre con su alero
        q.push({d:d,f:function(){
          if(c.borde){for(var i=1;i<pts.length;i++)casaLin(g,pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],CASA_C.techoF,5)}
          else casaPol(g,pts,c.fill,c.col,c.muro?1.2:3);
        }});
      });
    });
    /* los cantos de las losas, cada uno a la profundidad de lo que sostiene: así un ala que queda delante no se ve cortada por ellos */
    D.niv.forEach(function(n,k){
      var tramos=[],losa=k>0?D.niv[k-1].losa:.15,frente=1e9;
      if(n.z<-.1)return;
      function mete(r,gw){var v=r.pts.map(function(p){return T(p)[0]});tramos.push([Math.min.apply(0,v)-gw/2,Math.max.apply(0,v)+gw/2]);r.pts.forEach(function(p){frente=Math.min(frente,T(p)[1])})}
      n.rooms.forEach(function(r){if(n.z>.5||!r.ex)mete(r,n.gw)});
      if(k>0)D.niv[k-1].rooms.forEach(function(r){if(!r.ex&&!r.ala&&D.niv[k-1].z>-.1)mete(r,n.gw)});
      q.push({d:frente-.01,f:function(){casaUne(tramos,.05).forEach(function(s){rect(g,s[0],s[1],n.z-losa,n.z,CASA_C.losa,CASA_C.filo,1)})}});
    });
    q.sort(function(a,b){return b.d-a.d}).forEach(function(x){x.f()});
    /* el techo, de atrás para adelante */
    var orden=caras.map(function(c){var d=0;c.p.forEach(function(p){d+=T(p)[1]});return{c:c,d:d/c.p.length+(c.muro?.001:0)}});
    orden.sort(function(a,b){return b.d-a.d}).forEach(function(o){
      var c=o.c,pts=c.p.map(function(p){return[X(T(p)[0]),Y(R.base+p[2])]});
      if(R.f==="t")return;
      casaPol(g,pts,c.fill,c.col,c.muro?1.2:4);
    });
    if(R.f==="t"){
      var tu=[];top.rooms.forEach(function(r){if(!r.ex){var v=r.pts.map(function(p){return T(p)[0]});tu.push([Math.min.apply(0,v)-top.gw/2-al,Math.max.apply(0,v)+top.gw/2+al])}});
      casaUne(tu,.05).forEach(function(s){rect(g,s[0],s[1],R.base,R.base+top.losa,CASA_C.losa,CASA_C.filo,1.1);if(R.dicho)rect(g,s[0],s[1],R.base+top.losa,R.base+top.losa+.9,"#e3e6f0",CASA_C.filo,1.2)});
    }
    casaLin(g,20,Y(suelo),CASA_W-20,Y(suelo),"#8a764a",2.2);
    casaTx(g,CASA_W-24,Y(suelo)+22,"terreno"+(casaNPT()>.15?" "+casaZTxt(suelo):""),{size:17,anchor:"end",fill:"#8a764a"});
    D.niv.forEach(function(n){
      if(n.z<-.1){
        var v=[];n.walls.forEach(function(w){v.push(T(w.a)[0],T(w.b)[0])});
        var a=Math.min.apply(0,v),b=Math.max.apply(0,v);
        casaPol(g,[[X(a),Y(n.z+n.ht)],[X(b),Y(n.z+n.ht)],[X(b),Y(n.z)],[X(a),Y(n.z)]],"none",CASA_C.filo,1.2,{"stroke-dasharray":"7 6"});
        casaCabe(g,(X(a)+X(b))/2,Y(n.z+n.ht/2)+6,n.n+" (bajo tierra)",(b-a)*sc,19,{});
      }
      casaLin(g,30,Y(n.z),X(u0)-al*sc-4,Y(n.z),INK,.9,"5 5");
      casaPol(g,[[44,Y(n.z)],[37,Y(n.z)-11],[51,Y(n.z)-11]],INK,"none",0);
      casaTx(g,58,Y(n.z)-6,casaZTxt(n.z),{size:18});
      casaTx(g,30,Y(n.z+n.ht/2),n.n,{size:22,cls:"hand"});
    });
    casaLin(g,30,Y(zmax),X(u0)-al*sc+40,Y(zmax),INK,.9,"5 5");
    casaPol(g,[[44,Y(zmax)],[37,Y(zmax)-11],[51,Y(zmax)-11]],INK,"none",0);
    casaTx(g,58,Y(zmax)-6,casaZTxt(zmax),{size:18});
    var yb=alto+24;
    casaLin(g,X(u0),yb,X(u1),yb,INK,1.1);casaLin(g,X(u0),yb-7,X(u0),yb+7,INK,1.1);casaLin(g,X(u1),yb-7,X(u1),yb+7,INK,1.1);
    casaTx(g,(X(u0)+X(u1))/2,yb+24,lenTextM(u1-u0),{size:20,anchor:"middle"});
  }
  return{w:CASA_W,h:H,draw:draw};
}

/* ---------- los cortes que se guardan (par.cortes: [eje, posición]) ---------- */
function casaGuardados(){return(S.par&&S.par.cortes)||[]}
function casaPonGuardados(l){if(!S.par)S.par={};if(l.length)S.par.cortes=l;else delete S.par.cortes;commit()}
/* de qué corte se trata lo que se está viendo: {eje, c, i} (i = número del guardado, o -1) */
function casaCual(){
  var k=CASA.ck,l=casaGuardados();
  if(typeof k==="number"&&l[k])return{eje:l[k][0],c:l[k][1],i:k};
  var e=k==="b"?"b":"a",c=e==="a"?CASA.cx:CASA.cy;
  return{eje:e,c:c==null?casaCorteAuto(CASA.d,e):c,i:-1};
}
/* todas las hojas de la casa, en orden: es lo que sale en el PDF */
function casaTodas(D){
  var T=[];
  if(D.niv.length>1){T.push(casaTorre(D,{q:"casa",junto:false}));if(torreZona(D,"gradas")!==undefined)T.push(casaTorre(D,{q:"gradas",junto:true}))}
  return[casaPisos(D)].concat(T,CASA_LADOS.map(function(q){return casaFachada(D,q[0])}),
    [casaCorte(D,"a",CASA.cx),casaCorte(D,"b",CASA.cy)],
    casaGuardados().map(function(q,i){return casaCorte(D,q[0],q[1],i+3)}));
}

/* ---------- la pantalla ---------- */
function casaHoja(D){
  if(CASA.v==="pisos")return casaPisos(D);
  if(CASA.v==="torre")return casaTorre(D);
  if(CASA.v==="fach")return casaFachada(D,CASA.fl);
  var q=casaCual();return casaCorte(D,q.eje,q.c,q.i>=0?q.i+3:0);
}
function casaSVG(pg){
  var svg=document.createElementNS(NS,"svg");
  svg.setAttribute("viewBox","0 0 "+pg.w+" "+pg.h);svg.setAttribute("class","casasvg");
  svg.setAttribute("role","img");svg.setAttribute("aria-label","Dibujo de la casa");
  casaRect(svg,0,0,pg.w,pg.h,PAPER,"none",0);
  pg.draw(el(svg,"g",{}));
  return svg;
}
function casaSrc(D){
  var P=casaTodas(D);
  return{total:P.length,size:function(i){return[P[i].w,P[i].h]},draw:function(i,g){P[i].draw(g)}};
}
function casaPDF(){
  var D=CASA.d;if(!D)return;
  if(exporting){sdSay("Espera un momento: se está armando otro PDF.",true);return}
  var src=casaSrc(D);
  if(!DL){
    try{buildPrint(src);window.print();sdSay("Se abrió la impresión: ahí puedes guardar como PDF.")}
    catch(_){sdSay("Aquí no se puede guardar ni imprimir.",true)}
    return;
  }
  exporting=true;sdSay("Preparando el PDF…");
  pdfBlob(function(i,n){sdSay("Preparando el PDF… hoja "+i+" de "+n)},function(){return false},src).then(function(b){
    exporting=false;saveFile("Casa completa.pdf",b,sdSay,"PDF guardado, con "+src.total+" hojas.");
  },function(){exporting=false;sdSay("No se pudo hacer el PDF.",true)});
}
/* escoger el techo de la casa: se guarda en la hoja del último nivel */
function casaPonTecho(f){
  var i=CASA.d.top.i,t={},k,q=(!S.hojas||i===S.cur)?S:S.hojas[i];
  for(k in q.techo||{})t[k]=q.techo[k];
  t.f=f;q.techo=t;commit();render();
  CASA.d=casaData();casaRepinta();
}
function casaRepinta(){
  var b=SDG.el&&SDG.el.querySelector(".sdb"),y=b?b.scrollTop:0,v=CASA.v+CASA.fl+CASA.ck;
  sdShow(casaPantalla);
  b=SDG.el.querySelector(".sdb");if(b&&CASA.vy===v)b.scrollTop=y;
  CASA.vy=v;
}
function casaMover(d){
  var D=CASA.d,q=casaCual(),b=D.bb,lo=q.eje==="a"?b.x0:b.y0,hi=q.eje==="a"?b.x1:b.y1,nc=casaLibre(D,q.eje,clamp(q.c+d,lo+.15,hi-.15));
  if(d<0&&nc>q.c-.02)nc=casaLibre(D,q.eje,Math.max(lo+.15,q.c-.6));
  if(q.i>=0){var l=casaGuardados().slice();l[q.i]=[q.eje,Math.round(nc*100)/100];casaPonGuardados(l)}
  else if(q.eje==="a")CASA.cx=nc;else CASA.cy=nc;
  casaRepinta();
}
function casaChips(lista){
  return h("div",{class:"casachips"},lista.map(function(o){
    var b=mkBtn(o[0],"cb"+(o[1]?" on":""),o[2],o[3]||o[0]);if(o[1])b.setAttribute("aria-pressed","true");return b;
  }));
}
function casaPantalla(box){
  var D=CASA.d,v=CASA.v;
  var sub=SDG.stack.length>1;      // se llegó desde un ambiente o desde las gradas: «←» regresa allí
  box.appendChild(sdHead("Casa completa",{back:sub?sdBack:sdClose,backLabel:sub?"Volver":"Volver al plano",right:[mkBtn(DL?"PDF":"Imprimir","on",casaPDF,DL?"Guardar todas las hojas de la casa en PDF":"Imprimir todas las hojas de la casa")]}));
  var bar=h("div",{class:"casabar"});
  bar.appendChild(mkSeg("",[["pisos","Pisos"],["torre","Torre"],["fach","Fachadas"],["corte","Cortes"]],v,function(x){CASA.v=x;casaRepinta()},"casaseg"));
  if(v==="fach")bar.appendChild(casaChips(CASA_LADOS.map(function(q){return[q[1],CASA.fl===q[0],function(){CASA.fl=q[0];casaRepinta()},"Fachada: "+q[1]]})));
  if(v==="corte"){
    var cual=casaCual(),L=casaGuardados();
    bar.appendChild(casaChips([["De lado",cual.i<0&&cual.eje==="a",function(){CASA.ck="a";casaRepinta()}],["De frente",cual.i<0&&cual.eje==="b",function(){CASA.ck="b";casaRepinta()}]].concat(
      L.map(function(q,i){return[(i+3)+" · "+(q[0]==="a"?"lado":"frente"),cual.i===i,function(){CASA.ck=i;casaRepinta()},"Corte guardado "+(i+3)]}))));
  }
  var fila=h("div",{class:"casafila"});
  if(v==="pisos")fila.appendChild(mkSeg("Paredes",[["b","Bajas"],["c","Completas"]],CASA.muro,function(x){CASA.muro=x;casaRepinta()}));
  if(v==="torre")torreBarra(bar,fila,D);
  if(v==="corte"){
    fila.appendChild(h("div",{class:"seg"},[h("span",{class:"segl",text:"Mover"}),h("div",{class:"segb"},[
      mkBtn("◄","",function(){casaMover(-.4)},cual.eje==="a"?"Mover el corte a la izquierda":"Mover el corte hacia el fondo"),
      mkBtn("►","",function(){casaMover(.4)},cual.eje==="a"?"Mover el corte a la derecha":"Mover el corte hacia el frente")])]));
    fila.appendChild(cual.i<0?mkBtn("+ Guardar corte","mini",function(){
        var l=casaGuardados().slice();if(l.length>=40){sdSay("Ya hay muchos cortes guardados.",true);return}
        l.push([cual.eje,Math.round(cual.c*100)/100]);casaPonGuardados(l);CASA.ck=l.length-1;casaRepinta();sdSay("Corte guardado como hoja "+(l.length+2)+".")},"Guardar este corte como otra hoja")
      :mkBtn("Quitar","mini",function(){var l=casaGuardados().slice();l.splice(cual.i,1);casaPonGuardados(l);CASA.ck=cual.eje;casaRepinta()},"Quitar este corte guardado"));
  }
  if(v==="fach"||v==="corte")fila.appendChild(casaSueloSeg());
  var Zs=[1,1.9,3],zi=Math.max(0,Zs.indexOf(CASA.z));
  fila.appendChild(h("div",{class:"seg"},[h("span",{class:"segl",text:"Zoom"}),h("div",{class:"segb"},[
    mkBtn("−","",function(){if(zi>0){CASA.z=Zs[zi-1];casaRepinta()}},"Ver más pequeño"),
    mkBtn("+","",function(){if(zi<2){CASA.z=Zs[zi+1];casaRepinta()}},"Ver más grande")])]));
  bar.appendChild(fila);
  if(v!=="torre")bar.appendChild(mkSeg("Techo",[["t","Losa"],["1","1 agua"],["2","2 aguas"],["4","4 aguas"]],D.techo.f,casaPonTecho));
  box.appendChild(bar);
  var cuerpo=h("div",{class:"sdb casab"}),hold=h("div",{class:"casapg"});
  hold.style.width=(CASA.z*100)+"%";hold.style.maxWidth=Math.round(CASA.z*820)+"px";
  hold.appendChild(casaSVG(casaHoja(D)));
  cuerpo.appendChild(hold);box.appendChild(cuerpo);
}
/* «Casa completa» directo en una de sus vistas (desde el buscador) */
function casaIr(v){CASA.v=v;if(v==="torre")TORRE.q="casa";openCasa()}
function openCasa(){
  var D=casaData();
  if(!D){toast("Primero dibuja paredes o arma un ambiente: con eso se arma la casa");return}
  CASA.d=D;CASA.cx=CASA.cy=null;CASA.z=1;CASA.vy=null;if(typeof CASA.ck==="number")CASA.ck="a";
  sdShow(casaPantalla);
}
