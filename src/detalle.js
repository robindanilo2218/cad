/* ================= NIVELES Y HOJAS DE DETALLE DE UN AMBIENTE =================
   Una hoja puede ser un nivel (se dibuja y se cuenta) o el detalle de un ambiente de un nivel: S.hojas[i].det={h: id de la hoja del nivel,
   r: id del cuarto, an: 1 si el nombre se pone solo, g: lo que la hoja tenía dibujado antes (guardado, no se cuenta), v: "d" si se ve eso}.
   La hoja de detalle no tiene piezas propias: su lámina (planta, paredes de frente y materiales) se dibuja sola con lo que hay en el nivel,
   así que lo que se cambie allá sale aquí, y nada se cuenta dos veces. */

var DET_RECORTE=false;       // mientras se dibuja el plano chico de la lámina: sin título, leyenda ni nombre del cuarto
function hidroEs(t){return/^h-/.test(String(t))}     // los símbolos de agua y drenaje
function nivNum(n){var m=/^\s*nivel\s+(-?\d{1,2})\s*$/i.exec(String(n||""));return m?+m[1]:null}
function nivCorto(n){var k=nivNum(n);return k!=null?"N"+k:String(n||"").slice(0,14)}
function detHoja(st){st=st||S;return st&&st.hojas&&st.hojas[st.cur]&&st.hojas[st.cur].det?st.hojas[st.cur]:null}
function detAct(){var hj=detHoja();return hj?hj.det:null}
function hojaEsDet(i,st){st=st||S;return!!(st.hojas&&st.hojas[i]&&st.hojas[i].det)}
/* las hojas que son niveles (lo que se dibuja y se cuenta) */
function nivViews(st){return hojaViews(st).filter(function(v){return!hojaEsDet(v.i,st)})}
/* el índice de la hoja del nivel de un detalle; -1 si ya no está */
function detNivel(d,st){st=st||S;if(!d||!st.hojas)return-1;for(var i=0;i<st.hojas.length;i++)if(st.hojas[i].id===d.h&&!st.hojas[i].det)return i;return-1}
/* corre fn con la hoja i puesta como la de trabajo (sin tocar el plano) y deja todo como estaba */
function detEn(i,fn){
  var keep=S,pw=PW,ph=PH;
  try{S=viewHoja(i,keep);syncSheet();return fn()}finally{S=keep;PW=pw;PH=ph}
}
function detCuartos(i){return hojaViews()[i]?(hojaViews()[i].rooms||[]):[]}
function detCuarto(d){var i=detNivel(d);if(i<0)return null;var r=null;detCuartos(i).forEach(function(x){if(x.id===d.r)r=x});return r}
function detNombre(d){
  var i=detNivel(d),r=detCuarto(d),lv=i<0?"":nivCorto(hojaViews()[i].n);
  return(((r&&r.n)||"Cuarto").slice(0,24)+(lv?" · "+lv:"")).slice(0,40);
}
/* los nombres automáticos siguen al cuarto y al nivel */
function detSync(){
  if(!S.hojas)return;
  S.hojas.forEach(function(hj){
    if(!hj.det||!hj.det.an||detNivel(hj.det)<0||!detCuarto(hj.det))return;
    var n=detNombre(hj.det),otros={},k=n,c=2;
    S.hojas.forEach(function(x){if(x!==hj)otros[x.n]=1});
    while(otros[k])k=(n+" "+(c++)).slice(0,40);
    hj.n=k;
  });
}
function detBuscar(hid,rid){if(!S.hojas)return-1;for(var i=0;i<S.hojas.length;i++){var d=S.hojas[i].det;if(d&&d.h===hid&&d.r===rid)return i}return-1}
/* lleva a la hoja de detalle de ese cuarto; si no hay, la crea junto a su nivel */
function detCrear(rid,hid){
  if(detAct())return false;
  makeMulti();
  var i=S.cur,k;
  if(hid)for(k=0;k<S.hojas.length;k++)if(S.hojas[k].id===hid)i=k;
  if(S.hojas[i].det)return false;
  hid=S.hojas[i].id;
  k=detBuscar(hid,rid);
  if(k>=0){if(k!==S.cur)goHoja(k);return S.hojas[S.cur].n}
  fondoSalir(true);
  var c=blankContent(),hj={id:newId("h"),n:"Detalle",det:{h:hid,r:rid,an:1}},pos=i+1;
  c.txts=[];
  HKEYS.forEach(function(q){hj[q]=c[q]});
  hj.ppm=S.hojas[i].ppm||S.ppm;putSize(hj,S.pw,S.ph);
  while(pos<S.hojas.length&&S.hojas[pos].det&&S.hojas[pos].det.h===hid)pos++;
  S.hojas.splice(pos,0,hj);
  swapTo(S,pos);syncSheet();dropSel();detSync();
  commit();resetObjHist();setTool("select");onChange(true);
  return hj.n;
}
/* la hoja de ahora pasa a ser el detalle de un cuarto; lo que tenía dibujado se guarda aparte */
function detConvertir(hid,rid){
  makeMulti();
  var hj=S.hojas[S.cur],d=hj.det;
  if(hid===hj.id)return false;
  if(d){d.h=hid;d.r=rid;d.an=1}
  else{
    var hay=!!(S.walls.length||S.syms.length||S.wins.length||(S.objs||[]).length||(S.pipes||[]).length||(S.terr||[]).length||S.dims.length||
      S.txts.some(function(t){return!t.ch})),g=null;
    if(hay){g={ppm:S.ppm};HKEYS.forEach(function(q){if(S[q]!==undefined)g[q]=S[q]})}
    var c=blankContent();c.txts=[];
    HKEYS.forEach(function(q){if(c[q]!==undefined)S[q]=c[q];else delete S[q]});
    hj.det={h:hid,r:rid,an:1,n:hj.n};if(g)hj.det.g=g;          // n: cómo se llamaba, para devolvérselo
    /* los detalles de este nivel se quedan sin él: no puede haber detalle de un detalle */
  }
  dropSel();detSync();commit();resetObjHist();setTool("select");onChange(true);
  return true;
}
/* otra vez un nivel: vuelve lo que estaba dibujado */
function detQuitar(){
  var hj=detHoja();if(!hj)return false;
  var g=hj.det.g,antes=hj.det.n;delete hj.det;
  if(g){
    HKEYS.forEach(function(q){if(g[q]!==undefined)S[q]=g[q];else delete S[q]});
    S.nodes=S.nodes||{};S.walls=S.walls||[];S.wins=S.wins||[];S.syms=S.syms||[];S.txts=S.txts||[];S.dims=S.dims||[];
    if(g.ppm>0)S.ppm=g.ppm;
  }else S.txts=blankContent().txts;
  hj.n="";
  hj.n=antes&&!S.hojas.some(function(x){return x.n===antes})?antes:nextHojaName();
  dropSel();commit();resetObjHist();onChange(true);
  return true;
}
function detIr(){
  var d=detAct(),i=detNivel(d);
  if(i<0){toast("El nivel de este detalle ya no está. Elige otro tocando el nombre de la hoja.");return false}
  goHoja(i);return true;
}

