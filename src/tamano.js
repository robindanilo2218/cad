/* ================= TAMAÑO DE LOS SÍMBOLOS =================
   Cada símbolo tiene un punto (su centro) y un dibujo que se escala alrededor de ese punto: achicarlo, agrandarlo o cambiar
   el zoom nunca lo mueve. Es lo que hace el CAD con los símbolos «anotativos»: tamaño propio, anclado en su punto de inserción.
   · Tamaño de todo el plano: todos a la vez (S.par.ss), con «Todos» en la fila del ícono ⤢ de la barra (lo normal) o en Ajustes ›
     Símbolos. Se guarda con el plano y sale igual en el PDF. Si el plano no trae uno, vale el normal del aparato: 50 % en el
     celular, 70 % en una laptop de 15″ o tableta y 100 % en un monitor grande.
   · Tamaño al imprimir (S.par.sp): aparte del de pantalla. Sin elegir, es el mismo que se ve en pantalla; en la vista previa de impresión se
     sube o se baja sin tocar el de pantalla («Como en pantalla» lo quita). Vale para el PDF, la vista previa y la impresión.
   · El candado (a la derecha, junto al zoom; con la barra mínima, «Tam. fijo» del engranaje) fija el tamaño (lo normal) o lo suelta para que crezcan con el plano.
   · Tamaño de un tipo (S.par.ty): todos los tomas, todos los interruptores… (los botones «−» y «+» de la barra, en «Su tipo»).
   · Tamaño de uno solo (ts): botón «Este». El de una pieza manda sobre el de su tipo; «Su tipo» le quita el suyo.
   · Tamaño fijo al hacer zoom (Ajustes, en este aparato, lo normal): en pantalla los símbolos y sus letras miden siempre lo que
     elegiste, con el zoom que sea: ni crecen al acercarte (se separan unos de otros) ni se achican al alejarte. Los que se estorban
     salen de su punto con una flecha (senala.js) y, si quedan muchos juntos, cada uno es una marca simple en su punto exacto
     (toma ⌀, interruptor S, luz ⊕…). Con «Crecen con el plano» sí crecen y se achican con el plano y, cuando quedarían de menos
     de 7 px, también quedan en marca.
   El PDF, la lista y las otras hojas que se ven al lado siempre salen al tamaño del plano, no al fijo de pantalla. */
var TS_LIST=[.3,.4,.5,.6,.7,.8,.9,1,1.15,1.3,1.5,1.75,2,2.5,3],SS_LIST=[.5,.6,.7,.8,.9,1,1.2,1.5];
var SFKEY=KEY+"-simfijo",sfV=null,SSDKEY=KEY+"-ssdef",ssdV=null;
var SF_REF=.85,SM_PX=7;   // cuánto miden en pantalla, con cualquier zoom (.85 de su tamaño normal: con 3 m de ancho a la vista, un toma ≈ 14 cm) · px de pantalla debajo de los cuales queda la marca
var SYMW=[],SYMK=0,tsScope="a",tszOpen=false;   // a = todos los símbolos · t = su tipo · e = este solo
function sfOn(){
  if(sfV==null){try{sfV=localStorage.getItem(SFKEY)}catch(_){}sfV=sfV==="0"?"0":"1"}
  return sfV==="1";
}
function sfSet(on){sfV=on?"1":"0";try{localStorage.setItem(SFKEY,sfV)}catch(_){}lockSync()}
/* el candado (a la derecha, junto al zoom): fija el tamaño de los símbolos o los suelta para que crezcan con el plano */
function lockSync(){
  var b=$("zLock");if(!b)return;
  var on=sfOn(),p=$("zLockA"),t=on?"Tamaño fijo: los símbolos miden lo mismo con cualquier zoom (toca para soltarlos)":"Los símbolos crecen con el plano (toca para fijar su tamaño)";
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");b.title=t;b.setAttribute("aria-label",t);
  if(p)p.setAttribute("d",on?"M8 11V8a4 4 0 0 1 8 0v3":"M8 11V8a4 4 0 0 1 7.6-1.6");
}
function lockToggle(){
  sfSet(!sfOn());render();
  toast(sfOn()?"Tamaño fijo: los símbolos miden lo mismo con cualquier zoom":"Los símbolos crecen y se achican con el plano");
}
function tsOk(v){return typeof v==="number"&&v>=.3&&v<=3}
/* el tamaño de todo el plano, el de su tipo (o el suyo propio) y el de pantalla */
/* el tamaño de todo el plano cuando no se eligió otro, según la pantalla (su lado corto, en px de pantalla): celular (menos de 600) 60 %,
   tableta o laptop de 15″ (menos de 1000) 70 %, monitor grande 100 %. Así, con la hoja entera a la vista, cada símbolo mide lo mismo
   respecto al plano en todos. La llave «-ssdef» del aparato lo fija (las pruebas la usan para trabajar siempre al 100 %) */
