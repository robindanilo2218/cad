/* ================= TUBERÍA: agua fría y caliente, drenaje, pluvial y ventilación =================
   Cada tubo es un tramo de punta a punta, como una medida: S.pipes = [{id, k, d, x1, y1, x2, y2, pd?}]
     k   tipo: af agua fría · ac agua caliente · ds drenaje (WC y aguas grises) · dp drenaje pluvial · vt ventilación
     d   diámetro en pulgadas (de la lista de ese tipo)
     pd  pendiente en % (solo drenajes; si falta vale la de siempre del tipo). El agua corre de la 1.ª punta a la 2.ª.
   Cada tipo es su propia capa (se oculta o se bloquea por separado). Los metros por tipo y diámetro, y los codos y tees
   que salen de las uniones, van a la lista de materiales y al DXF. */
var PIPE_K=[
  {k:"af",n:"Agua fría",c:"#2563eb",dia:[.5,.75,1,1.25,1.5,2],d0:.5,pd0:0,dash:"",s:"Fría",mat:"PVC de presión",ly:"Tubería · agua fría",lw:"agua fría"},
  {k:"ac",n:"Agua caliente",c:"#dc2626",dia:[.5,.75,1],d0:.5,pd0:0,dash:"",s:"Caliente",mat:"CPVC",ly:"Tubería · agua caliente",lw:"agua caliente"},
  {k:"ds",n:"Drenaje (WC y aguas grises)",c:"#8a5a2b",dia:[1.5,2,3,4,6],d0:4,pd0:2,dash:"10 4",s:"Drenaje",mat:"PVC sanitario",ly:"Tubería · drenaje",lw:"drenaje sanitario"},
  {k:"dp",n:"Drenaje pluvial",c:"#15803d",dia:[2,3,4,6],d0:3,pd0:1,dash:"10 3 2 3",s:"Pluvial",mat:"PVC sanitario",ly:"Tubería · pluvial",lw:"drenaje pluvial"},
  {k:"vt",n:"Ventilación",c:"#6b7280",dia:[1.5,2,3],d0:2,pd0:0,dash:"2 3",s:"Vent.",mat:"PVC sanitario",ly:"Tubería · ventilación",lw:"ventilación"}
];
var PIPE_MAX=2000,PIPE={d:{af:.5,ac:.5,ds:4,dp:3,vt:2},pd:{ds:2,dp:1}};   // lo que se pone ahora, por tipo
/* cada tipo es una capa (se oculta o se bloquea sola) y su herramienta enciende la capa si estaba apagada */
PIPE_K.forEach(function(P){
  LAYERS.push(["tub"+P.k,P.ly]);TOOLLAYER["pipe:"+P.k]="tub"+P.k;
  HINTS["pipe:"+P.k]="Arrastra de punta a punta para trazar "+P.lw+". Se pega a las puntas de otros tubos, a esquinas y a los símbolos de agua.";
});
function pipeKind(k){for(var i=0;i<PIPE_K.length;i++)if(PIPE_K[i].k===k)return PIPE_K[i];return null}
function pipeKindOk(k){return!!pipeKind(k)}
function isPipeTool(){return String(TOOL).indexOf("pipe:")===0&&!!pipeKind(String(TOOL).slice(5))}
function pipeToolName(k){var P=pipeKind(String(k).slice(5));return P?"Tubo: "+P.lw:String(k)}
function pipeUsed(kk){return hojaViews().some(function(v){return(v.pipes||[]).some(function(p){return p.k===kk})})}
function pipeLay(o){return"tub"+(o&&pipeKind(o.k)?o.k:"af")}
/* 0.5 → 1/2"  ·  1.25 → 1 1/4"  ·  4 → 4" */
function pipeDiaTxt(d){
  var w=Math.floor(d+1e-9),f=Math.round((d-w)*4),fr=f===1?"1/4":(f===2?"1/2":(f===3?"3/4":""));
  return(w?String(w):"")+(w&&fr?" ":"")+fr+'"';
}
function pipePd(o){var P=pipeKind(o.k);return P&&P.pd0>0?(o.pd!=null?o.pd:P.pd0):0}
function pipeLenPx(o){return dist(o.x1,o.y1,o.x2,o.y2)}
function pipeW(d){return clamp(2+d*.8,2.4,6)}
/* la limpieza de un tubo al abrir un plano: diámetro de la lista de su tipo, puntas con un decimal y pendiente de 0 a 10 */
function pipeClean(p){
  var P=pipeKind(p.k);
  if(!(typeof p.d==="number"&&P.dia.indexOf(p.d)>=0))p.d=P.d0;
  ["x1","y1","x2","y2"].forEach(function(f){p[f]=r1(p[f])});
  if(P.pd0>0&&typeof p.pd==="number"&&isFinite(p.pd)&&p.pd>=0&&p.pd<=10&&p.pd!==P.pd0)p.pd=Math.round(p.pd*10)/10;else delete p.pd;
  delete p.g;
}

