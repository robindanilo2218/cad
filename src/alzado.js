/* ================= VISTA POR PARED (ALZADO) =================
   La pared de frente, como la ve quien está parada frente a ella: por dentro del cuarto, por fuera, o por el otro lado si separa dos cuartos.
   Sirve para VER y SENTIR las alturas: el piso, el techo (también el inclinado), las puertas y ventanas con su antepecho, los muebles (de piso y colgados)
   y las tomas, interruptores, luces y el tablero, cada uno a la altura a la que va.
   · 2D recto (alzado) o isométrico, como las vistas del despiece de un mueble.
   · Regla de alturas en la unidad del plano, una persona de 1.70 m y líneas guía con las alturas de siempre (tomas, interruptores, antepecho, puerta).
   · Tocar una pieza la elige; arrastrarla arriba o abajo cambia su altura (símbolos: S.syms[].ah, ventanas: v.an, muebles colgados: o.az) y hacia los
     lados la corre por la pared. También se escribe el número. Todo va al plano de siempre (commit): se deshace con Atrás.
   · Lo único nuevo que se guarda en el plano: o.az (a qué altura va colgado un mueble) y o.ht en los muebles que no son símbolos propios.
   Ejes: x hacia la derecha de quien mira (el largo de la pared), z hacia arriba. En el isométrico, y = distancia a la cara de la pared:
   la pared va de 0 a su grueso, el cuarto está adelante (y < 0), como el frente de un mueble en el despiece. */
var ALZ_KEY=KEY+"-alz";
var ALZ={wid:null,sg:1,v:"2d",dp:1,m:1,tg:{per:1,gui:1,med:1,tub:1,fre:1,top:1},sel:null,cam:null,cam2:null,px:null,ld:0,sc:null,sv:null,pn:null,ptr:null,dr:null,dis:null};
/* hasta dónde llegan los muebles que se ven (distancia a la cara de la pared, en metros) */
function alzDps(){
  return/^(ft|in|fi)$/.test(unKey())?[[.3048,"1 pie"],[.6096,"2 pies"],[.9144,"3 pies"],[1.8288,"6 pies"],[99,"Todo"]]
    :[[.3,"30 cm"],[.5,"50 cm"],[1,"1 m"],[2,"2 m"],[99,"Todo"]];
}
/* el selector de profundidad (el de la vista de pared y el de «Ambientes»); «Otra» deja escribir la distancia */
function alzDpSeg(after){
  var dps=alzDps(),known=dps.some(function(q){return Math.abs(q[0]-ALZ.dp)<.001});
  var w=mkSeg("Muebles a",dps.map(function(q){return[q[0],q[1],q[0]>=99?"Todo lo que hay en este cuarto":"Muebles que empiezan a menos de "+q[1]+" de la pared"]}).concat([["otra",known?"Otra…":lenTextM(ALZ.dp),"Escribir la distancia"]]),
    known?dps.filter(function(q){return Math.abs(q[0]-ALZ.dp)<.001})[0][0]:"otra",function(v){
      if(v!=="otra"){ALZ.dp=v;alzSave();after();return}
      dpEscribe();
    },"alzdps");
  if(!known){var bs=w.querySelectorAll("button");bs[bs.length-1].addEventListener("click",function(){if(!w.querySelector("input"))dpEscribe()})}   // ya elegida: tocarla deja cambiarla
  function dpEscribe(){
    var inp=h("input",{type:"text",inputmode:unTecladoTexto()?"text":"decimal","aria-label":"Profundidad en "+unName(),placeholder:"ej. "+lenNumM(.6),class:"alzdpin"}),listo=0;
    function ok(){if(listo)return;var v=parseLen(inp.value);if(v!=null&&v>0){listo=1;ALZ.dp=Math.min(20,v);alzSave();after()}else if(inp.value.trim())toast("Escribe la distancia en "+unName())}
    inp.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();ok()}});
    inp.addEventListener("change",ok);
    w.appendChild(inp);setTimeout(function(){try{inp.focus()}catch(_){}},30);
  }
  return w;
}
/* ¿hay otra pared entre el mueble y la cara de esta? (un mueble del cuarto de al lado no es de esta pared) */
function alzCortado(o,wid,g,hw,sg){
  var f=alzFr(g,o.x,o.y),s=clamp(f.s,hw,Math.max(hw,g.L-hw)),px=g.A.x+g.ux*s+g.nx*sg*(hw+1),py=g.A.y+g.uy*s+g.ny*sg*(hw+1);
  return S.walls.some(function(w2){
    if(w2.id===wid)return false;
    var A=S.nodes[w2.a],B=S.nodes[w2.b];if(!A||!B)return false;
    var d1=(o.x-px)*(A.y-py)-(o.y-py)*(A.x-px),d2=(o.x-px)*(B.y-py)-(o.y-py)*(B.x-px),
        d3=(B.x-A.x)*(py-A.y)-(B.y-A.y)*(px-A.x),d4=(B.x-A.x)*(o.y-A.y)-(B.y-A.y)*(o.x-A.x);
    return d1*d2<-1e-6&&d3*d4<-1e-6;
  });
}
/* qué muebles salen en esta pared: w.mv = {id del mueble: 0 (nunca) | 1 (siempre, aunque esté más lejos)} */
function alzVerMueble(wid,oid,ver,lejos){
  var w=wallOf(wid);if(!w)return;
  var mv=w.mv||{};
  if(!ver)mv[oid]=0;else if(lejos)mv[oid]=1;else delete mv[oid];
  if(Object.keys(mv).length)w.mv=mv;else delete w.mv;
}
/* la lista de todo lo que hay frente a la pared, con casilla para que salga o no */
function alzElegirSheet(wid,sg,al){
  var sc=alzScene(wid,sg,1),w=wallOf(wid),mv=(w&&w.mv)||{},filas=[],cambio=0;
  if(!sc)return;
  var obs=sc.ob.slice().sort(function(a,b){return a.d0-b.d0||a.x0-b.x0});
  obs.forEach(function(it){
    var lejos=it.d0>ALZ.dp+.001,ver=mv[it.id]===1||(mv[it.id]!==0&&!lejos);
    var cb=h("input",{type:"checkbox"});cb.checked=ver;
    cb.addEventListener("change",function(){alzVerMueble(wid,it.id,cb.checked,lejos);cambio=1});
    filas.push(h("label",{class:"alzel"},[cb,h("span",{text:it.name}),h("small",{text:it.d0<.02?"pegado":"a "+lenTextM(it.d0)})]));
  });
  var todos=h("div",{class:"acts l"},[
    mkBtn("Los de la distancia","mini",function(){var x=wallOf(wid);if(x)delete x.mv;cambio=1;cerrar()},"Volver a mostrar según la profundidad elegida")]);
  var wrap=sdSheet("Muebles de esta pared",filas.length?[h("p",{class:"fine",text:"Marca los que se ven en esta pared. Se guarda con el plano."})].concat(filas,[todos]):[h("p",{class:"fine",text:"No hay muebles frente a esta pared."})]);
  var q=wrap.close;
  function cerrar(){q();if(cambio){cambio=0;commit();(al||alzRender)()}}
  wrap.wrap.addEventListener("click",function(e){if(e.target===wrap.wrap)cerrar()});
  var bs=wrap.box.querySelectorAll(".acts button");
  if(bs.length){var bc=bs[bs.length-1];var nb=bc.cloneNode(true);nb.textContent="Listo";nb.className="bt on";nb.addEventListener("click",cerrar);bc.parentNode.replaceChild(nb,bc)}
}
/* alto de siempre de los muebles que no traen el suyo (m); los símbolos propios y los módulos traen el alto en su definición */
var ALZ_OBH={gra:2.7,ref:1.75,est:.9,fre:.9,gab:.9,inod:.75,lava:.85,duch:2,tina:.55,lav:.85,sec:.85,pila:.9,cama:.55,camas:.5,arm:2.2,mesa:.75,sofa:.85,escr:.75,banca:.45,mue:.8};
/* a qué altura del piso van los módulos colgados (m) */
var ALZ_AZ={gabinete_aereo:1.4,aereo_abatible:1.4,aereo_campana:1.55,aereo_refrigerador:1.8,aereo_abierto:1.4,aereo_vitrina:1.4,aereo_escurridor:1.4,aereo_microondas:1.4,alacena_ingredientes:1.4,especiero_pared:1.3,aereo_esquinero_l:1.4,cubierta_cocina:.72,maletero:1.8,panel_tv:.4,perchero_pared:1.6,bano_colgado:.4,botiquin:1.1};
/* tamaño real de lo que se ve en la pared: [ancho, alto] en metros */
var ALZ_SYM={t120:[.075,.115],t240:[.08,.12],gfci:[.075,.115],sw:[.075,.115],sw2:[.13,.115],sw3:[.19,.115],tab:[.36,.5],ac:[.9,.3],tv:[.08,.115],dat:[.08,.115],crr:[.08,.115],timb:[.1,.1],
  med:[.28,.4],caja:[.1,.1],cro:[.12,.12],luz:[.24,.24],apl:[.16,.26],ref:[.2,.2],emerg:[.36,.16],humo:[.16,.07],lin:[1.2,.08],vent:[.3,.3],ext:[.3,.3],ducha:[.2,.2],cal:[.3,.4],bomba:[.3,.3],est:[.3,.3],reg:[.3,.3]};
var ALZ_C={wall:"#f1ede3",wallS:"#59627a",glass:"#dcedf9",glassS:"#3b7bbf",door:"#e6cda0",doorS:"#8a6a3a",ob:"#9fb5ea",obS:"#4f60b8",red:"#d3202f",sel:"#f59e0b",ink:"#3b4560",mut:"#7a8399"};
var ALZ_COL=null;

/* ---------- lo que se recuerda entre una vez y otra (en este aparato) ---------- */
function alzLoad(){
  if(ALZ.ld)return;ALZ.ld=1;
  try{
    var r=JSON.parse(localStorage.getItem(ALZ_KEY)||"null");
    if(r&&typeof r==="object"){
      if(r.v==="iso")ALZ.v="iso";
      if(typeof r.dp==="number"&&r.dp>0&&r.dp<=99)ALZ.dp=r.dp;
      if(r.m===-1)ALZ.m=-1;
      ["per","gui","med","tub","fre","top"].forEach(function(k){if(r[k]===0)ALZ.tg[k]=0});
    }
  }catch(_){}
}
function alzSave(){try{localStorage.setItem(ALZ_KEY,JSON.stringify({v:ALZ.v,dp:ALZ.dp,m:ALZ.m,per:ALZ.tg.per,gui:ALZ.tg.gui,med:ALZ.tg.med,tub:ALZ.tg.tub,fre:ALZ.tg.fre,top:ALZ.tg.top}))}catch(_){}}

/* ---------- alturas de los muebles ---------- */
/* ¿es un módulo colgado (aéreo, botiquín, panel…)? devuelve su id de plantilla o null */
function alzIsCol(t){
  if(!ALZ_COL){ALZ_COL={};try{SIM_TPL.forEach(function(x){if(x.col)ALZ_COL[simTplId(x.id)]=x.id})}catch(_){}}
  return ALZ_COL[t]||null;
}
function alzAzDef(t){if(MBC&&MBC[t])return MBC[t].az||0;var id=alzIsCol(t);if(!id)return 0;return ALZ_AZ[id]!=null?ALZ_AZ[id]:1.4}
function alzObAz(o){return(typeof o.az==="number"&&o.az>=0)?o.az:alzAzDef(o.t)}
/* el alto de siempre de ese mueble sin lo que se le haya escrito */
function alzObHDef(o){
  var ud=UD[o.t];
  if(ud&&ud.alto>0)return ud.alto;
  if(MBC&&MBC[o.t])return MBC[o.t].ht;
  return ALZ_OBH[o.t]||(ud?.9:.8);
}
function alzObH(o){return o.ht>0?o.ht:alzObHDef(o)}
function alzSetObH(o,m){
  m=Math.round(clamp(m,.02,6)*1000)/1000;
  if(Math.abs(m-alzObHDef(o))<.0005)delete o.ht;else o.ht=m;
}
function alzSetObAz(o,m){
  m=Math.round(clamp(m,0,6)*100)/100;
  if(Math.abs(m-alzAzDef(o.t))<.005)delete o.az;else o.az=m;
}

/* ---------- el lado de la pared: dentro de un cuarto o afuera ---------- */
/* muestras a lo largo de la pared (px desde el nodo A): una cada unos 25 cm */
function alzSamples(g){
  var N=clamp(Math.ceil(g.L/S.ppm/.25),6,96),a=[],i;
  for(i=0;i<N;i++)a.push((i+.5)/N*g.L);
  return a;
}
function alzRoomOf(f,infos){
  var i;if(!f)return null;
  for(i=0;i<infos.length;i++)if(infos[i].ok&&infos[i].f===f&&!infos[i].dup)return infos[i].r;
  return null;
}
function alzSide(g,sg,ss,infos){
  var pad=cotaHalf()+Math.max(4,.15*S.ppm),sd={sg:sg,faces:[],rooms:[],pts:[],n:0,names:[],main:null},cnt=[],i,x,y,f,r,nm,j,best=0;
  for(i=0;i<ss.length;i++){
    x=g.A.x+g.ux*ss[i]+g.nx*sg*pad;y=g.A.y+g.uy*ss[i]+g.ny*sg*pad;
    f=rmFaceAt(x,y);r=alzRoomOf(f,infos);
    sd.faces.push(f);sd.rooms.push(r);sd.pts.push({x:x,y:y});
    if(f){
      sd.n++;
      for(j=0;j<cnt.length;j++)if(cnt[j].f===f)break;
      if(j===cnt.length)cnt.push({f:f,n:0});
      cnt[j].n++;
    }
    if(r){nm=String(r.n||"").trim()||"Cuarto";if(sd.names.indexOf(nm)<0)sd.names.push(nm)}
  }
  cnt.forEach(function(c){if(c.n>best){best=c.n;sd.main=c.f}});
  sd.kind=sd.n*2>=ss.length?"in":"out";
  return sd;
}
function alzSides(w){
  var g=wallGeom(w),ss=alzSamples(g),infos=rmInfos();
  return{p:alzSide(g,1,ss,infos),m:alzSide(g,-1,ss,infos)};
}
/* cómo se llama cada lado: «Por dentro · Cocina», «Por fuera», o el nombre del cuarto si los dos lados son cuartos */
function alzSideName(sd,ot){
  var nm=sd.names.length?sd.names.slice(0,2).join(" y ")+(sd.names.length>2?"…":""):"";
  if(sd.kind==="in"){
    if(ot.kind==="out")return"Por dentro"+(nm?" · "+nm:"");
    return nm||("Lado "+(sd.sg>0?1:2));
  }
  return ot.kind==="in"?"Por fuera":("Lado "+(sd.sg>0?1:2));
}
/* el lado que se abre primero: el de adentro; si los dos son de adentro, el que tiene un cuarto con nombre */
function alzSidePref(w){
  var s=alzSides(w);
  if(s.p.kind!==s.m.kind)return s.p.kind==="in"?1:-1;
  if(s.p.names.length!==s.m.names.length)return s.p.names.length>s.m.names.length?1:-1;
  return 1;
}
function alzCeilSmp(sd,i){
  if(!sd.faces[i])return null;
  var c=rmCeilAt(S.hojas?S.cur:0,sd.pts[i].x,sd.pts[i].y);
  return c!=null?c:rmHt(sd.rooms[i]);
}
function alzFr(g,x,y){var dx=x-g.A.x,dy=y-g.A.y;return{s:dx*g.ux+dy*g.uy,d:dx*g.nx+dy*g.ny}}
function alzHAt(sc,x){
  var t=sc.top,i,a,b,d;
  if(x<=t[0].x)return t[0].h;
  for(i=1;i<t.length;i++)if(x<=t[i].x){a=t[i-1];b=t[i];d=b.x-a.x;return d>1e-9?a.h+(b.h-a.h)*(x-a.x)/d:b.h}
  return t[t.length-1].h;
}
function alzSymWH(s){
  return ALZ_SYM[s.t]||[.12,.12];
}
/* la bajada de tubo de una caja, según el recorrido: de dónde viene (techo o piso), de qué circuito y de qué color. Los metros se sacan de la altura de ahora (así se mueven al arrastrar);
   el recorrido solo dice si la caja tiene bajada: una que se alimenta por la pared no la tiene, y una que no está en ningún circuito tampoco */
