/* ================= «AMBIENTES»: PONER, TOCAR, MOVER Y GIRAR LOS MUEBLES =================
   En la planta del ambiente cada pieza se toca: queda elegida (naranja) y solo ella se arrastra, pegándose a las paredes y a las vecinas.
   Debajo, sus botones (mover de 10 en 10 cm, girar, voltear, pegar a la pared, medidas, duplicar, borrar). «Agregar muebles» las busca por
   ambiente y las acomoda solas: lo que va contra la pared, contra la pared; lo que va en esquina, en una esquina; lo que va encima, encima. */
var AMBM={sel:null,cat:"",q:"",ultimo:0};

/* las piezas que están dentro de este ambiente */
function ambObjs(inf){return(S.objs||[]).filter(function(o){return rmIn(inf.poly,o.x,o.y)})}
function ambSel(inf){var L=ambObjs(inf),i;for(i=0;i<L.length;i++)if(L[i].id===AMBM.sel)return L[i];return null}
/* el contorno de una pieza en la hoja (el de verdad si es una L o redonda) */
function ambPts(o){
  var d=MBC&&MBC[o.t],M,f=o.fl?-1:1;
  if(!d||!d.pg)return obCorners(o,0);
  M=obMap(o);
  return d.pg(o.w/S.ppm,o.h/S.ppm).map(function(p){return M((p[0]-.5)*o.w*f,(p[1]-.5)*o.h)});
}
function ambBox(o){var cs=obCorners(o,0),xs=cs.map(function(p){return p[0]}),ys=cs.map(function(p){return p[1]});return{x0:Math.min.apply(null,xs),y0:Math.min.apply(null,ys),x1:Math.max.apply(null,xs),y1:Math.max.apply(null,ys)}}
function ambPlana(o){return!!(MBC&&MBC[o.t]&&MBC[o.t].flat)}
function ambCopia(o){var c={},k;for(k in o)c[k]=o[k];return c}

/* ---------- que no se salga del cuarto y que se pegue a lo cercano ---------- */
function ambDentro(inf,o){
  var bb=rmBB(inf.poly),b=ambBox(o),dx=0,dy=0;
  if(b.x1-b.x0<=bb.x1-bb.x0){if(b.x0<bb.x0)dx=bb.x0-b.x0;else if(b.x1>bb.x1)dx=bb.x1-b.x1}
  if(b.y1-b.y0<=bb.y1-bb.y0){if(b.y0<bb.y0)dy=bb.y0-b.y0;else if(b.y1>bb.y1)dy=bb.y1-b.y1}
  o.x=r1(o.x+dx);o.y=r1(o.y+dy);
}
/* a menos de 8 cm de una pared o de otra pieza, se junta */
function ambImanta(inf,o){
  var s=.08*S.ppm,b=ambBox(o),dx=null,dy=null;
  function vx(v){if(Math.abs(v)<s&&(dx===null||Math.abs(v)<Math.abs(dx)))dx=v}
  function vy(v){if(Math.abs(v)<s&&(dy===null||Math.abs(v)<Math.abs(dy)))dy=v}
  (inf.faces||[]).concat(ambCarasMuro(inf)).forEach(function(f){
    if(Math.abs(f.y1-f.y2)<1){if(Math.min(f.x1,f.x2)<b.x1&&Math.max(f.x1,f.x2)>b.x0){vy(f.y1-b.y0);vy(f.y1-b.y1)}}
    else if(Math.abs(f.x1-f.x2)<1){if(Math.min(f.y1,f.y2)<b.y1&&Math.max(f.y1,f.y2)>b.y0){vx(f.x1-b.x0);vx(f.x1-b.x1)}}
  });
  ambObjs(inf).forEach(function(p){
    if(p.id===o.id||ambPlana(p)||ambPlana(o))return;
    var q=ambBox(p);
    if(q.y0<b.y1&&q.y1>b.y0){vx(q.x1-b.x0);vx(q.x0-b.x1)}
    if(q.x0<b.x1&&q.x1>b.x0){vy(q.y1-b.y0);vy(q.y0-b.y1)}
  });
  o.x=r1(o.x+(dx||0));o.y=r1(o.y+(dy||0));
  ambDentro(inf,o);
}
/* de espaldas a la pared que le quede más cerca */
function ambAlPared(inf,o){
  var best=null,bd=1e9;
  (inf.faces||[]).concat(ambCarasMuro(inf)).forEach(function(f){
    if(Math.abs(f.y1-f.y2)>=1&&Math.abs(f.x1-f.x2)>=1)return;
    if(f.n&&(o.x-f.x1)*f.n[0]+(o.y-f.y1)*f.n[1]<0)return;                 // una pared suelta: solo la cara de su lado
    if(Math.hypot(f.x2-f.x1,f.y2-f.y1)<8)return;
    var d=distSeg(o.x,o.y,f.x1,f.y1,f.x2,f.y2).d;
    if(d<bd){bd=d;best=f}
  });
  if(!best)return false;
  var n=best.n||ambNormIn(inf,best),r=Math.abs(n[1])>Math.abs(n[0])?(n[1]>0?0:180):(n[0]>0?-90:90),b,lo,hi,mitad;
  if(r)o.rot=r;else delete o.rot;
  b=ambBox(o);
  if(r===0||r===180){
    o.y=r1(o.y+(r===0?best.y1-b.y0:best.y1-b.y1));
    lo=Math.min(best.x1,best.x2);hi=Math.max(best.x1,best.x2);mitad=(b.x1-b.x0)/2;
    if(hi-lo>=mitad*2)o.x=r1(clamp(o.x,lo+mitad,hi-mitad));
  }else{
    o.x=r1(o.x+(r===-90?best.x1-b.x0:best.x1-b.x1));
    lo=Math.min(best.y1,best.y2);hi=Math.max(best.y1,best.y2);mitad=(b.y1-b.y0)/2;
    if(hi-lo>=mitad*2)o.y=r1(clamp(o.y,lo+mitad,hi-mitad));
  }
  ambDentro(inf,o);
  return true;
}

