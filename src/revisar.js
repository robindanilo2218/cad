/* ================= REVISAR EL PLANO =================
   Cuarto por cuarto y hoja por hoja busca lo que el NEC pide y al plano le falta: luz e interruptor, GFCI cerca del agua,
   tomas a cada tanto en las paredes y en la cubierta de cocina, gradas, puertas que dan afuera, tablero… Cada aviso tiene
   «Ir», «Arreglar» (pone lo que falta) y «Omitir» (se recuerda con el plano, en S.rv.om). Es una ayuda para que no se
   olviden cosas: no reemplaza la revisión de un profesional. */
var RV={list:[],om:0,i:-1,t:0,g:null};
var RV_LUZ={luz:1,apl:1,lin:1},RV_SW={sw:1,sw2:1,sw3:1},RV_TOMA={t120:1,gfci:1};
var RV_PARED=1.83,RV_CUB=.61;     // NEC 210.52: 6 pies en pared y 24 pulgadas en cubierta, en metros

/* ---------- qué es cada cuarto y cada mueble ---------- */
function rvTipos(nom,objs,ex){
  var t={},n=String(nom||"").toLowerCase(),has=function(re){return objs.some(function(o){return re.test(o.t+" "+(o.n||"").toLowerCase())})};
  if(ex||/patio|balc[oó]n|terraza|jard[ií]n|exterior|azotea/.test(n))t.ext=1;
  if(/ba[ñn]o|sanitario|\bwc\b|w\.c\./.test(n)||has(/^(inod|duch|tina) |inodoro|regadera/))t.bano=1;
  if(/cocina/.test(n)||has(/^(est|fre) |estufa|fregadero/))t.coc=1;
  if(/lavander|oficios|\bpila\b/.test(n)||has(/^(lav|sec|pila) /))t.lavn=1;
  if(/pasillo|corredor|vest[ií]bulo|\bhall\b|recibidor/.test(n))t.pas=1;
  if(/grada|escalera/.test(n)||has(/^gra /))t.gra=1;
  if(/cochera|garaje|garage|parqueo|estacionamiento/.test(n))t.coch=1;
  if(/closet|cl[oó]set|ropero|despensa|bodega|alacena/.test(n))t.clo=1;
  return t;
}
function rvObNom(o){return(o.t+" "+(o.n||"")).toLowerCase()}
/* mueble fijo contra la pared: ese pedazo no cuenta como pared libre */
function rvFijo(o){
  if(/^(arm|gra|ref|est|fre|gab|lav|sec|duch|tina|inod|pila)$/.test(o.t))return true;
  var n=rvObNom(o);
  return/gabinete|cajon|caj[oó]n|esquinero|bajo|fregadero|closet|cl[oó]set|ropero|alacena/.test(n)&&!/aereo|a[eé]reo|estanter|mesa|banca|panel|baul|ba[uú]l/.test(n);
}
function rvCubierta(o){
  if(o.t==="gab"||o.t==="fre")return true;
  var n=rvObNom(o);
  return/gabinete|cajon|caj[oó]n|esquinero|bajo|fregadero/.test(n)&&!/aereo|a[eé]reo|estanter|alacena|closet|cl[oó]set|baul|ba[uú]l/.test(n);
}
/* lo que corta la cubierta: estufa, refri y fregadero (detrás del fregadero no se exige toma, NEC 210.52 C excepción) */
function rvSinCubierta(o){return o.t==="est"||o.t==="ref"||o.t==="fre"||/estufa|refri|fregadero/.test(rvObNom(o))}
function rvAgua(o){return/^(fre|lava|duch|tina|pila|lav)$/.test(o.t)||/fregadero|lavamanos|regadera/.test(rvObNom(o))}
function rvDistOb(o,x,y){
  var a=(o.rot||0)*Math.PI/180,dx=x-o.x,dy=y-o.y,lx=dx*Math.cos(a)+dy*Math.sin(a),ly=-dx*Math.sin(a)+dy*Math.cos(a);
  return Math.hypot(Math.max(0,Math.abs(lx)-o.w/2),Math.max(0,Math.abs(ly)-o.h/2));
}