function alzDrop(s,R){
  var n,c,pp=false,cs,up;
  if(!R||!R.ok||s.on===0)return null;
  if(s.t==="tab"){
    cs=R.circuits.filter(function(q){return q.pid===s.id&&q.pd>.005});
    if(!cs.length)return null;
    return{up:!!(R.P&&R.P.piso&&cs[0].kind!=="luz"),c:"",col:cs[0].col,pn:cs[0].panel,lb:cs.length+(cs.length===1?" circuito":" circuitos")};
  }
  n=R.cOf[s.id];c=n?R.circuits[n-1]:null;if(!c)return null;
  (c.ed||[]).forEach(function(e){if(!e.sh&&e.ln&&e.v&&e.v!=="t"&&e.b&&e.b.id===s.id)pp=true});
  if(pp)return null;
  up=!!(R.P&&R.P.piso&&c.kind!=="luz"&&recKind(s.t)!=="int");
  return{up:up,c:c.name,col:c.col,pn:c.panel,lb:"circuito "+c.name+" · tablero "+c.panel};
}
/* de qué altura a qué altura va la línea de la bajada (m) y cuántos metros de tubo son; null si no hay bajada */
function alzDropZ(sc,s){
  var d=s.dr,zc,hh,c,L;
  if(!d||s.unk)return null;
  zc=s.tec&&!s.own?s.z-s.h/2:s.z;hh=Math.max(s.h,.06);
  if(d.up){L=s.z;return L>.005&&zc-hh/2>.01?{za:0,zb:zc-hh/2,L:L}:null}
  c=alzHAt(sc,s.x);L=c-s.z;
  return L>.005&&c-(zc+hh/2)>.01?{za:c,zb:zc+hh/2,L:L}:null;
}

/* ---------- la pared con todo lo que se ve desde el lado sg ---------- */
function alzScene(wid,sg,todo){
  var w=wallOf(wid),g=w&&wallGeom(w),ppm=S.ppm,hw,L,T,sc,ss,infos,sp,sm,obs,oth,ref,hs=[],tops,i,c,dp,near,walls,refs,labs,mv=(w&&w.mv)||{};
  if(!g||!(ppm>0))return null;
  hw=cotaHalf();L=g.L/ppm;T=2*hw/ppm;dp=ALZ.dp;near=.25*ppm;
  ss=alzSamples(g);infos=rmInfos();
  sp=alzSide(g,1,ss,infos);sm=alzSide(g,-1,ss,infos);
  obs=sg>0?sp:sm;oth=sg>0?sm:sp;ref=obs.n>0?obs:(oth.n>0?oth:obs);
  for(i=0;i<ss.length;i++){
    c=alzCeilSmp(ref,i);if(c==null)c=alzCeilSmp(ref===obs?oth:obs,i);if(c==null)c=rmHt(null);
    hs.push({x:sg>0?ss[i]/ppm:L-ss[i]/ppm,h:c});
  }
  hs.sort(function(a,b){return a.x-b.x});
  tops=[{x:0,h:hs[0].h}].concat(hs);tops.push({x:L,h:hs[hs.length-1].h});
  tops=tops.filter(function(q,k,a){return k===0||k===a.length-1||Math.abs(q.h-a[k-1].h)>.004||Math.abs(q.h-a[k+1].h)>.004});
  labs=winLabs();refs=computeRefs();
  sc={wid:wid,sg:sg,L:L,T:T,hw:hw,g:g,ppm:ppm,P:recPar(),sides:{p:sp,m:sm},obs:obs,oth:oth,top:tops,Hmax:0,Hmin:1e9,ops:[],ob:[],sy:[],dMax:0};
  tops.forEach(function(q){sc.Hmax=Math.max(sc.Hmax,q.h);sc.Hmin=Math.min(sc.Hmin,q.h)});
  function xv(s){return sg>0?s/ppm:L-s/ppm}
  /* puertas y ventanas */
  S.wins.forEach(function(v){
    if(v.w!==wid)return;
    var s=winSpan(v);if(!s)return;
    var a=s.off/ppm,b=(s.off+s.len)/ppm,k=winKind(v),door=winIsDoor(v);
    sc.ops.push({k:"win",id:v.id,v:v,kd:k,door:door,x0:sg>0?a:L-b,x1:sg>0?b:L-a,an:door?0:winAn(v),al:winAl(v),lab:labs[v.id]||""});
  });
  sc.ops.sort(function(a,b){return a.x0-b.x0});
  /* columnas en las puntas de la pared: media columna entra en cada esquina */
  var cn=colNodos(),cw=colLado()/2/ppm;
  sc.cols=[];
  if(cn[w.a])sc.cols.push(sg>0?[0,cw]:[L-cw,L]);
  if(cn[w.b])sc.cols.push(sg>0?[L-cw,L]:[0,cw]);
  /* símbolos de pared (toma, interruptor, tablero…) y de techo (luces, cajas de paso) */
  var Rr=null;try{Rr=recResult()}catch(_){Rr=null}
  walls=S.walls;
  S.syms.forEach(function(s){
    var f=alzFr(g,s.x,s.y),dd=f.d*sg,tec=symTecho(s.t),wh=alzSymWH(s),z,unk=false,best=null,bd=1e9,q,A,B,ok;
    if(f.s<-hw||f.s>g.L+hw)return;
    if(tec){
      if(dd<-hw*.6)return;
      if((dd-hw)/ppm>dp+.001&&Math.abs(dd)>hw)return;
    }else{
      if(Math.abs(dd)>hw+near||dd<-hw)return;      // más de 25 cm de la cara o del otro lado de la pared: no es de esta
      walls.forEach(function(w2){
        A=S.nodes[w2.a];B=S.nodes[w2.b];if(!A||!B)return;
        q=distSeg(s.x,s.y,A.x,A.y,B.x,B.y).d;
        if(q<bd-.01){bd=q;best=w2.id}
      });
      if(best!==wid)return;
    }
    z=symAltura(s);
    if(z==null){z=1;unk=true}
    sc.sy.push({k:"sym",id:s.id,s:s,x:xv(f.s),z:z,w:wh[0],h:wh[1],tec:tec,own:typeof s.ah==="number",unk:unk,off:s.on===0,
      ref:refs[s.id]||"",d:Math.max(0,dd-hw)/ppm,both:Math.abs(dd)<=hw,name:SYMNAME[s.t]||s.t,dr:alzDrop(s,Rr)});
  });
  /* muebles: los que están delante de esta pared, hasta la distancia elegida */
  (S.objs||[]).forEach(function(o){
    if(o.t==="vano")return;                             // el hueco de la losa no es un bulto
    var cs=obCorners(o,0),smin=1e9,smax=-1e9,dmin=1e9,dmax=-1e9,az,ht,x0,x1,it,q;
    cs.forEach(function(p){var f=alzFr(g,p[0],p[1]),dd=f.d*sg-hw;smin=Math.min(smin,f.s);smax=Math.max(smax,f.s);dmin=Math.min(dmin,dd);dmax=Math.max(dmax,dd)});
    if(dmax<=ppm*.02)return;                              // atrás de la cara de la pared
    if(smax<-ppm*.03||smin>g.L+ppm*.03)return;            // no está frente a esta pared
    if(!todo){
      if(mv[o.id]===0)return;                             // quitado de esta pared
      if(dmin>dp*ppm&&mv[o.id]!==1&&!(ALZ.sel&&ALZ.sel.k==="obj"&&ALZ.sel.id===o.id))return;   // más lejos de lo que se pidió (el elegido se sigue viendo)
    }
    if(alzCortado(o,wid,g,hw,sg))return;                  // hay otra pared de por medio: es de otro cuarto
    az=alzObAz(o);ht=alzObH(o);
    x0=Math.min(xv(smin),xv(smax));x1=Math.max(xv(smin),xv(smax));
    it={k:"obj",id:o.id,o:o,x0:x0,x1:x1,az:az,ht:ht,d0:Math.max(0,dmin)/ppm,d1:dmax/ppm,name:obName(o),col:!!alzIsCol(o.t)||az>0,gra:o.t==="gra",
      own:typeof o.ht==="number",azOwn:typeof o.az==="number",glass:o.t==="duch"||o.t==="duchesq"||o.t==="dvidrio"};
    if(o.t==="gra"){
      q=Math.cos((o.rot||0)*Math.PI/180)*g.ux+Math.sin((o.rot||0)*Math.PI/180)*g.uy;
      if(o.fl)q=-q;
      if(Math.abs(q)>.9){it.steps=obSteps(o);it.up=(q>0?1:-1)*(sg>0?1:-1);if(!(o.ht>0))it.ht=sc.Hmax+.15}
    }
    var pl=alzPlace(o,az,it.ht,g,sg,xv);it.parts=pl&&pl.p;it.foot=pl&&pl.f;
    sc.ob.push(it);sc.dMax=Math.max(sc.dMax,it.d1);
  });
  sc.ob.sort(function(a,b){return b.d0-a.d0||b.d1-a.d1});            // primero los más lejanos
  return sc;
}
function alzFind(sc,sel){
  var a;
  if(!sc||!sel)return null;
  a=sel.k==="win"?sc.ops:(sel.k==="sym"?sc.sy:sc.ob);
  for(var i=0;i<a.length;i++)if(a[i].id===sel.id)return a[i];
  return null;
}
function alzSelOf(it){return it?{k:it.k,id:it.id}:null}

/* ---------- pared anterior y siguiente: las del mismo cuarto, en el orden en que se recorren ---------- */
function alzRing(){
  var w=wallOf(ALZ.wid),sd=null,F,out=[],cx=0,cy=0,pts,n,i,idx=-1;
  if(!w)return{list:[],i:-1};
  sd=alzSides(w);sd=ALZ.sg>0?sd.p:sd.m;
  F=sd.kind==="in"?sd.main:null;
  S.walls.forEach(function(w2){
    var g=wallGeom(w2),ss,infos,a,b,mx,my,sg2,e,bd=1e9,t=0,ei=0;
    if(!g)return;
    mx=(g.A.x+g.B.x)/2;my=(g.A.y+g.B.y)/2;
    ss=alzSamples(g);infos=rmInfos();a=alzSide(g,1,ss,infos);b=alzSide(g,-1,ss,infos);
    if(F){
      var ina=a.faces.some(function(f){return f===F}),inb=b.faces.some(function(f){return f===F});
      if(!ina&&!inb)return;
      sg2=ina&&!inb?1:(inb&&!ina?-1:((a.faces.filter(function(f){return f===F}).length>=b.faces.filter(function(f){return f===F}).length)?1:-1));
      pts=F.pts;n=pts.length;
      for(i=0;i<n;i++){
        e=distSeg(mx,my,pts[i][0],pts[i][1],pts[(i+1)%n][0],pts[(i+1)%n][1]);
        if(e.d<bd-.01){bd=e.d;ei=i;t=Math.hypot(mx-pts[i][0],my-pts[i][1])}
      }
      out.push({w:w2.id,sg:sg2,key:ei*1e6+t});
    }else{
      if(a.kind==="in"&&b.kind==="in")return;
      sg2=a.kind==="out"?(b.kind==="out"?ALZ.sg:1):-1;
      out.push({w:w2.id,sg:sg2,mx:mx,my:my,key:0});
    }
  });
  if(!F){
    S.walls.forEach(function(w2){var g=wallGeom(w2);if(g){cx+=g.A.x+g.B.x;cy+=g.A.y+g.B.y}});
    n=S.walls.length*2||1;cx/=n;cy/=n;
    out.forEach(function(q){q.key=Math.atan2(q.my-cy,q.mx-cx)});
  }
  out.sort(function(p,q){return p.key-q.key});
  idx=-1;out.forEach(function(q,k){if(q.w===ALZ.wid)idx=k});
  if(idx<0){out.unshift({w:ALZ.wid,sg:ALZ.sg,key:0});idx=0}
  return{list:out,i:idx,face:!!F};
}
function alzNav(d){
  var r=alzRing(),n=r.list.length,q;
  if(n<2){toast("No hay otra pared de este lado");return}
  q=r.list[(r.i+d+n)%n];
  ALZ.wid=q.w;ALZ.sg=q.sg;ALZ.cam=null;ALZ.cam2=null;ALZ.sel=null;ALZ.px=null;
  alzRender();
}

