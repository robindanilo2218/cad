/* ================= TORRE DE PISOS, en isométrica =================
   Los niveles uno encima del otro, como un edificio cortado: toda la casa, o solo la columna de las gradas o de un ambiente.
   Se ven las gradas subiendo de piso a piso, el hueco que dejan en la losa, los muebles y las tuberías que pasan entre pisos.
   «Juntos» = a sus alturas reales (las losas de arriba, transparentes); «Separados» = cada piso levantado para verlo entero.
   Vive en «Casa completa» › «Torre»; desde un ambiente o desde «Gradas y vano» se llega con «Ver en torre». No cambia el plano. */
var TORRE={q:"casa",junto:{},rot:0,mue:1,nom:1,tub:1,cab:1,amb:null};
var TORRE_K=.866,TORRE_GRA=["#fdecc0","#f6d98c","#e9c46a"],TORRE_GRAL="#8a6a1f";
function torreJunto(q){var v=TORRE.junto[q];return v==null?q!=="casa":v}
function torreMedio(s){return[(s.p0[0]+s.p1[0])/2,(s.p0[1]+s.p1[1])/2]}
/* la planta de unas gradas desde «desde» metros del pie hasta la llegada */
function torrePlanta(s,desde){
  var dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy)||1,t=(desde||0)/L,nx=-dy/L*s.an/2,ny=dx/L*s.an/2,a=[s.p0[0]+dx*t,s.p0[1]+dy*t];
  return[[a[0]+nx,a[1]+ny],[s.p1[0]+nx,s.p1[1]+ny],[s.p1[0]-nx,s.p1[1]-ny],[a[0]-nx,a[1]-ny]];
}
function torreArea(p){var A=0,i,a,b;for(i=0;i<p.length;i++){a=p[i];b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1]}return A/2}
/* el rectángulo (m) de la columna que se mira: null = toda la casa; undefined = no hay gradas dibujadas */
function torreZona(D,q){
  if(q==="amb")return TORRE.amb?TORRE.amb.R:null;
  if(q!=="gradas")return null;
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,hay=false;
  function mete(pts){pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});hay=true}
  D.niv.forEach(function(n){
    n.stairs.forEach(function(s){
      var m=torreMedio(s),cuarto=null,menor=30;
      n.rooms.forEach(function(r){var b=rmBB(r.pts),a=(b.x1-b.x0)*(b.y1-b.y0);if(a<menor&&rmIn(r.pts,m[0],m[1])){menor=a;cuarto=r}});
      mete(torrePlanta(s,0));
      if(cuarto)mete(cuarto.pts);
    });
  });
  return hay?[x0,y0,x1,y1]:undefined;
}
/* el trozo de a–b que cae dentro de R: [t0,t1] o null */
function torreCorta(a,b,R){
  var t0=0,t1=1,dx=b[0]-a[0],dy=b[1]-a[1],P=[-dx,dx,-dy,dy],Q=[a[0]-R[0],R[2]-a[0],a[1]-R[1],R[3]-a[1]],i,r;
  for(i=0;i<4;i++){
    if(Math.abs(P[i])<1e-9){if(Q[i]<0)return null;continue}
    r=Q[i]/P[i];
    if(P[i]<0){if(r>t1)return null;if(r>t0)t0=r}else{if(r<t0)return null;if(r<t1)t1=r}
  }
  return[t0,t1];
}
/* un polígono recortado al rectángulo R */
function torrePoli(pts,R){
  [[0,R[0],1],[0,R[2],-1],[1,R[1],1],[1,R[3],-1]].forEach(function(l){
    var k=l[0],v=l[1],s=l[2],out=[];
    pts.forEach(function(p,i){
      var q=pts[(i+1)%pts.length],pi=(p[k]-v)*s>=0,qi=(q[k]-v)*s>=0;
      if(pi)out.push(p);
      if(pi!==qi){var t=(v-p[k])/(q[k]-p[k]);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
    });
    pts=out;
  });
  return pts;
}
/* de un nivel, solo lo que cae dentro de la columna */
function torreNivel(n,R){
  var walls=[],rooms=[];
  n.walls.forEach(function(w){
    var t=torreCorta(w.a,w.b,R);if(!t)return;
    var s0=t[0]*w.L,s1=t[1]*w.L;if(s1-s0<.06)return;
    var ux=(w.b[0]-w.a[0])/w.L,uy=(w.b[1]-w.a[1])/w.L;
    walls.push({a:[w.a[0]+ux*s0,w.a[1]+uy*s0],b:[w.a[0]+ux*s1,w.a[1]+uy*s1],L:s1-s0,
      ab:w.ab.map(function(q){var o={},k;for(k in q)o[k]=q[k];o.s0=Math.max(0,q.s0-s0);o.s1=Math.min(s1-s0,q.s1-s0);return o}).filter(function(q){return q.s1-q.s0>.05})});
  });
  n.rooms.forEach(function(r){var p=torrePoli(r.pts,R);if(p.length>2&&Math.abs(torreArea(p))>.15)rooms.push({n:r.n,ex:r.ex,pts:p,bb:rmBB(p)})});
  return{walls:walls,rooms:rooms,stairs:n.stairs.filter(function(s){var m=torreMedio(s);return m[0]>=R[0]&&m[0]<=R[2]&&m[1]>=R[1]&&m[1]<=R[3]})};
}
/* lo que se abre en la losa de un piso: sobre las gradas de abajo y los vanos dibujados */
function torreHuecos(abajo,n){
  var out=(n.vanos||[]).slice();
  if(abajo)abajo.stairs.forEach(function(s){
    if(s.llega)return;
    var L=Math.hypot(s.p1[0]-s.p0[0],s.p1[1]-s.p0[1])||1,h=torrePlanta(s,grCalc(abajo.ht+abajo.losa,L,abajo.losa,abajo.hmin,0).cubre),
      b=rmBB(h),dibujado=(n.vanos||[]).some(function(v){var c=rmBB(v);return c.x0<b.x1-.1&&c.x1>b.x0+.1&&c.y0<b.y1-.1&&c.y1>b.y0+.1});
    if(!dibujado)out.push(h);                  // si ya se marcó el vano, manda ese
  });
  return out;
}
/* los muebles de la hoja i, por piezas, en metros (los mismos de la vista 3D del ambiente) */
function torrePartes(i){
  return detEn(i,function(){
    var out=[],k=1/S.ppm;
    (S.objs||[]).forEach(function(o){
      if(o.t==="gra"||o.t==="vano"||NIV_T[o.t])return;
      var az=alzObAz(o),ht=alzObH(o),M=obMap(o),m=null;
      try{m=alzModel(o,ht,az)}catch(_){}
      (m&&m.p&&m.p.length?m.p:[{x1:-o.w/2,x2:o.w/2,y1:-o.h/2,y2:o.h/2,z1:0,z2:ht,k:"c"}]).forEach(function(p){
        if(p.r===1)return;
        var f=(p.pg?p.pg.map(function(c){return M(c[0],c[1])}):[M(p.x1,p.y1),M(p.x2,p.y1),M(p.x2,p.y2),M(p.x1,p.y2)]).map(function(q){return[q[0]*k,q[1]*k]});
        out.push({f:f,z1:az+p.z1,z2:az+p.z2,k:p.k,c:[o.x*k,o.y*k]});
      });
    });
    return out;
  })||[];
}

/* ---------- la hoja ---------- */
function casaTorre(D,o){
  o=o||{};
  var q=o.q||TORRE.q,Z=torreZona(D,q);
  if(Z===undefined||(q==="amb"&&!Z)){q="casa";Z=null}
  var junto=o.junto!=null?o.junto:torreJunto(q),rot=TORRE.rot,col=!!Z,gw=D.niv[0].gw,pad=gw*.75,K=TORRE_K;
  var R=col?[Z[0]-pad,Z[1]-pad,Z[2]+pad,Z[3]+pad]:[D.bb.x0-gw,D.bb.y0-gw,D.bb.x1+gw,D.bb.y1+gw];
  var cx=(R[0]+R[2])/2,cy=(R[1]+R[3])/2;
  function gira(x,y){var k,t;for(k=0;k<rot;k++){t=x;x=-y;y=t}return[x,y]}
  function uv(p){return gira(p[0]-cx,p[1]-cy)}
  var es=[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]].map(uv),us=es.map(function(e){return e[0]}),vs=es.map(function(e){return e[1]}),
    U0=Math.min.apply(0,us),U1=Math.max.apply(0,us),V0=Math.min.apply(0,vs),V1=Math.max.apply(0,vs);
  var pisos=D.niv.map(function(n){return{n:n,g:torreNivel(n,R)}}).filter(function(x){return x.g.rooms.length||x.g.walls.length});
  if(!pisos.length)return casaTorre(D,{q:"casa",junto:junto});
  var paso=(U1-U0+V1-V0)*.5+(col?.8:1.8);
  pisos.forEach(function(x){paso=Math.max(paso,x.n.ht+x.n.losa+.2)});
  pisos.forEach(function(x,i){x.z=junto?x.n.z:pisos[0].n.z+i*paso});
  var top=pisos[pisos.length-1];
  var zmin=1e9,zmax=-1e9;
  pisos.forEach(function(x){zmin=Math.min(zmin,x.z-x.n.losa);zmax=Math.max(zmax,x.z+x.n.ht)});
  var Xmin=(U0-V1)*K,Xmax=(U1-V0)*K,izqm=208,der=20,libre=CASA_W-izqm-der;
  var sc=Math.min(libre/(Xmax-Xmin),140),offX=izqm+(libre-(Xmax-Xmin)*sc)/2-Xmin*sc,offY=112-((U0+V0)*.5-zmax)*sc,fin=offY+((U1+V1)*.5-zmin)*sc;
  function P(e,z){return[offX+(e[0]-e[1])*K*sc,offY+((e[0]+e[1])*.5-z)*sc]}
  function Pm(p,z){return P(uv(p),z)}
  /* en una columna, solo los muebles y los nombres de lo que es de ella: lo de los cuartos vecinos la taparía */
  var focos=q==="amb"?[[(Z[0]+Z[2])/2,(Z[1]+Z[3])/2]]:[],huellas=[];
  if(q==="gradas")D.niv.forEach(function(n){n.stairs.forEach(function(s){focos.push(torreMedio(s));huellas.push(rmBB(torrePlanta(s,0)))})});
  function enCaja(p,b){return p[0]>=b.x0&&p[0]<=b.x1&&p[1]>=b.y0&&p[1]<=b.y1}
  function suyos(n,partes){
    if(!col)return partes;
    var cuartos=q==="gradas"?n.rooms.filter(function(r){var b=r.bb;return(b.x1-b.x0)*(b.y1-b.y0)<30&&n.stairs.some(function(s){var m=torreMedio(s);return rmIn(r.pts,m[0],m[1])})}):[];
    return partes.filter(function(p){
      if(q==="amb")return enCaja(p.c,{x0:Z[0],y0:Z[1],x1:Z[2],y1:Z[3]});
      return huellas.some(function(b){return enCaja(p.c,b)})||cuartos.some(function(r){return rmIn(r.pts,p.c[0],p.c[1])});
    });
  }
  var notas=[];
  if(q!=="amb")D.niv.forEach(function(n,i){if(i<D.niv.length-1&&!n.stairs.some(function(s){return!s.llega}))notas.push("Entre «"+n.n+"» y «"+D.niv[i+1].n+"» no hay gradas dibujadas.")});
  var titulo=q==="casa"?"Torre de pisos":(q==="gradas"?"Torre de las gradas":"Torre: "+TORRE.amb.n);

  /* la losa de un piso, con sus huecos */
  function losa(g,x,huecos,op){
    var n=x.n,z=x.z,rs=x.g.rooms,lados=[];
    function enPiso(p){return rs.some(function(r){return!r.ex&&rmIn(r.pts,p[0],p[1])})}
    function normales(pts,fn){           // cada lado con la dirección hacia afuera del polígono, ya girada
      var ccw=torreArea(pts)>0;
      pts.forEach(function(a,i){
        var b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.02)return;
        var nx=(ccw?dy:-dy)/l,ny=(ccw?-dx:dx)/l,A=uv(a),B=uv(b);
        fn(a,b,nx,ny,gira(nx,ny),A[0]+A[1]+B[0]+B[1]);
      });
    }
    rs.forEach(function(r){
      if(r.ex)return;
      normales(r.pts,function(a,b,nx,ny,d,hondo){
        if(d[0]+d[1]<=1e-6||enPiso([(a[0]+b[0])/2+nx*(gw*1.4+.03),(a[1]+b[1])/2+ny*(gw*1.4+.03)]))return;
        lados.push({a:a,b:b,hondo:hondo,lado:Math.abs(d[0])>Math.abs(d[1])});
      });
    });
    lados.sort(function(a,b){return a.hondo-b.hondo}).forEach(function(c){
      casaPol(g,[Pm(c.a,z-n.losa),Pm(c.b,z-n.losa),Pm(c.b,z),Pm(c.a,z)],c.lado?"#8d95aa":CASA_C.losa,"#6b7386",.8,op<1?{"fill-opacity":op+.2}:null);
    });
    rs.forEach(function(r){
      var h=[];
      huecos.forEach(function(v){var c=torrePoli(v,[r.bb.x0,r.bb.y0,r.bb.x1,r.bb.y1]);if(c.length>2&&Math.abs(torreArea(c))>.05)h.push(c)});
      var d=[r.pts].concat(h).map(function(p){return"M"+p.map(function(m){var a=Pm(m,z);return f1(a[0])+" "+f1(a[1])}).join("L")+"Z"}).join("");
      var a={d:d,"fill-rule":"evenodd",fill:r.ex?CASA_C.fuera:CASA_C.cuarto,stroke:r.ex?GRN:"#9aa6d6","stroke-width":1,"stroke-linejoin":"round","class":"torre-piso"};
      if(op<1&&!r.ex)a["fill-opacity"]=op;
      el(g,"path",a);
      h.forEach(function(c){            // el grueso de la losa dentro del hueco y su orilla
        normales(c,function(a,b,nx,ny,d){
          if(-d[0]-d[1]<=1e-6)return;
          casaPol(g,[Pm(a,z),Pm(b,z),Pm(b,z-n.losa),Pm(a,z-n.losa)],"#7c849a","#5b6276",.8,{"class":"torre-hueco"});
        });
        casaPol(g,c.map(function(m){return Pm(m,z)}),"none","#9b4a38",1.4,{"stroke-dasharray":"6 4"});
      });
    });
  }
  /* un bulto: caras que miran hacia acá y la tapa */
  function bulto(g,s,base){
    var f=s.uv,n=f.length,A=torreArea(f),caras=[],j,a,b,nu,nv,op=s.op?{"fill-opacity":s.op}:null;
    for(j=0;j<n;j++){
      a=f[j];b=f[(j+1)%n];nu=b[1]-a[1];nv=a[0]-b[0];if(A<0){nu=-nu;nv=-nv}
      if(nu+nv<=1e-6)continue;
      caras.push({a:a,b:b,d:a[0]+a[1]+b[0]+b[1],lado:Math.abs(nu)>Math.abs(nv)});
    }
    caras.sort(function(p,q){return p.d-q.d}).forEach(function(c){
      casaPol(g,[P(c.a,base+s.z1),P(c.b,base+s.z1),P(c.b,base+s.z2),P(c.a,base+s.z2)],s.fill[c.lado?2:1],s.line,.8,op);
    });
    casaPol(g,f.map(function(e){return P(e,base+s.z2)}),s.fill[0],s.line,.8,op);
  }
  /* paredes (las de atrás enteras, las demás bajitas), muebles y gradas de un piso, de atrás para adelante */
  function cuerpo(g,x,partes){
    var n=x.n,tol=gw*1.5+.08,atras=[],frente=[],S_=[],qs=[],bajo=col?(junto?.12:.2):1;
    x.g.walls.forEach(function(w){var a=uv(w.a),b=uv(w.b);((a[0]<=U0+tol&&b[0]<=U0+tol)||(a[1]<=V0+tol&&b[1]<=V0+tol)?atras:frente).push(w)});
    casaMuros(qs,{walls:atras,gw:n.gw},n.ht);casaMuros(qs,{walls:frente,gw:n.gw},bajo);
    qs.forEach(function(s){S_.push({uv:s.pts.map(uv),z1:s.z0,z2:s.z1,fill:[s.col[0],s.col[1],s.col[2]],line:s.col[3]})});
    partes.forEach(function(p){
      var c=ALZ_MC[p.k]||ALZ_C.ob;
      S_.push({uv:p.f.map(uv),z1:p.z1,z2:p.z2,fill:[dzvShade(c,1.15),dzvShade(c,.97),dzvShade(c,.82)],line:"#4f5f93",op:p.k==="g"?.4:0});
    });
    x.g.stairs.forEach(function(s){
      if(s.llega)return;
      var dx=s.p1[0]-s.p0[0],dy=s.p1[1]-s.p0[1],L=Math.hypot(dx,dy)||1,H=n.ht+n.losa,N=grCalc(H,L,n.losa,n.hmin,0).n,h_=L/(N-1),c=H/N,k,nx=-dy/L*s.an/2,ny=dx/L*s.an/2,a,b;
      for(k=0;k<N-1;k++){
        a=[s.p0[0]+dx/L*h_*k,s.p0[1]+dy/L*h_*k];b=[s.p0[0]+dx/L*h_*(k+1),s.p0[1]+dy/L*h_*(k+1)];
        S_.push({uv:[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]].map(uv),z1:Math.max(0,(k+1)*c-.24),z2:(k+1)*c,fill:TORRE_GRA,line:TORRE_GRAL});
      }
    });
    var cajas=S_.map(function(s){
      var u=s.uv.map(function(e){return e[0]}),v=s.uv.map(function(e){return e[1]});
      return{x1:Math.min.apply(0,u)*1000,x2:Math.max.apply(0,u)*1000,y1:-Math.max.apply(0,v)*1000,y2:-Math.min.apply(0,v)*1000,z1:s.z1*1000,z2:s.z2*1000};
    });
    dzvIsoOrder(cajas,1).forEach(function(k){bulto(g,S_[k],x.z)});
  }

  /* la cabeza al subir: en toda la casa solo se marcan los tramos que topan */
  var cabs=[];
  if(TORRE.cab)grLibre(D).forEach(function(f){
    pisos.forEach(function(x){
      if(x.n.i!==f.i||(!col&&f.ok))return;
      x.g.stairs.forEach(function(s){if(s.id===f.id)cabs.push({x:x,s:s,f:f})});
    });
  });
  var ley=cabs.length?"La franja es por donde pasa la cabeza al subir: verde pasa, rojo topa.":"",pie=notas.length*30+(ley?30:0);
  return{w:CASA_W,h:Math.round(fin+40+pie),torre:{q:q,junto:junto,pisos:pisos.length,cabeza:cabs.map(function(c){return c.f.ok})},draw:function(g){
    casaTx(g,CASA_W/2,52,titulo,{size:40,anchor:"middle",cls:"hand"});
    casaTx(g,CASA_W/2,84,junto?"Pisos juntos, a sus alturas reales":"Pisos separados, para ver cada uno",{size:21,anchor:"middle",op:.8});
    var V=grPisos(),luz=[];
    try{luz=nivLuz()}catch(_){}
    function pos(i){for(var k=0;k<V.length;k++)if(V[k].i===i)return k;return-1}
    pisos.forEach(function(x,i){
      var n=x.n,ab=i?pisos[i-1]:null;
      if(ab){
        if(col)[[Z[0],Z[1]],[Z[2],Z[1]],[Z[2],Z[3]],[Z[0],Z[3]]].forEach(function(c){var a=Pm(c,ab.z),b=Pm(c,x.z);casaLin(g,a[0],a[1],b[0],b[1],"#b7bfd6",1,"3 5")});
        if(!junto)ab.g.stairs.forEach(function(s){
          if(s.llega)return;
          var H=ab.n.ht+ab.n.losa,L=Math.hypot(s.p1[0]-s.p0[0],s.p1[1]-s.p0[1])||1,alto=H-H/grCalc(H,L,ab.n.losa,ab.n.hmin,0).n;
          torrePlanta(s,L).slice(1,3).forEach(function(p){var a=Pm(p,ab.z+alto),b=Pm(p,x.z);casaLin(g,a[0],a[1],b[0],b[1],TORRE_GRAL,1.6,"6 5")});
        });
      }
      /* con los pisos juntos, las losas de arriba se dejan ver a través */
      var grupo=el(g,"g",{"class":"torre-nivel","data-n":n.n});
      losa(grupo,x,torreHuecos(ab?ab.n:null,n),junto&&i?.38:1);
      cuerpo(grupo,x,TORRE.mue?suyos(n,torrePartes(n.i).filter(function(p){return p.c[0]>=R[0]&&p.c[0]<=R[2]&&p.c[1]>=R[1]&&p.c[1]<=R[3]})):[]);
      if(TORRE.nom)x.g.rooms.forEach(function(r){
        if(!r.n||(col&&!focos.some(function(f){return rmIn(r.pts,f[0],f[1])})))return;
        var c=Pm([(r.bb.x0+r.bb.x1)/2,(r.bb.y0+r.bb.y1)/2],x.z);
        casaCabe(grupo,c[0],c[1]+7,r.n,Math.max(120,(r.bb.x1-r.bb.x0+r.bb.y1-r.bb.y0)*K*sc*.65),col?23:20,{halo:5});
      });
      /* el nombre del piso, a la izquierda */
      var e=P([U0,V1],x.z),y=e[1],p=pos(n.i),l=p>=0?luz[p]:null,an=izqm-26;
      casaCabeIzq(g,16,y-16,n.n,an,30,{cls:"hand"});
      casaCabeIzq(g,16,y+10,"piso "+casaZTxt(n.z),an,21,{op:.9});
      casaCabeIzq(g,16,y+34,"alto "+lenTextM(n.ht),an,21,{op:.9});
      if(l&&l.sube.length&&V[l.de]){
        casaCabeIzq(g,16,y+62,l.sube.length+(l.sube.length===1?" circuito viene":" circuitos vienen"),an,19,{fill:RED});
        casaCabeIzq(g,16,y+84,"de «"+V[l.de].n+"»",an,19,{fill:RED});
      }
      if(e[0]-8>izqm-6)casaLin(g,izqm-6,y,e[0]-8,y,"#9aa2b5",1,"2 4");
    });
    cabs.forEach(function(c){
      var x=c.x,s=c.s,f=c.f,T=grTramo(x.n,s),gr=T.g,nx=-T.uy*s.an/2,ny=T.ux*s.an/2,R_=f.perfil,i=0,j;
      function alto(d){return x.z+gr.c+d*gr.c/gr.h}
      function en(d,t){return Pm([s.p0[0]+T.ux*(gr.desc+d)+nx*t,s.p0[1]+T.uy*(gr.desc+d)+ny*t],alto(d)+f.hmin)}
      function pasa(k){return Math.min(R_[k][1],R_[k+1][1])>=f.hmin-.02}
      var franja=el(g,"g",{"class":"torre-cab"});
      while(i<R_.length-1){
        for(j=i+1;j<R_.length-1&&pasa(j)===pasa(i);j++){}
        var ok=pasa(i),col_=ok?GRN:RED,a=R_[i][0],b=R_[j][0];
        casaPol(franja,[en(a,-1),en(b,-1),en(b,1),en(a,1)],col_,col_,1.2,{"fill-opacity":ok?.2:.34,"class":ok?"ok":"mal"});
        i=j;
      }
      var m=Pm([f.x,f.y],alto(f.d)),t=Pm([f.x,f.y],alto(f.d)+clamp(f.libre,0,f.hmin)),tinta=f.ok?GRN:RED;
      casaLin(franja,m[0],m[1],t[0],t[1],tinta,3.5);
      el(franja,"circle",{cx:f1(m[0]),cy:f1(m[1]),r:5,fill:tinta});
      casaTx(franja,t[0],t[1]-9,f.ok?"✓ libran "+lenTextM(f.libre):f.libre>.3?"✗ libran "+lenTextM(f.libre):"✗ aquí no hay paso",{size:22,fill:tinta,anchor:"middle",halo:6});
    });
    if(TORRE.tub)nivSubidas().forEach(function(s){
      if(s.x<R[0]||s.x>R[2]||s.y<R[1]||s.y>R[3])return;
      var hi=-1;
      s.en.forEach(function(p){pisos.forEach(function(x,i){if(V[p]&&x.n.i===V[p].i)hi=Math.max(hi,i)})});
      if(hi<0)return;
      var lo=hi;
      s.en.forEach(function(p){pisos.forEach(function(x,i){if(V[p]&&x.n.i===V[p].i)lo=Math.min(lo,i)})});
      pisos.forEach(function(x,i){if(x.n===D.niv[D.g])lo=Math.min(lo,i)});      // lo que sube o baja pasa por el nivel de calle
      var T=NIV_T[s.t],a=Pm([s.x,s.y],pisos[lo].z),b=Pm([s.x,s.y],T.techo?top.z+top.n.ht+.4:pisos[hi].z+1);
      casaLin(g,a[0],a[1],b[0],b[1],T.c,4).setAttribute("stroke-opacity",".8");
      el(g,"circle",{cx:f1(b[0]),cy:f1(b[1]),r:5,fill:T.c});
      casaTx(g,b[0]+10,b[1]+6,T.corto,{size:18,fill:T.c,halo:4});
    });
    notas.forEach(function(t,i){casaTx(g,CASA_W/2,fin+36+i*30,t,{size:21,anchor:"middle",fill:RED})});
    if(ley)casaTx(g,CASA_W/2,fin+36+notas.length*30,ley,{size:20,anchor:"middle",op:.85});
  }};
}
/* un texto a la izquierda que no se pasa de ancho: achica la letra hasta que quepa */
function casaCabeIzq(g,x,y,s,max,size,o){
  var z=size;
  while(z>11&&textW(s,z)>max)z-=1;
  o=o||{};o.size=z;casaTx(g,x,y,s,o);
}

