/* ================= ESCALA, ÁNGULO Y COLOR DE LAS COTAS Y MEDIDAS =================
   Detrás del dibujo hay una escala fija (S.ppm píxeles por metro; 75 de entrada) y de ella salen todos los números.
   «Largo» de una pared mueve su punta. «Calibrar» (de una pared) y «Ajustar el dibujo» (de una medida o cota cuyo número
   escrito no es el dibujado) hacen que el dibujo entero crezca o se encoja, desde el primer punto, hasta que esa pieza
   mida lo escrito; o, si se prefiere, que solo cambie la escala (nada se mueve y cambian los números).
   Las cotas y las medidas tienen el mismo ángulo que las paredes: 0° arriba, en el sentido del reloj, del primer punto
   (el de las «1») al segundo, y giran alrededor del primero. */

/* ---------- color de las cotas y medidas ---------- */
var DIMCOLS=[["mo","Morado","#8e24aa"],["tu","Turquesa","#00838f"],["ca","Café","#8a5a2b"],["ng","Negro","#1d2742"],["rj","Rojo","#d3202f"],["az","Azul tinta","#1f2fc2"]];
function dimColRow(k){for(var i=0;i<DIMCOLS.length;i++)if(DIMCOLS[i][0]===k)return DIMCOLS[i];return null}
/* el color de una medida: el suyo, si lo tiene, o el de todas (morado de entrada, para que no se confunda con las paredes, que son azul tinta) */
function dimColKey(d){
  var k=d&&d.col;
  if(!dimColRow(k))k=S&&S.par&&S.par.dcol;
  return dimColRow(k)?k:DIMCOLS[0][0];
}
function dimColHex(d){return dimColRow(dimColKey(d))[2]}
/* el color de todas: cambia el de la hoja y quita los colores propios para que todas queden iguales */
function dimSetDefault(k){
  if(!dimColRow(k))return;
  if(!S.par)S.par={};
  if(k===DIMCOLS[0][0])delete S.par.dcol;else S.par.dcol=k;
  S.dims.forEach(function(d){delete d.col});
  commit();render();renderOverlay();renderInsp();
}
function dimSetColor(d,k){
  if(!dimColRow(k))return;
  d.col=k;commit();render();renderOverlay();renderInsp();
}

/* ---------- lo escrito en una medida, y si es lo dibujado ---------- */
/* el texto de una medida → metros (o null si no es un largo): sin unidad vale la del plano; «libre» y «ext.» no estorban;
   en un plano en metros, un número solo de 30 o más se lee en centímetros */
function dimTextM(s){return unTextM(s,unKey())}
function dimLenPx(d){return Math.hypot(d.x2-d.x1,d.y2-d.y1)}
function dimAngOf(d){return angDir(d.x2-d.x1,d.y2-d.y1)}
function dimStraight(d){return angNorm(Math.round(dimAngOf(d)/90)*90)}
/* medio paso de lo que se muestra, en metros (con dos decimales en metros, 5 mm) */
function dimStep(){return .5*unStepM(unKey(),unDec(),unFr())}
/* ¿el texto dice lo que mide el dibujo? (con el redondeo de lo que se muestra) */
function dimSynced(d){
  if(d.ar)return false;       // la nota de una flecha no es una medida
  var n=dimTextM(d.s);if(n==null)return false;
  return Math.abs(n-dimLenPx(d)/S.ppm)<=dimStep()+.002;
}
/* el texto otra vez según el dibujo, conservando «libre» o «ext.» si lo tenía */
function dimRelabel(d){
  var s=String(d.s||""),suf=/\s+libre\s*$/i.test(s)?" libre":(/\s+ext\.?\s*$/i.test(s)?" ext.":"");
  return lenText(dimLenPx(d))+suf;
}

