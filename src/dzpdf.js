/* ================= DESPIECE EN PDF E IMPRESIÓN =================
   El despiece como hojas de papel, para mandarlo al aserrador o llevarlo al taller:
   · hojas verticales (carta): «Para comprar», la lista de piezas de cada material (número, cantidad, largo, ancho, canto y bisagras),
     los cortes de sierra, los sobrantes y los herrajes;
   · una hoja horizontal por lámina, con sus piezas dibujadas (número y medidas), el canto, los sobrantes rayados, las tiras que se cortan a lo largo
     (T1, T2…) y el orden de corte escrito.
   Usa el mismo motor del PDF del plano (export.js): PDF con letras que se buscan y se copian, e impresión en vector.
   dzpBuild arma las hojas, dzpDraw dibuja una, dzpSrc las entrega al motor y dzpSave / dzpPrint / dzpShare son los botones. */
var DZP={sig:"",blob:null,p:null,tok:0,on:null};
var DZP_LIM=1030,DZP_TOP=172,DZP_MAXLAM=60,DZP_FILL=["#e8edff","#e3f3ea","#fff1dc","#f3e6fb","#e1f2f7"];

function dzpOb(){var c=S&&S.cj;return c&&c.ob?String(c.ob):""}
function dzpFe(){var d=new Date();function z(n){return(n<10?"0":"")+n}return z(d.getDate())+"/"+z(d.getMonth()+1)+"/"+d.getFullYear()}
function dzpUn(){var u=dzUnit();return u==="in"?"in":(u==="cm"?"cm":"mm")}
function dzpMat(g){return g.m.n+(g.e?" · "+dzFmt(g.e)+" "+dzpUn():"")}
function dzpTit(t){return t==="el plano"?"Muebles del plano":(t||"")}
function dzpLn(g,x1,y1,x2,y2,col,w,dash){
  var a={x1:f1(x1),y1:f1(y1),x2:f1(x2),y2:f1(y2),stroke:col,"stroke-width":w};
  if(dash)a["stroke-dasharray"]=dash;
  return el(g,"line",a);
}
/* el tamaño de letra más grande (hasta cap) con el que s cabe en maxW × maxH */
function dzpFit(s,maxW,maxH,cap,hand){
  var f=Math.min(cap,maxH/1.15),w;
  if(!(f>0)||!(maxW>0))return 0;
  w=textW(s,f,hand);
  if(w>maxW)f=f*maxW/w;
  return f;
}

