/* ================= CANDADO POR PIEZA, «GRUPO O CAPA» Y LA TARJETA AL TOCAR =================
   Cualquier pieza (símbolo, texto, medida o flecha, pared, puerta o ventana, mueble, tubo, terreno) se puede bloquear: se guarda en el
   plano (o.lk=1). Lo bloqueado se ve igual, pero no se elige al tocar ni con el recuadro y no se mueve: ni al arrastrar lo de al lado,
   ni al enderezar, ni al acomodar muebles. Al tocarlo sale una tarjeta para soltarlo.
   La misma tarjeta sirve para el ambiente: tocar su piso vacío muestra sus opciones (techo, vista, cambiarlo). */
var TOQ=null;   // lo que se tocó sin elegirlo: {t:"lk",kind,id} una pieza bloqueada · {t:"room",id} un ambiente
var LK_KINDS=["wall","win","sym","txt","dim","obj","pipe","ter"];

function lkAll(){
  var r=[];
  LK_KINDS.forEach(function(k){(S[OBJCOLL[k]]||[]).forEach(function(o){if(o.lk)r.push({kind:k,id:o.id,o:o})})});
  return r;
}
/* ---------- las paredes bloqueadas no se dejan arrastrar por las de al lado ---------- */
/* ¿mover esos nudos [id,x,y] cambiaría una pared bloqueada? Un nudo que solo parte en dos una pared bloqueada recta sí puede correr
   a lo largo de ella (sin pasarse de sus puntas): la pared bloqueada queda donde estaba */
function lkFrena(list){
  if(!S.walls.some(function(w){return w.lk}))return false;
  return list.some(function(c){
    var n=S.nodes[c[0]];if(!n)return false;
    var dx=c[1]-n.x,dy=c[2]-n.y;
    if(Math.abs(dx)<.2&&Math.abs(dy)<.2)return false;
    var L=S.walls.filter(function(w){return w.lk&&(w.a===c[0]||w.b===c[0])});
    if(!L.length)return false;
    if(L.length!==2)return true;
    var v=L.map(function(w){var m=S.nodes[w.a===c[0]?w.b:w.a],x=m.x-n.x,y=m.y-n.y,h=Math.hypot(x,y)||1;return[x/h,y/h,h]});
    if(v[0][0]*v[1][0]+v[0][1]*v[1][1]>-.999)return true;
    var t=dx*v[0][0]+dy*v[0][1];
    return Math.abs(dx*v[0][1]-dy*v[0][0])>.5||t>v[0][2]-6||-t>v[1][2]-6;
  });
}
function lkAvisoPared(){toast("Está unida a una pared bloqueada: suelta su candado para moverla")}
/* al correr todo el dibujo: ningún nudo de un conjunto de paredes que tenga una bloqueada (así nada queda torcido) */
function lkNudosFijos(){
  var fijo={},hubo=true;
  S.walls.forEach(function(w){if(w.lk)fijo[w.a]=fijo[w.b]=1});
  while(hubo){hubo=false;S.walls.forEach(function(w){if(!fijo[w.a]!==!fijo[w.b]){fijo[w.a]=fijo[w.b]=1;hubo=true}})}
  return fijo;
}
/* para las vistas del ambiente y de pared: ¿está bloqueada? lo dice y ofrece soltarla */
function lkDice(o){
  if(!o||!o.lk)return false;
  var id=o.id;
  toast("Está bloqueada: no se mueve","Soltar",function(){var q=lkAll().filter(function(x){return x.id===id})[0];if(q){delete q.o.lk;commit();render();renderInsp()}});
  return true;
}
/* ¿este ambiente tiene algo bloqueado? (cambiar sus medidas lo vuelve a armar) */
function lkEnAmbiente(id){
  var inf=ambList().filter(function(q){return q.r.id===id})[0],rc=inf&&ambRect(inf);
  if(!rc)return false;
  var m=2*cotaHalf()+4;
  function dentro(x,y){return x>rc.x0-m&&x<rc.x1+m&&y>rc.y0-m&&y<rc.y1+m}
  return S.walls.some(function(w){var g=w.lk&&wallGeom(w);return!!g&&dentro((g.A.x+g.B.x)/2,(g.A.y+g.B.y)/2)})||
    lkAll().some(function(q){var o=q.o;return(q.kind==="obj"||q.kind==="sym"||q.kind==="txt")&&o.x>rc.x0&&o.x<rc.x1&&o.y>rc.y0&&o.y<rc.y1});
}

