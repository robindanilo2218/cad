/* ================= DUCTO DIBUJADO Y «JUNTAR CIRCUITOS» =================
   Dibujar: tocas por dónde pasa el ducto y las cajas que quedan a la distancia elegida se enganchan una tras otra, sean del circuito que sean
   (se guarda en S.tr[caja]: f = de dónde sale, w = los puntos por donde pasa). Sugerir: busca cajas que tienen a mano la caja de otro circuito. */
var DUC_ALC=[[.5,"0,5 m"],[1,"1 m"],[2,"2 m"]],DUC_COL="#0b8f8c";
var ducAlc=1;                                  // m: qué tan cerca del ducto tiene que estar una caja para engancharse

/* ---------- el camino de un tramo dibujado: de caja a caja pasando por los puntos, en rectas de 90° y sin puntos de sobra ---------- */
function ducMete(l,q){
  var n=l.length;
  if(n>1){
    var a=l[n-2],b=l[n-1],ux=b[0]-a[0],uy=b[1]-a[1],vx=q[0]-b[0],vy=q[1]-b[1];
    if(Math.abs(ux*vy-uy*vx)<=1.5*Math.hypot(ux,uy)&&ux*vx+uy*vy>=0)l.pop();     // sigue derecho: el punto del medio sobra
  }
  l.push(q);
}
function ducRecto(l){
  var out=[l[0]],i,p,q,dx,dy;
  for(i=1;i<l.length;i++){
    p=out[out.length-1];q=l[i];dx=Math.abs(q[0]-p[0]);dy=Math.abs(q[1]-p[1]);
    if(dx<1.5&&dy<1.5)continue;
    if(dx>1.5&&dy>1.5)ducMete(out,dx>=dy?[q[0],p[1]]:[p[0],q[1]]);
    ducMete(out,q);
  }
  return out;
}
function ducPts(a,w,b){
  var out=ducRecto([[a.px,a.py]].concat(w,[[b.px,b.py]]));
  if(out.length<2)out.push([b.px,b.py]);
  return out;
}
function ducLargo(l){var t=0,i;for(i=1;i<l.length;i++)t+=Math.abs(l[i][0]-l[i-1][0])+Math.abs(l[i][1]-l[i-1][1]);return t}

/* ---------- dibujar en el plano ---------- */
function ducModo(){return(alignMode&&alignMode.duc)||null}
function ducStart(){
  var R=recResult();
  if(R.noPanel){toast("Primero pon el tablero en el plano");return}
  if(!R.ok){toast("Pon luces, tomas o interruptores para poder llevarlos en un ducto");return}
  $("dlg").hidden=true;closeMenu();cancelAlign();
  if(LAY.hide.rec){LAY.hide.rec=0;saveLayers();layersUI()}
  RVF.m="";
  if(!S.par.rv){S.par.rv=1;commit()}
  sel=null;ms=null;
  alignMode={duc:{pts:[],ids:[],h:S.hojas?S.cur:0}};
  recUI();renderInsp();render();
}
/* el punto que se toca: se pega a una caja o al tablero; si no, se endereza contra el punto anterior */
function ducTap(p){
  var m=ducModo(),R=recResult(),best=null,bd=18/view.k;
  if(m.h!==(S.hojas?S.cur:0)){m.pts=[];m.ids=[];m.h=S.hojas?S.cur:0}
  S.syms.forEach(function(s){
    if(s.on===0||(s.t!=="tab"&&!(R.ok&&R.cOf[s.id])))return;
    var d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best=s}
  });
  var q=best?[r1(best.x),r1(best.y)]:[r1(p.x),r1(p.y)],a=m.pts[m.pts.length-1];
  if(a&&!best){
    var dx=Math.abs(q[0]-a[0]),dy=Math.abs(q[1]-a[1]);
    if(dy<dx*.22)q[1]=a[1];else if(dx<dy*.22)q[0]=a[0];
  }
  if(a&&Math.hypot(q[0]-a[0],q[1]-a[1])*view.k<6)return;
  m.pts.push(q);m.ids.push(best?best.id:"");
  renderInsp();render();
}
function ducQuitar(){var m=ducModo();if(!m)return;m.pts.pop();m.ids.pop();renderInsp();render()}
function ducSalir(){cancelAlign();render()}