/* ---------- ángulo y largo de una medida ---------- */
/* dónde queda la punta que se mueve (la segunda, o la primera si se gira desde el 2) */
function dimPlace(d,deg,L){
  var rad=deg*Math.PI/180,sn=Math.sin(rad),cs=Math.cos(rad);
  if(Math.abs(sn)<1e-9)sn=0;if(Math.abs(cs)<1e-9)cs=0;
  var dx=sn*L,dy=-cs*L;
  return angPivot==="b"?{x:d.x2-dx,y:d.y2-dy,end:1}:{x:d.x1+dx,y:d.y1+dy,end:2};
}
function dimSet(d,deg,L){
  var q=dimPlace(d,deg,L);
  if(q.x<2||q.y<2||q.x>PW-2||q.y>PH-2){toast("Con eso la medida se sale de la hoja");return false}
  var was=dimSynced(d),a0=dimAngOf(d);
  if(q.end===1){d.x1=r1(q.x);d.y1=r1(q.y)}else{d.x2=r1(q.x);d.y2=r1(q.y)}
  /* las patitas giran lo mismo que la medida para seguir perpendiculares */
  var da=(deg-a0)*Math.PI/180;
  if(d.st&&d.st.length===2&&Math.abs(da)>1e-9){
    var c=Math.cos(da),s=Math.sin(da);
    d.st=[r1(d.st[0]*c-d.st[1]*s),r1(d.st[0]*s+d.st[1]*c)];
  }
  if(was)d.s=dimRelabel(d);        // si el número era el dibujado, sigue siéndolo
  return true;
}
function setDimAngle(d,deg){var L=dimLenPx(d);return L>=1?dimSet(d,deg,L):false}
function setDimLen(d,m){return dimSet(d,dimAngOf(d),Math.max(6,m*S.ppm))}
function dimApplyAngle(deg){var c=selObj();if(!c||sel.kind!=="dim")return;if(setDimAngle(c,deg))commit();else renderInsp()}
function dimApplyLen(m){var c=selObj();if(!c||sel.kind!=="dim")return;if(setDimLen(c,m))commit();else renderInsp()}
/* los aros del punto 1 y 2, y el largo con el ángulo, de la medida elegida */
function dimMarks(d){
  var k=view.k,L=dimLenPx(d);if(L<1)return;
  var ux=(d.x2-d.x1)/L,uy=(d.y2-d.y1)/L;
  angMarks({A:{x:d.x1,y:d.y1},B:{x:d.x2,y:d.y2},ux:ux,uy:uy});
  pill(gOv,(d.x1+d.x2)/2-uy*(20/k),(d.y1+d.y2)/2+ux*(20/k),lenText(L)+" · "+angTxt(dimAngOf(d))+"°");
}

/* ---------- estirar el dibujo (o solo cambiar la escala) ---------- */
/* crece o se encoge todo lo dibujado f veces, alrededor del punto (cx,cy), que no se mueve.
   keep: los números escritos en las medidas no se tocan (para cambiar la escala del papel: la escala cambia igual que el dibujo y las medidas siguen siendo las mismas) */
