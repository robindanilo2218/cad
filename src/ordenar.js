/* ================= CAJAS DE REGISTRO EN EL RECORRIDO Y «ORDENAR TOCANDO» =================
   1) Una caja de registro (o de paso) que pones a mano entra sola al recorrido del circuito cuyo tubo le pasa cerca: el tubo llega a ella y de ella
      siguen las salidas que le quedan a mano. No cuenta como salida ni como carga. S.tr[caja].x = 1: la quitaste del recorrido.
   2) «Ordenar tocando»: tocas las cajas en el orden en que va el cable; cada una sale de la anterior (S.tr[caja].f). Tocar una ya numerada
      (o el tablero) abre una rama desde ahí. Cada toque se guarda, así «Atrás» y «Quitar último» lo deshacen. */
var CAJA_CERCA=2;                 // m: hasta dónde del tubo una caja puesta a mano se une sola
/* distancia (m) de una caja al tubo de un circuito */
function cajaDist(u,j){
  var best=1e9,q={x:j.px,y:j.py};
  u.edges.forEach(function(e){var n=recNear(recPath(e.a,e.b),q);if(n&&n.d/j.ppm<best)best=n.d/j.ppm});
  return best;
}
/* distancia (m) a la salida más próxima del circuito: decide cuando dos tubos van por el mismo sitio */
function cajaSalida(u,j){
  var best=1e9;
  u.todos.forEach(function(q){if(q.paso)return;var d=Math.hypot(q.px-j.px,q.py-j.py)/j.ppm;if(d<best)best=d});
  return best;
}
/* con las rutas de las salidas ya hechas, se meten las cajas: primero las que fijaste o enlazaste a mano; después, por cercanía, de la más cercana a la más lejana */
function recCajas(R,P,pend,views,refs){
  var TR=S.tr||{},PIN=S.cc||{},libres=[],donde={};
  views.forEach(function(v){v.syms.forEach(function(s){
    if(s.on===0||!LAYBOX[s.t]||(TR[s.id]&&TR[s.id].x))return;
    var q=recLoad(s,v,refs);q.paso=1;libres.push(q);
  })});
  if(!libres.length)return;
  pend.forEach(function(u){u.todos.forEach(function(q){donde[q.id]=u})});
  function meter(j,u){
    u.boxes.push(j);donde[j.id]=u;R.cOf[j.id]=u.n;
    u.edges=recRoute(u.root,u.boxes,u.leaves);
    u.edges.forEach(function(e){
      e.on=u.n;
      if(e.a.t==="reg"||e.b.t==="reg"){e.ln=1;e.v="s"}      // el registro de concreto está en el suelo: su tubo va por el piso
    });
    u.todos=u.boxes.concat(u.leaves.map(function(l){return l.sw}));
    libres.splice(libres.indexOf(j),1);
  }
  /* la caja de la que sale otra cosa, o que sale de algo, va al circuito de eso */
  function enlazado(j){
    var k,u=null,f=TR[j.id]&&TR[j.id].f;
    for(k in TR)if(TR[k].f===j.id&&donde[k]&&donde[k].h===j.h){u=donde[k];break}
    if(!u&&f&&f!=="p"&&donde[f]&&donde[f].h===j.h)u=donde[f];
    return u;
  }
  libres.slice().forEach(function(j){
    var tag=PIN[j.id],u=tag&&pend.filter(function(q){return q.ov&&q.ov.tag===tag&&q.h===j.h})[0];
    if(u)meter(j,u);
  });
  var g=0,i,hit,best;
  while(libres.length&&g++<200){
    hit=null;
    for(i=0;i<libres.length&&!hit;i++){var u0=enlazado(libres[i]);if(u0)hit={j:libres[i],u:u0}}
    if(!hit){
      best=null;
      libres.forEach(function(j){pend.forEach(function(u){
        if(u.h!==j.h)return;
        var d=cajaDist(u,j)+(u.kind==="ded"?.5:0);      // a un circuito aparte (AC, ducha…) solo si está claramente más cerca
        if(d>CAJA_CERCA)return;
        var p=d+.15*cajaSalida(u,j);                     // con dos tubos igual de cerca, gana el de la salida más próxima
        if(!best||p<best.p)best={p:p,j:j,u:u};
      })});
      hit=best;
    }
    if(!hit)break;
    meter(hit.j,hit.u);
  }
}

