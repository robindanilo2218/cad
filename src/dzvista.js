/* ================= DESPIECE: las pantallas =================
   dzEditor: la pestaña «Despiece» del editor de un símbolo (parámetros, piezas, herrajes y materiales en fórmulas, con el resultado abajo).
   dzListUI: la lista de cortes (por material y espesor, con cantos, láminas y herrajes) y cómo mandarla.
   dzInstView: el despiece de un mueble puesto en el plano, con su alto y sus parámetros.
   dzPlanView: el de todos los muebles del plano juntos. */
var DZ_OPEN={vw:true,par:true,pz:true,hw:false,mt:false,res:true,mi:false},DZ_PV={an:null,fo:null,al:null},DZ_PX=-1,DZ_GO=false;

function dzFxIn(val,cb,ph,cls,aria,live){
  var i=h("input",{type:"text",class:cls||"num",placeholder:ph||"","aria-label":aria||ph||"Fórmula",autocomplete:"off",autocapitalize:"off",spellcheck:"false",inputmode:"text"}),t=0;
  i.value=val==null?"":val;
  i.addEventListener("change",function(){clearTimeout(t);cb(i.value,true)});
  if(live)i.addEventListener("input",function(){clearTimeout(t);t=setTimeout(function(){cb(i.value,false)},260)});
  i.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();i.blur()}});
  return i;
}
function dzSel(opts,val,cb,aria){
  var s=h("select",{class:"num","aria-label":aria||""});
  opts.forEach(function(o){s.appendChild(h("option",{value:o[0],text:o[1]}))});
  s.value=val;s.addEventListener("change",function(){cb(s.value)});
  return s;
}
function dzHelpSheet(){
  sdSheet("Cómo escribir las fórmulas",[
    h("p",{text:"Cada medida del despiece es una fórmula que usa las medidas del mueble, así cuando cambias el ancho, el fondo o el alto en el plano, los cortes se recalculan."}),
    h("ul",{class:"help"},[
      h("li",{text:"an = ancho, fo = fondo, al = alto del mueble."}),
      h("li",{text:"Las claves de tus parámetros: e (espesor), z (zócalo), np (puertas)…"}),
      h("li",{text:"Números sin unidad son milímetros. También vale 3/4\", 2cm, 0.018m, 2' 6\"."}),
      h("li",{text:"Sumar +, restar −, multiplicar *, dividir /, y paréntesis ( )."}),
      h("li",{text:"Ejemplo: ancho de una repisa = an-2*e-2"}),
      h("li",{text:"Ejemplo: ancho de cada puerta = (an-(np+1)*h)/np"}),
      h("li",{text:"si(condición, entonces, si no): si(an>650, 2, 1) son 2 puertas cuando el mueble pasa de 650 mm."}),
      h("li",{text:"También min(a,b), max(a,b), round(x), ceil(x), abs(x) y raiz(x). techo es la altura del cielo. Decimales con punto: 2.5"}),
      h("li",{text:"Cantos: L = los lados del largo, A = los del ancho (0, 1 o 2 de cada uno). El tipo (delgado o grueso) se elige en cada pieza y a qué equivale cada uno, en «Materiales y precios»."})
    ])
  ]);
}

/* ---------- los dibujitos de cómo caben las piezas en cada lámina ----------
   Cada pieza lleva su número (el mismo de la lista) y sus medidas; el canto se marca con una línea en el lado que lo lleva; los sobrantes que
   sirven van rayados con su letra S. */
function dzSheetsSvg(pack,max){
  var wrap=h("div",{class:"dzsh"}),fills=["#e8edff","#e3f3ea","#fff1dc","#f3e6fb","#e1f2f7"];
  pack.sheets.slice(0,max||8).forEach(function(s,si){
    var sv=document.createElementNS(NS,"svg"),pw=pack.L,ph=pack.W,t,df,pt;
    sv.setAttribute("viewBox","0 0 "+pw+" "+ph);sv.setAttribute("class","dzsv");sv.setAttribute("role","img");sv.setAttribute("aria-label","Lámina "+(si+1)+" de "+pack.n);
    df=el(sv,"defs",{});pt=el(df,"pattern",{id:"dzhat",width:36,height:36,patternUnits:"userSpaceOnUse",patternTransform:"rotate(45)"});
    el(pt,"line",{x1:0,y1:0,x2:0,y2:36,stroke:"#b9c0d4","stroke-width":7});
    el(sv,"rect",{x:0,y:0,width:pw,height:ph,fill:"#fff",stroke:"#6b7690","stroke-width":6});
    s.off.forEach(function(o){
      var fs=Math.min(o.h*.4,o.w*.3,64);
      el(sv,"rect",{x:o.x,y:o.y,width:o.w,height:o.h,fill:"url(#dzhat)",stroke:"#9aa3b8","stroke-width":2});
      if(fs>=22){
        el(sv,"rect",{x:o.x+o.w/2-fs*.9,y:o.y+o.h/2-fs*.6,width:fs*1.8,height:fs*1.2,rx:fs*.2,fill:"#fff","fill-opacity":.85});
        el(sv,"text",{x:o.x+o.w/2,y:o.y+o.h/2,"font-size":fs,"text-anchor":"middle","dominant-baseline":"central",fill:"#55607f",class:"sdrt"},o.id);
      }
    });
    s.pcs.forEach(function(p,i){
      var num=p.id!=null?String(p.id):"",dm=dzFmt(p.l)+"×"+dzFmt(p.a),fs,top,bot,lef,rig,ln=function(x1,y1,x2,y2){
        el(sv,"line",{x1:x1,y1:y1,x2:x2,y2:y2,stroke:p.ct==="g"?"#c2410c":"#e8891c","stroke-width":p.ct==="g"?13:8})};
      el(sv,"rect",{x:p.x,y:p.y,width:p.w,height:p.h,fill:fills[(p.id||i)%fills.length],stroke:"#4f60b8","stroke-width":3});
      /* canto: L1 y L2 son los lados del largo; A1 y A2 los del ancho (si la pieza está girada, el largo va de arriba abajo) */
      if(!p.sw){top=p.cl>=1;bot=p.cl>=2;lef=p.ca>=1;rig=p.ca>=2}else{lef=p.cl>=1;rig=p.cl>=2;top=p.ca>=1;bot=p.ca>=2}
      if(top)ln(p.x+8,p.y+8,p.x+p.w-8,p.y+8);
      if(bot)ln(p.x+8,p.y+p.h-8,p.x+p.w-8,p.y+p.h-8);
      if(lef)ln(p.x+8,p.y+8,p.x+8,p.y+p.h-8);
      if(rig)ln(p.x+p.w-8,p.y+8,p.x+p.w-8,p.y+p.h-8);
      fs=Math.min(p.h*.3,p.w/(Math.max(dm.length,num.length+2)*.6),70);
      if(fs>=22&&num){
        el(sv,"text",{x:p.x+p.w/2,y:p.y+p.h/2-fs*.6,"font-size":fs,"text-anchor":"middle","dominant-baseline":"central",fill:"#1b2a63","font-weight":700,class:"sdrt"},"("+num+")");
        el(sv,"text",{x:p.x+p.w/2,y:p.y+p.h/2+fs*.6,"font-size":fs,"text-anchor":"middle","dominant-baseline":"central",fill:"#1b2a63",class:"sdrt"},dm);
      }else{
        fs=Math.min(p.h*.5,p.w/(Math.max(num.length,1)*.7),70);
        if(fs>=22&&num)el(sv,"text",{x:p.x+p.w/2,y:p.y+p.h/2,"font-size":fs,"text-anchor":"middle","dominant-baseline":"central",fill:"#1b2a63","font-weight":700,class:"sdrt"},num);
        else{
          fs=Math.min(p.h*.42,p.w/(dm.length*.58));
          if(fs>=26)el(sv,"text",{x:p.x+p.w/2,y:p.y+p.h/2,"font-size":Math.min(fs,70),"text-anchor":"middle","dominant-baseline":"central",fill:"#1b2a63",class:"sdrt"},dm);
        }
      }
    });
    t=h("div",{class:"dzshi"});
    t.appendChild(h("small",{text:"Lámina "+(si+1)+" de "+pack.n+" · "+s.pcs.length+(s.pcs.length===1?" pieza":" piezas")+" · "+s.cuts+" cortes (≈ "+dzMts(s.len)+" m)"}));t.appendChild(sv);wrap.appendChild(t);
  });
  if(pack.sheets.length>(max||8))wrap.appendChild(h("small",{class:"fine",text:"Se muestran las primeras "+(max||8)+" láminas."}));
  return wrap;
}
/* lo que se corta de barras o tablas: cuántas hay que comprar y qué sale de cada una */
function dzBarUI(g){
  var box=h("div",{class:"dzof"}),ul=h("ul",{class:"dzhw"});
  box.appendChild(h("p",{class:"dzt",text:g.q+" piezas · "+dzMts(g.len)+" m · "+g.bar.n+(g.bar.n===1?" barra":" barras")+" de "+dzLen(g.m.bar)+dzPriceTxt(g)+" (aprovecha "+Math.round(g.bar.use*100)+" %)"}));
  dzBarTxt(g.bar).forEach(function(t){ul.appendChild(h("li",{text:t}))});
  box.appendChild(ul);
  box.appendChild(h("small",{class:"fine",text:"Medidas en "+dzUnit()+"; entre paréntesis, el número de la pieza."}));
  if(g.bar.over.length)box.appendChild(h("p",{class:"sdinfo bad",text:"No salen de una barra: "+g.bar.over.join(", ")}));
  return box;
}
/* los sobrantes que todavía sirven (de 100 mm o más por lado), de mayor a menor */
function dzOffList(pack){
  var box=h("div",{class:"dzof"});
  if(!pack.offList||!pack.offList.length){box.appendChild(h("small",{class:"fine",text:"No quedan sobrantes que sirvan (todos de menos de "+dzFmt(DZ_SOBMIN)+" por lado)."}));return box}
  box.appendChild(h("small",{class:"fine",text:"Sobrantes que sirven (rayados en el dibujo):"}));
  var ul=h("ul",{class:"dzhw"});
  pack.offList.forEach(function(e){ul.appendChild(h("li",{text:e.id+" · "+e.q+" de "+dzFmt(e.w)+" × "+dzFmt(e.h)}))});
  box.appendChild(ul);
  return box;
}

