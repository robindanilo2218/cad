/* ================= VISTA PREVIA DE IMPRESIÓN =================
   Antes de sacar el PDF o de imprimir, se ve cada hoja como saldrá en el papel, con un zoom fijo que tú eliges (100 % es el tamaño real
   del papel; «Ajustar» la mete entera en la pantalla). Dice el papel, la escala del dibujo y cuánto mide un símbolo en el papel, y deja
   cambiar el tamaño de los símbolos de todo el plano viendo el resultado al momento. Desde aquí se guarda el PDF, se comparte o se imprime. */
var VP={i:0,z:0,pp:null,sh:null};   // hoja que se ve · zoom en % del papel real (0 = ajustar) · hojas y su lista · la hoja armada
var VP_Z=[25,50,75,100,150,200,300];
function vpMm(inch){return Math.round(inch*25.4)}
function vpNum(x){return String(Math.round(x*100)/100).replace(/\.0+$/,"")}
/* la hoja i como saldrá en el papel (la misma que arma buildPrint): su dibujo en vector, el papel y la escala */
function vpSheet(i){
  var pp=VP.pp,out=null,hv=hojaViews(),nm=i<pp.nH&&hv[i]?hv[i].n:"";
  withPage(i,pp.nH,function(){
    var w=PW,hh=PH,sv=el(null,"svg",{viewBox:"0 0 "+w+" "+hh,preserveAspectRatio:"none"}),g=el(sv,"g",{}),plan=i<pp.nH;
    TXSINK=null;
    if(plan)drawPlan(g);else drawListSheet(g,i-pp.nH,pp.pages);
    var lg=plan?null:pp.pages[i-pp.nH],nu=ufCount(pp.pages),nl=pp.pages.length-nu;
    out={svg:sv,w:w,h:hh,plan:plan,ppm:plan?S.ppm:0,name:plan?(nm||"Plano"):(lg&&lg.uni?"Diagrama unifilar"+(lg.n>1?" ("+(lg.k+1)+" de "+lg.n+")":""):"Lista de materiales"+(nl>1?" ("+(i-pp.nH-nu+1)+" de "+nl+")":""))};
  });
  return out;
}
/* cuánto mide en el papel un toma normal, con el tamaño de símbolos de ahora (en mm) */
function vpTomaMm(){return symBoxMax({t:"t120"})*symTipo("t120")*symSp()/100*25.4}
/* zoom (en % del papel real) que mete la hoja entera a lo ancho del visor */
function vpFitPct(vw,wIn){return Math.max(5,Math.min(400,Math.floor((vw-16)/(wIn*96)*100)))}