function ssAuto(){var m=0;try{m=Math.min(screen.width,screen.height)}catch(_){}return!(m>0)?1:(m<600?.6:(m<1000?.7:1))}
function ssDef(){
  if(ssdV==null){
    var n=NaN;try{n=parseFloat(localStorage.getItem(SSDKEY))}catch(_){}
    ssdV=tsOk(n)?n:ssAuto();
  }
  return ssdV;
}
function symSs(){var v=S.par&&S.par.ss;return tsOk(v)?v:ssDef()}
function symTipo(t){var ty=S.par&&S.par.ty,v=ty&&ty[t];return tsOk(v)?v:1}
function symTy(s){return tsOk(s.ts)?s.ts:symTipo(s.t)}
function symKn(s){return symTy(s)*symSs()}
/* el tamaño al imprimir (el PDF, la vista previa y la impresión): el elegido aparte o, sin elegir, el mismo de pantalla; symPr es cuánto cambia el
   dibujo al imprimir respecto del de pantalla (1 = igual) */
function symSp(){var v=S.par&&S.par.sp;return tsOk(v)?v:symSs()}
function symPr(){return symSp()/symSs()}
function spSet(v){
  if(v==null||Math.abs(v-symSs())<.004)delete S.par.sp;else S.par.sp=Math.round(v*100)/100;
  commit();render();
}
/* cuánto se escala el dibujo (en unidades del plano) para que en pantalla mida siempre lo mismo (.85 de su tamaño normal), con el zoom que sea:
   el tamaño que elegiste no cambia al acercar ni al alejar; si se estorban, los que no caben salen con flecha (senala.js) */
function symKf(){return SF_REF/view.k}
function symKd(s){return symKn(s)*(sfOn()?symKf():1)}
function symBoxMax(s){var b=symBoxBase(s);return Math.max(b[2]-b[0],b[3]-b[1])}
/* medio lado del dibujo como se ve ahora, y hasta dónde llega el toque para elegirlo */
function symHalf(s){return symBoxMax(s)/2*symKd(s)}
function symHitR(s){var k=view.k;return Math.max(18/k,symHalf(s)+3/k)}
function symIsMark(s,kd){return symBoxMax(s)*kd*view.k<SM_PX*Math.min(1,symKn(s))}