/* ---------- las hojas ---------- */
function dzpBuild(G,title,maxLam){
  var P=[],lp=null,y=0,W=730,tit=dzpTit(title);
  function nueva(){lp={w:850,h:1100,t:"lista",its:[],first:P.length===0};P.push(lp);y=DZP_TOP}
  function ensure(n){if(!lp||y+n>DZP_LIM)nueva()}
  function add(it,n){it.need=n;lp.its.push(it);y+=n}
  nueva();
  /* para comprar */
  add({t:"h1",s:"Para comprar"},40);
  var BY=dzBuy(G);
  BY.lines.forEach(function(l){
    if(l.k==="hw"&&!(l.p>0))return;
    var ls=wrapW("• "+l.s+(l.use!=null?" (aprovecha "+l.use+" %)":"")+dzBuyPrice(l),16,W);
    ensure(ls.length*22+4);add({t:"sl",lines:ls},ls.length*22+4);
  });
  if(BY.tot>0){
    var ts=wrapW("Total aproximado: "+matQ(BY.tot)+(BY.miss.length?" (sin precio: "+BY.miss.join(", ")+")":""),17.5,W);
    ensure(ts.length*24+8);add({t:"sl",lines:ts,b:1},ts.length*24+8);
    var tt=dzBuyStores(BY);
    if(tt){var ss=wrapW(tt,16,W);ensure(ss.length*22+4);add({t:"sl",lines:ss},ss.length*22+4)}
  }
  if(G.hw.length){
    var hs=wrapW("• Herrajes: "+G.hw.length+(G.hw.length===1?" tipo":" tipos")+" (al final de la lista)",16,W);
    ensure(hs.length*22+4);add({t:"sl",lines:hs},hs.length*22+4);
  }
  add({t:"gap"},18);
  /* la lista de piezas de cada material */
  G.groups.forEach(function(g){
    var hasC=g.rows.some(function(r){return r.cl||r.ca}),hasB=g.rows.some(function(r){return r.bs>0});
    var xr=792,cB=0,cC=[],k,pzW,lay,sub,rows,hn;
    if(hasB){cB=xr-24;xr-=52}
    if(hasC){for(k=3;k>=0;k--)cC[k]=xr-18-(3-k)*34;xr-=4*34+8}
    pzW=xr-12-330;
    lay={hasC:hasC,hasB:hasB,cB:cB,cC:cC,pzW:pzW};
    sub=g.m.h?wrapW(dzSheetTxt(g).replace(/^l/,"L")+" · "+dzGirar(g),14.5,W):[];
    rows=g.rows.map(function(r){
      var nm=wrapW(r.n+(r.nt?" ("+r.nt+")":""),16,pzW),fr=(G.multi&&r.from.length)?wrapW("["+r.from.join(", ")+"]",13,pzW):[];
      return{r:r,nm:nm,fr:fr,need:Math.max(28,10+nm.length*19+fr.length*15)};
    });
    hn=function(cont){return 36+(cont?0:sub.length*20)+6};
    function cab(cont){add({t:"mat",s:dzpMat(g)+(cont?" (sigue)":""),sub:cont?[]:sub},hn(cont));add({t:"cols",lay:lay},28)}
    ensure(hn(false)+28+rows[0].need);
    cab(false);
    rows.forEach(function(x){
      if(y+x.need>DZP_LIM){nueva();cab(true)}
      add({t:"row",x:x,lay:lay,last:x===rows[rows.length-1]},x.need);
    });
    var lines=[],tl=[g.q+(g.q===1?" pieza":" piezas")+" · "+dzArea(g.area)+" m²"+(g.band>0?" · canto "+dzBandTxt(g):"")];
    if(g.pack&&g.pack.n)tl.push("≈ "+g.pack.n+(g.pack.n===1?" lámina":" láminas")+dzPriceTxt(g)+" · aprovecha "+Math.round(g.pack.use*100)+" % · sierra: "+g.pack.cuts+" cortes (≈ "+dzMts(g.pack.len)+" m)");
    tl.forEach(function(t){wrapW(t,15.5,W).forEach(function(l){lines.push({s:l})})});
    if(g.pack&&g.pack.over.length)wrapW("No caben en la lámina: "+g.pack.over.join(", "),15.5,W).forEach(function(l){lines.push({s:l,bad:1})});
    if(g.pack&&g.pack.offList&&g.pack.offList.length)wrapW("Sobrantes que sirven: "+g.pack.offList.map(function(e){return e.id+" ("+e.q+") "+dzFmt(e.w)+" × "+dzFmt(e.h)}).join(" · "),15.5,W).forEach(function(l){lines.push({s:l})});
    ensure(lines.length*21+24);add({t:"tot",lines:lines},lines.length*21+24);
  });
  /* herrajes */
  if(G.hw.length){
    ensure(40+26);add({t:"h1",s:"Herrajes"},40);
    G.hw.forEach(function(x){
      var ls=wrapW("• "+x.q+" "+x.u+" · "+x.n+(x.nt?" ("+x.nt+")":""),16,W),n=ls.length*22+2;
      if(y+n>DZP_LIM){nueva();add({t:"h1",s:"Herrajes (sigue)"},40)}
      add({t:"sl",lines:ls},n);
    });
  }
  /* una hoja por lámina */
  var nl=0;
  G.groups.forEach(function(g){
    if(!g.pack||!g.pack.n)return;
    g.pack.sheets.forEach(function(s,si){if(nl++<(maxLam||DZP_MAXLAM))P.push({w:1100,h:850,t:"lam",g:g,si:si})});
  });
  /* los muebles dibujados (armado con sus vistas y las piezas con medidas y tornillos) van antes de las listas */
  if(G.mue&&G.mue.length)P=dzvPaginas(G.mue).concat(P);
  P.tit=tit;
  return P;
}

