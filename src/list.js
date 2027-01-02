/* ================= LISTA DE MATERIALES: cálculo, vista en pantalla y hoja para PDF ================= */
function joinY(a){return a.length<2?(a[0]||""):a.slice(0,-1).join(", ")+" y "+a[a.length-1]}
function up10(x){return Math.ceil(x/10-1e-9)*10}

function computeBOM(){
  var refs=computeRefs();
  var all=allSyms(),on=all.filter(function(s){return s.on!==0}),off=all.filter(function(s){return s.on===0});
  var c={t120:0,t240:0,luz:0,sw:0,tab:0};on.forEach(function(s){c[s.t]=(c[s.t]||0)+1});
  /* símbolos extra (aire acondicionado y otros): según su ficha en SYMX suman cajas, cables y pastillas */
  var X={R:0,C:0,O:0,plate:0,sal:0,low:0,n:0,cab:{},brk:{}},xs=[];
  XSYM_ORDER.forEach(function(t){
    var n=c[t]||0,sp=SYMX[t];if(!n)return;
    xs.push(t);X.n+=n;
    if(sp.box==="R"||sp.box==="C"||sp.box==="O")X[sp.box]+=n;
    if(sp.plate)X.plate+=n;
    if(sp.sal)X.sal+=n;else if(sp.cab)X.low+=n;
    if(sp.cab)X.cab[sp.cab]=(X.cab[sp.cab]||0)+n;
    if(sp.brk)X.brk[sp.brk]=(X.brk[sp.brk]||0)+n;
  });
  var salidas=c.t120+c.t240+c.luz+c.sw+X.sal,rutas=salidas+X.low;
  var m=S.par.m,mar=1+S.par.mar/100,tl=tuboL(),tlt=tuboLTxt();   // tl: largo de cada pieza de tubo (m)
  /* recorrido real (si hay tablero y se eligió usarlo): metros de tubo y cable salen del dibujo, no de «m por salida» */
  var RR=recResult(),useR=!!(RR&&RR.ok&&RR.P.use);
  function rng(t){var l=on.filter(function(s){return s.t===t});if(!l.length)return"";var a=refs[l[0].id],b=refs[l[l.length-1].id];return l.length>1?a+"–"+b:a}
  var A=[],Bq=[],Cq=[],D=[];
  function alt(ts){return alturaTxt(on.filter(function(s){return ts.indexOf(s.t)>=0}))}
  /* las luces salen por sus vatios: cuántas de cuántos (luz.js); las sin datos, en su renglón de siempre */
  function refsDe(l){                                   // «L1–L3, L5»
    var out=[],ini=null,fin=null,n=null;
    function cierra(){if(ini!=null)out.push(ini===fin?ini:ini+"–"+fin)}
    l.forEach(function(s){var m=/^(\D*)(\d+)$/.exec(refs[s.id]||""),k=m?+m[2]:null;if(ini!=null&&k!=null&&n!=null&&k===n+1)fin=refs[s.id];else{cierra();ini=fin=refs[s.id]}n=k});
    cierra();return out.join(", ");
  }
  function luces(t,base){
    lzFilas(on.filter(function(s){return s.t===t})).forEach(function(g){
      A.push({k:t+g.k,q:String(g.l.length),d:g.d?base.replace(/ \(.*\)$/,"")+" · "+lzDesc(g.d):base,r:refsDe(g.l),a:alturaTxt(g.l)});
    });
  }
  if(c.t120)A.push({k:"t120",q:String(c.t120),d:"Tomacorriente doble con tierra, 15 A / 125 V",r:rng("t120"),a:alt(["t120"])});
  if(c.t240)A.push({k:"t240",q:String(c.t240),d:"Tomacorriente 240 V con tierra, 30 A",r:rng("t240"),a:alt(["t240"])});
  if(c.sw)A.push({k:"sw",q:String(c.sw),d:"Interruptor sencillo, 15 A",r:rng("sw"),a:alt(["sw"])});
  if(c.luz)luces("luz","Luminaria de techo (plafón LED o portalámpara + foco)");
  xs.forEach(function(t){
    if(LZ_T[t]&&on.some(function(s){return s.t===t&&s.fm}))luces(t,SYMX[t].bd);else A.push({k:t,q:String(c[t]),d:SYMX[t].bd,r:rng(t),a:alt([t])});
  });
  function xbox(b){return xs.filter(function(t){return SYMX[t].box===b})}
  var nR=c.t120+c.sw+X.R;
  if(nR){
    var pr=[];if(c.t120)pr.push(c.t120+" tomas");if(c.sw)pr.push(c.sw+" interr.");if(X.R)pr.push(X.R+" especiales");
    A.push({k:"cajaR",q:String(nR),d:"Caja rectangular 2x4\"",r:pr.join(" + "),a:alt(["t120","sw"].concat(xbox("R")))});
  }
  var nC=c.t240+X.C;
  if(nC)A.push({k:"cajaC",q:String(nC),d:"Caja cuadrada 4x4\"",r:c.t240?(X.C?"tomas 240 V y equipos":"tomas 240 V"):"equipos",a:alt(["t240"].concat(xbox("C")))});
  var nO=c.luz+X.O;
  var regL=useR&&RR.reg?Object.keys(RR.reg.luz).map(function(k){return RR.reg.luz[k].ref}):[];   // luces cuya caja sirve de registro
  if(nO)A.push({k:"cajaO",q:String(nO),d:"Caja octagonal 4\"",r:(X.O?"luminarias y ventiladores":"luminarias")+(regL.length?" · sirven de registro: "+regL.join(", ")+" (usa caja honda)":""),a:alt(["luz"].concat(xbox("O")))});
  if(c.t120)A.push({k:"plT",q:String(c.t120),d:"Placa para tomacorriente doble",r:""});
  if(c.t240)A.push({k:"plE",q:String(c.t240),d:"Placa para toma 240 V",r:""});
  if(c.sw)A.push({k:"plS",q:String(c.sw),d:"Placa para interruptor sencillo",r:""});
  if(X.plate)A.push({k:"plX",q:String(X.plate),d:"Placas para interruptores y tomas especiales",r:""});
  if(rutas){
    var tuboM=useR?RR.tubo+X.low*m:rutas*m,gruesos=0;
    /* con el recorrido, los circuitos que no caben en ½" (cable grueso o muchos conductores) llevan tubo más ancho: fila aparte */
    if(useR)CAL_TUBOS.forEach(function(q,i){if(i&&RR.tuboD[q[0]])gruesos+=RR.tuboD[q[0]]});
    /* piezas: los metros con su margen, y nunca menos que las que salen de cortar cada tramo (los recortes chicos no sirven) */
    var tubos=function(d,metros){
      var n=Math.ceil(metros*mar/tl-1e-9),c=0,L,i;
      if(useR&&RR.tb){L=RR.tb.runs.filter(function(r){return r.dia===d}).map(function(r){return r.L});if(d===CAL_TUBOS[0][0])for(i=0;i<X.low;i++)L.push(m);c=tuboCortes(tl,L)}
      return{q:"~"+Math.max(n,c),r:"~"+Math.round(metros)+" m"+(useR?" de recorrido":"")+(c>n?": al cortar cada tramo salen "+c:" + "+S.par.mar+" %")};
    };
    var t1;
    if(tuboM-gruesos>.05||!gruesos){t1=tubos(CAL_TUBOS[0][0],tuboM-gruesos);Bq.push({k:"tubo",q:t1.q,d:"Tubo conduit PVC ½\" x "+tlt+" m",r:t1.r})}
    if(useR)CAL_TUBOS.forEach(function(q,i){
      if(i&&RR.tuboD[q[0]]){var t2=tubos(q[0],RR.tuboD[q[0]]);Bq.push({k:q[2],q:t2.q,d:"Tubo conduit PVC "+q[0]+" x "+tlt+" m (cable grueso)",r:t2.r})}
    });
    /* abrazaderas: cada tubo lleva al menos S.par.abm y hay una cada S.par.ab m. Con el recorrido se cuentan tramo por tramo y por diámetro; sin él, por cada ruta de salida */
    var RP=recPar();
    if(RP.ab>0){
      var abrM="mín. "+RP.abm+" por tubo y una cada "+recNum(RP.ab)+" m + "+S.par.mar+" %",abrTot=0;
      if(useR)CAL_TUBOS.forEach(function(q,i){
        var nb=(RR.abrD[q[0]]||0)+(i?0:X.low*recRuns(RP,[m]).abr);      // la baja tensión (a «m» metros por salida) va en ½"
        abrTot+=nb;
        if(nb>0)Bq.push({k:i?"abr"+q[2].slice(4):"abr",q:"~"+Math.ceil(nb*mar-1e-9),d:"Abrazadera para tubo "+q[0],r:abrM});
      });
      else Bq.push({k:"abr",q:"~"+Math.ceil(rutas*recRuns(RP,[m]).abr*mar-1e-9),d:"Abrazadera para tubo ½\" (con tornillo y taco)",r:abrM});
    }
    /* el tornillo y el taco de cada abrazadera (se cambia cuántos lleva en «Recorrido» o aquí abajo) */
    if(useR&&RP.ab>0&&RP.tn>0&&abrTot>0)Bq.push({k:"tor",q:"~"+Math.ceil(abrTot*RP.tn*mar-1e-9),d:"Tornillo y taco (tarugo) para abrazaderas",r:RP.tn+(RP.tn===1?" juego":" juegos")+" por abrazadera + "+S.par.mar+" %"});
    if(useR&&RR.reg&&RR.reg.nuevos>0)Bq.push({k:"cajaReg",q:String(RR.reg.nuevos),d:"Caja de registro octagonal 4\" con tapa ciega (tramos de tubo largos)",r:"cada tramo de más de "+RR.P.rg+" m lleva un registro"});
    var n12=c.t120+(X.cab["12"]||0),n14=c.luz+c.sw+(X.cab["14"]||0),n10=c.t240+(X.cab["10"]||0),n8=X.cab["8"]||0,n6=0;
    /* con el recorrido, qué calibres hay lo dicen los circuitos (que se pueden cambiar a mano) */
    if(useR){n12=RR.cab["12"]>0?1:0;n14=RR.cab["14"]>0?1:0;n10=RR.cab["10"]>0?1:0;n8=RR.cab["8"]>0?1:0;n6=RR.cab["6"]>0?1:0}
    var neuC=useR&&RR.circuits.some(function(q){return q.oc});   // si cambiaste un calibre, ya no se dice «para qué» es cada uno
    /* metros de cable por calibre: del recorrido real, o (sin tablero) salida por salida */
    function cm(g,n){return useR?(RR.cab[g]||0):n*m*3}
    if(n12)Bq.push({k:"c12",q:"~"+up10(cm("12",n12)*mar)+" m",d:neuC?"Cable THHN #12":"Cable THHN #12 (tomas: fase, neutro y tierra)",r:""});
    if(n14)Bq.push({k:"c14",q:"~"+up10(cm("14",n14)*mar)+" m",d:neuC?"Cable THHN #14":"Cable THHN #14 (luces e interruptores)",r:""});
    if(n10)Bq.push({k:"c10",q:"~"+up10(cm("10",n10)*mar)+" m",d:neuC?"Cable THHN #10":(c.t240&&!X.cab["10"])?"Cable THHN #10 (toma 240 V: dos fases y tierra)":"Cable THHN #10 (240 V: dos fases y tierra)",r:""});
    if(n8)Bq.push({k:"c8",q:"~"+up10(cm("8",n8)*mar)+" m",d:neuC?"Cable THHN #8":"Cable THHN #8 (estufa: dos fases y tierra)",r:""});
    if(n6)Bq.push({k:"c6",q:"~"+up10(cm("6",n6)*mar)+" m",d:"Cable THHN #6",r:""});
    /* calibres más gruesos (motores y equipos grandes): una fila por calibre */
    if(useR)Object.keys(RR.cab).filter(function(g){return CAL_ALL.indexOf(g)>=0&&["14","12","10","8","6"].indexOf(g)<0&&RR.cab[g]>0}).forEach(function(g){
      Bq.push({k:"c"+g.replace("/","_"),q:"~"+up10(RR.cab[g]*mar)+" m",d:"Cable THHN "+acoNom(g)+" (motores y equipos grandes)",r:""});
    });
    /* cables con forro elegidos en los circuitos (TSJ, encauchetado, multiconductor, armado u otro): un cable por todo el recorrido, aparte del hilo suelto */
    if(useR)Object.keys(RR.cabT||{}).sort().forEach(function(k){
      var e=RR.cabT[k],i=ctInfo(e.ct);
      Bq.push({k:"ct_"+k,q:"~"+up10(e.m*mar)+" m",
        d:e.ct==="otro"?"Cable "+(e.cn||"otro tipo")+" (calibre #"+e.cab+")":"Cable "+(i?i[2]:e.ct)+" "+e.ch+"x"+ctG(e.cab)+(i&&i[3]?" ("+i[3]+")":""),
        r:e.cs.join(", ")});
    });
    if(X.cab.rg6)Bq.push({k:"rg6",q:"~"+up10(X.cab.rg6*m*mar)+" m",d:"Cable coaxial RG6 (tomas de TV)",r:""});
    if(X.cab.utp)Bq.push({k:"utp",q:"~"+up10(X.cab.utp*m*mar)+" m",d:"Cable de red UTP Cat6 (tomas de datos)",r:""});
    if(X.cab.tim)Bq.push({k:"tim",q:"~"+up10(X.cab.tim*m*mar)+" m",d:"Cable de timbre #18, 2 hilos",r:""});
    if(useR&&RR.tb){
      /* las piezas del tubo, contadas tramo por tramo y por diámetro (en «Recorrido» se ve cómo se cuenta cada una); la baja tensión, por salida:
         las cuplas que pide su ruta, dos curvas y un conector a la caja */
      var TQ=RR.tb,lc=X.low,lcu=lc*Math.max(0,Math.ceil(m/tl-1e-9)-1),mg=" + "+S.par.mar+" %";
      CAL_TUBOS.forEach(function(q,i){
        var d=q[0],sf=i?q[2].slice(4):"",nc=(TQ.cup[d]||0)+(i?0:lcu),nu=(TQ.cur[d]||0)+(i?0:lc*2),nb=(TQ.cb[d]||0)+(i?0:lc),nt=TQ.ct[d]||0;
        if(nc>0)Bq.push({k:"cup"+sf,q:"~"+Math.ceil(nc*mar-1e-9),d:"Cupla (unión) PVC para tubo "+d,r:"una por cada unión entre dos tubos de "+tlt+" m"+mg});
        if(nu>0)Bq.push({k:"cur"+sf,q:"~"+Math.ceil(nu*mar-1e-9),d:"Curva 90° PVC para tubo "+d,r:"vueltas del recorrido, bajadas y subidas"+mg});
        if(nb>0)Bq.push({k:"cnb"+sf,q:"~"+Math.ceil(nb*mar-1e-9),d:"Conector (adaptador terminal) PVC "+d+" a caja",r:"uno por cada tubo que entra a una caja"+mg});
        if(nt>0)Bq.push({k:"cnt"+sf,q:"~"+Math.ceil(nt*mar-1e-9),d:"Conector (adaptador terminal) PVC "+d+" a centro de carga",r:"uno por cada tubo que sale del tablero"+mg});
      });
    }
    else Bq.push({k:"acc",q:"1",d:"Accesorios PVC ½\": uniones, curvas, conectores a caja",r:""});
    Bq.push({k:"peg",q:"1",d:"Pegamento PVC, cinta aislante y capuchones de empalme",r:""});
  }
  var sub="";
  if(salidas||c.tab){
    Cq.push({k:"cc",q:String(Math.max(1,c.tab)),d:"Centro de carga con pastillas termomagnéticas",r:"",a:alt(["tab"])});
    var Ccc=Cq[Cq.length-1];
    var parts=[];
    function pa(n,what){parts.push(n+(parts.length?" de ":(n===1?" pastilla de ":" pastillas de "))+what)}
    var B15=c.luz+c.sw+(X.brk["15"]||0)>0?1:0,B20=Math.ceil((c.t120+(X.brk["20"]||0))/4),Bd20=X.brk.d20||0,B30=c.t240+(X.brk["2p30"]||0),B40=X.brk["2p40"]||0;
    var Bx={"30":0,"2p20":0,"2p50":0},neuB=false;   // pastillas que solo salen si se eligieron a mano; neuB: si cambiaste alguna, ya no se dice «para qué» es cada una
    if(useR){
      /* con el recorrido, las pastillas son los circuitos que salieron */
      B15=B20=Bd20=B30=B40=0;
      neuB=RR.circuits.some(function(q){return q.ob});
      RR.circuits.forEach(function(q){
        if(q.brk==="15")B15++;else if(q.brk==="20")B20++;else if(q.brk==="d20"){if(neuB)B20++;else Bd20++}else if(q.brk==="2p30")B30++;else if(q.brk==="2p40")B40++;else if(Bx[q.brk]!=null)Bx[q.brk]++;else Bx[q.brk]=1;
      });
      RR.circuits.forEach(function(q){
        Cq.push({k:"cir"+q.n,q:q.name,d:q.label+" · pastilla "+REC_BRK[q.brk]+" · cable "+ctTxt(q),
          r:q.refs+" · "+q.sal+(q.sal===1?" salida · ":" salidas · ")+recM(q.tubo)+" m de tubo"+(hojaCount()>1?" · "+hojaViews()[q.h].n:"")});
      });
    }
    if(B15>0)pa(B15,neuB?"15 A":"15 A (luces)");
    if(B20>0)pa(B20,neuB?"20 A":"20 A (tomas)");
    if(Bd20)pa(Bd20,"20 A (bomba)");
    if(Bx["30"])pa(Bx["30"],"30 A");
    if(Bx["2p20"])pa(Bx["2p20"],"2 polos 20 A");
    if(B30>0)pa(B30,neuB?"2 polos 30 A":"2 polos 30 A (240 V"+(X.brk["2p30"]?" y equipos":"")+")");
    if(B40)pa(B40,neuB?"2 polos 40 A":"2 polos 40 A (estufa)");
    if(Bx["2p50"])pa(Bx["2p50"],"2 polos 50 A");
    /* las pastillas de motores y equipos grandes (otros tamaños) */
    Object.keys(Bx).filter(function(k){return k!=="30"&&k!=="2p20"&&k!=="2p50"&&Bx[k]>0}).sort(function(a,b){return parseInt(a.replace(/^2p/,""),10)-parseInt(b.replace(/^2p/,""),10)||(a<b?-1:1)}).forEach(function(k){pa(Bx[k],REC_BRK[k]||k)});
    if(parts.length)sub="sugerido: "+joinY(parts);
    var br={},pb=function(k,n){if(n>0)br[k]=(br[k]||0)+n};
    pb("15",B15);pb("20",B20+Bd20);pb("2p30",B30);pb("2p40",B40);Object.keys(Bx).forEach(function(k){pb(k,Bx[k])});
    Ccc.br=br;Ccc.tab=c.tab;
  }
  S.extras.forEach(function(e){D.push({k:e.id,q:String(e.qty),d:e.name,r:"",ex:e})});
  var secs=[];
  if(A.length)secs.push({k:"A",title:"A · Salidas (conteo del plano)",rows:A});
  if(Bq.length)secs.push({k:"B",title:"B · Tubo y cable ("+(useR?"del recorrido":"estimado")+")",rows:Bq,pm:useR?(X.low?"low":"none"):"all"});
  if(Cq.length)secs.push({k:"C",title:"C · Tablero "+(c.tab?"("+c.tab+" en el plano)":"(por definir)"),rows:Cq,sub:sub});
  var ACB=acoBom(mar);
  if(ACB.length)secs.push({k:"M",title:"Acometida (del transformador al tablero)",rows:ACB,sub:"Cable de tres hilos (dos fases y neutro) más la tierra. Los metros del medidor al tablero salen del plano."});
  var MTB=motBom(mar);
  if(MTB.length)secs.push({k:"I",title:"I · Motores e instalación industrial o de granja",rows:MTB,sub:"Compra cada pieza con la placa del motor en la mano (corriente, volts y fases). La pastilla y el cable de cada motor salen en el tablero (sección C)."});
  var PIP=pipeListRows();
  var OBR=obraBOM();
  if(OBR.length)secs.push({k:"O",title:"Obra: piso, cielo, paredes y techo"+(nivViews().length>1?" (todos los niveles)":""),rows:OBR,sub:"Sale de lo que elegiste en «Ambientes» (piso, cielo, block y techo), del acabado de cada pared y de las paredes de madera. Son cantidades aproximadas para comprar."});
  if(PIP.length)secs.push({k:"T",title:"Tubería de agua y drenaje (del plano)",rows:PIP,sub:"Tubo en piezas de 6 m con "+S.par.mar+" % de desperdicio. Los codos y tees salen de las uniones entre tramos del mismo tipo."});
  var pre=[],post=[];
  if(off.length===1)pre.push("El símbolo tachado ("+refs[off[0].id]+") no está contado. Si es una toma, suma toma, caja y placa.");
  else if(off.length>1)pre.push("Los "+off.length+" símbolos tachados ("+off.map(function(s){return refs[s.id]}).join(", ")+") no están contados. Si son tomas, suma tomas, cajas y placas.");
  if(rutas&&useR&&RR.tb&&RR.tb.tubes.length)post.push("Hay "+RR.tb.tubes.length+(RR.tb.tubes.length===1?" tubo que lleva":" tubos que llevan")+" varios circuitos juntos: su tubo, abrazaderas y piezas se cuentan una sola vez"+(RR.tb.avisos.length?" (ojo: "+RR.tb.avisos.length+(RR.tb.avisos.length===1?" aviso":" avisos")+" en «Recorrido»)":"")+".");
  if(rutas&&useR)post.push("Tubo y cable: recorrido calculado desde el tablero ("+RR.circuits.length+(RR.circuits.length===1?" circuito, ":" circuitos, ")+Math.round(RR.tubo)+" m de tubo con bajadas)"+(X.low?" + "+X.low+" salidas de baja tensión a "+m+" m c/u":"")+" + "+S.par.mar+" %, en tubos de "+tlt+" m. Se recalcula solo si mueves piezas. Toca «Recorrido» en el plano para verlo."+(recPar().ab>0?" Abrazaderas: mínimo "+recPar().abm+" por tubo y una cada "+recNum(recPar().ab)+" m (se cambia aquí abajo o en «Recorrido»).":""));
  else if(rutas)post.push("Tubo y cable: "+m+" m de ruta por salida ("+salidas+" salidas"+(X.low?" + "+X.low+" de baja tensión":"")+") + "+S.par.mar+" %."+(RR&&RR.noPanel?" Pon el tablero en el plano y los metros salen del dibujo.":" Ajústalo cuando sepas dónde va el tablero."));
  if(S.hojas&&S.hojas.length>1){
    /* con varias hojas la lista suma todas; aquí se ve cuánto aporta cada una */
    if(nivViews().length>1)post.push("Salidas por hoja: "+nivViews().map(function(v){
      var n=0;v.syms.forEach(function(q){if(q.on!==0&&isSalida(q.t))n++});return v.n+" "+n;
    }).join(" · ")+".");
  }
  var tot="Total: "+salidas+" salidas · "+(c.t120+c.t240)+" tomas · "+c.sw+" interruptores · "+c.luz+" luces"+(X.n?" · "+X.n+(X.n===1?" especial":" especiales"):"")+(c.tab?" · "+c.tab+(c.tab>1?" tableros":" tablero"):"");
  return{sections:secs,extras:D,pre:pre,post:post,total:tot,salidas:salidas,c:c,off:off.length};
}