/* ---------- el borde de un cuarto como una sola línea (s = cuánto se ha caminado por la pared) ---------- */
function rvPer(poly){
  var L=0,e=[],i,n=poly.length;
  for(i=0;i<n;i++){
    var a=poly[i],b=poly[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;
    var ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,nx=-uy,ny=ux;
    if(!rmIn(poly,a[0]+ux*l/2+nx*2,a[1]+uy*l/2+ny*2)){nx=-nx;ny=-ny}
    e.push({a:a,l:l,s:L,ux:ux,uy:uy,nx:nx,ny:ny});L+=l;
  }
  return{e:e,L:L};
}
function rvProy(per,x,y){
  var best=null;
  per.e.forEach(function(q){
    var t=clamp((x-q.a[0])*q.ux+(y-q.a[1])*q.uy,0,q.l),d=Math.hypot(x-q.a[0]-q.ux*t,y-q.a[1]-q.uy*t);
    if(!best||d<best.d)best={s:q.s+t,d:d};
  });
  return best;
}
function rvPto(per,s){
  s=((s%per.L)+per.L)%per.L;
  var i,q=per.e[per.e.length-1];
  for(i=0;i<per.e.length;i++)if(s<=per.e[i].s+per.e[i].l+1e-6){q=per.e[i];break}
  var t=s-q.s;
  return{x:q.a[0]+q.ux*t,y:q.a[1]+q.uy*t,nx:q.nx,ny:q.ny};
}
/* lo que queda de [0,L] al quitar los cortes [a,b] (b puede pasar de L: da la vuelta). Sin cortes, es la vuelta entera */
function rvLibres(L,cortes){
  var c=[];
  cortes.forEach(function(q){
    var d=q[1]-q[0];if(d>=L){c.push([0,L]);return}
    var a=((q[0]%L)+L)%L;if(a+d>L){c.push([a,L]);c.push([0,a+d-L])}else c.push([a,a+d]);
  });
  c.sort(function(p,q){return p[0]-q[0]});
  var u=[];c.forEach(function(q){var l=u[u.length-1];if(l&&q[0]<=l[1]+.5)l[1]=Math.max(l[1],q[1]);else u.push(q.slice())});
  if(!u.length)return[{a:0,b:L,circ:true}];
  var f=[],x=0;
  u.forEach(function(q){if(q[0]>x+.5)f.push({a:x,b:q[0]});x=Math.max(x,q[1])});
  if(L>x+.5)f.push({a:x,b:L});
  if(f.length>1&&f[0].a<=.5&&f[f.length-1].b>=L-.5){var z=f.pop();f[0]={a:z.a,b:L+f[0].b}}
  return f;
}
/* los pedazos de un tramo que quedan a más de R de las posiciones ps (se perdonan 5 cm) */
function rvFaltan(t,ps,R,L){
  var iv=[],tol=.05*S.ppm;
  ps.forEach(function(p){[-L,0,L].forEach(function(d){iv.push([p+d-R,p+d+R])})});
  iv.sort(function(a,b){return a[0]-b[0]});
  var x=t.a,out=[];
  iv.forEach(function(q){if(q[1]<x||q[0]>t.b)return;if(q[0]>x+tol)out.push([x,Math.min(q[0],t.b)]);x=Math.max(x,q[1])});
  if(x<t.b-tol)out.push([x,t.b]);
  return out;
}
/* dónde poner las que faltan en un tramo */
function rvReparte(t,ps,R,L){
  var add=[],k,g,u,p,m=Math.min(.2*S.ppm,(t.b-t.a)/2);
  for(k=0;k<30;k++){
    g=rvFaltan(t,ps.concat(add),R,L);if(!g.length)break;
    u=g[0][0];p=u+R*.95;
    if(!t.circ)p=Math.max(Math.min(p,t.b-m),t.a+m);
    add.push(p);
  }
  return add;
}
/* pone las que faltan en esos tramos, contando dónde quedó de verdad cada una (puede correrse para no montarse en otra) */
function rvCubrir(per,tramos,ps,R,tipo,ah){
  var hay=ps.slice();
  tramos.forEach(function(q){
    var k,add,p,o,s;
    for(k=0;k<20;k++){
      add=rvReparte(q,hay,R,per.L);if(!add.length)break;
      p=rvPto(per,add[0]);o=rvPon(per,add[0],typeof tipo==="function"?tipo(p.x,p.y):tipo,ah);
      s=rvProy(per,o.x,o.y).s;if(hay.indexOf(s)>=0)break;hay.push(s);
    }
  });
}
/* dónde se apoya un mueble en el borde: los pedazos [a,b] */
function rvApoyo(o,per){
  var tol=.12*S.ppm+cotaHalf(),cs=obCorners(o,0),out=[];
  per.e.forEach(function(q){
    var ts=[];
    cs.forEach(function(p){
      var t=(p[0]-q.a[0])*q.ux+(p[1]-q.a[1])*q.uy,d=Math.abs((p[0]-q.a[0])*q.nx+(p[1]-q.a[1])*q.ny);
      if(d<=tol&&t>=-tol&&t<=q.l+tol)ts.push(clamp(t,0,q.l));
    });
    if(ts.length>=2){var a=Math.min.apply(null,ts),b=Math.max.apply(null,ts);if(b-a>.1*S.ppm)out.push([q.s+a,q.s+b])}
  });
  return out;
}

/* ---------- los cuartos de la hoja que está en S ---------- */
function rvCuartos(){
  var faces=rmFaces(),infos=rmInfos(),half=cotaHalf(),ppm=S.ppm,cs=[];
  faces.forEach(function(f){
    var r=null,i,poly,area,lp;
    for(i=0;i<infos.length;i++)if(infos[i].ok&&infos[i].f===f&&!infos[i].dup){r=infos[i].r;break}
    poly=rmInset(rmCorners(f.pts),half);area=rmPolyArea(poly)/(ppm*ppm);
    if(poly.length<3||!(area>=.95))return;
    lp=rmLabelPt(poly);
    cs.push({r:r,poly:poly,area:area,x:lp[0],y:lp[1],syms:[],objs:[]});
  });
  S.objs&&S.objs.forEach(function(o){var c=rvCuartoDe(cs,o.x,o.y,0);if(c)c.objs.push(o)});
  S.syms.forEach(function(s){
    if(s.on===0)return;
    var c=rvCuartoDe(cs,s.x,s.y,symTecho(s.t)?0:.2*ppm);
    if(c)c.syms.push(s);
  });
  cs.forEach(function(c){
    c.nm=(c.r&&String(c.r.n||"").trim())||"Cuarto sin nombre";
    c.t=rvTipos(c.nm,c.objs,!!(c.r&&c.r.ex));
    c.key=c.r?c.r.id:"f"+Math.round(c.x/ppm)+"_"+Math.round(c.y/ppm);
    c.per=rvPer(c.poly);
  });
  return cs;
}
/* el cuarto donde cae un punto (el más chico que lo contiene) o, si está sobre la pared, el que quede a menos de «cerca» */
function rvCuartoDe(cs,x,y,cerca){
  var best=null;
  cs.forEach(function(c){if(rmIn(c.poly,x,y)&&(!best||c.area<best.area))best=c});
  if(best||!cerca)return best;
  var bd=cerca;
  cs.forEach(function(c){var p=rvProy(c.per||rvPer(c.poly),x,y);if(p&&p.d<bd){bd=p.d;best=c}});
  return best;
}
function rvPuertas(c){
  var out=[],half=cotaHalf(),per=c.per;
  S.wins.forEach(function(v){
    if(!winIsDoor(v))return;
    var sp=winSpan(v);if(!sp)return;
    var mx=(sp.x1+sp.x2)/2,my=(sp.y1+sp.y2)/2,p=rvProy(per,mx,my);
    if(!p||p.d>half+.15*S.ppm)return;
    var a=rvProy(per,sp.x1,sp.y1).s,b=rvProy(per,sp.x2,sp.y2).s,s0=Math.min(a,b),s1=Math.max(a,b);
    if(s1-s0>per.L/2){var z=s0;s0=s1;s1=z+per.L}
    out.push({v:v,sp:sp,corte:[s0,s1],mx:mx,my:my});
  });
  return out;
}

/* ---------- poner lo que falta ---------- */
/* una pieza en la pared, en s del borde del cuarto, un poco hacia adentro y sin montarse en otra */
function rvPon(per,s,t,ah){
  var ppm=S.ppm,off=[0,.25,-.25,.5,-.5],i,p,x,y;
  for(i=0;i<off.length;i++){
    p=rvPto(per,s+off[i]*ppm);x=p.x+p.nx*.08*ppm;y=p.y+p.ny*.08*ppm;
    if(!S.syms.some(function(q){return!symTecho(q.t)&&Math.hypot(q.x-x,q.y-y)<.22*ppm}))break;
  }
  var o=addSym(t,x,y);if(ah)o.ah=ah;
  return o;
}
/* junto a una puerta, del lado de la chapa y adentro del cuarto */
function rvJuntoPuerta(c,pu,t){
  var ppm=S.ppm,sp=pu.sp,g=sp.g,half=cotaHalf(),latch=pu.v.hg===1?0:1,ends=[latch,1-latch],i,k,d,px,py,x,y;
  for(i=0;i<2;i++){
    d=ends[i]?sp.off+sp.len+.18*ppm:sp.off-.18*ppm;
    if(d<.08*ppm||d>sp.L-.08*ppm)continue;
    px=g.A.x+g.ux*d;py=g.A.y+g.uy*d;
    for(k=-1;k<=1;k+=2){
      x=px+g.nx*k*(half+.08*ppm);y=py+g.ny*k*(half+.08*ppm);
      if(c?rmIn(c.poly,x,y):true)if(!S.syms.some(function(q){return!symTecho(q.t)&&Math.hypot(q.x-x,q.y-y)<.2*ppm}))return addSym(t,x,y);
    }
  }
  return c?rvPon(c.per,pu.corte[1]+.2*ppm,t):null;
}
function rvInterruptor(c,t){
  var pu=rvPuertas(c)[0],o=pu?rvJuntoPuerta(c,pu,t||"sw"):null;
  if(!o){var q=c.per.e.slice().sort(function(a,b){return b.l-a.l})[0];o=rvPon(c.per,q.s+q.l/2,t||"sw")}
  return o;
}
/* antes de poner un interruptor: con cuál prende cada luz hoy, para que el nuevo no se quede con las de otros */
function rvAntes(){try{return recResult().swOf||{}}catch(_){return{}}}
function rvNoRobar(antes,nuevo){
  if(!nuevo)return;
  var por={},manual={};allSyms().forEach(function(s){por[s.id]=s});
  if(S.links)Object.keys(S.links).forEach(function(k){if(k!=="-")S.links[k].forEach(function(l){manual[l]=1})});
  Object.keys(antes).forEach(function(l){
    var q=por[antes[l]&&antes[l][0]],z=por[l];
    if(manual[l]||!q||!z||q===nuevo||Math.hypot(z.x-nuevo.x,z.y-nuevo.y)>=Math.hypot(z.x-q.x,z.y-q.y))return;
    antes[l].forEach(function(id){rvEnlaza(por[id],[z])});
  });
}
function rvEnlaza(sw,luces){
  if(!sw||!luces.length)return;
  if(!S.links)S.links={};
  var l=S.links[sw.id]||[];
  luces.forEach(function(q){if(l.indexOf(q.id)<0)l.push(q.id)});
  S.links[sw.id]=l;
  if(S.links["-"]){S.links["-"]=S.links["-"].filter(function(x){return!luces.some(function(q){return q.id===x})});if(!S.links["-"].length)delete S.links["-"]}
}

/* ¿hay pared hacia los cuatro lados? entonces es adentro de la casa, aunque el cuarto no esté cerrado del todo */
function rvEncerrado(x,y){
  var l=0,r=0,u=0,d=0;
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;var A=g.A,B=g.B,q;
    if((A.y-y)*(B.y-y)<=0&&A.y!==B.y){q=A.x+(B.x-A.x)*(y-A.y)/(B.y-A.y);if(q<x)l=1;else r=1}
    if((A.x-x)*(B.x-x)<=0&&A.x!==B.x){q=A.y+(B.y-A.y)*(x-A.x)/(B.x-A.x);if(q<y)u=1;else d=1}
  });
  return!!(l&&r&&u&&d);
}

