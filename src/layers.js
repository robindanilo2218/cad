/* ================= CAPAS: bloquear u ocultar tipos de piezas mientras se edita =================
   Bloqueada: se ve tenue y no se puede tocar (así no se selecciona por error).
   Oculta: no se dibuja en pantalla. Ninguna de las dos cambia el plano, la lista ni el PDF.
   Capas propias: cada grupo con nombre también se puede ocultar o bloquear (lo guardado queda en este aparato). */
var LAYERS=[["sym","Símbolos"],["box","Cajas"],["rec","Recorrido"],["txt","Textos"],["dim","Medidas"],["fle","Flechas"],["win","Ventanas"],["wall","Paredes"],["room","Cuartos"],["obj","Muebles"],["ter","Terreno"]];
var LKEY=KEY+"-capas";
function layerName(k){for(var i=0;i<LAYERS.length;i++)if(LAYERS[i][0]===k)return LAYERS[i][1];return k}
function loadLayers(){
  try{
    var r=JSON.parse(localStorage.getItem(LKEY)||"null");
    if(r&&typeof r==="object"){
      LAYERS.forEach(function(L){
        LAY.lock[L[0]]=r.lock&&r.lock[L[0]]?1:0;LAY.hide[L[0]]=r.hide&&r.hide[L[0]]?1:0;
      });
      LAY.grp={};
      if(r.grp&&typeof r.grp==="object")Object.keys(r.grp).slice(0,GRPMAX).forEach(function(g){
        var x=r.grp[g];
        if(x&&typeof x.n==="string"&&x.n&&(x.h||x.l))LAY.grp[g]={n:x.n.slice(0,40),h:x.h?1:0,l:x.l?1:0};
      });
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
function grpOn(o,any){var r=o&&o.g?grpFlag(o.g):null;return!r||(!r.h&&(any||!r.l))}
/* ¿se ve y se puede tocar esta pieza de tipo k, por su capa y por su grupo? */
function objOn(k,o,any){return layerOn(k==="sym"?symLay(o.t):(k==="dim"&&o.ar?"fle":k),any)&&grpOn(o,any)}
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
  return n+grpActive().length;
}
/* la cifra del botón «Capas» */
function layBadge(){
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
  LAYERS.forEach(function(L){var k=L[0],libre=!only||k===only||(only==="sym"&&k==="box")||!layerListed(k);LAY.lock[k]=libre?0:1;LAY.hide[k]=0});
  if(!only)LAY.grp={};   // «Todo libre» también suelta los grupos
  layersChanged();
}
function closeLayers(){var p=$("layers");if(p)p.hidden=true}
function layersUI(){
  layBadge();
  var pn=$("layers");if(!pn||pn.hidden)return;
  pn.textContent="";
  pn.appendChild(h("div",{class:"lh"},[h("b",{text:"Capas"}),mkBtn("Cerrar","mini",closeLayers)]));
  LAYERS.forEach(function(L){
    var k=L[0],hid=!!LAY.hide[k],lck=!!LAY.lock[k];
    if(!layerListed(k))return;
    pn.appendChild(h("div",{class:"lr"},[
      h("span",{class:"ln",text:L[1]}),
      mkBtn(hid?"Oculta":"Ocultar","mini"+(hid?" on":""),function(){setLayer(k,"hide",!hid)},(hid?"Mostrar ":"Ocultar ")+L[1].toLowerCase()),
      mkBtn(lck?"Bloqueada":"Bloquear","mini"+(lck?" on":""),function(){setLayer(k,"lock",!lck)},(lck?"Desbloquear ":"Bloquear ")+L[1].toLowerCase())
    ]));
  });
  grpRows(pn);
  pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Números P y V"}),
    mkBtn(showNums?"Visibles":"Mostrar","mini"+(showNums?" on":""),function(){showNums=!showNums;saveMeasPrefs();render();layersUI()},"Mostrar u ocultar los números de paredes (P) y ventanas (V) sobre el plano")
  ]));
  pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Caja de cada pieza"}),
    mkBtn(S.par.bx?"Visibles":"Mostrar","mini"+(S.par.bx?" on":""),cajaToggle,"Mostrar bajo cada pieza su caja: octagonal, rectangular 2x4 o cuadrada 4x4")
  ]));
  pn.appendChild(h("div",{class:"lp"},[
    mkBtn("Solo símbolos","mini",function(){layerPreset("sym")}),
    mkBtn("Solo textos","mini",function(){layerPreset("txt")}),
    mkBtn("Todo libre","mini",function(){layerPreset(null)})
  ]));
  pn.appendChild(h("p",{class:"fine",text:"Bloqueada: se ve tenue y no se puede tocar. Ocultar y bloquear son solo para trabajar: el PDF y la lista salen completos."}));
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
    pn.appendChild(h("div",{class:"lr","data-g":x.g},[
      h("span",{class:"ln",text:x.name,title:x.name+" · "+x.resumen}),
      mkBtn(hid?"Oculto":"Ocultar","mini"+(hid?" on":""),function(){grpSet(x.g,"h",!hid)},(hid?"Mostrar el grupo ":"Ocultar el grupo ")+x.name),
      mkBtn(lck?"Bloqueado":"Bloquear","mini"+(lck?" on":""),function(){grpSet(x.g,"l",!lck)},(lck?"Desbloquear el grupo ":"Bloquear el grupo ")+x.name)
    ]));
  });
}
function toggleLayers(){
  var pn=$("layers");
  pn.hidden=!pn.hidden;
  if(!pn.hidden){closeMenu();layersUI()}
}
