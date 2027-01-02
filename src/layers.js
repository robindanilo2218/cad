/* ================= CAPAS: bloquear u ocultar tipos de piezas mientras se edita =================
   Bloqueada: se ve tenue y no se puede tocar (así no se selecciona por error).
   Oculta: no se dibuja en pantalla. Ninguna de las dos cambia el plano, la lista ni el PDF.
   Capas propias: cada grupo con nombre también se puede ocultar o bloquear (lo guardado queda en este aparato).
   «Título» es el título, el subtítulo, las notas y la firma de la hoja (los textos de la hoja); «Textos» son los demás. «Solo el plano» bloquea
   el título y los cuartos de un toque, y «Mover el plano» (las cuatro flechas) mueve todo lo que no esté bloqueado ni oculto. */
var LAYERS=[["sym","Símbolos"],["box","Cajas"],["rec","Recorrido"],["tit","Título"],["txt","Textos"],["dim","Medidas"],["fle","Flechas"],["win","Ventanas"],["wall","Paredes"],["room","Cuartos"],["obj","Muebles"],["ter","Terreno"]];
var LKEY=KEY+"-capas";
function layerName(k){for(var i=0;i<LAYERS.length;i++)if(LAYERS[i][0]===k)return LAYERS[i][1];return k}
function loadLayers(){
  try{
    var r=JSON.parse(localStorage.getItem(LKEY)||"null");
    if(r&&typeof r==="object"){
      LAYERS.forEach(function(L){
        LAY.lock[L[0]]=r.lock&&r.lock[L[0]]?1:0;LAY.hide[L[0]]=r.hide&&r.hide[L[0]]?1:0;
      });
      LAY.fr=r.fr?1:0;
      LAY.grp={};
      if(r.grp&&typeof r.grp==="object")Object.keys(r.grp).slice(0,GRPMAX).forEach(function(g){
        var x=r.grp[g];
        if(x&&typeof x.n==="string"&&x.n&&(x.h||x.l))LAY.grp[g]={n:x.n.slice(0,40),h:x.h?1:0,l:x.l?1:0};
      });
      /* capas propias: lo oculto o bloqueado de cada una y cuál está activa (valen solo si el plano abierto las tiene con ese nombre) */
      LAY.lyr={};LAY.lyr0={};LAY.act=null;
      if(r.lyr&&typeof r.lyr==="object")Object.keys(r.lyr).slice(0,LYRMAX).forEach(function(id){
        var x=r.lyr[id];
        if(x&&typeof x.n==="string"&&x.n&&(x.h||x.l))LAY.lyr[id]={n:x.n.slice(0,40),h:x.h?1:0,l:x.l?1:0};
      });
      if(r.lyr0&&(r.lyr0.h||r.lyr0.l))LAY.lyr0={h:r.lyr0.h?1:0,l:r.lyr0.l?1:0};
      if(r.act&&typeof r.act.i==="string"&&typeof r.act.n==="string")LAY.act={i:r.act.i.slice(0,40),n:r.act.n.slice(0,40)};
      LYRV++;
    }
  }catch(_){}
}
function saveLayers(){try{localStorage.setItem(LKEY,JSON.stringify(LAY))}catch(_){}}

/* ---- capas propias: un grupo con nombre se oculta o se bloquea como una capa ----
   Lo guardado es {id del grupo: {n: nombre, h: oculto, l: bloqueado}} y solo vale si el grupo del plano abierto
   se sigue llamando igual (los ids de grupo se repiten de un plano a otro). */