/* ---------- sótano: lo que piden las normas (IRC R310, R314, R303 y NEC 210.8) ---------- */
var RV_SOT=/s[oó]tano|subsuelo|basement/i;
/* ¿la pared de la abertura da afuera? (de un lado no hay cuarto techado) */
function rvDaAfuera(v){
  var sp=winSpan(v);if(!sp)return false;
  var mx=(sp.x1+sp.x2)/2,my=(sp.y1+sp.y2)/2,d=cotaHalf()+.25*S.ppm;
  return!rvEncerrado(mx+sp.nx*d,my+sp.ny*d)||!rvEncerrado(mx-sp.nx*d,my-sp.ny*d);
}
/* salida de emergencia: puerta hacia afuera, o ventana de 51 × 61 cm y 0.53 m² como mínimo, con el antepecho a 1.12 m o menos */
function rvEscape(v){
  var k=winKind(v),w=v.len/S.ppm,al=winAl(v);
  if(!rvDaAfuera(v))return false;
  if(k==="d"||k==="c")return true;
  if(k==="h"||k==="b"||k==="f"||k==="m"||k==="g")return false;      // fija o con malla no sirve para salir
  return winAn(v)<=1.12+.001&&w>=.51-.001&&al>=.61-.001&&w*al>=.53-.001;
}
function rvSotano(add,cs,todos,refs){
  var dentro=cs.filter(function(c){return!c.t.ext}),area=0,ppm=S.ppm;
  if(!dentro.length)return;
  dentro.forEach(function(c){area+=c.area});
  var c0=dentro.slice().sort(function(a,b){return b.area-a.area})[0];
  var ventanas=S.wins.filter(function(v){return winKind(v)==="v"||winKind(v)==="l"||winKind(v)==="m"});
  if(area>18.5&&!S.wins.some(rvEscape))add({c:"escape",id:"sot",sev:1,x:c0.x,y:c0.y,t:"El sótano no tiene salida de emergencia",
    w:"Todo sótano lleva una ventana o puerta hacia afuera para salir en un incendio: la ventana, de 51 × 61 cm y 0.53 m² como mínimo, con el antepecho a 1.12 m o menos y, si queda bajo tierra, con un pozo afuera (IRC R310)."});
  if(!todos.some(function(s){return s.t==="humo"}))add({c:"humo",id:"sot",sev:1,x:c0.x,y:c0.y,t:"El sótano no tiene detector de humo",
    w:"Va uno en cada piso, también en el sótano, y en cada dormitorio (IRC R314).",fix:function(){addSym("humo",snapTo(c0.x,5),snapTo(c0.y-.6*ppm,5))}});
  var abre=0;ventanas.forEach(function(v){if(rvDaAfuera(v))abre+=v.len/ppm*winAl(v)});
  if(abre<area*.04&&!todos.some(function(s){return s.t==="ext"}))add({c:"ventila",id:"sot",sev:2,x:c0.x,y:c0.y,t:"El sótano necesita ventilación",
    w:"Ventanas que abran por el 4 % del piso (aquí "+Math.ceil(area*.04*100)/100+" m²) o un extractor que saque el aire afuera (IRC R303).",
    fix:function(){var p=rvProy(c0.per,c0.x,c0.y-1e4);rvPon(c0.per,p.s,"ext")}});
  todos.forEach(function(s){
    if(s.t!=="t120"||!rvCuartoDe(dentro,s.x,s.y,.2*ppm))return;
    add({c:"gfci",id:s.id,sev:1,x:s.x,y:s.y,t:(refs[s.id]||"Toma")+": toma normal en el sótano",w:"En el sótano todas las tomas van con GFCI (NEC 210.8 A 5).",fix:function(){s.t="gfci"}});
  });
}