/* ---------- «Caja de registro: Auto · Sí · No» de cada luminaria (s.rg: "" = sola en tramos largos, "s" = sí, "n" = nunca) ----------
   Con «Sí», el tubo de otro circuito que pasa a CAJA_CERCA o menos entra y sale por su caja. Va después de los tramos puestos a mano, partiendo en
   dos el tramo más cercano: así nunca queda un tubo que no lleva a ninguna parte. El circuito de la luminaria no cambia. */
function recLuzReg(R,P,pend,views,refs){
  views.forEach(function(v){v.syms.forEach(function(s){
    if(s.on===0||s.rg!=="s"||recKind(s.t)!=="luz")return;
    var L=recLoad(s,v,refs),best=null;L.paso=1;L.luzreg=1;
    pend.forEach(function(u){
      if(u.h!==L.h||u.n===R.cOf[L.id]||(P.piso&&u.kind!=="luz"))return;
      u.edges.forEach(function(e){
        /* solo sus propios tubos por el techo: no los que van por pared o piso, ni los que comparte, ni la bajada a un interruptor */
        if(e.sh||e.fu||e.leaf||e.w||(e.ln&&e.v&&e.v!=="t")||(e.src&&e.src!==e)||(e.rn&&e.rn.length))return;
        var d=cajaDist({edges:[e]},L)+(u.kind==="ded"?.5:0);
        if(d>CAJA_CERCA)return;
        var p=d+.15*Math.min(Math.hypot(e.a.px-L.px,e.a.py-L.py),Math.hypot(e.b.px-L.px,e.b.py-L.py))/L.ppm;
        if(!best||p<best.p)best={p:p,u:u,e:e};
      });
    });
    if(!best)return;
    var u=best.u,e=best.e;
    function parte(a,b){return{a:a,b:b,leaf:false,ln:e.ln,v:e.v,z:e.z,on:u.n}}
    u.edges.splice(u.edges.indexOf(e),1,parte(e.a,L),parte(L,e.b));
    u.boxes.push(L);u.todos=u.todos.concat([L]);
    var en=R.reg.luz[L.id]||(R.reg.luz[L.id]={ref:L.ref,cs:[]});en.cs.push("C"+u.n);
  })});
}
/* los circuitos que pasan por la caja de una luminaria sin ser el suyo */
function luzRegDe(R,id){return R.circuits.filter(function(c){return c.pasan.indexOf(id)>=0})}
/* la fila de la tarjeta (y del cuadro «Circuito») */
function luzRegRow(o,redo){
  if(o.on===0||recKind(o.t)!=="luz")return null;
  var R=recResult();if(!R.ok)return null;
  var cur=o.rg||"",cs=luzRegDe(R,o.id),box=h("div",{class:"luzrg"});
  box.appendChild(mkSeg("Caja de registro",[["","Auto","Solo si un tramo largo necesita dónde jalar el cable"],["s","Sí","El tubo que pase cerca entra y sale por esta caja"],["n","No","Ningún otro tubo pasa por esta caja"]],cur,function(v){
    var s=symById(o.id);if(!s)return;
    if(v)s.rg=v;else delete s.rg;
    commit();redo();render();
  }));
  box.appendChild(h("p",{class:"fine",text:cur==="n"?"Ningún otro tubo ni tramo largo usa esta caja.":
    cs.length?"Por esta caja también pasa: "+cs.map(function(c){return c.name+" "+c.label}).join(", ")+".":
    cur==="s"?"No hay otro tubo por el techo a "+CAJA_CERCA+" m: queda para los tramos largos.":"Se usa sola si un tramo largo necesita dónde jalar el cable."}));
  return box;
}