function escalarDibujo(f,cx,cy,keep){
  var R=keep?function(v){return Math.round(v*1000)/1000}:r1;     // al cambiar la escala del papel no se pierde precisión: ir y volver deja todo como estaba
  function X(x){return R(cx+(x-cx)*f)}
  function Y(y){return R(cy+(y-cy)*f)}
  var was=S.dims.map(dimSynced);
  Object.keys(S.nodes).forEach(function(k){var n=S.nodes[k];n.x=X(n.x);n.y=Y(n.y)});
  S.syms.forEach(function(s){s.x=X(s.x);s.y=Y(s.y)});
  S.txts.forEach(function(t){if(t.ch)return;t.x=X(t.x);t.y=Y(t.y)});     // los textos de la hoja se quedan
  S.dims.forEach(function(d,i){
    d.x1=X(d.x1);d.y1=Y(d.y1);d.x2=X(d.x2);d.y2=Y(d.y2);
    if(d.st&&d.st.length===2)d.st=[R(d.st[0]*f),R(d.st[1]*f)];
    if(was[i]&&!keep)d.s=dimRelabel(d);
  });
  S.wins.forEach(function(v){v.off=R(v.off*f);v.len=R(v.len*f)});
  rooms().forEach(function(r){r.x=X(r.x);r.y=Y(r.y);if(r.ld)r.ld=[R(r.ld[0]*f),R(r.ld[1]*f)]});
  trPuntos(function(p){return[X(p[0]),Y(p[1])]});
  objsList().forEach(function(o){o.x=X(o.x);o.y=Y(o.y);o.w=R(o.w*f);o.h=R(o.h*f)});
  (S.pipes||[]).forEach(function(q){q.x1=X(q.x1);q.y1=Y(q.y1);q.x2=X(q.x2);q.y2=Y(q.y2)});
  terrScale(X,Y);
  var F=fondoAct();
  if(F&&F.g){F.g.x=R(cx+(F.g.x-cx)*f);F.g.y=R(cy+(F.g.y-cy)*f);F.g.k=Math.round(clamp(F.g.k*f,.005,30)*10000)/10000}
  if(!keep)normWins();      // con keep, paredes y ventanas escalan juntas: siguen siendo válidas y no se redondea nada
}
/* los puntos de los ductos dibujados a mano (S.tr[caja].w), solo de las cajas de esta hoja */
function trPuntos(fn){
  var T=S.tr;if(!T)return;
  S.syms.forEach(function(s){var t=T[s.id];if(t&&t.w)t.w=t.w.map(fn)});
}
/* el papel de ahora, o el más chico (de los de «Hojas y tamaño del papel») que alcance para w × hh, o null si ni el más grande */
function papelPara(w,hh){
  if(w<=PW&&hh<=PH)return{w:PW,h:PH};
  var vert=PH>=PW,i,z,a,b;
  for(var pass=0;pass<2;pass++){
    for(i=0;i<SHEETS.length;i++){
      z=SHEETS[i];
      a=(vert===(pass===0))?z.w:z.h;b=(vert===(pass===0))?z.h:z.w;
      if(a>=PW&&b>=PH&&a>=w&&b>=hh)return{w:a,h:b};
    }
  }
  return null;
}
var CAL_MX=36,CAL_MT=44,CAL_MB=36;    // los mismos márgenes que usa «Traer el dibujo a la hoja»
function calGeoSnap(){return JSON.stringify({nodes:S.nodes,syms:S.syms,txts:S.txts,dims:S.dims,wins:S.wins,rooms:S.rooms,objs:S.objs,pipes:S.pipes,terr:S.terr,fd:S.fd,tr:S.tr,pw:S.pw,ph:S.ph})}
function calGeoBack(j){
  var o=JSON.parse(j);
  S.nodes=o.nodes;S.syms=o.syms;S.txts=o.txts;S.dims=o.dims;S.wins=o.wins;
  if(o.rooms)S.rooms=o.rooms;else delete S.rooms;
  if(o.objs)S.objs=o.objs;else delete S.objs;
  if(o.pipes)S.pipes=o.pipes;else delete S.pipes;
  if(o.terr)S.terr=o.terr;else delete S.terr;
  if(o.fd)S.fd=o.fd;else delete S.fd;
  if(o.tr)S.tr=o.tr;else delete S.tr;
  if(o.pw){S.pw=o.pw;S.ph=o.ph}else{delete S.pw;delete S.ph}
  syncSheet();
}
/* una pieza que dibujada mide Lref (px) debe medir nM (metros).
   Estirando, todo el dibujo se escala desde (cx,cy) con la escala de siempre (el papel crece si no cabe);
   con soloEscala, nada se mueve y cambia la escala del plano (px por metro) */