/* ---------- los botones de «Torre» en «Casa completa» ---------- */
function torreBarra(bar,fila,D){
  var opc=[["Toda la casa",TORRE.q==="casa",function(){TORRE.q="casa";casaRepinta()},"Todos los pisos completos"]];
  if(torreZona(D,"gradas")!==undefined)opc.push(["Solo las gradas",TORRE.q==="gradas",function(){TORRE.q="gradas";casaRepinta()},"Solo la columna de las gradas, piso sobre piso"]);
  if(TORRE.amb)opc.push(["Solo «"+TORRE.amb.n+"»",TORRE.q==="amb",function(){TORRE.q="amb";casaRepinta()},"Lo que queda arriba y abajo de este ambiente"]);
  bar.appendChild(casaChips(opc));
  fila.appendChild(mkSeg("Pisos",[["j","Juntos"],["s","Separados"]],torreJunto(TORRE.q)?"j":"s",function(v){TORRE.junto[TORRE.q]=v==="j";casaRepinta()}));
  fila.appendChild(mkBtn("↻ Girar","mini",function(){TORRE.rot=(TORRE.rot+1)%4;casaRepinta()},"Girar la torre un cuarto de vuelta"));
  fila.appendChild(mkTog("Muebles",!!TORRE.mue,function(){TORRE.mue=TORRE.mue?0:1;casaRepinta()},"Dibujar los muebles"));
  fila.appendChild(mkTog("Nombres",!!TORRE.nom,function(){TORRE.nom=TORRE.nom?0:1;casaRepinta()},"Escribir el nombre de cada ambiente"));
  if(grLibre(D).length)fila.appendChild(mkTog("Cabeza",!!TORRE.cab,function(){TORRE.cab=TORRE.cab?0:1;casaRepinta()},"Por dónde pasa la cabeza al subir las gradas: verde pasa, rojo topa"));
  if(nivSubidas().length)fila.appendChild(mkTog("Tubos",!!TORRE.tub,function(){TORRE.tub=TORRE.tub?0:1;casaRepinta()},"Las subidas y bajantes que pasan entre pisos"));
}
/* desde un ambiente (o desde sus gradas): abre la torre de esa columna; «←» regresa a donde estabas */
function torreDesde(inf){
  var D=casaData();
  if(!D){toast("Primero dibuja paredes o arma un ambiente");return}
  var b=rmBB(inf.cor),k=1/S.ppm;
  TORRE.amb={id:inf.r.id,n:inf.r.n||"Cuarto",R:[b.x0*k,b.y0*k,b.x1*k,b.y1*k]};
  TORRE.q=(grDeCuarto(inf)||/grada|escalera/i.test(inf.r.n||""))&&torreZona(D,"gradas")!==undefined?"gradas":"amb";
  torreAbrir(D);
}
function torreAbrir(D){CASA.d=D||casaData();if(!CASA.d)return;CASA.v="torre";CASA.z=1;CASA.vy=null;sdGo(casaPantalla)}