/* ---------- abrir la vista ---------- */
/* con la pared (y el lado, y lo elegido) que se quiera; sin lado, el de adentro */
/* la pared (un tramo, de xa a xb metros desde la izquierda de quien mira) dibujada chica, para «Ambientes» */
function alzMini(sv,wid,sg,W,Hh,xa,xb){
  alzLoad();
  var k={wid:ALZ.wid,sg:ALZ.sg,cam:ALZ.cam,sel:ALZ.sel,tg:ALZ.tg,sc:ALZ.sc,dr:ALZ.dr};
  try{
    ALZ.wid=wid;ALZ.sg=sg;ALZ.sel=null;ALZ.dr=null;ALZ.tg={per:0,gui:0,med:1,tub:0,fre:k.tg.fre,top:0};
    var sc=alzScene(wid,sg);if(!sc)return null;
    if(xa!=null)alzCrop(sc,xa,xb);
    sv.textContent="";sv.setAttribute("viewBox","0 0 "+W+" "+Hh);
    alzFit2(sc,W,Hh);alzDraw2(sv,W,Hh,sc);
    return sc;
  }finally{for(var q in k)ALZ[q]=k[q]}
}
/* deja solo un tramo de la pared (la cara que da a un cuarto, cuando la pared sigue a otros) */
function alzCrop(sc,xa,xb){
  xa=Math.max(0,xa);xb=Math.min(sc.L,xb);
  if(xb-xa>sc.L-.05||xb-xa<.1)return;
  var L=xb-xa,top=[{x:0,h:alzHAt(sc,xa)}];
  sc.top.forEach(function(q){if(q.x>xa+.01&&q.x<xb-.01)top.push({x:q.x-xa,h:q.h})});
  top.push({x:L,h:alzHAt(sc,xb)});
  sc.ops=sc.ops.filter(function(o){return o.x1>xa+.02&&o.x0<xb-.02}).map(function(o){var c={},p;for(p in o)c[p]=o[p];c.x0=Math.max(0,o.x0-xa);c.x1=Math.min(L,o.x1-xa);return c});
  sc.cols=(sc.cols||[]).filter(function(c){return c[1]>xa+.001&&c[0]<xb-.001}).map(function(c){return[Math.max(0,c[0]-xa),Math.min(L,c[1]-xa)]});
  sc.ob=sc.ob.filter(function(o){return o.x1>xa+.06&&o.x0<xb-.06});
  sc.ob.forEach(function(o){o.x0-=xa;o.x1-=xa;if(o.parts)o.parts.forEach(function(p){p.x0-=xa;p.x1-=xa;if(p.pg)p.pg.forEach(function(q){q[0]-=xa})});if(o.foot)o.foot.forEach(function(lp){lp.forEach(function(q){q[0]-=xa})})});
  sc.sy=sc.sy.filter(function(q){return q.x>=xa-.02&&q.x<=xb+.02});
  sc.sy.forEach(function(q){q.x-=xa});
  sc.top=top;sc.L=L;sc.Hmax=0;sc.Hmin=1e9;
  top.forEach(function(q){sc.Hmax=Math.max(sc.Hmax,q.h);sc.Hmin=Math.min(sc.Hmin,q.h)});
}
/* desde «Ambientes»: la vista de pared encima, para volver con la flecha */
function alzVerDesde(wid,sg){
  alzLoad();
  var w=wallOf(wid);if(!w||!wallGeom(w))return false;
  ALZ.wid=wid;ALZ.sg=sg===1||sg===-1?sg:alzSidePref(w);ALZ.sel=null;ALZ.cam=null;ALZ.cam2=null;ALZ.px=null;
  sdGo(alzView);return true;
}
function alzOpen(wid,sg,selItem){
  alzLoad();
  var w=wallOf(wid);
  if(!w||!wallGeom(w))return false;
  ALZ.wid=wid;ALZ.sg=sg===1||sg===-1?sg:alzSidePref(w);
  ALZ.sel=selItem||null;ALZ.cam=null;ALZ.cam2=null;ALZ.px=null;
  closeMenu();
  SDG.stack=[];sdGo(alzView);
  return true;
}
/* de lo que está elegido en el plano: su pared (una puerta o ventana, una pared, o la pared más cercana a una pieza o a un mueble) */
function alzPickOf(k,id){
  var o=objOf(k,id),best=null,bd=1e9,g,f;
  if(!o)return null;
  if(k==="wall")return{wid:o.id};
  if(k==="win")return{wid:o.w,item:{k:"win",id:o.id}};
  if(k==="sym"||k==="obj"){
    S.walls.forEach(function(w){
      var A=S.nodes[w.a],B=S.nodes[w.b],q;if(!A||!B)return;
      q=distSeg(o.x,o.y,A.x,A.y,B.x,B.y).d;if(q<bd){bd=q;best=w}
    });
    if(!best)return null;
    if(k==="sym"&&!symTecho(o.t)&&bd>cotaHalf()+.25*S.ppm)return null;       // una pieza de pared que está lejos de toda pared no es de ninguna
    g=wallGeom(best);f=alzFr(g,o.x,o.y);
    return{wid:best.id,sg:f.d>=0?1:-1,item:{k:k,id:o.id}};
  }
  return null;
}
function alzPick(){return sel?alzPickOf(sel.kind,sel.id):null}
/* el botón «Ver pared» (en las tarjetas y en el engranaje «Pantalla») y la tecla Mayús + V: la pared de lo elegido; sin nada elegido, se toca la pared que se quiere ver */
function alzFromSel(){
  var p=alzPick();
  if(p)return alzOpen(p.wid,p.sg,p.item);
  alzEspera();
  return false;
}
/* el modo «toca la pared»: el mismo de enlazar luces o alinear, así Esc y el botón atrás de siempre lo cancelan */
function alzEspera(){
  closeMenu();setTool("select");
  alignMode={pared:1};renderInsp();render();
}
function alzPickInsp(box){
  box.appendChild(h("div",{class:"alt",text:"Toca la pared que quieres ver de frente (o una puerta, una ventana o una pieza que esté en ella)."}));
  box.appendChild(mkBtn("Cancelar","",function(){cancelAlign()}));
}
function alzApplyPick(p){
  var hit=pickObj(p,true),q=hit?alzPickOf(hit.kind,hit.id):null;
  if(!q){toast("Toca una pared, una puerta, una ventana o una pieza que esté en una pared");return}
  cancelAlign();selectObj({kind:hit.kind,id:hit.id},true);
  alzOpen(q.wid,q.sg,q.item);
}

/* ---------- mover y cambiar ---------- */
function alzSnapZ(sc,z){
  var c=[0,sc.P.hc,sc.P.hs,sc.P.hp,.9,2.1,sc.Hmax],i,k=ALZ.cam?ALZ.cam.k:100;
  for(i=0;i<c.length;i++)if(Math.abs(z-c[i])*k<7)return c[i];
  return Math.round(z*100)/100;
}
/* ¿la pared más cercana a ese punto es esta? (así se sabe de qué pared es una pieza) */
function alzSymNear(x,y,wid){
  var bd=1e9,best=null;
  S.walls.forEach(function(w2){var A=S.nodes[w2.a],B=S.nodes[w2.b],q;if(!A||!B)return;q=distSeg(x,y,A.x,A.y,B.x,B.y).d;if(q<bd-.01){bd=q;best=w2.id}});
  return best===wid;
}
/* corre una pieza de pared (ds px desde donde estaba) hasta donde se pueda: en una esquina la pared de al lado quedaría más cerca y la pieza dejaría de ser de esta pared */
function alzSymShift(s,sc,ox,oy,ds){
  var lo=0,hi=1,i,m,x,y;
  function pos(t){x=r1(ox+sc.g.ux*ds*t);y=r1(oy+sc.g.uy*ds*t)}
  pos(1);
  if(!alzSymNear(x,y,sc.wid)){
    for(i=0;i<9;i++){m=(lo+hi)/2;pos(m);if(alzSymNear(x,y,sc.wid))lo=m;else hi=m}
    pos(lo);
  }
  s.x=x;s.y=y;
}
/* corre algo por la pared: ds en px (+ hacia el nodo B) */
function alzShiftObj(o,sc,ds,ox,oy){if(lkDice(o))return;o.x=r1(ox+sc.g.ux*ds);o.y=r1(oy+sc.g.uy*ds)}
function alzSetWinX(v,sc,x0){
  var s=winSpan(v),len=s.len,a=ALZ.sg>0?x0*sc.ppm:sc.g.L-x0*sc.ppm-len;
  v.off=r1(clamp(a,0,Math.max(0,sc.g.L-len)));
}
function alzDragStart(pk,id,p,sc){
  var it=alzFind(sc,{k:pk,id:id}),d;
  if(!it||lkDice(pk==="sym"?it.s:(pk==="win"?it.v:it.o)))return null;
  d={t:"item",k:pk,id:id,x:p.x,y:p.y,moved:0,sel0:ALZ.sel&&ALZ.sel.k===pk&&ALZ.sel.id===id,undo:null};
  if(pk==="sym"){d.ox=it.s.x;d.oy=it.s.y;d.ah=it.s.ah;d.z0=it.z;d.xs=it.x;d.sw=it.w}
  else if(pk==="win"){d.off=it.v.off;d.an=it.v.an;d.z0=it.an;d.x0=it.x0;d.canZ=winHasSill(it.kd)}
  else{d.ox=it.o.x;d.oy=it.o.y;d.az=it.o.az;d.z0=it.az;d.canZ=it.col;d.A=alzObGeo(sc,it.o);d.sp=alzSpView(it.o,sc);d.obs=alzObstaculos(sc,it.o.id)}
  return d;
}
/* cada eje espera a que el dedo se haya movido unos 6 px: un arrastre de lado no cambia la altura (ni uno vertical la posición) por un temblor */
function alzDragMove(d,p,sc){
  var k=ALZ.cam.k,rx=p.x-d.x,ry=p.y-d.y,dx,dz,ds,it,z;
  if(!d.h&&Math.abs(rx)>=6)d.h=1;
  if(!d.v&&Math.abs(ry)>=6)d.v=1;
  if(!d.h&&!d.v)return;
  d.moved=1;
  it=alzFind(sc,{k:d.k,id:d.id});if(!it)return;
  dx=d.h?rx/k:0;dz=d.v?-ry/k:0;ds=dx*(ALZ.sg>0?1:-1)*sc.ppm;
  if(d.k==="sym"){
    if(d.h)alzSymShift(it.s,sc,d.ox,d.oy,(clamp(d.xs+dx,0,sc.L)-d.xs)*(ALZ.sg>0?1:-1)*sc.ppm);
    if(d.v){z=alzSnapZ(sc,d.z0+dz);symSetAltura(it.s,z)}
  }else if(d.k==="win"){
    if(d.h)alzSetWinX(it.v,sc,d.x0+dx);
    if(d.v&&d.canZ){winSetAn(it.v,alzSnapZ(sc,d.z0+dz));if(it.v.an+winAl(it.v)>sc.Hmax)winSetAn(it.v,Math.max(0,sc.Hmax-winAl(it.v)))}
  }else alzDragObj(d,it.o,sc,dx,d.v?ry/k:0,dz,Math.min(.12,8/k));
}
/* un mueble: de lado siempre; en la franja «desde arriba» el dedo hacia abajo lo aleja de la pared, y en el dibujo de frente hacia arriba lo cuelga más alto.
   En los dos casos el imán lo pega a lo que tenga cerca */
function alzDragObj(d,o,sc,dx,dd,dz,tol){
  var A=d.A,x=A.x0+dx,y=A.d0+(d.plan?dd:0),q,z,e;
  if(d.plan&&d.v)y=clamp(y,Math.min(0,A.d0),Math.max(3,A.d0));                // no se mete en la pared del fondo
  e=alzExtremos(sc,d.obs,y,y+A.h);
  if(d.h)x=clamp(x,Math.min(e[0],A.x0),Math.max(e[1]-A.w,A.x0));              // ni en las de los lados, ni se sale del tramo (salvo que ya sobresaliera)
  q=alzIman(sc,A,d.sp,d.obs,x,y,tol,!!d.h,!!(d.plan&&d.v));
  alzMoveObj(o,sc,d.ox,d.oy,q.x0-A.x0,q.d0-A.d0);
  d.gx=q.gx;d.gd=q.gd;
  if(!d.plan&&d.v&&d.canZ){z=alzSnapZ(sc,d.z0+dz);alzSetObAz(o,alzImanZ(sc,d.obs,A,z,tol))}
}
function alzDragCancel(d){
  var sc=ALZ.sc,it;if(!d||!d.moved||!sc)return;
  it=alzFind(sc,{k:d.k,id:d.id});if(!it)return;
  if(d.k==="sym"){it.s.x=d.ox;it.s.y=d.oy;if(d.ah==null)delete it.s.ah;else it.s.ah=d.ah}
  else if(d.k==="win"){it.v.off=d.off;if(d.an==null)delete it.v.an;else it.v.an=d.an}
  else{it.o.x=d.ox;it.o.y=d.oy;if(d.az==null)delete it.o.az;else it.o.az=d.az}
}

