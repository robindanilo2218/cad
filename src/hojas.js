/* ================= HOJAS (NIVELES) Y TAMAÑO DEL PAPEL ================= */
/* Medidas del papel en píxeles del plano: 100 px = 1 pulgada (la carta es 850 × 1100). */
var SHEETS=[
  {n:"Carta",d:"8.5 × 11 in",w:850,h:1100},
  {n:"Doble carta",d:"11 × 17 in",w:1100,h:1700},
  {n:"Grande",d:"17 × 22 in",w:1700,h:2200},
  {n:"Extra grande",d:"24 × 36 in",w:2400,h:3600}
];
function sheetName(w,h){
  var a=Math.min(w,h),b=Math.max(w,h);
  for(var i=0;i<SHEETS.length;i++)if(SHEETS[i].w===a&&SHEETS[i].h===b)return SHEETS[i].n+(w>h?" horizontal":" vertical");
  return w+" × "+h;
}
/* el nivel que sigue: el que va arriba del que estás viendo; si no es un «Nivel N», arriba del más alto */
function nextHojaName(){
  var used={},vs=hojaViews(),n=null,i,hay=0;
  vs.forEach(function(v){used[v.n]=1});
  if(S.hojas&&!detHoja())n=nivNum(S.hojas[S.cur].n);
  if(n==null){
    nivViews().forEach(function(v){hay++;var x=nivNum(v.n);if(x!=null&&(n==null||x>n))n=x});
    if(n==null)n=hay;
  }
  for(i=n+1;i<300;i++)if(!used["Nivel "+i])return"Nivel "+i;
  return"Hoja";
}
/* un plano de una sola hoja guarda su nombre en S.hojas solo cuando hace falta (al renombrarla o agregar otra) */
function makeMulti(){
  if(S.hojas)return;
  S.hojas=[{id:newId("h"),n:"Nivel 1"}];S.cur=0;
  fondoMigra(S.hojas[0].id);
}
function blankContent(){
  var t=[];
  function Tx(x,y,s,sz,hand,ul,jit){t.push({id:newId("t"),x:x,y:y,s:s,sz:sz,an:"start",col:"ink",hand:hand?1:0,rot:0,ch:1,ul:ul?1:0,jit:jit})}
  Tx(108,78,"Plano eléctrico",46,1,1,.4);
  Tx(108,114,"croquis de campo · "+fechaCorta()+" · medidas en "+unName(),15.5,0,0,.7);
  lyrSeqReset();           // el título de la hoja nueva no toma la capa activa
  return{nodes:{},walls:[],wins:[],syms:[],txts:t,dims:[]};
}
/* copia de la hoja de ahora, con piezas nuevas (todo número de pieza es único en el plano) */
function cloneContent(){
  var c=JSON.parse(JSON.stringify({nodes:S.nodes,walls:S.walls,wins:S.wins,syms:S.syms,txts:S.txts,dims:S.dims,rooms:S.rooms,objs:S.objs,pipes:S.pipes,terr:S.terr,techo:S.techo}));
  var nm={},wm={},nodes={};
  Object.keys(c.nodes).forEach(function(k){var n=newId("n");nm[k]=n;nodes[n]=c.nodes[k]});
  c.nodes=nodes;
  c.walls.forEach(function(w){var n=newId("w");wm[w.id]=n;w.id=n;w.a=nm[w.a];w.b=nm[w.b]});
  c.wins.forEach(function(v){v.id=newId("v");v.w=wm[v.w]});
  var sm={};
  HSH_KEYS.forEach(function(k){(c[k]||[]).forEach(hshStrip)});       // la hoja copiada no comparte nada con las demás
  c.syms.forEach(function(o){var n=newId("s");sm[o.id]=n;o.id=n});
  c.smap=sm;
  c.txts.forEach(function(o){o.id=newId("t")});
  c.dims.forEach(function(o){o.id=newId("d")});
  if(c.rooms)c.rooms.forEach(function(o){o.id=newId("r")});
  if(c.objs)c.objs.forEach(function(o){o.id=newId("o")});
  if(c.pipes)c.pipes.forEach(function(o){o.id=newId("p")});
  if(c.terr)c.terr.forEach(function(o){o.id=newId("l")});
  var gm={};
  [c.syms,c.txts,c.dims,c.walls,c.wins].forEach(function(a){a.forEach(function(o){if(o.g){if(!gm[o.g])gm[o.g]=newId("g");o.g=gm[o.g]}})});
  Object.keys(gm).forEach(function(g){if(S.gn&&S.gn[g]){S.gn[gm[g]]=S.gn[g]}if(S.lyg&&S.lyg[g])S.lyg[gm[g]]=S.lyg[g]});
  lyrSeqReset();           // lo copiado no es «lo nuevo que se dibuja»: no toma la capa activa
  return c;
}
function dropSel(){sel=null;ms=null;calib=false;cancelAlign()}