/* ---------- bloquear y soltar ---------- */
function lkBloquear(){
  var it=ms?msObjs():(sel&&selObj()?[{kind:sel.kind,id:sel.id,o:selObj()}]:[]);
  if(!it.length)return;
  it.forEach(function(x){x.o.lk=1});
  var uno=it.length===1?it[0]:null;
  sel=null;ms=null;
  if(TOOL==="multi")setTool("select");
  commit();
  TOQ=uno?{t:"lk",kind:uno.kind,id:uno.id}:null;
  renderInsp();renderOverlay();
  toast(uno?"Bloqueada: no se mueve ni se elige sin querer. Tócala para soltarla":it.length+" piezas bloqueadas","Deshacer",function(){TOQ=null;undo();renderInsp();renderOverlay()});
}
function lkSoltar(kind,id){
  var o=objOf(kind,id);if(!o)return;
  delete o.lk;TOQ=null;commit();
  selectObj({kind:kind,id:id},true);
  toast("Candado quitado","Deshacer",undo);
}
function lkSoltarTodo(){
  var L=lkAll();if(!L.length)return;
  L.forEach(function(x){delete x.o.lk});
  TOQ=null;commit();renderInsp();renderOverlay();
  toast(L.length===1?"Se soltó 1 pieza":"Se soltaron "+L.length+" piezas","Deshacer",undo);
}
function lkNombre(kind,o){
  if(kind==="sym")return(computeRefs()[o.id]||"")+" · "+(SYMNAME[o.t]||"Símbolo");
  if(kind==="win")return winKindName(o);
  if(kind==="wall"){var g=wallGeom(o);return"Pared"+(g?" de "+lenText(g.L):"")}
  if(kind==="txt")return"Texto «"+String(o.s).slice(0,18)+"»";
  if(kind==="dim")return o.ar?"Flecha":"Medida";
  if(kind==="obj")return obName(o);
  if(kind==="pipe")return"Tubería · "+pipeKind(o.k).n;
  return o.n||"Terreno";
}
/* la fila de la tarjeta de una pieza elegida */
function lkBoton(txt,ico,fn,tip){
  var b=mkBtn(txt,"mini",fn,tip);
  b.insertAdjacentHTML("afterbegin",dkSvg(ico));
  if(txt)b.setAttribute("aria-label",txt);
  b.title=tip;return b;      // en la tarjeta con pestañas se quedan como iconos del encabezado (tarjeta.js)
}
function lkIcono(nombre,ico,fn,tip){
  var b=lkBoton("",ico,fn,tip);
  b.classList.add("lkic");b.setAttribute("aria-label",nombre);return b;
}
var ICO_CAPAS='<path d="M12 4l9 4.5-9 4.5-9-4.5z"/><path d="M3 13l9 4.5 9-4.5"/>';
function lkFila(box,kind){
  box.appendChild(h("div",{class:"acts l lkfila"},[
    lkBoton("Bloquear",LYI.cerrado,lkBloquear,"Bloquear: no se mueve ni se elige sin querer"),
    kind==="pipe"||kind==="ter"?null:lkBoton(kind==="obj"||MKINDS.indexOf(kind)>=0?"Grupo o capa":"Capa",ICO_CAPAS,gcDlg,"Pasarla a un grupo o a una capa")
  ]));
}