/* ---------- puntos que se pegan: puntas de otros tubos, un tubo de su mismo tipo por el medio, símbolos y muebles, esquinas de pared y la cuadrícula ---------- */
function pipeSnap(p,a,ex,k){
  var tol=clamp(14/view.k,5,20),best=null,bd=tol,d,P=S.pipes||[],i,q,e,j;
  for(i=0;i<P.length;i++){
    q=P[i];if(q.id===ex)continue;
    for(j=0;j<2;j++){
      e=j?[q.x2,q.y2]:[q.x1,q.y1];
      d=dist(p.x,p.y,e[0],e[1]);if(d<bd){bd=d;best={x:e[0],y:e[1],magnet:true}}
    }
  }
  (S.objs||[]).forEach(function(o){d=dist(p.x,p.y,o.x,o.y);if(d<bd){bd=d;best={x:o.x,y:o.y,magnet:true}}});
  if(best)return best;
  /* por el medio de otro tubo del mismo tipo: así sale una derivación (tee) */
  if(k){
    for(i=0;i<P.length;i++){
      q=P[i];if(q.id===ex||q.k!==k)continue;
      var s=distSeg(p.x,p.y,q.x1,q.y1,q.x2,q.y2);
      if(s.d<bd){bd=s.d;best={x:r1(s.x),y:r1(s.y),magnet:true}}
    }
    if(best)return best;
  }
  var r=snapPt(p);
  if(a&&!r.magnet){
    var dx=r.x-a.x,dy=r.y-a.y;
    if(Math.abs(dy)<Math.abs(dx)*.14)r.y=a.y;else if(Math.abs(dx)<Math.abs(dy)*.14)r.x=a.x;
  }
  return r;
}
function pipePick(p,any){
  var bd=Math.max(7,12/view.k),best=null,P=S.pipes||[],i,o,d;
  for(i=0;i<P.length;i++){
    o=P[i];if(!layerOn(pipeLay(o),any)||(!any&&o.lk))continue;
    d=distSeg(p.x,p.y,o.x1,o.y1,o.x2,o.y2).d;
    if(d<=bd){bd=d;best={kind:"pipe",id:o.id}}
  }
  return best;
}