/* ---------- operaciones ---------- */
function goHoja(j){
  if(!S.hojas||j<0||j>=S.hojas.length||j===S.cur)return false;
  fondoSalir(true);
  swapTo(S,j);syncSheet();dropSel();resetObjHist();
  onChange(true);          // guarda en qué hoja quedaste, la dibuja y ajusta la vista
  return true;
}
function addHoja(copy){
  makeMulti();
  var c=copy?cloneContent():blankContent();
  var hj={id:newId("h"),n:copy?(S.hojas[S.cur].n+" copia").slice(0,40):nextHojaName()};
  HKEYS.forEach(function(k){hj[k]=c[k]});
  hj.ppm=S.ppm;putSize(hj,S.pw,S.ph);              // misma escala y mismo papel que la de ahora
  var yo=S.hojas[S.cur],pos=S.cur+1;
  if(copy&&yo.det){hj.det=JSON.parse(JSON.stringify(yo.det));hj.det.an=1;c.txts=hj.txts=[]}
  else while(pos<S.hojas.length&&S.hojas[pos].det&&S.hojas[pos].det.h===yo.id)pos++;   // un nivel nuevo va después de los detalles de este
  S.hojas.splice(pos,0,hj);                        // va justo después de la que estás viendo
  swapTo(S,pos);syncSheet();dropSel();
  /* los enlaces interruptor → luces hechos a mano se copian con la hoja */
  if(copy&&c.smap&&S.links){
    var ex={};
    Object.keys(S.links).forEach(function(k){
      var nk=k==="-"?"-":c.smap[k];if(!nk)return;
      var vs=S.links[k].map(function(x){return c.smap[x]}).filter(Boolean);
      if(vs.length)ex[nk]=(ex[nk]||[]).concat(vs);
    });
    Object.keys(ex).forEach(function(k){S.links[k]=(S.links[k]||[]).concat(ex[k])});
  }
  /* los circuitos fijados a mano también: la copia queda con las mismas etiquetas (cada hoja es su propio circuito) */
  if(copy&&c.smap&&S.cc){
    Object.keys(S.cc).slice().forEach(function(k){if(c.smap[k])S.cc[c.smap[k]]=S.cc[k]});
  }
  /* y los tramos de tubo hechos a mano (S.tr): la copia tiene los suyos, apuntando a sus propias cajas */
  if(copy&&c.smap&&S.tr){
    var nt={};
    Object.keys(S.tr).forEach(function(k){
      var nk=c.smap[k],t=S.tr[k],o={};if(!nk)return;
      if(t.f==="p")o.f="p";else if(t.f&&c.smap[t.f])o.f=c.smap[t.f];
      if(t.v&&(t.v!=="t"||o.f))o.v=t.v;
      if(typeof t.z==="number")o.z=t.z;
      if(t.o){var lo=t.o.map(function(x){return c.smap[x]}).filter(Boolean);if(lo.length>1)o.o=lo}
      if(o.f||o.v||o.o)nt[nk]=o;
    });
    Object.keys(nt).forEach(function(k){S.tr[k]=nt[k]});
  }
  commit();resetObjHist();
  return hj.n;
}
function removeHoja(){
  if(!S.hojas||S.hojas.length<2)return false;
  var oldId=S.hojas[S.cur].id,t=S.cur>0?S.cur-1:1;
  swapTo(S,t);
  var tid=S.hojas[S.cur].id;
  S.hojas=S.hojas.filter(function(x){return x.id!==oldId});
  S.cur=0;S.hojas.forEach(function(x,i){if(x.id===tid)S.cur=i});
  fondoSalir(true);cleanFondoIn(S);
  syncSheet();dropSel();
  commit();resetObjHist();
  return true;
}
function moveHoja(d){
  var a=S.cur,b=a+d;
  if(!S.hojas||b<0||b>=S.hojas.length)return false;
  var t=S.hojas[a];S.hojas[a]=S.hojas[b];S.hojas[b]=t;S.cur=b;
  commit();return true;
}
function renameHoja(name){
  name=String(name||"").trim().slice(0,40);
  if(!name)return false;
  makeMulti();
  var hj=S.hojas[S.cur];
  if(hj.n!==name){hj.n=name;if(hj.det)delete hj.det.an;commit();render();renderHojas()}
  return true;
}
/* lo que cuenta como dibujo (sin el título, las notas ni la firma de la hoja) */
function contentBox(){
  var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  function add(x,y,m){x0=Math.min(x0,x-m);y0=Math.min(y0,y-m);x1=Math.max(x1,x+m);y1=Math.max(y1,y+m)}
  Object.keys(S.nodes).forEach(function(k){add(S.nodes[k].x,S.nodes[k].y,WH)});
  S.syms.forEach(function(s){add(s.x,s.y,16)});
  S.dims.forEach(function(d){add(d.x1,d.y1,12);add(d.x2,d.y2,12)});
  (S.pipes||[]).forEach(function(q){add(q.x1,q.y1,8);add(q.x2,q.y2,8)});
  S.txts.forEach(function(t){if(!t.ch)add(t.x,t.y,Math.min(t.sz,24))});
  return x0>x1?null:{x0:x0,y0:y0,x1:x1,y1:y1};
}
/* cambia el papel de esta hoja. Lo dibujado se queda donde está; las notas y la firma bajan con el borde.
   Si el papel nuevo es más chico y el dibujo ya no cabe, no se cambia y se dice por qué. */
