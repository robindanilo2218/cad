/* ================= ENTRE NIVELES =================
   Cómo se unen los pisos: la luz sale del tablero y sube por su tubo; el agua sube por las subidas y el drenaje baja por las
   bajantes. La misma subida se reconoce porque está en el mismo lugar en dos niveles (o porque se ve en ellos con «En otras
   hojas»). Aquí se ve todo junto, qué falta y cuántos metros van entre pisos (también en la Lista).
   El piso de abajo es la primera hoja que es un nivel; las hojas de detalle no cuentan. */
var NIV_T={
  "h-subida-fria":{k:"af",d:.75,n:"Agua fría",corto:"Fría",nom:"subida de agua fría",c:"#2563eb"},
  "h-subida-caliente":{k:"ac",d:.75,n:"Agua caliente",corto:"Caliente",nom:"subida de agua caliente",c:"#dc2626"},
  "h-bajante-negras":{k:"ds",d:4,n:"Aguas negras",corto:"Negras",nom:"bajante de drenaje",c:"#8a5a2b"},
  "h-bajante-pluvial":{k:"dp",d:3,n:"Pluvial",corto:"Pluvial",nom:"bajante pluvial",c:"#15803d",techo:1},
  "h-ventilacion":{k:"ds",d:2,n:"Ventilación",corto:"Vent.",nom:"ventilación",c:"#6b7280",techo:1}};