/* ---------- la planta que se toca ---------- */
function ambMueEdit(inf,sv,paint){
  var hg=el(sv,"g",{}),ghost=el(sv,"g",{"pointer-events":"none"}),k=Math.max(1,(+sv.getAttribute("viewBox").split(" ")[2])/360),
      L=ambObjs(inf).slice().sort(function(a,b){
        return(a.id===AMBM.sel?1:0)-(b.id===AMBM.sel?1:0)||(ambPlana(b)?1:0)-(ambPlana(a)?1:0)||b.w*b.h-a.w*a.h});
  L.forEach(function(o){
    var on=o.id===AMBM.sel,pts=function(q){return ambPts(q).map(function(p){return f1(p[0])+","+f1(p[1])}).join(" ")},
        p=el(hg,"polygon",{points:pts(o),fill:on?ALZ_C.sel:"#000","fill-opacity":on?.18:0,stroke:on?ALZ_C.sel:"none","stroke-width":f1(2.2*k),"data-obj":o.id,style:"cursor:"+(on?"move":"pointer")});
    if(on)ambArrastre(inf,sv,p,ghost,o,pts,paint);
  });
  sv.addEventListener("click",function(e){
    if(Date.now()-AMBM.ultimo<350)return;                          // el toque que termina un arrastre no elige otra cosa
    var id=e.target&&e.target.getAttribute&&e.target.getAttribute("data-obj");
    if(id){if(AMBM.sel!==id){AMBM.sel=id;paint()}}
    else if(AMBM.sel){AMBM.sel=null;paint()}
  });
}
function ambArrastre(inf,sv,hit,ghost,o,pts,paint){
  var st=null;
  function at(e){var m=sv.getScreenCTM(),p;if(!m)return null;p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse())}
  hit.addEventListener("touchstart",function(e){e.preventDefault()},{passive:false});      // que el dedo mueva la pieza y no la pantalla
  hit.addEventListener("pointerdown",function(e){
    var p=at(e);if(!p||e.button>0)return;
    e.preventDefault();
    st={p:p,id:e.pointerId,cx:e.clientX,cy:e.clientY,c:null};
    try{hit.setPointerCapture(e.pointerId)}catch(_){}
  });
  hit.addEventListener("pointermove",function(e){
    if(!st||e.pointerId!==st.id||(!st.c&&Math.hypot(e.clientX-st.cx,e.clientY-st.cy)<6))return;
    var p=at(e),c=ambCopia(o);if(!p)return;
    if(o.lk){st=null;AMBM.ultimo=Date.now();lkDice(o);return}
    c.x=r1(o.x+p.x-st.p.x);c.y=r1(o.y+p.y-st.p.y);
    ambImanta(inf,c);st.c=c;
    hit.setAttribute("points",pts(c));
    ghost.textContent="";var sd=seed;srand(hashStr(o.id));drawObj(ghost,c);seed=sd;
  });
  function fin(e){
    if(!st||e.pointerId!==st.id)return;
    var c=st.c;st=null;
    if(!c)return;
    AMBM.ultimo=Date.now();
    if(e.type!=="pointercancel"){o.x=c.x;o.y=c.y;commit();render()}
    paint();
  }
  hit.addEventListener("pointerup",fin);hit.addEventListener("pointercancel",fin);
}

