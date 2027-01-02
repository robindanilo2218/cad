/* ================= CÁLCULOS: carga por circuito, caída de tensión, balance de fases y diámetro de tubo =================
   Todo sale de los circuitos del Recorrido (también los que cambiaste a mano): no se guarda nada salvo las potencias
   que cambies (S.cv: tipo de pieza → VA). Son cálculos de referencia: el diseño final lo confirma quien lo firma.
   - Carga: suma de la potencia supuesta de cada pieza del circuito (120 V las pastillas de 1 polo, 240 V las de 2 polos).
   - Pastilla: lo continuo (luces, aire, calentadores, bombas) hasta el 80 %; tomas y estufa hasta el 100 %.
   - Caída de tensión: de la pastilla a la caja más lejana, con la corriente que pasa por cada tramo (2 conductores, cobre).
   - Tubo: PVC cédula 40, hasta el 40 % de relleno con los conductores del circuito. */
var CAL_VA={t120:180,gfci:180,t240:5000,luz:25,apl:25,lin:20,ref:100,emerg:10,humo:5,vent:80,ext:40,ac:2500,ducha:5000,cal:4500,bomba:1200,est:8000};
var CAL_ORD=["luz","apl","lin","ref","emerg","humo","vent","ext","t120","gfci","t240","ac","ducha","cal","bomba","est"];
var CAL_CONT={luz:1,apl:1,lin:1,ref:1,emerg:1,humo:1,vent:1,ext:1,ac:1,ducha:1,cal:1,bomba:1};   // cargas continuas: se limitan al 80 % de la pastilla
var CAL_OHM={"14":10.3,"12":6.5,"10":4.07,"8":2.55,"6":1.61};        // Ω por km, cobre (NEC cap. 9, tabla 8)
var CAL_AMP={"14":15,"12":20,"10":30,"8":40,"6":55};                  // A más grandes de pastilla para ese calibre (THHN, columna de 60 °C)
var CAL_AREA={"14":.0097,"12":.0133,"10":.0211,"8":.0366,"6":.0507}; // pulg² de un conductor THHN
var CAL_CALS=["14","12","10","8","6"];
/* tubo PVC cédula 40: medida, pulg² al 40 % de relleno, clave de la lista de materiales */
var CAL_TUBOS=[["½\"",.114,"tubo"],["¾\"",.203,"tubo34"],["1\"",.333,"tubo1"],["1¼\"",.581,"tubo114"],["1½\"",.794,"tubo112"],["2\"",1.316,"tubo2"]];
var CAL_MAIN=[30,40,50,60,70,80,90,100,125,150,175,200,225,250];
var CAL_MAXVD=3;   // % de caída que se recomienda no pasar

function calcDia(cab,nc){
  var a=(CAL_AREA[cab]||CAL_AREA["12"])*(nc||3);
  for(var i=0;i<CAL_TUBOS.length;i++)if(a<=CAL_TUBOS[i][1]+1e-9)return CAL_TUBOS[i][0];
  return CAL_TUBOS[CAL_TUBOS.length-1][0];
}
function calcVA(t){var v=S.cv&&S.cv[t];return(typeof v==="number"&&v>=0&&v<=100000)?v:(CAL_VA[t]||0)}
/* la de una pieza del plano: un motor trae la suya (sale de sus hp y fases); lo demás, la que supones por tipo */
function calcVAs(s){
  if(motIs(s.t))return motCirc(s).va;
  var d=s.fm&&LZ_T[s.t]&&s.t!=="vent"&&lzData(s);          // una luz con sus vatios escritos cuenta lo que gasta
  return d?Math.max(1,Math.round(d.w/.9)):calcVA(s.t);
}
function calcFmt(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,",")}
function calcDec(n,d){var k=Math.pow(10,d);return(Math.round(n*k)/k).toFixed(d)}
/* calibre más fino que aguanta esa pastilla */
function calcCabPara(amps){for(var i=0;i<CAL_CALS.length;i++)if(CAL_AMP[CAL_CALS[i]]>=amps)return CAL_CALS[i];return "4"}