function ajustarMedida(Lref,nM,cx,cy,soloEscala){
  if(!(Lref>=1)||!(nM>0)){renderInsp();return false}
  var f=nM*S.ppm/Lref,estirar=!soloEscala,why="";
  if(estirar&&(!isFinite(f)||f<.1||f>10)){estirar=false;why="Eso cambiaría el dibujo demasiado, así que solo cambié la escala."}
  if(estirar&&Math.abs(f-1)<2e-4){toast("El dibujo ya mide eso");renderInsp();return true}
  var snap=null;
  if(estirar){
    snap=calGeoSnap();
    escalarDibujo(f,cx,cy);
    var b=planBox(),pap=papelPara((b.x1-b.x0)+2*CAL_MX,(b.y1-b.y0)+CAL_MT+CAL_MB);
    if(!pap){calGeoBack(snap);estirar=false;why="Con esa medida el dibujo no cabe ni en el papel más grande, así que solo cambié la escala."}
    else{
      var dx=0,dy=0;
      if(b.x0<CAL_MX||b.x1>pap.w-CAL_MX)dx=CAL_MX-b.x0;
      if(b.y0<CAL_MT||b.y1>pap.h-CAL_MB)dy=CAL_MT-b.y0;
      var grow=pap.w!==PW||pap.h!==PH;
      if(grow)sheetApply(pap.w,pap.h);
      if(dx||dy)moveAll(r1(dx),r1(dy));
      commit();
      if(grow||dx||dy)goOrigin();
      render();renderOverlay();renderInsp();
      toast("Listo: mide "+lenTextM(nM)+" y el dibujo se "+(f>1?"agrandó":"achicó")+" "+(Math.round(f*100)/100)+" veces"+(grow?" (agrandé el papel)":""),"Deshacer",undo);
      return true;
    }
  }
  /* solo la escala: lo que decía el número dibujado sigue diciéndolo con la escala nueva */
  var was=S.dims.map(dimSynced);
  S.ppm=clamp(Lref/nM,10,400);
  S.dims.forEach(function(d,i){if(was[i])d.s=dimRelabel(d)});
  commit();render();renderOverlay();renderInsp();
  toast(why||("Escala cambiada: ahora mide "+lenTextM(nM)+" y cambiaron los números de todo el plano"),"Deshacer",undo);
  return true;
}
/* ---------- escala de la hoja (1:N) ----------
   100 px del papel son 1 pulgada, así que 1 m del plano a escala 1:N mide 3937 / N px.
   Cada hoja tiene la suya. Cambiarla achica o agranda el dibujo junto con la escala: las medidas no cambian, solo cuánto papel ocupan. */
var ESC_PX=3937,ESC_MIN=10,ESC_MAX=1000;
function escN(){return S.ppm>0?ESC_PX/S.ppm:0}
/* ---------- las escalas del escalímetro ----------
   Un plano nuevo sale a 1:50 (1 m = 2 cm en el papel). Lo guardado a una escala que el escalímetro no trae (las de antes:
   1:52 y 1:36) pasa al abrirlo a la más parecida que sí: las medidas no cambian, solo cuánto papel ocupa el dibujo. */
var ESC_CAL=[20,25,50,75,100,125,200,250,300,400,500,750,1000],ESC_PIES=[12,24,48,96,120,240,480,600],ESC_DEF=3937/50;
function escViejo(){return!!window.__escVieja}          // las pruebas de antes cuentan con 75 px por metro
function escEsCal(ppm){
  var n=ppm>0?3937/ppm:0;
  return ESC_CAL.concat(ESC_PIES).some(function(v){return Math.abs(n-v)<v*.004});
}
function escCerca(ppm){
  var n=3937/ppm,best=50,d=1e9;
  ESC_CAL.forEach(function(v){var q=Math.abs(Math.log(n/v));if(q<d){d=q;best=v}});
  return best;
}
/* la escala de un plano nuevo: la que se pida si es de escalímetro; si no, 1:50 */
function escNueva(ppm){return escViejo()?(ppm>0?ppm:75):(ppm>0&&escEsCal(ppm)?ppm:ESC_DEF)}
/* ¿tiene alguna hoja a una escala que no es de escalímetro? Se mira una sola vez por plano (st.escv) */
function escFalta(st){
  if(!st||st.escv||escViejo())return false;
  return hojaViews(st).some(function(v){return!(st.hojas&&st.hojas[v.i].det)&&v.ppm>0&&!escEsCal(v.ppm)});
}
/* pasa las hojas de st a escala de escalímetro; true si cambió algo. Todos los niveles se mueven igual (gradas y vanos siguen
   uno encima del otro) y, si el dibujo ya no cabe en el papel, el papel crece */
