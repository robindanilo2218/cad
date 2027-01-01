/* ================= CAPAS PROPIAS: una capa con nombre que junta piezas y grupos, y una capa activa =================
   Una capa tuya («Existente», «Nuevo», «Cocina»…) se oculta o se bloquea de una vez con todo lo que lleva dentro. Una capa puede tener
   varios grupos y piezas sueltas. Lo que no está en ninguna capa tuya está en «Sin capa».
   En el plano se guarda: S.lyr = [{id, n}] (las capas), S.lyg = {id del grupo: id de la capa} y, en cada pieza suelta, o.ly = id de la capa.
   Un grupo va entero en una capa: si tiene capa, esa es la de todas sus piezas.
   Lo oculto y lo bloqueado de cada capa se guarda en este aparato (como lo de los grupos) y no cambia el PDF ni la lista.
   La capa activa es donde se pone lo nuevo que se dibuja; no puede estar oculta ni bloqueada. Vale para lo que se puede agrupar:
   símbolos, textos, medidas, paredes y ventanas. */
var LYRMAX=24,LYR_SEQ=0,LYR_KEYS=["syms","txts","dims","walls","wins","objs"],LYRC={v:-1,a:null,any:false},LYRV=0;

function lyrList(){return S.lyr||[]}
function lyrIdx(id){var L=lyrList();for(var i=0;i<L.length;i++)if(L[i].id===id)return i;return-1}
function lyrById(id){var i=lyrIdx(id);return i<0?null:S.lyr[i]}
function lyrName(id){var L=id?lyrById(id):null;return L?L.n:"Sin capa"}
/* la capa de una pieza: la de su grupo si el grupo tiene una; si no, la suya; si no, ninguna ("") */
function lyrOf(o){
  if(!o)return"";
  var g=o.g&&S.lyg?S.lyg[o.g]:"";
  return g||o.ly||"";
}
/* lo oculto o bloqueado de una capa ({h, l}) si vale: el nombre guardado tiene que ser el de la capa del plano abierto */
function lyrFlagOf(id){
  if(!id){var z=LAY.lyr0;return z&&(z.h||z.l)?z:null}
  var r=LAY.lyr[id],L=lyrById(id);
  return r&&L&&r.n===L.n&&(r.h||r.l)?r:null;
}
/* ¿alguna capa de este plano está oculta o bloqueada? (así lo de siempre no gasta nada cuando no hay capas propias) */
function lyrAny(){
  if(LYRC.v===LYRV&&LYRC.a===S.lyr)return LYRC.any;
  var any=false;
  if(S.lyr&&S.lyr.length){
    if(lyrFlagOf(""))any=true;
    else S.lyr.forEach(function(L){if(lyrFlagOf(L.id))any=true});
  }
  LYRC.v=LYRV;LYRC.a=S.lyr;LYRC.any=any;
  return any;
}
/* lo oculto o bloqueado de una pieza por su grupo y por su capa, junto */
function objFlag(o){
  var a=o&&o.g?grpFlag(o.g):null,b=lyrAny()?lyrFlagOf(lyrOf(o)):null;
  if(!b)return a;
  if(!a)return b;
  return{n:a.n,h:(a.h||b.h)?1:0,l:(a.l||b.l)?1:0};
}
/* la capa activa (id), o "" si ninguna */
function lyrActive(){
  var a=LAY.act;
  if(!a||!a.i)return"";
  var L=lyrById(a.i);
  return L&&L.n===a.n?a.i:"";
}
function lyrFlagCount(){
  var n=0;
  if(!S.lyr||!S.lyr.length)return 0;
  if(lyrFlagOf(""))n++;
  S.lyr.forEach(function(L){if(lyrFlagOf(L.id))n++});
  return n;
}
/* ---------- lo nuevo que se dibuja va en la capa activa ---------- */
function lyrSeqReset(){LYR_SEQ=(S&&S.seq>0)?S.seq:0}
/* una copia queda en la misma capa que el original (aunque el original esté en un grupo con capa) y no toma la capa activa:
   se llama justo antes del commit() de la copia, después de ponerle id */