var _cal={sig:"",res:null};
function calcResult(){
  var k=recSig()+"|"+JSON.stringify(S.cv||0);
  if(_cal.sig!==k||!_cal.res){_cal.res=calcCompute();_cal.sig=k}
  return _cal.res;
}
function calcCompute(){
  var R=recResult(),out={ok:false,noPanel:!!(R&&R.noPanel),circuits:[],panels:[],va:0,dem:0,main:0,tipos:{},malos:0,A:0,B:0};
  if(!R||!R.ok)return out;
  var by={},refs=computeRefs(),views=hojaViews(),pans={},orden=[];
  views.forEach(function(v){v.syms.forEach(function(s){by[s.id]=s})});
  function carga(id){var s=by[id];return s&&s.on!==0?calcVAs(s):0}
  R.circuits.forEach(function(c){
    var v=/^2p/.test(c.brk)?240:120,amps=parseInt(String(c.brk).replace(/^(2p|d)/,""),10)||15,va=0,cont=false,ms=[];
    c.ids.forEach(function(id){
      var s=by[id];if(!s)return;
      if(CAL_VA[s.t]!=null)out.tipos[s.t]=(out.tipos[s.t]||0)+1;
      if(s.on!==0&&motIs(s.t))ms.push(s);
      var q=calcVAs(s);if(q>0){va+=q;if(CAL_CONT[s.t])cont=true}
    });
    var mot=ms.length&&ms.length===c.ids.filter(function(id){return!(by[id]&&LAYBOX[by[id].t])}).length?motGrupo(ms):null;   // un circuito solo de motores se calcula con el Art. 430
    /* el árbol del circuito: de cada caja, de cuál cuelga y cuántos metros; la corriente de un tramo es la de todo lo que queda más allá */
    var kids={},par={},sub={},mine={};
    c.ids.forEach(function(id){mine[id]=1});
    function cg(id){return mine[id]?carga(id):0}      // un circuito que va dentro del tubo de otro pasa por cajas que no son suyas: no cargan su cable
    var srcs={};c.segs.forEach(function(sg){if(sg.a)srcs[sg.a]=1});      // un interruptor de donde sale otro tubo sí está en el camino
    c.segs.forEach(function(sg){if(sg.leaf&&!srcs[sg.b])return;(kids[sg.a]=kids[sg.a]||[]).push(sg.b);par[sg.b]={a:sg.a,m:(sg.m||0)+(sg.fs||0)}});
    function down(id){
      if(sub[id]!==undefined)return sub[id];
      var t=id===""?0:cg(id);
      (kids[id]||[]).forEach(function(q){t+=down(q)});
      return(sub[id]=t);
    }
    var tot=down(""),r1=CAL_OHM[c.cab]||CAL_OHM["12"],trunk=(c.pd||0)+(c.rz||0),worst=null;
    Object.keys(par).forEach(function(id){
      var vd=2*r1/1000*trunk*(tot/v),L=trunk,q=id,d=(c.dm&&c.dm[id])||0;
      while(q!==""&&par[q]){vd+=2*r1/1000*par[q].m*(down(q)/v);L+=par[q].m;q=par[q].a}
      vd+=2*r1/1000*d*(cg(id)/v);L+=d;
      if(!worst||vd>worst.vd+1e-9||(Math.abs(vd-worst.vd)<=1e-9&&L>worst.L))worst={id:id,vd:vd,L:L};
    });
    var vd=worst?worst.vd:0,L=worst?worst.L:trunk,vdp=vd/v*100,I=va/v,pct=amps?I/amps*100:0,lim=cont?.8:1;
    var est=I>amps+1e-9?"sobre":(I>amps*lim+1e-9?"alto":"ok"),msgs=[],sug="";
    /* un motor puede tener pastilla mayor que el cable que aguanta (430.52); ahí lo que cuenta es que el cable aguante el 125 % de su corriente */
    var corto=mot?(motAmp(c.cab)<mot.cond-1e-9):!!(CAL_AMP[c.cab]&&amps>CAL_AMP[c.cab]);
    if(vdp>CAL_MAXVD){
      /* el cable más fino, de los que hay más gruesos que este, con el que ya no pasa del límite */
      for(var i=CAL_ALL.indexOf(c.cab)+1;i<CAL_ALL.length&&!sug;i++)if(vdp*CAL_OHM[CAL_ALL[i]]/r1<=CAL_MAXVD+1e-9)sug=CAL_ALL[i];
    }
    if(est==="sobre")msgs.push("Pasa de la pastilla: "+calcDec(I,1)+" A en una de "+amps+" A. Pasa piezas a otro circuito.");
    else if(est==="alto")msgs.push("Pasa el 80 % de la pastilla en carga continua ("+Math.round(pct)+" %). Conviene repartir las piezas en dos circuitos.");
    if(corto&&mot)msgs.push("El motor pide cable de al menos "+calcDec(mot.cond,1)+" A (el 125 % de su corriente): #"+motCal(mot.cond).cab+" o más grueso (este lleva #"+c.cab+").");
    else if(corto)msgs.push("Una pastilla de "+amps+" A pide cable #"+calcCabPara(amps)+" o más grueso (este lleva #"+c.cab+").");
    if(vdp>CAL_MAXVD)msgs.push("La caída pasa del "+CAL_MAXVD+" %"+(sug?": con cable #"+sug+" baja a "+calcDec(vdp*CAL_OHM[sug]/r1,1)+" %.":": acerca el tablero o parte el circuito."));
    var lv=(est==="sobre"||corto)?2:((est==="alto"||vdp>CAL_MAXVD)?1:0);
    var st=est==="sobre"?"sobrecargado":corto?"cable corto":est==="alto"?"al límite":vdp>CAL_MAXVD?"mucha caída":"bien";
    var q={n:c.n,name:c.name,label:c.label,panel:c.panel,pid:c.pid,h:c.h,kind:c.kind,brk:c.brk,amps:amps,cab:c.cab,ct:c.ct,cn:c.cn,ch:c.ch,v:v,va:va,I:I,pct:pct,cont:cont,est:est,
      vd:vd,vdp:vdp,L:L,far:worst&&worst.id?(refs[worst.id]||""):"",sug:sug,dia:c.dia,nc:c.nc,tubo:c.tubo,sal:c.sal,fix:c.fix,ids:c.ids,
      msgs:msgs,lv:lv,st:st,ph:"",mot:mot};
    out.circuits.push(q);
    if(lv)out.malos++;
    var P=pans[c.pid];
    if(!P){P=pans[c.pid]={id:c.pid,ref:c.panel,h:c.root.ph,A:0,B:0,va:0,list:[]};orden.push(c.pid)}
    P.list.push(q);
  });
  /* fases: las pastillas de 2 polos cargan las dos por igual; las de 1 polo se reparten, las más grandes primero, a la fase con menos carga */
  orden.forEach(function(k){
    var P=pans[k];
    P.list.forEach(function(c){if(c.v===240){P.A+=c.va/2;P.B+=c.va/2;c.ph="A y B"}});
    P.list.filter(function(c){return c.v===120}).sort(function(a,b){return b.va-a.va||a.n-b.n}).forEach(function(c){
      if(P.A<=P.B){P.A+=c.va;c.ph="A"}else{P.B+=c.va;c.ph="B"}
    });
    P.va=P.A+P.B;
    P.dif=Math.max(P.A,P.B)>0?Math.abs(P.A-P.B)/Math.max(P.A,P.B)*100:0;
    out.panels.push(P);out.va+=P.va;out.A+=P.A;out.B+=P.B;
  });
  /* acometida orientativa: los primeros 10 kVA al 100 % y el resto al 40 % (método opcional del NEC para viviendas);
     los tableros marcados «edificio aparte» (granja) se suman por las tablas 220.102 y 220.103 */
  var gr=motGranja(pans,orden,by);
  out.casaVA=gr.casaVA;out.demCasa=gr.casaVA<=10000?gr.casaVA:10000+(gr.casaVA-10000)*.4;
  out.gr=gr.list.length?gr:null;
  out.dem=out.demCasa+(out.gr?out.gr.dem*240:0);
  out.main=CAL_MAIN[CAL_MAIN.length-1];
  for(var j=0;j<CAL_MAIN.length;j++)if(CAL_MAIN[j]>=out.dem/240-1e-9){out.main=CAL_MAIN[j];break}
  out.aco=acoCompute(out,views,refs,pans,orden);
  acoTotales(out);
  out.ok=true;
  return out;
}

