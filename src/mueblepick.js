/* ================= MUEBLES CON DESPIECE: buscar, ver las piezas antes de poner el mueble, clonarlo y editarlo =================
   «Con despiece» (categoría Muebles de la barra mínima, la tecla U o E del ordenador, y también en Mis símbolos) enseña los muebles de fábrica
   (plantillas) y los tuyos con su lista de cortes corta: material, cantidad, pieza y largo × ancho. Arriba hay un buscador: escribes una
   palabra (cama, closet, cajones, bisagras…) y salen solo los que la llevan; sin acentos, sin importar mayúsculas, con «cajones» o «cajón»
   y con «2» o «dos». En el ordenador se abre con el cursor listo: ↑ ↓ te mueven por lo que salió, Enter pone el elegido en el plano y Esc
   borra lo escrito (otra vez Esc cierra). Desde ahí también se clona para editarlo sin tocar el original o se edita. En un mueble ya
   puesto, «Clonar y editar» hace lo mismo: este mueble pasa a usar la copia y se abre para cambiarla. */
var MPK={sel:"",col:"all",q:"",tpl:{},made:{},cnt:{},txt:{}};   // lo elegido ("lib:id" o "tpl:id"), el filtro, lo buscado, las plantillas ya vistas (para que guarden siempre el mismo id), las ya copiadas a la biblioteca, y lo que ya se contó y se leyó de cada plantilla

/* el despiece de un símbolo con sus medidas de fábrica, en tabla corta */
function mpRes(d){return dzRun(d.despiece,Math.round(d.ancho*10000)/10,Math.round(d.fondo*10000)/10,Math.round((d.alto||0)*10000)/10,null)}
function mpCount(d){
  if(!d||!d.despiece)return 0;
  var n=0;mpRes(d).rows.forEach(function(r){if(!r.dib)n+=r.q});return n;
}
function mpMini(d){
  var box=h("div",{class:"dzm"});
  if(!d||!d.despiece){box.appendChild(h("p",{class:"fine",text:"Este símbolo no tiene despiece."}));return box}
  var res=mpRes(d),by={},ord=[],tot=0;
  res.rows.forEach(function(r){
    if(r.dib)return;
    var k=r.m+"|"+r.e;
    if(!by[k]){by[k]={t:(r.mt&&r.mt.n?r.mt.n:"Sin material")+(r.e?" · "+dzFmt(r.e)+" "+dzUnit():""),rows:[]};ord.push(k)}
    by[k].rows.push(r);tot+=r.q;
  });
  box.appendChild(h("p",{class:"dzs",text:tot+(tot===1?" pieza":" piezas")+(ord.length>1?" · "+ord.length+" materiales":"")+" · largo × ancho en "+dzUnit()}));
  res.errs.slice(0,2).forEach(function(e){box.appendChild(h("p",{class:"sdinfo bad",text:e}))});
  ord.forEach(function(k){
    var g=by[k],sec=h("div",{class:"dzm1"});
    sec.appendChild(h("b",{text:g.t}));
    g.rows.forEach(function(r){
      sec.appendChild(h("div",{class:"dzr"},[h("span",{class:"q",text:r.q+" ×"}),h("span",{class:"n",text:r.n}),h("span",{class:"s",text:dzFmt(r.l)+" × "+dzFmt(r.a)})]));
    });
    box.appendChild(sec);
  });
  if(res.hw.length){
    var hs=h("div",{class:"dzm1"});
    hs.appendChild(h("b",{text:"Herrajes"}));
    res.hw.forEach(function(x){hs.appendChild(h("div",{class:"dzr"},[h("span",{class:"q",text:x.q+" "+x.u}),h("span",{class:"n",text:x.n}),h("span",{class:"s",text:""})]))});
    box.appendChild(hs);
  }
  return box;
}