/* quitar una caja del recorrido (lo que salía de ella vuelve a ser automático) o volverla a unir */
function cajaFuera(id,fuera){
  if(fuera){
    Object.keys(S.tr||{}).forEach(function(k){if(S.tr&&S.tr[k]&&S.tr[k].f===id)trMerge(k,{f:null,v:null,z:null})});
    if(S.cc)delete S.cc[id];
    trMerge(id,{f:null,v:null,z:null,o:null,x:1});
  }else trMerge(id,{x:null});
  commit();renderInsp();render();
}
/* la página «Recorrido» de una caja que no está en ningún circuito */
function ordCajaBox(o){
  var R=o.on!==0&&LAYBOX[o.t]?recResult():null;
  if(!R||!R.ok||R.cOf[o.id])return null;
  var x=!!(S.tr&&S.tr[o.id]&&S.tr[o.id].x),box=h("div",{class:"tjr"});
  box.appendChild(h("div",{class:"tjr1"},[h("b",{text:"Fuera del recorrido"})]));
  box.appendChild(h("div",{class:"tjr2",text:x?"La quitaste del recorrido.":"No hay tubo a menos de "+CAJA_CERCA+" m. En una luz o toma de su circuito toca «Ordenar tocando» y luego esta caja."}));
  if(x)box.appendChild(h("div",{class:"tbr"},[mkBtn("Unir al recorrido","",function(){cajaFuera(o.id,false)},"Que vuelva a entrar sola al tubo más cercano")]));
  return box;
}