var NIV_ORDEN=["h-subida-fria","h-subida-caliente","h-bajante-negras","h-bajante-pluvial","h-ventilacion"];
/* qué pide cada mueble: f = agua fría, c = caliente, d = drenaje */
var NIV_PIDE={inod:"fd",bide:"fcd",urin:"fd",lava:"fcd",lava2:"fcd",vanity:"fcd",duch:"fcd",duchesq:"fcd",tina:"fcd",tinaov:"fcd",tinaesq:"fcd",fre:"fcd",lavaplat:"cd",lav:"fd",torre:"fd",pila:"fd",pila2:"fd"};
/* de piso a piso, igual que en el recorrido eléctrico: el alto del techo más la losa (25 cm, o la que se haya puesto en «Gradas y vano») */
function losaAlta(){var g=S.par&&S.par.gr;return g&&g.losa>0?g.losa:.25}
function pisoAlto(){var p=S.par||{},ht=p.ht>0?p.ht:2.6;return Math.round((clamp(ht,2,6)+losaAlta())*1000)/1000}
/* el piso (0 = el de abajo) de la hoja i, sin contar las de detalle; el sótano va abajo aunque su hoja esté al final */
function nivPos(i){var L=grPisos(),k,n=0;for(k=0;k<L.length;k++)if(L[k].i===i)return k;for(k=0;k<i;k++)if(!(S.hojas&&S.hojas[k]&&S.hojas[k].det))n++;return n}
/* el piso a nivel de calle: el primero que no es sótano */
function nivBase(){var L=grPisos(),k=0;while(k<L.length-1&&CASA_SOT.test(L[k].n||""))k++;return k}
function nivPpm(v){return v.ppm>0?v.ppm:S.ppm}
/* las subidas y bajantes de toda la casa: [{t, x, y (m), en:[pisos donde está dibujada], pisos (cuántos recorre), m}] */
function nivSubidas(){
  var L=grPisos(),out=[];
  function pon(t,x,y,p){
    var i,g;
    for(i=0;i<out.length;i++){g=out[i];if(g.t===t&&Math.hypot(g.x-x,g.y-y)<=.6){if(g.en.indexOf(p)<0)g.en.push(p);return}}
    out.push({t:t,x:x,y:y,en:[p]});
  }
  L.forEach(function(v,p){
    var ppm=nivPpm(v);
    (v.objs||[]).forEach(function(o){
      if(!NIV_T[o.t])return;
      pon(o.t,o.x/ppm,o.y/ppm,p);
      (o.sh||[]).forEach(function(id){L.forEach(function(w,q){if(w.id===id)pon(o.t,o.x/ppm,o.y/ppm,q)})});
    });
  });
  var H=pisoAlto(),g0=nivBase();
  out.forEach(function(g){
    g.en.sort(function(a,b){return a-b});
    g.pisos=(NIV_T[g.t].techo?L.length:g.en[g.en.length-1])-Math.min(g0,g.en[0]);     // desde la calle; la pluvial y la ventilación, hasta el techo
    g.m=Math.round(g.pisos*H*100)/100;
  });
  out.sort(function(a,b){return NIV_ORDEN.indexOf(a.t)-NIV_ORDEN.indexOf(b.t)||a.x-b.x||a.y-b.y});
  return out;
}
/* lo que falta para que los pisos queden unidos: [{t (qué poner), p (piso), txt, suave}] */
function nivFaltas(){
  var L=grPisos(),G=nivSubidas(),out=[],cal=-1,g0=nivBase();
  function llega(t,p){return G.some(function(g){return g.t===t&&g.en[g.en.length-1]>=p})}
  L.forEach(function(v,p){if(cal<0&&(v.objs||[]).some(function(o){return o.t==="h-calentador"}))cal=p});
  L.forEach(function(v,p){
    if(p<=g0)return;                               // el nivel de calle y el sótano se conectan por el suelo
    var n={f:0,c:0,d:0};
    (v.objs||[]).forEach(function(o){var q=NIV_PIDE[o.t]||"",j;for(j=0;j<q.length;j++)n[q.charAt(j)]++});
    function cuantos(k){return" ("+k+(k===1?" mueble la pide)":" muebles la piden)")}
    if(n.f&&!llega("h-subida-fria",p))out.push({t:"h-subida-fria",p:p,txt:v.n+": falta la subida de agua fría"+cuantos(n.f)});
    if(n.d&&!llega("h-bajante-negras",p))out.push({t:"h-bajante-negras",p:p,txt:v.n+": falta la bajante de drenaje"+cuantos(n.d)});
    if(n.c&&cal>=0&&cal<p&&!llega("h-subida-caliente",p))out.push({t:"h-subida-caliente",p:p,txt:v.n+": el calentador está abajo y falta la subida de agua caliente"});
  });
  var wc=-1;L.forEach(function(v,p){if((v.objs||[]).some(function(o){return o.t==="inod"}))wc=p});
  if(wc>=0&&!G.some(function(g){return g.t==="h-ventilacion"}))out.push({t:"h-ventilacion",p:wc,suave:1,txt:"Conviene una ventilación junto al inodoro (sube hasta el techo)"});
  var hayTab=L.some(function(v){return v.syms.some(function(s){return s.t==="tab"&&s.on!==0})});
  if(!hayTab&&L.some(function(v){return v.syms.some(function(s){var k=recKind(s.t);return s.on!==0&&k&&k!=="tab"})}))
    out.push({t:"tab",p:g0,txt:"Falta el tablero: de él sube la luz a los demás pisos"});
  return out;
}
/* la luz de cada piso: puntos, tableros y circuitos que suben desde otro piso */
function nivLuz(){
  var L=grPisos(),R=null;
  try{R=recResult()}catch(_){R=null}
  return L.map(function(v,p){
    var o={pts:0,tab:0,sube:[],de:-1};
    v.syms.forEach(function(s){if(s.on===0)return;var k=recKind(s.t);if(k==="tab")o.tab++;else if(k)o.pts++});
    (R&&R.circuits||[]).forEach(function(c){
      if(nivPos(c.h)!==p||!c.root||!c.root.remote)return;
      var q=nivPos(c.root.ph);if(q!==p){o.sube.push(c.name);o.de=q}
    });
    return o;
  });
}
/* dónde poner una subida: la que ya hay de ese tipo o junto al mueble que la pide, pegada a la pared más cercana */
function nivLugar(t,p){
  var L=grPisos(),g=nivSubidas().filter(function(q){return q.t===t})[0],pide={"h-subida-fria":"f","h-subida-caliente":"c","h-bajante-negras":"d","h-ventilacion":"d"}[t];
  if(g)return{x:g.x,y:g.y};
  var v=L[p];if(!v)return null;
  var o=null;
  (v.objs||[]).forEach(function(q){if(!o&&(NIV_PIDE[q.t]||"").indexOf(pide)>=0&&(t!=="h-ventilacion"||q.t==="inod"))o=q});
  if(!o)return null;
  var ppm=nivPpm(v),x=o.x,y=o.y;
  detEn(v.i,function(){
    var best=1e9;
    S.walls.forEach(function(w){
      var gm=wallGeom(w);if(!gm||gm.L<1)return;
      var s=clamp((o.x-gm.A.x)*gm.ux+(o.y-gm.A.y)*gm.uy,0,gm.L),px=gm.A.x+gm.ux*s,py=gm.A.y+gm.uy*s,d=Math.hypot(o.x-px,o.y-py);
      if(d<best){best=d;var k=d>.01?(cotaHalf()+.07*S.ppm)/d:0;x=px+(o.x-px)*k;y=py+(o.y-py)*k}
    });
  });
  /* un poco al lado, para que no quede tapada por el mueble; cada tipo en su sitio, para que no queden encimadas */
  var paso=(Math.max(0,["h-bajante-negras","h-ventilacion","h-subida-fria","h-subida-caliente"].indexOf(t))*.17+.12)*ppm;
  if(Math.abs(y-o.y)>=Math.abs(x-o.x))x+=(o.w||0)/2+paso;else y+=(o.h||0)/2+paso;
  return{x:x/ppm,y:y/ppm};
}
/* pone la subida en el piso que la pide y en los de abajo (o hasta el techo si es ventilación), en el mismo lugar */
function nivPoner(t,p){
  var L=grPisos(),pos=nivLugar(t,p),d=obT(t),n=0,k;
  if(!pos||!d)return 0;
  var hasta=NIV_T[t].techo?L.length-1:p;
  for(k=Math.min(nivBase(),p);k<=hasta;k++){
    var v=L[k],ppm=nivPpm(v),arr;
    if((v.objs||[]).some(function(o){return o.t===t&&Math.hypot(o.x/ppm-pos.x,o.y/ppm-pos.y)<=.6}))continue;
    if(!S.hojas||v.i===S.cur){S.objs=S.objs||[];arr=S.objs}else{S.hojas[v.i].objs=S.hojas[v.i].objs||[];arr=S.hojas[v.i].objs}
    arr.push({id:newId("o"),t:t,x:r1(pos.x*ppm),y:r1(pos.y*ppm),w:r1(d.w*ppm),h:r1(d.h*ppm)});n++;
  }
  if(n){if(UD[t])simPlan(t);commit()}
  return n;
}
/* el dibujo de los pisos, de abajo hacia arriba, con sus subidas */
function nivDibujo(w){
  var L=grPisos(),G=nivSubidas(),luz=nivLuz(),N=L.length,rh=46,top=34,left=Math.min(96,w*.27),H=top+N*rh+26;
  var sv=el(null,"svg",{viewBox:"0 0 "+w+" "+H,width:"100%","class":"nivsv",role:"img","aria-label":"Los pisos y lo que sube o baja entre ellos"});
  function y(p){return top+(N-1-p)*rh+rh/2}
  var g0=nivBase();
  var cols=[{n:"Luz",c:"#c8102e",luz:1}];
  NIV_ORDEN.forEach(function(t){if(G.some(function(g){return g.t===t}))cols.push({n:NIV_T[t].corto,c:NIV_T[t].c,t:t})});
  var cw=(w-left-8)/cols.length;
  /* el techo y las losas */
  el(sv,"path",{d:"M"+f1(left-6)+" "+f1(top)+"L"+f1(left+(w-left)/2)+" "+f1(6)+"L"+f1(w-4)+" "+f1(top),fill:"none",stroke:"#667089","stroke-width":1.5});
  L.forEach(function(v,p){
    var yy=top+(N-p)*rh;
    el(sv,"line",{x1:f1(left-6),x2:f1(w-4),y1:f1(yy),y2:f1(yy),stroke:"#667089","stroke-width":p===g0?2.4:1.2});
    var nm=v.n.length>13?v.n.slice(0,12)+"…":v.n;
    el(sv,"text",{x:4,y:f1(y(p)+4),"font-size":13,fill:INK,"font-weight":600},nm);
  });
  el(sv,"line",{x1:f1(left-6),x2:f1(left-6),y1:f1(top),y2:f1(top+N*rh),stroke:"#667089","stroke-width":1.2});
  el(sv,"line",{x1:f1(w-4),x2:f1(w-4),y1:f1(top),y2:f1(top+N*rh),stroke:"#667089","stroke-width":1.2});
  cols.forEach(function(C,j){
    var cx=left+cw*j+cw/2;
    el(sv,"text",{x:f1(cx),y:f1(H-8),"font-size":11.5,"text-anchor":"middle",fill:C.c},C.n);
    if(C.luz){
      var pt=-1;luz.forEach(function(q,p){if(q.tab&&pt<0)pt=p});
      if(pt>=0){
        var lo=pt,hi=pt;luz.forEach(function(q,p){if(q.sube.length){lo=Math.min(lo,p);hi=Math.max(hi,p)}});
        if(hi>lo)el(sv,"line",{x1:f1(cx),x2:f1(cx),y1:f1(y(hi)),y2:f1(y(lo)),stroke:C.c,"stroke-width":2.5});
        el(sv,"rect",{x:f1(cx-9),y:f1(y(pt)-9),width:18,height:18,rx:3,fill:C.c});
        el(sv,"text",{x:f1(cx),y:f1(y(pt)+4.5),"font-size":12,"text-anchor":"middle",fill:"#fff","font-weight":700},"T");
      }
      luz.forEach(function(q,p){
        if(q.tab)return;
        if(q.pts){
          el(sv,"circle",{cx:f1(cx),cy:f1(y(p)),r:6,fill:q.sube.length?C.c:"#fff",stroke:C.c,"stroke-width":2});
          el(sv,"text",{x:f1(cx+10),y:f1(y(p)+4),"font-size":11,fill:C.c},q.pts);
        }
      });
      return;
    }
    G.filter(function(g){return g.t===C.t}).forEach(function(g,k){
      var x=cx+(k-(G.filter(function(q){return q.t===C.t}).length-1)/2)*9,techo=NIV_T[g.t].techo,a=y(Math.min(g0,g.en[0]))+rh/2-6,b=techo?top-8:y(g.en[g.en.length-1]);
      if(g.pisos>0)el(sv,"line",{x1:f1(x),x2:f1(x),y1:f1(a),y2:f1(b),stroke:C.c,"stroke-width":3,"stroke-linecap":"round"});
      g.en.forEach(function(p){el(sv,"circle",{cx:f1(x),cy:f1(y(p)),r:4.5,fill:C.c})});
    });
  });
  return sv;
}
/* la pantalla «Entre niveles» */
function openNiveles(){
  var d=$("dlg");d.textContent="";
  var box=h("div",{class:"box nivbox"},[h("h3",{text:"Entre niveles"})]);
  d.appendChild(box);d.hidden=false;
  var L=grPisos();
  function cerrar(){d.hidden=true}
  if(L.length<2){
    box.appendChild(h("p",{text:"Este plano tiene un solo nivel. Agrega otro con «+ Nivel» arriba del plano y aquí verás cómo se unen."}));
    box.appendChild(h("div",{class:"acts"},[mkBtn("Listo","on",cerrar)]));
    return;
  }
  box.appendChild(h("p",{class:"fine",text:"El sótano va abajo; los demás, en el orden de las hojas. Una subida es la misma si está en el mismo lugar en dos niveles."}));
  box.appendChild(nivDibujo(Math.min(420,Math.max(300,(window.innerWidth||390)-64))));
  var F=nivFaltas();
  if(F.length){
    box.appendChild(h("div",{class:"sec",text:"Falta"}));
    F.forEach(function(f){
      var kids=[h("span",{text:f.txt})];
      if(f.t!=="tab"&&nivLugar(f.t,f.p))kids.push(mkBtn("Ponerla","mini",function(){var n=nivPoner(f.t,f.p);openNiveles();if(n)toast("Puesta en "+n+(n===1?" nivel":" niveles")+". Muévela si queda mejor en otro lado.","Deshacer",undo)},"Poner la "+NIV_T[f.t].nom+" en el mismo lugar de cada piso"));
      box.appendChild(h("div",{class:"nivf"+(f.suave?" suave":"")},kids));
    });
  }else box.appendChild(h("div",{class:"nivf ok"},[h("span",{text:"Los pisos están unidos: no falta nada."})]));
  /* lo que sube y baja */
  var G=nivSubidas(),luz=nivLuz(),H=pisoAlto(),rows=[];
  luz.forEach(function(q,p){
    if(q.tab)rows.push([L[p].n+": tablero",q.tab>1?q.tab+" tableros":""]);
    if(q.sube.length)rows.push([L[p].n+": "+q.sube.length+(q.sube.length===1?" circuito "+(p<q.de?"baja":"sube"):" circuitos "+(p<q.de?"bajan":"suben"))+" desde "+L[q.de].n,lenTextM(Math.abs(p-q.de)*H)+" cada uno"]);
  });
  G.forEach(function(g){
    var T=NIV_T[g.t];
    rows.push([T.n+(T.techo?" (hasta el techo)":" (hasta "+L[g.en[g.en.length-1]].n+")"),g.m>0?lenTextM(g.m)+" · "+pipeDiaTxt(T.d):"en el piso de abajo"]);
  });
  if(rows.length){
    box.appendChild(h("div",{class:"sec",text:"Sube y baja"}));
    var tb=h("table",{class:"nivtb"});
    rows.forEach(function(r){tb.appendChild(h("tr",null,[h("td",{text:r[0]}),h("td",{class:"n",text:r[1]})]))});
    box.appendChild(tb);
  }
  box.appendChild(h("p",{class:"fine",text:"De piso a piso: "+lenTextM(H)+" (techo "+lenTextM(H-losaAlta())+" + losa "+lenTextM(losaAlta())+"). Los metros de subidas y bajantes van en la Lista."}));
  box.appendChild(h("div",{class:"sec",text:"Poner una en este nivel"}));
  var chips=h("div",{class:"acts l"});
  NIV_ORDEN.forEach(function(t){chips.appendChild(mkBtn(NIV_T[t].n,"",function(){
    cerrar();if(detAct())detIr();objArm(t);
  },"Tocar en el plano dónde va: "+NIV_T[t].nom))});
  box.appendChild(chips);
  box.appendChild(h("div",{class:"acts"},[mkBtn("Listo","on",cerrar)]));
}
