/* ================= LUZ: los datos de cada luminaria, cuántas van y cómo, y el mapa de luz =================
   Cada luz lleva sus datos en s.fm: {p: la del catálogo} o, escritos a mano o sacados de un archivo .ies, {p:"x"|"ies", w, lm, a, i, n}
   (w vatios, lm lúmenes, a ángulo de apertura en grados, i intensidad en candelas cada 5° desde abajo). Sin datos se supone una normal de su tipo.
   Cada ambiente guarda en r.lz para qué es, cuánta luz se quiere, los colores de pared, cielo y piso y la altura del plano de trabajo.
   La luz se calcula punto por punto (la que llega derecho de cada lámpara) más la que rebota en paredes, cielo y piso según su color,
   con un 80 % de mantenimiento (el polvo y los años). Es un cálculo para decidir: no cuenta los muebles. */
var LZ_T={luz:1,apl:1,lin:1,ref:1,vent:1};
var LZ_PRE=[["f9","Foco LED 9 W",9,800,200,"luz"],["f12","Foco LED 12 W",12,1100,200,"luz"],["f15","Foco LED 15 W",15,1500,200,"luz"],
  ["p12","Plafón LED 12 W",12,900,120,"luz"],["p18","Plafón LED 18 W",18,1450,120,"luz"],["p24","Plafón LED 24 W",24,2000,120,"luz"],
  ["s7","Ojo de buey LED 7 W",7,600,40,"luz"],["s5","Spot GU10 LED 5 W",5,420,36,"luz"],
  ["t18","Tubo LED 18 W (1.2 m)",18,2000,150,"lin"],["t36","Lámpara de 2 tubos LED 36 W",36,3600,130,"lin"],["c50","Campana LED 50 W (taller)",50,6500,100,"luz"],
  ["r30","Reflector LED 30 W",30,2700,110,"ref"],["r50","Reflector LED 50 W",50,4500,110,"ref"],["a6","Aplique LED 6 W",6,450,360,"apl"]];
var LZ_DEF={luz:"f12",apl:"a6",lin:"t18",ref:"r30"};
/* para qué es el ambiente: [clave, nombre, lux que se acostumbran, altura del plano de trabajo (m)] */
var LZ_USO=[["sala","Sala",150,.75],["comedor","Comedor",200,.75],["cocina","Cocina",300,.9],["dorm","Dormitorio",150,.6],["bano","Baño",200,.85],["estudio","Estudio u oficina",400,.75],
  ["pasillo","Pasillo",100,0],["gradas","Gradas",150,0],["garaje","Garaje o cochera",100,0],["taller","Taller",400,.85],["bodega","Bodega o clóset",100,0],["local","Tienda o local",400,.85],["lav","Lavandería",200,.9],["ext","Patio o exterior",50,0]];
/* colores y cuánta luz devuelven */
var LZ_W=[["blanco","Blanco",.8,"#ffffff"],["hueso","Hueso o marfil",.72,"#f4eedc"],["amarillo","Amarillo claro",.65,"#fae39a"],["beige","Beige o crema",.6,"#e6d3b0"],["celeste","Celeste o verde claro",.58,"#cde6e0"],
  ["grisc","Gris claro",.5,"#cfcfcf"],["rosa","Durazno o rosado",.5,"#f2c5ab"],["block","Block sin repello",.3,"#9b9b9b"],["madera","Madera o ladrillo",.28,"#a8734a"],["fuerte","Color fuerte (azul, rojo, verde)",.15,"#35538f"],["oscuro","Negro o muy oscuro",.07,"#2b2b2b"]];
var LZ_C=[["blanco","Blanco",.8],["falso","Cielo falso claro",.7],["lamina","Lámina a la vista",.35],["madera","Madera",.3],["oscuro","Oscuro",.1]];
var LZ_F=[["claro","Claro",.3],["medio","Medio",.2],["oscuro","Oscuro",.1]];
var LZ_FM=.8;
var LZK=KEY+"-luz",LZM=0;                        // el mapa de luz a la vista (de este aparato, no del plano)
try{LZM=localStorage.getItem(LZK)==="1"?1:0}catch(_){}