/* ---------- dibujo: ayudas ---------- */
function alzTx(g,x,y,s,o){
  o=o||{};
  var t=el(g,"text",{x:f1(x),y:f1(y),"font-size":o.fs||11,"text-anchor":o.an||"middle","font-weight":o.fw||600,fill:o.col||ALZ_C.ink,"pointer-events":"none"},s);
  if(o.halo!==0){t.style.stroke="#fffefb";t.style.strokeWidth=3.2;t.style.strokeLinejoin="round";t.style.paintOrder="stroke"}
  if(o.rot)t.setAttribute("transform","rotate("+o.rot+" "+f1(x)+" "+f1(y)+")");
  return t;
}
function alzLn(g,x1,y1,x2,y2,col,w,dash){
  var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col,"stroke-width":w||1,"pointer-events":"none","stroke-linecap":"round"};
  if(dash)a["stroke-dasharray"]=dash;
  return el(g,"line",a);
}
function alzRect(g,x,y,w,h,fill,stroke,sw,extra){
  var a={x:f1(x),y:f1(y),width:f1(Math.max(0,w)),height:f1(Math.max(0,h)),fill:fill||"none",stroke:stroke||"none","stroke-width":sw||1};
  if(extra)for(var q in extra)a[q]=extra[q];
  return el(g,"rect",a);
}
function alzPoly(g,pts,fill,stroke,sw,extra){
  var a={points:pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:fill||"none",stroke:stroke||"none","stroke-width":sw||1,"stroke-linejoin":"round"};
  if(extra)for(var q in extra)a[q]=extra[q];
  return el(g,"polygon",a);
}
/* el ancho de un rótulo de esta vista: aquí se escribe con la letra de la app, más ancha que la del plano (textW) */
var ALZ_TW=null;
function alzW(s,fs,fw){
  if(!ALZ_TW){ALZ_TW={c:document.createElement("canvas").getContext("2d"),f:getComputedStyle(document.body).fontFamily||"sans-serif"}}
  ALZ_TW.c.font=(fw||700)+" "+fs+"px "+ALZ_TW.f;
  return ALZ_TW.c.measureText(String(s)).width;
}
/* una medida con una rayita y su número en una etiqueta */
function alzBadge(g,x,y,s,col){
  var fs=11,w=alzW(s,fs)+8;
  alzRect(g,x-w/2,y-8,w,16,"#fffefb",col||ALZ_C.sel,1,{rx:4,"fill-opacity":.95,"pointer-events":"none"});
  alzTx(g,x,y+4,s,{fs:fs,col:ALZ_C.ink,halo:0,fw:700});
}
function alzDimV(g,x,y1,y2,s,col){
  if(Math.abs(y2-y1)<2)return;
  alzLn(g,x,y1,x,y2,col,1.4,"4 3");alzLn(g,x-4,y1,x+4,y1,col,1.4);alzLn(g,x-4,y2,x+4,y2,col,1.4);
  alzBadge(g,x,(y1+y2)/2,s,col);
}
function alzDimH(g,x1,x2,y,s,col){
  if(Math.abs(x2-x1)<2)return;
  alzLn(g,x1,y,x2,y,col,1.4,"4 3");alzLn(g,x1,y-4,x1,y+4,col,1.4);alzLn(g,x2,y-4,x2,y+4,col,1.4);
  alzBadge(g,(x1+x2)/2,y,s,col);
}
/* los pasos de la regla (en m): de a 5 cm, 10, 25 o 50 cm, 1 m… o en pies y pulgadas, según la unidad del plano */
function alzStep(k){
  var u=unKey(),imp=(u==="ft"||u==="in"||u==="fi"),c=imp?[.0762,.1524,.3048,.6096,1.2192,3.048]:[.05,.1,.25,.5,1,2],i;
  for(i=0;i<c.length;i++)if(c[i]*k>=30)return c[i];
  return c[c.length-1];
}
function alzPerson(g,cx,base,k,H,sel){
  var hp=H*k,fill="#b9c2d6",st="#6b7690",gg=el(g,"g",{"data-pk":"per","data-id":"p",style:"cursor:ew-resize"});
  alzRect(gg,cx-hp*.2,base-hp,hp*.4,hp,"transparent","none",0);
  alzRect(gg,cx-hp*.095,base-hp*.47,hp*.085,hp*.47,fill,st,1,{rx:hp*.02});
  alzRect(gg,cx+hp*.01,base-hp*.47,hp*.085,hp*.47,fill,st,1,{rx:hp*.02});
  alzRect(gg,cx-hp*.105,base-hp*.82,hp*.21,hp*.37,fill,st,1,{rx:hp*.05});
  alzLn(gg,cx-hp*.11,base-hp*.79,cx-hp*.14,base-hp*.5,st,Math.max(1.5,hp*.035));
  alzLn(gg,cx+hp*.11,base-hp*.79,cx+hp*.14,base-hp*.5,st,Math.max(1.5,hp*.035));
  el(gg,"circle",{cx:f1(cx),cy:f1(base-hp*.925),r:f1(hp*.062),fill:fill,stroke:st,"stroke-width":1});
  alzTx(gg,cx,base-hp-6,lenNumM(H),{fs:11,col:ALZ_C.mut});
}
/* el dibujo de un símbolo eléctrico sobre la pared (rojo, como en el plano) */
function alzSymGlyph(g,t,cx,cy,w,h,op){
  var c=ALZ_C.red,r=Math.min(w,h)*.5,o={"fill-opacity":op==null?1:op,"stroke-opacity":op==null?1:op};
  function R(x,y,ww,hh,rx){alzRect(g,x,y,ww,hh,"#fff",c,1.6,{rx:rx||2,"fill-opacity":o["fill-opacity"],"stroke-opacity":o["stroke-opacity"]})}
  var n,i;
  if(t==="t120"||t==="t240"||t==="gfci"||t==="crr"){
    R(cx-w/2,cy-h/2,w,h,3);
    alzLn(g,cx-w*.2,cy-h*.28,cx-w*.2,cy-h*.02,c,1.6);alzLn(g,cx+w*.2,cy-h*.28,cx+w*.2,cy-h*.02,c,1.6);
    el(g,"circle",{cx:f1(cx),cy:f1(cy+h*.22),r:f1(Math.max(1.2,w*.08)),fill:c,"pointer-events":"none"});
  }else if(t==="sw"||t==="sw2"||t==="sw3"){
    n=t==="sw"?1:(t==="sw2"?2:3);R(cx-w/2,cy-h/2,w,h,3);
    for(i=0;i<n;i++)alzRect(g,cx-w/2+w*(i+.5)/n-w*.09/n*3,cy-h*.3,w*.18/n*1.5,h*.6,c,"none",0,{rx:1});
  }else if(t==="tab"||t==="med"){
    R(cx-w/2,cy-h/2,w,h,2);
    for(i=1;i<4;i++)alzLn(g,cx-w*.35,cy-h/2+h*i/4,cx+w*.35,cy-h/2+h*i/4,c,1.2);
  }else if(t==="ac"||t==="lin"||t==="emerg"){
    R(cx-w/2,cy-h/2,w,h,3);
    for(i=1;i<3;i++)alzLn(g,cx-w*.4,cy-h/2+h*i/3,cx+w*.4,cy-h/2+h*i/3,c,1.2);
  }else{
    el(g,"circle",{cx:f1(cx),cy:f1(cy),r:f1(r),fill:"#fff",stroke:c,"stroke-width":1.6,"fill-opacity":o["fill-opacity"],"stroke-opacity":o["stroke-opacity"]});
    alzLn(g,cx-r*.7,cy-r*.7,cx+r*.7,cy+r*.7,c,1.4);alzLn(g,cx-r*.7,cy+r*.7,cx+r*.7,cy-r*.7,c,1.4);
  }
}