function openVista(){
  var d=$("dlg");d.textContent="";
  VP.pp=pdfPages();
  if(VP.i<0||VP.i>=VP.pp.total)VP.i=0;
  var view=h("div",{class:"vpv",tabindex:"0","aria-label":"Hoja tal como saldrá en el papel"}),
      nav=h("div",{class:"vpn"}),zb=h("div",{class:"vpz"}),info=h("div",{class:"vpi"}),szr=h("div",{class:"vps"}),
      msg=h("p",{class:"msg",id:"vpMsg"});
  function say(t,bad){msg.textContent=t||"";msg.className="msg"+(bad?" bad":"")}
  function curPct(sh){return VP.z>0?VP.z:vpFitPct(view.clientWidth||320,sh.w/100)}
  function paintSheet(keepScroll){
    var sh=VP.sh=vpSheet(VP.i),pct=curPct(sh),wpx=Math.round(sh.w/100*96*pct/100),hpx=Math.round(sh.h/100*96*pct/100);
    var sx=view.scrollLeft,sy=view.scrollTop;
    view.textContent="";
    var pg=h("div",{class:"vpp",style:"width:"+wpx+"px;height:"+hpx+"px"});
    sh.svg.setAttribute("width",wpx);sh.svg.setAttribute("height",hpx);
    pg.appendChild(sh.svg);view.appendChild(pg);
    if(keepScroll){view.scrollLeft=sx;view.scrollTop=sy}
    paintBars(sh,pct);
  }
  function paintBars(sh,pct){
    var pp=VP.pp,n=pp.total;
    /* hoja: ‹ nombre n de N › */
    nav.textContent="";
    var bp=mkBtn("‹","sq",function(){if(VP.i>0){VP.i--;paintSheet(false);view.scrollTop=0}},"Hoja anterior"),
        bn=mkBtn("›","sq",function(){if(VP.i<n-1){VP.i++;paintSheet(false);view.scrollTop=0}},"Hoja siguiente");
    bp.disabled=VP.i<=0;bn.disabled=VP.i>=n-1;
    nav.appendChild(bp);
    nav.appendChild(h("div",{class:"vpt"},[h("b",{text:sh.name}),h("small",{text:"hoja "+(VP.i+1)+" de "+n})]));
    nav.appendChild(bn);
    /* zoom fijo */
    zb.textContent="";
    zb.appendChild(mkBtn("−","sq",function(){var z=VP.z>0?VP.z:pct,k=-1;VP_Z.forEach(function(q,j){if(q<z-.5)k=j});VP.z=VP_Z[Math.max(0,k)];paintSheet(true)},"Alejar"));
    zb.appendChild(h("b",{class:"vpq",text:pct+" %"}));
    zb.appendChild(mkBtn("+","sq",function(){var z=VP.z>0?VP.z:pct,k=VP_Z.length-1;for(var j=VP_Z.length-1;j>=0;j--)if(VP_Z[j]>z+.5)k=j;VP.z=VP_Z[k];paintSheet(true)},"Acercar"));
    zb.appendChild(mkBtn("Ajustar",VP.z===0?"on":"",function(){VP.z=0;paintSheet(false)},"Meter la hoja entera en la pantalla"));
    zb.appendChild(mkBtn("100 %",VP.z===100?"on":"",function(){VP.z=100;paintSheet(false)},"Tamaño real del papel"));
    /* lo que dice la hoja */
    info.textContent="";
    var wi=sh.w/100,hi=sh.h/100;
    info.appendChild(h("div",{},[h("b",{text:"Papel: "}),h("span",{text:sheetName(sh.w,sh.h)+" · "+vpNum(wi)+" × "+vpNum(hi)+" in ("+vpMm(wi)+" × "+vpMm(hi)+" mm)"})]));
    if(sh.plan&&sh.ppm>0)info.appendChild(h("div",{},[h("b",{text:"Escala: "}),h("span",{text:"1:"+Math.round(3937/sh.ppm)+" al imprimir en tamaño real (100 %)"})]));
    /* tamaño de los símbolos en el papel */
    szr.textContent="";
    if(sh.plan){
      var v=symSp();
      szr.appendChild(h("b",{text:"Símbolos en el papel: "}));
      szr.appendChild(mkBtn("−","sq",function(){spSet(tsNext(v,-1));paintSheet(true)},"Símbolos más chicos en el papel (el tamaño de pantalla no cambia)"));
      szr.appendChild(h("b",{class:"vpq",text:tsPct(v)}));
      szr.appendChild(mkBtn("+","sq",function(){spSet(tsNext(v,1));paintSheet(true)},"Símbolos más grandes en el papel (el tamaño de pantalla no cambia)"));
      if(S.par&&tsOk(S.par.sp))szr.appendChild(mkBtn("Como en pantalla","mini",function(){spSet(null);paintSheet(true)},"Imprimir los símbolos del mismo tamaño que se ven en pantalla ("+tsPct(symSs())+")"));
      szr.appendChild(h("small",{text:"un toma mide ≈ "+vpNum(Math.round(vpTomaMm()*10)/10)+" mm"}));
    }
  }
  /* guardar, compartir, imprimir */
  var acts=h("div",{class:"acts l vpa"});
  if(DL||!dlAsked)acts.appendChild(mkBtn("Guardar PDF","on",function(){say("");d.hidden=true;exportPDF()},"Guardar el plano y la lista en un archivo PDF"));
  acts.appendChild(mkBtn("PDF completo…","",function(){d.hidden=true;openPdfTodo()},"Todo el proyecto en un solo PDF"));
  acts.appendChild(mkBtn("Compartir","",function(){openCompartir()},"Mandar el PDF por WhatsApp, correo o lo que tengas"));
  acts.appendChild(mkBtn("Imprimir",(DL||!dlAsked)?"":"on",function(){vpPrint(say)},"Abrir la impresión del aparato con estas hojas"));
  acts.appendChild(mkBtn("Cerrar","",function(){d.hidden=true}));
  d.appendChild(h("div",{class:"box vpbox"},[
    h("div",{class:"vpm"},[
      h("h3",{text:"Vista previa de impresión"}),
      h("p",{class:"fine",text:"Así saldrá en el papel. Al 100 % mide lo mismo que la hoja impresa."}),
      nav,view,zb,info,szr,msg
    ]),
    h("div",{class:"vpf"},[acts])
  ]));
  d.hidden=false;
  paintSheet(false);
  /* al girar el aparato, «Ajustar» se vuelve a calcular */
  setTimeout(function(){if(!d.hidden&&VP.z===0)paintSheet(false)},120);
}
/* imprimir: arma las hojas en vector y abre la impresión del aparato */
function vpPrint(say){
  try{buildPrint()}catch(_){say("No se pudieron preparar las hojas para imprimir.",true);return}
  try{window.print();say("Se abrió la impresión. Elige tamaño real o 100 %, sin «ajustar a la página».")}
  catch(_){say("Aquí no se puede abrir la impresión: guarda el PDF y mándalo a imprimir desde tus archivos.",true)}
}
