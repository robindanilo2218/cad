/* ================= DIAGRAMA UNIFILAR: del transformador a cada circuito =================
   Sale de los mismos cálculos de «Cargas» (calcResult): no se guarda nada aparte, salvo S.par.uf = 0 si no lo quieres en el PDF.
   Una línea baja del transformador por el medidor y la pastilla principal hasta cada tablero; del tablero salen los circuitos, cada uno con su
   pastilla, su cable, su tubo, su carga, su fase y las piezas del plano que lleva (L1–L5, T1–T4…). Lo que «Cargas» marca para revisar sale en rojo.
   En pantalla va en una columna (tocas un circuito y lo editas); en el PDF y al imprimir, el tablero queda al centro, los circuitos a los dos
   lados y, si no caben en una hoja, siguen en la otra (van después de las hojas del plano y antes de la lista). */
var UF_P={
  pant:{cols:1,W:380,top:10,lim:1e9,rx:20,x0:62,sh:58,ph:76,pc:0,rh:60,sy:12,sTx:28,s1:15,s2:12.5,fT:22,fH:12.5,f1:14.5,f2:12.5,f3:12,fb:11.5,bw:38,bh:18,by:16,t1:21,t2:38,t3:54,lx:0,rm:6,hit:true},
  papel:{cols:2,W:850,top:150,lim:1060,rx:56,x0:425,sh:68,ph:76,pc:44,rh:68,sy:50,sTx:32,s1:21,s2:15.5,fT:27,fH:15,f1:17,f2:15,f3:14.5,fb:13,bw:44,bh:21,by:18,t1:23,t2:42,t3:60,lx:92,rm:44,hit:false}
};