function lyrCopy(src,dst){
  var y=lyrOf(src);
  if(y)dst.ly=y;else delete dst.ly;
  return dst;
}
function lyrTagNew(){
  var a=lyrActive();
  if(a&&S.seq>LYR_SEQ){
    var lo=LYR_SEQ;
    LYR_KEYS.forEach(function(k){
      (S[k]||[]).forEach(function(o){
        if(o.ly||(o.g&&S.lyg&&S.lyg[o.g]))return;
        var m=/(\d+)$/.exec(o.id||"");
        if(m&&Number(m[1])>=lo)o.ly=a;
      });
    });
  }
  LYR_SEQ=S.seq;
}
/* ---------- limpieza al abrir y en cada cambio: capas válidas, piezas con capa que existe, grupos con capa ---------- */
function cleanLyrIn(st){
  var ok={},L=[];
  if(Array.isArray(st.lyr))st.lyr.forEach(function(x){
    if(!x||typeof x!=="object"||typeof x.id!=="string"||!x.id||x.id.length>=40||ok[x.id]||L.length>=LYRMAX)return;
    var n=typeof x.n==="string"?x.n.trim().slice(0,30):"";
    if(!n)return;
    ok[x.id]=1;L.push({id:x.id,n:n});
  });
  if(L.length)st.lyr=L;else delete st.lyr;
  var gs={};
  [st].concat(Array.isArray(st.hojas)?st.hojas:[]).forEach(function(c){
    if(!c||typeof c!=="object")return;
    LYR_KEYS.forEach(function(k){
      (Array.isArray(c[k])?c[k]:[]).forEach(function(o){
        if(!o||typeof o!=="object")return;
        if(o.ly!==undefined&&(typeof o.ly!=="string"||!ok[o.ly]))delete o.ly;
        if(o.g)gs[o.g]=1;
      });
    });
  });
  var src=(st.lyg&&typeof st.lyg==="object"&&!Array.isArray(st.lyg))?st.lyg:null,out={};
  if(src&&L.length)Object.keys(src).forEach(function(g){if(gs[g]&&typeof src[g]==="string"&&ok[src[g]])out[g]=src[g]});
  if(Object.keys(out).length)st.lyg=out;else delete st.lyg;
}