/* ---------- la ventana «Grupo o capa» ---------- */
function gcDlg(){
  var d=$("dlg");d.textContent="";
  var items=lyrSelItems(),uno=!ms&&items.length===1?items[0]:null;
  if(!items.length){d.hidden=true;return}
  function cerrar(){d.hidden=true}
  var kids=[h("h3",{text:uno?lkNombre(uno.kind,uno.o):items.length+" piezas"})];
  /* grupo: las piezas de un grupo se eligen y se mueven juntas */
  if(uno){
    var o=uno.o,en=o.g&&groupSet({kind:uno.kind,id:uno.id});
    kids.push(h("div",{class:"sec",text:"Grupo (se eligen y se mueven juntas)"}));
    if(en){
      kids.push(h("p",{class:"fine",text:"Está en "+(gName(o.g)?"«"+gName(o.g)+"»":"un grupo")+" de "+en.length+" piezas."}));
      kids.push(h("div",{class:"acts l"},[mkBtn("Sacar del grupo","mini",function(){cerrar();sacarDelGrupo();renderInsp()})]));
    }
    var otros=gAll().filter(function(g){return g.g!==o.g});
    var bs=otros.slice(0,12).map(function(g){
      return mkBtn((g.name||g.resumen),"mini",function(){
        cerrar();o.g=g.g;commit();
        var it=groupSet({kind:uno.kind,id:uno.id});if(it)selectMulti(it,true);
        toast("Sumada al grupo"+(g.name?" «"+g.name+"»":""),"Deshacer",undo);
      },"Sumarla a este grupo");
    });
    bs.push(mkBtn(otros.length?"＋ Con otras piezas…":"＋ Agrupar con otras piezas…","mini",function(){
      cerrar();var k=uno.kind,id=uno.id;setTool("multi");selectMulti([{kind:k,id:id}],true);
      toast("Toca las otras piezas y después «Agrupar»");
    },"Elegir con cuáles va"));
    kids.push(h("div",{class:"acts l"},bs));
  }
  /* capa: se oculta o se bloquea de una vez con todo lo que lleva */
  kids.push(h("div",{class:"sec",text:"Capa (se oculta o se bloquea toda junta)"}));
  var ahora=lyrOf(items[0].o),todas=items.every(function(x){return lyrOf(x.o)===ahora});
  function pon(id){cerrar();lyrAssign(id);renderInsp()}
  kids.push(h("div",{class:"acts l gccapas"},[""].concat(lyrList().map(function(L){return L.id})).map(function(id){
    return mkBtn(lyrName(id),"mini"+(todas&&ahora===id?" on":""),function(){pon(id)},id?"Pasar a la capa «"+lyrName(id)+"»":"Fuera de tus capas");
  })));
  var nom=h("input",{type:"text",maxlength:"30",class:"wide","aria-label":"Nombre de la capa nueva",placeholder:"Ej.: Cocina"});
  function crea(){
    var antes=lyrList().length,t=nom.value.trim();
    cerrar();lyrAdd();
    if(lyrList().length===antes)return;
    var L=S.lyr[S.lyr.length-1];
    if(t&&!lyrList().some(function(x){return x!==L&&x.n.toLowerCase()===t.toLowerCase()})){L.n=t.slice(0,30);commit();layersUI()}
    lyrAssign(L.id);renderInsp();
  }
  nom.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();crea()}});
  kids.push(h("label",{class:"f"},["Crear capa",nom]));
  kids.push(h("div",{class:"acts"},[mkBtn("Crear y pasar aquí","mini",crea),mkBtn("Cerrar","on",cerrar)]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
}

/* ---------- la tarjeta de lo que se tocó sin elegirlo ---------- */
function toqCard(box){
  if(!TOQ||TOOL!=="select"){TOQ=null;return false}
  if(TOQ.t==="lk"){
    var o=objOf(TOQ.kind,TOQ.id),kind=TOQ.kind,id=TOQ.id;
    if(!o||!o.lk){TOQ=null;return false}
    var ti=h("div",{class:"ti lkti"},[h("span",{text:lkNombre(kind,o)}),h("i",{text:"bloqueada"})]);
    ti.insertAdjacentHTML("afterbegin",dkSvg(LYI.cerrado));
    box.appendChild(ti);
    box.appendChild(lkBoton("Desbloquear",LYI.abierto,function(){lkSoltar(kind,id)},"Quitar el candado y elegirla"));
    var n=lkAll().length;
    if(n>1)box.appendChild(mkBtn("Soltar todas ("+n+")","mini",lkSoltarTodo,"Quitar el candado a todo lo bloqueado de esta hoja"));
    box.appendChild(mkBtn("Cerrar","mini",function(){TOQ=null;renderInsp();renderOverlay()}));
    box.hidden=false;return true;
  }
  var inf=rmInfos().filter(function(q){return q.r.id===TOQ.id&&q.ok&&!q.dup})[0];
  if(!inf){TOQ=null;return false}
  var r=inf.r,rid=r.id,tk=rmRoofOn(r)?r.tk:0;
  box.appendChild(h("div",{class:"ti"},[h("span",{text:r.n||"Cuarto"}),
    h("i",{text:rmA(inf.area)+" "+rmAU()+(r.ex?" · exterior":(tk?" · techo aparte, "+["","a un agua","a dos aguas","a cuatro aguas"][tk]:" · techo corrido con la casa"))})]));
  function cerrar(){TOQ=null;renderInsp();renderOverlay()}
  if(!r.ex)box.appendChild(h("div",{class:"acts l roomfila rtecho"},[
    mkSeg("Techo",[["casa","Corrido"],["uno","Aparte"]],tk?"uno":"casa",function(v){if(techoAparte(rid,v==="uno")){renderInsp();renderOverlay()}}),
    mkBtn("Cumbrera ›","mini",function(){cerrar();TQ.solo=!!tk;ambOpen(rid,"techo")},"La forma del techo, hacia dónde cae, dónde va la cumbrera y cuántas láminas")
  ]));
  box.appendChild(h("div",{class:"acts l roomfila"},[
    mkBtn("Opciones","mini",function(){cerrar();roomDlg(rid)},"Nombre, alto, pintura y luces"),
    mkBtn("Ver ambiente","mini",function(){cerrar();ambOpen(rid)},"En planta, 3D y pared por pared"),
    mkBtn("Editar o mover","mini",function(){cerrar();armOpen({edit:rid})},"Cambiar medidas, puertas y ventanas, o ponerlo junto a otro"),
    mkBtn("✕","mini",cerrar,"Cerrar")
  ]));
  box.hidden=false;return true;
}
/* en el plano: marca lo tocado */
function toqMark(){
  if(!TOQ||TOOL!=="select")return;
  if(TOQ.t==="lk"){var o=objOf(TOQ.kind,TOQ.id);if(o&&o.lk)selMark(TOQ.kind,o,true);return}
  var inf=rmInfos().filter(function(q){return q.r.id===TOQ.id&&q.ok&&!q.dup})[0];
  if(inf)el(gOv,"polygon",{points:inf.poly.map(function(p){return f1(p[0])+","+f1(p[1])}).join(" "),fill:SELC,"fill-opacity":.07,stroke:SELC,"stroke-width":2/view.k,"stroke-dasharray":(7/view.k)+" "+(5/view.k),"stroke-linejoin":"round"});
}