/* «L1, L2, L3, S1» → «L1–L3, S1»: los números seguidos de una misma letra se juntan */
function ufCompact(ids,refs){
  var by={},ord=[];
  ids.forEach(function(id){
    var r=refs[id],m;if(!r)return;
    m=/^([A-Za-z]+)(\d+)$/.exec(r);
    if(!m){ord.push({p:r,n:null});return}
    if(!by[m[1]]){by[m[1]]=[];ord.push({p:m[1],n:by[m[1]]})}
    by[m[1]].push(parseInt(m[2],10));
  });
  return ord.map(function(o){
    if(o.n===null)return o.p;
    var a=o.n.slice().sort(function(x,y){return x-y}),out=[],i=0,j;
    while(i<a.length){
      j=i;while(j+1<a.length&&a[j+1]===a[j]+1)j++;
      out.push(j-i>=2?o.p+a[i]+"–"+o.p+a[j]:(j>i?o.p+a[i]+", "+o.p+a[j]:o.p+a[i]));
      i=j+1;
    }
    return out.join(", ");
  }).join(", ");
}
function ufRow0(c,refs){
  var pz=ufCompact(c.ids.filter(function(id){var q=symById(id);return!(q&&LAYBOX[q.t])}),refs);
  return{c:c,name:c.name,amp:c.amps,poles:/^2p/.test(c.brk)?2:1,lv:c.lv||0,
    l1:c.name+" · "+c.label+(c.lv?" · "+c.st:""),
    l2:ctTxt(c)+" · tubo "+c.dia+" · "+calcFmt(c.va)+" VA · "+c.v+" V · fase "+c.ph,
    l3:pz?"Piezas: "+pz:""};
}
/* lo que se dibuja y se copia: la cadena del servicio y, por tablero, su encabezado y sus circuitos */
function ufData(){
  var C=calcResult(),D={ok:!!C.ok,noPanel:!!C.noPanel,C:C,A:null,panels:[],svc:{}};
  if(!C.ok)return D;
  var A=C.aco&&C.aco.ok?C.aco:null,refs=computeRefs(),per={},multi=hojaCount()>1,vs=hojaViews(),mets={},nm=[];
  D.A=A;
  if(A)A.per.forEach(function(q){per[q.pid]=q;if(q.met&&q.met.ref&&!mets[q.met.ref]){mets[q.met.ref]=1;nm.push(q.met.ref)}});
  C.panels.forEach(function(P){
    var q=per[P.id]||null,fd=null,ft;
    if(q&&A)fd={L:q.Lb||0,cab:q.farm?q.cab:A.cab,dia:q.farm?q.dia:A.dia,vd:q.vdB||0,brk:q.farm?q.brk:0,farm:!!q.farm};
    ft=fd&&fd.L>0?acoM(fd.L)+" m del medidor · "+acoNom(fd.cab)+" · tubo "+fd.dia+" · caída "+calcDec(fd.vd,1)+" %"+(fd.farm&&fd.brk?" · pastilla "+fd.brk+" A":""):"sin metros del medidor al tablero";
    D.panels.push({id:P.id,ref:P.ref,nom:multi&&vs[P.h]?vs[P.h].n:"",va:P.va,A:P.A,B:P.B,dif:P.dif,farm:!!(q&&q.farm),fd:fd,
      title:"Tablero "+P.ref+(multi&&vs[P.h]?" · "+vs[P.h].n:"")+(q&&q.farm?" · edificio aparte":""),
      tot:calcFmt(P.va)+" VA · A "+calcFmt(P.A)+" · B "+calcFmt(P.B)+" · dif. "+Math.round(P.dif)+" %",
      ft:ft,rows:P.list.map(function(c){return ufRow0(c,refs)})});
  });
  D.svc.tr={l1:"Transformador (o poste) de la calle",l2:A&&A.ad>0?acoM(A.ad)+" m hasta el medidor · "+acoNom(A.cab)+" de "+A.mat+" · caída "+calcDec(A.vdA,1)+" %":"escribe los metros al medidor (en Cargas)"};
  D.svc.me={l1:nm.length?"Medidor "+nm.join(", "):"Medidor",l2:A&&A.hasMet?"tubo "+A.dia+" del medidor al tablero":"no está en el plano: ponlo para sacar los metros"};
  D.svc.mn={l1:"Principal "+C.main+" A · 2 polos",l2:"demanda "+calcFmt(C.dem)+" VA de "+calcFmt(C.va)+" VA conectados (orientativa)"};
  return D;
}
/* lo mismo en texto, para pegarlo en un mensaje o una nota */
function ufText(D){
  var L=["DIAGRAMA UNIFILAR"];
  if(!D.ok)return L.concat([D.noPanel?"Falta el tablero en el plano.":"Todavía no hay luces ni tomas que cuelguen del tablero."]).join("\n");
  L.push(D.svc.tr.l1+": "+D.svc.tr.l2);
  L.push(D.svc.me.l1+": "+D.svc.me.l2);
  L.push(D.svc.mn.l1+": "+D.svc.mn.l2);
  D.panels.forEach(function(Q){
    L.push("");L.push(Q.title+" · "+Q.tot);
    L.push("  Alimentador: "+Q.ft);
    Q.rows.forEach(function(r){L.push("  "+r.l1+" · "+(r.poles>1?"2P ":"")+r.amp+" A · "+r.l2+(r.l3?" · "+r.l3:""))});
  });
  return L.join("\n");
}

/* ---------- el dibujo: bloques en orden, repartidos en hojas ---------- */
function ufBlocks(D,P){
  var B=[{k:"tr",h:P.sh},{k:"me",h:P.sh},{k:"mn",h:P.sh}];
  D.panels.forEach(function(Q,pi){
    var i;B.push({k:"ph",pi:pi,h:P.ph});
    for(i=0;i<Q.rows.length;i+=P.cols)B.push({k:"cr",pi:pi,i:i,h:P.rh});
  });
  return B;
}
/* lim: hasta dónde llega lo dibujado en una hoja. Una fila que no cabe pasa a la hoja siguiente con el encabezado «(continuación)»;
   un encabezado de tablero nunca se queda solo al final: lo siguen al menos dos filas */