/* ---------- el modo «Ordenar tocando» ---------- */
var ORD_CLASE={luz:"luces",toma:"tomas",ded:"equipos aparte"};
function ordModo(){return(alignMode&&alignMode.orden)||null}
function ordCirc(){var m=ordModo();return m?circOf(m.key):null}
function ordStart(id){
  var c=circOf(id);
  if(!c){toast("Esta pieza no tiene circuito todavía: pon el tablero en el plano");return}
  if(S.hojas&&c.h!==S.cur)goHoja(c.h);
  setTool("select");                       // cierra cualquier otro modo
  sel=null;ms=null;
  if(LAY.hide.rec){LAY.hide.rec=0;layersChanged()}
  alignMode={orden:{key:c.ids[0],seq:[],cur:"p"}};
  renderInsp();render();
}
function ordFin(){alignMode=null;renderInsp();render()}
/* lo que ya no coincide con lo guardado (se usó «Atrás», se borró una pieza) sale de la cuenta */
function ordLimpia(m){
  m.seq=m.seq.filter(function(e){var t=S.tr&&S.tr[e.id];return!!(t&&t.f===e.from&&symById(e.id))});
  if(m.cur!=="p"&&!m.seq.some(function(e){return e.id===m.cur}))m.cur=m.seq.length?m.seq[m.seq.length-1].id:"p";
}
function ordDesde(m){return m.cur==="p"?"el tablero":(computeRefs()[m.cur]||"la caja")}
function ordTap(p){
  var m=ordModo(),c=ordCirc();
  if(!c){ordFin();return}
  ordLimpia(m);
  var hit=pickObj(p,true),o=hit&&hit.kind==="sym"?symById(hit.id):null;
  if(!o||o.on===0){toast("Toca una caja del plano");return}
  if(o.t==="tab"){
    if(o.id!==c.pid){toast("Ese es otro tablero: este circuito sale de "+c.panel);return}
    m.cur="p";toast("Lo siguiente sale del tablero");renderInsp();render();return;
  }
  var paso=!!LAYBOX[o.t],k=circKind(o.t);
  if(!paso&&!k){toast("Toca una luz, toma, interruptor, equipo o caja de registro");return}
  if(m.seq.some(function(e){return e.id===o.id})){
    m.cur=o.id;toast("Lo siguiente sale de "+ordDesde(m));renderInsp();render();return;
  }
  if(!paso&&k!==c.kind){toast("Esa pieza es de "+ORD_CLASE[k]+": no se mezcla con "+ORD_CLASE[c.kind]+" en el mismo circuito");return}
  var antes={tr:S.tr?JSON.stringify(S.tr):"",cc:S.cc?JSON.stringify(S.cc):""};
  var tag=circFix(c);                                  // al ordenarlo a mano el circuito queda fijo: ya no se reparte solo
  circPin(paso?[o.id]:circExpand([o.id]),tag);
  trMerge(o.id,{f:m.cur,x:null});
  var av=recResult().tr.avisos[o.id];
  if(av){
    if(antes.tr)S.tr=JSON.parse(antes.tr);else delete S.tr;
    if(antes.cc)S.cc=JSON.parse(antes.cc);else delete S.cc;
    toast(av);return;
  }
  commit();
  m.seq.push({id:o.id,from:m.cur});m.cur=o.id;
  renderInsp();render();
}
function ordQuitar(){
  var m=ordModo();if(!m)return;
  ordLimpia(m);
  var e=m.seq.pop();
  if(!e){toast("Todavía no has tocado ninguna");return}
  var am=alignMode;undo();alignMode=am;
  m.cur=e.from;
  renderInsp();render();
}
/* el circuito vuelve a elegir solo de dónde sale cada caja (las piezas se quedan en él) */
function ordAuto(){
  var m=ordModo(),c=ordCirc();if(!c)return;
  c.ids.forEach(function(id){if(S.tr&&S.tr[id]&&S.tr[id].f)trMerge(id,{f:null,v:null,z:null})});
  m.seq=[];m.cur="p";commit();
  toast("Orden automático");renderInsp();render();
}
function ordInsp(box){
  var m=ordModo(),c=ordCirc();
  if(!c){alignMode=null;box.hidden=true;return}
  ordLimpia(m);
  box.appendChild(h("div",{class:"alt",text:c.name+" · "+c.label+": toca en orden. La siguiente sale de "+ordDesde(m)+"."}));
  box.appendChild(h("p",{class:"fine",text:"Para abrir una rama, toca una ya numerada o el tablero."}));
  box.appendChild(h("div",{class:"tbr"},[mkBtn("Quitar último","",ordQuitar,"Deshacer el último toque"),
    mkBtn("Automático","",ordAuto,"Que el circuito vuelva a elegir solo el orden"),mkBtn("Listo","on",ordFin)]));
}
/* los números sobre el plano y el aro en la caja de donde sale la siguiente */
function drawOrden(g){
  var m=ordModo();if(!m)return;
  var c=ordCirc();if(!c)return;
  ordLimpia(m);
  var z=1/view.k,cur=m.cur==="p"?symById(c.pid):symById(m.cur);
  if(cur)el(g,"circle",{cx:cur.x,cy:cur.y,r:Math.max(symHalf(cur)+10*z,15*z),fill:"none",stroke:c.col,"stroke-width":2.6*z,"stroke-dasharray":(5*z)+" "+(4*z)});
  m.seq.forEach(function(e,i){
    var s=symById(e.id);if(!s)return;
    var x=s.x+symHalf(s)+6*z,y=s.y-symHalf(s)-6*z;
    el(g,"circle",{cx:x,cy:y,r:11*z,fill:c.col,stroke:"#fff","stroke-width":1.5*z});
    var t=el(g,"text",{x:x,y:y+4.5*z,"text-anchor":"middle",style:"fill:#fff","font-size":13*z,"font-weight":"700","class":"ordn"});t.textContent=String(i+1);
  });
}
