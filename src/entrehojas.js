/* ================= PIEZAS COMPARTIDAS ENTRE HOJAS =================
   Una pieza (símbolo, texto o mueble y escalera) se dibuja una sola vez, en su hoja, y se puede mostrar también en otras hojas
   (la escalera, una columna o el tablero en cada nivel). Sigue siendo UNA sola pieza: no se cuenta doble en la lista, en los
   circuitos ni en los materiales, y si la mueves o la borras en su hoja, cambia en todas. En las otras hojas se ve como referencia
   (tenue en pantalla, normal en el PDF y al imprimir) y ahí no se toca: al tocarla avisa de qué hoja viene y ofrece ir a ella.
   En el plano se guarda solo o.sh = [ids de las hojas donde también se ve]. No viaja con Duplicar, con una hoja copiada ni con un machote. */
var HSH_KEYS=["syms","txts","objs"];
function hshMulti(){return!!(S.hojas&&S.hojas.length>1)}
/* la pieza de otra hoja, puesta en la escala de esta (si las hojas tienen escala distinta) */
function hshPlace(o,k){
  if(k===1)return o;
  var c=shallow(o);
  c.x=o.x*k;c.y=o.y*k;
  if(o.w>0)c.w=o.w*k;
  if(o.h>0)c.h=o.h*k;
  return c;
}
/* las piezas de las otras hojas que se ven en esta: {syms, txts, objs, from: id de la pieza → número de hoja} */
function hshVisitors(){
  var out={syms:[],txts:[],objs:[],from:{}};
  if(!hshMulti())return out;
  var me=curHojaId(),ppm=S.ppm>0?S.ppm:1;
  hojaViews().forEach(function(v){
    if(v.act)return;
    var k=v.ppm>0?ppm/v.ppm:1;
    HSH_KEYS.forEach(function(key){
      (v[key]||[]).forEach(function(o){
        if(!o.sh||o.sh.indexOf(me)<0)return;
        if(key==="txts"&&o.ch)return;       // el título, el subtítulo y las notas de cada hoja son de esa hoja
        out[key].push(hshPlace(o,k));out.from[o.id]=v.i;
      });
    });
  });
  return out;
}
/* huella de lo compartido (cuál pieza, dónde está y con qué hojas): las hojas que se ven al lado (carrete) se vuelven a dibujar cuando cambia */
function hshSig(){
  if(mos.hk===mosGen&&mos.hs!==undefined)return mos.hs;
  var a=[];
  hojaViews().forEach(function(v){
    HSH_KEYS.forEach(function(key){
      (v[key]||[]).forEach(function(o){if(o.sh&&o.sh.length)a.push(v.id+":"+JSON.stringify(o))});
    });
  });
  mos.hk=mosGen;mos.hs=a.length?mosHash(a.join("|"))+":"+a.length:"";
  return mos.hs;
}
/* se llama desde drawPlan: lo de otras hojas va debajo de todo lo de esta hoja y respeta las capas (símbolos, textos, muebles) */
function hshDraw(g,screen,refs,layer,each){
  var V=hshVisitors();
  if(!V.syms.length&&!V.txts.length&&!V.objs.length)return;
  function host(gl){return el(gl,"g",screen?{opacity:.5}:{})}
  var gl,ss=V.syms.filter(function(s){return symLay(s.t)==="sym"}),sb=V.syms.filter(function(s){return symLay(s.t)==="box"});
  function sym(q,s){
    symDraw(q,s,refs,screen);
    var w=q.lastChild;if(w&&w.removeAttribute)w.removeAttribute("data-sy");    // el mismo id no puede estar dos veces en el dibujo
  }
  if(V.objs.length){gl=layer("obj");if(gl)each(host(gl),"shobj",V.objs,function(q,o){srand(hashStr(o.id));drawObj(q,o)})}
  if(V.txts.length){gl=layer("txt");if(gl)each(host(gl),"shtxt",V.txts,function(q,t){drawText(q,t)})}
  if(ss.length){gl=layer("sym");if(gl)each(host(gl),"shsym",ss,sym)}
  if(sb.length){gl=layer("box");if(gl)each(host(gl),"shbox",sb,sym)}
}
/* ¿se tocó una pieza de otra hoja? (solo las que se ven) */
function hshHit(p){
  if(!hshMulti())return null;
  var V=hshVisitors(),k=view.k,best=null,bd=1e9,r=18/k;
  V.syms.forEach(function(s){
    if(!objOn("sym",s,true))return;
    var d=Math.hypot(p.x-s.x,p.y-s.y);
    if(d<=r&&d<bd){bd=d;best={kind:"sym",o:s}}
  });
  if(!best)V.txts.forEach(function(t){if(!best&&objOn("txt",t,true)&&hitTxt(t,p,4/k))best={kind:"txt",o:t}});
  if(!best)V.objs.forEach(function(o){if(!best&&objOn("obj",o,true)&&obHit(o,p,2/k))best={kind:"obj",o:o}});
  if(!best)return null;
  var i=V.from[best.o.id];
  return{kind:best.kind,id:best.o.id,hoja:i,name:S.hojas[i].n};
}
function hshTap(hit){
  toast("Esa pieza viene de «"+hit.name+"»: ahí se mueve o se borra.","Ir",function(){
    if(goHoja(hit.hoja))selectObj({kind:hit.kind,id:hit.id});
  });
}
/* ---------- elegir en qué otras hojas se ve lo elegido ---------- */
function hshItems(){
  var r=[];
  if(ms)msObjs().forEach(function(x){if(x.kind==="sym"||x.kind==="txt")r.push(x)});
  else if(sel&&(sel.kind==="sym"||sel.kind==="txt"||sel.kind==="obj")){var o=selObj();if(o)r.push({kind:sel.kind,id:sel.id,o:o})}
  return r;
}
function hshCount(it){
  var ids={};
  it.forEach(function(x){(x.o.sh||[]).forEach(function(id){ids[id]=1})});
  return Object.keys(ids).length;
}
function hshSet(it,hid,val){
  it.forEach(function(x){
    var o=x.o,a=(o.sh||[]).filter(function(id){return id!==hid});
    if(val)a.push(hid);
    if(a.length)o.sh=a;else delete o.sh;
  });
  commit();render();renderInsp();
}
function hshDlg(){
  var it=hshItems();
  if(!it.length||!hshMulti())return;
  var d=$("dlg");d.textContent="";
  var rows=[];
  S.hojas.forEach(function(H,i){
    if(i===S.cur)return;
    var n=0;it.forEach(function(x){if(x.o.sh&&x.o.sh.indexOf(H.id)>=0)n++});
    var on=n===it.length;
    rows.push(mkTog(H.n,on,function(){hshSet(it,H.id,!on);hshDlg()},"Mostrar también en "+H.n,""));
  });
  d.appendChild(h("div",{class:"box"},[
    h("h3",{text:it.length===1?"Verla en otras hojas":"Verlas en otras hojas"}),
    h("p",{text:"La pieza sigue siendo una sola: no se cuenta doble en la lista ni en los circuitos. En las otras hojas se ve como referencia (tenue en pantalla, normal en el PDF) y se mueve o se borra solo en su hoja."}),
    h("div",{class:"vrow hshrows"},rows),
    h("div",{class:"acts"},[mkBtn("Listo","on",function(){d.hidden=true})])
  ]));
  d.hidden=false;
}
/* el botón de la tarjeta: solo sale si el plano tiene más de una hoja */
function hshBtn(box){
  if(!hshMulti())return;
  var it=hshItems();if(!it.length)return;
  var n=hshCount(it);
  box.appendChild(mkBtn(n?"En otras hojas · "+n:"En otras hojas",n?"on":"",hshDlg,"Mostrar esta pieza también en otras hojas"));
}
/* las copias (duplicar, hoja copiada, machote) no comparten: empiezan solo en su hoja */
function hshStrip(o){if(o&&o.sh!==undefined)delete o.sh;return o}
/* limpieza al abrir y en cada cambio: solo valen hojas que existen, distintas de la propia y sin repetir */
function cleanShIn(st){
  var hs=Array.isArray(st.hojas)?st.hojas:null,ids={};
  if(hs)hs.forEach(function(H){if(H&&typeof H.id==="string")ids[H.id]=1});
  [st].concat(hs||[]).forEach(function(c){
    if(!c||typeof c!=="object")return;
    var own=c===st?(hs&&hs[st.cur]?hs[st.cur].id:""):(c.id||"");
    HSH_KEYS.forEach(function(k){
      (Array.isArray(c[k])?c[k]:[]).forEach(function(o){
        if(!o||typeof o!=="object"||o.sh===undefined)return;
        var a=[];
        if(hs&&Array.isArray(o.sh))o.sh.forEach(function(id){if(typeof id==="string"&&id!==own&&ids[id]&&a.indexOf(id)<0)a.push(id)});
        if(a.length)o.sh=a;else delete o.sh;
      });
    });
  });
}
