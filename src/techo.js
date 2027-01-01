/* ---------- techo: láminas a 1, 2 o 4 aguas y terraza de losa ----------
   Vive en «Ambientes» › «Techo». De toda la casa (la caja de los cuartos con techo, por fuera) o de un solo ambiente.
   De toda la casa la forma se guarda en S.techo; de un ambiente, la forma y la pendiente son las del cuarto (r.tk, r.hb, r.td).
   Las cantidades son para comprar: columnas de lámina a lo largo del alero, el largo de venta que menos desperdicia, capote, costaneras y tornillos. */
var TQ={solo:false};
var TECHO_L=[[1.83,6],[2.44,8],[3.05,10],[3.66,12],[4.27,14],[4.88,16]];   // largos de venta: metros y pies
var TECHO_LAM={ond:{n:"Ondulada",u:.70,sep:1,torn:5,min:20},tro:{n:"Troquelada",u:1.01,sep:1.2,torn:4,min:10},otra:{n:"De otro ancho",u:.8,sep:1,torn:4,min:10}};
/* precios de referencia (Q) vistos el 23/12/2026 en livinginguatemala.com: por largo en pies */
var TECHO_PR=[
  ["epa28","ond","EPA · ondulada cal 28 (0.20 mm)",{8:47.28,10:59.10,12:70.92}],
  ["epag28","ond","EPA · ondulada galvanizada cal 28",{8:67.20,10:84,12:100.80,14:117.60}],
  ["epaz26","tro","EPA · Aluzinc 101 cal 26",{10:162,12:194.40,14:226.80}],
  ["cemz26","tro","Cemaco · Aluzinc I-101 cal 26",{8:120,10:150,12:180,14:210}],
  ["cem28","tro","Cemaco · I-101 cal 28",{8:98.80,10:123.50,14:172.90}]];
var TECHO_CAPOTE=45.95;   // capote galvanizado cal 26 de 8 pies (EPA)