var LEG_H=264;   // abajo de la hoja van la leyenda y las notas
/* pone el papel de ese tamaño (sin guardar todavía): las notas de abajo y la firma bajan con el borde */
function sheetApply(w,h){
  var ow=PW,oh=PH,dx=w-ow,dy=h-oh;
  S.txts.forEach(function(t){
    if(!t.ch||t.y<oh-260)return;                    // el título y el subtítulo se quedan arriba
    var firma=t.x>=ow*.7&&t.y>=oh-60;
    t.y=r1(t.y+dy);if(firma)t.x=r1(t.x+dx);
  });
  putSize(S,w,h);syncSheet();
}
function setSheet(w,h){
  var ow=PW,oh=PH;
  if(w===ow&&h===oh)return{ok:true};
  var b=contentBox();
  if(b&&(w<ow||h<oh)){
    var needW=Math.ceil(b.x1+14),needH=Math.ceil(b.y1+LEG_H);
    if(w<needW||h<needH){
      var best=null;
      SHEETS.forEach(function(z){[[z.w,z.h],[z.h,z.w]].forEach(function(q){if(!best&&q[0]>=needW&&q[1]>=needH)best=q})});
      return{ok:false,msg:"El dibujo no cabe en una hoja "+sheetName(w,h)+" (abajo van la leyenda y las notas). "+
        (best?"Prueba con «"+sheetName(best[0],best[1])+"».":"Acerca las piezas o achica el dibujo.")};
    }
  }
  sheetApply(w,h);
  commit();
  fitBox({x0:0,y0:0,x1:PW,y1:PH},10);
  return{ok:true};
}