/* ---------- textos (los usan la pantalla y el PDF) ---------- */
function calcResumen(C,sinAco){
  var L=[];
  L.push("Carga conectada: "+calcFmt(C.va)+" VA ("+calcDec(C.va/240,1)+" A a 240 V).");
  C.panels.forEach(function(P){
    var hv=hojaCount()>1&&hojaViews()[P.h]?" ("+hojaViews()[P.h].n+")":"";
    L.push((C.panels.length>1?"Tablero "+P.ref+hv+": "+calcFmt(P.va)+" VA · ":"Fases: ")+"A "+calcFmt(P.A)+" VA · B "+calcFmt(P.B)+" VA · diferencia "+Math.round(P.dif)+" %"+(P.dif>20&&P.va>1000?" (mueve alguna carga de fase)":"")+".");
  });
  L.push("Pastilla principal orientativa: "+C.main+" A (demanda "+calcFmt(C.dem)+" VA).");
  if(!sinAco&&C.aco){acoLines(C.aco).forEach(function(t){L.push(t)});C.aco.msgs.forEach(function(t){L.push(t)});C.aco.bad.forEach(function(t){L.push(t)})}
  return L;
}
function calcLinea2(c){
  if(c.mot)return calcFmt(c.va)+" VA · "+calcDec(c.I,1)+" A en marcha · pastilla de "+c.amps+" A · "+c.v+" V · fase "+c.ph;
  return calcFmt(c.va)+" VA · "+calcDec(c.I,1)+" A de "+c.amps+" A ("+Math.round(c.pct)+" %) · "+c.v+" V · fase "+c.ph;
}
function calcLinea3(c){return"Caída "+calcDec(c.vdp,1)+" %"+(c.far?" hasta "+c.far:"")+" ("+calcDec(c.L,0)+" m) · cable "+ctTxt(c)+" · tubo "+c.dia+(c.vdTot!=null?" · total "+calcDec(c.vdTot,1)+" % desde el transformador":"")}