/* ---------- dibujo (pantalla, PDF y papel) ---------- */
function pipeGlyph(g,P,x,y){
  var a={x1:x-15,y1:y,x2:x+15,y2:y,stroke:P.c,"stroke-width":3.2,"stroke-linecap":"round"};
  if(P.dash)a["stroke-dasharray"]=P.dash;
  el(g,"line",a);
}
function drawPipes(g,k){
  var P=pipeKind(k);if(!P)return;
  (S.pipes||[]).forEach(function(o){
    if(o.k!==k)return;
    var w=pipeW(o.d),dx=o.x2-o.x1,dy=o.y2-o.y1,L=Math.hypot(dx,dy);
    if(L<1)return;
    srand(hashStr(o.id));
    var ux=dx/L,uy=dy/L,mx=(o.x1+o.x2)/2,my=(o.y1+o.y2)/2,a={x1:f1(o.x1),y1:f1(o.y1),x2:f1(o.x2),y2:f1(o.y2),stroke:P.c,"stroke-width":w,"stroke-linecap":"round","stroke-opacity":.92};
    if(P.dash)a["stroke-dasharray"]=P.dash;
    el(g,"line",a);
    if(pipePd(o)>0&&L>=26){
      /* una flecha hacia donde corre el agua */
      var s=5+w*.6,bx=mx-ux*s*.6,by=my-uy*s*.6;
      el(g,"polygon",{points:[[mx+ux*s,my+uy*s],[bx-uy*s*.7,by+ux*s*.7],[bx+uy*s*.7,by-ux*s*.7]].map(function(q){return f1(q[0])+","+f1(q[1])}).join(" "),fill:P.c,stroke:"none"});
    }
    if(L>=38){
      var ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;else if(ang<=-90)ang+=180;
      var ar=ang*Math.PI/180,off=w/2+7,lab=pipeDiaTxt(o.d)+(pipePd(o)>0?" "+pipePd(o)+"%":"");
      tx(g,mx+off*Math.sin(ar),my-off*Math.cos(ar),lab,{size:11.5,anchor:"middle",fill:P.c,halo:2.4,rot:ang,jit:0});
    }
  });
}
/* en la leyenda del plano: una fila por tipo que hay en esta hoja, con los metros */
function pipeLegendRows(){
  var out=[];
  PIPE_K.forEach(function(P){
    var m=0;(S.pipes||[]).forEach(function(o){if(o.k===P.k)m+=pipeLenPx(o)/S.ppm});
    if(m<.005)return;
    out.push([function(g,x,y){pipeGlyph(g,P,x,y)},P.n,(Math.round(m*10)/10)+" m","",P.n]);
  });
  return out;
}
function pipeMark(o,multi){
  var k=view.k,L=pipeLenPx(o);
  el(gOv,"line",{x1:o.x1,y1:o.y1,x2:o.x2,y2:o.y2,stroke:SELC,"stroke-width":pipeW(o.d)+7,"stroke-opacity":.3,"stroke-linecap":"round"});
  if(!multi)pill(gOv,(o.x1+o.x2)/2,(o.y1+o.y2)/2-18/k,pipeSub(o));
}
function pipeSnapMark(q){
  if(!q||!q.magnet)return;
  var k=view.k;
  el(gOv,"circle",{cx:q.x,cy:q.y,r:11/k,fill:"#fff","fill-opacity":.35,stroke:MAGC,"stroke-width":3/k});
  el(gOv,"circle",{cx:q.x,cy:q.y,r:2.8/k,fill:MAGC});
}
/* el tramo que se está trazando, con su largo, y dónde se va a pegar */
function pipeDragMark(d){
  var k=view.k,kk=String(TOOL).slice(5),P=pipeKind(kk);
  if(d.b&&P){
    el(gOv,"line",{x1:d.a.x,y1:d.a.y,x2:d.b.x,y2:d.b.y,stroke:P.c,"stroke-width":pipeW(PIPE.d[kk]||P.d0),"stroke-opacity":.6,"stroke-linecap":"round"});
    var Lp=dist(d.a.x,d.a.y,d.b.x,d.b.y);
    if(Lp>8||LG.on)pill(gOv,(d.a.x+d.b.x)/2,(d.a.y+d.b.y)/2-18/k,lgTxt(lenText(Lp))+" · "+pipeDiaTxt(PIPE.d[kk]||P.d0));
  }
  pipeSnapMark(d.a);pipeSnapMark(d.b);
}

