/* ================= CIRCUITOS A MANO: pasar una pieza a otro circuito y cambiar pastilla, cable y nombre de un circuito =================
   Los circuitos salen solos del recorrido. Cuando cambias algo a mano, ese circuito queda «fijo»: sus piezas se guardan en
   S.cc (pieza → etiqueta del circuito) y lo que cambiaste en S.cq (etiqueta → pastilla, calibre, nombre y tipo de cable).
   Lo demás sigue repartiéndose solo. «Automático» suelta las piezas y el circuito vuelve a salir del cálculo. */

/* qué clase de circuito lleva la pieza: las luces y sus interruptores van juntos */
function circKind(t){var k=recKind(t);return k==="int"?"luz":(k==="luz"||k==="toma"||k==="ded")?k:""}
function circSym(id){var a=allSyms();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
function circHoja(id){var v=hojaViews();for(var i=0;i<v.length;i++)for(var j=0;j<v[i].syms.length;j++)if(v[i].syms[j].id===id)return i;return -1}
function circOf(id){var R=recResult();if(!R.ok)return null;var n=R.cOf[id];return n?R.circuits[n-1]:null}
/* las piezas de una luz o interruptor se mueven con todo su grupo (el interruptor y las luces que prende) */
function circExpand(ids){
  var R=recResult(),out=[],seen={};
  ids.forEach(function(id){(R.gOf[id]||[id]).forEach(function(x){if(!seen[x]){seen[x]=1;out.push(x)}})});
  return out;
}
function circNewTag(){
  var used={},n=0;
  Object.keys(S.cc||{}).forEach(function(k){used[S.cc[k]]=1});
  Object.keys(S.cq||{}).forEach(function(k){used[k]=1});
  do{n++}while(used[String(n)]);
  return String(n);
}
function circPin(ids,tag){var C=S.cc||(S.cc={});ids.forEach(function(id){C[id]=tag})}
/* deja el circuito «fijo» (si no lo estaba) y devuelve su etiqueta */
function circFix(c){if(c.tag)return c.tag;var t=circNewTag();circPin(c.ids,t);return t}
function circSet(c,p){
  var t=circFix(c),Q=S.cq||(S.cq={}),q=Q[t]||(Q[t]={});
  Object.keys(p).forEach(function(k){if(p[k]==null||p[k]==="")delete q[k];else q[k]=p[k]});
  if(!Object.keys(q).length)delete Q[t];
  commit();
}
function circMove(ids,target){
  var e=circExpand(ids),tag=target==="new"?circNewTag():circFix(target);
  circPin(e,tag);commit();
}
function circAuto(ids){
  var e=circExpand(ids);
  e.forEach(function(id){if(S.cc)delete S.cc[id]});
  commit();
}
function circRelease(c){
  if(!c.tag)return;
  c.ids.forEach(function(id){if(S.cc&&S.cc[id]===c.tag)delete S.cc[id]});
  if(S.cq)delete S.cq[c.tag];
  commit();
}

/* ---------- la pantalla del circuito ---------- */
function openCirc(ctx){
  var d=$("dlg"),prev=d.hidden?null:d.querySelector(".box[data-circ]"),sc=prev?prev.scrollTop:0;
  d.textContent="";
  var R=recResult(),refs=computeRefs();
  function volver(){if(ctx.back==="rec")openRec();else{d.hidden=true;if((ctx.back==="car"&&listMode==="car")||(ctx.back==="uni"&&listMode==="uni"))refreshList()}}
  if(!R.ok){
    d.appendChild(h("div",{class:"box"},[h("h3",{text:"Circuitos"}),
      h("p",{class:"msg bad",text:"Todavía no hay circuitos. Pon el símbolo «Tablero» en el plano y salen solos."}),
      h("div",{class:"acts"},[mkBtn("Cerrar","on",function(){d.hidden=true})])]));
    d.hidden=false;return;
  }
  /* las piezas que se van a pasar de circuito (solo las que cuentan y llevan circuito) */
  var T=(ctx.ids||[]).filter(function(id){var o=circSym(id);return o&&o.on!==0&&circKind(o.t)&&R.cOf[id]});
  var cur=null;
  if(ctx.first)cur=circOf(ctx.first);
  else if(T.length){
    var c0=circOf(T[0]);
    if(c0&&T.every(function(id){return circOf(id)===c0}))cur=c0;
  }
  var kinds={},hojas={};
  T.forEach(function(id){kinds[circKind(circSym(id).t)]=1;hojas[circHoja(id)]=1});
  var kind=Object.keys(kinds).length===1?Object.keys(kinds)[0]:"",hoja=Object.keys(hojas).length===1?Number(Object.keys(hojas)[0]):-1;
  var firstId=(cur&&cur.ids[0])||ctx.first||"";
  function reopen(){openCirc({ids:T,first:T.length?null:firstId,back:ctx.back})}   // con piezas elegidas, el circuito se busca por ellas

  var title="Circuito";
  if(T.length===1)title="Circuito de "+refs[T[0]];
  else if(T.length>1)title="Circuito de "+T.length+" piezas";
  else if(cur)title="Circuito "+cur.name;
  var kids=[h("h3",{text:title})];
  /* una sola pieza: ver en el plano solo su trayecto, su circuito o todos (la tarjeta de siempre no tiene lugar para esos botones) */
  if(T.length===1){
    var lrq=luzRegRow(circSym(T[0]),reopen);if(lrq)kids.push(lrq);
    var rvq=recVerRow(circSym(T[0]),function(){d.hidden=true});
    if(rvq){
      kids.push(h("div",{class:"sec",text:"Ver en el plano"}));kids.push(rvq);
      kids.push(tbModoRow(reopen));
      kids.push(h("div",{class:"tbr"},[mkBtn("Tubo de esta caja…","",function(){openTubo(T[0],ctx.back)},"De dónde viene el tubo que llega a esta caja, por dónde va y qué circuitos lleva juntos")]));
    }
  }

  /* ----- este circuito: nombre, pastilla y cable ----- */
  if(cur){
    var hv=hojaViews()[cur.h];
    kids.push(h("p",{class:"fine",text:cur.name+" · "+cur.label+" · "+cur.refs+" · "+cur.sal+(cur.sal===1?" salida · ":" salidas · ")+recM(cur.tubo)+" m de tubo"+(hojaCount()>1?" · "+hv.n:"")+(R.nPan>1?" · "+cur.panel:"")}));
    var nm=h("input",{type:"text","aria-label":"Nombre del circuito",placeholder:cur.nm?"":cur.label,maxlength:"24"});nm.value=cur.nm;
    nm.addEventListener("change",function(){
      var v=nm.value.trim().slice(0,24);
      if(v===cur.nm)return;
      circSet(cur,{nm:v});reopen();
    });
    kids.push(h("label",{class:"rf cjl"},["Nombre",nm]));
    kids.push(mkBtn("Ordenar tocando","",function(){$("dlg").hidden=true;ordStart(cur.ids[0])},"Tocar en el plano las cajas en el orden en que va el cable"));
    function fila(rot,opts,val,dflt,ovr,etq,key){
      kids.push(h("div",{class:"sec",text:rot}));
      var acts=h("div",{class:"acts l cpa"});
      var b0=mkBtn("Auto ("+etq(dflt)+")",!ovr?"on mini":"mini",function(){if(!cur.fix||!ovr)return;var p={};p[key]="";circSet(cur,p);reopen()},"Dejar "+rot.toLowerCase()+" automática");
      b0.setAttribute("data-v","auto");acts.appendChild(b0);
      opts.forEach(function(o){
        var b=mkBtn(etq(o),(ovr&&val===o)?"on mini":"mini",function(){var p={};p[key]=o;circSet(cur,p);reopen()},rot+" "+etq(o));
        b.setAttribute("data-v",o);acts.appendChild(b);
      });
      kids.push(acts);
    }
    fila("Pastilla",REC_BRKS,cur.brk==="d20"?"20":cur.brk,cur.db==="d20"?"20":cur.db,cur.ob,function(k){return REC_BRK[k]},"brk");
    fila("Cable",REC_CABS,cur.cab,cur.dc,cur.oc,function(k){return"#"+k},"cab");
    /* tipo de cable: hilo suelto (lo normal) o un cable con forro (TSJ, encauchetado…); en la Lista sale aparte, con sus metros */
    kids.push(h("div",{class:"sec",text:"Tipo de cable"}));
    var acT=h("div",{class:"acts l cpa"});
    var bT0=mkBtn("Hilo suelto (THHN)",!cur.ct?"on mini":"mini",function(){if(!cur.ct)return;circSet(cur,{ct:"",cn:"",ch:""});reopen()},"Tipo de cable: hilo suelto");
    bT0.setAttribute("data-v","auto");acT.appendChild(bT0);
    CT_LIST.forEach(function(t){
      var bT=mkBtn(t[1],(cur.ct===t[0])?"on mini":"mini",function(){
        var p={ct:t[0]};if(t[0]==="otro")p.ch="";else p.cn="";
        circSet(cur,p);reopen();
      },"Tipo de cable: "+t[1]);
      bT.setAttribute("data-v",t[0]);acT.appendChild(bT);
    });
    kids.push(acT);
    if(cur.ct==="otro"){
      var cnIn=h("input",{type:"text","aria-label":"Nombre del cable",placeholder:"Ej.: Sintenax 3x12",maxlength:"30"});cnIn.value=cur.cn;
      cnIn.addEventListener("change",function(){var v=cnIn.value.trim().slice(0,30);if(v===cur.cn)return;circSet(cur,{cn:v});reopen()});
      kids.push(h("label",{class:"rf cjl"},["Nombre del cable",cnIn]));
    }else if(cur.ct){
      kids.push(h("div",{class:"sec",text:"Hilos en el forro"}));
      var acH=h("div",{class:"acts l cpa"});
      CT_HILOS.forEach(function(n){
        var bH=mkBtn(String(n),cur.ch===n?"on mini":"mini",function(){circSet(cur,{ch:n===3?"":n});reopen()},"Hilos en el forro: "+n);
        bH.setAttribute("data-v",String(n));acH.appendChild(bH);
      });
      kids.push(acH);
    }
    var CT_NOTA={"":"Hilo suelto: los hilos THHN van sueltos por el tubo (fase, neutro y tierra) y en la Lista salen por calibre. Un cable con forro sale aparte, con sus metros.",
      tsj:"TSJ: los hilos van juntos en un forro flexible y se compra por metro. El NEC (400.12) no lo permite como cableado fijo dentro de paredes: úsalo en equipos y conexiones.",
      enc:"Encauchetado: forro de hule para uso rudo (equipos, motores, exteriores). Se compra por metro; como cable flexible tampoco va como cableado fijo dentro de paredes (NEC 400.12).",
      mul:"Multiconductor: varios hilos juntos en un forro de PVC; se compra por metro.",
      mc:"Armado MC: varios hilos con armadura metálica; se compra por metro.",
      otro:"Escribe el nombre como lo pides en la tienda: sale en la Lista con el calibre del circuito y sus metros."};
    kids.push(h("p",{class:"fine",text:CT_NOTA[cur.ct||""]}));
    kids.push(h("p",{class:"fine",text:cur.fix
      ?"Este circuito está fijo: lo que le agregues después lo pasas tú. «Automático» lo suelta y vuelve a repartirse solo."
      :"Si cambias algo, el circuito queda fijo: sus piezas ya no cambian de circuito solas."}));
    if(cur.fix)kids.push(h("div",{class:"acts l"},[mkBtn("Automático","",function(){circRelease(cur);cur=null;reopen()},"Soltar el circuito: vuelve a repartirse solo")]));
  }

  /* ----- pasar las piezas elegidas a otro circuito ----- */
  if(T.length){
    kids.push(h("div",{class:"sec",text:T.length===1?"Pasar a otro circuito":"Pasar las "+T.length+" piezas a otro circuito"}));
    if(!kind)kids.push(h("p",{class:"msg bad",text:"Son de distinto tipo. Elige solo tomas, o solo luces (con sus interruptores), o solo equipos."}));
    else if(hoja<0)kids.push(h("p",{class:"msg bad",text:"Son de hojas distintas. Un circuito no pasa de una hoja a otra."}));
    else{
      var otros=R.circuits.filter(function(c){return c.kind===kind&&c.h===hoja&&c!==cur});
      otros.forEach(function(c){
        var b=h("button",{type:"button",class:"cpo","data-n":String(c.n)},[
          h("b",{text:c.name+" · "+c.label+(c.fix?" · fijo":"")}),
          h("small",{text:c.refs+" · "+REC_BRK[c.brk]+" · #"+c.cab})]);
        b.addEventListener("click",function(){
          circMove(T,c);
          toast("Listo: ahora en el circuito "+(circOf(T[0])?circOf(T[0]).name:c.name));
          reopen();
        });
        kids.push(b);
      });
      if(!otros.length)kids.push(h("p",{class:"fine",text:"No hay otro circuito de este tipo en esta hoja."}));
      kids.push(h("div",{class:"acts l cpa"},[
        mkBtn("Circuito nuevo","on",function(){circMove(T,"new");toast("Listo: circuito nuevo");reopen()},"Pasarlas a un circuito nuevo, aparte")
      ]));
      if(kind==="luz")kids.push(h("p",{class:"fine",text:"Las luces de un mismo interruptor van juntas: se pasan con él."}));
    }
    var pinned=circExpand(T).some(function(id){return S.cc&&S.cc[id]});
    if(pinned)kids.push(h("div",{class:"acts l"},[mkBtn("Volver a automático","",function(){circAuto(T);toast("Esas piezas se reparten solas otra vez");reopen()},"Soltar las piezas: vuelven a repartirse solas")]));
  }
  kids.push(h("div",{class:"acts"},[mkBtn("Listo","on",volver)]));
  var box=h("div",{class:"box","data-circ":"1"},kids);
  d.appendChild(box);
  d.hidden=false;
  box.scrollTop=sc;
}