/* ---------- pestaña «Cargas» de la Lista ---------- */
function calcCard(c){
  var b=mkBtn("Editar","mini",function(){openCirc({first:c.ids[0],back:"car"})},"Editar el circuito "+c.name);
  var kids=[h("div",{class:"c1"},[h("b",{text:c.name}),h("span",{class:"cn",text:c.label+(c.fix?" · fijo":"")}),h("span",{class:"st",text:c.st}),b])];
  kids.push(h("div",{class:"c2",text:calcLinea2(c)}));
  kids.push(h("div",{class:"c3",text:calcLinea3(c)}));
  if(c.mot)motLineas(c.mot).forEach(function(m){kids.push(h("div",{class:"c3",text:m}))});
  c.msgs.forEach(function(m){kids.push(h("div",{class:"c4",text:m}))});
  return h("div",{class:"cc lv"+c.lv,"data-n":String(c.n)},kids);
}
function renderCargas(){
  var host=$("carPage");if(!host)return;
  host.textContent="";
  host.appendChild(h("h1",{text:"Cargas"}));
  host.appendChild(h("div",{class:"sub0",text:"carga, caída de tensión y tubo de cada circuito"}));
  var C=calcResult();
  if(!C.ok){
    host.appendChild(h("div",{class:"note",text:C.noPanel?"Pon un tablero en el plano y aquí salen la carga de cada circuito, la caída de tensión y el tubo.":"Todavía no hay luces ni tomas que cuelguen del tablero."}));
    return;
  }
  calcResumen(C,true).forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  host.appendChild(h("div",{class:C.malos?"note cmal":"note",text:C.malos?(C.malos===1?"1 circuito para revisar.":C.malos+" circuitos para revisar.")+" Tócalo en «Editar» para cambiar pastilla, cable o repartir las piezas.":"Todos los circuitos están dentro de los límites."}));
  host.appendChild(h("div",{class:"gap"}));
  acoCard(host,C);
  C.panels.forEach(function(P){
    var hv=hojaCount()>1&&hojaViews()[P.h]?" · "+hojaViews()[P.h].n:"";
    host.appendChild(h("div",{class:"hd",text:"Tablero "+P.ref+hv}));
    P.list.forEach(function(c){host.appendChild(calcCard(c))});
    host.appendChild(h("div",{class:"gap"}));
  });
  /* potencias que se suponen: se pueden cambiar (por ejemplo, el aire de 2 toneladas) */
  host.appendChild(h("div",{class:"hd",text:"Potencia que se supone por pieza"}));
  CAL_ORD.forEach(function(t){
    var n=C.tipos[t];if(!n)return;
    var nm=SYMNAME[t]||t,inp=h("input",{type:"text",inputmode:"numeric","aria-label":"Potencia de "+nm+" en VA","data-t":t});
    inp.value=String(calcVA(t));
    inp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();inp.blur()}});
    inp.addEventListener("change",function(){
      var v=parseNum(inp.value);
      if(v==null||!(v>=0)||v>100000){toast("Escribe una potencia en VA, de 0 a 100000.");inp.value=String(calcVA(t));return}
      calcPonVA(t,Math.round(v));
    });
    var kids=[h("span",{class:"cvn",text:nm+" ×"+n}),inp,h("span",{class:"cvu",text:"VA"})];
    if(calcVA(t)!==CAL_VA[t])kids.push(mkBtn("Volver a "+calcFmt(CAL_VA[t]),"mini",function(){calcPonVA(t,CAL_VA[t])},"Volver a la potencia de "+nm+" de "+CAL_VA[t]+" VA"));
    host.appendChild(h("div",{class:"cvr"},kids));
  });
  host.appendChild(h("div",{class:"gap"}));
  var pk=h("input",{type:"checkbox","aria-label":"Poner los cálculos en el PDF"});pk.checked=S.par.cg!==0;
  pk.addEventListener("change",function(){S.par.cg=pk.checked?1:0;commit()});
  host.appendChild(h("label",{class:"prpdf"},[pk,"Poner estos cálculos en el PDF"]));
  host.appendChild(h("div",{class:"gap"}));
  host.appendChild(h("div",{class:"hd",text:"Cómo se calcula"}));
  [
    "Carga: lo que supones por pieza (arriba). Una toma doble cuenta 180 VA, como pide el NEC.",
    "Pastilla principal: la demanda cuenta los primeros 10 kVA al 100 % y el resto al 40 % (método opcional del NEC para viviendas), entre 240 V.",
    "Pastilla: lo continuo (luces, aire, calentadores, bombas) hasta el 80 %; tomas y estufa hasta el 100 %.",
    "Caída: de la pastilla a la caja más lejana, con la corriente que pasa por cada tramo del tubo. Lo recomendado es no pasar del "+CAL_MAXVD+" %.",
    "Tubo: PVC cédula 40 hasta el 40 % de relleno con fase, neutro (o segunda fase) y tierra del mismo calibre.",
    "Motores: la corriente sale de las tablas 430.248 y 430.250 del NEC; el cable aguanta el 125 %, la pastilla llega hasta el 250 % y, con convertidor de fases, el cable y la pastilla de la red salen del 125 % de la entrada del convertidor (455.6 y 455.7).",
    "Granja: en el tablero de un edificio aparte, marca «Edificio aparte» y escribe sus metros desde el medidor. Su demanda sale de la tabla 220.102 y la de todos los edificios juntos, de la 220.103; la casa se suma aparte.",
    "Acometida: tú escribes los metros del transformador (o poste) al medidor; del medidor al tablero salen del plano, por los ejes y con la diferencia de altura. El cable aguanta la pastilla principal (NEC 310.16, 75 °C) y no pasa del "+ACO_MAXVD+" % de caída; sumada a la del circuito, la total no debe pasar del "+ACO_TOTVD+" %.",
    "Son cálculos de referencia para armar el machote: el diseño final lo confirma quien lo firma."
  ].forEach(function(t){host.appendChild(h("div",{class:"note",text:"- "+t}))});
  host.appendChild(mkBtn("Normas y cálculos (NEC, NFPA)…","mini",openNormas,"Ver las normas que aplica el editor"));
}
function calcPonVA(t,v){
  if(!S.cv)S.cv={};
  if(v===CAL_VA[t])delete S.cv[t];else S.cv[t]=v;
  if(!Object.keys(S.cv).length)delete S.cv;
  commit();
}