/* ---------- cambios a la elegida ---------- */
function ambCambio(paint){commit();render();paint()}
function ambMover(inf,dx,dy,cm,paint){var o=ambSel(inf);if(!o||lkDice(o))return;o.x=r1(o.x+dx*cm/100*S.ppm);o.y=r1(o.y+dy*cm/100*S.ppm);ambDentro(inf,o);ambCambio(paint)}
function ambGirar(inf,paint){var o=ambSel(inf),r;if(!o||lkDice(o))return;r=normRot((o.rot||0)+90);if(r)o.rot=r;else delete o.rot;ambDentro(inf,o);ambCambio(paint)}
function ambQuitar(inf,paint){var o=ambSel(inf);if(!o||lkDice(o))return;objDel(o);AMBM.sel=null;ambCambio(paint);toast("Se quitó: "+obName(o),"Deshacer",function(){undo();render();if(AMB.paint)AMB.paint()})}
function ambDuplicar(inf,paint){
  var o=ambSel(inf),c;if(!o)return;
  c=JSON.parse(JSON.stringify(o));c.id=newId("o");delete c.g;delete c.lk;hshStrip(c);
  ambAlLado(inf,o,c);
  S.objs.push(c);AMBM.sel=c.id;ambCambio(paint);
}

/* la copia va al lado de la original, a lo largo de su pared; si no cabe, un poco corrida */
function ambAlLado(inf,o,c){
  var a=(o.rot||0)*Math.PI/180,d=o.w+.02*S.ppm,bb=rmBB(inf.poly),L=[d,-d],i,b;
  for(i=0;i<L.length;i++){
    c.x=r1(o.x+Math.cos(a)*L[i]);c.y=r1(o.y+Math.sin(a)*L[i]);b=ambBox(c);
    if(b.x0>=bb.x0-1&&b.x1<=bb.x1+1&&b.y0>=bb.y0-1&&b.y1<=bb.y1+1)return;
  }
  c.x=r1(o.x+.25*S.ppm);c.y=r1(o.y+.25*S.ppm);ambDentro(inf,c);
}