/* ---------- trazar ---------- */
function pipeArm(k){
  if(!pipeKind(k))return;
  setTool("pipe:"+k);
}
function pipeAdd(k,a,b){
  var P=pipeKind(k);if(!P)return null;
  if((S.pipes||[]).length>=PIPE_MAX)return null;
  var o={id:newId("p"),k:k,d:PIPE.d[k]||P.d0,x1:r1(a.x),y1:r1(a.y),x2:r1(b.x),y2:r1(b.y)};
  if(P.pd0>0&&PIPE.pd[k]!=null&&PIPE.pd[k]!==P.pd0)o.pd=PIPE.pd[k];
  if(!S.pipes)S.pipes=[];
  S.pipes.push(o);
  return o;
}
function pipeDel(o){S.pipes=(S.pipes||[]).filter(function(x){return x!==o});if(!S.pipes.length)delete S.pipes}
function setPipeLen(o,meters){
  var L=pipeLenPx(o),L2=Math.max(4,meters*S.ppm);
  if(L<1)return;
  o.x2=r1(o.x1+(o.x2-o.x1)/L*L2);o.y2=r1(o.y1+(o.y2-o.y1)/L*L2);
}
function pipeFlip(o){var x=o.x1,y=o.y1;o.x1=o.x2;o.y1=o.y2;o.x2=x;o.y2=y}
function pipeDup(o){
  if((S.pipes||[]).length>=PIPE_MAX){toast("Ya hay "+PIPE_MAX+" tramos de tubería: no caben más");return}
  var c=JSON.parse(JSON.stringify(o));c.id=newId("p");
  c.x1=r1(c.x1+14);c.x2=r1(c.x2+14);c.y1=r1(c.y1+14);c.y2=r1(c.y2+14);
  S.pipes.push(c);commit();selectObj({kind:"pipe",id:c.id});
}

/* ---------- barras: al trazar y al elegir un tubo ---------- */
function pipeChips(box,P,cur,onPick){
  var row=h("div",{class:"acts l",role:"group","aria-label":"Diámetro del tubo"});
  row.appendChild(h("small",{class:"fine",text:"Diámetro:"}));
  P.dia.forEach(function(d){row.appendChild(mkBtn(pipeDiaTxt(d),"mini"+(d===cur?" on":""),function(){onPick(d)},"Tubo de "+pipeDiaTxt(d)))});
  box.appendChild(row);
}
function pipePdChips(box,cur,onPick){
  var row=h("div",{class:"acts l",role:"group","aria-label":"Pendiente del drenaje"});
  row.appendChild(h("small",{class:"fine",text:"Pendiente:"}));
  [1,2,3,4].forEach(function(v){row.appendChild(mkBtn(v+" %","mini"+(v===cur?" on":""),function(){onPick(v)},"Pendiente de "+v+" por ciento"))});
  box.appendChild(row);
}
function pipeToolInsp(box){
  var k=String(TOOL).slice(5),P=pipeKind(k);
  box.hidden=false;box.classList.add("tool");   // la barra deja pasar los toques: se puede trazar por debajo
  box.appendChild(h("div",{class:"ti"},[h("span",{text:"Tubería"}),h("i",{text:"arrastra de punta a punta"})]));
  var kr=h("div",{class:"acts l",role:"group","aria-label":"Tipo de tubería"});
  PIPE_K.forEach(function(q){kr.appendChild(mkBtn(q.s,"mini"+(q.k===k?" on":""),function(){pipeArm(q.k)},q.n))});
  box.appendChild(kr);
  pipeChips(box,P,PIPE.d[k]||P.d0,function(d){PIPE.d[k]=d;renderInsp()});
  if(P.pd0>0)pipePdChips(box,PIPE.pd[k]!=null?PIPE.pd[k]:P.pd0,function(v){PIPE.pd[k]=v;renderInsp()});
  box.appendChild(mkTog("Lupa",lupaOn(),function(){lupaSet(!lupaOn());renderInsp()},"Lupa: una lupa arriba del dedo para acomodar con precisión"));
  box.appendChild(mkBtn("Metros","mini",openPipes,"Cuántos metros de tubo hay por tipo y diámetro"));
  box.appendChild(mkBtn("Listo","on",function(){setTool("select")},"Terminar de trazar"));
}
function pipeSub(o){var pd=pipePd(o);return lenText(pipeLenPx(o))+" · "+pipeDiaTxt(o.d)+(pd>0?" · "+pd+" %":"")}
function pipeInsp(box,o){
  var P=pipeKind(o.k),L=pipeLenPx(o),pd=pipePd(o);
  var ks=h("select",{"aria-label":"Tipo de tubería",class:"tipo"});
  PIPE_K.forEach(function(q){var op=h("option",{value:q.k,text:q.n});if(q.k===o.k)op.selected=true;ks.appendChild(op)});
  ks.addEventListener("change",function(){var c=selObj();if(c){c.k=ks.value;pipeClean(c);commit()}});
  box.appendChild(ks);
  inspRefs.plen=mkNum(fmtM(L),function(n){var c=selObj();if(!c)return;setPipeLen(c,n);commit()},"Largo del tubo en "+unName(),"len");
  box.appendChild(h("label",{class:"f"},["Largo ("+unAb()+")",inspRefs.plen]));
  pipeChips(box,P,o.d,function(d){var c=selObj();if(c){c.d=d;commit()}});
  if(P.pd0>0){
    pipePdChips(box,pd,function(v){var c=selObj();if(c){if(v===P.pd0)delete c.pd;else c.pd=v;commit()}});
    var drop=L/S.ppm*pd;   // metros × % = centímetros que baja
    box.appendChild(h("div",{class:"fine",style:"flex-basis:100%",text:"El agua corre hacia la flecha. En este tramo baja "+(Math.round(drop*10)/10)+" cm."}));
  }
  box.appendChild(mkBtn("Invertir","",function(){var c=selObj();if(c){pipeFlip(c);commit()}},"Cambiar hacia dónde corre el agua"));
  box.appendChild(mkBtn("Duplicar","",function(){var c=selObj();if(c)pipeDup(c)}));
  box.appendChild(mkBtn("Borrar","red",deleteSel));
}