var GRPMAX=40;
function grpFlag(g){
  var r=g&&LAY.grp?LAY.grp[g]:null;
  return r&&S.gn&&S.gn[g]===r.n&&(r.h||r.l)?r:null;
}
/* ¿se ve (any) o se puede tocar la pieza, según su grupo? */
function grpOn(o,any){if(!any&&o&&o.lk)return false;var r=objFlag(o);return!r||(!r.h&&(any||!r.l))}
/* ¿se ve y se puede tocar esta pieza de tipo k, por su capa y por su grupo? */
function objOn(k,o,any){return layerOn(k==="sym"?symLay(o.t):(k==="dim"&&o.ar?"fle":(k==="txt"&&o.ch?"tit":k)),any)&&grpOn(o,any)}
function grpActive(){
  if(!Object.keys(LAY.grp).length)return[];
  return gAll().filter(function(x){return x.name&&grpFlag(x.g)});
}
function grpSet(g,field,val){
  var nm=gName(g);if(!nm)return;
  var r=LAY.grp[g];
  if(!r||r.n!==nm)r=LAY.grp[g]={n:nm,h:0,l:0};
  r[field]=val?1:0;
  if(!r.h&&!r.l)delete LAY.grp[g];
  var k=Object.keys(LAY.grp);while(k.length>GRPMAX)delete LAY.grp[k.shift()];
  layersChanged();
}
/* si el grupo se suelta o cambia de nombre, sus marcas lo siguen (o se borran) */
function grpRename(g,nm){var r=LAY.grp[g];if(r){if(nm)r.n=nm;else delete LAY.grp[g];saveLayers()}}
function grpClear(g){if(LAY.grp[g]){delete LAY.grp[g];saveLayers()}}
/* quitarle al grupo lo que le impide elegirlo (lo pide quien lo elige a propósito) */
function grpFree(g){
  var r=grpFlag(g);if(!r)return false;
  delete LAY.grp[g];saveLayers();layersUI();render();
  return r;
}
function layerCount(){
  var n=0;LAYERS.forEach(function(L){if(LAY.lock[L[0]]||LAY.hide[L[0]])n++});
  return n+grpActive().length+lyrFlagCount();
}
/* la cifra del botón «Capas» */
function layBadge(){
  lyrChip();
  var b=$("layBtn");if(!b)return;
  var n=layerCount(),bd=b.querySelector("b");
  b.classList.toggle("on",n>0);bd.textContent=n?String(n):"";bd.hidden=!n;
  var tc=$("dtC"),tb2=tc&&tc.querySelector("b");   // el mismo número en el botón de arriba (barra mínima)
  if(tb2){tb2.textContent=n?String(n):"";tb2.hidden=!n}
}
function layersChanged(){
  saveLayers();
  if(sel){var so=selObj();if(!so||!objOn(sel.kind,so,false))selectObj(null)}
  if(ms)selectObj(null);
  if(TOOLLAYER[TOOL]&&!layerOn(TOOLLAYER[TOOL],false)&&TOOL!=="select")setTool("select");
  render();renderOverlay();layersUI();recUI();recCardSync();
}
function setLayer(k,field,val){LAY[field][k]=val?1:0;layersChanged()}
/* las capas de tubería salen en el panel (y en los atajos) solo si ya hay tubos de ese tipo, o si quedaron ocultas o bloqueadas */
function layerListed(k){
  if(k==="ter")return terrAny()||!!LAY.hide[k]||!!LAY.lock[k];     // «Terreno» sale en el panel cuando hay terreno (o quedó oculta o bloqueada)
  if(k==="fle")return arAny()||!!LAY.hide[k]||!!LAY.lock[k];     // «Flechas» sale en el panel cuando hay flechas (o quedó oculta o bloqueada)
  return k.indexOf("tub")!==0||!!LAY.hide[k]||!!LAY.lock[k]||pipeUsed(k.slice(3));
}
function layerPreset(only){
  LAYERS.forEach(function(L){
    var k=L[0],libre=only==="plano"?(k!=="tit"&&k!=="room"):(!only||k===only||(only==="sym"&&k==="box")||(only==="txt"&&k==="tit")||!layerListed(k));   // «plano»: solo el título y los cuartos quedan bloqueados
    LAY.lock[k]=libre?0:1;LAY.hide[k]=0;
  });
  if(!only){LAY.grp={};LAY.lyr={};LAY.lyr0={};LYRV++;var lk=lkAll();if(lk.length){lk.forEach(function(x){delete x.o.lk});TOQ=null;commit();renderInsp()}}   // «Todo libre» también suelta los grupos, las capas tuyas y los candados
  layersChanged();
}
function closeLayers(){var p=$("layers");if(p)p.hidden=true}
/* ver y bloquear van con iconos (ojo y candado): se entienden sin leer y el nombre de la capa se ve completo. El interruptor conserva
   su nombre escondido para quien usa lector de pantalla: «Oculta» o «Bloqueada», encendido cuando está así */