/* los puntos del ducto entre dos cajas: donde cada una se arrima a la línea y las vueltas que hay en medio */
function ducW(pts,a,b){
  var lo=Math.min(a.t,b.t),hi=Math.max(a.t,b.t),acc=0,mid=[],i;
  for(i=1;i<pts.length-1;i++){
    acc+=Math.abs(pts[i][0]-pts[i-1][0])+Math.abs(pts[i][1]-pts[i-1][1]);
    if(acc>lo+.5&&acc<hi-.5)mid.push(pts[i].slice());
  }
  if(a.t>b.t)mid.reverse();
  return[[r1(a.x),r1(a.y)]].concat(mid,[[r1(b.x),r1(b.y)]]);
}
/* qué cajas engancha el ducto y cómo quedan encadenadas. excl: las que se desmarcaron */
function ducPlan(m,excl){
  var R=recResult(),out={orden:[],cambios:{}};
  if(!R.ok||m.pts.length<2||m.h!==(S.hojas?S.cur:0))return out;
  var alc=ducAlc*S.ppm,cur=m.h,tab=null,bd=1e18,up={},cajas=[],ini=null,linea=ducRecto(m.pts);      // la línea como va a quedar: en rectas de 90°
  S.syms.forEach(function(s){
    if(s.t!=="tab"||s.on===0)return;
    var n=recNear(linea,s),d=s.id===m.ids[0]?-1:n.d;
    if(d<bd){bd=d;tab={id:s.id,t:n.t,x:n.x,y:n.y,d:n.d}}
  });
  R.circuits.forEach(function(c){
    c.segs.forEach(function(sg){up[sg.b]=sg.a});
    if(c.h!==cur)return;
    c.ids.forEach(function(id){
      var s=symById(id);if(!s||s.on===0)return;
      var n=recNear(linea,s),q={id:id,s:s,c:c,d:n.d,t:n.t,x:n.x,y:n.y};
      if(id===m.ids[0]){q.ini=true;ini=q}
      else if(n.d<=alc)cajas.push(q);
    });
  });
  var pid=ini?ini.c.pid:(tab?tab.id:(cajas.length?cajas[0].c.pid:""));
  cajas=cajas.filter(function(q){return q.c.pid===pid});
  function sobre(a,b){var g=0;while(b&&g++<600){b=up[b]||"";if(b===a)return true}return false}     // ¿a está en el camino del tablero a b?
  function asc(a,b){return a.t-b.t}
  function cadena(desde,lista){
    var a=desde;
    lista.forEach(function(q){
      out.orden.push(q);
      if(excl[q.id])return;
      out.cambios[q.id]={f:a.id,w:ducW(linea,a,q)};a=q;
    });
  }
  if(ini){
    cajas=cajas.filter(function(q){return!sobre(q.id,ini.id)}).sort(asc);       // lo que ya lleva hasta la caja de inicio se queda como está
    out.orden.push(ini);
    cadena(ini,cajas);
  }else if(tab&&(tab.d<=alc||m.ids[0]===tab.id)){
    var p={id:"p",t:tab.t,x:tab.x,y:tab.y};
    cadena(p,cajas.filter(function(q){return q.t>=tab.t}).sort(asc));
    cadena(p,cajas.filter(function(q){return q.t<tab.t}).sort(asc).reverse());
  }else{
    cajas.sort(asc);
    var si=cajas.filter(function(q){return!excl[q.id]});
    if(!si.length){out.orden=cajas;return out}
    var uno=si[0];
    /* la primera conserva su tubo, salvo que hoy venga de otra caja del mismo ducto */
    if(si.some(function(q){return q!==uno&&sobre(q.id,uno.id)}))out.cambios[uno.id]={f:"p"};
    out.orden.push(uno);
    cadena(uno,cajas.filter(function(q){return q!==uno}));
    out.orden.sort(asc);
  }
  return out;
}
function drawDuc(g){
  var m=ducModo();if(!m||!m.pts.length||m.h!==(S.hojas?S.cur:0))return;
  var k=view.k;
  if(m.pts.length>1){
    var d="M"+ducRecto(m.pts).map(function(q){return q[0]+" "+q[1]}).join("L");
    el(g,"path",{d:d,fill:"none",stroke:DUC_COL,"stroke-width":15/k,"stroke-opacity":.22,"stroke-linejoin":"round","stroke-linecap":"round"});
    el(g,"path",{d:d,fill:"none",stroke:DUC_COL,"stroke-width":2.4/k,"stroke-dasharray":(9/k)+" "+(6/k),"stroke-linejoin":"round"});
  }
  m.pts.forEach(function(q){el(g,"circle",{cx:q[0],cy:q[1],r:4.5/k,fill:DUC_COL,stroke:"#fff","stroke-width":1.5/k})});
  ducPlan(m,{}).orden.forEach(function(x,i){
    el(g,"circle",{cx:x.s.x,cy:x.s.y,r:17/k,fill:"none",stroke:x.c.col,"stroke-width":3/k});
    tx(g,x.s.x+14/k,x.s.y-13/k,String(i+1),{size:14/k,fill:x.c.col,anchor:"start",halo:3/k});
  });
}
function ducInsp(box){
  var m=ducModo(),n=ducPlan(m,{}).orden.length;
  var t=!m.pts.length?"Toca por dónde pasa el ducto. Empieza en el tablero o en una caja.":m.pts.length<2?"Toca el siguiente punto del ducto.":
    n?n+(n===1?" caja enganchada":" cajas enganchadas")+". Sigue tocando o pulsa «Listo».":"Ninguna caja queda tan cerca: sigue dibujando o engancha más lejos.";
  box.appendChild(h("div",{class:"alt",text:t}));
  box.appendChild(mkSeg("Engancha a",DUC_ALC,ducAlc,function(v){ducAlc=v;renderInsp();render()}));
  if(m.pts.length)box.appendChild(mkBtn("Quitar punto","",ducQuitar,"Borrar el último punto del ducto"));
  box.appendChild(mkBtn("Cancelar","",ducSalir));
  var ok=mkBtn("Listo","on",ducListo);if(!n)ok.disabled=true;box.appendChild(ok);
}