/* ---------- las reglas de una hoja ---------- */
function rvHoja(add,G,refs){
  var cs=rvCuartos(),ppm=S.ppm,R=RV_PARED*ppm,RC=RV_CUB*ppm,half=cotaHalf();
  var todos=S.syms.filter(function(s){return s.on!==0}),enCuarto={};
  cs.forEach(function(c){c.syms.forEach(function(s){enCuarto[s.id]=c})});
  var manual={};
  if(S.links)Object.keys(S.links).forEach(function(k){if(k!=="-")S.links[k].forEach(function(l){manual[l]=1})});
  function afuera(c,x,y){return c?!!c.t.ext:!rvEncerrado(x,y)}

  cs.forEach(function(c){
    var t=c.t,nm="«"+c.nm+"»",luces=c.syms.filter(function(s){return RV_LUZ[s.t]}),sws=c.syms.filter(function(s){return RV_SW[s.t]}),
        tomas=c.syms.filter(function(s){return RV_TOMA[s.t]}),puertas=rvPuertas(c),agua=c.objs.filter(rvAgua),per=c.per;

    /* techo propio muy empinado: casi siempre es un alto mal puesto */
    if(c.r&&rmRoofOn(c.r)){
      var rk=rmRoofK(c.r,rmBB(c.poly),ppm),pend=Math.sqrt(Math.max(0,rk*rk-1));
      if(pend>.8)add({c:"techo",id:c.key,sev:1,x:c.x,y:c.y,t:nm+": su techo cae "+Math.round(pend*100)+" % (de "+lenTextM(rmHt(c.r))+" a "+lenTextM(rmHb(c.r))+")",
        w:"Lo normal en lámina es de 10 a 40 %. Si no lo quieres así, quítale su techo propio o baja el alto.",
        fixes:[{l:"Correrlo con el techo de la casa",f:function(){delete c.r.tk;delete c.r.hb;delete c.r.td}}]});
    }

    /* luz e interruptor (210.70) */
    if(!t.ext&&!luces.length&&c.area>=(t.clo?2.5:(t.bano?.8:1.2))){
      add({c:"luz",id:c.key,sev:t.clo?2:1,x:c.x,y:c.y,t:nm+" no tiene luz",w:"Cada cuarto, baño, pasillo y gradas lleva al menos una luz con interruptor (NEC 210.70).",
        fix:function(){var antes=rvAntes(),l=addSym("luz",snapTo(c.x,5),snapTo(c.y,5)),sw=sws[0]||rvInterruptor(c);rvEnlaza(sw,[l]);if(!sws.length)rvNoRobar(antes,sw)}});
    }else if(!t.ext&&luces.length&&!sws.length&&!luces.some(function(l){return manual[l.id]})&&
        !todos.some(function(s){return RV_SW[s.t]&&puertas.some(function(p){return distSeg(s.x,s.y,p.sp.x1,p.sp.y1,p.sp.x2,p.sp.y2).d<.6*ppm})})){
      add({c:"sw",id:c.key,sev:1,x:c.x,y:c.y,t:nm+" no tiene interruptor a la entrada",w:"El interruptor va en el cuarto, junto a la puerta por donde se entra (NEC 210.70).",
        fix:function(){var antes=rvAntes(),sw=rvInterruptor(c);rvEnlaza(sw,luces);rvNoRobar(antes,sw)}});
    }

    /* cubierta de cocina: en la pared de los gabinetes, menos la estufa y la refri */
    var cub=[],fijos=[];
    c.objs.forEach(function(o){if(rvCubierta(o)&&t.coc)cub=cub.concat(rvApoyo(o,per));if(rvFijo(o))fijos=fijos.concat(rvApoyo(o,per))});
    var huecos=[];c.objs.forEach(function(o){if(rvSinCubierta(o))huecos=huecos.concat(rvApoyo(o,per))});
    var tramosCub=cub.length?rvLibres(per.L,rvLibres(per.L,cub).map(function(q){return[q.a,q.b]}).concat(huecos)).filter(function(q){return q.b-q.a>=.3*ppm}):[];
    function necesitaGfci(x,y){
      if(t.bano||t.lavn||t.coch||t.ext)return true;
      if(agua.some(function(o){return rvDistOb(o,x,y)<=RV_PARED*ppm}))return true;
      var p=rvProy(per,x,y);
      return p.d<.35*ppm&&tramosCub.some(function(q){return(p.s>=q.a-.15*ppm&&p.s<=q.b+.15*ppm)||(p.s+per.L>=q.a-.15*ppm&&p.s+per.L<=q.b+.15*ppm)});
    }

    /* GFCI (210.8) */
    tomas.forEach(function(s){
      if(s.t!=="t120"||!necesitaGfci(s.x,s.y))return;
      var donde=t.bano?"en el baño":t.lavn?"en la lavandería":t.ext?"a la intemperie":t.coch?"en la cochera":"cerca del agua o en la cubierta";
      add({c:"gfci",id:s.id,sev:1,x:s.x,y:s.y,t:(refs[s.id]||"Toma")+" de "+nm+": toma normal "+donde,w:"Debe ser GFCI, o estar protegida por un GFCI antes en su circuito (NEC 210.8).",
        fix:function(){s.t="gfci"}});
    });
    c.syms.forEach(function(s){
      if(s.t!=="t240"||!(t.bano||t.lavn||t.ext))return;
      add({c:"g240",id:s.id,sev:2,x:s.x,y:s.y,t:(refs[s.id]||"Toma 240")+" de "+nm+": que su pastilla sea GFCI",w:"En lavandería, baño y afuera las tomas de 240 V también piden GFCI (NEC 210.8). Ponlo en el tablero."});
    });

    /* posiciones de las tomas sobre el borde */
    var ps=tomas.map(function(s){return rvProy(per,s.x,s.y)}).filter(function(p){return p.d<=.35*ppm}).map(function(p){return p.s});

    /* pared: ningún punto a más de 1.8 m de una toma (210.52 A), en cuartos, sala, comedor y cocina */
    if(!(t.ext||t.bano||t.pas||t.gra||t.clo||t.coch||t.lavn)){
      var cortes=fijos.concat(puertas.map(function(p){return p.corte}));
      var libres=rvLibres(per.L,cortes).filter(function(q){return q.b-q.a>=.6*ppm}),faltan=[];
      libres.forEach(function(q){faltan=faltan.concat(rvFaltan(q,ps,R,per.L))});
      if(faltan.length){
        var largo=faltan.reduce(function(a,q){return a+q[1]-q[0]},0),peor=faltan.slice().sort(function(a,b){return(b[1]-b[0])-(a[1]-a[0])})[0],p0=rvPto(per,(peor[0]+peor[1])/2);
        add({c:"pared",id:c.key,sev:1,x:p0.x,y:p0.y,t:nm+": "+fmtM(largo)+" de pared sin toma cerca",w:"Ningún punto de la pared debe quedar a más de "+fmtM(R)+" de un tomacorriente (NEC 210.52 A).",
          fix:function(){rvCubrir(per,libres,ps,R,function(x,y){return necesitaGfci(x,y)?"gfci":"t120"})}});
      }
    }
    /* cubierta: ningún punto a más de 60 cm (210.52 C) */
    if(tramosCub.length){
      var fc=[];tramosCub.forEach(function(q){fc=fc.concat(rvFaltan(q,ps,RC,per.L))});
      if(fc.length){
        var lc=fc.reduce(function(a,q){return a+q[1]-q[0]},0),pc=rvPto(per,(fc[0][0]+fc[0][1])/2);
        add({c:"cub",id:c.key,sev:1,x:pc.x,y:pc.y,t:nm+": "+fmtM(lc)+" de cubierta sin toma cerca",w:"Ningún punto de la cubierta debe quedar a más de "+fmtM(RC)+" de un tomacorriente GFCI (NEC 210.52 C).",
          fix:function(){rvCubrir(per,tramosCub,ps,RC,"gfci",1.1)}});
      }
    }
    /* junto al lavamanos (210.52 D) */
    if(t.bano)c.objs.forEach(function(o){
      if(!(o.t==="lava"||/lavamanos/.test(rvObNom(o))))return;
      if(tomas.some(function(s){return rvDistOb(o,s.x,s.y)<=.92*ppm}))return;
      add({c:"lava",id:o.id,sev:1,x:o.x,y:o.y,t:nm+": falta una toma junto al lavamanos",w:"Una toma GFCI a menos de 90 cm del lavamanos (NEC 210.52 D).",
        fix:function(){var p=rvProy(per,o.x,o.y);rvPon(per,p.s+Math.max(o.w,o.h)/2+.2*ppm,"gfci",1.1)}});
    });
    /* al menos una: lavandería, pasillo de 3 m o más y cochera (210.52 F, H y G) */
    var xs=c.poly.map(function(q){return q[0]}),ys=c.poly.map(function(q){return q[1]}),lado=Math.max(Math.max.apply(null,xs)-Math.min.apply(null,xs),Math.max.apply(null,ys)-Math.min.apply(null,ys));
    if(!tomas.length&&!t.ext&&(t.lavn||t.coch||(t.pas&&lado>=3*ppm))){
      var q1=c.per.e.slice().sort(function(a,b){return b.l-a.l})[0];
      add({c:"una",id:c.key,sev:1,x:c.x,y:c.y,t:nm+": no tiene ningún tomacorriente",w:"La lavandería, la cochera y los pasillos de 3 m o más llevan al menos uno (NEC 210.52).",
        fix:function(){rvPon(per,q1.s+q1.l/2,t.pas?"t120":"gfci")}});
    }
  });

  /* tomas fuera de todo cuarto: a la intemperie */
  if(cs.length)todos.forEach(function(s){
    if(!RV_TOMA[s.t]||enCuarto[s.id]||rvEncerrado(s.x,s.y))return;
    G.extToma=true;
    if(s.t==="t120")add({c:"gfci",id:s.id,sev:1,x:s.x,y:s.y,t:(refs[s.id]||"Toma")+": toma normal afuera",w:"Las tomas de afuera deben ser GFCI y a prueba de agua (NEC 210.8 y 406.9).",fix:function(){s.t="gfci"}});
  });
  cs.forEach(function(c){if(c.t.ext&&c.syms.some(function(s){return RV_TOMA[s.t]}))G.extToma=true});

  /* gradas: interruptor de 3 vías abajo y arriba (210.70 A 2 c) */
  (S.objs||[]).forEach(function(o){
    if(o.t!=="gra"||obSteps(o)<6)return;
    var M=obMap(o),puntas=[M(-o.w/2,0),M(o.w/2,0)];
    var faltan=puntas.filter(function(p){return!todos.some(function(s){return RV_SW[s.t]&&Math.hypot(s.x-p[0],s.y-p[1])<2*ppm})});
    if(!faltan.length)return;
    add({c:"gra",id:o.id,sev:1,x:faltan[0][0],y:faltan[0][1],t:"Gradas: falta interruptor "+(faltan.length>1?"arriba y abajo":"en una de las puntas"),
      w:"Las gradas de 6 escalones o más se prenden desde abajo y desde arriba (NEC 210.70).",
      fix:function(){
        var antes=rvAntes(),luces=S.syms.filter(function(s){return RV_LUZ[s.t]&&Math.hypot(s.x-o.x,s.y-o.y)<2.5*ppm});
        if(!luces.length)luces=[addSym("luz",snapTo(o.x,5),snapTo(o.y,5))];
        puntas.forEach(function(p){
          if(faltan.indexOf(p)>=0){
            var c=rvCuartoDe(cs,p[0],p[1],.6*ppm),sw;
            if(c)sw=rvPon(c.per,rvProy(c.per,p[0],p[1]).s,"sw3");else sw=addSym("sw3",p[0],p[1]);
            rvEnlaza(sw,luces);rvNoRobar(antes,sw);
          }else{
            var q=S.syms.filter(function(s){return RV_SW[s.t]&&Math.hypot(s.x-p[0],s.y-p[1])<2*ppm})[0];
            if(q){if(q.t==="sw")q.t="sw3";rvEnlaza(q,luces)}
          }
        });
      }});
  });

  /* puertas y huecos con arco: que los lados no queden tan bajos que se tope la cabeza */
  S.wins.forEach(function(v){
    if(!winIsDoor(v)||!winArco(v))return;var z=winArranque(v),sp=winSpan(v);if(!sp||z>=1.8-.005)return;
    add({c:"pared",id:v.id,sev:1,x:(sp.x1+sp.x2)/2,y:(sp.y1+sp.y2)/2,t:winKindName(v)+" con arco: los lados arrancan a "+lenTextM(z),w:"Por debajo de 1.80 m se topa la cabeza en los lados. Sube el alto o usa un arco rebajado.",fix:function(){
      var H=(S.par&&S.par.ht>0)?S.par.ht:2.6;winSetAl(v,Math.min(H-.05,1.9+winFlecha(v)));
      if(winArranque(v)<1.8){v.ar="reb";delete v.fl;winSetAl(v,Math.min(H-.05,Math.max(winAl(v),2.2)))}
    }});
  });

  /* puertas que dan afuera: luz del lado de afuera (210.70 A 2 b) */
  S.wins.forEach(function(v){
    var k=winKind(v);if(k!=="d"&&k!=="c")return;
    var sp=winSpan(v);if(!sp||!cs.length)return;
    var mx=(sp.x1+sp.x2)/2,my=(sp.y1+sp.y2)/2,d=half+.3*ppm,
        a=rvCuartoDe(cs,mx+sp.nx*d,my+sp.ny*d,0),b=rvCuartoDe(cs,mx-sp.nx*d,my-sp.ny*d,0),
        fa=afuera(a,mx+sp.nx*d,my+sp.ny*d),fb=afuera(b,mx-sp.nx*d,my-sp.ny*d);
    if(fa===fb||!(fa?b:a))return;
    var dentro=fa?b:a,sg=fa?1:-1;
    if(!G.puerta)G.puerta={hj:curHojaId(S),x:mx+sp.nx*sg*(half+.12*ppm),y:my+sp.ny*sg*(half+.12*ppm),v:v.id,sg:sg};
    if(todos.some(function(s){return(RV_LUZ[s.t]||s.t==="ref")&&afuera(enCuarto[s.id],s.x,s.y)&&Math.hypot(s.x-mx,s.y-my)<2*ppm}))return;
    add({c:"entrada",id:v.id,sev:1,x:mx,y:my,t:"Puerta de «"+dentro.nm+"» hacia afuera: sin luz afuera",w:"Cada entrada lleva una luz afuera con interruptor adentro (NEC 210.70 A).",
      fix:function(){
        var antes=rvAntes(),lx=mx+sp.nx*sg*(half+.12*ppm)+sp.ux*(sp.len/2+.2*ppm),ly=my+sp.ny*sg*(half+.12*ppm)+sp.uy*(sp.len/2+.2*ppm),l=addSym("apl",lx,ly);
        var sw=S.syms.filter(function(s){return RV_SW[s.t]&&Math.hypot(s.x-mx,s.y-my)<1.2*ppm&&rmIn(dentro.poly,s.x,s.y)})[0],nuevo=!sw;
        if(nuevo)sw=rvJuntoPuerta(dentro,{v:v,sp:sp,corte:[0,0]},"sw");
        rvEnlaza(sw,[l]);if(nuevo)rvNoRobar(antes,sw);
      }});
  });

  cs.forEach(function(c){try{rvTecho(add,c,refs)}catch(e){if(window.console)console.warn("revisar: techo",e)}});

  /* tablero: que exista, y nunca en baños ni closets (240.24) */
  todos.forEach(function(s){
    if(s.t!=="tab")return;
    G.tab++;
    var c=enCuarto[s.id];
    if(c&&(c.t.bano||c.t.clo&&!/bodega/i.test(c.nm)))add({c:"tab",id:s.id,sev:1,x:s.x,y:s.y,t:"El tablero está en «"+c.nm+"»",w:"No puede ir en baños ni en closets de ropa (NEC 240.24 D y E)."});
  });
  /* interruptores que no prenden nada */
  todos.forEach(function(s){
    if(G.vacio[refs[s.id]]&&!(S.links&&S.links[s.id]))add({c:"vacio",id:s.id,sev:2,x:s.x,y:s.y,t:refs[s.id]+" no prende ninguna luz",w:"Revisa a qué luces va: toca el interruptor y «Luces que prende»."});
  });
}