/* ---------- la lámina ---------- */
function detAncho(s,w,size,hand){
  var out=[],lin="";
  String(s).split(" ").forEach(function(p){
    var t=lin?lin+" "+p:p;
    if(lin&&textW(t,size,hand)>w){out.push(lin);lin=p}else lin=t;
  });
  if(lin)out.push(lin);
  return out;
}
function detCuenta(list){
  var n={},ord=[];list.forEach(function(k){if(!n[k]){n[k]=0;ord.push(k)}n[k]++});
  return ord.map(function(k){return(n[k]>1?n[k]+" × ":"")+k});
}
var DET_AGUA={inod:"Inodoro: agua fría, drenaje 4″ con ventilación",bide:"Bidé: fría y caliente, drenaje 2″",urin:"Urinal: agua fría, drenaje 2″",
  lava:"Lavamanos: fría y caliente, drenaje 2″",lava2:"Lavamanos doble: fría y caliente, drenaje 2″",vanity:"Mueble con lavamanos: fría y caliente, drenaje 2″",
  duch:"Ducha: fría y caliente, drenaje 2″ y coladera",duchesq:"Ducha: fría y caliente, drenaje 2″ y coladera",tina:"Tina: fría y caliente, drenaje 2″",
  tinaov:"Tina: fría y caliente, drenaje 2″",tinaesq:"Tina: fría y caliente, drenaje 2″",fre:"Lavatrastos: fría y caliente, drenaje 2″ con trampa de grasa",
  lavaplat:"Lavaplatos: agua caliente y drenaje 2″",lav:"Lavadora: agua fría, drenaje 2″",torre:"Torre de lavado: agua fría, drenaje 2″",
  pila:"Pila: agua fría, drenaje 2″",pila2:"Pila: agua fría, drenaje 2″"};