/* ---------- dibujo 2D: la pared de frente ---------- */
/* dónde está la persona (en m desde la esquina izquierda): pegada al final de la pared, o donde la hayan puesto */
function alzPx(sc,k){return ALZ.px!=null?ALZ.px:sc.L+(k?26/k:.55)}
/* las alturas de siempre, para las guías */
function alzGuides(sc){
  var q=[[sc.P.hc,"Tomas"],[sc.P.hs,"Interruptores"],[.9,"Mesón"],[sc.P.hp,"Tablero"],[2.1,"Puerta"]].filter(function(a){return a[0]>0&&a[0]<sc.Hmax});
  q.sort(function(a,b){return a[0]-b[0]});
  return q;
}
function alzFit2(sc,W,Hh){
  var mL=52,mR=ALZ.tg.per?46:12,mT=24,mB=64,x0=-.15,x1=sc.L+.15,z0=-.12,z1=Math.max(sc.Hmax,ALZ.tg.per?1.7:0)+.3,dm=alzPlanD(sc),ex=dm?36:0,k;   // dm: el fondo de la franja «desde arriba»
  k=clamp(Math.min((W-mL-mR)/(x1-x0),(Hh-mT-mB-ex)/(z1-z0+dm)),8,900);
  ALZ.cam={k:k,ox:mL+(W-mL-mR-(x1-x0)*k)/2-x0*k,oy:mT+(Hh-mT-mB-ex-(z1-z0+dm)*k)/2+z1*k,w:W,h:Hh,dm:dm};
}
function alzSymBox(s,X,Z,k){
  var zc=s.tec&&!s.own?s.z-s.h/2:s.z;
  return{cx:X(s.x),cy:Z(zc),pw:Math.max(s.w*k,15),ph:Math.max(s.h*k,17)};
}
/* malla: rayas cruzadas dentro de un rectángulo */
function alzRayas(g,x,y,w,h,paso,col){
  function seg(s){
    for(var c=paso;c<w+h;c+=paso){
      var u0=Math.max(0,c-h),u1=Math.min(w,c);if(u1<=u0)continue;
      var a=[x+(s>0?u0:w-u0),y+(c-u0)],b=[x+(s>0?u1:w-u1),y+(c-u1)];
      alzLn(g,a[0],a[1],b[0],b[1],col,.9);
    }
  }
  seg(1);seg(-1);
}
/* celosía (tablillas) o malla (cuadros) sobre una cara en perspectiva: P(u,z) con u y z de 0 a 1 */
function alzRejas3(g,P,largo,alto,kd){
  var i,n,a,b;
  n=Math.max(2,Math.round(alto/(kd==="l"?.12:.2)));
  for(i=1;i<n;i++){a=P(0,i/n);b=P(1,i/n);alzLn(g,a[0],a[1],b[0],b[1],kd==="l"?ALZ_C.glassS:"#66738a",kd==="l"?1.5:.9)}
  if(kd!=="m")return;
  n=Math.max(2,Math.round(largo/.2));
  for(i=1;i<n;i++){a=P(i/n,0);b=P(i/n,1);alzLn(g,a[0],a[1],b[0],b[1],"#66738a",.9)}
}
function alzOpBox(sc,op,X,Z){
  var zt=Math.min(op.an+op.al,alzHAt(sc,(op.x0+op.x1)/2)),ya=Z(op.an),yb=Z(zt),x0=X(op.x0),x1=X(op.x1);
  return{x0:x0,x1:x1,ya:ya,yb:yb,w:x1-x0,h:ya-yb};
}
/* un registro de lo ocupado: cada rótulo busca un lugar libre y, si no lo hay, no se dibuja (así nada se monta sobre otra cosa) */
function alzOcc(){
  var a=[];
  function free(r){for(var i=0;i<a.length;i++)if(r[0]<a[i][2]&&r[2]>a[i][0]&&r[1]<a[i][3]&&r[3]>a[i][1])return false;return true}
  return{
    put:function(r){if(!free(r))return false;a.push(r);return true},
    take:function(r){a.push(r)},
    box:function(x,y,s,fs,an){var w=alzW(s,fs),x0=an==="end"?x-w:(an==="start"?x:x-w/2);return[x0-2,y-fs*.9,x0+w+2,y+fs*.3]}
  };
}
function alzDraw2(sv,W,Hh,sc){
  var cam=ALZ.cam,k=cam.k,tg=ALZ.tg,sel=ALZ.sel,X=function(x){return cam.ox+x*k},Z=function(z){return cam.oy-z*k},y0=Z(0),
      g=el(sv,"g",{}),df=el(sv,"defs",{}),pt,top=[],i,it,gi,sl2,sl=alzFind(sc,sel),per=tg.per,oc=alzOcc(),LB={sy:{},ob:{},gd:[],dr:{}},
      gds=tg.gui?alzGuides(sc):[],pcx=X(alzPx(sc,k)),tz=Z(sc.top[0].h),r,t,st,z;
  pt=el(df,"pattern",{id:"alzh",width:7,height:7,patternUnits:"userSpaceOnUse",patternTransform:"rotate(45)"});
  el(pt,"line",{x1:0,y1:0,x2:0,y2:7,stroke:"#8f98ad","stroke-width":1.2});
  g.parentNode.insertBefore(df,g);
  /* dónde va cada rótulo: primero lo que siempre se dibuja, luego los números por orden de importancia */
  oc.take([0,0,48,Hh]);
  oc.take([X(0)+2,tz+2,X(0)+8+alzW("Techo "+lenNumM(sc.top[0].h),10.5),tz+18]);
  sc.sy.forEach(function(s){var b=alzSymBox(s,X,Z,k);oc.take([b.cx-b.pw/2-1,b.cy-b.ph/2-1,b.cx+b.pw/2+1,b.cy+b.ph/2+1])});
  if(per)oc.take([pcx-.34*k,y0-1.7*k-18,pcx+.34*k,y0]);
  sc.ops.forEach(function(op){
    var b=alzOpBox(sc,op,X,Z),cx=(b.x0+b.x1)/2,ly=b.yb+Math.min(b.h/2+4,16);
    if(b.w>26&&b.h>16){oc.take(oc.box(cx,ly,op.lab,11.5,"middle"));if(tg.med&&b.w>58&&b.h>38)oc.take(oc.box(cx,ly+13,lenNumM(op.x1-op.x0)+" × "+lenNumM(op.al),10,"middle"))}
  });
  sc.sy.forEach(function(s){
    var b=alzSymBox(s,X,Z,k),q={};
    if(s.ref){r=oc.box(b.cx,b.cy-b.ph/2-6,s.ref,10.5,"middle");if(oc.put(r))q.ref=1}
    if(tg.med){
      t=s.unk?"?":lenNumM(s.z);
      r=oc.box(b.cx+b.pw/2+4,b.cy+4,t,10,"start");
      if(r[2]<=W-2&&oc.put(r))q.med=[b.cx+b.pw/2+4,"start",t];
      else{r=oc.box(b.cx-b.pw/2-4,b.cy+4,t,10,"end");if(r[0]>=48&&oc.put(r))q.med=[b.cx-b.pw/2-4,"end",t]}
    }
    LB.sy[s.id]=q;
  });
  if(tg.med)sc.ob.forEach(function(ob){
    var x0=X(ob.x0),x1=X(ob.x1),yt=Z(ob.az+ob.ht),c=[[x1+3,yt+11,"start"],[x0-3,yt+11,"end"],[(x0+x1)/2,yt-4,"middle"],[x1+3,yt+24,"start"]],j;
    t=lenNumM(ob.az+ob.ht);
    for(j=0;j<c.length;j++){r=oc.box(c[j][0],c[j][1],t,10,c[j][2]);if(r[0]>=48&&r[2]<=W-2&&oc.put(r)){LB.ob[ob.id]=[c[j][0],c[j][1],c[j][2],t];break}}
  });
  var blk=[];
  sc.ops.forEach(function(op){var b=alzOpBox(sc,op,X,Z);blk.push([b.x0,b.yb,b.x1,b.ya])});
  sc.ob.forEach(function(ob){blk.push([X(ob.x0),Z(ob.az+ob.ht),X(ob.x1),Z(ob.az)])});
  function onShape(q){for(var m=0;m<blk.length;m++)if(q[0]<blk[m][2]&&q[2]>blk[m][0]&&q[1]<blk[m][3]&&q[3]>blk[m][1])return true;return false}
  /* los metros de cada bajada, al lado de su línea: en el primer lugar libre, y primero sin tapar ninguna pieza */
  if(tg.tub&&tg.med)[false,true].forEach(function(ok){sc.sy.forEach(function(s){
    var e=alzDropZ(sc,s),ya,yb,y1,y2,cx,j,m,q,tt,y;
    if(!e||LB.dr[s.id])return;
    ya=Z(e.za);yb=Z(e.zb);y1=Math.min(ya,yb);y2=Math.max(ya,yb);if(y2-y1<26)return;
    cx=X(s.x);tt=(e.up?"↑":"↓")+lenNumM(e.L);
    for(j=0;j<7&&!LB.dr[s.id];j++){
      y=ya+(yb-ya)*[.5,.36,.64,.22,.78,.1,.9][j]+4;
      if(y-10<y1||y+3>y2)continue;
      for(m=0;m<2&&!LB.dr[s.id];m++){
        q=m?[cx-5,y,"end"]:[cx+5,y,"start"];r=oc.box(q[0],q[1],tt,10,q[2]);
        if(r[0]>=48&&r[2]<=W-2&&(ok||!onShape(r))&&oc.put(r))LB.dr[s.id]=[q[0],q[1],q[2],tt];
      }
    }
  })});
  /* cada guía busca dónde rotularse: primero con su número y sin tapar nada, luego solo el nombre, y al final solo el nombre aunque pase por encima de una pieza */
  [[true,false],[true,true],[false,true]].forEach(function(cd){
    gds.forEach(function(q,j){
      var y=Z(q[0]),s=cd[1]?q[1]:q[1]+" "+lenNumM(q[0]),w=alzW(s,10),x,v,d;
      if(LB.gd[j])return;
      for(x=W-4;x-w>=50&&!LB.gd[j];x-=cd[1]?10:16)for(v=0;v<2&&!LB.gd[j];v++){
        d=v?[y+2,y+13]:[y-12,y-1];r=[x-w-2,d[0],x+2,d[1]];
        if(!(cd[0]&&onShape(r))&&oc.put(r))LB.gd[j]=[x,v?y+11:y-3,s];
      }
    });
  });
  /* techo (la losa) y piso */
  top=sc.top.map(function(q){return[X(q.x),Z(q.h)]});
  sl2=Math.max(6,.14*k);
  alzPoly(g,top.concat(top.slice().reverse().map(function(p){return[p[0],p[1]-sl2]})),"url(#alzh)","none",0,{"fill-opacity":.55,"pointer-events":"none"});
  alzRect(g,X(-.25),y0,(sc.L+.5)*k,Math.max(6,.12*k),"url(#alzh)","none",0,{"fill-opacity":.55,"pointer-events":"none"});
  /* la pared */
  alzPoly(g,[[X(0),y0]].concat(top).concat([[X(sc.L),y0]]),ALZ_C.wall,ALZ_C.wallS,1.6,{"pointer-events":"none"});
  alzLn(g,X(-.25),y0,X(sc.L+.25),y0,"#363d52",2.4);
  /* las bajadas de tubo: del techo (o del piso) hasta cada caja, del color de su circuito; van debajo de todo porque el tubo está dentro de la pared */
  if(tg.tub)sc.sy.forEach(function(s){
    var e=alzDropZ(sc,s),ya,yb,cx,isS;
    if(!e)return;
    ya=Z(e.za);yb=Z(e.zb);if(Math.abs(yb-ya)<3)return;
    cx=X(s.x);isS=sel&&sel.k==="sym"&&sel.id===s.id;
    gi=el(g,"g",{"data-dr":s.id,"pointer-events":"none"});
    alzLn(gi,cx,ya,cx,yb,s.dr.col,isS?2.6:1.7,"5 3");
    el(gi,"circle",{cx:f1(cx),cy:f1(ya),r:isS?3.2:2.6,fill:s.dr.col});
  });
  alzTx(g,X((sc.cols||[]).reduce(function(a,c){return c[0]<.01?c[1]:a},0))+4,tz+14,"Techo "+lenNumM(sc.top[0].h),{an:"start",fs:10.5,col:ALZ_C.mut});
  if(sc.Hmax-sc.Hmin>.02)alzTx(g,X(sc.L)-4,Z(sc.top[sc.top.length-1].h)+14,lenNumM(sc.top[sc.top.length-1].h),{an:"end",fs:10.5,col:ALZ_C.mut});
  /* puertas y ventanas */
  sc.ops.forEach(function(op){
    var b=alzOpBox(sc,op,X,Z),x0=b.x0,x1=b.x1,ya=b.ya,yb=b.yb,w=b.w,h=b.h,isSel=sel&&sel.k==="win"&&sel.id===op.id;
    gi=el(g,"g",{"data-pk":"win","data-id":op.id,style:"cursor:grab"});
    var ar=winArco(op.v),zt=Math.min(op.an+op.al,alzHAt(sc,(op.x0+op.x1)/2)),fa=ar?arcoFlecha(ar,op.x1-op.x0,zt-op.an,op.v.fl):0,ys=fa?Z(zt-fa):yb;
    /* el contorno: recto o con arco (alzHueco dibuja uno u otro) */
    var alzHueco=function(fill,stroke,sw,ex){
      if(!fa){alzRect(gi,x0,yb,w,h,fill,stroke,sw,ex);return}
      var pts=arcoPts(ar,op.x1-op.x0,op.an,zt,op.v.fl,null,24).map(function(p){return[x0+p[0]*w,Z(p[1])]});
      var at={points:pts.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:fill,stroke:stroke,"stroke-width":sw,"stroke-linejoin":"round","data-arco":ar},k_;
      for(k_ in ex||{})at[k_]=ex[k_];el(gi,"polygon",at);
    };
    if(op.kd==="h"){
      alzHueco("#fffefb","#7a8399",1.6,{"stroke-dasharray":"5 4"});
    }else if(op.kd==="b"){
      alzRect(gi,x0,yb,w,h,"#fffefb","#7a8399",1.4,{"stroke-dasharray":"5 4"});
      alzRect(gi,x0-2,ya,w+4,Math.max(4,.06*k),"#d9c7a3","#8a6d3b",1.2);            // la losa de la barra
    }else if(op.door){
      alzHueco(ALZ_C.door,ALZ_C.doorS,1.8);
      var hr=ya-ys,yp=ys;      // la parte recta de la hoja
      if(fa)alzLn(gi,x0,ys,x1,ys,ALZ_C.doorS,1.2);
      if(op.kd==="c"){alzRect(gi,x0+w*.5,yp+3,w*.5-3,hr-3,"#f1dfba",ALZ_C.doorS,1.2);alzLn(gi,x0+w*.2,yp+hr*.5,x0+w*.42,yp+hr*.5,ALZ_C.doorS,1.6)}
      else{alzRect(gi,x0+w*.12,yp+hr*.1,w*.76,hr*.34,"none",ALZ_C.doorS,1);alzRect(gi,x0+w*.12,yp+hr*.54,w*.76,hr*.36,"none",ALZ_C.doorS,1);
        el(gi,"circle",{cx:f1(x1-Math.min(12,w*.12)),cy:f1(yp+hr*.52),r:3.2,fill:ALZ_C.doorS})}
    }else{
      alzHueco(op.kd==="m"?"#e4e8ee":ALZ_C.glass,op.kd==="m"?"#4d586b":ALZ_C.glassS,2);
      var hr2=ya-ys;
      if(fa)alzLn(gi,x0,ys,x1,ys,ALZ_C.glassS,1.4);      // el travesaño donde arranca el arco
      if(op.kd==="v"&&w>34)alzLn(gi,(x0+x1)/2,yb,(x0+x1)/2,ya,ALZ_C.glassS,1.4);
      if(op.kd==="l")for(var yy=ys+Math.max(6,.1*k);yy<ya-2;yy+=Math.max(6,.1*k)){alzLn(gi,x0+1.5,yy,x1-1.5,yy,ALZ_C.glassS,1.6);alzLn(gi,x0+1.5,yy+2.2,x1-1.5,yy+2.2,"#fff",1.2)}
      else if(op.kd==="m")alzRayas(gi,x0,ys,w,hr2,Math.max(7,.1*k),"#66738a");
      else alzLn(gi,x0+w*.14,ya-hr2*.2,x0+w*.3,ya-hr2*.6,"#fff",2);
      alzRect(gi,x0-3,ya,w+6,Math.max(3,.03*k),"#d9d3c3",ALZ_C.wallS,1);
    }
    if(isSel)alzRect(gi,x0-3,yb-3,w+6,h+6,"none",ALZ_C.sel,2.4,{rx:3});
    if(w>26&&h>16){
      alzTx(gi,(x0+x1)/2,yb+Math.min(h/2+4,16),op.lab,{fs:11.5,fw:700,col:op.door?ALZ_C.doorS:ALZ_C.glassS});
      if(tg.med&&w>58&&h>38)alzTx(gi,(x0+x1)/2,yb+Math.min(h/2+4,16)+13,lenNumM(op.x1-op.x0)+" × "+lenNumM(op.al),{fs:10,fw:600,col:ALZ_C.mut});
    }
  });
  (sc.cols||[]).forEach(function(c){var t_=alzHAt(sc,(c[0]+c[1])/2);alzRect(g,X(c[0]),Z(t_),Math.max(3,X(c[1])-X(c[0])),Z(0)-Z(t_),"#aab2c6",ALZ_C.wallS,1.4,{"pointer-events":"none"})});
  /* líneas guía: las alturas de siempre */
  gds.forEach(function(q,j){
    var y=Z(q[0]);
    alzLn(g,X(-.25),y,X(sc.L+.25),y,"#7a8fd0",1,"7 5");
    if(LB.gd[j])alzTx(g,LB.gd[j][0],LB.gd[j][1],LB.gd[j][2],{an:"end",fs:10,col:"#5b6fb0",fw:600});
  });
  /* muebles, del más lejano al más cercano */
  sc.ob.forEach(function(ob){
    var x0=X(ob.x0),x1=X(ob.x1),yb=Z(ob.az),yt=Z(ob.az+ob.ht),w=x1-x0,isSel=sel&&sel.k==="obj"&&sel.id===ob.id,far=Math.min(.5,ob.d0*.12),fill=ob.glass?"#cfeaf4":ALZ_C.ob,q;
    gi=el(g,"g",{"data-pk":"obj","data-id":ob.id,style:"cursor:grab"});
    if(ALZ.tg.fre&&ob.parts){
      alzFront2(el(gi,"g",{opacity:.8-far}),ob.parts,X,Z);
      alzRect(gi,x0,yt,w,yb-yt,"transparent","none",0);                // se toca en cualquier parte del mueble, también en sus huecos
    }else if(ob.steps){
      var pts=[[x0,yb]],n=ob.steps,hh=ob.ht*k,j,xa,xb,yy;
      for(j=0;j<n;j++){
        xa=ob.up>0?x0+w*j/n:x1-w*j/n;xb=ob.up>0?x0+w*(j+1)/n:x1-w*(j+1)/n;yy=yb-hh*(j+1)/n;
        if(j===0)pts=[[xa,yb]];
        pts.push([xa,yy]);pts.push([xb,yy]);
      }
      pts.push([ob.up>0?x1:x0,yb]);
      alzPoly(gi,pts,fill,ALZ_C.obS,1.6,{"fill-opacity":.4-far});
    }else{
      alzRect(gi,x0,yt,w,yb-yt,fill,ALZ_C.obS,1.6,{"fill-opacity":(ob.glass?.3:.42)-far,rx:2,"stroke-dasharray":ob.gra?"6 4":""});
    }
    if(ob.col&&ob.az>0)alzLn(gi,(x0+x1)/2,yb,(x0+x1)/2,y0,ALZ_C.obS,1,"2 4");
    if(isSel)alzRect(gi,x0-3,yt-3,w+6,yb-yt+6,"none",ALZ_C.sel,2.4,{rx:3});
    if(w>34&&yb-yt>16&&!(ALZ.tg.fre&&ob.parts&&ALZ.tg.top&&!(isSel&&ob.az>=.9))){     // con la franja, los nombres van abajo y no tapan las puertas
      var nm=ob.name,fs=11.5;
      while(nm.length>3&&alzW(nm,fs)>w-8)nm=nm.slice(0,-2);
      if(nm!==ob.name)nm=nm.replace(/\s+$/,"")+"…";
      if(alzW(nm,fs)<=w-4)alzTx(gi,(x0+x1)/2,(yt+yb)/2+4,nm,{fs:fs,fw:600,col:"#33407a"});
    }
    q=LB.ob[ob.id];
    if(q)alzTx(gi,q[0],q[1],q[3],{an:q[2],fs:10,col:ALZ_C.obS,fw:700});
  });
  /* tomas, interruptores, luces, tablero */
  sc.sy.forEach(function(s){
    var b=alzSymBox(s,X,Z,k),cx=b.cx,cy=b.cy,pw=b.pw,ph=b.ph,isSel=sel&&sel.k==="sym"&&sel.id===s.id,q=LB.sy[s.id]||{};
    gi=el(g,"g",{"data-pk":"sym","data-id":s.id,style:"cursor:grab"});
    alzRect(gi,cx-Math.max(pw/2,15),cy-Math.max(ph/2,15),Math.max(pw,30),Math.max(ph,30),"transparent","none",0);
    alzSymGlyph(gi,s.s.t,cx,cy,pw,ph,s.off||s.tec&&!s.own?.7:1);
    if(s.unk)alzRect(gi,cx-pw/2-3,cy-ph/2-3,pw+6,ph+6,"none",ALZ_C.mut,1,{"stroke-dasharray":"3 3"});
    if(isSel)alzRect(gi,cx-pw/2-4,cy-ph/2-4,pw+8,ph+8,"none",ALZ_C.sel,2.4,{rx:4});
    if(q.ref||isSel&&s.ref)alzTx(gi,cx,cy-ph/2-6,s.ref,{fs:10.5,fw:700,col:ALZ_C.red});
    if(q.med)alzTx(gi,q.med[0],cy+4,q.med[2],{an:q.med[1],fs:10,col:ALZ_C.red,fw:700});
  });
  /* los metros de las bajadas, encima de todo */
  if(tg.tub)sc.sy.forEach(function(s){
    var q=LB.dr[s.id];
    if(q)alzTx(el(g,"g",{"data-drl":s.id,"pointer-events":"none"}),q[0],q[1],q[3],{an:q[2],fs:10,col:s.dr.col,fw:700});
  });
  /* la persona */
  if(per)alzPerson(g,pcx,y0,k,1.7);
  /* lo elegido: sus medidas */
  if(sl)alzSelDims(g,sc,sl,X,Z,k);
  if(ALZ.dr&&ALZ.dr.moved&&ALZ.dr.gx!=null)alzLn(g,X(ALZ.dr.gx),Z(sc.Hmax),X(ALZ.dr.gx),y0,ALZ_C.sel,1.4,"5 4");
  /* la regla de alturas, a la izquierda */
  alzRect(g,0,0,46,Hh,"#fffefb",null,0,{"fill-opacity":.93,"pointer-events":"none"});
  alzLn(g,46,0,46,Hh,"#c9d0e0",1);
  st=alzStep(k);
  alzLn(g,40,y0,40,Math.max(0,Z(sc.Hmax)),"#6b7690",1.2);
  for(z=0;z<=sc.Hmax+.001;z+=st){
    alzLn(g,36,Z(z),44,Z(z),"#6b7690",1.2);
    if(Z(z)>10&&Z(z)<Hh-4)alzTx(g,34,Z(z)+3.5,lenNumM(z),{an:"end",fs:10,col:ALZ_C.mut,halo:0,fw:600});
  }
  for(z=0;z<=sc.Hmax+.001;z+=st/2)if(Math.abs(Math.round(z/st)*st-z)>1e-6)alzLn(g,39,Z(z),44,Z(z),"#9aa3b8",1);
  alzTx(g,22,14,unAb(),{fs:10.5,col:ALZ_C.mut,halo:0});
  /* el largo, abajo: de esquina a abertura a esquina */
  var cuts=[0],yD=Math.min(Hh-34,y0+26),tot=sc.L;
  sc.ops.forEach(function(op){cuts.push(Math.max(0,op.x0),Math.min(sc.L,op.x1))});
  cuts.push(sc.L);cuts.sort(function(a,b){return a-b});
  alzRect(g,46,yD-14,W-46,48,"#fffefb",null,0,{"fill-opacity":.9,"pointer-events":"none"});
  for(i=0;i<cuts.length;i++){
    alzLn(g,X(cuts[i]),yD-5,X(cuts[i]),yD+5,"#6b7690",1.2);
    if(i>0&&cuts[i]-cuts[i-1]>.005){
      alzLn(g,X(cuts[i-1]),yD,X(cuts[i]),yD,"#6b7690",1);
      if((X(cuts[i])-X(cuts[i-1]))>alzW(lenNumM(cuts[i]-cuts[i-1]),10)+6)alzTx(g,(X(cuts[i])+X(cuts[i-1]))/2,yD-4,lenNumM(cuts[i]-cuts[i-1]),{fs:10,col:ALZ_C.mut,halo:0});
    }
  }
  alzTx(g,(X(0)+X(sc.L))/2,yD+17,"Pared: "+lenTextM(tot),{fs:11.5,col:ALZ_C.ink,halo:0,fw:700});
  alzDrawPlan(g,sc,X,k,yD+52);
}
/* las medidas de lo elegido: altura desde el piso y distancias a las esquinas */
function alzSelDims(g,sc,it,X,Z,k){
  var c=ALZ_C.sel,y0=Z(0),cx,cy,x0,x1;
  if(it.k==="sym"){
    var zc=it.tec&&!it.own?it.z-it.h/2:it.z;
    cx=X(it.x);cy=Z(zc);
    alzDimV(g,cx-Math.max(it.w*k,15)/2-10,y0,cy,lenNumM(it.z),c);
    alzDimH(g,X(0),cx-Math.max(it.w*k,15)/2-4,cy-Math.max(it.h*k,17)/2-14,lenNumM(it.x),c);
    alzDimH(g,cx+Math.max(it.w*k,15)/2+4,X(sc.L),cy-Math.max(it.h*k,17)/2-14,lenNumM(sc.L-it.x),c);
  }else if(it.k==="win"){
    x0=X(it.x0);x1=X(it.x1);
    if(it.an>0)alzDimV(g,x0-9,y0,Z(it.an),lenNumM(it.an),c);
    alzDimV(g,x1+9,Z(it.an),Z(it.an+it.al),lenNumM(it.al),c);
    var top=alzHAt(sc,(it.x0+it.x1)/2);
    if(top-(it.an+it.al)>.04)alzDimV(g,x0-9,Z(it.an+it.al),Z(top),lenNumM(top-(it.an+it.al)),c);
    alzDimH(g,X(0),x0,Z(it.an+it.al/2),lenNumM(it.x0),c);
    alzDimH(g,x1,X(sc.L),Z(it.an+it.al/2),lenNumM(sc.L-it.x1),c);
  }else{
    x0=X(it.x0);x1=X(it.x1);
    if(it.az>0)alzDimV(g,x0-9,y0,Z(it.az),lenNumM(it.az),c);
    alzDimV(g,x1+9,Z(it.az),Z(it.az+it.ht),lenNumM(it.ht),c);
    var yh=it.az<.05?y0-10:Z(it.az+it.ht/2);        // de lo que está en el piso, junto al piso: a media altura tapaba las tomas
    alzDimH(g,X(0),x0,yh,it.x0<-.005?"sale "+lenNumM(-it.x0):lenNumM(it.x0),c);
    alzDimH(g,x1,X(sc.L),yh,sc.L-it.x1<-.005?"sale "+lenNumM(it.x1-sc.L):lenNumM(sc.L-it.x1),c);
  }
}