/* los muebles que se pueden elegir: los de mi biblioteca con despiece y las plantillas que todavía no copié */
function mpItems(){
  var out=[];
  SIM.items.forEach(function(d){if(d.despiece)out.push({k:"lib:"+d.id,d:d,lib:true,n:d.nombre})});
  SIM_TPL.forEach(function(t){
    var m=MPK.made[t.id];
    if(m&&simFind(m))return;                          // ya tienes tu copia: sale en tus muebles
    if(!MPK.tpl[t.id])MPK.tpl[t.id]=simTemplate(t.id);
    if(MPK.tpl[t.id])out.push({k:"tpl:"+t.id,d:MPK.tpl[t.id],lib:false,n:t.n,tpl:t.id});
  });
  return out;
}
/* guarda en mi biblioteca el mueble elegido (si era plantilla) y devuelve su símbolo */
function mpKeep(it){
  if(it.lib)return simFind(it.d.id)||it.d;
  var c=simClean(JSON.parse(JSON.stringify(it.d)));if(!c)return null;
  var d=simPut(c,true);MPK.made[it.tpl]=d.id;MPK.sel="lib:"+d.id;return d;
}
/* cuántas piezas tiene: el de una plantilla no cambia, así que se cuenta una sola vez (son 89 y el buscador redibuja con cada letra) */
function mpCnt(x){
  if(x.lib)return mpCount(x.d);
  if(MPK.cnt[x.tpl]==null)MPK.cnt[x.tpl]=mpCount(x.d);
  return MPK.cnt[x.tpl];
}

/* ---------- el buscador: sin acentos ni mayúsculas; cada palabra tiene que aparecer (también en singular, o con el número en letra) ---------- */
var MPK_NUM={"2":"dos","3":"tres","4":"cuatro","5":"cinco","6":"seis","7":"siete","8":"ocho","9":"nueve"},MPK_NUMR={dos:"2",tres:"3",cuatro:"4",cinco:"5",seis:"6",siete:"7",ocho:"8",nueve:"9"};
function mpNorm(s){return matNorm(s).replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}
/* cada palabra buscada se vuelve una lista de formas que valen: «cajones» → cajones, cajon; «puertas» → puertas, puerta; «2» → 2, dos */
function mpToks(q){
  var out=[];
  mpNorm(q).split(" ").forEach(function(w){
    if(!w)return;
    var c=[w];
    if(w.length>3&&w.slice(-2)==="es")c.push(w.slice(0,-2));
    if(w.length>3&&w.slice(-1)==="s")c.push(w.slice(0,-1));
    if(MPK_NUM[w])c.push(MPK_NUM[w]);
    if(MPK_NUMR[w])c.push(MPK_NUMR[w]);
    out.push(c);
  });
  return out;
}
function mpHas(hay,toks){
  var i,j,ok;
  for(i=0;i<toks.length;i++){
    ok=false;
    for(j=0;j<toks[i].length;j++){
      var t=toks[i][j];                                                // una letra sola entre otras palabras («en L») vale como palabra entera
      if(toks.length>1&&t.length===1&&!/[0-9]/.test(t)?(" "+hay+" ").indexOf(" "+t+" ")>=0:hay.indexOf(t)>=0){ok=true;break}
    }
    if(!ok)return false;
  }
  return true;
}
/* el grupo de un mueble (Cocina, Closet…); la copia tuya de una plantilla sigue dando el grupo de la plantilla */
function mpGrupo(x){
  if(!x.lib)return SIM_CAT[x.tpl]||"Otros";
  var c=x.d.categoria||"";
  SIM_TPL.forEach(function(t){if(t.n===x.d.nombre&&SIM_CAT[t.id])c+=" "+SIM_CAT[t.id]});
  return c;
}
/* el nombre de sus piezas y herrajes, ya normalizado (el de una plantilla se lee una sola vez) */
function mpPzs(x){
  if(!x.lib&&MPK.txt[x.tpl]!=null)return MPK.txt[x.tpl];
  var s="";
  try{var r=mpRes(x.d);r.rows.forEach(function(p){s+=" "+p.n});r.hw.forEach(function(p){s+=" "+p.n})}catch(_){}
  s=mpNorm(s);if(!x.lib)MPK.txt[x.tpl]=s;
  return s;
}
/* 0: está en el nombre; 1: en su grupo; 2: en sus piezas o herrajes (solo si cada palabra trae 3 letras o más: con «ca» saldría casi todo); -1: no sale */
function mpRank(x,toks,deep){
  var h0=mpNorm(x.d.nombre),h1;
  if(mpHas(h0,toks))return 0;
  h1=h0+" "+mpNorm(mpGrupo(x)+(x.lib?" mis muebles":" plantilla"));
  if(mpHas(h1,toks))return 1;
  return deep&&mpHas(h1+" "+mpPzs(x),toks)?2:-1;
}
/* lo que coincide, primero por el nombre, luego por el grupo y al final por las piezas (en cada grupo, en el orden de siempre) */
function mpFind(list,q){
  var toks=mpToks(q),out=[],deep=toks.every(function(c){return c[0].length>=3});
  if(!toks.length)return list;
  list.forEach(function(x,i){var r=mpRank(x,toks,deep);if(r>=0)out.push({x:x,r:r,i:i})});
  out.sort(function(a,b){return a.r-b.r||a.i-b.i});
  return out.map(function(o){return o.x});
}
/* ¿hay teclado y ratón (ordenador)? en el celular no se abre el teclado solo ni se elige el primero */
function mpKb(){return tkPc()}
function mpWide(){try{return!!(window.matchMedia&&matchMedia("(min-width:860px)").matches)}catch(_){return false}}