/* la caja por fuera (m) de toda la casa o de un ambiente */
function techoHuella(uno){
  var L=ambList(),pts=[],e=cotaHalf(),q;
  if(uno){var g=tsGrupo(uno);L.forEach(function(z){if(g.indexOf(z.r.id)>=0)pts=pts.concat(z.cor)});if(!pts.length)return null}      // con la misma agua se cubre todo junto
  else{
    L.forEach(function(z){if(!z.r.ex)pts=pts.concat(z.cor)});
    if(!pts.length)L.forEach(function(z){pts=pts.concat(z.cor)});
    if(!pts.length)S.walls.forEach(function(w){var g=wallGeom(w);if(g)pts.push([g.A.x,g.A.y],[g.B.x,g.B.y])});
  }
  if(!pts.length)return null;
  var b=rmBB(pts);
  return{W:(b.x1-b.x0+2*e)/S.ppm,L:(b.y1-b.y0+2*e)/S.ppm};
}
/* lo que baja el agua (m) en el techo de un cuarto, para pasar de pendiente a altos y al revés */
function techoRun(q,tk,td){
  var b=rmBB(q.cor),w=(b.x1-b.x0)/S.ppm,l=(b.y1-b.y0)/S.ppm;
  return tk===3?Math.min(w,l)/2:(tk===2?((td|0)===1?w:l)/2:((td|0)%2===1?w:l));
}
/* los datos con que se calcula: lo guardado, y de un ambiente con techo propio lo que dice el cuarto */
function techoCfg(uno){
  var c={f:"2",al:.4,vo:.1,p:20,bajo:"",cum:"",lam:"ond",u:.8,tr:.2,lg:[6,8,10,12],med:0,sep:0,e:.1,pr:"",w:0,l:0},s=S.techo||{},k,q,r;
  for(k in s)if(s[k]!==undefined)c[k]=s[k];
  function del(q){
    var r=q.r,run=techoRun(q,r.tk,r.td);
    c.f=r.tk===3?"4":String(r.tk);
    if(run>0)c.p=Math.round(Math.abs(rmHb(r)-rmHt(r))/run*100);
    if(r.tk===1)c.bajo=["u","r","d","l"][r.td|0];
    if(r.tk===2)c.cum=(r.td|0)===1?"v":"h";
  }
  if(uno){
    q=ambList().filter(function(z){return z.r.id===uno})[0];
    if(q&&!q.r.ex){if(rmRoofOn(q.r))del(q);else c.f="t"}
    c.w=0;c.l=0;
  }else if(!s.f){
    q=ambList().filter(function(z){return rmRoofOn(z.r)})[0];
    if(q){del(q);if(s.p!==undefined)c.p=s.p}
  }
  return c;
}
function techoSet(k,v){
  var c={},s=S.techo||{},x;for(x in s)c[x]=s[x];
  c[k]=v;S.techo=c;commit();
}
function techoClean(t){
  if(!t||typeof t!=="object"||Array.isArray(t))return null;
  var o={};
  function num(k,a,b){if(typeof t[k]==="number"&&t[k]>=a&&t[k]<=b)o[k]=Math.round(t[k]*1000)/1000}
  if(t.f==="1"||t.f==="2"||t.f==="4"||t.f==="t")o.f=t.f;
  num("al",0,3);num("vo",0,3);num("p",0,200);num("u",.2,2);num("tr",0,1);num("sep",.3,3);num("e",.05,.4);num("w",.5,200);num("l",.5,200);
  if(t.bajo==="u"||t.bajo==="d"||t.bajo==="l"||t.bajo==="r")o.bajo=t.bajo;
  if(t.cum==="h"||t.cum==="v")o.cum=t.cum;
  if(TECHO_LAM[t.lam])o.lam=t.lam;
  if(Array.isArray(t.lg))o.lg=TECHO_L.map(function(x){return x[1]}).filter(function(ft){return t.lg.indexOf(ft)>=0});
  if(t.med)o.med=1;
  if(TECHO_PR.some(function(p){return p[0]===t.pr}))o.pr=t.pr;
  if(Array.isArray(t.lista)){var l=t.lista.filter(function(x){return typeof x==="string"&&x.length<40}).slice(0,40);if(l.length)o.lista=l}
  for(var k in o)return o;
  return null;
}
function techoArriba(s){return Math.ceil(s*20-1e-6)/20}
function techoPies(l){var i;for(i=0;i<TECHO_L.length;i++)if(Math.abs(TECHO_L[i][0]-l)<.005)return TECHO_L[i][1];return 0}
/* los largos (traslapados) que cubren s metros gastando lo menos; cada junta cuenta como un poco de gasto */
function techoCubre(s,ls,tr){
  var mejor=null,nmax=Math.ceil((s-tr)/Math.max(.3,ls[0]-tr))+1,sel=[];
  (function rec(i0,sum){
    var cubre=sum-(sel.length-1)*tr,costo=sum+.15*(sel.length-1),i;
    if(sel.length&&cubre>=s-1e-6){if(!mejor||costo<mejor.c-1e-9)mejor={c:costo,p:sel.slice()};return}
    if(sel.length>=nmax)return;
    for(i=i0;i<ls.length;i++){sel.push(ls[i]);rec(i,sum+ls[i]);sel.pop()}
  })(0,0);
  return mejor?mejor.p:[];
}
/* de las columnas que hay que cubrir salen las láminas; de una larga se sacan dos pedazos cortos si así se gasta menos */
function techoAparta(cols,ls,tr,med){
  var out=[],cortes=0,bins=[],max=ls[ls.length-1];
  if(med){
    cols.forEach(function(s){
      if(s<=6.1){out.push(techoArriba(s));return}
      var n=Math.ceil((s-tr)/(6.1-tr)-1e-9),c=techoArriba((s+(n-1)*tr)/n),i;for(i=0;i<n;i++)out.push(c);
    });
    return{l:out,cortes:0};
  }
  function justa(s){return ls.filter(function(z){return z>=s-1e-6})[0]}
  cols.slice().sort(function(a,b){return b-a}).forEach(function(s){
    if(s>max+1e-6){out=out.concat(techoCubre(s,ls,tr));return}
    var best=-1,i;for(i=0;i<bins.length;i++)if(bins[i].libre>=s-1e-6&&(best<0||bins[i].libre<bins[best].libre))best=i;
    if(best<0)bins.push({libre:max-s,p:[s]});else{bins[best].libre-=s;bins[best].p.push(s)}
  });
  bins.forEach(function(b){
    var usado=b.p.reduce(function(a,c){return a+c},0),una=justa(usado),sueltas=b.p.map(justa),suma=sueltas.reduce(function(a,c){return a+c},0);
    if(suma<=una+1e-6)out=out.concat(sueltas);else{out.push(una);cortes+=b.p.length-1}
  });
  return{l:out,cortes:cortes};
}
function techoCalc(cfg,W,L){
  var a=cfg.f==="t"?cfg.vo:cfg.al,A=W+2*a,B=L+2*a,p=cfg.p/100,f=Math.sqrt(1+p*p),C={forma:cfg.f,W:W,L:L,A:A,B:B,al:a,p:p,planos:[]};
  if(cfg.f==="t"){
    var vol=A*B*cfg.e*1.05,fe=((Math.floor(B/.2)+1)*A+(Math.floor(A/.2)+1)*B)*1.08;
    C.area=A*B;C.e=cfg.e;C.vol=vol;C.cemento=Math.ceil(vol*8.5-1e-6);C.arena=vol*.5;C.piedrin=vol*.75;C.hierro=Math.ceil(fe/6-1e-6);C.alambre=Math.ceil(fe*.56*2.2046*.02);
    return C;
  }
  var bajo=cfg.bajo||(A>=B-.005?"d":"r"),cum=cfg.cum||(A>=B-.005?"h":"v"),run=Math.min(A,B)/2;
  C.bajo=bajo;C.cum=cum;C.run=run;
  function plano(lado,E,R,prof){C.planos.push({lado:lado,E:E,R:R,prof:prof})}
  if(cfg.f==="1"){
    var hz=bajo==="u"||bajo==="d",R1=hz?B:A;
    plano(bajo,hz?A:B,R1,function(){return R1});
  }else if(cfg.f==="2"){
    var E2=cum==="h"?A:B,R2=(cum==="h"?B:A)/2,recto=function(){return R2};
    plano(cum==="h"?"u":"l",E2,R2,recto);plano(cum==="h"?"d":"r",E2,R2,recto);
  }else{
    [["u",A],["d",A],["l",B],["r",B]].forEach(function(q){var E=q[1];plano(q[0],E,run,function(x){return Math.max(0,Math.min(x,E-x,run))})});
  }
  var T=TECHO_LAM[cfg.lam]||TECHO_LAM.ond,u=cfg.lam==="otra"?cfg.u:T.u,sep=cfg.sep>0?cfg.sep:T.sep,cols=[];
  C.u=u;C.sep=sep;C.min=T.min;
  C.planos.forEach(function(P){
    var n=Math.max(1,Math.ceil(P.E/u-1e-6)),i,x0,x1,s;P.n=n;
    for(i=0;i<n;i++){x0=i*u;x1=Math.min(P.E,(i+1)*u);s=P.prof(clamp(P.E/2,x0,x1))*f;if(s>.01)cols.push(s)}
  });
  var ls=TECHO_L.filter(function(x){return cfg.lg.indexOf(x[1])>=0}).map(function(x){return x[0]});
  if(!ls.length)ls=[3.05];
  var H=techoAparta(cols,ls,cfg.tr,!!cfg.med),cuenta={};
  H.l.forEach(function(l){var k=l.toFixed(2);cuenta[k]=(cuenta[k]||0)+1});
  C.largos=Object.keys(cuenta).sort(function(x,y){return y-x}).map(function(k){return{l:+k,n:cuenta[k],ft:cfg.med?0:techoPies(+k)}});
  C.total=H.l.length;C.cortes=H.cortes;
  C.capoteM=cfg.f==="2"?C.planos[0].E:(cfg.f==="4"?Math.abs(A-B)+4*Math.sqrt(2*run*run+run*p*run*p):0);
  C.capote=C.capoteM>0?Math.ceil(C.capoteM/2.29-1e-6):0;
  var cm=0,torn=0,area=0;
  C.planos.forEach(function(P){
    var m=Math.ceil(P.R*f/sep-1e-6),k,d,len;
    for(k=0;k<=m;k++){d=Math.min(P.R,k*sep/f);len=cfg.f==="4"?Math.max(0,P.E-2*d):P.E;cm+=len;if(len>.01)torn+=Math.ceil(len/u-1e-6)*T.torn}
    area+=cfg.f==="4"?0:P.E*P.R*f;
  });
  C.area=cfg.f==="4"?A*B*f:area;
  C.costanera=Math.ceil(cm*1.05/6-1e-6);
  C.tornillos=Math.ceil((torn+C.capote*8)/10)*10;
  C.canal=cfg.f==="1"?C.planos[0].E:(cfg.f==="2"?2*C.planos[0].E:2*(A+B));
  C.sube=p*(cfg.f==="4"?run:C.planos[0].R);
  return C;
}
function techoLargoTxt(x){return x.ft?x.ft+" pies ("+rmL(x.l)+" "+unAb()+")":"a la medida, de "+rmL(x.l)+" "+unAb()}
function techoPrecio(C,cfg){
  var T=TECHO_PR.filter(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})[0];
  if(!T||C.forma==="t"||!C.total)return null;
  var tot=0,falta=[];
  C.largos.forEach(function(x){var v=x.ft&&T[3][x.ft];if(v)tot+=v*x.n;else falta.push(x.ft?x.ft+" pies":"a la medida")});
  return{n:T[2],lam:tot,capote:C.capote*TECHO_CAPOTE,falta:falta};
}
/* lo que va a la Lista de materiales */
function techoBOM(){
  var t=S.techo,out=[],ya={};
  if(!t||!t.lista)return out;
  t.lista.forEach(function(de){
    var uno=de==="casa"?null:de,H=techoHuella(uno);
    if(!H||uno&&ya[uno])return;
    var ts=uno?tsGrupo(uno):[];ts.forEach(function(x){ya[x]=1});      // dos ambientes con la misma agua: sus láminas se cuentan una vez
    var cfg=techoCfg(uno);
    if(!uno){if(cfg.w>0)H.W=cfg.w;if(cfg.l>0)H.L=cfg.l}
    var de2=uno?"techo de "+ts.map(function(x){var r=ambRoom(x);return"«"+((r&&r.n)||"Cuarto")+"»"}).join(" y "):"techo de toda la casa",C=techoCalc(cfg,H.W,H.L),k="obt"+de;
    function fila(i,q,d,nota){out.push({k:k+i,q:String(q),d:d+" · "+de2,r:nota||""})}
    if(C.forma==="t"){
      fila("c",C.cemento,"Cemento para la losa (saco)",rmA(C.area)+" "+rmAU()+" de "+Math.round(C.e*100)+" cm");
      fila("a",(Math.ceil(C.arena*10)/10)+" m³","Arena para la losa");
      fila("p",(Math.ceil(C.piedrin*10)/10)+" m³","Piedrín para la losa");
      fila("h",C.hierro,"Varilla de hierro 3/8\" de 6 m");
      fila("w",C.alambre+" lb","Alambre de amarre");
      return;
    }
    var T=TECHO_LAM[cfg.lam]||TECHO_LAM.ond;
    C.largos.forEach(function(x,i){fila("l"+i,x.n,"Lámina "+T.n.toLowerCase()+" "+techoLargoTxt(x))});
    if(C.capote)fila("k",C.capote,"Capote (caballete) de 8 pies",rmL(C.capoteM)+" "+unAb()+" de cumbrera"+(C.forma==="4"?" y limatones":""));
    fila("s",C.costanera,"Costanera de 6 m");
    fila("t",C.tornillos,"Tornillo para lámina con empaque");
  });
  return out;
}