/* ---------- dibujo isométrico ---------- */
function alzIsoBox(g,P,b,fill,stroke,op,m,pk,id,sel){
  var sd=m>0?b.x2:b.x1,
      top=[P(b.x1,b.y1,b.z2),P(b.x2,b.y1,b.z2),P(b.x2,b.y2,b.z2),P(b.x1,b.y2,b.z2)],
      fro=[P(b.x1,b.y1,b.z1),P(b.x2,b.y1,b.z1),P(b.x2,b.y1,b.z2),P(b.x1,b.y1,b.z2)],
      sid=[P(sd,b.y1,b.z1),P(sd,b.y2,b.z1),P(sd,b.y2,b.z2),P(sd,b.y1,b.z2)],gg=g,ex={};
  if(pk){gg=el(g,"g",{"data-pk":pk,"data-id":id,style:"cursor:pointer"})}
  if(op!=null)ex["fill-opacity"]=op;
  alzPoly(gg,sid,dzvShade(fill,.8),stroke,.9,ex);
  alzPoly(gg,fro,fill,stroke,.9,ex);
  alzPoly(gg,top,dzvShade(fill,1.35),stroke,.9,ex);
  if(sel)[sid,fro,top].forEach(function(pl){alzPoly(gg,pl,ALZ_C.sel,ALZ_C.sel,2.2,{"fill-opacity":.28,"pointer-events":"none"})});
  return{top:top,fro:fro,sid:sid};
}
function alzDrawIso(sv,W,Hh,sc){
  var m=ALZ.m<0?-1:1,L=sc.L,T=sc.T,P=dzvIsoFn({x1:0,x2:L},m),sel=ALZ.sel,g=el(sv,"g",{}),bx=[],meta=[],i,j,cam,mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9,
      D=Math.max(1.2,sc.dMax)+.3,fx0=-.45,fx1=L+(ALZ.tg.per?1.35:.45),fy0=-D,fy1=T+.25,top=sc.top,H=sc.Hmax,gy,k,SS,p;
  /* la cámara: se ajusta una vez */
  [fx0,fx1].forEach(function(x){[fy0,fy1].forEach(function(y){[0,H+.1].forEach(function(z){
    p=P(x,y,z);mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1]);
  })})});
  if(!ALZ.cam2){
    k=clamp(Math.min((W-24)/(mxx-mnx),(Hh-24)/(mxy-mny)),6,900);
    ALZ.cam2={k:k,ox:W/2-(mnx+mxx)/2*k,oy:Hh/2-(mny+mxy)/2*k,w:W,h:Hh};
  }
  cam=ALZ.cam2;k=cam.k;
  SS=function(q){return[cam.ox+q[0]*k,cam.oy+q[1]*k]};
  var Q=function(x,y,z){return SS(P(x,y,z))};
  /* el piso, con una rejilla de un metro (o un pie) */
  alzPoly(g,[Q(fx0,fy0,0),Q(fx1,fy0,0),Q(fx1,fy1,0),Q(fx0,fy1,0)],"#eef0f4","#aab2c5",1,{"pointer-events":"none"});
  gy=unKey()==="ft"||unKey()==="in"||unKey()==="fi"?.3048:1;
  for(i=Math.ceil(fx0/gy);i*gy<=fx1;i++){p=Q(i*gy,fy0,0);j=Q(i*gy,fy1,0);alzLn(g,p[0],p[1],j[0],j[1],"#d3d8e3",1)}
  for(i=Math.ceil(fy0/gy);i*gy<=fy1;i++){p=Q(fx0,i*gy,0);j=Q(fx1,i*gy,0);alzLn(g,p[0],p[1],j[0],j[1],"#d3d8e3",1)}
  /* la pared: la cara de adelante con sus huecos, el interior de los huecos y el canto de arriba */
  var path="",front=[Q(0,0,0)];
  top.forEach(function(q){front.push(Q(q.x,0,q.h))});
  front.push(Q(L,0,0));
  path="M"+front.map(function(q){return f1(q[0])+" "+f1(q[1])}).join("L")+"Z";
  sc.ops.forEach(function(op){
    var zt=Math.min(op.an+op.al,alzHAt(sc,(op.x0+op.x1)/2)),a=Q(op.x0,0,op.an),b=Q(op.x1,0,op.an),c=Q(op.x1,0,zt),d=Q(op.x0,0,zt);
    path+="M"+[a,b,c,d].map(function(q){return f1(q[0])+" "+f1(q[1])}).join("L")+"Z";
  });
  el(g,"path",{d:path,fill:ALZ_C.wall,stroke:ALZ_C.wallS,"stroke-width":1.4,"fill-rule":"evenodd","stroke-linejoin":"round","pointer-events":"none"});
  sc.ops.forEach(function(op){
    var zt=Math.min(op.an+op.al,alzHAt(sc,(op.x0+op.x1)/2)),isSel=sel&&sel.k==="win"&&sel.id===op.id,gi=el(g,"g",{"data-pk":"win","data-id":op.id,style:"cursor:pointer"}),
        jx=m>0?op.x0:op.x1,ym=T/2;
    /* los lados del hueco que se ven: una jamba y el antepecho */
    alzPoly(gi,[Q(jx,0,op.an),Q(jx,T,op.an),Q(jx,T,zt),Q(jx,0,zt)],dzvShade(ALZ_C.wall,.78),ALZ_C.wallS,.9);
    if(op.an>0)alzPoly(gi,[Q(op.x0,0,op.an),Q(op.x1,0,op.an),Q(op.x1,T,op.an),Q(op.x0,T,op.an)],dzvShade(ALZ_C.wall,1.25),ALZ_C.wallS,.9);
    if(op.kd==="h"){
      alzPoly(gi,[Q(op.x0,0,op.an),Q(op.x1,0,op.an),Q(op.x1,0,zt),Q(op.x0,0,zt)],"none","#7a8399",1.4,{"stroke-dasharray":"5 4"});
    }else if(op.kd==="b"){
      /* la losa de la barra: hacia este lado si vuela para acá */
      var ov=winOv(op.v),aca=(op.v.sd===-1?-1:1)*sc.sg>0,y0b=aca?-ov:0,y1b=aca?T:T,z1b=op.an,z0b=op.an-.06;
      alzPoly(gi,[Q(op.x0,0,op.an),Q(op.x1,0,op.an),Q(op.x1,0,zt),Q(op.x0,0,zt)],"none","#7a8399",1.4,{"stroke-dasharray":"5 4"});
      alzPoly(gi,[Q(op.x0,y0b,z1b),Q(op.x1,y0b,z1b),Q(op.x1,y1b,z1b),Q(op.x0,y1b,z1b)],"#e4c89a","#8a6d3b",1.2);
      alzPoly(gi,[Q(op.x0,y0b,z0b),Q(op.x1,y0b,z0b),Q(op.x1,y0b,z1b),Q(op.x0,y0b,z1b)],"#cfae78","#8a6d3b",1.2);
      var xc=m>0?op.x1:op.x0;
      alzPoly(gi,[Q(xc,y0b,z0b),Q(xc,y1b,z0b),Q(xc,y1b,z1b),Q(xc,y0b,z1b)],"#b9955f","#8a6d3b",1);
    }else if(op.door){
      alzPoly(gi,[Q(op.x0,ym,0),Q(op.x1,ym,0),Q(op.x1,ym,zt),Q(op.x0,ym,zt)],ALZ_C.door,ALZ_C.doorS,1.4,{"fill-opacity":.95});
    }else{
      alzPoly(gi,[Q(op.x0,ym,op.an),Q(op.x1,ym,op.an),Q(op.x1,ym,zt),Q(op.x0,ym,zt)],op.kd==="m"?"#dfe4ea":ALZ_C.glass,op.kd==="m"?"#4d586b":ALZ_C.glassS,1.6,{"fill-opacity":.7});
      if(op.kd==="l"||op.kd==="m")alzRejas3(gi,function(u,z){return Q(op.x0+(op.x1-op.x0)*u,ym,op.an+(zt-op.an)*z)},op.x1-op.x0,zt-op.an,op.kd);
    }
    if(isSel)alzPoly(gi,[Q(op.x0,0,op.an),Q(op.x1,0,op.an),Q(op.x1,0,zt),Q(op.x0,0,zt)],ALZ_C.sel,ALZ_C.sel,2.6,{"fill-opacity":.22});
  });
  (sc.cols||[]).forEach(function(c){
    var h_=alzHAt(sc,(c[0]+c[1])/2),fz=-.025,x0=c[0],x1=c[1];      // sale un poco de la cara de la pared
    alzPoly(g,[Q(x0,fz,0),Q(x1,fz,0),Q(x1,fz,h_),Q(x0,fz,h_)],"#aab2c6",ALZ_C.wallS,1.2,{"pointer-events":"none"});
    var xl=m>0?x1:x0;
    alzPoly(g,[Q(xl,fz,0),Q(xl,0,0),Q(xl,0,h_),Q(xl,fz,h_)],"#8a93ac",ALZ_C.wallS,1,{"pointer-events":"none"});
  });
  for(i=0;i<top.length-1;i++)alzPoly(g,[Q(top[i].x,0,top[i].h),Q(top[i+1].x,0,top[i+1].h),Q(top[i+1].x,T,top[i+1].h),Q(top[i].x,T,top[i].h)],dzvShade(ALZ_C.wall,1.3),ALZ_C.wallS,1,{"pointer-events":"none"});
  var ex=m>0?L:0,eh=m>0?top[top.length-1].h:top[0].h;
  alzPoly(g,[Q(ex,0,0),Q(ex,T,0),Q(ex,T,eh),Q(ex,0,eh)],dzvShade(ALZ_C.wall,.82),ALZ_C.wallS,1.2,{"pointer-events":"none"});
  /* las bajadas de tubo, pegadas a la cara de la pared (lo de adelante las tapa) */
  if(ALZ.tg.tub)sc.sy.forEach(function(s){
    var e=alzDropZ(sc,s),a,b,gd;
    if(!e)return;
    a=Q(s.x,-.012,e.za);b=Q(s.x,-.012,e.zb);
    gd=el(g,"g",{"data-dr":s.id,"pointer-events":"none"});
    alzLn(gd,a[0],a[1],b[0],b[1],s.dr.col,1.6,"4 3");
    el(gd,"circle",{cx:f1(a[0]),cy:f1(a[1]),r:2.4,fill:s.dr.col});
  });
  /* lo que está adelante: muebles, símbolos y la persona, del más lejano al más cercano */
  sc.ob.forEach(function(ob){
    if(ALZ.tg.fre&&ob.parts){
      ob.parts.forEach(function(p){bx.push({x1:p.x0,x2:p.x1,y1:-p.d1,y2:-p.d0,z1:p.z0,z2:p.z1,pk:"obj",id:ob.id,fill:ALZ_MC[p.k],op:p.k==="g"?.45:1,r:p.r,part:1,
        pg:p.pg&&p.pg.map(function(q){return[q[0],-q[1]]})})});
      return;
    }
    var b={x1:ob.x0,x2:ob.x1,y1:-ob.d1,y2:-ob.d0,z1:ob.az,z2:ob.az+ob.ht};
    if(b.y2-b.y1<.02)b.y1=b.y2-.02;
    b.pk="obj";b.id=ob.id;b.fill=ob.glass?"#cfeaf4":ALZ_C.ob;b.op=ob.glass?.45:.82;b.nm=ob.name;bx.push(b);
  });
  sc.sy.forEach(function(s){
    var zc=s.tec&&!s.own?s.z-s.h/2:s.z,w=Math.max(s.w,.06),hh=Math.max(s.h,.06),b={x1:s.x-w/2,x2:s.x+w/2,y1:-.035,y2:0,z1:zc-hh/2,z2:zc+hh/2};
    b.pk="sym";b.id=s.id;b.fill="#f6b4ba";b.op=.95;bx.push(b);
  });
  if(ALZ.tg.per){
    var px=ALZ.px!=null?ALZ.px:sc.L+.8,py=-.4;       // a la derecha de la pared, sin tapar lo de la esquina
    [{x1:px-.14,x2:px-.02,y1:py-.08,y2:py+.08,z1:0,z2:.8},{x1:px+.02,x2:px+.14,y1:py-.08,y2:py+.08,z1:0,z2:.8},{x1:px-.2,x2:px+.2,y1:py-.12,y2:py+.12,z1:.8,z2:1.45},{x1:px-.09,x2:px+.09,y1:py-.09,y2:py+.09,z1:1.5,z2:1.7}].forEach(function(b){
      b.pk="per";b.id="p";b.fill="#b9c2d6";b.op=.95;bx.push(b);
    });
  }
  /* el orden se calcula en milímetros: su holgura está pensada para esa medida */
  dzvIsoOrder(bx.map(function(b){return{x1:b.x1*1000,x2:b.x2*1000,y1:b.y1*1000,y2:b.y2*1000,z1:b.z1*1000,z2:b.z2*1000}}),m).forEach(function(ix){
    var b=bx[ix],isSel=!!(sel&&b.pk===sel.k&&b.id===sel.id),f,c;
    if(b.r){alzIsoRound(g,Q,b,b.fill,b.op);return}
    if(b.pg){alzIsoPrism(g,Q,b,m,b.fill,b.op);return}
    f=alzIsoBox(g,Q,b,b.fill,"#4f5f93",b.op,m,b.pk,b.id,isSel&&!b.part);
    if(b.nm&&dzvArea(f.fro)>1500){c=dzvCen(f.fro);alzTx(g,c[0],c[1]+4,b.nm,{fs:11,col:"#33407a",fw:600})}
  });
  /* la marca de lo elegido y el nombre de los muebles hechos de piezas */
  sc.ob.forEach(function(ob){
    if(!(ALZ.tg.fre&&ob.parts))return;
    var fc=[Q(ob.x0,-ob.d1,ob.az),Q(ob.x1,-ob.d1,ob.az),Q(ob.x1,-ob.d1,ob.az+ob.ht),Q(ob.x0,-ob.d1,ob.az+ob.ht)],c;
    if(sel&&sel.k==="obj"&&sel.id===ob.id)alzIsoSel(g,Q,ob.x0,ob.x1,-ob.d1,-ob.d0,ob.az,ob.az+ob.ht,m);
    if(dzvArea(fc)>1500){c=dzvCen(fc);alzTx(g,c[0],c[1]+4,alzShort(ob.name,Math.max(70,Math.abs(fc[1][0]-fc[0][0])+24),11),{fs:11,col:"#33407a",fw:600})}
  });
  alzTx(g,W/2,Hh-8,"Pared "+lenTextM(L)+" · alto "+lenTextM(sc.Hmax),{fs:11,col:ALZ_C.mut,halo:0});
}

