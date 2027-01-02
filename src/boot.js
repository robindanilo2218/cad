/* ================= ARRANQUE, GUARDADO Y ENGANCHES ================= */
var SITE=false,deferredInstall=null,DB=null,dlAsked=false,dbReady=false,userEdited=false,dbTimer=0,dbBusy=false,dbAgain=false,dbState="local";
function saveStatusText(){
  var t=dbState==="cloud"?"Guardado en la nube y en este dispositivo":(dbState==="wait"?"Conectando con la nube…":"Guardado solo en este dispositivo");
  return SLOT>1?"Plano "+SLOT+" · "+t.charAt(0).toLowerCase()+t.slice(1):t;
}
function setSaveSt(){var e=$("saveSt");if(e)e.textContent=saveStatusText();bkSync()}
function saveLocal(at){
  if(SLOT_LOST){if($("dlg").hidden)slotPerdida();return}          // otra pestaña tomó este plano: esta ya no lo guarda (ver pestanas.js)
  try{
    localStorage.setItem(PKEY,JSON.stringify(S));localStorage.setItem(PKEY+"-at",String(at||Date.now()));
    if(!at&&!SLOT_SHARED)slotRecordar(SLOT);                     // el último plano en el que se trabajó: es el que se abre la próxima vez
  }catch(e){slotSinEspacio(e)}}
function localAt(){try{return Number(localStorage.getItem(PKEY+"-at"))||0}catch(_){return 0}}
function loadLocal(){
  try{var j=localStorage.getItem(PKEY);if(j){var st=ensureShape(JSON.parse(j));if(st)return st}}catch(_){}
  return null;
}
function scheduleDbSave(force){
  if(SLOT>1||!DB||!dbReady||(!userEdited&&force!==true))return;
  clearTimeout(dbTimer);dbTimer=setTimeout(dbSave,900);
}
function dbSave(){
  if(!DB||SLOT_LOST||SLOT>1)return;
  if(dbBusy){dbAgain=true;return}
  dbBusy=true;
  DB.doc("plan/main").set({v:1,at:Date.now(),json:JSON.stringify(S)}).then(function(){dbState="cloud";setSaveSt()},function(){dbState="local";setSaveSt()}).then(function(){dbBusy=false;if(dbAgain){dbAgain=false;dbSave()}});
}
/* Fuera de Claude (el sitio propio) no existe la capacidad «downloads»: se guarda con una descarga normal del navegador.
   Acepta lo mismo que ella: un Blob, bytes o texto. */