function escAdopta(st){
  var falta=escFalta(st);
  if(!st||escViejo())return false;
  st.escv=1;
  if(!falta)return false;
  /* las paredes conservan su grueso real (dibujadas medían 11 px a la escala de antes), así los m² de cada ambiente no cambian */
  if(!(st.par&&st.par.gw>0))hojaViews(st).some(function(v){
    if((st.hojas&&st.hojas[v.i].det)||!(v.ppm>0)||escEsCal(v.ppm))return false;
    st.par=st.par||{};st.par.gw=Math.round(clamp(WT/v.ppm*100,4,80)*10)/10;return true;
  });
  var prev=S,pw=PW,ph=PH,n=st.hojas?st.hojas.length:1,L=[],U=null,V=null,i;
  function en(i,fn){
    S=viewHoja(i,st);syncSheet();fn();
    if(S!==st){var hj=st.hojas[i];hj.ppm=S.ppm;putSize(hj,PW,PH)}
  }
  function dentro(c){return!c||(c.x0>=2&&c.y0>=2&&c.x1<=PW-2&&c.y1<=PH-2)}
  try{
    for(i=0;i<n;i++)en(i,function(){
      if(!(S.ppm>0)||escEsCal(S.ppm))return;
      if(st.hojas&&st.hojas[i].det){S.ppm=3937/escCerca(S.ppm);return}     // un detalle se arma solo desde su nivel
      var c=hjCaja();L.push({i:i,c:c,ok:dentro(c)});if(c)U=hjUne(U,c);
    });
    var ax=U?(U.x0+U.x1)/2:0,ay=U?U.y0:0;
    L.forEach(function(q){en(q.i,function(){
      var p2=3937/escCerca(S.ppm);
      if(q.c)escalarDibujo(p2/S.ppm,ax,ay,true);
      S.ppm=p2;
    })});
    var fuera=false;
    L.forEach(function(q){en(q.i,function(){var c=hjCaja();if(c)V=hjUne(V,c);if(q.ok&&!dentro(c))fuera=true})});
    if(fuera&&V){
      var p=null;
      L.forEach(function(q){en(q.i,function(){
        if(p)return;
        var dx=V.x1>PW-4?PW-4-V.x1:(V.x0<4?4-V.x0:0),dy=V.y1>PH-4?PH-4-V.y1:0;
        if(V.x1-V.x0<=PW-8&&V.y0+dy>=Math.min(V.y0,hjArriba())&&V.y1+dy<=PH-4)p={w:PW,h:PH,dx:r1(dx),dy:r1(dy)};
        else p=hjPapel(V,PW*PH,hjArriba());
      })});
      if(p)L.forEach(function(q){en(q.i,function(){
        if(p.w!==PW||p.h!==PH)sheetApply(p.w,p.h);
        if(p.dx||p.dy)moveAll(p.dx,p.dy,true);
      })});
    }
  }finally{S=prev;PW=pw;PH=ph;if(prev===st)syncSheet()}
  return true;
}
var ESC_HECHO="";      // lo que falta decir en el aviso de «otro plano», que sale después y taparía este
var ESC_AVISO="Tu plano pasó a 1:50, la escala de tu escalímetro. Las medidas no cambian.";
function escAvisoDe(st){var n=st&&st.ppm>0?Math.round(3937/st.ppm):50;return ESC_AVISO.replace("1:50","1:"+n)}
/* pasa a escala de escalímetro lo que ya estaba guardado. Es un arreglo de la app, no un cambio de la persona: no cuenta como
   trabajo sin copia ni cambia la hora con la que se compara con la nube (at), así una copia más nueva de otro aparato se sigue
   trayendo. «Deshacer» sí lo devuelve */