/* la tarjeta de la elegida */
function ambMuePanel(c,inf,o,paint){
  var box=h("div",{class:"ambsel"}),mc=MBC&&MBC[o.t],sl=h("select",{"aria-label":"Cambiar por otra pieza",class:"tipo"});
  function medida(v,fn){var n=parseLen(v);if(n!=null&&n>=0){fn(n)}ambCambio(paint)}
  OB_G.forEach(function(gr){
    var og=h("optgroup",{label:gr[0]});
    gr[1].forEach(function(k){var op=h("option",{value:k,text:obT(k).n});if(k===o.t)op.selected=true;og.appendChild(op)});
    sl.appendChild(og);
  });
  if(UD[o.t]&&UD[o.t].despiece)sl.hidden=true;
  sl.addEventListener("change",function(){var q=ambSel(inf);if(q){objSetType(q,sl.value);ambDentro(inf,q);ambCambio(paint)}});
  box.appendChild(h("div",{class:"ambselh"},[h("b",{text:obName(o)}),sl,mkBtn("Listo","mini on",function(){AMBM.sel=null;paint()})]));
  box.appendChild(h("div",{class:"ambnud"},[
    mkBtn("◀","",function(){ambMover(inf,-1,0,10,paint)},"Mover 10 cm a la izquierda"),
    mkBtn("▲","",function(){ambMover(inf,0,-1,10,paint)},"Mover 10 cm hacia arriba"),
    mkBtn("▼","",function(){ambMover(inf,0,1,10,paint)},"Mover 10 cm hacia abajo"),
    mkBtn("▶","",function(){ambMover(inf,1,0,10,paint)},"Mover 10 cm a la derecha"),
    mkBtn("↻ Girar","",function(){ambGirar(inf,paint)},"Girar un cuarto de vuelta"),
    mc&&mc.asim?mkBtn("⇋ Voltear","",function(){var q=ambSel(inf);if(q){if(q.fl)delete q.fl;else q.fl=1;ambCambio(paint)}},"Voltear como en un espejo"):null,
    mkBtn("A la pared","",function(){var q=ambSel(inf);if(q&&!lkDice(q)&&ambAlPared(inf,q))ambCambio(paint)},"De espaldas a la pared que le quede más cerca")
  ]));
  box.appendChild(h("div",{class:"ambdim"},[
    armNum("Ancho",o.w/S.ppm,function(v){medida(v,function(n){var q=ambSel(inf);q.w=r1(clamp(n*S.ppm,5,3000));ambDentro(inf,q)})},"Ancho de la pieza"),
    armNum("Fondo",o.h/S.ppm,function(v){medida(v,function(n){var q=ambSel(inf);q.h=r1(clamp(n*S.ppm,5,3000));ambDentro(inf,q)})},"Fondo de la pieza"),
    armNum("Alto",alzObH(o),function(v){medida(v,function(n){if(n>0)alzSetObH(ambSel(inf),n)})},"Alto de la pieza"),
    armNum("Del piso",alzObAz(o),function(v){medida(v,function(n){alzSetObAz(ambSel(inf),n)})},"A qué altura del piso va")
  ]));
  box.appendChild(h("div",{class:"sdrow"},[
    lkBoton(o.lk?"Soltar candado":"Bloquear",o.lk?LYI.abierto:LYI.cerrado,function(){var q=ambSel(inf);if(!q)return;if(q.lk)delete q.lk;else q.lk=1;ambCambio(paint)},o.lk?"Dejar que se mueva otra vez":"Que no se mueva ni se elija sin querer"),
    mkBtn("Duplicar","mini",function(){ambDuplicar(inf,paint)}),
    mkBtn("Borrar","mini red",function(){ambQuitar(inf,paint)})
  ]));
  c.appendChild(box);
}
/* las piezas del ambiente, por nombre: para elegir las que están tapadas */
function ambMueLista(c,inf,paint){
  var L=ambObjs(inf),row;
  if(!L.length){c.appendChild(h("p",{class:"fine",text:"Todavía no tiene muebles. Toca «+ Agregar muebles»: se acomodan solos y los mueves con el dedo."}));return}
  row=h("div",{class:"sdchips amblist"});
  L.forEach(function(o){
    var b=h("button",{type:"button",class:"sdchip"+(o.id===AMBM.sel?" on":""),text:obName(o),"data-ir":o.id});
    b.addEventListener("click",function(){AMBM.sel=o.id===AMBM.sel?null:o.id;paint()});row.appendChild(b);
  });
  c.appendChild(h("p",{class:"fine",text:L.length+(L.length===1?" pieza. Tócala en el dibujo o aquí para moverla.":" piezas. Toca una en el dibujo o aquí para moverla.")}));
  c.appendChild(row);
}