/* paredes casi derechas o casi en la misma línea, pero no del todo */
function rvChuecas(add){
  if(!S.walls.length)return;
  var P=endPlan(.01*S.ppm),cola=endColgajos(),k=Object.keys(P.mv)[0]||(cola[0]&&cola[0].a),cu=P.n+cola.length;if(!k)return;
  var n=S.nodes[k];
  add({c:"chueca",id:"p",sev:2,x:n.x,y:n.y,t:cu+(cu===1?" pared chueca, desalineada o de sobra":" paredes chuecas, desalineadas o de sobra"),w:"Casi derechas pero no del todo: los cuartos no calzan y las medidas salen a distinta altura. «Arreglar» las deja derechas y en línea, con lo que tienen pegado.",fix:function(){endAplica()}});
}

/* ---------- medidas contra el techo ----------
   Cada mueble se compara con el techo real de su cuarto (también inclinado). Si algo no cabe, o la cama alta no deja sentarse,
   se avisa y se puede subir el techo o bajar el mueble ahí mismo. */
var RV_SENT=.9;                 // para sentarse en la cama hacen falta unos 90 cm sobre el colchón
/* cama alta o litera: a qué altura queda el colchón y cuánto hay libre debajo (m, desde el piso); null si no es */
function rvCama(o){
  var ud=UD[o.t],az=alzObAz(o),al=alzObH(o),zm=null,ab=null;
  if(ud&&ud.despiece&&ud.despiece.bajo){
    try{var e=dzRunOf(o,ud,S.ppm).env;if(e.zm>0){zm=e.zm/1000;if(e.ab>0)ab=e.ab/1000}}catch(_){}
    if(zm!=null)return{zm:az+zm,ab:ab==null?null:az+ab,loft:true,fijo:!!(o.pv&&o.pv.ab)};
  }
  if(o.t==="litera")return{zm:az+al-.3,ab:null};
  return null;
}
function rvSubeTecho(rid,d){
  var r=byId(S.rooms||[],rid);if(!r||!(d>0))return;
  var hb=rmRoofOn(r)?rmHb(r):0;
  r.ht=Math.min(12,Math.round((rmHt(r)+d)*1000)/1000);
  if(hb)r.hb=Math.min(12,Math.round((hb+d)*1000)/1000);
}
function rvTecho(add,c,refs){
  if(c.t.ext||(c.r&&c.r.ex))return;            // afuera no hay techo
  var objs=c.objs.filter(function(o){return o.t!=="vano"&&o.t!=="gra"&&!/^h-/.test(o.t)}),camas=[];      // las tuberías (bajantes, subidas) atraviesan el techo
  /* medidas redondas: en planos en pies, a la pulgada; si no, el techo a 5 cm y los muebles al cm */
  var pies=unSmall()==="in";
  function cinco(v){return pies?Math.ceil(v/.0254-1e-6)*.0254:Math.ceil(v*20-1e-6)/20}
  function cm(v){return pies?Math.floor(v/.0254+1e-6)*.0254:Math.floor(v*100+1e-6)/100}
  function btTecho(t,meta){                     // «Subir el techo a…»: solo si el mueble está en un cuarto
    var h=cinco(meta);
    return t.r&&h>t.h+.004&&h<=12?{l:(t.incl?"Subir el techo (queda en ":"Subir el techo a ")+lenTextM(h)+(t.incl?" ahí)":""),f:function(){rvSubeTecho(t.r.id,h-t.h)}}:null;
  }
  function btAlto(o,al,que){return{l:"Bajar "+(que||"el mueble")+" a "+lenTextM(al),f:function(){var q=byId(S.objs||[],o.id);if(q)alzSetObH(q,al)}}}
  function deTecho(t){return"el techo "+(t.incl?"inclinado, en ese punto, ":"")+"está a "+lenTextM(t.h)+(t.propio?"":" (es el de toda la casa: este cuarto no tiene el suyo definido)")}
  function aviso(o,cat,sev,t,w,fixes){
    add({c:cat,id:o.id,sev:sev,x:o.x,y:o.y,t:t,w:w,fixes:fixes.filter(Boolean),ver:{kind:"obj",id:o.id}});
  }
  objs.forEach(function(o){
    var k=rvCama(o),t=obTecho(o),az=alzObAz(o),al=alzObH(o),sobre,alN,bajar=null;
    if(k){
      var que=k.loft?"la cama alta":"la litera";
      camas.push({o:o,k:k,poly:obCorners(o,0),que:que});
      sobre=t.h-k.zm;
      if(sobre<RV_SENT-.005){
        alN=cm(al-(RV_SENT-sobre)-.004);
        if(!k.fijo&&alN>=(k.loft?1.6:1.45)&&alN<al-.004){
          bajar=btAlto(o,alN,k.loft?"la cama":"la litera");
        }
        aviso(o,"sentar",sobre<.6?1:2,"«"+c.nm+"»: en "+que+" no alcanza para sentarse",
          "Quedan "+lenTextM(Math.max(0,sobre))+" sobre el colchón y hacen falta unos "+(pies?"3'":lenTextM(RV_SENT))+": "+deTecho(t)+"."+
          (bajar&&k.ab!=null?" Si bajas la cama, abajo quedan "+lenTextM(k.ab-(al-alN))+" libres.":""),[btTecho(t,k.zm+RV_SENT),bajar]);
      }
      return;
    }
    if(o.t==="ventecho"||az+al<=t.h+.005)return;
    if(az>.5){                                   // colgado: se baja entero
      var azN=cm(t.h-al);
      if(azN>=0)bajar={l:"Bajarlo a "+lenTextM(azN)+" del piso",f:function(){var q=byId(S.objs||[],o.id);if(q)alzSetObAz(q,azN)}};
    }else if(cm(t.h-az)>=.3)bajar=btAlto(o,cm(t.h-az));
    aviso(o,"alto",1,"«"+obName(o)+"» no cabe bajo el techo de «"+c.nm+"»",
      "Llega a "+lenTextM(az+al)+" y "+deTecho(t)+".",[btTecho(t,az+al),bajar]);
  });
  camas.forEach(function(q){
    var bed=q.o,k=q.k;
    function encima(p){return[[p.x,p.y]].concat(obCorners(p,-2)).some(function(a){return rmIn(q.poly,a[0],a[1])})}
    objs.forEach(function(p){
      if(p===bed)return;
      var az=alzObAz(p),al=alzObH(p),hueco;
      if(p.t==="ventecho"){
        if(encima(p))aviso(p,"vent",1,"Ventilador de techo sobre "+q.que,"Con las aspas a esa altura golpea a quien se siente en la cama. Córrelo fuera de la cama o quítalo.",[]);
        return;
      }
      if(k.ab==null||az>=k.ab-.02||az+al<=k.ab+.005||!rmIn(q.poly,p.x,p.y))return;
      hueco=cm(k.ab-az-.005);
      aviso(p,"debajo",2,"«"+obName(p)+"» no cabe debajo de la cama alta","Mide "+lenTextM(al)+" y abajo de la cama hay "+lenTextM(k.ab)+" libres.",[hueco>=.4?btAlto(p,hueco):null]);
    });
    c.syms.forEach(function(s){
      if((s.t!=="luz"&&s.t!=="lin")||!rmIn(q.poly,s.x,s.y))return;
      add({c:"luzcama",id:s.id,sev:2,x:s.x,y:s.y,t:(refs[s.id]||"Una luz")+" queda sobre "+q.que,w:"Una luz de techo encima de la cama encandila y se puede golpear: córrela o pon una de pared."});
    });
  });
}