/* ---------- tira de hojas (arriba del plano) ---------- */
function renderHojas(){
  var bar=$("hojas");if(!bar)return;
  bar.textContent="";
  detSync();                                     // las hojas de detalle se llaman como su cuarto y su nivel
  bar.appendChild(slotChipEl());                 // de qué plano son estas hojas (y cuántos planos hay)
  var hv=hojaViews(),onBtn=null;
  hv.forEach(function(v){
    var b=h("button",{type:"button",class:"ht"+(v.act?" on":"")+(hojaEsDet(v.i)?" det":"")},[h("span",{class:"hn",text:v.n})]);
    if(v.act){b.appendChild(h("span",{class:"hc",text:"▾"}));b.setAttribute("aria-label","Hoja "+v.n+", abierta. Toca para cambiarle el nombre, copiarla o cambiar el papel");onBtn=b}
    else b.setAttribute("aria-label","Ir a la hoja "+v.n);
    b.addEventListener("click",function(){if(v.act)openHojas();else goHoja(v.i)});
    bar.appendChild(b);
  });
  var add=h("button",{type:"button",class:"ht add",text:hv.length>1?"+":"+ Nivel"});
  add.setAttribute("aria-label","Agregar una hoja en blanco, por ejemplo otro nivel");
  add.addEventListener("click",function(){var n=addHoja(false);toast("Hoja «"+n+"» agregada","Deshacer",undo)});
  bar.appendChild(add);
  var casa=h("button",{type:"button",class:"ht add casa",text:"⌂ Casa"});
  casa.setAttribute("aria-label","Ver la casa completa: pisos separados, cortes y techo");
  casa.addEventListener("click",openCasa);
  if(hv.length<2)bar.appendChild(casa);          // con varias hojas va fijo junto a «Ver»: en el celular la tira no alcanza
  /* hojas de otros planos que se ven al lado de estas (solo para mirar) y el botón para fijar más */
  mosxTiles().forEach(function(t){
    var nm=h("button",{type:"button",class:"hn",text:mosxName(t)}),x=h("button",{type:"button",class:"hx",text:"✕"}),
        c=h("span",{class:"ht ext"},[nm,x]);
    nm.setAttribute("aria-label","Hoja «"+t.v.n+"» del plano "+t.n+", solo para ver al lado");
    x.setAttribute("aria-label","Quitar de la vista la hoja «"+t.v.n+"» del plano "+t.n);
    nm.addEventListener("click",function(){mosxTap(t.key)});
    x.addEventListener("click",function(){mosxToggle(t.n,t.id)});
    bar.appendChild(c);
  });
  if(slotCuenta()>1){
    var ot=h("button",{type:"button",class:"ht oa",text:"+ Otro plano"});
    ot.setAttribute("aria-label","Ver al lado una hoja de otro plano de este aparato");
    ot.addEventListener("click",function(){openPlanos(true)});
    bar.appendChild(ot);
  }
  if(hv.length>1){
    /* ver varias hojas a la vez: 1, 2, 3, 4 o todas (solo las que alcanzan) */
    var vg=h("span",{class:"vg"},[casa,h("span",{class:"vl",text:"Ver"})]),eff=mosEff(),opts=[1,2,3,4].filter(function(n){return n<=hv.length});
    if(hv.length>4)opts.push(0);
    opts.forEach(function(n){
      var on=n===0?mosPref()===0:n===eff,
          vb=h("button",{type:"button",class:"vc"+(on?" on":""),text:n===0?"Todas":String(n)});
      vb.setAttribute("aria-label",n===1?"Ver una sola hoja":(n===0?"Ver todas las hojas a la vez":"Ver "+n+" hojas a la vez"));
      vb.setAttribute("aria-pressed",on?"true":"false");
      vb.addEventListener("click",function(){mosSet(n)});
      vg.appendChild(vb);
    });
    bar.appendChild(vg);
  }
  hojasVer();
  dkHoja();                  // el icono de la barra mínima lleva el número de la hoja
}
/* desplaza la tira para que la hoja de ahora se vea. En pantalla ancha la ficha del plano se queda fija a la izquierda y la hoja se deja
   a su lado; en el celular la ficha se desplaza con la tira (no hay lugar para dejarla fija). Con la tira escondida no se puede
   desplazar: la barra mínima lo vuelve a llamar al abrirla */
