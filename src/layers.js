/* ================= CAPAS: bloquear u ocultar tipos de piezas mientras se edita =================
   Bloqueada: se ve tenue y no se puede tocar (así no se selecciona por error).
   Oculta: no se dibuja en pantalla. Ninguna de las dos cambia el plano, la lista ni el PDF. */
var LAYERS=[["sym","Símbolos"],["rec","Recorrido"],["txt","Textos"],["dim","Medidas"],["win","Ventanas"],["wall","Paredes"]];
var LKEY=KEY+"-capas";
function layerName(k){for(var i=0;i<LAYERS.length;i++)if(LAYERS[i][0]===k)return LAYERS[i][1];return k}
function loadLayers(){
  try{
    var r=JSON.parse(localStorage.getItem(LKEY)||"null");
    if(r&&typeof r==="object")LAYERS.forEach(function(L){
      LAY.lock[L[0]]=r.lock&&r.lock[L[0]]?1:0;LAY.hide[L[0]]=r.hide&&r.hide[L[0]]?1:0;
    });
  }catch(_){}
}
function saveLayers(){try{localStorage.setItem(LKEY,JSON.stringify(LAY))}catch(_){}}
function layerCount(){var n=0;LAYERS.forEach(function(L){if(LAY.lock[L[0]]||LAY.hide[L[0]])n++});return n}
function layersChanged(){
  saveLayers();
  if(sel&&!layerOn(sel.kind,false))selectObj(null);
  if(ms)selectObj(null);
  if(TOOLLAYER[TOOL]&&!layerOn(TOOLLAYER[TOOL],false)&&TOOL!=="select")setTool("select");
  render();renderOverlay();layersUI();recUI();
}
function setLayer(k,field,val){LAY[field][k]=val?1:0;layersChanged()}
function layerPreset(only){
  LAYERS.forEach(function(L){LAY.lock[L[0]]=only&&L[0]!==only?1:0;LAY.hide[L[0]]=0});
  layersChanged();
}
function closeLayers(){var p=$("layers");if(p)p.hidden=true}
function layersUI(){
  var b=$("layBtn");
  if(b){
    var n=layerCount(),bd=b.querySelector("b");
    b.classList.toggle("on",n>0);bd.textContent=n?String(n):"";bd.hidden=!n;
  }
  var pn=$("layers");if(!pn||pn.hidden)return;
  pn.textContent="";
  pn.appendChild(h("div",{class:"lh"},[h("b",{text:"Capas"}),mkBtn("Cerrar","mini",closeLayers)]));
  LAYERS.forEach(function(L){
    var k=L[0],hid=!!LAY.hide[k],lck=!!LAY.lock[k];
    pn.appendChild(h("div",{class:"lr"},[
      h("span",{class:"ln",text:L[1]}),
      mkBtn(hid?"Oculta":"Ocultar","mini"+(hid?" on":""),function(){setLayer(k,"hide",!hid)},(hid?"Mostrar ":"Ocultar ")+L[1].toLowerCase()),
      mkBtn(lck?"Bloqueada":"Bloquear","mini"+(lck?" on":""),function(){setLayer(k,"lock",!lck)},(lck?"Desbloquear ":"Bloquear ")+L[1].toLowerCase())
    ]));
  });
  pn.appendChild(h("div",{class:"lr"},[
    h("span",{class:"ln",text:"Números P y V"}),
    mkBtn(showNums?"Visibles":"Mostrar","mini"+(showNums?" on":""),function(){showNums=!showNums;saveMeasPrefs();render();layersUI()},"Mostrar u ocultar los números de paredes (P) y ventanas (V) sobre el plano")
  ]));
  pn.appendChild(h("div",{class:"lp"},[
    mkBtn("Solo símbolos","mini",function(){layerPreset("sym")}),
    mkBtn("Solo textos","mini",function(){layerPreset("txt")}),
    mkBtn("Todo libre","mini",function(){layerPreset(null)})
  ]));
  pn.appendChild(h("p",{class:"fine",text:"Bloqueada: se ve tenue y no se puede tocar. Ocultar y bloquear son solo para trabajar: el PDF y la lista salen completos."}));
}
function toggleLayers(){
  var pn=$("layers");
  pn.hidden=!pn.hidden;
  if(!pn.hidden){closeMenu();layersUI()}
}