/* ---------- el dibujo visto desde arriba ---------- */
function techoFig(C){
  var K=100,A=C.A*K,B=C.B*K,m=Math.max(A,B)*.11,fs=Math.max(A,B)*.045,sv=el(null,"svg",{class:"techof",viewBox:[-m,-m,A+2*m,B+2*m].map(f1).join(" "),role:"img","aria-label":"El techo visto desde arriba"});   // en centímetros
  function ln(x1,y1,x2,y2,cl){el(sv,"line",{x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),class:cl})}
  function tx(x,y,t,rot){var a={x:f1(x),y:f1(y),class:"tht","text-anchor":"middle","dominant-baseline":"central",style:"font-size:"+f1(fs)+"px"};if(rot)a.transform="rotate("+rot+" "+f1(x)+" "+f1(y)+")";el(sv,"text",a,t)}
  function flecha(x1,y1,x2,y2){
    var an=Math.atan2(y2-y1,x2-x1),s=fs*.8;ln(x1,y1,x2,y2,"tha");
    ln(x2,y2,x2-s*Math.cos(an-.5),y2-s*Math.sin(an-.5),"tha");ln(x2,y2,x2-s*Math.cos(an+.5),y2-s*Math.sin(an+.5),"tha");
  }
  el(sv,"rect",{x:0,y:0,width:f1(A),height:f1(B),class:"thr"});
  /* un punto de un plano: x a lo largo de su alero, d hacia adentro (en metros) */
  function pt(lado,x,d){x*=K;d*=K;return lado==="u"?[x,d]:lado==="d"?[x,B-d]:lado==="l"?[d,x]:[A-d,x]}
  C.planos.forEach(function(P){
    var i,x,a,b;
    for(i=1;i<P.n;i++){x=i*C.u;a=pt(P.lado,x,0);b=pt(P.lado,x,P.prof(x));ln(a[0],a[1],b[0],b[1],"thc")}
    var f0=pt(P.lado,P.E/2,P.prof(P.E/2)*.72),f2=pt(P.lado,P.E/2,P.prof(P.E/2)*.22);flecha(f0[0],f0[1],f2[0],f2[1]);
    a=pt(P.lado,0,0);b=pt(P.lado,P.E,0);ln(a[0],a[1],b[0],b[1],"the");
  });
  if(C.forma==="2"){if(C.cum==="h")ln(0,B/2,A,B/2,"thk");else ln(A/2,0,A/2,B,"thk")}
  if(C.forma==="4"){
    var r=C.run*K,p1=A>=B?[r,B/2]:[A/2,r],p2=A>=B?[A-r,B/2]:[A/2,B-r];
    ln(p1[0],p1[1],p2[0],p2[1],"thk");
    (A>=B?[[0,0,p1],[0,B,p1],[A,0,p2],[A,B,p2]]:[[0,0,p1],[A,0,p1],[0,B,p2],[A,B,p2]]).forEach(function(q){ln(q[0],q[1],q[2][0],q[2][1],"thk")});
  }
  if(C.al>0)el(sv,"rect",{x:f1(C.al*K),y:f1(C.al*K),width:f1(C.W*K),height:f1(C.L*K),class:"thm"});
  if(C.forma==="t")tx(A/2,B/2,"Losa "+rmA(C.area)+" "+rmAU());
  tx(A/2,-m*.45,rmL(C.A)+" "+unAb());tx(-m*.45,B/2,rmL(C.B)+" "+unAb(),-90);
  return sv;
}