/* ---------- la lista de cortes ---------- */
function dzListUI(box,items,o){
  o=o||{};
  var wrap=h("div",{class:"dzl"}),shows={};
  box.appendChild(wrap);
  function draw(){
    wrap.textContent="";
    var G=dzGroups(items,dzKerf(),dzTrim()),errs=[],bar,txt,ta=h("textarea",{class:"sdta",readonly:"readonly",rows:"6",hidden:"hidden","aria-label":"Texto de la lista"}),msg=h("p",{class:"msg"});
    G.multi=!!o.multi||items.length>1;G.mue=dzvMue(items);
    items.forEach(function(it){it.res.errs.forEach(function(e){errs.push((it.lab&&items.length>1?it.lab+": ":"")+e)})});
    if(errs.length){
      var ul=h("ul",{class:"fl"});errs.slice(0,8).forEach(function(e){ul.appendChild(h("li",{text:e}))});
      wrap.appendChild(h("p",{class:"sdinfo bad",text:"Revisa estas fórmulas:"}));wrap.appendChild(ul);
    }
    bar=h("div",{class:"sdrow"});
    bar.appendChild(mkSeg("Medidas en",[["mm","mm"],["cm","cm"],["in","pulgadas"]],dzUnit(),function(u){dzUnitSet(u);draw()}));
    var kin=h("input",{type:"text",inputmode:"decimal",class:"num sdk","aria-label":"Grosor de la sierra en milímetros"});kin.value=String(dzKerf());
    kin.addEventListener("change",function(){var v=parseFloat(String(kin.value).replace(",","."));if(isFinite(v)&&v>=0&&v<=10){dzKerfSet(v);draw()}else kin.value=String(dzKerf())});
    bar.appendChild(h("label",{class:"dzk"},["Sierra (mm)",kin]));
    var tin=h("input",{type:"text",inputmode:"decimal",class:"num sdk","aria-label":"Refilado de la lámina en milímetros (lo que se recorta en total)"});tin.value=String(dzTrim());
    tin.addEventListener("change",function(){var v=parseFloat(String(tin.value).replace(",","."));if(isFinite(v)&&v>=0&&v<=40){dzTrimSet(v);draw()}else tin.value=String(dzTrim())});
    bar.appendChild(h("label",{class:"dzk"},["Refilado (mm)",tin]));
    bar.appendChild(mkTog("Tornillería",dzTornOn(),function(){dzTornSet(!dzTornOn());draw();dzvRedrawAll()},"Sumar a los herrajes los tornillos que salen de donde se tocan las piezas del mueble armado"));
    if(dzTornOn())bar.appendChild(mkSeg("Unión",[["conf","Confirmat","Tornillos confirmat: van por la cara de una pieza hasta el canto de la otra"],["mini","Minifix + tarugo","Tambor Ø15 y perno, con un tarugo entre cada dos: se arma y se desarma"]],dzUnion(),function(u){dzUnionSet(u);draw();dzvRedrawAll()}));
    bar.appendChild(dzGuiaBtn());
    bar.appendChild(mkBtn("Materiales y precios","",function(){matOpen()},"Abrir la biblioteca de materiales con sus precios"));
    if(G.groups.some(function(g){return g.band>0}))bar.appendChild(mkBtn("Canto: delgado "+dzOptNum(matCn("d").e)+" mm · grueso "+dzOptNum(matCn("g").e)+" mm","",function(){matCantoSheet(draw)},"Cambiar a qué equivale el canto delgado y el grueso"));
    wrap.appendChild(bar);
    if(!G.groups.length&&!G.hw.length){wrap.appendChild(h("p",{class:"sdinfo",text:"Todavía no hay piezas que cortar con estas medidas."}));return}
    G.groups.forEach(function(g,gi){
      var card=h("div",{class:"dzg"}),tb=h("table",{class:"rmt"}),th=h("tr");
      var hh4=h("h4");if(g.m.c)hh4.appendChild(matSw(g.m.c));hh4.appendChild(document.createTextNode(g.m.n+(g.e&&!g.m.bar?" · "+dzFmt(g.e)+" "+dzUnit():"")));card.appendChild(hh4);
      if(g.bar){
        /* tubo y tablas: solo largos, y cómo salen de cada barra */
        var th0=h("tr");[["#","n"],["Cant.","n"],["Largo","n"],["Pieza",""]].forEach(function(c){th0.appendChild(h("th",{text:c[0],class:c[1]}))});tb.appendChild(th0);
        g.rows.forEach(function(r){
          var tr=h("tr"),c2=h("td");c2.appendChild(document.createTextNode(r.n));
          if(r.nt)c2.appendChild(h("small",{class:"fine",text:" "+r.nt}));
          if(G.multi&&r.from.length)c2.appendChild(h("small",{class:"fine",text:" ["+r.from.join(", ")+"]"}));
          tr.appendChild(h("td",{text:String(r.id),class:"n"}));tr.appendChild(h("td",{text:String(r.q),class:"n"}));tr.appendChild(h("td",{text:dzFmt(r.l),class:"n"}));tr.appendChild(c2);tb.appendChild(tr);
        });
        var sc0=h("div",{class:"dzscroll"});sc0.appendChild(tb);card.appendChild(sc0);card.appendChild(dzBarUI(g));wrap.appendChild(card);return;
      }
      if(g.m.h)card.appendChild(h("small",{class:"fine",text:dzSheetTxt(g).replace(/^l/,"L")+" · "+dzGirar(g)}));
      var hasC=g.rows.some(function(r){return r.cl||r.ca}),hasB=g.rows.some(function(r){return r.bs>0}),cols=[["#","n"],["Cant.","n"],["Largo","n"],["Ancho","n"],["Pieza",""]];
      if(hasC)cols=cols.concat([["L1","cs"],["L2","cs"],["A1","cs"],["A2","cs"]]);
      if(hasB)cols.push(["Bisag.","cs"]);
      cols.push(["Girar","cs"]);
      cols.forEach(function(c){th.appendChild(h("th",{text:c[0],class:c[1]}))});
      tb.appendChild(th);
      g.rows.forEach(function(r){
        var tr=h("tr"),sd=dzSides(r);
        var c2=h("td");c2.appendChild(document.createTextNode(r.n));
        if(r.nt)c2.appendChild(h("small",{class:"fine",text:" "+r.nt}));
        if(G.multi&&r.from.length)c2.appendChild(h("small",{class:"fine",text:" ["+r.from.join(", ")+"]"}));
        tr.appendChild(h("td",{text:String(r.id),class:"n"}));tr.appendChild(h("td",{text:String(r.q),class:"n"}));
        tr.appendChild(h("td",{text:dzFmt(r.l),class:"n"}));tr.appendChild(h("td",{text:dzFmt(r.a),class:"n"}));
        tr.appendChild(c2);
        if(hasC)["L1","L2","A1","A2"].forEach(function(k){var on=sd.indexOf(k)>=0;tr.appendChild(h("td",{text:on?dzCantoLet(r):"·",class:"cs"+(on?" m":"")}))});
        if(hasB)tr.appendChild(h("td",{text:r.bs>0?String(r.bs):"·",class:"cs"+(r.bs>0?" m":"")}));
        tr.appendChild(h("td",{text:g.m.v?"No":"Sí",class:"cs"}));
        tb.appendChild(tr);
      });
      var sc=h("div",{class:"dzscroll"});sc.appendChild(tb);card.appendChild(sc);
      if(hasC||hasB)card.appendChild(h("small",{class:"fine",text:(hasC?"Canto: L1 L2 = lados largos, A1 A2 = lados anchos; "+dzCantoLeg()+". ":"")+(hasB?"Bisag.: bisagras por pieza, en el lado largo.":"")}));
      card.appendChild(h("p",{class:"dzt",text:g.q+" piezas · "+dzArea(g.area)+" m²"+(g.band>0?" · canto "+dzBandTxt(g):"")+(g.pack?" · ≈ "+g.pack.n+(g.pack.n===1?" lámina":" láminas")+dzPriceTxt(g)+" (aprovecha "+Math.round(g.pack.use*100)+" %)":"")+(g.pack&&g.pack.n?" · sierra: "+g.pack.cuts+" cortes (≈ "+dzMts(g.pack.len)+" m)":"")}));
      if(g.pack&&g.pack.over.length)card.appendChild(h("p",{class:"sdinfo bad",text:"No caben en la lámina: "+g.pack.over.join(", ")}));
      if(g.pack&&g.pack.n){
        var sb=mkTog("Ver los cortes",!!shows[gi],function(){shows[gi]=!shows[gi];draw()},"Ver cómo se cortan las piezas en cada lámina");
        card.appendChild(sb);
        if(shows[gi]){card.appendChild(dzSheetsSvg(g.pack,8));card.appendChild(dzOffList(g.pack))}
        card.appendChild(h("p",{class:"fine",text:"Es un cálculo aproximado para comprar láminas; el aserrador lo ajusta."}));
      }
      wrap.appendChild(card);
    });
    if(G.hw.length){
      var hc=h("div",{class:"dzg"});hc.appendChild(h("h4",{text:"Herrajes"}));
      var hu=h("ul",{class:"dzhw"});
      var dlt=h("datalist",{id:"mtiendas"});matTiendas().forEach(function(t){dlt.appendChild(h("option",{value:t}))});hc.appendChild(dlt);
      G.hw.forEach(function(x){
        var li=h("li",{class:"dzhl"}),p=matHwPrice(x),pi,si,own=matHwStoreOwn(x.n),ef=matHwStore(x);
        li.appendChild(h("span",{text:x.q+" "+x.u+" · "+x.n+(x.nt?" ("+x.nt+")":"")}));
        li.appendChild(mkBtn("Buscar precio","mini",function(){catApplyHw(x,draw)},"Buscar el precio de «"+x.n+"» en los catálogos de las tiendas"));
        pi=matInp(p>0?p:"",function(v,t){if(t===""){matHwSet(x.n,null)}else if(isFinite(v)&&v>=0)matHwSet(x.n,v);else return;draw()},"Precio de «"+x.n+"» por "+x.u,"num mtp");
        pi.placeholder="precio";
        si=h("input",{type:"text",class:"num mtt",list:"mtiendas",maxlength:"30",placeholder:ef||"tienda","aria-label":"Tienda de «"+x.n+"»",autocomplete:"off",spellcheck:"false"});
        si.value=own?ef:"";
        si.addEventListener("change",function(){matHwSetStore(x.n,si.value);draw()});
        si.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();si.blur()}});
        li.appendChild(h("span",{class:"mtpg"},[si,h("label",{class:"mtpl"},[matMon(),pi])]));
        hu.appendChild(li);
      });
      hc.appendChild(hu);hc.appendChild(h("small",{class:"fine",text:"Escribe el precio de cada uno y la tienda donde lo compras (San Miguel, CELASA, Novex, EPA, Cemaco u otra que escribas), o toca «Buscar precio» para sacarlo de los catálogos de las tiendas. Queda guardado por nombre y «Para comprar» suma por tienda."}));wrap.appendChild(hc);
    }
    var B=dzBuy(G);
    if(B.lines.some(function(l){return!l.info&&(l.k!=="hw"||l.p>0)})){
      var bc=h("div",{class:"dzg"}),bu=h("ul",{class:"dzhw"});
      bc.appendChild(h("h4",{text:"Para comprar"}));
      B.lines.forEach(function(l){if(l.k==="hw"&&!(l.p>0))return;bu.appendChild(h("li",{text:l.s+dzBuyPrice(l)}))});
      bc.appendChild(bu);
      bc.appendChild(h("p",{class:"dzt",text:"Total aproximado: "+matQ(B.tot)+(B.miss.length?" · sin precio: "+B.miss.join(", "):"")}));
      var tts=dzBuyStores(B);if(tts)bc.appendChild(h("p",{class:"fine",text:tts}));
      bc.appendChild(h("small",{class:"fine",text:"Precios de referencia (Maderas San Miguel, dic 2026; el de un tablero es por lámina). Cámbialos en «Materiales y precios». El canto lleva 10 % de sobra."}));
      wrap.appendChild(bc);
    }
    txt=dzText(o.title||"",G);var otx=dzOptText(G);
    function say(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")}
    if(G.groups.length){
      /* en papel: la lista de piezas y cada lámina con sus cortes */
      var paper=h("div",{class:"sdrow"}),shb;
      wrap.appendChild(h("small",{class:"fine",text:"En papel: la lista de piezas y cada lámina dibujada con sus cortes."}));
      paper.appendChild(mkBtn("PDF","on",function(){dzpSave(G,o.title,say)},"Guardar en PDF: la lista de piezas y cada lámina con sus cortes"));
      paper.appendChild(mkBtn("Imprimir","",function(){dzpPrint(G,o.title,say)},"Imprimir la lista de piezas y cada lámina con sus cortes"));
      if(dzpShareOk()){shb=mkBtn("Mandar PDF","",function(){dzpShare(G,o.title,say,shb)},"Mandar el PDF con el menú del teléfono (WhatsApp, correo…)");paper.appendChild(shb)}
      wrap.appendChild(paper);
    }
    var acts=h("div",{class:"sdrow"});
    acts.appendChild(mkBtn("Copiar texto","on",function(){copyText(txt,ta,function(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")},"Lista copiada. Pégala donde quieras.")}));
    acts.appendChild(h("a",{class:"bt",href:"https://wa.me/?text="+encodeURIComponent(txt),target:"_blank",rel:"noopener",text:"WhatsApp"}));
    acts.appendChild(mkBtn("Para el optimizador","",function(){copyText(otx,ta,function(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")},"Lista copiada en milímetros, lista para teclearla en el optimizador de cortes.")},"Copiar la lista en milímetros para teclearla en un optimizador de cortes en línea"));
    if(DL)acts.appendChild(mkBtn("CSV (Excel)","",function(){
      saveFile(simFileName("Despiece "+(o.title||""),".csv"),dzCsv(G),function(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")},"Archivo guardado.");
    },"Guardar la lista para abrirla en Excel"));
    if(typeof navigator.share==="function")acts.appendChild(mkBtn("Compartir","",function(){var p;try{p=navigator.share({title:"Despiece",text:txt})}catch(e){p=Promise.reject(e)}Promise.resolve(p).then(null,function(){})}));
    wrap.appendChild(acts);wrap.appendChild(msg);wrap.appendChild(ta);
  }
  draw();
  return{redraw:draw,groups:function(){return dzGroups(items,dzKerf())}};
}

/* ---------- el despiece de un mueble puesto en el plano ---------- */
function dzObjById(id){
  var i,l=S.objs||[];
  for(i=0;i<l.length;i++)if(l[i].id===id)return l[i];
  return null;
}
function dzInstView(root,oid){
  var o=dzObjById(oid),ud=o&&UD[o.t];
  root.appendChild(sdHead("Despiece",{back:sdBack}));
  var body=h("div",{class:"sdb"});root.appendChild(body);
  if(!o||!ud||!ud.despiece){body.appendChild(h("p",{class:"sdi",text:"Esta pieza no tiene despiece."}));return}
  var holder=h("div"),lst=null;
  function drawAll(){
    holder.textContent="";
    var d=dzDimsOf(o,ud),res=dzRunOf(o,ud),grid=h("div",{class:"rgrid"});
    holder.appendChild(h("h4",{class:"sdh4",text:obName(o)}));
    holder.appendChild(h("p",{class:"sdi",text:"Ancho "+dzFmt(d.an)+" × fondo "+dzFmt(d.fo)+" × alto "+(d.al?dzFmt(d.al):"—")+" "+dzUnit()+". El ancho y el fondo salen del tamaño que tiene en el plano."}));
    grid.appendChild(sdField("Alto ("+dzUnit()+")",sdNumF(d.al,function(v){
      if(v>0)o.ht=simR4(clamp(v/1000,.005,6));else delete o.ht;commit();drawAll();
    },"Alto del mueble")));
    res.pars.forEach(function(p){
      var ov=o.pv&&o.pv[p.k]!=null,inp;
      if(p.t==="n"){
        inp=h("input",{type:"text",inputmode:"decimal",class:"num","aria-label":p.n,autocomplete:"off"});inp.value=String(Math.round(p.v*100)/100);
        inp.addEventListener("change",function(){
          var v=parseFloat(String(inp.value).replace(",","."));
          if(!isFinite(v)||v<0){inp.value=String(Math.round(p.v*100)/100);return}
          if(!o.pv)o.pv={};o.pv[p.k]=String(Math.round(v*100)/100);commit();drawAll();
        });
      }else inp=sdNumF(p.v,function(v){
        if(!o.pv)o.pv={};o.pv[p.k]=String(Math.round(v*10)/10);commit();drawAll();
      },p.n);
      var lab=h("label",{class:"rf"+(ov?" ov":"")},[h("span",{text:p.n+(p.t==="l"?" ("+dzUnit()+")":"")+(ov?" ✎":"")}),inp]);
      grid.appendChild(lab);
    });
    holder.appendChild(grid);
    (res.avisos||[]).forEach(function(t){holder.appendChild(h("p",{class:"sdinfo bad",text:"⚠ "+t}))});
    var sg=dzSideSeg(o,ud,function(v){if(v)o.fl=1;else delete o.fl;commit();drawAll()});
    if(sg)holder.appendChild(sg);
    if(o.pv&&Object.keys(o.pv).length)holder.appendChild(h("div",{class:"sdrow"},[mkBtn("Volver a los valores del símbolo","mini",function(){delete o.pv;commit();drawAll()})]));
    holder.appendChild(dzMatsSec(o,ud,res,drawAll));
    if(res.rows.some(function(r){return r.o})){
      var vd=h("details",{class:"sdsec"});
      vd.appendChild(h("summary",{text:"Vistas del mueble"}));
      if(DZ_OPEN.vw)vd.setAttribute("open","");
      vd.addEventListener("toggle",function(){DZ_OPEN.vw=vd.open});
      dzvPanel(vd,{key:"i"+oid,get:function(){return{res:res,lab:obName(o),conj:qcConjunto(o,res)}},mat:dzMatPieceUI(o,ud,res,drawAll)});
      holder.appendChild(vd);
    }
    var lh=h("div");holder.appendChild(lh);
    lst=dzListUI(lh,[{lab:obName(o),res:res,o:o,ud:ud}],{title:obName(o)});
    var row=h("div",{class:"sdrow end"});
    row.appendChild(mkBtn("Editar el símbolo","",function(){sdEditId(ud.id)}));
    holder.appendChild(row);
  }
  drawAll();
  body.appendChild(holder);
}

/* ---------- el despiece de todo lo que hay en el plano ---------- */
function dzPlanView(root){
  root.appendChild(sdHead("Despiece del plano",{back:sdBack}));
  var body=h("div",{class:"sdb"}),mode="all",openIx=-1;root.appendChild(body);
  var all=dzPlacedAll();
  if(!all.length){
    body.appendChild(h("p",{class:"sdi",text:"Todavía no hay muebles con despiece en el plano. Pon uno de «Mis símbolos» (por ejemplo, una plantilla de gabinete) y aquí sale la lista de cortes de todos juntos."}));
    return;
  }
  var holder=h("div");
  function draw(){
    holder.textContent="";
    var seg=h("div",{class:"sdrow"}),items=all.map(function(a){
      return{lab:a.lab+(a.sheet?" ("+a.sheet+")":""),res:dzRunOf(a.o,a.ud,a.ppm),o:a.o,ud:a.ud};
    });
    seg.appendChild(mkBtn("Todo junto",mode==="all"?"on":"",function(){mode="all";draw()}));
    seg.appendChild(mkBtn("Por mueble",mode==="one"?"on":"",function(){mode="one";draw()}));
    holder.appendChild(seg);
    holder.appendChild(h("p",{class:"sdi",text:all.length+(all.length===1?" mueble":" muebles")+" con despiece. «Todo junto» suma las piezas iguales para cortar de una vez."}));
    if(mode==="all")dzListUI(holder,items,{title:"el plano",multi:true});
    else items.forEach(function(it,ix){
      var dt=h("details",{class:"sdsec"});
      dt.appendChild(h("summary",{text:it.lab}));
      if(openIx===ix)dt.setAttribute("open","");
      dt.addEventListener("toggle",function(){if(dt.open)openIx=ix;else if(openIx===ix)openIx=-1});
      if(it.res.rows.some(function(r){return r.o}))dzvPanel(dt,{key:"p"+it.lab,get:function(){return{res:it.res,lab:it.lab,conj:it.o?qcConjunto(it.o,it.res):null}},mat:dzMatPieceUI(it.o,it.ud,it.res,draw)});
      dt.appendChild(dzMatsSec(it.o,it.ud,it.res,draw));
      dzListUI(dt,[it],{title:it.lab});
      holder.appendChild(dt);
    });
  }
  draw();body.appendChild(holder);
}
function sdOpenInst(oid){SDG.stack=[];sdGo(function(root){return dzInstView(root,oid)})}
function sdOpenPlanDz(){SDG.stack=[];sdGo(dzPlanView)}

/* ---------- la pestaña «Despiece» del editor de un símbolo ---------- */
function dzNewKey(D,base){
  var i,k,used={};
  D.param.forEach(function(p){used[p.k]=1});
  for(i=1;i<60;i++){k=base+i;if(!used[k]&&dzKeyOk(k))return k}
  return"x"+Date.now().toString(36).slice(-6);
}
function dzEditor(root,ctx){
  root.textContent="";
  var W=ctx.get(),D=W.despiece,box=h("div",{class:"sdform dz"});
  root.appendChild(box);
  if(!D){
    box.appendChild(h("p",{class:"sdi",text:"El despiece es la lista de piezas que se cortan para armar el mueble. Se escribe en fórmulas de su ancho, fondo y alto: al cambiar el tamaño en el plano, los cortes se recalculan solos."}));
    box.appendChild(h("div",{class:"sdrow"},[
      dzGuiaBtn(),
      mkBtn("Empezar en blanco","on",function(){
        W.despiece={param:[{k:"e",n:"Espesor del tablero",t:"l",v:"18"}],piezas:[{n:"Pieza",q:"1",l:"an",a:"fo",e:"e",m:"mel",cl:0,ca:0}],herrajes:[],materiales:[{k:"mel",n:"Melamina",h:[2440,1220]}]};
        ctx.onEdit();ctx.refreshTab();
      })
    ]));
    box.appendChild(h("div",{class:"sec",text:"O parte de una plantilla"}));
    box.appendChild(h("p",{class:"fine",text:"Reemplaza el despiece por el de la plantilla; el dibujo y el tamaño no cambian."}));
    var g=h("div",{class:"sdgrid"}),gb=h("div");
    box.appendChild(gb);box.appendChild(g);
    function fillG(){
      var cur;
      gb.textContent="";g.textContent="";
      cur=simCatBar(gb,"dz",fillG);
      SIM_TPL.forEach(function(t){
        if(!simInCat(t,cur))return;
        var b=h("button",{type:"button",class:"sdcard"});
        b.appendChild(h("span",{class:"n",text:t.n}));b.appendChild(h("small",{text:"piezas y herrajes en fórmulas"}));
        b.addEventListener("click",function(){
          var z=dzClean(t.dz());if(!z)return;
          W.despiece=z;
          if(!W.alto)W.alto=t.alto;
          ctx.onEdit();ctx.refreshTab();
        });
        g.appendChild(b);
      });
    }
    fillG();
    return;
  }
  box.appendChild(h("div",{class:"sdrow"},[dzGuiaBtn(),mkBtn("¿Cómo se escribe?","mini",dzHelpSheet)]));
  var resBox=h("div"),pvUI=null,vwUI=null;
  function edited(){ctx.onEdit()}
  function refreshRes(){
    resBox.textContent="";
    var d=dzPvDims(W);
    resBox.appendChild(h("p",{class:"sdi",text:"Con ancho "+dzFmt(d.an)+", fondo "+dzFmt(d.fo)+" y alto "+dzFmt(d.al)+" "+dzUnit()+":"}));
    var res=dzRun(D,d.an,d.fo,d.al,null);
    dzListUI(resBox,[{lab:W.nombre,res:res}],{title:W.nombre});
    if(vwUI)vwUI.redraw();
  }
  var rt=null;
  function later(){clearTimeout(rt);rt=setTimeout(refreshRes,220)}
  function secOpen(k,title,count,fill){
    var d=h("details",{class:"sdsec"}),sm=h("summary",{});
    sm.appendChild(document.createTextNode(title));
    if(count!=null)sm.appendChild(h("i",{text:" ("+count+")"}));
    if(DZ_OPEN[k])d.setAttribute("open","");
    d.addEventListener("toggle",function(){DZ_OPEN[k]=d.open});
    d.appendChild(sm);fill(d);box.appendChild(d);
    return d;
  }
  function rowBtns(list,i,rerender){
    var r=h("div",{class:"sdrow"});
    r.appendChild(mkBtn("↑","mini sq",function(){if(i>0){var t=list[i-1];list[i-1]=list[i];list[i]=t;edited();rerender()}},"Subir"));
    r.appendChild(mkBtn("↓","mini sq",function(){if(i<list.length-1){var t=list[i+1];list[i+1]=list[i];list[i]=t;edited();rerender()}},"Bajar"));
    r.appendChild(mkBtn("Duplicar","mini",function(){list.splice(i+1,0,JSON.parse(JSON.stringify(list[i])));edited();rerender()}));
    r.appendChild(mkBtn("Borrar","mini red",function(){list.splice(i,1);edited();rerender()}));
    return r;
  }
  /* ----- vistas del mueble ----- */
  secOpen("vw","Vistas del mueble",null,function(sec){
    var hd=h("div");sec.appendChild(hd);
    vwUI=dzvPanel(hd,{key:"e"+(W.id||W.nombre||""),
      get:function(){var d=dzPvDims(W);return{res:dzRun(D,d.an,d.fo,d.al,null),lab:W.nombre}},
      onSel:function(ix){DZ_PX=ix},
      edit:function(ix){DZ_PX=ix;DZ_OPEN.pz=true;DZ_GO=true;ctx.refreshTab()}});
    sec.appendChild(h("div",{class:"sdrow"},[mkBtn("Dibujar el plano con estas piezas","",function(){
      var d=dzPvDims(W),res=dzRun(D,d.an,d.fo,d.al,null),f=dzvFormas(res,{col:W.base==="none"});
      if(!f||!f.length){sdSay("Con estas piezas no sale dibujo del plano: a cada pieza le faltan su orientación y su posición.",true);return}
      if(ctx.setFormas){ctx.setFormas(f);sdSay("Listo: el dibujo del plano se armó con las piezas. Míralo en «Dibujo».")}
    },"Armar el dibujo del plano (visto desde arriba) con las piezas de este mueble")]));
    sec.appendChild(h("small",{class:"fine",text:"El dibujo del plano es un corte a media altura del mueble: se ven las piezas de pie, las puertas y los frentes de cajón. Reemplaza el dibujo que tenga."}));
  });
  /* ----- parámetros ----- */
  secOpen("par","Parámetros",D.param.length,function(sec){
    var lst=h("div");
    function draw(){
      lst.textContent="";
      D.param.forEach(function(p,i){
        var r=h("div",{class:"dzr"});
        r.appendChild(dzFxIn(p.n,function(v){p.n=(v.trim()||p.k).slice(0,30);edited()},"Nombre","num dzn","Nombre del parámetro"));
        r.appendChild(dzFxIn(p.k,function(v){
          var k=v.trim().toLowerCase();
          if(!dzKeyOk(k)||D.param.some(function(q,j){return j!==i&&q.k===k})){sdSay("Esa clave no sirve: una letra y hasta 11 letras o números, sin repetir ni usar an, fo, al.",true);draw();return}
          p.k=k;edited();later();
        },"clave","num dzk2","Clave para usar en las fórmulas"));
        r.appendChild(mkBtn("✕","mini sq x",function(){D.param.splice(i,1);edited();draw();later()},"Quitar el parámetro"));
        r.appendChild(dzSel([["l","Medida"],["n","Cantidad"]],p.t,function(v){p.t=v;edited()},"Tipo"));
        r.appendChild(dzFxIn(p.v,function(v,done){p.v=dzFx(v,100)||"0";if(done)edited();later()},"valor o fórmula (mm)","num dzv","Valor o fórmula",true));
        lst.appendChild(r);
      });
      if(!D.param.length)lst.appendChild(h("p",{class:"fine",text:"Sin parámetros todavía. Sirven para medidas que se repiten (el espesor del tablero) o que cambian (cuántas puertas)."}));
    }
    draw();sec.appendChild(lst);
    sec.appendChild(h("div",{class:"sdrow"},[
      mkBtn("＋ Parámetro","mini",function(){
        if(D.param.length>=DZ_MAXP){sdSay("Son muchos parámetros.",true);return}
        D.param.push({k:dzNewKey(D,"p"),n:"Parámetro",t:"l",v:"0"});edited();draw();
      }),
      mkBtn("¿Cómo se escribe?","mini",dzHelpSheet)
    ]));
  });
  /* ----- piezas ----- */
  secOpen("pz","Piezas",D.piezas.length,function(sec){
    var lst=h("div");
    function draw(){
      lst.textContent="";
      D.piezas.forEach(function(z,i){
        var card=h("div",{class:"dzp"+(DZ_PX===i?" open":"")}),hd=h("button",{type:"button",class:"dzph","aria-expanded":DZ_PX===i?"true":"false"});
        if(DZ_GO&&DZ_PX===i){DZ_GO=false;setTimeout(function(){try{card.scrollIntoView({block:"start",behavior:"smooth"})}catch(_){}},80)}
        hd.appendChild(h("b",{text:z.q+" × "+z.n}));hd.appendChild(h("small",{text:z.l+" × "+z.a+(z.e?" · "+z.e:"")}));
        hd.addEventListener("click",function(){DZ_PX=(DZ_PX===i)?-1:i;draw()});
        card.appendChild(hd);
        if(DZ_PX===i){
          var f=h("div",{class:"rgrid"}),mats=[["","(sin material)"]].concat(D.materiales.map(function(m){return[m.k,m.n]}));
          function fx(lab,key,ph,live){
            return h("label",{class:"rf"},[h("span",{text:lab}),dzFxIn(z[key],function(v,done){
              var t=dzFx(v,key==="q"?60:100);
              if(key==="e"){if(t)z.e=t;else delete z.e}else z[key]=t||(key==="q"?"1":"");
              if(done)edited();later();
            },ph,"num","Pieza "+lab,true)]);
          }
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Nombre"}),dzFxIn(z.n,function(v){z.n=v.trim().slice(0,40)||"Pieza";edited();draw();later()},"Nombre","num","Nombre de la pieza")]));
          f.appendChild(fx("Cantidad","q","1"));
          f.appendChild(fx("Largo","l","ej. al-z"));
          f.appendChild(fx("Ancho","a","ej. fo-ef"));
          f.appendChild(fx("Espesor","e","ej. e"));
          var matSel=dzSel(mats.concat([["+lib","＋ Del catálogo…"]]),z.m||"",function(v){
            if(v==="+lib"){
              matSel.value=z.m||"";
              matPick({title:"Material de «"+z.n+"»",boards:true,cur:(D.materiales.filter(function(m){return m.k===z.m})[0]||{}).lib,onPick:function(it){
                var r=dzRoleFor(D,it);
                if(!r){sdSay("Son muchos materiales: quita alguno en «Materiales».",true);return}
                z.m=r.k;edited();draw();later();
              }});
              return;
            }
            if(v)z.m=v;else delete z.m;edited();draw();later();
          },"Material");
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Material"}),matSel]));
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Canto en los lados del largo"}),dzSel([["0","Ninguno"],["1","1 lado"],["2","2 lados"]],String(z.cl||0),function(v){z.cl=+v;edited();draw();later()},"Cantos del largo")]));
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Canto en los lados del ancho"}),dzSel([["0","Ninguno"],["1","1 lado"],["2","2 lados"]],String(z.ca||0),function(v){z.ca=+v;edited();draw();later()},"Cantos del ancho")]));
          if((z.cl||0)+(z.ca||0)>0)f.appendChild(h("label",{class:"rf"},[h("span",{text:"Tipo de canto"}),dzSel([["","Delgado · "+dzOptNum(matCn("d").e)+" mm"],["g","Grueso · "+dzOptNum(matCn("g").e)+" mm"]],z.ct==="g"?"g":"",function(v){if(v==="g")z.ct="g";else delete z.ct;edited();later()},"Tipo de canto")]));
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Nota"}),dzFxIn(z.nt||"",function(v){var t=v.trim().slice(0,80);if(t)z.nt=t;else delete z.nt;edited();later()},"opcional","num","Nota")]));
          f.appendChild(h("label",{class:"rf"},[h("span",{text:"Cómo está puesta en el mueble"}),dzSel([["","(sin lugar todavía)"],["xyz","Acostada · largo a lo ancho"],["yxz","Acostada · largo a lo fondo"],["xzy","De frente · largo a lo ancho"],["zxy","De frente · largo a lo alto"],["yzx","De costado · largo a lo fondo"],["zyx","De costado · largo a lo alto"]],z.o||"",function(v){if(v)z.o=v;else{delete z.o;delete z.x;delete z.y;delete z.z;delete z.fr}edited();draw();later()},"Orientación de la pieza")]));
          if(z.o){
            ["x","y","z"].forEach(function(ax,ai){
              f.appendChild(h("label",{class:"rf"},[h("span",{text:["Dónde empieza: de izquierda a derecha","Dónde empieza: del frente hacia atrás","Dónde empieza: del piso hacia arriba"][ai]}),dzFxIn(z[ax]||"",function(v,done){var t=dzFx(v,100);if(t&&t!=="0")z[ax]=t;else delete z[ax];if(done)edited();later()},"0","num","Posición "+ax,true)]));
            });
            f.appendChild(h("label",{class:"rf"},[h("span",{text:"Es puerta o frente (se puede quitar al dibujar)"}),dzSel([["0","No"],["1","Sí"]],z.fr?"1":"0",function(v){if(v==="1")z.fr=1;else delete z.fr;edited();later()},"Puerta o frente")]));
          }
          card.appendChild(f);
          (function(){
            var role=D.materiales.filter(function(m){return m.k===z.m})[0],li=role&&role.lib?matGet(role.lib):null,d0=dzPvDims(W),rr=li?dzRun(D,d0.an,d0.fo,d0.al,null).rows.filter(function(r){return r.ix===i})[0]:null,wn;
            if(li&&li.e>0&&rr&&Math.abs(rr.e-li.e)>0.05){
              wn=h("div",{class:"mtwarn"});
              wn.appendChild(document.createTextNode("El tablero mide "+dzOptNum(li.e)+" mm y esta pieza sale de "+dzOptNum(rr.e)+" mm. "));
              wn.appendChild(mkBtn("Usar "+dzOptNum(li.e)+" mm en esta pieza","mini",function(){z.e=String(li.e);edited();draw();later()}));
              card.appendChild(wn);
            }
          })();
          card.appendChild(rowBtns(D.piezas,i,function(){DZ_PX=-1;draw();later()}));
        }
        lst.appendChild(card);
      });
      if(!D.piezas.length)lst.appendChild(h("p",{class:"fine",text:"Sin piezas. Agrega la primera."}));
    }
    draw();sec.appendChild(lst);
    sec.appendChild(h("div",{class:"sdrow"},[
      mkBtn("＋ Pieza","mini",function(){
        if(D.piezas.length>=DZ_MAXZ){sdSay("Son muchas piezas.",true);return}
        D.piezas.push({n:"Pieza nueva",q:"1",l:"an",a:"fo",e:D.param.some(function(p){return p.k==="e"})?"e":"18",m:(D.materiales[0]||{}).k||"",cl:0,ca:0,o:"xyz"});
        if(!D.piezas[D.piezas.length-1].m)delete D.piezas[D.piezas.length-1].m;
        DZ_PX=D.piezas.length-1;edited();draw();later();
      }),
      mkBtn("¿Cómo se escribe?","mini",dzHelpSheet)
    ]));
  });
  /* ----- herrajes ----- */
  secOpen("hw","Herrajes",D.herrajes.length,function(sec){
    var lst=h("div");
    function draw(){
      lst.textContent="";
      D.herrajes.forEach(function(x,i){
        var r=h("div",{class:"dzr"});
        r.appendChild(dzFxIn(x.n,function(v){x.n=v.trim().slice(0,40)||"Herraje";edited();later()},"Nombre","num dzn","Nombre del herraje"));
        r.appendChild(dzFxIn(x.u,function(v){x.u=v.trim().slice(0,10)||"pza";edited();later()},"unidad","num dzk2","Unidad"));
        r.appendChild(mkBtn("✕","mini sq x",function(){D.herrajes.splice(i,1);edited();draw();later()},"Quitar el herraje"));
        r.appendChild(dzFxIn(x.q,function(v,done){x.q=dzFx(v,60)||"1";if(done)edited();later()},"cantidad (fórmula)","num dzv","Cantidad",true));
        r.appendChild(dzFxIn(x.nt||"",function(v){var t=v.trim().slice(0,80);if(t)x.nt=t;else delete x.nt;edited();later()},"nota","num dzv","Nota"));
        lst.appendChild(r);
      });
      if(!D.herrajes.length)lst.appendChild(h("p",{class:"fine",text:"Bisagras, correderas, jaladeras, tornillos… con su cantidad en fórmula (ej. np*2)."}));
    }
    draw();sec.appendChild(lst);
    sec.appendChild(h("div",{class:"sdrow"},[mkBtn("＋ Herraje","mini",function(){
      if(D.herrajes.length>=DZ_MAXH){sdSay("Son muchos herrajes.",true);return}
      D.herrajes.push({n:"Herraje",q:"1",u:"pza"});edited();draw();
    }),mkBtn("＋ Del catálogo…","mini",function(){
      if(D.herrajes.length>=DZ_MAXH){sdSay("Son muchos herrajes.",true);return}
      matPick({title:"Agregar a los herrajes",nob:true,onPick:function(it){
        var x={n:matName(it).slice(0,40),q:"1",u:it.u==="lámina"?"pza":it.u};
        if(it.p>0)x.lib=it.id;
        D.herrajes.push(x);edited();draw();later();
      }});
    },"Agregar un herraje, puerta, marco o tapa de la biblioteca, con su precio")]));
  });
  /* ----- materiales ----- */
  secOpen("mt","Materiales",D.materiales.length,function(sec){
    var lst=h("div");
    function draw(){
      lst.textContent="";
      D.materiales.forEach(function(m,i){
        var r=h("div",{class:"dzr"}),hh=m.h||["",""];
        r.appendChild(dzFxIn(m.n,function(v){m.n=v.trim().slice(0,40)||m.k;edited();later()},"Nombre","num dzn","Nombre del material"));
        r.appendChild(dzFxIn(m.k,function(v){
          var k=v.trim().toLowerCase();
          if(!/^[a-z0-9_]{1,10}$/.test(k)||D.materiales.some(function(q,j){return j!==i&&q.k===k})){sdSay("Esa clave no sirve: hasta 10 letras o números, sin repetir.",true);draw();return}
          D.piezas.forEach(function(z){if(z.m===m.k)z.m=k});m.k=k;edited();later();
        },"clave","num dzk2","Clave del material"));
        r.appendChild(mkBtn("✕","mini sq x",function(){
          D.piezas.forEach(function(z){if(z.m===m.k)delete z.m});D.materiales.splice(i,1);edited();draw();later();
        },"Quitar el material"));
        var la=dzFxIn(hh[0]===""?"":String(hh[0]),function(){},"largo mm","num dzv","Largo de la lámina en milímetros"),
            wa=dzFxIn(hh[1]===""?"":String(hh[1]),function(){},"ancho mm","num dzv","Ancho de la lámina en milímetros");
        function setH(){
          var L=parseFloat(la.value.replace(",",".")),Wd=parseFloat(wa.value.replace(",","."));
          if(L>=100&&Wd>=100&&L<=6000&&Wd<=6000)m.h=[Math.round(Math.max(L,Wd)),Math.round(Math.min(L,Wd))];
          else{delete m.h;delete m.v}
          edited();later();draw();
        }
        la.addEventListener("change",setH);wa.addEventListener("change",setH);
        r.appendChild(la);r.appendChild(wa);
        var vt=h("input",{type:"checkbox","aria-label":"Tiene veta: el largo va con la veta"});vt.checked=!!m.v;vt.disabled=!m.h;
        vt.addEventListener("change",function(){if(vt.checked)m.v=1;else delete m.v;edited();later()});
        r.appendChild(h("label",{class:"cpck"},[vt,"Con veta"]));
        var lib=m.lib?matGet(m.lib):null;
        r.appendChild(mkBtn(lib?"Biblioteca ✓":"Biblioteca","mini",function(){
          matPick({title:"Material «"+m.n+"»",boards:true,cur:m.lib,clear:m.lib?"Quitar el vínculo":"",
            onPick:function(it){dzLinkRole(D,m,it);edited();draw();later()},
            onClear:function(){delete m.lib;edited();draw();later()}});
        },"Elegir el material de la biblioteca (precio, color, espesor y lámina)"));
        lst.appendChild(r);
        if(lib)lst.appendChild(h("small",{class:"fine",text:"De la biblioteca: "+matSpec(lib)}));
      });
      if(!D.materiales.length)lst.appendChild(h("p",{class:"fine",text:"Sin materiales: las piezas salen todas juntas. Agrega la lámina para saber cuántas necesitas."}));
    }
    draw();sec.appendChild(lst);
    sec.appendChild(h("p",{class:"fine",text:"Escribe el tamaño de la lámina (ej. 2440 y 1220 mm) para estimar cuántas necesitas. En madera sólida déjalo vacío."}));
    sec.appendChild(h("div",{class:"sdrow"},[mkBtn("＋ Material","mini",function(){
      if(D.materiales.length>=DZ_MAXM){sdSay("Son muchos materiales.",true);return}
      var used={};D.materiales.forEach(function(q){used[q.k]=1});var k="m1",n=1;while(used[k])k="m"+(++n);
      D.materiales.push({k:k,n:"Material "+n,h:[2440,1220]});edited();draw();
    })]));
  });
  /* ----- resultado ----- */
  var pvd=h("div",{class:"rgrid"});
  function pvField(lab,key){
    var base=dzPvDims(W)[key];
    return sdField(lab+" ("+dzUnit()+")",sdNumF(base,function(v){DZ_PV[key]=v;refreshRes()},lab));
  }
  secOpen("res","Resultado",null,function(sec){
    sec.appendChild(h("p",{class:"fine",text:"Prueba con otras medidas (solo aquí; en el plano cada mueble usa las suyas):"}));
    pvd.appendChild(pvField("Ancho","an"));pvd.appendChild(pvField("Fondo","fo"));pvd.appendChild(pvField("Alto","al"));
    sec.appendChild(pvd);
    sec.appendChild(h("div",{class:"sdrow"},[mkBtn("Usar las medidas del símbolo","mini",function(){DZ_PV.an=DZ_PV.fo=DZ_PV.al=null;ctx.refreshTab()})]));
    sec.appendChild(resBox);
  });
  refreshRes();
  var rm=h("div",{class:"sdrow end"}),armed=false,rmT=0,rb=mkBtn("Quitar el despiece de este símbolo","mini red",function(){
    if(!armed){armed=true;rb.textContent="¿Seguro? Toca otra vez";clearTimeout(rmT);rmT=setTimeout(function(){armed=false;rb.textContent="Quitar el despiece de este símbolo"},3400);return}
    delete W.despiece;edited();ctx.refreshTab();
  });
  rm.appendChild(rb);box.appendChild(rm);
  palMount(root,W,D,ctx);                  // la paleta de piezas, abajo (paleta.js)
}
/* las medidas con las que se prueba el despiece en el editor (mm) */
function dzPvDims(W){
  return{an:DZ_PV.an!=null?DZ_PV.an:Math.round(W.ancho*10000)/10,fo:DZ_PV.fo!=null?DZ_PV.fo:Math.round(W.fondo*10000)/10,al:DZ_PV.al!=null?DZ_PV.al:Math.round((W.alto||0)*10000)/10};
}