function lzBy(T,k){for(var i=0;i<T.length;i++)if(T[i][0]===k)return T[i];return null}
function lzPre(k){return lzBy(LZ_PRE,k)}
function lzNum(v,lo,hi){return typeof v==="number"&&v>=lo&&v<=hi?v:null}
/* los datos con que alumbra una pieza (null: no alumbra) */
function lzData(s){
  var f=s&&s.fm,p;
  if(f&&(f.p==="x"||f.p==="ies"))return{p:f.p,w:f.w,lm:f.lm,a:f.a||120,i:f.i||null,n:f.n||("Luminaria de "+lzFmt(f.w)+" W")};
  p=f&&lzPre(f.p);
  if(p)return{p:p[0],w:p[2],lm:p[3],a:p[4],n:p[1]};
  p=lzPre(LZ_DEF[s.t]);
  return p?{p:p[0],w:p[2],lm:p[3],a:p[4],n:p[1],def:true}:null;
}
function lzFmt(n){return String(Math.round(n*10)/10)}
/* lo que queda guardado de una luz y de un ambiente, revisado al abrir un plano */
function lzClean(s){
  var f=s.fm,o;
  if(f===undefined)return;
  if(!LZ_T[s.t]||!f||typeof f!=="object"){delete s.fm;return}
  if(f.p==="x"||f.p==="ies"){
    if(lzNum(f.w,.5,2000)==null||lzNum(f.lm,10,300000)==null){delete s.fm;return}
    o={p:f.p,w:f.w,lm:f.lm,a:lzNum(f.a,5,360)||120};
    if(f.p==="ies"){if(Array.isArray(f.i)&&f.i.length===37&&f.i.every(function(v){return lzNum(v,0,1e7)!=null}))o.i=f.i;if(typeof f.n==="string")o.n=f.n.slice(0,40)}
    s.fm=o;
  }else if(lzPre(f.p))s.fm={p:f.p};
  else delete s.fm;
}
function lzCleanRoom(r){
  var z=r.lz,o={};
  if(z===undefined)return;
  if(z&&typeof z==="object"){
    if(lzBy(LZ_USO,z.u))o.u=z.u;
    if(lzNum(z.e,10,3000)!=null)o.e=z.e;
    if(lzNum(z.h,0,3)!=null)o.h=z.h;
    if(lzBy(LZ_W,z.w))o.w=z.w;
    if(lzBy(LZ_C,z.c))o.c=z.c;
    if(lzBy(LZ_F,z.f))o.f=z.f;
    if(lzPre(z.p))o.p=z.p;
  }
  if(Object.keys(o).length)r.lz=o;else delete r.lz;
}
/* para qué es, según el nombre */
function lzGuess(r){
  var n=(r.n||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  var T=[["cocina",/cocin/],["comedor",/comedor/],["dorm",/dorm|cuarto|habitaci|recamara/],["bano",/bano|sanitario|\bwc\b/],["estudio",/estudio|oficina|despacho/],["pasillo",/pasillo|corredor|vestibulo/],["gradas",/grada|escalera/],
    ["garaje",/garaje|cochera|parqueo/],["taller",/taller/],["bodega",/bodega|closet|vestidor|despensa/],["local",/tienda|local/],["lav",/lavander|pila/],["ext",/patio|terraza|porche|jardin|balcon/],["sala",/sala|loft|estar/]],i;
  for(i=0;i<T.length;i++)if(T[i][1].test(n))return T[i][0];
  return r.ex?"ext":"sala";
}
function lzCfg(r){
  var z=r.lz||{},u=lzBy(LZ_USO,z.u)?z.u:lzGuess(r),U=lzBy(LZ_USO,u);
  return{u:u,e:z.e>0?z.e:U[2],h:z.h>=0&&z.h!=null?z.h:U[3],w:lzBy(LZ_W,z.w)?z.w:(r.ex?"block":"hueso"),c:lzBy(LZ_C,z.c)?z.c:(rmRoofOn(r)?"lamina":"blanco"),f:lzBy(LZ_F,z.f)?z.f:"claro",p:lzPre(z.p)?z.p:"f12"};
}

/* ---------- cómo reparte la luz: la intensidad (cd) según el ángulo desde abajo, y qué parte sale hacia arriba ---------- */
var LZD={};
function lzDist(d){
  var key=d.lm+"|"+d.a+"|"+(d.i?d.i.join(","):"");
  if(LZD[key])return LZD[key];
  var out,rad=Math.PI/180;
  if(d.i){
    var flux=0,up=0,k,z;
    for(k=0;k<36;k++){z=2*Math.PI*(Math.cos(k*5*rad)-Math.cos((k+1)*5*rad))*(d.i[k]+d.i[k+1])/2;flux+=z;if(k>=18)up+=z}
    var K=flux>0?d.lm/flux:0;
    out={I:function(t){var j=Math.min(35,Math.max(0,Math.floor(t/5))),u=t/5-j;return(d.i[j]*(1-u)+d.i[j+1]*u)*K},up:flux>0?up/flux:0,lm:d.lm};
  }else if(d.a>=300){
    var J0=d.lm/(4*Math.PI);                                        // parejo a todos lados (un aplique)
    out={I:function(){return J0},up:.5,lm:d.lm};
  }else if(d.a>=170){                                               // un foco: más fuerte hacia abajo que hacia los lados
    var m=d.a/2,c=Math.cos(m*rad),tot=(1-c)+(1-c*c)/2,I0=d.lm/(Math.PI*tot);
    out={I:function(t){return t<=m?I0*(1+Math.cos(t*rad))/2:0},up:c<0?(-c-c*c/2)/tot:0,lm:d.lm};
  }else{
    var n=Math.log(.5)/Math.log(Math.cos(d.a*rad/2)),J=d.lm*(n+1)/(2*Math.PI);
    out={I:function(t){return t<90?J*Math.pow(Math.cos(t*rad),n):0},up:0,lm:d.lm};
  }
  LZD[key]=out;return out;
}
/* qué parte de la luz de un rectángulo llega derecho al rectángulo paralelo de enfrente (X, Y: sus lados entre la distancia) */
function lzFF(X,Y){
  var a=1+X*X,b=1+Y*Y;
  return 2/(Math.PI*X*Y)*(Math.log(Math.sqrt(a*b/(a+b-1)))+X*Math.sqrt(b)*Math.atan(X/Math.sqrt(b))+Y*Math.sqrt(a)*Math.atan(Y/Math.sqrt(a))-X*Math.atan(X)-Y*Math.atan(Y));
}
/* los lux que suma el rebote: área y perímetro del piso, alto de la lámpara sobre el plano, lúmenes que llegan derecho al plano, a las paredes y al cielo, y cuánto devuelve cada uno */
function lzRebote(A,P,hm,df,dw,dc,rw,rc,rf){
  var s=P/2,q=s*s/4-A,a=s/2+Math.sqrt(Math.max(0,q)),b=A/a,F=lzFF(a/Math.max(.2,hm),b/Math.max(.2,hm)),G=Math.min(.5,A*(1-F)/(P*Math.max(.2,hm)));
  var fc=dc,fw=dw,ff=df,k,nc,nw,nf;
  for(k=0;k<60;k++){
    nc=dc+rw*fw*G+rf*ff*F;
    nw=dw+rc*fc*(1-F)+rw*fw*(1-2*G)+rf*ff*(1-F);
    nf=df+rc*fc*F+rw*fw*G;
    fc=nc;fw=nw;ff=nf;
  }
  return Math.max(0,ff-df)/A;
}
/* a qué altura cuelga una luz de techo en un punto del ambiente */
function lzTecho(inf,x,y){return(inf.roof?rmRoofH(inf.r,inf.bb,x,y):rmHt(inf.r))-.05}
/* las luces puestas en este ambiente: [{s, x, y, h, d}] */
function lzDe(inf){
  var out=[];
  S.syms.forEach(function(s){
    if(s.on===0||!LZ_T[s.t]||!rmIn(inf.cor,s.x,s.y))return;
    var d=lzData(s);if(!d)return;
    var h2=symAltura(s);
    out.push({s:s,x:s.x,y:s.y,h:h2!=null?Math.min(h2,lzTecho(inf,s.x,s.y)):lzTecho(inf,s.x,s.y),d:d});
  });
  return out;
}
/* la luz del ambiente con las lámparas L: una rejilla de puntos del plano de trabajo, promedio, el punto más oscuro y cuánto puso el rebote */
function lzCalc(inf,L,cfg,paso){
  var ppm=S.ppm,poly=inf.poly,bb=rmBB(poly),w=(bb.x1-bb.x0)/ppm,l=(bb.y1-bb.y0)/ppm;
  var st=paso||Math.max(.12,Math.sqrt(w*l/1400)),nx=Math.max(2,Math.round(w/st)),ny=Math.max(2,Math.round(l/st)),v=[],sum=0,n=0,i,j,k,x,y,e,dir=L.map(function(q){return lzDist(q.d)});
  for(j=0;j<ny;j++)for(i=0;i<nx;i++){
    x=bb.x0+(i+.5)*(bb.x1-bb.x0)/nx;y=bb.y0+(j+.5)*(bb.y1-bb.y0)/ny;
    if(!rmIn(poly,x,y)){v.push(-1);continue}
    e=0;
    for(k=0;k<L.length;k++){
      var dh=L[k].h-cfg.h;if(dh<=.03)continue;
      var dx=(x-L[k].x)/ppm,dy=(y-L[k].y)/ppm,r=Math.sqrt(dx*dx+dy*dy),d2=r*r+dh*dh;
      e+=dir[k].I(Math.atan2(r,dh)*180/Math.PI)*dh/(d2*Math.sqrt(d2));
    }
    v.push(e);sum+=e;n++;
  }
  var A=inf.area,D=n?sum/n:0,lm=0,up=0,hm=0;
  L.forEach(function(q,k){lm+=q.d.lm;up+=q.d.lm*dir[k].up;hm+=Math.max(.2,q.h-cfg.h)});
  hm=L.length?hm/L.length:Math.max(.2,inf.ht-cfg.h);
  var df=Math.min(D*A,lm-up),dw=Math.max(0,lm-up-df);
  var ab=inf.gross>0?Math.min(.8,(inf.open||0)/inf.gross):0;              // puertas y ventanas devuelven muy poco
  var rw=lzBy(LZ_W,cfg.w)[2]*(1-ab)+.1*ab,rc=cfg.u==="ext"?0:lzBy(LZ_C,cfg.c)[2],rf=lzBy(LZ_F,cfg.f)[2];
  var ind=L.length?lzRebote(A,inf.perim,hm,df,dw,up,rw,rc,rf):0;
  /* el punto más oscuro sin contar la orilla pegada a las paredes */
  var bx=Math.min(Math.floor(.3/(w/nx)),Math.floor(nx/4)),by=Math.min(Math.floor(.3/(l/ny)),Math.floor(ny/4)),min=1e12,max=0;
  for(j=0;j<ny;j++)for(i=0;i<nx;i++){
    k=j*nx+i;if(v[k]<0)continue;
    v[k]=(v[k]+ind)*LZ_FM;
    if(i>=bx&&i<nx-bx&&j>=by&&j<ny-by){min=Math.min(min,v[k]);max=Math.max(max,v[k])}
  }
  var avg=(D+ind)*LZ_FM;
  return{v:v,nx:nx,ny:ny,bb:bb,avg:avg,min:min<1e12?min:avg,max:max||avg,ind:ind*LZ_FM,w:L.reduce(function(t,q){return t+q.d.w},0),n:L.length};
}
/* ---------- cómo van: n lámparas repartidas parejo (los espacios lo más cuadrados posible, sin poner de más) ---------- */
function lzMalla(inf,n){
  var bb=rmBB(inf.poly),W=bb.x1-bb.x0,L=bb.y1-bb.y0,best=null,nx,ny,sc;
  for(nx=1;nx<=n;nx++){ny=Math.ceil(n/nx);sc=Math.abs(Math.log((W/nx)/(L/ny)))+2*(nx*ny-n)/n;if(!best||sc<best.sc-1e-9)best={nx:nx,ny:ny,sc:sc}}
  var pts=[],i,j,x,y;
  for(j=0;j<best.ny;j++)for(i=0;i<best.nx;i++){
    x=bb.x0+(i+.5)*W/best.nx;y=bb.y0+(j+.5)*L/best.ny;
    if(rmIn(inf.poly,x,y))pts.push([Math.round(x*10)/10,Math.round(y*10)/10]);
  }
  return{nx:best.nx,ny:best.ny,pts:pts};
}
/* cuántas de la lámpara d hacen falta para los lux pedidos (fijas: las que ya están y no se cambian, como los apliques) */
function lzNecesarias(inf,d,cfg,fijas){
  var A=inf.area,m,L,r,prev=-1,last=null,n0=Math.max(1,Math.floor((cfg.e*A-(fijas||[]).reduce(function(t,q){return t+q.d.lm},0))/(d.lm*LZ_FM*1.3))),n;
  if(fijas&&fijas.length){r=lzCalc(inf,fijas,cfg,.25);if(r.avg>=cfg.e*.9)return{n:0,nx:0,ny:0,pts:[],r:lzCalc(inf,fijas,cfg)}}
  for(n=n0;n<=160;n++){
    m=lzMalla(inf,n);if(m.pts.length===prev||!m.pts.length)continue;prev=m.pts.length;
    L=m.pts.map(function(p){return{x:p[0],y:p[1],h:lzTecho(inf,p[0],p[1]),d:d}}).concat(fijas||[]);
    r=lzCalc(inf,L,cfg,.25);
    last={n:m.pts.length,nx:m.nx,ny:m.ny,pts:m.pts,r:r};
    if(r.avg>=cfg.e*.9)break;          // hasta 10 % menos de lo pedido se da por bueno
  }
  if(last)last.r=lzCalc(inf,last.pts.map(function(p){return{x:p[0],y:p[1],h:lzTecho(inf,p[0],p[1]),d:d}}).concat(fijas||[]),cfg);
  return last;
}
function lzPreData(k){var p=lzPre(k);return{p:p[0],w:p[2],lm:p[3],a:p[4],n:p[1]}}

/* ---------- los colores del mapa: azul poca luz, verde la justa, amarillo y naranja de sobra ---------- */
var LZ_STOPS=[[0,[23,37,84]],[.35,[37,99,235]],[.7,[20,184,166]],[1,[34,197,94]],[1.4,[190,220,50]],[2,[250,204,21]],[3,[249,115,22]]];
function lzColor(q){
  var S0=LZ_STOPS,i;
  for(i=1;i<S0.length;i++)if(q<=S0[i][0]){var a=S0[i-1],b=S0[i],t=(q-a[0])/(b[0]-a[0]);return a[1].map(function(c,k){return Math.round(c+(b[1][k]-c)*t)})}
  return S0[S0.length-1][1];
}
/* la rejilla pintada como imagen (un punto por celda) */
function lzImg(res,e,esc){
  var c=document.createElement("canvas"),x=c.getContext("2d");c.width=res.nx;c.height=res.ny;
  var im=x.createImageData(res.nx,res.ny),i;
  for(i=0;i<res.v.length;i++){
    var v=res.v[i],q=lzColor(Math.max(0,v<0?res.avg:v)/e),o=i*4;
    im.data[o]=q[0];im.data[o+1]=q[1];im.data[o+2]=q[2];im.data[o+3]=255;
  }
  x.putImageData(im,0,0);
  if(!esc)return c.toDataURL();
  var g=document.createElement("canvas"),y=g.getContext("2d");g.width=res.nx*esc;g.height=res.ny*esc;
  y.imageSmoothingEnabled=true;y.imageSmoothingQuality="high";y.drawImage(c,0,0,g.width,g.height);
  return g.toDataURL();
}

/* ---------- el mapa de luz sobre el plano (solo en pantalla) ---------- */
var LZC={};
function lzMapaOn(v){LZM=v?1:0;try{localStorage.setItem(LZK,LZM?"1":"0")}catch(_){}render();lzPill()}
function lzCuartos(){return rmInfos().filter(function(q){return q.ok&&!q.dup&&lzDe(q).length})}
function lzDraw(g){
  if(!LZM)return;
  lzCuartos().forEach(function(inf){
    var L=lzDe(inf),cfg=lzCfg(inf.r),sig=JSON.stringify([inf.poly,cfg,S.ppm,inf.ht,inf.r.tk,inf.r.td,inf.r.hb,L.map(function(q){return[q.x,q.y,q.h,q.d.p,q.d.lm,q.d.a]})]),c=LZC[inf.r.id];
    if(!c||c.sig!==sig){var res=lzCalc(inf,L,cfg);c=LZC[inf.r.id]={sig:sig,res:res,url:lzImg(res,cfg.e,8),e:cfg.e}}
    var id="lzc_"+inf.r.id,bb=c.res.bb,gg=el(g,"g",{class:"lzmapa"}),df=el(gg,"defs",{}),cp=el(df,"clipPath",{id:id});
    el(cp,"polygon",{points:inf.poly.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" ")});
    el(gg,"image",{href:c.url,x:f1(bb.x0),y:f1(bb.y0),width:f1(bb.x1-bb.x0),height:f1(bb.y1-bb.y0),preserveAspectRatio:"none",opacity:.5,"clip-path":"url(#"+id+")"});
  });
}
function lzDrawTxt(g){
  if(!LZM)return;
  lzCuartos().forEach(function(inf){
    var c=LZC[inf.r.id];if(!c)return;
    var x=inf.lab[0],y=inf.lab[1]+rmLabGeom(inf).s2*3+4;
    tx(g,x,y,Math.round(c.res.avg)+" lux (ideal "+c.e+")",{size:12.5,anchor:"middle",fill:c.res.avg<c.e*.8?"#b91c1c":"#14532d",jit:.2,halo:3});
  });
}
/* la pastilla «Mapa de luz ✕» para apagarlo de un toque */
function lzPill(){
  var p=$("lzPill"),on=!!LZM&&!DET_RECORTE&&lzCuartos().length>0;
  if(!p){
    if(!on)return;
    p=h("div",{id:"lzPill"},[h("span",{text:"Mapa de luz"}),mkBtn("✕","mini",function(){lzMapaOn(0);toast("Mapa de luz escondido","Ver",function(){lzMapaOn(1)})},"Esconder el mapa de luz")]);
    $("viewPlan").appendChild(p);
  }
  p.hidden=!on;
}