/* ---------- sección «E» de la Lista en el PDF ---------- */
function calcItems(){
  var C=calcResult(),it=[];
  if(!C.ok||S.par.cg===0)return it;
  it.push({t:"head",s:"E · Cargas y caídas de tensión"});
  calcResumen(C).forEach(function(t){it.push({t:"note",lines:wrapW(t,15.5,690)})});
  C.panels.forEach(function(P){
    if(C.panels.length>1||hojaCount()>1){
      var hv=hojaCount()>1&&hojaViews()[P.h]?" · "+hojaViews()[P.h].n:"";
      it.push({t:"note",lines:["Tablero "+P.ref+hv]});
    }
    P.list.forEach(function(c){
      var l=[c.name+" · "+c.label+" · "+REC_BRK[c.brk]+" · "+ctTxt(c),calcLinea2(c),calcLinea3(c)];
      if(c.mot)motLineas(c.mot).forEach(function(m){wrapW(m,14.5,640).forEach(function(x){l.push(x)})});
      c.msgs.forEach(function(m){wrapW(m,14.5,640).forEach(function(x){l.push(x)})});
      it.push({t:"car",lines:l,lv:c.lv,st:c.st});
    });
  });
  it.push({t:"note",lines:wrapW("Son cálculos de referencia: carga supuesta por pieza, pastilla al 80 % en lo continuo, caída hasta la caja más lejana y tubo PVC al 40 % de relleno.",14.5,690)});
  return it;
}