/* ---------- vista en pantalla (hoja de cuaderno en HTML) ---------- */
function saveSoft(){userEdited=true;saveLocal();scheduleDbSave()}
function listRow(r){
  var ck=h("input",{type:"checkbox"});ck.checked=!!S.ticks[r.k];
  var d=h("div",{class:"d"},[r.d]);if(r.r)d.appendChild(h("span",{class:"r",text:r.r}));
  if(r.a)d.appendChild(h("span",{class:"al",text:"altura "+r.a}));
  var pf=prFilaDe(r,false);
  if(pf&&prMejor(pf)){
    /* con precio anotado: lo muestra; tocarlo lleva a la pestaña Precios, a esa fila */
    var pl=h("span",{class:"pr",text:prLineaFila(pf)});
    pl.addEventListener("click",function(ev){ev.preventDefault();ev.stopPropagation();prFoco=pf.key;setListMode("prec")});
    d.appendChild(pl);
  }
  var row=h("label",{class:"row"+(S.ticks[r.k]?" done":""),"data-k":r.k},[h("span",{class:"ck"},[ck]),h("span",{class:"q",text:r.q}),d]);
  ck.addEventListener("change",function(){if(ck.checked)S.ticks[r.k]=1;else delete S.ticks[r.k];row.classList.toggle("done",ck.checked);saveSoft()});
  return row;
}
function extraRow(e){
  var nm=h("input",{type:"text","aria-label":"Material"});nm.value=e.name;
  var q=h("span",{class:"xn",text:String(e.qty)});
  function stepper(txt,delta){
    var b=h("button",{type:"button","aria-label":delta>0?"Más":"Menos",text:txt});
    b.addEventListener("click",function(){e.qty=Math.max(1,e.qty+delta);q.textContent=String(e.qty);commit()});
    return b;
  }
  var del=h("button",{type:"button","aria-label":"Quitar",text:"✕"});
  del.addEventListener("click",function(){S.extras=S.extras.filter(function(x){return x.id!==e.id});delete S.ticks[e.id];commit()});
  nm.addEventListener("input",function(){e.name=nm.value;saveSoft()});
  nm.addEventListener("change",function(){commit()});
  var ck=h("input",{type:"checkbox"});ck.checked=!!S.ticks[e.id];
  ck.addEventListener("change",function(){if(ck.checked)S.ticks[e.id]=1;else delete S.ticks[e.id];saveSoft()});
  return h("div",{class:"xrow"},[h("span",{class:"ck",style:"width:22px;display:flex;align-items:center"},[ck]),stepper("−",-1),q,stepper("+",1),nm,del]);
}
function addExtraRow(){
  var nm=h("input",{type:"text",placeholder:"Material que falta…","aria-label":"Nuevo material"});
  var q=h("input",{type:"text",class:"xq",inputmode:"numeric","aria-label":"Cantidad"});q.value="1";
  var b=h("button",{type:"button",class:"add",text:"Agregar"});
  function go(){
    var name=nm.value.trim();if(!name){nm.focus();return}
    var n=Math.max(1,Math.round(parseNum(q.value)||1));
    S.extras.push({id:newId("e"),name:name,qty:n});commit();
  }
  b.addEventListener("click",go);
  nm.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();go()}});
  return h("div",{class:"xrow"},[h("span",{class:"ck",style:"width:22px"}),nm,q,b]);
}
function parRow(mode){
  /* mode: "all" metros por salida y margen · "low" con recorrido real, solo la baja tensión · "none" solo el margen */
  var m=h("input",{type:"text",inputmode:"decimal","aria-label":"Metros por salida"});m.value=String(S.par.m);
  var g=h("input",{type:"text",inputmode:"decimal","aria-label":"Margen"});g.value=String(S.par.mar);
  function ok(){var a=parseNum(m.value),b=parseNum(g.value);if(a!=null&&a>0)S.par.m=Math.min(60,a);if(b!=null&&b>=0)S.par.mar=Math.min(100,b);commit()}
  m.addEventListener("change",ok);g.addEventListener("change",ok);
  /* largo de cada pieza de tubo (3 m es lo normal) y cada cuántos metros hace falta un registro (solo con el recorrido real) */
  var tt=h("input",{type:"text",inputmode:"decimal","aria-label":"Largo de cada tubo"});tt.value=tuboLTxt();
  tt.addEventListener("change",function(){
    var v=parseNum(tt.value);
    if(v==null||v<.5||v>12){tt.value=tuboLTxt();return}
    S.par.tl=Math.round(v*100)/100;if(S.par.tl===3)delete S.par.tl;commit();
  });
  var ab1=h("input",{type:"text",inputmode:"decimal","aria-label":"Abrazadera cada"});ab1.value=recNum(recPar().ab);
  ab1.addEventListener("change",function(){
    var v=parseNum(ab1.value);
    if(v==null||!(v===0||(v>=.1&&v<=3))){ab1.value=recNum(recPar().ab);return}
    S.par.ab=Math.round(v*100)/100;if(S.par.ab===1)delete S.par.ab;commit();
  });
  var ab2=h("input",{type:"text",inputmode:"numeric","aria-label":"Abrazaderas mínimas por tubo"});ab2.value=String(recPar().abm);
  ab2.addEventListener("change",function(){
    var v=parseNum(ab2.value);
    if(v==null||!(v>=1&&v<=6)){ab2.value=String(recPar().abm);return}
    S.par.abm=Math.round(v);if(S.par.abm===2)delete S.par.abm;commit();
  });
  var ab3=h("input",{type:"text",inputmode:"numeric","aria-label":"Tornillos por abrazadera"});ab3.value=String(recPar().tn);
  ab3.addEventListener("change",function(){
    var v=parseNum(ab3.value);
    if(v==null||!(v>=0&&v<=4)){ab3.value=String(recPar().tn);return}
    S.par.tn=Math.round(v);if(S.par.tn===1)delete S.par.tn;commit();
  });
  var rr=h("input",{type:"text",inputmode:"decimal","aria-label":"Registro cada"});rr.value=String(recPar().rg);
  rr.addEventListener("change",function(){
    var v=parseNum(rr.value);
    if(v==null||!(v===0||(v>=3&&v<=200))){rr.value=String(recPar().rg);return}
    S.par.rg=Math.round(v*10)/10;if(S.par.rg===15)delete S.par.rg;commit();
  });
  var kids=[];
  if(mode!=="none")kids.push(h("div",{class:"par"},[mode==="low"?"Ruta por salida de baja tensión":"Ruta por salida",m,"m"]));
  kids.push(h("div",{class:"par"},["Margen extra",g,"%"]));
  kids.push(h("div",{class:"par"},["Largo de cada tubo",tt,"m"]));
  kids.push(h("div",{class:"par"},["Abrazadera cada",ab1,"m (0 = no contar)"]));
  kids.push(h("div",{class:"par"},["Mínimo por tubo",ab2,"abrazaderas"]));
  if(mode!=="all")kids.push(h("div",{class:"par"},["Tornillos por abrazadera",ab3,"(0 = no contar)"]));
  if(mode!=="all")kids.push(h("div",{class:"par"},["Registro cada",rr,"m (0 = ninguno)"]));
  return h("div",{},kids);
}
function autoGrow(ta){
  var lines=Math.max(1,ta.value.split("\n").length);
  var cw=Math.max(8,Math.floor(ta.clientWidth/8.2)||60),extra=0;
  ta.value.split("\n").forEach(function(l){extra+=Math.max(0,Math.ceil(l.length/cw)-1)});
  ta.style.height=((lines+extra)*32)+"px";
}
function renderListView(){
  var B=computeBOM(),host=$("bom");
  host.textContent="";
  B.sections.forEach(function(sec){
    host.appendChild(h("div",{class:"hd",text:sec.title}));
    sec.rows.forEach(function(r){host.appendChild(listRow(r))});
    if(sec.k==="B")host.appendChild(parRow(sec.pm||"all"));
    if(sec.sub)host.appendChild(h("div",{class:"sub1",text:sec.sub}));
    host.appendChild(h("div",{class:"gap"}));
  });
  if(!B.sections.length){host.appendChild(h("div",{class:"note",text:"Todavía no hay símbolos en el plano. Pon tomas, luces o interruptores y aquí aparecen solos."}));host.appendChild(h("div",{class:"gap"}))}
  host.appendChild(h("div",{class:"hd",text:"D · Otros materiales"}));
  S.extras.forEach(function(e){host.appendChild(extraRow(e))});
  host.appendChild(addExtraRow());
  host.appendChild(h("div",{class:"gap"}));
  host.appendChild(h("div",{class:"hd",text:"Para confirmar"}));
  B.pre.forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  var ta=h("textarea",{rows:"1",placeholder:"Escribe aquí tus propias notas…","aria-label":"Mis notas"});ta.value=S.listNotes;
  ta.addEventListener("input",function(){S.listNotes=ta.value;autoGrow(ta);saveSoft()});
  ta.addEventListener("change",function(){commit()});
  host.appendChild(ta);
  B.post.forEach(function(t){host.appendChild(h("div",{class:"note",text:t}))});
  host.appendChild(h("div",{class:"gap"}));
  host.appendChild(h("div",{class:"tot",text:B.total}));
  var PT=prTotales(B);
  if(PT.n){host.appendChild(h("div",{class:"gap"}));prResumen(PT).forEach(function(l){host.appendChild(h("div",{class:l.t,text:l.s}))})}
  setTimeout(function(){autoGrow(ta)},0);
}