/* ---------- todas las hojas ---------- */
function rvCorrer(){
  var keep=S,list=[],om=(S.rv&&S.rv.om)||{},vs=hojaViews(S),refs=computeRefs(),G={tab:0,extToma:false,puerta:null,vacio:{}};
  try{var R=recResult();(R&&R.swVacio||[]).forEach(function(q){G.vacio[q]=1})}catch(_){}
  try{
    vs.forEach(function(v){
      S=viewHoja(v.i,keep);
      if(!S.walls.length&&!S.syms.length)return;
      var hj=curHojaId(S),pre=vs.length>1?v.n+" · ":"";
      var poner=function(o){o.hj=hj;o.hn=pre;o.k=(hj||"0")+":"+o.c+":"+o.id;list.push(o)};
      rvHoja(poner,G,refs);
      if(RV_SOT.test(v.n||""))rvSotano(poner,rvCuartos(),S.syms.filter(function(s){return s.on!==0}),refs);
      rvChuecas(poner);
    });
  }finally{S=keep}
  try{rvGradas(list)}catch(e){if(window.console)console.warn("revisar: gradas",e)}
  if(!G.tab&&allSyms().some(function(s){return RV_LUZ[s.t]||RV_TOMA[s.t]}))
    list.push({k:"tab",c:"tab",sev:1,hj:"",hn:"",t:"Falta el tablero",w:"Sin tablero no se pueden armar los circuitos ni calcular la acometida."});
  if(G.puerta&&!G.extToma){
    var p=G.puerta;
    list.push({k:"exterior",c:"ext",sev:2,hj:p.hj,hn:"",x:p.x,y:p.y,t:"No hay ningún tomacorriente afuera",w:"Conviene uno GFCI junto a la entrada (NEC 210.52 E).",
      fix:function(){var v=byId(S.wins,p.v),sp=v&&winSpan(v),x=p.x,y=p.y;if(sp){x=p.x-sp.ux*(sp.len/2+.3*S.ppm);y=p.y-sp.uy*(sp.len/2+.3*S.ppm)}var o=addSym("gfci",x,y);o.ah=.5}});
  }
  var vistos={};list=list.filter(function(o){if(vistos[o.k])return false;return vistos[o.k]=true});      // una sola vez cada aviso
  RV.om=list.filter(function(o){return om[o.k]}).length;
  RV.list=list.filter(function(o){return!om[o.k]}).map(function(o,i){o.n=i;return o}).sort(function(a,b){return a.sev-b.sev||a.n-b.n});
  return RV.list;
}
function rvBusca(k){rvCorrer();return RV.list.filter(function(o){return o.k===k})[0]||null}
function rvCuenta(){return RV.list.filter(function(o){return o.sev===1}).length}

