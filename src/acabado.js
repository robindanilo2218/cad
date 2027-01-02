/* ================= CAPAS Y ACABADOS DE LAS PAREDES =================
   Block: cada cara va con su acabado (block visto, repello, cernido, alisado o azulejo), con o sin pintura. Lo de toda la casa,
   por dentro y por fuera, se guarda en S.par.acab = {i,e}; lo distinto de una pared, en w.ac = {p,m} (p: el lado sg>0).
   De aquí salen los materiales de la Lista y las cantidades de las cotizaciones. También dibuja las capas de la tabla yeso. */
var ACAB_T=[["v","Visto"],["r","Repello"],["rc","Cernido"],["ra","Alisado"],["az","Azulejo"]];
var ACAB_N={v:"Block visto",r:"Repello",rc:"Repello y cernido",ra:"Repello y alisado",az:"Azulejo"};
/* materiales por m² de cara (repello, cernido, alisado) y por metro de columna o solera */
var ACAB_R={rep:{cem:.17,are:.017},cer:{cern:.12},ali:{alis:.08},conc:{cem:.2,are:.012,pie:.018,h38:.75,h14:.5,ama:.1}};
var ACAB_SEL=null,ACAB_CARA=0,ACAB_VIS={},ACAB_CLIP=0;

function acabOk(f){return!!f&&typeof f==="object"&&/^(v|r|rc|ra|az)$/.test(f.t)}
function acabH(f){return f.h||1.8}
function acabLimpia(f){if(!acabOk(f))return null;var o={t:f.t};if(f.np)o.np=1;if(f.t==="az"&&typeof f.h==="number"&&f.h>=.3&&f.h<=4)o.h=Math.round(f.h*100)/100;return o}
function acabGen(kind){var g=S.par&&S.par.acab,f=g&&g[kind==="out"?"e":"i"];return acabOk(f)?f:{t:"rc"}}
function acabDe(w,k,kind){var f=w.ac&&w.ac[k];return acabOk(f)?f:acabGen(kind)}
function acabIgual(a,b){return a.t===b.t&&!a.np===!b.np&&(a.t!=="az"||acabH(a)===acabH(b))}
function acabTexto(f){return ACAB_N[f.t]+(f.t==="az"?" hasta "+lenTextM(acabH(f)):"")+(f.np?" · sin pintar":" · pintado")}
/* lo de una sola cara; si queda igual que en toda la casa, no se guarda aparte */
function acabPon(w,k,kind,f){
  if(acabIgual(acabGen(kind),f)){if(w.ac){delete w.ac[k];if(!w.ac.p&&!w.ac.m)delete w.ac}}
  else{if(!w.ac)w.ac={};w.ac[k]=acabLimpia(f)}
  commit();
}
/* qué hay a cada lado de la pared: un cuarto de adentro o afuera */
function acabLados(w,infos){
  var g=wallGeom(w),ss=alzSamples(g),p=alzSide(g,1,ss,infos),m=alzSide(g,-1,ss,infos);
  function tipo(sd){var n=0,i;for(i=0;i<sd.faces.length;i++)if(sd.faces[i]&&!(sd.rooms[i]&&sd.rooms[i].ex))n++;return n*2>=sd.faces.length?"in":"out"}
  /* la cara se llama como el cuarto que mira; sin cuarto, por fuera */
  function nombre(sd){return sd.names.length?sd.names.slice(0,2).join(" y ")+(sd.names.length>2?"…":""):tipo(sd)==="in"?"Por dentro":"Por fuera"}
  var a=nombre(p),b=nombre(m);if(a===b){a+=" · lado 1";b+=" · lado 2"}
  return{p:{kind:tipo(p),name:a},m:{kind:tipo(m),name:b}};
}
/* el mismo acabado en todas las caras de adentro (o de afuera) de toda la casa */
function acabTodas(kind,f){
  if(!S.par.acab||typeof S.par.acab!=="object")S.par.acab={};
  S.par.acab[kind==="out"?"e":"i"]=acabLimpia(f);
  nivViews().forEach(function(v){detEn(v.i,function(){
    var infos=rmInfos();
    S.walls.forEach(function(w){
      if(!w.ac||!wallGeom(w))return;var L=acabLados(w,infos);
      ["p","m"].forEach(function(k){if(L[k].kind===kind)delete w.ac[k]});
      if(!w.ac.p&&!w.ac.m)delete w.ac;
    });
  })});
  commit();
}