/* ---------- hoja(s) de lista para PDF (dibujo con la misma letra del cuaderno) ---------- */
function wrapW(s,size,maxW){
  var words=String(s).split(/\s+/),lines=[],cur="";
  words.forEach(function(w){
    var t=cur?cur+" "+w:w;
    if(cur&&textW(t,size,false)>maxW){lines.push(cur);cur=w}else cur=t;
  });
  if(cur)lines.push(cur);
  return lines.length?lines:[""];
}
function listPages(){
  var B=computeBOM(),items=[],showPr=!!PR.pdf&&prHay();
  function prDe2(it,f){if(showPr&&f&&prMejor(f))it.pr=prLineaFila(f);return it}
  B.sections.forEach(function(sec){
    items.push({t:"head",s:sec.title});
    sec.rows.forEach(function(r){
      var maxW=806-228-(r.r?textW(r.r,13.5,false)+16:0);
      items.push(prDe2({t:"row",r:r,lines:wrapW(r.d,17.5,maxW),al:r.a?"altura "+r.a:""},prFilaDe(r,false)));
    });
    if(sec.sub)items.push({t:"sub",s:sec.sub,lines:wrapW(sec.sub,14.5,578)});
    items.push({t:"gap"});
  });
  items.push({t:"head",s:"D · Otros materiales"});
  if(!S.extras.length)items.push({t:"sub",s:"(ninguno)"});
  S.extras.forEach(function(e){var r={k:e.id,q:String(e.qty),d:e.name,r:""};items.push(prDe2({t:"row",r:r,lines:wrapW(e.name,17.5,560)},prFilaDe(r,true,"D")))});
  items.push({t:"gap"});
  var CI=calcItems();
  if(CI.length){CI.forEach(function(x){items.push(x)});items.push({t:"gap"})}
  items.push({t:"head",s:"Para confirmar"});
  var notes=B.pre.concat(S.listNotes.split("\n").map(function(l){return l.trim()}).filter(Boolean),B.post);
  notes.forEach(function(n){items.push({t:"note",lines:wrapW("- "+n,15.5,690)})});
  var tail=items.length;   // desde aquí es el cierre (el total y los totales de referencia): que no se parta de sus notas
  items.push({t:"gap"});
  items.push({t:"total",s:B.total});
  var PT=showPr?prTotales(B):null;
  if(PT&&PT.n){
    items.push({t:"gap"});
    prResumen(PT).forEach(function(l){items.push(l.t==="tot"?{t:"total",s:l.s}:{t:"note",lines:wrapW(l.s,15.5,690)})});
  }
  var pages=[[]],y=150,LIM=1075,tailH=0,q;
  function hgt(it){return(it.lines?it.lines.length*30:30)+(it.al?30:0)+(it.pr?30:0)}
  for(q=tail;q<items.length;q++)tailH+=hgt(items[q]);
  items.forEach(function(it,i){
    var need=hgt(it)+(it.t==="head"?30:0);
    if(i===tail&&y+tailH>LIM&&pages[pages.length-1].length){pages.push([]);y=150}   // el cierre completo pasa junto a la hoja siguiente
    if(y+need>LIM&&pages[pages.length-1].length){pages.push([]);y=150}
    if(it.t==="gap"&&y===150)return;
    pages[pages.length-1].push(it);y+=hgt(it);
  });
  return pages;
}
function drawListSheet(g,pi,pages){
  if(pages[pi]&&pages[pi].uni){ufDrawPaper(g,pages[pi]);return}
  var nu=ufCount(pages),pn=pi-nu;           // pn: la hoja de la lista (sin contar las del diagrama)
  el(g,"rect",{x:0,y:0,width:PW,height:PH,fill:PAPER});
  paperLines(g);
  srand(7000+pi);
  tx(g,108,78,"Lista de materiales",{size:46,cls:"hand",jit:.4});
  ln(g,108,90,380,88,INK,2.2,{amp:.9});
  tx(g,108,114,pn?"instalación eléctrica · continuación (hoja "+(pn+1)+")":"instalación eléctrica · según los símbolos del plano",{size:15.5});
  var y=150;
  pages[pi].forEach(function(it){
    if(it.t==="head"){tx(g,108,y-6,it.s,{size:27,cls:"hand",fill:RED,jit:.4});y+=30}
    else if(it.t==="row"){
      var done=!!S.ticks[it.r.k];
      boxDraw(g,108,y-19,done);
      tx(g,214,y-6,it.r.q,{anchor:"end",size:19});
      it.lines.forEach(function(l,i){tx(g,228,y-6+i*30,l,{size:17.5})});
      if(it.r.r)tx(g,806,y-6,it.r.r,{anchor:"end",size:13.5,fill:RED});
      y+=it.lines.length*30;
      if(it.al){tx(g,228,y-6,it.al,{size:14.5,fill:RED,op:.9});y+=30}
      if(it.pr){tx(g,228,y-6,it.pr,{size:14.5,fill:RED,op:.9});y+=30}
    }
    else if(it.t==="sub"){(it.lines||[it.s]).forEach(function(l){tx(g,228,y-6,l,{size:14.5,fill:RED,op:.9});y+=30})}
    else if(it.t==="note"){it.lines.forEach(function(l,i){tx(g,108+(i?14:0),y-6,l,{size:15.5});y+=30})}
    else if(it.t==="car"){
      /* un circuito de «Cargas»: nombre y estado, luego sus números; los avisos van en rojo */
      tx(g,108,y-6,it.lines[0],{size:19});
      tx(g,806,y-6,it.st,{anchor:"end",size:15.5,fill:it.lv?RED:INK,op:it.lv?1:.75});
      for(var i=1;i<it.lines.length;i++)tx(g,130,y-6+i*30,it.lines[i],{size:i<3?15:14.5,fill:i<3?INK:RED,op:i<3?.9:1});
      y+=it.lines.length*30;
    }
    else if(it.t==="total"){tx(g,108,y-6,it.s,{size:25,cls:"hand",fill:RED,jit:.4});y+=30}
    else y+=30;
  });
  srand(7100+pi);drawListMarks(g);
}
function boxDraw(g,x,y,done){
  var o={amp:.2,single:true,over:1};
  ln(g,x,y,x+15,y+.5,INK,1.4,o);ln(g,x+15,y,x+15.5,y+15,INK,1.4,o);ln(g,x+15.5,y+15,x,y+15.5,INK,1.4,o);ln(g,x,y+15,x-.5,y,INK,1.4,o);
  if(done){ln(g,x+3,y+8,x+7,y+12.5,INK,1.8,{amp:.1,single:true,over:0});ln(g,x+7,y+12.5,x+15,y-3,INK,1.8,{amp:.1,single:true,over:0})}
}