function escArregla(at){
  try{
    S.escv=0;
    if(!escAdopta(S))return false;
    syncSheet();hist=hist.slice(0,hi+1);hist.push(snapshot());hi=hist.length-1;
    resetObjHist();mosGen++;
    if(at>0)saveLocal(at);
    onChange(false);fitBox(planBox());
    toast(escAvisoDe(S),"Deshacer",undo);
    return true;
  }catch(_){S.escv=1;return false}
}
function escTxt(){var n=escN();return n?"1:"+Math.round(n):"—"}
/* las escalas redondas que se ofrecen: en metros 1:20 a 1:500; en pies y pulgadas las de arquitectura (1/4" = 1' es 1:48) */
function escOpts(){
  var k=unKey();
  if(k==="ft"||k==="fi"||k==="in")return[["1/2\" = 1'",24],["1/4\" = 1'",48],["1/8\" = 1'",96],["1\" = 20'",240],["1\" = 50'",600],["1:50",50],["1:75",75],["1:100",100]];
  return[["1:20",20],["1:25",25],["1:50",50],["1:75",75],["1:100",100],["1:125",125],["1:200",200],["1:250",250],["1:500",500]];
}
/* las que usa «Meter todo en la hoja», de la más grande a la más chica */
function escStd(){
  var k=unKey();
  if(k==="ft"||k==="fi"||k==="in")return[12,24,48,96,120,240,480,600,1000];
  return ESC_CAL;
}
/* el espacio libre de la hoja para el dibujo: sin los márgenes, sin el título de arriba y sin las marcas del cajetín de abajo */
function escLibre(){
  var top=CAL_MT,bot=PH-CAL_MB,z=cjZona(S.cj);
  S.txts.forEach(function(t){if(t.ch&&t.y<PH*.25)top=Math.max(top,Math.ceil(t.y+20))});
  if(terrAny())bot=Math.min(bot,PH-LEG_H-24);      // con terreno el dibujo ocupa casi toda la hoja: que no quede encima de la leyenda y las notas de abajo
  if(z)bot=Math.min(bot,z.y0-8);
  return{x0:CAL_MX,y0:top,x1:PW-CAL_MX,y1:bot};
}
/* pone la hoja a escala 1:N. El dibujo se achica o se agranda con ella, pegado a su esquina de arriba a la izquierda.
   fit: además lo acomoda en el espacio libre (centrado a lo ancho, debajo del título).
   Si al agrandar ya no cabe, el papel crece al más chico que alcance; si ni el más grande alcanza, no se cambia nada. */