/* ---------- agregar: por ambiente, con buscador ---------- */
/* con qué grupo abre, por el nombre del cuarto */
function ambCatDe(inf){
  var n=mpNorm(inf.r.n||"");
  if(/^cuarto \d+$/.test(n))return AMBM.cat||"Sala";
  if(/grada|escalera/.test(n))return"Gradas";
  if(/cocina/.test(n))return"Cocina";
  if(/(^| )(bano|sanitario|wc|aseo|ducha)/.test(n))return"Baño";
  if(/dorm|cuarto|habita|recamara|alcoba|vestidor|closet/.test(n))return"Dormitorio";
  if(/comedor/.test(n))return"Comedor";
  if(/lavander|lavadero/.test(n))return"Lavandería";
  if(/oficina|estudio|despacho|local|tienda|bodega/.test(n))return"Estudio y oficina";
  if(/cochera|garage|garaje|patio|jardin|terraza|corredor|porche/.test(n))return"Exterior y cochera";
  return"Sala";
}
function ambAddSheet(inf,paint){
  var cat=ambCatDe(inf),chips=h("div",{class:"sdchips"}),grid=h("div",{class:"pal"}),
      inp=h("input",{type:"text",class:"mpi",placeholder:"Buscar: sofá, cama, refri, isla, columna…","aria-label":"Buscar un mueble",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"search"}),sh,shown=[];
  function todas(){var out=[];simGrupo();OB_G.forEach(function(g){g[1].forEach(function(t){var u=UD[t];if(u&&u.despiece)return;out.push({k:t,t:t,g:g[0],d:obT(t)})})});return out}
  function poner(t){
    sh.close();
    var R=ambPonerAuto(inf,t);
    AMBM.sel=R.o.id;ambCambio(paint);
    toast((R.ok?"Agregado: ":"Agregado, acomódalo: ")+obName(R.o),"Deshacer",function(){undo();AMBM.sel=null;render();if(AMB.paint)AMB.paint()});
  }
  function draw(){
    var q=inp.value.trim(),L=todas();
    L=q?opFind(L,q):L.filter(function(x){return cat==="Todo"||x.g===cat});
    shown=L;grid.textContent="";
    L.forEach(function(x){
      var b=h("button",{type:"button",class:"pb","data-pon":x.t,"aria-label":"Agregar "+x.d.n});
      b.appendChild(objThumb(x.t));b.appendChild(h("span",{text:x.d.n}));
      b.addEventListener("click",function(){poner(x.t)});grid.appendChild(b);
    });
    if(!L.length)grid.appendChild(h("p",{class:"fine",text:"No hay ninguna con ese nombre. En «Formas» hay figuras a la medida."}));
    Array.prototype.forEach.call(chips.children,function(c){c.classList.toggle("on",!q&&c.textContent===cat)});
  }
  var cats=[];todas().forEach(function(x){if(cats.indexOf(x.g)<0)cats.push(x.g)});
  if(cats.indexOf(cat)<0)cat=cats[0];
  cats.concat(["Todo"]).forEach(function(g){
    var c=h("button",{type:"button",class:"sdchip",text:g});
    c.addEventListener("click",function(){cat=g;if(g!=="Todo")AMBM.cat=g;inp.value="";draw()});chips.appendChild(c);
  });
  inp.addEventListener("input",draw);
  inp.addEventListener("keydown",function(e){e.stopPropagation();if(e.key==="Enter"&&shown.length){e.preventDefault();poner(shown[0].t)}else if(e.key==="Escape"){e.preventDefault();sh.close()}});
  sh=sdSheet("Agregar a "+(inf.r.n||"el cuarto"),[inp,chips,grid]);
  draw();
  var on=chips.querySelector(".on");if(on)chips.scrollLeft=on.offsetLeft-70;
  if(!COARSE)inp.focus();
}

/* ---------- acomodar sola una pieza nueva ---------- */
/* lo que va encima (o arriba) de otra, si la hay en el cuarto */
var AMB_ENCIMA={compu:["escr","escrL","reunion","mesa"],impres:["escr","escrL","consola","comoda","aparador"],micro:["gab","cocL","cocU","isla","islaf","aparador"],
  campana:["est","poyo"],aereo:["gab","fre","lavaplat","cocL","cocU","poyo"],tv:["muetv","comoda","consola","aparador"],botiquin:["vanity","lava","lava2"]};
