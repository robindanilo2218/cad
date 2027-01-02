/* ================= MUEBLES SIN DESPIECE: buscar y poner (cama, sofá, closet, refri, estufa, inodoro, gradas…) =================
   En el ordenador, Mayús + U (o Mayús + E) abre este buscador, igual que U o E abre el de los muebles con despiece: el cursor ya está en el campo,
   escribes (cama, sofá, nevera, sanitario…), ↑ ↓ te mueven por lo que salió y Enter deja la pieza lista para tocar el plano (después se le escribe
   el ancho y el largo, como siempre). Esc borra lo escrito (otro Esc cierra). Busca en el nombre, en el grupo (Cocina, Baño…) y en otras formas de
   decirlo (nevera, regadera, armario…), sin acentos ni mayúsculas. Son las piezas de «Gradas y muebles» de «Más» (OB_T y OB_G, muebles.js).
   Se ve y se mueve como el de los muebles con despiece (mpPick, mueblepick.js) y usa su mismo buscador (mpToks, mpHas). */
var OPK={q:"",sel:"",col:"all"};
/* otras formas de decir cada una: se buscan después del nombre y del grupo */
var OP_SIN={
  gra:"escalera escalones peldanos",
  ref:"refrigeradora refrigerador nevera heladera",
  est:"cocina horno hornilla",
  fre:"lavaplatos lavatrastos lavadero trastos",
  gab:"alacena gabinete mueble de cocina",
  inod:"sanitario taza retrete excusado servicio wc",
  lava:"lavabo lavatorio lavamanos",
  duch:"regadera",
  tina:"banera banadera",
  lav:"lavar ropa",
  sec:"secar ropa",
  pila:"lavadero",
  cama:"matrimonial doble queen king dormitorio cuarto",
  camas:"individual sencilla una plaza litera dormitorio cuarto",
  arm:"armario ropero guardarropa",
  mesa:"comedor mesita",
  sofa:"sillon sala 3 tres puestos plazas cuerpos",
  "h-calentador":"boiler termo agua caliente","h-suavizador":"ablandador suavizante sal resina dureza","h-achique":"sumidero sentina sump pump inundacion sotano",
  "x-parrilla":"asador churrasquera",
  escr:"oficina",
  banca:"banco asiento",
  mue:"otro generico caja"
};
function opItems(){
  var out=[];
  OB_G.forEach(function(g){g[1].forEach(function(t){
    if(g[0]==="Mis símbolos"){var u=UD[t];if(!u||u.despiece)return}      // los míos con despiece salen en el otro buscador (U o E)
    out.push({k:t,t:t,g:g[0],d:obT(t)});
  })});
  return out;
}
/* lo que coincide, primero por el nombre y luego por el grupo o por otra forma de decirlo (en cada grupo, en el orden de siempre) */
function opFind(list,q){
  var toks=mpToks(q),out=[],frase=mpNorm(q);
  if(!toks.length)return list;
  list.forEach(function(x,i){
    var h0=mpNorm(x.d.n),sin=mpNorm((OP_SIN[x.t]||"")+" "+((MBC&&MBC[x.t]&&MBC[x.t].sin)||"")),r=-1;
    if(mpHas(h0,toks))r=0;
    else if(mpHas(h0+" "+mpNorm(x.g)+" "+sin,toks))r=toks.length>1&&(" "+sin+" ").indexOf(" "+frase+" ")>=0?.5:1;       // «cocina en l»: primero la que se llama así
    if(r>=0)out.push({x:x,r:r,i:i});
  });
  out.sort(function(a,b){return a.r-b.r||a.i-b.i});
  return out.map(function(o){return o.x});
}
function opPick(root){
  var body=h("div",{class:"sdb"}),kb=mpKb(),cards={},shown=[],
      inp=h("input",{type:"text",class:"mpi",placeholder:"Buscar: cama, sofá, closet, refri, inodoro…","aria-label":"Buscar un mueble sin despiece",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"search"}),
      clr=h("button",{type:"button",class:"sdx","aria-label":"Borrar la búsqueda",text:"✕"}),
      fin=h("p",{class:"fine",role:"status"}),
      bar=h("div",{class:"mpq"},[h("div",{class:"mpf"},[inp,clr]),fin]);
  inp.value=OPK.q;clr.hidden=!OPK.q;
  root.appendChild(sdHead("Muebles sin despiece",{back:sdExit,backTxt:"✕",backLabel:"Cerrar"}));
  root.appendChild(bar);
  root.appendChild(body);
  /* el elegido (con teclado, al buscar, siempre hay uno); si no hay ninguno, el primero de lo que salió */
  function cur(){var r=null;shown.forEach(function(x){if(x.k===OPK.sel)r=x});return r||(OPK.q&&shown.length?shown[0]:null)}
  function put(x){sdExit();objArm(x.t)}
  function setQ(v){
    if(v!==OPK.q)OPK.sel="";                                          // al cambiar lo escrito, vuelve a valer el primero que salga (Enter lo pone)
    OPK.q=v;if(inp.value!==v)inp.value=v;clr.hidden=!v;draw();body.scrollTop=0;
  }
  function step(d){
    var i=-1;shown.forEach(function(x,j){if(x.k===OPK.sel)i=j});
    i=i<0?(d>0?0:shown.length-1):(i+d+shown.length)%shown.length;
    OPK.sel=shown[i].k;draw(1);
  }
  function draw(mv){
    body.textContent="";cards={};
    var all=opItems(),q=OPK.q,list=all.filter(function(x){return OPK.col==="all"||x.g===OPK.col}),sel=null,t="",chips,gs=[];
    if(q)list=opFind(list,q);
    all.forEach(function(x){if(x.k===OPK.sel)sel=x});
    if(!sel)OPK.sel="";
    if(q){
      if(sel&&list.indexOf(sel)<0)sel=null;
      if(!sel&&list.length&&kb){sel=list[0];OPK.sel=sel.k}             // con teclado, la primera queda elegida: Enter la pone
    }
    shown=list;
    if(q)t=list.length?list.length+(list.length===1?" pieza":" piezas"):"Ninguna pieza";
    if(kb)t+=(t?" · ":"")+(list.length?"↑ ↓ para moverte · Enter la pone en el plano · Esc cierra":(q?"Esc borra lo escrito":"Esc cierra"));
    fin.textContent=t;
    if(!q)body.appendChild(h("p",{class:"sdi",text:"Toca una pieza y luego toca el plano para ponerla; escribes su ancho y largo (por ejemplo 1.5x2) y Enter. No salen en la lista de materiales; sí en «Medidas para dibujar» y en el DXF. Para los muebles con su lista de cortes, mira «Con despiece»."}));
    chips=h("div",{class:"sdchips"});
    all.forEach(function(x){if(gs.indexOf(x.g)<0)gs.push(x.g)});
    [["all","Todas"]].concat(gs.map(function(g){return[g,g]})).forEach(function(c){
      var b=h("button",{type:"button",class:"sdchip"+(OPK.col===c[0]?" on":""),text:c[1]});
      b.addEventListener("click",function(){OPK.col=c[0];draw()});chips.appendChild(b);
    });
    body.appendChild(chips);
    if(!list.length){
      body.appendChild(h("p",{class:"sdi",text:q?"No hay piezas con «"+q+"»"+(OPK.col!=="all"?" en este grupo. Toca «Todas» para buscar en todas.":". Prueba con otra palabra (cama, sofá, closet, refri…) o borra la búsqueda."):"No hay piezas."}));
    }else{
      var grid=h("div",{class:"sdgrid"});
      list.forEach(function(x){
        var b=h("button",{type:"button",class:"sdcard"+(OPK.sel===x.k?" on":""),"aria-label":x.d.n}),sv=objThumb(x.t);
        sv.setAttribute("class","sdth");
        b.appendChild(sv);
        b.appendChild(h("span",{class:"n",text:x.d.n}));
        b.appendChild(h("small",{text:lenTextM(x.d.w)+" × "+lenTextM(x.d.h)}));
        b.addEventListener("click",function(){put(x)});                // como en «Más»: un toque y queda lista para tocar el plano
        cards[x.k]=b;grid.appendChild(b);
      });
      body.appendChild(grid);
    }
    if(mv&&sel&&cards[sel.k]&&cards[sel.k].scrollIntoView){try{cards[sel.k].scrollIntoView({block:"nearest"})}catch(_){}}
  }
  /* las teclas valen en toda la pantalla (no solo con el cursor en el buscador): al escribir una letra donde sea, pasa al buscador */
  function onKey(e){
    if(!sdOpen||SDG.stack[SDG.stack.length-1]!==opPick||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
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
      if(x)put(x);else sdSay(OPK.q?"No hay ninguna pieza con eso":"Escribe para buscar o elige una con ↑ ↓",!!OPK.q);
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
function opOpen(){OPK.q="";OPK.sel="";OPK.col="all";SDG.stack=[];sdGo(opPick)}
