/* ================= BIBLIOTECA DE MATERIALES: pantallas =================
   matOpen: la pantalla «Materiales y precios». matPick: la hoja para elegir un material (por pieza, por mueble o por material del diseño).
   matEditSheet: cambiar o agregar un material. matCantoSheet: a qué equivale el canto delgado y el grueso.
   dzMatsSec: «Materiales de este mueble» del mueble puesto en el plano. */
var MAT_UI={t:"",q:""};

function matSw(c,cls){
  var s=h("span",{class:"mtsw"+(cls?" "+cls:"")});
  if(matHex(c))s.style.background=c;else s.className+=" none";
  return s;
}
function matNorm(s){
  s=String(s==null?"":s).toLowerCase().replace(/[″"≈×·]/g," ");
  try{s=s.normalize("NFD").replace(/[\u0300-\u036f]/g,"")}catch(_){}
  return s.replace(/\s+/g," ").trim();
}
/* un campo de número (punto o coma): cb(valor, texto, campo) */
function matInp(val,cb,aria,cls){
  var i=h("input",{type:"text",inputmode:"decimal",class:cls||"num","aria-label":aria,autocomplete:"off",autocapitalize:"off",spellcheck:"false"});
  i.value=val==null?"":String(val);
  i.addEventListener("change",function(){var t=String(i.value).replace(",",".").trim();cb(t===""?NaN:parseFloat(t),t,i)});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
function matTxt(val,cb,aria,ph){
  var i=h("input",{type:"text",class:"num","aria-label":aria,placeholder:ph||"",autocomplete:"off",spellcheck:"false"});
  i.value=val==null?"":String(val);
  i.addEventListener("change",function(){cb(i.value)});
  return i;
}
/* los materiales que pasan el filtro: o = {t: tipo, q: búsqueda, types: tipos permitidos, boards: solo tableros, nob: sin tableros} */
function matFilt(o){
  var qs=matNorm(o.q||"").split(/\s+/).filter(Boolean),out=[];
  matList().forEach(function(it){
    var isB=!!(it.h&&it.t!=="tap"&&it.t!=="her"),hay;
    if(o.boards&&!isB)return;
    if(o.nob&&isB)return;
    if(o.types&&o.types.indexOf(it.t)<0)return;
    if(o.t&&it.t!==o.t)return;
    if(qs.length){
      hay=" "+matNorm(matName(it)+" "+matTk(it.t)+" "+(it.e>0?dzOptNum(it.e)+" mm "+(it.ei||matInch(it.e)):"")+" "+(it.h?it.h[0]+"x"+it.h[1]:""))+" ";
      /* una palabra que es un número o una fracción (16, 5/8) tiene que ser un número entero de esos; las demás pueden ser parte de una palabra */
      if(!qs.every(function(w){return/^[\d.\/]+$/.test(w)?hay.indexOf(" "+w+" ")>=0:hay.indexOf(w)>=0}))return;
    }
    out.push(it);
  });
  return out;
}
function matRow(it,on){
  var b=h("button",{type:"button",class:"mtr"+(on?" on":"")}),m=h("span",{class:"mtm"});
  b.appendChild(matSw(it.c));
  m.appendChild(h("b",{text:matName(it)}));
  m.appendChild(h("small",{text:matSpec(it)}));
  b.appendChild(m);
  return b;
}
/* los tipos que hay con esos filtros, con su cantidad: «Todos», «Melamina»… */
function matChips(box,o,st,redraw){
  var cnt={},all=0;
  matFilt({types:o.types,boards:o.boards,nob:o.nob,q:st.q}).forEach(function(it){cnt[it.t]=(cnt[it.t]||0)+1;all++});
  box.textContent="";
  function chip(k,lab,n){
    var b=h("button",{type:"button",class:"sdchip"+(st.t===k?" on":""),text:lab+" ("+n+")"});
    b.addEventListener("click",function(){st.t=k;redraw()});box.appendChild(b);
  }
  chip("","Todos",all);
  MAT_T.forEach(function(t){if(cnt[t[0]])chip(t[0],t[1],cnt[t[0]])});
}

/* ---------- elegir un material ----------
   o: {title, types?, boards? (solo los que traen lámina), nob? (sin los de lámina), cur (el elegido), onPick(item), clear? (texto del botón que quita), onClear} */
function matPick(o){
  var st={t:o.t||"",q:""},chips=h("div",{class:"sdchips"}),list=h("div",{class:"mtl"}),q=h("input",{type:"search",class:"num mtq",placeholder:"Buscar: color, marca, espesor…","aria-label":"Buscar material",autocomplete:"off"}),sh,more=h("p",{class:"fine"}),MAXV=70;
  function draw(){
    matChips(chips,o,st,draw);
    list.textContent="";
    var items=matFilt({t:st.t,q:st.q,types:o.types,boards:o.boards,nob:o.nob});
    items.slice(0,MAXV).forEach(function(it){
      var b=matRow(it,it.id===o.cur);
      b.addEventListener("click",function(){sh.close();o.onPick(it)});
      list.appendChild(b);
    });
    more.textContent=items.length>MAXV?"Hay "+(items.length-MAXV)+" más: escribe arriba para buscar.":(items.length?"":"Ninguno con eso. Prueba otra palabra o agrega uno nuevo.");
  }
  q.addEventListener("input",function(){st.q=q.value;draw()});
  var acts=h("div",{class:"sdrow"});
  acts.appendChild(mkBtn("＋ Material nuevo","mini",function(){matEditSheet(null,st.t||(o.boards?"mel":"her"),function(){draw()})},"Agregar un material que no está en la lista"));
  if(o.clear)acts.appendChild(mkBtn(o.clear,"mini red",function(){sh.close();if(o.onClear)o.onClear()}));
  sh=sdSheet(o.title||"Elegir material",[h("p",{class:"fine",text:"Precios de referencia de Maderas San Miguel (por lámina en los tableros). Los cambias en «Materiales y precios»."}),chips,q,list,more,acts]);
  draw();
  return sh;
}

/* ---------- cambiar o agregar un material ---------- */
function matEditSheet(id,t0,done){
  var it=id?matGet(id):null,sh,body=h("div"),grid=h("div",{class:"rgrid"}),F;
  F={t:it?it.t:(t0&&matTk(t0)?t0:"mel"),n:it?it.n:"",b:it?it.b:"",e:it?it.e:(t0==="tap"?0.4:16),ei:it?(it.ei||""):(t0==="tap"?"":"5/8"),w:it?it.w:0,h:it?(it.h?it.h.slice():null):(t0==="her"||t0==="tap"||t0==="pta"||t0==="mar"?null:MAT_SZ.A.slice()),v:it?it.v:0,p:it?it.p:0,u:it?it.u:((t0==="her"||t0==="pta"||t0==="mar")?"pza":(t0==="tap"?"m":"lámina")),c:it?it.c:"",d:it?it.d:""};
  var nIn=matTxt(F.n,function(v){F.n=v.trim().slice(0,60)},"Nombre","ej. Melamina Nativa"),
      bIn=matTxt(F.b,function(v){F.b=v.trim().slice(0,30)},"Marca o línea","ej. Vesto"),
      tSel=dzSel(MAT_T.map(function(t){return[t[0],t[1]]}),F.t,function(v){F.t=v},"Tipo"),
      eIn=matTxt(F.e>0?dzOptNum(F.e):"",function(t){
        var v=t.trim()===""?0:matEParse(t,"mm");
        if(v==null){sdSay("El espesor se escribe como 16, 16 mm o 5/8″.",true);eIn.value=F.e>0?dzOptNum(F.e):"";return}
        F.e=v;F.ei="";eIn.value=v>0?dzOptNum(v):"";eiFill();
      },"Espesor en milímetros","ej. 16"),
      iIn=matTxt("",function(t){
        var v=t.trim()===""?0:matEParse(t,"in");
        if(v==null){sdSay("Las pulgadas se escriben como 5/8, 3/4 o 0.75.",true);eiFill();return}
        F.e=v;F.ei=v>0?matEiLabel(t):"";eIn.value=v>0?dzOptNum(v):"";eiFill();
      },"Espesor en pulgadas","ej. 5/8"),
      eiCap=h("small",{class:"fine"}),
      lIn=matInp(F.h?F.h[0]:"",function(){},"Largo de la lámina en milímetros"),
      aIn=matInp(F.h?F.h[1]:"",function(){},"Ancho de la lámina en milímetros"),
      wIn=matInp(F.w>0?F.w:"",function(v){F.w=isFinite(v)&&v>=0?v:0},"Ancho de la tira de tapacanto en milímetros"),
      pIn=matInp(F.p>0?F.p:"",function(v){F.p=isFinite(v)&&v>=0?v:0},"Precio"),
      uSel=dzSel(MAT_U,F.u,function(v){F.u=v},"El precio es por"),
      vt=h("input",{type:"checkbox","aria-label":"Tiene veta: el largo va con la veta"}),
      cIn=h("input",{type:"color","aria-label":"Color","class":"mtcol"}),
      hx=matTxt(F.c,function(v){var s=v.trim().toLowerCase();if(s&&s.charAt(0)!=="#")s="#"+s;if(!s||matHex(s)){F.c=s;if(s)cIn.value=s}else{hx.value=F.c;sdSay("El color se escribe como #a98b62.",true)}},"Color en hexadecimal","#a98b62"),
      dIn=matTxt(F.d,function(v){F.d=v.trim().slice(0,140)},"Notas","opcional");
  vt.checked=!!F.v;vt.addEventListener("change",function(){F.v=vt.checked?1:0});
  cIn.value=matHex(F.c)?F.c:"#c8b89a";
  cIn.addEventListener("input",function(){F.c=cIn.value.toLowerCase();hx.value=F.c});
  grid.appendChild(sdField("Nombre",nIn));grid.appendChild(sdField("Marca o línea",bIn));
  function eiFill(){
    iIn.value=F.e>0?(F.ei||matInch(F.e).replace(/[≈″ ]+/g,function(m){return/≈/.test(m)?"":(/″/.test(m)?"":" ")}).trim()):"";
    eiCap.textContent=F.e>0&&F.t!=="tap"?"Espesor: "+matE(F.e,F.ei):(F.e>0?"Espesor: "+dzOptNum(F.e)+" mm":"");
  }
  eiFill();
  grid.appendChild(sdField("Tipo",tSel));grid.appendChild(sdField("Espesor (mm)",eIn));grid.appendChild(sdField("Espesor (pulgadas)",iIn));
  grid.appendChild(sdField("Lámina: largo (mm)",lIn));grid.appendChild(sdField("Lámina: ancho (mm)",aIn));
  grid.appendChild(sdField("Tapacanto: ancho de la tira (mm)",wIn));
  grid.appendChild(sdField("Precio ("+matMon()+")",pIn));grid.appendChild(sdField("El precio es por",uSel));
  body.appendChild(grid);
  body.appendChild(eiCap);
  body.appendChild(h("label",{class:"cpck"},[vt,"Con veta: el largo de las piezas va con la veta"]));
  body.appendChild(h("div",{class:"rgrid"},[sdField("Color",cIn),sdField("Color (hexadecimal)",hx),sdField("Notas",dIn)]));
  if(it&&it.cm)body.appendChild(h("small",{class:"fine",text:"Este color se midió de la foto del catálogo. Si lo cambias, queda el que pongas."}));
  else if(it&&!it.own&&it.c)body.appendChild(h("small",{class:"fine",text:"Este color es aproximado, puesto por el nombre. Cámbialo si lo ves distinto."}));
  body.appendChild(h("small",{class:"fine",text:"Para usar un material como tablero de piezas pon su largo y ancho de lámina (ej. 2440 × 1830). Los herrajes, puertas y tapacantos no llevan lámina."}));
  var acts=h("div",{class:"sdrow"}),armed=false,rmT=0,rm=null;
  acts.appendChild(mkBtn("Guardar","on",function(){
    var L=parseFloat(String(lIn.value).replace(",",".")),W=parseFloat(String(aIn.value).replace(",",".")),f;
    nIn.blur();
    if(!F.n){sdSay("Ponle un nombre.",true);return}
    F.h=(L>=100&&W>=100)?[L,W]:null;
    if(F.t==="tap")F.h=null;
    f={t:F.t,n:F.n,b:F.b,e:F.e,ei:F.ei,w:F.w,h:F.h,v:F.v,p:F.p,u:F.u,c:F.c,d:F.d};
    if(it)matSet(it.id,f);else{id=matAdd(f);if(!id){sdSay("Son muchos materiales propios.",true);return}}
    sh.close();if(done)done(id);
  }));
  if(it&&it.ed)acts.appendChild(mkBtn("Dejar como el catálogo","mini",function(){matUndo(it.id);sh.close();if(done)done(id)},"Quitar tus cambios a este material"));
  if(it){
    rm=mkBtn(it.own?"Borrar":"Quitar de la lista","mini red",function(){
      if(!armed){armed=true;rm.textContent="¿Seguro? Toca otra vez";clearTimeout(rmT);rmT=setTimeout(function(){armed=false;rm.textContent=it.own?"Borrar":"Quitar de la lista"},3400);return}
      matDel(it.id);sh.close();if(done)done(null);
    });
    acts.appendChild(rm);
  }
  sh=sdSheet(it?"Material":"Material nuevo",[body,acts]);
  return sh;
}

/* ---------- a qué equivale el canto delgado y el grueso ---------- */
function matCantoSheet(done){
  var box=h("div"),sh;
  function draw(){
    box.textContent="";
    box.appendChild(h("p",{text:"En las listas el canto (tapacanto) es delgado o grueso. Aquí dices a qué equivale cada uno: el espesor, qué tapacanto de la biblioteca es y cuánto cuesta el metro. Vale para todos tus muebles."}));
    ["d","g"].forEach(function(k){
      var cn=matCn(k),card=h("div",{class:"dzg"}),g=h("div",{class:"rgrid"});
      card.appendChild(h("h4",{text:"Canto "+cn.n}));
      card.appendChild(h("div",{class:"sdrow"},[mkBtn(cn.item?matName(cn.item):"Elegir de la biblioteca","",function(){
        matPick({title:"Tapacanto "+cn.n,types:["tap"],cur:cn.lib,onPick:function(it){matCnSet(k,{e:it.e,p:it.p,lib:it.id});draw();if(done)done()}});
      },"Elegir el tapacanto de la biblioteca")]));
      g.appendChild(sdField("Espesor (mm)",matInp(cn.e,function(v,t,i){
        if(!isFinite(v)||v<0.05||v>20){i.value=String(cn.e);return}
        matCnSet(k,{e:v,lib:(cn.item&&cn.item.e===v)?cn.lib:""});draw();if(done)done();
      },"Espesor del canto "+cn.n+" en milímetros")));
      g.appendChild(sdField("Precio por metro ("+matMon()+")",matInp(cn.p,function(v,t,i){
        if(!isFinite(v)||v<0){i.value=String(cn.p);return}
        matCnSet(k,{p:v});draw();if(done)done();
      },"Precio por metro del canto "+cn.n)));
      card.appendChild(g);
      if(cn.item)card.appendChild(h("small",{class:"fine",text:matSpec(cn.item)}));
      box.appendChild(card);
    });
    box.appendChild(h("div",{class:"sdrow"},[mkBtn("Valores de partida","mini",function(){matCnReset();draw();if(done)done()},"Volver a 0.4 mm el delgado y 2 mm el grueso")]));
    box.appendChild(h("small",{class:"fine",text:"En la lista, cada lado con canto dice su espesor (por ejemplo 0.4 o 2) en vez de «delgado» o «grueso». Al comprar se suma 10 % de sobra."}));
  }
  draw();
  sh=sdSheet("Canto delgado y grueso",[box]);
  return sh;
}

/* ---------- exportar o importar la biblioteca ---------- */
function matShareSheet(done){
  var ta=h("textarea",{class:"sdta",rows:"6","aria-label":"Materiales (archivo de texto)",spellcheck:"false"}),msg=h("p",{class:"msg"}),sh;
  ta.value=matExport();
  function say(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")}
  var acts=h("div",{class:"sdrow"});
  acts.appendChild(mkBtn("Copiar","on",function(){copyText(ta.value,ta,say,"Copiado. Pégalo en el otro aparato, en «Importar».")}));
  if(DL)acts.appendChild(mkBtn("Guardar archivo","",function(){saveFile(simFileName("Materiales",".json"),ta.value,say,"Archivo guardado.")}));
  acts.appendChild(mkBtn("Importar lo pegado","",function(){
    var e=matImport(ta.value);
    if(e){say(e,true);return}
    sh.close();sdSay("Materiales importados.");if(done)done();
  },"Reemplazar los materiales de este aparato por lo que pegaste arriba"));
  sh=sdSheet("Pasar los materiales a otro aparato",[h("p",{text:"Aquí va lo que cambiaste o agregaste (no el catálogo entero). Para importar, pega arriba el texto del otro aparato y toca «Importar»; reemplaza lo de este."}),ta,acts,msg]);
  return sh;
}

/* ---------- la pantalla «Materiales y precios» ---------- */
function matOpen(){
  if(sdOpen&&SDG.stack.length)sdGo(matMgrView);
  else{SDG.stack=[];sdGo(matMgrView)}
}
function matMgrView(root){
  root.appendChild(sdHead("Materiales y precios",{back:sdBack}));
  var body=h("div",{class:"sdb"}),chips=h("div",{class:"sdchips"}),list=h("div",{class:"mtl"}),st=MAT_UI,q=h("input",{type:"search",class:"num mtq",placeholder:"Buscar: color, marca, espesor…","aria-label":"Buscar material",autocomplete:"off"}),more=h("p",{class:"fine"}),MAXV=90;
  root.appendChild(body);
  q.value=st.q||"";
  body.appendChild(h("p",{class:"sdi",text:"Tableros, tapacantos, puertas, marcos y herrajes con su precio, color, espesor y tamaño de lámina. Los de partida son de Maderas San Miguel (sanmiguelmadera.com, diciembre 2026): el precio de un tablero es por lámina. Los colores salen de las fotos del catálogo cuando se pudo y, si no, del nombre. Toca un material para cambiarlo."}));
  function draw(){
    matChips(chips,{},st,draw);
    list.textContent="";
    var items=matFilt({t:st.t,q:st.q});
    items.slice(0,MAXV).forEach(function(it){
      var b=matRow(it,false);
      if(it.own||it.ed)b.querySelector("small").textContent+=it.own?" · tuyo":" · cambiado";
      b.addEventListener("click",function(){matEditSheet(it.id,"",draw)});
      list.appendChild(b);
    });
    more.textContent=items.length>MAXV?"Hay "+(items.length-MAXV)+" más: escribe arriba para buscar.":(items.length?"":"Ninguno con eso.");
  }
  q.addEventListener("input",function(){st.q=q.value;draw()});
  body.appendChild(h("div",{class:"sdrow"},[mkBtn("Catálogos de tiendas","on",function(){sdGo(catMgrView)},"Listas de productos y precios de cada tienda (San Miguel, CELASA, Novex, EPA…): subirlas, buscar y usar el precio")]));
  body.appendChild(chips);body.appendChild(q);body.appendChild(list);body.appendChild(more);
  var row=h("div",{class:"sdrow"});
  row.appendChild(mkBtn("＋ Material nuevo","on",function(){matEditSheet(null,st.t||"mel",draw)}));
  row.appendChild(mkBtn("Canto delgado y grueso","",function(){matCantoSheet(draw)},"Cambiar a qué equivale el canto delgado y el grueso"));
  body.appendChild(row);
  var row2=h("div",{class:"sdrow"}),mon=matTxt(matMon(),function(v){matMonSet(v);draw()},"Moneda","Q");
  mon.style.width="64px";
  row2.appendChild(h("label",{class:"dzk"},["Moneda",mon]));
  row2.appendChild(mkBtn("Exportar o importar","mini",function(){matShareSheet(draw)},"Pasar los materiales a otro aparato"));
  var armed=false,rt=0,rb=mkBtn("Restaurar el catálogo","mini red",function(){
    if(!armed){armed=true;rb.textContent="¿Seguro? Toca otra vez";clearTimeout(rt);rt=setTimeout(function(){armed=false;rb.textContent="Restaurar el catálogo"},3400);return}
    matResetAll();sdSay("Listo: el catálogo de San Miguel quedó como venía (tus materiales nuevos siguen).");draw();armed=false;rb.textContent="Restaurar el catálogo";
  },"Quitar los cambios y los materiales quitados del catálogo de San Miguel");
  row2.appendChild(rb);
  body.appendChild(row2);
  body.appendChild(h("small",{class:"fine",text:"Se guarda en este aparato. Los precios de los herrajes se escriben en la lista de cortes, junto a cada uno."}));
  draw();
}

/* ---------- los materiales de un mueble puesto en el plano ---------- */
/* el material de una pieza solo (o de todas las piezas de ese material del diseño): lo elegido va en el mueble, no en el diseño */
function dzOvRole(o,ud,rk,it){
  var dz=dzGeoUp(ud),bp=matRoleParam(dz,rk);
  if(it){
    if(!o.mm)o.mm={};o.mm[rk]=it.id;
    if(bp&&it.e>0){if(!o.pv)o.pv={};o.pv[bp]=String(it.e)}
  }else{
    if(o.mm){delete o.mm[rk];if(!Object.keys(o.mm).length)delete o.mm}
    if(bp&&o.pv){delete o.pv[bp];if(!Object.keys(o.pv).length)delete o.pv}
  }
  commit();
}
function dzOvPiece(o,ix,it){
  if(it){if(!o.pm)o.pm={};o.pm[ix]=it.id}
  else if(o.pm){delete o.pm[ix];if(!Object.keys(o.pm).length)delete o.pm}
  commit();
}
function dzMatsSec(o,ud,res,redraw){
  var dz=dzGeoUp(ud),d=h("details",{class:"sdsec"}),roles={},order=[],box=h("div");
  d.appendChild(h("summary",{text:"Materiales de este mueble"}));
  if(DZ_OPEN.mi)d.setAttribute("open","");
  d.addEventListener("toggle",function(){DZ_OPEN.mi=d.open});
  res.rows.forEach(function(r){var k=r.m||"";if(k&&!r.dib&&!roles[k]){roles[k]=r;order.push(k)}});
  if(!order.length)box.appendChild(h("p",{class:"fine",text:"Este mueble no tiene materiales en su despiece."}));
  order.forEach(function(k){
    var r=roles[k],mt=r.mt,ov=!!(o.mm&&o.mm[k]),row=h("div",{class:"mtrole"}),m=h("span",{class:"mtm"}),rn=res.mats[k],bp=matRoleParam(dz,k),warn=null;
    row.appendChild(matSw(mt.c));
    m.appendChild(h("small",{text:rn&&rn.n?rn.n:k}));
    m.appendChild(h("b",{text:mt.n+(ov?" ✎":"")}));
    m.appendChild(h("small",{text:(mt.te?matE(mt.te,mt.ei):(r.e>0?matE(r.e):""))+(mt.h?" · "+mt.h[0]+" × "+mt.h[1]+" mm":"")+(mt.p>0?" · "+matQ(mt.p)+" por lámina":(mt.h?" · sin precio":""))}));
    row.appendChild(m);
    row.appendChild(mkBtn("Cambiar","mini",function(){
      matPick({title:"Material de «"+(rn&&rn.n?rn.n:k)+"»",boards:true,cur:mt.lib,
        onPick:function(it){dzOvRole(o,ud,k,it);redraw()}});
    },"Cambiar el material de todas las piezas de este tipo en este mueble"));
    if(ov)row.appendChild(mkBtn("Como el diseño","mini",function(){dzOvRole(o,ud,k,null);redraw()},"Volver al material del diseño"));
    box.appendChild(row);
    /* el tablero mide distinto a lo que el mueble usa */
    if(mt.te&&res.rows.some(function(q){return q.m===k&&!(o.pm&&o.pm[q.ix])&&Math.abs(q.e-mt.te)>0.05})){
      warn=h("div",{class:"mtwarn"});
      warn.appendChild(document.createTextNode("El tablero mide "+dzOptNum(mt.te)+" mm y estas piezas salen de otro espesor. "));
      if(bp)warn.appendChild(mkBtn("Usar "+dzOptNum(mt.te)+" mm","mini",function(){if(!o.pv)o.pv={};o.pv[bp]=String(mt.te);commit();redraw()},"Poner el espesor del tablero en el mueble"));
      else warn.appendChild(document.createTextNode("Su espesor se escribe fijo en el diseño: cámbialo ahí."));
      box.appendChild(warn);
    }
  });
  if(o.mm||o.pm)box.appendChild(h("div",{class:"sdrow"},[mkBtn("Todos como el diseño","mini",function(){
    var bps=[];
    Object.keys(o.mm||{}).forEach(function(k){var bp=matRoleParam(dz,k);if(bp&&o.pv){delete o.pv[bp]}});
    if(o.pv&&!Object.keys(o.pv).length)delete o.pv;
    delete o.mm;delete o.pm;commit();redraw();
  },"Quitar los materiales cambiados de este mueble")]));
  box.appendChild(h("small",{class:"fine",text:"«Cambiar» pone otro tablero de la biblioteca en todas las piezas de ese material (y ajusta el espesor del mueble). Para una sola pieza, tócala en «Vistas del mueble» y elige «Material solo de esta pieza»."}));
  d.appendChild(box);
  return d;
}
/* el botón de una pieza elegida: su material solo para ella */
function dzMatPieceUI(o,ud,res,drawAll){
  return function(row,ri,mh){
    var ix=row.ix,ov=!!(o.pm&&o.pm[ix]);
    mh.appendChild(mkBtn(ov?"Cambiar su material":"Material solo de esta pieza","mini",function(){
      matPick({title:"Material de «"+row.n+"»",boards:true,cur:ov?o.pm[ix]:(row.mt&&row.mt.lib),
        onPick:function(it){dzOvPiece(o,ix,it);drawAll()}});
    },"Elegir un material de la biblioteca solo para esta pieza"));
    if(ov)mh.appendChild(mkBtn("Como el mueble","mini",function(){dzOvPiece(o,ix,null);drawAll()},"Quitar el material propio de esta pieza"));
  };
}

/* ---------- en el editor del símbolo: un material de la biblioteca para un material del diseño ---------- */
function dzRoleFor(D,it){
  var i,k,n=1,used={};
  for(i=0;i<D.materiales.length;i++)if(D.materiales[i].lib===it.id)return D.materiales[i];
  if(D.materiales.length>=DZ_MAXM)return null;
  D.materiales.forEach(function(q){used[q.k]=1});
  k="l1";while(used[k])k="l"+(++n);
  var m={k:k,n:matName(it),lib:it.id};
  if(it.h)m.h=it.h.slice();if(it.v)m.v=1;
  D.materiales.push(m);
  return m;
}
function dzLinkRole(D,m,it){
  var bp;
  m.lib=it.id;m.n=matName(it).slice(0,40);
  if(it.h)m.h=it.h.slice();
  if(it.v&&it.h)m.v=1;else delete m.v;
  bp=matRoleParam(D,m.k);
  if(bp&&it.e>0)D.param.forEach(function(p){if(p.k===bp)p.v=String(it.e)});
}