/* todo lo que lleva el cuarto, en renglones: [{t: título} | {s: texto}] (se llama con la hoja del nivel puesta) */
function detDatos(inf){
  var r=inf.r,out=[],cor=inf.cor,dentro=function(x,y){return rmIn(cor,x,y)};
  function tit(t){out.push({t:t})}
  function ln_(s,o){out.push({s:s,o:o})}
  tit("Piso");
  var P=obraPisoCalc(inf);
  if(P){ln_("Cerámica "+obraCm(P.p.l)+" × "+obraCm(P.p.a)+": "+P.n+" piezas"+(P.cajas?", "+P.cajas+" cajas":""));ln_("Pegamento ≈ "+P.pega+" bolsas · sisa ≈ "+P.sisa+" kg")}
  else ln_("Sin cerámica elegida (Ambientes › Piso)",{op:.6});
  tit("Cielo");
  if(r.ex)ln_("Exterior: sin cielo",{op:.6});
  else if(r.cielo){
    var K=obraCieloCalc(inf);
    ln_(r.cielo==="ty"?"Tabla yeso":"Cielo falso "+(r.cielo==="122"?"61 × 122":"61 × 61"));
    obraCieloFilas(K).forEach(function(f){if(f&&parseFloat(String(f[1]).replace("≈",""))>0)ln_(f[0]+": "+f[1])});
  }else ln_("Sin cielo elegido (Ambientes › Cielo)",{op:.6});
  tit("Paredes");
  var M=obraMuros(inf),BP=obraPar();
  if(M.block>.005)ln_("Block: "+rmA(M.block)+" "+rmAU()+" ≈ "+obraBlocksDe(M.block,BP)+" blocks");
  if(M.yeso>.005)ln_("Tabla yeso: "+rmA(M.yeso)+" "+rmAU()+" (dos caras) ≈ "+Math.ceil(M.yeso*2*obraMar()/OBRA_YESO-1e-9)+" planchas");
  if(M.no>.005)ln_("Sin contar: "+rmA(M.no)+" "+rmAU());
  M.ajenas.forEach(function(a){ln_("Compartida, la cuenta "+a.al+": "+rmA(a.m2)+" "+rmAU(),{op:.65})});
  ln_("Pintura: "+rmA(inf.paint)+" "+rmAU()+" con cielo ≈ "+rmGalTxt(rmGal(inf.paint))+" gal ("+rmManos()+" manos)");
  /* puertas y ventanas */
  var ab=[];
  inf.faces.forEach(function(fc){fc.items.forEach(function(it){
    var v=byId(S.wins,it.id);if(!v)return;
    var k=winKind(v);
    ab.push(winKindName(v)+(winArco(v)?" con "+arcoNombre(winArco(v)):"")+" "+lenTextM(it.w)+" × "+lenTextM(winAl(v))+(winHasSill(k)?" ("+(k==="b"?"barra a ":"antepecho ")+lenTextM(winAn(v))+")":""));
  })});
  if(ab.length){tit("Puertas y ventanas");detCuenta(ab).forEach(function(s){ln_(s)})}
  /* electricidad */
  var nm={luz:["luz de techo","luces de techo"],t120:["toma 120 V","tomas 120 V"],t240:["toma 240 V","tomas 240 V"],sw:["interruptor","interruptores"],tab:["tablero","tableros"]},cnt={},ord=[];
  S.syms.forEach(function(s){
    if(s.on===0||!dentro(s.x,s.y)||hidroEs(s.t))return;
    var k=s.t;if(!cnt[k]){cnt[k]=0;ord.push(k)}cnt[k]++;
  });
  tit("Electricidad");
  if(ord.length)ord.forEach(function(k){ln_(nm[k]?cnt[k]+" "+nm[k][cnt[k]===1?0:1]:cnt[k]+" · "+(SYMX[k]?SYMX[k].n:k))});else ln_("Sin luces ni tomas puestas",{op:.6});
  /* agua y drenaje */
  var ag=[],tubo={};
  (S.objs||[]).forEach(function(o){if(!dentro(o.x,o.y))return;if(DET_AGUA[o.t])ag.push(DET_AGUA[o.t]);else if(hidroEs(o.t))ag.push(obName(o))});
  S.syms.forEach(function(s){if(s.on!==0&&hidroEs(s.t)&&dentro(s.x,s.y))ag.push(SYMX[s.t]?SYMX[s.t].n:s.t)});
  (S.pipes||[]).forEach(function(p){
    if(!dentro((p.x1+p.x2)/2,(p.y1+p.y2)/2))return;
    var q=pipeKind(p.k),k=(q?q.lw:p.k)+" "+pipeDiaTxt(p.d);tubo[k]=(tubo[k]||0)+pipeLenPx(p)/S.ppm;
  });
  if(ag.length||Object.keys(tubo).length){
    tit("Agua y drenaje");
    detCuenta(ag).forEach(function(s){ln_(s)});
    Object.keys(tubo).forEach(function(k){ln_("Tubo "+k+": "+lenTextM(tubo[k]))});
  }
  /* muebles */
  var mu=(S.objs||[]).filter(function(o){return dentro(o.x,o.y)&&!hidroEs(o.t)}).map(function(o){return obName(o)});
  if(mu.length){tit("Muebles");ln_(detCuenta(mu).join(", "))}
  return out;
}
function detTabla(g,x,y,w,h,filas){
  var paso=1,i,alto;
  /* si no cabe, se achica la letra */
  for(paso=1;paso>.7;paso-=.06){
    alto=0;
    filas.forEach(function(f){alto+=f.t?23*paso:detAncho(f.s,w,14*paso,false).length*17*paso});
    if(alto<=h)break;
  }
  var yy=y;
  for(i=0;i<filas.length;i++){
    var f=filas[i];
    if(yy>y+h-6){tx(g,x,yy,"… y más (ver la Lista)",{size:12,jit:.2});break}
    if(f.t){yy+=19*paso;tx(g,x,yy,f.t,{size:19*paso,cls:"hand",jit:.3});ln(g,x,yy+4,x+Math.min(w,textW(f.t,19*paso,true)+14),yy+3,INK,1.1,{amp:.3,single:true});yy+=4*paso}
    else detAncho(f.s,w,14*paso,false).forEach(function(s){yy+=17*paso;tx(g,x,yy,s,{size:14*paso,jit:.2,op:(f.o&&f.o.op)||1})});
  }
}
/* la planta del cuarto, recortada y con sus medidas y las letras de cada pared (con la hoja del nivel puesta) */
function detPlanta(g,inf,box,letras){
  var ppm=S.ppm,half=cotaHalf(),bb=rmBB(inf.cor),m=Math.max(half+.28*ppm,22),vx=bb.x0-m,vy=bb.y0-m,vw=bb.x1-bb.x0+2*m,vh=bb.y1-bb.y0+2*m,
      k=Math.min(box.w/vw,box.h/vh),sw=vw*k,sh=vh*k;
  var sv=el(g,"svg",{x:f1(box.x+(box.w-sw)/2),y:f1(box.y),width:f1(sw),height:f1(sh),viewBox:[vx,vy,vw,vh].map(f1).join(" "),"font-family":"'Patrick Hand',Helvetica,Arial,sans-serif",fill:INK,class:"detp"});
  var sink=TXSINK;TXSINK=null;DET_RECORTE=true;
  try{drawPlan(el(sv,"g",{}),false)}finally{TXSINK=sink;DET_RECORTE=false}
  var out=rmInset(inf.cor,-(half+3));
  el(sv,"path",{d:"M"+f1(vx)+" "+f1(vy)+"h"+f1(vw)+"v"+f1(vh)+"h"+f1(-vw)+"Z M"+out.map(function(p){return f1(p[0])+" "+f1(p[1])}).join("L")+"Z","fill-rule":"evenodd",fill:PAPER,"fill-opacity":.93});
  var fs=13/k;
  inf.faces.forEach(function(fc){
    var n=ambNormIn(inf,fc),px=(fc.x1+fc.x2)/2+n[0]*fs*.9,py=(fc.y1+fc.y2)/2+n[1]*fs*.9,a=Math.atan2(fc.y2-fc.y1,fc.x2-fc.x1)*180/Math.PI;
    if(a>90.5||a<-89.5)a+=180;
    el(sv,"text",{x:f1(px),y:f1(py),"text-anchor":"middle","dominant-baseline":"central",transform:"rotate("+f1(a)+" "+f1(px)+" "+f1(py)+")",
      "font-size":f1(fs),fill:dimColHex({}),stroke:PAPER,"stroke-width":f1(fs*.28),"paint-order":"stroke"},lenTextM(fc.len));
  });
  letras.forEach(function(q){
    el(sv,"circle",{cx:f1(q.px),cy:f1(q.py),r:f1(10/k),fill:PAPER,stroke:INK,"stroke-width":f1(1.4/k)});
    el(sv,"text",{x:f1(q.px),y:f1(q.py),"text-anchor":"middle","dominant-baseline":"central","font-size":f1(12.5/k),fill:INK,"font-weight":700},q.l);
  });
}
/* los tramos de pared que se dibujan de frente, con dónde va su letra */
function detParedes(inf){
  var out=[],half=cotaHalf(),ppm=S.ppm,abc="ABCDEFGHIJKL";
  function pon(wid,sg,xa,xb,len,lado,al,interna){
    if(out.length>=8)return;
    var w=wallOf(wid),g=w&&wallGeom(w);if(!g)return;
    var t=(sg>0?(xa+xb)/2:g.L/ppm-(xa+xb)/2)*ppm,px=g.A.x+g.ux*t,py=g.A.y+g.uy*t,s=1;
    if(alzFr(g,px+g.nx*9,py+g.ny*9).d*sg<0)s=-1;
    var d=half+27;
    out.push({l:abc.charAt(out.length),wid:wid,sg:sg,xa:xa,xb:xb,len:len,lado:lado,al:al,interna:interna,px:px+g.nx*s*d,py:py+g.ny*s*d});
  }
  ambCaras(inf).forEach(function(q){pon(q.wid,q.sg,q.xa,q.xb,q.len,q.lado,q.al,false)});
  ambCarasMuro(inf).forEach(function(f){
    var g=f.g,L=g.L/ppm,sg=alzFr(g,(f.x1+f.x2)/2+f.n[0]*6,(f.y1+f.y2)/2+f.n[1]*6).d>0?1:-1;
    pon(f.wid,sg,0,L,Math.hypot(f.x2-f.x1,f.y2-f.y1)/ppm,"","",true);
  });
  return out;
}
/* la cabecera: nombre del cuarto, de qué nivel es y sus medidas */
function detCabeza(g,titulo,sub){
  var sz=44;while(sz>22&&textW(titulo,sz,true)>PW*.55)sz-=2;
  tx(g,36,74,titulo,{size:sz,cls:"hand",jit:.3});
  ln(g,36,84,36+textW(titulo,sz,true)+8,83,INK,2,{amp:.6});
  detAncho(sub,PW*.66,16,false).slice(0,2).forEach(function(s,i){tx(g,36,106+i*18,s,{size:16,jit:.3})});
}
function detPinta(g,d){
  var i=detNivel(d),m=34,land=PW>PH*1.05,top=132,plan,tab,elev,pw_,tw,ph_;
  if(!land){
    ph_=Math.round((PH-top)*.41);
    plan={x:m,y:top,w:Math.round((PW-2*m)*.55),h:ph_};
    tab={x:plan.x+plan.w+18,y:top-12,w:PW-m-(plan.x+plan.w+18),h:ph_+12};
    elev={x:m,y:top+ph_+18,w:PW-2*m,h:PH-(top+ph_+18)-26};
  }else{
    pw_=Math.round((PW-2*m)*.34);tw=Math.round((PW-2*m)*.23);
    plan={x:m,y:top,w:pw_,h:PH-top-26};
    tab={x:plan.x+pw_+14,y:top-12,w:tw,h:PH-top-14};
    elev={x:tab.x+tw+14,y:top,w:PW-m-(tab.x+tw+14),h:PH-top-26};
  }
  var falta=i<0?"El nivel de este detalle ya no está en el plano.":"";
  if(!falta){
    var lv=hojaViews()[i].n;
    falta=detEn(i,function(){
      var inf=null;rmInfos().forEach(function(q){if(q.ok&&!q.dup&&q.r.id===d.r)inf=q});
      if(!inf)return"El cuarto de este detalle ya no está cerrado en «"+lv+"».";
      var rc=ambRect(inf),paredes=detParedes(inf);
      detCabeza(g,inf.r.n||"Cuarto","Detalle de «"+lv+"» · "+(rc?lenTextM(rc.W)+" × "+lenTextM(rc.H)+" · ":"")+rmA(inf.area)+" "+rmAU()+" · alto "+lenTextM(inf.ht)+" · "+fechaCorta());
      detPlanta(g,inf,plan,paredes);
      detTabla(g,tab.x,tab.y,tab.w,tab.h,detDatos(inf));
      var n=paredes.length,cols=n>1?2:1,rows=Math.max(1,Math.ceil(n/cols)),cw=(elev.w-(cols-1)*14)/cols,ch=Math.min(270,elev.h/rows);
      paredes.forEach(function(q,k){
        var x=elev.x+(k%cols)*(cw+14),y=elev.y+Math.floor(k/cols)*ch;
        el(g,"rect",{x:f1(x),y:f1(y),width:f1(cw),height:f1(ch-8),rx:8,fill:"none",stroke:"#c9d2e6","stroke-width":1});
        var cap=q.l+" · "+(q.interna?"Pared interna":"Pared "+AMB_LADO[q.lado])+" · "+lenTextM(q.len)+(q.al?" · con "+q.al:""),cs=14;
        while(cs>10&&textW(cap,cs,false)>cw-16)cs-=1;
        tx(g,x+8,y+18,cap,{size:cs,jit:.2});
        var hh=ch-34;
        if(hh<60||cw<80)return;
        var sv=el(g,"svg",{x:f1(x),y:f1(y+22),width:f1(cw),height:f1(hh),"font-family":"'Patrick Hand',Helvetica,Arial,sans-serif",class:"ambsv detw"});
        alzMini(sv,q.wid,q.sg,Math.round(cw),Math.round(hh),q.xa,q.xb);
      });
      return"";
    });
  }
  if(falta){
    detCabeza(g,"Detalle","Toca el nombre de la hoja (arriba) y elige el nivel y el ambiente.");
    detAncho(falta,PW-80,22,true).forEach(function(s,k){tx(g,40,190+k*28,s,{size:22,cls:"hand",fill:RED})});
  }
}
/* lo que la hoja tenía dibujado antes de ser un detalle: se ve, pero no se toca ni se cuenta */
function detMio(g,d){
  var keep=S,st=shallow(keep);
  HKEYS.forEach(function(q){if(d.g[q]!==undefined)st[q]=d.g[q];else delete st[q]});
  st.nodes=st.nodes||{};st.walls=st.walls||[];st.wins=st.wins||[];st.syms=st.syms||[];st.txts=st.txts||[];st.dims=st.dims||[];
  if(d.g.ppm>0)st.ppm=d.g.ppm;
  delete st.hojas;delete st.cur;
  try{S=st;drawPlan(g,false)}finally{S=keep}
  tx(g,PW/2,30,"Mi dibujo anterior: solo para verlo, no se cuenta",{size:16,fill:RED,anchor:"middle",halo:3});
}
var DETC={sig:"",g:null};
function detLamina(g,screen){
  var d=detAct(),i=detNivel(d),sig="";
  if(screen&&!TXSINK){
    var v=i<0?null:hojaViews()[i],c={};
    if(v)HKEYS.forEach(function(q){c[q]=v[q]});
    sig=JSON.stringify([d,c,v&&v.n,v&&v.ppm,S.par,PW,PH,S.cur,S.hojas.length,S.hojas[S.cur].n,S.txts,S.dims,unKey(),ALZ.dp]);
    if(sig===DETC.sig&&DETC.g){g.appendChild(DETC.g.cloneNode(true));return}
  }
  var w=el(g,"g",{class:"detl"});
  el(w,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
  paperLines(w);
  if(d.v==="d"&&d.g)detMio(w,d);
  else detPinta(w,d);
  S.dims.forEach(function(q){srand(hashStr(q.id));drawDim(w,q)});
  S.txts.forEach(function(t){if(!t.ch)drawText(w,t)});
  drawHojaTag(w);
  if(sig){DETC.sig=sig;DETC.g=w.cloneNode(true)}
}