/* ---------- los renglones de la Lista: cuántas de cuántos vatios ---------- */
function lzFilas(list){
  var g={},ks=[];
  list.forEach(function(s){
    var f=s.fm&&lzData(s),k=f?[f.n,lzFmt(f.w),Math.round(f.lm)].join("|"):"";
    if(!g[k]){g[k]={d:f,l:[]};ks.push(k)}
    g[k].l.push(s);
  });
  ks.sort(function(a,b){return a===""?1:(b===""?-1:g[b].d.w-g[a].d.w)});
  return ks.map(function(k){var q=g[k];return{d:q.d,l:q.l,k:k?"_"+k.replace(/[^a-z0-9]+/gi,""):""}});
}
function lzDesc(d){var w=lzFmt(d.w)+" W";return d.n+(d.n.indexOf(w)<0?" · "+w:"")+" ("+Math.round(d.lm)+" lm)"}      // si el nombre ya trae los vatios, no se repiten
function lzTotalW(list){return list.reduce(function(t,s){var d=LZ_T[s.t]&&s.fm&&lzData(s);return t+(d?d.w:0)},0)}

/* ---------- el archivo .ies del fabricante (fotometría) ---------- */
function lzIES(txt){
  var ls=String(txt).replace(/\r/g,"").split("\n"),i,ini=-1,tilt="",nom="";
  for(i=0;i<ls.length;i++){
    var m=/^\s*TILT\s*=\s*(.*)$/i.exec(ls[i]);
    if(m){tilt=m[1].trim().toUpperCase();ini=i+1;break}
    var k=/^\s*\[(LUMINAIRE|LUMCAT)\]\s*(.+)$/i.exec(ls[i]);
    if(k&&(!nom||k[1].toUpperCase()==="LUMINAIRE"))nom=k[2].trim();
  }
  if(ini<0)return null;
  var N=ls.slice(ini).join(" ").split(/[\s,]+/).filter(Boolean).map(Number),p=0;
  if(tilt==="INCLUDE"){p++;var nt=N[p++];p+=2*nt}
  var nl=N[p++],lpl=N[p++],mult=N[p++],nv=N[p++],nh=N[p++],tipo=N[p++];p+=4;var bf=N[p++];p++;var w=N[p++];
  if(!(nv>=2&&nv<=1000&&nh>=1&&nh<=400&&mult>0))return null;
  var V=N.slice(p,p+nv);p+=nv+nh;
  if(V.length!==nv||N.length<p+nv*nh)return null;
  var I=[],j,hh;
  for(j=0;j<nv;j++){var s=0;for(hh=0;hh<nh;hh++)s+=N[p+hh*nv+j];I.push(s/nh*mult*(bf>0?bf:1))}
  function en(t){                                                  // la intensidad a t grados desde abajo (fuera de lo medido: nada)
    if(t<V[0]-.01||t>V[nv-1]+.01)return 0;
    for(var q=1;q<nv;q++)if(t<=V[q]+1e-9){var u=(t-V[q-1])/((V[q]-V[q-1])||1);return I[q-1]*(1-u)+I[q]*u}
    return I[nv-1];
  }
  var prof=[],flux=0,rad=Math.PI/180;
  for(j=0;j<37;j++)prof.push(Math.round(Math.max(0,en(j*5))*10)/10);
  for(j=0;j<36;j++)flux+=2*Math.PI*(Math.cos(j*5*rad)-Math.cos((j+1)*5*rad))*(prof[j]+prof[j+1])/2;
  if(!(flux>0))return null;
  var max=Math.max.apply(null,prof),a=360;
  for(j=0;j<=180;j++)if(en(j)<max/2&&j>0&&en(j-1)>=max/2){a=Math.min(360,2*j);break}
  return{p:"ies",w:Math.max(.5,Math.round((w>0?w:flux/90)*10)/10),lm:Math.round(flux),a:Math.max(5,a),i:prof,n:(nom||"Luminaria .ies").slice(0,40)};
}
function lzPedirIES(cb){
  var inp=h("input",{type:"file",accept:".ies,.IES,text/plain",class:"sr"});
  inp.addEventListener("change",function(){
    var f=inp.files&&inp.files[0];inp.remove();if(!f)return;
    if(f.size>2e6){toast("Ese archivo es muy grande para ser un .ies");return}
    var rd=new FileReader();
    rd.onload=function(){var d=lzIES(rd.result);if(!d){toast("No pude leer ese archivo: tiene que ser un .ies (fotometría IESNA)");return}
      toast("Fotometría leída: "+lzFmt(d.w)+" W · "+d.lm+" lm · apertura "+d.a+"°");cb(d)};
    rd.readAsText(f);
  });
  document.body.appendChild(inp);inp.click();
}