/* ---------- dibujar una hoja ---------- */
function dzpDraw(g,P,i){
  var pg=P[i],n=P.length,ob=dzpOb();
  if(pg.t==="mue"||pg.t==="pie"){dzvPagina(g,pg,i,P);return}
  el(g,"rect",{x:0,y:0,width:pg.w,height:pg.h,fill:PAPER});
  if(pg.t==="lista")dzpLista(g,pg,i,P);else dzpLam(g,pg,P);
  tx(g,60,pg.h-32,"Despiece"+(P.tit?" de "+P.tit:"")+" · cálculo aproximado, el aserrador lo afina",{size:13,op:.7,jit:0});
  tx(g,pg.w-60,pg.h-32,"Página "+(i+1)+" de "+n,{size:13,anchor:"end",op:.7,jit:0});
  if(ob)tx(g,pg.w-60,56,ob,{size:18,anchor:"end",jit:0});
  tx(g,pg.w-60,78,dzpFe(),{size:15,anchor:"end",op:.8,jit:0});
}
function dzpCab(g,pg,big,sub){
  tx(g,60,74,big,{size:42,cls:"hand",jit:0});
  if(sub)tx(g,60,102,sub,{size:19,fill:RED,jit:0});
  dzpLn(g,60,116,pg.w-60,116,INK,1.6);
}
function dzpLista(g,pg,i,P){
  var y=DZP_TOP;
  dzpCab(g,pg,"Despiece",P.tit);
  if(pg.first)wrapW("Medidas en "+dzUnitLab()+", largo × ancho. Canto: L1 L2 = lados largos, A1 A2 = lados anchos; "+dzCantoLeg()+".",13.5,730).forEach(function(l,k){tx(g,60,138+k*17,l,{size:13.5,op:.85,jit:0})});
  pg.its.forEach(function(it){
    var t=it.t,k;
    if(t==="h1")tx(g,60,y+28,it.s,{size:27,cls:"hand",fill:RED,jit:0});
    else if(t==="sl")it.lines.forEach(function(l,q){tx(g,60,y+17+q*22,l,{size:16,jit:0})});
    else if(t==="mat"){
      tx(g,60,y+26,it.s,{size:25,cls:"hand",fill:RED,jit:0});
      it.sub.forEach(function(l,q){tx(g,60,y+46+q*20,l,{size:14.5,fill:RED,op:.9,jit:0})});
    }
    else if(t==="cols"){
      var L=it.lay;
      el(g,"rect",{x:60,y:y,width:732,height:26,fill:"#eef2fb"});
      tx(g,84,y+18,"#",{size:14,anchor:"end",jit:0});tx(g,140,y+18,"Cant.",{size:14,anchor:"end",jit:0});
      tx(g,226,y+18,"Largo",{size:14,anchor:"end",jit:0});tx(g,312,y+18,"Ancho",{size:14,anchor:"end",jit:0});
      tx(g,330,y+18,"Pieza",{size:14,jit:0});
      if(L.hasC)["L1","L2","A1","A2"].forEach(function(c,q){tx(g,L.cC[q],y+18,c,{size:14,anchor:"middle",jit:0})});
      if(L.hasB)tx(g,L.cB,y+18,"Bisag.",{size:14,anchor:"middle",jit:0});
      dzpLn(g,60,y+26,792,y+26,INK,1);
    }
    else if(t==="row"){
      var x=it.x,r=x.r,L2=it.lay,sd=dzSides(r);
      tx(g,84,y+19,String(r.id),{size:16,anchor:"end",jit:0});tx(g,140,y+19,String(r.q),{size:16,anchor:"end",jit:0});
      tx(g,226,y+19,dzFmt(r.l),{size:16,anchor:"end",jit:0});tx(g,312,y+19,dzFmt(r.a),{size:16,anchor:"end",jit:0});
      x.nm.forEach(function(l,q){tx(g,330,y+19+q*19,l,{size:16,jit:0})});
      x.fr.forEach(function(l,q){tx(g,330,y+x.nm.length*19+(q+1)*15,l,{size:13,fill:RED,op:.9,jit:0})});
      if(L2.hasC)["L1","L2","A1","A2"].forEach(function(c,q){var on=sd.indexOf(c)>=0;tx(g,L2.cC[q],y+19,on?dzCantoLet(r):"·",{size:16,anchor:"middle",fill:on?"#c2410c":INK,op:on?1:.4,jit:0})});
      if(L2.hasB)tx(g,L2.cB,y+19,r.bs>0?String(r.bs):"·",{size:16,anchor:"middle",op:r.bs>0?1:.4,jit:0});
      dzpLn(g,60,y+it.need-1,792,y+it.need-1,it.last?INK:RULE,1);
    }
    else if(t==="tot"){
      it.lines.forEach(function(l,q){tx(g,60,y+26+q*21,l.s,{size:15.5,fill:l.bad?RED:INK,jit:0})});
    }
    y+=it.need;
  });
}