/* ---------- las cuentas ---------- */
/* m² de cada capa en una cara: A es la pared ya sin huecos */
function acabAreas(A,L,ht,ops,f){
  var Z=0;
  if(f.t==="az"){var hz=Math.min(acabH(f),ht);Z=L*hz;ops.forEach(function(o){Z-=o.w*Math.max(0,Math.min(hz,o.z1)-o.z0)*o.f});Z=clamp(Z,0,A)}
  return{area:A,rep:f.t==="v"?0:A,cer:f.t==="rc"?A:f.t==="az"?A-Z:0,ali:f.t==="ra"?A:0,azu:Z,pint:f.np?0:A-Z};
}
/* las paredes de block de la hoja, con lo de cada cara (mide igual que la cuenta del block) */
function acabParedes(){
  var infos=rmInfos(),alt={},def=(S.par&&S.par.ht>0)?S.par.ht:2.6,out=[];
  ambList().forEach(function(inf){ambCaras(inf).forEach(function(q){alt[q.wid]=Math.max(alt[q.wid]||0,inf.ht)})});
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g||obraMat(w)!=="block")return;
    var L=g.L/S.ppm,ht=alt[w.id]||def,A=L*ht,ops=[];
    S.wins.forEach(function(v){
      if(v.w!==w.id)return;var s=winSpan(v);if(!s)return;
      var an=winIsDoor(v)?0:winAn(v),wd=s.len/S.ppm,ll=winLleno(v);
      A-=wd*Math.min(winAl(v),ht)*ll;ops.push({w:wd,z0:an,z1:Math.min(ht,an+winAl(v)),f:ll});
    });
    A=Math.max(0,A);
    var lad=acabLados(w,infos),c={};
    ["p","m"].forEach(function(k){var f=acabDe(w,k,lad[k].kind);c[k]={fin:f,kind:lad[k].kind,name:lad[k].name,a:acabAreas(A,L,ht,ops,f)}});
    out.push({w:w,L:L,ht:ht,area:A,caras:c});
  });
  return out;
}
function acabSuma(list){
  var T={area:0,rep:0,cer:0,ali:0,azu:0,pint:0,quitaIn:0,quitaOut:0};
  list.forEach(function(q){
    T.area+=q.area;
    ["p","m"].forEach(function(k){
      var c=q.caras[k],a=c.a;T.rep+=a.rep;T.cer+=a.cer;T.ali+=a.ali;T.azu+=a.azu;T.pint+=a.pint;
      if(c.kind==="in")T.quitaIn+=a.area-a.pint;                    // lo que no se pinta: block sin pintar o azulejo
      else if(q.caras[k==="p"?"m":"p"].kind==="in")T.quitaOut+=a.area-a.pint;
    });
  });
  return T;
}
function acabR1(x){return Math.ceil(x*10-1e-6)/10}
/* los materiales de los acabados (sin el block ni su pegado) */
function acabFilasFin(T){
  var F=[],mar=obraMar(),pin=T.pint*rmManos()/rmRinde();
  function f(q,u,d){if(q>0)F.push([fmtDec(q,2,false)+u,d])}
  f(Math.ceil(T.rep*ACAB_R.rep.cem-1e-6),"","Cemento para el repello (saco)");
  f(acabR1(T.rep*ACAB_R.rep.are)," m³","Arena para el repello");
  f(Math.ceil(T.cer*ACAB_R.cer.cern-1e-6),"","Cernido preparado (bolsa 40 kg)");
  f(Math.ceil(T.ali*ACAB_R.ali.alis-1e-6),"","Alisado preparado (bolsa 40 kg)");
  f(acabR1(T.azu*mar)," m²","Azulejo para pared");
  f(Math.ceil(T.azu*.3-1e-6),"","Pegamento para azulejo (bolsa 20 kg)");
  f(Math.ceil(T.azu*.3-1e-6)," kg","Sisa o boquilla");
  f(Math.ceil(pin-1e-6)," gal","Pintura látex ("+rmManos()+" manos)");
  f(Math.ceil(T.pint/40-1e-6)," gal","Sellador");
  return F;
}
function acabFilas(T){
  var P=obraPar(),n=T.area>0?obraBlocksDe(T.area,P):0,M=obraPegado(n,P),F=[];
  if(n){F.push([String(n),"Block "+f1(P.bl)+" × "+f1(P.bh)+" × "+f1(P.be)+" cm"],[String(M.cem),"Cemento para pegar el block (saco)"],[M.arena+" m³","Arena para pegar el block"])}
  return F.concat(acabFilasFin(T));
}
/* columnas y soleras de una pared, como estimado */
function acabConc(L,ht){
  var col=Math.max(1,Math.ceil(L/3-1e-9))+1,m=col*ht+3*L,R=ACAB_R.conc;
  return[[String(Math.ceil(m*R.cem-1e-6)),"Cemento (saco)"],[acabR1(m*R.are)+" m³","Arena de río"],[acabR1(m*R.pie)+" m³","Piedrín"],
    [String(Math.ceil(m*R.h38-1e-6)),"Varilla de 3/8\" de 6 m"],[String(Math.ceil(m*R.h14-1e-6)),"Varilla de 1/4\" de 6 m (estribos)"],[Math.ceil(m*R.ama-1e-6)+" lb","Alambre de amarre"]];
}
function acabTabla(F){
  var t=h("table",{class:"frm"});
  F.forEach(function(f){t.appendChild(h("tr",null,[h("td",{class:"n",text:String(f[0])}),h("td",{text:f[1]})]))});
  return t;
}