/* ---------- metros, codos y tees ---------- */
/* ¿este punto cae por el medio de otro tubo del mismo tipo (no en sus puntas)? */
function pipeOnMid(x,y,k,self,P){
  for(var i=0;i<P.length;i++){
    var q=P[i];if(q===self||q.k!==k)continue;
    if(distSeg(x,y,q.x1,q.y1,q.x2,q.y2).d>3)continue;
    if(dist(x,y,q.x1,q.y1)>3&&dist(x,y,q.x2,q.y2)>3)return q;
  }
  return null;
}
/* de todas las hojas: [{k, d, m (metros), n (tramos), c90, c45, tee}] por tipo y diámetro */
function pipeStats(){
  var by={},ord=[];
  function row(k,d){var key=k+"|"+d;if(!by[key]){by[key]={k:k,d:d,m:0,n:0,c90:0,c45:0,tee:0};ord.push(by[key])}return by[key]}
  hojaViews().forEach(function(v){
    var P=v.pipes||[],i,j;
    P.forEach(function(p){var r=row(p.k,p.d);r.m+=pipeLenPx(p)/v.ppm;r.n++});
    if(P.length>600)return;                       // con tantos tramos no se cuentan las uniones
    /* uniones: las puntas que caen juntas (a menos de 3 px) son el mismo punto */
    var ends=[];
    P.forEach(function(p){ends.push({x:p.x1,y:p.y1,p:p,ox:p.x2-p.x1,oy:p.y2-p.y1});ends.push({x:p.x2,y:p.y2,p:p,ox:p.x1-p.x2,oy:p.y1-p.y2})});
    var used=[];
    for(i=0;i<ends.length;i++){
      if(used[i])continue;
      var cl=[ends[i]];used[i]=1;
      for(j=i+1;j<ends.length;j++)if(!used[j]&&ends[j].p.k===ends[i].p.k&&dist(ends[i].x,ends[i].y,ends[j].x,ends[j].y)<=3){cl.push(ends[j]);used[j]=1}
      var k=ends[i].p.k,dmax=0;
      cl.forEach(function(e){if(e.p.d>dmax)dmax=e.p.d});
      if(cl.length===1){
        /* una punta suelta que cae sobre otro tubo de su tipo: es una derivación (tee) */
        var host=pipeOnMid(ends[i].x,ends[i].y,k,ends[i].p,P);
        if(host)row(k,Math.max(dmax,host.d)).tee++;
      }else if(cl.length===2&&cl[0].p!==cl[1].p){
        var a=cl[0],b=cl[1],la=Math.hypot(a.ox,a.oy)||1,lb=Math.hypot(b.ox,b.oy)||1;
        var cs=(a.ox*b.ox+a.oy*b.oy)/(la*lb),turn=180-Math.acos(clamp(cs,-1,1))*180/Math.PI;   // 0 = sigue derecho
        if(turn>=67)row(k,dmax).c90++;else if(turn>=10)row(k,dmax).c45++;
      }else if(cl.length>=3)row(k,dmax).tee+=cl.length-2;
    }
  });
  nivSubidas().forEach(function(g){if(g.m>0){var T=NIV_T[g.t],r=row(T.k,T.d);r.m+=g.m;r.sub=(r.sub||0)+g.m}});     // lo que sube o baja entre pisos
  ord.sort(function(a,b){
    var ia=0,ib=0;PIPE_K.forEach(function(q,i){if(q.k===a.k)ia=i;if(q.k===b.k)ib=i});
    return ia-ib||a.d-b.d;
  });
  return ord;
}
/* filas para la lista de materiales */
function pipeListRows(){
  var st=pipeStats(),out=[],pm=S.par&&S.par.mar>=0?S.par.mar:10,mar=1+pm/100;
  st.forEach(function(r){
    var P=pipeKind(r.k),dt=pipeDiaTxt(r.d),kn=" ("+P.lw+")";
    if(r.m>0.005)out.push({k:"tubo-"+r.k+"-"+r.d,q:"~"+Math.max(1,Math.ceil(r.m*mar/6-1e-9)),d:"Tubo "+P.mat+" "+dt+" x 6 m"+kn,r:"~"+(Math.round(r.m*10)/10)+" m de recorrido"+(r.sub?" ("+(Math.round(r.sub*10)/10)+" m entre pisos)":"")+" + "+pm+" %"});
    if(r.c90)out.push({k:"cod90-"+r.k+"-"+r.d,q:String(r.c90),d:"Codo 90° "+P.mat+" "+dt+kn,r:""});
    if(r.c45)out.push({k:"cod45-"+r.k+"-"+r.d,q:String(r.c45),d:"Codo 45° "+P.mat+" "+dt+kn,r:""});
    if(r.tee)out.push({k:"tee-"+r.k+"-"+r.d,q:String(r.tee),d:"Tee "+P.mat+" "+dt+kn,r:""});
  });
  return out;
}
function pipeText(){
  var st=pipeStats(),L=["Tubería de agua y drenaje"];
  st.forEach(function(r){
    var P=pipeKind(r.k),t=P.n+" "+pipeDiaTxt(r.d)+": "+(Math.round(r.m*10)/10)+" m ("+r.n+(r.n===1?" tramo":" tramos")+(r.sub?", "+(Math.round(r.sub*10)/10)+" m entre pisos":"")+")";
    var f=[];if(r.c90)f.push(r.c90+(r.c90===1?" codo 90°":" codos 90°"));if(r.c45)f.push(r.c45+(r.c45===1?" codo 45°":" codos 45°"));if(r.tee)f.push(r.tee+(r.tee===1?" tee":" tees"));
    L.push("• "+t+(f.length?" · "+f.join(", "):""));
  });
  return L.join("\n");
}
function openPipes(){
  var d=$("dlg");d.textContent="";
  function close(){d.hidden=true}
  var st=pipeStats(),kids=[h("h3",{text:"Tubería: metros"})];
  if(!st.length)kids.push(h("p",{text:"Todavía no hay tubería en el plano. Elige «Tubería de agua y drenaje» en Más y traza el primer tramo."}));
  else{
    kids.push(h("p",{text:"Suma de todas las hojas. Los codos y tees salen de las uniones entre tramos del mismo tipo."}));
    st.forEach(function(r){
      var P=pipeKind(r.k),f=[];
      if(r.c90)f.push(r.c90+(r.c90===1?" codo 90°":" codos 90°"));if(r.c45)f.push(r.c45+(r.c45===1?" codo 45°":" codos 45°"));if(r.tee)f.push(r.tee+(r.tee===1?" tee":" tees"));
      var dot=h("span",{class:"cdot",text:(P.k==="af"?"Agua fría":P.s)+" "+pipeDiaTxt(r.d)});dot.style.setProperty("--dc",P.c);
      if(r.sub)f.push((Math.round(r.sub*10)/10)+" m entre pisos");
      kids.push(h("div",{class:"ptr"},[dot,h("b",{text:(Math.round(r.m*10)/10)+" m"}),f.length?h("small",{text:f.join(" · ")}):null]));
    });
    kids.push(h("p",{class:"fine",text:"También salen en la lista de materiales, en «Tubería de agua y drenaje»."}));
  }
  var ta=h("textarea",{readonly:"readonly","aria-label":"Texto de la tubería"}),msg=h("p",{class:"msg"});
  ta.hidden=true;
  kids.push(msg);kids.push(ta);
  kids.push(h("div",{class:"acts"},[
    st.length?mkBtn("Copiar texto","",function(){ta.hidden=false;copyText(pipeText(),ta,function(m,b){msg.textContent=m;msg.className="msg"+(b?" bad":"")},"Copiado. Pégalo donde quieras.")}):h("span"),
    mkBtn("Listo","on",close)
  ]));
  d.appendChild(h("div",{class:"box"},kids));d.hidden=false;
}
/* la sección de la paleta «Más» */
function pipePaletteSection(box,d){
  box.appendChild(h("div",{class:"sec",text:"Tubería de agua y drenaje"}));
  box.appendChild(h("p",{class:"fine",text:"Arrastra de punta a punta. Se pega a las puntas de otros tubos, a esquinas y a los símbolos de agua. Cada tipo se oculta por separado en «Capas»."}));
  var row=h("div",{class:"acts l"});
  PIPE_K.forEach(function(q){
    var b=mkBtn(q.n,"mini"+(TOOL==="pipe:"+q.k?" on":""),function(){d.hidden=true;pipeArm(q.k)},"Trazar tubería de "+q.lw);
    b.style.borderColor=q.c;row.appendChild(b);
  });
  row.appendChild(mkBtn("Metros de tubería…","mini",function(){openPipes()},"Cuántos metros de tubo hay por tipo y diámetro"));
  box.appendChild(row);
}
/* en el DXF: una línea por tramo en su capa, con el diámetro junto */
var PIPE_DXF={af:"TUB_AGUA_FRIA",ac:"TUB_AGUA_CALIENTE",ds:"TUB_DRENAJE",dp:"TUB_PLUVIAL",vt:"TUB_VENTILACION"};
function pipesDxf(D,line,text){
  (D.pipes||[]).forEach(function(p){
    var ly=PIPE_DXF[p.k]||"TUB_AGUA_FRIA";
    line(ly,p.x1,p.y1,p.x2,p.y2);
    var L=Math.hypot(p.x2-p.x1,p.y2-p.y1);
    if(L>.4){
      var ang=Math.atan2(p.y2-p.y1,p.x2-p.x1)*180/Math.PI;if(ang>90)ang-=180;else if(ang<=-90)ang+=180;
      text(ly,(p.x1+p.x2)/2,(p.y1+p.y2)/2+.06,.07,pipeDiaTxt(p.d).replace(/"/g,"")+"in"+(p.pd>0?" "+p.pd+"%":""),ang,1);
    }
  });
}