/* ---------- lo que se hace con las capas ---------- */
function lyrSave(){LYRV++;saveLayers()}
function lyrNextFree(except){
  var ids=[""].concat(lyrList().map(function(x){return x.id}));
  for(var i=0;i<ids.length;i++)if(ids[i]!==except&&!lyrFlagOf(ids[i]))return ids[i];
  return null;
}
function lyrActivate(id,quiet){
  var L=id?lyrById(id):null;
  if(id&&!L)return;
  /* la capa activa tiene que verse y poderse tocar */
  if(id){var r=LAY.lyr[id];if(r&&(r.h||r.l))delete LAY.lyr[id]}
  else if(LAY.lyr0&&(LAY.lyr0.h||LAY.lyr0.l))LAY.lyr0={};
  LAY.act=id?{i:id,n:L.n}:null;
  LYRV++;layersChanged();
  if(!quiet)toast(id?"Capa «"+L.n+"» activa: lo nuevo que dibujes va en ella":"Sin capa activa: lo nuevo no va en ninguna capa tuya");
}
function lyrSetFlag(id,field,val){
  var L=id?lyrById(id):null;
  if(id&&!L)return;
  /* la capa activa no se oculta ni se bloquea: la activa pasa a otra que esté libre */
  if(val&&lyrActive()===id){
    var nx=lyrNextFree(id);
    if(nx===null){toast("Deja una capa libre para poder dibujar");layersUI();return}
    lyrActivate(nx,true);
  }
  if(id){
    var r=LAY.lyr[id];
    if(!r||r.n!==L.n)r=LAY.lyr[id]={n:L.n,h:0,l:0};
    r[field]=val?1:0;
    if(!r.h&&!r.l)delete LAY.lyr[id];
  }else{
    LAY.lyr0=LAY.lyr0||{};LAY.lyr0[field]=val?1:0;
    if(!LAY.lyr0.h&&!LAY.lyr0.l)LAY.lyr0={};
  }
  LYRV++;layersChanged();
}
function lyrAdd(){
  if(!S.lyr)S.lyr=[];
  if(S.lyr.length>=LYRMAX){toast("Ya son "+LYRMAX+" capas, que es el máximo");return}
  var n=S.lyr.length+1,nm;
  function usado(t){return S.lyr.some(function(x){return x.n.toLowerCase()===t.toLowerCase()})}
  do{nm="Capa "+n;n++}while(usado(nm));
  S.lyr.push({id:newId("y"),n:nm});
  LYRV++;commit();layersUI();
  toast("Capa «"+nm+"» creada. Cámbiale el nombre, actívala o mete piezas con «Aquí».");
}
function lyrRename(id,t){
  var L=lyrById(id);if(!L)return;
  t=String(t||"").trim().slice(0,30);
  if(!t||t===L.n){layersUI();return}
  if(lyrList().some(function(x){return x.id!==id&&x.n.toLowerCase()===t.toLowerCase()})){toast("Ya hay una capa con ese nombre");layersUI();return}
  var r=LAY.lyr[id];if(r&&r.n===L.n)r.n=t;
  if(LAY.act&&LAY.act.i===id&&LAY.act.n===L.n)LAY.act.n=t;
  L.n=t;
  lyrSave();commit();layersUI();
}
function lyrDelete(id){
  var i=lyrIdx(id);if(i<0)return;
  var nm=S.lyr[i].n;
  S.lyr.splice(i,1);if(!S.lyr.length)delete S.lyr;
  delete LAY.lyr[id];
  if(LAY.act&&LAY.act.i===id)LAY.act=null;
  lyrSave();commit();layersChanged();
  toast("Capa «"+nm+"» borrada: lo que tenía queda sin capa","Deshacer",undo);
}
/* lo elegido (una pieza o varias) pasa a la capa; un grupo se va entero */
function lyrSelItems(){
  var r=[];
  if(ms)msObjs().forEach(function(x){if(MKINDS.indexOf(x.kind)>=0)r.push(x)});
  else if(sel&&MKINDS.indexOf(sel.kind)>=0){var o=selObj();if(o)r.push({kind:sel.kind,id:sel.id,o:o})}
  return r;
}
function lyrAssign(id){
  var it=lyrSelItems();
  if(!it.length){toast("Elige primero las piezas que quieres poner en la capa");return}
  var gs={},grp=0;
  it.forEach(function(x){
    var o=x.o;
    if(o.g){gs[o.g]=1;return}
    if(id)o.ly=id;else delete o.ly;
  });
  Object.keys(gs).forEach(function(g){
    grp++;
    if(id){if(!S.lyg)S.lyg={};S.lyg[g]=id}
    else if(S.lyg){delete S.lyg[g];if(!Object.keys(S.lyg).length)delete S.lyg}
  });
  LYRV++;
  if(commit()){
    toast(it.length+" "+(it.length===1?"pieza":"piezas")+" en «"+lyrName(id)+"»"+(grp?(grp===1?" (el grupo va entero)":" (los grupos van enteros)"):""),"Deshacer",undo);
  }
  layersChanged();
}
/* solo se ve esta capa: las demás se ocultan (y también «Sin capa»); «Todo libre» las muestra otra vez */
function lyrIsolate(id){
  LAY.lyr={};LAY.lyr0={};
  lyrList().forEach(function(L){if(L.id!==id)LAY.lyr[L.id]={n:L.n,h:1,l:0}});
  if(id)LAY.lyr0={h:1,l:0};
  var L0=id?lyrById(id):null;
  LAY.act=id?{i:id,n:L0.n}:null;
  LYRV++;layersChanged();
  toast("Solo se ve «"+lyrName(id)+"». «Todo libre» las muestra todas.");
}
/* cuántas piezas y grupos lleva una capa (en todas las hojas) */
function lyrCounts(id){
  var n=0,gs={};
  hojaViews().forEach(function(v){
    LYR_KEYS.forEach(function(k){
      (v[k]||[]).forEach(function(o){
        if(lyrOf(o)!==id)return;
        n++;if(o.g)gs[o.g]=1;
      });
    });
  });
  return{n:n,g:Object.keys(gs).length};
}
/* un grupo que está en una capa oculta o bloqueada se suelta para poder elegirlo desde la lista de grupos */
function lyrFreeGroup(g){
  var id=S.lyg?S.lyg[g]:"";
  if(!id||!lyrFlagOf(id))return"";
  var nm=lyrName(id);
  delete LAY.lyr[id];
  lyrSave();layersUI();render();
  return nm;
}

