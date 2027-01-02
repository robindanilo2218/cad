/* ---------- piso cerámico, cielo (falso o tabla yeso) y block: cómo se reparte y cuánto se compra ---------- */
var OBRA_CI=[["61","61 × 61"],["122","61 × 122"],["ty","Tabla yeso"]];
var OBRA_YESO=2.977;   // m² de una plancha de 1.22 × 2.44

function obraMar(){return 1+((S.par&&S.par.mar>=0)?S.par.mar:10)/100}
function obraPar(){var p=(S.par&&S.par.obra)||{};return{blk:p.blk?1:0,bl:p.bl>0?p.bl:39,bh:p.bh>0?p.bh:19,be:p.be>0?p.be:14,bj:p.bj>=0?p.bj:10}}
function obraSet(k,v){if(!S.par.obra||typeof S.par.obra!=="object")S.par.obra={};S.par.obra[k]=v;commit()}
function obraPies(){return/^(ft|in|fi)$/.test(unKey())}
function obraCm(cm){return obraPies()?r1(cm/2.54)+"″":r1(cm)+" cm"}
function obraPoly(inf){
  var bb=rmBB(inf.poly),k=100/S.ppm;
  return{p:inf.poly.map(function(q){return[(q[0]-bb.x0)*k,(q[1]-bb.y0)*k]}),W:(bb.x1-bb.x0)*k,H:(bb.y1-bb.y0)*k,bb:bb,k:k};
}
/* el polígono recortado a un rectángulo */
function obraClip(p,x0,y0,x1,y1){
  [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]].forEach(function(c){
    var ax=c[0],v=c[1],s=c[2],out=[],i,a,b,da,db,t;
    for(i=0;i<p.length;i++){
      a=p[i];b=p[(i+1)%p.length];da=(a[ax]-v)*s;db=(b[ax]-v)*s;
      if(da>=0)out.push(a);
      if((da>0&&db<0)||(da<0&&db>0)){t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
    }
    p=out;
  });
  return p;
}
function obraArea(p){var a=0,i,q;for(i=0;i<p.length;i++){q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return Math.abs(a)/2}
/* dónde arranca la primera pieza (≤0) en un tramo de largo R: «e» desde la esquina, «fin» entera al final, si no centrado sin tiritas */
function obraInicio(R,s,t,modo){
  if(modo==="e")return 0;
  if(modo==="fin"){var f=R-t;return f-Math.ceil(f/s-1e-9)*s}
  var a=(R-t)/2,b=R/2+(s-t)/2;a-=Math.ceil(a/s-1e-9)*s;b-=Math.ceil(b/s-1e-9)*s;
  function corte(o){return o+t>0?Math.min(t,o+t):0}
  return corte(a)>=corte(b)?a:b;
}
/* reparte piezas de l × a (cm) con junta j (mm) */
function obraRepartir(inf,l,a,j,ini){
  var G=obraPoly(inf),g=j/10,sx=l+g,sy=a+g,mx=ini,my=ini,cells=[],full=0,cut=0,x,y,guard=0;
  if(ini==="p"){
    var R=dbRoom(inf),lado=R&&R.door?R.door.lado:"d";
    mx=lado==="l"?"e":lado==="r"?"fin":"c";my=lado==="u"?"e":lado==="d"?"fin":"c";
  }
  var x0=obraInicio(G.W,sx,l,mx),y0=obraInicio(G.H,sy,a,my);
  for(y=y0;y<G.H-.6&&guard<6000;y+=sy)for(x=x0;x<G.W-.6&&guard<6000;x+=sx){
    guard++;
    var c=obraClip(G.p,x,y,x+l,y+a),ar=c.length>2?obraArea(c):0;
    if(ar<6)continue;
    var f=ar>l*a-Math.max(6,(l+a)*.6);
    if(f)full++;else cut++;
    cells.push({p:c,f:f});
  }
  function borde(o,s,t,R){var first=Math.min(t,o+t),n=Math.ceil((R-o)/s-1e-6)-1,last=Math.min(t,R-(o+n*s));return[first,last]}
  return{G:G,cells:cells,full:full,cut:cut,x:borde(x0,sx,l,G.W),y:borde(y0,sy,a,G.H)};
}
function obraPisoDe(r){var p=r&&r.piso;return p&&p.l>=5&&p.a>=5?{l:p.l,a:p.a,j:p.j>=0?p.j:3,ini:p.ini||"c",caja:p.caja>0?p.caja:0}:null}
function obraPisoCalc(inf){
  var p=obraPisoDe(inf.r);if(!p)return null;
  var T=obraRepartir(inf,p.l,p.a,p.j,p.ini),n=Math.ceil((T.full+T.cut)*obraMar()-1e-9),m2=obraArea(T.G.p)/1e4,pm=p.l*p.a/1e4;
  return{p:p,T:T,n:n,m2:m2,cajas:p.caja?Math.ceil(n*pm/p.caja-1e-9):0,pega:Math.ceil(m2*5/20-1e-9),sisa:Math.max(1,Math.ceil((p.l+p.a)*10/(p.l*p.a*100)*8*p.j*1.6*m2*1.2-1e-9))};
}
/* las juntas del piso, para dibujarlas en 3D (en coordenadas de la hoja) */
function obraLineas(inf){
  var C=obraPisoCalc(inf),out=[];
  if(!C||C.T.cells.length>900)return out;
  var k=C.T.G.k,bb=C.T.G.bb;
  C.T.cells.forEach(function(c){c.p.forEach(function(q,i){var w=c.p[(i+1)%c.p.length];out.push([bb.x0+q[0]/k,bb.y0+q[1]/k,bb.x0+w[0]/k,bb.y0+w[1]/k])})});
  return out;
}
/* el dibujo de arriba: el cuarto en cm, con sus puertas */
function obraDib(inf,G,dibuja,lab){
  var m=Math.max(14,Math.max(G.W,G.H)*.05),sv=ambSvg(-m,-m,G.W+2*m,G.H+2*m,lab),R=dbRoom(inf),T=2*cotaHalf()*G.k;
  dibuja(sv);
  el(sv,"polygon",{points:G.p.map(function(q){return f1(q[0])+","+f1(q[1])}).join(" "),fill:"none",stroke:INK,"stroke-width":f1(Math.min(T,m*.8))});
  if(R)R.ab.forEach(function(o){
    if(!o.door)return;
    var a=o.from*100,b=(o.from+o.w)*100,hz=o.lado==="u"||o.lado==="d",c=o.lado==="d"?G.H:o.lado==="r"?G.W:0;
    el(sv,"line",{x1:hz?a:c,y1:hz?c:a,x2:hz?b:c,y2:hz?c:b,stroke:ALZ_C.door,"stroke-width":f1(Math.min(T,m*.8))});
  });
  return sv;
}
function obraTabla(filas){
  var tb=h("table",{class:"rmt obrat"});
  filas.forEach(function(f){if(f)tb.appendChild(h("tr",null,[h("td",{text:f[0]}),h("td",{class:"n",text:String(f[1])})]))});
  return tb;
}
function obraNum(lab,val,fn,aria){
  var i=h("input",{type:"text",inputmode:"decimal",value:val==null||val===""?"":String(Math.round(val*100)/100),"aria-label":aria||lab});
  i.addEventListener("change",function(){var n=parseNum(i.value);fn(n==null?0:n)});
  i.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"){e.preventDefault();i.blur()}});
  return h("label",{class:"f armf"},[lab,i]);
}

/* ---- piso ---- */
function obraPiso(c,inf,paint){
  var r=inf.r,p=obraPisoDe(r),imp=obraPies(),u=imp?2.54:1;
  function set(k,v){
    var room=ambRoom(r.id);if(!room)return;
    var q=obraPisoDe(room)||{l:60,a:60,j:3,ini:"c",caja:0};q[k]=v;if(!q.caja)delete q.caja;room.piso=q;commit();paint();
  }
  var chips=h("div",{class:"sdchips"});
  (imp?[[12,12],[16,16],[18,18],[24,24],[6,24]]:[[30,30],[45,45],[60,60],[20,60],[80,80]]).forEach(function(s){
    var l=s[0]*u,a=s[1]*u,on=p&&Math.abs(p.l-l)<.05&&Math.abs(p.a-a)<.05,b=h("button",{type:"button",class:"sdchip"+(on?" on":""),text:s[0]+" × "+s[1]+(imp?"″":"")});
    b.addEventListener("click",function(){var room=ambRoom(r.id),q=p||{j:3,ini:"c"};room.piso={l:l,a:a,j:q.j,ini:q.ini};if(q.caja)room.piso.caja=q.caja;commit();paint()});chips.appendChild(b);
  });
  c.appendChild(h("p",{class:"sdi",text:"Elige la medida de la cerámica o escríbela en "+(imp?"pulgadas":"cm")+"."}));
  c.appendChild(chips);
  c.appendChild(h("div",{class:"armrow"},[
    obraNum("Ancho ("+(imp?"″":"cm")+")",p?p.l/u:"",function(n){if(n*u>=5&&n*u<=300)set("l",n*u);else toast("Entre "+obraCm(5)+" y "+obraCm(300))},"Ancho de la cerámica"),
    obraNum("Largo ("+(imp?"″":"cm")+")",p?p.a/u:"",function(n){if(n*u>=5&&n*u<=300)set("a",n*u);else toast("Entre "+obraCm(5)+" y "+obraCm(300))},"Largo de la cerámica"),
    obraNum("Junta (mm)",p?p.j:3,function(n){set("j",clamp(n,0,20))},"Junta en milímetros"),
    obraNum("m² por caja",p&&p.caja?p.caja:"",function(n){set("caja",n>0?n:0)},"Metros cuadrados que trae la caja")
  ]));
  if(!p)return;
  c.appendChild(mkSeg("Empezar",[["c","Centrado"],["e","Esquina"],["p","Desde la puerta"]],p.ini,function(v){set("ini",v)},"obraseg"));
  var C=obraPisoCalc(inf),T=C.T;
  c.appendChild(obraDib(inf,T.G,function(sv){
    T.cells.forEach(function(q){el(sv,"polygon",{points:q.p.map(function(z){return f1(z[0])+","+f1(z[1])}).join(" "),fill:q.f?"#f6f1e3":"#ead9b4",stroke:"#9d8f6d","stroke-width":f1(Math.max(.4,p.j/10))})});
  },"Reparto del piso"));
  c.appendChild(h("p",{class:"fine",text:"En café claro las piezas cortadas. Cortes en las orillas: izquierda "+obraCm(T.x[0])+", derecha "+obraCm(T.x[1])+", arriba "+obraCm(T.y[0])+", abajo "+obraCm(T.y[1])+"."}));
  c.appendChild(obraTabla([["Área de piso",rmA(inf.area)+" "+rmAU()],["Piezas enteras",T.full],["Piezas cortadas",T.cut],["Para comprar (con "+Math.round((obraMar()-1)*100)+" % de más)",C.n+" piezas"],
    C.cajas?["Cajas de "+f1(p.caja)+" m²",C.cajas]:null,["Pegamento para cerámica (bolsa de 20 kg)","≈ "+C.pega],["Sisa o boquilla","≈ "+C.sisa+" kg"]]));
  c.appendChild(h("div",{class:"sdrow"},[
    mkBtn("Poner igual en todos","mini",function(){ambList().forEach(function(q){if(!q.r.ex){var x=ambRoom(q.r.id);if(x)x.piso=JSON.parse(JSON.stringify(ambRoom(r.id).piso))}});commit();paint();toast("Misma cerámica en todos los cuartos","Deshacer",function(){undo();paint()})},"Usar esta cerámica en todos los cuartos"),
    mkBtn("Quitar el piso","mini",function(){var x=ambRoom(r.id);delete x.piso;commit();paint()},"No contar piso en este cuarto")
  ]));
  c.appendChild(h("p",{class:"fine",text:"Sale en la Lista, en «Obra: piso, cielo y block», donde le puedes poner precio."}));
}

/* ---- cielo ---- */
function obraCieloCalc(inf,t){
  t=t||inf.r.cielo;if(!t)return null;
  var G=obraPoly(inf),m2=obraArea(G.p)/1e4,per=0,i,a,b,largo=G.W>=G.H,out={t:t,G:G,m2:m2,lineas:[],cells:[]};
  for(i=0;i<G.p.length;i++){a=G.p[i];b=G.p[(i+1)%G.p.length];per+=Math.hypot(b[0]-a[0],b[1]-a[1])}
  out.per=per/100;
  /* largo de una recta (vertical u horizontal) que queda dentro del cuarto */
  function tramos(vert,v){
    var cs=[];
    G.p.forEach(function(p,i){var q=G.p[(i+1)%G.p.length],ax=vert?0:1;if((p[ax]>v)!==(q[ax]>v))cs.push(p[1-ax]+(v-p[ax])*(q[1-ax]-p[1-ax])/(q[ax]-p[ax]))});
    cs.sort(function(x,y){return x-y});var segs=[],k;for(k=0;k+1<cs.length;k+=2)segs.push([cs[k],cs[k+1]]);return segs;
  }
  function lineas(vert,o,paso,tipo){
    var R=vert?G.W:G.H,v,tot=0,n=0;
    for(v=o;v<R-1;v+=paso){if(v<=1)continue;n++;tramos(vert,v).forEach(function(s){tot+=s[1]-s[0];out.lineas.push({v:vert,at:v,a:s[0],b:s[1],t:tipo})})}
    return{m:tot/100,n:n};
  }
  if(t==="ty"){
    var pl=largo?244:122,pa=largo?122:244,x,y;
    for(y=0;y<G.H-1;y+=pa)for(x=0;x<G.W-1;x+=pl){var cl=obraClip(G.p,x,y,x+pl,y+pa);if(cl.length>2&&obraArea(cl)>6)out.cells.push({p:cl,f:obraArea(cl)>pl*pa-200})}
    out.planchas=Math.max(1,Math.ceil(m2*obraMar()/OBRA_YESO-1e-9));
    var om=lineas(largo,61,61,"om");
    out.omega=Math.ceil((om.m+(largo?G.H:G.W)*2/100)/3.05-1e-9);out.ang=Math.ceil(out.per/3.05-1e-9);
    out.torn=out.planchas*32;out.cinta=Math.ceil(m2*1.4);out.masilla=Math.ceil(m2*.9);
    return out;
  }
  /* cielo falso: las vigas principales van a lo largo, cada 1.22 m; los travesaños de 1.22 cada 61 cm; y los de 61 en medio para las planchas de 61 × 61 */
  var corto=largo?G.H:G.W,lng=largo?G.W:G.H,cw=61,cc=t==="122"?122:61,
    oC=obraInicio(corto,cc,cc,"c"),oL=obraInicio(lng,cw,cw,"c"),oM=oC;
  while(oM+122<=1)oM+=122;
  var M=lineas(!largo,oM,122,"m"),X=lineas(largo,oL,cw,"x"),Y=t==="61"?lineas(!largo,oM+61,122,"y"):{m:0};
  for(var v=oC;v<corto-1;v+=cc)for(var w=oL;w<lng-1;w+=cw){
    var c2=largo?obraClip(G.p,w,v,w+cw,v+cc):obraClip(G.p,v,w,v+cc,w+cw);
    if(c2.length>2&&obraArea(c2)>6)out.cells.push({p:c2,f:obraArea(c2)>cw*cc-100});
  }
  out.planchas=out.cells.length;out.principal=Math.ceil(M.m/3.66-1e-9);out.t122=Math.ceil(X.m/1.22-1e-9);out.t61=t==="61"?Math.ceil(Y.m/.61-1e-9):0;
  out.ang=Math.ceil(out.per/3.05-1e-9);out.colg=Math.max(1,Math.ceil(M.m/1.2));
  return out;
}
function obraCieloFilas(C){
  if(C.t==="ty")return[["Planchas de tabla yeso 1.22 × 2.44",C.planchas],["Canal omega de 3.05 m (cada 61 cm)",C.omega],["Ángulo perimetral de 3.05 m",C.ang],["Tornillos para tabla yeso",C.torn],["Cinta para juntas","≈ "+C.cinta+" m"],["Masilla","≈ "+C.masilla+" kg"]];
  return[["Planchas de "+(C.t==="122"?"61 × 122 cm":"61 × 61 cm"),C.planchas],["Viga principal de 3.66 m",C.principal],["Travesaño de 1.22 m",C.t122],C.t==="61"?["Travesaño de 61 cm",C.t61]:null,["Ángulo perimetral de 3.05 m",C.ang],["Colgantes (alambre y clavo)",C.colg]];
}
function obraCielo(c,inf,paint){
  var r=inf.r,t=r.cielo;
  if(r.ex){c.appendChild(h("p",{class:"sdi",text:"Este ambiente está marcado como exterior: no lleva cielo."}));return}
  c.appendChild(mkSeg("Cielo falso",[["no","Sin"],["61","61×61"],["122","61×122"],["ty","Tabla yeso"]],t||"no",function(v){var x=ambRoom(r.id);if(v==="no")delete x.cielo;else x.cielo=v;commit();paint()},"obraseg"));
  if(!t){c.appendChild(h("p",{class:"sdi",text:"Elige un tipo de cielo y sale cómo se reparte y cuánto comprar."}));return}
  var C=obraCieloCalc(inf);
  c.appendChild(obraDib(inf,C.G,function(sv){
    C.cells.forEach(function(q){el(sv,"polygon",{points:q.p.map(function(z){return f1(z[0])+","+f1(z[1])}).join(" "),fill:q.f?"#fbfbf8":"#e8ecf4",stroke:t==="ty"?"#9aa2b4":"none","stroke-width":1.2})});
    if(t!=="ty")C.lineas.forEach(function(s){el(sv,"line",{x1:f1(s.v?s.at:s.a),y1:f1(s.v?s.a:s.at),x2:f1(s.v?s.at:s.b),y2:f1(s.v?s.b:s.at),stroke:s.t==="m"?"#2547d0":"#8a93a8","stroke-width":s.t==="m"?2.4:1.2})});
  },"Reparto del cielo"));
  c.appendChild(h("p",{class:"fine",text:t==="ty"?"Planchas vistas desde arriba; las azuladas van cortadas.":"En azul las vigas principales, en gris los travesaños. Las planchas azuladas van cortadas."}));
  c.appendChild(obraTabla(obraCieloFilas(C)));
  c.appendChild(h("p",{class:"fine",text:"Cantidades aproximadas para "+rmA(inf.area)+" "+rmAU()+". Salen en la Lista, en «Obra»."}));
}

/* ---- block ---- */
function obraMat(w){return w&&(w.mat==="yeso"||w.mat==="no"||w.mat==="madera")?w.mat:"block"}
function obraBlocksDe(m2,P){var cara=(P.bl+P.bj/10)*(P.bh+P.bj/10)/1e4;return Math.ceil(m2/cara*obraMar()-1e-9)}
function obraPegado(n,P){
  var j=P.bj/10,m3=n*((P.bl+j)*P.be*j+P.bh*P.be*j)/1e6*1.3;
  return{m3:m3,cem:Math.ceil(m3*8-1e-9),arena:Math.ceil(m3*1.1*10-1e-9)/10};
}
/* toda la hoja, contando cada pared una sola vez */
function obraBlockCasa(){
  var alt={},def=(S.par&&S.par.ht>0)?S.par.ht:2.6,bl=0,ys=0,yl=0,ym=0,P=obraPar();
  ambList().forEach(function(inf){ambCaras(inf).forEach(function(q){alt[q.wid]=Math.max(alt[q.wid]||0,inf.ht)})});
  S.walls.forEach(function(w){
    var g=wallGeom(w);if(!g)return;
    var mat=obraMat(w);if(mat==="no")return;
    var L=g.L/S.ppm,ht=alt[w.id]||def,a=L*ht;
    S.wins.forEach(function(v){if(v.w!==w.id)return;var s=winSpan(v);if(s)a-=s.len/S.ppm*Math.min(winAl(v),ht)*winLleno(v)});
    a=Math.max(0,a);
    if(mat==="block")bl+=a;else if(mat==="yeso"){ys+=a;yl+=L;ym+=Math.ceil(L/.61-1e-9)+1}   // la de madera se cuenta aparte (madBOM)
  });
  return{m2:bl,n:bl?obraBlocksDe(bl,P):0,yeso:ys,planchas:ys?Math.ceil(ys*2*obraMar()/OBRA_YESO-1e-9):0,postes:ym,canal:yl?Math.ceil(yl*2/3.05-1e-9):0};
}
/* ---- paredes compartidas: entre dos cuartos la pared es una sola y la cuenta solo uno (w.cu: cuál; si no, el primero de los dos) ---- */
function obraDueno(wid,aId,bId){
  var w=wallOf(wid),cu=w&&w.cu;
  if(cu===aId||cu===bId)return cu;
  var L=ambList(),i;
  for(i=0;i<L.length;i++)if(L[i].r.id===aId||L[i].r.id===bId)return L[i].r.id;
  return aId;
}
/* lo que mide el tramo de pared que da al cuarto, sin sus puertas y ventanas (m²) */
function obraNetoTramo(q,ht){
  var w=wallOf(q.wid),g=w&&wallGeom(w);if(!g)return 0;
  var ppm=S.ppm,L=g.L/ppm,a=q.len*ht;
  S.wins.forEach(function(v){
    if(v.w!==q.wid)return;var s=winSpan(v);if(!s)return;
    var t1=s.off/ppm,t2=(s.off+s.len)/ppm,lo=q.sg>0?t1:L-t2,hi=q.sg>0?t2:L-t1;
    a-=Math.max(0,Math.min(hi,q.xb)-Math.max(lo,q.xa))*Math.min(winAl(v),ht)*winLleno(v);
  });
  return Math.max(0,a);
}
/* las paredes de un cuarto repartidas: lo que cuenta él (block, tabla yeso, sin contar) y lo compartido que cuenta el vecino */
function obraMuros(inf){
  var out={block:0,yeso:0,no:0,madera:0,ajenas:[],tramos:[]},por={};
  ambCaras(inf).forEach(function(q){
    var fc=null;inf.faces.forEach(function(f){if(f.i===q.i)fc=f});
    var w=wallOf(q.wid);if(!w)return;
    var mat=obraMat(w),m2=obraNetoTramo(q,fc&&fc.hav>0?fc.hav:inf.ht),otro=q.alId&&q.alId!==inf.r.id?q.alId:null,mio=!otro||obraDueno(q.wid,inf.r.id,otro)===inf.r.id;
    out.tramos.push({q:q,mat:mat,m2:m2,mio:mio,otro:otro});
    if(mio||mat==="no")out[mat]+=m2;
    else{if(por[otro]==null){por[otro]=out.ajenas.length;out.ajenas.push({id:otro,al:q.al,m2:0})}out.ajenas[por[otro]].m2+=m2}
  });
  return out;
}
function obraBlock(c,inf,paint){
  var P=obraPar(),caras=ambCaras(inf),M2=obraMuros(inf),tot=0;
  c.appendChild(h("p",{class:"sdi",text:"De qué es cada pared de este ambiente (se descuentan puertas y ventanas):"}));
  inf.faces.forEach(function(fc){
    var mias=caras.filter(function(q){return q.i===fc.i});
    var w=mias.length?wallOf(mias[0].wid):null;if(!w)return;
    var mat=obraMat(w),mio=0,aj=0,hay=M2.tramos.filter(function(t){return t.q.i===fc.i});
    hay.forEach(function(t){if(t.mio||mat==="no")mio+=t.m2;else aj+=t.m2});
    var n=mat==="block"?obraBlocksDe(mio,P):0;tot+=n;
    var nota=mat==="no"?" · no se cuenta":(aj>.005&&mio<.005?" · la cuenta el otro cuarto":(mat==="block"?" · "+n+" blocks":mat==="madera"?" · de madera (materiales en su frame)":" · "+Math.ceil(mio*2*obraMar()/OBRA_YESO-1e-9)+" planchas (dos caras)"));
    var fila=h("div",{class:"obraw"},[h("b",{text:"Pared "+AMB_LADO[rmSide(fc)]}),h("small",{text:rmA(fc.net)+" "+rmAU()+nota})]);
    fila.appendChild(mkSeg("",[["block","Block"],["yeso","Tabla yeso"],["madera","Madera"],["no","No contar"]],mat,function(v){mias.forEach(function(q){var x=wallOf(q.wid);if(x){if(v==="block")delete x.mat;else x.mat=v}});commit();paint()},"obraseg"));
    if(mat==="yeso")fila.appendChild(mkBtn("Ver frame","mini",function(){frOpen(w.id)},"La estructura y las láminas de esta pared"));
    if(mat==="madera")fila.appendChild(mkBtn("Ver frame","mini",function(){madOpen(w.id)},"El frame de madera, la lista de corte y los materiales"));
    if(mat==="block")fila.appendChild(mkBtn("Capas y acabado","mini",function(){acabOpen(w.id)},"Block, repello, cernido, azulejo y pintura de cada cara"));
    var vistos={};
    if(mat!=="no")hay.forEach(function(t){
      var q=t.q,otro=t.otro;if(!otro||vistos[otro])return;
      vistos[otro]=1;
      var due=obraDueno(q.wid,inf.r.id,otro),yo=inf.r.n||"Cuarto";
      fila.appendChild(mkSeg("Compartida: la cuenta",[[inf.r.id,yo,"La pared compartida la cuenta "+yo],[otro,q.al,"La pared compartida la cuenta "+q.al]],due,function(v){
        hay.forEach(function(z){if(z.otro===otro){var x=wallOf(z.q.wid);if(x)x.cu=v}});commit();paint();
      },"obraseg obracu"));
    });
    c.appendChild(fila);
  });
  c.appendChild(h("p",{class:"sdi",text:"Medida del block (cm) y junta:"}));
  c.appendChild(h("div",{class:"armrow"},[
    obraNum("Largo",P.bl,function(n){if(n>=10&&n<=80){obraSet("bl",n);paint()}},"Largo del block en cm"),
    obraNum("Alto",P.bh,function(n){if(n>=5&&n<=40){obraSet("bh",n);paint()}},"Alto del block en cm"),
    obraNum("Grueso",P.be,function(n){if(n>=5&&n<=40){obraSet("be",n);paint()}},"Grueso del block en cm"),
    obraNum("Junta (mm)",P.bj,function(n){if(n>=0&&n<=30){obraSet("bj",n);paint()}},"Junta en milímetros")
  ]));
  var B=obraBlockCasa(),M=obraPegado(B.n,P);
  c.appendChild(obraTabla([["Le toca a este ambiente",tot+" blocks"],["Toda la hoja (cada pared una vez)",B.n+" blocks · "+rmA(B.m2)+" "+rmAU()],["Cemento para pegarlos (sacos)","≈ "+M.cem],["Arena","≈ "+M.arena+" m³"],B.planchas?["Tabla yeso en paredes",B.planchas+" planchas"]:null]));
  c.appendChild(h("div",{class:"sdrow"},[mkTog("Sumar block y acabados a la Lista",!!P.blk,function(){obraSet("blk",P.blk?0:1);paint()},"Poner el block, el repello, el cernido, el azulejo y la pintura en la Lista de materiales")]));
  c.appendChild(h("p",{class:"fine",text:"Con "+Math.round((obraMar()-1)*100)+" % de desperdicio. Repello, cernido y pintura: en «Capas y acabado». No incluye columnas, soleras ni hierro."}));
}

/* ---- lo que va a la Lista: suma todos los niveles (las hojas de detalle no cuentan) ---- */
function obraBOM(){
  var out=[],P=obraPar(),niv=nivViews(),multi=niv.length>1,keep=S,por=[],usadas={},AC=[];
  var T={m2:0,n:0,yeso:0,planchas:0,postes:0,canal:0};
  try{
    niv.forEach(function(v){
      S=viewHoja(v.i,keep);
      var suf=multi?" · "+v.n:"";
      ambList().forEach(function(inf){
        var r=inf.r,n=(r.n||"Cuarto")+suf,C=obraPisoCalc(inf);
        if(C){
          out.push({k:"obp"+r.id,q:C.cajas?C.cajas+" cajas":C.n+" u",d:"Cerámica "+obraCm(C.p.l)+" × "+obraCm(C.p.a)+" · "+n,r:C.n+" piezas para "+rmA(inf.area)+" "+rmAU()});
          out.push({k:"obg"+r.id,q:String(C.pega),d:"Pegamento para cerámica, bolsa 20 kg · "+n,r:""});
          out.push({k:"obs"+r.id,q:C.sisa+" kg",d:"Sisa o boquilla · "+n,r:""});
        }
        if(r.cielo&&!r.ex){
          var K=obraCieloCalc(inf);
          obraCieloFilas(K).forEach(function(f,i){if(f&&parseFloat(String(f[1]).replace("≈",""))>0)out.push({k:"obc"+i+r.id,q:String(f[1]).replace("≈ ",""),d:f[0]+" · "+n,r:""})});
        }
      });
      if(P.blk){
        var B=obraBlockCasa(),q;
        for(q in T)T[q]+=B[q];
        if(multi&&B.n)por.push(v.n+" "+B.n);
        AC=AC.concat(acabParedes());
      }
      techoBOM().forEach(function(x){
        var k=x.k;while(usadas[k])k+="_"+v.id;usadas[k]=1;
        out.push({k:k,q:x.q,d:x.d+suf,r:x.r});
      });
    });
  }finally{S=keep}
  if(P.blk){
    var M=obraPegado(T.n,P);
    if(T.n){
      out.push({k:"obb",q:String(T.n),d:"Block "+f1(P.bl)+" × "+f1(P.bh)+" × "+f1(P.be)+" cm",r:rmA(T.m2)+" "+rmAU()+" de pared"+(por.length?" · "+por.join(" · "):"")});
      out.push({k:"obbc",q:String(M.cem),d:"Cemento para pegar block (saco)",r:""});
      out.push({k:"obba",q:M.arena+" m³",d:"Arena para pegar block",r:""});
    }
    acabFilasFin(acabSuma(AC)).forEach(function(f){out.push({k:"oba:"+f[1],q:f[0],d:f[1],r:"acabado de las paredes"})});
    if(T.planchas){
      out.push({k:"oby",q:String(T.planchas),d:"Plancha de tabla yeso 1.22 × 2.44 (paredes)",r:rmA(T.yeso)+" "+rmAU()+" de pared, dos caras"});
      out.push({k:"obyp",q:String(T.postes),d:"Poste metálico para tabla yeso",r:"cada 61 cm"});
      out.push({k:"obyc",q:String(T.canal),d:"Canal metálico de 3.05 m (arriba y abajo)",r:""});
    }
  }
  return out.concat(madBOM());
}