/* ---------- el dibujo: la cara de la pared «pelada», cada capa llega menos lejos que la que tapa ---------- */
function acabCara(g,X,Y,k,D,id){
  /* contorno con huecos, como recorte; D = {L, H(x), ops:[{x0,x1,z0,z1,v}]} */
  var d="M"+f1(X(0))+" "+f1(Y(0)),i;
  for(i=0;i<=30;i++){var x=D.L*i/30;d+="L"+f1(X(x))+" "+f1(Y(D.H(x)))}
  d+="L"+f1(X(D.L))+" "+f1(Y(0))+"Z";
  D.ops.forEach(function(o){
    var ar=o.v&&winArco(o.v),pts=ar?arcoPts(ar,o.x1-o.x0,o.z0,o.z1,winFlecha(o.v),o.z1,16).map(function(p){return[o.x0+p[0]*(o.x1-o.x0),p[1]]}):[[o.x0,o.z0],[o.x0,o.z1],[o.x1,o.z1],[o.x1,o.z0]];
    d+=pts.map(function(p,j){return(j?"L":"M")+f1(X(p[0]))+" "+f1(Y(p[1]))}).join("")+"Z";
  });
  var defs=el(g,"defs",{}),cp=el(defs,"clipPath",{id:id});el(cp,"path",{d:d,"clip-rule":"evenodd"});
  return d;
}
function acabHerr(g,X,Y,k){
  return{
    rc:function(ax,az,bx,bz,f,st,sw,p){el(p||g,"rect",{x:f1(X(ax)),y:f1(Y(bz)),width:f1(Math.max(0,(bx-ax)*k)),height:f1(Math.max(0,(bz-az)*k)),fill:f||"none",stroke:st||"none","stroke-width":sw||.8})},
    li:function(ax,az,bx,bz,col,sw,dash,p){var a={x1:f1(X(ax)),y1:f1(Y(az)),x2:f1(X(bx)),y2:f1(Y(bz)),stroke:col,"stroke-width":sw||1};if(dash)a["stroke-dasharray"]=dash;el(p||g,"line",a)},
    /* una capa desde la izquierda hasta xm, de z0 a z1, con la orilla rota */
    banda:function(p,xm,z0,z1,color,op){
      var s="M"+f1(X(0))+" "+f1(Y(z0))+"L"+f1(X(0))+" "+f1(Y(z1)),n=14,j,ed=[];
      for(j=n;j>=0;j--)ed.push("L"+f1(X(xm)+(j%2?4:-4))+" "+f1(Y(z0+(z1-z0)*j/n)));
      el(p,"path",{d:s+ed.join("")+"Z",fill:color,"fill-opacity":op==null?1:op});
      el(p,"path",{d:"M"+ed.join("").slice(1),fill:"none",stroke:"#5b4630","stroke-width":1.2});
    }
  };
}
function acabTt(g,x,y,s,fs,o){o=o||{};el(g,"text",{x:f1(x),y:f1(y),"font-size":fs,"text-anchor":o.an||"middle",fill:o.col||"#1f2a44","font-weight":o.fw||600,"font-family":"Helvetica, Arial, sans-serif"},s)}
/* lo eléctrico que va ranurado en la pared: lo de esta cara y (punteado) lo de la otra, visto desde este lado */
function acabElec(wid,sg,sc){
  var out=[],ids={};
  [sg,-sg].forEach(function(s2){
    var q=s2===sg?sc:alzScene(wid,s2);if(!q)return;
    q.sy.forEach(function(s){
      if(s.tec||s.off||!s.ref||ids[s.id])return;var u=s2===sg?s.x:q.L-s.x;if(u<-.02||u>sc.L+.02)return;
      ids[s.id]=1;out.push({x:clamp(u,0,sc.L),z:s.z,ref:s.ref,otra:s2!==sg});
    });
  });
  return out;
}
/* pared de block vista desde el lado sg: block, columnas y soleras, electricidad, repello, cernido o alisado, azulejo y pintura.
   Devuelve el alto usado. vis = {capa:0} la quita */