function mpPick(root){
  var body=h("div",{class:"sdb"}),kb=mpKb(),cards={},shown=[],
      inp=h("input",{type:"text",class:"mpi",placeholder:"Buscar: gabinete, closet, cajones…","aria-label":"Buscar un mueble con despiece",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"search"}),
      clr=h("button",{type:"button",class:"sdx","aria-label":"Borrar la búsqueda",text:"✕"}),
      fin=h("p",{class:"fine",role:"status"}),
      bar=h("div",{class:"mpq"},[h("div",{class:"mpf"},[inp,clr]),fin]);
  inp.value=MPK.q;clr.hidden=!MPK.q;
  root.appendChild(sdHead("Muebles con despiece",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(bar);
  root.appendChild(body);
  /* el elegido (con teclado, al buscar, siempre hay uno); si no hay ninguno, el primero de lo que salió */
  function cur(){var r=null;shown.forEach(function(x){if(x.k===MPK.sel)r=x});return r||(MPK.q&&shown.length?shown[0]:null)}
  function put(x){var d=mpKeep(x);if(d)sdPlace(d.id);else sdSay("No se pudo poner ese mueble",1)}
  function setQ(v){
    if(v!==MPK.q)MPK.sel="";                                           // al cambiar lo escrito, vuelve a valer el primero que salga (Enter lo pone)
    MPK.q=v;if(inp.value!==v)inp.value=v;clr.hidden=!v;draw();body.scrollTop=0;
  }
  function step(d){
    var i=-1;shown.forEach(function(x,j){if(x.k===MPK.sel)i=j});
    i=i<0?(d>0?0:shown.length-1):(i+d+shown.length)%shown.length;
    MPK.sel=shown[i].k;draw(1);
  }
  function draw(mv){
    body.textContent="";cards={};
    var all=mpItems(),q=MPK.q,list=all.filter(function(x){return MPK.col==="all"||(MPK.col==="lib"?x.lib:(MPK.col==="tpl"?!x.lib:(!x.lib&&(SIM_CAT[x.tpl]||"Otros")===MPK.col)))}),sel=null,wrap,t="";
    if(q)list=mpFind(list,q);
    all.forEach(function(x){if(x.k===MPK.sel)sel=x});
    if(!sel)MPK.sel="";
    if(q){
      if(sel&&list.indexOf(sel)<0)sel=null;                               // lo que estaba elegido no sale en esta búsqueda: sin vista previa
      if(!sel&&list.length&&kb){sel=list[0];MPK.sel=sel.k}                // con teclado, el primero queda elegido: Enter lo pone
    }
    shown=list;
    if(q)t=list.length?list.length+(list.length===1?" mueble":" muebles"):"Ningún mueble";
    if(kb)t+=(t?" · ":"")+(list.length?"↑ ↓ para moverte · Enter lo pone en el plano · Esc cierra":(q?"Esc borra lo escrito":"Esc cierra"));
    fin.textContent=t;
    if(!q)body.appendChild(h("p",{class:"sdi",text:"Toca un mueble para ver sus piezas antes de ponerlo en el plano. Las piezas se ajustan al ancho, fondo y alto que tenga."}));
    if(!q){                                 // mientras se busca, lo que sale queda arriba (y en el celular, a la vista con el teclado puesto)
      var acts=h("div",{class:"sdrow"});
      acts.appendChild(mkBtn("＋ Diseñar uno nuevo","on",function(){sdNew()},"Dibujar un mueble nuevo desde cero"));
      acts.appendChild(mkBtn("Mis símbolos","",function(){sdGo(sdLibView)},"Abrir toda tu biblioteca de símbolos"));
      acts.appendChild(mkBtn("Despiece del plano","",function(){sdGo(dzPlanView)},"Lista de cortes de los muebles que ya están en el plano"));
      body.appendChild(acts);
    }
    var chips=h("div",{class:"sdchips"});
    [["all","Todos"],["lib","Mis muebles"],["tpl","Plantillas"]].concat(simCatList().map(function(c){return[c,c]})).forEach(function(c){
      var b=h("button",{type:"button",class:"sdchip"+(MPK.col===c[0]?" on":""),text:c[1]});
      b.addEventListener("click",function(){MPK.col=c[0];draw()});chips.appendChild(b);
    });
    body.appendChild(chips);
    wrap=h("div",{class:"mpw"});            // en pantalla ancha: los muebles a la izquierda y las piezas del elegido a la derecha, fijas
    if(sel){
      var d=sel.d,pan=h("div",{class:"sdsel mps"}),ac=h("div",{class:"sdrow"});
      pan.appendChild(h("b",{text:d.nombre}));
      pan.appendChild(h("small",{text:sdSizeTxt(d)+(d.alto?" × "+dzFmt(d.alto*1000):"")+" "+dzUnit()+" · "+(sel.lib?"tuyo":"plantilla")}));
      ac.appendChild(mkBtn("Poner en el plano","on",function(){put(sel)}));
      if(sel.lib){
        ac.appendChild(mkBtn("Clonar y editar","",function(){var c=simDup(sel.d.id);if(c){MPK.sel="lib:"+c.id;sdEditId(c.id)}},"Hacer una copia de este mueble y abrirla para cambiarla sin tocar el original"));
        ac.appendChild(mkBtn("Editar","",function(){sdEditId(sel.d.id)},"Cambiar este mueble (se actualiza en el plano)"));
      }else{
        ac.appendChild(mkBtn("Editar una copia","",function(){var c=simTemplate(sel.tpl);if(c)sdGo(function(r2){return sdEditView(r2,c,true)})},"Abrir una copia de esta plantilla para cambiarla; se guarda en Mis muebles cuando le des Guardar"));
      }
      pan.appendChild(ac);                  // los botones arriba de las piezas: «Poner en el plano» se ve sin bajar
      pan.appendChild(mpMini(d));
      wrap.appendChild(pan);
    }else wrap.appendChild(h("div",{class:"sdsel mps mpph",text:"Elige un mueble para ver aquí sus piezas."}));
    if(!list.length){
      wrap.appendChild(h("p",{class:"sdi",text:q?"No hay muebles con «"+q+"»"+(MPK.col!=="all"?" en este grupo. Toca «Todos» para buscar en todos.":". Prueba con otra palabra (cama, closet, cajones…) o borra la búsqueda."):(MPK.col==="lib"?"Todavía no tienes muebles con despiece. Elige una plantilla y ponla o edita una copia, o diseña uno nuevo.":"No hay muebles aquí.")}));
    }else{
      var grid=h("div",{class:"sdgrid"});
      list.forEach(function(x){
        var b=h("button",{type:"button",class:"sdcard"+(MPK.sel===x.k?" on":""),"aria-label":x.d.nombre});
        b.appendChild(simThumbSvg(x.d));
        b.appendChild(h("span",{class:"n",text:x.d.nombre}));
        b.appendChild(h("small",{text:sdSizeTxt(x.d)}));
        b.appendChild(h("i",{class:"bd",text:mpCnt(x)+" pzas"}));
        b.addEventListener("click",function(){MPK.sel=(MPK.sel===x.k&&!(MPK.q&&kb))?"":x.k;draw();if(!mpWide())body.scrollTop=0});
        cards[x.k]=b;grid.appendChild(b);
      });
      wrap.appendChild(grid);
    }
    body.appendChild(wrap);
    if(mv&&sel&&cards[sel.k]&&cards[sel.k].scrollIntoView){try{cards[sel.k].scrollIntoView({block:"nearest"})}catch(_){}}
  }
  /* las teclas valen en toda la pantalla (no solo con el cursor en el buscador): al escribir una letra donde sea, pasa al buscador */
  function onKey(e){
    if(!sdOpen||SDG.stack[SDG.stack.length-1]!==mpPick||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||(SDG.el&&SDG.el.querySelector(".sdsh")))return;
    var t=e.target,tg=t&&t.tagName,k=e.key,mine=t===inp;
    if(!mine&&(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"||(t&&t.isContentEditable)))return;
    if(k==="Escape"){
      e.preventDefault();e.stopPropagation();
      if(mine&&inp.value)setQ("");else sdExit();           // lo escrito: el primer Esc lo borra; sin nada escrito, cierra
      return;
    }
    if(k==="ArrowDown"||k==="ArrowUp"||(!mine&&(k==="ArrowRight"||k==="ArrowLeft"))){
      if(!shown.length)return;
      e.preventDefault();step(k==="ArrowDown"||k==="ArrowRight"?1:-1);
      return;
    }
    if(k==="Enter"&&(mine||(tg!=="BUTTON"&&tg!=="A"))){
      e.preventDefault();e.stopPropagation();
      if(!kb&&mine){try{inp.blur()}catch(_){}return}              // en el celular, «Buscar» del teclado solo lo baja para ver lo que salió
      var x=cur();
      if(x)put(x);else sdSay(MPK.q?"No hay ningún mueble con eso":"Escribe para buscar o elige uno con ↑ ↓",!!MPK.q);
      return;
    }
    if(!mine&&k&&k.length===1&&/\S/.test(k)){try{inp.focus()}catch(_){}}      // la letra se escribe en el buscador
  }
  inp.addEventListener("input",function(){setQ(inp.value)});
  clr.addEventListener("click",function(){setQ("");try{inp.focus()}catch(_){}});
  document.addEventListener("keydown",onKey);
  draw();
  if(kb){try{inp.focus();inp.select()}catch(_){}}
  return function(){document.removeEventListener("keydown",onKey)};
}
/* se abre en limpio: sin lo buscado ni lo elegido la vez anterior */
function mpOpen(){MPK.q="";MPK.sel="";MPK.col="all";SDG.stack=[];sdGo(mpPick)}
function mpOpenNew(){SDG.stack=[];sdNew()}

/* un mueble ya puesto: se clona su símbolo, este mueble pasa a usar la copia y se abre para editarla */
function simCloneEdit(o){
  var d=simDup(o.t);if(!d)return false;
  o.t=d.id;simPlan(d.id);commit();
  SDG.stack=[];sdEditId(d.id);
  return true;
}
