/* ================= PALETA DE PIEZAS (despiece) =================
   Abajo del editor del despiece hay una barra con los tipos de pieza: Caja, Interior, Frentes, Cajones y Otras. Se toca (o se desliza hacia
   arriba) un tipo y salen sus variantes con el tamaño en palabras; al tocar una se agrega al despiece ya puesta en el mueble (orientación y lugar,
   así las seis vistas la dibujan y la tornillería sale sola de donde se tocan las piezas), con su canto y su material, y se abre sola para editarla.
   Las medidas son fórmulas de an (ancho), fo (fondo), al (alto) y del espesor: si cambia el mueble, la pieza se acomoda.
   Los parámetros, materiales y herrajes que la pieza necesita (espesor, trasera, zócalo, holgura, puertas, cajones…) se agregan solos si faltan. */
var PAL_ST={g:"",t:0};            // el tipo abierto (no se pierde al rehacer la pestaña) y la hora del último deslizar
var PAL_G=[["caja","Caja"],["int","Interior"],["fre","Frentes"],["caj","Cajones"],["otr","Otras"]];
var PAL_IC={caja:"caja",int:"rep",fre:"pta",caj:"cajn",otr:"tab"};
/* parámetros que las piezas pueden pedir: [nombre, tipo, valor]; el orden de PAL_ORD es el orden en que se calculan */
var PAL_PAR={
  e:["Espesor del tablero","l","18"],ef:["Espesor de la trasera","l","3"],z:["Altura del zócalo","l","100"],
  h:["Holgura de puertas y frentes","l","3"],hp:["Alto de la puerta","l","al-h"],np:["Puertas","n","si(an>650,2,1)"],nr:["Repisas","n","2"],
  nc:["Cajones","n","3"],ec:["Espesor de la caja del cajón","l","15"],hc:["Alto de la caja del cajón","l","150"],
  cr:["Largo de la corredera","l","max(250,floor((fo-ef-40)/50)*50)"],hf:["Alto del frente del cajón","l","(al-(nc+1)*h)/nc"]
};
var PAL_ORD=["e","ef","z","h","hp","np","nr","nc","ec","hc","cr","hf"];
var PAL_MAT={mel:{k:"mel",n:"Melamina",h:[2440,1220]},mdf:{k:"mdf",n:"MDF del fondo",h:[2440,1220]},caja:{k:"caja",n:"Tablero de la caja del cajón",h:[2440,1220]}};
var PAL_BIS="si(hp<=900,2,si(hp<=1600,3,si(hp<=2000,4,5)))";    // bisagras por puerta según su alto
var PAL_GXD="h+i*((an-(np+1)*h)/np+h)";                          // la puerta i de np, repartidas con h de holgura
/* una pieza: nombre, cantidad, largo, ancho, espesor, material, cantos del largo, cantos del ancho, orientación y x, y, z (lugar dentro del mueble) */
function palP(n,q,l,a,e,m,cl,ca,o,x,y,z,ex){
  var p={n:n,q:q,l:l,a:a,e:e,m:m,cl:cl,ca:ca,o:o},k;
  if(x&&x!=="0")p.x=x;
  if(y&&y!=="0")p.y=y;
  if(z&&z!=="0")p.z=z;
  if(ex)for(k in ex)p[k]=ex[k];
  return p;
}
function palH(n,q,u){return{n:n,q:q,u:u||"pza"}}
var PAL_FR={ct:"g",bs:PAL_BIS,fr:1};
var PAL_T=[
  /* ---- caja ---- */
  {g:"caja",id:"cajaC",n:"Caja completa",s:"2 laterales, base, tapa y fondo",ic:"caja",pcs:[
    palP("Lateral","2","al","fo-ef","e","mel",1,0,"zyx","i*(an-e)","0","0"),
    palP("Base","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","0"),
    palP("Tapa","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","al-e"),
    palP("Fondo","1","al","an","ef","mdf",0,0,"zxy","0","fo-ef","0")]},
  {g:"caja",id:"lat",n:"Laterales",s:"2 · alto del mueble × fondo",ic:"lat",pcs:[palP("Lateral","2","al","fo-ef","e","mel",1,0,"zyx","i*(an-e)","0","0")]},
  {g:"caja",id:"latz",n:"Laterales sobre zócalo",s:"2 · alto menos el zócalo",ic:"latz",pcs:[palP("Lateral","2","al-z","fo-ef","e","mel",1,0,"zyx","i*(an-e)","0","z")]},
  {g:"caja",id:"base",n:"Base",s:"entre los laterales",ic:"base",pcs:[palP("Base","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","0")]},
  {g:"caja",id:"basez",n:"Base sobre zócalo",s:"entre los laterales, arriba del zócalo",ic:"base",pcs:[palP("Base","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","z")]},
  {g:"caja",id:"tapa",n:"Tapa",s:"entre los laterales, arriba",ic:"tapa",pcs:[palP("Tapa","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","al-e")]},
  {g:"caja",id:"div",n:"Divisor vertical",s:"en el centro, de la base a la tapa",ic:"div",pcs:[palP("Divisor","1","al-2*e","fo-ef","e","mel",1,0,"zyx","(an-e)/2","0","e")]},
  {g:"caja",id:"travf",n:"Travesaño del frente",s:"80 mm de ancho, arriba",ic:"trav",pcs:[palP("Travesaño del frente","1","an-2*e","80","e","mel",1,0,"xyz","e","0","al-e")]},
  {g:"caja",id:"travt",n:"Travesaño de atrás",s:"80 mm de ancho, arriba",ic:"trav",pcs:[palP("Travesaño de atrás","1","an-2*e","80","e","mel",0,0,"xyz","e","fo-ef-80","al-e")]},
  {g:"caja",id:"zoc",n:"Zócalo",s:"ancho del mueble × altura del zócalo",ic:"zoc",pcs:[palP("Zócalo","1","an","z","e","mel",1,0,"xzy","0","50","0")]},
  {g:"caja",id:"fondo",n:"Fondo (trasera)",s:"alto × ancho, de 3 mm",ic:"fondo",pcs:[palP("Fondo","1","al","an","ef","mdf",0,0,"zxy","0","fo-ef","0")]},
  /* ---- interior ---- */
  {g:"int",id:"repr",n:"Repisa regulable",s:"con juego, 20 mm atrás y soportes",ic:"rep",pcs:[palP("Repisa","1","an-2*e-2","fo-ef-20","e","mel",1,0,"xyz","e+1","20","(al-e)/2")],hw:[palH("Soportes de repisa","4")]},
  {g:"int",id:"repf",n:"Repisa fija",s:"ajustada entre los laterales",ic:"rep",pcs:[palP("Repisa fija","1","an-2*e","fo-ef","e","mel",1,0,"xyz","e","0","(al-e)/2")]},
  {g:"int",id:"rep2",n:"Repisas · 2",s:"repartidas a la misma distancia",ic:"repn",set:{nr:"2"},pcs:[palP("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0,"xyz","e+1","20","e+(i+1)*(al-2*e-nr*e)/(nr+1)+i*e")],hw:[palH("Soportes de repisa","nr*4")]},
  {g:"int",id:"rep3",n:"Repisas · 3",s:"repartidas a la misma distancia",ic:"repn",set:{nr:"3"},pcs:[palP("Repisa","nr","an-2*e-2","fo-ef-20","e","mel",1,0,"xyz","e+1","20","e+(i+1)*(al-2*e-nr*e)/(nr+1)+i*e")],hw:[palH("Soportes de repisa","nr*4")]},
  /* ---- frentes ---- */
  {g:"fre",id:"pta",n:"Puerta",s:"una, con bisagras y jaladera",ic:"pta",pcs:[palP("Puerta","1","hp","an-2*h","e","mel",2,2,"zxy","h","-e","h/2",PAL_FR)],hw:[palH("Bisagras",PAL_BIS),palH("Jaladeras","1")]},
  {g:"fre",id:"ptan",n:"Puertas",s:"1 o 2 según el ancho del mueble",ic:"ptan",pcs:[palP("Puerta","np","hp","(an-(np+1)*h)/np","e","mel",2,2,"zxy",PAL_GXD,"-e","h/2",PAL_FR)],hw:[palH("Bisagras","np*"+PAL_BIS),palH("Jaladeras","np")]},
  /* ---- cajones ---- */
  {g:"caj",id:"caj2",n:"Cajones · 2",s:"frente, caja y fondo de cada uno",ic:"cajn",set:{nc:"2"},pcs:null},
  {g:"caj",id:"caj3",n:"Cajones · 3",s:"frente, caja y fondo de cada uno",ic:"cajn",set:{nc:"3"},pcs:null},
  {g:"caj",id:"caj4",n:"Cajones · 4",s:"frente, caja y fondo de cada uno",ic:"cajn",set:{nc:"4"},pcs:null},
  {g:"caj",id:"fcaj",n:"Frente de cajón",s:"uno solo, de 150 mm de alto",ic:"fcaj",pcs:[palP("Frente de cajón","1","an-2*h","150","e","mel",2,2,"xzy","h","-e","h",{ct:"g",fr:1})]},
  /* ---- otras ---- */
  {g:"otr",id:"tab",n:"Tablero libre",s:"ancho × fondo, para cambiarle las medidas",ic:"tab",pcs:[palP("Tablero","1","an","fo","e","mel",0,0,"xyz","0","0","0")]},
  {g:"otr",id:"pan",n:"Panel de costado",s:"visto, por fuera del lateral derecho",ic:"lat",pcs:[palP("Panel de costado","1","al","fo","e","mel",1,0,"zyx","an","0","0")]}
];
/* los cajones: la caja de cada uno (costados, frente y trasera, fondo) con su frente; van en todos los de «Cajones · N» */
function palCajones(){
  return[
    palP("Frente de cajón","nc","an-2*h","hf","e","mel",2,2,"xzy","h","-e","h+i*(hf+h)",{ct:"g",fr:1}),
    palP("Costado de cajón","nc*2","cr","hc","ec","caja",0,0,"yzx","e+13+(i-2*floor(i/2))*(an-2*e-26-ec)","0","h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"),
    palP("Frente y trasera de caja","nc*2","an-2*e-26-2*ec","hc","ec","caja",0,0,"xzy","e+13+ec","(i-2*floor(i/2))*(cr-ec)","h+floor(i/2)*(hf+h)+(hf-hc+ef)/2"),
    palP("Fondo de cajón","nc","cr","an-2*e-26","ef","mdf",0,0,"yxz","e+13","0","h+i*(hf+h)+(hf-hc-ef)/2")
  ];
}
function palPcs(t){return t.pcs||palCajones()}
function palHw(t){return t.hw||(t.pcs?[]:[palH("Correderas (par)","nc","par"),palH("Jaladeras","nc")])}

/* ---------- qué le falta al despiece para poder poner esas piezas ---------- */
function palNeeds(D,pcs,hw){
  var need={},done={},k,more=true,par=[],mat=[],seen={};
  function scan(s){String(s==null?"":s).replace(/[a-z][a-z0-9_]*/g,function(w){if(PAL_PAR[w])need[w]=1;return w})}
  pcs.forEach(function(p){["q","l","a","e","x","y","z","bs"].forEach(function(f){scan(p[f])})});
  hw.forEach(function(x){scan(x.q)});
  while(more){more=false;for(k in need)if(!done[k]){done[k]=1;scan(PAL_PAR[k][2]);more=true}}      // lo que piden las fórmulas de esos parámetros
  PAL_ORD.forEach(function(q){if(need[q]&&!D.param.some(function(p){return p.k===q}))par.push(q)});
  pcs.forEach(function(p){
    if(p.m&&!seen[p.m]&&!D.materiales.some(function(m){return m.k===p.m})&&PAL_MAT[p.m]){seen[p.m]=1;mat.push(p.m)}
  });
  return{par:par,mat:mat};
}
/* un herraje que ya estaba se suma (bisagras de las puertas y de otra puerta); si no cabe la suma, se deja como estaba */
function palAddHw(D,x){
  var old=null,q;
  D.herrajes.forEach(function(y){if(!old&&y.n.toLowerCase()===x.n.toLowerCase())old=y});
  if(!old){D.herrajes.push({n:x.n,q:x.q,u:x.u});return}
  if(old.q===x.q)return;
  q="("+old.q+")+("+x.q+")";
  if(q.length<=60)old.q=q;
}
/* el despiece recién creado trae una «Pieza» en blanco: la primera de la paleta la reemplaza */
function palBlank(D){
  var z=D.piezas.length===1?D.piezas[0]:null;
  return!!(z&&z.n==="Pieza"&&z.l==="an"&&z.a==="fo"&&!z.o&&!z.x&&!z.y&&!z.z);
}
/* los tipos que se miden por cantidad («Cajones · 4», «Repisas · 3»): si esas piezas ya están, se cambia la cantidad en vez de duplicarlas */
function palHas(D,t){
  var pcs=palPcs(t),k;
  if(!t.set||!pcs.length)return null;
  for(k in t.set)
    if(!D.param.some(function(p){return p.k===k})||!D.piezas.some(function(z){return z.n===pcs[0].n&&new RegExp("\\b"+k+"\\b").test(z.q)}))return null;
  for(k in t.set)return k;
  return null;
}
/* agrega el tipo t; devuelve el texto del aviso o null si no cabía (ya avisó) */
function palAdd(t,W,D,ctx){
  var pcs=palPcs(t),hw=palHw(t),nd=palNeeds(D,pcs,hw),blank=palBlank(D),nH=0,k,say=null,keep="",ya=palHas(D,t),pr=null,nm;
  if(ya){
    D.param.forEach(function(p){if(p.k===ya)pr=p});
    nm=PAL_PAR[ya][0].toLowerCase();
    if(pr.v===t.set[ya]){palSay("Ya hay "+pr.v+" "+nm+".");return null}
    pr.v=t.set[ya];
    ctx.onEdit();ctx.refreshTab();
    palSay("Ya había "+nm+": ahora son "+pr.v+".");
    return"cantidad";
  }
  if(D.piezas.length-(blank?1:0)+pcs.length>DZ_MAXZ){palSay("Son muchas piezas.",true);return null}
  if(D.param.length+nd.par.length>DZ_MAXP){palSay("Son muchos parámetros: quita alguno en «Parámetros».",true);return null}
  if(D.materiales.length+nd.mat.length>DZ_MAXM){palSay("Son muchos materiales: quita alguno en «Materiales».",true);return null}
  hw.forEach(function(x){if(!D.herrajes.some(function(y){return y.n.toLowerCase()===x.n.toLowerCase()}))nH++});
  if(D.herrajes.length+nH>DZ_MAXH){palSay("Son muchos herrajes: quita alguno en «Herrajes».",true);return null}
  nd.par.forEach(function(q){D.param.push({k:q,n:PAL_PAR[q][0],t:PAL_PAR[q][1],v:(t.set&&t.set[q])||PAL_PAR[q][2]})});      // «Cajones · 4»: nace con la cantidad que se eligió
  nd.mat.forEach(function(q){D.materiales.push(JSON.parse(JSON.stringify(PAL_MAT[q])))});
  if(t.set)for(k in t.set)D.param.forEach(function(p){if(p.k===k&&nd.par.indexOf(k)<0&&p.v!==t.set[k])keep=" «"+PAL_PAR[k][0]+"» ya valía "+p.v+" y lo dejé."});
  if(blank)D.piezas=[];
  var first=D.piezas.length;
  pcs.forEach(function(p){D.piezas.push(JSON.parse(JSON.stringify(p)))});
  hw.forEach(function(x){palAddHw(D,x)});
  DZ_OPEN.pz=true;DZ_PX=first;DZ_GO=true;
  ctx.onEdit();ctx.refreshTab();
  say=pcs.length>1?("Agregué "+pcs.length+" piezas: "+t.n):("Agregué «"+pcs[0].n+"»");
  palSay(say+(nd.par.length?". Puse también "+(nd.par.length>3?nd.par.length+" parámetros":nd.par.map(function(q){return PAL_PAR[q][0].toLowerCase()}).join(", ")):"")+"."+keep);
  return say;
}
/* el aviso del editor sube para no quedar encima de la barra */
function palSay(m,bad){
  sdSay(m,bad);
  var q=SDG.el&&SDG.el.querySelector(".sdmsg"),b=SDG.el&&SDG.el.querySelector(".pzp");
  if(q&&b)q.style.bottom=(b.offsetHeight+10)+"px";
}

/* ---------- dibujitos: cada pieza vista de frente ---------- */
function palIc(k){
  var s=document.createElementNS(NS,"svg"),R=function(x,y,w,hh,r){el(s,"rect",{x:x,y:y,width:w,height:hh,rx:r||1})},L=function(x1,y1,x2,y2){el(s,"line",{x1:x1,y1:y1,x2:x2,y2:y2})};
  s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");
  switch(k){
    case"caja":R(3.5,3.5,17,17);R(6.5,6.5,11,11);break;
    case"lat":R(4,3,3.2,18);R(16.8,3,3.2,18);break;
    case"latz":R(4,3,3.2,14);R(16.8,3,3.2,14);L(3,20.5,21,20.5);break;
    case"base":R(3,15,18,4);break;
    case"tapa":R(3,5,18,4);break;
    case"div":R(10.4,3,3.2,18);break;
    case"trav":R(3,8,18,3.2);L(3,6,3,13);L(21,6,21,13);break;
    case"zoc":R(3,16,18,4);L(5,20,5,22);L(19,20,19,22);break;
    case"fondo":R(4,3,16,18);L(4,3,20,21);L(20,3,4,21);break;
    case"rep":R(3,11,18,3);L(5,14,5,17);L(19,14,19,17);break;
    case"repn":R(3,5,18,2.4);R(3,10.8,18,2.4);R(3,16.6,18,2.4);break;
    case"pta":R(7,3,10,18);el(s,"circle",{cx:14.2,cy:12,r:1.1});break;
    case"ptan":R(3,3,8.5,18);R(12.5,3,8.5,18);el(s,"circle",{cx:9.5,cy:12,r:1});el(s,"circle",{cx:14.5,cy:12,r:1});break;
    case"fcaj":R(3,8,18,8);L(10,12,14,12);break;
    case"cajn":R(3,3.5,18,5);R(3,9.5,18,5);R(3,15.5,18,5);L(10.5,6,13.5,6);L(10.5,12,13.5,12);L(10.5,18,13.5,18);break;
    default:R(4,4,16,16);L(4,7,7,7);L(7,4,7,7);
  }
  return s;
}

/* ---------- la barra de abajo ---------- */
function palMount(root,W,D,ctx){
  var bar=h("div",{class:"pzp"}),grip=h("span",{class:"pzp-grip","aria-hidden":"true"}),row=h("div",{class:"pzp-bar",role:"toolbar","aria-label":"Piezas para agregar"}),btns={},sh=null,sw=null;
  function name(g){var n="";PAL_G.forEach(function(q){if(q[0]===g)n=q[1]});return n}
  function paint(){
    if(sh&&sh.parentNode)sh.parentNode.removeChild(sh);
    sh=null;
    PAL_G.forEach(function(q){var on=PAL_ST.g===q[0];btns[q[0]].classList.toggle("on",on);btns[q[0]].setAttribute("aria-pressed",on?"true":"false")});
    if(!PAL_ST.g)return;
    var g=h("div",{class:"pzp-g"});
    PAL_T.forEach(function(t){
      if(t.g!==PAL_ST.g)return;
      var b=h("button",{type:"button",class:"pzp-c","data-t":t.id,"aria-label":"Agregar "+t.n+": "+t.s});
      b.appendChild(palIc(t.ic));
      b.appendChild(h("span",{},[h("b",{text:t.n}),h("small",{text:t.s})]));
      b.addEventListener("click",function(){palAdd(t,W,D,ctx)});
      g.appendChild(b);
    });
    sh=h("div",{class:"pzp-sh"},[
      h("div",{class:"pzp-t"},[h("b",{text:name(PAL_ST.g)}),mkBtn("Cerrar","mini",function(){PAL_ST.g="";paint()},"Cerrar la paleta")]),
      g,
      h("p",{class:"fine",text:"Se agrega ya puesta en el mueble, con su canto y su material. La tornillería sale sola de donde se tocan las piezas."})
    ]);
    bar.insertBefore(sh,grip);
  }
  PAL_G.forEach(function(q){
    var b=h("button",{type:"button",class:"pzp-b","data-g":q[0],"aria-pressed":"false","aria-label":q[1]+": piezas para agregar"});
    b.appendChild(palIc(PAL_IC[q[0]]));b.appendChild(h("span",{text:q[1]}));
    b.addEventListener("click",function(){
      if(Date.now()-PAL_ST.t<150)return;                      // el clic que el navegador manda al soltar un deslizar: ese toque ya se usó
      PAL_ST.g=PAL_ST.g===q[0]?"":q[0];paint();
    });
    b.addEventListener("pointerdown",function(e){sw={y:e.clientY,g:q[0]}});
    btns[q[0]]=b;row.appendChild(b);
  });
  /* deslizar hacia arriba sobre un tipo lo abre; hacia abajo (sobre la barra o el título) cierra la paleta */
  grip.addEventListener("pointerdown",function(e){sw={y:e.clientY,g:PAL_ST.g||PAL_G[0][0]}});
  bar.addEventListener("pointerdown",function(e){if(e.target.closest&&e.target.closest(".pzp-c"))return;if(e.target.closest(".pzp-t"))sw={y:e.clientY,g:PAL_ST.g}});
  bar.addEventListener("pointerup",function(e){
    var s=sw,dy;sw=null;
    if(!s)return;
    dy=e.clientY-s.y;
    if(dy<=-22){PAL_ST.g=s.g||PAL_G[0][0];PAL_ST.t=Date.now();paint()}
    else if(dy>=22&&PAL_ST.g){PAL_ST.g="";PAL_ST.t=Date.now();paint()}
  });
  bar.addEventListener("pointercancel",function(){sw=null});
  bar.appendChild(grip);bar.appendChild(row);
  root.appendChild(bar);
  paint();
}