function escApply(N,fit){
  if(!(N>=ESC_MIN&&N<=ESC_MAX))return{ok:false,msg:"Escribe una escala entre 1:"+ESC_MIN+" y 1:"+ESC_MAX+"."};
  var ppm0=S.ppm,ppm2=ESC_PX/N,f=ppm2/ppm0,b=planBox(),vac=!!b.vacio;
  if(Math.abs(f-1)<2e-4&&!fit)return{ok:true,same:true};
  var snap=calGeoSnap(),grow=false,dx=0,dy=0;
  if(!vac)escalarDibujo(f,b.x0,b.y0,true);
  S.ppm=ppm2;
  if(!vac){
    var nb=planBox(),w=nb.x1-nb.x0,hh=nb.y1-nb.y0,pap=papelPara(w+2*CAL_MX,hh+CAL_MT+CAL_MB);
    if(!pap){calGeoBack(snap);S.ppm=ppm0;return{ok:false,msg:"A 1:"+N+" el dibujo no cabe ni en el papel más grande. Prueba con una escala más chica."}}
    if(pap.w!==PW||pap.h!==PH){sheetApply(pap.w,pap.h);grow=true}
    if(fit){var L=escLibre();dx=L.x0+Math.max(0,(L.x1-L.x0-w)/2)-nb.x0;dy=L.y0-nb.y0}
    else{
      if(nb.x0<CAL_MX||nb.x1>PW-CAL_MX)dx=CAL_MX-nb.x0;
      if(nb.y0<CAL_MT||nb.y1>PH-CAL_MB)dy=CAL_MT-nb.y0;
    }
    if(dx||dy)moveAll(dx,dy,true);
  }
  commit();
  return{ok:true,f:f,grow:grow,vac:vac};
}
/* la escala más grande de las redondas con la que todo lo dibujado cabe en la hoja */
function escFit(){
  var b=planBox();
  if(b.vacio)return{ok:false,msg:"Todavía no hay nada dibujado en esta hoja."};
  var L=escLibre(),std=escStd(),pick=0,i,nb;
  for(i=0;i<std.length;i++){
    nb=planBox((ESC_PX/std[i])/S.ppm,b.x0,b.y0);
    if(nb.x1-nb.x0<=L.x1-L.x0&&nb.y1-nb.y0<=L.y1-L.y0){pick=std[i];break}
  }
  if(!pick)return{ok:false,msg:"El dibujo no cabe en esta hoja ni a 1:"+std[std.length-1]+". Agranda el papel y vuelve a probar."};
  var r=escApply(pick,true);r.N=pick;return r;
}

/* «Calibrar» de una pared */
var CALKEY=KEY+"-calmodo",calibMd=null;
function calibModo(){
  if(calibMd==null){try{calibMd=localStorage.getItem(CALKEY)}catch(_){}if(calibMd!=="s")calibMd="e"}
  return calibMd;
}
function calibSetModo(m){calibMd=m;try{localStorage.setItem(CALKEY,m)}catch(_){}}
function calibWall(w,n){
  var g=wallGeom(w);if(!g||!(n>0)){renderInsp();return false}
  var P=angPivot==="b"?g.B:g.A;
  return ajustarMedida(g.L,n,P.x,P.y,calibModo()==="s");
}
function calibModoRow(){
  var m=calibModo();
  return h("div",{class:"cmodo"},[
    h("span",{class:"lb",text:"Al calibrar"}),
    mkBtn("Estirar el dibujo","mini"+(m!=="s"?" on":""),function(){calibSetModo("e");renderInsp()},"El dibujo entero crece o se encoge hasta que esta pared mida lo que escribas"),
    mkBtn("Solo la escala","mini"+(m==="s"?" on":""),function(){calibSetModo("s");renderInsp()},"No se mueve nada: solo cambian los números de todo el plano")
  ]);
}
/* «Ajustar el dibujo» de una medida: ella debe medir lo escrito */
function dimAjustarDibujo(){
  var c=selObj();if(!c||sel.kind!=="dim")return;
  var n=dimTextM(c.s),L=dimLenPx(c);
  if(n==null||!(n>0)){toast("Escribe un largo en la medida, por ejemplo "+unEjemplo());return}
  if(L<3){toast("La medida es muy corta para ajustar el dibujo");return}
  var P=angPivot==="b"?{x:c.x2,y:c.y2}:{x:c.x1,y:c.y1};
  ajustarMedida(L,n,P.x,P.y,false);
}
/* muestra u oculta «Ajustar el dibujo» mientras se escribe, sin rehacer la barra */
function dimAjustarSync(){
  var b=inspRefs.dajust,c=selObj();
  if(!b||!c||sel.kind!=="dim")return;
  var n=dimTextM(c.s),ok=n!=null&&n>0&&dimLenPx(c)>=3&&!dimSynced(c);
  b.hidden=!ok;
  if(ok)b.textContent="Ajustar el dibujo a "+lenTextM(n);
}