/* ---------- el panel de Capas: «Mis capas» ---------- */
function lyrPieces(n){return n+" "+(n===1?"pieza":"piezas")}
function lyrRows(pn){
  var L=lyrList();
  pn.appendChild(h("div",{class:"lsec",text:"Mis capas"}));
  if(!L.length){
    pn.appendChild(h("p",{class:"fine",text:"Una capa tuya junta piezas y grupos (por ejemplo «Existente» y «Nuevo») para ocultarlos o bloquearlos de una vez. Lo que dibujes con una capa activa queda en ella."}));
    pn.appendChild(h("div",{class:"lp"},[mkBtn("+ Capa nueva","mini lyadd",lyrAdd,"Crear una capa nueva")]));
    return;
  }
  var act=lyrActive();
  pn.appendChild(h("p",{class:"fine lyfine",text:act?"Dibujas en «"+lyrName(act)+"»: lo nuevo que pongas va en ella. Toca el punto de otra capa para cambiar.":"Toca el punto de una capa para dibujar en ella: lo nuevo que pongas irá en esa capa."}));
  var hasSel=lyrSelItems().length>0;
  [{id:"",n:"Sin capa"}].concat(L).forEach(function(x){
    var id=x.id,r=lyrFlagOf(id),hid=!!(r&&r.h),lck=!!(r&&r.l),cn=lyrCounts(id),box=h("div",{class:"lyr"+(act===id?" act":""),"data-y":id}),top=h("div",{class:"lr"});
    var dot=mkBtn("","lyd"+(act===id?" on":""),function(){if(act!==id)lyrActivate(id)},"Dibujar en la capa "+x.n);
    dot.setAttribute("aria-pressed",act===id?"true":"false");dot.title=act===id?"Capa activa":"Dibujar en esta capa";
    top.appendChild(dot);
    if(id){
      var ni=h("input",{type:"text",class:"lyn",maxlength:"30","aria-label":"Nombre de la capa"});
      ni.value=x.n;
      ni.addEventListener("change",function(){lyrRename(id,ni.value)});
      ni.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();ni.blur()}});
      top.appendChild(ni);
    }else top.appendChild(h("span",{class:"ln",text:x.n}));
    if(hid)top.className="lr off";
    top.appendChild(lyOjo(hid,function(){lyrSetFlag(id,"h",!hid)},"Ocultar la capa "+x.n,"Oculta"));
    top.appendChild(lyCandado(lck,function(){lyrSetFlag(id,"l",!lck)},"Bloquear la capa "+x.n,"Bloqueada"));
    box.appendChild(top);
    var bot=h("div",{class:"lr lyb"},[h("span",{class:"lys",text:(cn.g?cn.g+" "+(cn.g===1?"grupo":"grupos")+" · ":"")+lyrPieces(cn.n)})]);
    var ab=mkBtn("Aquí","mini lyhere",function(){lyrAssign(id)},"Poner lo elegido en la capa "+x.n);
    ab.disabled=!hasSel;ab.title=hasSel?"Poner lo elegido en esta capa":"Elige primero una pieza o un grupo";
    bot.appendChild(ab);
    bot.appendChild(mkBtn("Solo","mini lyso",function(){lyrIsolate(id)},"Ver solo la capa "+x.n));
    if(id)bot.appendChild(mkBtn("Borrar","mini lydel",function(){lyrDelete(id)},"Borrar la capa "+x.n));
    box.appendChild(bot);
    pn.appendChild(box);
  });
  if(L.length<LYRMAX)pn.appendChild(h("div",{class:"lp"},[mkBtn("+ Capa nueva","mini lyadd",lyrAdd,"Crear una capa nueva")]));
  lyrHere();
}
/* «Aquí» solo se puede tocar si hay algo elegido (se vuelve a mirar cada vez que cambia lo elegido) */
function lyrHere(){
  var p=$("layers");if(!p||p.hidden)return;
  var has=lyrSelItems().length>0;
  [].forEach.call(p.querySelectorAll(".lyhere"),function(b){
    b.disabled=!has;b.title=has?"Poner lo elegido en esta capa":"Elige primero una pieza o un grupo";
  });
}
/* la etiqueta de arriba: qué capa está activa */
function lyrChip(){
  var c=$("layAct");if(!c)return;
  var a=lyrActive(),nm=a?lyrName(a):"";
  if(c.getAttribute("data-k")===nm&&c.hidden===!a)return;
  c.setAttribute("data-k",nm);c.textContent="";
  if(!a){c.hidden=true;return}
  c.hidden=false;
  c.appendChild(mkBtn("Capa: "+nm,"lyc",function(){toggleLayers()},"Capa activa: "+nm+". Abrir Capas"));
  c.appendChild(mkBtn("✕","lyx",function(){lyrActivate("")},"Dejar de usar la capa activa"));
}