function hojasVer(){
  var bar=$("hojas"),on=bar&&bar.querySelector(".ht.on"),pc=bar&&bar.querySelector(".pc"),w=pc&&window.getComputedStyle(pc).position==="sticky"?pc.offsetWidth:0;
  if(on)bar.scrollLeft=Math.max(0,on.getBoundingClientRect().left-bar.getBoundingClientRect().left+bar.scrollLeft-w-(w?44:60));
}

/* ---------- qué es esta hoja: un nivel (con su número) o el detalle de un ambiente ---------- */
var HOJA_DET=null;   // lo que se está eligiendo para volverla detalle: {h, r}
function hojaTipoKids(close){
  var out=[],det=detAct(),hj=S.hojas?S.hojas[S.cur]:null,yo=hj?hj.id:"",otros=nivViews().filter(function(v){return v.id!==yo&&(v.rooms||[]).length});
  function vuelve(msg,mal){openHojas(msg,mal)}
  out.push(mkSeg("Es",[["niv","Un nivel","Se dibuja y se cuenta"],["det","Detalle de un ambiente","Lámina de un cuarto de otro nivel: se arma sola y no cuenta dos veces"]],det||HOJA_DET?"det":"niv",function(v){
    if(v==="det"){
      if(!otros.length){vuelve("Para volver esta hoja un detalle necesito otro nivel con cuartos. Abajo puedes crear la hoja de detalle de un cuarto de este.",true);return}
      HOJA_DET={h:otros[0].id,r:otros[0].rooms[0].id};vuelve();
    }else if(det){detQuitar();HOJA_DET=null;vuelve("Otra vez es un nivel.")}
    else{HOJA_DET=null;vuelve()}
  },"hjtipo"));
  if(det||HOJA_DET){
    var cur=det||HOJA_DET,niv=nivViews().filter(function(v){return v.id!==yo}),lv=null;
    niv.forEach(function(v){if(v.id===cur.h)lv=v});
    var sl=h("select",{"aria-label":"Pertenece al nivel"}),sr=h("select",{"aria-label":"Ambiente"});
    if(!lv)sl.appendChild(h("option",{value:"",text:"(su nivel ya no está)"}));
    niv.forEach(function(v){var o=h("option",{value:v.id,text:v.n});if(v.id===cur.h)o.selected=true;sl.appendChild(o)});
    ((lv&&lv.rooms)||[]).forEach(function(r){var o=h("option",{value:r.id,text:r.n||"Cuarto"});if(r.id===cur.r)o.selected=true;sr.appendChild(o)});
    if(!sr.options.length)sr.appendChild(h("option",{value:"",text:"(sin cuartos)"}));
    var pon=function(hid,rid){
      if(det){detConvertir(hid,rid);vuelve()}else{HOJA_DET={h:hid,r:rid};vuelve()}
    };
    sl.addEventListener("change",function(){var r="";niv.forEach(function(v){if(v.id===sl.value&&v.rooms&&v.rooms[0])r=v.rooms[0].id});if(r)pon(sl.value,r);else vuelve("Ese nivel todavía no tiene cuartos.",true)});
    sr.addEventListener("change",function(){if(sr.value)pon(sl.value,sr.value)});
    out.push(h("div",{class:"hjdet"},[h("label",{class:"f"},[h("span",{text:"Pertenece al nivel"}),sl]),h("label",{class:"f"},[h("span",{text:"Ambiente"}),sr])]));
    if(!det){
      out.push(h("p",{class:"fine",text:"Lo que tenga dibujado esta hoja se guarda aparte y no se cuenta; vuelve si la pones otra vez como «Un nivel»."}));
      out.push(h("div",{class:"acts l"},[mkBtn("Usar esta hoja como su detalle","on",function(){var q=HOJA_DET;HOJA_DET=null;detConvertir(q.h,q.r);close();toast("Ahora es el detalle de ese cuarto","Deshacer",undo)})]));
    }else{
      if(det.g)out.push(mkSeg("Se ve",[["l","Lámina"],["d","Mi dibujo","Lo que esta hoja tenía dibujado antes: solo se mira, no se cuenta"]],det.v==="d"?"d":"l",function(v){if(v==="d")det.v="d";else delete det.v;commit();render();vuelve()},"hjtipo"));
      out.push(h("p",{class:"fine",text:"La lámina sale sola de ese cuarto: planta, paredes de frente y materiales. Lo que cambies en su nivel, aquí se actualiza."}));
      out.push(h("div",{class:"acts l"},[mkBtn("Ver y cambiar el ambiente","on",function(){close();ambOpen(det.r,"planta")},"Abre ese cuarto en su nivel")]));
    }
    return out;
  }
  /* un nivel: su número y las hojas de detalle de sus cuartos */
  var nom=hj?hj.n:"Nivel 1",n=nivNum(nom);
  if(n!=null){
    var pon_=function(x){if(x<-3||x>60)return;renameHoja("Nivel "+x);vuelve()};
    var rep=nivViews().filter(function(v){return v.n===nom}).length>1;
    out.push(h("div",{class:"hjniv"},[h("span",{class:"segl",text:"Número de nivel"}),mkBtn("−","",function(){pon_(n-1)},"Un nivel menos"),h("b",{class:"hjnum",text:String(n)}),mkBtn("+","",function(){pon_(n+1)},"Un nivel más")]));
    if(rep)out.push(h("p",{class:"msg bad",text:"Ojo: hay otra hoja que también se llama «"+nom+"»."}));
  }else{
    var libre=1,usados={};hojaViews().forEach(function(v){usados[v.n]=1});while(usados["Nivel "+libre])libre++;
    out.push(h("div",{class:"acts l"},[mkBtn("Llamarla «Nivel "+libre+"»","mini",function(){renameHoja("Nivel "+libre);vuelve()})]));
  }
  if(nivViews().length>1)out.push(h("div",{class:"acts l"},[mkBtn("Entre niveles: luz, agua y drenaje","",function(){openNiveles()},"Cómo se unen los pisos, qué falta y cuántos metros suben")]));
  var cs=rmInfos().filter(function(q){return q.ok&&!q.dup});
  if(cs.length){
    out.push(h("p",{class:"fine",text:"Hoja de detalle de un cuarto de este nivel (se arma sola):"}));
    out.push(h("div",{class:"sdchips hjchips"},cs.map(function(q){
      var ya=yo&&detBuscar(yo,q.r.id)>=0,b=h("button",{type:"button",class:"sdchip"+(ya?" on":""),text:(ya?"✓ ":"+ ")+(q.r.n||"Cuarto")});
      b.addEventListener("click",function(){close();var nm=detCrear(q.r.id);if(!ya&&nm)toast("Hoja «"+nm+"» creada","Deshacer",undo)});
      return b;
    })));
  }
  return out;
}