/* las tiras de una lámina, escritas: «T1 · alto 612: (3) 800 · (5) 750 · sobra 340» */
function dzpTiras(pk,s,maxW){
  var L=[];
  s.shelves.forEach(function(f,fi){
    var rest=pk.L-f.used,t="T"+(fi+1)+" · alto "+dzFmt(f.h)+": "+f.pcs.map(function(q){return"("+q.id+") "+dzFmt(q.w)+(Math.abs(q.h-f.h)>.5?" × "+dzFmt(q.h):"")}).join(" · ");
    if(rest>=DZ_SOBMIN&&f.h>=DZ_SOBMIN)t+=" · sobra "+dzFmt(rest);
    wrapW(t,14.5,maxW).forEach(function(l){L.push(l)});
  });
  return L;
}
function dzpLam(g,pg,P){
  var gr=pg.g,pk=gr.pack,s=pk.sheets[pg.si],sc,dw,dh,x0,y0,availH,txt,col2,rows,textH,leg,sob,df,pt,i;
  dzpCab(g,pg,"Lámina "+(pg.si+1)+" de "+pk.n,dzpMat(gr)+(P.tit?" · "+P.tit:""));
  tx(g,60,142,s.pcs.length+(s.pcs.length===1?" pieza":" piezas")+" · "+s.cuts+" cortes de sierra (≈ "+dzMts(s.len)+" m) · aprovecha "+Math.round(s.use*100)+" % de la lámina",{size:17,jit:0});
  tx(g,60,162,dzSheetTxt(gr).replace(/^l/,"L")+" · "+dzGirar(gr),{size:14.5,fill:RED,op:.9,jit:0});
  /* el texto de abajo se arma primero para saber cuánto le queda al dibujo */
  txt=dzpTiras(pk,s,940);col2=txt.length>5;
  if(col2)txt=dzpTiras(pk,s,462);
  if(txt.length>24){var mas=txt.length-23;txt=txt.slice(0,23);txt.push("… y "+mas+" líneas más: mira el dibujo")}
  rows=col2?Math.ceil(txt.length/2):txt.length;
  sob=s.off.length?wrapW("Sobrantes que sirven en esta lámina: "+s.off.map(function(o){return o.id+" "+dzFmt(o.w)+" × "+dzFmt(o.h)}).join(" · "),14.5,940):[];
  leg=wrapW("Naranja = canto (más grueso: canto grueso) · rayado = sobrante que sirve · rojo punteado = corte a lo largo de la lámina (T1, T2…). Las medidas del dibujo son horizontal × vertical de la lámina; en la lista van como largo × ancho de la pieza.",13,940);
  textH=30+rows*19+sob.length*19+leg.length*17+18;
  availH=Math.max(200,pg.h-182-textH-50);
  sc=Math.min(940/pk.L,availH/pk.W);dw=pk.L*sc;dh=pk.W*sc;
  x0=Math.max(92,(pg.w-dw)/2);y0=182;
  function X(v){return x0+v*sc}
  function Y(v){return y0+v*sc}
  df=el(g,"defs",{});pt=el(df,"pattern",{id:"dzhat",width:8,height:8,patternUnits:"userSpaceOnUse",patternTransform:"rotate(45)"});
  el(pt,"line",{x1:0,y1:0,x2:0,y2:8,stroke:"#b9c0d4","stroke-width":2.4});
  el(g,"rect",{x:f1(x0),y:f1(y0),width:f1(dw),height:f1(dh),fill:"#fff",stroke:"#6b7690","stroke-width":1.8});
  s.off.forEach(function(o){
    var ow=o.w*sc,oh=o.h*sc,fs=dzpFit(o.id,ow-4,oh-2,16,false);
    el(g,"rect",{x:f1(X(o.x)),y:f1(Y(o.y)),width:f1(ow),height:f1(oh),fill:"url(#dzhat)",stroke:"#9aa3b8","stroke-width":.8});
    if(fs>=9){
      el(g,"rect",{x:f1(X(o.x)+ow/2-textW(o.id,fs,false)/2-3),y:f1(Y(o.y)+oh/2-fs*.62),width:f1(textW(o.id,fs,false)+6),height:f1(fs*1.25),rx:2,fill:"#fff","fill-opacity":.85});
      tx(g,X(o.x)+ow/2,Y(o.y)+oh/2+fs*.34,o.id,{size:fs,anchor:"middle",fill:"#55607f",jit:0});
    }
  });
  s.pcs.forEach(function(p,q){
    var px=X(p.x),py=Y(p.y),pw=p.w*sc,ph=p.h*sc,num=p.id!=null?String(p.id):"",dm=dzFmt(p.w)+"×"+dzFmt(p.h),lab="("+num+")",top,bot,lef,rig,cc=p.ct==="g"?"#c2410c":"#e8891c",cw=p.ct==="g"?3:1.8,f2,f1s,f3,ins=3;
    el(g,"rect",{x:f1(px),y:f1(py),width:f1(pw),height:f1(ph),fill:DZP_FILL[(p.id||q)%DZP_FILL.length],stroke:"#4f60b8","stroke-width":1.1});
    /* canto: L1 y L2 son los lados del largo; A1 y A2 los del ancho (con la pieza girada, el largo va de arriba abajo) */
    if(!p.sw){top=p.cl>=1;bot=p.cl>=2;lef=p.ca>=1;rig=p.ca>=2}else{lef=p.cl>=1;rig=p.cl>=2;top=p.ca>=1;bot=p.ca>=2}
    if(top)dzpLn(g,px+ins,py+ins,px+pw-ins,py+ins,cc,cw);
    if(bot)dzpLn(g,px+ins,py+ph-ins,px+pw-ins,py+ph-ins,cc,cw);
    if(lef)dzpLn(g,px+ins,py+ins,px+ins,py+ph-ins,cc,cw);
    if(rig)dzpLn(g,px+pw-ins,py+ins,px+pw-ins,py+ph-ins,cc,cw);
    f2=Math.min(dzpFit(dm,pw-5,(ph-3)/2.3,15,false),dzpFit(lab,pw-5,(ph-3)/2.3,15,true));
    if(f2>=8.5&&num){
      tx(g,px+pw/2,py+ph/2-f2*.12,lab,{size:f2,cls:"hand",anchor:"middle",fill:"#1b2a63",jit:0});
      tx(g,px+pw/2,py+ph/2+f2*1.02,dm,{size:f2,anchor:"middle",fill:"#1b2a63",jit:0});
      return;
    }
    f1s=num?dzpFit(lab,pw-4,ph-2,17,true):0;
    if(f1s>=8){tx(g,px+pw/2,py+ph/2+f1s*.3,lab,{size:f1s,cls:"hand",anchor:"middle",fill:"#1b2a63",jit:0});return}
    f3=dzpFit(dm,pw-4,ph-2,13,false);
    if(f3>=8)tx(g,px+pw/2,py+ph/2+f3*.32,dm,{size:f3,anchor:"middle",fill:"#1b2a63",jit:0});
  });
  /* las tiras: el corte a lo largo de toda la lámina que las separa, y su nombre al lado */
  s.shelves.forEach(function(f,fi){
    var yb=f.y+f.h+pk.k/2;
    tx(g,x0-8,Y(f.y+f.h/2)+5,"T"+(fi+1),{size:14,anchor:"end",fill:RED,jit:0});
    if(f.y+f.h<pk.W-.5)dzpLn(g,x0-5,Y(yb),x0+dw+5,Y(yb),RED,1.2,"6 4");
  });
  /* el orden de corte, escrito */
  var ty=y0+dh+30;
  tx(g,60,ty,"Cómo cortar: primero las tiras a lo largo (T1, T2…); después cada tira a lo ancho, pieza por pieza",{size:17,cls:"hand",fill:RED,jit:0});
  ty+=8;
  for(i=0;i<txt.length;i++){
    var cx=col2&&i>=rows?60+480:60,cy=ty+(col2&&i>=rows?i-rows:i)*19+19;
    tx(g,cx,cy,txt[i],{size:14.5,jit:0});
  }
  ty+=rows*19+22;
  sob.forEach(function(l,q){tx(g,60,ty+q*19,l,{size:14.5,fill:RED,op:.9,jit:0})});
  ty+=sob.length*19+(sob.length?6:0);
  leg.forEach(function(l,q){tx(g,60,ty+q*17,l,{size:13,op:.75,jit:0})});
}