function webDownloads(){
  return{save:function(o){
    return new Promise(function(res,rej){
      try{
        var ext=String(o.filename).split(".").pop().toLowerCase();
        var type={pdf:"application/pdf",json:"application/json",csv:"text/csv;charset=utf-8",txt:"text/plain;charset=utf-8",zip:"application/zip",dxf:"application/dxf"}[ext]||"application/octet-stream";
        var blob=o.data instanceof Blob?o.data:new Blob([o.data],{type:type});
        var url=URL.createObjectURL(blob),a=document.createElement("a");
        a.href=url;a.download=o.filename;a.style.display="none";
        document.body.appendChild(a);a.click();
        setTimeout(function(){if(a.parentNode)a.parentNode.removeChild(a);URL.revokeObjectURL(url)},30000);
        res({ok:true});
      }catch(err){rej({code:"unavailable"})}
    });
  }};
}
/* ---------- instalar como app (solo en el sitio propio) ---------- */
function isStandalone(){
  try{return!!((window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true)}catch(_){return false}
}
function isIOS(){
  var ua=navigator.userAgent||"";
  return/iPad|iPhone|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
}
window.addEventListener("beforeinstallprompt",function(ev){ev.preventDefault();deferredInstall=ev});
window.addEventListener("appinstalled",function(){deferredInstall=null;toast("Listo: el plano quedó instalado")});
function openInstall(){
  if(deferredInstall){
    var ev=deferredInstall;deferredInstall=null;
    try{ev.prompt()}catch(_){}
    return;
  }
  /* sin botón propio del navegador (iPhone, iPad, Firefox...): se explica el camino */
  var d=$("dlg");d.textContent="";
  var ios=isIOS();
  var steps=ios
    ?["Toca el botón Compartir de Safari (el cuadro con una flecha hacia arriba).","Baja y elige «Añadir a pantalla de inicio».","Toca «Añadir». Se abre a pantalla completa y también sin internet."]
    :["Abre el menú del navegador (los tres puntos).","Elige «Instalar app» o «Añadir a pantalla de inicio».","Se abre a pantalla completa y también sin internet."];
  var kids=[h("h3",{text:"Instalar en este aparato"}),
    h("ol",{class:"help"},steps.map(function(t){return h("li",{text:t})}))];
  /* en iPhone la app instalada guarda aparte de Safari: quien ya empezó un plano en Safari lo vería vacío */
  if(ios)kids.push(h("p",{text:"Ojo: la app instalada guarda sus planos aparte de Safari. Si ya tienes un plano en Safari, saca antes su copia (menú → «Copia del plano (.json)») y ábrela dentro de la app."}));
  kids.push(h("div",{class:"acts"},[mkBtn("Entendido","on",function(){d.hidden=true})]));
  d.appendChild(h("div",{class:"box"},kids));
  d.hidden=false;
}
function initCaps(){
  if(typeof claude==="undefined"||!claude||typeof claude.use!=="function"){DL=webDownloads();dlAsked=true;SITE=true;return}
  dbState="wait";
  var to=setTimeout(function(){if(dbState==="wait"){dbState="local";setSaveSt()}},10000);
  // la nube guarda un solo plano (el 1); las versiones y los machotes son de todos los planos y suben desde cualquiera
  if(SLOT>1){clearTimeout(to);dbState="local";setSaveSt()}
  Promise.resolve().then(function(){return claude.use("db")}).then(function(db){
    if(SLOT>1){if(db){DB=db;dbReady=true;vSync();mcSync()}return}
    if(!db){clearTimeout(to);dbState="local";setSaveSt();return}
    DB=db;
    var done=false,unsub=null;
    function first(snap){
      /* se espera la respuesta confirmada de la nube: una copia vieja no dice qué hay guardado de verdad */
      if(done||(snap.metadata&&snap.metadata.fromCache))return;
      done=true;clearTimeout(to);
      if(unsub){try{unsub()}catch(_){}}
      var la=localAt(),da=0,st=null;
      if(snap.exists){
        try{var dd=snap.data();da=Number(dd.at)||0;st=ensureShape(JSON.parse(dd.json))}catch(_){st=null}
      }
      if(st&&!userEdited&&da>la){var ev=escFalta(st);st.escv=1;S=st;resetHistory();sel=null;ms=null;saveLocal(da);if(!(ev&&escArregla(da)))onChange(false)}
      dbReady=true;dbState="cloud";setSaveSt();
      vSync();mcSync();
      /* si lo guardado en este aparato es más nuevo que la nube (o la nube está vacía), la nube se pone al día */
      if(userEdited||la>da)scheduleDbSave(true);
    }
    function fail(){if(done)return;done=true;clearTimeout(to);dbState="local";setSaveSt()}
    unsub=db.doc("plan/main").onSnapshot(first,fail);
    if(done&&unsub){try{unsub()}catch(_){}}
  }).catch(function(){clearTimeout(to);dbState="local";setSaveSt()});
  Promise.resolve().then(function(){return claude.use("downloads")}).then(function(d){DL=d||null;dlAsked=true}).catch(function(){DL=null;dlAsked=true});
}

function boot(){
  stage=$("stage");svgEl=$("svg");
  simLoad();
  var st=loadLocal(),stAt=localAt();
  SLOT_NUEVO=!st&&SLOT>1;                                          // una casilla sin plano guardado: empieza en blanco
  S=st||(SLOT>1?slotBlank():planoEjemplo());      // una pestaña que no es la primera empieza con su plano en blanco
  var escAntes=st&&escFalta(st);if(st)st.escv=1;resetHistory();          // lo guardado a una escala que el escalímetro no trae
  vLoadLocal();mcLoadLocal();
  loadLayers();loadMeasPrefs();prLoad();fdLoad();
  gBg=el(svgEl,"g",{id:"gBg"});gDyn=el(svgEl,"g",{id:"gDyn"});gOv=el(svgEl,"g",{id:"gOv"});
  panLoad();buildTools();bindStage();bindKeys();panBuild();
  $("tabPlan").addEventListener("click",function(){showTab("plan")});
  $("tabList").addEventListener("click",function(){showTab("list")});
  $("segMat").addEventListener("click",function(){setListMode("mat")});
  $("segPre").addEventListener("click",function(){setListMode("prec")});
  $("bCot").addEventListener("click",function(){openCotizar()});
  $("segCar").addEventListener("click",function(){setListMode("car")});
  $("segMed").addEventListener("click",function(){setListMode("meas")});
  $("segUni").addEventListener("click",function(){setListMode("uni")});
  $("bUndo").addEventListener("click",function(){undo()});
  $("bRedo").addEventListener("click",function(){redo()});
  $("bMenu").addEventListener("click",function(e){e.stopPropagation();openMenu()});
  $("layBtn").addEventListener("click",function(e){e.stopPropagation();toggleLayers()});
  if(window.ResizeObserver)try{new ResizeObserver(layFit).observe($("insp"))}catch(_){}
  $("recBtn").addEventListener("click",function(e){e.stopPropagation();var lp0=$("layers");if(lp0)lp0.hidden=true;openRec()});
  $("zIn").addEventListener("click",function(){zoomAt(1.35)});
  $("zGrid").addEventListener("click",gridCycle);
  $("zLock").addEventListener("click",lockToggle);
  $("zOut").addEventListener("click",function(){zoomAt(1/1.35)});
  $("zFit").addEventListener("click",function(){fitBox(planBox())});
  $("zHome").addEventListener("click",homeTap);
  $("dlg").addEventListener("click",function(e){if(e.target===$("dlg"))$("dlg").hidden=true});
  /* en el celular, al escribir un número la barra de ajustes sube para que el teclado no la tape */
  var coarse=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches,ib=$("insp");
  if(coarse){
    ib.addEventListener("focusin",function(e){if(e.target.tagName==="INPUT")ib.classList.add("top")});
    ib.addEventListener("focusout",function(){setTimeout(function(){if(!ib.contains(document.activeElement))ib.classList.remove("top")},150)});
  }
  document.addEventListener("pointerdown",function(e){
    var lp=$("layers");
    var tc=$("dtC");
    if(lp&&!lp.hidden&&!lp.contains(e.target)&&!$("layBtn").contains(e.target)&&!(tc&&tc.contains(e.target)))lp.hidden=true;
    var m=$("menu");if(m.hidden)return;
    if(!m.contains(e.target)&&!$("bMenu").contains(e.target))m.hidden=true;
  },true);
  var sheetKey="";
  onChange=function(user){
    fixSel();
    if(rafId){cancelAnimationFrame(rafId);rafId=0}
    if(user)mosGen++;                                  // algo cambió: las otras hojas revisan si les toca volver a dibujarse
    /* otra hoja u otro papel: la vista se ajusta a lo nuevo */
    var sk=curHojaId(S)+"|"+PW+"x"+PH,sw=mosSwapped,nuevo=mosOn()&&mosFix();mosSwapped=false;
    if(sheetKey===""){sheetKey=sk}
    else if(sk!==sheetKey){
      var otra=sheetKey.split("|")[0]!==sk.split("|")[0];
      sheetKey=sk;
      /* varias hojas a la vez: si la hoja nueva ya se veía, la vista se queda donde estaba; si cambió qué hojas se ven (o se cambió de hoja
         sin pasar por el corrimiento, como al cargar otro plano), se ajusta a todas */
      if(stage&&stage.clientWidth){
        if(mosOn()){if(nuevo||!sw)mosFit(14);else{clampView();applyView()}}
        else if(otra)fitBox(planBox());else{clampView();applyView()}
      }
    }else if(nuevo&&stage&&stage.clientWidth)mosFit(14);   // se agregó o se borró una hoja que cambia cuáles se ven
    render();renderInsp();updateUndo();updateBadge();renderHojas();recUI();slotTitle();
    if(listOn)refreshList();
    if(user){userEdited=true;saveLocal();scheduleDbSave();bkCambio()}
    rvPronto();
  };
  var first=true;
  function onSize(){
    if(!stage.clientWidth||!stage.clientHeight)return;
    if(first){first=false;if(mosOn()){mosFix();mosFit(14);render()}else fitBox(planBox())}
    else{clampView();applyView();renderOverlay()}
  }
  /* ResizeObserver no existe en navegadores viejos: ahí se usa el aviso de cambio de tamaño de la ventana */
  if(typeof ResizeObserver==="function")new ResizeObserver(onSize).observe(stage);
  else{window.addEventListener("resize",onSize);setTimeout(onSize,0);setTimeout(onSize,300)}
  try{render();updateUndo();updateBadge();layersUI();renderHojas();recUI()}
  catch(err){
    /* si lo guardado viniera dañado, se aparta una copia y se arranca con el plano de ejemplo */
    try{localStorage.setItem(PKEY+"-danado",localStorage.getItem(PKEY)||"")}catch(_){}
    S=SLOT>1?slotBlank():planoEjemplo();resetHistory();sel=null;ms=null;
    render();updateUndo();updateBadge();
  }
  atInit();   // el botón atrás del teléfono cierra de a una lo que esté abierto
  atEscInit();   // y Esc, en el ordenador
  lgInit();   // el largo que se escribe al trazar vale hasta que se toque otra cosa
  tkTips();   // la tecla de acercar, alejar, ver todo, atrás y adelante, en su burbuja
  initCaps();
  bkInit();
  rvPronto();
  var porEnlace=location.hash.indexOf("#p=")===0;enlAlAbrir();window.addEventListener("hashchange",enlAlAbrir);   // si se llegó tocando un enlace del plano
  if(escAntes&&escArregla(stAt))ESC_HECHO="Pasó a "+escTxt()+" (escalímetro); las medidas no cambian.";
  slotTitle();slotSyncBind();setTimeout(function(){slotAviso(0)},500);
  if(document.fonts&&document.fonts.load){
    Promise.all([document.fonts.load("400 17px 'Patrick Hand'"),document.fonts.load("700 30px Caveat")]).then(function(){render()},function(){});
  }
  if(!st&&SLOT===1&&!porEnlace&&!tourSeen())tourAuto();                 // la primera vez en este aparato: «Primeros pasos»
  else if(!st)setHint(COARSE?"Un dedo desplaza el plano. Para mover una pieza, mantenla presionada un momento":"Toca un símbolo para moverlo",6500);
  window.__plano={
    state:function(){return JSON.stringify(S)},medidas:medAbrir,medPoner:medPoner,
    slot:function(){return{n:SLOT,key:PKEY,shared:SLOT_SHARED}},slotLost:function(){return SLOT_LOST},
    fuera:function(){return dibujoFuera()},traer:traerDibujo,
    unidad:function(){return{un:unKey(),dc:unDec(),zc:unZeros(),ab:unAb()}},
    lenText:function(u){return lenText(u)},
    parseLen:function(t,d){return parseLen(t,d)},
    angOf:function(id){var w=wallOf(id);return w?angOf(w):null},
    setAng:function(id,d,piv){var w=wallOf(id);if(!w)return false;if(piv)angPivot=piv;var r=setWallAngle(w,d);if(r)commit();return r},
    angPerp:function(id){var w=wallOf(id);return w?angPerp(w):null},
    dimOf:function(id){var d=objOf("dim",id);return d?JSON.parse(JSON.stringify(d)):null},
    arBend:function(id){var d=objOf("dim",id);return d?arBendPt(d):null},
    arDist:function(id,x,y){var d=objOf("dim",id);return d?arDist(d,{x:x,y:y}):null},
    arLast:function(){return JSON.parse(JSON.stringify(arLast))},
    arSetLast:function(o){arLast=arClean(o)},
    arGeom:function(id){var d=objOf("dim",id),G=d&&arGeom(d);return G?{L:G.L,sh:G.sh,cv:G.cv,P1:G.P1,P2:G.P2}:null},
    symw:function(){return SYMW.map(function(w){return{id:w.id,mk:w.mk,sym:w.sym,x:w.x,y:w.y,d:w.e.getAttribute("display"),t:(w.e.getAttribute("transform")||"").slice(0,24)}})},
    snOn:function(){return snOn()},snSet:function(v){snSet(v);render()},snForma:function(){return snF()},snFormaSet:function(v){snFSet(v);render()},snLead:function(id){for(var i=0;i<SNL.length;i++)if(SNL[i].id===id&&SNL[i].ld)return{fm:SNL[i].ld.fm,pts:SNL[i].ld.pts,L:SNL[i].ld.L,hs:SNL[i].hs};return null},
    pwFace:function(){return pwFace()},dock:function(){return{on:dockOn(),wide:dockWide(),lv:DK.lv,cat:DK.cat,top:DK.top,mode:PAN.dock,strip:DKEL?[].map.call(DKEL.strip.querySelectorAll(".db"),function(b){return(b.getAttribute("data-tool")||"")+"|"+b.textContent}):[]}},dockSet:function(v){dockSet(v)},dockLevel:function(l,c){dockLevel(l,c)},
    dkq:function(){var q=DKEL&&DKEL.q;return{on:dkqOn(),cap:DKQ.cap,w:DKQ.w,sep:DKEL?!DKEL.qs.hidden:null,ids:q?[].map.call(q.querySelectorAll(".dq"),function(b){return b.getAttribute("data-q")}):[],act:q?[].map.call(q.querySelectorAll(".dq.on"),function(b){return b.getAttribute("data-q")}):[],rank:DKQ.o.slice(),last:DKQ.l,reg:dkqItems().order.slice(),u:JSON.parse(JSON.stringify(DKQ.u)),sc:JSON.parse(JSON.stringify(DKQ.sc))}},
    dkqUse:function(id,w){dkqUse(id,w);dockSync()},dkqSeed:function(u,o,l){DKQ.u=u||{};DKQ.o=o||[];DKQ.l=l||"";dkqSave();DKQ.dirty=1;dockSync()},dkqReset:function(){dkqReset()},dkqSet:function(v){dkqSet(v)},dkqScore:function(id){return dkqScore(id,Date.now())},dkqLoad:function(){dkqLoad();DKQ.dirty=1;dockSync()},sn:function(){return SNL.map(function(it){return{id:it.id,px:it.s.x,py:it.s.y,bx:it.bx,by:it.by,lx:it.lx,ly:it.ly,r:it.r,hs:it.hs,fl:it.flush?1:0,rot:it.rot,hidden:it.w.e.getAttribute("display")==="none"}})},
    dimAng:function(id){var d=objOf("dim",id);return d?dimAngOf(d):null},
    setDimAng:function(id,deg,piv){var d=objOf("dim",id);if(!d)return false;if(piv)angPivot=piv;var r=setDimAngle(d,deg);if(r)commit();return r},
    setDimLen:function(id,m,piv){var d=objOf("dim",id);if(!d)return false;if(piv)angPivot=piv;var r=setDimLen(d,m);if(r)commit();return r},
    dimSynced:function(id){var d=objOf("dim",id);return d?dimSynced(d):null},
    dimAjustar:function(id){selectObj({kind:"dim",id:id});dimAjustarDibujo()},
    calibrar:function(wid,n,soloEscala,piv){var w=wallOf(wid);if(!w)return false;if(piv)angPivot=piv;var g=wallGeom(w),P=angPivot==="b"?g.B:g.A;return ajustarMedida(g.L,n,P.x,P.y,!!soloEscala)},
    dimColor:function(id){var d=objOf("dim",id);return d?{key:dimColKey(d),hex:dimColHex(d),own:d.col||null}:{key:dimColKey(null),hex:dimColHex(null)}},
    pivote:function(p){if(p)angPivot=p;return angPivot},
    pan:function(){return{solo:PAN.solo,cp:panCompact(),cpRaw:PAN.cp,min:PAN.min,fan:fanTools(),open:FAN.open,hot:FAN.hot,items:FAN.items.map(function(i){return i.k}),busy:panBusyOn}},soloSet:soloSet,panCompactSet:panCompactSet,panSync:panSync,
    fanAt:function(cx,cy){var p=toWorld(cx,cy);fanOpen(cx,cy,p.x,p.y)},fanPick:function(k){var it=FAN.items.filter(function(i){return i.k===k})[0];if(it)fanPick(it);return !!it},fanHover:fanHover,fanUp:fanUp,fanClose:fanClose,
    rooms:function(){return rmInfos().map(function(i){return{id:i.r.id,n:i.r.n,ok:i.ok,dup:!!i.dup,area:i.area,perim:i.perim,ht:i.ht,hav:i.hav,roof:!!i.roof,vol:i.vol,gross:i.gross,open:i.open,net:i.net,ceil:i.ceil,paint:i.paint,lab:i.lab,faces:i.faces?i.faces.map(function(f){return{len:f.len,gross:f.gross,open:f.open,net:f.net,items:f.items.map(function(t){return{lab:t.lab,k:t.k,w:t.w,h:t.h,area:t.area}})}}):[]}})},
    doorInfo:function(id){var v=null,i;for(i=0;i<S.wins.length;i++)if(S.wins[i].id===id)v=S.wins[i];var sp=v&&winSpan(v);if(!sp)return null;var d=doorLeaf(v,sp);return{Hx:d.Hx,Hy:d.Hy,Ex:d.Ex,Ey:d.Ey,L:d.L,x1:sp.x1,y1:sp.y1,x2:sp.x2,y2:sp.y2}},
    roomFaces:function(){return rmFaces().map(function(f){return{n:f.pts.length,area:f.area}})},
    roomsAuto:roomsAuto,roomTap:roomTap,roomDlg:roomDlg,roomsDlg:roomsDlg,roomCounts:rmCounts,roomTotals:rmTotals,
    paint:function(){return{manos:rmManos(),rinde:rmRinde()}},
    paper:function(){var g=el(null,"g",{}),ru=0,mg=0,ps;paperLines(g);Array.prototype.forEach.call(g.querySelectorAll("line"),function(l){if(l.getAttribute("stroke")===MARG)mg++;else ru++});ps=g.querySelectorAll("path");return{lines:ru,margin:mg,paths:ps.length,d:ps.length?ps[0].getAttribute("d").length:0,kind:paperKind()}},
    paperSet:function(v){paperSet(v)},
    objs:function(){return JSON.parse(JSON.stringify(objsList()))},
    qcArm:function(){qcArm()},qcOpen:function(x,y){qcOpen({x:x,y:y})},
    qcLista:function(x,y){var M=qcMundo({x:x,y:y});return{x0:M.x0,y0:M.y0,nombre:M.nombre,loft:!!M.loft,techo:M.techo,B:M.B,p:M.p,puedeLoft:!!qcLoftCabe(M),l:qcBuscar(M).map(function(c){return{k:c.E.k,w:c.w,d:c.d,ht:c.ht,side:c.side,sc:c.sc,fr:c.fr,vent:c.vent}})}},
    dzOpen:function(id){sdOpenInst(id)},
    ptLam:function(){var items=dzPlacedAll().map(function(a){return{lab:a.lab,res:dzRunOf(a.o,a.ud,a.ppm),o:a.o,ud:a.ud}}),G=dzGroups(items,dzKerf(),dzTrim()),n=0;G.groups.forEach(function(g){if(g.pack&&g.pack.n)n+=g.pack.sheets.length});return{muebles:items.length,laminas:n}},
    ptCuenta:function(){var R=ptPartes();var o={mal:R.mal};for(var k in R.p)o[k]=R.p[k].length;return o},openPdfTodo:function(){openPdfTodo()},
    ptTipos:function(){var all=dzPlacedAll(),items=all.map(function(a){return{lab:a.lab,res:dzRunOf(a.o,a.ud,a.ppm),o:a.o,ud:a.ud}}),G=dzGroups(items,dzKerf(),dzTrim());G.multi=true;G.mue=dzvMue(items);var P=dzpBuild(G,"el plano"),c={};P.forEach(function(q){c[q.t]=(c[q.t]||0)+1});return{n:all.length,mue:G.mue.length,names:G.mue.map(function(m){return m.name+" x"+m.n}),tipos:c,total:P.length}},objAdd:function(t,x,y){var o=objAdd(t,{x:x,y:y});return o?o.id:null},objArm:objArm,objLabs:obLabs,objSteps:function(id){var o=objsList().filter(function(q){return q.id===id})[0];return o?obSteps(o):0},objHit:function(x,y){return objPick({x:x,y:y},true)},dxf:function(u){return buildDXF(measData(),u||"m")},measSecs:function(){return measSections(measData(),false).map(function(x){return{k:x.k,title:x.title,head:x.head,rows:x.rows}})},
    magnet:function(x,y,px){return magnetPick({x:x,y:y},(px||18)/view.k)},imanOn:function(){return imanOn()},imanSet:function(v){imanSet(v)},sfOn:function(){return sfOn()},ssDef:function(){return ssDef()},ssDefReset:function(){ssdV=null},symSp:function(){return symSp()},spSet:function(v){spSet(v)},ssSet:function(v){ssSet(v)},sfSet:function(v){sfSet(v);render()},symK:function(id){var s=symById(id);if(!s)return null;var kd=symKd(s);return{ty:symTy(s),kn:symKn(s),kd:kd,half:symHalf(s),hit:symHitR(s),mark:symIsMark(s,kd),box:symBox(s),own:tsOk(s.ts)}},symW:function(){return SYMW.length},symSink:function(id){var s=symById(id);if(!s)return null;var g=el(null,"g",{}),old=TXSINK;TXSINK=[];try{symDraw(g,s,computeRefs(),false);return TXSINK.slice()}finally{TXSINK=old}},afOn:function(){return afOn()},afSet:function(v){afSet(v)},ejOn:function(){return ejOn()},ejSet:function(v){ejSet(v)},
    mosSet:mosSet,mosHit:mosHit,mosPref:mosPref,
    mosInfo:function(){var on=mosOn(),L=on?mosLay():null,gs=document.querySelectorAll("#gDyn > .mosg");return{on:on,pref:mosPref(),eff:mosEff(),win:on?L.w:[S.hojas?S.cur:0],cols:mos.cols,cur:S.hojas?S.cur:0,groups:gs.length,
      tf:Array.prototype.map.call(gs,function(g){return g.getAttribute("transform")}),pos:L?L.pos:null,box:mosBox(),view:{cx:view.cx,cy:view.cy,k:view.k},
      ext:mosxTiles().map(function(t){return{key:t.key,n:t.n,id:t.id,nm:t.v.n,pw:t.v.pw,ph:t.v.ph}}),extList:mosxList().slice()}},
    ej:function(){var d=drag,st=d&&d.ej,q=d?(d.kind==="dimend"||d.kind==="node"?d.mag:d.b):null;return{kind:d?d.kind:null,arm:!!(st&&st.arm),lk:st&&st.lk?{k:st.lk.k,v:st.lk.v}:null,lbl:ejLabel(d),
      b:q?{x:q.x,y:q.y,lb:q.lb||"",gx:!!q.gx,gy:!!q.gy,gd:!!q.gd}:null}},lupaOn:function(){return lupaOn()},lupaSet:function(v){lupaSet(v)},
    lupa:function(){return lupaEl?{err:lupaErr,hidden:lupaEl.hidden,vb:lupaSvg.getAttribute("viewBox"),tf:lupaEl.style.transform,w:lupaEl.style.width,uses:lupaSvg.querySelectorAll("use").length,refs:Array.prototype.map.call(lupaSvg.querySelectorAll("use"),function(u){return u.getAttribute("href")}),nox:lupaEl.className==="nox",info:lupaLast,gn:lupaG?lupaG.querySelectorAll(":scope > :not(.ejg)").length:0,gg:lupaG?lupaG.querySelectorAll(".ejg").length:0,lbl:lupaLb&&!lupaLb.hidden?lupaLb.textContent:"",lbc:lupaLb?lupaLb.className:"",lbt:lupaLb?lupaLb.style.transform:""}:null},
    techoEn:function(i,x,y){return rmCeilAt(i,x,y)},
    rcoords:function(){var D=measData();return{rows:D.rec,lines:D.recLines,csv:measCSV(D),sections:measSections(D,false).map(function(q){return{k:q.k,title:q.title,head:q.head,rows:q.rows}})}},
    capas:function(){var eff={};LYR_KEYS.forEach(function(k){(S[k]||[]).forEach(function(o){var y=lyrOf(o);if(y)eff[o.id]=y})});return JSON.parse(JSON.stringify({lyr:S.lyr||[],lyg:S.lyg||{},act:lyrActive(),flags:{lyr:LAY.lyr,lyr0:LAY.lyr0,act:LAY.act},any:lyrAny(),n:layerCount(),eff:eff,stored:localStorage.getItem(LKEY)}))},
    unifilar:function(){var D=ufData();return JSON.parse(JSON.stringify({ok:D.ok,noPanel:D.noPanel,svc:D.svc,text:ufText(D),panels:D.panels.map(function(Q){return{ref:Q.ref,title:Q.title,tot:Q.tot,ft:Q.ft,farm:Q.farm,rows:Q.rows.map(function(r){return{name:r.name,amp:r.amp,poles:r.poles,lv:r.lv,l1:r.l1,l2:r.l2,l3:r.l3}})}})}))},
    uniPages:function(){return ufPages().map(function(p){return{k:p.k,n:p.n,blocks:p.bl.map(function(e){return e.b.k})}})},
    altura:function(id){var s=symById(id);return s?{h:symAltura(s),def:symAlturaDefAt(s),own:typeof s.ah==="number"?s.ah:null}:null},alturaTxt:function(ids){return alturaTxt(ids.map(symById).filter(Boolean))},
    grid:function(){return{gm:S.par.gm,gl:S.par.gl,gp:S.par.gp,gs:grStep()}},grCol:grCol,gridCycle:gridCycle,
    cambiar:function(j){var s2=ensureShape(typeof j==="string"?JSON.parse(j):j);if(s2){S=s2;commit()}},
    copia:{leer:bkLeer,poner:function(o){bkPoner(o);bkSync()},set:bkSet},
    revisar:function(){return rvCorrer().map(function(o){return{k:o.k,c:o.c,sev:o.sev,t:o.hn+o.t,w:o.w,x:o.x,y:o.y,fix:!!o.fix,fixes:(o.fixes||[]).map(function(f){return f.l})}})},
    rvArreglar:rvArreglar,rvTodo:rvTodo,rvIr:function(i){rvCorrer();rvIr(i)},
    fabArma:function(id,w,l,o){var r=mfArma(mfTipo(id),w,l,o||{});return r.msg?{msg:r.msg}:{lleva:r.lleva,mo:r.mo,mat:r.mat,syms:r.st.syms.length,objs:(r.st.objs||[]).length,pipes:(r.st.pipes||[]).length}},
    fabPon:function(id,w,l,o){var T=mfTipo(id),r=mfArma(T,w,l,o||{});return r.msg?r.msg:mfPon(T,r)},fabTablero:mfTablero,
    mach:function(){openMachotes()},buscar:function(q){openBuscar(q)},bq:function(q){var r=bqBuscar(q);return r&&r.map(function(x){return x.g+": "+x.n})},tour:function(){return TOUR.i},
    cot:function(){return cqCalc()},
    /* las cotizaciones de obra (una por oficio, o «res»: el resumen) */
    acabOpen:function(id){acabOpen(id)},frOpen:function(id){frOpen(id)},acab:function(){return acabParedes().map(function(q){var o={id:q.w.id,L:q.L,ht:q.ht,area:q.area,ac:q.w.ac||null};["p","m"].forEach(function(k){o[k]=q.caras[k]});return o})},cotObra:function(t){var D=coDatos(),q=t==="res"?coResumen(D):coQ(t,D);return{total:q.total,sMO:q.sMO,sMat:q.sMat,sOt:q.sOt,mo:q.mo,lin:(q.lin||[]).map(function(l){return{k:l.k,d:l.d,q:l.q,un:l.un,p:l.p,t:l.t,on:l.on}}),mats:(q.mats||[]).map(function(m){return{k:m.k,q:m.q,t:m.t,on:m.on}}),todos:(q.todos||[]).map(function(g){return{t:g.t,total:g.q.total,on:g.on}}),desc:q.desc,texto:cqTexto(q),g:JSON.parse(JSON.stringify((S.cot&&S.cot.g)||{}))}},cotTexto:function(){return cqTexto(cqCalc())},cotPDF:function(){return cqPDF().then(function(r){return{n:r.paginas.length,size:r.blob.size,pdf:Array.from(new Uint8Array(r.paginas[0].jpeg))}})},
    load:function(j){var s2=ensureShape(typeof j==="string"?JSON.parse(j):j);if(s2){S=s2;resetHistory();sel=null;ms=null;onChange(false)}},
    buildPrint:buildPrint,openVista:openVista,vp:function(){return{i:VP.i,z:VP.z,total:VP.pp?VP.pp.total:0}},
    setDL:function(d){DL=d},
    exportPDF:exportPDF,
    flush:function(){if(rafId){cancelAnimationFrame(rafId);rafId=0}render()},
    get:function(){return{S:S,sel:sel,ms:ms,view:view,tool:TOOL,hist:hist.length,hi:hi,drag:drag?drag.kind:null}},
    cj:function(){return S.cj?JSON.parse(JSON.stringify(S.cj)):null},
    setCj:function(o){var l=cjClean(o);if(l)S.cj=l;else delete S.cj;commit()},
    fondo:function(){var f=fondoAct();return{g:f?JSON.parse(JSON.stringify(f.g)):null,im:f&&f.im?{w:f.im.w,h:f.im.h,n:f.im.s.length}:null,edit:fdEdit,mode:fdMode,cal:fdCal?fdCal.pts.length:-1,imgs:Object.keys(FDI).length,stored:(function(){try{return(localStorage.getItem(FDKEY)||"").length}catch(_){return-1}})()}},
    grpLayers:function(){return{flags:JSON.parse(JSON.stringify(LAY.grp)),count:layerCount(),active:grpActive().map(function(x){return x.g}),stored:localStorage.getItem(LKEY)}},
    fondoSet:function(p){var f=fondoAct();if(!f)return false;["x","y","k","r","op","on","pdf"].forEach(function(k){if(p[k]!==undefined)f.g[k]=p[k]});commit();return true},
    fdPdfJpeg:function(a){var b=fdPdfJpeg(new Uint8Array(a));return b?b.size:0},
    sheetJPG:function(i){var pp=pdfPages(),sh=sheetFor(i,pp.pages,pp.nH);return rasterSheet(sh).then(function(r){var b='',k;for(k=0;k<r.jpeg.length;k+=8192)b+=String.fromCharCode.apply(null,r.jpeg.subarray(k,k+8192));return btoa(b)})},
    sheetTexts:function(i){var pp=pdfPages(),sh=sheetFor(i,pp.pages,pp.nH);return{w:sh.w,h:sh.h,total:pp.total,texts:sh.texts.map(function(t){return{x:t.x,y:t.y,s:t.s,size:t.size,anchor:t.anchor,rot:t.rot,hand:t.hand,fill:t.fill}})}},
    cajasPDF:function(){var g=document.createElementNS(NS,"g");drawPlan(g,false);return g.querySelectorAll(".cajab").length},
    calc:function(){return JSON.parse(JSON.stringify(calcResult()))},aco:function(){return JSON.parse(JSON.stringify(calcResult().aco||null))},acoBom:function(){return JSON.parse(JSON.stringify(acoBom(1.1)))},acoLines:function(){return acoLines(calcResult().aco)},acoTramo:acoTramo,calcVA:calcVA,calcItems:function(){return JSON.parse(JSON.stringify(calcItems()))},
    openCirc:openCirc,openTubo:openTubo,circuits:function(){var R=recResult();return R.ok?R.circuits.map(function(c){return{n:c.n,name:c.name,kind:c.kind,label:c.label,brk:c.brk,cab:c.cab,ct:c.ct,cn:c.cn,ch:c.ch,fix:c.fix,tag:c.tag,ob:c.ob,oc:c.oc,nm:c.nm,db:c.db,dc:c.dc,ids:c.ids.slice(),sal:c.sal,tubo:c.tubo,h:c.h,refs:c.refs,segs:c.segs.map(function(s){return[s.a,s.b,s.ln?s.v:"t"]})}}):[]},
    registros:function(){var R=recResult();return R.ok?{nuevos:R.reg.nuevos,luz:Object.keys(R.reg.luz)}:null},
    orden:function(){var m=ordModo();return m?{key:m.key,cur:m.cur,seq:m.seq.map(function(e){return[e.from,e.id]})}:null},
    tr:function(){return S.tr?JSON.parse(JSON.stringify(S.tr)):null},setTr:function(o){if(o&&Object.keys(o).length)S.tr=o;else delete S.tr;commit()},
    ducStart:ducStart,ducSug:ducSugerencias,duc:function(){var m=ducModo();return m?{pts:m.pts,ids:m.ids,n:ducPlan(m,{}).orden.map(function(x){return x.id}),c:ducPlan(m,{}).cambios}:null},
    tubos:function(){
      var R=recResult();if(!R.ok||!R.tb)return null;var TB=R.tb;
      return JSON.parse(JSON.stringify({tubes:TB.tubes.map(function(T){return{bid:T.bid,on:T.on,ord:T.ord,dia:T.dia,L:T.L,N:T.N,f:T.f,av:T.av}}),runs:TB.runs.map(function(r){return{n:r.n,k:r.k,L:r.L,dia:r.dia,ns:r.ns,pz:r.pz,cup:r.cup,cur:r.cur,cb:r.cb,ct:r.ct,abr:r.abr}}),
        cup:TB.cup,cur:TB.cur,cb:TB.cb,ct:TB.ct,tor:TB.tor,dias:TB.dias,avisos:TB.avisos,abrD:R.abrD,tuboD:R.tuboD,tubo:R.tubo,abr:R.abr,cab:R.cab,cabT:R.cabT,
        cs:R.circuits.map(function(c){return{n:c.n,name:c.name,tubo:c.tubo,tw:c.tw,m:c.m,mw:c.mw,pd:c.pd,pdo:c.pdo,rz:c.rz,rzo:c.rzo,drops:c.drops,rx:c.rx,dia:c.dia,abr:c.abr,duc:c.duc,cab:c.cab,nc:c.nc,rid:c.rid,
          segs:c.segs.map(function(q){return{a:q.a,b:q.b,m:q.m,hz:q.hz,vz:q.vz,sl:q.sl,v:q.v,z:q.z,sh:q.sh,la:q.la,lc:q.lc,dia:q.dia,tk:q.tk,fs:q.fs,leaf:q.leaf,abr:q.abr}})}})}));
    },
    cabT:function(){return JSON.parse(JSON.stringify(recResult().cabT||{}))},regs:function(){var R=recResult();return R.ok?JSON.parse(JSON.stringify({rg:R.P.rg,nuevos:R.reg.nuevos,luz:R.reg.luz,cs:R.circuits.map(function(c){return{name:c.name,kind:c.kind,reg:c.reg,tubo:c.tubo,m:c.m,pd:c.pd,drops:c.drops}})})):null},cOf:function(){return recResult().cOf},cc:function(){return S.cc?JSON.parse(JSON.stringify(S.cc)):null},cq:function(){return S.cq?JSON.parse(JSON.stringify(S.cq)):null},
    circMove:function(ids,n){var R=recResult();circMove(ids,n==="new"?"new":R.circuits[n-1])},circSet:function(n,p){var R=recResult();circSet(R.circuits[n-1],p)},circAuto:circAuto,
    openCompartir:openCompartir,listaTexto:listaTexto,cp:function(){return{runs:CP.runs,has:!!CP.blob,n:CP.n}},cpReset:function(){cpCancel();CP.blob=null;CP.sig="";CP.p=null},
    openCajetin:openCajetin,cjEscala:cjEscala,cjChoques:function(){var r=cjChoques();return{txt:r.txt.length,sym:r.sym.length,dim:r.dim.length,wall:r.wall.length,n:r.n}},
    setView:function(cx,cy,k){view.cx=cx;view.cy=cy;if(k)view.k=k;clampView();applyView();renderOverlay()},
    viewBox:function(){return svgEl.getAttribute("viewBox")},
    bom:computeBOM,
    hv:function(){return hojaViews().map(function(v){return{i:v.i,id:v.id,n:v.n,act:v.act,pw:v.pw,ph:v.ph,ppm:v.ppm,syms:v.syms.length,walls:v.walls.length,txts:v.txts.length}})},
    goHoja:goHoja,addHoja:addHoja,removeHoja:removeHoja,moveHoja:moveHoja,renameHoja:renameHoja,setSheet:setSheet,refs:computeRefs,
    pick:function(x,y,any){return pickObj({x:x,y:y},!!any)},
    vers:function(){return VER},
    lay:function(){return LAY},
    meas:measData,
    dxf:function(u){return buildDXF(measData(),u||"m")},
    csv:function(){return measCSV(measData())},
    zip:function(){return makeZip([{name:"a.txt",data:utf8("hola")},{name:"b.txt",data:utf8("mundo")}])},
    planZip:function(){return enlZip().then(function(z){return Array.from(z)})},enlace:function(){return enlArma()},
    mac:function(){return MC},
    macCapture:mcCapture,
    macSave:mcSaveNamed,
    macPut:function(id){var it=mcFind(id);return it?mcInsert(it):false},
    macNew:function(id){var it=mcFind(id);return it?mcNewPlan(it):false},
    macDel:mcRemove,
    room:mcRoom,
    blank:newBlankPlan,
    selmulti:function(items){selectMulti(items)},
    lkTodo:function(){lkSoltarTodo()},
    roomAt:function(x,y){var r=roomAt({x:x,y:y});return r&&r.n},toq:function(){return JSON.stringify(TOQ)+' '+TOOL},
    lz:{data:function(id){return lzData(symById(id))},calc:function(id){var q=rmInfoOf(id),r=lzCalc(q,lzDe(q),lzCfg(q.r));return{avg:r.avg,min:r.min,ind:r.ind,n:r.n,w:r.w}},nec:function(id,p){var q=rmInfoOf(id),r=lzNecesarias(q,lzPreData(p||lzCfg(q.r).p),lzCfg(q.r),[]);return{n:r.n,nx:r.nx,ny:r.ny,pts:r.pts,avg:r.r.avg}},cfg:function(id){return lzCfg(ambRoom(id))},dlg:lzDlg,ies:lzIES,ff:lzFF,mapa:lzMapaOn,dist:function(d){var x=lzDist(d);return{up:x.up,i0:x.I(0)}}},
    selone:function(kind,id){selectObj({kind:kind,id:id})},
    tabFit:function(id){var o=null;S.syms.forEach(function(q){if(q.id===id)o=q});if(!o)return null;var r=tabFit(o);
      return{sum:r.sum,rows:r.rows,fix:r.fix.map(function(f){return{k:f.k,t:f.t,dx:f.dx,dy:f.dy,ah:f.ah}}),zone:r.geo&&r.geo.z?{fd:r.geo.z.fd,full:r.geo.z.full,wz:r.geo.z.Wz,dz:r.geo.z.Dz}:null}},
    holdms:function(){return HOLD_MS},
    rec:function(){return JSON.parse(JSON.stringify(recResult()))},
    rvf:function(){var F=recFiltro();return{m:RVF.m,key:F?F.key:"",ncs:F?F.cs.length:0,ch:F&&F.ch?F.ch.slice():null}},
    atClose:atClose,at:function(){return{on:AT.on,has:AT.has,ios:AT.ios}},
    openRec:openRec,
    facil:function(t){var r=planDesdeTexto(t);return r.st?{ok:1,plano:JSON.stringify(r.st),avisos:r.avisos,resumen:r.resumen}:{ok:0,err:r.err,errores:r.errores}},
    facilTexto:facilTexto,
    iaTexto:iaArchivoTexto,
    iaProbar:function(t){var x=iaLeer(t);if(!x)return{ok:0,no:1};var r=iaCambios(x);return r.st?{ok:1,plano:JSON.stringify(r.st),lineas:r.lineas,avisos:r.avisos,notas:r.notas,items:r.items}:{ok:0,err:r.err,avisos:r.avisos,notas:r.notas}},
    selMulti:function(k,keep){if(!keep)setTool("multi");selectMulti(k.map(function(s){var a=s.split(":");return{kind:a[0],id:a[1]}}))},
    msAdd:function(k){msAddItems(k.map(function(s){var a=s.split(":");return{kind:a[0],id:a[1]}}))},
    selOne:function(s){var a=s.split(":");setTool("select");selectObj({kind:a[0],id:a[1]})},
    ambOpen:function(id,t){return ambOpen(id,t)},openCasa:function(v){openCasa();if(v){CASA.v=v;casaRepinta()}},torre:function(o){var D=casaData(),P=casaTorre(D,o);return{w:P.w,h:P.h,q:P.torre.q,junto:P.torre.junto,pisos:P.torre.pisos,paginas:casaTodas(D).length}},amb:function(){return{id:AMB.id,tab:AMB.tab,rot:AMB.rot,open:!!AMB.paint}},
    detCrear:function(rid,hid){return detCrear(rid,hid)},detConvertir:function(h,r){return detConvertir(h,r)},detQuitar:function(){return detQuitar()},det:function(){var d=detAct();return d?JSON.parse(JSON.stringify(d)):null},
    obraMuros:function(id){var q=ambList().filter(function(x){return x.r.id===id})[0];if(!q)return null;var M=obraMuros(q);return{block:M.block,yeso:M.yeso,no:M.no,ajenas:M.ajenas}},
    goHoja:function(i){return goHoja(i)},openNiveles:function(){openNiveles()},nivSubidas:function(){return nivSubidas()},nivFaltas:function(){return nivFaltas().map(function(f){return{t:f.t,p:f.p,txt:f.txt,suave:!!f.suave}})},
    nivLuz:function(){return nivLuz()},pipeRows:function(){return pipeListRows()},hojaNombres:function(){return hojaViews().map(function(v){return v.n})},
    ac:function(id){var q=ambList().filter(function(x){return x.r.id===id})[0];if(!q)return null;var V=acRevisar(q);return{av:V.av,cons:V.cons,paso:V.paso,n:V.L.length}},
    acArregla:function(id,i){var q=ambList().filter(function(x){return x.r.id===id})[0];if(!q)return null;var t=Date.now(),A=acSoluciones(q);acAplicar(q,A,i||0);return{n:A.L.length,sin:A.L[i||0].sin,ms:Date.now()-t}},
    ambCaras:function(id){var q=ambList().filter(function(x){return x.r.id===id})[0];return q?ambCaras(q):null},
    dbModelos:function(id,kind,opt){var antes=JSON.stringify(DIS),q=ambList().filter(function(x){return x.r.id===id})[0],R=q&&dbRoom(q);if(!R)return null;DIS.kind=kind;if(opt){if(kind==="bano")DIS.duch=opt;else DIS.cama=opt}var out={W:R.W,H:R.H,ab:R.ab.map(function(o){return{lado:o.lado,from:o.from,w:o.w,k:o.k,in:o.in,hmin:o.hmin}}),list:dbSolve(R).map(function(m){return{name:m.name,s:m.s,p:m.p.map(function(z){return{t:z.t,side:z.side,r:z.r.slice(),c:z.c,w:z.w,d:z.d}})}})};Object.assign(DIS,JSON.parse(antes));return out},
    lsOpen:function(t){if(t!=null)LS.txt=t;if(!sdOpen)SDG.stack=[];lsOpen()},lsPoner:function(t){if(t!=null)LS.txt=t;lsPoner()},lsTexto:function(i){return lsTexto(i)},
    lsArma:function(t,W0){var A=lsArma(t,2*cotaHalf()/S.ppm,W0);return A&&{W:A.W,H:A.H,rooms:A.rooms.map(function(r){return{n:r.n,tipo:r.tipo,w:r.w,l:r.l,x0:r.x0,y0:r.y0}})}},
    grCalc:grCalc,grLibre:function(){return grLibre()},grOpen:function(id){grOpen(id)},grDatos:function(i,id){return grDatos(i,id)},
    rmPolys:function(){return rmInfos().filter(function(q){return q.ok}).map(function(q){return{n:q.r.n,p:q.poly}})},selDim:function(id){selectObj({kind:"dim",id:id})},
    endCuenta:function(){return endCuenta()},endBoton:function(){return endBoton()},distribOpen:function(id,k){return distribOpen(id,k)},armOpen:function(o){armOpen(o)},arm:function(){return JSON.parse(JSON.stringify({tipo:ARM.tipo,n:ARM.n,w:ARM.w,l:ARM.l,ops:ARM.ops,pega:ARM.pega,kind:ARM.kind,sel:ARM.sel,muebles:ARM.muebles,edit:ARM.edit&&ARM.edit.id}))},
    madHoja:function(i){var P=madPaginas();if(!P[i])return P.length;var s=document.createElementNS(NS,"svg"),g=el(s,"g",{});P[i].draw(g);var z=P[i].size();s.setAttribute("viewBox","0 0 "+z[0]+" "+z[1]);s.setAttribute("style","position:fixed;left:0;top:0;width:100vw;background:#fff;z-index:99999");document.body.appendChild(s);return P.length},
    obraBOM:function(){return obraBOM()},obra:function(id){var q=ambList().filter(function(x){return x.r.id===id})[0];if(!q)return null;var P=obraPisoCalc(q),C=obraCieloCalc(q);return{piso:P&&{n:P.n,full:P.T.full,cut:P.T.cut,x:P.T.x,y:P.T.y,cajas:P.cajas,m2:P.m2,pega:P.pega,sisa:P.sisa},cielo:C&&obraCieloFilas(C),casa:obraBlockCasa()}},
    alzOpen:function(wid,sg,it){return alzOpen(wid,sg,it||null)},alzRing:function(){return alzRing()},alzSides:function(id){var s=alzSides(wallOf(id));return{p:{k:s.p.kind,n:s.p.names},m:{k:s.m.kind,n:s.m.names}}},alzPick:alzPick,
    alz:function(){var sc=ALZ.sc;return sc?{wid:ALZ.wid,sg:ALZ.sg,v:ALZ.v,dp:ALZ.dp,m:ALZ.m,sel:ALZ.sel,tg:JSON.parse(JSON.stringify(ALZ.tg)),px:ALZ.px,cam:ALZ.cam?{k:ALZ.cam.k,ox:ALZ.cam.ox,oy:ALZ.cam.oy}:null,L:sc.L,T:sc.T,Hmax:sc.Hmax,Hmin:sc.Hmin,top:sc.top.map(function(q){return[q.x,q.h]}),names:[alzSideName(sc.sides.p,sc.sides.m),alzSideName(sc.sides.m,sc.sides.p)],kinds:[sc.sides.p.kind,sc.sides.m.kind],
      ops:sc.ops.map(function(o){return{id:o.id,x0:o.x0,x1:o.x1,an:o.an,al:o.al,kd:o.kd,lab:o.lab}}),sy:sc.sy.map(function(s){var e=alzDropZ(sc,s);return{id:s.id,x:s.x,z:s.z,tec:s.tec,ref:s.ref,both:s.both,unk:s.unk,own:s.own,t:s.s.t,dr:s.dr?{up:s.dr.up,c:s.dr.c,col:s.dr.col,pn:s.dr.pn,lb:s.dr.lb,L:e?e.L:0}:null}}),
      ob:sc.ob.map(function(o){return{id:o.id,x0:o.x0,x1:o.x1,az:o.az,ht:o.ht,d0:o.d0,d1:o.d1,col:o.col,steps:o.steps||0,name:o.name,np:o.parts?o.parts.length:0,fp:o.foot?o.foot.map(function(l){return l.length}):null}})}:null},
    alzPickOf:function(k,id){var q=alzPickOf(k,id);return q?{wid:q.wid,sg:q.sg||0,item:q.item||null}:null},
    alzCam:function(){return ALZ.cam?{k:ALZ.cam.k,ox:ALZ.cam.ox,oy:ALZ.cam.oy}:null},alzSet:function(k,v){ALZ[k]=v},alzDraw:function(){alzDraw();alzPanel()},alzRender:alzRender,
    msState:function(){return ms?{g:ms.g,n:ms.items.length}:null},precios:function(){return JSON.parse(JSON.stringify(PR))},prMerge:prMerge,prMoneda:prMoneda,prPdf:function(v){PR.pdf=v?1:0},prOfertas:function(k){var f=prFilas(computeBOM()).filter(function(x){return x.key===k})[0];if(!f)return null;var m=prMejor(f);return{usa:m&&m.l,p:m&&m.p,q:f.qty,o:prOfertas(f).map(function(o){return{l:o.l,p:o.p,ref:o.ref,n:o.n}})}},
    prFilas:function(){return prFilas(computeBOM()).map(function(f){return{k:f.key,q:f.qty,u:f.un,s:f.s}})},
    planEnvelope:planEnvelope,
    listPrecios:function(){return listPages().map(function(p){return p.filter(function(i){return i.pr}).length})},
    listItems:function(){return listPages().map(function(p){return p.map(function(i){return i.t+(i.s?":"+i.s:"")+(i.lines&&!i.s?":"+i.lines[0]:"")})})},
    listTotales:function(){var P=listPages();return P[P.length-1].filter(function(i){return i.t==="total"}).map(function(i){return i.s})},
    listHoja:function(){var g=document.createElementNS("http://www.w3.org/2000/svg","g"),P=listPages();for(var i=0;i<P.length;i++)drawListSheet(g,i,P);return g.childNodes.length},prTotales:function(){return prTotales(computeBOM())},facilEjemplo:function(){return FACIL_EJEMPLO},openFacil:openFacil,
    links:function(){return S.links?JSON.stringify(S.links):""},
    sd:function(){return{open:sdOpen,lib:SIM.items.length,ud:Object.keys(UD),defs:S.defs?Object.keys(S.defs):[],ed:SDX?SDX.state():null,stack:SDG.stack.length}},
    sdOpen:sdOpenLib,sdNew:sdNew,sdEdit:function(id){SDG.stack=[];sdEditId(id)},sdClose:sdClose,sdX:function(){return SDX},sdInst:sdOpenInst,sdPlan:sdOpenPlanDz,sdGuia:function(){SDG.stack=[];sdGo(function(r){r.appendChild(sdHead("Guía",{back:sdBack}));dzGuiaSheet()})},
    simPut:function(d){var c=simClean(d);return c?simPut(c):null},simGet:function(id){return UD[id]?JSON.parse(JSON.stringify(UD[id])):null},simLib:function(){return JSON.parse(JSON.stringify(SIM.items))},simDel:simDel,simDup:simDup,
    simParse:simParse,simImport:simImport,simJsonOne:simJsonOne,simJsonCol:simJsonCol,simTemplate:simTemplate,simTpl:function(){return SIM_TPL.map(function(t){return t.id})},simPrims:simPrims,simAi:simAiText,simClean:simClean,simPlan:simPlan,simGrupo:simGrupo,obG:function(){return JSON.parse(JSON.stringify(OB_G))},
    openHojas:openHojas,ejemploCrudo:function(){return ejemploTexto()},openFila:openFila,filaParse:filaParse,filaPut:function(t,a){var r=filaPut(t,a);if(r.length)commit();return r},simTplEnsure:simTplEnsure,pipes:function(){return JSON.parse(JSON.stringify(S.pipes||[]))},pipePut:function(k,x1,y1,x2,y2,d,pd){var o=pipeAdd(k,{x:x1,y:y1},{x:x2,y:y2});if(!o)return null;if(d)o.d=d;if(pd!=null)o.pd=pd;pipeClean(o);commit();return o.id},pipeStats:pipeStats,pipeListRows:pipeListRows,pipeText:pipeText,openPipes:openPipes,pipeArm:pipeArm,pipesPDF:function(){var g=document.createElementNS(NS,"g"),r={};TXSINK=[];try{drawPlan(g,false);r.txt=TXSINK.map(function(x){return x.s})}finally{TXSINK=null}PIPE_K.forEach(function(P){r[P.k]=g.querySelectorAll('line[stroke="'+P.c+'"]').length});r.arrows=g.querySelectorAll("polygon").length;return r},pipeKinds:function(){return PIPE_K.map(function(q){return q.k})},pipeSnap:function(x,y,k){return pipeSnap({x:x,y:y},null,null,k)},hid:function(){return HID.map(function(d){return d.id})},biIds:function(){return Object.keys(SIM_BI)},
    terrInfo:function(){var g=document.createElementNS(NS,"g"),r={};TXSINK=[];try{drawPlan(g,false);r.txt=TXSINK.map(function(x){return x.s})}finally{TXSINK=null}r.paths=g.querySelectorAll('path[stroke="'+TERR_COL+'"]').length;var D=measData();r.dxf=buildDXF(D,"m");r.secs=measSections(D,false).map(function(q){return q.title});r.csv=measSections(D,true).filter(function(q){return q.k==="terr"}).map(function(q){return{head:q.head,rows:q.rows}});r.tabs=measSections(D,true).filter(function(q){return q.k==="tabs"}).map(function(q){return{head:q.head,rows:q.rows}});r.pb=planBox();r.pbs=planBox(0,0,0,true);r.fuera=dibujoFuera();return r},
    dzCalc:dzCalc,dzRun:dzRun,dzClean:dzClean,dzBoxes:dzBoxes,dzvFormas:dzvFormas,dzFoot:dzFoot,dzAsym:dzAsym,simDynSym:simDynSym,dzSideSeg:dzSideSeg,dzvPanel:dzvPanel,dzvDraw:dzvDraw,dzvIso:dzvIso,dzvFrAuto:dzvFrAuto,dzGeoUp:dzGeoUp,dzRunOf:dzRunOf,matList:matList,matGet:matGet,matSet:matSet,matAdd:matAdd,matDel:matDel,matUndo:matUndo,matCn:matCn,matCnSet:matCnSet,matCnReset:matCnReset,matHwSet:matHwSet,matHwPrice:matHwPrice,matHwStore:matHwStore,matHwStoreOwn:matHwStoreOwn,matHwSetStore:matHwSetStore,matTiendas:matTiendas,dzBuyStores:dzBuyStores,matResetAll:matResetAll,matEdited:matEdited,matExport:matExport,matImport:matImport,matQ:matQ,matRoleParam:matRoleParam,matMt:matMt,matBoard:matBoard,matFilt:matFilt,matOpen:matOpen,matPick:matPick,dzBuy:dzBuy,dzBuyTxt:dzBuyTxt,dzCnE:dzCnE,dzCantoLeg:dzCantoLeg,dzBandTxt:dzBandTxt,matE:matE,matSpec:matSpec,matInch:matInch,matEParse:matEParse,matEiLabel:matEiLabel,dzPriceTxt:dzPriceTxt,dzOvRole:dzOvRole,dzOvPiece:dzOvPiece,dzRoleFor:dzRoleFor,dzLinkRole:dzLinkRole,dzvHoja:dzvHoja,dzvLay:dzvLay,dzvPiezas:dzvPiezas,dzvCell:dzvCell,dzvMue:dzvMue,dzvPaginas:dzvPaginas,dzvPagina:dzvPagina,dzTn:dzTn,dzTnRows:dzTnRows,dzTnTal:dzTnTal,dzUnion:dzUnion,dzUnionSet:dzUnionSet,dzvRedrawAll:dzvRedrawAll,dzTornOn:dzTornOn,dzTornSet:dzTornSet,simCuerpo:simCuerpo,simCats:function(){return SIM_CATS.slice()},simTplCat:function(){var o={};SIM_TPL.forEach(function(t){o[t.id]=t.cat||SIM_CAT[t.id]||"Otros"});return o},simTplFull:function(id){var t=null;SIM_TPL.forEach(function(x){if(x.id===id)t=x});return t?{id:t.id,n:t.n,ancho:t.ancho,fondo:t.fondo,alto:t.alto,col:!!t.col,dz:t.dz()}:null},dzpBuild:dzpBuild,dzpSrc:dzpSrc,dzpBlob:dzpBlob,dzpPrint:dzpPrint,dzCanto:dzCanto,dzBis:dzBis,dzRun:dzRun,dzClean:dzClean,dzGroups:dzGroups,dzPack:dzPack,dzCsv:dzCsv,dzText:dzText,dzOptText:dzOptText,dzParse:dzParse,dzFmt:dzFmt,dzUnit:dzUnit,dzUnitSet:dzUnitSet,dzKerf:dzKerf,dzKerfSet:dzKerfSet,dzTrim:dzTrim,dzTrimSet:dzTrimSet,dzPlaced:function(){return dzPlacedAll().map(function(a){return{id:a.o.id,t:a.o.t,lab:a.lab}})},dzOf:function(id){var o=dzObjById(id),ud=o&&UD[o.t];return ud&&ud.despiece?dzRunOf(o,ud):null},dzAll:function(){return dzPlacedAll().map(function(a){var r=dzRunOf(a.o,a.ud,a.ppm);return{id:a.o.id,t:a.o.t,lab:a.lab,sheet:a.sheet,errs:r&&r.errs?r.errs.slice():["sin resultado"],pieces:r&&r.rows?r.rows.length:0}})},dynOf:function(id){var o=dzObjById(id),ud=o&&UD[o.t],r=ud&&ud.despiece?simDynSym(o,ud):null;return r?JSON.parse(JSON.stringify({base:r.base,formas:r.formas})):null},guia:function(){return DZ_GUIA}
  };
  window.__plano.catApi={num:catNum,csv:catCsv,parse:catParse,parseRows:catParseRows,xlsx:catXlsx,text:catText,tok:catTok,hit:catHit,search:function(q,o){return catSearch(q,o).map(function(r){return{n:r.it.n,p:r.it.p,q:r.it.q,u:r.it.u,t:r.c.tienda,o:r.c.origen,s:r.s,up:r.u}})},
    list:function(){return catList().map(function(c){return{id:c.id,tienda:c.tienda,n:c.items.length,o:c.origen,mo:c.moneda,f:c.fecha}})},put:function(c){return catPut(c)},remove:catRemove,json:function(id){var L=catList(),i;for(i=0;i<L.length;i++)if(L[i].id===id)return catJson(L[i]);return""},
    setHw:function(n,id,iname){var L=catList(),i,j,c=null,it=null;for(i=0;i<L.length;i++)if(L[i].id===id)c=L[i];if(!c)return"sin catálogo";for(j=0;j<c.items.length;j++)if(c.items[j].n===iname)it=c.items[j];if(!it)return"sin producto";var p=Math.round(catUnitP(it)*100)/100;matHwSet(n,p);matHwSetStore(n,c.tienda);matHwSetRef(n,c,it);return p},changes:function(){var o=catChanges();return{hw:o.hw.length,lib:o.lib.length,keep:o.keep,gone:o.gone,mon:o.mon,linked:o.linked}},
    build:catBuild,tplCsv:catTplCsv,tplJson:catTplJson,ai:catAiTexto,folder:function(done){catFolderLoad(done)},folderState:function(){return{st:CAT_FST,n:CAT_FOLDER.length}},folderBad:function(){return CAT_FBAD},unit:catUnitP,priceTxt:catPriceTxt,guess:catGuessStore,pack:catPackName};
  catFolderLoad();
  window.__booted=true;
}
slotPick(boot);      // primero se elige la casilla de esta pestaña (cuál plano le toca) y luego arranca