function acabDib(g,w,sg,f,x0,y0,wd,hmax,fs,vis){
  var sc=alzScene(w.id,sg);if(!sc)return 0;
  var P=obraPar(),L=sc.L,Hm=sc.Hmax,MT=fs*3,MB=fs*2,ML=fs*1.2,k=Math.min((wd-2*ML)/L,(hmax-MT-MB)/Hm),ox=x0+ML+(wd-2*ML-L*k)/2;
  var X=function(x){return ox+x*k},Y=function(z){return y0+MT+(Hm-z)*k},on=function(c){return!vis||vis[c]!==0};
  var D={L:L,H:function(x){return alzHAt(sc,x)},ops:sc.ops.map(function(o){return{x0:o.x0,x1:o.x1,z0:o.an,z1:Math.min(o.an+o.al,alzHAt(sc,(o.x0+o.x1)/2)),v:o.v,kd:o.kd,lab:o.lab}})};
  var id="acp"+(++ACAB_CLIP),d=acabCara(g,X,Y,k,D,id),face=el(g,"g",{"clip-path":"url(#"+id+")"}),H=acabHerr(face,X,Y,k),i,z,x;
  /* 1. block con sus juntas */
  var bl=P.bl/100,bh=P.bh/100,bj=Math.max(.006,P.bj/1000);
  H.rc(0,0,L,Hm,"#e2e3e7");
  if(on("blk"))for(i=0,z=0;z<Hm;i++,z+=bh+bj)for(x=i%2?-(bl+bj)/2:0;x<L;x+=bl+bj)H.rc(Math.max(0,x),z,Math.min(L,x+bl),Math.min(Hm,z+bh),"#b4b9c3");
  /* 2. columnas, soleras y mochetas de concreto */
  if(on("col")){
    var cw=.15,n=Math.max(1,Math.ceil((L-cw)/3-1e-9)),col="#8f8b80",fe="#4a3a2a";
    var sol=[[0,.15],[1,1.1]];
    sol.forEach(function(s){H.rc(0,s[0],L,s[1],col);H.li(0,s[0]+.03,L,s[0]+.03,fe,1,"6 4");H.li(0,s[1]-.03,L,s[1]-.03,fe,1,"6 4")});
    var tp="";for(i=0;i<=30;i++){x=L*i/30;tp+=(i?"L":"M")+f1(X(x))+" "+f1(Y(D.H(x)-.075))}
    el(face,"path",{d:tp,fill:"none",stroke:col,"stroke-width":f1(.15*k)});el(face,"path",{d:tp,fill:"none",stroke:fe,"stroke-width":1,"stroke-dasharray":"6 4"});
    for(i=0;i<=n;i++){var cx=i*(L-cw)/n;H.rc(cx,0,cx+cw,Hm,col);H.li(cx+.04,0,cx+.04,Hm,fe,1,"6 4");H.li(cx+cw-.04,0,cx+cw-.04,Hm,fe,1,"6 4")}
    D.ops.forEach(function(o){H.rc(o.x0-.08,o.z0,o.x0,o.z1,"#a5a196");H.rc(o.x1,o.z0,o.x1+.08,o.z1,"#a5a196")});
  }
  var hz=f.t==="az"?Math.min(acabH(f),Hm):0;
  /* 3. repello */
  if(f.t!=="v"&&on("rep")){
    H.banda(face,L*.74,0,Hm,"#c7c0ae");
    var dots="";for(i=0,z=.06;z<Hm;i++,z+=.11)for(x=i%2?.05:.11;x<L*.72;x+=.13)dots+="M"+f1(X(x))+" "+f1(Y(z))+"h1.4";
    el(face,"path",{d:dots,stroke:"#8d8571","stroke-width":1.4,fill:"none"});
  }
  /* 4. cernido (rayado fino) o alisado (liso) */
  if((f.t==="rc"||f.t==="ra"||f.t==="az")&&on("cer")&&hz<Hm){
    H.banda(face,L*.53,hz,Hm,f.t==="ra"?"#ece9e0":"#e5dcc6");
    if(f.t!=="ra"){var ray="";for(x=.04;x<L*.5;x+=.07)for(z=hz+.04;z<Hm-.02;z+=.16)ray+="M"+f1(X(x))+" "+f1(Y(z))+"v-"+f1(.07*k);el(face,"path",{d:ray,stroke:"#b7a988","stroke-width":.8,fill:"none"})}
  }
  /* 5. azulejo de 20 × 30 */
  if(hz&&on("azu")){
    for(z=0;z<hz-.01;z+=.3)for(x=0;x<L*.6-.01;x+=.2)H.rc(x,z,Math.min(L*.6,x+.2),Math.min(hz,z+.3),"#eaf4f7","#7fa1b0",1);
  }
  /* 6. pintura */
  if(!f.np&&on("pint")&&hz<Hm)H.banda(face,L*.3,hz,Hm,"#9fc2ea",f.t==="v"?.6:.95);
  /* 7. cajas y tubos: van dentro de la pared, se dibujan encima */
  var puestos=[];
  if(on("elec"))acabElec(w.id,sg,sc).forEach(function(s){
    var c=s.otra?"#c06a6a":"#c81e1e",H1=D.H(s.x)-.08;
    el(g,"line",{x1:f1(X(s.x)),y1:f1(Y(s.z)),x2:f1(X(s.x)),y2:f1(Y(H1)),stroke:c,"stroke-width":1.4,"stroke-dasharray":s.otra?"2 4":"6 3"});
    var bw=Math.max(5,.07*k),bhh=Math.max(7,.11*k);
    el(g,"rect",{x:f1(X(s.x)-bw/2),y:f1(Y(s.z)-bhh/2),width:f1(bw),height:f1(bhh),fill:"#fff",stroke:c,"stroke-width":1.4,"stroke-dasharray":s.otra?"2 2":"none"});
    var txt=s.ref+" · "+madMed(s.z),an=txt.length*fs*.5,px=X(s.x),ty=Y(s.z)+bhh/2+fs*.95;
    if(puestos.some(function(q){return Math.abs(q[2]-ty)<fs&&px-an/2<q[1]&&px+an/2>q[0]}))ty=Y(s.z)-bhh/2-fs*.35;
    acabTt(g,px,ty,txt,fs*.85,{col:"#a11212",fw:700});puestos.push([px-an/2-3,px+an/2+3,ty]);
  });
  el(g,"path",{d:d,fill:"none",stroke:"#3f4763","stroke-width":1.2,"fill-rule":"evenodd"});
  D.ops.forEach(function(o){if((o.x1-o.x0)*k>fs*2)acabTt(g,X((o.x0+o.x1)/2),Y((o.z0+o.z1)/2),o.kd==="h"?"Hueco":(o.lab||""),fs,{col:"#5b6380"})});
  /* nombres de las capas, cada uno sobre su franja */
  var tags=[];
  if(!f.np&&on("pint"))tags.push(["Pintura",.15]);
  if((f.t==="rc"||f.t==="az")&&on("cer"))tags.push(["Cernido",.42]);
  if(f.t==="ra"&&on("cer"))tags.push(["Alisado",.42]);
  if(f.t!=="v"&&on("rep"))tags.push(["Repello",.64]);
  tags.push([on("col")?"Concreto":"Block",.87]);
  var fin=-1e9;
  tags.forEach(function(q){
    var px=X(L*q[1]),an=q[0].length*fs*.56,ty=y0+fs*1.1;if(px-an/2<fin)ty=y0+fs*2.3;else fin=px+an/2+4;
    el(g,"line",{x1:f1(px),y1:f1(ty+3),x2:f1(px),y2:f1(Y(D.H(L*q[1]))+8),stroke:"#1f2a44","stroke-width":.8});
    acabTt(g,px,ty,q[0],fs);
  });
  if(hz&&on("azu"))acabTt(g,X(L*.3),Y(hz)+fs*1.15,"Azulejo hasta "+lenTextM(acabH(f)),fs,{col:"#1f4e63",fw:700});
  acabTt(g,X(L/2),Y(0)+fs*1.5,lenTextM(L)+" de largo × "+lenTextM(Hm)+" de alto",fs,{col:"#5b6380"});
  return MT+Hm*k+MB;
}
/* tabla yeso: plancha de atrás, postes y canales, plancha de enfrente, pasta y cinta, pintura */
function acabDibYeso(g,D,x0,y0,wd,hmax,fs,vis){
  var o=frOpc(),A=frArma(D,o.s),L=D.L,Hm=D.Hmax,MT=fs*3,MB=fs*2,ML=fs*1.2,k=Math.min((wd-2*ML)/L,(hmax-MT-MB)/Hm),ox=x0+ML+(wd-2*ML-L*k)/2;
  var X=function(x){return ox+x*k},Y=function(z){return y0+MT+(Hm-z)*k},on=function(c){return!vis||vis[c]!==0};
  var id="acp"+(++ACAB_CLIP),d=acabCara(g,X,Y,k,D,id),face=el(g,"g",{"clip-path":"url(#"+id+")"}),H=acabHerr(face,X,Y,k),x,z;
  var jx=o.o==="h"?2.44:1.22,jz=o.o==="h"?1.22:2.44;      // juntas según la lámina vaya parada o acostada
  H.rc(0,0,L,Hm,o.c===2?"#dedbd2":"#fff");
  if(o.c===2)for(x=jx;x<L;x+=jx)H.li(x,0,x,Hm,"#a8a294",1);
  if(on("frame")){
    var tw=.04;
    H.rc(0,0,L,.04,"#8f98a8");
    var tp="";for(var i=0;i<=30;i++){x=L*i/30;tp+=(i?"L":"M")+f1(X(x))+" "+f1(Y(D.H(x)-.02))}el(face,"path",{d:tp,fill:"none",stroke:"#8f98a8","stroke-width":f1(.04*k)});
    A.postes.forEach(function(p){H.rc(p.x-tw/2,p.z0,p.x+tw/2,p.z1,p.t==="j"?"#a8794a":"#a9b2c1","#6b7385",.6)});
  }
  if(on("yeso")){
    H.banda(face,L*.66,0,Hm,"#efece5");
    for(x=jx;x<L*.66;x+=jx)H.li(x,0,x,Hm,"#9d978a",1.2);
    for(z=jz;z<Hm;z+=jz)H.li(0,z,L*.66,z,"#9d978a",1.2);
  }
  if(on("pasta")&&on("yeso")){
    for(x=jx;x<L*.46;x+=jx)H.rc(x-.08,0,x+.08,Hm,"#fff","#a59c84",1);
    for(z=jz;z<Hm;z+=jz)H.rc(0,z-.08,L*.46,z+.08,"#fff","#a59c84",1);
    var tor="";for(x=.03;x<L*.46;x+=o.s)for(z=.15;z<Hm;z+=.3)tor+="M"+f1(X(x))+" "+f1(Y(z))+"h2";
    el(face,"path",{d:tor,stroke:"#6f6857","stroke-width":2.6,fill:"none"});
  }
  if(on("pint"))H.banda(face,L*.27,0,Hm,"#9fc2ea",.95);
  el(g,"path",{d:d,fill:"none",stroke:"#3f4763","stroke-width":1.2});
  var tags=[];
  if(on("pint"))tags.push(["Pintura",.13]);
  if(on("pasta")&&on("yeso"))tags.push(["Pasta y cinta",.38]);
  if(on("yeso"))tags.push(["Tabla yeso",.6]);
  if(on("frame"))tags.push(["Postes y canales",.86]);
  var fin=-1e9;
  tags.forEach(function(q){
    var px=X(L*q[1]),an=q[0].length*fs*.56,ty=y0+fs*1.1;if(px-an/2<fin)ty=y0+fs*2.3;else fin=px+an/2+4;
    el(g,"line",{x1:f1(px),y1:f1(ty+3),x2:f1(px),y2:f1(Y(D.H(L*q[1]))+8),stroke:"#1f2a44","stroke-width":.8});
    acabTt(g,px,ty,q[0],fs);
  });
  acabTt(g,X(L/2),Y(0)+fs*1.5,lenTextM(L)+" de largo × "+lenTextM(Hm)+" de alto",fs,{col:"#5b6380"});
  return MT+Hm*k+MB;
}
/* el dibujo entero cabe en la pantalla, con letras legibles; al tocarlo se agranda para verlo de cerca */
function acabSvg(wm,dib){
  var W=Math.max(360,Math.min(900,wm*230)),ancho=Math.min(720,window.innerWidth-44),fs=Math.max(10,Math.round(110*W/Math.max(280,ancho))/10);
  var sv=document.createElementNS(NS,"svg"),g=el(sv,"g",{}),alto=dib(g,W,fs);
  sv.setAttribute("viewBox","0 0 "+f1(W)+" "+f1(alto));sv.setAttribute("class","frfig mcapas");
  sv.style.minWidth="0";
  sv.addEventListener("click",function(){sv.style.minWidth=sv.style.minWidth==="0px"?Math.round(Math.max(W,ancho*2))+"px":"0px"});
  sv.setAttribute("role","img");sv.setAttribute("aria-label","Capas de la pared. Toca para agrandar o achicar");
  return sv;
}
function acabTogs(lista,repinta){
  return h("div",{class:"sdrow frop mcaptog"},lista.map(function(c){
    return mkTog(c[1],ACAB_VIS[c[0]]!==0,function(){ACAB_VIS[c[0]]=ACAB_VIS[c[0]]===0?1:0;repinta()},"Ver u ocultar: "+c[1].toLowerCase());
  }));
}
/* la sección «Capas de la pared» dentro de la ventana de tabla yeso */
function acabYesoSec(b,D,repinta){
  b.appendChild(h("h3",{class:"frt",text:"Capas de la pared"}));
  b.appendChild(acabTogs([["frame","Postes y canales"],["yeso","Tabla yeso"],["pasta","Pasta y cinta"],["pint","Pintura"]],repinta));
  b.appendChild(h("div",{class:"frw"},[acabSvg(D.L,function(g,W,fs){return acabDibYeso(g,D,0,0,W,Math.max(520,fs*30),fs,ACAB_VIS)})]));
  b.appendChild(h("p",{class:"sdi",text:"De atrás hacia adelante: tabla yeso de la otra cara, postes y canales, tabla yeso, pasta y cinta en juntas y tornillos, y pintura."}));
}