/* ---------- entregarlas al motor del PDF y de la impresión ---------- */
function dzpSrc(G,title){
  var P=dzpBuild(G,title);
  return{total:P.length,size:function(i){return[P[i].w,P[i].h]},draw:function(i,g){dzpDraw(g,P,i)},pages:P};
}
function dzpSig(G,title){
  return cpHash(dzText(title||"",G)+"|"+dzUnit()+"|"+dzpOb()+"|"+dzpFe()+"|"+JSON.stringify(G.groups.map(function(g){return g.pack?[g.pack.n,g.pack.cuts,g.pack.use]:0}))+"|"+dzvSig(G.mue));
}
/* arma el PDF (o devuelve el de la última vez si no cambió nada) */
function dzpBlob(G,title,onProg){
  var sig=dzpSig(G,title),tok;
  if(DZP.blob&&DZP.sig===sig)return Promise.resolve(DZP.blob);
  if(DZP.p&&DZP.sig===sig){DZP.on=onProg;return DZP.p}
  tok=++DZP.tok;DZP.sig=sig;DZP.blob=null;DZP.on=onProg;
  DZP.p=cpFree().then(function(){
    var src=dzpSrc(G,title);
    exporting=true;
    return pdfBlob(function(i,n){if(DZP.tok===tok&&DZP.on)DZP.on(i,n)},function(){return DZP.tok!==tok},src).then(function(b){
      exporting=false;if(DZP.tok===tok)DZP.blob=b;return b;
    },function(err){exporting=false;throw err});
  });
  DZP.p.then(null,function(){if(DZP.tok===tok){DZP.p=null;DZP.sig=""}});
  return DZP.p;
}
function dzpName(title){return simFileName("Despiece "+dzpTit(title),".pdf")}
function dzpSave(G,title,say){
  if(!DL){say("Aquí no se pueden guardar archivos. Usa «Imprimir» y elige guardar como PDF.",true);return}
  say("Preparando el PDF…");
  dzpBlob(G,title,function(i,n){say("Preparando el PDF… hoja "+i+" de "+n)}).then(function(b){
    saveFile(dzpName(title),b,say,"PDF guardado.");
  },function(){say("No se pudo hacer el PDF.",true)});
}
function dzpPrint(G,title,say){
  if(exporting){say("Espera un momento: se está armando otro PDF.",true);return}
  try{buildPrint(dzpSrc(G,title))}catch(_){say("No se pudieron preparar las hojas para imprimir.",true);return}
  try{window.print();say("Se abrió la impresión. Elige tamaño real o 100 %, sin «ajustar a la página».")}
  catch(_){say("Aquí no se puede abrir la impresión: guarda el PDF y mándalo a imprimir desde tus archivos.",true)}
}
/* ¿este aparato deja mandar un PDF con el menú de compartir? */
function dzpShareOk(){
  try{return cpFiles([new File(["x"],"a.pdf",{type:"application/pdf"})])}catch(_){return false}
}
/* el menú de compartir solo se abre desde un toque: el primero arma el PDF y el segundo lo manda */
function dzpShare(G,title,say,btn){
  var f=btn._f;
  if(f&&btn._sig===dzpSig(G,title)){
    var p;try{p=navigator.share({files:[f],title:"Despiece"})}catch(err){p=Promise.reject(err)}
    Promise.resolve(p).then(function(){say("Listo.")},function(err){
      if(err&&err.name==="AbortError")return;
      say("No se pudo abrir el menú de compartir. Usa «PDF» para guardarlo.",true);
    });
    return;
  }
  btn.disabled=true;btn.textContent="Preparando…";say("Preparando el PDF…");
  dzpBlob(G,title,function(i,n){btn.textContent="Hoja "+i+" de "+n}).then(function(b){
    try{btn._f=new File([b],dzpName(title),{type:"application/pdf"});btn._sig=dzpSig(G,title)}catch(_){btn._f=null}
    btn.disabled=false;
    if(btn._f){btn.textContent="Toca para mandarlo";say("El PDF está listo: toca «Toca para mandarlo».")}
    else{btn.textContent="Mandar PDF";say("Este aparato no deja mandar archivos desde aquí. Usa «PDF».",true)}
  },function(){btn.disabled=false;btn.textContent="Mandar PDF";say("No se pudo hacer el PDF.",true)});
}