function ufPaginate(B,P,lim){
  var pages=[],pg=null,y=0;
  function nueva(){pg={uni:true,bl:[],end:0};pages.push(pg);y=P.top}
  nueva();
  B.forEach(function(b){
    var need=b.h+(b.k==="ph"?2*P.rh:0);
    if(y+need>lim&&pg.bl.length){
      pg.end=y;nueva();
      if(b.k==="cr"){pg.bl.push({b:{k:"pc",pi:b.pi,h:P.pc},y:y});y+=P.pc}
    }
    pg.bl.push({b:b,y:y});y+=b.h;
  });
  pg.end=y;
  return pages;
}
function ufFit(s,size,maxW){
  s=String(s);
  if(textW(s,size,false)<=maxW)return s;
  while(s.length>1&&textW(s+"…",size,false)>maxW)s=s.slice(0,-1);
  return s+"…";
}
function ufBox(g,x,y,w,hh,col,wd){
  var o={amp:.2,single:true,over:.7};
  ln(g,x,y,x+w,y,col,wd,o);ln(g,x+w,y,x+w,y+hh,col,wd,o);ln(g,x+w,y+hh,x,y+hh,col,wd,o);ln(g,x,y+hh,x,y,col,wd,o);
}
/* un circuito: sale de la barra, pasa por su pastilla y se abre en tres renglones; dir = 1 a la derecha del tablero, -1 a la izquierda */
function ufRow(g,r,dir,y,P){
  var by=y+P.by,xb=P.x0+dir*14,xe=xb+dir*P.bw,xt=xe+dir*8,an=dir>0?"start":"end",
      mw=dir>0?P.W-xt-P.rm:xt-(P.cols>1?P.lx:P.rx+P.sTx),bad=r.lv>0,col=bad?RED:INK,xm=(xb+xe)/2;
  ln(g,P.x0,by,xb,by,INK,1.7,{amp:.3,single:true});
  ufBox(g,Math.min(xb,xe),by-P.bh/2,P.bw,P.bh,RED,bad?2.2:1.5);
  tx(g,xm,by+P.fb*.36,r.amp+" A",{size:P.fb,anchor:"middle",fill:RED,jit:.2});
  if(r.poles>1)tx(g,xm,by-P.bh/2-3,"2P",{size:P.fb-2,anchor:"middle",fill:RED,jit:.2});
  ln(g,xe,by,xt-dir*2,by,INK,1.4,{amp:.25,single:true});
  tx(g,xt,y+P.t1,ufFit(r.l1,P.f1,mw),{size:P.f1,anchor:an,fill:col,jit:.3});
  tx(g,xt,y+P.t2,ufFit(r.l2,P.f2,mw),{size:P.f2,anchor:an,fill:INK,op:.9,jit:.3});
  if(r.l3)tx(g,xt,y+P.t3,ufFit(r.l3,P.f3,mw),{size:P.f3,anchor:an,fill:INK,op:.7,jit:.3});
}
/* una hoja de bloques: la línea de servicio, los encabezados de tablero, las barras y las filas */
function ufDrawPage(g,pg,D,P){
  var rx=P.rx,x0=P.x0,prev=null,lastStub=null,bus={},pk;
  pg.bl.forEach(function(e){
    var b=e.b,y=e.y,cy,top,bot,q,sy;
    if(b.k==="tr"||b.k==="me"||b.k==="mn"){
      cy=y+P.sh/2;
      if(b.k==="tr"){circ(g,rx,cy-5,9,RED,1.8);circ(g,rx,cy+5,9,RED,1.8);top=cy-14;bot=cy+14;ln(g,rx,top-12,rx,top,INK,2.2,{amp:.3,single:true})}
      else if(b.k==="me"){circ(g,rx,cy,12,RED,1.8);tx(g,rx,cy+3.4,"kWh",{size:9,anchor:"middle",fill:RED,jit:.2});top=cy-12;bot=cy+12}
      else{ufBox(g,rx-13,cy-8,26,16,RED,1.8);top=cy-8;bot=cy+8}
      if(prev!==null)ln(g,rx,prev,rx,top,INK,2.2,{amp:.4});
      prev=bot;
      tx(g,rx+P.sTx,cy-3,ufFit(D.svc[b.k].l1,P.s1,P.W-rx-P.sTx-P.rm),{size:P.s1,cls:"hand",fill:INK,jit:.3});
      tx(g,rx+P.sTx,cy+P.s2*.95,ufFit(D.svc[b.k].l2,P.s2,P.W-rx-P.sTx-P.rm),{size:P.s2,fill:INK,op:.85,jit:.3});
    }else if(b.k==="ph"){
      q=D.panels[b.pi];sy=y+P.sy;lastStub=sy;
      ln(g,rx,sy,x0,sy,INK,2.2,{amp:.4});
      el(g,"circle",{cx:rx,cy:sy,r:3,fill:INK});
      bus[b.pi]={t:sy,b:sy};
      if(P.cols===1){
        tx(g,x0+10,sy+18,ufFit(q.title,P.fT,P.W-x0-10-P.rm),{size:P.fT,cls:"hand",fill:RED,jit:.3});
        tx(g,x0+10,sy+36,ufFit(q.tot,P.fH,P.W-x0-10-P.rm),{size:P.fH,fill:INK,op:.9,jit:.3});
        tx(g,x0+10,sy+52,ufFit(q.ft,P.fH,P.W-x0-10-P.rm),{size:P.fH,fill:INK,op:.75,jit:.3});
      }else{
        tx(g,x0+14,sy-12,ufFit(q.title,P.fT,P.W-x0-14-P.rm),{size:P.fT,cls:"hand",fill:RED,jit:.3});
        tx(g,x0+14,sy+9,ufFit(q.tot,P.fH,P.W-x0-14-P.rm),{size:P.fH,fill:INK,op:.9,jit:.3});
        tx(g,rx+P.sTx,sy-8,ufFit(q.ft,P.fH,x0-rx-P.sTx-12),{size:P.fH,fill:INK,op:.8,jit:.3});
      }
    }else if(b.k==="pc"){
      bus[b.pi]={t:y+8,b:y+8};
      tx(g,x0+14,y+28,ufFit("Tablero "+D.panels[b.pi].ref+" (continuación)",P.fT-3,P.W-x0-14-P.rm),{size:P.fT-3,cls:"hand",fill:RED,jit:.3});
    }else if(b.k==="cr"){
      q=D.panels[b.pi];
      ufRow(g,q.rows[b.i],P.cols>1?-1:1,y,P);
      if(P.cols>1&&q.rows[b.i+1])ufRow(g,q.rows[b.i+1],1,y,P);
      if(bus[b.pi])bus[b.pi].b=y+b.h-6;
      if(P.hit)ufHit(g,q.rows[b.i],y,P);
    }
  });
  if(lastStub!==null)ln(g,rx,prev!==null?prev:P.top,rx,lastStub,INK,2.2,{amp:.4});
  for(pk in bus)if(bus.hasOwnProperty(pk))ln(g,x0,bus[pk].t,x0,bus[pk].b,INK,3.6,{amp:.4,over:.6});
}
/* en pantalla, tocar un circuito abre su edición */
function ufHit(g,r,y,P){
  var c=r.c,hr=el(g,"rect",{x:P.x0+6,y:y+1,width:P.W-P.x0-8,height:P.rh-3,fill:"transparent","class":"unhit",tabindex:"0",role:"button","aria-label":"Editar el circuito "+r.name+": "+r.l2});
  function go(){openCirc({first:c.ids[0],back:"uni"})}
  hr.addEventListener("click",go);
  hr.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();go()}});
}
function ufSVG(D){
  var P=UF_P.pant,pg=ufPaginate(ufBlocks(D,P),P,P.lim)[0],H=Math.ceil(pg.end+8),
      svg=el(null,"svg",{viewBox:"0 0 "+P.W+" "+H,"class":"un",role:"group","aria-label":"Diagrama unifilar: del transformador a cada circuito"}),g=el(svg,"g",{});
  el(g,"rect",{x:0,y:0,width:P.W,height:H,fill:PAPER});
  srand(9100);
  ufDrawPage(g,pg,D,P);
  return svg;
}