/* ---------- la página «Luz» en la tarjeta de una luminaria ---------- */
function lzSelect(cur,conIes,solo,fn,lab){
  var sl=h("select",{"aria-label":lab,class:"tipo"});
  LZ_PRE.forEach(function(p){if(solo&&!solo[p[5]])return;var op=h("option",{value:p[0],text:p[1]+" · "+p[3]+" lm"});if(p[0]===cur)op.selected=true;sl.appendChild(op)});
  if(cur==="x"||cur==="ies")sl.appendChild(h("option",{value:cur,text:cur==="ies"?"La del archivo .ies":"Otra (mis datos)",selected:"selected"}));
  else if(conIes)sl.appendChild(h("option",{value:"x",text:"Otra (escribo los datos)"}));
  if(conIes)sl.appendChild(h("option",{value:"leer",text:"Leer un archivo .ies…"}));
  sl.addEventListener("change",function(){fn(sl.value)});
  return sl;
}
function lzCuartoDe(o){return rmInfos().filter(function(q){return q.ok&&!q.dup&&rmIn(q.cor,o.x,o.y)})[0]||null}
function lzPonDatos(o,fm){var c=selObj();if(!c||c.id!==o.id)c=symById(o.id);if(!c)return;if(fm)c.fm=fm;else delete c.fm;commit();renderInsp()}
function lzCard(box,o){
  var d=lzData(o),w=h("div",{class:"lzbox"});
  if(!d){                                    // el ventilador: solo si lleva luz
    w.appendChild(h("div",{class:"acts l"},[mkBtn("Este ventilador lleva luz","mini",function(){lzPonDatos(o,{p:"f9"})},"Agregarle la luz para el cálculo")]));
    box.appendChild(w);return;
  }
  var sl=lzSelect(d.p,true,null,function(v){
    if(v==="leer"){lzPedirIES(function(x){lzPonDatos(o,x)});sl.value=d.p;return}
    if(v==="x")lzPonDatos(o,{p:"x",w:d.w,lm:d.lm,a:d.a});else lzPonDatos(o,{p:v});
  },"Qué luminaria es");
  w.appendChild(sl);
  function num(lab,val,lo,hi,k,tip){
    var i=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":tip});i.value=lzFmt(val);
    i.addEventListener("change",function(){var n=parseFloat(String(i.value).replace(",","."));if(!(n>=lo&&n<=hi)){toast(tip+": de "+lo+" a "+hi);i.value=lzFmt(val);return}
      var f={p:"x",w:d.w,lm:d.lm,a:d.a};f[k]=n;lzPonDatos(o,f)});
    i.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();i.blur()}});
    return h("label",{class:"f lzn"},[lab,i]);
  }
  w.appendChild(h("div",{class:"lzr"},[num("Vatios",d.w,.5,2000,"w","Vatios"),num("Lúmenes",d.lm,10,300000,"lm","Lúmenes"),num("Ángulo °",d.a,5,360,"a","Ángulo de apertura")]));
  if(d.def)w.appendChild(h("p",{class:"fine",text:"Sin datos todavía: se toma como "+d.n+" (mira la caja de tu lámpara)."}));
  var q=lzCuartoDe(o);
  if(q){
    var L=lzDe(q),cfg=lzCfg(q.r),r=lzCalc(q,L,cfg,.25);
    w.appendChild(h("p",{class:"fine lzsum",text:"En «"+(q.r.n||"Cuarto")+"»: "+L.length+(L.length===1?" luz":" luces")+" · "+lzFmt(r.w)+" W · unos "+Math.round(r.avg)+" lux (para "+lzBy(LZ_USO,cfg.u)[1].toLowerCase()+": "+cfg.e+")"}));
  }
  var bs=[mkBtn("¿Cuántas van aquí?","mini on",function(){var c=lzCuartoDe(o);if(!c){toast("Pon un cuarto («Cuarto») para calcular cuántas luces van");return}lzDlg(c.r.id,d.p==="x"||d.p==="ies"?{d:d}:{p:d.p})},"Calcular cuántas luces van en este ambiente y cómo")];
  if(q&&o.fm)bs.push(mkBtn("Igual a todas aquí","mini",function(){
    var n=0;lzDe(q).forEach(function(k){if(k.s.id!==o.id&&k.s.t===o.t){k.s.fm=JSON.parse(JSON.stringify(o.fm));n++}});
    if(!n){toast("No hay otra igual en este ambiente");return}
    commit();renderInsp();toast("Listo: "+(n+1)+" luces de "+lzFmt(d.w)+" W","Deshacer",undo);
  },"Poner estos datos a las demás del mismo tipo en este ambiente"));
  w.appendChild(h("div",{class:"acts l"},bs));
  box.appendChild(w);
}