/* ---------- pantalla «Hojas y tamaño del papel» ---------- */
var hojaDelArmed=false;
function openHojas(note,bad){
  var d=$("dlg");if(d.hidden)HOJA_DET=null;d.textContent="";hojaDelArmed=false;
  var n=hojaCount(),cur=S.hojas?S.cur:0,me=hojaViews()[cur];
  function close(){d.hidden=true;HOJA_DET=null}
  var nameIn=h("input",{type:"text",maxlength:"40","aria-label":"Nombre de esta hoja"});
  nameIn.value=me.n;
  function saveName(){renameHoja(nameIn.value);nameIn.value=hojaViews()[S.hojas?S.cur:0].n}
  nameIn.addEventListener("change",saveName);
  nameIn.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();nameIn.blur()}});
  var bCopy=mkBtn("Copiar esta hoja","",function(){var nm=addHoja(true);close();toast("Hoja «"+nm+"» creada","Deshacer",undo)});
  var bPrev=mkBtn("← Antes","",function(){moveHoja(-1);openHojas()});
  var bNext=mkBtn("Después →","",function(){moveHoja(1);openHojas()});
  var bDel=mkBtn("Borrar hoja","red",function(){
    if(!hojaDelArmed){hojaDelArmed=true;bDel.textContent="Toca otra vez para borrar";return}
    var nm=hojaViews()[S.cur].n;removeHoja();close();toast("Hoja «"+nm+"» borrada","Deshacer",undo);
  });
  if(cur===0)bPrev.disabled=true;
  if(cur>=n-1)bNext.disabled=true;
  if(n<2)bDel.disabled=true;
  var rows=SHEETS.map(function(z){
    function pick(w,hh){
      return mkBtn(w>hh?"Horizontal":"Vertical",(PW===w&&PH===hh)?"on":"",function(){
        var r=setSheet(w,hh);
        if(r.ok){close();toast("Papel: "+sheetName(w,hh))}else openHojas(r.msg,true);
      });
    }
    return h("div",{class:"szrow"},[
      h("div",{class:"nm"},[z.n,h("small",{text:z.d})]),
      pick(z.w,z.h),pick(z.h,z.w)
    ]);
  });
  /* escala de esta hoja: el dibujo se achica o se agranda con ella y las medidas no cambian */
  function escDone(r){
    if(!r.ok){openHojas(r.msg,true);return}
    close();
    if(r.same){toast("La hoja ya está a "+escTxt());return}
    goOrigin();
    if(r.vac)toast("Escala de esta hoja: "+escTxt());
    else toast("Escala "+escTxt()+": "+(r.N?"todo cabe en la hoja":"el dibujo se "+(r.f<1?"achicó":"agrandó"))+" y las medidas son las mismas"+(r.grow?" (agrandé el papel)":""),"Deshacer",undo);
  }
  var escChips=escOpts().map(function(o){
    return mkBtn(o[0],"mini"+(Math.abs(escN()-o[1])<o[1]*.01?" on":""),function(){escDone(escApply(o[1]))},"Escala "+o[0]);
  });
  var escIn=h("input",{type:"text",inputmode:"numeric","aria-label":"Otra escala: 1 a cuánto"});
  escIn.placeholder=String(Math.round(escN()));
  function escCustom(){
    var n=parseNum(String(escIn.value).replace(/^\s*1\s*[:\/]\s*/,""));
    if(n==null||n<ESC_MIN||n>ESC_MAX){openHojas("Escribe un número entre "+ESC_MIN+" y "+ESC_MAX+": por ejemplo 250 para 1:250.",true);return}
    escDone(escApply(Math.round(n)));
  }
  escIn.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();escCustom()}});
  var msg=h("p",{class:"msg"+(bad?" bad":""),text:note||""});
  var det=detAct(),tipo=hojaTipoKids(close);
  /* imprimir y PDF: se busca aquí, junto al papel y la escala (las mismas ventanas que en «Guardar y abrir» y en el menú) */
  var pr=[mkBtn("Vista previa e imprimir…","on",function(){openVista()},"Ver las hojas como saldrán en el papel, con zoom fijo, y mandarlas a la impresora")];
  if(DL||!dlAsked)pr.push(mkBtn("Guardar PDF","",function(){close();exportPDF()},"Guardar el plano y la lista, todas las hojas, en un archivo PDF"));
  pr.push(mkBtn("PDF completo…","",function(){close();openPdfTodo()},"Todo el proyecto en un solo PDF: planos, listas, casa, paredes y muebles"));
  pr.push(mkBtn("Compartir…","",function(){openCompartir()},"Mandar el PDF o la copia del plano por WhatsApp, correo o lo que tengas"));
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:"Hojas del plano"}),
    h("p",{text:"Cada hoja es un nivel (planta baja, segundo piso, azotea…) o una vista aparte. La Lista y el PDF suman todas las hojas."}),
    h("div",{class:"sec",text:"Imprimir y PDF"}),
    h("div",{class:"acts l"},pr),
    h("p",{class:"fine",text:"La vista previa muestra cada hoja con el papel y la escala de abajo, con zoom fijo (100 % = tamaño real) para imprimir."}),
    h("div",{class:"sec",text:"Esta hoja ("+(cur+1)+" de "+n+")"}),
    h("div",{class:"vrow"},[nameIn])].concat(tipo,[
    h("div",{class:"acts l"},[bCopy,bPrev,bNext,bDel]),
    h("div",{class:"sec",text:"Otro plano (un archivo aparte)"}),
    h("div",{class:"acts l"},[mkBtn("Plano nuevo en blanco","",function(){close();planoNuevo()}),mkBtn("Mis planos","",function(){openPlanos()})]),
    h("p",{class:"fine",text:"Una hoja es otro nivel de este plano. Un plano nuevo es otro archivo: este queda guardado."}),
    h("div",{class:"sec",text:"Papel de esta hoja"})].concat(paperKids(function(){openHojas()}),[
    h("p",{class:"fine",text:"El fondo y la cuadrícula valen para todas las hojas del plano."})].concat(det?[]:[
    h("div",{class:"sec",text:"Escala de esta hoja"}),
    h("p",{class:"fine",text:"Ahora: "+escTxt()+(escEsCal(S.ppm)?". Imprime al 100 % y mide con el lado "+escTxt()+" del escalímetro.":". Esa no viene en el escalímetro: toca una de las de abajo.")+" Al cambiarla, las medidas no cambian, solo cuánto papel ocupa el dibujo."}),
    h("div",{class:"acts l"},escChips),
    h("div",{class:"vrow"},[h("span",{class:"esl",text:"Otra  1 :"}),escIn,mkBtn("Poner","",escCustom,"Poner la escala escrita")]),
    h("div",{class:"acts l"},[mkBtn("Meter todo en la hoja","",function(){escDone(escFit())},"Escoge la escala redonda más grande con la que todo lo dibujado cabe en la hoja")])],[
    h("div",{class:"sec",text:"Tamaño del papel"}),
    h("p",{class:"fine",text:"Ahora: "+sheetName(PW,PH)+". A la escala de este plano cubre "+fmtM(PW)+" × "+fmtM(PH)+unSuf()+" (abajo va la leyenda). Si lo que agregas no cabe, la hoja crece sola."}),
    h("div",{class:"acts l"},[mkBtn("Ajustar al dibujo","",function(){
      var r=hjAjusta();
      if(!r.ok){openHojas(r.msg,true);return}
      close();toast(r.igual?"La hoja ya es la más justa: "+sheetName(PW,PH):"Papel: "+sheetName(PW,PH),r.igual?null:"Deshacer",r.igual?null:undo);
    },"Escoge solo el papel más justo para todo lo dibujado, vertical u horizontal")]),
    h("div",{class:"szs"},rows),
    msg,
    h("div",{class:"acts"},[mkBtn("Agregar hoja en blanco","",function(){var nm=addHoja(false);close();toast("Hoja «"+nm+"» agregada","Deshacer",undo)}),mkBtn("Listo","on",close)])
  ])))));
  d.hidden=false;
}