/* ---------- la ventana ---------- */
function acabOpen(wid){
  if(wid&&wid!==ACAB_SEL){ACAB_SEL=wid;ACAB_CARA=0}
  alzLoad();closeMenu();var d=$("dlg");if(d){d._room=null;d.hidden=true}
  SDG.stack=[];sdGo(acabView);
}
function acabView(root){
  function paint(){
    var old=root.querySelector(".sdb"),y=old?old.scrollTop:0,ws=S.walls.filter(function(w){var g=wallGeom(w);return g&&g.L/S.ppm>.3&&obraMat(w)==="block"});
    root.textContent="";
    root.appendChild(sdHead("Capas de la pared",{back:sdClose,backTxt:"✕",backLabel:"Cerrar"}));
    var b=h("div",{class:"sdb"});root.appendChild(b);
    if(!ws.length){b.appendChild(h("p",{class:"sdi",text:"No hay paredes de block en este nivel. Toca una pared en el plano y en «Material» elige Block."}));return}
    if(!ws.some(function(w){return w.id===ACAB_SEL})){ACAB_SEL=ws[0].id;ACAB_CARA=0}
    var chips=h("div",{class:"sdrow frch"});
    ws.forEach(function(w,i){
      var g=wallGeom(w),c=h("button",{type:"button",class:"sdchip"+(w.id===ACAB_SEL?" on":""),text:(i+1)+" · "+frNombre(w)+" · "+lenTextM(g.L/S.ppm)});
      c.addEventListener("click",function(){ACAB_SEL=w.id;ACAB_CARA=0;paint()});chips.appendChild(c);
    });
    b.appendChild(chips);frVerChip(chips);
    var w=wallOf(ACAB_SEL),lista=acabParedes(),q=lista.filter(function(x){return x.w===w})[0];if(!q)return;
    if(!ACAB_CARA)ACAB_CARA=alzSidePref(w);
    var k=ACAB_CARA>0?"p":"m",c=q.caras[k],f=c.fin;
    function pon(n){var o={t:f.t,np:f.np,h:f.h},i;for(i in n)o[i]=n[i];acabPon(w,k,c.kind,o);paint()}
    b.appendChild(h("div",{class:"sdrow frop"},[
      mkSeg("Cara que ves",[["p",q.caras.p.name],["m",q.caras.m.name]],k,function(v){ACAB_CARA=v==="p"?1:-1;paint()}),
      mkSeg("Acabado",ACAB_T,f.t,function(v){pon({t:v})},"obraseg"),
      mkTog("Pintura",!f.np,function(){pon({np:f.np?0:1})},"Pintar esta cara")
    ]));
    if(f.t==="az"){
      var ih=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal",class:"num sm","aria-label":"Alto del azulejo en "+unSmallName()});
      ih.value=fmtDec(acabH(f)*100*unSmallPerCm(),0,false);
      ih.addEventListener("change",function(){var m=parseLen(ih.value,unSmall());if(m!=null&&m>=.3&&m<=4)pon({h:Math.round(m*100)/100});else{toast("El azulejo va de 30 cm a 4 m de alto");paint()}});
      ih.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();ih.blur()}});
      b.appendChild(h("label",{class:"f matg"},["Alto del azulejo ("+unSmall()+")",ih]));
    }
    var donde=c.kind==="out"?"de afuera":"de adentro";
    b.appendChild(h("p",{class:"sdi",text:(w.ac&&w.ac[k]?"Esta cara va distinta al resto de las caras "+donde+".":"Igual que las demás caras "+donde+".")+" Es: "+acabTexto(f).toLowerCase()+"."}));
    b.appendChild(h("div",{class:"sdrow"},[mkBtn("Usar en todas las caras "+donde,"",function(){acabTodas(c.kind,f);toast("Todas las caras "+donde+": "+acabTexto(f).toLowerCase());paint()},"Poner este acabado en todas las caras "+donde+" de la casa")]));
    b.appendChild(acabTogs([["blk","Block"],["col","Columnas y soleras"],["elec","Electricidad"],["rep","Repello"],["cer",f.t==="ra"?"Alisado":"Cernido"],["azu","Azulejo"],["pint","Pintura"]].filter(function(x){
      return x[0]==="azu"?f.t==="az":x[0]==="rep"?f.t!=="v":x[0]==="cer"?f.t==="rc"||f.t==="ra"||f.t==="az":x[0]==="pint"?!f.np:true}),paint));
    b.appendChild(h("div",{class:"frw"},[acabSvg(q.L,function(g,W,fs){return acabDib(g,w,ACAB_CARA,f,0,0,W,Math.max(540,fs*30),fs,ACAB_VIS)})]));
    b.appendChild(h("p",{class:"sdi",text:"De adentro hacia afuera: block, "+(f.t==="v"?"":"repello de 1.5 cm, ")+(f.t==="rc"?"cernido de 3 mm, ":f.t==="ra"?"alisado fino, ":f.t==="az"?"cernido arriba y azulejo abajo, ":"")+(f.np?"sin pintura":"sellador y pintura")+". Las cajas rojas van ranuradas en el block; las punteadas son de la otra cara. Toca el dibujo para agrandarlo."}));
    b.appendChild(h("h3",{class:"frt",text:"Materiales de esta pared (dos caras)"}));
    b.appendChild(acabTabla(acabFilas(acabSuma([q]))));
    b.appendChild(h("h3",{class:"frt",text:"Columnas y soleras · estimado"}));
    b.appendChild(acabTabla(acabConc(q.L,q.ht)));
    b.appendChild(h("p",{class:"fine",text:"Columnas de 15 × 15 cada 3 m o menos y tres soleras. El hierro, las medidas y la cimentación los confirma un ingeniero."}));
    if(lista.length>1){
      b.appendChild(h("h3",{class:"frt",text:"Las "+lista.length+" paredes de block de este nivel"}));
      b.appendChild(acabTabla(acabFilas(acabSuma(lista))));
    }
    b.appendChild(h("div",{class:"sdrow"},[
      mkTog("Sumar block y acabados a la Lista",!!obraPar().blk,function(){obraSet("blk",obraPar().blk?0:1);paint()},"Poner el block, el repello, el cernido, el azulejo y la pintura en la Lista de materiales"),
      mkBtn("Cotizar albañilería","",function(){sdClose();openCotizar("alb")},"Abrir la cotización de albañilería con estas cantidades")
    ]));
    var msg=h("p",{class:"msg"}),say=function(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")};
    var src=function(uno){return function(){var P=acabPaginas(uno);return{total:P.length,size:function(){return[1100,850]},draw:function(i,g){P[i](g)},k:uno?1.6:1.2,q:uno?.84:.78}}};
    b.appendChild(h("div",{class:"sdrow"},[
      mkBtn("PDF de esta pared","on",function(){ptGuardar(src(w.id)(),say,"Capas de la pared")},"Un PDF con las dos caras de esta pared y sus materiales"),
      mkBtn(nivViews().length>1?"PDF de este nivel":"PDF de todas","",function(){ptGuardar(src()(),say,"Acabados de las paredes")},"Un PDF con el cuadro de acabados y una hoja por pared")
    ]));
    b.appendChild(msg);
    b.scrollTop=y;
  }
  paint();
}