/* ---------- la pantalla ---------- */
function alzRender(){if(sdOpen)sdShow(alzView)}
function alzDraw(){
  var sv=ALZ.sv,box=sv&&sv.parentNode,W,Hh,sc,msg;
  if(!sv||!box)return;
  ALZ.cw=box.clientWidth;ALZ.ch=box.clientHeight;
  W=Math.max(160,ALZ.cw);Hh=Math.max(160,ALZ.ch);
  sv.textContent="";sv.setAttribute("viewBox","0 0 "+W+" "+Hh);
  sc=ALZ.sc=alzScene(ALZ.wid,ALZ.sg);
  if(!sc){msg=el(sv,"text",{x:W/2,y:Hh/2,"text-anchor":"middle","font-size":14,fill:ALZ_C.mut},"Esta pared ya no existe");return}
  /* si el dibujo cambió de tamaño (apareció la tarjeta) y nadie lo acercó, se vuelve a acomodar: si no, la franja de abajo queda cortada */
  if(!ALZ.user&&!ALZ.dr){
    var dmn=alzPlanD(sc);                                    // o si la franja ahora es más honda (se eligió o se alejó un mueble)
    if(ALZ.cam&&(ALZ.cam.w!==W||ALZ.cam.h!==Hh||dmn>ALZ.cam.dm+.05||dmn<ALZ.cam.dm-.6))ALZ.cam=null;
    if(ALZ.cam2&&(ALZ.cam2.w!==W||ALZ.cam2.h!==Hh))ALZ.cam2=null;
  }
  if(ALZ.v==="iso"){alzDrawIso(sv,W,Hh,sc)}
  else{if(!ALZ.cam)alzFit2(sc,W,Hh);alzDraw2(sv,W,Hh,sc)}
}
/* el título: «Pared 2 de 5 · 3.40 m» */
function alzTitle(sc){
  var r=alzRing(),t="Pared";
  if(r.list.length>1)t+=" "+(r.i+1)+" de "+r.list.length;
  return t;
}
function alzItemName(it){
  if(it.k==="sym")return(it.name||"Pieza")+(it.ref?" · "+it.ref:"");
  if(it.k==="win")return(it.kd==="h"?"Hueco":winKindName(it.v))+" · "+it.lab;
  return it.name;
}
function alzField(txt,inp){return sdField(txt,inp)}
/* dónde está lo elegido (en m desde la izquierda de quien mira) y hasta dónde puede correrse */
function alzSpan(sc,it){
  if(it.k==="sym")return{x:it.x,lo:0,hi:sc.L};
  var w=it.x1-it.x0,e;
  if(it.k!=="obj")return{x:it.x0,lo:0,hi:Math.max(0,sc.L-w)};
  e=alzExtremos(sc,alzObstaculos(sc,it.id),it.d0,it.d1);                        // un mueble se detiene en la cara de la pared de al lado
  return{x:it.x0,lo:Math.min(e[0],it.x0),hi:Math.max(e[1]-w,it.x0)};
}
/* correr lo elegido a la izquierda (−1) o a la derecha (+1) de como se ve la pared, la cantidad escrita (la misma de «Mover» en el plano) */
function alzNudge(dir,paso){
  var sc=ALZ.sc,it=sc&&alzFind(sc,ALZ.sel),cm=paso||parseCm(adjAmt),sp,n,sg=ALZ.sg>0?1:-1,o,bx,by,bo,d;
  if(!it)return;
  if(cm==null||!(cm>0)){toast("Escribe cuánto mover: "+unNudgeEj());return}
  sp=alzSpan(sc,it);n=clamp(sp.x+dir*cm/100,sp.lo,sp.hi);
  o=it.k==="sym"?it.s:(it.k==="win"?it.v:it.o);bx=o.x;by=o.y;bo=o.off;
  if(lkDice(o))return;
  if(it.k==="sym")alzSymShift(o,sc,bx,by,(n-it.x)*sg*sc.ppm);
  else if(it.k==="win"){alzSetWinX(o,sc,n);normWins()}
  else alzShiftObj(o,sc,(n-it.x0)*sg*sc.ppm,bx,by);
  d=it.k==="win"?Math.abs(o.off-bo):Math.hypot(o.x-bx,o.y-by);
  /* en el tope de la pared puede quedar un sobrante de milímetros (redondeo): eso no es moverse */
  if(d<sc.ppm*Math.min(.004,cm/200)){
    if(it.k==="win")o.off=bo;else{o.x=bx;o.y=by}
    toast("No se puede mover más hacia ese lado");return;
  }
  commit();alzRender();
}
/* la fila «Mover»: cuánto y hacia dónde (izquierda o derecha, como se ve la pared) */
function alzMover(sc,it){
  var w=h("div",{class:"alzmv"}),ai=h("input",{type:"text",inputmode:"decimal",class:"num sm","aria-label":"Cuánto mover, en "+unSmallName()}),sp=alzSpan(sc,it),b;
  ai.value=adjAmt;
  ai.addEventListener("input",function(){adjAmt=ai.value});
  ai.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ai.blur()}});
  w.appendChild(h("span",{class:"lb",text:"Mover"}));
  w.appendChild(ai);
  w.appendChild(h("span",{class:"un",text:unSmall()}));
  b=mkBtn("← Izquierda","mini",function(){alzNudge(-1)},"Correr hacia la izquierda, como se ve la pared");
  b.disabled=!(sp.x>sp.lo+.0005);b.setAttribute("data-d","l");w.appendChild(b);
  b=mkBtn("Derecha →","mini",function(){alzNudge(1)},"Correr hacia la derecha, como se ve la pared");
  b.disabled=!(sp.x<sp.hi-.0005);b.setAttribute("data-d","r");w.appendChild(b);
  if(it.k==="obj"){
    b=mkBtn("↑ A la pared","mini",function(){alzNudgeFondo(-1)},"Acercar a la pared del fondo");
    b.disabled=!(alzObGeo(sc,it.o).d0>.0005);b.setAttribute("data-d","u");w.appendChild(b);
    b=mkBtn("↓ Hacia afuera","mini",function(){alzNudgeFondo(1)},"Alejar de la pared");
    b.setAttribute("data-d","d");w.appendChild(b);
  }
  return w;
}
function alzNum(m,cb,label){return mkNum(lenNumM(m),function(n){cb(n);commit();alzRender()},label,"len")}
/* el dibujo de frente de un mueble, con sus medidas: la vista «Frente» de su despiece (← vuelve a la pared) */
function alzVerFrente(id){
  DZ_OPEN.vw=true;DZV_ST.v="fre";DZV_ST.fr="on";
  sdGo(function(root){
    var r=dzInstView(root,id);
    setTimeout(function(){var s=[].filter.call(root.querySelectorAll("details.sdsec"),function(d){var q=d.querySelector("summary");return q&&q.textContent==="Vistas del mueble"})[0];if(s)s.scrollIntoView({block:"start"})},60);
    return r;
  });
}
/* la tarjeta de lo elegido: sus números, para escribirlos */
function alzCard(box,sc,it){
  var card=h("div",{class:"alzcard"}),gr=h("div",{class:"rgrid"}),acts=h("div",{class:"sdrow"}),a,txt,e,dtxt="";
  card.appendChild(h("div",{class:"alzct"},[h("b",{text:alzItemName(it)}),h("span",{text:alzItemSub(sc,it)})]));
  if(it.k==="sym"){
    a=it.s;
    gr.appendChild(alzField("Altura ("+unAb()+")",alzNum(it.z,function(n){if(n>6)toast("La altura va de 0 a "+lenTextM(6));symSetAltura(a,n)},"Altura de la pieza en "+unName())));
    gr.appendChild(alzField("Desde la izquierda ("+unAb()+")",alzNum(it.x,function(n){alzSymShift(a,sc,a.x,a.y,(clamp(n,0,sc.L)-it.x)*(ALZ.sg>0?1:-1)*sc.ppm)},"Distancia desde la esquina izquierda, en "+unName())));
    if(it.own)acts.appendChild(mkBtn("Altura normal","mini",function(){delete a.ah;commit();alzRender()},"Volver a la altura de siempre ("+lenTextM(symAlturaDefAt(a)||0)+")"));
    e=alzDropZ(sc,it);
    if(e)dtxt=(it.dr.up?"Sube del piso ":"Baja del techo ")+lenTextM(e.L)+" de tubo ("+it.dr.lb+")";
  }else if(it.k==="win"){
    a=it.v;
    gr.appendChild(alzField("Alto ("+unAb()+")",alzNum(it.al,function(n){winSetAl(a,n)},"Alto de la abertura en "+unName())));
    if(winHasSill(it.kd))gr.appendChild(alzField((it.kd==="b"?"Alto de la barra (":"Antepecho (")+unAb()+")",alzNum(it.an,function(n){winSetAn(a,n)},"Del piso al borde de abajo, en "+unName())));
    gr.appendChild(alzField("Desde la izquierda ("+unAb()+")",alzNum(it.x0,function(n){alzSetWinX(a,sc,n);normWins()},"Distancia desde la esquina izquierda, en "+unName())));
  }else{
    a=it.o;
    if(alzAlong(a,sc)){
      e=alzObGeo(sc,a);
      gr.appendChild(alzField("Ancho ("+unAb()+")",alzNum(e.w,function(n){alzResize(sc,a,"x",n)},"Cuánto ocupa a lo largo de la pared, en "+unName())));
      gr.appendChild(alzField("Fondo ("+unAb()+")",alzNum(e.h,function(n){alzResize(sc,a,"d",n)},"Cuánto mide de atrás hacia adelante, en "+unName())));
    }
    gr.appendChild(alzField("Altura ("+unAb()+")",alzNum(it.ht,function(n){alzSetObH(a,n)},"Alto del mueble en "+unName())));
    gr.appendChild(alzField("Del piso a su base ("+unAb()+")",alzNum(it.az,function(n){alzSetObAz(a,n)},"A qué altura del piso va la parte de abajo (0 si está en el piso), en "+unName())));
    gr.appendChild(alzField("Desde la izquierda ("+unAb()+")",alzNum(it.x0,function(n){alzShiftObj(a,sc,(clamp(n,0,Math.max(0,sc.L-(it.x1-it.x0)))-it.x0)*(ALZ.sg>0?1:-1)*sc.ppm,a.x,a.y)},"Distancia desde la esquina izquierda a su borde, en "+unName())));
    if(it.own)acts.appendChild(mkBtn("Altura normal","mini",function(){delete a.ht;commit();alzRender()},"Volver al alto de siempre ("+lenTextM(alzObHDef(a))+")"));
    if(it.azOwn)acts.appendChild(mkBtn("Sin colgar","mini",function(){delete a.az;commit();alzRender()},"Volver a donde va de siempre"));
    if(UD[a.t]&&UD[a.t].despiece){
      acts.appendChild(mkBtn("Frente","mini",function(){alzVerFrente(a.id)},"Dibujo de frente de este mueble, con sus medidas"));
      acts.appendChild(mkBtn("Despiece","mini",function(){var id=a.id;sdGo(function(root){return dzInstView(root,id)})},"Lista de cortes de este mueble"));
    }
  }
  if(it.k==="obj"){card.appendChild(alzLibre(sc,it.o));card.appendChild(alzMover(sc,it));card.appendChild(alzPegarFila());card.appendChild(gr);card.appendChild(alzPide(sc,it.o))}
  else{card.appendChild(gr);card.appendChild(alzMover(sc,it))}
  if(dtxt)card.appendChild(h("div",{class:"fine alzdr",text:dtxt}));
  if(it.k==="obj")acts.appendChild(mkBtn("Quitar de esta pared","mini",function(){alzVerMueble(ALZ.wid,it.id,false);ALZ.sel=null;commit();alzRender()},"Que no salga en el dibujo de esta pared (vuelve con «Elegir muebles»)"));
  acts.appendChild(mkBtn("Elegir en el plano","mini",function(){var k=it.k,id=it.id;sdClose();setTool("select");selectObj({kind:k,id:id})},"Cerrar esta vista y dejarla elegida en el plano"));
  txt=h("div",{class:"fine",text:"Arrástrala hacia arriba o abajo para cambiar su altura, o a los lados para correrla; o escribe cuánto moverla y toca Izquierda o Derecha."});
  if(it.k==="obj")txt.textContent=(ALZ.v==="iso"?"Muévelo con las flechas de arriba; ":(ALZ.tg.top?"En «Desde arriba» arrástralo a donde quieras: se pega solo a lo que tenga cerca. ":"Arrástralo a los lados (se pega solo a lo que tenga cerca); para moverlo en fondo enciende «Desde arriba». "))+
    (it.col&&ALZ.v!=="iso"?"En el dibujo de frente, súbelo o bájalo para cambiar su altura.":"")+(window.matchMedia&&matchMedia("(pointer:fine)").matches?" Con las flechas del teclado también se mueve: 1 paso, con Ctrl 10 pasos y con Mayús lo escrito en «Mover».":"");
  if(it.k==="win"&&it.door)txt.textContent="Arrástrala a los lados para correrla; o escribe cuánto moverla y toca Izquierda o Derecha. El alto se escribe aquí.";
  var lo=it.k==="sym"?it.s:(it.k==="win"?it.v:it.o);          // el candado también se pone y se quita desde aquí
  acts.appendChild(lkBoton(lo.lk?"Soltar candado":"Bloquear",lo.lk?LYI.abierto:LYI.cerrado,function(){if(lo.lk)delete lo.lk;else lo.lk=1;commit();render();alzRender()},lo.lk?"Dejar que se mueva otra vez":"Que no se mueva ni se elija sin querer"));
  card.appendChild(acts);card.appendChild(txt);
  box.appendChild(card);
}
function alzItemSub(sc,it){
  if(it.k==="sym")return it.unk?"sin altura definida":(it.both?"en la pared · ":"")+"a "+lenTextM(it.z)+" del piso";
  if(it.k==="win")return lenTextM(it.x1-it.x0)+" × "+lenTextM(it.al)+(it.an>0?" · antepecho "+lenTextM(it.an):"");
  var q=alzObGeo(sc,it.o),al=alzAlong(it.o,sc);
  return(al?"ocupa "+lenTextM(q.w)+" × "+lenTextM(q.h)+" · ":"girado · ")+lenTextM(it.ht)+" de alto"+(it.az>0?" · colgado a "+lenTextM(it.az):"");
}
/* los controles de abajo: qué muebles, qué se ve y lo elegido */
function alzPanel(){
  var pn=ALZ.pn,sc=ALZ.sc,sl;
  if(!pn)return;
  pn.textContent="";
  if(!sc)return;
  sl=alzFind(sc,ALZ.sel);if(!sl&&ALZ.sel)ALZ.sel=null;
  var r1w=h("div",{class:"sdrow"});
  r1w.appendChild(alzDpSeg(alzRender));
  var oc=(wallOf(ALZ.wid)||{}).mv,nq=oc?Object.keys(oc).filter(function(k){return oc[k]===0&&(S.objs||[]).some(function(o){return o.id===k})}).length:0;
  r1w.appendChild(mkBtn("Elegir muebles"+(nq?" ("+nq+" quitados)":""),"mini",function(){alzElegirSheet(ALZ.wid,ALZ.sg)},"Elegir qué muebles salen en esta pared"));
  if(ALZ.v==="iso")r1w.appendChild(mkBtn("Girar","mini",function(){ALZ.m=-ALZ.m;ALZ.cam2=null;alzSave();alzRender()},"Ver desde el otro lado"));
  else r1w.appendChild(mkBtn("Ver todo","mini",function(){ALZ.cam=null;ALZ.user=0;alzDraw()},"Acomodar la pared en la pantalla"));
  pn.appendChild(r1w);
  var r2=h("div",{class:"sdrow"});
  r2.appendChild(mkTog("Persona",!!ALZ.tg.per,function(){ALZ.tg.per=ALZ.tg.per?0:1;alzSave();ALZ.cam=null;ALZ.cam2=null;alzRender()},"Mostrar una persona de 1.70 m para comparar"));
  r2.appendChild(mkTog("Guías",!!ALZ.tg.gui,function(){ALZ.tg.gui=ALZ.tg.gui?0:1;alzSave();alzRender()},"Líneas con las alturas de siempre: tomas, interruptores, mesón, puerta"));
  r2.appendChild(mkTog("Medidas",!!ALZ.tg.med,function(){ALZ.tg.med=ALZ.tg.med?0:1;alzSave();alzRender()},"Escribir la altura de cada pieza"));
  r2.appendChild(mkTog("Tubos",!!ALZ.tg.tub,function(){ALZ.tg.tub=ALZ.tg.tub?0:1;alzSave();alzRender()},"Mostrar la bajada del tubo del techo (o del piso) a cada caja, del color de su circuito"));
  r2.appendChild(mkTog("Frentes",!!ALZ.tg.fre,function(){ALZ.tg.fre=ALZ.tg.fre?0:1;alzSave();alzRender()},"Los muebles con sus puertas, cajones y su forma; apagado, como cajas"));
  if(ALZ.v!=="iso")r2.appendChild(mkTog("Desde arriba",!!ALZ.tg.top,function(){ALZ.tg.top=ALZ.tg.top?0:1;alzSave();ALZ.cam=null;alzRender()},"Debajo de la pared, los muebles vistos desde arriba: su forma y cuánto salen"));
  pn.appendChild(r2);
  if(sl)alzCard(pn,sc,sl);
  else pn.appendChild(h("div",{class:"fine",text:"Toca una pieza, una puerta o una ventana para ver su altura."}));
}