/* ---------- botón, ventana y recorrido de avisos ---------- */
function rvBadge(){
  var b=$("dtRv"),n=rvCuenta();if(!b)return;
  var bb=b.querySelector("b");bb.textContent=n>99?"99+":String(n);bb.hidden=!n;
  b.setAttribute("aria-label","Revisar el plano"+(n?": "+n+" cosas por revisar":""));
}
function rvPronto(){
  clearTimeout(RV.t);
  RV.t=setTimeout(function(){
    if(drag){rvPronto();return}
    try{rvCorrer()}catch(err){if(window.console)console.warn("revisar",err);return}
    rvBadge();
  },900);
}
/* la cabeza al subir las gradas: lo dibujado contra lo que hace falta (grLibre, en gradas.js) */
function rvGradas(list){
  grLibre().forEach(function(q){
    if(q.ok&&!q.sinVano)return;
    var keep=S,hj,ppm,vs=hojaViews(S);
    S=viewHoja(q.i,keep);hj=curHojaId(S);ppm=S.ppm;S=keep;
    function marcar(){
      var d=grDatos(q.i,q.id);if(!d)return;
      var R=detEn(q.i,function(){var P=grPar();return grCalc(pisoAlto(),d.L,P.losa,P.hmin,P.z)});
      grVano(d,R,q.arriba);
    }
    function pon(c,t,w,fix){list.push({c:c,id:q.id,sev:1,hj:hj,hn:vs.length>1?q.piso+" · ":"",k:(hj||"0")+":"+c+":"+q.id,x:q.x*ppm,y:q.y*ppm,t:t,w:w,fix:fix,
      mira:function(){TORRE.q="gradas";TORRE.cab=1;torreAbrir()}})}
    if(q.sinVano)pon("gravano","Gradas: falta marcar el vano en «"+q.an+"»","Para que queden "+lenTextM(q.hmin)+" libres sobre la cabeza hay que abrir "+lenTextM(q.vano)+" de la losa.",marcar);
    if(!q.ok)pon("gralto","Gradas: te topas la cabeza, "+(q.libre>.3?"libran "+lenTextM(q.libre):"no queda paso")+" (hacen falta "+lenTextM(q.hmin)+")",grPorque(q),q.por==="losa"?marcar:null);
  });
}
function rvAplica(it,f){
  if(it.hj)focusHoja(it.hj);
  (f||it.fix)();
}
function rvArreglar(k,j){
  var it=rvBusca(k),f=it&&(j==null?it.fix:it.fixes&&it.fixes[j]&&it.fixes[j].f);if(!f)return false;
  rvAplica(it,f);commit();render();rvCorrer();rvBadge();
  toast("Arreglado","Deshacer",undo);
  return true;
}
function rvTodo(){
  var cur=curHojaId(S),n=0,hecho={},k,it;
  for(k=0;k<150;k++){
    rvCorrer();
    it=RV.list.filter(function(o){return o.fix&&o.sev===1&&!hecho[o.k]})[0];
    if(!it)break;
    hecho[it.k]=1;rvAplica(it);n++;
  }
  if(cur)focusHoja(cur);
  if(n){commit();render()}
  rvCorrer();rvBadge();
  return n;
}
function rvOmitir(k){
  if(!S.rv)S.rv={om:{}};
  S.rv.om[k]=1;commit();rvCorrer();rvBadge();
}
function rvVer(it){
  rvCerrarBarra();$("dlg").hidden=true;
  if(it.hj)focusHoja(it.hj);
  showTab("plan");selectObj(it.ver);alzFromSel();
}
function rvBotones(it,hecho){
  return(it.fixes||[]).map(function(x,j){return mkBtn(x.l,"mini"+(j?"":" on"),function(){if(rvArreglar(it.k,j))hecho()})}).concat(
    it.ver?[mkBtn("Ver de frente","mini",function(){rvVer(it)},"Abrir la pared con ese mueble")]:[],
    it.mira?[mkBtn("Ver en torre","mini",function(){rvCerrarBarra();$("dlg").hidden=true;it.mira()},"Las gradas en isométrico, con el espacio de la cabeza")]:[]);
}
function rvAnillo(it){
  if(!RV.g)RV.g=el(svgEl,"g",{id:"gRv"});
  svgEl.appendChild(RV.g);RV.g.textContent="";
  if(it&&it.x!=null)el(RV.g,"circle",{cx:it.x,cy:it.y,r:.38*S.ppm,fill:"#f59e0b","fill-opacity":.14,stroke:"#f59e0b","stroke-width":3,"vector-effect":"non-scaling-stroke","class":"rvring","pointer-events":"none"});
}
function rvCerrarBarra(){var b=$("rvBar");if(b)b.hidden=true;RV.i=-1;rvAnillo(null)}
function rvIr(i){
  var it=RV.list[i];if(!it){rvCerrarBarra();return}
  RV.i=i;$("dlg").hidden=true;
  if(it.hj)focusHoja(it.hj);
  sel=null;ms=null;showTab("plan");
  if(it.x!=null){var r=1.7*S.ppm;fitBox({x0:it.x-r,y0:it.y-r,x1:it.x+r,y1:it.y+r},10)}
  render();renderInsp();renderHojas();rvAnillo(it);rvBarra(it);
}
function rvBarra(it){
  var b=$("rvBar");
  if(!b){b=h("div",{id:"rvBar",role:"status"});$("viewPlan").appendChild(b)}
  b.textContent="";b.className=it.sev===1?"s1":"s2";
  b.appendChild(h("p",{},[h("b",{text:(RV.i+1)+" de "+RV.list.length+" · "}),it.hn+it.t]));
  b.appendChild(h("p",{class:"rvw",text:it.w}));
  var k=it.k,i=RV.i;
  function sigue(){rvCorrer();if(RV.list.length)rvIr(Math.min(i,RV.list.length-1));else{rvCerrarBarra();toast("Ya no quedan avisos")}}
  b.appendChild(h("div",{class:"acts"},rvBotones(it,sigue).concat([
    it.fix?mkBtn("Arreglar","mini on",function(){if(rvArreglar(k))sigue()}):null,
    mkBtn("Omitir","mini",function(){rvOmitir(k);sigue()},"No avisar más de esto"),
    mkBtn("Siguiente","mini",function(){rvIr((i+1)%RV.list.length)}),
    mkBtn("Lista","mini",function(){rvCerrarBarra();openRevisar()}),
    mkBtn("✕","mini",rvCerrarBarra,"Cerrar")
  ])));
  b.hidden=false;
}
function openRevisar(){
  rvCerrarBarra();rvCorrer();rvBadge();
  var d=$("dlg"),sc=0,prev=d.querySelector("[data-rv]");if(prev&&!d.hidden)sc=prev.scrollTop;
  d.textContent="";
  var L=RV.list,n1=rvCuenta(),n2=L.length-n1,fx=L.filter(function(o){return o.fix&&o.sev===1}).length;
  var kids=[h("h3",{text:"Revisar el plano"})];
  kids.push(h("p",{class:"rvres",text:L.length?(n1?n1+(n1===1?" cosa por corregir":" cosas por corregir"):"Nada obligatorio")+(n2?" · "+n2+(n2===1?" sugerencia":" sugerencias"):""):
    (rmFaces().length||allSyms().length?"Todo en orden con estas reglas.":"Dibuja las paredes y pon las piezas, y aquí te digo qué falta.")}));
  if(fx>1)kids.push(h("div",{class:"acts l"},[mkBtn("Arreglar todo ("+fx+")","on",function(){var n=rvTodo();openRevisar();toast(n+(n===1?" cosa arreglada":" cosas arregladas"),"Deshacer",undo)})]));
  L.forEach(function(it,i){
    kids.push(h("div",{class:"rvit "+(it.sev===1?"s1":"s2")},[
      h("p",{class:"rvt",text:it.hn+it.t}),
      h("p",{class:"rvw",text:it.w}),
      h("div",{class:"acts l"},[
        it.x!=null?mkBtn("Ir","mini",function(){rvIr(i)},"Ver dónde es"):null,
        it.fix?mkBtn("Arreglar","mini on",function(){if(rvArreglar(it.k))openRevisar()}):null].concat(rvBotones(it,openRevisar),[
        mkBtn("Omitir","mini",function(){rvOmitir(it.k);openRevisar()},"No avisar más de esto")]))
    ]));
  });
  if(RV.om)kids.push(h("div",{class:"acts l"},[mkBtn("Mostrar "+RV.om+(RV.om===1?" omitido":" omitidos"),"mini",function(){delete S.rv;commit();openRevisar()})]));
  kids.push(h("p",{class:"fine",text:"Lo eléctrico sigue las reglas del NEC (norma de EE. UU.); los muebles se miden contra el techo de cada cuarto, como se ve en las paredes. Es una ayuda para no olvidar cosas: no reemplaza la revisión de un profesional ni las exigencias de la empresa eléctrica o la municipalidad."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",function(){d.hidden=true})]));
  var box=h("div",{class:"box","data-rv":"1"},kids);
  d.appendChild(box);d.hidden=false;box.scrollTop=sc;
}