var LYI={ojo:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  noojo:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><path d="M4 3.5l16 17"/>',
  cerrado:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  abierto:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5"/>'};
function lyIco(cls,ico,on,fn,label,txt,tip){
  var b=h("button",{type:"button",class:"bt mini ic tg "+cls+(on?" on":""),"aria-label":label,"aria-pressed":on?"true":"false"});
  b.innerHTML=dkSvg(ico)+'<span class="sr">'+txt+'</span>';
  b.title=tip;b.addEventListener("click",fn);return b;
}
function lyOjo(oculto,fn,label,txt){return lyIco("eye",oculto?LYI.noojo:LYI.ojo,oculto,fn,label,txt,oculto?"Oculta: toca para verla":"Se ve: toca para ocultarla")}
function lyCandado(lck,fn,label,txt){return lyIco("lck",lck?LYI.cerrado:LYI.abierto,lck,fn,label,txt,lck?"Bloqueada: toca para soltarla":"Libre: toca para bloquearla")}
/* para lo que se muestra o no (números, cajas): encendido = se ve */
function lyVer(se,fn,label){return lyIco("ver",se?LYI.ojo:LYI.noojo,se,fn,label,"Mostrar",se?"Se ve: toca para quitarlo":"No se ve: toca para mostrarlo")}
function layersUI(){
  layBadge();
  var pn=$("layers");if(!pn||pn.hidden)return;
  pn.textContent="";
  pn.appendChild(h("div",{class:"lh"},[h("b",{text:"Capas"}),mkBtn("Cerrar","mini",closeLayers)]));
  LAYERS.forEach(function(L){
    var k=L[0],hid=!!LAY.hide[k],lck=!!LAY.lock[k];
    if(!layerListed(k))return;
    pn.appendChild(h("div",{class:"lr"+(hid?" off":"")},[
      h("span",{class:"ln",text:L[1]}),
      lyOjo(hid,function(){setLayer(k,"hide",!hid)},"Ocultar "+L[1].toLowerCase(),"Oculta"),
      lyCandado(lck,function(){setLayer(k,"lock",!lck)},"Bloquear "+L[1].toLowerCase(),"Bloqueada")
    ]));
  });
  grpRows(pn);
  lyrRows(pn);
  var nlk=lkAll().length;          // las piezas bloqueadas una por una: cuántas hay y cómo soltarlas
  if(nlk)pn.appendChild(h("div",{class:"lr lkr"},[h("span",{class:"ln",text:nlk===1?"1 pieza bloqueada":nlk+" piezas bloqueadas"}),mkBtn("Soltar","mini",function(){lkSoltarTodo();layersUI()},"Quitar el candado a todas las piezas bloqueadas de esta hoja")]));
  pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Números P y V"}),
    lyVer(showNums,function(){showNums=!showNums;saveMeasPrefs();render();layersUI()},"Mostrar los números de paredes (P) y ventanas (V) sobre el plano"),h("span",{class:"lsp"})
  ]));
  if(LZM||S.syms.some(function(s){return LZ_T[s.t]&&s.on!==0}))pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Mapa de luz"}),
    lyVer(!!LZM,function(){lzMapaOn(!LZM);layersUI()},"Mostrar cuánta luz hay en cada ambiente"),h("span",{class:"lsp"})
  ]));
  if(LAY.fr||frameHayPared())pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Frame (parales)"}),
    lyVer(!!LAY.fr,function(){framePlantaVer(!LAY.fr);layersUI()},"Mostrar los parales de las paredes de madera y tabla yeso"),h("span",{class:"lsp"})
  ]));
  pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Caja de cada pieza"}),
    lyVer(!!S.par.bx,cajaToggle,"Mostrar bajo cada pieza su caja: octagonal, rectangular 2x4 o cuadrada 4x4"),h("span",{class:"lsp"})
  ]));
  pn.appendChild(h("div",{class:"lp"},[
    mkBtn("Solo el plano","mini",function(){layerPreset("plano")},"Bloquear el título y los cuartos para tocar o mover solo el plano"),
    mkBtn("Solo símbolos","mini",function(){layerPreset("sym")}),
    mkBtn("Solo textos","mini",function(){layerPreset("txt")}),
    mkBtn("Todo libre","mini",function(){layerPreset(null)})
  ]));
  /* mover el plano: las cuatro flechas mueven lo que no esté bloqueado ni oculto (cuánto, escrito, en la unidad pequeña del plano) */
  var ai=h("input",{type:"text",inputmode:"decimal",class:"num sm","aria-label":"Cuánto mover el plano, en "+unSmallName()});
  ai.value=adjAmt;
  ai.addEventListener("input",function(){adjAmt=ai.value});
  ai.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ai.blur()}});
  var mvr=[ai,h("span",{class:"un",text:unSmall()})];
  [["l","←","izquierda"],["r","→","derecha"],["u","↑","arriba"],["d","↓","abajo"]].forEach(function(d){
    var b=mkBtn(d[1],"sq ar",function(){moveUnlocked(d[0])},"Mover el plano hacia "+d[2]);b.setAttribute("data-d",d[0]);mvr.push(b);
  });
  pn.appendChild(h("div",{class:"lr lm"},[h("span",{class:"lt",text:"Mover el plano"})].concat(mvr)));
  pn.appendChild(h("p",{class:"fine",text:"Ojo: ver u ocultar. Candado: bloquear (se ve tenue y no se puede tocar). Es solo para trabajar: el PDF y la lista salen completos. «Mover el plano» mueve todo lo que no esté bloqueado ni oculto (con «Solo el plano» se quedan quietos el título y los cuartos); la foto de fondo se queda."}));
  layFit();
}
/* el panel nunca queda debajo de la tarjeta de la pieza elegida: si no cabe, se desplaza por dentro */
function layFit(){
  var pn=$("layers"),bx=$("insp");if(!pn)return;
  pn.style.setProperty("--ih",(bx&&!bx.hidden?bx.offsetHeight+8:0)+"px");
}
/* una fila por cada grupo con nombre de esta hoja: se oculta o se bloquea como una capa */
function grpRows(pn){
  var T=gAll(),L=T.filter(function(x){return x.name});
  if(!L.length){
    /* solo si hay grupos sin nombre se explica cómo; sin grupos el panel queda como siempre */
    if(T.length)pn.appendChild(h("p",{class:"fine",text:"Ponle nombre a un grupo y saldrá aquí para ocultarlo o bloquearlo."}));
    return;
  }
  pn.appendChild(h("div",{class:"lsec",text:"Mis grupos"}));
  L.forEach(function(x){
    var r=grpFlag(x.g),hid=!!(r&&r.h),lck=!!(r&&r.l);
    pn.appendChild(h("div",{class:"lr"+(hid?" off":""),"data-g":x.g},[
      h("span",{class:"ln",text:x.name,title:x.name+" · "+x.resumen}),
      lyOjo(hid,function(){grpSet(x.g,"h",!hid)},"Ocultar el grupo "+x.name,"Oculto"),
      lyCandado(lck,function(){grpSet(x.g,"l",!lck)},"Bloquear el grupo "+x.name,"Bloqueado")
    ]));
  });
}
function toggleLayers(){
  var pn=$("layers");
  pn.hidden=!pn.hidden;
  if(!pn.hidden){closeMenu();layersUI()}
}