/* ---------- probar y aplicar ---------- */
/* cada cambio reemplaza lo que esa caja tenía de «de dónde viene» y «por dónde va» (el orden dentro del tubo se conserva) */
function ducPon(cambios){
  var T=S.tr||(S.tr={});
  Object.keys(cambios).forEach(function(id){
    var o={},v=T[id]||{},c=cambios[id],k;
    if(v.o)o.o=v.o;
    for(k in c)if(c[k]!==undefined&&c[k]!==null&&c[k]!=="")o[k]=c[k];
    T[id]=o;
  });
}
function ducCopia(){return S.tr?JSON.parse(JSON.stringify(S.tr)):null}
function ducDeja(t){if(t)S.tr=t;else delete S.tr}
function ducCable(R){var t=0;Object.keys(R.cab).forEach(function(g){t+=R.cab[g]});Object.keys(R.cabT).forEach(function(k){t+=R.cabT[k].m});return t}
/* cómo quedaría: se aplica en memoria, se mide y se deja todo como estaba */
function ducPrueba(cambios){
  var prev=ducCopia(),R=recResult(),res={antes:R.tubo,cable0:ducCable(R),juntos:[],avisos:[]},ya=R.tb.avisos.map(function(x){return x.t}),vistos={};
  ducPon(cambios);
  R=recResult();
  res.tubo=R.tubo;res.cable=ducCable(R);
  res.avisos=R.tb.avisos.map(function(x){return x.t}).filter(function(t,i,l){return ya.indexOf(t)<0&&l.indexOf(t)===i});
  R.tb.tubes.forEach(function(T){
    var k=T.ord.slice().sort(function(a,b){return a-b}).join("+"),j=vistos[k];
    if(!j)res.juntos.push(vistos[k]={k:k,cs:T.ord.slice().sort(function(a,b){return a-b}),dia:T.dia,N:T.N,f:T.f});
    else if(T.N>j.N){j.dia=T.dia;j.N=T.N;j.f=T.f}
  });
  ducDeja(prev);
  return res;
}
/* la hoja para revisar antes de aplicar: una fila por caja (se puede desmarcar) y lo que cambia */
function ducHoja(o){
  var d=$("dlg"),excl={},via="";
  o.filas.forEach(function(f){if(f.off)excl[f.id]=true});
  function cambios(){
    var c=o.cambios(excl);
    if(via)Object.keys(c).forEach(function(id){c[id].v=via});
    return c;
  }
  var res=h("div",{class:"ducres"}),apl=mkBtn("Aplicar","on",function(){
    ducPon(cambios());S.par.rm="c";S.par.rv=1;d.hidden=true;cancelAlign();commit();render();      // «Con tubo», para ver qué va en cada ducto
    toast("Listo: el plano dice qué circuitos van en cada tubo. «Atrás» lo deshace");
  });
  function pinta(){
    var c=cambios(),n=Object.keys(c).length;
    res.textContent="";apl.disabled=!n;
    if(!n){res.appendChild(h("p",{class:"fine",text:"No hay nada que cambiar con lo marcado."}));return}
    var r=ducPrueba(c),dt=r.tubo-r.antes,dc=r.cable-r.cable0;
    r.juntos.slice(0,6).forEach(function(j){
      res.appendChild(h("p",{class:"ducj"},[h("b",{text:j.cs.map(function(x){return"C"+x}).join(" + ")}),
        " en un mismo tubo Ø"+j.dia+" · "+j.N+" hilos con corriente (factor "+recNum(j.f)+")"]));
    });
    if(!r.juntos.length)res.appendChild(h("p",{class:"fine",text:"Con lo marcado ningún tubo lleva más de un circuito (solo cambia el camino)."}));
    res.appendChild(h("p",{class:"fine",text:"Tubo en total: "+lenTextM(r.antes)+" → "+lenTextM(r.tubo)+(Math.abs(dt)<.05?"":" ("+lenTextM(Math.abs(dt))+(dt<0?" menos":" más")+")")+
      (Math.abs(dc)<.5?".":" · hilo: "+Math.round(Math.abs(dc))+" m "+(dc<0?"menos":"más")+".")}));
    r.avisos.forEach(function(t){res.appendChild(h("p",{class:"msg bad",text:t}))});
  }
  var kids=[h("h3",{text:o.tit}),h("p",{class:"fine",text:o.intro})];
  o.filas.forEach(function(f){
    var ck=h("input",{type:"checkbox"});ck.checked=!excl[f.id];if(f.fijo)ck.disabled=true;
    ck.addEventListener("change",function(){if(ck.checked)delete excl[f.id];else excl[f.id]=true;pinta()});
    kids.push(h("label",{class:"ducf"},[ck,h("i",{class:"dot",style:"background:"+f.col}),h("span",{},[h("b",{text:f.tit}),h("small",{text:f.sub})])]));
  });
  if(o.via){
    kids.push(h("div",{class:"sec",text:"El ducto va por"}));
    var fila=h("div",{class:"vrow"});
    [["","Como salga"],["t","Techo"],["p","Pared"],["s","Piso"]].forEach(function(q){
      var b=mkBtn(q[1],via===q[0]?"on":"",function(){via=q[0];Array.prototype.forEach.call(fila.children,function(x){x.classList.toggle("on",x===b)});pinta()});
      fila.appendChild(b);
    });
    kids.push(fila);
  }
  kids.push(h("div",{class:"sec",text:"Cómo queda"}),res,
    h("p",{class:"fine",text:"Varios circuitos del mismo tablero pueden ir en un tubo (NEC 300.3(C)(1)); cada uno conserva su pastilla y su neutro. El diámetro sale del relleno de todos los cables y, con más de 3 hilos con corriente, cada cable aguanta menos (NEC 310.15(C)(1))."}),
    h("div",{class:"acts"},[mkBtn(o.volver,"",function(){d.hidden=true}),apl]));
  d.textContent="";
  d.appendChild(h("div",{class:"box","data-duc":"1"},kids));
  d.hidden=false;
  pinta();
}
function ducListo(){
  var m=ducModo();if(!m)return;
  var P=ducPlan(m,{}),R=recResult(),refs=computeRefs(),en={};
  if(!P.orden.length){toast("Ninguna caja quedó cerca del ducto");return}
  P.orden.forEach(function(x){en[x.id]=true});
  ducHoja({tit:"Ducto dibujado",intro:"Las cajas quedan enganchadas en este orden. Desmarca la que no quieras en el ducto.",
    filas:P.orden.map(function(x,i){
      var luces=recKind(x.s.t)==="int"?(R.luzOf[x.id]||[]):[],sola=!x.ini&&luces.length>0&&!luces.some(function(l){return en[l]});
      var propio=!x.ini&&x.c.kind==="ded";             // aire, ducha, estufa, bomba…: su circuito propio suele ir en tubo aparte
      return{id:x.id,col:x.c.col,fijo:!!x.ini,off:sola||propio,tit:(i+1)+". "+(refs[x.id]||"caja"),
        sub:x.c.name+" · "+x.c.label+(x.ini?" · aquí empieza":sola?" · su luz queda fuera del ducto":propio?" · circuito propio: suele ir en tubo aparte":x.d/S.ppm>.15?" · a "+lenTextM(x.d/S.ppm)+" de la línea":"")};
    }),
    cambios:function(excl){return ducPlan(m,excl).cambios},via:true,volver:"Seguir dibujando"});
}