/* ---------- las hojas del PDF y de la vista de impresión ---------- */
function ufPages(){
  if(S.par.uf===0)return[];
  var D=ufData(),P=UF_P.papel,pgs;
  if(!D.ok)return[];
  pgs=ufPaginate(ufBlocks(D,P),P,P.lim);
  pgs.forEach(function(p,i){p.D=D;p.k=i;p.n=pgs.length});
  return pgs;
}
function ufCount(pages){var n=0;while(pages&&pages[n]&&pages[n].uni)n++;return n}
function ufDrawPaper(g,pg){
  var P=UF_P.papel;
  el(g,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
  paperLines(g);
  srand(7300+pg.k);
  tx(g,108,78,"Diagrama unifilar",{size:46,cls:"hand",jit:.4});
  ln(g,108,90,440,88,INK,2.2,{amp:.9});
  tx(g,108,114,pg.k?"instalación eléctrica · continuación (hoja "+(pg.k+1)+" de "+pg.n+")":"instalación eléctrica · del transformador a cada circuito",{size:15.5});
  ufDrawPage(g,pg,pg.D,P);
  tx(g,PW/2,1082,"Esquema de referencia: sale del plano y de «Cargas». El diseño final lo confirma quien lo firma.",{size:12.5,anchor:"middle",fill:INK,op:.7});
  srand(7400+pg.k);drawListMarks(g);
}
/* abre la vista previa en la primera hoja del diagrama */
function ufVerPdf(){
  var pp=pdfPages();
  VP.i=pp.pages.length&&pp.pages[0].uni?pp.nH:0;
  openVista();
}

/* ---------- pestaña «Unifilar» de la Lista ---------- */
function renderUnifilar(){
  var box=$("uniPage");if(!box)return;
  box.textContent="";
  box.appendChild(h("h1",{text:"Diagrama unifilar"}));
  var D=ufData();
  if(!D.ok){
    box.appendChild(h("p",{class:"ms0",text:D.noPanel?"Pon un tablero en el plano y aquí sale el diagrama: del transformador al tablero y a cada circuito, con su pastilla, su cable y su tubo.":"Todavía no hay luces ni tomas que cuelguen del tablero."}));
    return;
  }
  var msg=h("p",{class:"mmsg"}),ta=h("textarea",{class:"mcopy",readonly:"readonly","aria-label":"Texto para copiar",rows:"6"});ta.hidden=true;
  function say(t,bad){msg.textContent=t;msg.className="mmsg"+(bad?" bad":"")}
  box.appendChild(h("p",{class:"ms0",text:"Del transformador al tablero y a cada circuito, con su pastilla, cable, tubo, carga y fase. Sale solo del plano y de «Cargas»: si cambias algo allá, aquí se actualiza. Toca un circuito para editarlo."}));
  box.appendChild(h("div",{class:"mini-wrap"},[ufSVG(D)]));
  box.appendChild(h("p",{class:"ml",text:"En rojo, lo que «Cargas» marca para revisar. «Piezas» son las del plano: L luces, S interruptores, T tomas, E 240 V, TC tablero; AC, VT y las demás letras son los símbolos de «Más»."}));
  box.appendChild(h("div",{class:"macts"},[
    mkBtn("Imprimir o PDF…","on wide",function(){ufVerPdf()},"Ver las hojas del diagrama tal como saldrán en el papel, imprimirlas o guardar el PDF"),
    mkBtn("Copiar texto","",function(){copyText(ufText(D),ta,say,"Texto copiado. Pégalo en un mensaje o en una nota.")}),
    mkBtn("Cargas","",function(){setListMode("car")},"Ver la carga, la caída de tensión y el tubo de cada circuito")
  ]));
  box.appendChild(msg);box.appendChild(ta);
  var pk=h("input",{type:"checkbox","aria-label":"Poner el diagrama unifilar en el PDF"});pk.checked=S.par.uf!==0;
  pk.addEventListener("change",function(){if(pk.checked)delete S.par.uf;else S.par.uf=0;commit()});
  box.appendChild(h("label",{class:"prpdf"},[pk,"Poner el diagrama en el PDF y al imprimir"]));
  box.appendChild(h("div",{class:"mnotes"},[
    h("div",{text:"Principal: la pastilla orientativa del servicio (la misma de «Cargas»). La acometida usa los metros del transformador al medidor y del medidor al tablero; el cable aguanta la pastilla y no pasa del "+ACO_MAXVD+" % de caída."}),
    h("div",{text:"Cada circuito: la pastilla en el cuadrito rojo (2P si es de 2 polos), el cable y el tubo, la carga supuesta, el voltaje y la fase (A, B o las dos)."}),
    h("div",{text:"Es un esquema de referencia: el diseño final lo confirma quien lo firma."})
  ]));
}