/* ---------- dibujo: cada símbolo va en su grupo, escalado alrededor de su punto ---------- */
function symXf(x,y,f){
  if(Math.abs(f-1)<.0005)return null;
  return"matrix("+f.toFixed(4)+",0,0,"+f.toFixed(4)+","+(x*(1-f)).toFixed(2)+","+(y*(1-f)).toFixed(2)+")";
}
function symXfSet(e,x,y,f){var t=symXf(x,y,f);if(t)e.setAttribute("transform",t);else e.removeAttribute("transform")}
function symXfMark(x,y){return"translate("+x+","+y+") scale("+(1/view.k).toFixed(5)+")"}
/* al exportar, las letras se pintan aparte con su lugar y su tamaño: las de un símbolo escalado se corren igual */
function symSinkScale(i0,x,y,f){
  if(!TXSINK)return;
  for(var i=i0;i<TXSINK.length;i++){var r=TXSINK[i];r.x=x+(r.x-x)*f;r.y=y+(r.y-y)*f;r.size*=f;if(r.halo)r.halo*=f}
}
function symReset(){SYMW=[];SYMK=view.k}
function symDraw(q,s,refs,screen){
  var kn=symKn(s),live=!!screen&&!MOSQ,f=live?(sfOn()?symKf():1):(screen?1:symPr()),kd=kn*f,mk=live&&symIsMark(s,kd),
      w=el(q,"g",{"data-sy":s.id}),i0=TXSINK?TXSINK.length:0;
  if(mk){w.setAttribute("transform",symXfMark(s.x,s.y));symMark(w,s)}
  else{
    symXfSet(w,s.x,s.y,kd);
    drawSym(w,s,refs);
    if(kd!==1)symSinkScale(i0,s.x,s.y,kd);
  }
  if(live)SYMW.push({e:w,x:s.x,y:s.y,kn:kn,bm:symBoxMax(s),mk:mk,sym:1,id:s.id});
}
/* las cajas de cada pieza siguen a su símbolo */
function symCajaXf(gb,s,screen){
  var kn=symKn(s),live=!!screen&&!MOSQ,kd=kn*(live?(sfOn()?symKf():1):(screen?1:symPr()));
  symXfSet(gb,s.x,s.y,kd);
  if(live)SYMW.push({e:gb,x:s.x,y:s.y,kn:kn,sym:0});
  return kd;
}
/* la marca de un símbolo muy chico: dibujada en px de pantalla alrededor de su punto */
function symMarkKind(t){
  if(t==="sw"||t==="sw2"||t==="sw3")return"s";
  if(t==="luz"||t==="apl"||t==="lin"||t==="emerg"||t==="ext")return"l";
  if(t==="t120"||t==="t240"||t==="gfci"||t==="tv"||t==="dat")return"o";
  if(t==="tab")return"p";
  return"d";
}
function symMark(g,s){
  var kind=symMarkKind(s.t),op=s.on===0?.5:1;
  function L(tag,at){var o={fill:"none",stroke:RED,"stroke-width":1.5,"stroke-linecap":"round","stroke-linejoin":"round","stroke-opacity":op},k;for(k in at)o[k]=at[k];return el(g,tag,o)}
  if(kind==="s")L("path",{d:"M2.4 -3.4C-3.2 -4.2 -3.2 -.6 0 0C3.2 .6 3.2 4.2 -2.4 3.4"});
  else if(kind==="l"){L("circle",{cx:0,cy:0,r:3.8});L("path",{d:"M-3.8 0H3.8M0 -3.8V3.8"})}
  else if(kind==="o"){L("circle",{cx:0,cy:0,r:3.8});L("path",{d:"M-2.7 2.7L2.7 -2.7"})}
  else if(kind==="p"){L("rect",{x:-4.5,y:-3,width:9,height:6});L("path",{d:"M-4.5 3L4.5 -3"})}
  else L("circle",{cx:0,cy:0,r:2.4,fill:RED,"fill-opacity":op});
}
/* al acercar o alejar no se vuelve a dibujar todo: cada grupo solo cambia su escala (y si alguno pasa a marca o deja de serlo, se redibuja) */
function symZoomSync(){
  if(!SYMW.length||view.k===SYMK)return;
  SYMK=view.k;
  var f=sfOn()?symKf():1,redo=false,i,w,kd,mk;
  SYMW=SYMW.filter(function(q){return q.e.isConnected});
  for(i=0;i<SYMW.length;i++){
    w=SYMW[i];kd=w.kn*f;
    if(w.sym){
      mk=w.bm*kd*view.k<SM_PX*Math.min(1,w.kn);
      if(mk!==w.mk){redo=true;continue}
      if(mk)w.e.setAttribute("transform",symXfMark(w.x,w.y));else symXfSet(w.e,w.x,w.y,kd);
    }else symXfSet(w.e,w.x,w.y,kd);
  }
  if(redo)schedule();
}

/* ---------- cambiar el tamaño ---------- */
function tsNext(v,dir){
  var i,n=TS_LIST.length;
  if(dir>0){for(i=0;i<n;i++)if(TS_LIST[i]>v+.004)return TS_LIST[i];return TS_LIST[n-1]}
  for(i=n-1;i>=0;i--)if(TS_LIST[i]<v-.004)return TS_LIST[i];
  return TS_LIST[0];
}
function tsPct(v){return Math.round(v*100)+" %"}
/* todos los de un tipo (en todas las hojas): se les quita el tamaño propio y siguen al del tipo */
function tsSetTipo(t,v){
  if(!S.par.ty)S.par.ty={};
  if(Math.abs(v-1)<.004)delete S.par.ty[t];else S.par.ty[t]=Math.round(v*100)/100;
  if(!Object.keys(S.par.ty).length)delete S.par.ty;
  allSyms().forEach(function(s){if(s.t===t)delete s.ts});
}
/* uno solo: si queda igual al de su tipo, vuelve a seguirlo */
function tsSetEste(list,v){
  list.forEach(function(s){
    if(Math.abs(v-symTipo(s.t))<.004)delete s.ts;else s.ts=Math.round(v*100)/100;
  });
}
function tsQuitar(list){list.forEach(function(s){delete s.ts})}
function ssSet(v){
  if(Math.abs(v-ssDef())<.004)delete S.par.ss;else S.par.ss=Math.round(v*100)/100;
  commit();render();
}
/* el botón de la barra que abre o cierra la fila de tamaño: un ícono chico (flechas en diagonal) para no gastar otra fila en el teléfono;
   se queda como lo dejes, igual que «Ajustar» */