var AMB_MEDIO={mesa:1};                        // de las piezas de siempre, las que van al medio
function ambPonerAuto(inf,t){
  var d=medDim(t),mc=MBC&&MBC[t],ppm=S.ppm,o={id:newId("o"),t:t,x:0,y:0,w:r1(d.w*ppm),h:r1(d.h*ppm)},ok=true,enc=AMB_ENCIMA[t],host=null,R,pos,sitio;
  if(!S.objs)S.objs=[];
  if(UD[t])simPlan(t);
  if(enc)ambObjs(inf).forEach(function(p){
    var i=enc.indexOf(p.t);
    if(i>=0&&(!host||i<enc.indexOf(host.t)))host=p;
  });
  if(host){
    var hm=MBC&&MBC[host.t],lx=hm&&hm.lb?(hm.lb[0]-.5)*host.w*(host.fl?-1:1):0,p=obMap(host)(lx,-host.h/2+o.h/2);
    o.x=r1(p[0]);o.y=r1(p[1]);if(host.rot)o.rot=host.rot;
    if(ambObjs(inf).some(function(q){return q.t===t&&Math.hypot(q.x-o.x,q.y-o.y)<.2*ppm})){host=null;delete o.rot}     // ahí ya hay otra igual
  }
  if(!host){
    R=dbRoom(inf);
    pos=mc?(mc.flat||mc.pos==="c"?"c":(mc.pos==="k"?"k":"w")):(AMB_MEDIO[t]?"c":"w");
    if(mc&&mc.az>=.9&&mc.pos!=="c")pos="w";
    sitio=R?(pos==="c"?ambAlMedio(inf,R,o,t):(pos==="k"?ambEnEsquina(inf,R,o,t):ambContraPared(inf,R,o,t))):false;
    if(!sitio){
      ok=false;
      if(!(R&&pos!=="c"&&ambAlMedio(inf,R,o,t))){o.x=r1(R?(R.rc.x0+R.rc.x1)/2:inf.lab[0]);o.y=r1(R?(R.rc.y0+R.rc.y1)/2:inf.lab[1])}
    }
  }
  S.objs.push(o);
  return{o:o,ok:ok};
}
/* lo que ya hay, en metros desde la esquina de arriba a la izquierda; solo lo que estorba a una pieza que va de az a az+ht */
function ambEstorban(inf,R,az,ht){
  return ambObjs(inf).filter(function(p){
    var a=alzObAz(p),b=a+alzObH(p);
    return!ambPlana(p)&&a<az+ht-.02&&b>az+.02;
  }).map(function(p){var b=ambBox(p),r=[(b.x0-R.rc.x0)/S.ppm,(b.y0-R.rc.y0)/S.ppm,(b.x1-R.rc.x0)/S.ppm,(b.y1-R.rc.y0)/S.ppm];r.t=p.t;r.rot=p.rot||0;return r})
  .concat(ambMurosInt(inf).map(function(m){var q=ambMuroRect(m.g);return[(q.x0-R.rc.x0)/S.ppm,(q.y0-R.rc.y0)/S.ppm,(q.x1-R.rc.x0)/S.ppm,(q.y1-R.rc.y0)/S.ppm]}));
}
function ambPon(R,o,r,rot){
  o.x=r1(R.rc.x0+(r[0]+r[2])/2*S.ppm);o.y=r1(R.rc.y0+(r[1]+r[3])/2*S.ppm);
  if(rot)o.rot=rot;else delete o.rot;
}
var AMB_OPU={u:"d",d:"u",l:"r",r:"l"};
/* de espaldas a una pared: sin tapar puertas ni encimarse; mejor si no es la de la puerta, sin tapar ventanas con algo alto, y en su lugar de costumbre */
function ambContraPared(inf,R,o,t){
  var ppm=S.ppm,w=o.w/ppm,dp=o.h/ppm,az=alzAzDef(t),ht=alzObHDef(o),alto=az+ht>1.15,Z=az>=.9?[]:dbZones(R),ob=ambEstorban(inf,R,az,ht),
      sp=(MBC&&MBC[t]&&MBC[t].sp)||ALZ_SP[t]||{},f=sp.f!=null?sp.f:.5,
      centrada=/^(sofa|sofa2|sofaU|cama|camaq|camak|camam|muetv|tv|consola|piano|aparador|vitrina)$/.test(t),
      enfrente=null,best=null,bs=1e9;
  /* el televisor va enfrente del sofá (y el sofá, enfrente del televisor) */
  var otro=/^(tv|muetv)$/.test(t)?/^sofa/:(/^sofa/.test(t)?/^(tv|muetv)$/:null);
  if(otro)ambObjs(inf).forEach(function(p){if(otro.test(p.t)){var lado=({0:"u",90:"r",180:"d","-90":"l"})[p.rot||0];if(lado)enfrente=AMB_OPU[lado]}});
  dbCands(R,Z,{t:t,w:w,d:dp,f:0,e:0}).forEach(function(q){
    if(ob.some(function(r){return dbCross(q.r,r)}))return;
    var largo=q.side==="u"||q.side==="d"?R.W:R.H,fr=dbFront(R,q.side,q.r,f),sc=0;
    if(R.door&&q.side===R.door.lado)sc+=1;
    if(f&&(!dbIn(R,fr)||ob.some(function(r){return dbCross(fr,r)})))sc+=1.5;
    if(alto&&dbWinAt(R,q.side,q.r))sc+=3;
    if(alto&&dbTapaSw(R,q.r))sc+=2;
    if(centrada)sc+=Math.abs(q.c-largo/2)*.6;
    else sc+=Math.min(q.c-w/2,largo-q.c-w/2)*.25;
    if(ob.some(function(r){return dbCross(dbWide(q.side,q.r,.06),r)}))sc-=.3;              // pegada a la vecina
    if(enfrente)sc+=q.side===enfrente?-1.5:0;
    if(w>1.5)sc-=largo*.05;
    if(sc<bs){bs=sc;best=q}
  });
  if(!best)return false;
  ambPon(R,o,best.r,DB_ROT[best.side]);
  return true;
}
function ambEnEsquina(inf,R,o,t){
  var ppm=S.ppm,w=o.w/ppm,dp=o.h/ppm,az=alzAzDef(t),ht=alzObHDef(o),Z=dbZones(R),ob=ambEstorban(inf,R,az,ht),W=R.W,H=R.H,g=.01,best=null,bs=1e9;
  [[0,[g,g,g+w,g+dp],"u"],[90,[W-g-dp,g,W-g,g+w],"r"],[180,[W-g-w,H-g-dp,W-g,H-g],"d"],[-90,[g,H-g-w,g+dp,H-g],"l"]].forEach(function(q,i){
    var r=q[1],sc=i*.01;
    if(!dbIn(R,r)||Z.some(function(z){return dbHits(z,r)})||ob.some(function(x){return dbCross(r,x)}))return;
    if(R.door&&q[2]===R.door.lado)sc+=1;
    if(az+ht>1.15&&(dbWinAt(R,q[2],r)||dbTapaSw(R,r)))sc+=2;
    if(sc<bs){bs=sc;best=q}
  });
  if(!best)return false;
  ambPon(R,o,best[1],best[0]);
  return true;
}
/* al medio: del centro hacia afuera, hasta que no estorbe (las alfombras van al centro y ya) */
function ambAlMedio(inf,R,o,t){
  var ppm=S.ppm,w=o.w/ppm,dp=o.h/ppm,plana=!!(MBC&&MBC[t]&&MBC[t].flat),az=alzAzDef(t),ht=alzObHDef(o),Z=dbZones(R),ob=ambEstorban(inf,R,az,ht),
      gira=(R.H>R.W*1.15&&w>dp*1.15)||(R.W>R.H*1.15&&dp>w*1.15),ew=gira?dp:w,ed=gira?w:dp,cx=R.W/2,cy=R.H/2,P=[],i,j,x,y,r,m;
  if(plana){ambPon(R,o,[cx-ew/2,cy-ed/2,cx+ew/2,cy+ed/2],gira?90:0);return true}
  for(i=-24;i<=24;i++)for(j=-24;j<=24;j++){x=cx+i*.2;y=cy+j*.2;if(x-ew/2>=0&&x+ew/2<=R.W&&y-ed/2>=0&&y+ed/2<=R.H)P.push([x,y,Math.hypot(i,j)])}
  P.sort(function(a,b){return a[2]-b[2]});
  for(m=.3;m>=0;m-=.15){
    for(i=0;i<P.length;i++){
      r=[P[i][0]-ew/2,P[i][1]-ed/2,P[i][0]+ew/2,P[i][1]+ed/2];
      if(Z.some(function(z){return dbHits(z,r)}))continue;
      var mr=[r[0]-m,r[1]-m,r[2]+m,r[3]+m];
      if(ob.some(function(q){return dbCross(mr,q)}))continue;
      ambPon(R,o,r,gira?90:0);return true;
    }
  }
  return false;
}

/* ---------- teclas en el ordenador: flechas mueven 1 paso (con Ctrl o Mayús, 10), G gira, Supr borra ---------- */
function ambTeclas(paint){
  function k(e){
    if(!sdOpen||SDG.stack[SDG.stack.length-1]!==ambView||AMB.tab!=="planta"||e.defaultPrevented||e.altKey||(SDG.el&&SDG.el.querySelector(".sdsh")))return;
    var tg=e.target&&e.target.tagName,inf,d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if((e.ctrlKey||e.metaKey)&&!d)return;
    if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"||!AMBM.sel)return;
    inf=ambInf();if(!inf||!ambSel(inf))return;
    if(d){e.preventDefault();ambMover(inf,d[0],d[1],kbCm(e),paint)}
    else if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();ambQuitar(inf,paint)}
    else if(e.key==="g"||e.key==="G"){e.preventDefault();ambGirar(inf,paint)}
  }
  document.addEventListener("keydown",k);
  return function(){document.removeEventListener("keydown",k)};
}