/* ---------- lo del ambiente ---------- */
function lzSeccion(id,kids){
  var q=rmInfoOf(id);if(!q||!q.ok||q.dup)return;
  var L=lzDe(q),cfg=lzCfg(q.r),U=lzBy(LZ_USO,cfg.u);
  kids.push(h("div",{class:"sec",text:"Iluminación"}));
  var t;
  if(L.length){var r=lzCalc(q,L,cfg,.2);t=L.length+(L.length===1?" luz":" luces")+" · "+lzFmt(r.w)+" W · unos "+Math.round(r.avg)+" lux. Para "+U[1].toLowerCase()+" se acostumbran "+cfg.e+"."}
  else t="Sin luces todavía. Para "+U[1].toLowerCase()+" se acostumbran "+cfg.e+" lux.";
  kids.push(h("p",{class:"fine",text:t}));
  kids.push(h("div",{class:"acts l"},[mkBtn("Calcular iluminación","mini on",function(){lzDlg(id)},"Cuántas luces van, de cuántos vatios y cómo se ponen"),
    mkTog("Mapa de luz",!!LZM,function(){lzMapaOn(!LZM);roomDlg(id)},"Ver en el plano el mapa de luz de los ambientes")]));
}

/* ---------- la calculadora ---------- */
function lzSel(T,cur,fn,lab,txt,color){
  var sl=h("select",{"aria-label":lab,class:"tipo"});
  T.forEach(function(q){var op=h("option",{value:q[0],text:txt(q)});if(q[0]===cur)op.selected=true;sl.appendChild(op)});
  sl.addEventListener("change",function(){fn(sl.value)});
  var sw=null;if(color){sw=h("span",{class:"lzsw"});sw.style.background=color}
  return h("label",{class:"f"},[lab,sw?h("span",{class:"lzc"},[sw,sl]):sl]);
}
/* pre: {p: clave} o {d: datos propios} con que entra la lámpara */
function lzDlg(id,pre){
  var d=$("dlg");d.textContent="";
  var q=rmInfoOf(id);if(!q||!q.ok){d.hidden=true;return}
  var r=ambRoom(id),cfg=lzCfg(r),dat=pre&&pre.d?pre.d:lzPreData(pre&&pre.p&&lzPre(pre.p)&&/^(luz|lin)$/.test(lzPre(pre.p)[5])?pre.p:cfg.p);
  var cual=dat.p;
  function cerrar(){d._lz=null;d.hidden=true;render();renderInsp()}
  function otra(x){lzDlg(id,x||(cual==="x"||cual==="ies"?{d:dat}:{p:cual}))}
  function set(k,v){r.lz=r.lz||{};if(v===null)delete r.lz[k];else r.lz[k]=v;commit();otra()}
  function num(lab,val,lo,hi,fn){
    var i=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":lab});i.value=lzFmt(val);
    i.addEventListener("change",function(){var n=parseFloat(String(i.value).replace(",","."));if(!(n>=lo&&n<=hi)){toast(lab+": de "+lo+" a "+hi);i.value=lzFmt(val);return}fn(n)});
    i.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();i.blur()}});
    return h("label",{class:"f"},[lab,i]);
  }
  d._lz=id;
  var kids=[h("h3",{text:"Luz en «"+(r.n||"Cuarto")+"»"})];
  kids.push(h("p",{class:"fine",text:rmA(q.area)+" "+rmAU()+" · alto "+(q.roof?rmL(rmHt(r))+" a "+rmL(rmHb(r))+" "+unAb():lenTextM(q.ht))}));
  kids.push(lzSel(LZ_USO,cfg.u,function(v){r.lz=r.lz||{};r.lz.u=v;delete r.lz.e;delete r.lz.h;commit();otra()},"Para qué es",function(x){return x[1]+" · "+x[2]+" lux"}));
  kids.push(h("div",{class:"lzr"},[num("Lux que quiero",cfg.e,10,3000,function(n){set("e",n)}),num("Alto de la mesa (m)",cfg.h,0,3,function(n){set("h",n)})]));
  kids.push(lzSel(LZ_W,cfg.w,function(v){set("w",v)},"Color de las paredes",function(x){return x[1]+" ("+Math.round(x[2]*100)+" %)"},lzBy(LZ_W,cfg.w)[3]));
  if(cfg.u!=="ext")kids.push(h("div",{class:"lzr"},[lzSel(LZ_C,cfg.c,function(v){set("c",v)},"Cielo",function(x){return x[1]}),lzSel(LZ_F,cfg.f,function(v){set("f",v)},"Piso",function(x){return x[1]})]));
  kids.push(h("label",{class:"f"},["Luminaria",lzSelect(cual,false,{luz:1,lin:1},function(v){r.lz=r.lz||{};r.lz.p=v;commit();otra({p:v})},"Luminaria")]));
  /* el resultado */
  var todas=lzDe(q),mias=todas.filter(function(k){return k.s.t==="luz"||k.s.t==="lin"}),fijas=todas.filter(function(k){return mias.indexOf(k)<0});
  var N=lzNecesarias(q,dat,cfg,fijas),res=h("div",{class:"lzres"});
  if(N&&N.n){
    res.appendChild(h("p",{class:"lzbig",text:"Van "+N.n+" de "+lzFmt(dat.w)+" W"+(N.n>1&&N.n===N.nx*N.ny?" ("+N.ny+" fila"+(N.ny===1?"":"s")+" de "+N.nx+")":"")+" = "+lzFmt(N.n*dat.w)+" W"}));
  }else res.appendChild(h("p",{class:"lzbig",text:N?"Con las que ya hay alcanza":"No alcanza ni con 160: elige una lámpara más fuerte"}));
  if(N){
    res.appendChild(lzVista(q,N,dat,cfg,fijas));
    var ev=N.r.avg,par=N.r.min/N.r.avg;
    res.appendChild(h("p",{class:"fine",text:"Quedan unos "+Math.round(ev)+" lux (se quieren "+cfg.e+"). El rincón más oscuro: "+Math.round(N.r.min)+" lux"+(par<.45?": queda disparejo, mejor más lámparas de menos vatios.":".")}));
    res.appendChild(h("p",{class:"fine",text:"De esos, "+Math.round(N.r.ind)+" lux son rebote de paredes, cielo y piso."+(lzBy(LZ_W,cfg.w)[2]<.35?" Con paredes más claras harían falta menos.":"")}));
    if(ev<cfg.e*.9&&N.n>=1)res.appendChild(h("p",{class:"sdi armwarn",text:"No llega a lo pedido: usa una lámpara más fuerte."}));
  }
  if(mias.length){var hoy=lzCalc(q,todas,cfg,.2);res.appendChild(h("p",{class:"fine",text:"Ahora hay "+mias.length+(mias.length===1?" luz":" luces")+": unos "+Math.round(hoy.avg)+" lux."}))}
  kids.push(res);
  if(N&&N.n){
    kids.push(h("div",{class:"acts l"},[mkBtn("Poner así en el plano","on",function(){lzPoner(id,N.pts,dat);cerrar()},"Coloca las lámparas en esos lugares (mueve las que ya están)")]));
    /* otras formas de llegar a lo mismo */
    var alt=["f9","f12","p18","p24","s7","t36"].filter(function(k){return k!==cual}),row=h("div",{class:"acts l lzalt"});
    alt.forEach(function(k){
      var a=lzPreData(k),m=lzNecesarias(q,a,cfg,fijas);if(!m||!m.n||m.n>60)return;
      row.appendChild(mkBtn(m.n+" × "+lzFmt(a.w)+" W "+lzCorto(a),"mini",function(){r.lz=r.lz||{};r.lz.p=k;commit();otra({p:k})},"Calcular con "+a.n));
    });
    kids.push(h("div",{class:"sec",text:"O bien (toca para verlo)"}),row);
  }
  kids.push(h("div",{class:"acts"},[mkTog("Mapa de luz en el plano",!!LZM,function(){lzMapaOn(!LZM);otra()},"Ver u ocultar el mapa de luz sobre el plano"),mkBtn("Cerrar","",cerrar)]));
  kids.push(h("p",{class:"fine",text:"Es un cálculo para decidir: no cuenta muebles y supone 80 % de mantenimiento."}));
  d.appendChild(h("div",{class:"box lzdlg"},kids));d.hidden=false;
}
function lzCorto(a){var p=lzPre(a.p);if(!p)return"";return p[0].charAt(0)==="f"?"foco":(p[0].charAt(0)==="p"?"plafón":(p[0].charAt(0)==="s"?"ojo de buey":"tubos"))}
/* el dibujito: el cuarto, dónde van las lámparas y el mapa */
function lzVista(q,N,dat,cfg,fijas){
  var bb=rmBB(q.poly),W=bb.x1-bb.x0,L=bb.y1-bb.y0,k=Math.min(290/W,220/L),cw=Math.max(1,Math.round(W*k)),ch=Math.max(1,Math.round(L*k)),cv=h("canvas",{class:"lzcv","aria-label":"Dónde van las lámparas: "+N.n});
  var dpr=Math.min(3,window.devicePixelRatio||1);cv.width=(cw+4)*dpr;cv.height=(ch+4)*dpr;cv.style.width=(cw+4)+"px";cv.style.height=(ch+4)+"px";
  var x=cv.getContext("2d");x.scale(dpr,dpr);x.translate(2,2);
  function P(p){return[(p[0]-bb.x0)*k,(p[1]-bb.y0)*k]}
  function camino(){x.beginPath();q.poly.forEach(function(p,i){var a=P(p);if(i)x.lineTo(a[0],a[1]);else x.moveTo(a[0],a[1])});x.closePath()}
  var img=new Image();
  img.onload=function(){
    x.save();camino();x.clip();x.globalAlpha=.6;x.imageSmoothingEnabled=true;x.drawImage(img,0,0,cw,ch);x.restore();
    camino();x.strokeStyle="#1f2a44";x.lineWidth=2;x.stroke();
    N.pts.concat(fijas.map(function(f){return[f.x,f.y]})).forEach(function(p,i){
      var a=P(p),mia=i<N.pts.length;
      x.beginPath();x.arc(a[0],a[1],mia?8:6,0,7);x.fillStyle=mia?"#fff7cc":"#e5e7eb";x.fill();x.lineWidth=2;x.strokeStyle="#7c2d12";x.stroke();
      x.beginPath();x.moveTo(a[0]-4,a[1]);x.lineTo(a[0]+4,a[1]);x.moveTo(a[0],a[1]-4);x.lineTo(a[0],a[1]+4);x.stroke();
    });
    if(N.nx>1){x.fillStyle="#0f172a";x.font="600 11px system-ui";x.textAlign="center";x.fillText("cada "+lenTextM((bb.x1-bb.x0)/N.nx/S.ppm),cw/2,ch-6)}
  };
  img.src=lzImg(N.r,cfg.e,8);
  return cv;
}
/* poner las lámparas donde dice el cálculo: las del techo que ya están se mueven (conservan su interruptor), las que faltan se agregan y las que sobran se quitan */
function lzPoner(id,pts,dat){
  var q=rmInfoOf(id);if(!q)return;
  var p=lzPre(dat.p),tipo=p?p[5]:"luz";if(tipo!=="lin")tipo="luz";
  function orden(a,b){return Math.round(a[1]/20)-Math.round(b[1]/20)||a[0]-b[0]}
  var old=lzDe(q).filter(function(k){return(k.s.t==="luz"||k.s.t==="lin")&&!k.s.lk}).map(function(k){return k.s}).sort(function(a,b){return orden([a.x,a.y],[b.x,b.y])});
  var nuevos=pts.slice().sort(orden),fm=dat.p==="x"||dat.p==="ies"?JSON.parse(JSON.stringify(dat)):{p:dat.p},sw=null,puestas=[];
  delete fm.def;if(fm.p==="x"){delete fm.n;delete fm.i}
  if(S.links)Object.keys(S.links).forEach(function(k){if(!sw&&old.some(function(s){return S.links[k].indexOf(s.id)>=0}))sw=k});
  nuevos.forEach(function(pt,i){
    var s=old[i];
    if(!s){s=addSym(tipo,pt[0],pt[1]);if(old[0]&&old[0].rot)s.rot=old[0].rot;if(sw&&sw!=="-"){(S.links[sw]=S.links[sw]||[]).push(s.id)}}
    else{s.x=pt[0];s.y=pt[1];s.t=tipo}
    if(tipo==="luz"){s.r=13;delete s.ah}
    s.fm=JSON.parse(JSON.stringify(fm));puestas.push(s);
  });
  var fuera=old.slice(nuevos.length);
  if(fuera.length){
    S.syms=S.syms.filter(function(s){return fuera.indexOf(s)<0});
    if(S.links)Object.keys(S.links).forEach(function(k){S.links[k]=S.links[k].filter(function(x){return!fuera.some(function(s){return s.id===x})});if(!S.links[k].length)delete S.links[k]});
  }
  sel=null;ms=null;commit();render();
  toast("Listo: "+puestas.length+(puestas.length===1?" lámpara":" lámparas")+" de "+lzFmt(dat.w)+" W en «"+(q.r.n||"Cuarto")+"»","Deshacer",undo);
}