/* ---------- sugerir: cajas a las que les conviene llevar su cable por el tubo de otro circuito ---------- */
/* solo se proponen las que de verdad bajan el tubo total (1 m o más) y no traen avisos nuevos (relleno, calibre, más de 3 circuitos) */
function ducBuscar(){
  var R=recResult();if(!R.ok)return[];
  var prev=ducCopia(),cand=[],pos={};
  hojaViews().forEach(function(v){v.syms.forEach(function(s){pos[s.id]={x:s.x,y:s.y,ppm:v.ppm}})});
  R.circuits.forEach(function(c){
    if(c.kind!=="ded")c.segs.forEach(function(sg){                              // los circuitos propios (aire, ducha, bomba…) no se proponen juntar
      if(sg.sh||!pos[sg.b]||(prev&&prev[sg.b]&&prev[sg.b].f))return;          // lo que ya pusiste a mano se respeta
      var b=pos[sg.b];
      R.circuits.forEach(function(q){
        if(q===c||q.kind==="ded"||q.h!==c.h||q.pid!==c.pid)return;
        q.ids.forEach(function(id){
          var a=pos[id];if(!a)return;
          var dist=(Math.abs(a.x-b.x)+Math.abs(a.y-b.y))/b.ppm;
          if(dist<sg.hz-1)cand.push({b:sg.b,a:id,cb:c.n,ca:q.n,g:sg.hz-dist});
        });
      });
    });
  });
  cand.sort(function(x,y){return y.g-x.g});
  var hecho={},out=[],tubo=R.tubo,na=R.tb.avisos.length,n=0,i,k,o,antes,gan;
  for(i=0;i<cand.length&&n<60&&out.length<8;i++){
    k=cand[i];if(hecho[k.b])continue;n++;
    antes=ducCopia();o={};o[k.b]={f:k.a};ducPon(o);
    R=recResult();gan=tubo-R.tubo;
    if(gan>=1&&R.tb.avisos.length<=na){hecho[k.b]=1;tubo=R.tubo;out.push({b:k.b,a:k.a,cb:k.cb,ca:k.ca,gan:gan})}
    else ducDeja(antes);
  }
  ducDeja(prev);
  return out;
}
function ducSugerencias(){
  var L=ducBuscar();
  if(!L.length){toast("No hay tubos que convenga juntar: cada circuito ya va por el camino más corto");return}
  var R=recResult(),refs=computeRefs();
  ducHoja({tit:"Circuitos que conviene juntar",intro:"Cada caja de esta lista tiene a mano una de otro circuito: su cable puede ir por ese mismo ducto. Desmarca lo que no quieras.",
    filas:L.map(function(x){return{id:x.b,col:R.circuits[x.cb-1].col,tit:(refs[x.b]||"caja")+" desde "+(refs[x.a]||"caja"),sub:"C"+x.cb+" va por el ducto de C"+x.ca+" · ahorra "+lenTextM(x.gan)+" de tubo"}}),
    cambios:function(excl){var o={};L.forEach(function(x){if(!excl[x.b])o[x.b]={f:x.a}});return o},via:false,volver:"Cancelar"});
}