/* ---------- la pestaña «Techo» de Ambientes ---------- */
function techoTab(c,inf,paint){
  var uno=TQ.solo?inf.r.id:null,H=techoHuella(uno);
  var ts=tsGrupo(inf.r.id),tsn=ts.map(function(x){var r=ambRoom(x);return"«"+((r&&r.n)||"Cuarto")+"»"});
  c.appendChild(mkSeg("Techo de",[["casa","Toda la casa"],["uno",ts.length>1?tsn.join(" + "):"Solo "+tsn[0]]],TQ.solo?"uno":"casa",function(v){TQ.solo=v==="uno";paint()},"thseg"));
  if(!H){c.appendChild(h("p",{class:"sdi",text:"Todavía no hay paredes para techar."}));return}
  var cfg=techoCfg(uno),manual=!uno&&(cfg.w>0||cfg.l>0);
  if(!uno){if(cfg.w>0)H.W=cfg.w;if(cfg.l>0)H.L=cfg.l}
  if(uno&&inf.r.ex)c.appendChild(h("p",{class:"sdi",text:"Este ambiente está marcado como exterior: aquí se calcula por si lo vas a techar."}));
  var C=techoCalc(cfg,H.W,H.L),propio=uno&&!inf.r.ex;
  function set(k,v){techoSet(k,v);render();paint()}
  /* la forma y la pendiente: del cuarto si es uno solo, del techo de la casa si no */
  function cuarto(fn){
    var r=ambRoom(uno),q=ambList().filter(function(z){return z.r.id===uno})[0];
    if(!r||!q)return;
    var g=tsGrupo(uno);
    fn(r,q);tsAcomoda(uno,g);commit();render();paint();
  }
  function alto(r,q,p){r.hb=Math.round(clamp(rmHt(r)+techoRun(q,r.tk,r.td)*p/100,1,12)*1000)/1000}
  c.appendChild(mkSeg("Forma",[["1","1 agua"],["2","2 aguas"],["4","4 aguas"],["t","Terraza"]],cfg.f,function(v){
    if(!propio){set("f",v);return}
    cuarto(function(r,q){
      if(v==="t"){delete r.tk;delete r.hb;delete r.td;return}
      r.tk=v==="4"?3:+v;
      if(r.tk===3||(r.tk===2&&(r.td|0)>1))delete r.td;
      alto(r,q,cfg.f==="t"?20:cfg.p);
    });
  },"thseg"));
  var cab=h("div",{class:"techon"});
  if(C.forma==="t")cab.appendChild(h("div",null,[h("b",{text:C.cemento+" sacos de cemento"}),h("span",{text:"losa de "+rmA(C.area)+" "+rmAU()+" · "+C.hierro+" varillas de 3/8\""})]));
  else cab.appendChild(h("div",null,[h("b",{text:C.total+(C.total===1?" lámina":" láminas")}),h("span",{text:C.largos.map(function(x){return x.n+" de "+(x.ft?x.ft+" pies":rmL(x.l)+" "+unAb())}).join(" · ")})]));
  c.appendChild(cab);
  c.appendChild(techoFig(C));
  if(C.forma!=="t")c.appendChild(h("p",{class:"fine",text:"Azul: aleros. Naranja: cumbrera y limatones. Las flechas van hacia donde corre el agua. Punteado: las paredes."}));
  function largo(lab,val,fn,min,max){
    return armNum(lab+" ("+unAb()+")",val,function(v){var n=parseLen(v);if(n!=null&&n>=min&&n<=max)fn(Math.round(n*1000)/1000);else{toast("Va de "+lenTextM(min)+" a "+lenTextM(max));paint()}},lab);
  }
  if(!uno){
    c.appendChild(h("div",{class:"sdrow techor"},[largo("Ancho por fuera",H.W,function(n){set("w",n)},.5,200),largo("Largo por fuera",H.L,function(n){set("l",n)},.5,200)]));
    if(manual)c.appendChild(h("div",{class:"sdrow"},[mkBtn("Usar las medidas del plano","mini",function(){var t={},s=S.techo||{},k;for(k in s)if(k!=="w"&&k!=="l")t[k]=s[k];S.techo=t;commit();paint()},"Volver a las medidas de los cuartos")]));
  }else c.appendChild(h("p",{class:"sdi",text:"Por fuera: "+rmL(H.W)+" × "+rmL(H.L)+" "+unAb()+"."}));
  var fila=[C.forma==="t"?largo("Voladizo",cfg.vo,function(n){set("vo",n)},0,3):largo("Alero",cfg.al,function(n){set("al",n)},0,3)];
  if(C.forma==="t")fila.push(obraNum("Grueso de la losa (cm)",cfg.e*100,function(n){if(n>=5&&n<=40)set("e",n/100);else paint()}));
  else fila.push(obraNum("Pendiente (%)",cfg.p,function(n){
    if(!(n>=1&&n<=200)){toast("La pendiente va de 1 a 200 %");paint();return}
    if(!propio){set("p",n);return}
    cuarto(function(r,q){alto(r,q,n)});
  }));
  c.appendChild(h("div",{class:"sdrow techor"},fila));
  if(C.forma!=="t"){
    c.appendChild(h("p",{class:"fine",text:"Con "+Math.round(C.p*100)+" % sube "+rmL(C.sube)+" "+unAb()+(C.forma==="1"?" del lado bajo al alto.":" del alero a la cumbrera.")}));
    if(Math.round(C.p*100)<C.min)c.appendChild(h("p",{class:"sdi armwarn",text:"Con menos de "+C.min+" % de pendiente esa lámina suele filtrar agua: sube la pendiente o revisa su ficha."}));
    if(C.forma==="1")c.appendChild(mkSeg("El agua cae hacia",[["u","Arriba"],["d","Abajo"],["l","Izquierda"],["r","Derecha"]],C.bajo,function(v){
      if(!propio){set("bajo",v);return}
      cuarto(function(r,q){var p=cfg.p;r.td=["u","r","d","l"].indexOf(v);if(!r.td)delete r.td;alto(r,q,p)});
    },"thseg"));
    if(C.forma==="2")c.appendChild(mkSeg("Cumbrera",[["h","Horizontal ↔"],["v","Vertical ↕"]],C.cum,function(v){
      if(!propio){set("cum",v);return}
      cuarto(function(r,q){var p=cfg.p;if(v==="v")r.td=1;else delete r.td;alto(r,q,p)});
    },"thseg"));
    c.appendChild(mkSeg("Lámina",[["ond","Ondulada"],["tro","Troquelada"],["otra","Otra"]],cfg.lam,function(v){set("lam",v)},"thseg"));
    if(cfg.lam==="otra")c.appendChild(h("div",{class:"sdrow techor"},[largo("Ancho útil de la lámina",cfg.u,function(n){set("u",n)},.2,2)]));
    else c.appendChild(h("p",{class:"fine",text:"Ancho útil: "+rmL(C.u)+" "+unAb()+" (ya sin el traslape de lado)."}));
    c.appendChild(h("div",{class:"sec",text:"Largos que consigues"}));
    c.appendChild(h("div",{class:"sdrow thlg"},TECHO_L.map(function(x){
      var on=!cfg.med&&cfg.lg.indexOf(x[1])>=0;
      return mkTog(x[1]+" pies",on,function(){
        var lg=cfg.med?[]:cfg.lg.filter(function(ft){return ft!==x[1]});
        if(!on)lg.push(x[1]);
        if(!lg.length){toast("Deja al menos un largo");return}
        var s=S.techo||{},t={},k;for(k in s)if(k!=="med")t[k]=s[k];t.lg=lg;S.techo=t;commit();paint();
      },"Láminas de "+x[1]+" pies");
    }).concat([mkTog("A la medida",!!cfg.med,function(){set("med",cfg.med?0:1)},"Te las cortan al largo exacto, hasta 6.1 m")])));
    c.appendChild(h("div",{class:"sdrow techor"},[
      largo("Traslape de punta",cfg.tr,function(n){set("tr",n)},0,1),
      largo("Costanera cada",C.sep,function(n){set("sep",n)},.3,3)]));
  }
  var filas=C.forma==="t"?[
    ["Losa",rmA(C.area)+" "+rmAU()+" × "+Math.round(C.e*100)+" cm"],["Concreto (con 5 % más)",(Math.round(C.vol*100)/100)+" m³"],
    ["Cemento (sacos)","≈ "+C.cemento],["Arena","≈ "+(Math.ceil(C.arena*10)/10)+" m³"],["Piedrín","≈ "+(Math.ceil(C.piedrin*10)/10)+" m³"],
    ["Varillas 3/8\" de 6 m, cada 20 cm","≈ "+C.hierro],["Alambre de amarre","≈ "+C.alambre+" lb"]
  ]:C.largos.map(function(x){return["Láminas "+(x.ft?"de ":"")+techoLargoTxt(x),x.n]}).concat([
    C.capote?["Capote de 8 pies ("+(C.forma==="4"?"cumbrera y limatones":"cumbrera")+")",C.capote]:null,
    ["Costaneras de 6 m",C.costanera],["Tornillos con empaque","≈ "+C.tornillos],
    ["Área de techo",rmA(C.area)+" "+rmAU()],["Canal, si recoges el agua",rmL(C.canal)+" "+unAb()]
  ]);
  c.appendChild(obraTabla(filas));
  if(C.cortes)c.appendChild(h("p",{class:"fine",text:"Algunas láminas se cortan para sacar dos pedazos cortos"+(C.forma==="4"?" (las de los limatones)":"")+"."}));
  if(C.forma!=="t"){
    var sel=h("select",{"aria-label":"Precio de referencia"},[h("option",{value:"",text:"Sin precio"})].concat(TECHO_PR.filter(function(x){return x[1]===cfg.lam}).map(function(x){return h("option",{value:x[0],text:x[2]})})));
    sel.value=TECHO_PR.some(function(x){return x[0]===cfg.pr&&x[1]===cfg.lam})?cfg.pr:"";
    sel.addEventListener("change",function(){set("pr",sel.value)});
    if(cfg.lam!=="otra")c.appendChild(h("label",{class:"f armf"},["Precio de referencia",sel]));
    var P=techoPrecio(C,cfg);
    if(P){
      c.appendChild(obraTabla([["Láminas",P.falta.length&&!P.lam?"—":"Q "+P.lam.toFixed(2)],C.capote?["Capote","Q "+P.capote.toFixed(2)]:null,[P.falta.length?"Total SIN las de "+P.falta.join(" y "):"Total aproximado","Q "+(P.lam+P.capote).toFixed(2)]]));
      c.appendChild(h("p",{class:"fine",text:(P.falta.length?"Esa tienda no tiene precio anotado para "+P.falta.join(", ")+": quita ese largo arriba o pregúntalo. ":"")+"Precios vistos el 23/12/2026 en livinginguatemala.com: confírmalos en la tienda. No incluye costaneras ni tornillos."}));
    }
  }
  var de=uno||"casa",lst=(S.techo&&S.techo.lista)||[],en=lst.indexOf(de)>=0;
  c.appendChild(h("div",{class:"sdrow"},[mkTog("Sumar este techo a la Lista",en,function(){
    var l=en?lst.filter(function(x){return x!==de}):(de==="casa"?["casa"]:lst.filter(function(x){return x!=="casa"}).concat([de]));
    var s=S.techo||{},t={},k;for(k in s)if(k!=="lista")t[k]=s[k];if(l.length)t.lista=l;S.techo=t;commit();render();paint();
  },"Poner estas cantidades en la Lista de materiales")]));
  c.appendChild(h("p",{class:"fine",text:C.forma==="t"
    ?"Aproximado. Una losa la tiene que calcular quien sepa: grueso, hierro y sobre qué se apoya. No incluye formaleta ni impermeabilizante. Déjale 1 a 2 % de caída para que no se empoce el agua."
    :"Aproximado, sobre un rectángulo. Si la casa tiene forma de L, suma a la Lista cada parte por separado (elige «Solo» ese cuarto)."}));
}
/* abrir desde el plano: de toda la casa, o de un ambiente */
function techoOpen(id){TQ.solo=!!id;return ambOpen(id||null,"techo")}