/* ---------- mover el plano: todo lo que no esté bloqueado ni oculto, en las cuatro direcciones ----------
   Paredes (las ventanas y puertas van con su pared), símbolos, textos (el título de la hoja solo si su capa está libre), medidas y flechas, cuartos,
   muebles, tubería de agua y terreno. Lo bloqueado se queda. La foto de fondo no se mueve (así se puede acomodar el dibujo sobre ella). */
function moveUnlocked(d){
  var cm=parseCm(adjAmt);
  if(cm==null||!(cm>0)){toast("Escribe cuánto mover: "+unNudgeEj());return}
  var u=cm*S.ppm/100,v=dirVec(d),dx=r1(v[0]*u),dy=r1(v[1]*u),n=0;
  if(!dx&&!dy){toast("Esa distancia es muy chica para el plano");return}
  function mv(o,a,b){o[a]=r1(o[a]+dx);o[b]=r1(o[b]+dy);n++}
  var fijos=lkNudosFijos();
  if(layerOn("wall",false))Object.keys(S.nodes).forEach(function(k){if(!fijos[k])mv(S.nodes[k],"x","y")});
  S.syms.forEach(function(s){if(objOn("sym",s,false))mv(s,"x","y")});
  S.txts.forEach(function(t){if(objOn("txt",t,false))mv(t,"x","y")});
  S.dims.forEach(function(q){if(objOn("dim",q,false)){mv(q,"x1","y1");q.x2=r1(q.x2+dx);q.y2=r1(q.y2+dy)}});
  rooms().forEach(function(r){if(objOn("room",r,false))mv(r,"x","y")});
  objsList().forEach(function(o){if(objOn("obj",o,false))mv(o,"x","y")});
  (S.pipes||[]).forEach(function(q){if(!q.lk&&layerOn(pipeLay(q),false)){mv(q,"x1","y1");q.x2=r1(q.x2+dx);q.y2=r1(q.y2+dy)}});
  if(terrAny()&&layerOn("ter",false))terrList().forEach(function(t){if(t.lk)return;t.pts=t.pts.map(function(q){return[terrR(q[0]+dx),terrR(q[1]+dy)]});n++});
  if(!n){toast("Todo está bloqueado u oculto: no hay nada que mover. Revisa «Capas»");return}
  if(commit())toast("Plano movido hacia "+(d==="l"?"la izquierda":d==="r"?"la derecha":d==="u"?"arriba":"abajo"),"Deshacer",undo);
}