/* ---------- la barra de una cota o medida ---------- */
function dimInspector(box,o){
  var di=h("input",{type:"text",class:"wide","aria-label":"Texto de la medida"});di.value=o.s;inspRefs.text=di;
  di.addEventListener("input",function(){var c=selObj();if(c){c.s=di.value;schedule();dimAjustarSync()}});
  di.addEventListener("change",function(){commit()});
  di.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();di.blur()}});
  box.appendChild(di);
  box.appendChild(mkBtn("Medir","",function(){var c=selObj();if(c){c.s=dimRelabel(c);commit()}},"Poner en el texto lo que mide el dibujo"));
  var cu=czDimCuarto(o);     // si es el ancho o el largo de un ambiente, aquí mismo se le cambia
  if(cu){
    var cm=mkNum(fmtM(cu.m*S.ppm),function(n){czMedida(cu,n)},(cu.eje==="w"?"Ancho":"Largo")+" por dentro de «"+cu.n+"»: corre la pared","len");
    cm.setAttribute("data-cuarto",cu.id);
    box.appendChild(h("label",{class:"f dimcuarto"},[(cu.eje==="w"?"Ancho":"Largo")+" de «"+cu.n+"» ("+unAb()+")",cm]));
  }
  inspRefs.dlen=mkNum(fmtM(dimLenPx(o)),function(n){dimApplyLen(n)},"Largo de la medida en "+unName(),"len");
  box.appendChild(h("label",{class:"f"},["Largo ("+unAb()+")",inspRefs.dlen]));
  var a0=dimAngOf(o);
  inspRefs.dang=mkNum(angTxt(a0),function(n){dimApplyAngle(n)},"Ángulo de la medida en grados, de 0 (arriba) a 360 en el sentido del reloj","ang");
  box.appendChild(h("label",{class:"f"},["Ángulo (°)",inspRefs.dang]));
  if(angOff(a0)>.05)box.appendChild(mkBtn("Enderezar","",function(){var c=selObj();if(c)dimApplyAngle(dimStraight(c))},"Dejar la medida en el ángulo recto más cercano"));
  inspRefs.dajust=mkBtn("Ajustar el dibujo","on",dimAjustarDibujo,"El dibujo entero crece o se encoge hasta que esta medida mida lo que escribiste");
  box.appendChild(inspRefs.dajust);
  dimAjustarSync();
  box.appendChild(mkBtn("A−","sq",function(){var c=selObj();if(c){c.sz=Math.max(9,(c.sz||16)-2);commit()}},"Número más chico"));
  box.appendChild(mkBtn("A+","sq",function(){var c=selObj();if(c){c.sz=Math.min(48,(c.sz||16)+2);commit()}},"Número más grande"));
  box.appendChild(mkSeg("Mueve desde el punto",[["a","1","Se mueve desde la primera punta de la medida"],["b","2","Se mueve desde la segunda punta de la medida"]],angPivot==="b"?"b":"a",function(v){angPivot=v;renderOverlay();renderInsp()}));
  var cr=h("div",{class:"dcols"},[h("span",{class:"lb",text:"Color"})]),cur=dimColKey(o);
  DIMCOLS.forEach(function(c){
    var b=mkBtn("","sw"+(cur===c[0]?" on":""),function(){var q=selObj();if(q&&sel.kind==="dim")dimSetColor(q,c[0])},"Color "+c[1].toLowerCase());
    b.style.background=c[2];cr.appendChild(b);
  });
  box.appendChild(cr);
  box.appendChild(mkBtn("Duplicar","",dupSel,"Hacer una copia de esta medida"));
  box.appendChild(adjToggle());
  box.appendChild(mkBtn("Borrar","red",deleteSel));
  box.appendChild(h("div",{class:"ti",style:"font-weight:400;font-size:12.5px;color:#667089;flex-basis:100%"},
    ["El número es una nota: puedes escribir lo que quieras. Si escribes un largo distinto al dibujado, «Ajustar el dibujo» agranda o achica todo hasta que esta medida mida eso. «Largo» y «Ángulo» mueven la punta 2 desde la punta 1. El color de todas está en ⋯ › Ajustes."]));
}