function symSizeToggle(){
  var b=mkBtn("","sq szb"+(tszOpen?" on":""),function(){tszOpen=!tszOpen;renderInsp();ensureVisible()},"Tamaño de los símbolos: más chicos o más grandes"),
      sv=el(b,"svg",{width:18,height:18,viewBox:"0 0 18 18","aria-hidden":"true",focusable:"false"});
  el(sv,"path",{d:"M3.5 14.5L14.5 3.5M9 3.5H14.5V9M3.5 9V14.5H9",fill:"none",stroke:"currentColor","stroke-width":1.9,"stroke-linecap":"round","stroke-linejoin":"round"});
  b.title="Tamaño de los símbolos";
  return b;
}
/* la fila «Tamaño» de la barra de un símbolo: «Todos» (lo normal) cambia el tamaño de todo el plano, «Su tipo» el de todos los de ese tipo
   (todos los tomas, por ejemplo) y «Este» solo el de ese */
function symSizeInsp(box,o){
  var sc=tsScope==="a"?"a":((tsOk(o.ts)||tsScope==="e")?"e":"t"),v=sc==="a"?symSs():symTy(o),row=h("div",{class:"tsz","aria-label":"Tamaño de los símbolos",role:"group"});
  function put(nv){
    var c=selObj();if(!c)return;
    if(sc==="a"){ssSet(nv);return}
    if(sc==="t")tsSetTipo(c.t,nv);else tsSetEste([c],nv);
    commit();
  }
  row.appendChild(mkBtn("−","sq",function(){put(tsNext(v,-1))},"Símbolos más chicos"));
  row.appendChild(h("b",{class:"tszv",text:tsPct(v)}));
  row.appendChild(mkBtn("+","sq",function(){put(tsNext(v,1))},"Símbolos más grandes"));
  row.appendChild(mkBtn("Todos","mini"+(sc==="a"?" on":""),function(){tsScope="a";renderInsp()},"Cambiar el tamaño de todos los símbolos del plano"));
  row.appendChild(mkBtn("Tipo","mini"+(sc==="t"?" on":""),function(){
    tsScope="t";var c=selObj();
    if(c&&tsOk(c.ts)){tsQuitar([c]);commit()}else renderInsp();
  },"Cambiar el tamaño de todos los símbolos de este tipo (todos los tomas, por ejemplo)"));
  row.appendChild(mkBtn("Este","mini"+(sc==="e"?" on":""),function(){tsScope="e";renderInsp()},"Cambiar el tamaño solo de este símbolo"));
  box.appendChild(row);
}
/* y la de varios símbolos elegidos: «Todos» (lo normal) cambia el de todo el plano; «Los elegidos», cada uno sube o baja un paso desde el suyo */
function symSizeMulti(box,list){
  var ss=list();if(!ss.length)return;
  var all=tsScope==="a",v0=all?symSs():symTy(ss[0]),igual=all||ss.every(function(s){return Math.abs(symTy(s)-v0)<.004});
  function put(dir){
    if(all){ssSet(tsNext(symSs(),dir));return}
    list().forEach(function(s){tsSetEste([s],tsNext(symTy(s),dir))});commit();
  }
  var row=h("div",{class:"tsz","aria-label":"Tamaño de los símbolos",role:"group"});
  row.appendChild(mkBtn("−","sq",function(){put(-1)},"Símbolos más chicos"));
  row.appendChild(h("b",{class:"tszv",text:igual?tsPct(v0):"—"}));
  row.appendChild(mkBtn("+","sq",function(){put(1)},"Símbolos más grandes"));
  row.appendChild(mkBtn("Todos","mini"+(all?" on":""),function(){tsScope="a";renderInsp()},"Cambiar el tamaño de todos los símbolos del plano"));
  row.appendChild(mkBtn("Elegidos","mini"+(!all?" on":""),function(){tsScope="e";renderInsp()},"Cambiar el tamaño solo de los símbolos elegidos"));
  box.appendChild(row);
}