/* ---------- los dedos y el ratón sobre el dibujo ---------- */
function alzBind(sv){
  var P=ALZ.ptr={};
  function pos(e){var r=sv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
  function hit(e){var t=e.target;while(t&&t!==sv){if(t.getAttribute&&t.getAttribute("data-pk"))return t;t=t.parentNode}return null}
  function cam(){return ALZ.v==="iso"?ALZ.cam2:ALZ.cam}
  function pinch(){
    var ks=Object.keys(P),a=P[ks[0]],b=P[ks[1]],c=cam();
    return{t:"pinch",d:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,c0:{k:c.k,ox:c.ox,oy:c.oy}};
  }
  function zoomAt(c0,cx,cy,f){
    var c=cam(),k=clamp(c0.k*f,6,1500);f=k/c0.k;
    c.k=k;c.ox=cx-(cx-c0.ox)*f;c.oy=cy-(cy-c0.oy)*f;
  }
  function end(e,cancel){
    var d=ALZ.dr,sc=ALZ.sc;
    delete P[e.pointerId];
    if(Object.keys(P).length>0){ALZ.dr=Object.keys(P).length>=2?pinch():null;return}
    ALZ.dr=null;
    if(!d)return;
    if(d.t==="item"){
      if(cancel){alzDragCancel(d);alzDraw();return}
      if(d.moved){normWins();commit();if(d.plan&&!ALZ.user)ALZ.cam=null;alzDraw();alzPanel()}
      else{ALZ.sel={k:d.k,id:d.id};alzDraw();alzPanel()}
    }else if(d.t==="pan"&&!d.moved&&!cancel){
      if(d.tap){ALZ.sel=d.tap;alzDraw();alzPanel()}
      else if(ALZ.sel){ALZ.sel=null;alzDraw();alzPanel()}
    }
  }
  sv.addEventListener("pointerdown",function(e){
    if(e.button>0)return;
    var p=pos(e),t=hit(e),pk,id;
    P[e.pointerId]=p;try{sv.setPointerCapture(e.pointerId)}catch(_){}
    e.preventDefault();
    if(Object.keys(P).length>=2){if(ALZ.dr&&ALZ.dr.t==="item")alzDragCancel(ALZ.dr);ALZ.dr=pinch();return}
    if(t){
      pk=t.getAttribute("data-pk");id=t.getAttribute("data-id");
      if(pk==="per"&&ALZ.v!=="iso"){ALZ.dr={t:"per",x:p.x,px0:alzPx(ALZ.sc,ALZ.cam.k)};return}
      if(pk!=="per"&&ALZ.sc){
        var ya=ALZ.sel&&ALZ.sel.k===pk&&ALZ.sel.id===id;
        /* con el dedo, una pieza se corre solo si ya está elegida (un dedo suelto mueve la vista); con el ratón se corre directo */
        if(ALZ.v!=="iso"&&(ya||e.pointerType==="mouse")){
          ALZ.dr=alzDragStart(pk,id,p,ALZ.sc);
          if(ALZ.dr&&t.getAttribute("data-plan")){ALZ.dr.canZ=0;ALZ.dr.dm=alzPlanD(ALZ.sc);ALZ.dr.plan=1}   // en la franja «desde arriba» subir el dedo no cambia la altura: acerca o aleja de la pared
          if(ALZ.dr&&!ya){ALZ.sel={k:pk,id:id};alzDraw();alzPanel()}
          return;
        }
        ALZ.dr={t:"pan",x:p.x,y:p.y,moved:0,c0:{ox:cam().ox,oy:cam().oy},tap:{k:pk,id:id}};
        return;
      }
    }
    ALZ.dr={t:"pan",x:p.x,y:p.y,moved:0,c0:{ox:cam().ox,oy:cam().oy}};
  });
  sv.addEventListener("pointermove",function(e){
    var d=ALZ.dr,p,c,sc=ALZ.sc;
    if(!P[e.pointerId])return;
    p=pos(e);P[e.pointerId]=p;
    if(!d)return;
    if(d.t==="pinch"){
      if(Object.keys(P).length<2)return;
      var ks=Object.keys(P),a=P[ks[0]],b=P[ks[1]];
      ALZ.user=1;zoomAt(d.c0,(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)/d.d);
      alzDraw();return;
    }
    if(d.t==="pan"){
      c=cam();
      if(!d.moved&&Math.hypot(p.x-d.x,p.y-d.y)<4)return;
      d.moved=1;ALZ.user=1;c.ox=d.c0.ox+p.x-d.x;c.oy=d.c0.oy+p.y-d.y;alzDraw();return;
    }
    if(d.t==="per"&&sc){
      ALZ.px=Math.round((d.px0+(p.x-d.x)/ALZ.cam.k)*100)/100;alzDraw();return;
    }
    if(d.t==="item"&&sc){alzDragMove(d,p,sc);if(d.moved)alzDraw()}
  });
  sv.addEventListener("pointerup",function(e){end(e,false)});
  sv.addEventListener("pointercancel",function(e){end(e,true)});
  sv.addEventListener("wheel",function(e){
    var c=cam(),p=pos(e),f=Math.exp(-e.deltaY*.0016);
    if(!c)return;
    e.preventDefault();ALZ.user=1;
    zoomAt({k:c.k,ox:c.ox,oy:c.oy},p.x,p.y,clamp(f,.5,2));alzDraw();
  },{passive:false});
  sv.addEventListener("dblclick",function(e){if(!hit(e)){ALZ.cam=null;ALZ.cam2=null;ALZ.user=0;alzDraw()}});
}
function alzKey(e){
  if(!sdOpen||SDG.stack[SDG.stack.length-1]!==alzView||e.defaultPrevented||e.altKey||((e.ctrlKey||e.metaKey)&&!/^Arrow/.test(e.key))||e.isComposing)return;
  var t=e.target,tg=t&&t.tagName,typing=tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT",c;
  if(e.key==="Escape"){
    if(typing){try{t.blur()}catch(_){}e.preventDefault();return}
    e.preventDefault();sdBack();return;
  }
  if(typing)return;
  /* con algo elegido las flechas lo mueven (Ctrl o Mayús: 10 pasos); sin nada elegido cambian de pared */
  if(/^Arrow/.test(e.key)&&ALZ.sel&&ALZ.sc&&alzFind(ALZ.sc,ALZ.sel)){
    e.preventDefault();
    var paso=e.shiftKey&&!e.ctrlKey&&!e.metaKey?null:kbCm(e);      // Mayús: lo escrito en «Mover»
    if(e.key==="ArrowLeft")alzNudge(-1,paso);else if(e.key==="ArrowRight")alzNudge(1,paso);else alzNudgeFondo(e.key==="ArrowUp"?-1:1,paso);
    return;
  }
  if(e.ctrlKey||e.metaKey)return;
  if(e.key==="ArrowLeft"){e.preventDefault();alzNav(-1)}
  else if(e.key==="ArrowRight"){e.preventDefault();alzNav(1)}
  else if(e.key==="+"||e.key==="="||e.key==="-"||e.key==="_"){
    c=ALZ.v==="iso"?ALZ.cam2:ALZ.cam;if(!c||!ALZ.sv)return;
    var W=ALZ.sv.parentNode.clientWidth,Hh=ALZ.sv.parentNode.clientHeight,f=(e.key==="+"||e.key==="=")?1.25:.8,k=clamp(c.k*f,6,1500);
    c.ox=W/2-(W/2-c.ox)*k/c.k;c.oy=Hh/2-(Hh/2-c.oy)*k/c.k;c.k=k;ALZ.user=1;e.preventDefault();alzDraw();
  }else if(e.key==="0"||e.key==="Home"){e.preventDefault();ALZ.cam=null;ALZ.cam2=null;ALZ.user=0;alzDraw()}
}
function alzAfterUndo(){
  if(!wallOf(ALZ.wid)){sdClose();toast("Esa pared ya no está");return}
  ALZ.sc=null;alzRender();
}
function alzView(root){
  alzLoad();
  var sc=alzScene(ALZ.wid,ALZ.sg),w=wallOf(ALZ.wid),hd,bar,cv,sv,pn,sides,ro=null,onKey,onRes,ex;
  if(!sc||!w){root.appendChild(sdHead("Vista por pared",{}));root.appendChild(h("div",{class:"sdb"},[h("p",{class:"sdi",text:"Esta pared ya no existe."})]));return null}
  sides=sc.sides;
  function btn(txt,fn,label,cls){var b=h("button",{type:"button",class:cls||"sdx","aria-label":label,text:txt});b.addEventListener("click",fn);return b}
  hd=sdHead("",{titleNode:h("div",{class:"sdt",text:alzTitle(sc)}),right:[
    btn("↶",function(){if(undo())alzAfterUndo();else toast("No hay nada que deshacer")},"Atrás: deshace lo último"),
    btn("↷",function(){if(redo())alzAfterUndo();else toast("No hay nada que rehacer")},"Adelante: vuelve a poner lo que deshiciste"),
    btn("◀",function(){alzNav(-1)},"Pared anterior"),
    btn("▶",function(){alzNav(1)},"Pared siguiente")]});
  root.appendChild(hd);
  bar=h("div",{class:"alzbar"});
  bar.appendChild(mkSeg("",[[1,alzSideName(sides.p,sides.m),"Ver la pared desde este lado"],[-1,alzSideName(sides.m,sides.p),"Ver la pared desde este lado"]],ALZ.sg,function(v){ALZ.sg=v;ALZ.cam=null;ALZ.cam2=null;ALZ.sel=null;alzRender()},"alzsd"));
  bar.appendChild(mkSeg("",[["2d","2D recto","Vista de frente, en 2D"],["iso","Isométrica","Vista en volumen"]],ALZ.v,function(v){ALZ.v=v;alzSave();ALZ.cam=null;ALZ.cam2=null;alzRender()},"alzvw"));
  root.appendChild(bar);
  cv=h("div",{class:"alzcv"});
  sv=document.createElementNS(NS,"svg");sv.setAttribute("class","alzsv");sv.setAttribute("role","img");sv.setAttribute("aria-label","Vista de la pared de frente");
  cv.appendChild(sv);
  pn=h("div",{class:"alzpn"});
  root.appendChild(h("div",{class:"alzmid"},[cv,pn]));
  ALZ.user=0;
  ALZ.sv=sv;ALZ.pn=pn;ALZ.sc=sc;
  alzBind(sv);
  alzPanel();alzDraw();
  onKey=function(e){alzKey(e)};
  document.addEventListener("keydown",onKey);
  onRes=function(){alzDraw()};
  window.addEventListener("resize",onRes);
  try{if(window.ResizeObserver){ro=new ResizeObserver(function(){if(ALZ.sv===sv&&sv.parentNode&&(ALZ.cw!==cv.clientWidth||ALZ.ch!==cv.clientHeight)){if(!ALZ.user){ALZ.cam=null;ALZ.cam2=null}alzDraw()}});ro.observe(cv)}}catch(_){}
  return function(){
    document.removeEventListener("keydown",onKey);window.removeEventListener("resize",onRes);
    if(ro)try{ro.disconnect()}catch(_){}
    ALZ.sv=null;ALZ.pn=null;ALZ.sc=null;ALZ.dr=null;ALZ.ptr=null;
  };
}