/* ---------- PDF: el cuadro de acabados y una hoja por pared (las del nivel que estás viendo, o una sola) ---------- */
function acabPaginas(uno){
  var pags=[],filas=[],n=0,niv=nivViews(),este=niv.filter(function(v){return v.i===(S.cur||0)});
  (este.length?este:niv).forEach(function(v){
    var lv=detEn(v.i,function(){return acabParedes().filter(function(q){return q.L>.3}).map(function(q){return{q:q,nom:frNombre(q.w)}})});
    n=0;lv.forEach(function(x){                // la misma numeración que las fichas de la ventana
      n++;if(uno&&x.q.w.id!==uno)return;
      var num=n,q=x.q,nom=x.nom,nv=niv.length>1?v.n+" · ":"";
      filas.push([num,nom,lenTextM(q.L)+" × "+lenTextM(q.ht),q.caras.p.name+": "+acabTexto(q.caras.p.fin),q.caras.m.name+": "+acabTexto(q.caras.m.fin),rmA(q.area)]);
      pags.push(function(g){detEn(v.i,function(){
        el(g,"rect",{x:0,y:0,width:1100,height:850,fill:"#fff"});
        acabTt(g,30,40,"Pared "+num+": "+nv+nom,22,{an:"start",fw:700});
        acabTt(g,30,60,lenTextM(q.L)+" de largo × "+lenTextM(q.ht)+" de alto · "+rmA(q.area)+" "+rmAU()+" sin puertas ni ventanas",13,{an:"start"});
        var yy=74;
        ["p","m"].forEach(function(k){
          var c=q.caras[k];acabTt(g,30,yy+14,c.name+" — "+acabTexto(c.fin),14,{an:"start",fw:700,col:"#a11212"});
          acabDib(g,q.w,k==="p"?1:-1,c.fin,20,yy+18,760,362,11);yy+=386;
        });
        var ty=100;function bloque(t,F){acabTt(g,800,ty,t,14,{an:"start",fw:700});ty+=20;F.forEach(function(f){acabTt(g,800,ty,String(f[0]),11.5,{an:"start",fw:700});acabTt(g,862,ty,f[1],10.5,{an:"start",fw:400});ty+=16});ty+=16}
        bloque("Materiales (dos caras)",acabFilas(acabSuma([q])));
        bloque("Columnas y soleras (estimado)",acabConc(q.L,q.ht));
        acabTt(g,800,820,"Estructura: la confirma un ingeniero.",10,{an:"start",fw:400,col:"#5b6380"});
      })});
    });
  });
  if(uno||!filas.length)return pags;
  var cuadro=[],por=30,i,nv=niv.length>1&&este.length?" · "+este[0].n:"";
  for(i=0;i<filas.length;i+=por)(function(parte,pn){
    cuadro.push(function(g){
      el(g,"rect",{x:0,y:0,width:1100,height:850,fill:"#fff"});
      acabTt(g,30,44,"Cuadro de acabados de las paredes de block"+nv+(filas.length>por?" · "+pn:""),22,{an:"start",fw:700});
      var cols=[[30,"#"],[66,"Pared"],[290,"Largo × alto"],[420,"Una cara"],[720,"La otra cara"],[1030,rmAU()]],y=84;
      cols.forEach(function(c){acabTt(g,c[0],y,c[1],12,{an:"start",fw:700,col:"#5b6380"})});
      parte.forEach(function(r){
        y+=23;el(g,"line",{x1:30,y1:y-15,x2:1070,y2:y-15,stroke:"#d7dbe6","stroke-width":1});
        r.forEach(function(t,j){var s=String(t),max=[4,38,20,58,58,8][j];acabTt(g,cols[j][0],y,s.length>max?s.slice(0,max-1)+"…":s,10.5,{an:"start",fw:j===0?700:400})});
      });
    });
  })(filas.slice(i,i+por),i/por+1);
  return cuadro.concat(pags);
}
